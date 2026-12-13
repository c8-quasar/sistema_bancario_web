import { protegerRuta } from "./sesion.js";
import {
  cargarCuentasUsuario,
  seleccionarCuenta,
  abrirCuenta,
  cambiarEstadoCuenta
} from "./datos.js";

const sesion = protegerRuta();

const listaCuentas = document.querySelector("#lista-cuentas");
const botonAbrirCuenta = document.querySelector("#abrir-cuenta");
const avisoCuenta = document.querySelector("#aviso-cuenta");
const selectorTipoNueva = document.querySelector("#tipo-nueva-cuenta");

async function mostrarCuentas() {
  if (!listaCuentas) return;

  const cuentas = await cargarCuentasUsuario();
  listaCuentas.replaceChildren();

  if (cuentas.length === 0) {
    const vacio = document.createElement("li");
    vacio.textContent = "Aún no tienes cuentas asociadas en la base de datos.";
    listaCuentas.appendChild(vacio);
    return;
  }

  cuentas.forEach((cuenta) => {
    const fila = document.createElement("li");
    const datos = document.createElement("div");
    datos.className = "datos-cuenta";

    const nombre = document.createElement("strong");
    nombre.textContent = `Cuenta ${cuenta.tipo} terminada en ${cuenta.numero.slice(-4)}`;

    const numero = document.createElement("span");
    numero.className = "numero-cuenta";
    numero.textContent = `Número de cuenta: ${cuenta.numero}`;

    const estado = document.createElement("span");
    estado.className = `estado-cuenta ${cuenta.estado === "Activa" ? "activa" : "bloqueada"}`;
    estado.textContent = cuenta.estado;

    const saldo = document.createElement("span");
    saldo.textContent = `Saldo: ${new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 0
    }).format(cuenta.saldo)}`;

    datos.append(nombre, numero, estado, saldo);

    const acciones = document.createElement("div");
    acciones.className = "acciones-cuenta";

    const botonVer = document.createElement("button");
    botonVer.type = "button";
    botonVer.className = "boton-secundario";
    botonVer.textContent = "Ver movimientos";
    botonVer.addEventListener("click", () => {
      seleccionarCuenta(cuenta.id);
      window.location.href = "./dashboard.html";
    });

    const botonEstado = document.createElement("button");
    botonEstado.type = "button";
    botonEstado.textContent = cuenta.estado === "Activa" ? "Bloquear" : "Desbloquear";
    botonEstado.addEventListener("click", async () => {
      await cambiarEstadoCuenta(cuenta);
      await mostrarCuentas();
    });

    acciones.append(botonVer, botonEstado);
    fila.append(datos, acciones);
    listaCuentas.appendChild(fila);
  });
}

botonAbrirCuenta?.addEventListener("click", async () => {
  try {
    const nuevaCuenta = await abrirCuenta(selectorTipoNueva.value);
    if (avisoCuenta) {
      avisoCuenta.className = "aviso";
      avisoCuenta.textContent = `Cuenta de ${nuevaCuenta.tipo} creada (${nuevaCuenta.numero}).`;
    }
    await mostrarCuentas();
  } catch {
    if (avisoCuenta) {
      avisoCuenta.className = "aviso error";
      avisoCuenta.textContent = "No se pudo crear la cuenta en el servidor.";
    }
  }
});

if (sesion !== null) {
  mostrarCuentas();
}