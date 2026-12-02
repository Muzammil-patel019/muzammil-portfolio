import { patterns, glyphWidths } from './patterns.js';

const POINTS_PER_MM = 72 / 25.4;
const PAPER = { A4: [210, 297], Letter: [215.9, 279.4], A5: [148, 210] };
const FIELDS = {
  serial: 'Serial number', sku: 'SKU / product code', product: 'Product name',
  accession: 'Accession number', call: 'Call number', location: 'Location',
  rate: 'Rate', mrp: 'MRP', margin: 'Margin'
};
export const CSV_FIELDS = {
  serial: ['serial', 'serialnumber', 'serialno', 'sl', 'slno'],
  sku: ['sku', 'productcode', 'itemcode'],
  accession: ['accession', 'accessionnumber', 'accessionno', 'accn', 'accnno'],
  call: ['call', 'callnumber', 'callno'],
  location: ['location', 'bin', 'binlocation'],
  product: ['product', 'productname', 'itemname'],
  rate: ['rate'],
  mrp: ['mrp'],
  margin: ['margin']
};
const MAX_LABELS = 5000;

export function layoutOf(settings) {
  const [paperWidth, paperHeight] = settings.format === 'custom'
    ? [Number(settings.paperWidth), Number(settings.paperHeight)]
    : PAPER[settings.format];
  const dimensions = ['width', 'height', 'left', 'right', 'top', 'gapX', 'gapY', 'limit', 'font'];
  if (dimensions.some(key => settings[key] === '' || !Number.isFinite(Number(settings[key])))) {
    throw Error('Enter all sheet dimensions, label count, and font size.');
  }
  const { width, height, left, right, top, gapX, gapY, limit, font } =
    Object.fromEntries(dimensions.map(key => [key, Number(settings[key])]));
  if (paperWidth < 20 || paperHeight < 20 || paperWidth > 1000 || paperHeight > 1000
      || width < 10 || height < 8 || Math.min(left, right, top, gapX, gapY) < 0
      || !Number.isInteger(limit) || limit < 1 || limit > 1000 || font < 4 || font > 36) {
    throw Error('Enter valid sheet dimensions, gaps, label count, and font size.');
  }
  const columns = Math.floor((paperWidth - left - right + gapX + 1e-8) / (width + gapX));
  const rows = Math.floor((paperHeight - top + gapY + 1e-8) / (height + gapY));
  if (columns < 1 || rows < 1) throw Error('A label does not fit within the sheet margins.');
  if (limit > columns * rows) {
    throw Error('Only ' + columns * rows + ' labels fit these dimensions. Reduce the labels per sheet or adjust the layout.');
  }
  return { paperWidth, paperHeight, columns, width, height, left, top, gapX, gapY, limit, font };
}

export function csvRows(source) {
  const rows = [];
  let row = [];
  let value = '';
  let inQuotes = false;
  let closed = false;
  const input = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim() + '\n';
  for (let index = 0; index < input.length; index++) {
    const char = input[index];
    if (inQuotes) {
      if (char === '"' && input[index + 1] === '"') {
        value += '"';
        index++;
      } else if (char === '"') {
        inQuotes = false;
        closed = true;
      } else {
        value += char;
      }
    } else if (char === ',' || char === '\n') {
      row.push(value.trim());
      value = '';
      closed = false;
      if (char === '\n') {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else if (char === '"' && !value.trim() && !closed) {
      inQuotes = true;
      value = '';
    } else if (char === '"' || (closed && char.trim())) {
      throw Error('Check the quotation marks in the CSV data.');
    } else {
      value += char;
    }
  }
  if (inQuotes) throw Error('Close the quoted field in your CSV data.');
  return rows;
}

function serialKey(value) {
  if (!/^[0-9]{1,12}$/.test(value)) throw Error('Use serial numbers containing 1 to 12 digits.');
  return Number(value);
}

export function parseRecords(source, fields = []) {
  if (!source.trim()) return null;
  if (source.length > 2_000_000) throw Error('Use a CSV file smaller than 2 MB.');
  const [header, ...rows] = csvRows(source);
  const keys = header?.map(value => value.toLowerCase().replace(/[\s_.-]/g, ''));
  const custom = fields.map(({ key }) => [key, [key.replace(/_/g, '')]]);
  const columns = [...Object.entries(CSV_FIELDS), ...custom].map(([field, aliases]) => [
    field, keys?.findIndex(value => aliases.includes(value)) ?? -1
  ]);
  const hasField = name => columns.some(([field, index]) => name === field && index >= 0);
  const hasSerial = hasField('serial');
  if (!hasSerial && !['sku', 'accession', 'location', ...fields.map(field => field.key)].some(hasField)) {
    if (['type', 'id', 'name'].every(key => keys?.includes(key))) {
      throw Error('This is a catalog setup CSV. Use it in Admin → Set up labels from CSV. To print, upload a file with one record per label.');
    }
    throw Error('Include a serial, SKU, accession, location, or a published custom column in the CSV.');
  }
  const records = new Map();
  for (const row of rows) {
    if (row.length !== keys.length) throw Error('Each CSV row must have the same number of fields as the header.');
    const record = Object.fromEntries(columns.map(([field, index]) => [field, row[index] ?? '']));
    if (!hasSerial) record.serial = String(records.size + 1);
    const key = serialKey(record.serial);
    if (records.has(key)) throw Error('The CSV contains duplicate serial number ' + record.serial + '.');
    records.set(key, record);
  }
  if (!records.size) throw Error('Add at least one record below the CSV header.');
  return records;
}

function barcodeValues(value) {
  if (!/^[\x20-\x7e]+$/.test(value)) {
    throw Error('Barcode values must use printable ASCII characters. Use numbers without currency symbols.');
  }
  const numeric = /^([0-9]{2})+$/.test(value);
  const codes = numeric
    ? [105, ...value.match(/../g).map(Number)]
    : [104, ...Array.from(value, char => char.charCodeAt(0) - 32)];
  const checksum = codes.reduce((sum, code, index) => sum + code * Math.max(1, index), 0);
  return [...codes, checksum % 103, 106];
}

const winAnsi = new TextDecoder('windows-1252');
const pdfBytes = new Map(Array.from({ length: 224 }, (_, index) => {
  const byte = index + 32;
  return [winAnsi.decode(Uint8Array.of(byte)), byte];
}));

function printText(value) {
  const text = value.replaceAll('₹', 'INR ');
  const bytes = Array.from(text, char => pdfBytes.get(char));
  if (bytes.includes(undefined)) throw Error('Label text contains characters that the PDF font cannot print.');
  return { text, bytes };
}

function fieldName(settings, key) {
  return (Object.hasOwn(FIELDS, key) ? FIELDS[key] : settings.fieldNames?.get(key) ?? key).toLowerCase();
}

function labelContent(settings, layout, record) {
  const { font, width, height } = layout;
  const value = record[settings.field];
  if (!value) throw Error('Serial ' + record.serial + ' has no ' + fieldName(settings, settings.field) + ' value.');
  const bottom = settings.bottom ? record[settings.bottom] : '';
  if (settings.bottom && !bottom) {
    throw Error('Serial ' + record.serial + ' has no ' + fieldName(settings, settings.bottom) + ' value for the bottom field.');
  }
  const padding = 1.2;
  const codes = barcodeValues(value);
  const modules = 11 * (codes.length - 1) + 13;
  const moduleWidth = Math.min(0.55, (width - 2 * padding) / (modules + 20));
  if (moduleWidth < 0.19) throw Error('The barcode for serial ' + record.serial + ' needs a wider label.');
  const alignLeft = settings.alignment === 'left';
  const barcodeX = alignLeft ? padding + 10 * moduleWidth : (width - modules * moduleWidth) / 2;

  const withPrefix = (prefix, text) => [prefix?.trim(), text].filter(Boolean).join(' ');
  const above = [settings.heading.trim(), settings.subtitle.trim()].filter(Boolean);
  const below = [withPrefix(settings.barcodePrefix, value)];
  if (bottom) below.push(withPrefix(settings.bottomPrefix, bottom));
  const lineHeight = font / POINTS_PER_MM * 1.25;
  const barHeight = height - 2 * padding - (above.length + below.length) * lineHeight;
  if (barHeight < 4) throw Error('Increase the label height or reduce the font size to fit the text and barcode.');
  const makeLine = (value, baseline) => {
    const line = printText(value);
    const textWidth = line.bytes.reduce((sum, byte) => sum + glyphWidths[byte], 0) * font / 1000 / POINTS_PER_MM;
    const x = alignLeft ? barcodeX : (width - textWidth) / 2;
    if (x < padding || x + textWidth > width - padding) {
      throw Error('Text on serial ' + record.serial + ' is too wide. Widen the label or reduce the font size.');
    }
    return { ...line, x, y: baseline };
  };
  const lines = above.map((text, index) => makeLine(text, padding + (index + 0.83) * lineHeight));
  const barY = padding + above.length * lineHeight;
  lines.push(...below.map((text, index) => makeLine(text, barY + barHeight + (index + 0.83) * lineHeight)));

  const bars = [];
  let x = barcodeX;
  for (const code of codes) {
    Array.from(patterns[code], (digit, index) => {
      const segmentWidth = Number(digit) * moduleWidth;
      if (index % 2 === 0) bars.push({ x, y: barY, width: segmentWidth, height: barHeight });
      x += segmentWidth;
    });
  }
  return { bars, lines };
}

export function buildJob(settings, layout, records) {
  const allRecords = settings.mode === 'all';
  const manual = settings.mode === 'manual';
  const repeat = Number(settings.repeat);
  const startSlot = Number(settings.startSlot ?? 1);
  if (!Number.isInteger(repeat) || repeat < 1) throw Error('Enter a whole number of copies per record.');
  if (!Number.isInteger(startSlot) || startSlot < 1 || startSlot > layout.limit) {
    throw Error('Start at label must be between 1 and ' + layout.limit + '.');
  }
  if (!manual && !records && (allRecords || settings.field !== 'serial' || (settings.bottom && settings.bottom !== 'serial'))) {
    throw Error('Add CSV records for the selected print options.');
  }
  const from = allRecords || manual ? 0 : serialKey(settings.from);
  const to = manual ? 0 : (allRecords ? records.size - 1 : serialKey(settings.to));
  if (to < from) throw Error('To Sl. must be greater than or equal to From Sl.');
  const recordCount = to - from + 1;
  if (recordCount * repeat > MAX_LABELS) {
    throw Error('Generate up to 5,000 labels per PDF. Reduce the range or repetition.');
  }

  const padded = !allRecords && !manual && (/^0[0-9]/.test(settings.from) || /^0[0-9]/.test(settings.to));
  const serialLength = padded ? Math.max(settings.from.length, settings.to.length) : 0;
  const selected = manual
    ? [manualRecord(settings)]
    : (allRecords ? records.values() : serialRange(from, to, serialLength, records));
  const labels = [];
  for (const record of selected) {
    const label = labelContent(settings, layout, record);
    for (let copy = 0; copy < repeat; copy++) labels.push(label);
  }
  const skipped = startSlot - 1;
  return { labels, skipped, pageCount: Math.ceil((labels.length + skipped) / layout.limit) };
}

function manualRecord(settings) {
  const barcode = settings.manualBarcode?.trim();
  if (!barcode) throw Error('Enter a value for the barcode.');
  const record = { serial: '1', [settings.field]: barcode };
  if (settings.bottom && settings.bottom !== settings.field) {
    const bottom = settings.manualBottom?.trim();
    if (!bottom) throw Error('Enter a value for the bottom field.');
    record[settings.bottom] = bottom;
  }
  return record;
}

function* serialRange(from, to, serialLength, records) {
  for (let serial = from; serial <= to; serial++) {
    if (!records) {
      yield { serial: String(serial).padStart(serialLength, '0') };
      continue;
    }
    const record = records.get(serial);
    if (!record) throw Error('Serial ' + serial + ' is missing from the CSV. Check the range or print all imported records.');
    yield record;
  }
}

export function pageLabels(layout, job, page) {
  const skip = page === 0 ? job.skipped : 0;
  const start = Math.max(0, page * layout.limit - job.skipped);
  return { skip, labels: job.labels.slice(start, start + layout.limit - skip) };
}

export function position(layout, index) {
  return [
    layout.left + (index % layout.columns) * (layout.width + layout.gapX),
    layout.top + Math.floor(index / layout.columns) * (layout.height + layout.gapY)
  ];
}

const point = mm => (mm * POINTS_PER_MM).toFixed(4);
const hex = byte => byte.toString(16).padStart(2, '0');

export function makePdf(layout, job) {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>',
    '',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
  ];
  const pageIds = [];
  for (let page = 0; page < job.pageCount; page++) {
    const { skip, labels } = pageLabels(layout, job, page);
    const commands = [];
    labels.forEach(({ bars, lines }, index) => {
      const [x, y] = position(layout, index + skip);
      for (const bar of bars) {
        commands.push(point(x + bar.x) + ' ' + point(layout.paperHeight - y - bar.y - bar.height)
          + ' ' + point(bar.width) + ' ' + point(bar.height) + ' re');
      }
      commands.push('f');
      for (const line of lines) {
        commands.push('BT /F1 ' + layout.font + ' Tf 1 0 0 1 ' + point(x + line.x) + ' '
          + point(layout.paperHeight - y - line.y) + ' Tm <' + line.bytes.map(hex).join('') + '> Tj ET');
      }
    });
    const pageId = objects.length + 1;
    pageIds.push(pageId + ' 0 R');
    const mediaBox = '[0 0 ' + point(layout.paperWidth) + ' ' + point(layout.paperHeight) + ']';
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox ' + mediaBox
      + ' /Resources << /Font << /F1 3 0 R >> >> /Contents ' + (pageId + 1) + ' 0 R >>');
    const stream = commands.join('\n') + '\n';
    objects.push('<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream');
  }
  objects[1] = '<< /Type /Pages /Count ' + pageIds.length + ' /Kids [' + pageIds.join(' ') + '] >>';
  const chunks = ['%PDF-1.6\n'];
  const xref = ['0000000000 65535 f \n'];
  let offset = chunks[0].length;
  objects.forEach((object, index) => {
    xref.push(String(offset).padStart(10, '0') + ' 00000 n \n');
    const chunk = (index + 1) + ' 0 obj\n' + object + '\nendobj\n';
    chunks.push(chunk);
    offset += chunk.length;
  });
  chunks.push('xref\n0 ' + xref.length + '\n' + xref.join('') + 'trailer\n<< /Size ' + xref.length
    + ' /Root 1 0 R >>\nstartxref\n' + offset + '\n%%EOF\n');
  return new Blob(chunks, { type: 'application/pdf' });
}
