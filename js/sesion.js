// sesion.js: guarda, lee y borra la sesión en sessionStorage (módulo M1).

// Nombre con el que guardamos la sesión en el navegador
const CLAVE_SESION = "sesionBBVA";

// Guarda los datos del usuario que inició sesión (SIN la contraseña)
export function guardarSesion(usuario) {
  const datosSesion = {
    id: usuario.id,
    nombre: usuario.name,
    correo: usuario.email
  };

  // sessionStorage solo guarda texto, por eso usamos JSON.stringify
  sessionStorage.setItem(CLAVE_SESION, JSON.stringify(datosSesion));
}

// Devuelve los datos de la sesión, o null si no hay sesión
export function obtenerSesion() {
  const texto = sessionStorage.getItem(CLAVE_SESION);
  if (texto === null) {
    return null;
  }

  // Si el texto guardado está dañado, borramos la sesión
  try {
    return JSON.parse(texto);
  } catch {
    sessionStorage.removeItem(CLAVE_SESION);
    return null;
  }
}

// Revisa si hay sesión. Si NO hay, manda a la persona al login.
export function protegerRuta() {
  const sesion = obtenerSesion();

  if (sesion === null) {
    // replace no deja la página protegida en el historial del navegador
    window.location.replace("../index.html");
    return null;
  }

  return sesion;
}

// Borra la sesión guardada (se usa al cerrar sesión)
export function eliminarSesion() {
  sessionStorage.removeItem(CLAVE_SESION);
}
