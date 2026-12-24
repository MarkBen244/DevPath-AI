// How to prove each skill: two small builds that leave public evidence, and what a reviewer checks.
// Keep each build small enough to finish in a weekend, and each one verifiable from a link.
// Shape: name -> [[build, build], what a reviewer looks for]

export const proofIdeas = {
  'Computer systems': [
    ['Write a short report that profiles a program you run: its processes, memory use and the files it opens, with the commands you used to find out.', 'Fill a small disk or exhaust memory in a throwaway VM on purpose, then write up what broke, what the system logged and how you recovered.'],
    'Correct explanations backed by real command output, not copied definitions.',
  ],
  Linux: [
    ['Set up a Linux VM with a non-root user, key-only SSH, automatic security updates and a firewall, and document each step in a README.', 'Run a small service under systemd that restarts on failure, with its logs going to the journal.'],
    'Steps someone else could repeat, and permissions that are no wider than they need to be.',
  ],
  'Command line': [
    ['Answer five questions about a large log file (top IPs, error rate per hour, slowest requests) using only pipes of standard tools, and publish the one-liners with their output.', 'Write a cheat sheet of the commands you actually use, each with an example you ran.'],
    'Small tools combined with pipes, and commands that handle spaces and missing files.',
  ],
  'Terminal editors': [
    ['Publish your Vim or Neovim config in a dotfiles repository, with a comment on why each setting is there.', 'Record a short terminal session (for example with asciinema) of editing a config file over SSH: search, replace and save.'],
    'Comfort editing on a server with no graphical editor, shown rather than claimed.',
  ],
  'Git & GitHub': [
    ['Keep a project on GitHub with small, well-described commits, a feature branch merged through a pull request, and one resolved merge conflict.', 'Contribute a fix to someone else’s repository through a fork and pull request, even a documentation fix.'],
    'A readable history: commit messages that say why, and pull requests with a clear description.',
  ],
  Networking: [
    ['Diagram a small home or VM network: addresses, subnets, gateway and DNS server, and show the commands that confirm each piece.', 'Troubleshoot a deliberately broken connection (wrong port, blocked firewall, bad route) and write up how you found the cause.'],
    'Reasoning from evidence such as ip, ss, ping and traceroute output, layer by layer.',
  ],
  DNS: [
    ['Register or use a domain and set up A, CNAME, MX and TXT records for a small site, documenting what each one does.', 'Trace a lookup from the root servers down with dig +trace and explain each step in a short write-up.'],
    'Knowing why a record resolves the way it does, including caching and TTLs.',
  ],
  'HTTP & HTTPS': [
    ['Build a tiny server that returns different status codes, headers and caching rules, and show each with curl -v.', 'Audit the headers of a site you own (security headers, caching, compression) and publish before-and-after results.'],
    'Correct status codes and headers, explained with real requests and responses.',
  ],
  SSH: [
    ['Set up key-based SSH to a server with password login disabled, a jump host, and a ~/.ssh/config that makes it one command.', 'Use SSH port forwarding to reach a database that is not exposed to the internet, and document the setup.'],
    'Keys protected with a passphrase, no root login, and no private keys anywhere in the repository.',
  ],
  'TLS & certificates': [
    ['Serve a site over HTTPS with a free certificate that renews automatically, and show the renewal working.', 'Create your own certificate authority for a lab, issue a certificate from it and make a client trust it.'],
    'A valid chain, automated renewal and a clear explanation of what each file is.',
  ],
  Python: [
    ['Write a command-line tool that calls a public API, handles errors and rate limits, and saves results to a file, with tests.', 'Automate a chore you actually do, such as cleaning up old files or checking for expiring certificates.'],
    'Readable code with functions, error handling, a requirements file and at least a few tests.',
  ],
  Bash: [
    ['Write a backup script that rotates old copies, logs what it did and fails loudly on errors (set -euo pipefail).', 'Write a server setup script that is safe to run twice, and pass it through ShellCheck.'],
    'Quoted variables, clear exit codes and no warnings from ShellCheck.',
  ],
  'YAML & JSON': [
    ['Write a script that validates a set of YAML config files against a JSON Schema and run it in CI.', 'Convert between YAML and JSON with a tool such as yq or jq, and explain the gotchas (anchors, implicit types such as "no" becoming false).'],
    'Valid, consistently indented files, and an understanding of where types change between formats.',
  ],
  Go: [
    ['Build a small CLI or HTTP health checker in Go, with tests and a release binary built for two platforms.', 'Write a Go program that watches several URLs at once using goroutines and reports which are slow.'],
    'Idiomatic error handling, go vet and tests passing, and a README showing how to run it.',
  ],
  PowerShell: [
    ['Write a PowerShell script that audits a Windows machine (services, disk space, installed updates) and outputs a report.', 'Automate creating users or folders from a CSV file, with a dry-run switch.'],
    'Approved verbs, parameters instead of hard-coded values, and safe defaults such as -WhatIf.',
  ],
  APIs: [
    ['Build a script that pulls data from two public APIs, combines it and handles pagination and errors.', 'Document a small API you use with a Postman collection or an OpenAPI file that someone else could run.'],
    'Handling of authentication, pagination, retries and error responses, not just the happy path.',
  ],
  Automation: [
    ['Pick a manual task you repeat and automate it end to end, then measure the time saved in the README.', 'Schedule a job (cron or a CI schedule) that checks something and alerts you when it fails.'],
    'A real problem solved, with the automation safe to rerun and easy to turn off.',
  ],
  'HTML & CSS': [
    ['Build and deploy a small accessible page that works on a phone, and run an accessibility checker on it.', 'Create a status page for one of your services in plain HTML and CSS.'],
    'Semantic HTML, a layout that holds up on small screens, and a passing accessibility check.',
  ],
  JavaScript: [
    ['Build a small interactive page that fetches data from an API and handles loading and error states.', 'Write a Node.js script that automates a task, with a package.json and tests.'],
    'Async code that handles failures, and code that runs without errors in the console.',
  ],
  'Backend development': [
    ['Build a small web service with one database table, input validation and a health-check endpoint.', 'Add structured logging and configuration through environment variables to a service you wrote.'],
    'Clear separation of configuration from code, validation of input and sensible error responses.',
  ],
  'REST APIs': [
    ['Design and build a small REST API with proper methods, status codes and pagination, documented with OpenAPI.', 'Add authentication and rate limiting to an API, and show what a client sees when it is limited.'],
    'Consistent resource names, correct status codes and documentation that matches the behaviour.',
  ],
  Databases: [
    ['Design a small schema, load sample data and write queries that use joins and an index, showing the speed-up from EXPLAIN.', 'Set up automated backups for a database and prove a restore works.'],
    'A tested restore, not just a backup, and indexes chosen from real query plans.',
  ],
  Nginx: [
    ['Serve a static site and proxy an app with Nginx, with HTTPS, gzip and caching headers configured.', 'Set up Nginx to return a maintenance page and rate limit a noisy endpoint.'],
    'A config that passes nginx -t, explained block by block, with secure defaults.',
  ],
  Apache: [
    ['Host two sites on one Apache server with virtual hosts and HTTPS.', 'Configure Apache as a reverse proxy in front of an app, and compare it with an Nginx setup.'],
    'Working virtual hosts, only the modules you need enabled, and no default pages exposed.',
  ],
  'Reverse proxies & load balancing': [
    ['Run two copies of an app behind a load balancer and show traffic moving to one when the other is stopped.', 'Add health checks and sticky sessions to a load-balanced setup, and explain when you would use each.'],
    'Failover that you demonstrated, with health checks rather than hope.',
  ],
  'Caching & CDNs': [
    ['Put a CDN in front of a site and show cache hits and misses in the response headers.', 'Add an application cache (for example Redis) to a slow endpoint and measure the before-and-after response time.'],
    'Measured improvements and a clear rule for when cached content is refreshed.',
  ],
  Firewalls: [
    ['Lock a server down to only the ports it needs with ufw, nftables or a cloud security group, and document each rule.', 'Scan your own server with nmap before and after hardening, and publish the results.'],
    'Default-deny rules with a written reason for each opening.',
  ],
  'CI/CD': [
    ['Build a pipeline that tests, builds and deploys a small app on every push, with a manual approval before production.', 'Add a rollback step to a pipeline and show it restoring the previous version.'],
    'Green runs you can open, fast feedback, and secrets kept out of logs.',
  ],
  'GitHub Actions': [
    ['Write a workflow that lints, tests and builds on pull requests, using a cache to speed it up.', 'Publish a Docker image to a registry from Actions, authenticating with OIDC or a scoped token.'],
    'Visible workflow runs, pinned action versions and minimal token permissions.',
  ],
  'GitLab CI': [
    ['Create a GitLab pipeline with build, test and deploy stages, and artifacts passed between jobs.', 'Use rules so that a deploy job only runs on the main branch or a tag.'],
    'A readable .gitlab-ci.yml with stages that fail fast and protected variables for secrets.',
  ],
  Jenkins: [
    ['Run Jenkins in a container and build a project with a declarative Jenkinsfile kept in the repository.', 'Set up a Jenkins agent and run a build on it instead of the controller.'],
    'Pipeline as code, credentials stored in Jenkins rather than the script, and builds that run off the controller.',
  ],
  Testing: [
    ['Add unit tests and one integration test to a project and run them in CI with a coverage report.', 'Write a smoke test that checks a deployed service is healthy, and run it after each deploy.'],
    'Tests that would catch a real regression, running automatically on every change.',
  ],
  Docker: [
    ['Containerise an app with a multi-stage Dockerfile that runs as a non-root user, and report the image size.', 'Take an existing Dockerfile and make it smaller and faster to build, documenting each change.'],
    'Small images, a non-root user, a .dockerignore and no secrets baked into layers.',
  ],
  'Docker Compose': [
    ['Run an app, a database and a cache together with Compose, with health checks and a named volume for data.', 'Write a Compose file that lets a new developer start the whole project with one command.'],
    'One command to start, data that survives a restart, and environment settings outside the file.',
  ],
  'Container registries': [
    ['Push versioned images to a registry from CI, tagged with the commit hash, and pull them on another machine.', 'Turn on image scanning in a registry and fix one finding.'],
    'Meaningful tags instead of only latest, and access limited to who needs it.',
  ],
  'Cloud concepts': [
    ['Write a one-page comparison of IaaS, PaaS and serverless for one app you built, with a cost estimate for each.', 'Draw the architecture of a small cloud deployment and explain how it handles one zone failing.'],
    'Trade-offs explained in your own words for a real workload.',
  ],
  'Microsoft Azure': [
    ['Deploy a small app to Azure App Service or a VM, with a managed identity and the setup written as code.', 'Set up an Azure budget alert and tear everything down with one command when you are done.'],
    'Resources created from code, least-privilege access and a clean teardown.',
  ],
  AWS: [
    ['Deploy a small app on AWS with an IAM role instead of access keys, and write the setup as code.', 'Host a static site on S3 behind CloudFront with HTTPS, and set a billing alarm.'],
    'IAM roles instead of long-lived keys, infrastructure as code and a cost guard.',
  ],
  'Google Cloud': [
    ['Deploy a container to Cloud Run with a dedicated service account and the setup written as code.', 'Set a budget alert and a project-level cleanup script, and show the project left empty afterwards.'],
    'Dedicated service accounts, infrastructure as code and a clean teardown.',
  ],
  'Compute & storage': [
    ['Compare running the same app on a VM, a container service and a serverless function, and write up cost and start-up time.', 'Store files in object storage with lifecycle rules that move old files to cheaper storage.'],
    'Choices justified by measurements, and storage that is private by default.',
  ],
  'Cloud networking': [
    ['Build a VPC with public and private subnets, a NAT gateway and a database that is only reachable privately.', 'Draw your network and prove with tests which paths are open and which are blocked.'],
    'Private resources that really are private, proven with a test rather than a diagram alone.',
  ],
  'Identity & access': [
    ['Write a least-privilege policy for a CI job, then show what happens when it tries to do something it should not.', 'Replace a long-lived access key with a role or workload identity, and document the change.'],
    'Permissions scoped to specific actions and resources, with no wildcards left unexplained.',
  ],
  Serverless: [
    ['Build an API with serverless functions that writes to a managed database, defined as code.', 'Trigger a function from a file upload or schedule, with retries and a dead-letter queue for failures.'],
    'Functions defined as code, with timeouts, failure handling and logs you can show.',
  ],
  'Cloud cost management': [
    ['Tag the resources of a project, build a cost report by tag and set alerts at two thresholds.', 'Find and remove waste in a test account (idle VMs, unattached disks, old snapshots) and report the savings.'],
    'Costs you can explain line by line, and alerts that would fire before a surprise bill.',
  ],
  'Infrastructure as Code': [
    ['Recreate a small environment from scratch with code, destroy it and recreate it to prove it works.', 'Show a plan output in a pull request so changes are reviewed before they are applied.'],
    'Everything recreated from the repository, with changes reviewed as plans.',
  ],
  Terraform: [
    ['Write Terraform for a small cloud setup with a reusable module, remote state and variables per environment.', 'Run terraform fmt, validate and plan in CI on every pull request.'],
    'Remote state with locking, modules with clear inputs, and no secrets in the state or code.',
  ],
  'Configuration management': [
    ['Configure two servers to an identical state with a configuration tool, and show that a second run changes nothing.', 'Detect and correct drift after changing a setting by hand on one server.'],
    'Idempotent runs and configuration kept in version control.',
  ],
  Ansible: [
    ['Write a playbook with roles that installs and configures a web server, and show a second run reporting no changes.', 'Store a secret with Ansible Vault and use it in a playbook without committing it in plain text.'],
    'Idempotent playbooks, roles instead of one long file, and secrets encrypted.',
  ],
  Pulumi: [
    ['Define a small cloud stack with Pulumi in a language you know, with a test for one resource.', 'Use stacks to deploy the same code to dev and prod with different settings.'],
    'Infrastructure code with tests and separate stacks per environment.',
  ],
  Kubernetes: [
    ['Deploy an app to a local cluster (kind or minikube) with a Deployment, Service, ConfigMap, readiness probe and resource limits.', 'Roll out a new version, break it on purpose and roll back, documenting the commands.'],
    'Probes, resource requests and limits, and manifests kept in the repository.',
  ],
  Helm: [
    ['Package an app as a Helm chart with values for two environments, and lint it in CI.', 'Upgrade and roll back a release with Helm, and show the release history.'],
    'A chart with sensible defaults, documented values and a passing helm lint.',
  ],
  'Managed Kubernetes': [
    ['Create a small managed cluster (EKS, AKS or GKE) with code, deploy an app with an ingress, then destroy it.', 'Set up cluster autoscaling and show nodes being added under load.'],
    'A cluster created and destroyed from code, with access controlled through the cloud’s identity system.',
  ],
  GitOps: [
    ['Set up Argo CD or Flux so a cluster follows a Git repository, and show a change in Git rolling out by itself.', 'Show drift being corrected: change something by hand in the cluster and watch it revert.'],
    'Git as the only way to change the cluster, with drift corrected automatically.',
  ],
  'Service mesh': [
    ['Add a service mesh to two services and turn on mutual TLS between them.', 'Use the mesh to shift a percentage of traffic to a new version, and show the split.'],
    'A clear reason for the mesh, with mTLS and traffic rules you demonstrated.',
  ],
  Observability: [
    ['Instrument a small app with logs, metrics and traces, and use them to find a slow request you added on purpose.', 'Write the three questions you would ask during an outage and show which signal answers each one.'],
    'Finding the cause of a problem from the signals, not just collecting them.',
  ],
  'Prometheus & Grafana': [
    ['Monitor an app with Prometheus and build a Grafana dashboard for its request rate, errors and latency.', 'Write an alert rule for high error rate and show it firing and resolving.'],
    'Dashboards built around useful questions, and alerts that fire for real problems.',
  ],
  'Log management': [
    ['Send logs from two services to one place (for example Loki or OpenSearch) and query them by request ID.', 'Switch a service to structured JSON logs and show a query that was impossible before.'],
    'Structured logs, a sensible retention period and no secrets or personal data in them.',
  ],
  OpenTelemetry: [
    ['Add OpenTelemetry tracing to two services that call each other and show one trace spanning both.', 'Export traces and metrics through an OpenTelemetry Collector to a backend you can open.'],
    'Context passed between services so one request shows as one trace.',
  ],
  'Site Reliability': [
    ['Define an SLO for a service you run, measure it for two weeks and publish the error-budget report.', 'Write a runbook for a likely failure and test it by causing that failure in a lab.'],
    'SLOs based on what users feel, and decisions driven by the error budget.',
  ],
  'Incident response': [
    ['Run a game day on a lab system: break something, respond with a runbook and write a blameless postmortem.', 'Set up on-call alert routing for a personal project with a clear escalation path.'],
    'A blameless postmortem with a timeline, root cause and follow-up actions that were done.',
  ],
  DevSecOps: [
    ['Add dependency scanning, secret scanning and a static analysis check to a CI pipeline, and fix what they find.', 'Write a short threat model for a small app you built, and show one control you added because of it.'],
    'Security checks that run on every change, with findings fixed or explained.',
  ],
  'Secrets management': [
    ['Move an app’s secrets out of code into a secrets manager or sealed secrets, and show the app reading them at runtime.', 'Rotate a secret without downtime and document the steps.'],
    'No secrets in the repository history, access limited by identity, and rotation shown.',
  ],
  'Supply-chain security': [
    ['Generate an SBOM for an image, sign the image and verify the signature before deploying it.', 'Pin dependencies and actions to exact versions, and turn on automated update pull requests.'],
    'Signed artifacts, a bill of materials and dependencies pinned and kept up to date.',
  ],
  'Policy as code': [
    ['Write a policy (OPA, Kyverno or Sentinel) that blocks containers running as root, and show it rejecting one.', 'Check Terraform plans against a policy in CI, and show a pull request failing it.'],
    'Policies tested with examples that pass and fail, running automatically.',
  ],
  'AI coding assistants': [
    ['Build a small tool with an AI assistant and write up what it got wrong and how you checked its output.', 'Use an assistant to write tests for code you wrote, then review and fix the weak ones.'],
    'Your own review of the AI’s output: what you accepted, changed and rejected, and why.',
  ],
  'AI agents': [
    ['Build an agent that completes a narrow ops task (for example summarising failed CI runs) with clear limits on what it can do.', 'Add logging to an agent so every tool call and result can be reviewed afterwards.'],
    'A narrow, useful job with guardrails, and a record of what the agent did.',
  ],
  'MCP & tool calling': [
    ['Write a small MCP server that exposes one read-only tool, such as querying service status.', 'Build a model tool call that validates its inputs and refuses unsafe requests.'],
    'Tools with validated inputs, least privilege and clear descriptions.',
  ],
  'Agentic workflows': [
    ['Automate a multi-step task with an agent that hands off to a person for approval before any change.', 'Measure an agent workflow on ten real examples and publish how often it was right.'],
    'A person approving risky steps, and results measured rather than assumed.',
  ],
};

/** How to prove a skill: { builds: [string, string], check: string }, or null for unknown names. */
export function proofFor(name) {
  const entry = proofIdeas[name];
  return entry ? { builds: entry[0], check: entry[1] } : null;
}
