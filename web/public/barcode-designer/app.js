import { buildJob, layoutOf, makePdf, pageLabels, parseRecords, position } from './labels.js';

const byId = id => document.getElementById(id);
const form = byId('designer');
const templateSelect = byId('templates');
const shelfKey = 'barcode-designer.sheets.v1';
const sheetDefaults = {
  name: 'A4 – 48 Labels', description: '4 columns × 12 rows', format: 'A4', limit: 48,
  paperWidth: 210, paperHeight: 297, left: 10, right: 10, top: 6,
  width: 45, height: 22, gapX: 3, gapY: 2, font: 8
};
const contentDefaults = {
  heading: '', subtitle: '', field: 'serial', bottom: '', mode: 'range',
  from: '101', to: '110', repeat: 1, startSlot: 1, records: ''
};
let templates = [];
let currentPdf = '';
let cachedSource;
let cachedRecords;
let parsedError;
let frame;
let previewPage = 0;
let previewState;
let importRequest = 0;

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

function showRelevantFields() {
  const custom = form.elements.format.value === 'custom';
  byId('custom').hidden = !custom;
  for (const field of ['paperWidth', 'paperHeight']) {
    form.elements[field].disabled = !custom;
    form.elements[field].required = custom;
  }
  const allRecords = form.elements.mode.value === 'all';
  byId('serialRange').hidden = allRecords;
  for (const field of ['from', 'to']) form.elements[field].disabled = allRecords;
  form.elements.startSlot.max = form.elements.limit.value || 1000;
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
      const count = cachedRecords?.size;
      message('csvStatus', count ? count + (count === 1 ? ' record loaded.' : ' records loaded.') : '');
    } catch (error) {
      parsedError = error;
      message('csvStatus', error.message, true);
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
  const { skip, labels } = job ? pageLabels(layout, job, previewPage) : { skip: 0, labels: [] };
  for (let index = 0; index < layout.limit; index++) {
    const [x, y] = position(layout, index);
    const label = labels[index - skip];
    const fill = label ? '#f2f9f3' : (index < skip ? '#e0e6e2' : '#fff');
    sheet.append(svgNode('rect', { x, y, width: layout.width, height: layout.height,
      fill, stroke: '#a9bcb1', 'stroke-width': '.45' }));
    if (label) drawLabel(sheet, label, x, y, layout.font);
  }
  byId('labelDetail').hidden = !labels.length;
  if (labels.length) {
    const detail = byId('labelPreview');
    detail.setAttribute('viewBox', '0 0 ' + layout.width + ' ' + layout.height);
    detail.replaceChildren();
    drawLabel(detail, labels[0], 0, 0, layout.font);
  }
}

function renderPage() {
  const { layout, job } = previewState;
  const pageCount = job?.pageCount ?? 0;
  byId('previewPages').hidden = pageCount < 2;
  byId('pageNumber').textContent = 'Page ' + (previewPage + 1) + ' of ' + pageCount;
  byId('prevPage').disabled = previewPage === 0;
  byId('nextPage').disabled = previewPage >= pageCount - 1;
  if (layout) drawSheet(layout, job);
  else byId('labelDetail').hidden = true;
}

function changePage(step) {
  const pageCount = previewState?.job?.pageCount ?? 0;
  if (!pageCount) return;
  previewPage = Math.min(Math.max(previewPage + step, 0), pageCount - 1);
  renderPage();
}

function updatePreview() {
  const settings = settingsOfForm();
  byId('paperTag').textContent = settings.format === 'custom'
    ? settings.paperWidth + ' × ' + settings.paperHeight + ' mm' : settings.format;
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
  previewState = { layout, job };
  renderPage();
}

function refresh() {
  showRelevantFields();
  previewPage = 0;
  previewState = null;
  byId('pdfActions').hidden = true;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(updatePreview);
}

byId('prevPage').addEventListener('click', () => changePage(-1));
byId('nextPage').addEventListener('click', () => changePage(1));

byId('stockPreset').addEventListener('change', event => {
  const select = event.target;
  if (!select.value) return;
  if (select.value === 'a4') {
    setFields(sheetDefaults);
  } else {
    const [width, height] = select.value.split('x').map(Number);
    setFields({
      ...sheetDefaults, name: 'Roll – ' + width + ' × ' + height + ' mm', description: 'One label per page',
      format: 'custom', limit: 1, paperWidth: width, paperHeight: height, width, height,
      left: 0, right: 0, top: 0, gapX: 0, gapY: 0, font: 7
    });
  }
  select.value = '';
  setFields({ startSlot: 1 });
  loadTemplates();
  message('templateStatus', '');
  refresh();
});

form.addEventListener('input', event => {
  if (event.target === form.elements.records) importRequest++;
  refresh();
});
form.addEventListener('change', refresh);
templateSelect.addEventListener('change', () => {
  const selected = templates.find(template => template.id === templateSelect.value);
  byId('delete').disabled = !selected;
  if (selected) {
    setFields(selected.settings);
    setFields({ startSlot: 1 });
  }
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
  importRequest++;
  setFields({ ...sheetDefaults, ...contentDefaults, name: '', description: '', from: '', to: '' });
  loadTemplates();
  message('templateStatus', '');
  byId('recordsPanel').open = false;
  refresh();
});

async function importRecords(readSource) {
  const request = ++importRequest;
  try {
    const source = await readSource();
    if (request !== importRequest) return;
    const records = parseRecords(source);
    if (!records) throw Error('The CSV is empty.');
    const keys = Array.from(records.keys()).sort((a, b) => a - b);
    setFields({
      records: source, mode: 'all',
      from: records.get(keys[0]).serial, to: records.get(keys[keys.length - 1]).serial
    });
    refresh();
  } catch (error) {
    if (request === importRequest) message('csvStatus', error.message, true);
  }
}

byId('sample').addEventListener('click', () => importRecords(async () => {
  const response = await fetch('/barcode-designer/sample-labels.csv');
  if (!response.ok) throw Error('Could not load the sample CSV. Try again.');
  return response.text();
}));

byId('file').addEventListener('change', event => {
  const input = event.target;
  const [file] = input.files;
  if (!file) return;
  input.value = '';
  importRecords(() => {
    if (file.size > 2_000_000) throw Error('Use a CSV file smaller than 2 MB.');
    return file.text();
  });
});

form.addEventListener('submit', event => {
  event.preventDefault();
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
