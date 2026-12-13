import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { parseProductsExcelFile } from './productExcel.js';

test('parses stock rows from an ExcelJS workbook', async () => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Stock');
  sheet.addRow(['Product ID', 'Handle', 'Stock Quantity', 'Visible on Store', 'Price (GBP)']);
  sheet.addRow([42, 'silk-suit', 7, 'Yes', 34.5]);
  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
  const file = { arrayBuffer: async () => buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) };

  assert.deepEqual(await parseProductsExcelFile(file), [{
    id: '42', handle: 'silk-suit', stock: 7, isActive: true, price: 34.5
  }]);
});
