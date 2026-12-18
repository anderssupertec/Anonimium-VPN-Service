# Anonimium VPN — DevSecOps Architecture Case Study

**A self-hosted VPN control plane designed around network isolation, a separated data plane, authenticated management APIs, and controlled infrastructure operations.**

Anonimium VPN is presented here as an infrastructure-security and DevSecOps case study rather than as a frontend or application-development showcase. The repository contains the control-plane application, authentication and billing logic, node-management agents, and operational scripts used to manage a distributed VPN environment.

> **Scope and status.** This is a portfolio repository containing application and agent source snapshots. It is not a turnkey deployment, a formal security certification, or a claim of production readiness. The network topology described below reflects the deployed design; firewall rules, routing, and host configuration are infrastructure controls and are not fully provisioned by this repository.

## Security architecture at a glance

- **Separated control and data planes.** The web application and API manage identities, subscriptions, configuration lifecycle, and node operations. End-user VPN traffic does not traverse the web gateway or authentication service.
- **Private inter-node transport.** VPN nodes communicate over private **AmneziaWG 2.0** channels. Node-management traffic is carried over the private overlay rather than exposed as public management endpoints.
- **No public management API surface.** The node-agent API (`5000`) and node statistics interface (`5001`) are not intended to be reachable from the public Internet. Access is restricted at the network/firewall layer to the private management path. The auth/application API (`4000`) is an internal service proxied by the public gateway and must likewise remain inaccessible directly from external networks.
- **Application-layer authentication.** Node-agent requests use an `X-Agent-Token` shared secret in addition to network isolation. User sessions are validated server-side; administrator access is separately allowlisted.
- **Payment integrity controls.** Tariff prices are calculated server-side, orders are persisted before provider interaction, and callbacks are checked against stored order state with duplicate-fulfillment protection.

## High-level topology

```mermaid
flowchart TB
    subgraph Internet[Public Internet]
        Browser[Browser / Telegram Mini App]
        Provider[Cardlink payment provider]
        Telegram[Telegram services]
        SMTP[SMTP provider]
    end

    subgraph Edge[Public edge]
        Gateway[HTTPS gateway + SSR\nExpress :3000]
    end

    subgraph Control[Control-plane host / private service boundary]
        API[Auth and application API\nExpress :4000]
        DB[(SQLite state)]
        Jobs[Traffic sync / monthly jobs]
    end

    subgraph Overlay[Private AmneziaWG 2.0 overlay]
        AgentA[Node A management agent\n:5000]
        AgentB[Node B management agent\n:5000]
        StatsA[Node A statistics\n:5001]
        StatsB[Node B statistics\n:5001]
        VPNA[VPN services — Node A]
        VPNB[VPN services — Node B]
    end

    Browser -->|HTTPS| Gateway
    Gateway -->|Internal proxy| API
    API <--> DB
    API -->|Token-authenticated management API| AgentA
    API -->|Token-authenticated management API| AgentB
    Jobs -->|Private stats / management path| StatsA
    Jobs -->|Private stats / management path| StatsB
    AgentA --> VPNA
    AgentB --> VPNB
    Provider -->|Signed result callback| Gateway
    API -->|Payment request| Provider
    API <--> Telegram
    API --> SMTP
    Browser -->|VPN protocols; separate data plane| VPNA
    Browser -->|VPN protocols; separate data plane| VPNB
```

**Network boundary clarification:** the agents currently bind to `0.0.0.0` in their source snapshots. Their non-public status is therefore a deployment property enforced by host/network firewall policy and private routing—not by the Python listener itself. The same principle applies to the internal API on port `4000`: the gateway proxies to it locally, and the deployment must prevent direct external access.

## Security controls and design decisions

| Area | Design / control | Security purpose |
|---|---|---|
| Network segmentation | Private AmneziaWG 2.0 overlay for node-to-node/private management connectivity | Limits management-plane reachability to the private network path |
| Public attack surface | Public HTTPS gateway separated from internal API and node-agent interfaces | Avoids exposing management endpoints as public services |
| VPN data plane | Client VPN sessions terminate on VPN infrastructure, not on the web application | Limits coupling between customer traffic and control-plane availability |
| User authentication | Opaque random session cookie; server-side session record stores token hash | Prevents browser-side state from acting as authentication authority |
| Session cookie | `HttpOnly`, `Secure`, `SameSite=Strict` | Reduces script access and cross-site cookie exposure |
| Authorization | Protected operations derive identity from the validated session; admin allowlist is server-side and fails closed when unset | Reduces reliance on client-supplied user identifiers and UI-only admin checks |
| Node API | `X-Agent-Token` authentication, combined with private network restrictions | Adds application-layer authorization to network-level isolation |
| Payment flow | Server-side pricing, persisted order state, callback signature validation, idempotent fulfillment guard | Reduces price-tampering and duplicate callback risks |
| Operations | Traffic synchronization and scheduled subscription/usage maintenance | Automates lifecycle enforcement and usage accounting |

Further detail, including trust boundaries and limitations, is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## API and trust-boundary model

The API is not treated as trusted merely because it is internal. The intended request path is:

1. A user or Telegram Mini App reaches the public gateway over HTTPS.
2. The gateway proxies application requests to the internal auth/application service.
3. The auth service validates the session and derives the caller identity server-side before protected operations.
4. For node lifecycle actions, the control plane calls a node agent over the private management network and supplies the node-agent shared secret.
5. The agent performs a limited set of local VPN-management operations.

The agent token is an additional control, not a substitute for network isolation. A compromised control-plane host may expose credentials and the ability to issue management commands; this is an explicit trust concentration in the current architecture. See the threat-model section in the architecture document.

## Mutual TLS (mTLS)

**mTLS is not claimed as an implemented control for the node-agent API in this repository.** The current agent API uses a shared token (`X-Agent-Token`) over the private AmneziaWG transport. This is an intentional distinction: encrypted private transport and application-level shared-secret authentication are present in the described deployment, while certificate-based mutual authentication at the HTTP layer is not documented as deployed.

mTLS could provide independently verifiable service identities and an additional authorization boundary, especially if the private overlay or host trust model changes. It would not replace segmentation, firewall policy, least privilege, or secret management; compromise of the control-plane host may also expose client credentials or signing material unless key custody is designed separately. For this portfolio version, an accurate description of the existing controls is stronger than an unsupported mTLS claim.

## Repository map

```text
.
├── README.md                         # DevSecOps-oriented project overview
├── SECURITY.md                       # Vulnerability reporting and security scope
├── ADMIN_ACCESS.md                   # Administrator allowlist configuration
├── CARDLINK_SETUP.md                 # Payment callback integration notes
├── docs/
│   ├── ARCHITECTURE.md               # Topology, trust boundaries, threat model, controls
│   └── PUBLICATION_CHECKLIST.md       # Checks required before public release
├── auth.cjs                          # Authentication, sessions, API authorization,
│                                     # billing and node orchestration
├── server.cjs                        # Public web gateway, API proxy and SSR host
├── sync-traffic.js                   # Traffic collection and quota enforcement
├── monthly-reset.js                  # Periodic traffic accounting maintenance
├── node_agents/
│   ├── agent-vps1-v3.py               # Node A Python management-agent source
│   ├── agent-vps2-v4.py               # Node B Python management-agent source
│   └── sync-traffic-v2.js             # Traffic synchronization source snapshot
├── src/                              # Web control-plane UI (React / TanStack)
│   ├── components/                   # Dashboard, landing, support and UI components
│   ├── hooks/                        # UI hooks
│   ├── lib/                          # Shared utilities and protocol definitions
│   ├── routes/                       # Login, registration, dashboard and admin routes
│   ├── router.tsx                    # Router setup
│   ├── routeTree.gen.ts              # Generated route tree
│   ├── server.ts                     # SSR server entry
│   └── start.ts                      # TanStack Start configuration
├── bot/                              # Telegram bot process
├── support-bot/                      # Optional support bot integration
├── public/                           # Public static assets
├── package.json                      # Main application dependencies and scripts
├── bun.lock                          # Dependency lockfile
├── bunfig.toml                       # Bun configuration
├── vite.config.ts                    # Vite configuration
├── eslint.config.js                  # Lint configuration
└── wrangler.jsonc                    # Cloudflare/Vite plugin configuration
```

The files under `node_agents/` use language-appropriate extensions. The two node agents are Python sources; the traffic synchronization snapshot is JavaScript. Original terminal prompt lines were excluded from the source files. The repository does not include VPN server binaries, firewall rules, private keys, production databases, or a complete infrastructure-as-code deployment.

## Technology overview

| Layer | Components |
|---|---|
| Edge / web | Express gateway, HTTPS reverse-proxy deployment, TanStack Start SSR |
| Control-plane API | Express, Bun runtime, Axios |
| Identity and access | bcryptjs, Node crypto, cookie-parser, server-side SQLite sessions, admin email allowlist |
| State | SQLite (`bun:sqlite`) |
| Node operations | Python HTTP agents, VPN service CLIs, node-local service databases |
| Private network | AmneziaWG 2.0 overlay in the deployed topology |
| Integrations | Cardlink, Telegram Bot API / Mini App, SMTP, optional OpenRouter |
| Frontend | React, TypeScript, TanStack Router, Tailwind CSS |

## Local inspection and development

```bash
 bun install
 bun run dev
```

`bun run dev` starts the frontend development workflow. It does not provision VPN nodes or reproduce the private network, firewall policy, external payment integration, or all backend processes. Build and lint commands are available through the root `package.json`; this repository preparation has not run a complete clean-install build or end-to-end infrastructure test.

## Current security gaps and review priorities

This project is useful as an architecture discussion, but it should not be presented as a completed security audit. The following areas require further work before any fresh production deployment or public release:

- Centralize all node addresses, agent tokens, SMTP credentials, VPN credentials, and deployment paths in validated runtime configuration or a secret manager.
- Verify the actual firewall rules and routing from an external network; source code alone cannot prove that ports `4000`, `5000`, or `5001` are unreachable.
- Restrict agent listeners to the private interface where practical, rather than relying only on perimeter filtering.
- Review Python agent privilege boundaries, `sudo` rules, command construction, `shell=True` usage, input validation, and execution timeouts.
- Use unique, independently rotatable credentials per node and define a rotation/revocation procedure.
- Add API-level rate limits, request-size limits, structured security logging, alerting, and audit events for privileged actions.
- Add automated tests for session lifecycle, object ownership, administrative authorization, agent authentication, payment callback verification, and idempotency.
- Define database backup encryption, access control, retention, restore testing, and incident-recovery procedures.
- Run dependency and secret scanning against both the working tree and the complete Git history.

## Validation status

The repository was reviewed and documentation was aligned with the current source snapshots and the described deployment topology. JavaScript syntax checks and archive integrity checks were performed during preparation. A clean dependency install, full production build, live payment transaction, external firewall verification, penetration test, and end-to-end VPN-node test have **not** been performed as part of this preparation.

## License

No license is currently included. Unless a license is added, reuse, redistribution, and modification are not automatically granted.
