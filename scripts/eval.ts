/**
 * Valutazione offline del motore: 12 persone di prova, nessuna chiamata esterna.
 * Uso: npm run eval            (riepilogo)
 *      npm run eval -- --full  (anche le spiegazioni)
 *
 * Serve a vedere a colpo d'occhio se una modifica a pesi, catalogo o filtri
 * peggiora i risultati. Le persone vere per il test alla cieca vanno aggiunte
 * in data/personas.json (stesso formato di `answers`).
 */
import { bundledCatalog } from '@/lib/catalog/load'
import { AnswersSchema, type AnswersInput } from '@/lib/domain/schemas'
import { CATEGORIES } from '@/lib/domain/vocabulary'
import { writePitches } from '@/lib/llm/pitch'
import { rejectReason } from '@/lib/matching/filter'
import { recommend } from '@/lib/matching/pipeline'
import { extractByRules } from '@/lib/matching/text'

const personas: Array<{ label: string; answers: AnswersInput }> = [
  { label: 'Sorella creativa, kintsugi', answers: { relation: 'fratello', occasion: 'compleanno', deadline: 'settimana', budget_min: 50, budget_max: 100, archetype: 'creativo', exclusions: ['tecnologia'], risk: 4, free_text: 'Ha visto tre volte il video sul kintsugi e dice che vuole imparare la ceramica' } },
  { label: 'Papà custode, ricette', answers: { relation: 'genitore', occasion: 'natale', deadline: 'calma', budget_min: 50, budget_max: 100, archetype: 'custode', exclusions: ['kitsch'], risk: 1, free_text: 'Fa il ragù la domenica e racconta sempre le ricette della nonna' } },
  { label: 'Collega, Secret Santa', answers: { relation: 'collega', occasion: 'secret_santa', deadline: 'settimana', budget_min: 0, budget_max: 20, archetype: 'stratega', exclusions: [], risk: 2 } },
  { label: 'Partner esploratrice, anniversario', answers: { relation: 'partner', occasion: 'anniversario', deadline: 'calma', budget_min: 100, budget_max: 250, archetype: 'esploratore', exclusions: ['vestiti'], risk: 5, free_text: 'Ogni weekend vorrebbe partire, ama la montagna e dormire in posti strani' } },
  { label: 'Amico gamer, ultimo minuto', answers: { relation: 'amico', occasion: 'compleanno', deadline: 'subito', budget_min: 20, budget_max: 50, archetype: 'stratega', exclusions: ['alcol'], risk: 3, free_text: 'Passa le serate ai giochi da tavolo e agli escape' } },
  { label: 'Nonna, festa della mamma', answers: { relation: 'nonno', occasion: 'festa_mamma', deadline: 'calma', budget_min: 20, budget_max: 50, archetype: 'custode', exclusions: ['tecnologia', 'esperienze'], risk: 1, free_text: 'Ha l’orto e le piante sul balcone, e adora i nipoti' } },
  { label: 'Fratello sognatore, musica', answers: { relation: 'fratello', occasion: 'laurea', deadline: 'settimana', budget_min: 20, budget_max: 50, archetype: 'sognatore', exclusions: [], risk: 3, free_text: 'Ascolta vinili di jazz e vorrebbe un giradischi' } },
  { label: 'Amica astronoma', answers: { relation: 'amico', occasion: 'compleanno', deadline: 'calma', budget_min: 50, budget_max: 100, archetype: 'esploratore', exclusions: [], risk: 3, free_text: 'Parla solo di stelle e pianeti da quando ha visto le Perseidi' } },
  { label: 'Mamma, benessere', answers: { relation: 'genitore', occasion: 'festa_mamma', deadline: 'settimana', budget_min: 50, budget_max: 100, archetype: 'custode', exclusions: ['dolci'], risk: 2, free_text: 'È sempre stanca e dice che le servirebbe un giorno di relax' } },
  { label: 'Partner, budget alto, niente esperienze', answers: { relation: 'partner', occasion: 'natale', deadline: 'settimana', budget_min: 100, budget_max: 250, archetype: 'sognatore', exclusions: ['esperienze'], risk: 2, free_text: 'Viaggia in treno ogni giorno e legge tantissimo' } },
  { label: 'Amico, solo budget minimo', answers: { relation: 'amico', occasion: 'grazie', deadline: 'subito', budget_min: 0, budget_max: 20, archetype: 'sognatore', exclusions: [], risk: 2 } },
  { label: 'Figlio adolescente, fotografia', answers: { relation: 'figlio', occasion: 'compleanno', deadline: 'calma', budget_min: 50, budget_max: 100, archetype: 'creativo', exclusions: ['alcol'], risk: 4, free_text: 'Fotografa tutto con il telefono e vorrebbe provare la pellicola' } },
]

const full = process.argv.includes('--full')
const catalog = bundledCatalog()
let violations = 0
let categoryCounts = 0
let interestHits = 0
let withText = 0

console.log(`# Valutazione offline — ${new Date().toISOString().slice(0, 10)} — catalogo: ${catalog.length} prodotti\n`)

for (const persona of personas) {
  const a = AnswersSchema.parse(persona.answers)
  const extracted = extractByRules(a.free_text)
  const profile = { answers: a, ...extracted, extraction: a.free_text ? ('regole' as const) : ('nessuna' as const) }
  const { picks, considered } = recommend(profile, catalog)
  const { pitches } = await writePitches(picks.map((p) => p.gift), profile)

  violations += picks.filter((p) => rejectReason(p.gift, a) !== null).length
  categoryCounts += new Set(picks.map((p) => p.gift.category)).size
  if (a.free_text) {
    withText += 1
    if (picks.some((p) => p.gift.interests.some((i) => profile.interests.includes(i)))) interestHits += 1
  }

  console.log(`## ${persona.label}`)
  console.log(`interessi riconosciuti: ${profile.interests.join(', ') || '—'} · ancore: ${profile.anchors.join(', ') || '—'} · candidati validi: ${considered}`)
  for (const p of picks) {
    const tag = p.is_wildcard ? ' [jolly]' : ''
    console.log(`- ${p.gift.name} — ${CATEGORIES[p.gift.category]}, €${p.gift.price_min}–${p.gift.price_max}, punteggio ${p.score.total}${tag}`)
    if (full) console.log(`  › ${pitches.get(p.gift.id)!.text}`)
  }
  console.log('')
}

console.log('## Riepilogo')
console.log(`- violazioni dei vincoli rigidi: ${violations}`)
console.log(`- categorie diverse per risultato (media su 5): ${(categoryCounts / personas.length).toFixed(1)}`)
console.log(`- persone con testo libero e almeno un regalo sul loro interesse: ${interestHits}/${withText}`)
