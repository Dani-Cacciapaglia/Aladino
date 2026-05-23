# Setup Guide — Il Re dei Regali

## What You Need to Obtain (and Why

### 1. Supabase Project
- What it is: the free hosted PostgreSQL + auth + storage backend.
- Why: stores gift catalog, questionnaire sessions, feedback, and vector indexes.
- Where to get it: https://app.supabase.com/
- Free tier: database + auth available with 500MB DB, 50MB storage.
- Env variable: `NEXT_PUBLIC_SUPABASE_URL`

### 2. Supabase Anon Key
- What it is: public key for browser-safe read access via Supabase.
- Why: used by the client and server to perform anonymous queries.
- Where: Supabase project Settings → API → Project API keys.
- Env variable: `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 3. Supabase Service Role Key
- What it is: privileged key for server-side inserts and schema management.
- Why: used by the seed script and future server-only operations.
- Where: Supabase project Settings → API → Project API keys → Service Role.
- Env variable: `SUPABASE_SERVICE_ROLE_KEY`

### 4. pgvector activation
- What it is: Supabase extension for storing and querying vector embeddings.
- Why: required for fast semantic retrieval in gift matching.
- Where: Supabase project Database → Extensions → enable `vector`.
- Additional: `pgcrypto` is also required for `gen_random_uuid()`.

### 5. Groq API Key
- What it is: LLM provider key for pitch generation.
- Why: supports a free-tier alternative to OpenAI.
- Where: https://groq.com/ or developer docs for Groq API signup.
- Env variable: `GROQ_API_KEY`

### 6. OpenAI API Key (optional)
- What it is: API key for OpenAI embeddings and/or pitch generation.
- Why: optional alternative for both embedding and pitch providers.
- Where: https://platform.openai.com/
- Env variable: `OPENAI_API_KEY`

### 7. Ollama local setup (optional)
- What it is: local embedding provider using `nomic-embed-text`.
- Why: free local embedding alternative to OpenAI.
- Where: https://ollama.ai/
- Env variable: `OLLAMA_BASE_URL`

## Step-by-Step First Run

1. Clone the repo and install dependencies:
   ```bash
   npm install
   ```
2. Copy the environment template:
   ```bash
   cp .env.example .env.local
   ```
3. Fill `.env.local` with all required values.
4. In Supabase SQL editor, run `supabase/schema.sql`.
5. Seed the catalog:
   ```bash
   npm run seed
   ```
6. Start the dev server:
   ```bash
   npm run dev
   ```
7. Verify the placeholder route:
   - `http://localhost:3000/api/match`

## Cost Estimate for MVP (free tier limits)

| Service | Free limit | Expected MVP usage | Risk |
|---|---|---|---|
| Supabase | 500MB DB, 50MB storage | Small catalog + sessions | Low |
| OpenAI embeddings | Free trial / pay-as-you-go | Few dozen requests | Medium |
| Groq API | 14,400 req/day free | Low for MVP | Low |
| Ollama | Local compute | Free | Low |
| Vercel | Hobby tier | Standard dev usage | Low |

## Notes
- This phase is backend-only: UI placeholders exist, but core APIs and DB foundations are the priority.
- The app uses `EMBEDDING_PROVIDER` and `AI_PROVIDER` to swap providers without changing business logic.
