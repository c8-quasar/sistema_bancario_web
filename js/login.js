import { iniciarSesion } from "./api.js";
// NUEVO: importamos la función que guarda la sesión
import { guardarSesion } from "./sesion.js";

// 1. Tomamos el formulario
const formulario = document.getElementById("formLogin");

// 2. Escuchamos cuando se envía
formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault(); // evita que la página se recargue

    // 3. Leemos lo que escribió la persona
    const correo = document.getElementById("correo").value.trim().toLowerCase();
    const password = document.getElementById("password").value;

    try {
        // 4. Preguntamos a JSON Server si existe ese usuario
        const usuario = await iniciarSesion(correo, password);

        // 5. Si no existe, mostramos error y hacemos temblar el formulario
        if (usuario === null) {
            Swal.fire("Datos incorrectos", "Revisa tu correo y tu contraseña.", "error");
            formulario.classList.add("animate__animated", "animate__shakeX");
            // Cuando termina la animación, quitamos la clase para poder repetirla
            formulario.addEventListener(
                "animationend",
                () => formulario.classList.remove("animate__animated", "animate__shakeX"),
                { once: true }
            );
            return; // detiene el proceso
        }

        // NUEVO: 6. Si existe, guardamos la sesión en el navegador
        guardarSesion(usuario);

        // 7. Damos la bienvenida
        // (En BBVA-11 aquí redirigiremos al dashboard)
        Swal.fire("¡Bienvenida/o!", `Hola, ${usuario.nombre}`, "success");
    } catch (error) {
        // 8. Si la API está apagada o falla
        Swal.fire("Error", "No pudimos conectar con el servidor.", "error");
    }
});

import { guardarSesion, obtenerSesion } from "./sesion.js";

// Si ya hay sesión iniciada, no tiene sentido ver el login
if (obtenerSesion() !== null) {
  window.location.replace("dashboard.html");
}