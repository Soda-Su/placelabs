# Place Labs

Place Labs is an AI copilot for students who need momentum, not more information. The MVP guides a user from one messy goal into a clear path, one concrete next action, and a time on the calendar to do it.

## Stack

- Next.js App Router + TypeScript
- Tailwind CSS
- OpenAI Structured Outputs
- Google OAuth + Google Calendar
- Supabase Postgres (with in-memory development fallback)

## Getting started

1. Copy `.env.example` to `.env.local`.
2. Fill in OpenAI, Google OAuth, and Supabase credentials.
3. Install dependencies with `npm install`.
4. Run `npm run dev`.

If API credentials are missing, the app falls back to demo mode for planning and local in-memory persistence so the product loop can still be explored.

## Key routes

- `POST /api/plan`
- `POST /api/commitments`
- `GET /api/calendar/slots`
- `POST /api/calendar/events`
- `POST /api/check-in`
- `GET /api/upcoming`

## Data model

The baseline Supabase SQL lives in `supabase/schema.sql`.
