# Plan

## Objectives
- Build a production-ready AI cold calling platform integrated with a CRM for commercial property acquisitions.
- Implement a CRM backend with persistence, supporting owners, properties, leads, and call logs.
- Deliver a web application for managing CRM data and initiating AI-driven cold calls.
- Integrate OpenAI Realtime + voice capabilities for the AI caller, including server-side session management and telephony bridge hooks.

## Assumptions
- SQLite is acceptable as the transactional store for this implementation.
- OpenAI Realtime will be accessed via `gpt-4o-realtime-preview` models and voice support through WebRTC or websocket bridges.
- Telephony will leverage Twilio Programmable Voice + Media Streams; credentials will be provided externally via environment variables.
- Deployment target is containerized (Docker) but local dev via Node.js scripts is sufficient for this change.

## Risks
- Realtime audio bridging between Twilio and OpenAI may have latency or integration issues.
- Managing audio streaming in Node.js requires careful buffer handling to avoid glitches.
- API key management for OpenAI/Twilio must avoid leakage in client bundles; only ephemeral tokens exposed to frontend.
- Prisma migrations must be idempotent and safe for repeated runs.

## Deliverables
- Next.js CRM dashboard with lead/property management and AI call control UI.
- Express-based API service with Prisma ORM, migrations, and seed data.
- Realtime session broker endpoints (ephemeral key issuance, Twilio media stream bridge).
- Integration tests/unit tests covering CRM APIs and Twilio/OpenAI session logic.
- Documentation updates detailing setup, environment variables, and operational playbook.

## Test Plan
- `pnpm lint` for static analysis across workspaces.
- `pnpm test` for unit/integration coverage (including API + service tests).
- Manual verification of Next.js UI via `pnpm dev` and simulated call session (mocked audio stream test).
- Database migration test via `pnpm prisma migrate deploy` in CI.

## Rollback Strategy
- Revert the feature branch merge commit and redeploy previous stable version.
- Run Prisma migrate rollback script if production database migrations applied.
- Disable Twilio webhook routing to the AI caller service until fixes are applied.

## Timeline
1. Workspace bootstrap & dependencies (Day 0)
2. CRM data layer & API implementation (Day 0-1)
3. Frontend CRM dashboard + call UI (Day 1)
4. Realtime AI caller integration (Day 1-2)
5. Testing, documentation, and polish (Day 2)

## Tasks
- [x] **workspace_bootstrap** – Initialize pnpm workspace, base configs, shared tooling.
- [x] **crm_backend** – Implement Prisma schema, migrations, Express API routes, seeds.
- [x] **frontend_app** – Build Next.js CRM dashboard, forms, AI call controls.
- [x] **realtime_integration** – Implement OpenAI session broker + Twilio bridge service.
- [x] **testing_docs** – Add tests, linting setup, and documentation updates.
- [ ] **frontend_app** – Build Next.js CRM dashboard, forms, AI call controls.
- [ ] **realtime_integration** – Implement OpenAI session broker + Twilio bridge service.
- [ ] **testing_docs** – Add tests, linting setup, and documentation updates.
