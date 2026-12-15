// guardia.js: protección de rutas (módulo M1).
// Se carga en todas las páginas internas. El <body> empieza oculto
// y solo se muestra si hay una sesión activa.
import { protegerRuta } from "./sesion.js";

function validarAcceso() {
  const sesion = protegerRuta(); // si no hay sesión, redirige al login
  if (sesion !== null) {
    document.body.classList.remove("hidden");
  }
}

validarAcceso();

// Si la persona cerró sesión y presiona "atrás", el navegador puede mostrar
// la página guardada en memoria. Aquí volvemos a revisar la sesión.
window.addEventListener("pageshow", (evento) => {
  if (evento.persisted) {
    document.body.classList.add("hidden");
    validarAcceso();
  }
});
