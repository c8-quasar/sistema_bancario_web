import { protegerRuta } from "./sesion.js";

// 1. Preguntamos si hay sesión (si no hay, ya nos manda al login)
const sesion = protegerRuta();

// 2. Si hay sesión, mostramos la página (quitamos la clase "hidden" del body)
if (sesion !== null) {
  document.body.classList.remove("hidden");
}