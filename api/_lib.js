import { put, get, list, del } from "@vercel/blob";

export const STATUS = ["Pendiente de revisión","Confirmado","En preparación","Listo para entregar","Entregado","Rechazado o cancelado"];
export const PAYS = ["Nequi","Daviplata","Transferencia Bancolombia","Efectivo contra entrega"];
export const CATS = ["Tortas","Alfajores","Kits especiales","Temporada y fechas especiales"];

export const DEFAULT_PRODUCTS = [
 {id:"choco-crunch",name:"Choco Crunch Cake",cat:"Tortas",price:10000,img:"img/choco-crunch.jpg",available:true,order:1,alias:"torta chocolate crunchy",desc:"Bizcocho de chocolate con ganache y crocante de chocolate encima."},
 {id:"alfajor-milo",name:"Alfajor de Milo",cat:"Alfajores",price:5000,img:"img/alfajor.jpg",available:true,order:2,alias:"alfajores",desc:"Galletas suaves rellenas de arequipe y espolvoreadas con Milo. Precio por unidad."},
 {id:"birthday-box",name:"The Birthday Box",cat:"Kits especiales",price:35000,img:"img/birthday-box.jpg",available:true,order:3,alias:"caja cumple",desc:"Torta de chocolate individual cuchareable con topping crunchy, 3 alfajores de Milo con las letras HBD, 3 velas doradas y tarjeta de cumpleaños, en empaque premium."},
 {id:"signature-cake",name:"Signatures Birthday Cake",cat:"Kits especiales",price:65000,img:"img/signature-cake.jpg",available:true,order:4,alias:"signature torta grande",desc:"Torta Chocolate Crunchy para 6 personas, decorada con frambuesas frescas, 3 velas doradas, letrero «Happy Birthday» y tarjeta personalizada, en empaque premium."},
 {id:"christmas-box",name:"Christmas Box",cat:"Temporada y fechas especiales",price:60000,img:"img/christmas.jpg",available:true,order:5,alias:"navidad navideña",desc:"Mini tortas de chocolate Crunchy y alfajores de Milo en forma de arbolitos navideños, con tarjeta especial y un pequeño adorno de Navidad, en caja navideña."},
 {id:"valentine-box",name:"Valentine's Box",cat:"Temporada y fechas especiales",price:45000,img:"img/valentine.jpg",available:true,order:6,alias:"valentin amor corazon",desc:"4 alfajores de Milo en forma de corazón, 2 brownies de Milo, mix de fresas, arándanos y frambuesas, flores comestibles y tarjeta personalizada, en empaque vinotinto con lazo."}
];

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export function isAdmin(request) {
  const pass = process.env.ADMIN_PASSWORD;
  const got = request.headers.get("x-admin-key") || "";
  return !!pass && got === pass;
}

export async function readJSON(pathname) {
  const r = await get(pathname, { access: "private", useCache: false });
  if (!r || !r.stream) return null;
  return JSON.parse(await new Response(r.stream).text());
}
export async function writeJSON(pathname, data) {
  await put(pathname, JSON.stringify(data), { access: "private", allowOverwrite: true, addRandomSuffix: false, contentType: "application/json" });
}
export async function listAll(prefix) {
  const out = []; let cursor;
  do { const r = await list({ prefix, cursor, limit: 1000 }); out.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined; } while (cursor);
  return out;
}
export { del };

export async function getProducts() {
  const blobs = await listAll("products/");
  if (!blobs.length) {
    await Promise.all(DEFAULT_PRODUCTS.map(p => writeJSON(`products/${p.id}.json`, p)));
    return DEFAULT_PRODUCTS;
  }
  const ps = await Promise.all(blobs.map(b => readJSON(b.pathname).catch(() => null)));
  return ps.filter(Boolean).sort((a, b) => (a.order || 0) - (b.order || 0));
}

export const str = (v, max) => String(v ?? "").slice(0, max);
