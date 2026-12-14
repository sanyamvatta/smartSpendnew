
/* ==========================================================
   SMARTSPEND
   Smart Expense & Budget Tracker
   HTML + CSS + JavaScript + Chart.js + LocalStorage
========================================================== */

document.addEventListener("DOMContentLoaded", () => {

    /* ======================================================
       1. DOM HELPERS
    ====================================================== */

    const $ = (selector) => document.querySelector(selector);
    const $$ = (selector) => document.querySelectorAll(selector);

    const formatCurrency = (amount) =>
        new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(Number(amount) || 0);

    const formatCompactCurrency = (amount) =>
        new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            notation: "compact",
            maximumFractionDigits: 1
        }).format(Number(amount) || 0);

    const formatDate = (dateString) => {
        const date = new Date(dateString + "T00:00:00");
        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    };

    const todayString = () => {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    };

    const currentMonth = () => {
        const date = new Date();
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    };

    const monthFromDate = (dateString) => dateString.substring(0, 7);

    const escapeHTML = (str) =>
        String(str ?? "").replace(/[&<>"']/g, (char) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char]));

    /* ======================================================
       2. DATA & STORAGE
    ====================================================== */

    const STORAGE_KEY = "smartSpendData_v2";

    const defaultData = {
        transactions: [],
        budgets: [],
        theme: "light"
    };

    let appData = loadData();

    function loadData() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);

            if (!saved) return { ...defaultData };

            const parsed = JSON.parse(saved);

            return {
                transactions: Array.isArray(parsed.transactions)
                    ? parsed.transactions
                    : [],
                budgets: Array.isArray(parsed.budgets)
                    ? parsed.budgets.map(budget => ({ ...budget, month: budget.month || currentMonth() }))
                    : [],
                theme: parsed.theme || "light"
            };
        } catch (error) {
            console.error("Could not load SmartSpend data:", error);
            return { ...defaultData };
        }
    }

    function saveData() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
        } catch (error) {
            console.error("Could not save SmartSpend data:", error);
            showToast(
                "Storage Error",
                "Your browser could not save this data.",
                "alert-circle"
            );
        }
    }

    /* ======================================================
       3. CATEGORY CONFIGURATION
    ====================================================== */

    const categoryConfig = {
        Food: { icon: "utensils", color: "#f59e0b" },
        Groceries: { icon: "shopping-basket", color: "#10b981" },
        Shopping: { icon: "shopping-bag", color: "#ec4899" },
        Transport: { icon: "car", color: "#6366f1" },
        Travel: { icon: "plane", color: "#0ea5e9" },
        Entertainment: { icon: "clapperboard", color: "#8b5cf6" },
        Bills: { icon: "receipt", color: "#ef4444" },
        Rent: { icon: "house", color: "#64748b" },
        Health: { icon: "heart-pulse", color: "#f43f5e" },
        Education: { icon: "graduation-cap", color: "#14b8a6" },
        Personal: { icon: "user-round", color: "#a855f7" },
        Investment: { icon: "chart-no-axes-combined", color: "#22c55e" },
        Salary: { icon: "wallet", color: "#10b981" },
        Business: { icon: "briefcase-business", color: "#6366f1" },
        Freelance: { icon: "laptop", color: "#0ea5e9" },
        Gift: { icon: "gift", color: "#ec4899" },
        Other: { icon: "circle-help", color: "#94a3b8" }
    };

    const getCategoryConfig = (category) =>
        categoryConfig[category] || categoryConfig.Other;

    function getCategoryIcon(category) {
        return getCategoryConfig(category).icon;
    }

    /* ======================================================
       4. THEME
    ====================================================== */

    function applyTheme(theme) {
        appData.theme = theme;
        document.body.classList.toggle("dark-theme", theme === "dark");

        const icon = $(".theme-toggle-icon");
        const text = $(".theme-toggle-text");

        if (icon) {
            icon.innerHTML = theme === "dark"
                ? '<i data-lucide="sun"></i>'
                : '<i data-lucide="moon"></i>';
        }

        if (text) {
            text.textContent = theme === "dark"
                ? "Light Mode"
                : "Dark Mode";
        }

        saveData();
        refreshIcons();
    }

    $("#themeToggle")?.addEventListener("click", () => {
        applyTheme(appData.theme === "dark" ? "light" : "dark");
    });

    /* ======================================================
       5. LUCIDE ICONS
    ====================================================== */

    function refreshIcons() {
        if (window.lucide && typeof window.lucide.createIcons === "function") {
            window.lucide.createIcons();
        }
    }

    /* ======================================================
       6. DATE & INITIALIZATION
    ====================================================== */

    function initializeDate() {
        const dashboardDate = $("#dashboardDate");
        if (dashboardDate) dashboardDate.value = todayString();

        if ($("#transactionDate")) {
            $("#transactionDate").value = todayString();
        }

        if ($("#budgetCategory")) {
            $("#budgetCategory").value = "";
        }
    }

    /* ======================================================
       7. TOAST NOTIFICATIONS
    ====================================================== */

    let toastTimer;

    function showToast(title, message, icon = "check-circle") {
        const toast = $("#toast");
        const toastTitle = $("#toastTitle");
        const toastMessage = $("#toastMessage");
        const toastIcon = $("#toastIcon");

        if (!toast) return;

        if (toastTitle) toastTitle.textContent = title;
        if (toastMessage) toastMessage.textContent = message;

        if (toastIcon) {
            toastIcon.innerHTML = `<i data-lucide="${icon}"></i>`;
        }

        toast.classList.add("show");
        refreshIcons();

        clearTimeout(toastTimer);

        toastTimer = setTimeout(() => {
            toast.classList.remove("show");
        }, 3500);
    }

    $("#toastClose")?.addEventListener("click", () => {
        $("#toast")?.classList.remove("show");
    });

    /* ======================================================
       8. TRANSACTION MODAL
    ====================================================== */

    const transactionModal = $("#transactionModal");
    const transactionForm = $("#transactionForm");

    function openTransactionModal(type) {
        if (!transactionModal) return;

        transactionForm?.reset();

        if ($("#transactionType")) {
            $("#transactionType").value = type;
        }

        if ($("#transactionDate")) {
            $("#transactionDate").value = todayString();
        }

        const isIncome = type === "income";

        if ($("#modalTitle")) {
            $("#modalTitle").textContent = isIncome
                ? "Add Income"
                : "Add Expense";
        }

        if ($("#modalSubtitle")) {
            $("#modalSubtitle").textContent = isIncome
                ? "Record money received"
                : "Record a new expense";
        }

        if ($("#modalIcon")) {
            $("#modalIcon").innerHTML = isIncome
                ? '<i data-lucide="trending-up"></i>'
                : '<i data-lucide="trending-down"></i>';
        }

        if ($("#transactionAmount")) {
            $("#transactionAmount").value = "";
        }

        if ($("#transactionCategory")) {
            $("#transactionCategory").value = "";
        }

        transactionModal.classList.add("active");
        refreshIcons();
        updateCategories(type);
        setTimeout(() => $("#transactionAmount")?.focus(), 100);
    }

    function closeTransactionModal() {
        transactionModal?.classList.remove("active");
    }

    $("#addIncomeButton")?.addEventListener("click", () =>
        openTransactionModal("income")
    );

    $("#addExpenseButton")?.addEventListener("click", () =>
        openTransactionModal("expense")
    );

    $("#sidebarAddIncome")?.addEventListener("click", () =>
        openTransactionModal("income")
    );

    $("#sidebarAddExpense")?.addEventListener("click", () =>
        openTransactionModal("expense")
    );

    $("#closeTransactionModal")?.addEventListener("click", closeTransactionModal);
    $("#cancelTransaction")?.addEventListener("click", closeTransactionModal);

    transactionModal?.addEventListener("click", (event) => {
        if (event.target === transactionModal) {
            closeTransactionModal();
        }
    });

    /* ======================================================
   DYNAMIC TRANSACTION CATEGORIES
====================================================== */

function updateCategories(type) {
    const categorySelect = $("#transactionCategory");
    const categoryOptions = $("#categoryOptions");
    if (!categorySelect || !categoryOptions) return;

    const incomeCategories = ["Gift", "Salary", "Other"];
    const expenseCategories = [
        "Food", "Groceries", "Shopping", "Transport", "Travel",
        "Entertainment", "Bills", "Rent", "Health", "Education",
        "Personal", "Investment", "Other"
    ];
    const categories = type === "income" ? incomeCategories : expenseCategories;

    categorySelect.value = "";
    categoryOptions.innerHTML = categories.map((category, index) => `
        <label class="category-radio-option">
            <input type="radio" name="transactionCategoryChoice" value="${category}" ${index === 0 ? "" : ""}>
            <span>${category}</span>
        </label>
    `).join("");

    categoryOptions.querySelectorAll('input[name="transactionCategoryChoice"]').forEach(radio => {
        radio.addEventListener("change", () => {
            categorySelect.value = radio.value;
        });
    });
}

    /* ======================================================
       9. ADD TRANSACTION
    ====================================================== */


/* ======================================================
   9. ADD TRANSACTION — SIMPLIFIED
====================================================== */

transactionForm?.addEventListener("submit", (event) => {
    event.preventDefault();

    const title = $("#transactionTitle")?.value.trim() || "";
    const amount = Number($("#transactionAmount")?.value);
    const category = $("#transactionCategory")?.value || "";
    const type = $("#transactionType")?.value;

    // Amount is mandatory
    if (!amount || amount <= 0) {
        showToast(
            "Invalid Amount",
            "Please enter an amount greater than zero.",
            "alert-circle"
        );
        return;
    }

    // At least one of name or category is mandatory
    if (!title && !category) {
        showToast(
            "Missing Information",
            "Enter a transaction name or select a category.",
            "alert-circle"
        );
        return;
    }

    if (!["income", "expense"].includes(type)) {
        showToast(
            "Invalid Entry",
            "Please select a valid transaction type.",
            "alert-circle"
        );
        return;
    }

    const transaction = {
        id: Date.now().toString() + Math.random().toString(36).slice(2, 7),
        title: title || category,
        amount,
        category: category || "Uncategorized",
        date: todayString(),
        notes: "",
        type
    };

    appData.transactions.push(transaction);

    saveData();
    closeTransactionModal();
    refreshDashboard();

    showToast(
        type === "income" ? "Income Added" : "Expense Added",
        `${title || category} was successfully recorded.`,
        "check-circle"
    );
});

    /* ======================================================
       10. TRANSACTION CALCULATIONS
    ====================================================== */

    function getMonthlyTransactions(month = currentMonth()) {
        return appData.transactions.filter(
            (transaction) => monthFromDate(transaction.date) === month
        );
    }

    function calculateIncome(transactions) {
        return transactions
            .filter((transaction) => transaction.type === "income")
            .reduce((total, transaction) => total + transaction.amount, 0);
    }

    function calculateExpenses(transactions) {
        return transactions
            .filter((transaction) => transaction.type === "expense")
            .reduce((total, transaction) => total + transaction.amount, 0);
    }

    function getSelectedDate() {
        return $("#dashboardDate")?.value || todayString();
    }

    let summaryMode = "overall"; // Overall monthly view is the default.

    function getDailyTransactions(date = getSelectedDate()) {
        return appData.transactions.filter(transaction => transaction.date === date);
    }

    function getMonthlyTransactionsForSelectedDate(date = getSelectedDate()) {
        const month = monthFromDate(date);
        return appData.transactions.filter(transaction => monthFromDate(transaction.date) === month);
    }

    function getVisibleTransactions() {
        return summaryMode === "daily"
            ? getDailyTransactions()
            : getMonthlyTransactionsForSelectedDate();
    }

    function calculateBalance(transactions = appData.transactions) {
        return calculateIncome(transactions) - calculateExpenses(transactions);
    }

    // Daily view shows the running balance within the selected month only.
    // Start at the first day of the selected month; do not carry in earlier months.
    function getCumulativeBalanceThroughSelectedDate() {
        const selectedDate = getSelectedDate();
        const selectedMonth = monthFromDate(selectedDate);
        const transactions = appData.transactions.filter(transaction =>
            monthFromDate(transaction.date) === selectedMonth && transaction.date <= selectedDate
        );
        return calculateBalance(transactions);
    }

    // Daily Pocket is based on the actual money left from this month's net balance,
    // not category budgets. Include the selected date in the remaining-day count.
    function getDailyPocketAmount() {
        const selectedDate = getSelectedDate();
        const [year, month] = selectedDate.split("-").map(Number);
        const lastDay = new Date(year, month, 0).getDate();
        const selectedDay = Number(selectedDate.slice(8, 10));
        const daysLeft = Math.max(1, lastDay - selectedDay + 1);
        const monthTransactions = getMonthlyTransactionsForSelectedDate();
        const moneyLeft = Math.max(0, calculateBalance(monthTransactions));
        return Math.max(0, Math.round(moneyLeft / daysLeft));
    }

    function updateSummaryModeLabels() {
        const daily = summaryMode === "daily";
        const period = daily ? "selected day" : "selected month";
        const labels = {
            balanceCardLabel: daily ? "Daily Balance" : "Monthly Balance",
            incomeCardLabel: daily ? "Daily Income" : "Monthly Income",
            expenseCardLabel: daily ? "Daily Expenses" : "Monthly Expenses",
            netCardLabel: "Daily Pocket"
        };
        Object.entries(labels).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) element.textContent = value;
        });
        const descriptions = [
            [".balance-card .summary-description", daily ? "Your running balance up to this date" : "Net for selected month"],
            [".income-card .summary-description", `Received during ${period}`],
            [".expense-card .summary-description", `Spent during ${period}`],
            [".savings-card .summary-description", "A little spending room for each day left this month"]
        ];
        descriptions.forEach(([selector, value]) => {
            const element = $(selector);
            if (element) element.textContent = value;
        });
        document.querySelectorAll("[data-summary-mode]").forEach(button => {
            const active = button.dataset.summaryMode === summaryMode;
            button.classList.toggle("active", active);
            button.setAttribute("aria-pressed", String(active));
        });
    }

    document.querySelectorAll("[data-summary-mode]").forEach(button => {
        button.addEventListener("click", () => {
            summaryMode = button.dataset.summaryMode === "daily" ? "daily" : "overall";
            refreshDashboard();
        });
    });

    /* ======================================================
       11. DASHBOARD SUMMARY
    ====================================================== */

    function updateSummaryCards() {
        const visibleTransactions = getVisibleTransactions();

        const income = calculateIncome(visibleTransactions);
        const expenses = calculateExpenses(visibleTransactions);
        const balance = summaryMode === "daily"
            ? getCumulativeBalanceThroughSelectedDate()
            : calculateBalance(visibleTransactions);
        const dailyPocket = getDailyPocketAmount();
        updateSummaryModeLabels();

        if ($("#totalBalance")) {
            $("#totalBalance").textContent = formatCurrency(balance);
        }

        if ($("#totalIncome")) {
            $("#totalIncome").textContent = formatCurrency(income);
        }

        if ($("#totalExpense")) {
            $("#totalExpense").textContent = formatCurrency(expenses);
        }

        if ($("#monthlySavings")) {
            $("#monthlySavings").textContent = formatCurrency(dailyPocket);
        }
    }

    /* ======================================================
       12. TRANSACTION TABLE
    ====================================================== */

    const transactionTable = $("#transactionTable");
    const transactionSearch = $("#transactionSearch");
    const transactionFilter = $("#transactionFilter");
    const loadMoreTransactionsButton = $("#loadMoreTransactions");
    const TRANSACTIONS_PAGE_SIZE = 8;
    let transactionDisplayLimit = TRANSACTIONS_PAGE_SIZE;

    function renderTransactions() {
        if (!transactionTable) return;

        const searchTerm = (transactionSearch?.value || "").toLowerCase();
        const filterType = transactionFilter?.value || "all";

        let transactions = getVisibleTransactions().slice();

        if (filterType !== "all") {
            transactions = transactions.filter(
                (transaction) => transaction.type === filterType
            );
        }

        if (searchTerm) {
            transactions = transactions.filter((transaction) =>
                transaction.title.toLowerCase().includes(searchTerm) ||
                transaction.category.toLowerCase().includes(searchTerm) ||
                (transaction.notes || "").toLowerCase().includes(searchTerm)
            );
        }

        transactions.sort((a, b) => {
            if (a.date !== b.date) {
                return b.date.localeCompare(a.date);
            }
            return String(b.id).localeCompare(String(a.id));
        });

        const totalMatchingTransactions = transactions.length;
        const visibleTransactions = transactions.slice(0, transactionDisplayLimit);

        const emptyState = $("#transactionEmptyState");

        if (emptyState) {
            emptyState.style.display = transactions.length === 0
                ? "flex"
                : "none";
        }

        transactionTable.innerHTML = visibleTransactions.length
            ? visibleTransactions.map((transaction) => {
                const config = getCategoryConfig(transaction.category);
                const amountClass = transaction.type;
                const sign = transaction.type === "income" ? "+" : "-";

                return `
                    <tr>
                        <td>
                            <div class="transaction-name-cell">
                                <div class="transaction-icon">
                                    <i data-lucide="${escapeHTML(config.icon)}"></i>
                                </div>
                                <div class="transaction-name-info">
                                    <strong>${escapeHTML(transaction.title)}</strong>
                                    <span>${escapeHTML(
    transaction.category && transaction.category !== "Uncategorized"
        ? transaction.category
        : transaction.type === "income"
            ? "Income"
            : "Expense"
)}</span>
                                </div>
                            </div>
                        </td>

                        <td>
                            <span class="transaction-category-badge">
                                ${escapeHTML(transaction.category)}
                            </span>
                        </td>

                        <td>
                            <span class="transaction-date">
                                ${formatDate(transaction.date)}
                            </span>
                        </td>

                        <td>
                            <span class="transaction-type-badge ${amountClass}">
                                ${transaction.type === "income" ? "Income" : "Expense"}
                            </span>
                        </td>

                        <td class="transaction-amount ${amountClass}">
                            ${sign}${formatCurrency(transaction.amount)}
                        </td>

                        <td>
                            <button
                                class="delete-transaction-button"
                                data-delete-transaction="${escapeHTML(transaction.id)}"
                                aria-label="Delete transaction"
                                title="Delete transaction"
                            >
                                <i data-lucide="trash-2"></i>
                            </button>
                        </td>
                    </tr>
                `;
            }).join("")
            : "";

        const count = $("#transactionCount");

        if (count) {
            count.textContent = totalMatchingTransactions > visibleTransactions.length
                ? `Showing ${visibleTransactions.length} of ${totalMatchingTransactions} transactions`
                : `Showing ${totalMatchingTransactions} transaction${totalMatchingTransactions !== 1 ? "s" : ""}`;
        }

        if (loadMoreTransactionsButton) {
            loadMoreTransactionsButton.hidden = visibleTransactions.length >= totalMatchingTransactions;
        }

        refreshIcons();
    }

    loadMoreTransactionsButton?.addEventListener("click", () => {
        transactionDisplayLimit += TRANSACTIONS_PAGE_SIZE;
        renderTransactions();
    });

    transactionSearch?.addEventListener("input", () => {
        transactionDisplayLimit = TRANSACTIONS_PAGE_SIZE;
        renderTransactions();
    });
    transactionFilter?.addEventListener("change", () => {
        transactionDisplayLimit = TRANSACTIONS_PAGE_SIZE;
        renderTransactions();
    });

    // Custom in-app calendar so the date selection popup matches SmartSpend.
    let calendarViewDate = new Date(`${getSelectedDate()}T12:00:00`);
    const calendarPopover = $("#dashboardCalendar");
    const calendarTrigger = $("#datePickerTrigger");
    const dashboardDateInput = $("#dashboardDate");

    function formatDashboardDate(dateString) {
        const date = new Date(`${dateString}T12:00:00`);
        return date.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
    }

    function renderDashboardCalendar() {
        if (!calendarPopover || !dashboardDateInput) return;
        const year = calendarViewDate.getFullYear();
        const month = calendarViewDate.getMonth();
        $("#calendarMonthTitle").textContent = calendarViewDate.toLocaleDateString(undefined, { month: "long", year: "numeric" });
        const firstWeekday = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const selected = dashboardDateInput.value;
        const today = todayString();
        const cells = [];
        for (let i = 0; i < firstWeekday; i++) cells.push('<span class="calendar-empty" aria-hidden="true"></span>');
        for (let day = 1; day <= daysInMonth; day++) {
            const dateString = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const classes = ["calendar-day"];
            if (dateString === selected) classes.push("selected");
            if (dateString === today) classes.push("today");
            cells.push(`<button type="button" class="${classes.join(" ")}" data-calendar-date="${dateString}" aria-pressed="${dateString === selected}">${day}</button>`);
        }
        $("#calendarDays").innerHTML = cells.join("");
        refreshIcons();
    }

    function openDashboardCalendar() {
        if (!calendarPopover) return;
        calendarViewDate = new Date(`${getSelectedDate()}T12:00:00`);
        renderDashboardCalendar();
        calendarPopover.hidden = false;
        calendarTrigger?.setAttribute("aria-expanded", "true");
    }

    function closeDashboardCalendar() {
        if (!calendarPopover) return;
        calendarPopover.hidden = true;
        calendarTrigger?.setAttribute("aria-expanded", "false");
    }

    function syncDashboardDateLabel() {
        const label = $("#dashboardDateLabel");
        if (label) label.textContent = formatDashboardDate(getSelectedDate());
    }

    calendarTrigger?.addEventListener("click", () => calendarPopover?.hidden ? openDashboardCalendar() : closeDashboardCalendar());
    $("#calendarPrev")?.addEventListener("click", () => { calendarViewDate.setMonth(calendarViewDate.getMonth() - 1); renderDashboardCalendar(); });
    $("#calendarNext")?.addEventListener("click", () => { calendarViewDate.setMonth(calendarViewDate.getMonth() + 1); renderDashboardCalendar(); });
    $("#calendarToday")?.addEventListener("click", () => {
        dashboardDateInput.value = todayString(); syncDashboardDateLabel(); closeDashboardCalendar(); refreshDashboard();
    });
    calendarPopover?.addEventListener("click", event => {
        const dayButton = event.target.closest("[data-calendar-date]");
        if (!dayButton) return;
        dashboardDateInput.value = dayButton.dataset.calendarDate;
        syncDashboardDateLabel(); closeDashboardCalendar(); refreshDashboard();
    });
    document.addEventListener("click", event => {
        if (calendarPopover && !calendarPopover.hidden && !event.target.closest(".date-picker-wrap")) closeDashboardCalendar();
    });
    document.addEventListener("keydown", event => { if (event.key === "Escape") closeDashboardCalendar(); });
    dashboardDateInput?.addEventListener("change", () => { syncDashboardDateLabel(); refreshDashboard(); });
    syncDashboardDateLabel();

    transactionTable?.addEventListener("click", (event) => {
        const button = event.target.closest("[data-delete-transaction]");
        if (!button) return;

        const id = button.dataset.deleteTransaction;

        const transaction = appData.transactions.find(
            (item) => String(item.id) === String(id)
        );

        if (!transaction) return;

        if (!confirm(`Delete "${transaction.title}"? This action cannot be undone.`)) {
            return;
        }

        appData.transactions = appData.transactions.filter(
            (item) => String(item.id) !== String(id)
        );

        saveData();
        refreshDashboard();

        showToast("Transaction Deleted", "The transaction has been removed.", "trash-2");
    });

    /* ======================================================
       13. VIEW ALL TRANSACTIONS
    ====================================================== */

    $("#viewAllTransactions")?.addEventListener("click", () => {
        activatePage("transactions");
    });

    /* ======================================================
       14. BUDGET MODAL
    ====================================================== */

    const budgetModal = $("#budgetModal");
    const budgetForm = $("#budgetForm");

    function openBudgetModal() {
        budgetForm?.reset();
        budgetModal?.classList.add("active");
        refreshIcons();
    }

    function closeBudgetModal() {
        budgetModal?.classList.remove("active");
    }

    $("#addBudgetButton")?.addEventListener("click", openBudgetModal);
    $("#emptyBudgetButton")?.addEventListener("click", openBudgetModal);

    $("#closeBudgetModal")?.addEventListener("click", closeBudgetModal);
    $("#cancelBudget")?.addEventListener("click", closeBudgetModal);

    budgetModal?.addEventListener("click", (event) => {
        if (event.target === budgetModal) {
            closeBudgetModal();
        }
    });

    /* ======================================================
       15. ADD BUDGET
    ====================================================== */

    budgetForm?.addEventListener("submit", (event) => {
        event.preventDefault();

        const category = $("#budgetCategory")?.value;
        const amount = Number($("#budgetAmount")?.value);

        if (!category || !amount || amount <= 0) {
            showToast(
                "Invalid Budget",
                "Choose a category and enter a valid amount.",
                "alert-circle"
            );
            return;
        }

        const budgetMonth = monthFromDate(getSelectedDate());
        const existingBudget = appData.budgets.find(
            (budget) => budget.category === category && budget.month === budgetMonth
        );

        if (existingBudget) {
            existingBudget.amount = amount;
        } else {
            appData.budgets.push({
                id: Date.now().toString(),
                category,
                amount,
                month: budgetMonth
            });
        }

        saveData();
        closeBudgetModal();
        refreshDashboard();

        showToast(
            "Budget Saved",
            `${category} budget has been updated.`,
            "wallet"
        );
    });

    /* ======================================================
       16. BUDGET CALCULATIONS
    ====================================================== */

    function getCategoryMonthlyExpense(category) {
        return getMonthlyTransactionsForSelectedDate()
            .filter(
                (transaction) =>
                    transaction.type === "expense" &&
                    transaction.category === category
            )
            .reduce((total, transaction) => total + transaction.amount, 0);
    }

    function renderBudgets() {
        const budgetList = $("#budgetList");
        if (!budgetList) return;

        const selectedMonth = monthFromDate(getSelectedDate());
        const monthlyBudgets = appData.budgets.filter(budget => (budget.month || currentMonth()) === selectedMonth);
        const totalBudget = monthlyBudgets.reduce(
            (total, budget) => total + budget.amount, 0
        );

        const totalSpent = monthlyBudgets.reduce(
            (total, budget) => total + getCategoryMonthlyExpense(budget.category),
            0
        );

        const remaining = totalBudget - totalSpent;

        if ($("#totalBudget")) {
            $("#totalBudget").textContent = formatCurrency(totalBudget);
        }

        if ($("#budgetTotalSpent")) {
            $("#budgetTotalSpent").textContent = formatCurrency(totalSpent);
        }

        if ($("#budgetRemaining")) {
            $("#budgetRemaining").textContent = formatCurrency(remaining);
        }

        const emptyBudget = $("#emptyBudgetButton");

        const emptyState = budgetList.querySelector(".budget-empty-state");

        if (monthlyBudgets.length === 0) {
            budgetList.innerHTML = "";

            if (emptyState) {
                budgetList.appendChild(emptyState);
            } else {
                budgetList.innerHTML = `
                    <div class="budget-empty-state">
                        <div class="empty-state-icon">
                            <i data-lucide="wallet"></i>
                        </div>
                        <h4>No budgets created yet</h4>
                        <p>Create your first budget to start managing your spending.</p>
                        <button class="primary-button" id="emptyBudgetButton">
                            <i data-lucide="plus"></i> Create Budget
                        </button>
                    </div>
                `;
            }

            $("#emptyBudgetButton")?.addEventListener("click", openBudgetModal);
            refreshIcons();
            return;
        }

        budgetList.innerHTML = monthlyBudgets.map((budget) => {
            const spent = getCategoryMonthlyExpense(budget.category);
            const percentage = budget.amount > 0
                ? (spent / budget.amount) * 100
                : 0;

            const cappedPercentage = Math.min(percentage, 100);
            const isOverBudget = percentage > 100;
            const remainingAmount = budget.amount - spent;
            const config = getCategoryConfig(budget.category);

            return `
                <div class="budget-item">
                    <div class="budget-item-header">
                        <div class="budget-category-info">
                            <div class="budget-category-icon">
                                <i data-lucide="${escapeHTML(config.icon)}"></i>
                            </div>
                            <div>
                                <h4>${escapeHTML(budget.category)}</h4>
                                <p>${Math.round(percentage)}% used</p>
                            </div>
                        </div>

                        <div class="budget-amount">
                            <strong>${formatCurrency(spent)}</strong>
                            <span>of ${formatCurrency(budget.amount)}</span>
                        </div>
                    </div>

                    <div class="budget-progress-track">
                        <div
                            class="budget-progress-fill ${isOverBudget ? "over-budget" : ""}"
                            style="width:${cappedPercentage}%"
                        ></div>
                    </div>

                    <div class="budget-item-footer">
                        <span>
                            ${isOverBudget
                                ? `<strong>${formatCurrency(Math.abs(remainingAmount))}</strong> over budget`
                                : `<strong>${formatCurrency(remainingAmount)}</strong> remaining`}
                        </span>

                        <button
                            class="budget-delete-button"
                            data-delete-budget="${escapeHTML(budget.id)}"
                            title="Delete budget"
                            aria-label="Delete budget"
                        >
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join("");

        refreshIcons();
    }

    /* ======================================================
       17. DELETE BUDGET
    ====================================================== */

    $("#budgetList")?.addEventListener("click", (event) => {
        const button = event.target.closest("[data-delete-budget]");
        if (!button) return;

        const id = button.dataset.deleteBudget;

        const budget = appData.budgets.find(
            (item) => String(item.id) === String(id)
        );

        if (!budget) return;

        if (!confirm(`Delete the ${budget.category} budget?`)) {
            return;
        }

        appData.budgets = appData.budgets.filter(
            (item) => String(item.id) !== String(id)
        );

        saveData();
        refreshDashboard();

        showToast("Budget Deleted", "Your budget was removed.", "trash-2");
    });

    /* ======================================================
       18. EXPENSE DONUT CHART
    ====================================================== */

    let expenseChart = null;

    function getExpensesByCategory() {
        const transactions = getMonthlyTransactions().filter(
            (transaction) => transaction.type === "expense"
        );

        const categories = {};

        transactions.forEach((transaction) => {
            categories[transaction.category] =
                (categories[transaction.category] || 0) + transaction.amount;
        });

        return categories;
    }

    function renderExpenseChart() {
        const canvas = $("#expenseChart");
        if (!canvas || typeof Chart === "undefined") return;

        const categories = getExpensesByCategory();
        const labels = Object.keys(categories);
        const values = Object.values(categories);
        const total = values.reduce((sum, value) => sum + value, 0);

        if ($("#chartTotalExpense")) {
            $("#chartTotalExpense").textContent = formatCompactCurrency(total);
        }

        const colors = labels.map(
            (label) => getCategoryConfig(label).color
        );

        if (expenseChart) {
            expenseChart.destroy();
        }

        expenseChart = new Chart(canvas, {
            type: "doughnut",
            data: {
                labels,
                datasets: [{
                    data: values,
                    backgroundColor: colors,
                    borderWidth: 0,
                    hoverOffset: 7
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                cutout: "72%",
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) =>
                                `${context.label}: ${formatCurrency(context.raw)}`
                        }
                    }
                }
            }
        });

        renderExpenseLegend(labels, values, colors, total);
    }

    function renderExpenseLegend(labels, values, colors, total) {
        const legend = $("#expenseLegend");
        if (!legend) return;

        if (labels.length === 0) {
            legend.innerHTML = `
                <div class="legend-item">
                    No expenses recorded this month
                </div>
            `;
            return;
        }

        legend.innerHTML = labels.map((label, index) => {
            const percentage = total > 0
                ? Math.round((values[index] / total) * 100)
                : 0;

            return `
                <div class="legend-item">
                    <span
                        class="legend-dot"
                        style="background:${colors[index]}"
                    ></span>
                    ${escapeHTML(label)} (${percentage}%)
                </div>
            `;
        }).join("");
    }

    /* ======================================================
       19. DAILY EXPENSE HEAT MAP
    ====================================================== */

    function renderActivityChart() {
        const container = $("#expenseHeatmap");
        if (!container) return;
        const date = getSelectedDate();
        const [year, month] = date.split("-").map(Number);
        const daysInMonth = new Date(year, month, 0).getDate();
        const firstWeekday = new Date(year, month - 1, 1).getDay();
        const monthKey = `${year}-${String(month).padStart(2, "0")}`;
        const totals = Array(daysInMonth).fill(0);
        const income = Array(daysInMonth).fill(0);
        const expenses = Array(daysInMonth).fill(0);
        appData.transactions.filter(t => monthFromDate(t.date) === monthKey).forEach(t => {
            const index = Number(t.date.slice(8, 10)) - 1;
            if (t.type === "expense") expenses[index] += Number(t.amount) || 0;
            else income[index] += Number(t.amount) || 0;
            totals[index] = expenses[index];
        });
        const max = Math.max(...totals, 0);
        const monthName = new Date(year, month - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
        $("#heatmapMonthLabel") && ($("#heatmapMonthLabel").textContent = monthName);
        const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        let html = names.map(n => `<span class="heatmap-weekday">${n}</span>`).join("");
        for (let i = 0; i < firstWeekday; i++) html += '<span class="heatmap-cell heatmap-blank"></span>';
        for (let i = 0; i < daysInMonth; i++) {
            const value = totals[i];
            const level = value === 0 ? 0 : max ? Math.min(4, Math.max(1, Math.ceil(value / max * 4))) : 0;
            const day = String(i + 1).padStart(2, "0");
            const fullDate = `${monthKey}-${day}`;
            html += `<button type="button" class="heatmap-cell level-${level}" data-heat-date="${fullDate}" aria-label="${fullDate}: expenses ${formatCurrency(value)}" title="${fullDate} · ${formatCurrency(value)}">${i + 1}</button>`;
        }
        container.innerHTML = html;
        const popover = $("#heatmapPopover");
        container.onclick = event => {
            const cell = event.target.closest("[data-heat-date]");
            if (!cell || !popover) return;
            const dayDate = cell.dataset.heatDate;
            const dayTransactions = appData.transactions.filter(t => t.date === dayDate);
            const dayIncome = calculateIncome(dayTransactions);
            const dayExpense = calculateExpenses(dayTransactions);
            const topExpenses = dayTransactions
                .filter(t => t.type === "expense")
                .sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0))
                .slice(0, 5);

            const expenseList = topExpenses.length
                ? `<section class="heatmap-top-expenses">
                    <strong class="heatmap-expenses-heading">Top expenses</strong>
                    ${topExpenses.map(t => `
                        <div class="heatmap-expense-row">
                            <span class="heatmap-expense-info">
                                <b>${escapeHTML(t.title || t.category || "Expense")}</b>
                                <small>${escapeHTML(t.category || "Uncategorized")}</small>
                            </span>
                            <b class="heatmap-expense-amount">${formatCurrency(Number(t.amount) || 0)}</b>
                        </div>
                    `).join("")}
                </section>`
                : `<p class="heatmap-no-expenses">No expenses recorded on this day.</p>`;

            popover.innerHTML = `<button type="button" class="heatmap-popover-close" aria-label="Close">×</button><strong>${new Date(dayDate + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</strong><div>Income <b>${formatCurrency(dayIncome)}</b></div><div>Expenses <b>${formatCurrency(dayExpense)}</b></div><div>Net balance <b>${formatCurrency(dayIncome - dayExpense)}</b></div><small>${dayTransactions.length} transaction(s)</small>${expenseList}`;
            popover.hidden = false;
            popover.querySelector(".heatmap-popover-close").onclick = () => { popover.hidden = true; };
        };
    }

    /* ======================================================
       20. SMART INSIGHTS
    ====================================================== */

    function updateInsights() {
        const monthlyTransactions = getMonthlyTransactions();

        const income = calculateIncome(monthlyTransactions);
        const expenses = calculateExpenses(monthlyTransactions);
        const savings = income - expenses;

        const balanceInsight = $("#balanceInsight");
        const spendingInsight = $("#spendingInsight");
        const budgetInsight = $("#budgetInsight");

        if (balanceInsight) {
            if (income === 0 && expenses === 0) {
                balanceInsight.textContent =
                    "Start recording transactions to see your financial performance.";
            } else if (savings > 0) {
                balanceInsight.textContent =
                    `You have saved ${formatCurrency(savings)} this month. Keep building your financial momentum!`;
            } else if (savings === 0) {
                balanceInsight.textContent =
                    "Your income and expenses are balanced this month.";
            } else {
                balanceInsight.textContent =
                    `Your expenses exceed your income by ${formatCurrency(Math.abs(savings))} this month.`;
            }
        }

        if (spendingInsight) {
            if (expenses === 0) {
                spendingInsight.textContent =
                    "No spending recorded this month. Add expenses to discover your spending patterns.";
            } else {
                const categoryExpenses = getExpensesByCategory();
                const topCategory = Object.entries(categoryExpenses)
                    .sort((a, b) => b[1] - a[1])[0];

                if (topCategory) {
                    spendingInsight.textContent =
                        `${topCategory[0]} is your highest spending category at ${formatCurrency(topCategory[1])} this month.`;
                }
            }
        }

        if (budgetInsight) {
            if (monthlyBudgets.length === 0) {
                budgetInsight.textContent =
                    "Create category budgets to stay in control of your monthly spending.";
            } else {
                const overBudget = appData.budgets.filter(
                    (budget) => getCategoryMonthlyExpense(budget.category) > budget.amount
                );

                const nearingBudget = appData.budgets.filter(
                    (budget) => {
                        const spent = getCategoryMonthlyExpense(budget.category);
                        return spent >= budget.amount * 0.8 && spent <= budget.amount;
                    }
                );

                if (overBudget.length) {
                    budgetInsight.textContent =
                        `${overBudget.length} budget${overBudget.length > 1 ? "s are" : " is"} currently exceeded. Review your spending.`;
                } else if (nearingBudget.length) {
                    budgetInsight.textContent =
                        `${nearingBudget.length} budget${nearingBudget.length > 1 ? "s are" : " is"} nearing its limit.`;
                } else {
                    budgetInsight.textContent =
                        "All tracked budgets are currently within their limits.";
                }
            }
        }
    }

    /* ======================================================
       21. NAVIGATION
    ====================================================== */

    const pageNames = {
        dashboard: "Dashboard",
        transactions: "Transactions",
        budgets: "Budgets",
        analytics: "Analytics"
    };

    function activatePage(page) {
        const validPages = Object.keys(pageNames);
        if (!validPages.includes(page)) page = "dashboard";

        $$(".nav-link").forEach((link) => {
            link.classList.toggle("active", link.dataset.page === page);
        });

        // Supports sections that are marked by data-page-content.
        $$("[data-page-content]").forEach((section) => {
            section.style.display = section.dataset.pageContent === page
                ? ""
                : "none";
        });

        // Also supports common page ID naming conventions.
        validPages.forEach((name) => {
            const section =
                $(`#${name}Page`) ||
                $(`#${name}Section`);

            if (section && !section.hasAttribute("data-page-content")) {
                section.style.display = name === page ? "" : "none";
            }
        });

        const pageTitle = $(".page-heading h1");

        if (pageTitle) {
            pageTitle.textContent = pageNames[page];
        }

        const breadcrumb = $(".breadcrumb-current");

        if (breadcrumb) {
            breadcrumb.textContent = pageNames[page];
        }

        closeMobileSidebar();

        if (page === "analytics") {
            setTimeout(() => {
                renderExpenseChart();
                renderActivityChart();
            }, 50);
        }

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    $$(".nav-link").forEach((link) => {
        link.addEventListener("click", () => {
            activatePage(link.dataset.page);
        });
    });

    /* ======================================================
       22. MOBILE SIDEBAR
    ====================================================== */

    const sidebar = $("#sidebar");
    const sidebarOverlay = $("#sidebarOverlay");

    function openMobileSidebar() {
        sidebar?.classList.add("open");
        sidebarOverlay?.classList.add("show");
    }

    function closeMobileSidebar() {
        sidebar?.classList.remove("open");
        sidebarOverlay?.classList.remove("show");
    }

    $("#menuToggle")?.addEventListener("click", openMobileSidebar);
    $("#sidebarClose")?.addEventListener("click", closeMobileSidebar);
    sidebarOverlay?.addEventListener("click", closeMobileSidebar);

    /* ======================================================
       23. CHART PERIOD SELECTORS
    ====================================================== */

    $("#chartPeriod")?.addEventListener("change", renderExpenseChart);

    /* ======================================================
       24. BUDGET & TRANSACTION PAGE SUPPORT
    ====================================================== */

    $("#addBudgetButton")?.addEventListener("click", () => {
        openBudgetModal();
    });

    /* ======================================================
       25. COMPLETE DASHBOARD REFRESH
    ====================================================== */

    function refreshDashboard() {
        updateSummaryCards();
        renderTransactions();
        renderBudgets();
        renderExpenseChart();
        renderActivityChart();
        refreshIcons();
    }

    /* ======================================================
       26. KEYBOARD SUPPORT
    ====================================================== */

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeTransactionModal();
            closeBudgetModal();
            closeMobileSidebar();
            $("#toast")?.classList.remove("show");
        }
    });

    /* ======================================================
       27. BOOT APPLICATION
    ====================================================== */

    applyTheme(appData.theme);
    initializeDate();
    refreshDashboard();
    activatePage("dashboard");

    console.log("SmartSpend initialized successfully!");

});
