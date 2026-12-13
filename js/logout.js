import { eliminarSesion } from "./sesion.js";

const botonCerrarSesion = document.querySelector("#btnCerrarSesion");

botonCerrarSesion?.addEventListener("click", async () => {
  const resultado = await Swal.fire({
    title: "¿Cerrar sesión?",
    text: "Tendrás que iniciar sesión de nuevo para entrar.",
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Sí, salir",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#004481"
  });

  if (resultado.isConfirmed) {
    eliminarSesion();
    window.location.replace("../index.html");
  }
});

// Control del menú desplegable en pantallas pequeñas (< 860px)
const btnMenuHamburguesa = document.getElementById("btnMenuHamburguesa");
const menuCollapse = document.getElementById("bbvaMenuCollapse");

btnMenuHamburguesa?.addEventListener("click", () => {
  const estaAbierto = menuCollapse?.classList.toggle("abierto");
  btnMenuHamburguesa.setAttribute("aria-expanded", String(Boolean(estaAbierto)));
});