import { API_URL, actualizarUsuario } from "./api.js";
import { protegerRuta, guardarSesion } from "./sesion.js";

const sesion = protegerRuta();

const formPerfil = document.getElementById("formPerfil") || document.querySelector("form");
const inputNombre = document.getElementById("nombre") || document.getElementById("name");
const inputDocumento = document.getElementById("documento") || document.getElementById("document");
const inputCorreo = document.getElementById("correo") || document.getElementById("email");
const inputTelefono = document.getElementById("telefono") || document.getElementById("phone");
const inputDireccion = document.getElementById("direccion") || document.getElementById("address");
const inputPasswordNueva = document.getElementById("passwordNueva") || document.getElementById("password");

async function cargarPerfil() {
  if (!sesion) return;

  if (inputNombre) inputNombre.value = sesion.nombre || "";
  if (inputCorreo) inputCorreo.value = sesion.correo || "";

  try {
    const res = await fetch(`${API_URL}/users/${encodeURIComponent(sesion.id)}`);
    if (!res.ok) return;
    const usuario = await res.json();

    if (inputNombre) inputNombre.value = usuario.name || "";
    if (inputDocumento) inputDocumento.value = usuario.document || "";
    if (inputCorreo) inputCorreo.value = usuario.email || "";
    if (inputTelefono) inputTelefono.value = usuario.phone || "";
    if (inputDireccion) inputDireccion.value = usuario.address || "";
  } catch {
    // Mantiene los datos básicos cargados desde sessionStorage
  }
}

formPerfil?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!sesion) return;

  const cambios = {};
  if (inputNombre?.value.trim()) cambios.name = inputNombre.value.trim();
  if (inputTelefono?.value.trim()) cambios.phone = inputTelefono.value.trim();
  if (inputDireccion?.value.trim()) cambios.address = inputDireccion.value.trim();
  if (inputPasswordNueva?.value.trim()) cambios.password = inputPasswordNueva.value.trim();

  try {
    const actualizado = await actualizarUsuario(sesion.id, cambios);
    guardarSesion({
      id: sesion.id,
      nombre: actualizado.name || cambios.name || sesion.nombre,
      correo: actualizado.email || sesion.correo
    });

    if (inputPasswordNueva) inputPasswordNueva.value = "";
    Swal.fire("Perfil actualizado", "Tus datos se guardaron correctamente.", "success");
  } catch {
    Swal.fire("Error", "No se pudieron actualizar los datos en el servidor.", "error");
  }
});

if (sesion !== null) {
  cargarPerfil();
}