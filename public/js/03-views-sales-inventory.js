/* Shop Management Pro — Module 03: Dashboard, POS, Products, Stock History, Purchases, Customers & Suppliers Views */
  async function renderDashboard(container) {
    const isMod = (k) => (typeof window.App?.isModuleEnabled === "function" ? window.App.isModuleEnabled(k) : true);
    const [
      sales,
      purchases,
      income,
      expenses,
      products,
      customers,
      suppliers,
      customerPayments,
      supplierPayments,
      salesReturns,
      purchaseReturns,
      recurringBills,
      emiPlans
    ] = await Promise.all([
      dbGetAll("sales"),
      dbGetAll("purchases"),
      dbGetAll("income"),
      dbGetAll("expenses"),
      dbGetAll("products"),
      dbGetAll("customers"),
      dbGetAll("suppliers"),
      dbGetAll("customerPayments"),
      dbGetAll("supplierPayments"),
      dbGetAll("salesReturns"),
      dbGetAll("purchaseReturns"),
      dbGetAll("recurringTransactions"),
      dbGetAll("emiPlans")
    ]);

    const todayStr = new Date().toISOString().split("T")[0];
    const nowTime = new Date().getTime();

    // 1. Sales & Returns calculations
    const todaySalesList = sales.filter(s => (s.createdAt && s.createdAt.startsWith(todayStr)) || (s.date && s.date.startsWith(todayStr)));
    const todaySalesGross = todaySalesList.reduce((sum, s) => sum + (parseFloat(s.grandTotal) || 0), 0);
    const todaySalesPaid = todaySalesList.reduce((sum, s) => sum + (parseFloat(s.paidAmount) || 0), 0);
    const todaySalesDue = todaySalesList.reduce((sum, s) => sum + (parseFloat(s.dueAmount) || 0), 0);

    const todaySRList = salesReturns.filter(sr => (sr.createdAt && sr.createdAt.startsWith(todayStr)) || (sr.date && sr.date.startsWith(todayStr)));
    const todaySalesReturnAmt = todaySRList.reduce((sum, sr) => sum + (parseFloat(sr.totalReturnAmount ?? sr.total) || 0), 0);
    const todaySRCashRefund = todaySRList.filter(sr => sr.refundMethod === "cash_refund" || sr.refundMethod === "cash" || sr.refundMethod === "Cash").reduce((sum, sr) => sum + (parseFloat(sr.totalReturnAmount ?? sr.total) || 0), 0);

    const todayPRList = purchaseReturns.filter(pr => (pr.createdAt && pr.createdAt.startsWith(todayStr)) || (pr.date && pr.date.startsWith(todayStr)));
    const todayPurchaseReturnAmt = todayPRList.reduce((sum, pr) => sum + (parseFloat(pr.totalReturnAmount ?? pr.total) || 0), 0);
    const todayPRCashReceived = todayPRList.filter(pr => pr.refundMethod === "cash_received" || pr.refundMethod === "cash" || pr.refundMethod === "Cash").reduce((sum, pr) => sum + (parseFloat(pr.totalReturnAmount ?? pr.total) || 0), 0);

    const todaySales = Math.max(0, todaySalesGross - todaySalesReturnAmt);

    // 2. Purchases calculations
    const todayPurchasesList = purchases.filter(p => p.createdAt && p.createdAt.startsWith(todayStr));
    const todayPurchase = todayPurchasesList.reduce((sum, p) => sum + (parseFloat(p.total) || 0), 0);
    const todayPurchasesPaid = todayPurchasesList.reduce((sum, p) => sum + (parseFloat(p.paid) || 0), 0);

    // 3. Incomes & Expenses
    const todayIncomeList = income.filter(i => i.date === todayStr || (i.createdAt && i.createdAt.startsWith(todayStr)));
    const todayIncome = todayIncomeList.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);

    const todayExpenseList = expenses.filter(e => e.date === todayStr || (e.createdAt && e.createdAt.startsWith(todayStr)));
    const todayExpense = todayExpenseList.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);

    // 4. Profit & COGS (Adjusted for Sales Returns COGS)
    let todayCOGS = 0;
    todaySalesList.forEach(s => {
      if (s.items && Array.isArray(s.items)) {
        s.items.forEach(item => {
          const qty = parseFloat(item.quantity) || 0;
          const pMatched = products.find(p => String(p.id) === String(item.productId || item.id));
          const cost = parseFloat(item.purchasePrice !== undefined && parseFloat(item.purchasePrice) > 0 ? item.purchasePrice : (pMatched ? (pMatched.purchasePrice || pMatched.buyPrice || pMatched.costPrice || 0) : 0)) || 0;
          todayCOGS += cost * qty;
        });
      }
    });

    let todaySalesReturnCOGS = 0;
    todaySRList.forEach(sr => {
      if (sr.items && Array.isArray(sr.items)) {
        sr.items.forEach(item => {
          const qty = parseFloat(item.quantity) || 0;
          const pMatched = products.find(p => String(p.id) === String(item.productId || item.id));
          const cost = parseFloat(item.purchasePrice !== undefined ? item.purchasePrice : (pMatched ? (pMatched.purchasePrice || pMatched.buyPrice || 0) : 0)) || 0;
          todaySalesReturnCOGS += cost * qty;
        });
      }
    });

    const adjustedTodayCOGS = Math.max(0, todayCOGS - todaySalesReturnCOGS);
    const todayGrossProfit = todaySales - adjustedTodayCOGS;
    const todayNetProfit = todayGrossProfit + todayIncome - todayExpense;
    const profitMarginPct = todaySales > 0 ? ((todayNetProfit / todaySales) * 100).toFixed(1) : 0;

    // 5. Cash Inflow & Outflow
    const todayCustPayments = customerPayments.filter(cp => cp.date === todayStr || (cp.createdAt && cp.createdAt.startsWith(todayStr)));
    const todayCustPaid = todayCustPayments.reduce((sum, cp) => sum + (parseFloat(cp.amount) || 0), 0);
    const cashReceivedToday = Math.max(0, (todaySalesPaid + todayCustPaid + todayIncome + todayPRCashReceived) - todaySRCashRefund);
    const netCashFlow = (todaySalesPaid + todayCustPaid + todayIncome + todayPRCashReceived) - (todayExpense + todayPurchasesPaid + todaySRCashRefund);

    // 6. Dues & Outstandings (Separating Receivables/Payables from Advance Credits)
    const totalCustomerDue = customers.filter(c => (parseFloat(c.dueBalance) || 0) > 0).reduce((sum, c) => sum + (parseFloat(c.dueBalance) || 0), 0);
    const totalCustomerAdvance = customers.filter(c => (parseFloat(c.dueBalance) || 0) < 0).reduce((sum, c) => sum + Math.abs(parseFloat(c.dueBalance) || 0), 0);
    const dueCustomersCount = customers.filter(c => (parseFloat(c.dueBalance) || 0) > 0).length;
    const totalSupplierDue = suppliers.filter(s => (parseFloat(s.dueBalance) || 0) > 0).reduce((sum, s) => sum + (parseFloat(s.dueBalance) || 0), 0);
    const totalSupplierAdvance = suppliers.filter(s => (parseFloat(s.dueBalance) || 0) < 0).reduce((sum, s) => sum + Math.abs(parseFloat(s.dueBalance) || 0), 0);
    const dueSuppliersCount = suppliers.filter(s => (parseFloat(s.dueBalance) || 0) > 0).length;

    // 7. Inventory & Valuation
    const totalProductsCount = products.length;
    const totalStockQuantity = products.reduce((sum, p) => sum + (parseFloat(p.currentStock) || 0), 0);
    const totalStockValueCost = products.reduce((sum, p) => sum + (parseFloat(p.currentStock) || 0) * (parseFloat(p.purchasePrice) || 0), 0);
    const totalStockValueRetail = products.reduce((sum, p) => sum + (parseFloat(p.currentStock) || 0) * (parseFloat(p.sellingPrice) || 0), 0);
    const stockMarginValue = Math.max(0, totalStockValueRetail - totalStockValueCost);
    const stockMarginPct = totalStockValueRetail > 0 ? ((stockMarginValue / totalStockValueRetail) * 100).toFixed(1) : 0;

    const warningDays = parseInt(window.App.settings?.expiryWarningDays) || 30;
    const lowStockList = products.filter(p => {
      const stock = parseFloat(p.currentStock) || 0;
      const min = parseFloat(p.minStock) || 5;
      return stock > 0 && stock <= min;
    });
    const outOfStockList = products.filter(p => (parseFloat(p.currentStock) || 0) <= 0);
    const overstockList = products.filter(p => {
      const stock = parseFloat(p.currentStock) || 0;
      const max = parseFloat(p.maxStock) || 0;
      return max > 0 && stock > max;
    });

    const expiringSoonList = isMod("expiry") ? products.filter(p => {
      if (!p.expiryDate) return false;
      const diffDays = Math.ceil((new Date(p.expiryDate).getTime() - nowTime) / (1000 * 60 * 60 * 24));
      return diffDays > 0 && diffDays <= warningDays;
    }) : [];
    const expiredList = isMod("expiry") ? products.filter(p => {
      if (!p.expiryDate) return false;
      return new Date(p.expiryDate).getTime() < nowTime;
    }) : [];

    // 8. Scheduled recurring bills check
    const curYearMonth = todayStr.substring(0, 7);
    const curDayNum = new Date().getDate();
    const curYearNum = new Date().getFullYear();
    const dueOrOverdueBills = isMod("recurring") ? (recurringBills || []).filter(b => {
      const freq = b.frequency || "Monthly";
      let isPaid = false;
      if (b.lastPaidDate) {
        if (freq === "Monthly" && b.lastPaidDate.startsWith(curYearMonth)) isPaid = true;
        else if (freq === "Daily" && b.lastPaidDate === todayStr) isPaid = true;
        else if (freq === "Weekly") {
          const diffDays = Math.floor((nowTime - new Date(b.lastPaidDate).getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays < 7) isPaid = true;
        } else if (freq === "Yearly" && b.lastPaidDate.startsWith(curYearNum.toString())) isPaid = true;
      }
      if (isPaid) return false;
      const dueDay = parseInt(b.dueDay) || 1;
      return freq !== "Monthly" || curDayNum >= dueDay;
    }) : [];

    // 9. Payment methods breakdown for today
    const payMethodsToday = {};
    todaySalesList.forEach(s => {
      const m = s.paymentMethod || "Cash";
      payMethodsToday[m] = (payMethodsToday[m] || 0) + (parseFloat(s.paidAmount) || 0);
    });
    todayCustPayments.forEach(cp => {
      const m = cp.paymentMethod || "Cash";
      payMethodsToday[m] = (payMethodsToday[m] || 0) + (parseFloat(cp.amount) || 0);
    });
    const totalCollectedAmt = Object.values(payMethodsToday).reduce((sum, v) => sum + v, 0) || cashReceivedToday;

    // 10. Recent transactions list
    const txs = [
      ...sales.map(s => ({
        type: "Sale",
        typeClass: "bg-success-lt c-success",
        ref: s.invoiceNo,
        name: s.customerName || t("walk_in_customer"),
        amount: parseFloat(s.grandTotal) || 0,
        status: s.dueAmount > 0 ? (s.paidAmount > 0 ? "Partial" : "Due") : "Paid",
        date: s.createdAt || s.date,
        raw: s
      })),
      ...purchases.map(p => ({
        type: "Purchase",
        typeClass: "bg-primary-lt c-primary",
        ref: p.referenceNo || p.id,
        name: p.supplierName,
        amount: parseFloat(p.total) || 0,
        status: (parseFloat(p.due) || 0) > 0 ? "Due" : "Paid",
        date: p.createdAt,
        raw: p
      })),
      ...expenses.map(e => ({
        type: "Expense",
        typeClass: "bg-danger-lt c-danger",
        ref: e.category,
        name: e.title,
        amount: parseFloat(e.amount) || 0,
        status: e.paymentMethod || "Cash",
        date: e.createdAt || e.date,
        raw: e
      })),
      ...income.map(i => ({
        type: "Income",
        typeClass: "bg-info-lt c-info",
        ref: i.category,
        name: i.title,
        amount: parseFloat(i.amount) || 0,
        status: i.paymentMethod || "Cash",
        date: i.createdAt || i.date,
        raw: i
      }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8);

    const dueOrOverdueEmis = isMod("emi_ledger") ? (emiPlans || []).filter(p => {
      if (!p || p.status === "Completed" || (parseFloat(p.remainingBalance) || 0) <= 0) return false;
      return (p.schedule || []).some(inst => inst.status !== "Paid" && inst.dueDate && inst.dueDate <= todayStr);
    }) : [];

    const hasAlerts = outOfStockList.length > 0 || lowStockList.length > 0 || expiringSoonList.length > 0 || expiredList.length > 0 || overstockList.length > 0 || dueOrOverdueBills.length > 0 || dueOrOverdueEmis.length > 0;
    const totalAlertCount = outOfStockList.length + lowStockList.length + expiringSoonList.length + expiredList.length + overstockList.length + dueOrOverdueBills.length + dueOrOverdueEmis.length;

    // Backup reminder calculation
    const lastBackupStr = localStorage.getItem("smp_lastBackupDate");
    let showBackupReminder = false;
    let daysSinceBackup = 0;
    if (!lastBackupStr) {
      if (sales.length > 2 || products.length > 2) {
        showBackupReminder = true;
      }
    } else {
      const lastDate = new Date(lastBackupStr).getTime();
      if (!isNaN(lastDate)) {
        daysSinceBackup = Math.floor((nowTime - lastDate) / (1000 * 60 * 60 * 24));
        if (daysSinceBackup >= 7) {
          showBackupReminder = true;
        }
      }
    }

    container.innerHTML = `
      ${showBackupReminder ? `
        <div id="backupReminderBanner" style="background: rgba(180, 83, 9, 0.08); border: 1px solid rgba(245, 158, 11, 0.35); border-radius: 12px; padding: 12px 16px; margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; box-shadow: var(--shadow-xs);">
          <div style="display:flex; align-items:center; gap:12px;">
            <span class="kpi-icon-well kpi-well-warning" style="width:36px; height:36px; border-radius:10px;">${smpIcon('shield', 19)}</span>
            <div>
              <div style="font-weight:700; font-size:13.5px; color:var(--text-main); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <span>${_txt("Data Safety Alert: Regular Backup Recommended", "হিসাবের নিরাপত্তা সতর্কতা: নিয়মিত ব্যাকআপ সংরক্ষণ")}</span>
                <span class="stat-badge bg-warning-lt c-warning" style="font-size:11px;">${_txt("Important", "জরুরি")}</span>
              </div>
              <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">
                ${daysSinceBackup > 0 
                  ? _txt(`Last backup was taken ${daysSinceBackup} days ago. Keep a copy on your device to protect against browser cache cleanup.`, `সর্বশেষ ব্যাকআপ নেওয়া হয়েছিল ${daysSinceBackup} দিন আগে। ব্রাউজার ক্যাশ ক্লিয়ারের ঝুঁকি এড়াতে ব্যাকআপ ফাইলটি সংরক্ষণ করে রাখুন।`)
                  : _txt("No backup file has been saved yet. Download a full backup file to keep your shop records permanently safe.", "এখনো কোনো ব্যাকআপ ফাইল সংরক্ষণ করা হয়নি। সম্পূর্ণ ব্যাকআপ ফাইলটি আপনার ডিভাইসে ডাউনলোড করে রাখুন।")}
              </div>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <button class="btn btn-sm btn-primary" onclick="App.openEncryptedBackupModal()" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; padding:5px 12px; background:#059669 !important; border-color:#059669 !important;">
              ${smpIcon('lock', 14)} <span>${_txt("Encrypted Backup", "এখনই এনক্রিপ্টেড ব্যাকআপ নিন")}</span>
            </button>
            <button class="btn btn-sm btn-outline" onclick="App.dismissBackupReminder()" title="${_txt("Remind me later", "পরে মনে করিয়ে দিন")}" style="padding:5px 8px;">${smpIcon('x', 14)}</button>
          </div>
        </div>
      ` : ''}

      <!-- Top Dashboard Header & Unified Desktop Executive Command Bar -->
      <div class="desktop-unified-toolbar" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px; background:var(--bg-surface); border:1px solid var(--border-color); border-radius:12px; padding:12px 16px; box-shadow:var(--shadow-xs);">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; min-width:0; flex:1 1 auto;">
          <h1 style="font-size:17px; font-weight:700; margin:0; display:flex; align-items:center; gap:9px; white-space:nowrap;">
            <span class="kpi-icon-well kpi-well-cash" style="width:32px; height:32px; border-radius:9px;">${smpIcon('store', 17)}</span>
            <span>${_txt("Retail Counter Dashboard", "রিটেল ক্যাশ কাউন্টার ড্যাশবোর্ড")}</span>
          </h1>
          <div class="dashboard-clock-card notranslate" style="display:inline-flex; align-items:center; gap:8px; padding:5px 11px; border-radius:9px; background:var(--bg-surface-alt); border:1px solid var(--border-color); font-size:11.5px; font-weight:700; color:var(--text-main);">
            <span style="display:inline-flex; align-items:center; gap:5px; color:var(--primary);">${smpIcon('calendar', 13)} <span id="dashLiveDate">${formatDate(new Date())}</span></span>
            <span style="color:var(--border-color); font-weight:300; margin:0 2px;">|</span>
            <span style="display:inline-flex; align-items:center; gap:5px; color:var(--success);">${smpIcon('clock', 13)} <span id="dashLiveTime" style="font-variant-numeric:tabular-nums; letter-spacing:0.02em;">${formatTime(new Date())}</span></span>
          </div>
        </div>

        <!-- Unified Primary Actions (Desktop-only) + Cash Closing & More Actions Dropdown -->
        <div class="dash-top-action-group" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; width:auto;">
          <button type="button" class="btn btn-sm btn-primary desktop-only-flex" onclick="App.navigate('sales')" style="align-items:center; gap:6px; font-weight:700; height:36px; padding:0 14px; border-radius:9px;">
            ${smpIcon('cart', 15)} <span>${_txt("New Sale (POS)", "নতুন বিক্রয় (POS)")}</span>
          </button>
          <button type="button" class="btn btn-sm btn-outline desktop-only-flex" onclick="App.openCollectCustomerDueModal()" style="align-items:center; gap:6px; font-weight:700; height:36px; padding:0 12px; border-radius:9px;">
            ${smpIcon('banknote', 15)} <span>${_txt("Collect Due", "বাকি আদায়")}</span>
          </button>
          <button type="button" class="btn btn-sm btn-outline desktop-only-flex" onclick="App.openAddProductModal()" style="align-items:center; gap:6px; font-weight:700; height:36px; padding:0 12px; border-radius:9px;">
            ${smpIcon('package', 15)} <span>${t("add_product")}</span>
          </button>

          <button type="button" class="btn btn-xs btn-outline" onclick="App.navigate('cash_closing')" style="display:inline-flex; align-items:center; justify-content:center; gap:6px; font-weight:700; height:36px; padding:0 12px; border-radius:9px;">
            ${smpIcon('landmark', 15)} <span>${t("cash_closing")}</span>
          </button>

          <!-- Clean Dropdown for Secondary Quick Actions -->
          <div class="desktop-more-dropdown-wrap">
            <button type="button" class="desktop-more-dropdown-btn" onclick="App.toggleDesktopActionDropdown(this, event)">
              ${smpIcon('sliders', 14)}
              <span>${_txt("More Actions", "আরও অপশন")}</span>
              ${smpIcon('chevronDown', 13)}
            </button>
            <div class="desktop-more-dropdown-menu" onclick="event.stopPropagation()">
              <button type="button" class="btn" onclick="App.closeAllDesktopDropdowns(); App.openNewPurchaseModal()">
                ${smpIcon('download', 15)} <span>${t("new_purchase")}</span>
              </button>
              <button type="button" class="btn" onclick="App.closeAllDesktopDropdowns(); App.openAddExpenseModal()">
                ${smpIcon('wallet', 15)} <span>${t("add_expense")}</span>
              </button>
              ${isMod("income") ? `
              <button type="button" class="btn" onclick="App.closeAllDesktopDropdowns(); App.openAddIncomeModal()">
                ${smpIcon('coins', 15)} <span>${t("add_income")}</span>
              </button>
              ` : ""}
              <button type="button" class="btn" onclick="App.closeAllDesktopDropdowns(); App.navigate('invoices')">
                ${smpIcon('receipt', 15)} <span>${_txt("Invoices & Bills", "সকল চালান ও রসিদ")}</span>
              </button>
              <button type="button" class="btn" onclick="App.closeAllDesktopDropdowns(); App.navigate('reports')">
                ${smpIcon('barChart', 15)} <span>${_txt("Reports & Analytics", "রিপোর্ট ও বিশ্লেষণ")}</span>
              </button>
              ${isMod("barcode") ? `
              <button type="button" class="btn" onclick="App.closeAllDesktopDropdowns(); App.openBarcodeModal()">
                ${smpIcon('camera', 15)} <span>${_txt("Camera Barcode Scanner", "বারকোড স্ক্যানার")}</span>
              </button>
              ` : ""}
              <button type="button" class="btn" onclick="App.closeAllDesktopDropdowns(); App.openEncryptedBackupModal()">
                ${smpIcon('lock', 15)} <span>${_txt("Encrypted Backup (.ENC)", "এনক্রিপ্ট ব্যাকআপ")}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Modern Mobile-First Quick Actions Grid (Hidden on >=1024px Desktop where top command bar is used) -->
      <div class="mobile-quick-action-grid desktop-hide-scattered-actions">
        <div class="mqa-btn mqa-sale" onclick="App.navigate('sales')">
          <div class="mqa-icon">${smpIcon('cart', 20)}</div>
          <div class="mqa-text">
            <div class="mqa-title">${_txt("New Sale (POS)", "নতুন বিক্রয়")}</div>
            <div class="mqa-sub">${_txt("New Bill & Sale", "নতুন বিক্রয় চালান")}</div>
          </div>
        </div>
        <div class="mqa-btn mqa-due" onclick="App.openCollectCustomerDueModal()">
          <div class="mqa-icon">${smpIcon('banknote', 20)}</div>
          <div class="mqa-text">
            <div class="mqa-title">${_txt("Collect Due", "বাকি আদায়")}</div>
            <div class="mqa-sub">${_txt("Customer Ledger", "গ্রাহক টাকা জমা")}</div>
          </div>
        </div>
        <div class="mqa-btn mqa-exp" onclick="App.openAddExpenseModal()">
          <div class="mqa-icon">${smpIcon('wallet', 20)}</div>
          <div class="mqa-text">
            <div class="mqa-title">${t("add_expense")}</div>
            <div class="mqa-sub">${_txt("Store Daily Costs", "দোকানের দৈনন্দিন খরচ")}</div>
          </div>
        </div>
        <div class="mqa-btn mqa-prod" onclick="App.openAddProductModal()">
          <div class="mqa-icon">${smpIcon('package', 20)}</div>
          <div class="mqa-text">
            <div class="mqa-title">${t("add_product")}</div>
            <div class="mqa-sub">${_txt("New Inventory Item", "নতুন পণ্য এন্ট্রি")}</div>
          </div>
        </div>
      </div>

      <!-- 1. Executive 6-Card Hero Counter Strip -->
      <div class="retail-hero-strip">
        <!-- Card 1: Today's Net Sales -->
        <div class="retail-kpi-card hero-sales" onclick="App.navigate('sales')" title="${_txt("Click to open POS Sales", "ক্লিক করে বিক্রয় স্ক্রিনে যান")}">
          <div class="retail-kpi-header">
            <div class="retail-kpi-label"><span class="kpi-icon-well kpi-well-sales">${smpIcon('cart', 15)}</span><span>${t("today_sales")}</span></div>
            <span class="stat-badge bg-success-lt c-success">${todaySalesList.length} ${_txt("Invoices", "চালান")}</span>
          </div>
          <div class="retail-kpi-val c-success" style="font-weight:700;">${formatMoney(todaySales)}</div>
          <div class="retail-kpi-sub">
            <span>${_txt("Paid:", "নগদ:")} <strong style="color:var(--success);">${formatMoney(todaySalesPaid)}</strong></span>
            <span>${_txt("Due:", "বাকি:")} <strong style="color:var(--warning);">${formatMoney(todaySalesDue)}</strong></span>
          </div>
        </div>

        <!-- Card 2: Today's Net Profit -->
        <div class="retail-kpi-card hero-profit" onclick="App.navigate('reports')" title="${_txt("Click to view Profit/Loss Report", "লাভ-ক্ষতির বিস্তারিত রিপোর্ট দেখুন")}">
          <div class="retail-kpi-header">
            <div class="retail-kpi-label"><span class="kpi-icon-well kpi-well-profit">${smpIcon('trendingUp', 15)}</span><span>${t("today_profit")}</span></div>
            <span class="stat-badge ${todayNetProfit >= 0 ? 'bg-success-lt c-success' : 'bg-danger-lt c-danger'}">${profitMarginPct}% ${_txt("Margin", "মার্জিন")}</span>
          </div>
          <div class="retail-kpi-val ${todayNetProfit >= 0 ? 'c-success' : 'c-danger'}" style="font-weight:700;">${formatMoney(todayNetProfit)}</div>
          <div class="retail-kpi-sub">
            <span>${_txt("Gross:", "মোট লাভ:")} <strong>${formatMoney(todayGrossProfit)}</strong></span>
            <span>${_txt("Exp:", "খরচ:")} <strong>${formatMoney(todayExpense)}</strong></span>
          </div>
        </div>

        <!-- Card 3: Cash Inflow / In-Drawer -->
        <div class="retail-kpi-card hero-cash" onclick="App.navigate('cash_closing')" title="${_txt("Click to open Cash Closing", "ক্যাশ ক্লোজিং দেখুন")}">
          <div class="retail-kpi-header">
            <div class="retail-kpi-label"><span class="kpi-icon-well kpi-well-cash">${smpIcon('banknote', 15)}</span><span>${_txt("Cash Inflow", "নগদ আদায়")}</span></div>
            <span class="stat-badge bg-primary-lt c-primary">${_txt("Today", "আজ")}</span>
          </div>
          <div class="retail-kpi-val c-primary" style="font-weight:700;">${formatMoney(cashReceivedToday)}</div>
          <div class="retail-kpi-sub">
            <span>${_txt("Net Flow:", "নিট ক্যাশ:")} <strong>${formatMoney(netCashFlow)}</strong></span>
            <span>${_txt("Exp:", "ব্যয়:")} ${formatMoney(todayExpense)}</span>
          </div>
        </div>

        <!-- Card 4: Customer Receivables Due -->
        <div class="retail-kpi-card hero-cust-due" onclick="App.navigate('due')" title="${_txt("Click to view Customer Dues", "কাস্টমার বাকি খতিয়ান দেখুন")}">
          <div class="retail-kpi-header">
            <div class="retail-kpi-label"><span class="kpi-icon-well kpi-well-warning">${smpIcon('users', 15)}</span><span>${_txt("Customer Due", "কাস্টমার বাকি")}</span></div>
            <span class="stat-badge bg-warning-lt c-warning">${dueCustomersCount} ${_txt("Parties", "জন")}</span>
          </div>
          <div class="retail-kpi-val c-warning" style="font-weight:700;">${formatMoney(totalCustomerDue)}</div>
          <div class="retail-kpi-sub">
            <span>${_txt("Collected Today:", "আজকের আদায়:")} <strong>${formatMoney(todayCustPaid)}</strong></span>
          </div>
        </div>

        <!-- Card 5: Supplier Payables Due -->
        <div class="retail-kpi-card hero-supp-due" onclick="App.navigate('suppliers')" title="${_txt("Click to view Suppliers", "মহাজন তালিকা দেখুন")}">
          <div class="retail-kpi-header">
            <div class="retail-kpi-label"><span class="kpi-icon-well kpi-well-danger">${smpIcon('building', 15)}</span><span>${_txt("Supplier Due", "মহাজন বাকি")}</span></div>
            <span class="stat-badge bg-danger-lt c-danger">${dueSuppliersCount} ${_txt("Parties", "জন")}</span>
          </div>
          <div class="retail-kpi-val c-danger" style="font-weight:700;">${formatMoney(totalSupplierDue)}</div>
          <div class="retail-kpi-sub">
            <span>${_txt("Purchased Today:", "আজকের ক্রয়:")} <strong>${formatMoney(todayPurchase)}</strong></span>
          </div>
        </div>

        <!-- Card 6: Total Stock Valuation -->
        <div class="retail-kpi-card hero-stock" ${isMod("inventory_valuation") ? `onclick="App.navigate('inventory_valuation')" title="${_txt("Click to view Inventory Valuation", "স্টক মূল্যায়ন দেখুন")}"` : 'style="cursor:default;"'}>
          <div class="retail-kpi-header">
            <div class="retail-kpi-label"><span class="kpi-icon-well kpi-well-stock">${smpIcon('package', 15)}</span><span>${_txt("Stock Value", "মজুত পণ্যের মূল্য")}</span></div>
            <span class="stat-badge bg-info-lt c-info">${totalStockQuantity} ${_txt("Units", "পিস")}</span>
          </div>
          <div class="retail-kpi-val" style="color:#475569; font-weight:700;">${formatMoney(totalStockValueCost)}</div>
          <div class="retail-kpi-sub">
            <span>${_txt("Retail:", "বিক্রয়মূল্য:")} <strong>${formatMoney(totalStockValueRetail)}</strong></span>
            <span style="color:var(--success); font-weight:700;">+${stockMarginPct}% ${_txt("Margin", "লাভ")}</span>
          </div>
        </div>
      </div>

      <!-- 2. Counter Action Bar (Compact on Mobile/Tablet, hidden on Desktop where top command bar is used) -->
      <div class="retail-actions-bar desktop-hide-scattered-actions" style="margin-bottom:12px;">
        <button class="retail-action-btn" onclick="App.openNewPurchaseModal()" title="${t("new_purchase")}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m7.5 4.27 9 5.15M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 21 16Z"/></svg>
          <span>${t("new_purchase")}</span>
        </button>

        ${isMod("income") ? `
        <button class="retail-action-btn" onclick="App.openAddIncomeModal()" title="${t("add_income")}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 8 12 12 14 14"/></svg>
          <span>${t("add_income")}</span>
        </button>
        ` : ""}

        <button class="retail-action-btn" onclick="App.navigate('invoices')" title="${_txt("All Invoices", "সকল চালান")}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          <span>${_txt("Invoices", "চালানসমূহ")}</span>
        </button>

        ${isMod("barcode") ? `
        <button class="retail-action-btn" onclick="App.openBarcodeModal()" title="${_txt("Camera Barcode Scanner", "ক্যামেরা বারকোড স্ক্যানার")}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
          <span>${_txt("Barcode", "বারকোড স্ক্যান")}</span>
        </button>
        ` : ""}

        <button class="retail-action-btn" onclick="App.openEncryptedBackupModal()" title="${_txt("Encrypted Backup (.ENC)", "সুরক্ষিত এনক্রিপ্টেড ব্যাকআপ (.ENC)")}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
          <span>${_txt("Encrypted Backup", "এনক্রিপ্ট ব্যাকআপ")}</span>
        </button>
      </div>

      <!-- 3. Urgent Action Center & Attention Badges (if any alerts exist) -->
      ${hasAlerts ? `
        <div class="card" style="margin-bottom:12px; border-left: 4px solid var(--warning); padding:10px 14px;">
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
            <div style="display:flex; align-items:center; gap:6px; font-weight:700; font-size:13px; color:var(--text-main);">
              <span style="color:var(--warning);">⚠️</span>
              <span>${_txt("Urgent Action Center & Store Alerts", "জরুরি সতর্কবার্তা ও অ্যাকশন সেন্টার")}</span>
            </div>
            <span class="stat-badge bg-warning-lt c-warning" style="font-weight:700;">${totalAlertCount} ${_txt("Alerts", "টি সতর্কতা")}</span>
          </div>

          <div style="display:flex; flex-direction:column; gap:6px;">
            ${outOfStockList.length > 0 ? `
              <div class="dash-alert-row" style="background:var(--danger-lt);">
                <div style="font-size:12px;">
                  <strong class="c-danger dash-alert-title">${smpIcon('xCircle', 14)} ${_txt("Out of Stock", "স্টক শেষ")} (${outOfStockList.length} ${_txt("items", "টি পণ্য")}):</strong>
                  <span style="margin-left:6px; color:var(--text-main); font-weight:600;">${outOfStockList.slice(0, 3).map(p => p.name).join(", ")}${outOfStockList.length > 3 ? "..." : ""}</span>
                </div>
                <button class="btn btn-xs btn-outline" onclick="App.setProductStockFilter('out'); App.navigate('products');" style="font-weight:700; padding:3px 8px;">${_txt("View Stock", "স্টক দেখুন")}</button>
              </div>
            ` : ""}

            ${lowStockList.length > 0 ? `
              <div class="dash-alert-row" style="background:var(--warning-lt);">
                <div style="font-size:12px;">
                  <strong class="c-warning dash-alert-title">${smpIcon('alertTriangle', 14)} ${_txt("Low Stock Alert", "কম স্টক সতর্কতা")} (${lowStockList.length} ${_txt("items", "টি পণ্য")}):</strong>
                  <span style="margin-left:6px; color:var(--text-main); font-weight:600;">${lowStockList.slice(0, 3).map(p => `${p.name} (${p.currentStock})`).join(", ")}${lowStockList.length > 3 ? "..." : ""}</span>
                </div>
                <button class="btn btn-xs btn-outline" onclick="App.openNewPurchaseModal()" style="font-weight:700; padding:3px 8px;">${_txt("Stock Up", "মাল কিনুন")}</button>
              </div>
            ` : ""}

            ${expiredList.length > 0 ? `
              <div class="dash-alert-row" style="background:var(--danger-lt);">
                <div style="font-size:12px;">
                  <strong class="c-danger dash-alert-title">${smpIcon('alertTriangle', 14)} ${_txt("Expired Products", "মেয়াদোত্তীর্ণ পণ্য")} (${expiredList.length} ${_txt("items", "টি পণ্য")}):</strong>
                  <span style="margin-left:6px; color:var(--text-main); font-weight:600;">${expiredList.slice(0, 3).map(p => `${p.name} (${_txt("Exp", "মেয়াদ")}: ${p.expiryDate})`).join(", ")}</span>
                </div>
                <button class="btn btn-xs btn-outline" onclick="App.navigate('expiry')" style="font-weight:700; padding:3px 8px;">${_txt("Manage", "ব্যবস্থাপনা")}</button>
              </div>
            ` : ""}

            ${expiringSoonList.length > 0 ? `
              <div class="dash-alert-row" style="background:var(--warning-lt);">
                <div style="font-size:12px;">
                  <strong class="c-warning dash-alert-title">${smpIcon('hourglass', 14)} ${_txt("Expiring Within", "মেয়াদ শেষ হবে")} ${warningDays} ${_txt("Days", "দিনের মধ্যে")} (${expiringSoonList.length} ${_txt("items", "টি পণ্য")}):</strong>
                  <span style="margin-left:6px; color:var(--text-main); font-weight:600;">${expiringSoonList.slice(0, 3).map(p => `${p.name} (${p.expiryDate})`).join(", ")}</span>
                </div>
                <button class="btn btn-xs btn-outline" onclick="App.navigate('expiry')" style="font-weight:700; padding:3px 8px;">${_txt("View", "দেখুন")}</button>
              </div>
            ` : ""}

            ${overstockList.length > 0 ? `
              <div class="dash-alert-row" style="background:var(--info-lt);">
                <div style="font-size:12px;">
                  <strong class="c-info dash-alert-title">${smpIcon('package', 14)} ${_txt("Overstock Items", "অতিরিক্ত স্টক")} (${overstockList.length} ${_txt("items", "টি পণ্য")}):</strong>
                  <span style="margin-left:6px; color:var(--text-main); font-weight:600;">${overstockList.slice(0, 3).map(p => `${p.name} (${p.currentStock}>${p.maxStock})`).join(", ")}${overstockList.length > 3 ? "..." : ""}</span>
                </div>
                <button class="btn btn-xs btn-outline" onclick="App.setProductStockFilter('overstock'); App.navigate('products');" style="font-weight:700; padding:3px 8px;">${_txt("View", "দেখুন")}</button>
              </div>
            ` : ""}

            ${dueOrOverdueBills.length > 0 ? `
              <div class="dash-alert-row" style="background:var(--warning-lt); border-color:rgba(245, 158, 11, 0.35);">
                <div style="font-size:12px;">
                  <strong class="c-warning dash-alert-title">${smpIcon('calendar', 14)} ${_txt("Scheduled Bills Due", "বকেয়া ফিক্সড বিল")} (${dueOrOverdueBills.length} ${_txt("bills", "টি বিল")}):</strong>
                  <span style="margin-left:6px; color:var(--text-main); font-weight:600;">${dueOrOverdueBills.slice(0, 2).map(b => `${b.title} (${formatMoney(b.amount)})`).join(", ")}</span>
                </div>
                <button class="btn btn-xs btn-primary" onclick="App.navigate('recurring')" style="font-weight:700; padding:3px 8px;">${_txt("Pay Bills", "বিল পরিশোধ")}</button>
              </div>
            ` : ""}

            ${dueOrOverdueEmis.length > 0 ? `
              <div class="dash-alert-row" style="background:var(--danger-lt); border-color:rgba(239, 68, 68, 0.35);">
                <div style="font-size:12px;">
                  <strong class="c-danger dash-alert-title">${smpIcon('calendar', 14)} ${_txt("Overdue / Due EMI Installments", "আজ বা মেয়াদোত্তীর্ণ বকেয়া কিস্তি")} (${dueOrOverdueEmis.length} ${_txt("accounts", "টি খাতা")}):</strong>
                  <span style="margin-left:6px; color:var(--text-main); font-weight:600;">${dueOrOverdueEmis.slice(0, 3).map(p => `${p.customerName} (${formatMoney(p.remainingBalance)})`).join(", ")}${dueOrOverdueEmis.length > 3 ? "..." : ""}</span>
                </div>
                <button class="btn btn-xs btn-primary" onclick="App.dueTab='emi_ledger'; App.navigate('due');" style="font-weight:700; padding:3px 8px;">${_txt("Collect EMI", "কিস্তি আদায়")}</button>
              </div>
            ` : ""}
          </div>
        </div>
      ` : ""}

      <!-- 4. Operational Grid (2 Columns: Cash Flow Audit + Payment Methods & Stock Health) -->
      <div class="retail-grid-2">
        <!-- Left Column: Daily Cash Flow Audit Ledger -->
        <div class="card" style="padding:16px; margin-bottom:0;">
          <div class="card-header" style="padding-bottom:10px; margin-bottom:10px; border-bottom:1px solid var(--border-color);">
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="kpi-icon-well kpi-well-cash" style="width:26px; height:26px;">${smpIcon('receipt', 14)}</span>
              <h3 class="card-title" style="font-size:13.5px; font-weight:700;">${_txt("Today's Cash Flow Audit", "আজকের নগদ লেনদেন ও ক্যাশ অডিট")}</h3>
            </div>
            <button class="btn btn-xs btn-outline" onclick="App.navigate('cash_closing')" style="font-weight:700; padding:3px 8px;">${t("cash_closing")}</button>
          </div>

          <table class="cashflow-table">
            <tbody>
              <tr>
                <td style="color:var(--text-muted); font-weight:600;">${_txt("Sales Cash Received (+)", "বিক্রয় থেকে নগদ আদায় (+)")}</td>
                <td style="text-align:right; font-weight:700; color:var(--success); font-variant-numeric:tabular-nums;">+${formatMoney(todaySalesPaid)}</td>
              </tr>
              <tr>
                <td style="color:var(--text-muted); font-weight:600;">${_txt("Customer Due Collection (+)", "পুরাতন বাকি আদায় (+)")}</td>
                <td style="text-align:right; font-weight:700; color:var(--success); font-variant-numeric:tabular-nums;">+${formatMoney(todayCustPaid)}</td>
              </tr>
              <tr>
                <td style="color:var(--text-muted); font-weight:600;">${_txt("Other Shop Incomes (+)", "দোকানের অন্যান্য আয় (+)")}</td>
                <td style="text-align:right; font-weight:700; color:var(--success); font-variant-numeric:tabular-nums;">+${formatMoney(todayIncome)}</td>
              </tr>
              <tr>
                <td style="color:var(--text-muted); font-weight:600;">${_txt("Purchase Return Refund (+)", "ক্রয় ফেরত নগদ ফেরত (+)")}</td>
                <td style="text-align:right; font-weight:700; color:var(--success); font-variant-numeric:tabular-nums;">+${formatMoney(todayPRCashReceived)}</td>
              </tr>
              <tr>
                <td style="color:var(--text-muted); font-weight:600;">${_txt("Supplier Purchase Paid (-)", "মালামাল ক্রয়ে পরিশোধ (-)")}</td>
                <td style="text-align:right; font-weight:700; color:var(--danger); font-variant-numeric:tabular-nums;">-${formatMoney(todayPurchasesPaid)}</td>
              </tr>
              <tr>
                <td style="color:var(--text-muted); font-weight:600;">${_txt("Shop Expenses (-)", "দোকানের নিয়মিত খরচ (-)")}</td>
                <td style="text-align:right; font-weight:700; color:var(--danger); font-variant-numeric:tabular-nums;">-${formatMoney(todayExpense)}</td>
              </tr>
              <tr>
                <td style="color:var(--text-muted); font-weight:600;">${_txt("Sales Return Cash Refund (-)", "বিক্রয় ফেরত নগদ রিফান্ড (-)")}</td>
                <td style="text-align:right; font-weight:700; color:var(--danger); font-variant-numeric:tabular-nums;">-${formatMoney(todaySRCashRefund)}</td>
              </tr>
              <tr style="border-top:2px solid var(--border-color); background:var(--bg-surface-alt);">
                <td style="font-weight:700; font-size:12.5px; color:var(--text-main);">${_txt("Net Today's Cash Flow:", "আজকের নিট ক্যাশ ব্যালেন্স:")}</td>
                <td style="text-align:right; font-weight:700; font-size:14px; font-variant-numeric:tabular-nums; color:${netCashFlow >= 0 ? 'var(--success)' : 'var(--danger)'};">
                  ${formatMoney(netCashFlow)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Right Column: Payment Methods & Inventory Health -->
        <div style="display:flex; flex-direction:column; gap:12px;">
          <!-- Payment Methods Breakdown -->
          <div class="card" style="padding:16px; margin-bottom:0;">
            <div class="card-header" style="padding-bottom:10px; margin-bottom:10px; border-bottom:1px solid var(--border-color);">
              <div style="display:flex; align-items:center; gap:8px;">
                <span class="kpi-icon-well kpi-well-cash" style="width:26px; height:26px;">${smpIcon('creditCard', 14)}</span>
                <h3 class="card-title" style="font-size:13.5px; font-weight:700;">${_txt("Payment Methods Collected", "পদ্ধতিভিত্তিক প্রাপ্ত টাকা")}</h3>
              </div>
              <span class="stat-badge bg-primary-lt c-primary" style="font-weight:700; font-variant-numeric:tabular-nums;">${formatMoney(totalCollectedAmt)}</span>
            </div>

            <div style="display:flex; flex-direction:column; gap:9px;">
              ${Object.keys(payMethodsToday).length === 0 ? `
                <div style="font-size:12px; color:var(--text-muted); text-align:center; padding:12px 0;">
                  ${_txt("No collections recorded today yet.", "আজ এখনো কোনো টাকা জমা বা আদায় হয়নি।")}
                </div>
              ` : Object.entries(payMethodsToday).map(([method, amt]) => {
                const pct = totalCollectedAmt > 0 ? Math.round((amt / totalCollectedAmt) * 100) : 0;
                const mLow = method.toLowerCase();
                const methodIcon = mLow === 'cash' ? smpIcon('banknote', 14) : (mLow.includes('bkash') || mLow.includes('nagad') || mLow.includes('mfs') || mLow.includes('rocket')) ? smpIcon('smartphone', 14) : mLow.includes('bank') ? smpIcon('landmark', 14) : smpIcon('creditCard', 14);
                return `
                  <div>
                    <div style="display:flex; justify-content:space-between; align-items:center; font-size:12px; margin-bottom:4px;">
                      <span style="font-weight:700; display:inline-flex; align-items:center; gap:6px; color:var(--text-main);">
                        <span style="color:var(--primary); display:inline-flex;">${methodIcon}</span> <span>${method}</span>
                      </span>
                      <span style="font-variant-numeric:tabular-nums; font-weight:700; color:var(--text-main);">
                        ${formatMoney(amt)} <span style="font-size:10.5px; color:var(--text-muted); font-weight:600;">(${pct}%)</span>
                      </span>
                    </div>
                    <div style="height:5px; background:var(--bg-surface-alt); border-radius:3px; overflow:hidden;">
                      <div style="height:100%; width:${pct}%; background:var(--primary); border-radius:3px; transition:width 0.3s ease;"></div>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>

          <!-- Inventory Health Summary -->
          <div class="card" style="padding:16px; margin-bottom:0;">
            <div class="card-header" style="padding-bottom:10px; margin-bottom:10px; border-bottom:1px solid var(--border-color);">
              <div style="display:flex; align-items:center; gap:8px;">
                <span class="kpi-icon-well kpi-well-stock" style="width:26px; height:26px;">${smpIcon('package', 14)}</span>
                <h3 class="card-title" style="font-size:13.5px; font-weight:700;">${_txt("Inventory Health", "স্টক ও ইনভেন্টরি স্বাস্থ্য")}</h3>
              </div>
              <button class="btn btn-xs btn-outline" onclick="App.navigate('products')" style="font-weight:700; padding:3px 8px;">${_txt("Catalog", "পণ্য তালিকা")}</button>
            </div>

            <div style="display:grid; grid-template-columns: repeat(2, 1fr); gap:8px;">
              <div style="background:var(--bg-surface-alt); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${_txt("TOTAL ITEMS", "মোট পণ্য")}</div>
                <div style="font-size:16px; font-weight:700; font-family:monospace; color:var(--text-main); margin-top:2px;">${totalProductsCount}</div>
                <div style="font-size:10.5px; color:var(--text-muted);">${totalStockQuantity} ${_txt("units in store", "পিস শেলফে মজুত")}</div>
              </div>

              <div style="background:var(--bg-surface-alt); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${_txt("POTENTIAL PROFIT", "সম্ভাব্য নিট লাভ")}</div>
                <div style="font-size:16px; font-weight:700; font-family:monospace; color:var(--success); margin-top:2px;">+${formatMoney(stockMarginValue)}</div>
                <div style="font-size:10.5px; color:var(--text-muted);">${stockMarginPct}% ${_txt("retail margin", "মার্জিন")}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 5. Recent Transactions Monitor -->
      <div class="card" style="margin-top:12px;">
        <div class="card-header" style="padding-bottom:10px;">
          <div style="display:flex; align-items:center; gap:6px;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <h3 class="card-title" style="font-size:14px; font-weight:700;">${t("recent_tx")}</h3>
          </div>
          <div style="display:flex; align-items:center; gap:6px;">
            <button class="btn btn-xs btn-outline" onclick="App.navigate('invoices')">${_txt("All Invoices", "সকল চালান")}</button>
            <button class="btn btn-xs btn-primary" onclick="App.navigate('sales')">+ ${_txt("New Sale", "নতুন বিক্রি")}</button>
          </div>
        </div>

        ${txs.length === 0 ? `
          <div class="empty-state" style="padding:28px 16px;">
            <p style="color:var(--text-muted); font-size:13px;">${t("no_data")}</p>
            <button class="btn btn-sm btn-primary" onclick="App.navigate('sales')">${t("new_sale")}</button>
          </div>
        ` : `
          <div class="responsive-desktop-table table-container">
            <table>
              <thead>
                <tr>
                  <th>${_txt("Type", "ধরণ")}</th>
                  <th>${_txt("Ref / Voucher", "ভাউচার নং")}</th>
                  <th>${_txt("Party", "পক্ষ / নাম")}</th>
                  <th>${_txt("Amount", "টাকার পরিমাণ")}</th>
                  <th>${_txt("Status", "অবস্থা")}</th>
                  <th>${_txt("Time", "সময়")}</th>
                  <th style="text-align:center;">${_txt("Action", "অ্যাকশন")}</th>
                </tr>
              </thead>
              <tbody>
                ${txs.map(tx => {
                  const isSale = tx.type === "Sale";
                  const isPurchase = tx.type === "Purchase";
                  const isExpense = tx.type === "Expense";
                  const isIncome = tx.type === "Income";
                  const clickHandler = isSale ? `App.openUnifiedChallanModal('sale', '${tx.ref}')` : isPurchase ? `App.openUnifiedChallanModal('purchase', '${tx.raw?.id}')` : isExpense ? `App.openUnifiedChallanModal('expense', '${tx.raw?.id}')` : isIncome ? `App.openUnifiedChallanModal('income', '${tx.raw?.id}')` : "";
                  const typeLabel = isSale ? _txt("Sale", "বিক্রি") : isPurchase ? _txt("Purchase", "ক্রয়") : isExpense ? _txt("Expense", "খরচ") : isIncome ? _txt("Income", "আয়") : tx.type;
                  const statusLabel = tx.status === "Paid" ? _txt("Paid", "পরিশোধ") : tx.status === "Due" ? _txt("Due", "বাকি") : tx.status === "Partial" ? _txt("Partial", "আংশিক") : tx.status;
                  return `
                    <tr style="${clickHandler ? 'cursor:pointer;' : ''}" ${clickHandler ? `onclick="${clickHandler}"` : ''}>
                      <td><span class="stat-badge ${tx.typeClass}">${typeLabel}</span></td>
                      <td style="font-weight:700; font-family:monospace;">${tx.ref}</td>
                      <td style="font-weight:600;">${escapeHtml(tx.name)}</td>
                      <td style="font-weight:700; font-family:monospace; color:var(--text-main);">${formatMoney(tx.amount)}</td>
                      <td><span class="stat-badge ${tx.status === 'Paid' ? 'bg-success-lt c-success' : 'bg-warning-lt c-warning'}">${statusLabel}</span></td>
                      <td style="font-size:11px; color:var(--text-muted);">${formatDate(tx.date)} ${formatTime(tx.date)}</td>
                      <td style="text-align:center;" onclick="event.stopPropagation();">
                        ${clickHandler ? `<button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); ${clickHandler}" style="font-weight:700; padding:2px 8px;">${_txt("View", "দেখুন")}</button>` : "-"}
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>

          <div class="responsive-mobile-list">
            ${txs.map(tx => {
              const isSale = tx.type === "Sale";
              const isPurchase = tx.type === "Purchase";
              const isExpense = tx.type === "Expense";
              const isIncome = tx.type === "Income";
              const clickHandler = isSale ? `App.openUnifiedChallanModal('sale', '${tx.ref}')` : isPurchase ? `App.openUnifiedChallanModal('purchase', '${tx.raw?.id}')` : isExpense ? `App.openUnifiedChallanModal('expense', '${tx.raw?.id}')` : isIncome ? `App.openUnifiedChallanModal('income', '${tx.raw?.id}')` : "";
              const typeLabel = isSale ? _txt("Sale", "বিক্রি") : isPurchase ? _txt("Purchase", "ক্রয়") : isExpense ? _txt("Expense", "খরচ") : isIncome ? _txt("Income", "আয়") : tx.type;
              const statusLabel = tx.status === "Paid" ? _txt("Paid", "পরিশোধ") : tx.status === "Due" ? _txt("Due", "বাকি") : tx.status === "Partial" ? _txt("Partial", "আংশিক") : tx.status;
              return `
                <div class="app-mobile-card" ${clickHandler ? `onclick="${clickHandler}" style="cursor:pointer;"` : ""}>
                  <div class="amc-header">
                    <div class="amc-header-left">
                      <span class="stat-badge ${tx.typeClass}" style="font-weight:700;">${typeLabel}</span>
                      <div class="amc-title-box">
                        <div class="amc-title">${escapeHtml(tx.name || "N/A")}</div>
                        <div class="amc-subtitle">
                          <span>#${tx.ref}</span>
                          <span>•</span>
                          <span>${formatDate(tx.date)} ${formatTime(tx.date)}</span>
                        </div>
                      </div>
                    </div>
                    <span class="stat-badge ${tx.status === 'Paid' ? 'bg-success-lt c-success' : 'bg-warning-lt c-warning'}">
                      ${statusLabel}
                    </span>
                  </div>
                  <div class="amc-body">
                    <div class="amc-amount-box">
                      <div class="amc-main-amount" style="font-family:monospace; font-weight:700;">${formatMoney(tx.amount)}</div>
                    </div>
                    ${isSale || isPurchase ? `
                      <div class="amc-badges">
                        <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); ${clickHandler}">${_txt("Actions", "অ্যাকশন")}</button>
                      </div>
                    ` : ""}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        `}
      </div>
    `;

    // Real-time ticking glass-morphism digital clock
    if (window.App.dashboardClockInterval) {
      clearInterval(window.App.dashboardClockInterval);
    }
    const updateClock = () => {
      const liveDateEl = document.getElementById("dashLiveDate");
      const liveTimeEl = document.getElementById("dashLiveTime");
      if (liveDateEl && liveTimeEl) {
        const d = new Date();
        const isBn = ((window.App?.currentLang || "en") === "bn");
        liveDateEl.textContent = formatDate(d);
        liveTimeEl.textContent = d.toLocaleTimeString(isBn ? "bn-BD" : "en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
      } else {
        clearInterval(window.App.dashboardClockInterval);
        window.App.dashboardClockInterval = null;
      }
    };
    setTimeout(updateClock, 10);
    window.App.dashboardClockInterval = setInterval(updateClock, 1000);
  }

  // Helper category emojis
  function getCategoryEmoji(cat) {
    const c = (cat || "").toLowerCase();
    if (c.includes("চাল") || c.includes("ডাল") || c.includes("rice") || c.includes("pulse")) return "🍚";
    if (c.includes("তেল") || c.includes("ঘি") || c.includes("oil") || c.includes("ghee")) return "🛢️";
    if (c.includes("মশলা") || c.includes("spice") || c.includes("salt") || c.includes("লবণ")) return "🧂";
    if (c.includes("স্ন্যাকস") || c.includes("বিস্কুট") || c.includes("snack") || c.includes("bisc")) return "🍪";
    if (c.includes("চা") || c.includes("কফি") || c.includes("দুধ") || c.includes("tea") || c.includes("milk") || c.includes("dairy")) return "☕";
    if (c.includes("পানীয়") || c.includes("bever") || c.includes("juice") || c.includes("drink")) return "🥤";
    if (c.includes("সাবান") || c.includes("টয়লেট্রিজ") || c.includes("soap") || c.includes("wash") || c.includes("cosmetic")) return "🧼";
    return "📦";
  }

  // VIEW 2: SALES / POS
  async function renderSalesPOS(container) {
    // Preserve scroll positions and focused element state before re-rendering
    const prevWindowScroll = window.scrollY;
    const prevContainerScroll = container ? container.scrollTop : 0;
    const prevProductGridEl = document.getElementById("posProductScrollArea");
    const prevProductScroll = prevProductGridEl ? prevProductGridEl.scrollTop : null;
    const prevCartEl = document.getElementById("posCartScrollArea");
    const prevCartScroll = prevCartEl ? prevCartEl.scrollTop : null;
    const activeElId = document.activeElement ? document.activeElement.id : null;
    const activeElSelectionStart = (document.activeElement && typeof document.activeElement.selectionStart === "number") ? document.activeElement.selectionStart : null;
    const activeElSelectionEnd = (document.activeElement && typeof document.activeElement.selectionEnd === "number") ? document.activeElement.selectionEnd : null;

    const products = await dbGetAll("products");
    const activeProducts = products.filter(p => p.status !== "Inactive");
    const [categories, customers, heldCarts, bankAccounts, users] = await Promise.all([
      dbGetAll("categories"),
      dbGetAll("customers"),
      dbGetAll("heldCarts"),
      dbGetAll("bankAccounts"),
      dbGetAll("users")
    ]);

    window.App.cachedProducts = activeProducts;
    window.App.cachedCustomers = customers;
    window.App.cachedHeldCarts = heldCarts;
    window.App.cachedBankAccounts = bankAccounts;

    // Update held carts count badge
    const headerHeldBadge = document.getElementById("headerHeldCartCount");
    if (headerHeldBadge) {
      if (heldCarts.length > 0) {
        headerHeldBadge.textContent = heldCarts.length;
        headerHeldBadge.style.display = "flex";
      } else {
        headerHeldBadge.style.display = "none";
      }
    }

    const productCategories = categories.filter(c => c.type === "product" || !c.type);
    if (!window.App.posMobileTab) {
      window.App.posMobileTab = "products";
    }

    let filtered = activeProducts;
    if (window.App.activeFilter && window.App.activeFilter !== "all") {
      filtered = filtered.filter(p => p.category === window.App.activeFilter);
    }
    if (window.App.searchQuery) {
      const q = window.App.searchQuery.toLowerCase().trim();
      filtered = filtered.filter(p => {
        if (!p) return false;
        if (p._posSearchTokens) return p._posSearchTokens.includes(q);
        const tokens = `${p.name || ""} ${p.category || ""} ${p.sku || ""} ${p.barcode || ""} ${p.batchNo || ""}`.toLowerCase();
        p._posSearchTokens = tokens;
        return tokens.includes(q);
      });
    }

    // Auto populate default tax rate if not manually set
    if (!window.App.posTaxRateManual && (window.App.posTaxRate === undefined || window.App.posTaxRate === null || window.App.posTaxRate === 0)) {
      if (window.App.settings && parseFloat(window.App.settings.taxRate) > 0) {
        window.App.posTaxRate = parseFloat(window.App.settings.taxRate);
      }
    }

    // Calculations
    const subtotal = roundMoney(window.App.cart.reduce((sum, item) => sum + (item.price * item.quantity - (parseFloat(item.discount) || 0)), 0));
    const discType = window.App.posDiscountType || "flat";
    const discPct = Math.min(100, Math.max(0, parseFloat(window.App.posDiscountPercent) || 0));
    if (discType === "percent") {
      window.App.posDiscount = roundMoney((subtotal * discPct) / 100);
    }
    const invoiceDiscount = roundMoney(parseFloat(window.App.posDiscount) || 0);
    const taxRate = parseFloat(window.App.posTaxRate) || parseFloat(window.App.settings?.taxRate) || 0;
    const taxableAmount = Math.max(0, roundMoney(subtotal - invoiceDiscount));
    const taxAmount = roundMoney((taxableAmount * taxRate) / 100);
    const grandTotal = Math.max(0, roundMoney(taxableAmount + taxAmount));

    const paidVal = window.App.posPaid !== undefined && window.App.posPaid !== null
      ? parseFloat(window.App.posPaid)
      : grandTotal;
    
    // Change / Due calculation
    let dueVal = 0;
    let changeVal = 0;
    if (paidVal >= grandTotal) {
      changeVal = roundMoney(paidVal - grandTotal);
      dueVal = 0;
    } else {
      dueVal = roundMoney(grandTotal - paidVal);
      changeVal = 0;
    }

    const totalCartQty = window.App.cart.reduce((sum, item) => sum + item.quantity, 0);

    container.innerHTML = `
      <!-- Mobile Segmented Navigation Tabs -->
      <div class="pos-mobile-nav">
        <button type="button" class="pos-mobile-nav-btn ${window.App.posMobileTab === 'products' ? 'active' : ''}" onclick="App.setPosMobileTab('products')">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
          <span>${_txt("Catalog", "পণ্য ক্যাটালগ")} (${filtered.length})</span>
        </button>
        <button type="button" class="pos-mobile-nav-btn ${window.App.posMobileTab === 'cart' ? 'active' : ''}" onclick="App.setPosMobileTab('cart')">
          <div style="position:relative; display:inline-flex; align-items:center;">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
            ${totalCartQty > 0 ? `<span class="counter-badge">${totalCartQty}</span>` : ""}
          </div>
          <span>${_txt("Cart & Billing", "কার্ট ও বিলিং")} ${totalCartQty > 0 ? `(${formatMoney(grandTotal)})` : ""}</span>
        </button>
      </div>

      <div class="pos-layout">
        <!-- Left: Product Catalog Panel -->
        <div class="pos-catalog-panel ${window.App.posMobileTab === 'products' ? 'mobile-visible' : 'mobile-hidden'}">
          <div class="card" style="margin-bottom:0; padding:12px;">
            <!-- Unified Smart Search & Fast Barcode Scan Bar -->
            <div class="pos-hotkey-bar" style="margin-bottom:8px;">
              <span class="pos-hotkey-badge" onclick="document.getElementById('posSearchInput')?.focus()"><kbd>F2</kbd> ${_txt("Search", "সার্চ")}</span>
              <span class="pos-hotkey-badge" onclick="document.getElementById('posDiscountInput')?.focus()"><kbd>F4</kbd> ${_txt("Discount", "ডিসকাউন্ট")}</span>
              <span class="pos-hotkey-badge" onclick="App.completeSale()"><kbd>F8</kbd> ${_txt("Complete", "বিল সম্পন্ন")}</span>
              <span class="pos-hotkey-badge" onclick="App.holdCurrentCart()"><kbd>F9</kbd> ${_txt("Hold", "হোল্ড কার্ট")}</span>
            </div>
            <div style="display:flex; gap:6px; margin-bottom:10px;">
              <div style="position:relative; flex:1;">
                <input
                  type="text"
                  id="posSearchInput"
                  class="form-control"
                  style="padding-left:36px; padding-right:34px; font-weight:600; height:42px;"
                  placeholder="${_txt("Search product or scan barcode...", "পণ্য খুঁজুন বা বারকোড স্ক্যান করুন...")}"
                  value="${escapeAttr(window.App.searchQuery || '')}"
                  oninput="App.handlePosSearch(this.value)"
                  onkeydown="if(event.key==='Enter') { App.handlePosSearchAndScan(this.value); }"
                  autocomplete="off"
                />
                <span style="position:absolute; left:12px; top:12px; color:var(--text-muted); pointer-events:none; display:inline-flex;">${smpIcon('search', 16)}</span>
                <button type="button" id="posSearchClearBtn" class="icon-btn" style="position:absolute; right:4px; top:4px; width:34px; height:34px; border:none; background:transparent; display:${window.App.searchQuery ? 'flex' : 'none'};" title="${_txt("Clear", "মুছে ফেলুন")}" onclick="App.clearPosSearch()">${smpIcon('x', 15)}</button>
              </div>
              <button type="button" class="btn btn-primary" style="padding:0 12px; height:42px; display:inline-flex; align-items:center; gap:6px; flex-shrink:0;" title="${_txt("Camera Barcode Scanner", "ক্যামেরা বারকোড স্ক্যানার")}" onclick="App.openCameraScannerModal()">
                ${smpIcon('camera', 17)}
                <span class="header-desktop-only">${_txt("Scanner", "স্ক্যানার")}</span>
              </button>
            </div>

            <!-- Category Pills with Horizontal Scroll Controls -->
            <div class="filter-bar-wrapper">
              <button class="filter-scroll-btn" title="Scroll left" onclick="App.scrollPosCategories(-160)" aria-label="Previous categories">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
              </button>
              <div class="filter-bar" id="posCategoryFilterBar">
                <button class="pill ${window.App.activeFilter === 'all' ? 'active' : ''}" onclick="App.setPosCategory('all')">${t("all_categories")}</button>
                ${productCategories.map(cat => `
                  <button class="pill ${window.App.activeFilter === cat.name ? 'active' : ''}" data-cat="${escapeAttr(cat.name)}" onclick="App.setPosCategory(this.getAttribute('data-cat'))">${escapeHtml(cat.name)}</button>
                `).join("")}
              </div>
              <button class="filter-scroll-btn" title="Scroll right" onclick="App.scrollPosCategories(160)" aria-label="Next categories">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:12px; color:var(--text-muted); padding-top:4px;">
              <span id="posProductCountLabel">${filtered.length} ${_txt("products found", "টি পণ্য পাওয়া গেছে")}</span>
              <div style="display:flex; align-items:center; gap:8px;">
                <span class="header-desktop-only">${_txt("Tap to add to cart", "ট্যাপ করে কার্টে যোগ করুন")}</span>
                <div class="pos-view-toggle" role="group" aria-label="Catalog View Mode">
                  <button type="button" class="pos-view-toggle-btn ${(window.App.posCatalogView || localStorage.getItem('smp_pos_catalog_view') || 'grid') !== 'list' ? 'active' : ''}" title="${_txt('Card Grid View', 'কার্ড গ্রিড ভিউ')}" onclick="App.setPosCatalogView('grid')">${smpIcon('grid', 14)}</button>
                  <button type="button" class="pos-view-toggle-btn ${(window.App.posCatalogView || localStorage.getItem('smp_pos_catalog_view') || 'grid') === 'list' ? 'active' : ''}" title="${_txt('Compact List View', 'কমপ্যাক্ট লিস্ট ভিউ')}" onclick="App.setPosCatalogView('list')">${smpIcon('list', 14)}</button>
                </div>
              </div>
            </div>
          </div>

          <!-- Products Catalog (Grid or Compact Fast List) -->
          <div id="posProductScrollArea" style="max-height: calc(100vh - 300px); overflow-y:auto; padding:4px 2px;">
            ${(() => {
              const posViewMode = window.App.posCatalogView || localStorage.getItem("smp_pos_catalog_view") || "grid";
              if (filtered.length === 0) {
                return `
                  <div class="empty-state" style="padding:28px 16px;">
                    <p>${t("no_data")}</p>
                    <button class="btn btn-sm btn-outline" onclick="App.openAddProductModal()">${t("add_product")}</button>
                  </div>
                `;
              }
              if (posViewMode === "list") {
                return `
                  <div class="product-list-compact">
                    ${filtered.map(p => {
                      const safeId = String(p.id).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
                      const stock = parseFloat(p.currentStock) || 0;
                      const unit = p.unit ? ` ${escapeHtml(p.unit)}` : "";
                      const stockClass = stock <= 0 ? "c-danger" : stock <= (parseFloat(p.minStock) || 5) ? "c-warning" : "c-success";
                      const stockText = stock <= 0 ? _txt("Out of Stock", "স্টক শেষ") : `${stock}${unit}`;
                      const cartItem = (window.App && window.App.cart) ? window.App.cart.find(i => String(i.productId) === String(p.id)) : null;
                      const cartQty = cartItem ? cartItem.quantity : 0;
                      const isOutOfStock = stock <= 0;
                      const isMaxInCart = stock > 0 && cartQty >= stock;
                      return `
                        <div class="pos-list-row ${cartQty > 0 ? 'in-cart' : ''} ${isOutOfStock ? 'out-of-stock' : ''}" ${(!isOutOfStock && cartQty === 0) ? `onclick="App.addToCart('${safeId}')"` : ""}>
                          <div class="pos-list-main">
                            <div class="pos-list-name notranslate" translate="no" title="${escapeHtml(p.name)}">${escapeHtml(p.name)}</div>
                            <div class="pos-list-meta">
                              <span class="${stockClass}" style="font-weight:700;">${stockText}</span>
                              ${p.sku || p.barcode ? `<span>·</span><span>${escapeHtml(p.sku || p.barcode)}</span>` : ""}
                              ${p.category ? `<span>·</span><span>${escapeHtml(p.category)}</span>` : ""}
                            </div>
                          </div>
                          <div class="pos-list-right" onclick="event.stopPropagation();">
                            <span class="pos-list-price">${formatMoney(p.sellingPrice)}</span>
                            ${cartQty > 0 ? `
                              <div class="pos-list-qty-ctrl">
                                <button type="button" class="pos-list-qty-btn" title="Reduce" onclick="App.reduceFromCart('${safeId}')">-</button>
                                <span class="pos-list-qty-val">${cartQty}</span>
                                <button type="button" class="pos-list-qty-btn" ${isMaxInCart ? 'disabled style="opacity:0.45; cursor:not-allowed;"' : `onclick="App.addToCart('${safeId}')"`} title="Add">+</button>
                              </div>
                            ` : (isOutOfStock ? `
                              <span style="font-size:11px; font-weight:700; color:var(--danger);">${_txt("Out", "শেষ")}</span>
                            ` : `
                              <button type="button" class="pos-list-add-btn" onclick="App.addToCart('${safeId}')">+ ${_txt("Add", "যোগ")}</button>
                            `)}
                          </div>
                        </div>
                      `;
                    }).join("")}
                  </div>
                `;
              }
              return `
                <div class="product-grid">
                  ${filtered.map(p => {
                    const safeId = String(p.id).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
                    const stock = parseFloat(p.currentStock) || 0;
                    const unit = p.unit ? ` ${p.unit}` : "";
                    const stockClass = stock <= 0 ? "c-danger" : stock <= (parseFloat(p.minStock) || 5) ? "c-warning" : "c-success";
                    const stockText = stock <= 0 ? _txt("Out of Stock", "স্টক শেষ") : `${_txt("Stock", "স্টক")}: ${stock}${unit}`;
                    const cartItem = (window.App && window.App.cart) ? window.App.cart.find(i => String(i.productId) === String(p.id)) : null;
                    const cartQty = cartItem ? cartItem.quantity : 0;
                    const isOutOfStock = stock <= 0;
                    const isMaxInCart = stock > 0 && cartQty >= stock;
                    return `
                      <div class="pos-item-card ${cartQty > 0 ? 'in-cart' : ''} ${isOutOfStock ? 'out-of-stock' : ''}" style="${isOutOfStock ? 'opacity:0.65;' : ''}" ${(!isOutOfStock && cartQty === 0) ? `onclick="App.addToCart('${safeId}')"` : ""}>
                        ${cartQty > 0 ? `
                          <div class="pos-card-cart-badge" title="Remove" onclick="event.stopPropagation(); App.removeFromCartByProductId('${safeId}');">
                            <span>${cartQty} ${_txt("in cart", "টি কার্টে")}</span>
                            <span style="font-size:12px; font-weight:700; line-height:1; margin-left:2px;">✕</span>
                          </div>
                        ` : ""}
                        <div class="pos-item-img">
                          ${p.image ? `<img src="${escapeAttr(p.image)}" alt="${escapeAttr(p.name)}" />` : `<span class="pos-item-emoji">${getCategoryEmoji(p.category)}</span>`}
                        </div>
                        <div class="pos-item-name notranslate" translate="no" title="${escapeAttr(p.name)}">${escapeHtml(p.name)}</div>
                        <div class="pos-item-footer">
                          <span class="pos-item-price">${formatMoney(p.sellingPrice)}</span>
                          <span class="pos-item-stock ${stockClass}">${stockText}</span>
                        </div>
                        ${cartQty > 0 ? `
                          <div class="pos-card-qty-control" onclick="event.stopPropagation();">
                            <button type="button" class="pos-card-qty-btn" title="Reduce" onclick="event.stopPropagation(); App.reduceFromCart('${safeId}');">-</button>
                            <span class="pos-card-qty-val">${cartQty}</span>
                            ${isMaxInCart ? `
                              <button type="button" class="pos-card-qty-btn" disabled style="opacity:0.4; cursor:not-allowed;" title="${_txt("Max Stock Reached", "সর্বোচ্চ স্টক")}"><span style="font-size:12px; opacity:0.6;">+</span></button>
                            ` : `
                              <button type="button" class="pos-card-qty-btn" title="Add" onclick="event.stopPropagation(); App.addToCart('${safeId}');">+</button>
                            `}
                          </div>
                        ` : (isOutOfStock ? `
                          <button type="button" class="pos-card-add-btn" disabled style="opacity:0.6; cursor:not-allowed; background:var(--bg-surface-alt); color:var(--text-muted); border:1px solid var(--border-color);">
                            ${smpIcon('xCircle', 13)} <span>${_txt("Out of Stock", "স্টক শেষ")}</span>
                          </button>
                        ` : `
                          <button type="button" class="pos-card-add-btn" onclick="event.stopPropagation(); App.addToCart('${safeId}');">
                            <span>+ ${_txt("Add to Cart", "কার্টে যোগ")}</span>
                          </button>
                        `)}
                      </div>
                    `;
                  }).join("")}
                </div>
              `;
            })()}
          </div>
        </div>

        <!-- Right: Cart & Billing Panel (Optimized & Compact Premium Layout) -->
        <div class="pos-billing-panel card ${window.App.posMobileTab === 'cart' ? 'mobile-visible' : 'mobile-hidden'}" style="padding:12px 14px;">
          <div class="pos-back-catalog-btn" style="margin-bottom:8px;">
            <button type="button" class="btn btn-outline btn-block" style="font-weight:700; height:38px; font-size:13px; border-color:var(--primary); color:var(--primary); background:var(--primary-lt);" onclick="App.setPosMobileTab('products')">
              ${smpIcon('chevronLeft', 15)} <span>${_txt("Add More Products (Back to Catalog)", "আরও পণ্য যোগ করুন (ক্যাটালগে ফিরুন)")}</span>
            </button>
          </div>

          <!-- Compact Cart Header & Retail/Wholesale Switch -->
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; padding-bottom:8px; margin-bottom:8px; border-bottom:1px solid var(--border-color);">
            <div style="display:flex; align-items:center; gap:8px;">
              <h3 class="card-title" style="font-size:14.5px; font-weight:700; margin:0; display:flex; align-items:center; gap:6px;">
                <span style="color:var(--primary); display:inline-flex;">${smpIcon('cart', 17)}</span>
                <span>${_txt("Cart & Billing", "কার্ট ও বিলিং")}</span>
                <span id="posCartBadge" style="font-size:11px; font-weight:700; background:var(--primary-lt); color:var(--primary); padding:1px 7px; border-radius:10px; font-variant-numeric:tabular-nums;">${totalCartQty}</span>
              </h3>

              <!-- 1-Click Retail / Wholesale Price Mode Switch -->
              <div style="display:inline-flex; background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:7px; padding:2px;">
                <button type="button" onclick="App.setPosPriceMode('retail')" style="border:none; padding:2px 7px; border-radius:5px; font-size:10.5px; font-weight:700; cursor:pointer; background:${(window.App.posPriceMode || 'retail') === 'retail' ? 'var(--primary)' : 'transparent'}; color:${(window.App.posPriceMode || 'retail') === 'retail' ? '#fff' : 'var(--text-muted)'}; transition:all 0.15s;" title="${_txt('Retail Price Mode', 'খুচরা মূল্য মোড')}">
                  ${_txt("Retail", "খুচরা")}
                </button>
                <button type="button" onclick="App.setPosPriceMode('wholesale')" style="border:none; padding:2px 7px; border-radius:5px; font-size:10.5px; font-weight:700; cursor:pointer; background:${window.App.posPriceMode === 'wholesale' ? '#0d9488' : 'transparent'}; color:${window.App.posPriceMode === 'wholesale' ? '#fff' : 'var(--text-muted)'}; transition:all 0.15s;" title="${_txt('Switch to Wholesale Prices', 'পাইকারি মূল্যে পরিবর্তন করুন')}">
                  ${_txt("Wholesale", "পাইকারি")}
                </button>
              </div>
            </div>

            <div style="display:flex; gap:4px; flex-wrap:wrap; align-items:center;">
              <button type="button" class="btn btn-xs btn-outline" style="color:var(--danger); font-weight:700; height:26px; padding:0 7px; font-size:11px;" title="${_txt("Sales Return & Refund", "বিক্রয় ফেরত ও রিফান্ড")}" onclick="App.openSalesReturnModal()">
                ${smpIcon('rotateCcw', 12)} ${_txt("Return", "ফেরত")}
              </button>
              ${heldCarts.length > 0 ? `
                <button type="button" class="btn btn-xs btn-outline" style="color:var(--primary); font-weight:700; height:26px; padding:0 7px; font-size:11px;" onclick="App.openHoldCartsModal()">
                  ${smpIcon('inbox', 12)} ${_txt("Held", "হোল্ড")} (${heldCarts.length})
                </button>
              ` : ""}
              ${window.App.cart.length > 0 ? `
                <button type="button" class="btn btn-xs btn-outline" style="color:var(--warning); font-weight:700; height:26px; padding:0 7px; font-size:11px;" title="${_txt('Hold this sale temporarily (F9)', 'বিলটি সাময়িকভাবে হোল্ড করুন (F9)')}" onclick="App.holdCurrentCart()">
                  ${smpIcon('pause', 12)} ${_txt("Hold", "হোল্ড করুন")}
                </button>
                <button type="button" class="btn btn-xs btn-ghost c-danger" style="font-weight:700; height:26px; padding:0 6px; font-size:11px;" onclick="App.clearCart()" title="${_txt('Clear Cart', 'কার্ট খালি করুন')}">${smpIcon('x', 12)} ${_txt("Clear", "খালি")}</button>
              ` : ""}
            </div>
          </div>

          <!-- Inline Quick-Resume Held Bills Strip (1-Click Counter Switching) -->
          ${heldCarts.length > 0 ? `
            <div class="pos-held-strip" aria-label="Held Bills Quick Switch">
              <span class="pos-held-strip-label">${smpIcon('pause', 12)} ${_txt("Held:", "হোল্ড:")}</span>
              ${heldCarts.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map(hc => {
                const hcAmt = (hc.items || []).reduce((s, it) => s + ((parseFloat(it.price) || 0) * (parseFloat(it.quantity) || 0) - (parseFloat(it.discount) || 0)), 0);
                const hcLabel = escapeHtml(hc.note || hc.customerName || _txt("Walk-in", "কাস্টমার"));
                const hcIdSafe = String(hc.id).replace(/'/g, "\\'");
                return `
                  <div class="pos-held-chip" onclick="App.resumeHeldCart('${hcIdSafe}')" title="${_txt('Click to resume bill', 'বিলটি চালু করতে ক্লিক করুন')} — ${hcLabel} (${(hc.items || []).length} ${_txt('items', 'পণ্য')})">
                    <span class="pos-held-chip-name">${hcLabel}</span>
                    <span class="pos-held-chip-amt">${formatMoney(hcAmt)}</span>
                    <button type="button" class="pos-held-chip-remove" title="${_txt('Discard held bill', 'হোল্ড বিল বাতিল করুন')}" onclick="event.stopPropagation(); App.discardHeldCartInline('${hcIdSafe}')">${smpIcon('x', 11)}</button>
                  </div>
                `;
              }).join("")}
            </div>
          ` : ""}

          ${window.App.editingInvoiceNo ? `
            <div style="background:var(--warning-lt); border:1.5px dashed var(--warning); border-radius:8px; padding:8px 10px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center; gap:6px;">
              <span style="font-weight:700; color:var(--warning); font-size:12px; display:inline-flex; align-items:center; gap:5px;">
                ${smpIcon('edit', 13)} ${_txt("EDITING INVOICE", "চালান সংশোধন")}: #${window.App.editingInvoiceNo}
              </span>
              <button type="button" class="btn btn-xs btn-outline" style="border-color:var(--warning); color:var(--warning); font-weight:700; height:24px; padding:0 8px;" onclick="App.cancelEditingInvoice()">
                ${smpIcon('x', 12)} ${_txt("Cancel", "বাতিল")}
              </button>
            </div>
          ` : ""}

          <!-- Compact Customer & Salesperson Block -->
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:8px 10px; margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px; font-size:11px; gap:6px; flex-wrap:wrap;">
              <span style="font-weight:700; color:var(--text-muted); display:inline-flex; align-items:center; gap:4px;">${smpIcon('user', 13)} ${t("select_customer")}:</span>
              ${(() => {
                const curU = window.App.currentUser || { id: "owner", username: "admin", name: _txt("Admin", "অ্যাডমিন") };
                const activeStaff = (users || []).filter(u => u && u.status !== "Deleted");
                const matchedStaff = activeStaff.find(u =>
                  u.id === curU.id ||
                  (curU.username && u.username === curU.username) ||
                  (curU.name && u.name === curU.name)
                );
                const salespersonDisplay = (window.App.editingInvoiceNo && window.App.editingInvoiceSalesmanName)
                  ? window.App.editingInvoiceSalesmanName
                  : (matchedStaff ? (matchedStaff.name || matchedStaff.username) : (curU.name || curU.username || _txt("Admin", "অ্যাডমিন")));
                return `
                  <span style="color:var(--text-muted); font-weight:700; display:inline-flex; align-items:center; gap:4px;" title="${_txt('Logged-in Salesperson', 'লগইনকৃত বিক্রয়কর্মী')}">
                    ${smpIcon('briefcase', 12)} <span>${escapeHtml(salespersonDisplay)}</span>
                  </span>
                `;
              })()}
            </div>
            <div style="display:flex; gap:6px; align-items:center;">
              <div style="flex:1; min-width:0;">
                ${App.getCustomerComboboxHtml({
                  id: "posCustomerSelect",
                  selectedId: window.App.posCustomer,
                  customers: customers,
                  allowWalkIn: true,
                  placeholder: _txt("Search customer (name or phone)...", "কাস্টমার খুঁজুন (নাম বা ফোন)..."),
                  onSelect: "setPosCustomer"
                })}
              </div>
              <button type="button" class="icon-btn" style="width:36px; height:36px; min-width:36px; border-radius:8px; font-size:17px; font-weight:700; background:var(--bg-surface);" title="${_txt("Add New Customer", "নতুন কাস্টমার যোগ")}" onclick="App.openAddCustomerModal(null, true)">+</button>
            </div>
            <div id="posCustomerAlertArea" style="margin-top:4px;">
              ${(() => {
                if (!window.App.posCustomer) return "";
                const selCust = customers.find(c => c.id === window.App.posCustomer);
                if (!selCust) return "";
                if (typeof window.App.buildPosCustomerAlertHtml === "function") {
                  return window.App.buildPosCustomerAlertHtml(selCust);
                }
                return "";
              })()}
            </div>
          </div>

          <!-- Cart Items List with Inline Price Edit, Qty, Discount & Instant Calculation -->
          <div id="posCartScrollArea" style="max-height: min(300px, 38vh); overflow-y:auto; margin-bottom:10px; padding-right:2px; display:flex; flex-direction:column; gap:6px;">
            ${window.App.cart.length === 0 ? `
              <div class="empty-state" style="padding:22px 12px; background:var(--bg-surface-alt); border-radius:10px; border:1px dashed var(--border-color); text-align:center;">
                <div style="font-size:28px; margin-bottom:4px;">🛒</div>
                <p style="font-size:13px; font-weight:700; color:var(--text-main); margin:0 0 3px;">
                  ${_txt("Your cart is currently empty", "আপনার কার্ট বর্তমানে খালি আছে")}
                </p>
                <p style="font-size:11px; color:var(--text-muted); margin:0 0 8px;">
                  ${_txt("Tap products from the catalog or scan barcode to add.", "ক্যাটালগ থেকে পণ্য ট্যাপ করুন বা বারকোড স্ক্যান করুন।")}
                </p>
              </div>
            ` : window.App.cart.map((item, idx) => {
              const itemTotal = roundMoney((item.price * item.quantity) - (parseFloat(item.discount) || 0));
              const isAtMaxStock = typeof item.stock === "number" && item.stock >= 0 && item.quantity >= item.stock;
              const hasWholesale = parseFloat(item.wholesalePrice) > 0;
              return `
                <div class="cart-item" style="padding:8px 10px; border-radius:10px; border:1px solid var(--border-color); background:var(--bg-surface); margin-bottom:0;">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:6px;">
                    <div style="flex:1; min-width:0;">
                      <div style="display:flex; align-items:center; gap:5px;">
                        <span style="font-size:13px; font-weight:700; color:var(--text-main); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(item.name)}">${idx + 1}. ${escapeHtml(item.name)}</span>
                      </div>
                      <div style="font-size:10.5px; color:var(--text-muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:2px;">
                        <span>${_txt("Unit:", "একক:")} <strong>${escapeHtml(item.unit || "pcs")}</strong></span>
                        ${typeof item.stock === "number" ? `<span style="color:${isAtMaxStock ? 'var(--danger)' : 'var(--text-muted)'}; font-weight:700;">• ${_txt("Stock:", "মজুদ:")} ${item.stock}</span>` : ''}
                        ${hasWholesale ? `<span style="color:#0d9488; font-weight:700;">• ${_txt("WS:", "পাইকারি:")} ${formatMoney(item.wholesalePrice)}</span>` : ''}
                      </div>
                    </div>
                    <div style="display:flex; align-items:center; gap:6px;">
                      <span id="cartItemTotal_${idx}" style="font-weight:700; color:var(--primary); font-size:13.5px; font-family:monospace; white-space:nowrap;">
                        ${formatMoney(itemTotal)}
                      </span>
                      <button type="button" class="icon-btn" style="width:24px; height:24px; min-width:24px; border:none; color:var(--danger); font-size:13px; background:var(--danger-lt); border-radius:6px;" title="${_txt('Remove Item', 'পণ্য সরান')}" onclick="App.removeCartItem(${idx})">✕</button>
                    </div>
                  </div>

                  <!-- Controls Row: Unit Price | Qty (-/+/input) | Item Discount -->
                  <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; margin-top:6px; flex-wrap:wrap;">
                    <!-- Inline Editable Unit Price -->
                    <div style="display:flex; align-items:center; gap:3px; background:var(--bg-surface-alt); padding:2px 6px; border-radius:6px; border:1px solid var(--border-color);" title="${_txt('Edit Unit Selling Price', 'একক বিক্রয়মূল্য পরিবর্তন করুন')}">
                      <span style="font-size:10.5px; color:var(--text-muted); font-weight:700;">৳</span>
                      <input type="number" min="0" step="any" style="width:58px; height:26px; text-align:right; border:1px solid var(--border-color); border-radius:4px; font-size:11.5px; font-weight:700; padding:0 4px; background:var(--bg-surface); color:var(--text-main);" value="${item.price}" oninput="App.setCartItemPrice(${idx}, this.value, true)" onchange="App.setCartItemPrice(${idx}, this.value, false)" />
                    </div>

                    <!-- Quantity Stepper -->
                    <div class="cart-qty-ctrl" style="gap:3px;">
                      <button type="button" class="qty-btn" style="width:28px; height:28px; font-size:14px;" title="Decrease" onclick="App.updateCartQty(${idx}, -1)">-</button>
                      <input type="number" min="0.001" max="${item.stock || ''}" step="any" style="width:50px; height:28px; text-align:center; font-weight:700; border:1px solid ${isAtMaxStock ? 'var(--warning)' : 'var(--border-color)'}; border-radius:6px; font-size:12.5px; background:var(--bg-surface); color:var(--text-main);" value="${item.quantity}" oninput="App.setCartItemQuantityLive(${idx}, this.value)" onchange="App.setCartItemQuantity(${idx}, this.value)" />
                      <button type="button" id="cartQtyPlusBtn_${idx}" class="qty-btn" style="width:28px; height:28px; font-size:14px; ${isAtMaxStock ? 'opacity:0.4; cursor:not-allowed;' : ''}" ${isAtMaxStock ? 'disabled' : ''} title="${isAtMaxStock ? _txt('Max Stock Reached', 'সর্বোচ্চ স্টক') : 'Increase'}" onclick="App.updateCartQty(${idx}, 1)">+</button>
                    </div>

                    <!-- Item-Level Discount -->
                    <div style="display:flex; align-items:center; gap:3px; background:var(--bg-surface-alt); padding:2px 6px; border-radius:6px; border:1px solid var(--border-color);" title="${_txt('Item Discount (৳)', 'পণ্য ছাড় (৳)')}">
                      <span style="font-size:10.5px; color:var(--text-muted); font-weight:600;">${_txt("Disc", "ছাড়")}:</span>
                      <input type="number" min="0" step="any" style="width:46px; height:26px; text-align:right; border:1px solid var(--border-color); border-radius:4px; font-size:11px; font-weight:700; padding:0 4px; background:var(--bg-surface); color:var(--text-main);" placeholder="0" value="${item.discount || 0}" oninput="App.setCartItemDiscount(${idx}, this.value, true)" onchange="App.setCartItemDiscount(${idx}, this.value, false)" />
                    </div>
                  </div>

                  <!-- Optional Serial / Warranty Row -->
                  ${(item.hasWarranty || item.requiresSerial || item.showWarrantyInput || item.serialNumber || item.warrantyPeriod) ? `
                    <div style="display:flex; gap:5px; margin-top:6px; flex-wrap:wrap; align-items:center;">
                      <input type="text" class="form-control" style="flex:1; min-width:105px; height:26px; font-size:11px; padding:2px 6px;" placeholder="🔢 ${_txt("Serial / IMEI No.", "সিরিয়াল / IMEI নং")}" value="${escapeHtml(item.serialNumber || '')}" oninput="if(App.cart[${idx}]) App.cart[${idx}].serialNumber = this.value;" />
                      <input type="text" class="form-control" style="width:115px; height:26px; font-size:11px; padding:2px 6px;" placeholder="🛡️ ${_txt("Warranty (1 Yr)", "ওয়ারেন্টি (১ বছর)")}" value="${escapeHtml(item.warrantyPeriod || '')}" oninput="if(App.cart[${idx}]) App.cart[${idx}].warrantyPeriod = this.value;" />
                      ${(!item.hasWarranty && !item.requiresSerial) ? `
                        <button type="button" class="btn btn-xs btn-outline" style="height:24px; padding:0 5px; font-size:10.5px; border:none; color:var(--text-muted);" onclick="App.toggleCartItemWarranty(${idx})" title="${_txt("Hide", "লুকান")}">✕</button>
                      ` : ''}
                    </div>
                  ` : `
                    <div style="display:flex; justify-content:flex-end; margin-top:3px;">
                      <a href="javascript:void(0)" onclick="App.toggleCartItemWarranty(${idx})" style="font-size:10px; color:var(--text-muted); text-decoration:none; display:inline-flex; align-items:center; gap:3px;">
                        <span style="font-weight:700;">+</span> <span>${_txt("Serial / Warranty", "সিরিয়াল / ওয়ারেন্টি")}</span>
                      </a>
                    </div>
                  `}
                </div>
              `;
            }).join("")}
          </div>

          <!-- Billing Breakdown & Payment Controls -->
          <div style="border-top:1px solid var(--border-color); padding-top:8px; display:flex; flex-direction:column; gap:7px; font-size:12.5px;">
            <!-- Subtotal & Discount (৳ / %) Row -->
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="color:var(--text-muted); font-weight:600;">${t("subtotal")}:</span>
              <span id="posSubtotalVal" style="font-weight:700; font-family:monospace; font-size:13.5px;">${formatMoney(subtotal)}</span>
            </div>

            <!-- Invoice Level Discount with Flat (৳) vs Percent (%) Switch -->
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; background:var(--bg-surface-alt); padding:6px 8px; border-radius:8px; border:1px solid var(--border-color);">
              <div style="display:flex; flex-direction:column; gap:4px;">
                <div style="display:flex; align-items:center; gap:6px;">
                  <span style="color:var(--text-main); font-weight:700; font-size:12px;">${_txt("Discount", "ইনভয়েস ছাড়")}:</span>
                  <div style="display:inline-flex; background:var(--bg-surface); border:1px solid var(--border-color); border-radius:6px; padding:1px;">
                    <button type="button" onclick="App.setPosDiscountType('flat')" style="border:none; padding:1px 6px; border-radius:4px; font-size:10.5px; font-weight:700; cursor:pointer; background:${discType === 'flat' ? 'var(--primary)' : 'transparent'}; color:${discType === 'flat' ? '#fff' : 'var(--text-muted)'};">৳</button>
                    <button type="button" onclick="App.setPosDiscountType('percent')" style="border:none; padding:1px 6px; border-radius:4px; font-size:10.5px; font-weight:700; cursor:pointer; background:${discType === 'percent' ? 'var(--primary)' : 'transparent'}; color:${discType === 'percent' ? '#fff' : 'var(--text-muted)'};">%</button>
                  </div>
                  <span id="posCalculatedDiscountBadge" style="font-size:11px; font-weight:700; color:var(--danger); font-family:monospace;">
                    ${invoiceDiscount > 0 ? `(-${formatMoney(invoiceDiscount)})` : ""}
                  </span>
                </div>
                <div style="display:flex; gap:3px; flex-wrap:wrap;">
                  ${discType === "percent" ? `
                    <button type="button" class="btn btn-xs ${discPct === 0 ? 'btn-primary' : 'btn-outline'}" style="height:22px; padding:0 6px; font-size:10.5px;" onclick="App.setPosDiscount(0)">0%</button>
                    <button type="button" class="btn btn-xs ${discPct === 5 ? 'btn-primary' : 'btn-outline'}" style="height:22px; padding:0 6px; font-size:10.5px;" onclick="App.setPosDiscount(5)">5%</button>
                    <button type="button" class="btn btn-xs ${discPct === 10 ? 'btn-primary' : 'btn-outline'}" style="height:22px; padding:0 6px; font-size:10.5px;" onclick="App.setPosDiscount(10)">10%</button>
                    <button type="button" class="btn btn-xs ${discPct === 15 ? 'btn-primary' : 'btn-outline'}" style="height:22px; padding:0 6px; font-size:10.5px;" onclick="App.setPosDiscount(15)">15%</button>
                  ` : `
                    <button type="button" class="btn btn-xs ${invoiceDiscount === 0 ? 'btn-primary' : 'btn-outline'}" style="height:22px; padding:0 6px; font-size:10.5px;" onclick="App.setPosDiscount(0)">${_txt("৳0", "৳০")}</button>
                    <button type="button" class="btn btn-xs ${invoiceDiscount === 20 ? 'btn-primary' : 'btn-outline'}" style="height:22px; padding:0 6px; font-size:10.5px;" onclick="App.setPosDiscount(20)">${_txt("৳20", "৳২০")}</button>
                    <button type="button" class="btn btn-xs ${invoiceDiscount === 50 ? 'btn-primary' : 'btn-outline'}" style="height:22px; padding:0 6px; font-size:10.5px;" onclick="App.setPosDiscount(50)">${_txt("৳50", "৳৫০")}</button>
                    <button type="button" class="btn btn-xs ${invoiceDiscount === 100 ? 'btn-primary' : 'btn-outline'}" style="height:22px; padding:0 6px; font-size:10.5px;" onclick="App.setPosDiscount(100)">${_txt("৳100", "৳১০০")}</button>
                  `}
                </div>
              </div>
              <input id="posDiscountInput" type="number" min="0" step="any" class="form-control" style="width:86px; height:34px; text-align:right; font-weight:700; font-family:monospace; background:var(--bg-surface);" value="${discType === 'percent' ? discPct : window.App.posDiscount}" oninput="App.setPosDiscount(this.value, true)" />
            </div>

            <!-- Collapsible Extra Options Toggle (VAT, Invoice Note, EMI, Courier, Warranty, Printer) -->
            ${(() => {
              const isPosMod = (k) => (typeof window.App?.isModuleEnabled === "function" ? window.App.isModuleEnabled(k) : true);
              const showEmiBtn = isPosMod("emi_ledger");
              const showCourierBtn = isPosMod("deliveries");
              const showWarrantyBtn = isPosMod("warranty_center");
              const hasActiveExtra = Boolean(taxRate > 0 || (showEmiBtn && window.App.posEmiConfig) || (showCourierBtn && window.App.posDeliveryConfig) || (window.App.posInvoiceNote && window.App.posInvoiceNote.trim()));
              const isOpen = Boolean(window.App.posExtraOptionsOpen || hasActiveExtra);
              const isPaidInFull = (paidVal >= grandTotal && grandTotal > 0);
              const isEmiActive = showEmiBtn && !!window.App.posEmiConfig;
              const extraPartsEn = ["VAT", "Note"];
              const extraPartsBn = ["ভ্যাট", "নোট"];
              if (showEmiBtn) { extraPartsEn.push("EMI"); extraPartsBn.push("কিস্তি"); }
              if (showCourierBtn) { extraPartsEn.push("Courier"); extraPartsBn.push("কুরিয়ার"); }
              return `
                <div>
                  <button type="button" onclick="App.togglePosExtraOptions()" style="width:100%; display:flex; justify-content:space-between; align-items:center; padding:6px 10px; border-radius:8px; border:1px dashed var(--border-color); background:var(--bg-surface); color:var(--text-main); font-size:11.5px; font-weight:700; cursor:pointer;">
                    <span style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                      <span>⚙️ ${_txt(`Extra Options (${extraPartsEn.join(", ")})`, `অতিরিক্ত অপশন (${extraPartsBn.join(", ")})`)}</span>
                      ${taxRate > 0 ? `<span class="badge bg-primary-lt c-primary" style="font-size:10px;">VAT ${taxRate}%</span>` : ""}
                      ${isEmiActive ? `<span class="badge bg-primary-lt c-primary" style="font-size:10px;">EMI</span>` : ""}
                      ${(showCourierBtn && window.App.posDeliveryConfig) ? `<span class="badge bg-success-lt c-success" style="font-size:10px;">🚚 ${escapeHtml(window.App.posDeliveryConfig.courierName)}</span>` : ""}
                    </span>
                    <span id="posExtraOptionsArrow" style="font-size:11px; color:var(--text-muted);">${isOpen ? "▲" : "▼"}</span>
                  </button>

                  <div id="posExtraOptionsPanel" style="display:${isOpen ? 'flex' : 'none'}; flex-direction:column; gap:7px; padding:8px 10px; margin-top:4px; border-radius:8px; background:var(--bg-surface-alt); border:1px solid var(--border-color);">
                    <!-- VAT / Tax Rate Row -->
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                      <span style="color:var(--text-muted); font-weight:600; font-size:12px;">${_txt("VAT / Tax Rate", "ভ্যাট / ট্যাক্স হার")} (%):</span>
                      <div style="display:flex; align-items:center; gap:6px;">
                        <span id="posTaxAmountVal" style="font-size:11.5px; font-weight:700; color:var(--primary); font-family:monospace;">${formatMoney(taxAmount)}</span>
                        <input id="posTaxRateInput" type="number" min="0" step="any" class="form-control" style="width:76px; height:30px; text-align:right; font-weight:700; background:var(--bg-surface);" value="${window.App.posTaxRate !== undefined && window.App.posTaxRate !== null && window.App.posTaxRate !== '' ? window.App.posTaxRate : (window.App.settings?.taxRate || 0)}" oninput="App.setPosTaxRate(this.value, true)" />
                      </div>
                    </div>

                    <!-- Quick Invoice Note -->
                    <div>
                      <input type="text" id="posInvoiceNoteInput" class="form-control" style="height:30px; font-size:11.5px; background:var(--bg-surface);" placeholder="📝 ${_txt('Add invoice note or remark (optional)...', 'চালানে সংক্ষিপ্ত নোট বা মন্তব্য লিখুন (ঐচ্ছিক)...')}" value="${escapeHtml(window.App.posInvoiceNote || '')}" oninput="App.setPosInvoiceNote(this.value)" />
                    </div>

                    <!-- EMI, Courier, Warranty & Thermal Printer Toolbar -->
                    <div style="display:flex; gap:5px; flex-wrap:wrap;">
                      ${showEmiBtn ? `
                      <button type="button" id="posEmiToolbarBtn"
                        class="btn btn-xs ${isEmiActive ? 'btn-primary' : 'btn-outline'}"
                        style="flex:1; font-weight:700; padding:5px 7px; ${isPaidInFull ? 'opacity:0.45; cursor:not-allowed;' : ''}"
                        ${isPaidInFull ? 'disabled' : ''}
                        title="${isPaidInFull ? _txt('Paid in Full - EMI Not Applicable', 'সম্পূর্ণ মূল্য পরিশোধ করায় কিস্তি প্রযোজ্য নয়') : (isEmiActive ? _txt('Edit Installment Plan', 'কিস্তি প্ল্যান সংশোধন করুন') : _txt('Setup Installment Plan', 'কিস্তি প্ল্যান যুক্ত করুন'))}"
                        onclick="${isPaidInFull ? "showToast(_txt('Paid in full - EMI not applicable', 'সম্পূর্ণ মূল্য পরিশোধ করা হলে কিস্তি প্রযোজ্য নয়'), 'warning')" : 'App.openPosEmiConfigModal()'}">
                        ${smpIcon('calendar', 12)} ${isEmiActive ? _txt(`EMI (${window.App.posEmiConfig.installmentsCount})`, `কিস্তি (${window.App.posEmiConfig.installmentsCount}টি)`) : _txt("EMI", "কিস্তি (EMI)")}
                      </button>
                      ` : ""}
                      ${showCourierBtn ? `
                      <button type="button" class="btn btn-xs ${window.App.posDeliveryConfig ? 'btn-primary' : 'btn-outline'}" style="flex:1; font-weight:700; padding:5px 7px;" onclick="App.openPosDeliveryConfigModal()">
                        ${smpIcon('truck', 12)} ${window.App.posDeliveryConfig ? _txt(`Courier (${window.App.posDeliveryConfig.courierName})`, `ডেলিভারি (${window.App.posDeliveryConfig.courierName})`) : _txt("Courier", "কুরিয়ার")}
                      </button>
                      ` : ""}
                      ${showWarrantyBtn ? `
                      <button type="button" class="btn btn-xs btn-outline" style="font-weight:700; padding:5px 7px;" onclick="App.openWarrantyLookupModal()" title="${_txt("Check Serial/IMEI Warranty", "সিরিয়াল/IMEI দিয়ে ওয়ারেন্টি যাচাই")}">
                        ${smpIcon('shield', 12)} ${_txt("Warranty", "ওয়ারেন্টি")}
                      </button>
                      ` : ""}
                      <button type="button" class="btn btn-xs ${(window.App.isDirectThermalPrinterConnected && window.App.isDirectThermalPrinterConnected()) ? 'btn-primary' : 'btn-outline'}" style="font-weight:700; padding:5px 7px;" onclick="App.openThermalPrinterModal()" title="${_txt("Direct USB/Bluetooth Thermal Printer", "সরাসরি USB/ব্লুটুথ থার্মাল প্রিন্টার সংযোগ")}">
                        ${smpIcon('printer', 13)}
                      </button>
                    </div>
                  </div>
                </div>
              `;
            })()}

            <!-- Highlighted Grand Total Banner (Accent-Theme Synced) -->
            <div class="pos-grand-total-box">
              <span style="font-size:14.5px; font-weight:700;">${t("grand_total")}:</span>
              <span id="posGrandTotalVal" class="c-primary" style="font-size:19px; font-weight:700; font-variant-numeric:tabular-nums;">${formatMoney(grandTotal)}</span>
            </div>

            <!-- Payment Method Selection -->
            <div>
              <div class="payment-chip-group">
                <button type="button" class="payment-chip ${window.App.posPayMethod === 'Cash' ? 'active' : ''}" onclick="App.setPosPayMethod('Cash')">${smpIcon('banknote', 14)} ${_txt("Cash", "ক্যাশ")}</button>
                <button type="button" class="payment-chip ${window.App.posPayMethod === 'MFS' ? 'active' : ''}" onclick="App.setPosPayMethod('MFS')">${smpIcon('smartphone', 14)} ${_txt("MFS", "এমএফএস")}</button>
                <button type="button" class="payment-chip ${window.App.posPayMethod === 'Card' ? 'active' : ''}" onclick="App.setPosPayMethod('Card')">${smpIcon('creditCard', 14)} ${_txt("Card", "কার্ড")}</button>
                <button type="button" class="payment-chip ${window.App.posPayMethod === 'Bank' ? 'active' : ''}" onclick="App.setPosPayMethod('Bank')">${smpIcon('landmark', 14)} ${_txt("Bank", "ব্যাংক")}</button>
                <button type="button" class="payment-chip ${window.App.posPayMethod === 'Due' ? 'active' : ''}" onclick="App.setPosPayMethod('Due')">${smpIcon('bookOpen', 14)} ${_txt("Due", "বাকি")}</button>
                <button type="button" class="payment-chip ${window.App.posPayMethod === 'Split' ? 'active' : ''}" onclick="App.setPosPayMethod('Split')">${smpIcon('split', 14)} ${_txt("Split", "বিভক্ত")}</button>
              </div>
              ${['Bank', 'MFS', 'Card', 'Split'].includes(window.App.posPayMethod) ? `
                <div class="form-group" style="margin-top:6px; margin-bottom:0;">
                  <select id="posBankAccIdInput" class="form-control" style="font-weight:600; height:34px; font-size:12px;" onchange="App.posBankAccId = this.value">
                    ${(() => {
                      let filteredAcc = (bankAccounts || []).filter(a => {
                        if (window.App.posPayMethod === 'Bank') return a.type === 'Bank';
                        if (window.App.posPayMethod === 'MFS') return a.type === 'MFS';
                        if (window.App.posPayMethod === 'Card') return a.type === 'Card';
                        return true;
                      });
                      if (filteredAcc.length === 0) filteredAcc = (bankAccounts || []);
                      if (filteredAcc.length === 0) return `<option value="">(কোনো অ্যাকাউন্ট পাওয়া যায়নি)</option>`;
                      if (!filteredAcc.find(a => a.id === window.App.posBankAccId)) {
                        window.App.posBankAccId = filteredAcc[0].id;
                      }
                      return filteredAcc.map(a => `<option value="${a.id}" ${(window.App.posBankAccId === a.id) ? 'selected' : ''}>${escapeHtml(a.bankName)} (${escapeHtml(a.accountNumber || '')}) - ${formatMoney(a.currentBalance || 0)}</option>`).join("");
                    })()}
                  </select>
                </div>
              ` : ''}
              ${window.App.posPayMethod === 'Split' ? `
                <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:8px; padding:8px; margin-top:6px; display:flex; gap:6px;">
                  <div style="flex:1;">
                    <label style="font-size:10.5px; color:var(--text-muted); display:flex; align-items:center; gap:4px; margin-bottom:2px;">${smpIcon('banknote', 11)} ${_txt("Cash", "ক্যাশ")}:</label>
                    <input type="number" min="0" id="posSplitCashInput" step="any" class="form-control" style="height:32px; font-size:12.5px; font-weight:700;" value="${window.App.posSplitCash !== undefined ? window.App.posSplitCash : 0}" oninput="App.setPosSplitCash(this.value, ${grandTotal})" />
                  </div>
                  <div style="flex:1;">
                    <label style="font-size:10.5px; color:var(--text-muted); display:block; margin-bottom:2px;">
                      <select style="font-size:10.5px; font-weight:700; background:transparent; border:none; color:var(--text-main); cursor:pointer; padding:0;" onchange="App.posSplitMethod=this.value;">
                        <option value="MFS" ${(window.App.posSplitMethod || "MFS") === "MFS" ? "selected" : ""}>MFS</option>
                        <option value="Card" ${window.App.posSplitMethod === "Card" ? "selected" : ""}>Card</option>
                        <option value="Bank" ${window.App.posSplitMethod === "Bank" ? "selected" : ""}>Bank</option>
                      </select>
                    </label>
                    <input type="number" min="0" id="posSplitDigitalInput" step="any" class="form-control" style="height:32px; font-size:12.5px; font-weight:700;" value="${window.App.posSplitDigital !== undefined ? window.App.posSplitDigital : 0}" oninput="App.setPosSplitDigital(this.value, ${grandTotal})" />
                  </div>
                </div>
              ` : ''}
            </div>

            <!-- Paid Amount & Fast Cash Presets (Theme-Adaptive) -->
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:3px;">
                <label id="posPaidAmountLabel" class="form-label" style="font-size:12px; margin-bottom:0; font-weight:700;">
                  ${window.App.posEmiConfig ? _txt("Down-Payment (Advance Cash):", "নগদ ডাউনপেমেন্ট (অগ্রিম জমা):") : t("paid_amount")}:
                </label>
                <button type="button" class="btn btn-xs btn-outline" style="font-weight:700; color:var(--primary); height:22px; padding:0 7px;" onclick="App.addCashPreset(0, true, ${grandTotal})">${smpIcon('check', 11)} ${_txt("Full Paid", "সম্পূর্ণ পরিশোধ")}</button>
              </div>
              <div style="position:relative; display:flex; align-items:center; width:100%;">
                <input type="number" min="0" step="any" id="posPaidInput" class="form-control" style="height:40px; font-size:16px; font-weight:700; font-variant-numeric:tabular-nums; padding-right:36px; width:100%;" value="${paidVal}" oninput="App.setPosPaid(this.value)" />
                <button type="button" class="pos-clear-paid-btn" onclick="App.clearPosPaid()" title="${_txt("Clear Paid Amount", "টাকা জিরো করুন")}">${smpIcon('x', 13)}</button>
              </div>

              ${window.App.posPayMethod === 'Cash' ? `
                <div class="cash-preset-group" style="margin-top:6px;">
                  <button type="button" class="cash-preset-btn cash-preset-exact" onclick="App.addCashPreset(0, true, ${grandTotal})">${smpIcon('check', 11)} ${_txt("Exact", "সমপরিমাণ")}</button>
                  <button type="button" class="cash-preset-btn" onclick="App.addBanknotePreset(50, ${grandTotal})">${_txt("৳50", "৳৫০")}</button>
                  <button type="button" class="cash-preset-btn" onclick="App.addBanknotePreset(100, ${grandTotal})">${_txt("৳100", "৳১০০")}</button>
                  <button type="button" class="cash-preset-btn" onclick="App.addBanknotePreset(200, ${grandTotal})">${_txt("৳200", "৳২০০")}</button>
                  <button type="button" class="cash-preset-btn" onclick="App.addBanknotePreset(500, ${grandTotal})">${_txt("৳500", "৳৫০০")}</button>
                  <button type="button" class="cash-preset-btn" onclick="App.addBanknotePreset(1000, ${grandTotal})">${_txt("৳1000", "৳১০০০")}</button>
                </div>
              ` : ""}
            </div>

            <!-- Dynamic Change or Due Alert Box -->
            <div id="posDueChangeContainer">
              ${changeVal > 0 ? `
                <div style="background:var(--success-lt); border:1px solid var(--success); padding:7px 10px; border-radius:9px; display:flex; justify-content:space-between; align-items:center;">
                  <span style="font-weight:700; color:var(--success); font-size:12.5px; display:inline-flex; align-items:center; gap:5px;">${smpIcon('coins', 14)} ${t("change_amount")}:</span>
                  <span style="font-size:16px; font-weight:700; color:var(--success); font-variant-numeric:tabular-nums;">${formatMoney(changeVal)}</span>
                </div>
              ` : dueVal > 0 ? `
                <div style="background:var(--danger-lt); border:1px solid var(--danger); padding:7px 10px; border-radius:9px; display:flex; justify-content:space-between; align-items:center;">
                  <span style="font-weight:700; color:var(--danger); font-size:12.5px; display:inline-flex; align-items:center; gap:5px;">${smpIcon('alertTriangle', 14)} ${t("due_amount")}:</span>
                  <span style="font-size:16px; font-weight:700; color:var(--danger); font-variant-numeric:tabular-nums;">${formatMoney(dueVal)}</span>
                </div>
              ` : `
                <div style="font-size:11.5px; color:var(--success); font-weight:700; display:flex; align-items:center; justify-content:flex-end; gap:4px;">
                  ${smpIcon('checkCircle', 13)} ${_txt("Paid in Full", "সম্পূর্ণ পরিশোধিত")}
                </div>
              `}
            </div>

            <!-- Dual Action Checkout Buttons: Complete Sale & Save + Print -->
            <div style="display:flex; gap:8px; margin-top:4px;">
              <button type="button" class="btn btn-primary" style="flex:1.25; font-size:14px; font-weight:700; height:44px; border-radius:10px; display:inline-flex; align-items:center; justify-content:center; gap:6px; box-shadow:0 4px 12px var(--primary-ring);" ${window.App.cart.length === 0 ? 'disabled' : ''} onclick="App.completeSale(false)">
                ${smpIcon('check', 17)}
                <span>${t("complete_sale")}</span>
              </button>
              <button type="button" class="btn btn-outline" style="flex:1; font-size:13px; font-weight:700; height:44px; border-radius:10px; border-color:var(--primary); color:var(--primary); background:var(--primary-lt); display:inline-flex; align-items:center; justify-content:center; gap:6px;" ${window.App.cart.length === 0 ? 'disabled' : ''} onclick="App.completeSale(true)" title="${_txt('Save Invoice and Print Immediately', 'চালান সেভ করে সরাসরি প্রিন্ট করুন')}">
                ${smpIcon('printer', 15)}
                <span>${_txt("Save & Print", "সেভ ও প্রিন্ট")}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Floating Bottom Cart Bar on Mobile -->
      ${window.App.posMobileTab === 'products' && totalCartQty > 0 ? `
        <div class="pos-floating-cart-bar" onclick="App.setPosMobileTab('cart')">
          <div style="display:flex; align-items:center; gap:10px;">
            <div class="pos-cart-pill-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
              <span class="pos-cart-pill-badge">${totalCartQty}</span>
            </div>
            <div>
              <div style="font-weight:700; font-size:15px; line-height:1.2;">${formatMoney(grandTotal)}</div>
              <div style="font-size:11px; opacity:0.9;">${totalCartQty} ${_txt("items in cart", "টি পণ্য কার্টে আছে")}</div>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:4px; font-weight:700; font-size:13px; background:rgba(255,255,255,0.25); padding:6px 14px; border-radius:8px;">
            <span>${_txt("Billing & Payment", "বিলিং ও পেমেন্ট")}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
          </div>
        </div>
      ` : ""}
    `;

    // Restore scroll positions and active element focus seamlessly
    if (prevProductScroll !== null) {
      const newProductGridEl = document.getElementById("posProductScrollArea");
      if (newProductGridEl) newProductGridEl.scrollTop = prevProductScroll;
    }
    if (prevCartScroll !== null) {
      const newCartEl = document.getElementById("posCartScrollArea");
      if (newCartEl) newCartEl.scrollTop = prevCartScroll;
    }
    if (container && prevContainerScroll > 0) {
      container.scrollTop = prevContainerScroll;
    }
    if (prevWindowScroll > 0) {
      window.scrollTo(0, prevWindowScroll);
    }
    if (activeElId) {
      const restoredInput = document.getElementById(activeElId);
      if (restoredInput && typeof restoredInput.focus === "function") {
        restoredInput.focus({ preventScroll: true });
        if (activeElSelectionStart !== null && activeElSelectionEnd !== null && typeof restoredInput.setSelectionRange === "function") {
          try {
            restoredInput.setSelectionRange(activeElSelectionStart, activeElSelectionEnd);
          } catch (_) {}
        }
      }
    }
  }

  // VIEW 3: PRODUCTS & INVENTORY
  function renderProductsListHtml(filtered, now = Date.now()) {
    const itemsPerPage = getItemsPerPage("products");
    const currentPage = getActivePage("products");
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const activePage = (currentPage > totalPages && totalPages > 0) ? totalPages : currentPage;
    if (activePage !== currentPage) {
      setActivePage("products", activePage);
    }
    const paginatedProducts = filtered.slice((activePage - 1) * itemsPerPage, activePage * itemsPerPage);

    if (filtered.length === 0) {
      return `
        <div class="empty-state">
          <p style="font-size:14px; font-weight:600;">${_txt("No products found", "কোনো পণ্য পাওয়া যায়নি")}</p>
          <div style="display:flex; gap:8px; margin-top:8px;">
            <button class="btn btn-sm btn-outline" onclick="App.resetAllProductFilters()">${_txt("Reset Filters", "ফিল্টার রিসেট")}</button>
            <button class="btn btn-sm btn-primary" onclick="App.openAddProductModal()">+ ${_txt("Add New Product", "নতুন পণ্য যোগ")}</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="responsive-desktop-table table-container">
        <table>
          <thead>
            <tr>
              <th>${_txt("Product & Code", "পণ্য ও কোড")}</th>
              <th>${_txt("Category", "ক্যাটাগরি")}</th>
              <th style="text-align:right;">${_txt("Purchase Price", "ক্রয় মূল্য")}</th>
              <th style="text-align:right;">${_txt("Selling Price", "বিক্রয় মূল্য")}</th>
              <th style="text-align:center;">${_txt("Current Stock", "বর্তমান মজুদ")}</th>
              <th>${_txt("Stock Status", "স্টক স্ট্যাটাস")}</th>
              <th>${_txt("Expiry Date", "মেয়াদ")}</th>
              <th style="text-align:right;">${_txt("Actions", "অ্যাকশন")}</th>
            </tr>
          </thead>
          <tbody>
            ${paginatedProducts.map(p => {
              const stock = parseFloat(p.currentStock) || 0;
              const min = parseFloat(p.minStock) || 5;
              const max = parseFloat(p.maxStock) || 0;
              let stockBadge = "bg-success-lt c-success";
              let stockLabel = t("in_stock");
              if (stock <= 0) {
                stockBadge = "bg-danger-lt c-danger";
                stockLabel = t("out_of_stock");
              } else if (stock <= min) {
                stockBadge = "bg-warning-lt c-warning";
                stockLabel = t("low_stock");
              } else if (max > 0 && stock > max) {
                stockBadge = "bg-info-lt c-info";
                stockLabel = t("overstock");
              }

              let isExp = false;
              if (p.expiryDate) {
                isExp = new Date(p.expiryDate).getTime() < now;
              }

              return `
                <tr style="cursor:pointer;" onclick="App.openProductActionsModal('${p.id}')">
                  <td>
                    <div style="display:flex; align-items:center; gap:10px;">
                      <div style="width:40px; height:40px; border-radius:8px; background:var(--bg-surface-alt); display:flex; align-items:center; justify-content:center; overflow:hidden; font-size:20px; border:1px solid var(--border-color); flex-shrink:0;">
                        ${p.image ? `<img src="${p.image}" style="width:100%; height:100%; object-fit:cover;" />` : "📦"}
                      </div>
                      <div>
                        <div style="font-weight:700; font-size:13.5px;">${escapeHtml(p.name)}</div>
                        <div style="font-size:11px; color:var(--text-muted);">
                          ${p.sku ? "SKU: " + p.sku : ""} ${p.barcode ? " | Barcode: " + p.barcode : ""} ${p.batchNo ? " | Batch: " + p.batchNo : ""}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td><span class="stat-badge bg-primary-lt c-primary">${escapeHtml(p.category || "General")}</span></td>
                  <td style="text-align:right; font-weight:600;">${formatMoney(p.purchasePrice)}</td>
                  <td style="text-align:right; font-weight:700; color:var(--primary); font-size:14px;">${formatMoney(p.sellingPrice)}</td>
                  <td style="text-align:center; font-weight:700;">${stock} ${p.unit || "pcs"}</td>
                  <td><span class="stat-badge ${stockBadge}">${stockLabel}</span></td>
                  <td>
                    ${p.expiryDate ? `
                      <span class="stat-badge ${isExp ? 'bg-danger-lt c-danger' : 'bg-primary-lt c-primary'}">${p.expiryDate}</span>
                    ` : "-"}
                  </td>
                  <td style="text-align:right;">
                    <div style="display:flex; justify-content:flex-end; gap:6px;">
                      <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.openAddProductModal('${p.id}');">✏️ ${t("edit")}</button>
                      <button class="btn btn-xs btn-primary" onclick="event.stopPropagation(); App.openProductActionsModal('${p.id}');">${_txt("Menu", "মেনু")}</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>

      <!-- Enhanced Mobile Touch Product List -->
      <div class="responsive-mobile-list" style="gap:10px; padding-bottom:75px;">
        ${paginatedProducts.map(p => {
          const stock = parseFloat(p.currentStock) || 0;
          const min = parseFloat(p.minStock) || 5;
          const max = parseFloat(p.maxStock) || 0;
          const sellPrice = parseFloat(p.sellingPrice) || 0;
          const costPrice = parseFloat(p.purchasePrice) || 0;
          const profit = sellPrice - costPrice;
          const profitMargin = costPrice > 0 ? Math.round((profit / costPrice) * 100) : 0;

          let stockBadge = "bg-success-lt c-success";
          let stockLabel = t("in_stock");
          let stockDot = "🟢";
          if (stock <= 0) {
            stockBadge = "bg-danger-lt c-danger";
            stockLabel = t("out_of_stock");
            stockDot = "🔴";
          } else if (stock <= min) {
            stockBadge = "bg-warning-lt c-warning";
            stockLabel = t("low_stock");
            stockDot = "⚠️";
          } else if (max > 0 && stock > max) {
            stockBadge = "bg-info-lt c-info";
            stockLabel = t("overstock");
            stockDot = "📦";
          }

          let isExp = false;
          if (p.expiryDate) {
            isExp = new Date(p.expiryDate).getTime() < now;
          }

          return `
            <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);" onclick="App.openProductActionsModal('${p.id}')">
              <!-- Top Row: Icon + Title + Category + Top Action -->
              <div class="amc-header" style="align-items:flex-start; margin-bottom:8px;">
                <div class="amc-header-left" style="gap:10px;">
                  <div class="amc-icon" style="width:46px; height:46px; border-radius:10px; font-size:22px; background:var(--bg-surface-alt); border:1px solid var(--border-color); flex-shrink:0;">
                    ${p.image ? `<img src="${p.image}" style="width:100%; height:100%; object-fit:cover; border-radius:8px;" />` : "📦"}
                  </div>
                  <div class="amc-title-box" style="min-width:0;">
                    <div class="amc-title" style="font-size:14.5px; font-weight:700; color:var(--text-main); margin-bottom:2px;">${escapeHtml(p.name)}</div>
                    <div class="amc-subtitle" style="font-size:11px; color:var(--text-muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                      <span class="stat-badge bg-primary-lt c-primary" style="padding:1px 6px; font-size:10px; font-weight:700;">${escapeHtml(p.category || "General")}</span>
                      ${p.sku ? `<span>SKU: <strong>${escapeHtml(p.sku)}</strong></span>` : ""}
                      ${p.barcode ? `<span>• Barcode: ${escapeHtml(p.barcode)}</span>` : ""}
                    </div>
                  </div>
                </div>
                <button class="amc-action-btn" title="Product Options" style="border-radius:8px; width:34px; height:34px;" onclick="event.stopPropagation(); App.openProductActionsModal('${p.id}');">•••</button>
              </div>

              <!-- Middle Row: Prices & Live Stock -->
              <div style="background:var(--bg-surface-alt); border-radius:8px; padding:8px 10px; margin-bottom:4px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                <div>
                  <div style="font-size:10.5px; color:var(--text-muted); font-weight:600;">${_txt("Selling Price", "বিক্রয় মূল্য")}</div>
                  <div style="font-size:16px; font-weight:700; color:var(--primary); font-family:monospace;">${formatMoney(sellPrice)}</div>
                  <div style="font-size:10px; color:var(--text-muted); margin-top:1px;">
                    ${_txt("Cost", "ক্রয়")}: ${formatMoney(costPrice)} ${profitMargin > 0 ? `<span style="color:var(--success); font-weight:700;">(+${profitMargin}%)</span>` : ''}
                  </div>
                </div>
                <div style="text-align:right;">
                  <div style="font-size:10.5px; color:var(--text-muted); font-weight:600;">${_txt("Current Stock", "বর্তমান মজুদ")}</div>
                  <div style="font-size:15px; font-weight:700; color:var(--text-main);">
                    ${stock} <span style="font-size:11.5px; font-weight:600; color:var(--text-muted);">${p.unit || "pcs"}</span>
                  </div>
                  <div style="margin-top:2px;">
                    <span class="stat-badge ${stockBadge}" style="font-size:10px; padding:1px 6px;">
                      ${stockDot} ${stockLabel}
                    </span>
                  </div>
                </div>
              </div>

              ${p.expiryDate ? `
                <div style="font-size:11px; margin-top:4px; color:${isExp ? 'var(--danger)' : 'var(--text-muted)'}; font-weight:600; display:flex; align-items:center; gap:4px;">
                  <span>⏳ ${_txt("Expiry Date:", "মেয়াদ:")}</span>
                  <span class="stat-badge ${isExp ? 'bg-danger-lt c-danger' : 'bg-primary-lt c-primary'}" style="font-size:10px;">${p.expiryDate} ${isExp ? '(মেয়াদ শেষ)' : ''}</span>
                </div>
              ` : ''}

              <!-- Bottom Row: 3 Touch-Friendly Quick Action Buttons -->
              <div class="product-mobile-card-actions">
                <button type="button" class="product-quick-btn" style="background:var(--primary-lt); color:var(--primary); border-color:rgba(15, 118, 110, 0.2);" onclick="event.stopPropagation(); App.addToCart('${p.id}'); App.navigate('sales');">
                  🛒 ${_txt("Sell (POS)", "বিক্রয়")}
                </button>
                <button type="button" class="product-quick-btn" onclick="event.stopPropagation(); App.openStockAdjustmentModal('${p.id}');">
                  ⚖️ ${_txt("Stock Adjust", "মজুদ সমন্বয়")}
                </button>
                <button type="button" class="product-quick-btn" onclick="event.stopPropagation(); App.openAddProductModal('${p.id}');">
                  ✏️ ${_txt("Edit", "এডিট")}
                </button>
              </div>
            </div>
          `;
        }).join("")}
      </div>

      <!-- Pagination Container at Bottom -->
      <div style="display:flex; justify-content:center; margin-top:12px; margin-bottom:8px;">
        <span id="productsPaginationContainer">${renderPagination("products", filtered.length)}</span>
      </div>
    `;
  }

  async function renderProducts(container) {
    const isMod = (k) => (typeof window.App?.isModuleEnabled === "function" ? window.App.isModuleEnabled(k) : true);
    const products = await dbGetAll("products");
    const categories = await dbGetAll("categories");
    const productCategories = categories.filter(c => c.type === "product" || !c.type);
    window.App.cachedProducts = products;
    window.App.cachedCategories = productCategories;
    const now = Date.now();

    let filtered = [...products];

    // Status filter
    if (window.App.productStockFilter === "low") {
      filtered = filtered.filter(p => {
        const s = parseFloat(p.currentStock) || 0;
        const min = parseFloat(p.minStock) || 5;
        return s > 0 && s <= min;
      });
    } else if (window.App.productStockFilter === "out") {
      filtered = filtered.filter(p => (parseFloat(p.currentStock) || 0) <= 0);
    } else if (window.App.productStockFilter === "overstock") {
      filtered = filtered.filter(p => {
        const s = parseFloat(p.currentStock) || 0;
        const max = parseFloat(p.maxStock) || 0;
        return max > 0 && s > max;
      });
    } else if (window.App.productStockFilter === "expired") {
      filtered = filtered.filter(p => p.expiryDate && new Date(p.expiryDate).getTime() < now);
    }

    // Category filter
    if (window.App.productCategoryFilter && window.App.productCategoryFilter !== "all") {
      filtered = filtered.filter(p => p.category === window.App.productCategoryFilter);
    }

    // Search query
    if (window.App.productSearchQuery) {
      const q = window.App.productSearchQuery.toLowerCase().trim();
      filtered = filtered.filter(p =>
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.barcode && p.barcode.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q))
      );
    }

    const lowCount = products.filter(p => {
      const s = parseFloat(p.currentStock) || 0;
      const min = parseFloat(p.minStock) || 5;
      return s > 0 && s <= min;
    }).length;
    const outCount = products.filter(p => (parseFloat(p.currentStock) || 0) <= 0).length;
    const overCount = products.filter(p => {
      const s = parseFloat(p.currentStock) || 0;
      const max = parseFloat(p.maxStock) || 0;
      return max > 0 && s > max;
    }).length;
    const expCount = products.filter(p => p.expiryDate && new Date(p.expiryDate).getTime() < now).length;

    // Total Stock Valuation
    const totalInventoryCost = products.reduce((sum, p) => {
      const s = parseFloat(p.currentStock) || 0;
      const cost = parseFloat(p.purchasePrice) || 0;
      return sum + (s * cost);
    }, 0);

    const catCounts = {};
    products.forEach(p => {
      const cat = p.category || "General";
      catCounts[cat] = (catCounts[cat] || 0) + 1;
    });

    window.App.safeSetHtml(container, `
      <div class="card" style="margin-bottom:14px;">
        <div class="card-header" style="align-items: center;">
          <h2 class="card-title" style="margin: 0; display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m7.5 4.27 9 5.15M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>
            <span>${t("nav_products")}</span>
            <span class="stat-badge bg-primary-lt c-primary" id="productsCountBadge" style="font-size: 12px; font-weight: 700;">(${filtered.length})</span>
          </h2>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" onclick="App.openAddProductModal()" style="height:36px; display:inline-flex; align-items:center; gap:6px; font-weight:700;">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>${t("add_product")}</span>
            </button>
            <div class="desktop-more-dropdown-wrap">
              <button type="button" class="desktop-more-dropdown-btn" onclick="App.toggleDesktopActionDropdown(this, event)">
                <span>⚙️</span>
                <span>${_txt("More Options", "আরও অপশন")}</span>
                <span style="font-size:10px; opacity:0.8;">▾</span>
              </button>
              <div class="desktop-more-dropdown-menu" onclick="event.stopPropagation()">
                ${isMod("stock_history") ? `
                <button type="button" class="btn" onclick="App.closeAllDesktopDropdowns(); App.navigate('stock_history')">
                  <span>📜</span> <span>${t("stock_history")}</span>
                </button>
                ` : ""}
                ${isMod("inventory_valuation") ? `
                <button type="button" class="btn" onclick="App.closeAllDesktopDropdowns(); App.navigate('inventory_valuation')">
                  <span>📊</span> <span>${t("inv_valuation")}</span>
                </button>
                ` : ""}
                ${isMod("barcode") ? `
                <button type="button" class="btn" onclick="App.closeAllDesktopDropdowns(); App.navigate('barcode')">
                  <span>🏷️</span> <span>${_txt("Barcode Label Print", "বারকোড ও লেবেল প্রিন্ট")}</span>
                </button>
                ` : ""}
                <button type="button" class="btn" onclick="App.closeAllDesktopDropdowns(); App.openNewPurchaseModal()">
                  <span>📥</span> <span>${t("new_purchase")}</span>
                </button>
                ${isMod("expiry") ? `
                <button type="button" class="btn" onclick="App.closeAllDesktopDropdowns(); App.navigate('expiry')">
                  <span>⏳</span> <span>${_txt("Expiry Alerts", "মেয়াদ উত্তীর্ণ অ্যালার্ট")}</span>
                </button>
                ` : ""}
                ${isMod("damage_register") ? `
                <button type="button" class="btn" onclick="App.closeAllDesktopDropdowns(); App.navigate('damage_register')">
                  <span>⚠️</span> <span>${_txt("Damage & Write-Off", "ড্যামেজ ও নষ্ট পণ্য")}</span>
                </button>
                ` : ""}
              </div>
            </div>
          </div>
        </div>

        <!-- 4-Card Responsive KPI Stock Overview -->
        <div class="product-kpi-grid">
          <div class="product-kpi-card" onclick="App.setProductStockFilter('all')">
            <div class="product-kpi-label">📦 ${_txt("Total Products", "মোট পণ্য")}</div>
            <div class="product-kpi-val">${products.length} ${_txt("items", "টি")}</div>
          </div>
          <div class="product-kpi-card" ${isMod("inventory_valuation") ? `onclick="App.navigate('inventory_valuation')"` : 'style="cursor:default;"'}>
            <div class="product-kpi-label">💰 ${_txt("Stock Valuation", "স্টক মূল্য (ক্রয়)")}</div>
            <div class="product-kpi-val" style="color:var(--primary); font-size:14.5px;">${formatMoney(totalInventoryCost)}</div>
          </div>
          <div class="product-kpi-card" style="${lowCount > 0 ? 'border-color:var(--warning); background:var(--warning-lt);' : ''}" onclick="App.setProductStockFilter('low')">
            <div class="product-kpi-label" style="${lowCount > 0 ? 'color:var(--warning); font-weight:700;' : ''}">⚠️ ${_txt("Low Stock", "কম স্টক")}</div>
            <div class="product-kpi-val" style="${lowCount > 0 ? 'color:var(--warning);' : ''}">${lowCount} ${_txt("items", "টি")}</div>
          </div>
          <div class="product-kpi-card" style="${outCount > 0 ? 'border-color:var(--danger); background:var(--danger-lt);' : ''}" onclick="App.setProductStockFilter('out')">
            <div class="product-kpi-label" style="${outCount > 0 ? 'color:var(--danger); font-weight:700;' : ''}">🚫 ${_txt("Out of Stock", "স্টক শেষ")}</div>
            <div class="product-kpi-val" style="${outCount > 0 ? 'color:var(--danger);' : ''}">${outCount} ${_txt("items", "টি")}</div>
          </div>
        </div>

        <!-- Unified Search, Scanner & Stock Status Filter Row on Desktop -->
        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; margin-bottom:10px;">
          <div style="display:flex; gap:8px; flex:1 1 320px; min-width:260px;">
            <div style="position:relative; flex:1;">
              <input
                type="text"
                id="productSearchInput"
                class="form-control"
                style="padding-left:36px; padding-right:36px; font-weight:600; height:38px;"
                placeholder="${_txt("Search product name, SKU, category or barcode...", "পণ্যের নাম, SKU, ক্যাটাগরি বা বারকোড খুঁজুন...")}"
                value="${escapeAttr(window.App.productSearchQuery || '')}"
                oninput="App.handleProductSearch(this.value)"
                autocomplete="off"
              />
              <span style="position:absolute; left:12px; top:9px; opacity:0.6;">🔍</span>
              <button type="button" id="productSearchClearBtn" class="icon-btn" style="position:absolute; right:4px; top:3px; width:30px; height:30px; border:none; display:${window.App.productSearchQuery ? 'flex' : 'none'};" onclick="App.clearProductSearch()">✕</button>
            </div>
            <button type="button" class="btn btn-primary" style="padding:0 12px; height:38px; display:inline-flex; align-items:center; gap:6px; flex-shrink:0;" title="${_txt("Barcode Scanner", "ক্যামেরা স্ক্যানার")}" onclick="App.openCameraScannerModal()">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
              <span class="header-desktop-only">${_txt("Scanner", "স্ক্যানার")}</span>
            </button>
          </div>

          <!-- Stock Status Filter Chips -->
          <div class="stock-pills-grid" style="margin-bottom:0; flex:0 1 auto;">
            <button type="button" class="pill ${!window.App.productStockFilter || window.App.productStockFilter === 'all' ? 'active' : ''}" onclick="App.setProductStockFilter('all')">${_txt("All Stock", "সব মজুদ")} (${products.length})</button>
            <button type="button" class="pill ${window.App.productStockFilter === 'low' ? 'active' : ''}" onclick="App.setProductStockFilter('low')">⚠️ ${_txt("Low Stock", "কম স্টক")} (${lowCount})</button>
            <button type="button" class="pill ${window.App.productStockFilter === 'out' ? 'active' : ''}" onclick="App.setProductStockFilter('out')">❌ ${_txt("Out of Stock", "স্টক শেষ")} (${outCount})</button>
            ${overCount > 0 ? `<button type="button" class="pill ${window.App.productStockFilter === 'overstock' ? 'active' : ''}" onclick="App.setProductStockFilter('overstock')">📦 ${_txt("Overstock", "ওভারস্টক")} (${overCount})</button>` : ""}
            ${expCount > 0 ? `<button type="button" class="pill ${window.App.productStockFilter === 'expired' ? 'active' : ''}" onclick="App.setProductStockFilter('expired')">⛔ ${_txt("Expired", "মেয়াদোত্তীর্ণ")} (${expCount})</button>` : ""}
          </div>
        </div>

        <!-- Category Filter Pills Bar -->
        <div class="filter-bar-wrapper" style="margin-bottom: 10px;">
          <button type="button" class="filter-scroll-btn" title="Scroll left" onclick="App.scrollProductCategories(-160)" aria-label="Previous categories">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <div class="filter-bar" id="productCategoryFilterBar">
            <button
              type="button"
              class="pill ${!window.App.productCategoryFilter || window.App.productCategoryFilter === 'all' ? 'active' : ''}"
              onclick="App.setProductCategoryFilter('all')"
            >
              ${_txt("All Categories", "সকল ক্যাটাগরি")} (${products.length})
            </button>
            ${productCategories.map(c => {
              const count = catCounts[c.name] || 0;
              return `
                <button
                  type="button"
                  class="pill ${window.App.productCategoryFilter === c.name ? 'active' : ''}"
                  data-cat="${escapeAttr(c.name)}"
                  onclick="App.setProductCategoryFilter(this.getAttribute('data-cat'))"
                >
                  ${escapeHtml(c.name)} ${count > 0 ? `(${count})` : ""}
                </button>
              `;
            }).join("")}
          </div>
          <button type="button" class="filter-scroll-btn" title="Scroll right" onclick="App.scrollProductCategories(160)" aria-label="Next categories">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        </div>

        <!-- Product Table / Mobile Cards -->
        <div id="productsListArea">
          ${renderProductsListHtml(filtered, now)}
        </div>
      </div>

      <!-- Floating Action Button on Mobile to Add Product Instantly -->
      <button type="button" class="product-fab-btn" onclick="App.openAddProductModal()" title="${_txt("Add New Product", "নতুন পণ্য যোগ")}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        <span>${_txt("New Product", "নতুন পণ্য")}</span>
      </button>
    `);
  }

  // VIEW 4: STOCK MOVEMENT HISTORY
  async function renderStockHistory(container) {
    const movements = await dbGetAll("stockMovements");
    movements.sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));

    let filtered = [...movements];
    if (window.App.stockHistoryTypeFilter && window.App.stockHistoryTypeFilter !== "all") {
      filtered = filtered.filter(m => m.type === window.App.stockHistoryTypeFilter);
    }
    if (window.App.stockHistorySearch) {
      const q = window.App.stockHistorySearch.toLowerCase().trim();
      filtered = filtered.filter(m =>
        (m.productName && m.productName.toLowerCase().includes(q)) ||
        (m.reason && m.reason.toLowerCase().includes(q)) ||
        (m.referenceId && m.referenceId.toLowerCase().includes(q))
      );
    }

    const totalFilteredCount = filtered.length;
    const itemsPerPage = getItemsPerPage("stock_history");
    const currentPage = getActivePage("stock_history");
    const totalPages = Math.ceil(totalFilteredCount / itemsPerPage);
    const activePage = (currentPage > totalPages && totalPages > 0) ? totalPages : currentPage;
    if (activePage !== currentPage) {
      setActivePage("stock_history", activePage);
    }
    const paginatedMovements = filtered.slice((activePage - 1) * itemsPerPage, activePage * itemsPerPage);

    window.App._paginationCallbacks["stock_history"] = () => {
      renderStockHistory(document.getElementById("viewContainer"));
    };

    window.App.safeSetHtml(container, `
      <div class="card">
        <div class="card-header">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.goBack('products')" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; height:36px; padding:0 12px; border-radius:8px;" title="${_txt('Back to previous page', 'পূর্ববর্তী পেজে ফিরে যান')}">
              <span>⬅️</span> <span>${_txt("Back", "পেছনে")}</span>
            </button>
            <h2 class="card-title" style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin:0;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
              <span>${t("stock_history")}</span>
              <span class="stat-badge bg-primary-lt c-primary" id="stockHistoryCountBadge" style="font-size: 12px; font-weight: 700;">(${filtered.length})</span>
            </h2>
          </div>
          <div style="display:flex; gap:6px;">
            <button class="btn btn-outline" onclick="App.navigate('products')">${_txt("Product List", "পণ্য তালিকা")}</button>
          </div>
        </div>

        <div style="display:flex; gap:8px; margin-bottom:12px; flex-wrap:wrap;">
          <input
            type="text"
            id="stockHistorySearchInput"
            class="form-control"
            style="flex:1; min-width:200px;"
            placeholder="${_txt("Search product or reason...", "পণ্য বা কারণ খুঁজুন...")}"
            value="${escapeAttr(window.App.stockHistorySearch || '')}"
            oninput="App.handleStockHistorySearch(this.value)"
          />
          <select class="form-control" style="width:180px;" onchange="App.setStockHistoryTypeFilter(this.value)">
            <option value="all">${_txt("All Types", "সকল ধরন")}</option>
            <option value="Sale" ${window.App.stockHistoryTypeFilter === 'Sale' ? 'selected' : ''}>${_txt("Sale", "বিক্রি")}</option>
            <option value="Purchase" ${window.App.stockHistoryTypeFilter === 'Purchase' ? 'selected' : ''}>${_txt("Purchase", "ক্রয়")}</option>
            <option value="Manual Adjustment" ${window.App.stockHistoryTypeFilter === 'Manual Adjustment' ? 'selected' : ''}>${_txt("Manual Adjustment", "ম্যানুয়াল সমন্বয়")}</option>
            <option value="Sales Return" ${window.App.stockHistoryTypeFilter === 'Sales Return' ? 'selected' : ''}>${_txt("Sales Return", "বিক্রি ফেরত")}</option>
            <option value="Opening Stock" ${window.App.stockHistoryTypeFilter === 'Opening Stock' ? 'selected' : ''}>${_txt("Opening Stock", "প্রারম্ভিক স্টক")}</option>
          </select>
        </div>

        <div id="stockHistoryListArea">
        ${filtered.length === 0 ? `
          <div class="empty-state"><p>${_txt("No stock history found.", "কোনো স্টক হিস্ট্রি পাওয়া যায়নি।")}</p></div>
        ` : `
          <div class="responsive-desktop-table table-container">
            <table>
              <thead>
                <tr>
                  <th>${_txt("Date & Time", "তারিখ ও সময়")}</th>
                  <th>${_txt("Product", "পণ্য")}</th>
                  <th>${_txt("Type", "ধরন")}</th>
                  <th>${_txt("Quantity Change", "পরিমাণ পরিবর্তন")}</th>
                  <th>${_txt("Previous Stock", "পূর্বের স্টক")}</th>
                  <th>${_txt("New Stock", "নতুন স্টক")}</th>
                  <th>${_txt("Reason / Reference", "কারণ / রেফারেন্স")}</th>
                </tr>
              </thead>
              <tbody>
                ${paginatedMovements.map(m => {
                  const typeLabel = m.type === "Sale" ? _txt("Sale", "বিক্রি") : m.type === "Purchase" ? _txt("Purchase", "ক্রয়") : m.type === "Manual Adjustment" ? _txt("Manual Adjustment", "ম্যানুয়াল সমন্বয়") : m.type === "Sales Return" ? _txt("Sales Return", "বিক্রি ফেরত") : m.type === "Opening Stock" ? _txt("Opening Stock", "প্রারম্ভিক স্টক") : m.type;
                  return `
                    <tr>
                      <td style="font-size:11px; color:var(--text-muted); white-space:nowrap;">
                        ${formatDate(m.createdAt || m.date)} ${formatTime(m.createdAt || m.date)}
                      </td>
                      <td style="font-weight:700;">${m.productName || m.productId}</td>
                      <td><span class="stat-badge ${m.changeQty >= 0 ? 'bg-success-lt c-success' : 'bg-danger-lt c-danger'}">${typeLabel}</span></td>
                      <td style="font-weight:700; color:${m.changeQty >= 0 ? 'var(--success)' : 'var(--danger)'};">
                        ${m.changeQty >= 0 ? '+' : ''}${m.changeQty}
                      </td>
                      <td>${m.previousStock !== undefined ? m.previousStock : '-'}</td>
                      <td style="font-weight:700;">${m.newStock !== undefined ? m.newStock : '-'}</td>
                      <td style="font-size:12px; color:var(--text-muted);">
                        ${m.reason || ""} ${m.referenceId ? `(#${m.referenceId})` : ""}
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>

          <div class="responsive-mobile-list">
            ${paginatedMovements.map(m => {
              const typeLabel = m.type === "Sale" ? _txt("Sale", "বিক্রি") : m.type === "Purchase" ? _txt("Purchase", "ক্রয়") : m.type === "Manual Adjustment" ? _txt("Manual Adjustment", "ম্যানুয়াল সমন্বয়") : m.type === "Sales Return" ? _txt("Sales Return", "বিক্রি ফেরত") : m.type === "Opening Stock" ? _txt("Opening Stock", "প্রারম্ভিক স্টক") : m.type;
              return `
                <div class="app-mobile-card">
                  <div class="amc-header">
                    <div class="amc-header-left">
                      <span class="stat-badge ${m.changeQty >= 0 ? 'bg-success-lt c-success' : 'bg-danger-lt c-danger'}" style="font-weight:700; font-size:13px;">
                        ${m.changeQty >= 0 ? '+' : ''}${m.changeQty}
                      </span>
                      <div class="amc-title-box">
                        <div class="amc-title">${m.productName || m.productId}</div>
                        <div class="amc-subtitle">
                          <span>${typeLabel}</span>
                          <span>•</span>
                          <span>${formatDate(m.createdAt || m.date)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="amc-body">
                    <div class="amc-amount-box">
                      <div style="font-size:12px;">${_txt("Previous", "পূর্বের")}: <strong>${m.previousStock}</strong> ➔ ${_txt("Current", "বর্তমান")}: <strong style="color:var(--primary);">${m.newStock}</strong></div>
                    </div>
                    <div style="font-size:11px; color:var(--text-muted);">
                      ${m.reason || ""} ${m.referenceId ? `(${m.referenceId})` : ""}
                    </div>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        `}
        ${filtered.length > 0 ? `
          <div style="display:flex; justify-content:center; margin-top:14px; margin-bottom:8px;">
            <span id="stockHistoryPaginationContainer">${renderPagination("stock_history", filtered.length)}</span>
          </div>
        ` : ''}
        </div>
      </div>
    `);
  }


  // VIEW 5: PURCHASES (ক্রয় / চালান)
  async function renderPurchases(container) {
    const isMod = (k) => (typeof window.App?.isModuleEnabled === "function" ? window.App.isModuleEnabled(k) : true);
    const purchases = await dbGetAll("purchases");
    purchases.sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));

    const todayStr = new Date().toISOString().split("T")[0];
    const thisMonthPrefix = todayStr.substring(0, 7);

    const todayPurchases = purchases.filter(p => (p.date || p.createdAt || "").startsWith(todayStr));
    const todayTotal = todayPurchases.reduce((sum, p) => sum + (parseFloat(p.total) || 0), 0);

    const monthPurchases = purchases.filter(p => (p.date || p.createdAt || "").startsWith(thisMonthPrefix));
    const monthTotal = monthPurchases.reduce((sum, p) => sum + (parseFloat(p.total) || 0), 0);

    const totalPurchasesAll = purchases.reduce((sum, p) => sum + (parseFloat(p.total) || 0), 0);
    const totalPayableDue = purchases.reduce((sum, p) => sum + (parseFloat(p.due) || 0), 0);

    // Filter Logic
    let filtered = [...purchases];
    if (window.App.purchaseSearchQuery) {
      const q = window.App.purchaseSearchQuery.toLowerCase().trim();
      filtered = filtered.filter(p =>
        (p.referenceNo && p.referenceNo.toLowerCase().includes(q)) ||
        (p.supplierName && p.supplierName.toLowerCase().includes(q)) ||
        (p.paymentMethod && p.paymentMethod.toLowerCase().includes(q))
      );
    }

    const totalFilteredCount = filtered.length;
    const itemsPerPage = getItemsPerPage("purchases");
    const currentPage = getActivePage("purchases");
    const totalPages = Math.ceil(totalFilteredCount / itemsPerPage);
    const activePage = (currentPage > totalPages && totalPages > 0) ? totalPages : currentPage;
    if (activePage !== currentPage) {
      setActivePage("purchases", activePage);
    }
    const paginatedPurchases = filtered.slice((activePage - 1) * itemsPerPage, activePage * itemsPerPage);

    container.innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <div class="card-header" style="align-items:center; flex-wrap:wrap; gap:10px;">
          <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            <span>${t("purchases")}</span>
            <span class="stat-badge bg-primary-lt c-primary" style="font-size: 12px; font-weight: 700;">(${purchases.length})</span>
          </h2>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${(isMod("smart_reorder") || isMod("purchase_orders")) ? `<button class="btn btn-outline btn-sm" style="border-color:var(--primary); color:var(--primary); font-weight:700;" onclick="App.openSmartReorderModal()">📋 ${_txt("Auto Short-List (PO)", "অটো শর্ট-লিস্ট / বাজারের ফর্দ")}</button>` : ""}
            ${isMod("purchase_returns") ? `<button class="btn btn-outline btn-sm" onclick="App.navigate('purchase_returns')">↩️ ${_txt("Purchase Returns", "ক্রয় ফেরত")}</button>` : ""}
            <button class="btn btn-primary btn-sm" onclick="App.openNewPurchaseModal()">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>${t("new_purchase")}</span>
            </button>
          </div>
        </div>

        <!-- 4-KPI Overview Cards in 2x2 Grid -->
        <div class="product-kpi-grid" style="margin-bottom:14px;">
          <div class="product-kpi-card" style="border-left: 4px solid var(--primary);">
            <div class="product-kpi-label">🛒 ${_txt("Today's Purchases", "আজকের মোট ক্রয়")}</div>
            <div class="product-kpi-val" style="color:var(--primary); font-family:monospace; font-size:15px;">${formatMoney(todayTotal)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${todayPurchases.length} ${_txt("invoices today", "টি চালান আজ")}</div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid var(--primary);">
            <div class="product-kpi-label">📅 ${_txt("This Month's Purchases", "চলতি মাসের ক্রয়")}</div>
            <div class="product-kpi-val" style="color:var(--primary); font-family:monospace; font-size:15px;">${formatMoney(monthTotal)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${monthPurchases.length} ${_txt("invoices this month", "টি চালান এই মাসে")}</div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid #475569;">
            <div class="product-kpi-label">📦 ${_txt("All Time Purchases", "সর্বমোট ক্রয়মূল্য")}</div>
            <div class="product-kpi-val" style="color:#475569; font-family:monospace; font-size:15px;">${formatMoney(totalPurchasesAll)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${purchases.length} ${_txt("total invoices", "টি চালান")}</div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid var(--danger);">
            <div class="product-kpi-label">👥 ${_txt("Total Payable Due", "মোট মহাজন দেনা")}</div>
            <div class="product-kpi-val" style="color:var(--danger); font-family:monospace; font-size:15px;">${formatMoney(totalPayableDue)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${_txt("Supplier balance payable", "মহাজনদের বকেয়া")}</div>
          </div>
        </div>

        <!-- Search Bar -->
        <div style="display:flex; gap:8px; margin-bottom:12px; flex-wrap:wrap;">
          <div style="position:relative; flex:1; min-width:200px;">
            <input
              type="text"
              id="purchaseSearchInput"
              class="form-control"
              style="padding-left:36px; padding-right:36px; font-weight:600; font-size:13px;"
              placeholder="${_txt("Search purchase ref #, supplier name, payment method...", "চালান নং, মহাজনের নাম বা মাধ্যম খুঁজুন...")}"
              value="${escapeAttr(window.App.purchaseSearchQuery || '')}"
              oninput="window.App.purchaseSearchQuery = this.value; App.setActivePage('purchases', 1); if(window.App.currentView==='purchases') renderPurchases(document.getElementById('viewContainer'));"
              autocomplete="off"
            />
            <span style="position:absolute; left:12px; top:11px; opacity:0.6;">🔍</span>
            ${window.App.purchaseSearchQuery ? `
              <button type="button" class="icon-btn" style="position:absolute; right:4px; top:4px; width:32px; height:32px; border:none;" onclick="window.App.purchaseSearchQuery=''; App.setActivePage('purchases', 1); renderPurchases(document.getElementById('viewContainer'));">✕</button>
            ` : ''}
          </div>
        </div>

        ${filtered.length === 0 ? `
          <div class="empty-state">
            <p style="font-size:14px; font-weight:600;">${_txt("No purchase records found", "কোনো ক্রয়ের চালান রেকর্ড নেই")}</p>
            <button class="btn btn-sm btn-primary" style="margin-top:6px;" onclick="App.openNewPurchaseModal()">${_txt("Add New Purchase", "নতুন ক্রয় যুক্ত করুন")}</button>
          </div>
        ` : `
          <div class="responsive-desktop-table table-container">
            <table>
              <thead>
                <tr>
                  <th>${_txt("Invoice / Ref", "চালান নং")}</th>
                  <th>${_txt("Supplier", "সাপ্লায়ার")}</th>
                  <th>${_txt("Date & Time", "তারিখ ও সময়")}</th>
                  <th style="text-align:right;">${_txt("Total Amount", "মোট টাকা")}</th>
                  <th style="text-align:right;">${_txt("Paid", "পরিশোধ")}</th>
                  <th style="text-align:right;">${_txt("Due", "বাকি")}</th>
                  <th>${_txt("Payment", "পেমেন্ট")}</th>
                  <th style="text-align:right;">${_txt("Actions", "অ্যাকশন")}</th>
                </tr>
              </thead>
              <tbody>
                ${paginatedPurchases.map(p => `
                  <tr style="cursor:pointer;" onclick="App.viewPurchaseDetails('${p.id}')">
                    <td style="font-weight:700; color:var(--primary);">${p.referenceNo || p.id}</td>
                    <td style="font-weight:700;">${escapeHtml(p.supplierName)}</td>
                    <td style="font-size:12px; color:var(--text-muted);">${formatDate(p.createdAt)} ${formatTime(p.createdAt)}</td>
                    <td style="text-align:right; font-weight:700; font-family:monospace; font-size:14px;">${formatMoney(p.total)}</td>
                    <td style="text-align:right; color:var(--success); font-weight:700; font-family:monospace;">${formatMoney(p.paid)}</td>
                    <td style="text-align:right; color:${(parseFloat(p.due)||0)>0 ? 'var(--danger)' : 'var(--text-muted)'}; font-weight:700; font-family:monospace;">${formatMoney(p.due || 0)}</td>
                    <td><span class="stat-badge bg-primary-lt c-primary">${p.paymentMethod || 'Cash'}</span></td>
                    <td style="text-align:right; white-space:nowrap; display:flex; justify-content:flex-end; gap:6px;">
                      <button class="btn btn-xs btn-primary" title="${_txt("Print", "প্রিন্ট")}" onclick="event.stopPropagation(); App.openPurchasePrintPreview('${p.id}');">🖨️</button>
                      <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.viewPurchaseDetails('${p.id}');">📄 ${_txt("Details", "বিবরণ")}</button>
                      <button class="btn btn-xs btn-outline" title="${_txt("Edit", "এডিট করুন")}" onclick="event.stopPropagation(); App.openEditPurchaseModal('${p.id}')">✏️</button>
                      <button class="btn btn-xs btn-outline c-danger" title="${_txt("Delete", "মুছুন")}" onclick="event.stopPropagation(); App.deletePurchase('${p.id}')">🗑️</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>

          <!-- Enhanced Touch-Friendly Mobile Cards View -->
          <div class="responsive-mobile-list" style="gap:10px;">
            ${paginatedPurchases.map(p => {
              const dueAmt = parseFloat(p.due) || 0;
              return `
                <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);" onclick="App.viewPurchaseDetails('${p.id}')">
                  <div class="amc-header" style="align-items:flex-start; margin-bottom:8px;">
                    <div class="amc-header-left" style="gap:10px;">
                      <div class="amc-icon" style="width:44px; height:44px; border-radius:10px; background:var(--primary-lt); color:var(--primary); font-size:20px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                        🚚
                      </div>
                      <div class="amc-title-box" style="min-width:0;">
                        <div class="amc-title" style="font-size:14.5px; font-weight:700; color:var(--text-main); margin-bottom:2px;">${escapeHtml(p.supplierName)}</div>
                        <div class="amc-subtitle" style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                          <span style="font-weight:700; color:var(--primary);">#${p.referenceNo || p.id}</span>
                          <span>•</span>
                          <span>${formatDate(p.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                    <span class="stat-badge bg-primary-lt c-primary" style="font-size:10.5px;">${p.paymentMethod || 'Cash'}</span>
                  </div>

                  <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:6px; margin-bottom:8px;">
                    <div style="background:var(--bg-surface-alt); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                      <div style="font-size:10.5px; color:var(--text-muted); font-weight:600;">💰 ${_txt("Total Purchase", "মোট ক্রয়")}</div>
                      <div style="font-size:15px; font-weight:700; color:var(--primary); font-family:monospace; margin:2px 0;">${formatMoney(p.total)}</div>
                      <div style="font-size:10.5px; color:var(--success); font-weight:700;">${_txt("Paid", "পরিশোধ")}: ${formatMoney(p.paid)}</div>
                    </div>
                    <div style="background:var(--bg-surface-alt); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                      <div style="font-size:10.5px; color:var(--text-muted); font-weight:600;">👥 ${_txt("Payable Due", "মহাজন বাকি")}</div>
                      <div style="font-size:15px; font-weight:700; color:${dueAmt > 0 ? 'var(--danger)' : 'var(--success)'}; font-family:monospace; margin:2px 0;">${formatMoney(dueAmt)}</div>
                      <div style="font-size:10.5px; color:${dueAmt > 0 ? 'var(--danger)' : 'var(--success)'}; font-weight:700;">
                        ${dueAmt > 0 ? '⚠️ ' + _txt("Due", "বাকি আছে") : '✅ ' + _txt("Fully Paid", "পরিশোধিত")}
                      </div>
                    </div>
                  </div>

                  <div class="product-mobile-card-actions" style="grid-template-columns:repeat(4, 1fr); gap:6px;">
                    <button type="button" class="product-quick-btn" style="background:var(--primary); color:#fff;" onclick="event.stopPropagation(); App.openPurchasePrintPreview('${p.id}');" title="${_txt('Print Voucher', 'প্রিন্ট')}">
                      🖨️ ${_txt("Print", "প্রিন্ট")}
                    </button>
                    <button type="button" class="product-quick-btn" style="background:var(--primary-lt); color:var(--primary);" onclick="event.stopPropagation(); App.viewPurchaseDetails('${p.id}');">
                      📄 ${_txt("Invoice", "চালান")}
                    </button>
                    <button type="button" class="product-quick-btn" onclick="event.stopPropagation(); App.openEditPurchaseModal('${p.id}');">
                      ✏️ ${_txt("Edit", "এডিট")}
                    </button>
                    <button type="button" class="product-quick-btn" style="color:var(--danger);" onclick="event.stopPropagation(); App.deletePurchase('${p.id}');">
                      🗑️ ${_txt("Delete", "মুছুন")}
                    </button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>

          <div style="display:flex; justify-content:flex-end; margin-top:10px;">${renderPagination("purchases", totalFilteredCount)}</div>
        `}
      </div>

      <!-- Floating Action Button for Adding Purchase -->
      <button type="button" class="product-fab-btn" onclick="App.openNewPurchaseModal()" title="${_txt("New Purchase", "নতুন ক্রয় এন্ট্রি")}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        <span>${_txt("New Purchase", "নতুন ক্রয়")}</span>
      </button>
    `;
  }

  // Helper to render customer list (both desktop table and mobile cards)
  function renderCustomersListHtml(paginatedCustomers, totalFilteredCount) {
    const isBn = ((window.App?.currentLang || "en") === "bn");
    const showLoyaltyBadge = (typeof window.App?.isModuleEnabled === "function" ? window.App.isModuleEnabled("loyalty_center") : true);
    if (totalFilteredCount === 0) {
      return `<div class="empty-state"><p style="font-size:14px; font-weight:600;">${_txt("No customers found", "কোনো কাস্টমার পাওয়া যায়নি")}</p></div>`;
    }
    return `
      <div class="responsive-desktop-table table-container">
        <table>
          <thead>
            <tr>
              <th>${_txt("Customer Name", "কাস্টমারের নাম")}</th>
              <th>${_txt("Phone Number", "ফোন নম্বর")}</th>
              <th>${_txt("Address", "ঠিকানা")}</th>
              <th style="text-align:right;">${_txt("Due Balance", "বাকি ব্যালেন্স")}</th>
              <th style="text-align:right;">${_txt("Actions", "অ্যাকশন")}</th>
            </tr>
          </thead>
          <tbody>
            ${paginatedCustomers.map(c => {
              const due = parseFloat(c.dueBalance) || 0;
              const pts = Math.floor(parseFloat(c.loyaltyPoints) || 0);
              const cLimit = parseFloat(c.creditLimit) || 0;
              return `
                <tr style="cursor:pointer;" onclick="App.openCustomerActionsModal('${c.id}')">
                  <td>
                    <div style="font-weight:700;" class="customer-name">${escapeHtml(c.name)}</div>
                    <div style="display:flex; gap:4px; flex-wrap:wrap; margin-top:2px;">
                      ${(showLoyaltyBadge && pts > 0) ? `<span class="badge bg-warning-lt c-warning" style="font-size:10px; padding:1px 6px;">⭐ ${pts} pt</span>` : ''}
                      ${cLimit > 0 ? `<span class="badge bg-primary-lt c-primary" style="font-size:10px; padding:1px 6px;">🛡️ ${isBn ? 'সীমা:' : 'Limit:'} ${formatMoney(cLimit)}</span>` : ''}
                    </div>
                  </td>
                  <td>${escapeHtml(c.phone || "-")}</td>
                  <td>${escapeHtml(c.address || "-")}</td>
                  <td style="text-align:right; font-size:13.5px;">
                    ${due > 0 ? `<span style="font-weight:700; color:var(--danger); font-family:monospace;">${formatMoney(due)}</span>` : 
                      due < 0 ? `<span class="badge bg-success-lt c-success" style="font-size:11.5px; font-weight:700;" title="${isBn ? 'গ্রাহকের অগ্রিম জমা' : 'Customer Advance'}">🌟 ${isBn ? 'অগ্রিম' : 'Advance'}: ${formatMoney(Math.abs(due))}</span>` : 
                      `<span class="badge bg-neutral-lt" style="font-size:11px; color:var(--text-muted);">${isBn ? "পরিশোধিত" : "Paid"}</span>`}
                  </td>
                  <td style="text-align:right;">
                    <div style="display:flex; justify-content:flex-end; gap:6px;">
                      ${c.id === 'walk-in-customer' ? `
                        <button class="btn btn-xs btn-outline" style="border-color:var(--primary); color:var(--primary); font-weight:700;" onclick="event.stopPropagation(); App.openCustomerLedgerModal('${c.id}');">📜 ${_txt("Ledger", "খতিয়ান")}</button>
                      ` : `
                        <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.openAddCustomerModal('${c.id}');">✏️ ${t("edit")}</button>
                        <button class="btn btn-xs btn-primary" onclick="event.stopPropagation(); App.openCustomerActionsModal('${c.id}');">${_txt("Menu", "মেনু")}</button>
                      `}
                    </div>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>

      <!-- Enhanced Mobile Customer Cards -->
      <div class="responsive-mobile-list" style="gap:10px; padding-bottom:75px;">
        ${paginatedCustomers.map(c => {
          const due = parseFloat(c.dueBalance) || 0;
          const pts = Math.floor(parseFloat(c.loyaltyPoints) || 0);
          const cLimit = parseFloat(c.creditLimit) || 0;
          let cleanPhone = (c.phone || "").replace(/[^0-9+]/g, "");
          if (cleanPhone.startsWith("01")) cleanPhone = "88" + cleanPhone;
          const shopName = window.App?.settings?.shopName || "আমাদের দোকান";
          const waText = encodeURIComponent(`প্রিয় গ্রাহক ${c.name},\n${shopName}-এ আপনার পূর্বের বাকি পাওনা রয়েছে ${formatMoney(due)}। দ্রুত পরিশোধের বিনীত অনুরোধ জানাচ্ছি। ধন্যবাদ!`);
          const waLink = cleanPhone ? `https://wa.me/${cleanPhone}?text=${waText}` : "#";

          return `
            <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);" onclick="App.openCustomerActionsModal('${c.id}')">
              <div class="amc-header" style="align-items:flex-start; margin-bottom:6px;">
                <div class="amc-header-left" style="gap:10px;">
                  <div class="amc-icon" style="width:44px; height:44px; border-radius:10px; background:var(--primary-lt); color:var(--primary); font-size:20px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                    👤
                  </div>
                  <div class="amc-title-box" style="min-width:0;">
                    <div class="amc-title customer-name" style="font-size:14.5px; font-weight:700; color:var(--text-main); margin-bottom:2px;">${escapeHtml(c.name)}</div>
                    <div class="amc-subtitle" style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                      <span>${c.phone || _txt("No phone", "ফোন নম্বর নেই")}</span>
                      ${c.address ? `<span>•</span><span>${escapeHtml(c.address)}</span>` : ""}
                    </div>
                    ${((showLoyaltyBadge && pts > 0) || cLimit > 0) ? `
                      <div style="display:flex; gap:5px; flex-wrap:wrap; margin-top:4px;">
                        ${(showLoyaltyBadge && pts > 0) ? `<span class="badge bg-warning-lt c-warning" style="font-size:10px; padding:1px 6px;">⭐ ${pts} pt</span>` : ''}
                        ${cLimit > 0 ? `<span class="badge bg-primary-lt c-primary" style="font-size:10px; padding:1px 6px;">🛡️ ${isBn ? 'বাকির সীমা:' : 'Limit:'} ${formatMoney(cLimit)}</span>` : ''}
                      </div>
                    ` : ''}
                  </div>
                </div>
                <button type="button" class="icon-btn" style="border:none;" onclick="event.stopPropagation(); App.openCustomerActionsModal('${c.id}');">•••</button>
              </div>

              <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:8px; padding:8px 12px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
                <span style="font-size:12px; font-weight:700; color:var(--text-muted);">${_txt("Due Balance", "বাকি পাওনা")}:</span>
                <span style="font-size:16px; font-weight:700; color:${due > 0 ? 'var(--danger)' : 'var(--success)'}; font-family:monospace;">
                  ${due > 0 ? formatMoney(due) : due < 0 ? `+${formatMoney(Math.abs(due))} (${_txt("Advance", "অগ্রিম")})` : _txt("৳0 (Paid)", "৳০ (পরিশোধিত)")}
                </span>
              </div>

              <div class="product-mobile-card-actions" style="grid-template-columns:repeat(3, 1fr); gap:6px;">
                ${cleanPhone ? `
                  <a href="tel:${cleanPhone}" class="product-quick-btn" style="text-align:center; text-decoration:none;" onclick="event.stopPropagation();">
                    📞 ${_txt("Call", "কল")}
                  </a>
                  <a href="${waLink}" target="_blank" rel="noopener noreferrer" class="product-quick-btn" style="color:#25D366; text-align:center; text-decoration:none;" onclick="event.stopPropagation();">
                    💬 ${_txt("WhatsApp", "হোয়াটসঅ্যাপ")}
                  </a>
                ` : `
                  <button type="button" class="product-quick-btn" onclick="event.stopPropagation(); App.openCustomerLedgerModal('${c.id}');">
                    📖 ${_txt("Ledger", "খতিয়ান")}
                  </button>
                  <button type="button" class="product-quick-btn" onclick="event.stopPropagation(); App.openAddCustomerModal('${c.id}');">
                    ✏️ ${_txt("Edit", "এডিট")}
                  </button>
                `}
                <button type="button" class="product-quick-btn" style="background:var(--primary-lt); color:var(--primary);" onclick="event.stopPropagation(); ${due > 0 ? `App.openCollectCustomerDueModal('${c.id}')` : `App.openCustomerLedgerModal('${c.id}')`};">
                  ${due > 0 ? `💵 ${_txt("Collect", "আদায়")}` : `📜 ${_txt("Ledger", "খতিয়ান")}`}
                </button>
              </div>
            </div>
          `;
        }).join("")}
      </div>

      <div id="customersPaginationContainer" style="display:flex; justify-content:flex-end; margin-top:10px;">
        ${renderPagination("customers", totalFilteredCount)}
      </div>
    `;
  }

  // VIEW 6: CUSTOMERS
  async function renderCustomers(container) {
    const customers = await dbGetAll("customers");
    window.App.cachedCustomers = customers;
    const totalDue = customers.reduce((sum, c) => sum + (parseFloat(c.dueBalance) || 0), 0);

    let filtered = [...customers];
    if (window.App.customerSearchQuery) {
      const q = window.App.customerSearchQuery.toLowerCase().trim();
      filtered = filtered.filter(c =>
        (c.name && c.name.toLowerCase().includes(q)) ||
        (c.phone && c.phone.toLowerCase().includes(q)) ||
        (c.address && c.address.toLowerCase().includes(q))
      );
    }

    // Always pin system-default Walk-in Customer to the very top of the list
    filtered.sort((a, b) => {
      if (a.id === "walk-in-customer") return -1;
      if (b.id === "walk-in-customer") return 1;
      return 0;
    });

    const totalFilteredCount = filtered.length;
    const itemsPerPage = getItemsPerPage("customers");
    const currentPage = getActivePage("customers");
    const totalPages = Math.ceil(totalFilteredCount / itemsPerPage);
    const activePage = (currentPage > totalPages && totalPages > 0) ? totalPages : currentPage;
    if (activePage !== currentPage) {
      setActivePage("customers", activePage);
    }
    const paginatedCustomers = filtered.slice((activePage - 1) * itemsPerPage, activePage * itemsPerPage);

    window.App.safeSetHtml(container, `
      <div class="card" style="margin-bottom:14px;">
        <div class="card-header" style="align-items:center; flex-wrap:wrap; gap:10px;">
          <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
            <span>${t("customers")}</span>
            <span class="stat-badge bg-danger-lt c-danger" id="customersCountBadge" style="font-size: 12px; font-weight: 700;">(${_txt("Total Due", "মোট বাকি")}: ${formatMoney(totalDue)})</span>
          </h2>
          <div style="display:flex; gap:6px;">
            <button class="btn btn-outline btn-sm" onclick="App.navigate('due')">${_txt("Due Ledger", "বাকি খাতা")}</button>
            <button class="btn btn-primary btn-sm" onclick="App.openAddCustomerModal()">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>${t("add_customer")}</span>
            </button>
          </div>
        </div>

        <!-- Smart Customer Page Searchable Combobox -->
        <div class="customer-combobox-wrapper" id="custListPageCombobox_wrapper" style="margin-bottom:14px; position:relative;">
          <div class="customer-combobox-input-group" style="position:relative; display:flex; align-items:center;">
            <span style="position:absolute; left:12px; font-size:14px; color:var(--text-muted); pointer-events:none; z-index:2;">🔍</span>
            <input
              type="text"
              id="customerSearchInput"
              class="form-control customer-combobox-input"
              style="padding-left:36px; padding-right:90px; font-size:13.5px; height:42px; border-radius:8px; font-weight:600;"
              placeholder="${_txt("Search customer name or phone number...", "কাস্টমারের নাম বা ফোন নম্বর খুঁজুন...")}"
              value="${escapeAttr(window.App.customerSearchQuery || '')}"
              autocomplete="off"
              onfocus="App.openCustPageCombobox()"
              onclick="App.openCustPageCombobox()"
              oninput="App.handleCustomerSearch(this.value)"
              onkeydown="App.handleCustPageComboboxKey(event)"
            />
            <div style="position:absolute; right:8px; display:flex; align-items:center; gap:6px; z-index:2;">
              <span id="custPageMatchBadge" class="badge" style="font-size:11px; padding:3px 7px; background:var(--bg-surface-alt); color:var(--text-muted); border:1px solid var(--border-color); display:${window.App.customerSearchQuery ? 'inline-block' : 'none'};">
                ${filtered.length} ${_txt("found", "জন")}
              </span>
              <button
                type="button"
                id="custPageClearBtn"
                class="customer-combobox-clear-btn"
                style="position:static; display:${window.App.customerSearchQuery ? 'flex' : 'none'};"
                title="${_txt("Clear search", "সার্চ মুছুন")}"
                onclick="App.clearCustPageSearch()"
              >✕</button>
            </div>
          </div>
          <div id="custListPage_dropdown" class="customer-combobox-dropdown" style="display:none; position:absolute; top:calc(100% + 4px); left:0; right:0; z-index:10050; max-height:260px; overflow-y:auto; background:var(--bg-surface); border:1px solid var(--border-color); border-radius:8px; box-shadow:0 2px 8px rgba(16,18,20,0.14), 0 4px 10px rgba(0,0,0,0.08); padding:4px;"></div>
        </div>

        <div id="customersListArea">
          ${renderCustomersListHtml(paginatedCustomers, totalFilteredCount)}
        </div>
      </div>

      <!-- Floating Action Button for Adding Customer -->
      <button type="button" class="product-fab-btn" onclick="App.openAddCustomerModal()" title="${_txt("Add Customer", "নতুন কাস্টমার যোগ করুন")}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        <span>${_txt("Add Customer", "নতুন কাস্টমার")}</span>
      </button>
    `);
  }

  // VIEW 7: SUPPLIERS
  async function renderSuppliers(container) {
    const isBn = ((window.App?.currentLang || "en") === "bn");
    const suppliers = await dbGetAll("suppliers");
    const totalDue = suppliers.reduce((sum, s) => sum + (parseFloat(s.dueBalance) || 0), 0);

    let filtered = [...suppliers];
    if (window.App.supplierSearchQuery) {
      const q = window.App.supplierSearchQuery.toLowerCase().trim();
      filtered = filtered.filter(s =>
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.company && s.company.toLowerCase().includes(q)) ||
        (s.phone && s.phone.toLowerCase().includes(q))
      );
    }

    const totalFilteredCount = filtered.length;
    const itemsPerPage = getItemsPerPage("suppliers");
    const currentPage = getActivePage("suppliers");
    const totalPages = Math.ceil(totalFilteredCount / itemsPerPage);
    const activePage = (currentPage > totalPages && totalPages > 0) ? totalPages : currentPage;
    if (activePage !== currentPage) {
      setActivePage("suppliers", activePage);
    }
    const paginatedSuppliers = filtered.slice((activePage - 1) * itemsPerPage, activePage * itemsPerPage);

    window.App.safeSetHtml(container, `
      <div class="card" style="margin-bottom:14px;">
        <div class="card-header" style="align-items:center; flex-wrap:wrap; gap:10px;">
          <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/></svg>
            <span>${t("suppliers")}</span>
            <span class="stat-badge bg-danger-lt c-danger" id="suppliersCountBadge" style="font-size: 12px; font-weight: 700;">(${_txt("Total Payable", "মোট দেনা")}: ${formatMoney(totalDue)})</span>
          </h2>
          <div style="display:flex; gap:6px;">
            <button class="btn btn-outline btn-sm" onclick="App.navigate('due')">${_txt("Due Ledger", "বাকি খাতা")}</button>
            <button class="btn btn-primary btn-sm" onclick="App.openAddSupplierModal()">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>${t("add_supplier")}</span>
            </button>
          </div>
        </div>

        <div style="margin-bottom:12px;">
          <input
            type="text"
            id="supplierSearchInput"
            class="form-control"
            style="font-weight:600; font-size:13px;"
            placeholder="${_txt("Search supplier, company, phone...", "সাপ্লায়ার, প্রতিষ্ঠান বা ফোন নম্বর খুঁজুন...")}"
            value="${escapeAttr(window.App.supplierSearchQuery || '')}"
            oninput="App.handleSupplierSearch(this.value)"
          />
        </div>

        <div id="suppliersListArea">
        ${filtered.length === 0 ? `
          <div class="empty-state"><p style="font-size:14px; font-weight:600;">${_txt("No suppliers found", "কোনো সাপ্লায়ার পাওয়া যায়নি")}</p></div>
        ` : `
          <div class="responsive-desktop-table table-container">
            <table>
              <thead>
                <tr>
                  <th>${_txt("Supplier & Company", "সাপ্লায়ার ও প্রতিষ্ঠান")}</th>
                  <th>${_txt("Phone Number", "ফোন নম্বর")}</th>
                  <th>${_txt("Address", "ঠিকানা")}</th>
                  <th style="text-align:right;">${_txt("Payable Balance", "দেনা ব্যালেন্স")}</th>
                  <th style="text-align:right;">${_txt("Actions", "অ্যাকশন")}</th>
                </tr>
              </thead>
              <tbody>
                ${paginatedSuppliers.map(s => {
                  const due = parseFloat(s.dueBalance) || 0;
                  return `
                    <tr style="cursor:pointer;" onclick="App.openSupplierActionsModal('${s.id}')">
                      <td>
                        <div style="font-weight:700;">${escapeHtml(s.name)}</div>
                        ${s.company ? `<div style="font-size:11px; color:var(--text-muted);">${escapeHtml(s.company)}</div>` : ""}
                      </td>
                      <td>${escapeHtml(s.phone || "-")}</td>
                      <td>${escapeHtml(s.address || "-")}</td>
                      <td style="text-align:right; font-size:13.5px;">
                        ${due > 0 ? `<span style="font-weight:700; color:var(--danger); font-family:monospace;">${formatMoney(due)}</span>` : 
                          due < 0 ? `<span class="badge bg-success-lt c-success" style="font-size:11.5px; font-weight:700;" title="${isBn ? 'অগ্রিম জমা' : 'Advance Payment'}">🌟 ${isBn ? 'অগ্রিম' : 'Advance'}: ${formatMoney(Math.abs(due))}</span>` : 
                          `<span class="badge bg-neutral-lt" style="font-size:11px; color:var(--text-muted);">${isBn ? "পরিশোধিত" : "Paid"}</span>`}
                      </td>
                      <td style="text-align:right;">
                        <div style="display:flex; justify-content:flex-end; gap:6px;">
                          <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.openAddSupplierModal('${s.id}');">✏️ ${t("edit")}</button>
                          <button class="btn btn-xs btn-primary" onclick="event.stopPropagation(); App.openSupplierActionsModal('${s.id}');">${_txt("Menu", "মেনু")}</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>

          <!-- Enhanced Mobile Supplier Cards -->
          <div class="responsive-mobile-list" style="gap:10px; padding-bottom:75px;">
            ${paginatedSuppliers.map(s => {
              const due = parseFloat(s.dueBalance) || 0;
              let cleanPhone = (s.phone || "").replace(/[^0-9+]/g, "");
              if (cleanPhone.startsWith("01")) cleanPhone = "88" + cleanPhone;
              const shopName = window.App?.settings?.shopName || "আমাদের দোকান";
              const waText = encodeURIComponent(`আসসালামু আলাইকুম ${s.name},\n${shopName}-এর পক্ষ থেকে যোগাযোগ করছি।`);
              const waLink = cleanPhone ? `https://wa.me/${cleanPhone}?text=${waText}` : "#";

              return `
                <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);" onclick="App.openSupplierActionsModal('${s.id}')">
                  <div class="amc-header" style="align-items:flex-start; margin-bottom:6px;">
                    <div class="amc-header-left" style="gap:10px;">
                      <div class="amc-icon" style="width:44px; height:44px; border-radius:10px; background:var(--primary-lt); color:var(--primary); font-size:20px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                        🏢
                      </div>
                      <div class="amc-title-box" style="min-width:0;">
                        <div class="amc-title" style="font-size:14.5px; font-weight:700; color:var(--text-main); margin-bottom:2px;">${escapeHtml(s.name)}</div>
                        <div class="amc-subtitle" style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                          <span>${s.company || s.phone || _txt("Supplier", "সাপ্লায়ার")}</span>
                          ${s.address ? `<span>•</span><span>${escapeHtml(s.address)}</span>` : ""}
                        </div>
                      </div>
                    </div>
                    <button type="button" class="icon-btn" style="border:none;" onclick="event.stopPropagation(); App.openSupplierActionsModal('${s.id}');">•••</button>
                  </div>

                  <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:8px; padding:8px 12px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size:12px; font-weight:700; color:var(--text-muted);">${_txt("Payable Balance", "দেনা বাকি")}:</span>
                    <span style="font-size:16px; font-weight:700; color:${due > 0 ? 'var(--danger)' : 'var(--success)'}; font-family:monospace;">
                      ${due > 0 ? formatMoney(due) : _txt("No Payable", "কোনো দেনা নেই")}
                    </span>
                  </div>

                  <div class="product-mobile-card-actions" style="grid-template-columns:repeat(3, 1fr); gap:6px;">
                    ${cleanPhone ? `
                      <a href="tel:${cleanPhone}" class="product-quick-btn" style="text-align:center; text-decoration:none;" onclick="event.stopPropagation();">
                        📞 ${_txt("Call", "কল")}
                      </a>
                      <a href="${waLink}" target="_blank" rel="noopener noreferrer" class="product-quick-btn" style="color:#25D366; text-align:center; text-decoration:none;" onclick="event.stopPropagation();">
                        💬 ${_txt("WhatsApp", "হোয়াটসঅ্যাপ")}
                      </a>
                    ` : `
                      <button type="button" class="product-quick-btn" onclick="event.stopPropagation(); App.openSupplierLedgerModal('${s.id}');">
                        📖 ${_txt("Ledger", "খতিয়ান")}
                      </button>
                      <button type="button" class="product-quick-btn" onclick="event.stopPropagation(); App.openAddSupplierModal('${s.id}');">
                        ✏️ ${_txt("Edit", "এডিট")}
                      </button>
                    `}
                    <button type="button" class="product-quick-btn" style="background:var(--primary-lt); color:var(--primary);" onclick="event.stopPropagation(); ${due > 0 ? `App.openPaySupplierDueModal('${s.id}')` : `App.openSupplierLedgerModal('${s.id}')`};">
                      ${due > 0 ? `💸 ${_txt("Pay", "পরিশোধ")}` : `📜 ${_txt("Ledger", "খতিয়ান")}`}
                    </button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>

          <div style="display:flex; justify-content:flex-end; margin-top:10px;">
            ${renderPagination("suppliers", totalFilteredCount)}
          </div>
        `}
        </div>
      </div>

      <!-- Floating Action Button for Adding Supplier -->
      <button type="button" class="product-fab-btn" onclick="App.openAddSupplierModal()" title="${_txt("Add Supplier", "নতুন সাপ্লায়ার যোগ করুন")}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        <span>${_txt("Add Supplier", "নতুন সাপ্লায়ার")}</span>
      </button>
    `);
  }

  // VIEW 8: DUE MANAGEMENT (বাকি খাতা)
