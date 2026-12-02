// BWIP-JS / BWIPP are self-hosted and loaded only when a non-default format is chosen.
export const symbols = {
  code128: { name: 'Code 128', hint: 'Default for accession numbers, member IDs and SKUs.' },
  code39: { name: 'Code 39', min: .25, hint: 'Uppercase letters, digits, spaces and - . $ / + %.' },
  ean13: { name: 'EAN-13', digits: 13, retailHeight: 22.85, quiet: [11, 7], min: .264, hint: 'Retail product GTIN: 12 digits plus check digit, or all 13 digits.' },
  ean8: { name: 'EAN-8', digits: 8, retailHeight: 18.23, quiet: [7, 7], min: .264, hint: 'Small retail label: 7 digits plus check digit, or all 8 digits.' },
  upca: { name: 'UPC-A', digits: 12, retailHeight: 22.85, quiet: [9, 9], min: .264, hint: 'Retail UPC: 11 digits plus check digit, or all 12 digits.' },
  itf14: { name: 'ITF-14', digits: 14, min: .495, bearer: true, hint: 'Carton GTIN: 13 digits plus check digit, or all 14 digits. Use a wide label.' },
  'gs1-128': { name: 'GS1-128', min: .495, hint: 'Enter GS1 data with parenthesized identifiers, e.g. (01)09506000134352(10)LOT01.' },
  qrcode: { name: 'QR Code', grid: true, quiet: [4, 4], min: .3, hint: 'Use a URL or text. The encoded value is not printed below the QR code.' },
  datamatrix: { name: 'Data Matrix', grid: true, quiet: [2, 2], min: .3, hint: 'Compact text or ID for imaging scanners.' },
  gs1datamatrix: { name: 'GS1 DataMatrix', grid: true, quiet: [2, 2], min: .38, hint: 'Enter GS1 data with parenthesized identifiers, e.g. (01)09506000134352(17)271231.' },
  pdf417: { name: 'PDF417', grid: true, quiet: [2, 2], min: .25, hint: 'Stacked 2D format for longer data. Use a wide label and an imaging scanner.' }
};

let encoder;
let loading;
export function loadSymbologies() {
  return loading ??= import('../vendor/barcode/bwip-js.mjs')
    .then(({ default: bwip }) => { encoder = bwip; })
    .catch(() => { loading = undefined; throw Error('The barcode formats could not load. Try again or use Code 128.'); });
}

export function symbolReady(type) {
  return type === 'code128' || !!encoder;
}

export function gtinCheckDigit(digits) {
  return String((10 - Array.from(digits).reverse()
    .reduce((sum, digit, index) => sum + Number(digit) * (index % 2 ? 1 : 3), 0) % 10) % 10);
}

export function alternativeSymbol(type, input) {
  if (!Object.hasOwn(symbols, type) || type === 'code128') throw Error('Choose a supported barcode format.');
  if (!encoder) throw Error('The barcode formats are still loading.');
  const spec = symbols[type];
  let value = input;
  if (spec.digits) {
    if (!/^\d+$/.test(value) || ![spec.digits - 1, spec.digits].includes(value.length)) {
      throw Error(spec.name + ' needs ' + (spec.digits - 1) + ' or ' + spec.digits + ' digits. Keep leading zeros.');
    }
    if (value.length === spec.digits - 1) value += gtinCheckDigit(value);
    else if (value.at(-1) !== gtinCheckDigit(value.slice(0, -1))) throw Error('Incorrect ' + spec.name + ' check digit.');
  }
  if (type === 'code39' && !/^[A-Z0-9 .$/+%\-]+$/.test(value)) {
    throw Error('Code 39 accepts uppercase letters, digits, spaces and - . $ / + %.');
  }
  if (new TextEncoder().encode(value).length > (spec.grid ? 1024 : 160)) {
    throw Error('This value is too long for a label. Shorten it or split it into separate records.');
  }
  try {
    const [raw] = encoder.raw({ bcid: type, text: value, ...(type === 'qrcode' ? { eclevel: 'M' } : {}), ...(spec.retailHeight ? { includetext: true } : {}) });
    if (spec.grid) {
      if (!raw.pixs || !raw.pixx || !raw.pixy) throw Error('Encoder returned no matrix.');
      return { ...spec, value, grid: raw.pixs, columns: raw.pixx, rows: raw.pixy };
    }
    const segments = raw.sbs;
    if (!segments?.length) throw Error('Encoder returned no bars.');
    return { ...spec, value, segments, ...(spec.retailHeight ? { guards: raw.bbs, digitsText: raw.txt } : {}), columns: segments.reduce((sum, n) => sum + n, 0) };
  } catch (error) {
    const reason = String(error?.message ?? '').replace(/^bwipp\.[^:]+:\s*/, '').slice(0, 185);
    throw Error(spec.name + ' could not encode this value' + (reason ? ': ' + reason : '.'));
  }
}
