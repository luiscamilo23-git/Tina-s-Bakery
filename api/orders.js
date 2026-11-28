import { json, isAdmin, getProducts, readJSON, writeJSON, listAll, STATUS, PAYS, str } from "./_lib.js";

const CODE = /^TB-[A-Z0-9]{5}$/;
const newCode = () => { const a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; let c = "TB-"; for (let i = 0; i < 5; i++) c += a[Math.floor(Math.random() * a.length)]; return c; };

export async function GET(request) {
  const url = new URL(request.url);
  const codes = (url.searchParams.get("codes") || "").split(",").filter(c => CODE.test(c)).slice(0, 30);
  if (codes.length && !isAdmin(request)) {
    const os = await Promise.all(codes.map(c => readJSON(`orders/${c}.json`).catch(() => null)));
    // Clients only get back the fields their own chat needs.
    return json(os.filter(Boolean).map(o => ({ code: o.code, status: o.status, name: o.name, pay: o.pay, createdAt: o.createdAt, items: o.items, total: o.total })));
  }
  if (!isAdmin(request)) return json({ error: "No autorizado" }, 401);
  const blobs = await listAll("orders/");
  const os = await Promise.all(blobs.map(b => readJSON(b.pathname).catch(() => null)));
  return json(os.filter(Boolean));
}

export async function POST(request) {
  const b = await request.json().catch(() => null);
  if (!b || !Array.isArray(b.items) || !b.items.length) return json({ error: "Pedido vacío" }, 400);
  if (!b.name || !b.phone || !b.date || b.consentData !== true) return json({ error: "Faltan datos obligatorios" }, 400);
  const products = await getProducts();
  const items = b.items.map(l => {
    const p = products.find(x => x.id === l.id);
    const qty = Math.min(99, Math.max(1, Math.round(Number(l.qty) || 1)));
    return p ? { id: p.id, name: p.name, cat: p.cat, qty, price: Number(p.price) || 0 } : null;
  }).filter(Boolean);
  if (!items.length) return json({ error: "Productos no válidos" }, 400);
  let code = CODE.test(b.code || "") ? b.code : newCode();
  while (await readJSON(`orders/${code}.json`).catch(() => null)) code = newCode();
  const o = {
    code, chatId: /^[a-z0-9]{16,40}$/.test(b.chatId || "") ? b.chatId : "", createdAt: new Date().toISOString(),
    name: str(b.name, 60), phone: str(b.phone, 15).replace(/\D/g, ""), birthday: str(b.birthday, 5),
    items, total: items.reduce((a, l) => a + l.qty * l.price, 0),
    date: /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : "", time: str(b.time, 40),
    mode: b.mode === "Domicilio" ? "Domicilio" : "Recogida", address: b.mode === "Domicilio" ? str(b.address, 140) : "",
    pay: PAYS.includes(b.pay) ? b.pay : PAYS[0], payStatus: "Pendiente", notes: str(b.notes, 200),
    status: STATUS[0], consentData: true, consentPromo: !!b.consentPromo, adminNotes: ""
  };
  await writeJSON(`orders/${code}.json`, o);
  return json(o, 201);
}

export async function PATCH(request) {
  if (!isAdmin(request)) return json({ error: "No autorizado" }, 401);
  const b = await request.json().catch(() => null);
  if (!b || !CODE.test(b.code || "")) return json({ error: "Código inválido" }, 400);
  const o = await readJSON(`orders/${b.code}.json`).catch(() => null);
  if (!o) return json({ error: "No existe" }, 404);
  const p = b.patch || {};
  if (STATUS.includes(p.status)) o.status = p.status;
  if (["Pendiente", "Pagado"].includes(p.payStatus)) o.payStatus = p.payStatus;
  if (typeof p.adminNotes === "string") o.adminNotes = str(p.adminNotes, 400);
  await writeJSON(`orders/${o.code}.json`, o);
  return json(o);
}
