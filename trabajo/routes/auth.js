const express = require("express");
const router = express.Router();
const {
  crearUsuario,
  encontrarUsuarioPorEmail,
  verificarPassword,
} = require("../data/store");
const { layout, escapeHtml } = require("../lib/layout");
const { contarItemsCarrito } = require("./carrito");

router.get("/login", (req, res) => {
  const error = req.query.error ? escapeHtml(req.query.error) : null;
  const redirigirA = req.query.redirect ? escapeHtml(req.query.redirect) : "/";

  const body = `
    <div class="panel">
        <h2>Iniciar sesión</h2>
        ${error ? `<div class="alert-error">${error}</div>` : ""}
        <form method="POST" action="/login">
            <input type="hidden" name="redirect" value="${redirigirA}">
            <div class="campo">
                <label>Correo electrónico</label>
                <input type="email" name="email" required placeholder="tucorreo@ejemplo.com">
            </div>
            <div class="campo">
                <label>Contraseña</label>
                <input type="password" name="password" required placeholder="••••••••">
            </div>
            <button type="submit" class="btn">Entrar</button>
        </form>
        <p style="text-align:center; margin-top:16px; font-size:0.85em; color: var(--gray);">
            ¿No tienes cuenta? <a href="/registro" style="color: var(--primary); font-weight:700;">Regístrate aquí</a>
        </p>
    </div>`;

  res.send(
    layout({
      titulo: "Iniciar sesión",
      usuario: req.session.usuario,
      cartCount: contarItemsCarrito(req),
      body,
    })
  );
});

router.post("/login", async (req, res) => {
  const { email, password, redirect } = req.body;

  try {
    const usuario = await encontrarUsuarioPorEmail(email || "");

    if (!usuario || !verificarPassword(password || "", usuario.salt, usuario.hash)) {
      return res.redirect(
        `/login?error=${encodeURIComponent("Correo o contraseña incorrectos.")}`
      );
    }

    req.session.usuario = { id: usuario.id, nombre: usuario.nombre, email: usuario.email };
    res.redirect(redirect && redirect.startsWith("/") ? redirect : "/");
  } catch (e) {
    res.redirect(
      `/login?error=${encodeURIComponent("No se pudo conectar a la base de datos. Intenta más tarde.")}`
    );
  }
});

router.get("/registro", (req, res) => {
  const error = req.query.error ? escapeHtml(req.query.error) : null;

  const body = `
    <div class="panel">
        <h2>Crear cuenta</h2>
        ${error ? `<div class="alert-error">${error}</div>` : ""}
        <form method="POST" action="/registro">
            <div class="campo">
                <label>Nombre completo</label>
                <input type="text" name="nombre" required placeholder="Juan Pérez">
            </div>
            <div class="campo">
                <label>Correo electrónico</label>
                <input type="email" name="email" required placeholder="tucorreo@ejemplo.com">
            </div>
            <div class="campo">
                <label>Contraseña</label>
                <input type="password" name="password" required minlength="6" placeholder="Mínimo 6 caracteres">
            </div>
            <button type="submit" class="btn">Crear cuenta</button>
        </form>
        <p style="text-align:center; margin-top:16px; font-size:0.85em; color: var(--gray);">
            ¿Ya tienes cuenta? <a href="/login" style="color: var(--primary); font-weight:700;">Inicia sesión</a>
        </p>
    </div>`;

  res.send(
    layout({
      titulo: "Crear cuenta",
      usuario: req.session.usuario,
      cartCount: contarItemsCarrito(req),
      body,
    })
  );
});

router.post("/registro", async (req, res) => {
  const { nombre, email, password } = req.body;

  if (!nombre || !email || !password || password.length < 6) {
    return res.redirect(
      `/registro?error=${encodeURIComponent(
        "Completa todos los campos. La contraseña debe tener al menos 6 caracteres."
      )}`
    );
  }

  try {
    const usuario = await crearUsuario(nombre, email, password);
    req.session.usuario = { id: usuario.id, nombre: usuario.nombre, email: usuario.email };
    res.redirect("/");
  } catch (e) {
    res.redirect(`/registro?error=${encodeURIComponent(e.message)}`);
  }
});

router.post("/logout", (req, res) => {
  req.session.usuario = null;
  res.redirect("/");
});

module.exports = router;
