// api.js: TODAS las peticiones al backend están aquí.
// Las pantallas nunca usan fetch directamente: llaman a estas funciones.
// Si mañana cambiamos JSON Server por un backend real, solo se toca config.js.
import { API_URL } from "./config.js";

// Función base: hace la petición, revisa que salió bien y devuelve el JSON.
// Si algo falla, lanza un error para que la pantalla lo atrape con try/catch.
async function pedir(ruta, opciones = {}) {
  const respuesta = await fetch(`${API_URL}${ruta}`, {
    headers: { "Content-Type": "application/json" },
    ...opciones
  });

  if (!respuesta.ok) {
    throw new Error(`El servidor respondió con un error (${respuesta.status}).`);
  }

  return await respuesta.json();
}

// Arma el cuerpo de una petición que envía datos (POST o PATCH)
function enviar(metodo, datos) {
  return { method: metodo, body: JSON.stringify(datos) };
}

/* ========== USUARIOS (/users) ========== */

// Busca usuarios por un campo, por ejemplo: buscarUsuarios("email", "ana@correo.com")
// JSON Server filtra en el servidor y siempre devuelve una lista.
export async function buscarUsuarios(campo, valor) {
  return await pedir(`/users?${campo}=${encodeURIComponent(valor)}`);
}

export async function obtenerUsuarioPorId(id) {
  return await pedir(`/users/${id}`);
}

export async function crearUsuario(usuario) {
  return await pedir("/users", enviar("POST", usuario));
}

export async function actualizarUsuario(id, cambios) {
  return await pedir(`/users/${id}`, enviar("PATCH", cambios));
}

// Devuelve el usuario si el correo y la contraseña coinciden, o null si no
export async function iniciarSesion(correo, password) {
  const lista = await pedir(
    `/users?email=${encodeURIComponent(correo)}&password=${encodeURIComponent(password)}`
  );
  return lista[0] || null;
}

/* ========== CUENTAS (/accounts) ========== */

export async function obtenerCuentasPorUsuario(userId) {
  return await pedir(`/accounts?userId=${encodeURIComponent(userId)}`);
}

export async function obtenerCuentaPorId(id) {
  return await pedir(`/accounts/${id}`);
}

// Trae todas las cuentas del banco (se usa para no repetir números de cuenta)
export async function obtenerTodasLasCuentas() {
  return await pedir("/accounts");
}

// Busca una cuenta por su número completo. Devuelve la cuenta o null.
export async function buscarCuentaPorNumero(numero) {
  const lista = await pedir(`/accounts?number=${encodeURIComponent(numero)}`);
  return lista[0] || null;
}

export async function crearCuenta(cuenta) {
  return await pedir("/accounts", enviar("POST", cuenta));
}

export async function actualizarCuenta(id, cambios) {
  return await pedir(`/accounts/${id}`, enviar("PATCH", cambios));
}

/* ========== MOVIMIENTOS (/transactions) ========== */

export async function obtenerTransaccionesPorCuenta(accountId) {
  return await pedir(`/transactions?accountId=${encodeURIComponent(accountId)}`);
}

// Junta los movimientos de todas las cuentas de un usuario
export async function obtenerTransaccionesPorUsuario(userId) {
  const cuentas = await obtenerCuentasPorUsuario(userId);
  const idsCuentas = cuentas.map((cuenta) => String(cuenta.id));

  const todas = await pedir("/transactions");
  return todas.filter((movimiento) => idsCuentas.includes(String(movimiento.accountId)));
}

export async function registrarTransaccion(movimiento) {
  return await pedir("/transactions", enviar("POST", movimiento));
}

// Se usa solo para deshacer una operación que falló a mitad de camino
export async function eliminarTransaccion(id) {
  return await pedir(`/transactions/${id}`, { method: "DELETE" });
}
