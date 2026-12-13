import { API_URL, buscarUsuarios } from "./api.js";
import { protegerRuta, eliminarSesion } from "./sesion.js";

const currentUser = protegerRuta();

let userAccounts = [];
let allUsers = [];
let currentOperation = "deposit";
let usandoModoLocal = false;

const opTabs = document.querySelectorAll(".op-tab");
const operationCard = document.getElementById("operationCard");
const receiptSection = document.getElementById("receiptSection");
const operationForm = document.getElementById("operationForm");

const formTitle = document.getElementById("formTitle");
const formSubtitle = document.getElementById("formSubtitle");
const sourceAccountLabel = document.getElementById("sourceAccountLabel");
const sourceAccountSelect = document.getElementById("sourceAccount");
const sourceBalanceHint = document.getElementById("sourceBalanceHint");

const ownTargetGroup = document.getElementById("ownTargetGroup");
const targetOwnSelect = document.getElementById("targetOwnAccount");
const thirdTargetGroup = document.getElementById("thirdTargetGroup");
const targetThirdInput = document.getElementById("targetThirdNumber");

const amountInput = document.getElementById("amount");
const descriptionInput = document.getElementById("description");
const btnSubmit = document.getElementById("btnSubmitOperation");
const btnNewOperation = document.getElementById("btnNewOperation");
const btnLogout = document.getElementById("btnLogout") || document.getElementById("btnCerrarSesion");

const formatCurrency = (value) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(value);

const getAccountTypeName = (type) => {
  const t = String(type || "").toLowerCase();
  return t === "savings" || t === "ahorros"
    ? "Cuenta de Ahorros BBVA"
    : "Cuenta Corriente BBVA";
};

async function fetchAccountsByUser(userId) {
  const res = await fetch(`${API_URL}/accounts?userId=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error("Sin endpoint /accounts");
  return await res.json();
}

async function fetchAccountByNumber(accountNumber) {
  const res = await fetch(`${API_URL}/accounts?number=${encodeURIComponent(accountNumber)}`);
  if (!res.ok) throw new Error("Error consultando cuenta destino");
  const list = await res.json();
  return list[0] || null;
}

async function patchAccountBalance(id, balance) {
  const res = await fetch(`${API_URL}/accounts/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ balance })
  });
  if (!res.ok) throw new Error("No se pudo actualizar el saldo");
  return await res.json();
}

async function postTransaction(payload) {
  const res = await fetch(`${API_URL}/transactions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, userId: currentUser.id })
  });
  if (!res.ok) throw new Error("No se pudo registrar el movimiento");
  return await res.json();
}

function mapLocalAccounts() {
  if (!window.BBVA) return [];
  return window.BBVA.leerCuentas().map((c) => ({
    id: c.id,
    userId: currentUser.id,
    number: c.numero,
    type: c.tipo === "Corriente" ? "checking" : "savings",
    status: c.estado === "Activa" ? "active" : "blocked",
    balance: Number(c.saldo)
  }));
}

async function initOperations() {
  if (!currentUser) return;

  if (btnLogout && btnLogout.id === "btnLogout") {
    btnLogout.addEventListener("click", async () => {
      const conf = await Swal.fire({
        title: "¿Cerrar sesión?",
        text: "Tendrás que iniciar sesión de nuevo para entrar.",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Sí, salir",
        cancelButtonText: "Cancelar"
      });
      if (conf.isConfirmed) {
        eliminarSesion();
        window.location.replace("../index.html");
      }
    });
  }

  setupTabListeners();
  setupFormListeners();
  await loadInitialData();
}

async function loadInitialData() {
  try {
    const [accounts, users] = await Promise.all([
      fetchAccountsByUser(currentUser.id),
      buscarUsuarios("", "").catch(() => [])
    ]);

    if (Array.isArray(accounts) && accounts.length > 0) {
      userAccounts = accounts;
      usandoModoLocal = false;
    } else {
      userAccounts = mapLocalAccounts();
      usandoModoLocal = true;
    }
    allUsers = Array.isArray(users) ? users : [];
    renderAccountSelects();
  } catch {
    userAccounts = mapLocalAccounts();
    usandoModoLocal = true;
    renderAccountSelects();

    if (!userAccounts.length) {
      Swal.fire({
        icon: "error",
        title: "Error de conexión",
        text: "No se pudieron cargar tus cuentas BBVA. Verifica que JSON Server esté activo.",
        confirmButtonColor: "#004481"
      });
    }
  }
}

function renderAccountSelects() {
  if (!sourceAccountSelect || !targetOwnSelect) return;

  if (!userAccounts.length) {
    sourceAccountSelect.innerHTML = `<option value="">No tienes cuentas registradas</option>`;
    targetOwnSelect.innerHTML = `<option value="">No tienes cuentas disponibles</option>`;
    if (sourceBalanceHint) {
      sourceBalanceHint.textContent = "Abre una cuenta en la sección Cuentas para comenzar.";
    }
    return;
  }

  const optionsHtml = userAccounts
    .map((acc) => {
      const statusLabel = acc.status === "blocked" ? " [BLOQUEADA]" : "";
      return `<option value="${acc.id}">
        ${getAccountTypeName(acc.type)} • ${acc.number} (${formatCurrency(acc.balance)})${statusLabel}
      </option>`;
    })
    .join("");

  sourceAccountSelect.innerHTML = optionsHtml;
  targetOwnSelect.innerHTML = `<option value="">Selecciona la cuenta destino</option>` + optionsHtml;
  updateSourceBalanceHint();
}

function updateSourceBalanceHint() {
  if (!sourceAccountSelect || !sourceBalanceHint) return;
  const selectedId = String(sourceAccountSelect.value);
  const account = userAccounts.find((a) => String(a.id) === selectedId);
  if (!account) {
    sourceBalanceHint.textContent = "";
    return;
  }

  if (account.status === "blocked") {
    sourceBalanceHint.className = "text-xs text-red-600 font-semibold mt-1";
    sourceBalanceHint.textContent = "⚠️ Esta cuenta está bloqueada y no puede realizar operaciones.";
  } else {
    sourceBalanceHint.className = "text-xs text-[#1464A5] font-medium mt-1";
    sourceBalanceHint.textContent = `Saldo disponible: ${formatCurrency(account.balance)}`;
  }
}

function setupTabListeners() {
  opTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      opTabs.forEach((t) => {
        t.classList.remove("active", "bg-bbva-medium", "text-white", "shadow-sm");
        t.classList.add("bg-white", "text-bbva-core", "border", "border-slate-200");
      });
      tab.classList.add("active", "bg-bbva-medium", "text-white", "shadow-sm");
      tab.classList.remove("bg-white", "text-bbva-core", "border", "border-slate-200");

      currentOperation = tab.dataset.op;
      updateOperationUI();
    });
  });
}

function updateOperationUI() {
  receiptSection?.classList.add("hidden");
  operationCard?.classList.remove("hidden");

  ownTargetGroup?.classList.add("hidden");
  thirdTargetGroup?.classList.add("hidden");
  if (amountInput) amountInput.value = "";
  if (descriptionInput) descriptionInput.value = "";
  if (targetThirdInput) targetThirdInput.value = "";

  switch (currentOperation) {
    case "deposit":
      formTitle.textContent = "Depósito a cuenta propia";
      formSubtitle.textContent = "Ingresa dinero directamente a una de tus cuentas BBVA activas.";
      sourceAccountLabel.textContent = "Cuenta destino del depósito";
      break;
    case "withdrawal":
      formTitle.textContent = "Retiro de cuenta propia";
      formSubtitle.textContent = "Retira fondos disponibles de tu cuenta BBVA.";
      sourceAccountLabel.textContent = "Cuenta de origen del retiro";
      break;
    case "transfer_own":
      formTitle.textContent = "Transferencia entre cuentas propias";
      formSubtitle.textContent = "Mueve dinero al instante entre tus productos BBVA.";
      sourceAccountLabel.textContent = "Cuenta de origen";
      ownTargetGroup?.classList.remove("hidden");
      break;
    case "transfer_third":
      formTitle.textContent = "Transferencia a terceros BBVA";
      formSubtitle.textContent = "Envía dinero a otro cliente BBVA ingresando su número de cuenta.";
      sourceAccountLabel.textContent = "Cuenta de origen";
      thirdTargetGroup?.classList.remove("hidden");
      break;
  }
}

function setupFormListeners() {
  sourceAccountSelect?.addEventListener("change", updateSourceBalanceHint);

  btnNewOperation?.addEventListener("click", () => {
    receiptSection?.classList.add("hidden");
    operationCard?.classList.remove("hidden");
    operationForm?.reset();
    renderAccountSelects();
  });

  operationForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    await handleOperationSubmit();
  });
}

async function handleOperationSubmit() {
  const sourceId = String(sourceAccountSelect.value);
  const sourceAccount = userAccounts.find((a) => String(a.id) === sourceId);
  const rawAmount = amountInput.value.trim();
  const amount = Number(rawAmount);
  const customDesc = descriptionInput.value.trim();

  if (!sourceAccount) {
    return showValidationError("Debes seleccionar una cuenta válida.");
  }
  if (sourceAccount.status === "blocked") {
    return showValidationError("La cuenta seleccionada está bloqueada y no permite operaciones.");
  }
  if (!rawAmount || Number.isNaN(amount) || amount <= 0) {
    return showValidationError("Ingresa un monto numérico válido mayor a $0.");
  }
  if (currentOperation !== "deposit" && amount > sourceAccount.balance) {
    return showValidationError(
      `Saldo insuficiente. Tu saldo disponible es ${formatCurrency(sourceAccount.balance)}.`
    );
  }

  let targetAccount = null;
  let targetOwnerName = currentUser.nombre;

  if (currentOperation === "transfer_own") {
    const targetId = String(targetOwnSelect.value);
    if (!targetId) {
      return showValidationError("Selecciona la cuenta destino propia.");
    }
    if (targetId === sourceId) {
      return showValidationError("No puedes transferir dinero a la misma cuenta de origen.");
    }
    targetAccount = userAccounts.find((a) => String(a.id) === targetId);
    if (!targetAccount) {
      return showValidationError("La cuenta destino no es válida.");
    }
    if (targetAccount.status === "blocked") {
      return showValidationError("La cuenta destino está bloqueada y no puede recibir transferencias.");
    }
  }

  if (currentOperation === "transfer_third") {
    const targetNumber = targetThirdInput.value.trim();
    if (!targetNumber) {
      return showValidationError("Ingresa el número de cuenta destino.");
    }
    if (targetNumber === sourceAccount.number) {
      return showValidationError("No puedes transferir a tu misma cuenta de origen.");
    }

    if (!usandoModoLocal) {
      try {
        btnSubmit.disabled = true;
        targetAccount = await fetchAccountByNumber(targetNumber);
      } catch {
        targetAccount = null;
      } finally {
        btnSubmit.disabled = false;
      }
    } else {
      targetAccount = userAccounts.find((a) => a.number === targetNumber) || {
        id: "externa",
        number: targetNumber,
        status: "active",
        balance: 0,
        esExternaLocal: true
      };
    }

    if (!targetAccount) {
      return showValidationError("La cuenta destino no existe en el sistema.");
    }
    if (targetAccount.status === "blocked") {
      return showValidationError("La cuenta destino se encuentra bloqueada y no admite abonos.");
    }

    const owner = allUsers.find((u) => String(u.id) === String(targetAccount.userId));
    targetOwnerName = owner ? (owner.nombre || owner.name) : "Cliente BBVA";
  }

  const operationNames = {
    deposit: "Depósito a cuenta propia",
    withdrawal: "Retiro de cuenta propia",
    transfer_own: "Transferencia entre cuentas propias",
    transfer_third: "Transferencia a terceros BBVA"
  };

  let summaryHtml = `
    <div class="text-left text-sm space-y-2 bg-slate-50 p-4 rounded-lg border border-slate-200">
      <p><strong>Operación:</strong> ${operationNames[currentOperation]}</p>
      <p><strong>Cuenta ${currentOperation === "deposit" ? "destino" : "origen"}:</strong> ${sourceAccount.number}</p>
  `;

  if (targetAccount) {
    summaryHtml += `
      <p><strong>Cuenta destino:</strong> ${targetAccount.number}</p>
      <p><strong>Titular destino:</strong> ${targetOwnerName}</p>
    `;
  }

  summaryHtml += `
      <p><strong>Monto:</strong> <span class="text-base font-bold text-[#004481]">${formatCurrency(amount)}</span></p>
    </div>
  `;

  const confirmation = await Swal.fire({
    title: "Confirma tu operación",
    html: summaryHtml,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Confirmar y ejecutar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#004481",
    cancelButtonColor: "#64748B"
  });

  if (!confirmation.isConfirmed) return;

  await executeOperation({
    sourceAccount,
    targetAccount,
    targetOwnerName,
    amount,
    customDesc,
    operationLabel: operationNames[currentOperation]
  });
}

async function executeOperation({
  sourceAccount,
  targetAccount,
  targetOwnerName,
  amount,
  customDesc,
  operationLabel
}) {
  btnSubmit.disabled = true;
  btnSubmit.textContent = "Procesando...";

  try {
    const nowISO = new Date().toISOString();
    let newSourceBalance = sourceAccount.balance;

    if (usandoModoLocal && window.BBVA) {
      if (currentOperation === "deposit") {
        const res = window.BBVA.registrarMovimiento(
          sourceAccount.id,
          customDesc || "Depósito en canal digital BBVA",
          amount
        );
        if (!res.ok) throw new Error(res.mensaje);
        newSourceBalance = res.saldo;
      } else if (currentOperation === "withdrawal") {
        const res = window.BBVA.registrarMovimiento(
          sourceAccount.id,
          customDesc || "Retiro en canal digital BBVA",
          -amount
        );
        if (!res.ok) throw new Error(res.mensaje);
        newSourceBalance = res.saldo;
      } else if (currentOperation === "transfer_own") {
        const res = window.BBVA.transferir(sourceAccount.id, targetAccount.id, amount);
        if (!res.ok) throw new Error(res.mensaje);
        newSourceBalance = sourceAccount.balance - amount;
      } else {
        const res = window.BBVA.transferirExterna(
          sourceAccount.id,
          "BBVA Colombia",
          targetOwnerName,
          targetAccount.number,
          "Ahorros",
          amount
        );
        if (!res.ok) throw new Error(res.mensaje);
        newSourceBalance = sourceAccount.balance - amount;
      }
    } else {
      if (currentOperation === "deposit") {
        newSourceBalance = sourceAccount.balance + amount;
        await patchAccountBalance(sourceAccount.id, newSourceBalance);
        await postTransaction({
          accountId: sourceAccount.id,
          type: "deposito",
          amount,
          description: customDesc || "Depósito en canal digital BBVA",
          targetAccount: null,
          balanceAfter: newSourceBalance,
          date: nowISO
        });
      } else if (currentOperation === "withdrawal") {
        newSourceBalance = sourceAccount.balance - amount;
        await patchAccountBalance(sourceAccount.id, newSourceBalance);
        await postTransaction({
          accountId: sourceAccount.id,
          type: "retiro",
          amount,
          description: customDesc || "Retiro en canal digital BBVA",
          targetAccount: null,
          balanceAfter: newSourceBalance,
          date: nowISO
        });
      } else {
        newSourceBalance = sourceAccount.balance - amount;
        const newTargetBalance = targetAccount.balance + amount;

        await patchAccountBalance(sourceAccount.id, newSourceBalance);
        await patchAccountBalance(targetAccount.id, newTargetBalance);

        await postTransaction({
          accountId: sourceAccount.id,
          type: "transferencia_enviada",
          amount,
          description: customDesc || `Transferencia a ${targetOwnerName}`,
          targetAccount: targetAccount.number,
          balanceAfter: newSourceBalance,
          date: nowISO
        });

        await postTransaction({
          accountId: targetAccount.id,
          type: "transferencia_recibida",
          amount,
          description: customDesc || `Transferencia recibida de ${currentUser.nombre}`,
          targetAccount: sourceAccount.number,
          balanceAfter: newTargetBalance,
          date: nowISO
        });
      }
    }

    await loadInitialData();

    showDigitalReceipt({
      operationLabel,
      date: nowISO,
      sourceNumber: sourceAccount.number,
      targetInfo: targetAccount ? `${targetAccount.number} (${targetOwnerName})` : null,
      amount,
      newBalance: newSourceBalance,
      description: customDesc || operationLabel
    });
  } catch (error) {
    Swal.fire({
      icon: "error",
      title: "Error al procesar la operación",
      text: error.message || "Ocurrió un problema comunicándose con el servidor.",
      confirmButtonColor: "#DA3851"
    });
  } finally {
    btnSubmit.disabled = false;
    btnSubmit.textContent = "Continuar y verificar";
  }
}

function showDigitalReceipt({
  operationLabel,
  date,
  sourceNumber,
  targetInfo,
  amount,
  newBalance,
  description
}) {
  document.getElementById("recType").textContent = operationLabel;
  document.getElementById("recDate").textContent = new Date(date).toLocaleString("es-CO");
  document.getElementById("recSource").textContent = sourceNumber;

  const targetWrap = document.getElementById("recTargetWrap");
  if (targetWrap) {
    if (targetInfo) {
      targetWrap.classList.remove("hidden");
      document.getElementById("recTarget").textContent = targetInfo;
    } else {
      targetWrap.classList.add("hidden");
    }
  }

  document.getElementById("recAmount").textContent = formatCurrency(amount);
  document.getElementById("recNewBalance").textContent = formatCurrency(newBalance);
  document.getElementById("recDesc").textContent = description;

  operationCard?.classList.add("hidden");
  receiptSection?.classList.remove("hidden");
}

function showValidationError(message) {
  Swal.fire({
    icon: "warning",
    title: "Verifica los datos",
    text: message,
    confirmButtonColor: "#004481"
  });
}

initOperations();