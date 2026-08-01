require("dotenv").config();
const express = require("express");
const path = require("path");
const session = require("express-session");
const { inicializarBaseDeDatos, usarCatalogoDeRespaldo } = require("./data/store");

const app = express();
const PORT = process.env.PORT || 5000;

// ------------------------------------------------------------------
// Middlewares base
// ------------------------------------------------------------------
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use("/static", express.static(path.join(__dirname, "static")));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "cambia-esta-clave-por-una-propia-y-segura",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 4 }, // 4 horas
  })
);

// ------------------------------------------------------------------
// Rutas
// ------------------------------------------------------------------
app.use(require("./routes/tienda"));
app.use(require("./routes/auth"));
app.use(require("./routes/carrito"));
app.use(require("./routes/checkout"));
app.use(require("./routes/admin"));

// ------------------------------------------------------------------
// Ejecución
// ------------------------------------------------------------------
(async () => {
  console.log("Conectando a la base de datos Oracle (FreeSQL)...");
  try {
    await inicializarBaseDeDatos();
    console.log("✅ Conectado a Oracle. Tablas listas y catálogo cargado.\n");
  } catch (err) {
    console.error("⚠️  No se pudo conectar a la base de datos:", err.message);
    console.error(
      "   El catálogo se mostrará con datos de respaldo, pero login, carrito y pedidos no funcionarán hasta que la BD esté disponible.\n"
    );
    usarCatalogoDeRespaldo();
  }

  app.listen(PORT, () => {
    console.log("Iniciando servidor local web...");
    console.log(`👉 Abre tu navegador e ingresa a: http://local_TiendagorrasCL:${PORT}\n`);
  });
})();
