import ExcelJS from 'exceljs';

export async function exportProductsToExcel(products, filename = 'sasta-bazaar-stock-sheet.xlsx') {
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

  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Products Stock');
  worksheet.columns = [
    { header: 'Product ID', key: 'Product ID', width: 12 },
    { header: 'Handle', key: 'Handle', width: 36 },
    { header: 'Title', key: 'Title', width: 48 },
    { header: 'Category', key: 'Category', width: 18 },
    { header: 'Subcategory', key: 'Subcategory', width: 24 },
    { header: 'Price (GBP)', key: 'Price (GBP)', width: 12 },
    { header: 'Compare Price (GBP)', key: 'Compare Price (GBP)', width: 18 },
    { header: 'Stock Quantity', key: 'Stock Quantity', width: 15 },
    { header: 'Availability', key: 'Availability', width: 16 },
    { header: 'Visible on Store', key: 'Visible on Store', width: 16 }
  ];
  worksheet.addRows(rows);
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function normalizeHeader(key) {
  return String(key || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export async function parseProductsExcelFile(file) {
  const buffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error('The uploaded Excel file has no sheets.');
  const headers = (sheet.getRow(1).values || []).slice(1).map((value) => String(value ?? ''));
  const rawRows = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const data = {};
    headers.forEach((header, index) => {
      const cell = row.getCell(index + 1).value;
      data[header] = cell && typeof cell === 'object' && 'text' in cell ? cell.text : (cell ?? '');
    });
    rawRows.push(data);
  });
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
