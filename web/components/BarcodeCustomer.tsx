"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { browserClient } from "@/lib/supabase";
import { builtInTemplateNames, emptySetup, setupSchema, type BarcodeSetup } from "@/lib/barcode-catalog";
import { importSetupCsv, setupCsv } from "@/lib/barcode-catalog-csv";
import { combinedSetup, type BarcodeWorkspace } from "@/lib/barcode-workspace";

import styles from "./BarcodeCustomer.module.css";

const endpoint = "/api/barcode-workspace";
const authHeader = (token: string) => ({ Authorization: "Bearer " + token });

export function BarcodeCustomer() {
  const db = useMemo(browserClient, []);
  const [workspace, setWorkspace] = useState<BarcodeWorkspace | null>(null);
  const [draft, setDraft] = useState<BarcodeSetup>(emptySetup);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(true);
  const [status, setStatus] = useState("");
  const [column, setColumn] = useState("");
  const [fieldLabel, setFieldLabel] = useState("");
  const [nextPassword, setNextPassword] = useState("");

  function replaceWorkspace(result: BarcodeWorkspace) {
    setWorkspace(result);
    setDraft(result.personal);
  }

  useEffect(() => {
    let active = true;
    async function start() {
      try {
        const token = (await db?.auth.getSession())?.data.session?.access_token;
        if (!token) {
          await fetch(endpoint, { method: "DELETE" });
          return;
        }
        const response = await fetch(endpoint, { method: "POST", headers: authHeader(token) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        if (active) replaceWorkspace(result);
      } catch (error) {
        if (active) setStatus(error instanceof Error ? error.message : "Could not open your workspace.");
      } finally {
        if (active) setBusy(false);
      }
    }
    void start();
    return () => { active = false; };
  }, [db]);

  async function signIn(event: FormEvent) {
    event.preventDefault();
    if (!db || busy) return;
    setBusy(true);
    setStatus("");
    try {
      const { data, error } = await db.auth.signInWithPassword({ email: email.trim(), password });
      if (error || !data.session) throw new Error("Sign-in failed. Check the credentials provided by your administrator.");
      const response = await fetch(endpoint, { method: "POST", headers: authHeader(data.session.access_token) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      replaceWorkspace(result);
      setPassword("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch(endpoint, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not clear your workspace session. Try again.");
      await db?.auth.signOut({ scope: "local" });
      setWorkspace(null);
      setDraft(emptySetup);
      setStatus("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Sign-out failed.");
    } finally {
      setBusy(false);
    }
  }

  async function openDesigner() {
    if (!db || busy) return;
    setBusy(true);
    setStatus("");
    try {
      const token = (await db.auth.getSession()).data.session?.access_token;
      if (!token) throw new Error("Sign in again to open your workspace.");
      const response = await fetch(endpoint, { method: "POST", headers: authHeader(token) });
      if (!response.ok) throw new Error((await response.json()).error);
      window.location.assign("/barcode-designer?workspace=1");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not open the designer.");
      setBusy(false);
    }
  }

  function addField() {
    if (!workspace) return;
    const next = { ...draft, fields: [...draft.fields, { key: column.trim(), name: fieldLabel.trim() }] };
    const check = setupSchema.safeParse(combinedSetup(workspace.managed, next));
    if (!check.success) {
      setStatus(check.error.issues[0].message);
      return;
    }
    setDraft(next);
    setColumn("");
    setFieldLabel("");
    setStatus("Field added to your draft. Save to apply it.");
  }

  async function importOptions(file?: File) {
    if (!file || !workspace) return;
    setBusy(true);
    try {
      if (file.size > 80000) throw new Error("Use a catalog CSV smaller than 80 KB.");
      const result = importSetupCsv(await file.text(), draft, workspace.managed);
      setDraft(result.setup);
      setStatus(result.rows + " rows loaded into your draft. Save to apply them.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not import the CSV.");
    } finally {
      setBusy(false);
    }
  }

  async function saveOptions() {
    if (!workspace || !db || busy) return;
    setBusy(true);
    setStatus("");
    try {
      const token = (await db.auth.getSession()).data.session?.access_token;
      if (!token) throw new Error("Sign in again to save your options.");
      const response = await fetch(endpoint, {
        method: "PUT", headers: { ...authHeader(token), "Content-Type": "application/json" },
        body: JSON.stringify({ personal: draft, revision: workspace.revision }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      replaceWorkspace(result);
      setStatus("Personal options saved.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not save personal options.");
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(event: FormEvent) {
    event.preventDefault();
    if (!db || busy) return;
    setBusy(true);
    setStatus("");
    try {
      if (new TextEncoder().encode(nextPassword).length > 72) throw new Error("Use a password of no more than 72 bytes.");
      const { error } = await db.auth.updateUser({ password: nextPassword });
      if (error) throw error;
      setNextPassword("");
      setStatus("Password updated.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not update your password.");
    } finally {
      setBusy(false);
    }
  }

  const templateId = workspace?.customer.defaultTemplate;
  const templateName = workspace?.catalog.templates.find(template => template.id === templateId)?.name
    ?? builtInTemplateNames.find(([id]) => id === templateId)?.[1];

  return <main className={`studio mx-auto max-w-3xl space-y-4 p-4 sm:p-6 ${styles.workspace}`}>
    <a className="underline" href="/barcode-designer">Barcode Designer</a>
    {status && <p className="notice" role="status">{status}</p>}
    {!workspace ? <form className="panel space-y-3" onSubmit={signIn}>
      <h1>Customer label workspace</h1>
      <p>Sign in with the email and password your administrator provided.</p>
      <fieldset className="space-y-3" disabled={busy || !db}>
        <label>Email<input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
        <button className="btn primary" type="submit">{busy ? "Please wait…" : "Sign in"}</button>
      </fieldset>
    </form> : <>
      <header className={`panel ${styles.hero}`}>
        <div>
          <h1>{workspace.customer.name}</h1>
          {templateName && <p>Default template <strong>{templateName}</strong></p>}
        </div>
        <div className={styles.actions}>
          <button className={`btn primary ${styles.press}`} type="button" disabled={busy} onClick={openDesigner}>Open label designer</button>
          <button type="button" disabled={busy} onClick={signOut}>Sign out</button>
        </div>
      </header>
      {workspace.allowCustomization && <details className={`panel ${styles.settings}`}>
        <summary>Personal options</summary>
        <div className="mt-3 space-y-3">
          <p>Add a dropdown field or import a catalog CSV with fields, rolls, and templates for your account.</p>
          {workspace.personalNeedsReview && <p className="notice">Some saved options conflict with the current setup. Review and save your options to apply them again.</p>}
          <fieldset className="space-y-3" disabled={busy}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label>Dropdown label<input value={fieldLabel} onChange={e => setFieldLabel(e.target.value)} /></label>
              <label>CSV column key<input value={column} onChange={e => setColumn(e.target.value)} /></label>
            </div>
            <button type="button" onClick={addField}>Add field to draft</button>
            <label>Personal catalog CSV<input type="file" accept=".csv,text/csv" onChange={e => {
              const file = e.currentTarget.files?.[0];
              e.currentTarget.value = "";
              void importOptions(file);
            }} /></label>
            <a className="underline" download="barcode-catalog-example.csv" href={"data:text/csv;charset=utf-8," + encodeURIComponent(setupCsv)}>Download catalog example CSV</a>
            {(["fields", "stocks", "templates"] as const).map(category => <ul key={category} className="space-y-1">
              {draft[category].map((item, index) => <li className="flex items-center justify-between gap-2" key={index}>
                <span>{item.name}</span><button type="button" onClick={() => setDraft(current => ({
                  ...current, [category]: current[category].filter((_, i) => i !== index),
                }))}>Remove</button>
              </li>)}
            </ul>)}
            <button className="btn primary" type="button" onClick={saveOptions}>Save personal options</button>
          </fieldset>
        </div>
      </details>}
      <details className={`panel ${styles.settings}`}><summary>Change password</summary>
        <form onSubmit={changePassword} className="mt-3 space-y-3">
          <label>New password<input type="password" minLength={8} maxLength={72} autoComplete="new-password"
            required value={nextPassword} onChange={e => setNextPassword(e.target.value)} /></label>
          <button type="submit" disabled={busy}>Update password</button>
        </form>
      </details>
    </>}
  </main>;
}
