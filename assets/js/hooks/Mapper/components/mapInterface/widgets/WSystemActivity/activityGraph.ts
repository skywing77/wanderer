export type SystemActivity = {
  ship_jumps: number;
  ship_kills: number;
  npc_kills: number;
  pod_kills: number;
};

export type ActivityBar = {
  key: keyof SystemActivity;
  label: string;
  value: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

const labels: Record<keyof SystemActivity, string> = {
  ship_jumps: 'Jumps',
  ship_kills: 'Ship kills',
  npc_kills: 'NPC kills',
  pod_kills: 'Pod kills',
};

const keys = Object.keys(labels) as Array<keyof SystemActivity>;

export const emptySystemActivity: SystemActivity = {
  ship_jumps: 0,
  ship_kills: 0,
  npc_kills: 0,
  pod_kills: 0,
};

export function parseSystemActivityResponse(response: unknown): SystemActivity | null {
  if (!response || typeof response !== 'object') return null;

  const activity = (response as { activity?: unknown }).activity;
  if (!activity || typeof activity !== 'object') return null;

  const values = activity as Record<string, unknown>;
  const activityKeys: Array<keyof SystemActivity> = ['ship_jumps', 'ship_kills', 'npc_kills', 'pod_kills'];

  return activityKeys.every(key => typeof values[key] === 'number' && Number.isFinite(values[key]) && values[key] >= 0)
    ? (activity as SystemActivity)
    : null;
}

export function getActivityGraphBars(
  activity: SystemActivity,
  chart: { width: number; height: number; left: number; top: number; bottom: number },
): ActivityBar[] {
  const values = keys.map(key => Math.max(0, activity[key]));
  const maxValue = Math.max(...values, 1);
  const plotHeight = chart.height - chart.top - chart.bottom;
  const plotWidth = chart.width - chart.left;
  const slotWidth = plotWidth / keys.length;
  const barWidth = Math.min(32, slotWidth * 0.56);

  return keys.map((key, index) => {
    const value = values[index];
    const height = (value / maxValue) * plotHeight;

    return {
      key,
      label: labels[key],
      value,
      x: chart.left + index * slotWidth + (slotWidth - barWidth) / 2,
      y: chart.top + plotHeight - height,
      width: barWidth,
      height,
    };
  });
}
