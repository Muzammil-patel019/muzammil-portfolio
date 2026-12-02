"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { browserClient } from "@/lib/supabase";
import { barcodeNames, bottomNames, builtInTemplateNames, bulkSchema, emptyCatalog, emptySetup, MAX_BARCODE_CUSTOMERS, stockNames, type BarcodeCatalog, type BarcodeSetup, type BulkOptions, type BulkType, type CustomerSetup } from "@/lib/barcode-catalog";
import { BarcodeCustomerAccess, type Account } from "@/components/BarcodeCustomerAccess";
import { importSetupCsv, setupCsv } from "@/lib/barcode-catalog-csv";
import { defaultBulk } from "@/public/barcode-designer/bulk.js";

const defaultBulkOptions = bulkSchema.parse(defaultBulk);

type CatalogState = { catalog: BarcodeCatalog; revision: number };
type Collection = "fields" | "stocks" | "templates";

function Choice({ label, value, choices, onChange }: {
  label: string; value: string; choices: [string, string][]; onChange: (value: string) => void;
}) {
  return <label>{label}<select value={value} onChange={(event) => onChange(event.target.value)}>
    {choices.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
  </select></label>;
}

function Entry({ label, value, onChange, required = true, readOnly = false }: {
  label: string; value: string; onChange: (value: string) => void; required?: boolean; readOnly?: boolean;
}) {
  return <label>{label}<input value={value} onChange={(event) => onChange(event.target.value)} required={required} readOnly={readOnly} /></label>;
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
  const [scope, setScope] = useState(-1);
  const [customerSearch, setCustomerSearch] = useState("");
  const [published, setPublished] = useState<BarcodeCatalog>(emptyCatalog);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [serverBlockedIds, setServerBlockedIds] = useState<string[]>([]);
  const profile = catalog.customers[scope];
  const setup: BarcodeSetup = profile?.setup ?? catalog;
  const bulk = setup.bulk ?? defaultBulkOptions;
  function updateBulk(edit: (options: BulkOptions) => BulkOptions) {
    updateSetup(current => ({ ...current, bulk: edit(current.bulk ?? defaultBulkOptions) }));
  }

  function updateBulkTypes(edit: (types: BulkType[]) => BulkType[]) {
    updateBulk(current => ({ ...current, types: edit(current.types) }));
  }

  const assigned = accounts.find(account => account.customer_id === profile?.id) ?? null;
  const isPublished = published.customers.some(customer => customer.id === profile?.id);
  const dirty = catalog !== published;
  const draftIds = new Set(catalog.customers.map(customer => customer.id));
  const missingIds = [...new Set([...accounts.map(account => account.customer_id), ...serverBlockedIds])]
    .filter(id => !draftIds.has(id));
  const restorable = published.customers.filter(customer => missingIds.includes(customer.id));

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
        const request = { headers: { Authorization: "Bearer " + session.access_token }, cache: "no-store" as const };
        const [response, access] = await Promise.all([
          fetch(endpoint + "?admin=1", request), fetch("/api/barcode-customer-admin", request),
        ]);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Could not load the catalog.");
        const membership = await access.json();
        if (!access.ok) throw new Error(membership.error ?? "Could not load customer access.");
        if (live) {
          setCatalog(data.catalog);
          setPublished(data.catalog);
          setAccounts(membership.accounts);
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

  function updateSetup(edit: (current: BarcodeSetup) => BarcodeSetup) {
    setCatalog((current) => {
      if (scope < 0) return { ...current, ...edit(current) };
      return { ...current, customers: current.customers.map((customer, i) =>
        i === scope ? { ...customer, setup: edit(customer.setup) } : customer) };
    });
  }

  function updateProfile(patch: Partial<CustomerSetup>) {
    setCatalog((current) => ({ ...current, customers: current.customers.map((customer, i) =>
      i === scope ? { ...customer, ...patch } : customer) }));
  }

  function replace<K extends Collection>(collection: K, index: number, value: BarcodeSetup[K][number]) {
    updateSetup((current) => ({
      ...current,
      [collection]: current[collection].map((item, i) => i === index ? value : item),
    }));
  }

  function remove(collection: Collection, index: number) {
    updateSetup((current) => ({
      ...current,
      [collection]: current[collection].filter((_, i) => i !== index),
    }));
  }

  async function loadCsv(file?: File, example = false) {
    if ((!file && !example) || busy) return;
    setBusy(true);
    try {
      if (file && file.size > 80000) throw new Error("Use a catalog CSV smaller than 80 KB.");
      let input: string;
      if (file) input = await file.text();
      else {
        const response = await fetch("/barcode-designer/library-catalog-example.csv");
        if (!response.ok) throw new Error("Could not load the library example. Try again.");
        input = await response.text();
      }
      const result = importSetupCsv(input, setup);
      updateSetup((current) => ({ ...current, ...result.setup }));
      if (example && profile) updateProfile({ defaultTemplate: "library-a4" });
      setStatus(result.rows + (result.rows === 1 ? " row loaded." : " rows loaded.") + " Review your draft, then publish.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not import the catalog CSV.");
    } finally {
      setBusy(false);
    }
  }

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db || revision === null || busy || missingIds.length) return;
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
      if (!response.ok) {
        if (Array.isArray(data.blockedIds)) setServerBlockedIds(data.blockedIds);
        throw new Error(data.error ?? "Publishing failed.");
      }
      const saved: CatalogState = data;
      setCatalog(saved.catalog);
      setPublished(saved.catalog);
      setRevision(saved.revision);
      setStatus("Catalog published. The new settings apply the next time the designer opens.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Publishing failed.");
    } finally {
      setBusy(false);
    }
  }

  const customFields = setup.fields
    .filter(({ key, name }) => key && name)
    .map(({ key, name }): [string, string] => [key, name]);
  const barcodeChoices = [...Object.entries(barcodeNames), ...customFields];
  const bottomChoices: [string, string][] = [["", "None"], ...Object.entries(bottomNames), ...customFields];
  const stockChoices = [...Object.entries(stockNames), ...setup.stocks
    .filter(({ id, name }) => id && name)
    .map(({ id, name }): [string, string] => [id, name])];

  return <main className="studio mx-auto max-w-4xl space-y-4 p-5">
    <a href="/barcode-designer" className="underline">Open Barcode Designer</a>
    <header>
      <h1>Barcode Designer Admin</h1>
      <p>Manage the public defaults and publish tailored setups for your customers.</p>
    </header>
    {signedOut && <a className="inline-block underline" href="/login?next=barcode">Sign in as the site owner</a>}
    {status && <p className="notice" role="status">{status}</p>}

    {busy && revision === null && <p role="status">Loading catalog…</p>}
    {revision !== null && <>
      {missingIds.length > 0 && <section className="notice space-y-2" role="alert">
        <strong>Catalog can’t be published yet</strong>
        <p>The draft is missing {missingIds.map(id => {
          const name = published.customers.find(customer => customer.id === id)?.name;
          return name ? name + " (" + id + ")" : id;
        }).join(", ")}. A sign-in account is still tied to each missing setup.</p>
        {restorable.length === missingIds.length
          ? <button type="button" disabled={busy} onClick={() => {
            setCatalog(current => ({ ...current, customers: [...current.customers, ...restorable] }));
            setStatus("Assigned setups restored. Your other draft edits are ready to publish.");
          }}>Restore assigned setups</button>
          : <p>Reload Admin to get the latest published setups.</p>}
      </section>}
      <div className="panel flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm" aria-live="polite">{dirty ? "Unpublished changes" : "Catalog is published"}</span>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={busy || !dirty} onClick={() => {
            if (!window.confirm("Discard all unpublished catalog edits?")) return;
            setCatalog(published);
            setScope(-1);
            setStatus("Draft discarded.");
          }}>Discard draft</button>
          <button type="submit" form="barcode-catalog-editor" className="btn primary" disabled={busy || !dirty || missingIds.length > 0}>
            {busy ? "Working…" : "Publish catalog"}
          </button>
        </div>
      </div>
      <form id="barcode-catalog-editor" onSubmit={publish} className="space-y-4">
      <fieldset disabled={busy} className="space-y-4">
        <section className="panel space-y-3">
          <h2>Customer setups</h2>
          {catalog.customers.length > 5 && <label>Find a customer
            <input type="search" placeholder="Search by name or setup ID" value={customerSearch}
              onChange={event => setCustomerSearch(event.target.value)} />
          </label>}
          <Choice label="Catalog to edit" value={String(scope)}
            choices={[["-1", "Public catalog"], ...catalog.customers
              .map((customer, index) => ({ customer, index }))
              .filter(({ customer, index }) => index === scope ||
                (customer.name + " " + customer.id).toLowerCase().includes(customerSearch.trim().toLowerCase()))
              .map(({ customer, index }): [string, string] => [String(index), customer.name || "New customer setup"])]}
            onChange={(value) => { setScope(Number(value)); setStatus(""); }} />
          <button type="button" disabled={catalog.customers.length >= MAX_BARCODE_CUSTOMERS} onClick={() => {
            setCatalog(current => ({ ...current, customers: [...current.customers, { id: "", name: "", defaultTemplate: "", setup: emptySetup }] }));
            setScope(catalog.customers.length);
          }}>Add customer setup</button>
          <p className="text-sm">{catalog.customers.length} of {MAX_BARCODE_CUSTOMERS} customer setups</p>
          {profile && <div className="grid gap-3 border-t pt-3 sm:grid-cols-2">
            <Entry label="Customer display name" value={profile.name} onChange={name => updateProfile({ name })} />
            <Entry label={assigned ? "Customer setup ID (locked)" : "Customer setup ID"}
              value={profile.id} readOnly={Boolean(assigned)}
              onChange={id => { if (!assigned) updateProfile({ id }); }} />
            <Choice label="Default template" value={profile.defaultTemplate}
              choices={[["", "Choose on the designer"], ...builtInTemplateNames, ...setup.templates
                .filter(template => template.id && template.name).map(({ id, name }): [string, string] => [id, name])]}
              onChange={defaultTemplate => updateProfile({ defaultTemplate })} />
            <div className="flex flex-wrap items-end gap-3">
              {!assigned && <button type="button" onClick={() => {
                setCatalog(current => ({ ...current, customers: current.customers.filter((_, index) => index !== scope) }));
                setScope(-1);
                setStatus("Customer setup removed from the draft. Publish to apply.");
              }}>Remove setup</button>}
              {isPublished && <a className="underline" href="#customer-access">
                {assigned ? "Manage sign-in or reset password" : "Assign customer sign-in"}
              </a>}
            </div>
            <p className="text-sm text-stone-600 sm:col-span-2">{assigned
              ? "The ID stays linked to this account. You can change the display name and template, or turn off sign-in to retire this setup."
              : "Publish the setup before assigning a customer sign-in."}</p>
          </div>}
        </section>

        <details className="panel space-y-3">
          <summary className="cursor-pointer font-semibold">Set up labels from CSV</summary>
          <p className="text-sm text-stone-600">This CSV sets up templates and dropdowns for {profile?.name || (profile ? "this customer" : "the public designer")}. Matching IDs update existing options.</p>
          {profile && <button type="button" onClick={() => void loadCsv(undefined, true)}>Use library example</button>}
          <label>Catalog CSV<input type="file" accept=".csv,text/csv" onChange={event => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            void loadCsv(file);
          }} /></label>
          <div className="flex flex-wrap gap-3">
          <a className="underline" download href="/barcode-designer/library-catalog-example.csv">Download library catalog CSV</a>
          <a className="underline" download="barcode-catalog-example.csv"
            href={"data:text/csv;charset=utf-8," + encodeURIComponent(setupCsv)}>Download general catalog CSV</a>
          </div>
        </details>

        <details className="panel space-y-3">
          <summary className="cursor-pointer font-semibold">Bulk label settings</summary>
          <p className="text-sm text-stone-600">
            Choose which ID types and input methods appear for {profile?.name || (profile ? "this customer" : "public visitors")}.
          </p>
          <label className="flex items-center gap-2">
            <input className="max-w-4" type="checkbox" checked={bulk.enabled}
              onChange={event => updateBulk(current => ({ ...current, enabled: event.target.checked }))} />
            Enable Bulk IDs
          </label>
          <button type="button" disabled={bulk.types.length >= 20} onClick={() => updateBulkTypes(types => [...types, {
            name: "", template: "", stock: "a4", prefix: "", format: "alphanumeric", length: null,
            upload: true, paste: true, range: false, enabled: true,
          }])}>Add ID type</button>
          {bulk.types.map((type, index) => {
            const edit = (patch: Partial<BulkType>) => updateBulkTypes(types =>
              types.map((item, i) => i === index ? { ...item, ...patch } : item));
            const move = (step: number) => updateBulkTypes(types => {
              const next = [...types];
              [next[index], next[index + step]] = [next[index + step], next[index]];
              return next;
            });
            return <details key={index} className="border-t pt-3">
              <summary className="cursor-pointer">{type.name || "New ID type"}{type.enabled ? "" : " (hidden)"}</summary>
              <div className="grid gap-3 sm:grid-cols-2">
                <Entry label="ID type name" value={type.name} onChange={name => edit({ name })} required={false} />
                <Entry label="Text before the ID on the label" value={type.prefix} onChange={prefix => edit({ prefix })} required={false} />
                <Choice label="Label template" value={type.template}
                  choices={[["", "Plain label"], ...builtInTemplateNames, ...setup.templates.map(t => [t.id, t.name] as [string, string])]}
                  onChange={template => edit({ template })} />
                <Choice label="Paper or roll preset" value={type.stock}
                  choices={[["", "Use template stock (or A4)"], ...stockChoices]}
                  onChange={stock => edit({ stock })} />
                <Choice label="Allowed characters" value={type.format}
                  choices={[["digits", "Digits only"], ["alphanumeric", "Letters, digits, hyphens, underscores"], ["text", "Printable ASCII"]]}
                  onChange={format => edit({ format: format as BulkType["format"] })} />
                <label>Exact ID length (optional)<input type="number" min="1" max="80" value={type.length ?? ""}
                  onChange={event => edit({ length: event.target.value ? Number(event.target.value) : null })} /></label>
              </div>
              <div className="flex flex-wrap gap-4">
                {([["enabled", "Show this type"], ["upload", "TXT upload"], ["paste", "Paste IDs"], ["range", "Number range"]] as const)
                  .map(([key, title]) => <label className="flex items-center gap-2" key={key}>
                    <input className="max-w-4" type="checkbox" checked={type[key]}
                      onChange={event => edit({ [key]: event.target.checked })} />{title}
                  </label>)}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={index === 0} onClick={() => move(-1)}>Move up</button>
                <button type="button" disabled={index === bulk.types.length - 1} onClick={() => move(1)}>Move down</button>
                <button type="button" onClick={() => updateBulkTypes(types => types.filter((_, i) => i !== index))}>Remove ID type</button>
              </div>
            </details>;
          })}
        </details>

        <Group title="CSV fields" count={setup.fields.length} guidance="Add a dropdown label and a CSV column key. Both barcode and bottom-field menus use these fields."
          add={() => updateSetup((current) => ({ ...current, fields: [...current.fields, { key: "", name: "" }] }))}>
          {setup.fields.map((field, i) => <div key={i} className="grid items-end gap-3 border-t pt-3 sm:grid-cols-[1fr_1fr_auto]">
            <Entry label="Dropdown label" value={field.name} onChange={(name) => replace("fields", i, { ...field, name })} />
            <Entry label="CSV column key" value={field.key} onChange={(key) => replace("fields", i, { ...field, key })} />
            <button type="button" onClick={() => remove("fields", i)}>Remove field</button>
          </div>)}
        </Group>

        <Group title="Roll presets" count={setup.stocks.length} guidance="Each roll preset prints one label per PDF page. Enter the sticker dimensions in millimetres."
          add={() => updateSetup((current) => ({ ...current, stocks: [...current.stocks, { id: "", name: "", width: 50, height: 25 }] }))}>
          {setup.stocks.map((stock, i) => <div key={i} className="grid gap-3 border-t pt-3 sm:grid-cols-2">
            <Entry label="Preset name" value={stock.name} onChange={(name) => replace("stocks", i, { ...stock, name })} />
            <Entry label="Preset ID" value={stock.id} onChange={(id) => replace("stocks", i, { ...stock, id })} />
            {(["width", "height"] as const).map((size) => <label key={size}>{size === "width" ? "Width (mm)" : "Height (mm)"}
              <input type="number" min="20" max="1000" step="any" required value={stock[size] || ""}
                onChange={(event) => replace("stocks", i, { ...stock, [size]: Number(event.target.value) })} />
            </label>)}
            <button type="button" onClick={() => remove("stocks", i)}>Remove roll preset</button>
          </div>)}
        </Group>

        <Group title="Label templates" count={setup.templates.length}
          guidance="Templates set the layout and field mappings. Visitors enter their own records when they print."
          add={() => updateSetup((current) => ({ ...current, templates: [...current.templates, {
            id: "", name: "", note: "", stock: "50x25",
            fields: { heading: "", subtitle: "", field: "serial", barcodePrefix: "", bottom: "", bottomPrefix: "", alignment: "center" },
          }] }))}>
          {setup.templates.map((template, i) => {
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
        <button type="submit" className="btn primary" disabled={!dirty || missingIds.length > 0}>Publish catalog</button>
      </fieldset>
      </form>
      {db && profile && isPublished && <BarcodeCustomerAccess key={profile.id}
        id={profile.id} name={profile.name} db={db} account={assigned} onUpdate={account =>
          setAccounts(current => [...current.filter(item => item.customer_id !== account.customer_id), account])} />}
    </>}
  </main>;
}
