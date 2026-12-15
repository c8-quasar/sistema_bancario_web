// cuentas.js: listado, apertura y bloqueo de cuentas (módulo M3).
import { protegerRuta } from "./sesion.js";
import { cargarCuentasUsuario, seleccionarCuenta, abrirCuenta, cambiarEstadoCuenta } from "./datos.js";
import { formatoPesos } from "./formatoCuenta.js";

const sesion = protegerRuta();

const listaCuentas = document.querySelector("#lista-cuentas");
const botonAbrirCuenta = document.querySelector("#abrir-cuenta");
const selectorTipo = document.querySelector("#tipo-nueva-cuenta");
const aviso = document.querySelector("#aviso-cuenta");

// Crea la fila de una cuenta con sus datos y sus botones
function crearFilaCuenta(cuenta) {
  const fila = document.createElement("li");

  const datos = document.createElement("div");
  datos.className = "datos-cuenta";
  datos.innerHTML = `
    <strong></strong>
    <span class="numero-cuenta"></span>
    <span class="estado-cuenta ${cuenta.estado === "Activa" ? "activa" : "bloqueada"}"></span>
    <span class="saldo-cuenta"></span>`;
  datos.querySelector("strong").textContent = `Cuenta ${cuenta.tipo}`;
  // Aquí se muestra el número completo: el cliente lo necesita para recibir transferencias
  datos.querySelector(".numero-cuenta").textContent = `Número de cuenta: ${cuenta.numero}`;
  datos.querySelector(".estado-cuenta").textContent = cuenta.estado;
  datos.querySelector(".saldo-cuenta").textContent = `Saldo: ${formatoPesos.format(cuenta.saldo)}`;

  const acciones = document.createElement("div");
  acciones.className = "acciones-cuenta";

  // Botón para ver el detalle y los movimientos en el dashboard
  const botonVer = document.createElement("button");
  botonVer.type = "button";
  botonVer.className = "boton-secundario";
  botonVer.textContent = "Ver movimientos";
  botonVer.addEventListener("click", () => {
    seleccionarCuenta(cuenta.id);
    window.location.href = "./dashboard.html";
  });

  // Botón para bloquear o desbloquear, siempre con confirmación
  const botonEstado = document.createElement("button");
  botonEstado.type = "button";
  botonEstado.textContent = cuenta.estado === "Activa" ? "Bloquear" : "Desbloquear";
  botonEstado.addEventListener("click", () => confirmarCambioEstado(cuenta));

  acciones.append(botonVer, botonEstado);
  fila.append(datos, acciones);
  return fila;
}

async function mostrarCuentas() {
  let cuentas;
  try {
    cuentas = await cargarCuentasUsuario();
  } catch {
    Swal.fire("Error de conexión", "No se pudieron cargar tus cuentas. Intenta de nuevo.", "error");
    return;
  }

  listaCuentas.replaceChildren();

  if (cuentas.length === 0) {
    listaCuentas.innerHTML = "<li>Aún no tienes cuentas. Abre la primera con el botón de arriba.</li>";
    return;
  }

  cuentas.forEach((cuenta) => listaCuentas.appendChild(crearFilaCuenta(cuenta)));
}

async function confirmarCambioEstado(cuenta) {
  const vaABloquear = cuenta.estado === "Activa";

  const respuesta = await Swal.fire({
    title: vaABloquear ? "¿Bloquear la cuenta?" : "¿Desbloquear la cuenta?",
    text: vaABloquear
      ? "Mientras esté bloqueada no podrá recibir ni enviar dinero."
      : "La cuenta volverá a permitir operaciones.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: vaABloquear ? "Sí, bloquear" : "Sí, desbloquear",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#004481"
  });

  if (!respuesta.isConfirmed) return;

  try {
    await cambiarEstadoCuenta(cuenta);
    Swal.fire("Listo", vaABloquear ? "La cuenta quedó bloqueada." : "La cuenta quedó activa.", "success");
    await mostrarCuentas();
  } catch {
    Swal.fire("Error", "No se pudo cambiar el estado de la cuenta.", "error");
  }
}

botonAbrirCuenta.addEventListener("click", async () => {
  try {
    const nueva = await abrirCuenta(selectorTipo.value);
    aviso.className = "aviso";
    aviso.textContent = `Cuenta de ${nueva.tipo} creada con el número ${nueva.numero}.`;
    await mostrarCuentas();
  } catch {
    aviso.className = "aviso error";
    aviso.textContent = "No se pudo crear la cuenta en el servidor.";
  }
});

if (sesion !== null) {
  mostrarCuentas();
}
