import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Toast } from 'primereact/toast';
import type { ToastMessage } from 'primereact/toast';

interface ToastContextValue {
  toastRef: React.RefObject<Toast>;
  show: (message: ToastMessage | ToastMessage[]) => void;
  setPathfinderTheme: (enabled: boolean) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const toastRef = useRef<Toast>(null);
  const [isPathfinderTheme, setIsPathfinderTheme] = useState(false);

  const show = useCallback((message: ToastMessage | ToastMessage[]) => {
    toastRef.current?.show(message);
  }, []);

  const setPathfinderTheme = useCallback((enabled: boolean) => {
    setIsPathfinderTheme(enabled);
  }, []);

  const contextValue = useMemo(() => ({ toastRef, show, setPathfinderTheme }), [setPathfinderTheme, show]);

  return (
    <ToastContext.Provider value={contextValue}>
      <Toast
        ref={toastRef}
        position="top-right"
        className={isPathfinderTheme ? 'pathfinder-theme pathfinder-toast' : undefined}
      />
      {children}
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextValue => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider');
  return context;
};
