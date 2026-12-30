/* Shop Management Pro — Module 07: Backup/Restore, Settings, Security, Drawer/More Menu, Help, Returns, Capital, Batch & Recycle Bin Views */
  async function renderBackupRestore(container) {
    const isBn = ((window.App?.currentLang || "en") === "bn");
    const counts = {};
    let totalRecords = 0;
    for (const store of STORES) {
      try {
        const items = await dbGetAll(store);
        const filteredItems = store === "settings"
          ? (items || []).filter(r => r && r.id !== "smp_local_vault_snapshots" && !String(r.id).startsWith("smp_vault_data_"))
          : (items || []);
        counts[store] = filteredItems.length;
        totalRecords += counts[store];
      } catch (e) {
        counts[store] = 0;
      }
    }

    let vaultSnapshots = [];
    try {
      vaultSnapshots = await window.App.getLocalVaultSnapshots();
    } catch (e) {
      vaultSnapshots = [];
    }

    const activeTab = window.App._dataHubActiveTab || "studio";
    const lastBackupDate = localStorage.getItem("smp_lastBackupDate");
    let lastBackupFormatted = isBn ? "এখনো কোনো ব্যাকআপ নেওয়া হয়নি" : "Never backed up yet";
    let isBackupStale = true;
    if (lastBackupDate) {
      try {
        const d = new Date(lastBackupDate);
        lastBackupFormatted = d.toLocaleString(isBn ? "bn-BD" : "en-US", {
          year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
        });
        const diffDays = (Date.now() - d.getTime()) / (1000 * 60 * 60 * 24);
        isBackupStale = diffDays > 7;
      } catch (e) {
        lastBackupFormatted = lastBackupDate;
      }
    }

    const groups = [
      {
        name: isBn ? "পণ্য ও ইনভেন্টরি" : "Products & Inventory",
        icon: "📦",
        stores: [
          { key: "products", label: isBn ? "পণ্য তালিকা" : "Products", count: counts.products || 0 },
          { key: "categories", label: isBn ? "ক্যাটাগরি" : "Categories", count: counts.categories || 0 },
          { key: "units", label: isBn ? "পরিমাপের একক" : "Units", count: counts.units || 0 },
          { key: "batches", label: isBn ? "ব্যাচ ও মেয়াদ" : "Batches & Expiry", count: counts.batches || 0 },
          { key: "stockMovements", label: isBn ? "স্টক লেজার" : "Stock Movements", count: counts.stockMovements || 0 },
          { key: "stockAudits", label: isBn ? "ফিজিক্যাল স্টক অডিট" : "Stock Audits", count: counts.stockAudits || 0 },
          { key: "damageWriteOffs", label: isBn ? "ড্যামেজ ও রাইট-অফ" : "Damage & Write-offs", count: counts.damageWriteOffs || 0 }
        ]
      },
      {
        name: isBn ? "বিক্রয়, চালান ও ভ্যাট" : "Sales, Invoices & VAT",
        icon: "🧾",
        stores: [
          { key: "sales", label: isBn ? "বিক্রয় মেমো" : "Sales", count: counts.sales || 0 },
          { key: "saleItems", label: isBn ? "বিক্রিত পণ্যের বিবরণ" : "Sale Items", count: counts.saleItems || 0 },
          { key: "invoices", label: isBn ? "ইনভয়েস ভাউচার" : "Invoices", count: counts.invoices || 0 },
          { key: "salesReturns", label: isBn ? "বিক্রয় ফেরত" : "Sales Returns", count: counts.salesReturns || 0 },
          { key: "vat_ledger", label: isBn ? "ভ্যাট ও ট্যাক্স লেজার" : "VAT Ledger", count: counts.vat_ledger || 0 },
          { key: "deliveries", label: isBn ? "হোম ডেলিভারি ও কুরিয়ার" : "Deliveries & Courier", count: counts.deliveries || 0 },
          { key: "warrantyClaims", label: isBn ? "ওয়ারেন্টি ও সার্ভিস ক্লেইম" : "Warranty Claims", count: counts.warrantyClaims || 0 },
          { key: "discountCoupons", label: isBn ? "ডিসকাউন্ট কুপন ও প্রমো" : "Discount Coupons", count: counts.discountCoupons || 0 }
        ]
      },
      {
        name: isBn ? "কাস্টমার ও বাকি খাতা" : "Customers & Dues",
        icon: "👥",
        stores: [
          { key: "customers", label: isBn ? "কাস্টমার প্রোফাইল" : "Customer Profiles", count: counts.customers || 0 },
          { key: "customerPayments", label: isBn ? "কাস্টমার জমা ভাউচার" : "Customer Receipts", count: counts.customerPayments || 0 },
          { key: "emiPlans", label: isBn ? "কিস্তি খাতা ও শিডিউল" : "EMI Plans", count: counts.emiPlans || 0 }
        ]
      },
      {
        name: isBn ? "সাপ্লায়ার ও ক্রয়" : "Suppliers & Purchases",
        icon: "🚚",
        stores: [
          { key: "suppliers", label: isBn ? "সাপ্লায়ার তালিকা" : "Suppliers", count: counts.suppliers || 0 },
          { key: "purchases", label: isBn ? "ক্রয় চালান" : "Purchases", count: counts.purchases || 0 },
          { key: "purchaseItems", label: isBn ? "ক্রয়কৃত মালামাল" : "Purchase Items", count: counts.purchaseItems || 0 },
          { key: "supplierPayments", label: isBn ? "সাপ্লায়ার পেমেন্ট" : "Supplier Payments", count: counts.supplierPayments || 0 },
          { key: "purchaseReturns", label: isBn ? "ক্রয় ফেরত" : "Purchase Returns", count: counts.purchaseReturns || 0 },
          { key: "quotations", label: isBn ? "প্রাইস কোটেশন ও এস্টিমেট" : "Quotations", count: counts.quotations || 0 },
          { key: "purchaseOrders", label: isBn ? "ক্রয় অর্ডার / চাহিদাপত্র" : "Purchase Orders", count: counts.purchaseOrders || 0 }
        ]
      },
      {
        name: isBn ? "ক্যাশ, ব্যাংক, মূলধন ও অ্যাকাউন্টিং" : "Finance, Cash, Bank & Accounting",
        icon: "💰",
        stores: [
          { key: "income", label: isBn ? "অন্যান্য আয়" : "Other Income", count: counts.income || 0 },
          { key: "expenses", label: isBn ? "দোকানের খরচ" : "Expenses", count: counts.expenses || 0 },
          { key: "cashClosings", label: isBn ? "দৈনিক ক্যাশ ক্লোজিং" : "Cash Closings", count: counts.cashClosings || 0 },
          { key: "bankAccounts", label: isBn ? "ব্যাংক অ্যাকাউন্ট" : "Bank Accounts", count: counts.bankAccounts || 0 },
          { key: "bankTransactions", label: isBn ? "ব্যাংক লেনদেন" : "Bank Transactions", count: counts.bankTransactions || 0 },
          { key: "chequeRegister", label: isBn ? "চেক রেজিস্টার ও ক্লিয়ারিং" : "Cheque Register", count: counts.chequeRegister || 0 },
          { key: "capital", label: isBn ? "মূলধন ও বিনিয়োগ" : "Capital", count: counts.capital || 0 },
          { key: "fixedAssets", label: isBn ? "স্থায়ী সম্পদ ও অবচয়" : "Fixed Assets", count: counts.fixedAssets || 0 },
          { key: "recurringTransactions", label: isBn ? "অটো আয়-ব্যয়" : "Recurring Transactions", count: counts.recurringTransactions || 0 },
          { key: "fiscalClosings", label: isBn ? "অর্থবছর সমাপনী" : "Fiscal Closings", count: counts.fiscalClosings || 0 },
          { key: "chartOfAccounts", label: isBn ? "চার্ট অফ অ্যাকাউন্টস" : "Chart of Accounts", count: counts.chartOfAccounts || 0 },
          { key: "journalEntries", label: isBn ? "জার্নাল এন্ট্রি ভাউচার" : "Journal Entries", count: counts.journalEntries || 0 },
          { key: "generalLedger", label: isBn ? "জেনারেল লেজার খতিয়ান" : "General Ledger", count: counts.generalLedger || 0 },
          { key: "accountingMigrations", label: isBn ? "অ্যাকাউন্টিং মাইগ্রেশন" : "Accounting Migrations", count: counts.accountingMigrations || 0 }
        ]
      },
      {
        name: isBn ? "ব্যবহারকারী, স্টাফ, সেটিংস ও সিস্টেম" : "Users, HR, Settings & System",
        icon: "⚙️",
        stores: [
          { key: "users", label: isBn ? "ব্যবহারকারী ও স্টাফ" : "Users & Staff", count: counts.users || 0 },
          { key: "staffAttendance", label: isBn ? "স্টাফ দৈনিক হাজিরা" : "Staff Attendance", count: counts.staffAttendance || 0 },
          { key: "staffPayroll", label: isBn ? "স্টাফ বেতন ও অগ্রিম" : "Staff Payroll", count: counts.staffPayroll || 0 },
          { key: "staffLeaves", label: isBn ? "স্টাফ ছুটির রেকর্ড" : "Staff Leaves", count: counts.staffLeaves || 0 },
          { key: "staffLoans", label: isBn ? "স্টাফ লোন ও কিস্তি" : "Staff Loans", count: counts.staffLoans || 0 },
          { key: "settings", label: isBn ? "দোকানের সেটিংস" : "Shop Settings", count: counts.settings || 0 },
          { key: "auditLogs", label: isBn ? "অডিট ট্রেইল" : "Audit Trail", count: counts.auditLogs || 0 },
          { key: "auditLog", label: isBn ? "সিস্টেম ইভেন্ট লগ" : "System Event Log", count: counts.auditLog || 0 },
          { key: "heldCarts", label: isBn ? "হোল্ড কার্ট" : "Held Carts", count: counts.heldCarts || 0 },
          { key: "recycleBin", label: isBn ? "রিসাইকেল বিন" : "Recycle Bin", count: counts.recycleBin || 0 }
        ]
      }
    ];

    // Ensure any future store in STORES not explicitly listed in groups is automatically included
    const groupedStoreKeys = new Set(groups.flatMap(g => g.stores.map(st => st.key)));
    const ungroupedStores = STORES.filter(s => !groupedStoreKeys.has(s));
    if (ungroupedStores.length > 0) {
      groups[groups.length - 1].stores.push(...ungroupedStores.map(s => ({
        key: s,
        label: s,
        count: counts[s] || 0
      })));
    }

    container.innerHTML = `
      <div class="datahub-main-card">
        <!-- Top Main Header -->
        <div class="datahub-header">
          <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.goBack('dashboard')" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; height:38px; padding:0 14px; border-radius:8px;" title="${isBn ? 'পূর্ববর্তী পেজে ফিরে যান' : 'Back to previous page'}">
              <span>⬅️</span> <span>${isBn ? 'পেছনে' : 'Back'}</span>
            </button>
            <div>
              <h2 class="card-title" style="display:flex; align-items:center; gap:8px; margin:0; font-size:18px; font-weight:700;">
                <span style="font-size:22px;">🏛️</span>
                <span>${isBn ? 'উন্নত ডাটা হাব ও ব্যাকআপ কন্ট্রোল সেন্টার' : 'Advanced Data Hub & Backup Control Center'}</span>
              </h2>
              <div style="font-size:12px; color:var(--text-muted); margin-top:3px;">
                ${isBn 
                  ? 'মিলিটারি-গ্রেড AES-256 এনক্রিপ্টেড ব্যাকআপ, স্মার্ট রিস্টোর, ব্রাউজার লোকাল ভল্ট ও নিরাপদ রিসেট সিস্টেম' 
                  : 'Military-Grade AES-256 Encrypted Backups, Smart Restore, Browser Local Vault & 5-Tier Safe Reset'}
              </div>
            </div>
          </div>
          <div class="datahub-header-actions">
            <button class="btn btn-primary btn-sm" style="background:#059669; border-color:#059669; font-weight:700; display:inline-flex; align-items:center; gap:6px;" onclick="App.openEncryptedBackupModal()">
              <span>🔒</span> <span>${isBn ? '১-ক্লিক সম্পূর্ণ ব্যাকআপ (.ENC)' : '1-Click Full Backup (.ENC)'}</span>
            </button>
            <button class="btn btn-outline btn-sm" style="font-weight:700; display:inline-flex; align-items:center; gap:6px;" onclick="App.openCreateSnapshotModal()">
              <span>🛡️</span> <span>${isBn ? 'নতুন লোকাল স্ন্যাপশট' : 'New Local Snapshot'}</span>
            </button>
            <button class="btn btn-outline btn-sm" style="font-weight:700; display:inline-flex; align-items:center; gap:6px;" onclick="App.runManualReconcileUI()">
              <span>⚖️</span> <span>${isBn ? 'লেজার সিঙ্ক' : 'Reconcile Ledgers'}</span>
            </button>
          </div>
        </div>

        <!-- Quick Status Bar -->
        <div class="datahub-status-bar">
          <div class="datahub-status-chips">
            <div style="display:flex; align-items:center; gap:6px;">
              <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#10b981;"></span>
              <span style="color:var(--text-muted);">${isBn ? 'ডাটাবেজ স্টেটাস:' : 'Database Health:'}</span>
              <strong style="color:var(--text-main);">${isBn ? '১০০% সুস্থ ও অপ্টিমাইজড' : '100% Healthy & Optimized'}</strong>
            </div>
            <div style="display:flex; align-items:center; gap:6px;">
              <span style="color:var(--text-muted);">${isBn ? 'সর্বমোট সংরক্ষিত রেকর্ড:' : 'Total Records:'}</span>
              <strong style="color:var(--primary); font-size:13px;">${totalRecords}</strong>
            </div>
            <div style="display:flex; align-items:center; gap:6px;">
              <span style="color:var(--text-muted);">${isBn ? 'সর্বশেষ ব্যাকআপ:' : 'Last Backup:'}</span>
              <strong style="color:${isBackupStale ? '#eab308' : '#10b981'};">${lastBackupFormatted}</strong>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span style="font-size:11px; background:rgba(16, 185, 129, 0.12); color:#047857; padding:3px 8px; border-radius:12px; font-weight:700;">
              🔒 AES-256 PBKDF2
            </span>
            <span style="font-size:11px; background:rgba(15, 118, 110, 0.12); color:var(--primary); padding:3px 8px; border-radius:12px; font-weight:700;">
              ${isBn ? '🛡️ ডাবল-কাউন্টিং শিল্ড সক্রিয়' : '🛡️ Double-Counting Shield Active'}
            </span>
          </div>
        </div>

        <!-- 5 Interactive Segmented Tabs -->
        <div class="datahub-tabs-scroller">
          <button type="button" class="datahub-tab-btn ${activeTab === 'studio' ? 'active' : ''}" data-tab="studio" onclick="switchDataHubTab('studio')">
            <span>🔒</span> <span>${isBn ? '১. ব্যাকআপ স্টুডিও' : '1. Backup Studio'}</span>
          </button>
          <button type="button" class="datahub-tab-btn ${activeTab === 'restore' ? 'active' : ''}" data-tab="restore" onclick="switchDataHubTab('restore')">
            <span>🔄</span> <span>${isBn ? '২. স্মার্ট রিস্টোর ও ড্রপজোন' : '2. Smart Restore & Dropzone'}</span>
          </button>
          <button type="button" class="datahub-tab-btn ${activeTab === 'vault' ? 'active' : ''}" data-tab="vault" onclick="switchDataHubTab('vault')">
            <span>🛡️</span> <span>${isBn ? '৩. লোকাল ভল্ট ও স্ন্যাপশট' : '3. Local Vault'}</span>
            <span class="badge" style="background:var(--primary-lt); color:var(--primary); font-size:11px; font-weight:700;">${vaultSnapshots.length}</span>
          </button>
          <button type="button" class="datahub-tab-btn ${activeTab === 'reset' ? 'active' : ''}" data-tab="reset" onclick="switchDataHubTab('reset')">
            <span>⚡</span> <span>${isBn ? '৪. ৫-স্তরের নিরাপদ রিসেট' : '4. 5-Tier Safe Reset'}</span>
          </button>
          <button type="button" class="datahub-tab-btn ${activeTab === 'health' ? 'active' : ''}" data-tab="health" onclick="switchDataHubTab('health')">
            <span>📊</span> <span>${isBn ? '৫. ডাটাবেজ হেলথ ও সামারি' : '5. Database Health'}</span>
          </button>
        </div>

        <div class="datahub-content-body">
          <!-- ================= TAB 1: BACKUP STUDIO ================= -->
          <div class="datahub-tab-panel" data-tab-content="studio" style="display:${activeTab === 'studio' ? 'block' : 'none'};">
            <!-- 4 Quick Presets -->
            <div style="margin-bottom:20px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; flex-wrap:wrap; gap:8px;">
                <h4 style="margin:0; font-size:13.5px; font-weight:700; color:var(--text-main); display:flex; align-items:center; gap:6px;">
                  <span>⚡</span> <span>${isBn ? '১-ক্লিক ব্যাকআপ প্রিসেট (দ্রুত নির্বাচন করুন):' : '1-Click Backup Presets (Quick Select):'}</span>
                </h4>
                <div style="display:flex; gap:6px;">
                  <button type="button" class="btn btn-xs btn-outline" style="min-height:30px; padding:2px 10px;" onclick="App.toggleSelectAllStudioStores(true)">✓ ${isBn ? 'সব সিলেক্ট' : 'Select All'}</button>
                  <button type="button" class="btn btn-xs btn-outline" style="min-height:30px; padding:2px 10px;" onclick="App.toggleSelectAllStudioStores(false)">✕ ${isBn ? 'সব আনচেক' : 'Deselect All'}</button>
                </div>
              </div>
              <div class="datahub-presets-grid">
                <div class="preset-pill" data-preset="full" onclick="App.applyBackupPreset('full')" style="background:var(--primary-lt); border:2px solid var(--primary); border-radius:10px; padding:12px; cursor:pointer; transition:transform 0.1s ease; touch-action:manipulation;">
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size:20px;">⚡</span>
                    <span class="badge" style="background:var(--primary); color:#fff; font-size:10.5px; font-weight:700;">${isBn ? `${STORES.length}/${STORES.length} টেবিল` : `${STORES.length}/${STORES.length} Tables`}</span>
                  </div>
                  <div style="font-weight:700; font-size:13px; margin-top:6px; color:var(--text-main);">${isBn ? 'সম্পূর্ণ ডাটাবেজ' : 'Full Database'}</div>
                  <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${isBn ? `সকল ${STORES.length}টি টেবিল, হিসাব ও সেটিংস` : `All ${STORES.length} tables & configs`}</div>
                </div>

                <div class="preset-pill" data-preset="stock" onclick="App.applyBackupPreset('stock')" style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:10px; padding:12px; cursor:pointer; transition:transform 0.1s ease; touch-action:manipulation;">
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size:20px;">📦</span>
                    <span class="badge" style="background:var(--bg-surface-alt); color:var(--text-muted); font-size:10.5px; font-weight:700;">${isBn ? '৮ টেবিল' : '8 Tables'}</span>
                  </div>
                  <div style="font-weight:700; font-size:13px; margin-top:6px; color:var(--text-main);">${isBn ? 'পণ্য ও ইনভেন্টরি' : 'Stock & Inventory'}</div>
                  <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${isBn ? 'পণ্য, একক, ক্যাটাগরি, অডিট, ব্যাচ ও ওয়ারেন্টি' : 'Products, categories, audits, batches & warranty'}</div>
                </div>

                <div class="preset-pill" data-preset="ledger" onclick="App.applyBackupPreset('ledger')" style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:10px; padding:12px; cursor:pointer; transition:transform 0.1s ease; touch-action:manipulation;">
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size:20px;">👥</span>
                    <span class="badge" style="background:var(--bg-surface-alt); color:var(--text-muted); font-size:10.5px; font-weight:700;">${isBn ? '১০ টেবিল' : '10 Tables'}</span>
                  </div>
                  <div style="font-weight:700; font-size:13px; margin-top:6px; color:var(--text-main);">${isBn ? 'বাকি খাতা ও লেজার' : 'Customer & Supplier Dues'}</div>
                  <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${isBn ? 'কাস্টমার, সাপ্লায়ার, চালান, রিটার্ন ও পেমেন্ট' : 'Customers, suppliers, invoices, returns & payments'}</div>
                </div>

                <div class="preset-pill" data-preset="finance" onclick="App.applyBackupPreset('finance')" style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:10px; padding:12px; cursor:pointer; transition:transform 0.1s ease; touch-action:manipulation;">
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size:20px;">💰</span>
                    <span class="badge" style="background:var(--bg-surface-alt); color:var(--text-muted); font-size:10.5px; font-weight:700;">${isBn ? '১৮ টেবিল' : '18 Tables'}</span>
                  </div>
                  <div style="font-weight:700; font-size:13px; margin-top:6px; color:var(--text-main);">${isBn ? 'হিসাব-নিকাশ ও অ্যাকাউন্টিং' : 'Finance & Accounting'}</div>
                  <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${isBn ? 'বিক্রয়, ব্যাংক, চেক, ভ্যাট ও জেনারেল লেজার' : 'Sales, bank, cheques, VAT & general ledger'}</div>
                </div>
              </div>
            </div>

            <!-- Granular Store Module Checkboxes Grouped -->
            <div style="margin-bottom:20px;">
              <h4 style="margin:0 0 10px 0; font-size:13.5px; font-weight:700; color:var(--text-main); display:flex; align-items:center; gap:6px;">
                <span>🧩</span> <span>${isBn ? 'মডিউল ও টেবিল নির্বাচন:' : 'Module & Table Selection:'}</span>
              </h4>
              <div class="datahub-modules-grid">
                ${groups.map(g => `
                  <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:8px; padding:12px;">
                    <div style="font-size:13px; font-weight:700; margin-bottom:8px; display:flex; align-items:center; gap:6px; color:var(--text-main);">
                      <span>${g.icon}</span> <span>${escapeHtml(g.name)}</span>
                    </div>
                    <div style="display:flex; flex-direction:column; gap:6px;">
                      ${g.stores.map(st => `
                        <label style="display:flex; align-items:center; justify-content:space-between; background:var(--bg-surface-alt); padding:8px 10px; border-radius:6px; font-size:12px; cursor:pointer; margin:0; touch-action:manipulation;">
                          <div style="display:flex; align-items:center; gap:8px;">
                            <input type="checkbox" class="cb-studio-store" value="${st.key}" checked style="width:16px; height:16px; accent-color:var(--primary); cursor:pointer;" />
                            <span style="font-weight:600; color:var(--text-main);">${st.label}</span>
                          </div>
                          <span class="badge" style="background:var(--primary-lt); color:var(--primary); font-size:10.5px; font-weight:700;">${st.count}</span>
                        </label>
                      `).join("")}
                    </div>
                  </div>
                `).join("")}
              </div>
            </div>

            <!-- Security, Password & Compression Settings Card -->
            <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:16px; margin-bottom:20px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
                <div style="display:flex; align-items:center; gap:8px;">
                  <span style="font-size:20px;">🔒</span>
                  <div>
                    <h4 style="margin:0; font-size:14px; font-weight:700; color:var(--text-main);">
                      ${isBn ? 'মিলিটারি-গ্রেড AES-GCM 256-বিট ব্যাকআপ সিকিউরিটি' : 'Military-Grade AES-GCM 256-Bit Backup Security'}
                    </h4>
                    <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
                      ${isBn ? 'আপনার পাসওয়ার্ড দ্বারা PBKDF2 এর ১০০,০০০ ইটারেশনে কি (Key) তৈরি করে ফাইলটি শতভাগ হ্যাক-প্রুফ করা হবে।' : 'Password-derived key via PBKDF2 with 100,000 iterations ensures 100% impenetrable encryption.'}
                    </div>
                  </div>
                </div>
                <label style="display:flex; align-items:center; gap:6px; font-size:12px; cursor:pointer; font-weight:700; color:var(--text-main); touch-action:manipulation;">
                  <input type="checkbox" id="studioBackupGzip" checked style="width:16px; height:16px; accent-color:var(--primary);" />
                  <span>${isBn ? 'Gzip কম্প্রেশন সক্রিয় (ছোট ফাইল সাইজ)' : 'Enable Gzip Compression (Smaller size)'}</span>
                </label>
              </div>

              <div class="datahub-password-grid">
                <!-- Password 1 -->
                <div>
                  <label class="form-label" style="font-weight:700; font-size:12px; margin-bottom:4px;">
                    ${isBn ? 'গোপন ব্যাকআপ পাসওয়ার্ড দিন: *' : 'Create Backup Password: *'}
                  </label>
                  <div style="position:relative;">
                    <input type="password" id="studioBackupPass" class="form-control" placeholder="${isBn ? 'কমপক্ষে ৪ ডিজিট বা অক্ষর...' : 'Min 4 characters...'}" autocomplete="new-password" style="font-size:14px; height:42px; padding-right:38px;" oninput="App.updatePasswordStrengthUI(this, 'studioStrengthBar', 'studioStrengthText')" />
                    <button type="button" onclick="App.togglePasswordVisibility('studioBackupPass', this)" style="position:absolute; right:4px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:var(--text-muted); padding:8px; display:flex; align-items:center; justify-content:center;" title="${isBn ? 'পাসওয়ার্ড দেখুন' : 'Show password'}">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                    </button>
                  </div>
                  <!-- Password Strength Meter -->
                  <div style="margin-top:6px; display:flex; align-items:center; gap:8px;">
                    <div style="flex:1; height:4px; background:var(--border-color); border-radius:2px; overflow:hidden;">
                      <div id="studioStrengthBar" style="width:0%; height:100%; transition:all 0.2s ease;"></div>
                    </div>
                    <span id="studioStrengthText" style="font-size:10.5px; font-weight:700; min-width:70px; text-align:right;"></span>
                  </div>
                </div>

                <!-- Password Confirm -->
                <div>
                  <label class="form-label" style="font-weight:700; font-size:12px; margin-bottom:4px;">
                    ${isBn ? 'পাসওয়ার্ড পুনরায় লিখুন: *' : 'Confirm Password: *'}
                  </label>
                  <div style="position:relative;">
                    <input type="password" id="studioBackupPassConfirm" class="form-control" placeholder="${isBn ? 'একই পাসওয়ার্ড আবার...' : 'Re-type password...'}" autocomplete="new-password" style="font-size:14px; height:42px; padding-right:38px;" />
                    <button type="button" onclick="App.togglePasswordVisibility('studioBackupPassConfirm', this)" style="position:absolute; right:4px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:var(--text-muted); padding:8px; display:flex; align-items:center; justify-content:center;" title="${isBn ? 'পাসওয়ার্ড দেখুন' : 'Show password'}">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                    </button>
                  </div>
                </div>

                <!-- Password Hint -->
                <div>
                  <label class="form-label" style="font-weight:700; font-size:12px; margin-bottom:4px;">
                    ${isBn ? 'পাসওয়ার্ড স্মারক / হিন্ট (ঐচ্ছিক):' : 'Password Hint (Optional):'}
                  </label>
                  <input type="text" id="studioBackupHint" class="form-control" placeholder="${isBn ? 'যেমন: প্রিয় ফোন নম্বর / গোপন কোড' : 'e.g. My lucky number'}" style="font-size:14px; height:42px;" />
                  <div style="font-size:10.5px; color:var(--text-muted); margin-top:4px;">
                    ${isBn ? 'ভুলে গেলে মনে করতে সাহায্য করবে' : 'Helps recall if forgotten'}
                  </div>
                </div>
              </div>

              <div id="studioBackupErrorMsg" style="color:var(--danger); font-size:12px; font-weight:700; display:none; margin-bottom:10px;"></div>

              <div class="datahub-footer-actions" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; border-top:1px solid var(--border-color); padding-top:12px;">
                <div style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:6px;">
                  <span>🛡️</span>
                  <span>${isBn ? 'ডাউনলোড হওয়া ফাইলটি (.ENC) সরাসরি পেনড্রাইভ বা গুগল ড্রাইভে নিরাপদে রাখতে পারেন।' : 'The downloaded .ENC file can be safely stored on USB flash drives or Google Drive.'}</span>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;" class="datahub-footer-actions">
                  <button type="button" class="btn btn-outline btn-sm" style="font-weight:700; display:inline-flex; align-items:center; gap:6px; min-height:40px; padding:0 16px;" onclick="App.shareEncryptedBackup()">
                    <span>📲</span> <span>${isBn ? 'শেয়ার / ডিভাইসে সেভ' : 'Share / Save to Device'}</span>
                  </button>
                  <button type="button" class="btn btn-primary btn-sm" style="background:#059669; border-color:#059669; font-weight:700; display:inline-flex; align-items:center; gap:6px; min-height:40px; padding:0 18px;" onclick="App.executeStudioBackup()">
                    <span>🔒</span> <span>${isBn ? 'এনক্রিপ্টেড ব্যাকআপ ডাউনলোড (.ENC)' : 'Download Encrypted Backup (.ENC)'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- ================= TAB 2: SMART RESTORE & DROPZONE ================= -->
          <div class="datahub-tab-panel" data-tab-content="restore" style="display:${activeTab === 'restore' ? 'block' : 'none'};">
            <!-- Modern Drag & Drop Zone with Touch Optimization -->
            <div id="restoreDropzone" 
                 class="datahub-dropzone-box"
                 ondragover="App.handleRestoreDragOver(event)" 
                 ondragleave="App.handleRestoreDragLeave(event)" 
                 ondrop="App.handleRestoreDrop(event)"
                 onclick="document.getElementById('backupFileInput').click()"
                 style="border:2px dashed var(--primary); background:rgba(15, 118, 110, 0.03); border-radius:12px; padding:32px 16px; text-align:center; cursor:pointer; margin-bottom:20px; transition:all 0.2s ease; touch-action:manipulation;">
              <input type="file" id="backupFileInput" accept=".enc,.smp" style="display:none;" onchange="App.handleBackupFileSelect(this.files[0])" />
              <div style="width:58px; height:58px; border-radius:50%; background:rgba(15, 118, 110, 0.1); color:var(--primary); display:flex; align-items:center; justify-content:center; font-size:28px; margin:0 auto 12px;">
                📥
              </div>
              <h3 style="margin:0 0 6px 0; font-size:15px; font-weight:700; color:var(--text-main);">
                ${isBn ? 'আপনার এনক্রিপ্টেড ব্যাকআপ ফাইল (.ENC) নির্বাচন করুন' : 'Select Your Encrypted Backup (.ENC) File'}
              </h3>
              <p style="margin:0 0 14px 0; font-size:12px; color:var(--text-muted);">
                ${isBn ? 'কম্পিউটার বা মোবাইলের স্টোরেজ / হোয়াটসঅ্যাপ থেকে ফাইল বেছে নিতে ট্যাপ করুন' : 'Tap to browse files from device storage, downloads or WhatsApp'}
              </p>
              <div style="display:inline-flex; align-items:center; justify-content:center; gap:8px; flex-wrap:wrap;">
                <span class="btn btn-primary btn-sm" style="font-weight:700; pointer-events:none; min-height:38px; padding:0 16px; display:inline-flex; align-items:center; gap:6px;">
                  📂 ${isBn ? 'ফাইল বেছে নিন (.ENC)' : 'Select Backup File (.ENC)'}
                </span>
                <span style="font-size:11px; color:var(--text-muted); font-weight:600;">
                  ${isBn ? '(শুধুমাত্র .ENC সমর্থিত)' : '(.ENC Only Supported)'}
                </span>
              </div>
            </div>

            <!-- Restore Guarantees & Features Showcase -->
            <div class="datahub-guarantees-grid">
              <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:8px; padding:14px;">
                <div style="font-size:22px; margin-bottom:6px;">🛡️</div>
                <h4 style="margin:0 0 4px 0; font-size:13.5px; font-weight:700; color:var(--text-main);">
                  ${isBn ? 'ডাবল-কাউন্টিং শিল্ড' : 'Double-Counting Shield'}
                </h4>
                <p style="margin:0; font-size:11.5px; color:var(--text-muted); line-height:1.4;">
                  ${isBn ? 'কাস্টমার বা ইনভয়েস রিস্টোর করার সময় স্বয়ংক্রিয়ভাবে আসল চালান লেজার সূত্র অনুযায়ী বকেয়া পুনঃগণনা করা হয়। বাকি কখনো দ্বিগুণ হবে না।' : 'Invoice & customer ledger balances are recalculated via true vouchers to prevent duplicate dues.'}
                </p>
              </div>

              <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:8px; padding:14px;">
                <div style="font-size:22px; margin-bottom:6px;">📥</div>
                <h4 style="margin:0 0 4px 0; font-size:13.5px; font-weight:700; color:var(--text-main);">
                  ${isBn ? 'প্রাক-রিস্টোর অটো সেফটি ব্যাকআপ' : 'Auto Pre-Restore Snapshot'}
                </h4>
                <p style="margin:0; font-size:11.5px; color:var(--text-muted); line-height:1.4;">
                  ${isBn ? 'রিস্টোর শুরু হওয়ার পূর্বে বর্তমান ডাটাবেজের একটি স্বয়ংক্রিয় জরুরি ব্যাকআপ নিয়ে নেওয়া হয়, ফলে কোনো ডাটা হারানোর ঝুঁকি থাকে না।' : 'Automatic safety backup downloaded before restore execution guarantees zero data loss.'}
                </p>
              </div>

              <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:8px; padding:14px;">
                <div style="font-size:22px; margin-bottom:6px;">🔍</div>
                <h4 style="margin:0 0 4px 0; font-size:13.5px; font-weight:700; color:var(--text-main);">
                  ${isBn ? 'ডিফারেনশিয়াল ইন্সপেক্টর ও প্রিভিউ' : 'Differential Inspector & Diff'}
                </h4>
                <p style="margin:0; font-size:11.5px; color:var(--text-muted); line-height:1.4;">
                  ${isBn ? 'রিস্টোর করার আগে ব্যাকআপ ফাইলের ভেতর কোন টেবিলে কতটি ডাটা আছে তা বর্তমানের সাথে তুলনা করে প্রিভিউতে দেখা যায়।' : 'Inspect record counts side-by-side and choose merge, skip, or selective replace modes.'}
                </p>
              </div>
            </div>

            <!-- Strict Security Reject Notice -->
            <div style="background:rgba(239, 68, 68, 0.05); border:1px solid rgba(239, 68, 68, 0.2); border-radius:8px; padding:12px 14px; font-size:12px; color:var(--text-main); display:flex; align-items:center; gap:10px;">
              <span style="font-size:20px; color:var(--danger); flex-shrink:0;">🚫</span>
              <div>
                <strong>${isBn ? 'সাধারণ .JSON ফাইল রিস্টোর সম্পূর্ণরূপে নিষিদ্ধ:' : 'Plain .JSON File Restores Are Strictly Blocked:'}</strong>
                <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">
                  ${isBn ? 'আপনার ব্যবসার গোপনীয়তা ও আর্থিক হিসাবের সুরক্ষায় সাধারণ আন-এনক্রিপ্টেড JSON ফাইল আপলোড বাতিল করা হয়েছে। শুধুমাত্র সফটওয়্যার থেকে পাসওয়ার্ড দিয়ে জেনারেট করা .ENC ফাইল গৃহীত হবে।' : 'Only military-grade AES-256 encrypted .ENC files are accepted to prevent tampering or data exposure.'}
                </div>
              </div>
            </div>
          </div>

          <!-- ================= TAB 3: LOCAL VAULT SNAPSHOTS ================= -->
          <div class="datahub-tab-panel" data-tab-content="vault" style="display:${activeTab === 'vault' ? 'block' : 'none'};">
            <!-- Vault Header Banner -->
            <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:16px; margin-bottom:20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
              <div>
                <h4 style="margin:0; font-size:15px; font-weight:700; color:var(--text-main); display:flex; align-items:center; gap:8px;">
                  <span>🛡️</span> <span>${isBn ? 'ব্রাউজার লোকাল ভল্ট (তাৎক্ষণিক অফলাইন স্ন্যাপশট ও রোলব্যাক)' : 'Browser Local Vault (Instant Offline Snapshots & Rollback)'}</span>
                </h4>
                <div style="font-size:12px; color:var(--text-muted); margin-top:3px; max-width:650px;">
                  ${isBn 
                    ? 'কোনো ফাইল ডাউনলোড বা আপলোড না করেই আপনার ডিভাইসের IndexedDB মেমোরিতে একাধিক রিস্টোর পয়েন্ট সংরক্ষণ থাকে। বড় হিসাব মেলানো বা টেস্ট ডাটা তৈরির পর যেকোনো সময় ১-ক্লিকে পূর্বাবস্থায় ফিরে যাওয়া যায়।' 
                    : 'Save instant database checkpoints directly in browser memory without downloading files. Roll back to any point with 1 click.'}
                </div>
              </div>
              <button class="btn btn-primary btn-sm" style="font-weight:700; display:inline-flex; align-items:center; gap:6px; min-height:40px; padding:0 16px;" onclick="App.openCreateSnapshotModal()">
                <span>➕</span> <span>${isBn ? 'নতুন স্ন্যাপশট তৈরি করুন' : 'Create New Snapshot'}</span>
              </button>
            </div>

            <!-- Snapshots List -->
            <div>
              ${vaultSnapshots.length === 0 ? `
                <div style="text-align:center; padding:40px 20px; background:var(--bg-surface); border:1px dashed var(--border-color); border-radius:10px;">
                  <div style="font-size:36px; margin-bottom:8px;">📦</div>
                  <h4 style="margin:0 0 6px 0; font-size:14px; font-weight:700; color:var(--text-main);">
                    ${isBn ? 'এখনো কোনো লোকাল স্ন্যাপশট নেওয়া হয়নি' : 'No Local Snapshots in Vault Yet'}
                  </h4>
                  <p style="margin:0 0 14px 0; font-size:12px; color:var(--text-muted);">
                    ${isBn ? 'উপরের "নতুন স্ন্যাপশট তৈরি করুন" বাটনে ক্লিক করে বর্তমান ডাটাবেজের একটি তাৎক্ষণিক রিস্টোর পয়েন্ট তৈরি করুন।' : 'Click "Create New Snapshot" above to save your first instant checkpoint.'}
                  </p>
                  <button class="btn btn-outline btn-sm" onclick="App.openCreateSnapshotModal()" style="font-weight:700; min-height:38px; padding:0 16px;">
                    🛡️ ${isBn ? 'প্রথম স্ন্যাপশট সংরক্ষণ করুন' : 'Save First Checkpoint'}
                  </button>
                </div>
              ` : `
                <div style="display:flex; flex-direction:column; gap:12px;">
                  ${vaultSnapshots.map((snap, idx) => `
                    <div class="datahub-vault-card">
                      <div style="display:flex; align-items:center; gap:12px;">
                        <div style="width:40px; height:40px; border-radius:8px; background:var(--primary-lt); color:var(--primary); display:flex; align-items:center; justify-content:center; font-size:20px; flex-shrink:0;">
                          ${snap.isAuto ? '⚙️' : '📌'}
                        </div>
                        <div>
                          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                            <strong style="font-size:14px; color:var(--text-main);">${escapeHtml(snap.label || (isBn ? 'রিস্টোর পয়েন্ট' : 'Restore Point'))}</strong>
                            <span class="badge" style="background:${snap.isAuto ? 'var(--bg-surface-alt)' : 'rgba(16, 185, 129, 0.12)'}; color:${snap.isAuto ? 'var(--text-muted)' : '#047857'}; font-size:10.5px; font-weight:700;">
                              ${snap.isAuto ? (isBn ? 'অটো-স্ন্যাপশট' : 'Auto') : (isBn ? 'ম্যানুয়াল স্ন্যাপশট' : 'Manual')}
                            </span>
                          </div>
                          <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">
                            📅 ${new Date(snap.timestamp).toLocaleString(isBn ? "bn-BD" : "en-US")} · 
                            <strong>${snap.totalRecords || 0}</strong> ${isBn ? 'টি রেকর্ড সংরক্ষিত' : 'records saved'}
                          </div>
                        </div>
                      </div>
                      <div class="datahub-vault-actions">
                        <button class="btn btn-outline btn-xs" style="font-weight:700;" onclick="App.exportVaultSnapshotAsEncryptedFile('${snap.id}')" title="${isBn ? 'এই স্ন্যাপশটটি AES-256 এনক্রিপ্টেড ফাইল হিসেবে এক্সপোর্ট করুন' : 'Export snapshot as encrypted file'}">
                          🔒 ${isBn ? 'এনক্রিপ্টেড এক্সপোর্ট (.ENC)' : 'Export Encrypted (.ENC)'}
                        </button>
                        <button class="btn btn-danger btn-xs" style="font-weight:700;" onclick="App.deleteVaultSnapshot('${snap.id}')" title="${isBn ? 'স্ন্যাপশট মুছে ফেলুন' : 'Delete snapshot'}">
                          🗑️ ${isBn ? 'মুছুন' : 'Delete'}
                        </button>
                        <button class="btn btn-primary btn-xs btn-rollback" style="font-weight:700; background:var(--primary); border-color:var(--primary);" onclick="App.rollbackToVaultSnapshot('${snap.id}')" title="${isBn ? 'ডাটাবেজ পূর্বাবস্থায় ফিরিয়ে নিন' : 'Rollback to this point'}">
                          🔄 ${isBn ? 'এখানে রোলব্যাক করুন' : 'Rollback Here'}
                        </button>
                      </div>
                    </div>
                  `).join("")}
                </div>
              `}
            </div>
          </div>

          <!-- ================= TAB 4: 5-TIER SAFE RESET ================= -->
          <div class="datahub-tab-panel" data-tab-content="reset" style="display:${activeTab === 'reset' ? 'block' : 'none'};">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
              <div>
                <h4 style="margin:0; font-size:15px; font-weight:700; color:var(--text-main); display:flex; align-items:center; gap:8px;">
                  <span>🛡️</span> <span>${isBn ? '৫-স্তরের নিরাপদ কাস্টম রিসেট সেন্টার' : '5-Tier Granular Safe Reset Center'}</span>
                </h4>
                <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
                  ${isBn ? 'অটোমেটিক ইমার্জেন্সি সেফটি স্ন্যাপশট গ্যারান্টিসহ যেকোনো নির্দিষ্ট হিসাব নিরাপদে পরিষ্কার করুন।' : 'Safe selective resets with automatic emergency pre-action snapshot guarantee.'}
                </div>
              </div>
              <span style="font-size:11.5px; color:#166534; background:#dcfce7; padding:4px 10px; border-radius:12px; font-weight:700;">
                ✓ ${isBn ? 'প্রি-রিসেট সেফগার্ড ব্যাকআপ সক্রিয়' : 'Pre-Reset Safeguard Active'}
              </span>
            </div>

            <div class="datahub-reset-grid">
              <!-- Tier 1 -->
              <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:8px; padding:16px; border-top:3px solid var(--primary); display:flex; flex-direction:column; justify-content:space-between;">
                <div>
                  <div style="font-weight:700; font-size:14px; margin-bottom:6px; color:var(--primary);">
                    🛒 ${isBn ? '১. শুধু ডেমো/টেস্টিং লেনদেন রিসেট' : '1. Wipe Transactions Only'}
                  </div>
                  <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:12px; line-height:1.5;">
                    <strong>${isBn ? 'মুছবে:' : 'Deletes:'}</strong> ${isBn ? 'বিক্রয়, ইনভয়েস, ক্রয়, খরচ, আয় ও ক্যাশ রেকর্ড।' : 'Sales, invoices, purchases, expenses & cash.'}<br/>
                    <strong style="color:#16a34a;">${isBn ? 'অক্ষত থাকবে:' : 'Kept Safe:'}</strong> ${isBn ? 'সকল পণ্য, স্টক সংখ্যা, ক্যাটাগরি ও কাস্টমার তালিকা।' : 'All products, stock counts, categories & customer list.'}
                  </div>
                </div>
                <button class="btn btn-outline btn-xs btn-block" style="font-weight:700; min-height:38px;" onclick="App.openGranularResetModal('transactions')">
                  ${isBn ? 'লেনদেন রিসেট করুন' : 'Reset Transactions'}
                </button>
              </div>

              <!-- Tier 2 -->
              <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:8px; padding:16px; border-top:3px solid #eab308; display:flex; flex-direction:column; justify-content:space-between;">
                <div>
                  <div style="font-weight:700; font-size:14px; margin-bottom:6px; color:#a16207;">
                    📦 ${isBn ? '২. ইনভেন্টরি স্টক সংখ্যা শূন্যকরণ' : '2. Zero-out Stock Quantities'}
                  </div>
                  <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:12px; line-height:1.5;">
                    <strong>${isBn ? 'কাজ:' : 'Action:'}</strong> ${isBn ? 'ফিজিক্যাল অডিটের পর নতুন কাউন্টের জন্য সকল পণ্যের স্টক 0 হবে।' : 'Sets stock quantity of all products to 0.'}<br/>
                    <strong style="color:#16a34a;">${isBn ? 'অক্ষত থাকবে:' : 'Kept Safe:'}</strong> ${isBn ? 'পণ্যের নাম, বারকোড, কেনা দাম ও বিক্রয় মূল্য।' : 'Product names, barcodes, purchase & sale prices.'}
                  </div>
                </div>
                <button class="btn btn-outline btn-xs btn-block" style="font-weight:700; min-height:38px;" onclick="App.openGranularResetModal('stock')">
                  ${isBn ? 'স্টক ০ করুন' : 'Zero Stock'}
                </button>
              </div>

              <!-- Tier 3 -->
              <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:8px; padding:16px; border-top:3px solid #10b981; display:flex; flex-direction:column; justify-content:space-between;">
                <div>
                  <div style="font-weight:700; font-size:14px; margin-bottom:6px; color:#047857;">
                    📒 ${isBn ? '৩. বাকি খাতা নবায়ন (হালখাতা)' : '3. Zero-out Due Balances'}
                  </div>
                  <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:12px; line-height:1.5;">
                    <strong>${isBn ? 'কাজ:' : 'Action:'}</strong> ${isBn ? 'কাস্টমার ও সাপ্লায়ারদের বর্তমান বাকি ০ হিসেবে সেট হবে।' : 'Resets all customer & supplier due balances to 0.'}<br/>
                    <strong style="color:#16a34a;">${isBn ? 'অক্ষত থাকবে:' : 'Kept Safe:'}</strong> ${isBn ? 'কাস্টমার/সাপ্লায়ার প্রোফাইল ও অতীতের বিক্রয় মেমো।' : 'Profiles, contact numbers and invoice history.'}
                  </div>
                </div>
                <button class="btn btn-outline btn-xs btn-block" style="font-weight:700; min-height:38px;" onclick="App.openGranularResetModal('dues')">
                  ${isBn ? 'বাকি খাতা শূন্য করুন' : 'Reset Dues'}
                </button>
              </div>

              <!-- Tier 4 -->
              <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:8px; padding:16px; border-top:3px solid #6b7280; display:flex; flex-direction:column; justify-content:space-between;">
                <div>
                  <div style="font-weight:700; font-size:14px; margin-bottom:6px; color:#374151;">
                    🧹 ${isBn ? '৪. সিস্টেম ক্যাশ ও ট্র্যাশ ক্লিয়ার' : '4. Clear Trash & Optimize'}
                  </div>
                  <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:12px; line-height:1.5;">
                    <strong>${isBn ? 'কাজ:' : 'Action:'}</strong> ${isBn ? 'অডিট লগ এবং রিসাইকেল বিনের মুছে ফেলা ফাইল চিরতরে ক্লিয়ার করবে।' : 'Purges recycle bin deleted records and old audit trails.'}<br/>
                    <strong style="color:#16a34a;">${isBn ? 'অক্ষত থাকবে:' : 'Kept Safe:'}</strong> ${isBn ? 'কোনো হিসাব বা প্রোডাক্ট মুছবে না, সফটওয়্যার ফাস্ট হবে।' : 'No actual business records deleted; speeds up app.'}
                  </div>
                </div>
                <button class="btn btn-outline btn-xs btn-block" style="font-weight:700; min-height:38px;" onclick="App.openGranularResetModal('optimization')">
                  ${isBn ? 'ট্র্যাশ ক্লিয়ার করুন' : 'Optimize System'}
                </button>
              </div>

              <!-- Tier 5 -->
              <div class="tier-full" style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:8px; padding:16px; border-top:3px solid #ef4444; display:flex; flex-direction:column; justify-content:space-between;">
                <div>
                  <div style="font-weight:700; font-size:14px; margin-bottom:6px; color:#b91c1c;">
                    💣 ${isBn ? '৫. সম্পূর্ণ ফ্যাক্টরি রিসেট (কমপ্লিট ডাটাবেজ ওয়াইপ)' : '5. Full Factory Reset (Complete Database Wipe)'}
                  </div>
                  <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:12px; line-height:1.5;">
                    <strong>${isBn ? 'সতর্কতা:' : 'Warning:'}</strong> ${isBn ? 'সমস্ত ডাটাবেজ খালি করে সম্পূর্ণ নতুন অ্যাপ্লিকেশনের মতো রিসেট করবে।' : 'Completely wipes all tables back to clean fresh state.'}<br/>
                    <span style="color:#b91c1c; font-weight:600;">(${isBn ? 'কার্যকর হওয়ার আগে স্বয়ংক্রিয়ভাবে একটি ইমার্জেন্সি সেফটি ব্যাকআপ ফাইল ডাউনলোড হয়ে যাবে' : 'Automatic emergency safety snapshot downloaded before wipe'})</span>
                  </div>
                </div>
                <button class="btn btn-danger btn-xs btn-block" style="font-weight:700; min-height:40px;" onclick="App.openGranularResetModal('factory')">
                  ⚠️ ${isBn ? 'সম্পূর্ণ ফ্যাক্টরি রিসেট করুন' : 'Execute Full Factory Reset'}
                </button>
              </div>
            </div>
          </div>

          <!-- ================= TAB 5: DATABASE HEALTH & INTEGRITY ================= -->
          <div class="datahub-tab-panel" data-tab-content="health" style="display:${activeTab === 'health' ? 'block' : 'none'};">
            <!-- Health Monitor Top Stats -->
            <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:16px; margin-bottom:20px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
                <div style="display:flex; align-items:center; gap:8px;">
                  <span style="font-size:22px;">📊</span>
                  <div>
                    <h4 style="margin:0; font-size:15px; font-weight:700; color:var(--text-main);">
                      ${isBn ? 'ডাটাবেজ লাইভ স্টেটাস ও টেবিল সামারি' : 'Database Live Status & Store Summary'}
                    </h4>
                    <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">
                      ${isBn ? `ব্রাউজার মেমোরিতে সরাসরি সংরক্ষিত ${STORES.length}টি মূল টেবিলের রেকর্ড সংখ্যা` : `IndexedDB live storage record counts across all ${STORES.length} tables`}
                    </div>
                  </div>
                </div>
                <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                  <button type="button" class="btn btn-outline btn-xs" style="font-weight:700; min-height:34px; padding:0 12px;" onclick="App.navigate('backup_restore')">
                    🔄 ${isBn ? 'রিফ্রেশ কাউন্টার' : 'Refresh Counts'}
                  </button>
                  <button type="button" class="btn btn-primary btn-xs" style="font-weight:700; min-height:34px; padding:0 14px;" onclick="App.runManualReconcileUI()">
                    ⚖️ ${isBn ? 'অটো-রিকনসাইল ও অডিট সিঙ্ক' : 'Auto-Reconcile Ledgers'}
                  </button>
                </div>
              </div>

              <!-- 27 Store Counts Grid -->
              <div class="datahub-health-grid">
                ${Object.entries(counts).map(([store, count]) => `
                  <div style="background:var(--bg-surface); border:1px solid var(--border-color); padding:8px 12px; border-radius:6px; display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size:12px; font-weight:600; color:var(--text-main);">${store}</span>
                    <span class="stat-badge bg-primary-lt c-primary" style="font-size:11.5px; font-weight:700;">${count}</span>
                  </div>
                `).join("")}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Initialize global tab switcher helper
    window.switchDataHubTab = function(tabName) {
      window.App._dataHubActiveTab = tabName;
      document.querySelectorAll(".datahub-tab-btn").forEach(b => {
        const isActive = b.getAttribute("data-tab") === tabName;
        if (isActive) {
          b.classList.add("active");
        } else {
          b.classList.remove("active");
        }
      });
      document.querySelectorAll(".datahub-tab-panel").forEach(p => {
        p.style.display = p.getAttribute("data-tab-content") === tabName ? "block" : "none";
      });
    };
  }
  
  // VIEW 20: SETTINGS
  // VIEW 20: OPTIMIZED SEGMENTED SETTINGS CENTER
  
  // VIEW 20: SHOP SETTINGS & SYSTEM CONFIGURATION
  async function renderSettings(container) {
    const s = window.App.settings || {};
    const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
    const isBn = (lang === "bn");

    // Attach switchSettingsTab handler to App
    window.App.switchSettingsTab = function(tabOrTabs) {
      const tabs = ['shop', 'receipt', 'sales', 'security', 'database', 'font', 'modules'];
      const selectedList = Array.isArray(tabOrTabs)
        ? tabOrTabs.filter(x => tabs.includes(x))
        : (tabs.includes(tabOrTabs) ? [tabOrTabs] : ['shop']);
      const finalSelected = selectedList.length > 0 ? selectedList : ['shop'];
      tabs.forEach(t => {
        const panel = document.getElementById('settingsTabPanel_' + t);
        if (panel) {
          panel.style.display = finalSelected.includes(t) ? 'block' : 'none';
          if (finalSelected.length > 1 && finalSelected.includes(t)) {
            panel.style.marginBottom = '18px';
            panel.style.paddingBottom = '14px';
            panel.style.borderBottom = '1px dashed var(--border-color)';
          } else {
            panel.style.marginBottom = '';
            panel.style.paddingBottom = '';
            panel.style.borderBottom = '';
          }
        }
      });
      window.App._activeSettingsTabs = finalSelected;
      window.App._activeSettingsTab = finalSelected[0];
      document.querySelectorAll('[data-settings-tab]').forEach(btn => {
        const isAct = finalSelected.includes(btn.getAttribute('data-settings-tab'));
        btn.classList.toggle('active', isAct);
        btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
      });
      if (finalSelected.includes('font')) {
        if (typeof window.App.preloadFontCatalogPreviews === 'function') {
          window.App.preloadFontCatalogPreviews();
        }
        if (typeof window.App.updateFontPreviewUI === 'function') {
          window.App.updateFontPreviewUI();
        }
      }
      if (finalSelected.includes('database')) {
        if (typeof window.App.refreshStorageHealthUI === 'function') {
          void window.App.refreshStorageHealthUI();
        }
        if (typeof window.App.refreshServerDashboardUI === 'function') {
          void window.App.refreshServerDashboardUI();
        }
      }
      if (finalSelected.includes('modules') && typeof window.App.updateModulesSettingsUI === 'function') {
        window.App.updateModulesSettingsUI();
      }
    };

    const fontCatalog = (typeof window.App.getFontCatalog === 'function')
      ? window.App.getFontCatalog()
      : { english: [], bengali: [], scales: [] };
    const fontPrefs = (typeof window.App.getEffectiveFontPrefs === 'function')
      ? window.App.getEffectiveFontPrefs()
      : { englishFont: s.englishFont || 'Plus Jakarta Sans', bengaliFont: s.bengaliFont || 'Hind Siliguri', fontScale: parseFloat(s.fontScale) || 1 };
    const accentCatalog = (typeof window.App.getAccentThemeCatalog === 'function')
      ? window.App.getAccentThemeCatalog()
      : [];
    const curAccentTheme = (typeof window.App.getEffectiveAccentTheme === 'function')
      ? window.App.getEffectiveAccentTheme()
      : (s.accentTheme || 'blue');
    const curAccentEntry = accentCatalog.find(a => a.id === curAccentTheme) || accentCatalog[0] || { id: 'blue', nameEn: 'Ocean Blue', nameBn: 'ওশান ব্লু' };
    const curColorMode = (window.App.theme || document.documentElement.getAttribute('data-theme') || 'light');
    const curEnFont = fontPrefs.englishFont;
    const curBnFont = fontPrefs.bengaliFont;
    const curScale = fontPrefs.fontScale;
    const previewShopName = escapeHtml(s.shopName || (isBn ? 'বিসমিল্লাহ জেনারেল স্টোর' : 'Bismillah General Store'));
    const previewShopAddress = escapeHtml(s.shopAddress || (isBn ? 'মেইন বাজার রোড, সিলেট' : 'Main Bazar Road, Sylhet'));
    const previewShopPhone = escapeHtml(s.shopPhone || '017XXXXXXXX');
    const previewCurrency = escapeHtml(s.currency || '৳');
    const previewFooter = escapeHtml(s.invoiceFooterNotes || (isBn ? 'আমাদের সাথে কেনাকাটার জন্য ধন্যবাদ' : 'Thank you for shopping with us'));

    container.innerHTML = `
      <div class="card" style="border-radius:8px; border:1px solid var(--border-color); overflow:hidden;">
        <!-- Card Header -->
        <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; border-bottom:1px solid var(--border-color); padding:16px 20px; background:var(--bg-surface-alt);">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.goBack('dashboard')" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; height:36px; padding:0 14px; border-radius:8px;" title="${_txt('Back to previous page', 'পূর্ববর্তী পেজে ফিরে যান')}">
              <span>⬅️</span> <span>${_txt("Back", "পেছনে")}</span>
            </button>
            <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px; font-size:18px; font-weight:700; color:var(--text-main);">
              <span>⚙️</span>
              <span>${isBn ? 'দোকানের সার্বিক সেটিংস ও কনফিগারেশন' : 'Shop Settings & System Configuration'}</span>
            </h2>
          </div>
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" onclick="App.saveSettings()" style="font-weight:700; padding:8px 20px; border-radius:8px; height:40px; display:inline-flex; align-items:center; gap:8px;">
              <span>💾</span> <span>${_txt("Save All Settings", "পরিবর্তনসমূহ সেভ করুন")}</span>
            </button>
          </div>
        </div>

        <!-- Horizontal Settings Section Tabs -->
        <div style="padding:12px 16px; background:var(--bg-surface-alt); border-bottom:1px solid var(--border-color);">
          ${(() => {
            const activeSettingsTab = window.App._activeSettingsTab || 'shop';
            return window.App.buildTabsHtml({
              ariaLabel: isBn ? 'সেটিংস বিভাগসমূহ' : 'Settings Sections',
              active: activeSettingsTab,
              onSelectExpr: 'App.switchSettingsTab',
              dataAttr: 'data-settings-tab',
              items: [
                { value: 'shop', icon: '🏪', label: isBn ? 'দোকানের প্রোফাইল' : 'Shop Profile' },
                { value: 'receipt', icon: '🖨️', label: isBn ? 'রসিদ ও প্রিন্টার' : 'Receipt & Printer' },
                { value: 'sales', icon: '⚖️', label: isBn ? 'বিক্রি ও ইনভেন্টরি নীতি' : 'Sales & Stock Rules' },
                { value: 'modules', icon: '🧩', label: isBn ? 'মডিউল ও সহজ মোড' : 'Modules & Modes' },
                { value: 'security', icon: '🔒', label: isBn ? 'সিকিউরিটি ও অটো-লক' : 'Security & Auto-Lock' },
                { value: 'database', icon: '🗄️', label: isBn ? 'ডাটাবেজ ও স্টোরেজ' : 'Database Storage' },
                { value: 'font', icon: '🎨', label: isBn ? 'থিম, ফন্ট ও ডিসপ্লে' : 'Theme & Font' },
              ]
            });
          })()}
        </div>

        <!-- Form wrapping all inputs across panels -->
        <form id="settingsForm" onsubmit="event.preventDefault(); App.saveSettings();" style="padding:20px;">

          <!-- PANEL 1: SHOP PROFILE -->
          <div id="settingsTabPanel_shop" style="display:block;">
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap:18px;">
              <!-- Basic Info -->
              <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:12px; padding:18px;">
                <h3 style="font-size:15px; font-weight:700; border-bottom:1px solid var(--border-color); padding-bottom:10px; margin-top:0; margin-bottom:14px; display:flex; align-items:center; gap:8px; color:var(--primary);">
                  <span>🏪</span> <span>${isBn ? 'দোকানের মূল পরিচিতি' : 'General Shop Information'}</span>
                </h3>
                <div class="form-group" style="margin-bottom:12px;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${t("shop_name")} <span style="color:var(--danger);">*</span></label>
                  <input type="text" id="settingShopName" class="form-control" value="${escapeHtml(s.shopName || '')}" placeholder="${_txt('e.g. Bhai Bhai Store', 'যেমন: ভাই ভাই স্টোর / মেসার্স করিম এন্টারপ্রাইজ')}" required />
                </div>
                <div class="form-group" style="margin-bottom:12px;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${_txt("Shop Mobile Number:", "দোকানের মোবাইল নম্বর:")}</label>
                  <input type="text" id="settingShopPhone" class="form-control" value="${escapeHtml(s.shopPhone || '')}" placeholder="01XXXXXXXXX" />
                </div>
                <div class="form-group" style="margin-bottom:12px;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${_txt("Shop Address:", "দোকানের পূর্ণাঙ্গ ঠিকানা:")}</label>
                  <textarea id="settingShopAddress" class="form-control" style="height:70px; resize:vertical;" placeholder="${_txt('e.g. Bazar Road, Kanaighat, Sylhet', 'যেমন: বাজার রোড, কানাইঘাট, সিলেট')}">${escapeHtml(s.shopAddress || '')}</textarea>
                </div>
                <div class="form-group" style="margin-bottom:0;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${_txt("Email Address (Optional):", "দোকানের ইমেইল (যদি থাকে):")}</label>
                  <input type="email" id="settingShopEmail" class="form-control" value="${escapeHtml(s.shopEmail || '')}" placeholder="shop@example.com" />
                </div>
              </div>

              <!-- Brand Notes & Headers -->
              <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:12px; padding:18px;">
                <h3 style="font-size:15px; font-weight:700; border-bottom:1px solid var(--border-color); padding-bottom:10px; margin-top:0; margin-bottom:14px; display:flex; align-items:center; gap:8px; color:var(--primary);">
                  <span>📝</span> <span>${isBn ? 'ব্র্যান্ডিং ও রসিদ হেডার-ফুটার টেক্সট' : 'Branding & Receipt Texts'}</span>
                </h3>
                <div class="form-group" style="margin-bottom:14px;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${_txt("Top Header Note (Above shop name):", "উপরের হেডার নোট (দোকানের নামের ওপর প্রিকাস্ট টেক্সট):")}</label>
                  <input type="text" id="settingHeaderNote" class="form-control" value="${escapeHtml(s.headerNote || '')}" placeholder="${_txt('e.g. Bismillahir Rahmanir Rahim', 'যেমন: বিসমিল্লাহির রহমানির রহিম / স্বাগতম')}" />
                  <div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">${_txt("Appears at the very top of printed sales memos and invoices", "প্রিন্ট হওয়া সকল মেমো ও চালানের একদম ওপরে ভেসে উঠবে")}</div>
                </div>
                <div class="form-group" style="margin-bottom:0;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${_txt("Invoice Footer Notes (Bottom thank you text):", "রসিদের নিচের মন্তব্য / ফুটার নোট:")}</label>
                  <input type="text" id="settingInvoiceFooter" class="form-control" value="${escapeHtml(s.invoiceFooterNotes || '')}" placeholder="${_txt('e.g. Goods sold are not returnable. Thanks', 'যেমন: বিক্রিত মাল ফেরত নেওয়া হয় না, ধন্যবাদ')}" />
                  <div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">${_txt("Appears at the bottom of customer receipts", "গ্রাহকের রসিদের একদম নিচে ধন্যবাদবার্তা ও নীতিবাক্য")}</div>
                </div>
              </div>
            </div>
          </div>

          <!-- PANEL 2: RECEIPT & PRINTER -->
          <div id="settingsTabPanel_receipt" style="display:none;">
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap:18px;">
              <!-- Printer Setup -->
              <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:12px; padding:18px;">
                <h3 style="font-size:15px; font-weight:700; border-bottom:1px solid var(--border-color); padding-bottom:10px; margin-top:0; margin-bottom:14px; display:flex; align-items:center; gap:8px; color:var(--primary);">
                  <span>🖨️</span> <span>${isBn ? 'প্রিন্টার ও চালান ফরম্যাটিং' : 'Printer & Invoice Format'}</span>
                </h3>
                <div class="form-group" style="margin-bottom:14px;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${_txt("Invoice Printer Paper Size:", "ইনভয়েস প্রিন্টার সাইজ ও কাগজের মাপ:")}</label>
                  <select id="settingPrinterType" class="form-control" style="font-weight:700; height:42px;">
                    <option value="thermal-80" ${(window.App?.normalizePrintFormat ? window.App.normalizePrintFormat(s.printerType) : s.printerType) === 'thermal-80' || s.printerType === 'thermal' ? 'selected' : ''}>🧾 ${_txt("80mm POS Thermal Receipt (3 inch)", "৮০ মিমি থার্মাল পিওএস রসিদ (৩ ইঞ্চি)")}</option>
                    <option value="thermal-58" ${(window.App?.normalizePrintFormat ? window.App.normalizePrintFormat(s.printerType) : s.printerType) === 'thermal-58' || s.printerType === '58mm' ? 'selected' : ''}>🧾 ${_txt("58mm Mini POS Thermal Receipt (2 inch)", "৫৮ মিমি মিনি থার্মাল রসিদ (২ ইঞ্চি)")}</option>
                    <option value="a4" ${(window.App?.normalizePrintFormat ? window.App.normalizePrintFormat(s.printerType) : s.printerType) === 'a4' ? 'selected' : ''}>📄 ${_txt("A4 Standard Paper", "এ৪ (A4) স্ট্যান্ডার্ড পেপার চালান")}</option>
                    <option value="a5" ${(window.App?.normalizePrintFormat ? window.App.normalizePrintFormat(s.printerType) : s.printerType) === 'a5' ? 'selected' : ''}>📑 ${_txt("A5 Half-Page Memo", "এ৫ (A5) হাফ-পেজ মেমো চালান")}</option>
                    <option value="legal" ${(window.App?.normalizePrintFormat ? window.App.normalizePrintFormat(s.printerType) : s.printerType) === 'legal' ? 'selected' : ''}>📜 ${_txt("Legal Long Paper", "লিগ্যাল (Legal) লং পেপার")}</option>
                  </select>
                </div>
                <div class="form-group" style="margin-bottom:14px;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${_txt("Invoice Custom Prefix:", "ইনভয়েস নম্বর প্রিফিক্স:")}</label>
                  <input type="text" id="settingInvoicePrefix" class="form-control" value="${escapeHtml(s.invoicePrefix || 'INV-')}" placeholder="e.g. INV-" />
                  <div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">${_txt("Custom prefix added before generated invoice numbers", "যেমন: INV-1001, MEMO-2026 ইত্যাদি")}</div>
                </div>
                <button type="button" class="btn btn-outline btn-block" style="margin-top:10px; font-weight:700; border-color:var(--primary); color:var(--primary); height:42px; border-radius:8px;" onclick="App.openReceiptPreviewModal()">
                  👁️ ${_txt("Live Receipt Preview & Test Print", "রসিদের লাইভ নমুনাপ্রদর্শনী ও টেস্ট প্রিন্ট")}
                </button>
              </div>

              <!-- Security Codes & Verification -->
              <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:12px; padding:18px;">
                <h3 style="font-size:15px; font-weight:700; border-bottom:1px solid var(--border-color); padding-bottom:10px; margin-top:0; margin-bottom:14px; display:flex; align-items:center; gap:8px; color:var(--primary);">
                  <span>📲</span> <span>${isBn ? 'রসিদে কিউআর (QR) কোড ও বারকোড' : 'QR Code & Barcode Security'}</span>
                </h3>
                <div class="form-group" style="margin-bottom:14px;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${_txt("Receipt Barcode / QR Code Display Mode:", "রসিদে কিউআর (QR) কোড ও বারকোড প্রদর্শন মোড:")}</label>
                  <select id="settingReceiptCodeMode" class="form-control" style="font-weight:700; height:42px;">
                    <option value="qr_only" ${(s.receiptCodeMode || 'qr_only') === 'qr_only' ? 'selected' : ''}>📱 ${_txt("QR Code Only (Includes Invoice No, Date & Total)", "শুধুমাত্র কিউআর (QR) কোড (ইনভয়েস নং, তারিখ ও টাকা)")}</option>
                    <option value="both" ${s.receiptCodeMode === 'both' ? 'selected' : ''}>📲 ${_txt("Both QR Code & Barcode", "উভয়ই (কিউআর কোড এবং বারকোড দুটিই)")}</option>
                    <option value="barcode_only" ${s.receiptCodeMode === 'barcode_only' ? 'selected' : ''}>📊 ${_txt("Barcode Only", "শুধুমাত্র বারকোড")}</option>
                    <option value="none" ${s.receiptCodeMode === 'none' ? 'selected' : ''}>🚫 ${_txt("None (Disable Codes)", "কোনোটিই নয় (বন্ধ রাখুন)")}</option>
                  </select>
                </div>
                <div style="display:flex; align-items:center; justify-content:space-between; background:var(--bg-surface-alt); padding:12px 14px; border-radius:8px; border:1px solid var(--border-color);">
                  <div>
                    <div style="font-weight:700; font-size:13px;">📲 ${_txt("Print Verification Block", "রসিদে স্বয়ংক্রিয় ভেরিফিকেশন ব্লক")}</div>
                    <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">${_txt("Includes invoice no, total & shop contact for verification", "মোবাইল ক্যামেরা স্ক্যানে কাস্টমার বিল যাচাই সহজ করে")}</div>
                  </div>
                  <input type="checkbox" id="settingShowQrCode" style="width:20px; height:20px; cursor:pointer;" ${s.showQrCode !== false ? 'checked' : ''} />
                </div>
              </div>

              <!-- Custom Invoice Theme, Watermark, PAID/DUE Rubber Stamp Seal & Return Policy -->
              <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:12px; padding:18px; grid-column: 1 / -1;">
                <h3 style="font-size:15px; font-weight:700; border-bottom:1px solid var(--border-color); padding-bottom:10px; margin-top:0; margin-bottom:14px; display:flex; align-items:center; gap:8px; color:var(--primary);">
                  <span>🎨</span> <span>${isBn ? 'কাস্টম ইনভয়েস থিম, ওয়াটারমার্ক, পেইড/ডিউ স্ট্যাম্প সিল ও রিটার্ন পলিসি' : 'Custom Invoice Theme, Watermark, Stamp Seal & Return Policy'}</span>
                </h3>
                <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:14px;">
                  <div class="form-group" style="margin-bottom:0;">
                    <label class="form-label" style="font-weight:700; font-size:13px;">🎨 ${isBn ? 'এ৪/এ৫ ইনভয়েস থিম কালার (Theme Accent Color):' : 'A4/A5 Invoice Theme Color:'}</label>
                    <select id="settingInvoiceThemeColor" class="form-control" style="font-weight:700; height:42px;">
                      <option value="#0f172a" ${(s.invoiceThemeColor || '#0f172a') === '#0f172a' ? 'selected' : ''}>⬛ ${isBn ? 'ক্লাসিক স্লেট ব্ল্যাক (Classic Slate)' : 'Classic Slate (#0f172a)'}</option>
                      <option value="#1d4ed8" ${s.invoiceThemeColor === '#1d4ed8' ? 'selected' : ''}>🟦 ${isBn ? 'রয়্যাল কর্পোরেট ব্লু (Royal Blue)' : 'Royal Corporate Blue (#1d4ed8)'}</option>
                      <option value="#047857" ${s.invoiceThemeColor === '#047857' ? 'selected' : ''}>🟩 ${isBn ? 'ইসলামিক এমেরাল্ড গ্রিন (Emerald Green)' : 'Emerald Green (#047857)'}</option>
                      <option value="#b91c1c" ${s.invoiceThemeColor === '#b91c1c' ? 'selected' : ''}>🟥 ${isBn ? 'ক্রিমসন রেড (Crimson Red)' : 'Crimson Red (#b91c1c)'}</option>
                      <option value="#6d28d9" ${s.invoiceThemeColor === '#6d28d9' ? 'selected' : ''}>🟪 ${isBn ? 'রয়্যাল পার্পল (Royal Purple)' : 'Royal Purple (#6d28d9)'}</option>
                      <option value="#0e7490" ${s.invoiceThemeColor === '#0e7490' ? 'selected' : ''}>🌊 ${isBn ? 'ওশান টিল (Ocean Teal)' : 'Ocean Teal (#0e7490)'}</option>
                    </select>
                  </div>

                  <div class="form-group" style="margin-bottom:0;">
                    <label class="form-label" style="font-weight:700; font-size:13px;">💧 ${isBn ? 'ইনভয়েস ব্যাকগ্রাউন্ড ওয়াটারমার্ক মোড:' : 'Invoice Background Watermark Mode:'}</label>
                    <select id="settingInvoiceWatermarkMode" class="form-control" style="font-weight:700; height:42px;">
                      <option value="shop_name" ${(s.invoiceWatermarkMode || 'shop_name') === 'shop_name' ? 'selected' : ''}>🏪 ${isBn ? 'দোকানের নাম (Shop Name Watermark)' : 'Shop Name Watermark'}</option>
                      <option value="status" ${s.invoiceWatermarkMode === 'status' ? 'selected' : ''}>🔖 ${isBn ? 'পেমেন্ট স্ট্যাটাস (PAID / DUE Watermark)' : 'Payment Status (PAID / DUE)'}</option>
                      <option value="custom" ${s.invoiceWatermarkMode === 'custom' ? 'selected' : ''}>✍️ ${isBn ? 'কাস্টম ওয়াটারমার্ক টেক্সট (Custom Text)' : 'Custom Watermark Text'}</option>
                      <option value="none" ${s.invoiceWatermarkMode === 'none' ? 'selected' : ''}>🚫 ${isBn ? 'ওয়াটারমার্ক বন্ধ (No Watermark)' : 'Disable Watermark'}</option>
                    </select>
                  </div>

                  <div class="form-group" style="margin-bottom:0;">
                    <label class="form-label" style="font-weight:700; font-size:13px;">✍️ ${isBn ? 'কাস্টম ওয়াটারমার্ক টেক্সট / স্লোগান:' : 'Custom Watermark Text:'}</label>
                    <input type="text" id="settingInvoiceWatermarkText" class="form-control" style="height:42px;" value="${escapeHtml(s.invoiceWatermarkText || '')}" placeholder="${isBn ? 'যেমন: ORIGINAL COPY / ১০০% খাঁটি পণ্য' : 'e.g. ORIGINAL INVOICE'}" />
                  </div>

                  <div class="form-group" style="margin-bottom:0;">
                    <label class="form-label" style="font-weight:700; font-size:13px;">🖼️ ${isBn ? 'দোকানের লোগো URL / Image Link (ঐচ্ছিক):' : 'Shop Logo Image URL (Optional):'}</label>
                    <input type="text" id="settingShopLogoUrl" class="form-control" style="height:42px;" value="${escapeHtml(s.shopLogoUrl || s.shopLogo || '')}" placeholder="${isBn ? 'https://... অথবা খালি রাখলে অটো মনোগ্রাম ব্যাজ বসবে' : 'https://... or leave blank for auto monogram'}" />
                  </div>
                </div>

                <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:14px; margin-top:14px; align-items:start;">
                  <div style="display:flex; align-items:center; justify-content:space-between; background:var(--bg-surface-alt); padding:12px 14px; border-radius:8px; border:1px solid var(--border-color);">
                    <div>
                      <div style="font-weight:700; font-size:13px;">💮 ${isBn ? 'অটোমেটিক PAID / DUE রাবার স্ট্যাম্প সিল' : 'Automatic PAID / DUE Rubber Stamp Seal'}</div>
                      <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">${isBn ? 'বিল পরিশোধ হলে সবুজ PAID এবং বকেয়া থাকলে লাল DUE সিল স্বয়ংক্রিয়ভাবে বসবে' : 'Automatically stamps rotated PAID / PARTIAL / DUE seal on invoices'}</div>
                    </div>
                    <input type="checkbox" id="settingShowPaidStamp" style="width:20px; height:20px; cursor:pointer; flex-shrink:0;" ${s.showPaidStamp !== false ? 'checked' : ''} />
                  </div>

                  <div class="form-group" style="margin-bottom:0;">
                    <label class="form-label" style="font-weight:700; font-size:13px;">📜 ${isBn ? 'কাস্টম রিটার্ন ও ওয়ারেন্টি পলিসি (প্রতি লাইনে ১টি শর্ত):' : 'Custom Return & Warranty Policy (1 per line):'}</label>
                    <textarea id="settingInvoiceTerms" class="form-control" rows="2" placeholder="${isBn ? 'যেমন:\n১. বিক্রিত পণ্য ক্রয়ের ৭ দিনের মধ্যে ক্যাশ মেমোসহ পরিবর্তনযোগ্য।\n২. ইলেকট্রনিক ও খোলা পণ্যে কোনো ওয়ারেন্টি প্রযোজ্য নয়।' : 'e.g.\n1. Goods returnable within 7 days with original invoice.\n2. No warranty on damaged or unsealed items.'}">${escapeHtml(s.invoiceTerms || '')}</textarea>
                  </div>
                </div>

                <!-- Direct USB, Bluetooth, Serial, LAN & Android Thermal Printer Setup inside Invoice & Print Settings -->
                <div id="settingsThermalPrinterBox" style="margin-top:16px; padding:14px 16px; border-radius:10px; border:1px solid rgba(15, 118, 110, 0.28); background:rgba(15, 118, 110, 0.04);">
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
                    <div>
                      <div style="font-weight:700; font-size:14px; color:var(--primary); display:flex; align-items:center; gap:6px;">
                        <span>${isBn ? 'ডিরেক্ট USB, Bluetooth, Serial ও LAN থার্মাল প্রিন্টার (ESC/POS)' : 'Direct USB, Bluetooth, Serial & LAN Thermal Printer (ESC/POS)'}</span>
                      </div>
                      <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">
                        ${isBn ? 'ব্রাউজারের প্রিন্ট ডায়ালগ ছাড়াই USB, Bluetooth, Serial/COM, Wi-Fi/LAN (9100) বা Android APK দিয়ে ৫৮/৮০ মিমি বাংলা, লোগো ও QR রসিদ প্রিন্ট করুন।' : 'Print 58mm/80mm receipts with Bengali text, logo & QR directly via USB, Bluetooth, Serial/COM, LAN (9100), or Android APK.'}
                      </div>
                    </div>
                    <span id="settingsThermalStatusBadge" class="badge ${(window.App.isDirectThermalPrinterConnected && window.App.isDirectThermalPrinterConnected()) ? 'bg-success-lt c-success' : 'bg-neutral-lt'}" style="font-size:11.5px; font-weight:700; padding:4px 10px;">
                      ${(window.App.isDirectThermalPrinterConnected && window.App.isDirectThermalPrinterConnected())
                        ? `${isBn ? 'সংযুক্ত:' : 'Connected:'} ${escapeHtml(window.App.thermalPrinterConn?.deviceName || 'POS Printer')} (${(window.App.thermalPrinterConn?.type || '').toUpperCase()})`
                        : (isBn ? 'সংযুক্ত নয়' : 'Not Connected')}
                    </span>
                  </div>
                  <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                    <button type="button" class="btn btn-sm btn-outline" style="font-weight:700; background:var(--bg-surface);" onclick="App.connectUsbThermalPrinter(true)">
                      ${isBn ? 'USB প্রিন্টার' : 'Connect USB'}
                    </button>
                    <button type="button" class="btn btn-sm btn-outline" style="font-weight:700; background:var(--bg-surface);" onclick="App.connectBluetoothThermalPrinter(true)">
                      ${isBn ? 'Bluetooth প্রিন্টার' : 'Connect Bluetooth'}
                    </button>
                    <button type="button" class="btn btn-sm btn-outline" style="font-weight:700; background:var(--bg-surface);" onclick="App.connectSerialThermalPrinter(true)">
                      ${isBn ? 'Serial/COM পোর্ট' : 'Connect Serial'}
                    </button>
                    <button type="button" class="btn btn-sm btn-outline" style="font-weight:700; background:var(--bg-surface);" onclick="App.openThermalPrinterModal()">
                      ${isBn ? 'LAN (9100) ও সেটআপ' : 'LAN (9100) & Config'}
                    </button>
                    <button type="button" class="btn btn-sm btn-primary" style="font-weight:700;" onclick="App.executeDirectEscPosPrint('TEST_PRINT')">
                      ${isBn ? 'টেস্ট প্রিন্ট' : 'Test Direct Print'}
                    </button>
                    ${(window.App.isDirectThermalPrinterConnected && window.App.isDirectThermalPrinterConnected()) ? `
                      <button type="button" class="btn btn-sm btn-outline c-danger" style="font-weight:700; background:var(--bg-surface);" onclick="App.disconnectThermalPrinter(true)">
                        ${isBn ? 'সংযোগ বিচ্ছিন্ন' : 'Disconnect'}
                      </button>
                    ` : ""}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- PANEL 3: SALES & INVENTORY RULES -->
          <div id="settingsTabPanel_sales" style="display:none;">
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap:18px;">
              <!-- Currency & Language -->
              <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:12px; padding:18px;">
                <h3 style="font-size:15px; font-weight:700; border-bottom:1px solid var(--border-color); padding-bottom:10px; margin-top:0; margin-bottom:14px; display:flex; align-items:center; gap:8px; color:var(--primary);">
                  <span>🌐</span> <span>${isBn ? 'মুদ্রা ও ভাষা কাস্টমাইজেশন' : 'Currency & Language'}</span>
                </h3>
                <div class="form-group" style="margin-bottom:14px;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${t("currency_symbol")}:</label>
                  <input type="text" id="settingCurrency" class="form-control" value="${escapeHtml(s.currency || '৳')}" style="font-weight:700; font-size:16px;" />
                </div>
                <div class="form-group" style="margin-bottom:0;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${_txt("Application System Language:", "অ্যাপ্লিকেশনের মূল ভাষা:")}</label>
                  <select id="settingLanguage" class="form-control" style="font-weight:700; height:42px;" onchange="App.setLanguage(this.value)">
                    <option value="en" ${(window.App.currentLang || 'en') === 'en' ? 'selected' : ''}>🇬🇧 English (ইংরেজি)</option>
                    <option value="bn" ${(window.App.currentLang || 'en') === 'bn' ? 'selected' : ''}>🇧🇩 বাংলা (Bengali)</option>
                  </select>
                </div>
              </div>

              <!-- Financial & Stock Limits -->
              <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:12px; padding:18px;">
                <h3 style="font-size:15px; font-weight:700; border-bottom:1px solid var(--border-color); padding-bottom:10px; margin-top:0; margin-bottom:14px; display:flex; align-items:center; gap:8px; color:var(--primary);">
                  <span>📊</span> <span>${isBn ? 'ট্যাক্স, ডিসকাউন্ট ও স্টক অ্যালার্ট' : 'Tax, Discount & Alert Limits'}</span>
                </h3>
                <div class="form-group" style="margin-bottom:12px;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${_txt("Flat Sales Tax / VAT (%):", "গ্লোবাল বিক্রয় ট্যাক্স / ভ্যাট (%):")}</label>
                  <input type="number" step="any" id="settingTaxRate" class="form-control" value="${s.taxRate || 0}" placeholder="0" />
                </div>
                <div class="form-group" style="margin-bottom:12px;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${_txt("Maximum Cashier Discount Limit (%):", "সর্বোচ্চ বিক্রয় ডিসকাউন্ট সীমা (%):")}</label>
                  <input type="number" step="any" id="settingMaxDiscountLimit" class="form-control" value="${s.maxDiscountLimit || 20}" placeholder="20" />
                  <div style="font-size:11.5px; color:var(--text-muted); margin-top:3px;">${_txt("Prevents cashier from giving excessive discounts at counter", "কাউন্টারে অতিরিক্ত ছাড় দেওয়া থেকে ক্যাশিয়ারকে নিয়ন্ত্রণ করে")}</div>
                </div>
                <div class="form-group" style="margin-bottom:12px;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${_txt("Default Low Stock Threshold:", "কম স্টক সতর্কতা সংখ্যা:")}</label>
                  <input type="number" id="settingLowStockThreshold" class="form-control" value="${s.lowStockThreshold || 5}" />
                </div>
                <div class="form-group" style="margin-bottom:0;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${_txt("Batch Expiry Warning Days:", "পণ্যের মেয়াদ শেষ হওয়ার সতর্কতা দিন:")}</label>
                  <input type="number" id="settingExpiryWarningDays" class="form-control" value="${s.expiryWarningDays || 30}" />
                </div>
              </div>

              <!-- Loyalty Points & Membership Rules -->
              <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:12px; padding:18px;">
                <h3 style="font-size:15px; font-weight:700; border-bottom:1px solid var(--border-color); padding-bottom:10px; margin-top:0; margin-bottom:14px; display:flex; align-items:center; gap:8px; color:var(--primary);">
                  <span>⭐</span> <span>${isBn ? 'লয়্যালটি পয়েন্ট ও মেম্বারশিপ নিয়ম' : 'Loyalty Points & Rewards Rules'}</span>
                </h3>
                <div class="form-group" style="margin-bottom:12px;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${isBn ? 'কত টাকা কেনাকাটায় ১ পয়েন্ট জমা হবে (৳):' : 'Spend Amount per 1 Loyalty Point (৳):'}</label>
                  <input type="number" step="any" min="1" id="settingLoyaltySpendUnit" class="form-control" value="${s.loyaltySpendPerPoint || 100}" onchange="window.App.settings.loyaltySpendPerPoint = parseFloat(this.value)||100; dbPut('settings', { key: 'config', value: window.App.settings });" />
                  <div style="font-size:11.5px; color:var(--text-muted); margin-top:3px;">${isBn ? 'যেমন: ১০০ দিলে প্রতি ১০০ টাকা কেনাকাটায় কাস্টমারের একাউন্টে ১ পয়েন্ট যোগ হবে' : 'Customer earns 1 point for every X amount spent'}</div>
                </div>
                <div class="form-group" style="margin-bottom:0;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${isBn ? 'প্রতি ১ পয়েন্ট ভাঙালে কত টাকা ছাড় পাবে (৳):' : 'Discount Value per 1 Redeemed Point (৳):'}</label>
                  <input type="number" step="any" min="0.1" id="settingLoyaltyRedeemRate" class="form-control" value="${s.loyaltyRedeemValue || 1}" onchange="window.App.settings.loyaltyRedeemValue = parseFloat(this.value)||1; dbPut('settings', { key: 'config', value: window.App.settings });" />
                  <div style="font-size:11.5px; color:var(--text-muted); margin-top:3px;">${isBn ? 'বিক্রয় কাউন্টারে (POS) পয়েন্ট রিডিম করলে এই হারে স্বয়ংক্রিয় ডিসকাউন্ট হবে' : 'Value discounted per point when redeemed in POS'}</div>
                </div>
              </div>
            </div>
          </div>

          <!-- PANEL 4: SECURITY & AUTO-LOCK -->
          <div id="settingsTabPanel_security" style="display:none;">
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap:18px;">
              <!-- Auto Lock -->
              <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:12px; padding:18px;">
                <h3 style="font-size:15px; font-weight:700; border-bottom:1px solid var(--border-color); padding-bottom:10px; margin-top:0; margin-bottom:14px; display:flex; align-items:center; gap:8px; color:var(--primary);">
                  <span>🔒</span> <span>${isBn ? 'স্ক্রিন অটো-লক ও নিষ্ক্রিয়তা নিরাপত্তা' : 'Screen Auto-Lock & Inactivity'}</span>
                </h3>
                <div class="form-group" style="margin-bottom:14px;">
                  <label class="form-label" style="font-weight:700; font-size:13px;">${_txt("Screen Auto-Lock Inactivity Timeout:", "স্ক্রিন অটো-লক টাইমার (নিষ্ক্রিয় থাকলে):")}</label>
                  <select id="settingAutoLock" class="form-control" style="font-weight:700; height:42px;">
                    <option value="0" ${(s.autoLockTimeout || '0') == '0' ? 'selected' : ''}>🚫 ${_txt("Disabled (Never Lock Automatically)", "বন্ধ রাখুন (কখনো অটো-লক হবে না)")}</option>
                    <option value="1" ${s.autoLockTimeout == '1' ? 'selected' : ''}>⏱️ ${_txt("1 Minute Inactivity", "১ মিনিট নিষ্ক্রিয় থাকলে")}</option>
                    <option value="5" ${s.autoLockTimeout == '5' ? 'selected' : ''}>⏱️ ${_txt("5 Minutes Inactivity", "৫ মিনিট নিষ্ক্রিয় থাকলে")}</option>
                    <option value="15" ${s.autoLockTimeout == '15' ? 'selected' : ''}>⏱️ ${_txt("15 Minutes Inactivity", "১৫ মিনিট নিষ্ক্রিয় থাকলে")}</option>
                    <option value="30" ${s.autoLockTimeout == '30' ? 'selected' : ''}>⏱️ ${_txt("30 Minutes Inactivity", "৩০ মিনিট নিষ্ক্রিয় থাকলে")}</option>
                  </select>
                </div>
                <div style="background:rgba(15, 118, 110, 0.06); border:1px solid rgba(15, 118, 110, 0.18); border-radius:8px; padding:12px; font-size:12px; color:var(--text-main);">
                  <strong>🛡️ ${_txt("Security Note:", "নিরাপত্তা নোট:")}</strong>
                  <p style="margin:4px 0 0 0; color:var(--text-muted); font-size:11.5px;">
                    ${_txt("When auto-lock triggers, session requires password/PIN unlock to resume.", "নির্ধারিত সময় ধরে অব্যবহৃত থাকলে স্ক্রিন পিন লক হয়ে যাবে।")}
                  </p>
                </div>
              </div>

              <!-- Scope Overrides -->
              <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:12px; padding:18px;">
                <h3 style="font-size:15px; font-weight:700; border-bottom:1px solid var(--border-color); padding-bottom:10px; margin-top:0; margin-bottom:14px; display:flex; align-items:center; gap:8px; color:var(--primary);">
                  <span>🔑</span> <span>${isBn ? 'ম্যানেজার সিকিউরিটি স্কোপ লকিং' : 'Manager Scope Locking'}</span>
                </h3>
                <div style="display:flex; flex-direction:column; gap:10px;">
                  <label style="display:flex; align-items:center; gap:10px; font-size:12.5px; font-weight:600; cursor:pointer;">
                    <input type="checkbox" id="secScopeSettings" style="width:18px; height:18px;" ${s.securityScopes?.settings !== false ? 'checked' : ''} />
                    <span>${isBn ? 'সেটিংস ও সিকিউরিটি পেজে প্রবেশে পিন/পাসওয়ার্ড লক' : 'Require Owner PIN to Open Settings & Security'}</span>
                  </label>
                  <label style="display:flex; align-items:center; gap:10px; font-size:12.5px; font-weight:600; cursor:pointer;">
                    <input type="checkbox" id="secScopeReports" style="width:18px; height:18px;" ${s.securityScopes?.reports !== false ? 'checked' : ''} />
                    <span>${isBn ? 'রিপোর্টস, ভ্যালুয়েশন ও মূলধন পেজে প্রবেশে পিন/পাসওয়ার্ড লক' : 'Require Owner PIN for Reports & Profit/Loss'}</span>
                  </label>
                  <label style="display:flex; align-items:center; gap:10px; font-size:12.5px; font-weight:600; cursor:pointer;">
                    <input type="checkbox" id="secScopeCashClosing" style="width:18px; height:18px;" ${s.securityScopes?.cash_closing !== false ? 'checked' : ''} />
                    <span>${isBn ? 'ক্যাশ ক্লোজিং প্রবেশ ও রি-ওপেনে পিন/পাসওয়ার্ড লক' : 'Require Owner PIN for Cash Closing'}</span>
                  </label>
                  <label style="display:flex; align-items:center; gap:10px; font-size:12.5px; font-weight:600; cursor:pointer;">
                    <input type="checkbox" id="secScopeEdit" style="width:18px; height:18px;" ${s.securityScopes?.edit !== false ? 'checked' : ''} />
                    <span>${isBn ? 'চালান, পণ্য, হিসাব এডিট ও সমন্বয়ে পিন/পাসওয়ার্ড লক' : 'Require Owner PIN for Edits & Adjustments'}</span>
                  </label>
                  <label style="display:flex; align-items:center; gap:10px; font-size:12.5px; font-weight:600; cursor:pointer;">
                    <input type="checkbox" id="secScopeDelete" style="width:18px; height:18px;" ${s.securityScopes?.delete !== false ? 'checked' : ''} />
                    <span>${isBn ? 'ডিলিট ও রিসাইকেল বিন অ্যাকশনে পিন/পাসওয়ার্ড লক' : 'Require Owner PIN for Deletions & Recycle Bin'}</span>
                  </label>
                  <label style="display:flex; align-items:center; gap:10px; font-size:12.5px; font-weight:600; cursor:pointer;">
                    <input type="checkbox" id="secScopeExportData" style="width:18px; height:18px;" ${s.securityScopes?.export_data !== false ? 'checked' : ''} />
                    <span>${isBn ? 'রিপোর্ট ও লেজার ডাটা এক্সপোর্টে পিন/পাসওয়ার্ড লক' : 'Require Owner PIN for Data Export'}</span>
                  </label>
                  <label style="display:flex; align-items:center; gap:10px; font-size:12.5px; font-weight:600; cursor:pointer;">
                    <input type="checkbox" id="secScopeBackup" style="width:18px; height:18px;" ${s.securityScopes?.backup !== false ? 'checked' : ''} />
                    <span>${isBn ? 'ব্যাকআপ রিস্টোর ও রোলব্যাকে পিন/পাসওয়ার্ড লক' : 'Require Owner PIN for Backup Restore & Rollback'}</span>
                  </label>
                  <div style="font-size:11.5px; color:var(--text-muted); line-height:1.45; margin-top:4px; padding:8px 10px; border-radius:8px; background:var(--bg-surface-alt); border:1px solid var(--border-color);">
                    ${isBn
                      ? '🔒 পরিবর্তনের পর উপরে <strong>Save Settings</strong> বাটনে চাপুন। নিরাপত্তার স্বার্থে ডাটা রিসেট, অডিট লগ মুছা ও বাৎসরিক ক্লোজিং/আনলক সবসময় পিন সুরক্ষিত থাকে।'
                      : '🔒 Click <strong>Save Settings</strong> above to apply changes. For safety, Data Reset, Clear Audit Logs, and Fiscal Year Closing/Unlock remain always protected.'}
                  </div>
                </div>
                ${(() => {
                  const cu = window.App?.currentUser;
                  const has2FA = window.App?.isUser2FAActive
                    ? window.App.isUser2FAActive(cu)
                    : Boolean(cu && cu.twoFactorEnabled !== false && cu.twoFactorSecret);
                  const ic = (name, sz = 15) => (typeof window.smpIcon === 'function' ? window.smpIcon(name, sz) : '');
                  return `
                    <div style="margin-top:16px; padding-top:14px; border-top:1px solid var(--border-color);">
                      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:10px; flex-wrap:wrap;">
                        <div style="display:flex; align-items:center; gap:7px; font-size:13px; font-weight:700; color:var(--text-main);">
                          <span style="color:var(--primary); display:inline-flex;">${ic('shield', 15)}</span>
                          <span>${_txt("Two-Factor Authentication (2FA)", "২-ফ্যাক্টর সিকিউরিটি (2FA)")}</span>
                        </div>
                        <span style="font-size:12px; font-weight:700; color:${has2FA ? 'var(--success)' : 'var(--text-muted)'}; display:inline-flex; align-items:center; gap:5px;">
                          ${has2FA ? ic('checkCircle', 14) : ic('info', 14)}
                          <span>${has2FA ? _txt("Enabled (Active)", "চালু (সক্রিয়)") : _txt("Disabled (Off)", "বন্ধ আছে")}</span>
                        </span>
                      </div>
                      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap:8px;">
                        ${has2FA ? `
                          <button type="button" class="btn btn-primary btn-sm" style="font-weight:700; width:100%; border-radius:8px;" onclick="App.openChange2FAModal()">
                            ${ic('refreshCw', 14)} <span>${_txt("Change 2FA", "2FA পরিবর্তন করুন")}</span>
                          </button>
                          <button type="button" class="btn btn-outline btn-sm" style="font-weight:700; width:100%; border-radius:8px; color:var(--danger); border-color:rgba(239,68,68,0.35);" onclick="App.openDisable2FAModal()">
                            ${ic('lock', 14)} <span>${_txt("Turn Off 2FA", "2FA বন্ধ করুন")}</span>
                          </button>
                        ` : `
                          <button type="button" class="btn btn-primary btn-sm" style="font-weight:700; width:100%; border-radius:8px;" onclick="App.openEnable2FAModal()">
                            ${ic('shield', 14)} <span>${_txt("Turn On 2FA", "2FA চালু করুন")}</span>
                          </button>
                        `}
                        <button type="button" class="btn btn-outline btn-sm" style="font-weight:700; width:100%; border-radius:8px;" onclick="App.navigate('security')">
                          ${ic('users', 14)} <span>${_txt("Staff & Security", "স্টাফ ও সিকিউরিটি")}</span>
                        </button>
                      </div>
                    </div>
                  `;
                })()}
              </div>
            </div>
          </div>

          <!-- PANEL 5: DATABASE & MEMORY HEALTH -->
          <div id="settingsTabPanel_database" style="display:none;">
            <div style="background:var(--bg-surface-alt); border:2px solid var(--primary); border-radius:8px; padding:18px; margin-bottom:18px; box-shadow:0 4px 12px rgba(0,0,0,0.04);">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; flex-wrap:wrap; gap:10px;">
                <div style="display:flex; align-items:center; gap:10px;">
                  <span style="font-size:26px;">💾</span>
                  <div>
                    <h3 style="font-size:16px; font-weight:700; color:var(--primary); margin:0;">
                      ${_txt("Database Storage & System Health", "ডাটাবেস মেমোরি ও মেমোরি হেলথ মনিটর")}
                    </h3>
                    <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
                      ${_txt("100% Secure Offline Storage in Browser (IndexedDB)", "আপনার ডিভাইসে ১০০% সুরক্ষিত ও অফলাইন ইনডেক্সড-ডিবি ডাটাবেস")}
                    </div>
                  </div>
                </div>
                <span id="storageHealthStatusBadge" class="stat-badge bg-success-lt c-success" style="font-size:12.5px; font-weight:700; padding:6px 14px; border-radius:8px;">
                  ✓ ${_txt("Optimal Health", "নিরাপদ স্থিতি (১০০% সচল)")}
                </span>
              </div>

              <div id="storageHealthContainer" style="background:var(--bg-surface); padding:16px; border-radius:10px; border:1px solid var(--border-color);">
                <div style="display:flex; justify-content:space-between; font-size:13.5px; font-weight:700; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
                  <span>${_txt("Used Storage", "ব্যবহৃত মেমোরি")}: <span id="storageUsedText" class="c-primary" style="font-weight:700;">হিসাব করা হচ্ছে...</span></span>
                  <span>${_txt("Total Free Quota", "মোট অবশিষ্টাংশ মেমোরি")}: <span id="storageQuotaText" class="c-success" style="font-weight:700;">হিসাব করা হচ্ছে...</span></span>
                </div>
                <div style="height:12px; background:var(--bg-surface-alt); border-radius:6px; overflow:hidden; border:1px solid var(--border-color); margin-bottom:10px;">
                  <div id="storageProgressBar" style="height:100%; width:2%; background:var(--success); transition:width 0.4s ease; border-radius:6px;"></div>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; font-size:12px; color:var(--text-muted); flex-wrap:wrap; gap:10px;">
                  <span id="storagePercentText" style="font-weight:700;">মেমোরি ব্যবহৃত: হিসাব করা হচ্ছে...</span>
                  <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <button type="button" class="btn btn-xs btn-outline" style="font-weight:700; padding:6px 12px; border-radius:6px;" onclick="App.refreshStorageHealthUI()">🔄 ${_txt("Refresh Memory Gauge", "মেমোরি রিফ্রেশ করুন")}</button>
                    <button type="button" class="btn btn-xs btn-primary" style="font-weight:700; padding:6px 12px; border-radius:6px;" onclick="App.runManualReconcileUI()">⚖️ ${_txt("Auto-Reconcile All Ledgers & Stock", "অটো-রিকনসিলেশন সিঙ্ক")}</button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Self-Hosted Server & Live SQLite Database Dashboard -->
            ${(() => {
              const curRole = String(window.App?.currentUser?.role || '').toLowerCase();
              const isOwnerOrAdmin = curRole === 'owner' || curRole === 'admin';
              const toastOn = (() => {
                try { return localStorage.getItem('smp_sync_toast_enabled') === 'true'; } catch { return false; }
              })();
              const storedSrvUrl = window.SelfHostedSync?.getServerUrl?.() || '';
              return `
                <div class="smp-srv-dash" id="serverDbDashboardCard">
                  <div class="smp-srv-header">
                    <div>
                      <h3 style="font-size:15.5px; font-weight:700; margin:0; display:flex; align-items:center; gap:8px; color:var(--text-main);">
                        <span>🖥️</span> <span>${_txt("Self-Hosted Server & Live SQLite Database", "সেলফ-হোস্টেড সার্ভার ও লাইভ SQLite ডাটাবেস")}</span>
                      </h3>
                      <div style="font-size:12px; color:var(--text-muted); margin-top:4px; line-height:1.45;">
                        ${_txt("Connect Android APK or LAN/Cloud browsers to share a real-time SQLite database across devices.", "Android APK বা অন্যান্য ব্রাউজারের সাথে একই রিয়েল-টাইম SQLite ডাটাবেস সংযুক্ত ও নিয়ন্ত্রণ করুন।")}
                      </div>
                    </div>
                    <div class="smp-srv-status" id="srvDashStatusIndicator">
                      <span class="smp-srv-dot offline" id="srvDashStatusDot"></span>
                      <span id="srvDashStatusText">${_txt("Checking connection...", "সংযোগ পরীক্ষা হচ্ছে...")}</span>
                    </div>
                  </div>

                  <div class="smp-srv-url-row">
                    <input
                      type="url"
                      id="settingServerUrl"
                      class="form-control"
                      value="${escapeHtml(storedSrvUrl)}"
                      placeholder="http://192.168.1.50:3000"
                    />
                    <button type="button" class="btn btn-sm btn-primary" style="font-weight:700; padding:0 14px;" onclick="App.saveServerSyncUrl()">
                      🔗 ${_txt("Test & Connect", "টেস্ট ও সংযুক্ত করুন")}
                    </button>
                    <button type="button" class="btn btn-sm btn-outline" style="font-weight:700; padding:0 12px;" onclick="App.openServerQrScannerModal('settings')">
                      📷 ${_txt("Scan QR", "QR স্ক্যান")}
                    </button>
                    <button type="button" class="btn btn-sm btn-outline" style="font-weight:700; padding:0 12px;" onclick="App.openServerPairingQrModal()">
                      📱 ${_txt("Pairing QR", "পেয়ারিং QR")}
                    </button>
                    <button type="button" class="btn btn-sm btn-outline" style="font-weight:700; padding:0 12px;" onclick="App.clearServerSyncUrl()">
                      📴 ${_txt("Offline Only", "অফলাইন মোড")}
                    </button>
                  </div>

                  <!-- 4-Column Telemetry Strip -->
                  <div class="smp-srv-kpi-grid" id="srvDashTelemetryStrip">
                    <div class="smp-srv-kpi">
                      <div class="smp-srv-kpi-label">${_txt("Database Size", "ডাটাবেস সাইজ")}</div>
                      <div class="smp-srv-kpi-val" id="srvStatDbSize">—</div>
                      <div class="smp-srv-kpi-sub" id="srvStatEngine">—</div>
                    </div>
                    <div class="smp-srv-kpi">
                      <div class="smp-srv-kpi-label">${_txt("Sync Revision", "সিঙ্ক রিভিশন")}</div>
                      <div class="smp-srv-kpi-val" id="srvStatRev">—</div>
                      <div class="smp-srv-kpi-sub" id="srvStatOutbox">—</div>
                    </div>
                    <div class="smp-srv-kpi">
                      <div class="smp-srv-kpi-label">${_txt("Total Records", "মোট রেকর্ড")}</div>
                      <div class="smp-srv-kpi-val" id="srvStatRecords">—</div>
                      <div class="smp-srv-kpi-sub" id="srvStatTombstones">—</div>
                    </div>
                    <div class="smp-srv-kpi">
                      <div class="smp-srv-kpi-label">${_txt("Connected Devices", "সক্রিয় ডিভাইস ও স্টাফ")}</div>
                      <div class="smp-srv-kpi-val" id="srvStatClients">—</div>
                      <div class="smp-srv-kpi-sub" id="srvStatUsers">—</div>
                    </div>
                  </div>

                  <!-- Module Record Breakdown (Expandable All Tables) -->
                  <div class="smp-srv-mod-section">
                    <div class="smp-srv-mod-title">
                      <span>📊 ${_txt("Live Module Record Breakdown", "মডিউল ও টেবিল অনুযায়ী রেকর্ডের পরিসংখ্যান")}</span>
                      <span id="srvDashMetaTime" style="font-size:11px; font-weight:600; color:var(--text-muted); font-variant-numeric:tabular-nums;"></span>
                    </div>
                    <div class="smp-srv-mod-grid" id="srvDashCoreGrid">
                      <div style="font-size:12px; color:var(--text-muted); grid-column:1 / -1;">${_txt("Loading database summary...", "ডাটাবেস তথ্য লোড হচ্ছে...")}</div>
                    </div>

                    <details id="srvDashExpandableDetails" style="margin-top:12px; border:1px solid var(--border-color); border-radius:10px; background:var(--bg-surface); overflow:hidden;">
                      <summary style="padding:11px 14px; font-size:12.5px; font-weight:700; color:var(--primary); cursor:pointer; display:flex; align-items:center; gap:8px; user-select:none; background:var(--bg-surface-alt);">
                        <span>📂</span> <span>${_txt("View All 24+ Database Tables & Stores Breakdown", "সমস্ত ২৪+ ডাটাবেজ টেবিল ও স্টোরের পূর্ণাঙ্গ পরিসংখ্যান দেখুন")}</span>
                      </summary>
                      <div style="padding:12px; border-top:1px solid var(--border-color);">
                        <div class="smp-srv-mod-grid" id="srvDashModulesGrid">
                          <div style="font-size:12px; color:var(--text-muted); grid-column:1 / -1;">${_txt("Loading all tables...", "সকল টেবিল লোড হচ্ছে...")}</div>
                        </div>
                      </div>
                    </details>
                  </div>

                  <!-- Practical Actions -->
                  <div class="smp-srv-actions">
                    <button type="button" class="btn btn-sm btn-primary" onclick="App.runManualSyncNow()">
                      🔄 ${_txt("Sync Now", "এখনই সিঙ্ক করুন")}
                    </button>
                    <button type="button" class="btn btn-sm btn-outline" onclick="App.runFullResyncFromServer()">
                      ⚡ ${_txt("Full Resync from Server", "সার্ভার থেকে পূর্ণ সিঙ্ক")}
                    </button>
                    <button type="button" class="btn btn-sm btn-outline" onclick="App.refreshServerDashboardUI()">
                      📊 ${_txt("Refresh Stats", "স্ট্যাটাস রিফ্রেশ")}
                    </button>
                    ${isOwnerOrAdmin ? `
                      <button type="button" class="btn btn-sm btn-outline" onclick="App.downloadServerSqliteBackup()">
                        💾 ${_txt("Download Server SQLite Backup", "সার্ভার SQLite ব্যাকআপ")}
                      </button>
                    ` : ''}
                  </div>

                  <label class="smp-srv-toggle-row">
                    <input type="checkbox" id="settingSyncToastToggle" ${toastOn ? 'checked' : ''} onchange="App.toggleSyncToastPreference(this.checked)" />
                    <span>🔔 ${_txt("Show notification toast when live updates arrive from other devices", "অন্য ডিভাইস থেকে লাইভ আপডেট এলে টোস্ট নোটিফিকেশন দেখাও")}</span>
                  </label>
                </div>
              `;
            })()}
          </div>

          <!-- PANEL 6: THEME, FONT & DISPLAY -->
          <div id="settingsTabPanel_font" style="display:none;">
            <div class="smp-font-layout">
              <!-- Left Column: Theme, Font Pickers & Scale Controls -->
              <div style="display:flex; flex-direction:column; gap:16px;">
                <!-- Appearance & Accent Color Theme Section -->
                <div class="smp-font-section">
                  <div class="smp-font-section-title">
                    <span>🎨 ${isBn ? 'অ্যাপিয়ারেন্স ও কালার থিম (Color Theme)' : 'Appearance & Accent Theme'}</span>
                    <span id="fontActiveAccentLabel" style="font-size:12px; font-weight:700; color:var(--primary);">${escapeHtml(isBn ? curAccentEntry.nameBn : curAccentEntry.nameEn)}</span>
                  </div>
                  <p class="smp-font-section-sub">
                    ${isBn ? 'লাইট বা ডার্ক মোড এবং আপনার দোকানের ব্র্যান্ড অনুযায়ী প্রিমিয়াম কালার থিম নির্বাচন করুন।' : 'Choose Light or Dark mode and personalize the app accent color to match your store identity.'}
                  </p>
                  <div class="smp-mode-segmented">
                    <button type="button" id="themeModeBtn_light" class="smp-mode-btn ${curColorMode !== 'dark' ? 'active' : ''}" onclick="App.setTheme('light')">
                      <span>☀️</span> <span>${isBn ? 'লাইট মোড' : 'Light Mode'}</span>
                    </button>
                    <button type="button" id="themeModeBtn_dark" class="smp-mode-btn ${curColorMode === 'dark' ? 'active' : ''}" onclick="App.setTheme('dark')">
                      <span>🌙</span> <span>${isBn ? 'ডার্ক মোড' : 'Dark Mode'}</span>
                    </button>
                  </div>
                  <input type="hidden" id="settingAccentTheme" value="${escapeHtml(curAccentTheme)}" />
                  <div class="smp-theme-grid" id="accentThemeCardGrid">
                    ${accentCatalog.map(th => {
                      const isActive = curAccentTheme === th.id;
                      return `
                        <button type="button" class="smp-theme-card ${isActive ? 'active' : ''}" data-accent-id="${escapeHtml(th.id)}" style="--swatch-color:${th.primary};" onclick="App.previewAccentTheme('${escapeHtml(th.id)}')">
                          <span class="smp-theme-swatch">${isActive ? '✓' : ''}</span>
                          <span class="smp-theme-card-info">
                            <span class="smp-theme-card-name">${escapeHtml(isBn ? th.nameBn : th.nameEn)}</span>
                            <span class="smp-theme-card-sub">${escapeHtml(isBn ? th.descBn : th.descEn)}</span>
                          </span>
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>

                <!-- English Font Section -->
                <div class="smp-font-section">
                  <div class="smp-font-section-title">
                    <span>Aa ${isBn ? 'ইংরেজি ফন্ট (English Font)' : 'English Font'}</span>
                    <span id="fontActiveEnLabel" style="font-size:12px; font-weight:700; color:var(--primary);">${escapeHtml(curEnFont === 'system' ? (isBn ? 'সিস্টেম ডিফল্ট' : 'System Default') : curEnFont)}</span>
                  </div>
                  <p class="smp-font-section-sub">
                    ${isBn ? 'ইংরেজি লেখা, ইনভয়েস নম্বর, SKU ও সংখ্যার জন্য ব্যবহৃত হবে (অ্যাপ UI ও প্রিন্ট ইনভয়েস উভয়েই)।' : 'Used for English text, invoice numbers, SKUs, and figures across App UI and Print Invoices.'}
                  </p>
                  <select id="settingEnglishFont" class="form-control" style="font-weight:700; height:42px;" onchange="App.previewFontSettings({ englishFont: this.value })">
                    ${fontCatalog.english.map(f => `<option value="${escapeHtml(f.id)}" ${curEnFont === f.id ? 'selected' : ''}>${escapeHtml(isBn ? f.labelBn : f.labelEn)}</option>`).join('')}
                  </select>
                  <div class="smp-font-grid" id="englishFontCardGrid">
                    ${fontCatalog.english.map(f => {
                      const cssFam = f.id === 'system' ? 'system-ui, -apple-system, sans-serif' : `'${f.id}', system-ui, sans-serif`;
                      const isActive = curEnFont === f.id;
                      return `
                        <button type="button" class="smp-font-card ${isActive ? 'active' : ''}" data-font-group="en" data-font-id="${escapeHtml(f.id)}" onclick="App.previewFontSettings({ englishFont: '${escapeHtml(f.id)}' })">
                          <span class="smp-font-card-sample" style="font-family:${cssFam}; font-variant-numeric:tabular-nums;">Aa 123.50</span>
                          <span class="smp-font-card-name">${escapeHtml(f.shortName)}</span>
                          <span class="smp-font-card-note">${escapeHtml(isBn ? f.noteBn : f.noteEn)}</span>
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>

                <!-- Bengali Font Section -->
                <div class="smp-font-section">
                  <div class="smp-font-section-title">
                    <span>অ ${isBn ? 'বাংলা ফন্ট (Bengali Font)' : 'Bengali Font'}</span>
                    <span id="fontActiveBnLabel" style="font-size:12px; font-weight:700; color:var(--primary);">${escapeHtml(curBnFont === 'system' ? (isBn ? 'সিস্টেম ডিফল্ট' : 'System Default') : curBnFont)}</span>
                  </div>
                  <p class="smp-font-section-sub">
                    ${isBn ? 'সম্পূর্ণ বাংলা মেনু, কাস্টমার নাম, ঠিকানা ও বাংলা রসিদে প্রযোজ্য হবে। অফলাইনে সিস্টেম ফন্ট স্বয়ংক্রিয়ভাবে কাজ করবে।' : 'Applied to all Bengali UI labels, customer details, and receipts with automatic offline fallback.'}
                  </p>
                  <select id="settingBengaliFont" class="form-control" style="font-weight:700; height:42px;" onchange="App.previewFontSettings({ bengaliFont: this.value })">
                    ${fontCatalog.bengali.map(f => `<option value="${escapeHtml(f.id)}" ${curBnFont === f.id ? 'selected' : ''}>${escapeHtml(isBn ? f.labelBn : f.labelEn)}</option>`).join('')}
                  </select>
                  <div class="smp-font-grid" id="bengaliFontCardGrid">
                    ${fontCatalog.bengali.map(f => {
                      const cssFam = f.id === 'system' ? "'SolaimanLipi', 'Kalpurush', 'Noto Sans Bengali', sans-serif" : `'${f.id}', 'Noto Sans Bengali', sans-serif`;
                      const isActive = curBnFont === f.id;
                      return `
                        <button type="button" class="smp-font-card ${isActive ? 'active' : ''}" data-font-group="bn" data-font-id="${escapeHtml(f.id)}" onclick="App.previewFontSettings({ bengaliFont: '${escapeHtml(f.id)}' })">
                          <span class="smp-font-card-sample" style="font-family:${cssFam};">অ আ ক খ</span>
                          <span class="smp-font-card-name">${escapeHtml(f.shortName)}</span>
                          <span class="smp-font-card-note">${escapeHtml(isBn ? f.noteBn : f.noteEn)}</span>
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>

                <!-- Font Size Scale & Reset Section -->
                <div class="smp-font-section">
                  <div class="smp-font-section-title">
                    <span>🔍 ${isBn ? 'ফন্ট সাইজ স্কেলিং (Font Size Scale)' : 'Font Size Scaling'}</span>
                    <span id="fontActiveScaleLabel" style="font-size:13px; font-weight:700; color:var(--primary); font-variant-numeric:tabular-nums;">${Math.round(curScale * 100)}%</span>
                  </div>
                  <p class="smp-font-section-sub">
                    ${isBn ? 'চোখের আরাম ও স্ক্রিনের ধারণক্ষমতা অনুযায়ী লেখার আকার ছোট বা বড় করুন (অ্যাপ UI ও প্রিন্ট ইনভয়েস উভয়েই প্রযোজ্য)।' : 'Adjust global text size for readability or information density across both UI and invoices.'}
                  </p>
                  <input type="hidden" id="settingFontScale" value="${curScale}" />
                  <div class="smp-scale-group" id="fontScaleBtnGroup">
                    ${fontCatalog.scales.map(sc => {
                      const isActive = Math.abs(curScale - sc.value) < 0.02;
                      return `
                        <button type="button" class="smp-scale-btn ${isActive ? 'active' : ''}" data-scale-val="${sc.value}" onclick="App.previewFontSettings({ fontScale: ${sc.value} })">
                          <span class="sc-pct">${Math.round(sc.value * 100)}%</span>
                          <span class="sc-lbl">${escapeHtml(isBn ? sc.labelBn : sc.labelEn)}</span>
                        </button>
                      `;
                    }).join('')}
                  </div>

                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-top:16px; padding-top:14px; border-top:1px solid var(--border-color);">
                    <button type="button" class="btn btn-outline" onclick="App.resetFontSettings()" style="min-height:40px; font-weight:700;">
                      ↺ ${isBn ? 'ডিফল্ট রিসেট করুন' : 'Reset to Default'}
                    </button>
                    <button type="button" class="btn btn-primary" onclick="App.saveFontSettings()" style="min-height:40px; font-weight:700;">
                      💾 ${isBn ? 'ফন্ট সেটিংস সেভ করুন' : 'Save Font Settings'}
                    </button>
                  </div>
                </div>
              </div>

              <!-- Right Column: Live Bilingual UI & Mini Invoice Preview -->
              <div class="smp-font-preview-sticky">
                <div class="smp-font-section">
                  <div class="smp-font-section-title" style="margin-bottom:10px;">
                    <span>👁️ ${isBn ? 'লাইভ বাংলা-ইংরেজি প্রিভিউ' : 'Live Bilingual Preview'}</span>
                    <span id="fontSaveStatusBadge" class="smp-font-status-pill saved">✓ ${isBn ? 'সংরক্ষিত' : 'Saved'}</span>
                  </div>

                  <!-- App UI Preview Card -->
                  <div style="font-size:11.5px; font-weight:700; color:var(--text-muted); margin-bottom:6px;">
                    ${isBn ? '১. অ্যাপ ইন্টারফেস (App UI)' : '1. Application Interface (UI)'}
                  </div>
                  <div id="fontLiveUiPreview" class="smp-preview-ui-box">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:10px;">
                      <div>
                        <div style="font-size:calc(14.5px * var(--font-scale, 1)); font-weight:700; color:var(--text-main); line-height:1.3;">
                          ${isBn ? 'দৈনিক বিক্রয় ও ক্যাশ সারসংক্ষেপ' : 'Daily Sales & Cash Summary'}
                        </div>
                        <div style="font-size:calc(11.5px * var(--font-scale, 1)); color:var(--text-muted); margin-top:2px;">
                          Customer: জনাব করিম উদ্দিন (Karim Traders) • #INV-2026-0142
                        </div>
                      </div>
                    </div>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; padding-top:8px; border-top:1px solid var(--border-color);">
                      <div>
                        <div style="font-size:calc(10.5px * var(--font-scale, 1)); color:var(--text-muted); font-weight:600;">${isBn ? 'আজকের মোট বিক্রি' : 'Today Sales'}</div>
                        <div style="font-size:calc(16px * var(--font-scale, 1)); font-weight:700; color:var(--primary); font-variant-numeric:tabular-nums;">${previewCurrency} 12,450.00</div>
                      </div>
                      <div>
                        <div style="font-size:calc(10.5px * var(--font-scale, 1)); color:var(--text-muted); font-weight:600;">${isBn ? 'নগদ আদায় (বাংলা সংখ্যা)' : 'Cash Collected'}</div>
                        <div style="font-size:calc(16px * var(--font-scale, 1)); font-weight:700; color:var(--success); font-variant-numeric:tabular-nums;">${previewCurrency} ১২,৪৫০.০০</div>
                      </div>
                    </div>
                    <div id="fontPreviewMetaLine" style="margin-top:10px; padding-top:8px; border-top:1px dashed var(--border-color); font-size:11px; color:var(--text-muted); display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
                      <span>EN: <strong style="color:var(--text-main);">${escapeHtml(curEnFont === 'system' ? 'System' : curEnFont)}</strong></span>
                      <span>BN: <strong style="color:var(--text-main);">${escapeHtml(curBnFont === 'system' ? 'System' : curBnFont)}</strong></span>
                      <span>Scale: <strong style="color:var(--primary);">${Math.round(curScale * 100)}%</strong></span>
                    </div>
                  </div>

                  <!-- Mini Print Invoice Preview -->
                  <div style="font-size:11.5px; font-weight:700; color:var(--text-muted); margin:14px 0 6px 0;">
                    ${isBn ? '২. মিনি প্রিন্ট ইনভয়েস (Thermal / A4)' : '2. Mini Print Invoice (Thermal / A4)'}
                  </div>
                  <div id="fontLiveInvoicePreview" class="smp-preview-receipt-paper" style="font-size:calc(11.5px * var(--font-scale, 1));">
                    <div style="text-align:center; border-bottom:1px dashed #64748b; padding-bottom:6px; margin-bottom:8px;">
                      <div style="font-size:calc(14px * var(--font-scale, 1)); font-weight:700; color:#0f172a;">${previewShopName}</div>
                      <div style="font-size:calc(10.5px * var(--font-scale, 1)); color:#475569;">${previewShopAddress}</div>
                      <div style="font-size:calc(10.5px * var(--font-scale, 1)); color:#475569;">${isBn ? 'ফোন:' : 'Phone:'} ${previewShopPhone}</div>
                    </div>
                    <div style="display:flex; justify-content:space-between; font-size:calc(10.5px * var(--font-scale, 1)); margin-bottom:6px; color:#334155;">
                      <span>${isBn ? 'মেমো:' : 'Inv:'} <strong>INV-2026-0142</strong></span>
                      <span>20 Nov 2026</span>
                    </div>
                    <table>
                      <thead>
                        <tr>
                          <th style="text-align:left;">${isBn ? 'পণ্য / Item' : 'Item / পণ্য'}</th>
                          <th style="text-align:center;">${isBn ? 'পরিমাণ' : 'Qty'}</th>
                          <th style="text-align:right;">${isBn ? 'টাকা' : 'Amount'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>মিনিকেট চাল (Miniket Rice 5kg)</td>
                          <td style="text-align:center;">2</td>
                          <td style="text-align:right; font-weight:700;">${previewCurrency} 780.00</td>
                        </tr>
                        <tr>
                          <td>সয়াবিন তেল (Soybean Oil 2L)</td>
                          <td style="text-align:center;">1</td>
                          <td style="text-align:right; font-weight:700;">${previewCurrency} 340.00</td>
                        </tr>
                      </tbody>
                    </table>
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:8px; padding-top:6px; border-top:1px solid #0f172a; font-weight:700; font-size:calc(12.5px * var(--font-scale, 1));">
                      <span>${isBn ? 'সর্বমোট (Net Total)' : 'Net Total (সর্বমোট)'}</span>
                      <span>${previewCurrency} 1,120.00</span>
                    </div>
                    <div style="text-align:center; margin-top:8px; font-size:calc(10px * var(--font-scale, 1)); color:#475569;">
                      ${previewFooter}
                    </div>
                  </div>

                  <button type="button" class="btn btn-outline btn-block" onclick="App.openReceiptPreviewModal()" style="margin-top:12px; min-height:40px; font-weight:700;">
                    🖨️ ${isBn ? 'পূর্ণাঙ্গ রসিদ প্রিন্ট প্রিভিউ দেখুন' : 'Open Full Receipt Print Preview'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- PANEL 7: BUSINESS MODES & MODULE TOGGLES -->
          <div id="settingsTabPanel_modules" style="display:none;">
            ${typeof window.App.renderModulesSettingsPanelHtml === 'function' ? window.App.renderModulesSettingsPanelHtml() : ''}
          </div>

          <!-- Bottom Actions Bar -->
          <div style="display:flex; justify-content:flex-end; gap:12px; margin-top:20px; padding-top:16px; border-top:1px solid var(--border-color);">
            <button type="submit" class="btn btn-primary" style="font-weight:700; min-width:180px; height:44px; font-size:14px; border-radius:8px; display:inline-flex; align-items:center; justify-content:center; gap:8px;">
              💾 ${t("save_settings")}
            </button>
          </div>
        </form>
      </div>
    `;

    setTimeout(() => {
      const activeTab = window.App._activeSettingsTab || 'shop';
      if (typeof window.App.switchSettingsTab === 'function') {
        window.App.switchSettingsTab(activeTab);
      }
      if (typeof window.App.refreshStorageHealthUI === "function") {
        window.App.refreshStorageHealthUI();
      }
    }, 50);
  }

  // VIEW 20B: SECURITY & RBAC MANAGEMENT CENTER
  async function renderSecurity(container) {
    if (!window.App) return;
    await window.App.ensureDefaultUsers();
    const auditModEnabled = (typeof window.App?.isModuleEnabled === "function" ? window.App.isModuleEnabled("audit") : true);
    if (!window.App.securityActiveTab || (!auditModEnabled && window.App.securityActiveTab === "audit")) {
      window.App.securityActiveTab = "staff"; // "staff", "twofa", "audit"
    }

    const activeTab = window.App.securityActiveTab;
    const users = await dbGetAll("users") || [];
    
    // Always resolve currentUser from latest db users record to ensure 100% sync
    let currentUser = null;
    if (window.App.currentUser && window.App.currentUser.id) {
      currentUser = users.find(u => u.id === window.App.currentUser.id) || null;
    }
    if (!currentUser) {
      const storedId = localStorage.getItem("smp_current_user_id");
      if (storedId) currentUser = users.find(u => u.id === storedId) || null;
    }
    if (!currentUser) {
      currentUser = users.find(u => u.role === "owner" || u.username === "admin") || users[0] || { username: "admin", name: "Shop Owner", role: "owner" };
    }
    window.App.currentUser = currentUser;
    const isOwner = currentUser.role === "owner";
    const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
    const isBn = (lang === "bn");

    const rawLogs = await dbGetAll("auditLogs") || [];
    const legacyLogs = await dbGetAll("auditLog") || [];

    // Merge any legacy auditLog entries that are not already in auditLogs
    const seenIds = new Set(rawLogs.map(l => l.id));
    const logs = [...rawLogs];
    legacyLogs.forEach(ll => {
      if (ll && ll.id && !seenIds.has(ll.id)) {
        seenIds.add(ll.id);
        logs.push(ll);
      }
    });

    // Normalize all logs (enriches module, actionType, userId, userName, descBn, descEn)
    logs.forEach(l => {
      if (typeof window.normalizeAuditLogEntry === "function") {
        window.normalizeAuditLogEntry(l);
      }
    });

    const totalLogs = logs.length;

    // Sort logs descending by timestamp
    logs.sort((a, b) => new Date(b.timestamp || b.createdAt || 0) - new Date(a.timestamp || a.createdAt || 0));

    // Calculate live summary KPIs & module/action counts
    const nowTime = new Date();
    const todayStart = new Date(nowTime.getFullYear(), nowTime.getMonth(), nowTime.getDate());
    let todayLogsCount = 0;
    const modCounts = {
      pos: 0, purchase: 0, inventory: 0, customer: 0, expense: 0,
      bank: 0, hr: 0, delivery: 0, closing: 0, recycle: 0, security: 0
    };
    const actCounts = {
      create: 0, update: 0, delete: 0, restore: 0, security: 0
    };

    logs.forEach(l => {
      const ld = new Date(l.timestamp || l.createdAt || 0);
      if (ld >= todayStart) todayLogsCount++;
      const m = (l.module || "security").toLowerCase();
      if (modCounts[m] !== undefined) modCounts[m]++;
      else modCounts.security++;
      const at = (l.actionType || "create").toLowerCase();
      if (actCounts[at] !== undefined) actCounts[at]++;
    });

    // Audit filter state
    if (!window.App.auditLogFilter) {
      window.App.auditLogFilter = {
        dateRange: "all",
        customStart: "",
        customEnd: "",
        module: "all",
        actionType: "all",
        userId: "all",
        searchQuery: "",
        page: 1,
        pageSize: 15
      };
    }
    const auditFilter = window.App.auditLogFilter;
    if (!auditFilter.actionType) auditFilter.actionType = "all";

    const selectedUserObj = (auditFilter.userId && auditFilter.userId !== "all")
      ? users.find(u => String(u.id) === String(auditFilter.userId) || u.username === auditFilter.userId)
      : null;

    // Filter logs
    let filteredLogs = logs.filter(log => {
      // Date filter
      if (auditFilter.dateRange && auditFilter.dateRange !== "all") {
        const logDate = new Date(log.timestamp || log.createdAt || Date.now());
        if (auditFilter.dateRange === "today") {
          if (logDate < todayStart) return false;
        } else if (auditFilter.dateRange === "yesterday") {
          const yestStart = new Date(todayStart.getTime() - 86400000);
          if (logDate < yestStart || logDate >= todayStart) return false;
        } else if (auditFilter.dateRange === "last_7_days") {
          const sevenDaysAgo = new Date(todayStart.getTime() - 7 * 86400000);
          if (logDate < sevenDaysAgo) return false;
        } else if (auditFilter.dateRange === "this_month") {
          const monthStart = new Date(nowTime.getFullYear(), nowTime.getMonth(), 1);
          if (logDate < monthStart) return false;
        } else if (auditFilter.dateRange === "custom") {
          if (auditFilter.customStart) {
            const cStart = new Date(auditFilter.customStart + "T00:00:00");
            if (logDate < cStart) return false;
          }
          if (auditFilter.customEnd) {
            const cEnd = new Date(auditFilter.customEnd + "T23:59:59");
            if (logDate > cEnd) return false;
          }
        }
      }

      // Module filter
      if (auditFilter.module && auditFilter.module !== "all") {
        if ((log.module || "").toLowerCase() !== auditFilter.module.toLowerCase()) return false;
      }

      // Action Type filter
      if (auditFilter.actionType && auditFilter.actionType !== "all") {
        if ((log.actionType || "").toLowerCase() !== auditFilter.actionType.toLowerCase()) return false;
      }

      // User filter
      if (auditFilter.userId && auditFilter.userId !== "all") {
        const matchDirect = (log.userId === auditFilter.userId || log.username === auditFilter.userId);
        const matchUserObj = selectedUserObj && (
          log.userId === selectedUserObj.id ||
          log.username === selectedUserObj.username ||
          log.userName === selectedUserObj.name ||
          (selectedUserObj.role === "owner" && (log.userId === "usr_owner_root" || log.username === "admin" || log.role === "owner" || log.userRole === "owner"))
        );
        if (!matchDirect && !matchUserObj) return false;
      }

      // Search query
      if (auditFilter.searchQuery && auditFilter.searchQuery.trim()) {
        const q = auditFilter.searchQuery.toLowerCase().trim();
        const hay = [
          log.action || "",
          log.referenceId || "",
          log.targetId || "",
          log.module || "",
          log.descBn || "",
          log.descEn || "",
          log.details || "",
          log.userName || "",
          log.username || ""
        ].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    window.App._lastFilteredAuditLogs = filteredLogs;

    window.App._paginationCallbacks["audit_logs"] = () => {
      renderSecurity(document.getElementById("viewContainer"));
    };
    window.App._paginationCallbacks["staff_users_list"] = () => {
      renderSecurity(document.getElementById("viewContainer"));
    };
    const { items: pagedLogs, paginationHtml: auditPaginationHtml } = window.App.paginate(filteredLogs, "audit_logs");
    const { items: pagedUsers, paginationHtml: staffUsersPaginationHtml } = window.App.paginate(users, "staff_users_list");

    container.innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div style="display:flex; align-items:center; gap:10px; min-width:0;">
            <div style="width:40px; height:40px; border-radius:10px; background:var(--primary); color:#fff; display:flex; align-items:center; justify-content:center; font-size:20px; flex-shrink:0; box-shadow:0 4px 12px rgba(15, 118, 110, 0.3);">
              🛡️
            </div>
            <div style="min-width:0;">
              <h2 class="card-title" style="margin:0; font-size:16px; font-weight:700; color:var(--text-main); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                ${isBn ? "সিকিউরিটি, স্টাফ ও পারমিশন কন্ট্রোল" : "Security, Staff & Permission RBAC"}
              </h2>
              <div style="font-size:11.5px; color:var(--text-muted); display:flex; align-items:center; gap:6px; margin-top:2px; flex-wrap:wrap;">
                <span>${isBn ? "লগইন:" : "User:"} <strong>${escapeHtml(currentUser.name || currentUser.username)}</strong> (${escapeHtml(currentUser.role)})</span>
                <span class="stat-badge bg-success-lt" style="padding:2px 6px; font-size:10.5px;">🟢 ${isBn ? "2FA অফলাইন" : "2FA Active"}</span>
              </div>
            </div>
          </div>

          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <button class="btn btn-sm btn-outline" onclick="App.lockAppNow()" title="${isBn ? 'অ্যাপ লক করুন' : 'Lock App'}" style="font-weight:700;">
              🔒 ${isBn ? "লক" : "Lock"}
            </button>
            <button class="btn btn-sm btn-outline" onclick="App.openSwitchUserModal()" title="${isBn ? 'ইউজার পরিবর্তন' : 'Switch User'}" style="font-weight:700;">
              🔄 ${isBn ? "ইউজার সুইচ" : "Switch"}
            </button>
            <button class="btn btn-sm btn-outline" onclick="App.openLeftDrawer()" title="${isBn ? 'মেনু' : 'More'}" style="font-weight:700;">
              ◀ ${isBn ? "মেনু" : "Menu"}
            </button>
          </div>
        </div>

        <!-- Responsive Mobile Tab Segmented Control Grid -->
        <div style="display:grid; grid-template-columns: repeat(${auditModEnabled ? 3 : 2}, 1fr); gap:4px; margin-top:10px; background:var(--bg-surface-alt); padding:4px; border-radius:8px; border:1px solid var(--border-color);">
          <button type="button" class="btn btn-xs ${activeTab === 'staff' ? 'btn-primary' : 'btn-ghost'}" style="font-weight:700; font-size:11px; padding:8px 2px; text-align:center; white-space:nowrap; border-radius:6px;" onclick="App.setSecurityTab('staff')">
            👥 ${isBn ? "স্টাফ ও রোল" : "Staff"} (${users.length})
          </button>
          <button type="button" class="btn btn-xs ${activeTab === 'twofa' ? 'btn-primary' : 'btn-ghost'}" style="font-weight:700; font-size:11px; padding:8px 2px; text-align:center; white-space:nowrap; border-radius:6px;" onclick="App.setSecurityTab('twofa')">
            🔐 ${isBn ? "2FA কিউআর" : "2FA QR"}
          </button>
          ${auditModEnabled ? `
          <button type="button" class="btn btn-xs ${activeTab === 'audit' ? 'btn-primary' : 'btn-ghost'}" style="font-weight:700; font-size:11px; padding:8px 2px; text-align:center; white-space:nowrap; border-radius:6px;" onclick="App.setSecurityTab('audit')">
            📋 ${isBn ? "অডিট লগ" : "Audit"} (${totalLogs})
          </button>
          ` : ""}
        </div>
      </div>

      <!-- TAB 1: STAFF & PERMISSIONS -->
      ${activeTab === 'staff' ? `
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:10px;">
            <div>
              <h3 style="font-size:15px; font-weight:700; color:var(--text-main); margin:0;">
                ${isBn ? "দোকানের স্টাফ ও ভূমিকা ব্যবস্থাপনা" : "Staff Members & Access Matrix"}
              </h3>
              <p style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">
                ${isBn ? "মালিক ব্যতীত অন্য কোনো স্টাফ পারমিশন পরিবর্তন করতে পারবে না।" : "Only the shop owner can create staff and modify permissions."}
              </p>
            </div>
            ${isOwner ? `
              <button class="btn btn-primary btn-sm" onclick="App.openAddStaffModal()" style="font-weight:700;">
                ➕ ${isBn ? "নতুন স্টাফ যুক্ত করুন" : "Add Staff Member"}
              </button>
            ` : `
              <span class="stat-badge bg-warning-lt" style="font-size:11.5px; padding:4px 10px;">
                🔒 ${isBn ? "শুধুমাত্র মালিক পারমিশন বদলাতে পারেন" : "Owner Only Access"}
              </span>
            `}
          </div>

          <!-- Staff Table Desktop -->
          <div class="responsive-desktop-table table-container">
            <table>
              <thead>
                <tr>
                  <th>${isBn ? "স্টাফ নাম ও ইউজার" : "Staff Name & Username"}</th>
                  <th>${isBn ? "ভূমিকা (Role)" : "Role"}</th>
                  <th>${isBn ? "পারমিশন সারসংক্ষেপ" : "Permissions Summary"}</th>
                  <th>${isBn ? "স্ট্যাটাস" : "Status"}</th>
                  <th>${isBn ? "2FA স্ট্যাটাস" : "2FA Status"}</th>
                  <th>${isBn ? "সর্বশেষ লগইন" : "Last Login"}</th>
                  <th style="text-align:right;">${isBn ? "কার্যক্রম" : "Actions"}</th>
                </tr>
              </thead>
              <tbody>
                ${pagedUsers.map(u => {
                  const rMeta = (typeof window.App.getRoleMeta === "function")
                    ? window.App.getRoleMeta(u.role, isBn)
                    : { badgeClass: u.role === 'owner' ? 'bg-primary-lt' : 'bg-info-lt', label: u.role };
                  const pSum = (typeof window.App.getStaffPermSummary === "function")
                    ? window.App.getStaffPermSummary(u, isBn)
                    : { isOwner: u.role === 'owner', activeCount: 0, totalCount: 0, percent: 100, summaryText: '' };
                  return `
                    <tr>
                      <td>
                        <div style="font-weight:700; color:var(--text-main); font-size:13.5px;">${escapeHtml(u.name || u.username)}</div>
                        <div style="font-size:11.5px; color:var(--text-muted); font-family:monospace;">@${escapeHtml(u.username)}</div>
                      </td>
                      <td>
                        <span class="stat-badge ${rMeta.badgeClass}" style="white-space:nowrap;">${rMeta.label}</span>
                      </td>
                      <td style="min-width:190px;">
                        ${pSum.isOwner ? `
                          <div style="display:flex; align-items:center; gap:6px;">
                            <span class="stat-badge bg-warning-lt" style="font-size:11px; color:#b45309; font-weight:700;">👑 ${isBn ? '১০০% আনলিমিটেড অ্যাক্সেস' : '100% Full Root Access'}</span>
                          </div>
                          <div style="font-size:10.5px; color:var(--text-muted); margin-top:3px;">${isBn ? 'সকল মডিউল ও সুপারভাইজার অনুমোদন ক্ষমতা' : 'All modules & supervisor override authority'}</div>
                        ` : `
                          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                            <span class="stat-badge ${pSum.percent >= 70 ? 'bg-primary-lt' : (pSum.percent >= 35 ? 'bg-success-lt' : 'bg-warning-lt')}" style="font-size:11px; font-weight:700; font-variant-numeric:tabular-nums;">
                              🛡️ ${pSum.activeCount}/${pSum.totalCount} (${pSum.percent}%) ${isBn ? 'চালু' : 'Active'}
                            </span>
                          </div>
                          <div style="font-size:10.5px; color:var(--text-muted); margin-top:3px; max-width:250px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(pSum.summaryText)}">
                            ${escapeHtml(pSum.summaryText)}
                          </div>
                        `}
                      </td>
                      <td>
                        <span class="stat-badge ${u.status === 'inactive' ? 'bg-danger-lt' : 'bg-success-lt'}">
                          ${u.status === 'inactive' ? (isBn ? '🔴 নিষ্ক্রিয়' : '🔴 Inactive') : (isBn ? '🟢 সক্রিয়' : '🟢 Active')}
                        </span>
                      </td>
                      <td>
                        ${(() => {
                          const u2faOn = window.App?.isUser2FAActive
                            ? window.App.isUser2FAActive(u)
                            : Boolean(u.twoFactorEnabled !== false && u.twoFactorSecret);
                          return `
                            <button type="button" class="btn btn-xs btn-outline" style="font-weight:700; color:${u2faOn ? 'var(--success)' : 'var(--text-muted)'}; border-color:${u2faOn ? 'rgba(16,185,129,0.35)' : 'var(--border-color)'};" onclick="App.viewUser2FA('${u.id}')" title="${isBn ? '2FA পরিচালনা করুন' : 'Manage 2FA'}">
                              ${u2faOn ? (isBn ? '✓ 2FA চালু' : '✓ 2FA On') : (isBn ? '2FA বন্ধ' : '2FA Off')}
                            </button>
                          `;
                        })()}
                      </td>
                      <td style="font-size:11.5px; color:var(--text-muted);">
                        ${u.lastLogin ? formatDateTimeFriendly(u.lastLogin) : (isBn ? 'কখনো নয়' : 'Never')}
                      </td>
                      <td style="text-align:right;">
                        <div style="display:inline-flex; gap:4px;">
                          <button class="btn btn-xs btn-outline" onclick="App.viewUser2FA('${u.id}')" title="${isBn ? '2FA সেটিংস ও QR' : 'Manage 2FA & QR'}">
                            📱 2FA
                          </button>
                          ${isOwner ? `
                            <button class="btn btn-xs btn-outline" onclick="App.openEditStaffModal('${u.id}')" title="${isBn ? 'পারমিশন ম্যাট্রিক্স ও এডিট' : 'Edit Staff & Permissions'}">
                              🛡️ ${isBn ? 'পারমিশন ও এডিট' : 'Permissions'}
                            </button>
                            ${u.role !== 'owner' ? `
                              <button class="btn btn-xs btn-outline ${u.status === 'inactive' ? 'c-success' : 'c-warning'}" onclick="App.toggleUserStatus('${u.id}')" title="${u.status === 'inactive' ? 'Activate' : 'Deactivate'}">
                                ${u.status === 'inactive' ? '✅' : '⏸️'}
                              </button>
                              <button class="btn btn-xs btn-outline c-danger" onclick="App.deleteStaffUser('${u.id}')" title="${isBn ? 'ডিলিট করুন' : 'Delete'}">
                                🗑️
                              </button>
                            ` : ''}
                          ` : ''}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>

          <!-- Staff Mobile Card List -->
          <div class="responsive-mobile-list" style="margin-top:8px; display:flex; flex-direction:column; gap:8px;">
            ${pagedUsers.map(u => {
              const rMeta = (typeof window.App.getRoleMeta === "function")
                ? window.App.getRoleMeta(u.role, isBn)
                : { badgeClass: u.role === 'owner' ? 'bg-primary-lt' : 'bg-info-lt', label: u.role };
              const pSum = (typeof window.App.getStaffPermSummary === "function")
                ? window.App.getStaffPermSummary(u, isBn)
                : { isOwner: u.role === 'owner', activeCount: 0, totalCount: 0, percent: 100, summaryText: '' };
              return `
                <div class="app-mobile-card" style="padding:12px; background:var(--bg-surface); border:1px solid var(--border-color); border-radius:10px;">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                    <div>
                      <div style="font-weight:700; font-size:14px; color:var(--text-main);">${escapeHtml(u.name || u.username)}</div>
                      <div style="font-size:11.5px; color:var(--text-muted); font-family:monospace; margin-top:1px;">@${escapeHtml(u.username)}</div>
                    </div>
                    <span class="stat-badge ${rMeta.badgeClass}" style="font-size:11px;">${rMeta.label}</span>
                  </div>

                  <div style="margin-top:8px; padding:7px 10px; background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:8px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                    ${pSum.isOwner ? `
                      <span style="font-size:11px; font-weight:700; color:#b45309;">👑 ${isBn ? '১০০% আনলিমিটেড সুপার-অ্যাডমিন অ্যাক্সেস' : '100% Unlimited Super-Admin Access'}</span>
                    ` : `
                      <span style="font-size:11px; font-weight:700; color:var(--primary); font-variant-numeric:tabular-nums;">
                        🛡️ ${pSum.activeCount}/${pSum.totalCount} (${pSum.percent}%) ${isBn ? 'পারমিশন চালু' : 'Perms Active'}
                      </span>
                      <span style="font-size:10.5px; color:var(--text-muted); max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                        ${escapeHtml(pSum.summaryText)}
                      </span>
                    `}
                  </div>

                  <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px; padding-top:8px; border-top:1px dashed var(--border-color); font-size:11.5px;">
                    <div style="display:flex; align-items:center; gap:6px;">
                      <span class="stat-badge ${u.status === 'inactive' ? 'bg-danger-lt' : 'bg-success-lt'}" style="font-size:10.5px;">${u.status === 'inactive' ? (isBn ? '🔴 নিষ্ক্রিয়' : '🔴 Inactive') : (isBn ? '🟢 সক্রিয়' : '🟢 Active')}</span>
                      <span style="font-size:10.5px; color:var(--text-muted);">${u.lastLogin ? formatDateTimeFriendly(u.lastLogin) : (isBn ? 'কখনো নয়' : 'Never')}</span>
                    </div>

                    <div style="display:flex; gap:4px; flex-wrap:wrap;">
                      ${(() => {
                        const u2faOn = window.App?.isUser2FAActive
                          ? window.App.isUser2FAActive(u)
                          : Boolean(u.twoFactorEnabled !== false && u.twoFactorSecret);
                        return `<button class="btn btn-xs btn-outline" onclick="App.viewUser2FA('${u.id}')" style="font-size:11px; padding:4px 8px; color:${u2faOn ? 'var(--success)' : 'var(--text-muted)'};">${u2faOn ? (isBn ? '✓ 2FA চালু' : '✓ 2FA On') : (isBn ? '2FA বন্ধ' : '2FA Off')}</button>`;
                      })()}
                      ${isOwner ? `
                        <button class="btn btn-xs btn-outline" onclick="App.openEditStaffModal('${u.id}')" style="font-size:11px; padding:4px 8px;">🛡️ ${isBn ? 'পারমিশন' : 'Perms'}</button>
                        ${u.role !== 'owner' ? `
                          <button class="btn btn-xs btn-outline ${u.status === 'inactive' ? 'c-success' : 'c-warning'}" onclick="App.toggleUserStatus('${u.id}')" style="font-size:11px; padding:4px 6px;">
                            ${u.status === 'inactive' ? '✅' : '⏸️'}
                          </button>
                        ` : ''}
                      ` : ''}
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
          <div style="margin-top:12px;">${staffUsersPaginationHtml}</div>
        </div>
      ` : ''}

      <!-- TAB 2: 2FA & SECURITY OVERVIEW -->
      ${activeTab === 'twofa' ? `
        <div class="card">
          <div class="card-header" style="margin-bottom:12px;">
            <h3 class="card-title" style="font-size:15px; font-weight:700;">🔐 ${isBn ? "Google / Microsoft Authenticator (2FA / TOTP)" : "Two-Factor Authentication (2FA)"}</h3>
          </div>

          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:14px; margin-bottom:16px;">
            <!-- Active / Inactive 2FA Card -->
            ${(() => {
              const cur2FAOn = window.App?.isUser2FAActive
                ? window.App.isUser2FAActive(currentUser)
                : Boolean(currentUser && currentUser.twoFactorEnabled !== false && currentUser.twoFactorSecret);
              const ic = (name, sz = 15) => (typeof window.smpIcon === 'function' ? window.smpIcon(name, sz) : '');
              if (!cur2FAOn) {
                return `
                  <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:12px; padding:22px 18px; text-align:center; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:10px;">
                    <div style="width:46px; height:46px; border-radius:12px; background:var(--bg-surface); border:1px solid var(--border-color); color:var(--text-muted); display:inline-flex; align-items:center; justify-content:center;">
                      ${ic('shield', 22)}
                    </div>
                    <div style="font-size:14px; font-weight:700; color:var(--text-main);">
                      ${isBn ? "আপনার অ্যাকাউন্টে 2FA বর্তমানে বন্ধ আছে" : "2FA is Currently Turned Off"}
                    </div>
                    <p style="font-size:12px; color:var(--text-muted); margin:0; line-height:1.55; max-width:340px;">
                      ${isBn
                        ? "অতিরিক্ত নিরাপত্তার জন্য Google বা Microsoft Authenticator যুক্ত করুন। এটি ১০০% অফলাইনে কাজ করে এবং পাসওয়ার্ড ভুলে গেলে দ্রুত রিকভারিতে সাহায্য করে।"
                        : "Link Google or Microsoft Authenticator for offline 6-digit OTP protection and instant self-service password recovery."}
                    </p>
                    <button type="button" class="btn btn-primary btn-sm" style="font-weight:700; margin-top:6px; min-height:38px; padding:0 16px;" onclick="App.openEnable2FAModal('${currentUser.id}')">
                      ${ic('shield', 14)} <span>${isBn ? "2FA চালু করুন (QR ও OTP যাচাই)" : "Turn On 2FA (Verify OTP)"}</span>
                    </button>
                  </div>
                `;
              }
              return `
                <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:12px; padding:16px; text-align:center;">
                  <div style="font-size:12.5px; font-weight:700; color:var(--text-main); margin-bottom:4px; display:flex; align-items:center; justify-content:center; gap:6px;">
                    <span style="color:var(--success); display:inline-flex;">${ic('checkCircle', 15)}</span>
                    <span>${isBn ? "আপনার 2FA সক্রিয় (চালু) আছে" : "Your 2FA Authenticator is Active"}</span>
                  </div>
                  <div id="activeUserQrContainer" style="display:flex; justify-content:center; margin:12px 0;">
                    ${window.App.renderUserQRCodeSVG(currentUser.twoFactorSecret, currentUser.username)}
                  </div>
                  ${typeof window.App.render2FAManualActions === 'function'
                    ? window.App.render2FAManualActions('user', currentUser.id, { align: 'center' })
                    : ''}
                  <p style="font-size:12px; color:var(--text-muted); margin:10px 0 0 0; line-height:1.5;">
                    ${isBn
                      ? "Google বা Microsoft Authenticator অ্যাপ দিয়ে ১০০% অফলাইনে কাজ করে। পাসওয়ার্ড রিকভারি এবং চাইলে সরাসরি লগইনে ব্যবহারযোগ্য।"
                      : "Works 100% offline with Google or Microsoft Authenticator for password recovery and optional direct login."}
                  </p>
                  ${currentUser.twoFactorUpdatedAt ? `
                    <div style="font-size:11px; color:var(--text-muted); margin-top:6px; font-variant-numeric:tabular-nums;">
                      ${isBn ? 'সর্বশেষ আপডেট:' : 'Last updated:'} ${new Date(currentUser.twoFactorUpdatedAt).toLocaleDateString(isBn ? 'bn-BD' : 'en-GB')}
                    </div>
                  ` : ''}
                  <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:8px; margin-top:12px;">
                    <button type="button" class="btn btn-sm btn-primary" style="font-weight:700;" onclick="App.openChange2FAModal('${currentUser.id}')">
                      ${ic('refreshCw', 14)} <span>${isBn ? "2FA পরিবর্তন করুন" : "Change 2FA"}</span>
                    </button>
                    <button type="button" class="btn btn-sm btn-outline" style="font-weight:700;" onclick="App.viewUser2FA('${currentUser.id}')">
                      ${ic('checkCircle', 14)} <span>${isBn ? "কোড যাচাই করুন" : "Test Code"}</span>
                    </button>
                    <button type="button" class="btn btn-sm btn-outline" style="font-weight:700; color:var(--danger); border-color:rgba(239,68,68,0.35);" onclick="App.openDisable2FAModal('${currentUser.id}')">
                      ${ic('lock', 14)} <span>${isBn ? "2FA বন্ধ করুন" : "Turn Off 2FA"}</span>
                    </button>
                  </div>
                </div>
              `;
            })()}

            <!-- Security Quick Tools -->
            <div style="display:flex; flex-direction:column; gap:10px;">
              <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:12px; padding:14px;">
                <h4 style="font-size:13px; font-weight:700; margin:0 0 4px 0; color:var(--text-main);">🔑 ${isBn ? "পাসওয়ার্ড পরিবর্তন করুন" : "Change Your Password"}</h4>
                <p style="font-size:11.5px; color:var(--text-muted); margin-bottom:10px;">
                  ${isBn ? "নিয়মিত পাসওয়ার্ড পরিবর্তন দোকানের ডেটা নিরাপদ রাখে।" : "Regularly updating passwords prevents unauthorized staff access."}
                </p>
                <button class="btn btn-sm btn-primary" onclick="App.openChangePasswordModal()" style="font-weight:700;">
                  🔒 ${isBn ? "পাসওয়ার্ড পরিবর্তন" : "Change Password"}
                </button>
              </div>

              <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:12px; padding:14px;">
                <h4 style="font-size:13px; font-weight:700; margin:0 0 4px 0; color:var(--text-main);">⏱️ ${isBn ? "অটো-লক ও নিষ্ক্রিয়তা নিরাপত্তা" : "Inactivity Auto-Lock"}</h4>
                <p style="font-size:11.5px; color:var(--text-muted); margin-bottom:10px;">
                  ${isBn ? "নির্দিষ্ট সময় মাউস বা কীবোর্ড ব্যবহার না করলে স্বয়ংক্রিয়ভাবে লক হবে।" : "Automatically lock screen after idle timeout to protect business data."}
                </p>
                <div style="display:flex; align-items:center; gap:8px;">
                  <select id="autoLockSelect" class="form-control" style="width:100%; height:36px; font-size:12px;" onchange="App.saveAutoLockSetting(this.value)">
                    <option value="0" ${(window.App.settings.autoLockMinutes || 0) == 0 ? 'selected' : ''}>${isBn ? 'বন্ধ' : 'Disabled'}</option>
                    <option value="5" ${(window.App.settings.autoLockMinutes || 0) == 5 ? 'selected' : ''}>${isBn ? '৫ মিনিট পর' : 'After 5 mins'}</option>
                    <option value="15" ${(window.App.settings.autoLockMinutes || 0) == 15 ? 'selected' : ''}>${isBn ? '১৫ মিনিট পর' : 'After 15 mins'}</option>
                    <option value="30" ${(window.App.settings.autoLockMinutes || 0) == 30 ? 'selected' : ''}>${isBn ? '৩০ মিনিট পর' : 'After 30 mins'}</option>
                    <option value="60" ${(window.App.settings.autoLockMinutes || 0) == 60 ? 'selected' : ''}>${isBn ? '১ ঘন্টা পর' : 'After 1 hour'}</option>
                  </select>
                </div>
              </div>

            </div>
          </div>
        </div>
      ` : ''}

      <!-- TAB 3: AUDIT LOGS WITH ADVANCED FILTERS & PAGINATION -->
      ${activeTab === 'audit' ? `
        <div class="card">
          <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div>
              <h3 class="card-title" style="font-size:15px; font-weight:700;">📜 ${isBn ? "বর্ণনামূলক ব্যবসায়িক ও নিরাপত্তা অডিট লগ (সকল মডিউল)" : "Universal Business & Security Audit Trail"}</h3>
              <div style="font-size:12px; color:var(--text-muted);">
                ${isBn ? "বিক্রয়, ক্রয়, স্টক, ব্যাংক, চেক, বেতন, ওয়ারেন্টি, ড্যামেজ, রিসাইকেল বিন ও সিকিউরিটির ১০০% স্বয়ংক্রিয় লগ।" : "100% automated audit trail of sales, purchases, inventory, bank, HR, warranty, recycle bin & security."}
              </div>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button class="btn btn-sm btn-outline" onclick="App.printAuditLogsReport()" style="font-weight:700;">
                🖨️ ${isBn ? "প্রিন্ট রিপোর্ট" : "Print Report"}
              </button>
              <button class="btn btn-sm btn-outline" onclick="App.exportAuditLogsCSV()" style="font-weight:700;">
                📥 ${isBn ? "এক্সপোর্ট CSV" : "Export CSV"}
              </button>
              ${isOwner ? `
                <button class="btn btn-sm btn-outline c-danger" onclick="App.clearAuditLogsPrompt()" style="font-weight:700;">
                  🗑️ ${isBn ? "লগ মুছুন" : "Clear Old Logs"}
                </button>
              ` : ''}
            </div>
          </div>

          <!-- 5-Card Live Audit Summary KPI Strip -->
          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(135px, 1fr)); gap:8px; margin-bottom:12px;">
            <div onclick="App.updateAuditFilter('actionType', 'all')" style="cursor:pointer; background:var(--bg-surface-alt); border:1px solid ${auditFilter.actionType === 'all' ? 'var(--primary)' : 'var(--border-color)'}; border-radius:10px; padding:10px 12px;">
              <div style="font-size:11px; color:var(--text-muted); font-weight:700;">📊 ${isBn ? "মোট অডিট লগ" : "Total Logs"}</div>
              <div style="font-size:18px; font-weight:700; color:var(--text-main); margin-top:2px;">${formatNumber(totalLogs)}</div>
              <div style="font-size:10px; color:var(--text-muted);">${isBn ? "সকল কার্যক্রম" : "All Recorded Events"}</div>
            </div>
            <div onclick="App.updateAuditFilter('dateRange', 'today')" style="cursor:pointer; background:var(--bg-surface-alt); border:1px solid ${auditFilter.dateRange === 'today' ? 'var(--primary)' : 'var(--border-color)'}; border-radius:10px; padding:10px 12px;">
              <div style="font-size:11px; color:var(--primary); font-weight:700;">📅 ${isBn ? "আজকের কার্যক্রম" : "Today's Activity"}</div>
              <div style="font-size:18px; font-weight:700; color:var(--primary); margin-top:2px;">${formatNumber(todayLogsCount)}</div>
              <div style="font-size:10px; color:var(--text-muted);">${isBn ? "আজকের এন্ট্রি" : "Logged Today"}</div>
            </div>
            <div onclick="App.updateAuditFilter('actionType', 'create')" style="cursor:pointer; background:var(--bg-surface-alt); border:1px solid ${auditFilter.actionType === 'create' ? '#10b981' : 'var(--border-color)'}; border-radius:10px; padding:10px 12px;">
              <div style="font-size:11px; color:#10b981; font-weight:700;">➕ ${isBn ? "নতুন এন্ট্রি" : "New Entries"}</div>
              <div style="font-size:18px; font-weight:700; color:#10b981; margin-top:2px;">${formatNumber(actCounts.create)}</div>
              <div style="font-size:10px; color:var(--text-muted);">${isBn ? "ভাউচার ও রেকর্ড তৈরি" : "Created Records"}</div>
            </div>
            <div onclick="App.updateAuditFilter('actionType', 'update')" style="cursor:pointer; background:var(--bg-surface-alt); border:1px solid ${auditFilter.actionType === 'update' ? '#f59e0b' : 'var(--border-color)'}; border-radius:10px; padding:10px 12px;">
              <div style="font-size:11px; color:#f59e0b; font-weight:700;">✏️ ${isBn ? "এডিট ও সংশোধন" : "Edits & Updates"}</div>
              <div style="font-size:18px; font-weight:700; color:#f59e0b; margin-top:2px;">${formatNumber(actCounts.update)}</div>
              <div style="font-size:10px; color:var(--text-muted);">${isBn ? "দাম, স্টক ও তথ্য বদল" : "Modified Records"}</div>
            </div>
            <div onclick="App.updateAuditFilter('actionType', 'delete')" style="cursor:pointer; background:var(--bg-surface-alt); border:1px solid ${auditFilter.actionType === 'delete' ? '#ef4444' : 'var(--border-color)'}; border-radius:10px; padding:10px 12px;">
              <div style="font-size:11px; color:#ef4444; font-weight:700;">🗑️ ${isBn ? "ডিলিট ও রিভার্সাল" : "Deletes & Reversals"}</div>
              <div style="font-size:18px; font-weight:700; color:#ef4444; margin-top:2px;">${formatNumber(actCounts.delete)}</div>
              <div style="font-size:10px; color:var(--text-muted);">${isBn ? "রিস্টোর:" : "Restored:"} ${formatNumber(actCounts.restore)}</div>
            </div>
          </div>

          <!-- Filter Toolbar Mobile Responsive Grid -->
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:10px; margin-bottom:14px;">
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(135px, 1fr)); gap:8px;">
              <div>
                <label class="form-label" style="font-size:11px; margin-bottom:3px;">📅 ${isBn ? "তারিখ" : "Date Range"}</label>
                <select id="auditFilterDate" class="form-control" style="height:34px; font-size:11.5px;" onchange="App.updateAuditFilter('dateRange', this.value)">
                  <option value="all" ${auditFilter.dateRange === 'all' ? 'selected' : ''}>${isBn ? 'সকল সময়' : 'All Time'}</option>
                  <option value="today" ${auditFilter.dateRange === 'today' ? 'selected' : ''}>${isBn ? 'আজকের লগ' : 'Today'}</option>
                  <option value="yesterday" ${auditFilter.dateRange === 'yesterday' ? 'selected' : ''}>${isBn ? 'গতকাল' : 'Yesterday'}</option>
                  <option value="last_7_days" ${auditFilter.dateRange === 'last_7_days' ? 'selected' : ''}>${isBn ? 'বিগত ৭ দিন' : 'Last 7 Days'}</option>
                  <option value="this_month" ${auditFilter.dateRange === 'this_month' ? 'selected' : ''}>${isBn ? 'এই মাস' : 'This Month'}</option>
                  <option value="custom" ${auditFilter.dateRange === 'custom' ? 'selected' : ''}>${isBn ? 'কাস্টম তারিখ...' : 'Custom Range...'}</option>
                </select>
              </div>

              <div>
                <label class="form-label" style="font-size:11px; margin-bottom:3px;">🔍 ${isBn ? "মডিউল (খাত)" : "Module"}</label>
                <select id="auditFilterModule" class="form-control" style="height:34px; font-size:11.5px;" onchange="App.updateAuditFilter('module', this.value)">
                  <option value="all" ${auditFilter.module === 'all' ? 'selected' : ''}>${isBn ? 'সকল মডিউল' : 'All Modules'} (${totalLogs})</option>
                  <option value="pos" ${auditFilter.module === 'pos' ? 'selected' : ''}>🛒 ${isBn ? 'বিক্রয় ও POS' : 'POS & Sales'} (${modCounts.pos})</option>
                  <option value="purchase" ${auditFilter.module === 'purchase' ? 'selected' : ''}>🚚 ${isBn ? 'ক্রয়, মহাজন ও PO' : 'Purchase & Supplier'} (${modCounts.purchase})</option>
                  <option value="inventory" ${auditFilter.module === 'inventory' ? 'selected' : ''}>📦 ${isBn ? 'স্টক, পণ্য ও ওয়ারেন্টি' : 'Inventory & Warranty'} (${modCounts.inventory})</option>
                  <option value="customer" ${auditFilter.module === 'customer' ? 'selected' : ''}>👥 ${isBn ? 'কাস্টমার, বাকি ও EMI' : 'Customer, Due & EMI'} (${modCounts.customer})</option>
                  <option value="expense" ${auditFilter.module === 'expense' ? 'selected' : ''}>💸 ${isBn ? 'খরচ, আয় ও ভ্যাট' : 'Expense, Income & VAT'} (${modCounts.expense})</option>
                  <option value="bank" ${auditFilter.module === 'bank' ? 'selected' : ''}>🏦 ${isBn ? 'ব্যাংক, চেক ও মূলধন' : 'Bank, Cheque & Capital'} (${modCounts.bank})</option>
                  <option value="hr" ${auditFilter.module === 'hr' ? 'selected' : ''}>👔 ${isBn ? 'স্টাফ বেতন, লোন ও ছুটি' : 'HR Payroll, Loan & Leave'} (${modCounts.hr})</option>
                  <option value="delivery" ${auditFilter.module === 'delivery' ? 'selected' : ''}>🛵 ${isBn ? 'কুরিয়ার ও ডেলিভারি' : 'Courier & Delivery'} (${modCounts.delivery})</option>
                  <option value="closing" ${auditFilter.module === 'closing' ? 'selected' : ''}>💵 ${isBn ? 'ক্যাশ ক্লোজিং ও অর্থবছর' : 'Cash & Fiscal Closing'} (${modCounts.closing})</option>
                  <option value="recycle" ${auditFilter.module === 'recycle' ? 'selected' : ''}>♻️ ${isBn ? 'রিসাইকেল বিন ও রিস্টোর' : 'Recycle Bin & Restore'} (${modCounts.recycle})</option>
                  <option value="security" ${auditFilter.module === 'security' ? 'selected' : ''}>🛡️ ${isBn ? 'সিকিউরিটি ও সিস্টেম' : 'Security & System'} (${modCounts.security})</option>
                </select>
              </div>

              <div>
                <label class="form-label" style="font-size:11px; margin-bottom:3px;">⚡ ${isBn ? "অ্যাকশন ধরন" : "Action Type"}</label>
                <select id="auditFilterActionType" class="form-control" style="height:34px; font-size:11.5px;" onchange="App.updateAuditFilter('actionType', this.value)">
                  <option value="all" ${auditFilter.actionType === 'all' ? 'selected' : ''}>${isBn ? 'সকল ধরন' : 'All Actions'}</option>
                  <option value="create" ${auditFilter.actionType === 'create' ? 'selected' : ''}>➕ ${isBn ? 'নতুন এন্ট্রি (Create)' : 'Created / Added'} (${actCounts.create})</option>
                  <option value="update" ${auditFilter.actionType === 'update' ? 'selected' : ''}>✏️ ${isBn ? 'এডিট / সংশোধন (Update)' : 'Updated / Edited'} (${actCounts.update})</option>
                  <option value="delete" ${auditFilter.actionType === 'delete' ? 'selected' : ''}>🗑️ ${isBn ? 'ডিলিট / রিভার্সাল (Delete)' : 'Deleted / Reversed'} (${actCounts.delete})</option>
                  <option value="restore" ${auditFilter.actionType === 'restore' ? 'selected' : ''}>↩️ ${isBn ? 'রিস্টোর (Restore)' : 'Restored'} (${actCounts.restore})</option>
                  <option value="security" ${auditFilter.actionType === 'security' ? 'selected' : ''}>🛡️ ${isBn ? 'সিকিউরিটি ও লগইন' : 'Security & Auth'} (${actCounts.security})</option>
                </select>
              </div>

              <div>
                <label class="form-label" style="font-size:11px; margin-bottom:3px;">👤 ${isBn ? "স্টাফ" : "Staff Member"}</label>
                <select id="auditFilterUser" class="form-control" style="height:34px; font-size:11.5px;" onchange="App.updateAuditFilter('userId', this.value)">
                  <option value="all" ${auditFilter.userId === 'all' ? 'selected' : ''}>${isBn ? 'সকল ব্যবহারকারী' : 'All Users'}</option>
                  ${users.map(u => `
                    <option value="${u.id}" ${auditFilter.userId === u.id ? 'selected' : ''}>${escapeHtml(u.name || u.username)}</option>
                  `).join('')}
                </select>
              </div>

              <div>
                <label class="form-label" style="font-size:11px; margin-bottom:3px;">🔎 ${isBn ? "সার্চ" : "Search Details"}</label>
                <input type="text" id="auditSearchInput" class="form-control" style="height:34px; font-size:11.5px;" placeholder="${isBn ? 'ভাউচার #, নাম, কারণ...' : 'Search voucher #, note...'}" value="${escapeHtml(auditFilter.searchQuery || '')}" oninput="App.debounceAuditSearch(this.value)" />
              </div>
            </div>

            ${auditFilter.dateRange === 'custom' ? `
              <div style="display:flex; gap:8px; margin-top:8px; align-items:center; flex-wrap:wrap;">
                <input type="date" class="form-control" style="height:34px; font-size:11.5px; flex:1;" value="${auditFilter.customStart || ''}" onchange="App.updateAuditFilter('customStart', this.value)" />
                <span style="color:var(--text-muted); font-size:11.5px;">${isBn ? 'হতে' : 'to'}</span>
                <input type="date" class="form-control" style="height:34px; font-size:11.5px; flex:1;" value="${auditFilter.customEnd || ''}" onchange="App.updateAuditFilter('customEnd', this.value)" />
              </div>
            ` : ''}
          </div>

          <!-- Audit Log Records -->
          ${pagedLogs.length === 0 ? `
            <div class="empty-state">
              <div style="font-size:32px; margin-bottom:6px;">📋</div>
              <p style="font-size:12.5px;">${isBn ? "নির্বাচিত ফিল্টারে কোনো অডিট রেকর্ড পাওয়া যায়নি।" : "No audit log records match the selected filters."}</p>
            </div>
          ` : `
            <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:16px;">
              ${pagedLogs.map(log => {
                const m = (log.module || 'security').toLowerCase();
                const modMeta = {
                  pos:       { badge: 'bg-primary-lt', icon: '🛒', labelBn: 'বিক্রয় ও POS', labelEn: 'POS & Sales' },
                  purchase:  { badge: 'bg-info-lt',    icon: '🚚', labelBn: 'ক্রয় ও মহাজন', labelEn: 'Purchase' },
                  inventory: { badge: 'bg-info-lt',    icon: '📦', labelBn: 'স্টক ও পণ্য', labelEn: 'Inventory' },
                  customer:  { badge: 'bg-warning-lt', icon: '👥', labelBn: 'কাস্টমার ও বাকি', labelEn: 'Customer' },
                  expense:   { badge: 'bg-danger-lt',  icon: '💸', labelBn: 'খরচ, আয় ও ভ্যাট', labelEn: 'Expense/VAT' },
                  bank:      { badge: 'bg-primary-lt', icon: '🏦', labelBn: 'ব্যাংক ও চেক', labelEn: 'Banking' },
                  hr:        { badge: 'bg-success-lt', icon: '👔', labelBn: 'স্টাফ ও বেতন', labelEn: 'HR & Payroll' },
                  delivery:  { badge: 'bg-warning-lt', icon: '🛵', labelBn: 'ডেলিভারি', labelEn: 'Delivery' },
                  closing:   { badge: 'bg-success-lt', icon: '💵', labelBn: 'ক্যাশ ক্লোজিং', labelEn: 'Cash Closing' },
                  recycle:   { badge: 'bg-danger-lt',  icon: '♻️', labelBn: 'রিসাইকেল বিন', labelEn: 'Recycle Bin' },
                  security:  { badge: 'bg-danger-lt',  icon: '🛡️', labelBn: 'সিকিউরিটি', labelEn: 'Security' }
                }[m] || { badge: 'bg-info-lt', icon: '📋', labelBn: m.toUpperCase(), labelEn: m.toUpperCase() };

                const at = (log.actionType || 'create').toLowerCase();
                const actMeta = {
                  create:   { badge: 'bg-success-lt', labelBn: '➕ নতুন এন্ট্রি', labelEn: '➕ Created' },
                  update:   { badge: 'bg-warning-lt', labelBn: '✏️ সংশোধন', labelEn: '✏️ Updated' },
                  delete:   { badge: 'bg-danger-lt',  labelBn: '🗑️ ডিলিট/রিভার্স', labelEn: '🗑️ Deleted' },
                  restore:  { badge: 'bg-info-lt',    labelBn: '↩️ রিস্টোর', labelEn: '↩️ Restored' },
                  security: { badge: 'bg-primary-lt', labelBn: '🛡️ সিকিউরিটি', labelEn: '🛡️ Security' }
                }[at] || { badge: 'bg-info-lt', labelBn: '⚡ ইভেন্ট', labelEn: '⚡ Event' };

                const refDisplay = log.referenceId || log.targetId || '';

                return `
                  <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:8px; padding:10px 12px; display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
                    <div style="display:flex; gap:8px; align-items:flex-start; flex:1; min-width:0;">
                      <div style="width:34px; height:34px; border-radius:8px; background:var(--bg-surface-alt); border:1px solid var(--border-color); display:flex; align-items:center; justify-content:center; font-size:16px; flex-shrink:0;">
                        ${modMeta.icon}
                      </div>
                      <div style="flex:1; min-width:0;">
                        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:3px;">
                          <span class="stat-badge ${modMeta.badge}" style="font-size:10px;">${escapeHtml(isBn ? modMeta.labelBn : modMeta.labelEn)}</span>
                          <span class="stat-badge ${actMeta.badge}" style="font-size:10px;">${escapeHtml(isBn ? actMeta.labelBn : actMeta.labelEn)}</span>
                          <strong style="font-size:12.5px; color:var(--text-main);">${escapeHtml(log.action || 'Event')}</strong>
                          ${refDisplay ? `<span style="font-size:10.5px; font-family:monospace; background:var(--bg-surface-alt); border:1px solid var(--border-color); padding:1px 6px; border-radius:4px; color:var(--primary); font-weight:700;">#${escapeHtml(String(refDisplay))}</span>` : ''}
                        </div>
                        <div style="font-size:11.5px; color:var(--text-muted); line-height:1.45; word-break:break-word;">
                          ${escapeHtml(isBn ? (log.descBn || log.details || log.descEn || '') : (log.descEn || log.details || log.descBn || ''))}
                        </div>
                        <div style="font-size:10.5px; color:var(--text-muted); margin-top:4px; display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                          <span>👤 <strong>${escapeHtml(log.userName || log.username || 'System')}</strong> (${escapeHtml(log.role || log.userRole || 'owner')})</span>
                          <span>🕒 ${formatDateTimeFriendly(log.timestamp || log.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

            <!-- Universal Pagination -->
            <div style="display:flex; justify-content:flex-end; margin-top:12px;">${auditPaginationHtml}</div>
          `}
        </div>
      ` : ''}
    `;
  };

  window.App.renderSecurity = renderSecurity;

  // VIEW 21: MORE MENU (REORGANIZED WITH REAL-TIME SEARCH & CHALLANS IN AUDIT/COMPLIANCE)
  
  window.App.openLeftDrawer = function() {
    const drawer = document.getElementById("leftDrawer");
    const backdrop = document.getElementById("drawerBackdrop");
    if (!drawer || !backdrop) return;
    const shopNameEl = document.getElementById("drawerShopName");
    const shopLogoEl = document.getElementById("drawerShopLogo");
    if (shopNameEl && window.App?.settings?.shopName) {
      shopNameEl.textContent = window.App.settings.shopName;
    }
    if (shopLogoEl && window.App?.settings?.shopName) {
      const name = window.App.settings.shopName;
      const initials = name.split(" ").map(w => w[0]).join("").slice(0, 3).toUpperCase();
      shopLogoEl.textContent = initials || "SMP";
    }
    const content = document.getElementById("leftDrawerContent");
    if (content && (!content.innerHTML.trim() || typeof renderMoreMenu === "function")) {
      Promise.resolve(renderMoreMenu(content)).then(() => {
        if (((window.App?.currentLang || "en") === "en") && typeof translateDOMTree === "function") {
          setTimeout(() => translateDOMTree(content), 15);
        }
      });
    }
    backdrop.style.opacity = "1";
    backdrop.style.pointerEvents = "auto";
    drawer.style.transform = "translateX(0)";
    document.body.style.overflow = "hidden";
  };

  window.App.closeLeftDrawer = function() {
    const drawer = document.getElementById("leftDrawer");
    const backdrop = document.getElementById("drawerBackdrop");
    if (!drawer || !backdrop) return;
    backdrop.style.opacity = "0";
    backdrop.style.pointerEvents = "none";
    drawer.style.transform = "translateX(-100%)";
    document.body.style.overflow = "";
  };

  window.App.handleDrawerItemClick = function(e) {
    if (
      e.target.closest(".more-cat-header") ||
      e.target.closest(".more-expand-btn") ||
      e.target.closest(".more-search-flex")
    ) {
      return;
    }
    const actionable =
      e.target.closest(".more-sub-list-item") ||
      e.target.closest(".more-item-click-area") ||
      e.target.closest(".more-dev-card");
    if (actionable) {
      setTimeout(() => {
        window.App.closeLeftDrawer();
      }, 45);
    }
  };

  window.App.toggleMoreCategoryExpand = function(catId, headerEl, event) {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    const groupEl = headerEl ? headerEl.closest(".more-cat-group") : null;
    if (!groupEl) return;
    const isNowExpanded = !groupEl.classList.contains("is-cat-expanded");
    groupEl.classList.toggle("is-cat-expanded", isNowExpanded);
    groupEl.setAttribute("data-manual-cat-expanded", isNowExpanded ? "1" : "0");
    const gridEl = groupEl.querySelector(".more-grid");
    if (gridEl) {
      gridEl.style.setProperty("display", isNowExpanded ? "flex" : "none", "important");
    }
  };

  window.App.toggleMoreModuleExpand = function(modId, btnEl, event) {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    const itemEl = btnEl ? btnEl.closest(".more-item") : null;
    if (!itemEl) return;
    const isNowExpanded = !itemEl.classList.contains("is-expanded");
    itemEl.classList.toggle("is-expanded", isNowExpanded);
    itemEl.setAttribute("data-manual-expanded", isNowExpanded ? "1" : "0");
    if (btnEl) {
      btnEl.setAttribute("aria-expanded", isNowExpanded ? "true" : "false");
    }
    const subListEl = itemEl.querySelector(".more-sub-list");
    if (subListEl) {
      subListEl.style.setProperty("display", isNowExpanded ? "flex" : "none", "important");
    }
  };

  window.App.getPinnedMoreModules = function() {
    try {
      const saved = localStorage.getItem("smp_pinned_more_modules_v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return ["sales", "cash_ledger", "due", "invoices"];
  };

  window.App.togglePinMoreModule = function(modId, event) {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    const current = window.App.getPinnedMoreModules();
    const idx = current.indexOf(modId);
    if (idx >= 0) {
      current.splice(idx, 1);
    } else {
      current.push(modId);
    }
    try {
      localStorage.setItem("smp_pinned_more_modules_v1", JSON.stringify(current));
    } catch (_) {}

    // Re-render both drawer and main view if open
    const drawerContent = document.getElementById("leftDrawerContent");
    if (drawerContent && drawerContent.innerHTML.trim()) {
      renderMoreMenu(drawerContent);
    }
    const viewContainer = document.getElementById("viewContainer");
    if (window.App.currentView === "more" && viewContainer) {
      renderMoreMenu(viewContainer);
    }
  };

  window.App.runMoreSubAction = async function(actionKey, event, isOverrideAllowed = false) {
    if (event) {
      event.stopPropagation();
    }
    window.App.closeLeftDrawer();

    const subPermKey = (typeof window.App.getSubActionPermKey === "function") ? window.App.getSubActionPermKey(actionKey) : null;
    if (subPermKey && !isOverrideAllowed && !window.App.hasPermission(subPermKey)) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const subTitle = (typeof window.App.getSubActionTitle === "function")
        ? window.App.getSubActionTitle(actionKey, isBn)
        : (isBn ? "এই সাব-মডিউল বা কার্যক্রম" : "This Sub-Module / Action");
      window.App.guardAction(subPermKey, subTitle, () => {
        window.App.runMoreSubAction(actionKey, null, true);
      });
      return;
    }

    switch (actionKey) {
      // Accounting, Cash & Ledgers sub-modules
      case "cash_ledger":
        return App.navigate("cash_ledger", true, isOverrideAllowed);
      case "cash_closing":
        return App.navigate("cash_closing", true, isOverrideAllowed);
      case "bank_ledger":
        return App.navigate("bank_ledger", true, isOverrideAllowed);
      case "bank_add":
        await App.navigate("bank_ledger", true, true);
        if (typeof App.openAddBankAccountModal === "function") App.openAddBankAccountModal(true);
        return;
      case "bank_deposit":
        await App.navigate("bank_ledger", true, true);
        if (typeof App.openBankDepositModal === "function") App.openBankDepositModal(true);
        return;
      case "bank_withdraw":
        await App.navigate("bank_ledger", true, true);
        if (typeof App.openBankWithdrawModal === "function") App.openBankWithdrawModal(true);
        return;
      case "capital":
        return App.navigate("capital", true, isOverrideAllowed);
      case "capital_add":
        await App.navigate("capital", true, true);
        if (typeof App.openAddCapitalModal === "function") App.openAddCapitalModal(true);
        return;
      case "drawing_add":
        await App.navigate("capital", true, true);
        if (typeof App.openAddDrawingModal === "function") App.openAddDrawingModal(true);
        return;
      case "expenses":
        return App.navigate("expenses", true, isOverrideAllowed);
      case "income":
        return App.navigate("income", true, isOverrideAllowed);
      case "recurring":
        return App.navigate("recurring", true, isOverrideAllowed);
      case "due_customers":
        window.App.dueTab = "customers";
        return App.navigate("due", true, isOverrideAllowed);
      case "due_suppliers":
        window.App.dueTab = "suppliers";
        return App.navigate("due", true, isOverrideAllowed);
      case "due_history":
        window.App.dueTab = "history";
        return App.navigate("due", true, isOverrideAllowed);
      case "emi_ledger":
        return App.navigate("emi_ledger", true, isOverrideAllowed);
      case "emi_new_modal":
        await App.navigate("emi_ledger", true, true);
        if (typeof App.openCreateEmiModal === "function") App.openCreateEmiModal(null, true);
        return;
      case "staff_payroll":
        window.App.staffPayrollTab = "roster";
        return App.navigate("staff_payroll", true, isOverrideAllowed);
      case "staff_attendance_tab":
        window.App.staffPayrollTab = "attendance";
        return App.navigate("staff_payroll", true, isOverrideAllowed);
      case "staff_salary_sheet_tab":
        window.App.staffPayrollTab = "salary_sheet";
        return App.navigate("staff_payroll", true, isOverrideAllowed);
      case "staff_loans_tab":
        window.App.staffPayrollTab = "loans";
        return App.navigate("staff_payroll", true, isOverrideAllowed);
      case "staff_leaves_tab":
        window.App.staffPayrollTab = "leaves";
        return App.navigate("staff_payroll", true, isOverrideAllowed);
      case "staff_pay_modal":
        await App.navigate("staff_payroll", true, true);
        if (typeof App.openPayStaffSalaryModal === "function") App.openPayStaffSalaryModal("", true);
        return;
      case "cheque_register":
        return App.navigate("cheque_register", true, isOverrideAllowed);
      case "cheque_new_modal":
        await App.navigate("cheque_register", true, true);
        if (typeof App.openAddChequeModal === "function") App.openAddChequeModal(true);
        return;
      case "fixed_assets":
        return App.navigate("fixed_assets", true, isOverrideAllowed);
      case "asset_new_modal":
        await App.navigate("fixed_assets", true, true);
        if (typeof App.openAddFixedAssetModal === "function") App.openAddFixedAssetModal(true);
        return;

      // Procurement & Stock sub-modules
      case "purchases":
        return App.navigate("purchases", true, isOverrideAllowed);
      case "purchase_orders":
        return App.navigate("purchase_orders", true, isOverrideAllowed);
      case "po_new_modal":
        await App.navigate("purchase_orders", true, true);
        if (typeof App.openCreatePurchaseOrderModal === "function") App.openCreatePurchaseOrderModal(true);
        return;
      case "purchase_returns":
        return App.navigate("purchase_returns", true, isOverrideAllowed);
      case "purchase_return_new":
        await App.navigate("purchase_returns", true, true);
        if (typeof App.openPurchaseReturnModal === "function") App.openPurchaseReturnModal(true);
        return;
      case "suppliers":
        return App.navigate("suppliers", true, isOverrideAllowed);
      case "batches":
        return App.navigate("batches", true, isOverrideAllowed);
      case "expiry":
        return App.navigate("expiry", true, isOverrideAllowed);
      case "stock_history":
        return App.navigate("stock_history", true, isOverrideAllowed);
      case "stock_audit":
        window.App.stockAuditTab = "sheet";
        return App.navigate("stock_audit", true, isOverrideAllowed);
      case "stock_audit_history":
        window.App.stockAuditTab = "history";
        return App.navigate("stock_audit", true, isOverrideAllowed);
      case "products":
        return App.navigate("products", true, isOverrideAllowed);
      case "smart_reorder":
        return App.navigate("smart_reorder", true, isOverrideAllowed);
      case "damage_register":
      case "damage_writeoff":
        return App.navigate("damage_register", true, isOverrideAllowed);
      case "damage_new_modal":
        await App.navigate("damage_register", true, true);
        if (typeof App.openCreateDamageVoucherModal === "function") App.openCreateDamageVoucherModal(true);
        return;

      // Sales Operations & Customers sub-modules
      case "sales":
        return App.navigate("sales", true, isOverrideAllowed);
      case "quotations":
        return App.navigate("quotations", true, isOverrideAllowed);
      case "quotation_new_modal":
        await App.navigate("quotations", true, true);
        if (typeof App.openCreateQuotationModal === "function") App.openCreateQuotationModal(true);
        return;
      case "deliveries":
        return App.navigate("deliveries", true, isOverrideAllowed);
      case "delivery_new_modal":
        await App.navigate("deliveries", true, true);
        if (typeof App.openAddDeliveryModal === "function") App.openAddDeliveryModal(null, true);
        return;
      case "sales_returns":
        return App.navigate("sales_returns", true, isOverrideAllowed);
      case "sales_return_new":
        await App.navigate("sales_returns", true, true);
        if (typeof App.openSalesReturnModal === "function") App.openSalesReturnModal(true);
        return;
      case "warranty_center":
      case "warranty_lookup":
        return App.navigate("warranty_center", true, isOverrideAllowed);
      case "warranty_new_modal":
        await App.navigate("warranty_center", true, true);
        if (typeof App.openDirectWarrantyJobModal === "function") App.openDirectWarrantyJobModal(true);
        return;
      case "customers":
        return App.navigate("customers", true, isOverrideAllowed);
      case "loyalty_center":
      case "loyalty_credit":
        return App.navigate("loyalty_center", true, isOverrideAllowed);
      case "coupon_new_modal":
        window.App.loyaltyCenterTab = "coupons";
        await App.navigate("loyalty_center", true, true);
        if (typeof App.openCreateCouponModal === "function") App.openCreateCouponModal(true);
        return;
      case "barcode":
        return App.navigate("barcode", true, isOverrideAllowed);

      // Reports, Challans, Audit & Compliance sub-modules
      case "invoices_all":
        window.App.invoiceHubFilterType = "ALL";
        return App.navigate("invoices", true, isOverrideAllowed);
      case "invoices_sales":
        window.App.invoiceHubFilterType = "SALE";
        return App.navigate("invoices", true, isOverrideAllowed);
      case "invoices_purchases":
        window.App.invoiceHubFilterType = "PURCHASE";
        return App.navigate("invoices", true, isOverrideAllowed);
      case "invoices_expenses":
        window.App.invoiceHubFilterType = "EXPENSE";
        return App.navigate("invoices", true, isOverrideAllowed);
      case "reports":
        return App.navigate("reports", true, isOverrideAllowed);
      case "acc_trial_balance":
        if (window.AccountingEngine) return window.AccountingEngine.openAccountingCenterModal("trial_balance");
        return App.navigate("reports", true, isOverrideAllowed);
      case "acc_statements":
        if (window.AccountingEngine) return window.AccountingEngine.openAccountingCenterModal("statements");
        return App.navigate("reports", true, isOverrideAllowed);
      case "acc_ledger":
        if (window.AccountingEngine) return window.AccountingEngine.openAccountingCenterModal("ledger");
        return App.navigate("reports", true, isOverrideAllowed);
      case "acc_journal":
        if (window.AccountingEngine) return window.AccountingEngine.openAccountingCenterModal("journal");
        return App.navigate("reports", true, isOverrideAllowed);
      case "acc_reconciliation":
        if (window.AccountingEngine) return window.AccountingEngine.openAccountingCenterModal("reconciliation");
        return App.navigate("audit", true, isOverrideAllowed);
      case "inventory_valuation":
        return App.navigate("inventory_valuation", true, isOverrideAllowed);
      case "vat_ledger":
        return App.navigate("vat_ledger", true, isOverrideAllowed);
      case "fiscal_closing":
        return App.openFiscalYearClosingModal();
      case "audit":
        return App.navigate("audit", true, isOverrideAllowed);
      case "audit_diagnostics":
        await App.navigate("audit", true, true);
        if (typeof App.runLiveAuditDiagnostics === "function") App.runLiveAuditDiagnostics();
        return;
      case "audit_certificate":
        await App.navigate("audit", true, true);
        if (typeof App.openAuditCertificateModal === "function") App.openAuditCertificateModal();
        return;

      // Settings, Security & Master Data sub-modules
      case "security":
        return App.navigate("security", true, isOverrideAllowed);
      case "categories":
        App.categoryTab = "all";
        return App.navigate("categories", true, isOverrideAllowed);
      case "units":
        App.categoryTab = "unit";
        return App.navigate("categories", true, isOverrideAllowed);
      case "backup":
        return App.navigate("backup", true, isOverrideAllowed);
      case "recycle_bin":
        return App.navigate("recycle_bin", true, isOverrideAllowed);
      case "settings":
        return App.navigate("settings", true, isOverrideAllowed);
      case "thermal_printer":
        return App.navigate("thermal_printer", true, isOverrideAllowed);
      case "help":
        return App.navigate("help", true, isOverrideAllowed);
      default:
        return App.navigate(actionKey, true, isOverrideAllowed);
    }
  };

  window.App.filterMoreMenu = function(query, inputEl = null) {
    const q = (query || "").trim().toLowerCase();
    const roots = inputEl && inputEl.closest(".more-hub-root")
      ? [inputEl.closest(".more-hub-root")]
      : Array.from(document.querySelectorAll(".more-hub-root"));

    roots.forEach(root => {
      const clearBtn = root.querySelector(".more-search-clear-btn");
      const emptyState = root.querySelector(".more-empty-state");

      if (clearBtn) {
        clearBtn.style.display = q ? "flex" : "none";
      }

      const groups = root.querySelectorAll(".more-cat-group[data-cat]");
      let totalVisible = 0;

      groups.forEach(grp => {
        const items = grp.querySelectorAll(".more-item");
        let grpVisibleCount = 0;
        items.forEach(item => {
          const text = (item.innerText || "").toLowerCase();
          const keywords = (item.getAttribute("data-keywords") || "").toLowerCase();
          const subListEl = item.querySelector(".more-sub-list");
          if (!q || text.includes(q) || keywords.includes(q)) {
            item.style.setProperty("display", "flex", "important");
            if (q) {
              item.classList.add("is-expanded");
              if (subListEl) subListEl.style.setProperty("display", "flex", "important");
            } else {
              const wasManual = item.getAttribute("data-manual-expanded") === "1";
              item.classList.toggle("is-expanded", wasManual);
              if (subListEl) subListEl.style.setProperty("display", wasManual ? "flex" : "none", "important");
            }
            grpVisibleCount++;
            totalVisible++;
          } else {
            item.style.setProperty("display", "none", "important");
          }
        });

        const gridEl = grp.querySelector(".more-grid");
        if (q) {
          const showGrp = grpVisibleCount > 0;
          grp.style.display = showGrp ? "block" : "none";
          grp.classList.toggle("is-cat-expanded", showGrp);
          if (gridEl) gridEl.style.setProperty("display", showGrp ? "flex" : "none", "important");
        } else {
          grp.style.display = "block";
          const wasCatManual = grp.getAttribute("data-manual-cat-expanded") === "1";
          grp.classList.toggle("is-cat-expanded", wasCatManual);
          if (gridEl) gridEl.style.setProperty("display", wasCatManual ? "flex" : "none", "important");
        }
      });

      const devCardWrap = root.querySelector(".more-dev-wrap");
      if (devCardWrap) {
        if (!q) {
          devCardWrap.style.display = "block";
        } else {
          const devKw = (devCardWrap.getAttribute("data-keywords") || "").toLowerCase();
          const devMatch = devKw.includes(q) || (devCardWrap.innerText || "").toLowerCase().includes(q);
          devCardWrap.style.display = devMatch ? "block" : "none";
          if (devMatch) totalVisible++;
        }
      }

      if (emptyState) {
        emptyState.style.display = (totalVisible === 0) ? "block" : "none";
      }
    });
  };

  window.App.setMoreMenuCategory = function(catId, btnEl) {
    const root = btnEl ? btnEl.closest(".more-hub-root") : document.querySelector(".more-hub-root");
    if (!root) return;
    root.setAttribute("data-active-cat", catId || "all");

    root.querySelectorAll(".more-cat-tab").forEach(tab => {
      const isAct = tab.getAttribute("data-cat-tab") === (catId || "all");
      tab.className = `btn btn-xs more-cat-tab ${isAct ? "btn-primary" : "btn-ghost"}`;
    });

    const input = root.querySelector(".more-search-input");
    window.App.filterMoreMenu(input ? input.value : "", input);
  };

  window.App.clearMoreMenuSearch = function(btnEl = null) {
    const root = btnEl && btnEl.closest(".more-hub-root")
      ? btnEl.closest(".more-hub-root")
      : document.querySelector(".more-hub-root");
    if (!root) return;
    const input = root.querySelector(".more-search-input");
    if (input) {
      input.value = "";
      input.focus();
      window.App.filterMoreMenu("", input);
    }
  };

  async function renderMoreMenu(container) {
    const pinnedIds = window.App.getPinnedMoreModules();

    const SECTIONS = [
      {
        id: "accounting",
        icon: "💰",
        titleEn: "Accounting, Cash & Ledgers",
        titleBn: "আর্থিক খাতা ও ক্যাশ বুক",
        items: [
          {
            id: "cash_ledger",
            icon: "📖",
            titleEn: "Cash Ledger (Cash Book)",
            titleBn: "ক্যাশ খতিয়ান (রোকড় বই)",
            subEn: "Daily cash inflow, outflow, running balance & cash book",
            subBn: "দৈনিক নগদ জমা-খরচ ও চলমান ক্যাশ ব্যালেন্স খতিয়ান",
            nav: "App.navigate('cash_ledger')",
            keywords: "cash ledger rokor boi joma khoroch ক্যাশ লেজার রোকড় বই খতিয়ান জমা খরচ",
            subs: [
              { labelEn: "📖 Cash Book", labelBn: "📖 রোকড় বই দেখুন", action: "cash_ledger" },
              { labelEn: "💵 Daily Cash Closing", labelBn: "💵 দৈনিক ক্যাশ হিসাব", action: "cash_closing" },
              { labelEn: "💸 Shop Expenses", labelBn: "💸 খরচ খাতা", action: "expenses" }
            ]
          },
          {
            id: "cash_closing",
            icon: "💵",
            titleEn: "Cash Closing",
            titleBn: "দৈনিক ক্যাশ হিসাব",
            subEn: "Daily cash drawer counting, opening & closing reconciliation",
            subBn: "ক্যাশ ড্রয়ার গণনা, প্রারম্ভিক ও সমাপনী ক্যাশ মিলকরণ",
            nav: "App.navigate('cash_closing')",
            keywords: "cash closing drawer hisab ক্যাশ ড্রয়ার সমাপ্তি স্থিতি ক্লোজিং হিসাব",
            subs: [
              { labelEn: "💵 Drawer Closing", labelBn: "💵 ক্যাশ ক্লোজিং ও গণনা", action: "cash_closing" },
              { labelEn: "📖 Cash Ledger", labelBn: "📖 ক্যাশ খতিয়ান", action: "cash_ledger" }
            ]
          },
          {
            id: "bank_ledger",
            icon: "🏦",
            titleEn: "Bank & Wallet Ledger",
            titleBn: "ব্যাংক ও ওয়ালেট খতিয়ান",
            subEn: "Bank accounts, bKash/Nagad/Rocket MFS balances & statements",
            subBn: "ব্যাংক একাউন্ট ও মোবাইল ব্যাংকিং (বিকাশ/নগদ) লেনদেন খতিয়ান",
            nav: "App.navigate('bank_ledger')",
            keywords: "bank ledger statement bkash nagad rocket ব্যাংক লেনদেন বিকাশ নগদ রকেট স্টেটমেন্ট",
            subs: [
              { labelEn: "🏦 Accounts & Ledger", labelBn: "🏦 সকল হিসাব ও স্টেটমেন্ট", action: "bank_ledger" },
              { labelEn: "➕ Add Account", labelBn: "➕ নতুন হিসাব যোগ", action: "bank_add" },
              { labelEn: "📥 Deposit", labelBn: "📥 টাকা জমা", action: "bank_deposit" },
              { labelEn: "📤 Withdraw", labelBn: "📤 টাকা উত্তোলন", action: "bank_withdraw" }
            ]
          },
          {
            id: "cheque_register",
            icon: "💳",
            titleEn: "Cheque & PDC Clearing Register",
            titleBn: "চেক ও ব্যাংক ক্লিয়ারিং খাতা (PDC)",
            subEn: "Track post-dated cheques, clearing dates, bank deposits & bounced cheques",
            subBn: "কাস্টমার ও মহাজনের পোস্ট-ডেটেড চেক (PDC), ব্যাংক ক্লিয়ারিং ও বাউন্স ট্র্যাকিং",
            nav: "App.navigate('cheque_register')",
            keywords: "cheque register pdc clearing bounce bank চেক খাতা ব্যাংক ক্লিয়ারিং বাউন্স পোস্ট ডেটেড",
            subs: [
              { labelEn: "💳 All Cheques & Clearing", labelBn: "💳 সকল চেক ও ক্লিয়ারিং খাতা", action: "cheque_register" },
              { labelEn: "➕ Entry New Cheque", labelBn: "➕ নতুন চেক এন্ট্রি", action: "cheque_new_modal" }
            ]
          },
          {
            id: "capital",
            icon: "💼",
            titleEn: "Capital & Drawings",
            titleBn: "মূলধন ও উত্তোলন",
            subEn: "Owner investment injections and personal withdrawals",
            subBn: "মালিকের মূলধন বিনিয়োগ ও ব্যক্তিগত উত্তোলন হিসাব",
            nav: "App.navigate('capital')",
            keywords: "capital investment drawings owner malik মূলধন বিনিয়োগ উত্তোলন মালিক",
            subs: [
              { labelEn: "💼 Capital Ledger", labelBn: "💼 মূলধন খাতা", action: "capital" },
              { labelEn: "➕ Add Capital", labelBn: "➕ নতুন মূলধন জমা", action: "capital_add" },
              { labelEn: "💸 Owner Drawing", labelBn: "💸 ব্যক্তিগত উত্তোলন", action: "drawing_add" }
            ]
          },
          {
            id: "fixed_assets",
            icon: "🏢",
            titleEn: "Fixed Assets & Depreciation",
            titleBn: "ফিক্সড অ্যাসেট ও স্থায়ী সম্পদ খাতা",
            subEn: "Store equipment, furniture, AC, computers & automated depreciation ledger",
            subBn: "দোকানের স্থায়ী সম্পদ (ফার্নিচার, এসি, কম্পিউটার, ফ্রিজ) ও অবচয় হিসাব",
            nav: "App.navigate('fixed_assets')",
            keywords: "fixed assets equipment furniture depreciation স্থায়ী সম্পদ আসবাবপত্র অবচয় মেশিনারিজ",
            subs: [
              { labelEn: "🏢 Asset Register", labelBn: "🏢 স্থায়ী সম্পদ রেজিস্টার", action: "fixed_assets" },
              { labelEn: "➕ Add Fixed Asset", labelBn: "➕ নতুন স্থায়ী সম্পদ যোগ", action: "asset_new_modal" }
            ]
          },
          {
            id: "expenses",
            icon: "💸",
            titleEn: "Shop Expenses",
            titleBn: "দোকানের খরচ",
            subEn: "Daily shop operating expenses, vouchers & category breakdown",
            subBn: "দোকানের দৈনন্দিন খরচ, ভাউচার ও খাতওয়ারী ব্যয় হিসাব",
            nav: "App.navigate('expenses')",
            keywords: "shop expense debit voucher khoroch খরচ দোকানের ব্যয় ভাউচার",
            subs: [
              { labelEn: "💸 Expense List & Entry", labelBn: "💸 খরচের তালিকা ও নতুন খরচ", action: "expenses" },
              { labelEn: "📅 Fixed Bills", labelBn: "📅 ফিক্সড বিল", action: "recurring" },
              { labelEn: "🧾 Expense Vouchers", labelBn: "🧾 খরচ ভাউচার", action: "invoices_expenses" }
            ]
          },
          {
            id: "income",
            icon: "💰",
            titleEn: "Other Income",
            titleBn: "অন্যান্য আয়",
            subEn: "Non-sale operating income, service charges & credit vouchers",
            subBn: "বিক্রয় ব্যতীত অন্যান্য ব্যবসায়িক আয় ও সার্ভিস চার্জ",
            nav: "App.navigate('income')",
            keywords: "other income credit voucher ay আয় অতিরিক্ত ক্রেডিট ভাউচার",
            subs: [
              { labelEn: "💰 Income Register & Entry", labelBn: "💰 আয়ের তালিকা ও নতুন আয়", action: "income" },
              { labelEn: "📖 Cash Book", labelBn: "📖 রোকড় বই", action: "cash_ledger" }
            ]
          },
          {
            id: "recurring",
            icon: "📅",
            titleEn: "Fixed Bills & Expenses",
            titleBn: "বিল ও ফিক্সড খরচ",
            subEn: "Monthly shop rent, electricity, internet & recurring bills",
            subBn: "দোকান ভাড়া, বিদ্যুৎ বিল ও মাসিক নির্দিষ্ট খরচসমূহ",
            nav: "App.navigate('recurring')",
            keywords: "fixed bill rent electricity salary ভাড়া বিদ্যুৎ বেতন ফিক্সড খরচ",
            subs: [
              { labelEn: "📅 Fixed Bills", labelBn: "📅 মাসিক ফিক্সড বিল", action: "recurring" },
              { labelEn: "💸 Shop Expenses", labelBn: "💸 দোকানের খরচ", action: "expenses" }
            ]
          },
          {
            id: "due",
            icon: "📝",
            titleEn: "Due Management",
            titleBn: "বাকি খাতা ও কালেকশন",
            subEn: "Customer receivables, supplier payables & due collection",
            subBn: "কাস্টমার বাকি আদায়, মহাজন বকেয়া পরিশোধ ও লেনদেন হিস্ট্রি",
            nav: "App.navigate('due')",
            keywords: "due baki khata collection বাকী খাতা বকেয়া পাওনা দেনা আদায় emi",
            subs: [
              { labelEn: "👥 Customer Due", labelBn: "👥 কাস্টমার বাকি", action: "due_customers" },
              { labelEn: "🏢 Supplier Due", labelBn: "🏢 মহাজন বকেয়া", action: "due_suppliers" },
              { labelEn: "📜 Payment History", labelBn: "📜 আদায় ও পেমেন্ট হিস্ট্রি", action: "due_history" },
              { labelEn: "📅 EMI Installments", labelBn: "📅 কিস্তি (EMI) খাতা", action: "emi_ledger" }
            ]
          },
          {
            id: "emi_ledger",
            icon: "📅",
            titleEn: "EMI Installment Ledger",
            titleBn: "কিস্তি (EMI) খাতা",
            subEn: "Track customer installment plans, due dates & EMI collections",
            subBn: "কিস্তিতে বিক্রয়, মাসিক কিস্তি আদায় ও বকেয়া কিস্তি ট্র্যাকিং",
            nav: "App.navigate('emi_ledger')",
            keywords: "emi installment kisti ledger কিস্তি খাতা মাসিক কিস্তি আদায়",
            subs: [
              { labelEn: "📅 EMI Plans & Collection", labelBn: "📅 কিস্তি তালিকা ও আদায়", action: "emi_ledger" },
              { labelEn: "➕ New EMI Plan", labelBn: "➕ নতুন কিস্তি হিসাব", action: "emi_new_modal" }
            ]
          },
          {
            id: "staff_payroll",
            icon: "👨‍💼",
            titleEn: "Staff Payroll & Attendance",
            titleBn: "স্টাফ বেতন, হাজিরা ও অগ্রিম",
            subEn: "Attendance, In/Out & OT, Auto Salary Sheet, Staff Loans, Leaves, Commission & Job Cards",
            subBn: "হাজিরা (ইন-আউট ও ওভারটাইম), অটো বেতন শিট, স্টাফ লোন, ছুটি, কমিশন ও জব কার্ড প্রিন্ট",
            nav: "App.navigate('staff_payroll')",
            keywords: "staff payroll salary attendance advance bonus loan leave commission কর্মচারী স্টাফ বেতন হাজিরা অগ্রিম ছুটি লোন ওভারটাইম কমিশন",
            subs: [
              { labelEn: "👨‍💼 Staff Roster & Commission", labelBn: "👨‍💼 স্টাফ ও কমিশন কাঠামো", action: "staff_payroll" },
              { labelEn: "⏰ Attendance, In/Out & OT", labelBn: "⏰ হাজিরা, ইন-আউট ও ওভারটাইম", action: "staff_attendance_tab" },
              { labelEn: "🧮 Auto Monthly Salary Sheet", labelBn: "🧮 অটো মাসিক বেতন শিট", action: "staff_salary_sheet_tab" },
              { labelEn: "🏦 Staff Loans & EMI", labelBn: "🏦 স্টাফ লোন ও কিস্তি খাতা", action: "staff_loans_tab" },
              { labelEn: "🏖️ Leave Quota & Approval", labelBn: "🏖️ ছুটি ও কোটা ব্যবস্থাপনা", action: "staff_leaves_tab" },
              { labelEn: "💵 Quick Advance / Pay", labelBn: "💵 অগ্রিম ও বেতন প্রদান", action: "staff_pay_modal" }
            ]
          }
        ]
      },
      {
        id: "stock",
        icon: "📦",
        titleEn: "Procurement & Stock",
        titleBn: "স্টক, ক্রয় ও মহাজন ব্যবস্থাপনা",
        items: [
          {
            id: "purchases",
            icon: "🚚",
            titleEn: "Purchases",
            titleBn: "পণ্য ক্রয়",
            subEn: "Stock-in purchase entries, supplier invoices & cost updates",
            subBn: "মহাজন থেকে পণ্য ক্রয়, স্টক বৃদ্ধি ও ক্রয় চালান এন্ট্রি",
            nav: "App.navigate('purchases')",
            keywords: "purchases procurement buy stock in ক্রয় পণ্য সাপ্লায়ার চালান মহাজন",
            subs: [
              { labelEn: "🚚 Purchase Entry & List", labelBn: "🚚 পণ্য ক্রয় ও তালিকা", action: "purchases" },
              { labelEn: "🧾 Purchase Challans", labelBn: "🧾 ক্রয় চালানসমূহ", action: "invoices_purchases" },
              { labelEn: "📤 Purchase Returns", labelBn: "📤 ক্রয় ফেরত", action: "purchase_returns" }
            ]
          },
          {
            id: "smart_reorder",
            icon: "⚡",
            titleEn: "Smart Reorder & Short-List Board",
            titleBn: "স্মার্ট রি-অর্ডার ও বাজারের ফর্দ",
            subEn: "Automated low-stock analysis, supplier wise reorder board & 1-click PO/Purchase",
            subBn: "স্বয়ংক্রিয় শর্ট-লিস্ট ড্যাশবোর্ড, মহাজন ভিত্তিক ফর্দ ও এক ক্লিকে ক্রয় অর্ডার",
            nav: "App.navigate('smart_reorder')",
            keywords: "smart reorder low stock short list bazarer fordo স্মার্ট রিঅর্ডার বাজারের ফর্দ শর্ট লিস্ট",
            subs: [
              { labelEn: "⚡ Reorder Dashboard", labelBn: "⚡ স্মার্ট শর্ট-লিস্ট বোর্ড", action: "smart_reorder" },
              { labelEn: "📋 Purchase Orders (PO)", labelBn: "📋 ক্রয় অর্ডার (PO)", action: "purchase_orders" }
            ]
          },
          {
            id: "purchase_orders",
            icon: "📋",
            titleEn: "Purchase Orders (PO)",
            titleBn: "ক্রয় অর্ডার / চাহিদাপত্র (PO)",
            subEn: "Create supplier purchase orders, print POs & 1-click receive stock",
            subBn: "মহাজনের চাহিদাপত্র (PO) তৈরি, প্রিন্ট ও এক ক্লিকে ক্রয় চালানে রূপান্তর",
            nav: "App.navigate('purchase_orders')",
            keywords: "purchase order po requisition demand ফর্দ চাহিদাপত্র ক্রয় অর্ডার মহাজন",
            subs: [
              { labelEn: "📋 All Purchase Orders", labelBn: "📋 সকল ক্রয় অর্ডার (PO)", action: "purchase_orders" },
              { labelEn: "➕ Create New PO", labelBn: "➕ নতুন ক্রয় অর্ডার তৈরি", action: "po_new_modal" },
              { labelEn: "⚡ Smart Low-Stock List", labelBn: "⚡ লো-স্টক অটো ফর্দ", action: "smart_reorder" }
            ]
          },
          {
            id: "purchase_returns",
            icon: "📤",
            titleEn: "Purchase Returns",
            titleBn: "ক্রয় ফেরত",
            subEn: "Return defective or excess stock to suppliers & adjust due",
            subBn: "মহাজনের কাছে পণ্য ফেরত ও বকেয়া/ব্যাংক সমন্বয়",
            nav: "App.navigate('purchase_returns')",
            keywords: "purchase return debit note ফেরত মহাজন ফেরত",
            subs: [
              { labelEn: "📤 Return List", labelBn: "📤 ক্রয় ফেরত তালিকা", action: "purchase_returns" },
              { labelEn: "➕ New Purchase Return", labelBn: "➕ নতুন ক্রয় ফেরত", action: "purchase_return_new" }
            ]
          },
          {
            id: "damage_register",
            icon: "⚖️",
            titleEn: "Damage, Waste & Write-Off Register",
            titleBn: "ড্যামেজ ও নষ্ট পণ্য রাইট-অফ খাতা",
            subEn: "Dedicated register for broken, expired or lost stock with accounting write-off vouchers",
            subBn: "ভাঙা, পচা বা নষ্ট পণ্যের রাইট-অফ ভাউচার, স্টক কর্তন ও ক্ষতি খতিয়ান",
            nav: "App.navigate('damage_register')",
            keywords: "damage writeoff waste broken loss shrinkage ড্যামেজ নষ্ট পণ্য রাইট অফ ক্ষতি ভাউচার",
            subs: [
              { labelEn: "⚖️ Damage & Loss Register", labelBn: "⚖️ ড্যামেজ ও রাইট-অফ খাতা", action: "damage_register" },
              { labelEn: "➕ New Write-Off Voucher", labelBn: "➕ নতুন ড্যামেজ রাইট-অফ এন্ট্রি", action: "damage_new_modal" }
            ]
          },
          {
            id: "suppliers",
            icon: "🏢",
            titleEn: "Suppliers",
            titleBn: "মহাজন তালিকা",
            subEn: "Supplier directory, contact details & payable ledgers",
            subBn: "সকল মহাজন/সাপ্লায়ারের তালিকা, খতিয়ান ও বকেয়া হিসাব",
            nav: "App.navigate('suppliers')",
            keywords: "suppliers mohajon vendor মহাজন সাপ্লায়ার সরবরাহকারী তালিকা লেজার",
            subs: [
              { labelEn: "🏢 Supplier Directory", labelBn: "🏢 মহাজন তালিকা", action: "suppliers" },
              { labelEn: "📝 Supplier Due Payment", labelBn: "📝 মহাজন বকেয়া পেমেন্ট", action: "due_suppliers" }
            ]
          },
          {
            id: "batches",
            icon: "🏷️",
            titleEn: "Batches & Lots",
            titleBn: "ব্যাচ ও লট",
            subEn: "Batch-wise product tracking, lot numbers & manufacturing dates",
            subBn: "ব্যাচ ও লট নম্বর অনুযায়ী পণ্যের মজুদ ট্র্যাকিং",
            nav: "App.navigate('batches')",
            keywords: "batches lots batch expiry ব্যাচ লট নম্বর",
            subs: [
              { labelEn: "🏷️ Batch Stock", labelBn: "🏷️ ব্যাচ ও লট স্টক", action: "batches" },
              { labelEn: "⏳ Expiry Alerts", labelBn: "⏳ মেয়াদ সতর্কতা", action: "expiry" }
            ]
          },
          {
            id: "expiry",
            icon: "⏳",
            titleEn: "Expiry Management",
            titleBn: "মেয়াদ ব্যবস্থাপনা",
            subEn: "Track expiring & expired products before loss occurs",
            subBn: "মেয়াদোত্তীর্ণ ও শীঘ্রই মেয়াদ শেষ হতে যাওয়া পণ্যের তালিকা",
            nav: "App.navigate('expiry')",
            keywords: "expiry date meyadh alert মেয়াদ উত্তীর্ণ সতর্কতা",
            subs: [
              { labelEn: "⏳ Expiry Tracker", labelBn: "⏳ মেয়াদ তালিকা", action: "expiry" },
              { labelEn: "⚖️ Damage Write-Off", labelBn: "⚖️ নষ্ট পণ্য রাইট-অফ", action: "damage_register" }
            ]
          },
          {
            id: "stock_audit",
            icon: "🔍",
            titleEn: "Physical Stock Audit",
            titleBn: "ফিজিক্যাল স্টক অডিট ও মিলকরণ",
            subEn: "Count physical shelf stock, compare with system stock & reconcile variances",
            subBn: "দোকানের বাস্তব স্টক গণনা, গরমিল যাচাই ও এক ক্লিকে স্টক সমন্বয়",
            nav: "App.navigate('stock_audit')",
            keywords: "physical stock audit cycle count reconciliation স্টক অডিট গণনা মিলকরণ ঘাটতি",
            subs: [
              { labelEn: "🔍 Live Stock Count Sheet", labelBn: "🔍 স্টক গণনা ও মিলকরণ শিট", action: "stock_audit" },
              { labelEn: "📜 Audit History", labelBn: "📜 পূর্ববর্তী অডিট হিস্ট্রি", action: "stock_audit_history" },
              { labelEn: "⚖️ Damage Write-Off", labelBn: "⚖️ ড্যামেজ রাইট-অফ খাতা", action: "damage_register" }
            ]
          },
          {
            id: "stock_history",
            icon: "📜",
            titleEn: "Stock History",
            titleBn: "স্টক হিস্ট্রি",
            subEn: "Complete audit log of stock inflows, sales, returns & adjustments",
            subBn: "পণ্য আসা-যাওয়া, বিক্রয়, ফেরত ও স্টক সমন্বয়ের সম্পূর্ণ হিস্ট্রি",
            nav: "App.navigate('stock_history')",
            keywords: "stock history movement audit log স্টক হিস্ট্রি আসা যাওয়া মুভমেন্ট",
            subs: [
              { labelEn: "📜 Movement Log", labelBn: "📜 স্টক মুভমেন্ট লগ", action: "stock_history" },
              { labelEn: "🏷️ Stock Valuation", labelBn: "🏷️ স্টক মূল্যায়ন", action: "inventory_valuation" }
            ]
          },
          {
            id: "products",
            icon: "📦",
            titleEn: "Product Catalog",
            titleBn: "পণ্য ক্যাটালগ",
            subEn: "Manage products, prices, stock levels & reorder alerts",
            subBn: "পণ্য তালিকা, মূল্য, স্টক ও স্মার্ট রি-অর্ডার",
            nav: "App.navigate('products')",
            keywords: "products catalog item list পণ্য তালিকা ক্যাটালগ আইটেম reorder damage",
            subs: [
              { labelEn: "📦 All Products", labelBn: "📦 সকল পণ্য তালিকা", action: "products" },
              { labelEn: "⚡ Smart Reorder", labelBn: "⚡ স্মার্ট রি-অর্ডার", action: "smart_reorder" },
              { labelEn: "⚖️ Damage Write-Off", labelBn: "⚖️ ড্যামেজ রাইট-অফ খাতা", action: "damage_register" }
            ]
          }
        ]
      },
      {
        id: "sales",
        icon: "🛒",
        titleEn: "Sales Operations & Customers",
        titleBn: "বিক্রয় ব্যাক-অফিস ও কাস্টমার",
        items: [
          {
            id: "sales",
            icon: "🛒",
            titleEn: "New Sale (POS)",
            titleBn: "নতুন বিক্রয়",
            subEn: "Fast POS billing counter, cash/bank/credit checkout & receipts",
            subBn: "দ্রুত বিক্রয় বিলিং কাউন্টার, নগদ/বাকি বিক্রয় ও রসিদ প্রিন্ট",
            nav: "App.navigate('sales')",
            keywords: "new sale pos billing counter নতুন বিক্রয় সেলস পিওএস কাউন্টার delivery emi",
            subs: [
              { labelEn: "🛒 POS Counter", labelBn: "🛒 বিক্রয় কাউন্টার (POS)", action: "sales" },
              { labelEn: "🧾 Sales Invoices", labelBn: "🧾 বিক্রয় চালানসমূহ", action: "invoices_sales" },
              { labelEn: "🚚 Deliveries", labelBn: "🚚 ডেলিভারি ট্র্যাকিং", action: "deliveries" },
              { labelEn: "📅 EMI Ledger", labelBn: "📅 কিস্তি (EMI) খাতা", action: "emi_ledger" }
            ]
          },
          {
            id: "warranty_center",
            icon: "🛡️",
            titleEn: "Warranty, Service & RMA Center",
            titleBn: "ওয়ারেন্টি, সার্ভিসিং ও ক্লেইম সেন্টার",
            subEn: "Serial/IMEI warranty lookup, customer claim tokens, supplier RMA & paid repair billing",
            subBn: "সিরিয়াল/IMEI ওয়ারেন্টি যাচাই, সার্ভিস টোকেন, কোম্পানি RMA ও পেইড সার্ভিস বিলিং",
            nav: "App.navigate('warranty_center')",
            keywords: "warranty claim service center rma serial imei ওয়ারেন্টি গ্যারান্টি সার্ভিসিং ক্লেইম সিরিয়াল মেরামত",
            subs: [
              { labelEn: "🛡️ Service & Claim Board", labelBn: "🛡️ ওয়ারেন্টি ও সার্ভিস বোর্ড", action: "warranty_center" },
              { labelEn: "➕ New Service / Claim Job", labelBn: "➕ নতুন সার্ভিসিং / ক্লেইম গ্রহণ", action: "warranty_new_modal" }
            ]
          },
          {
            id: "quotations",
            icon: "📄",
            titleEn: "Quotations & Estimates",
            titleBn: "প্রাইস কোটেশন ও এস্টিমেট",
            subEn: "Create price estimates for customers, print & convert to POS sale in 1 click",
            subBn: "কাস্টমারকে পণ্যের দরপত্র/এস্টিমেট প্রদান, প্রিন্ট ও এক ক্লিকে বিক্রয় বিলে রূপান্তর",
            nav: "App.navigate('quotations')",
            keywords: "quotation estimate proforma invoice কোটেশন এস্টিমেট দরপত্র প্রাক্কলন মেমো",
            subs: [
              { labelEn: "📄 All Quotations", labelBn: "📄 সকল কোটেশন তালিকা", action: "quotations" },
              { labelEn: "➕ New Quotation", labelBn: "➕ নতুন কোটেশন তৈরি", action: "quotation_new_modal" }
            ]
          },
          {
            id: "deliveries",
            icon: "🚚",
            titleEn: "Delivery & Courier Tracking",
            titleBn: "ডেলিভারি ও কুরিয়ার ট্র্যাকিং",
            subEn: "Track home deliveries, courier parcels, COD amounts & shipping labels",
            subBn: "হোম ডেলিভারি, কুরিয়ার পার্সেল, ক্যাশ অন ডেলিভারি (COD) ও শিপিং স্লিপ প্রিন্ট",
            nav: "App.navigate('deliveries')",
            keywords: "delivery courier parcel cod shipping ডেলিভারি কুরিয়ার পার্সেল হোম ডেলিভারি",
            subs: [
              { labelEn: "🚚 All Deliveries", labelBn: "🚚 সকল ডেলিভারি তালিকা", action: "deliveries" },
              { labelEn: "➕ New Delivery Booking", labelBn: "➕ নতুন ডেলিভারি বুকিং", action: "delivery_new_modal" }
            ]
          },
          {
            id: "sales_returns",
            icon: "↩️",
            titleEn: "Sales Returns",
            titleBn: "বিক্রয় ফেরত",
            subEn: "Customer item returns, restocking & cash/due/bank refunds",
            subBn: "বিক্রিত পণ্য কাস্টমার ফেরত, স্টক ফেরত ও টাকা/বাকি সমন্বয়",
            nav: "App.navigate('sales_returns')",
            keywords: "sales return credit note bikroy ferot বিক্রয় ফেরত কাস্টমার ফেরত warranty",
            subs: [
              { labelEn: "↩️ Sales Return List", labelBn: "↩️ বিক্রয় ফেরত তালিকা", action: "sales_returns" },
              { labelEn: "➕ New Sales Return", labelBn: "➕ নতুন বিক্রয় ফেরত", action: "sales_return_new" },
              { labelEn: "🛡️ Warranty Center", labelBn: "🛡️ ওয়ারেন্টি ও সার্ভিস সেন্টার", action: "warranty_center" }
            ]
          },
          {
            id: "loyalty_center",
            icon: "⭐",
            titleEn: "Loyalty, Membership & Coupons",
            titleBn: "লয়্যালটি পয়েন্ট, মেম্বারশিপ ও কুপন",
            subEn: "Customer loyalty points, VIP tiers, credit limits & promotional discount coupons",
            subBn: "কাস্টমার পয়েন্ট, মেম্বারশিপ টায়ার (Gold/Platinum), ক্রেডিট লিমিট ও ডিসকাউন্ট কুপন",
            nav: "App.navigate('loyalty_center')",
            keywords: "loyalty points membership tier coupon promo code credit limit লয়্যালটি পয়েন্ট মেম্বারশিপ কুপন ডিসকাউন্ট ক্রেডিট লিমিট",
            subs: [
              { labelEn: "⭐ Points, Tiers & Limits", labelBn: "⭐ পয়েন্ট, টায়ার ও ক্রেডিট লিমিট", action: "loyalty_center" },
              { labelEn: "🎟️ Create Promo Coupon", labelBn: "🎟️ নতুন ডিসকাউন্ট কুপন তৈরি", action: "coupon_new_modal" }
            ]
          },
          {
            id: "customers",
            icon: "👥",
            titleEn: "Customers",
            titleBn: "কাস্টমার তালিকা",
            subEn: "Customer directory, ledger statements, credit limits & loyalty points",
            subBn: "কাস্টমার তালিকা, লেজার বিবরণী, বাকির সীমা ও লয়্যালটি পয়েন্ট",
            nav: "App.navigate('customers')",
            keywords: "customers directory customer ledger ক্রেতা কাস্টমার খতিয়ান তালিকা loyalty credit",
            subs: [
              { labelEn: "👥 Customer List", labelBn: "👥 কাস্টমার তালিকা", action: "customers" },
              { labelEn: "⭐ Loyalty & Credit Hub", labelBn: "⭐ লয়্যালটি ও ক্রেডিট সেন্টার", action: "loyalty_center" },
              { labelEn: "📝 Customer Due", labelBn: "📝 কাস্টমার বাকি আদায়", action: "due_customers" }
            ]
          },
          {
            id: "barcode",
            icon: "🔲",
            titleEn: "Barcode Tools",
            titleBn: "বারকোড টুলস",
            subEn: "Generate and print custom barcode labels & price stickers",
            subBn: "পণ্যের বারকোড স্টিকার ও প্রাইস লেবেল জেনারেটর এবং প্রিন্ট",
            nav: "App.navigate('barcode')",
            keywords: "barcode label sticker print বারকোড স্টিকার লেবেল প্রিন্ট",
            subs: [
              { labelEn: "🔲 Barcode Generator", labelBn: "🔲 বারকোড লেবেল প্রিন্ট", action: "barcode" },
              { labelEn: "📦 Product Catalog", labelBn: "📦 পণ্য ক্যাটালগ", action: "products" }
            ]
          }
        ]
      },
      {
        id: "reports",
        icon: "📊",
        titleEn: "Reports, Challans, Audit & Compliance",
        titleBn: "রিপোর্ট, চালান, অডিট ও কমপ্লায়েন্স",
        items: [
          {
            id: "invoices",
            icon: "🧾",
            titleEn: "Challan & Voucher Hub",
            titleBn: "চালান ও ভাউচার কেন্দ্র",
            subEn: "Unified hub for all sales invoices, purchase challans & vouchers",
            subBn: "বিক্রয় চালান, ক্রয় চালান, খরচ ভাউচার ও মানি রিসিটের সমন্বিত কেন্দ্র",
            nav: "App.navigate('invoices')",
            keywords: "challan hub invoices voucher memo চালান ভাউচার মেমো বিক্রয় ক্রয় খরচ ক্যাশ সমন্বিত চালান কেন্দ্র",
            subs: [
              { labelEn: "🧾 All Challans", labelBn: "🧾 সকল চালান ও ভাউচার", action: "invoices_all" },
              { labelEn: "🛒 Sales Invoices", labelBn: "🛒 বিক্রয় চালান", action: "invoices_sales" },
              { labelEn: "🚚 Purchase Challans", labelBn: "🚚 ক্রয় চালান", action: "invoices_purchases" },
              { labelEn: "💸 Expense Vouchers", labelBn: "💸 খরচ ভাউচার", action: "invoices_expenses" }
            ]
          },
          {
            id: "reports",
            icon: "📊",
            titleEn: "Business Reports",
            titleBn: "ব্যবসায়িক রিপোর্ট",
            subEn: "Profit & Loss, Trial Balance, Balance Sheet, General Ledger & sales analytics",
            subBn: "লাভ-ক্ষতি, ট্রায়াল ব্যালেন্স, ব্যালেন্স শিট, জেনারেল লেজার ও সেলস রিপোর্ট",
            nav: "App.navigate('reports')",
            keywords: "business reports profit loss p&l trial balance ledger journal লাভ ক্ষতি রিপোর্ট সেলস প্রতিবেদন রেওয়ামিল খতিয়ান",
            subs: [
              { labelEn: "📊 Analytics & Reports", labelBn: "📊 লাভ-ক্ষতি ও সেলস রিপোর্ট", action: "reports" },
              { labelEn: "⚖️ Trial Balance", labelBn: "⚖️ ট্রায়াল ব্যালেন্স", action: "acc_trial_balance" },
              { labelEn: "🏛️ P&L & Balance Sheet", labelBn: "🏛️ আর্থিক বিবরণী (P&L / BS)", action: "acc_statements" },
              { labelEn: "📖 General Ledger", labelBn: "📖 জেনারেল লেজার", action: "acc_ledger" },
              { labelEn: "📓 Journal Entries", labelBn: "📓 জার্নাল রেজিস্টার", action: "acc_journal" }
            ]
          },
          {
            id: "inventory_valuation",
            icon: "🏷️",
            titleEn: "Inventory Valuation",
            titleBn: "স্টক মূল্যায়ন",
            subEn: "Current stock asset worth at purchase cost & potential retail value",
            subBn: "বর্তমান মজুদ পণ্যের ক্রয়মূল্য ও সম্ভাব্য বিক্রয়মূল্য বিশ্লেষণ",
            nav: "App.navigate('inventory_valuation')",
            keywords: "inventory valuation stock asset worth স্টক মূল্যায়ন বর্তমান মূল্য",
            subs: [
              { labelEn: "🏷️ Stock Valuation", labelBn: "🏷️ স্টক মূল্যায়ন রিপোর্ট", action: "inventory_valuation" },
              { labelEn: "📜 Stock History", labelBn: "📜 স্টক হিস্ট্রি", action: "stock_history" }
            ]
          },
          {
            id: "vat_ledger",
            icon: "🏛️",
            titleEn: "Sales Tax & VAT Ledger",
            titleBn: "ভ্যাট ও ট্যাক্স লেজার",
            subEn: "Output VAT tracking, taxable sales summary & treasury challan records",
            subBn: "সংগৃহীত ভ্যাট-ট্যাক্স খতিয়ান ও সরকারি ট্রেজারি চালান হিসাব",
            nav: "App.navigate('vat_ledger')",
            keywords: "vat tax nbr treasury challan ভ্যাট ট্যাক্স সরকারি ট্রেজারি চালান রাজস্ব",
            subs: [
              { labelEn: "🏛️ VAT Ledger", labelBn: "🏛️ ভ্যাট ও ট্যাক্স খতিয়ান", action: "vat_ledger" },
              { labelEn: "⚙️ Tax Settings", labelBn: "⚙️ ভ্যাট সেটিংস", action: "settings" }
            ]
          },
          {
            id: "fiscal_closing",
            icon: "📜",
            titleEn: "Fiscal Closing",
            titleBn: "বাৎসরিক ক্লোজিং",
            subEn: "Year-end accounting period lock & retained earnings closing",
            subBn: "অর্থবছর সমাপ্তি লক তারিখ নির্ধারণ ও বাৎসরিক হিসাব ক্লোজিং",
            nav: "App.openFiscalYearClosingModal()",
            keywords: "fiscal year closing year end বাৎসরিক ক্লোজিং অর্থবছর সমাপ্তি",
            subs: [
              { labelEn: "🔒 Fiscal Lock & Closing", labelBn: "🔒 অর্থবছর লক ও ক্লোজিং", action: "fiscal_closing" },
              { labelEn: "⚖️ Trial Balance", labelBn: "⚖️ ট্রায়াল ব্যালেন্স", action: "acc_trial_balance" }
            ]
          },
          {
            id: "audit",
            icon: "🛡️",
            titleEn: "System Audit & Compliance",
            titleBn: "অডিট ও কমপ্লায়েন্স",
            subEn: "GAAP/IFRS 14-point reconciliation, security audit & compliance certificate",
            subBn: "১৪-পয়েন্ট ফিন্যান্সিয়াল রিকনসিলিয়েশন, সিকিউরিটি অডিট ও কমপ্লায়েন্স সনদ",
            nav: "App.navigate('audit')",
            keywords: "system audit compliance activity security log অডিট কমপ্লায়েন্স অ্যাক্টিভিটি লগ reconciliation",
            subs: [
              { labelEn: "🛡️ Audit Center", labelBn: "🛡️ অডিট ও কমপ্লায়েন্স সেন্টার", action: "audit" },
              { labelEn: "⚡ Live Diagnostics", labelBn: "⚡ লাইভ অডিট রান", action: "audit_diagnostics" },
              { labelEn: "⚖️ 14-Point Reconciliation", labelBn: "⚖️ ১৪-পয়েন্ট রিকনসিলিয়েশন", action: "acc_reconciliation" },
              { labelEn: "📜 Audit Certificate", labelBn: "📜 অফিশিয়াল অডিট সনদ", action: "audit_certificate" }
            ]
          }
        ]
      },
      {
        id: "settings",
        icon: "⚙️",
        titleEn: "Settings, Security & Master Data",
        titleBn: "মাস্টার ডেটা, নিরাপত্তা ও সেটিংস",
        items: [
          {
            id: "security",
            icon: "🔒",
            titleEn: "Security & Staff",
            titleBn: "সিকিউরিটি ও স্টাফ",
            subEn: "Master PIN lock, staff user accounts & role-based permissions",
            subBn: "পিন ও পাসওয়ার্ড নিরাপত্তা, স্টাফ একাউন্ট ও অ্যাক্সেস পারমিশন",
            nav: "App.navigate('security')",
            keywords: "security staff pin roles permissions সিকিউরিটি স্টাফ পাসওয়ার্ড পিন অনুমতি",
            subs: [
              { labelEn: "🔒 PIN & Role Security", labelBn: "🔒 পিন ও স্টাফ পারমিশন", action: "security" },
              { labelEn: "🛡️ Security Audit", labelBn: "🛡️ সিকিউরিটি অডিট", action: "audit" }
            ]
          },
          {
            id: "categories",
            icon: "📑",
            titleEn: "Categories & Units",
            titleBn: "ক্যাটাগরি ও একক",
            subEn: "Product categories, measurement units, brands, expense & income heads",
            subBn: "পণ্যের ক্যাটাগরি, পরিমাপের একক, ব্র্যান্ড এবং আয়-ব্যয়ের খাত ব্যবস্থাপনা",
            nav: "App.navigate('categories')",
            keywords: "categories units measurement kg liter piece brands category ক্যাটাগরি ও একক পরিমাপের একক কেজি লিটার পিস বিভাগ ব্র্যান্ড গ্রুপ",
            subs: [
              { labelEn: "📑 All Categories", labelBn: "📑 সকল ক্যাটাগরি", action: "categories" },
              { labelEn: "⚖️ Measurement Units", labelBn: "⚖️ পরিমাপের একক", action: "units" }
            ]
          },
          {
            id: "backup",
            icon: "💾",
            titleEn: "Backup & Restore",
            titleBn: "ব্যাকআপ ও রিস্টোর",
            subEn: "Export full database backup (JSON/CSV), restore & local vault snapshots",
            subBn: "সম্পূর্ণ ডাটাবেজ ব্যাকআপ ডাউনলোড, রিস্টোর ও লোকাল ভল্ট স্ন্যাপশট",
            nav: "App.navigate('backup')",
            keywords: "backup restore cloud save ডেটা ব্যাকআপ রিস্টোর সংরক্ষণ",
            subs: [
              { labelEn: "💾 Backup & Restore Hub", labelBn: "💾 ব্যাকআপ ও রিস্টোর কেন্দ্র", action: "backup" },
              { labelEn: "🗑️ Recycle Bin", labelBn: "🗑️ রিসাইকেল বিন", action: "recycle_bin" }
            ]
          },
          {
            id: "recycle_bin",
            icon: "🗑️",
            titleEn: "Recycle Bin",
            titleBn: "রিসাইকেল বিন",
            subEn: "Restore accidentally deleted invoices, products or records within 30 days",
            subBn: "মুছে ফেলা চালান, পণ্য বা হিসাব ৩০ দিনের মধ্যে পুনরুদ্ধার করুন",
            nav: "App.navigate('recycle_bin')",
            keywords: "recycle bin trash restore deleted মুছে ফেলা রেকর্ড রিসাইকেল বিন পুনরুদ্ধার",
            subs: [
              { labelEn: "🗑️ Deleted Items (30d)", labelBn: "🗑️ মুছে ফেলা রেকর্ড পুনরুদ্ধার", action: "recycle_bin" }
            ]
          },
          {
            id: "settings",
            icon: "⚙️",
            titleEn: "Settings",
            titleBn: "সেটিংস",
            subEn: "Shop profile, invoice header/footer, thermal printer & user manual",
            subBn: "দোকানের নাম ও তথ্য, ইনভয়েস সেটিংস, থার্মাল প্রিন্টার ও গাইড",
            nav: "App.navigate('settings')",
            keywords: "settings configuration shop name printer প্রিন্টার সেটিংস দোকান তথ্য help manual",
            subs: [
              { labelEn: "⚙️ Shop Settings", labelBn: "⚙️ সাধারণ সেটিংস", action: "settings" },
              { labelEn: "🖨️ Thermal Printer", labelBn: "🖨️ থার্মাল প্রিন্টার সেটআপ", action: "thermal_printer" },
              { labelEn: "📘 User Manual", labelBn: "📘 ব্যবহার নির্দেশিকা", action: "help" }
            ]
          },
          {
            id: "help",
            icon: "📘",
            titleEn: "User Manual & Guide",
            titleBn: "ইউজার ম্যানুয়াল ও গাইড",
            subEn: "Step-by-step Bengali & English guide for operating all store modules",
            subBn: "সফটওয়্যারের সকল মডিউল ও ফিচার ব্যবহারের বিস্তারিত বাংলা গাইড",
            nav: "App.navigate('help')",
            keywords: "help user manual guide documentation সহায়িকা গাইড ইউজার ম্যানুয়াল নিয়মাবলী",
            subs: [
              { labelEn: "📘 Complete User Manual", labelBn: "📘 সম্পূর্ণ ব্যবহার নির্দেশিকা", action: "help" },
              { labelEn: "🖨️ Printer Setup Guide", labelBn: "🖨️ থার্মাল প্রিন্টার সেটআপ", action: "thermal_printer" }
            ]
          }
        ]
      }
    ];

    container.innerHTML = `
      <div class="card more-hub-root" style="margin-bottom:12px; border-radius:10px; overflow:hidden;">
        <!-- Slim Instant Search Bar Only -->
        <div style="padding:10px 10px 4px 10px;">
          <div class="more-search-flex">
            <span style="color:var(--text-muted); flex-shrink:0; display:inline-flex; pointer-events:none;">${smpIcon('search', 14)}</span>
            <input
              type="text"
              class="more-search-input"
              placeholder="${_txt("Search module or sub-module...", "মডিউল বা সাব-মডিউল খুঁজুন...")}"
              oninput="App.filterMoreMenu(this.value, this)"
              autocomplete="off"
            />
            <button
              type="button"
              class="icon-btn more-search-clear-btn"
              style="width:22px; height:22px; border:none; display:none; align-items:center; justify-content:center; color:var(--text-muted); cursor:pointer; flex-shrink:0; border-radius:5px;"
              onclick="App.clearMoreMenuSearch(this)"
              title="${_txt("Clear", "মুছুন")}">
              ${smpIcon('x', 13)}
            </button>
          </div>
        </div>

        ${(() => {
          const prefs = typeof window.App.getModulePrefs === "function" ? window.App.getModulePrefs() : { mode: "simple" };
          const modes = typeof window.App.getBusinessModes === "function" ? window.App.getBusinessModes() : [];
          const activeModeObj = modes.find(m => m.id === prefs.mode);
          const modeLabel = activeModeObj
            ? _txt(activeModeObj.shortEn, activeModeObj.shortBn)
            : _txt("Custom", "কাস্টম");
          return `
            <div class="smp-drawer-mode-bar">
              <span style="color:var(--text-muted); font-weight:600;">
                ${_txt("Mode:", "মোড:")} <strong style="color:var(--text-main);">${escapeHtml(modeLabel)}</strong>
              </span>
              <button type="button" class="smp-drawer-mode-bar-btn" onclick="App.openModulesSettings()">
                ${_txt("Customize", "কাস্টমাইজ")} ›
              </button>
            </div>
          `;
        })()}

        <div class="more-sections-body" style="padding:4px 10px 12px 10px;">
          <!-- Empty Search State -->
          <div class="more-empty-state" style="display:none; text-align:center; padding:24px 12px;">
            <div style="color:var(--text-muted); margin-bottom:8px; display:flex; justify-content:center;">${smpIcon('search', 26)}</div>
            <p style="font-size:13px; font-weight:700; color:var(--text-main); margin-bottom:8px;">
              ${_txt("No matching module found", "কোনো মডিউল পাওয়া যায়নি")}
            </p>
            <button class="btn btn-xs btn-outline" onclick="App.clearMoreMenuSearch(this)">
              ${_txt("Reset", "রিসেট")}
            </button>
          </div>

          <!-- 5 Main Categories as Primary Collapsible List (Filtered by Active Business Mode) -->
          <div class="more-cat-list">
            ${SECTIONS.map(sec => {
              const visibleItems = (sec.items || []).filter(item => {
                if (typeof window.App.isModuleEnabled !== "function") return true;
                return window.App.isModuleEnabled(item.id);
              });
              if (visibleItems.length === 0) return "";
              return { ...sec, items: visibleItems };
            }).filter(Boolean).map(sec => `
              <div class="more-cat-group is-cat-expanded" data-cat="${sec.id}" data-manual-cat-expanded="1">
                <div class="more-cat-header" onclick="App.toggleMoreCategoryExpand('${sec.id}', this, event)">
                  <div class="more-cat-title-wrap">
                    <span class="more-cat-icon">${smpIconForSection(sec.id, 16)}</span>
                    <span class="more-cat-title">${_txt(sec.titleEn, sec.titleBn)}</span>
                  </div>
                  <div class="more-cat-right">
                    <span class="more-cat-count">${sec.items.length}</span>
                    <span class="more-cat-chevron">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                    </span>
                  </div>
                </div>
                <div class="more-grid">
                  ${sec.items.map(item => {
                    const subKeywords = (item.subs || []).map(s => `${s.labelEn} ${s.labelBn}`).join(" ");
                    const hasSubs = item.subs && item.subs.length > 0;
                    const itemPermKey = (typeof window.App.getViewPermKey === "function") ? window.App.getViewPermKey(item.id) : null;
                    const isItemLocked = itemPermKey && !window.App.hasPermission(itemPermKey);
                    return `
                      <div class="more-item" data-mod-id="${item.id}" data-keywords="${item.keywords} ${subKeywords} ${item.subEn || ''} ${item.subBn || ''}">
                        <div class="more-item-main-row">
                          <div class="more-item-click-area" onclick="${item.nav}" title="${_txt(item.subEn, item.subBn)}">
                            <div class="more-item-icon">${smpIconForView(item.id, 17)}</div>
                            <div class="more-item-label" style="display:flex; align-items:center; gap:5px;">
                              <span>${_txt(item.titleEn, item.titleBn)}</span>
                              ${isItemLocked ? `<span class="perm-lock-badge" title="${_txt('Supervisor Approval Required', 'মালিক/ম্যানেজারের অনুমোদন প্রয়োজন')}" style="display:inline-flex; opacity:0.85;">${smpIcon('lock', 12)}</span>` : ''}
                            </div>
                          </div>
                          ${hasSubs ? `
                            <button type="button" class="more-expand-btn" aria-expanded="false" onclick="App.toggleMoreModuleExpand('${item.id}', this, event)" title="${_txt('Sub-Modules', 'সাব-মডিউল')}">
                              <span class="more-chevron">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                              </span>
                            </button>
                          ` : ''}
                        </div>
                        ${hasSubs ? `
                          <div class="more-sub-list">
                            ${item.subs.map(sub => {
                              const subPermKey = (typeof window.App.getSubActionPermKey === "function") ? window.App.getSubActionPermKey(sub.action) : null;
                              const isSubLocked = subPermKey && !window.App.hasPermission(subPermKey);
                              return `
                                <button type="button" class="more-sub-list-item" onclick="App.runMoreSubAction('${sub.action}', event)">
                                  <span style="display:flex; align-items:center; gap:5px;">
                                    <span>${_txt(sub.labelEn, sub.labelBn)}</span>
                                    ${isSubLocked ? `<span style="display:inline-flex; opacity:0.8;" title="${_txt('Supervisor Approval Required', 'মালিক/ম্যানেজারের অনুমোদন প্রয়োজন')}">${smpIcon('lock', 11)}</span>` : ''}
                                  </span>
                                  <span style="font-size:13px; color:var(--text-muted); font-weight:700;">›</span>
                                </button>
                              `;
                            }).join("")}
                          </div>
                        ` : ''}
                      </div>
                    `;
                  }).join("")}
                </div>
              </div>
            `).join("")}
          </div>

          <!-- Simple Interactive SVG Developer Info Item in Drawer -->
          <div class="more-dev-wrap" data-keywords="developer info tufaful ambia email whatsapp ডেভেলপার তথ্য ডেভলপার যোগাযোগ ইমেইল হোয়াটসঅ্যাপ" style="margin-top:8px;">
            <div class="more-dev-card"
                 onclick="App.openDeveloperInfoModal()"
                 style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 12px; border-radius:10px; background:var(--bg-surface); border:1px solid var(--border-color); cursor:pointer; transition:all 0.18s ease;"
                 onmouseover="this.style.borderColor='var(--primary)'; this.style.background='var(--bg-surface-alt)';"
                 onmouseout="this.style.borderColor='var(--border-color)'; this.style.background='var(--bg-surface)';">
              <div style="display:flex; align-items:center; gap:10px; min-width:0;">
                <div style="width:34px; height:34px; border-radius:8px; background:var(--primary-lt); color:var(--primary); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="16 18 22 12 16 6"></polyline>
                    <polyline points="8 6 2 12 8 18"></polyline>
                  </svg>
                </div>
                <div style="display:flex; flex-direction:column; min-width:0;">
                  <span style="font-size:13px; font-weight:700; color:var(--text-main); white-space:nowrap;">
                    ${isBn ? "ডেভেলপার তথ্য" : "Developer Info"}
                  </span>
                  <span style="font-size:11px; color:var(--text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                    Tufaful Ambia
                  </span>
                </div>
              </div>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--text-muted); flex-shrink:0;">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // Alias renderMore to renderMoreMenu for safety
  async function renderMore(container) {
    return renderMoreMenu(container);
  }

    // VIEW: HELP CENTER & USER MANUAL (COMPREHENSIVE 16-CHAPTER INTERACTIVE GUIDE)
  async function renderHelpCenter(container) {
    const isBn = ((window.App?.currentLang || "en") === "bn");

    const buildAcc = (title, bodyHtml, isOpen = true) => `
      <details class="help-acc-item" ${isOpen ? "open" : ""} style="border:1px solid var(--border-color); border-radius:10px; background:var(--bg-surface); margin-bottom:12px; overflow:hidden;">
        <summary style="padding:12px 16px; font-weight:700; font-size:14px; cursor:pointer; background:var(--bg-surface-alt); color:var(--text-main); display:flex; align-items:center; justify-content:space-between; user-select:none;">
          <span>${title}</span>
          <span style="font-size:11px; color:var(--text-muted); font-weight:600;">▼</span>
        </summary>
        <div style="padding:14px 16px; font-size:13px; line-height:1.7; color:var(--text-main); border-top:1px solid var(--border-color);">
          ${bodyHtml}
        </div>
      </details>
    `;

    const buildExampleBox = (title, content) => `
      <div style="background:rgba(16,185,129,0.07); border:1px solid rgba(16,185,129,0.28); padding:12px 14px; border-radius:8px; margin-top:10px; margin-bottom:6px; font-size:12.5px;">
        <div style="font-weight:700; color:var(--success); margin-bottom:4px;">💡 ${title}</div>
        <div style="color:var(--text-main); line-height:1.6;">${content}</div>
      </div>
    `;

    const buildTipBox = (title, content) => `
      <div style="background:rgba(15, 118, 110, 0.07); border:1px solid rgba(15, 118, 110, 0.25); padding:12px 14px; border-radius:8px; margin-top:10px; margin-bottom:6px; font-size:12.5px;">
        <div style="font-weight:700; color:var(--primary); margin-bottom:4px;">📌 ${title}</div>
        <div style="color:var(--text-main); line-height:1.6;">${content}</div>
      </div>
    `;

    const buildWarnBox = (title, content) => `
      <div style="background:rgba(245,158,11,0.08); border:1px solid rgba(245,158,11,0.3); padding:12px 14px; border-radius:8px; margin-top:10px; margin-bottom:6px; font-size:12.5px;">
        <div style="font-weight:700; color:var(--warning); margin-bottom:4px;">⚠️ ${title}</div>
        <div style="color:var(--text-main); line-height:1.6;">${content}</div>
      </div>
    `;

    window.App.HELP_CATEGORIES = [
      { id: "all", labelBn: "📚 সকল অধ্যায় (১৬)", labelEn: "📚 All Chapters (16)" },
      { id: "sales", labelBn: "🛒 বিক্রয়, POS ও তাগাদা", labelEn: "🛒 Sales, POS & Due" },
      { id: "inventory", labelBn: "📦 স্টক, ক্রয় ও ওয়ারেন্টি", labelEn: "📦 Stock, Purchase & RMA" },
      { id: "finance", labelBn: "🏦 ব্যাংক, হিসাব ও চালান", labelEn: "🏦 Bank, Finance & Vouchers" },
      { id: "hr", labelBn: "👨‍💼 স্টাফ, বেতন ও কমিশন", labelEn: "👨‍💼 HR, Payroll & Commission" },
      { id: "security", labelBn: "🔐 পারমিশন ও ব্যাকআপ", labelEn: "🔐 Security & Backup" },
      { id: "faq", labelBn: "❓ শর্টকাট ও সমাধান (FAQ)", labelEn: "❓ Shortcuts & FAQ" }
    ];

    window.App.HELP_TOPICS = [
      // CHAPTER 1
      {
        id: "quick_start_dashboard",
        category: "all",
        icon: "🚀",
        titleBangla: "১. পরিচিতি, ড্যাশবোর্ড ও কুইক স্টার্ট",
        titleEnglish: "1. Intro, Dashboard & Quick Start",
        quickActions: [
          { labelBn: "📊 ড্যাশবোর্ডে যান", labelEn: "📊 Open Dashboard", onclick: "App.navigate('dashboard')" },
          { labelBn: "⚙️ প্রতিষ্ঠান সেটিংস", labelEn: "⚙️ Shop Settings", onclick: "App.navigate('settings')" },
          { labelBn: "📦 প্রথম পণ্য যোগ করুন", labelEn: "📦 Add First Product", onclick: "App.navigate('products')" }
        ],
        contentBangla: `
          <p style="margin-bottom:14px;"><strong>শপ ম্যানেজমেন্ট প্রো (Shop Management Pro)</strong> একটি পূর্ণাঙ্গ অফলাইন-ফার্স্ট এন্টারপ্রাইজ বিজনেস ও হিসাবরক্ষণ সিস্টেম। নতুন দোকান বা ব্যবসা শুরু করার পর নিচের ৫টি ধাপে খুব সহজেই পুরো সিস্টেমটি প্রস্তুত করতে পারবেন।</p>
          ${buildAcc("ধাপ ১: নতুন প্রতিষ্ঠানের জন্য ৫-মিনিটের কুইক স্টার্ট গাইড (Quick Setup)", `
            <ol style="padding-left:20px; line-height:1.8;">
              <li><strong>প্রতিষ্ঠানের নাম ও লোগো সেটআপ:</strong> সাইডবার থেকে <strong>সেটিংস (Settings)</strong>-এ গিয়ে দোকানের নাম, ঠিকানা, মোবাইল নম্বর, মেমোর ফুটার নোট এবং প্রিন্টার সাইজ (Thermal 80mm / 58mm বা A4) নির্ধারণ করুন।</li>
              <li><strong>ক্যাটাগরি ও ইউনিট তৈরি:</strong> <strong>ক্যাটাগরি হাব</strong> থেকে পণ্যের ক্যাটাগরি, ব্র্যান্ড ও একক (যেমন: পিস, কেজি, বক্স, লিটার) যোগ করুন।</li>
              <li><strong>ব্যাংক ও মোবাইল ব্যাংকিং অ্যাকাউন্ট যোগ:</strong> আপনার দোকানের বিকাশ, নগদ, রকেট ও ব্যাংক অ্যাকাউন্টগুলোর প্রারম্ভিক ব্যালেন্সসহ <strong>ব্যাংক খতিয়ান</strong> মডিউলে যুক্ত করুন।</li>
              <li><strong>পণ্য ও প্রারম্ভিক স্টক এন্ট্রি:</strong> <strong>ইনভেন্টরি (Inventory)</strong> মডিউলে গিয়ে পণ্যের ক্রয়মূল্য, বিক্রয়মূল্য, পাইকারি মূল্য, বারকোড ও বর্তমান স্টক পরিমাণ এন্ট্রি করুন।</li>
              <li><strong>কাস্টমার ও মহাজনের পূর্বের বকেয়া তোলা:</strong> পুরাতন খাতার বকেয়া থাকলে কাস্টমার ও সাপ্লায়ার প্রোফাইল তৈরি করার সময় <em>প্রারম্ভিক বকেয়া (Opening Balance)</em> ঘরে তা লিখে সংরক্ষণ করুন।</li>
            </ol>
          `, true)}
          ${buildAcc("ধাপ ২: ড্যাশবোর্ডের মূল সূচক ও হিসাবের সূত্র (Dashboard KPIs Explained)", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>আজকের মোট বিক্রি (Today's Sales):</strong> আজকের তারিখে সম্পন্ন হওয়া সকল ক্যাশ, ব্যাংক/এমএফএস এবং বাকি বিক্রয় মেমোর মোট নিট মূল্য (বিক্রয় ফেরত বাদ দিয়ে)।</li>
              <li><strong>হাতে নগদ ক্যাশ (Cash in Hand):</strong> ব্যবসার ক্যাশ ড্রয়ারে বর্তমানে প্রকৃত কত নগদ টাকা আছে তার রিয়েল-টাইম হিসাব।</li>
              <li><strong>আজকের নিট লাভ (Net Profit):</strong> বিক্রিত পণ্যের বিক্রয়মূল্য থেকে পণ্যের ক্রয়মূল্য (COGS), ডিসকাউন্ট এবং আজকের অপারেটিং খরচ বিয়োগ করে প্রকৃত লাভ দেখানো হয়।</li>
              <li><strong>মোট কাস্টমার পাওনা ও মহাজন দেনা:</strong> সকল কাস্টমারের কাছে মোট বকেয়া পাওনা এবং সাপ্লায়ারদের প্রদেয় দেনার সারসংক্ষেপ।</li>
              <li><strong>স্টক ভ্যালুয়েশন (Inventory Valuation):</strong> বর্তমানে গুদামে থাকা সকল পণ্যের <code>বর্তমান স্টক × ক্রয়মূল্য</code> অনুযায়ী মোট পুঁজির পরিমাণ।</li>
            </ul>
            ${buildExampleBox("হাতে নগদ ক্যাশ (Cash in Hand) যেভাবে হিসাব হয়:", "<code>হাতে নগদ = (মূলধন ক্যাশ জমা + নগদ বিক্রয় আদায় + কাস্টমার বকেয়া ক্যাশ আদায় + অন্যান্য নগদ আয় + ব্যাংক থেকে ক্যাশ উত্তোলন) − (নগদ মাল ক্রয় + মহাজন ক্যাশ পরিশোধ + নগদ খরচ ও বেতন + ব্যাংকে ক্যাশ জমা + মালিকের ক্যাশ উত্তোলন + নগদ বিক্রয় ফেরত)</code>")}
          `, true)}
          ${buildAcc("ধাপ ৩: প্রজেক্ট ইনফো ও ডেভেলপার যোগাযোগ", `
            <p style="margin-bottom:10px;">সফটওয়্যারটির সর্বশেষ আপডেট, সোর্স রিপোজিটরি এবং কারিগরি ডকুমেন্টেশন পেতে ভিজিট করুন:</p>
            <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); padding:12px 16px; border-radius:10px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
              <div>
                <div style="font-weight:700; color:var(--primary);">🔗 github.com/tufaful/shop-management-pro</div>
                <div style="font-size:12px; color:var(--text-muted);">Shop Management Pro — Enterprise Offline ERP</div>
              </div>
              <a href="https://github.com/tufaful/shop-management-pro" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary" style="text-decoration:none; font-weight:700;">গিটহাব রিপোজিটরি দেখুন ↗</a>
            </div>
          `, false)}
        `,
        contentEnglish: `
          <p style="margin-bottom:14px;"><strong>Shop Management Pro</strong> is a complete offline-first Enterprise POS, Inventory, Accounting & HR ERP system. Follow the guide below to configure your shop and understand every real-time metric.</p>
          ${buildAcc("Step 1: 5-Minute Quick Setup Checklist for New Stores", `
            <ol style="padding-left:20px; line-height:1.8;">
              <li><strong>Store Branding & Receipt Setup:</strong> Go to <strong>Settings</strong> to set your shop name, address, phone, invoice footer message, and receipt format (Thermal 80mm/58mm or A4).</li>
              <li><strong>Categories & Units:</strong> Add product categories, brands, and measurement units (pcs, kg, box, liter) in the Category Hub.</li>
              <li><strong>Bank & MFS Accounts:</strong> Register your bank accounts and mobile wallets (bKash, Nagad, Rocket) with their opening balances.</li>
              <li><strong>Products & Opening Stock:</strong> Add your products in <strong>Inventory</strong> with purchase cost, retail price, wholesale price, barcode, and current stock.</li>
              <li><strong>Customer & Supplier Opening Dues:</strong> Enter any pre-existing receivables or payables in the Opening Balance field when creating customer or supplier profiles.</li>
            </ol>
          `, true)}
          ${buildAcc("Step 2: Dashboard KPIs & Financial Formulas", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>Today's Total Sales:</strong> Net value of all invoices generated today (less sales returns).</li>
              <li><strong>Live Cash in Hand:</strong> Real-time physical cash sitting in your drawer across all cash inflows and outflows.</li>
              <li><strong>Net Profit:</strong> Calculated as <code>(Sales Revenue − Cost of Goods Sold − Discounts) + Other Income − Operating Expenses</code>.</li>
              <li><strong>Receivables & Payables:</strong> Live total of customer due balances and supplier payable balances.</li>
              <li><strong>Stock Valuation:</strong> Total capital locked in inventory (<code>Current Stock × Purchase Cost</code>).</li>
            </ul>
            ${buildExampleBox("Live Cash in Hand Formula:", "<code>Cash in Hand = (Cash Capital In + Cash Sales Paid + Customer Due Cash Collected + Cash Income + Bank Cash Withdrawals) − (Cash Purchases + Supplier Cash Paid + Cash Expenses/Payroll + Bank Cash Deposits + Owner Cash Drawings + Cash Sales Refunds)</code>")}
          `, true)}
          ${buildAcc("Step 3: Project Info & Official Repository", `
            <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); padding:12px 16px; border-radius:10px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
              <div>
                <div style="font-weight:700; color:var(--primary);">🔗 github.com/tufaful/shop-management-pro</div>
                <div style="font-size:12px; color:var(--text-muted);">Shop Management Pro — Enterprise Offline ERP</div>
              </div>
              <a href="https://github.com/tufaful/shop-management-pro" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary" style="text-decoration:none; font-weight:700;">Visit GitHub Repository ↗</a>
            </div>
          `, false)}
        `
      },

      // CHAPTER 2
      {
        id: "sales_pos",
        category: "sales",
        icon: "🛒",
        titleBangla: "২. পিওএস (POS) বিক্রয়, বারকোড ও বিলিং",
        titleEnglish: "2. POS Sales, Barcode & Billing",
        quickActions: [
          { labelBn: "🛒 নতুন বিক্রি (POS) শুরু করুন", labelEn: "🛒 Open POS Screen", onclick: "App.navigate('sales')" },
          { labelBn: "🧾 বিক্রয় চালান খাতা", labelEn: "🧾 View Invoices", onclick: "App.navigate('invoices')" }
        ],
        contentBangla: `
          <p style="margin-bottom:14px;">দ্রুত ও নির্ভুলভাবে ক্যাশ মেমো তৈরি, বারকোড স্ক্যানিং, পাইকারি/খুচরা বিক্রয় এবং মাল্টি-পেমেন্ট গ্রহণের জন্য <strong>পিওএস (POS) বিক্রয়</strong> মডিউল ব্যবহৃত হয়।</p>
          ${buildAcc("১. কার্টে পণ্য যোগ, বারকোড স্ক্যানার ও প্রাইস টিয়ার (Retail / Wholesale / Dealer)", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>বারকোড স্ক্যানার:</strong> ইউএসবি বা ওয়্যারলেস বারকোড স্ক্যানার দিয়ে স্ক্যান করলে পণ্যটি স্বয়ংক্রিয়ভাবে কার্টে যুক্ত হয়ে যাবে। একই পণ্য বারবার স্ক্যান করলে তার পরিমাণ (Quantity) বাড়তে থাকবে।</li>
              <li><strong>দ্রুত সার্চ:</strong> পণ্যের নাম, কোড বা বারকোডের অংশ লিখে সার্চ করুন অথবা ক্যাটাগরি ফিল্টার বাটনে ক্লিক করে পণ্য বাছাই করুন।</li>
              <li><strong>খুচরা, পাইকারি ও ডিলার মূল্য (Price Tiers):</strong> কার্টের উপরে থাকা প্রাইস মোড থেকে <code>Retail (খুচরা)</code>, <code>Wholesale (পাইকারি)</code> বা <code>VIP/Dealer</code> সিলেক্ট করলে কার্টের সকল পণ্যের দাম সাথে সাথে সেই স্তরে পরিবর্তিত হবে।</li>
              <li><strong>লগইনকৃত ইউজার অটো-এন্ট্রি:</strong> যে ইউজার বা সেলসম্যান লগইন করে বিল করছেন, তার নাম ও আইডি স্বয়ংক্রিয়ভাবে মেমোতে রেকর্ড হয় এবং তার সেলস কমিশন ও মাসিক টার্গেট প্রগ্রেসে যুক্ত হয় (আলাদা করে সেলসম্যান সিলেক্ট করার প্রয়োজন নেই)।</li>
            </ul>
          `, true)}
          ${buildAcc("২. সিরিয়াল/IMEI নম্বর, ওয়ারেন্টি ও বিক্রয় নোট যুক্ত করা", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li>ইলেকট্রনিক্স, মোবাইল বা ব্যাটারির মতো পণ্যের ক্ষেত্রে কার্টে প্রতিটি আইটেমের নিচে <strong>S/N বা IMEI</strong> এবং <strong>ওয়ারেন্টি মেয়াদ (যেমন: 1 Year / 6 Months)</strong> লেখার ঘর থাকে।</li>
              <li>এখানে সিরিয়াল নম্বর লিখে বিল করলে পরবর্তীতে <strong>ওয়ারেন্টি ও সার্ভিসিং সেন্টারে</strong> শুধু সিরিয়াল নম্বর সার্চ করেই কবে কার কাছে পণ্যটি বিক্রি হয়েছিল এবং ওয়ারেন্টি আছে কিনা তা ১ সেকেন্ডে বের করা যায়।</li>
            </ul>
          `, true)}
          ${buildAcc("৩. ডিসকাউন্ট, ভ্যাট, লয়্যালটি পয়েন্ট ও কাস্টমার অগ্রিম সমন্বয়", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>ডিসকাউন্ট ও ভ্যাট:</strong> টাকার পরিমাণে (৳) অথবা শতাংশে (%) ডিসকাউন্ট এবং ভ্যাট/ট্যাক্স ও ডেলিভারি চার্জ যুক্ত করা যায়।</li>
              <li><strong>লয়্যালটি পয়েন্ট রিডিম (Redeem Points):</strong> নিয়মিত কাস্টমারদের অর্জিত পয়েন্ট ভাঙিয়ে বিলের টাকা কমানো যায়।</li>
              <li><strong>অগ্রিম জমা ও ক্রেডিট লিমিট চেক:</strong> কোনো কাস্টমারের যদি পূর্বের অগ্রিম জমা (Advance Balance) থাকে, তবে সিস্টেম তা বিলের সাথে সমন্বয় করার সুযোগ দেয়। আবার কাস্টমারের বকেয়া যদি তার নির্ধারিত <strong>ক্রেডিট লিমিট (Credit Limit)</strong> অতিক্রম করে, তবে সিস্টেম সতর্কবার্তা প্রদর্শন করে।</li>
            </ul>
            ${buildExampleBox("বাস্তব উদাহরণ — নগদ ও বাকি সমন্বয়ে বিল:", "ধরুন, মোট বিল ১,৫০০ টাকা। কাস্টমার নগদ ১,০০০ টাকা দিলেন। আপনি 'নগদ প্রাপ্তি (Paid)' ঘরে ১০০০ লিখলে বাকি ৫০০ টাকা স্বয়ংক্রিয়ভাবে ওই কাস্টমারের বকেয়া খাতায় (Due Ledger) যুক্ত হবে এবং চাইলে চেকবক্সে টিক দিয়ে সাথে সাথেই <strong>বকেয়া পরিশোধের ওয়াদা তারিখ (Promise Date)</strong> সেট করে দিতে পারবেন।")}
          `, true)}
          ${buildAcc("৪. বিল হোল্ড (Hold Cart) ও থার্মাল/A4 প্রিন্ট", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li>একজন কাস্টমারের বিল করার মাঝখানে তিনি আরও পণ্য আনতে গেলে <strong>⏸️ হোল্ড (Hold)</strong> বাটনে চাপ দিয়ে বিলটি অপেক্ষমাণ রেখে অন্য কাস্টমারের বিল করতে পারবেন। পরে হোল্ড লিস্ট থেকে ১ ক্লিকেই বিলটি ফিরিয়ে আনা যাবে।</li>
              <li>বিল সেভ করার পর সাথে সাথে <strong>Thermal POS (80mm/58mm)</strong> রসিদ অথবা <strong>A4 / A5 পূর্ণাঙ্গ চালান</strong> প্রিন্ট করা যাবে।</li>
            </ul>
          `, false)}
        `,
        contentEnglish: `
          <p style="margin-bottom:14px;">The <strong>POS & Sales</strong> module is engineered for high-speed checkout, barcode scanning, multi-tier pricing, serial/warranty tracking, and split/due payments.</p>
          ${buildAcc("1. Adding Items, Barcode Scanning & Price Tiers", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>Barcode Scanner:</strong> Scan any barcode to immediately add or increment the item in the cart.</li>
              <li><strong>Price Tiers:</strong> Switch between <code>Retail</code>, <code>Wholesale</code>, or <code>Dealer</code> pricing modes dynamically.</li>
              <li><strong>Automatic Salesman Attribution:</strong> Every POS invoice automatically records the currently logged-in user/salesman and credits their sales commission and monthly target progress without manual selection.</li>
            </ul>
          `, true)}
          ${buildAcc("2. Serial/IMEI Tracking & Warranty Periods", `
            <p>Enter item-level Serial/IMEI numbers and warranty periods directly inside the POS cart. These are indexed for instant lookup in the Warranty & RMA Center.</p>
          `, true)}
          ${buildAcc("3. Discounts, Loyalty Points, Credit Limit & Promise Date", `
            <p>Apply flat or percentage discounts, redeem customer loyalty points, and record partial or full payments via Cash, Bank, or MFS. If a balance remains unpaid, you can immediately set a <strong>Due Promise Date</strong> right from the checkout screen.</p>
          `, true)}
        `
      },

      // CHAPTER 3
      {
        id: "returns_quotations",
        category: "sales",
        icon: "↩️",
        titleBangla: "৩. বিক্রয় ফেরত, ক্রয় ফেরত ও কোটেশন",
        titleEnglish: "3. Sales/Purchase Returns & Quotations",
        quickActions: [
          { labelBn: "↩️ বিক্রয় ফেরত মডিউল", labelEn: "↩️ Sales Returns", onclick: "App.navigate('sales_returns')" },
          { labelBn: "📋 প্রাইস কোটেশন তৈরি", labelEn: "📋 Quotations", onclick: "App.navigate('quotations')" }
        ],
        contentBangla: `
          <p style="margin-bottom:14px;">বিক্রিত পণ্য ফেরত নেওয়া, মহাজনের কাছে ত্রুটিপূর্ণ মাল ফেরত পাঠানো এবং কর্পোরেট ক্রেতাদের প্রাইস কোটেশন দেওয়ার সম্পূর্ণ নিয়ম:</p>
          ${buildAcc("১. বিক্রয় ফেরত (Sales Return) ও হিসাব সমন্বয়", `
            <ol style="padding-left:20px; line-height:1.8;">
              <li><strong>বিক্রয় ফেরত (Sales Returns)</strong> মেনুতে যান অথবা চালান খাতা থেকে নির্দিষ্ট মেমোর রিটার্ন অপশনে ক্লিক করুন।</li>
              <li>মূল মেমো নম্বর নির্বাচন করলে মেমোর পণ্যগুলো দেখাবে। যে পণ্যটি যত পিস ফেরত এসেছে তা নির্ধারণ করুন।</li>
              <li><strong>টাকা ফেরতের মাধ্যম নির্বাচন:</strong>
                <ul>
                  <li><em>কাস্টমার বকেয়া থেকে কর্তন (Deduct from Due):</em> কাস্টমারের কাছে পাওনা থাকলে ফেরত পণ্যের টাকা তার বকেয়া থেকে কমে যাবে।</li>
                  <li><em>নগদ ক্যাশ ফেরত (Cash Refund):</em> কাস্টমারকে নগদ টাকা ফেরত দিলে ক্যাশ ড্রয়ার থেকে তা বিয়োগ হবে।</li>
                </ul>
              </li>
              <li>ফেরত নেওয়া ভালো পণ্য স্বয়ংক্রিয়ভাবে আপনার বর্তমান স্টকে যোগ (Restock) হয়ে যাবে এবং লাভ-ক্ষতির হিসাবও স্বয়ংক্রিয়ভাবে সমন্বয় হবে।</li>
            </ol>
          `, true)}
          ${buildAcc("২. মহাজন ক্রয় ফেরত (Purchase Return)", `
            <p>মহাজনের কাছ থেকে কেনা কোনো পণ্য নষ্ট বা ভুল হলে <strong>ক্রয় ফেরত (Purchase Return)</strong> এন্ট্রি করুন। এতে গুদাম থেকে ওই পণ্যের স্টক কমে যাবে এবং মহাজনের প্রদেয় দেনা ব্যালেন্স থেকে সমপরিমাণ টাকা কমে যাবে (অথবা নগদ ফেরত হিসেবে জমা হবে)।</p>
          `, true)}
          ${buildAcc("৩. প্রাইস কোটেশন / এস্টিমেট (Price Quotations) ও ১-ক্লিক মেমো রূপান্তর", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li>কোনো ক্রেতা বা প্রতিষ্ঠান পণ্য কেনার আগে দরপত্র বা এস্টিমেট চাইলে <strong>কোটেশন (Quotations)</strong> মডিউল থেকে কোটেশন তৈরি করে প্রিন্ট করে দিন।</li>
              <li>কোটেশন তৈরি করলে স্টক কমে না বা ক্যাশ হিসাবেও প্রভাব পড়ে না।</li>
              <li>ক্রেতা অর্ডার নিশ্চিত করলে কোটেশন তালিকার <strong>"🛒 মেমোতে রূপান্তর (Convert to Sale)"</strong> বাটনে ক্লিক করলেই সব পণ্য নিয়ে সরাসরি POS কার্ট ওপেন হবে!</li>
            </ul>
          `, true)}
        `,
        contentEnglish: `
          <p style="margin-bottom:14px;">Handle customer returns, supplier purchase returns, and pre-sale price estimates seamlessly with automatic stock and ledger reconciliation.</p>
          ${buildAcc("1. Sales Returns & Refund Modes", `
            <p>Select the original invoice, specify returned quantities, and choose whether to refund in Cash or deduct from the Customer's Due Balance. Returned items automatically restock into inventory and adjust net profit.</p>
          `, true)}
          ${buildAcc("2. Purchase Returns to Suppliers", `
            <p>Return defective or excess stock to suppliers. Inventory stock is reduced and the supplier's payable balance is automatically credited.</p>
          `, true)}
          ${buildAcc("3. Price Quotations & 1-Click POS Conversion", `
            <p>Generate professional price quotations with validity dates without affecting stock. Once approved by the client, click <strong>Convert to Sale</strong> to load all quoted items directly into the POS checkout screen.</p>
          `, true)}
        `
      },

      // CHAPTER 4
      {
        id: "due_promise_followup",
        category: "sales",
        icon: "👥",
        titleBangla: "৪. কাস্টমার বকেয়া, ওয়াদা ট্র্যাকার ও তাগাদা সেন্টার",
        titleEnglish: "4. Customer Due, Promise Tracker & Follow-up",
        quickActions: [
          { labelBn: "📝 বাকি খাতা ও তাগাদা সেন্টার", labelEn: "📝 Due & Follow-up Center", onclick: "App.navigate('due')" },
          { labelBn: "👥 কাস্টমার তালিকা", labelEn: "👥 Customers List", onclick: "App.navigate('customers')" }
        ],
        contentBangla: `
          <p style="margin-bottom:14px;">ব্যবসার বকেয়া টাকা সময়মতো আদায় করার জন্য রয়েছে <strong>কাস্টমার ওয়াদা ট্র্যাকার (Promise Date Tracker)</strong> এবং <strong>আজকের তাগাদা সেন্টার (Daily Follow-up Center)</strong>।</p>
          ${buildAcc("১. বকেয়া আদায়, ডিসকাউন্ট ছাড় ও অগ্রিম জমা (Advance Balance)", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>বাকি আদায় (Collect Due):</strong> কাস্টমার বা বাকি খাতা থেকে <em>"বাকি আদায়"</em> বাটনে ক্লিক করে ক্যাশ, ব্যাংক বা বিকাশ/নগদে টাকা গ্রহণ করুন এবং মানি রসিদ প্রিন্ট দিন।</li>
              <li><strong>বকেয়া নিষ্পত্তিতে ছাড় (Settlement Discount):</strong> যেমন ১,০২০ টাকা বকেয়ার মধ্যে কাস্টমার ১,০০০ টাকা দিয়ে হিসাব ক্লোজ করতে চাইলে ২০ টাকা ডিসকাউন্ট ঘরে দিলে কাস্টমারের পুরো ১,০২০ টাকা বকেয়াই শূন্য হয়ে যাবে।</li>
              <li><strong>অগ্রিম জমা (Advance Balance):</strong> কাস্টমার যদি বকেয়ার চেয়ে বেশি টাকা জমা দেন, তবে অতিরিক্ত টাকা তার প্রোফাইলে <code>🌟 অগ্রিম জমা স্থিতি</code> হিসেবে সংরক্ষিত থাকবে এবং চাইলে পরবর্তীতে পণ্য ক্রয়ে বা <em>"অগ্রিম টাকা ফেরত"</em> অপশনে ফেরত দেওয়া যাবে।</li>
            </ul>
          `, true)}
          ${buildAcc("২. কাস্টমার ওয়াদা ট্র্যাকার ও আজকের তাগাদা তালিকা (Promise Date & Follow-up Center)", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>ওয়াদা তারিখ সেট করা:</strong> কাস্টমার কবে বকেয়া টাকা দেবেন বলে কথা দিয়েছেন, তা কাস্টমার কার্ডের <strong>📅 ওয়াদা তারিখ নির্ধারণ</strong> বাটন থেকে অথবা POS ও বাকি আদায় স্ক্রিন থেকে সেট করে রাখুন।</li>
              <li><strong>আজকের তাগাদা ও উত্তীর্ণ ওয়াদা (Overdue):</strong> <strong>বাকি খাতা (Due Management)</strong>-এ গেলে উপরে বিশেষ তাগাদা প্যানেলে দেখতে পাবেন:
                <ul>
                  <li>🔴 <strong>উত্তীর্ণ ওয়াদা (Overdue Promises):</strong> যাদের টাকা দেওয়ার কথা ছিল গত কয়েক দিনে কিন্তু এখনো দেয়নি।</li>
                  <li>🟡 <strong>আজকের তাগাদা (Today's Follow-up):</strong> যাদের আজ টাকা পরিশোধ করার কথা রয়েছে।</li>
                  <li>🟢 <strong>আসন্ন ওয়াদা (Upcoming):</strong> আগামী দিনগুলোতে যাদের ওয়াদা রয়েছে।</li>
                </ul>
              </li>
              <li><strong>ওয়ান-ক্লিক WhatsApp ও কল তাগাদা:</strong> প্রতিটি কাস্টমারের পাশে থাকা WhatsApp বাটনে ক্লিক করলে স্বয়ংক্রিয়ভাবে দোকানের নাম ও বকেয়ার পরিমাণসহ সুন্দর বাংলা তাগাদা মেসেজ তৈরি হয়ে যাবে।</li>
            </ul>
            ${buildTipBox("দ্রুত বকেয়া আদায়ের প্রো-টিপ:", "প্রতিদিন সকালে দোকানে এসে প্রথমেই 'বাকি খাতা'র 'উত্তীর্ণ ওয়াদা' এবং 'আজকের তাগাদা' ফিল্টারে ক্লিক করে তালিকাটি দেখে নিন এবং কাস্টমারদের রিমাইন্ডার পাঠান।")}
          `, true)}
        `,
        contentEnglish: `
          <p style="margin-bottom:14px;">Maximize cash recovery with the <strong>Customer Due Promise Tracker</strong>, <strong>Daily Follow-up Center</strong>, Advance Balance ledger, and WhatsApp reminders.</p>
          ${buildAcc("1. Due Collection, Settlement Discounts & Advance Balances", `
            <p>Record partial or full due collections via Cash, Bank, or MFS. Any overpayment automatically converts into a Customer Advance Balance (credit) that can be used on future invoices or refunded.</p>
          `, true)}
          ${buildAcc("2. Promise Date Tracker & Daily Follow-up Center", `
            <p>Assign a payment promise date to any due customer. The Due Management hub automatically segments customers into <strong>Overdue Promises</strong>, <strong>Today's Follow-ups</strong>, and <strong>Upcoming Promises</strong>, complete with 1-click WhatsApp reminder templates.</p>
          `, true)}
        `
      },

      // CHAPTER 5
      {
        id: "purchases_suppliers",
        category: "inventory",
        icon: "🚚",
        titleBangla: "৫. মহাজন ক্রয়, পারচেজ অর্ডার (PO) ও দেনা",
        titleEnglish: "5. Suppliers, Purchases & Payables",
        quickActions: [
          { labelBn: "🚚 মাল ক্রয় খাতা (Purchases)", labelEn: "🚚 Purchases", onclick: "App.navigate('purchases')" },
          { labelBn: "🏭 সাপ্লায়ার / মহাজন তালিকা", labelEn: "🏭 Suppliers", onclick: "App.navigate('suppliers')" },
          { labelBn: "📑 পারচেজ অর্ডার (PO)", labelEn: "📑 Purchase Orders", onclick: "App.navigate('purchase_orders')" }
        ],
        contentBangla: `
          <p style="margin-bottom:14px;">মহাজন বা কোম্পানি থেকে মালামাল ক্রয় করে গুদামে স্টক তোলা এবং মহাজনের দেনা ও লেজার পরিচালনা করার নিয়ম:</p>
          ${buildAcc("১. নতুন মাল ক্রয় (Purchase Entry) ও গড় ক্রয়মূল্য সমন্বয়", `
            <ol style="padding-left:20px; line-height:1.8;">
              <li><strong>মাল ক্রয় (Purchases)</strong> মডিউলে গিয়ে <strong>"➕ নতুন মাল ক্রয়"</strong> বাটনে ক্লিক করুন।</li>
              <li>সাপ্লায়ার/মহাজন নির্বাচন করুন এবং ক্রয়কৃত পণ্য, পরিমাণ, নতুন ক্রয়মূল্য ও বিক্রয়মূল্য লিখুন।</li>
              <li>পরিশোধিত টাকা (Paid Amount) এবং পেমেন্ট মাধ্যম (Cash / Bank / MFS) দিন।</li>
              <li>সংরক্ষণ করার সাথে সাথে পণ্যের স্টক বৃদ্ধি পাবে, ক্যাশ বা ব্যাংক ব্যালেন্স থেকে পরিশোধিত টাকা কমবে এবং অবশিষ্ট টাকা মহাজনের প্রদেয় দেনা (Payable Due) খাতায় যোগ হবে।</li>
            </ol>
          `, true)}
          ${buildAcc("২. পারচেজ অর্ডার (Purchase Orders - PO)", `
            <p>মহাজনের কাছে মালামালের অর্ডার পাঠানোর জন্য <strong>পারচেজ অর্ডার (PO)</strong> তৈরি করুন। পরবর্তীতে মালামাল দোকানে পৌঁছালে ১ ক্লিকেই PO থেকে মূল পারচেজ চালানে রূপান্তর করে স্টক ইন করতে পারবেন।</p>
          `, true)}
          ${buildAcc("৩. মহাজন দেনা পরিশোধ ও খতিয়ান (Supplier Ledger)", `
            <p><strong>সাপ্লায়ার তালিকা</strong> বা <strong>বাকি খাতা</strong> থেকে যেকোনো মহাজনের ওপর ক্লিক করে <em>"মহাজন দেনা পরিশোধ"</em> করতে পারবেন এবং <em>"সাপ্লায়ার খতিয়ান"</em> থেকে তারিখ অনুযায়ী কত টাকার মাল কেনা হয়েছে ও কত টাকা পরিশোধ করা হয়েছে তার পূর্ণাঙ্গ স্টেটমেন্ট প্রিন্ট করতে পারবেন।</p>
          `, true)}
        `,
        contentEnglish: `
          <p style="margin-bottom:14px;">Manage supplier procurement, Purchase Orders (PO), inventory restocking, and accounts payable ledgers.</p>
          ${buildAcc("1. Recording Purchases & Automatic Stock Update", `
            <p>When you save a purchase invoice, product stock quantities and unit costs update immediately, paid amounts deduct from Cash or Bank/MFS, and unpaid balances post to the supplier's payable ledger.</p>
          `, true)}
          ${buildAcc("2. Purchase Orders (PO) & Supplier Ledger", `
            <p>Create formal Purchase Orders for vendors and convert them into actual stock-in purchases upon delivery. View complete chronological debit/credit statements in the Supplier Ledger.</p>
          `, true)}
        `
      },

      // CHAPTER 6
      {
        id: "inventory_audit",
        category: "inventory",
        icon: "📦",
        titleBangla: "৬. ইনভেন্টরি, কম্বো প্যাক, মেয়াদ ও স্টক অডিট",
        titleEnglish: "6. Inventory, Combo Packs, Expiry & Audit",
        quickActions: [
          { labelBn: "📦 ইনভেন্টরি ও স্টক", labelEn: "📦 Inventory", onclick: "App.navigate('products')" },
          { labelBn: "📋 ফিজিক্যাল স্টক অডিট", labelEn: "📋 Stock Audit", onclick: "App.navigate('stock_audit')" },
          { labelBn: "🔳 বারকোড স্টিকার প্রিন্ট", labelEn: "🔳 Barcode Generator", onclick: "App.navigate('barcode')" },
          { labelBn: "⏳ মেয়াদ ট্র্যাকার", labelEn: "⏳ Expiry Tracker", onclick: "App.navigate('expiry')" }
        ],
        contentBangla: `
          <p style="margin-bottom:14px;">গুদামের মালামাল নিখুঁত রাখতে কম্বো প্যাক, মেয়াদোত্তীর্ণ ট্র্যাকিং, ফিজিক্যাল স্টক অডিট এবং বারকোড লেবেল প্রিন্টিংয়ের বিস্তারিত গাইড:</p>
          ${buildAcc("১. পণ্য যোগ, লো-স্টক অ্যালার্ট ও কম্বো/বান্ডেল প্যাক (Combo Packs)", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>লো-স্টক বা রি-অর্ডার অ্যালার্ট:</strong> প্রতিটি পণ্যে <em>Minimum Stock Alert</em> সংখ্যা দিয়ে রাখলে স্টক সেই সংখ্যার নিচে নামলেই ড্যাশবোর্ড ও ইনভেন্টরিতে সতর্কতা দেখাবে।</li>
              <li><strong>কম্বো বা বান্ডেল প্যাক তৈরি:</strong> একাধিক পণ্য মিলিয়ে একটি অফার প্যাক (যেমন: ঈদ কম্বো বা গিফট প্যাক) তৈরি করতে পারবেন। কম্বো প্যাক বিক্রি করলে তার ভেতরের মূল পণ্যগুলোর স্টক স্বয়ংক্রিয়ভাবে আনুপাতিক হারে কমে যাবে।</li>
            </ul>
          `, true)}
          ${buildAcc("২. ফিজিক্যাল স্টক অডিট ও স্টক সমন্বয় (Physical Stock Audit)", `
            <ol style="padding-left:20px; line-height:1.8;">
              <li>দোকানের বাস্তব মালামাল গুনে সফটওয়্যারের স্টকের সাথে মেলানোর জন্য <strong>স্টক অডিট (Stock Audit)</strong> মডিউলে যান।</li>
              <li>সফটওয়্যারে থাকা স্টক (System Stock) এর পাশে বাস্তবে গণনাকৃত স্টক (Physical Count) লিখুন।</li>
              <li>সিস্টেম স্বয়ংক্রিয়ভাবে ঘাটতি (Shortage) বা উদ্বৃত্ত (Surplus) বের করে স্টক সমন্বয় করে দেবে এবং অডিট রিপোর্ট সংরক্ষণ করবে।</li>
            </ol>
          `, true)}
          ${buildAcc("৩. মেয়াদোত্তীর্ণ ট্র্যাকিং (Expiry) ও বারকোড জেনারেটর", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>মেয়াদ ব্যবস্থাপনা:</strong> ওষুধ, খাদ্যপণ্য বা প্রসাধনীর মেয়াদ (Expiry Date) দিয়ে রাখলে মেয়াদ শেষ হওয়ার আগেই সিস্টেম রঙিন সংকেত দিয়ে সতর্ক করবে।</li>
              <li><strong>বারকোড প্রিন্ট:</strong> নিজস্ব উৎপাদিত বা বারকোডবিহীন পণ্যের জন্য সিস্টেম থেকে স্বয়ংক্রিয় বারকোড তৈরি করে স্টিকার প্রিন্ট করে পণ্যের গায়ে লাগাতে পারবেন।</li>
            </ul>
          `, true)}
        `,
        contentEnglish: `
          <p style="margin-bottom:14px;">Maintain 100% inventory accuracy with low-stock alerts, combo bundles, expiry tracking, physical stock audits, and custom barcode label printing.</p>
          ${buildAcc("1. Products, Low-Stock Alerts & Combo Packs", `
            <p>Configure reorder thresholds and create multi-item Combo/Bundle packs that automatically deduct component stock upon sale.</p>
          `, true)}
          ${buildAcc("2. Physical Stock Audit & Reconciliation", `
            <p>Compare system stock against physical shelf counts, automatically calculate variance (surplus/shortage), and reconcile inventory with a permanent audit trail.</p>
          `, true)}
        `
      },

      // CHAPTER 7
      {
        id: "damage_warranty_rma",
        category: "inventory",
        icon: "⚖️",
        titleBangla: "৭. ড্যামেজ রাইট-অফ ও ওয়ারেন্টি (RMA) সেন্টার",
        titleEnglish: "7. Damage Write-Off & Warranty RMA Center",
        quickActions: [
          { labelBn: "🛠️ ওয়ারেন্টি ও RMA সেন্টার", labelEn: "🛠️ Warranty & RMA Center", onclick: "App.navigate('warranty_center')" },
          { labelBn: "⚖️ ড্যামেজ রাইট-অফ খাতা", labelEn: "⚖️ Damage Write-Off Register", onclick: "App.navigate('damage_register')" }
        ],
        contentBangla: `
          <p style="margin-bottom:14px;">বিক্রয়োত্তর ওয়ারেন্টি সার্ভিসিং এবং দোকানের ভাঙা/নষ্ট পণ্যের আর্থিক ক্ষতি হিসাব করার নিয়ম:</p>
          ${buildAcc("১. ওয়ারেন্টি ক্লেইম, সিরিয়াল লুকআপ ও সাপ্লায়ার RMA", `
            <ol style="padding-left:20px; line-height:1.8;">
              <li><strong>সিরিয়াল/IMEI যাচাই:</strong> <strong>ওয়ারেন্টি সেন্টার</strong> থেকে কাস্টমারের মেমো নম্বর, মোবাইল নম্বর বা পণ্যের সিরিয়াল নম্বর সার্চ করলেই বিক্রির তারিখ, কত দিন পার হয়েছে এবং ওয়ারেন্টি মেয়াদ আছে কিনা তা সাথে সাথে দেখা যাবে।</li>
              <li><strong>সার্ভিস জব ও টোকেন প্রিন্ট:</strong> পণ্যটি সার্ভিসিংয়ের জন্য গ্রহণ করে সমস্যার বিবরণ লিখে সেভ করলে একটি <strong>সার্ভিস রিসিভ টোকেন (Service Claim Slip)</strong> প্রিন্ট হবে।</li>
              <li><strong>সাপ্লায়ার RMA ও পেইড সার্ভিস ফি:</strong> পণ্যটি কোম্পানিতে পাঠালে স্ট্যাটাস <code>Sent to Supplier</code>, রিপ্লেসমেন্ট পেলে নতুন সিরিয়াল নম্বর এবং আউট-অফ-ওয়ারেন্টি সার্ভিসিং হলে গ্রাহকের কাছ থেকে আদায়কৃত <strong>সার্ভিস চার্জ (৳)</strong> সরাসরি ক্যাশ বা ব্যাংকে জমা করতে পারবেন।</li>
            </ol>
          `, true)}
          ${buildAcc("২. ড্যামেজ, ভাঙা ও মেয়াদোত্তীর্ণ পণ্য রাইট-অফ (Damage Write-Off)", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li>দোকানে কোনো পণ্য ভেঙে গেলে, পচে গেলে বা মেয়াদ শেষ হয়ে গেলে <strong>ড্যামেজ রাইট-অফ রেজিস্টার</strong> থেকে <em>"➕ নতুন ড্যামেজ রাইট-অফ ভাউচার"</em> খুলুন।</li>
              <li>পণ্য ও নষ্ট হওয়া পরিমাণ সিলেক্ট করলে মভালেই সাথে সাথে <strong>কর্তনের পর অবশিষ্ট স্টক</strong> এবং <strong>মোট ক্ষতির পরিমাণ (৳)</strong> লাইভ প্রিভিউ দেখাবে।</li>
              <li>সংরক্ষণ করলে স্টক থেকে নষ্ট পণ্য বিয়োগ হবে এবং ডাবল-এন্ট্রি খরচের খাতায় (Operating Expense) ক্ষতির টাকা যুক্ত হয়ে নিট লাভ সমন্বয় করবে। ভুলবশত এন্ট্রি হলে <strong>↩️ রিভার্স</strong> বাটনে চাপ দিলে স্টক পুনরায় ফিরে আসবে।</li>
            </ul>
          `, true)}
        `,
        contentEnglish: `
          <p style="margin-bottom:14px;">Track post-sale warranty claims, supplier RMA replacements, paid repair fees, and inventory damage write-offs.</p>
          ${buildAcc("1. Serial/IMEI Warranty Lookup & RMA Workflow", `
            <p>Search any sold Serial/IMEI or invoice number to verify warranty eligibility, print customer service tokens, track supplier RMA status (Received → Sent to Supplier → Ready/Replaced → Delivered), and collect paid service charges directly into Cash/Bank ledgers.</p>
          `, true)}
          ${buildAcc("2. Damage & Expired Stock Write-Off Vouchers", `
            <p>Create write-off vouchers with live stock-after-deduction and total loss previews. Automatically deducts damaged units from stock and posts the financial loss to operating expenses.</p>
          `, true)}
        `
      },

      // CHAPTER 8
      {
        id: "bank_mfs_cheque",
        category: "finance",
        icon: "🏦",
        titleBangla: "৮. ব্যাংক, মোবাইল ব্যাংকিং (MFS), ট্রান্সফার ও চেক",
        titleEnglish: "8. Bank, MFS, Account Transfer & Cheques",
        quickActions: [
          { labelBn: "🏦 ব্যাংক ও MFS খতিয়ান", labelEn: "🏦 Bank & MFS Ledger", onclick: "App.navigate('bank_ledger')" },
          { labelBn: "🔄 ব্যাংক ↔ MFS ট্রান্সফার", labelEn: "🔄 Account-to-Account Transfer", onclick: "if(typeof App.openBankTransferModal==='function') App.openBankTransferModal(); else App.navigate('bank_ledger');" },
          { labelBn: "🎫 চেক ও PDC রেজিস্টার", labelEn: "🎫 Cheque Register", onclick: "App.navigate('cheque_register')" }
        ],
        contentBangla: `
          <p style="margin-bottom:14px;">দোকানের ব্যাংক অ্যাকাউন্ট এবং বিকাশ, নগদ, রকেট ওয়ালেটের প্রতিটি লেনদেন ও আন্তঃট্রান্সফার নিখুঁতভাবে পরিচালনা করার নিয়ম:</p>
          ${buildAcc("১. ক্যাশ জমা (Deposit) ও উত্তোলন (Withdraw)", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>ক্যাশ থেকে ব্যাংকে জমা:</strong> দোকানের ক্যাশ ড্রয়ার থেকে টাকা নিয়ে ব্যাংকে জমা দিলে ক্যাশ ইন হ্যান্ড কমে যাবে এবং ব্যাংক ব্যালেন্স বাড়বে।</li>
              <li><strong>ব্যাংক থেকে ক্যাশ উত্তোলন:</strong> ব্যাংক বা বিকাশ এজেন্ট থেকে টাকা ক্যাশ আউট করে দোকানে আনলে ব্যাংক ব্যালেন্স কমবে এবং দোকানের ক্যাশ ড্রয়ারে টাকা যোগ হবে।</li>
            </ul>
          `, true)}
          ${buildAcc("২. ব্যাংক ও মোবাইল ব্যাংকিংয়ের মধ্যে সরাসরি ট্রান্সফার (Bank-to-MFS / Account Transfer)", `
            <p style="margin-bottom:8px;">ক্যাশ ড্রয়ারকে প্রভাবিত না করে এক ব্যাংক বা মোবাইল ওয়ালেট থেকে অন্য ব্যাংক বা মোবাইল ওয়ালেটে টাকা পাঠাতে <strong>"🔄 ব্যাংক ↔ MFS ট্রান্সফার"</strong> বাটন ব্যবহার করুন:</p>
            <ol style="padding-left:20px; line-height:1.8;">
              <li><strong>উৎস অ্যাকাউন্ট (From Account):</strong> যে অ্যাকাউন্ট থেকে টাকা যাবে (যেমন: সিটি ব্যাংক বা বিকাশ মার্চেন্ট) তা সিলেক্ট করুন।</li>
              <li><strong>গন্তব্য অ্যাকাউন্ট (To Account):</strong> যে অ্যাকাউন্টে টাকা জমা হবে (যেমন: নগদ বা ইসলামী ব্যাংক) তা সিলেক্ট করুন।</li>
              <li><strong>ট্রান্সফার পরিমাণ ও চার্জ/ফি (Fee):</strong> টাকার পরিমাণ এবং ক্যাশ-আউট বা ফান্ড ট্রান্সফার চার্জ (যদি থাকে) লিখুন।</li>
            </ol>
            ${buildExampleBox("বাস্তব উদাহরণ — বিকাশ থেকে ব্যাংকে টাকা ট্রান্সফার:", "ধরুন, বিকাশ ওয়ালেট থেকে ২০,০০০ টাকা ব্যাংকে ট্রান্সফার করলেন এবং বিকাশ চার্জ কাটল ২০০ টাকা। সিস্টেম স্বয়ংক্রিয়ভাবে বিকাশ থেকে ২০,২০০ টাকা বিয়োগ করবে, ব্যাংকে ২০,০০০ টাকা জমা করবে এবং ২০০ টাকা 'ব্যাংক ও MFS চার্জ' হিসেবে খরচের খাতায় এন্ট্রি করবে। পরবর্তীতে এই ট্রান্সফার ডিলিট বা এডিট করলে দুটি অ্যাকাউন্ট এবং খরচের খাতা একসাথে স্বয়ংক্রিয়ভাবে সমন্বয় হবে")}
          `, true)}
          ${buildAcc("৩. পোস্ট-ডেটেড চেক (PDC) ও চেক রেজিস্টার", `
            <p>কাস্টমারের কাছ থেকে পাওয়া চেক বা মহাজনকে দেওয়া চেকের নম্বর, ব্যাংকের নাম এবং ম্যাচিউরিটি তারিখ <strong>চেক রেজিস্টার</strong>-এ এন্ট্রি করে রাখুন। চেকের তারিখ ঘনিয়ে এলে ড্যাশবোর্ডে অ্যালার্ট পাবেন এবং চেক পাস (Cleared) হলে ১ ক্লিকেই ব্যাংক ও কাস্টমার/মহাজন লেজারে টাকা সমন্বয় হয়ে যাবে।</p>
          `, true)}
        `,
        contentEnglish: `
          <p style="margin-bottom:14px;">Manage bank accounts, mobile wallets (bKash, Nagad, Rocket), direct Account-to-Account transfers, and Post-Dated Cheques (PDC).</p>
          ${buildAcc("1. Cash Deposits & Withdrawals", `
            <p>Deposits move funds from physical Cash in Hand to the selected Bank/MFS account; Withdrawals move funds from Bank/MFS into physical Cash in Hand.</p>
          `, true)}
          ${buildAcc("2. Direct Bank-to-MFS / Account-to-Account Transfer", `
            <p>Transfer funds directly between any two Bank or MFS accounts without touching physical drawer cash. Any transfer fee entered is automatically deducted from the source account and recorded as an operating expense, with full paired-transaction sync on edit or delete.</p>
          `, true)}
          ${buildAcc("3. PDC & Cheque Register", `
            <p>Track received and issued cheques with maturity alerts and 1-click bank & party ledger clearance.</p>
          `, true)}
        `
      },

      // CHAPTER 9
      {
        id: "cash_closing_accounting",
        category: "finance",
        icon: "🧮",
        titleBangla: "৯. দৈনিক ক্যাশ ক্লোজিং, ক্যাশবুক ও অ্যাকাউন্টিং",
        titleEnglish: "9. Daily Cash Closing, Cashbook & Accounting",
        quickActions: [
          { labelBn: "🔒 দৈনিক ক্যাশ ক্লোজিং", labelEn: "🔒 Daily Cash Closing", onclick: "App.navigate('cash_closing')" },
          { labelBn: "📖 ক্যাশবুক ও ডে-বুক", labelEn: "📖 Cashbook", onclick: "App.navigate('cash_ledger')" },
          { labelBn: "💼 মূলধন ও উত্তোলন", labelEn: "💼 Capital & Drawings", onclick: "App.navigate('capital')" },
          { labelBn: "⚖️ ডাবল-এন্ট্রি ও ব্যালেন্স শিট", labelEn: "⚖️ Accounting & Balance Sheet", onclick: "if(window.AccountingEngine && typeof window.AccountingEngine.openAccountingCenterModal==='function') window.AccountingEngine.openAccountingCenterModal('statements'); else App.navigate('reports');" }
        ],
        contentBangla: `
          <p style="margin-bottom:14px;">প্রতিদিন রাতে দোকান বন্ধ করার আগে ক্যাশ মেলানো এবং ব্যবসার পূর্ণাঙ্গ আর্থিক বিবরণী (Balance Sheet, Trial Balance, Capital) দেখার নিয়ম:</p>
          ${buildAcc("১. দৈনিক ক্যাশ ক্লোজিং ও নোট গণনা (Daily Cash Closing & Denomination Counter)", `
            <ol style="padding-left:20px; line-height:1.8;">
              <li>দিনশেষে <strong>দৈনিক ক্যাশ ক্লোজিং</strong> মডিউলে যান।</li>
              <li>সফটওয়্যার আপনাকে আজকের প্রারম্ভিক ক্যাশ, সারাদিনের মোট নগদ জমা, মোট নগদ খরচ এবং <strong>প্রত্যাশিত ক্যাশ (Expected Drawer Cash)</strong> দেখাবে।</li>
              <li>ড্রয়ারে থাকা ১০০০, ৫০০, ২০০, ১০০, ৫০, ২০, ১০ টাকার নোটের সংখ্যা ইনপুট দিলে সিস্টেম স্বয়ংক্রিয়ভাবে আপনার গণনাকৃত ক্যাশ (Counted Cash) বের করবে এবং কোনো ক্যাশ শর্ট বা অতিরিক্ত (Variance) আছে কিনা তা জানাবে।</li>
              <li>ক্লোজিং সেভ করে প্রিন্ট করে রাখুন।</li>
            </ol>
          `, true)}
          ${buildAcc("২. মূলধন বিনিয়োগ ও মালিকের ব্যক্তিগত উত্তোলন (Capital & Owner Drawings)", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>মূলধন যোগ (Capital In):</strong> মালিক ব্যবসায় নতুন টাকা বিনিয়োগ করলে <strong>মূলধন ও উত্তোলন</strong> মডিউল থেকে ক্যাশ অথবা নির্দিষ্ট ব্যাংক/MFS অ্যাকাউন্ট সিলেক্ট করে জমা করুন।</li>
              <li><strong>ব্যক্তিগত উত্তোলন (Owner Drawing):</strong> পারিবারিক বা ব্যক্তিগত কাজে ব্যবসা থেকে টাকা নিলে তা দোকানের খরচে না লিখে <em>"মালিকের উত্তোলন"</em> হিসেবে এন্ট্রি করুন, যাতে ব্যবসার প্রকৃত লাভ-ক্ষতি (Net Profit) ভুল না হয়।</li>
            </ul>
          `, true)}
          ${buildAcc("৩. ডাবল-এন্ট্রি লেজার, ব্যালেন্স শিট, ঋণ ও যাকাত ক্যালকুলেটর", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>অ্যাকাউন্টিং ও ব্যালেন্স শিট:</strong> ব্যবসার মোট সম্পদ (ক্যাশ + ব্যাংক + স্টক মূল্য + কাস্টমার পাওনা + স্থায়ী সম্পদ) এবং মোট দায় ও মালিকানা স্বত্ব (মহাজন দেনা + ব্যাংক ঋণ + মূলধন + নিট মুনাফা) স্বয়ংক্রিয়ভাবে হিসাব হয়।</li>
              <li><strong>ব্যবসায়িক ঋণ (Loans / Musharakah):</strong> ব্যাংক লোন বা অংশীদারি বিনিয়োগের কিস্তি ও মুনাফা বণ্টনের হিসাব রাখা যায়।</li>
              <li><strong>যাকাত ক্যালকুলেটর:</strong> ব্যবসার যাকাতযোগ্য সম্পদ (নগদ + ব্যাংক + বিক্রয়যোগ্য স্টক + আদায়যোগ্য পাওনা − প্রদেয় দেনা) থেকে ২.৫% হারে প্রদেয় যাকাত স্বয়ংক্রিয়ভাবে হিসাব করে।</li>
            </ul>
          `, true)}
        `,
        contentEnglish: `
          <p style="margin-bottom:14px;">Reconcile physical drawer cash at the end of every shift and inspect full double-entry financial statements.</p>
          ${buildAcc("1. Daily Cash Closing & Note Denomination Counter", `
            <p>Count physical currency notes (৳1000 down to coins) at shift end, compare against Expected System Cash, log any shortage or overage variance, and print the daily closing statement.</p>
          `, true)}
          ${buildAcc("2. Owner Capital, Drawings, Balance Sheet & Zakat Calculator", `
            <p>Record owner capital injections and personal drawings tied directly to Cash or specific Bank/MFS accounts. View automated Trial Balance, Balance Sheet, Business Loans, and Islamic Zakat calculations (2.5% on net zakatable business assets).</p>
          `, true)}
        `
      },

      // CHAPTER 10
      {
        id: "challan_voucher_hub",
        category: "finance",
        icon: "🧾",
        titleBangla: "১০. ইউনিফাইড চালান ও ভাউচার হাব (১৭ প্রকার)",
        titleEnglish: "10. Unified Challan & Voucher Hub (17 Types)",
        quickActions: [
          { labelBn: "🧾 সকল চালান ও ভাউচার হাবে যান", labelEn: "🧾 Open Challan & Voucher Hub", onclick: "App.navigate('invoices')" }
        ],
        contentBangla: `
          <p style="margin-bottom:14px;">সফটওয়্যারের <strong>চালান ও ভাউচার খাতা (Challan & Voucher Hub)</strong> একটি অনন্য সেন্ট্রাল রেজিস্টার, যেখানে ব্যবসার <strong>১৭ ধরনের সকল লেনদেনের ভাউচার</strong> এক জায়গায় পাওয়া যায়:</p>
          ${buildAcc("১. যে ১৭ ধরনের চালান ও ভাউচার এখানে একত্রে পাওয়া যায়", `
            <div class="grid-2" style="gap:8px; font-size:12.5px;">
              <div>1. 🛒 বিক্রয় মেমো (Sales Invoices)</div>
              <div>2. 🚚 মহাজন মাল ক্রয় চালান (Purchase Bills)</div>
              <div>3. ↩️ বিক্রয় ফেরত চালান (Sales Returns)</div>
              <div>4. 🔙 ক্রয় ফেরত চালান (Purchase Returns)</div>
              <div>5. 💵 কাস্টমার বকেয়া আদায় রসিদ (Customer Payments)</div>
              <div>6. 💸 মহাজন দেনা পরিশোধ ভাউচার (Supplier Payments)</div>
              <div>7. 📉 ব্যয় ও খরচ ভাউচার (Expense Vouchers)</div>
              <div>8. 📈 অন্যান্য আয় ভাউচার (Income Vouchers)</div>
              <div>9. 🏦 ব্যাংক ও MFS লেনদেন স্লিপ (Bank/MFS Slips)</div>
              <div>10. 💼 মূলধন ও উত্তোলন ভাউচার (Capital & Drawings)</div>
              <div>11. 👨‍💼 স্টাফ বেতন ও অগ্রিম স্লিপ (Payroll Slips)</div>
              <div>12. 🏦 স্টাফ লোন ভাউচার (Staff Loan Vouchers)</div>
              <div>13. ⚖️ ড্যামেজ রাইট-অফ ভাউচার (Damage Write-offs)</div>
              <div>14. 🎫 চেক ও PDC ভাউচার (Cheque Records)</div>
              <div>15. 📋 প্রাইস কোটেশন (Price Quotations)</div>
              <div>16. 📑 পারচেজ অর্ডার (Purchase Orders - PO)</div>
              <div>17. 🔒 ক্যাশ ক্লোজিং, ভ্যাট ও স্টক অডিট শিট</div>
            </div>
          `, true)}
          ${buildAcc("২. লাইভ ব্যালেন্স ও স্টক সিঙ্কসহ ভাউচার এডিট (Live Balance Sync Edit)", `
            <p>চালান হাবে যেকোনো ভাউচারের পাশে থাকা <strong>✏️ সংশোধন (Edit)</strong> বাটনে ক্লিক করে আপনি যদি টাকার পরিমাণ বা পণ্যের পরিমাণ পরিবর্তন করেন, তবে সিস্টেম স্বয়ংক্রিয়ভাবে পূর্বে যুক্ত হওয়া কাস্টমার বকেয়া, মহাজন দেনা, ব্যাংক ব্যালেন্স, খরচের খাতা এবং পণ্যের স্টক নতুন পরিমাণের সাথে মিলিয়ে (Delta Sync) সাথে সাথে আপডেট করে দেয়!</p>
          `, true)}
        `,
        contentEnglish: `
          <p style="margin-bottom:14px;">The <strong>Unified Challan & Voucher Hub</strong> consolidates all 17 transaction types across the entire ERP into a single searchable, printable register.</p>
          ${buildAcc("1. 17 Voucher Types & Live-Sync Editing", `
            <p>Filter by voucher type, date range, payment method, or party name. Clicking <strong>✏️ Edit</strong> on any voucher opens a dedicated edit modal that automatically recalculates and syncs the delta difference across customer dues, supplier payables, bank/MFS balances, expenses, and product stock.</p>
          `, true)}
        `
      },

      // CHAPTER 11
      {
        id: "hr_payroll_commission",
        category: "hr",
        icon: "👨‍💼",
        titleBangla: "১১. স্টাফ হাজিরা, বেতন, লোন ও POS কমিশন/বোনাস",
        titleEnglish: "11. HR, Payroll, Loans, POS Commission & Bonus",
        quickActions: [
          { labelBn: "👨‍💼 স্টাফ হাজিরা ও বেতন শিটে যান", labelEn: "👨‍💼 Open Staff & Payroll", onclick: "App.navigate('staff_payroll')" }
        ],
        contentBangla: `
          <p style="margin-bottom:14px;">কর্মচারীদের দৈনিক হাজিরা, শিফট, ওভারটাইম, ছুটি, লোন কিস্তি এবং <strong>POS বিক্রয়ের ওপর স্বয়ংক্রিয় কমিশন ও টার্গেট বোনাস</strong> হিসাব করার পূর্ণাঙ্গ গাইড:</p>
          ${buildAcc("১. স্টাফ প্রোফাইল, ডিউটি শিফট, কমিশন (%) ও মাসিক টার্গেট বোনাস সেটআপ", `
            <ol style="padding-left:20px; line-height:1.8;">
              <li><strong>স্টাফ ও পে-রোল</strong> মডিউলে গিয়ে স্টাফের নামের পাশে <strong>⚙️ সেটআপ / প্রোফাইল</strong> বাটনে ক্লিক করুন।</li>
              <li><strong>মূল বেতন ও হাজিরা নিয়ম:</strong> মাসিক মূল বেতন (Base Salary), ডিউটি শুরু ও শেষ সময়, ওভারটাইম হার (৳/ঘণ্টা), মাসিক সবেতন ছুটি কোটা এবং কত দিন লেট হলে ১ দিনের বেতন কাটা যাবে তা নির্ধারণ করুন।</li>
              <li><strong>POS বিক্রয় কমিশন (%) ও টার্গেট বোনাস:</strong>
                <ul>
                  <li><code>POS বিক্রয় কমিশন (%)</code> ঘরে শতাংশ (যেমন: <code>1.5%</code>) দিলে ওই স্টাফ লগইন থাকা অবস্থায় যত টাকার POS বিক্রি করবেন (বিক্রয় ফেরত বাদে নিট বিক্রি), তার ওপর ১.৫% হারে কমিশন স্বয়ংক্রিয়ভাবে তার মাসিক বেতন শিটে যোগ হবে।</li>
                  <li><code>মাসিক সেলস টার্গেট (৳)</code> (যেমন: ২,০০,০০০ টাকা) এবং <code>টার্গেট পূরণ বোনাস (৳)</code> (যেমন: ৩,০০০ টাকা) নির্ধারণ করে দিলে, ওই মাসে স্টাফের নিট বিক্রি ২,০০,০০০ টাকা বা তার বেশি হলেই স্বয়ংক্রিয়ভাবে ৩,০০০ টাকা টার্গেট বোনাস তার বেতনের সাথে যুক্ত হয়ে যাবে!</li>
                </ul>
              </li>
            </ol>
            ${buildExampleBox("বাস্তব উদাহরণ — মাসিক চূড়ান্ত বেতন (Net Payable Salary) হিসাবের সূত্র:", "ধরুন একজন সেলসম্যানের মূল বেতন ১২,০০০৳, ওভারটাইম ভাতা ৫০০৳, তার মাসিক নিট বিক্রি ২,৫০,০০০৳ (টার্গেট ২,০০,০০০৳ পূর্ণ হওয়ায় ১% কমিশন ২,৫০০৳ + টার্গেট বোনাস ২,০০০৳ = ৪,৫০০৳)। তিনি অগ্রিম নিয়েছেন ১,০০০৳ এবং লোন কিস্তি ১,০০০৳।<br><strong>প্রদেয় নিট বেতন = (১২,০০০ + ৫০০ + ২,৫০০ + ২,০০০) − (১,০০০ + ১,০০০) = ১৫,০০০ টাকা।</strong>")}
          `, true)}
          ${buildAcc("২. দৈনিক হাজিরা, ছুটি মঞ্জুর ও স্টাফ লোন কিস্তি (EMI)", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>হাজিরা শিট:</strong> প্রতিদিন স্টাফদের ইন-টাইম, আউট-টাইম ও স্ট্যাটাস (Present, Late, Half-Day, Leave, Absent) এন্ট্রি করুন।</li>
              <li><strong>ছুটি অনুমোদন:</strong> ছুটি মঞ্জুর করলে শুরুর তারিখ থেকে শেষ তারিখ পর্যন্ত হাজিরা শিটে স্বয়ংক্রিয়ভাবে <code>Leave</code> মার্ক হয়ে যায়।</li>
              <li><strong>স্টাফ লোন ও EMI কর্তন:</strong> স্টাফকে ঋণ দিলে মাসিক কিস্তি (EMI) নির্ধারণ করে দিন। প্রতি মাসে বেতন সেটেল করার সময় কিস্তির টাকা স্বয়ংক্রিয়ভাবে বেতন থেকে কেটে লোন ব্যালেন্স কমিয়ে দেবে।</li>
            </ul>
          `, true)}
        `,
        contentEnglish: `
          <p style="margin-bottom:14px;">Complete HR & Payroll management with shift attendance, overtime, leave sync, staff loans (EMI), and automated POS Salesman Commission & Target Achievement Bonus.</p>
          ${buildAcc("1. POS Sales Commission (%) & Monthly Target Bonus in Payroll", `
            <p>Configure each staff member's <strong>POS Sales Commission (%)</strong>, <strong>Monthly Sales Target (৳)</strong>, and <strong>Target Bonus (৳)</strong> in their HR profile. Whenever that user is logged in and completes POS sales, their net sales (invoices minus returns) automatically feed into their monthly payroll sheet, calculating exact commission and unlocking the target bonus once 100% of the target is reached.</p>
          `, true)}
          ${buildAcc("2. Attendance, Leave Auto-Sync & Loan EMI Deductions", `
            <p>Log daily attendance and overtime hours, approve multi-day leaves (which auto-populate attendance records), and disburse staff loans with automatic monthly EMI deductions during salary settlement.</p>
          `, true)}
        `
      },

      // CHAPTER 12
      {
        id: "rbac_security_locks",
        category: "security",
        icon: "🔐",
        titleBangla: "১২. স্টাফ পারমিশন ম্যাট্রিক্স (RBAC) ও লক ডেট সুরক্ষা",
        titleEnglish: "12. Staff Permission Matrix (RBAC) & Security",
        quickActions: [
          { labelBn: "🔐 স্টাফ ও রোল পারমিশন ম্যাট্রিক্স", labelEn: "🔐 Staff & Permission Matrix", onclick: "App.navigate('staff')" },
          { labelBn: "🛡️ সিকিউরিটি ও লক ডেট সেটিংস", labelEn: "🛡️ Security & Lock Date", onclick: "App.navigate('security')" }
        ],
        contentBangla: `
          <p style="margin-bottom:14px;">দোকানের ক্যাশিয়ার, ম্যানেজার ও সেলসম্যানরা কে কোন মেনু দেখতে পারবে এবং কোন বাটনে ক্লিক করতে পারবে তা সূক্ষ্মভাবে নিয়ন্ত্রণ করার নিয়ম:</p>
          ${buildAcc("১. ১২টি গ্রুপ ও ১৪৩টি পারমিশন কি সম্বলিত Staff Permission Matrix", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>স্টাফ ও অ্যাক্সেস কন্ট্রোল</strong> মডিউলে গিয়ে যেকোনো রোল (Manager, Cashier, Salesman) বা নির্দিষ্ট ইউজারের জন্য আলাদা পারমিশন টিক/আনটিক করতে পারবেন।</li>
              <li>এখানে ১২টি মডিউল গ্রুপে মোট <strong>১৪৩টি গ্র্যানুলার পারমিশন</strong> রয়েছে—যেমন: বিক্রয় মূল্যের নিচে পণ্য বিক্রি ব্লক করা, ক্রয়মূল্য লুকানো, ইনভয়েস ডিলিট বন্ধ করা, ব্যাংক ট্রান্সফার নিয়ন্ত্রণ, স্টাফ কমিশন/বোনাস পরিবর্তন লক করা ইত্যাদি।</li>
              <li>কোনো আনঅথরাইজড স্টাফ নিষিদ্ধ বাটনে ক্লিক করলে সিস্টেম সাথে সাথে অ্যাকশনটি ব্লক করবে এবং <strong>অ্যাডমিন ওভাররাইড পিন (Admin Override PIN)</strong> দিয়ে তাৎক্ষণিক অনুমোদনের সুযোগ দেবে।</li>
            </ul>
          `, true)}
          ${buildAcc("২. লক ডেট সুরক্ষা (Back-Date Lock Protection) ও মাস্টার পাসওয়ার্ড", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>লক ডেট (Lock Date):</strong> সিকিউরিটি মডিউল থেকে একটি নির্দিষ্ট তারিখ লক করে দিলে সেই তারিখের আগের কোনো চালান, খরচ বা লেনদেন সাধারণ স্টাফরা কখনোই এডিট বা ডিলিট করতে পারবে না।</li>
              <li><strong>স্পর্শকাতর অ্যাকশন পিন:</strong> ডিলিট, স্টক সমন্বয় বা ব্যাকআপ রিস্টোরের মতো গুরুত্বপূর্ণ কাজে মাস্টার পাসওয়ার্ড সুরক্ষা সক্রিয় রাখা যায়।</li>
            </ul>
          `, true)}
        `,
        contentEnglish: `
          <p style="margin-bottom:14px;">Enforce enterprise Role-Based Access Control (RBAC) across 12 module groups and 143 granular permission keys, plus Back-Date Lock and Master Password protection.</p>
          ${buildAcc("1. 143-Key Staff Permission Matrix & Admin Override", `
            <p>Customize permissions per role (Admin, Manager, Cashier, Staff) or per individual user. Unauthorized actions are intercepted by RBAC guards with an instant Admin Override PIN/Password prompt.</p>
          `, true)}
          ${buildAcc("2. Back-Date Lock Protection", `
            <p>Set a Lock Date in Security Settings to prevent staff from modifying or deleting historical invoices and accounting entries prior to that date.</p>
          `, true)}
        `
      },

      // CHAPTER 13
      {
        id: "reports_vat_assets",
        category: "finance",
        icon: "📊",
        titleBangla: "১৩. ১২-ট্যাব বিজনেস রিপোর্টস, ভ্যাট, কুরিয়ার ও স্থায়ী সম্পদ",
        titleEnglish: "13. 12-Tab Reports, VAT, Courier & Fixed Assets",
        quickActions: [
          { labelBn: "📊 বিজনেস রিপোর্টস হাব", labelEn: "📊 Business Reports", onclick: "App.navigate('reports')" },
          { labelBn: "🚚 কুরিয়ার ও COD খাতা", labelEn: "🚚 Courier & COD", onclick: "App.navigate('deliveries')" },
          { labelBn: "🏢 স্থায়ী সম্পদ খাতা", labelEn: "🏢 Fixed Assets", onclick: "App.navigate('fixed_assets')" },
          { labelBn: "🏛️ সরকারি ভ্যাট খতিয়ান", labelEn: "🏛️ VAT & Tax Ledger", onclick: "App.navigate('vat_ledger')" }
        ],
        contentBangla: `
          <p style="margin-bottom:14px;">ব্যবসার প্রতিটি খাতের লাভ-ক্ষতি বিশ্লেষণ এবং এন্টারপ্রাইজ মডিউলসমূহ ব্যবহারের নিয়ম:</p>
          ${buildAcc("১. ১২-ট্যাব বিজনেস রিপোর্টস ও অ্যানালিটিক্স হাব", `
            <p><strong>রিপোর্টস (Reports)</strong> মডিউলে তারিখ ফিল্টার (আজ, এই মাস, গত মাস বা কাস্টম তারিখ) দিয়ে নিচের ১২টি রিপোর্ট দেখা ও এক্সপোর্ট করা যায়:</p>
            <ol style="padding-left:20px; line-height:1.8;">
              <li><strong>Overview & P&L:</strong> মোট বিক্রয়, পণ্যের ক্রয়মূল্য (COGS), মোট লাভ, খরচ এবং নিট লাভ।</li>
              <li><strong>Sales Report:</strong> সকল বিক্রয় মেমো ও পেমেন্ট মাধ্যমভিত্তিক বিশ্লেষণ।</li>
              <li><strong>Purchases Report:</strong> মহাজন ক্রয় ও বকেয়া দেনার রিপোর্ট।</li>
              <li><strong>Expenses & Income:</strong> খাতওয়ারি খরচ ও অন্যান্য আয়ের বিবরণী।</li>
              <li><strong>Customer Due:</strong> বকেয়া কাস্টমার তালিকা ও তাগাদা রিপোর্ট।</li>
              <li><strong>Product Analysis:</strong> কোন পণ্যে কত লাভ এবং কোন পণ্য সবচেয়ে বেশি বিক্রি হচ্ছে।</li>
              <li><strong>Categories & Brands:</strong> ক্যাটাগরি ও ব্র্যান্ডভিত্তিক বিক্রয় ও মুনাফা।</li>
              <li><strong>Courier & COD:</strong> কুরিয়ার পার্সেল ও ক্যাশ-অন-ডেলিভারি হিসাব।</li>
              <li><strong>Fixed Assets:</strong> দোকানের স্থায়ী সম্পদের বর্তমান মূল্যায়ন।</li>
              <li><strong>Damage Write-offs:</strong> নষ্ট পণ্যের মোট ক্ষতির বিবরণী।</li>
              <li><strong>HR & Payroll:</strong> স্টাফদের বেতন, কমিশন ও ছুটির রিপোর্ট।</li>
              <li><strong>VAT & Tax Ledger:</strong> সংগৃহীত ভ্যাট ও সরকারি ট্রেজারি চালান জমার হিসাব।</li>
            </ol>
          `, true)}
          ${buildAcc("২. কুরিয়ার ও COD, স্থায়ী সম্পদ এবং সরকারি ভ্যাট লেজার", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>কুরিয়ার ও COD:</strong> কুরিয়ারে পাঠানো পার্সেল, ট্র্যাকিং নম্বর এবং কুরিয়ার কোম্পানি থেকে COD টাকা সেটেলমেন্টের হিসাব রাখুন।</li>
              <li><strong>স্থায়ী সম্পদ (Fixed Assets):</strong> দোকানের এসি, কম্পিউটার, ফ্রিজ ও আসবাবপত্রের ক্রয়মূল্য ও অবচয় (Depreciation) বাদে বর্তমান মূল্য ট্র্যাক করুন।</li>
              <li><strong>ভ্যাট ও ট্যাক্স খতিয়ান:</strong> POS বিক্রয়ে আদায়কৃত ভ্যাট এবং সরকারি কোষাগারে ট্রেজারি চালানের মাধ্যমে জমাকৃত ভ্যাটের ব্যালেন্স সংরক্ষণ করুন।</li>
            </ul>
          `, true)}
        `,
        contentEnglish: `
          <p style="margin-bottom:14px;">Analyze business performance across 12 specialized report sub-tabs and manage Courier COD, Fixed Assets, and Government VAT ledgers.</p>
          ${buildAcc("1. 12-Subtab Business Reports & P&L Engine", `
            <p>Filter any report by custom date ranges and export to CSV or print clean A4 statements covering P&L, Sales, Purchases, Expenses, Customer Dues, Product Margins, Categories, Couriers, Fixed Assets, Damage Losses, Payroll, and VAT.</p>
          `, true)}
        `
      },

      // CHAPTER 14
      {
        id: "backup_vault_recycle",
        category: "security",
        icon: "💾",
        titleBangla: "১৪. ৪৯-টেবিল ব্যাকআপ, রিস্টোর, অটো-ভল্ট ও রিসাইকেল বিন",
        titleEnglish: "14. 49-Store Backup, Restore, Vault & Recycle Bin",
        quickActions: [
          { labelBn: "💾 ব্যাকআপ ও রিস্টোর সেন্টার", labelEn: "💾 Backup & Restore", onclick: "App.navigate('backup')" },
          { labelBn: "🗑️ স্মার্ট রিসাইকেল বিন", labelEn: "🗑️ Smart Recycle Bin", onclick: "App.navigate('recycle_bin')" },
          { labelBn: "🏛️ বার্ষিক হিসাব ক্লোজিং", labelEn: "🏛️ Fiscal Year Closing", onclick: "if(typeof App.openFiscalYearClosingModal==='function') App.openFiscalYearClosingModal(); else App.navigate('settings');" }
        ],
        contentBangla: `
          <p style="margin-bottom:14px;">আপনার ব্যবসার শতভাগ ডাটা সুরক্ষিত রাখতে সিস্টেমে রয়েছে <strong>৪৯টি ডাটাবেজ স্টোর ও সিস্টেম কনফিগারেশন</strong> কভার করা মাল্টি-লেয়ার ব্যাকআপ ও রিকভারি ইঞ্জিন:</p>
          ${buildAcc("১. সাধারণ (.JSON) ও পাসওয়ার্ড-সুরক্ষিত এনক্রিপ্টেড (.ENC) ব্যাকআপ", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>পূর্ণাঙ্গ ডাটা কভারেজ:</strong> একটি ব্যাকআপ ফাইলের ভেতর আপনার পণ্য, স্টক, কাস্টমার, সাপ্লায়ার, ইনভয়েস, ব্যাংক ট্রান্সফার, চেক, স্টাফ হাজিরা/বেতন/লোন, ওয়ারেন্টি ক্লেইম, ড্যামেজ ভাউচার, রিসাইকেল বিন এবং রোল পারমিশনসহ <strong>সকল ৪৯টি টেবিলের ডাটা</strong> সংরক্ষিত থাকে।</li>
              <li><strong>এনক্রিপ্টেড ব্যাকআপ (.ENC):</strong> পাসওয়ার্ড দিয়ে ব্যাকআপ ডাউনলোড করলে ফাইলটি AES এনক্রিপ্টেড থাকে, যা আপনার পাসওয়ার্ড ছাড়া কেউ ওপেন করতে পারবে না।</li>
            </ul>
          `, true)}
          ${buildAcc("২. নিরাপদ রিস্টোর ও অটোমেটিক প্রি-রিস্টোর স্ন্যাপশট (Auto-Vault Safety)", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li>যেকোনো ব্যাকআপ ফাইল রিস্টোর করার ঠিক আগ মুহূর্তে সিস্টেম স্বয়ংক্রিয়ভাবে আপনার বর্তমান ডাটার একটি <strong>Pre-Restore Safety Snapshot</strong> লোকাল ভল্টে সংরক্ষণ করে রাখে।</li>
              <li>ফলে ভুল কোনো পুরাতন ফাইল রিস্টোর হয়ে গেলেও ১ ক্লিকেই আবার আগের অবস্থায় ফিরে আসা যায়!</li>
            </ul>
          `, true)}
          ${buildAcc("৩. ৩০-দিনের স্মার্ট রিসাইকেল বিন ও বার্ষিক ক্লোজিং", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>রিসাইকেল বিন (Recycle Bin):</strong> সফটওয়্যার থেকে কোনো মেমো, কাস্টমার, পণ্য বা ভাউচার ডিলিট করলে তা সরাসরি মুছে না গিয়ে ৩০ দিনের জন্য রিসাইকেল বিনে জমা থাকে। রিসাইকেল বিন থেকে <strong>↩️ Restore</strong> করলে সংশ্লিষ্ট স্টক, বকেয়া ও ব্যাংক ব্যালেন্স পুনরায় পূর্বের অবস্থায় ফিরে আসে।</li>
              <li><strong>বার্ষিক হিসাব ক্লোজিং (Fiscal Year Closing):</strong> অর্থবছর শেষে পুরাতন ট্রানজেকশন আর্কাইভ করে স্টক ও বকেয়া ব্যালেন্স নতুন বছরে স্থানান্তর করার সুবিধা।</li>
            </ul>
            ${buildWarnBox("জরুরি পরামর্শ:", "প্রতিদিন দোকান বন্ধ করার সময় অথবা সপ্তাহে অন্তত ২ দিন ব্যাকআপ ফাইল ডাউনলোড করে আপনার গুগল ড্রাইভ, পেনড্রাইভ বা ইমেইলে সংরক্ষণ করে রাখুন।")}
          `, true)}
        `,
        contentEnglish: `
          <p style="margin-bottom:14px;">Protect 100% of your business data across all 49 IndexedDB stores and system settings with JSON/Encrypted backups, Pre-Restore Auto-Vault snapshots, and a 30-day Smart Recycle Bin.</p>
          ${buildAcc("1. Full 49-Store Backup (.JSON & Encrypted .ENC) & Auto-Vault Restore", `
            <p>Every backup captures all 49 database tables plus UI/RBAC configurations. Before restoring any file or resetting data, the system automatically creates a Pre-Restore Safety Snapshot in the Local Recovery Vault.</p>
          `, true)}
          ${buildAcc("2. 30-Day Smart Recycle Bin with Full Balance Reversal", `
            <p>Deleted invoices, vouchers, customers, and products are held in the Recycle Bin for 30 days. Restoring any item automatically reverses its stock, customer/supplier due, expense, and bank balance impacts.</p>
          `, true)}
        `
      },

      // CHAPTER 15
      {
        id: "shortcuts_tips",
        category: "faq",
        icon: "⌨️",
        titleBangla: "১৫. কীবোর্ড শর্টকাট ও দ্রুত কাজের প্রো-টিপস",
        titleEnglish: "15. Keyboard Shortcuts & Productivity Tips",
        quickActions: [
          { labelBn: "🛒 POS স্ক্রিনে প্র্যাকটিস করুন", labelEn: "🛒 Try in POS", onclick: "App.navigate('sales')" }
        ],
        contentBangla: `
          <p style="margin-bottom:14px;">মাউস ছাড়াই দ্রুতগতিতে বিলিং ও নেভিগেশন করার জন্য নিচের কীবোর্ড শর্টকাট ও প্রো-টিপসগুলো ব্যবহার করুন:</p>
          ${buildAcc("১. গুরুত্বপূর্ণ কীবোর্ড শর্টকাট তালিকা (Keyboard Shortcuts)", `
            <div class="table-container">
              <table style="width:100%; font-size:12.5px;">
                <thead>
                  <tr>
                    <th>কীবোর্ড কি (Shortcut)</th>
                    <th>কাজ / ফাংশন (Action)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td><kbd style="background:var(--bg-surface-alt); padding:2px 8px; border-radius:4px; border:1px solid var(--border-color); font-family:monospace; font-weight:700;">Barcode Scanner / Enter</kbd></td><td>POS সার্চ বক্সে বারকোড স্ক্যান করে বা লিখে Enter চাপলে সরাসরি কার্টে পণ্য যোগ হবে</td></tr>
                  <tr><td><kbd style="background:var(--bg-surface-alt); padding:2px 8px; border-radius:4px; border:1px solid var(--border-color); font-family:monospace; font-weight:700;">Esc</kbd></td><td>যেকোনো ওপেন থাকা পপআপ মডাল বা ডায়ালগ বক্স দ্রুত বন্ধ করা</td></tr>
                  <tr><td><kbd style="background:var(--bg-surface-alt); padding:2px 8px; border-radius:4px; border:1px solid var(--border-color); font-family:monospace; font-weight:700;">Tab / Shift + Tab</kbd></td><td>ফর্মের এক ঘর থেকে পরের ঘরে দ্রুত যাওয়া (যেমন: পরিমাণ → দাম → ডিসকাউন্ট → নগদ প্রাপ্তি)</td></tr>
                  <tr><td><kbd style="background:var(--bg-surface-alt); padding:2px 8px; border-radius:4px; border:1px solid var(--border-color); font-family:monospace; font-weight:700;">Ctrl + P</kbd></td><td>প্রিন্ট প্রিভিউ ওপেন থাকা অবস্থায় সরাসরি প্রিন্টার কমান্ড দেওয়া</td></tr>
                </tbody>
              </table>
            </div>
          `, true)}
          ${buildAcc("২. ক্যাশিয়ার ও ম্যানেজারদের জন্য ৫টি গোল্ডেন প্রো-টিপস", `
            <ol style="padding-left:20px; line-height:1.8;">
              <li><strong>কাস্টমার কার্ডে ১-ক্লিক অ্যাকশন:</strong> কাস্টমার বা সাপ্লায়ার তালিকায় নামের ওপর ক্লিক করলেই কুইক অ্যাকশন মভালে তার ক্রেডিট লিমিট, লয়্যালটি পয়েন্ট, ওয়াদা তারিখ এবং বাকি আদায়/লেজার বাটন এক নজরে পেয়ে যাবেন।</li>
              <li><strong>চালান হাব থেকে দ্রুত সংশোধন:</strong> কোনো ভাউচার ডিলিট করে নতুন করে এন্ট্রি করার চেয়ে <strong>চালান ও ভাউচার হাব</strong> থেকে <code>✏️ সংশোধন</code> বাটনে ক্লিক করে টাকার পরিমাণ ঠিক করা অনেক দ্রুত ও নিরাপদ।</li>
              <li><strong>ব্যাংক-টু-বিকাশ ট্রান্সফার:</strong> বিকাশ থেকে ব্যাংকে বা ব্যাংক থেকে নগদে টাকা পাঠালে কখনোই আলাদাভাবে ডিপোজিট ও উইথড্র না করে <code>🔄 ব্যাংক ↔ MFS ট্রান্সফার</code> ব্যবহার করুন—এতে ক্যাশ ড্রয়ারের হিসাব ১০০% নিখুঁত থাকবে।</li>
              <li><strong>প্রতিদিন ক্যাশ ক্লোজিং:</strong> রাতে দোকান বন্ধের সময় মাত্র ২ মিনিট ব্যয় করে <strong>দৈনিক ক্যাশ ক্লোজিং</strong> সম্পন্ন করুন, তাহলে ক্যাশ শর্ট হওয়ার কোনো সুযোগ থাকবে না।</li>
              <li><strong>অ্যাডমিন ওভাররাইড পিন:</strong> ক্যাশিয়ারের কোনো বিশেষ ছাড় বা ডিলিট করার প্রয়োজন হলে আপনার একাউন্টে লগইন না করেই তার স্ক্রিনে আসা <em>Admin Override PIN</em> বক্সে পিন দিয়ে শুধু ওই কাজটির অনুমোদন দিতে পারেন।</li>
            </ol>
          `, true)}
        `,
        contentEnglish: `
          <p style="margin-bottom:14px;">Speed up daily checkout and administration using keyboard shortcuts and operational best practices.</p>
          ${buildAcc("1. Keyboard Shortcuts & Fast Checkout Tips", `
            <ul style="padding-left:20px; line-height:1.8;">
              <li><strong>Barcode + Enter:</strong> Instantly adds or increments scanned items in the POS cart.</li>
              <li><strong>Esc:</strong> Closes the active modal window immediately.</li>
              <li><strong>Tab Navigation:</strong> Jump smoothly across quantity, price, discount, and paid amount fields.</li>
              <li><strong>Admin Override PIN:</strong> Approve restricted staff actions on the spot without logging out of the cashier's session.</li>
            </ul>
          `, true)}
        `
      },

      // CHAPTER 16
      {
        id: "faq_troubleshooting",
        category: "faq",
        icon: "❓",
        titleBangla: "১৬. সাধারণ জিজ্ঞাসা (FAQ), সমস্যার সমাধান ও আপডেট লগ",
        titleEnglish: "16. FAQ, Troubleshooting & Release Notes",
        quickActions: [
          { labelBn: "🧾 চালান হাবে যান", labelEn: "🧾 Challan Hub", onclick: "App.navigate('invoices')" },
          { labelBn: "💾 ব্যাকআপ নিন", labelEn: "💾 Backup Now", onclick: "App.navigate('backup')" }
        ],
        contentBangla: `
          <p style="margin-bottom:14px;">দৈনন্দিন ব্যবহারে সচরাচর যে প্রশ্নগুলো আসে তার উত্তর এবং সর্বশেষ সিস্টেম আপডেটের বিবরণ:</p>
          ${buildAcc("প্রশ্ন ১: ড্যাশবোর্ডের 'হাতে নগদ ক্যাশ' (Cash in Hand) এর সাথে ড্রয়ারের টাকা না মিললে কী করব?", `
            <p><strong>সমাধান:</strong> প্রথমে <strong>ক্যাশবুক (Cashbook)</strong> বা <strong>দৈনিক ক্যাশ ক্লোজিং</strong> মডিউলে যান। চেক করুন কোনো বিক্রি বা বকেয়া আদায় বিকাশ/ব্যাংকে হওয়া সত্ত্বেও ভুলবশত <code>Cash</code> সিলেক্ট করা হয়েছে কিনা, অথবা মালিকের ব্যক্তিগত উত্তোলন/খরচ এন্ট্রি করতে ভুলে গেছেন কিনা। চালান হাব থেকে সংশ্লিষ্ট ভাউচারটি <code>✏️ সংশোধন</code> করলেই ক্যাশ ব্যালেন্স সাথে সাথে মিলে যাবে।</p>
          `, true)}
          ${buildAcc("প্রশ্ন ২: ভুলবশত কোনো মেমো বা কাস্টমার ডিলিট হয়ে গেলে কীভাবে ফিরিয়ে আনব?", `
            <p><strong>সমাধান:</strong> দুশ্চিন্তার কিছু নেই! সাইডবার থেকে <strong>স্মার্ট রিসাইকেল বিন (Recycle Bin)</strong>-এ যান। সেখানে ডিলিট হওয়া আইটেমটি ৩০ দিন সংরক্ষিত থাকে। পাশের <strong>↩️ Restore</strong> বাটনে ক্লিক করলেই মেমো, স্টক ও বকেয়া হিসাব হুবহু আগের অবস্থায় ফিরে আসবে।</p>
          `, true)}
          ${buildAcc("প্রশ্ন ৩: স্টাফের বেতন শিটে POS বিক্রয় কমিশন ও টার্গেট বোনাস কীভাবে কাজ করে?", `
            <p><strong>সমাধান:</strong> স্টাফ প্রোফাইলে কমিশন (%) এবং মাসিক সেলস টার্গেট ও বোনাস সেট করা থাকলে, ওই স্টাফ তার ইউজার আইডি দিয়ে লগইন করে যতগুলো POS মেমো তৈরি করবেন, মাসিক বেতন সমন্বয় (Settle Salary) মভালে স্বয়ংক্রিয়ভাবে তার নিট বিক্রি ও কমিশন হিসাব হয়ে যোগ হবে।</p>
          `, true)}
          ${buildAcc("প্রশ্ন ৪: ব্রাউজার ক্যাশ ক্লিয়ার বা কম্পিউটার পরিবর্তন করলে ডাটা কীভাবে স্থানান্তর করব?", `
            <p><strong>সমাধান:</strong> পুরাতন ডিভাইস থেকে <strong>ব্যাকআপ ও রিস্টোর</strong> মডিউলে গিয়ে <code>.JSON</code> বা <code>.ENC</code> ব্যাকআপ ফাইল ডাউনলোড করুন। এরপর নতুন কম্পিউটার বা মোবাইলে সফটওয়্যার ওপেন করে ওই ফাইলটি <strong>রিস্টোর (Restore)</strong> করলেই ৪৯টি টেবিলের সকল ডাটা ও সেটিংস হুবহু চলে আসবে।</p>
          `, true)}
          ${buildAcc("🆕 সর্বশেষ সিস্টেম আপডেট লগ (What's New in v2.8.0 Enterprise)", `
            <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); padding:12px 14px; border-radius:8px; margin-bottom:10px;">
              <div style="font-size:11px; font-weight:700; color:var(--primary);">ডিসেম্বর ২০২৬ • ভার্সন ২.৮.০ প্রো (Enterprise Edition)</div>
              <ul style="padding-left:18px; margin-top:6px; line-height:1.7; font-size:12.5px;">
                <li><strong>ইউনিফাইড আনুভূমিক ট্যাব সিস্টেম (Horizontal Tabs):</strong> সেটিংস, বাকি খাতা, রিপোর্টস হাব, ক্যাটাগরি ও ইউনিট, স্টাফ ও পে-রোল, সিস্টেম অডিট সেন্টার এবং একাউন্টিং সেন্টারের বিভাগ পরিবর্তন এখন মসৃণ আনুভূমিক ট্যাবের মাধ্যমে এক ক্লিকে পরিচালিত হয়।</li>
                <li><strong>সেটআপে ১-ক্লিক বিজনেস মোড প্রিসেট:</strong> প্রথম-রান সেটআপের ৪র্থ ধাপে ব্যবসার ধরন অনুযায়ী স্বয়ংক্রিয় প্রস্তাবনা (মুদি, মোবাইল/ইলেকট্রনিক্স, পাইকারি বা ফুল ইআরপি) এবং ১-ক্লিকেই প্রয়োজনীয় মেনু ও মডিউল স্বয়ংক্রিয়ভাবে প্রস্তুত হওয়া।</li>
                <li><strong>গ্র্যানুলার সিকিউরিটি স্কোপ লকিং:</strong> সেটিংস প্রবেশ, রিপোর্টস/ভ্যালুয়েশন, ক্যাশ ক্লোজিং, এডিট/সমন্বয়, ডিলিট/রিসাইকেল বিন, ডাটা এক্সপোর্ট এবং ব্যাকআপ রিস্টোরে পিন/পাসওয়ার্ড প্রম্পট চালু/বন্ধ করার ৭টি স্বতন্ত্র নিয়ন্ত্রণ।</li>
                <li><strong>হাই-পারফরম্যান্স মডিউলার আর্কিটেকচার:</strong> পুরো অ্যাপ্লিকেশন এখন ৪টি হালকা সিএসএস মডিউল এবং ১২টি স্বতন্ত্র জাভাস্ক্রিপ্ট মডিউলে বিভক্ত, যা তাৎক্ষণিক পেইজ লোড ও নির্বিঘ্ন অফলাইন পারফরম্যান্স নিশ্চিত করে।</li>
              </ul>
            </div>
            <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); padding:12px 14px; border-radius:8px; margin-bottom:10px; opacity:0.85;">
              <div style="font-size:11px; font-weight:700; color:var(--text-muted);">ভার্সন ২.৭.০ প্রো</div>
              <ul style="padding-left:18px; margin-top:6px; line-height:1.7; font-size:12.5px;">
                <li><strong>ব্যাংক ↔ মোবাইল ব্যাংকিং আন্তঃট্রান্সফার:</strong> ক্যাশ ড্রয়ার ছাড়া সরাসরি এক ব্যাংক/ওয়ালেট থেকে অন্য ব্যাংক/ওয়ালেটে চার্জসহ ফান্ড ট্রান্সফার।</li>
                <li><strong>POS সেলসম্যান অটো-অ্যাট্রিবিউশন ও কমিশন:</strong> লগইনকৃত ইউজারের নামে স্বয়ংক্রিয় সেলস রেকর্ড এবং পে-রোলে অটো কমিশন যুক্ত হওয়া।</li>
                <li><strong>কাস্টমার ওয়াদা ট্র্যাকার:</strong> বকেয়া আদায়ের ওয়াদা তারিখ ট্র্যাকিং, উত্তীর্ণ ওয়াদা অ্যালার্ট ও WhatsApp রিমাইন্ডার।</li>
                <li><strong>১৪৩-কি স্টাফ পারমিশন ম্যাট্রিক্স (RBAC)</strong> ও ৪৯-স্টোর ইউনিফাইড ব্যাকআপ ইঞ্জিন।</li>
              </ul>
            </div>
          `, true)}
        `,
        contentEnglish: `
          <p style="margin-bottom:14px;">Frequently Asked Questions, troubleshooting steps, and the latest release changelog.</p>
          ${buildAcc("Q1: What should I do if physical drawer cash doesn't match 'Cash in Hand'?", `
            <p><strong>Solution:</strong> Open the <strong>Cashbook</strong> or <strong>Daily Cash Closing</strong> module. Check if a Bank/MFS sale or collection was mistakenly logged as Cash, or if an expense/owner drawing was omitted. Edit the voucher in the Challan Hub to sync the balance immediately.</p>
          `, true)}
          ${buildAcc("Q2: How do I recover an accidentally deleted invoice, customer, or product?", `
            <p><strong>Solution:</strong> Open the <strong>Smart Recycle Bin</strong>. Every deleted record is preserved for 30 days and can be restored with 1 click, automatically reversing all stock and ledger impacts.</p>
          `, true)}
          ${buildAcc("🆕 What's New in v2.8.0 Enterprise", `
            <ul style="padding-left:18px; line-height:1.7; font-size:12.5px;">
              <li><strong>Unified Horizontal Tab Navigation:</strong> Smooth horizontal tab bars across Settings, Due Ledger, Reports Hub, Categories & Units, Staff Payroll, System Audit, and Accounting Center Modal.</li>
              <li><strong>1-Click Business Mode Presets in Setup:</strong> Automatic smart recommendations in First-Run Setup Step 4 to activate only the features your business needs from day one.</li>
              <li><strong>Granular Security Scope Locking:</strong> Independent toggles for Settings Access, Reports/Valuation, Cash Closing, Edits, Deletions, Data Export, and Backup Restore.</li>
              <li><strong>Modular High-Speed Architecture:</strong> 4 lightweight CSS modules and 12 dedicated JavaScript layers for ultra-fast offline and desktop/mobile responsiveness.</li>
            </ul>
          `, true)}
        `
      }
    ];

    if (!window.App.activeHelpTopicId) {
      window.App.activeHelpTopicId = window.App.HELP_TOPICS[0].id;
    }
    if (!window.App.helpSearchQuery) {
      window.App.helpSearchQuery = "";
    }
    if (!window.App.helpCategoryFilter) {
      window.App.helpCategoryFilter = "all";
    }

    const q = window.App.helpSearchQuery.toLowerCase().trim();
    const catFilter = window.App.helpCategoryFilter || "all";

    const filteredTopics = window.App.HELP_TOPICS.filter(t => {
      const matchesCat = catFilter === "all" || t.category === catFilter || t.id === "quick_start_dashboard";
      if (!matchesCat && !q) return false;
      if (!q) return true;
      const title = `${t.titleEnglish || ""} ${t.titleBangla || ""}`.toLowerCase();
      const content = `${t.contentEnglish || ""} ${t.contentBangla || ""}`.toLowerCase();
      return title.includes(q) || content.includes(q);
    });

    const activeTopic = filteredTopics.find(t => t.id === window.App.activeHelpTopicId) || filteredTopics[0] || window.App.HELP_TOPICS[0];
    const activeIndex = window.App.HELP_TOPICS.findIndex(t => t.id === activeTopic.id);
    const prevTopic = activeIndex > 0 ? window.App.HELP_TOPICS[activeIndex - 1] : null;
    const nextTopic = activeIndex >= 0 && activeIndex < window.App.HELP_TOPICS.length - 1 ? window.App.HELP_TOPICS[activeIndex + 1] : null;

    window.App.safeSetHtml(container, `
      <div class="card">
        <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; border-bottom:1px solid var(--border-color); padding-bottom:12px; margin-bottom:14px;">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.goBack('more')" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; height:36px; padding:0 12px; border-radius:8px;">
              <span>⬅️</span> <span>${_txt("Back", "পেছনে")}</span>
            </button>
            <div>
              <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px; font-size:17px;">
                <span>📖</span>
                <span>${_txt("Help Center & Complete A-to-Z User Manual", "সাহায্য কেন্দ্র ও পূর্ণাঙ্গ ইউজার ম্যানুয়াল (A to Z)")}</span>
              </h2>
              <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">
                ${isBn ? "১৬টি অধ্যায় • ধাপে ধাপে নির্দেশিকা • বাস্তব উদাহরণ ও সরাসরি মডিউল লিংক" : "16 Chapters • Step-by-Step Guides • Real Examples & Direct Module Links"}
              </div>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-xs btn-outline" onclick="App.toggleAllHelpAccordions(true)" title="${isBn ? 'সকল সেকশন খুলুন' : 'Expand All Sections'}">
              ➕ ${isBn ? "সব খুলুন" : "Expand All"}
            </button>
            <button type="button" class="btn btn-xs btn-outline" onclick="App.toggleAllHelpAccordions(false)" title="${isBn ? 'সকল সেকশন ভাঁজ করুন' : 'Collapse All Sections'}">
              ➖ ${isBn ? "সব ভাঁজ করুন" : "Collapse All"}
            </button>
            <span style="font-size:12px; color:var(--text-muted); font-weight:700; padding-left:4px;">
              ${_txt("v2.7.0 Pro", "ভার্সন ২.৭.০ প্রো")}
            </span>
          </div>
        </div>

        <!-- Search & Category Filter Bar -->
        <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:16px;">
          <div style="position:relative;">
            <input
              type="text"
              id="helpSearchInput"
              class="form-control"
              placeholder="${_txt("🔍 Search any feature, rule, formula, or FAQ (e.g. POS, Bank Transfer, Commission, Due, Backup)...", "🔍 যেকোনো ফিচার, হিসাবের নিয়ম বা সমস্যার সমাধান খুঁজুন (যেমন: POS, ব্যাংক ট্রান্সফার, কমিশন, তাগাদা, ব্যাকআপ)...")}"
              value="${escapeHtml(window.App.helpSearchQuery || '')}"
              oninput="App.handleHelpSearch(this.value)"
              style="width:100%; height:40px; font-weight:600; padding-right:80px;"
            />
            ${window.App.helpSearchQuery ? `
              <button type="button" class="btn btn-xs btn-outline" onclick="App.handleHelpSearch('')" style="position:absolute; right:8px; top:6px;">
                ✕ ${isBn ? "মুছুন" : "Clear"}
              </button>
            ` : ""}
          </div>

          <div style="display:flex; gap:6px; flex-wrap:wrap; padding:4px; background:var(--bg-surface-alt); border-radius:10px; border:1px solid var(--border-color);">
            ${window.App.HELP_CATEGORIES.map(cat => {
              const active = catFilter === cat.id;
              return `
                <button type="button"
                  onclick="App.selectHelpCategory('${cat.id}')"
                  style="border:none; padding:7px 12px; border-radius:7px; font-size:12px; font-weight:700; cursor:pointer; transition:all 0.15s; white-space:nowrap;
                  background:${active ? 'var(--primary)' : 'transparent'};
                  color:${active ? '#fff' : 'var(--text-main)'};">
                  ${isBn ? cat.labelBn : cat.labelEn}
                </button>
              `;
            }).join("")}
          </div>
        </div>

        <div class="help-layout" style="display:flex; flex-wrap:wrap; gap:18px; align-items:flex-start;">
          <!-- Left Chapter Sidebar -->
          <div class="help-sidebar" style="flex: 1 1 260px; max-width:100%; border:1px solid var(--border-color); border-radius:10px; background:var(--bg-surface-alt); padding:8px; display:flex; flex-direction:column; gap:4px; max-height:720px; overflow-y:auto;">
            ${filteredTopics.length === 0 ? `
              <div style="text-align:center; padding:24px 12px; color:var(--text-muted); font-size:12.5px;">
                ${_txt("No matching chapters found. Try clearing the search filter.", "কোনো অধ্যায় পাওয়া যায়নি। সার্চ ফিল্টার মুছে আবার চেষ্টা করুন।")}
              </div>
            ` : filteredTopics.map(t => {
              const isActive = t.id === activeTopic.id;
              const title = _txt(t.titleEnglish, t.titleBangla);
              return `
                <button type="button"
                  onclick="App.selectHelpTopic('${t.id}')"
                  style="display:flex; align-items:center; gap:10px; width:100%; text-align:left; border:none; padding:10px 12px; border-radius:8px; cursor:pointer; font-weight:${isActive ? '800' : '600'}; font-size:12.5px; transition:all 0.15s;
                  background:${isActive ? 'var(--primary)' : 'transparent'};
                  color:${isActive ? '#fff' : 'var(--text-main)'};"
                >
                  <span style="font-size:16px; flex-shrink:0;">${t.icon}</span>
                  <span style="flex:1; line-height:1.35;">${title}</span>
                  ${isActive ? '<span style="font-size:12px;">▶</span>' : ''}
                </button>
              `;
            }).join('')}
          </div>

          <!-- Right Reader Panel -->
          <div class="help-content" style="flex: 3 1 520px; min-width:0; border:1px solid var(--border-color); border-radius:10px; padding:20px; background:var(--bg-surface);">
            ${activeTopic ? `
              <div style="border-bottom:1px solid var(--border-color); padding-bottom:14px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
                <div>
                  <h3 style="font-size:18px; font-weight:700; color:var(--primary); margin:0; display:flex; align-items:center; gap:8px;">
                    <span>${activeTopic.icon}</span>
                    <span>${_txt(activeTopic.titleEnglish, activeTopic.titleBangla)}</span>
                  </h3>
                </div>
                ${(() => {
                  const visibleQa = (activeTopic.quickActions || []).filter(qa => {
                    const m = (qa.onclick || "").match(/navigate\(\s*['"]([^'"]+)['"]/);
                    return !m || typeof window.App?.isModuleEnabled !== "function" || window.App.isModuleEnabled(m[1]);
                  });
                  return visibleQa.length > 0 ? `
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    ${visibleQa.map(qa => `
                      <button type="button" class="btn btn-xs btn-outline" style="font-weight:700; border-color:var(--primary); color:var(--primary);" onclick="${qa.onclick}">
                        ${isBn ? qa.labelBn : qa.labelEn} ↗
                      </button>
                    `).join("")}
                  </div>
                ` : "";
                })()}
              </div>

              <div id="helpReaderBody" style="line-height:1.7; font-size:13.5px;">
                ${_txt(activeTopic.contentEnglish, activeTopic.contentBangla)}
              </div>

              <!-- Prev / Next Chapter Footer Navigation -->
              <div style="margin-top:20px; padding-top:14px; border-top:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                <div>
                  ${prevTopic ? `
                    <button type="button" class="btn btn-sm btn-outline" style="font-weight:700;" onclick="App.selectHelpTopic('${prevTopic.id}')">
                      ⬅️ ${_txt(prevTopic.titleEnglish, prevTopic.titleBangla)}
                    </button>
                  ` : `<span></span>`}
                </div>
                <div>
                  ${nextTopic ? `
                    <button type="button" class="btn btn-sm btn-primary" style="font-weight:700;" onclick="App.selectHelpTopic('${nextTopic.id}')">
                      ${_txt(nextTopic.titleEnglish, nextTopic.titleBangla)} ➡️
                    </button>
                  ` : `<span></span>`}
                </div>
              </div>
            ` : `
              <div style="text-align:center; padding:40px; color:var(--text-muted);">
                ${_txt("Select a chapter from the sidebar to read.", "বিস্তারিত পড়ার জন্য বামপাশ থেকে যেকোনো একটি অধ্যায় সিলেক্ট করুন।")}
              </div>
            `}
          </div>
        </div>
      </div>
    `);
  }
  window.App.renderHelpCenter = renderHelpCenter;

  window.App.handleHelpSearch = function(q) {
    window.App.helpSearchQuery = q;
    const container = document.getElementById("viewContainer");
    if (container && window.App.currentView === "help") {
      renderHelpCenter(container);
      const input = document.getElementById("helpSearchInput");
      if (input) {
        input.focus();
        try { input.setSelectionRange(q.length, q.length); } catch (_) {}
      }
    }
  };

  window.App.selectHelpCategory = function(catId) {
    window.App.helpCategoryFilter = catId || "all";
    const container = document.getElementById("viewContainer");
    if (container && window.App.currentView === "help") {
      renderHelpCenter(container);
    }
  };

  window.App.selectHelpTopic = function(id) {
    window.App.activeHelpTopicId = id;
    const container = document.getElementById("viewContainer");
    if (container && window.App.currentView === "help") {
      renderHelpCenter(container);
    }
  };

  window.App.toggleAllHelpAccordions = function(expand = true) {
    const items = document.querySelectorAll(".help-acc-item");
    items.forEach(el => {
      if (expand) el.setAttribute("open", "open");
      else el.removeAttribute("open");
    });
  };



  async function renderSalesReturns(container) {
    const returns = await dbGetAll("salesReturns");
    returns.sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));

    const totalReturnAmt = returns.reduce((sum, r) => sum + (parseFloat(r.totalReturnAmount) || 0), 0);
    const totalDueAdjusted = returns.filter(r => r.refundMethod === "due_deduction" || r.refundMethod === "Deduce Customer Due").reduce((sum, r) => sum + (parseFloat(r.totalReturnAmount) || 0), 0);
    const totalCashRefunded = returns.filter(r => r.refundMethod === "cash" || r.refundMethod === "Cash").reduce((sum, r) => sum + (parseFloat(r.totalReturnAmount) || 0), 0);

    let filtered = [...returns];
    if (window.App.salesReturnSearchQuery) {
      const q = window.App.salesReturnSearchQuery.toLowerCase().trim();
      filtered = filtered.filter(r =>
        (r.returnNo && r.returnNo.toLowerCase().includes(q)) ||
        (r.originalInvoiceNo && r.originalInvoiceNo.toLowerCase().includes(q)) ||
        (r.customerName && r.customerName.toLowerCase().includes(q)) ||
        (r.reason && r.reason.toLowerCase().includes(q))
      );
    }

    const { items: paginatedSalesReturns, paginationHtml: salesReturnPagHtml } = window.App.paginate(filtered, "sales_returns");

    window.App.safeSetHtml(container, `
      <div class="card">
        <div class="card-header">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.goBack('sales')" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; height:36px; padding:0 12px; border-radius:8px;" title="${_txt('Back to previous page', 'পূর্ববর্তী পেজে ফিরে যান')}">
              <span>⬅️</span> <span>${_txt("Back", "পেছনে")}</span>
            </button>
            <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>
              <span>${t("sales_returns")} ${_txt("(Sales Return & Refund Ledger)", "(বিক্রয় ফেরত ও রিফান্ড খতিয়ান)")}</span>
            </h2>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-outline" onclick="App.exportSalesReturnsCsv()">📥 ${_txt("Download CSV", "CSV ডাউনলোড")}</button>
            <button class="btn btn-primary" onclick="App.openSalesReturnModal()">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>${_txt("New Sales Return Voucher", "নতুন বিক্রয় ফেরত ভাউচার")}</span>
            </button>
          </div>
        </div>

        <!-- 3 KPI Summary Cards -->
        <div class="grid-3" style="margin-bottom:14px;">
          <div class="stat-card">
            <div class="stat-label">${_txt("Total Sales Returns", "মোট বিক্রয় ফেরত")}</div>
            <div class="stat-value c-danger">${formatMoney(totalReturnAmt)}</div>
            <div class="stat-sub">${_txt("Total", "মোট")} ${returns.length} ${_txt("return vouchers", "টি ফেরত ভাউচার")}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">${_txt("Cash Refunded", "নগদ ক্যাশ ফেরত")}</div>
            <div class="stat-value" style="color:var(--warning);">${formatMoney(totalCashRefunded)}</div>
            <div class="stat-sub">${_txt("Paid from cash register", "ক্যাশ থেকে পরিশোধিত")}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">${_txt("Customer Due Adjusted", "কাস্টমার বাকি সমন্বয়")}</div>
            <div class="stat-value c-success">${formatMoney(totalDueAdjusted)}</div>
            <div class="stat-sub">${_txt("Deducted from balance", "বাকি থেকে কর্তনকৃত")}</div>
          </div>
        </div>

        <!-- Search input -->
        <div style="margin-bottom:12px;">
          <input
            type="text"
            id="salesReturnSearchInput"
            class="form-control"
            placeholder="${_txt("Search by return no, invoice no, customer name or reason...", "রিটার্ন নং, ইনভয়েস নং, কাস্টমারের নাম বা কারণ দিয়ে খুঁজুন...")}"
            value="${escapeAttr(window.App.salesReturnSearchQuery || '')}"
            oninput="App.handleSalesReturnSearch(this.value)"
          />
        </div>

        <div id="salesReturnsListArea">
        ${filtered.length === 0 ? `
          <div class="empty-state">
            <p>${_txt("No sales return records found", "কোনো বিক্রয় ফেরত রেকর্ড পাওয়া যায়নি")}</p>
            <button class="btn btn-sm btn-primary" onclick="App.openSalesReturnModal()">+ ${_txt("Add New Sales Return", "নতুন বিক্রয় ফেরত যুক্ত করুন")}</button>
          </div>
        ` : `
          <div class="responsive-desktop-table table-container">
            <table>
              <thead>
                <tr>
                  <th>${_txt("Return No", "ফেরত ভাউচার নং")}</th>
                  <th>${_txt("Original Invoice", "মূল ইনভয়েস নং")}</th>
                  <th>${_txt("Customer", "কাস্টমার")}</th>
                  <th>${_txt("Date & Time", "তারিখ ও সময়")}</th>
                  <th style="text-align:center;">${_txt("Returned Items", "ফেরত আইটেম")}</th>
                  <th style="text-align:right;">${_txt("Total Return", "মোট ফেরত মূল্য")}</th>
                  <th>${_txt("Refund Method", "রিফান্ড মাধ্যম")}</th>
                  <th>${_txt("Reason / Notes", "কারণ / মন্তব্য")}</th>
                  <th style="text-align:right;">${_txt("Action", "অ্যাকশন")}</th>
                </tr>
              </thead>
              <tbody>
                ${paginatedSalesReturns.map(r => `
                  <tr style="cursor:pointer;" onclick="App.viewSalesReturnVoucher('${r.id}')">
                    <td style="font-weight:700; color:var(--primary);">${r.returnNo || r.id}</td>
                    <td>${r.originalInvoiceNo ? '#' + r.originalInvoiceNo : '-'}</td>
                    <td style="font-weight:600;">${r.customerName || t("walk_in_customer")}</td>
                    <td style="font-size:11px; color:var(--text-muted);">${formatDate(r.createdAt || r.date)} ${formatTime(r.createdAt || r.date)}</td>
                    <td style="text-align:center;">
                      <span class="stat-badge bg-primary-lt c-primary">${r.items ? r.items.length : 0} ${_txt("Items", "আইটেম")}</span>
                    </td>
                    <td style="text-align:right; font-weight:700; color:var(--danger); font-size:14px;">${formatMoney(r.totalReturnAmount)}</td>
                    <td>
                      <span class="stat-badge ${r.refundMethod === 'cash' || r.refundMethod === 'Cash' ? 'bg-warning-lt c-warning' : 'bg-success-lt c-success'}">
                        ${r.refundMethod === 'cash' || r.refundMethod === 'Cash' ? _txt("Cash Refund", "নগদ ক্যাশ ফেরত") : _txt("Due Adjusted", "বাকি সমন্বয়")}
                      </span>
                    </td>
                    <td style="font-size:12px; color:var(--text-muted);">${escapeHtml(r.reason || "-")}</td>
                    <td style="text-align:right; white-space:nowrap;">
                      <button class="btn btn-xs btn-outline" style="margin-right:2px;" onclick="event.stopPropagation(); App.viewSalesReturnVoucher('${r.id}')">${_txt("Voucher", "ভাউচার")}</button>
                      <button class="btn btn-xs btn-outline" style="margin-right:2px;" title="${_txt("Edit", "এডিট")}" onclick="event.stopPropagation(); App.openEditSalesReturnModal('${r.id}')">✏️</button>
                      <button class="btn btn-xs btn-outline c-danger" title="${_txt("Delete", "মুছুন")}" onclick="event.stopPropagation(); App.deleteSalesReturn('${r.id}')">🗑️</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>

          <div class="responsive-mobile-list">
            ${paginatedSalesReturns.map(r => `
              <div class="app-mobile-card" onclick="App.viewSalesReturnVoucher('${r.id}')">
                <div class="amc-header">
                  <div class="amc-header-left">
                    <div class="amc-icon" style="color:var(--danger);">↩️</div>
                    <div class="amc-title-box">
                      <div class="amc-title">${r.customerName || t("walk_in_customer")}</div>
                      <div class="amc-subtitle">
                        <span>#${r.returnNo || r.id}</span>
                        <span>•</span>
                        <span>${formatDate(r.createdAt || r.date)}</span>
                      </div>
                    </div>
                  </div>
                  <div style="display:flex; gap:4px;" onclick="event.stopPropagation();">
                    <button class="btn btn-xs btn-outline" onclick="App.openEditSalesReturnModal('${r.id}')">✏️</button>
                    <button class="btn btn-xs btn-outline c-danger" onclick="App.deleteSalesReturn('${r.id}')">🗑️</button>
                  </div>
                </div>
                <div class="amc-body">
                  <div class="amc-amount-box">
                    <div class="amc-main-amount" style="color:var(--danger);">-${formatMoney(r.totalReturnAmount)}</div>
                    <div class="amc-sub-amount">${r.reason || _txt("Product Return", "পণ্য ফেরত")}</div>
                  </div>
                  <div class="amc-badges">
                    <span class="stat-badge ${r.refundMethod === 'cash' || r.refundMethod === 'Cash' ? 'bg-warning-lt c-warning' : 'bg-success-lt c-success'}">
                      ${r.refundMethod === 'cash' || r.refundMethod === 'Cash' ? _txt("Cash Refund", "নগদ ফেরত") : _txt("Due Adjusted", "বাকি সমন্বয়")}
                    </span>
                  </div>
                </div>
              </div>
            `).join("")}
          </div>
          <div style="display:flex; justify-content:flex-end; margin-top:12px;">${salesReturnPagHtml}</div>
        `}
        </div>
      </div>
    `);
  }

  // VIEW: PURCHASE RETURNS (ক্রয় ফেরত)
  async function renderPurchaseReturns(container) {
    const returns = await dbGetAll("purchaseReturns");
    returns.sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));

    const totalReturnAmt = returns.reduce((sum, r) => sum + (parseFloat(r.totalReturnAmount ?? r.total ?? 0) || 0), 0);
    const totalDueReduced = returns.filter(r => r.refundMethod === "due_deduction" || r.refundMethod === "Deduce Supplier Due").reduce((sum, r) => sum + (parseFloat(r.totalReturnAmount ?? r.total ?? 0) || 0), 0);
    const totalCashReceived = returns.filter(r => r.refundMethod === "cash_received" || r.refundMethod === "Cash Received").reduce((sum, r) => sum + (parseFloat(r.totalReturnAmount ?? r.total ?? 0) || 0), 0);

    let filtered = [...returns];
    if (window.App.purchaseReturnSearchQuery) {
      const q = window.App.purchaseReturnSearchQuery.toLowerCase().trim();
      filtered = filtered.filter(r =>
        (r.returnNo && r.returnNo.toLowerCase().includes(q)) ||
        (r.originalReferenceNo && r.originalReferenceNo.toLowerCase().includes(q)) ||
        (r.purchaseId && r.purchaseId.toLowerCase().includes(q)) ||
        (r.supplierName && r.supplierName.toLowerCase().includes(q)) ||
        (r.reason && r.reason.toLowerCase().includes(q))
      );
    }

    const { items: paginatedPurchaseReturns, paginationHtml: purchaseReturnPagHtml } = window.App.paginate(filtered, "purchase_returns");

    window.App.safeSetHtml(container, `
      <div class="card">
        <div class="card-header">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.goBack('purchases')" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; height:36px; padding:0 12px; border-radius:8px;" title="${_txt('Back to previous page', 'পূর্ববর্তী পেজে ফিরে যান')}">
              <span>⬅️</span> <span>${_txt("Back", "পেছনে")}</span>
            </button>
            <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/><path d="M21 12H9"/><path d="M3 12h.01"/></svg>
              <span>${t("purchase_returns")} ${_txt("(Supplier & Vendor Purchase Return Ledger)", "(মহাজন ও সরবরাহকারী ক্রয় ফেরত খতিয়ান)")}</span>
            </h2>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-outline" onclick="App.exportPurchaseReturnsCsv()">📥 ${_txt("Download CSV", "CSV ডাউনলোড")}</button>
            <button class="btn btn-primary" onclick="App.openPurchaseReturnModal()">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>${_txt("New Purchase Return Invoice", "নতুন ক্রয় ফেরত চালান")}</span>
            </button>
          </div>
        </div>

        <div class="grid-3" style="margin-bottom:14px;">
          <div class="stat-card">
            <div class="stat-label">${_txt("Total Purchase Returns", "মোট ক্রয় ফেরত")}</div>
            <div class="stat-value c-primary">${formatMoney(totalReturnAmt)}</div>
            <div class="stat-sub">${_txt("Total", "মোট")} ${returns.length} ${_txt("return invoices", "টি ফেরত ভাউচার")}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">${_txt("Supplier Due Reduced", "মহাজন দেনা হ্রাস")}</div>
            <div class="stat-value c-success">${formatMoney(totalDueReduced)}</div>
            <div class="stat-sub">${_txt("Adjusted from debt", "দেনা থেকে সমন্বয়কৃত")}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">${_txt("Cash Refund Received", "নগদ টাকা ফেরত গ্রহণ")}</div>
            <div class="stat-value" style="color:var(--info);">${formatMoney(totalCashReceived)}</div>
            <div class="stat-sub">${_txt("Received from supplier", "সাপ্লায়ার থেকে নগদ প্রাপ্তি")}</div>
          </div>
        </div>

        <div style="margin-bottom:12px;">
          <input
            type="text"
            id="purchaseReturnSearchInput"
            class="form-control"
            placeholder="${_txt("Search by invoice no, reference no, supplier name...", "চালান নং, রেফারেন্স নং, সাপ্লায়ারের নাম দিয়ে খুঁজুন...")}"
            value="${escapeAttr(window.App.purchaseReturnSearchQuery || '')}"
            oninput="App.handlePurchaseReturnSearch(this.value)"
          />
        </div>

        <div id="purchaseReturnsListArea">
        ${filtered.length === 0 ? `
          <div class="empty-state">
            <p>${_txt("No purchase return records found", "কোনো ক্রয় ফেরত রেকর্ড নেই")}</p>
            <button class="btn btn-sm btn-primary" onclick="App.openPurchaseReturnModal()">+ ${_txt("Add New Purchase Return", "নতুন ক্রয় ফেরত চালান যুক্ত করুন")}</button>
          </div>
        ` : `
          <div class="responsive-desktop-table table-container">
            <table>
              <thead>
                <tr>
                  <th>${_txt("Return Invoice No", "ফেরত চালান নং")}</th>
                  <th>${_txt("Original Purchase", "মূল ক্রয় চালান")}</th>
                  <th>${_txt("Supplier / Vendor", "সাপ্লায়ার / মহাজন")}</th>
                  <th>${_txt("Date & Time", "তারিখ ও সময়")}</th>
                  <th style="text-align:center;">${_txt("Returned Items", "ফেরত আইটেম")}</th>
                  <th style="text-align:right;">${_txt("Total Return Value", "মোট ফেরতের মূল্য")}</th>
                  <th>${_txt("Adjustment Method", "সমন্বয় পদ্ধতি")}</th>
                  <th>${_txt("Notes", "মন্তব্য")}</th>
                  <th style="text-align:right;">${_txt("Action", "অ্যাকশন")}</th>
                </tr>
              </thead>
              <tbody>
                ${paginatedPurchaseReturns.map(r => `
                  <tr style="cursor:pointer;" onclick="App.viewPurchaseReturnVoucher('${r.id}')">
                    <td style="font-weight:700; color:var(--primary);">${r.returnNo || r.id}</td>
                    <td>${r.originalReferenceNo ? '#' + r.originalReferenceNo : (r.purchaseId ? '#' + r.purchaseId : '-')}</td>
                    <td style="font-weight:600;">${r.supplierName || _txt("Supplier", "সাপ্লায়ার")}</td>
                    <td style="font-size:11px; color:var(--text-muted);">${formatDate(r.createdAt || r.date)} ${formatTime(r.createdAt || r.date)}</td>
                    <td style="text-align:center;"><span class="stat-badge bg-primary-lt c-primary">${r.items ? r.items.length : 0} ${_txt("Items", "আইটেম")}</span></td>
                    <td style="text-align:right; font-weight:700; color:var(--primary); font-size:14px;">${formatMoney(r.totalReturnAmount ?? r.total ?? 0)}</td>
                    <td>
                      <span class="stat-badge ${r.refundMethod === 'cash_received' || r.refundMethod === 'Cash Received' ? 'bg-info-lt c-info' : 'bg-success-lt c-success'}">
                        ${r.refundMethod === 'cash_received' || r.refundMethod === 'Cash Received' ? _txt("Cash Received", "নগদ গ্রহণ") : _txt("Due Adjusted", "দেনা সমন্বয়")}
                      </span>
                    </td>
                    <td style="font-size:12px; color:var(--text-muted);">${escapeHtml(r.reason || "-")}</td>
                    <td style="text-align:right; white-space:nowrap;">
                      <button class="btn btn-xs btn-outline" style="margin-right:2px;" onclick="event.stopPropagation(); App.viewPurchaseReturnVoucher('${r.id}')">${_txt("Voucher", "ভাউচার")}</button>
                      <button class="btn btn-xs btn-outline" style="margin-right:2px;" title="${_txt("Edit", "এডিট")}" onclick="event.stopPropagation(); App.openEditPurchaseReturnModal('${r.id}')">✏️</button>
                      <button class="btn btn-xs btn-outline c-danger" title="${_txt("Delete", "মুছুন")}" onclick="event.stopPropagation(); App.deletePurchaseReturn('${r.id}')">🗑️</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>

          <div class="responsive-mobile-list">
            ${paginatedPurchaseReturns.map(r => `
              <div class="app-mobile-card" onclick="App.viewPurchaseReturnVoucher('${r.id}')">
                <div class="amc-header">
                  <div class="amc-header-left">
                    <div class="amc-icon">📦</div>
                    <div class="amc-title-box">
                      <div class="amc-title">${escapeHtml(r.supplierName)}</div>
                      <div class="amc-subtitle">
                        <span>#${r.returnNo || r.id}</span>
                        <span>•</span>
                        <span>${formatDate(r.createdAt || r.date)}</span>
                      </div>
                    </div>
                  </div>
                  <div style="display:flex; gap:4px;" onclick="event.stopPropagation();">
                    <button class="btn btn-xs btn-outline" onclick="App.openEditPurchaseReturnModal('${r.id}')">✏️</button>
                    <button class="btn btn-xs btn-outline c-danger" onclick="App.deletePurchaseReturn('${r.id}')">🗑️</button>
                  </div>
                </div>
                <div class="amc-body">
                  <div class="amc-amount-box">
                    <div class="amc-main-amount">${formatMoney(r.totalReturnAmount ?? r.total ?? 0)}</div>
                    <div class="amc-sub-amount">${r.reason || _txt("Supplier Return", "মহাজন ফেরত")}</div>
                  </div>
                  <div class="amc-badges">
                    <span class="stat-badge ${r.refundMethod === 'cash_received' || r.refundMethod === 'Cash Received' ? 'bg-info-lt c-info' : 'bg-success-lt c-success'}">
                      ${r.refundMethod === 'cash_received' || r.refundMethod === 'Cash Received' ? _txt("Cash Received", "নগদ গ্রহণ") : _txt("Due Adjusted", "দেনা সমন্বয়")}
                    </span>
                  </div>
                </div>
              </div>
            `).join("")}
          </div>
          <div style="display:flex; justify-content:flex-end; margin-top:12px;">${purchaseReturnPagHtml}</div>
        `}
        </div>
      </div>
    `);
  }

  // VIEW: CAPITAL MANAGEMENT (মালিকানা মূলধন ও ব্যক্তিগত উত্তোলন)
  async function renderCapitalManagement(container) {
    const capitalTx = await dbGetAll("capital");
    capitalTx.sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));

    const totalCapitalIn = capitalTx.filter(c => c.type === "Capital In").reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0);
    const totalDrawings = capitalTx.filter(c => c.type === "Drawing").reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0);
    const netOwnerEquity = totalCapitalIn - totalDrawings;

    window.App._paginationCallbacks["capital_tx_history"] = () => {
      renderCapitalManagement(document.getElementById("viewContainer"));
    };
    const { items: pagedCapitalTx, paginationHtml: capitalPaginationHtml } = window.App.paginate(capitalTx, "capital_tx_history");

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.goBack('reports')" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; height:36px; padding:0 12px; border-radius:8px;" title="${_txt('Back to previous page', 'পূর্ববর্তী পেজে ফিরে যান')}">
              <span>⬅️</span> <span>${_txt("Back", "পেছনে")}</span>
            </button>
            <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
              <span>${t("capital_mgmt")} ${_txt("(Equity, Capital Investments & Drawings)", "(মালিকানাস্বত্ব, মূলধন ও ব্যক্তিগত উত্তোলন)")}</span>
            </h2>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-outline" onclick="App.exportCapitalCsv()">📥 ${_txt("Download CSV", "CSV ডাউনলোড")}</button>
            <button class="btn btn-primary" onclick="App.openAddCapitalModal()">➕ ${_txt("Add Capital", "নতুন মূলধন যোগ")}</button>
            <button class="btn btn-outline c-danger" onclick="App.openAddDrawingModal()">➖ ${_txt("Record Drawing", "উত্তোলন লিখুন")}</button>
          </div>
        </div>

        <!-- 3 Financial Equity Cards -->
        <div class="grid-3" style="margin-bottom:16px;">
          <div class="stat-card">
            <div class="stat-label">${_txt("Total Capital Invested", "মোট মূলধন বিনিয়োগ")}</div>
            <div class="stat-value c-success">${formatMoney(totalCapitalIn)}</div>
            <div class="stat-sub">${_txt("Total owner capital deposits", "দোকানে মালিকের মোট জমা")}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">${_txt("Total Personal Drawings", "মোট ব্যক্তিগত উত্তোলন")}</div>
            <div class="stat-value c-danger">${formatMoney(totalDrawings)}</div>
            <div class="stat-sub">${_txt("Withdrawn by owner from business", "মালিক কর্তৃক ব্যবসা থেকে গ্রহণ")}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">${_txt("Current Net Owner Equity", "বর্তমান মোট মালিকানাস্বত্ব")}</div>
            <div class="stat-value c-primary">${formatMoney(netOwnerEquity)}</div>
            <div class="stat-sub">${_txt("Net owner claim in business", "ব্যবসায় মালিকের নীট পাওনা")}</div>
          </div>
        </div>

        ${capitalTx.length === 0 ? `
          <div class="empty-state">
            <p>${_txt("No capital or drawing records found", "কোনো মূলধন বা উত্তোলনের রেকর্ড নেই")}</p>
            <div style="display:flex; gap:8px; justify-content:center; margin-top:8px;">
              <button class="btn btn-sm btn-primary" onclick="App.openAddCapitalModal()">+ ${_txt("Add Initial Capital", "প্রারম্ভিক মূলধন যুক্ত করুন")}</button>
            </div>
          </div>
        ` : `
          <div class="responsive-desktop-table table-container">
            <table>
              <thead>
                <tr>
                  <th>${_txt("Date", "তারিখ")}</th>
                  <th>${_txt("Transaction Type", "লেনদেনের ধরন")}</th>
                  <th>${_txt("Payment Method", "পেমেন্ট মাধ্যম")}</th>
                  <th style="text-align:right;">${_txt("Amount", "পরিমাণ")}</th>
                  <th>${_txt("Notes / Description", "মন্তব্য / বিবরণ")}</th>
                  <th style="text-align:right;">${_txt("Action", "অ্যাকশন")}</th>
                </tr>
              </thead>
              <tbody>
                ${pagedCapitalTx.map(c => `
                  <tr>
                    <td style="font-size:11px; color:var(--text-muted);">${formatDate(c.createdAt || c.date)} ${formatTime(c.createdAt || c.date)}</td>
                    <td>
                      <span class="stat-badge ${c.type === 'Capital In' ? 'bg-success-lt c-success' : 'bg-danger-lt c-danger'}" style="font-weight:700;">
                        ${c.type === 'Capital In' ? _txt("➕ Capital In", "➕ মূলধন বিনিয়োগ") : _txt("➖ Owner Drawing", "➖ ব্যক্তিগত উত্তোলন")}
                      </span>
                    </td>
                    <td><span class="stat-badge bg-primary-lt c-primary">${c.paymentMethod || 'Cash'}</span></td>
                    <td style="text-align:right; font-weight:700; font-size:14px; color:${c.type === 'Capital In' ? 'var(--success)' : 'var(--danger)'};">
                      ${c.type === 'Capital In' ? '+' : '-'}${formatMoney(c.amount)}
                    </td>
                    <td style="font-size:12px; color:var(--text-muted);">${escapeHtml(c.notes || "-")}</td>
                    <td style="text-align:right;">
                      <button class="btn btn-xs btn-outline c-danger" onclick="App.deleteCapitalRecord('${c.id}')">${_txt("Delete", "মুছুন")}</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>

          <div class="responsive-mobile-list">
            ${pagedCapitalTx.map(c => `
              <div class="app-mobile-card">
                <div class="amc-header">
                  <div class="amc-header-left">
                    <div class="amc-icon" style="color:${c.type === 'Capital In' ? 'var(--success)' : 'var(--danger)'};">
                      ${c.type === 'Capital In' ? '💼' : '💸'}
                    </div>
                    <div class="amc-title-box">
                      <div class="amc-title">${c.type === 'Capital In' ? _txt("Capital In", "মূলধন বিনিয়োগ") : _txt("Personal Drawing", "ব্যক্তিগত উত্তোলন")}</div>
                      <div class="amc-subtitle">
                        <span>${c.paymentMethod || 'Cash'}</span>
                        <span>•</span>
                        <span>${formatDate(c.createdAt || c.date)}</span>
                      </div>
                    </div>
                  </div>
                  <button class="amc-action-btn" style="color:var(--danger);" onclick="App.deleteCapitalRecord('${c.id}')">✕</button>
                </div>
                <div class="amc-body">
                  <div class="amc-amount-box">
                    <div class="amc-main-amount" style="color:${c.type === 'Capital In' ? 'var(--success)' : 'var(--danger)'};">
                      ${c.type === 'Capital In' ? '+' : '-'}${formatMoney(c.amount)}
                    </div>
                    ${c.notes ? `<div class="amc-sub-amount">${escapeHtml(c.notes)}</div>` : ""}
                  </div>
                </div>
              </div>
            `).join("")}
          </div>
          <div style="margin-top:12px;">${capitalPaginationHtml}</div>
        `}
      </div>
    `;
  }

  // VIEW: BATCH & LOT MANAGEMENT (ব্যাচ ও লট স্টক ট্র্যাকার)
  async function renderBatchManagement(container) {
    const products = await dbGetAll("products");
    const warningDays = parseInt(window.App.settings.expiryWarningDays) || 30;
    const nowTime = new Date().getTime();

    const batchList = [];
    products.forEach(p => {
      if (p.batchNo || p.expiryDate) {
        let diffDays = null;
        let isExpired = false;
        let isExpiringSoon = false;
        if (p.expiryDate) {
          diffDays = Math.ceil((new Date(p.expiryDate).getTime() - nowTime) / (1000 * 60 * 60 * 24));
          if (diffDays < 0) isExpired = true;
          else if (diffDays <= warningDays) isExpiringSoon = true;
        }

        batchList.push({
          productId: p.id,
          productName: p.name,
          category: p.category || "General",
          batchNo: p.batchNo || "DEFAULT",
          expiryDate: p.expiryDate || "",
          stock: parseFloat(p.currentStock) || 0,
          unit: p.unit || "pcs",
          purchasePrice: parseFloat(p.purchasePrice) || 0,
          sellingPrice: parseFloat(p.sellingPrice) || 0,
          diffDays,
          isExpired,
          isExpiringSoon
        });
      }
    });

    batchList.sort((a, b) => {
      if (!a.expiryDate) return 1;
      if (!b.expiryDate) return -1;
      return new Date(a.expiryDate) - new Date(b.expiryDate);
    });

    const expiredCount = batchList.filter(b => b.isExpired).length;
    const soonCount = batchList.filter(b => b.isExpiringSoon).length;
    const healthyCount = batchList.length - expiredCount - soonCount;

    let filtered = [...batchList];
    const statusFilter = window.App.batchFilter || "all";
    if (statusFilter === "expired") filtered = filtered.filter(b => b.isExpired);
    else if (statusFilter === "expiring_soon") filtered = filtered.filter(b => b.isExpiringSoon);
    else if (statusFilter === "healthy") filtered = filtered.filter(b => !b.isExpired && !b.isExpiringSoon);

    if (window.App.batchSearchQuery) {
      const q = window.App.batchSearchQuery.toLowerCase().trim();
      filtered = filtered.filter(b =>
        b.productName.toLowerCase().includes(q) ||
        b.batchNo.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
      );
    }

    const { items: paginatedBatches, paginationHtml: batchPaginationHtml } = window.App.paginate(filtered, "batch_management");

    window.App.safeSetHtml(container, `
      <div class="card">
        <div class="card-header">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.goBack('products')" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; height:36px; padding:0 12px; border-radius:8px;" title="${_txt('Back to previous page', 'পূর্ববর্তী পেজে ফিরে যান')}">
              <span>⬅️</span> <span>${_txt("Back", "পেছনে")}</span>
            </button>
            <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/></svg>
              <span>${t("batch_mgmt")} ${_txt("(Batch Numbers & Expiry Tracking)", "(ব্যাচ নম্বর ও মেয়াদ ট্র্যাকিং)")}</span>
            </h2>
          </div>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-outline" onclick="App.navigate('expiry')">${_txt("Expiry Alerts", "মেয়াদ অ্যালার্ট")}</button>
            <button class="btn btn-outline" onclick="App.navigate('products')">${_txt("Product List", "পণ্য তালিকা")}</button>
          </div>
        </div>

        <div class="grid-4" style="margin-bottom:14px;">
          <div class="stat-card" style="cursor:pointer;" onclick="App.setBatchFilter('all')">
            <div class="stat-label">${_txt("Total Batched Products", "মোট ব্যাচযুক্ত পণ্য")}</div>
            <div class="stat-value c-primary">${batchList.length}</div>
            <div class="stat-sub">${_txt("All tracked batches", "সকল ট্র্যাকড ব্যাচ")}</div>
          </div>
          <div class="stat-card" style="cursor:pointer;" onclick="App.setBatchFilter('healthy')">
            <div class="stat-label">${_txt("Healthy Batches", "স্বাস্থ্যবান ব্যাচ")}</div>
            <div class="stat-value c-success">${healthyCount}</div>
            <div class="stat-sub">${_txt("Safe expiry", "মেয়াদ নিরাপদ")}</div>
          </div>
          <div class="stat-card" style="cursor:pointer;" onclick="App.setBatchFilter('expiring_soon')">
            <div class="stat-label">${_txt("Expiring Soon", "শীঘ্রই মেয়াদ শেষ")} (${warningDays} ${_txt("days", "দিন")})</div>
            <div class="stat-value" style="color:var(--warning);">${soonCount}</div>
            <div class="stat-sub">${_txt("Sell quickly", "দ্রুত বিক্রয়যোগ্য")}</div>
          </div>
          <div class="stat-card" style="cursor:pointer;" onclick="App.setBatchFilter('expired')">
            <div class="stat-label">${_txt("Expired Batches", "মেয়াদোত্তীর্ণ ব্যাচ")}</div>
            <div class="stat-value c-danger">${expiredCount}</div>
            <div class="stat-sub">${_txt("Must remove", "তুলে নেওয়া আবশ্যক")}</div>
          </div>
        </div>

        <div style="display:flex; gap:8px; margin-bottom:12px; flex-wrap:wrap;">
          <input
            type="text"
            id="batchSearchInput"
            class="form-control"
            style="flex:1; min-width:200px;"
            placeholder="${_txt("Search by product name or batch number...", "পণ্য বা ব্যাচ নম্বর দিয়ে খুঁজুন...")}"
            value="${escapeAttr(window.App.batchSearchQuery || '')}"
            oninput="App.handleBatchSearch(this.value)"
          />
          <select class="form-control" style="width:180px;" onchange="App.setBatchFilter(this.value)">
            <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>${_txt("All Batches", "সকল ব্যাচ")}</option>
            <option value="healthy" ${statusFilter === 'healthy' ? 'selected' : ''}>${_txt("Safe / Healthy", "নিরাপদ ব্যাচ")}</option>
            <option value="expiring_soon" ${statusFilter === 'expiring_soon' ? 'selected' : ''}>${_txt("Expiring Soon", "শীঘ্রই মেয়াদ শেষ")}</option>
            <option value="expired" ${statusFilter === 'expired' ? 'selected' : ''}>${_txt("Expired Batches", "মেয়াদ শেষ")}</option>
          </select>
        </div>

        <div id="batchesListArea">
        ${filtered.length === 0 ? `
          <div class="empty-state"><p>${_txt("No batch records found", "কোনো ব্যাচ রেকর্ড পাওয়া যায়নি")}</p></div>
        ` : `
          <div class="responsive-desktop-table table-container">
            <table>
              <thead>
                <tr>
                  <th>${_txt("Product Name", "পণ্যের নাম")}</th>
                  <th>${_txt("Category", "ক্যাটাগরি")}</th>
                  <th>${_txt("Batch / Lot No", "ব্যাচ / লট নং")}</th>
                  <th>${_txt("Expiry Date", "মেয়াদ শেষ হওয়ার তারিখ")}</th>
                  <th style="text-align:center;">${_txt("Current Stock", "বর্তমান মজুদ")}</th>
                  <th style="text-align:right;">${_txt("Selling Price", "বিক্রয় মূল্য")}</th>
                  <th>${_txt("Status", "স্ট্যাটাস")}</th>
                  <th style="text-align:right;">${_txt("Action", "অ্যাকশন")}</th>
                </tr>
              </thead>
              <tbody>
                ${paginatedBatches.map(b => {
                  let badge = "bg-success-lt c-success";
                  let badgeLabel = _txt("Safe", "নিরাপদ");
                  if (b.isExpired) {
                    badge = "bg-danger-lt c-danger";
                    badgeLabel = _txt("Expired (" + Math.abs(b.diffDays) + " days ago)", "মেয়াদ শেষ (" + Math.abs(b.diffDays) + " দিন পূর্বে)");
                  } else if (b.isExpiringSoon) {
                    badge = "bg-warning-lt c-warning";
                    badgeLabel = _txt(b.diffDays + " days left", b.diffDays + " দিন বাকি");
                  }

                  return `
                    <tr>
                      <td style="font-weight:700;">${escapeHtml(b.productName)}</td>
                      <td><span class="stat-badge bg-primary-lt c-primary">${escapeHtml(b.category)}</span></td>
                      <td style="font-weight:700; font-family:monospace; color:var(--primary);">${b.batchNo}</td>
                      <td style="font-weight:600;">${b.expiryDate || "-"}</td>
                      <td style="text-align:center; font-weight:700;">${b.stock} ${b.unit}</td>
                      <td style="text-align:right; font-weight:700; color:var(--primary);">${formatMoney(b.sellingPrice)}</td>
                      <td><span class="stat-badge ${badge}">${badgeLabel}</span></td>
                      <td style="text-align:right;">
                        <div style="display:flex; justify-content:flex-end; gap:6px;">
                          <button class="btn btn-xs btn-outline" onclick="App.openStockAdjustmentModal('${b.productId}')">${_txt("Adjust Stock", "স্টক সমন্বয়")}</button>
                          <button class="btn btn-xs btn-primary" onclick="App.addToCart('${b.productId}'); App.navigate('sales');">${_txt("Sell in POS", "POS এ বিক্রি")}</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>

          <div class="responsive-mobile-list">
            ${paginatedBatches.map(b => `
              <div class="app-mobile-card" onclick="App.openStockAdjustmentModal('${b.productId}')">
                <div class="amc-header">
                  <div class="amc-header-left">
                    <div class="amc-icon">🏷️</div>
                    <div class="amc-title-box">
                      <div class="amc-title">${escapeHtml(b.productName)}</div>
                      <div class="amc-subtitle">
                        <span>${_txt("Batch:", "ব্যাচ:")} <strong>${b.batchNo}</strong></span>
                        <span>•</span>
                        <span>${_txt("Stock:", "মজুদ:")} <strong>${b.stock} ${b.unit}</strong></span>
                      </div>
                    </div>
                  </div>
                  <button class="amc-action-btn">•••</button>
                </div>
                <div class="amc-body">
                  <div class="amc-amount-box">
                    <div class="amc-main-amount">${formatMoney(b.sellingPrice)}</div>
                    <div class="amc-sub-amount">${_txt("Exp:", "মেয়াদ:")} ${b.expiryDate || "-"}</div>
                  </div>
                  <div class="amc-badges">
                    <button class="btn btn-xs btn-primary" onclick="event.stopPropagation(); App.addToCart('${b.productId}'); App.navigate('sales');">${_txt("Sell", "বিক্রি")}</button>
                  </div>
                </div>
              </div>
            `).join("")}
          </div>
          <div style="display:flex; justify-content:flex-end; margin-top:12px;">${batchPaginationHtml}</div>
        `}
      </div>
    `);
  }

  // VIEW: SMART RECURRING BILLS & FIXED EXPENSE SCHEDULER (স্মার্ট বিল ও ফিক্সড খরচ শিডিউলার)
  async function renderRecurringTransactions(container) {
    const rawBills = await dbGetAll("recurringTransactions");
    const bills = rawBills || [];

    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth(); // 0-indexed
    const curDay = now.getDate();
    const curMonthStr = (curMonth + 1).toString().padStart(2, '0');
    const curYearMonth = `${curYear}-${curMonthStr}`;
    const todayIsoStr = formatDateToYMD(now);

    // Compute status and dates for all bills
    const analyzedBills = bills.map(b => {
      const amount = parseFloat(b.amount) || 0;
      const dueDay = parseInt(b.dueDay) || 1;
      const freq = b.frequency || "Monthly";

      let isPaid = false;
      let paidDateFormatted = "";

      if (b.lastPaidDate) {
        if (freq === "Monthly") {
          if (b.lastPaidDate.startsWith(curYearMonth)) {
            isPaid = true;
            paidDateFormatted = formatDate(b.lastPaidDate);
          }
        } else if (freq === "Daily") {
          if (b.lastPaidDate === todayIsoStr) {
            isPaid = true;
            paidDateFormatted = formatDate(b.lastPaidDate);
          }
        } else if (freq === "Weekly") {
          const diffDays = Math.floor((now.getTime() - new Date(b.lastPaidDate).getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays < 7) {
            isPaid = true;
            paidDateFormatted = formatDate(b.lastPaidDate);
          }
        } else if (freq === "Yearly") {
          if (b.lastPaidDate.startsWith(curYear.toString())) {
            isPaid = true;
            paidDateFormatted = formatDate(b.lastPaidDate);
          }
        }
      }

      let status = "upcoming";
      let statusBadge = "";
      let statusText = "";
      let daysDiff = 0;

      if (b.isPaused) {
        status = "paused";
        statusText = _txt("Paused", "স্থগিত (Paused)");
        statusBadge = `<span class="stat-badge" style="background:var(--bg-surface-alt); color:var(--text-muted); border:1px solid var(--border-color); font-weight:700;">⏸️ ${_txt("Paused", "স্থগিত")}</span>`;
      } else if (isPaid) {
        status = "paid";
        statusText = _txt("Paid this month", "চলতি মাসে পরিশোধিত");
        statusBadge = `<span class="stat-badge bg-success-lt c-success" style="font-weight:700; display:inline-flex; align-items:center; gap:4px;">🟢 ${_txt("Paid", "পরিশোধিত")} <span style="font-size:10.5px; opacity:0.85;">(${paidDateFormatted})</span></span>`;
      } else {
        if (freq === "Monthly") {
          if (curDay === dueDay) {
            status = "due_today";
            statusText = _txt("Due Today", "আজ পরিশোধের দিন");
            statusBadge = `<span class="stat-badge bg-warning-lt c-warning" style="font-weight:700; display:inline-flex; align-items:center; gap:4px; animation: pulse 2s infinite;">🟠 ${_txt("Due Today", "আজ পরিশোধের দিন")}</span>`;
          } else if (curDay > dueDay) {
            daysDiff = curDay - dueDay;
            status = "overdue";
            statusText = `${daysDiff} ${_txt("days overdue", "দিন বিলম্বিত")}`;
            statusBadge = `<span class="stat-badge bg-danger-lt c-danger" style="font-weight:700; display:inline-flex; align-items:center; gap:4px;">🔴 ${_txt("Overdue", "বকেয়া")} (${daysDiff} ${_txt("days", "দিন বিলম্বিত")})</span>`;
          } else {
            daysDiff = dueDay - curDay;
            status = "upcoming";
            statusText = `${daysDiff} ${_txt("days remaining", "দিন বাকি")}`;
            statusBadge = `<span class="stat-badge bg-primary-lt c-primary" style="font-weight:700; display:inline-flex; align-items:center; gap:4px;">🟡 ${_txt("Upcoming", "আসন্ন")} (${daysDiff} ${_txt("days left", "দিন বাকি")})</span>`;
          }
        } else {
          status = "due_today";
          statusText = _txt("Due Today", "আজ প্রদেয়");
          statusBadge = `<span class="stat-badge bg-warning-lt c-warning" style="font-weight:700;">🟠 ${_txt("Due Today", "আজ প্রদেয়")}</span>`;
        }
      }

      return {
        ...b,
        amount,
        dueDay,
        freq,
        isPaid,
        status,
        statusText,
        statusBadge,
        daysDiff
      };
    });

    // Totals for current month (exclude paused bills from active budget & due alerts)
    const activeBills = analyzedBills.filter(b => !b.isPaused);
    const totalMonthlyBudget = activeBills.reduce((acc, b) => acc + b.amount, 0);
    const paidAmountThisMonth = activeBills.filter(b => b.isPaid).reduce((acc, b) => acc + b.amount, 0);
    const dueAmountThisMonth = Math.max(0, totalMonthlyBudget - paidAmountThisMonth);
    const overdueCount = activeBills.filter(b => b.status === "overdue" || b.status === "due_today").length;
    const upcomingCount = activeBills.filter(b => b.status === "upcoming").length;
    const paidCount = activeBills.filter(b => b.isPaid).length;

    // Filter selection state
    if (!App.recurringFilterTab) App.recurringFilterTab = "all";
    if (!App.recurringSearchQuery) App.recurringSearchQuery = "";

    let filteredBills = analyzedBills;
    if (App.recurringFilterTab === "due") {
      filteredBills = filteredBills.filter(b => b.status === "overdue" || b.status === "due_today");
    } else if (App.recurringFilterTab === "upcoming") {
      filteredBills = filteredBills.filter(b => b.status === "upcoming");
    } else if (App.recurringFilterTab === "paid") {
      filteredBills = filteredBills.filter(b => b.isPaid);
    }

    if (App.recurringSearchQuery) {
      const q = App.recurringSearchQuery.toLowerCase();
      filteredBills = filteredBills.filter(b => 
        (b.title && b.title.toLowerCase().includes(q)) || 
        (b.category && b.category.toLowerCase().includes(q)) ||
        (b.payeeName && b.payeeName.toLowerCase().includes(q))
      );
    }

    window.App._paginationCallbacks["recurring_rules"] = () => {
      renderRecurringTransactions(document.getElementById("viewContainer"));
    };
    const { items: pagedBills, paginationHtml: recurringPaginationHtml, currentPage: recCurPage, itemsPerPage: recPerPage } = window.App.paginate(filteredBills, "recurring_rules");
    const recRowOffset = ((recCurPage || 1) - 1) * (recPerPage || 15);

    window.App.safeSetHtml(container, `
      <div class="card">
        <!-- Header -->
        <div class="card-header" style="flex-wrap:wrap; gap:10px; justify-content:space-between; align-items:center;">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.goBack('expenses')" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; height:36px; padding:0 12px; border-radius:8px;" title="${_txt('Back to previous page', 'পূর্ববর্তী পেজে ফিরে যান')}">
              <span>⬅️</span> <span>${_txt("Back", "পেছনে")}</span>
            </button>
            <div>
              <h2 class="card-title" style="display:flex; align-items:center; gap:8px; margin:0;">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m9 16 2 2 4-4"/></svg>
                <span>${_txt("Smart Bill & Recurring Expense Scheduler", "স্মার্ট বিল ও ফিক্সড খরচ শিডিউলার")}</span>
              </h2>
              <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
                ${_txt("Monthly fixed shop bills, rent, utilities & scheduled expense tracking", "দোকান ভাড়া, বিদ্যুৎ বিল, কর্মচারীর বেতন ও নিয়মিত খরচের স্মার্ট বকেয়া ও শিডিউল ট্র্যাকিং")}
              </div>
            </div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${bills.length > 0 ? `
              <button class="btn btn-outline c-danger" onclick="App.clearAllRecurringTemplates()">🗑️ ${_txt("Clear All", "সব মুছুন")}</button>
            ` : ''}
            <button class="btn btn-outline" onclick="App.navigate('expenses')">💸 ${_txt("Expense Ledger", "খরচের খাতা")}</button>
            <button class="btn btn-primary" onclick="App.openAddRecurringTemplateModal()" style="font-weight:700;">➕ ${_txt("Add Fixed Bill / Expense", "নতুন ফিক্সড বিল / খরচ যোগ")}</button>
          </div>
        </div>

        <!-- 3 KPI Metric Cards for Budget & Due Tracking -->
        <div class="grid-3" style="margin-bottom:16px;">
          <div class="stat-card" style="border-left: 4px solid var(--primary); background:var(--bg-surface-alt);">
            <div class="stat-label">
              <span>📅 ${_txt("Monthly Fixed Budget", "চলতি মাসের ফিক্সড বাজেট")}</span>
              <span class="stat-badge bg-primary-lt c-primary">${bills.length} ${_txt("Bills", "টি বিল")}</span>
            </div>
            <div class="stat-val c-primary">${formatMoney(totalMonthlyBudget)}</div>
            <div class="stat-sub">${_txt("Total regular expenses for this month", "এই মাসের সর্বমোট নির্ধারিত নিয়মিত খরচ")}</div>
          </div>

          <div class="stat-card" style="border-left: 4px solid var(--success); background:var(--bg-surface-alt);">
            <div class="stat-label">
              <span>🟢 ${_txt("Paid This Month", "ইতিমধ্যে পরিশোধিত")}</span>
              <span class="stat-badge bg-success-lt c-success">${paidCount} ${_txt("Paid", "টি পরিশোধ")}</span>
            </div>
            <div class="stat-val c-success">${formatMoney(paidAmountThisMonth)}</div>
            <div class="stat-sub">${_txt("Successfully logged into expense ledger", "খরচের খাতায় সফলভাবে এন্ট্রি সম্পন্ন")}</div>
          </div>

          <div class="stat-card" style="border-left: 4px solid ${dueAmountThisMonth > 0 ? 'var(--danger)' : 'var(--border-color)'}; background:var(--bg-surface-alt);">
            <div class="stat-label">
              <span>🔴 ${_txt("Remaining Due / Payable", "প্রদেয় / পরিশোধ বাকি")}</span>
              <span class="stat-badge ${overdueCount > 0 ? 'bg-danger-lt c-danger' : 'bg-info-lt c-info'}">
                ${overdueCount > 0 ? `⚠️ ${overdueCount} ${_txt("Urgent", "টি জরুরি")}` : `${analyzedBills.length - paidCount} ${_txt("Pending", "টি বাকি")}`}
              </span>
            </div>
            <div class="stat-val ${dueAmountThisMonth > 0 ? 'c-danger' : 'c-muted'}">${formatMoney(dueAmountThisMonth)}</div>
            <div class="stat-sub">${overdueCount > 0 ? `⚠️ ${_txt("Urgent attention needed for overdue bills", "বকেয়া বিল দ্রুত পরিশোধের অনুরোধ")}` : _txt("All scheduled bills are up-to-date", "সকল বিল নির্ধারিত সময়ে আছে")}</div>
          </div>
        </div>

        ${bills.length === 0 ? `
          <div class="empty-state" style="padding:48px 20px; text-align:center; background:var(--bg-surface-alt); border-radius:12px; border:1px dashed var(--border-color); margin-top:10px;">
            <div style="font-size:48px; margin-bottom:12px;">📅</div>
            <h3 style="font-size:17px; font-weight:700; margin-bottom:8px;">${_txt("No recurring bills or fixed expenses scheduled", "কোনো ফিক্সড বিল বা রিকারিং খরচ যুক্ত করা নেই")}</h3>
            <p style="font-size:13px; color:var(--text-muted); max-width:540px; margin:0 auto 20px; line-height:1.6;">
              ${_txt("Keep complete track of your shop rent, electricity, internet bills, and staff salaries. Set due dates, and with 1-click pay bills and automatically sync with your expense ledger.", "দোকান ভাড়া, বিদ্যুৎ বিল, ইন্টারনেট বিল ও কর্মচারীর বেতনের মতো নিয়মিত খরচগুলো এখানে শিডিউল করুন। নির্দিষ্ট তারিখে প্রদেয় দিন মনে করিয়ে দেবে এবং ১-ক্লিকে পরিশোধ করে সরাসরি খরচের খাতায় যুক্ত করা যাবে।")}
            </p>
            <button class="btn btn-primary" style="padding:10px 24px; font-weight:700; font-size:14px;" onclick="App.openAddRecurringTemplateModal()">
              ➕ ${_txt("Add Your First Recurring Bill", "আপনার প্রথম ফিক্সড বিল যুক্ত করুন")}
            </button>
          </div>
        ` : `
          <!-- Search and Tab Filters -->
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:16px; padding-bottom:12px; border-bottom:1px solid var(--border-color);">
            <!-- Status Tabs -->
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button class="btn btn-sm ${App.recurringFilterTab === 'all' ? 'btn-primary' : 'btn-outline'}" onclick="App.setRecurringTabFilter('all')" style="font-weight:700;">
                🌟 ${_txt("All Bills", "সকল বিল")} (${analyzedBills.length})
              </button>
              <button class="btn btn-sm ${App.recurringFilterTab === 'due' ? 'btn-danger' : 'btn-outline'}" onclick="App.setRecurringTabFilter('due')" style="font-weight:700; ${overdueCount > 0 ? 'color:var(--danger); border-color:var(--danger);' : ''}">
                🔴 ${_txt("Due & Overdue", "বকেয়া ও আজ প্রদেয়")} (${overdueCount})
              </button>
              <button class="btn btn-sm ${App.recurringFilterTab === 'upcoming' ? 'btn-primary' : 'btn-outline'}" onclick="App.setRecurringTabFilter('upcoming')" style="font-weight:700;">
                🟡 ${_txt("Upcoming", "আসন্ন")} (${upcomingCount})
              </button>
              <button class="btn btn-sm ${App.recurringFilterTab === 'paid' ? 'btn-success' : 'btn-outline'}" onclick="App.setRecurringTabFilter('paid')" style="font-weight:700;">
                🟢 ${_txt("Paid This Month", "পরিশোধিত")} (${paidCount})
              </button>
            </div>

            <!-- Search input -->
            <div style="width:240px; max-width:100%;">
              <input type="text" class="form-control" placeholder="🔍 ${_txt("Search bill, payee, category...", "বিল বা ক্যাটাগরি খুঁজুন...")}" value="${escapeAttr(App.recurringSearchQuery || '')}" oninput="App.handleRecurringSearch(this.value)" style="font-size:12.5px; padding:6px 10px;" />
            </div>
          </div>

          <!-- Desktop Table View -->
          <div class="responsive-desktop-table table-container">
            <table>
              <thead>
                <tr>
                  <th style="width:40px;">#</th>
                  <th>${_txt("Bill / Expense Name", "বিলের নাম ও পাওনাদার")}</th>
                  <th>${_txt("Category", "ক্যাটাগরি")}</th>
                  <th>${_txt("Schedule / Due Day", "প্রদেয় তারিখ / সময়")}</th>
                  <th style="text-align:right;">${_txt("Amount", "নির্ধারিত টাকা")}</th>
                  <th style="text-align:center;">${_txt("Current Status", "চলতি মাসের অবস্থা")}</th>
                  <th style="text-align:right; width:250px;">${_txt("Actions", "অ্যাকশন")}</th>
                </tr>
              </thead>
              <tbody>
                ${pagedBills.length === 0 ? `
                  <tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">${_txt("No bills match this filter.", "এই ফিল্টারে কোনো বিলের রেকর্ড পাওয়া যায়নি।")}</td></tr>
                ` : pagedBills.map((b, idx) => {
                  const freqText = b.freq === "Monthly" ? `প্রতি মাসের ${b.dueDay} তারিখ` : (b.freq === "Weekly" ? "সাপ্তাহিক" : (b.freq === "Daily" ? "দৈনিক" : "বাৎসরিক"));
                  return `
                    <tr style="${b.status === 'overdue' ? 'background:rgba(239, 68, 68, 0.04);' : (b.status === 'due_today' ? 'background:rgba(245, 158, 11, 0.04);' : '')}">
                      <td style="color:var(--text-muted); font-weight:600;">${recRowOffset + idx + 1}</td>
                      <td>
                        <div style="font-weight:700; color:var(--text-main); font-size:13.5px;">${b.title}</div>
                        ${b.payeeName ? `<div style="font-size:11.5px; color:var(--text-muted);">👤 ${_txt("Payee:", "প্রাপক:")} ${b.payeeName}</div>` : ''}
                      </td>
                      <td><span class="stat-badge bg-primary-lt c-primary">${escapeHtml(b.category || "General")}</span></td>
                      <td>
                        <div style="font-weight:600; font-size:12.5px;">📅 ${freqText}</div>
                        <div style="font-size:11px; color:var(--text-muted);">${b.paymentMethod || "Cash"}</div>
                      </td>
                      <td style="text-align:right; font-weight:700; color:var(--text-main); font-size:14.5px;">${formatMoney(b.amount)}</td>
                      <td style="text-align:center;">
                        ${b.statusBadge}
                      </td>
                      <td style="text-align:right;">
                        <div style="display:flex; justify-content:flex-end; gap:6px; align-items:center;">
                          ${!b.isPaused && !b.isPaid ? `
                            <button class="btn btn-xs btn-primary" style="font-weight:700; padding:5px 10px; background:var(--success); border-color:var(--success); color:#fff;" onclick="App.openPayRecurringBillModal('${b.id}')">
                              💳 ${_txt("Pay Now", "পরিশোধ করুন")}
                            </button>
                          ` : (!b.isPaused && b.isPaid ? `
                            <button class="btn btn-xs btn-outline" style="font-weight:700; color:var(--text-muted);" title="${_txt('Reset status to unpaid', 'রিসেট করে বকেয়া করুন')}" onclick="App.resetRecurringBillStatus('${b.id}')">
                              🔄 ${_txt("Reset", "রিসেট")}
                            </button>
                          ` : '')}
                          <button class="btn btn-xs btn-outline" title="${b.isPaused ? _txt('Resume Bill', 'পুনরায় চালু করুন') : _txt('Pause Bill', 'সাময়িক স্থগিত করুন')}" onclick="App.toggleRecurringTemplatePause('${b.id}')">
                            ${b.isPaused ? '▶️' : '⏸️'}
                          </button>
                          <button class="btn btn-xs btn-outline" title="${_txt('Payment History', 'পেমেন্ট ইতিহাস')}" onclick="App.openRecurringBillHistoryModal('${b.id}')">
                            📜
                          </button>
                          <button class="btn btn-xs btn-outline" title="${_txt('Edit', 'এডিট')}" onclick="App.openAddRecurringTemplateModal('${b.id}')">
                            ✏️
                          </button>
                          <button class="btn btn-xs btn-outline c-danger" title="${_txt('Delete', 'মুছুন')}" onclick="App.deleteRecurringTemplate('${b.id}')">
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

          <!-- Mobile Cards View -->
          <div class="responsive-mobile-list" style="margin-top:10px;">
            ${pagedBills.map(b => {
              const freqText = b.freq === "Monthly" ? `প্রতি মাসের ${b.dueDay} তারিখ` : (b.freq === "Weekly" ? "সাপ্তাহিক" : (b.freq === "Daily" ? "দৈনিক" : "বাৎসরিক"));
              return `
                <div class="app-mobile-card" style="cursor:default; opacity:${b.isPaused ? '0.72' : '1'}; border-left:4px solid ${b.isPaused ? 'var(--border-color)' : (b.isPaid ? 'var(--success)' : (b.status === 'overdue' ? 'var(--danger)' : (b.status === 'due_today' ? 'var(--warning)' : 'var(--primary)')))};">
                  <div class="amc-header">
                    <div class="amc-header-left">
                      <div class="amc-icon" style="color:${b.isPaused ? 'var(--text-muted)' : (b.isPaid ? 'var(--success)' : (b.status === 'overdue' ? 'var(--danger)' : 'var(--primary)'))};">
                        ${b.isPaused ? '⏸️' : (b.isPaid ? '✅' : (b.status === 'overdue' ? '⚠️' : '📅'))}
                      </div>
                      <div class="amc-title-box">
                        <div class="amc-title" style="font-weight:700;">${b.title}</div>
                        <div class="amc-subtitle">
                          <span class="stat-badge bg-primary-lt c-primary">${escapeHtml(b.category)}</span>
                          <span>•</span>
                          <span>${freqText}</span>
                          ${b.payeeName ? `<span>• 👤 ${b.payeeName}</span>` : ''}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="amc-body">
                    <div class="amc-amount-box">
                      <div class="amc-main-amount" style="color:var(--text-main); font-weight:700;">${formatMoney(b.amount)}</div>
                      <div style="margin-top:4px;">${b.statusBadge}</div>
                    </div>
                    <div class="amc-badges" style="display:flex; gap:6px; flex-wrap:wrap; justify-content:flex-end;">
                      ${!b.isPaused && !b.isPaid ? `
                        <button class="btn btn-xs btn-primary" style="font-weight:700; background:var(--success); border-color:var(--success);" onclick="App.openPayRecurringBillModal('${b.id}')">
                          💳 ${_txt("Pay Now", "পরিশোধ করুন")}
                        </button>
                      ` : (!b.isPaused && b.isPaid ? `
                        <button class="btn btn-xs btn-outline" onclick="App.resetRecurringBillStatus('${b.id}')">
                          🔄
                        </button>
                      ` : '')}
                      <button class="btn btn-xs btn-outline" title="${b.isPaused ? _txt('Resume', 'চালু') : _txt('Pause', 'স্থগিত')}" onclick="App.toggleRecurringTemplatePause('${b.id}')">
                        ${b.isPaused ? '▶️' : '⏸️'}
                      </button>
                      <button class="btn btn-xs btn-outline" onclick="App.openRecurringBillHistoryModal('${b.id}')">
                        📜
                      </button>
                      <button class="btn btn-xs btn-outline" onclick="App.openAddRecurringTemplateModal('${b.id}')">
                        ✏️
                      </button>
                      <button class="btn btn-xs btn-outline c-danger" onclick="App.deleteRecurringTemplate('${b.id}')">
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
          <div style="margin-top:12px;">${recurringPaginationHtml}</div>
        `}
      </div>
    `);
  }

  // VIEW: SMART RECYCLE BIN (স্মার্ট রিসাইকেল বিন)
  async function renderRecycleBin(container) {
    if (!container) container = document.getElementById("viewContainer");
    if (!container) return;

    // Automatic purge check
    try {
      await App.cleanupExpiredRecycleBinItems();
    } catch(e) {}

    const rawItems = (await dbGetAll("recycleBin")) || [];
    // Deduplicate items by originalStore + originalId to guarantee no record is shown twice
    const seenMap = new Map();
    const uniqueBinItems = [];
    for (const item of rawItems) {
      const dedupKey = (item.originalStore || "") + "::" + String(item.originalId || item.id);
      if (!seenMap.has(dedupKey)) {
        seenMap.set(dedupKey, item);
        uniqueBinItems.push(item);
      } else {
        // Automatically cleanup duplicate record from DB in background
        try { dbDelete("recycleBin", item.id); } catch(e) {}
      }
    }
    // Sort descending by deletedAt
    const binItems = uniqueBinItems.sort((a, b) => new Date(b.deletedAt || 0) - new Date(a.deletedAt || 0));

    // Calculate countdowns and categories
    const now = Date.now();
    const processedItems = binItems.map(item => {
      const delTime = new Date(item.deletedAt || Date.now()).getTime();
      const expTime = item.expiresAt ? new Date(item.expiresAt).getTime() : (delTime + 30 * 24 * 60 * 60 * 1000);
      const daysLeft = Math.max(0, Math.ceil((expTime - now) / (1000 * 60 * 60 * 24)));
      return {
        ...item,
        daysLeft
      };
    });

    const activeTab = (window.App && window.App.recycleBinFilterTab) || "all";
    const searchQuery = (App.recycleBinSearchQuery || "").trim().toLowerCase();

    // Grouping helper
    function getItemCategoryGroup(storeName) {
      if (["products", "damageWriteOffs"].includes(storeName)) return "products";
      if (["expenses", "income", "capital", "customerPayments", "supplierPayments", "bankAccounts", "bankTransactions", "vat_ledger", "staffPayroll", "staffLoans", "chequeRegister", "fixedAssets"].includes(storeName)) return "finance";
      if (["customers", "suppliers", "users", "staffLeaves"].includes(storeName)) return "parties";
      if (["invoices", "sales", "purchases", "salesReturns", "purchaseReturns", "quotations", "purchaseOrders", "warrantyClaims"].includes(storeName)) return "invoices";
      return "others";
    }

    const counts = {
      all: processedItems.length,
      products: processedItems.filter(i => getItemCategoryGroup(i.originalStore) === "products").length,
      finance: processedItems.filter(i => getItemCategoryGroup(i.originalStore) === "finance").length,
      parties: processedItems.filter(i => getItemCategoryGroup(i.originalStore) === "parties").length,
      invoices: processedItems.filter(i => getItemCategoryGroup(i.originalStore) === "invoices").length,
      others: processedItems.filter(i => getItemCategoryGroup(i.originalStore) === "others").length,
      expiringSoon: processedItems.filter(i => i.daysLeft <= 7).length
    };

    // Filter by tab
    let filtered = processedItems;
    if (activeTab !== "all") {
      filtered = filtered.filter(i => getItemCategoryGroup(i.originalStore) === activeTab);
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(i => {
        const t = (i.title || "").toLowerCase();
        const s = (i.summary || "").toLowerCase();
        const store = (i.originalStore || "").toLowerCase();
        const id = (i.originalId || "").toLowerCase();
        return t.includes(searchQuery) || s.includes(searchQuery) || store.includes(searchQuery) || id.includes(searchQuery);
      });
    }

    const totalFilteredCount = filtered.length;
    const itemsPerPage = getItemsPerPage("recycle_bin");
    const currentPage = getActivePage("recycle_bin");
    const totalPages = Math.ceil(totalFilteredCount / itemsPerPage);
    const activePage = (currentPage > totalPages && totalPages > 0) ? totalPages : currentPage;
    if (activePage !== currentPage) {
      setActivePage("recycle_bin", activePage);
    }
    const paginatedBinItems = filtered.slice((activePage - 1) * itemsPerPage, activePage * itemsPerPage);

    window.App._paginationCallbacks["recycle_bin"] = () => {
      renderRecycleBin(document.getElementById("viewContainer"));
    };

    window.App.safeSetHtml(container, `
      <div style="max-width:1280px; margin:0 auto; padding-bottom:30px;">
        <!-- Header -->
        <div class="card" style="margin-bottom:16px;">
          <div class="card-header" style="border-bottom:none; margin-bottom:0; padding-bottom:0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
            <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
              <button type="button" class="btn btn-outline btn-sm" onclick="App.goBack('dashboard')" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; height:36px; padding:0 12px; border-radius:8px;" title="${_txt('Back to previous page', 'পূর্ববর্তী পেজে ফিরে যান')}">
                <span>⬅️</span> <span>${_txt("Back", "পেছনে")}</span>
              </button>
              <div>
                <h2 class="card-title" style="font-size:18px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin:0;">
                  <span>🗑️</span>
                  <span>${_txt("Smart Recycle Bin", "স্মার্ট রিসাইকেল বিন")}</span>
                  <span class="stat-badge bg-primary-lt c-primary" style="font-size: 12px; font-weight: 700;">(${filtered.length})</span>
                </h2>
                <div style="font-size:12.5px; color:var(--text-muted); margin-top:3px;">
                  ${_txt(
                    "Safely restore accidentally deleted records or let them auto-purge after 30 days.",
                    "ভুলবশত মুছে ফেলা ডাটা ৩০ দিনের মধ্যে যে কোনো সময় রিস্টোর (পুনরুদ্ধার) করুন।"
                  )}
                </div>
              </div>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="btn btn-outline" onclick="App.restoreAllFromRecycleBin()" ${binItems.length === 0 ? "disabled" : ""}>
                <span>↩️</span>
                <span>${_txt("Restore All", "সব রিস্টোর করুন")}</span>
              </button>
              <button class="btn btn-outline c-danger" onclick="App.emptyRecycleBin()" ${binItems.length === 0 ? "disabled" : ""}>
                <span>🗑️</span>
                <span>${_txt("Empty Bin", "রিসাইকেল বিন খালি করুন")}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- KPI Metrics -->
        <div class="grid-3" style="margin-bottom:16px;">
          <div class="stat-card" style="border-left:4px solid var(--primary);">
            <div class="stat-label">
              <span>${_txt("Total in Bin", "মোট ট্র্যাশ আইটেম")}</span>
              <span>🗑️</span>
            </div>
            <div class="stat-val" style="color:var(--primary);">${binItems.length} ${_txt("items", "টি")}</div>
            <div class="stat-sub">${_txt("Total stored records across all modules", "সকল খাতা ও মডিউল মিলিয়ে সংরক্ষিত")}</div>
          </div>

          <div class="stat-card" style="border-left:4px solid ${counts.expiringSoon > 0 ? 'var(--danger)' : 'var(--warning)'};">
            <div class="stat-label">
              <span>${_txt("Expiring Soon (≤ 7 days)", "শীঘ্রই বিলুপ্ত হবে (≤ ৭ দিন)")}</span>
              <span>⏳</span>
            </div>
            <div class="stat-val" style="color:${counts.expiringSoon > 0 ? 'var(--danger)' : 'var(--warning)'};">${counts.expiringSoon} ${_txt("items", "টি")}</div>
            <div class="stat-sub">${_txt("Auto-purged after 30 days retention", "৩০ দিন পূর্ণ হলে নিজ থেকেই ক্লিনআপ হবে")}</div>
          </div>

          <div class="stat-card" style="border-left:4px solid var(--success);">
            <div class="stat-label">
              <span>${_txt("Protection Status", "নিরাপত্তা স্ট্যাটাস")}</span>
              <span>🛡️</span>
            </div>
            <div class="stat-val" style="color:var(--success); font-size:16px; margin-top:2px;">
              ${_txt("Active Protection", "সক্রিয় ডাটা সুরক্ষা")}
            </div>
            <div class="stat-sub">${_txt("30-day safety retention active", "অনিচ্ছাকৃত মুছে যাওয়া রোধে ৩০ দিনের ব্যাকআপ")}</div>
          </div>
        </div>

        <!-- Filter & Search Card -->
        <div class="card" style="margin-bottom:16px;">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px;">
            <!-- Tabs -->
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button class="btn btn-sm ${activeTab === 'all' ? 'btn-primary' : 'btn-outline'}" onclick="App.setRecycleBinTabFilter('all')">
                ${_txt("All", "সবগুলো")} (${counts.all})
              </button>
              <button class="btn btn-sm ${activeTab === 'products' ? 'btn-primary' : 'btn-outline'}" onclick="App.setRecycleBinTabFilter('products')">
                🛍️ ${_txt("Products", "পণ্য")} (${counts.products})
              </button>
              <button class="btn btn-sm ${activeTab === 'finance' ? 'btn-primary' : 'btn-outline'}" onclick="App.setRecycleBinTabFilter('finance')">
                💰 ${_txt("Finance", "খরচ ও আয়")} (${counts.finance})
              </button>
              <button class="btn btn-sm ${activeTab === 'parties' ? 'btn-primary' : 'btn-outline'}" onclick="App.setRecycleBinTabFilter('parties')">
                👥 ${_txt("Parties", "কাস্টমার ও মহাজন")} (${counts.parties})
              </button>
              <button class="btn btn-sm ${activeTab === 'invoices' ? 'btn-primary' : 'btn-outline'}" onclick="App.setRecycleBinTabFilter('invoices')">
                🧾 ${_txt("Invoices & Bills", "চালান ও বিল")} (${counts.invoices})
              </button>
              <button class="btn btn-sm ${activeTab === 'others' ? 'btn-primary' : 'btn-outline'}" onclick="App.setRecycleBinTabFilter('others')">
                📦 ${_txt("Others", "অন্যান্য")} (${counts.others})
              </button>
            </div>

            <!-- Search input -->
            <div style="position:relative; min-width:240px; flex:1; max-width:340px;">
              <input 
                type="text" 
                class="form-control" 
                style="padding-left:32px; font-size:12.5px; height:36px;" 
                placeholder="${_txt('Search deleted records...', 'মুছে ফেলা আইটেম খুঁজুন...')}" 
                value="${escapeHtml(searchQuery)}"
                oninput="App.handleRecycleBinSearch(this.value)"
              >
              <span style="position:absolute; left:10px; top:8px; color:var(--text-muted); pointer-events:none;">🔍</span>
              ${searchQuery ? `
                <button class="icon-btn" style="position:absolute; right:6px; top:6px; width:24px; height:24px; min-width:24px;" onclick="App.handleRecycleBinSearch('')">✕</button>
              ` : ''}
            </div>
          </div>
        </div>

        <!-- Records List -->
        <div class="card">
          ${filtered.length === 0 ? `
            <div style="text-align:center; padding:48px 16px;">
              <div style="font-size:44px; margin-bottom:12px;">🎉</div>
              <h3 style="font-size:16px; font-weight:700; margin-bottom:6px; color:var(--text-main);">
                ${searchQuery ? _txt("No matching trash records found", "খুঁজে পাওয়া যায়নি") : _txt("Recycle Bin is Clean", "রিসাইকেল বিন সম্পূর্ণ পরিষ্কার")}
              </h3>
              <p style="font-size:13px; color:var(--text-muted); max-width:400px; margin:0 auto;">
                ${searchQuery ? _txt("Try changing your search keywords or active filter tab.", "অনুগ্রহ করে অন্য শব্দ দিয়ে খুঁজে দেখুন।") : _txt("No deleted items currently in the recycle bin. Your store records are clean and safe.", "কোনো মুছে ফেলা রেকর্ড বর্তমানে বিনে নেই।")}
              </p>
            </div>
          ` : `
            <!-- Desktop Table View -->
            <div class="table-responsive hide-on-mobile">
              <table class="table" style="width:100%;">
                <thead>
                  <tr>
                    <th style="width:40px; text-align:center;">#</th>
                    <th>${_txt("Item / Record", "আইটেম / রেকর্ডের শিরোনাম")}</th>
                    <th style="width:160px;">${_txt("Category / Type", "ধরন / খাতা")}</th>
                    <th style="width:160px;">${_txt("Deleted Date", "মুছে ফেলার সময়")}</th>
                    <th style="width:130px; text-align:center;">${_txt("Auto-Purge", "অবশিষ্ট সময়")}</th>
                    <th style="width:180px; text-align:right;">${_txt("Actions", "অ্যাকশন")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${paginatedBinItems.map((item, idx) => {
                    const typeInfo = App.getRecycleBinTypeInfo(item.originalStore, item.itemType);
                    const daysLeft = item.daysLeft !== undefined ? item.daysLeft : 30;
                    return `
                      <tr>
                        <td style="text-align:center; color:var(--text-muted); font-size:12px;">${idx + 1}</td>
                        <td>
                          <div style="font-weight:700; font-size:13.5px; color:var(--text-main); display:flex; align-items:center; gap:6px;">
                            <span>${typeInfo.icon}</span>
                            <span>${escapeHtml(item.title || item.id)}</span>
                          </div>
                          ${item.summary ? `
                            <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
                              ${escapeHtml(item.summary)}
                            </div>
                          ` : ''}
                        </td>
                        <td>
                          <span class="stat-badge ${typeInfo.badgeClass}" style="font-size:11px; font-weight:700;">
                            ${typeInfo.label}
                          </span>
                        </td>
                        <td style="font-size:12px; color:var(--text-muted);">
                          <div>${formatDate(item.deletedAt)}</div>
                          <div style="font-size:10.5px; color:var(--text-muted);">${formatTime(item.deletedAt)}</div>
                        </td>
                        <td style="text-align:center;">
                          <span class="stat-badge ${daysLeft <= 7 ? 'bg-danger-lt c-danger' : 'bg-info-lt c-info'}" style="font-size:11px; font-weight:700;">
                            ${_txt(`⏳ ${daysLeft}d left`, `${_txt(`⏳ ${daysLeft}d`, `⏳ ${daysLeft} দিন`)} বাকি`)}
                          </span>
                        </td>
                        <td style="text-align:right;">
                          <div style="display:flex; justify-content:flex-end; gap:6px;">
                            <button type="button" class="btn btn-xs btn-primary bin-action-btn" data-action="restore" data-id="${item.id}" onclick="event.stopPropagation(); App.restoreFromRecycleBin('${item.id}')" title="${_txt('Restore', 'রিস্টোর করুন')}">
                              <span>↩️</span>
                              <span>${_txt("Restore", "রিস্টোর")}</span>
                            </button>
                            <button type="button" class="btn btn-xs btn-outline bin-action-btn" data-action="view" data-id="${item.id}" onclick="event.stopPropagation(); App.viewBinItemDetails('${item.id}')" title="${_txt('Preview JSON', 'বিবরণ দেখুন')}">
                              <span>👁️</span>
                            </button>
                            <button type="button" class="btn btn-xs btn-outline c-danger bin-action-btn" data-action="delete" data-id="${item.id}" onclick="event.stopPropagation(); App.permanentlyDeleteFromBin('${item.id}')" title="${_txt('Delete Forever', 'স্থায়ীভাবে মুছুন')}">
                              <span>✕</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>

            <!-- Mobile Cards View -->
            <div class="show-on-mobile" style="flex-direction:column; gap:12px; width:100%;">
              ${paginatedBinItems.map(item => {
                const typeInfo = App.getRecycleBinTypeInfo(item.originalStore, item.itemType);
                const daysLeft = item.daysLeft !== undefined ? item.daysLeft : 30;
                return `
                  <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:8px; padding:12px;">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:6px; gap:8px;">
                      <div style="font-weight:700; font-size:13.5px; color:var(--text-main); display:flex; align-items:center; gap:6px;">
                        <span>${typeInfo.icon}</span>
                        <span>${escapeHtml(item.title || item.id)}</span>
                      </div>
                      <span class="stat-badge ${daysLeft <= 7 ? 'bg-danger-lt c-danger' : 'bg-info-lt c-info'}" style="font-size:10px; font-weight:700; white-space:nowrap;">
                        ${_txt(`⏳ ${daysLeft}d`, `⏳ ${daysLeft} দিন`)}
                      </span>
                    </div>

                    ${item.summary ? `
                      <div style="font-size:12px; color:var(--text-muted); margin-bottom:8px;">
                        ${escapeHtml(item.summary)}
                      </div>
                    ` : ''}

                    <div style="display:flex; justify-content:space-between; align-items:center; font-size:11.5px; color:var(--text-muted); margin-bottom:10px; padding-bottom:8px; border-bottom:1px dashed var(--border-color);">
                      <span class="stat-badge ${typeInfo.badgeClass}" style="font-size:10.5px;">${typeInfo.label}</span>
                      <span>${formatDate(item.deletedAt)}</span>
                    </div>

                    <div style="display:flex; gap:6px;">
                      <button type="button" class="btn btn-sm btn-primary bin-action-btn" data-action="restore" data-id="${item.id}" onclick="event.stopPropagation(); App.restoreFromRecycleBin('${item.id}')" style="flex:2;">
                        ↩️ ${_txt("Restore", "রিস্টোর করুন")}
                      </button>
                      <button type="button" class="btn btn-sm btn-outline bin-action-btn" data-action="view" data-id="${item.id}" onclick="event.stopPropagation(); App.viewBinItemDetails('${item.id}')" style="flex:1;">
                        👁️ ${_txt("View", "বিবরণ")}
                      </button>
                      <button type="button" class="btn btn-sm btn-outline c-danger bin-action-btn" data-action="delete" data-id="${item.id}" onclick="event.stopPropagation(); App.permanentlyDeleteFromBin('${item.id}')">
                        ❌
                      </button>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          `}
          ${filtered.length > 0 ? `
            <div style="display:flex; justify-content:center; margin-top:16px; margin-bottom:8px;">
              <span id="recycleBinPaginationContainer">${renderPagination("recycle_bin", filtered.length)}</span>
            </div>
          ` : ''}
        </div>
      </div>
    `);
  }


  // APPLICATION CORE & STATE CONTROLLER
