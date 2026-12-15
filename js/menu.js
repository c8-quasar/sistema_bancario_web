// menu.js: abre y cierra el menú en pantallas pequeñas (botón hamburguesa).
const botonMenu = document.getElementById("btnMenuHamburguesa");
const menu = document.getElementById("bbvaMenuCollapse");

botonMenu?.addEventListener("click", () => {
  const abierto = menu.classList.toggle("abierto");
  // aria-expanded le dice a los lectores de pantalla si el menú está abierto
  botonMenu.setAttribute("aria-expanded", String(abierto));
});
