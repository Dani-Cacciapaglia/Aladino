type Candidate<T> = T & {
  embedding: number[]
  similarity: number
}

function cosineSimilarity(a: number[], b: number[]) {
  const dot = a.reduce((sum, value, index) => sum + value * (b[index] ?? 0), 0)
  const normA = Math.sqrt(a.reduce((sum, value) => sum + value * value, 0))
  const normB = Math.sqrt(b.reduce((sum, value) => sum + value * value, 0))
  if (normA === 0 || normB === 0) return 0
  return dot / (normA * normB)
}

export function mmr<T extends { embedding: number[] }>(
  candidates: Array<Candidate<T>>,
  lambda: number,
  k: number,
  diversityFn = cosineSimilarity,
) {
  const selected: Array<Candidate<T>> = []
  const remaining = [...candidates]

  if (remaining.length === 0) {
    return selected
  }

  // Seed with the highest relevance candidate.
  remaining.sort((a, b) => b.similarity - a.similarity)
  selected.push(remaining.shift()!)  

  while (selected.length < k && remaining.length > 0) {
    let bestIndex = 0
    let bestScore = -Infinity

    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i]
      const diversityPenalty = selected.reduce((maxSim, selectedItem) => {
        const sim = diversityFn(candidate.embedding, selectedItem.embedding)
        return Math.max(maxSim, sim)
      }, 0)

      const score = lambda * candidate.similarity - (1 - lambda) * diversityPenalty
      if (score > bestScore) {
        bestScore = score
        bestIndex = i
      }
    }

    selected.push(...remaining.splice(bestIndex, 1))
  }

  return selected.slice(0, k)
}
