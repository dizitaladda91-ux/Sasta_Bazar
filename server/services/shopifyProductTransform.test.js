import test from 'node:test';
import assert from 'node:assert/strict';
import {
  determineShopifyCategory,
  normalizeShopifyHandle,
  transformShopifyProduct
} from './shopifyProductTransform.js';

test('normalizes Shopify handles to stable ASCII slugs', () => {
  assert.equal(normalizeShopifyHandle('L001 Silk Lehenga ✨'), 'l001-silk-lehenga');
});

test('classifies unstitched and sharara products from descriptive fields', () => {
  assert.equal(determineShopifyCategory({ title: 'Unstitched Dress Material', product_type: 'Dress' }).collectionSlug, 'unstitched-suits');
  assert.equal(determineShopifyCategory({ handle: 'blue-party-set', product_type: 'Sharara Set' }).collectionSlug, 'sharara-gharara-suits');
});

test('maps size and color independently and imports real stock only', () => {
  const product = transformShopifyProduct({
    id: 10,
    title: 'Cotton Suit',
    handle: 'cotton-suit',
    options: [{ name: 'Size' }, { name: 'Colour' }],
    variants: [
      { id: 101, title: 'M / Red', option1: 'M', option2: 'Red', price: '20.00', available: true, inventory_quantity: 3 },
      { id: 102, title: 'M / Blue', option1: 'M', option2: 'Blue', price: '20.00', available: false, inventory_quantity: 0 }
    ]
  });
  assert.deepEqual(product.sizes, ['M']);
  assert.deepEqual(product.colors, ['Red', 'Blue']);
  assert.deepEqual(product.variants.map(({ size, color, stock }) => ({ size, color, stock })), [
    { size: 'M', color: 'Red', stock: 3 },
    { size: 'M', color: 'Blue', stock: 0 }
  ]);
  assert.equal(product.stock, 3);
  assert.equal(product.compareAtPrice, null);
});

test('scarves have no sizes and product descriptions are sanitized', () => {
  const product = transformShopifyProduct({
    id: 11,
    title: 'Jersey Hijab',
    handle: 'jersey-hijab',
    options: [{ name: 'Size' }, { name: 'Color' }],
    body_html: '<p>Soft scarf</p><img src="//attacker.example/x" onerror="alert(1)"><script>bad()</script>',
    variants: [{ id: 111, title: 'One / Black', option1: 'One', option2: 'Black', price: '8.00', available: true }]
  });
  assert.deepEqual(product.sizes, []);
  assert.deepEqual(product.colors, ['Black']);
  assert.ok(!product.description.includes('<script'));
  assert.ok(!product.description.includes('onerror'));
  assert.ok(!product.description.includes('//attacker.example'));
  assert.equal(product.stock, 0);
});
