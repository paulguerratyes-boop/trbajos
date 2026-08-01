const express = require("express");
const router = express.Router();
const { obtenerProductos } = require("../data/store");
const { layout, escapeHtml, formatoCLP } = require("../lib/layout");
const { contarItemsCarrito } = require("./carrito");

function renderTarjeta(p) {
  const stockHtml =
    p.stock <= 3
      ? `<div class="escasez">⚡ ¡Últimas ${p.stock} unidades disponibles!</div>`
      : `<div class="detalles" style="margin-bottom: 12px; font-size: 0.8em; color: var(--gray);">Stock disponible: ${p.stock} unidades</div>`;

  return `
        <div class="card">
            <div>
                <div class="image-container">
                    <span class="badge-discount">-35% OFF</span>
                    <img src="${escapeHtml(p.imgUrl)}" alt="${escapeHtml(p.nombre)}">
                </div>
                <span class="badge-categoria">${escapeHtml(p.categoria)}</span>
                <h2 class="titulo">${escapeHtml(p.nombre)}</h2>
                <p class="descripcion">${escapeHtml(p.descripcion)}</p>
                <p class="detalles">Color: <strong>${escapeHtml(p.color)}</strong> | Ajuste: <strong>${escapeHtml(p.ajuste)}</strong></p>
            </div>
            <div>
                <div class="precios">
                    <span class="precio-original">${formatoCLP(p.precio)}</span>
                    <span class="precio-final">${formatoCLP(p.oferta)}</span>
                </div>
                ${stockHtml}
                <form method="POST" action="/carrito/agregar">
                    <input type="hidden" name="productoId" value="${p.id}">
                    <button type="submit" class="btn">
                        <i class="fas fa-shopping-cart"></i> Agregar al carrito
                    </button>
                </form>
            </div>
        </div>`;
}

router.get("/", (req, res) => {
  const tarjetas = obtenerProductos().map(renderTarjeta).join("\n");

  const body = `
    <div class="urgency-banner">
        <span>🔥 ¡ALTA DEMANDA!</span> 14 personas están viendo esta colección exclusiva de gorras ahora mismo.
    </div>
    <header class="encabezado">
        <h1>🧢 Catálogo Exclusivo - Store Oficial</h1>
        <p>Modelos variados y exclusivos — Precio único de oferta: <strong>${formatoCLP(21990)}</strong> cada una</p>
    </header>
    <div class="grid">
        ${tarjetas}
    </div>
  `;

  res.send(
    layout({
      titulo: "Catálogo",
      usuario: req.session.usuario,
      cartCount: contarItemsCarrito(req),
      body,
    })
  );
});

module.exports = router;
