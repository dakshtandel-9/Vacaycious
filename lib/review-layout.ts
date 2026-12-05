/** Five cards fit in each desktop viewport; larger collections share two balanced rows. */
export function splitReviewRows<T>(reviews: readonly T[]): T[][] {
  if (reviews.length < 10) return reviews.length ? [[...reviews]] : [];
  const midpoint = Math.ceil(reviews.length / 2);
  return [reviews.slice(0, midpoint), reviews.slice(midpoint)];
}
