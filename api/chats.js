import { json, isAdmin, readJSON, writeJSON, listAll, str } from "./_lib.js";

// Each customer's browser gets a random chat id; it works as that chat's private key.
const ID = /^[a-z0-9]{16,40}$/;
const CODE = /^TB-[A-Z0-9]{5}$/;
const TYPES = ["text", "catalog", "cart", "receipt"];

function cleanMsg(m) {
  if (!m || !["client", "bot"].includes(m.from) || typeof m.t !== "number") return null;
  const out = { id: Number(m.id) || m.t, t: m.t, from: m.from, type: TYPES.includes(m.type) ? m.type : "text", text: str(m.text, 2000) };
  if (Array.isArray(m.chips)) out.chips = m.chips.slice(0, 8).map(c => str(c, 60));
  if (m.type === "cart" && Array.isArray(m.lines)) { out.lines = m.lines.slice(0, 20).map(l => ({ name: str(l.name, 80), qty: Number(l.qty) || 0, price: Number(l.price) || 0 })); out.total = Number(m.total) || 0; }
  if (m.type === "receipt" && m.order) {
    const o = m.order;
    out.order = { code: str(o.code, 8), name: str(o.name, 60), phone: str(o.phone, 15), date: str(o.date, 10), time: str(o.time, 40), mode: str(o.mode, 12), address: str(o.address, 140), pay: str(o.pay, 40), notes: str(o.notes, 200), total: Number(o.total) || 0,
      items: (Array.isArray(o.items) ? o.items : []).slice(0, 20).map(l => ({ name: str(l.name, 80), qty: Number(l.qty) || 0, price: Number(l.price) || 0 })) };
  }
  return out;
}

export async function PUT(request) {
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!ID.test(id)) return json({ error: "id inválido" }, 400);
  const raw = await request.text();
  if (raw.length > 500000) return json({ error: "Chat demasiado grande" }, 413);
  let b; try { b = JSON.parse(raw); } catch { return json({ error: "JSON inválido" }, 400); }
  const prev = await readJSON(`chats/${id}.json`).catch(() => null);
  const doc = {
    id, name: str(b.name, 60), phone: str(b.phone, 15).replace(/\D/g, ""),
    msgs: (Array.isArray(b.msgs) ? b.msgs : []).map(cleanMsg).filter(Boolean).slice(-200),
    step: str(b.step, 20), lastCode: CODE.test(b.lastCode || "") ? b.lastCode : "",
    codes: (Array.isArray(b.codes) ? b.codes : []).filter(c => CODE.test(c)).slice(-30),
    createdAt: prev?.createdAt || new Date().toISOString(), updatedAt: Date.now()
  };
  await writeJSON(`chats/${id}.json`, doc);
  return json({ ok: true });
}

export async function GET(request) {
  const id = new URL(request.url).searchParams.get("id");
  if (id) {
    if (!ID.test(id)) return json({ error: "id inválido" }, 400);
    const st = await readJSON(`staff/${id}.json`).catch(() => null);
    return json({ staff: st?.msgs || [] });
  }
  if (!isAdmin(request)) return json({ error: "No autorizado" }, 401);
  const blobs = await listAll("chats/");
  const cs = await Promise.all(blobs.map(async b => {
    const c = await readJSON(b.pathname).catch(() => null);
    if (!c) return null;
    const st = await readJSON(`staff/${c.id}.json`).catch(() => null);
    c.staff = st?.msgs || [];
    return c;
  }));
  return json(cs.filter(Boolean));
}

export async function POST(request) {
  if (!isAdmin(request)) return json({ error: "No autorizado" }, 401);
  const b = await request.json().catch(() => null);
  if (!b || !ID.test(b.id || "") || !String(b.text || "").trim()) return json({ error: "Mensaje inválido" }, 400);
  const st = (await readJSON(`staff/${b.id}.json`).catch(() => null)) || { msgs: [] };
  st.msgs = [...st.msgs, { id: Date.now() + Math.random(), t: Date.now(), from: "staff", text: str(b.text, 1000) }].slice(-200);
  await writeJSON(`staff/${b.id}.json`, st);
  return json({ ok: true });
}
