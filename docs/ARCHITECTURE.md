# Security Architecture and Trust Boundaries

## 1. Purpose and scope

This document describes Anonimium from a DevSecOps and infrastructure-security perspective. It covers the separation of control and data planes, private network topology, API trust boundaries, identity and authorization controls, node-agent operations, payment integrity, and known risks.

The repository contains application and agent source snapshots. The AmneziaWG 2.0 overlay and firewall isolation described below are properties of the deployed infrastructure. They are not automatically created or verified by this repository.

## 2. Architecture principles

1. **Separate control plane from data plane.** The web application manages accounts, subscriptions, configuration lifecycle, and node operations. User VPN packets do not traverse the web gateway or auth service.
2. **Minimize management-plane reachability.** Node-management and statistics interfaces are intended to be reachable only over private network paths, not from the public Internet.
3. **Use layered access controls.** Network restrictions are combined with server-side session validation, role/allowlist checks, and node-agent shared-secret authentication.
4. **Treat internal APIs as security boundaries.** Being on a private network does not make a request inherently trusted; API authentication and authorization remain necessary.
5. **Keep billing decisions server-side.** Client-submitted prices are not authoritative; persisted order state governs callback fulfillment.

## 3. Logical and network topology

```mermaid
flowchart TB
    subgraph Public[Public Internet]
        User[Browser / Telegram Mini App]
        Cardlink[Cardlink]
        Telegram[Telegram API]
        SMTP[SMTP provider]
    end

    subgraph Edge[Public edge]
        Gateway[HTTPS gateway\nserver.cjs :3000]
    end

    subgraph CP[Control-plane host]
        API[Auth / application API\nauth.cjs :4000]
        DB[(SQLite)]
        Jobs[Traffic sync and scheduled jobs]
    end

    subgraph Private[Private AmneziaWG 2.0 network]
        NodeA[Node A agent :5000]
        NodeB[Node B agent :5000]
        StatsA[Node A stats :5001]
        StatsB[Node B stats :5001]
        VPNA[VPN services A]
        VPNB[VPN services B]
    end

    User -->|HTTPS| Gateway
    Gateway -->|Local proxy| API
    API <--> DB
    API -->|HTTP API + X-Agent-Token over private path| NodeA
    API -->|HTTP API + X-Agent-Token over private path| NodeB
    Jobs --> StatsA
    Jobs --> StatsB
    NodeA --> VPNA
    NodeB --> VPNB
    Cardlink -->|Result callback| Gateway
    API --> Cardlink
    API <--> Telegram
    API --> SMTP
    User -->|VPN protocols; separate data plane| VPNA
    User -->|VPN protocols; separate data plane| VPNB
```

### Network exposure model

| Interface | Intended reachability | Security boundary |
|---|---|---|
| Public gateway `3000` | Public HTTPS entry point | TLS termination, reverse-proxy policy, application controls |
| Auth/application API `4000` | Internal to the control-plane host / local proxy | Must be blocked from direct external access by host/network policy |
| Node-agent API `5000` | Private management network only | AmneziaWG private path plus firewall allowlist and `X-Agent-Token` |
| Node statistics `5001` | Private management network only | Firewall allowlist/private routing; credentials and access policy must be reviewed |
| VPN listener ports | Public or otherwise client-reachable as required by VPN service | Separate VPN data-plane policy; not the web control plane |

**Important implementation detail:** `auth.cjs` listens on port `4000` without an explicit host binding. The Python agents also bind to `0.0.0.0:5000`. Therefore, the source code does not itself enforce interface-level isolation. The deployed firewall/routing policy must block direct public access to these ports. Where practical, binding internal services to loopback or the private overlay interface provides an additional safeguard.

The management path uses private AmneziaWG 2.0 connectivity in the deployed topology. HTTP agent requests are therefore carried inside the encrypted private overlay; the agent API still performs its own token check. Do not describe this as HTTPS or mTLS unless those are separately configured and verified.

## 4. Component responsibilities

### Public gateway — `server.cjs`

- Listens on port `3000` by default.
- Serves the web application SSR handler.
- Proxies API paths to `localhost:4000`.
- Forwards session cookies to the internal auth/application service and relays authentication cookies where required.
- Acts as the intended public HTTP entry point; it is not the authority for user identity or administrator privileges.

### Auth and application API — `auth.cjs`

- Handles registration, email verification, login, logout, and session validation.
- Validates Telegram Mini App authentication data.
- Owns user-scoped account and VPN subscription operations.
- Handles tariff selection, order persistence, payment callbacks, and fulfillment.
- Enforces administrator access using the `ADMIN_EMAILS` allowlist.
- Initiates node-agent management requests.

### Node agents — `node_agents/`

- Expose HTTP management endpoints on port `5000`.
- Authenticate requests using the `X-Agent-Token` header.
- Perform local VPN service operations, including provisioning and lifecycle changes.
- Have access to node-local service configuration and/or databases and invoke operating-system commands.

The agent processes are highly privileged components. Their OS account, `sudoers` policy, file permissions, command construction, input validation, and restart/update process are part of the security boundary. The checked-in files are source snapshots, not hardened service unit definitions.

### Background jobs

- `sync-traffic.js` collects usage information from node-side endpoints and can trigger quota/expiry enforcement.
- `monthly-reset.js` maintains periodic usage accounting.

These jobs have access to node endpoints and application state. Their runtime identity, credentials, scheduling, and database access should be constrained independently from the interactive web process.

## 5. API security model

### Intended request flow

1. The client connects to the public gateway over HTTPS.
2. The gateway proxies the API request to the internal auth/application service.
3. The auth service validates the session cookie against a server-side session record.
4. The authenticated user identity is derived from the session, not accepted as an authorization fact from browser state.
5. Administrative endpoints additionally check the server-side administrator allowlist.
6. When a node operation is required, the control plane sends a request to the relevant agent over the private management path with `X-Agent-Token`.
7. The agent checks the token before processing the management request.

### User session controls

- Session tokens are generated using a cryptographically secure random source.
- The browser receives an opaque cookie configured with `HttpOnly`, `Secure`, and `SameSite=Strict`.
- SQLite stores a SHA-256 hash of the session token rather than the raw cookie value.
- Protected handlers validate the session server-side and derive the user identity from the validated record.
- Logout revokes the server-side session.

The cookie attributes reduce exposure, but do not replace TLS, CSRF analysis, session expiration/revocation policy, or protection against XSS.

### Administrator authorization

Administrator access is based on the authenticated account and the server-side `ADMIN_EMAILS` allowlist. If the allowlist is missing or empty, administrative routes fail closed. The frontend's admin UI is not an authorization boundary.

### Node-agent API authentication

The agent API uses a shared secret in `X-Agent-Token`. This is application-layer authentication layered on top of private network reachability. It is not mutual TLS and does not provide per-client certificate identity. A shared token also creates a rotation and blast-radius concern if reused across multiple nodes; unique per-node secrets are preferable.

The current source snapshots show agent listeners bound to `0.0.0.0`. Firewall policy must ensure that port `5000` is not reachable from public networks. The same external verification is required for statistics interfaces on port `5001`.

## 6. AmneziaWG 2.0 private transport and mTLS decision

The deployed topology uses private AmneziaWG 2.0 channels for communication between VPN nodes and the private management network. The design goal is to keep node-management APIs off the public Internet and carry management traffic through an encrypted overlay.

This transport layer does not replace application-layer authentication. The agent API therefore retains its `X-Agent-Token` check.

**mTLS status:** mTLS is not documented or implemented as an agent API control in the checked-in source. The accurate security statement is: *private AmneziaWG 2.0 transport + network/firewall restrictions + token-authenticated HTTP agent API*. Do not claim mTLS unless certificates are actually provisioned, client certificates are required and verified by the server, certificate identities are mapped to authorization policy, and renewal/revocation are operationally managed.

mTLS may be a useful additional layer if the threat model requires independent workload identity or if management traffic must cross networks where overlay membership alone is insufficient. It should be evaluated against operational complexity and key custody. If the control-plane host is fully compromised, an attacker may also gain access to the agent token and the ability to issue legitimate management commands. mTLS does not automatically solve that problem if the control plane also holds the client private key.

## 7. Threat model and residual risks

| Threat | Existing mitigation / design | Residual risk / next step |
|---|---|---|
| Internet scanning of management APIs | Management ports are intended to be private and filtered by firewall policy | Verify externally; source listeners bind to all interfaces |
| Stolen browser session | HttpOnly/Secure/SameSite cookie; server-side session validation and revocation | Add monitoring, session inventory, anomaly detection, and explicit lifetime policy |
| User changes another user's identifier | Protected operations derive identity from validated session | Test every user-scoped route for ownership/IDOR regressions |
| Unauthorized admin access | Server-side email allowlist, fail-closed when unset | Add stronger admin MFA and audit trail for privileged actions |
| Forged or replayed payment callback | Signature validation, stored order reconciliation, duplicate-fulfillment guard | Verify provider-specific canonicalization, amount/currency checks, and sandbox behavior |
| Compromised node agent | Private network path plus agent token | Agent has powerful local capabilities; reduce OS privileges, constrain sudo, isolate process, rotate per-node token |
| Compromised control-plane host | Network segmentation limits direct public exposure of node APIs | Control plane is a high-trust component and can issue management actions; define recovery, credential rotation, and node re-enrollment procedures |
| Secret leakage from source or Git history | Placeholders are used in the public-preparation copy | Run secret scanning across full history; externalize all live configuration and rotate anything ever committed |
| Malicious or malformed API input | Some route-level validation and sanitization exist | Review all routes and agent commands; add schema validation, body limits, timeouts, and fuzz/regression tests |
| Abuse of privileged shell commands | Agent endpoints require a token | Review `shell=True`, command interpolation, sudo rules, path handling, and least privilege |
| Data loss or database disclosure | SQLite stores application state locally | Define encrypted backups, filesystem permissions, retention, restore drills, and incident response |

## 8. Payment integrity flow

1. The client submits requested tariff/subscription items.
2. The backend calculates the amount using its own tariff catalogue; client-provided amount is not authoritative.
3. The order and its items are persisted before the provider API request.
4. Cardlink sends a server-to-server result callback to `/api/payment/callback`.
5. The backend validates the callback signature and reconciles it with stored order and transaction state.
6. Fulfillment is guarded against duplicate processing so repeated callbacks do not apply the same purchase twice.

A live Cardlink transaction and full provider sandbox test have not been performed as part of this repository preparation.

## 9. DevSecOps hardening backlog

Prioritize improvements by risk rather than adding security mechanisms for appearance:

### P0 — before public repository release / any new deployment
- Run Gitleaks or equivalent against the full Git history, not only the current tree.
- Confirm all embedded tokens, node addresses, SMTP values, VPN credentials, and service paths are placeholders; rotate any value that was ever live and committed.
- Verify firewall rules from an external host and from an untrusted node; confirm ports `4000`, `5000`, and `5001` are not publicly reachable.
- Confirm only intended VPN service ports are exposed to clients.

### P1 — reduce attack surface and blast radius
- Bind internal API and agents to loopback/private interfaces where practical.
- Replace shared agent credentials with unique per-node secrets and a documented rotation/revocation workflow.
- Run agents under dedicated unprivileged service accounts; narrowly scope sudo permissions to required commands.
- Remove shell interpolation where possible; use argument arrays, strict input schemas, timeouts, and explicit exit-code handling.
- Move all deployment configuration into validated environment/config files or a secret manager.
- Add structured audit logs for admin actions, node lifecycle changes, payment callbacks, and authentication events.

### P2 — assurance and operations
- Add unit/integration tests for authentication, authorization, IDOR, agent API access, callback signature validation, and idempotency.
- Add dependency scanning, SBOM generation, secret scanning in CI, and reproducible build checks.
- Add API rate limits, request-size limits, security headers, centralized logs, alerting, and incident response procedures.
- Document database encryption-at-rest assumptions, backup/restore, retention, and disaster recovery.
- Evaluate mTLS only if it adds an independent identity boundary beyond the existing private overlay and token controls.

## 10. Verification boundaries

This document is an architecture description and source-level review, not a penetration-test report. The repository preparation included JavaScript syntax checks and archive integrity checks. It did not include a clean dependency installation, complete production build, live payment transaction, external firewall scan, packet capture, mTLS verification, penetration test, or end-to-end VPN-node test. Deployment-specific controls must be verified in the actual environment.
