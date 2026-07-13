import { MouseEvent } from 'react';
import { WithChildren, WithClassName } from '@/hooks/Mapper/types/common.ts';

const preventMousedownFunc = (e: MouseEvent) => {
  e.preventDefault();
  e.stopPropagation();
};

// Prevent header controls from starting the parent widget's drag gesture.
export const LayoutEventBlocker = ({ children, className }: WithChildren & WithClassName) => {
  return (
    <div onMouseDown={preventMousedownFunc} className={className}>
      {children}
    </div>
  );
};
