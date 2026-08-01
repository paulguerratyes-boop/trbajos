const crypto = require("crypto");
const { ejecutar, crearTablaSiNoExiste, oracledb } = require("./db");

// ==============================================================================
// CATÁLOGO DE PRODUCTOS
// Se siembra en la BD una sola vez y luego se cachea en memoria (los productos
// casi no cambian, así el catálogo se sirve rápido sin ir a la BD en cada visita).
// ==============================================================================
let productosCache = [];

function obtenerProductos() {
  return productosCache;
}

function buscarProducto(id) {
  return productosCache.find((p) => p.id === Number(id));
}

const CATALOGO_SEMILLA = [
  {
    nombre: "Gorra Estilo Urbano NY Crema Bordado Azul",
    descripcion: "Diseño exclusivo en tono crema con detalles bordados en relieve azul oscuro.",
    color: "Crema / Azul",
    ajuste: "Ajustable",
    precio: 33990,
    oferta: 21990,
    stock: 5,
    imgUrl: "/static/imagenes/gorra-crema-azul.jpeg",
  },
  {
    nombre: "Gorra Full Black Total Negro Edición Especial",
    descripcion: "Diseño sobrio y elegante totalmente en negro con acabados texturizados de alta calidad.",
    color: "Negro Total",
    ajuste: "Ajustable",
    precio: 33990,
    oferta: 21990,
    stock: 3,
    imgUrl: "/static/imagenes/gorra-negro-total.jpeg",
  },
  {
    nombre: "Gorra Urbana Estilo Chicago & Boston Black",
    descripcion: "Modelos urbanos de alta gama con bordados detallados y excelente comodidad.",
    color: "Negro / Blanco",
    ajuste: "Ajustable",
    precio: 33990,
    oferta: 21990,
    stock: 7,
    imgUrl: "/static/imagenes/gorra-chicago-boston.jpeg",
  },
  {
    nombre: "Gorra New York Legend Parche & Cruces",
    descripcion: "Estilo alternativo y urbano con detalles de parches conmemorativos y cruces bordadas.",
    color: "Negro Custom",
    ajuste: "Ajustable",
    precio: 33990,
    oferta: 21990,
    stock: 4,
    imgUrl: "/static/imagenes/gorra-ny-legend.jpeg",
  },
];

async function sembrarCatalogoSiEstaVacio() {
  const catRes = await ejecutar(
    `SELECT id FROM tienda_categorias WHERE slug = :slug`,
    { slug: "gorras-exclusivas" }
  );

  let categoriaId;
  if (catRes.rows.length === 0) {
    const ins = await ejecutar(
      `INSERT INTO tienda_categorias (nombre, slug) VALUES (:nombre, :slug) RETURNING id INTO :id`,
      {
        nombre: "Gorras Exclusivas Oficiales",
        slug: "gorras-exclusivas",
        id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
      }
    );
    categoriaId = ins.outBinds.id[0];
  } else {
    categoriaId = catRes.rows[0].ID;
  }

  const prodRes = await ejecutar(
    `SELECT COUNT(*) AS TOTAL FROM tienda_productos WHERE categoria_id = :catId`,
    { catId: categoriaId }
  );

  if (prodRes.rows[0].TOTAL === 0) {
    for (const p of CATALOGO_SEMILLA) {
      await ejecutar(
        `INSERT INTO tienda_productos
           (categoria_id, nombre, descripcion, color, ajuste, precio, precio_oferta, stock, imagen_url)
         VALUES
           (:catId, :nombre, :descripcion, :color, :ajuste, :precio, :oferta, :stock, :imgUrl)`,
        {
          catId: categoriaId,
          nombre: p.nombre,
          descripcion: p.descripcion,
          color: p.color,
          ajuste: p.ajuste,
          precio: p.precio,
          oferta: p.oferta,
          stock: p.stock,
          imgUrl: p.imgUrl,
        }
      );
    }
  }
}

async function cargarProductosDesdeDB() {
  const resultado = await ejecutar(`
    SELECT p.id, p.nombre, c.nombre AS categoria, p.descripcion, p.color, p.ajuste,
           p.precio, p.precio_oferta, p.stock, p.imagen_url
    FROM tienda_productos p
    JOIN tienda_categorias c ON p.categoria_id = c.id
    WHERE p.activo = 1
    ORDER BY p.id
  `);

  productosCache = resultado.rows.map((r) => ({
    id: r.ID,
    nombre: r.NOMBRE,
    categoria: r.CATEGORIA,
    descripcion: r.DESCRIPCION,
    color: r.COLOR,
    ajuste: r.AJUSTE,
    precio: r.PRECIO,
    oferta: r.PRECIO_OFERTA,
    stock: r.STOCK,
    imgUrl: r.IMAGEN_URL,
  }));
}

// ==============================================================================
// USUARIOS — password nunca en texto plano (scrypt con sal por usuario)
// ==============================================================================
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

function verificarPassword(password, salt, hashGuardado) {
  const hashIntento = crypto.scryptSync(password, salt, 64).toString("hex");
  const bufGuardado = Buffer.from(hashGuardado, "hex");
  const bufIntento = Buffer.from(hashIntento, "hex");
  if (bufGuardado.length !== bufIntento.length) return false;
  return crypto.timingSafeEqual(bufGuardado, bufIntento);
}

async function encontrarUsuarioPorEmail(email) {
  const resultado = await ejecutar(
    `SELECT id, nombre, email, salt, hash FROM tienda_usuarios WHERE LOWER(email) = LOWER(:email)`,
    { email }
  );
  if (resultado.rows.length === 0) return null;
  const r = resultado.rows[0];
  return { id: r.ID, nombre: r.NOMBRE, email: r.EMAIL, salt: r.SALT, hash: r.HASH };
}

async function encontrarUsuarioPorId(id) {
  const resultado = await ejecutar(
    `SELECT id, nombre, email FROM tienda_usuarios WHERE id = :id`,
    { id }
  );
  if (resultado.rows.length === 0) return null;
  const r = resultado.rows[0];
  return { id: r.ID, nombre: r.NOMBRE, email: r.EMAIL };
}

async function crearUsuario(nombre, email, password) {
  const existente = await encontrarUsuarioPorEmail(email);
  if (existente) {
    throw new Error("Ya existe una cuenta registrada con ese correo.");
  }

  const { salt, hash } = hashPassword(password);
  const resultado = await ejecutar(
    `INSERT INTO tienda_usuarios (nombre, email, salt, hash) VALUES (:nombre, :email, :salt, :hash)
     RETURNING id INTO :id`,
    {
      nombre,
      email,
      salt,
      hash,
      id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    }
  );

  const nuevoId = resultado.outBinds.id[0];
  return { id: nuevoId, nombre, email };
}

// ==============================================================================
// PEDIDOS
// ==============================================================================
function filaAPedido(r) {
  return {
    id: r.ID,
    usuarioId: r.USUARIO_ID,
    fecha: r.FECHA,
    nombreContacto: r.NOMBRE_CONTACTO,
    telefono: r.TELEFONO,
    direccion: r.DIRECCION,
    metodoPago: r.METODO_PAGO,
    estado: r.ESTADO,
    total: r.TOTAL,
    items: r.ITEMS_JSON ? JSON.parse(r.ITEMS_JSON) : [],
    webpayToken: r.WEBPAY_TOKEN,
    webpayDetalle: r.WEBPAY_DETALLE ? JSON.parse(r.WEBPAY_DETALLE) : null,
    comprobante: r.COMPROBANTE_NUMERO
      ? {
          bancoOrigen: r.COMPROBANTE_BANCO,
          numeroComprobante: r.COMPROBANTE_NUMERO,
          titularOrigen: r.COMPROBANTE_TITULAR,
        }
      : null,
  };
}

const CAMPOS_PEDIDO = `
  id, usuario_id, fecha, nombre_contacto, telefono, direccion, metodo_pago, estado, total,
  items_json, webpay_token, webpay_detalle, comprobante_banco, comprobante_numero, comprobante_titular
`;

async function buscarPedido(id) {
  const resultado = await ejecutar(
    `SELECT ${CAMPOS_PEDIDO} FROM tienda_pedidos WHERE id = :id`,
    { id }
  );
  if (resultado.rows.length === 0) return null;
  return filaAPedido(resultado.rows[0]);
}

async function crearPedido(datos) {
  const itemsJson = JSON.stringify(
    datos.items.map((it) => ({
      producto: {
        id: it.producto.id,
        nombre: it.producto.nombre,
        imgUrl: it.producto.imgUrl,
        oferta: it.producto.oferta,
      },
      cantidad: it.cantidad,
      subtotal: it.subtotal,
    }))
  );

  const resultado = await ejecutar(
    `INSERT INTO tienda_pedidos
       (usuario_id, nombre_contacto, telefono, direccion, metodo_pago, estado, total, items_json)
     VALUES
       (:usuarioId, :nombreContacto, :telefono, :direccion, :metodoPago, :estado, :total, :itemsJson)
     RETURNING id INTO :id`,
    {
      usuarioId: datos.usuarioId,
      nombreContacto: datos.nombreContacto,
      telefono: datos.telefono,
      direccion: datos.direccion,
      metodoPago: datos.metodoPago,
      estado: datos.estado,
      total: datos.total,
      itemsJson,
      id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    }
  );

  const nuevoId = resultado.outBinds.id[0];
  return buscarPedido(nuevoId);
}

async function actualizarPedido(id, cambios) {
  const sets = [];
  const binds = { id };

  if (cambios.estado !== undefined) {
    sets.push("estado = :estado");
    binds.estado = cambios.estado;
  }
  if (cambios.webpayToken !== undefined) {
    sets.push("webpay_token = :webpayToken");
    binds.webpayToken = cambios.webpayToken;
  }
  if (cambios.webpayDetalle !== undefined) {
    sets.push("webpay_detalle = :webpayDetalle");
    binds.webpayDetalle = JSON.stringify(cambios.webpayDetalle);
  }
  if (cambios.comprobante !== undefined) {
    sets.push("comprobante_banco = :compBanco", "comprobante_numero = :compNumero", "comprobante_titular = :compTitular");
    binds.compBanco = cambios.comprobante.bancoOrigen;
    binds.compNumero = cambios.comprobante.numeroComprobante;
    binds.compTitular = cambios.comprobante.titularOrigen;
  }

  if (sets.length > 0) {
    await ejecutar(`UPDATE tienda_pedidos SET ${sets.join(", ")} WHERE id = :id`, binds);
  }

  return buscarPedido(id);
}

async function pedidosPendientesDeVerificacion() {
  const resultado = await ejecutar(
    `SELECT ${CAMPOS_PEDIDO} FROM tienda_pedidos WHERE estado = :estado ORDER BY id DESC`,
    { estado: "Pendiente de verificación (transferencia)" }
  );
  return resultado.rows.map(filaAPedido);
}

// ==============================================================================
// INICIALIZACIÓN: crea las tablas si no existen y carga el catálogo
// ==============================================================================
async function inicializarBaseDeDatos() {
  await crearTablaSiNoExiste(`
    CREATE TABLE tienda_categorias (
      id NUMBER GENERATED BY DEFAULT AS IDENTITY,
      nombre VARCHAR2(100) NOT NULL,
      slug VARCHAR2(100) NOT NULL,
      CONSTRAINT pk_tienda_categorias PRIMARY KEY (id),
      CONSTRAINT uk_tienda_categorias_slug UNIQUE (slug)
    )
  `);

  await crearTablaSiNoExiste(`
    CREATE TABLE tienda_productos (
      id NUMBER GENERATED BY DEFAULT AS IDENTITY,
      categoria_id NUMBER NOT NULL,
      nombre VARCHAR2(150) NOT NULL,
      descripcion CLOB,
      color VARCHAR2(50),
      ajuste VARCHAR2(50),
      precio NUMBER(10,2) NOT NULL,
      precio_oferta NUMBER(10,2),
      stock NUMBER DEFAULT 0,
      imagen_url VARCHAR2(255),
      activo NUMBER(1) DEFAULT 1,
      CONSTRAINT pk_tienda_productos PRIMARY KEY (id),
      CONSTRAINT fk_tienda_prod_categoria FOREIGN KEY (categoria_id) REFERENCES tienda_categorias(id)
    )
  `);

  await crearTablaSiNoExiste(`
    CREATE TABLE tienda_usuarios (
      id NUMBER GENERATED BY DEFAULT AS IDENTITY,
      nombre VARCHAR2(150) NOT NULL,
      email VARCHAR2(150) NOT NULL,
      salt VARCHAR2(64) NOT NULL,
      hash VARCHAR2(255) NOT NULL,
      CONSTRAINT pk_tienda_usuarios PRIMARY KEY (id),
      CONSTRAINT uk_tienda_usuarios_email UNIQUE (email)
    )
  `);

  await crearTablaSiNoExiste(`
    CREATE TABLE tienda_pedidos (
      id NUMBER GENERATED BY DEFAULT AS IDENTITY,
      usuario_id NUMBER NOT NULL,
      fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      nombre_contacto VARCHAR2(150),
      telefono VARCHAR2(50),
      direccion VARCHAR2(255),
      metodo_pago VARCHAR2(50),
      estado VARCHAR2(150),
      total NUMBER(10,2),
      items_json CLOB,
      webpay_token VARCHAR2(255),
      webpay_detalle CLOB,
      comprobante_banco VARCHAR2(100),
      comprobante_numero VARCHAR2(100),
      comprobante_titular VARCHAR2(150),
      CONSTRAINT pk_tienda_pedidos PRIMARY KEY (id),
      CONSTRAINT fk_tienda_pedido_usuario FOREIGN KEY (usuario_id) REFERENCES tienda_usuarios(id)
    )
  `);

  await sembrarCatalogoSiEstaVacio();
  await cargarProductosDesdeDB();
}

// Catálogo de respaldo por si la BD no está disponible al arrancar,
// para que el sitio al menos muestre productos (login/carrito no funcionarán).
function usarCatalogoDeRespaldo() {
  productosCache = CATALOGO_SEMILLA.map((p, i) => ({ id: i + 1, categoria: "Gorras Exclusivas Oficiales", ...p }));
}

module.exports = {
  obtenerProductos,
  buscarProducto,
  crearUsuario,
  encontrarUsuarioPorEmail,
  encontrarUsuarioPorId,
  verificarPassword,
  crearPedido,
  buscarPedido,
  actualizarPedido,
  pedidosPendientesDeVerificacion,
  inicializarBaseDeDatos,
  usarCatalogoDeRespaldo,
};
