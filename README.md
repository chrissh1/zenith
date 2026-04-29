# Zenith Prep

A calm study path builder with AI goal deconstruction, a persistent Pomodoro mini-player, and a Tiptap-powered neural scratchpad.

## Setup

```bash
npm install
npm run dev
```

Add environment values from `.env.example` to `.env.local` to enable OpenAI and Supabase.

## Supabase

Run `supabase/schema.sql` in your Supabase SQL editor. It creates:

- `goals`
- `milestones`
- `brain_dumps`
- row-level security policies scoped to `auth.uid()`

The UI includes localStorage-backed demo persistence so the app remains usable before Supabase credentials are connected.
