import { protegerRuta } from "./sesion.js";

function validarAcceso() {
  const sesion = protegerRuta();
  if (sesion !== null) {
    document.body.classList.remove("hidden");
  }
}

validarAcceso();

window.addEventListener("pageshow", (evento) => {
  if (evento.persisted) {
    document.body.classList.add("hidden");
    validarAcceso();
  }
});