# Zenith Prep

A calm study path builder with AI goal deconstruction, a persistent Pomodoro mini-player, and a Tiptap-powered neural scratchpad.

## Setup

```bash
npm install
npm run dev
```

Add environment values from `.env.example` to `.env.local` to enable local Ollama and Supabase.

For Ollama:

- Ensure Ollama is running locally.
- Pull your model (example): `ollama pull llama3.2`
- Keep `OLLAMA_BASE_URL` and `OLLAMA_MODEL` set in `.env.local`.

## Supabase

Run `supabase/schema.sql` in your Supabase SQL editor. It creates:

- `goals`
- `milestones`
- `brain_dumps`
- row-level security policies scoped to `auth.uid()`

The UI includes localStorage-backed demo persistence so the app remains usable before Supabase credentials are connected.
