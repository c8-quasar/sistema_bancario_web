// Calcula la edad en años a partir de una fecha con formato "AAAA-MM-DD"
export function calcularEdad(fechaTexto) {
  // 1. Separamos el texto "1995-02-28" en año, mes y día
  const [anio, mes, dia] = fechaTexto.split("-").map(Number);

  // 2. Fecha de hoy
  const hoy = new Date();

  // 3. Restamos los años (el mes en JavaScript empieza en 0, por eso mes - 1)
  let edad = hoy.getFullYear() - anio;

  // 4. Si todavía no ha llegado su cumpleaños este año, restamos 1
  const yaCumplio =
    hoy.getMonth() > mes - 1 ||
    (hoy.getMonth() === mes - 1 && hoy.getDate() >= dia);

  if (!yaCumplio) {
    edad = edad - 1;
  }

  return edad;
}