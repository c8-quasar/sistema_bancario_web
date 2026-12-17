// datos.js: lógica compartida de cuentas para el Dashboard y la página de Cuentas.
import {
  obtenerCuentasPorUsuario,
  obtenerTransaccionesPorUsuario,
  obtenerTodasLasCuentas,
  crearCuenta,
  actualizarCuenta
} from "./api.js";
import { obtenerSesion } from "./sesion.js";
import { estaBloqueada, esSalida } from "./formatoCuenta.js";

// Recordamos qué cuenta eligió la persona, para mostrarla al volver
const CLAVE_CUENTA_SELECCIONADA = "bbva.cuentaSeleccionada";

// Genera un número de 10 dígitos ("40" + 8 al azar) que no exista en el banco
function generarNumeroCuenta(cuentasBanco) {
  const numerosUsados = cuentasBanco.map((cuenta) => cuenta.number);
  let numero;
  do {
    const ochoDigitos = String(Math.floor(Math.random() * 100000000)).padStart(8, "0");
    numero = "40" + ochoDigitos;
  } while (numerosUsados.includes(numero));
  return numero;
}

// Convierte una cuenta de db.json al formato que usan las pantallas (en español)
function prepararCuenta(cuenta, movimientosUsuario) {
  const movimientos = movimientosUsuario
    .filter((mov) => String(mov.accountId) === String(cuenta.id))
    .sort((a, b) => new Date(b.date) - new Date(a.date)) // más recientes primero
    .map((mov) => ({
      descripcion: mov.description,
      fecha: mov.date, // fecha completa con hora; dashboard.js la muestra en hora de Colombia
      // Los egresos se guardan en negativo para pintarlos en rojo
      monto: esSalida(mov.type) ? -Number(mov.amount) : Number(mov.amount)
    }));

  return {
    id: cuenta.id,
    numero: cuenta.number,
    tipo: cuenta.type,
    estado: estaBloqueada(cuenta) ? "Bloqueada" : "Activa",
    saldo: Number(cuenta.balance),
    movimientos
  };
}

// Trae las cuentas del usuario con sus movimientos.
// Si el servidor falla, el error sube a la pantalla para que muestre una alerta.
export async function cargarCuentasUsuario() {
  const sesion = obtenerSesion();
  if (!sesion) return [];

  const cuentas = await obtenerCuentasPorUsuario(sesion.id);
  const movimientos = await obtenerTransaccionesPorUsuario(sesion.id);

  return cuentas.map((cuenta) => prepararCuenta(cuenta, movimientos));
}

// Devuelve el id de la cuenta elegida antes, o el de la primera cuenta
export function cuentaSeleccionadaId(cuentas = []) {
  const idGuardado = localStorage.getItem(CLAVE_CUENTA_SELECCIONADA);
  const existe = cuentas.some((cuenta) => String(cuenta.id) === idGuardado);
  return existe ? idGuardado : cuentas[0]?.id;
}

export function seleccionarCuenta(id) {
  if (id) localStorage.setItem(CLAVE_CUENTA_SELECCIONADA, String(id));
}

// Abre una cuenta nueva: número único, saldo 0 y estado activo
export async function abrirCuenta(tipo) {
  const sesion = obtenerSesion();
  const cuentasBanco = await obtenerTodasLasCuentas();

  const creada = await crearCuenta({
    userId: sesion.id,
    number: generarNumeroCuenta(cuentasBanco),
    type: tipo === "Corriente" ? "Corriente" : "Ahorros",
    status: "active",
    balance: 0,
    createdAt: new Date().toISOString()
  });

  seleccionarCuenta(creada.id);
  return prepararCuenta(creada, []);
}

// Si está activa la bloquea, y si está bloqueada la activa
export async function cambiarEstadoCuenta(cuenta) {
  const nuevoEstado = cuenta.estado === "Activa" ? "blocked" : "active";
  await actualizarCuenta(cuenta.id, { status: nuevoEstado });
}
