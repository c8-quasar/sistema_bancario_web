import { iniciarSesion } from "./api.js";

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

        // 6. Si existe, damos la bienvenida
        // (En BBVA-10 aquí guardaremos la sesión y en BBVA-11 redirigiremos)
        Swal.fire("¡Bienvenida/o!", `Hola, ${usuario.nombre}`, "success");
    } catch (error) {
        // 7. Si la API está apagada o falla
        Swal.fire("Error", "No pudimos conectar con el servidor.", "error");
    }
});