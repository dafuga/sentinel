# Sentinel

Sentinel is a local CLI for guided software vulnerability discovery. It walks a
human or agent through the security areas that should be inspected, records
evidence, and produces an audit report.

Sentinel does not call AI models, edit application code, create commits, or
claim to prove that software is secure. It gives security review work a durable
local structure.

## Install

```sh
npm install -g @dafuga/sentinel
sentinel --help
```

## Develop Locally

```sh
npm install
npm run build
npm link
```

## Quick Start

```sh
sentinel init

sentinel audit start \
  --title "Review customer portal authorization" \
  --target "Customer Portal" \
  --context "SvelteKit app with organization-scoped accounts" \
  --scope "Routes, API handlers, database access, and deployment config" \
  --constraints "No invasive testing against production"

sentinel scan --audit audit_20260501_example
sentinel area list --audit audit_20260501_example
sentinel check list --audit audit_20260501_example --status todo

sentinel check decide \
  --check check_20260501_example \
  --decision "Tenant isolation is missing on report downloads" \
  --evidence "The route reads report IDs without checking organization ownership" \
  --next "Add an ownership guard and regression test"

sentinel finding add \
  --audit audit_20260501_example \
  --title "Report downloads bypass organization ownership" \
  --severity high \
  --confidence high \
  --area area_20260501_example \
  --check check_20260501_example \
  --impact "Users can download another organization's report if they know its ID" \
  --reproduction "Request /api/reports/<other-org-report-id> while authenticated" \
  --remediation "Scope report lookup to the authenticated organization" \
  --owner "app team"

sentinel evidence add \
  --audit audit_20260501_example \
  --finding finding_20260501_example \
  --kind file \
  --title "Unscoped report route" \
  --summary "The route only filters by report ID" \
  --path "src/routes/api/reports/[id]/+server.ts"

sentinel report generate --audit audit_20260501_example
sentinel log
```

## Guided Audit Areas

Sentinel seeds each audit with checks for:

- access control and authorization
- authentication and session handling
- user, tenant, and data isolation
- sensitive data exposure and privacy
- input validation and injection
- business logic abuse
- API inventory and endpoint exposure
- third-party and API consumption
- dependency and supply-chain risk
- secrets, crypto, and key handling
- security configuration and deployment
- logging, monitoring, and incident visibility

The catalog is informed by OWASP Top 10:2021 and OWASP API Security Top 10:2023,
with extra emphasis on authorization and tenant boundaries.

## Storage

Sentinel writes readable local state into the target repository:

- `.sentinel/config.json`
- `.sentinel/audits/*.json`
- `.sentinel/areas/*.json`
- `.sentinel/checks/*.json`
- `.sentinel/findings/*.json`
- `.sentinel/evidence/*.json`
- `.sentinel/reports/*.md`
- `.sentinel/log.md`
