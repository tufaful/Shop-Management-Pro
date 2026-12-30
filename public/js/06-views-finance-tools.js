/* Shop Management Pro — Module 06: Expenses, Other Income, All Invoices/Challans, Barcode Studio, Categories & Units Views */
  async function renderExpenses(container) {
    const expenses = await dbGetAll("expenses");
    expenses.sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));
    const totalExp = expenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);

    const todayStr = new Date().toISOString().split("T")[0];
    const thisMonthPrefix = todayStr.substring(0, 7);

    const todayExpenses = expenses.filter(e => (e.date || e.createdAt || "").startsWith(todayStr));
    const todayTotal = todayExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);

    const monthExpenses = expenses.filter(e => (e.date || e.createdAt || "").startsWith(thisMonthPrefix));
    const monthTotal = monthExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);

    // Extract unique categories & top category
    const catMap = {};
    expenses.forEach(e => {
      const c = e.category || "General";
      catMap[c] = (catMap[c] || 0) + (parseFloat(e.amount) || 0);
    });
    const categories = Object.keys(catMap);
    const topCat = Object.entries(catMap).sort((a, b) => b[1] - a[1])[0] || ["-", 0];

    // Filter Logic
    if (!window.App.expenseCategoryFilter) window.App.expenseCategoryFilter = "all";
    let filtered = [...expenses];

    if (window.App.expenseCategoryFilter !== "all") {
      filtered = filtered.filter(e => (e.category || "General") === window.App.expenseCategoryFilter);
    }

    if (window.App.expenseSearchQuery) {
      const q = window.App.expenseSearchQuery.toLowerCase().trim();
      filtered = filtered.filter(e => 
        (e.title && e.title.toLowerCase().includes(q)) || 
        (e.notes && e.notes.toLowerCase().includes(q)) ||
        (e.category && e.category.toLowerCase().includes(q))
      );
    }

    const totalFilteredCount = filtered.length;
    const itemsPerPage = getItemsPerPage("expenses");
    const currentPage = getActivePage("expenses");
    const totalPages = Math.ceil(totalFilteredCount / itemsPerPage);
    const activePage = (currentPage > totalPages && totalPages > 0) ? totalPages : currentPage;
    if (activePage !== currentPage) {
      setActivePage("expenses", activePage);
    }
    const paginatedExpenses = filtered.slice((activePage - 1) * itemsPerPage, activePage * itemsPerPage);

    container.innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <div class="card-header" style="align-items:center; flex-wrap:wrap; gap:10px;">
          <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
            <span>${t("expenses")}</span>
            <span class="stat-badge bg-danger-lt c-danger" style="font-weight:700;">(${expenses.length})</span>
          </h2>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" onclick="App.openAddExpenseModal()">+ ${_txt("Add Expense", "নতুন খরচ এন্ট্রি")}</button>
          </div>
        </div>

        <!-- 4-KPI Overview Cards -->
        <div class="product-kpi-grid" style="margin-bottom:14px;">
          <div class="product-kpi-card" style="border-left: 4px solid var(--danger);">
            <div class="product-kpi-label">💸 ${_txt("Today's Expenses", "আজকের মোট খরচ")}</div>
            <div class="product-kpi-val" style="color:var(--danger); font-family:monospace; font-size:15px;">${formatMoney(todayTotal)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${todayExpenses.length} ${_txt("entries today", "টি খরচ আজ")}</div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid #f97316;">
            <div class="product-kpi-label">📅 ${_txt("This Month's Total", "চলতি মাসের খরচ")}</div>
            <div class="product-kpi-val" style="color:#f97316; font-family:monospace; font-size:15px;">${formatMoney(monthTotal)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${monthExpenses.length} ${_txt("entries this month", "টি খরচ এই মাসে")}</div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid var(--primary);">
            <div class="product-kpi-label">📊 ${_txt("All Time Total", "সর্বমোট খরচ")}</div>
            <div class="product-kpi-val" style="color:var(--primary); font-family:monospace; font-size:15px;">${formatMoney(totalExp)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${expenses.length} ${_txt("total records", "টি খরচের রেকর্ড")}</div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid #475569;">
            <div class="product-kpi-label">🏷️ ${_txt("Top Expense Sector", "প্রধান খরচের খাত")}</div>
            <div class="product-kpi-val" style="color:#475569; font-size:14px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${topCat[0]}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${formatMoney(topCat[1])} ${_txt("total spent", "মোট খরচ")}</div>
          </div>
        </div>

        <!-- Search & Filter Bar -->
        <div style="display:flex; gap:8px; margin-bottom:12px; flex-wrap:wrap;">
          <div style="position:relative; flex:1; min-width:200px;">
            <input
              type="text"
              id="expenseSearchInput"
              class="form-control"
              style="padding-left:36px; padding-right:36px; font-weight:600; font-size:13px;"
              placeholder="${_txt("Search expense title, category, notes...", "খরচের শিরোনাম, খাত বা নোট খুঁজুন...")}"
              value="${escapeAttr(window.App.expenseSearchQuery || '')}"
              oninput="window.App.expenseSearchQuery = this.value; App.setActivePage('expenses', 1); if(window.App.currentView==='expenses') renderExpenses(document.getElementById('viewContainer'));"
              autocomplete="off"
            />
            <span style="position:absolute; left:12px; top:11px; opacity:0.6;">🔍</span>
            ${window.App.expenseSearchQuery ? `
              <button type="button" class="icon-btn" style="position:absolute; right:4px; top:4px; width:32px; height:32px; border:none;" onclick="window.App.expenseSearchQuery=''; App.setActivePage('expenses', 1); renderExpenses(document.getElementById('viewContainer'));">✕</button>
            ` : ''}
          </div>
        </div>

        <!-- Category Horizontal Pills Filter -->
        <div class="filter-bar-wrapper" style="margin-bottom:12px;">
          <div class="filter-bar" style="gap:6px;">
            <button type="button" class="pill ${(!window.App.expenseCategoryFilter || window.App.expenseCategoryFilter === 'all') ? 'active' : ''}" onclick="window.App.expenseCategoryFilter='all'; App.setActivePage('expenses', 1); renderExpenses(document.getElementById('viewContainer'));">
              <span>🌟 ${_txt("All Categories", "সকল খাত")} (${expenses.length})</span>
            </button>
            ${categories.map(cat => `
              <button type="button" class="pill ${window.App.expenseCategoryFilter === cat ? 'active' : ''}" onclick="window.App.expenseCategoryFilter='${cat.replace(/'/g, "\\'")}'; App.setActivePage('expenses', 1); renderExpenses(document.getElementById('viewContainer'));">
                <span>🏷️ ${cat}</span>
              </button>
            `).join("")}
          </div>
        </div>

        ${filtered.length === 0 ? `
          <div class="empty-state">
            <p style="font-size:14px; font-weight:600;">${_txt("No expense records found", "কোনো খরচের রেকর্ড পাওয়া যায়নি")}</p>
            <button class="btn btn-sm btn-primary" style="margin-top:6px;" onclick="App.openAddExpenseModal()">+ ${_txt("Add New Expense", "নতুন খরচ লিখুন")}</button>
          </div>
        ` : `
          <div class="responsive-desktop-table table-container">
            <table>
              <thead>
                <tr>
                  <th>${t("date")}</th>
                  <th>${_txt("Expense Title", "খরচের শিরোনাম")}</th>
                  <th>${t("category")}</th>
                  <th>${t("payment_method")}</th>
                  <th style="text-align:right;">${t("amount")}</th>
                  <th>${t("notes")}</th>
                  <th style="text-align:right;">${_txt("Actions", "অ্যাকশন")}</th>
                </tr>
              </thead>
              <tbody>
                ${paginatedExpenses.map(e => `
                  <tr style="cursor:pointer;" onclick="App.openExpenseActionsModal('${e.id}')" title="${_txt("Click to view voucher / challan", "ভাউচার বা চালান দেখতে ক্লিক করুন")}">
                    <td style="font-size:12px; color:var(--text-muted);">${formatDate(e.createdAt || e.date)}</td>
                    <td style="font-weight:700;">${e.title}</td>
                    <td><span class="stat-badge bg-danger-lt c-danger">${escapeHtml(e.category || "General")}</span></td>
                    <td><span class="badge" style="font-size:11px;">${e.paymentMethod || "Cash"}</span></td>
                    <td style="text-align:right; font-weight:700; color:var(--danger); font-size:14px; font-family:monospace;">${formatMoney(e.amount)}</td>
                    <td style="font-size:12px; color:var(--text-muted);">${escapeHtml(e.notes || "-")}</td>
                    <td style="text-align:right; white-space:nowrap; display:flex; justify-content:flex-end; gap:6px;" onclick="event.stopPropagation();">
                      <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.openExpensePrintPreview('${e.id}')" title="${_txt("Print Voucher", "ভাউচার প্রিন্ট")}">🖨️ ${_txt("Voucher", "চালান")}</button>
                      <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.openEditExpenseModal('${e.id}')">✏️ ${_txt("Edit", "এডিট")}</button>
                      <button class="btn btn-xs btn-outline c-danger" onclick="event.stopPropagation(); App.deleteExpense('${e.id}')">🗑️</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>

          <!-- Enhanced Touch-Friendly Mobile Cards View -->
          <div class="responsive-mobile-list" style="gap:10px;">
            ${paginatedExpenses.map(e => `
              <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);">
                <div class="amc-header" style="align-items:flex-start; margin-bottom:8px;">
                  <div class="amc-header-left" style="gap:10px;">
                    <div class="amc-icon" style="width:44px; height:44px; border-radius:10px; background:var(--danger-lt); color:var(--danger); font-size:20px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                      💸
                    </div>
                    <div class="amc-title-box" style="min-width:0;">
                      <div class="amc-title" style="font-size:14.5px; font-weight:700; color:var(--text-main); margin-bottom:2px;">${e.title}</div>
                      <div class="amc-subtitle" style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <span class="stat-badge bg-danger-lt c-danger" style="font-size:10px; padding:1px 6px; font-weight:700;">${escapeHtml(e.category || "General")}</span>
                        <span>•</span>
                        <span>${formatDate(e.createdAt || e.date)}</span>
                        <span>•</span>
                        <span class="badge" style="font-size:11px; padding:1px 5px;">${e.paymentMethod || "Cash"}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div style="background:var(--danger-lt); border:1px solid rgba(239,68,68,0.25); border-radius:8px; padding:8px 12px; margin-bottom:6px; display:flex; justify-content:space-between; align-items:center;">
                  <span style="font-size:12px; font-weight:700; color:var(--danger);">${_txt("Expense Amount", "খরচের পরিমাণ")}:</span>
                  <span style="font-size:17px; font-weight:700; color:var(--danger); font-family:monospace;">${formatMoney(e.amount)}</span>
                </div>

                ${e.notes ? `<div style="font-size:11.5px; color:var(--text-muted); background:var(--bg-surface-alt); padding:6px 10px; border-radius:6px; margin-bottom:6px;">📝 ${escapeHtml(e.notes)}</div>` : ""}

                <div class="product-mobile-card-actions" style="grid-template-columns:repeat(2, 1fr); gap:6px;">
                  <button type="button" class="product-quick-btn" onclick="App.openEditExpenseModal('${e.id}')">
                    ✏️ ${_txt("Edit Expense", "এডিট করুন")}
                  </button>
                  <button type="button" class="product-quick-btn" style="color:var(--danger);" onclick="App.deleteExpense('${e.id}')">
                    🗑️ ${_txt("Delete", "মুছে ফেলুন")}
                  </button>
                </div>
              </div>
            `).join("")}
          </div>

          <div style="display:flex; justify-content:flex-end; margin-top:10px;">${renderPagination("expenses", totalFilteredCount)}</div>
        `}
      </div>

      <!-- Floating Action Button for Adding Expense -->
      <button type="button" class="product-fab-btn" style="background:var(--danger); box-shadow:0 2px 8px rgba(16,18,20,0.14);" onclick="App.openAddExpenseModal()" title="${_txt("Add Expense", "নতুন খরচ এন্ট্রি")}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        <span>${_txt("Add Expense", "নতুন খরচ")}</span>
      </button>
    `;
  }

  // VIEW 14: INCOME (অন্যান্য আয়)
  async function renderIncome(container) {
    const income = await dbGetAll("income");
    income.sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));
    const totalInc = income.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);

    const todayStr = new Date().toISOString().split("T")[0];
    const thisMonthPrefix = todayStr.substring(0, 7);

    const todayIncome = income.filter(i => (i.date || i.createdAt || "").startsWith(todayStr));
    const todayTotal = todayIncome.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);

    const monthIncome = income.filter(i => (i.date || i.createdAt || "").startsWith(thisMonthPrefix));
    const monthTotal = monthIncome.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);

    // Extract unique categories & top category
    const catMap = {};
    income.forEach(i => {
      const c = i.category || "General";
      catMap[c] = (catMap[c] || 0) + (parseFloat(i.amount) || 0);
    });
    const categories = Object.keys(catMap);
    const topCat = Object.entries(catMap).sort((a, b) => b[1] - a[1])[0] || ["-", 0];

    // Filter Logic
    if (!window.App.incomeCategoryFilter) window.App.incomeCategoryFilter = "all";
    let filtered = [...income];

    if (window.App.incomeCategoryFilter !== "all") {
      filtered = filtered.filter(i => (i.category || "General") === window.App.incomeCategoryFilter);
    }

    if (window.App.incomeSearchQuery) {
      const q = window.App.incomeSearchQuery.toLowerCase().trim();
      filtered = filtered.filter(i => 
        (i.title && i.title.toLowerCase().includes(q)) || 
        (i.notes && i.notes.toLowerCase().includes(q)) ||
        (i.category && i.category.toLowerCase().includes(q))
      );
    }

    const totalFilteredCount = filtered.length;
    const itemsPerPage = getItemsPerPage("income");
    const currentPage = getActivePage("income");
    const totalPages = Math.ceil(totalFilteredCount / itemsPerPage);
    const activePage = (currentPage > totalPages && totalPages > 0) ? totalPages : currentPage;
    if (activePage !== currentPage) {
      setActivePage("income", activePage);
    }
    const paginatedIncome = filtered.slice((activePage - 1) * itemsPerPage, activePage * itemsPerPage);

    container.innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <div class="card-header" style="align-items:center; flex-wrap:wrap; gap:10px;">
          <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span>${t("income")}</span>
            <span class="stat-badge bg-success-lt c-success" style="font-weight:700;">(${income.length})</span>
          </h2>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" onclick="App.openAddIncomeModal()">+ ${_txt("Add Income", "নতুন আয় এন্ট্রি")}</button>
          </div>
        </div>

        <!-- 4-KPI Overview Cards -->
        <div class="product-kpi-grid" style="margin-bottom:14px;">
          <div class="product-kpi-card" style="border-left: 4px solid var(--success);">
            <div class="product-kpi-label">💰 ${_txt("Today's Income", "আজকের অন্যান্য আয়")}</div>
            <div class="product-kpi-val" style="color:var(--success); font-family:monospace; font-size:15px;">${formatMoney(todayTotal)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${todayIncome.length} ${_txt("entries today", "টি আয় আজ")}</div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid #10b981;">
            <div class="product-kpi-label">📅 ${_txt("This Month's Income", "চলতি মাসের আয়")}</div>
            <div class="product-kpi-val" style="color:#10b981; font-family:monospace; font-size:15px;">${formatMoney(monthTotal)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${monthIncome.length} ${_txt("entries this month", "টি আয় এই মাসে")}</div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid var(--primary);">
            <div class="product-kpi-label">📊 ${_txt("All Time Total", "সর্বমোট অন্যান্য আয়")}</div>
            <div class="product-kpi-val" style="color:var(--primary); font-family:monospace; font-size:15px;">${formatMoney(totalInc)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${income.length} ${_txt("total records", "টি আয়ের রেকর্ড")}</div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid #475569;">
            <div class="product-kpi-label">🏷️ ${_txt("Top Income Sector", "প্রধান আয়ের খাত")}</div>
            <div class="product-kpi-val" style="color:#475569; font-size:14px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${topCat[0]}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${formatMoney(topCat[1])} ${_txt("total earned", "মোট আয়")}</div>
          </div>
        </div>

        <!-- Search & Filter Bar -->
        <div style="display:flex; gap:8px; margin-bottom:12px; flex-wrap:wrap;">
          <div style="position:relative; flex:1; min-width:200px;">
            <input
              type="text"
              id="incomeSearchInput"
              class="form-control"
              style="padding-left:36px; padding-right:36px; font-weight:600; font-size:13px;"
              placeholder="${_txt("Search income description, category, notes...", "আয়ের বিবরণ, খাত বা নোট খুঁজুন...")}"
              value="${escapeAttr(window.App.incomeSearchQuery || '')}"
              oninput="window.App.incomeSearchQuery = this.value; App.setActivePage('income', 1); if(window.App.currentView==='income') renderIncome(document.getElementById('viewContainer'));"
              autocomplete="off"
            />
            <span style="position:absolute; left:12px; top:11px; opacity:0.6;">🔍</span>
            ${window.App.incomeSearchQuery ? `
              <button type="button" class="icon-btn" style="position:absolute; right:4px; top:4px; width:32px; height:32px; border:none;" onclick="window.App.incomeSearchQuery=''; App.setActivePage('income', 1); renderIncome(document.getElementById('viewContainer'));">✕</button>
            ` : ''}
          </div>
        </div>

        <!-- Category Horizontal Pills Filter -->
        <div class="filter-bar-wrapper" style="margin-bottom:12px;">
          <div class="filter-bar" style="gap:6px;">
            <button type="button" class="pill ${(!window.App.incomeCategoryFilter || window.App.incomeCategoryFilter === 'all') ? 'active' : ''}" onclick="window.App.incomeCategoryFilter='all'; App.setActivePage('income', 1); renderIncome(document.getElementById('viewContainer'));">
              <span>🌟 ${_txt("All Categories", "সকল খাত")} (${income.length})</span>
            </button>
            ${categories.map(cat => `
              <button type="button" class="pill ${window.App.incomeCategoryFilter === cat ? 'active' : ''}" onclick="window.App.incomeCategoryFilter='${cat.replace(/'/g, "\\'")}'; App.setActivePage('income', 1); renderIncome(document.getElementById('viewContainer'));">
                <span>🏷️ ${cat}</span>
              </button>
            `).join("")}
          </div>
        </div>

        ${filtered.length === 0 ? `
          <div class="empty-state">
            <p style="font-size:14px; font-weight:600;">${_txt("No income records found", "কোনো আয়ের রেকর্ড পাওয়া যায়নি")}</p>
            <button class="btn btn-sm btn-primary" style="margin-top:6px;" onclick="App.openAddIncomeModal()">+ ${_txt("Add New Income", "নতুন আয় লিখুন")}</button>
          </div>
        ` : `
          <div class="responsive-desktop-table table-container">
            <table>
              <thead>
                <tr>
                  <th>${t("date")}</th>
                  <th>${_txt("Income Description", "আয়ের বিবরণ")}</th>
                  <th>${t("category")}</th>
                  <th>${t("payment_method")}</th>
                  <th style="text-align:right;">${t("amount")}</th>
                  <th>${t("notes")}</th>
                  <th style="text-align:right;">${_txt("Actions", "অ্যাকশন")}</th>
                </tr>
              </thead>
              <tbody>
                ${paginatedIncome.map(i => `
                  <tr style="cursor:pointer;" onclick="App.openIncomeActionsModal('${i.id}')" title="${_txt("Click to view voucher / challan", "ভাউচার বা চালান দেখতে ক্লিক করুন")}">
                    <td style="font-size:12px; color:var(--text-muted);">${formatDate(i.createdAt || i.date)}</td>
                    <td style="font-weight:700;">${i.title}</td>
                    <td><span class="stat-badge bg-success-lt c-success">${escapeHtml(i.category || "General")}</span></td>
                    <td><span class="badge" style="font-size:11px;">${i.paymentMethod || "Cash"}</span></td>
                    <td style="text-align:right; font-weight:700; color:var(--success); font-size:14px; font-family:monospace;">${formatMoney(i.amount)}</td>
                    <td style="font-size:12px; color:var(--text-muted);">${escapeHtml(i.notes || "-")}</td>
                    <td style="text-align:right; white-space:nowrap; display:flex; justify-content:flex-end; gap:6px;" onclick="event.stopPropagation();">
                      <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.openIncomePrintPreview('${i.id}')" title="${_txt("Print Voucher", "ভাউচার প্রিন্ট")}">📜 ${_txt("Voucher", "চালান")}</button>
                      <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.openEditIncomeModal('${i.id}')">✏️ ${_txt("Edit", "এডিট")}</button>
                      <button class="btn btn-xs btn-outline c-danger" onclick="event.stopPropagation(); App.deleteIncome('${i.id}')">🗑️</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>

          <!-- Enhanced Touch-Friendly Mobile Cards View -->
          <div class="responsive-mobile-list" style="gap:10px;">
            ${paginatedIncome.map(i => `
              <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);">
                <div class="amc-header" style="align-items:flex-start; margin-bottom:8px;">
                  <div class="amc-header-left" style="gap:10px;">
                    <div class="amc-icon" style="width:44px; height:44px; border-radius:10px; background:var(--success-lt); color:var(--success); font-size:20px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                      💰
                    </div>
                    <div class="amc-title-box" style="min-width:0;">
                      <div class="amc-title" style="font-size:14.5px; font-weight:700; color:var(--text-main); margin-bottom:2px;">${i.title}</div>
                      <div class="amc-subtitle" style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <span class="stat-badge bg-success-lt c-success" style="font-size:10px; padding:1px 6px; font-weight:700;">${escapeHtml(i.category || "General")}</span>
                        <span>•</span>
                        <span>${formatDate(i.createdAt || i.date)}</span>
                        <span>•</span>
                        <span class="badge" style="font-size:11px; padding:1px 5px;">${i.paymentMethod || "Cash"}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div style="background:var(--success-lt); border:1px solid rgba(16,185,129,0.25); border-radius:8px; padding:8px 12px; margin-bottom:6px; display:flex; justify-content:space-between; align-items:center;">
                  <span style="font-size:12px; font-weight:700; color:var(--success);">${_txt("Income Amount", "আয়ের পরিমাণ")}:</span>
                  <span style="font-size:17px; font-weight:700; color:var(--success); font-family:monospace;">${formatMoney(i.amount)}</span>
                </div>

                ${i.notes ? `<div style="font-size:11.5px; color:var(--text-muted); background:var(--bg-surface-alt); padding:6px 10px; border-radius:6px; margin-bottom:6px;">📝 ${escapeHtml(i.notes)}</div>` : ""}

                <div class="product-mobile-card-actions" style="grid-template-columns:repeat(2, 1fr); gap:6px;">
                  <button type="button" class="product-quick-btn" onclick="App.openEditIncomeModal('${i.id}')">
                    ✏️ ${_txt("Edit Income", "এডিট করুন")}
                  </button>
                  <button type="button" class="product-quick-btn" style="color:var(--danger);" onclick="App.deleteIncome('${i.id}')">
                    🗑️ ${_txt("Delete", "মুছে ফেলুন")}
                  </button>
                </div>
              </div>
            `).join("")}
          </div>

          <div style="display:flex; justify-content:flex-end; margin-top:10px;">${renderPagination("income", totalFilteredCount)}</div>
        `}
      </div>

      <!-- Floating Action Button for Adding Income -->
      <button type="button" class="product-fab-btn" style="background:var(--success); box-shadow:0 2px 8px rgba(16,18,20,0.14);" onclick="App.openAddIncomeModal()" title="${_txt("Add Income", "নতুন আয় এন্ট্রি")}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        <span>${_txt("Add Income", "নতুন আয়")}</span>
      </button>
    `;
  }

  // VIEW 15: INVOICES (চালান ও রসিদ)
  // VIEW 15: INVOICES (চালান ও রসিদ)
  async function renderInvoices(container) {
    if (!container) container = document.getElementById("viewContainer");
    if (!container) return;
    const isBn = ((window.App?.currentLang || "en") === "bn");

    // 1. Parallel fetch of all 20 operational & enterprise datasets
    const [
      salesRaw,
      invoicesRaw,
      purchases,
      expenses,
      income,
      customerPayments,
      supplierPayments,
      salesReturns,
      purchaseReturns,
      capital,
      vatEntries,
      bankTransactions,
      cashClosings,
      deliveries,
      quotations,
      purchaseOrders,
      staffPayroll,
      staffLoans,
      damageWriteOffs,
      chequeRegister,
      warrantyClaims,
      stockAudits
    ] = await Promise.all([
      dbGetAll("sales") || [],
      dbGetAll("invoices") || [],
      dbGetAll("purchases") || [],
      dbGetAll("expenses") || [],
      dbGetAll("income") || [],
      dbGetAll("customerPayments") || [],
      dbGetAll("supplierPayments") || [],
      dbGetAll("salesReturns") || [],
      dbGetAll("purchaseReturns") || [],
      dbGetAll("capital") || [],
      dbGetAll("vat_ledger") || [],
      dbGetAll("bankTransactions") || [],
      dbGetAll("cashClosings") || [],
      dbGetAll("deliveries") || [],
      dbGetAll("quotations") || [],
      dbGetAll("purchaseOrders") || [],
      dbGetAll("staffPayroll") || [],
      dbGetAll("staffLoans") || [],
      dbGetAll("damageWriteOffs") || [],
      dbGetAll("chequeRegister") || [],
      dbGetAll("warrantyClaims") || [],
      dbGetAll("stockAudits") || []
    ]);

    // Merge sales and invoices without duplicates
    const salesMap = new Map();
    [...(invoicesRaw || []), ...(salesRaw || [])].forEach(s => {
      if (!s) return;
      const key = String(s.invoiceNo || s.id || "");
      if (key) salesMap.set(key, s);
    });
    const sales = Array.from(salesMap.values());

    // Identify mirror expense/payment IDs that belong to primary enterprise vouchers to prevent double-counting
    const linkedExpenseIds = new Set();
    (staffPayroll || []).forEach(sp => {
      if (sp && sp.expenseId) linkedExpenseIds.add(String(sp.expenseId));
    });
    (damageWriteOffs || []).forEach(dmg => {
      if (dmg && dmg.id) linkedExpenseIds.add("EXP-" + String(dmg.id));
    });
    (stockAudits || []).forEach(aud => {
      if (aud && aud.expenseId) linkedExpenseIds.add(String(aud.expenseId));
    });

    const linkedChequePayIds = new Set();
    (chequeRegister || []).forEach(chq => {
      if (chq && chq._clearedPayId) linkedChequePayIds.add(String(chq._clearedPayId));
    });

    // 2. Normalize all 20 types of documents into a unified collection
    const allChallans = [];
    const makeHandlers = (docType, rawId) => {
      const safeId = String(rawId || "").replace(/'/g, "\\'");
      return {
        clickHandler: `App.openUnifiedChallanModal('${docType}', '${safeId}')`,
        printHandler: `App.printUnifiedChallan('${docType}', '${safeId}')`,
        waHandler: `App.shareUnifiedChallanWhatsApp('${docType}', '${safeId}')`,
        editHandler: `App.editUnifiedChallan('${docType}', '${safeId}')`,
        deleteHandler: `App.deleteUnifiedChallan('${docType}', '${safeId}')`
      };
    };

    // 1. Sales Invoices (🛒 বিক্রয় চালান)
    (sales || []).forEach(s => {
      const dt = s.createdAt || s.date || "";
      const grand = parseFloat(s.grandTotal ?? s.total ?? 0) || 0;
      const paid = parseFloat(s.paidAmount ?? s.paid ?? 0) || 0;
      const due = parseFloat(s.dueAmount ?? s.due ?? 0) || Math.max(0, grand - paid);
      const invNo = s.invoiceNo || s.id || "INV";
      const itemCount = (s.items && Array.isArray(s.items)) ? s.items.reduce((acc, it) => acc + (parseFloat(it.quantity ?? it.qty ?? 1) || 1), 0) : 1;

      allChallans.push({
        id: "SALE_" + invNo,
        rawId: invNo,
        refNo: invNo,
        docType: "sale",
        typeGroup: "sales",
        typeName: isBn ? "বিক্রয় চালান" : "Sales Invoice",
        icon: "🛒",
        badgeClass: "badge-primary",
        party: s.customerName || (isBn ? "সাধারণ ক্রেতা" : "Walk-in Customer"),
        partyPhone: (s.customerPhone && !s.customerPhone.includes('XXXX') && s.customerPhone !== 'undefined') ? s.customerPhone : "",
        partyLabel: isBn ? "ক্রেতা:" : "Customer:",
        date: dt,
        amount: grand,
        paid: paid,
        due: due,
        paymentMethod: s.paymentMethod || "Cash",
        isNonCash: false,
        notes: (s.items && s.items.length) ? `${s.items.length} ${isBn ? "আইটেম" : "items"} (${itemCount} ${isBn ? "পিস" : "pcs"})` : (s.notes || ""),
        raw: s,
        ...makeHandlers("sale", invNo)
      });
    });

    // 2. Purchase Bills (🚚 ক্রয় চালান)
    (purchases || []).forEach(p => {
      const dt = p.createdAt || p.date || "";
      const total = parseFloat(p.total ?? p.grandTotal ?? 0) || 0;
      const paid = parseFloat(p.paid ?? p.paidAmount ?? 0) || 0;
      const due = parseFloat(p.due ?? p.dueAmount ?? 0) || Math.max(0, total - paid);
      const purNo = p.referenceNo || p.id || "PUR";
      const itemCount = (p.items && Array.isArray(p.items)) ? p.items.reduce((acc, it) => acc + (parseFloat(it.quantity || it.qty) || 1), 0) : 1;

      allChallans.push({
        id: "PUR_" + p.id,
        rawId: p.id,
        refNo: purNo,
        docType: "purchase",
        typeGroup: "purchases",
        typeName: isBn ? "ক্রয় চালান" : "Purchase Bill",
        icon: "🚚",
        badgeClass: "badge-info",
        party: p.supplierName || (isBn ? "মহাজন / সাপ্লায়ার" : "Supplier"),
        partyPhone: (p.supplierPhone && !p.supplierPhone.includes('XXXX') && p.supplierPhone !== 'undefined') ? p.supplierPhone : "",
        partyLabel: isBn ? "সাপ্লায়ার:" : "Supplier:",
        date: dt,
        amount: total,
        paid: paid,
        due: due,
        paymentMethod: p.paymentMethod || "Cash",
        isNonCash: false,
        notes: (p.items && p.items.length) ? `${p.items.length} ${isBn ? "আইটেম" : "items"} (${itemCount} ${isBn ? "পিস" : "pcs"})` : (p.notes || ""),
        raw: p,
        ...makeHandlers("purchase", p.id)
      });
    });

    // 3. Shop Expenses (💸 ডেবিট ভাউচার)
    (expenses || []).forEach(e => {
      if (!e || !e.id) return;
      // Skip mirror expenses already represented by Payroll or Damage Write-Off primary vouchers
      if (linkedExpenseIds.has(String(e.id))) return;
      const dt = e.createdAt || e.date || "";
      const amt = parseFloat(e.amount) || 0;
      const isNonCashExp = (e.paymentMethod === "Non-Cash" || e.paymentMethod === "Stock Write-Off" || String(e.id).startsWith("EXP-DEP-") || String(e.id).startsWith("EXP-AUD-") || String(e.id).startsWith("EXP-DMG-"));
      allChallans.push({
        id: "EXP_" + e.id,
        rawId: e.id,
        refNo: e.id,
        docType: "expense",
        typeGroup: "expenses",
        typeName: isBn ? "খরচ ভাউচার" : "Expense Debit Voucher",
        icon: "💸",
        badgeClass: "badge-danger",
        party: e.title || e.category || (isBn ? "দোকান খরচ" : "Shop Expense"),
        partyPhone: "",
        partyLabel: isBn ? "খাত:" : "Category:",
        date: dt,
        amount: amt,
        paid: isNonCashExp ? 0 : amt,
        due: 0,
        paymentMethod: e.paymentMethod || "Cash",
        isNonCash: isNonCashExp,
        notes: `${e.category || (isBn ? "সাধারণ" : "General")}${(e.notes || e.note) ? " - " + (e.notes || e.note) : ""}`,
        raw: e,
        ...makeHandlers("expense", e.id)
      });
    });

    // 4. Other Income (💰 ক্রেডিট ভাউচার)
    (income || []).forEach(inc => {
      if (!inc || !inc.id) return;
      const dt = inc.createdAt || inc.date || "";
      const amt = parseFloat(inc.amount) || 0;
      allChallans.push({
        id: "INC_" + inc.id,
        rawId: inc.id,
        refNo: inc.id,
        docType: "income",
        typeGroup: "income",
        typeName: isBn ? "আয় ভাউচার" : "Income Credit Voucher",
        icon: "💰",
        badgeClass: "badge-success",
        party: inc.title || inc.source || inc.category || (isBn ? "অন্যান্য আয়" : "Other Income"),
        partyPhone: "",
        partyLabel: isBn ? "উৎস:" : "Source:",
        date: dt,
        amount: amt,
        paid: amt,
        due: 0,
        paymentMethod: inc.paymentMethod || "Cash",
        isNonCash: false,
        notes: `${inc.category || (isBn ? "সাধারণ" : "General")}${(inc.notes || inc.note) ? " - " + (inc.notes || inc.note) : ""}`,
        raw: inc,
        ...makeHandlers("income", inc.id)
      });
    });

    // 5. Customer Due Collections (👤 কাস্টমার রসিদ)
    (customerPayments || []).forEach(cp => {
      if (!cp || !cp.id) return;
      const dt = cp.createdAt || cp.date || "";
      const amt = parseFloat(cp.amount) || 0;
      const isFromCheque = linkedChequePayIds.has(String(cp.id)) || String(cp.id).startsWith("CPAY-CHQ-");
      allChallans.push({
        id: "CP_" + cp.id,
        rawId: cp.id,
        refNo: cp.receiptNo || cp.id,
        docType: "customer_payment",
        typeGroup: "customer_receipts",
        typeName: isBn ? "কাস্টমার আদায় রসিদ" : "Customer Money Receipt",
        icon: "👤",
        badgeClass: "badge-primary",
        party: cp.customerName || (isBn ? "কাস্টমার" : "Customer"),
        partyPhone: cp.customerPhone || "",
        partyLabel: isBn ? "কাস্টমার:" : "Customer:",
        date: dt,
        amount: amt,
        paid: amt,
        due: 0,
        paymentMethod: cp.paymentMethod || "Cash",
        isNonCash: isFromCheque, // avoid double-counting if cheque is also listed
        notes: cp.notes || (isBn ? "বকেয়া আদায় মানি রিসিট" : "Due recovery receipt"),
        raw: cp,
        ...makeHandlers("customer_payment", cp.id)
      });
    });

    // 6. Supplier Due Payments (🏭 মহাজন পরিশোধ রসিদ)
    (supplierPayments || []).forEach(sp => {
      if (!sp || !sp.id) return;
      const dt = sp.createdAt || sp.date || "";
      const amt = parseFloat(sp.amount) || 0;
      const isFromCheque = linkedChequePayIds.has(String(sp.id)) || String(sp.id).startsWith("SPAY-CHQ-");
      allChallans.push({
        id: "SP_" + sp.id,
        rawId: sp.id,
        refNo: sp.receiptNo || sp.id,
        docType: "supplier_payment",
        typeGroup: "supplier_payments",
        typeName: isBn ? "মহাজন পরিশোধ রসিদ" : "Supplier Payment Voucher",
        icon: "🏭",
        badgeClass: "badge-warning",
        party: sp.supplierName || (isBn ? "মহাজন / সাপ্লায়ার" : "Supplier"),
        partyPhone: sp.supplierPhone || "",
        partyLabel: isBn ? "মহাজন:" : "Supplier:",
        date: dt,
        amount: amt,
        paid: amt,
        due: 0,
        paymentMethod: sp.paymentMethod || "Cash",
        isNonCash: isFromCheque,
        notes: sp.notes || (isBn ? "মহাজন দেনা পরিশোধ ভাউচার" : "Supplier due payment voucher"),
        raw: sp,
        ...makeHandlers("supplier_payment", sp.id)
      });
    });

    // 7. Sales Returns (↩️ বিক্রয় ফেরত মেমো)
    (salesReturns || []).forEach(sr => {
      if (!sr || !sr.id) return;
      const dt = sr.createdAt || sr.date || "";
      const amt = parseFloat(sr.totalReturnAmount ?? sr.total ?? 0) || 0;
      const ref = sr.returnNo || sr.id || "SR";
      const isDueAdj = (sr.refundMethod === "due_deduction" || sr.refundMethod === "Due");
      allChallans.push({
        id: "SR_" + sr.id,
        rawId: sr.id,
        refNo: ref,
        docType: "sales_return",
        typeGroup: "returns",
        typeName: isBn ? "বিক্রয় ফেরত মেমো" : "Sales Return Slip",
        icon: "↩️",
        badgeClass: "badge-danger",
        party: sr.customerName || (isBn ? "ক্রেতা" : "Customer"),
        partyPhone: sr.customerPhone || "",
        partyLabel: isBn ? "ক্রেতা:" : "Customer:",
        date: dt,
        amount: amt,
        paid: isDueAdj ? 0 : amt,
        due: 0,
        paymentMethod: sr.refundMethod || "Cash Refund",
        isNonCash: isDueAdj,
        notes: `${isBn ? "ইনভয়েস:" : "Invoice:"} #${sr.invoiceNo || "-"} | ${sr.reason || (isBn ? "পণ্য ফেরত" : "Return")}`,
        raw: sr,
        ...makeHandlers("sales_return", sr.id)
      });
    });

    // 8. Purchase Returns (📦 ক্রয় ফেরত চালান)
    (purchaseReturns || []).forEach(pr => {
      if (!pr || !pr.id) return;
      const dt = pr.createdAt || pr.date || "";
      const amt = parseFloat(pr.totalReturnAmount ?? pr.total ?? 0) || 0;
      const ref = pr.returnNo || pr.id || "PR";
      const isDueAdj = (pr.refundMethod === "due_deduction" || pr.refundMethod === "Balance Adjust");
      allChallans.push({
        id: "PR_" + pr.id,
        rawId: pr.id,
        refNo: ref,
        docType: "purchase_return",
        typeGroup: "returns",
        typeName: isBn ? "ক্রয় ফেরত চালান" : "Purchase Return Slip",
        icon: "📦",
        badgeClass: "badge-warning",
        party: pr.supplierName || (isBn ? "মহাজন" : "Supplier"),
        partyPhone: pr.supplierPhone || "",
        partyLabel: isBn ? "মহাজন:" : "Supplier:",
        date: dt,
        amount: amt,
        paid: isDueAdj ? 0 : amt,
        due: 0,
        paymentMethod: pr.refundMethod || "Balance Adjust",
        isNonCash: isDueAdj,
        notes: `${isBn ? "চালান:" : "Ref:"} #${pr.purchaseRef || pr.purchaseId || "-"} | ${pr.reason || (isBn ? "পণ্য ফেরত" : "Return")}`,
        raw: pr,
        ...makeHandlers("purchase_return", pr.id)
      });
    });

    // 9. Capital & Drawings (💼 মূলধন ও উত্তোলন ভাউচার)
    (capital || []).forEach(c => {
      if (!c || !c.id) return;
      const dt = c.createdAt || c.date || "";
      const amt = parseFloat(c.amount) || 0;
      const isDrawing = (c.type === "Drawing" || c.type === "Drawings");
      allChallans.push({
        id: "CAP_" + c.id,
        rawId: c.id,
        refNo: c.id,
        docType: "capital",
        typeGroup: "capital",
        typeName: isDrawing ? (isBn ? "ব্যক্তিগত উত্তোলন" : "Owner Drawings") : (isBn ? "মূলধন বিনিয়োগ" : "Capital In"),
        icon: "💼",
        badgeClass: isDrawing ? "badge-danger" : "badge-success",
        party: c.investorName || (isBn ? "ব্যবসায়ের মালিক" : "Business Owner"),
        partyPhone: "",
        partyLabel: isBn ? "মালিক:" : "Owner:",
        date: dt,
        amount: amt,
        paid: amt,
        due: 0,
        paymentMethod: c.paymentMethod || "Cash",
        isNonCash: false,
        notes: c.notes || (isDrawing ? (isBn ? "মালিকের ব্যক্তিগত নগদ উত্তোলন" : "Owner drawings") : (isBn ? "ব্যবসায়ের মূলধন বিনিয়োগ" : "Capital investment")),
        raw: c,
        ...makeHandlers("capital", c.id)
      });
    });

    // 10. VAT Treasury Challans (🏛️ সরকারি ভ্যাট চালান)
    (vatEntries || []).forEach(v => {
      if (!v || !v.id) return;
      const dt = v.date || v.createdAt || "";
      const amt = parseFloat(v.taxAmount) || 0;
      if (v.type === "payment" && amt > 0) {
        allChallans.push({
          id: "VAT_" + v.id,
          rawId: v.id,
          refNo: v.challanNo ? `VAT-${v.challanNo}` : v.id,
          docType: "vat",
          typeGroup: "vat_bank",
          typeName: isBn ? "ট্রেজারি ভ্যাট চালান" : "Govt VAT Challan",
          icon: "🏛️",
          badgeClass: "badge-warning",
          party: v.partyName || (isBn ? "জাতীয় রাজস্ব বোর্ড (NBR)" : "NBR Treasury"),
          partyPhone: "",
          partyLabel: isBn ? "প্রতিষ্ঠান:" : "Authority:",
          date: dt,
          amount: amt,
          paid: amt,
          due: 0,
          paymentMethod: v.paymentMethod || "Bank/Treasury",
          isNonCash: false,
          notes: v.note || (isBn ? "ট্রেজারি চালানে সরকারি ভ্যাট পরিশোধ" : "VAT deposit via treasury challan"),
          raw: v,
          ...makeHandlers("vat", v.id)
        });
      }
    });

    // 11. Bank & Wallet Transfers (🏦 ব্যাংক লেনদেন স্লিপ)
    (bankTransactions || []).forEach(bt => {
      if (!bt || !bt.id) return;
      const dt = bt.createdAt || bt.date || "";
      const amt = parseFloat(bt.amount) || 0;
      allChallans.push({
        id: "BT_" + bt.id,
        rawId: bt.id,
        refNo: bt.refNo || bt.chequeNo || bt.id,
        docType: "bank",
        typeGroup: "vat_bank",
        typeName: (bt.type === "Deposit" ? (isBn ? "ব্যাংক জমা স্লিপ" : "Bank Deposit") : (isBn ? "ব্যাংক উত্তোলন স্লিপ" : "Bank Withdrawal")),
        icon: "🏦",
        badgeClass: bt.type === "Deposit" ? "badge-success" : "badge-danger",
        party: bt.bankName || (isBn ? "ব্যাংক অ্যাকাউন্ট" : "Bank Account"),
        partyPhone: "",
        partyLabel: isBn ? "অ্যাকাউন্ট:" : "Account:",
        date: dt,
        amount: amt,
        paid: amt,
        due: 0,
        paymentMethod: bt.source || "Bank/Transfer",
        isNonCash: true, // internal cash<->bank transfer or mirror of operational tx
        notes: bt.description || bt.note || "",
        raw: bt,
        ...makeHandlers("bank", bt.id)
      });
    });

    // 12. Daily Cash Closings (📑 ক্যাশ ক্লোজিং চালান)
    (cashClosings || []).forEach(cc => {
      if (!cc) return;
      const dt = cc.date || cc.createdAt || "";
      const actual = parseFloat(cc.actualCash ?? cc.closingCash ?? cc.countedCash ?? 0) || 0;
      const ccKey = cc.id || dt;
      allChallans.push({
        id: "CC_" + ccKey,
        rawId: dt || ccKey,
        refNo: cc.id || ("CC-" + dt),
        docType: "closing",
        typeGroup: "closing",
        typeName: isBn ? "ক্যাশ ক্লোজিং শিট" : "Cash Closing Statement",
        icon: "📑",
        badgeClass: "badge-primary",
        party: cc.closedBy || cc.closedByName || (isBn ? "ক্যাশিয়ার / ম্যানেজার" : "Cashier / Manager"),
        partyPhone: "",
        partyLabel: isBn ? "ক্লোজিং কর্তা:" : "Closed By:",
        date: cc.closedAt || dt,
        amount: actual,
        paid: actual,
        due: 0,
        paymentMethod: "Cash Drawer",
        isNonCash: true,
        notes: `${isBn ? "সমাপনী ক্যাশ:" : "Closing Cash:"} ${formatMoney(actual)}${cc.cashDrop ? ` | ${isBn ? "ক্যাশ ড্রপ:" : "Drop:"} ${formatMoney(cc.cashDrop)}` : ""}`,
        raw: cc,
        ...makeHandlers("closing", dt || ccKey)
      });
    });

    // 13. Courier & Home Delivery Challans (📦 ডেলিভারি ও কুরিয়ার চালান)
    (deliveries || []).forEach(d => {
      if (!d || !d.id) return;
      const dt = d.createdAt || d.updatedAt || "";
      const cod = parseFloat(d.codAmount) || 0;
      const fee = parseFloat(d.deliveryCharge) || 0;
      const totalVal = cod > 0 ? cod : fee;
      const isDelivered = d.status === "Delivered";
      allChallans.push({
        id: "DLV_" + d.id,
        rawId: d.id,
        refNo: d.trackingId || d.id,
        docType: "delivery",
        typeGroup: "deliveries",
        typeName: isBn ? "কুরিয়ার ও ডেলিভারি চালান" : "Delivery Challan",
        icon: "📦",
        badgeClass: isDelivered ? "badge-success" : d.status === "Returned" ? "badge-danger" : "badge-info",
        party: d.customerName || (isBn ? "প্রাপক কাস্টমার" : "Recipient"),
        partyPhone: d.customerPhone || "",
        partyLabel: isBn ? "প্রাপক:" : "Recipient:",
        date: dt,
        amount: totalVal,
        paid: isDelivered ? cod : 0,
        due: (!isDelivered && d.status !== "Returned") ? cod : 0,
        paymentMethod: d.courierName || "Courier",
        isNonCash: true,
        notes: `${isBn ? "ইনভয়েস:" : "Inv:"} #${d.invoiceNo || "-"} | ${d.courierName || "Courier"} (${d.status || "Pending"}) | ${isBn ? "চার্জ:" : "Fee:"} ${formatMoney(fee)}`,
        raw: d,
        ...makeHandlers("delivery", d.id)
      });
    });

    // 14. Price Quotations / Estimates (📝 প্রাইস কোটেশন / দরপত্র)
    (quotations || []).forEach(q => {
      if (!q || !q.id) return;
      const dt = q.createdAt || q.date || "";
      const net = parseFloat(q.netTotal ?? q.subTotal ?? 0) || 0;
      const itemCnt = (q.items && Array.isArray(q.items)) ? q.items.length : 0;
      allChallans.push({
        id: "QTN_" + q.id,
        rawId: q.id,
        refNo: q.id,
        docType: "quotation",
        typeGroup: "quotations",
        typeName: isBn ? "প্রাইস কোটেশন (দরপত্র)" : "Price Quotation",
        icon: "📝",
        badgeClass: q.status === "Converted" ? "badge-success" : "badge-info",
        party: q.customerName || (isBn ? "সম্ভাব্য ক্রেতা" : "Prospective Customer"),
        partyPhone: q.customerPhone || "",
        partyLabel: isBn ? "গ্রাহক:" : "Customer:",
        date: dt,
        amount: net,
        paid: 0,
        due: 0,
        paymentMethod: "Proforma / Estimate",
        isNonCash: true,
        notes: `${itemCnt} ${isBn ? "আইটেম" : "items"} | ${q.status === "Converted" ? (isBn ? "✅ বিক্রয়ে রূপান্তরিত" : "Converted") : (isBn ? "⏳ অপেক্ষমাণ দরপত্র" : "Pending Estimate")}${q.validUntil ? ` (${isBn ? "মেয়াদ:" : "Valid:"} ${q.validUntil})` : ""}`,
        raw: q,
        ...makeHandlers("quotation", q.id)
      });
    });

    // 15. Supplier Purchase Orders - PO (📋 ক্রয় অর্ডার / চাহিদাপত্র)
    (purchaseOrders || []).forEach(po => {
      if (!po || !po.id) return;
      const dt = po.createdAt || po.date || "";
      const tot = parseFloat(po.totalCost ?? po.totalAmount ?? 0) || 0;
      const itemCnt = (po.items && Array.isArray(po.items)) ? po.items.length : 0;
      allChallans.push({
        id: "PO_" + po.id,
        rawId: po.id,
        refNo: po.id,
        docType: "po",
        typeGroup: "po",
        typeName: isBn ? "ক্রয় অর্ডার (PO)" : "Purchase Order (PO)",
        icon: "📋",
        badgeClass: po.status === "Received" ? "badge-success" : "badge-warning",
        party: po.supplierName || (isBn ? "মহাজন / সাপ্লায়ার" : "Supplier"),
        partyPhone: po.supplierPhone || "",
        partyLabel: isBn ? "মহাজন:" : "Supplier:",
        date: dt,
        amount: tot,
        paid: 0,
        due: 0,
        paymentMethod: "Purchase Order",
        isNonCash: true,
        notes: `${itemCnt} ${isBn ? "আইটেম" : "items"} | ${po.status === "Received" ? (isBn ? "✅ স্টকে গৃহীত" : "Received") : (isBn ? "🚚 অর্ডারকৃত" : "Ordered")}${po.expectedDate ? ` (${isBn ? "সম্ভাব্য তারিখ:" : "ETA:"} ${po.expectedDate})` : ""}`,
        raw: po,
        ...makeHandlers("po", po.id)
      });
    });

    // 16A. Staff Payroll Slips (👥 স্টাফ বেতন ও অগ্রিম স্লিপ)
    (staffPayroll || []).forEach(sp => {
      if (!sp || !sp.id) return;
      const dt = sp.createdAt || sp.date || "";
      const amt = parseFloat(sp.amount) || 0;
      allChallans.push({
        id: "PAY_" + sp.id,
        rawId: sp.id,
        refNo: sp.id,
        docType: "payroll",
        typeGroup: "payroll",
        typeName: isBn ? "স্টাফ পে-স্লিপ (বেতন)" : "Staff Payslip",
        icon: "👥",
        badgeClass: "badge-danger",
        party: sp.staffName || (isBn ? "স্টাফ" : "Staff Member"),
        partyPhone: "",
        partyLabel: isBn ? "স্টাফ:" : "Staff:",
        date: dt,
        amount: amt,
        paid: amt,
        due: 0,
        paymentMethod: sp.paymentMethod || "Cash",
        isNonCash: false,
        notes: `${sp.payType || "Salary"} (${sp.month || "-"})${sp.notes ? " — " + sp.notes : ""}`,
        raw: sp,
        ...makeHandlers("payroll", sp.id)
      });
    });

    // 16B. Staff Loan Vouchers (🏦 স্টাফ লোন ও কিস্তি ভাউচার)
    (staffLoans || []).forEach(ln => {
      if (!ln || !ln.id) return;
      const dt = ln.createdAt || ln.date || "";
      const amt = parseFloat(ln.loanAmount) || 0;
      const rem = parseFloat(ln.remainingBalance) || 0;
      const recovered = Math.max(0, roundMoney(amt - rem));
      allChallans.push({
        id: "SLN_" + ln.id,
        rawId: ln.id,
        refNo: ln.id,
        docType: "staff_loan",
        typeGroup: "payroll",
        typeName: isBn ? "স্টাফ লোন ভাউচার" : "Staff Loan Voucher",
        icon: "🏦",
        badgeClass: "badge-warning",
        party: ln.staffName || (isBn ? "স্টাফ" : "Staff Member"),
        partyPhone: "",
        partyLabel: isBn ? "স্টাফ:" : "Staff:",
        date: dt,
        amount: amt,
        paid: amt,
        due: rem,
        paymentMethod: ln.paymentMethod || "Cash",
        isNonCash: false,
        notes: `${isBn ? "মাসিক কিস্তি:" : "Monthly EMI:"} ${formatMoney(ln.monthlyEmi || 0)} | ${isBn ? "আদায়কৃত:" : "Recovered:"} ${formatMoney(recovered)} | ${isBn ? "অবশিষ্ট ঋণ:" : "Remaining:"} ${formatMoney(rem)}`,
        raw: ln,
        ...makeHandlers("staff_loan", ln.id)
      });
    });

    // 17. Damage, Waste & Write-Off Vouchers (⚖️ ড্যামেজ রাইট-অফ ভাউচার)
    (damageWriteOffs || []).forEach(dmg => {
      if (!dmg || !dmg.id) return;
      const dt = dmg.createdAt || dmg.date || "";
      const loss = parseFloat(dmg.totalLoss) || 0;
      allChallans.push({
        id: "DMG_" + dmg.id,
        rawId: dmg.id,
        refNo: dmg.id,
        docType: "damage",
        typeGroup: "damage",
        typeName: isBn ? "ড্যামেজ রাইট-অফ ভাউচার" : "Damage Write-Off",
        icon: "⚖️",
        badgeClass: "badge-danger",
        party: dmg.productName || (isBn ? "পণ্য" : "Product"),
        partyPhone: "",
        partyLabel: isBn ? "পণ্য:" : "Product:",
        date: dt,
        amount: loss,
        paid: 0,
        due: 0,
        paymentMethod: "Stock Write-Off",
        isNonCash: true,
        notes: `-${dmg.quantity || 0} ${dmg.unit || "pcs"} × ${formatMoney(dmg.unitCost || 0)} | ${dmg.reasonCategory || "Damage"}${dmg.notes ? " — " + dmg.notes : ""}`,
        raw: dmg,
        ...makeHandlers("damage", dmg.id)
      });
    });

    // 18. Cheque & PDC Clearing Vouchers (💳 চেক ও PDC স্লিপ)
    (chequeRegister || []).forEach(chq => {
      if (!chq || !chq.id) return;
      const dt = chq.createdAt || chq.maturityDate || "";
      const amt = parseFloat(chq.amount) || 0;
      const isCleared = chq.status === "Cleared";
      const isRec = chq.chequeType === "Receivable";
      allChallans.push({
        id: "CHQ_" + chq.id,
        rawId: chq.id,
        refNo: chq.chequeNumber ? `CHQ-${chq.chequeNumber}` : chq.id,
        docType: "cheque",
        typeGroup: "cheque",
        typeName: isRec ? (isBn ? "প্রাপ্য চেক (PDC)" : "Receivable Cheque") : (isBn ? "প্রদেয় চেক (PDC)" : "Payable Cheque"),
        icon: "💳",
        badgeClass: isCleared ? "badge-success" : chq.status === "Bounced" ? "badge-danger" : "badge-warning",
        party: chq.partyName || (isRec ? (isBn ? "কাস্টমার" : "Customer") : (isBn ? "মহাজন" : "Supplier")),
        partyPhone: "",
        partyLabel: isBn ? "পার্টি:" : "Party:",
        date: dt,
        amount: amt,
        paid: isCleared ? amt : 0,
        due: !isCleared ? amt : 0,
        paymentMethod: `${chq.issuerBankName || "Bank"} (${chq.status || "Pending"})`,
        isNonCash: !isCleared,
        notes: `${isBn ? "চেক নং:" : "Cheque #:"} ${chq.chequeNumber || "-"} | ${isBn ? "মেয়াদ:" : "Maturity:"} ${formatDate(chq.maturityDate)} | ${isBn ? "স্ট্যাটাস:" : "Status:"} ${chq.status || "Pending"}`,
        raw: chq,
        ...makeHandlers("cheque", chq.id)
      });
    });

    // 19. Warranty & Service Job Cards / Tokens (🛡️ ওয়ারেন্টি ও সার্ভিস টোকেন)
    (warrantyClaims || []).forEach(wc => {
      if (!wc || !wc.id) return;
      const dt = wc.createdAt || wc.updatedAt || "";
      const fee = parseFloat(wc.serviceChargePaid) || 0;
      allChallans.push({
        id: "WCLM_" + wc.id,
        rawId: wc.id,
        refNo: wc.id,
        docType: "warranty",
        typeGroup: "warranty",
        typeName: isBn ? "ওয়ারেন্টি ও সার্ভিস টোকেন" : "Warranty Service Token",
        icon: "🛡️",
        badgeClass: wc.status === "Delivered to Customer" ? "badge-success" : "badge-info",
        party: wc.customerName || (isBn ? "গ্রাহক" : "Customer"),
        partyPhone: wc.customerPhone || "",
        partyLabel: isBn ? "গ্রাহক:" : "Customer:",
        date: dt,
        amount: fee,
        paid: fee,
        due: 0,
        paymentMethod: fee > 0 ? "Service Fee" : "Free Warranty",
        isNonCash: true, // fee if any is already in income store
        notes: `📦 ${wc.itemName || "-"} (S/N: ${wc.serialNumber || "N/A"}) | ${wc.status || "Received"} | ${wc.issueNote || ""}`,
        raw: wc,
        ...makeHandlers("warranty", wc.id)
      });
    });

    // 20. Physical Stock Audit Reconciliation Sheets (🔍 স্টক অডিট শিট)
    (stockAudits || []).forEach(aud => {
      if (!aud || !aud.id) return;
      const dt = aud.date || aud.createdAt || "";
      const loss = parseFloat(aud.totalLossValue) || 0;
      const gain = parseFloat(aud.totalGainValue) || 0;
      const netVal = loss > 0 ? loss : gain;
      const adjCnt = (aud.adjustments && Array.isArray(aud.adjustments)) ? aud.adjustments.length : 0;
      allChallans.push({
        id: "AUD_" + aud.id,
        rawId: aud.id,
        refNo: aud.id,
        docType: "audit",
        typeGroup: "audit",
        typeName: isBn ? "ফিজিক্যাল স্টক অডিট শিট" : "Physical Stock Audit",
        icon: "🔍",
        badgeClass: loss > gain ? "badge-danger" : "badge-success",
        party: isBn ? `স্টক অডিট (${adjCnt} টি পণ্য সমন্বয়)` : `Stock Audit (${adjCnt} items)`,
        partyPhone: "",
        partyLabel: isBn ? "অডিট:" : "Audit:",
        date: dt,
        amount: netVal,
        paid: 0,
        due: 0,
        paymentMethod: "Stock Reconciliation",
        isNonCash: true,
        notes: `${isBn ? "সমন্বিত পণ্য:" : "Adjusted:"} ${adjCnt} টি | ${isBn ? "ঘাটতি (Loss):" : "Loss:"} ${formatMoney(loss)} | ${isBn ? "অতিরিক্ত (Gain):" : "Gain:"} ${formatMoney(gain)}`,
        raw: aud,
        ...makeHandlers("audit", aud.id)
      });
    });

    // 3. Category count aggregation for Top Filter Pills (All 19 Category Filters)
    const counts = {
      all: allChallans.length,
      sales: allChallans.filter(c => c.typeGroup === "sales").length,
      purchases: allChallans.filter(c => c.typeGroup === "purchases").length,
      deliveries: allChallans.filter(c => c.typeGroup === "deliveries").length,
      quotations: allChallans.filter(c => c.typeGroup === "quotations").length,
      po: allChallans.filter(c => c.typeGroup === "po").length,
      expenses: allChallans.filter(c => c.typeGroup === "expenses").length,
      income: allChallans.filter(c => c.typeGroup === "income").length,
      customer_receipts: allChallans.filter(c => c.typeGroup === "customer_receipts").length,
      supplier_payments: allChallans.filter(c => c.typeGroup === "supplier_payments").length,
      returns: allChallans.filter(c => c.typeGroup === "returns").length,
      payroll: allChallans.filter(c => c.typeGroup === "payroll").length,
      damage: allChallans.filter(c => c.typeGroup === "damage").length,
      cheque: allChallans.filter(c => c.typeGroup === "cheque").length,
      warranty: allChallans.filter(c => c.typeGroup === "warranty").length,
      audit: allChallans.filter(c => c.typeGroup === "audit").length,
      capital: allChallans.filter(c => c.typeGroup === "capital").length,
      vat_bank: allChallans.filter(c => c.typeGroup === "vat_bank").length,
      closing: allChallans.filter(c => c.typeGroup === "closing").length
    };

    // 4. Filtering Logic (supports single & multi-select challan categories)
    if (!window.App.challanCategoryFilter) window.App.challanCategoryFilter = "all";
    const selectedChallanCats = (Array.isArray(window.App.challanCategoryFilters) && window.App.challanCategoryFilters.length > 0)
      ? window.App.challanCategoryFilters
      : [window.App.challanCategoryFilter];
    if (!window.App.challanDateRange) window.App.challanDateRange = "all";
    if (!window.App.challanPaymentMethodFilter) window.App.challanPaymentMethodFilter = "all";
    if (!window.App.challanSortBy) window.App.challanSortBy = "newest";

    let filtered = [...allChallans];

    // Filter by Type / Category Multi-Select
    if (!selectedChallanCats.includes("all")) {
      filtered = filtered.filter(c => selectedChallanCats.includes(c.typeGroup));
    }

    // Filter by Date Range
    if (window.App.challanDateRange && window.App.challanDateRange !== "all") {
      const now = new Date();
      let startDate = new Date();
      let endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

      if (window.App.challanDateRange === "today") {
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
      } else if (window.App.challanDateRange === "yesterday") {
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0);
        endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59);
      } else if (window.App.challanDateRange === "this_week") {
        const day = now.getDay();
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day, 0, 0, 0);
      } else if (window.App.challanDateRange === "this_month") {
        startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
      } else if (window.App.challanDateRange === "last_month") {
        startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0);
        endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
      } else if (window.App.challanDateRange === "this_year") {
        startDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0);
      } else if (window.App.challanDateRange === "custom") {
        const startStr = window.App.challanCustomStart || new Date().toISOString().split("T")[0];
        const endStr = window.App.challanCustomEnd || new Date().toISOString().split("T")[0];
        startDate = new Date(startStr + "T00:00:00");
        endDate = new Date(endStr + "T23:59:59");
      }

      filtered = filtered.filter(c => {
        if (!c.date) return false;
        const d = new Date(c.date);
        return d >= startDate && d <= endDate;
      });
    }

    // Search Query Filter
    if (window.App.challanSearchQuery) {
      const q = window.App.challanSearchQuery.toLowerCase().trim();
      filtered = filtered.filter(c =>
        (c.refNo && c.refNo.toString().toLowerCase().includes(q)) ||
        (c.party && c.party.toLowerCase().includes(q)) ||
        (c.partyPhone && c.partyPhone.toLowerCase().includes(q)) ||
        (c.typeName && c.typeName.toLowerCase().includes(q)) ||
        (c.notes && c.notes.toLowerCase().includes(q)) ||
        (c.paymentMethod && c.paymentMethod.toLowerCase().includes(q)) ||
        (c.amount && c.amount.toString().includes(q))
      );
    }

    // Payment Method Filter (Cash, Bank, MFS, due, non_cash)
    if (window.App.challanPaymentMethodFilter && window.App.challanPaymentMethodFilter !== "all") {
      const pm = window.App.challanPaymentMethodFilter;
      filtered = filtered.filter(c => {
        if (pm === "due") return (parseFloat(c.due) || 0) > 0;
        if (pm === "non_cash") return !!c.isNonCash;
        const norm = normalizePaymentMethod(c.paymentMethod || "Cash");
        return norm === pm;
      });
    }

    // Sorting
    const sortBy = window.App.challanSortBy || "newest";
    if (sortBy === "oldest") {
      filtered.sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));
    } else if (sortBy === "total_high") {
      filtered.sort((a, b) => (parseFloat(b.amount) || 0) - (parseFloat(a.amount) || 0));
    } else if (sortBy === "total_low") {
      filtered.sort((a, b) => (parseFloat(a.amount) || 0) - (parseFloat(b.amount) || 0));
    } else if (sortBy === "due_high") {
      filtered.sort((a, b) => (parseFloat(b.due) || 0) - (parseFloat(a.due) || 0));
    } else {
      filtered.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
    }

    // Calculate Accurate Summary Metrics (Separating Real Cash/Bank Flows from Non-Cash/Proforma Volume)
    let totalVolume = 0;
    let nonCashVolume = 0;
    let totalInflows = 0;
    let totalOutflows = 0;

    filtered.forEach(c => {
      const amt = parseFloat(c.amount) || 0;
      const pd = parseFloat(c.paid) || 0;
      totalVolume += amt;
      if (c.isNonCash) {
        nonCashVolume += amt;
        return;
      }

      if (c.docType === "sale" || c.docType === "customer_payment" || c.docType === "income" || c.docType === "purchase_return") {
        totalInflows += pd;
      } else if (c.docType === "purchase" || c.docType === "supplier_payment" || c.docType === "expense" || c.docType === "sales_return" || c.docType === "vat" || c.docType === "payroll" || c.docType === "staff_loan") {
        totalOutflows += pd;
      } else if (c.docType === "capital") {
        if (c.typeName.includes("উত্তোলন") || c.typeName.includes("Drawing")) totalOutflows += pd;
        else totalInflows += pd;
      } else if (c.docType === "cheque") {
        if (c.raw && c.raw.status === "Cleared") {
          if (c.raw.chequeType === "Receivable") totalInflows += pd;
          else totalOutflows += pd;
        }
      }
    });

    window.App.lastFilteredChallans = filtered; // Cache for CSV / Print

    // Pagination
    const totalFilteredCount = filtered.length;
    const itemsPerPage = getItemsPerPage("invoices");
    const currentPage = getActivePage("invoices");
    const totalPages = Math.ceil(totalFilteredCount / itemsPerPage) || 1;
    const activePage = (currentPage > totalPages && totalPages > 0) ? totalPages : currentPage;
    if (activePage !== currentPage) {
      setActivePage("invoices", activePage);
    }
    const paginatedChallans = filtered.slice((activePage - 1) * itemsPerPage, activePage * itemsPerPage);

    const catPills = [
      { key: "all", icon: "🌟", label: _txt("All Challans", "সকল চালান"), cnt: counts.all },
      { key: "sales", icon: "🛒", label: _txt("Sales Invoices", "বিক্রয় চালান"), cnt: counts.sales },
      { key: "purchases", icon: "🚚", label: _txt("Purchase Bills", "ক্রয় চালান"), cnt: counts.purchases },
      { key: "deliveries", icon: "📦", label: _txt("Courier & Delivery", "ডেলিভারি ও কুরিয়ার"), cnt: counts.deliveries },
      { key: "quotations", icon: "📝", label: _txt("Price Quotations", "প্রাইস কোটেশন"), cnt: counts.quotations },
      { key: "po", icon: "📋", label: _txt("Purchase Orders (PO)", "ক্রয় অর্ডার (PO)"), cnt: counts.po },
      { key: "expenses", icon: "💸", label: _txt("Expense Vouchers", "খরচ ভাউচার"), cnt: counts.expenses },
      { key: "income", icon: "💰", label: _txt("Income Vouchers", "আয় ভাউচার"), cnt: counts.income },
      { key: "customer_receipts", icon: "👤", label: _txt("Customer Receipts", "কাস্টমার রসিদ"), cnt: counts.customer_receipts },
      { key: "supplier_payments", icon: "🏭", label: _txt("Supplier Payments", "মহাজন পরিশোধ"), cnt: counts.supplier_payments },
      { key: "returns", icon: "↩️", label: _txt("Returns", "পণ্য ফেরত"), cnt: counts.returns },
      { key: "payroll", icon: "👥", label: _txt("Payroll & Loans", "বেতন ও লোন"), cnt: counts.payroll },
      { key: "damage", icon: "⚖️", label: _txt("Damage Write-Off", "ড্যামেজ রাইট-অফ"), cnt: counts.damage },
      { key: "cheque", icon: "💳", label: _txt("Cheque & PDC", "চেক ও PDC"), cnt: counts.cheque },
      { key: "warranty", icon: "🛡️", label: _txt("Warranty Tokens", "ওয়ারেন্টি টোকেন"), cnt: counts.warranty },
      { key: "audit", icon: "🔍", label: _txt("Stock Audits", "স্টক অডিট শিট"), cnt: counts.audit },
      { key: "capital", icon: "💼", label: _txt("Capital & Drawings", "মূলধন ও উত্তোলন"), cnt: counts.capital },
      { key: "vat_bank", icon: "🏛️", label: _txt("VAT & Bank Slips", "ভ্যাট ও ব্যাংক স্লিপ"), cnt: counts.vat_bank },
      { key: "closing", icon: "📑", label: _txt("Cash Closings", "ক্যাশ ক্লোজিং"), cnt: counts.closing }
    ];

    container.innerHTML = `
      <div class="card" style="margin-bottom:14px; border-radius:12px; box-shadow:0 1px 4px rgba(0,0,0,0.04);">
        <!-- Header -->
        <div class="card-header" style="align-items:center; flex-wrap:wrap; gap:12px; padding:14px 16px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:42px; height:42px; border-radius:10px; background:var(--primary-lt); color:var(--primary); font-size:22px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
              📜
            </div>
            <div>
              <h2 class="card-title" style="margin:0; font-size:17px; display:flex; align-items:center; gap:8px;">
                <span>${_txt("All Challans & Vouchers Hub", "সকল চালান ও ভাউচার কেন্দ্র")}</span>
                <span class="stat-badge bg-primary-lt c-primary" style="font-weight:700; font-size:12px; font-family:monospace;">(${totalFilteredCount})</span>
              </h2>
              <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
                ${_txt("All 20 types of business invoices, memos, vouchers, slips & audit sheets with full reversal sync", "বিক্রয়, ক্রয়, কোটেশন, PO, বেতন, ড্যামেজ, চেক, ওয়ারেন্টি ও অডিটসহ ২০টি খাতের সকল ভাউচার এক কেন্দ্রে")}
              </div>
            </div>
          </div>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            ${(typeof window.App?.isModuleEnabled !== "function" || window.App.isModuleEnabled("warranty_center")) ? `
            <button type="button" class="btn btn-sm btn-outline" style="border-color:var(--primary); color:var(--primary); font-weight:700;" onclick="App.openWarrantyLookupModal()">
              🛡️ ${_txt("Serial / Warranty Check", "সিরিয়াল ও ওয়ারেন্টি যাচাই")}
            </button>
            ` : ""}
            <button type="button" class="btn btn-sm btn-outline" onclick="App.exportChallanHubCSV()" title="${_txt("Export to CSV / Excel", "এক্সেল বা CSV ডাউনলোড")}">
              📥 ${_txt("Export CSV", "CSV এক্সপোর্ট")}
            </button>
            <button type="button" class="btn btn-sm btn-outline" onclick="App.printChallanHubRegister()" title="${_txt("Print Consolidated Register", "চালান রেজিস্টার প্রিন্ট")}">
              🖨️ ${_txt("Print Register", "রেজিস্টার প্রিন্ট")}
            </button>
            <button type="button" class="btn btn-sm btn-primary" onclick="App.navigate('pos')" title="${_txt("New POS Sale", "নতুন বিক্রয় চালান")}">
              🛒 + ${_txt("New Sale", "নতুন বিক্রয়")}
            </button>
          </div>
        </div>

        <!-- 4-KPI Overview Metric Cards -->
        <div class="product-kpi-grid" style="margin:14px 16px 12px 16px;">
          <div class="product-kpi-card" style="border-left: 4px solid var(--primary);">
            <div class="product-kpi-label">📜 ${_txt("Total Documents", "মোট চালান ও ভাউচার")}</div>
            <div class="product-kpi-val" style="color:var(--primary); font-family:monospace; font-size:18px;">${totalFilteredCount} <span style="font-size:12px; font-weight:600; color:var(--text-muted);">${_txt("records", "টি")}</span></div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${counts.all} ${_txt("all-time across 20 voucher types", "টি সর্বমোট ২০টি খাতে সংরক্ষিত")}</div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid #475569;">
            <div class="product-kpi-label">💵 ${_txt("Total Document Volume", "মোট চালান ভলিউম")}</div>
            <div class="product-kpi-val" style="color:#475569; font-family:monospace; font-size:18px;">${formatMoney(totalVolume)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${nonCashVolume > 0 ? `${_txt("Non-Cash/Proforma:", "নন-ক্যাশ/প্রোফর্মা:")} ${formatMoney(nonCashVolume)}` : _txt("Sum of all filtered documents", "নির্বাচিত সব চালানের যোগফল")}</div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid #16a34a;">
            <div class="product-kpi-label">📥 ${_txt("Actual Cash/Bank Inflow", "প্রকৃত জমা ও আন্তঃপ্রবাহ")}</div>
            <div class="product-kpi-val" style="color:#16a34a; font-family:monospace; font-size:18px;">+${formatMoney(totalInflows)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${_txt("Sales paid, due recovery, income & capital", "বিক্রি নগদ, বকেয়া আদায়, আয় ও মূলধন")}</div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid #dc2626;">
            <div class="product-kpi-label">📤 ${_txt("Actual Outflows/Payments", "প্রকৃত পরিশোধ ও বহিঃপ্রবাহ")}</div>
            <div class="product-kpi-val" style="color:#dc2626; font-family:monospace; font-size:18px;">-${formatMoney(totalOutflows)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${_txt("Purchases, supplier pay, payroll, expenses & VAT", "ক্রয়, মহাজন পেমেন্ট, বেতন, খরচ ও ভ্যাট")}</div>
          </div>
        </div>

        <!-- Search, Category Dropdown, Date Range & Payment Method Bar -->
        ${(() => {
          const moduleMap = {
            deliveries: "deliveries",
            quotations: "quotations",
            po: "purchase_orders",
            income: "income",
            payroll: "staff_payroll",
            damage: "damage_register",
            cheque: "cheque_register",
            warranty: "warranty_center",
            audit: "stock_audit",
            capital: "capital",
            vat_bank: "vat_ledger"
          };
          const visibleCats = catPills.filter(p => {
            if (p.key === "all" || p.cnt > 0 || selectedChallanCats.includes(p.key)) return true;
            const modKey = moduleMap[p.key];
            if (!modKey || typeof window.App.isModuleEnabled !== "function") return true;
            return window.App.isModuleEnabled(modKey);
          });
          const coreKeys = new Set(["all", "sales", "purchases", "returns", "expenses", "customer_receipts", "supplier_payments", "closing"]);
          const acctKeys = new Set(["income", "payroll", "cheque", "capital", "vat_bank"]);
          const coreCats = visibleCats.filter(p => coreKeys.has(p.key));
          const opsCats = visibleCats.filter(p => !coreKeys.has(p.key) && !acctKeys.has(p.key));
          const acctCats = visibleCats.filter(p => acctKeys.has(p.key));
          window.App.registerMsHandler("challanCatMs", (vals) => {
            window.App.challanCategoryFilters = vals.length ? vals : ["all"];
            window.App.challanCategoryFilter = window.App.challanCategoryFilters[0];
            renderInvoices(document.getElementById("viewContainer"));
          });
          const challanMsItems = [
            ...coreCats.map(p => ({ value: p.key, label: p.label, count: p.cnt, group: _txt("Core Documents", "মূল চালান ও রসিদ") })),
            ...opsCats.map(p => ({ value: p.key, label: p.label, count: p.cnt, group: _txt("Operations & Orders", "অর্ডার ও অপারেশন") })),
            ...acctCats.map(p => ({ value: p.key, label: p.label, count: p.cnt, group: _txt("Accounts & Compliance", "হিসাব ও কমপ্লায়েন্স") })),
          ];
          const hasActiveFilter = Boolean(window.App.challanSearchQuery || !selectedChallanCats.includes('all') || window.App.challanDateRange !== 'all' || window.App.challanPaymentMethodFilter !== 'all');
          return `
            <div style="display:flex; flex-direction:column; gap:8px; margin:0 16px 12px 16px; background:var(--bg-surface-alt); padding:10px 12px; border-radius:10px; border:1px solid var(--border-color);">
              <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                <div style="position:relative; flex:1 1 220px; min-width:190px;">
                  <input
                    type="text"
                    id="challanSearchInput"
                    class="form-control"
                    style="padding-left:36px; padding-right:36px; height:38px; font-weight:600; font-size:12.5px;"
                    placeholder="${_txt("Search challan no, customer, supplier, staff, serial, notes...", "চালান নম্বর, ক্রেতা, মহাজন, স্টাফ, সিরিয়াল বা বিবরণ দিয়ে খুঁজুন...")}"
                    value="${escapeAttr(window.App.challanSearchQuery || '')}"
                    oninput="window.App.challanSearchQuery = this.value; renderInvoices(document.getElementById('viewContainer'));"
                    autocomplete="off"
                  />
                  <span style="position:absolute; left:12px; top:50%; transform:translateY(-50%); opacity:0.6; font-size:12px; pointer-events:none;">🔍</span>
                  ${window.App.challanSearchQuery ? `
                    <button type="button" class="icon-btn" aria-label="${_txt("Clear search", "সার্চ মুছুন")}" style="position:absolute; right:4px; top:50%; transform:translateY(-50%); width:28px; height:28px; border:none;" onclick="window.App.challanSearchQuery=''; renderInvoices(document.getElementById('viewContainer'));">✕</button>
                  ` : ''}
                </div>
                ${hasActiveFilter ? `
                  <button type="button" class="btn btn-outline btn-xs" onclick="window.App.challanSearchQuery=''; window.App.challanCategoryFilter='all'; window.App.challanCategoryFilters=['all']; window.App.challanDateRange='all'; window.App.challanPaymentMethodFilter='all'; renderInvoices(document.getElementById('viewContainer'));" style="color:var(--danger); height:38px; font-weight:700; padding:0 12px; white-space:nowrap;" title="${_txt("Reset Filters", "ফিল্টার রিসেট")}">
                    ✕ ${_txt("Reset", "রিসেট")}
                  </button>
                ` : ''}
              </div>

              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(155px, 1fr)); gap:8px; align-items:center;">
                ${window.App.buildMultiSelectHtml({
                  id: "challanCatMs",
                  ariaLabel: _txt("Challan & Voucher Type", "চালান ও ভাউচারের ধরন"),
                  selected: selectedChallanCats,
                  items: challanMsItems,
                  allowAll: true,
                  allValue: "all",
                  compact: true,
                  hint: _txt("Check 2+ types to combine", "২ বা তার বেশি ধরন একসাথে দেখুন")
                })}

                <select class="form-control" aria-label="${_txt("Date Range", "তারিখ সীমা")}" style="width:100%; height:36px; font-size:12px; font-weight:700; cursor:pointer;" onchange="window.App.challanDateRange = this.value; renderInvoices(document.getElementById('viewContainer'));">
                  <option value="all" ${window.App.challanDateRange === 'all' ? 'selected' : ''}>${_txt("All Dates", "সকল তারিখ")}</option>
                  <option value="today" ${window.App.challanDateRange === 'today' ? 'selected' : ''}>${_txt("Today", "আজ")}</option>
                  <option value="yesterday" ${window.App.challanDateRange === 'yesterday' ? 'selected' : ''}>${_txt("Yesterday", "গতকাল")}</option>
                  <option value="this_week" ${window.App.challanDateRange === 'this_week' ? 'selected' : ''}>${_txt("This Week", "চলতি সপ্তাহ")}</option>
                  <option value="this_month" ${window.App.challanDateRange === 'this_month' ? 'selected' : ''}>${_txt("This Month", "চলতি মাস")}</option>
                  <option value="last_month" ${window.App.challanDateRange === 'last_month' ? 'selected' : ''}>${_txt("Last Month", "গত মাস")}</option>
                  <option value="this_year" ${window.App.challanDateRange === 'this_year' ? 'selected' : ''}>${_txt("This Year", "চলতি বছর")}</option>
                  <option value="custom" ${window.App.challanDateRange === 'custom' ? 'selected' : ''}>${_txt("Custom Date", "কাস্টম তারিখ")}</option>
                </select>

                <select class="form-control" aria-label="${_txt("Payment Method", "পেমেন্ট মাধ্যম")}" style="width:100%; height:36px; font-size:12px; font-weight:700; cursor:pointer;" onchange="window.App.challanPaymentMethodFilter = this.value; renderInvoices(document.getElementById('viewContainer'));">
                  <option value="all" ${window.App.challanPaymentMethodFilter === 'all' ? 'selected' : ''}>${_txt("All Methods", "সকল মাধ্যম")}</option>
                  <option value="Cash" ${window.App.challanPaymentMethodFilter === 'Cash' ? 'selected' : ''}>${_txt("Cash", "ক্যাশ টাকা (Cash)")}</option>
                  <option value="Bank" ${window.App.challanPaymentMethodFilter === 'Bank' ? 'selected' : ''}>${_txt("Bank Transfer", "ব্যাংক ট্রান্সফার")}</option>
                  <option value="MFS" ${window.App.challanPaymentMethodFilter === 'MFS' ? 'selected' : ''}>${_txt("MFS", "মোবাইল ব্যাংকিং (MFS)")}</option>
                  <option value="due" ${window.App.challanPaymentMethodFilter === 'due' ? 'selected' : ''}>${_txt("Due / Credit", "বকেয়া (Due)")}</option>
                  <option value="non_cash" ${window.App.challanPaymentMethodFilter === 'non_cash' ? 'selected' : ''}>${_txt("Non-Cash / Proforma", "নন-ক্যাশ / প্রোফর্মা")}</option>
                </select>

                <select class="form-control" aria-label="${_txt("Sort Order", "ক্রম")}" style="width:100%; height:36px; font-size:12px; font-weight:700; cursor:pointer;" onchange="window.App.challanSortBy = this.value; renderInvoices(document.getElementById('viewContainer'));">
                  <option value="newest" ${window.App.challanSortBy === 'newest' ? 'selected' : ''}>${_txt("Newest First", "নতুন আগে")}</option>
                  <option value="oldest" ${window.App.challanSortBy === 'oldest' ? 'selected' : ''}>${_txt("Oldest First", "পুরাতন আগে")}</option>
                  <option value="total_high" ${window.App.challanSortBy === 'total_high' ? 'selected' : ''}>${_txt("Highest Amount", "বড় অঙ্ক আগে")}</option>
                  <option value="due_high" ${window.App.challanSortBy === 'due_high' ? 'selected' : ''}>${_txt("Highest Due", "বেশি বাকি আগে")}</option>
                </select>
              </div>

              ${window.App.challanDateRange === 'custom' ? `
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; padding-top:4px; border-top:1px dashed var(--border-color);">
                  <input type="date" class="form-control" style="flex:1; min-width:130px; height:36px; font-size:11.5px;" value="${window.App.challanCustomStart || new Date().toISOString().split('T')[0]}" onchange="window.App.challanCustomStart = this.value; renderInvoices(document.getElementById('viewContainer'));" />
                  <span style="font-size:11.5px; color:var(--text-muted);">${_txt("to", "হতে")}</span>
                  <input type="date" class="form-control" style="flex:1; min-width:130px; height:36px; font-size:11.5px;" value="${window.App.challanCustomEnd || new Date().toISOString().split('T')[0]}" onchange="window.App.challanCustomEnd = this.value; renderInvoices(document.getElementById('viewContainer'));" />
                </div>
              ` : ''}
            </div>
          `;
        })()}

        <!-- Counter bar -->
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin:0 16px 10px 16px;">
          <div style="font-size:13px; font-weight:700; color:var(--text-main); display:flex; align-items:center; gap:6px;">
            <span>📋 ${_txt("Showing", "প্রদর্শিত:")}</span>
            <span style="font-family:monospace; color:var(--primary); font-weight:700;">${paginatedChallans.length} / ${totalFilteredCount}</span>
            <span>${_txt("challans & vouchers", "টি চালান ও ভাউচার")}</span>
          </div>
        </div>

        <!-- Table / Cards View -->
        ${filtered.length === 0 ? `
          <div class="empty-state" style="padding:40px 20px; text-align:center;">
            <div style="font-size:40px; margin-bottom:8px;">📜</div>
            <p style="font-size:15px; font-weight:700; color:var(--text-main); margin-bottom:4px;">${_txt("No challan or voucher records found", "কোনো চালান বা ভাউচার রেকর্ড পাওয়া যায়নি")}</p>
            <p style="font-size:12px; color:var(--text-muted); margin-bottom:12px;">${_txt("Try adjusting search or category filter criteria", "অনুসন্ধান ফিল্টার বা ক্যাটাগরি পরিবর্তন করে দেখুন")}</p>
            <button type="button" class="btn btn-sm btn-primary" onclick="window.App.challanCategoryFilter='all'; window.App.challanSearchQuery=''; window.App.challanDateRange='all'; window.App.challanPaymentMethodFilter='all'; renderInvoices(document.getElementById('viewContainer'));">
              🌟 ${_txt("View All Challans", "সকল চালান দেখুন")}
            </button>
          </div>
        ` : `
          <!-- Desktop Table View -->
          <div class="responsive-desktop-table table-container" style="margin:0 16px 12px 16px;">
            <table>
              <thead>
                <tr>
                  <th style="width:105px;">${t("date")}</th>
                  <th style="width:135px;">${_txt("Type", "চালানের ধরন")}</th>
                  <th style="width:115px;">${_txt("Challan / Ref #", "চালান / মেমো নং")}</th>
                  <th>${_txt("Party / Particulars", "পক্ষ ও বিবরণ")}</th>
                  <th style="width:105px;">${t("payment_method")}</th>
                  <th style="text-align:right; width:105px;">${_txt("Total Amount", "মোট মূল্য")}</th>
                  <th style="text-align:right; width:95px;">${_txt("Paid", "পরিশোধ")}</th>
                  <th style="text-align:right; width:90px;">${_txt("Due", "বকেয়া")}</th>
                  <th style="text-align:right; width:195px;">${_txt("Actions", "অ্যাকশন (ভিউ/প্রিন্ট/WA/এডিট/ডিলিট)")}</th>
                </tr>
              </thead>
              <tbody>
                ${paginatedChallans.map(c => {
                  const isDebit = c.docType === "purchase" || c.docType === "expense" || c.docType === "supplier_payment" || c.docType === "sales_return" || c.docType === "vat" || c.docType === "payroll" || c.docType === "staff_loan" || c.docType === "damage" || c.docType === "po" || (c.docType === "capital" && c.typeName.includes("উত্তোলন")) || (c.docType === "bank" && c.typeName.includes("উত্তোলন")) || (c.docType === "cheque" && c.raw?.chequeType === "Payable");
                  const amountColor = c.isNonCash ? 'var(--primary)' : (isDebit ? '#dc2626' : '#16a34a');

                  return `
                  <tr style="cursor:pointer;" onclick="${c.clickHandler}" title="${_txt("Click to view full details", "সম্পূর্ণ বিস্তারিত দেখতে ক্লিক করুন")}">
                    <td style="font-size:11.5px; color:var(--text-muted); white-space:nowrap;">
                      <strong style="color:var(--text-main);">${formatDate(c.date)}</strong>
                      <div style="font-size:10px; color:var(--text-muted);">${formatTime(c.date)}</div>
                    </td>
                    <td>
                      <span class="badge ${c.badgeClass}" style="font-weight:700; font-size:11px; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;">
                        <span>${c.icon}</span> <span>${c.typeName}</span>
                      </span>
                    </td>
                    <td style="font-weight:700; font-family:monospace; color:var(--primary); font-size:12.5px; white-space:nowrap;">
                      #${escapeHtml(c.refNo)}
                    </td>
                    <td>
                      <div style="font-weight:700; color:var(--text-main); font-size:13px; display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                        <span>${escapeHtml(c.party)}</span>
                        ${(c.partyPhone && !c.partyPhone.includes('XXXX') && c.partyPhone !== 'undefined') ? `<span style="font-size:10.5px; color:var(--text-muted); font-family:monospace;">(${escapeHtml(c.partyPhone)})</span>` : ''}
                      </div>
                      ${c.notes ? `<div style="font-size:11px; color:var(--text-muted); line-height:1.3; margin-top:2px;">${escapeHtml(c.notes)}</div>` : ''}
                    </td>
                    <td>
                      <span class="badge" style="font-size:10.5px; white-space:nowrap;">${escapeHtml(c.paymentMethod)}</span>
                    </td>
                    <td style="text-align:right; font-weight:700; font-family:monospace; font-size:13.5px; color:${amountColor};">
                      ${formatMoney(c.amount)}
                    </td>
                    <td style="text-align:right; font-weight:700; font-family:monospace; font-size:12.5px; color:var(--success);">
                      ${c.paid > 0 ? formatMoney(c.paid) : '-'}
                    </td>
                    <td style="text-align:right; font-weight:700; font-family:monospace; font-size:12.5px; color:${c.due > 0 ? 'var(--danger)' : 'var(--text-muted)'};">
                      ${c.due > 0 ? formatMoney(c.due) : '-'}
                    </td>
                    <td style="text-align:right; white-space:nowrap;" onclick="event.stopPropagation();">
                      <div style="display:flex; justify-content:flex-end; gap:4px; align-items:center;">
                        <button type="button" class="btn btn-xs btn-primary" onclick="event.stopPropagation(); ${c.clickHandler}" title="${_txt("View Details", "বিস্তারিত দেখুন")}">
                          👁️
                        </button>
                        <button type="button" class="btn btn-xs btn-outline" onclick="event.stopPropagation(); ${c.printHandler}" title="${_txt("Print Preview", "প্রিন্ট প্রিভিউ")}">
                          🖨️
                        </button>
                        <button type="button" class="btn btn-xs btn-outline" style="color:#25D366; border-color:rgba(37,211,102,0.4); font-weight:700;" onclick="event.stopPropagation(); ${c.waHandler}" title="${_txt("Share on WhatsApp", "হোয়াটসঅ্যাপে পাঠান")}">
                          📱
                        </button>
                        <button type="button" class="btn btn-xs btn-outline" onclick="event.stopPropagation(); ${c.editHandler}" title="${_txt("Edit Record", "এডিট করুন")}">
                          ✏️
                        </button>
                        <button type="button" class="btn btn-xs btn-outline c-danger" onclick="event.stopPropagation(); ${c.deleteHandler}" title="${_txt("Delete & Reverse (Move to Recycle Bin)", "ডিলিট ও রিভার্স করুন (রিসাইকেল বিনে পাঠান)")}">
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                `;}).join("")}
              </tbody>
            </table>
          </div>

          <!-- Enhanced Touch-Friendly Mobile Cards View -->
          <div class="responsive-mobile-list" style="margin:0 16px 14px 16px; gap:10px;">
            ${paginatedChallans.map(c => {
              const isDebit = c.docType === "purchase" || c.docType === "expense" || c.docType === "supplier_payment" || c.docType === "sales_return" || c.docType === "vat" || c.docType === "payroll" || c.docType === "staff_loan" || c.docType === "damage" || c.docType === "po" || (c.docType === "capital" && c.typeName.includes("উত্তোলন")) || (c.docType === "bank" && c.typeName.includes("উত্তোলন")) || (c.docType === "cheque" && c.raw?.chequeType === "Payable");
              const amountColor = c.isNonCash ? 'var(--primary)' : (isDebit ? '#dc2626' : '#16a34a');

              return `
              <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04); cursor:pointer;" onclick="${c.clickHandler}">
                <div class="amc-header" style="align-items:flex-start; margin-bottom:8px;">
                  <div class="amc-header-left" style="gap:10px;">
                    <div class="amc-icon" style="width:44px; height:44px; border-radius:10px; background:var(--bg-surface-alt); font-size:22px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                      ${c.icon}
                    </div>
                    <div class="amc-title-box" style="min-width:0;">
                      <div class="amc-title" style="font-size:14.5px; font-weight:700; color:var(--text-main); margin-bottom:2px;">
                        ${escapeHtml(c.party)}
                      </div>
                      <div class="amc-subtitle" style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <span class="badge ${c.badgeClass}" style="font-size:10px; padding:1px 6px; font-weight:700;">${c.typeName}</span>
                        <span>•</span>
                        <span style="font-family:monospace; font-weight:700; color:var(--primary);">#${escapeHtml(c.refNo)}</span>
                        <span>•</span>
                        <span>${formatDate(c.date)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:8px; padding:8px 12px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
                  <div>
                    <div style="font-size:11px; color:var(--text-muted);">${_txt("Total Amount", "মোট মূল্য")}</div>
                    <div style="font-size:16px; font-weight:700; font-family:monospace; color:${amountColor};">${formatMoney(c.amount)}</div>
                  </div>
                  <div style="text-align:right;">
                    <div style="font-size:11px; color:var(--text-muted);">${_txt("Paid / Due", "পরিশোধ / বাকি")}</div>
                    <div style="font-size:13px; font-weight:700; font-family:monospace;">
                      <span style="color:var(--success);">${formatMoney(c.paid)}</span>
                      ${c.due > 0 ? ` / <span style="color:var(--danger);">${formatMoney(c.due)}</span>` : ''}
                    </div>
                  </div>
                </div>

                ${c.notes ? `<div style="font-size:11px; color:var(--text-muted); padding:4px 8px; background:rgba(0,0,0,0.02); border-radius:6px; margin-bottom:8px;">📝 ${escapeHtml(c.notes)}</div>` : ''}

                <div class="product-mobile-card-actions" style="grid-template-columns:repeat(5, 1fr); gap:5px;" onclick="event.stopPropagation();">
                  <button type="button" class="product-quick-btn" style="color:var(--primary); font-weight:700;" onclick="event.stopPropagation(); ${c.clickHandler}">
                    👁️ ${_txt("View", "ভিউ")}
                  </button>
                  <button type="button" class="product-quick-btn" onclick="event.stopPropagation(); ${c.printHandler}">
                    🖨️ ${_txt("Print", "প্রিন্ট")}
                  </button>
                  <button type="button" class="product-quick-btn" style="color:#25D366; font-weight:700;" onclick="event.stopPropagation(); ${c.waHandler}">
                    📱 WA
                  </button>
                  <button type="button" class="product-quick-btn" onclick="event.stopPropagation(); ${c.editHandler}">
                    ✏️ ${_txt("Edit", "এডিট")}
                  </button>
                  <button type="button" class="product-quick-btn" style="color:var(--danger); font-weight:700;" onclick="event.stopPropagation(); ${c.deleteHandler}">
                    🗑️ ${_txt("Delete", "মুছুন")}
                  </button>
                </div>
              </div>
              `;
            }).join("")}
          </div>

          <div style="display:flex; justify-content:center; margin:10px 16px 14px 16px;">
            ${renderPagination("invoices", totalFilteredCount)}
          </div>
        `}
      </div>
      <div id="invoicesInlineDeliveryContainer" style="display:none; margin-top:12px;"></div>
    `;

    if (window.App.challanCategoryFilter === "deliveries") {
      const dlvBox = document.getElementById("invoicesInlineDeliveryContainer");
      if (dlvBox && typeof window.App.renderDeliveriesView === "function") {
        dlvBox.style.display = "block";
        window.App.renderDeliveriesView(dlvBox);
      }
    }
  }

  async function renderBarcodeTools(container) {
    const products = await dbGetAll("products");
    const shopName = window.App?.settings?.shopName || "মেসার্স জেনারেল স্টোর";

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.goBack('products')" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; height:36px; padding:0 12px; border-radius:8px;" title="${_txt('Back to previous page', 'পূর্ববর্তী পেজে ফিরে যান')}">
              <span>⬅️</span> <span>${_txt("Back", "পেছনে")}</span>
            </button>
            <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 5v14M8 5v14M12 5v14M17 5v14M21 5v14"/></svg>
              <span>${t("barcode_tools")} ${_txt("& QR Code Generator", "& কিউআর কোড জেনারেটর")}</span>
            </h2>
          </div>
          <button class="btn btn-primary" onclick="App.printBarcodeStickers()">🖨️ ${_txt("Print Sticker Sheet", "স্টিকার শিট প্রিন্ট করুন")}</button>
        </div>

        <div class="grid-2" style="margin-bottom:16px; gap:16px;">
          <!-- Custom Code Generator -->
          <div style="background:var(--bg-surface-alt); padding:16px; border-radius:10px; border:1px solid var(--border-color); display:flex; flex-direction:column; justify-content:space-between;">
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; gap:8px;">
                <h3 style="font-size:14.5px; font-weight:700; margin:0; display:flex; align-items:center; gap:6px; color:var(--primary);">
                  <span>🔲</span> <span>${_txt("Custom Barcode / QR Code Generator", "কাস্টম বারকোড ও কিউআর কোড তৈরি")}</span>
                </h3>
                <button type="button" class="btn btn-xs btn-outline" onclick="App.generateRandomCustomBarcode()" title="${_txt('Generate unique random barcode', 'স্বয়ংক্রিয় নতুন কোড তৈরি করুন')}">
                  🎲 ${_txt("Auto Generate", "অটো কোড")}
                </button>
              </div>

              <div class="form-group" style="margin-bottom:12px;">
                <label class="form-label" style="font-weight:600;">${_txt("Code Type / Mode:", "কোডের ধরন / মোড:")}</label>
                <select id="customCodeMode" class="form-control" style="font-weight:700;" onchange="App.renderBarcodePreview()">
                  <option value="barcode" selected>📊 ${_txt("Barcode Only (Code39)", "শুধুমাত্র বারকোড")}</option>
                  <option value="qr">📱 ${_txt("QR Code Only", "শুধুমাত্র কিউআর কোড")}</option>
                  <option value="dual">✨ ${_txt("Dual Mode (Barcode + QR Code)", "ডুয়াল মোড (বারকোড + কিউআর)")}</option>
                </select>
              </div>

              <div class="form-group" style="margin-bottom:12px;">
                <label class="form-label" style="font-weight:600;">${_txt("Barcode Code / Text *:", "বারকোড নাম্বার বা কোড টেক্সট *:")}</label>
                <div style="display:flex; gap:6px;">
                  <input type="text" id="customBarcodeInput" class="form-control" value="PROD-8901001" style="font-family:monospace; font-weight:700; flex:1;" oninput="App.renderBarcodePreview()" />
                  <button type="button" class="btn btn-sm btn-outline" onclick="App.copyCustomBarcodeText()" title="${_txt('Copy code', 'কোড কপি করুন')}">
                    📋
                  </button>
                </div>
              </div>

              <div style="background:#ffffff; padding:16px; border-radius:8px; text-align:center; border:1px solid var(--border-color); margin-top:12px; min-height:90px; display:flex; align-items:center; justify-content:center;" id="barcodePreviewBox">
                ${generateBarcodeSvg("PROD-8901001", 220, 55)}
              </div>
            </div>

            <!-- Download & Export Actions for Custom Barcode -->
            <div style="display:flex; gap:8px; margin-top:14px; flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-outline" style="flex:1; min-width:120px;" onclick="App.downloadBarcodeImage('barcodePreviewBox', 'barcode')">
                📥 ${_txt("Download Image (PNG)", "ছবি ডাউনলোড (PNG)")}
              </button>
              <button type="button" class="btn btn-sm btn-primary" style="flex:1; min-width:120px;" onclick="App.printCustomBarcodeDirect()">
                🖨️ ${_txt("Print This Code", "এই কোডটি প্রিন্ট করুন")}
              </button>
            </div>
          </div>

          <!-- Product Label Print Configurator -->
          <div style="background:var(--bg-surface-alt); padding:16px; border-radius:10px; border:1px solid var(--border-color); display:flex; flex-direction:column; justify-content:space-between;">
            <div>
              <h3 style="font-size:14.5px; font-weight:700; margin-bottom:12px; display:flex; align-items:center; gap:6px; color:var(--success);">
                <span>🏷️</span> <span>${_txt("Product Label & Sticker Sheet Generator", "পণ্যভিত্তিক স্টিকার লেবেল ও কাস্টম প্রিন্ট")}</span>
              </h3>

              <div class="form-group" style="margin-bottom:12px;">
                <label class="form-label" style="font-weight:600;">${_txt("Select Product *:", "পণ্য নির্বাচন করুন *:")}</label>
                ${App.getProductComboboxHtml({
                  id: "barcodeProductSelect",
                  selectedId: products.length > 0 ? products[0].id : "",
                  products: products,
                  placeholder: _txt("Search product by Name, Barcode or SKU...", "পণ্য খুঁজুন (নাম, বারকোড বা SKU)..."),
                  onSelect: "handleBarcodeProductSelect"
                })}
              </div>

              <div class="form-group" style="margin-bottom:12px;">
                <label class="form-label" style="font-weight:600;">${_txt("Code Type / Mode:", "কোডের ধরন / মোড:")}</label>
                <select id="stickerCodeMode" class="form-control" style="font-weight:700;" onchange="App.updateSelectedProductPreview()">
                  <option value="barcode" selected>📊 ${_txt("Barcode Only (Code39)", "শুধুমাত্র বারকোড")}</option>
                  <option value="qr">📱 ${_txt("QR Code Only", "শুধুমাত্র কিউআর কোড")}</option>
                  <option value="dual">✨ ${_txt("Dual Mode (Barcode + QR Code)", "ডুয়াল মোড (বারকোড + কিউআর)")}</option>
                </select>
              </div>

              <div class="grid-2" style="gap:10px; margin-bottom:12px;">
                <div class="form-group" style="margin-bottom:0;">
                  <label class="form-label" style="font-size:11.5px; font-weight:600;">${_txt("Print Layout & Size:", "প্রিন্ট লেআউট ও সাইজ:")}</label>
                  <select id="stickerPageLayout" class="form-control" style="font-size:12px; font-weight:600;" onchange="App.handleStickerLayoutChange()">
                    <option value="a4_24">📄 ${_txt("A4 Sticker Sheet (24 labels / page)", "A4 স্টিকার পেপার (২৪ টি লেবেল)")}</option>
                    <option value="a4_30">📄 ${_txt("A4 Sticker Sheet (30 labels / page)", "A4 স্টিকার পেপার (৩০ টি লেবেল)")}</option>
                    <option value="thermal_roll">🏷️ ${_txt("Thermal Roll (50mm × 30mm / 80mm)", "থার্মাল স্টিকার রোল (লেবেল)")}</option>
                    <option value="thermal_single">🏷️ ${_txt("Thermal Single Label (1 label)", "একক থার্মাল স্টিকার")}</option>
                  </select>
                </div>
                <div class="form-group" style="margin-bottom:0;">
                  <label class="form-label" style="font-size:11.5px; font-weight:600;">${_txt("Number of Copies:", "স্টিকারের কপি সংখ্যা:")}</label>
                  <input type="number" id="stickerCopyCount" min="1" max="500" value="24" class="form-control" style="font-weight:700;" />
                </div>
              </div>

              <!-- Custom Content Options -->
              <div style="background:var(--bg-surface); padding:10px; border-radius:6px; border:1px solid var(--border-color); margin-bottom:12px; display:flex; flex-wrap:wrap; gap:12px; font-size:12px;">
                <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; margin:0; font-weight:600;">
                  <input type="checkbox" id="chkIncludeShopName" checked onchange="App.updateSelectedProductPreview()" /> ${_txt("Shop Name", "দোকানের নাম")}
                </label>
                <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; margin:0; font-weight:600;">
                  <input type="checkbox" id="chkIncludePrice" checked onchange="App.updateSelectedProductPreview()" /> ${_txt("Selling Price (MRP)", "বিক্রয়মূল্য")}
                </label>
                <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; margin:0; font-weight:600;">
                  <input type="checkbox" id="chkIncludeBatch" checked onchange="App.updateSelectedProductPreview()" /> ${_txt("Batch & Exp Date", "ব্যাচ ও মেয়াদ")}
                </label>
              </div>

              <div id="selectedProductBarcodePreview" style="background:#ffffff; padding:12px; border-radius:8px; text-align:center; border:1px solid var(--border-color); min-height:85px; display:flex; flex-direction:column; justify-content:center; align-items:center;">
                ${products[0] ? generateBarcodeSvg(products[0].barcode || products[0].sku || products[0].id, 200, 50) : '<span style="color:#888;">No product</span>'}
              </div>
            </div>

            <div style="display:flex; gap:8px; margin-top:14px; flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-outline" style="flex:1; min-width:120px;" onclick="App.downloadBarcodeImage('selectedProductBarcodePreview', 'product-label')">
                📥 ${_txt("Download Label PNG", "লেবেল ছবি ডাউনলোড")}
              </button>
              <button class="btn btn-primary btn-sm" style="flex:1; min-width:140px; font-weight:700;" onclick="App.printBarcodeStickers()">
                🖨️ ${_txt("Generate & Print Stickers", "স্টিকার শিট প্রিন্ট করুন")}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    setTimeout(() => {
      if (window.App?.renderBarcodePreview) window.App.renderBarcodePreview();
      if (products.length > 0 && window.App?.handleBarcodeProductSelect) {
        window.App.handleBarcodeProductSelect(products[0].id);
      }
    }, 50);
  }

  // VIEW 17: CATEGORIES (UNIVERSAL CLASSIFICATION & MAPPING HUB)
  async function renderCategories(container) {
    const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
    const isBn = (lang === "bn");
    let categories = await dbGetAll("categories");
    // Ensure default categories are always present
    if (!categories || categories.length === 0) {
      if (window.App && typeof window.App.seedDefaultCategories === "function") {
        await window.App.seedDefaultCategories(true);
        categories = await dbGetAll("categories");
      }
    }

    let units = await dbGetAll("units");
    if (!units || units.length === 0) {
      if (window.App && typeof window.App.seedDefaultUnits === "function") {
        await window.App.seedDefaultUnits(true);
        units = await dbGetAll("units");
      }
    }

    // Filter out mfs_wallet completely as requested by user
    categories = (categories || []).filter(c => c.type !== "mfs_wallet");
    if (window.App.categoryTab === "mfs_wallet") {
      window.App.categoryTab = "all";
    }

    // Map measurement units as unified classification items (type: 'unit')
    const mappedUnits = (units || []).map(u => ({
      id: u.id,
      name: u.name,
      type: "unit",
      notes: u.notes || null,
      createdAt: u.createdAt || null,
      _isUnitStore: true
    }));

    const allUnifiedItems = [...categories, ...mappedUnits];

    const [products, expenses, income, deliveries, fixedAssets, damageWriteOffs, staffLeaves] = await Promise.all([
      dbGetAll("products") || [],
      dbGetAll("expenses") || [],
      dbGetAll("income") || [],
      dbGetAll("deliveries") || [],
      dbGetAll("fixedAssets") || [],
      dbGetAll("damageWriteOffs") || [],
      dbGetAll("staffLeaves") || []
    ]);

    // Item count & financial maps per category & unit
    const prodStats = {};
    const brandStats = {};
    const unitStats = {};
    let totalStockQty = 0;
    let totalStockValuation = 0;
    products.forEach(p => {
      const cat = p.category || (isBn ? "অন্যান্য" : "General");
      if (!prodStats[cat]) prodStats[cat] = { count: 0, qty: 0, val: 0 };
      const qty = parseFloat(p.currentStock) || 0;
      const price = parseFloat(p.purchasePrice || p.costPrice || 0);
      prodStats[cat].count += 1;
      prodStats[cat].qty += qty;
      prodStats[cat].val += (qty * price);
      totalStockQty += qty;
      totalStockValuation += (qty * price);

      if (p.brand) {
        if (!brandStats[p.brand]) brandStats[p.brand] = { count: 0, qty: 0, val: 0 };
        brandStats[p.brand].count += 1;
        brandStats[p.brand].qty += qty;
        brandStats[p.brand].val += (qty * price);
      }

      if (p.unit) {
        if (!unitStats[p.unit]) unitStats[p.unit] = { count: 0, qty: 0, val: 0 };
        unitStats[p.unit].count += 1;
        unitStats[p.unit].qty += qty;
        unitStats[p.unit].val += (qty * price);
      }
    });

    const expStats = {};
    let totalExpAmount = 0;
    expenses.forEach(e => {
      const cat = e.category || (isBn ? "দোকান খরচ" : "Shop Expense");
      if (!expStats[cat]) expStats[cat] = { count: 0, amount: 0 };
      const amt = parseFloat(e.amount) || 0;
      expStats[cat].count += 1;
      expStats[cat].amount += amt;
      totalExpAmount += amt;
    });

    const incStats = {};
    let totalIncAmount = 0;
    income.forEach(i => {
      const cat = i.category || (isBn ? "অন্যান্য আয়" : "Other Income");
      if (!incStats[cat]) incStats[cat] = { count: 0, amount: 0 };
      const amt = parseFloat(i.amount) || 0;
      incStats[cat].count += 1;
      incStats[cat].amount += amt;
      totalIncAmount += amt;
    });

    const courierStats = {};
    deliveries.forEach(d => {
      const cName = d.courierName || "Courier";
      if (!courierStats[cName]) courierStats[cName] = { count: 0, cod: 0, fee: 0 };
      courierStats[cName].count += 1;
      courierStats[cName].cod += (parseFloat(d.codAmount) || 0);
      courierStats[cName].fee += (parseFloat(d.deliveryCharge) || 0);
    });

    const assetStats = {};
    fixedAssets.forEach(a => {
      const cat = a.category || "General";
      if (!assetStats[cat]) assetStats[cat] = { count: 0, val: 0 };
      assetStats[cat].count += 1;
      assetStats[cat].val += (parseFloat(a.presentValue || a.cost || 0));
    });

    const damageStats = {};
    damageWriteOffs.forEach(dw => {
      const r = dw.reason || "General";
      if (!damageStats[r]) damageStats[r] = { count: 0, loss: 0 };
      damageStats[r].count += 1;
      damageStats[r].loss += (parseFloat(dw.totalLoss) || 0);
    });

    const activeTab = window.App.categoryTab || "all";
    const selectedCatTabs = (Array.isArray(window.App.categoryTabs) && window.App.categoryTabs.length > 0)
      ? window.App.categoryTabs
      : [activeTab];
    const searchQuery = (window.App.categorySearchQuery || "").toLowerCase().trim();

    // Counts for tabs (including unified units)
    const totalCount = allUnifiedItems.length;
    const typeCounts = {
      product: 0, unit: mappedUnits.length, courier: 0, brand: 0, expense: 0, income: 0,
      customer_tier: 0, supplier_group: 0, asset: 0,
      damage_reason: 0, leave_type: 0
    };
    categories.forEach(c => {
      const t = c.type || "product";
      if (typeCounts[t] !== undefined) typeCounts[t]++;
      else typeCounts.product++;
    });

    // Filter unified items (supports multi-select categories)
    let filteredCategories = [...allUnifiedItems];
    if (!selectedCatTabs.includes("all")) {
      filteredCategories = filteredCategories.filter(c => {
        return selectedCatTabs.some(tabKey => {
          if (tabKey === "product") return (c.type === "product" || !c.type) && !c._isUnitStore;
          return c.type === tabKey;
        });
      });
    }
    if (searchQuery) {
      filteredCategories = filteredCategories.filter(c => 
        (c.name || "").toLowerCase().includes(searchQuery) ||
        (c.notes || "").toLowerCase().includes(searchQuery)
      );
    }

    // Sort alphabetically by name
    filteredCategories.sort((a, b) => (a.name || "").localeCompare(b.name || "", "bn"));

    // Pagination
    const totalFilteredCount = filteredCategories.length;
    const itemsPerPage = getItemsPerPage("categories");
    const currentPage = getActivePage("categories");
    const totalPages = Math.ceil(totalFilteredCount / itemsPerPage) || 1;
    const activePage = Math.min(Math.max(currentPage, 1), totalPages);
    if (activePage !== currentPage) {
      setActivePage("categories", activePage);
    }
    const startIndex = (activePage - 1) * itemsPerPage;
    const paginatedCategories = filteredCategories.slice(startIndex, startIndex + itemsPerPage);

    window.App._paginationCallbacks["categories"] = function() {
      renderCategories(container);
    };

    const headerHtml = window.App.renderPageHeader({
      title: _txt("Categories & Units", "ক্যাটাগরি ও একক"),
      icon: "🏷️",
      totalCount: totalCount,
      fallback: "products",
      breadcrumbs: [
        { label: _txt("Dashboard", "ড্যাশবোর্ড"), view: "dashboard" },
        { label: _txt("Products", "পণ্য তালিকা"), view: "products" },
        { label: _txt("Categories & Units", "ক্যাটাগরি ও একক") }
      ],
      enablePrint: true,
      enableExport: true,
      printTableSelector: "#categoriesTable",
      exportTableSelector: "#categoriesTable",
      exportFilename: "categories_and_units_hub",
      actionsHtml: `
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-outline" onclick="App.confirmRestoreDefaultCategories()" title="${_txt('Restore standard built-in categories and units', 'ডিফল্ট ক্যাটাগরি ও এককগুলো রিস্টোর বা সিড করুন')}">
            🔄 ${_txt("Restore Defaults", "ডিফল্ট সিড")}
          </button>
          <button class="btn btn-primary" onclick="App.openAddCategoryModal('${activeTab !== 'all' ? activeTab : 'product'}')">
            ➕ ${activeTab === 'unit' ? _txt("New Unit", "নতুন একক যোগ") : _txt("New Category / Unit", "নতুন ক্যাটাগরি / একক")}
          </button>
        </div>
      `
    });

    // Helper map of parents
    const catMap = {};
    categories.forEach(c => { catMap[c.id] = c.name; });

    window.App.safeSetHtml(container, `
      <div class="card" style="margin-bottom:24px;">
        ${headerHtml}

        <!-- 4 Bilingual & Balanced KPI Summary Grid -->
        <div class="product-kpi-grid" style="margin: 0 16px 14px 16px; padding-top:4px;">
          <!-- 1. Total Categories & Units -->
          <div class="product-kpi-card" style="border-left: 4px solid var(--primary); padding:10px 12px;">
            <div class="product-kpi-label" style="font-size:11px; font-weight:700;">🏷️ ${_txt("CATEGORIES & UNITS", "মোট ক্যাটাগরি ও একক")}</div>
            <div class="product-kpi-val" style="color:var(--primary); font-size:18px; font-weight:700; font-family:monospace;">${totalCount} <span style="font-size:12px; font-weight:600; color:var(--text-muted);">${_txt("Total", "টি")}</span></div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px; line-height:1.3;">
              🛍️ ${typeCounts.product} ${_txt("Products", "পণ্য")} • ⚖️ ${typeCounts.unit} ${_txt("Units", "একক")} • 🏷️ ${typeCounts.brand} ${_txt("Brands", "ব্র্যান্ড")}
            </div>
          </div>

          <!-- 2. Product Categories Valuation -->
          <div class="product-kpi-card" style="border-left: 4px solid var(--primary); padding:10px 12px;">
            <div class="product-kpi-label" style="font-size:11px; font-weight:700;">🛍️ ${_txt("PRODUCTS & INVENTORY", "পণ্য ও স্টক")}</div>
            <div class="product-kpi-val" style="color:var(--primary); font-size:18px; font-weight:700; font-family:monospace;">${typeCounts.product} <span style="font-size:11px; font-weight:600; color:var(--text-muted);">(${products.length} ${_txt("Items", "টি পণ্য")})</span></div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px; line-height:1.3;">
              ${_txt("Stock Valuation:", "মজুদ মূল্য:")} <strong style="color:var(--text-main); font-family:monospace;">${formatMoney(totalStockValuation)}</strong>
            </div>
          </div>

          <!-- 3. Measurement Units -->
          <div class="product-kpi-card" style="border-left: 4px solid #10b981; padding:10px 12px;">
            <div class="product-kpi-label" style="font-size:11px; font-weight:700;">⚖️ ${_txt("MEASUREMENT UNITS", "পরিমাপের একক")}</div>
            <div class="product-kpi-val" style="color:#059669; font-size:18px; font-weight:700; font-family:monospace;">${typeCounts.unit} <span style="font-size:11px; font-weight:600; color:var(--text-muted);">(${_txt("Active Units", "টি একক")})</span></div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px; line-height:1.3;">
              🚚 ${_txt("Couriers:", "কুরিয়ার:")} <strong style="color:#d97706; font-family:monospace;">${typeCounts.courier} ${_txt("Channels", "টি")}</strong>
            </div>
          </div>

          <!-- 4. Expense & Budget Management -->
          <div class="product-kpi-card" style="border-left: 4px solid #ef4444; padding:10px 12px;">
            <div class="product-kpi-label" style="font-size:11px; font-weight:700;">💸 ${_txt("EXPENSE & BUDGETS", "দোকান খরচ ও বাজেট")}</div>
            <div class="product-kpi-val" style="color:#dc2626; font-size:18px; font-weight:700; font-family:monospace;">${typeCounts.expense} <span style="font-size:11px; font-weight:600; color:var(--text-muted);">(${expenses.length} ${_txt("Vouchers", "ভাউচার")})</span></div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px; line-height:1.3;">
              ${_txt("Total Spent:", "নথিভুক্ত ব্যয়:")} <strong style="color:#dc2626; font-family:monospace;">${formatMoney(totalExpAmount)}</strong>
            </div>
          </div>
        </div>

        <!-- Unified Category Tabs + Search Bar -->
        <div style="padding:12px 16px; border-top:1px solid var(--border-color); border-bottom:1px solid var(--border-color); background:var(--bg-surface-alt); display:flex; flex-direction:column; gap:10px;">
          ${(() => {
            window.App.setCategoryTab = function(tab) {
              window.App.categoryTab = tab || "all";
              window.App.categoryTabs = [window.App.categoryTab];
              setActivePage("categories", 1);
              if (window.App.currentView === "categories") {
                renderCategories(document.getElementById("viewContainer"));
              }
            };
            const catItems = [
              { value: "all", label: _txt("All", "সব"), count: totalCount },
              { value: "product", label: _txt("Product Categories", "পণ্যের ক্যাটাগরি"), count: typeCounts.product },
              { value: "unit", label: _txt("Measurement Units", "পরিমাপের একক"), count: typeCounts.unit },
              { value: "brand", label: _txt("Brands & Makers", "ব্র্যান্ড ও প্রস্তুতকারক"), count: typeCounts.brand },
              { value: "courier", label: _txt("Courier Partners", "কুরিয়ার ও ডেলিভারি"), count: typeCounts.courier },
              { value: "damage_reason", label: _txt("Damage Reasons", "ড্যামেজের কারণ"), count: typeCounts.damage_reason },
              { value: "expense", label: _txt("Expense Categories", "দোকান খরচের খাত"), count: typeCounts.expense },
              { value: "income", label: _txt("Income Categories", "অন্যান্য আয়ের খাত"), count: typeCounts.income },
              { value: "customer_tier", label: _txt("Customer Groups", "কাস্টমার গ্রুপ"), count: typeCounts.customer_tier },
              { value: "supplier_group", label: _txt("Supplier Groups", "মহাজন গ্রুপ"), count: typeCounts.supplier_group },
              { value: "asset", label: _txt("Fixed Assets", "স্থায়ী সম্পদ খাত"), count: typeCounts.asset },
              { value: "leave_type", label: _txt("HR & Leaves", "স্টাফ ছুটির ধরন"), count: typeCounts.leave_type },
            ];
            return `
              ${window.App.buildTabsHtml({
                ariaLabel: _txt("Category & Unit Types", "ক্যাটাগরি ও এককের ধরনসমূহ"),
                active: selectedCatTabs[0] || activeTab || "all",
                onSelectExpr: "App.setCategoryTab",
                compact: true,
                items: catItems
              })}
              <div style="position:relative; width:100%; max-width:420px;">
                <input type="text" id="categorySearchInputDesktop" class="form-control" style="padding-left:34px; padding-right:32px; height:38px; background:var(--bg-surface);" placeholder="${_txt('Search categories or units...', 'ক্যাটাগরি বা একক খুঁজুন...')}" value="${escapeHtml(window.App.categorySearchQuery || '')}" oninput="App.filterCategoriesList(this.value)" />
                <span style="position:absolute; left:11px; top:50%; transform:translateY(-50%); color:var(--text-muted); pointer-events:none; font-size:13px;">🔍</span>
                ${window.App.categorySearchQuery ? `
                  <button type="button" onclick="App.filterCategoriesList('')" aria-label="${_txt('Clear search', 'সার্চ মুছুন')}" style="position:absolute; right:8px; top:50%; transform:translateY(-50%); border:none; background:transparent; cursor:pointer; color:var(--text-muted); font-weight:700;">✕</button>
                ` : ''}
              </div>
            `;
          })()}
        </div>

        <div id="categoriesListArea">
        ${paginatedCategories.length === 0 ? `
          <div style="text-align:center; padding:48px 16px;">
            <div style="font-size:36px; margin-bottom:12px;">📂</div>
            <div style="font-size:16px; font-weight:700; color:var(--text-color); margin-bottom:6px;">
              ${_txt("No matching categories or units found", "মনোনীত ফিল্টারে কোনো ক্যাটাগরি বা একক পাওয়া যায়নি")}
            </div>
            <p style="font-size:13px; color:var(--text-muted); margin-bottom:18px; max-width:400px; margin-left:auto; margin-right:auto;">
              ${_txt("Try searching with different keywords, change tab, or create a new item.", "অন্য ফিল্টার বা সার্চ দিয়ে চেষ্টা করুন অথবা নতুন ক্যাটাগরি বা একক তৈরি করুন।")}
            </p>
            <div style="display:inline-flex; gap:8px;">
              <button class="btn btn-outline" onclick="App.filterCategoriesList(''); App.setCategoryTabFilter('all');">
                🔄 ${_txt("Reset Filter", "ফিল্টার রিসেট")}
              </button>
              <button class="btn btn-primary" onclick="App.openAddCategoryModal('${activeTab !== 'all' ? activeTab : 'product'}')">
                ➕ ${_txt("Add New", "নতুন যোগ করুন")}
              </button>
            </div>
          </div>
        ` : `
          <!-- Desktop Table View -->
          <div class="responsive-desktop-table table-container" style="margin-bottom:0;">
            <table id="categoriesTable" class="table">
              <thead>
                <tr style="background:var(--bg-surface-alt);">
                  <th style="width:45px; text-align:center;">#</th>
                  <th>${_txt("Category / Unit Name", "ক্যাটাগরি / এককের নাম")}</th>
                  <th style="width:150px;">${_txt("Classification", "খাতের ধরন")}</th>
                  <th>${_txt("Connected Records & Status", "সংযুক্ত তথ্য ও আর্থিক স্থিতি")}</th>
                  <th style="width:130px; text-align:center;">${_txt("Budget / Lock", "বাজেট / স্ট্যাটাস")}</th>
                  <th style="text-align:right; width:180px;">${_txt("Actions", "অ্যাকশন")}</th>
                </tr>
              </thead>
              <tbody>
                ${paginatedCategories.map((c, idx) => {
                  const type = c.type || 'product';
                  const typeMeta = {
                    product:        { icon: '🛍️', badge: 'bg-primary-lt c-primary', labelBn: 'পণ্যের ক্যাটাগরি', labelEn: 'Product Category' },
                    unit:           { icon: '⚖️', badge: 'bg-success-lt c-success', labelBn: 'পরিমাপের একক', labelEn: 'Measurement Unit' },
                    courier:        { icon: '🚚', badge: 'bg-warning-lt c-warning', labelBn: 'কুরিয়ার ও ডেলিভারি', labelEn: 'Courier Partner' },
                    brand:          { icon: '🏷️', badge: 'bg-info-lt c-info',       labelBn: 'ব্র্যান্ড ও প্রস্তুতকারক', labelEn: 'Brand / Maker' },
                    expense:        { icon: '💸', badge: 'bg-danger-lt c-danger',   labelBn: 'দোকান খরচ খাত', labelEn: 'Expense Category' },
                    income:         { icon: '💰', badge: 'bg-success-lt c-success', labelBn: 'অন্যান্য আয়ের খাত', labelEn: 'Income Category' },
                    mfs_wallet:     { icon: '📱', badge: 'bg-primary-lt c-primary', labelBn: 'MFS / ডিজিটাল ওয়ালেট', labelEn: 'MFS Wallet' },
                    customer_tier:  { icon: '👥', badge: 'bg-info-lt c-info',       labelBn: 'কাস্টমার গ্রুপ / টিয়ার', labelEn: 'Customer Tier' },
                    supplier_group: { icon: '🏭', badge: 'bg-info-lt c-info',       labelBn: 'মহাজন গ্রুপ', labelEn: 'Supplier Group' },
                    asset:          { icon: '🏢', badge: 'bg-success-lt c-success', labelBn: 'স্থায়ী সম্পদ খাত', labelEn: 'Fixed Asset' },
                    damage_reason:  { icon: '⚠️', badge: 'bg-danger-lt c-danger',   labelBn: 'ড্যামেজের কারণ', labelEn: 'Damage Reason' },
                    leave_type:     { icon: '👔', badge: 'bg-warning-lt c-warning', labelBn: 'স্টাফ ছুটির ধরন', labelEn: 'Leave Type' }
                  }[type] || { icon: '📂', badge: 'bg-info-lt', labelBn: type, labelEn: type };

                  let connectedHtml = "";
                  let attachedCount = 0;
                  let budgetHtml = "";

                  if (type === 'unit') {
                    const st = unitStats[c.name] || { count: 0, qty: 0, val: 0 };
                    attachedCount = st.count;
                    connectedHtml = `
                      <div style="font-weight:700; color:var(--text-main);">
                        ${st.count > 0 ? (st.count + " " + _txt("Products using unit", "টি পণ্যে ব্যবহৃত")) : _txt("Unused unit", "অব্যবহৃত একক")}
                      </div>
                      <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
                        ${_txt("Stock:", "মজুদ:")} <strong style="font-family:monospace;">${st.qty}</strong> • ${_txt("Valuation:", "মূল্য:")} <strong style="color:var(--primary); font-family:monospace;">${formatMoney(st.val)}</strong>
                      </div>
                    `;
                  } else if (type === 'courier') {
                    const st = courierStats[c.name] || { count: 0, cod: 0, fee: 0 };
                    attachedCount = st.count;
                    connectedHtml = `
                      <div style="font-weight:700; color:var(--text-main);">
                        ${st.count > 0 ? (st.count + " " + _txt("Parcels handled", "টি ডেলিভারি পার্সেল")) : _txt("No deliveries yet", "কোনো ডেলিভারি রেকর্ড নেই")}
                      </div>
                      <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
                        ${_txt("COD Amount:", "COD কন্ডিশন:")} <strong style="color:var(--primary); font-family:monospace;">${formatMoney(st.cod)}</strong> • ${_txt("Fee:", "ফি:")} <strong style="font-family:monospace;">${formatMoney(st.fee)}</strong>
                      </div>
                    `;
                  } else if (type === 'brand') {
                    const st = brandStats[c.name] || { count: 0, qty: 0, val: 0 };
                    attachedCount = st.count;
                    connectedHtml = `
                      <div style="font-weight:700; color:var(--text-main);">
                        ${st.count > 0 ? (st.count + " " + _txt("Products under brand", "টি পণ্য নিবন্ধিত")) : _txt("No products under brand", "কোনো পণ্য নেই")}
                      </div>
                      <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
                        ${_txt("Stock:", "মজুদ:")} <strong style="font-family:monospace;">${st.qty}</strong> • ${_txt("Stock Value:", "স্টক মূল্য:")} <strong style="color:var(--primary); font-family:monospace;">${formatMoney(st.val)}</strong>
                      </div>
                    `;
                  } else if (type === 'expense') {
                    const st = expStats[c.name] || { count: 0, amount: 0 };
                    attachedCount = st.count;
                    connectedHtml = `
                      <div style="font-weight:700; color:var(--text-main);">
                        ${st.count > 0 ? (st.count + " " + _txt("Expense vouchers", "টি খরচের ভাউচার")) : _txt("No expense records", "কোনো খরচ নেই")}
                      </div>
                      <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
                        ${_txt("Total Spent:", "মোট খরচ:")} <strong style="color:#dc2626; font-family:monospace;">${formatMoney(st.amount)}</strong>
                      </div>
                    `;
                    if (c.monthlyBudget && parseFloat(c.monthlyBudget) > 0) {
                      const budget = parseFloat(c.monthlyBudget);
                      const pct = Math.min(100, Math.round((st.amount / budget) * 100));
                      const isOver = st.amount > budget;
                      budgetHtml = `
                        <div>
                          <div style="font-size:10px; font-weight:700; color:${isOver ? '#dc2626' : 'var(--text-muted)'}; margin-bottom:2px;">
                            ${isOver ? _txt('⚠️ Over Budget', '⚠️ ওভার বাজেট') : _txt('Budget:', 'বাজেট:')} ${pct}%
                          </div>
                          <div style="width:100%; height:5px; background:var(--bg-surface-alt); border-radius:3px; overflow:hidden;">
                            <div style="width:${pct}%; height:100%; background:${isOver ? '#dc2626' : (pct > 80 ? '#f59e0b' : '#10b981')};"></div>
                          </div>
                          <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${_txt("Limit:", "সীমা:")} ${formatMoney(budget)}</div>
                        </div>
                      `;
                    }
                  } else if (type === 'income') {
                    const st = incStats[c.name] || { count: 0, amount: 0 };
                    attachedCount = st.count;
                    connectedHtml = `
                      <div style="font-weight:700; color:var(--text-main);">
                        ${st.count > 0 ? (st.count + " " + _txt("Income vouchers", "টি আয়ের ভাউচার")) : _txt("No income records", "কোনো আয় নেই")}
                      </div>
                      <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
                        ${_txt("Total Income:", "মোট প্রাপ্তি:")} <strong style="color:#16a34a; font-family:monospace;">${formatMoney(st.amount)}</strong>
                      </div>
                    `;
                  } else if (type === 'asset') {
                    const st = assetStats[c.name] || { count: 0, val: 0 };
                    attachedCount = st.count;
                    connectedHtml = `
                      <div style="font-weight:700; color:var(--text-main);">
                        ${st.count > 0 ? (st.count + " " + _txt("Fixed Assets", "টি স্থায়ী সম্পদ")) : _txt("No assets recorded", "কোনো সম্পদ নেই")}
                      </div>
                      <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
                        ${_txt("Current Value:", "বর্তমান মূল্য:")} <strong style="color:var(--primary); font-family:monospace;">${formatMoney(st.val)}</strong>
                      </div>
                    `;
                  } else if (type === 'damage_reason') {
                    const st = damageStats[c.name] || { count: 0, loss: 0 };
                    attachedCount = st.count;
                    connectedHtml = `
                      <div style="font-weight:700; color:var(--text-main);">
                        ${st.count > 0 ? (st.count + " " + _txt("Damage records", "টি ড্যামেজ রেকর্ড")) : _txt("No damage records", "কোনো ড্যামেজ রেকর্ড নেই")}
                      </div>
                      <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
                        ${_txt("Total Loss:", "মোট লোকসান:")} <strong style="color:#dc2626; font-family:monospace;">${formatMoney(st.loss)}</strong>
                      </div>
                    `;
                  } else {
                    const st = prodStats[c.name] || { count: 0, qty: 0, val: 0 };
                    attachedCount = st.count;
                    connectedHtml = `
                      <div style="font-weight:700; color:var(--text-main);">
                        ${st.count > 0 ? (st.count + " " + _txt("Products registered", "টি পণ্য নিবন্ধিত")) : _txt("No products registered", "কোনো পণ্য যুক্ত নেই")}
                      </div>
                      <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
                        ${_txt("Stock:", "মজুদ:")} <strong style="font-family:monospace;">${st.qty}</strong> • ${_txt("Valuation:", "মূল্য:")} <strong style="color:var(--primary); font-family:monospace;">${formatMoney(st.val)}</strong>
                      </div>
                    `;
                  }

                  const parentName = c.parentId && catMap[c.parentId] ? catMap[c.parentId] : null;
                  const editAction = type === 'unit' ? `App.openEditUnitModal('${c.id}')` : `App.openEditCategoryModal('${c.id}')`;
                  const deleteAction = type === 'unit' ? `App.deleteUnit('${c.id}')` : `App.deleteCategory('${c.id}')`;

                  return `
                    <tr style="border-bottom:1px solid var(--border-color);">
                      <td style="color:var(--text-muted); font-weight:700; text-align:center; font-family:monospace;">${startIndex + idx + 1}</td>
                      <td>
                        <div style="display:flex; align-items:flex-start; gap:8px;">
                          <span style="font-size:18px; line-height:1.2;">${typeMeta.icon}</span>
                          <div>
                            <span style="font-weight:700; font-size:13.5px; color:var(--text-main);">${escapeHtml(c.name)}</span>
                            ${parentName ? `<div style="font-size:10.5px; color:var(--primary); font-weight:600; margin-top:1px;">↳ ${_txt("Parent:", "প্যারেন্ট:")} ${escapeHtml(parentName)}</div>` : ''}
                            ${c.notes ? `<div style="font-size:10.5px; color:var(--text-muted); margin-top:1px;">📝 ${escapeHtml(c.notes)}</div>` : ''}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span class="stat-badge ${typeMeta.badge}" style="font-size:10.5px; font-weight:700; padding:2px 7px;">
                          ${isBn ? typeMeta.labelBn : typeMeta.labelEn}
                        </span>
                      </td>
                      <td>
                        ${connectedHtml}
                      </td>
                      <td style="text-align:center;">
                        ${budgetHtml || (attachedCount > 0 ? `
                          <span class="badge" style="background:rgba(15, 118, 110, 0.1); color:var(--primary); font-weight:700; font-size:10.5px; padding:2px 7px;" title="${_txt('Protected due to linked records', 'যুক্ত থাকা ডাটার কারণে সংরক্ষিত')}">
                            🔒 ${attachedCount} ${_txt("Linked", "লিংকড")}
                          </span>
                        ` : `
                          <span class="badge" style="background:rgba(16,185,129,0.1); color:#10b981; font-weight:700; font-size:10.5px; padding:2px 7px;">
                            🟢 ${_txt("Empty", "খালি")}
                          </span>
                        `)}
                      </td>
                      <td style="text-align:right; white-space:nowrap;">
                        <div style="display:inline-flex; gap:4px;">
                          ${attachedCount > 0 ? `
                            <button class="btn btn-xs btn-outline" style="border-color:var(--primary); color:var(--primary); font-weight:700;" onclick="App.showCategoryDrillDownModal('${c.id}')" title="${_txt('View connected records', 'সংযুক্ত সকল রেকর্ডের বিস্তারিত তালিকা')}">
                              👁️ ${_txt("List", "তালিকা")} (${attachedCount})
                            </button>
                          ` : ''}
                          <button class="btn btn-xs btn-outline" onclick="${editAction}" title="${_txt('Edit', 'সম্পাদনা করুন')}">
                            ✏️ ${_txt("Edit", "এডিট")}
                          </button>
                          <button class="btn btn-xs btn-outline c-danger" onclick="${deleteAction}" title="${_txt('Delete', 'মুছে ফেলুন')}">
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>

          <!-- Mobile Touch Cards View -->
          <div class="responsive-mobile-list" style="padding:12px; display:flex; flex-direction:column; gap:10px;">
            ${paginatedCategories.map((c, idx) => {
              const type = c.type || 'product';
              const typeMeta = {
                product:        { icon: '🛍️', badge: 'bg-primary-lt c-primary', labelBn: 'পণ্য', labelEn: 'Product' },
                unit:           { icon: '⚖️', badge: 'bg-success-lt c-success', labelBn: 'পরিমাপ একক', labelEn: 'Unit' },
                courier:        { icon: '🚚', badge: 'bg-warning-lt c-warning', labelBn: 'কুরিয়ার', labelEn: 'Courier' },
                brand:          { icon: '🏷️', badge: 'bg-info-lt c-info',       labelBn: 'ব্র্যান্ড', labelEn: 'Brand' },
                expense:        { icon: '💸', badge: 'bg-danger-lt c-danger',   labelBn: 'খরচ', labelEn: 'Expense' },
                income:         { icon: '💰', badge: 'bg-success-lt c-success', labelBn: 'আয়', labelEn: 'Income' },
                customer_tier:  { icon: '👥', badge: 'bg-info-lt c-info',       labelBn: 'কাস্টমার গ্রুপ', labelEn: 'Customer Tier' },
                supplier_group: { icon: '🏭', badge: 'bg-info-lt c-info',       labelBn: 'মহাজন গ্রুপ', labelEn: 'Supplier Group' },
                asset:          { icon: '🏢', badge: 'bg-success-lt c-success', labelBn: 'স্থায়ী সম্পদ', labelEn: 'Fixed Asset' },
                damage_reason:  { icon: '⚠️', badge: 'bg-danger-lt c-danger',   labelBn: 'ড্যামেজের কারণ', labelEn: 'Damage Reason' },
                leave_type:     { icon: '👔', badge: 'bg-warning-lt c-warning', labelBn: 'ছুটির ধরন', labelEn: 'Leave Type' }
              }[type] || { icon: '📂', badge: 'bg-info-lt', labelBn: type, labelEn: type };

              let attachedCount = 0;
              let budgetHtml = "";
              if (type === 'unit') {
                attachedCount = (unitStats[c.name] || { count: 0 }).count;
              } else if (type === 'courier') {
                attachedCount = (courierStats[c.name] || { count: 0 }).count;
              } else if (type === 'brand') {
                attachedCount = (brandStats[c.name] || { count: 0 }).count;
              } else if (type === 'expense') {
                const st = expStats[c.name] || { count: 0, amount: 0 };
                attachedCount = st.count;
                if (c.monthlyBudget && parseFloat(c.monthlyBudget) > 0) {
                  const budget = parseFloat(c.monthlyBudget);
                  const pct = Math.min(100, Math.round((st.amount / budget) * 100));
                  const isOver = st.amount > budget;
                  budgetHtml = `
                    <div style="margin-top:6px; padding:6px 8px; background:var(--bg-surface-alt); border-radius:6px;">
                      <div style="display:flex; justify-content:space-between; font-size:10px; font-weight:700; margin-bottom:2px; color:${isOver ? '#dc2626' : 'var(--text-muted)'};">
                        <span>${isOver ? '⚠️ ওভার বাজেট' : 'বাজেট:'} ${pct}%</span>
                        <span>খরচ: ${formatMoney(st.amount)} / ${formatMoney(budget)}</span>
                      </div>
                      <div style="width:100%; height:4px; background:var(--border-color); border-radius:2px; overflow:hidden;">
                        <div style="width:${pct}%; height:100%; background:${isOver ? '#dc2626' : (pct > 80 ? '#f59e0b' : '#10b981')};"></div>
                      </div>
                    </div>
                  `;
                }
              } else if (type === 'income') {
                attachedCount = (incStats[c.name] || { count: 0 }).count;
              } else if (type === 'asset') {
                attachedCount = (assetStats[c.name] || { count: 0 }).count;
              } else if (type === 'damage_reason') {
                attachedCount = (damageStats[c.name] || { count: 0 }).count;
              } else {
                attachedCount = (prodStats[c.name] || { count: 0 }).count;
              }

              const parentName = c.parentId && catMap[c.parentId] ? catMap[c.parentId] : null;
              const editAction = type === 'unit' ? `App.openEditUnitModal('${c.id}')` : `App.openEditCategoryModal('${c.id}')`;
              const deleteAction = type === 'unit' ? `App.deleteUnit('${c.id}')` : `App.deleteCategory('${c.id}')`;

              return `
                <div class="app-mobile-card" style="padding:12px 14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 3px rgba(0,0,0,0.03);">
                  <div class="amc-header" style="align-items:flex-start; margin-bottom:6px;">
                    <div class="amc-header-left" style="gap:10px;">
                      <div class="amc-icon" style="width:36px; height:36px; border-radius:8px; font-size:18px; background:var(--bg-surface-alt); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                        ${typeMeta.icon}
                      </div>
                      <div class="amc-title-box">
                        <div class="amc-title" style="font-size:14px; font-weight:700; color:var(--text-color); margin-bottom:2px;">
                          ${escapeHtml(c.name)}
                        </div>
                        <div class="amc-subtitle" style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                          <span class="stat-badge ${typeMeta.badge}" style="font-size:10px; padding:2px 6px; font-weight:700;">${isBn ? typeMeta.labelBn : typeMeta.labelEn}</span>
                          ${attachedCount > 0 ? `
                            <span class="badge" style="background:rgba(15, 118, 110, 0.1); color:var(--primary); font-weight:700; font-size:10px; padding:2px 6px;">
                              🔒 ${attachedCount} ${_txt("Linked", "লিংকড")}
                            </span>
                          ` : `
                            <span class="badge" style="background:rgba(16,185,129,0.1); color:#10b981; font-weight:700; font-size:10px; padding:2px 6px;">
                              🟢 ${_txt("Empty", "খালি")}
                            </span>
                          `}
                          ${parentName ? `<span style="font-size:10.5px; color:var(--primary); font-weight:600;">↳ ${escapeHtml(parentName)}</span>` : ''}
                        </div>
                        ${c.notes ? `<div style="font-size:10.5px; color:var(--text-muted); margin-top:3px;">📝 ${escapeHtml(c.notes)}</div>` : ''}
                      </div>
                    </div>
                  </div>

                  ${budgetHtml}

                  <div style="display:flex; justify-content:flex-end; gap:6px; margin-top:8px; border-top:1px dashed var(--border-color); padding-top:8px;">
                    ${attachedCount > 0 ? `
                      <button type="button" class="btn btn-xs btn-outline" style="border-color:var(--primary); color:var(--primary); font-weight:700; min-height:30px;" onclick="App.showCategoryDrillDownModal('${c.id}')">
                        👁️ ${_txt("List", "তালিকা")} (${attachedCount})
                      </button>
                    ` : ''}
                    <button type="button" class="btn btn-xs btn-outline" onclick="${editAction}" style="font-weight:600; min-height:30px;">
                      ✏️ ${_txt("Edit", "এডিট")}
                    </button>
                    <button type="button" class="btn btn-xs btn-outline c-danger" onclick="${deleteAction}" style="font-weight:600; min-height:30px;">
                      🗑️ ${_txt("Delete", "মুছুন")}
                    </button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>

          <!-- Bottom Pagination Bar -->
          <div style="padding:12px 16px; border-top:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; font-size:12.5px; background:var(--bg-surface);">
            <div style="color:var(--text-muted); font-weight:600;">
              ${_txt("Showing", "প্রদর্শন:")} <strong>${totalFilteredCount > 0 ? (startIndex + 1) : 0} - ${Math.min(startIndex + itemsPerPage, totalFilteredCount)}</strong> ${_txt("of", "মোট")} <strong>${totalFilteredCount}</strong> ${_txt("items", "টি")}
            </div>
            <div>
              ${renderPagination("categories", totalFilteredCount)}
            </div>
          </div>
        `}
        </div>
      </div>
    `);
  }

  window.renderCategories = renderCategories;

  // VIEW 18: UNITS (Unified into Categories & Units Hub)
  async function renderUnits(container) {
    if (window.App) {
      window.App.categoryTab = "unit";
    }
    return await renderCategories(container);
  }

  window.renderExpenses = renderExpenses;
  window.renderIncome = renderIncome;
  window.renderInvoices = renderInvoices;
  window.renderBarcodeTools = renderBarcodeTools;
  window.renderCategories = renderCategories;
  window.renderUnits = renderUnits;

