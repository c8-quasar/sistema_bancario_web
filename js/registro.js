import { buscarUsuarios, crearUsuario } from "./api.js";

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

    try {
        // 4. Revisamos que no esté repetido
        const porCorreo = await buscarUsuarios("correo", usuario.correo);
        const porDocumento = await buscarUsuarios("documento", usuario.documento);

        if (porCorreo.length > 0 || porDocumento.length > 0) {
            Swal.fire("Usuario existente", "El correo o el documento ya está registrado.", "warning");
            return; // detiene el registro
        }

        // 5. Guardamos y avisamos
        await crearUsuario(usuario);
        Swal.fire("¡Cuenta creada!", "Tu registro fue exitoso.", "success");
        formulario.reset(); // limpia los campos
    } catch (error) {
        // 6. Si la API está apagada o falla
        Swal.fire("Error", "No pudimos conectar con el servidor.", "error");
    }
});