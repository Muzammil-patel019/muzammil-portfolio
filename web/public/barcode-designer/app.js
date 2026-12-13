import { buildJob, layoutOf, makePdf, pageLabels, parseRecords, position } from './labels.js';
import { labelTemplates } from './templates.js';
import { bulkRange, defaultBulk, readBulkIds } from './bulk.js';
import { loadSymbologies, symbolReady, symbols } from './symbols.js';
import { dotsPerMillimetre, makeZpl, planZpl, zplBatchHint } from './printer.js';

const byId = id => document.getElementById(id);
const form = byId('designer');
const symbolSelect = byId('symbology');
for (const [key, { name }] of Object.entries(symbols)) symbolSelect.add(new Option(name, key));
const templateSelect = byId('templates');
const labelTemplateSelect = byId('labelTemplate');
const quickTemplates = new Map();
const dropzone = byId('csvDropzone');
const shelfKey = 'barcode-designer.sheets.v1';
const sheetDefaults = {
  name: 'A4 – 48 Labels', description: '4 columns × 12 rows', format: 'A4', limit: 48,
  paperWidth: 210, paperHeight: 297, left: 10, right: 10, top: 6,
  width: 45, height: 22, gapX: 3, gapY: 2, font: 8
};
const labelDefaults = {
  heading: '', subtitle: '', field: 'serial', bottom: '', alignment: 'center', barcodePrefix: '', bottomPrefix: ''
};
const contentDefaults = {
  ...labelDefaults, mode: 'range', symbology: 'code128', from: '101', to: '110', repeat: 1, startSlot: 1, records: '',
  manualBarcode: '', manualBottom: ''
};
const averyL7160 = {
  ...sheetDefaults, name: 'Avery L7160', description: 'A4 • 3 columns × 7 rows', limit: 21,
  width: 63.5, height: 38.1, left: 7.48, right: 6.9, top: 15.49, gapX: 2.54, gapY: 0
};
let templates = [];
let currentPdf = '';
let cachedSource;
let cachedRecords;
let parsedError;
let frame;
let previewPage = 0;
let previewState;
let previewRevision = 0;
let importRequest = 0;
let sampleSource = null;
let uploadedFile = null;
let publishedFields = [];
const publishedStocks = new Map();
const fieldNames = new Map();
let bulkTypes = [];
let bulkQueues = [];
let bulkPending = null;
let bulkRequest = 0;
let bulkPage = 0;
let regularMode = contentDefaults.mode;
const idsPerQueuePage = 30;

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
  return { ...Object.fromEntries(new FormData(form)), fieldNames };
}

function printSettings() {
  const settings = settingsOfForm();
  const type = selectedBulkType();
  if (settings.mode !== 'bulk' || !type) return settings;
  const template = labelTemplates.get(type.template);
  return {
    ...settings, ...bulkStock(type), ...labelDefaults, ...template?.fields,
    mode: 'bulk', field: 'serial', bottom: '', barcodePrefix: type.prefix,
    repeat: byId('bulkCopies').value, startSlot: byId('bulkStart').value,
  };
}

function showRelevantFields() {
  const custom = form.elements.format.value === 'custom';
  byId('custom').hidden = !custom;
  for (const field of ['paperWidth', 'paperHeight']) {
    form.elements[field].disabled = !custom;
    form.elements[field].required = custom;
  }
  const type = selectedBulkType();
  const bulk = form.elements.mode.value === 'bulk' && !!type;
  if (!bulk) regularMode = form.elements.mode.value;
  byId('bulkExit').hidden = !bulk;
  const bulkPrintType = byId('bulkPrintType');
  bulkPrintType.hidden = !bulk;
  bulkPrintType.textContent = bulk ? 'From print queue · ' + type.name : '';
  byId('bulkCopies').disabled = byId('bulkStart').disabled = !bulk;
  byId('bulkStart').max = type ? bulkStock(type).limit : 1;
  byId('regularCopies').hidden = byId('regularStart').hidden = byId('slotHint').hidden = bulk;
  form.elements.repeat.disabled = form.elements.startSlot.disabled = bulk;
  const range = form.elements.mode.value === 'range';
  const manual = form.elements.mode.value === 'manual';
  byId('serialRange').hidden = !range;
  for (const field of ['from', 'to']) form.elements[field].disabled = !range;
  byId('manualFields').hidden = !manual;
  if (manual) byId('printOptions').open = true;
  form.elements.manualBarcode.disabled = !manual;
  const field = form.elements.field;
  const bottom = form.elements.bottom;
  const separateBottom = manual && bottom.value && bottom.value !== field.value;
  byId('manualBottomField').hidden = !separateBottom;
  form.elements.manualBottom.disabled = !separateBottom;
  byId('manualBarcodeLabel').textContent = field.selectedOptions[0]?.textContent || 'Barcode value';
  byId('manualBottomLabel').textContent = bottom.selectedOptions[0]?.textContent || 'Bottom value';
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
      cachedRecords = parseRecords(source, publishedFields);
      const count = cachedRecords?.size;
      const summary = count ? count + (count === 1 ? ' record loaded' : ' records loaded') : '';
      const origin = uploadedFile?.source === source ? uploadedFile.name : source === sampleSource ? 'Sample CSV' : '';
      message('csvStatus', summary ? [origin, summary].filter(Boolean).join(' · ') : '');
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
    group.append(svgNode('text', { x: line.x, y: line.y, 'font-size': (line.font ?? font) * 25.4 / 72,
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
    detail.replaceChildren(svgNode('rect', { class: 'paper', width: layout.width, height: layout.height }));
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
  animatePreview();
}

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

function animatePreview() {
  if (reduceMotion.matches) return;
  const graphic = byId('showSheet').checked ? byId('sheet') : byId('labelPreview');
  graphic.getAnimations().forEach(animation => animation.cancel());
  graphic.animate(
    [{ opacity: 0.55, transform: 'translateY(5px) scale(.985)' }, { opacity: 1, transform: 'none' }],
    { duration: 210, easing: 'cubic-bezier(.2,.7,.25,1)' },
  );
}

byId('previewSwitch').addEventListener('change', animatePreview);

async function updatePreview(revision) {
  const settings = printSettings();
  byId('symbologyHint').textContent = symbols[settings.symbology]?.hint ?? '';
  if (!symbolReady(settings.symbology)) {
    message('printStatus', 'Loading barcode format…');
    try {
      await loadSymbologies();
    } catch (error) {
      if (revision === previewRevision) message('printStatus', error.message, true);
    }
    if (revision !== previewRevision) return;
  }
  byId('paperTag').textContent = settings.format === 'custom'
    ? settings.paperWidth + ' × ' + settings.paperHeight + ' mm' : settings.format;
  let layout;
  let job;
  try {
    layout = layoutOf(settings);
    job = buildPreviewJob(settings, layout);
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
  byId('sheetCapacity').textContent = layout ? layout.limit + (layout.limit === 1 ? ' slot per page' : ' slots per page') : '';
  byId('previewSwitch').hidden = !job;
  byId('exportSvg').disabled = !job?.labels?.length;
  previewState = { layout, job };
  updateZplAvailability();
  renderPage();
}

function updateZplAvailability() {
  const button = byId('exportZpl');
  const hint = byId('zplHint');
  const { layout, job } = previewState ?? {};
  button.disabled = true;
  if (layout?.limit !== 1) {
    hint.textContent = 'Select a paper or roll preset with one label per page to enable ZPL.';
    return;
  }
  if (!job?.labels.length) {
    hint.textContent = 'Add a valid label before exporting ZPL.';
    return;
  }
  try {
    const plan = planZpl(layout, job, Number(byId('printerDpi').value));
    hint.textContent = zplBatchHint(plan);
    button.disabled = plan.groups > plan.maxGroups;
  } catch (error) {
    hint.textContent = error.message;
  }
}

function refresh() {
  showRelevantFields();
  previewPage = 0;
  previewState = null;
  byId('pdfActions').hidden = true;
  byId('exportSvg').disabled = byId('exportZpl').disabled = true;
  message('exportStatus', '');
  cancelAnimationFrame(frame);
  const revision = ++previewRevision;
  frame = requestAnimationFrame(() => updatePreview(revision));
}

const steps = Array.from(document.querySelectorAll('.workflow a'));
function markStep() {
  const active = steps.find(link => link.hash === location.hash) ?? steps[0];
  for (const link of steps) {
    if (link === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

window.addEventListener('hashchange', markStep);
markStep();

byId('prevPage').addEventListener('click', () => changePage(-1));
byId('nextPage').addEventListener('click', () => changePage(1));

function stockSettings(preset) {
  if (preset === 'a4') return sheetDefaults;
  if (preset === 'avery-l7160') return averyL7160;
  const stock = publishedStocks.get(preset);
  const [width, height] = stock ? [stock.width, stock.height] : preset.split('x').map(Number);
  return {
    ...sheetDefaults, name: stock?.name ?? 'Roll – ' + width + ' × ' + height + ' mm', description: 'One label per page',
    format: 'custom', limit: 1, paperWidth: width, paperHeight: height, width, height,
    left: 0, right: 0, top: 0, gapX: 0, gapY: 0, font: 7
  };
}

function applyStock(preset) {
  setFields(stockSettings(preset));
  setFields({ startSlot: 1 });
  loadTemplates();
  message('templateStatus', '');
}

byId('stockPreset').addEventListener('change', event => {
  const select = event.target;
  if (!select.value) return;
  applyStock(select.value);
  select.value = '';
  refresh();
});

function selectedBulkType() {
  return bulkTypes[byId('bulkType').value];
}

function bulkStock(type) {
  return stockSettings(type.stock || labelTemplates.get(type.template)?.stock || 'a4');
}

function selectedQueue() {
  return bulkQueues[byId('bulkType').value];
}

function jobRecords(settings) {
  if (settings.mode === 'manual') return null;
  if (settings.mode !== 'bulk') return recordsFor(settings.records);
  const records = new Map([...(selectedQueue() ?? [])].filter(([, selected]) => selected)
    .map(([serial], index) => [index, { serial }]));
  if (!records.size) throw Error('Select at least one ID in the print queue.');
  return records;
}

function configureBulk(options = defaultBulk) {
  bulkTypes = options.enabled ? options.types.filter(type => type.enabled) : [];
  bulkQueues = bulkTypes.map(() => new Map());
  const select = byId('bulkType');
  select.replaceChildren(...bulkTypes.map((type, index) => new Option(type.name, index)));
  byId('openBulk').hidden = byId('bulkPanel').hidden = byId('bulkMode').disabled = byId('bulkMode').hidden = !bulkTypes.length;
  resetBulkInput();
}

function resetBulkInput() {
  discardBulkReview();
  bulkPage = 0;
  byId('bulkStart').value = 1;
  byId('bulkSearch').value = byId('bulkText').value = byId('bulkFrom').value = byId('bulkTo').value = '';
  const type = selectedBulkType();
  byId('bulkUpload').hidden = !type?.upload;
  byId('bulkPaste').hidden = !type?.paste;
  byId('bulkRangeArea').hidden = !type?.range;
  const rule = type?.format === 'digits' ? 'Digits only'
    : type?.format === 'alphanumeric' ? 'Letters, digits, hyphens and underscores' : 'Printable ASCII';
  byId('bulkHelp').textContent = 'One ID per line. Leading zeros are preserved. ' + rule +
    (type?.length ? ' · Exactly ' + type.length + ' characters.' : '.');
  renderQueue();
}

function updateBulkCount(queue) {
  const selected = [...queue.values()].filter(Boolean).length;
  byId('bulkCount').textContent = selected + ' of ' + queue.size + ' IDs selected · ' + bulkStock(selectedBulkType()).name;
}

function matchingIds(queue) {
  const term = byId('bulkSearch').value.trim().toLowerCase();
  return [...queue.keys()].filter(id => id.toLowerCase().includes(term));
}

function renderQueue() {
  const queue = selectedQueue();
  const size = queue?.size ?? 0;
  byId('bulkQueue').hidden = size === 0;
  const list = byId('bulkRows');
  list.replaceChildren();
  if (!size) return;
  const ids = matchingIds(queue);
  const searching = Boolean(byId('bulkSearch').value.trim());
  const status = byId('bulkSearchStatus');
  status.hidden = !searching;
  status.textContent = searching ? ids.length + ' found. Printing uses all selected IDs, including those outside this search.' : '';
  byId('bulkSelectAll').textContent = searching ? 'Select matches' : 'Select all IDs';
  byId('bulkDeselectAll').textContent = searching ? 'Deselect matches' : 'Clear selection';
  byId('bulkSelectAll').disabled = byId('bulkDeselectAll').disabled = ids.length === 0;
  updateBulkCount(queue);
  const pages = Math.max(1, Math.ceil(ids.length / idsPerQueuePage));
  bulkPage = Math.min(bulkPage, pages - 1);
  byId('bulkPages').hidden = pages < 2;
  byId('bulkPrev').disabled = bulkPage === 0;
  byId('bulkNext').disabled = bulkPage === pages - 1;
  byId('bulkPageNumber').textContent = 'Page ' + (bulkPage + 1) + ' of ' + pages;
  for (const id of ids.slice(bulkPage * idsPerQueuePage, (bulkPage + 1) * idsPerQueuePage)) {
    const row = document.createElement('li');
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = queue.get(id);
    checkbox.addEventListener('change', () => {
      queue.set(id, checkbox.checked);
      updateBulkCount(queue);
      refresh();
    });
    label.append(checkbox, id);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', 'Remove ' + id);
    remove.addEventListener('click', () => {
      queue.delete(id);
      renderQueue();
      (list.querySelector('button') ?? byId(queue.size ? 'bulkSearch' : 'bulkType')).focus();
      refresh();
    });
    row.append(label, remove);
    list.append(row);
  }
}

function discardBulkReview() {
  bulkRequest++;
  bulkPending = null;
  byId('bulkReview').hidden = true;
  byId('bulkReviewRows').replaceChildren();
  byId('bulkReviewSource').textContent = '';
  message('bulkStatus', '');
}

function showBulkReview(ids, source) {
  const limit = 5;
  byId('bulkReviewRows').replaceChildren(...ids.slice(0, limit).map(id => {
    const row = document.createElement('li');
    row.textContent = id;
    return row;
  }));
  const more = byId('bulkReviewMore');
  more.hidden = ids.length <= limit;
  more.textContent = ids.length > limit ? 'Plus ' + (ids.length - limit) + ' more IDs.' : '';
  const origin = byId('bulkReviewSource');
  origin.hidden = !source;
  origin.textContent = source;
  byId('bulkReview').hidden = !ids.length;
}

async function reviewBulk(readSource, sourceName = '') {
  const type = selectedBulkType();
  if (!type) return;
  discardBulkReview();
  const request = bulkRequest;
  try {
    const source = await readSource();
    if (request !== bulkRequest) return;
    if (source.length > 500_000) throw Error('Choose a text file smaller than 500 KB.');
    const result = readBulkIds(source, type, selectedQueue());
    const notices = [result.ids.length + ' ready to add'];
    if (result.duplicates) notices.push(result.duplicates + (result.duplicates === 1 ? ' duplicate skipped' : ' duplicates skipped'));
    if (result.invalidCount) notices.push(result.invalidCount + ' invalid (' + (result.invalidCount === 1 ? 'line ' : 'lines ') + result.invalid.join(', ') +
      (result.invalidCount > result.invalid.length ? ', …' : '') + ')');
    if (!result.ids.length && !result.duplicates && !result.invalidCount) throw Error('Enter at least one ID.');
    bulkPending = result.ids;
    message('bulkStatus', notices.join(' · '), !result.ids.length);
    showBulkReview(result.ids, sourceName);
  } catch (error) {
    if (request === bulkRequest) message('bulkStatus', error.message, true);
  }
}

byId('bulkType').addEventListener('change', () => { resetBulkInput(); refresh(); });
byId('bulkFile').addEventListener('change', event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (file) void reviewBulk(() => {
    if (!/\.txt$/i.test(file.name)) throw Error('Choose a .txt file with one ID per line.');
    if (file.size > 500_000) throw Error('Choose a text file smaller than 500 KB.');
    return file.text();
  }, file.name);
});
byId('bulkCheckPaste').addEventListener('click', () => void reviewBulk(() => byId('bulkText').value));
byId('bulkCheckRange').addEventListener('click', () => void reviewBulk(() =>
  bulkRange(byId('bulkFrom').value.trim(), byId('bulkTo').value.trim())));
for (const id of ['bulkText', 'bulkFrom', 'bulkTo']) {
  byId(id).addEventListener('input', discardBulkReview);
}
function useBulkQueue() {
  setFields({ mode: 'bulk' });
  refresh();
}

byId('bulkDiscard').addEventListener('click', () => {
  discardBulkReview();
  byId('bulkType').focus();
});
byId('openBulk').addEventListener('click', () => {
  byId('bulkPanel').open = true;
  byId('bulkType').focus();
});
byId('bulkPanel').addEventListener('toggle', () => {
  byId('openBulk').setAttribute('aria-expanded', String(byId('bulkPanel').open));
});
byId('bulkSearch').addEventListener('input', () => {
  bulkPage = 0;
  renderQueue();
});
for (const id of ['bulkSearch', 'bulkFrom', 'bulkTo']) {
  byId(id).addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    if (id !== 'bulkSearch') byId('bulkCheckRange').click();
  });
}
for (const id of ['bulkCopies', 'bulkStart']) {
  byId(id).addEventListener('input', refresh);
}

byId('bulkAdd').addEventListener('click', () => {
  if (!bulkPending?.length) return;
  const queue = selectedQueue();
  for (const id of bulkPending) queue.set(id, true);
  const count = bulkPending.length;
  discardBulkReview();
  message('bulkStatus', count + (count === 1 ? ' ID added.' : ' IDs added.'));
  byId('bulkSearch').value = '';
  renderQueue();
  useBulkQueue();
  byId('bulkPreview').focus();
});
byId('bulkPreview').addEventListener('click', () => {
  useBulkQueue();
  location.hash = 'preview';
  byId('preview').scrollIntoView({ block: 'start' });
  byId('preview').focus({ preventScroll: true });
});
byId('bulkExit').addEventListener('click', () => {
  setFields({ mode: regularMode });
  refresh();
  byId('bulkPreview').focus();
});
byId('bulkClear').addEventListener('click', () => {
  if (!confirm('Clear the queue for ' + selectedBulkType().name + '?')) return;
  selectedQueue().clear();
  resetBulkInput();
  refresh();
});
for (const [id, selected] of [['bulkSelectAll', true], ['bulkDeselectAll', false]]) {
  byId(id).addEventListener('click', () => {
    const queue = selectedQueue();
    for (const key of matchingIds(queue)) queue.set(key, selected);
    renderQueue();
    refresh();
  });
}
for (const [id, step] of [['bulkPrev', -1], ['bulkNext', 1]]) {
  byId(id).addEventListener('click', () => {
    bulkPage += step;
    renderQueue();
    if (byId(id).disabled) byId(step < 0 ? 'bulkNext' : 'bulkPrev').focus();
  });
}

function chooseLabelTemplate(id) {
  const template = labelTemplates.get(id);
  labelTemplateSelect.value = template ? id : '';
  byId('exampleActions').hidden = !template;
  for (const [key, button] of quickTemplates) button.setAttribute('aria-pressed', String(key === id));
  const note = template && !quickTemplates.has(id)
    ? [template.name, template.note].filter(Boolean).join(' · ')
    : template?.note;
  message('labelTemplateNote', note ?? '');
  const sample = byId('downloadSample');
  sample.href = '/barcode-designer/sample-labels.csv';
  sample.download = 'sample-labels.csv';
  byId('csvHelp').textContent = 'Upload one record per row. The preview updates when your file loads.';
  if (!template) return;

  importRequest++;
  applyStock(template.stock);
  const libraryPrint = template.fields.field === 'accession' && template.fields.bottom === 'call';
  if (libraryPrint) {
    byId('csvHelp').textContent = 'Use accession and callno columns. Keep accession numbers as text to preserve leading zeros.';
    sample.href = '/barcode-designer/library-sample.csv';
    sample.download = 'library-sample.csv';
  }
  setFields({ ...labelDefaults, ...template.fields, manualBarcode: '', manualBottom: '' });
  const url = new URL('/barcode-designer', location.origin);
  if (workspaceRequested) url.searchParams.set('workspace', '1');
  url.searchParams.set('template', id);
  byId('templateExampleLink').href = url.href;
  byId('templateExampleLink').textContent = template.sample ? 'Open shareable example' : 'Open shareable template';
  if (!template.sample) {
    const source = form.elements.records.value;
    if (!source.trim() || source === sampleSource) setFields({ mode: 'manual' });
    return;
  }
  sample.href = template.sampleFile ?? 'data:text/csv;charset=utf-8,' + encodeURIComponent(template.sample);
  sample.download = id + '-sample.csv';
  const source = form.elements.records.value;
  if (!source.trim() || source === sampleSource) importRecords(() => template.sample, true);
}

const quickTemplateDetails = {
  library: ['LB', 'Accession and call number'],
  retail: ['RT', 'SKU and price'],
  asset: ['AT', 'Asset ID and item name'],
  location: ['WH', 'Bin code and location'],
};

for (const [id, template] of labelTemplates) {
  labelTemplateSelect.add(new Option(template.name, id));
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'template-choice';
  button.setAttribute('aria-pressed', 'false');
  const mark = document.createElement('span');
  mark.className = 'template-mark';
  mark.setAttribute('aria-hidden', 'true');
  const [symbol, description] = quickTemplateDetails[id];
  mark.textContent = symbol;
  const copy = document.createElement('span');
  const name = document.createElement('strong');
  name.textContent = template.name;
  const detail = document.createElement('small');
  detail.textContent = description;
  detail.id = 'template-detail-' + id;
  button.setAttribute('aria-labelledby', 'template-name-' + id);
  button.setAttribute('aria-describedby', detail.id);
  name.id = 'template-name-' + id;
  copy.append(name, detail);
  button.append(mark, copy);
  button.addEventListener('click', () => {
    chooseLabelTemplate(id);
    refresh();
  });
  quickTemplates.set(id, button);
  byId('templateChoices').append(button);
}

labelTemplateSelect.addEventListener('change', event => {
  chooseLabelTemplate(event.target.value);
  refresh();
});

form.addEventListener('input', event => {
  if (!event.target.name) return;
  if (event.target === form.elements.records) {
    importRequest++;
    uploadedFile = null;
  }
  refresh();
});
form.addEventListener('change', event => {
  if (!event.target.name) return;
  if (event.target === form.elements.field) setFields({ manualBarcode: '', manualBottom: '' });
  if (event.target === form.elements.bottom) setFields({ manualBottom: '' });
  refresh();
});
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
  uploadedFile = null;
  sampleSource = null;
  setFields({ ...sheetDefaults, ...contentDefaults, name: '', description: '', from: '', to: '' });
  loadTemplates();
  message('templateStatus', '');
  chooseLabelTemplate('');
  byId('printOptions').open = false;
  byId('layoutSettings').open = false;
  byId('labelFormatting').open = false;
  refresh();
});

async function importRecords(readSource, example = false, fileName = '') {
  const request = ++importRequest;
  try {
    const source = await readSource();
    if (request !== importRequest) return;
    const records = parseRecords(source, publishedFields);
    if (!records) throw Error('The CSV is empty.');
    if (!labelTemplateSelect.value && form.elements.field.value === 'serial' &&
        !form.elements.bottom.value && [...records.values()].every(record => record.accession && record.call)) {
      setFields({ field: 'accession', bottom: 'call', barcodePrefix: 'Accn No', bottomPrefix: 'Call No' });
    }
    const keys = Array.from(records.keys()).sort((a, b) => a - b);
    setFields({
      records: source, mode: 'all',
      from: records.get(keys[0]).serial, to: records.get(keys[keys.length - 1]).serial
    });
    // Textareas normalize CSV line endings. Track the value used by the preview.
    const previewSource = form.elements.records.value;
    sampleSource = example ? previewSource : null;
    uploadedFile = fileName ? { name: fileName, source: previewSource } : null;
    cachedSource = undefined;
    refresh();
  } catch (error) {
    if (request === importRequest) {
      const kept = form.elements.records.value.trim() ? ' Your previous records are still loaded.' : '';
      message('csvStatus', error.message + kept, true);
    }
  }
}

function loadSampleRecords() {
  const template = labelTemplates.get(labelTemplateSelect.value);
  if (!template?.sample && template?.fields.field === 'accession' && template.fields.bottom === 'call') {
    importRecords(async () => {
      const response = await fetch('/barcode-designer/library-sample.csv');
      if (!response.ok) throw Error('Could not load the library example. Try again.');
      return response.text();
    }, true);
    return;
  }
  if (template?.sample) {
    importRecords(() => template.sample, true);
    return;
  }
  importRecords(async () => {
    const response = await fetch('/barcode-designer/sample-labels.csv');
    if (!response.ok) throw Error('Could not load the sample CSV. Try again.');
    return response.text();
  }, true);
}

byId('sample').addEventListener('click', loadSampleRecords);
byId('enterOne').addEventListener('click', () => {
  setFields({ mode: 'manual' });
  refresh();
  form.elements.manualBarcode.focus();
});

function uploadCsv(file) {
  if (!file) return;
  importRecords(() => {
    if (!/\.csv$/i.test(file.name)) throw Error('Choose a file with a .csv extension.');
    if (file.size > 2_000_000) throw Error('Use a CSV file smaller than 2 MB.');
    return file.text();
  }, false, file.name);
}

byId('file').addEventListener('change', event => {
  const input = event.target;
  const [file] = input.files;
  input.value = '';
  uploadCsv(file);
});

dropzone.addEventListener('dragover', event => {
  if (!event.dataTransfer.types.includes('Files')) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'copy';
  dropzone.classList.add('dragging');
});
dropzone.addEventListener('dragleave', event => {
  if (!(event.relatedTarget instanceof Node) || !dropzone.contains(event.relatedTarget)) dropzone.classList.remove('dragging');
});
dropzone.addEventListener('drop', event => {
  event.preventDefault();
  dropzone.classList.remove('dragging');
  const files = event.dataTransfer.files;
  if (files.length > 1) {
    message('csvStatus', 'Choose one print CSV at a time.', true);
    return;
  }
  uploadCsv(files[0]);
});

form.addEventListener('invalid', event => {
  for (let parent = event.target.parentElement; parent && parent !== form; parent = parent.parentElement) {
    if (parent.tagName === 'DETAILS') parent.open = true;
  }
}, true);

function buildPreviewJob(settings, layout, extra = {}) {
  return buildJob({ ...settings, ...extra, mode: settings.mode === 'bulk' ? 'all' : settings.mode },
    layout, jobRecords(settings));
}

function saveExport(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

symbolSelect.addEventListener('change', refresh);
byId('printerDpi').addEventListener('change', () => {
  message('exportStatus', '');
  updateZplAvailability();
});
byId('exportSvg').addEventListener('click', () => {
  try {
    const { layout, job } = previewState;
    const svg = svgNode('svg', {
      width: layout.width + 'mm', height: layout.height + 'mm',
      viewBox: '0 0 ' + layout.width + ' ' + layout.height,
    });
    svg.append(svgNode('rect', { width: layout.width, height: layout.height, fill: '#fff' }));
    drawLabel(svg, pageLabels(layout, job, previewPage).labels[0], 0, 0, layout.font);
    svg.querySelectorAll('path, text').forEach(el => el.setAttribute('fill', '#000'));
    saveExport(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }), 'barcode-label.svg');
    message('exportStatus', 'First label downloaded as SVG.');
  } catch (error) {
    message('exportStatus', error.message, true);
  }
});

byId('exportZpl').addEventListener('click', () => {
  try {
    const settings = printSettings();
    const layout = layoutOf(settings);
    const dpi = Number(byId('printerDpi').value);
    const job = buildPreviewJob(settings, layout, { printerDotsPerMm: dotsPerMillimetre(dpi) });
    saveExport(makeZpl(layout, job, dpi), 'barcode-' + dpi + 'dpi.zpl');
    message('exportStatus', 'ZPL downloaded. Send it as a raw file using your printer utility.');
  } catch (error) {
    message('exportStatus', error.message, true);
  }
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  try {
    const settings = printSettings();
    const revision = previewRevision;
    if (!symbolReady(settings.symbology)) await loadSymbologies();
    if (revision !== previewRevision) return;
    const layout = layoutOf(settings);
    const job = buildPreviewJob(settings, layout);
    if (currentPdf) URL.revokeObjectURL(currentPdf);
    currentPdf = URL.createObjectURL(makePdf(layout, job));
    byId('pdfLink').href = currentPdf;
    const download = byId('pdfDownload');
    download.href = currentPdf;
    const type = settings.mode === 'bulk' ? selectedBulkType()?.name : '';
    const slug = type?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    download.download = slug ? slug + '-labels.pdf' : 'barcode-labels.pdf';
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
const query = new URLSearchParams(location.search);
const requestedTemplate = query.get('template');
const workspaceRequested = query.get('workspace') === '1';
const oldCustomerLink = query.has('customer');
const customerEntry = workspaceRequested || oldCustomerLink;
if (customerEntry) {
  byId('introCopy').textContent = 'Access the templates and print settings assigned to your account.';
  showAccessPanel();
} else chooseLabelTemplate(requestedTemplate);
refresh();

function showAccessPanel(message) {
  byId('workspaceGate').hidden = false;
  byId('printingSteps').hidden = true;
  byId('workbench').hidden = true;
  if (message) {
    byId('accessMessage').textContent = message;
    byId('accessLinks').hidden = false;
  }
}

async function loadPublishedCatalog() {
  try {
    if (oldCustomerLink && !workspaceRequested) {
      showAccessPanel('Sign in to open your assigned templates and saved options.');
      return;
    }
    const response = await fetch(workspaceRequested ? '/api/barcode-workspace' : '/api/barcode-catalog', {
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      if (workspaceRequested) {
        const needsSignIn = response.status === 401 || response.status === 403;
        showAccessPanel(needsSignIn
          ? 'Sign in to open your assigned templates and saved options.'
          : 'We couldn’t load your assigned templates. Reopen your workspace to try again.');
      } else configureBulk();
      return;
    }
    const { catalog, customer } = await response.json();
    if (workspaceRequested && !customer) {
      showAccessPanel('Sign in to open your assigned templates and saved options.');
      return;
    }
    if (customer) {
      message('customerStatus', 'Customer setup · ' + customer.name);
      byId('workspaceGate').hidden = true;
      byId('printingSteps').hidden = false;
      byId('workbench').hidden = false;
      byId('introCopy').textContent = 'Use your assigned templates and export a print-ready PDF.';
    }
    publishedFields = catalog.fields;
    for (const { key, name } of publishedFields) {
      fieldNames.set(key, name);
      form.elements.field.add(new Option(name, key));
      form.elements.bottom.add(new Option(name, key));
    }
    for (const stock of catalog.stocks) {
      publishedStocks.set(stock.id, stock);
      byId('stockPreset').add(new Option(stock.name, stock.id));
    }
    for (const template of catalog.templates) {
      labelTemplates.set(template.id, template);
      labelTemplateSelect.add(new Option(template.name, template.id));
    }
    configureBulk(catalog.bulk);
    cachedSource = undefined;
    const preset = requestedTemplate || customer?.defaultTemplate;
    if (!labelTemplateSelect.value && labelTemplates.has(preset)) chooseLabelTemplate(preset);
    refresh();
  } catch {
    if (workspaceRequested) showAccessPanel('We couldn’t load your assigned templates. Reopen your workspace to try again.');
    else configureBulk();
  }
}

void loadPublishedCatalog();
