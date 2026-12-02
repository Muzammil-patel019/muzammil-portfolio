"use client";

import { useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Account = {
  customer_id: string;
  email: string;
  enabled: boolean;
  allow_customization: boolean;
};

export function BarcodeCustomerAccess({ id, name, db, account, onUpdate }: {
  id: string; name: string; db: SupabaseClient; account: Account | null; onUpdate: (account: Account) => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [action, setAction] = useState("create");
  const [enabled, setEnabled] = useState(account?.enabled ?? true);
  const [allowCustomization, setCustomization] = useState(account?.allow_customization ?? false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [showReset, setShowReset] = useState(false);

  async function save(event: FormEvent, reset = false) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setStatus("");
    try {
      const token = (await db.auth.getSession()).data.session?.access_token;
      if (!token) throw new Error("Sign in again to manage customer access.");
      const values = { id, enabled, allowCustomization };
      const input = reset ? { id, action: "reset", password: resetPassword } : account ? { ...values, action: "update" } :
        { ...values, action, email: email.trim(), ...(action === "create" ? { password } : {}) };
      const response = await fetch("/api/barcode-customer-admin", {
        method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      onUpdate(result.account);
      setPassword("");
      if (reset) {
        setResetPassword("");
        setShowReset(false);
      }
      setStatus(reset ? "Password reset. Give the customer their new password." :
        account ? "Customer access updated." : "Account assigned. Give the customer the sign-in link and their credentials.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not save customer access.");
    } finally {
      setBusy(false);
    }
  }

  return <section id="customer-access" className="panel scroll-mt-24 space-y-3">
    <h2>Sign-in and permissions for {name || id}</h2>
    <p className="text-sm text-stone-600">Accounts can use their assigned setup. Give credentials to the customer through your usual secure channel.</p>
    {account && <p>Assigned to {account.email}</p>}
    {status && <p role="status" className="notice">{status}</p>}
    <form onSubmit={event => void save(event)}>
      <fieldset className="space-y-3" disabled={busy}>
        {!account && <div className="grid gap-3 sm:grid-cols-2">
          <label>Account action<select value={action} onChange={e => setAction(e.target.value)}>
            <option value="create">Create customer account</option><option value="link">Link existing account</option>
          </select></label>
          <label>Customer email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
          {action === "create" && <label>Initial password (at least 8 characters)<input type="password" autoComplete="new-password"
            minLength={8} maxLength={72} required value={password} onChange={e => setPassword(e.target.value)} /></label>}
        </div>}
        <label className="flex items-center gap-2"><input className="!w-auto" type="checkbox" checked={enabled}
          onChange={e => setEnabled(e.target.checked)} /> Enable customer sign-in</label>
        <label className="flex items-center gap-2"><input className="!w-auto" type="checkbox" checked={allowCustomization}
          onChange={e => setCustomization(e.target.checked)} /> Allow personal dropdowns and templates</label>
        <button type="submit" className="btn primary">{busy ? "Saving…" : account ? "Save access" : "Assign account"}</button>
        <a className="ml-3 underline" href="/barcode-designer/customer">Customer sign-in link</a>
      </fieldset>
    </form>
    {account && <button type="button" aria-expanded={showReset} disabled={busy}
      onClick={() => { setShowReset(!showReset); setResetPassword(""); }}>
      {showReset ? "Cancel password reset" : "Reset password"}
    </button>}
    {showReset && <form className="space-y-3 border-t pt-3" onSubmit={event => void save(event, true)}>
      <label>New password (at least 8 characters)<input type="password" autoComplete="new-password"
        minLength={8} maxLength={72} required value={resetPassword} onChange={event => setResetPassword(event.target.value)} /></label>
      <button type="submit" disabled={busy}>Set new password</button>
    </form>}
  </section>;
}
