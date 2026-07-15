import { PF_STATUS_COLOR_VARS, STATUS_CLASSES, STATUS_COLOR_CLASSES, STATUSES, STATUSES_ORDER } from './constants';

// P5-4: locks the wanderer-status -> pathfinder-palette colour mapping so it
// stays in sync with the --pf-status-* tokens in pathfinder-theme.scss.
describe('P5-4 pathfinder status colour mapping', () => {
  it('covers every wanderer status exactly once (all 7 kept)', () => {
    const keys = Object.keys(PF_STATUS_COLOR_VARS).map(Number);
    expect(keys.sort()).toEqual([...STATUSES_ORDER].sort());
    expect(STATUSES_ORDER).toHaveLength(7);
  });

  it('maps each status to its matching --pf-status-* variable name', () => {
    expect(PF_STATUS_COLOR_VARS).toEqual({
      [STATUSES.unknown]: '--pf-status-unknown',
      [STATUSES.home]: '--pf-status-home',
      [STATUSES.friendly]: '--pf-status-friendly',
      [STATUSES.lookingFor]: '--pf-status-lookingFor',
      [STATUSES.warning]: '--pf-status-warning',
      [STATUSES.target]: '--pf-status-target',
      [STATUSES.dangerous]: '--pf-status-dangerous',
    });
  });

  it('produces a well-formed pathfinder css custom property for every status', () => {
    for (const status of STATUSES_ORDER) {
      expect(PF_STATUS_COLOR_VARS[status]).toMatch(/^--pf-status-[A-Za-z]+$/);
    }
  });

  it('stays aligned with the existing node/menu status class tables', () => {
    for (const status of STATUSES_ORDER) {
      expect(STATUS_CLASSES[status]).toBeDefined();
      expect(STATUS_COLOR_CLASSES[status]).toBeDefined();
      expect(PF_STATUS_COLOR_VARS[status]).toBeDefined();
    }
  });
});
