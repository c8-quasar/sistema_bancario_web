import {
  obtenerCuentasPorUsuario,
  obtenerTransaccionesPorUsuario
} from "./api.js";
import { protegerRuta } from "./sesion.js";

const sesion = protegerRuta();

let cuentas = [];
let movimientos = [];
let movimientosFiltrados = [];
let paginaActual = 1;

const movimientosPorPagina = 10;
const formatoCOP = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0
});

const totalIngresos = document.getElementById("totalIngresos");
const totalGastos = document.getElementById("totalGastos");
const totalMovimientos = document.getElementById("totalMovimientos");
const filtroCuenta = document.getElementById("filtroCuenta");
const filtroTipo = document.getElementById("filtroTipo");
const fechaInicio = document.getElementById("fechaInicio");
const fechaFin = document.getElementById("fechaFin");
const limpiarFiltros = document.getElementById("limpiarFiltros");
const tablaMovimientos = document.getElementById("tablaMovimientos");
const mensajeEstado = document.getElementById("mensajeEstado");
const paginaAnterior = document.getElementById("paginaAnterior");
const paginaSiguiente = document.getElementById("paginaSiguiente");
const paginaActualElemento = document.getElementById("paginaActual");
const infoPaginacion = document.getElementById("infoPaginacion");

function pintarDatosUsuario(nombre) {
  const nombreUsuario = document.querySelector(".user-info strong");
  const avatarUsuario = document.querySelector(".user-avatar");

  if (nombreUsuario) nombreUsuario.textContent = nombre;
  if (avatarUsuario && nombre) {
    avatarUsuario.textContent = nombre
      .split(" ")
      .filter(Boolean)
      .map((palabra) => palabra[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  }
}

async function cargarDatosIniciales() {
  if (!sesion) return;

  pintarDatosUsuario(sesion.nombre);
  if (mensajeEstado) mensajeEstado.textContent = "Cargando movimientos...";

  try {
    const [datosCuentas, datosMovimientos] = await Promise.all([
      obtenerCuentasPorUsuario(sesion.id),
      obtenerTransaccionesPorUsuario(sesion.id)
    ]);

    cuentas = datosCuentas;
    movimientos = datosMovimientos;
    movimientosFiltrados = [...movimientos];

    if (filtroCuenta) {
      filtroCuenta.innerHTML = '<option value="">Todas las cuentas</option>';
      cuentas.forEach((cuenta) => {
        const opcion = document.createElement("option");
        opcion.value = String(cuenta.id);
        opcion.textContent = `${cuenta.type || "Cuenta"} · ${cuenta.number}`;
        filtroCuenta.appendChild(opcion);
      });
    }

    actualizarResumen();
    if (mensajeEstado) mensajeEstado.textContent = "";
    renderizarMovimientos();
  } catch (error) {
    console.error("Error al cargar los datos del historial:", error);
    if (mensajeEstado) {
      mensajeEstado.textContent =
        "No fue posible cargar el historial. Verifica que JSON Server esté activo en el puerto 3000.";
    }
    if (tablaMovimientos) {
      tablaMovimientos.innerHTML = `
        <tr>
          <td colspan="6" class="empty-message">
            No se pudieron cargar los movimientos.
          </td>
        </tr>
      `;
    }
    actualizarResumen();
    actualizarPaginacion(0, 0);
  }
}

function actualizarResumen() {
  const ingresos = movimientos
    .filter(
      (mov) =>
        mov.type === "deposito" ||
        mov.type === "deposit" ||
        mov.type === "transferencia_recibida" ||
        mov.type === "transfer_in"
    )
    .reduce((total, mov) => total + Number(mov.amount), 0);

  const gastos = movimientos
    .filter(
      (mov) =>
        mov.type === "retiro" ||
        mov.type === "withdrawal" ||
        mov.type === "transferencia_enviada" ||
        mov.type === "transfer_out"
    )
    .reduce((total, mov) => total + Number(mov.amount), 0);

  if (totalIngresos) totalIngresos.textContent = formatoCOP.format(ingresos);
  if (totalGastos) totalGastos.textContent = formatoCOP.format(gastos);
  if (totalMovimientos) totalMovimientos.textContent = movimientos.length;
}

function actualizarPaginacion(inicio, fin) {
  const totalPaginas = Math.ceil(movimientosFiltrados.length / movimientosPorPagina);

  if (paginaActualElemento) paginaActualElemento.textContent = paginaActual;
  if (infoPaginacion) {
    infoPaginacion.textContent =
      movimientosFiltrados.length === 0
        ? "Mostrando 0 de 0 movimientos"
        : `Mostrando ${inicio + 1} a ${fin} de ${movimientosFiltrados.length} movimientos`;
  }

  if (paginaAnterior) paginaAnterior.disabled = paginaActual <= 1;
  if (paginaSiguiente) paginaSiguiente.disabled = paginaActual >= totalPaginas;
}

function renderizarMovimientos() {
  if (!tablaMovimientos) return;

  const totalPaginas = Math.ceil(movimientosFiltrados.length / movimientosPorPagina);
  paginaActual = Math.min(paginaActual, Math.max(totalPaginas, 1));

  const inicio = (paginaActual - 1) * movimientosPorPagina;
  const fin = Math.min(inicio + movimientosPorPagina, movimientosFiltrados.length);
  const movimientosPagina = movimientosFiltrados.slice(inicio, fin);

  tablaMovimientos.innerHTML = "";

  if (movimientosPagina.length === 0) {
    tablaMovimientos.innerHTML = `
      <tr>
        <td colspan="6" class="empty-message">
          No se encontraron movimientos.
        </td>
      </tr>
    `;
  } else {
    const tipos = {
      deposito: "Depósito",
      deposit: "Depósito",
      retiro: "Retiro",
      withdrawal: "Retiro",
      transferencia_recibida: "Transferencia recibida",
      transfer_in: "Transferencia recibida",
      transferencia_enviada: "Transferencia enviada",
      transfer_out: "Transferencia enviada"
    };

    movimientosPagina.forEach((movimiento) => {
      const cuenta = cuentas.find(
        (item) => String(item.id) === String(movimiento.accountId)
      );
      const fila = document.createElement("tr");
      const fecha = document.createElement("td");
      const descripcion = document.createElement("td");
      const numeroCuenta = document.createElement("td");
      const tipo = document.createElement("td");
      const valor = document.createElement("td");
      const estado = document.createElement("td");

      fecha.textContent = new Date(movimiento.date).toLocaleString("es-CO");
      descripcion.textContent = movimiento.description;
      numeroCuenta.textContent = cuenta
        ? cuenta.number
        : `Cuenta ${movimiento.accountId}`;
      tipo.textContent = tipos[movimiento.type] || movimiento.type;
      valor.textContent = formatoCOP.format(Number(movimiento.amount));
      estado.textContent = movimiento.status || "Completado";

      fila.append(fecha, descripcion, numeroCuenta, tipo, valor, estado);
      tablaMovimientos.appendChild(fila);
    });
  }

  actualizarPaginacion(inicio, fin);
}

function aplicarFiltros() {
  const cuentaSeleccionada = filtroCuenta?.value || "";
  const tipoSeleccionado = filtroTipo?.value || "";
  const fechaDesde = fechaInicio?.value || "";
  const fechaHasta = fechaFin?.value || "";

  movimientosFiltrados = movimientos.filter((movimiento) => {
    const fechaMovimiento = String(movimiento.date).slice(0, 10);
    return (
      (!cuentaSeleccionada ||
        String(movimiento.accountId) === String(cuentaSeleccionada)) &&
      (!tipoSeleccionado || movimiento.type === tipoSeleccionado) &&
      (!fechaDesde || fechaMovimiento >= fechaDesde) &&
      (!fechaHasta || fechaMovimiento <= fechaHasta)
    );
  });

  paginaActual = 1;
  renderizarMovimientos();
}

filtroCuenta?.addEventListener("change", aplicarFiltros);
filtroTipo?.addEventListener("change", aplicarFiltros);
fechaInicio?.addEventListener("change", aplicarFiltros);
fechaFin?.addEventListener("change", aplicarFiltros);

limpiarFiltros?.addEventListener("click", () => {
  if (filtroCuenta) filtroCuenta.value = "";
  if (filtroTipo) filtroTipo.value = "";
  if (fechaInicio) fechaInicio.value = "";
  if (fechaFin) fechaFin.value = "";
  aplicarFiltros();
});

paginaAnterior?.addEventListener("click", () => {
  if (paginaActual > 1) {
    paginaActual -= 1;
    renderizarMovimientos();
  }
});

paginaSiguiente?.addEventListener("click", () => {
  const totalPaginas = Math.ceil(movimientosFiltrados.length / movimientosPorPagina);
  if (paginaActual < totalPaginas) {
    paginaActual += 1;
    renderizarMovimientos();
  }
});

if (sesion !== null) {
  cargarDatosIniciales();
}