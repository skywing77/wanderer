import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { useMapCheckPermissions } from '@/hooks/Mapper/mapRootProvider/hooks/api';
import { UserPermission } from '@/hooks/Mapper/types/permissions.ts';
import { TheraConnections } from './TheraConnections.tsx';
import { useTheraConnections } from './hooks/useTheraConnections.ts';

jest.mock('@/hooks/Mapper/mapRootProvider', () => ({
  useMapRootState: jest.fn(),
}));

jest.mock('@/hooks/Mapper/mapRootProvider/hooks/api', () => ({
  useMapCheckPermissions: jest.fn(),
}));

jest.mock('./hooks/useTheraConnections.ts', () => ({
  useTheraConnections: jest.fn(),
}));

jest.mock('@/hooks/Mapper/events', () => ({
  emitMapEvent: jest.fn(),
}));

jest.mock('@/hooks/Mapper/components/ui-kit', () => ({
  LayoutEventBlocker: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  TooltipPosition: { top: 'top' },
  WdImgButton: () => <button type="button">Refresh</button>,
}));

jest.mock('@/hooks/Mapper/components/mapInterface/components', () => ({
  Widget: ({ label, children }: { label: ReactNode; children: ReactNode }) => (
    <div>
      {label}
      {children}
    </div>
  ),
}));

const mockedUseMapRootState = useMapRootState as jest.MockedFunction<typeof useMapRootState>;
const mockedUseMapCheckPermissions = useMapCheckPermissions as jest.MockedFunction<typeof useMapCheckPermissions>;
const mockedUseTheraConnections = useTheraConnections as jest.MockedFunction<typeof useTheraConnections>;

let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
  delete (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
});

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);

  mockedUseTheraConnections.mockReturnValue({
    data: { connections: [], thera_solar_system_id: '31000005', turnur_solar_system_id: null },
    loading: false,
    error: null,
    refresh: jest.fn(),
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.clearAllMocks();
});

const renderWidget = (canAddSystem: boolean) => {
  const outCommand = jest.fn().mockResolvedValue(undefined);
  mockedUseMapCheckPermissions.mockReturnValue(canAddSystem);
  mockedUseMapRootState.mockReturnValue({
    data: { systems: [] },
    outCommand,
  } as unknown as ReturnType<typeof useMapRootState>);

  act(() => root.render(<TheraConnections />));
  return outCommand;
};

describe('TheraConnections permissions', () => {
  it('hides the add-system CTA without ADD_SYSTEM permission', () => {
    renderWidget(false);

    expect(container.textContent).not.toContain('+ Thera not found on map. Click here to add');
    expect(mockedUseMapCheckPermissions).toHaveBeenCalledWith([UserPermission.ADD_SYSTEM]);
  });

  it('shows the add-system CTA to permitted users', () => {
    renderWidget(true);

    expect(container.textContent).toContain('+ Thera not found on map. Click here to add');
  });
});
