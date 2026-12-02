import * as XLSX from 'xlsx';

export function exportProductsToExcel(products, filename = 'sasta-bazaar-stock-sheet.xlsx') {
  const rows = (products || []).map((p) => {
    const stock = Number(p.stock ?? 0);
    const isActive = p.isActive !== false;
    return {
      'Product ID': p.id,
      Handle: p.handle || '',
      Title: p.title || '',
      Category: p.category || '',
      Subcategory: p.subcategory || '',
      'Price (GBP)': Number(p.price ?? 0).toFixed(2),
      'Compare Price (GBP)': p.compareAtPrice != null ? Number(p.compareAtPrice).toFixed(2) : '',
      'Stock Quantity': stock,
      Availability: stock > 0 ? 'In Stock' : 'Out of Stock',
      'Visible on Store': isActive ? 'Yes' : 'No'
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 12 },
    { wch: 36 },
    { wch: 48 },
    { wch: 18 },
    { wch: 24 },
    { wch: 12 },
    { wch: 18 },
    { wch: 15 },
    { wch: 16 },
    { wch: 16 }
  ];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Products Stock');
  XLSX.writeFile(workbook, filename);
}

function normalizeHeader(key) {
  return String(key || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export async function parseProductsExcelFile(file) {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) throw new Error('The uploaded Excel file has no sheets.');
  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  if (!rawRows.length) throw new Error('The uploaded Excel sheet is empty.');

  const items = [];
  for (const row of rawRows) {
    const mapped = {};
    for (const [k, v] of Object.entries(row)) {
      mapped[normalizeHeader(k)] = v;
    }

    const id = mapped.productid ?? mapped.id;
    const handle = mapped.handle ?? mapped.slug;
    if (!id && !handle) continue;

    const rawStock = mapped.stockquantity ?? mapped.stock ?? mapped.quantity ?? mapped.qty;
    const rawAvail = mapped.availability ?? mapped.status ?? mapped.instock;
    const rawVisible = mapped.visibleonstore ?? mapped.visible ?? mapped.isactive ?? mapped.active;
    const rawPrice = mapped.pricegbp ?? mapped.price;
    const rawCompare = mapped.comparepricegbp ?? mapped.compareatprice ?? mapped.compareprice;

    const item = {
      ...(id !== undefined && String(id).trim() !== '' ? { id: String(id).trim() } : {}),
      ...(handle !== undefined && String(handle).trim() !== '' ? { handle: String(handle).trim() } : {})
    };

    if (rawStock !== undefined && String(rawStock).trim() !== '') {
      const parsedStock = Number(rawStock);
      if (Number.isFinite(parsedStock) && parsedStock >= 0) {
        item.stock = Math.floor(parsedStock);
      }
    }

    if (rawAvail !== undefined && String(rawAvail).trim() !== '') {
      item.availability = String(rawAvail).trim();
    }

    if (rawVisible !== undefined && String(rawVisible).trim() !== '') {
      const v = String(rawVisible).trim().toLowerCase();
      if (['yes', 'true', '1', 'active', 'visible'].includes(v)) item.isActive = true;
      else if (['no', 'false', '0', 'hidden', 'inactive'].includes(v)) item.isActive = false;
    }

    if (rawPrice !== undefined && String(rawPrice).trim() !== '') {
      const p = Number(rawPrice);
      if (Number.isFinite(p) && p >= 0) item.price = p;
    }

    if (rawCompare !== undefined) {
      const cStr = String(rawCompare).trim();
      if (cStr === '') item.compareAtPrice = null;
      else {
        const c = Number(cStr);
        if (Number.isFinite(c) && c >= 0) item.compareAtPrice = c;
      }
    }

    items.push(item);
  }

  if (!items.length) {
    throw new Error('No valid product rows found. Make sure "Product ID" or "Handle" column is present.');
  }

  return items;
}
