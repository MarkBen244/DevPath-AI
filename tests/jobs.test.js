import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { technologies } from '../src/data.js';
import { matchJobSkills } from '../src/lib/jobs.js';

const match = (text) => matchJobSkills(text, technologies);

describe('matchJobSkills', () => {
  it('matches whole words only', () => {
    assert.ok(!match('We are a digital agency with legit pressure').includes('Git & GitHub'));
    assert.ok(match('Experience with Git and pull requests').includes('Git & GitHub'));
  });

  it('matches terms containing punctuation', () => {
    assert.ok(match('Build CI/CD pipelines').includes('CI/CD'));
    assert.ok(match('Understanding of TCP/IP').includes('Networking'));
    assert.ok(match('Run workloads on K8s.').includes('Kubernetes'));
  });

  it('is case-insensitive and uses aliases', () => {
    const skills = match('AZURE, terraform, Prometheus dashboards, SLOs');
    for (const name of ['Microsoft Azure', 'Terraform', 'Observability', 'Site Reliability']) assert.ok(skills.includes(name), name);
  });

  it('returns nothing for unrelated text', () => {
    assert.deepEqual(match('Friendly barista needed for weekend shifts'), []);
  });
});
