import { json } from "./_lib.js";
export async function POST(request) {
  const b = await request.json().catch(() => ({}));
  const ok = !!process.env.ADMIN_PASSWORD && String(b.u || "").trim().toLowerCase() === (process.env.ADMIN_USER || "tinas") && b.p === process.env.ADMIN_PASSWORD;
  return ok ? json({ ok: true }) : json({ ok: false }, 401);
}
