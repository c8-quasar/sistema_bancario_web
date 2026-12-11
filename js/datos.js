// Datos compartidos por el Dashboard y la página de Cuentas.
// localStorage mantiene las cuentas al cambiar de página o recargar.
window.BBVA = (() => {
  const claveCuentas = "bbva.cuentas.v1";
  const claveSeleccionada = "bbva.cuentaSeleccionada.v1";

  const cuentasDeEjemplo = [
    {
      id: "cuenta-demo-1",
      numero: "001234567890",
      tipo: "Ahorros",
      estado: "Activa",
      saldo: 875000,
      movimientos: [
        { descripcion: "Compra en supermercado", fecha: "2026-12-08", monto: -45000 },
        { descripcion: "Ingreso recibido", fecha: "2026-12-07", monto: 250000 },
        { descripcion: "Transporte", fecha: "2026-12-06", monto: -12000 },
        { descripcion: "Cafetería", fecha: "2026-12-05", monto: -18000 },
        { descripcion: "Pago recibido", fecha: "2026-12-04", monto: 80000 }
      ]
    },
    {
      id: "cuenta-demo-2",
      numero: "009876543210",
      tipo: "Corriente",
      estado: "Activa",
      saldo: 375000,
      movimientos: [
        { descripcion: "Pago de servicios", fecha: "2026-12-09", monto: -65000 },
        { descripcion: "Transferencia recibida", fecha: "2026-12-07", monto: 120000 },
        { descripcion: "Compra en librería", fecha: "2026-12-03", monto: -28000 }
      ]
    }
  ];

  function leerCuentas() {
    try {
      const guardadas = JSON.parse(localStorage.getItem(claveCuentas));
      if (Array.isArray(guardadas) && guardadas.length > 0) {
        let actualizadas = false;
        const cuentasConTipo = guardadas.map((cuenta) => {
          if (cuenta.tipo) return cuenta;
          actualizadas = true;
          const tipo = cuenta.id === "cuenta-demo-2" ? "Corriente" : "Ahorros";
          return { ...cuenta, tipo };
        });
        if (actualizadas) guardarCuentas(cuentasConTipo);
        return cuentasConTipo;
      }
    } catch (error) {
      // Si los datos guardados no se pueden leer, se recuperan los ejemplos.
    }

    localStorage.setItem(claveCuentas, JSON.stringify(cuentasDeEjemplo));
    return [...cuentasDeEjemplo];
  }

  function guardarCuentas(cuentas) {
    localStorage.setItem(claveCuentas, JSON.stringify(cuentas));
  }

  function cuentaSeleccionadaId(cuentas = leerCuentas()) {
    const idGuardado = localStorage.getItem(claveSeleccionada);
    return cuentas.some((cuenta) => cuenta.id === idGuardado)
      ? idGuardado
      : cuentas[0]?.id;
  }

  function seleccionarCuenta(id) {
    localStorage.setItem(claveSeleccionada, id);
  }

  function generarNumero(cuentas) {
    let numero;
    do {
      numero = String(Math.floor(Math.random() * 1_000_000_000_000)).padStart(12, "0");
    } while (cuentas.some((cuenta) => cuenta.numero === numero));
    return numero;
  }

  function convertirMonto(monto) {
    const valor = String(monto).trim().replace(/\s/g, "");
    if (/^\d+$/.test(valor)) return Number(valor);
    if (/^\d{1,3}(?:[.,]\d{3})+$/.test(valor)) {
      return Number(valor.replace(/[.,]/g, ""));
    }
    return NaN;
  }

  function abrirCuenta(tipo = "Ahorros") {
    const cuentas = leerCuentas();
    const nueva = {
      id: `cuenta-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      numero: generarNumero(cuentas),
      tipo: tipo === "Corriente" ? "Corriente" : "Ahorros",
      estado: "Activa",
      saldo: 0,
      movimientos: []
    };
    cuentas.push(nueva);
    guardarCuentas(cuentas);
    seleccionarCuenta(nueva.id);
    return nueva;
  }

  function cambiarEstado(id) {
    const cuentas = leerCuentas().map((cuenta) => {
      if (cuenta.id !== id) return cuenta;
      return { ...cuenta, estado: cuenta.estado === "Activa" ? "Bloqueada" : "Activa" };
    });
    guardarCuentas(cuentas);
  }

  function transferir(origenId, destinoId, monto) {
    const cantidad = convertirMonto(monto);
    if (!Number.isSafeInteger(cantidad) || cantidad <= 0) {
      return { ok: false, mensaje: "Escribe un monto en pesos, por ejemplo 50000 o 50.000." };
    }
    if (origenId === destinoId) {
      return { ok: false, mensaje: "Elige dos cuentas diferentes." };
    }

    const cuentas = leerCuentas();
    const origen = cuentas.find((cuenta) => cuenta.id === origenId);
    const destino = cuentas.find((cuenta) => cuenta.id === destinoId);
    if (!origen || !destino) {
      return { ok: false, mensaje: "No se encontró una de las cuentas." };
    }
    if (origen.estado !== "Activa" || destino.estado !== "Activa") {
      return { ok: false, mensaje: "Las dos cuentas deben estar activas para transferir." };
    }
    if (cantidad > origen.saldo) {
      return { ok: false, mensaje: "El saldo de la cuenta de origen no es suficiente." };
    }

    const ahora = new Date();
    const fecha = [ahora.getFullYear(), String(ahora.getMonth() + 1).padStart(2, "0"), String(ahora.getDate()).padStart(2, "0")].join("-");
    origen.saldo -= cantidad;
    destino.saldo += cantidad;
    origen.movimientos = [
      { descripcion: `Transferencia a cuenta terminada en ${destino.numero.slice(-4)}`, fecha, monto: -cantidad },
      ...(origen.movimientos || [])
    ];
    destino.movimientos = [
      { descripcion: `Transferencia recibida de cuenta terminada en ${origen.numero.slice(-4)}`, fecha, monto: cantidad },
      ...(destino.movimientos || [])
    ];

    guardarCuentas(cuentas);
    seleccionarCuenta(origen.id);
    return { ok: true, mensaje: "Transferencia simulada entre tus cuentas." };
  }

  function transferirExterna(origenId, banco, destinatario, numeroDestino, tipoDestino, monto) {
    const cantidad = convertirMonto(monto);
    const numero = String(numeroDestino).trim();
    const nombre = String(destinatario).trim();
    if (!Number.isSafeInteger(cantidad) || cantidad <= 0) {
      return { ok: false, mensaje: "Escribe un monto en pesos, por ejemplo 50000 o 50.000." };
    }
    if (!nombre) {
      return { ok: false, mensaje: "Escribe el nombre del destinatario." };
    }
    if (!/^[0-9]{8,20}$/.test(numero)) {
      return { ok: false, mensaje: "El número de cuenta debe tener entre 8 y 20 dígitos." };
    }
    if (!["Ahorros", "Corriente"].includes(tipoDestino)) {
      return { ok: false, mensaje: "Selecciona si la cuenta destino es de ahorros o corriente." };
    }

    const cuentas = leerCuentas();
    const origen = cuentas.find((cuenta) => cuenta.id === origenId);
    if (!origen) return { ok: false, mensaje: "No se encontró la cuenta de origen." };
    if (origen.estado !== "Activa") {
      return { ok: false, mensaje: "La cuenta de origen debe estar activa." };
    }
    if (cantidad > origen.saldo) {
      return { ok: false, mensaje: "El saldo de la cuenta de origen no es suficiente." };
    }

    const ahora = new Date();
    const fecha = [ahora.getFullYear(), String(ahora.getMonth() + 1).padStart(2, "0"), String(ahora.getDate()).padStart(2, "0")].join("-");
    origen.saldo -= cantidad;
    origen.movimientos = [
      {
        descripcion: `Transferencia simulada a ${nombre} · ${banco} · ${tipoDestino} · cuenta terminada en ${numero.slice(-4)}`,
        fecha,
        monto: -cantidad
      },
      ...(origen.movimientos || [])
    ];

    guardarCuentas(cuentas);
    seleccionarCuenta(origen.id);
    return { ok: true, mensaje: "Transferencia externa simulada. No se envió dinero real." };
  }

  leerCuentas();

  return {
    claveCuentas,
    claveSeleccionada,
    leerCuentas,
    guardarCuentas,
    cuentaSeleccionadaId,
    seleccionarCuenta,
    abrirCuenta,
    cambiarEstado,
    transferir,
    transferirExterna
  };
})();
