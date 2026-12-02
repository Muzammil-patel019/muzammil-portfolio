import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError, owner, readJSON } from "@/lib/server";
import { catalogSchema, emptySetup, MAX_BARCODE_CATALOG_BYTES, setupSchema } from "@/lib/barcode-catalog";

const table = "barcode_catalog";
const columns = "document,revision";
const payload = z.object({
  revision: z.number().int().min(0).max(2147483646),
  catalog: catalogSchema,
}).strict();

const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

async function administrator(request: NextRequest) {
  const { db } = await owner(request);
  const { data, error } = await db.rpc("is_resume_admin");
  if (error) throw error;
  if (data !== true) throw new Error("FORBIDDEN");
  return db;
}

export async function GET(request: NextRequest) {
  try {
    const admin = request.nextUrl.searchParams.get("admin") === "1";
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const customer = request.nextUrl.searchParams.get("customer");
    if (!admin && (!url || !key)) return customer
      ? json({ error: "Customer setup unavailable." }, 404)
      : json({ catalog: emptySetup, revision: 0 });
    const db = admin ? await administrator(request) : createClient(url!, key!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    if (admin) {
      const { data, error } = await db.from(table).select(columns).eq("id", 1).single();
      if (error) throw error;
      return json({ catalog: catalogSchema.parse(data.document), revision: data.revision });
    }
    const { data, error } = await db.rpc("read_barcode_setup", { customer_id: customer });
    if (error) throw error;
    if (!data) return json({ error: "Customer setup unavailable." }, 404);
    return json({ ...data, catalog: setupSchema.parse(data.catalog) });
  } catch (error) {
    return apiError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const db = await administrator(request);
    const parsed = payload.safeParse(await readJSON(request, MAX_BARCODE_CATALOG_BYTES + 250_000));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return json({ error: issue.path.slice(1).join(" › ") + " — " + issue.message }, 400);
    }
    const { catalog, revision } = parsed.data;
    if (new TextEncoder().encode(JSON.stringify(catalog)).length > MAX_BARCODE_CATALOG_BYTES) {
      return json({ error: "The combined catalog is too large. Remove unused options and try again." }, 400);
    }
    const result = await db.from(table)
      .update({ document: catalog, revision: revision + 1 })
      .eq("id", 1).eq("revision", revision).select(columns).maybeSingle();
    if (result.error?.code === "23514" && result.error.message.includes("assigned accounts must keep their ID")) {
      const { data: accounts } = await db.from("barcode_customer_accounts").select("customer_id");
      const ids = new Set(catalog.customers.map(customer => customer.id));
      const blockedIds = (accounts ?? []).map(account => account.customer_id).filter(id => !ids.has(id));
      const label = blockedIds.length ? blockedIds.join(", ") : "the assigned customer";
      return json({
        error: "Can't publish. The draft is missing the setup ID for " + label + ". Restore the assigned setup and try again.",
        blockedIds,
      }, 409);
    }
    if (result.error) throw result.error;
    if (!result.data) return json({ error: "The catalog changed in another tab. Reload before publishing again." }, 409);
    return json({ catalog: result.data.document, revision: result.data.revision });
  } catch (error) {
    if (error instanceof Error && error.message === "SIZE") {
      return json({ error: "The combined catalog is too large. Remove unused options and try again." }, 413);
    }
    if (error instanceof SyntaxError) {
      return json({ error: "The catalog could not be read. Reload the admin page and try again." }, 400);
    }
    return apiError(error);
  }
}
