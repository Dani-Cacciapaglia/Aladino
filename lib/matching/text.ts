import { INTEREST_IDS, INTEREST_STEMS, type Interest } from '@/lib/domain/vocabulary'

/** minuscole, senza accenti, spazi singoli. "Caffè  Tè" → "caffe te" */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9&'\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const STOPWORDS = new Set(
  normalize(
    `a ad al alla alle allo agli ai anche ancora che chi cui con come da dal dalla dalle dei degli del della delle di
     e ed era ha hanno ho il in io la le lei lo lui loro ma mi mia mio molto ne nei nel nella non o per perche piu poi
     quando quello quella questo questa se si sia sono su sua suo sue suoi tra tu tutto tutti un una uno vuole ultimamente
     sempre parla parlato parlava detto dice fatto fare cosa cose volta volte tanto tanta gli le sta stato stata ogni
     regalo regali persona lei lui ama piace piacciono adora vorrebbe`,
  ).split(' '),
)

/** Parole di contenuto (≥4 lettere, non stopword), uniche, nell'ordine in cui compaiono. */
export function contentWords(text: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const word of normalize(text).split(' ')) {
    if (word.length < 4 || STOPWORDS.has(word) || seen.has(word)) continue
    seen.add(word)
    out.push(word)
  }
  return out
}

const NORMALIZED_STEMS: Array<[Interest, string[]]> = INTEREST_IDS.map((id) => [
  id,
  INTEREST_STEMS[id].map((stem) => (stem.endsWith('$') ? `${normalize(stem.slice(0, -1))}$` : normalize(stem))),
])

/**
 * Riconosce gli interessi nel testo con le radici del vocabolario.
 * Una radice di più parole deve comparire intera; una radice singola deve
 * essere l'inizio di una parola (così "arte" non scatta dentro "partenza").
 */
export function matchInterests(text: string): { interests: Interest[]; hits: string[] } {
  const norm = ` ${normalize(text)} `
  const words = norm.trim().split(' ')
  const interests = new Set<Interest>()
  const hits: string[] = []

  for (const [interest, stems] of NORMALIZED_STEMS) {
    for (const stem of stems) {
      if (stem.includes(' ')) {
        if (norm.includes(` ${stem}`)) {
          interests.add(interest)
          hits.push(stem)
        }
        continue
      }
      // radici con `$` e radici cortissime (≤3: "te", "sci", "spa") devono essere parola intera
      const exact = stem.endsWith('$') ? stem.slice(0, -1) : stem.length <= 3 ? stem : null
      const word = exact ? words.find((w) => w === exact) : words.find((w) => w.startsWith(stem))
      if (word) {
        interests.add(interest)
        hits.push(word)
      }
    }
  }
  return { interests: [...interests], hits: [...new Set(hits)] }
}

/**
 * Estrazione senza LLM: interessi, parole chiave per la ricerca e "ancore"
 * (le parole dell'utente da citare nella spiegazione).
 */
export function extractByRules(freeText: string | undefined): {
  interests: Interest[]
  keywords: string[]
  anchors: string[]
} {
  if (!freeText || freeText.trim().length === 0) return { interests: [], keywords: [], anchors: [] }
  const { interests, hits } = matchInterests(freeText)
  const keywords = contentWords(freeText).slice(0, 12)
  const quoted = [...freeText.matchAll(/["“«]([^"”»]{2,40})["”»]/g)].map((m) => m[1]!.trim())
  // riporta ogni parola riconosciuta alla forma scritta dall'utente (accenti compresi)
  const original = new Map<string, string>()
  for (const raw of freeText.split(/\s+/)) {
    const clean = raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
    if (clean) original.set(normalize(clean), clean)
  }
  const spoken = hits.filter((h) => h.length >= 4).map((h) => original.get(h) ?? h)
  const anchors = [...new Set([...quoted, ...spoken])].slice(0, 6)
  return { interests, keywords, anchors: anchors.length > 0 ? anchors : keywords.slice(0, 3) }
}
