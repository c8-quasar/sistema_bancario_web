// Nombre con el que guardamos la sesión en el navegador
const CLAVE_SESION = "sesionBBVA";

// Guarda los datos del usuario que inició sesión
export function guardarSesion(usuario) {
  // 1. Armamos un objeto SIN la contraseña
  const datosSesion = {
    id: usuario.id,
    nombre: usuario.nombre,
    correo: usuario.correo
  };

  // 2. sessionStorage solo guarda texto, así que lo convertimos con JSON.stringify
  sessionStorage.setItem(CLAVE_SESION, JSON.stringify(datosSesion));
}

// Devuelve los datos de la sesión, o null si no hay sesión
export function obtenerSesion() {
  // 1. Leemos el texto guardado
  const texto = sessionStorage.getItem(CLAVE_SESION);

  // 2. Si no hay nada guardado, no hay sesión
  if (texto === null) {
    return null;
  }

  // 3. Convertimos el texto otra vez a objeto con JSON.parse
  return JSON.parse(texto);
}