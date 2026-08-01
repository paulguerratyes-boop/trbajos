const express = require("express");
const router = express.Router();
const { crearPedido, buscarPedido, actualizarPedido } = require("../data/store");
const { layout, escapeHtml, formatoCLP } = require("../lib/layout");
const { crearTransaccionWebpay } = require("../lib/webpay");
const {
  itemsConDetalle,
  totalCarrito,
  contarItemsCarrito,
} = require("./carrito");

// Datos bancarios de la tienda para la opción de transferencia.
// Reemplaza esto por los datos reales de tu cuenta bancaria.
const DATOS_BANCARIOS = {
  banco: "Banco Estado",
  tipoCuenta: "Cuenta Corriente",
  numeroCuenta: "000-0-000000-0",
  titular: "Tienda Oficial Exclusiva SpA",
  rut: "76.000.000-0",
  email: "pagos@tutienda.cl",
};

function requiereLogin(req, res, next) {
  if (!req.session.usuario) {
    return res.redirect(`/login?redirect=${encodeURIComponent(req.originalUrl)}`);
  }
  next();
}

// ------------------------------------------------------------------
// GET /checkout — datos de entrega + elegir método de pago
// ------------------------------------------------------------------
router.get("/checkout", requiereLogin, (req, res) => {
  const items = itemsConDetalle(req);
  const total = totalCarrito(req);

  if (items.length === 0) {
    return res.redirect("/carrito");
  }

  const body = `
    <header class="encabezado">
        <h1>💳 Finalizar compra</h1>
        <p>Total a pagar: <strong>${formatoCLP(total)}</strong></p>
    </header>
    <div class="panel panel-ancho">
        <form method="POST" action="/checkout">
            <div class="campo">
                <label>Nombre de quien recibe</label>
                <input type="text" name="nombreContacto" required placeholder="Nombre y apellido">
            </div>
            <div class="campo">
                <label>Teléfono de contacto</label>
                <input type="tel" name="telefono" required placeholder="+56 9 1234 5678">
            </div>
            <div class="campo">
                <label>Dirección de entrega</label>
                <input type="text" name="direccion" required placeholder="Calle, número, comuna, ciudad">
            </div>
            <h3 style="margin: 20px 0 12px 0; font-size:1.05em;">Elige tu método de pago</h3>
            <div class="opciones-pago">
                <label class="opcion-pago">
                    <input type="radio" name="metodo" value="webpay" required>
                    <span class="icono"><i class="fas fa-credit-card"></i></span>
                    <span class="texto"><strong>Tarjeta (Webpay Plus)</strong><span>Débito o crédito, procesado por Transbank</span></span>
                </label>
                <label class="opcion-pago">
                    <input type="radio" name="metodo" value="transferencia" required>
                    <span class="icono"><i class="fas fa-money-bill-transfer"></i></span>
                    <span class="texto"><strong>Transferencia bancaria</strong><span>Transfieres y verificamos tu pago antes de despachar</span></span>
                </label>
                <label class="opcion-pago">
                    <input type="radio" name="metodo" value="contra_entrega" required>
                    <span class="icono"><i class="fas fa-truck"></i></span>
                    <span class="texto"><strong>Pago contra entrega</strong><span>Pagas en efectivo o con tarjeta cuando recibas tu pedido</span></span>
                </label>
            </div>
            <button type="submit" class="btn">Continuar</button>
        </form>
    </div>
  `;

  res.send(
    layout({
      titulo: "Finalizar compra",
      usuario: req.session.usuario,
      cartCount: contarItemsCarrito(req),
      body,
    })
  );
});

// ------------------------------------------------------------------
// POST /checkout — crea el pedido y sigue el flujo según el método
// ------------------------------------------------------------------
router.post("/checkout", requiereLogin, async (req, res) => {
  const { nombreContacto, telefono, direccion, metodo } = req.body;
  const items = itemsConDetalle(req);
  const total = totalCarrito(req);

  if (items.length === 0) return res.redirect("/carrito");
  if (!nombreContacto || !telefono || !direccion || !metodo) {
    return res.redirect("/checkout");
  }

  const datosEntrega = { nombreContacto, telefono, direccion };

  // ---------------- CONTRA ENTREGA ----------------
  if (metodo === "contra_entrega") {
    const pedido = await crearPedido({
      usuarioId: req.session.usuario.id,
      items,
      total,
      ...datosEntrega,
      metodoPago: "Contra entrega",
      estado: "Confirmado — se cobra en la puerta al recibir",
    });
    req.session.carrito = {};
    return res.redirect(`/checkout/confirmacion/${pedido.id}`);
  }

  // ---------------- TRANSFERENCIA BANCARIA ----------------
  if (metodo === "transferencia") {
    const pedido = await crearPedido({
      usuarioId: req.session.usuario.id,
      items,
      total,
      ...datosEntrega,
      metodoPago: "Transferencia bancaria",
      estado: "Pendiente de verificación (transferencia)",
      comprobante: null,
    });
    req.session.carrito = {};
    return res.redirect(`/checkout/transferencia/${pedido.id}`);
  }

  // ---------------- WEBPAY PLUS (real, ambiente de integración) ----------------
  if (metodo === "webpay") {
    const pedido = await crearPedido({
      usuarioId: req.session.usuario.id,
      items,
      total,
      ...datosEntrega,
      metodoPago: "Webpay Plus",
      estado: "Pendiente de pago (Webpay)",
    });

    try {
      const baseUrl = `${req.protocol}://${req.get("host")}`;
      const buyOrder = `pedido-${pedido.id}`;
      const sessionId = `sesion-${req.session.usuario.id}-${Date.now()}`;
      const returnUrl = `${baseUrl}/webpay/retorno`;

      const transaccion = crearTransaccionWebpay();
      const respuesta = await transaccion.create(buyOrder, sessionId, total, returnUrl);

      // Guardamos el token para poder ubicar el pedido cuando Transbank
      // redirija de vuelta al cliente.
      await actualizarPedido(pedido.id, { webpayToken: respuesta.token });

      // Transbank exige redirigir al navegador del cliente con un POST
      // (no un GET) a la URL que devuelve, enviando el token en el campo
      // `token_ws`. Por eso se genera un formulario que se auto-envía.
      const body = `
        <header class="encabezado">
            <h1>Redirigiendo a Webpay...</h1>
            <p>No cierres esta ventana.</p>
        </header>
        <div class="webpay-box">
            <div class="webpay-logo">WebPay <span style="font-weight:400;">Plus</span></div>
            <p style="color: var(--gray); margin: 14px 0; font-size:0.9em;">Te estamos llevando a la página segura de pago...</p>
            <form id="form-webpay" method="POST" action="${escapeHtml(respuesta.url)}">
                <input type="hidden" name="token_ws" value="${escapeHtml(respuesta.token)}">
            </form>
        </div>
        <script>document.getElementById('form-webpay').submit();</script>
      `;

      return res.send(
        layout({
          titulo: "Redirigiendo a Webpay",
          usuario: req.session.usuario,
          cartCount: contarItemsCarrito(req),
          body,
        })
      );
    } catch (err) {
      await actualizarPedido(pedido.id, { estado: `Error al iniciar Webpay: ${err.message}` });
      return res.redirect(`/checkout/confirmacion/${pedido.id}`);
    }
  }

  res.redirect("/checkout");
});

// ------------------------------------------------------------------
// TRANSFERENCIA — muestra los datos bancarios y recibe el comprobante
// ------------------------------------------------------------------
router.get("/checkout/transferencia/:id", requiereLogin, async (req, res) => {
  const pedido = await buscarPedido(req.params.id);
  if (!pedido) return res.redirect("/");

  const body = `
    <header class="encabezado">
        <h1>🏦 Transferencia bancaria</h1>
        <p>Pedido #${pedido.id} — Total: <strong>${formatoCLP(pedido.total)}</strong></p>
    </header>
    <div class="panel panel-ancho">
        <div class="alert-info">Realiza la transferencia con estos datos y luego cuéntanos el número de comprobante para que verifiquemos tu pago.</div>
        <div style="background:#F1F5F9; border-radius: 12px; padding: 18px; margin-bottom: 20px; font-size: 0.9em;">
            <p><strong>Banco:</strong> ${escapeHtml(DATOS_BANCARIOS.banco)}</p>
            <p><strong>Tipo de cuenta:</strong> ${escapeHtml(DATOS_BANCARIOS.tipoCuenta)}</p>
            <p><strong>N° de cuenta:</strong> ${escapeHtml(DATOS_BANCARIOS.numeroCuenta)}</p>
            <p><strong>Titular:</strong> ${escapeHtml(DATOS_BANCARIOS.titular)}</p>
            <p><strong>RUT:</strong> ${escapeHtml(DATOS_BANCARIOS.rut)}</p>
            <p><strong>Email para enviar comprobante:</strong> ${escapeHtml(DATOS_BANCARIOS.email)}</p>
            <p style="margin-top:8px;"><strong>Monto a transferir:</strong> ${formatoCLP(pedido.total)}</p>
        </div>
        <form method="POST" action="/checkout/transferencia/${pedido.id}">
            <div class="campo">
                <label>Banco desde el que transferiste</label>
                <input type="text" name="bancoOrigen" required placeholder="Ej: Banco de Chile">
            </div>
            <div class="campo">
                <label>N° de comprobante / operación</label>
                <input type="text" name="numeroComprobante" required placeholder="Ej: 123456789">
            </div>
            <div class="campo">
                <label>Nombre del titular que transfirió</label>
                <input type="text" name="titularOrigen" required placeholder="Nombre completo">
            </div>
            <button type="submit" class="btn">Enviar comprobante para verificación</button>
        </form>
    </div>
  `;

  res.send(
    layout({
      titulo: "Transferencia bancaria",
      usuario: req.session.usuario,
      cartCount: 0,
      body,
    })
  );
});

router.post("/checkout/transferencia/:id", requiereLogin, async (req, res) => {
  const pedido = await buscarPedido(req.params.id);
  if (!pedido) return res.redirect("/");

  const { bancoOrigen, numeroComprobante, titularOrigen } = req.body;
  if (!bancoOrigen || !numeroComprobante || !titularOrigen) {
    return res.redirect(`/checkout/transferencia/${pedido.id}`);
  }

  await actualizarPedido(pedido.id, {
    comprobante: { bancoOrigen, numeroComprobante, titularOrigen },
    estado: "Pendiente de verificación (transferencia)",
  });

  res.redirect(`/checkout/confirmacion/${pedido.id}`);
});

// ------------------------------------------------------------------
// WEBPAY — retorno desde Transbank (Transbank puede llamar por GET o POST)
// ------------------------------------------------------------------
router.all("/webpay/retorno", async (req, res) => {
  const datos = { ...req.query, ...req.body };
  const tokenWs = datos.token_ws;
  const tokenRechazo = datos.TBK_TOKEN;
  const ordenRechazo = datos.TBK_ORDEN_COMPRA;

  // Caso: el usuario canceló el pago antes de completarlo en Webpay.
  if (!tokenWs && tokenRechazo) {
    const idPedido = ordenRechazo ? ordenRechazo.replace("pedido-", "") : null;
    const pedido = idPedido ? await buscarPedido(idPedido) : null;
    if (pedido) {
      await actualizarPedido(pedido.id, { estado: "Pago cancelado por el cliente en Webpay" });
      return res.redirect(`/checkout/confirmacion/${pedido.id}`);
    }
    return res.redirect("/carrito");
  }

  if (!tokenWs) {
    return res.redirect("/carrito");
  }

  try {
    const transaccion = crearTransaccionWebpay();
    const resultado = await transaccion.commit(tokenWs);

    const idPedido = resultado.buyOrder ? resultado.buyOrder.replace("pedido-", "") : null;
    const pedido = idPedido ? await buscarPedido(idPedido) : null;
    if (!pedido) return res.redirect("/");

    const aprobado =
      resultado.status === "AUTHORIZED" && resultado.responseCode === 0;

    await actualizarPedido(pedido.id, {
      estado: aprobado
        ? "Pagado con Webpay Plus"
        : `Pago rechazado por Webpay (código ${resultado.responseCode})`,
      webpayDetalle: {
        autorizacion: resultado.authorizationCode,
        tarjeta: resultado.cardDetail ? resultado.cardDetail.cardNumber : null,
        tipoPago: resultado.paymentTypeCode,
        fecha: resultado.transactionDate,
      },
    });

    return res.redirect(`/checkout/confirmacion/${pedido.id}`);
  } catch (err) {
    return res.send(
      layout({
        titulo: "Error con Webpay",
        usuario: req.session.usuario,
        cartCount: 0,
        body: `<div class="panel"><div class="alert-error">Ocurrió un error confirmando el pago con Webpay: ${escapeHtml(
          err.message
        )}</div><a href="/carrito" class="btn btn-secundario">Volver al carrito</a></div>`,
      })
    );
  }
});

// ------------------------------------------------------------------
// CONFIRMACIÓN
// ------------------------------------------------------------------
router.get("/checkout/confirmacion/:id", requiereLogin, async (req, res) => {
  const pedido = await buscarPedido(req.params.id);
  if (!pedido) return res.redirect("/");

  const filas = pedido.items
    .map(
      (item) => `
        <div class="fila-carrito">
            <img src="${escapeHtml(item.producto.imgUrl)}" alt="${escapeHtml(item.producto.nombre)}">
            <div class="info">
                <h3>${escapeHtml(item.producto.nombre)}</h3>
                <p class="detalles">Cantidad: ${item.cantidad}</p>
            </div>
            <div class="precio-linea">${formatoCLP(item.subtotal)}</div>
        </div>`
    )
    .join("\n");

  const esEstadoOk =
    pedido.estado.includes("Pagado") || pedido.estado.includes("Confirmado");
  const esEstadoPendiente = pedido.estado.includes("Pendiente");

  const body = `
    <header class="encabezado">
        <h1>${esEstadoOk ? "✅" : esEstadoPendiente ? "⏳" : "⚠️"} Pedido #${pedido.id}</h1>
    </header>
    <div class="panel panel-ancho">
        <div class="${esEstadoOk ? "alert-ok" : esEstadoPendiente ? "alert-info" : "alert-error"}">Estado: ${escapeHtml(pedido.estado)}</div>
        <p class="detalles"><strong>Método de pago:</strong> ${escapeHtml(pedido.metodoPago)}</p>
        <p class="detalles"><strong>Entrega a:</strong> ${escapeHtml(pedido.nombreContacto)} — ${escapeHtml(pedido.telefono)}</p>
        <p class="detalles" style="margin-bottom:16px;"><strong>Dirección:</strong> ${escapeHtml(pedido.direccion)}</p>
        ${filas}
        <div class="resumen-total">
            <span>Total</span>
            <span>${formatoCLP(pedido.total)}</span>
        </div>
        <a href="/" class="btn btn-secundario">Volver al catálogo</a>
    </div>
  `;

  res.send(
    layout({
      titulo: "Pedido confirmado",
      usuario: req.session.usuario,
      cartCount: contarItemsCarrito(req),
      body,
    })
  );
});

module.exports = router;
