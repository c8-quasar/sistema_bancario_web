// formatoCuenta.js: funciones pequeñas que usan varias pantallas.

// Formato de pesos colombianos: 1500000 -> "$ 1.500.000" y 1500,5 -> "$ 1.500,5"
export const formatoPesos = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
});

// Una cuenta está bloqueada si su estado es "blocked"
// (también aceptamos "Bloqueada" por datos viejos)
export function estaBloqueada(cuenta) {
  return cuenta.status === "blocked" || cuenta.status === "Bloqueada";
}

// Deja solo los números: "400 123-4567" -> "4001234567"
export function soloDigitos(texto) {
  return String(texto).replace(/\D/g, "");
}

// En pantalla solo mostramos los últimos 4 dígitos: "4001234567" -> "**** 4567"
export function enmascararNumero(numero) {
  return `**** ${String(numero).slice(-4)}`;
}

// Tipos de movimiento que restan dinero (egresos)
export function esSalida(tipo) {
  return tipo === "retiro" || tipo === "transferencia_enviada";
}

// Nombre bonito de cada tipo de movimiento
export const NOMBRES_TIPO = {
  deposito: "Depósito",
  retiro: "Retiro",
  transferencia_enviada: "Transferencia enviada",
  transferencia_recibida: "Transferencia recibida"
};
