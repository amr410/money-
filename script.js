// ==================================================
// Money@ - Shared JavaScript
// ==================================================

// =====================
// 1. GENERAL HELPERS
// =====================

function getStorage(key, fallback = null) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function saveStorage(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function formatMoney(amount) {
  return (
    "$" +
    (Number(amount) || 0).toLocaleString("en-US", {
      maximumFractionDigits: 2,
    })
  );
}

function roundMoney(amount) {
  return Math.round(amount * 100) / 100;
}

function getToday() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().split("T")[0];
}

function formatDate(date) {
  if (!date) return "";

  return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Get current month in YYYY-MM format
function getCurrentMonth() {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}

// =====================
// 2. USER & AUTHENTICATION
// =====================

const currentUser = getStorage("currentUser");

function getUserId() {
  return currentUser?.id;
}

function getUserName() {
  return currentUser?.name || "Guest";
}

function getUserStorageKey(key) {
  return `${key}_${getUserId()}`;
}

// Protect pages that require login
const protectedPage =
  document.querySelector("#tx") ||
  document.querySelector("#budgetList") ||
  document.querySelector("#totalIncome");

if (protectedPage && !currentUser) {
  window.location.href = "auth/login.html";
}

// Logout
document.querySelectorAll("#logoutLink").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();

    localStorage.removeItem("currentUser");
    window.location.href = "auth/login.html";
  });
});

// Display user information
function showUser() {
  const name = getUserName();

  const nameElement = document.querySelector("#userName");
  const initialElement = document.querySelector("#userInitial");

  if (nameElement) nameElement.textContent = name;

  if (initialElement) {
    initialElement.textContent = name.charAt(0).toUpperCase();
  }
}

// =====================
// 3. TRANSACTIONS DATA
// =====================

const TRANSACTIONS_KEY = "money_transactions";

function loadTransactions() {
  return getStorage(getUserStorageKey(TRANSACTIONS_KEY), []);
}

let transactions = currentUser ? loadTransactions() : [];

function saveTransactions() {
  saveStorage(getUserStorageKey(TRANSACTIONS_KEY), transactions);
}

// =====================
// 4. TRANSACTIONS PAGE
// =====================

function initTransactionsPage() {
  const page = document.querySelector("#tx");

  if (!page || !currentUser) return;

  // HTML elements
  const dialog = document.querySelector("#form");
  const deleteDialog = document.querySelector("#ask");
  const form = dialog.querySelector("form");

  const formTitle = document.querySelector("#formTitle");
  const rows = document.querySelector("#rows");
  const searchInput = document.querySelector("#q");
  const deleteButton = document.querySelector("#yes");
  const sortButton = document.querySelector("#sort");

  const dateInput = form.elements.date;
  const descriptionInput = form.elements.desc;
  const categoryInput = form.elements.cat;
  const typeInput = form.elements.type;
  const amountInput = form.elements.amount;

  // Page state
  let editingId = null;
  let pendingDeleteId = null;
  let activeFilter = "all";
  let sortAscending = true;

  // Open Add Transaction dialog
  page.querySelector(".title button.add").addEventListener("click", () => {
    editingId = null;

    form.reset();

    formTitle.textContent = "Add Transaction";
    dateInput.value = getToday();
    typeInput.value = "Expense";

    dialog.showModal();
  });

  // Close dialogs
  document.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", () => {
      dialog.close();
      deleteDialog.close();
    });
  });

  // Delete a category and all its transactions
  function deleteCategory(category) {
    const confirmed = confirm(`Delete "${category}" and all its transactions?`);

    if (!confirmed) return;

    transactions = transactions.filter(
      (transaction) =>
        transaction.category.toLowerCase() !== category.toLowerCase(),
    );

    saveTransactions();
    renderTransactions();
  }

  // Create a transaction row
  function createTransactionRow(transaction) {
    const row = document.createElement("tr");

    row.className = "border-b border-[#e8ecee] hover:bg-gray-50";

    const date = document.createElement("td");
    const description = document.createElement("td");
    const category = document.createElement("td");
    const type = document.createElement("td");
    const amount = document.createElement("td");
    const actions = document.createElement("td");

    date.className = "p-3 text-[#6b7680]";
    description.className = "p-3 font-semibold";
    category.className = "p-3";
    type.className = "p-3";
    amount.className = "p-3 font-semibold";
    actions.className = "p-3";

    date.textContent = formatDate(transaction.date);
    description.textContent = transaction.description;
    type.textContent = transaction.type;

    const isIncome = transaction.type === "Income";

    amount.textContent =
      (isIncome ? "+" : "-") + formatMoney(transaction.amount);

    amount.classList.add(isIncome ? "text-[#12995f]" : "text-red-500");

    // Category name and delete button
    const categoryName = document.createElement("span");
    categoryName.textContent = transaction.category;

    const deleteCategoryButton = document.createElement("button");

    deleteCategoryButton.type = "button";
    deleteCategoryButton.textContent = " ×";
    deleteCategoryButton.title = "Delete this category and its transactions";

    deleteCategoryButton.className =
      "ml-2 text-red-500 font-bold hover:text-red-700";

    deleteCategoryButton.addEventListener("click", () => {
      deleteCategory(transaction.category);
    });

    category.append(categoryName, deleteCategoryButton);

    // Edit button
    const editButton = document.createElement("button");

    editButton.type = "button";
    editButton.textContent = "Edit";

    editButton.className =
      "mr-3 text-[#12995f] font-semibold hover:underline btn";

    editButton.addEventListener("click", () => {
      editingId = transaction.id;

      formTitle.textContent = "Edit Transaction";

      dateInput.value = transaction.date;
      descriptionInput.value = transaction.description;
      categoryInput.value = transaction.category;
      typeInput.value = transaction.type;
      amountInput.value = transaction.amount;

      dialog.showModal();
    });

    // Delete transaction button
    const deleteTransactionButton = document.createElement("button");

    deleteTransactionButton.type = "button";
    deleteTransactionButton.textContent = "Delete";

    deleteTransactionButton.className =
      "text-red-500 font-semibold hover:underline btn";

    deleteTransactionButton.addEventListener("click", () => {
      pendingDeleteId = transaction.id;
      deleteDialog.showModal();
    });

    actions.append(editButton, deleteTransactionButton);

    row.append(date, description, category, type, amount, actions);

    return row;
  }

  // Display transactions
  function renderTransactions() {
    const searchText = searchInput?.value.trim().toLowerCase() || "";

    let filteredTransactions = transactions.filter((transaction) => {
      const matchesFilter =
        activeFilter === "all" || transaction.type === activeFilter;

      const description = (transaction.description || "").toLowerCase();

      const category = (transaction.category || "").toLowerCase();

      const type = (transaction.type || "").toLowerCase();

      const matchesSearch =
        description.includes(searchText) ||
        category.includes(searchText) ||
        type.includes(searchText);

      return matchesFilter && matchesSearch;
    });

    filteredTransactions.sort((a, b) => {
      const result = a.description.localeCompare(b.description);
      return sortAscending ? result : -result;
    });

    rows.innerHTML = "";

    if (filteredTransactions.length === 0) {
      rows.innerHTML = `
        <tr>
          <td colspan="6" class="p-8 text-center text-gray-400">
            No transactions found.
          </td>
        </tr>
      `;
      return;
    }

    filteredTransactions.forEach((transaction) => {
      rows.appendChild(createTransactionRow(transaction));
    });
  }

  // Add or Edit transaction
  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const description = descriptionInput.value.trim();
    const category = categoryInput.value.trim();
    const amount = Number(amountInput.value);

    if (
      !description ||
      !category ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !dateInput.value
    ) {
      return;
    }

    const transaction = {
      id: editingId ?? Date.now(),
      userId: getUserId(),
      date: dateInput.value,
      description,
      category,
      type: typeInput.value,
      amount,
    };

    if (editingId === null) {
      transactions.push(transaction);
    } else {
      transactions = transactions.map((item) =>
        item.id === editingId ? transaction : item,
      );
    }

    saveTransactions();
    renderTransactions();

    dialog.close();
    form.reset();
    editingId = null;
  });

  // Confirm transaction deletion
  deleteButton.addEventListener("click", () => {
    if (pendingDeleteId === null) return;

    transactions = transactions.filter(
      (transaction) => transaction.id !== pendingDeleteId,
    );

    saveTransactions();
    renderTransactions();

    pendingDeleteId = null;
    deleteDialog.close();
  });

  // Search
  searchInput?.addEventListener("input", renderTransactions);

  // Filter buttons
  const filterButtons = page.querySelectorAll("[data-filter]");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter;

      filterButtons.forEach((item) => {
        item.classList.remove("on", "bg-[#0b6b45]", "text-white");
        item.classList.add("bg-white");
      });

      button.classList.add("on", "bg-[#0b6b45]", "text-white");
      button.classList.remove("bg-white");

      renderTransactions();
    });
  });

  // Sort transactions
  sortButton.addEventListener("click", () => {
    sortAscending = !sortAscending;
    renderTransactions();
  });

  renderTransactions();
}

// =====================
// 5. BUDGET DATA
// =====================

const BUDGETS_KEY = "money_budgets_v1";

const DEFAULT_BUDGETS = [
  { id: 1, category: "Food", spent: 0, limit: 350, color: "#047857" },
  { id: 2, category: "Shopping", spent: 0, limit: 300, color: "#f59e0b" },
  { id: 3, category: "Transport", spent: 0, limit: 200, color: "#60a5fa" },
];

function loadBudgets() {
  const saved = getStorage(getUserStorageKey(BUDGETS_KEY));

  if (Array.isArray(saved)) return saved;

  return DEFAULT_BUDGETS.map((budget) => ({ ...budget }));
}

let budgets = currentUser ? loadBudgets() : [];

function saveBudgets() {
  saveStorage(getUserStorageKey(BUDGETS_KEY), budgets);
}

// =====================
// 6. AUTOMATIC BUDGET CALCULATIONS
// =====================

// Get expenses for one category in the current month
function getBudgetSpent(category) {
  const currentMonth = getCurrentMonth();

  const total = transactions
    .filter((transaction) => {
      const sameCategory =
        (transaction.category || "").trim().toLowerCase() ===
        category.trim().toLowerCase();

      const isExpense = transaction.type === "Expense";

      const isCurrentMonth = transaction.date?.slice(0, 7) === currentMonth;

      return sameCategory && isExpense && isCurrentMonth;
    })
    .reduce((sum, transaction) => {
      return sum + Number(transaction.amount || 0);
    }, 0);

  return roundMoney(total);
}

// Calculate total spent across existing budgets
function getTotalBudgetSpent() {
  return roundMoney(
    budgets.reduce((sum, budget) => {
      return sum + getBudgetSpent(budget.category);
    }, 0),
  );
}

// Calculate total budget limits
function getTotalBudgetLimit() {
  return roundMoney(
    budgets.reduce((sum, budget) => {
      return sum + Number(budget.limit || 0);
    }, 0),
  );
}

// =====================
// 7. BUDGET PAGE
// =====================

function initBudgetPage() {
  const budgetList = document.querySelector("#budgetList");

  if (!budgetList || !currentUser) return;

  // HTML elements
  const rowTemplate = document.querySelector("#budgetRowTemplate");
  const emptyMessage = document.querySelector("#emptyMessage");
  const searchInput = document.querySelector("#searchInput");

  const ringProgress = document.querySelector("#ringProgress");
  const totalPercent = document.querySelector("#totalPercent");
  const totalAmounts = document.querySelector("#totalAmounts");
  const totalLeft = document.querySelector("#totalLeft");

  const modal = document.querySelector("#budgetModal");
  const form = document.querySelector("#budgetForm");

  const modalTitle = document.querySelector("#modalTitle");
  const categoryInput = document.querySelector("#categoryInput");
  const spentInput = document.querySelector("#spentInput");
  const limitInput = document.querySelector("#limitInput");
  const colorInput = document.querySelector("#colorInput");
  const formError = document.querySelector("#formError");

  let editingId = null;

  // Spent is now calculated automatically
  spentInput.readOnly = true;
  spentInput.classList.add("bg-slate-100", "cursor-not-allowed");

  // Calculate percentage
  function getPercent(spent, limit) {
    if (!limit) return 0;
    return Math.round((spent / limit) * 100);
  }

  // Update budget summary
  function renderSummary() {
    const spent = getTotalBudgetSpent();
    const limit = getTotalBudgetLimit();

    const left = roundMoney(limit - spent);
    const percent = getPercent(spent, limit);
    const isOver = left < 0;

    ringProgress.setAttribute(
      "stroke-dasharray",
      `${Math.min(percent, 100)} 100`,
    );

    ringProgress.setAttribute("stroke", isOver ? "#dc2626" : "#047857");

    totalPercent.textContent = `${percent}%`;

    totalAmounts.textContent = `${formatMoney(spent)} / ${formatMoney(limit)}`;

    totalLeft.textContent = isOver
      ? `${formatMoney(-left)} over budget this month`
      : `${formatMoney(left)} left this month`;

    totalLeft.classList.toggle("text-red-600", isOver);
  }

  // Create a budget row
  function createBudgetRow(budget) {
    const row = rowTemplate.content.cloneNode(true);

    // Get automatic spent amount
    const spent = getBudgetSpent(budget.category);

    const percent = getPercent(spent, budget.limit);

    row.querySelector(".row-category").textContent = budget.category;

    row.querySelector(".row-percent").textContent = `${percent}%`;

    row.querySelector(".row-amounts").textContent =
      `${formatMoney(spent)} / ${formatMoney(budget.limit)}`;

    const bar = row.querySelector(".row-bar");

    bar.style.width = `${Math.min(percent, 100)}%`;
    bar.style.backgroundColor = budget.color;

    if (spent > budget.limit) {
      row
        .querySelector(".row-percent")
        .classList.add("text-red-600", "font-bold");
    }

    row.querySelector(".edit-btn").addEventListener("click", () => {
      openBudgetModal(budget);
    });

    row.querySelector(".delete-btn").addEventListener("click", () => {
      deleteBudget(budget);
    });

    return row;
  }

  // Display budget list
  function renderBudgetList() {
    const searchText = searchInput?.value.trim().toLowerCase() || "";

    const filteredBudgets = budgets.filter((budget) =>
      budget.category.toLowerCase().includes(searchText),
    );

    budgetList.innerHTML = "";

    filteredBudgets.forEach((budget) => {
      budgetList.appendChild(createBudgetRow(budget));
    });

    emptyMessage.classList.toggle("hidden", filteredBudgets.length > 0);

    emptyMessage.textContent =
      budgets.length === 0
        ? "No budgets yet. Click + New Budget to add one."
        : "No categories match your search.";
  }

  // Refresh the page
  function renderBudgets() {
    renderSummary();
    renderBudgetList();
  }

  // Open Add / Edit modal
  function openBudgetModal(budget = null) {
    form.reset();
    formError.textContent = "";

    if (budget) {
      editingId = budget.id;

      modalTitle.textContent = "Edit Budget";

      categoryInput.value = budget.category;

      // Show automatic spent value
      spentInput.value = getBudgetSpent(budget.category);

      limitInput.value = budget.limit;
      colorInput.value = budget.color;
    } else {
      editingId = null;

      modalTitle.textContent = "New Budget";

      // New budget starts with automatic spent = 0
      spentInput.value = 0;
    }

    modal.showModal();
  }

  // Delete budget
  function deleteBudget(budget) {
    const confirmed = confirm(`Delete the "${budget.category}" budget?`);

    if (!confirmed) return;

    budgets = budgets.filter((item) => item.id !== budget.id);

    saveBudgets();
    renderBudgets();
  }

  // New Budget button
  document.querySelector("#newBudgetBtn").addEventListener("click", () => {
    openBudgetModal();
  });

  // Cancel button
  document.querySelector("#cancelBtn").addEventListener("click", () => {
    modal.close();
  });

  // Save Budget
  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const category = categoryInput.value.trim();
    const limit = Number(limitInput.value);
    const color = colorInput.value;

    formError.textContent = "";

    if (!category) {
      formError.textContent = "Category name is required.";
      return;
    }

    if (!Number.isFinite(limit) || limit <= 0) {
      formError.textContent = "Please enter a valid budget limit.";
      return;
    }

    // Prevent duplicate categories
    const duplicate = budgets.some(
      (budget) =>
        budget.id !== editingId &&
        budget.category.toLowerCase() === category.toLowerCase(),
    );

    if (duplicate) {
      formError.textContent = "This category already has a budget.";
      return;
    }

    // Spent is calculated from transactions, not entered manually
    const budgetData = {
      category,
      spent: getBudgetSpent(category),
      limit,
      color,
    };

    if (editingId === null) {
      budgets.push({
        id: Date.now(),
        userId: getUserId(),
        ...budgetData,
      });
    } else {
      budgets = budgets.map((budget) =>
        budget.id === editingId ? { ...budget, ...budgetData } : budget,
      );
    }

    saveBudgets();
    renderBudgets();

    modal.close();
  });

  // Search budgets
  searchInput?.addEventListener("input", renderBudgetList);

  renderBudgets();
}

// =====================
// 8. DASHBOARD PAGE
// =====================

function initDashboardPage() {
  const incomeElement = document.querySelector("#totalIncome");

  if (!incomeElement || !currentUser) return;

  const expenseElement = document.querySelector("#totalExpenses");
  const balanceElement = document.querySelector("#currentBalance");

  const budgetPercentElement = document.querySelector(
    "#dashboardBudgetPercent",
  );

  const budgetProgressElement = document.querySelector(
    "#dashboardBudgetProgress",
  );

  const budgetLeftElement = document.querySelector("#dashboardBudgetLeft");

  const recentElement = document.querySelector("#recentTransactions");

  const chart = document.querySelector("#topCategoriesChart");
  const legend = document.querySelector("#topCategoriesLegend");

  // Get current month's transactions
  const currentMonth = getCurrentMonth();

  const monthlyTransactions = transactions.filter((transaction) => {
    return transaction.date?.slice(0, 7) === currentMonth;
  });

  // Calculate income and expenses
  const income = roundMoney(
    monthlyTransactions
      .filter((item) => item.type === "Income")
      .reduce((sum, item) => sum + Number(item.amount), 0),
  );

  const expenses = roundMoney(
    monthlyTransactions
      .filter((item) => item.type === "Expense")
      .reduce((sum, item) => sum + Number(item.amount), 0),
  );

  const balance = roundMoney(income - expenses);

  incomeElement.textContent = formatMoney(income);
  expenseElement.textContent = formatMoney(expenses);
  balanceElement.textContent = formatMoney(balance);

  // Budget summary - automatic calculation
  const totalLimit = getTotalBudgetLimit();
  const totalSpent = getTotalBudgetSpent();

  const budgetLeft = roundMoney(totalLimit - totalSpent);

  const budgetPercent =
    totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;

  if (budgetPercentElement) {
    budgetPercentElement.textContent = `${budgetPercent}%`;
  }

  if (budgetProgressElement) {
    budgetProgressElement.style.width = `${Math.min(budgetPercent, 100)}%`;
  }

  if (budgetLeftElement) {
    budgetLeftElement.textContent =
      budgetLeft < 0
        ? `${formatMoney(-budgetLeft)} over budget`
        : `${formatMoney(budgetLeft)} left`;
  }

  // Expenses by category
  const categoryTotals = {};

  monthlyTransactions
    .filter((item) => item.type === "Expense")
    .forEach((item) => {
      const category = item.category;

      categoryTotals[category] =
        (categoryTotals[category] || 0) + Number(item.amount);
    });

  const categoryEntries = Object.entries(categoryTotals).sort(
    (a, b) => b[1] - a[1],
  );

  const colors = [
    "#f4a261",
    "#e76f51",
    "#4a90e2",
    "#91c9ad",
    "#8b5cf6",
    "#e9c46a",
  ];

  const categoryTotal = categoryEntries.reduce((sum, item) => sum + item[1], 0);

  // Draw category chart
  if (chart && legend) {
    if (categoryTotal === 0) {
      chart.style.background = "#e5e7eb";

      legend.innerHTML =
        '<p class="text-sm text-slate-400">No expenses this month yet.</p>';
    } else {
      let currentPercentage = 0;

      const gradient = categoryEntries.map(([category, amount], index) => {
        const percentage = (amount / categoryTotal) * 100;

        const start = currentPercentage;
        currentPercentage += percentage;

        return `${colors[index % colors.length]} ${start}% ${currentPercentage}%`;
      });

      chart.style.background = `conic-gradient(${gradient.join(", ")})`;

      legend.innerHTML = "";

      categoryEntries.forEach(([category, amount], index) => {
        const percentage = Math.round((amount / categoryTotal) * 100);

        const item = document.createElement("div");
        item.className = "flex items-center gap-2 text-xs";

        const dot = document.createElement("span");

        dot.className = "w-2.5 h-2.5 rounded-full shrink-0";
        dot.style.backgroundColor = colors[index % colors.length];

        const name = document.createElement("span");
        name.textContent = category;

        const value = document.createElement("strong");

        value.className = "ml-auto";
        value.textContent = `${percentage}%`;

        item.append(dot, name, value);
        legend.appendChild(item);
      });
    }
  }

  // Recent transactions
  if (recentElement) {
    recentElement.innerHTML = "";

    const recentTransactions = [...transactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5);

    if (recentTransactions.length === 0) {
      recentElement.innerHTML = `
        <tr>
          <td colspan="4" class="py-6 text-center text-slate-400">
            No transactions yet.
          </td>
        </tr>
      `;
    } else {
      recentTransactions.forEach((transaction) => {
        const row = document.createElement("tr");

        const description = document.createElement("td");
        const category = document.createElement("td");
        const date = document.createElement("td");
        const amount = document.createElement("td");

        description.className = "font-semibold";
        description.textContent = transaction.description;

        category.textContent = transaction.category;
        date.textContent = formatDate(transaction.date);

        const isIncome = transaction.type === "Income";

        amount.textContent =
          (isIncome ? "+" : "-") + formatMoney(transaction.amount);

        amount.className = isIncome
          ? "text-emerald-600 font-bold"
          : "text-rose-500 font-bold";

        row.append(description, category, date, amount);

        recentElement.appendChild(row);
      });
    }
  }
}

// =====================
// 9. CURRENCY CONVERTER
// =====================

const EXCHANGE_API_KEY = "cc7f448a9ada9a99cccd1f60";

const EXCHANGE_CACHE_DURATION = 12 * 60 * 60 * 1000;

let exchangeRates = null;

// Fetch exchange rates for the selected base currency
async function getExchangeRates(baseCurrency, forceRefresh = false) {
  const cacheKey = `money_exchange_rates_${baseCurrency}`;
  const cachedData = getStorage(cacheKey);

  // Use cached rates if they are still valid
  if (
    !forceRefresh &&
    cachedData &&
    Date.now() - cachedData.savedAt < EXCHANGE_CACHE_DURATION
  ) {
    return cachedData.data;
  }

  try {
    const response = await fetch(
      `https://v6.exchangerate-api.com/v6/${EXCHANGE_API_KEY}/latest/${baseCurrency}`,
    );

    if (!response.ok) {
      throw new Error("Failed to fetch exchange rates.");
    }

    const data = await response.json();

    if (data.result !== "success") {
      throw new Error(data["error-type"] || "API request failed.");
    }

    // Save rates in localStorage to reduce API requests
    saveStorage(cacheKey, {
      data,
      savedAt: Date.now(),
    });

    return data;
  } catch (error) {
    console.error("Currency API Error:", error);

    // Use old cached rates if the API is temporarily unavailable
    if (cachedData?.data?.conversion_rates) {
      return cachedData.data;
    }

    throw error;
  }
}

// Initialize Currency Converter
function initCurrencyConverter() {
  const amountInput = document.querySelector("#currencyAmount");
  const fromCurrency = document.querySelector("#fromCurrency");
  const toCurrency = document.querySelector("#toCurrency");

  const resultElement = document.querySelector("#conversionResult");
  const rateInfo = document.querySelector("#exchangeRateInfo");
  const statusElement = document.querySelector("#currencyStatus");
  const refreshButton = document.querySelector("#refreshRates");

  // Stop if this is not the dashboard page
  if (
    !amountInput ||
    !fromCurrency ||
    !toCurrency ||
    !resultElement ||
    !rateInfo ||
    !statusElement ||
    !refreshButton
  ) {
    return;
  }

  let currentRates = null;

  // Format converted amount
  function formatConvertedMoney(amount, currency) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  }

  // Calculate conversion
  function convertCurrency() {
    if (!currentRates) return;

    const amount = Number(amountInput.value);

    const from = fromCurrency.value;
    const to = toCurrency.value;

    if (
      amountInput.value.trim() === "" ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      resultElement.textContent = "--";
      rateInfo.textContent = "Please enter a valid amount.";
      return;
    }

    const rate = currentRates.conversion_rates[to];

    if (rate === undefined) {
      resultElement.textContent = "--";
      rateInfo.textContent = "Currency is not supported.";
      return;
    }

    const convertedAmount = amount * rate;

    resultElement.textContent = formatConvertedMoney(convertedAmount, to);

    rateInfo.textContent = `1 ${from} = ${rate.toLocaleString("en-US")} ${to}`;

    statusElement.textContent = `Last updated: ${currentRates.time_last_update_utc}`;
  }

  // Load rates from API
  async function loadRates(forceRefresh = false) {
    const baseCurrency = fromCurrency.value;

    statusElement.textContent = "Loading exchange rates...";
    rateInfo.textContent = "Please wait...";
    resultElement.textContent = "--";

    refreshButton.disabled = true;

    try {
      currentRates = await getExchangeRates(baseCurrency, forceRefresh);

      convertCurrency();

      statusElement.textContent = `Last updated: ${currentRates.time_last_update_utc}`;

      if (
        Date.now() -
          (getStorage(`money_exchange_rates_${baseCurrency}`)?.savedAt || 0) >=
        EXCHANGE_CACHE_DURATION
      ) {
        statusElement.textContent += " (Using cached rates)";
      }
    } catch (error) {
      resultElement.textContent = "--";
      rateInfo.textContent = "Unable to load exchange rates.";
      statusElement.textContent = error.message;
    } finally {
      refreshButton.disabled = false;
    }
  }

  // Update conversion when amount changes
  amountInput.addEventListener("input", convertCurrency);

  // Load new rates when base currency changes
  fromCurrency.addEventListener("change", () => {
    loadRates();
  });

  // Recalculate when target currency changes
  toCurrency.addEventListener("change", convertCurrency);

  // Refresh rates manually
  refreshButton.addEventListener("click", () => {
    loadRates(true);
  });

  // Initial load
  loadRates();
}

function initActiveSidebar() {
  const currentPage = window.location.pathname.split("/").pop().toLowerCase();

  const navLinks = document.querySelectorAll("aside nav a");

  navLinks.forEach((link) => {
    const linkPage = link.getAttribute("href")?.split("/").pop().toLowerCase();

    if (linkPage === currentPage) {
      link.classList.add("bg-emerald-500/60");
      link.setAttribute("aria-current", "page");
    } else {
      link.classList.remove("bg-emerald-500/60");
      link.removeAttribute("aria-current");
    }
  });
}
// =====================
// 9. INITIALIZE PAGES
// =====================
showUser();
initActiveSidebar();
initTransactionsPage();
initBudgetPage();
initDashboardPage();
initCurrencyConverter();
