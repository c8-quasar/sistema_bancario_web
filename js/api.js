const hostActual = window.location.hostname || "127.0.0.1";
export const API_URL = `http://${hostActual}:3000`;

export function normalizarId(id) {
  if (id === null || id === undefined || id === "") return id;
  return /^\d+$/.test(String(id)) ? Number(id) : String(id);
}

// ==========================================
// USUARIOS (/users)
// ==========================================
export async function buscarUsuarios(campo, valor) {
  const res = await fetch(`${API_URL}/users?${encodeURIComponent(campo)}=${encodeURIComponent(valor)}`);
  if (!res.ok) throw new Error(`Error consultando usuarios (${res.status})`);
  return await res.json();
}

export async function obtenerUsuarios() {
  const res = await fetch(`${API_URL}/users`);
  if (!res.ok) throw new Error(`Error listando usuarios (${res.status})`);
  return await res.json();
}

export async function crearUsuario(usuario) {
  const res = await fetch(`${API_URL}/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(usuario)
  });
  if (!res.ok) throw new Error(`Error creando usuario (${res.status})`);
  return await res.json();
}

export async function iniciarSesion(correo, password) {
  const correoLimpio = correo.trim().toLowerCase();
  const res = await fetch(`${API_URL}/users`);
  if (!res.ok) throw new Error(`Error conectando con /users (${res.status})`);

  const lista = await res.json();
  const encontrado = lista.find(
    (u) => String(u.email || "").trim().toLowerCase() === correoLimpio && u.password === password
  );

  if (!encontrado) return null;

  return {
    ...encontrado,
    id: normalizarId(encontrado.id),
    nombre: encontrado.name,
    correo: encontrado.email,
    documento: encontrado.document,
    telefono: encontrado.phone
  };
}

export async function actualizarUsuario(id, datosParciales) {
  const res = await fetch(`${API_URL}/users/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datosParciales)
  });
  if (!res.ok) throw new Error(`Error actualizando usuario (${res.status})`);
  return await res.json();
}

// ==========================================
// CUENTAS (/accounts)
// ==========================================
export async function obtenerCuentasPorUsuario(userId) {
  const res = await fetch(`${API_URL}/accounts`);
  if (!res.ok) throw new Error(`Error consultando cuentas (${res.status})`);
  const todas = await res.json();
  return todas.filter((c) => String(c.userId) === String(userId));
}

export async function obtenerTodasLasCuentas() {
  const res = await fetch(`${API_URL}/accounts`);
  if (!res.ok) throw new Error(`Error listando todas las cuentas (${res.status})`);
  return await res.json();
}

export async function crearCuentaApi(payload) {
  const res = await fetch(`${API_URL}/accounts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error(`Error creando cuenta (${res.status})`);
  return await res.json();
}

export async function actualizarEstadoCuenta(accountId, nuevoEstado) {
  const res = await fetch(`${API_URL}/accounts/${encodeURIComponent(accountId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: nuevoEstado })
  });
  if (!res.ok) throw new Error(`Error actualizando estado de cuenta (${res.status})`);
  return await res.json();
}

export async function actualizarSaldoCuenta(accountId, nuevoSaldo) {
  const res = await fetch(`${API_URL}/accounts/${encodeURIComponent(accountId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ balance: Number(nuevoSaldo) })
  });
  if (!res.ok) throw new Error(`Error actualizando saldo (${res.status})`);
  return await res.json();
}

// ==========================================
// TRANSACCIONES (/transactions)
// ==========================================
export async function obtenerTransaccionesPorUsuario(userId) {
  const res = await fetch(`${API_URL}/transactions`);
  if (!res.ok) throw new Error(`Error consultando transacciones (${res.status})`);
  const todas = await res.json();
  return todas
    .filter((t) => String(t.userId) === String(userId))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

export async function registrarTransaccion({ userId, accountId, type, description, amount, date }) {
  const payload = {
    userId: normalizarId(userId),
    accountId: normalizarId(accountId),
    type,
    description: String(description).trim(),
    amount: Number(amount),
    date: date || new Date().toISOString()
  };

  const res = await fetch(`${API_URL}/transactions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error(`Error registrando transacción (${res.status})`);
  return await res.json();
}