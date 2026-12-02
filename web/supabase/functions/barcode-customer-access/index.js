import { createClient } from "npm:@supabase/supabase-js@2.80.0";

const respond = (status, data) => Response.json(data, { status });
const accountFields = "customer_id,email,enabled,allow_customization";
const customerPattern = /^[a-z][a-z0-9-]{0,29}$/;
const validPassword = password => typeof password === "string" &&
  password.length >= 8 && new TextEncoder().encode(password).length <= 72;
const passwordError = "Use a password of at least 8 characters and at most 72 bytes.";

Deno.serve(async (request) => {
  if (request.method !== "POST") return respond(405, { error: "Use POST." });
  const token = request.headers.get("Authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return respond(401, { error: "Sign in as the site owner." });
  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !secret) return respond(503, { error: "Account setup is unavailable." });
  const auth = { persistSession: false, autoRefreshToken: false };
  const scoped = createClient(url, anon, { auth, global: { headers: { Authorization: "Bearer " + token } } });
  try {
    const { data: identity, error: identityError } = await scoped.auth.getUser(token);
    if (identityError || !identity.user) return respond(401, { error: "Sign in as the site owner." });
    const { data: allowed } = await scoped.rpc("is_resume_admin");
    if (allowed !== true) return respond(403, { error: "Only the site owner can manage access." });
    const input = await request.text();
    if (input.length > 4096) return respond(400, { error: "Account details are too long." });
    const { action, id, email, password, enabled, allowCustomization } = JSON.parse(input);
    if (typeof id !== "string" || !customerPattern.test(id) ||
        (action !== "reset" && (typeof enabled !== "boolean" || typeof allowCustomization !== "boolean"))) {
      return respond(400, { error: "Check the customer account settings." });
    }

    const admin = createClient(url, secret, { auth });
    const { data: configuration, error: loadError } = await scoped.from("barcode_catalog")
      .select("document").eq("id", 1).single();
    if (loadError) return respond(503, { error: "Could not load the customer catalog." });
    if (!configuration?.document?.customers?.some((profile) => profile.id === id)) {
      return respond(404, { error: "Publish this customer setup before assigning access." });
    }

    const table = admin.from("barcode_customer_accounts");
    if (action === "reset") {
      if (!validPassword(password)) return respond(400, { error: passwordError });
      const { data: account, error: accountError } = await table
        .select(accountFields + ",user_id").eq("customer_id", id).maybeSingle();
      if (accountError) return respond(503, { error: "Could not verify the assigned account." });
      if (!account || account.user_id === identity.user.id) {
        return respond(404, { error: "Choose a setup with an assigned customer account." });
      }
      const { error } = await admin.auth.admin.updateUserById(account.user_id, { password });
      if (error) return respond(error.status === 422 ? 400 : 503, {
        error: error.code === "weak_password" ? "Choose a less common password and try again." : "Could not reset the customer password.",
      });
      const { user_id, ...publicAccount } = account;
      return respond(200, { account: publicAccount });
    }
    const values = { enabled, allow_customization: allowCustomization };
    if (action === "update") {
      const { data, error } = await table.update(values).eq("customer_id", id).select(accountFields).maybeSingle();
      if (error) return respond(503, { error: "Could not update customer access." });
      if (!data) return respond(404, { error: "Assign an account to this customer first." });
      return respond(200, { account: data });
    }

    if (!["create", "link"].includes(action) || typeof email !== "string" ||
        email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return respond(400, { error: "Enter a valid customer email." });
    }
    if (email.toLowerCase() === identity.user.email?.toLowerCase()) {
      return respond(400, { error: "Choose a separate customer account." });
    }

    const { data: existing, error: existingError } = await table.select("customer_id").eq("customer_id", id).maybeSingle();
    if (existingError) return respond(503, { error: "Could not verify the customer account." });
    if (existing) return respond(409, { error: "An account is already assigned to this customer." });

    let userId;
    if (action === "create") {
      if (!validPassword(password)) return respond(400, { error: passwordError });
      const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
      if (error?.code === "weak_password") return respond(400, { error: "Choose a less common password and try again." });
      if (error || !data.user) return respond(409, { error: "Could not create the account. If it already exists, choose Link existing account." });
      userId = data.user.id;
    } else {
      const { data, error } = await admin.rpc("barcode_account_user", { email_address: email });
      if (error) return respond(503, { error: "Could not look up the account." });
      if (!data) return respond(404, { error: "No confirmed customer account uses that email." });
      userId = data;
    }

    const { data, error } = await table.insert({
      ...values, customer_id: id, user_id: userId, email,
    }).select(accountFields).single();
    if (error || !data) {
      return respond(409, { error: "The account could not be linked. If it was just created, retry with Link existing account." });
    }
    return respond(200, { account: data });
  } catch {
    return respond(400, { error: "Could not process the account request." });
  }
});
