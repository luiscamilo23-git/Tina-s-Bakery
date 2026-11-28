# Tina's Bakery · Pedidos por WhatsApp

Simulación de WhatsApp para Tina's Bakery: **Tina**, la agente, atiende a cada cliente, envía el catálogo, toma el pedido y el método de pago, y el pedido llega a un panel interno donde Sara y Martina lo gestionan.

## Páginas

| Ruta | Qué muestra |
|------|-------------|
| `/` | Simulación completa (WhatsApp del cliente + WhatsApp Business) y panel interno |
| `/pedir` | **Solo el WhatsApp del cliente.** Este es el enlace que se comparte |

Cada persona que abre `/pedir` tiene su propio chat. En el panel (pestaña **Chats**) aparecen todas las conversaciones, y Sara o Martina pueden responder a mano.

## Desplegar en Vercel

1. En vercel.com: **Add New → Project** → importa este repositorio (sin configuración extra).
2. En el proyecto: **Storage → Create → Blob**, acceso **Private**, y conéctalo al proyecto (crea `BLOB_READ_WRITE_TOKEN`).
3. En **Settings → Environment Variables** agrega:
   - `ADMIN_PASSWORD` = la clave del panel (elígela tú; no la escribas en el repositorio)
   - `ADMIN_USER` = `tinas` (opcional; es el valor por defecto)
4. **Deployments → Redeploy** para que tome las variables.

Sin el Blob la página igual funciona, pero en modo local: cada navegador guarda solo sus datos.

## Estructura

- `index.html`: la aplicación (chat, agente y panel)
- `api/products.js`: catálogo (lectura pública, edición solo con la clave)
- `api/orders.js`: pedidos (crear: público; ver y cambiar estado: solo con la clave)
- `api/chats.js`: un chat por cliente y las respuestas del equipo
- `api/login.js`: verificación de la clave del panel
- `img/`: fotos de los productos y logo
