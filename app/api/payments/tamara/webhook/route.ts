import { NextRequest, NextResponse } from "next/server";
import { isPaymentSandbox } from "@/lib/payments/sandbox-environment";
import { tamaraCredentials, reconcileTamara } from "@/lib/payments/tamara-sandbox-service";
import { isTamaraOrderId, verifyTamaraToken } from "@/lib/payments/tamara-sandbox";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (status: number) => NextResponse.json({ ok: status === 200 }, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(req: NextRequest) {
  if (!isPaymentSandbox()) return reply(404);
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1] || req.nextUrl.searchParams.get("tamaraToken") || "";
  try {
    const credentials = await tamaraCredentials();
    if (!verifyTamaraToken(token, credentials.notificationToken)) return reply(401);
    if (Number(req.headers.get("content-length") || 0) > 16384) return reply(413);
    const raw = await req.text();
    if (raw.length > 16384) return reply(413);
    const body = JSON.parse(raw);
    if (!isTamaraOrderId(body?.order_id) || typeof body.order_reference_id !== "string") return reply(400);
    // Provider data, including the reference and amount, is verified independently.
    await reconcileTamara(body.order_id, credentials.apiToken, body.order_reference_id);
    return reply(200);
  } catch { return reply(503); }
}
