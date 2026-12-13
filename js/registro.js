import { buscarUsuarios, crearUsuario } from "./api.js";
import { calcularEdad } from "./validaciones.js";
import { obtenerSesion } from "./sesion.js";

if (obtenerSesion() !== null) {
  window.location.replace("./dashboard.html");
}

const formulario = document.getElementById("formRegistro");

formulario?.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const nombre = document.getElementById("nombre").value.trim();
  const documento = document.getElementById("documento").value.trim();
  const fechaNacimiento = document.getElementById("fechaNacimiento").value;
  const correo = document.getElementById("correo").value.trim().toLowerCase();
  const telefono = document.getElementById("telefono").value.trim();
  const direccion = document.getElementById("direccion")?.value.trim() || "Sin dirección registrada";
  const password = document.getElementById("password").value;

  if (!nombre || !documento || !fechaNacimiento || !correo || !telefono || !password) {
    Swal.fire("Campos incompletos", "Por favor diligencia todos los campos obligatorios.", "warning");
    return;
  }

  const edad = calcularEdad(fechaNacimiento);

  if (Number.isNaN(edad) || edad < 0) {
    Swal.fire("Fecha no válida", "La fecha de nacimiento no puede ser futura.", "error");
    return;
  }

  if (edad < 18) {
    Swal.fire({
      title: "Aún no puedes crear tu cuenta",
      text: "Para recibir asesoría, acércate a la oficina más cercana.",
      icon: "info"
    });
    return;
  }

  try {
    // Validación de unicidad contra /users (email y document)
    const [porCorreo, porDocumento] = await Promise.all([
      buscarUsuarios("email", correo),
      buscarUsuarios("document", documento)
    ]);

    if (porCorreo.length > 0 || porDocumento.length > 0) {
      Swal.fire("Usuario existente", "El correo o el documento ya está registrado.", "warning");
      return;
    }

    // Objeto con el esquema exacto de db.json ("users")
    const nuevoUsuario = {
      name: nombre,
      email: correo,
      phone: telefono,
      address: direccion,
      document: documento,
      birthDate: fechaNacimiento,
      password
    };

    await crearUsuario(nuevoUsuario);
    formulario.reset();

    await Swal.fire({
      title: "¡Cuenta creada!",
      text: "Tu registro fue exitoso. Ahora inicia sesión.",
      icon: "success",
      timer: 1600,
      showConfirmButton: false
    });

    window.location.replace("../index.html");
  } catch {
    Swal.fire("Error", "No pudimos conectar con el servidor.", "error");
  }
});