import { inTransaction, pool, query } from '../server/db.js';
import { mergeProductColors } from '../src/utils/productColors.js';

const dryRun = process.argv.includes('--dry-run');

try {
  const { rows } = await query(
    `SELECT p.id, p.colors,
            ARRAY(
              SELECT DISTINCT ON (LOWER(BTRIM(v.color))) BTRIM(v.color)
              FROM variants v
              WHERE v.product_id = p.id AND NULLIF(BTRIM(v.color), '') IS NOT NULL
              ORDER BY LOWER(BTRIM(v.color)), BTRIM(v.color)
            ) AS variant_colors
     FROM products p
     WHERE EXISTS (
       SELECT 1 FROM variants v
       WHERE v.product_id = p.id AND NULLIF(BTRIM(v.color), '') IS NOT NULL
     )`
  );

  const updates = rows
    .map((row) => ({ id: row.id, colors: mergeProductColors(row.colors, row.variant_colors) }))
    .filter((row, index) => JSON.stringify(row.colors) !== JSON.stringify(rows[index].colors || []));

  if (dryRun) {
    console.info(`Dry run: ${updates.length} products would receive variant colours. No database rows were changed.`);
  } else {
    await inTransaction(async (client) => {
      for (const row of updates) {
        await client.query('UPDATE products SET colors = $2, updated_at = NOW() WHERE id = $1', [row.id, row.colors]);
      }
    });
    console.info(`Updated product colour arrays for ${updates.length} products.`);
  }
} catch (error) {
  console.error('Product colour backfill failed:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
