# CLAUDE.md — Handoff "Il Re dei Regali" (repo Aladino)

Aggiornato: 11 dicembre 2026. Leggi tutto prima di toccare il codice. Rispondi all'utente in italiano.

## 1. Il prodotto in 5 righe
Web app italiana: un gioco di 7 domande (~90 s) → 5 idee regalo da un **catalogo reale**, ognuna con il **perché** personalizzato.
Promessa: **"Il regalo che non verrà riciclato."** L'AI non inventa regali: filtra/ordina il catalogo e scrive solo la spiegazione.
Gratis per l'utente; ricavi da link affiliati (poi B2B regali aziendali, poi premium "Corte" con promemoria).
Vincolo forte: **solo servizi gratuiti** finché possibile. Lancio proposto: beta privata gennaio 2027, lancio pubblico San Valentino 2027 (da confermare con l'utente).
Proprietario: Dani-Cacciapaglia. Le PR le approva lui: **mai merge su `main`**.

## 2. Stato attuale (leggi!)
- `main` = vecchio scaffolding Copilot, **rotto**. Non ripararlo: è superato.
- Fondamenta MVP (`c4d00ca` + CLAUDE.md) su GitHub nel branch `claude/project-thread-0vgcb1`, PR #1 verso `main`.
- Sessione 2 (11/12/2026) sul branch `claude/project-thread-5tmo2h`, PR impilata sopra la #1 (blocchi B, C, D del Piano v4 + catalogo 103 prodotti). Un branch solo invece di tre: la sessione poteva pushare su un branch solo; i commit sono separati per blocco.
- `npm run check`: 68 test verdi; `next build` ok; flusso completo provato in browser headless a 390 e 1280 px.
- Senza chiavi gira in **modalità demo** (catalogo da file, estrazione a regole, spiegazioni scritte a mano).

## 3. Comandi
```bash
npm install
npm run dev              # localhost:3000
npm run check            # typecheck + test (vitest) + controllo catalogo — DEVE passare prima di ogni PR
npm run build
npm run eval -- --full   # 12 persone di prova: risultati + spiegazioni
npm run catalog:check    # copertura fascia × categoria, 10 celle più povere, prezzi scaduti
npm run catalog:export -- f.csv   # catalogo → CSV (Google Sheets)
npm run catalog:import -- f.csv   # CSV → data/catalog.json (--prova, --sostituisci)
npm run seed             # data/catalog.json → Supabase (serve SUPABASE_URL + SERVICE_ROLE_KEY)
```

## 4. Stack
Next 16.5.1 (App Router) · React 19 · TypeScript strict + `noUncheckedIndexedAccess` · Tailwind 4 (token in `app/globals.css`) · zod 4 · motion · Supabase (Postgres + pgvector) · Groq via `fetch` (nessun SDK) · Vitest · PGlite (Postgres in memoria per testare l'SQL).
Rimossi di proposito: `openai`, `groq-sdk`, `ai@1`, shadcn (conflitti di versioni, nessun valore).

## 5. Architettura
```
risposte (zod) ─┬─> profilo: Groq gpt-oss-20b, JSON strict │ fallback: radici italiane del vocabolario
                └─> catalogo in memoria (Supabase o data/catalog.json, cache 10 min)
filtri rigidi: budget (prezzo d'ingresso ≤ max×1.1) · esclusioni (`contains`) · relazione (`not_for`) · tempi di consegna
punteggio: archetipo .34 · interessi .30 · rischio .16 · occasione .10 · prezzo .10   (lib/matching/score.ts)
top 30 → MMR sui metadati (max 1 per categoria, soglia ≥60% del migliore, mai <40%) → jolly se rischio ≥4
spiegazioni: Groq gpt-oss-120b (1 chiamata) → "regola del perché" → fallback scritto a mano; 429 → ripiego su 20b
sessione salvata SENZA testo libero · cache 24 h per profilo · rate limit 12 req/min/IP · eventi mostrato/salvato/scartato/clic
```

| Percorso | Contenuto |
| --- | --- |
| `lib/domain/vocabulary.ts` | **Unica fonte di verità** di relazioni, occasioni, archetipi, categorie, esclusioni, interessi (+ radici), fasce budget |
| `lib/domain/schemas.ts` | Schemi zod: `AnswersSchema`, `GiftSchema`, `ProfileSchema`, `MatchResponseSchema`, `FeedbackSchema` |
| `lib/matching/` | `text` (normalizza, radici), `filter`, `score`, `diversify` (MMR), `pipeline` (`recommend()`) — puro, deterministico |
| `lib/llm/` | `groq.ts` (client fetch, timeout, `LlmError.kind`), `extract.ts`, `pitch.ts` (regola del perché, fallback) |
| `lib/server/` | `env.ts` (lette quando servono, tutte facoltative), `db.ts`, `match-service.ts`, `rate-limit.ts`, `log.ts` |
| `lib/catalog/` | `load` (validazione, cache, ripiego su file), `csv` (import/export), `coverage` (celle povere, prezzi scaduti) |
| `lib/domain/prefill.ts` | Gioco precompilato dall'URL (`relazione`, `occasione`, `entro`, `budget`, `tipo`, `evita`, `rischio`) |
| `lib/pages/ideas.ts` + `data/pagine.json` | Pagine `/idee/[slug]`: motore senza LLM, frasi scritte a mano |
| `lib/share/` | id per l'immagine di condivisione, testo del biglietto |
| `app/` | `/` landing, `/gioco`, `/risultati`, `/biglietto`, `/idee`, `/idee/[slug]`, `sitemap.ts`, `robots.ts`, API `/api/match`, `/api/feedback`, `/api/health`, `/api/condividi` (PNG 1080×1350) |
| `components/` | `quiz/`, `results/` (Results, ShareList, tags), `card/Card.tsx` (biglietto), `brand/Crown.tsx` |
| `supabase/migrations/0001_init.sql` | Schema idempotente, RLS, vista `gift_stats`, `purge_old_sessions()`, `ping()` |
| `tests/` | `matching` (griglia 2.400 combinazioni), `llm` (fetch finto), `sql` (migrazione su PGlite) |
| `scripts/` | `eval.ts`, `check-catalog.ts`, `seed.ts` |
| `.github/workflows/` | `ci.yml` (typecheck, test, catalogo, build), `keepalive.yml` (ping ogni 3 giorni, secret `SITE_URL`) |

## 6. Regole di lavoro
- Un obiettivo = un branch = una PR. `npm run check` + `npm run build` verdi prima della PR. Test per ogni comportamento nuovo.
- Vocabolario e SQL cambiano **insieme**. Migrazioni nuove = file nuovi (`0002_…sql`); non modificare la `0001`.
- Testi in italiano, tono complice e ironico, mai da catalogo. Accessibilità: elementi veri (`button`, `a`, `label`), target ≥44 px, contrasto ≥4,5:1 (palette già verificata).
- **Privacy**: mai salvare né loggare `free_text`; niente cookie di profilazione; il browser non parla col database (service role solo server).
- Il motore deve restare deterministico e funzionare senza LLM. L'LLM non sceglie regali.
- Nessun segreto nel codice. Variabili in `.env.example`.
- A fine sessione: aggiorna questo file (§2, §9) e il README se cambia una decisione.

## 7. Decisioni e trappole già scoperte (non ripeterle)
- Prodotto: campo **`contains`** = cosa il regalo è/contiene; l'esclusione scarta chi lo contiene. Il vecchio `avoid_tags` aveva il significato opposto.
- Budget: confronta `price_min` del prodotto con `budget_max × 1.1` (il vecchio `price_max <= budget_max` scartava prodotti validi).
- Radici d'interesse: quelle con `$` valgono solo come parola intera ("vini$" ≠ "vinili", "volo$" ≠ "volontariato").
- Fallback "Hai scritto «…»" solo se il dettaglio richiama nome/keyword del prodotto, non un interesse indiretto.
- Postgres: colonna generata `search` usa la funzione immutabile `public.words()` (`array_to_string` non è immutabile). Per ricerca a parole chiave usa tsquery in OR, non `plainto_tsquery` (AND).
- Niente embedding nel MVP; colonna `embedding vector(384)` pronta; niente indice ivfflat sotto qualche migliaio di righe.
- Groq: endpoint `https://api.groq.com/openai/v1/chat/completions`, `response_format: json_schema` con `strict: true` (tutti i campi `required`, `additionalProperties: false`), `reasoning_effort: 'low'` sui gpt-oss.

## 8. Fatti esterni verificati (dicembre 2026 — riverifica se il tempo passa)
- Groq: `llama3-70b-8192` ritirato 2025; **`llama-3.3-70b-versatile` ritirato 16/08/2026**. Usare `openai/gpt-oss-20b` / `openai/gpt-oss-120b`. Free tier 120b ~8.000 token/min (collo di bottiglia). 429 = nessun addebito.
- Next.js: release di sicurezza annunciata per **15/12/2026** sulla linea 16.5.x → aggiornare `next` appena esce.
- Vercel Hobby: **vietato uso commerciale, link affiliati compresi**. Ok per sviluppo/anteprime; al lancio Vercel Pro o Cloudflare Workers (OpenNext, da provare il limite CPU).
- Supabase Free: pausa dopo 7 giorni di inattività → `keepalive.yml`.
- Amazon: PA-API sostituita da **Creators API** (maggio 2026), richiede ≥10 vendite qualificate/30 giorni; commissioni IT 3–10%; nessuna commissione da link mostrati direttamente nei motori di ricerca. → catalogo iniziale a mano.
- Etsy: affiliazione via Awin (programma italiano), cookie 30 giorni. Esperienze su Awin (es. Waynabox, 12 € fissi).
- AGCOM (FAQ 16/03/2026): contenuti social con affiliazioni vanno segnalati come pubblicità (#adv / "link affiliato").
- Mercato: Natale 2026 ~9,2 mld € in regali (216 €/persona); ~30 milioni di regali indesiderati a Natale in Italia.

## 9. Backlog in ordine
**Fatto**: A (push + PR #1), B (UI v2), C (strumenti catalogo), D (pagine per occasione) — vedi PR della sessione 2.
**Prossimo**:
1. Aggiornare `next` alla release di sicurezza 16.5.x appena esce (annunciata per il 15/12/2026).
2. Catalogo vero: link, prezzi verificati (`price_checked_at`), immagini; celle ancora povere in `npm run catalog:check`.
3. Test alla cieca su 30 persone vere (`data/personas.json`), ritocco pesi solo da quei voti.
4. Pagina privacy e cookie; hosting commerciale (Vercel Pro o Cloudflare Workers); `NEXT_PUBLIC_SITE_URL`.
5. Poi: "Chiedi a chi la conosce", regalo di gruppo, pannello B2B; immagine di anteprima (`opengraph-image`) per le pagine /idee; ridurre `images.remotePatterns` ai domini dei negozi usati.

## 10. Problemi aperti
- **Catalogo**: 103 prodotti di esempio (54 + 49 della sessione 2, tipi di prodotto generici, senza marche), nessun link/prezzo verificato. Combinazioni con <8 candidati: 5/600. Servono ~250 prodotti veri; celle più povere: oltre 250 € e digitale 100–250 €. È il lavoro che conta di più (lo fa l'utente; gli strumenti CSV ci sono).
- Senza testo libero i risultati dipendono quasi solo dall'archetipo.
- Cache e rate limit sono in memoria per istanza (ok per MVP, non per scala).

## 11. Cose che servono all'utente (non a te)
Chiave Groq (console.groq.com, gratis) · progetto Supabase (esegui la migrazione, poi `npm run seed`) · accesso in scrittura dell'app GitHub Claude alla repo · account Vercel/Cloudflare · secret `SITE_URL` · dominio · Amazon Associates e Awin (dopo che il sito è online) · 30 persone per la beta · pagina privacy.

## 12. Riferimenti
- Piano v4 (dettagli, grafici, fonti): https://claude.ai/artifact/Udwx8iVNFCQ5jxbH8XisM1
- Strategia v3: https://claude.ai/artifact/YNHTTKRjfo8Ze54dNLu381
- Design (landing, quiz, risultati): https://claude.ai/artifact/BLurTANko5GjWRNsbUHxeK
- Palette: notte `#24163A` · fiocco `#FF5A3C` (azioni) · corona `#FFD25E` (solo accento) · crema `#FFF8F0`. Font: Bricolage Grotesque (titoli), Inter (testo).
