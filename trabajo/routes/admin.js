const express = require("express");
const router = express.Router();
const { pedidosPendientesDeVerificacion, buscarPedido, actualizarPedido } = require("../data/store");
const { layout, escapeHtml, formatoCLP } = require("../lib/layout");

// Cambia esta clave por una propia antes de usar la app.
// Idealmente, muévela a una variable de entorno: process.env.ADMIN_PASSWORD
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "cambia-esta-clave-admin";

function requiereAdmin(req, res, next) {
  if (!req.session.esAdmin) {
    return res.redirect("/admin/login");
  }
  next();
}

router.get("/admin/login", (req, res) => {
  const error = req.query.error ? escapeHtml(req.query.error) : null;
  const body = `
    <div class="panel">
        <h2>Acceso administrador</h2>
        ${error ? `<div class="alert-error">${error}</div>` : ""}
        <form method="POST" action="/admin/login">
            <div class="campo">
                <label>Clave de administrador</label>
                <input type="password" name="clave" required>
            </div>
            <button type="submit" class="btn">Entrar</button>
        </form>
    </div>`;
  res.send(layout({ titulo: "Acceso administrador", body }));
});

router.post("/admin/login", (req, res) => {
  if (req.body.clave === ADMIN_PASSWORD) {
    req.session.esAdmin = true;
    return res.redirect("/admin/pedidos");
  }
  res.redirect(`/admin/login?error=${encodeURIComponent("Clave incorrecta.")}`);
});

router.post("/admin/logout", (req, res) => {
  req.session.esAdmin = false;
  res.redirect("/admin/login");
});

// ------------------------------------------------------------------
// Listado de transferencias pendientes de verificar
// ------------------------------------------------------------------
router.get("/admin/pedidos", requiereAdmin, async (req, res) => {
  const pendientes = await pedidosPendientesDeVerificacion();

  const filas = pendientes
    .map((p) => {
      const comp = p.comprobante;
      return `
        <div class="panel panel-ancho" style="margin-bottom:16px;">
            <p><strong>Pedido #${p.id}</strong> — ${formatoCLP(p.total)}</p>
            <p class="detalles">Cliente: ${escapeHtml(p.nombreContacto)} — ${escapeHtml(p.telefono)}</p>
            <p class="detalles">Dirección: ${escapeHtml(p.direccion)}</p>
            ${
              comp
                ? `<p class="detalles">Comprobante: N° ${escapeHtml(comp.numeroComprobante)} desde ${escapeHtml(comp.bancoOrigen)}, a nombre de ${escapeHtml(comp.titularOrigen)}</p>`
                : `<p class="detalles" style="color:var(--gray);">El cliente aún no ha enviado el número de comprobante.</p>`
            }
            <div style="display:flex; gap:10px; margin-top:12px;">
                <form method="POST" action="/admin/pedidos/${p.id}/verificar">
                    <button type="submit" class="btn" style="background:var(--secondary); width:auto; padding: 10px 18px;">✔ Marcar como pagado</button>
                </form>
                <form method="POST" action="/admin/pedidos/${p.id}/rechazar">
                    <button type="submit" class="btn" style="background:#EF4444; width:auto; padding: 10px 18px;">✘ Rechazar</button>
                </form>
            </div>
        </div>`;
    })
    .join("\n");

  const body = `
    <header class="encabezado">
        <h1>🧾 Transferencias pendientes de verificar</h1>
    </header>
    <form method="POST" action="/admin/logout" style="max-width:800px; margin: 0 auto 20px auto; text-align:right;">
        <button type="submit" class="link-eliminar" style="color: var(--gray);">Cerrar sesión de administrador</button>
    </form>
    ${
      pendientes.length === 0
        ? `<div class="panel panel-ancho"><p style="text-align:center; color: var(--gray);">No hay transferencias pendientes por verificar.</p></div>`
        : filas
    }
  `;

  res.send(layout({ titulo: "Panel administrador", body }));
});

router.post("/admin/pedidos/:id/verificar", requiereAdmin, async (req, res) => {
  const pedido = await buscarPedido(req.params.id);
  if (pedido) {
    await actualizarPedido(pedido.id, { estado: "Pagado — transferencia verificada" });
  }
  res.redirect("/admin/pedidos");
});

router.post("/admin/pedidos/:id/rechazar", requiereAdmin, async (req, res) => {
  const pedido = await buscarPedido(req.params.id);
  if (pedido) {
    await actualizarPedido(pedido.id, { estado: "Transferencia rechazada — no coincide el comprobante" });
  }
  res.redirect("/admin/pedidos");
});

module.exports = router;
