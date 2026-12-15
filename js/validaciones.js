// validaciones.js: cálculo de la edad para la validación de mayoría de edad.

// Calcula la edad en años a partir de una fecha "AAAA-MM-DD".
// Tiene en cuenta día y mes: quien cumple 18 mañana todavía tiene 17.
export function calcularEdad(fechaTexto) {
  if (!fechaTexto || !fechaTexto.includes("-")) {
    return NaN;
  }

  // 1. Separamos "1995-02-28" en año, mes y día
  const [anio, mes, dia] = fechaTexto.split("-").map(Number);
  const hoy = new Date();

  // 2. Restamos los años
  let edad = hoy.getFullYear() - anio;

  // 3. Si todavía no ha llegado su cumpleaños este año, restamos 1
  //    (en JavaScript los meses empiezan en 0, por eso usamos mes - 1)
  const yaCumplio =
    hoy.getMonth() > mes - 1 ||
    (hoy.getMonth() === mes - 1 && hoy.getDate() >= dia);

  if (!yaCumplio) {
    edad = edad - 1;
  }

  return edad;
}
