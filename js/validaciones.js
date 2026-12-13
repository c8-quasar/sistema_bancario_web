export function calcularEdad(fechaTexto) {
  if (!fechaTexto || !fechaTexto.includes("-")) {
    return NaN;
  }

  const [anio, mes, dia] = fechaTexto.split("-").map(Number);
  const hoy = new Date();
  let edad = hoy.getFullYear() - anio;

  const yaCumplio =
    hoy.getMonth() > mes - 1 ||
    (hoy.getMonth() === mes - 1 && hoy.getDate() >= dia);

  if (!yaCumplio) {
    edad = edad - 1;
  }

  return edad;
}