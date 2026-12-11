/**
 * Controllo del catalogo: validità, copertura per fascia di budget e per
 * categoria, combinazioni "scoperte". Da lanciare a ogni modifica del catalogo.
 * Esce con codice 1 se il catalogo non è valido.
 */
import { CatalogSchema } from '@/lib/catalog/load'
import catalogJson from '@/data/catalog.json'
import { AnswersSchema } from '@/lib/domain/schemas'
import { ARCHETYPE_IDS, BUDGET_BANDS, CATEGORIES, CATEGORY_IDS, DEADLINE_IDS, RELATION_IDS } from '@/lib/domain/vocabulary'
import { hardFilter } from '@/lib/matching/filter'

const parsed = CatalogSchema.safeParse(catalogJson)
if (!parsed.success) {
  console.error('Catalogo NON valido:\n', parsed.error.issues.map((i) => `- ${i.path.join('.')}: ${i.message}`).join('\n'))
  process.exit(1)
}
const gifts = parsed.data
console.log(`Catalogo valido: ${gifts.length} prodotti, ${gifts.filter((g) => g.affiliate_url).length} con link affiliato.\n`)

console.log('Prodotti per fascia di budget × categoria (obiettivo: almeno 8 per cella entro il lancio):')
console.log(['fascia'.padEnd(12), ...CATEGORY_IDS.map((c) => CATEGORIES[c].slice(0, 10).padEnd(11))].join(''))
for (const band of BUDGET_BANDS) {
  const row = CATEGORY_IDS.map((c) => {
    const n = gifts.filter((g) => g.category === c && g.price_min <= band.max * 1.1 && g.price_max >= band.min * 0.8).length
    return String(n).padEnd(11)
  })
  console.log([band.label.padEnd(12), ...row].join(''))
}

let thin = 0
let total = 0
const worst: Array<[string, number]> = []
for (const relation of RELATION_IDS)
  for (const band of BUDGET_BANDS)
    for (const deadline of DEADLINE_IDS)
      for (const archetype of ARCHETYPE_IDS) {
        total += 1
        const a = AnswersSchema.parse({ relation, occasion: 'compleanno', deadline, budget_min: band.min, budget_max: band.max, archetype, risk: 3 })
        const n = hardFilter(gifts, a).kept.length
        if (n < 8) {
          thin += 1
          worst.push([`${relation} · ${band.label} · ${deadline}`, n])
        }
      }
const uniqueWorst = [...new Map(worst.map((w) => [w[0], w[1]])).entries()].sort((a, b) => a[1] - b[1]).slice(0, 10)
console.log(`\nCombinazioni con meno di 8 candidati validi (senza esclusioni): ${thin}/${total}`)
for (const [label, n] of uniqueWorst) console.log(`- ${label}: ${n}`)
