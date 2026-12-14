const esLocal =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1";

export const API_URL = esLocal
  ? `http://${window.location.hostname}:3000`
  : "https://sistema-bancario-web-99yx.onrender.com";

// Petición HTTP con tiempo de espera ampliado (45s) para tolerar el encendido en frío de Render
async function peticionJson(ruta, opciones = {}, timeoutMs = 45000) {
  const controller = new AbortController();
  const temporizador = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const respuesta = await fetch(`${API_URL}${ruta}`, {
      headers: {
        "Content-Type": "application/json",
        ...(opciones.headers || {})
      },
      ...opciones,
      signal: controller.signal
    });

    if (!respuesta.ok) {
      throw new Error(`Error HTTP ${respuesta.status} al consultar ${ruta}`);
    }

    if (respuesta.status === 204) return null;
    return await respuesta.json();
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(
        "El servidor tardó demasiado en responder (iniciando servicio en la nube). Intenta de nuevo en unos segundos."
      );
    }
    throw error;
  } finally {
    clearTimeout(temporizador);
  }
}

export function normalizarId(id) {
  return String(id ?? "").trim();
}

/* ===================================================
   USUARIOS (/users)
   =================================================== */
export async function obtenerUsuarios() {
  return await peticionJson("/users");
}

export async function buscarUsuarios(campo, valor) {
  const usuarios = await obtenerUsuarios();
  if (!campo || valor === undefined || valor === null) {
    return usuarios;
  }

  const valorBuscado = String(valor).trim().toLowerCase();
  return usuarios.filter(
    (u) => String(u[campo] ?? "").trim().toLowerCase() === valorBuscado
  );
}

export async function buscarUsuarioPorId(id) {
  return await peticionJson(`/users/${encodeURIComponent(normalizarId(id))}`);
}

export async function buscarUsuarioPorCorreo(correo) {
  const limpio = String(correo || "").trim().toLowerCase();
  const usuarios = await obtenerUsuarios();
  return (
    usuarios.find((u) => String(u.correo || u.email || "").toLowerCase() === limpio) ||
    null
  );
}

export async function crearUsuario(nuevoUsuario) {
  return await peticionJson("/users", {
    method: "POST",
    body: JSON.stringify(nuevoUsuario)
  });
}

export async function actualizarUsuario(id, datosActualizados) {
  return await peticionJson(`/users/${encodeURIComponent(normalizarId(id))}`, {
    method: "PATCH",
    body: JSON.stringify(datosActualizados)
  });
}

/* ===================================================
   CUENTAS BANCARIAS (/accounts)
   =================================================== */
export async function obtenerTodasLasCuentas() {
  return await peticionJson("/accounts");
}

export async function obtenerCuentasPorUsuario(usuarioId) {
  const idBuscado = normalizarId(usuarioId);
  const cuentas = await obtenerTodasLasCuentas();
  return cuentas.filter((c) => {
    const propietario = c.userId ?? c.usuarioId ?? c.idUsuario ?? c.clienteId;
    return normalizarId(propietario) === idBuscado;
  });
}

export async function obtenerCuentaPorId(cuentaId) {
  return await peticionJson(`/accounts/${encodeURIComponent(normalizarId(cuentaId))}`);
}

export async function crearCuenta(nuevaCuenta) {
  return await peticionJson("/accounts", {
    method: "POST",
    body: JSON.stringify(nuevaCuenta)
  });
}

export async function actualizarCuenta(cuentaId, datosActualizados) {
  return await peticionJson(`/accounts/${encodeURIComponent(normalizarId(cuentaId))}`, {
    method: "PATCH",
    body: JSON.stringify(datosActualizados)
  });
}

export async function actualizarEstadoCuenta(cuentaId, nuevoEstado) {
  const cuerpo =
    typeof nuevoEstado === "object" && nuevoEstado !== null
      ? nuevoEstado
      : { status: nuevoEstado, estado: nuevoEstado };

  return await actualizarCuenta(cuentaId, cuerpo);
}

/* ===================================================
   TRANSACCIONES / MOVIMIENTOS (/transactions)
   =================================================== */
export async function obtenerTodasLasTransacciones() {
  return await peticionJson("/transactions");
}

export async function obtenerTransaccionesPorCuenta(cuentaId) {
  const idBuscado = normalizarId(cuentaId);
  const transacciones = await obtenerTodasLasTransacciones();
  return transacciones.filter((t) => {
    const cuentaRef = t.accountId ?? t.cuentaId;
    return normalizarId(cuentaRef) === idBuscado;
  });
}

export async function obtenerTransaccionesPorUsuario(usuarioId) {
  const cuentasUsuario = await obtenerCuentasPorUsuario(usuarioId);
  const idsCuentas = new Set(cuentasUsuario.map((c) => normalizarId(c.id)));
  const idBuscado = normalizarId(usuarioId);
  const transacciones = await obtenerTodasLasTransacciones();

  return transacciones.filter((t) => {
    const cuentaRef = normalizarId(t.accountId ?? t.cuentaId);
    const usuarioRef = normalizarId(t.userId ?? t.usuarioId);
    return idsCuentas.has(cuentaRef) || (usuarioRef !== "" && usuarioRef === idBuscado);
  });
}

export async function registrarTransaccion(nuevaTransaccion) {
  return await peticionJson("/transactions", {
    method: "POST",
    body: JSON.stringify(nuevaTransaccion)
  });
}

/* ===================================================
   AUTENTICACIÓN Y ALIAS DE COMPATIBILIDAD
   =================================================== */
export async function iniciarSesion(correo, clave) {
  const correoLimpio = String(correo || "").trim().toLowerCase();
  const claveLimpia = String(clave || "").trim();
  const usuarios = await obtenerUsuarios();

  return (
    usuarios.find((u) => {
      const emailUsuario = String(u.correo || u.email || "").trim().toLowerCase();
      const passUsuario = String(u.clave || u.password || u.contrasena || "").trim();
      return emailUsuario === correoLimpio && passUsuario === claveLimpia;
    }) || null
  );
}

export const crearCuentaApi = crearCuenta;
export const registrarUsuario = crearUsuario;
export const obtenerCuentas = obtenerTodasLasCuentas;
export const obtenerMovimientos = obtenerTodasLasTransacciones;
export const registrarMovimiento = registrarTransaccion;