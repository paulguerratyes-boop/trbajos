// Cambia aquí el nombre de tu tienda: se usa en la pestaña del navegador
// y junto al logo en la barra superior.
const APP_NAME = "Tienda Oficial Exclusiva";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatoCLP(numero) {
  return "$" + Number(numero).toLocaleString("es-CL");
}

const ESTILOS = `
    :root {
        --primary: #FF3366;
        --primary-hover: #E62E5C;
        --secondary: #10B981;
        --dark: #0F172A;
        --gray: #64748B;
        --light: #F8FAFC;
        --white: #FFFFFF;
        --border: #E2E8F0;
        --shadow-lg: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
        --shadow-sm: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
    }

    * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Plus Jakarta Sans', sans-serif; }
    body { background-color: var(--light); color: var(--dark); line-height: 1.5; padding-bottom: 40px; }

    .topbar {
        background: linear-gradient(135deg, #1E293B, #0F172A);
        color: var(--white);
        padding: 14px 24px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
        margin-bottom: 20px;
    }
    .topbar a { color: var(--white); text-decoration: none; font-weight: 600; font-size: 0.9em; }
    .topbar .marca { font-weight: 800; font-size: 1.2em; display: flex; align-items: center; gap: 8px; }
    .topbar .marca span { color: var(--primary); }
    .topbar nav { display: flex; align-items: center; gap: 18px; }
    .topbar .carrito-link { position: relative; }
    .badge-cart {
        background: var(--primary); color: white; border-radius: 999px;
        font-size: 11px; padding: 1px 7px; margin-left: 4px; font-weight: 800;
    }

    .urgency-banner {
        background: #1E293B; color: var(--white); text-align: center;
        padding: 10px 15px; font-size: 13px; font-weight: 600; letter-spacing: 0.5px;
        border-radius: 12px; max-width: 1200px; margin: 0 auto 20px auto;
    }
    .urgency-banner span { color: var(--primary); }

    .contenedor { max-width: 1200px; margin: 0 auto; padding: 0 20px; }

    header.encabezado { text-align: center; margin-bottom: 30px; }
    header.encabezado h1 { font-size: 2.3em; margin-bottom: 5px; color: var(--dark); font-weight: 800; letter-spacing: -0.5px; }
    header.encabezado p { color: var(--gray); font-size: 1.1em; }

    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 25px; }

    .card {
        background: var(--white); border-radius: 20px; box-shadow: var(--shadow-sm);
        padding: 20px; display: flex; flex-direction: column; justify-content: space-between;
        transition: transform 0.2s ease, box-shadow 0.2s ease; border: 1px solid var(--border); overflow: hidden;
    }
    .card:hover { transform: translateY(-4px); box-shadow: var(--shadow-lg); }

    .image-container {
        width: 100%; height: 220px; border-radius: 14px; overflow: hidden; background: #FAFAF9;
        margin-bottom: 15px; position: relative; display: flex; align-items: center; justify-content: center;
    }
    .image-container img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.3s ease; }
    .image-container img:hover { transform: scale(1.05); }

    .badge-discount {
        position: absolute; top: 10px; left: 10px; background: var(--primary); color: var(--white);
        padding: 4px 10px; font-size: 11px; font-weight: 800; border-radius: 6px; text-transform: uppercase;
    }
    .badge-categoria { background: #E2E8F0; color: #2D3748; font-size: 0.75em; font-weight: 700; text-transform: uppercase; padding: 4px 10px; border-radius: 6px; width: fit-content; margin-bottom: 10px; display: inline-block; }
    .titulo { font-size: 1.15em; font-weight: 800; margin: 0 0 8px 0; color: var(--dark); line-height: 1.3; }
    .descripcion { font-size: 0.85em; color: var(--gray); margin-bottom: 12px; line-height: 1.4; }
    .detalles { font-size: 0.85em; color: #475569; margin-bottom: 10px; }

    .precios { margin-bottom: 12px; display: flex; align-items: baseline; gap: 12px; background: #F1F5F9; padding: 10px 14px; border-radius: 10px; }
    .precio-original { text-decoration: line-through; color: var(--gray); font-size: 0.9em; font-weight: 600; }
    .precio-final { color: var(--dark); font-weight: 800; font-size: 1.4em; letter-spacing: -0.5px; }

    .escasez { background: #FEF3C7; color: #B45309; font-size: 0.8em; padding: 6px 10px; border-radius: 6px; border: 1px solid #FDE68A; margin-bottom: 12px; font-weight: 700; text-align: center; }

    .btn { background-color: var(--primary); color: white; border: none; padding: 14px; border-radius: 12px; font-weight: 800; width: 100%; cursor: pointer; transition: all 0.2s; font-size: 0.95em; text-transform: uppercase; letter-spacing: 0.5px; box-shadow: 0 4px 12px rgba(255, 51, 102, 0.3); display: flex; align-items: center; justify-content: center; gap: 8px; text-decoration: none; }
    .btn:hover { background-color: var(--primary-hover); transform: translateY(-1px); }
    .btn-secundario { background: var(--white); color: var(--dark); border: 1px solid var(--border); box-shadow: none; }
    .btn-secundario:hover { background: #F1F5F9; color: var(--dark); }
    .btn-oscuro { background: var(--dark); }
    .btn-oscuro:hover { background: #1E293B; }

    .alert-db { background-color: #FEE2E2; color: #991B1B; padding: 12px; border-radius: 8px; text-align: center; margin-bottom: 25px; font-size: 0.9em; font-weight: 500; }
    .alert-ok { background-color: #DCFCE7; color: #166534; padding: 12px; border-radius: 8px; text-align: center; margin-bottom: 25px; font-size: 0.9em; font-weight: 600; }
    .alert-error { background-color: #FEE2E2; color: #991B1B; padding: 12px; border-radius: 8px; text-align: center; margin-bottom: 20px; font-size: 0.9em; font-weight: 600; }
    .alert-info { background-color: #DBEAFE; color: #1E40AF; padding: 12px; border-radius: 8px; text-align: center; margin-bottom: 20px; font-size: 0.85em; font-weight: 500; }

    .panel { background: var(--white); border-radius: 20px; box-shadow: var(--shadow-sm); border: 1px solid var(--border); padding: 30px; max-width: 480px; margin: 0 auto; }
    .panel-ancho { max-width: 800px; }
    .panel h2 { margin-bottom: 20px; font-size: 1.4em; }

    .campo { margin-bottom: 16px; }
    .campo label { display: block; font-size: 0.85em; font-weight: 700; margin-bottom: 6px; color: var(--dark); }
    .campo input, .campo select { width: 100%; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--border); font-size: 0.95em; }
    .campo input:focus, .campo select:focus { outline: none; border-color: var(--primary); }
    .campo-fila { display: flex; gap: 12px; }
    .campo-fila .campo { flex: 1; }

    .fila-carrito { display: flex; gap: 16px; align-items: center; padding: 16px 0; border-bottom: 1px solid var(--border); }
    .fila-carrito img { width: 80px; height: 80px; object-fit: cover; border-radius: 10px; background: #FAFAF9; }
    .fila-carrito .info { flex: 1; }
    .fila-carrito .info h3 { font-size: 1em; margin-bottom: 4px; }
    .fila-carrito .cantidad-form { display: flex; align-items: center; gap: 8px; }
    .fila-carrito .cantidad-form input { width: 55px; padding: 6px; text-align: center; border-radius: 8px; border: 1px solid var(--border); }
    .fila-carrito .precio-linea { font-weight: 800; min-width: 90px; text-align: right; }
    .link-eliminar { color: var(--primary); font-size: 0.8em; font-weight: 700; text-decoration: none; border: none; background: none; cursor: pointer; }

    .resumen-total { display: flex; justify-content: space-between; padding: 16px 0; font-size: 1.2em; font-weight: 800; }

    .opciones-pago { display: flex; flex-direction: column; gap: 12px; margin-bottom: 20px; }
    .opcion-pago { border: 2px solid var(--border); border-radius: 14px; padding: 16px; display: flex; align-items: center; gap: 14px; cursor: pointer; transition: all 0.15s; }
    .opcion-pago:hover { border-color: var(--primary); }
    .opcion-pago input { width: auto; }
    .opcion-pago .icono { font-size: 1.4em; width: 30px; text-align: center; }
    .opcion-pago .texto strong { display: block; font-size: 0.95em; }
    .opcion-pago .texto span { font-size: 0.8em; color: var(--gray); }

    .webpay-box { background: #FFF; border: 2px dashed #001489; border-radius: 16px; padding: 24px; text-align: center; max-width: 420px; margin: 0 auto; }
    .webpay-logo { color: #001489; font-weight: 800; font-size: 1.3em; margin-bottom: 6px; }
    .simulacion-tag { display: inline-block; background: #FEF3C7; color: #B45309; font-size: 0.7em; font-weight: 800; padding: 3px 8px; border-radius: 6px; margin-bottom: 14px; text-transform: uppercase; }

    footer.pie { text-align: center; color: var(--gray); font-size: 0.8em; margin-top: 40px; }
`;

function layout({ titulo = null, usuario = null, cartCount = 0, body = "" }) {
  const tituloPestana = titulo ? `${titulo} | ${APP_NAME}` : APP_NAME;
  return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(tituloPestana)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>${ESTILOS}</style>
</head>
<body>
    <div class="topbar">
        <div class="marca">🧢 ${escapeHtml(APP_NAME)}</div>
        <nav>
            <a href="/">Catálogo</a>
            <a href="/carrito" class="carrito-link"><i class="fas fa-shopping-cart"></i> Carrito${cartCount > 0 ? `<span class="badge-cart">${cartCount}</span>` : ""}</a>
            ${
              usuario
                ? `<span>Hola, ${escapeHtml(usuario.nombre)}</span><form method="POST" action="/logout" style="display:inline"><button type="submit" style="background:none;border:none;color:white;font-weight:700;cursor:pointer;font-size:0.9em;">Salir</button></form>`
                : `<a href="/login">Iniciar sesión</a>`
            }
        </nav>
    </div>

    <div class="contenedor">
        ${body}
    </div>

    <footer class="pie">${escapeHtml(APP_NAME)} &middot; Demo con fines educativos</footer>
</body>
</html>`;
}

module.exports = { layout, escapeHtml, formatoCLP, APP_NAME };
