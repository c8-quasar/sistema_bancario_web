import { buscarUsuarios, crearUsuario } from "./api.js";
// NUEVO: importamos la función que calcula la edad
import { calcularEdad } from "./validaciones.js";

// 1. Tomamos el formulario
const formulario = document.getElementById("formRegistro");

// 2. Escuchamos cuando se envía
formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault(); // evita que la página se recargue

  // 3. Leemos los datos (trim quita espacios sobrantes)
  const usuario = {
    nombre: document.getElementById("nombre").value.trim(),
    documento: document.getElementById("documento").value.trim(),
    fechaNacimiento: document.getElementById("fechaNacimiento").value,
    correo: document.getElementById("correo").value.trim().toLowerCase(),
    telefono: document.getElementById("telefono").value.trim(),
    password: document.getElementById("password").value
  };

  // NUEVO: 4. Calculamos la edad con la fecha de nacimiento
  const edad = calcularEdad(usuario.fechaNacimiento);

  // NUEVO: 5. Si la fecha es futura, la edad sale negativa: avisamos
  if (edad < 0) {
    Swal.fire("Fecha no válida", "La fecha de nacimiento no puede ser futura.", "error");
    return; // detiene el registro
  }

  // NUEVO: 6. Si es menor de 18 años, NO se crea la cuenta
  if (edad < 18) {
    Swal.fire({
      title: "Aún no puedes crear tu cuenta",
      text: "Para recibir asesoría, acércate a la oficina más cercana.",
      icon: "info"
    });
    return; // detiene el registro: no llega a guardar nada
  }

  try {
    // 7. Revisamos que no esté repetido
    const porCorreo = await buscarUsuarios("correo", usuario.correo);
    const porDocumento = await buscarUsuarios("documento", usuario.documento);

    if (porCorreo.length > 0 || porDocumento.length > 0) {
      Swal.fire("Usuario existente", "El correo o el documento ya está registrado.", "warning");
      return;
    }

    // 8. Guardamos y avisamos
    await crearUsuario(usuario);
    Swal.fire("¡Cuenta creada!", "Tu registro fue exitoso.", "success");
    formulario.reset(); // limpia los campos
  } catch (error) {
    // 9. Si la API está apagada o falla
    Swal.fire("Error", "No pudimos conectar con el servidor.", "error");
  }
});