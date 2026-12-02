"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

type Account = {
  customer_id: string;
  email: string;
  enabled: boolean;
  allow_customization: boolean;
};

export function BarcodeCustomerAccess({ id, db }: { id: string; db: SupabaseClient }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [action, setAction] = useState("create");
  const [enabled, setEnabled] = useState(true);
  const [allowCustomization, setCustomization] = useState(false);
  const [busy, setBusy] = useState(true);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const token = (await db.auth.getSession()).data.session?.access_token;
        if (!token) throw new Error("Sign in again to manage customer access.");
        const response = await fetch("/api/barcode-customer-admin", { headers: { Authorization: "Bearer " + token } });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        if (!active) return;
        const match = (result.accounts as Account[]).find(account => account.customer_id === id);
        if (match) {
          setAccount(match);
          setEnabled(match.enabled);
          setCustomization(match.allow_customization);
        }
        setReady(true);
      } catch (error) {
        if (active) setStatus(error instanceof Error ? error.message : "Could not load access settings.");
      } finally {
        if (active) setBusy(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [id, db]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy || !ready) return;
    setBusy(true);
    setStatus("");
    try {
      const token = (await db.auth.getSession()).data.session?.access_token;
      if (!token) throw new Error("Sign in again to manage customer access.");
      const values = { id, enabled, allowCustomization };
      const input = account ? { ...values, action: "update" } :
        { ...values, action, email: email.trim(), ...(action === "create" ? { password } : {}) };
      const response = await fetch("/api/barcode-customer-admin", {
        method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setAccount(result.account);
      setPassword("");
      setStatus(account ? "Customer access updated." : "Account assigned. Give the customer the sign-in link and their credentials.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not save customer access.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="panel space-y-3">
    <h2>Customer sign-in and permissions</h2>
    <p className="text-sm text-stone-600">Accounts can use their assigned setup. Give credentials to the customer through your usual secure channel.</p>
    {account && <p>Assigned to {account.email}</p>}
    {status && <p role="status" className="notice">{status}</p>}
    {busy && !ready && <p role="status">Loading account…</p>}
    {ready && <form onSubmit={save}>
      <fieldset className="space-y-3" disabled={busy}>
        {!account && <div className="grid gap-3 sm:grid-cols-2">
          <label>Account action<select value={action} onChange={e => setAction(e.target.value)}>
            <option value="create">Create customer account</option><option value="link">Link existing account</option>
          </select></label>
          <label>Customer email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
          {action === "create" && <label>Initial password<input type="password" autoComplete="new-password"
            minLength={12} maxLength={72} required value={password} onChange={e => setPassword(e.target.value)} /></label>}
        </div>}
        <label className="flex items-center gap-2"><input className="!w-auto" type="checkbox" checked={enabled}
          onChange={e => setEnabled(e.target.checked)} /> Enable customer sign-in</label>
        <label className="flex items-center gap-2"><input className="!w-auto" type="checkbox" checked={allowCustomization}
          onChange={e => setCustomization(e.target.checked)} /> Allow personal dropdowns and templates</label>
        <button type="submit" className="btn primary">{busy ? "Saving…" : account ? "Save access" : "Assign account"}</button>
        <a className="ml-3 underline" href="/barcode-designer/customer">Customer sign-in link</a>
      </fieldset>
    </form>}
  </section>;
}
