// ===================================================
// money@ - Budgets page
// Flow: load from localStorage -> change the array ->
//       save it -> render() the page again
// ===================================================

// Our own key, so we never touch "users" (used by register.js / login.js)
const STORAGE_KEY = "money_budgets_v1";

// Shown the first time the page is opened
const DEFAULT_BUDGETS = [
  { id: 1, category: "Food", spent: 300, limit: 350, color: "#047857" },
  { id: 2, category: "Shopping", spent: 180, limit: 300, color: "#f59e0b" },
  { id: 3, category: "Transport", spent: 80, limit: 200, color: "#60a5fa" },
];

// Selecting Elements
const budgetList = document.querySelector("#budgetList");
const rowTemplate = document.querySelector("#budgetRowTemplate");
const emptyMessage = document.querySelector("#emptyMessage");
const searchInput = document.querySelector("#searchInput");

const ringProgress = document.querySelector("#ringProgress");
const totalPercent = document.querySelector("#totalPercent");
const totalAmounts = document.querySelector("#totalAmounts");
const totalLeft = document.querySelector("#totalLeft");

const budgetModal = document.querySelector("#budgetModal");
const budgetForm = document.querySelector("#budgetForm");
const modalTitle = document.querySelector("#modalTitle");
const categoryInput = document.querySelector("#categoryInput");
const spentInput = document.querySelector("#spentInput");
const limitInput = document.querySelector("#limitInput");
const colorInput = document.querySelector("#colorInput");
const formError = document.querySelector("#formError");

// The id of the budget being edited. null means we are adding a new one.
let editingId = null;

// ---------- Storage ----------

// Read JSON from localStorage. Returns null if it is missing or broken.
const readStorage = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};

const loadBudgets = () => {
  const saved = readStorage(STORAGE_KEY);

  // An empty array is valid: it means the user deleted everything
  if (Array.isArray(saved)) return saved;

  // [...array] makes a copy, so DEFAULT_BUDGETS itself never changes
  return [...DEFAULT_BUDGETS];
};

const saveBudgets = () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(budgets));
};

let budgets = loadBudgets();

// ---------- Helpers ----------

// 1000 -> "$1,000" and 570.5 -> "$570.50"
const formatMoney = (amount) => {
  const decimals = Number.isInteger(amount) ? 0 : 2;
  return "$" + amount.toLocaleString("en-US", { minimumFractionDigits: decimals });
};

const getPercent = (spent, limit) => {
  if (limit === 0) return 0; // avoid dividing by zero
  return Math.round((spent / limit) * 100);
};

// Decimals can give results like 0.30000000000000004, so keep 2 places
const roundMoney = (amount) => Math.round(amount * 100) / 100;

// ---------- Rendering ----------

// The "Monthly Budget Usage" card (always counts ALL budgets)
const renderSummary = () => {
  // reduce() adds up one value from every budget, starting at 0
  const spent = roundMoney(budgets.reduce((sum, b) => sum + b.spent, 0));
  const limit = roundMoney(budgets.reduce((sum, b) => sum + b.limit, 0));
  const left = roundMoney(limit - spent);
  const percent = getPercent(spent, limit);
  const isOver = left < 0;

  // The ring cannot be more than full, so stop at 100
  const ringValue = Math.min(percent, 100);
  ringProgress.setAttribute("stroke-dasharray", `${ringValue} 100`);
  ringProgress.setAttribute("stroke", isOver ? "#dc2626" : "#047857");

  totalPercent.textContent = `${percent}%`;
  totalAmounts.textContent = `${formatMoney(spent)} / ${formatMoney(limit)}`;
  totalLeft.textContent = isOver
    ? `${formatMoney(-left)} over budget this month`
    : `${formatMoney(left)} left this month`;
  totalLeft.classList.toggle("text-red-600", isOver);
};

// Build one row from the <template> in budget.html
const createRow = (budget) => {
  const row = rowTemplate.content.cloneNode(true);
  const percent = getPercent(budget.spent, budget.limit);

  // textContent shows user input as plain text (never runs it as HTML)
  row.querySelector(".row-category").textContent = budget.category;
  row.querySelector(".row-percent").textContent = `${percent}%`;
  row.querySelector(".row-amounts").textContent =
    `${formatMoney(budget.spent)} / ${formatMoney(budget.limit)}`;

  const bar = row.querySelector(".row-bar");
  bar.style.width = `${Math.min(percent, 100)}%`;
  bar.style.backgroundColor = budget.color;

  // Highlight a category that went over its limit
  if (budget.spent > budget.limit) {
    row.querySelector(".row-percent").classList.add("text-red-600", "font-bold");
  }

  row.querySelector(".edit-btn").addEventListener("click", () => {
    openModal(budget);
  });

  row.querySelector(".delete-btn").addEventListener("click", () => {
    deleteBudget(budget);
  });

  return row;
};

// The "Budgets by Category" card (filtered by the search box)
const renderList = () => {
  const searchText = searchInput.value.trim().toLowerCase();

  const visibleBudgets = budgets.filter((b) =>
    b.category.toLowerCase().includes(searchText),
  );

  budgetList.innerHTML = ""; // remove the old rows
  visibleBudgets.forEach((b) => budgetList.appendChild(createRow(b)));

  emptyMessage.classList.toggle("hidden", visibleBudgets.length > 0);
  emptyMessage.textContent =
    budgets.length === 0
      ? "No budgets yet. Click + New Budget to add one."
      : "No categories match your search.";
};

const render = () => {
  renderSummary();
  renderList();
};

// ---------- Add / Edit / Delete ----------

// Call with a budget to edit it, or with nothing to add a new one
const openModal = (budget) => {
  budgetForm.reset();
  formError.textContent = "";

  if (budget) {
    editingId = budget.id;
    modalTitle.textContent = "Edit Budget";
    categoryInput.value = budget.category;
    spentInput.value = budget.spent;
    limitInput.value = budget.limit;
    colorInput.value = budget.color;
  } else {
    editingId = null;
    modalTitle.textContent = "New Budget";
  }

  budgetModal.showModal(); // built-in method of <dialog>
};

const deleteBudget = (budget) => {
  if (!confirm(`Delete the "${budget.category}" budget?`)) return;

  // Keep every budget except the one with this id
  budgets = budgets.filter((b) => b.id !== budget.id);
  saveBudgets();
  render();
};

// Runs when the user clicks Save
budgetForm.addEventListener("submit", (e) => {
  e.preventDefault(); // stop the page from reloading

  const category = categoryInput.value.trim();
  const spent = Number(spentInput.value); // inputs give text, we need numbers
  const limit = Number(limitInput.value);
  const color = colorInput.value;

  // "required" in HTML still accepts a name made of spaces only
  if (!category) {
    formError.textContent = "Category name is required.";
    return;
  }

  // Two budgets cannot share a name (ignoring the one being edited)
  const isDuplicate = budgets.some(
    (b) =>
      b.id !== editingId && b.category.toLowerCase() === category.toLowerCase(),
  );

  if (isDuplicate) {
    formError.textContent = "This category already has a budget.";
    return;
  }

  if (editingId === null) {
    // Date.now() is a simple unique id (same idea as register.js)
    budgets.push({ id: Date.now(), category, spent, limit, color });
  } else {
    // map() replaces only the edited budget
    budgets = budgets.map((b) =>
      b.id === editingId ? { id: b.id, category, spent, limit, color } : b,
    );
  }

  saveBudgets();
  render();
  budgetModal.close();
});

// ---------- User badge ----------

// login.js does not save who logged in yet, so we try in this order:
// 1) "currentUser"  2) the last registered user  3) "Guest"
const showUser = () => {
  const currentUser = readStorage("currentUser");
  const users = readStorage("users");
  const lastUser = Array.isArray(users) ? users[users.length - 1] : null;

  // ?. returns undefined instead of crashing when the user is missing
  const userName = currentUser?.name || lastUser?.name || "Guest";

  document.querySelector("#userName").textContent = userName;
  document.querySelector("#userInitial").textContent =
    userName.charAt(0).toUpperCase();
};

// ---------- Events ----------

document
  .querySelector("#newBudgetBtn")
  .addEventListener("click", () => openModal());

document
  .querySelector("#cancelBtn")
  .addEventListener("click", () => budgetModal.close());

// "input" fires on every key press, so the search is live
searchInput.addEventListener("input", renderList);

document.querySelector("#logoutLink").addEventListener("click", () => {
  localStorage.removeItem("currentUser");
});

// ---------- Start ----------
showUser();
render();
