# Security Policy

## Scope

Anonimium is published as an engineering showcase. Do not assume that the repository is ready for an Internet-facing production deployment.

## Reporting a vulnerability

Do not open a public issue containing credentials, exploitable details, personal data, or a working attack against a live installation. Until a private security contact is configured for this repository, report security concerns to the repository owner through a private channel.

Please include:

- affected component and version/commit;
- a concise description of the security impact;
- reproducible steps or a proof of concept that does not access third-party data;
- any suggested mitigation.

## Deployment warning

Before deployment, review the security checklist in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). In particular, externalize secrets and deployment-specific configuration, restrict node-agent management interfaces, review subprocess usage, and test authentication and payment flows.
