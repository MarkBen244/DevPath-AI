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
    for (const name of ['Microsoft Azure', 'Terraform', 'Prometheus & Grafana', 'Site Reliability']) assert.ok(skills.includes(name), name);
  });

  it('recognizes the wider DevOps toolchain', () => {
    const skills = match('Deploy to EKS with Helm charts and Argo CD; GitLab pipelines; Nginx; on-call rotation; SBOM generation; GCP or AWS.');
    for (const name of ['Managed Kubernetes', 'Helm', 'GitOps', 'GitLab CI', 'Nginx', 'Incident response', 'Supply-chain security', 'Google Cloud', 'AWS']) {
      assert.ok(skills.includes(name), name);
    }
  });

  it('does not treat everyday words as technology names', () => {
    const skills = match('Ready to go! Testing the waters. Apache helicopters are not our thing.');
    for (const name of ['Go', 'Testing', 'Apache']) assert.ok(!skills.includes(name), name);
    assert.ok(match('Strong Golang skills').includes('Go'));
  });

  it('returns nothing for unrelated text', () => {
    assert.deepEqual(match('Friendly barista needed for weekend shifts'), []);
  });
});
