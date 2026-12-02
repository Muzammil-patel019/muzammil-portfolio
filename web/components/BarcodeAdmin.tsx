"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { browserClient } from "@/lib/supabase";
import { barcodeNames, bottomNames, emptyCatalog, stockNames, type BarcodeCatalog } from "@/lib/barcode-catalog";

type CatalogState = { catalog: BarcodeCatalog; revision: number };
type Collection = keyof BarcodeCatalog;

function Choice({ label, value, choices, onChange }: {
  label: string; value: string; choices: [string, string][]; onChange: (value: string) => void;
}) {
  return <label>{label}<select value={value} onChange={(event) => onChange(event.target.value)}>
    {choices.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
  </select></label>;
}

function Entry({ label, value, onChange, required = true }: {
  label: string; value: string; onChange: (value: string) => void; required?: boolean;
}) {
  return <label>{label}<input value={value} onChange={(event) => onChange(event.target.value)} required={required} /></label>;
}

function Group({ title, guidance, add, count, children }: {
  title: string; guidance: string; add: () => void; count: number; children: ReactNode;
}) {
  return <section className="panel space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2>{title}</h2>
      <button type="button" onClick={add} disabled={count >= 40}>Add</button>
    </div>
    <p className="text-sm text-stone-600">{guidance}</p>
    {children}
  </section>;
}

export function BarcodeAdmin() {
  const db = useMemo(browserClient, []);
  const [catalog, setCatalog] = useState<BarcodeCatalog>(emptyCatalog);
  const [revision, setRevision] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const [signedOut, setSignedOut] = useState(false);
  const [busy, setBusy] = useState(true);

  const endpoint = "/api/barcode-catalog";
  useEffect(() => {
    let live = true;
    async function load() {
      try {
        const session = (await db?.auth.getSession())?.data.session;
        if (!session) {
          if (live) setSignedOut(true);
          return;
        }
        const response = await fetch(endpoint + "?admin=1", {
          headers: { Authorization: "Bearer " + session.access_token }, cache: "no-store",
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Could not load the catalog.");
        if (live) {
          setCatalog(data.catalog);
          setRevision(data.revision);
        }
      } catch (error) {
        if (live) setStatus(error instanceof Error ? error.message : "Could not load the catalog.");
      } finally {
        if (live) setBusy(false);
      }
    }
    void load();
    return () => { live = false; };
  }, [db]);

  function replace<K extends Collection>(collection: K, index: number, value: BarcodeCatalog[K][number]) {
    setCatalog((current) => ({
      ...current,
      [collection]: current[collection].map((item, i) => i === index ? value : item),
    }));
  }

  function remove(collection: Collection, index: number) {
    setCatalog((current) => ({
      ...current,
      [collection]: current[collection].filter((_, i) => i !== index),
    }));
  }

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db || revision === null || busy) return;
    setBusy(true);
    setStatus("");
    try {
      const session = (await db.auth.getSession()).data.session;
      if (!session) throw new Error("Sign in again before publishing.");
      const response = await fetch(endpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ catalog, revision }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Publishing failed.");
      const saved: CatalogState = data;
      setCatalog(saved.catalog);
      setRevision(saved.revision);
      setStatus("Published. Visitors will see the new options when they reload the designer.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Publishing failed.");
    } finally {
      setBusy(false);
    }
  }

  const customFields = catalog.fields
    .filter(({ key, name }) => key && name)
    .map(({ key, name }): [string, string] => [key, name]);
  const barcodeChoices = [...Object.entries(barcodeNames), ...customFields];
  const bottomChoices: [string, string][] = [["", "None"], ...Object.entries(bottomNames), ...customFields];
  const stockChoices = [...Object.entries(stockNames), ...catalog.stocks
    .filter(({ id, name }) => id && name)
    .map(({ id, name }): [string, string] => [id, name])];

  return <main className="studio mx-auto max-w-4xl space-y-4 p-5">
    <a href="/barcode-designer" className="underline">Open Barcode Designer</a>
    <header>
      <h1>Barcode Designer Admin</h1>
      <p>Manage the fields, roll presets, and templates available to everyone using the designer.</p>
    </header>
    {signedOut && <a className="inline-block underline" href="/login?next=barcode">Sign in as the site owner</a>}
    {status && <p className="notice" role="status">{status}</p>}
    {busy && revision === null && <p role="status">Loading catalog…</p>}
    {revision !== null && <form onSubmit={publish} className="space-y-4">
      <fieldset disabled={busy} className="space-y-4">
        <Group title="CSV fields" count={catalog.fields.length} guidance="Add a dropdown label and a CSV column key. Both barcode and bottom-field menus use these fields."
          add={() => setCatalog((current) => ({ ...current, fields: [...current.fields, { key: "", name: "" }] }))}>
          {catalog.fields.map((field, i) => <div key={i} className="grid items-end gap-3 border-t pt-3 sm:grid-cols-[1fr_1fr_auto]">
            <Entry label="Dropdown label" value={field.name} onChange={(name) => replace("fields", i, { ...field, name })} />
            <Entry label="CSV column key" value={field.key} onChange={(key) => replace("fields", i, { ...field, key })} />
            <button type="button" onClick={() => remove("fields", i)}>Remove field</button>
          </div>)}
        </Group>

        <Group title="Roll presets" count={catalog.stocks.length} guidance="Each roll preset prints one label per PDF page. Enter the sticker dimensions in millimetres."
          add={() => setCatalog((current) => ({ ...current, stocks: [...current.stocks, { id: "", name: "", width: 50, height: 25 }] }))}>
          {catalog.stocks.map((stock, i) => <div key={i} className="grid gap-3 border-t pt-3 sm:grid-cols-2">
            <Entry label="Preset name" value={stock.name} onChange={(name) => replace("stocks", i, { ...stock, name })} />
            <Entry label="Preset ID" value={stock.id} onChange={(id) => replace("stocks", i, { ...stock, id })} />
            {(["width", "height"] as const).map((size) => <label key={size}>{size === "width" ? "Width (mm)" : "Height (mm)"}
              <input type="number" min="20" max="1000" step="any" required value={stock[size] || ""}
                onChange={(event) => replace("stocks", i, { ...stock, [size]: Number(event.target.value) })} />
            </label>)}
            <button type="button" onClick={() => remove("stocks", i)}>Remove roll preset</button>
          </div>)}
        </Group>

        <Group title="Label templates" count={catalog.templates.length}
          guidance="Templates set the layout and field mappings. Visitors enter their own records when they print."
          add={() => setCatalog((current) => ({ ...current, templates: [...current.templates, {
            id: "", name: "", note: "", stock: "50x25",
            fields: { heading: "", subtitle: "", field: "serial", barcodePrefix: "", bottom: "", bottomPrefix: "", alignment: "center" },
          }] }))}>
          {catalog.templates.map((template, i) => {
            const update = (patch: Partial<typeof template>) => replace("templates", i, { ...template, ...patch });
            const setField = <K extends keyof typeof template.fields>(key: K, value: typeof template.fields[K]) =>
              update({ fields: { ...template.fields, [key]: value } });
            return <div key={i} className="grid gap-3 border-t pt-3 sm:grid-cols-2">
              <Entry label="Template name" value={template.name} onChange={(name) => update({ name })} />
              <Entry label="Shareable template ID" value={template.id} onChange={(id) => update({ id })} />
              <Entry label="Description" value={template.note} onChange={(note) => update({ note })} required={false} />
              <Choice label="Paper or roll preset" choices={stockChoices} value={template.stock} onChange={(stock) => update({ stock })} />
              <Entry label="Top name" value={template.fields.heading} onChange={(value) => setField("heading", value)} required={false} />
              <Entry label="Second line" value={template.fields.subtitle} onChange={(value) => setField("subtitle", value)} required={false} />
              <Choice label="Barcode field" choices={barcodeChoices} value={template.fields.field} onChange={(value) => setField("field", value)} />
              <Choice label="Optional bottom field" choices={bottomChoices} value={template.fields.bottom} onChange={(value) => setField("bottom", value)} />
              <Entry label="Barcode text prefix" value={template.fields.barcodePrefix} onChange={(value) => setField("barcodePrefix", value)} required={false} />
              <Entry label="Bottom field prefix" value={template.fields.bottomPrefix} onChange={(value) => setField("bottomPrefix", value)} required={false} />
              <Choice label="Alignment" choices={[["center", "Center"], ["left", "Left"]]} value={template.fields.alignment}
                onChange={(value) => setField("alignment", value === "left" ? "left" : "center")} />
              <button type="button" onClick={() => remove("templates", i)}>Remove template</button>
            </div>;
          })}
        </Group>
        <button type="submit" className="btn primary">{busy ? "Publishing…" : "Publish catalog"}</button>
      </fieldset>
    </form>}
  </main>;
}
