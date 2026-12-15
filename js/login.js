// login.js: inicio de sesión validado contra JSON Server (módulo M1).
import { iniciarSesion } from "./api.js";
import { guardarSesion, obtenerSesion } from "./sesion.js";

// Si ya hay sesión iniciada, no tiene sentido ver el login
if (obtenerSesion() !== null) {
  window.location.replace("./pages/dashboard.html");
}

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

    // 5. Si no existe, mostramos error y hacemos temblar el formulario (Animate.css)
    if (usuario === null) {
      Swal.fire("Datos incorrectos", "Revisa tu correo y tu contraseña.", "error");
      formulario.classList.add("animate__animated", "animate__shakeX");
      // Cuando termina la animación, quitamos la clase para poder repetirla
      formulario.addEventListener(
        "animationend",
        () => formulario.classList.remove("animate__animated", "animate__shakeX"),
        { once: true }
      );
      return;
    }

    // 6. Si existe, guardamos la sesión y damos la bienvenida
    guardarSesion(usuario);

    await Swal.fire({
      title: "¡Bienvenida/o!",
      text: `Hola, ${usuario.name}`,
      icon: "success",
      timer: 1400,
      showConfirmButton: false
    });

    // 7. Lo llevamos al dashboard
    window.location.replace("./pages/dashboard.html");
  } catch {
    // 8. Si el servidor está apagado o falla
    Swal.fire("Error", "No pudimos conectar con el servidor. Intenta de nuevo en unos segundos.", "error");
  }
});
