// Único lugar con la dirección del backend.
// En local (localhost / 127.0.0.1) usa JSON Server en el puerto 3000;
// publicada en GitHub Pages usa el JSON Server desplegado en Render.
// Para conectar otro backend, solo se cambian estas URLs.
const esLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);

export const API_URL = esLocal
  ? "http://localhost:3000"
  : "https://sistema-bancario-web-99yx.onrender.com";
