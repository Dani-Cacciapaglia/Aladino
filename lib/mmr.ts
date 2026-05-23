export type EmbeddingVector = number[]

export type MMRCandidate<T> = T & {
  embedding: EmbeddingVector
  similarity: number
}

export type CosineSimilarityFn = (a: EmbeddingVector, b: EmbeddingVector) => number

function cosineSimilarity(a: EmbeddingVector, b: EmbeddingVector): number {
  const dotProduct = a.reduce((sum, value, index) => sum + value * (b[index] ?? 0), 0)
  const magnitudeA = Math.sqrt(a.reduce((sum, value) => sum + value * value, 0))
  const magnitudeB = Math.sqrt(b.reduce((sum, value) => sum + value * value, 0))
  if (magnitudeA === 0 || magnitudeB === 0) {
    return 0
  }
  return dotProduct / (magnitudeA * magnitudeB)
}

/**
 * Perform Maximal Marginal Relevance reranking.
 *
 * 1. Start with the candidate with the highest similarity.
 * 2. For each remaining candidate, compute score = lambda * relevance - (1-lambda) * diversityPenalty.
 * 3. Diversity penalty is the maximum cosine similarity to already-selected items.
 * 4. Select the candidate with the highest score until k items are selected.
 */
export function mmr<T extends { embedding: EmbeddingVector }>(
  candidates: Array<MMRCandidate<T>>,
  lambda = 0.6,
  k = 5,
  similarityFn: CosineSimilarityFn = cosineSimilarity,
): Array<MMRCandidate<T>> {
  if (k <= 0 || candidates.length === 0) {
    return []
  }

  const remaining = [...candidates].sort((a, b) => b.similarity - a.similarity)
  const selected: Array<MMRCandidate<T>> = [remaining.shift()!]

  while (selected.length < k && remaining.length > 0) {
    let bestIndex = 0
    let bestScore = -Infinity

    for (let index = 0; index < remaining.length; index += 1) {
      const candidate = remaining[index]
      const maxRedundancy = selected.reduce((maxSim, selectedItem) => {
        const redundancy = similarityFn(candidate.embedding, selectedItem.embedding)
        return Math.max(maxSim, redundancy)
      }, 0)

      const score = lambda * candidate.similarity - (1 - lambda) * maxRedundancy
      if (score > bestScore) {
        bestScore = score
        bestIndex = index
      }
    }

    selected.push(remaining.splice(bestIndex, 1)[0])
  }

  return selected.slice(0, k)
}
