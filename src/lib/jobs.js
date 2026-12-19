// Keyword matching between a pasted job description and roadmap technologies.

export const JOB_ALIASES = {
  'Linux': ['linux administration'],
  'Command line': ['command line', 'shell', 'cli'],
  'Terminal editors': ['vim', 'neovim', 'nano', 'emacs'],
  'Git & GitHub': ['git', 'github', 'version control'],
  'Networking': ['tcp/ip', 'network troubleshooting', 'networking', 'subnetting'],
  'HTTP & HTTPS': ['http', 'https'],
  'TLS & certificates': ['tls', 'ssl', 'certificates', 'pki'],
  'Python': ['python scripting'],
  'Bash': ['bash scripting', 'shell scripting'],
  'YAML & JSON': ['yaml', 'json'],
  'Go': ['golang', 'go programming', 'go language', 'go developer'],
  'APIs': ['api', 'api integration'],
  'REST APIs': ['rest api', 'restful'],
  'JavaScript': ['typescript', 'node.js', 'nodejs'],
  'Databases': ['sql', 'postgresql', 'postgres', 'mysql', 'database', 'databases'],
  'Apache': ['apache http server', 'apache httpd', 'httpd', 'apache web server'],
  'Reverse proxies & load balancing': ['reverse proxy', 'load balancer', 'load balancers', 'load balancing', 'haproxy'],
  'Caching & CDNs': ['cdn', 'cdns', 'caching', 'cloudfront', 'cloudflare', 'varnish'],
  'Firewalls': ['firewall', 'iptables', 'security groups'],
  'CI/CD': ['ci/cd', 'continuous integration', 'continuous delivery', 'continuous deployment'],
  'GitHub Actions': ['github actions'],
  'GitLab CI': ['gitlab', 'gitlab ci/cd'],
  'Testing': ['automated testing', 'test automation', 'unit tests', 'unit testing'],
  'Docker': ['containerization', 'containers', 'container'],
  'Docker Compose': ['docker compose', 'docker-compose'],
  'Container registries': ['container registry', 'ecr', 'acr', 'docker hub', 'artifact registry', 'harbor'],
  'Cloud concepts': ['cloud computing'],
  'Microsoft Azure': ['azure'],
  'AWS': ['amazon web services', 'ec2', 's3'],
  'Google Cloud': ['gcp', 'google cloud platform'],
  'Cloud networking': ['virtual network', 'vnet', 'vpc'],
  'Identity & access': ['iam', 'identity management', 'entra', 'active directory'],
  'Serverless': ['aws lambda', 'azure functions', 'cloud functions', 'cloud run'],
  'Cloud cost management': ['finops', 'cost optimization', 'cost optimisation', 'cloud cost'],
  'Terraform': ['terraform', 'opentofu'],
  'Infrastructure as Code': ['iac', 'infrastructure as code', 'bicep', 'cloudformation'],
  'Configuration management': ['puppet', 'chef', 'saltstack'],
  'Kubernetes': ['kubernetes', 'k8s'],
  'Helm': ['helm charts'],
  'Managed Kubernetes': ['aks', 'eks', 'gke'],
  'GitOps': ['argo cd', 'argocd', 'flux'],
  'Service mesh': ['istio', 'linkerd'],
  'Observability': ['monitoring', 'metrics', 'observability'],
  'Prometheus & Grafana': ['prometheus', 'grafana', 'promql'],
  'Log management': ['logging', 'log aggregation', 'elk', 'elasticsearch', 'loki', 'splunk'],
  'OpenTelemetry': ['otel'],
  'Site Reliability': ['sre', 'site reliability', 'slo', 'slos', 'sli', 'slis'],
  'Incident response': ['on-call', 'on call', 'incident management', 'postmortem', 'postmortems', 'pagerduty'],
  'DevSecOps': ['devsecops', 'security automation'],
  'Secrets management': ['hashicorp vault', 'key vault', 'secret management', 'secrets'],
  'Supply-chain security': ['sbom', 'sboms', 'slsa', 'software supply chain', 'supply chain security', 'sigstore', 'cosign'],
  'Policy as code': ['open policy agent', 'opa', 'rego', 'kyverno'],
  'AI agents': ['agentic', 'ai agent', 'ai agents'],
  'MCP & tool calling': ['mcp', 'model context protocol', 'tool calling'],
};

/** Technology names that are also everyday words; these match through their aliases only. */
const ALIAS_ONLY = new Set(['Go', 'Apache', 'Testing']);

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
    .filter((tech) => [...(ALIAS_ONLY.has(tech.name) ? [] : [tech.name]), ...(JOB_ALIASES[tech.name] || [])].some((term) => termPattern(term).test(text)))
    .map((tech) => tech.name);
}
