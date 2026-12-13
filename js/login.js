import { iniciarSesion } from "./api.js";
import { guardarSesion, obtenerSesion } from "./sesion.js";

// Si ya tiene sesión activa, redirige directamente al dashboard
if (obtenerSesion() !== null) {
  window.location.replace("./pages/dashboard.html");
}

const formulario = document.getElementById("formLogin");

formulario?.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const correo = document.getElementById("correo").value.trim().toLowerCase();
  const password = document.getElementById("password").value;

  try {
    const usuario = await iniciarSesion(correo, password);

    if (usuario === null) {
      Swal.fire("Datos incorrectos", "Revisa tu correo y tu contraseña.", "error");
      formulario.classList.add("animate__animated", "animate__shakeX");
      formulario.addEventListener(
        "animationend",
        () => formulario.classList.remove("animate__animated", "animate__shakeX"),
        { once: true }
      );
      return;
    }

    guardarSesion(usuario);

    await Swal.fire({
      title: "¡Bienvenida/o!",
      text: `Hola, ${usuario.nombre}`,
      icon: "success",
      timer: 1400,
      showConfirmButton: false
    });

    window.location.replace("./pages/dashboard.html");
  } catch (error) {
    console.error("Detalle del error al conectar con JSON Server:", error);
    Swal.fire(
      "Error",
      "No pudimos conectar con el servidor. Verifica que JSON Server esté activo en el puerto 3000 y los escudos de Brave desactivados para 127.0.0.1.",
      "error"
    );
  }
});