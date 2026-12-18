// Keyword matching between a pasted job description and roadmap technologies.

export const JOB_ALIASES = {
  'Linux': ['linux administration'],
  'Networking': ['tcp/ip', 'dns', 'network troubleshooting', 'networking'],
  'Git & GitHub': ['git', 'github', 'version control'],
  'Command line': ['command line', 'shell', 'cli'],
  'Bash': ['bash scripting', 'shell scripting'],
  'Python': ['python scripting'],
  'APIs': ['api', 'api integration'],
  'REST APIs': ['rest api', 'restful'],
  'JavaScript': ['typescript', 'node.js', 'nodejs'],
  'Databases': ['sql', 'postgresql', 'postgres', 'mysql', 'database'],
  'CI/CD': ['ci/cd', 'continuous integration', 'continuous delivery', 'continuous deployment'],
  'GitHub Actions': ['github actions'],
  'Testing': ['automated testing', 'test automation', 'unit tests', 'unit testing'],
  'Docker': ['containerization', 'containers', 'container'],
  'Docker Compose': ['docker compose', 'docker-compose'],
  'Cloud concepts': ['cloud computing'],
  'Microsoft Azure': ['azure'],
  'Cloud networking': ['virtual network', 'vnet', 'vpc'],
  'Identity & access': ['iam', 'identity management', 'entra', 'active directory'],
  'Terraform': ['terraform'],
  'Infrastructure as Code': ['iac', 'infrastructure as code', 'bicep', 'cloudformation'],
  'Configuration management': ['ansible', 'puppet', 'chef'],
  'Kubernetes': ['kubernetes', 'k8s', 'aks', 'eks', 'gke', 'helm'],
  'Observability': ['monitoring', 'prometheus', 'grafana', 'logging', 'metrics', 'opentelemetry'],
  'Site Reliability': ['sre', 'site reliability', 'slo', 'slos', 'sli', 'slis'],
  'DevSecOps': ['devsecops', 'security automation'],
  'AI agents': ['agentic', 'ai agent', 'ai agents'],
  'MCP & tool calling': ['mcp', 'model context protocol', 'tool calling'],
};

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Build a matcher that only matches whole terms, so "git" does not match "digital"
 * and "sre" does not match inside other words. Terms may contain "/", "&", "." or spaces.
 */
function termPattern(term) {
  return new RegExp(`(?<![a-z0-9])${escapeRegExp(term.toLowerCase())}(?![a-z0-9])`, 'i');
}

export function matchJobSkills(description, technologies) {
  const text = String(description || '').toLowerCase();
  return technologies
    .filter((tech) => [tech.name, ...(JOB_ALIASES[tech.name] || [])].some((term) => termPattern(term).test(text)))
    .map((tech) => tech.name);
}
