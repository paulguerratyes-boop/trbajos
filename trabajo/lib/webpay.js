const { WebpayPlus, Options, Environment, IntegrationCommerceCodes, IntegrationApiKeys } = require("transbank-sdk");

// ==============================================================================
// CONFIGURACIÓN DE TRANSBANK (Webpay Plus)
// ==============================================================================
// Estas son las credenciales PÚBLICAS de integración/pruebas que Transbank
// publica oficialmente para que cualquier desarrollador pueda probar su
// integración: https://www.transbankdevelopers.cl/documentacion/webpay-plus
//
// Con ellas, esta app se conecta de VERDAD al ambiente de integración (sandbox)
// de Transbank — no es una simulación local — pero el dinero no es real.
//
// Para pasar a PRODUCCIÓN (cobros reales):
// 1. Activa tu comercio en https://www.transbankdevelopers.cl (te piden
//    datos de tu empresa/negocio).
// 2. Transbank te entrega un "código de comercio" y un "API Key" de
//    PRODUCCIÓN, distintos a los de prueba.
// 3. Reemplaza las dos constantes de abajo por esas credenciales reales, y
//    cambia `WebpayPlus.Transaction.buildForIntegration` por
//    `WebpayPlus.Transaction.buildForProduction`.
// ==============================================================================

const COMMERCE_CODE = IntegrationCommerceCodes.WEBPAY_PLUS; // "597055555532" (código de prueba oficial)
const API_KEY = IntegrationApiKeys.WEBPAY; // API key de prueba oficial

function crearTransaccionWebpay() {
  return WebpayPlus.Transaction.buildForIntegration(COMMERCE_CODE, API_KEY);
  // En producción sería:
  // return WebpayPlus.Transaction.buildForProduction(TU_COMMERCE_CODE, TU_API_KEY);
}

module.exports = { crearTransaccionWebpay };
