export const MAX_BULK_IDS = 5000;
export const defaultBulk = {
  enabled: true,
  types: [
    { name: 'Accession Number', template: '', stock: 'a4', prefix: 'Accn No', format: 'digits', length: null, upload: true, paste: true, range: true, enabled: true },
    { name: 'Member ID', template: '', stock: 'a4', prefix: 'Member ID', format: 'alphanumeric', length: null, upload: true, paste: true, range: false, enabled: true },
    { name: 'Periodical ID', template: '', stock: 'a4', prefix: 'Periodical ID', format: 'alphanumeric', length: null, upload: true, paste: true, range: false, enabled: true },
  ],
};

export function readBulkIds(source, type, queued) {
  const ids = new Set();
  const invalid = [];
  let invalidCount = 0;
  let duplicates = 0;
  const pattern = type.format === 'digits' ? /^[0-9]+$/
    : type.format === 'alphanumeric' ? /^[A-Za-z0-9_-]+$/ : /^[\x20-\x7e]+$/;
  const lines = source.replace(/^\uFEFF/, '').split(/\r\n|[\r\n]/);
  for (const [index, line] of lines.entries()) {
    const id = line.trim();
    if (!id) continue;
    if (!pattern.test(id) || id.length > 80 || (type.length !== null && type.length !== id.length)) {
      invalidCount++;
      if (invalid.length < 5) invalid.push(index + 1);
    } else if (queued.has(id) || ids.has(id)) {
      duplicates++;
    } else {
      ids.add(id);
      if (queued.size + ids.size > MAX_BULK_IDS) throw Error('This queue can hold up to 5,000 IDs. Import a smaller batch.');
    }
  }
  return { ids: [...ids], duplicates, invalid, invalidCount };
}

export function bulkRange(first, last) {
  if (!/^\d{1,12}$/.test(first) || !/^\d{1,12}$/.test(last)) {
    throw Error('Enter a first and last number with up to 12 digits.');
  }
  const from = Number(first);
  const to = Number(last);
  if (from > to || to - from >= MAX_BULK_IDS) {
    throw Error('Enter an increasing range of up to 5,000 IDs.');
  }
  const width = /^0\d/.test(first) || /^0\d/.test(last) ? Math.max(first.length, last.length) : 0;
  return Array.from({ length: to - from + 1 }, (_, index) => String(from + index).padStart(width, '0')).join('\n');
}
