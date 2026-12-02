import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError, readJSON } from "@/lib/server";
import { setupSchema } from "@/lib/barcode-catalog";
import { combinedSetup, personalSetupSchema, workspaceFromData } from "@/lib/barcode-workspace";

const cookie = "barcode_workspace";
const options = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/api/barcode-workspace" };
const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
const payload = z.object({ personal: personalSetupSchema, revision: z.number().int().min(0).max(2147483646) }).strict();

function sameOrigin(request: NextRequest) {
  return request.headers.get("origin") === request.nextUrl.origin;
}

async function workspace(request: NextRequest, bearerOnly = false) {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1]
    ?? (bearerOnly ? undefined : request.cookies.get(cookie)?.value);
  if (!token) throw new Error("AUTH");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("CONFIG");
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: "Bearer " + token } },
  });
  const { data: user, error: identityError } = await db.auth.getUser(token);
  if (identityError || !user.user) throw new Error("AUTH");
  const { data, error } = await db.rpc("read_my_barcode_workspace");
  if (error) throw error;
  if (!data) throw new Error("NO_WORKSPACE");
  return { token, db, value: workspaceFromData(data) };
}

function failure(error: unknown) {
  if (error instanceof Error && error.message === "NO_WORKSPACE") {
    return json({ error: "Your barcode workspace is unavailable. Ask the site owner to enable your account." }, 403);
  }
  return apiError(error);
}

export async function GET(request: NextRequest) {
  try {
    return json((await workspace(request)).value);
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return json({ error: "Open this page from the barcode website." }, 403);
  try {
    const { token, value } = await workspace(request, true);
    const response = json(value);
    response.cookies.set(cookie, token, { ...options, maxAge: 3600 });
    return response;
  } catch (error) {
    const response = failure(error);
    response.cookies.set(cookie, "", { ...options, maxAge: 0 });
    return response;
  }
}

export async function PUT(request: NextRequest) {
  if (!sameOrigin(request)) return json({ error: "Open this page from the barcode website." }, 403);
  try {
    const { db, value } = await workspace(request);
    if (!value.allowCustomization) return json({ error: "Personal options are disabled for this account." }, 403);
    const parsed = payload.safeParse(await readJSON(request, 24000));
    if (!parsed.success) return json({ error: parsed.error.issues[0].message }, 400);
    const { personal, revision } = parsed.data;
    if (new TextEncoder().encode(JSON.stringify(personal)).length > 17000) {
      return json({ error: "Remove some personal options before saving." }, 400);
    }
    const combined = setupSchema.safeParse(combinedSetup(value.managed, personal));
    if (!combined.success) return json({ error: combined.error.issues[0].message }, 400);
    if (value.revision !== revision) return json({ error: "Your options changed in another tab. Reload and try again." }, 409);
    const { data, error } = await db.rpc("save_my_barcode_options", { proposed: personal, expected_revision: revision });
    if (error) throw error;
    if (!data) return json({ error: "Your access or options changed. Reload before saving again." }, 409);
    return json({ ...value, personal, catalog: combined.data, revision: revision + 1, personalNeedsReview: false });
  } catch (error) {
    if (error instanceof SyntaxError || (error instanceof Error && error.message === "SIZE")) {
      return json({ error: "Invalid or oversized personal options." }, 400);
    }
    return failure(error);
  }
}

export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) return json({ error: "Open this page from the barcode website." }, 403);
  const response = json({ signedOut: true });
  response.cookies.set(cookie, "", { ...options, maxAge: 0 });
  return response;
}
