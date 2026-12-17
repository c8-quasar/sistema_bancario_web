// operations.js: depósitos, retiros y transferencias (módulo M4).
//
// Pasos de cada operación:
//   1. Validar los datos del formulario.
//   2. Mostrar un resumen y pedir confirmación (SweetAlert2).
//   3. Volver a leer los saldos del servidor (por si cambiaron).
//   4. Actualizar saldos y registrar movimientos. Si algo falla, se revierte.
//   5. Mostrar el comprobante.
import {
  obtenerUsuarioPorId,
  obtenerCuentasPorUsuario,
  obtenerCuentaPorId,
  buscarCuentaPorNumero,
  actualizarCuenta,
  registrarTransaccion,
  eliminarTransaccion
} from "./api.js";
import { protegerRuta } from "./sesion.js";
import {
  estaBloqueada,
  enmascararNumero,
  soloDigitos,
  formatoPesos
} from "./formatoCuenta.js";

const sesion = protegerRuta();

let misCuentas = [];
let operacionActual = "deposit"; // deposit | withdrawal | transfer_own | transfer_third

// Textos de cada operación
const OPERACIONES = {
  deposit: {
    nombre: "Depósito a cuenta propia",
    subtitulo: "Ingresa dinero directamente a una de tus cuentas BBVA activas.",
    etiquetaCuenta: "Cuenta destino del depósito"
  },
  withdrawal: {
    nombre: "Retiro de cuenta propia",
    subtitulo: "Retira fondos disponibles de tu cuenta BBVA.",
    etiquetaCuenta: "Cuenta de origen del retiro"
  },
  transfer_own: {
    nombre: "Transferencia entre cuentas propias",
    subtitulo: "Mueve dinero al instante entre tus productos BBVA.",
    etiquetaCuenta: "Cuenta de origen"
  },
  transfer_third: {
    nombre: "Transferencia a terceros BBVA",
    subtitulo: "Envía dinero a otro cliente BBVA con su número de cuenta.",
    etiquetaCuenta: "Cuenta de origen"
  }
};

// Elementos de la página
const pestanas = document.querySelectorAll(".op-tab");
const tarjetaOperacion = document.getElementById("operationCard");
const seccionComprobante = document.getElementById("receiptSection");
const formulario = document.getElementById("operationForm");
const titulo = document.getElementById("formTitle");
const subtitulo = document.getElementById("formSubtitle");
const etiquetaCuenta = document.getElementById("sourceAccountLabel");
const selectCuenta = document.getElementById("sourceAccount");
const textoSaldo = document.getElementById("sourceBalanceHint");
const grupoDestinoPropio = document.getElementById("ownTargetGroup");
const selectDestinoPropio = document.getElementById("targetOwnAccount");
const grupoDestinoTercero = document.getElementById("thirdTargetGroup");
const inputDestinoTercero = document.getElementById("targetThirdNumber");
const inputMonto = document.getElementById("amount");
const inputDescripcion = document.getElementById("description");
const botonEnviar = document.getElementById("btnSubmitOperation");
const botonOtraOperacion = document.getElementById("btnNewOperation");

/* ========== 1. CARGAR Y PINTAR LAS CUENTAS ========== */

async function cargarCuentas() {
  try {
    misCuentas = await obtenerCuentasPorUsuario(sesion.id);
    pintarCuentas();
  } catch {
    Swal.fire("Error de conexión", "No se pudieron cargar tus cuentas. Intenta de nuevo.", "error");
  }
}

function pintarCuentas() {
  if (misCuentas.length === 0) {
    selectCuenta.innerHTML = `<option value="">No tienes cuentas registradas</option>`;
    textoSaldo.textContent = "Abre una cuenta en la sección Cuentas para comenzar.";
    return;
  }

  const opciones = misCuentas
    .map((cuenta) => {
      const bloqueada = estaBloqueada(cuenta) ? " [BLOQUEADA]" : "";
      return `<option value="${cuenta.id}">
        ${cuenta.type} • ${enmascararNumero(cuenta.number)} (${formatoPesos.format(cuenta.balance)})${bloqueada}
      </option>`;
    })
    .join("");

  selectCuenta.innerHTML = opciones;
  selectDestinoPropio.innerHTML = `<option value="">Selecciona la cuenta destino</option>` + opciones;
  mostrarSaldoDisponible();
}

// Debajo del select muestra el saldo, o un aviso si la cuenta está bloqueada
function mostrarSaldoDisponible() {
  const cuenta = buscarMiCuenta(selectCuenta.value);
  if (!cuenta) {
    textoSaldo.textContent = "";
    return;
  }

  if (estaBloqueada(cuenta)) {
    textoSaldo.className = "text-xs text-red-600 font-semibold mt-1";
    textoSaldo.textContent = "⚠️ Esta cuenta está bloqueada y no puede realizar operaciones.";
  } else {
    textoSaldo.className = "text-xs text-bbva-medium font-medium mt-1";
    textoSaldo.textContent = `Saldo disponible: ${formatoPesos.format(cuenta.balance)}`;
  }
}

function buscarMiCuenta(id) {
  return misCuentas.find((cuenta) => String(cuenta.id) === String(id));
}

/* ========== 2. CAMBIAR DE OPERACIÓN (PESTAÑAS) ========== */

function cambiarOperacion(operacion) {
  operacionActual = operacion;

  // Pinta la pestaña activa en azul y las demás en blanco
  pestanas.forEach((pestana) => {
    const activa = pestana.dataset.op === operacion;
    pestana.classList.toggle("bg-bbva-medium", activa);
    pestana.classList.toggle("text-white", activa);
    pestana.classList.toggle("bg-white", !activa);
    pestana.classList.toggle("text-bbva-core", !activa);
    pestana.classList.toggle("border", !activa);
  });

  // Cambia los textos del formulario
  const textos = OPERACIONES[operacion];
  titulo.textContent = textos.nombre;
  subtitulo.textContent = textos.subtitulo;
  etiquetaCuenta.textContent = textos.etiquetaCuenta;

  // Muestra solo el campo de destino que corresponde
  grupoDestinoPropio.classList.toggle("hidden", operacion !== "transfer_own");
  grupoDestinoTercero.classList.toggle("hidden", operacion !== "transfer_third");

  formulario.reset();
  mostrarSaldoDisponible();
  seccionComprobante.classList.add("hidden");
  tarjetaOperacion.classList.remove("hidden");
}

/* ========== 3. VALIDAR EL FORMULARIO ========== */

// Devuelve { origen, destino, titular, monto } si todo está bien,
// o null después de mostrar el error.
async function validarFormulario() {
  const origen = buscarMiCuenta(selectCuenta.value);
  const textoMonto = inputMonto.value.trim();
  const monto = Number(textoMonto);

  if (!origen) {
    return mostrarError("Debes seleccionar una cuenta válida.");
  }
  if (estaBloqueada(origen)) {
    return mostrarError("La cuenta seleccionada está bloqueada y no permite operaciones.");
  }
  if (textoMonto === "" || Number.isNaN(monto) || monto <= 0) {
    return mostrarError("Ingresa un monto numérico mayor a $0.");
  }
  // En depósitos el dinero entra, así que no se revisa el saldo
  if (operacionActual !== "deposit" && monto > origen.balance) {
    return mostrarError(`Saldo insuficiente. Tu saldo disponible es ${formatoPesos.format(origen.balance)}.`);
  }

  let destino = null;
  let titular = sesion.nombre;

  if (operacionActual === "transfer_own") {
    destino = buscarMiCuenta(selectDestinoPropio.value);
    if (!destino) {
      return mostrarError("Selecciona la cuenta destino.");
    }
  }

  if (operacionActual === "transfer_third") {
    const numero = soloDigitos(inputDestinoTercero.value);
    if (numero === "") {
      return mostrarError("Ingresa el número de cuenta destino.");
    }

    try {
      destino = await buscarCuentaPorNumero(numero);
    } catch {
      return mostrarError("No pudimos consultar la cuenta destino. Intenta de nuevo.");
    }
    if (!destino) {
      return mostrarError("La cuenta destino no existe. Revisa el número.");
    }

    // Buscamos el nombre del dueño para mostrarlo en el resumen
    const dueno = await obtenerUsuarioPorId(destino.userId).catch(() => null);
    titular = dueno?.name || "Cliente BBVA";
  }

  if (destino) {
    if (String(destino.id) === String(origen.id)) {
      return mostrarError("No puedes transferir a la misma cuenta de origen.");
    }
    if (estaBloqueada(destino)) {
      return mostrarError("La cuenta destino está bloqueada y no puede recibir dinero.");
    }
  }

  return { origen, destino, titular, monto };
}

function mostrarError(mensaje) {
  Swal.fire({ icon: "warning", title: "Verifica los datos", text: mensaje, confirmButtonColor: "#004481" });
  return null;
}

/* ========== 4. PEDIR CONFIRMACIÓN ========== */

// Convierte un texto (por ejemplo un nombre) en texto plano para meterlo en HTML.
// Así, si alguien se registra con código en el nombre, se ve como texto y no se ejecuta.
function textoSeguro(texto) {
  const caja = document.createElement("div");
  caja.textContent = texto;
  return caja.innerHTML;
}

async function confirmarOperacion({ origen, destino, titular, monto }) {
  let resumen = `
    <p><strong>Operación:</strong> ${OPERACIONES[operacionActual].nombre}</p>
    <p><strong>Cuenta:</strong> ${enmascararNumero(origen.number)}</p>`;

  if (destino) {
    resumen += `
    <p><strong>Cuenta destino:</strong> ${enmascararNumero(destino.number)}</p>
    <p><strong>Titular destino:</strong> ${textoSeguro(titular)}</p>`;
  }

  resumen += `<p><strong>Monto:</strong> ${formatoPesos.format(monto)}</p>`;

  const respuesta = await Swal.fire({
    title: "Confirma tu operación",
    html: `<div class="text-left text-sm space-y-2">${resumen}</div>`,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Confirmar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#004481"
  });

  return respuesta.isConfirmed;
}

/* ========== 5. EJECUTAR LA OPERACIÓN ========== */

// JSON Server no tiene transacciones: cada cambio es una petición aparte.
// Por eso guardamos lo que ya hicimos y, si algo falla, lo deshacemos.
async function ejecutarOperacion({ origen, destino, titular, monto }) {
  const saldosCambiados = [];    // [{ id, saldoAnterior }]
  const movimientosCreados = []; // ids de los movimientos registrados
  const fecha = new Date().toISOString();
  const descripcion = inputDescripcion.value.trim();

  try {
    // Leemos el saldo REAL del servidor justo antes de operar
    const origenActual = await obtenerCuentaPorId(origen.id);
    if (estaBloqueada(origenActual)) {
      throw new Error("La cuenta fue bloqueada. No se puede operar.");
    }

    if (operacionActual === "deposit") {
      const nuevoSaldo = origenActual.balance + monto;
      await cambiarSaldo(origenActual, nuevoSaldo, saldosCambiados);
      await crearMovimiento({
        accountId: origen.id,
        type: "deposito",
        amount: monto,
        description: descripcion || "Depósito en canal digital",
        targetAccount: null,
        balanceAfter: nuevoSaldo,
        date: fecha
      }, movimientosCreados);
      return { nuevoSaldo, fecha };
    }

    if (monto > origenActual.balance) {
      throw new Error("Saldo insuficiente. Tu saldo cambió, revisa e intenta de nuevo.");
    }

    if (operacionActual === "withdrawal") {
      const nuevoSaldo = origenActual.balance - monto;
      await cambiarSaldo(origenActual, nuevoSaldo, saldosCambiados);
      await crearMovimiento({
        accountId: origen.id,
        type: "retiro",
        amount: monto,
        description: descripcion || "Retiro en canal digital",
        targetAccount: null,
        balanceAfter: nuevoSaldo,
        date: fecha
      }, movimientosCreados);
      return { nuevoSaldo, fecha };
    }

    // Transferencias (propias o a terceros): sale de una cuenta y entra a otra
    const destinoActual = await obtenerCuentaPorId(destino.id);
    const nuevoSaldo = origenActual.balance - monto;
    const nuevoSaldoDestino = destinoActual.balance + monto;

    await cambiarSaldo(origenActual, nuevoSaldo, saldosCambiados);
    await cambiarSaldo(destinoActual, nuevoSaldoDestino, saldosCambiados);

    // Egreso en la cuenta de origen
    await crearMovimiento({
      accountId: origen.id,
      type: "transferencia_enviada",
      amount: monto,
      description: descripcion || `Transferencia a ${titular}`,
      targetAccount: destino.number,
      balanceAfter: nuevoSaldo,
      date: fecha
    }, movimientosCreados);

    // Ingreso en la cuenta de destino
    await crearMovimiento({
      accountId: destino.id,
      type: "transferencia_recibida",
      amount: monto,
      description: descripcion || `Transferencia de ${sesion.nombre}`,
      targetAccount: origen.number,
      balanceAfter: nuevoSaldoDestino,
      date: fecha
    }, movimientosCreados);

    return { nuevoSaldo, fecha };
  } catch (error) {
    await deshacerCambios(saldosCambiados, movimientosCreados);
    throw error;
  }
}

// Cambia el saldo y anota el saldo anterior por si hay que deshacer
async function cambiarSaldo(cuenta, nuevoSaldo, saldosCambiados) {
  await actualizarCuenta(cuenta.id, { balance: nuevoSaldo });
  saldosCambiados.push({ id: cuenta.id, saldoAnterior: cuenta.balance });
}

// Registra el movimiento y anota su id por si hay que deshacer
async function crearMovimiento(movimiento, movimientosCreados) {
  const creado = await registrarTransaccion(movimiento);
  movimientosCreados.push(creado.id);
}

// Devuelve los saldos a como estaban y borra los movimientos creados
async function deshacerCambios(saldosCambiados, movimientosCreados) {
  for (const cambio of saldosCambiados) {
    await actualizarCuenta(cambio.id, { balance: cambio.saldoAnterior }).catch(() => {});
  }
  for (const id of movimientosCreados) {
    await eliminarTransaccion(id).catch(() => {});
  }
}

/* ========== 6. COMPROBANTE ========== */

function mostrarComprobante({ origen, destino, titular, monto }, { nuevoSaldo, fecha }) {
  document.getElementById("recType").textContent = OPERACIONES[operacionActual].nombre;
  document.getElementById("recDate").textContent = new Date(fecha).toLocaleString("es-CO");
  document.getElementById("recSource").textContent = enmascararNumero(origen.number);
  document.getElementById("recAmount").textContent = formatoPesos.format(monto);
  document.getElementById("recNewBalance").textContent = formatoPesos.format(nuevoSaldo);
  document.getElementById("recDesc").textContent =
    inputDescripcion.value.trim() || OPERACIONES[operacionActual].nombre;

  const filaDestino = document.getElementById("recTargetWrap");
  filaDestino.classList.toggle("hidden", !destino);
  if (destino) {
    document.getElementById("recTarget").textContent = `${enmascararNumero(destino.number)} (${titular})`;
  }

  tarjetaOperacion.classList.add("hidden");
  seccionComprobante.classList.remove("hidden");
  // Animación de entrada con Animate.css
  seccionComprobante.classList.add("animate__animated", "animate__fadeInUp");
}

/* ========== 7. EVENTOS ========== */

pestanas.forEach((pestana) => {
  pestana.addEventListener("click", () => cambiarOperacion(pestana.dataset.op));
});

selectCuenta.addEventListener("change", mostrarSaldoDisponible);

botonOtraOperacion.addEventListener("click", () => cambiarOperacion(operacionActual));

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const datos = await validarFormulario();
  if (!datos) return;

  const confirmado = await confirmarOperacion(datos);
  if (!confirmado) return;

  botonEnviar.disabled = true;
  botonEnviar.textContent = "Procesando...";

  try {
    const resultado = await ejecutarOperacion(datos);
    await cargarCuentas(); // saldos actualizados sin recargar la página
    mostrarComprobante(datos, resultado);
  } catch (error) {
    Swal.fire({
      icon: "error",
      title: "No se pudo completar la operación",
      text: `${error.message} No se movió dinero.`,
      confirmButtonColor: "#DA3851"
    });
    await cargarCuentas();
  } finally {
    botonEnviar.disabled = false;
    botonEnviar.textContent = "Continuar y verificar";
  }
});

/* ========== INICIO ========== */

if (sesion !== null) {
  // Los accesos rápidos del dashboard llegan como core.html?op=withdrawal
  const operacionPedida = new URLSearchParams(window.location.search).get("op");
  cargarCuentas().then(() => {
    if (OPERACIONES[operacionPedida]) cambiarOperacion(operacionPedida);
  });
}
