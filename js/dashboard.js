import { protegerRuta } from "./sesion.js";
import {
  cargarCuentasUsuario,
  cuentaSeleccionadaId,
  seleccionarCuenta
} from "./datos.js";

const sesion = protegerRuta();

const formatoPesos = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0
});

const selectorCuenta = document.querySelector("#selector-cuenta");
const saldoTotal = document.querySelector("#saldo-total");
const numeroCuenta = document.querySelector("#numero-cuenta");
const tipoCuenta = document.querySelector("#tipo-cuenta");
const estadoCuenta = document.querySelector("#estado-cuenta");
const saldoCuenta = document.querySelector("#saldo-cuenta");
const listaMovimientos = document.querySelector("#lista-movimientos");
const nombreUsuario = document.querySelector("#nombre-usuario");
const imagenTarjetaCuenta = document.querySelector("#imagen-tarjeta-cuenta");

if (sesion && nombreUsuario) {
  nombreUsuario.textContent = sesion.nombre;
}

function fechaLegible(fecha) {
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${fecha}T00:00:00Z`));
}

function actualizarImagenTarjeta(cuenta) {
  if (!imagenTarjetaCuenta || !cuenta) return;

  const esCorriente = String(cuenta.tipo).toLowerCase() === "corriente";
  imagenTarjetaCuenta.src = esCorriente
    ? "../img/credito.jpeg"
    : "../img/debito.jpeg";
  imagenTarjetaCuenta.alt = esCorriente
    ? "Tarjeta de crédito de demostración académica BBVA"
    : "Tarjeta de débito de demostración académica BBVA";
}

function mostrarMovimientos(cuenta) {
  if (!listaMovimientos) return;
  listaMovimientos.replaceChildren();

  if (!cuenta.movimientos || cuenta.movimientos.length === 0) {
    const vacio = document.createElement("li");
    vacio.textContent = "Esta cuenta todavía no tiene movimientos.";
    listaMovimientos.appendChild(vacio);
    return;
  }

  cuenta.movimientos.slice(0, 5).forEach((movimiento) => {
    const fila = document.createElement("li");
    fila.className = "movimiento-item";

    const detalle = document.createElement("span");
    detalle.className = "movimiento-detalle";
    const descripcion = document.createElement("strong");
    descripcion.textContent = movimiento.descripcion;
    const fecha = document.createElement("small");
    fecha.textContent = fechaLegible(movimiento.fecha);
    detalle.append(descripcion, fecha);

    const monto = document.createElement("span");
    monto.className = movimiento.monto < 0 ? "monto-salida" : "monto-entrada";
    const signo = movimiento.monto < 0 ? "−" : "+";
    monto.textContent = `${signo} ${formatoPesos.format(Math.abs(movimiento.monto))}`;

    fila.append(detalle, monto);
    listaMovimientos.appendChild(fila);
  });
}

async function mostrarDashboard() {
  if (!selectorCuenta) return;

  const cuentas = await cargarCuentasUsuario();
  const total = cuentas.reduce((suma, cuenta) => suma + cuenta.saldo, 0);
  if (saldoTotal) {
    saldoTotal.textContent = formatoPesos.format(total);
  }

  const idSeleccionado = cuentaSeleccionadaId(cuentas);
  selectorCuenta.replaceChildren();

  cuentas.forEach((cuenta) => {
    const opcion = document.createElement("option");
    opcion.value = String(cuenta.id);
    opcion.textContent = `${cuenta.tipo} ···· ${cuenta.numero.slice(-4)} · ${cuenta.estado}`;
    opcion.selected = String(cuenta.id) === String(idSeleccionado);
    selectorCuenta.appendChild(opcion);
  });

  const cuenta = cuentas.find((item) => String(item.id) === String(idSeleccionado)) || cuentas[0];
  if (!cuenta) return;

  seleccionarCuenta(cuenta.id);
  actualizarImagenTarjeta(cuenta);
  if (numeroCuenta) numeroCuenta.textContent = cuenta.numero;
  if (tipoCuenta) tipoCuenta.textContent = cuenta.tipo;
  if (estadoCuenta) estadoCuenta.textContent = cuenta.estado;
  if (saldoCuenta) saldoCuenta.textContent = formatoPesos.format(cuenta.saldo);
  mostrarMovimientos(cuenta);
}

selectorCuenta?.addEventListener("change", async () => {
  seleccionarCuenta(selectorCuenta.value);
  await mostrarDashboard();
});

if (sesion !== null) {
  mostrarDashboard();
}