import {
    getUserById,
    getAccountsByUser,
    getTransactionsByUser
} from "../services/api.js";
import { USER_ID } from "../services/config.js";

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

async function cargarDatosIniciales() {
    mensajeEstado.textContent = "Cargando movimientos...";

    try {
        const [usuario, datosCuentas, datosMovimientos] = await Promise.all([
            getUserById(USER_ID),
            getAccountsByUser(USER_ID),
            getTransactionsByUser(USER_ID)
        ]);

        if (!Array.isArray(datosCuentas) || !Array.isArray(datosMovimientos)) {
            throw new Error("La API devolvió datos con un formato inesperado.");
        }

        cuentas = datosCuentas.filter(
            cuenta => Number(cuenta.userId) === Number(USER_ID)
        );
        movimientos = datosMovimientos.filter(
            movimiento => Number(movimiento.userId) === Number(USER_ID)
        );
        movimientosFiltrados = [...movimientos];

        const nombreUsuario = document.querySelector(".user-info strong");
        const avatarUsuario = document.querySelector(".user-avatar");

        if (nombreUsuario) {
            nombreUsuario.textContent = usuario.name;
        }

        if (avatarUsuario) {
            avatarUsuario.textContent = usuario.name
                .split(" ")
                .map(palabra => palabra[0])
                .join("")
                .substring(0, 2)
                .toUpperCase();
        }

        filtroCuenta.innerHTML = '<option value="">Todas las cuentas</option>';
        cuentas.forEach(cuenta => {
            const opcion = document.createElement("option");
            opcion.value = cuenta.id;
            opcion.textContent = cuenta.number;
            filtroCuenta.appendChild(opcion);
        });

        actualizarResumen();
        mensajeEstado.textContent = "";
        renderizarMovimientos();
    } catch (error) {
        console.error("Error al cargar los datos del historial:", error);
        mensajeEstado.textContent =
            "No fue posible cargar el historial. Verifica que la API local esté iniciada con «npm run server» e inténtalo nuevamente.";
        tablaMovimientos.innerHTML = `
            <tr>
                <td colspan="6" class="empty-message">
                    No se pudieron cargar los movimientos.
                </td>
            </tr>
        `;
        actualizarResumen();
        actualizarPaginacion(0, 0);
    }
}

function actualizarResumen() {
    const ingresos = movimientos
        .filter(movimiento =>
            movimiento.type === "deposito" ||
            movimiento.type === "transferencia_recibida"
        )
        .reduce((total, movimiento) => total + Number(movimiento.amount), 0);

    const gastos = movimientos
        .filter(movimiento =>
            movimiento.type === "retiro" ||
            movimiento.type === "transferencia_enviada"
        )
        .reduce((total, movimiento) => total + Number(movimiento.amount), 0);

    totalIngresos.textContent = formatoCOP.format(ingresos);
    totalGastos.textContent = formatoCOP.format(gastos);
    totalMovimientos.textContent = movimientos.length;
}

function actualizarPaginacion(inicio, fin) {
    const totalPaginas = Math.ceil(
        movimientosFiltrados.length / movimientosPorPagina
    );

    paginaActualElemento.textContent = paginaActual;
    infoPaginacion.textContent = movimientosFiltrados.length === 0
        ? "Mostrando 0 de 0 movimientos"
        : `Mostrando ${inicio + 1} a ${fin} de ${movimientosFiltrados.length} movimientos`;

    paginaAnterior.disabled = paginaActual <= 1;
    paginaSiguiente.disabled = paginaActual >= totalPaginas;
}

function renderizarMovimientos() {
    const totalPaginas = Math.ceil(
        movimientosFiltrados.length / movimientosPorPagina
    );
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
            retiro: "Retiro",
            transferencia_recibida: "Transferencia recibida",
            transferencia_enviada: "Transferencia enviada"
        };

        movimientosPagina.forEach(movimiento => {
            const cuenta = cuentas.find(
                item => Number(item.id) === Number(movimiento.accountId)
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
            estado.textContent = movimiento.status || "Registrado";

            fila.append(
                fecha,
                descripcion,
                numeroCuenta,
                tipo,
                valor,
                estado
            );
            tablaMovimientos.appendChild(fila);
        });
    }

    actualizarPaginacion(inicio, fin);
}

function aplicarFiltros() {
    const cuentaSeleccionada = filtroCuenta.value;
    const tipoSeleccionado = filtroTipo.value;
    const fechaDesde = fechaInicio.value;
    const fechaHasta = fechaFin.value;

    movimientosFiltrados = movimientos.filter(movimiento => {
        const fechaMovimiento = movimiento.date.slice(0, 10);
        return (
            (!cuentaSeleccionada ||
                String(movimiento.accountId) === cuentaSeleccionada) &&
            (!tipoSeleccionado || movimiento.type === tipoSeleccionado) &&
            (!fechaDesde || fechaMovimiento >= fechaDesde) &&
            (!fechaHasta || fechaMovimiento <= fechaHasta)
        );
    });

    paginaActual = 1;
    renderizarMovimientos();
}

filtroCuenta.addEventListener("change", aplicarFiltros);
filtroTipo.addEventListener("change", aplicarFiltros);
fechaInicio.addEventListener("change", aplicarFiltros);
fechaFin.addEventListener("change", aplicarFiltros);

limpiarFiltros.addEventListener("click", () => {
    filtroCuenta.value = "";
    filtroTipo.value = "";
    fechaInicio.value = "";
    fechaFin.value = "";
    aplicarFiltros();
});

paginaAnterior.addEventListener("click", () => {
    if (paginaActual > 1) {
        paginaActual -= 1;
        renderizarMovimientos();
    }
});

paginaSiguiente.addEventListener("click", () => {
    const totalPaginas = Math.ceil(
        movimientosFiltrados.length / movimientosPorPagina
    );
    if (paginaActual < totalPaginas) {
        paginaActual += 1;
        renderizarMovimientos();
    }
});

cargarDatosIniciales();
