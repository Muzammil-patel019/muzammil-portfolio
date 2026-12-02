import { buildJob, layoutOf, makePdf, parseRecords, position } from './labels.js';

const byId = id => document.getElementById(id);
const form = byId('designer');
const templateSelect = byId('templates');
const shelfKey = 'barcode-designer.sheets.v1';
const sheetDefaults = {
  name: 'A4 – 48 Labels', description: '4 columns × 12 rows', format: 'A4', limit: 48,
  paperWidth: 210, paperHeight: 297, left: 10, right: 10, top: 6,
  width: 45, height: 22, gapX: 3, gapY: 2, font: 8
};
const contentDefaults = { heading: '', subtitle: '', field: 'serial', bottom: '', from: '101', to: '110', repeat: 1, records: '' };
let templates = [];
let currentPdf = '';
let cachedSource;
let cachedRecords;
let parsedError;
let frame;

function setFields(fields) {
  for (const [name, value] of Object.entries(fields)) form.elements.namedItem(name).value = value;
}

function message(id, value, error = false) {
  const output = byId(id);
  output.textContent = value;
  output.classList.toggle('error', error);
  output.hidden = !value;
}

function loadTemplates(selection = '') {
  templateSelect.replaceChildren(new Option('Select a template', ''));
  for (const { id, settings } of templates) templateSelect.add(new Option(settings.name, id));
  templateSelect.value = selection;
  byId('delete').disabled = !templateSelect.value;
}

function persistTemplates(next, selection, notice) {
  try {
    localStorage.setItem(shelfKey, JSON.stringify(next));
    templates = next;
    loadTemplates(selection);
    message('templateStatus', notice);
  } catch {
    message('templateStatus', 'This browser could not save the template. Check storage permissions.', true);
  }
}

function settingsOfForm() {
  return Object.fromEntries(new FormData(form));
}

function showCustom() {
  const custom = form.elements.format.value === 'custom';
  byId('custom').hidden = !custom;
  for (const field of ['paperWidth', 'paperHeight']) {
    form.elements[field].disabled = !custom;
    form.elements[field].required = custom;
  }
}

function validateSheetForm() {
  for (const name of Object.keys(sheetDefaults)) {
    const input = form.elements.namedItem(name);
    if (!input.reportValidity()) return false;
  }
  if (!form.elements.name.value.trim()) {
    message('templateStatus', 'Enter a sheet name.', true);
    return false;
  }
  return true;
}

function recordsFor(source) {
  if (source !== cachedSource) {
    cachedSource = source;
    parsedError = null;
    try {
      cachedRecords = parseRecords(source);
    } catch (error) {
      parsedError = error;
    }
  }
  if (parsedError) throw parsedError;
  return cachedRecords;
}

function svgNode(name, attrs, value) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, attribute] of Object.entries(attrs)) element.setAttribute(key, attribute);
  if (value !== undefined) element.textContent = value;
  return element;
}

function drawLabel(parent, label, x, y, font) {
  const group = svgNode('g', { transform: 'translate(' + x + ' ' + y + ')' });
  const path = label.bars.map(bar => 'M' + bar.x + ' ' + bar.y + 'h' + bar.width
    + 'v' + bar.height + 'h-' + bar.width + 'z').join('');
  group.append(svgNode('path', { d: path, fill: '#101813' }));
  for (const line of label.lines) {
    group.append(svgNode('text', { x: line.x, y: line.y, 'font-size': font * 25.4 / 72,
      'font-family': 'Helvetica, Arial, sans-serif', fill: '#101813' }, line.text));
  }
  parent.append(group);
}

function drawSheet(layout, job) {
  const sheet = byId('sheet');
  sheet.replaceChildren();
  sheet.setAttribute('viewBox', '0 0 ' + layout.paperWidth + ' ' + layout.paperHeight);
  sheet.append(svgNode('rect', { class: 'paper', width: layout.paperWidth, height: layout.paperHeight }));
  const labels = job?.labels ?? [];
  for (let index = 0; index < layout.limit; index++) {
    const [x, y] = position(layout, index);
    sheet.append(svgNode('rect', { x, y, width: layout.width, height: layout.height,
      fill: index < labels.length ? '#f2f9f3' : '#fff', stroke: '#a9bcb1', 'stroke-width': '.45' }));
    if (labels[index]) drawLabel(sheet, labels[index], x, y, layout.font);
  }
  byId('labelDetail').hidden = !labels.length;
  if (labels.length) {
    const detail = byId('labelPreview');
    detail.setAttribute('viewBox', '0 0 ' + layout.width + ' ' + layout.height);
    detail.replaceChildren();
    drawLabel(detail, labels[0], 0, 0, layout.font);
  }
}

function updatePreview() {
  const settings = settingsOfForm();
  byId('paperTag').textContent = settings.format === 'custom' ? 'Custom' : settings.format;
  let layout;
  let job;
  try {
    layout = layoutOf(settings);
    job = buildJob(settings, layout, recordsFor(settings.records));
    message('printStatus', '');
  } catch (error) {
    message('printStatus', error.message, true);
  }
  byId('sheet').toggleAttribute('hidden', !layout);
  byId('previewEmpty').hidden = !!layout;
  byId('printCount').textContent = job
    ? job.labels.length + ' ' + (job.labels.length === 1 ? 'label' : 'labels') +
      ' · ' + job.pageCount + ' ' + (job.pageCount === 1 ? 'page' : 'pages')
    : 'Preview unavailable';
  byId('sheetCapacity').textContent = layout ? layout.limit + ' slots per page' : '';
  byId('previewSwitch').hidden = !job;
  if (layout) drawSheet(layout, job);
  else byId('labelDetail').hidden = true;
}

function refresh() {
  showCustom();
  byId('pdfActions').hidden = true;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(updatePreview);
}

form.addEventListener('input', refresh);
form.addEventListener('change', refresh);
templateSelect.addEventListener('change', () => {
  const selected = templates.find(template => template.id === templateSelect.value);
  byId('delete').disabled = !selected;
  if (selected) setFields(selected.settings);
  message('templateStatus', '');
  refresh();
});

byId('save').addEventListener('click', () => {
  if (!validateSheetForm()) return;
  const fields = settingsOfForm();
  try {
    layoutOf(fields);
    const settings = Object.fromEntries(Object.keys(sheetDefaults).map(key => [key, fields[key] ?? sheetDefaults[key]]));
    settings.name = settings.name.trim();
    const id = templateSelect.value || crypto.randomUUID();
    const exists = templates.some(template => template.id === id);
    const next = exists ? templates.map(template => template.id === id ? { id, settings } : template) : [...templates, { id, settings }];
    persistTemplates(next, id, 'Saved “' + settings.name + '” on this browser.');
  } catch (error) {
    message('templateStatus', error.message, true);
  }
});

byId('delete').addEventListener('click', () => {
  const selected = templates.find(template => template.id === templateSelect.value);
  if (!selected || !confirm('Delete the saved template “' + selected.settings.name + '”?')) return;
  persistTemplates(templates.filter(template => template.id !== selected.id), '', 'Template deleted.');
});

byId('clear').addEventListener('click', () => {
  setFields({ ...sheetDefaults, ...contentDefaults, name: '', description: '', from: '', to: '' });
  loadTemplates();
  message('templateStatus', '');
  byId('recordsPanel').open = false;
  refresh();
});

byId('sample').addEventListener('click', () => {
  const rows = Array.from({ length: 10 }, (_, index) => [101 + index, 120 + index * 5, 150 + index * 5, 30].join(','));
  setFields({ records: ['serial,rate,mrp,margin', ...rows].join('\n'), from: '101', to: '110' });
  refresh();
});

byId('file').addEventListener('change', async event => {
  const input = event.target;
  const [file] = input.files;
  if (!file) return;
  input.value = '';
  try {
    if (file.size > 2_000_000) throw Error('Use a CSV file smaller than 2 MB.');
    const source = await file.text();
    const records = parseRecords(source);
    if (!records) throw Error('The CSV is empty.');
    const serials = Array.from(records.keys()).sort((a, b) => a - b);
    const first = serials[0];
    const last = serials[serials.length - 1];
    setFields({ records: source, from: records.get(first).serial, to: records.get(last).serial });
    refresh();
  } catch (error) {
    cancelAnimationFrame(frame);
    message('printStatus', error.message, true);
  }
});

form.addEventListener('submit', event => {
  event.preventDefault();
  cancelAnimationFrame(frame);
  try {
    const settings = settingsOfForm();
    const layout = layoutOf(settings);
    const job = buildJob(settings, layout, recordsFor(settings.records));
    if (currentPdf) URL.revokeObjectURL(currentPdf);
    currentPdf = URL.createObjectURL(makePdf(layout, job));
    byId('pdfLink').href = currentPdf;
    byId('pdfDownload').href = currentPdf;
    byId('pdfActions').hidden = false;
    window.open(currentPdf, '_blank', 'noopener');
    message('printStatus', 'PDF ready. Open or download it below.');
  } catch (error) {
    message('printStatus', error.message, true);
  }
});

try {
  templates = JSON.parse(localStorage.getItem(shelfKey) ?? '[]');
  if (!Array.isArray(templates)) templates = [];
} catch {
  templates = [];
}
setFields({ ...sheetDefaults, ...contentDefaults });
loadTemplates();
refresh();
