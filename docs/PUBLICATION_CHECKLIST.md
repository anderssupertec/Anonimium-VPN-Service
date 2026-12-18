# GitHub publication checklist

Complete this checklist against the exact commit that will be pushed. The current source tree has been cleaned of obvious editor/AI collaboration comments, but that is separate from a security and publication review.

## Required before switching the repository to public

- [ ] Review every deployment-specific value in `auth.cjs`, `server.cjs`, `sync-traffic.js`, `monthly-reset.js`, `node_agents/`, and both Telegram bot directories.
- [ ] Confirm whether the two static Hysteria2 obfuscation-password values embedded in generated connection URIs are test values. If they were ever used by a live deployment, rotate them and replace source literals with runtime configuration.
- [ ] Replace or remove SMTP placeholder credentials and move SMTP configuration to environment variables.
- [ ] Confirm all agent tokens, VPN node addresses, VPN hostnames, hub credentials, public keys, and database paths are placeholders or safe for publication.
- [ ] Run a secret scanner against the working tree and the complete Git history (for example, Gitleaks or GitHub secret scanning). A clean current tree does not prove that earlier commits contain no secrets.
- [ ] Confirm that no production database, database backup, `.env` file, private key, log, customer configuration, or user data is staged.
- [ ] Review the repository's third-party asset licenses and add an explicit project license if reuse is intended.
- [ ] Run dependency installation, production build, lint, and the relevant integration tests in a clean environment.
- [ ] Verify that the README's architecture and configuration statements match the final commit.

## Recommended before inviting technical review

- [ ] Add automated tests for session lifecycle, user ownership checks, admin allowlisting, payment signature validation, callback idempotency, and node-agent request authorization.
- [ ] Add a reproducible deployment guide and service definitions (systemd or container orchestration) if deployment is part of the intended showcase.
- [ ] Document the expected database schema lifecycle and backup/restore procedure.
- [ ] Add a short demo walkthrough or screenshots that contain no live credentials, hostnames, customer information, or active VPN profiles.
- [ ] Add repository topics and a concise GitHub description.

## Current review notes

- The root `.gitignore` excludes environment files, SQLite databases, logs, private-key file extensions, dependency directories, and build output. It does not remove files that were already committed; inspect the Git index and history separately.
- `node_agents/` contains source snapshots with deployment-specific placeholders. The agents bind to `0.0.0.0` in their current source and must not be exposed publicly without network restrictions.
- Some VPN node addresses and agent credentials are still hard-coded placeholders in the application. Configuration is not yet fully centralized.
- This repository preparation did not run a Bun dependency install, full production build, live Cardlink transaction, or end-to-end VPN-node test.

## Network-security claims to verify before publication

- [ ] Confirm the deployed node-to-node/private management path uses AmneziaWG 2.0 and that the repository documentation accurately describes which hosts are members of that overlay.
- [ ] Verify from an external network that TCP ports `4000`, `5000`, and `5001` are not reachable. Do not infer this from source code: the current auth service and agent listeners bind without a private-interface restriction.
- [ ] Verify firewall rules permit management API access only from the intended private control-plane/overlay addresses.
- [ ] Confirm whether agent traffic is plain HTTP inside the encrypted AmneziaWG overlay; do not label it HTTPS or mTLS unless separately configured and tested.
- [ ] Do not claim mTLS unless the server requires and validates client certificates, maps certificate identities to authorization, and has an operational certificate issuance, rotation, and revocation process.
- [ ] Check whether agent tokens are unique per node and rotate any shared or previously exposed credentials.
