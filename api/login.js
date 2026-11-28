import { json } from "./_lib.js";
export async function POST(request) {
  if (!process.env.ADMIN_PASSWORD) return json({ ok: false, reason: "no_password" }, 503);
  const b = await request.json().catch(() => ({}));
  const ok = String(b.u || "").trim().toLowerCase() === (process.env.ADMIN_USER || "tinas") && String(b.p || "").trim() === process.env.ADMIN_PASSWORD.trim();
  return ok ? json({ ok: true }) : json({ ok: false }, 401);
}
