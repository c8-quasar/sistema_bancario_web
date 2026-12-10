import {
  getAccountsByUser,
  getAccountByNumber,
  updateAccount,
  createTransaction,
  getUsers
} from "./api.js";
import { checkAuth, logout } from "./auth.js";

// 1. Verificar sesión activa
const currentUser = checkAuth();

// Estado local del módulo
let userAccounts = [];
let allUsers = [];
let currentOperation = "deposit"; // 'deposit' | 'withdrawal' | 'transfer_own' | 'transfer_third'

// Referencias del DOM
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
const btnLogout = document.getElementById("btnLogout");

// Formateador de moneda local (COP)
const formatCurrency = (value) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(value);

const getAccountTypeName = (type) =>
  type === "savings" ? "Cuenta de Ahorros BBVA" : "Cuenta Corriente BBVA";

// Inicialización
document.addEventListener("DOMContentLoaded", async () => {
  if (btnLogout) {
    btnLogout.addEventListener("click", logout);
  }

  setupTabListeners();
  setupFormListeners();
  await loadInitialData();
});

async function loadInitialData() {
  try {
    const [accounts, users] = await Promise.all([
      getAccountsByUser(currentUser.id),
      getUsers()
    ]);
    userAccounts = accounts;
    allUsers = users;
    renderAccountSelects();
  } catch (error) {
    Swal.fire({
      icon: "error",
      title: "Error de conexión",
      text: "No se pudieron cargar tus cuentas BBVA. Verifica que JSON Server esté activo.",
      confirmButtonColor: "#004481"
    });
  }
}

function renderAccountSelects() {
  if (!userAccounts.length) {
    sourceAccountSelect.innerHTML = `<option value="">No tienes cuentas registradas</option>`;
    targetOwnSelect.innerHTML = `<option value="">No tienes cuentas disponibles</option>`;
    sourceBalanceHint.textContent = "Abre una cuenta en la sección Cuentas para comenzar.";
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
  const selectedId = Number(sourceAccountSelect.value);
  const account = userAccounts.find((a) => Number(a.id) === selectedId);
  if (!account) {
    sourceBalanceHint.textContent = "";
    return;
  }

  if (account.status === "blocked") {
    sourceBalanceHint.className = "text-xs text-bbva-danger font-semibold mt-1";
    sourceBalanceHint.textContent = "⚠️ Esta cuenta está bloqueada y no puede realizar operaciones.";
  } else {
    sourceBalanceHint.className = "text-xs text-bbva-cyan font-medium mt-1";
    sourceBalanceHint.textContent = `Saldo disponible: ${formatCurrency(account.balance)}`;
  }
}

function setupTabListeners() {
  opTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      // Actualizar estilos visuales de pestañas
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
  // Asegurar que se vea el formulario y no el comprobante anterior
  receiptSection.classList.add("hidden");
  operationCard.classList.remove("hidden");

  ownTargetGroup.classList.add("hidden");
  thirdTargetGroup.classList.add("hidden");
  amountInput.value = "";
  descriptionInput.value = "";
  targetThirdInput.value = "";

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
      ownTargetGroup.classList.remove("hidden");
      break;
    case "transfer_third":
      formTitle.textContent = "Transferencia a terceros BBVA";
      formSubtitle.textContent = "Envía dinero a otro cliente BBVA ingresando su número de cuenta.";
      sourceAccountLabel.textContent = "Cuenta de origen";
      thirdTargetGroup.classList.remove("hidden");
      break;
  }
}

function setupFormListeners() {
  sourceAccountSelect.addEventListener("change", updateSourceBalanceHint);

  btnNewOperation.addEventListener("click", () => {
    receiptSection.classList.add("hidden");
    operationCard.classList.remove("hidden");
    operationForm.reset();
    renderAccountSelects();
  });

  operationForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    await handleOperationSubmit();
  });
}

async function handleOperationSubmit() {
  const sourceId = Number(sourceAccountSelect.value);
  const sourceAccount = userAccounts.find((a) => Number(a.id) === sourceId);
  const rawAmount = amountInput.value.trim();
  const amount = Number(rawAmount);
  const customDesc = descriptionInput.value.trim();

  // 1. Validar existencia y estado de cuenta origen
  if (!sourceAccount) {
    return showValidationError("Debes seleccionar una cuenta válida.");
  }
  if (sourceAccount.status === "blocked") {
    return showValidationError("La cuenta seleccionada está bloqueada y no permite operaciones.");
  }

  // 2. Validar monto numérico > 0
  if (!rawAmount || Number.isNaN(amount) || amount <= 0) {
    return showValidationError("Ingresa un monto numérico válido mayor a $0.");
  }

  // 3. Validar saldo suficiente en retiros y transferencias
  if (currentOperation !== "deposit" && amount > sourceAccount.balance) {
    return showValidationError(
      `Saldo insuficiente. Tu saldo disponible es ${formatCurrency(sourceAccount.balance)}.`
    );
  }

  // 4. Validaciones específicas según tipo de operación
  let targetAccount = null;
  let targetOwnerName = currentUser.name;

  if (currentOperation === "transfer_own") {
    const targetId = Number(targetOwnSelect.value);
    if (!targetId) {
      return showValidationError("Selecciona la cuenta destino propia.");
    }
    if (targetId === sourceId) {
      return showValidationError("No puedes transferir dinero a la misma cuenta de origen.");
    }
    targetAccount = userAccounts.find((a) => Number(a.id) === targetId);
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

    try {
      btnSubmit.disabled = true;
      targetAccount = await getAccountByNumber(targetNumber);
    } catch (error) {
      btnSubmit.disabled = false;
      return showValidationError("No se encontró ninguna cuenta BBVA con ese número.");
    } finally {
      btnSubmit.disabled = false;
    }

    if (!targetAccount) {
      return showValidationError("La cuenta destino no existe en el sistema.");
    }
    if (targetAccount.status === "blocked") {
      return showValidationError("La cuenta destino se encuentra bloqueada y no admite abonos.");
    }

    const owner = allUsers.find((u) => Number(u.id) === Number(targetAccount.userId));
    targetOwnerName = owner ? owner.name : "Cliente BBVA";
  }

  // 5. Mostrar resumen de confirmación en SweetAlert2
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

  // 6. Ejecutar actualización de saldos y registro en transactions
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

    if (currentOperation === "deposit") {
      newSourceBalance = sourceAccount.balance + amount;
      await updateAccount(sourceAccount.id, { balance: newSourceBalance });

      await createTransaction({
        accountId: Number(sourceAccount.id),
        type: "deposit",
        amount,
        description: customDesc || "Depósito en canal digital BBVA",
        targetAccount: null,
        balanceAfter: newSourceBalance,
        date: nowISO
      });
    } else if (currentOperation === "withdrawal") {
      newSourceBalance = sourceAccount.balance - amount;
      await updateAccount(sourceAccount.id, { balance: newSourceBalance });

      await createTransaction({
        accountId: Number(sourceAccount.id),
        type: "withdrawal",
        amount,
        description: customDesc || "Retiro en canal digital BBVA",
        targetAccount: null,
        balanceAfter: newSourceBalance,
        date: nowISO
      });
    } else {
      // Transferencia (propia o a terceros): 2 PATCH + 2 POST
      newSourceBalance = sourceAccount.balance - amount;
      const newTargetBalance = targetAccount.balance + amount;

      await updateAccount(sourceAccount.id, { balance: newSourceBalance });
      await updateAccount(targetAccount.id, { balance: newTargetBalance });

      // Registro de egreso en cuenta origen
      await createTransaction({
        accountId: Number(sourceAccount.id),
        type: "transfer_out",
        amount,
        description: customDesc || `Transferencia a ${targetOwnerName}`,
        targetAccount: targetAccount.number,
        balanceAfter: newSourceBalance,
        date: nowISO
      });

      // Registro de ingreso en cuenta destino
      await createTransaction({
        accountId: Number(targetAccount.id),
        type: "transfer_in",
        amount,
        description: customDesc || `Transferencia recibida de ${currentUser.name}`,
        targetAccount: sourceAccount.number,
        balanceAfter: newTargetBalance,
        date: nowISO
      });
    }

    // Refrescar datos en memoria y selects sin recargar página
    await loadInitialData();

    // Mostrar comprobante digital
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
      text: "Ocurrió un problema comunicándose con el servidor. Intenta nuevamente.",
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
  if (targetInfo) {
    targetWrap.classList.remove("hidden");
    document.getElementById("recTarget").textContent = targetInfo;
  } else {
    targetWrap.classList.add("hidden");
  }

  document.getElementById("recAmount").textContent = formatCurrency(amount);
  document.getElementById("recNewBalance").textContent = formatCurrency(newBalance);
  document.getElementById("recDesc").textContent = description;

  operationCard.classList.add("hidden");
  receiptSection.classList.remove("hidden");
}

function showValidationError(message) {
  Swal.fire({
    icon: "warning",
    title: "Verifica los datos",
    text: message,
    confirmButtonColor: "#004481"
  });
}