import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { useTheraConnections } from './useTheraConnections.ts';
import { TheraConnectionsResponse } from '../types.ts';

jest.mock('@/hooks/Mapper/mapRootProvider', () => ({
  useMapRootState: jest.fn(),
}));

const mockedUseMapRootState = useMapRootState as jest.MockedFunction<typeof useMapRootState>;

type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
};

const deferred = <T,>(): Deferred<T> => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => {
    resolve = done;
  });
  return { promise, resolve };
};

let container: HTMLDivElement;
let root: Root;
let latest: ReturnType<typeof useTheraConnections>;

beforeAll(() => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
  delete (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
});

const Harness = () => {
  latest = useTheraConnections();
  return <div>{latest.data?.thera_solar_system_id ?? 'empty'}</div>;
};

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

describe('useTheraConnections', () => {
  it('ignores an older response that resolves after a newer refresh', async () => {
    const first = deferred<TheraConnectionsResponse>();
    const second = deferred<TheraConnectionsResponse>();
    const outCommand = jest.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);

    mockedUseMapRootState.mockReturnValue({ outCommand } as unknown as ReturnType<typeof useMapRootState>);
    act(() => root.render(<Harness />));
    expect(outCommand).toHaveBeenCalledTimes(1);

    act(() => {
      void latest.refresh();
    });
    expect(outCommand).toHaveBeenCalledTimes(2);

    await act(async () => {
      second.resolve({ connections: [], thera_solar_system_id: 'new', turnur_solar_system_id: null });
      await second.promise;
    });
    expect(container.textContent).toBe('new');

    await act(async () => {
      first.resolve({ connections: [], thera_solar_system_id: 'old', turnur_solar_system_id: null });
      await first.promise;
    });
    expect(container.textContent).toBe('new');
  });
});
