/* Shop Management Pro — Module 04: Due Management, Daily Cash Closing & Bank/MFS Ledger Views */
  async function renderDueManagement(container) {
    const isMod = (k) => (typeof window.App?.isModuleEnabled === "function" ? window.App.isModuleEnabled(k) : true);
    const emiModEnabled = isMod("emi_ledger");
    const isBn = ((window.App?.currentLang || "en") === "bn");
    const [customers, suppliers, emiPlansRaw] = await Promise.all([
      dbGetAll("customers"),
      dbGetAll("suppliers"),
      emiModEnabled ? dbGetAll("emiPlans") : Promise.resolve([])
    ]);
    const emiPlans = emiPlansRaw || [];
    
    let allCustDues = customers.filter(c => (parseFloat(c.dueBalance) || 0) > 0);
    let allCustAdvances = customers.filter(c => (parseFloat(c.dueBalance) || 0) < 0);
    let allSuppDues = suppliers.filter(s => (parseFloat(s.dueBalance) || 0) > 0);
    let allSuppAdvances = suppliers.filter(s => (parseFloat(s.dueBalance) || 0) < 0);

    const totalCustDue = allCustDues.reduce((sum, c) => sum + (parseFloat(c.dueBalance) || 0), 0);
    const totalCustAdvance = allCustAdvances.reduce((sum, c) => sum + Math.abs(parseFloat(c.dueBalance) || 0), 0);
    const totalSuppDue = allSuppDues.reduce((sum, s) => sum + (parseFloat(s.dueBalance) || 0), 0);
    const totalSuppAdvance = allSuppAdvances.reduce((sum, s) => sum + Math.abs(parseFloat(s.dueBalance) || 0), 0);
    const netPosition = totalCustDue - totalSuppDue;

    if (!window.App.dueTab || (!emiModEnabled && window.App.dueTab === "emi_ledger")) window.App.dueTab = "customers";

    // Party Search Filter
    const partySearch = (window.App.duePartySearchQuery || "").trim().toLowerCase();
    let custDues = allCustDues;
    let custAdvances = allCustAdvances;
    let suppDues = allSuppDues;
    let suppAdvances = allSuppAdvances;

    if (partySearch) {
      custDues = custDues.filter(c => (c.name && c.name.toLowerCase().includes(partySearch)) || (c.phone && c.phone.includes(partySearch)) || (c.address && c.address.toLowerCase().includes(partySearch)));
      custAdvances = custAdvances.filter(c => (c.name && c.name.toLowerCase().includes(partySearch)) || (c.phone && c.phone.includes(partySearch)) || (c.address && c.address.toLowerCase().includes(partySearch)));
      suppDues = suppDues.filter(s => (s.name && s.name.toLowerCase().includes(partySearch)) || (s.company && s.company.toLowerCase().includes(partySearch)) || (s.phone && s.phone.includes(partySearch)));
      suppAdvances = suppAdvances.filter(s => (s.name && s.name.toLowerCase().includes(partySearch)) || (s.company && s.company.toLowerCase().includes(partySearch)) || (s.phone && s.phone.includes(partySearch)));
    }

    // Load payments for the History Tab
    const customerPayments = await dbGetAll("customerPayments") || [];
    const supplierPayments = await dbGetAll("supplierPayments") || [];

    const allTx = [
      ...customerPayments.map(cp => ({
        id: cp.id,
        rawId: cp.id,
        date: cp.date || cp.createdAt?.split("T")[0] || "",
        createdAt: cp.createdAt || "",
        type: "customer",
        typeName: cp.isRefund ? (isBn ? "↩️ অগ্রিম ফেরত" : "↩️ Advance Refund") : (isBn ? "👤 গ্রাহক বাকি আদায়" : "👤 Customer Due Collection"),
        badgeClass: cp.isRefund ? "bg-warning-lt c-warning" : "bg-success-lt c-success",
        partyId: cp.customerId,
        partyName: cp.customerName || (isBn ? "কাস্টমার" : "Customer"),
        amount: Math.abs(parseFloat(cp.amount) || 0),
        paymentMethod: cp.paymentMethod || "Cash",
        previousDue: cp.previousDue || 0,
        newDue: cp.newDue || 0,
        notes: cp.notes || ""
      })),
      ...supplierPayments.map(sp => ({
        id: sp.id,
        rawId: sp.id,
        date: sp.date || sp.createdAt?.split("T")[0] || "",
        createdAt: sp.createdAt || "",
        type: "supplier",
        typeName: "🏢 মহাজন দেনা পরিশোধ",
        badgeClass: "bg-danger-lt c-danger",
        partyId: sp.supplierId,
        partyName: sp.supplierName || (isBn ? "সাপ্লায়ার" : "Supplier"),
        amount: Math.abs(parseFloat(sp.amount) || 0),
        paymentMethod: sp.paymentMethod || "Cash",
        previousDue: sp.previousDue || 0,
        newDue: sp.newDue || 0,
        notes: sp.notes || ""
      }))
    ].sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));

    // Filters for history tab
    const filterDate = window.App.dueHistoryFilterDate || "today";
    const filterType = window.App.dueHistoryFilterType || "all";
    const searchTerm = (window.App.dueHistorySearch || "").trim().toLowerCase();

    const todayStr = formatDateToYMD(new Date());
    const yesterdayStr = formatDateToYMD(new Date(Date.now() - 86400000));
    const last7DaysLimit = formatDateToYMD(new Date(Date.now() - 7 * 86400000));
    const next7DaysStr = formatDateToYMD(new Date(Date.now() + 7 * 86400000));

    // =========================================================================
    // UNIFIED DAILY FOLLOW-UP & PROMISE TRACKER (বকেয়া ওয়াদা ও কিস্তির যৌথ তাগাদা তালিকা)
    // =========================================================================
    const allFollowupItems = [];

    // 1. Customer Dues & Promises
    allCustDues.forEach(c => {
      const dueBal = Math.max(0, roundMoney(parseFloat(c.dueBalance) || 0));
      const promDate = (c.duePromiseDate || "").trim();
      const promAmt = (parseFloat(c.duePromisedAmount) || 0) > 0 ? Math.min(dueBal, roundMoney(parseFloat(c.duePromisedAmount))) : dueBal;
      let urgency = "unscheduled";
      let sortRank = 4;
      if (promDate) {
        if (promDate < todayStr) { urgency = "overdue"; sortRank = 1; }
        else if (promDate === todayStr) { urgency = "today"; sortRank = 2; }
        else if (promDate <= next7DaysStr) { urgency = "upcoming"; sortRank = 3; }
        else { urgency = "later"; sortRank = 3.5; }
      }
      allFollowupItems.push({
        uid: `DUE_${c.id}`,
        sourceType: "customer_due",
        customerId: c.id,
        planId: null,
        instIndex: null,
        installmentNo: null,
        invoiceNo: null,
        customerName: c.name || (isBn ? "কাস্টমার" : "Customer"),
        phone: c.phone || "",
        address: c.address || "",
        dueDate: promDate,
        totalDue: dueBal,
        collectibleAmount: promAmt,
        note: c.dueFollowupNote || "",
        urgency,
        sortRank
      });
    });

    // 2. Active EMI Installments
    emiPlans.forEach(plan => {
      if (!plan || plan.status === "Completed" || (parseFloat(plan.remainingBalance) || 0) <= 0) return;
      const sched = Array.isArray(plan.schedule) ? plan.schedule : [];
      let addedFutureForPlan = false;
      sched.forEach((inst, idx) => {
        if (!inst || inst.status === "Paid") return;
        const instDue = Math.max(0, roundMoney((parseFloat(inst.amount) || 0) - (parseFloat(inst.paidAmount) || 0)));
        if (instDue <= 0) return;
        const dDate = (inst.dueDate || "").trim();
        let urgency = "later";
        let sortRank = 3.5;
        if (dDate < todayStr) { urgency = "overdue"; sortRank = 1; }
        else if (dDate === todayStr) { urgency = "today"; sortRank = 2; }
        else if (dDate <= next7DaysStr) { urgency = "upcoming"; sortRank = 3; }

        // Include all overdue, today, and next-7-day installments, plus at most 1 next future installment per plan
        if (urgency === "later") {
          if (addedFutureForPlan) return;
          addedFutureForPlan = true;
        }
        allFollowupItems.push({
          uid: `EMI_${plan.id}_${idx}`,
          sourceType: "emi_installment",
          customerId: plan.customerId || "",
          planId: plan.id,
          instIndex: idx,
          installmentNo: inst.installmentNo || (idx + 1),
          invoiceNo: plan.invoiceNo || plan.id,
          customerName: plan.customerName || (isBn ? "কাস্টমার" : "Customer"),
          phone: plan.customerPhone || "",
          address: plan.guarantor?.address || "",
          dueDate: dDate,
          totalDue: Math.max(0, roundMoney(parseFloat(plan.remainingBalance) || instDue)),
          collectibleAmount: instDue,
          note: inst.rescheduleNote || plan.notes || "",
          urgency,
          sortRank
        });
      });
    });

    // Sort Follow-up items: Overdue first, then Today, then Upcoming, then by dueDate ascending, then by highest collectible amount
    allFollowupItems.sort((a, b) => {
      if (a.sortRank !== b.sortRank) return a.sortRank - b.sortRank;
      if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      return b.collectibleAmount - a.collectibleAmount;
    });

    const followupOverdueList = allFollowupItems.filter(x => x.urgency === "overdue");
    const followupTodayList = allFollowupItems.filter(x => x.urgency === "today");
    const followupUpcomingList = allFollowupItems.filter(x => x.urgency === "upcoming");
    const followupUnscheduledList = allFollowupItems.filter(x => x.urgency === "unscheduled");
    const actionableFollowupCount = followupOverdueList.length + followupTodayList.length;

    const followupOverdueSum = followupOverdueList.reduce((s, x) => s + x.collectibleAmount, 0);
    const followupTodaySum = followupTodayList.reduce((s, x) => s + x.collectibleAmount, 0);
    const followupUpcomingSum = followupUpcomingList.reduce((s, x) => s + x.collectibleAmount, 0);
    const followupUnscheduledSum = followupUnscheduledList.reduce((s, x) => s + x.collectibleAmount, 0);

    if (!window.App.dueFollowupFilter) {
      window.App.dueFollowupFilter = actionableFollowupCount > 0 ? "actionable" : "all";
    }
    const selectedFollowupFilters = (Array.isArray(window.App.dueFollowupFilters) && window.App.dueFollowupFilters.length > 0)
      ? window.App.dueFollowupFilters
      : [window.App.dueFollowupFilter];
    if (!window.App.dueFollowupSource || (!emiModEnabled && window.App.dueFollowupSource === "emi_installment")) {
      window.App.dueFollowupSource = "all";
    }
    const rawSelectedDueTabs = (Array.isArray(window.App.dueTabs) && window.App.dueTabs.length > 0)
      ? window.App.dueTabs
      : [window.App.dueTab || "customers"];
    const filteredSelectedDueTabs = emiModEnabled ? rawSelectedDueTabs : rawSelectedDueTabs.filter(tKey => tKey !== "emi_ledger");
    const selectedDueTabs = filteredSelectedDueTabs.length > 0 ? filteredSelectedDueTabs : ["customers"];
    const hasDueTab = (k) => selectedDueTabs.includes(k);
    const showMultiDueHdr = selectedDueTabs.length > 1;

    let filteredFollowups = allFollowupItems;
    if (partySearch) {
      filteredFollowups = filteredFollowups.filter(item =>
        (item.customerName && item.customerName.toLowerCase().includes(partySearch)) ||
        (item.phone && item.phone.includes(partySearch)) ||
        (item.note && item.note.toLowerCase().includes(partySearch)) ||
        (item.invoiceNo && item.invoiceNo.toLowerCase().includes(partySearch))
      );
    }
    if (window.App.dueFollowupSource === "customer_due") {
      filteredFollowups = filteredFollowups.filter(x => x.sourceType === "customer_due");
    } else if (window.App.dueFollowupSource === "emi_installment") {
      filteredFollowups = filteredFollowups.filter(x => x.sourceType === "emi_installment");
    }
    if (!selectedFollowupFilters.includes("all")) {
      filteredFollowups = filteredFollowups.filter(x => {
        return selectedFollowupFilters.some(fk => {
          if (fk === "actionable") return x.urgency === "overdue" || x.urgency === "today";
          if (fk === "upcoming") return x.urgency === "upcoming" || x.urgency === "later";
          return x.urgency === fk;
        });
      });
    }

    let filteredTx = allTx;

    // Date Filter
    if (filterDate === "today") {
      filteredTx = filteredTx.filter(tx => tx.date === todayStr);
    } else if (filterDate === "yesterday") {
      filteredTx = filteredTx.filter(tx => tx.date === yesterdayStr);
    } else if (filterDate === "7days") {
      filteredTx = filteredTx.filter(tx => tx.date >= last7DaysLimit);
    }

    // Type Filter
    if (filterType !== "all") {
      filteredTx = filteredTx.filter(tx => tx.type === filterType);
    }

    // Search Term Filter
    if (searchTerm) {
      filteredTx = filteredTx.filter(tx => 
        tx.partyName.toLowerCase().includes(searchTerm) || 
        tx.id.toLowerCase().includes(searchTerm)
      );
    }

    const totalCollectedSum = filteredTx.reduce((sum, tx) => sum + tx.amount, 0);

    // Universal Pagination for Due Sub-Tabs
    const { items: paginatedCustDues, paginationHtml: custDuesPagHtml } = window.App.paginate(custDues, "due_customers");
    const { items: paginatedFollowups, paginationHtml: followupPagHtml } = window.App.paginate(filteredFollowups, "due_followups");
    const { items: paginatedCustAdvances, paginationHtml: custAdvPagHtml } = window.App.paginate(custAdvances, "due_cust_advances");
    const { items: paginatedSuppDues, paginationHtml: suppDuesPagHtml } = window.App.paginate(suppDues, "due_suppliers");
    const { items: paginatedSuppAdvances, paginationHtml: suppAdvPagHtml } = window.App.paginate(suppAdvances, "due_supp_advances");
    const { items: paginatedTx, paginationHtml: historyPagHtml } = window.App.paginate(filteredTx, "due_history");

    const buildPromiseBadgeHtml = (promDate) => {
      if (!promDate) return "";
      if (promDate < todayStr) {
        return `<span class="badge bg-danger-lt c-danger" style="font-size:10px; font-weight:700; padding:2px 6px;">🔴 ${isBn ? "ওয়াদা উত্তীর্ণ:" : "Overdue:"} ${formatDate(promDate)}</span>`;
      }
      if (promDate === todayStr) {
        return `<span class="badge bg-warning-lt c-warning" style="font-size:10px; font-weight:700; padding:2px 6px;">🟠 ${isBn ? "আজকের ওয়াদা:" : "Due Today:"} ${formatDate(promDate)}</span>`;
      }
      return `<span class="badge bg-info-lt c-info" style="font-size:10px; font-weight:700; padding:2px 6px;">📅 ${isBn ? "ওয়াদা:" : "Promise:"} ${formatDate(promDate)}</span>`;
    };

    window.App.safeSetHtml(container, `
      <div class="card" style="margin-bottom:14px;">
        <div class="card-header" style="align-items:center;">
          <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
            <span>${t("due_mgmt")}</span>
          </h2>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button class="btn btn-sm ${window.App.dueTab === 'followup' ? 'btn-primary' : 'btn-outline'}" style="font-weight:700; border-color:var(--warning); ${window.App.dueTab === 'followup' ? '' : 'color:var(--warning);'}" onclick="App.setDueTab('followup')">
              🔔 ${_txt("Today's Follow-up", "আজকের তাগাদা তালিকা")} ${actionableFollowupCount > 0 ? `(${actionableFollowupCount})` : ""}
            </button>
            <button class="btn btn-sm btn-primary" onclick="App.openCollectCustomerDueModal()">+ ${_txt("Collect Customer Due", "কাস্টমার বাকি আদায়")}</button>
            <button class="btn btn-sm btn-outline" onclick="App.openPaySupplierDueModal()">- ${_txt("Pay Supplier Due", "মহাজন দেনা পরিশোধ")}</button>
          </div>
        </div>

        <!-- 4-Tile Responsive KPI Overview -->
        <div class="product-kpi-grid" style="margin-bottom:14px;">
          <div class="product-kpi-card" style="${window.App.dueTab === 'customers' ? 'border-color:var(--danger);' : ''}" onclick="App.setDueTab('customers')">
            <div class="product-kpi-label" style="color:var(--danger); font-weight:700;">👤 ${_txt("Customer Receivable", "কাস্টমার বাকি পাওনা")}</div>
            <div class="product-kpi-val" style="color:var(--danger); font-family:monospace; font-size:15px;">${formatMoney(totalCustDue)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${allCustDues.length} ${_txt("customers owe", "জন ক্রেতার কাছে পাওনা")}</div>
          </div>

          <div class="product-kpi-card" style="${window.App.dueTab === 'cust_advances' ? 'border-color:var(--success);' : ''}" onclick="App.setDueTab('cust_advances')">
            <div class="product-kpi-label" style="color:var(--success); font-weight:700;">🌟 ${_txt("Customer Advance", "কাস্টমার অগ্রিম আমানত")}</div>
            <div class="product-kpi-val" style="color:var(--success); font-family:monospace; font-size:15px;">${formatMoney(totalCustAdvance)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${allCustAdvances.length} ${_txt("advance accounts", "জন ক্রেতার অগ্রিম জমা")}</div>
          </div>

          <div class="product-kpi-card" style="${window.App.dueTab === 'suppliers' ? 'border-color:var(--danger);' : ''}" onclick="App.setDueTab('suppliers')">
            <div class="product-kpi-label" style="color:var(--danger); font-weight:700;">🏢 ${_txt("Supplier Payable", "মহাজন মোট দেনা")}</div>
            <div class="product-kpi-val" style="color:var(--danger); font-family:monospace; font-size:15px;">${formatMoney(totalSuppDue)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${allSuppDues.length} ${_txt("suppliers due", "জন মহাজনকে প্রদেয়")}</div>
          </div>

          <div class="product-kpi-card" style="${window.App.dueTab === 'supp_advances' ? 'border-color:var(--info);' : ''}" onclick="App.setDueTab('supp_advances')">
            <div class="product-kpi-label" style="color:var(--info); font-weight:700;">🌟 ${_txt("Supplier Advance", "মহাজনকে অগ্রিম প্রদান")}</div>
            <div class="product-kpi-val" style="color:var(--info); font-family:monospace; font-size:15px;">${formatMoney(totalSuppAdvance)}</div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${allSuppAdvances.length} ${_txt("advance accounts", "জন মহাজনে অগ্রিম")}</div>
          </div>
        </div>

        <!-- Search Bar for Due Records -->
        <div style="display:flex; gap:8px; margin-bottom:12px;">
          <div style="position:relative; flex:1;">
            <input
              type="text"
              id="duePartySearchInput"
              class="form-control"
              style="padding-left:36px; padding-right:36px; font-weight:600;"
              placeholder="${_txt("Search customer or supplier name, phone, address...", "কাস্টমার বা মহাজনের নাম, ফোন বা ঠিকানা খুঁজুন...")}"
              value="${escapeAttr(window.App.duePartySearchQuery || '')}"
              oninput="window.App.duePartySearchQuery = this.value; if(window.App.currentView==='due') renderDueManagement(document.getElementById('viewContainer'));"
              autocomplete="off"
            />
            <span style="position:absolute; left:12px; top:11px; opacity:0.6;">🔍</span>
            <button type="button" class="icon-btn" style="position:absolute; right:4px; top:4px; width:32px; height:32px; border:none; display:${window.App.duePartySearchQuery ? 'flex' : 'none'};" onclick="window.App.duePartySearchQuery=''; if(window.App.currentView==='due') renderDueManagement(document.getElementById('viewContainer'));">✕</button>
          </div>
        </div>

        <!-- Horizontal Due Section Tabs -->
        <div style="margin-bottom:12px;">
          ${(() => {
            const dueItems = [
              { value: "customers", icon: "👤", label: _txt("Customer Dues", "কাস্টমার বাকি"), count: allCustDues.length },
              { value: "followup", icon: "🔔", label: _txt("Promise & Follow-up", "আজকের তাগাদা ও ওয়াদা"), count: actionableFollowupCount > 0 ? actionableFollowupCount : allFollowupItems.length },
              ...(emiModEnabled ? [{ value: "emi_ledger", icon: "📅", label: _txt("EMI / Installments", "কিস্তি খাতা (EMI)") }] : []),
              { value: "cust_advances", icon: "🌟", label: _txt("Customer Advances", "কাস্টমার অগ্রিম"), count: allCustAdvances.length },
              { value: "suppliers", icon: "🏢", label: _txt("Supplier Payables", "মহাজন দেনা"), count: allSuppDues.length },
              { value: "supp_advances", icon: "💠", label: _txt("Supplier Advances", "মহাজন অগ্রিম"), count: allSuppAdvances.length },
              { value: "history", icon: "📜", label: _txt("Collection History", "লেনদেন ইতিহাস"), count: allTx.length },
            ];
            return window.App.buildTabsHtml({
              ariaLabel: _txt("Due Ledger Sections", "বাকি খাতার বিভাগসমূহ"),
              active: selectedDueTabs[0] || window.App.dueTab || "customers",
              onSelectExpr: "App.setDueTab",
              compact: true,
              items: dueItems
            });
          })()}
        </div>

        <!-- Tab Content (supports viewing multiple sections stacked together) -->
        ${hasDueTab('customers') ? `
          ${showMultiDueHdr ? window.App.msSectionHeader(_txt("Customer Dues", "কাস্টমার বাকি"), `${allCustDues.length}`) : ""}
          ${custDues.length === 0 ? `
            <div class="empty-state">
              <p style="font-size:14px; font-weight:600;">${partySearch ? _txt("No customer matches found.", "কোনো কাস্টমার পাওয়া যায়নি।") : _txt("No customers have outstanding dues. Great news", "কোনো কাস্টমারের কাছে বাকি পাওনা নেই। শুভ সংবাদ")}</p>
              ${partySearch ? `<button class="btn btn-sm btn-outline" style="margin-top:6px;" onclick="window.App.duePartySearchQuery=''; renderDueManagement(document.getElementById('viewContainer'));">ফিল্টার ক্লিয়ার</button>` : ''}
            </div>
          ` : `
            <div class="responsive-desktop-table table-container">
              <table>
                <thead>
                  <tr>
                    <th>${_txt("Customer Name & Promise", "কাস্টমারের নাম ও ওয়াদা")}</th>
                    <th>${_txt("Phone", "ফোন")}</th>
                    <th>${_txt("Address & Follow-up Note", "ঠিকানা ও কল নোট")}</th>
                    <th style="text-align:right;">${_txt("Due Amount", "বাকি পরিমাণ")}</th>
                    <th style="text-align:right;">${_txt("Actions", "অ্যাকশন")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${paginatedCustDues.map(c => `
                    <tr>
                      <td>
                        <div style="font-weight:700;" class="customer-name">${escapeHtml(c.name)}</div>
                        ${c.duePromiseDate ? `<div style="margin-top:3px;">${buildPromiseBadgeHtml(c.duePromiseDate)}</div>` : ""}
                      </td>
                      <td>${c.phone ? `<a href="tel:${escapeAttr(String(c.phone || "").replace(/[^0-9+\-() ]/g, ""))}" style="color:var(--primary); text-decoration:none; font-weight:700;">📞 ${escapeHtml(c.phone)}</a>` : "-"}</td>
                      <td>
                        <div>${escapeHtml(c.address || "-")}</div>
                        ${c.dueFollowupNote ? `<div style="font-size:11px; color:var(--text-muted); margin-top:2px;">📝 ${escapeHtml(c.dueFollowupNote)}</div>` : ""}
                      </td>
                      <td style="text-align:right; font-weight:700; color:var(--danger); font-size:14px;">
                        ${formatMoney(c.dueBalance)}
                        ${(parseFloat(c.duePromisedAmount) || 0) > 0 && (parseFloat(c.duePromisedAmount) || 0) < (parseFloat(c.dueBalance) || 0) ? `<div style="font-size:10px; color:var(--primary); font-weight:700;">${isBn ? "ওয়াদা:" : "Promised:"} ${formatMoney(c.duePromisedAmount)}</div>` : ""}
                      </td>
                      <td style="text-align:right; display:flex; justify-content:flex-end; gap:5px; flex-wrap:wrap;">
                        ${c.phone ? `
                          <button class="btn btn-xs btn-outline" style="color:#25D366; font-weight:700;" onclick="App.shareFollowupWhatsApp('customer_due', '${c.id}')">📱 WhatsApp</button>
                        ` : ""}
                        <button class="btn btn-xs btn-outline" style="border-color:var(--warning); color:var(--warning); font-weight:700;" onclick="App.openCustomerPromiseModal('${c.id}')">📅 ${_txt("Promise/Note", "ওয়াদা/নোট")}</button>
                        <button class="btn btn-xs btn-outline" style="border-color:var(--primary); color:var(--primary); font-weight:700;" onclick="App.openCreateEmiModal('${c.id}')">📅 ${_txt("EMI", "কিস্তি")}</button>
                        <button class="btn btn-xs btn-primary" onclick="App.openCollectCustomerDueModal('${c.id}')">${_txt("Collect", "আদায় করুন")}</button>
                        <button class="btn btn-xs btn-outline" onclick="App.openCustomerLedgerModal('${c.id}')">${_txt("Ledger", "লেজার")}</button>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>

            <!-- Enhanced Mobile Customer Due Cards -->
            <div class="responsive-mobile-list" style="gap:10px;">
              ${paginatedCustDues.map(c => `
                <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);">
                  <div class="amc-header" style="align-items:flex-start; margin-bottom:8px;">
                    <div class="amc-header-left" style="gap:10px;">
                      <div class="amc-icon" style="width:44px; height:44px; border-radius:10px; background:var(--danger-lt); color:var(--danger); font-size:20px; font-weight:700; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                        👤
                      </div>
                      <div class="amc-title-box" style="min-width:0;">
                        <div class="amc-title customer-name" style="font-size:14.5px; font-weight:700; color:var(--text-main); margin-bottom:2px;">${escapeHtml(c.name)}</div>
                        <div class="amc-subtitle" style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                          ${c.phone ? `<a href="tel:${escapeAttr(String(c.phone || "").replace(/[^0-9+\-() ]/g, ""))}" style="color:var(--primary); font-weight:700; text-decoration:none;">📞 ${escapeHtml(c.phone)}</a>` : `<span>${_txt("No phone", "ফোন নম্বর নেই")}</span>`}
                          ${c.address ? `<span>• 📍 ${escapeHtml(c.address)}</span>` : ""}
                        </div>
                        ${c.duePromiseDate ? `<div style="margin-top:4px;">${buildPromiseBadgeHtml(c.duePromiseDate)}</div>` : ""}
                        ${c.dueFollowupNote ? `<div style="font-size:11px; color:var(--text-muted); margin-top:3px;">📝 ${escapeHtml(c.dueFollowupNote)}</div>` : ""}
                      </div>
                    </div>
                  </div>

                  <!-- Due Amount Banner -->
                  <div style="background:var(--danger-lt); border:1px solid rgba(239,68,68,0.25); border-radius:8px; padding:8px 12px; margin-bottom:4px; display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size:12px; font-weight:700; color:var(--danger);">${_txt("Total Due Amount", "মোট বকেয়া পাওনা")}:</span>
                    <span style="font-size:17px; font-weight:700; color:var(--danger); font-family:monospace;">${formatMoney(c.dueBalance)}</span>
                  </div>

                  <!-- Grid for Mobile Actions -->
                  <div class="product-mobile-card-actions" style="grid-template-columns:repeat(2, 1fr); gap:6px;">
                    <button type="button" class="product-quick-btn" style="background:var(--success); color:#fff; border:none;" onclick="App.openCollectCustomerDueModal('${c.id}')">
                      💵 ${_txt("Collect Due", "বাকি আদায়")}
                    </button>
                    <button type="button" class="product-quick-btn" style="border-color:var(--warning); color:var(--warning); font-weight:700;" onclick="App.openCustomerPromiseModal('${c.id}')">
                      📅 ${_txt("Promise / Note", "ওয়াদা ও কল নোট")}
                    </button>
                    <button type="button" class="product-quick-btn" style="border-color:var(--primary); color:var(--primary); font-weight:700;" onclick="App.openCreateEmiModal('${c.id}')">
                      📅 ${_txt("Convert to EMI", "কিস্তিতে ভাগ করুন")}
                    </button>
                    ${c.phone ? `
                      <button type="button" class="product-quick-btn" style="background:#25D366; color:#fff; border:none;" onclick="App.shareFollowupWhatsApp('customer_due', '${c.id}')">
                        📱 WhatsApp
                      </button>
                    ` : `
                      <button type="button" class="product-quick-btn" onclick="App.openCustomerLedgerModal('${c.id}')">
                        📜 ${_txt("Full Ledger", "খতিয়ান / লেজার")}
                      </button>
                    `}
                  </div>
                </div>
              `).join("")}
            </div>
            <div style="display:flex; justify-content:flex-end; margin-top:8px;">${custDuesPagHtml}</div>
          `}
        ` : ''}
        ${hasDueTab('followup') ? `
          ${showMultiDueHdr ? window.App.msSectionHeader(_txt("Promise & Daily Follow-up", "আজকের তাগাদা ও ওয়াদা"), `${allFollowupItems.length}`) : ""}
          <!-- UNIFIED DAILY FOLLOW-UP & PROMISE TRACKER VIEW -->
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:12px; padding:12px; margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
              <div>
                <div style="font-size:14.5px; font-weight:700; color:var(--text-main);">🔔 ${_txt("Customer Promise & Daily Follow-up Center", "কাস্টমার ওয়াদা ট্র্যাকার ও আজকের যৌথ তাগাদা তালিকা")}</div>
                <div style="font-size:11.5px; color:var(--text-muted);">${emiModEnabled ? _txt("Unified follow-up list combining Customer Due Promises and EMI Installments", "কাস্টমারের বকেয়া পরিশোধের ওয়াদার তারিখ এবং কিস্তির (EMI) যৌথ তাগাদা ও কল ফলো-আপ কেন্দ্র") : _txt("Customer Due Promises and Daily Follow-up Center", "কাস্টমারের বকেয়া পরিশোধের ওয়াদার তারিখ ও আজকের কল ফলো-আপ কেন্দ্র")}</div>
              </div>
              ${emiModEnabled ? `
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <select class="form-control" style="height:32px; font-size:12px; font-weight:700; width:auto; padding:0 10px;" onchange="window.App.dueFollowupSource = this.value; renderDueManagement(document.getElementById('viewContainer'));">
                  <option value="all" ${window.App.dueFollowupSource === 'all' ? 'selected' : ''}>📋 ${_txt("All Sources (Due + EMI)", "সব উৎস (বকেয়া ওয়াদা + কিস্তি)")}</option>
                  <option value="customer_due" ${window.App.dueFollowupSource === 'customer_due' ? 'selected' : ''}>👤 ${_txt("Customer Due Promises Only", "শুধু কাস্টমার বকেয়া ওয়াদা")}</option>
                  <option value="emi_installment" ${window.App.dueFollowupSource === 'emi_installment' ? 'selected' : ''}>📅 ${_txt("EMI Installments Only", "শুধু কিস্তি (EMI)")}</option>
                </select>
              </div>
              ` : ""}
            </div>

            <!-- 4 Follow-up Urgency KPI Cards -->
            <div class="product-kpi-grid" style="margin-bottom:10px;">
              <div class="product-kpi-card" style="cursor:pointer; ${window.App.dueFollowupFilter === 'overdue' ? 'border-color:var(--danger); background:var(--danger-lt);' : ''}" onclick="window.App.dueFollowupFilter='overdue'; renderDueManagement(document.getElementById('viewContainer'));">
                <div class="product-kpi-label" style="color:var(--danger); font-weight:700;">🔴 ${_txt("Overdue Promises & EMI", "মেয়াদোত্তীর্ণ ওয়াদা ও কিস্তি")}</div>
                <div class="product-kpi-val" style="color:var(--danger); font-family:monospace; font-size:15px;">${formatMoney(followupOverdueSum)}</div>
                <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${followupOverdueList.length} ${_txt("overdue follow-ups", "টি মেয়াদোত্তীর্ণ তাগাদা")}</div>
              </div>

              <div class="product-kpi-card" style="cursor:pointer; ${window.App.dueFollowupFilter === 'today' ? 'border-color:var(--warning); background:var(--warning-lt);' : ''}" onclick="window.App.dueFollowupFilter='today'; renderDueManagement(document.getElementById('viewContainer'));">
                <div class="product-kpi-label" style="color:var(--warning); font-weight:700;">🟠 ${_txt("Due Today (Today's Target)", "আজকের তাগাদা (আজ আদায়যোগ্য)")}</div>
                <div class="product-kpi-val" style="color:var(--warning); font-family:monospace; font-size:15px;">${formatMoney(followupTodaySum)}</div>
                <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${followupTodayList.length} ${_txt("scheduled for today", "টি আজকের ওয়াদা/কিস্তি")}</div>
              </div>

              <div class="product-kpi-card" style="cursor:pointer; ${window.App.dueFollowupFilter === 'upcoming' ? 'border-color:var(--primary);' : ''}" onclick="window.App.dueFollowupFilter='upcoming'; renderDueManagement(document.getElementById('viewContainer'));">
                <div class="product-kpi-label" style="color:var(--primary); font-weight:700;">🔵 ${_txt("Upcoming (Next 7 Days)", "আসন্ন তাগাদা (আগামী ৭ দিন)")}</div>
                <div class="product-kpi-val" style="color:var(--primary); font-family:monospace; font-size:15px;">${formatMoney(followupUpcomingSum)}</div>
                <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${followupUpcomingList.length} ${_txt("upcoming in 7 days", "টি আগামী ৭ দিনে")}</div>
              </div>

              <div class="product-kpi-card" style="cursor:pointer; ${window.App.dueFollowupFilter === 'unscheduled' ? 'border-color:var(--text-muted);' : ''}" onclick="window.App.dueFollowupFilter='unscheduled'; renderDueManagement(document.getElementById('viewContainer'));">
                <div class="product-kpi-label" style="color:var(--text-muted); font-weight:700;">⏳ ${_txt("No Promise Date Set", "ওয়াদার তারিখ নির্ধারিত নেই")}</div>
                <div class="product-kpi-val" style="color:var(--text-main); font-family:monospace; font-size:15px;">${formatMoney(followupUnscheduledSum)}</div>
                <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${followupUnscheduledList.length} ${_txt("unscheduled customer dues", "জন কাস্টমারের ওয়াদা সেট করা নেই")}</div>
              </div>
            </div>

            <!-- Urgency Multi-Select Dropdown -->
            <div>
              ${(() => {
                window.App.registerMsHandler("dueFollowupMs", (vals) => {
                  window.App.dueFollowupFilters = vals.length ? vals : ["all"];
                  window.App.dueFollowupFilter = window.App.dueFollowupFilters[0];
                  renderDueManagement(document.getElementById("viewContainer"));
                });
                return window.App.buildMultiSelectHtml({
                  id: "dueFollowupMs",
                  ariaLabel: _txt("Follow-up Urgency Filter", "তাগাদার জরুরিত্ব ফিল্টার"),
                  labelPrefix: _txt("Filter:", "ফিল্টার:"),
                  selected: selectedFollowupFilters,
                  allowAll: true,
                  allValue: "all",
                  compact: true,
                  items: [
                    { value: "all", label: _txt("All Follow-ups", "সব তালিকা"), count: allFollowupItems.length },
                    { value: "actionable", label: _txt("Today & Overdue", "আজ ও মেয়াদোত্তীর্ণ"), count: actionableFollowupCount },
                    { value: "overdue", label: _txt("Overdue", "মেয়াদোত্তীর্ণ"), count: followupOverdueList.length },
                    { value: "today", label: _txt("Due Today", "আজকের তাগাদা"), count: followupTodayList.length },
                    { value: "upcoming", label: _txt("Upcoming", "আসন্ন ওয়াদা"), count: followupUpcomingList.length },
                    { value: "unscheduled", label: _txt("No Promise Date", "তারিখ বিহীন বকেয়া"), count: followupUnscheduledList.length },
                  ],
                  hint: _txt("Check 2+ urgencies together", "একাধিক অবস্থা একসাথে দেখুন")
                });
              })()}
            </div>
          </div>

          ${filteredFollowups.length === 0 ? `
            <div class="empty-state">
              <p style="font-size:14px; font-weight:700;">${_txt("No follow-up items match the selected filter.", "নির্বাচিত ফিল্টারে কোনো তাগাদা বা ওয়াদার এন্ট্রি নেই।")}</p>
              ${window.App.dueFollowupFilter !== 'all' ? `<button class="btn btn-sm btn-outline" style="margin-top:6px;" onclick="window.App.dueFollowupFilter='all'; renderDueManagement(document.getElementById('viewContainer'));">📋 ${_txt("Show All Follow-up Items", "সব তালিকা দেখুন")}</button>` : ""}
            </div>
          ` : `
            <div class="responsive-desktop-table table-container">
              <table>
                <thead>
                  <tr>
                    <th>${_txt("Customer & Phone", "কাস্টমার ও ফোন")}</th>
                    <th>${_txt("Type / Source", "ধরন / উৎস")}</th>
                    <th>${_txt("Promise / Due Date", "ওয়াদা / পরিশোধের তারিখ")}</th>
                    <th>${_txt("Call Note / Remarks", "কল নোট / মন্তব্য")}</th>
                    <th style="text-align:right;">${_txt("Promised / Collectible", "আদায়যোগ্য / ওয়াদা")}</th>
                    <th style="text-align:right;">${_txt("Actions", "অ্যাকশন")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${paginatedFollowups.map(item => {
                    let urgBadge = "";
                    if (item.urgency === "overdue") urgBadge = `<span class="badge bg-danger-lt c-danger" style="font-weight:700;">🔴 ${isBn ? "মেয়াদোত্তীর্ণ:" : "Overdue:"} ${formatDate(item.dueDate)}</span>`;
                    else if (item.urgency === "today") urgBadge = `<span class="badge bg-warning-lt c-warning" style="font-weight:700;">🟠 ${isBn ? "আজকের তাগাদা:" : "Due Today:"} ${formatDate(item.dueDate)}</span>`;
                    else if (item.dueDate) urgBadge = `<span class="badge bg-info-lt c-info" style="font-weight:700;">🔵 ${formatDate(item.dueDate)}</span>`;
                    else urgBadge = `<span class="badge" style="background:var(--bg-surface-alt); color:var(--text-muted);">⏳ ${isBn ? "তারিখ সেট নেই" : "No Date Set"}</span>`;

                    const typeBadge = item.sourceType === "emi_installment"
                      ? `<span class="badge bg-info-lt c-info" style="font-weight:700;">📅 ${isBn ? `কিস্তি #${item.installmentNo}` : `EMI #${item.installmentNo}`} (${escapeHtml(item.invoiceNo)})</span>`
                      : `<span class="badge bg-danger-lt c-danger" style="font-weight:700;">👤 ${isBn ? "কাস্টমার বাকি" : "Customer Due"}</span>`;

                    return `
                      <tr>
                        <td>
                          <div style="font-weight:700; color:var(--text-main);">${escapeHtml(item.customerName)}</div>
                          <div style="font-size:11.5px; margin-top:2px;">
                            ${item.phone ? `<a href="tel:${escapeHtml(item.phone)}" style="color:var(--primary); font-weight:700; text-decoration:none;">📞 ${escapeHtml(item.phone)}</a>` : `<span style="color:var(--text-muted);">${isBn ? "ফোন নেই" : "No phone"}</span>`}
                          </div>
                        </td>
                        <td>${typeBadge}</td>
                        <td>${urgBadge}</td>
                        <td style="max-width:240px;">
                          ${item.note ? `<div style="font-size:11.5px; color:var(--text-main);">📝 ${escapeHtml(item.note)}</div>` : `<span style="font-size:11px; color:var(--text-muted);">-</span>`}
                        </td>
                        <td style="text-align:right;">
                          <div style="font-weight:700; color:var(--danger); font-size:14px; font-family:monospace;">${formatMoney(item.collectibleAmount)}</div>
                          ${item.totalDue > item.collectibleAmount ? `<div style="font-size:10px; color:var(--text-muted);">${isBn ? "মোট বকেয়া:" : "Total Due:"} ${formatMoney(item.totalDue)}</div>` : ""}
                        </td>
                        <td style="text-align:right; display:flex; justify-content:flex-end; gap:5px; flex-wrap:wrap;">
                          ${item.phone ? `
                            <a href="tel:${escapeHtml(item.phone)}" class="btn btn-xs btn-outline" style="text-decoration:none; font-weight:700;">📞 ${_txt("Call", "কল")}</a>
                            <button type="button" class="btn btn-xs btn-outline" style="color:#25D366; font-weight:700;" onclick="App.shareFollowupWhatsApp('${item.sourceType}', '${item.sourceType === 'emi_installment' ? item.planId : item.customerId}', ${item.instIndex || 0})">💬 WhatsApp</button>
                          ` : ""}
                          ${item.sourceType === "emi_installment" ? `
                            <button type="button" class="btn btn-xs btn-outline" style="border-color:var(--warning); color:var(--warning); font-weight:700;" onclick="App.openRescheduleEmiModal('${item.planId}', ${item.instIndex})">🔄 ${_txt("Reschedule", "তারিখ পরিবর্তন")}</button>
                            <button type="button" class="btn btn-xs btn-primary" onclick="App.openCollectEmiInstallmentModal('${item.planId}', ${item.instIndex})">💵 ${_txt("Collect EMI", "কিস্তি আদায়")}</button>
                          ` : `
                            <button type="button" class="btn btn-xs btn-outline" style="border-color:var(--warning); color:var(--warning); font-weight:700;" onclick="App.openCustomerPromiseModal('${item.customerId}')">📅 ${_txt("Promise/Note", "ওয়াদা/নোট")}</button>
                            <button type="button" class="btn btn-xs btn-primary" onclick="App.openCollectCustomerDueModal('${item.customerId}')">💵 ${_txt("Collect Due", "বাকি আদায়")}</button>
                          `}
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>

            <!-- Mobile Cards for Follow-up Center -->
            <div class="responsive-mobile-list" style="gap:10px;">
              ${paginatedFollowups.map(item => {
                let urgBadge = "";
                if (item.urgency === "overdue") urgBadge = `<span class="badge bg-danger-lt c-danger" style="font-weight:700;">🔴 ${isBn ? "মেয়াদোত্তীর্ণ:" : "Overdue:"} ${formatDate(item.dueDate)}</span>`;
                else if (item.urgency === "today") urgBadge = `<span class="badge bg-warning-lt c-warning" style="font-weight:700;">🟠 ${isBn ? "আজকের তাগাদা:" : "Due Today:"} ${formatDate(item.dueDate)}</span>`;
                else if (item.dueDate) urgBadge = `<span class="badge bg-info-lt c-info" style="font-weight:700;">🔵 ${formatDate(item.dueDate)}</span>`;
                else urgBadge = `<span class="badge" style="background:var(--bg-surface-alt); color:var(--text-muted);">⏳ ${isBn ? "তারিখ সেট নেই" : "No Date Set"}</span>`;

                const typeBadge = item.sourceType === "emi_installment"
                  ? `<span class="badge bg-info-lt c-info" style="font-weight:700;">📅 ${isBn ? `কিস্তি #${item.installmentNo}` : `EMI #${item.installmentNo}`}</span>`
                  : `<span class="badge bg-danger-lt c-danger" style="font-weight:700;">👤 ${isBn ? "কাস্টমার বাকি" : "Customer Due"}</span>`;

                return `
                  <div class="app-mobile-card" style="padding:12px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface);">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:6px;">
                      <div>
                        <div style="font-size:14.5px; font-weight:700; color:var(--text-main);">${escapeHtml(item.customerName)}</div>
                        <div style="font-size:11.5px; margin-top:2px;">
                          ${item.phone ? `<a href="tel:${escapeHtml(item.phone)}" style="color:var(--primary); font-weight:700; text-decoration:none;">📞 ${escapeHtml(item.phone)}</a>` : `<span style="color:var(--text-muted);">${isBn ? "ফোন নেই" : "No phone"}</span>`}
                        </div>
                      </div>
                      <div style="text-align:right; display:flex; flex-direction:column; align-items:flex-end; gap:4px;">
                        ${typeBadge}
                        ${urgBadge}
                      </div>
                    </div>

                    ${item.note ? `<div style="font-size:11.5px; color:var(--text-muted); background:var(--bg-surface-alt); padding:6px 8px; border-radius:6px; margin-bottom:8px;">📝 ${escapeHtml(item.note)}</div>` : ""}

                    <div style="background:var(--danger-lt); border:1px solid rgba(239,68,68,0.25); border-radius:8px; padding:7px 10px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
                      <span style="font-size:11.5px; font-weight:700; color:var(--danger);">${item.sourceType === 'emi_installment' ? _txt("Installment Amount", "কিস্তির পরিমাণ") : _txt("Promised / Due Amount", "ওয়াদাকৃত / বকেয়া")}:</span>
                      <span style="font-size:16px; font-weight:700; color:var(--danger); font-family:monospace;">${formatMoney(item.collectibleAmount)}</span>
                    </div>

                    <div class="product-mobile-card-actions" style="grid-template-columns:repeat(2, 1fr); gap:6px;">
                      ${item.sourceType === "emi_installment" ? `
                        <button type="button" class="product-quick-btn" style="background:var(--success); color:#fff; border:none;" onclick="App.openCollectEmiInstallmentModal('${item.planId}', ${item.instIndex})">
                          💵 ${_txt("Collect EMI", "কিস্তি আদায়")}
                        </button>
                        <button type="button" class="product-quick-btn" style="border-color:var(--warning); color:var(--warning); font-weight:700;" onclick="App.openRescheduleEmiModal('${item.planId}', ${item.instIndex})">
                          🔄 ${_txt("Reschedule", "তারিখ পরিবর্তন")}
                        </button>
                      ` : `
                        <button type="button" class="product-quick-btn" style="background:var(--success); color:#fff; border:none;" onclick="App.openCollectCustomerDueModal('${item.customerId}')">
                          💵 ${_txt("Collect Due", "বাকি আদায়")}
                        </button>
                        <button type="button" class="product-quick-btn" style="border-color:var(--warning); color:var(--warning); font-weight:700;" onclick="App.openCustomerPromiseModal('${item.customerId}')">
                          📅 ${_txt("Promise / Note", "ওয়াদা ও নোট")}
                        </button>
                      `}
                      ${item.phone ? `
                        <a href="tel:${escapeHtml(item.phone)}" class="product-quick-btn" style="text-decoration:none; text-align:center;">
                          📞 ${_txt("Call Now", "কল করুন")}
                        </a>
                        <button type="button" class="product-quick-btn" style="background:#25D366; color:#fff; border:none;" onclick="App.shareFollowupWhatsApp('${item.sourceType}', '${item.sourceType === 'emi_installment' ? item.planId : item.customerId}', ${item.instIndex || 0})">
                          💬 WhatsApp
                        </button>
                      ` : ""}
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
            <div style="display:flex; justify-content:flex-end; margin-top:8px;">${followupPagHtml}</div>
          `}
        ` : ''}
        ${hasDueTab('emi_ledger') ? `
          ${showMultiDueHdr ? window.App.msSectionHeader(_txt("EMI / Installments", "কিস্তি খাতা (EMI)")) : ""}
          <div id="dueInlineEmiContainer" style="margin-top:8px;"></div>
        ` : ''}
        ${hasDueTab('cust_advances') ? `
          ${showMultiDueHdr ? window.App.msSectionHeader(_txt("Customer Advances", "কাস্টমার অগ্রিম"), `${allCustAdvances.length}`) : ""}
          ${custAdvances.length === 0 ? `
            <div class="empty-state">
              <p style="font-size:14px; font-weight:600;">${partySearch ? _txt("No advance matches found.", "কোনো কাস্টমার পাওয়া যায়নি।") : _txt("No customers have advance deposit balances.", "কোনো কাস্টমারের অগ্রিম জমা ব্যালেন্স নেই।")}</p>
            </div>
          ` : `
            <div class="responsive-desktop-table table-container">
              <table>
                <thead>
                  <tr>
                    <th>${_txt("Customer Name", "কাস্টমারের নাম")}</th>
                    <th>${_txt("Phone", "ফোন")}</th>
                    <th>${_txt("Address", "ঠিকানা")}</th>
                    <th style="text-align:right;">${_txt("Advance Deposit", "অগ্রিম জমা স্থিতি")}</th>
                    <th style="text-align:right;">${_txt("Actions", "অ্যাকশন")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${paginatedCustAdvances.map(c => `
                    <tr>
                      <td style="font-weight:700;" class="customer-name">${escapeHtml(c.name)}</td>
                      <td>${c.phone ? `<a href="tel:${escapeAttr(String(c.phone || "").replace(/[^0-9+\-() ]/g, ""))}" style="color:var(--primary); text-decoration:none;">📞 ${escapeHtml(c.phone)}</a>` : "-"}</td>
                      <td>${escapeHtml(c.address || "-")}</td>
                      <td style="text-align:right; font-weight:700; color:var(--success); font-size:14px;">
                        🌟 ${formatMoney(Math.abs(c.dueBalance))}
                      </td>
                      <td style="text-align:right; display:flex; justify-content:flex-end; gap:6px;">
                        <button class="btn btn-xs btn-warning" onclick="App.openRefundCustomerAdvanceModal('${c.id}')">💵 ${_txt("Refund", "নগদ ফেরত")}</button>
                        <button class="btn btn-xs btn-outline" onclick="App.openCustomerLedgerModal('${c.id}')">📜 ${_txt("Ledger", "খতিয়ান")}</button>
                        <button class="btn btn-xs btn-primary" onclick="App.posCustomer = '${c.id}'; App.navigate('sales');">🛒 ${_txt("Sale", "বিক্রয়")}</button>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>

            <!-- Enhanced Mobile Customer Advance Cards -->
            <div class="responsive-mobile-list" style="gap:10px;">
              ${paginatedCustAdvances.map(c => `
                <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);">
                  <div class="amc-header" style="align-items:flex-start; margin-bottom:8px;">
                    <div class="amc-header-left" style="gap:10px;">
                      <div class="amc-icon" style="width:44px; height:44px; border-radius:10px; background:var(--success-lt); color:var(--success); font-size:20px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                        🌟
                      </div>
                      <div class="amc-title-box" style="min-width:0;">
                        <div class="amc-title customer-name" style="font-size:14.5px; font-weight:700; color:var(--text-main); margin-bottom:2px;">${escapeHtml(c.name)}</div>
                        <div class="amc-subtitle" style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                          ${c.phone ? `<a href="tel:${escapeAttr(String(c.phone || "").replace(/[^0-9+\-() ]/g, ""))}" style="color:var(--primary); font-weight:700; text-decoration:none;">📞 ${escapeHtml(c.phone)}</a>` : `<span>${_txt("No phone", "ফোন নম্বর নেই")}</span>`}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style="background:var(--success-lt); border:1px solid rgba(16,185,129,0.25); border-radius:8px; padding:8px 12px; margin-bottom:4px; display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size:12px; font-weight:700; color:var(--success);">${_txt("Advance Deposit", "অগ্রিম জমা ব্যালেন্স")}:</span>
                    <span style="font-size:17px; font-weight:700; color:var(--success); font-family:monospace;">🌟 ${formatMoney(Math.abs(c.dueBalance))}</span>
                  </div>

                  <div class="product-mobile-card-actions" style="grid-template-columns:repeat(3, 1fr); gap:6px;">
                    <button type="button" class="product-quick-btn" style="background:var(--primary-lt); color:var(--primary);" onclick="App.posCustomer = '${c.id}'; App.navigate('sales');">
                      🛒 ${_txt("Sell (POS)", "বিক্রয়")}
                    </button>
                    <button type="button" class="product-quick-btn" onclick="App.openRefundCustomerAdvanceModal('${c.id}')">
                      💵 ${_txt("Refund", "নগদ ফেরত")}
                    </button>
                    <button type="button" class="product-quick-btn" onclick="App.openCustomerLedgerModal('${c.id}')">
                      📜 ${_txt("Ledger", "খতিয়ান")}
                    </button>
                  </div>
                </div>
              `).join("")}
            </div>
            <div style="display:flex; justify-content:flex-end; margin-top:8px;">${custAdvPagHtml}</div>
          `}
        ` : ''}
        ${hasDueTab('suppliers') ? `
          ${showMultiDueHdr ? window.App.msSectionHeader(_txt("Supplier Payables", "মহাজন দেনা"), `${allSuppDues.length}`) : ""}
          ${suppDues.length === 0 ? `
            <div class="empty-state">
              <p style="font-size:14px; font-weight:600;">${partySearch ? _txt("No supplier matches found.", "কোনো মহাজন পাওয়া যায়নি।") : _txt("No supplier payables. All clear", "মহাজনদের কোনো দেনা বাকি নেই। সব পরিশোধিত")}</p>
            </div>
          ` : `
            <div class="responsive-desktop-table table-container">
              <table>
                <thead>
                  <tr>
                    <th>${_txt("Supplier Name", "মহাজনের নাম")}</th>
                    <th>${_txt("Company", "প্রতিষ্ঠান")}</th>
                    <th>${_txt("Phone", "ফোন")}</th>
                    <th style="text-align:right;">${_txt("Payable Amount", "দেনা পরিমাণ")}</th>
                    <th style="text-align:right;">${_txt("Actions", "অ্যাকশন")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${paginatedSuppDues.map(s => `
                    <tr>
                      <td style="font-weight:700;">${escapeHtml(s.name)}</td>
                      <td>${escapeHtml(s.company || "-")}</td>
                      <td>${s.phone ? `<a href="tel:${escapeAttr(String(s.phone || "").replace(/[^0-9+\-() ]/g, ""))}" style="color:var(--primary); text-decoration:none;">📞 ${escapeHtml(s.phone)}</a>` : "-"}</td>
                      <td style="text-align:right; font-weight:700; color:var(--danger); font-size:14px;">${formatMoney(s.dueBalance)}</td>
                      <td style="text-align:right; display:flex; justify-content:flex-end; gap:6px;">
                        <button class="btn btn-xs btn-outline" onclick="App.openEditSupplierModal('${s.id}')">✏️ ${_txt("Edit", "এডিট")}</button>
                        <button class="btn btn-xs btn-primary" onclick="App.openPaySupplierDueModal('${s.id}')">${_txt("Pay", "পরিশোধ")}</button>
                        <button class="btn btn-xs btn-outline" onclick="App.openSupplierLedgerModal('${s.id}')">${_txt("Ledger", "লেজার")}</button>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>

            <!-- Enhanced Mobile Supplier Due Cards -->
            <div class="responsive-mobile-list" style="gap:10px;">
              ${paginatedSuppDues.map(s => `
                <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);">
                  <div class="amc-header" style="align-items:flex-start; margin-bottom:8px;">
                    <div class="amc-header-left" style="gap:10px;">
                      <div class="amc-icon" style="width:44px; height:44px; border-radius:10px; background:var(--danger-lt); color:var(--danger); font-size:20px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                        🏢
                      </div>
                      <div class="amc-title-box" style="min-width:0;">
                        <div class="amc-title" style="font-size:14.5px; font-weight:700; color:var(--text-main); margin-bottom:2px;">${escapeHtml(s.name)}</div>
                        <div class="amc-subtitle" style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                          ${s.company ? `<span>🏢 ${escapeHtml(s.company)}</span>` : ""}
                          ${s.phone ? `<a href="tel:${escapeAttr(String(s.phone || "").replace(/[^0-9+\-() ]/g, ""))}" style="color:var(--primary); font-weight:700; text-decoration:none;">📞 ${escapeHtml(s.phone)}</a>` : ""}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style="background:var(--danger-lt); border:1px solid rgba(239,68,68,0.25); border-radius:8px; padding:8px 12px; margin-bottom:4px; display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size:12px; font-weight:700; color:var(--danger);">${_txt("Payable Amount", "মহাজন প্রদেয় দেনা")}:</span>
                    <span style="font-size:17px; font-weight:700; color:var(--danger); font-family:monospace;">${formatMoney(s.dueBalance)}</span>
                  </div>

                  <div class="product-mobile-card-actions" style="grid-template-columns:repeat(3, 1fr); gap:6px;">
                    <button type="button" class="product-quick-btn" style="background:var(--danger); color:#fff; border:none;" onclick="App.openPaySupplierDueModal('${s.id}')">
                      💵 ${_txt("Pay Due", "দেনা শোধ")}
                    </button>
                    <button type="button" class="product-quick-btn" onclick="App.openSupplierLedgerModal('${s.id}')">
                      📜 ${_txt("Ledger", "লেজার")}
                    </button>
                    <button type="button" class="product-quick-btn" onclick="App.openEditSupplierModal('${s.id}')">
                      ✏️ ${_txt("Edit", "এডিট")}
                    </button>
                  </div>
                </div>
              `).join("")}
            </div>
            <div style="display:flex; justify-content:flex-end; margin-top:8px;">${suppDuesPagHtml}</div>
          `}
        ` : ''}
        ${hasDueTab('supp_advances') ? `
          ${showMultiDueHdr ? window.App.msSectionHeader(_txt("Supplier Advances", "মহাজন অগ্রিম"), `${allSuppAdvances.length}`) : ""}
          ${suppAdvances.length === 0 ? `
            <div class="empty-state"><p>${_txt("No suppliers have advance deposit balances.", "মহাজনদের নিকট কোনো অগ্রিম জমা ব্যালেন্স নেই।")}</p></div>
          ` : `
            <div class="responsive-desktop-table table-container">
              <table>
                <thead>
                  <tr>
                    <th>${_txt("Supplier Name", "মহাজনের নাম")}</th>
                    <th>${_txt("Company / Phone", "প্রতিষ্ঠান / ফোন")}</th>
                    <th style="text-align:right;">${_txt("Advance Balance", "অগ্রিম প্রদান স্থিতি")}</th>
                    <th style="text-align:right;">${_txt("Actions", "অ্যাকশন")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${paginatedSuppAdvances.map(s => `
                    <tr>
                      <td style="font-weight:700;">${escapeHtml(s.name)}</td>
                      <td>${s.company || s.phone || "-"}</td>
                      <td style="text-align:right; font-weight:700; color:var(--info); font-size:14px;">
                        🌟 ${formatMoney(Math.abs(s.dueBalance))}
                      </td>
                      <td style="text-align:right; display:flex; justify-content:flex-end; gap:6px;">
                        <button class="btn btn-xs btn-outline" onclick="App.openSupplierLedgerModal('${s.id}')">📜 ${_txt("Ledger", "খতিয়ান")}</button>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>

            <!-- Enhanced Mobile Supplier Advance Cards -->
            <div class="responsive-mobile-list" style="gap:10px;">
              ${paginatedSuppAdvances.map(s => `
                <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);">
                  <div class="amc-header" style="align-items:flex-start; margin-bottom:8px;">
                    <div class="amc-header-left" style="gap:10px;">
                      <div class="amc-icon" style="width:44px; height:44px; border-radius:10px; background:var(--info-lt); color:var(--info); font-size:20px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                        🌟
                      </div>
                      <div class="amc-title-box" style="min-width:0;">
                        <div class="amc-title" style="font-size:14.5px; font-weight:700; color:var(--text-main); margin-bottom:2px;">${escapeHtml(s.name)}</div>
                        <div class="amc-subtitle" style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                          ${s.company ? `<span>🏢 ${escapeHtml(s.company)}</span>` : ""}
                          ${s.phone ? `<a href="tel:${escapeAttr(String(s.phone || "").replace(/[^0-9+\-() ]/g, ""))}" style="color:var(--primary); font-weight:700; text-decoration:none;">📞 ${escapeHtml(s.phone)}</a>` : ""}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style="background:var(--info-lt); border:1px solid rgba(2,132,199,0.25); border-radius:8px; padding:8px 12px; margin-bottom:4px; display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size:12px; font-weight:700; color:var(--info);">${_txt("Advance to Supplier", "মহাজন অগ্রিম ব্যালেন্স")}:</span>
                    <span style="font-size:17px; font-weight:700; color:var(--info); font-family:monospace;">🌟 ${formatMoney(Math.abs(s.dueBalance))}</span>
                  </div>

                  <div class="product-mobile-card-actions" style="grid-template-columns:repeat(2, 1fr); gap:6px;">
                    <button type="button" class="product-quick-btn" style="background:var(--primary-lt); color:var(--primary);" onclick="App.navigate('purchases');">
                      🛒 ${_txt("New Purchase", "নতুন ক্রয়")}
                    </button>
                    <button type="button" class="product-quick-btn" onclick="App.openSupplierLedgerModal('${s.id}')">
                      📜 ${_txt("Ledger", "খতিয়ান")}
                    </button>
                  </div>
                </div>
              `).join("")}
            </div>
            <div style="display:flex; justify-content:flex-end; margin-top:8px;">${suppAdvPagHtml}</div>
          `}
        ` : ''}
        ${hasDueTab('history') ? `
          ${showMultiDueHdr ? window.App.msSectionHeader(_txt("Collection History", "লেনদেন ইতিহাস"), `${allTx.length}`) : ""}
          <!-- Collection History Tab -->
          <div class="smp-ms-toolbar" style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:9px; border:1px solid var(--border-color); margin-bottom:14px;">
            <select class="form-control" aria-label="${_txt("Date Filter", "তারিখ ফিল্টার")}" style="height:36px; font-size:12px; font-weight:700;" onchange="App.setDueHistoryFilterDate(this.value)">
              <option value="today" ${filterDate === 'today' ? 'selected' : ''}>${_txt("Date: Today", "তারিখ: আজ")}</option>
              <option value="yesterday" ${filterDate === 'yesterday' ? 'selected' : ''}>${_txt("Date: Yesterday", "তারিখ: গতকাল")}</option>
              <option value="7days" ${filterDate === '7days' ? 'selected' : ''}>${_txt("Date: 7 Days", "তারিখ: ৭ দিন")}</option>
              <option value="all" ${filterDate === 'all' ? 'selected' : ''}>${_txt("Date: All", "তারিখ: সব")}</option>
            </select>
            <select class="form-control" aria-label="${_txt("Transaction Type", "লেনদেনের ধরন")}" style="height:36px; font-size:12px; font-weight:700;" onchange="App.setDueHistoryFilterType(this.value)">
              <option value="all" ${filterType === 'all' ? 'selected' : ''}>${_txt("Type: All", "ধরন: সব")}</option>
              <option value="customer" ${filterType === 'customer' ? 'selected' : ''}>${_txt("Customer Collected", "গ্রাহক আদায়")}</option>
              <option value="supplier" ${filterType === 'supplier' ? 'selected' : ''}>${_txt("Supplier Paid", "মহাজন দেনা")}</option>
            </select>
            <div style="display:flex; gap:6px; align-items:center;">
              <input type="text" id="dueHistorySearchInput" class="form-control" style="font-size:12px; height:36px; padding:4px 10px; width:100%;" placeholder="${_txt("Name or receipt no...", "নাম বা রশিদ নং...")}" value="${escapeAttr(searchTerm)}" oninput="App.handleDueHistorySearch(this.value)" />
              ${searchTerm ? `<button class="btn btn-xs btn-outline" style="height:36px;" onclick="App.handleDueHistorySearch('')">✕</button>` : ''}
            </div>
          </div>

          <div id="dueHistoryListArea">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <div style="font-size:13px; font-weight:700;">
              ${_txt("Total Transactions:", "মোট লেনদেন:")} <span style="color:var(--primary);">${filteredTx.length}</span>
            </div>
            <div style="font-size:13px; font-weight:700;">
              ${_txt("Total Paid/Collected:", "মোট পরিশোধ/আদায়:")} <span style="color:var(--success); font-size:15px;">${formatMoney(totalCollectedSum)}</span>
            </div>
          </div>

          ${filteredTx.length === 0 ? `
            <div class="empty-state"><p>${_txt("No transaction records found", "কোনো লেনদেনের রেকর্ড পাওয়া যায়নি")}</p></div>
          ` : `
            <div class="responsive-desktop-table table-container">
              <table>
                <thead>
                  <tr>
                    <th>${_txt("Date", "তারিখ")}</th>
                    <th>${_txt("Receipt No", "রশিদ নং")}</th>
                    <th>${_txt("Type", "ধরন")}</th>
                    <th>${_txt("Party / Org", "ব্যক্তি / প্রতিষ্ঠান")}</th>
                    <th>${_txt("Payment Method", "পেমেন্ট মাধ্যম")}</th>
                    <th style="text-align:right;">${_txt("Previous Due", "আদায়ের পূর্বের বাকি")}</th>
                    <th style="text-align:right;">${_txt("Amount", "টাকার পরিমাণ")}</th>
                    <th style="text-align:right;">${_txt("Remaining Balance", "অবশিষ্ট বাকি/অগ্রিম")}</th>
                    <th style="text-align:right;">${_txt("Actions", "অ্যাকশন")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${paginatedTx.map(tx => `
                    <tr>
                      <td style="font-size:12px;">${formatDate(tx.date)}</td>
                      <td style="font-family:monospace; font-weight:700;">${tx.id}</td>
                      <td><span class="badge ${tx.badgeClass}" style="font-size:11px;">${tx.typeName}</span></td>
                      <td style="font-weight:700;">${escapeHtml(tx.partyName)}</td>
                      <td>${tx.paymentMethod}</td>
                      <td style="text-align:right;">${formatMoney(tx.previousDue)}</td>
                      <td style="text-align:right; font-weight:700; color:${tx.type === 'customer' ? 'var(--success)' : 'var(--danger)'}; font-size:14px;">
                        ${formatMoney(tx.amount)}
                      </td>
                      <td style="text-align:right; font-weight:700; color:${tx.newDue > 0 ? 'var(--danger)' : tx.newDue < 0 ? 'var(--success)' : 'var(--text-muted)'};">
                        ${tx.newDue < 0 ? '🌟 ' + formatMoney(Math.abs(tx.newDue)) : formatMoney(tx.newDue)}
                      </td>
                      <td style="text-align:right; display:flex; justify-content:flex-end; gap:6px;">
                        <button class="btn btn-xs btn-outline" onclick="App.openPaymentReceiptPrintPreview('${tx.rawId}', '${tx.type}')" title="${_txt("Print Receipt", "রসিদ প্রিন্ট করুন")}">🖨️ ${_txt("Receipt", "রসিদ")}</button>
                        <button class="btn btn-xs btn-outline c-danger" onclick="App.delete${tx.type === 'customer' ? 'Customer' : 'Supplier'}Payment('${tx.rawId}', '${tx.partyId}')" title="${_txt("Delete record", "রেকর্ডটি মুছুন")}">🗑️ ${_txt("Delete", "মুছুন")}</button>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>

            <!-- Enhanced Mobile Card Layout for History -->
            <div class="responsive-mobile-list" style="gap:10px;">
              ${paginatedTx.map(tx => `
                <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 4px rgba(0,0,0,0.04);">
                  <div class="amc-header" style="align-items:flex-start; margin-bottom:8px;">
                    <div class="amc-header-left" style="gap:10px;">
                      <div class="amc-icon" style="width:42px; height:42px; border-radius:10px; background:var(--bg-surface-alt); border:1px solid var(--border-color); font-size:18px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                        ${tx.type === 'customer' ? '💵' : '🏢'}
                      </div>
                      <div class="amc-title-box" style="min-width:0;">
                        <div class="amc-title" style="font-size:14px; font-weight:700; color:var(--text-main); margin-bottom:2px;">${escapeHtml(tx.partyName)}</div>
                        <div class="amc-subtitle" style="font-size:11px; color:var(--text-muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                          <span>#${tx.id}</span>
                          <span>•</span>
                          <span>${formatDate(tx.date)}</span>
                          <span>•</span>
                          <span class="badge ${tx.badgeClass}" style="font-size:11px; padding:1px 5px;">${tx.paymentMethod}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style="background:var(--bg-surface-alt); border-radius:8px; padding:8px 10px; margin-bottom:6px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                    <div>
                      <div style="font-size:10.5px; color:var(--text-muted);">${_txt("Previous Due:", "আদায়ের পূর্বের বাকি:")}</div>
                      <div style="font-size:13px; font-weight:700; color:var(--text-main);">${formatMoney(tx.previousDue)}</div>
                    </div>
                    <div style="text-align:right;">
                      <div style="font-size:10.5px; color:var(--text-muted);">${_txt("Remaining Balance:", "অবশিষ্ট স্থিতি:")}</div>
                      <div style="font-size:13px; font-weight:700; color:${tx.newDue > 0 ? 'var(--danger)' : tx.newDue < 0 ? 'var(--success)' : 'var(--text-muted)'}; font-family:monospace;">
                        ${tx.newDue < 0 ? '🌟 ' + formatMoney(Math.abs(tx.newDue)) : formatMoney(tx.newDue)}
                      </div>
                    </div>
                  </div>

                  <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px; padding-top:6px; border-top:1px dashed var(--border-color);">
                    <div style="font-size:16px; font-weight:700; color:${tx.type === 'customer' ? 'var(--success)' : 'var(--danger)'}; font-family:monospace;">
                      ${formatMoney(tx.amount)}
                    </div>
                    <div style="display:flex; gap:6px;">
                      <button class="btn btn-xs btn-outline" onclick="App.openPaymentReceiptPrintPreview('${tx.rawId}', '${tx.type}')">🖨️ ${_txt("Receipt", "রসিদ")}</button>
                      <button class="btn btn-xs btn-outline c-danger" onclick="App.delete${tx.type === 'customer' ? 'Customer' : 'Supplier'}Payment('${tx.rawId}', '${tx.partyId}')">🗑️</button>
                    </div>
                  </div>
                </div>
              `).join("")}
            </div>
            <div style="display:flex; justify-content:flex-end; margin-top:8px;">${historyPagHtml}</div>
          `}
        ` : ''}
      </div>

      <!-- Floating Action Button on Mobile to Collect Due Instantly -->
      <button type="button" class="product-fab-btn" style="background:var(--success); box-shadow:0 2px 8px rgba(16,18,20,0.14);" onclick="App.openCollectCustomerDueModal()" title="${_txt("Collect Customer Due", "কাস্টমার বাকি আদায়")}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        <span>${_txt("Collect Due", "বাকি আদায়")}</span>
      </button>
    `);

    if (emiModEnabled && hasDueTab("emi_ledger")) {
      const emiBox = document.getElementById("dueInlineEmiContainer");
      if (emiBox && typeof window.App.renderEmiLedgerView === "function") {
        window.App.renderEmiLedgerView(emiBox);
      }
    }
  }

  async function renderCashClosing(container) {
    const isMod = (k) => (typeof window.App?.isModuleEnabled === "function" ? window.App.isModuleEnabled(k) : true);
    const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
    const isBn = (lang === "bn");
    const todayStr = window.App.closingDate || formatDateToYMD(new Date());
    
    // Fetch all transactional datasets in parallel
    const [salesRaw, invoicesRaw, purchases, income, expenses, customerPayments, supplierPayments, salesReturns, purchaseReturns, capital, previousClosings, products, vatEntries, bankTransactions, bankAccounts, staffLoans, damageWriteOffs, chequeRegister] = await Promise.all([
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
      dbGetAll("cashClosings"),
      dbGetAll("products"),
      dbGetAll("vat_ledger"),
      dbGetAll("bankTransactions"),
      dbGetAll("bankAccounts"),
      dbGetAll("staffLoans"),
      dbGetAll("damageWriteOffs"),
      dbGetAll("chequeRegister")
    ]);

    // Helper to detect non-cash book entries (Damage Write-Off, Asset Depreciation, Audit Shortage)
    const isNonCashEntry = (rec) => {
      if (!rec) return false;
      const m = String(rec.paymentMethod || rec.method || "").toLowerCase();
      const cat = String(rec.category || "").toLowerCase();
      const idStr = String(rec.id || "");
      return (
        m.includes("write-off") ||
        m.includes("depreciation") ||
        m.includes("adjustment") ||
        cat.includes("write-off") ||
        cat.includes("depreciation") ||
        idStr.startsWith("EXP-DMG-") ||
        idStr.startsWith("EXP-DEP-") ||
        idStr.startsWith("EXP-AUD-")
      );
    };

    // Merge and deduplicate sales and invoices
    const salesMap = new Map();
    (invoicesRaw || []).forEach(inv => {
      if (inv && (inv.invoiceNo || inv.id)) salesMap.set(String(inv.invoiceNo || inv.id), inv);
    });
    (salesRaw || []).forEach(s => {
      if (s && (s.invoiceNo || s.id)) salesMap.set(String(s.invoiceNo || s.id), s);
    });
    const sales = Array.from(salesMap.values());

    previousClosings.sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
    
    // Universal Pagination for Cash Closings
    window.App._paginationCallbacks["cash_closings"] = () => {
      renderCashClosing(document.getElementById("viewContainer"));
    };
    const { items: paginatedClosings, paginationHtml: closingsPaginationHtml } = window.App.paginate(previousClosings, "cash_closings");

    // Get opening cash: either from previous closing or default
    const lastClosing = previousClosings[0];
    const defaultOpening = lastClosing ? (parseFloat(lastClosing.nextDayOpeningFloat ?? lastClosing.closingCash) || 0) : 1000;
    const openingCash = window.App.closingOpeningCash !== undefined ? window.App.closingOpeningCash : defaultOpening;
    const cashDrop = window.App.closingCashDrop !== undefined ? window.App.closingCashDrop : 0;

    // Filter today's sales
    const todayAllSales = sales.filter(s => {
      const d = (s.createdAt || s.date || "").split("T")[0];
      return d === todayStr;
    });

    // Sales breakdown by payment channels
    let cashSalesAmount = 0;
    let mfsSalesAmount = 0;
    let cardSalesAmount = 0;
    let bankSalesAmount = 0;
    let newDueGivenAmount = 0;
    let totalSalesGross = 0;

    todayAllSales.forEach(s => {
      const grand = parseFloat(s.grandTotal ?? s.total ?? 0) || 0;
      const paid = parseFloat(s.paid ?? s.paidAmount ?? 0) || 0;
      const due = parseFloat(s.due ?? 0) || 0;
      totalSalesGross += grand;
      newDueGivenAmount += due;

      const method = String(s.paymentMethod || "").trim();
      const isDigital = ['Bank', 'MFS', 'Card', 'bank', 'mfs', 'card'].includes(method) || !!s.bankAccountId;

      if (method.toLowerCase() === "split" && s.splitPayment) {
        cashSalesAmount += parseFloat(s.splitPayment.cash ?? s.splitPayment.cashAmount ?? 0);
        const digMethod = s.splitPayment.digitalMethod || s.splitMethod || "MFS";
        const digVal = parseFloat(s.splitPayment.digitalAmount ?? s.splitPayment.digital ?? 0);
        if (digMethod === "MFS" || digMethod === "bKash" || digMethod === "Nagad" || digMethod === "Rocket") mfsSalesAmount += digVal;
        else if (digMethod === "Card") cardSalesAmount += digVal;
        else bankSalesAmount += digVal;
      } else if (isDigital) {
        if (method === "MFS" || method === "bKash" || method === "Nagad" || method === "Rocket") mfsSalesAmount += paid;
        else if (method === "Card") cardSalesAmount += paid;
        else bankSalesAmount += paid;
      } else {
        // Any non-digital paid amount (Cash, Due partial down-payment, EMI cash down-payment, etc.)
        cashSalesAmount += paid;
      }
    });

    // Customer payments (Due collections, EMI, COD)
    const todayCustPayments = customerPayments.filter(cp => {
      const d = (cp.createdAt || cp.date || "").split("T")[0];
      return d === todayStr;
    });
    let cashCustCollections = 0;
    let digitalCustCollections = 0;
    todayCustPayments.forEach(cp => {
      const amt = parseFloat(cp.amount || 0);
      const m = String(cp.paymentMethod || cp.method || "Cash").trim();
      const isDig = ['Bank', 'MFS', 'Card', 'bank', 'mfs', 'card'].includes(m) || !!cp.bankAccountId;
      if (m.toLowerCase() === "adjustment" || isNonCashEntry(cp)) return; // Adjustments are non-cash book entries
      if (!isDig) cashCustCollections += amt;
      else digitalCustCollections += amt;
    });

    // Other cash income
    const todayIncome = income.filter(i => {
      const d = (i.createdAt || i.date || "").split("T")[0];
      const m = String(i.paymentMethod || "Cash").trim();
      const isDig = ['Bank', 'MFS', 'Card', 'bank', 'mfs', 'card'].includes(m) || !!i.bankAccountId;
      return d === todayStr && !isDig && !isNonCashEntry(i);
    });
    const cashIncomeAmount = todayIncome.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);

    // Cash purchases (includes down-payments on credit purchases)
    const todayPurchases = purchases.filter(p => {
      const d = (p.createdAt || p.date || "").split("T")[0];
      const m = String(p.paymentMethod || "Cash").trim();
      const isDig = ['Bank', 'MFS', 'Card', 'bank', 'mfs', 'card'].includes(m) || !!p.bankAccountId;
      return d === todayStr && !isDig;
    });
    const cashPurchasesAmount = todayPurchases.reduce((sum, p) => sum + (parseFloat(p.paidAmount ?? p.paid ?? 0) || 0), 0);

    // Cash expenses (excluding non-cash write-offs and depreciation)
    const todayExpenses = expenses.filter(e => {
      const d = (e.createdAt || e.date || "").split("T")[0];
      const m = String(e.paymentMethod || "Cash").trim();
      const isDig = ['Bank', 'MFS', 'Card', 'bank', 'mfs', 'card'].includes(m) || !!e.bankAccountId;
      return d === todayStr && !isDig && !isNonCashEntry(e);
    });
    const cashExpensesAmount = todayExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);

    // Non-cash transactions today for separate summary display
    const todayNonCashExpenses = expenses.filter(e => {
      const d = (e.createdAt || e.date || "").split("T")[0];
      return d === todayStr && isNonCashEntry(e);
    });
    const todayDamageWriteOffTotal = (damageWriteOffs || []).filter(dw => (dw.date || dw.createdAt || "").split("T")[0] === todayStr).reduce((s, dw) => s + (parseFloat(dw.totalLoss) || 0), 0);
    const todayDepreciationTotal = todayNonCashExpenses.filter(e => String(e.category || "").toLowerCase().includes("depreciation") || String(e.id || "").startsWith("EXP-DEP-")).reduce((s, e) => s + (parseFloat(e.amount) || 0), 0);
    const todayClearedChequesTotal = (chequeRegister || []).filter(ch => ch.status === "Cleared" && (ch.updatedAt || ch.maturityDate || "").split("T")[0] === todayStr).reduce((s, ch) => s + (parseFloat(ch.amount) || 0), 0);
    const totalNonCashToday = roundMoney(todayDamageWriteOffTotal + todayDepreciationTotal + todayClearedChequesTotal);

    // Supplier payments
    const todaySuppPayments = supplierPayments.filter(sp => {
      const d = (sp.createdAt || sp.date || "").split("T")[0];
      const m = String(sp.paymentMethod || "Cash").trim();
      const isDig = ['Bank', 'MFS', 'Card', 'bank', 'mfs', 'card'].includes(m) || !!sp.bankAccountId;
      return d === todayStr && !isDig && !isNonCashEntry(sp);
    });
    const cashSuppPaymentsAmount = todaySuppPayments.reduce((sum, sp) => sum + (parseFloat(sp.amount) || 0), 0);

    // Staff Loans disbursed in Cash today
    const todayStaffLoansCash = (staffLoans || []).filter(sl => {
      const d = (sl.createdAt || sl.date || "").split("T")[0];
      const m = String(sl.paymentMethod || "Cash").trim();
      const isDig = ['Bank', 'MFS', 'Card', 'bank', 'mfs', 'card'].includes(m) || !!sl.bankAccountId;
      return d === todayStr && !isDig;
    }).reduce((sum, sl) => sum + (parseFloat(sl.loanAmount) || 0), 0);

    // Sales returns cash refund
    const todaySalesReturnsCash = salesReturns.filter(sr => {
      const d = (sr.createdAt || sr.date || "").split("T")[0];
      const m = String(sr.refundMethod || "cash").toLowerCase();
      return d === todayStr && (m.includes("cash") || m === "cash_refund");
    }).reduce((sum, sr) => sum + (parseFloat(sr.totalReturnAmount || sr.total) || 0), 0);

    // Purchase returns cash refund received
    const todayPurchaseReturnsCash = purchaseReturns.filter(pr => {
      const d = (pr.createdAt || pr.date || "").split("T")[0];
      const m = String(pr.refundMethod || "cash").toLowerCase();
      return d === todayStr && (m.includes("cash") || m === "cash_received");
    }).reduce((sum, pr) => sum + (parseFloat(pr.totalReturnAmount || pr.total) || 0), 0);

    // Capital in (Cash) & Drawings (Cash)
    const todayCapitalInCash = capital.filter(c => {
      const d = (c.createdAt || c.date || "").split("T")[0];
      const m = String(c.paymentMethod || "Cash").trim();
      const isDig = ['Bank', 'MFS', 'Card', 'bank', 'mfs', 'card'].includes(m) || !!c.bankAccountId;
      return d === todayStr && c.type === "Capital In" && !isDig;
    }).reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0);

    const todayDrawingsCash = capital.filter(c => {
      const d = (c.createdAt || c.date || "").split("T")[0];
      const m = String(c.paymentMethod || "Cash").trim();
      const isDig = ['Bank', 'MFS', 'Card', 'bank', 'mfs', 'card'].includes(m) || !!c.bankAccountId;
      return d === todayStr && (c.type === "Drawing" || c.type === "Drawings") && !isDig;
    }).reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0);

    // Bank Drawer Transfers (ব্যাংক থেকে ক্যাশ ড্রয়ারে নগদ আনা / ড্রয়ার থেকে ব্যাংকে জমা)
    const todayBankWithdrawalsToDrawer = (bankTransactions || []).filter(bt => {
      if (!bt || bt.isTransfer || String(bt.id || "").startsWith("BT-TRF-")) return false;
      const d = (bt.date || bt.createdAt || "").split("T")[0];
      const dest = String(bt.destination || "").toLowerCase();
      const isCash = dest.includes("cash") || dest.includes("drawer") || dest.includes("ড্রয়ার") || dest.includes("ক্যাশ") || !bt.destination;
      return d === todayStr && (bt.type === "Withdraw" || bt.type === "Withdrawal") && isCash;
    }).reduce((sum, bt) => sum + (parseFloat(bt.amount) || 0), 0);

    const todayBankDepositsFromDrawer = (bankTransactions || []).filter(bt => {
      if (!bt || bt.isTransfer || String(bt.id || "").startsWith("BT-TRF-")) return false;
      const d = (bt.date || bt.createdAt || "").split("T")[0];
      const src = String(bt.source || "").toLowerCase();
      const isCash = src.includes("cash") || src.includes("drawer") || src.includes("ড্রয়ার") || src.includes("ক্যাশ") || !bt.source;
      return d === todayStr && bt.type === "Deposit" && isCash;
    }).reduce((sum, bt) => sum + (parseFloat(bt.amount) || 0), 0);

    // Cash VAT Treasury payments today
    const todayVatTreasuryCash = (vatEntries || []).filter(v => {
      const d = (v.date || v.createdAt || "").split("T")[0];
      const m = String(v.paymentMethod || "Cash").trim();
      const isDig = ['Bank', 'MFS', 'Card', 'bank', 'mfs', 'card'].includes(m) || !!v.bankAccountId;
      return d === todayStr && v.type === "payment" && !isDig;
    }).reduce((sum, v) => sum + (parseFloat(v.taxAmount) || 0), 0);

    // Calculations
    const totalCashIn = roundMoney(cashSalesAmount + cashCustCollections + cashIncomeAmount + todayCapitalInCash + todayPurchaseReturnsCash + todayBankWithdrawalsToDrawer);
    const totalCashOut = roundMoney(cashPurchasesAmount + cashExpensesAmount + cashSuppPaymentsAmount + todayStaffLoansCash + todaySalesReturnsCash + todayDrawingsCash + todayVatTreasuryCash + todayBankDepositsFromDrawer);
    const expectedDrawerCash = roundMoney(openingCash + totalCashIn - totalCashOut - cashDrop);
    const totalDigitalCollected = mfsSalesAmount + cardSalesAmount + bankSalesAmount + digitalCustCollections;
    
    const actualCash = window.App.closingActualCash !== undefined ? window.App.closingActualCash : expectedDrawerCash;
    const diff = actualCash - expectedDrawerCash;
    const nextDayOpeningFloat = window.App.closingNextDayFloat !== undefined ? window.App.closingNextDayFloat : openingCash;

    // 3-Way Reconciliation Metrics (Counter vs. Cash Book vs. General Ledger 1010)
    const cashBookNetToday = roundMoney(totalCashIn - totalCashOut - cashDrop);
    let glCashNetToday = cashBookNetToday;
    try {
      const allJournals = (await dbGetAll("journalEntries")) || [];
      const todayJournals = allJournals.filter(j => (j.date || j.createdAt || "").split("T")[0] === todayStr);
      if (todayJournals.length > 0) {
        let glDr = 0, glCr = 0;
        todayJournals.forEach(j => {
          (j.lines || []).forEach(ln => {
            if (String(ln.accountCode) === "1010") {
              glDr += parseFloat(ln.debit) || 0;
              glCr += parseFloat(ln.credit) || 0;
            }
          });
        });
        glCashNetToday = roundMoney(glDr - glCr - cashDrop);
      }
    } catch (e) {}

    // Check low stock products today (Priority 3 Fix: accurately check currentStock)
    const lowStockItems = products.filter(p => {
      const curStock = parseFloat(p.currentStock !== undefined ? p.currentStock : p.stock) || 0;
      const minStock = parseFloat(p.minStock !== undefined ? p.minStock : (p.alertQty || 5)) || 5;
      return curStock <= minStock;
    });

    // Bank & MFS accounts individual reconciliation
    const bankReconList = (bankAccounts || []).map(acc => {
      const accSales = todayAllSales.filter(s => {
        if (s.bankAccountId === acc.id) return true;
        if (s.splitPayment && s.splitPayment.bankAccountId === acc.id) return true;
        return false;
      }).reduce((sum, s) => {
        if (s.splitPayment && s.splitPayment.bankAccountId === acc.id) {
          return sum + (parseFloat(s.splitPayment.digital || 0) || 0);
        }
        return sum + (parseFloat(s.paid ?? s.paidAmount ?? 0) || 0);
      }, 0);

      const accCustCollections = todayCustPayments.filter(cp => {
        return (cp.bankAccountId === acc.id || cp.accountId === acc.id) && cp.paymentMethod !== "Cash" && cp.paymentMethod !== "Adjustment";
      }).reduce((sum, cp) => sum + (parseFloat(cp.amount || 0) || 0), 0);

      const accDeposits = (bankTransactions || []).filter(bt => {
        const d = (bt.date || bt.createdAt || "").split("T")[0];
        return d === todayStr && bt.accountId === acc.id && (bt.type === "Deposit" || bt.type === "deposit");
      }).reduce((sum, bt) => sum + (parseFloat(bt.amount || 0) || 0), 0);

      const accWithdrawals = (bankTransactions || []).filter(bt => {
        const d = (bt.date || bt.createdAt || "").split("T")[0];
        return d === todayStr && bt.accountId === acc.id && (bt.type === "Withdraw" || bt.type === "withdrawal" || bt.type === "Transfer");
      }).reduce((sum, bt) => sum + (parseFloat(bt.amount || 0) || 0), 0);

      const accExpenses = todayExpenses.filter(e => e.bankAccountId === acc.id).reduce((sum, e) => sum + (parseFloat(e.amount || 0) || 0), 0);
      const accSuppPayments = todaySuppPayments.filter(sp => sp.bankAccountId === acc.id).reduce((sum, sp) => sum + (parseFloat(sp.amount || 0) || 0), 0);

      const totalInflow = accSales + accCustCollections + accDeposits;
      const totalOutflow = accWithdrawals + accExpenses + accSuppPayments;
      const netChange = totalInflow - totalOutflow;

      return {
        account: acc,
        sales: accSales,
        collections: accCustCollections,
        deposits: accDeposits,
        withdrawals: accWithdrawals,
        expenses: accExpenses,
        suppPayments: accSuppPayments,
        totalInflow,
        totalOutflow,
        netChange,
        currentBalance: parseFloat(acc.currentBalance || 0) || 0
      };
    });

    const totalDigitalBankInflow = bankReconList.reduce((sum, r) => sum + r.totalInflow, 0);
    const totalDigitalBankOutflow = bankReconList.reduce((sum, r) => sum + r.totalOutflow, 0);
    const totalDigitalBankLiquidity = bankReconList.reduce((sum, r) => sum + r.currentBalance, 0);

    // Render HTML
    container.innerHTML = `
      <div class="view-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
        <div>
          <h2 style="margin:0; font-size:20px; font-weight:700; display:flex; align-items:center; gap:8px;">
            <span>💼</span>
            <span>${isBn ? "দৈনিক ক্যাশ ক্লোজিং ও রিকনসিলিয়েশন" : "Daily Cash Closing & Reconciliation"}</span>
          </h2>
          <p style="margin:2px 0 0; font-size:12px; color:var(--text-muted);">
            ${isBn ? "ক্যাশ কাউন্টারের টাকা গণনা, ডিজিটাল পেমেন্ট ও উদ্বৃত্ত/ঘাটতি বিশ্লেষণ" : "Verify drawer cash, digital payments, bank drops and surplus/deficit"}
          </p>
        </div>

        <div class="action-btn-grid" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <input 
            type="date" 
            class="form-control" 
            style="width:auto; height:36px; font-size:13px; font-weight:700; border-radius:10px;" 
            value="${todayStr}" 
            onchange="App.setCashClosingDate(this.value)" 
          />
          <button class="btn btn-sm btn-outline" onclick="App.openCashClosingPrintPreview('current')" style="display:flex; align-items:center; justify-content:center; gap:6px; font-weight:700;">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/></svg>
            <span>${isBn ? "স্লিপ প্রিন্ট" : "Print Slip"}</span>
          </button>
          <button class="btn btn-sm btn-outline" style="color:#25D366; border-color:rgba(37,211,102,0.4); font-weight:700;" onclick="App.shareCashClosingWhatsApp()">
            <span>📱</span>
            <span>${isBn ? "হোয়াটসঅ্যাপ রিপোর্ট" : "WhatsApp Report"}</span>
          </button>
          ${isMod("cash_ledger") ? `
          <button class="btn btn-sm btn-outline" onclick="App.navigate('cash_ledger')" style="display:flex; align-items:center; justify-content:center; gap:6px; font-weight:700; border-color:var(--primary); color:var(--primary);">
            <span>📖</span>
            <span>${isBn ? "ক্যাশ খতিয়ান" : "Cash Ledger"}</span>
          </button>
          ` : ""}
          ${isMod("bank_ledger") ? `
          <button class="btn btn-sm btn-primary" onclick="App.navigate('bank_ledger')" style="display:flex; align-items:center; justify-content:center; gap:6px; font-weight:700; background:var(--primary); border:none;">
            <span>🏦</span>
            <span>${isBn ? "ব্যাংক লেজার ও জমা" : "Bank Ledger"}</span>
          </button>
          ` : ""}
        </div>
      </div>

      <!-- 4 Executive KPI Cards in 2x2 Grid -->
      <div class="product-kpi-grid" style="margin-bottom:14px;">
        
        <!-- Net Expected Cash in Drawer -->
        <div class="product-kpi-card" style="border-left:4px solid var(--primary);">
          <div style="font-size:11.5px; font-weight:700; color:var(--text-muted); margin-bottom:4px; display:flex; justify-content:space-between; align-items:flex-start; gap:6px;">
            <span>💵 ${isBn ? "ড্রয়ারের প্রত্যাশিত ক্যাশ" : "Expected Drawer Cash"}</span>
            <span style="font-size:10px; background:rgba(15, 118, 110, 0.1); color:var(--primary); padding:2px 7px; border-radius:10px; white-space:nowrap; flex-shrink:0;">${isBn ? "ক্যাশ কাউন্টার" : "Counter"}</span>
          </div>
          <div style="font-size:18px; font-weight:700; color:var(--primary); font-family:monospace;">${formatMoney(expectedDrawerCash)}</div>
          <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">
            ${isBn ? "প্রারম্ভিক" : "Opening"}: ${formatMoney(openingCash)} | ${isBn ? "নেট জমা" : "Net Inflow"}: ${formatMoney(totalCashIn - totalCashOut)}
          </div>
        </div>

        <!-- Total Digital Inflows -->
        <div class="product-kpi-card" style="border-left:4px solid #10b981;">
          <div style="font-size:11.5px; font-weight:700; color:var(--text-muted); margin-bottom:4px; display:flex; justify-content:space-between; align-items:flex-start; gap:6px;">
            <span>📱 ${isBn ? "ডিজিটাল পেমেন্ট জমা" : "Digital Payments Collected"}</span>
            <span style="font-size:10px; background:rgba(16,185,129,0.1); color:#10b981; padding:2px 7px; border-radius:10px; white-space:nowrap; flex-shrink:0;">${isBn ? "মোবাইল/ব্যাংক" : "Digital"}</span>
          </div>
          <div style="font-size:18px; font-weight:700; color:#10b981; font-family:monospace;">${formatMoney(totalDigitalCollected)}</div>
          <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">
            MFS: ${formatMoney(mfsSalesAmount)}
          </div>
        </div>

        <!-- Gross Daily Sales -->
        <div class="product-kpi-card" style="border-left:4px solid #f59e0b;">
          <div style="font-size:11.5px; font-weight:700; color:var(--text-muted); margin-bottom:4px; display:flex; justify-content:space-between; align-items:flex-start; gap:6px;">
            <span>🛒 ${isBn ? "সারাদিনের মোট বিক্রি" : "Total Daily Gross Sales"}</span>
            <span style="font-size:10px; background:rgba(245,158,11,0.1); color:#f59e0b; padding:2px 7px; border-radius:10px; white-space:nowrap; flex-shrink:0;">${todayAllSales.length} ${isBn ? "টি চালান" : "Invoices"}</span>
          </div>
          <div style="font-size:18px; font-weight:700; color:#f59e0b; font-family:monospace;">${formatMoney(totalSalesGross)}</div>
          <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">
            ${isBn ? "নগদ" : "Cash"}: ${formatMoney(cashSalesAmount)} | ${isBn ? "নতুন বাকি" : "Due"}: ${formatMoney(newDueGivenAmount)}
          </div>
        </div>

        <!-- Variance Status -->
        <div class="product-kpi-card" style="border-left:4px solid ${Math.abs(diff) < 0.01 ? '#10b981' : (diff > 0 ? 'var(--primary)' : '#ef4444')};">
          <div style="font-size:11.5px; font-weight:700; color:var(--text-muted); margin-bottom:4px; display:flex; justify-content:space-between; align-items:flex-start; gap:6px;">
            <span>⚖️ ${isBn ? "উদ্বৃত্ত / ঘাটতি স্ট্যাটাস" : "Variance Status"}</span>
            <span style="font-size:10px; background:${Math.abs(diff) < 0.01 ? 'rgba(16,185,129,0.1)' : (diff > 0 ? 'rgba(15, 118, 110, 0.1)' : 'rgba(239,68,68,0.1)')}; color:${Math.abs(diff) < 0.01 ? '#10b981' : (diff > 0 ? 'var(--primary)' : '#ef4444')}; padding:2px 7px; border-radius:10px; white-space:nowrap; flex-shrink:0;">
              ${Math.abs(diff) < 0.01 ? (isBn ? 'ব্যালেন্সড' : 'Balanced') : (diff > 0 ? (isBn ? 'উদ্বৃত্ত' : 'Surplus') : (isBn ? 'ঘাটতি' : 'Deficit'))}
            </span>
          </div>
          <div style="font-size:18px; font-weight:700; color:${Math.abs(diff) < 0.01 ? '#10b981' : (diff > 0 ? 'var(--primary)' : '#ef4444')}; font-family:monospace;">
            ${Math.abs(diff) < 0.01 ? '৳ 0.00' : (diff > 0 ? '+' + formatMoney(diff) : '-' + formatMoney(Math.abs(diff)))}
          </div>
          <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">
            ${Math.abs(diff) < 0.01 ? (isBn ? '✓ কোনো গরমিল নেই' : '✓ Perfectly matched') : (diff > 0 ? (isBn ? 'ক্যাশবক্সে অতিরিক্ত টাকা' : 'Excess cash in drawer') : (isBn ? 'ক্যাশবক্সে টাকা কম আছে' : 'Cash shortage in drawer'))}
          </div>
        </div>

      </div>

      <!-- Main Two-Column Master Grid -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:14px; margin-bottom:20px;">
        
        <!-- LEFT COLUMN: Comprehensive Cash Flow Statement -->
        <div class="card" style="padding:18px; border-radius:8px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; padding-bottom:10px; border-bottom:1px solid var(--border-color);">
            <h3 style="margin:0; font-size:15px; font-weight:700; display:flex; align-items:center; gap:6px;">
              <span>📑</span>
              <span>${isBn ? "ক্যাশ প্রবাহ বিবরণী" : "Cash Flow Statement"}</span>
            </h3>
            <span style="font-size:11px; font-weight:700; color:var(--primary); background:rgba(15, 118, 110, 0.08); padding:3px 8px; border-radius:12px;">${todayStr}</span>
          </div>

          <!-- Opening Cash Input -->
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:12px; padding:12px; margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <div>
                <label style="font-size:12px; font-weight:700; color:var(--text-main); display:block; margin-bottom:2px;">
                  ☀️ ${isBn ? "প্রারম্ভিক ক্যাশ:" : "Opening Cash Balance:"}
                </label>
                <div style="font-size:11px; color:var(--text-muted);">${isBn ? "সকালে ক্যাশ ড্রয়ারে থাকা মোট ভাংতি টাকা" : "Cash present in drawer at start of day"}</div>
              </div>
              <input 
                type="number" 
                min="0" 
                step="any" 
                class="form-control" 
                style="width:130px; height:36px; font-size:14px; font-weight:700; text-align:right; border-radius:8px;" 
                value="${openingCash}" 
                onchange="App.setClosingOpeningCash(this.value)" 
              />
            </div>
          </div>

          <!-- Cash Inflows Table -->
          <div style="margin-bottom:14px;">
            <div style="font-size:12px; font-weight:700; color:var(--success); margin-bottom:6px; display:flex; align-items:center; gap:4px;">
              <span>➕</span>
              <span>${isBn ? "মোট ক্যাশ জমা" : "Total Cash Inflows"}: ${formatMoney(totalCashIn)}</span>
            </div>
            <div style="display:flex; flex-direction:column; gap:6px; font-size:12.5px; background:var(--bg-surface-alt); padding:10px 12px; border-radius:10px; border:1px solid var(--border-color);">
              <div style="display:flex; justify-content:space-between;">
                <span>🛒 ${isBn ? "নগদ বিক্রয়" : "Cash Sales"}:</span>
                <strong style="color:var(--success);">+${formatMoney(cashSalesAmount)}</strong>
              </div>
              <div style="display:flex; justify-content:space-between;">
                <span>👤 ${isBn ? "কাস্টমার বকেয়া আদায়" : "Customer Due Collected"}:</span>
                <strong style="color:var(--success);">+${formatMoney(cashCustCollections)}</strong>
              </div>
              <div style="display:flex; justify-content:space-between;">
                <span>💵 ${isBn ? "অন্যান্য নগদ আয়" : "Other Cash Income"}:</span>
                <strong style="color:var(--success);">+${formatMoney(cashIncomeAmount)}</strong>
              </div>
              <div style="display:flex; justify-content:space-between;">
                <span>📦 ${isBn ? "ক্রয় ফেরত নগদ গ্রহণ" : "Purchase Return Cash"}:</span>
                <strong style="color:var(--success);">+${formatMoney(todayPurchaseReturnsCash)}</strong>
              </div>
              <div style="display:flex; justify-content:space-between;">
                <span>🏦 ${isBn ? "ব্যবসায় মূলধন জমা" : "Capital Deposited"}:</span>
                <strong style="color:var(--success);">+${formatMoney(todayCapitalInCash)}</strong>
              </div>
              ${todayBankWithdrawalsToDrawer > 0 ? `
              <div style="display:flex; justify-content:space-between;">
                <span>🏧 ${isBn ? "ব্যাংক থেকে ড্রয়ারে নগদ আনা" : "Bank Withdrawal to Drawer"}:</span>
                <strong style="color:var(--success);">+${formatMoney(todayBankWithdrawalsToDrawer)}</strong>
              </div>
              ` : ''}
            </div>
          </div>

          <!-- Cash Outflows Table -->
          <div style="margin-bottom:14px;">
            <div style="font-size:12px; font-weight:700; color:var(--danger); margin-bottom:6px; display:flex; align-items:center; gap:4px;">
              <span>➖</span>
              <span>${isBn ? "মোট ক্যাশ খরচ ও পরিশোধ" : "Total Cash Outflows"}: ${formatMoney(totalCashOut)}</span>
            </div>
            <div style="display:flex; flex-direction:column; gap:6px; font-size:12.5px; background:var(--bg-surface-alt); padding:10px 12px; border-radius:10px; border:1px solid var(--border-color);">
              <div style="display:flex; justify-content:space-between;">
                <span>📦 ${isBn ? "নগদ মালামাল ক্রয়" : "Cash Purchases"}:</span>
                <strong style="color:var(--danger);">-${formatMoney(cashPurchasesAmount)}</strong>
              </div>
              <div style="display:flex; justify-content:space-between;">
                <span>⚡ ${isBn ? "দোকান খরচ" : "Daily Expenses"}:</span>
                <strong style="color:var(--danger);">-${formatMoney(cashExpensesAmount)}</strong>
              </div>
              <div style="display:flex; justify-content:space-between;">
                <span>🚚 ${isBn ? "সাপ্লায়ার পাওনা পরিশোধ" : "Supplier Payments"}:</span>
                <strong style="color:var(--danger);">-${formatMoney(cashSuppPaymentsAmount)}</strong>
              </div>
              <div style="display:flex; justify-content:space-between;">
                <span>🔄 ${isBn ? "বিক্রয় ফেরত নগদ প্রদান" : "Sales Return Refund"}:</span>
                <strong style="color:var(--danger);">-${formatMoney(todaySalesReturnsCash)}</strong>
              </div>
              <div style="display:flex; justify-content:space-between;">
                <span>👤 ${isBn ? "মালিকের ব্যক্তিগত উত্তোলন" : "Personal Drawings"}:</span>
                <strong style="color:var(--danger);">-${formatMoney(todayDrawingsCash)}</strong>
              </div>
              ${todayBankDepositsFromDrawer > 0 ? `
              <div style="display:flex; justify-content:space-between;">
                <span>🏦 ${isBn ? "ড্রয়ার থেকে ব্যাংকে নগদ জমা" : "Drawer Cash Deposited to Bank"}:</span>
                <strong style="color:var(--danger);">-${formatMoney(todayBankDepositsFromDrawer)}</strong>
              </div>
              ` : ''}
              ${todayVatTreasuryCash > 0 ? `
              <div style="display:flex; justify-content:space-between;">
                <span>🏛️ ${isBn ? "সরকারি চালানে ভ্যাট জমা" : "VAT Treasury Challan Paid"}:</span>
                <strong style="color:var(--danger);">-${formatMoney(todayVatTreasuryCash)}</strong>
              </div>
              ` : ''}
            </div>
          </div>

          <!-- Cash Drop / Bank Deposit -->
          <div style="background:rgba(245,158,11,0.06); border:1px dashed #f59e0b; border-radius:12px; padding:12px; margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <div>
                <label style="font-size:12px; font-weight:700; color:#b45309; display:block; margin-bottom:2px;">
                  🏦 ${isBn ? "ক্যাশ ড্রপ বা ব্যাংক ডিপোজিট:" : "Safe Drop / Bank Deposit:"}
                </label>
                <div style="font-size:11px; color:var(--text-muted);">${isBn ? "ড্রয়ার থেকে লকার বা ব্যাংকে পাঠানো ক্যাশ" : "Cash transferred to safe/bank during day"}</div>
              </div>
              <input 
                type="number" 
                min="0" 
                step="any" 
                class="form-control" 
                style="width:130px; height:36px; font-size:14px; font-weight:700; text-align:right; border-radius:8px; border-color:#f59e0b;" 
                value="${cashDrop}" 
                placeholder="0.00"
                onchange="App.setClosingCashDrop(this.value)" 
              />
            </div>
            ${(bankAccounts || []).length > 0 ? `
            <div style="margin-top:8px; padding-top:8px; border-top:1px dashed rgba(245,158,11,0.35);">
              <label style="display:flex; align-items:center; gap:6px; font-size:11.5px; font-weight:700; cursor:pointer; color:#92400e;">
                <input type="checkbox" id="cashDropDepositToBankChk" onchange="const b=document.getElementById('cashDropBankAccBox'); if(b) b.style.display=this.checked?'block':'none';" />
                <span>${isBn ? "ক্যাশ ড্রপের টাকা সরাসরি ব্যাংক অ্যাকাউন্টে জমা (Deposit) করুন" : "Auto-deposit Cash Drop into selected Bank Account"}</span>
              </label>
              <div id="cashDropBankAccBox" style="display:none; margin-top:6px;">
                <select id="cashDropBankAccSelect" class="form-control" style="height:32px; font-size:12px; font-weight:700;">
                  ${(bankAccounts || []).map(b => `<option value="${b.id}">${escapeHtml(b.bankName)} (${escapeHtml(b.accountNumber || '')}) — ${formatMoney(b.currentBalance || 0)}</option>`).join("")}
                </select>
              </div>
            </div>
            ` : ''}
          </div>

          <!-- Non-Cash Transactions Separate Summary -->
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:10px 12px; margin-bottom:14px; font-size:12px;">
            <div style="font-weight:700; color:var(--text-main); margin-bottom:6px; display:flex; justify-content:space-between;">
              <span>📋 ${isBn ? "আজকের নন-ক্যাশ লেনদেন সামারি (ক্যাশ ড্রয়ার বহির্ভূত)" : "Non-Cash Transactions Summary (Excluded from Drawer)"}</span>
              <span style="font-weight:700; color:var(--warning);">${formatMoney(totalNonCashToday)}</span>
            </div>
            <div style="display:flex; justify-content:space-between; color:var(--text-muted); font-size:11.5px;">
              <span>⚖️ ${isBn ? "ড্যামেজ রাইট-অফ:" : "Damage Write-Off:"} <strong>${formatMoney(todayDamageWriteOffTotal)}</strong></span>
              <span>📉 ${isBn ? "অবচয় চার্জ:" : "Depreciation:"} <strong>${formatMoney(todayDepreciationTotal)}</strong></span>
              <span>💳 ${isBn ? "চেক ক্লিয়ারিং:" : "Cheques Cleared:"} <strong>${formatMoney(todayClearedChequesTotal)}</strong></span>
            </div>
          </div>

          <!-- 3-Way Live Reconciliation Panel -->
          <div style="background:rgba(16,185,129,0.06); border:1px solid rgba(16,185,129,0.3); border-radius:10px; padding:10px 12px; margin-bottom:14px; font-size:12px;">
            <div style="font-weight:700; color:var(--success); margin-bottom:6px; display:flex; justify-content:space-between; align-items:center;">
              <span>🔄 ${isBn ? "৩-মুখী লাইভ ক্যাশ মিলকরণ (3-Way Reconciliation)" : "3-Way Live Cash Reconciliation"}</span>
              <span class="badge bg-success-lt c-success" style="font-size:10px;">${Math.abs(diff) < 0.01 ? (isBn ? "✓ শতভাগ মিল" : "✓ Synced") : (isBn ? "গরমিল আছে" : "Variance")}</span>
            </div>
            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px; text-align:center;">
              <div style="background:var(--bg-surface); padding:6px; border-radius:6px; border:1px solid var(--border-color);">
                <div style="font-size:10px; color:var(--text-muted);">${isBn ? "১. ক্যাশ কাউন্টার (নিট)" : "1. Counter Net"}</div>
                <div style="font-weight:700; font-family:monospace; color:var(--primary);">${formatMoney(actualCash - openingCash)}</div>
              </div>
              <div style="background:var(--bg-surface); padding:6px; border-radius:6px; border:1px solid var(--border-color);">
                <div style="font-size:10px; color:var(--text-muted);">${isBn ? "২. রোকড় খতিয়ান (নিট)" : "2. Cash Book Net"}</div>
                <div style="font-weight:700; font-family:monospace; color:var(--success);">${formatMoney(cashBookNetToday)}</div>
              </div>
              <div style="background:var(--bg-surface); padding:6px; border-radius:6px; border:1px solid var(--border-color);">
                <div style="font-size:10px; color:var(--text-muted);">${isBn ? "৩. জেনারেল লেজার (1010)" : "3. GL Cash (1010)"}</div>
                <div style="font-weight:700; font-family:monospace; color:var(--info);">${formatMoney(glCashNetToday)}</div>
              </div>
            </div>
          </div>

          <!-- Net Expected Calculation Box -->
          <div style="background:var(--primary-lt); border:1.5px solid var(--primary); border-radius:12px; padding:12px 14px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-size:11px; font-weight:700; color:var(--primary); text-transform:uppercase; letter-spacing:0.5px;">${isBn ? "হিসাব অনুযায়ী ড্রয়ারে ক্যাশ থাকা উচিত" : "Net Expected Drawer Cash"}</div>
              <div style="font-size:11px; color:var(--text-muted);">(${formatMoney(openingCash)} + ${formatMoney(totalCashIn)} - ${formatMoney(totalCashOut)} - ${formatMoney(cashDrop)})</div>
            </div>
            <div style="font-size:22px; font-weight:700; color:var(--primary);">${formatMoney(expectedDrawerCash)}</div>
          </div>

        </div>

        <!-- RIGHT COLUMN: Physical Cash Verification & Denominations Counter -->
        <div class="card" style="padding:18px; border-radius:8px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; padding-bottom:10px; border-bottom:1px solid var(--border-color);">
            <h3 style="margin:0; font-size:15px; font-weight:700; display:flex; align-items:center; gap:6px;">
              <span>💵</span>
              <span>${isBn ? "নোট গণনা ও ড্রয়ার ভেরিফিকেশন" : "Cash Denominations Counter"}</span>
            </h3>
            <div style="display:flex; gap:6px;">
              <button class="btn btn-xs btn-outline" onclick="App.autoFillDenomination(${expectedDrawerCash})" title="${isBn ? 'প্রত্যাশিত ক্যাশ দিয়ে স্বয়ংক্রিয়ভাবে নোট পূরণ করুন' : 'Auto fill notes with expected amount'}">
                ⚡ ${isBn ? "অটো-ফিল" : "Auto-fill"}
              </button>
              <button class="btn btn-xs btn-ghost" onclick="App.clearDenominations()" title="${isBn ? 'নোটের সংখ্যা খালি করুন' : 'Clear all notes'}">
                🧹 ${isBn ? "ক্লিয়ার" : "Clear"}
              </button>
            </div>
          </div>

          <!-- Bangladeshi Currency Denomination Matrix -->
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:12px; padding:12px; margin-bottom:14px;">
            <div style="font-size:11.5px; font-weight:700; color:var(--text-muted); margin-bottom:8px; display:flex; justify-content:space-between;">
              <span>${isBn ? "নোটের মান × সংখ্যা" : "Denomination × Qty"}</span>
              <span>${isBn ? "মোট টাকা" : "Subtotal"}</span>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px 12px;">
              
              <!-- 1000 Note -->
              <div style="display:flex; align-items:center; gap:6px;">
                <span style="min-width:55px; font-weight:700; font-size:12px; color:var(--text-main);">${isBn ? "৳১০০০ ×" : "৳1000 ×"}</span>
                <input type="number" min="0" data-val="1000" id="denom_1000" class="form-control denom-input" placeholder="${isBn ? '০' : '0'}" style="height:32px; font-size:13px; font-weight:700; text-align:center; padding:2px 4px;" oninput="App.calculateDenominations()" />
              </div>

              <!-- 500 Note -->
              <div style="display:flex; align-items:center; gap:6px;">
                <span style="min-width:55px; font-weight:700; font-size:12px; color:var(--text-main);">${isBn ? "৳৫০০ ×" : "৳500 ×"}</span>
                <input type="number" min="0" data-val="500" id="denom_500" class="form-control denom-input" placeholder="${isBn ? '০' : '0'}" style="height:32px; font-size:13px; font-weight:700; text-align:center; padding:2px 4px;" oninput="App.calculateDenominations()" />
              </div>

              <!-- 200 Note -->
              <div style="display:flex; align-items:center; gap:6px;">
                <span style="min-width:55px; font-weight:700; font-size:12px; color:var(--text-main);">${isBn ? "৳২০০ ×" : "৳200 ×"}</span>
                <input type="number" min="0" data-val="200" id="denom_200" class="form-control denom-input" placeholder="${isBn ? '০' : '0'}" style="height:32px; font-size:13px; font-weight:700; text-align:center; padding:2px 4px;" oninput="App.calculateDenominations()" />
              </div>

              <!-- 100 Note -->
              <div style="display:flex; align-items:center; gap:6px;">
                <span style="min-width:55px; font-weight:700; font-size:12px; color:var(--text-main);">${isBn ? "৳১০০ ×" : "৳100 ×"}</span>
                <input type="number" min="0" data-val="100" id="denom_100" class="form-control denom-input" placeholder="${isBn ? '০' : '0'}" style="height:32px; font-size:13px; font-weight:700; text-align:center; padding:2px 4px;" oninput="App.calculateDenominations()" />
              </div>

              <!-- 50 Note -->
              <div style="display:flex; align-items:center; gap:6px;">
                <span style="min-width:55px; font-weight:700; font-size:12px; color:var(--text-main);">${isBn ? "৳৫০ ×" : "৳50 ×"}</span>
                <input type="number" min="0" data-val="50" id="denom_50" class="form-control denom-input" placeholder="${isBn ? '০' : '0'}" style="height:32px; font-size:13px; font-weight:700; text-align:center; padding:2px 4px;" oninput="App.calculateDenominations()" />
              </div>

              <!-- 20 Note -->
              <div style="display:flex; align-items:center; gap:6px;">
                <span style="min-width:55px; font-weight:700; font-size:12px; color:var(--text-main);">${isBn ? "৳২০ ×" : "৳20 ×"}</span>
                <input type="number" min="0" data-val="20" id="denom_20" class="form-control denom-input" placeholder="${isBn ? '০' : '0'}" style="height:32px; font-size:13px; font-weight:700; text-align:center; padding:2px 4px;" oninput="App.calculateDenominations()" />
              </div>

              <!-- 10 Note -->
              <div style="display:flex; align-items:center; gap:6px;">
                <span style="min-width:55px; font-weight:700; font-size:12px; color:var(--text-main);">${isBn ? "৳১০ ×" : "৳10 ×"}</span>
                <input type="number" min="0" data-val="10" id="denom_10" class="form-control denom-input" placeholder="${isBn ? '০' : '0'}" style="height:32px; font-size:13px; font-weight:700; text-align:center; padding:2px 4px;" oninput="App.calculateDenominations()" />
              </div>

              <!-- 5 Note/Coin -->
              <div style="display:flex; align-items:center; gap:6px;">
                <span style="min-width:55px; font-weight:700; font-size:12px; color:var(--text-main);">${isBn ? "৳৫ ×" : "৳5 ×"}</span>
                <input type="number" min="0" data-val="5" id="denom_5" class="form-control denom-input" placeholder="${isBn ? '০' : '0'}" style="height:32px; font-size:13px; font-weight:700; text-align:center; padding:2px 4px;" oninput="App.calculateDenominations()" />
              </div>

              <!-- 2 Note/Coin -->
              <div style="display:flex; align-items:center; gap:6px;">
                <span style="min-width:55px; font-weight:700; font-size:12px; color:var(--text-main);">${isBn ? "৳২ ×" : "৳2 ×"}</span>
                <input type="number" min="0" data-val="2" id="denom_2" class="form-control denom-input" placeholder="${isBn ? '০' : '0'}" style="height:32px; font-size:13px; font-weight:700; text-align:center; padding:2px 4px;" oninput="App.calculateDenominations()" />
              </div>

              <!-- 1 / Loose Coins -->
              <div style="display:flex; align-items:center; gap:6px;">
                <span style="min-width:55px; font-weight:700; font-size:12px; color:var(--text-main);">${isBn ? 'খুচরা/১৳' : 'Coins ৳1'}</span>
                <input type="number" min="0" data-val="1" id="denom_1" class="form-control denom-input" placeholder="${isBn ? '০' : '0'}" style="height:32px; font-size:13px; font-weight:700; text-align:center; padding:2px 4px;" oninput="App.calculateDenominations()" />
              </div>

            </div>
          </div>

          <!-- Total Counted Cash in Drawer -->
          <div style="margin-bottom:12px;">
            <label style="font-size:12px; font-weight:700; color:var(--text-main); display:flex; justify-content:space-between; margin-bottom:4px;">
              <span>💵 ${isBn ? "গণনাকৃত মোট বাস্তব ক্যাশ (Actual Physical Cash):" : "Actual Cash Counted in Drawer:"}</span>
              <span style="font-size:11px; color:var(--text-muted);">${isBn ? "নোট যোগফল বা সরাসরি ইনপুট" : "Direct input or notes total"}</span>
            </label>
            <input 
              type="number" 
              min="0" 
              step="any" 
              id="cashClosingActualInput" 
              class="form-control" 
              style="height:44px; font-size:18px; font-weight:700; border-radius:10px;" 
              value="${actualCash}" 
              oninput="App.setClosingActualCash(this.value)" 
            />
          </div>

          <!-- Live Difference Box -->
          <div id="cashClosingDiffAlert" data-expected="${expectedDrawerCash}" style="margin-bottom:14px;">
            ${Math.abs(diff) < 0.01 ? `
              <div style="background:var(--success-lt); border:1.5px solid var(--success); padding:12px 14px; border-radius:10px; display:flex; align-items:center; gap:10px;">
                <span style="font-size:24px;">✓</span>
                <div>
                  <strong style="color:var(--success); font-size:13.5px;">${isBn ? "ক্যাশ সম্পূর্ণ মিলে গেছে (Balanced)!" : "Cash is 100% Balanced"}</strong>
                  <div style="font-size:11.5px; color:var(--text-muted);">${isBn ? "হিসাবের সাথে ক্যাশবক্সের টাকায় কোনো গরমিল নেই।" : "Zero variance between system records and physical drawer."}</div>
                </div>
              </div>
            ` : diff > 0 ? `
              <div style="background:var(--info-lt); border:1.5px solid var(--info); padding:12px 14px; border-radius:10px; display:flex; align-items:center; gap:10px;">
                <span style="font-size:24px;">📈</span>
                <div>
                  <strong style="color:var(--info); font-size:13.5px;">${isBn ? "ক্যাশ বেশি পাওয়া গেছে (Surplus): +" : "Cash Surplus Found: +"}${formatMoney(diff)}</strong>
                  <div style="font-size:11.5px; color:var(--text-muted);">${isBn ? "হিসাবের চেয়ে ক্যাশবক্সে বেশি টাকা রয়েছে।" : "Drawer has more money than recorded transactions."}</div>
                </div>
              </div>
            ` : `
              <div style="background:var(--danger-lt); border:1.5px solid var(--danger); padding:12px 14px; border-radius:10px; display:flex; align-items:center; gap:10px;">
                <span style="font-size:24px;">⚠️</span>
                <div>
                  <strong style="color:var(--danger); font-size:13.5px;">${isBn ? "ক্যাশ ঘাটতি / শর্ট (Shortage): -" : "Cash Shortage / Deficit: -"}${formatMoney(Math.abs(diff))}</strong>
                  <div style="font-size:11.5px; color:var(--text-muted);">${isBn ? "হিসাবের চেয়ে ক্যাশবক্সে টাকা কম রয়েছে।" : "Drawer has less cash than recorded transactions."}</div>
                </div>
              </div>
            `}
          </div>

          <!-- Auto-post variance to Income/Expense toggle -->
          <div id="cashClosingAutoAdjustBox" style="margin-bottom:14px; display:${Math.abs(diff) >= 0.01 ? 'block' : 'none'};">
            <div style="background:var(--bg-surface-alt); border:1px dashed ${diff > 0 ? 'var(--info)' : 'var(--danger)'}; border-radius:10px; padding:10px 12px;">
              <label style="cursor:pointer; display:flex; align-items:flex-start; gap:8px; font-size:12.5px; font-weight:700; color:var(--text-main); user-select:none;">
                <input type="checkbox" id="autoAdjustCashVariance" checked style="width:16px; height:16px; margin-top:2px; cursor:pointer;" />
                <div>
                  <span id="autoAdjustLabelText">${diff > 0 
                    ? (isBn ? 'স্বয়ংক্রিয় খতিয়ান পোস্টিং: ক্যাশ উদ্বৃত্ত (+৳' + formatMoney(diff) + ') আয়ে (Other Income) যুক্ত করুন' : 'Auto-post variance: Add cash surplus (+৳' + formatMoney(diff) + ') to Other Income')
                    : (isBn ? 'স্বয়ংক্রিয় খতিয়ান পোস্টিং: ক্যাশ ঘাটতি (-৳' + formatMoney(Math.abs(diff)) + ') দোকান খরচে (Shop Expense) যুক্ত করুন' : 'Auto-post variance: Add cash shortage (-৳' + formatMoney(Math.abs(diff)) + ') to Shop Expense')}</span>
                  <div style="font-size:11px; font-weight:500; color:var(--text-muted); margin-top:2px;">
                    ${isBn ? 'টিক দেওয়া থাকলে ক্লোজিং সেভ করার সাথে সাথে অ্যাকাউন্টিং বইতে স্বয়ংক্রিয় অ্যাডজাস্টমেন্ট রেকর্ড তৈরি হবে।' : 'When checked, an automated balancing entry is logged to reconcile the general ledger.'}
                  </div>
                </div>
              </label>
            </div>
          </div>

          <!-- Next Day Opening Float Auto-carry -->
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:12px; padding:10px 12px; margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <div>
                <label style="font-size:12px; font-weight:700; color:var(--text-main); display:block; margin-bottom:2px;">
                  ☀️ ${isBn ? "পরবর্তী দিনের প্রারম্ভিক ভাংতি ক্যাশ (Next Day Opening Float):" : "Next Day Opening Float:"}
                </label>
                <div style="font-size:11px; color:var(--text-muted);">${isBn ? "কালকের জন্য ড্রয়ারে রেখে যাওয়া ক্যাশ" : "Cash left in drawer for tomorrow's opening"}</div>
              </div>
              <input 
                type="number" 
                min="0" 
                step="any" 
                class="form-control" 
                style="width:120px; height:34px; font-size:13px; font-weight:700; text-align:right; border-radius:8px;" 
                value="${nextDayOpeningFloat}" 
                onchange="App.setClosingNextDayFloat(this.value)" 
              />
            </div>
          </div>

          <!-- Notes & Reason -->
          <div style="margin-bottom:16px;">
            <label style="font-size:12px; font-weight:700; color:var(--text-muted); display:block; margin-bottom:4px;">
              📝 ${isBn ? "মন্তব্য বা ক্যাশ ভ্যারিয়েন্সের কারণ (Closing Notes):" : "Notes / Variance Reason:"}
            </label>
            <input 
              type="text" 
              id="cashClosingNotes" 
              class="form-control" 
              placeholder="${isBn ? 'কোনো মন্তব্য বা গরমিলের কারণ থাকলে লিখুন...' : 'Enter any notes or remarks...'}" 
              style="height:38px; font-size:13px; border-radius:8px;" 
            />
          </div>

          <!-- Save & Finalize Button -->
          <button 
            type="button" 
            class="btn btn-primary btn-block" 
            style="height:46px; font-size:14.5px; font-weight:700; border-radius:12px; box-shadow:0 4px 14px rgba(15, 118, 110, 0.3);"
            onclick="App.saveCashClosingRecord(${openingCash}, ${expectedDrawerCash}, ${actualCash}, ${diff}, ${cashDrop}, ${nextDayOpeningFloat}, {
              cashSalesAmount: ${cashSalesAmount},
              cashCustCollections: ${cashCustCollections},
              cashIncomeAmount: ${cashIncomeAmount},
              cashPurchasesAmount: ${cashPurchasesAmount},
              cashExpensesAmount: ${cashExpensesAmount},
              cashSuppPaymentsAmount: ${cashSuppPaymentsAmount},
              todaySalesReturnsCash: ${todaySalesReturnsCash},
              todayPurchaseReturnsCash: ${todayPurchaseReturnsCash},
              totalDigitalCollected: ${totalDigitalCollected}
            })"
          >
            💾 ${isBn ? "আজকের ক্যাশ ক্লোজিং সম্পন্ন ও সংরক্ষণ করুন" : "Finalize & Save Cash Closing"}
          </button>

        </div>

      </div>

      <!-- BOTTOM TABBED ANALYTICAL INSIGHTS -->
      <div class="card" style="padding:18px; border-radius:8px; margin-bottom:20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; padding-bottom:10px; border-bottom:1px solid var(--border-color); flex-wrap:wrap; gap:10px;">
          <h3 style="margin:0; font-size:15px; font-weight:700; display:flex; align-items:center; gap:6px;">
            <span>📊</span>
            <span>${isBn ? "আজকের সার্বিক বিশ্লেষণ ও বকেয়া/স্টক অ্যালার্ট" : "Daily Insights & Audit Log"}</span>
          </h3>
          <div style="display:flex; gap:8px;">
            <span style="font-size:11.5px; font-weight:700; background:rgba(239,68,68,0.1); color:var(--danger); padding:4px 8px; border-radius:8px;">
              ⚠️ ${lowStockItems.length} ${isBn ? "টি পণ্যের স্টক কম" : "Low Stock Items"}
            </span>
            <span style="font-size:11.5px; font-weight:700; background:rgba(15, 118, 110, 0.1); color:var(--primary); padding:4px 8px; border-radius:8px;">
              📝 ${isBn ? "নতুন বাকি" : "Due Given"}: ${formatMoney(newDueGivenAmount)}
            </span>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:14px;">
          
          <!-- Due Flow Balance -->
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:12px; padding:12px;">
            <div style="font-size:12.5px; font-weight:700; color:var(--text-main); margin-bottom:8px;">
              📈 ${isBn ? "বাকি প্রবাহ মিটার (Due Flow Meter)" : "Today's Due Flow"}
            </div>
            <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
              <span>${isBn ? "আজ নতুন বাকি দেওয়া হয়েছে" : "New Due Given Today"}:</span>
              <strong style="color:var(--danger);">${formatMoney(newDueGivenAmount)}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
              <span>${isBn ? "আজ পুরানো বাকি আদায় হয়েছে" : "Old Due Collected Today"}:</span>
              <strong style="color:var(--success);">${formatMoney(cashCustCollections + digitalCustCollections)}</strong>
            </div>
            <div style="border-top:1px dashed var(--border-color); padding-top:4px; margin-top:4px; display:flex; justify-content:space-between; font-size:12px; font-weight:700;">
              <span>${isBn ? "নেট বাকি পরিবর্তন" : "Net Due Change"}:</span>
              <span style="color:${(newDueGivenAmount - (cashCustCollections + digitalCustCollections)) > 0 ? 'var(--danger)' : 'var(--success)'};">
                ${formatMoney(newDueGivenAmount - (cashCustCollections + digitalCustCollections))}
              </span>
            </div>
          </div>

          <!-- Digital Multi-Channel Summary -->
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:12px; padding:12px;">
            <div style="font-size:12.5px; font-weight:700; color:var(--text-main); margin-bottom:8px;">
              📱 ${isBn ? "ডিজিটাল ওয়ালেট ব্রেকডাউন" : "Digital Channels Breakdown"}
            </div>
            <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
              <span>📱 এমএফএস (MFS):</span>
              <strong>${formatMoney(mfsSalesAmount)}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; font-size:12px;">
              <span>💳 কার্ড ও ব্যাংক (Card/Bank):</span>
              <strong>${formatMoney(cardSalesAmount + bankSalesAmount)}</strong>
            </div>
          </div>

          <!-- Low Stock Warning Preview -->
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:12px; padding:12px;">
            <div style="font-size:12.5px; font-weight:700; color:var(--text-main); margin-bottom:8px;">
              📦 ${isBn ? "আজকের স্টক শর্টেজ প্রিভিউ" : "Low Stock Items"}
            </div>
            ${lowStockItems.length === 0 ? `
              <div style="font-size:12px; color:var(--success);">✓ ${isBn ? "সকল পণ্যের পর্যাপ্ত স্টক রয়েছে।" : "All products have adequate stock."}</div>
            ` : `
              <div style="font-size:11.5px; color:var(--text-muted); max-height:75px; overflow-y:auto; display:flex; flex-direction:column; gap:3px;">
                ${lowStockItems.slice(0, 4).map(p => {
                  const pStock = parseFloat(p.currentStock !== undefined ? p.currentStock : p.stock) || 0;
                  return `
                  <div style="display:flex; justify-content:space-between;">
                    <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:160px;">${escapeHtml(p.name)}</span>
                    <strong style="color:var(--danger);">${pStock} ${escapeHtml(p.unit || 'টি')}</strong>
                  </div>
                `;}).join("")}
              </div>
            `}
          </div>

        </div>
      </div>

      <!-- BANK & MFS ACCOUNTS RECONCILIATION SECTION -->
      <div class="card" style="padding:18px; border-radius:8px; margin-bottom:20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; padding-bottom:10px; border-bottom:1px solid var(--border-color); flex-wrap:wrap; gap:10px;">
          <div>
            <h3 style="margin:0; font-size:15px; font-weight:700; display:flex; align-items:center; gap:6px;">
              <span>🏦</span>
              <span>${isBn ? "ডিজিটাল ওয়ালেট ও ব্যাংক অ্যাকাউন্ট রিকনসিলিয়েশন" : "Bank & MFS Accounts Reconciliation"}</span>
            </h3>
            <p style="margin:2px 0 0; font-size:11.5px; color:var(--text-muted);">
              ${isBn ? "আজকের দিনভিত্তিক ব্যাংক ও মোবাইল ব্যাংকিং (MFS / Bank) আদান-প্রদান ও মোট স্থিতি" : "Today's settlement and closing balances across all bank & MFS accounts"}
            </p>
          </div>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-xs btn-outline" onclick="App.openAddBankAccountModal()" style="display:flex; align-items:center; gap:4px; font-weight:700;">
              <span>➕</span>
              <span>${isBn ? "নতুন অ্যাকাউন্ট" : "Add Account"}</span>
            </button>
            ${isMod("bank_ledger") ? `
            <button class="btn btn-xs btn-primary" onclick="App.navigate('bank_ledger')" style="display:flex; align-items:center; gap:4px; font-weight:700;">
              <span>🏦</span>
              <span>${isBn ? "ব্যাংক লেজার" : "Bank Ledger"}</span>
            </button>
            ` : ""}
          </div>
        </div>

        ${bankReconList.length === 0 ? `
          <div style="text-align:center; padding:24px 16px; background:var(--bg-surface-alt); border:1px dashed var(--border-color); border-radius:12px;">
            <div style="font-size:24px; margin-bottom:6px;">📱</div>
            <div style="font-weight:700; font-size:13px; color:var(--text-main); margin-bottom:4px;">
              ${isBn ? "কোনো ব্যাংক বা MFS অ্যাকাউন্ট যুক্ত করা নেই" : "No Bank or MFS Accounts Configured"}
            </div>
            <div style="font-size:11.5px; color:var(--text-muted); max-width:400px; margin:0 auto 12px;">
              ${isBn ? "মোবাইল ব্যাংকিং (বিকাশ/নগদ/রকেট) বা ব্যাংক অ্যাকাউন্ট যোগ করুন যাতে ডিজিটাল বিক্রয় ও লেনদেন স্বয়ংক্রিয়ভাবে মিলকরণ করা যায়।" : "Add MFS (bKash/Nagad/Rocket) or Bank accounts to automatically reconcile digital collections."}
            </div>
            <button class="btn btn-sm btn-primary" onclick="App.openAddBankAccountModal()" style="font-weight:700;">
              ➕ ${isBn ? "অ্যাকাউন্ট যোগ করুন" : "Add Bank Account"}
            </button>
          </div>
        ` : `
          <!-- Multi-account Digital Metric Strip -->
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px; margin-bottom:14px;">
            <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:10px 12px;">
              <div style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">${isBn ? "আজকের মোট ডিজিটাল জমা" : "Total Digital Inflows"}</div>
              <div style="font-size:17px; font-weight:700; color:var(--success); font-family:monospace; margin-top:2px;">+${formatMoney(totalDigitalBankInflow)}</div>
              <div style="font-size:10.5px; color:var(--text-muted); margin-top:1px;">${isBn ? "বিক্রয় ও বকেয়া আদায়" : "Sales & Collections"}</div>
            </div>

            <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:10px 12px;">
              <div style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">${isBn ? "আজকের মোট ডিজিটাল ব্যয়/উত্তোলন" : "Total Digital Outflows"}</div>
              <div style="font-size:17px; font-weight:700; color:var(--danger); font-family:monospace; margin-top:2px;">-${formatMoney(totalDigitalBankOutflow)}</div>
              <div style="font-size:10.5px; color:var(--text-muted); margin-top:1px;">${isBn ? "খরচ ও সাপ্লায়ার পেমেন্ট" : "Expenses & Withdrawals"}</div>
            </div>

            <div style="background:var(--primary-lt); border:1.5px solid var(--primary); border-radius:10px; padding:10px 12px;">
              <div style="font-size:11px; font-weight:700; color:var(--primary); text-transform:uppercase;">${isBn ? "সার্বিক ডিজিটাল স্থিতি (Liquidity)" : "Total Digital Balance"}</div>
              <div style="font-size:18px; font-weight:700; color:var(--primary); font-family:monospace; margin-top:2px;">${formatMoney(totalDigitalBankLiquidity)}</div>
              <div style="font-size:10.5px; color:var(--text-muted); margin-top:1px;">${bankReconList.length} ${isBn ? "টি সক্রিয় অ্যাকাউন্ট" : "active accounts"}</div>
            </div>
          </div>

          <!-- Desktop Table View -->
          <div class="table-container responsive-desktop-table" style="overflow-x:auto; -webkit-overflow-scrolling:touch; width:100%;">
            <table class="table" style="min-width:680px; width:100%; font-size:12.5px;">
              <thead>
                <tr style="background:var(--bg-surface-alt);">
                  <th>${isBn ? "অ্যাকাউন্ট ও নম্বর" : "Account & Number"}</th>
                  <th>${isBn ? "ধরন" : "Type"}</th>
                  <th style="text-align:right;">${isBn ? "আজকের জমা (+)" : "Today Inflow (+)"}</th>
                  <th style="text-align:right;">${isBn ? "আজকের ব্যয় (-)" : "Today Outflow (-)"}</th>
                  <th style="text-align:right;">${isBn ? "নেট পরিবর্তন" : "Net Today"}</th>
                  <th style="text-align:right;">${isBn ? "বর্তমান ব্যালেন্স" : "Current Balance"}</th>
                  <th style="text-align:right;">${isBn ? "অ্যাকশন" : "Action"}</th>
                </tr>
              </thead>
              <tbody>
                ${bankReconList.map(r => {
                  const acc = r.account;
                  const typeIcon = acc.type === 'MFS' ? '📱' : acc.type === 'Card' ? '💳' : '🏦';
                  const typeBadgeClass = acc.type === 'MFS' ? 'bg-success-lt c-success' : acc.type === 'Card' ? 'bg-warning-lt c-warning' : 'bg-primary-lt c-primary';
                  return `
                    <tr>
                      <td>
                        <strong style="color:var(--text-main); display:block;">${escapeHtml(acc.bankName)}</strong>
                        <span style="font-size:11px; color:var(--text-muted); font-family:monospace;">${escapeHtml(acc.accountNumber || '')}${acc.branch ? ' · ' + escapeHtml(acc.branch) : ''}</span>
                      </td>
                      <td>
                        <span class="stat-badge ${typeBadgeClass}" style="font-size:10.5px; font-weight:700;">
                          ${typeIcon} ${acc.type || 'Bank'}
                        </span>
                      </td>
                      <td style="text-align:right; font-weight:700; color:var(--success); font-family:monospace;">
                        +${formatMoney(r.totalInflow)}
                      </td>
                      <td style="text-align:right; font-weight:700; color:${r.totalOutflow > 0 ? 'var(--danger)' : 'var(--text-muted)'}; font-family:monospace;">
                        ${r.totalOutflow > 0 ? '-' : ''}${formatMoney(r.totalOutflow)}
                      </td>
                      <td style="text-align:right; font-weight:700; color:${r.netChange > 0 ? 'var(--success)' : r.netChange < 0 ? 'var(--danger)' : 'var(--text-muted)'}; font-family:monospace;">
                        ${r.netChange > 0 ? '+' : ''}${formatMoney(r.netChange)}
                      </td>
                      <td style="text-align:right; font-weight:700; color:var(--primary); font-size:13.5px; font-family:monospace;">
                        ${formatMoney(r.currentBalance)}
                      </td>
                      <td style="text-align:right; white-space:nowrap;">
                        <button class="btn btn-xs btn-outline" onclick="App.openBankStatementPrintPreview('${acc.id}')" title="${isBn ? 'স্টেটমেন্ট দেখুন' : 'View Statement'}">
                          📄 ${isBn ? "স্টেটমেন্ট" : "Statement"}
                        </button>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>

          <!-- Mobile Responsive Cards -->
          <div class="responsive-mobile-list" style="gap:8px;">
            ${bankReconList.map(r => {
              const acc = r.account;
              const typeIcon = acc.type === 'MFS' ? '📱' : acc.type === 'Card' ? '💳' : '🏦';
              return `
                <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:10px 12px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; border-bottom:1px dashed var(--border-color); padding-bottom:5px;">
                    <div>
                      <strong style="font-size:13px; color:var(--text-main);">${typeIcon} ${escapeHtml(acc.bankName)}</strong>
                      <div style="font-size:11px; color:var(--text-muted); font-family:monospace;">${escapeHtml(acc.accountNumber || '')}</div>
                    </div>
                    <div style="text-align:right;">
                      <span style="font-size:10px; color:var(--text-muted); display:block;">${isBn ? 'বর্তমান ব্যালেন্স' : 'Current Balance'}</span>
                      <strong style="color:var(--primary); font-size:14px; font-family:monospace;">${formatMoney(r.currentBalance)}</strong>
                    </div>
                  </div>
                  <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px; font-size:11.5px; margin-bottom:6px;">
                    <div>${isBn ? 'আজকের জমা:' : 'Inflow:'} <strong style="color:var(--success);">+${formatMoney(r.totalInflow)}</strong></div>
                    <div>${isBn ? 'আজকের ব্যয়:' : 'Outflow:'} <strong style="color:${r.totalOutflow > 0 ? 'var(--danger)' : 'var(--text-muted)'};">${r.totalOutflow > 0 ? '-' : ''}${formatMoney(r.totalOutflow)}</strong></div>
                  </div>
                  <div style="display:flex; justify-content:flex-end; gap:6px;">
                    <button class="btn btn-xs btn-outline" onclick="App.openBankStatementPrintPreview('${acc.id}')" style="font-weight:700;">
                      📄 ${isBn ? "স্টেটমেন্ট" : "Statement"}
                    </button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        `}
      </div>

      <!-- PAST CASH CLOSINGS AUDIT TRAIL -->
      <div class="card" style="padding:18px; border-radius:8px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; padding-bottom:8px; border-bottom:1px solid var(--border-color);">
          <h3 style="margin:0; font-size:15px; font-weight:700; display:flex; align-items:center; gap:6px;">
            <span>📜</span>
            <span>${isBn ? "বিগত দিনের ক্যাশ ক্লোজিং হিস্ট্রি ও অডিট ট্রেইল" : "Past Cash Closings History"}</span>
          </h3>
          <span style="font-size:12px; color:var(--text-muted);">${previousClosings.length} ${isBn ? "টি রেকর্ড" : "Records"}</span>
        </div>

        ${previousClosings.length === 0 ? `
          <div style="text-align:center; padding:24px; color:var(--text-muted); font-size:13px;">
            ${isBn ? "পূর্বে সংরক্ষিত কোনো ক্যাশ ক্লোজিং রেকর্ড নেই।" : "No previous cash closing records found."}
          </div>
        ` : `
          <!-- Desktop Table View with smooth horizontal scrolling -->
          <div class="table-container responsive-desktop-table" style="overflow-x:auto; -webkit-overflow-scrolling:touch; width:100%; margin-bottom:12px;">
            <table class="table" style="min-width:720px; width:100%;">
              <thead>
                <tr>
                  <th style="white-space:nowrap;">${isBn ? "তারিখ" : "Date"}</th>
                  <th style="white-space:nowrap;">${isBn ? "প্রারম্ভিক" : "Opening"}</th>
                  <th style="white-space:nowrap;">${isBn ? "প্রত্যাশিত ক্যাশ" : "Expected"}</th>
                  <th style="white-space:nowrap;">${isBn ? "বাস্তব ড্রয়ার ক্যাশ" : "Actual Cash"}</th>
                  <th style="white-space:nowrap;">${isBn ? "পার্থক্য (ভ্যারিয়েন্স)" : "Difference"}</th>
                  <th>${isBn ? "মন্তব্য" : "Notes"}</th>
                  <th style="text-align:right; white-space:nowrap;">${isBn ? "অ্যাকশন" : "Action"}</th>
                </tr>
              </thead>
              <tbody>
                ${paginatedClosings.map(c => {
                  const variance = parseFloat(c.difference ?? 0) || 0;
                  return `
                    <tr>
                      <td style="font-weight:700; white-space:nowrap;">${c.date || (c.createdAt ? c.createdAt.split('T')[0] : '-')}</td>
                      <td style="white-space:nowrap;">${formatMoney(c.openingCash || 0)}</td>
                      <td style="white-space:nowrap;">${formatMoney(c.expectedCash || 0)}</td>
                      <td style="font-weight:700; white-space:nowrap;">${formatMoney(c.closingCash ?? c.actualCash ?? 0)}</td>
                      <td style="font-weight:700; white-space:nowrap; color:${Math.abs(variance) < 0.01 ? 'var(--success)' : variance > 0 ? 'var(--info)' : 'var(--danger)'};">
                        ${Math.abs(variance) < 0.01 ? '✓ 0.00' : (variance > 0 ? '+' + formatMoney(variance) : '-' + formatMoney(Math.abs(variance)))}
                      </td>
                      <td style="font-size:12px; color:var(--text-muted);">${escapeHtml(c.notes || "-")}</td>
                      <td style="text-align:right; white-space:nowrap;">
                        <button class="btn btn-xs btn-outline" onclick="App.viewClosingDenominations('${c.id}')" title="${isBn ? 'নোট গণনা দেখুন' : 'View Denominations'}">
                          💵 ${isBn ? "নোট" : "Notes"}
                        </button>
                        <button class="btn btn-xs btn-outline" onclick="App.openCashClosingPrintPreview('${c.id}')" title="${isBn ? 'স্লিপ প্রিন্ট' : 'Print Slip'}">
                          🖨️ ${isBn ? "প্রিন্ট" : "Print"}
                        </button>
                        <button class="btn btn-xs btn-ghost" style="color:#25D366;" onclick="App.shareSingleClosingWhatsApp('${c.id}')" title="${isBn ? 'হোয়াটসঅ্যাপে পাঠান' : 'Share on WhatsApp'}">
                          📱
                        </button>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>

          <!-- Mobile Responsive Card View for Smartphone Screens -->
          <div class="responsive-mobile-list" style="gap:10px; margin-bottom:12px;">
            ${paginatedClosings.map(c => {
              const variance = parseFloat(c.difference ?? 0) || 0;
              const dateStr = c.date || (c.createdAt ? c.createdAt.split('T')[0] : '-');
              const varColor = Math.abs(variance) < 0.01 ? 'var(--success)' : variance > 0 ? 'var(--info)' : 'var(--danger)';
              const varSign = Math.abs(variance) < 0.01 ? '✓ 0.00' : (variance > 0 ? '+' + formatMoney(variance) : '-' + formatMoney(Math.abs(variance)));
              return `
                <div class="card" style="padding:12px 14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface-alt);">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; border-bottom:1px dashed var(--border-color); padding-bottom:6px;">
                    <div style="font-weight:700; font-size:13px; color:var(--text-main); display:flex; align-items:center; gap:6px;">
                      <span>📅</span>
                      <span>${dateStr}</span>
                    </div>
                    <div style="font-weight:700; font-size:12px; color:${varColor}; background:var(--bg-surface); padding:2px 8px; border-radius:8px; border:1px solid var(--border-color);">
                      ${isBn ? "পার্থক্য: " : "Diff: "}${varSign}
                    </div>
                  </div>
                  
                  <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px 12px; font-size:12px; margin-bottom:8px;">
                    <div>
                      <span style="color:var(--text-muted); font-size:11px;">${isBn ? "প্রারম্ভিক:" : "Opening:"}</span>
                      <strong style="display:block; color:var(--text-main);">${formatMoney(c.openingCash || 0)}</strong>
                    </div>
                    <div>
                      <span style="color:var(--text-muted); font-size:11px;">${isBn ? "প্রত্যাশিত ক্যাশ:" : "Expected:"}</span>
                      <strong style="display:block; color:var(--text-main);">${formatMoney(c.expectedCash || 0)}</strong>
                    </div>
                    <div>
                      <span style="color:var(--text-muted); font-size:11px;">${isBn ? "বাস্তব ড্রয়ার ক্যাশ:" : "Actual Cash:"}</span>
                      <strong style="display:block; color:var(--primary); font-size:13px;">${formatMoney(c.closingCash ?? c.actualCash ?? 0)}</strong>
                    </div>
                    <div>
                      <span style="color:var(--text-muted); font-size:11px;">${isBn ? "মন্তব্য:" : "Notes:"}</span>
                      <span style="display:block; color:var(--text-muted); font-size:11px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(c.notes || "-")}</span>
                    </div>
                  </div>

                  <div style="display:flex; justify-content:flex-end; gap:8px; border-top:1px dashed var(--border-color); padding-top:8px;">
                    <button class="btn btn-xs btn-outline" onclick="App.viewClosingDenominations('${c.id}')" style="display:flex; align-items:center; gap:4px; font-weight:700;">
                      <span>💵</span>
                      <span>${isBn ? "নোট" : "Notes"}</span>
                    </button>
                    <button class="btn btn-xs btn-outline" onclick="App.openCashClosingPrintPreview('${c.id}')" style="display:flex; align-items:center; gap:4px; font-weight:700;">
                      <span>🖨️</span>
                      <span>${isBn ? "স্লিপ প্রিন্ট" : "Print Slip"}</span>
                    </button>
                    <button class="btn btn-xs btn-ghost" style="color:#25D366; display:flex; align-items:center; gap:4px; font-weight:700;" onclick="App.shareSingleClosingWhatsApp('${c.id}')">
                      <span>📱</span>
                      <span>${isBn ? "হোয়াটসঅ্যাপ" : "WhatsApp"}</span>
                    </button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>

          <div class="pagination-footer-container">${closingsPaginationHtml}</div>
        `}
      </div>
    `;
  }

  
  // VIEW: BANK LEDGER & TRANSACTION STATEMENTS (ব্যাংক লেজার ও লেনদেন খতিয়ান)
  // VIEW 10: BANK & MFS LEDGER (ব্যাংক ও মোবাইল ব্যাংকিং খাতা)
  async function renderBankLedger(container) {
    const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
    const isBn = (lang === "bn");
    
    // Fetch all accounts and transactions
    let [accounts, transactions] = await Promise.all([
      dbGetAll("bankAccounts"),
      dbGetAll("bankTransactions")
    ]);

    // Ensure accounts and transactions arrays exist cleanly without auto-injecting demo accounts
    accounts = accounts || [];
    transactions = transactions || [];

    // Sort transactions by date/createdAt descending
    transactions.sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));

    // Active filters
    const selAccount = window.App._bankFilterAccount || "all";
    const selType = window.App._bankFilterType || "all";
    const searchQ = (window.App._bankFilterSearch || "").toLowerCase().trim();
    const dateRange = window.App._bankFilterDateRange || "all";
    const customStart = window.App._bankFilterCustomStart || "";
    const customEnd = window.App._bankFilterCustomEnd || "";

    const todayStr = formatDateToYMD(new Date());

    // Filtered transactions
    let filteredTxs = transactions.filter(t => {
      if (selAccount !== "all" && t.accountId !== selAccount) return false;
      if (selType !== "all") {
        const isTrf = Boolean(t.isTransfer || String(t.id || "").startsWith("BT-TRF-"));
        if (selType === "Transfer") {
          if (!isTrf) return false;
        } else if (selType === "Withdraw") {
          if (t.type !== "Withdraw" && t.type !== "Withdrawal") return false;
        } else if (t.type !== selType) {
          return false;
        }
      }
      
      const tDate = (t.date || (t.createdAt ? t.createdAt.split('T')[0] : ''));
      if (dateRange === "today" && tDate !== todayStr) return false;
      if (dateRange === "this_month") {
        const m = todayStr.substring(0, 7);
        if (!tDate.startsWith(m)) return false;
      }
      if (dateRange === "custom") {
        if (customStart && tDate < customStart) return false;
        if (customEnd && tDate > customEnd) return false;
      }

      if (searchQ) {
        const matchStr = ( (t.chequeNo || '') + ' ' + (t.refNo || '') + ' ' + (t.description || '') + ' ' + (t.source || '') + ' ' + (t.destination || '') ).toLowerCase();
        if (!matchStr.includes(searchQ)) return false;
      }

      return true;
    });

    // Universal Pagination for Bank Ledger
    const totalFilteredCount = filteredTxs.length;
    const itemsPerPage = getItemsPerPage("bank_ledger");
    const currentPage = getActivePage("bank_ledger");
    const totalPages = Math.ceil(totalFilteredCount / itemsPerPage);
    const activePage = (currentPage > totalPages && totalPages > 0) ? totalPages : currentPage;
    if (activePage !== currentPage) {
      setActivePage("bank_ledger", activePage);
    }
    const paginatedBankTxs = filteredTxs.slice((activePage - 1) * itemsPerPage, activePage * itemsPerPage);

    // Compute Executive Totals
    const totalBankBalance = accounts.reduce((sum, a) => sum + (parseFloat(a.currentBalance || 0)), 0);
    const totalDeposits = transactions.filter(t => t.type === "Deposit").reduce((sum, t) => sum + (parseFloat(t.amount || 0)), 0);
    const totalWithdraws = transactions.filter(t => t.type === "Withdraw" || t.type === "Withdrawal").reduce((sum, t) => sum + (parseFloat(t.amount || 0)), 0);

    container.innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <!-- Card Header -->
        <div class="card-header" style="align-items:center; flex-wrap:wrap; gap:10px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.goBack('dashboard')" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; height:36px; padding:0 10px; border-radius:8px;">
              <span>⬅️</span> <span>${isBn ? "পেছনে" : "Back"}</span>
            </button>
            <div>
              <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px; font-size:18px;">
                <span>🏦</span>
                <span>${isBn ? "ব্যাংক ও মোবাইল ব্যাংকিং" : "Bank & MFS Accounts"}</span>
              </h2>
              <div style="font-size:11px; color:var(--text-muted); margin-top:1px;">
                ${isBn ? "ক্যাশ, ব্যাংক, বিকাশ ও নগদ লেনদেন খতিয়ান" : "Bank, MFS deposits, withdrawals & ledger"}
              </div>
            </div>
          </div>

          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <!-- Quick Deposit Button -->
            <button class="btn btn-sm btn-primary" onclick="App.openBankDepositModal()" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; background:var(--success); border:none; height:36px;">
              <span>📥</span>
              <span>${isBn ? "জমা (Deposit)" : "Deposit"}</span>
            </button>

            <!-- Quick Withdraw Button -->
            <button class="btn btn-sm btn-outline" onclick="App.openBankWithdrawModal()" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; color:var(--danger); border-color:rgba(239,68,68,0.4); height:36px;">
              <span>📤</span>
              <span>${isBn ? "উত্তোলন" : "Withdraw"}</span>
            </button>

            <!-- Quick Account-to-Account Transfer Button -->
            <button class="btn btn-sm btn-outline" onclick="App.openBankTransferModal()" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; color:var(--primary); border-color:rgba(15, 118, 110, 0.4); background:rgba(15, 118, 110, 0.06); height:36px;" title="${isBn ? 'ব্যাংক ও মোবাইল ব্যাংকিং আন্তঃট্রান্সফার (কোনো চার্জ ছাড়া)' : 'Direct Bank-to-MFS / Account-to-Account Transfer'}">
              <span>🔄</span>
              <span>${isBn ? "ট্রান্সফার (A/C ↔ A/C)" : "Transfer"}</span>
            </button>

            <!-- Add Bank Account -->
            <button class="btn btn-sm btn-outline" onclick="App.openAddBankAccountModal()" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; height:36px;">
              <span>➕</span>
              <span class="header-desktop-only">${isBn ? "নতুন অ্যাকাউন্ট" : "Add Account"}</span>
            </button>

            <!-- Print Full Statement -->
            <button class="btn btn-sm btn-outline" onclick="App.openBankStatementPrintPreview()" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; height:36px;" title="${isBn ? 'স্টেটমেন্ট প্রিন্ট' : 'Print Statement'}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/></svg>
            </button>
          </div>
        </div>

        <!-- 4 Executive Summary KPI Cards in 2x2 Grid -->
        <div class="product-kpi-grid" style="margin-bottom:14px;">
          
          <!-- Total Bank Balance -->
          <div class="product-kpi-card" style="border-left:4px solid var(--primary);">
            <div class="product-kpi-label" style="display:flex; justify-content:space-between; align-items:center;">
              <span>🏦 ${isBn ? "মোট ব্যাংক ব্যালেন্স" : "Net Balance"}</span>
              <span style="font-size:10px; background:rgba(15, 118, 110, 0.1); color:var(--primary); padding:1px 5px; border-radius:6px; font-weight:700;">${accounts.length} ${isBn ? "অ্যাকাউন্ট" : "A/C"}</span>
            </div>
            <div class="product-kpi-val" style="color:var(--primary);">${formatMoney(totalBankBalance)}</div>
            <div style="font-size:10px; color:var(--text-muted); margin-top:2px;">
              ${isBn ? "সকল ব্যাংক ও ওয়ালেটের সমষ্টি" : "Across all active accounts"}
            </div>
          </div>

          <!-- Total Deposits -->
          <div class="product-kpi-card" style="border-left:4px solid #10b981;">
            <div class="product-kpi-label">📥 ${isBn ? "মোট জমা (Inflow)" : "Total Deposits"}</div>
            <div class="product-kpi-val" style="color:#10b981;">+${formatMoney(totalDeposits)}</div>
            <div style="font-size:10px; color:var(--text-muted); margin-top:2px;">
              ${isBn ? "ক্যাশ ডিপোজিট ও স্থানান্তর" : "Deposits & inward transfers"}
            </div>
          </div>

          <!-- Total Withdrawals -->
          <div class="product-kpi-card" style="border-left:4px solid #ef4444;">
            <div class="product-kpi-label">📤 ${isBn ? "মোট উত্তোলন (Outflow)" : "Total Outflow"}</div>
            <div class="product-kpi-val" style="color:#ef4444;">-${formatMoney(totalWithdraws)}</div>
            <div style="font-size:10px; color:var(--text-muted); margin-top:2px;">
              ${isBn ? "ক্যাশে আনয়ন ও চার্জ" : "Cash withdrawals & bank fees"}
            </div>
          </div>

          <!-- Net Flow Ratio -->
          <div class="product-kpi-card" style="border-left:4px solid #475569;">
            <div class="product-kpi-label" style="display:flex; justify-content:space-between; align-items:center;">
              <span>⚖️ ${isBn ? "নেট ব্যাংকিং তারল্য" : "Net Flow"}</span>
              <span style="font-size:10px; background:rgba(139,92,246,0.1); color:#475569; padding:1px 5px; border-radius:6px; font-weight:700;">${transactions.length} ${isBn ? "টি" : ""}</span>
            </div>
            <div class="product-kpi-val" style="color:#475569;">${formatMoney(totalDeposits - totalWithdraws)}</div>
            <div style="font-size:10px; color:var(--text-muted); margin-top:2px;">
              ${isBn ? "জমা বনাম উত্তোলন ডিফারেন্স" : "Net deposit vs withdraw"}
            </div>
          </div>

        </div>

        <!-- BANK ACCOUNTS HORIZONTAL SLIDER / CARD GRID -->
        <div style="margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <h3 style="margin:0; font-size:13.5px; font-weight:700; display:flex; align-items:center; gap:6px;">
              <span>💳</span>
              <span>${isBn ? "ব্যাংক ও ওয়ালেট অ্যাকাউন্টসমূহ" : "Bank & Wallet Accounts"}</span>
            </h3>
            <button type="button" class="btn btn-xs btn-outline" onclick="App.openAddBankAccountModal()" style="font-weight:700; color:var(--primary);">
              + ${isBn ? "নতুন অ্যাকাউন্ট" : "Add Account"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px;">
            ${accounts.length === 0 ? `
              <div class="empty-state" style="padding:22px 16px; border:1.5px dashed var(--border-color); border-radius:12px; background:var(--bg-surface-alt); grid-column:1/-1; text-align:center;">
                <div style="font-size:30px; margin-bottom:4px;">🏦</div>
                <div style="font-size:13.5px; font-weight:700; color:var(--text-main);">${isBn ? "কোনো ব্যাংক বা মোবাইল ওয়ালেট অ্যাকাউন্ট নেই" : "No Bank or Mobile Wallet accounts"}</div>
                <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:10px;">${isBn ? "লেনদেন খতিয়ান পরিচালনা করতে আপনার প্রথম ব্যাংক বা বিকাশ/নগদ অ্যাকাউন্ট যোগ করুন।" : "Add your bank or MFS account to start tracking transactions."}</div>
                <button type="button" class="btn btn-sm btn-primary" onclick="App.openAddBankAccountModal()">
                  ➕ ${isBn ? "প্রথম অ্যাকাউন্ট যুক্ত করুন" : "Add Bank Account"}
                </button>
              </div>
            ` : accounts.map(acc => {
              const isSelected = selAccount === acc.id;
              const isMfs = (acc.type || "").toLowerCase().includes("mfs") || (acc.type || "").toLowerCase().includes("mobile") || (acc.bankName || "").toLowerCase().includes("bkash") || (acc.bankName || "").toLowerCase().includes("nagad") || (acc.bankName || "").toLowerCase().includes("rocket");
              return `
                <div class="card" style="padding:12px; border-radius:12px; border:1.5px solid ${isSelected ? 'var(--primary)' : 'var(--border-color)'}; background:${isSelected ? 'rgba(15, 118, 110, 0.04)' : 'var(--bg-surface)'}; cursor:pointer; box-shadow:0 1px 3px rgba(0,0,0,0.03);" onclick="App.filterBankByAccount('${acc.id}')">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:4px;">
                    <div>
                      <span style="font-size:11px; font-weight:700; background:${isMfs ? 'rgba(236,72,153,0.1)' : 'rgba(15, 118, 110, 0.1)'}; color:${isMfs ? '#b91c1c' : 'var(--primary)'}; padding:1px 6px; border-radius:6px; text-transform:uppercase;">
                        ${isMfs ? (isBn ? '📱 MFS / ওয়ালেট' : '📱 MFS / Wallet') : (isBn ? '🏦 ব্যাংক' : '🏦 Bank')}
                      </span>
                      <h4 style="margin:3px 0 0; font-size:13.5px; font-weight:700; color:var(--text-main);">
                        ${escapeHtml(acc.bankName)}
                      </h4>
                    </div>
                    <div style="display:flex; gap:2px;" onclick="event.stopPropagation();">
                      <button class="btn btn-xs btn-ghost" onclick="App.openAddBankAccountModal('${acc.id}')" title="${isBn ? 'এডিট' : 'Edit'}">✏️</button>
                      ${accounts.length > 1 ? `<button class="btn btn-xs btn-ghost" style="color:var(--danger);" onclick="App.deleteBankAccount('${acc.id}')" title="${isBn ? 'মুছুন' : 'Delete'}">🗑️</button>` : ''}
                    </div>
                  </div>

                  <div style="font-size:11.5px; font-weight:600; color:var(--text-muted); font-family:monospace; margin-bottom:6px;">
                    A/C: ${escapeHtml(acc.accountNumber || '-')} ${acc.branch ? '(' + escapeHtml(acc.branch) + ')' : ''}
                  </div>

                  <div style="display:flex; justify-content:space-between; align-items:flex-end; border-top:1px dashed var(--border-color); padding-top:6px; margin-top:2px;">
                    <div>
                      <div style="font-size:11px; color:var(--text-muted); font-weight:600;">${isBn ? "চলমান ব্যালেন্স" : "Balance"}</div>
                      <div style="font-size:16px; font-weight:700; color:var(--success); font-family:monospace;">${formatMoney(acc.currentBalance || 0)}</div>
                    </div>
                    <div style="display:flex; gap:4px;">
                      <button type="button" class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.openBankTransferModal('${acc.id}')" style="font-size:10.5px; font-weight:700; padding:2px 7px; color:var(--primary); border-color:rgba(15, 118, 110, 0.35);" title="${isBn ? 'অন্য অ্যাকাউন্টে ট্রান্সফার করুন' : 'Transfer to another account'}">
                        🔄 ${isBn ? "ট্রান্সফার" : "Transfer"}
                      </button>
                      <button type="button" class="btn btn-xs btn-outline" onclick="event.stopPropagation(); App.openBankDepositModal('${acc.id}')" style="font-size:10.5px; font-weight:700; padding:2px 8px;">
                        + ${isBn ? "জমা" : "Deposit"}
                      </button>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- ADVANCED FILTER & SEARCH BAR -->
        <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:10px 12px; margin-bottom:14px;">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(160px, 1fr)); gap:8px; align-items:center;">
            
            <!-- Search Input -->
            <div style="position:relative;">
              <input 
                type="text" 
                class="form-control" 
                style="height:36px; font-size:12px; border-radius:8px; padding-left:28px;" 
                placeholder="${isBn ? 'চেক নং বা বিবরণ খুঁজুন...' : 'Search cheque or notes...'}" 
                value="${escapeHtml(searchQ)}" 
                oninput="App.filterBankLedgerSearch(this.value)" 
              />
              <span style="position:absolute; left:8px; top:50%; transform:translateY(-50%); font-size:12px; opacity:0.6;">🔍</span>
            </div>

            <!-- Account Filter -->
            <div>
              <select class="form-control" style="height:36px; font-size:12px; border-radius:8px; font-weight:700;" onchange="App.filterBankByAccount(this.value)">
                <option value="all" ${selAccount === "all" ? "selected" : ""}>${isBn ? "🌐 সকল অ্যাকাউন্ট" : "All Accounts"}</option>
                ${accounts.map(a => `<option value="${a.id}" ${selAccount === a.id ? "selected" : ""}>${escapeHtml(a.bankName)} (${escapeHtml(a.accountNumber)})</option>`).join('')}
              </select>
            </div>

            <!-- Type Filter -->
            <div>
              <select class="form-control" style="height:36px; font-size:12px; border-radius:8px; font-weight:700;" onchange="App.filterBankByType(this.value)">
                <option value="all" ${selType === "all" ? "selected" : ""}>${isBn ? "সকল লেনদেন ধরন" : "All Types"}</option>
                <option value="Deposit" ${selType === "Deposit" ? "selected" : ""}>📥 ${isBn ? "জমা (Deposit)" : "Deposit"}</option>
                <option value="Withdraw" ${selType === "Withdraw" ? "selected" : ""}>📤 ${isBn ? "উত্তোলন (Withdrawal)" : "Withdrawal"}</option>
                <option value="Transfer" ${selType === "Transfer" ? "selected" : ""}>🔁 ${isBn ? "স্থানান্তর (Transfer)" : "Transfer"}</option>
              </select>
            </div>

            <!-- Date Range Filter -->
            <div>
              <select class="form-control" style="height:36px; font-size:12px; border-radius:8px; font-weight:700;" onchange="App.filterBankByDateRange(this.value)">
                <option value="all" ${dateRange === "all" ? "selected" : ""}>📅 ${isBn ? "সকল তারিখ" : "All Time"}</option>
                <option value="today" ${dateRange === "today" ? "selected" : ""}>📅 ${isBn ? "আজকের" : "Today"}</option>
                <option value="this_month" ${dateRange === "this_month" ? "selected" : ""}>📅 ${isBn ? "চলতি মাস" : "This Month"}</option>
                <option value="custom" ${dateRange === "custom" ? "selected" : ""}>📅 ${isBn ? "কাস্টম তারিখ" : "Custom"}</option>
              </select>
            </div>

          </div>

          ${dateRange === "custom" ? `
            <div style="display:flex; gap:8px; align-items:center; margin-top:8px; padding-top:8px; border-top:1px dashed var(--border-color);">
              <div style="flex:1;">
                <label style="font-size:10.5px; color:var(--text-muted); font-weight:600;">${isBn ? "শুরুর তারিখ:" : "Start Date:"}</label>
                <input type="date" class="form-control" style="height:32px; font-size:11.5px;" value="${customStart}" onchange="App._bankFilterCustomStart=this.value; renderBankLedger(document.getElementById('viewContainer'));" />
              </div>
              <div style="flex:1;">
                <label style="font-size:10.5px; color:var(--text-muted); font-weight:600;">${isBn ? "শেষ তারিখ:" : "End Date:"}</label>
                <input type="date" class="form-control" style="height:32px; font-size:11.5px;" value="${customEnd}" onchange="App._bankFilterCustomEnd=this.value; renderBankLedger(document.getElementById('viewContainer'));" />
              </div>
            </div>
          ` : ''}
        </div>

        <!-- BANK TRANSACTION LEDGER AREA -->
        <div id="bankLedgerListArea">
          <!-- View Switcher & Statement Header Bar -->
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; padding-bottom:8px; border-bottom:1px solid var(--border-color); flex-wrap:wrap; gap:8px;">
            <h3 style="margin:0; font-size:14.5px; font-weight:700; display:flex; align-items:center; gap:6px; color:var(--text-main);">
              <span>📜</span>
              <span>${isBn ? "ব্যাংক খতিয়ান বিবরণী (Bank Statement Ledger Sheet)" : "Bank Statement Ledger Sheet"}</span>
            </h3>
            <div style="display:flex; gap:6px; align-items:center;">
              <!-- View Mode Toggle -->
              <div style="display:inline-flex; background:var(--bg-surface-alt); padding:2px; border-radius:8px; border:1px solid var(--border-color);">
                <button type="button" class="btn btn-xs ${(window.App._bankViewMode || 'ledger') === 'ledger' ? 'btn-primary' : 'btn-ghost'}" onclick="App.setBankViewMode('ledger')" style="font-weight:700; padding:3px 10px; border-radius:6px; font-size:11.5px;">
                  📋 ${isBn ? "খতিয়ান পাতা" : "Ledger Sheet"}
                </button>
                <button type="button" class="btn btn-xs ${window.App._bankViewMode === 'cards' ? 'btn-primary' : 'btn-ghost'}" onclick="App.setBankViewMode('cards')" style="font-weight:700; padding:3px 10px; border-radius:6px; font-size:11.5px;">
                  🎴 ${isBn ? "কার্ড ভিউ" : "Cards"}
                </button>
              </div>

              <button class="btn btn-xs btn-outline" onclick="App.shareBankStatementWhatsApp()" style="color:#25D366; border-color:rgba(37,211,102,0.4); font-weight:700; height:28px;">
                📱 ${isBn ? "শেয়ার" : "Share"}
              </button>
            </div>
          </div>

          ${filteredTxs.length === 0 ? `
            <div class="empty-state">
              <div style="font-size:36px; margin-bottom:8px;">🏦</div>
              <p style="font-weight:700;">${isBn ? "কোনো ব্যাংক লেনদেনের রেকর্ড পাওয়া যায়নি।" : "No bank transaction records found."}</p>
              <button class="btn btn-sm btn-primary" onclick="App.openBankDepositModal()" style="margin-top:8px;">
                + ${isBn ? "প্রথম ডিপোজিট এন্ট্রি করুন" : "Add First Deposit"}
              </button>
            </div>
          ` : (window.App._bankViewMode || 'ledger') === 'ledger' ? `
            <!-- Authentic Accounting Ledger Sheet Table (Passbook Format) -->
            <div class="ledger-sheet-container">
              <table class="ledger-sheet-table">
                <thead>
                  <tr>
                    <th>${isBn ? "তারিখ" : "Date"}</th>
                    <th>${isBn ? "ব্যাংক ও অ্যাকাউন্ট" : "Bank / Account"}</th>
                    <th>${isBn ? "বিবরণ ও বিবরণী" : "Particulars / Notes"}</th>
                    <th>${isBn ? "চেক / ভাউচার" : "Cheque / Ref"}</th>
                    <th style="text-align:right;">${isBn ? "জমা / ডেবিট (+ Dr)" : "Deposit (Dr +)"}</th>
                    <th style="text-align:right;">${isBn ? "উত্তোলন / ক্রেডিট (- Cr)" : "Withdraw (Cr -)"}</th>
                    <th style="text-align:right;">${isBn ? "চলমান জের / ব্যালেন্স" : "Balance"}</th>
                    <th style="text-align:center;">${isBn ? "অ্যাকশন" : "Action"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${paginatedBankTxs.map(t => {
                    const acc = accounts.find(a => a.id === t.accountId);
                    const isDep = t.type === "Deposit";
                    const isWd = t.type === "Withdraw" || t.type === "Withdrawal";
                    const amount = parseFloat(t.amount || 0);
                    return `
                      <tr>
                        <td style="font-weight:700; white-space:nowrap; font-family:monospace; font-size:12px;">
                          ${t.date || (t.createdAt ? t.createdAt.split('T')[0] : '-')}
                        </td>
                        <td style="font-weight:700; min-width:140px;">
                          <div style="color:var(--text-main); font-size:13px;">${escapeHtml(acc ? acc.bankName : (t.bankName || 'Bank'))}</div>
                          <div style="font-size:10.5px; color:var(--text-muted); font-family:monospace;">${escapeHtml(acc ? acc.accountNumber : '')}</div>
                        </td>
                        <td style="min-width:150px;">
                          <div style="font-weight:600; color:var(--text-main); display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                            ${(t.isTransfer || String(t.id || '').startsWith('BT-TRF-')) ? `<span style="font-size:11px; font-weight:700; padding:1px 5px; border-radius:4px; background:rgba(15, 118, 110, 0.12); color:var(--primary);">🔁 ${isBn ? 'ট্রান্সফার' : 'Transfer'}</span>` : ''}
                            <span>${escapeHtml(t.description || t.source || '-')}</span>
                          </div>
                          ${t.source && t.description ? `<div style="font-size:10.5px; color:var(--text-muted);">${escapeHtml(t.source)}</div>` : ''}
                        </td>
                        <td style="font-family:monospace; font-weight:700; color:var(--text-muted);">
                          ${escapeHtml(t.chequeNo || t.refNo || '-')}
                        </td>
                        <td style="text-align:right; font-weight:700; color:#10b981; font-family:monospace; font-size:13px; background:${isDep ? 'rgba(16,185,129,0.04)' : 'transparent'};">
                          ${isDep ? '+' + formatMoney(amount) : '-'}
                        </td>
                        <td style="text-align:right; font-weight:700; color:#ef4444; font-family:monospace; font-size:13px; background:${isWd ? 'rgba(239,68,68,0.04)' : 'transparent'};">
                          ${isWd ? '-' + formatMoney(amount) : '-'}
                        </td>
                        <td style="text-align:right; font-weight:700; color:var(--text-main); font-family:monospace; font-size:13.5px; background:rgba(15, 118, 110, 0.03);">
                          ${formatMoney(t.runningBalance !== undefined ? t.runningBalance : (acc ? acc.currentBalance : amount))}
                        </td>
                        <td style="text-align:center; white-space:nowrap;">
                          <div style="display:inline-flex; gap:4px;">
                            <button class="btn btn-xs btn-outline" onclick="App.openBankTransactionVoucher('${t.id}')" title="${isBn ? 'ভাউচার স্লিপ' : 'Print Voucher'}">
                              📄 ${isBn ? "স্লিপ" : "Slip"}
                            </button>
                            <button class="btn btn-xs btn-ghost" style="color:var(--danger);" onclick="App.deleteBankTransaction('${t.id}')" title="${isBn ? 'মুছুন' : 'Delete'}">
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>

            <!-- Bottom Pagination for Ledger Sheet -->
            <div style="display:flex; justify-content:center; margin-top:12px; margin-bottom:8px;">
              ${renderPagination("bank_ledger", totalFilteredCount)}
            </div>
          ` : `
            <!-- Detailed Touch Cards View -->
            <div class="responsive-mobile-list" style="gap:10px; padding-bottom:75px; display:flex; flex-direction:column;">
              ${paginatedBankTxs.map(t => {
                const acc = accounts.find(a => a.id === t.accountId);
                const isDep = t.type === "Deposit";
                const isWd = t.type === "Withdraw" || t.type === "Withdrawal";
                const amount = parseFloat(t.amount || 0);
                return `
                  <div class="app-mobile-card" style="padding:14px; border-radius:12px; border:1px solid var(--border-color); background:var(--bg-surface); box-shadow:0 1px 3px rgba(0,0,0,0.03);">
                    <!-- Top Header -->
                    <div class="amc-header" style="align-items:flex-start; margin-bottom:8px;">
                      <div class="amc-header-left" style="gap:10px;">
                        <div class="amc-icon" style="width:44px; height:44px; border-radius:10px; font-size:20px; background:${isDep ? 'rgba(16,185,129,0.1)' : (isWd ? 'rgba(239,68,68,0.1)' : 'rgba(15, 118, 110, 0.1)')}; color:${isDep ? '#10b981' : (isWd ? '#ef4444' : 'var(--primary)')}; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                          ${isDep ? '📥' : (isWd ? '📤' : '🔁')}
                        </div>
                        <div class="amc-title-box">
                          <div class="amc-title" style="font-size:14px; font-weight:700; color:var(--text-main); margin-bottom:2px;">
                            ${escapeHtml(acc ? acc.bankName : (t.bankName || 'Bank'))}
                          </div>
                          <div class="amc-subtitle" style="font-size:11px; color:var(--text-muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                            <span style="font-family:monospace; font-weight:700;">${t.date || (t.createdAt ? t.createdAt.split('T')[0] : '')}</span>
                            ${(t.chequeNo || t.refNo) ? `<span>• Ref: <strong>${escapeHtml(t.chequeNo || t.refNo)}</strong></span>` : ''}
                          </div>
                        </div>
                      </div>
                      <div>
                        <span style="font-size:10px; font-weight:700; padding:2px 7px; border-radius:6px; background:${isDep ? 'rgba(16,185,129,0.12)' : (isWd ? 'rgba(239,68,68,0.12)' : 'rgba(15, 118, 110, 0.12)')}; color:${isDep ? '#10b981' : (isWd ? '#ef4444' : 'var(--primary)')};">
                          ${isDep ? (isBn ? 'জমা' : 'Deposit') : (isWd ? (isBn ? 'উত্তোলন' : 'Withdraw') : (isBn ? 'স্থানান্তর' : 'Transfer'))}
                        </span>
                      </div>
                    </div>

                    <!-- Amount & Balance Row -->
                    <div style="background:var(--bg-surface-alt); border-radius:8px; padding:8px 10px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
                      <div>
                        <div style="font-size:10px; color:var(--text-muted); font-weight:600;">${isDep ? (isBn ? "জমার পরিমাণ" : "Deposited") : (isBn ? "উত্তোলনের পরিমাণ" : "Withdrawn")}</div>
                        <div style="font-size:17px; font-weight:700; font-family:monospace; color:${isDep ? '#10b981' : '#ef4444'};">
                          ${isDep ? '+' : '-'}${formatMoney(amount)}
                        </div>
                      </div>
                      <div style="text-align:right;">
                        <div style="font-size:10px; color:var(--text-muted); font-weight:600;">${isBn ? "চলমান ব্যালেন্স" : "Running Balance"}</div>
                        <div style="font-size:15px; font-weight:700; color:var(--text-main); font-family:monospace;">
                          ${formatMoney(t.runningBalance !== undefined ? t.runningBalance : (acc ? acc.currentBalance : t.amount))}
                        </div>
                      </div>
                    </div>

                    ${t.description ? `
                      <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:8px; background:var(--bg-surface-alt); padding:5px 8px; border-radius:6px;">
                        📝 ${escapeHtml(t.description)}
                      </div>
                    ` : ''}

                    <!-- Quick Actions -->
                    <div class="product-mobile-card-actions">
                      <button type="button" class="product-quick-btn" style="background:var(--primary-lt); color:var(--primary); border-color:rgba(15, 118, 110, 0.2);" onclick="App.openBankTransactionVoucher('${t.id}')">
                        📄 ${isBn ? "ভাউচার স্লিপ" : "Slip"}
                      </button>
                      <button type="button" class="product-quick-btn" style="color:var(--danger); border-color:rgba(239,68,68,0.2);" onclick="App.deleteBankTransaction('${t.id}')">
                        🗑️ ${isBn ? "মুছুন" : "Delete"}
                      </button>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>

            <!-- Bottom Pagination for Cards -->
            <div style="display:flex; justify-content:center; margin-top:12px; margin-bottom:8px;">
              ${renderPagination("bank_ledger", totalFilteredCount)}
            </div>
          `}
        </div>
      </div>

      <!-- Floating Action Button for Deposit on Mobile -->
      <button type="button" class="product-fab-btn" onclick="App.openBankDepositModal()" style="background:var(--success);" title="${isBn ? "ব্যাংকে জমা" : "Deposit"}">
        <span>📥</span>
        <span>${isBn ? "জমা করুন" : "Deposit"}</span>
      </button>
    `;
  }
