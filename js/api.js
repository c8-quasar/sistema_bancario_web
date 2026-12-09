// Dirección de la API simulada

const API_URL = "http://localhost:3000";

// Busca usuarios por un campo, por ejemplo: correo
export async function buscarUsuarios(campo, valor) {
    const respuesta = await fetch(`${API_URL}/usuarios?${campo}=${encodeURIComponent(valor)}`);
    if (!respuesta.ok) throw new Error("Error al consultar");
    return await respuesta.json(); // devuelve una lista
}

// Guarda un usuario nuevo
export async function crearUsuario(usuario) {
    const respuesta = await fetch(`${API_URL}/usuarios`, {
        method: "POST", // POST significa "crear"
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(usuario) // objeto convertido a texto JSON
    });
    if (!respuesta.ok) throw new Error("Error al guardar");
    return await respuesta.json();
}

// Busca un usuario que tenga ese correo Y esa contraseña
// Devuelve el usuario si lo encuentra, o null si no existe
export async function iniciarSesion(correo, password) {
    const respuesta = await fetch(
        `${API_URL}/usuarios?correo=${encodeURIComponent(correo)}&password=${encodeURIComponent(password)}`
    );
    if (!respuesta.ok) throw new Error("Error al consultar");

    const lista = await respuesta.json(); // JSON Server siempre devuelve una lista
    return lista[0] || null; // si la lista está vacía, no hay coincidencia
}