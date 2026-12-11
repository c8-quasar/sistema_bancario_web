import { eliminarSesion } from "./sesion.js";

// 1. Buscamos el botón por su id
const botonSalir = document.getElementById("btnCerrarSesion");

// 2. Solo si el botón existe en la página, escuchamos el clic
if (botonSalir) {
  botonSalir.addEventListener("click", async () => {
    // 3. Preguntamos si está segura/o de salir
    const respuesta = await Swal.fire({
      title: "¿Cerrar sesión?",
      text: "Tendrás que iniciar sesión de nuevo para entrar.",
      icon: "question",
      showCancelButton: true,       // muestra el botón de cancelar
      confirmButtonText: "Sí, salir",
      cancelButtonText: "Cancelar"
    });

    // 4. Si presionó "Cancelar", no hacemos nada
    if (!respuesta.isConfirmed) {
      return;
    }

    // 5. Si confirmó, borramos la sesión
    eliminarSesion();

    // 6. Avisamos y, al terminar, volvemos al login
    Swal.fire({
      title: "Sesión cerrada",
      text: "¡Hasta pronto!",
      icon: "success",
      timer: 1200,
      showConfirmButton: false
    }).then(() => {
      // replace evita que el botón "atrás" regrese a la página protegida
      window.location.replace("index.html");
    });
  });
}