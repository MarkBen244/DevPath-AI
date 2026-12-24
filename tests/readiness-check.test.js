import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { careers, projects } from '../src/data.js';
import { groupMembers, normalizeProgress, roleReadiness } from '../src/lib/progress.js';
import { applyDemo, demoCounts, demoProgress } from '../src/views/readiness-check.js';

const career = careers[0];
const plain = career.requirements.filter((name) => !groupMembers(name));
const group = careers.flatMap((item) => item.requirements).find((name) => groupMembers(name));
const demo = (known, picks = {}, id = career.id) => ({ career: id, known, picks, justToggled: null, from: 0, started: true });

describe('readiness check', () => {
  it('turns ticks into practising skills', () => {
    const progress = demoProgress(demo(plain.slice(0, 2)));
    for (const name of plain.slice(0, 2)) assert.equal(progress.skills[name].status, 'practising');
  });

  it('saves a ticked group only once a member is picked', () => {
    assert.ok(group, 'some role needs a skill group');
    const [member] = groupMembers(group);
    assert.equal(Object.keys(demoProgress(demo([group])).skills).length, 0);
    assert.equal(demoProgress(demo([group], { [group]: member })).skills[member].status, 'practising');
  });

  it('never counts ticks as proven readiness', () => {
    const progress = demoProgress(demo(career.requirements, Object.fromEntries(career.requirements.filter(groupMembers).map((g) => [g, groupMembers(g)[0]]))));
    assert.equal(roleReadiness(progress, projects, career).ready, 0);
  });

  it('never lowers a status the learner already has, and keeps their evidence', () => {
    const [a, b] = plain;
    const progress = normalizeProgress({ skills: {
      [a]: { status: 'demonstrated', evidence: 'https://github.com/x/y', notes: 'mine' },
      [b]: { status: 'exploring', evidence: '', notes: 'started' },
    } });
    applyDemo(progress, demo([a, b]));
    assert.equal(progress.skills[a].status, 'demonstrated');
    assert.equal(progress.skills[a].evidence, 'https://github.com/x/y');
    assert.equal(progress.skills[b].status, 'practising');
    assert.equal(progress.skills[b].notes, 'started');
  });

  it('counts only the selected role’s must-haves', () => {
    const counts = demoCounts(demo([plain[0], 'Not a real skill']));
    assert.equal(counts.known, 1);
    assert.equal(counts.total, career.requirements.length);
  });
});
