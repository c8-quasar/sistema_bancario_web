const movimientos = [
  "Compra en supermercado — $45.000",
  "Ingreso recibido — $250.000",
  "Transporte — $12.000",
  "Cafetería — $18.000",
  "Pago recibido — $80.000",
  "Este movimiento no debe aparecer"
];

const lista = document.querySelector("#lista-movimientos");

movimientos.slice(0, 5).forEach((movimiento) => {
  const elemento = document.createElement("li");
  elemento.textContent = movimiento;
  lista.appendChild(elemento);
});