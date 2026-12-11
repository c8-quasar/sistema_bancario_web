const listaCuentas = document.querySelector("#lista-cuentas");
const botonAbrirCuenta = document.querySelector("#abrir-cuenta");
const formularioTransferencia = document.querySelector("#form-transferencia");
const selectorOrigen = document.querySelector("#cuenta-origen");
const selectorDestino = document.querySelector("#cuenta-destino");
const selectorTipoDestino = document.querySelector("#tipo-destino");
const selectorTipoCuentaDestino = document.querySelector("#tipo-cuenta-destino");
const destinoPropio = document.querySelector("#destino-propio");
const destinoExterno = document.querySelector("#destino-externo");
const nombreDestinatario = document.querySelector("#nombre-destinatario");
const bancoDestino = document.querySelector("#banco-destino");
const numeroDestino = document.querySelector("#numero-destino");
const campoMonto = document.querySelector("#monto-transferencia");
const avisoCuenta = document.querySelector("#aviso-cuenta");
const avisoTransferencia = document.querySelector("#aviso-transferencia");
const botonTransferir = document.querySelector("#boton-transferir");
const selectorTipoNueva = document.querySelector("#tipo-nueva-cuenta");

function nombreCorto(cuenta) {
  return `${cuenta.tipo} ···· ${cuenta.numero.slice(-4)} (${cuenta.estado})`;
}

function llenarSelector(selector, cuentas, valorPreferido) {
  selector.replaceChildren();
  cuentas.forEach((cuenta) => {
    const opcion = document.createElement("option");
    opcion.value = cuenta.id;
    opcion.textContent = nombreCorto(cuenta);
    opcion.disabled = cuenta.estado !== "Activa";
    selector.appendChild(opcion);
  });

  const valorDisponible = cuentas.some(
    (cuenta) => cuenta.id === valorPreferido && cuenta.estado === "Activa"
  );
  if (valorDisponible) selector.value = valorPreferido;
  else selector.value = cuentas.find((cuenta) => cuenta.estado === "Activa")?.id || "";
}

function actualizarTipoDestino() {
  const esPropia = selectorTipoDestino.value === "propia";
  destinoPropio.hidden = !esPropia;
  selectorDestino.disabled = !esPropia;
  selectorDestino.required = esPropia;
  destinoExterno.hidden = esPropia;
  [nombreDestinatario, bancoDestino, numeroDestino, selectorTipoCuentaDestino].forEach((campo) => {
    campo.disabled = esPropia;
    campo.required = !esPropia;
  });
}

function mostrarCuentas() {
  const cuentas = BBVA.leerCuentas();
  listaCuentas.replaceChildren();

  cuentas.forEach((cuenta) => {
    const fila = document.createElement("li");
    const datos = document.createElement("div");
    datos.className = "datos-cuenta";

    const nombre = document.createElement("strong");
    nombre.textContent = `Cuenta ${cuenta.tipo} terminada en ${cuenta.numero.slice(-4)}`;
    const numero = document.createElement("span");
    numero.className = "numero-cuenta";
    numero.textContent = `Número de cuenta: ${cuenta.numero}`;
    const estado = document.createElement("span");
    estado.className = `estado-cuenta ${cuenta.estado === "Activa" ? "activa" : "bloqueada"}`;
    estado.textContent = cuenta.estado;
    const saldo = document.createElement("span");
    saldo.textContent = `Saldo: ${new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 0
    }).format(cuenta.saldo)}`;
    datos.append(nombre, numero, estado, saldo);

    const acciones = document.createElement("div");
    acciones.className = "acciones-cuenta";

    const botonVer = document.createElement("button");
    botonVer.type = "button";
    botonVer.className = "boton-secundario";
    botonVer.textContent = "Ver movimientos";
    botonVer.addEventListener("click", () => {
      BBVA.seleccionarCuenta(cuenta.id);
      window.location.href = "dashboard.html";
    });

    const botonEstado = document.createElement("button");
    botonEstado.type = "button";
    botonEstado.textContent = cuenta.estado === "Activa" ? "Bloquear" : "Desbloquear";
    botonEstado.addEventListener("click", () => {
      BBVA.cambiarEstado(cuenta.id);
      mostrarCuentas();
    });

    acciones.append(botonVer, botonEstado);
    fila.append(datos, acciones);
    listaCuentas.appendChild(fila);
  });

  const origenAnterior = selectorOrigen.value;
  const destinoAnterior = selectorDestino.value;
  llenarSelector(selectorOrigen, cuentas, origenAnterior || BBVA.cuentaSeleccionadaId(cuentas));
  const otraCuentaActiva = cuentas.find(
    (cuenta) => cuenta.id !== selectorOrigen.value && cuenta.estado === "Activa"
  );
  llenarSelector(selectorDestino, cuentas, destinoAnterior || otraCuentaActiva?.id);

  const cuentasActivas = cuentas.filter((cuenta) => cuenta.estado === "Activa");
  const minimoCuentas = selectorTipoDestino.value === "propia" ? 2 : 1;
  botonTransferir.disabled = cuentasActivas.length < minimoCuentas;
  if (cuentasActivas.length < minimoCuentas) {
    avisoTransferencia.textContent = selectorTipoDestino.value === "propia"
      ? "Necesitas dos cuentas activas para transferir entre tus cuentas."
      : "Necesitas una cuenta activa como origen.";
  } else if (avisoTransferencia.textContent.startsWith("Necesitas ")) {
    avisoTransferencia.textContent = "";
  }
  actualizarTipoDestino();
}

botonAbrirCuenta.addEventListener("click", () => {
  const nuevaCuenta = BBVA.abrirCuenta(selectorTipoNueva.value);
  avisoCuenta.textContent = `Cuenta de ${nuevaCuenta.tipo} creada. Su número es ${nuevaCuenta.numero}. También aparecerá en el Dashboard.`;
  mostrarCuentas();
});

formularioTransferencia.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const resultado = selectorTipoDestino.value === "propia"
    ? BBVA.transferir(selectorOrigen.value, selectorDestino.value, campoMonto.value)
    : BBVA.transferirExterna(
      selectorOrigen.value,
      bancoDestino.value,
      nombreDestinatario.value,
      numeroDestino.value,
      selectorTipoCuentaDestino.value,
      campoMonto.value
    );

  avisoTransferencia.textContent = resultado.mensaje;
  avisoTransferencia.className = resultado.ok ? "aviso exito" : "aviso error";
  if (resultado.ok) {
    campoMonto.value = "";
    nombreDestinatario.value = "";
    numeroDestino.value = "";
  }
  mostrarCuentas();
});

selectorTipoDestino.addEventListener("change", () => {
  actualizarTipoDestino();
  mostrarCuentas();
});

window.addEventListener("storage", (evento) => {
  if (evento.key === BBVA.claveCuentas) mostrarCuentas();
});

mostrarCuentas();
