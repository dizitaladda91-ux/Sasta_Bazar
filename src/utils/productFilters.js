const normalize = (value) => String(value || '').trim().toLowerCase();
const isSelected = (value) => Boolean(value && value !== 'All');

export function productHasColor(product, color) {
  if (!isSelected(color)) return true;
  const wanted = normalize(color);
  const productColors = Array.isArray(product?.colors) ? product.colors : [];
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  return productColors.some((entry) => normalize(entry) === wanted)
    || variants.some((variant) => normalize(variant?.color) === wanted);
}

export function productHasSize(product, size) {
  if (!isSelected(size)) return true;
  const wanted = normalize(size);
  const productSizes = Array.isArray(product?.sizes) ? product.sizes : [];
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  return productSizes.some((entry) => normalize(entry) === wanted)
    || variants.some((variant) => normalize(variant?.size) === wanted);
}

export function matchesProductFilters(product, { color = null, size = null } = {}) {
  if (!productHasColor(product, color) || !productHasSize(product, size)) return false;
  if (!isSelected(color) || !isSelected(size)) return true;

  const variants = Array.isArray(product?.variants) ? product.variants : [];
  const hasVariantColors = variants.some((variant) => normalize(variant?.color));
  const hasVariantSizes = variants.some((variant) => normalize(variant?.size));
  if (!hasVariantColors || !hasVariantSizes) return true;

  return variants.some((variant) => (
    normalize(variant?.color) === normalize(color)
    && normalize(variant?.size) === normalize(size)
  ));
}
