import { API_URL } from "./config.js";

// Función general para realizar peticiones.
async function request(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            headers: {
                "Content-Type": "application/json"
            },
            ...options
        });

        if (!response.ok) {
            throw new Error("No se pudo completar la solicitud.");
        }

        return await response.json();

    } catch (error) {
        console.error("Error en la API:", error);
        throw error;
    }
}

// Obtener un usuario por su ID.
export async function getUserById(userId) {
    return await request(`/users/${userId}`);
}

// Obtener las cuentas de un usuario.
export async function getAccountsByUser(userId) {
    return await request(`/accounts?userId=${userId}`);
}

// Obtener los movimientos de un usuario.
export async function getTransactionsByUser(userId) {
    return await request(`/transactions?userId=${userId}`);
}

// Actualizar los datos personales.
export async function updateUser(userId, userData) {
    return await request(`/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify(userData)
    });
}

// Actualizar la contraseña ficticia.
export async function updatePassword(userId, newPassword) {
    return await request(`/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({
            password: newPassword
        })
    });
}