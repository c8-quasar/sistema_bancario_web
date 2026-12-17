// dashboard.js: pantalla de inicio (módulo M2).
// Muestra saludo, saldo total, tarjetas de cada cuenta y últimos movimientos.
import { protegerRuta } from "./sesion.js";
import { cargarCuentasUsuario, cuentaSeleccionadaId, seleccionarCuenta } from "./datos.js";
import { enmascararNumero, formatoPesos } from "./formatoCuenta.js";

const sesion = protegerRuta();

const nombreUsuario = document.querySelector("#nombre-usuario");
const saldoTotal = document.querySelector("#saldo-total");
const tarjetasCuentas = document.querySelector("#tarjetas-cuentas");
const selectorCuenta = document.querySelector("#selector-cuenta");
const numeroCuenta = document.querySelector("#numero-cuenta");
const tipoCuenta = document.querySelector("#tipo-cuenta");
const estadoCuenta = document.querySelector("#estado-cuenta");
const saldoCuenta = document.querySelector("#saldo-cuenta");
const imagenTarjeta = document.querySelector("#imagen-tarjeta-cuenta");
const listaMovimientos = document.querySelector("#lista-movimientos");

let cuentas = [];

// Las fechas se guardan en hora internacional (UTC) y aquí se muestran en la hora del computador:
// "2026-12-17T03:00:00Z" -> "16 dic 2026, 10:00 p. m." en Colombia
function fechaLegible(fecha) {
  return new Date(fecha).toLocaleString("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

// Una tarjeta pequeña por cada cuenta: tipo, número enmascarado y saldo
function pintarTarjetas() {
  tarjetasCuentas.replaceChildren();

  if (cuentas.length === 0) {
    tarjetasCuentas.textContent = "Aún no tienes cuentas. Ábrelas en la sección Cuentas.";
    return;
  }

  cuentas.forEach((cuenta) => {
    const tarjeta = document.createElement("article");
    tarjeta.className = "tarjeta-producto";

    const tipo = document.createElement("h3");
    tipo.textContent = `Cuenta ${cuenta.tipo} · ${cuenta.estado}`;

    const numero = document.createElement("p");
    numero.className = "numero-tarjeta";
    numero.textContent = enmascararNumero(cuenta.numero);

    const saldo = document.createElement("p");
    saldo.textContent = formatoPesos.format(cuenta.saldo);

    tarjeta.append(tipo, numero, saldo);
    tarjetasCuentas.appendChild(tarjeta);
  });
}

// Llena el selector con las cuentas y deja marcada la elegida
function pintarSelector(idSeleccionado) {
  selectorCuenta.replaceChildren();

  cuentas.forEach((cuenta) => {
    const opcion = document.createElement("option");
    opcion.value = cuenta.id;
    opcion.textContent = `${cuenta.tipo} ${enmascararNumero(cuenta.numero)} · ${cuenta.estado}`;
    opcion.selected = String(cuenta.id) === String(idSeleccionado);
    selectorCuenta.appendChild(opcion);
  });
}

// Muestra el detalle de la cuenta elegida
function pintarDetalle(cuenta) {
  numeroCuenta.textContent = enmascararNumero(cuenta.numero);
  tipoCuenta.textContent = cuenta.tipo;
  estadoCuenta.textContent = cuenta.estado;
  saldoCuenta.textContent = formatoPesos.format(cuenta.saldo);

  const esCorriente = cuenta.tipo === "Corriente";
  imagenTarjeta.src = esCorriente ? "../img/credito.jpeg" : "../img/debito.jpeg";
  imagenTarjeta.alt = esCorriente ? "Tarjeta de crédito de demostración" : "Tarjeta de débito de demostración";
}

// Los últimos 5 movimientos de la cuenta elegida (verde: entra, rojo: sale)
function pintarMovimientos(cuenta) {
  listaMovimientos.replaceChildren();

  if (cuenta.movimientos.length === 0) {
    listaMovimientos.innerHTML = "<li>Esta cuenta todavía no tiene movimientos.</li>";
    return;
  }

  cuenta.movimientos.slice(0, 5).forEach((movimiento) => {
    const fila = document.createElement("li");
    fila.className = "movimiento-item";

    const detalle = document.createElement("span");
    detalle.className = "movimiento-detalle";
    detalle.innerHTML = "<strong></strong><small></small>";
    detalle.querySelector("strong").textContent = movimiento.descripcion;
    detalle.querySelector("small").textContent = fechaLegible(movimiento.fecha);

    const monto = document.createElement("span");
    const esEgreso = movimiento.monto < 0;
    monto.className = esEgreso ? "monto-salida" : "monto-entrada";
    monto.textContent = `${esEgreso ? "−" : "+"} ${formatoPesos.format(Math.abs(movimiento.monto))}`;

    fila.append(detalle, monto);
    listaMovimientos.appendChild(fila);
  });
}

// Pinta todo lo que depende de la cuenta elegida
function mostrarCuentaElegida() {
  const id = cuentaSeleccionadaId(cuentas);
  const cuenta = cuentas.find((item) => String(item.id) === String(id));
  if (!cuenta) return;

  seleccionarCuenta(cuenta.id);
  pintarSelector(cuenta.id);
  pintarDetalle(cuenta);
  pintarMovimientos(cuenta);
}

async function iniciarDashboard() {
  nombreUsuario.textContent = sesion.nombre;

  try {
    cuentas = await cargarCuentasUsuario();
  } catch {
    Swal.fire("Error de conexión", "No se pudieron cargar tus cuentas. Intenta de nuevo.", "error");
    return;
  }

  // Saldo total = suma de los saldos de todas las cuentas
  const total = cuentas.reduce((suma, cuenta) => suma + cuenta.saldo, 0);
  saldoTotal.textContent = formatoPesos.format(total);

  pintarTarjetas();
  mostrarCuentaElegida();
}

selectorCuenta.addEventListener("change", () => {
  seleccionarCuenta(selectorCuenta.value);
  mostrarCuentaElegida();
});

if (sesion !== null) {
  iniciarDashboard();
}
