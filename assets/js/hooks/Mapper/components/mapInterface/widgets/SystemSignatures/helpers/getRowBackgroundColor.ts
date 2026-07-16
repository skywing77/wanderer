import {
  TIME_ONE_MINUTE,
  TIME_TEN_MINUTES,
} from '@/hooks/Mapper/components/mapInterface/widgets/SystemSignatures/constants.ts';

// Tailwind's JIT scanner only picks up complete, literal class strings found
// as-is in source text (see tailwind.config.js `content` globs) - it does not
// evaluate template-literal interpolation. So the two supported targets are
// spelled out in full below rather than built with `${targetClass}`, even
// though that means some repetition.
const FRESHNESS_CLASSES = {
  'ssc-header': {
    hot: '[&_.ssc-header]:text-amber-300 [&_.ssc-header]:hover:text-amber-200 [&_.ssc-header]:font-bold',
    warm: '[&_.ssc-header]:text-amber-500 [&_.ssc-header]:hover:text-amber-500 [&_.ssc-header]:font-bold',
  },
  'ssc-updated': {
    hot: '[&_.ssc-updated]:text-amber-300 [&_.ssc-updated]:hover:text-amber-200 [&_.ssc-updated]:font-bold',
    warm: '[&_.ssc-updated]:text-amber-500 [&_.ssc-updated]:hover:text-amber-500 [&_.ssc-updated]:font-bold',
  },
} as const;

export type FreshnessTarget = keyof typeof FRESHNESS_CLASSES;

/**
 * Freshness color for a timestamp, scoped (via the Tailwind arbitrary
 * descendant-variant syntax) to elements carrying `targetClass` inside the row
 * this string is applied to. Defaults to `ssc-header`, the class the "Added"
 * column has always used (pre-ui-port behavior, unchanged). Passing
 * `ssc-updated` lets the "Updated" column reuse the same freshness
 * thresholds/colors without colliding with the Added column.
 */
export const getRowBackgroundColor = (date: Date | undefined, targetClass: FreshnessTarget = 'ssc-header'): string => {
  if (!date) {
    return '';
  }

  const currentDate = new Date();
  const diff = currentDate.getTime() + currentDate.getTimezoneOffset() * TIME_ONE_MINUTE - date.getTime();

  if (diff < TIME_ONE_MINUTE) {
    return FRESHNESS_CLASSES[targetClass].hot;
  }

  if (diff < TIME_TEN_MINUTES) {
    return FRESHNESS_CLASSES[targetClass].warm;
  }

  return '';
};
