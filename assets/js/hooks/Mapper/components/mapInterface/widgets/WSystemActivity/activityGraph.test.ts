import { emptySystemActivity, getActivityGraphBars, parseSystemActivityResponse } from './activityGraph';

const chart = { width: 320, height: 150, left: 32, top: 12, bottom: 30 };

describe('getActivityGraphBars', () => {
  it('maps values into proportional bar coordinates', () => {
    const bars = getActivityGraphBars({ ship_jumps: 40, ship_kills: 20, npc_kills: 10, pod_kills: 0 }, chart);

    expect(bars.map(bar => bar.label)).toEqual(['Jumps', 'Ship kills', 'NPC kills', 'Pod kills']);
    expect(bars[0]).toMatchObject({ value: 40, y: 12, height: 108 });
    expect(bars[1].height).toBe(54);
    expect(bars[2].height).toBe(27);
    expect(bars[3]).toMatchObject({ value: 0, y: 120, height: 0 });
  });

  it('keeps an all-zero response on the baseline instead of dividing by zero', () => {
    const bars = getActivityGraphBars(emptySystemActivity, chart);

    expect(bars.every(bar => bar.height === 0 && bar.y === 120)).toBe(true);
  });
});

describe('parseSystemActivityResponse', () => {
  const activity = { ship_jumps: 12, ship_kills: 2, npc_kills: 7, pod_kills: 0 };

  it('accepts a complete successful activity reply', () => {
    expect(parseSystemActivityResponse({ system_id: 30000142, activity })).toEqual(activity);
  });

  it.each([
    ['an unavailable reply', { error: 'unavailable' }],
    ['a missing activity payload', { system_id: 30000142 }],
    ['an incomplete activity payload', { activity: { ship_jumps: 12 } }],
    ['a negative activity value', { activity: { ...activity, ship_kills: -1 } }],
  ])('rejects %s', (_label, response) => {
    expect(parseSystemActivityResponse(response)).toBeNull();
  });
});
