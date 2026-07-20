import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { OutCommand } from '@/hooks/Mapper/types';
import { TqStatus } from './TqStatus';

jest.mock('@/hooks/Mapper/mapRootProvider', () => ({
  useMapRootState: jest.fn(),
}));

const actEnvironment = globalThis as typeof globalThis & {
  IS_REACT_ACT_ENVIRONMENT?: boolean;
};

const mockedUseMapRootState = useMapRootState as jest.MockedFunction<typeof useMapRootState>;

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
    return;
  }

  actEnvironment.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
});

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.clearAllMocks();
});

const setOutCommand = (reply: unknown) => {
  const outCommand = jest.fn().mockResolvedValue(reply);
  mockedUseMapRootState.mockReturnValue({ outCommand } as unknown as ReturnType<typeof useMapRootState>);
  return outCommand;
};

describe('TqStatus', () => {
  it('requests the server status through the existing command bridge', async () => {
    const outCommand = setOutCommand({ online: true, players: 18777 });

    await act(async () => root.render(<TqStatus />));

    expect(outCommand).toHaveBeenCalledWith({ type: OutCommand.getServerStatus, data: {} });
  });

  it('renders the online dot and formatted player count', async () => {
    setOutCommand({ online: true, players: 18777 });

    await act(async () => root.render(<TqStatus />));

    const chip = container.querySelector('[data-testid="tq-status"]');
    const dot = container.querySelector('[data-testid="tq-status-dot"]');

    expect(chip).not.toBeNull();
    expect(chip?.textContent).toContain('TQ');
    expect(chip?.textContent).toContain('18,777');
    expect(dot?.className).toContain('DotOnline');
  });

  it('renders the offline state without a player count', async () => {
    setOutCommand({ online: false, players: 0 });

    await act(async () => root.render(<TqStatus />));

    const chip = container.querySelector('[data-testid="tq-status"]');
    const dot = container.querySelector('[data-testid="tq-status-dot"]');

    expect(chip?.textContent).toContain('offline');
    expect(chip?.textContent).not.toContain('0,');
    expect(dot?.className).toContain('DotOffline');
  });

  it('renders nothing for a missing or malformed reply', async () => {
    setOutCommand({ online: 'yes', players: 1 });

    await act(async () => root.render(<TqStatus />));

    expect(container.querySelector('[data-testid="tq-status"]')).toBeNull();
  });
});
