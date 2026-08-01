const express = require("express");
const router = express.Router();
const { buscarProducto } = require("../data/store");
const { layout, escapeHtml, formatoCLP } = require("../lib/layout");

// El carrito vive en la sesión: { productoId: cantidad }
function obtenerCarrito(req) {
  if (!req.session.carrito) req.session.carrito = {};
  return req.session.carrito;
}

function contarItemsCarrito(req) {
  const carrito = req.session.carrito || {};
  return Object.values(carrito).reduce((total, cant) => total + cant, 0);
}

function itemsConDetalle(req) {
  const carrito = obtenerCarrito(req);
  return Object.entries(carrito)
    .map(([productoId, cantidad]) => {
      const producto = buscarProducto(productoId);
      if (!producto) return null;
      return { producto, cantidad, subtotal: producto.oferta * cantidad };
    })
    .filter(Boolean);
}

function totalCarrito(req) {
  return itemsConDetalle(req).reduce((total, item) => total + item.subtotal, 0);
}

router.post("/carrito/agregar", (req, res) => {
  const { productoId } = req.body;
  const producto = buscarProducto(productoId);
  if (!producto) return res.redirect("/");

  const carrito = obtenerCarrito(req);
  carrito[productoId] = (carrito[productoId] || 0) + 1;
  res.redirect("/carrito");
});

router.post("/carrito/actualizar", (req, res) => {
  const { productoId, cantidad } = req.body;
  const carrito = obtenerCarrito(req);
  const cant = Math.max(1, parseInt(cantidad, 10) || 1);
  if (carrito[productoId] !== undefined) {
    carrito[productoId] = cant;
  }
  res.redirect("/carrito");
});

router.post("/carrito/eliminar", (req, res) => {
  const { productoId } = req.body;
  const carrito = obtenerCarrito(req);
  delete carrito[productoId];
  res.redirect("/carrito");
});

router.get("/carrito", (req, res) => {
  const items = itemsConDetalle(req);
  const total = totalCarrito(req);

  const filas = items
    .map(
      (item) => `
        <div class="fila-carrito">
            <img src="${escapeHtml(item.producto.imgUrl)}" alt="${escapeHtml(item.producto.nombre)}">
            <div class="info">
                <h3>${escapeHtml(item.producto.nombre)}</h3>
                <p class="detalles">${formatoCLP(item.producto.oferta)} c/u</p>
                <form method="POST" action="/carrito/actualizar" class="cantidad-form">
                    <input type="hidden" name="productoId" value="${item.producto.id}">
                    <label style="font-weight:400;">Cant.</label>
                    <input type="number" name="cantidad" min="1" value="${item.cantidad}">
                    <button type="submit" class="link-eliminar" style="color: var(--dark);">Actualizar</button>
                </form>
                <form method="POST" action="/carrito/eliminar" style="margin-top:4px;">
                    <input type="hidden" name="productoId" value="${item.producto.id}">
                    <button type="submit" class="link-eliminar">Eliminar</button>
                </form>
            </div>
            <div class="precio-linea">${formatoCLP(item.subtotal)}</div>
        </div>`
    )
    .join("\n");

  const body = `
    <header class="encabezado">
        <h1>🛒 Tu Carrito</h1>
    </header>
    <div class="panel panel-ancho">
        ${
          items.length === 0
            ? `<p style="text-align:center; color: var(--gray); padding: 30px 0;">Tu carrito está vacío. <a href="/" style="color: var(--primary); font-weight:700;">Ver catálogo</a></p>`
            : `
            ${filas}
            <div class="resumen-total">
                <span>Total</span>
                <span>${formatoCLP(total)}</span>
            </div>
            <a href="/checkout" class="btn">Ir a pagar</a>
            `
        }
    </div>
  `;

  res.send(
    layout({
      titulo: "Tu carrito",
      usuario: req.session.usuario,
      cartCount: contarItemsCarrito(req),
      body,
    })
  );
});

module.exports = router;
module.exports.contarItemsCarrito = contarItemsCarrito;
module.exports.itemsConDetalle = itemsConDetalle;
module.exports.totalCarrito = totalCarrito;
module.exports.obtenerCarrito = obtenerCarrito;
