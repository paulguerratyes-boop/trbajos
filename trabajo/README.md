# Tienda de Gorras — Node.js + Express + Oracle (FreeSQL)

E-commerce completo: catálogo, registro/login, carrito, checkout con 3 métodos
de pago (Webpay Plus real, transferencia con verificación, contra entrega), y
persistencia en tu base de datos Oracle (FreeSQL) — las mismas credenciales
que usaba tu `app.py` original.

## Estructura
```
tienda-caps/
├── server.js               # Arranque: conecta a Oracle y luego levanta Express
├── package.json
├── data/
│   ├── db.js                 # Conexión al pool de Oracle (oracledb)
│   └── store.js               # Consultas SQL: productos, usuarios, pedidos
├── lib/
│   ├── layout.js               # CSS + header/nav/footer reutilizado
│   └── webpay.js                # Configuración del SDK oficial de Transbank
├── routes/
│   ├── tienda.js                 # GET /  → catálogo
│   ├── auth.js                    # /login /registro /logout
│   ├── carrito.js                  # /carrito
│   ├── checkout.js                  # /checkout, /webpay/*, /checkout/transferencia
│   └── admin.js                      # Panel para verificar transferencias
└── static/imagenes/                    # Fotos de las gorras
```

## Instalación y ejecución
```bash
npm install
npm start
```
Abre: http:/gorrasSgo.cl

## Base de datos (Oracle FreeSQL)

Al arrancar, `server.js` llama a `inicializarBaseDeDatos()` (en `data/store.js`),
que:
1. Se conecta a Oracle con las credenciales de `data/db.js` (las mismas de tu
   `app.py`: usuario `PAULGUERRATYES_SCHEMA_VZTTK`, DSN
   `tcps://db.freesql.com:2484/23ai_34ui2`).
2. Crea las tablas si no existen: `categorias`, `productos`, `usuarios`,
   `pedidos`.
3. Siembra el catálogo de 4 gorras si la tabla está vacía.
4. Carga los productos a memoria (se sirven rápido desde ahí; usuarios y
   pedidos sí se consultan a la BD en cada request, en tiempo real).

**Importante:** en el entorno donde armé este proyecto no tengo salida de red
hacia `db.freesql.com`, así que no pude probar la conexión en vivo — pero sí
comprobé que el código intenta conectarse correctamente (usa el driver
`oracledb` en modo *thin*, igual que el `oracledb` de Python) y que si la
conexión falla, cae de forma segura a un catálogo de respaldo sin romper el
servidor. Cuando lo corras en tu computador con acceso normal a internet,
debería conectar sin problema — si te da algún error de Oracle, mándamelo y
lo ajustamos.

Si la BD no está disponible al arrancar: el catálogo se muestra igual (datos
de respaldo), pero **login, registro, carrito con checkout y pedidos no
funcionarán** hasta que la conexión esté disponible (dependen de la BD en
tiempo real).

## Métodos de pago

1. **Webpay Plus (`/checkout` → tarjeta)**: usa el **SDK oficial de
   Transbank** (`transbank-sdk`), conectado de verdad al ambiente de
   integración/pruebas (no es una simulación local). Usa las credenciales
   públicas de prueba que Transbank publica para desarrolladores. Para
   producción, reemplaza `COMMERCE_CODE`/`API_KEY` en `lib/webpay.js` por tus
   credenciales reales y cambia `buildForIntegration` por
   `buildForProduction` (instrucciones detalladas en ese archivo).

2. **Transferencia bancaria**: se muestran tus datos bancarios (edítalos en
   `DATOS_BANCARIOS` dentro de `routes/checkout.js`), el cliente ingresa el
   número de comprobante, y el pedido queda "Pendiente de verificación" hasta
   que tú lo confirmes manualmente en el panel de administración:
   `http://localhost:5000/admin/login` (clave por defecto:
   `cambia-esta-clave-admin` — **cámbiala** editando `ADMIN_PASSWORD` en
   `routes/admin.js`, o mejor, usando la variable de entorno
   `ADMIN_PASSWORD`).

3. **Contra entrega**: solo pide nombre, teléfono y dirección — el pedido
   queda confirmado de inmediato con la nota de que se cobra al recibir, sin
   pedir ningún dato de pago.

## Notas de seguridad antes de usarlo con dinero real
- Cambia `session.secret` (en `server.js`) por un valor propio y secreto.
- Cambia la clave de administrador (`ADMIN_PASSWORD`).
- Usa HTTPS en producción.
- Reemplaza las credenciales de prueba de Transbank por las reales cuando
  actives tu comercio en https://www.transbankdevelopers.cl.
