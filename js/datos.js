import {
  normalizarId,
  obtenerCuentasPorUsuario,
  obtenerTransaccionesPorUsuario,
  crearCuentaApi,
  actualizarEstadoCuenta
} from "./api.js";
import { obtenerSesion } from "./sesion.js";

const claveCuentas = "bbva.cuentas.v1";
const claveSeleccionada = "bbva.cuentaSeleccionada.v1";

function fechaHoyISO() {
  const ahora = new Date();
  return [
    ahora.getFullYear(),
    String(ahora.getMonth() + 1).padStart(2, "0"),
    String(ahora.getDate()).padStart(2, "0")
  ].join("-");
}

function generarNumeroEnmascarado(cuentas) {
  let numero;
  do {
    const ultimos4 = String(Math.floor(1000 + Math.random() * 9000));
    numero = `**** **** ${ultimos4}`;
  } while (cuentas.some((c) => c.numero === numero));
  return numero;
}

function normalizarCuentaApi(acc, transaccionesUsuario = []) {
  const movsCuenta = transaccionesUsuario
    .filter((t) => String(t.accountId) === String(acc.id))
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .map((t) => {
      const esSalida =
        t.type === "retiro" ||
        t.type === "withdrawal" ||
        t.type === "transferencia_enviada" ||
        t.type === "transfer_out";
      return {
        descripcion: t.description || t.type,
        fecha: String(t.date || fechaHoyISO()).slice(0, 10),
        monto: esSalida ? -Math.abs(Number(t.amount)) : Math.abs(Number(t.amount))
      };
    });

  return {
    id: acc.id,
    userId: acc.userId,
    numero: acc.number,
    tipo: acc.type,
    estado: acc.status === "Bloqueada" || acc.status === "blocked" ? "Bloqueada" : "Activa",
    saldo: Number(acc.balance ?? 0),
    movimientos: movsCuenta
  };
}

export async function cargarCuentasUsuario() {
  const sesion = obtenerSesion();
  if (!sesion) return [];

  try {
    const [cuentasApi, txApi] = await Promise.all([
      obtenerCuentasPorUsuario(sesion.id),
      obtenerTransaccionesPorUsuario(sesion.id)
    ]);

    const normalizadas = cuentasApi.map((acc) => normalizarCuentaApi(acc, txApi));
    localStorage.setItem(claveCuentas, JSON.stringify(normalizadas));
    return normalizadas;
  } catch (error) {
    console.warn("No se pudo conectar con db.json, leyendo respaldo local:", error);
    try {
      const guardadas = JSON.parse(localStorage.getItem(claveCuentas));
      return Array.isArray(guardadas) ? guardadas : [];
    } catch {
      return [];
    }
  }
}

export function cuentaSeleccionadaId(cuentas = []) {
  const idGuardado = localStorage.getItem(claveSeleccionada);
  return cuentas.some((c) => String(c.id) === String(idGuardado))
    ? idGuardado
    : cuentas[0]?.id;
}

export function seleccionarCuenta(id) {
  if (!id) return;
  localStorage.setItem(claveSeleccionada, String(id));
}

export async function abrirCuenta(tipo = "Ahorros") {
  const sesion = obtenerSesion();
  if (!sesion) throw new Error("Sin sesión activa");

  const actuales = await cargarCuentasUsuario();
  const creada = await crearCuentaApi({
    userId: normalizarId(sesion.id),
    number: generarNumeroEnmascarado(actuales),
    type: tipo === "Corriente" ? "Corriente" : "Ahorros",
    status: "Activa",
    balance: 0
  });

  seleccionarCuenta(creada.id);
  return normalizarCuentaApi(creada, []);
}

export async function cambiarEstadoCuenta(cuenta) {
  const nuevoEstado = cuenta.estado === "Activa" ? "Bloqueada" : "Activa";
  await actualizarEstadoCuenta(cuenta.id, nuevoEstado);
}