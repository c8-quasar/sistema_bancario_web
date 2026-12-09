let cuentas = [
  { numero: "•••• 1024", estado: "Activa" }
];

const lista = document.querySelector("#lista-cuentas");
const botonAbrir = document.querySelector("#abrir-cuenta");

function mostrarCuentas() {
  lista.replaceChildren();

  cuentas.forEach((cuenta, indice) => {
    const fila = document.createElement("li");
    const texto = document.createElement("span");
    const boton = document.createElement("button");

    texto.textContent = `Cuenta ${cuenta.numero} — ${cuenta.estado}`;
    boton.textContent =
      cuenta.estado === "Activa" ? "Bloquear" : "Desbloquear";

    boton.addEventListener("click", () => {
      cuenta.estado = cuenta.estado === "Activa" ? "Bloqueada" : "Activa";
      mostrarCuentas();
    });

    fila.append(texto, boton);
    lista.appendChild(fila);
  });
}

botonAbrir.addEventListener("click", () => {
  const numeroNuevo = String(Math.floor(1000 + Math.random() * 9000));

  cuentas.push({
    numero: `•••• ${numeroNuevo}`,
    estado: "Activa"
  });

  mostrarCuentas();
});

mostrarCuentas();