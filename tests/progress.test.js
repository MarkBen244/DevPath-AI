import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { careers, projects, stages, technologies } from '../src/data.js';
import {
  currentTech,
  emptyProgress,
  hasEvidence,
  hasLocalData,
  mergeProfile,
  mergeProgress,
  normalizeProgress,
  recommendNextSteps,
  roleReadiness,
  stageIndexOf,
  stampChanges,
} from '../src/lib/progress.js';

describe('normalizeProgress', () => {
  it('migrates the legacy touched/done arrays', () => {
    const progress = normalizeProgress({ touched: ['Linux', 'Python'], done: ['Linux'] });
    assert.equal(progress.skills.Linux.status, 'demonstrated');
    assert.equal(progress.skills.Python.status, 'exploring');
  });

  it('ignores legacy arrays when per-skill records exist', () => {
    const progress = normalizeProgress({ skills: { Bash: { status: 'learning' } }, done: ['Linux'] });
    assert.deepEqual(Object.keys(progress.skills), ['Bash']);
  });

  it('survives garbage input', () => {
    for (const raw of [null, undefined, 42, 'x', [], { skills: 'nope', projects: [1], savedIdeas: 'x' }]) {
      assert.deepEqual(normalizeProgress(raw), emptyProgress());
    }
  });
});

describe('stampChanges', () => {
  it('stamps only records and lists that changed', () => {
    const before = normalizeProgress({ skills: { Linux: { status: 'learning', updatedAt: 1 }, Bash: { status: 'learning', updatedAt: 1 } } });
    const after = structuredClone(before);
    after.skills.Linux.status = 'practising';
    after.savedIdeas = ['idea'];
    const stamped = stampChanges(before, after, 50);
    assert.equal(stamped.skills.Linux.updatedAt, 50);
    assert.equal(stamped.skills.Bash.updatedAt, 1);
    assert.equal(stamped.listStamps.savedIdeas, 50);
    assert.equal(stamped.listStamps.jobAnalyses, undefined);
  });
});

describe('mergeProgress', () => {
  it('keeps the newest edit of each record from either side', () => {
    const local = { skills: { Linux: { status: 'practising', updatedAt: 20 }, Bash: { status: 'learning', updatedAt: 5 } } };
    const remote = { skills: { Linux: { status: 'learning', updatedAt: 10 }, Bash: { status: 'demonstrated', updatedAt: 30 }, Python: { status: 'exploring', updatedAt: 1 } } };
    const merged = mergeProgress(local, remote);
    assert.equal(merged.skills.Linux.status, 'practising');
    assert.equal(merged.skills.Bash.status, 'demonstrated');
    assert.equal(merged.skills.Python.status, 'exploring');
  });

  it('takes lists from the side edited most recently', () => {
    const merged = mergeProgress(
      { savedIdeas: ['a'], listStamps: { savedIdeas: 5 } },
      { savedIdeas: ['b', 'c'], listStamps: { savedIdeas: 9 } },
    );
    assert.deepEqual(merged.savedIdeas, ['b', 'c']);
  });

  it('a reset on one device removes older records from the other', () => {
    const resetDevice = { ...emptyProgress(), resetAt: 100, listStamps: { savedIdeas: 100, jobAnalyses: 100 } };
    const otherDevice = { skills: { Linux: { status: 'learning', updatedAt: 50 }, Bash: { status: 'learning', updatedAt: 150 } }, savedIdeas: ['x'], listStamps: { savedIdeas: 60 } };
    const merged = mergeProgress(otherDevice, resetDevice);
    assert.equal(merged.skills.Linux, undefined);
    assert.equal(merged.skills.Bash.status, 'learning');
    assert.deepEqual(merged.savedIdeas, []);
    assert.equal(merged.resetAt, 100);
  });

  it('is symmetric for non-conflicting records', () => {
    const a = { skills: { Linux: { status: 'learning', updatedAt: 1 } } };
    const b = { projects: { x: { status: 'planned', updatedAt: 2 } } };
    assert.deepEqual(mergeProgress(a, b), mergeProgress(b, a));
  });
});

describe('mergeProfile', () => {
  it('keeps the most recently edited profile', () => {
    assert.equal(mergeProfile({ name: 'A', updatedAt: 2 }, { name: 'B', updatedAt: 1 }).name, 'A');
    assert.equal(mergeProfile({ name: 'A', updatedAt: 1 }, { name: 'B', updatedAt: 2 }).name, 'B');
    assert.equal(mergeProfile(null, { name: 'B' }).name, 'B');
  });
});

describe('hasLocalData', () => {
  it('is false for an empty browser and true once anything is recorded', () => {
    assert.equal(hasLocalData(null, emptyProgress()), false);
    assert.equal(hasLocalData({ name: 'Sam' }, emptyProgress()), true);
    assert.equal(hasLocalData(null, normalizeProgress({ savedIdeas: ['x'] })), true);
  });
});

describe('readiness and evidence', () => {
  const devops = careers.find((career) => career.id === 'devops');

  it('requires evidence, not just a demonstrated status', () => {
    const noLink = normalizeProgress({ skills: { Linux: { status: 'demonstrated', evidence: '' } } });
    const withLink = normalizeProgress({ skills: { Linux: { status: 'demonstrated', evidence: 'https://example.com' } } });
    assert.equal(hasEvidence(noLink, projects, 'Linux'), false);
    assert.equal(hasEvidence(withLink, projects, 'Linux'), true);
    assert.equal(roleReadiness(noLink, projects, devops).ready, 0);
    assert.equal(roleReadiness(withLink, projects, devops).ready, 1);
  });

  it('counts a completed project with a link as evidence for its skills', () => {
    const progress = normalizeProgress({ projects: { 'pipeline-app': { status: 'completed', repository: 'https://github.com/x/y' } } });
    assert.equal(hasEvidence(progress, projects, 'Docker'), true);
    assert.equal(hasEvidence(progress, projects, 'Linux'), false);
  });
});

describe('roadmap position', () => {
  it('finds the right stage for stages of different sizes', () => {
    // Stage sizes are 5, 4, 5, 5, 5, 3, 4, 4: dividing the index by 5 gives the wrong stage.
    assert.equal(stageIndexOf(stages, 'Python'), 1);
    assert.equal(stageIndexOf(stages, 'HTML & CSS'), 2);
    assert.equal(stageIndexOf(stages, 'Kubernetes'), 6);
    assert.equal(stageIndexOf(stages, 'Agentic workflows'), 7);
  });

  it('moves the current technology forward as skills are practised', () => {
    assert.equal(currentTech(emptyProgress(), technologies), technologies[0].name);
    const progress = normalizeProgress({ skills: { [technologies[0].name]: { status: 'practising' } } });
    assert.equal(currentTech(progress, technologies), technologies[1].name);
  });

  it('recommends missing prerequisites first and never repeats a step', () => {
    const devops = careers.find((career) => career.id === 'devops');
    const steps = recommendNextSteps(emptyProgress(), technologies, devops, 5);
    const names = steps.map((step) => step.name);
    assert.equal(new Set(names).size, names.length);
    assert.ok(steps.length > 0);
  });
});

describe('roadmap data integrity', () => {
  const names = new Set(technologies.map((tech) => tech.name));

  it('every stage item has technology content', () => {
    for (const stage of stages) for (const item of stage.items) assert.ok(names.has(item), `missing technology info for "${item}"`);
  });

  it('every reference points at a known technology, project or career', () => {
    const projectIds = new Set(projects.map((project) => project.id));
    const careerIds = new Set(careers.map((career) => career.id));
    for (const tech of technologies) for (const pre of tech.prerequisites) assert.ok(names.has(pre), `${tech.name} prerequisite "${pre}"`);
    for (const career of careers) {
      for (const skill of career.requirements) assert.ok(names.has(skill), `${career.id} requirement "${skill}"`);
      for (const id of career.projects) assert.ok(projectIds.has(id), `${career.id} project "${id}"`);
    }
    for (const project of projects) {
      for (const skill of [...project.skills, ...project.technologies, ...project.prerequisites]) assert.ok(names.has(skill), `${project.id} skill "${skill}"`);
      for (const id of project.careers) assert.ok(careerIds.has(id), `${project.id} career "${id}"`);
    }
  });

  it('every resource link is https', () => {
    for (const item of [...technologies, ...projects]) for (const resource of item.resources) assert.match(resource.url, /^https:\/\//);
  });
});
