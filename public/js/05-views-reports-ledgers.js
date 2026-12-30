/* Shop Management Pro — Module 05: Reports Center, VAT Ledger, Cash Ledger, Inventory Valuation & Expiry Views */
async function renderReports(container) {
    const [
      sales,
      purchases,
      income,
      expenses,
      products,
      customers,
      suppliers,
      rawSalesReturns,
      rawPurchaseReturns,
      deliveries,
      fixedAssets,
      damageWriteOffs,
      staffLeaves,
      categories,
      staffList
    ] = await Promise.all([
      dbGetAll("sales"),
      dbGetAll("purchases"),
      dbGetAll("income"),
      dbGetAll("expenses"),
      dbGetAll("products"),
      dbGetAll("customers"),
      dbGetAll("suppliers"),
      dbGetAll("salesReturns"),
      dbGetAll("purchaseReturns"),
      dbGetAll("deliveries"),
      dbGetAll("fixedAssets"),
      dbGetAll("damageWriteOffs"),
      dbGetAll("staffLeaves"),
      dbGetAll("categories"),
      dbGetAll("users")
    ]);
    const salesReturns = rawSalesReturns || [];
    const purchaseReturns = rawPurchaseReturns || [];
    const productMap = new Map((products || []).map(p => [String(p.id), p]));

    const range = window.App.reportsDateRange || "this_month";
    const subTab = window.App.reportsSubTab || "overview";
    const selectedSubTabs = (Array.isArray(window.App.reportsSubTabs) && window.App.reportsSubTabs.length > 0)
      ? window.App.reportsSubTabs
      : [subTab];
    const hasSub = (k) => selectedSubTabs.includes(k);
    const showMultiRepHdr = selectedSubTabs.length > 1;
    const paymentFilter = window.App.reportsPaymentFilter || "all";
    const customStart = window.App.reportsCustomStart || new Date().toISOString().split("T")[0];
    const customEnd = window.App.reportsCustomEnd || new Date().toISOString().split("T")[0];
    const searchFilter = (window.App.reportsSearchQuery || "").trim().toLowerCase();

    // Filter by date range
    const now = new Date();
    let startDate = new Date();
    let endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    if (range === "today") {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    } else if (range === "yesterday") {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59);
    } else if (range === "last_7") {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      startDate.setHours(0, 0, 0, 0);
    } else if (range === "this_month") {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
    } else if (range === "last_month") {
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    } else if (range === "this_year") {
      startDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0);
    } else if (range === "all") {
      startDate = new Date(2000, 0, 1);
    } else if (range === "custom") {
      startDate = new Date(customStart + "T00:00:00");
      endDate = new Date(customEnd + "T23:59:59");
    }

    const inRange = (dStr) => {
      if (!dStr) return false;
      const d = new Date(dStr);
      if (isNaN(d.getTime())) return false;
      return d >= startDate && d <= endDate;
    };

    // Filter sales by date & payment method
    let fSales = sales.filter(s => inRange(s.createdAt || s.date));
    if (paymentFilter !== "all") {
      fSales = fSales.filter(s => (s.paymentMethod || "Cash") === paymentFilter);
    }

    // Filter purchases
    let fPurchases = purchases.filter(p => inRange(p.createdAt));
    if (paymentFilter !== "all") {
      fPurchases = fPurchases.filter(p => (p.paymentMethod || "Cash") === paymentFilter);
    }

    // Filter expenses & income
    let fExpenses = expenses.filter(e => inRange(e.createdAt || e.date));
    if (paymentFilter !== "all") {
      fExpenses = fExpenses.filter(e => (e.paymentMethod || "Cash") === paymentFilter);
    }

    let fIncome = income.filter(i => inRange(i.createdAt || i.date));
    if (paymentFilter !== "all") {
      fIncome = fIncome.filter(i => (i.paymentMethod || "Cash") === paymentFilter);
    }

    let fSalesReturns = salesReturns.filter(sr => inRange(sr.createdAt || sr.date));
    let fPurchaseReturns = purchaseReturns.filter(pr => inRange(pr.createdAt || pr.date));

    // Aggregates & Profit metrics
    let totalRevenue = 0;
    let totalCOGS = 0;
    let totalCashCollected = 0;
    let totalDueGiven = 0;
    let totalDiscountGiven = 0;
    const prodSalesMap = {};
    const catSalesMap = {};
    const brandSalesMap = {};
    const payMethodMap = {};

    fSales.forEach(s => {
      const gTotal = parseFloat(s.grandTotal) || 0;
      const paid = parseFloat(s.paidAmount) || 0;
      const due = parseFloat(s.dueAmount) || 0;
      const disc = parseFloat(s.discount) || 0;

      totalRevenue += gTotal;
      totalCashCollected += paid;
      totalDueGiven += due;
      totalDiscountGiven += disc;

      const pm = s.paymentMethod || "Cash";
      payMethodMap[pm] = (payMethodMap[pm] || 0) + paid;

      let saleCOGS = 0;
      if (s.items && Array.isArray(s.items)) {
        s.items.forEach(item => {
          const qty = parseFloat(item.quantity) || 0;
          const pMatched = productMap.get(String(item.productId || item.id));
          const cost = parseFloat(item.purchasePrice !== undefined ? item.purchasePrice : (pMatched ? (pMatched.purchasePrice || pMatched.buyPrice || 0) : 0)) || 0;
          const sell = parseFloat(item.price) || 0;
          const lineTotal = (sell * qty) - (parseFloat(item.discount) || 0);
          const lineCost = cost * qty;
          saleCOGS += lineCost;
          totalCOGS += lineCost;

          const pName = item.name || item.productName || "Product";
          const catName = item.category || (pMatched ? pMatched.category : "General") || "General";
          const brandName = (pMatched ? (pMatched.brand || pMatched.brandName) : "Unbranded") || "Unbranded";

          if (!prodSalesMap[pName]) {
            prodSalesMap[pName] = {
              name: pName,
              category: catName,
              brand: brandName,
              unit: item.unit || "pcs",
              qty: 0,
              revenue: 0,
              cost: 0,
              profit: 0
            };
          }
          prodSalesMap[pName].qty += qty;
          prodSalesMap[pName].revenue += lineTotal;
          prodSalesMap[pName].cost += lineCost;
          prodSalesMap[pName].profit += (lineTotal - lineCost);

          // Category Map
          if (!catSalesMap[catName]) {
            catSalesMap[catName] = { name: catName, qty: 0, revenue: 0, cost: 0, profit: 0 };
          }
          catSalesMap[catName].qty += qty;
          catSalesMap[catName].revenue += lineTotal;
          catSalesMap[catName].cost += lineCost;
          catSalesMap[catName].profit += (lineTotal - lineCost);

          // Brand Map
          if (!brandSalesMap[brandName]) {
            brandSalesMap[brandName] = { name: brandName, qty: 0, revenue: 0, cost: 0, profit: 0 };
          }
          brandSalesMap[brandName].qty += qty;
          brandSalesMap[brandName].revenue += lineTotal;
          brandSalesMap[brandName].cost += lineCost;
          brandSalesMap[brandName].profit += (lineTotal - lineCost);
        });
      }
      s._calculatedCOGS = saleCOGS;
      s._calculatedProfit = gTotal - saleCOGS;
    });

    let totalSalesReturns = 0;
    let totalSalesReturnsCOGS = 0;
    fSalesReturns.forEach(sr => {
      const srTot = parseFloat(sr.total || sr.totalReturnAmount) || 0;
      totalSalesReturns += srTot;
      if (sr.items && Array.isArray(sr.items)) {
        sr.items.forEach(item => {
          const qty = parseFloat(item.quantity) || 0;
          const pMatched = productMap.get(String(item.productId || item.id));
          const cost = parseFloat(item.purchasePrice !== undefined ? item.purchasePrice : (pMatched ? (pMatched.purchasePrice || pMatched.buyPrice || 0) : 0)) || 0;
          totalSalesReturnsCOGS += cost * qty;
        });
      }
    });

    let totalPurchaseReturns = fPurchaseReturns.reduce((sum, pr) => sum + (parseFloat(pr.total || pr.totalReturnAmount) || 0), 0);
    const totalPurchasesCost = fPurchases.reduce((sum, p) => sum + (parseFloat(p.total) || 0), 0);
    const totalPurchasesPaid = fPurchases.reduce((sum, p) => sum + (parseFloat(p.paid) || 0), 0);
    const totalPurchasesDue = fPurchases.reduce((sum, p) => sum + (parseFloat(p.due) || 0), 0);

    const netRevenue = Math.max(0, totalRevenue - totalSalesReturns);
    const adjustedCOGS = Math.max(0, totalCOGS - totalSalesReturnsCOGS);

    const totalExpense = fExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
    const totalOtherIncome = fIncome.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);

    const grossProfit = netRevenue - adjustedCOGS;
    const netProfit = grossProfit + totalOtherIncome - totalExpense;
    const grossMargin = netRevenue > 0 ? ((grossProfit / netRevenue) * 100).toFixed(1) : "0";
    const netMargin = netRevenue > 0 ? ((netProfit / netRevenue) * 100).toFixed(1) : "0";

    const topProducts = Object.values(prodSalesMap).sort((a, b) => b.revenue - a.revenue);
    const topCategories = Object.values(catSalesMap).sort((a, b) => b.revenue - a.revenue);
    const topBrands = Object.values(brandSalesMap).sort((a, b) => b.revenue - a.revenue);

    // Customer due list
    const customersWithDue = (customers || [])
      .filter(c => (parseFloat(c.dueBalance) || 0) > 0)
      .sort((a, b) => (parseFloat(b.dueBalance) || 0) - (parseFloat(a.dueBalance) || 0));
    const totalOutstandingDue = customersWithDue.reduce((sum, c) => sum + (parseFloat(c.dueBalance) || 0), 0);

    // Filter enterprise collections by date range where applicable
    const fDeliveries = (deliveries || []).filter(d => inRange(d.createdAt || d.date));
    const totalCourierCOD = fDeliveries.reduce((sum, d) => sum + (parseFloat(d.codAmount) || 0), 0);
    const totalCourierFees = fDeliveries.reduce((sum, d) => sum + (parseFloat(d.deliveryFee) || 0), 0);

    const fFixedAssets = fixedAssets || [];
    const totalAssetOriginalCost = fFixedAssets.reduce((sum, a) => sum + (parseFloat(a.purchaseValue || a.value || a.cost) || 0), 0);
    const totalAssetCurrentVal = fFixedAssets.reduce((sum, a) => sum + (parseFloat(a.currentValue !== undefined ? a.currentValue : (a.purchaseValue || a.cost || 0)) || 0), 0);

    const fDamage = (damageWriteOffs || []).filter(dw => inRange(dw.createdAt || dw.date));
    const totalDamageLoss = fDamage.reduce((sum, dw) => sum + (parseFloat(dw.lossAmount || dw.cost || (dw.quantity * dw.unitPrice)) || 0), 0);

    const fStaff = (staffList || []).filter(u => u && u.status !== "Deleted");
    const totalStaffSalaryPool = fStaff.reduce((sum, st) => sum + (parseFloat(st.salary || st.baseSalary) || 0), 0);
    const fStaffLeaves = (staffLeaves || []).filter(sl => inRange(sl.createdAt || sl.startDate || sl.date));

    // Date range label for display
    const formatD = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    const rangeDisplay = range === "custom" 
      ? `${formatD(startDate)} - ${formatD(endDate)}`
      : range === "today" ? _txt(`Today (${formatD(now)})`, `আজ (${formatD(now)})`)
      : range === "yesterday" ? _txt("Yesterday", "গতকাল")
      : range === "last_7" ? _txt("Last 7 Days", "বিগত ৭ দিন")
      : range === "this_month" ? _txt("This Month", "চলতি মাস")
      : range === "last_month" ? _txt("Last Month", "গত মাস")
      : range === "this_year" ? _txt("This Year", "চলতি বছর")
      : _txt("All Time", "সব সময়");

    // Register pagination callbacks for all report sub-tabs
    const repPaginationKeys = [
      "reports_sales", "reports_purchases", "reports_expenses", "reports_income",
      "reports_customer_due", "reports_products", "reports_categories", "reports_brands",
      "reports_couriers", "reports_assets", "reports_damage", "reports_staff_hr", "reports_staff_leaves"
    ];
    if (window.App && window.App._paginationCallbacks) {
      repPaginationKeys.forEach(k => {
        window.App._paginationCallbacks[k] = () => renderReports(document.getElementById("viewContainer"));
      });
    }

    const { items: pagedRepSales, paginationHtml: repSalesPagHtml } = window.App.paginate(fSales, "reports_sales");
    const { items: pagedRepPurchases, paginationHtml: repPurchasesPagHtml } = window.App.paginate(fPurchases, "reports_purchases");
    const { items: pagedRepExpenses, paginationHtml: repExpensesPagHtml } = window.App.paginate(fExpenses, "reports_expenses");
    const { items: pagedRepIncome, paginationHtml: repIncomePagHtml } = window.App.paginate(fIncome, "reports_income");
    const { items: pagedRepCustDue, paginationHtml: repCustDuePagHtml } = window.App.paginate(customersWithDue, "reports_customer_due");
    const { items: pagedRepProducts, paginationHtml: repProductsPagHtml } = window.App.paginate(topProducts, "reports_products");
    const { items: pagedRepCategories, paginationHtml: repCategoriesPagHtml } = window.App.paginate(topCategories, "reports_categories");
    const { items: pagedRepBrands, paginationHtml: repBrandsPagHtml } = window.App.paginate(topBrands, "reports_brands");
    const { items: pagedRepCouriers, paginationHtml: repCouriersPagHtml } = window.App.paginate(fDeliveries, "reports_couriers");
    const { items: pagedRepAssets, paginationHtml: repAssetsPagHtml } = window.App.paginate(fFixedAssets, "reports_assets");
    const { items: pagedRepDamage, paginationHtml: repDamagePagHtml } = window.App.paginate(fDamage, "reports_damage");
    const { items: pagedRepStaff, paginationHtml: repStaffPagHtml } = window.App.paginate(fStaff, "reports_staff_hr");
    const { items: pagedRepLeaves, paginationHtml: repLeavesPagHtml } = window.App.paginate(fStaffLeaves, "reports_staff_leaves");

    container.innerHTML = `
      <div class="card">
        <!-- Main Header -->
        <div class="card-header" style="flex-wrap:wrap; gap:10px;">
          <div>
            <h2 class="card-title">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
              <span>${t("reports")} - ${_txt("Enterprise Analytics Hub", "এন্টারপ্রাইজ রিপোর্টস ও এনালিটিক্স")}</span>
            </h2>
            <div style="font-size:12px; color:var(--text-muted); margin-top:3px;">
              ${_txt("Period:", "সময়কাল:")} <strong style="color:var(--primary);">${rangeDisplay}</strong> 
              ${paymentFilter !== 'all' ? ` | ${_txt("Payment:", "পেমেন্ট:")} <strong>${paymentFilter}</strong>` : ''}
            </div>
          </div>
          <div style="display:flex; gap:6px; align-items:center;">
            <button class="btn btn-sm btn-outline" onclick="App.exportReportsCSV('${subTab}')" title="${_txt('Download Excel/CSV Report', 'এক্সেল বা সিএসভি রিপোর্ট ডাউনলোড')}">
              📥 ${t("export_csv")}
            </button>
            <button class="btn btn-sm btn-primary" onclick="App.printCurrentReport()" title="${_txt('Print Current Report', 'রিপোর্ট প্রিন্ট করুন')}">
              🖨️ ${t("print_report")}
            </button>
          </div>
        </div>

        <!-- Comprehensive Report Tabs, Date & Payment Filter Toolbar -->
        <div style="background:var(--bg-surface-alt); padding:12px; border-radius:10px; margin-bottom:16px; border:1px solid var(--border-color); display:flex; flex-direction:column; gap:10px;">
          ${(() => {
            window.App.registerMsHandler("reportsDateMs", (vals) => {
              if (vals && vals[0]) window.App.setReportsDateRange(vals[0]);
            });
            const repItems = [
              { value: "overview", icon: "📊", label: _txt("Overview & P&L", "লাভ-ক্ষতি ও সারসংক্ষেপ") },
              { value: "sales", icon: "🛒", label: _txt("Sales Report", "বিক্রয় রিপোর্ট"), count: fSales.length },
              { value: "purchases", icon: "📥", label: _txt("Purchases", "ক্রয় রিপোর্ট"), count: fPurchases.length },
              { value: "expenses", icon: "💸", label: _txt("Expenses & Income", "খরচ ও আয়") },
              { value: "customer_due", icon: "👥", label: _txt("Customer Due", "কাস্টমার বকেয়া"), count: customersWithDue.length },
              { value: "products", icon: "📦", label: _txt("Products Analysis", "পণ্য বিশ্লেষণ"), count: topProducts.length },
              { value: "categories_brands", icon: "🏷️", label: _txt("Categories & Brands", "ক্যাটাগরি ও ব্র্যান্ড") },
              { value: "couriers", icon: "🚚", label: _txt("Courier & COD", "কুরিয়ার ও সিওডি") },
              { value: "damage", icon: "⚠️", label: _txt("Damage & Write-off", "ড্যামেজ লোকসান"), count: fDamage.length },
              { value: "assets", icon: "🏢", label: _txt("Fixed Assets", "স্থায়ী সম্পদ"), count: fFixedAssets.length },
              { value: "staff_hr", icon: "👔", label: _txt("HR & Leaves", "স্টাফ পে-রোল"), count: fStaff.length },
              { value: "vat_ledger", icon: "🧾", label: _txt("VAT & Tax", "ভ্যাট ও ট্যাক্স") },
            ];
            const dateItems = [
              { value: "today", label: _txt("Today", "আজ") },
              { value: "yesterday", label: _txt("Yesterday", "গতকাল") },
              { value: "last_7", label: _txt("Last 7 Days", "গত ৭ দিন") },
              { value: "this_month", label: _txt("This Month", "চলতি মাস") },
              { value: "last_month", label: _txt("Last Month", "গত মাস") },
              { value: "this_year", label: _txt("This Year", "চলতি বছর") },
              { value: "all", label: _txt("All Time", "সব সময়") },
              { value: "custom", label: _txt("Custom Range", "কাস্টম তারিখ") },
            ];
            return `
              ${window.App.buildTabsHtml({
                ariaLabel: _txt("Report Sections", "রিপোর্ট বিভাগসমূহ"),
                active: selectedSubTabs[0] || subTab || "overview",
                onSelectExpr: "App.setReportsSubTab",
                compact: true,
                items: repItems
              })}
              <div class="smp-ms-toolbar" style="grid-template-columns:repeat(auto-fit, minmax(185px, 1fr));">
                ${window.App.buildMultiSelectHtml({
                  id: "reportsDateMs",
                  ariaLabel: _txt("Date Range", "তারিখ সীমা"),
                  labelPrefix: _txt("Period:", "সময়:"),
                  selected: [range],
                  items: dateItems,
                  singleMode: true,
                  compact: true
                })}
                <select id="repPaymentFilter" class="form-control" aria-label="${_txt("Payment Method", "পেমেন্ট মাধ্যম")}" style="width:100%; height:36px; font-size:12px; font-weight:700;" onchange="App.setReportsPaymentFilter(this.value)">
                  <option value="all" ${paymentFilter === 'all' ? 'selected' : ''}>${_txt("All Payments", "সকল পেমেন্ট")}</option>
                  <option value="Cash" ${paymentFilter === 'Cash' ? 'selected' : ''}>${_txt("Cash", "ক্যাশ টাকা (Cash)")}</option>
                  <option value="MFS" ${paymentFilter === 'MFS' ? 'selected' : ''}>${_txt("MFS", "মোবাইল ব্যাংকিং (MFS)")}</option>
                  <option value="Bank" ${paymentFilter === 'Bank' ? 'selected' : ''}>${_txt("Bank", "ব্যাংক")}</option>
                  <option value="Card" ${paymentFilter === 'Card' ? 'selected' : ''}>${_txt("Card", "কার্ড")}</option>
                </select>
              </div>
            `;
          })()}

          <!-- Custom Date Input Fields Row -->
          <div style="display:${range === 'custom' ? 'flex' : 'none'}; flex-wrap:wrap; gap:10px; align-items:center; padding-top:2px;">
            <div style="display:flex; align-items:center; gap:6px;">
              <span style="font-size:12px; font-weight:600;">${_txt("Start:", "শুরু:")}</span>
              <input type="date" id="repCustomStart" class="form-control" style="width:145px; height:32px; font-size:12px;" value="${customStart}" />
            </div>
            <div style="display:flex; align-items:center; gap:6px;">
              <span style="font-size:12px; font-weight:600;">${_txt("End:", "শেষ:")}</span>
              <input type="date" id="repCustomEnd" class="form-control" style="width:145px; height:32px; font-size:12px;" value="${customEnd}" />
            </div>
            <button class="btn btn-sm btn-primary" style="height:32px; padding:0 14px;" onclick="App.applyCustomReportsFilter()">
              🔍 ${_txt("Apply Filter", "ফিল্টার প্রয়োগ")}
            </button>
          </div>
        </div>

        <!-- ==================== SUB-TAB 1: OVERVIEW & P&L ==================== -->
        ${hasSub('overview') ? `
          ${showMultiRepHdr ? window.App.msSectionHeader(_txt("Overview & P&L", "লাভ-ক্ষতি ও সারসংক্ষেপ")) : ""}
          <!-- 4 Primary Stat Cards in 2x2 Grid -->
          <div class="product-kpi-grid" style="margin-bottom:14px;">
            <div class="product-kpi-card" style="border-left: 4px solid var(--primary);">
              <div class="product-kpi-label">💳 ${_txt("GROSS REVENUE", "মোট বিক্রি")}</div>
              <div class="product-kpi-val" style="color:var(--primary); font-family:monospace; font-size:16px;">${formatMoney(totalRevenue)}</div>
              <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${fSales.length} ${_txt("Sales Invoices", "টি বিক্রয় ইনভয়েস")}</div>
            </div>
            <div class="product-kpi-card" style="border-left: 4px solid #64748b;">
              <div class="product-kpi-label">📦 ${_txt("COST OF GOODS (COGS)", "পণ্যের ক্রয়মূল্য")}</div>
              <div class="product-kpi-val" style="color:#64748b; font-family:monospace; font-size:16px;">${formatMoney(totalCOGS)}</div>
              <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${_txt("Cost of sold goods", "পণ্যের আসল কেনা খরচ")}</div>
            </div>
            <div class="product-kpi-card" style="border-left: 4px solid var(--primary);">
              <div class="product-kpi-label">📊 ${_txt("GROSS PROFIT", "ব্যবসায়িক মোট লাভ")}</div>
              <div class="product-kpi-val" style="color:var(--primary); font-family:monospace; font-size:16px;">${formatMoney(grossProfit)}</div>
              <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${_txt("Gross Margin:", "মার্জিন:")} <strong style="color:var(--primary);">${grossMargin}%</strong></div>
            </div>
            <div class="product-kpi-card" style="border-left: 4px solid ${netProfit >= 0 ? 'var(--success)' : 'var(--danger)'};">
              <div class="product-kpi-label">🏆 ${_txt("NET PROFIT", "চূড়ান্ত নিট লাভ")}</div>
              <div class="product-kpi-val" style="color:${netProfit >= 0 ? 'var(--success)' : 'var(--danger)'}; font-family:monospace; font-size:16px;">${formatMoney(netProfit)}</div>
              <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${_txt("Net Margin:", "নিট মার্জিন:")} <strong style="color:${netProfit >= 0 ? 'var(--success)' : 'var(--danger)'};">${netMargin}%</strong></div>
            </div>
          </div>

          <!-- Secondary Cash Flow Highlights in 2x2 Grid -->
          <div class="product-kpi-grid" style="margin-bottom:14px;">
            <div class="product-kpi-card" style="border-left: 4px solid #10b981;">
              <div class="product-kpi-label">💵 ${_txt("Collected Cash / Payments", "আদায়কৃত নগদ / পেমেন্ট")}</div>
              <div class="product-kpi-val" style="color:#10b981; font-family:monospace; font-size:15px;">${formatMoney(totalCashCollected)}</div>
              <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${_txt("Cash inflow from sales", "বিক্রি থেকে প্রাপ্ত নগদ")}</div>
            </div>
            <div class="product-kpi-card" style="border-left: 4px solid #f97316;">
              <div class="product-kpi-label">👥 ${_txt("New Due Extended", "নতুন বাকি দেওয়া হয়েছে")}</div>
              <div class="product-kpi-val" style="color:#f97316; font-family:monospace; font-size:15px;">${formatMoney(totalDueGiven)}</div>
              <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${_txt("Receivable from customers", "কাস্টমার বকেয়া")}</div>
            </div>
            <div class="product-kpi-card" style="border-left: 4px solid var(--danger);">
              <div class="product-kpi-label">⚡ ${_txt("Operating Expenses", "দোকানের খরচ")}</div>
              <div class="product-kpi-val" style="color:var(--danger); font-family:monospace; font-size:15px;">${formatMoney(totalExpense)}</div>
              <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${fExpenses.length} ${_txt("entries", "টি খরচ")}</div>
            </div>
            <div class="product-kpi-card" style="border-left: 4px solid #475569;">
              <div class="product-kpi-label">🚚 ${_txt("Inventory Purchases", "মোট মালামাল ক্রয়")}</div>
              <div class="product-kpi-val" style="color:#475569; font-family:monospace; font-size:15px;">${formatMoney(totalPurchasesCost)}</div>
              <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${fPurchases.length} ${_txt("purchase invoices", "টি চালান")}</div>
            </div>
          </div>

          <!-- P&L Statement Visual Card -->
          <div class="card" style="background:var(--bg-surface-alt); margin-bottom:16px; border:1px solid var(--border-color); border-radius:12px; padding:14px;">
            <h3 style="font-size:14px; font-weight:700; margin-bottom:12px; display:flex; align-items:center; gap:6px;">
              <span>📋</span>
              <span>${_txt("Income Statement (Profit & Loss)", "লাভ-ক্ষতির পূর্ণাঙ্গ বিবরণী")}</span>
            </h3>
            <div class="table-container" style="border:none;">
              <table style="width:100%; border-collapse:collapse;">
                <tbody>
                  <tr style="border-bottom:1px solid var(--border-color);">
                    <td style="padding:8px 10px; font-weight:700;">(+) ${_txt("Gross Sales Revenue", "মোট বিক্রয় রাজস্ব")}</td>
                    <td style="padding:8px 10px; text-align:right; font-weight:700; color:var(--primary); font-family:monospace; font-size:14px;">${formatMoney(totalRevenue)}</td>
                  </tr>
                  ${totalSalesReturns > 0 ? `
                  <tr style="border-bottom:1px solid var(--border-color); background:rgba(239,68,68,0.04);">
                    <td style="padding:8px 10px; font-weight:600; color:var(--danger);">(-) ${_txt("Sales Returns & Refunds", "বিক্রয় ফেরত ও রিফান্ড")}</td>
                    <td style="padding:8px 10px; text-align:right; font-weight:700; color:var(--danger); font-family:monospace; font-size:13.5px;">- ${formatMoney(totalSalesReturns)}</td>
                  </tr>
                  <tr style="border-bottom:1px solid var(--border-color); background:rgba(15, 118, 110, 0.03);">
                    <td style="padding:8px 10px; font-weight:700; color:var(--text-main);">(=) ${_txt("Net Sales Revenue", "প্রকৃত নিট বিক্রয় রাজস্ব")}</td>
                    <td style="padding:8px 10px; text-align:right; font-weight:700; color:var(--text-main); font-family:monospace; font-size:14px;">${formatMoney(netRevenue)}</td>
                  </tr>
                  ` : ''}
                  <tr style="border-bottom:1px solid var(--border-color);">
                    <td style="padding:8px 10px; font-weight:600; color:var(--text-muted);">(-) ${_txt("Cost of Goods Sold (COGS)", "বিক্রিত পণ্যের আসল ক্রয়মূল্য")}</td>
                    <td style="padding:8px 10px; text-align:right; font-weight:600; color:var(--text-muted); font-family:monospace; font-size:13.5px;">- ${formatMoney(adjustedCOGS)}</td>
                  </tr>
                  <tr style="border-bottom:1px solid var(--border-color); background:rgba(15, 118, 110, 0.06);">
                    <td style="padding:8px 10px; font-weight:700; color:var(--primary);">(=) ${_txt("Gross Profit", "মোট ব্যবসায়িক লাভ")}</td>
                    <td style="padding:8px 10px; text-align:right; font-weight:700; color:var(--primary); font-family:monospace; font-size:14px;">${formatMoney(grossProfit)} <span style="font-size:11px; font-weight:normal;">(${grossMargin}%)</span></td>
                  </tr>
                  <tr style="border-bottom:1px solid var(--border-color);">
                    <td style="padding:8px 10px; font-weight:600; color:var(--danger);">(-) ${_txt("Operating Expenses", "দোকানের যাবতীয় খরচ")}</td>
                    <td style="padding:8px 10px; text-align:right; font-weight:600; color:var(--danger); font-family:monospace; font-size:13.5px;">- ${formatMoney(totalExpense)}</td>
                  </tr>
                  <tr style="border-bottom:1px solid var(--border-color);">
                    <td style="padding:8px 10px; font-weight:600; color:var(--success);">(+) ${_txt("Other Income", "অন্যান্য আয়")}</td>
                    <td style="padding:8px 10px; text-align:right; font-weight:600; color:var(--success); font-family:monospace; font-size:13.5px;">+ ${formatMoney(totalOtherIncome)}</td>
                  </tr>
                  <tr style="background:var(--bg-surface); border-top:2px solid var(--border-color);">
                    <td style="padding:10px; font-size:15px; font-weight:700;">(=) ${_txt("Net Profit / Loss", "চূড়ান্ত নিট লাভ / ক্ষতি")}</td>
                    <td style="padding:10px; text-align:right; font-size:17px; font-weight:700; color:${netProfit >= 0 ? 'var(--success)' : 'var(--danger)'}; font-family:monospace;">
                      ${formatMoney(netProfit)} <span style="font-size:12px; font-weight:700;">(${netMargin}%)</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Top Products & Payment Methods Grid -->
          <div class="grid-2">
            <div>
              <h3 style="font-size:14px; font-weight:700; margin-bottom:10px;">🏆 ${_txt("Top Selling Products", "সর্বোচ্চ বিক্রিত পণ্য")}</h3>
              ${topProducts.length === 0 ? `
                <div class="empty-state" style="padding:16px;"><p>${_txt("No sales recorded", "কোনো পণ্যের বিক্রি রেকর্ড নেই")}</p></div>
              ` : `
                <div class="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>${t("product")}</th>
                        <th style="text-align:center;">${_txt("Qty", "পরিমাণ")}</th>
                        <th style="text-align:right;">${_txt("Sales", "মোট বিক্রি")}</th>
                        <th style="text-align:right;">${_txt("Profit", "লাভ")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${topProducts.slice(0, 6).map(tp => `
                        <tr>
                          <td style="font-weight:700;">${escapeHtml(tp.name)}</td>
                          <td style="text-align:center;">${tp.qty} ${tp.unit}</td>
                          <td style="text-align:right; font-weight:700;">${formatMoney(tp.revenue)}</td>
                          <td style="text-align:right; color:var(--success); font-weight:700;">${formatMoney(tp.profit)}</td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>
              `}
            </div>

            <div>
              <h3 style="font-size:14px; font-weight:700; margin-bottom:10px;">💳 ${_txt("Collections by Payment Method", "পেমেন্ট মাধ্যম ভিত্তিক আদায়")}</h3>
              <div class="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>${_txt("Payment Method", "পেমেন্ট মাধ্যম")}</th>
                      <th style="text-align:right;">${_txt("Collected Amount", "আদায়কৃত অর্থ")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${Object.keys(payMethodMap).length === 0 ? `
                      <tr><td colspan="2" style="text-align:center; color:var(--text-muted);">${_txt("No payment records", "কোনো পেমেন্ট তথ্য নেই")}</td></tr>
                    ` : Object.entries(payMethodMap).map(([m, amt]) => `
                      <tr>
                        <td style="font-weight:700;">${m}</td>
                        <td style="text-align:right; font-weight:700; color:var(--primary); font-family:monospace;">${formatMoney(amt)}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ` : ''}

        <!-- ==================== SUB-TAB 2: SALES REPORT ==================== -->
        ${hasSub('sales') ? `
          ${showMultiRepHdr ? window.App.msSectionHeader(_txt("Sales Report", "বিক্রয় রিপোর্ট"), `${fSales.length}`) : ""}
          <div style="background:var(--bg-surface-alt); padding:10px 14px; border-radius:8px; border:1px solid var(--border-color); margin-bottom:12px; display:flex; flex-wrap:wrap; justify-content:space-between; gap:10px; font-size:13px; font-weight:700;">
            <div>${_txt("Total Invoices:", "মোট ইনভয়েস:")} <span class="c-primary">${fSales.length}</span></div>
            <div>${_txt("Total Sales:", "মোট বিক্রি:")} <span class="c-primary">${formatMoney(totalRevenue)}</span></div>
            <div>${_txt("Discount:", "ছাড়:")} <span>${formatMoney(totalDiscountGiven)}</span></div>
            <div>${_txt("Collected:", "আদায়:")} <span style="color:var(--success);">${formatMoney(totalCashCollected)}</span></div>
            <div>${_txt("Due:", "বাকি:")} <span style="color:var(--danger);">${formatMoney(totalDueGiven)}</span></div>
          </div>

          ${fSales.length === 0 ? `
            <div class="empty-state" style="padding:24px;"><p>${_txt("No sales invoices found for this period", "এই সময়কালে কোনো বিক্রয় চালান পাওয়া যায়নি")}</p></div>
          ` : `
            <div class="responsive-desktop-table table-container">
              <table>
                <thead>
                  <tr>
                    <th>${t("invoice_no")}</th>
                    <th>${_txt("Date & Time", "তারিখ ও সময়")}</th>
                    <th>${t("customer")}</th>
                    <th style="text-align:center;">${_txt("Items", "আইটেম")}</th>
                    <th>${t("payment_method")}</th>
                    <th style="text-align:right;">${t("total")}</th>
                    <th style="text-align:right;">${t("paid")}</th>
                    <th style="text-align:right;">${t("due")}</th>
                    <th style="text-align:right;">${_txt("Profit", "লাভ")}</th>
                    <th style="text-align:right;">${_txt("Receipt", "রসিদ")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedRepSales.map(s => `
                    <tr>
                      <td style="font-weight:700; color:var(--primary);">
                        <a href="javascript:void(0)" onclick="App.viewInvoiceByNo('${s.invoiceNo || s.id}')" style="text-decoration:underline;">
                          ${s.invoiceNo || s.id}
                        </a>
                      </td>
                      <td style="font-size:12px;">${formatDate(s.createdAt || s.date)} ${formatTime(s.createdAt || s.date)}</td>
                      <td style="font-weight:600;">${s.customerName || t("walk_in_customer")}</td>
                      <td style="text-align:center;">${s.items ? s.items.length : 1}</td>
                      <td><span class="stat-badge bg-primary-lt c-primary">${s.paymentMethod || "Cash"}</span></td>
                      <td style="text-align:right; font-weight:700;">${formatMoney(s.grandTotal)}</td>
                      <td style="text-align:right; color:var(--success); font-weight:700;">${formatMoney(s.paidAmount)}</td>
                      <td style="text-align:right; font-weight:700; color:${(parseFloat(s.dueAmount) || 0) > 0 ? 'var(--danger)' : 'var(--text-muted)'};">
                        ${formatMoney(s.dueAmount || 0)}
                      </td>
                      <td style="text-align:right; color:var(--success); font-weight:700;">${formatMoney(s._calculatedProfit || 0)}</td>
                      <td style="text-align:right;">
                        <button class="btn btn-xs btn-outline" onclick="App.viewInvoiceByNo('${s.invoiceNo || s.id}')">${_txt("Receipt", "রসিদ")}</button>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>

            <!-- Enhanced Mobile Sales List -->
            <div class="responsive-mobile-list" style="gap:10px;">
              ${pagedRepSales.map(s => `
                <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);" onclick="App.viewInvoiceByNo('${s.invoiceNo || s.id}')">
                  <div class="amc-header" style="align-items:flex-start; margin-bottom:8px;">
                    <div class="amc-header-left" style="gap:10px;">
                      <div class="amc-icon" style="width:44px; height:44px; border-radius:10px; background:var(--primary-lt); color:var(--primary); font-size:20px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                        🧾
                      </div>
                      <div class="amc-title-box" style="min-width:0;">
                        <div class="amc-title" style="font-size:14.5px; font-weight:700; color:var(--primary); margin-bottom:2px;">#${s.invoiceNo || s.id}</div>
                        <div class="amc-subtitle" style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                          <span style="font-weight:700; color:var(--text-main);">${s.customerName || t("walk_in_customer")}</span>
                          <span>•</span>
                          <span>${formatDate(s.createdAt || s.date)}</span>
                        </div>
                      </div>
                    </div>
                    <span class="stat-badge bg-primary-lt c-primary" style="font-size:10.5px;">${s.paymentMethod || "Cash"}</span>
                  </div>

                  <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:6px; margin-bottom:6px;">
                    <div style="background:var(--bg-surface-alt); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                      <div style="font-size:10.5px; color:var(--text-muted);">${_txt("Total Sales", "মোট বিক্রি")}</div>
                      <div style="font-size:15px; font-weight:700; color:var(--primary); font-family:monospace;">${formatMoney(s.grandTotal)}</div>
                    </div>
                    <div style="background:var(--bg-surface-alt); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                      <div style="font-size:10.5px; color:var(--text-muted);">${_txt("Profit", "অর্জিত লাভ")}</div>
                      <div style="font-size:15px; font-weight:700; color:var(--success); font-family:monospace;">${formatMoney(s._calculatedProfit || 0)}</div>
                    </div>
                  </div>

                  <div class="product-mobile-card-actions" style="grid-template-columns:1fr; gap:6px;">
                    <button type="button" class="product-quick-btn" style="background:var(--primary-lt); color:var(--primary);" onclick="event.stopPropagation(); App.viewInvoiceByNo('${s.invoiceNo || s.id}')">
                      📄 ${_txt("View Invoice Receipt", "চালানের পূর্ণাঙ্গ রসিদ")}
                    </button>
                  </div>
                </div>
              `).join("")}
            </div>
            <div style="margin-top:12px;">${repSalesPagHtml}</div>
          `}
        ` : ''}

        <!-- ==================== SUB-TAB 3: PURCHASES REPORT ==================== -->
        ${hasSub('purchases') ? `
          ${showMultiRepHdr ? window.App.msSectionHeader(_txt("Purchases Report", "ক্রয় রিপোর্ট"), `${fPurchases.length}`) : ""}
          <div style="background:var(--bg-surface-alt); padding:10px 14px; border-radius:8px; border:1px solid var(--border-color); margin-bottom:12px; display:flex; flex-wrap:wrap; justify-content:space-between; gap:10px; font-size:13px; font-weight:700;">
            <div>${_txt("Total Invoices:", "মোট ক্রয় চালান:")} <span class="c-primary">${fPurchases.length}</span></div>
            <div>${_txt("Total Purchases:", "মোট ক্রয়মূল্য:")} <span class="c-primary">${formatMoney(totalPurchasesCost)}</span></div>
            <div>${_txt("Paid:", "পরিশোধ:")} <span style="color:var(--success);">${formatMoney(totalPurchasesPaid)}</span></div>
            <div>${_txt("Payable Due:", "দেনা / বাকি:")} <span style="color:var(--danger);">${formatMoney(totalPurchasesDue)}</span></div>
          </div>

          ${fPurchases.length === 0 ? `
            <div class="empty-state" style="padding:24px;"><p>${_txt("No purchase records found for this period", "এই সময়কালে কোনো ক্রয় চালান পাওয়া যায়নি")}</p></div>
          ` : `
            <div class="responsive-desktop-table table-container">
              <table>
                <thead>
                  <tr>
                    <th>${_txt("Ref #", "চালান #")}</th>
                    <th>${t("date")}</th>
                    <th>${t("supplier")}</th>
                    <th>${t("payment_method")}</th>
                    <th style="text-align:right;">${t("total")}</th>
                    <th style="text-align:right;">${t("paid")}</th>
                    <th style="text-align:right;">${t("due")}</th>
                    <th style="text-align:right;">${_txt("Details", "বিবরণ")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedRepPurchases.map(p => `
                    <tr>
                      <td style="font-weight:700; color:var(--primary);">${p.referenceNo || p.id}</td>
                      <td>${formatDate(p.createdAt)}</td>
                      <td style="font-weight:600;">${escapeHtml(p.supplierName || "-")}</td>
                      <td><span class="stat-badge bg-primary-lt c-primary">${getPaymentMethodLabel(p.paymentMethod)}</span></td>
                      <td style="text-align:right; font-weight:700;">${formatMoney(p.total)}</td>
                      <td style="text-align:right; color:var(--success); font-weight:700;">${formatMoney(p.paid)}</td>
                      <td style="text-align:right; font-weight:700; color:${(parseFloat(p.due) || 0) > 0 ? 'var(--danger)' : 'var(--text-muted)'};">
                        ${formatMoney(p.due || 0)}
                      </td>
                      <td style="text-align:right;">
                        <button class="btn btn-xs btn-outline" onclick="App.viewPurchaseDetails('${p.id}')">${_txt("View", "চালান দেখুন")}</button>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>

            <div class="responsive-mobile-list" style="gap:10px;">
              ${pagedRepPurchases.map(p => `
                <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);" onclick="App.viewPurchaseDetails('${p.id}')">
                  <div class="amc-header" style="align-items:flex-start; margin-bottom:8px;">
                    <div class="amc-header-left" style="gap:10px;">
                      <div class="amc-icon" style="width:44px; height:44px; border-radius:10px; background:var(--primary-lt); color:var(--primary); font-size:20px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                        🚚
                      </div>
                      <div class="amc-title-box" style="min-width:0;">
                        <div class="amc-title" style="font-size:14.5px; font-weight:700; color:var(--primary); margin-bottom:2px;">#${p.referenceNo || p.id}</div>
                        <div class="amc-subtitle" style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                          <span style="font-weight:700; color:var(--text-main);">${p.supplierName || _txt("Supplier", "মহাজন")}</span>
                          <span>•</span>
                          <span>${formatDate(p.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                    <span class="stat-badge bg-primary-lt c-primary" style="font-size:10.5px;">${p.paymentMethod || "Cash"}</span>
                  </div>

                  <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:6px; margin-bottom:6px;">
                    <div style="background:var(--bg-surface-alt); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                      <div style="font-size:10.5px; color:var(--text-muted);">${_txt("Total Purchase", "মোট ক্রয়")}</div>
                      <div style="font-size:15px; font-weight:700; color:var(--primary); font-family:monospace;">${formatMoney(p.total)}</div>
                    </div>
                    <div style="background:var(--bg-surface-alt); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                      <div style="font-size:10.5px; color:var(--text-muted);">${_txt("Payable Due", "মহাজন বাকি")}</div>
                      <div style="font-size:15px; font-weight:700; color:${(parseFloat(p.due)||0)>0 ? 'var(--danger)' : 'var(--success)'}; font-family:monospace;">${formatMoney(p.due || 0)}</div>
                    </div>
                  </div>

                  <div class="product-mobile-card-actions" style="grid-template-columns:1fr; gap:6px;">
                    <button type="button" class="product-quick-btn" style="background:var(--primary-lt); color:var(--primary);" onclick="event.stopPropagation(); App.viewPurchaseDetails('${p.id}')">
                      📄 ${_txt("View Purchase Invoice", "ক্রয় চালানের বিস্তারিত")}
                    </button>
                  </div>
                </div>
              `).join("")}
            </div>
            <div style="margin-top:12px;">${repPurchasesPagHtml}</div>
          `}
        ` : ''}

        <!-- ==================== SUB-TAB 4: EXPENSES & INCOME ==================== -->
        ${hasSub('expenses') ? `
          ${showMultiRepHdr ? window.App.msSectionHeader(_txt("Expenses & Income", "খরচ ও আয়")) : ""}
          <div class="product-kpi-grid" style="margin-bottom:14px;">
            <div class="product-kpi-card" style="border-left: 4px solid var(--danger);">
              <div class="product-kpi-label">💸 ${_txt("Total Expenses", "দোকানের মোট খরচ")}</div>
              <div class="product-kpi-val" style="color:var(--danger); font-family:monospace; font-size:16px;">${formatMoney(totalExpense)}</div>
              <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${fExpenses.length} ${_txt("Expense Records", "টি খরচের ভাউচার")}</div>
            </div>
            <div class="product-kpi-card" style="border-left: 4px solid var(--success);">
              <div class="product-kpi-label">💰 ${_txt("Other Income", "অন্যান্য আয়")}</div>
              <div class="product-kpi-val" style="color:var(--success); font-family:monospace; font-size:16px;">${formatMoney(totalOtherIncome)}</div>
              <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${fIncome.length} ${_txt("Income Records", "টি আয়ের রেকর্ড")}</div>
            </div>
          </div>

          <div class="grid-2">
            <div>
              <h3 style="font-size:14px; font-weight:700; margin-bottom:10px; color:var(--danger);">💸 ${_txt("Expense List", "খরচের তালিকা")}</h3>
              ${fExpenses.length === 0 ? `
                <p style="color:var(--text-muted); font-size:12px;">${_txt("No expense records found", "কোনো খরচের এন্ট্রি নেই")}</p>
              ` : `
                <div class="table-container">
                  <table>
                    <thead>
                      <tr><th>${t("date")}</th><th>${_txt("Category / Desc", "খাত / বিবরণ")}</th><th>${_txt("Method", "পদ্ধতি")}</th><th style="text-align:right;">${t("amount")}</th></tr>
                    </thead>
                    <tbody>
                      ${pagedRepExpenses.map(e => `
                        <tr>
                          <td style="font-size:12px;">${formatDate(e.createdAt || e.date)}</td>
                          <td>
                            <div style="font-weight:700;">${escapeHtml(e.category || "General")}</div>
                            ${e.notes ? `<div style="font-size:11px; color:var(--text-muted);">${escapeHtml(e.notes)}</div>` : ""}
                          </td>
                          <td style="font-size:12px;">${getPaymentMethodLabel(e.paymentMethod)}</td>
                          <td style="text-align:right; font-weight:700; color:var(--danger); font-family:monospace;">${formatMoney(e.amount)}</td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>
                <div style="margin-top:10px;">${repExpensesPagHtml}</div>
              `}
            </div>

            <div>
              <h3 style="font-size:14px; font-weight:700; margin-bottom:10px; color:var(--success);">💰 ${_txt("Other Income List", "অন্যান্য আয়ের তালিকা")}</h3>
              ${fIncome.length === 0 ? `
                <p style="color:var(--text-muted); font-size:12px;">${_txt("No income records found", "কোনো আয়ের এন্ট্রি নেই")}</p>
              ` : `
                <div class="table-container">
                  <table>
                    <thead>
                      <tr><th>${t("date")}</th><th>${_txt("Source / Desc", "উৎস / বিবরণ")}</th><th>${_txt("Method", "পদ্ধতি")}</th><th style="text-align:right;">${t("amount")}</th></tr>
                    </thead>
                    <tbody>
                      ${pagedRepIncome.map(i => `
                        <tr>
                          <td style="font-size:12px;">${formatDate(i.createdAt || i.date)}</td>
                          <td>
                            <div style="font-weight:700;">${i.source || i.category || "General"}</div>
                            ${i.notes ? `<div style="font-size:11px; color:var(--text-muted);">${escapeHtml(i.notes)}</div>` : ""}
                          </td>
                          <td style="font-size:12px;">${getPaymentMethodLabel(i.paymentMethod)}</td>
                          <td style="text-align:right; font-weight:700; color:var(--success); font-family:monospace;">${formatMoney(i.amount)}</td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>
                <div style="margin-top:10px;">${repIncomePagHtml}</div>
              `}
            </div>
          </div>
        ` : ''}

        <!-- ==================== SUB-TAB 5: CUSTOMER DUE ==================== -->
        ${hasSub('customer_due') ? `
          ${showMultiRepHdr ? window.App.msSectionHeader(_txt("Customer Due", "কাস্টমার বকেয়া"), `${customersWithDue.length}`) : ""}
          <div style="background:var(--bg-surface-alt); padding:10px 14px; border-radius:8px; border:1px solid var(--border-color); margin-bottom:12px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <span style="font-size:13px; font-weight:700;">${_txt("Customers with Due:", "বকেয়া কাস্টমার:")}</span>
              <strong style="color:var(--primary); font-size:14px; margin-left:6px;">${customersWithDue.length} ${_txt("Persons", "জন")}</strong>
            </div>
            <div>
              <span style="font-size:13px; font-weight:700;">${_txt("Total Due Balance:", "মোট বকেয়া:")}</span>
              <strong style="color:var(--danger); font-size:16px; margin-left:6px; font-family:monospace;">${formatMoney(totalOutstandingDue)}</strong>
            </div>
          </div>

          ${customersWithDue.length === 0 ? `
            <div class="empty-state" style="padding:24px;"><p>${_txt("No outstanding customer dues 🎉", "কোনো কাস্টমারের বকেয়া নেই 🎉")}</p></div>
          ` : `
            <div class="responsive-desktop-table table-container">
              <table>
                <thead>
                  <tr>
                    <th>${t("customer")}</th>
                    <th>${t("phone")}</th>
                    <th>${_txt("Address", "ঠিকানা")}</th>
                    <th style="text-align:right;">${t("due")}</th>
                    <th style="text-align:right;">${_txt("Actions", "অ্যাকশন")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedRepCustDue.map(c => `
                    <tr>
                      <td style="font-weight:700;" class="customer-name">${escapeHtml(c.name)}</td>
                      <td>${escapeHtml(c.phone || "-")}</td>
                      <td style="font-size:12px; color:var(--text-muted);">${escapeHtml(c.address || "-")}</td>
                      <td style="text-align:right; font-weight:700; color:var(--danger); font-size:14px; font-family:monospace;">
                        ${formatMoney(c.dueBalance)}
                      </td>
                      <td style="text-align:right; white-space:nowrap;">
                        <button class="btn btn-xs btn-primary" onclick="App.openCollectCustomerDueModal('${c.id}')">${_txt("Collect Due", "বাকি আদায়")}</button>
                        <button class="btn btn-xs btn-outline" onclick="App.openCustomerLedgerModal('${c.id}')">${_txt("Ledger", "খতিয়ান")}</button>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>

            <div class="responsive-mobile-list" style="gap:10px;">
              ${pagedRepCustDue.map(c => {
                const dueAmt = parseFloat(c.dueBalance) || 0;
                let cleanPhone = (c.phone || "").replace(/[^0-9+]/g, "");
                if (cleanPhone.startsWith("01")) cleanPhone = "88" + cleanPhone;
                const shopName = window.App?.settings?.shopName || "আমাদের দোকান";
                const waText = encodeURIComponent(`প্রিয় গ্রাহক ${c.name},\n${shopName}-এ আপনার পূর্বের বাকি পাওনা রয়েছে ${formatMoney(dueAmt)}। দ্রুত পরিশোধের বিনীত অনুরোধ জানাচ্ছি। ধন্যবাদ!`);
                const waLink = cleanPhone ? `https://wa.me/${cleanPhone}?text=${waText}` : "#";

                return `
                  <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);">
                    <div class="amc-header" style="align-items:flex-start; margin-bottom:6px;">
                      <div class="amc-header-left" style="gap:10px;">
                        <div class="amc-icon" style="width:44px; height:44px; border-radius:10px; background:var(--danger-lt); color:var(--danger); font-size:20px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                          👤
                        </div>
                        <div class="amc-title-box" style="min-width:0;">
                          <div class="amc-title customer-name" style="font-size:14.5px; font-weight:700; color:var(--text-main); margin-bottom:2px;">${escapeHtml(c.name)}</div>
                          <div class="amc-subtitle" style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                            <span>${c.phone || _txt("No phone", "ফোন নম্বর নেই")}</span>
                            ${c.address ? `<span>•</span><span>${escapeHtml(c.address)}</span>` : ""}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div style="background:var(--danger-lt); border:1px solid rgba(239,68,68,0.25); border-radius:8px; padding:8px 12px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
                      <span style="font-size:12px; font-weight:700; color:var(--danger);">${_txt("Total Due", "মোট বকেয়া পাওনা")}:</span>
                      <span style="font-size:17px; font-weight:700; color:var(--danger); font-family:monospace;">${formatMoney(dueAmt)}</span>
                    </div>

                    <div class="product-mobile-card-actions" style="grid-template-columns:repeat(3, 1fr); gap:6px;">
                      ${cleanPhone ? `
                        <a href="tel:${cleanPhone}" class="product-quick-btn" style="text-align:center; text-decoration:none;">
                          📞 ${_txt("Call", "কল")}
                        </a>
                        <a href="${waLink}" target="_blank" rel="noopener noreferrer" class="product-quick-btn" style="color:#25D366; text-align:center; text-decoration:none;">
                          💬 ${_txt("WhatsApp", "হোয়াটসঅ্যাপ")}
                        </a>
                      ` : `
                        <button type="button" class="product-quick-btn" onclick="App.openCustomerLedgerModal('${c.id}')">
                          📖 ${_txt("Ledger", "খতিয়ান")}
                        </button>
                      `}
                      <button type="button" class="product-quick-btn" style="background:var(--primary-lt); color:var(--primary);" onclick="App.openCollectCustomerDueModal('${c.id}')">
                        💵 ${_txt("Collect", "আদায়")}
                      </button>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
            <div style="margin-top:12px;">${repCustDuePagHtml}</div>
          `}
        ` : ''}

        <!-- ==================== SUB-TAB 6: PRODUCT PERFORMANCE ==================== -->
        ${hasSub('products') ? `
          ${showMultiRepHdr ? window.App.msSectionHeader(_txt("Products Analysis", "পণ্য বিশ্লেষণ"), `${topProducts.length}`) : ""}
          <div style="background:var(--bg-surface-alt); padding:10px 14px; border-radius:8px; border:1px solid var(--border-color); margin-bottom:12px; display:flex; justify-content:space-between; align-items:center;">
            <div>${_txt("Total Distinct Products Sold:", "মোট বিক্রিত ভিন্ন ভিন্ন পণ্য:")} <strong class="c-primary">${topProducts.length} ${_txt("Items", "টি")}</strong></div>
            <div>${_txt("Total Gross Profit:", "মোট অর্জিত গ্রস লাভ:")} <strong class="c-success font-family-mono">${formatMoney(grossProfit)}</strong></div>
          </div>

          ${topProducts.length === 0 ? `
            <div class="empty-state" style="padding:24px;"><p>${_txt("No product sales recorded for this period", "এই সময়কালে কোনো পণ্য বিক্রয় হয়নি")}</p></div>
          ` : `
            <div class="responsive-desktop-table table-container">
              <table>
                <thead>
                  <tr>
                    <th>${t("product")}</th>
                    <th>${t("category")}</th>
                    <th style="text-align:center;">${_txt("Sold Qty", "বিক্রির পরিমাণ")}</th>
                    <th style="text-align:right;">${_txt("Total Sales", "মোট বিক্রয়মূল্য")}</th>
                    <th style="text-align:right;">${_txt("Total Cost", "মোট ক্রয়মূল্য")}</th>
                    <th style="text-align:right;">${_txt("Profit", "অর্জিত লাভ")}</th>
                    <th style="text-align:right;">${_txt("Margin (%)", "মার্জিন (%)")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedRepProducts.map(p => {
                    const margin = p.revenue > 0 ? ((p.profit / p.revenue) * 100).toFixed(1) : "0";
                    return `
                      <tr>
                        <td style="font-weight:700;">${escapeHtml(p.name)}</td>
                        <td><span class="stat-badge bg-primary-lt c-primary">${escapeHtml(p.category)}</span></td>
                        <td style="text-align:center; font-weight:700;">${p.qty} ${p.unit}</td>
                        <td style="text-align:right; font-weight:700; font-family:monospace;">${formatMoney(p.revenue)}</td>
                        <td style="text-align:right; color:var(--text-muted); font-family:monospace;">${formatMoney(p.cost)}</td>
                        <td style="text-align:right; font-weight:700; color:${p.profit >= 0 ? 'var(--success)' : 'var(--danger)'}; font-family:monospace;">
                          ${formatMoney(p.profit)}
                        </td>
                        <td style="text-align:right; font-weight:700; color:var(--primary);">${margin}%</td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>

            <div class="responsive-mobile-list" style="gap:10px;">
              ${pagedRepProducts.map(p => {
                const margin = p.revenue > 0 ? ((p.profit / p.revenue) * 100).toFixed(1) : "0";
                return `
                  <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);">
                    <div class="amc-header" style="align-items:flex-start; margin-bottom:8px;">
                      <div class="amc-header-left" style="gap:10px;">
                        <div class="amc-icon" style="width:44px; height:44px; border-radius:10px; background:var(--bg-surface-alt); border:1px solid var(--border-color); font-size:20px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                          📦
                        </div>
                        <div class="amc-title-box" style="min-width:0;">
                          <div class="amc-title" style="font-size:14.5px; font-weight:700; color:var(--text-main); margin-bottom:2px;">${escapeHtml(p.name)}</div>
                          <div class="amc-subtitle" style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                            <span class="stat-badge bg-primary-lt c-primary" style="font-size:10px; padding:1px 6px;">${escapeHtml(p.category)}</span>
                            <span>•</span>
                            <span>${_txt("Sold", "বিক্রি")}: <strong>${p.qty} ${p.unit}</strong></span>
                          </div>
                        </div>
                      </div>
                      <span class="stat-badge bg-success-lt c-success" style="font-size:11px; font-weight:700;">+${margin}%</span>
                    </div>

                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:6px;">
                      <div style="background:var(--bg-surface-alt); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                        <div style="font-size:10.5px; color:var(--text-muted);">${_txt("Total Sales", "মোট বিক্রি")}</div>
                        <div style="font-size:15px; font-weight:700; color:var(--primary); font-family:monospace;">${formatMoney(p.revenue)}</div>
                      </div>
                      <div style="background:var(--bg-surface-alt); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                        <div style="font-size:10.5px; color:var(--text-muted);">${_txt("Net Profit", "অর্জিত নিট লাভ")}</div>
                        <div style="font-size:15px; font-weight:700; color:${p.profit >= 0 ? 'var(--success)' : 'var(--danger)'}; font-family:monospace;">${formatMoney(p.profit)}</div>
                      </div>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
            <div style="margin-top:12px;">${repProductsPagHtml}</div>
          `}
        ` : ''}

        <!-- ==================== SUB-TAB 7: CATEGORIES & BRANDS ==================== -->
        ${hasSub('categories_brands') ? `
          ${showMultiRepHdr ? window.App.msSectionHeader(_txt("Categories & Brands", "ক্যাটাগরি ও ব্র্যান্ড")) : ""}
          <div class="grid-2" style="margin-bottom:16px;">
            <div>
              <h3 style="font-size:14px; font-weight:700; margin-bottom:10px; display:flex; align-items:center; gap:6px;">
                <span>📂</span>
                <span>${_txt("Category Sales Performance", "ক্যাটাগরি ভিত্তিক বিক্রয় বিশ্লেষণ")}</span>
              </h3>
              ${topCategories.length === 0 ? `
                <div class="empty-state" style="padding:16px;"><p>${_txt("No sales recorded per category", "ক্যাটাগরি বিক্রির ডেটা নেই")}</p></div>
              ` : `
                <div class="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>${_txt("Category", "ক্যাটাগরি")}</th>
                        <th style="text-align:center;">${_txt("Qty Sold", "বিক্রি")}</th>
                        <th style="text-align:right;">${_txt("Sales", "মোট বিক্রি")}</th>
                        <th style="text-align:right;">${_txt("Profit", "লাভ")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${pagedRepCategories.map(c => `
                        <tr>
                          <td style="font-weight:700;">${escapeHtml(c.name)}</td>
                          <td style="text-align:center;">${c.qty}</td>
                          <td style="text-align:right; font-weight:700;">${formatMoney(c.revenue)}</td>
                          <td style="text-align:right; color:var(--success); font-weight:700;">${formatMoney(c.profit)}</td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>
                <div style="margin-top:10px;">${repCategoriesPagHtml}</div>
              `}
            </div>

            <div>
              <h3 style="font-size:14px; font-weight:700; margin-bottom:10px; display:flex; align-items:center; gap:6px;">
                <span>🏷️</span>
                <span>${_txt("Brand Sales Performance", "ব্র্যান্ড ভিত্তিক বিক্রয় বিশ্লেষণ")}</span>
              </h3>
              ${topBrands.length === 0 ? `
                <div class="empty-state" style="padding:16px;"><p>${_txt("No sales recorded per brand", "ব্র্যান্ড বিক্রির ডেটা নেই")}</p></div>
              ` : `
                <div class="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>${_txt("Brand", "ব্র্যান্ড")}</th>
                        <th style="text-align:center;">${_txt("Qty Sold", "বিক্রি")}</th>
                        <th style="text-align:right;">${_txt("Sales", "মোট বিক্রি")}</th>
                        <th style="text-align:right;">${_txt("Profit", "লাভ")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${pagedRepBrands.map(b => `
                        <tr>
                          <td style="font-weight:700;">${escapeHtml(b.name)}</td>
                          <td style="text-align:center;">${b.qty}</td>
                          <td style="text-align:right; font-weight:700;">${formatMoney(b.revenue)}</td>
                          <td style="text-align:right; color:var(--success); font-weight:700;">${formatMoney(b.profit)}</td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>
                <div style="margin-top:10px;">${repBrandsPagHtml}</div>
              `}
            </div>
          </div>
        ` : ''}

        <!-- ==================== SUB-TAB 8: COURIERS & COD ==================== -->
        ${hasSub('couriers') ? `
          ${showMultiRepHdr ? window.App.msSectionHeader(_txt("Courier & COD", "কুরিয়ার ও সিওডি")) : ""}
          <div class="product-kpi-grid" style="margin-bottom:14px;">
            <div class="product-kpi-card" style="border-left: 4px solid var(--primary);">
              <div class="product-kpi-label">🚚 ${_txt("COURIER SHIPMENTS", "মোট কুরিয়ার পার্সেল")}</div>
              <div class="product-kpi-val" style="color:var(--primary); font-family:monospace; font-size:16px;">${fDeliveries.length} ${_txt("Parcels", "টি পার্সেল")}</div>
            </div>
            <div class="product-kpi-card" style="border-left: 4px solid #16a34a;">
              <div class="product-kpi-label">💵 ${_txt("TOTAL COD AMOUNT", "মোট সিওডি সংগৃহীত")}</div>
              <div class="product-kpi-val" style="color:#16a34a; font-family:monospace; font-size:16px;">${formatMoney(totalCourierCOD)}</div>
            </div>
            <div class="product-kpi-card" style="border-left: 4px solid #f59e0b;">
              <div class="product-kpi-label">💳 ${_txt("DELIVERY CHARGES", "মোট কুরিয়ার চার্জ")}</div>
              <div class="product-kpi-val" style="color:#f59e0b; font-family:monospace; font-size:16px;">${formatMoney(totalCourierFees)}</div>
            </div>
          </div>

          ${fDeliveries.length === 0 ? `
            <div class="empty-state" style="padding:24px;"><p>${_txt("No courier delivery records for this period", "এই সময়কালে কোনো কুরিয়ার চালানের রেকর্ড নেই")}</p></div>
          ` : `
            <div class="responsive-desktop-table table-container">
              <table>
                <thead>
                  <tr>
                    <th>${_txt("Courier Partner", "কুরিয়ার পার্টনার")}</th>
                    <th>${_txt("Tracking / Invoice", "ট্র্যাকিং / ইনভয়েস")}</th>
                    <th>${_txt("Date", "তারিখ")}</th>
                    <th style="text-align:right;">${_txt("COD Amount", "সিওডি বকেয়া")}</th>
                    <th style="text-align:right;">${_txt("Delivery Charge", "কুরিয়ার ফি")}</th>
                    <th>${_txt("Status", "স্ট্যাটাস")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedRepCouriers.map(d => `
                    <tr>
                      <td style="font-weight:700; color:var(--primary);">${d.courierName || d.partnerName || "General Courier"}</td>
                      <td style="font-family:monospace;">${d.trackingNo || d.invoiceNo || d.id}</td>
                      <td style="font-size:12px;">${formatDate(d.createdAt || d.date)}</td>
                      <td style="text-align:right; font-weight:700; font-family:monospace; color:var(--primary);">${formatMoney(d.codAmount || 0)}</td>
                      <td style="text-align:right; font-family:monospace;">${formatMoney(d.deliveryFee || 0)}</td>
                      <td><span class="stat-badge bg-primary-lt c-primary">${d.status || "Shipped"}</span></td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:12px;">${repCouriersPagHtml}</div>
          `}
        ` : ''}

        <!-- ==================== SUB-TAB 9: FIXED ASSETS ==================== -->
        ${hasSub('assets') ? `
          ${showMultiRepHdr ? window.App.msSectionHeader(_txt("Fixed Assets", "স্থায়ী সম্পদ"), `${fFixedAssets.length}`) : ""}
          <div class="product-kpi-grid" style="margin-bottom:14px;">
            <div class="product-kpi-card" style="border-left: 4px solid var(--primary);">
              <div class="product-kpi-label">🏢 ${_txt("TOTAL ASSETS", "মোট স্থায়ী সম্পদ")}</div>
              <div class="product-kpi-val" style="color:var(--primary); font-family:monospace; font-size:16px;">${fFixedAssets.length} ${_txt("Items", "টি সম্পদ")}</div>
            </div>
            <div class="product-kpi-card" style="border-left: 4px solid var(--primary);">
              <div class="product-kpi-label">💰 ${_txt("ORIGINAL COST", "মূল কেনা দাম")}</div>
              <div class="product-kpi-val" style="color:var(--primary); font-family:monospace; font-size:16px;">${formatMoney(totalAssetOriginalCost)}</div>
            </div>
            <div class="product-kpi-card" style="border-left: 4px solid #16a34a;">
              <div class="product-kpi-label">📈 ${_txt("CURRENT VALUATION", "বর্তমান আনুমানিক মূল্য")}</div>
              <div class="product-kpi-val" style="color:#16a34a; font-family:monospace; font-size:16px;">${formatMoney(totalAssetCurrentVal)}</div>
            </div>
          </div>

          ${fFixedAssets.length === 0 ? `
            <div class="empty-state" style="padding:24px;"><p>${_txt("No fixed assets recorded in system", "কোনো স্থায়ী সম্পদ নথিভুক্ত নেই")}</p></div>
          ` : `
            <div class="responsive-desktop-table table-container">
              <table>
                <thead>
                  <tr>
                    <th>${_txt("Asset Name", "সম্পদের নাম")}</th>
                    <th>${_txt("Category", "ক্যাটাগরি")}</th>
                    <th>${_txt("Purchase Date", "ক্রয়ের তারিখ")}</th>
                    <th style="text-align:right;">${_txt("Original Cost", "মূল কেনা দাম")}</th>
                    <th style="text-align:right;">${_txt("Current Valuation", "বর্তমান মূল্য")}</th>
                    <th>${_txt("Status", "অবস্থা")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedRepAssets.map(a => `
                    <tr>
                      <td style="font-weight:700;">${a.assetName || a.name}</td>
                      <td><span class="stat-badge bg-primary-lt c-primary">${escapeHtml(a.category || "Equipment")}</span></td>
                      <td style="font-size:12px;">${formatDate(a.purchaseDate || a.createdAt)}</td>
                      <td style="text-align:right; font-weight:700; font-family:monospace;">${formatMoney(a.purchaseValue || a.value || a.cost || 0)}</td>
                      <td style="text-align:right; font-weight:700; color:var(--success); font-family:monospace;">${formatMoney(a.currentValue !== undefined ? a.currentValue : (a.purchaseValue || a.cost || 0))}</td>
                      <td><span class="stat-badge bg-success-lt c-success">${a.status || "Active"}</span></td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:12px;">${repAssetsPagHtml}</div>
          `}
        ` : ''}

        <!-- ==================== SUB-TAB 10: DAMAGE & LOSS ==================== -->
        ${hasSub('damage') ? `
          ${showMultiRepHdr ? window.App.msSectionHeader(_txt("Damage & Write-off", "ড্যামেজ লোকসান"), `${fDamage.length}`) : ""}
          <div class="product-kpi-grid" style="margin-bottom:14px;">
            <div class="product-kpi-card" style="border-left: 4px solid var(--danger);">
              <div class="product-kpi-label">⚠️ ${_txt("TOTAL INCIDENTS", "মোট ড্যামেজ ঘটনা")}</div>
              <div class="product-kpi-val" style="color:var(--danger); font-family:monospace; font-size:16px;">${fDamage.length} ${_txt("Items", "টি আইটেম")}</div>
            </div>
            <div class="product-kpi-card" style="border-left: 4px solid var(--danger);">
              <div class="product-kpi-label">💸 ${_txt("TOTAL FINANCIAL LOSS", "মোট আর্থিক লোকসান")}</div>
              <div class="product-kpi-val" style="color:var(--danger); font-family:monospace; font-size:16px;">${formatMoney(totalDamageLoss)}</div>
            </div>
          </div>

          ${fDamage.length === 0 ? `
            <div class="empty-state" style="padding:24px;"><p>${_txt("No damage or loss write-offs for this period", "এই সময়কালে কোনো ড্যামেজ লোকসান নেই")}</p></div>
          ` : `
            <div class="responsive-desktop-table table-container">
              <table>
                <thead>
                  <tr>
                    <th>${_txt("Product Name", "পণ্যের নাম")}</th>
                    <th>${_txt("Date", "তারিখ")}</th>
                    <th>${_txt("Reason", "কারণ")}</th>
                    <th style="text-align:center;">${_txt("Quantity Lost", "ক্ষতিগ্রস্ত পরিমাণ")}</th>
                    <th style="text-align:right;">${_txt("Total Loss Amount", "মোট আর্থিক ক্ষতি")}</th>
                    <th>${_txt("Reported By", "রিপোর্টকারী")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedRepDamage.map(dw => `
                    <tr>
                      <td style="font-weight:700;">${dw.productName || dw.name || "Product"}</td>
                      <td style="font-size:12px;">${formatDate(dw.createdAt || dw.date)}</td>
                      <td><span class="stat-badge bg-danger-lt c-danger">${escapeHtml(dw.reason || "Damaged")}</span></td>
                      <td style="text-align:center; font-weight:700;">${dw.quantity || 1}</td>
                      <td style="text-align:right; font-weight:700; color:var(--danger); font-family:monospace;">${formatMoney(dw.lossAmount || dw.cost || 0)}</td>
                      <td style="font-size:12px;">${dw.reportedBy || "Staff"}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:12px;">${repDamagePagHtml}</div>
          `}
        ` : ''}

        <!-- ==================== SUB-TAB 11: HR & STAFF PAYROLL ==================== -->
        ${hasSub('staff_hr') ? `
          ${showMultiRepHdr ? window.App.msSectionHeader(_txt("HR & Leaves", "স্টাফ পে-রোল"), `${fStaff.length}`) : ""}
          <div class="product-kpi-grid" style="margin-bottom:14px;">
            <div class="product-kpi-card" style="border-left: 4px solid var(--primary);">
              <div class="product-kpi-label">👔 ${_txt("TOTAL ACTIVE STAFF", "মোট কর্মরত স্টাফ")}</div>
              <div class="product-kpi-val" style="color:var(--primary); font-family:monospace; font-size:16px;">${fStaff.length} ${_txt("Persons", "জন")}</div>
            </div>
            <div class="product-kpi-card" style="border-left: 4px solid #475569;">
              <div class="product-kpi-label">💵 ${_txt("MONTHLY BASE SALARY POOL", "মাসিক বেতন বাজেট")}</div>
              <div class="product-kpi-val" style="color:#475569; font-family:monospace; font-size:16px;">${formatMoney(totalStaffSalaryPool)}</div>
            </div>
            <div class="product-kpi-card" style="border-left: 4px solid #f59e0b;">
              <div class="product-kpi-label">🏖️ ${_txt("STAFF LEAVES TAKEN", "অনুমোদিত ছুটি")}</div>
              <div class="product-kpi-val" style="color:#f59e0b; font-family:monospace; font-size:16px;">${fStaffLeaves.length} ${_txt("Records", "টি আবেদন")}</div>
            </div>
          </div>

          <div class="grid-2">
            <div>
              <h3 style="font-size:14px; font-weight:700; margin-bottom:10px;">👔 ${_txt("Staff Salary & Roster", "স্টাফ তালিকা ও মূল বেতন")}</h3>
              ${fStaff.length === 0 ? `
                <div class="empty-state" style="padding:16px;"><p>${_txt("No staff profiles added", "কোনো স্টাফ তথ্য সংযুক্ত নেই")}</p></div>
              ` : `
                <div class="table-container">
                  <table>
                    <thead>
                      <tr><th>${_txt("Name", "নাম")}</th><th>${_txt("Designation", "পদবী")}</th><th style="text-align:right;">${_txt("Base Salary", "মূল বেতন")}</th></tr>
                    </thead>
                    <tbody>
                      ${pagedRepStaff.map(st => `
                        <tr>
                          <td style="font-weight:700;">${escapeHtml(st.name)}</td>
                          <td style="font-size:12px; color:var(--text-muted);">${st.designation || st.role || "Employee"}</td>
                          <td style="text-align:right; font-weight:700; font-family:monospace; color:var(--primary);">${formatMoney(st.salary || st.baseSalary || 0)}</td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>
                <div style="margin-top:10px;">${repStaffPagHtml}</div>
              `}
            </div>

            <div>
              <h3 style="font-size:14px; font-weight:700; margin-bottom:10px;">🏖️ ${_txt("Staff Leave Log", "ছুটির আবেদন রেজিস্টার")}</h3>
              ${fStaffLeaves.length === 0 ? `
                <div class="empty-state" style="padding:16px;"><p>${_txt("No leave records in period", "কোনো ছুটির তথ্য পাওয়া যায়নি")}</p></div>
              ` : `
                <div class="table-container">
                  <table>
                    <thead>
                      <tr><th>${_txt("Staff Name", "স্টাফ")}</th><th>${_txt("Leave Type", "ছুটির ধরন")}</th><th>${_txt("Days", "দিন")}</th><th>${_txt("Status", "অবস্থা")}</th></tr>
                    </thead>
                    <tbody>
                      ${pagedRepLeaves.map(sl => `
                        <tr>
                          <td style="font-weight:700;">${escapeHtml(sl.staffName || "Staff")}</td>
                          <td style="font-size:12px;">${sl.leaveType || "Casual"}</td>
                          <td style="font-weight:700;">${sl.days || 1} ${_txt("days", "দিন")}</td>
                          <td><span class="stat-badge bg-primary-lt c-primary">${sl.status || "Approved"}</span></td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>
                <div style="margin-top:10px;">${repLeavesPagHtml}</div>
              `}
            </div>
          </div>
        ` : ''}

        <!-- ==================== SUB-TAB 12: VAT & TAX LEDGER ==================== -->
        ${hasSub('vat_ledger') ? `
          ${showMultiRepHdr ? window.App.msSectionHeader(_txt("VAT & Tax Ledger", "ভ্যাট ও ট্যাক্স খতিয়ান")) : ""}
          <div id="vatLedgerSubTabContainer"></div>
        ` : ''}

      </div>
    `;

    if (hasSub('vat_ledger')) {
      setTimeout(() => {
        const subBox = document.getElementById("vatLedgerSubTabContainer");
        if (subBox) renderVatLedger(subBox);
      }, 50);
    }
  }

  // Standalone VIEW: VAT & TAX LEDGER (সরকারি বিক্রয় ভ্যাট ও ট্যাক্স খতিয়ান)
  async function renderVatLedger(container) {
    if (!container) container = document.getElementById("viewContainer");
    if (!container) return;

    // Sync existing invoices with tax
    if (window.App && typeof window.App.syncExistingInvoicesToVatLedger === "function") {
      await window.App.syncExistingInvoicesToVatLedger();
    }

    const vatEntries = await dbGetAll("vat_ledger");
    
    // Date & search filters with localStorage persistence
    const typeFilter = window.App.vatTypeFilter || localStorage.getItem("smp_vat_type_filter") || "all";
    window.App.vatTypeFilter = typeFilter;

    const range = window.App.vatDateRange || localStorage.getItem("smp_vat_date_range") || "all";
    window.App.vatDateRange = range;

    const customStart = window.App.vatCustomStart || new Date().toISOString().split("T")[0];
    const customEnd = window.App.vatCustomEnd || new Date().toISOString().split("T")[0];
    const searchQuery = (window.App.vatSearchQuery || "").trim().toLowerCase();

    const now = new Date();
    let startDate = new Date();
    let endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    if (range === "today") {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    } else if (range === "yesterday") {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59);
    } else if (range === "last_7") {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      startDate.setHours(0, 0, 0, 0);
    } else if (range === "this_month") {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    } else if (range === "last_month") {
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    } else if (range === "this_year") {
      startDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0);
      endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
    } else if (range === "all") {
      startDate = new Date(2000, 0, 1);
      endDate = new Date(2099, 11, 31, 23, 59, 59);
    } else if (range === "custom") {
      startDate = new Date(customStart + "T00:00:00");
      endDate = new Date(customEnd + "T23:59:59");
    }

    const inRange = (dStr) => {
      if (!dStr) return false;
      const d = new Date(dStr);
      return d >= startDate && d <= endDate;
    };

    let filtered = vatEntries.filter(e => inRange(e.date));

    if (typeFilter !== "all") {
      filtered = filtered.filter(e => e.type === typeFilter);
    }

    if (searchQuery) {
      filtered = filtered.filter(e => {
        const inv = (e.invoiceNo || "").toLowerCase();
        const cust = (e.customerName || e.partyName || "").toLowerCase();
        const note = (e.note || "").toLowerCase();
        const ref = (e.challanNo || e.referenceNo || "").toLowerCase();
        return inv.includes(searchQuery) || cust.includes(searchQuery) || note.includes(searchQuery) || ref.includes(searchQuery);
      });
    }

    // Calculate running balance chronologically
    const chronological = [...filtered].sort((a, b) => new Date(a.date) - new Date(b.date));
    let running = 0;
    const balanceMap = new Map();
    chronological.forEach(item => {
      const amt = parseFloat(item.taxAmount) || 0;
      if (item.type === "collection" || item.type === "return_adjustment") {
        running += amt;
      } else if (item.type === "payment") {
        running -= amt;
      }
      balanceMap.set(item.id, running);
    });

    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    let totalCollectedAllTime = 0;
    let totalPaidGovtAllTime = 0;

    vatEntries.forEach(e => {
      const amt = parseFloat(e.taxAmount) || 0;
      if (e.type === "collection" || e.type === "return_adjustment") totalCollectedAllTime += amt;
      else if (e.type === "payment") totalPaidGovtAllTime += amt;
    });

    const netPayableAllTime = Math.max(0, totalCollectedAllTime - totalPaidGovtAllTime);

    let filteredCollected = 0;
    let filteredPaid = 0;
    filtered.forEach(e => {
      const amt = parseFloat(e.taxAmount) || 0;
      if (e.type === "collection" || e.type === "return_adjustment") filteredCollected += amt;
      else if (e.type === "payment") filteredPaid += amt;
    });

    // Save filtered list for export/print
    window.App._cachedVatLedgerFiltered = filtered;
    window.App._cachedVatLedgerSummary = {
      totalCollectedAllTime,
      totalPaidGovtAllTime,
      netPayableAllTime,
      filteredCollected,
      filteredPaid
    };

    // Calculate Universal Pagination
    const totalFilteredCount = filtered.length;
    const itemsPerPage = getItemsPerPage("vat_ledger");
    const currentPage = getActivePage("vat_ledger");
    const totalPages = Math.max(1, Math.ceil(totalFilteredCount / itemsPerPage));
    const activePage = (currentPage > totalPages && totalPages > 0) ? totalPages : Math.max(1, currentPage);
    if (activePage !== currentPage) {
      setActivePage("vat_ledger", activePage);
    }
    const startIndex = (activePage - 1) * itemsPerPage;
    const paginatedVatEntries = filtered.slice(startIndex, startIndex + itemsPerPage);

    // Register universal pagination callback
    if (!window.App._paginationCallbacks) window.App._paginationCallbacks = {};
    window.App._paginationCallbacks["vat_ledger"] = function() {
      const subBox = document.getElementById("vatLedgerSubTabContainer");
      if (subBox && typeof renderVatLedger === "function") {
        renderVatLedger(subBox);
      } else if (typeof renderVatLedger === "function") {
        renderVatLedger(document.getElementById("viewContainer"));
      }
    };

    container.innerHTML = `
      <div class="card" style="box-shadow:none; border:none; background:transparent;">
        <!-- Header -->
        <div class="card-header" style="flex-wrap:wrap; gap:10px; background:var(--bg-surface); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px;">
          <div>
            <h2 class="card-title" style="display:flex; align-items:center; gap:8px;">
              <span>🏛️</span>
              <span>${_txt("Government Sales Tax & VAT Ledger", "সরকারি ভ্যাট ও ট্যাক্স লেজার খতিয়ান")}</span>
            </h2>
            <div style="font-size:12px; color:var(--text-muted); margin-top:3px;">
              ${_txt("Official VAT collection & government treasury deposit ledger book", "বিক্রয়ের ভ্যাট আদায় ও সরকারি চালানে কোষাগারে জমার প্রামাণ্য খতিয়ান বহি")}
            </div>
          </div>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <button class="btn btn-sm btn-success" onclick="App.openAddVatPaymentModal()" style="font-weight:700;">
              ➕ ${_txt("Deposit VAT to Treasury", "সরকারি চালানে ভ্যাট জমা এন্ট্রি")}
            </button>
            <button class="btn btn-sm btn-outline" onclick="App.printVatReturnSummary()" style="font-weight:700;">
              📑 ${_txt("Mushak / VAT Return", "মূসক / ভ্যাট রিটার্ন")}
            </button>
            <button class="btn btn-sm btn-outline" onclick="App.exportVatLedgerCSV()">
              📥 ${_txt("Export CSV", "এক্সপোর্ট")}
            </button>
            <button class="btn btn-sm btn-primary" onclick="App.printVatLedger()">
              🖨️ ${_txt("Print Ledger", "প্রিন্ট")}
            </button>
          </div>
        </div>

        <!-- Summary KPI Grid -->
        <div class="product-kpi-grid" style="margin-bottom:16px;">
          <div class="product-kpi-card" style="border-left: 4px solid var(--primary);">
            <div class="product-kpi-label">💳 ${_txt("TOTAL VAT COLLECTED", "মোট আদায়কৃত ভ্যাট")}</div>
            <div class="product-kpi-val" style="color:var(--primary); font-family:monospace; font-size:17px;">${formatMoney(totalCollectedAllTime)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${_txt("Selected Period:", "নির্বাচিত মেয়াদে:")} <strong>${formatMoney(filteredCollected)}</strong></div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid #16a34a;">
            <div class="product-kpi-label">🏛️ ${_txt("GOVT TREASURY PAID", "কোষাগারে জমাকৃত ভ্যাট")}</div>
            <div class="product-kpi-val" style="color:#16a34a; font-family:monospace; font-size:17px;">${formatMoney(totalPaidGovtAllTime)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${_txt("Selected Period:", "নির্বাচিত মেয়াদে:")} <strong>${formatMoney(filteredPaid)}</strong></div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid #dc2626;">
            <div class="product-kpi-label">⚖️ ${_txt("NET VAT PAYABLE", "বর্তমান বকেয়া ভ্যাট দায়")}</div>
            <div class="product-kpi-val" style="color:#dc2626; font-family:monospace; font-size:17px;">${formatMoney(netPayableAllTime)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${_txt("Due to Govt Tax Authority", "সরকারি রাজস্ব বোর্ডে জমাযোগ্য পাওনা")}</div>
          </div>
        </div>

        <!-- Mode & Date Filter Toolbar -->
        <div style="background:var(--bg-surface); padding:12px; border-radius:8px; margin-bottom:16px; border:1px solid var(--border-color); display:flex; flex-direction:column; gap:10px;">
          <!-- Dedicated View Mode Selection Tabs -->
          <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center; border-bottom:1px solid var(--border-color); padding-bottom:8px;">
            <span style="font-size:12px; font-weight:700; color:var(--text-muted);">${_txt("View Mode:", "প্রদর্শন মোড:")}</span>
            <button class="btn btn-xs ${typeFilter === 'all' ? 'btn-primary' : 'btn-outline'}" onclick="App.setVatTypeFilter('all')">
              📋 ${_txt("All Entries", "সকল খতিয়ান")}
            </button>
            <button class="btn btn-xs ${typeFilter === 'collection' ? 'btn-primary' : 'btn-outline'}" onclick="App.setVatTypeFilter('collection')">
              🛒 ${_txt("Sales VAT Collected", "বিক্রয় থেকে আদায়কৃত ভ্যাট")}
            </button>
            <button class="btn btn-xs ${typeFilter === 'payment' ? 'btn-success' : 'btn-outline'}" style="font-weight:700;" onclick="App.setVatTypeFilter('payment')">
              🏛️ ${_txt("Govt Treasury Paid List", "সরকারি কোষাগারে পরিশোধিত তালিকা")}
            </button>
          </div>

          <!-- Date Range Dropdown & Search -->
          <div class="smp-ms-toolbar" style="grid-template-columns:repeat(auto-fit, minmax(175px, 1fr));">
            ${(() => {
              window.App.registerMsHandler("vatDateMs", (vals) => {
                if (vals && vals[0]) window.App.setVatDateRange(vals[0]);
              });
              return window.App.buildMultiSelectHtml({
                id: "vatDateMs",
                ariaLabel: _txt("VAT Date Range", "ভ্যাট তারিখ সীমা"),
                labelPrefix: _txt("Period:", "সময়:"),
                selected: [range],
                singleMode: true,
                compact: true,
                items: [
                  { value: "today", label: _txt("Today", "আজ") },
                  { value: "yesterday", label: _txt("Yesterday", "গতকাল") },
                  { value: "last_7", label: _txt("Last 7 Days", "গত ৭ দিন") },
                  { value: "this_month", label: _txt("This Month", "চলতি মাস") },
                  { value: "last_month", label: _txt("Last Month", "গত মাস") },
                  { value: "this_year", label: _txt("This Year", "চলতি বছর") },
                  { value: "all", label: _txt("All Time", "সব সময়") },
                  { value: "custom", label: _txt("Custom Range", "কাস্টম তারিখ") },
                ]
              });
            })()}
            <div style="display:flex; gap:6px; align-items:center;">
              <input type="text" id="vatSearchInput" class="form-control" style="height:36px; font-size:12px; width:100%;" placeholder="${_txt('Search invoice no, challan, customer name or note...', 'ইনভয়েস নং, ট্রেজারি চালান নং বা নোট দিয়ে খুঁজুন...')}" value="${escapeHtml(searchQuery)}" onkeyup="if(event.key==='Enter') App.applyVatFilter()" />
              <button class="btn btn-sm btn-primary" style="height:36px; padding:0 12px; white-space:nowrap;" onclick="App.applyVatFilter()">
                🔍 ${_txt("Apply", "প্রয়োগ")}
              </button>
            </div>
          </div>

          <div style="display:${range === 'custom' ? 'flex' : 'none'}; flex-wrap:wrap; gap:10px; align-items:center;">
            <div style="display:flex; align-items:center; gap:6px;">
              <span style="font-size:12px; font-weight:600;">${_txt("Start:", "শুরু:")}</span>
              <input type="date" id="vatCustomStart" class="form-control" style="width:145px; height:32px; font-size:12px;" value="${customStart}" />
            </div>
            <div style="display:flex; align-items:center; gap:6px;">
              <span style="font-size:12px; font-weight:600;">${_txt("End:", "শেষ:")}</span>
              <input type="date" id="vatCustomEnd" class="form-control" style="width:145px; height:32px; font-size:12px;" value="${customEnd}" />
            </div>
          </div>
        </div>

        <!-- List Info Bar (Top) -->
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
          <div style="font-size:13.5px; font-weight:700; color:var(--text-main); display:flex; align-items:center; gap:8px;">
            <span>📜 ${_txt("VAT Ledger Book", "ভ্যাট ও ট্যাক্স খতিয়ান রেজিস্টার")}</span>
            <span style="font-size:11px; background:var(--primary-lt); color:var(--primary); padding:2px 8px; border-radius:12px; font-weight:700; font-family:monospace;">${totalFilteredCount}</span>
          </div>
        </div>

        <!-- Full Accounting Ledger Table View -->
        <div class="responsive-desktop-table table-container" style="overflow-x:auto; background:var(--bg-surface); border:1px solid var(--border-color); border-radius:8px; margin-bottom:12px; box-shadow:0 1px 3px rgba(0,0,0,0.05);">
          <table class="table" style="width:100%; min-width:980px; font-size:12.5px; border-collapse:collapse;">
            <thead>
              <tr style="border-bottom:2px solid var(--border-color); background:var(--bg-surface-alt);">
                <th style="padding:11px 10px; width:125px;">${_txt("Date & Time", "তারিখ ও সময়")}</th>
                <th style="padding:11px 10px; width:125px;">${_txt("Voucher / Ref", "চালান / ইনভয়েস নং")}</th>
                <th style="padding:11px 10px; width:115px;">${_txt("Type", "লেনদেনের ধরন")}</th>
                <th style="padding:11px 10px;">${_txt("Particulars / Party", "বিবরণ ও পক্ষ")}</th>
                <th style="padding:11px 10px; text-align:right; width:110px;">${_txt("Sale Total", "বিক্রয় মূল্য")}</th>
                <th style="padding:11px 10px; text-align:center; width:80px;">${_txt("Rate", "ট্যাক্স হার")}</th>
                <th style="padding:11px 10px; text-align:right; width:120px; color:var(--primary);">${_txt("VAT In (+)", "ভ্যাট আদায় (+)")}</th>
                <th style="padding:11px 10px; text-align:right; width:120px; color:#16a34a;">${_txt("Treasury Paid (-)", "কোষাগারে জমা (-)")}</th>
                <th style="padding:11px 10px; text-align:right; width:130px; background:rgba(0,0,0,0.02);">${_txt("Running Balance", "চলমান দায় স্থিতি")}</th>
                <th style="padding:11px 10px; text-align:center; width:110px;">${_txt("Action", "অ্যাকশন")}</th>
              </tr>
            </thead>
            <tbody>
              ${paginatedVatEntries.length === 0 ? `
                <tr>
                  <td colspan="10" style="text-align:center; padding:36px; color:var(--text-muted);">
                    🏛️ ${_txt("No tax ledger records found for selected filter", "মনোনীত ফিল্টারের মধ্যে কোনো ভ্যাট ও ট্যাক্স খতিয়ান রেকর্ড পাওয়া যায়নি")}
                  </td>
                </tr>
              ` : paginatedVatEntries.map(item => {
                const isColl = item.type === "collection";
                const isPay = item.type === "payment";
                const rowBalance = balanceMap.get(item.id) ?? 0;
                const amt = parseFloat(item.taxAmount) || 0;
                const partyName = item.customerName || item.partyName || (isColl ? "সাধারণ ক্রেতা" : "জাতীয় রাজস্ব বোর্ড (NBR Treasury)");
                const refNo = item.invoiceNo || item.challanNo || item.id;

                return `
                  <tr style="border-bottom:1px solid var(--border-color); transition:background 0.15s;" onmouseover="this.style.background='var(--bg-surface-alt)'" onmouseout="this.style.background='transparent'">
                    <td style="padding:10px; white-space:nowrap;">
                      <div style="font-weight:600; color:var(--text-main);">${formatDate(item.date)}</div>
                      <div style="font-size:10.5px; color:var(--text-muted); font-family:monospace;">${formatTime(item.date)}</div>
                    </td>
                    <td style="padding:10px; white-space:nowrap;">
                      <strong style="font-family:monospace; color:var(--primary);">#${refNo}</strong>
                    </td>
                    <td style="padding:10px; white-space:nowrap;">
                      <span class="badge ${isColl ? 'badge-primary' : 'badge-success'}" style="font-weight:700; padding:3px 8px; font-size:11px;">
                        ${isColl ? '🛒 বিক্রয় ভ্যাট' : '🏛️ কোষাগারে জমা'}
                      </span>
                    </td>
                    <td style="padding:10px;">
                      <div style="font-weight:700; color:var(--text-main);">${escapeHtml(partyName)}</div>
                      ${item.note ? `<div style="font-size:11px; color:var(--text-muted); margin-top:2px; font-style:italic;">${escapeHtml(item.note)}</div>` : ''}
                      ${isPay && item.paymentMethod ? `<div style="font-size:10.5px; color:#16a34a; font-weight:600; margin-top:2px;">পদ্ধতি: ${escapeHtml(item.paymentMethod)}</div>` : ''}
                    </td>
                    <td style="padding:10px; text-align:right; font-family:monospace; font-weight:600; white-space:nowrap;">
                      ${item.saleAmount ? formatMoney(item.saleAmount) : "-"}
                    </td>
                    <td style="padding:10px; text-align:center; font-weight:700; font-family:monospace;">
                      ${item.taxRate ? item.taxRate + "%" : "-"}
                    </td>
                    <td style="padding:10px; text-align:right; font-family:monospace; font-weight:700; color:var(--primary); white-space:nowrap;">
                      ${isColl ? `+${formatMoney(amt)}` : "-"}
                    </td>
                    <td style="padding:10px; text-align:right; font-family:monospace; font-weight:700; color:#16a34a; white-space:nowrap;">
                      ${isPay ? `-${formatMoney(amt)}` : "-"}
                    </td>
                    <td style="padding:10px; text-align:right; font-family:monospace; font-weight:700; color:${rowBalance > 0 ? '#dc2626' : (rowBalance < 0 ? '#16a34a' : 'var(--text-main)')}; background:rgba(0,0,0,0.02); white-space:nowrap;">
                      ${formatMoney(rowBalance)}
                    </td>
                    <td style="padding:10px; text-align:center; white-space:nowrap;">
                      ${isPay ? `
                        <button class="btn btn-xs btn-success" style="font-weight:700;" onclick="App.openVatChallanReceiptModal('${item.id}')" title="${_txt('View Official Challan Slip', 'চালান রসিদ স্লিপ')}">📜 ${_txt("Receipt", "রসিদ")}</button>
                        <button class="btn btn-xs btn-outline c-danger" style="margin-left:4px;" onclick="App.deleteVatEntry('${item.id}')" title="${_txt('Delete', 'মুছুন')}">🗑️</button>
                      ` : (item.invoiceNo ? `
                        <button class="btn btn-xs btn-outline" onclick="App.openInvoicePrintPreview('${item.invoiceNo}')" title="${_txt('View Sales Memo', 'মেমো দেখুন')}">👁️ ${_txt("Memo", "মেমো")}</button>
                        <button class="btn btn-xs btn-outline c-danger" style="margin-left:4px;" onclick="App.deleteVatEntry('${item.id}')" title="${_txt('Delete', 'মুছুন')}">🗑️</button>
                      ` : `
                        <button class="btn btn-xs btn-outline c-danger" onclick="App.deleteVatEntry('${item.id}')" title="${_txt('Delete', 'মুছুন')}">🗑️ ${_txt("Delete", "মুছুন")}</button>
                      `)}
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
            <tfoot>
              <tr style="border-top:2px solid var(--border-color); background:var(--bg-surface-alt); font-weight:700;">
                <td colspan="6" style="padding:10px; text-align:right; color:var(--text-main); font-size:12.5px;">
                  ${_txt("Filtered Period Totals:", "নির্বাচিত মেয়াদের মোট যোগফল:")}
                </td>
                <td style="padding:10px; text-align:right; font-family:monospace; color:var(--primary); font-size:13px;">
                  +${formatMoney(filteredCollected)}
                </td>
                <td style="padding:10px; text-align:right; font-family:monospace; color:#16a34a; font-size:13px;">
                  -${formatMoney(filteredPaid)}
                </td>
                <td style="padding:10px; text-align:right; font-family:monospace; color:${(filteredCollected - filteredPaid) > 0 ? '#dc2626' : '#16a34a'}; font-size:13px;">
                  ${formatMoney(filteredCollected - filteredPaid)}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>

        <!-- Enhanced Touch-Friendly Mobile Cards View -->
        <div class="responsive-mobile-list" style="gap:10px; margin-bottom:14px;">
          ${paginatedVatEntries.length === 0 ? `
            <div class="empty-state" style="padding:24px;">
              <div style="font-size:32px; margin-bottom:6px;">🏛️</div>
              <div style="font-weight:700;">${_txt("No tax ledger records found for selected filter", "মনোনীত ফিল্টারের মধ্যে কোনো ভ্যাট ও ট্যাক্স খতিয়ান রেকর্ড পাওয়া যায়নি")}</div>
            </div>
          ` : paginatedVatEntries.map((item) => {
            const isColl = item.type === "collection";
            const isPay = item.type === "payment";
            const rowBalance = balanceMap.get(item.id) ?? 0;
            const amt = parseFloat(item.taxAmount) || 0;
            const partyName = item.customerName || item.partyName || (isColl ? "সাধারণ ক্রেতা" : "জাতীয় রাজস্ব বোর্ড (NBR Treasury)");
            const refNo = item.invoiceNo || item.challanNo || item.id;
            return `
              <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);">
                <div class="amc-header" style="align-items:flex-start; margin-bottom:8px;">
                  <div class="amc-header-left" style="gap:10px;">
                    <div class="amc-icon" style="width:42px; height:42px; border-radius:10px; background:${isColl ? 'rgba(15, 118, 110, 0.1)' : 'rgba(22,163,74,0.1)'}; color:${isColl ? 'var(--primary)' : '#16a34a'}; font-size:20px; font-weight:700; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                      ${isColl ? '🛒' : '🏛️'}
                    </div>
                    <div class="amc-title-box" style="min-width:0;">
                      <div class="amc-title" style="font-size:14px; font-weight:700; color:var(--text-main); margin-bottom:2px;">${escapeHtml(partyName)}</div>
                      <div class="amc-subtitle" style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <span style="font-family:monospace; font-weight:700; color:var(--primary);">#${refNo}</span>
                        <span>•</span>
                        <span>${formatDate(item.date)}</span>
                      </div>
                    </div>
                  </div>
                  <span class="badge ${isColl ? 'badge-primary' : 'badge-success'}" style="font-weight:700; font-size:10.5px; padding:3px 8px;">
                    ${isColl ? _txt("VAT Collection (+)", "ভ্যাট আদায় (+)") : _txt("Treasury Payment (-)", "ট্রেজারি জমা (-)")}
                  </span>
                </div>

                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:6px; margin-bottom:8px;">
                  <div style="background:var(--bg-surface-alt); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                    <div style="font-size:10.5px; color:var(--text-muted); font-weight:600;">${isColl ? _txt("Collected VAT", "আদায়কৃত ভ্যাট") : _txt("Treasury Paid", "কোষাগারে জমা")}</div>
                    <div style="font-size:15px; font-weight:700; color:${isColl ? 'var(--primary)' : '#16a34a'}; font-family:monospace; margin:2px 0;">
                      ${isColl ? '+' : '-'}${formatMoney(amt)}
                    </div>
                    ${isColl && item.taxRate ? `<div style="font-size:10.5px; color:var(--text-muted);">${_txt("Tax Rate", "হার")}: ${item.taxRate}%</div>` : ''}
                  </div>
                  <div style="background:var(--bg-surface-alt); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                    <div style="font-size:10.5px; color:var(--text-muted); font-weight:600;">${_txt("Running Balance", "চলমান ভ্যাট স্থিতি")}</div>
                    <div style="font-size:15px; font-weight:700; color:${rowBalance > 0 ? '#dc2626' : (rowBalance < 0 ? '#16a34a' : 'var(--text-main)')}; font-family:monospace; margin:2px 0;">
                      ${formatMoney(rowBalance)}
                    </div>
                    <div style="font-size:10.5px; color:${rowBalance > 0 ? '#dc2626' : '#16a34a'}; font-weight:700;">
                      ${rowBalance > 0 ? _txt("Payable to Govt", "সরকারি পাওনা") : _txt("Cleared / Surplus", "পরিশোধিত")}
                    </div>
                  </div>
                </div>

                <div class="product-mobile-card-actions" style="margin-top:6px; display:flex; gap:6px;">
                  ${isPay ? `
                    <button type="button" class="product-quick-btn" style="flex:1; background:var(--success-lt); color:var(--success);" onclick="App.openVatChallanReceiptModal('${item.id}')">
                      📜 ${_txt("View Challan", "চালান স্লিপ")}
                    </button>
                    <button type="button" class="product-quick-btn" style="width:42px; min-width:42px; color:var(--danger);" onclick="App.deleteVatEntry('${item.id}')" title="${_txt('Delete', 'মুছুন')}">
                      🗑️
                    </button>
                  ` : (item.invoiceNo ? `
                    <button type="button" class="product-quick-btn" style="flex:1; background:var(--primary-lt); color:var(--primary);" onclick="App.openInvoicePrintPreview('${item.invoiceNo}')">
                      👁️ ${_txt("View Sales Memo", "মেমো দেখুন")}
                    </button>
                    <button type="button" class="product-quick-btn" style="width:42px; min-width:42px; color:var(--danger);" onclick="App.deleteVatEntry('${item.id}')" title="${_txt('Delete', 'মুছুন')}">
                      🗑️
                    </button>
                  ` : `
                    <button type="button" class="product-quick-btn" style="width:100%; color:var(--danger);" onclick="App.deleteVatEntry('${item.id}')">
                      🗑️ ${_txt("Delete Entry", "রেকর্ড মুছুন")}
                    </button>
                  `)}
                </div>
              </div>
            `;
          }).join("")}
        </div>

        <!-- Bottom Pagination -->
        <div style="display:flex; justify-content:center; align-items:center; margin-top:14px; margin-bottom:8px;">
          ${renderPagination("vat_ledger", totalFilteredCount)}
        </div>
      </div>
    `;
  }

  // VIEW 10.5: CASH LEDGER & CASH BOOK (রোকড় খতিয়ান ও নগদ লেনদেন বিশ্লেষণ)
  async function renderCashLedger(container) {
    const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
    const isBn = (lang === "bn");

    // 1. Parallel fetch of all financial transactional datasets
    const [salesRaw, invoicesRaw, purchases, income, expenses, customerPayments, supplierPayments, salesReturns, purchaseReturns, capital, bankTransactions, vatEntries, cashClosings, staffPayroll, staffLoans] = await Promise.all([
      dbGetAll("sales"),
      dbGetAll("invoices"),
      dbGetAll("purchases"),
      dbGetAll("income"),
      dbGetAll("expenses"),
      dbGetAll("customerPayments"),
      dbGetAll("supplierPayments"),
      dbGetAll("salesReturns"),
      dbGetAll("purchaseReturns"),
      dbGetAll("capital"),
      dbGetAll("bankTransactions"),
      dbGetAll("vat_ledger"),
      dbGetAll("cashClosings"),
      dbGetAll("staffPayroll"),
      dbGetAll("staffLoans")
    ]);

    // Deduplicate & merge sales & invoices by invoiceNo / id so no sale is ever missed
    const salesMap = new Map();
    (invoicesRaw || []).forEach(inv => {
      if (inv && (inv.invoiceNo || inv.id)) salesMap.set(String(inv.invoiceNo || inv.id), inv);
    });
    (salesRaw || []).forEach(s => {
      if (s && (s.invoiceNo || s.id)) salesMap.set(String(s.invoiceNo || s.id), s);
    });
    const sales = Array.from(salesMap.values());

    // 2. Build complete list of all cash transactions
    const allCashEntries = [];

    // A. Cash Sales & Cash Advances on Credit/EMI Sales (নগদ বিক্রয় ও ক্যাশ আদায়)
    (sales || []).forEach(s => {
      const dt = s.createdAt || s.date || "";
      if (!dt) return;
      const grand = parseFloat(s.grandTotal ?? s.total ?? 0) || 0;
      const paid = parseFloat(s.paidAmount ?? s.paid ?? 0) || 0;
      const due = parseFloat(s.dueAmount ?? s.due ?? 0) || 0;
      const method = String(s.paymentMethod || "").trim();
      const isDigital = ['bank', 'mfs', 'card'].includes(method.toLowerCase()) || !!s.bankAccountId;

      let cashAmt = 0;
      let isSplit = false;

      if (method.toLowerCase() === "split" && s.splitPayment) {
        cashAmt = parseFloat(s.splitPayment.cash ?? s.splitPayment.cashAmount ?? 0) || 0;
        isSplit = true;
      } else if (!isDigital && paid > 0) {
        // Any payment not explicitly routed to a digital bank/MFS account was received in the CASH DRAWER!
        cashAmt = Math.min(paid, grand);
      }

      if (cashAmt > 0) {
        let catName = isBn ? "নগদ বিক্রয়" : "Cash Sale";
        if (isSplit) {
          catName = isBn ? "নগদ বিক্রয় (স্প্লিট)" : "Cash Sale (Split)";
        } else if (due > 0 && method.toLowerCase() === "due") {
          catName = isBn ? "বাকি বিক্রয়ে নগদ গ্রহণ" : "Credit Sale Cash Advance";
        } else if (s.posEmiConfig || (s.items && s.items.some(it => it.emi))) {
          catName = isBn ? "কিস্তি ডাউন পেমেন্ট (ক্যাশ)" : "EMI Cash Down-Payment";
        }

        allCashEntries.push({
          id: s.id || s.invoiceNo,
          date: dt,
          type: "in",
          category: "sales",
          categoryName: catName,
          badgeClass: "badge-success",
          icon: "🛒",
          refNo: s.invoiceNo || s.id,
          party: s.customerName || (isBn ? "সাধারণ ক্রেতা" : "Walk-in Customer"),
          amount: cashAmt,
          notes: (s.items && s.items.length)
            ? `${s.items.length} ${isBn ? "টি পণ্য বিক্রয়" : "items sold"}${due > 0 ? ` (বাকি: ৳${due})` : ""}`
            : (isBn ? `বিক্রয় চালান #${s.invoiceNo || s.id}${due > 0 ? ` (বাকি: ৳${due})` : ""}` : `Sale invoice #${s.invoiceNo || s.id}`),
          rawType: "sale",
          rawId: s.invoiceNo || s.id
        });
      }
    });

    // B. Customer Due Collections, EMI Collections & Delivery COD (বকেয়া, কিস্তি ও সিওডি নগদ আদায়)
    (customerPayments || []).forEach(cp => {
      const dt = cp.createdAt || cp.date || "";
      const method = String(cp.paymentMethod || cp.method || "Cash").trim();
      const isDigital = ['bank', 'mfs', 'card'].includes(method.toLowerCase()) || !!cp.bankAccountId;
      const amt = parseFloat(cp.amount) || 0;
      if (!dt || isDigital || amt === 0 || method.toLowerCase() === "adjustment") return;

      const isReversal = amt < 0;
      const absAmt = Math.abs(amt);
      let catName = isBn ? "বকেয়া আদায়" : "Due Collection";
      let icon = "👤";
      if (String(cp.id || "").startsWith("CPAY-EMI-")) {
        catName = isBn ? "কিস্তি আদায় (নগদ)" : "EMI Cash Collection";
        icon = "📅";
      } else if (String(cp.id || "").startsWith("CPAY-COD-")) {
        catName = isBn ? "ডেলিভারি সিওডি আদায়" : "Courier COD Cash";
        icon = "🚚";
      } else if (isReversal) {
        catName = isBn ? "কিস্তি/বকেয়া আদায় রিভার্স" : "Payment Reversal";
        icon = "↩️";
      }

      allCashEntries.push({
        id: cp.id || ("CP-" + dt),
        date: dt,
        type: isReversal ? "out" : "in",
        category: "due_collection",
        categoryName: catName,
        badgeClass: isReversal ? "badge-danger" : "badge-primary",
        icon,
        refNo: cp.receiptNo || cp.id,
        party: cp.customerName || (isBn ? "কাস্টমার" : "Customer"),
        amount: absAmt,
        notes: cp.notes || (isReversal ? (isBn ? "আদায়কৃত অর্থ রিভার্স/ফেরত" : "Payment reversed") : (isBn ? "কাস্টমার বকেয়া আদায়" : "Customer due recovery")),
        rawType: "customer_payment",
        rawId: cp.id
      });
    });

    // C. Other Cash Income (অন্যান্য নগদ আয়)
    (income || []).forEach(inc => {
      const dt = inc.createdAt || inc.date || "";
      const method = String(inc.paymentMethod || "Cash").trim();
      const isDigital = ['bank', 'mfs', 'card'].includes(method.toLowerCase()) || !!inc.bankAccountId;
      const amt = parseFloat(inc.amount) || 0;
      if (dt && !isDigital && amt > 0) {
        allCashEntries.push({
          id: inc.id || ("INC-" + dt),
          date: dt,
          type: "in",
          category: "income",
          categoryName: isBn ? "অন্যান্য আয়" : "Other Income",
          badgeClass: "badge-success",
          icon: "💰",
          refNo: inc.id,
          party: inc.source || inc.category || (isBn ? "আয়ের উৎস" : "Income Source"),
          amount: amt,
          notes: inc.title || inc.notes || (isBn ? "দোকানের নগদ আয়" : "Shop cash inflow"),
          rawType: "income",
          rawId: inc.id
        });
      }
    });

    // D. Purchase Returns Cash Received (ক্রয় ফেরত নগদ গ্রহণ)
    (purchaseReturns || []).forEach(pr => {
      const dt = pr.createdAt || pr.date || "";
      const m = String(pr.refundMethod || "cash").toLowerCase();
      const amt = parseFloat(pr.totalReturnAmount || pr.total) || 0;
      if (dt && amt > 0 && (m.includes("cash") || m === "cash_received")) {
        allCashEntries.push({
          id: pr.id || ("PR-" + dt),
          date: dt,
          type: "in",
          category: "purchase_return",
          categoryName: isBn ? "ক্রয় ফেরত জমা" : "Purchase Return",
          badgeClass: "badge-success",
          icon: "📦",
          refNo: pr.returnNo || pr.id,
          party: pr.supplierName || (isBn ? "সাপ্লায়ার" : "Supplier"),
          amount: amt,
          notes: isBn ? "মাল ফেরতে মহাজনের নগদ অর্থ ফেরত" : "Supplier cash refund for return",
          rawType: "purchase_return",
          rawId: pr.id
        });
      }
    });

    // E. Bank Transfers (ড্রয়ারে উত্তোলন ও ব্যাংকে ডিপোজিট)
    (bankTransactions || []).forEach(bt => {
      if (!bt || bt.isTransfer || String(bt.id || "").startsWith("BT-TRF-")) return;
      const dt = bt.createdAt || bt.date || "";
      const amt = parseFloat(bt.amount) || 0;
      if (!dt || amt <= 0) return;
      const dest = String(bt.destination || "").toLowerCase();
      const src = String(bt.source || "").toLowerCase();
      const isCashDest = dest.includes("cash") || dest.includes("drawer") || dest.includes("ড্রয়ার") || dest.includes("ক্যাশ") || !bt.destination;
      const isCashSrc = src.includes("cash") || src.includes("drawer") || src.includes("ড্রয়ার") || src.includes("ক্যাশ") || !bt.source;

      if ((bt.type === "Withdraw" || bt.type === "Withdrawal") && isCashDest) {
        allCashEntries.push({
          id: bt.id,
          date: dt,
          type: "in",
          category: "bank_transfer",
          categoryName: isBn ? "ব্যাংক উত্তোলন (ড্রয়ারে জমা)" : "Bank Withdrawn to Drawer",
          badgeClass: "badge-primary",
          icon: "🏦",
          refNo: bt.refNo || bt.chequeNo || bt.id,
          party: bt.bankName || (isBn ? "ব্যাংক" : "Bank"),
          amount: amt,
          notes: bt.description || (isBn ? "ব্যাংক থেকে ক্যাশ ড্রয়ারে নগদ আনা" : "Withdrawn from bank to counter"),
          rawType: "bank_tx",
          rawId: bt.id
        });
      } else if (bt.type === "Deposit" && isCashSrc) {
        allCashEntries.push({
          id: bt.id,
          date: dt,
          type: "out",
          category: "bank_transfer",
          categoryName: isBn ? "ব্যাংকে ডিপোজিট (ক্যাশ ড্রপ)" : "Bank Deposit (Cash Drop)",
          badgeClass: "badge-warning",
          icon: "🏦",
          refNo: bt.refNo || bt.chequeNo || bt.id,
          party: bt.bankName || (isBn ? "ব্যাংক" : "Bank"),
          amount: amt,
          notes: bt.description || (isBn ? "ক্যাশ ড্রয়ার থেকে ব্যাংকে জমা" : "Deposited cash to bank account"),
          rawType: "bank_tx",
          rawId: bt.id
        });
      }
    });

    // F. Owner Capital In & Drawings (মূলধন ও ব্যক্তিগত উত্তোলন)
    (capital || []).forEach(c => {
      const dt = c.createdAt || c.date || "";
      const m = String(c.paymentMethod || "Cash").trim();
      const isDigital = ['bank', 'mfs', 'card'].includes(m.toLowerCase()) || !!c.bankAccountId;
      const amt = parseFloat(c.amount) || 0;
      if (dt && !isDigital && amt > 0) {
        if (c.type === "Capital In" || c.type === "Capital") {
          allCashEntries.push({
            id: c.id,
            date: dt,
            type: "in",
            category: "capital",
            categoryName: isBn ? "মূলধন বিনিয়োগ" : "Capital In",
            badgeClass: "badge-success",
            icon: "💼",
            refNo: c.id,
            party: c.investorName || (isBn ? "মালিক" : "Owner"),
            amount: amt,
            notes: c.notes || (isBn ? "ব্যবসায়ের জন্য নগদ মূলধন" : "Owner cash investment"),
            rawType: "capital",
            rawId: c.id
          });
        } else if (c.type === "Drawings" || c.type === "Drawing") {
          allCashEntries.push({
            id: c.id,
            date: dt,
            type: "out",
            category: "drawings",
            categoryName: isBn ? "মালিকের উত্তোলন" : "Drawings",
            badgeClass: "badge-danger",
            icon: "👤",
            refNo: c.id,
            party: c.investorName || (isBn ? "মালিক" : "Owner"),
            amount: amt,
            notes: c.notes || (isBn ? "মালিকের ব্যক্তিগত নগদ উত্তোলন" : "Owner cash drawings"),
            rawType: "capital",
            rawId: c.id
          });
        }
      }
    });

    // G. Cash Purchases & Supplier Down-Payments (নগদ পণ্য ক্রয় ও নগদ মহাজন অগ্রিম)
    (purchases || []).forEach(p => {
      const dt = p.createdAt || p.date || "";
      const m = String(p.paymentMethod || "Cash").trim();
      const isDigital = ['bank', 'mfs', 'card'].includes(m.toLowerCase()) || !!p.bankAccountId;
      const amt = parseFloat(p.paidAmount ?? p.paid ?? 0) || 0;
      if (dt && !isDigital && amt > 0) {
        allCashEntries.push({
          id: p.id || p.referenceNo,
          date: dt,
          type: "out",
          category: "purchases",
          categoryName: isBn ? "নগদ পণ্য ক্রয়" : "Cash Purchase",
          badgeClass: "badge-danger",
          icon: "🚚",
          refNo: p.referenceNo || p.invoiceNo || p.id,
          party: p.supplierName || (isBn ? "মহাজন / সাপ্লায়ার" : "Supplier"),
          amount: amt,
          notes: (p.items && p.items.length) ? `${p.items.length} ${isBn ? "টি পণ্য ক্রয়" : "products purchased"}` : (isBn ? "পণ্য ক্রয় চালান" : "Cash purchase invoice"),
          rawType: "purchase",
          rawId: p.id
        });
      }
    });

    // H. Shop Expenses, Staff Salaries & Courier Delivery Charges (দোকান খরচ, স্টাফ বেতন ও কুরিয়ার চার্জ)
    const recordedExpensePayIds = new Set();
    (expenses || []).forEach(e => {
      const dt = e.createdAt || e.date || "";
      const m = String(e.paymentMethod || "Cash").trim();
      const isDigital = ['bank', 'mfs', 'card'].includes(m.toLowerCase()) || !!e.bankAccountId;
      const amt = parseFloat(e.amount) || 0;
      if (dt && !isDigital && amt > 0) {
        const isSalary = (e.id && String(e.id).startsWith("EXP-SAL-")) || (e.category && e.category.toLowerCase().includes("salary")) || (e.title && e.title.toLowerCase().includes("salary"));
        const isDelivery = (e.id && String(e.id).startsWith("EXP-DLV")) || (e.category && e.category.toLowerCase().includes("delivery"));

        if (e.notes && e.notes.includes("Slip #PAY-")) {
          const mRegex = e.notes.match(/Slip #(PAY-[0-9]+)/);
          if (mRegex && mRegex[1]) recordedExpensePayIds.add(mRegex[1]);
        }

        let catName = isBn ? "দোকান খরচ" : "Shop Expense";
        let icon = "💸";
        let catKey = "expenses";
        if (isSalary) {
          catName = isBn ? "স্টাফ বেতন ও ভাতা" : "Staff Salary";
          icon = "👔";
          catKey = "staff_salary";
        } else if (isDelivery) {
          catName = isBn ? "কুরিয়ার ডেলিভারি চার্জ" : "Courier Charge";
          icon = "🛵";
          catKey = "expenses";
        }

        allCashEntries.push({
          id: e.id,
          date: dt,
          type: "out",
          category: catKey,
          categoryName: catName,
          badgeClass: "badge-danger",
          icon,
          refNo: e.id,
          party: e.category || (isBn ? "সাধারণ খরচ" : "General Expense"),
          amount: amt,
          notes: e.title || e.notes || (isBn ? "দৈনন্দিন পরিচালনা ব্যয়" : "Daily operating expense"),
          rawType: "expense",
          rawId: e.id
        });
      }
    });

    // Ensure any cash staff payroll not present in expenses is also included
    (staffPayroll || []).forEach(pr => {
      const dt = pr.createdAt || pr.date || "";
      const m = String(pr.paymentMethod || "Cash").trim();
      const isDigital = ['bank', 'mfs', 'card'].includes(m.toLowerCase()) || !!pr.bankAccountId;
      const amt = parseFloat(pr.amount) || 0;
      if (dt && !isDigital && amt > 0 && !recordedExpensePayIds.has(pr.id) && (!pr.expenseId || !expenses.some(e => e.id === pr.expenseId))) {
        allCashEntries.push({
          id: pr.id,
          date: dt,
          type: "out",
          category: "staff_salary",
          categoryName: isBn ? "স্টাফ বেতন ও ভাতা" : "Staff Salary",
          badgeClass: "badge-danger",
          icon: "👔",
          refNo: pr.id,
          party: pr.staffName || (isBn ? "স্টাফ" : "Staff"),
          amount: amt,
          notes: `${pr.payType || 'Salary'} (${pr.month || ''})` + (pr.notes ? ` - ${pr.notes}` : ""),
          rawType: "staff_payroll",
          rawId: pr.id
        });
      }
    });

    // Staff Loans Disbursed in Cash
    (staffLoans || []).forEach(sl => {
      const dt = sl.createdAt || sl.date || "";
      const m = String(sl.paymentMethod || "Cash").trim();
      const isDigital = ['bank', 'mfs', 'card'].includes(m.toLowerCase()) || !!sl.bankAccountId;
      const amt = parseFloat(sl.loanAmount) || 0;
      if (dt && !isDigital && amt > 0) {
        allCashEntries.push({
          id: sl.id,
          date: dt,
          type: "out",
          category: "staff_loan",
          categoryName: isBn ? "স্টাফ ঋণ প্রদান" : "Staff Loan",
          badgeClass: "badge-warning",
          icon: "🤝",
          refNo: sl.id,
          party: sl.staffName || (isBn ? "স্টাফ" : "Staff"),
          amount: amt,
          notes: isBn ? `স্টাফ ঋণ বিতরণ: ${sl.notes || sl.staffName}` : `Staff loan disbursement - ${sl.staffName}`,
          rawType: "staff_loan",
          rawId: sl.id
        });
      }
    });

    // I. Supplier Due Payments in Cash (মহাজন দেনা পরিশোধ)
    (supplierPayments || []).forEach(sp => {
      const dt = sp.createdAt || sp.date || "";
      const m = String(sp.paymentMethod || "Cash").trim();
      const isDigital = ['bank', 'mfs', 'card'].includes(m.toLowerCase()) || !!sp.bankAccountId;
      const amt = parseFloat(sp.amount) || 0;
      if (dt && !isDigital && amt > 0) {
        allCashEntries.push({
          id: sp.id,
          date: dt,
          type: "out",
          category: "supplier_payment",
          categoryName: isBn ? "মহাজন দেনা পরিশোধ" : "Supplier Payment",
          badgeClass: "badge-danger",
          icon: "🏭",
          refNo: sp.id,
          party: sp.supplierName || (isBn ? "সাপ্লায়ার" : "Supplier"),
          amount: amt,
          notes: sp.notes || (isBn ? "মহাজন বকেয়া শোধ" : "Supplier due payment"),
          rawType: "supplier_payment",
          rawId: sp.id
        });
      }
    });

    // J. Sales Return Cash Refund (বিক্রয় ফেরত নগদ প্রদান)
    (salesReturns || []).forEach(sr => {
      const dt = sr.createdAt || sr.date || "";
      const m = String(sr.refundMethod || "cash").toLowerCase();
      const amt = parseFloat(sr.totalReturnAmount || sr.total) || 0;
      if (dt && amt > 0 && (m.includes("cash") || m === "cash_refund")) {
        allCashEntries.push({
          id: sr.id,
          date: dt,
          type: "out",
          category: "sales_return",
          categoryName: isBn ? "বিক্রয় ফেরত প্রদান" : "Sales Return",
          badgeClass: "badge-danger",
          icon: "↩️",
          refNo: sr.returnNo || sr.id,
          party: sr.customerName || (isBn ? "ক্রেতা" : "Customer"),
          amount: amt,
          notes: isBn ? "পণ্য ফেরতের বিপরীতে কাস্টমারকে নগদ অর্থ ফেরত" : "Customer cash refund for return",
          rawType: "sales_return",
          rawId: sr.id
        });
      }
    });

    // K. Government Treasury VAT Deposit in Cash (সরকারি ভ্যাট ট্রেজারি চালান)
    (vatEntries || []).forEach(v => {
      const dt = v.date || v.createdAt || "";
      const m = String(v.paymentMethod || "Cash").trim();
      const isDigital = ['bank', 'mfs', 'card'].includes(m.toLowerCase()) || !!v.bankAccountId;
      const amt = parseFloat(v.taxAmount) || 0;
      if (dt && !isDigital && amt > 0 && v.type === "payment") {
        allCashEntries.push({
          id: v.id,
          date: dt,
          type: "out",
          category: "vat_treasury",
          categoryName: isBn ? "সরকারি ভ্যাট চালান" : "VAT Treasury Challan",
          badgeClass: "badge-warning",
          icon: "🏛️",
          refNo: v.challanNo || v.id,
          party: v.partyName || (isBn ? "জাতীয় রাজস্ব বোর্ড (NBR)" : "NBR Treasury"),
          amount: amt,
          notes: v.note || (isBn ? "ট্রেজারি চালানে সরকারি ভ্যাট পরিশোধ" : "VAT deposit via treasury challan"),
          rawType: "vat_payment",
          rawId: v.id
        });
      }
    });

    // 3. Chronological sorting (ascending) to compute Running Balance
    allCashEntries.sort((a, b) => new Date(a.date) - new Date(b.date));

    let runningBal = 0;
    let totalAllTimeIn = 0;
    let totalAllTimeOut = 0;

    allCashEntries.forEach(item => {
      if (item.type === "in") {
        runningBal += item.amount;
        totalAllTimeIn += item.amount;
      } else {
        runningBal -= item.amount;
        totalAllTimeOut += item.amount;
      }
      item.runningBalance = runningBal;
    });

    const currentNetCashBalance = runningBal;

    // 4. Filtering with robust local calendar date bounds (immune to UTC timezone shifts)
    const typeFilter = window.App.cashLedgerTypeFilter || "all"; // 'all' | 'in' | 'out'
    const categoryFilter = window.App.cashLedgerCategoryFilter || "all";
    const range = window.App.cashLedgerDateRange || "this_month";
    const customStart = window.App.cashLedgerCustomStart || new Date().toISOString().split("T")[0];
    const customEnd = window.App.cashLedgerCustomEnd || new Date().toISOString().split("T")[0];
    const searchQuery = (window.App.cashLedgerSearchQuery || "").trim().toLowerCase();

    const now = new Date();
    let startDate = new Date();
    let endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    if (range === "today") {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    } else if (range === "yesterday") {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59, 999);
    } else if (range === "last_7") {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    } else if (range === "this_month") {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    } else if (range === "last_month") {
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    } else if (range === "this_year") {
      startDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
    } else if (range === "all") {
      startDate = new Date(1970, 0, 1);
      endDate = new Date(2099, 11, 31, 23, 59, 59, 999);
    } else if (range === "custom") {
      startDate = new Date(customStart + "T00:00:00");
      endDate = new Date(customEnd + "T23:59:59.999");
    }

    const normalizeEntryDate = (dStr) => {
      if (!dStr) return null;
      if (typeof dStr !== "string") return new Date(dStr);
      // For pure YYYY-MM-DD, parse at local noon to avoid UTC day-offset issues
      if (/^\d{4}-\d{2}-\d{2}$/.test(dStr)) {
        return new Date(dStr + "T12:00:00");
      }
      return new Date(dStr);
    };

    const inRange = (dStr) => {
      const d = normalizeEntryDate(dStr);
      if (!d || isNaN(d.getTime())) return false;
      return d >= startDate && d <= endDate;
    };

    let filtered = allCashEntries.filter(e => inRange(e.date));

    if (typeFilter !== "all") {
      filtered = filtered.filter(e => e.type === typeFilter);
    }
    if (categoryFilter !== "all") {
      filtered = filtered.filter(e => e.category === categoryFilter);
    }
    if (searchQuery) {
      filtered = filtered.filter(e => {
        const ref = (e.refNo || "").toLowerCase();
        const party = (e.party || "").toLowerCase();
        const notes = (e.notes || "").toLowerCase();
        const cat = (e.categoryName || "").toLowerCase();
        return ref.includes(searchQuery) || party.includes(searchQuery) || notes.includes(searchQuery) || cat.includes(searchQuery);
      });
    }

    // Totals for filtered period
    let periodIn = 0;
    let periodOut = 0;
    filtered.forEach(e => {
      if (e.type === "in") periodIn += e.amount;
      else periodOut += e.amount;
    });
    const periodNet = periodIn - periodOut;

    // Display newest first
    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    // Save for export / print
    window.App._cachedCashLedgerFiltered = filtered;
    window.App._cachedCashLedgerSummary = {
      periodIn,
      periodOut,
      periodNet,
      totalAllTimeIn,
      totalAllTimeOut,
      currentNetCashBalance,
      range
    };

    // Universal Pagination for Cash Ledger
    const totalFilteredCount = filtered.length;
    const itemsPerPage = getItemsPerPage("cash_ledger");
    const currentPage = getActivePage("cash_ledger");
    const totalPages = Math.max(1, Math.ceil(totalFilteredCount / itemsPerPage));
    const activePage = (currentPage > totalPages && totalPages > 0) ? totalPages : Math.max(1, currentPage);
    if (activePage !== currentPage) {
      setActivePage("cash_ledger", activePage);
    }
    const startIndex = (activePage - 1) * itemsPerPage;
    const paginatedCashEntries = filtered.slice(startIndex, startIndex + itemsPerPage);

    // Register pagination callback
    if (!window.App._paginationCallbacks) window.App._paginationCallbacks = {};
    window.App._paginationCallbacks["cash_ledger"] = function() {
      renderCashLedger(document.getElementById("viewContainer"));
    };

    container.innerHTML = `
      <div class="card" style="box-shadow:none; border:none; background:transparent;">
        <!-- Header -->
        <div class="card-header" style="flex-wrap:wrap; gap:12px; background:var(--bg-surface); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px;">
          <div>
            <h2 class="card-title" style="display:flex; align-items:center; gap:8px; margin:0;">
              <span>📖</span>
              <span>${_txt("Cash Ledger & Cash Book", "দোকানের ক্যাশ খতিয়ান (রোকড় বই)")}</span>
            </h2>
            <div style="font-size:12px; color:var(--text-muted); margin-top:3px;">
              ${_txt("Real-time chronological tracking of all cash in, cash out & running drawer balance", "ক্যাশ ড্রয়ারে টাকা কখন কোথায় যাচ্ছে, কোথা থেকে আসছে এবং চলমান ক্যাশ জেরের পূর্ণাঙ্গ খতিয়ান")}
            </div>
          </div>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <button class="btn btn-sm btn-outline" onclick="App.refreshCashLedger()" title="${_txt('Refresh & Re-sync Cash Ledger', 'ক্যাশ খতিয়ান ও জেনারেল লেজার পুনরায় সিঙ্ক করুন')}">
              🔄 ${_txt("Refresh & Sync", "রিফ্রেশ ও সিঙ্ক")}
            </button>
            <button class="btn btn-sm btn-outline" onclick="App.openAddExpenseModal()" title="${_txt('Add Expense', 'খরচ লিখুন')}">
              💸 ${_txt("+ Expense", "+ খরচ লিখুন")}
            </button>
            <button class="btn btn-sm btn-outline" onclick="App.openAddIncomeModal()" title="${_txt('Add Income', 'অন্যান্য আয়')}">
              💰 ${_txt("+ Income", "+ অন্যান্য আয়")}
            </button>
            <button class="btn btn-sm btn-outline" onclick="App.openBankDepositModal()" title="${_txt('Deposit Cash to Bank', 'ব্যাংকে ক্যাশ জমা')}">
              🏦 ${_txt("Bank Deposit", "ব্যাংকে ক্যাশ জমা")}
            </button>
            <button class="btn btn-sm btn-outline" onclick="App.exportCashLedgerCSV()">
              📥 ${_txt("Export CSV", "এক্সপোর্ট")}
            </button>
            <button class="btn btn-sm btn-primary" onclick="App.printCashLedger()">
              🖨️ ${_txt("Print Ledger", "প্রিন্ট")}
            </button>
            <button class="btn btn-sm btn-outline" onclick="App.navigate('cash_closing')">
              💼 ${_txt("Cash Closing", "ক্যাশ ক্লোজিং")}
            </button>
          </div>
        </div>

        <!-- 4 Stat Summary KPI Grid in Responsive 2x2 Grid -->
        <div class="product-kpi-grid" style="margin-bottom:16px;">
          <div class="product-kpi-card" style="border-left: 4px solid var(--primary);">
            <div class="product-kpi-label">💵 ${_txt("CURRENT CASH BALANCE", "বর্তমান ক্যাশ ড্রয়ার স্থিতি")}</div>
            <div class="product-kpi-val" style="color:var(--primary); font-family:monospace; font-size:18px;">${formatMoney(currentNetCashBalance)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">
              ${_txt("Total In:", "মোট জমা:")} <strong>${formatMoney(totalAllTimeIn)}</strong> | ${_txt("Total Out:", "মোট খরচ:")} <strong>${formatMoney(totalAllTimeOut)}</strong>
            </div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid #16a34a;">
            <div class="product-kpi-label">📥 ${_txt("CASH INFLOWS (DEBITS)", "মেয়াদে মোট ক্যাশ জমা")}</div>
            <div class="product-kpi-val" style="color:#16a34a; font-family:monospace; font-size:18px;">+${formatMoney(periodIn)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${_txt("Sales, dues & cash receipts in period", "বিক্রি, বাকি আদায় ও যাবতীয় ক্যাশ প্রাপ্তি")}</div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid #dc2626;">
            <div class="product-kpi-label">📤 ${_txt("CASH OUTFLOWS (CREDITS)", "মেয়াদে মোট ক্যাশ খরচ")}</div>
            <div class="product-kpi-val" style="color:#dc2626; font-family:monospace; font-size:18px;">-${formatMoney(periodOut)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${_txt("Purchases, expenses, challans & drops", "ক্রয়, দোকান খরচ, ভ্যাট চালান ও ব্যাংক ড্রপ")}</div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid ${periodNet >= 0 ? '#10b981' : '#f59e0b'};">
            <div class="product-kpi-label">⚖️ ${_txt("PERIOD NET CASH FLOW", "মেয়াদের নিট ক্যাশ প্রবৃদ্ধি (Net Flow)")}</div>
            <div class="product-kpi-val" style="color:${periodNet >= 0 ? '#10b981' : '#f59e0b'}; font-family:monospace; font-size:18px;">${periodNet >= 0 ? '+' : ''}${formatMoney(periodNet)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${periodNet >= 0 ? _txt("Net cash surplus in period", "নির্বাচিত সময়ে ক্যাশ উদ্বৃত্ত রয়েছে") : _txt("Net cash outflow exceeded inflow", "নির্বাচিত সময়ে খরচ বেশি ছিল")}</div>
          </div>
        </div>

        <!-- Mode & Filter Toolbar -->
        <div style="background:var(--bg-surface); padding:12px; border-radius:8px; margin-bottom:16px; border:1px solid var(--border-color); display:flex; flex-direction:column; gap:10px;">
          
          <!-- Mode Tabs & Category Dropdown -->
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; border-bottom:1px solid var(--border-color); padding-bottom:8px;">
            <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
              <span style="font-size:12px; font-weight:700; color:var(--text-muted);">${_txt("Mode:", "প্রদর্শন মোড:")}</span>
              <button class="btn btn-xs ${typeFilter === 'all' ? 'btn-primary' : 'btn-outline'}" onclick="App.setCashLedgerTypeFilter('all')">
                📋 ${_txt("All Cash", "সব লেনদেন")}
              </button>
              <button class="btn btn-xs ${typeFilter === 'in' ? 'btn-success' : 'btn-outline'}" style="font-weight:700;" onclick="App.setCashLedgerTypeFilter('in')">
                📥 ${_txt("Cash In (+)", "ক্যাশ জমা সমূহ (+)")}
              </button>
              <button class="btn btn-xs ${typeFilter === 'out' ? 'btn-danger' : 'btn-outline'}" style="font-weight:700;" onclick="App.setCashLedgerTypeFilter('out')">
                📤 ${_txt("Cash Out (-)", "ক্যাশ খরচ সমূহ (-)")}
              </button>
            </div>

            <div style="display:flex; align-items:center; gap:6px;">
              <span style="font-size:12px; font-weight:700; color:var(--text-muted);">${_txt("Category:", "খাত ফিল্টার:")}</span>
              <select id="cashLedgerCategorySelect" class="form-control" style="height:32px; font-size:12px; font-weight:600; width:180px;" onchange="App.setCashLedgerCategoryFilter(this.value)">
                <option value="all" ${categoryFilter === 'all' ? 'selected' : ''}>${_txt("All Categories", "সব খাত")}</option>
                <option value="sales" ${categoryFilter === 'sales' ? 'selected' : ''}>🛒 ${_txt("Cash Sales", "নগদ বিক্রি ও ডাউনপেমেন্ট")}</option>
                <option value="due_collection" ${categoryFilter === 'due_collection' ? 'selected' : ''}>👤 ${_txt("Due & EMI Collections", "বকেয়া ও কিস্তি আদায়")}</option>
                <option value="income" ${categoryFilter === 'income' ? 'selected' : ''}>💰 ${_txt("Other Income", "অন্যান্য আয়")}</option>
                <option value="purchases" ${categoryFilter === 'purchases' ? 'selected' : ''}>🚚 ${_txt("Purchases", "নগদ ক্রয় ও মহাজন অগ্রিম")}</option>
                <option value="expenses" ${categoryFilter === 'expenses' ? 'selected' : ''}>💸 ${_txt("Shop Expenses", "দোকান খরচ")}</option>
                <option value="staff_salary" ${categoryFilter === 'staff_salary' ? 'selected' : ''}>👔 ${_txt("Staff Salary", "স্টাফ বেতন ও ভাতা")}</option>
                <option value="staff_loan" ${categoryFilter === 'staff_loan' ? 'selected' : ''}>🤝 ${_txt("Staff Loans", "স্টাফ ঋণ প্রদান")}</option>
                <option value="supplier_payment" ${categoryFilter === 'supplier_payment' ? 'selected' : ''}>🏭 ${_txt("Supplier Payments", "মহাজন দেনা পরিশোধ")}</option>
                <option value="sales_return" ${categoryFilter === 'sales_return' ? 'selected' : ''}>↩️ ${_txt("Sales Returns", "বিক্রয় ফেরত প্রদান")}</option>
                <option value="purchase_return" ${categoryFilter === 'purchase_return' ? 'selected' : ''}>📦 ${_txt("Purchase Returns", "ক্রয় ফেরত জমা")}</option>
                <option value="vat_treasury" ${categoryFilter === 'vat_treasury' ? 'selected' : ''}>🏛️ ${_txt("VAT Challan", "সরকারি ভ্যাট চালান")}</option>
                <option value="bank_transfer" ${categoryFilter === 'bank_transfer' ? 'selected' : ''}>🏦 ${_txt("Bank Transfers", "ব্যাংক ড্রপ ও উত্তোলন")}</option>
                <option value="capital" ${categoryFilter === 'capital' ? 'selected' : ''}>💼 ${_txt("Capital Investment", "মূলধন বিনিয়োগ")}</option>
                <option value="drawings" ${categoryFilter === 'drawings' ? 'selected' : ''}>👤 ${_txt("Drawings", "মালিকের ব্যক্তিগত উত্তোলন")}</option>
              </select>
            </div>
          </div>

          <!-- Date Range Dropdown & Search -->
          <div class="smp-ms-toolbar" style="grid-template-columns:repeat(auto-fit, minmax(175px, 1fr));">
            ${(() => {
              window.App.registerMsHandler("cashDateMs", (vals) => {
                if (vals && vals[0]) window.App.setCashLedgerDateRange(vals[0]);
              });
              return window.App.buildMultiSelectHtml({
                id: "cashDateMs",
                ariaLabel: _txt("Cash Ledger Date Range", "ক্যাশ খতিয়ান তারিখ সীমা"),
                labelPrefix: _txt("Period:", "সময়:"),
                selected: [range],
                singleMode: true,
                compact: true,
                items: [
                  { value: "today", label: _txt("Today", "আজ") },
                  { value: "yesterday", label: _txt("Yesterday", "গতকাল") },
                  { value: "last_7", label: _txt("Last 7 Days", "গত ৭ দিন") },
                  { value: "this_month", label: _txt("This Month", "চলতি মাস") },
                  { value: "last_month", label: _txt("Last Month", "গত মাস") },
                  { value: "this_year", label: _txt("This Year", "চলতি বছর") },
                  { value: "all", label: _txt("All Time", "সব সময়") },
                  { value: "custom", label: _txt("Custom Range", "কাস্টম তারিখ") },
                ]
              });
            })()}
            <div style="display:flex; gap:6px; align-items:center;">
              <input type="text" id="cashLedgerSearchInput" class="form-control" style="height:36px; font-size:12px; width:100%;" placeholder="${_txt('Search voucher, particulars, supplier, customer...', 'ভাউচার নং, বিবরণ, পক্ষ বা নোট দিয়ে খুঁজুন...')}" value="${escapeHtml(searchQuery)}" onkeyup="if(event.key==='Enter') App.applyCashLedgerFilter()" />
              <button class="btn btn-sm btn-primary" style="height:36px; padding:0 12px; white-space:nowrap;" onclick="App.applyCashLedgerFilter()">
                🔍 ${_txt("Apply", "প্রয়োগ")}
              </button>
            </div>
          </div>

          <!-- Custom Range Input -->
          <div style="display:${range === 'custom' ? 'flex' : 'none'}; flex-wrap:wrap; gap:10px; align-items:center;">
            <div style="display:flex; align-items:center; gap:6px;">
              <span style="font-size:12px; font-weight:600;">${_txt("Start:", "শুরু:")}</span>
              <input type="date" id="cashLedgerCustomStart" class="form-control" style="width:145px; height:32px; font-size:12px;" value="${customStart}" />
            </div>
            <div style="display:flex; align-items:center; gap:6px;">
              <span style="font-size:12px; font-weight:600;">${_txt("End:", "শেষ:")}</span>
              <input type="date" id="cashLedgerCustomEnd" class="form-control" style="width:145px; height:32px; font-size:12px;" value="${customEnd}" />
            </div>
          </div>
        </div>

        <!-- List Info Bar (Top) -->
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
          <div style="font-size:13.5px; font-weight:700; color:var(--text-main); display:flex; align-items:center; gap:8px;">
            <span>📜 ${_txt("Transactions Log", "ক্যাশ লেনদেন রেজিস্টার")}</span>
            <span style="font-size:11px; background:var(--primary-lt); color:var(--primary); padding:2px 8px; border-radius:12px; font-weight:700; font-family:monospace;">${totalFilteredCount}</span>
          </div>
        </div>

        <!-- Cash Ledger Transactions Accounting Ledger Table -->
        <div class="responsive-desktop-table table-container" style="overflow-x:auto; background:var(--bg-surface); border:1px solid var(--border-color); border-radius:10px; margin-bottom:12px; box-shadow:0 1px 3px rgba(0,0,0,0.03);">
          <table class="table" style="width:100%; font-size:12.5px; border-collapse:collapse; min-width:850px;">
            <thead>
              <tr style="border-bottom:1px solid var(--border-color); background:var(--bg-surface-alt);">
                <th style="padding:11px 10px; width:130px;">${_txt("Date & Time", "তারিখ ও সময়")}</th>
                <th style="padding:11px 10px; width:120px;">${_txt("Ref / Voucher", "ভাউচার / রেফারেন্স")}</th>
                <th style="padding:11px 10px; width:140px;">${_txt("Category", "খাত")}</th>
                <th style="padding:11px 10px;">${_txt("Particulars / Party & Notes", "বিবরণ, পক্ষ ও নোট")}</th>
                <th style="padding:11px 10px; text-align:right; width:125px; color:#16a34a;">${_txt("Cash In (+)", "ক্যাশ জমা (+)")}</th>
                <th style="padding:11px 10px; text-align:right; width:125px; color:#dc2626;">${_txt("Cash Out (-)", "ক্যাশ খরচ (-)")}</th>
                <th style="padding:11px 10px; text-align:right; width:135px; color:var(--primary);">${_txt("Running Balance", "চলমান ক্যাশ জের")}</th>
                <th style="padding:11px 10px; text-align:center; width:110px;">${_txt("Action", "অ্যাকশন")}</th>
              </tr>
            </thead>
            <tbody>
              ${paginatedCashEntries.length === 0 ? `
                <tr>
                  <td colspan="8" style="text-align:center; padding:36px; color:var(--text-muted);">
                    <div style="font-size:32px; margin-bottom:6px;">📖</div>
                    <div style="font-weight:700;">${_txt("No cash transactions found for selected filter", "মনোনীত ফিল্টারের মধ্যে কোনো ক্যাশ লেনদেনের রেকর্ড পাওয়া যায়নি")}</div>
                  </td>
                </tr>
              ` : paginatedCashEntries.map((item, idx) => {
                const isIn = item.type === "in";
                const rowClickHandler = item.rawType === "sale" ? `App.openUnifiedChallanModal('sale', '${item.rawId}')`
                  : item.rawType === "purchase" ? `App.openUnifiedChallanModal('purchase', '${item.rawId}')`
                  : item.rawType === "expense" ? `App.openUnifiedChallanModal('expense', '${item.rawId}')`
                  : item.rawType === "income" ? `App.openUnifiedChallanModal('income', '${item.rawId}')`
                  : item.rawType === "customer_payment" ? `App.openUnifiedChallanModal('customer_payment', '${item.rawId}')`
                  : item.rawType === "supplier_payment" ? `App.openUnifiedChallanModal('supplier_payment', '${item.rawId}')`
                  : item.rawType === "vat_payment" ? `App.openUnifiedChallanModal('vat', '${item.rawId}')`
                  : item.rawType === "bank_tx" ? `App.openUnifiedChallanModal('bank', '${item.rawId}')` : "";

                return `
                  <tr style="border-bottom:1px solid var(--border-color); background:${idx % 2 === 0 ? 'transparent' : 'rgba(0,0,0,0.01)'}; ${rowClickHandler ? 'cursor:pointer;' : ''}" ${rowClickHandler ? `onclick="${rowClickHandler}" title="${_txt('Click to view challan / voucher', 'চালান বা ভাউচার দেখতে ক্লিক করুন')}"` : ''}>
                    <td style="padding:10px; white-space:nowrap;">
                      <strong style="color:var(--text-main);">${formatDate(item.date)}</strong>
                      <div style="font-size:10.5px; color:var(--text-muted);">${formatTime(item.date)}</div>
                    </td>
                    <td style="padding:10px; font-family:monospace; font-weight:700; white-space:nowrap;">
                      #${item.refNo}
                    </td>
                    <td style="padding:10px; white-space:nowrap;">
                      <span class="badge ${item.badgeClass || (isIn ? 'badge-success' : 'badge-danger')}" style="font-weight:700; font-size:11px; padding:3px 8px;">
                        ${item.icon || (isIn ? '📥' : '📤')} ${item.categoryName}
                      </span>
                    </td>
                    <td style="padding:10px;">
                      <div style="font-weight:700; color:var(--text-main); font-size:13px;">${escapeHtml(item.party)}</div>
                      <div style="font-size:11px; color:var(--text-muted); line-height:1.35; margin-top:2px;">${escapeHtml(item.notes || "")}</div>
                    </td>
                    <td style="padding:10px; text-align:right; font-family:monospace; font-weight:700; color:#16a34a; white-space:nowrap; background:${isIn ? 'rgba(22,163,74,0.03)' : 'transparent'};">
                      ${isIn ? `+${formatMoney(item.amount)}` : "-"}
                    </td>
                    <td style="padding:10px; text-align:right; font-family:monospace; font-weight:700; color:#dc2626; white-space:nowrap; background:${!isIn ? 'rgba(220,38,38,0.03)' : 'transparent'};">
                      ${!isIn ? `-${formatMoney(item.amount)}` : "-"}
                    </td>
                    <td style="padding:10px; text-align:right; font-family:monospace; font-weight:700; color:var(--primary); white-space:nowrap; background:rgba(15, 118, 110, 0.03);">
                      ${formatMoney(item.runningBalance)}
                    </td>
                    <td style="padding:10px; text-align:center; white-space:nowrap;" onclick="event.stopPropagation();">
                      ${item.rawType === "sale" ? `
                        <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.viewInvoiceByNo('${item.rawId}')" title="${_txt('View Sales Memo', 'মেমো দেখুন')}">👁️ ${_txt("Memo", "মেমো")}</button>
                      ` : item.rawType === "purchase" ? `
                        <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.viewPurchaseDetails('${item.rawId}')" title="${_txt('View Purchase Invoice', 'ক্রয় চালান দেখুন')}">🚚 ${_txt("Invoice", "চালান")}</button>
                      ` : item.rawType === "expense" ? `
                        <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.openExpenseActionsModal('${item.rawId}')" title="${_txt('View Expense Voucher', 'খরচের হিসাব')}">💸 ${_txt("Expense", "খরচ")}</button>
                      ` : item.rawType === "income" ? `
                        <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.openIncomeActionsModal('${item.rawId}')" title="${_txt('View Income Voucher', 'আয়ের হিসাব')}">💰 ${_txt("Income", "আয়")}</button>
                      ` : item.rawType === "vat_payment" ? `
                        <button class="btn btn-xs btn-success" style="font-weight:700;" onclick="event.stopPropagation(); App.openVatChallanReceiptModal('${item.rawId}')" title="${_txt('Treasury Challan Slip', 'ট্রেজারি চালান স্লিপ')}">📜 ${_txt("Receipt", "রসিদ")}</button>
                      ` : item.rawType === "customer_payment" ? `
                        <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.openPaymentReceiptPrintPreview('${item.rawId}', 'customer')" title="${_txt('Payment Receipt Slip', 'টাকা জমার রসিদ')}">📜 ${_txt("Receipt", "রসিদ")}</button>
                      ` : item.rawType === "supplier_payment" ? `
                        <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.openPaymentReceiptPrintPreview('${item.rawId}', 'supplier')" title="${_txt('Supplier Payment Slip', 'পরিশোধের রসিদ')}">📜 ${_txt("Receipt", "রসিদ")}</button>
                      ` : item.rawType === "bank_tx" ? `
                        <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.openBankTransactionVoucher('${item.rawId}')" title="${_txt('Bank Transfer Slip', 'ব্যাংক স্লিপ')}">🏦 ${_txt("Slip", "স্লিপ")}</button>
                      ` : item.rawType === "staff_payroll" ? `
                        <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.openStaffPayslipPrintPreview('${item.rawId}')" title="${_txt('Staff Payslip', 'বেতন স্লিপ')}">👔 ${_txt("Payslip", "স্লিপ")}</button>
                      ` : (item.rawType === "staff_loan" && (typeof window.App?.isModuleEnabled !== "function" || window.App.isModuleEnabled("staff_payroll"))) ? `
                        <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.navigate('staff')" title="${_txt('Staff Loan Record', 'স্টাফ ঋণ বিবরণ')}">🤝 ${_txt("Loan", "ঋণ")}</button>
                      ` : `
                        <span style="font-size:11px; color:var(--text-muted);">-</span>
                      `}
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
            <tfoot style="background:var(--bg-surface-alt); border-top:2px solid var(--border-color); font-weight:700;">
              <tr>
                <td colspan="4" style="padding:11px 10px; text-align:right; font-size:13px; color:var(--text-main);">
                  ${_txt("Total for Filtered Period:", "নির্বাচিত মেয়াদের সর্বমোট:")}
                </td>
                <td style="padding:11px 10px; text-align:right; font-family:monospace; font-size:14px; color:#16a34a; white-space:nowrap;">
                  +${formatMoney(periodIn)}
                </td>
                <td style="padding:11px 10px; text-align:right; font-family:monospace; font-size:14px; color:#dc2626; white-space:nowrap;">
                  -${formatMoney(periodOut)}
                </td>
                <td style="padding:11px 10px; text-align:right; font-family:monospace; font-size:15px; color:var(--primary); white-space:nowrap; background:rgba(15, 118, 110, 0.04);">
                  ${formatMoney(currentNetCashBalance)}
                </td>
                <td style="padding:11px 10px; text-align:center; font-size:11px; color:var(--text-muted);">
                  ${_txt("Net Balance", "ক্যাশ স্থিতি")}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <!-- Enhanced Touch-Friendly Mobile Cards View -->
        <div class="responsive-mobile-list" style="gap:10px; margin-bottom:14px;">
          ${paginatedCashEntries.length === 0 ? `
            <div class="empty-state" style="padding:24px;">
              <div style="font-size:32px; margin-bottom:6px;">📖</div>
              <div style="font-weight:700;">${_txt("No cash transactions found for selected filter", "মনোনীত ফিল্টারের মধ্যে কোনো ক্যাশ লেনদেনের রেকর্ড পাওয়া যায়নি")}</div>
            </div>
          ` : paginatedCashEntries.map((item) => {
            const isIn = item.type === "in";
            return `
              <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);">
                <div class="amc-header" style="align-items:flex-start; margin-bottom:8px;">
                  <div class="amc-header-left" style="gap:10px;">
                    <div class="amc-icon" style="width:42px; height:42px; border-radius:10px; background:${isIn ? 'rgba(22,163,74,0.1)' : 'rgba(220,38,38,0.1)'}; color:${isIn ? '#16a34a' : '#dc2626'}; font-size:20px; font-weight:700; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                      ${isIn ? '📥' : '📤'}
                    </div>
                    <div class="amc-title-box" style="min-width:0;">
                      <div class="amc-title" style="font-size:14px; font-weight:700; color:var(--text-main); margin-bottom:2px;">${escapeHtml(item.party)}</div>
                      <div class="amc-subtitle" style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <span style="font-family:monospace; font-weight:700; color:var(--primary);">#${item.refNo}</span>
                        <span>•</span>
                        <span>${formatDate(item.date)} ${formatTime(item.date)}</span>
                      </div>
                    </div>
                  </div>
                  <span class="badge ${item.badgeClass || (isIn ? 'badge-success' : 'badge-danger')}" style="font-weight:700; font-size:10.5px; padding:3px 8px;">
                    ${item.categoryName}
                  </span>
                </div>

                ${item.notes ? `
                  <div style="font-size:11.5px; color:var(--text-muted); background:var(--bg-surface-alt); padding:6px 10px; border-radius:6px; margin-bottom:8px; border:1px solid var(--border-color);">
                    📝 ${escapeHtml(item.notes)}
                  </div>
                ` : ''}

                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:6px; margin-bottom:8px;">
                  <div style="background:var(--bg-surface-alt); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                    <div style="font-size:10.5px; color:var(--text-muted); font-weight:600;">${isIn ? _txt("Cash In (+)", "ক্যাশ জমা (+)") : _txt("Cash Out (-)", "ক্যাশ খরচ (-)")}</div>
                    <div style="font-size:15px; font-weight:700; color:${isIn ? '#16a34a' : '#dc2626'}; font-family:monospace; margin:2px 0;">
                      ${isIn ? '+' : '-'}${formatMoney(item.amount)}
                    </div>
                  </div>
                  <div style="background:var(--bg-surface-alt); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                    <div style="font-size:10.5px; color:var(--text-muted); font-weight:600;">${_txt("Running Balance", "চলমান ক্যাশ স্থিতি")}</div>
                    <div style="font-size:15px; font-weight:700; color:var(--primary); font-family:monospace; margin:2px 0;">
                      ${formatMoney(item.runningBalance)}
                    </div>
                  </div>
                </div>

                <div class="product-mobile-card-actions" style="margin-top:6px;">
                  ${item.rawType === "sale" ? `
                    <button type="button" class="product-quick-btn" style="background:var(--primary-lt); color:var(--primary);" onclick="App.viewInvoiceByNo('${item.rawId}')">
                      👁️ ${_txt("View Sales Memo", "মেমো দেখুন")}
                    </button>
                  ` : item.rawType === "purchase" ? `
                    <button type="button" class="product-quick-btn" style="background:var(--primary-lt); color:var(--primary);" onclick="App.viewPurchaseDetails('${item.rawId}')">
                      🚚 ${_txt("Purchase Invoice", "ক্রয় চালান দেখুন")}
                    </button>
                  ` : item.rawType === "expense" ? `
                    <button type="button" class="product-quick-btn" onclick="App.openExpenseActionsModal('${item.rawId}')">
                      💸 ${_txt("Expense Voucher", "খরচ ভাউচার")}
                    </button>
                  ` : item.rawType === "income" ? `
                    <button type="button" class="product-quick-btn" onclick="App.openIncomeActionsModal('${item.rawId}')">
                      💰 ${_txt("Income Voucher", "আয় ভাউচার")}
                    </button>
                  ` : item.rawType === "vat_payment" ? `
                    <button type="button" class="product-quick-btn" style="background:var(--success-lt); color:var(--success);" onclick="App.openVatChallanReceiptModal('${item.rawId}')">
                      📜 ${_txt("Treasury Receipt", "ট্রেজারি চালান স্লিপ")}
                    </button>
                  ` : item.rawType === "customer_payment" ? `
                    <button type="button" class="product-quick-btn" onclick="App.openPaymentReceiptPrintPreview('${item.rawId}', 'customer')">
                      📜 ${_txt("Collection Receipt", "টাকা জমার রসিদ")}
                    </button>
                  ` : item.rawType === "supplier_payment" ? `
                    <button type="button" class="product-quick-btn" onclick="App.openPaymentReceiptPrintPreview('${item.rawId}', 'supplier')">
                      📜 ${_txt("Payment Receipt", "পরিশোধের রসিদ")}
                    </button>
                  ` : item.rawType === "bank_tx" ? `
                    <button type="button" class="product-quick-btn" onclick="App.openBankTransactionVoucher('${item.rawId}')">
                      🏦 ${_txt("Bank Voucher", "ব্যাংক স্লিপ")}
                    </button>
                  ` : item.rawType === "staff_payroll" ? `
                    <button type="button" class="product-quick-btn" onclick="App.openStaffPayslipPrintPreview('${item.rawId}')">
                      👔 ${_txt("Staff Payslip", "বেতন স্লিপ")}
                    </button>
                  ` : (item.rawType === "staff_loan" && (typeof window.App?.isModuleEnabled !== "function" || window.App.isModuleEnabled("staff_payroll"))) ? `
                    <button type="button" class="product-quick-btn" onclick="App.navigate('staff')">
                      🤝 ${_txt("Staff Loan Record", "স্টাফ ঋণ")}
                    </button>
                  ` : `
                    <div style="font-size:11px; color:var(--text-muted); text-align:center;">—</div>
                  `}
                </div>
              </div>
            `;
          }).join("")}
        </div>

        <!-- Bottom Pagination -->
        <div style="display:flex; justify-content:center; align-items:center; margin-top:14px; margin-bottom:8px;">
          ${renderPagination("cash_ledger", totalFilteredCount)}
        </div>
      </div>
    `;
  }
  async function renderInventoryValuation(container) {
    const products = await dbGetAll("products");
    const categories = await dbGetAll("categories");
    const productCategories = categories.filter(c => c.type === "product" || !c.type);
    window.App.cachedProducts = products;
    window.App.cachedCategories = productCategories;

    // Default filters
    if (!window.App.invValCategoryFilter) window.App.invValCategoryFilter = "all";
    if (!window.App.invValStockFilter) window.App.invValStockFilter = "all";
    if (!window.App.invValSortBy) window.App.invValSortBy = "cost_desc";

    // Overall Totals (Calculated from all active products)
    let totalCost = 0;
    let totalRetail = 0;
    let totalQty = 0;
    let activeItemsCount = 0;
    let zeroStockCount = 0;
    let lowStockCount = 0;

    const catMap = {};

    products.forEach(p => {
      const stock = parseFloat(p.currentStock) || 0;
      const cost = parseFloat(p.purchasePrice || p.costPrice) || 0;
      const retail = parseFloat(p.sellingPrice || p.price) || 0;
      const min = parseFloat(p.minStock) || 5;

      const catName = p.category || "General";
      if (!catMap[catName]) {
        catMap[catName] = { name: catName, count: 0, qty: 0, cost: 0, retail: 0, profit: 0 };
      }
      catMap[catName].count += 1;

      if (stock > 0) {
        activeItemsCount += 1;
        totalQty += stock;
        const itemCost = stock * cost;
        const itemRetail = stock * retail;
        totalCost += itemCost;
        totalRetail += itemRetail;

        catMap[catName].qty += stock;
        catMap[catName].cost += itemCost;
        catMap[catName].retail += itemRetail;
        catMap[catName].profit += (itemRetail - itemCost);

        if (stock <= min) lowStockCount += 1;
      } else {
        zeroStockCount += 1;
      }
    });

    const potentialProfit = Math.max(0, totalRetail - totalCost);
    const potentialMargin = totalRetail > 0 ? ((potentialProfit / totalRetail) * 100).toFixed(1) : "0";

    // Filter products
    let filtered = [...products];

    // 1. Search Query Filter
    if (window.App.invValSearchQuery) {
      const q = window.App.invValSearchQuery.toLowerCase().trim();
      filtered = filtered.filter(p =>
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.barcode && p.barcode.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q))
      );
    }

    // 2. Category Filter
    if (window.App.invValCategoryFilter && window.App.invValCategoryFilter !== "all") {
      filtered = filtered.filter(p => (p.category || "General") === window.App.invValCategoryFilter);
    }

    // 3. Stock Status Filter
    if (window.App.invValStockFilter === "in_stock") {
      filtered = filtered.filter(p => (parseFloat(p.currentStock) || 0) > 0);
    } else if (window.App.invValStockFilter === "low_stock") {
      filtered = filtered.filter(p => {
        const s = parseFloat(p.currentStock) || 0;
        const min = parseFloat(p.minStock) || 5;
        return s > 0 && s <= min;
      });
    } else if (window.App.invValStockFilter === "out_of_stock") {
      filtered = filtered.filter(p => (parseFloat(p.currentStock) || 0) <= 0);
    }

    // 4. Sorting
    const sortBy = window.App.invValSortBy || "cost_desc";
    filtered.sort((a, b) => {
      const stockA = Math.max(0, parseFloat(a.currentStock) || 0);
      const stockB = Math.max(0, parseFloat(b.currentStock) || 0);
      const costA = parseFloat(a.purchasePrice || a.costPrice) || 0;
      const costB = parseFloat(b.purchasePrice || b.costPrice) || 0;
      const sellA = parseFloat(a.sellingPrice || a.price) || 0;
      const sellB = parseFloat(b.sellingPrice || b.price) || 0;

      const totalCostA = stockA * costA;
      const totalCostB = stockB * costB;
      const profitA = (stockA * sellA) - totalCostA;
      const profitB = (stockB * sellB) - totalCostB;
      const marginA = sellA > 0 ? ((sellA - costA) / sellA) : 0;
      const marginB = sellB > 0 ? ((sellB - costB) / sellB) : 0;

      if (sortBy === "cost_desc") return totalCostB - totalCostA;
      if (sortBy === "cost_asc") return totalCostA - totalCostB;
      if (sortBy === "profit_desc") return profitB - profitA;
      if (sortBy === "margin_desc") return marginB - marginA;
      if (sortBy === "qty_desc") return stockB - stockA;
      if (sortBy === "name_asc") return (a.name || "").localeCompare(b.name || "");
      return 0;
    });

    // Pagination Calculation
    const totalFilteredCount = filtered.length;
    const itemsPerPage = getItemsPerPage("inventory_valuation");
    const currentPage = getActivePage("inventory_valuation");
    const totalPages = Math.max(1, Math.ceil(totalFilteredCount / itemsPerPage));
    const activePage = (currentPage > totalPages && totalPages > 0) ? totalPages : currentPage;
    if (activePage !== currentPage) {
      setActivePage("inventory_valuation", activePage);
    }
    const startIndex = (activePage - 1) * itemsPerPage;
    const paginatedProducts = filtered.slice(startIndex, startIndex + itemsPerPage);

    const categoryList = Object.values(catMap).sort((a, b) => b.cost - a.cost);

    container.innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <!-- Header -->
        <div class="card-header" style="align-items: center; flex-wrap: wrap; gap: 10px;">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.goBack('products')" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; height:36px; padding:0 12px; border-radius:8px;" title="${_txt('Back to previous page', 'পূর্ববর্তী পেজে ফিরে যান')}">
              <span>⬅️</span> <span>${_txt("Back", "পেছনে")}</span>
            </button>
            <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px;">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>
              <span>${t("inv_valuation")}</span>
              <span class="stat-badge bg-primary-lt c-primary" style="font-size: 12px; font-weight: 700;">(${totalFilteredCount})</span>
            </h2>
          </div>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline" onclick="App.exportInventoryValuationCSV()" title="${_txt("Export CSV / Excel", "এক্সেল / CSV ডাউনলোড")}">
              <span>📥 ${_txt("Export CSV", "এক্সেল / CSV")}</span>
            </button>
            <button type="button" class="btn btn-outline" onclick="App.printInventoryValuation()">
              <span>🖨️ ${t("print")}</span>
            </button>
            <button type="button" class="btn btn-primary" onclick="App.navigate('products')">
              <span>📦 ${t("nav_products")}</span>
            </button>
          </div>
        </div>

        <!-- 4 Key Analytics Stat Cards in Responsive 2x2 Grid -->
        <div class="product-kpi-grid" style="margin-bottom:14px;">
          <div class="product-kpi-card" style="border-left: 4px solid var(--primary);">
            <div class="product-kpi-label">📦 ${_txt("TOTAL QUANTITY", "মোট মজুদ সংখ্যা")}</div>
            <div class="product-kpi-val">${totalQty} <span style="font-size:12px; font-weight:normal; color:var(--text-muted);">${_txt("items", "টি")}</span></div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${activeItemsCount} ${_txt("In Stock", "মজুদে")} • ${zeroStockCount} ${_txt("Out of Stock", "স্টক শেষ")}</div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid var(--primary);">
            <div class="product-kpi-label">💰 ${_txt("STOCK AT COST", "ক্রয়মূল্যে মোট স্টক")}</div>
            <div class="product-kpi-val" style="color:var(--primary); font-family:monospace; font-size:15px;">${formatMoney(totalCost)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${_txt("Invested Capital in Stock", "দোকানে মোট বিনিয়োগকৃত মূলধন")}</div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid #10b981;">
            <div class="product-kpi-label">🏷️ ${_txt("STOCK AT RETAIL", "বিক্রয়মূল্যে মোট স্টক")}</div>
            <div class="product-kpi-val" style="color:var(--success); font-family:monospace; font-size:15px;">${formatMoney(totalRetail)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${_txt("Potential Gross Revenue", "সম্পূর্ণ বিক্রি হলে সম্ভাব্য আয়")}</div>
          </div>
          <div class="product-kpi-card" style="border-left: 4px solid #475569;">
            <div class="product-kpi-label">📈 ${_txt("POTENTIAL PROFIT", "সম্ভাব্য মোট নিট লাভ")}</div>
            <div class="product-kpi-val" style="color:#475569; font-family:monospace; font-size:15px;">${formatMoney(potentialProfit)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${_txt("Expected Margin:", "মার্জিন:")} <strong style="color:var(--success);">${potentialMargin}%</strong></div>
          </div>
        </div>

        <!-- Category Investment Breakdown Section -->
        <details class="accordion-card" style="margin-bottom: 14px; background: var(--bg-surface-alt); border: 1px solid var(--border-color); border-radius: 10px; padding: 10px 14px;">
          <summary style="cursor:pointer; font-weight:700; font-size:13.5px; display:flex; align-items:center; justify-content:space-between; user-select:none;">
            <span style="display:flex; align-items:center; gap:8px;">
              <span>📊</span>
              <span>${_txt("Category-wise Capital & Valuation Breakdown", "ক্যাটাগরি-ভিত্তিক মূলধন ও স্টক বিশ্লেষণ")} (${categoryList.length})</span>
            </span>
            <span style="font-size:11px; color:var(--text-muted); font-weight:normal;">${_txt("Click to view details", "বিস্তারিত দেখতে ক্লিক করুন")} ▾</span>
          </summary>
          <div style="margin-top: 12px; overflow-x: auto;">
            <table style="width:100%; border-collapse:collapse; font-size:12.5px;">
              <thead>
                <tr style="border-bottom:1px solid var(--border-color); background:var(--bg-surface); text-align:left;">
                  <th style="padding:6px 10px;">${_txt("Category", "ক্যাটাগরি")}</th>
                  <th style="padding:6px 10px; text-align:center;">${_txt("Items / Types", "পণ্য সংখ্যা")}</th>
                  <th style="padding:6px 10px; text-align:center;">${_txt("Total Stock Qty", "মোট মজুদ")}</th>
                  <th style="padding:6px 10px; text-align:right;">${_txt("Invested Cost", "বিনিয়োগকৃত মূলধন")}</th>
                  <th style="padding:6px 10px; text-align:right;">${_txt("Retail Value", "বিক্রয়মূল্য")}</th>
                  <th style="padding:6px 10px; text-align:right;">${_txt("Expected Profit", "সম্ভাব্য লাভ")}</th>
                  <th style="padding:6px 10px; text-align:center;">${_txt("Capital Share", "মূলধনের %")}</th>
                </tr>
              </thead>
              <tbody>
                ${categoryList.map(c => {
                  const capShare = totalCost > 0 ? ((c.cost / totalCost) * 100).toFixed(1) : "0";
                  return `
                    <tr style="border-bottom:1px solid var(--border-color); cursor:pointer;" onclick="App.setInvValCategoryFilter('${c.name.replace(/'/g, "\\'")}')">
                      <td style="padding:7px 10px; font-weight:700;">
                        <span class="stat-badge bg-primary-lt c-primary">${escapeHtml(c.name)}</span>
                      </td>
                      <td style="padding:7px 10px; text-align:center;">${c.count}</td>
                      <td style="padding:7px 10px; text-align:center; font-weight:600;">${c.qty}</td>
                      <td style="padding:7px 10px; text-align:right; font-weight:700; color:var(--primary);">${formatMoney(c.cost)}</td>
                      <td style="padding:7px 10px; text-align:right;">${formatMoney(c.retail)}</td>
                      <td style="padding:7px 10px; text-align:right; color:var(--success); font-weight:600;">${formatMoney(c.profit)}</td>
                      <td style="padding:7px 10px; text-align:center;">
                        <span class="stat-badge" style="background:rgba(15, 118, 110, 0.08); color:var(--primary); font-weight:700;">${capShare}%</span>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </details>

        <!-- Search, Filter & Sorting Bar -->
        <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:12px; margin-bottom:14px;">
          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap:10px; align-items:end;">
            
            <!-- Search Input -->
            <div>
              <label class="form-label" style="font-size:12px; margin-bottom:4px; font-weight:600;">${_txt("Search Product / SKU / Barcode", "পণ্য, SKU বা বারকোড খুঁজুন")}:</label>
              <div style="position:relative;">
                <input
                  type="text"
                  id="invValSearchInput"
                  class="form-control"
                  style="padding-left:32px; padding-right:32px; height:38px; font-size:13px; font-weight:600;"
                  placeholder="${_txt("Search by name, SKU, barcode...", "পণ্যের নাম বা কোড লিখুন...")}"
                  value="${escapeAttr(window.App.invValSearchQuery || '')}"
                  oninput="App.handleInvValSearch(this.value)"
                  autocomplete="off"
                />
                <span style="position:absolute; left:10px; top:10px; opacity:0.6;">🔍</span>
                ${window.App.invValSearchQuery ? `
                  <button type="button" class="icon-btn" style="position:absolute; right:4px; top:4px; width:30px; height:30px; border:none;" onclick="App.clearInvValSearch()">✕</button>
                ` : ''}
              </div>
            </div>

            <!-- Category Filter -->
            <div>
              <label class="form-label" style="font-size:12px; margin-bottom:4px; font-weight:600;">${_txt("Category Filter", "ক্যাটাগরি ফিল্টার")}:</label>
              <select class="form-control" style="height:38px; font-size:13px;" onchange="App.setInvValCategoryFilter(this.value)">
                <option value="all" ${(!window.App.invValCategoryFilter || window.App.invValCategoryFilter === 'all') ? 'selected' : ''}>${_txt("All Categories", "সকল ক্যাটাগরি")} (${products.length})</option>
                ${productCategories.map(c => `
                  <option value="${escapeAttr(c.name)}" ${window.App.invValCategoryFilter === c.name ? 'selected' : ''}>${escapeHtml(c.name)}</option>
                `).join("")}
              </select>
            </div>

            <!-- Stock Status Filter -->
            <div>
              <label class="form-label" style="font-size:12px; margin-bottom:4px; font-weight:600;">${_txt("Stock Status", "স্টক অবস্থা")}:</label>
              <select class="form-control" style="height:38px; font-size:13px;" onchange="App.setInvValStockFilter(this.value)">
                <option value="all" ${(!window.App.invValStockFilter || window.App.invValStockFilter === 'all') ? 'selected' : ''}>${_txt("All Products", "সকল পণ্য")} (${products.length})</option>
                <option value="in_stock" ${window.App.invValStockFilter === 'in_stock' ? 'selected' : ''}>✅ ${_txt("In Stock Only", "মজুদে আছে")} (${activeItemsCount})</option>
                <option value="low_stock" ${window.App.invValStockFilter === 'low_stock' ? 'selected' : ''}>⚠️ ${_txt("Low Stock (< min)", "কম স্টক")} (${lowStockCount})</option>
                <option value="out_of_stock" ${window.App.invValStockFilter === 'out_of_stock' ? 'selected' : ''}>❌ ${_txt("Out of Stock (0)", "স্টক শেষ")} (${zeroStockCount})</option>
              </select>
            </div>

            <!-- Sort By Selector -->
            <div>
              <label class="form-label" style="font-size:12px; margin-bottom:4px; font-weight:600;">${_txt("Sort By", "সাজানোর ক্রম")}:</label>
              <select class="form-control" style="height:38px; font-size:13px;" onchange="App.setInvValSortBy(this.value)">
                <option value="cost_desc" ${window.App.invValSortBy === 'cost_desc' ? 'selected' : ''}>💰 ${_txt("Highest Capital (Cost × Qty)", "সর্বোচ্চ বিনিয়োগ (ক্রয়মূল্য)")}</option>
                <option value="profit_desc" ${window.App.invValSortBy === 'profit_desc' ? 'selected' : ''}>📈 ${_txt("Highest Expected Profit", "সর্বোচ্চ সম্ভাব্য লাভ")}</option>
                <option value="margin_desc" ${window.App.invValSortBy === 'margin_desc' ? 'selected' : ''}>🎯 ${_txt("Highest Profit Margin %", "সর্বোচ্চ প্রফিট মার্জিন %")}</option>
                <option value="qty_desc" ${window.App.invValSortBy === 'qty_desc' ? 'selected' : ''}>📦 ${_txt("Highest Stock Qty", "সর্বোচ্চ মজুদ সংখ্যা")}</option>
                <option value="cost_asc" ${window.App.invValSortBy === 'cost_asc' ? 'selected' : ''}>📉 ${_txt("Lowest Capital First", "কম বিনিয়োগ আগে")}</option>
                <option value="name_asc" ${window.App.invValSortBy === 'name_asc' ? 'selected' : ''}>🔤 ${_txt("Product Name (A-Z)", "পণ্যের নাম (বর্ণানুক্রমিক)")}</option>
              </select>
            </div>

            <!-- Reset Button -->
            <div>
              <button type="button" class="btn btn-outline" style="height:38px; width:100%; font-size:13px;" onclick="App.resetInvValFilters()">
                🔄 ${_txt("Reset Filters", "ফিল্টার রিসেট")}
              </button>
            </div>

          </div>
        </div>

        <!-- Product Valuation List (Paginated) -->
        ${totalFilteredCount === 0 ? `
          <div class="empty-state">
            <p style="font-size:14px; font-weight:600;">${_txt("No products found matching the criteria", "নির্দিষ্ট ফিল্টারের সাথে মিলে এমন কোনো পণ্য পাওয়া যায়নি")}</p>
            <button class="btn btn-sm btn-outline" style="margin-top:6px;" onclick="App.resetInvValFilters()">${_txt("Reset Filters", "ফিল্টার রিসেট করুন")}</button>
          </div>
        ` : `
          <!-- Desktop Table View -->
          <div class="responsive-desktop-table table-container">
            <table>
              <thead>
                <tr>
                  <th style="width:40px; text-align:center;">#</th>
                  <th>${_txt("Product & Details", "পণ্য ও কোড")}</th>
                  <th>${_txt("Category", "ক্যাটাগরি")}</th>
                  <th style="text-align:center;">${_txt("Current Stock", "বর্তমান মজুদ")}</th>
                  <th style="text-align:right;">${_txt("Cost Price", "ক্রয়মূল্য / পিস")}</th>
                  <th style="text-align:right;">${_txt("Selling Price", "বিক্রয়মূল্য / পিস")}</th>
                  <th style="text-align:right; background:rgba(15, 118, 110, 0.03);">${_txt("Total Invested Cost", "মোট ক্রয়মূল্য (বিনিয়োগ)")}</th>
                  <th style="text-align:right;">${_txt("Total Retail Value", "মোট বিক্রয়মূল্য")}</th>
                  <th style="text-align:right; color:var(--success);">${_txt("Expected Profit", "সম্ভাব্য লাভ")}</th>
                  <th style="text-align:center;">${_txt("Margin / Capital Share", "মার্জিন / মূলধন %")}</th>
                </tr>
              </thead>
              <tbody>
                ${paginatedProducts.map((p, idx) => {
                  const serial = startIndex + idx + 1;
                  const stock = parseFloat(p.currentStock) || 0;
                  const cost = parseFloat(p.purchasePrice || p.costPrice) || 0;
                  const sell = parseFloat(p.sellingPrice || p.price) || 0;
                  const min = parseFloat(p.minStock) || 5;

                  const rowCost = Math.max(0, stock) * cost;
                  const rowSell = Math.max(0, stock) * sell;
                  const rowProfit = Math.max(0, rowSell - rowCost);
                  const marginPct = sell > 0 ? (((sell - cost) / sell) * 100).toFixed(1) : "0";
                  const capShare = totalCost > 0 ? ((rowCost / totalCost) * 100).toFixed(1) : "0";

                  let stockBadgeClass = "bg-success-lt c-success";
                  let stockLabel = t("in_stock");
                  if (stock <= 0) {
                    stockBadgeClass = "bg-danger-lt c-danger";
                    stockLabel = t("out_of_stock");
                  } else if (stock <= min) {
                    stockBadgeClass = "bg-warning-lt c-warning";
                    stockLabel = t("low_stock");
                  }

                  return `
                    <tr style="cursor:pointer;" onclick="App.openProductActionsModal('${p.id}')">
                      <td style="text-align:center; color:var(--text-muted); font-size:12px;">${serial}</td>
                      <td>
                        <div style="display:flex; align-items:center; gap:8px;">
                          <div style="width:36px; height:36px; border-radius:8px; background:var(--bg-surface-alt); display:flex; align-items:center; justify-content:center; overflow:hidden; font-size:18px; border:1px solid var(--border-color); flex-shrink:0;">
                            ${p.image ? `<img src="${p.image}" style="width:100%; height:100%; object-fit:cover;" />` : "📦"}
                          </div>
                          <div>
                            <div style="font-weight:700; font-size:13.5px; color:var(--text-main);">${escapeHtml(p.name)}</div>
                            <div style="font-size:11px; color:var(--text-muted);">
                              ${p.sku ? "SKU: " + p.sku : ""} ${p.barcode ? " | Barcode: " + p.barcode : ""}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span class="stat-badge bg-primary-lt c-primary">${escapeHtml(p.category || "General")}</span>
                      </td>
                      <td style="text-align:center;">
                        <div style="font-weight:700; font-size:13.5px;">${stock} ${p.unit || "pcs"}</div>
                        <span class="stat-badge ${stockBadgeClass}" style="font-size:10.5px; padding:1px 6px;">${stockLabel}</span>
                      </td>
                      <td style="text-align:right; font-weight:600; font-size:13px;">${formatMoney(cost)}</td>
                      <td style="text-align:right; font-weight:600; font-size:13px; color:var(--text-main);">${formatMoney(sell)}</td>
                      <td style="text-align:right; font-weight:700; font-size:13.5px; color:var(--primary); background:rgba(15, 118, 110, 0.03); font-family:monospace;">
                        ${formatMoney(rowCost)}
                      </td>
                      <td style="text-align:right; font-weight:600; font-size:13px; font-family:monospace;">
                        ${formatMoney(rowSell)}
                      </td>
                      <td style="text-align:right; font-weight:700; font-size:13.5px; color:var(--success); font-family:monospace;">
                        ${formatMoney(rowProfit)}
                      </td>
                      <td style="text-align:center;">
                        <div style="font-weight:700; color:var(--success); font-size:12.5px;">+${marginPct}%</div>
                        <div style="font-size:10.5px; color:var(--text-muted);" title="${_txt("Share of total capital", "মোট মূলধনের অংশ")}">
                          ${_txt("Cap:", "শেয়ার:")} ${capShare}%
                        </div>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>

          <!-- Enhanced Touch-Friendly Mobile Cards View -->
          <div class="responsive-mobile-list" style="gap:10px;">
            ${paginatedProducts.map((p, idx) => {
              const serial = startIndex + idx + 1;
              const stock = parseFloat(p.currentStock) || 0;
              const cost = parseFloat(p.purchasePrice || p.costPrice) || 0;
              const sell = parseFloat(p.sellingPrice || p.price) || 0;
              const min = parseFloat(p.minStock) || 5;

              const rowCost = Math.max(0, stock) * cost;
              const rowSell = Math.max(0, stock) * sell;
              const rowProfit = Math.max(0, rowSell - rowCost);
              const marginPct = sell > 0 ? (((sell - cost) / sell) * 100).toFixed(1) : "0";
              const capShare = totalCost > 0 ? ((rowCost / totalCost) * 100).toFixed(1) : "0";

              let stockBadgeClass = "bg-success-lt c-success";
              let stockLabel = t("in_stock");
              if (stock <= 0) {
                stockBadgeClass = "bg-danger-lt c-danger";
                stockLabel = t("out_of_stock");
              } else if (stock <= min) {
                stockBadgeClass = "bg-warning-lt c-warning";
                stockLabel = t("low_stock");
              }

              return `
                <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);" onclick="App.openProductActionsModal('${p.id}')">
                  <!-- Top Row: Icon + Title + Stock Badge -->
                  <div class="amc-header" style="align-items:flex-start; margin-bottom:8px;">
                    <div class="amc-header-left" style="gap:10px;">
                      <div class="amc-icon" style="width:44px; height:44px; border-radius:10px; background:var(--bg-surface-alt); border:1px solid var(--border-color); font-size:20px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                        ${p.image ? `<img src="${p.image}" style="width:100%; height:100%; object-fit:cover; border-radius:8px;" />` : "📦"}
                      </div>
                      <div class="amc-title-box" style="min-width:0;">
                        <div class="amc-title" style="font-size:14.5px; font-weight:700; color:var(--text-main); margin-bottom:2px;">#${serial}. ${escapeHtml(p.name)}</div>
                        <div class="amc-subtitle" style="font-size:11px; color:var(--text-muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                          <span class="stat-badge bg-primary-lt c-primary" style="padding:1px 6px; font-size:10px; font-weight:700;">${escapeHtml(p.category || "General")}</span>
                          <span>•</span>
                          <span>${_txt("Stock", "মজুদ")}: <strong>${stock} ${p.unit || "pcs"}</strong></span>
                        </div>
                      </div>
                    </div>
                    <span class="stat-badge ${stockBadgeClass}" style="font-size:10.5px; padding:2px 7px;">${stockLabel}</span>
                  </div>

                  <!-- Middle Valuation 2-Column Grid -->
                  <div class="amc-body" style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:6px;">
                    <div style="background:var(--bg-surface-alt); padding:9px 11px; border-radius:8px; border:1px solid var(--border-color);">
                      <div style="font-size:10.5px; color:var(--text-muted); font-weight:600;">💰 ${_txt("Total Invested Cost", "মোট বিনিয়োগ")}</div>
                      <div style="font-size:15px; font-weight:700; color:var(--primary); font-family:monospace; margin:2px 0;">${formatMoney(rowCost)}</div>
                      <div style="font-size:10.5px; color:var(--text-muted);">${_txt("Cost/pc", "ক্রয়/পিস")}: ${formatMoney(cost)}</div>
                    </div>
                    <div style="background:var(--bg-surface-alt); padding:9px 11px; border-radius:8px; border:1px solid var(--border-color);">
                      <div style="font-size:10.5px; color:var(--text-muted); font-weight:600;">📈 ${_txt("Expected Profit", "সম্ভাব্য নিট লাভ")}</div>
                      <div style="font-size:15px; font-weight:700; color:var(--success); font-family:monospace; margin:2px 0;">${formatMoney(rowProfit)}</div>
                      <div style="font-size:10.5px; color:var(--success); font-weight:700;">+${marginPct}% ${_txt("Margin", "মার্জিন")} <span style="color:var(--text-muted); font-weight:normal;">(${capShare}%)</span></div>
                    </div>
                  </div>

                  <!-- Quick Action Buttons on Mobile Card -->
                  <div class="product-mobile-card-actions">
                    <button type="button" class="product-quick-btn" onclick="event.stopPropagation(); App.openStockAdjustmentModal('${p.id}');">
                      ⚖️ ${_txt("Stock Adjust", "মজুদ সমন্বয়")}
                    </button>
                    <button type="button" class="product-quick-btn" onclick="event.stopPropagation(); App.openAddProductModal('${p.id}');">
                      ✏️ ${_txt("Edit", "এডিট")}
                    </button>
                    <button type="button" class="product-quick-btn" style="background:var(--primary-lt); color:var(--primary);" onclick="event.stopPropagation(); App.openProductActionsModal('${p.id}');">
                      ••• ${_txt("Details", "বিস্তারিত")}
                    </button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>

          <!-- Bottom Pagination Controls -->
          <div style="margin-top:14px; padding-top:10px; border-top:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div style="font-size:12.5px; color:var(--text-muted);">
              ${_txt("Showing page", "বর্তমান পেজ")} <strong>${activePage}</strong> / <strong>${totalPages}</strong> (${_txt("Total items:", "মোট পণ্য:")} ${totalFilteredCount})
            </div>
            <div>
              ${renderPagination("inventory_valuation", totalFilteredCount)}
            </div>
          </div>
        `}
      </div>
    `;
  }

  // VIEW 12: EXPIRY MANAGEMENT (মেয়াদ ব্যবস্থাপনা)
  async function renderExpiryManagement(container) {
    const [products, rawBatches] = await Promise.all([
      dbGetAll("products"),
      dbGetAll("batches").catch(() => [])
    ]);
    const batches = (rawBatches || []).filter(b => b && (parseFloat(b.qty) || 0) > 0).sort((a, b) => new Date(a.expiryDate || "2099-12-31") - new Date(b.expiryDate || "2099-12-31"));
    const warningDays = parseInt(window.App.settings?.expiryWarningDays) || 30;
    const now = Date.now();
    const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
    const isBn = (lang === "bn");

    const expiredList = [];
    const expiringSoonList = [];
    const goodList = [];

    let expiredValue = 0;
    let expiringValue = 0;

    products.forEach(p => {
      if (!p.expiryDate) return;
      const expTime = new Date(p.expiryDate).getTime();
      const diffDays = Math.ceil((expTime - now) / (1000 * 60 * 60 * 24));
      const stock = parseFloat(p.currentStock) || 0;
      const buyPrice = parseFloat(p.buyPrice || p.purchasePrice) || 0;
      const val = stock * buyPrice;

      if (diffDays < 0) {
        expiredList.push({ ...p, daysDiff: diffDays });
        expiredValue += val;
      } else if (diffDays <= warningDays) {
        expiringSoonList.push({ ...p, daysDiff: diffDays });
        expiringValue += val;
      } else {
        goodList.push({ ...p, daysDiff: diffDays });
      }
    });

    const analyzedBatches = batches.map(b => {
      const expTime = b.expiryDate ? new Date(b.expiryDate).getTime() : NaN;
      const daysDiff = isNaN(expTime) ? 9999 : Math.ceil((expTime - now) / (1000 * 60 * 60 * 24));
      const status = daysDiff < 0 ? "expired" : (daysDiff <= warningDays ? "soon" : "safe");
      return { ...b, daysDiff, status };
    });

    container.innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <div class="card-header" style="align-items:center; flex-wrap:wrap; gap:10px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.goBack('products')" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; height:36px; padding:0 10px; border-radius:8px;" title="${_txt('Back to previous page', 'পূর্ববর্তী পেজে ফিরে যান')}">
              <span>⬅️</span> <span>${_txt("Back", "পেছনে")}</span>
            </button>
            <div>
              <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px; font-size:18px;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                <span>${t("expiry_mgmt")}</span>
              </h2>
              <div style="font-size:11px; color:var(--text-muted); margin-top:1px;">
                ${_txt("Warning threshold:", "সতর্কতা সীমানা:")} <strong>${warningDays} ${_txt("days before expiry", "দিন পূর্বের মেয়াদের সময়")}</strong> • ${_txt("FEFO Multi-Batch Enabled", "FEFO মাল্টি-ব্যাচ সক্রিয়")}
              </div>
            </div>
          </div>
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            <button class="btn btn-sm btn-primary" style="font-weight:700; height:36px;" onclick="App.openAddProductBatchModal()">
              ➕ ${_txt("Add Product Batch", "নতুন ব্যাচ / লট যোগ")}
            </button>
            ${(typeof window.App?.isModuleEnabled !== "function" || window.App.isModuleEnabled("purchase_returns")) ? `
            <button class="btn btn-sm btn-outline" style="color:var(--danger); border-color:rgba(239,68,68,0.3); font-weight:700; height:36px;" onclick="App.navigate('purchase_returns')">
              ↩️ ${_txt("Supplier Returns", "মহাজনকে মাল ফেরত")}
            </button>
            ` : ""}
          </div>
        </div>

        <!-- 4 KPI Overview Cards in 2x2 Grid -->
        <div class="product-kpi-grid" style="margin-bottom:16px;">
          <div class="product-kpi-card" style="border-left:4px solid var(--danger);">
            <div class="product-kpi-label">⛔ ${_txt("Expired Items", "মেয়াদোত্তীর্ণ পণ্য")}</div>
            <div class="product-kpi-val" style="color:var(--danger);">${expiredList.length} ${_txt("items", "টি")}</div>
            <div style="font-size:10px; color:var(--text-muted); margin-top:2px;">
              ${_txt("Stock Loss Value:", "সম্ভাব্য ক্ষতি:")} <strong style="color:var(--danger);">${formatMoney(expiredValue)}</strong>
            </div>
          </div>

          <div class="product-kpi-card" style="border-left:4px solid var(--warning);">
            <div class="product-kpi-label">⏳ ${_txt("Expiring Soon", "শীঘ্রই মেয়াদ শেষ")}</div>
            <div class="product-kpi-val" style="color:var(--warning);">${expiringSoonList.length} ${_txt("items", "টি")}</div>
            <div style="font-size:10px; color:var(--text-muted); margin-top:2px;">
              ${_txt("Within next", "আগামী")} ${warningDays} ${_txt("days", "দিনের মধ্যে")} (${formatMoney(expiringValue)})
            </div>
          </div>

          <div class="product-kpi-card" style="border-left:4px solid var(--success);">
            <div class="product-kpi-label">✅ ${_txt("Safe Goods", "মেয়াদ সুরক্ষিত")}</div>
            <div class="product-kpi-val" style="color:var(--success);">${goodList.length} ${_txt("items", "টি")}</div>
            <div style="font-size:10px; color:var(--text-muted); margin-top:2px;">
              ${_txt("Fresh stock condition", "নিরাপদ মেয়াদের পণ্য")}
            </div>
          </div>

          <div class="product-kpi-card" style="border-left:4px solid #475569;">
            <div class="product-kpi-label">📦 ${_txt("Active Multi-Batches (FEFO)", "সক্রিয় মাল্টি-ব্যাচ (FEFO)")}</div>
            <div class="product-kpi-val" style="color:#475569;">${analyzedBatches.length} ${_txt("lots", "লট")}</div>
            <div style="font-size:10px; color:var(--text-muted); margin-top:2px;">
              ${_txt("Product expiry dates:", "মেয়াদযুক্ত পণ্য:")} ${expiredList.length + expiringSoonList.length + goodList.length}
            </div>
          </div>
        </div>

        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap:16px;">
          <!-- Expired List Card -->
          <div class="card" style="border-left: 4px solid var(--danger); margin-bottom:0; padding:14px; border-radius:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <h3 style="font-size:14px; font-weight:700; color:var(--danger); margin:0; display:flex; align-items:center; gap:6px;">
                <span>⛔</span>
                <span>${_txt("Expired Products", "মেয়াদোত্তীর্ণ পণ্যসমূহ")} (${expiredList.length})</span>
              </h3>
            </div>

            ${expiredList.length === 0 ? `
              <div class="empty-state" style="padding:24px 12px;">
                <div style="font-size:32px; margin-bottom:4px;">🎉</div>
                <p style="font-weight:700; color:var(--success); margin:0;">${_txt("No expired products in stock", "কোনো মেয়াদোত্তীর্ণ পণ্য স্টকে নেই")}</p>
              </div>
            ` : `
              <!-- Desktop Table -->
              <div class="responsive-desktop-table table-container">
                <table style="font-size:12px;">
                  <thead>
                    <tr>
                      <th>${t("product")}</th>
                      <th>${_txt("Batch", "ব্যাচ")}</th>
                      <th>${_txt("Expiry", "মেয়াদ")}</th>
                      <th>${_txt("Stock", "স্টক")}</th>
                      <th style="text-align:right;">${_txt("Action", "অ্যাকশন")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${expiredList.map(p => `
                      <tr>
                        <td style="font-weight:700; color:var(--text-main);">${escapeHtml(p.name)}</td>
                        <td style="font-family:monospace; font-weight:700;">${escapeHtml(p.batchNo || "-")}</td>
                        <td style="color:var(--danger); font-weight:700; font-family:monospace;">${p.expiryDate}</td>
                        <td style="font-weight:700; font-family:monospace;">${p.currentStock} ${p.unit || "pcs"}</td>
                        <td style="text-align:right; white-space:nowrap;">
                          <button class="btn btn-xs btn-outline" style="color:var(--danger); border-color:rgba(239,68,68,0.3);" onclick="App.openStockAdjustmentModal('${p.id}')">🗑️ ${_txt("Damage", "বাদ দিন")}</button>
                        </td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>

              <!-- Mobile Touch Cards -->
              <div class="responsive-mobile-list" style="gap:8px;">
                ${expiredList.map(p => `
                  <div style="background:rgba(239,68,68,0.03); border:1px solid rgba(239,68,68,0.2); border-radius:10px; padding:10px 12px;">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:4px;">
                      <div>
                        <div style="font-size:13.5px; font-weight:700; color:var(--text-main);">${escapeHtml(p.name)}</div>
                        <div style="font-size:11px; color:var(--text-muted); font-family:monospace;">Batch: ${escapeHtml(p.batchNo || 'N/A')}</div>
                      </div>
                      <span class="stat-badge bg-danger-lt c-danger" style="font-size:10px; font-weight:700;">⛔ ${_txt("Expired", "মেয়াদোত্তীর্ণ")}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px; background:var(--bg-surface); padding:6px 8px; border-radius:6px; border:1px solid var(--border-color);">
                      <div>
                        <div style="font-size:10px; color:var(--text-muted);">${_txt("Expiry Date", "মেয়াদ উত্তীর্ণ")}</div>
                        <div style="font-size:12.5px; font-weight:700; color:var(--danger); font-family:monospace;">${p.expiryDate} (${Math.abs(p.daysDiff)} ${_txt("days ago", "দিন আগে")})</div>
                      </div>
                      <div style="text-align:right;">
                        <div style="font-size:10px; color:var(--text-muted);">${_txt("Stock", "স্টক")}</div>
                        <div style="font-size:13px; font-weight:700; color:var(--text-main); font-family:monospace;">${p.currentStock} ${p.unit || "pcs"}</div>
                      </div>
                    </div>
                    <div style="display:flex; gap:6px; margin-top:8px;">
                      <button type="button" class="btn btn-xs btn-outline btn-block" style="color:var(--danger); font-weight:700;" onclick="App.openStockAdjustmentModal('${p.id}')">
                        🗑️ ${_txt("Remove Damage Stock", "স্টক থেকে ড্যামেজ বাদ দিন")}
                      </button>
                    </div>
                  </div>
                `).join("")}
              </div>
            `}
          </div>

          <!-- Expiring Soon Card -->
          <div class="card" style="border-left: 4px solid var(--warning); margin-bottom:0; padding:14px; border-radius:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <h3 style="font-size:14px; font-weight:700; color:var(--warning); margin:0; display:flex; align-items:center; gap:6px;">
                <span>⏳</span>
                <span>${_txt("Expiring Soon", "শীঘ্রই মেয়াদ শেষ")} (${warningDays} ${_txt("days left", "দিনের মধ্যে")} - ${expiringSoonList.length})</span>
              </h3>
            </div>

            ${expiringSoonList.length === 0 ? `
              <div class="empty-state" style="padding:24px 12px;">
                <div style="font-size:32px; margin-bottom:4px;">✨</div>
                <p style="font-weight:700; color:var(--text-muted); margin:0;">${_txt("No items expiring in upcoming days.", "শীঘ্রই মেয়াদ শেষ হবে এমন কোনো পণ্য নেই।")}</p>
              </div>
            ` : `
              <!-- Desktop Table -->
              <div class="responsive-desktop-table table-container">
                <table style="font-size:12px;">
                  <thead>
                    <tr>
                      <th>${t("product")}</th>
                      <th>${_txt("Batch", "ব্যা্চ")}</th>
                      <th>${_txt("Expiry", "মেয়াদ")}</th>
                      <th>${_txt("Stock", "স্টক")}</th>
                      <th style="text-align:right;">${_txt("Action", "অ্যাকশন")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${expiringSoonList.map(p => `
                      <tr>
                        <td style="font-weight:700; color:var(--text-main);">${escapeHtml(p.name)}</td>
                        <td style="font-family:monospace; font-weight:700;">${escapeHtml(p.batchNo || "-")}</td>
                        <td style="color:var(--warning); font-weight:700; font-family:monospace;">${p.expiryDate} (${p.daysDiff} ${_txt("d left", "দিন বাকি")})</td>
                        <td style="font-weight:700; font-family:monospace;">${p.currentStock} ${p.unit || "pcs"}</td>
                        <td style="text-align:right; white-space:nowrap;">
                          <button class="btn btn-xs btn-primary" onclick="App.addToCart('${p.id}'); App.navigate('sales');">⚡ ${_txt("Quick Sell", "বিক্রি করুন")}</button>
                        </td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>

              <!-- Mobile Touch Cards -->
              <div class="responsive-mobile-list" style="gap:8px;">
                ${expiringSoonList.map(p => `
                  <div style="background:rgba(245,158,11,0.03); border:1px solid rgba(245,158,11,0.2); border-radius:10px; padding:10px 12px;">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:4px;">
                      <div>
                        <div style="font-size:13.5px; font-weight:700; color:var(--text-main);">${escapeHtml(p.name)}</div>
                        <div style="font-size:11px; color:var(--text-muted); font-family:monospace;">Batch: ${escapeHtml(p.batchNo || 'N/A')}</div>
                      </div>
                      <span class="stat-badge bg-warning-lt c-warning" style="font-size:10px; font-weight:700;">⏳ ${p.daysDiff} ${_txt("days left", "দিন বাকি")}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px; background:var(--bg-surface); padding:6px 8px; border-radius:6px; border:1px solid var(--border-color);">
                      <div>
                        <div style="font-size:10px; color:var(--text-muted);">${_txt("Expiry Date", "মেয়াদ শেষ")}</div>
                        <div style="font-size:12.5px; font-weight:700; color:var(--warning); font-family:monospace;">${p.expiryDate}</div>
                      </div>
                      <div style="text-align:right;">
                        <div style="font-size:10px; color:var(--text-muted);">${_txt("Stock", "স্টক")}</div>
                        <div style="font-size:13px; font-weight:700; color:var(--text-main); font-family:monospace;">${p.currentStock} ${p.unit || "pcs"}</div>
                      </div>
                    </div>
                    <div style="display:flex; gap:6px; margin-top:8px;">
                      <button type="button" class="btn btn-xs btn-primary btn-block" style="font-weight:700;" onclick="App.addToCart('${p.id}'); App.navigate('sales');">
                        ⚡ ${_txt("Quick Discount Sale (POS)", "কাউন্টারে দ্রুত বিক্রি করুন")}
                      </button>
                    </div>
                  </div>
                `).join("")}
              </div>
            `}
          </div>
        </div>

        <!-- Multi-Batch & FEFO Lot Inventory Register (batches IndexedDB store) -->
        <div class="card" style="border-left:4px solid #475569; margin-top:16px; margin-bottom:0; padding:14px; border-radius:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <div>
              <h3 style="font-size:14.5px; font-weight:700; color:#475569; margin:0;">
                📦 ${_txt("Multi-Batch & FEFO Lot Register", "মাল্টি-ব্যাচ ও FEFO লট রেজিস্টার")} (${analyzedBatches.length})
              </h3>
              <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
                ${_txt("POS automatically deducts stock from the earliest-expiring active batch first (FEFO).", "POS বিক্রির সময় সবচেয়ে আগে মেয়াদ শেষ হওয়া সক্রিয় ব্যাচ থেকে স্বয়ংক্রিয়ভাবে স্টক কর্তন (FEFO) হয়।")}
              </div>
            </div>
            <button type="button" class="btn btn-xs btn-primary" style="font-weight:700;" onclick="App.openAddProductBatchModal()">
              ➕ ${_txt("Add Batch Lot", "নতুন ব্যাচ লট")}
            </button>
          </div>
          ${analyzedBatches.length === 0 ? `
            <div style="text-align:center; padding:20px; color:var(--text-muted); font-size:12.5px; background:var(--bg-surface-alt); border-radius:8px; border:1px dashed var(--border-color);">
              ${_txt("No multi-batch lots added yet. Click '+ Add Batch Lot' to track multiple expiry dates & costs for the same product.", "এখনো কোনো মাল্টি-ব্যাচ লট যোগ করা হয়নি। একই পণ্যের একাধিক মেয়াদ ও ক্রয়মূল্য ট্র্যাক করতে '+ নতুন ব্যাচ লট' বাটনে ক্লিক করুন।")}
            </div>
          ` : `
            <div class="table-container">
              <table style="font-size:12px; width:100%;">
                <thead>
                  <tr>
                    <th>${t("product")}</th>
                    <th>${_txt("Batch / Lot No", "ব্যাচ / লট নং")}</th>
                    <th>${_txt("Expiry Date (FEFO)", "মেয়াদ (FEFO ক্রম)")}</th>
                    <th style="text-align:right;">${_txt("Lot Qty", "লট পরিমাণ")}</th>
                    <th style="text-align:right;">${_txt("Cost Price", "ক্রয় দর")}</th>
                    <th style="text-align:right;">${_txt("Action", "অ্যাকশন")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${analyzedBatches.map(b => {
                    const badgeCls = b.status === "expired" ? "bg-danger-lt c-danger" : (b.status === "soon" ? "bg-warning-lt c-warning" : "bg-success-lt c-success");
                    const stLabel = b.status === "expired"
                      ? _txt(`Expired (${Math.abs(b.daysDiff)}d ago)`, `মেয়াদোত্তীর্ণ (${Math.abs(b.daysDiff)} দিন আগে)`)
                      : (b.status === "soon" ? _txt(`${b.daysDiff}d left`, `${b.daysDiff} দিন বাকি`) : _txt("Safe", "নিরাপদ"));
                    return `
                      <tr>
                        <td style="font-weight:700;">${escapeHtml(b.productName || "Product")}</td>
                        <td style="font-family:monospace; font-weight:700;">${escapeHtml(b.batchNo || b.id)}</td>
                        <td>
                          <span style="font-family:monospace; font-weight:700;">${escapeHtml(b.expiryDate || "-")}</span>
                          <span class="stat-badge ${badgeCls}" style="margin-left:4px; font-size:10px;">${stLabel}</span>
                        </td>
                        <td style="text-align:right; font-family:monospace; font-weight:700;">${b.qty} ${escapeHtml(b.unit || "pcs")}</td>
                        <td style="text-align:right; font-family:monospace;">${formatMoney(b.purchasePrice || 0)}</td>
                        <td style="text-align:right; white-space:nowrap;">
                          <button type="button" class="btn btn-xs btn-outline" onclick="App.openAddProductBatchModal('${b.productId}', '${b.id}')" title="${_txt('Edit Batch', 'ব্যাচ এডিট')}">✏️</button>
                          <button type="button" class="btn btn-xs btn-primary" onclick="App.addToCart('${b.productId}'); App.navigate('sales');" title="${_txt('Sell via POS', 'বিক্রি করুন')}">⚡</button>
                          <button type="button" class="btn btn-xs btn-outline c-danger" onclick="App.deleteProductBatch('${b.id}')" title="${_txt('Delete Batch', 'মুছুন')}">🗑️</button>
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;
  }

  // VIEW 13: EXPENSES (দোকানের খরচ)
