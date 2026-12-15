// logout.js: cierre de sesión con confirmación (módulo M1).
import { eliminarSesion } from "./sesion.js";

const botonCerrarSesion = document.getElementById("btnCerrarSesion");

botonCerrarSesion?.addEventListener("click", async () => {
  // 1. Preguntamos si está segura/o de salir
  const respuesta = await Swal.fire({
    title: "¿Cerrar sesión?",
    text: "Tendrás que iniciar sesión de nuevo para entrar.",
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Sí, salir",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#004481"
  });

  // 2. Si confirmó, borramos la sesión y volvemos al login.
  //    replace evita que el botón "atrás" regrese a la página protegida.
  if (respuesta.isConfirmed) {
    eliminarSesion();
    window.location.replace("../index.html");
  }
});
