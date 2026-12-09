(() => {
  "use strict";

  const tools = [
    { id: "barcode", icon: "▥", group: "Labels", name: "Barcode Designer", detail: "Design labels and print batches with your existing Barcode Designer.", href: "https://muzammilpatel.com/barcode-designer" },
    { id: "csv", icon: "CSV", group: "Data", name: "CSV Inspector", detail: "Check headers and row widths, then export JSON without changing IDs.", example: "accession,callno\n000044,624 BHA\n000048,005.1 DEV", action: "Inspect CSV" },
    { id: "json", icon: "{ }", group: "Data", name: "JSON Formatter", detail: "Validate, format, or minify JSON without rounding long IDs.", example: '{"status":"pass","accession":"000044","labels":2}', action: "Format JSON" },
    { id: "image", icon: "▧", group: "Images", name: "Image Converter", detail: "Convert PNG, JPEG or WebP on your device. Set the quality before saving.", action: "Convert image" },
    { id: "text", icon: "Aa", group: "Text", name: "Text Counter", detail: "Count words, lines and characters in notes or pasted text.", example: "A small test with useful results.", action: "Count text" },
  ];

  const $ = (selector) => document.querySelector(selector);
  const search = $("#search");
  const cards = $("#cards");
  const workspace = $("#workspace");
  const source = $("#source");
  const preview = $("#preview");
  const output = $("#result");
  const save = $("#save");
  const copy = $("#copy");
  const run = $("#run");
  const format = $("#image-format");
  const fileInput = $("#file-input");
  const quality = $("#quality");
  const maxBytes = 10 * 1024 * 1024;
  const state = { filter: "All", tool: null, image: null, previewUrl: null, result: null, selection: 0, revision: 0 };
  let saved = new Set();
  try {
    const ids = JSON.parse(localStorage.getItem("mp.toolbox.saved") || "[]");
    if (Array.isArray(ids)) saved = new Set(ids.filter((id) => tools.some((tool) => tool.id === id)));
  } catch { /* Browsers may block storage; current-session favorites still work. */ }

  function report(where, message, error = false) {
    const node = $(where);
    node.textContent = message;
    node.classList.toggle("error", error);
  }

  function element(tag, className, label) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (label) node.textContent = label;
    return node;
  }

  function renderCards() {
    const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    cards.replaceChildren();
    const visible = tools.filter((tool) =>
      (state.filter === "All" || state.filter === tool.group || (state.filter === "Saved" && saved.has(tool.id))) &&
      words.every((word) => [tool.name, tool.group, tool.detail].join(" ").toLowerCase().includes(word))
    );
    for (const tool of visible) {
      const card = element("article", "card");
      const icon = element("span", "card-icon", tool.icon);
      icon.setAttribute("aria-hidden", "true");
      const star = element("button", "star", saved.has(tool.id) ? "★" : "☆");
      star.type = "button";
      star.dataset.star = tool.id;
      star.setAttribute("aria-label", "Save " + tool.name);
      star.setAttribute("aria-pressed", String(saved.has(tool.id)));
      star.addEventListener("click", () => {
        if (saved.has(tool.id)) saved.delete(tool.id); else saved.add(tool.id);
        try { localStorage.setItem("mp.toolbox.saved", JSON.stringify([...saved])); } catch {}
        renderCards();
        (cards.querySelector('[data-star="' + tool.id + '"]') || $("#filters [aria-pressed=true]")).focus();
      });
      const open = element(tool.href ? "a" : "button", "open", "Open " + tool.name + " →");
      if (tool.href) open.href = tool.href;
      else {
        open.type = "button";
        open.dataset.open = tool.id;
        open.addEventListener("click", () => {
          state.selection++;
          openTool(tool, tool.example || "");
        });
      }
      card.append(icon, star, element("h3", "", tool.name), element("p", "", tool.detail), open);
      cards.append(card);
    }
    if (!visible.length) cards.append(element("p", "empty", "No tools found. Try another search or category."));
  }

  function clearResult() {
    state.revision++;
    state.result = null;
    output.textContent = "";
    output.hidden = save.hidden = copy.hidden = true;
    report("#result-status", "");
  }

  function resetImage() {
    if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
    state.previewUrl = state.image = null;
    preview.removeAttribute("src");
    preview.hidden = true;
  }

  function openTool(tool, value, imageFile) {
    clearResult();
    resetImage();
    state.tool = tool;
    source.value = value;
    workspace.hidden = false;
    $("#tool-title").textContent = tool.name;
    $("#tool-description").textContent = tool.detail;
    $("#text-work").hidden = tool.id === "image";
    $("#image-work").hidden = tool.id !== "image";
    $("#compact").hidden = tool.id !== "json";
    run.textContent = tool.action;
    run.disabled = false;
    if (imageFile) {
      state.image = imageFile;
      state.previewUrl = URL.createObjectURL(imageFile);
      preview.src = state.previewUrl;
      preview.hidden = false;
    } else if (tool.id === "image") {
      report("#result-status", "Choose or drop an image using the box above.");
    }
    $("#tool-title").focus();
    workspace.scrollIntoView({ block: "start" });
  }

  function kind(file) {
    const name = file.name.toLowerCase();
    if (name.endsWith(".csv") || file.type === "text/csv") return "csv";
    if (name.endsWith(".json") || file.type === "application/json") return "json";
    if (/\.(png|jpe?g|webp)$/.test(name) || /^image\/(png|jpeg|webp)$/.test(file.type)) return "image";
    if (/\.(txt|md|log)$/.test(name) || file.type === "text/plain") return "text";
    throw new Error("That file type is not supported here. Choose CSV, JSON, PNG, JPEG, WebP or plain text.");
  }

  async function routeFiles(files) {
    const selection = ++state.selection;
    try {
      if (files.length !== 1) throw new Error("Choose or drop one file at a time.");
      const [file] = files;
      if (file.size > maxBytes) throw new Error("That file is larger than 10 MB.");
      const id = kind(file);
      const value = id === "image" ? "" : await file.text();
      if (selection !== state.selection) return;
      openTool(tools.find((tool) => tool.id === id), value, id === "image" ? file : null);
      report("#status", "Opened " + file.name + " locally.");
    } catch (error) {
      if (selection === state.selection) report("#status", error.message, true);
    }
  }

  function parseCsv(raw) {
    const input = raw.replace(/^\uFEFF/, "");
    if (!input.trim()) throw new Error("Enter a CSV header and at least one data row.");
    const rows = [];
    let row = [], cell = "", phase = "plain";
    function finishCell() { row.push(cell); cell = ""; phase = "plain"; }
    function finishRow() {
      finishCell();
      if (row.length !== 1 || row[0] !== "") rows.push(row);
      row = [];
    }
    for (let i = 0; i < input.length; i++) {
      const char = input[i];
      if (phase === "quoted") {
        if (char !== '"') cell += char;
        else if (input[i + 1] === '"') { cell += '"'; i++; }
        else phase = "closed";
      } else if (char === ",") finishCell();
      else if (char === "\n" || char === "\r") {
        if (char === "\r" && input[i + 1] === "\n") i++;
        finishRow();
      } else if (char === '"' && cell === "" && phase === "plain") phase = "quoted";
      else if (phase === "closed" || char === '"') throw new Error("Unexpected quote or character in CSV record " + (rows.length + 1) + ".");
      else cell += char;
    }
    if (phase === "quoted") throw new Error("A quoted CSV field is missing its closing quote.");
    finishRow();
    const [header, ...data] = rows;
    if (!header || !data.length) throw new Error("Enter a CSV header and at least one data row.");
    const fields = header.map((name) => name.trim());
    if (fields.some((name) => !name)) throw new Error("The header contains an empty column name.");
    if (new Set(fields).size !== fields.length) throw new Error("The header contains duplicate column names.");
    const invalid = data.findIndex((entry) => entry.length !== fields.length);
    if (invalid >= 0) throw new Error("Data row " + (invalid + 1) + " has " + data[invalid].length + " fields; expected " + fields.length + ".");
    return { fields, data };
  }

  function formatJson(raw, compact) {
    const input = raw.replace(/^\uFEFF/, "");
    try { JSON.parse(input); } catch { throw new Error("That isn’t valid JSON. Check the commas, brackets and double quotes."); }
    // Tokenize validated input instead of serializing the parsed object: preserve large numbers, escapes and key order.
    const tokens = input.match(/"(?:\\[^]|[^"\\])*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}\[\],:]/g) || [];
    if (compact) return tokens.join("");
    const parts = [];
    let depth = 0, previous = "", whitespace = 0;
    for (const token of tokens) {
      const close = token === "}" || token === "]";
      const matchOpen = (token === "}" && previous === "{") || (token === "]" && previous === "[");
      if (close) depth--;
      if ((close && !matchOpen) || (!close && ["{", "[", ","].includes(previous))) {
        whitespace += 1 + depth * 2;
        if (whitespace > 10_000_000) throw new Error("Formatted output is too large. Try Minify.");
        parts.push("\n", "  ".repeat(depth));
      } else if (previous === ":") parts.push(" ");
      parts.push(token);
      if (token === "{" || token === "[") depth++;
      if (depth > 150) throw new Error("This JSON is too deeply nested to format. Try Minify.");
      previous = token;
    }
    return parts.join("");
  }

  async function imageResult(file, target, q) {
    if (!file) throw new Error("Choose or drop an image before converting.");
    const bitmap = await createImageBitmap(file).catch(() => { throw new Error("This file couldn’t be decoded as an image."); });
    try {
      if (bitmap.width * bitmap.height > 24_000_000 || Math.max(bitmap.width, bitmap.height) > 8192) {
        throw new Error("Choose an image up to 24 megapixels and 8,192 pixels on each side.");
      }
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Image conversion is unavailable in this browser.");
      if (target === "image/jpeg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
      context.drawImage(bitmap, 0, 0);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, target, q));
      if (!blob || blob.type !== target) throw new Error("This browser cannot export that format. Try PNG.");
      const ext = target === "image/jpeg" ? "jpg" : target.split("/")[1];
      return {
        blob, filename: file.name.replace(/\.[^.]+$/, "") + "-converted." + ext,
        summary: bitmap.width + " × " + bitmap.height + " px · " + Math.ceil(file.size / 1024) + " KB → " + Math.ceil(blob.size / 1024) + " KB." + (target === "image/jpeg" ? " Transparent areas turn white in JPEG." : ""),
      };
    } finally { bitmap.close(); }
  }

  async function process(compact = false) {
    if (!state.tool) return;
    clearResult();
    const revision = state.revision;
    const id = state.tool.id;
    run.disabled = true;
    try {
      const value = source.value;
      if (id !== "image" && new Blob([value]).size > maxBytes) throw new Error("Input exceeds the 10 MB limit.");
      let result;
      if (id === "csv") {
        const { fields, data } = parseCsv(value);
        let outputSize = 0;
        const records = data.map((cells) => {
          const record = JSON.stringify(Object.fromEntries(fields.map((field, i) => [field, cells[i]])));
          outputSize += record.length + 4;
          if (outputSize > 20_000_000) throw new Error("JSON output is too large. Try a smaller CSV.");
          return record;
        });
        result = { text: "[\n  " + records.join(",\n  ") + "\n]", filename: "csv-records.json", summary: data.length + " data rows · " + fields.length + " columns. Values kept as text." };
      } else if (id === "json") {
        result = { text: formatJson(value, compact), filename: compact ? "minified.json" : "formatted.json", summary: "Valid JSON." };
      } else if (id === "image") {
        result = await imageResult(state.image, format.value, Number(quality.value) / 100);
      } else {
        let words = 0;
        for (const _ of value.matchAll(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:[’'-][\p{L}\p{N}][\p{L}\p{N}\p{M}]*)*/gu)) words++;
        const lines = value ? value.split(/\r\n|[\n\r]/).length : 0;
        result = { text: "Words: " + words + "\nLines: " + lines + "\nCharacters (including spaces): " + [...value].length, filename: "text-count.txt", summary: "Text counted." };
      }
      if (revision !== state.revision) return;
      state.result = result;
      const cap = 16000;
      if (result.text !== undefined) {
        output.textContent = result.text.slice(0, cap) + (result.text.length > cap ? "\n\n[Preview shortened. Copy or download to get the full result.]" : "");
        output.hidden = copy.hidden = false;
      }
      save.hidden = false;
      report("#result-status", result.summary);
    } catch (error) {
      if (revision === state.revision) report("#result-status", error.message || "Could not process this input.", true);
    } finally {
      if (revision === state.revision) run.disabled = false;
    }
  }

  $("#filters").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-filter]");
    if (!button) return;
    state.filter = button.dataset.filter;
    for (const option of $("#filters").querySelectorAll("button")) option.setAttribute("aria-pressed", String(option === button));
    renderCards();
  });
  search.addEventListener("input", renderCards);
  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey && !event.target.closest("input,textarea,select,[contenteditable]")) {
      event.preventDefault();
      search.focus();
    }
  });
  fileInput.addEventListener("change", () => {
    const files = [...fileInput.files];
    fileInput.value = "";
    if (files.length) routeFiles(files);
  });
  const drop = $("#drop");
  drop.addEventListener("dragover", (event) => { event.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", (event) => { if (!drop.contains(event.relatedTarget)) drop.classList.remove("over"); });
  drop.addEventListener("drop", (event) => {
    event.preventDefault();
    drop.classList.remove("over");
    routeFiles([...event.dataTransfer.files]);
  });
  $("#clear").addEventListener("click", () => {
    const id = state.tool?.id;
    state.selection++;
    state.tool = null;
    clearResult();
    resetImage();
    source.value = "";
    workspace.hidden = true;
    report("#status", "");
    (cards.querySelector('[data-open="' + id + '"]') || search).focus();
  });
  source.addEventListener("input", clearResult);
  quality.addEventListener("input", () => {
    $("#quality-value").textContent = quality.value + "%";
    clearResult();
    run.disabled = false;
  });
  format.addEventListener("change", () => {
    $("#quality-row").hidden = format.value === "image/png";
    clearResult();
    run.disabled = false;
  });
  run.addEventListener("click", () => process());
  $("#compact").addEventListener("click", () => process(true));
  copy.addEventListener("click", async () => {
    if (state.result?.text === undefined) return;
    try {
      await navigator.clipboard.writeText(state.result.text);
      report("#result-status", "Copied.");
    } catch {
      report("#result-status", "Clipboard access was blocked. Use Download result instead.", true);
    }
  });
  save.addEventListener("click", () => {
    const result = state.result;
    if (!result) return;
    const type = result.filename.endsWith(".json") ? "application/json" : "text/plain;charset=utf-8";
    const url = URL.createObjectURL(result.blob || new Blob([result.text], { type }));
    const link = element("a");
    link.href = url;
    link.download = result.filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  renderCards();
})();
