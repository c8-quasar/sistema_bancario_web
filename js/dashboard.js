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

function fechaLegible(fecha) {
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${fecha}T00:00:00Z`));
}

function mostrarMovimientos(cuenta) {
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

function mostrarDashboard() {
  const cuentas = BBVA.leerCuentas();
  const total = cuentas.reduce((suma, cuenta) => suma + cuenta.saldo, 0);
  saldoTotal.textContent = formatoPesos.format(total);

  const idSeleccionado = BBVA.cuentaSeleccionadaId(cuentas);
  selectorCuenta.replaceChildren();

  cuentas.forEach((cuenta) => {
    const opcion = document.createElement("option");
    opcion.value = cuenta.id;
    opcion.textContent = `${cuenta.tipo} ···· ${cuenta.numero.slice(-4)} · ${cuenta.estado}`;
    opcion.selected = cuenta.id === idSeleccionado;
    selectorCuenta.appendChild(opcion);
  });

  const cuenta = cuentas.find((item) => item.id === idSeleccionado) || cuentas[0];
  if (!cuenta) return;

  BBVA.seleccionarCuenta(cuenta.id);
  numeroCuenta.textContent = cuenta.numero;
  tipoCuenta.textContent = cuenta.tipo;
  estadoCuenta.textContent = cuenta.estado;
  saldoCuenta.textContent = formatoPesos.format(cuenta.saldo);
  mostrarMovimientos(cuenta);
}

selectorCuenta.addEventListener("change", () => {
  BBVA.seleccionarCuenta(selectorCuenta.value);
  mostrarDashboard();
});

window.addEventListener("storage", (evento) => {
  if (evento.key === BBVA.claveCuentas || evento.key === BBVA.claveSeleccionada) {
    mostrarDashboard();
  }
});

mostrarDashboard();
