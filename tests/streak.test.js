import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { STATUS_RANK, emptyProgress, mergeProgress, normalizeProgress } from '../src/lib/progress.js';
import { isProjectStep, isSkillStep, previousWeek, recordStep, setWeekPaused, weekKey, weeklyStatus } from '../src/lib/streak.js';

const at = (iso) => new Date(`${iso}T12:00:00`).getTime();

describe('weeks', () => {
  it('start on Monday', () => {
    assert.equal(weekKey(new Date(at('2026-12-24'))), '2026-12-21'); // Thursday
    assert.equal(weekKey(new Date(at('2026-12-21'))), '2026-12-21'); // Monday
    assert.equal(weekKey(new Date(at('2026-12-27'))), '2026-12-21'); // Sunday
    assert.equal(previousWeek('2027-01-04'), '2026-12-28');
  });
});

describe('streak', () => {
  const steps = (progress, iso, n) => { for (let i = 0; i < n; i += 1) recordStep(progress, at(iso)); return progress; };

  it('counts met weeks back from now, and an unfinished current week does not break it', () => {
    const p = emptyProgress();
    steps(p, '2026-12-08', 2); steps(p, '2026-12-15', 3);
    assert.deepEqual(weeklyStatus(p, 2, at('2026-12-22')), { goal: 2, steps: 0, met: false, paused: false, streak: 2 });
    steps(p, '2026-12-22', 2);
    assert.equal(weeklyStatus(p, 2, at('2026-12-23')).streak, 3);
  });

  it('skips paused weeks and stops at a missed one', () => {
    const p = emptyProgress();
    steps(p, '2026-12-01', 2);
    setWeekPaused(p, true, at('2026-12-09'));
    steps(p, '2026-12-15', 2);
    assert.equal(weeklyStatus(p, 2, at('2026-12-22')).streak, 2);
    setWeekPaused(p, false, at('2026-12-10'));
    assert.equal(weeklyStatus(p, 2, at('2026-12-22')).streak, 1);
  });

  it('is zero with no goal', () => {
    assert.equal(weeklyStatus(steps(emptyProgress(), '2026-12-22', 4), 0, at('2026-12-22')).streak, 0);
  });
});

describe('steps', () => {
  it('count only forward movement or new evidence', () => {
    assert.ok(isSkillStep(STATUS_RANK, undefined, { status: 'learning', evidence: '' }));
    assert.ok(isSkillStep(STATUS_RANK, { status: 'practising', evidence: '' }, { status: 'practising', evidence: 'https://github.com/a/b' }));
    assert.ok(!isSkillStep(STATUS_RANK, { status: 'practising', evidence: 'x' }, { status: 'learning', evidence: 'x' }));
    assert.ok(!isSkillStep(STATUS_RANK, { status: 'learning', evidence: '' }, { status: 'learning', evidence: '' }));
    assert.ok(isProjectStep(undefined, { status: 'planned', repository: '', deployment: '' }));
    assert.ok(!isProjectStep({ status: 'completed', repository: 'r', deployment: '' }, { status: 'planned', repository: 'r', deployment: '' }));
  });
});

describe('weeks across devices', () => {
  it('survive normalising, merge by the higher count, and are cleared by a reset', () => {
    const a = emptyProgress(); recordStep(a, at('2026-12-22')); recordStep(a, at('2026-12-22'));
    const b = emptyProgress(); recordStep(b, at('2026-12-22')); recordStep(b, at('2026-12-15'));
    const merged = mergeProgress(a, b);
    assert.equal(merged.weeks['2026-12-21'].n, 2);
    assert.equal(merged.weeks['2026-12-14'].n, 1);
    assert.deepEqual(normalizeProgress(JSON.parse(JSON.stringify(merged))).weeks, merged.weeks);
    const reset = { ...emptyProgress(), resetAt: at('2026-12-23') };
    assert.deepEqual(mergeProgress(reset, merged).weeks, {});
  });
  it('drops malformed entries', () => {
    const p = normalizeProgress({ weeks: { '2026-12-21': { n: 2, at: 1 }, bad: { n: 1 }, '2026-12-14': { n: -1 }, '2026-12-07': 'x' } });
    assert.deepEqual(Object.keys(p.weeks), ['2026-12-21']);
  });
});
