const CLAVE_SESION = "sesionBBVA";

export function guardarSesion(usuario) {
  const datosSesion = {
    id: usuario.id,
    nombre: usuario.nombre,
    correo: usuario.correo
  };

  sessionStorage.setItem(CLAVE_SESION, JSON.stringify(datosSesion));
}

export function obtenerSesion() {
  const texto = sessionStorage.getItem(CLAVE_SESION);
  if (texto === null) {
    return null;
  }

  try {
    return JSON.parse(texto);
  } catch {
    sessionStorage.removeItem(CLAVE_SESION);
    return null;
  }
}

export function protegerRuta() {
  const sesion = obtenerSesion();

  if (sesion === null) {
    window.location.replace("../index.html");
    return null;
  }

  return sesion;
}

export function eliminarSesion() {
  sessionStorage.removeItem(CLAVE_SESION);
}