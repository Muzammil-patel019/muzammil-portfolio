// Zebra's nominal resolutions are 8, 12 and 24 dots per millimetre.
export const dotsPerMillimetre = dpi => ({ 203: 8, 300: 12, 600: 24 })[dpi];
const hex = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0').toUpperCase());

export function zplGraphic(data, width, height) {
  const rowBytes = Math.ceil(width / 8);
  const total = rowBytes * height;
  const rows = [];
  for (let y = 0; y < height; y++) {
    let row = '';
    for (let byte = 0; byte < rowBytes; byte++) {
      let bits = 0;
      for (let bit = 0; bit < 8; bit++) {
        const x = byte * 8 + bit;
        if (x < width && data[(y * width + x) * 4] < 128) bits |= 128 >> bit;
      }
      row += hex[bits];
    }
    rows.push(row);
  }
  return '^GFA,' + total + ',' + total + ',' + rowBytes + ',' + rows.join('');
}

export function zplFields(data, width, height) {
  // The documented ^GF byte count is limited to 99,999 bytes per field.
  const stripRows = Math.floor(99_999 / Math.ceil(width / 8));
  const stride = width * 4;
  const fields = [];
  for (let y = 0; y < height; y += stripRows) {
    const rows = Math.min(stripRows, height - y);
    fields.push('^FO0,' + y + zplGraphic(data.subarray(y * stride, (y + rows) * stride), width, rows) + '^FS');
  }
  return fields.join('\n');
}

// Hex encoding uses two characters per raster byte. Leave headroom for ZPL commands.
export function planZpl(layout, job, dpi) {
  if (layout.limit !== 1 || job.skipped) throw Error('Choose a roll preset or set one label per page for ZPL.');
  const scale = dotsPerMillimetre(dpi);
  if (!scale) throw Error('Choose a supported printer resolution.');
  const width = Math.round(layout.paperWidth * scale);
  const height = Math.round(layout.paperHeight * scale);
  const rasterSize = Math.ceil(width / 8) * height;
  if (width > 4000 || height > 6000 || rasterSize > 1_000_000) {
    throw Error('This roll size is too large for ZPL at ' + dpi + ' dpi. Use PDF at Actual Size (100%).');
  }
  let groups = 0;
  for (let i = 0; i < job.labels.length; i++) {
    if (job.labels[i] !== job.labels[i - 1]) groups++;
  }
  const maxGroups = Math.floor(24_000_000 / (2 * rasterSize));
  return { scale, width, height, groups, maxGroups };
}

export function zplBatchHint({ groups, maxGroups }) {
  return 'This job uses ' + groups.toLocaleString() + ' of ' + maxGroups.toLocaleString() +
    ' label records per ZPL file at this size and resolution. Copies of a record share one slot.' +
    (groups > maxGroups ? ' Use PDF at Actual Size (100%) or export smaller batches.' : '');
}

export function makeZpl(layout, job, dpi, canvas = document.createElement('canvas')) {
  const plan = planZpl(layout, job, dpi);
  if (plan.groups > plan.maxGroups) throw Error(zplBatchHint(plan));
  const { scale, width, height } = plan;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw Error('This browser cannot render a ZPL label. Use PDF or a current desktop browser.');
  const chunks = [];
  let chunkChars = 0;
  const dx = Math.round(layout.left * scale);
  const dy = Math.round(layout.top * scale);
  for (let i = 0; i < job.labels.length;) {
    const label = job.labels[i++];
    let quantity = 1;
    while (i < job.labels.length && job.labels[i] === label) { i++; quantity++; }
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#000';
    for (const b of label.bars) {
      const x = Math.round(b.x * scale);
      const y = Math.round(b.y * scale);
      ctx.fillRect(dx + x, dy + y, Math.round((b.x + b.width) * scale) - x,
        Math.round((b.y + b.height) * scale) - y);
    }
    ctx.textBaseline = 'alphabetic';
    for (const line of label.lines) {
      ctx.font = ((line.font ?? layout.font) * 25.4 / 72 * scale) + 'px Helvetica, Arial, sans-serif';
      ctx.fillText(line.text, dx + line.x * scale, dy + line.y * scale, line.width * scale + .5);
    }
    const bitmap = ctx.getImageData(0, 0, width, height).data;
    const command = '^XA\n^PW' + width + '\n^LL' + height + '\n^LH0,0\n'
      + zplFields(bitmap, width, height) + '\n^PQ' + quantity + '\n^XZ\n';
    chunkChars += command.length;
    if (chunkChars > 25_000_000) throw Error('Reduce the number of labels per ZPL export.');
    chunks.push(command);
  }
  return new Blob(chunks, { type: 'application/octet-stream' });
}
