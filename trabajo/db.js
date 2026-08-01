const oracledb = require("oracledb");
require("dotenv").config();

// ==============================================================================
// CONEXIÓN A ORACLE (FreeSQL) — credenciales desde variables de entorno (.env)
// ==============================================================================
const DB_USER = process.env.DB_USER;
const DB_PASSWORD = process.env.DB_PASSWORD;
const DB_DSN = process.env.DB_DSN;

if (!DB_USER || !DB_PASSWORD || !DB_DSN) {
  throw new Error(
    "Faltan variables de entorno. Verifica que tu archivo .env tenga DB_USER, DB_PASSWORD y DB_DSN definidos."
  );
}

// Convierte automáticamente las columnas CLOB en texto normal de JS,
// así no hay que lidiar con streams al leer items_json / webpay_detalle.
oracledb.fetchAsString = [oracledb.CLOB];
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

let pool = null;

async function obtenerPool() {
  if (pool) return pool;
  pool = await oracledb.createPool({
    user: DB_USER,
    password: DB_PASSWORD,
    connectString: DB_DSN,
    poolMin: 1,
    poolMax: 5,
    poolIncrement: 1,
  });
  return pool;
}

// Ejecuta una sentencia SQL usando una conexión del pool y la libera después.
async function ejecutar(sql, binds = {}, opciones = {}) {
  const p = await obtenerPool();
  const conexion = await p.getConnection();
  try {
    return await conexion.execute(sql, binds, {
      autoCommit: true,
      ...opciones,
    });
  } finally {
    await conexion.close();
  }
}

// Crea una tabla ignorando el error "ya existe" (ORA-00955), para que la
// inicialización se pueda correr cada vez que arranca el servidor sin problema.
async function crearTablaSiNoExiste(sql) {
  try {
    await ejecutar(sql);
  } catch (e) {
    if (e.errorNum !== 955) throw e;
  }
}

module.exports = { ejecutar, crearTablaSiNoExiste, obtenerPool, oracledb };
