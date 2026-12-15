// perfil.js: ver y editar datos personales y cambiar la contraseña (módulo M6).
import { obtenerUsuarioPorId, actualizarUsuario, buscarUsuarios } from "./api.js";
import { protegerRuta, guardarSesion } from "./sesion.js";

const sesion = protegerRuta();

const formulario = document.getElementById("formPerfil");
const inputNombre = document.getElementById("nombre");
const inputDocumento = document.getElementById("documento");
const inputCorreo = document.getElementById("correo");
const inputTelefono = document.getElementById("telefono");
const inputPasswordActual = document.getElementById("passwordActual");
const inputPasswordNueva = document.getElementById("passwordNueva");

let usuario = null; // datos del usuario tal como están en el servidor

// 1. Al abrir la página, traemos los datos del usuario y llenamos el formulario
async function cargarPerfil() {
  try {
    usuario = await obtenerUsuarioPorId(sesion.id);
    inputNombre.value = usuario.name;
    inputDocumento.value = usuario.document; // solo lectura: no se puede editar
    inputCorreo.value = usuario.email;
    inputTelefono.value = usuario.phone;
  } catch {
    Swal.fire("Error", "No se pudieron cargar tus datos. Intenta de nuevo.", "error");
  }
}

// 2. Al guardar, validamos y enviamos solo lo que se puede cambiar
formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  if (!usuario) return;

  const nombre = inputNombre.value.trim();
  const correo = inputCorreo.value.trim().toLowerCase();
  const telefono = inputTelefono.value.trim();
  const passwordActual = inputPasswordActual.value;
  const passwordNueva = inputPasswordNueva.value;

  if (!nombre || !correo || !telefono) {
    Swal.fire("Campos incompletos", "Nombre, correo y teléfono son obligatorios.", "warning");
    return;
  }

  const cambios = { name: nombre, email: correo, phone: telefono };

  // Cambio de contraseña: exige la contraseña actual y que sea correcta
  if (passwordNueva !== "") {
    if (passwordActual !== usuario.password) {
      Swal.fire("Contraseña incorrecta", "La contraseña actual no coincide.", "error");
      return;
    }
    if (passwordNueva.length < 6) {
      Swal.fire("Contraseña muy corta", "La nueva contraseña debe tener mínimo 6 caracteres.", "warning");
      return;
    }
    cambios.password = passwordNueva;
  }

  try {
    // Si cambió el correo, revisamos que no lo use otra persona
    if (correo !== usuario.email) {
      const conEseCorreo = await buscarUsuarios("email", correo);
      if (conEseCorreo.length > 0) {
        Swal.fire("Correo en uso", "Ese correo ya está registrado por otro usuario.", "warning");
        return;
      }
    }

    usuario = await actualizarUsuario(sesion.id, cambios);
    guardarSesion(usuario); // actualiza el nombre que se ve en las demás páginas

    inputPasswordActual.value = "";
    inputPasswordNueva.value = "";
    Swal.fire("Perfil actualizado", "Tus datos se guardaron correctamente.", "success");
  } catch {
    Swal.fire("Error", "No se pudieron guardar los cambios. Intenta de nuevo.", "error");
  }
});

if (sesion !== null) {
  cargarPerfil();
}
