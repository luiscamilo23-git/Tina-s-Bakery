import { json, isAdmin, getProducts, writeJSON, del, CATS, str } from "./_lib.js";

export async function GET() {
  try { return json(await getProducts()); } catch (e) { return json({ error: "No se pudieron leer los productos" }, 500); }
}

export async function POST(request) {
  if (!isAdmin(request)) return json({ error: "No autorizado" }, 401);
  const p = await request.json().catch(() => null);
  if (!p || !/^[a-z0-9-]{1,60}$/.test(p.id || "") || !p.name) return json({ error: "Producto inválido" }, 400);
  const img = typeof p.img === "string" && (/^img\/[\w.-]+$/.test(p.img) || /^data:image\/(png|jpe?g|webp|gif);base64,[\w+/=]+$/.test(p.img)) && p.img.length < 900000 ? p.img : "img/logo.jpg";
  const clean = {
    id: p.id, name: str(p.name, 80), cat: CATS.includes(p.cat) ? p.cat : CATS[0],
    price: Math.max(0, Math.round(Number(p.price) || 0)), desc: str(p.desc, 600), alias: str(p.alias, 120),
    img, available: p.available !== false, order: Number(p.order) || Date.now()
  };
  await writeJSON(`products/${clean.id}.json`, clean);
  return json(clean);
}

export async function DELETE(request) {
  if (!isAdmin(request)) return json({ error: "No autorizado" }, 401);
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^[a-z0-9-]{1,60}$/.test(id)) return json({ error: "id inválido" }, 400);
  await del(`products/${id}.json`).catch(() => {});
  return json({ ok: true });
}
