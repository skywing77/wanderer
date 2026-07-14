import { ReactNode, useCallback, useEffect, useRef } from 'react';
import styles from './DockContainer.module.scss';

const MIN_DOCK_RATIO = 0.2;
const MAX_DOCK_RATIO = 0.6;

const getBoundedDockRatio = (ratio: number) => Math.min(MAX_DOCK_RATIO, Math.max(MIN_DOCK_RATIO, ratio));

type DockContainerProps = {
  ratio: number;
  onRatioChange: (ratio: number) => void;
  children?: ReactNode;
};

export const DockContainer = ({ ratio, onRatioChange, children }: DockContainerProps) => {
  const dockRef = useRef<HTMLDivElement>(null);
  const cleanupListenersRef = useRef<() => void>();

  useEffect(() => () => cleanupListenersRef.current?.(), []);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      const startY = event.clientY;
      const startRatio = ratio;

      cleanupListenersRef.current?.();

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const height = dockRef.current?.parentElement?.clientHeight;
        if (!height) {
          return;
        }

        onRatioChange(getBoundedDockRatio(startRatio + (startY - moveEvent.clientY) / height));
      };

      const cleanupListeners = () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', cleanupListeners);
        window.removeEventListener('pointercancel', cleanupListeners);
        cleanupListenersRef.current = undefined;
      };

      cleanupListenersRef.current = cleanupListeners;
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', cleanupListeners);
      window.addEventListener('pointercancel', cleanupListeners);
    },
    [onRatioChange, ratio],
  );

  return (
    <section ref={dockRef} className={styles.dock} style={{ height: `${getBoundedDockRatio(ratio) * 100}%` }}>
      <div
        className={styles.resizeHandle}
        role="separator"
        aria-label="Resize dock"
        aria-orientation="horizontal"
        onPointerDown={handlePointerDown}
      />
      <div className={styles.grid}>{children}</div>
    </section>
  );
};
