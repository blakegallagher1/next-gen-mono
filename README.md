# AI Cold Caller CRM Platform

This monorepo delivers a production-grade commercial acquisitions CRM with an autonomous AI cold caller. It combines a Next.js w
orkspace for sales operations with a standalone realtime voice bridge that integrates OpenAI Realtime voice models and Twilio Pr
grammable Voice to place outbound calls to property owners.

## Repository structure

```
.
├── apps/
│   ├── cold-caller/       # Next.js app (CRM UI, API routes, Prisma schema)
│   └── voice-bridge/      # Node.js WebSocket service bridging Twilio <-> OpenAI Realtime
├── ARCHITECTURE.md        # High-level system overview
├── PLAN.md                # Active delivery plan and status
├── pnpm-workspace.yaml    # Workspace package definitions
└── README.md
```

## Key capabilities

- **Commercial real-estate CRM** with owners, properties, leads, call scripts, activity tracking, and insights dashboards.
- **AI cold caller UI** that launches OpenAI Realtime voice sessions, captures live transcripts, and logs call outcomes.
- **Twilio voice integration** via the `voice-bridge` app for PSTN dialing, media streaming, and automated call summaries.
- **Prisma ORM + SQLite** data layer with seed data for immediate exploration.
- **Modern UI** built with Tailwind CSS, SWR, and Headless UI components.

## Prerequisites

- Node.js 18+
- pnpm 8.x (workspace locked to 8.15.5)
- Access to OpenAI Realtime API + Voice features
- (Optional) Twilio Programmable Voice account for telephone calls

## Setup

```bash
pnpm install
cd apps/cold-caller
cp .env.example .env
# populate OpenAI/Twilio credentials and bridge URLs
pnpm prisma migrate dev
pnpm db:seed
```

If you are unable to download Prisma engines (common in restricted environments), run commands with
`PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1`.

### Running the CRM (Next.js)

```bash
pnpm --filter apps/cold-caller dev
```

Navigate to `http://localhost:3000` to access the CRM dashboard. From the right panel you can start AI-powered cold calls, monit
or transcripts, and log outcomes.

### Running the voice bridge

The bridge service connects Twilio media streams to OpenAI Realtime. Configure environment variables in `apps/voice-bridge/.env`
and run:

```bash
cd apps/voice-bridge
cp .env.example .env
# set PORT, NEXT_API_URL, VOICE_BRIDGE_API_KEY, OPENAI_API_KEY
pnpm dev
```

Update `TWILIO_WEBHOOK_URL` in the CRM `.env` to point to `https://your-crm-domain/api/telephony/twilio-voice`. The bridge URL i
s used to generate TwiML stream targets.

### Environment variables (CRM)

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | Prisma connection string (SQLite by default) |
| `OPENAI_API_KEY` | OpenAI API key with Realtime access |
| `OPENAI_REALTIME_MODEL` | Realtime model (e.g. `gpt-4o-realtime-preview`) |
| `OPENAI_VOICE` | Voice profile (e.g. `alloy`) |
| `TWILIO_ACCOUNT_SID` | Twilio account SID |
| `TWILIO_AUTH_TOKEN` | Twilio auth token |
| `TWILIO_CALLER_ID` | Verified caller ID for outbound calls |
| `TWILIO_WEBHOOK_URL` | URL for Twilio Voice webhook (points to Next.js route) |
| `VOICE_BRIDGE_URL` | Base URL of the WebSocket bridge service |
| `VOICE_BRIDGE_API_KEY` | Shared secret for bridge-to-CRM API calls |

### Environment variables (voice bridge)

| Variable | Description |
| --- | --- |
| `PORT` | HTTP/WebSocket port (default 8787) |
| `OPENAI_API_KEY` | Server-side OpenAI API key |
| `NEXT_API_URL` | Public URL of the CRM application |
| `VOICE_BRIDGE_API_KEY` | Shared secret used to authenticate with CRM APIs |

## Testing & linting

```bash
pnpm --filter apps/cold-caller lint
pnpm --filter apps/cold-caller test
```

> Prisma engine downloads may require `PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1` when running in sandboxed environments.

## Telephony flow overview

1. CRM issues `POST /api/realtime/start-call` to initiate Twilio dialing and log intent.
2. Twilio fetches TwiML from `/api/telephony/twilio-voice`, which opens a media stream to the voice bridge.
3. The bridge fetches contextual prompts from `/api/realtime/call-config`, establishes an OpenAI Realtime session, and relays au
dio between Twilio and OpenAI.
4. Call transcripts and summaries are posted back to `/api/realtime/call-events`, updating the CRM automatically.
5. Operators can monitor the call via the web UI, capture follow-up notes, and persist outcomes.

## Security considerations

- All OpenAI/Twilio secrets remain server-side; the client only receives ephemeral Realtime credentials.
- Bridge-to-CRM requests require the shared `VOICE_BRIDGE_API_KEY` header.
- `Prisma` client uses SQLite for local development; adapt the datasource for production (e.g. Postgres) before deployment.
- Add HTTPS/TLS termination and Twilio request validation in production deployments.

## Next steps

- Integrate CI/CD to run lint/tests and Prisma migrations automatically.
- Expand analytics (conversion rates, time-to-close) using the existing insights API.
- Add WebSocket push from the CRM to reflect live bridge transcripts without manual refresh.
