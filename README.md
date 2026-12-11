# Il Re dei Regali

Sei domande, circa 90 secondi: cinque idee regalo scelte da un catalogo reale per **quella** persona, ognuna con il motivo per cui le piacerà.

Funziona subito anche **senza nessuna chiave** (modalità demo): catalogo da `data/catalog.json`, estrazione degli interessi a regole, spiegazioni scritte a mano. Con una chiave Groq le spiegazioni diventano personalizzate; con Supabase si salvano sessioni e segnali.

## Avvio in 2 minuti

```bash
npm install
npm run dev          # http://localhost:3000
npm run check        # typecheck + test + controllo catalogo
npm run eval -- --full   # 12 persone di prova, risultati e spiegazioni
```

Per i servizi veri copia `.env.example` in `.env.local` e compila (tutto facoltativo).

## Come funziona

```
risposte (zod) ─┬─> estrazione profilo ── Groq gpt-oss-20b (JSON strict) │ fallback: regole del vocabolario
                └─> catalogo in memoria (Supabase o file, cache 10 min)
                          │
            filtri rigidi: budget · esclusioni · relazione · tempi di consegna
                          │
            punteggio: archetipo 34% · interessi 30% · rischio 16% · occasione 10% · prezzo 10%
                          │
            primi 30 → MMR sui metadati (max 1 per categoria, soglia di pertinenza) → jolly se rischio ≥ 4
                          │
            spiegazioni: Groq gpt-oss-120b (1 chiamata) → regola del perché → fallback scritto a mano
                          │
            sessione salvata SENZA testo libero · cache 24 h · eventi (mostrato/salvato/scartato/clic)
```

| Cartella | Cosa c'è |
| --- | --- |
| `lib/domain` | Vocabolario controllato (unica fonte di verità) e schemi zod |
| `lib/matching` | Filtri, punteggio, diversificazione, pipeline: puro TypeScript, deterministico, testato |
| `lib/llm` | Client Groq senza SDK, estrazione profilo, spiegazioni con regola del perché |
| `lib/server` | Env (lette quando servono), Supabase, rate limit, log, servizio di matching |
| `app` | Landing, gioco (`/gioco`), risultati (`/risultati`), API (`/api/match`, `/api/feedback`, `/api/health`) |
| `supabase/migrations` | Schema SQL, testato su Postgres in memoria (PGlite + pgvector) |
| `scripts` | `eval` (persone di prova), `check-catalog` (copertura), `seed` (catalogo → Supabase) |

## Decisioni (e perché)

- **Niente embedding nel MVP.** Il profilo è quasi tutto strutturato: filtri e punteggi bastano e costano zero. La diversità si misura sui metadati del catalogo. La colonna `embedding vector(384)` è pronta per quando il catalogo supererà qualche migliaio di prodotti.
- **Modelli Groq**: `llama3-70b-8192` (nel prompt originale) è ritirato da agosto 2025 e `llama-3.3-70b-versatile` dal 16 agosto 2026. Si usano `openai/gpt-oss-20b` e `openai/gpt-oss-120b`, che supportano le Structured Outputs in modalità strict.
- **Esclusioni**: sul prodotto il campo è `contains` (cosa il regalo è o contiene). Lo schema precedente usava `avoid_tags` con il significato opposto e scartava proprio i regali giusti.
- **Budget**: conta il prezzo d'ingresso del prodotto, con il 10% di tolleranza sul massimo. Il vecchio filtro (`price_max <= budget_max`) scartava prodotti validi.
- **Privacy**: il testo libero non viene mai salvato né scritto nei log; le sessioni si cancellano dopo 180 giorni (`purge_old_sessions`).
- **Hosting**: il piano Hobby di Vercel vieta l'uso commerciale, link affiliati compresi. Per lo sviluppo va bene; prima di attivare i link affiliati serve Vercel Pro oppure Cloudflare Workers (OpenNext).

## Catalogo

`data/catalog.json` contiene 54 prodotti **di esempio**: descrizioni e fasce di prezzo plausibili, ma nessun link e nessun prezzo verificato. Prima del lancio ogni prodotto va collegato a un negozio vero (`affiliate_url`, `merchant`, `price_checked_at`). `npm run catalog:check` mostra dove il catalogo è troppo sottile.
