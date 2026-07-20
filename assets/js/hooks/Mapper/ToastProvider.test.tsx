import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { ToastProvider, useToast } from './ToastProvider';

jest.mock('primereact/toast', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const show = jest.fn();

  type MockToastHandle = { show: (message: unknown) => void };
  type MockToastProps = { className?: string; position?: string };

  const Toast = React.forwardRef<MockToastHandle, MockToastProps>(({ className, position }, ref) => {
    React.useImperativeHandle(ref, () => ({ show }));
    return <div className={className} data-testid="toast" data-position={position} />;
  });
  Toast.displayName = 'MockToast';

  return { Toast, __mockToastShow: show };
});

const mockedToastShow = () => (jest.requireMock('primereact/toast') as { __mockToastShow: jest.Mock }).__mockToastShow;

const Controls = () => {
  const { setPathfinderTheme, show } = useToast();

  return (
    <>
      <button type="button" data-action="pathfinder" onClick={() => setPathfinderTheme(true)} />
      <button type="button" data-action="default" onClick={() => setPathfinderTheme(false)} />
      <button
        type="button"
        data-action="show"
        onClick={() =>
          show([
            { severity: 'success', summary: 'Success' },
            { severity: 'error', summary: 'Error' },
            { severity: 'info', summary: 'Info' },
          ])
        }
      />
    </>
  );
};

const click = (container: HTMLElement, action: string) => {
  const button = container.querySelector<HTMLButtonElement>(`[data-action="${action}"]`);
  if (!button) throw new Error(`Missing ${action} control`);
  act(() => button.click());
};

const actEnvironment = globalThis as typeof globalThis & {
  IS_REACT_ACT_ENVIRONMENT?: boolean;
};

let previousActEnvironment: boolean | undefined;
let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
  previousActEnvironment = actEnvironment.IS_REACT_ACT_ENVIRONMENT;
  actEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
  if (previousActEnvironment === undefined) {
    delete actEnvironment.IS_REACT_ACT_ENVIRONMENT;
  } else {
    actEnvironment.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  }
});

beforeEach(() => {
  mockedToastShow().mockClear();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() =>
    root.render(
      <ToastProvider>
        <Controls />
      </ToastProvider>,
    ),
  );
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('ToastProvider theme boundary', () => {
  it('keeps the top-right Default toast unscoped and toggles the Pathfinder skin class', () => {
    const toast = container.querySelector<HTMLElement>('[data-testid="toast"]');
    expect(toast).not.toBeNull();
    expect(toast?.dataset.position).toBe('top-right');
    expect(toast?.classList.contains('pathfinder-theme')).toBe(false);
    expect(toast?.classList.contains('pathfinder-toast')).toBe(false);

    click(container, 'pathfinder');
    expect(toast?.classList.contains('pathfinder-theme')).toBe(true);
    expect(toast?.classList.contains('pathfinder-toast')).toBe(true);

    click(container, 'default');
    expect(toast?.classList.contains('pathfinder-theme')).toBe(false);
    expect(toast?.classList.contains('pathfinder-toast')).toBe(false);
  });

  it('forwards success, error, and info messages unchanged', () => {
    click(container, 'show');

    expect(mockedToastShow()).toHaveBeenCalledWith([
      { severity: 'success', summary: 'Success' },
      { severity: 'error', summary: 'Error' },
      { severity: 'info', summary: 'Info' },
    ]);
  });
});
