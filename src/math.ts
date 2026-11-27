export type Vector = readonly [number, number, number];

export function dot(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length) throw new RangeError('Vectors must have the same number of coordinates.');
  return a.reduce((sum, value, i) => sum + value * b[i], 0);
}

export function magnitude(vector: readonly number[]): number {
  return Math.hypot(...vector);
}

export function cosine(a: readonly number[], b: readonly number[]): number | null {
  const product = dot(a, b);
  const lengths = magnitude(a) * magnitude(b);
  if (lengths === 0) return null;
  return Math.max(-1, Math.min(1, product / lengths));
}

export function angleFromCosine(similarity: number): number {
  return Math.acos(Math.max(-1, Math.min(1, similarity))) * 180 / Math.PI;
}

export function angleBetween(a: readonly number[], b: readonly number[]): number | null {
  const similarity = cosine(a, b);
  return similarity === null ? null : angleFromCosine(similarity);
}

export function rankMovies<T extends { vector: Vector }>(preferences: Vector, movies: readonly T[]) {
  const sorted = movies.map(movie => ({ movie, similarity: cosine(preferences, movie.vector) }))
    .sort((a, b) => (b.similarity ?? -Infinity) - (a.similarity ?? -Infinity));
  let rank = 0;
  let groupScore: number | null = null;
  return sorted.map(({ movie, similarity }, i) => {
    if (similarity !== null && (groupScore === null || Math.abs(groupScore - similarity) > 1e-12)) {
      rank = i + 1;
      groupScore = similarity;
    }
    return {
      movie,
      similarity,
      angle: similarity === null ? null : angleFromCosine(similarity),
      rank: similarity === null ? null : rank,
    };
  });
}
