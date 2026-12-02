import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError, owner, readJSON } from "@/lib/server";

const table = "barcode_customer_accounts";
const columns = "customer_id,email,enabled,allow_customization";
const common = {
  id: z.string().regex(/^[a-z][a-z0-9-]{0,29}$/),
  enabled: z.boolean(),
  allowCustomization: z.boolean(),
};
const payload = z.discriminatedUnion("action", [
  z.object({ ...common, action: z.literal("create"), email: z.email().max(254), password: z.string().min(8).max(72) }).strict(),
  z.object({ ...common, action: z.literal("link"), email: z.email().max(254) }).strict(),
  z.object({ ...common, action: z.literal("update") }).strict(),
  z.object({ id: common.id, action: z.literal("reset"), password: z.string().min(8).max(72) }).strict(),
]);
const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

export async function GET(request: NextRequest) {
  try {
    const { db } = await owner(request);
    const { data, error } = await db.from(table).select(columns);
    if (error) throw error;
    return json({ accounts: data });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await owner(request);
    const parsed = payload.safeParse(await readJSON(request, 4096));
    if (!parsed.success) return json({ error: "Check the account details. New passwords need at least 8 characters." }, 400);
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const response = await fetch(url + "/functions/v1/barcode-customer-access", {
      method: "POST",
      headers: { Authorization: request.headers.get("authorization")!, apikey: key!, "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
      cache: "no-store",
    });
    return json(await response.json(), response.status);
  } catch (error) {
    if (error instanceof SyntaxError || (error instanceof Error && error.message === "SIZE")) {
      return json({ error: "Invalid account request." }, 400);
    }
    return apiError(error);
  }
}
