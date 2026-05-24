Prototype instructions and mock behavior

Overview
- This workspace includes fallback mock implementations for OpenAI and Supabase when credentials are not available. The mocks are deterministic and designed to let you run a local prototype without external services.

Files of interest
- `lib/openai/mock.ts`: mock embeddings and pitch generation used when API keys are missing.
- `lib/supabase/mock.ts`: a tiny in-memory/mock client reading `data/sample-catalog.json`.

How it decides to mock
- OpenAI embeddings/pitches: if `OPENAI_API_KEY` is not set (or `GROQ_API_KEY` if using Groq), the mock functions are used.
- Supabase clients: if `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or service role key) are missing, a mock client is used.

Run locally
1. Install deps:
```bash
pnpm install
```
2. Run dev server:
```bash
pnpm dev
```
3. To test real services, set the appropriate environment variables listed in `.env.example` (not included here) and restart.

Accessibility notes
- Buttons now default to `type="button"` and include visible focus rings.
- Inputs keep native focus styles; components accept aria attributes via props.

If you want, I can:
- Add full accessible labels across form fields.
- Replace mocks with a small local JSON API for richer behaviors.
