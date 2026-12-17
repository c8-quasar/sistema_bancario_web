// historial.js: historial de movimientos con filtros y paginación (módulo M5).
import { obtenerCuentasPorUsuario, obtenerTransaccionesPorUsuario } from "./api.js";
import { protegerRuta } from "./sesion.js";
import { enmascararNumero, esSalida, formatoPesos, NOMBRES_TIPO } from "./formatoCuenta.js";

const sesion = protegerRuta();

const MOVIMIENTOS_POR_PAGINA = 10;

let cuentas = [];
let movimientos = [];          // todos los movimientos del usuario
let movimientosFiltrados = []; // los que quedan después de aplicar los filtros
let paginaActual = 1;

const totalIngresos = document.getElementById("totalIngresos");
const totalGastos = document.getElementById("totalGastos");
const totalMovimientos = document.getElementById("totalMovimientos");
const filtroCuenta = document.getElementById("filtroCuenta");
const filtroTipo = document.getElementById("filtroTipo");
const fechaInicio = document.getElementById("fechaInicio");
const fechaFin = document.getElementById("fechaFin");
const botonLimpiar = document.getElementById("limpiarFiltros");
const tabla = document.getElementById("tablaMovimientos");
const mensajeEstado = document.getElementById("mensajeEstado");
const botonAnterior = document.getElementById("paginaAnterior");
const botonSiguiente = document.getElementById("paginaSiguiente");
const textoPagina = document.getElementById("paginaActual");
const infoPaginacion = document.getElementById("infoPaginacion");

// Nombre y avatar (iniciales) en la barra lateral
function pintarUsuario() {
  const nombre = document.querySelector(".user-info strong");
  const avatar = document.querySelector(".user-avatar");
  if (nombre) nombre.textContent = sesion.nombre;
  if (avatar) {
    const palabras = sesion.nombre.split(" ");
    avatar.textContent = palabras.map((palabra) => palabra[0]).join("").slice(0, 2).toUpperCase();
  }
}

async function cargarDatos() {
  pintarUsuario();
  mensajeEstado.textContent = "Cargando movimientos...";

  try {
    cuentas = await obtenerCuentasPorUsuario(sesion.id);
    movimientos = await obtenerTransaccionesPorUsuario(sesion.id);
  } catch {
    mensajeEstado.textContent = "";
    tabla.innerHTML = `<tr><td colspan="6" class="empty-message">No se pudieron cargar los movimientos.</td></tr>`;
    Swal.fire("Error de conexión", "No fue posible cargar el historial. Intenta de nuevo.", "error");
    return;
  }

  // Más recientes primero
  movimientos.sort((a, b) => new Date(b.date) - new Date(a.date));

  // Opciones del filtro de cuentas
  cuentas.forEach((cuenta) => {
    const opcion = document.createElement("option");
    opcion.value = cuenta.id;
    opcion.textContent = `${cuenta.type} · ${enmascararNumero(cuenta.number)}`;
    filtroCuenta.appendChild(opcion);
  });

  mensajeEstado.textContent = "";
  pintarResumen();
  aplicarFiltros();
}

// Totales de ingresos, gastos y cantidad de movimientos
function pintarResumen() {
  let ingresos = 0;
  let gastos = 0;

  movimientos.forEach((movimiento) => {
    if (esSalida(movimiento.type)) {
      gastos += Number(movimiento.amount);
    } else {
      ingresos += Number(movimiento.amount);
    }
  });

  totalIngresos.textContent = formatoPesos.format(ingresos);
  totalGastos.textContent = formatoPesos.format(gastos);
  totalMovimientos.textContent = movimientos.length;
}

// Devuelve el día "AAAA-MM-DD" de una fecha en la hora del computador (Colombia).
// Ej: una transferencia de las 10:00 p. m. del 16 se guarda como "2026-12-17T03:00:00Z" (UTC),
// pero aquí devuelve "2026-12-16", que es el día en que de verdad se hizo.
function diaLocal(fecha) {
  const d = new Date(fecha);
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
}

// Los filtros se pueden combinar: cuenta + tipo + rango de fechas
function aplicarFiltros() {
  const cuenta = filtroCuenta.value;
  const tipo = filtroTipo.value;
  const desde = fechaInicio.value; // "AAAA-MM-DD" o vacío
  const hasta = fechaFin.value;

  movimientosFiltrados = movimientos.filter((movimiento) => {
    const fecha = diaLocal(movimiento.date);
    const cumpleCuenta = cuenta === "" || String(movimiento.accountId) === cuenta;
    const cumpleTipo = tipo === "" || movimiento.type === tipo;
    const cumpleDesde = desde === "" || fecha >= desde;
    const cumpleHasta = hasta === "" || fecha <= hasta;
    return cumpleCuenta && cumpleTipo && cumpleDesde && cumpleHasta;
  });

  paginaActual = 1;
  pintarTabla();
}

// Pinta solo los 10 movimientos de la página actual
function pintarTabla() {
  const totalPaginas = Math.max(1, Math.ceil(movimientosFiltrados.length / MOVIMIENTOS_POR_PAGINA));
  const inicio = (paginaActual - 1) * MOVIMIENTOS_POR_PAGINA;
  const fin = inicio + MOVIMIENTOS_POR_PAGINA;
  const pagina = movimientosFiltrados.slice(inicio, fin);

  tabla.replaceChildren();

  if (pagina.length === 0) {
    tabla.innerHTML = `<tr><td colspan="6" class="empty-message">No se encontraron movimientos.</td></tr>`;
  }

  pagina.forEach((movimiento) => {
    const cuenta = cuentas.find((item) => String(item.id) === String(movimiento.accountId));
    const egreso = esSalida(movimiento.type);

    const fila = document.createElement("tr");
    const celdas = [
      new Date(movimiento.date).toLocaleString("es-CO"),
      movimiento.description,
      cuenta ? enmascararNumero(cuenta.number) : "-",
      NOMBRES_TIPO[movimiento.type] || movimiento.type,
      `${egreso ? "−" : "+"} ${formatoPesos.format(movimiento.amount)}`,
      "Completado"
    ];

    celdas.forEach((texto, posicion) => {
      const celda = document.createElement("td");
      celda.textContent = texto;
      // La columna 4 es el valor: verde si entra, rojo si sale
      if (posicion === 4) celda.className = egreso ? "valor-egreso" : "valor-ingreso";
      fila.appendChild(celda);
    });

    tabla.appendChild(fila);
  });

  // Textos y botones de la paginación
  const total = movimientosFiltrados.length;
  textoPagina.textContent = paginaActual;
  infoPaginacion.textContent =
    total === 0 ? "Mostrando 0 de 0 movimientos" : `Mostrando ${inicio + 1} a ${Math.min(fin, total)} de ${total} movimientos`;
  botonAnterior.disabled = paginaActual <= 1;
  botonSiguiente.disabled = paginaActual >= totalPaginas;
}

filtroCuenta.addEventListener("change", aplicarFiltros);
filtroTipo.addEventListener("change", aplicarFiltros);
fechaInicio.addEventListener("change", aplicarFiltros);
fechaFin.addEventListener("change", aplicarFiltros);

botonLimpiar.addEventListener("click", () => {
  filtroCuenta.value = "";
  filtroTipo.value = "";
  fechaInicio.value = "";
  fechaFin.value = "";
  aplicarFiltros();
});

botonAnterior.addEventListener("click", () => {
  paginaActual -= 1;
  pintarTabla();
});

botonSiguiente.addEventListener("click", () => {
  paginaActual += 1;
  pintarTabla();
});

if (sesion !== null) {
  cargarDatos();
}
