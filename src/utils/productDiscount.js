export function getDiscountPercent(priceValue, compareAtPriceValue) {
  const price = Number(priceValue);
  const compareAtPrice = Number(compareAtPriceValue);
  if (!Number.isFinite(price) || !Number.isFinite(compareAtPrice) || price < 0 || compareAtPrice <= price || compareAtPrice <= 0) {
    return 0;
  }
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}
