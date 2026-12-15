// registro.js: registro de usuarios con validación de mayoría de edad (módulo M1).
import { buscarUsuarios, crearUsuario } from "./api.js";
import { calcularEdad } from "./validaciones.js";
import { obtenerSesion } from "./sesion.js";

// Si ya tiene sesión, no tiene sentido registrarse: lo mandamos al dashboard
if (obtenerSesion() !== null) {
  window.location.replace("./dashboard.html");
}

const formulario = document.getElementById("formRegistro");

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault(); // evita que la página se recargue

  // 1. Leemos los datos (trim quita espacios sobrantes)
  const nombre = document.getElementById("nombre").value.trim();
  const documento = document.getElementById("documento").value.trim();
  const fechaNacimiento = document.getElementById("fechaNacimiento").value;
  const correo = document.getElementById("correo").value.trim().toLowerCase();
  const telefono = document.getElementById("telefono").value.trim();
  const password = document.getElementById("password").value;

  if (!nombre || !documento || !fechaNacimiento || !correo || !telefono || !password) {
    Swal.fire("Campos incompletos", "Por favor diligencia todos los campos.", "warning");
    return;
  }

  // 2. Calculamos la edad. Si la fecha es futura, la edad sale negativa.
  const edad = calcularEdad(fechaNacimiento);

  if (Number.isNaN(edad) || edad < 0) {
    Swal.fire("Fecha no válida", "La fecha de nacimiento no puede ser futura.", "error");
    return;
  }

  // 3. Menor de edad: NO se crea nada en la base de datos
  if (edad < 18) {
    Swal.fire({
      title: "Aún no puedes crear tu cuenta",
      text: "Para recibir asesoría, acércate a la oficina más cercana.",
      icon: "info"
    });
    return;
  }

  try {
    // 4. No se permiten correos ni documentos repetidos
    const porCorreo = await buscarUsuarios("email", correo);
    const porDocumento = await buscarUsuarios("document", documento);

    if (porCorreo.length > 0 || porDocumento.length > 0) {
      Swal.fire("Usuario existente", "El correo o el documento ya está registrado.", "warning");
      return;
    }

    // 5. Guardamos el usuario con los mismos campos que usa db.json
    await crearUsuario({
      name: nombre,
      document: documento,
      birthDate: fechaNacimiento,
      email: correo,
      phone: telefono,
      password,
      role: "client",
      createdAt: new Date().toISOString()
    });

    // 6. Avisamos y lo llevamos al login
    await Swal.fire({
      title: "¡Cuenta creada!",
      text: "Tu registro fue exitoso. Ahora inicia sesión.",
      icon: "success",
      timer: 1600,
      showConfirmButton: false
    });
    window.location.replace("../index.html");
  } catch {
    Swal.fire("Error", "No pudimos conectar con el servidor. Intenta de nuevo.", "error");
  }
});
