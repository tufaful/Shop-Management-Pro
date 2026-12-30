/* Shop Management Pro — Module 08: App Core Controller, RBAC/2FA, Business Modes, Multi-Select Engine, First-Run Setup & POS/Due Handlers */
  window.App = Object.assign(window.App || {}, {
    // LIVE LOCK SCREEN DIGITAL CLOCK
    startLockClock() {
      this.stopLockClock();
      const updateClock = () => {
        const timeDigitsEl = document.getElementById("liveLockClockDigits");
        const timeAmpmEl = document.getElementById("liveLockClockAmpm");
        const dateEl = document.getElementById("liveLockClockDate");
        if (!timeDigitsEl && !dateEl) return;
        
        const now = new Date();
        const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
        
        // Time calculations
        let hours = now.getHours();
        const mins = String(now.getMinutes()).padStart(2, '0');
        const secs = String(now.getSeconds()).padStart(2, '0');
        const isPm = hours >= 12;
        const ampmText = isPm ? (isBn ? 'অপরাহ্ন' : 'PM') : (isBn ? 'পূর্বাহ্ন' : 'AM');
        hours = hours % 12 || 12;
        const rawDigits = `${String(hours).padStart(2, '0')}:${mins}:${secs}`;
        const formattedDigits = isBn && typeof formatBnNumber === "function" ? formatBnNumber(rawDigits) : rawDigits;
        
        // Date formatting
        let dateStr = "";
        try {
          dateStr = now.toLocaleDateString(isBn ? 'bn-BD' : 'en-US', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          });
        } catch (e) {
          dateStr = now.toDateString();
        }

        if (timeDigitsEl) timeDigitsEl.textContent = formattedDigits;
        if (timeAmpmEl) timeAmpmEl.textContent = ampmText;
        if (dateEl) dateEl.textContent = dateStr;
      };

      updateClock();
      this._lockClockInterval = setInterval(updateClock, 1000);
    },

    stopLockClock() {
      if (this._lockClockInterval) {
        clearInterval(this._lockClockInterval);
        this._lockClockInterval = null;
      }
    },

    // CAPSLOCK DETECTION
    handleLockInputKey(e) {
      const capsBadge = document.getElementById("lockCapsLockBadge");
      if (capsBadge && e && typeof e.getModifierState === "function") {
        const isCaps = e.getModifierState("CapsLock");
        capsBadge.style.display = isCaps ? "inline-flex" : "none";
      }
    },

    // SHOW/HIDE PASSWORD TOGGLE
    toggleLockPassVisibility() {
      const inp = document.getElementById("lockScreenPasswordInput");
      const iconSpan = document.getElementById("lockPassEyeIcon");
      const btn = document.getElementById("lockPassToggleBtn");
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      
      if (inp) {
        const isCurrentlyPassword = inp.type === "password";
        inp.type = isCurrentlyPassword ? "text" : "password";
        
        if (iconSpan) {
          iconSpan.innerHTML = isCurrentlyPassword 
            ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`
            : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
        }
        
        if (btn) {
          btn.title = isCurrentlyPassword 
            ? (isBn ? 'পাসওয়ার্ড লুকান' : 'Hide Password')
            : (isBn ? 'পাসওয়ার্ড দেখুন' : 'Show Password');
          btn.style.color = isCurrentlyPassword ? "var(--primary)" : "var(--text-muted)";
        }
        
        try { inp.focus(); } catch (e) {}
      }
    },

    async openExpiredProductsModal() {
      const products = await dbGetAll("products");
      const today = new Date().toISOString().split("T")[0];
      const expired = products.filter(p => p.expiryDate && p.expiryDate < today);
      const expiringSoon = products.filter(p => {
        if (!p.expiryDate || p.expiryDate < today) return false;
        const diffDays = (new Date(p.expiryDate) - new Date()) / (1000 * 3600 * 24);
        return diffDays <= 30;
      });

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700; color:var(--danger);">🛑 ${_txt("Expired & Expiring Soon Products", "মেয়াদোত্তীর্ণ ও মেয়াদ আসন্ন পণ্যের তালিকা")}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="display:flex; gap:10px; margin-bottom:12px;">
            <div style="flex:1; background:var(--danger-lt); padding:10px; border-radius:8px; border:1px solid var(--danger); text-align:center;">
              <div style="font-size:11px; color:var(--danger); font-weight:700;">${_txt("Expired Products", "মেয়াদোত্তীর্ণ পণ্য")}</div>
              <div style="font-size:18px; font-weight:700; color:var(--danger);">${expired.length} ${_txt("items", "টি")}</div>
            </div>
            <div style="flex:1; background:var(--warning-lt); padding:10px; border-radius:8px; border:1px solid var(--warning); text-align:center;">
              <div style="font-size:11px; color:var(--warning); font-weight:700;">${_txt("Expiring within 30 days", "৩০ দিনের মধ্যে মেয়াদ শেষ")}</div>
              <div style="font-size:18px; font-weight:700; color:var(--warning);">${expiringSoon.length} ${_txt("items", "টি")}</div>
            </div>
          </div>

          <h4 style="font-size:13px; font-weight:700; margin-bottom:6px; color:var(--danger);">🛑 ${_txt("Expired Products", "মেয়াদোত্তীর্ণ পণ্যসমূহ")} (${expired.length}):</h4>
          ${expired.length === 0 ? `<p style="font-size:12px; color:var(--text-muted); margin-bottom:12px;">✓ ${_txt("No expired products found.", "কোনো মেয়াদোত্তীর্ণ পণ্য নেই।")}</p>` : `
            <div style="max-height:160px; overflow-y:auto; border:1px solid var(--border-color); border-radius:6px; margin-bottom:12px;">
              <table style="width:100%; font-size:12px;">
                <thead style="background:var(--bg-surface-alt);">
                  <tr><th style="padding:6px; text-align:left;">${_txt("Product", "পণ্য")}</th><th style="padding:6px; text-align:center;">${_txt("Expiry", "মেয়াদ")}</th><th style="padding:6px; text-align:right;">${_txt("Stock", "স্টক")}</th></tr>
                </thead>
                <tbody>
                  ${expired.map(p => `
                    <tr style="border-bottom:1px solid var(--border-color);">
                      <td style="padding:6px; font-weight:700;">${escapeHtml(p.name)}</td>
                      <td style="padding:6px; text-align:center; color:var(--danger); font-weight:700;">${p.expiryDate}</td>
                      <td style="padding:6px; text-align:right;">${p.currentStock || 0} ${p.unit || ""}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          `}

          <h4 style="font-size:13px; font-weight:700; margin-bottom:6px; color:var(--warning);">⚠️ ${_txt("Expiring Soon", "শিগগিরই মেয়াদ শেষ হবে")} (${expiringSoon.length}):</h4>
          ${expiringSoon.length === 0 ? `<p style="font-size:12px; color:var(--text-muted);">✓ ${_txt("No products expiring in next 30 days.", "আগামী ৩০ দিনে কোনো পণ্যের মেয়াদ শেষ হচ্ছে না।")}</p>` : `
            <div style="max-height:160px; overflow-y:auto; border:1px solid var(--border-color); border-radius:6px;">
              <table style="width:100%; font-size:12px;">
                <thead style="background:var(--bg-surface-alt);">
                  <tr><th style="padding:6px; text-align:left;">${_txt("Product", "পণ্য")}</th><th style="padding:6px; text-align:center;">${_txt("Expiry", "মেয়াদ")}</th><th style="padding:6px; text-align:right;">${_txt("Stock", "স্টক")}</th></tr>
                </thead>
                <tbody>
                  ${expiringSoon.map(p => `
                    <tr style="border-bottom:1px solid var(--border-color);">
                      <td style="padding:6px; font-weight:700;">${escapeHtml(p.name)}</td>
                      <td style="padding:6px; text-align:center; color:var(--warning); font-weight:700;">${p.expiryDate}</td>
                      <td style="padding:6px; text-align:right;">${p.currentStock || 0} ${p.unit || ""}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          `}
          <button class="btn btn-outline btn-block" style="margin-top:14px;" onclick="App.closeModal()">বন্ধ করুন</button>
        </div>
      `;
      this.openModal(html);
    },
    async refreshStorageHealthUI() {
      const info = await this.getStorageHealthInfo();
      const usedEl = document.getElementById("storageUsedText");
      const quotaEl = document.getElementById("storageQuotaText");
      const percentEl = document.getElementById("storagePercentText");
      const barEl = document.getElementById("storageProgressBar");
      if (usedEl) usedEl.textContent = info.usageMb + " MB";
      if (quotaEl) quotaEl.textContent = (parseFloat(info.quotaMb) > 1000 ? (parseFloat(info.quotaMb) / 1024).toFixed(1) + " GB" : info.quotaMb + " MB");
      if (percentEl) percentEl.textContent = _txt("Memory Used: ", "মেমোরি ব্যবহৃত: ") + info.usageMb + " MB (" + info.percent + "%)";
      if (barEl) barEl.style.width = Math.max(2, Math.min(100, parseFloat(info.percent))) + "%";
    },
    async getStorageHealthInfo() {
      if (navigator.storage && navigator.storage.estimate) {
        try {
          const { usage, quota } = await navigator.storage.estimate();
          const usageMb = (usage / (1024 * 1024)).toFixed(2);
          const quotaMb = (quota / (1024 * 1024)).toFixed(0);
          const percent = ((usage / quota) * 100).toFixed(2);
          return { usageMb, quotaMb, percent, healthy: true };
        } catch(e) {}
      }
      return { usageMb: "1.5", quotaMb: "50000", percent: "0.01", healthy: true };
    },
    saveFocusAndSelection() {
      const el = document.activeElement;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) {
        this._focusState = {
          id: el.id,
          name: el.name,
          class: el.className,
          placeholder: el.placeholder,
          selectionStart: el.selectionStart,
          selectionEnd: el.selectionEnd,
          value: el.value
        };
      } else {
        this._focusState = null;
      }
    },
    restoreFocusAndSelection() {
      if (!this._focusState) return;
      let el = null;
      if (this._focusState.id) {
        el = document.getElementById(this._focusState.id);
      }
      if (!el && this._focusState.placeholder) {
        el = Array.from(document.querySelectorAll("input, textarea")).find(
          input => input.placeholder === this._focusState.placeholder
        );
      }
      if (!el && this._focusState.class) {
        el = Array.from(document.querySelectorAll("input, textarea")).find(
          input => input.className === this._focusState.className
        );
      }
      if (el) {
        el.focus();
        try {
          if (this._focusState.selectionStart !== null && this._focusState.selectionEnd !== null) {
            el.setSelectionRange(this._focusState.selectionStart, this._focusState.selectionEnd);
          }
        } catch (e) {
          // ignore
        }
      }
      this._focusState = null;
    },
    _initialized: false,
    currentView: "dashboard",
    currentLang: "en",
    theme: "light",
    navHistory: [],
    isNavigatingBack: false,

    // Universal Navigation System Helpers
    getViewTitle(view) {
      const isBn = this.currentLang === "bn";
      const titles = {
        dashboard: isBn ? "ড্যাশবোর্ড" : "Dashboard",
        sales: isBn ? "পস বিক্রয়" : "Sales (POS)",
        products: isBn ? "পণ্য তালিকা" : "Products",
        stock_history: isBn ? "স্টক মুভমেন্ট ও হিস্ট্রি" : "Stock History",
        purchases: isBn ? "ক্রয় ব্যবস্থাপনা" : "Purchases",
        purchase_returns: isBn ? "ক্রয় ফেরত (রিটার্ন)" : "Purchase Returns",
        customers: isBn ? "কাস্টমার খতিয়ান" : "Customers",
        suppliers: isBn ? "সাপ্লায়ার হিসাব" : "Suppliers",
        due: isBn ? "বাকি খাতা ও সংগ্রহ" : "Due Ledger",
        cash_closing: isBn ? "দৈনিক ক্যাশ ক্লোজিং" : "Daily Cash Closing",
        reports: isBn ? "ব্যবসায়িক রিপোর্টস" : "Business Reports",
        inventory_valuation: isBn ? "ইনভেন্টরি স্টক মূল্যায়ন" : "Inventory Valuation",
        expiry: isBn ? "মেয়াদোত্তীর্ণ পণ্য ট্র্যাকার" : "Expiry Management",
        expenses: isBn ? "দোকানের খরচসমূহ" : "Expenses",
        income: isBn ? "অন্যান্য আয়সমূহ" : "Other Income",
        invoices: isBn ? "চালান ও ইনভয়েস তালিকা" : "Invoices List",
        sales_returns: isBn ? "বিক্রয় ফেরত (রিটার্ন)" : "Sales Returns",
        capital: isBn ? "মূলধন ও বিনিয়োগ হিসাব" : "Capital & Investment",
        batches: isBn ? "ব্যাচ ব্যবস্থাপনা" : "Batch Management",
        recurring: isBn ? "নিয়মিত বা রিকারিং লেনদেন" : "Recurring Transactions",
        recurring_transactions: isBn ? "নিয়মিত বা রিকারিং লেনদেন" : "Recurring Transactions",
        barcode: isBn ? "বারকোড জেনারেটর" : "Barcode Generator",
        categories: isBn ? "ক্যাটাগরি ব্যবস্থাপনা" : "Category Manager",
        units: isBn ? "পরিমাপের একক ব্যবস্থাপনা" : "Unit Manager",
        backup: isBn ? "ডাটা ব্যাকআপ ও রিস্টোর" : "Backup & Restore",
        recycle_bin: isBn ? "রিসাইকেল বিন ও ট্র্যাশ" : "Recycle Bin",
        recyclebin: isBn ? "রিসাইকেল বিন ও ট্র্যাশ" : "Recycle Bin",
        settings: isBn ? "দোকানের সেটিংস" : "Shop Settings",
        security: isBn ? "নিরাপত্তা ও সুরক্ষা কন্ট্রোল সেন্টার" : "Security & Protection",
        emi_ledger: isBn ? "কিস্তি ও EMI ট্র্যাকিং খাতা" : "Installment / EMI Ledger",
        deliveries: isBn ? "হোম ডেলিভারি ও কুরিয়ার ট্র্যাকিং" : "Home Delivery & Courier Tracking",
        smart_reorder: isBn ? "অটো পারচেজ অর্ডার ও শর্ট-লিস্ট" : "Smart Reorder / Short-List",
        warranty_lookup: isBn ? "সিরিয়াল/IMEI ও ওয়ারেন্টি যাচাই" : "Serial/IMEI & Warranty Lookup",
        thermal_printer: isBn ? "ডিরেক্ট USB/ব্লুটুথ থার্মাল প্রিন্টার" : "Direct USB/Bluetooth Thermal Printer",
        more: isBn ? "আরও অপশন ও মেনু" : "More Options"
      };
      return titles[view] || view;
    },

    goBack(fallback = "dashboard") {
      // 1. Close any open modal or overlay first
      const globalModal = document.getElementById("globalModal");
      if (globalModal && globalModal.classList.contains("active")) {
        this.closeModal();
        return;
      }
      const confirmOverlay = document.getElementById("confirmModalOverlay");
      if (confirmOverlay && confirmOverlay.classList.contains("active")) {
        confirmOverlay.classList.remove("active");
        return;
      }
      const printModal = document.getElementById("printReceiptModal");
      if (printModal && printModal.style.display !== "none") {
        printModal.style.display = "none";
        return;
      }

      // If we are currently on dashboard, back should trigger exit/toast confirmation
      if (this.currentView === "dashboard") {
        if (!this._exitToastShown) {
          this._exitToastShown = true;
          const isBn = this.currentLang === "bn";
          showToast(isBn ? "ড্যাশবোর্ড থেকে বের হতে আবার ব্যাক চাপুন" : "Press back again to exit", "warning", 2500);
          setTimeout(() => { this._exitToastShown = false; }, 2500);
        } else {
          try {
            window.close();
          } catch(e) {}
        }
        return;
      }

      // 2. If we have a navigation history stack, navigate back
      if (this.navHistory && this.navHistory.length > 0) {
        const prevView = this.navHistory.pop();
        this.isNavigatingBack = true;
        this.navigate(prevView, false);
        this.isNavigatingBack = false;
        return;
      }

      // 3. Fallback to specified view
      this.navigate(fallback || "dashboard", false);
    },

    renderPageHeader(opts = {}) {
      const isBn = this.currentLang === "bn";
      const title = opts.title || "";
      const icon = opts.icon || "";
      const subtitle = opts.subtitle || "";
      const badge = opts.badge || (opts.totalCount !== undefined ? `<span class="stat-badge bg-primary-lt c-primary" style="font-size:12px; font-weight:700;">(${isBn ? String(opts.totalCount).replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[d]) : opts.totalCount})</span>` : "");
      const showBack = opts.showBack !== false;
      const backLabel = opts.backLabel || (isBn ? "পেছনে ফিরুন" : "Back");
      const fallback = opts.fallback || "dashboard";
      let actionsHtml = opts.actionsHtml || "";

      // Universal Auto-Print Button Helper
      if (opts.enablePrint || opts.onPrint || opts.printTableSelector) {
        const safePrintTitle = (title || "Document").replace(/'/g, "\\'");
        const printOnClick = typeof opts.onPrint === "string"
          ? opts.onPrint
          : `App.printTable('${opts.printTableSelector || "table"}', '${safePrintTitle}')`;
        const printBtn = `
          <button type="button" class="btn btn-outline btn-sm no-print" onclick="${printOnClick}" style="display:inline-flex; align-items:center; gap:6px; font-weight:600;" title="${isBn ? 'প্রিন্ট বা প্রিভিউ দেখুন' : 'Print / View Preview'}">
            ${typeof window.smpIcon === "function" ? window.smpIcon("printer", 14) : ""}
            <span>${isBn ? 'প্রিন্ট' : 'Print'}</span>
          </button>
        `;
        actionsHtml = printBtn + actionsHtml;
      }

      // Universal Auto-Export Button Helper
      if (opts.enableExport || opts.onExport || opts.exportTableSelector) {
        const exportOnClick = typeof opts.onExport === "string" ? opts.onExport : (opts.exportTableSelector ? `App.exportTableToCSV('${opts.exportTableSelector}', '${(opts.exportFilename || title || 'export').replace(/'/g, "\\'")}')` : `App.exportTableToCSV('table', '${(opts.exportFilename || title || 'export').replace(/'/g, "\\'")}')`);
        const exportBtn = `
          <button type="button" class="btn btn-outline btn-sm no-print" onclick="${exportOnClick}" style="display:inline-flex; align-items:center; gap:6px; font-weight:600;" title="${isBn ? 'CSV/Excel ফাইল এক্সপোর্ট করুন' : 'Export to CSV / Excel'}">
            ${typeof window.smpIcon === "function" ? window.smpIcon("download", 14) : ""}
            <span>${isBn ? 'এক্সপোর্ট' : 'Export'}</span>
          </button>
        `;
        actionsHtml = exportBtn + actionsHtml;
      }

      // Breadcrumbs generation
      let breadcrumbsHtml = "";
      if (Array.isArray(opts.breadcrumbs) && opts.breadcrumbs.length > 0) {
        breadcrumbsHtml = `
          <div class="header-breadcrumbs no-print" style="display:flex; align-items:center; gap:5px; font-size:11.5px; color:var(--text-muted); margin-bottom:3px;">
            ${opts.breadcrumbs.map((b, idx) => {
              const isLast = idx === opts.breadcrumbs.length - 1;
              if (isLast) {
                return `<span style="font-weight:700; color:var(--text-main);">${b.label}</span>`;
              }
              const clickAction = b.view ? `onclick="App.navigate('${b.view}')" style="cursor:pointer; color:var(--primary); text-decoration:underline;"` : '';
              return `<span ${clickAction}>${b.label}</span> <span style="opacity:0.5;">/</span>`;
            }).join("")}
          </div>
        `;
      }

      return `
        <div class="universal-page-header card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:14px;">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            ${showBack ? `
              <button type="button" class="btn btn-outline btn-sm universal-back-btn no-print" onclick="App.goBack('${fallback}')" style="display:inline-flex; align-items:center; gap:6px; font-weight:700; height:36px; padding:0 12px; border-radius:8px;" title="${isBn ? 'পূর্ববর্তী পেজে ফিরে যান' : 'Go back to previous page'}">
                <span style="font-size:14px;">⬅️</span>
                <span style="font-size:12.5px;">${backLabel}</span>
              </button>
            ` : ''}
            <div>
              ${breadcrumbsHtml}
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                ${icon ? `<span style="font-size:18px;">${icon}</span>` : ''}
                <h2 class="card-title" style="margin:0; font-size:17.5px; font-weight:700; display:inline-flex; align-items:center; gap:8px;">
                  ${title}
                </h2>
                ${badge ? `<span style="display:inline-flex;">${badge}</span>` : ''}
              </div>
              ${subtitle ? `<p style="margin:2px 0 0 0; font-size:12px; color:var(--text-muted);">${subtitle}</p>` : ''}
            </div>
          </div>
          ${actionsHtml ? `<div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">${actionsHtml}</div>` : ''}
        </div>
      `;
    },

    // Universal Export Table to CSV / Excel
    exportTableToCSV(tableSelector = "table", filename = "export") {
      const table = typeof tableSelector === "string" ? document.querySelector(tableSelector) : tableSelector;
      if (!table) {
        showToast(this.currentLang === "bn" ? "এক্সপোর্ট করার মতো কোনো ডাটা টেবিল পাওয়া যায়নি" : "No table found to export", "warning");
        return;
      }
      const rows = Array.from(table.querySelectorAll("tr"));
      const csvData = [];

      rows.forEach(row => {
        if (row.classList.contains("no-print") || row.style.display === "none") return;
        const cols = Array.from(row.querySelectorAll("th, td"));
        const rowData = [];
        cols.forEach(col => {
          if (col.classList.contains("no-print") || col.style.display === "none") return;
          let text = col.innerText || col.textContent || "";
          rowData.push(sanitizeCsvCell(text));
        });
        if (rowData.length > 0) {
          csvData.push(rowData.join(","));
        }
      });

      if (csvData.length === 0) {
        showToast(this.currentLang === "bn" ? "এক্সপোর্ট করার মতো রেকর্ড নেই" : "No records to export", "warning");
        return;
      }

      const csvContent = "\uFEFF" + csvData.join("\r\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const cleanName = (filename || "report").toLowerCase().replace(/[^a-z0-9_\u0980-\u09FF]/gi, "_");
      const outName = `${cleanName}_${new Date().toISOString().slice(0,10)}.csv`;
      if (window.App && typeof window.App.downloadFileCompat === "function") {
        Promise.resolve(window.App.downloadFileCompat(blob, outName, "text/csv;charset=utf-8;")).then(() => {
          showToast(this.currentLang === "bn" ? "এক্সপোর্ট সম্পন্ন হয়েছে (CSV/Excel)" : "Exported successfully (CSV/Excel)", "success");
        }).catch(() => {
          showToast(this.currentLang === "bn" ? "ফাইল ডাউনলোড করতে সমস্যা হয়েছে" : "Export failed", "error");
        });
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", outName);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast(this.currentLang === "bn" ? "এক্সপোর্ট সম্পন্ন হয়েছে (CSV/Excel)" : "Exported successfully (CSV/Excel)", "success");
    },

    // Universal Print Table & View Handler
    printTable(tableSelector = "table", title = "") {
      const isBn = this.currentLang === "bn";
      const table = document.querySelector(tableSelector) || document.querySelector("#viewContainer table");
      let tableHtml = "";
      if (table) {
        const tableClone = table.cloneNode(true);
        tableClone.querySelectorAll(".no-print, button, .icon-btn, input[type='checkbox'], select").forEach(el => el.remove());
        tableHtml = tableClone.outerHTML;
      } else {
        const viewEl = document.getElementById("viewContainer");
        if (viewEl) {
          const clone = viewEl.cloneNode(true);
          clone.querySelectorAll(".no-print, .universal-page-header, button, .icon-btn, input, select").forEach(el => el.remove());
          tableHtml = clone.innerHTML;
        }
      }

      if (!tableHtml) {
        showToast(isBn ? "প্রিন্ট করার মতো কোনো তথ্য পাওয়া যায়নি" : "No printable content found", "warning");
        return;
      }

      this.openPrintPreviewModal({
        title: title || (isBn ? "প্রিন্ট প্রিভিউ" : "Print Preview"),
        docTitle: title || "Report_Print",
        defaultFormat: "a4",
        supportedFormats: ["a4", "a5", "legal", "thermal-80", "thermal-58"],
        renderHtml: (format, opts) => {
          const isBnMode = (opts?.printLanguage || window.App?.printPreviewState?.options?.printLanguage || this.currentLang || "en") === "bn";
          const shopName = escapeHtml(this.settings.shopName || (isBnMode ? "শপ ম্যানেজমেন্ট প্রো" : "Shop Management Pro"));
          const shopAddress = escapeHtml(this.settings.shopAddress || "");
          const shopPhone = escapeHtml(this.settings.shopPhone || "");
          const safeTitle = escapeHtml(title || "");
          const nowStr = new Date().toLocaleString(isBnMode ? "bn-BD" : "en-US");
          return `
            <div style="font-family: inherit; color: #000; padding: 10px;">
              ${opts.showLogo !== false ? `
                <div class="header-box" style="text-align: center; border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 12px;">
                  <h1 style="font-size: 20px; font-weight:700; margin: 0 0 4px 0;">${shopName}</h1>
                  ${shopAddress ? `<p style="font-size: 11px; margin: 0; color: #444;">${shopAddress}</p>` : ''}
                  ${shopPhone ? `<p style="font-size: 11px; margin: 2px 0 0 0; color: #444;">${isBnMode ? 'ফোন:' : 'Phone:'} ${shopPhone}</p>` : ''}
                  <h3 style="font-size: 14px; font-weight:700; margin: 8px 0 0 0; text-transform: uppercase;">${safeTitle}</h3>
                  <div style="font-size: 10.5px; color: #666; margin-top: 2px;">${isBnMode ? 'তারিখ ও সময়:' : 'Date & Time:'} ${nowStr}</div>
                </div>
              ` : `
                <div style="text-align: center; margin-bottom: 10px;">
                  <h3 style="font-size: 15px; font-weight:700; margin: 0;">${safeTitle}</h3>
                  <div style="font-size: 10.5px; color: #666;">${nowStr}</div>
                </div>
              `}
              <div style="width: 100%; overflow-x: auto;">
                ${tableHtml}
              </div>
              ${opts.showFooter !== false ? `
                <div style="display: flex; justify-content: space-between; margin-top: 40px; padding: 0 10px;">
                  <div style="text-align: center; border-top: 1px dashed #444; width: 140px; font-size: 11px; padding-top: 4px;">প্রস্তুতকারকের স্বাক্ষর</div>
                  <div style="text-align: center; border-top: 1px dashed #444; width: 140px; font-size: 11px; padding-top: 4px;">কর্তৃপক্ষের স্বাক্ষর</div>
                </div>
              ` : ''}
            </div>
          `;
        }
      });
    },
    settings: {
      shopName: "বিসমিল্লাহ জেনারেল ও ডিপার্টমেন্টাল স্টোর",
      shopPhone: "017XXXXXXXX",
      shopEmail: "name@example.com",
      shopAddress: "মেইন বাজার রোড, কানাইঘাট, সিলেট",
      currency: "৳",
      taxRate: 0,
      invoiceFooterNotes: "আমাদের সাথে কেনাকাটার জন্য আন্তরিক ধন্যবাদ। বিক্রিত পণ্য ৭ দিনের মধ্যে ক্যাশ মেমোসহ পরিবর্তনযোগ্য। আবার আসবেন।",
      lowStockThreshold: 5,
      expiryWarningDays: 30,
      printerType: "thermal",
      pinCode: ""
    },
    cart: [],
    posCustomer: "",
    posPayMethod: "Cash",
    posPriceMode: "retail",
    posDiscount: 0,
    posDiscountType: "flat",
    posDiscountPercent: 0,
    posTaxRate: 0,
    posPaid: null,
    posInvoiceNote: "",
    posExtraOptionsOpen: false,
    activeFilter: "all",
    searchQuery: "",
    productStockFilter: "all",
    productCategoryFilter: "all",
    productSearchQuery: "",
    stockHistoryTypeFilter: "all",
    stockHistorySearch: "",
    customerSearchQuery: "",
    supplierSearchQuery: "",
    invoiceSearchQuery: "",
    invoiceDateRange: "all",
    invoiceCustomStart: "",
    invoiceCustomEnd: "",
    reportsDateRange: "this_month",
    posMobileTab: "products",
    dueTab: "customers",
    recycleBinFilterTab: "all",
    recycleBinSearchQuery: "",

    
    // =========================================================================
    // UNIVERSAL SECURITY, RBAC, 2FA (TOTP RFC 6238) & AUDIT LOG ENGINE
    // =========================================================================

    // Current active session user
    currentUser: null,
    securityActiveTab: "staff",
    auditLogFilter: {
      dateRange: "all",
      customStart: "",
      customEnd: "",
      module: "all",
      actionType: "all",
      userId: "all",
      searchQuery: "",
      page: 1,
      pageSize: 15
    },

    // Default Zero-Loophole Permissions Matrix (8 Built-in Roles, 100% Module & Action Coverage)
    DEFAULT_ROLE_PERMS: {
      owner: {
        // Group 1: POS & Counter Billing
        "pos.view": true, "pos.sell": true, "pos.edit_cart": true, "pos.void_item": true, "pos.give_discount": true, "pos.change_unit_price": true, "pos.below_cost_sale": true, "pos.custom_unlisted_item": true, "pos.credit_sale": true, "pos.hold_cart": true,
        // Group 2: Sales, Quotations, Delivery & Warranty
        "sales.view": true, "sales.edit_invoice": true, "sales.delete_invoice": true, "sales.sales_return": true, "sales.reprint_memo": true, "sales.backdate_entry": true,
        "quotation.view": true, "quotation.create": true, "quotation.edit": true, "quotation.delete": true,
        "delivery.view": true, "delivery.create": true, "delivery.update_status": true, "delivery.delete": true,
        "warranty.view": true, "warranty.create": true, "warranty.manage": true, "warranty.delete": true,
        // Group 3: Customers, Due, EMI & Loyalty Coupons
        "customer.view": true, "customer.hide_phone": false, "customer.add": true, "customer.edit_customer": true, "customer.delete": true, "customer.due_collection": true, "customer.advance_refund": true, "customer.due_forgive": true, "customer.credit_limit_edit": true, "customer.due_adjust": true, "customer.followup_promise": true,
        "emi.view": true, "emi.create": true, "emi.collect": true, "emi.edit": true, "emi.delete": true,
        "loyalty.view": true, "loyalty.manage_points": true, "coupon.create": true, "coupon.delete": true,
        // Group 4: Inventory, Combos, Stock Audit & Damage
        "inventory.view": true, "inventory.add": true, "inventory.edit_product": true, "inventory.delete_product": true, "inventory.view_cost_price": true, "inventory.change_cost_price": true, "inventory.stock_adjustment": true, "inventory.damage_scrap": true, "inventory.batch_manage": true, "inventory.barcode_print": true,
        "category.view": true, "category.manage": true, "category.delete": true, "unit.manage": true, "unit.delete": true,
        "batch.view": true, "batch.add": true, "batch.edit_expiry": true, "batch.delete_batch": true, "batch.damage_entry": true, "batch.location_transfer": true,
        "combo.view": true, "combo.manage": true, "combo.delete": true,
        "stock_audit.view": true, "stock_audit.create": true, "stock_audit.reconcile": true, "stock_audit.delete": true,
        "damage.view": true, "damage.create": true, "damage.delete": true,
        // Group 5: Purchases, PO, Smart Reorder & Suppliers
        "purchase.view": true, "purchase.add": true, "purchase.edit": true, "purchase.delete": true, "purchase.return": true, "purchase.return_stock": true, "supplier.payment": true, "supplier.make_payment": true, "supplier.due_adjust": true,
        "reorder.view": true, "po.view": true, "po.create": true, "po.receive": true, "po.delete": true,
        // Group 6: Banking, Cheque Register (PDC) & Cash Closing
        "banking.view": true, "banking.deposit": true, "banking.withdraw": true, "banking.transfer": true, "banking.edit_trx": true, "banking.manage_account": true, "banking.delete_trx": true,
        "cheque.view": true, "cheque.create": true, "cheque.clear_bounce": true, "cheque.delete": true,
        "closing.view": true, "closing.submit": true, "closing.blind_cash_count": true, "closing.mid_day_drop": true, "closing.reopen_day": true, "closing.withdraw_cash": true, "closing.view_net_profit": true,
        // Group 7: Expenses, Income, Capital & Fixed Assets
        "expense.view": true, "expense.add": true, "expense.edit": true, "expense.edit_expense": true, "expense.delete_expense": true, "income.add": true, "recurring.manage": true, "capital.manage": true, "expense.cash_transfer": true, "expense.category_manage": true,
        "asset.view": true, "asset.manage": true, "asset.dispose": true,
        // Group 8: HR, Payroll, Attendance, Loans & Leaves
        "hr.view": true, "hr.manage_roster": true, "hr.commission_bonus": true, "hr.attendance": true, "hr.salary_sheet": true, "hr.pay_salary": true, "hr.loans": true, "hr.leaves": true, "hr.delete_record": true,
        // Group 9: Accounting, VAT & Reports
        "reports.view": true, "reports.view_profit_loss": true, "reports.stock_valuation": true, "reports.export_excel_pdf": true, "reports.export_data": true,
        "accounting.view": true, "accounting.journal_entry": true, "accounting.reconcile": true,
        "vat.view": true, "vat.challan_entry": true,
        // Group 10: Security, Backup, Recycle Bin & System
        "security.view": true, "security.add_user": true, "security.edit_perms": true, "security.delete_user": true, "security.reset_2fa": true, "security.view_audit_logs": true,
        "recycle_bin.view": true, "security.recycle_bin_restore": true, "recycle_bin.empty": true,
        "settings.shop_config": true, "settings.database_backup": true, "fiscal.year_close": true
      },
      manager: {
        "pos.view": true, "pos.sell": true, "pos.edit_cart": true, "pos.void_item": true, "pos.give_discount": true, "pos.change_unit_price": true, "pos.below_cost_sale": false, "pos.custom_unlisted_item": true, "pos.credit_sale": true, "pos.hold_cart": true,
        "sales.view": true, "sales.edit_invoice": true, "sales.delete_invoice": false, "sales.sales_return": true, "sales.reprint_memo": true, "sales.backdate_entry": false,
        "quotation.view": true, "quotation.create": true, "quotation.edit": true, "quotation.delete": false,
        "delivery.view": true, "delivery.create": true, "delivery.update_status": true, "delivery.delete": false,
        "warranty.view": true, "warranty.create": true, "warranty.manage": true, "warranty.delete": false,
        "customer.view": true, "customer.hide_phone": false, "customer.add": true, "customer.edit_customer": true, "customer.delete": false, "customer.due_collection": true, "customer.advance_refund": true, "customer.due_forgive": false, "customer.credit_limit_edit": true, "customer.due_adjust": true, "customer.followup_promise": true,
        "emi.view": true, "emi.create": true, "emi.collect": true, "emi.edit": true, "emi.delete": false,
        "loyalty.view": true, "loyalty.manage_points": true, "coupon.create": true, "coupon.delete": false,
        "inventory.view": true, "inventory.add": true, "inventory.edit_product": true, "inventory.delete_product": false, "inventory.view_cost_price": true, "inventory.change_cost_price": true, "inventory.stock_adjustment": true, "inventory.damage_scrap": true, "inventory.batch_manage": true, "inventory.barcode_print": true,
        "category.view": true, "category.manage": true, "category.delete": false, "unit.manage": true, "unit.delete": false,
        "batch.view": true, "batch.add": true, "batch.edit_expiry": true, "batch.delete_batch": false, "batch.damage_entry": true, "batch.location_transfer": true,
        "combo.view": true, "combo.manage": true, "combo.delete": false,
        "stock_audit.view": true, "stock_audit.create": true, "stock_audit.reconcile": true, "stock_audit.delete": false,
        "damage.view": true, "damage.create": true, "damage.delete": false,
        "purchase.view": true, "purchase.add": true, "purchase.edit": true, "purchase.delete": false, "purchase.return": true, "purchase.return_stock": true, "supplier.payment": true, "supplier.make_payment": true, "supplier.due_adjust": true,
        "reorder.view": true, "po.view": true, "po.create": true, "po.receive": true, "po.delete": false,
        "banking.view": true, "banking.deposit": true, "banking.withdraw": true, "banking.transfer": true, "banking.edit_trx": true, "banking.manage_account": false, "banking.delete_trx": false,
        "cheque.view": true, "cheque.create": true, "cheque.clear_bounce": true, "cheque.delete": false,
        "closing.view": true, "closing.submit": true, "closing.blind_cash_count": false, "closing.mid_day_drop": true, "closing.reopen_day": false, "closing.withdraw_cash": true, "closing.view_net_profit": true,
        "expense.view": true, "expense.add": true, "expense.edit": true, "expense.edit_expense": true, "expense.delete_expense": false, "income.add": true, "recurring.manage": true, "capital.manage": false, "expense.cash_transfer": true, "expense.category_manage": true,
        "asset.view": true, "asset.manage": true, "asset.dispose": false,
        "hr.view": true, "hr.manage_roster": true, "hr.commission_bonus": true, "hr.attendance": true, "hr.salary_sheet": true, "hr.pay_salary": true, "hr.loans": true, "hr.leaves": true, "hr.delete_record": false,
        "reports.view": true, "reports.view_profit_loss": true, "reports.stock_valuation": true, "reports.export_excel_pdf": true, "reports.export_data": true,
        "accounting.view": true, "accounting.journal_entry": false, "accounting.reconcile": true,
        "vat.view": true, "vat.challan_entry": true,
        "security.view": true, "security.add_user": false, "security.edit_perms": false, "security.delete_user": false, "security.reset_2fa": false, "security.view_audit_logs": true,
        "recycle_bin.view": true, "security.recycle_bin_restore": true, "recycle_bin.empty": false,
        "settings.shop_config": false, "settings.database_backup": true, "fiscal.year_close": false
      },
      cashier: {
        "pos.view": true, "pos.sell": true, "pos.edit_cart": true, "pos.void_item": false, "pos.give_discount": false, "pos.change_unit_price": false, "pos.below_cost_sale": false, "pos.custom_unlisted_item": false, "pos.credit_sale": true, "pos.hold_cart": true,
        "sales.view": true, "sales.edit_invoice": false, "sales.delete_invoice": false, "sales.sales_return": false, "sales.reprint_memo": true, "sales.backdate_entry": false,
        "quotation.view": true, "quotation.create": true, "quotation.edit": true, "quotation.delete": false,
        "delivery.view": true, "delivery.create": true, "delivery.update_status": true, "delivery.delete": false,
        "warranty.view": true, "warranty.create": true, "warranty.manage": false, "warranty.delete": false,
        "customer.view": true, "customer.hide_phone": false, "customer.add": true, "customer.edit_customer": false, "customer.delete": false, "customer.due_collection": true, "customer.advance_refund": false, "customer.due_forgive": false, "customer.credit_limit_edit": false, "customer.due_adjust": false, "customer.followup_promise": true,
        "emi.view": true, "emi.create": true, "emi.collect": true, "emi.edit": false, "emi.delete": false,
        "loyalty.view": true, "loyalty.manage_points": false, "coupon.create": false, "coupon.delete": false,
        "inventory.view": true, "inventory.add": false, "inventory.edit_product": false, "inventory.delete_product": false, "inventory.view_cost_price": false, "inventory.change_cost_price": false, "inventory.stock_adjustment": false, "inventory.damage_scrap": false, "inventory.batch_manage": false, "inventory.barcode_print": true,
        "category.view": true, "category.manage": false, "category.delete": false, "unit.manage": false, "unit.delete": false,
        "batch.view": true, "batch.add": false, "batch.edit_expiry": false, "batch.delete_batch": false, "batch.damage_entry": false, "batch.location_transfer": false,
        "combo.view": true, "combo.manage": false, "combo.delete": false,
        "stock_audit.view": false, "stock_audit.create": false, "stock_audit.reconcile": false, "stock_audit.delete": false,
        "damage.view": false, "damage.create": false, "damage.delete": false,
        "purchase.view": false, "purchase.add": false, "purchase.edit": false, "purchase.delete": false, "purchase.return": false, "purchase.return_stock": false, "supplier.payment": false, "supplier.make_payment": false, "supplier.due_adjust": false,
        "reorder.view": false, "po.view": false, "po.create": false, "po.receive": false, "po.delete": false,
        "banking.view": false, "banking.deposit": false, "banking.withdraw": false, "banking.transfer": false, "banking.edit_trx": false, "banking.manage_account": false, "banking.delete_trx": false,
        "cheque.view": false, "cheque.create": false, "cheque.clear_bounce": false, "cheque.delete": false,
        "closing.view": true, "closing.submit": true, "closing.blind_cash_count": true, "closing.mid_day_drop": false, "closing.reopen_day": false, "closing.withdraw_cash": false, "closing.view_net_profit": false,
        "expense.view": false, "expense.add": false, "expense.edit": false, "expense.edit_expense": false, "expense.delete_expense": false, "income.add": false, "recurring.manage": false, "capital.manage": false, "expense.cash_transfer": false, "expense.category_manage": false,
        "asset.view": false, "asset.manage": false, "asset.dispose": false,
        "hr.view": false, "hr.manage_roster": false, "hr.commission_bonus": false, "hr.attendance": false, "hr.salary_sheet": false, "hr.pay_salary": false, "hr.loans": false, "hr.leaves": false, "hr.delete_record": false,
        "reports.view": false, "reports.view_profit_loss": false, "reports.stock_valuation": false, "reports.export_excel_pdf": false, "reports.export_data": false,
        "accounting.view": false, "accounting.journal_entry": false, "accounting.reconcile": false,
        "vat.view": false, "vat.challan_entry": false,
        "security.view": false, "security.add_user": false, "security.edit_perms": false, "security.delete_user": false, "security.reset_2fa": false, "security.view_audit_logs": false,
        "recycle_bin.view": false, "security.recycle_bin_restore": false, "recycle_bin.empty": false,
        "settings.shop_config": false, "settings.database_backup": false, "fiscal.year_close": false
      },
      salesman: {
        "pos.view": true, "pos.sell": true, "pos.edit_cart": true, "pos.void_item": false, "pos.give_discount": false, "pos.change_unit_price": false, "pos.below_cost_sale": false, "pos.custom_unlisted_item": false, "pos.credit_sale": false, "pos.hold_cart": true,
        "sales.view": true, "sales.edit_invoice": false, "sales.delete_invoice": false, "sales.sales_return": false, "sales.reprint_memo": true, "sales.backdate_entry": false,
        "quotation.view": true, "quotation.create": true, "quotation.edit": true, "quotation.delete": false,
        "delivery.view": true, "delivery.create": true, "delivery.update_status": false, "delivery.delete": false,
        "warranty.view": true, "warranty.create": true, "warranty.manage": false, "warranty.delete": false,
        "customer.view": true, "customer.hide_phone": false, "customer.add": true, "customer.edit_customer": false, "customer.delete": false, "customer.due_collection": false, "customer.advance_refund": false, "customer.due_forgive": false, "customer.credit_limit_edit": false, "customer.due_adjust": false, "customer.followup_promise": true,
        "emi.view": true, "emi.create": false, "emi.collect": false, "emi.edit": false, "emi.delete": false,
        "loyalty.view": true, "loyalty.manage_points": false, "coupon.create": false, "coupon.delete": false,
        "inventory.view": true, "inventory.add": false, "inventory.edit_product": false, "inventory.delete_product": false, "inventory.view_cost_price": false, "inventory.change_cost_price": false, "inventory.stock_adjustment": false, "inventory.damage_scrap": false, "inventory.batch_manage": false, "inventory.barcode_print": true,
        "category.view": true, "category.manage": false, "category.delete": false, "unit.manage": false, "unit.delete": false,
        "batch.view": true, "batch.add": false, "batch.edit_expiry": false, "batch.delete_batch": false, "batch.damage_entry": false, "batch.location_transfer": false,
        "combo.view": true, "combo.manage": false, "combo.delete": false,
        "stock_audit.view": false, "stock_audit.create": false, "stock_audit.reconcile": false, "stock_audit.delete": false,
        "damage.view": false, "damage.create": false, "damage.delete": false,
        "purchase.view": false, "purchase.add": false, "purchase.edit": false, "purchase.delete": false, "purchase.return": false, "purchase.return_stock": false, "supplier.payment": false, "supplier.make_payment": false, "supplier.due_adjust": false,
        "reorder.view": true, "po.view": false, "po.create": false, "po.receive": false, "po.delete": false,
        "banking.view": false, "banking.deposit": false, "banking.withdraw": false, "banking.transfer": false, "banking.edit_trx": false, "banking.manage_account": false, "banking.delete_trx": false,
        "cheque.view": false, "cheque.create": false, "cheque.clear_bounce": false, "cheque.delete": false,
        "closing.view": false, "closing.submit": false, "closing.blind_cash_count": false, "closing.mid_day_drop": false, "closing.reopen_day": false, "closing.withdraw_cash": false, "closing.view_net_profit": false,
        "expense.view": false, "expense.add": false, "expense.edit": false, "expense.edit_expense": false, "expense.delete_expense": false, "income.add": false, "recurring.manage": false, "capital.manage": false, "expense.cash_transfer": false, "expense.category_manage": false,
        "asset.view": false, "asset.manage": false, "asset.dispose": false,
        "hr.view": false, "hr.manage_roster": false, "hr.commission_bonus": false, "hr.attendance": false, "hr.salary_sheet": false, "hr.pay_salary": false, "hr.loans": false, "hr.leaves": false, "hr.delete_record": false,
        "reports.view": false, "reports.view_profit_loss": false, "reports.stock_valuation": false, "reports.export_excel_pdf": false, "reports.export_data": false,
        "accounting.view": false, "accounting.journal_entry": false, "accounting.reconcile": false,
        "vat.view": false, "vat.challan_entry": false,
        "security.view": false, "security.add_user": false, "security.edit_perms": false, "security.delete_user": false, "security.reset_2fa": false, "security.view_audit_logs": false,
        "recycle_bin.view": false, "security.recycle_bin_restore": false, "recycle_bin.empty": false,
        "settings.shop_config": false, "settings.database_backup": false, "fiscal.year_close": false
      },
      stock_keeper: {
        "pos.view": false, "pos.sell": false, "pos.edit_cart": false, "pos.void_item": false, "pos.give_discount": false, "pos.change_unit_price": false, "pos.below_cost_sale": false, "pos.custom_unlisted_item": false, "pos.credit_sale": false, "pos.hold_cart": false,
        "sales.view": false, "sales.edit_invoice": false, "sales.delete_invoice": false, "sales.sales_return": false, "sales.reprint_memo": false, "sales.backdate_entry": false,
        "quotation.view": false, "quotation.create": false, "quotation.edit": false, "quotation.delete": false,
        "delivery.view": true, "delivery.create": false, "delivery.update_status": true, "delivery.delete": false,
        "warranty.view": true, "warranty.create": true, "warranty.manage": true, "warranty.delete": false,
        "customer.view": false, "customer.hide_phone": false, "customer.add": false, "customer.edit_customer": false, "customer.delete": false, "customer.due_collection": false, "customer.advance_refund": false, "customer.due_forgive": false, "customer.credit_limit_edit": false, "customer.due_adjust": false, "customer.followup_promise": false,
        "emi.view": false, "emi.create": false, "emi.collect": false, "emi.edit": false, "emi.delete": false,
        "loyalty.view": false, "loyalty.manage_points": false, "coupon.create": false, "coupon.delete": false,
        "inventory.view": true, "inventory.add": true, "inventory.edit_product": true, "inventory.delete_product": false, "inventory.view_cost_price": true, "inventory.change_cost_price": false, "inventory.stock_adjustment": true, "inventory.damage_scrap": true, "inventory.batch_manage": true, "inventory.barcode_print": true,
        "category.view": true, "category.manage": true, "category.delete": false, "unit.manage": true, "unit.delete": false,
        "batch.view": true, "batch.add": true, "batch.edit_expiry": true, "batch.delete_batch": false, "batch.damage_entry": true, "batch.location_transfer": true,
        "combo.view": true, "combo.manage": true, "combo.delete": false,
        "stock_audit.view": true, "stock_audit.create": true, "stock_audit.reconcile": true, "stock_audit.delete": false,
        "damage.view": true, "damage.create": true, "damage.delete": false,
        "purchase.view": true, "purchase.add": true, "purchase.edit": true, "purchase.delete": false, "purchase.return": true, "purchase.return_stock": true, "supplier.payment": false, "supplier.make_payment": false, "supplier.due_adjust": false,
        "reorder.view": true, "po.view": true, "po.create": true, "po.receive": true, "po.delete": false,
        "banking.view": false, "banking.deposit": false, "banking.withdraw": false, "banking.transfer": false, "banking.edit_trx": false, "banking.manage_account": false, "banking.delete_trx": false,
        "cheque.view": false, "cheque.create": false, "cheque.clear_bounce": false, "cheque.delete": false,
        "closing.view": false, "closing.submit": false, "closing.blind_cash_count": false, "closing.mid_day_drop": false, "closing.reopen_day": false, "closing.withdraw_cash": false, "closing.view_net_profit": false,
        "expense.view": false, "expense.add": false, "expense.edit": false, "expense.edit_expense": false, "expense.delete_expense": false, "income.add": false, "recurring.manage": false, "capital.manage": false, "expense.cash_transfer": false, "expense.category_manage": false,
        "asset.view": false, "asset.manage": false, "asset.dispose": false,
        "hr.view": false, "hr.manage_roster": false, "hr.commission_bonus": false, "hr.attendance": false, "hr.salary_sheet": false, "hr.pay_salary": false, "hr.loans": false, "hr.leaves": false, "hr.delete_record": false,
        "reports.view": false, "reports.view_profit_loss": false, "reports.stock_valuation": true, "reports.export_excel_pdf": false, "reports.export_data": false,
        "accounting.view": false, "accounting.journal_entry": false, "accounting.reconcile": false,
        "vat.view": false, "vat.challan_entry": false,
        "security.view": false, "security.add_user": false, "security.edit_perms": false, "security.delete_user": false, "security.reset_2fa": false, "security.view_audit_logs": false,
        "recycle_bin.view": true, "security.recycle_bin_restore": true, "recycle_bin.empty": false,
        "settings.shop_config": false, "settings.database_backup": false, "fiscal.year_close": false
      },
      accountant: {
        "pos.view": true, "pos.sell": false, "pos.edit_cart": false, "pos.void_item": false, "pos.give_discount": false, "pos.change_unit_price": false, "pos.below_cost_sale": false, "pos.custom_unlisted_item": false, "pos.credit_sale": false, "pos.hold_cart": false,
        "sales.view": true, "sales.edit_invoice": true, "sales.delete_invoice": false, "sales.sales_return": true, "sales.reprint_memo": true, "sales.backdate_entry": false,
        "quotation.view": true, "quotation.create": false, "quotation.edit": false, "quotation.delete": false,
        "delivery.view": true, "delivery.create": false, "delivery.update_status": true, "delivery.delete": false,
        "warranty.view": true, "warranty.create": false, "warranty.manage": false, "warranty.delete": false,
        "customer.view": true, "customer.hide_phone": false, "customer.add": true, "customer.edit_customer": true, "customer.delete": false, "customer.due_collection": true, "customer.advance_refund": true, "customer.due_forgive": true, "customer.credit_limit_edit": true, "customer.due_adjust": true, "customer.followup_promise": true,
        "emi.view": true, "emi.create": true, "emi.collect": true, "emi.edit": true, "emi.delete": false,
        "loyalty.view": true, "loyalty.manage_points": true, "coupon.create": false, "coupon.delete": false,
        "inventory.view": true, "inventory.add": false, "inventory.edit_product": false, "inventory.delete_product": false, "inventory.view_cost_price": true, "inventory.change_cost_price": false, "inventory.stock_adjustment": false, "inventory.damage_scrap": false, "inventory.batch_manage": false, "inventory.barcode_print": false,
        "category.view": true, "category.manage": true, "category.delete": false, "unit.manage": false, "unit.delete": false,
        "batch.view": true, "batch.add": false, "batch.edit_expiry": false, "batch.delete_batch": false, "batch.damage_entry": false, "batch.location_transfer": false,
        "combo.view": true, "combo.manage": false, "combo.delete": false,
        "stock_audit.view": true, "stock_audit.create": false, "stock_audit.reconcile": false, "stock_audit.delete": false,
        "damage.view": true, "damage.create": false, "damage.delete": false,
        "purchase.view": true, "purchase.add": true, "purchase.edit": true, "purchase.delete": false, "purchase.return": true, "purchase.return_stock": true, "supplier.payment": true, "supplier.make_payment": true, "supplier.due_adjust": true,
        "reorder.view": true, "po.view": true, "po.create": false, "po.receive": false, "po.delete": false,
        "banking.view": true, "banking.deposit": true, "banking.withdraw": true, "banking.transfer": true, "banking.edit_trx": true, "banking.manage_account": true, "banking.delete_trx": false,
        "cheque.view": true, "cheque.create": true, "cheque.clear_bounce": true, "cheque.delete": false,
        "closing.view": true, "closing.submit": true, "closing.blind_cash_count": false, "closing.mid_day_drop": true, "closing.reopen_day": true, "closing.withdraw_cash": true, "closing.view_net_profit": true,
        "expense.view": true, "expense.add": true, "expense.edit": true, "expense.edit_expense": true, "expense.delete_expense": true, "income.add": true, "recurring.manage": true, "capital.manage": true, "expense.cash_transfer": true, "expense.category_manage": true,
        "asset.view": true, "asset.manage": true, "asset.dispose": false,
        "hr.view": true, "hr.manage_roster": false, "hr.commission_bonus": false, "hr.attendance": false, "hr.salary_sheet": true, "hr.pay_salary": true, "hr.loans": true, "hr.leaves": false, "hr.delete_record": false,
        "reports.view": true, "reports.view_profit_loss": true, "reports.stock_valuation": true, "reports.export_excel_pdf": true, "reports.export_data": true,
        "accounting.view": true, "accounting.journal_entry": true, "accounting.reconcile": true,
        "vat.view": true, "vat.challan_entry": true,
        "security.view": false, "security.add_user": false, "security.edit_perms": false, "security.delete_user": false, "security.reset_2fa": false, "security.view_audit_logs": true,
        "recycle_bin.view": true, "security.recycle_bin_restore": true, "recycle_bin.empty": false,
        "settings.shop_config": false, "settings.database_backup": true, "fiscal.year_close": false
      },
      hr_manager: {
        "pos.view": false, "pos.sell": false, "pos.edit_cart": false, "pos.void_item": false, "pos.give_discount": false, "pos.change_unit_price": false, "pos.below_cost_sale": false, "pos.custom_unlisted_item": false, "pos.credit_sale": false, "pos.hold_cart": false,
        "sales.view": false, "sales.edit_invoice": false, "sales.delete_invoice": false, "sales.sales_return": false, "sales.reprint_memo": false, "sales.backdate_entry": false,
        "quotation.view": false, "quotation.create": false, "quotation.edit": false, "quotation.delete": false,
        "delivery.view": false, "delivery.create": false, "delivery.update_status": false, "delivery.delete": false,
        "warranty.view": false, "warranty.create": false, "warranty.manage": false, "warranty.delete": false,
        "customer.view": false, "customer.hide_phone": false, "customer.add": false, "customer.edit_customer": false, "customer.delete": false, "customer.due_collection": false, "customer.advance_refund": false, "customer.due_forgive": false, "customer.credit_limit_edit": false, "customer.due_adjust": false, "customer.followup_promise": false,
        "emi.view": false, "emi.create": false, "emi.collect": false, "emi.edit": false, "emi.delete": false,
        "loyalty.view": false, "loyalty.manage_points": false, "coupon.create": false, "coupon.delete": false,
        "inventory.view": false, "inventory.add": false, "inventory.edit_product": false, "inventory.delete_product": false, "inventory.view_cost_price": false, "inventory.change_cost_price": false, "inventory.stock_adjustment": false, "inventory.damage_scrap": false, "inventory.batch_manage": false, "inventory.barcode_print": false,
        "category.view": false, "category.manage": false, "category.delete": false, "unit.manage": false, "unit.delete": false,
        "batch.view": false, "batch.add": false, "batch.edit_expiry": false, "batch.delete_batch": false, "batch.damage_entry": false, "batch.location_transfer": false,
        "combo.view": false, "combo.manage": false, "combo.delete": false,
        "stock_audit.view": false, "stock_audit.create": false, "stock_audit.reconcile": false, "stock_audit.delete": false,
        "damage.view": false, "damage.create": false, "damage.delete": false,
        "purchase.view": false, "purchase.add": false, "purchase.edit": false, "purchase.delete": false, "purchase.return": false, "purchase.return_stock": false, "supplier.payment": false, "supplier.make_payment": false, "supplier.due_adjust": false,
        "reorder.view": false, "po.view": false, "po.create": false, "po.receive": false, "po.delete": false,
        "banking.view": false, "banking.deposit": false, "banking.withdraw": false, "banking.transfer": false, "banking.edit_trx": false, "banking.manage_account": false, "banking.delete_trx": false,
        "cheque.view": false, "cheque.create": false, "cheque.clear_bounce": false, "cheque.delete": false,
        "closing.view": false, "closing.submit": false, "closing.blind_cash_count": false, "closing.mid_day_drop": false, "closing.reopen_day": false, "closing.withdraw_cash": false, "closing.view_net_profit": false,
        "expense.view": true, "expense.add": true, "expense.edit": false, "expense.edit_expense": false, "expense.delete_expense": false, "income.add": false, "recurring.manage": true, "capital.manage": false, "expense.cash_transfer": false, "expense.category_manage": false,
        "asset.view": true, "asset.manage": false, "asset.dispose": false,
        "hr.view": true, "hr.manage_roster": true, "hr.commission_bonus": true, "hr.attendance": true, "hr.salary_sheet": true, "hr.pay_salary": true, "hr.loans": true, "hr.leaves": true, "hr.delete_record": false,
        "reports.view": false, "reports.view_profit_loss": false, "reports.stock_valuation": false, "reports.export_excel_pdf": false, "reports.export_data": false,
        "accounting.view": false, "accounting.journal_entry": false, "accounting.reconcile": false,
        "vat.view": false, "vat.challan_entry": false,
        "security.view": false, "security.add_user": false, "security.edit_perms": false, "security.delete_user": false, "security.reset_2fa": false, "security.view_audit_logs": false,
        "recycle_bin.view": false, "security.recycle_bin_restore": false, "recycle_bin.empty": false,
        "settings.shop_config": false, "settings.database_backup": false, "fiscal.year_close": false
      },
      delivery_staff: {
        "pos.view": false, "pos.sell": false, "pos.edit_cart": false, "pos.void_item": false, "pos.give_discount": false, "pos.change_unit_price": false, "pos.below_cost_sale": false, "pos.custom_unlisted_item": false, "pos.credit_sale": false, "pos.hold_cart": false,
        "sales.view": true, "sales.edit_invoice": false, "sales.delete_invoice": false, "sales.sales_return": false, "sales.reprint_memo": true, "sales.backdate_entry": false,
        "quotation.view": false, "quotation.create": false, "quotation.edit": false, "quotation.delete": false,
        "delivery.view": true, "delivery.create": true, "delivery.update_status": true, "delivery.delete": false,
        "warranty.view": true, "warranty.create": true, "warranty.manage": true, "warranty.delete": false,
        "customer.view": true, "customer.hide_phone": false, "customer.add": false, "customer.edit_customer": false, "customer.delete": false, "customer.due_collection": true, "customer.advance_refund": false, "customer.due_forgive": false, "customer.credit_limit_edit": false, "customer.due_adjust": false, "customer.followup_promise": false,
        "emi.view": false, "emi.create": false, "emi.collect": false, "emi.edit": false, "emi.delete": false,
        "loyalty.view": false, "loyalty.manage_points": false, "coupon.create": false, "coupon.delete": false,
        "inventory.view": true, "inventory.add": false, "inventory.edit_product": false, "inventory.delete_product": false, "inventory.view_cost_price": false, "inventory.change_cost_price": false, "inventory.stock_adjustment": false, "inventory.damage_scrap": false, "inventory.batch_manage": false, "inventory.barcode_print": false,
        "category.view": false, "category.manage": false, "category.delete": false, "unit.manage": false, "unit.delete": false,
        "batch.view": false, "batch.add": false, "batch.edit_expiry": false, "batch.delete_batch": false, "batch.damage_entry": false, "batch.location_transfer": false,
        "combo.view": false, "combo.manage": false, "combo.delete": false,
        "stock_audit.view": false, "stock_audit.create": false, "stock_audit.reconcile": false, "stock_audit.delete": false,
        "damage.view": false, "damage.create": false, "damage.delete": false,
        "purchase.view": false, "purchase.add": false, "purchase.edit": false, "purchase.delete": false, "purchase.return": false, "purchase.return_stock": false, "supplier.payment": false, "supplier.make_payment": false, "supplier.due_adjust": false,
        "reorder.view": false, "po.view": false, "po.create": false, "po.receive": false, "po.delete": false,
        "banking.view": false, "banking.deposit": false, "banking.withdraw": false, "banking.transfer": false, "banking.edit_trx": false, "banking.manage_account": false, "banking.delete_trx": false,
        "cheque.view": false, "cheque.create": false, "cheque.clear_bounce": false, "cheque.delete": false,
        "closing.view": false, "closing.submit": false, "closing.blind_cash_count": false, "closing.mid_day_drop": false, "closing.reopen_day": false, "closing.withdraw_cash": false, "closing.view_net_profit": false,
        "expense.view": false, "expense.add": false, "expense.edit": false, "expense.edit_expense": false, "expense.delete_expense": false, "income.add": false, "recurring.manage": false, "capital.manage": false, "expense.cash_transfer": false, "expense.category_manage": false,
        "asset.view": false, "asset.manage": false, "asset.dispose": false,
        "hr.view": false, "hr.manage_roster": false, "hr.commission_bonus": false, "hr.attendance": false, "hr.salary_sheet": false, "hr.pay_salary": false, "hr.loans": false, "hr.leaves": false, "hr.delete_record": false,
        "reports.view": false, "reports.view_profit_loss": false, "reports.stock_valuation": false, "reports.export_excel_pdf": false, "reports.export_data": false,
        "accounting.view": false, "accounting.journal_entry": false, "accounting.reconcile": false,
        "vat.view": false, "vat.challan_entry": false,
        "security.view": false, "security.add_user": false, "security.edit_perms": false, "security.delete_user": false, "security.reset_2fa": false, "security.view_audit_logs": false,
        "recycle_bin.view": false, "security.recycle_bin_restore": false, "recycle_bin.empty": false,
        "settings.shop_config": false, "settings.database_backup": false, "fiscal.year_close": false
      }
    },

    getRoleMeta(role, isBn = true) {
      const map = {
        owner:          { icon: "👑", labelBn: "👑 মালিক (Owner)",           labelEn: "👑 Owner",               badgeClass: "bg-primary-lt" },
        manager:        { icon: "👔", labelBn: "👔 ম্যানেজার",               labelEn: "👔 Manager",             badgeClass: "bg-info-lt" },
        cashier:        { icon: "💳", labelBn: "💳 ক্যাশিয়ার",               labelEn: "💳 Cashier",             badgeClass: "bg-success-lt" },
        salesman:       { icon: "🛍️", labelBn: "🛍️ সেলসম্যান",               labelEn: "🛍️ Salesman",            badgeClass: "bg-success-lt" },
        stock_keeper:   { icon: "📦", labelBn: "📦 স্টক কিপার",              labelEn: "📦 Stock Keeper",        badgeClass: "bg-warning-lt" },
        accountant:     { icon: "📊", labelBn: "📊 হিসাবরক্ষক",              labelEn: "📊 Accountant",          badgeClass: "bg-info-lt" },
        hr_manager:     { icon: "👨‍💼", labelBn: "👨‍💼 এইচআর ও অ্যাডমিন",        labelEn: "👨‍💼 HR & Payroll",        badgeClass: "bg-primary-lt" },
        delivery_staff: { icon: "🚚", labelBn: "🚚 ডেলিভারি ও সার্ভিস",      labelEn: "🚚 Delivery & Service",  badgeClass: "bg-warning-lt" }
      };
      const m = map[role] || { icon: "👤", labelBn: "👤 কাস্টম রোল", labelEn: "👤 Custom Role", badgeClass: "bg-info-lt" };
      return {
        icon: m.icon,
        label: isBn ? m.labelBn : m.labelEn,
        labelBn: m.labelBn,
        labelEn: m.labelEn,
        badgeClass: m.badgeClass
      };
    },

    getPermissionGroups() {
      return [
        {
          id: "pos",
          shortBn: "POS",
          shortEn: "POS",
          titleBn: "🛒 ১. POS ও বিক্রয় বিলিং (কাউন্টার, ডিসকাউন্ট ও মূল্য কন্ট্রোল)",
          titleEn: "🛒 1. POS & Counter Billing (Sales & Loss Prevention)",
          perms: [
            { key: "pos.view", labelBn: "POS স্ক্রিন দেখতে পারা", labelEn: "Access POS Screen" },
            { key: "pos.sell", labelBn: "পণ্য বিক্রয় ও মেমো তৈরি করা", labelEn: "Create Sales / Invoices" },
            { key: "pos.edit_cart", labelBn: "কার্টের আইটেম পরিমাণ পরিবর্তন", labelEn: "Edit Cart Item Quantities" },
            { key: "pos.void_item", labelBn: "কার্ট থেকে আইটেম মোছা (Void)", labelEn: "Void / Remove Cart Item" },
            { key: "pos.give_discount", labelBn: "কাস্টম ডিসকাউন্ট প্রদান", labelEn: "Apply Custom Discount" },
            { key: "pos.change_unit_price", labelBn: "বিক্রয়মূল্য পরিবর্তন করা", labelEn: "Change Selling Unit Price" },
            { key: "pos.below_cost_sale", labelBn: "কেনা দামের নিচে বিক্রি (Loss Sale)", labelEn: "Allow Sale Below Cost Price" },
            { key: "pos.custom_unlisted_item", labelBn: "আনলিস্টেড নতুন আইটেম বিলে যোগ", labelEn: "Add Custom Unlisted Item" },
            { key: "pos.credit_sale", labelBn: "বাকিতে বিক্রয় প্রদান", labelEn: "Allow Credit / Due Sale" },
            { key: "pos.hold_cart", labelBn: "কার্ট হোল্ড ও রিজিউম করা", labelEn: "Hold & Resume Carts" }
          ]
        },
        {
          id: "sales",
          shortBn: "চালান/ডেলিভারি/ওয়ারেন্টি",
          shortEn: "Sales/Delivery/Warranty",
          titleBn: "🧾 ২. চালান, কোটেশন, ডেলিভারি ও ওয়ারেন্টি সার্ভিস",
          titleEn: "🧾 2. Invoices, Quotations, Delivery & Warranty RMA",
          perms: [
            { key: "sales.view", labelBn: "বিক্রয় ইনভয়েস ও চালান দেখা", labelEn: "View Sales Invoices" },
            { key: "sales.edit_invoice", labelBn: "পুরাতন ইনভয়েস এডিট করা", labelEn: "Edit Existing Invoices" },
            { key: "sales.delete_invoice", labelBn: "ইনভয়েস মোছা / বাতিল করা", labelEn: "Delete / Cancel Invoices" },
            { key: "sales.sales_return", labelBn: "বিক্রয় ফেরত ও ক্যাশ রিফান্ড", labelEn: "Sales Returns & Refunds" },
            { key: "sales.reprint_memo", labelBn: "মেমো পুনঃপ্রিন্ট করা", labelEn: "Reprint Sales Memos" },
            { key: "sales.backdate_entry", labelBn: "পেছনের তারিখে বিক্রয় এন্ট্রি", labelEn: "Backdate Sales Entry" },
            { key: "quotation.view", labelBn: "প্রাইস কোটেশন তালিকা দেখা", labelEn: "View Price Quotations" },
            { key: "quotation.create", labelBn: "নতুন কোটেশন / এস্টিমেট তৈরি", labelEn: "Create Price Quotations" },
            { key: "quotation.edit", labelBn: "কোটেশন এডিট ও বিলে রূপান্তর", labelEn: "Edit & Convert Quotations" },
            { key: "quotation.delete", labelBn: "কোটেশন রেকর্ড মোছা", labelEn: "Delete Quotations" },
            { key: "delivery.view", labelBn: "ডেলিভারি ও কুরিয়ার ট্র্যাকিং দেখা", labelEn: "View Courier & Deliveries" },
            { key: "delivery.create", labelBn: "নতুন হোম ডেলিভারি বুকিং", labelEn: "Create Delivery Bookings" },
            { key: "delivery.update_status", labelBn: "ডেলিভারি স্ট্যাটাস ও COD সেটেলমেন্ট", labelEn: "Update Delivery & Settle COD" },
            { key: "delivery.delete", labelBn: "ডেলিভারি রেকর্ড মোছা", labelEn: "Delete Delivery Records" },
            { key: "warranty.view", labelBn: "ওয়ারেন্টি ও সিরিয়াল/IMEI যাচাই", labelEn: "View Warranty & Serial Lookup" },
            { key: "warranty.create", labelBn: "নতুন ওয়ারেন্টি / সার্ভিস টোকেন গ্রহণ", labelEn: "Create Warranty / Service Claims" },
            { key: "warranty.manage", labelBn: "ওয়ারেন্টি RMA স্ট্যাটাস ও সার্ভিস বিল", labelEn: "Manage RMA Status & Repair Fee" },
            { key: "warranty.delete", labelBn: "ওয়ারেন্টি ক্লেইম রেকর্ড মোছা", labelEn: "Delete Warranty Claims" }
          ]
        },
        {
          id: "customer",
          shortBn: "কাস্টমার/EMI/লয়্যালটি",
          shortEn: "Customers/EMI/Loyalty",
          titleBn: "👥 ৩. কাস্টমার, বাকি খাতা, কিস্তি (EMI) ও লয়্যালটি কুপন",
          titleEn: "👥 3. Customers, Due Ledger, EMI Plans & Loyalty Coupons",
          perms: [
            { key: "customer.view", labelBn: "কাস্টমার তালিকা ও লেজার দেখা", labelEn: "View Customer Accounts" },
            { key: "customer.hide_phone", labelBn: "কাস্টমারের ফোন নম্বর গোপন রাখা", labelEn: "Mask Customer Phone Numbers" },
            { key: "customer.add", labelBn: "নতুন কাস্টমার যুক্ত করা", labelEn: "Create New Customers" },
            { key: "customer.edit_customer", labelBn: "কাস্টমার তথ্য এডিট করা", labelEn: "Edit Customer Details" },
            { key: "customer.delete", labelBn: "কাস্টমার ডিলিট করা", labelEn: "Delete Customers" },
            { key: "customer.due_collection", labelBn: "কাস্টমার হতে বাকি টাকা আদায়", labelEn: "Collect Customer Due Payments" },
            { key: "customer.advance_refund", labelBn: "অগ্রিম জমার টাকা ফেরত দেওয়া", labelEn: "Refund Customer Advance" },
            { key: "customer.due_forgive", labelBn: "বকেয়া মওকুফ / ডিসকাউন্ট ওয়েভার", labelEn: "Forgive / Waive Customer Dues" },
            { key: "customer.credit_limit_edit", labelBn: "কাস্টমারের ক্রেডিট লিমিট পরিবর্তন", labelEn: "Modify Customer Credit Limit" },
            { key: "customer.due_adjust", labelBn: "কাস্টমার বকেয়া ম্যানুয়াল সমন্বয়", labelEn: "Manual Customer Due Adjustment" },
            { key: "customer.followup_promise", labelBn: "কাস্টমার তাগাদা তালিকা ও ওয়াদার তারিখ ব্যবস্থাপনা", labelEn: "Manage Due Promise Dates & Daily Follow-up" },
            { key: "emi.view", labelBn: "কিস্তি (EMI) খাতা ও শিডিউল দেখা", labelEn: "View EMI Installment Ledger" },
            { key: "emi.create", labelBn: "নতুন কিস্তি (EMI) প্ল্যান খোলা", labelEn: "Create New EMI Plans" },
            { key: "emi.collect", labelBn: "মাসিক কিস্তির টাকা আদায় করা", labelEn: "Collect EMI Installments" },
            { key: "emi.edit", labelBn: "কিস্তি প্ল্যান সংশোধন / রিশিডিউল", labelEn: "Edit / Reschedule EMI Plans" },
            { key: "emi.delete", labelBn: "কিস্তি (EMI) হিসাব মোছা", labelEn: "Delete EMI Plans" },
            { key: "loyalty.view", labelBn: "লয়্যালটি পয়েন্ট ও কুপন সেন্টার দেখা", labelEn: "View Loyalty & Coupon Center" },
            { key: "loyalty.manage_points", labelBn: "লয়্যালটি পয়েন্ট ও মেম্বারশিপ সমন্বয়", labelEn: "Manage Loyalty Points & Tiers" },
            { key: "coupon.create", labelBn: "নতুন ডিসকাউন্ট কুপন তৈরি ও এডিট", labelEn: "Create & Edit Discount Coupons" },
            { key: "coupon.delete", labelBn: "ডিসকাউন্ট কুপন মুছে ফেলা", labelEn: "Delete Discount Coupons" }
          ]
        },
        {
          id: "inventory",
          shortBn: "স্টক/কম্বো/অডিট/ড্যামেজ",
          shortEn: "Inventory/Audit/Damage",
          titleBn: "📦 ৪. ইনভেন্টরি, কম্বো প্যাক, স্টক অডিট ও ড্যামেজ খাতা",
          titleEn: "📦 4. Inventory, Combo Packs, Stock Audit & Damage Register",
          perms: [
            { key: "inventory.view", labelBn: "পণ্য ক্যাটালগ ও স্টক দেখা", labelEn: "View Product Catalog & Stock" },
            { key: "inventory.add", labelBn: "নতুন পণ্য যুক্ত করা", labelEn: "Add New Products" },
            { key: "inventory.edit_product", labelBn: "পণ্য তথ্য ও বিক্রয়মূল্য এডিট", labelEn: "Edit Product Details & Price" },
            { key: "inventory.delete_product", labelBn: "পণ্য ডিলিট করা", labelEn: "Delete Products" },
            { key: "inventory.view_cost_price", labelBn: "পণ্যের কেনা দাম (Cost) দেখা", labelEn: "View Purchasing Cost Price" },
            { key: "inventory.change_cost_price", labelBn: "পণ্যের কেনা দাম পরিবর্তন করা", labelEn: "Modify Purchasing Cost Price" },
            { key: "inventory.stock_adjustment", labelBn: "ম্যানুয়াল স্টক সমন্বয় করা", labelEn: "Manual Stock Adjustment" },
            { key: "inventory.barcode_print", labelBn: "বারকোড ও প্রাইস স্টিকার প্রিন্ট", labelEn: "Print Barcode Stickers" },
            { key: "category.view", labelBn: "ক্যাটাগরি ও পরিমাপ একক দেখা", labelEn: "View Categories & Units" },
            { key: "category.manage", labelBn: "ক্যাটাগরি তৈরি ও এডিট করা", labelEn: "Create & Edit Categories" },
            { key: "category.delete", labelBn: "ক্যাটাগরি মুছে ফেলা", labelEn: "Delete Categories" },
            { key: "unit.manage", labelBn: "পরিমাপের একক (Unit) তৈরি ও এডিট", labelEn: "Create & Edit Units" },
            { key: "unit.delete", labelBn: "পরিমাপের একক মুছে ফেলা", labelEn: "Delete Measurement Units" },
            { key: "batch.view", labelBn: "ব্যাচ, লট ও মেয়াদ তালিকা দেখা", labelEn: "View Batches & Expiry Alerts" },
            { key: "batch.add", labelBn: "নতুন ব্যাচ যুক্ত করা", labelEn: "Add Product Batches" },
            { key: "batch.edit_expiry", labelBn: "ব্যাচ ও মেয়াদ তারিখ সংশোধন", labelEn: "Edit Batch & Expiry Dates" },
            { key: "batch.delete_batch", labelBn: "ব্যাচ রেকর্ড মুছে ফেলা", labelEn: "Delete Batch Records" },
            { key: "combo.view", labelBn: "কম্বো ও বান্ডেল প্যাক ক্যাটালগ দেখা", labelEn: "View Combo & Bundle Packs" },
            { key: "combo.manage", labelBn: "নতুন কম্বো প্যাক তৈরি ও এডিট", labelEn: "Create & Edit Combo Packs" },
            { key: "combo.delete", labelBn: "কম্বো প্যাক মুছে ফেলা", labelEn: "Delete Combo Packs" },
            { key: "stock_audit.view", labelBn: "ফিজিক্যাল স্টক অডিট শিট দেখা", labelEn: "View Physical Stock Audit" },
            { key: "stock_audit.create", labelBn: "বাস্তব স্টক গণনা ও অডিট সাবমিট", labelEn: "Perform Stock Audit Count" },
            { key: "stock_audit.reconcile", labelBn: "অডিট গরমিল স্টকে অটো-সমন্বয়", labelEn: "Reconcile Audit Stock Variance" },
            { key: "stock_audit.delete", labelBn: "স্টক অডিট রেকর্ড মোছা", labelEn: "Delete Stock Audit Records" },
            { key: "damage.view", labelBn: "ড্যামেজ ও রাইট-অফ খাতা দেখা", labelEn: "View Damage & Write-Off Register" },
            { key: "damage.create", labelBn: "নতুন ড্যামেজ / নষ্ট ভাউচার এন্ট্রি", labelEn: "Create Damage Write-Off Voucher" },
            { key: "damage.delete", labelBn: "ড্যামেজ ভাউচার রিভার্স / মোছা", labelEn: "Reverse / Delete Damage Voucher" }
          ]
        },
        {
          id: "purchase",
          shortBn: "ক্রয়/PO/মহাজন",
          shortEn: "Purchase/PO/Suppliers",
          titleBn: "🚚 ৫. পণ্য ক্রয়, পারচেজ অর্ডার (PO), স্মার্ট ফর্দ ও মহাজন",
          titleEn: "🚚 5. Purchases, Purchase Orders (PO), Smart Reorder & Suppliers",
          perms: [
            { key: "purchase.view", labelBn: "ক্রয় চালান ও মহাজন তালিকা দেখা", labelEn: "View Purchases & Suppliers" },
            { key: "purchase.add", labelBn: "নতুন পণ্য ক্রয় চালান এন্ট্রি", labelEn: "Create Purchase Bills" },
            { key: "purchase.edit", labelBn: "ক্রয় চালান ও মহাজন এডিট করা", labelEn: "Edit Purchase Bills & Suppliers" },
            { key: "purchase.delete", labelBn: "ক্রয় চালান বা মহাজন মোছা", labelEn: "Delete Purchases or Suppliers" },
            { key: "purchase.return", labelBn: "ক্রয় ফেরত (Purchase Return) করা", labelEn: "Process Purchase Returns" },
            { key: "supplier.payment", labelBn: "মহাজনকে বকেয়া টাকা পরিশোধ", labelEn: "Pay Supplier Dues" },
            { key: "supplier.due_adjust", labelBn: "মহাজন দেনা ম্যানুয়াল সমন্বয়", labelEn: "Manual Supplier Due Adjustment" },
            { key: "reorder.view", labelBn: "স্মার্ট রি-অর্ডার ও শর্ট-লিস্ট ফর্দ দেখা", labelEn: "View Smart Reorder Short-List" },
            { key: "po.view", labelBn: "ক্রয় অর্ডার / চাহিদাপত্র (PO) দেখা", labelEn: "View Purchase Orders (PO)" },
            { key: "po.create", labelBn: "নতুন পারচেজ অর্ডার (PO) তৈরি ও প্রিন্ট", labelEn: "Create & Print Purchase Orders" },
            { key: "po.receive", labelBn: "PO থেকে এক ক্লিকে স্টক গ্রহণ (Stock-In)", labelEn: "Receive Stock from PO" },
            { key: "po.delete", labelBn: "পারচেজ অর্ডার (PO) মোছা", labelEn: "Delete Purchase Orders" }
          ]
        },
        {
          id: "banking",
          shortBn: "ব্যাংক/চেক/ক্লোজিং",
          shortEn: "Bank/Cheque/Closing",
          titleBn: "🏦 ৬. ব্যাংক, ওয়ালেট, চেক ক্লিয়ারিং (PDC) ও ক্যাশ ক্লোজিং",
          titleEn: "🏦 6. Banking, Digital Wallets, PDC Cheques & Cash Closing",
          perms: [
            { key: "banking.view", labelBn: "ব্যাংক ও মোবাইল ওয়ালেট খতিয়ান দেখা", labelEn: "View Bank & Wallet Ledgers" },
            { key: "banking.deposit", labelBn: "ব্যাংক বা ওয়ালেটে টাকা জমা দেওয়া", labelEn: "Deposit Funds to Bank/Wallet" },
            { key: "banking.withdraw", labelBn: "ব্যাংক থেকে টাকা উত্তোলন / ক্যাশে আনা", labelEn: "Withdraw Funds from Bank" },
            { key: "banking.transfer", labelBn: "ব্যাংক ও মোবাইল ওয়ালেটের মধ্যে ফান্ড ট্রান্সফার (A/C to A/C)", labelEn: "Account-to-Account / Bank-to-MFS Transfer" },
            { key: "banking.edit_trx", labelBn: "ব্যাংক লেনদেন ও ট্রান্সফার সংশোধন (Edit)", labelEn: "Edit Bank & Wallet Transactions" },
            { key: "banking.manage_account", labelBn: "নতুন ব্যাংক একাউন্ট তৈরি ও এডিট", labelEn: "Create & Edit Bank Accounts" },
            { key: "banking.delete_trx", labelBn: "ব্যাংক লেনদেন বা একাউন্ট মোছা", labelEn: "Delete Bank Transactions/Accounts" },
            { key: "cheque.view", labelBn: "চেক ও PDC ক্লিয়ারিং খাতা দেখা", labelEn: "View Cheque & PDC Register" },
            { key: "cheque.create", labelBn: "নতুন পোস্ট-ডেটেড চেক (PDC) এন্ট্রি", labelEn: "Entry New Post-Dated Cheques" },
            { key: "cheque.clear_bounce", labelBn: "চেক ক্লিয়ারিং পাস বা বাউন্স আপডেট", labelEn: "Clear or Bounce Cheques" },
            { key: "cheque.delete", labelBn: "চেক খাতার রেকর্ড মুছে ফেলা", labelEn: "Delete Cheque Records" },
            { key: "closing.view", labelBn: "দৈনিক ক্যাশ ক্লোজিং ও রোকড় বই দেখা", labelEn: "View Cash Book & Daily Closing" },
            { key: "closing.submit", labelBn: "দিনের ক্যাশ হিসাব মিলকরণ ও ক্লোজ করা", labelEn: "Submit Daily Cash Closing" },
            { key: "closing.blind_cash_count", labelBn: "ব্লাইন্ড ক্যাশ ক্লোজিং (ব্যালেন্স গোপন)", labelEn: "Blind Cash Count (Hide Expected)" },
            { key: "closing.mid_day_drop", labelBn: "মিড-ডে ক্যাশ সেফ ড্রপ করা", labelEn: "Mid-Day Safe Cash Drop" },
            { key: "closing.reopen_day", labelBn: "ক্লোজ হওয়া দিনের হিসাব পুনরায় খোলা", labelEn: "Re-open Closed Day" },
            { key: "closing.withdraw_cash", labelBn: "ক্যাশ ড্রয়ার হতে টাকা উত্তোলন", labelEn: "Withdraw Cash from Drawer" },
            { key: "closing.view_net_profit", labelBn: "ক্লোজিংয়ে নিট লাভ দেখতে পারা", labelEn: "View Net Profit in Closing" }
          ]
        },
        {
          id: "expense",
          shortBn: "খরচ/মূলধন/সম্পদ",
          shortEn: "Expense/Capital/Assets",
          titleBn: "💸 ৭. খরচ, অন্যান্য আয়, মূলধন ও স্থায়ী সম্পদ (Fixed Assets)",
          titleEn: "💸 7. Expenses, Other Income, Capital & Fixed Assets",
          perms: [
            { key: "expense.view", labelBn: "খরচ ও অন্যান্য আয়ের খাতা দেখা", labelEn: "View Expenses & Other Income" },
            { key: "expense.add", labelBn: "দোকানের নতুন খরচ এন্ট্রি করা", labelEn: "Record Shop Expenses" },
            { key: "expense.edit", labelBn: "খরচ ও আয়ের এন্ট্রি সংশোধন করা", labelEn: "Edit Expense & Income Entries" },
            { key: "expense.delete_expense", labelBn: "খরচ বা আয়ের ভাউচার মুছে ফেলা", labelEn: "Delete Expense / Income Vouchers" },
            { key: "income.add", labelBn: "অন্যান্য আয় রেকর্ড করা", labelEn: "Record Other Operating Income" },
            { key: "recurring.manage", labelBn: "মাসিক ফিক্সড বিল ও রিপিটিং খরচ পরিচালনা", labelEn: "Manage Fixed Recurring Bills" },
            { key: "capital.manage", labelBn: "মালিকের মূলধন জমা ও উত্তোলন পরিচালনা", labelEn: "Manage Capital & Drawings" },
            { key: "asset.view", labelBn: "স্থায়ী সম্পদ (Fixed Assets) খাতা দেখা", labelEn: "View Fixed Assets Register" },
            { key: "asset.manage", labelBn: "নতুন স্থায়ী সম্পদ যোগ ও অবচয় চার্জ করা", labelEn: "Add Fixed Assets & Post Depreciation" },
            { key: "asset.dispose", labelBn: "স্থায়ী সম্পদ মুছে ফেলা / নিষ্পত্তি", labelEn: "Delete / Dispose Fixed Assets" }
          ]
        },
        {
          id: "hr",
          shortBn: "স্টাফ বেতন ও HR",
          shortEn: "HR & Payroll",
          titleBn: "👨‍💼 ৮. স্টাফ বেতন, হাজিরা, লোন ও ছুটি ব্যবস্থাপনা (HR & Payroll)",
          titleEn: "👨‍💼 8. Staff Payroll, Attendance, Loans & Leave Management",
          perms: [
            { key: "hr.view", labelBn: "স্টাফ বেতন, হাজিরা ও HR প্যানেল দেখা", labelEn: "View HR & Staff Payroll Center" },
            { key: "hr.manage_roster", labelBn: "কর্মচারী প্রোফাইল ও মূল বেতন সেটআপ", labelEn: "Manage Staff Roster & Base Salary" },
            { key: "hr.commission_bonus", labelBn: "POS বিক্রয় কমিশন (%) ও মাসিক টার্গেট বোনাস নির্ধারণ", labelEn: "Configure Sales Commission & Target Bonus" },
            { key: "hr.attendance", labelBn: "দৈনিক হাজিরা, ইন-আউট ও ওভারটাইম এন্ট্রি", labelEn: "Mark Attendance, In/Out & Overtime" },
            { key: "hr.salary_sheet", labelBn: "মাসিক অটো বেতন শিট তৈরি ও অনুমোদন", labelEn: "Generate Monthly Salary Sheets" },
            { key: "hr.pay_salary", labelBn: "বেতন, অগ্রিম ও বোনাস প্রদান করা", labelEn: "Disburse Salary, Advance & Bonus" },
            { key: "hr.loans", labelBn: "স্টাফ লোন মঞ্জুর ও কিস্তি কর্তন পরিচালনা", labelEn: "Manage Staff Loans & EMI Deduction" },
            { key: "hr.leaves", labelBn: "স্টাফ ছুটি এন্ট্রি ও অনুমোদন করা", labelEn: "Approve & Manage Staff Leaves" },
            { key: "hr.delete_record", labelBn: "বেতন, লোন বা কর্মচারী রেকর্ড মোছা", labelEn: "Delete HR / Payroll Records" }
          ]
        },
        {
          id: "reports",
          shortBn: "রিপোর্ট/অ্যাকাউন্টিং/ভ্যাট",
          shortEn: "Reports/Accounting/VAT",
          titleBn: "⚖️ ৯. ব্যবসায়িক রিপোর্ট, ডাবল-এন্ট্রি অ্যাকাউন্টিং ও ভ্যাট লেজার",
          titleEn: "⚖️ 9. Business Reports, Double-Entry Accounting & VAT Ledger",
          perms: [
            { key: "reports.view", labelBn: "ব্যবসায়িক রিপোর্ট প্যানেল দেখা", labelEn: "Access Business Reports Panel" },
            { key: "reports.view_profit_loss", labelBn: "লাভ-ক্ষতি (Profit & Loss) রিপোর্ট দেখা", labelEn: "View Profit & Loss Statements" },
            { key: "reports.stock_valuation", labelBn: "স্টক মূল্যায়ন (Valuation) রিপোর্ট দেখা", labelEn: "View Stock Valuation Report" },
            { key: "reports.export_excel_pdf", labelBn: "রিপোর্ট এক্সেল/CSV ও প্রিন্ট এক্সপোর্ট", labelEn: "Export & Print Financial Reports" },
            { key: "accounting.view", labelBn: "ট্রায়াল ব্যালেন্স, লেজার ও ব্যালেন্স শিট দেখা", labelEn: "View Trial Balance, GL & Balance Sheet" },
            { key: "accounting.journal_entry", labelBn: "ম্যানুয়াল জার্নাল ভাউচার এন্ট্রি ও মোছা", labelEn: "Post & Manage Manual Journal Entries" },
            { key: "accounting.reconcile", labelBn: "১৪-পয়েন্ট ফিন্যান্সিয়াল অডিট ও কমপ্লায়েন্স", labelEn: "Run 14-Point System Audit & Reconcile" },
            { key: "vat.view", labelBn: "ভ্যাট ও ট্যাক্স খতিয়ান (VAT Ledger) দেখা", labelEn: "View Sales Tax & VAT Ledger" },
            { key: "vat.challan_entry", labelBn: "সরকারি ভ্যাট ট্রেজারি চালান জমা ও মোছা", labelEn: "Record & Manage VAT Treasury Challans" }
          ]
        },
        {
          id: "security",
          shortBn: "সিকিউরিটি/ব্যাকআপ/সেটিংস",
          shortEn: "Security/Backup/Settings",
          titleBn: "🛡️ ১০. সিকিউরিটি, অডিট লগ, ব্যাকআপ, রিসাইকেল বিন ও সিস্টেম",
          titleEn: "🛡️ 10. Security, Audit Logs, Backup, Recycle Bin & Settings",
          perms: [
            { key: "security.view", labelBn: "সিকিউরিটি ও স্টাফ প্যানেল দেখা", labelEn: "View Security & Staff Panel" },
            { key: "security.add_user", labelBn: "নতুন স্টাফ তৈরি ও পারমিশন পরিবর্তন", labelEn: "Create Staff & Edit Permissions" },
            { key: "security.reset_2fa", labelBn: "স্টাফের 2FA কিউআর রিসেট করা", labelEn: "Reset Staff 2FA Authenticator" },
            { key: "security.view_audit_logs", labelBn: "সিকিউরিটি ও অ্যাক্টিভিটি অডিট লগ দেখা", labelEn: "View Activity & Audit Trail Logs" },
            { key: "recycle_bin.view", labelBn: "স্মার্ট রিসাইকেল বিন তালিকা দেখা", labelEn: "View Smart Recycle Bin" },
            { key: "security.recycle_bin_restore", labelBn: "রিসাইকেল বিন থেকে ফাইল পুনরুদ্ধার (Restore)", labelEn: "Restore Items from Recycle Bin" },
            { key: "recycle_bin.empty", labelBn: "রিসাইকেল বিন থেকে স্থায়ীভাবে মুছে ফেলা", labelEn: "Permanently Delete from Recycle Bin" },
            { key: "settings.shop_config", labelBn: "দোকানের মূল সেটিংস ও প্রিন্টার কনফিগ পরিবর্তন", labelEn: "Modify Shop & Printer Settings" },
            { key: "settings.database_backup", labelBn: "ডাটাবেজ ব্যাকআপ ডাউনলোড ও রিস্টোর করা", labelEn: "Database Backup & Restore Studio" },
            { key: "fiscal.year_close", labelBn: "বাৎসরিক ক্লোজিং ও অর্থবছর লক/আনলক", labelEn: "Fiscal Year Closing & Period Lock" }
          ]
        }
      ];
    },

    getStaffPermSummary(user, isBn = true) {
      const groups = this.getPermissionGroups();
      let totalCount = 0;
      let activeCount = 0;
      const activeGroupNames = [];

      if (!user || user.role === "owner" || user.username === "admin") {
        groups.forEach(g => { totalCount += g.perms.length; });
        return {
          isOwner: true,
          activeCount: totalCount,
          totalCount: totalCount,
          percent: 100,
          summaryText: isBn ? "সকল ১০টি মডিউল গ্রুপে ১০০% অ্যাক্সেস" : "100% access across all 10 module groups"
        };
      }

      const perms = user.permissions || {};
      groups.forEach(grp => {
        let grpActive = 0;
        grp.perms.forEach(p => {
          totalCount++;
          if (perms[p.key]) {
            activeCount++;
            grpActive++;
          }
        });
        if (grpActive > 0) {
          activeGroupNames.push(isBn ? `${grp.shortBn} (${grpActive})` : `${grp.shortEn} (${grpActive})`);
        }
      });

      const percent = totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0;
      const summaryText = activeGroupNames.length > 0
        ? activeGroupNames.join(" • ")
        : (isBn ? "কোনো পারমিশন সক্রিয় নেই" : "No active permissions");

      return {
        isOwner: false,
        activeCount,
        totalCount,
        percent,
        summaryText
      };
    },

    getViewPermKey(view) {
      const viewPermMap = {
        sales: "pos.view",
        sales_returns: "sales.sales_return",
        products: "inventory.view",
        stock_history: "inventory.view",
        purchases: "purchase.view",
        purchase_returns: "purchase.return",
        customers: "customer.view",
        suppliers: "purchase.view",
        due: "customer.view",
        cash_closing: "closing.view",
        cash_ledger: "closing.view",
        cash_book: "closing.view",
        bank_ledger: "banking.view",
        banking: "banking.view",
        reports: "reports.view",
        vat_ledger: "vat.view",
        inventory_valuation: "reports.stock_valuation",
        expiry: "batch.view",
        expenses: "expense.view",
        income: "expense.view",
        invoices: "sales.view",
        capital: "capital.manage",
        batches: "batch.view",
        recurring: "recurring.manage",
        categories: "category.view",
        units: "category.view",
        barcode: "inventory.barcode_print",
        security: "security.view",
        settings: "settings.shop_config",
        thermal_printer: "settings.shop_config",
        backup: "settings.database_backup",
        recycle_bin: "recycle_bin.view",
        audit: "accounting.reconcile",
        staff_payroll: "hr.view",
        quotations: "quotation.view",
        purchase_orders: "po.view",
        stock_audit: "stock_audit.view",
        emi_ledger: "emi.view",
        deliveries: "delivery.view",
        warranty_center: "warranty.view",
        warranty_lookup: "warranty.view",
        damage_register: "damage.view",
        damage_writeoff: "damage.view",
        cheque_register: "cheque.view",
        smart_reorder: "reorder.view",
        loyalty_center: "loyalty.view",
        loyalty_credit: "loyalty.view",
        fixed_assets: "asset.view",
        fiscal_closing: "fiscal.year_close"
      };
      return viewPermMap[view] || null;
    },

    getSubActionPermKey(actionKey) {
      const subMap = {
        cash_ledger: "closing.view",
        cash_closing: "closing.view",
        bank_ledger: "banking.view",
        bank_add: "banking.manage_account",
        bank_deposit: "banking.deposit",
        bank_withdraw: "banking.withdraw",
        bank_transfer: "banking.transfer",
        capital: "capital.manage",
        capital_add: "capital.manage",
        drawing_add: "capital.manage",
        expenses: "expense.view",
        income: "expense.view",
        recurring: "recurring.manage",
        due_customers: "customer.view",
        due_followup: "customer.followup_promise",
        due_suppliers: "purchase.view",
        due_history: "customer.view",
        emi_ledger: "emi.view",
        emi_new_modal: "emi.create",
        staff_payroll: "hr.view",
        staff_attendance_tab: "hr.attendance",
        staff_salary_sheet_tab: "hr.salary_sheet",
        staff_loans_tab: "hr.loans",
        staff_leaves_tab: "hr.leaves",
        staff_pay_modal: "hr.pay_salary",
        cheque_register: "cheque.view",
        cheque_new_modal: "cheque.create",
        fixed_assets: "asset.view",
        asset_new_modal: "asset.manage",
        purchases: "purchase.view",
        purchase_orders: "po.view",
        po_new_modal: "po.create",
        purchase_returns: "purchase.return",
        purchase_return_new: "purchase.return",
        suppliers: "purchase.view",
        batches: "batch.view",
        expiry: "batch.view",
        stock_history: "inventory.view",
        stock_audit: "stock_audit.view",
        stock_audit_history: "stock_audit.view",
        products: "inventory.view",
        smart_reorder: "reorder.view",
        damage_register: "damage.view",
        damage_writeoff: "damage.view",
        damage_new_modal: "damage.create",
        sales: "pos.view",
        quotations: "quotation.view",
        quotation_new_modal: "quotation.create",
        deliveries: "delivery.view",
        delivery_new_modal: "delivery.create",
        sales_returns: "sales.sales_return",
        sales_return_new: "sales.sales_return",
        warranty_center: "warranty.view",
        warranty_lookup: "warranty.view",
        warranty_new_modal: "warranty.create",
        customers: "customer.view",
        loyalty_center: "loyalty.view",
        loyalty_credit: "loyalty.view",
        coupon_new_modal: "coupon.create",
        barcode: "inventory.barcode_print",
        invoices_all: "sales.view",
        invoices_sales: "sales.view",
        invoices_purchases: "purchase.view",
        invoices_expenses: "expense.view",
        reports: "reports.view",
        acc_trial_balance: "accounting.view",
        acc_statements: "accounting.view",
        acc_ledger: "accounting.view",
        acc_journal: "accounting.journal_entry",
        acc_reconciliation: "accounting.reconcile",
        inventory_valuation: "reports.stock_valuation",
        vat_ledger: "vat.view",
        fiscal_closing: "fiscal.year_close",
        audit: "accounting.reconcile",
        audit_diagnostics: "accounting.reconcile",
        audit_certificate: "accounting.reconcile",
        security: "security.view",
        categories: "category.view",
        units: "category.view",
        backup: "settings.database_backup",
        recycle_bin: "recycle_bin.view",
        settings: "settings.shop_config",
        thermal_printer: "settings.shop_config"
      };
      return subMap[actionKey] || this.getViewPermKey(actionKey) || null;
    },

    getSubActionTitle(actionKey, isBn = true) {
      const titlesBn = {
        bank_add: "নতুন ব্যাংক একাউন্ট যোগ",
        bank_deposit: "ব্যাংকে টাকা জমা",
        bank_withdraw: "ব্যাংক হতে টাকা উত্তোলন",
        bank_transfer: "ব্যাংক ও মোবাইল ওয়ালেটের মধ্যে ফান্ড ট্রান্সফার",
        due_followup: "কাস্টমার তাগাদা তালিকা ও ওয়াদা ট্র্যাকার",
        capital_add: "নতুন মূলধন জমা",
        drawing_add: "মালিকের ব্যক্তিগত উত্তোলন",
        emi_new_modal: "নতুন কিস্তি (EMI) প্ল্যান তৈরি",
        staff_attendance_tab: "স্টাফ হাজিরা ও ওভারটাইম",
        staff_salary_sheet_tab: "মাসিক অটো বেতন শিট",
        staff_loans_tab: "স্টাফ লোন ও কিস্তি খাতা",
        staff_leaves_tab: "স্টাফ ছুটি ব্যবস্থাপনা",
        staff_pay_modal: "স্টাফ বেতন ও অগ্রিম প্রদান",
        cheque_new_modal: "নতুন চেক (PDC) এন্ট্রি",
        asset_new_modal: "নতুন স্থায়ী সম্পদ যোগ",
        po_new_modal: "নতুন ক্রয় অর্ডার (PO) তৈরি",
        purchase_return_new: "নতুন ক্রয় ফেরত এন্ট্রি",
        damage_new_modal: "নতুন ড্যামেজ রাইট-অফ ভাউচার",
        combo_new_modal: "নতুন কম্বো প্যাক তৈরি",
        quotation_new_modal: "নতুন প্রাইস কোটেশন তৈরি",
        delivery_new_modal: "নতুন ডেলিভারি বুকিং",
        sales_return_new: "নতুন বিক্রয় ফেরত",
        warranty_new_modal: "নতুন ওয়ারেন্টি / সার্ভিস গ্রহণ",
        coupon_new_modal: "নতুন ডিসকাউন্ট কুপন তৈরি",
        acc_trial_balance: "ট্রায়াল ব্যালেন্স (রেওয়ামিল)",
        acc_statements: "আর্থিক বিবরণী (P&L ও ব্যালেন্স শিট)",
        acc_ledger: "জেনারেল লেজার (খতিয়ান)",
        acc_journal: "জার্নাল ভাউচার রেজিস্টার",
        acc_reconciliation: "১৪-পয়েন্ট রিকনসিলিয়েশন অডিট",
        fiscal_closing: "বাৎসরিক ক্লোজিং ও অর্থবছর লক"
      };
      const titlesEn = {
        bank_add: "Add Bank Account",
        bank_deposit: "Bank Deposit",
        bank_withdraw: "Bank Withdrawal",
        bank_transfer: "Account-to-Account Transfer",
        due_followup: "Customer Due Follow-up & Promise Tracker",
        capital_add: "Add Capital",
        drawing_add: "Owner Drawing",
        emi_new_modal: "Create New EMI Plan",
        staff_attendance_tab: "Staff Attendance & Overtime",
        staff_salary_sheet_tab: "Monthly Salary Sheet",
        staff_loans_tab: "Staff Loans & EMI",
        staff_leaves_tab: "Staff Leave Management",
        staff_pay_modal: "Pay Staff Salary / Advance",
        cheque_new_modal: "Entry New Cheque (PDC)",
        asset_new_modal: "Add Fixed Asset",
        po_new_modal: "Create Purchase Order (PO)",
        purchase_return_new: "New Purchase Return",
        damage_new_modal: "New Damage Write-Off Voucher",
        combo_new_modal: "Create Combo Pack",
        quotation_new_modal: "Create Price Quotation",
        delivery_new_modal: "New Delivery Booking",
        sales_return_new: "New Sales Return",
        warranty_new_modal: "New Warranty / Service Claim",
        coupon_new_modal: "Create Discount Coupon",
        acc_trial_balance: "Trial Balance",
        acc_statements: "Financial Statements (P&L / BS)",
        acc_ledger: "General Ledger",
        acc_journal: "Journal Entry Register",
        acc_reconciliation: "14-Point Reconciliation Audit",
        fiscal_closing: "Fiscal Year Closing & Lock"
      };
      return isBn ? (titlesBn[actionKey] || actionKey) : (titlesEn[actionKey] || actionKey);
    },

    // Ensure default users exist in IndexedDB & auto-sync new permission keys
    async ensureDefaultUsers(options = {}) {
      try {
        let remoteUsersDirectory = [];
        if (window.SelfHostedSync && typeof window.SelfHostedSync.fetchLockScreenDirectory === "function") {
          remoteUsersDirectory = await window.SelfHostedSync.fetchLockScreenDirectory();
        }
        let users = await dbGetAll("users");
        if (!users || users.length === 0) {
          // If first-run setup is in-progress / required, do NOT auto-seed dummy users!
          if (options && options.skipAutoLock) {
            return;
          }
          const setupCompleted = localStorage.getItem("smp_setup_completed") === "true";
          if (!setupCompleted) {
            return;
          }
          // Disaster fallback only if setup was marked complete but users store is empty
          const ownerUser = {
            id: "usr_owner_root",
            username: "admin",
            name: "দোকানের মালিক (Owner)",
            role: "owner",
            passwordHash: this.hashString("admin"),
            twoFactorSecret: this.generate2FASecret(),
            twoFactorEnabled: false,
            status: "active",
            permissions: Object.assign({}, this.DEFAULT_ROLE_PERMS.owner),
            createdAt: new Date().toISOString(),
            lastLogin: new Date().toISOString()
          };

          await dbPut("users", ownerUser);
          users = [ownerUser];
        } else {
          // Seed default admin password only if missing — never overwrite user-configured PIN/Password
          const adminUser = users.find(u => u.username === "admin" || u.role === "owner");
          if (adminUser && !adminUser.passwordHash) {
            adminUser.passwordHash = this.hashString("admin");
            await dbPut("users", adminUser);
          }
        }
        // Auto-migrate new permission keys & purge any legacy pin fields from all users
        for (const u of (users || [])) {
          let needsSave = false;
          if (u.pin !== undefined) {
            delete u.pin;
            needsSave = true;
          }
          const rolePreset = this.DEFAULT_ROLE_PERMS[u.role] || this.DEFAULT_ROLE_PERMS.cashier;
          if (!u.permissions || typeof u.permissions !== "object") {
            u.permissions = Object.assign({}, rolePreset);
            needsSave = true;
          } else {
            for (const k of Object.keys(rolePreset)) {
              if (u.permissions[k] === undefined) {
                u.permissions[k] = (u.role === "owner") ? true : !!rolePreset[k];
                needsSave = true;
              }
            }
          }
          if (needsSave) {
            await dbPut("users", u);
          }
        }

        // Secure Session Restore: Persist active user state across page reloads, never allow unauthenticated dashboard access
        const activeUsers = (users || []).filter(u => u && u.status !== "inactive");
        const storedUserId = localStorage.getItem("smp_current_user_id") || localStorage.getItem("smp_active_user_id");
        const isLockedState = localStorage.getItem("smp_app_is_locked") === "true";

        // When online and synced to a live server without an in-memory Bearer token (e.g. after full reload or APK restart),
        // require unlock so a verified session token & real-time WebSocket stream are established immediately.
        const isServerSyncedMode = window.SelfHostedSync && typeof window.SelfHostedSync.isStandaloneOffline === "function" && !window.SelfHostedSync.isStandaloneOffline();
        const hasServerSession = window.SelfHostedSync && typeof window.SelfHostedSync.isAuthenticated === "function" && window.SelfHostedSync.isAuthenticated();
        const serverReachableOnline = Array.isArray(remoteUsersDirectory) && remoteUsersDirectory.length > 0;
        const needsServerReauth = Boolean(isServerSyncedMode && !hasServerSession && serverReachableOnline);

        let active = null;
        if (this.currentUser && activeUsers.some(u => u.id === this.currentUser.id) && !needsServerReauth) {
          active = activeUsers.find(u => u.id === this.currentUser.id);
        } else if (storedUserId && !isLockedState && !needsServerReauth) {
          active = activeUsers.find(u => u.id === storedUserId);
        }

        if (active && !isLockedState) {
          this.currentUser = active;
          localStorage.setItem("smp_current_user_id", active.id);
          localStorage.setItem("smp_active_user_id", active.id);
          this.isLocked = false;
          this.updateHeaderUI();
        } else {
          this.currentUser = null;
          localStorage.removeItem("smp_current_user_id");
          localStorage.removeItem("smp_active_user_id");
          if (!options || !options.skipAutoLock) {
            localStorage.setItem("smp_app_is_locked", "true");
            this.isLocked = true;
            this.updateHeaderUI();
            await this.lockAppNow();
          }
        }
      } catch (err) {
        console.warn("User init error:", err);
      }
    },

    // Simple robust hash for passwords
    hashString(str) {
      let hash = 5381;
      const clean = String(str || "");
      for (let i = 0; i < clean.length; i++) {
        hash = ((hash << 5) + hash) + clean.charCodeAt(i);
        hash = hash & hash;
      }
      return "smp_h_" + Math.abs(hash).toString(16);
    },

    // Generate Cryptographically Secure Base32 2FA Secret Key (RFC 6238 / CSPRNG)
    generate2FASecret() {
      const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
      let secret = "";
      const randomBytes = new Uint8Array(16);
      if (typeof crypto !== "undefined" && crypto.getRandomValues) {
        crypto.getRandomValues(randomBytes);
        for (let i = 0; i < 16; i++) {
          secret += chars.charAt(randomBytes[i] % chars.length);
        }
      } else {
        for (let i = 0; i < 16; i++) {
          secret += chars.charAt(Math.floor(Math.random() * chars.length));
        }
      }
      return secret;
    },

    // RFC 6238 TOTP Calculation (100% Offline HMAC-SHA1 in pure JS)
    base32Decode(base32) {
      const b32 = base32.toUpperCase().replace(/=+$/, "");
      const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
      let bits = 0;
      let val = 0;
      let output = [];
      for (let i = 0; i < b32.length; i++) {
        const c = b32.charAt(i);
        const idx = alphabet.indexOf(c);
        if (idx === -1) continue;
        val = (val << 5) | idx;
        bits += 5;
        if (bits >= 8) {
          output.push((val >> (bits - 8)) & 255);
          bits -= 8;
        }
      }
      return new Uint8Array(output);
    },

    // SHA1 implementation for TOTP
    sha1(bytes) {
      function rotl(n, s) { return (n << s) | (n >>> (32 - s)); }
      let len = bytes.length;
      let words = [];
      for (let i = 0; i < len; i++) {
        words[i >> 2] |= bytes[i] << (24 - (i % 4) * 8);
      }
      words[len >> 2] |= 0x80 << (24 - (len % 4) * 8);
      words[(((len + 8) >> 6) << 4) + 15] = len * 8;

      let h0 = 0x67452301, h1 = 0xEFCDAB89, h2 = 0x98BADCFE, h3 = 0x10325476, h4 = 0xC3D2E1F0;
      let w = new Array(80);

      for (let i = 0; i < words.length; i += 16) {
        for (let j = 0; j < 16; j++) w[j] = words[i + j] || 0;
        for (let j = 16; j < 80; j++) w[j] = rotl(w[j - 3] ^ w[j - 8] ^ w[j - 14] ^ w[j - 16], 1);

        let a = h0, b = h1, c = h2, d = h3, e = h4;
        for (let j = 0; j < 80; j++) {
          let f, k;
          if (j < 20) { f = (b & c) | ((~b) & d); k = 0x5A827999; }
          else if (j < 40) { f = b ^ c ^ d; k = 0x6ED9EBA1; }
          else if (j < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8F1BBCDC; }
          else { f = b ^ c ^ d; k = 0xCA62C1D6; }

          let temp = (rotl(a, 5) + f + e + k + w[j]) & 0xFFFFFFFF;
          e = d; d = c; c = rotl(b, 30); b = a; a = temp;
        }
        h0 = (h0 + a) & 0xFFFFFFFF;
        h1 = (h1 + b) & 0xFFFFFFFF;
        h2 = (h2 + c) & 0xFFFFFFFF;
        h3 = (h3 + d) & 0xFFFFFFFF;
        h4 = (h4 + e) & 0xFFFFFFFF;
      }

      let res = new Uint8Array(20);
      let hs = [h0, h1, h2, h3, h4];
      for (let i = 0; i < 5; i++) {
        res[i * 4] = (hs[i] >> 24) & 255;
        res[i * 4 + 1] = (hs[i] >> 16) & 255;
        res[i * 4 + 2] = (hs[i] >> 8) & 255;
        res[i * 4 + 3] = hs[i] & 255;
      }
      return res;
    },

    hmacSha1(keyBytes, msgBytes) {
      const blockSize = 64;
      let k = keyBytes;
      if (k.length > blockSize) k = this.sha1(k);
      let keyPad = new Uint8Array(blockSize);
      keyPad.set(k);

      let oKeyPad = new Uint8Array(blockSize);
      let iKeyPad = new Uint8Array(blockSize);
      for (let i = 0; i < blockSize; i++) {
        oKeyPad[i] = keyPad[i] ^ 0x5C;
        iKeyPad[i] = keyPad[i] ^ 0x36;
      }

      let inner = new Uint8Array(blockSize + msgBytes.length);
      inner.set(iKeyPad, 0);
      inner.set(msgBytes, blockSize);
      let innerHash = this.sha1(inner);

      let outer = new Uint8Array(blockSize + 20);
      outer.set(oKeyPad, 0);
      outer.set(innerHash, blockSize);
      return this.sha1(outer);
    },

    getTOTPCode(secret, timeOffsetSec = 0) {
      try {
        const cleanSecret = String(secret || "").toUpperCase().replace(/[^A-Z2-7]/g, "");
        if (cleanSecret.length < 8) return null;
        const key = this.base32Decode(cleanSecret);
        const epoch = Math.floor((Date.now() / 1000 + timeOffsetSec) / 30);
        const msg = new Uint8Array(8);
        let temp = epoch;
        for (let i = 7; i >= 0; i--) {
          msg[i] = temp & 255;
          temp = Math.floor(temp / 256);
        }

        const hash = this.hmacSha1(key, msg);
        const offset = hash[hash.length - 1] & 0x0F;
        const binary = ((hash[offset] & 0x7F) << 24) |
                       ((hash[offset + 1] & 0xFF) << 16) |
                       ((hash[offset + 2] & 0xFF) << 8) |
                       (hash[offset + 3] & 0xFF);

        const otp = binary % 1000000;
        return String(otp).padStart(6, "0");
      } catch (e) {
        return null;
      }
    },

    verifyTOTPCode(secret, inputCode) {
      if (!secret || !inputCode) return false;
      const clean = String(inputCode).trim().replace(/[^0-9]/g, "");
      if (clean.length !== 6) return false;

      // Allow -60s, -30s, 0s, +30s, +60s tolerance for clock drift
      const offsets = [0, -30, 30, -60, 60];
      for (let i = 0; i < offsets.length; i++) {
        const expected = this.getTOTPCode(secret, offsets[i]);
        if (expected && clean === expected) {
          return true;
        }
      }
      return false;
    },

    copyToClipboard(text, successMsg = "কপি করা হয়েছে 📋") {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          (this.showToast || window.showToast || showToast)(successMsg);
        }).catch(() => {
          this.fallbackCopyText(text, successMsg);
        });
      } else {
        this.fallbackCopyText(text, successMsg);
      }
    },

    fallbackCopyText(text, successMsg) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        (this.showToast || window.showToast || showToast)(successMsg);
      } catch(e) {
        (this.showToast || window.showToast || showToast)("কপি করতে সমস্যা হয়েছে");
      }
      document.body.removeChild(ta);
    },

    // Dynamic Standalone QR Code Generator Engine for Authenticator
    renderUserQRCodeSVG(secret, username = "admin") {
      const cleanSecret = String(secret || "").toUpperCase().replace(/[^A-Z2-7]/g, "");
      if (cleanSecret.length < 8) {
        return `<div style="padding:14px; font-size:12px; color:var(--text-muted);">QR unavailable</div>`;
      }
      const cleanUser = String(username || "admin").trim();
      const otpUri = "otpauth://totp/ShopManagementPro:" + encodeURIComponent(cleanUser) + "?secret=" + encodeURIComponent(cleanSecret) + "&issuer=ShopManagementPro";
      
      try {
        if (typeof window !== "undefined" && typeof window.qrcode === "function") {
          const qr = window.qrcode(0, "M");
          qr.addData(otpUri);
          qr.make();
          let svg = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
          svg = svg.replace("<svg ", `<svg width="180px" height="180px" style="display:inline-block; vertical-align:middle;" `);
          return `
            <div style="background:#ffffff; padding:12px; border-radius:12px; display:inline-block; box-shadow:0 4px 12px rgba(0,0,0,0.08); border:1px solid var(--border-color, #e2e8f0); text-align:center;">
              ${svg}
            </div>
          `;
        }
      } catch (err) {
        console.warn("Local QR Generator error:", err);
      }

      if (typeof generateQrSvg === "function") {
        return `
          <div style="background:#ffffff; padding:12px; border-radius:12px; display:inline-block; box-shadow:0 4px 12px rgba(0,0,0,0.08); border:1px solid var(--border-color, #e2e8f0); text-align:center;">
            ${generateQrSvg(otpUri, 180)}
          </div>
        `;
      }
      return `
        <div style="background:#ffffff; padding:14px; border-radius:12px; display:inline-block; border:1px solid var(--border-color, #e2e8f0); text-align:center;">
          <div style="font-size:12px; font-weight:600; color:#64748b;">QR Renderer Unavailable</div>
        </div>
      `;
    },

    // Resolve 2FA secret & username strictly from verified in-memory state or authorized DB record (never from DOM attributes)
    async _resolve2FAManualTarget(context, userId = "") {
      let secret = "";
      let username = "admin";

      if (context === "setup") {
        if (!this._setupDraft || this._setupDraft.twoFactorEnabled === false || !this._setupDraft.twoFactorSecret) return null;
        secret = this._setupDraft.twoFactorSecret;
        username = String(this._setupDraft.username || "admin").trim() || "admin";
      } else if (context === "rotate") {
        const st = this._change2FAState;
        if (!st || !st.verifiedActor || !st.pendingSecret) return null;
        secret = st.pendingSecret;
        username = String(st.targetUsername || "admin").trim() || "admin";
      } else if (context === "enable") {
        const st = this._enable2FAState;
        if (!st || !st.pendingSecret) return null;
        secret = st.pendingSecret;
        username = String(st.targetUsername || "admin").trim() || "admin";
      } else {
        const actor = this.currentUser;
        const resolvedId = userId || (actor && actor.id);
        if (!actor || !resolvedId) return null;
        const isOwner = actor.role === "owner" || actor.id === "usr_owner_root" || actor.id === "user_owner_default";
        if (!isOwner && String(actor.id) !== String(resolvedId)) return null;
        const u = await dbGet("users", resolvedId);
        if (!u || u.twoFactorEnabled === false || !u.twoFactorSecret) return null;
        secret = u.twoFactorSecret;
        username = String(u.username || "admin").trim() || "admin";
      }

      const cleanSecret = String(secret || "").toUpperCase().replace(/[^A-Z2-7]/g, "");
      if (cleanSecret.length < 8) return null;
      return { secret: cleanSecret, username };
    },

    // Shared privacy-preserving manual 2FA import bar (Copy Setup Key + Open in Authenticator App, zero visible secret text)
    render2FAManualActions(context, userId = "", options = {}) {
      const lang = (context === "setup" && this._setupDraft && this._setupDraft.lang)
        ? this._setupDraft.lang
        : (window.App?.currentLang || this.currentLang || "en");
      const isBn = lang === "bn";
      const icon = (name, size = 14) => (typeof window.smpIcon === "function" ? window.smpIcon(name, size) : "");
      const safeCtx = (context === "setup" || context === "rotate" || context === "enable") ? context : "user";
      const safeUid = String(userId || "").replace(/[^a-zA-Z0-9_-]/g, "");
      const alignClass = options && options.align === "left" ? "align-left" : "align-center";

      return `
        <div class="smp-2fa-manual-bar ${alignClass}">
          <div class="smp-2fa-manual-actions">
            <button type="button" class="smp-2fa-manual-btn" onclick="App.copy2FASetupKey('${safeCtx}', '${safeUid}', this)">
              ${icon('copy', 14)} <span>${isBn ? 'সেটআপ কী কপি করুন' : 'Copy Setup Key'}</span>
            </button>
            <button type="button" class="smp-2fa-manual-btn" onclick="App.open2FAInAuthenticatorApp('${safeCtx}', '${safeUid}')">
              ${icon('smartphone', 14)} <span>${isBn ? 'Authenticator-এ খুলুন' : 'Open in Authenticator'}</span>
            </button>
          </div>
          <div class="smp-2fa-manual-hint">
            ${isBn
              ? "ক্যামেরা ছাড়া যোগ করতে: Authenticator অ্যাপে + চাপুন → 'Enter a setup key' (Time-based) বেছে নিয়ে পেস্ট করুন।"
              : "Without camera: tap + in Authenticator → 'Enter a setup key' (Time-based) and paste."}
          </div>
        </div>
      `;
    },

    async copy2FASetupKey(context, userId = "", btnEl = null) {
      const lang = (context === "setup" && this._setupDraft && this._setupDraft.lang)
        ? this._setupDraft.lang
        : (window.App?.currentLang || this.currentLang || "en");
      const isBn = lang === "bn";
      const resolved = await this._resolve2FAManualTarget(context, userId);
      if (!resolved) {
        (this.showToast || window.showToast || showToast)(
          isBn ? "2FA সেটআপ কী পাওয়া যায়নি বা অনুমতি নেই।" : "2FA setup key unavailable or unauthorized.",
          "warning"
        );
        return;
      }

      const markCopied = () => {
        (this.showToast || window.showToast || showToast)(
          isBn
            ? "সেটআপ কী ক্লিপবোর্ডে কপি হয়েছে. Authenticator-এ '+' → 'Enter a setup key' (Time-based) এ পেস্ট করুন।"
            : "Setup key copied. Paste it into Authenticator via '+' → 'Enter a setup key' (Time-based).",
          "success",
          4200
        );
        if (btnEl && btnEl.isConnected) {
          const prevHtml = btnEl.dataset.prevHtml || btnEl.innerHTML;
          btnEl.dataset.prevHtml = prevHtml;
          const checkIc = typeof window.smpIcon === "function" ? window.smpIcon("check", 14) : "";
          btnEl.classList.add("copied");
          btnEl.innerHTML = `${checkIc} <span>${isBn ? 'কপি হয়েছে' : 'Copied'}</span>`;
          clearTimeout(btnEl._copyResetTimer);
          btnEl._copyResetTimer = setTimeout(() => {
            if (btnEl && btnEl.isConnected) {
              btnEl.classList.remove("copied");
              btnEl.innerHTML = prevHtml;
            }
          }, 2200);
        }
      };

      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(resolved.secret);
          markCopied();
          return;
        }
      } catch (err) {}

      // Fallback clipboard copy for non-secure preview contexts
      const ta = document.createElement("textarea");
      ta.value = resolved.secret;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      ta.style.pointerEvents = "none";
      document.body.appendChild(ta);
      ta.select();
      let copied = false;
      try {
        copied = document.execCommand("copy");
      } catch (e) {}
      document.body.removeChild(ta);

      if (copied) {
        markCopied();
      } else {
        (this.showToast || window.showToast || showToast)(
          isBn ? "ক্লিপবোর্ডে কপি করা যায়নি। অনুগ্রহ করে ব্রাউজার পারমিশন দিন বা QR স্ক্যান করুন।" : "Clipboard copy blocked. Please allow clipboard access or scan the QR code.",
          "warning"
        );
      }
    },

    async open2FAInAuthenticatorApp(context, userId = "") {
      const lang = (context === "setup" && this._setupDraft && this._setupDraft.lang)
        ? this._setupDraft.lang
        : (window.App?.currentLang || this.currentLang || "en");
      const isBn = lang === "bn";
      const resolved = await this._resolve2FAManualTarget(context, userId);
      if (!resolved) {
        (this.showToast || window.showToast || showToast)(
          isBn ? "2FA তথ্য পাওয়া যায়নি বা অনুমতি নেই।" : "2FA target unavailable or unauthorized.",
          "warning"
        );
        return;
      }

      const otpUri = "otpauth://totp/ShopManagementPro:"
        + encodeURIComponent(resolved.username)
        + "?secret=" + encodeURIComponent(resolved.secret)
        + "&issuer=ShopManagementPro";

      const link = document.createElement("a");
      link.href = otpUri;
      link.style.display = "none";
      document.body.appendChild(link);
      try {
        link.click();
      } catch (e) {}
      document.body.removeChild(link);

      (this.showToast || window.showToast || showToast)(
        isBn
          ? "Authenticator অ্যাপ খোলার চেষ্টা করা হচ্ছে… সরাসরি না খুললে 'সেটআপ কী কপি করুন' বাটন ব্যবহার করুন।"
          : "Opening Authenticator app… If it does not open, tap 'Copy Setup Key' instead.",
        "info",
        3800
      );
    },

    PERM_KEY_ALIASES: {
      "quotations.create": "quotation.create",
      "quotations.convert_pos": "quotation.edit",
      "quotations.delete": "quotation.delete",
      "purchase_orders.create": "po.create",
      "purchase_orders.receive_stock": "po.receive",
      "purchase_orders.delete": "po.delete",
      "smart_reorder.convert_po": "po.create",
      "damage.write_off": "damage.create",
      "damage.reverse": "damage.delete",
      "emi.reschedule": "emi.edit",
      "warranty.register_claim": "warranty.create",
      "warranty.update_rma": "warranty.manage",
      "loyalty.manage_rules": "loyalty.manage_points",
      "customer.credit_limit": "customer.credit_limit_edit",
      "loyalty.create_coupon": "coupon.create",
      "loyalty.delete_coupon": "coupon.delete",
      "fixed_assets.create": "asset.manage",
      "fixed_assets.depreciation": "asset.manage",
      "fixed_assets.delete": "asset.dispose",
      "hr.manage_profile": "hr.manage_roster",
      "hr.delete_payroll": "hr.delete_record",
      "hr.loans_advances": "hr.loans",
      "recycle_bin.restore": "security.recycle_bin_restore",
      "recycle_bin.permanent_delete": "recycle_bin.empty"
    },

    resolvePermKey(permKey) {
      return (this.PERM_KEY_ALIASES && this.PERM_KEY_ALIASES[permKey]) || permKey;
    },

    // Zero-Loophole Permission Checking (Full access for Owner or default standalone mode)
    hasPermission(permKey) {
      if (!this.currentUser) return true; // Standalone / single-user mode: allow action
      if (this.currentUser.role === "owner" || this.currentUser.username === "admin") return true; // Owner has 100% full super-admin access
      if (!this.currentUser.permissions) return false;
      const canonicalKey = this.resolvePermKey ? this.resolvePermKey(permKey) : permKey;
      return !!(this.currentUser.permissions[canonicalKey] || this.currentUser.permissions[permKey]);
    },

    // Guard Action with Instant Manager/Owner Authorization Modal
    guardAction(permKey, actionTitle, onAllowed) {
      const canonicalKey = this.resolvePermKey ? this.resolvePermKey(permKey) : permKey;
      if (this.hasPermission(canonicalKey)) {
        if (typeof onAllowed === "function") onAllowed();
        return;
      }

      // Open authorization override modal
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const html = `
        <div class="modal-header">
          <h3 class="modal-title" style="color:var(--danger); display:flex; align-items:center; gap:8px;">
            <span>🔒</span> <span>${isBn ? 'ম্যানেজার / মালিকের অনুমোদন প্রয়োজন' : 'Manager / Owner Authorization Required'}</span>
          </h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="padding:16px;">
          <div style="background:rgba(239, 68, 68, 0.08); border-left:4px solid var(--danger); padding:12px 14px; border-radius:6px; margin-bottom:14px; font-size:12.5px; color:var(--text-main);">
            <strong>${escapeHtml(actionTitle || (isBn ? 'এই কার্যক্রমের পারমিশন নেই' : 'Unauthorized Action'))}</strong>
            <p style="margin-top:4px; font-size:11.5px; color:var(--text-muted);">
              ${isBn ? 'এই কাজটি সম্পন্ন করতে দোকানের মালিক বা ম্যানেজারের পাসওয়ার্ড, নিরাপত্তা পিন অথবা ৬-সংখ্যার 2FA কোড প্রদান করুন।' : 'Enter Owner or Manager password, Security PIN, or 6-digit 2FA code to authorize this action.'}
            </p>
          </div>

          <div class="form-group">
            <label class="form-label">${isBn ? 'মালিক/ম্যানেজার পাসওয়ার্ড, পিন বা 2FA ওটিপি:' : 'Owner/Manager Password, PIN, or 2FA OTP:'}</label>
            <div style="position:relative;">
              <input type="password" id="overrideAuthInput" class="form-control" placeholder="${isBn ? 'পাসওয়ার্ড, পিন বা ৬-সংখ্যার 2FA কোড...' : 'Password, PIN, or 6-digit 2FA OTP...'}" autocomplete="off" style="padding-right:42px;" />
              <button type="button" onclick="App.togglePasswordVisibility('overrideAuthInput', this)" style="position:absolute; right:6px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:var(--text-muted); padding:8px; display:flex; align-items:center; justify-content:center; min-width:36px; min-height:36px; transition:color 0.2s ease, transform 0.15s ease;" title="${isBn ? 'পাসওয়ার্ড দেখুন' : 'Show Password'}">
                <span style="display:inline-flex; align-items:center; justify-content:center; pointer-events:none;">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                </span>
              </button>
            </div>
          </div>
          <div id="overrideErrorMsg" style="color:var(--danger); font-size:12px; font-weight:700; display:none; margin-bottom:10px;"></div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline" onclick="App.closeModal()">${isBn ? 'বাতিল' : 'Cancel'}</button>
          <button class="btn btn-primary" id="btnSubmitOverride">${isBn ? 'অনুমোদন নিশ্চিত করুন' : 'Authorize Action'}</button>
        </div>
      `;

      this.openModal(html);

      const input = document.getElementById("overrideAuthInput");
      const submitBtn = document.getElementById("btnSubmitOverride");

      if (input && submitBtn) {
        setTimeout(() => input.focus(), 150);
        input.onkeydown = (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            submitBtn.click();
          }
        };
      }

      if (submitBtn) {
        submitBtn.onclick = async () => {
          const val = input.value.trim();
          const errEl = document.getElementById("overrideErrorMsg");
          if (!val) {
            errEl.textContent = isBn ? "অনুমোদন কোড লিখুন" : "Please enter code";
            errEl.style.display = "block";
            return;
          }

          const users = await dbGetAll("users") || [];
          const authUsers = users.filter(u => u.role === "owner" || u.role === "manager");
          
          let matched = false;
          let authorizedBy = null;
          let managerLacksPerm = false;
          let matchedManagerName = "";

          // Check security PIN override (prefer hashed PBKDF2-SHA256 PIN; only accept legacy plaintext if no hash exists)
          const activePinHash = localStorage.getItem("smp_hashedPin") || (window.App?.settings && window.App.settings.hashedPin);
          const activeSalt = localStorage.getItem("smp_pinSalt") || (window.App?.settings && window.App.settings.pinSalt) || "";
          const legacyPin = (!activePinHash && (localStorage.getItem("smp_pinCode") || (window.App?.settings && window.App.settings.pinCode))) || "";

          if (activePinHash && typeof verifyPinHash === "function" && (await verifyPinHash(val, activeSalt, activePinHash)).matched) {
            matched = true;
            authorizedBy = { name: isBn ? "নিরাপত্তা পিন" : "Security PIN", username: "pin" };
          } else if (legacyPin && val === legacyPin) {
            matched = true;
            authorizedBy = { name: isBn ? "নিরাপত্তা পিন" : "Security PIN", username: "pin" };
          }

          if (!matched) {
            for (const u of authUsers) {
              const h = this.hashString(val);
              const isPass = u.passwordHash === h;
              const is2FA = u.twoFactorSecret && this.verifyTOTPCode(u.twoFactorSecret, val);
              if (isPass || is2FA) {
                if (u.role === "owner" || u.username === "admin") {
                  matched = true;
                  authorizedBy = u;
                  break;
                } else if (u.role === "manager") {
                  if (u.permissions && (u.permissions[canonicalKey] || u.permissions[permKey])) {
                    matched = true;
                    authorizedBy = u;
                    break;
                  } else {
                    managerLacksPerm = true;
                    matchedManagerName = u.name || u.username;
                  }
                }
              }
            }
          }

          if (matched) {
            this.closeModal();
            (this.showToast || window.showToast || showToast)(isBn ? "অনুমোদন সফল হয়েছে ✅" : "Action Authorized ✅");
            const staffName = (this.currentUser && this.currentUser.name) || "Staff";
            this.logActivity("security", "OVERRIDE_AUTH", 
              `স্টাফ '${staffName}' এর জন্য '${actionTitle}' কার্যক্রমের অনুমোদন দিয়েছেন '${authorizedBy.name}'`,
              `User '${staffName}' action '${actionTitle}' authorized by '${authorizedBy.name}'`,
              { authorizedBy: authorizedBy.username, permKey }
            );
            if (typeof onAllowed === "function") onAllowed();
          } else if (managerLacksPerm) {
            errEl.textContent = isBn 
              ? `ম্যানেজার '${matchedManagerName}' এর এই মডিউল/কার্যক্রমের পারমিশন নেই। কেবল মালিকের পাসওয়ার্ড দিন!`
              : `Manager '${matchedManagerName}' lacks permission for this action. Owner credentials required!`;
            errEl.style.display = "block";
          } else {
            errEl.textContent = isBn ? "ভুল পাসওয়ার্ড বা ওটিপি কোড" : "Invalid Password or 2FA OTP";
            errEl.style.display = "block";
          }
        };
      }
    },

    // Record Rich Activity and Audit Trail
    async logActivity(module, action, descBn, descEn, metadata = null) {
      try {
        const u = this.currentUser || { id: "usr_owner_root", name: "দোকানের মালিক (Owner)", username: "admin", role: "owner" };
        const refId = (metadata && (metadata.referenceId || metadata.id || metadata.invoiceNo || metadata.voucherNo)) || "";
        if (refId && window._recentAuditRefTimers) {
          window._recentAuditRefTimers[String(refId)] = Date.now();
        }
        const entry = {
          id: "log_" + Date.now() + "_" + Math.random().toString(36).substr(2, 6),
          timestamp: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          module: module || "",
          action: action || "GENERAL",
          referenceId: refId ? String(refId) : "",
          userId: u.id || "usr_owner_root",
          username: u.username || "admin",
          userName: u.name || u.username || "Admin",
          role: u.role || "owner",
          userRole: u.role || "owner",
          descBn: descBn || descEn || action,
          descEn: descEn || descBn || action,
          details: descBn || descEn || action,
          metadata: metadata
        };
        if (typeof window.normalizeAuditLogEntry === "function") {
          window.normalizeAuditLogEntry(entry);
        }
        await dbPut("auditLogs", entry);
      } catch (e) {
        console.warn("Audit log error:", e);
      }
    },

    // UI Tab Switching in Security view
    setSecurityTab(tab) {
      this.securityActiveTab = tab;
      this.renderSecurity(document.getElementById("viewContainer"));
    },

    // Audit Filter Helpers
    updateAuditFilter(key, val) {
      if (!this.auditLogFilter) {
        this.auditLogFilter = { dateRange: "all", customStart: "", customEnd: "", module: "all", actionType: "all", userId: "all", searchQuery: "", page: 1, pageSize: 15 };
      }
      this.auditLogFilter[key] = val;
      this.auditLogFilter.page = 1;
      this.renderSecurity(document.getElementById("viewContainer"));
    },

    setAuditPage(page) {
      this.auditLogFilter.page = page;
      this.renderSecurity(document.getElementById("viewContainer"));
    },

    setAuditPageSize(size) {
      this.auditLogFilter.pageSize = parseInt(size) || 15;
      this.auditLogFilter.page = 1;
      this.renderSecurity(document.getElementById("viewContainer"));
    },

    debounceAuditSearch(val) {
      clearTimeout(this._auditSearchTimer);
      this._auditSearchTimer = setTimeout(() => {
        this.auditLogFilter.searchQuery = val;
        this.auditLogFilter.page = 1;
        this.renderSecurity(document.getElementById("viewContainer"));
      }, 300);
    },

    openAuditLogsQuickView() {
      this.securityActiveTab = "audit";
      this.navigate("security");
    },

    // Export Audit Logs to CSV
    async exportAuditLogsCSV() {
      const logs = (this._lastFilteredAuditLogs && this._lastFilteredAuditLogs.length > 0)
        ? [...this._lastFilteredAuditLogs]
        : (await dbGetAll("auditLogs") || []);
      logs.forEach(l => {
        if (typeof window.normalizeAuditLogEntry === "function") window.normalizeAuditLogEntry(l);
      });
      logs.sort((a, b) => new Date(b.timestamp || b.createdAt || 0) - new Date(a.timestamp || a.createdAt || 0));

      let csv = "\uFEFFTimestamp,Module,ActionType,Action,ReferenceID,User,Role,Description,Metadata\n";
      logs.forEach(l => {
        const t = (l.timestamp || l.createdAt || "").replace(/"/g, '""');
        const m = (l.module || "").replace(/"/g, '""');
        const at = (l.actionType || "").replace(/"/g, '""');
        const a = (l.action || "").replace(/"/g, '""');
        const ref = String(l.referenceId || l.targetId || "").replace(/"/g, '""');
        const u = (l.userName || l.username || "").replace(/"/g, '""');
        const r = (l.role || l.userRole || "").replace(/"/g, '""');
        const d = (l.descBn || l.descEn || l.details || "").replace(/"/g, '""');
        const meta = l.metadata ? JSON.stringify(l.metadata).replace(/"/g, '""') : "";
        csv += `"${t}","${m}","${at}","${a}","${ref}","${u}","${r}","${d}","${meta}"\n`;
      });

      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const outName = `Audit_Logs_${new Date().toISOString().slice(0, 10)}.csv`;
      await window.App.downloadFileCompat(blob, outName, "text/csv;charset=utf-8;");
      (this.showToast || window.showToast || showToast)(this.currentLang === 'bn' ? "অডিট লগ CSV ডাউনলোড হয়েছে 📥" : "Audit logs downloaded 📥");
    },

    // Print A4 Business & Security Audit Trail Register
    async printAuditLogsReport() {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const logs = (this._lastFilteredAuditLogs && this._lastFilteredAuditLogs.length > 0)
        ? [...this._lastFilteredAuditLogs]
        : (await dbGetAll("auditLogs") || []);
      logs.forEach(l => {
        if (typeof window.normalizeAuditLogEntry === "function") window.normalizeAuditLogEntry(l);
      });
      logs.sort((a, b) => new Date(b.timestamp || b.createdAt || 0) - new Date(a.timestamp || a.createdAt || 0));

      const shopName = escapeHtml(this.settings?.shopName || "শপ ম্যানেজমেন্ট প্রো");
      const shopAddress = escapeHtml(this.settings?.shopAddress || "");
      const shopPhone = escapeHtml(this.settings?.shopPhone || "");
      const printRows = logs.slice(0, 250).map((l, idx) => `
        <tr>
          <td style="padding:6px 8px; border:1px solid #cbd5e1; text-align:center;">${idx + 1}</td>
          <td style="padding:6px 8px; border:1px solid #cbd5e1; white-space:nowrap;">${escapeHtml(formatDateTimeFriendly(l.timestamp || l.createdAt))}</td>
          <td style="padding:6px 8px; border:1px solid #cbd5e1; text-transform:uppercase; font-weight:700;">${escapeHtml(l.module || "system")}</td>
          <td style="padding:6px 8px; border:1px solid #cbd5e1; font-weight:700;">${escapeHtml(l.action || "")} ${l.referenceId ? `<br><small style="color:var(--primary);">#${escapeHtml(String(l.referenceId))}</small>` : ""}</td>
          <td style="padding:6px 8px; border:1px solid #cbd5e1;">${escapeHtml(isBn ? (l.descBn || l.details || l.descEn || "") : (l.descEn || l.details || l.descBn || ""))}</td>
          <td style="padding:6px 8px; border:1px solid #cbd5e1;">${escapeHtml(l.userName || l.username || "Admin")} <br><small>${escapeHtml(l.role || l.userRole || "owner")}</small></td>
        </tr>
      `).join("");

      const html = `
        <div style="font-family:'Hind Siliguri', sans-serif; color:#0f172a; padding:16px;">
          <div style="text-align:center; border-bottom:2px solid #0f172a; padding-bottom:10px; margin-bottom:14px;">
            <h2 style="margin:0; font-size:20px; font-weight:700;">${shopName}</h2>
            ${shopAddress ? `<div style="font-size:12px; color:#475569;">${shopAddress} ${shopPhone ? `| 📞 ${shopPhone}` : ""}</div>` : ""}
            <h3 style="margin:6px 0 0 0; font-size:15px; font-weight:700; color:#1e293b;">
              📜 ${isBn ? "ব্যবসায়িক ও নিরাপত্তা অডিট লগ রেজিস্টার" : "Business & Security Audit Trail Register"}
            </h3>
            <div style="font-size:11px; color:#64748b; margin-top:2px;">
              ${isBn ? "প্রিন্টের সময়:" : "Printed on:"} ${formatDateTimeFriendly(new Date().toISOString())} | ${isBn ? "মোট প্রদর্শিত লগ:" : "Total Records:"} ${logs.length}
            </div>
          </div>
          <table style="width:100%; border-collapse:collapse; font-size:11.5px;">
            <thead>
              <tr style="background:#f1f5f9;">
                <th style="padding:7px 8px; border:1px solid #cbd5e1; width:36px;">#</th>
                <th style="padding:7px 8px; border:1px solid #cbd5e1;">${isBn ? "তারিখ ও সময়" : "Date & Time"}</th>
                <th style="padding:7px 8px; border:1px solid #cbd5e1;">${isBn ? "মডিউল" : "Module"}</th>
                <th style="padding:7px 8px; border:1px solid #cbd5e1;">${isBn ? "কার্যক্রম ও রেফারেন্স" : "Action & Ref"}</th>
                <th style="padding:7px 8px; border:1px solid #cbd5e1;">${isBn ? "বিস্তারিত বিবরণ" : "Description"}</th>
                <th style="padding:7px 8px; border:1px solid #cbd5e1;">${isBn ? "ব্যবহারকারী" : "User"}</th>
              </tr>
            </thead>
            <tbody>
              ${printRows || `<tr><td colspan="6" style="padding:14px; text-align:center;">${isBn ? "কোনো অডিট লগ নেই" : "No audit logs found"}</td></tr>`}
            </tbody>
          </table>
        </div>
      `;

      if (typeof this.openPrintPreviewModal === "function") {
        this.openPrintPreviewModal({
          title: isBn ? "অডিট লগ রেজিস্টার প্রিন্ট" : "Print Audit Log Register",
          docTitle: `Audit_Log_Register_${new Date().toISOString().slice(0, 10)}`,
          defaultFormat: "a4",
          supportedFormats: ["a4", "a5", "legal", "thermal-80", "thermal-58"],
          renderHtml: () => html
        });
      }
    },

    handlePinKey(key) {
      const pinInp = document.getElementById("lockScreenPasswordInput") || document.getElementById("confirmActionPinInput") || document.getElementById("pinInput");
      if (pinInp) {
        pinInp.value += String(key);
        pinInp.focus();
        if (typeof pinInp.oninput === "function") pinInp.oninput();
      }
    },

    backspacePinInput() {
      const pinInp = document.getElementById("lockScreenPasswordInput") || document.getElementById("confirmActionPinInput") || document.getElementById("pinInput");
      if (pinInp && pinInp.value.length > 0) {
        pinInp.value = pinInp.value.slice(0, -1);
        pinInp.focus();
        if (typeof pinInp.oninput === "function") pinInp.oninput();
      }
    },

    clearPinInput() {
      const pinInp = document.getElementById("lockScreenPasswordInput") || document.getElementById("confirmActionPinInput") || document.getElementById("pinInput");
      if (pinInp) {
        pinInp.value = "";
        pinInp.focus();
        if (typeof pinInp.oninput === "function") pinInp.oninput();
      }
    },

    submitPinUnlock() {
      const confirmBtn = document.getElementById("confirmModalOkBtn") || document.getElementById("pinUnlockSubmitBtn");
      if (confirmBtn) {
        confirmBtn.click();
        return;
      }
      const lockForm = document.querySelector("#lockCardElement form");
      if (lockForm) {
        const ev = new Event("submit", { cancelable: true });
        lockForm.dispatchEvent(ev);
      }
    },

    async clearAuditLogsPrompt() {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      if (!this.currentUser || this.currentUser.role !== "owner") {
        (this.showToast || window.showToast || showToast)(
          isBn ? "শুধুমাত্র দোকানের মালিক (Owner) অডিট লগ মুছতে পারেন" : "Only Shop Owner can clear audit logs",
          "danger"
        );
        return;
      }
      const logs = (await dbGetAll("auditLogs") || []);
      if (logs.length === 0) {
        (this.showToast || window.showToast || showToast)(
          isBn ? "মুছে ফেলার মতো কোনো অডিট লগ নেই।" : "No audit logs to clear.",
          "info"
        );
        return;
      }
      const confirmed = await this.confirmAction({
        title: isBn ? "অডিট লগ মুছে ফেলা" : "Clear Audit Logs",
        message: isBn ? `আপনি কি নিশ্চিত যে সকল (${logs.length} টি) অডিট লগ চিরতরে মুছে ফেলতে চান?` : `Are you sure you want to permanently delete all ${logs.length} audit trail logs?`,
        confirmText: isBn ? "হ্যাঁ, সব মুছুন" : "Yes, Delete All",
        cancelText: isBn ? "বাতিল" : "Cancel",
        danger: true
      });
      if (!confirmed) return;

      const authOk = await this.requestPinUnlock(
        isBn ? "লগ মুছার নিরাপত্তা অনুমোদন" : "Clear Logs Authorization",
        isBn ? "অডিট লগ চিরতরে মুছে ফেলতে আপনার ওনার পাসওয়ার্ড দিন:" : "Enter your Owner password to authorize clearing audit logs:"
      );
      if (!authOk) return;

      try {
        await dbClear("auditLogs");
        await dbClear("auditLog");
        (this.showToast || window.showToast || showToast)(
          isBn ? "সকল অডিট লগ সফলভাবে মুছে ফেলা হয়েছে 🗑️" : "All audit logs cleared successfully 🗑️",
          "success"
        );
        this.renderSecurity(document.getElementById("viewContainer"));
      } catch (err) {
        (this.showToast || window.showToast || showToast)(
          isBn ? "লগ মুছতে ত্রুটি হয়েছে" : "Error clearing logs",
          "danger"
        );
      }
    },

    // Staff Management Modals
    async openAddStaffModal() {
      this.openEditStaffModal(null);
    },

    async openEditStaffModal(userId = null) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      let user = null;
      if (userId) {
        user = await dbGet("users", userId);
      }

      const isEdit = !!user;
      const role = user ? user.role : "cashier";
      const defaultPreset = this.DEFAULT_ROLE_PERMS[role] || this.DEFAULT_ROLE_PERMS.cashier;
      const userPerms = Object.assign({}, defaultPreset, (user && user.permissions) ? user.permissions : {});
      const permGroups = this.getPermissionGroups();

      let totalPermsCount = 0;
      let activePermsCount = 0;
      permGroups.forEach(g => {
        g.perms.forEach(p => {
          totalPermsCount++;
          if (userPerms[p.key]) activePermsCount++;
        });
      });

      this._permMatrixFilterMode = "all";

      const html = `
        <div class="modal-header">
          <h3 class="modal-title" style="display:flex; align-items:center; gap:8px;">
            <span>${isEdit ? '🛡️' : '➕'}</span>
            <span>${isEdit ? (isBn ? 'স্টাফের পারমিশন ম্যাট্রিক্স ও তথ্য এডিট' : 'Edit Staff & Permission Matrix') : (isBn ? 'নতুন স্টাফ ও পারমিশন যুক্ত করুন' : 'Add Staff & Permissions')}</span>
          </h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <form onsubmit="App.saveStaffForm(event, '${user ? user.id : ''}')">
          <div class="modal-body" style="padding:16px; max-height:calc(86vh - 120px); overflow-y:auto;">
            
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">${isBn ? 'স্টাফের পূর্ণ নাম *' : 'Full Name *'}</label>
                <input type="text" id="staffFullName" class="form-control" required value="${escapeHtml(user ? (user.name || '') : '')}" placeholder="${isBn ? 'যেমন: সাকিব আল হাসান' : 'e.g. John Doe'}" />
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? 'ইউজারনেম (লগইনের জন্য) *' : 'Username (Login ID) *'}</label>
                <input type="text" id="staffUsername" class="form-control" required ${user && user.role === 'owner' ? 'readonly' : ''} value="${escapeHtml(user ? (user.username || '') : '')}" placeholder="${isBn ? 'যেমন: sakib' : 'e.g. sakib'}" />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">${isBn ? (isEdit ? 'নতুন পাসওয়ার্ড (পরিবর্তন করতে চাইলে)' : 'পাসওয়ার্ড *') : (isEdit ? 'New Password (Optional)' : 'Password *')}</label>
                <div style="position:relative;">
                  <input type="password" id="staffPassword" class="form-control" ${isEdit ? '' : 'required'} placeholder="${isBn ? 'কমপক্ষে ৪ ডিজিট/অক্ষর' : 'Min 4 characters'}" autocomplete="new-password" style="padding-right:42px;" />
                  <button type="button" onclick="App.togglePasswordVisibility('staffPassword', this)" style="position:absolute; right:6px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:var(--text-muted); padding:8px; display:flex; align-items:center; justify-content:center; min-width:36px; min-height:36px; transition:color 0.2s ease, transform 0.15s ease;" title="${isBn ? 'পাসওয়ার্ড দেখুন' : 'Show Password'}">
                    <span style="display:inline-flex; align-items:center; justify-content:center; pointer-events:none;">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                    </span>
                  </button>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? 'ভূমিকা প্রিসেট (Role Preset Template)' : 'Role Preset Template'}</label>
                <select id="staffRoleSelect" class="form-control" style="font-weight:700;" ${user && user.role === 'owner' ? 'disabled' : ''} onchange="App.applyRolePresetToPerms(this.value)">
                  <option value="cashier" ${role === 'cashier' ? 'selected' : ''}>${isBn ? '💳 ক্যাশিয়ার (Cashier - POS, বকেয়া আদায় ও ক্লোজিং)' : '💳 Cashier (POS, Due Collection & Closing)'}</option>
                  <option value="salesman" ${role === 'salesman' ? 'selected' : ''}>${isBn ? '🛍️ সেলসম্যান (Salesman - বিক্রয়, কোটেশন ও ওয়ারেন্টি)' : '🛍️ Salesman (POS, Quotations & Warranty)'}</option>
                  <option value="manager" ${role === 'manager' ? 'selected' : ''}>${isBn ? '👔 ম্যানেজার (Manager - সার্বিক পরিচালনা)' : '👔 Manager (General Store Operations)'}</option>
                  <option value="stock_keeper" ${role === 'stock_keeper' ? 'selected' : ''}>${isBn ? '📦 স্টক কিপার (Stock Keeper - স্টক, ক্রয়, PO ও অডিট)' : '📦 Stock Keeper (Inventory, Purchase, PO & Audit)'}</option>
                  <option value="accountant" ${role === 'accountant' ? 'selected' : ''}>${isBn ? '📊 হিসাবরক্ষক (Accountant - ব্যাংক, চেক, ভ্যাট ও রিপোর্ট)' : '📊 Accountant (Banking, Cheques, Accounting & Reports)'}</option>
                  <option value="hr_manager" ${role === 'hr_manager' ? 'selected' : ''}>${isBn ? '👨‍💼 এইচআর ও অ্যাডমিন (HR - বেতন, হাজিরা, লোন ও ছুটি)' : '👨‍💼 HR & Payroll Manager (Attendance, Salary, Loans)'}</option>
                  <option value="delivery_staff" ${role === 'delivery_staff' ? 'selected' : ''}>${isBn ? '🚚 ডেলিভারি ও সার্ভিস স্টাফ (কুরিয়ার ও ওয়ারেন্টি ক্লেইম)' : '🚚 Delivery & Service Staff (Deliveries & Warranty)'}</option>
                  ${user && user.role === 'owner' ? `<option value="owner" selected>${isBn ? '👑 মালিক (Owner - Root Full Access)' : '👑 Owner (Root Full Access)'}</option>` : ''}
                </select>
              </div>
            </div>

            <!-- Golden Full Access Card for Owner -->
            <div id="ownerFullAccessBanner" style="display:${role === 'owner' ? 'flex' : 'none'}; align-items:center; gap:14px; background:linear-gradient(135deg, rgba(245, 158, 11, 0.12), rgba(217, 119, 6, 0.05)); border:1.5px solid rgba(245, 158, 11, 0.4); border-radius:10px; padding:16px; margin-top:16px;">
              <div style="font-size:32px; flex-shrink:0;">👑</div>
              <div>
                <h4 style="margin:0 0 4px 0; color:#b45309; font-weight:700; font-size:14px;">
                  ${isBn ? 'মালিকের জন্য সম্পূর্ণ আনলিমিটেড অ্যাক্সেস' : 'Full Super-Admin Owner Access'}
                </h4>
                <p style="margin:0; font-size:12px; color:var(--text-muted); line-height:1.4;">
                  ${isBn ? 'মালিকের জন্য কোনো পারমিশন ম্যাট্রিক্স প্রযোজ্য নয় — সমস্ত ফিচার, বিক্রয়, স্টক, খরচ, লাভ-ক্ষতি রিপোর্ট, সেটিংস ও মুছে ফেলার অপশনে শতভাগ অবাধ সুবিধা স্বয়ংক্রিয়ভাবে সক্রিয় রয়েছে।' : 'Owner has unrestricted access to all features, views, sales, stock, expenses, profit-loss reports, settings, and deletion operations.'}
                </p>
              </div>
            </div>

            <!-- Zero Loophole Permission Matrix Groups -->
            <div id="staffPermissionMatrixGroup" style="display:${role === 'owner' ? 'none' : 'block'}; margin-top:14px; border-top:1px solid var(--border-color); padding-top:14px;">
              <!-- Matrix Header & Master Bulk Actions -->
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <h4 style="font-size:13.5px; font-weight:700; color:var(--text-main); margin:0;">
                    🛡️ ${isBn ? 'জিরো-লুপহোল পারমিশন ম্যাট্রিক্স (১০টি মডিউল গ্রুপ)' : 'Zero-Loophole Permission Matrix (10 Module Groups)'}
                  </h4>
                  <span id="permMatrixTotalBadge" class="stat-badge bg-primary-lt" style="font-size:11px; font-weight:700; font-variant-numeric:tabular-nums;">
                    ${isBn ? 'চালু:' : 'Active:'} ${activePermsCount}/${totalPermsCount}
                  </span>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  <button type="button" class="btn btn-xs btn-outline" onclick="App.toggleAllPermCheckboxes(true)" style="font-weight:700;">✅ ${isBn ? 'সবগুলো অন' : 'Check All'}</button>
                  <button type="button" class="btn btn-xs btn-outline" onclick="App.toggleAllPermCheckboxes(false)" style="font-weight:700;">⬜ ${isBn ? 'সবগুলো অফ' : 'Uncheck All'}</button>
                </div>
              </div>

              <!-- Live Search & Quick Filter Bar -->
              <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:10px; margin-bottom:12px; display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:space-between;">
                <div style="position:relative; flex:1; min-width:200px;">
                  <input
                    type="text"
                    id="permMatrixSearchInput"
                    class="form-control"
                    style="height:34px; font-size:12px; padding-left:30px; padding-right:28px;"
                    placeholder="${isBn ? 'পারমিশন খুঁজুন (যেমন: ডিলিট, বেতন, কিস্তি, চেক, ওয়ারেন্টি)...' : 'Search permissions (e.g. delete, salary, emi, cheque, warranty)...'}"
                    oninput="App.filterPermMatrix()"
                    autocomplete="off"
                  />
                  <span style="position:absolute; left:9px; top:50%; transform:translateY(-50%); font-size:12.5px; opacity:0.65; pointer-events:none;">🔍</span>
                  <button type="button" id="permMatrixSearchClearBtn" onclick="const inp=document.getElementById('permMatrixSearchInput'); if(inp){inp.value=''; App.filterPermMatrix();}" style="display:none; position:absolute; right:6px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:var(--text-muted); font-size:12px; padding:2px 5px;">✕</button>
                </div>
                <div style="display:flex; gap:4px; background:var(--bg-surface); padding:3px; border-radius:8px; border:1px solid var(--border-color);">
                  <button type="button" id="permFilterBtn_all" class="btn btn-xs btn-primary" style="font-size:11px; padding:4px 9px; border-radius:6px; font-weight:700;" onclick="App.setPermMatrixFilterTab('all')">
                    ${isBn ? 'সকল' : 'All'}
                  </button>
                  <button type="button" id="permFilterBtn_granted" class="btn btn-xs btn-ghost" style="font-size:11px; padding:4px 9px; border-radius:6px; font-weight:700;" onclick="App.setPermMatrixFilterTab('granted')">
                    ✅ ${isBn ? 'চালু আছে' : 'Granted'}
                  </button>
                  <button type="button" id="permFilterBtn_restricted" class="btn btn-xs btn-ghost" style="font-size:11px; padding:4px 9px; border-radius:6px; font-weight:700;" onclick="App.setPermMatrixFilterTab('restricted')">
                    🔒 ${isBn ? 'বন্ধ আছে' : 'Restricted'}
                  </button>
                </div>
              </div>

              <div id="permMatrixEmptyState" style="display:none; text-align:center; padding:20px 12px; background:var(--bg-surface-alt); border:1px dashed var(--border-color); border-radius:10px; margin-bottom:10px;">
                <div style="font-size:24px; margin-bottom:4px;">🔍</div>
                <div style="font-size:12.5px; font-weight:700; color:var(--text-main);">${isBn ? 'আপনার সার্চ বা ফিল্টারে কোনো পারমিশন পাওয়া যায়নি' : 'No matching permissions found'}</div>
              </div>

              <div style="display:flex; flex-direction:column; gap:12px;" id="permMatrixGroupsContainer">
                ${permGroups.map(grp => {
                  const grpTotal = grp.perms.length;
                  const grpActive = grp.perms.filter(p => !!userPerms[p.key]).length;
                  return `
                    <div class="perm-matrix-group-card" data-group-id="${grp.id}" style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:10px 14px;">
                      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:9px; padding-bottom:6px; border-bottom:1px dashed var(--border-color);">
                        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                          <span style="font-size:12.5px; font-weight:700; color:var(--primary);">
                            ${isBn ? grp.titleBn : grp.titleEn}
                          </span>
                          <span class="stat-badge ${grpActive === grpTotal ? 'bg-success-lt' : (grpActive > 0 ? 'bg-info-lt' : 'bg-warning-lt')} perm-group-counter" data-group-counter="${grp.id}" style="font-size:10.5px; font-weight:700; font-variant-numeric:tabular-nums;">
                            ${grpActive}/${grpTotal}
                          </span>
                        </div>
                        <div style="display:flex; gap:4px;">
                          <button type="button" class="btn btn-xs btn-outline" style="font-size:10.5px; padding:2px 8px;" onclick="App.toggleGroupPermCheckboxes('${grp.id}', true)">
                            ${isBn ? 'গ্রুপ অন' : 'All On'}
                          </button>
                          <button type="button" class="btn btn-xs btn-outline" style="font-size:10.5px; padding:2px 8px;" onclick="App.toggleGroupPermCheckboxes('${grp.id}', false)">
                            ${isBn ? 'গ্রুপ অফ' : 'All Off'}
                          </button>
                        </div>
                      </div>
                      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:7px;">
                        ${grp.perms.map(p => `
                          <label class="perm-matrix-item-label" data-perm-key="${p.key}" data-search-text="${escapeHtml((p.labelBn + ' ' + p.labelEn + ' ' + p.key).toLowerCase())}" style="display:flex; align-items:center; gap:8px; font-size:12px; cursor:pointer; user-select:none; color:var(--text-main); padding:4px 6px; border-radius:6px; background:var(--bg-surface); border:1px solid var(--border-color);">
                            <input type="checkbox" class="staff-perm-cb" data-group="${grp.id}" data-key="${p.key}" ${userPerms[p.key] ? 'checked' : ''} ${user && user.role === 'owner' ? 'disabled' : ''} onchange="App.updatePermMatrixCounters()" style="cursor:pointer; width:15px; height:15px; flex-shrink:0;" />
                            <span style="line-height:1.3;">${isBn ? p.labelBn : p.labelEn}</span>
                          </label>
                        `).join('')}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? 'বাতিল' : 'Cancel'}</button>
            <button type="submit" class="btn btn-primary" style="min-width:155px; font-weight:700;">
              💾 ${isBn ? 'স্টাফ ও পারমিশন সেভ করুন' : 'Save Staff & Permissions'}
            </button>
          </div>
        </form>
      `;

      this.openModal(html);
    },

    applyRolePresetToPerms(role) {
      const banner = document.getElementById("ownerFullAccessBanner");
      const matrix = document.getElementById("staffPermissionMatrixGroup");
      if (role === "owner") {
        if (banner) banner.style.display = "flex";
        if (matrix) matrix.style.display = "none";
      } else {
        if (banner) banner.style.display = "none";
        if (matrix) matrix.style.display = "block";
        const preset = this.DEFAULT_ROLE_PERMS[role] || this.DEFAULT_ROLE_PERMS.cashier;
        document.querySelectorAll(".staff-perm-cb").forEach(cb => {
          const k = cb.getAttribute("data-key");
          cb.checked = !!preset[k];
        });
        this.updatePermMatrixCounters();
        this.filterPermMatrix();
      }
    },

    toggleAllPermCheckboxes(checked) {
      document.querySelectorAll(".staff-perm-cb").forEach(cb => {
        if (!cb.disabled) {
          const lbl = cb.closest(".perm-matrix-item-label");
          if (!lbl || lbl.style.display !== "none") {
            cb.checked = checked;
          }
        }
      });
      this.updatePermMatrixCounters();
      if (this._permMatrixFilterMode && this._permMatrixFilterMode !== "all") {
        this.filterPermMatrix();
      }
    },

    toggleGroupPermCheckboxes(groupId, checked) {
      document.querySelectorAll(`.staff-perm-cb[data-group="${groupId}"]`).forEach(cb => {
        if (!cb.disabled) {
          const lbl = cb.closest(".perm-matrix-item-label");
          if (!lbl || lbl.style.display !== "none") {
            cb.checked = checked;
          }
        }
      });
      this.updatePermMatrixCounters();
      if (this._permMatrixFilterMode && this._permMatrixFilterMode !== "all") {
        this.filterPermMatrix();
      }
    },

    setPermMatrixFilterTab(mode) {
      this._permMatrixFilterMode = mode || "all";
      ["all", "granted", "restricted"].forEach(m => {
        const btn = document.getElementById("permFilterBtn_" + m);
        if (btn) {
          btn.className = "btn btn-xs " + (m === this._permMatrixFilterMode ? "btn-primary" : "btn-ghost");
        }
      });
      this.filterPermMatrix();
    },

    filterPermMatrix() {
      const inp = document.getElementById("permMatrixSearchInput");
      const clearBtn = document.getElementById("permMatrixSearchClearBtn");
      const q = (inp ? inp.value : "").trim().toLowerCase();
      if (clearBtn) clearBtn.style.display = q ? "block" : "none";

      const mode = this._permMatrixFilterMode || "all";
      let totalVisibleItems = 0;

      document.querySelectorAll(".perm-matrix-group-card").forEach(card => {
        let groupVisible = 0;
        card.querySelectorAll(".perm-matrix-item-label").forEach(lbl => {
          const cb = lbl.querySelector(".staff-perm-cb");
          const hay = lbl.getAttribute("data-search-text") || "";
          const matchText = !q || hay.includes(q);
          const isChecked = cb && cb.checked;
          const matchMode = mode === "all" || (mode === "granted" && isChecked) || (mode === "restricted" && !isChecked);

          if (matchText && matchMode) {
            lbl.style.display = "flex";
            groupVisible++;
            totalVisibleItems++;
          } else {
            lbl.style.display = "none";
          }
        });
        card.style.display = groupVisible > 0 ? "block" : "none";
      });

      const emptyEl = document.getElementById("permMatrixEmptyState");
      if (emptyEl) {
        emptyEl.style.display = totalVisibleItems === 0 ? "block" : "none";
      }
    },

    updatePermMatrixCounters() {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      let totalAll = 0;
      let activeAll = 0;

      document.querySelectorAll(".perm-matrix-group-card").forEach(card => {
        const grpId = card.getAttribute("data-group-id");
        const cbs = card.querySelectorAll(".staff-perm-cb");
        let grpTotal = cbs.length;
        let grpActive = 0;
        cbs.forEach(cb => {
          totalAll++;
          if (cb.checked) {
            grpActive++;
            activeAll++;
          }
        });
        const badge = card.querySelector(`.perm-group-counter[data-group-counter="${grpId}"]`);
        if (badge) {
          badge.textContent = `${grpActive}/${grpTotal}`;
          badge.className = `stat-badge ${grpActive === grpTotal ? 'bg-success-lt' : (grpActive > 0 ? 'bg-info-lt' : 'bg-warning-lt')} perm-group-counter`;
        }
      });

      const totalBadge = document.getElementById("permMatrixTotalBadge");
      if (totalBadge) {
        totalBadge.textContent = `${isBn ? 'চালু:' : 'Active:'} ${activeAll}/${totalAll}`;
      }
    },

    async saveStaffForm(e, userId) {
      e.preventDefault();
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const name = document.getElementById("staffFullName").value.trim();
      const username = document.getElementById("staffUsername").value.trim().toLowerCase();
      const password = document.getElementById("staffPassword").value;
      const roleSelect = document.getElementById("staffRoleSelect");
      const role = roleSelect ? roleSelect.value : "cashier";

      if (!name || !username) {
        (this.showToast || window.showToast || showToast)(isBn ? "সকল তথ্য সঠিকভাবে পূরণ করুন" : "Please fill required fields");
        return;
      }

      const users = await dbGetAll("users") || [];
      
      // Check username uniqueness
      const existing = users.find(u => u.username.toLowerCase() === username && u.id !== userId);
      if (existing) {
        (this.showToast || window.showToast || showToast)(isBn ? "এই ইউজারনেমটি ইতিমধ্যে ব্যবহৃত হয়েছে" : "Username already taken");
        return;
      }

      // Collect permissions
      const perms = {};
      document.querySelectorAll(".staff-perm-cb").forEach(cb => {
        const k = cb.getAttribute("data-key");
        perms[k] = cb.checked;
      });

      // Keep legacy alias keys 100% synchronized
      perms["supplier.make_payment"] = !!perms["supplier.payment"];
      perms["purchase.return_stock"] = !!perms["purchase.return"];
      perms["inventory.damage_scrap"] = !!perms["damage.create"];
      perms["inventory.batch_manage"] = !!perms["batch.add"];
      perms["batch.damage_entry"] = !!perms["damage.create"];
      perms["batch.location_transfer"] = !!perms["batch.edit_expiry"];
      perms["expense.edit_expense"] = !!perms["expense.edit"];
      perms["expense.cash_transfer"] = !!perms["banking.deposit"];
      perms["expense.category_manage"] = !!perms["category.manage"];
      perms["reports.export_data"] = !!perms["reports.export_excel_pdf"];
      perms["security.edit_perms"] = !!perms["security.add_user"];
      perms["security.delete_user"] = !!perms["security.add_user"];

      if (role === "owner") {
        Object.assign(perms, this.DEFAULT_ROLE_PERMS.owner);
      }

      let userObj;
      if (userId) {
        userObj = await dbGet("users", userId);
        if (!userObj) return;
        userObj.name = name;
        userObj.username = username;
        if (userObj.role !== "owner") userObj.role = role;
        if (password && password.trim()) {
          userObj.passwordHash = this.hashString(password.trim());
        }
        userObj.permissions = perms;
      } else {
        userObj = {
          id: "usr_" + Date.now() + "_" + Math.random().toString(36).substr(2, 6),
          name: name,
          username: username,
          role: role,
          passwordHash: this.hashString(password.trim() || "123456"),
          twoFactorSecret: this.generate2FASecret(),
          twoFactorEnabled: true,
          status: "active",
          permissions: perms,
          createdAt: new Date().toISOString(),
          lastLogin: null
        };
      }

      await dbPut("users", userObj);
      if (window.SelfHostedSync && typeof window.SelfHostedSync.syncAccountCredential === "function") {
        await window.SelfHostedSync.syncAccountCredential({
          userId: userObj.id,
          username: userObj.username,
          name: userObj.name,
          role: userObj.role,
          status: userObj.status,
          newCredential: (password && password.trim()) ? password.trim() : (!userId ? "123456" : undefined),
          totpSecret: userObj.twoFactorSecret || null,
          twoFactorEnabled: userObj.twoFactorEnabled !== false && Boolean(userObj.twoFactorSecret)
        });
      }
      if (this.currentUser && String(this.currentUser.id) === String(userObj.id)) {
        this.currentUser = userObj;
      }
      this.updateHeaderUI();
      this.closeModal();
      (this.showToast || window.showToast || showToast)(isBn ? "স্টাফ ও পারমিশন সফলভাবে সংরক্ষিত হয়েছে ✅" : "Staff & permissions saved successfully ✅");
      this.logActivity("security", userId ? "UPDATE_STAFF" : "CREATE_STAFF",
        `মালিক '${this.currentUser ? this.currentUser.name : "Owner"}' স্টাফ '${userObj.name}' (@${userObj.username}) এর পারমিশন ও তথ্য সংরক্ষণ করেছেন`,
        `Owner '${this.currentUser ? this.currentUser.name : "Owner"}' saved staff '${userObj.name}' (@${userObj.username})`
      );

      this.renderSecurity(document.getElementById("viewContainer"));
    },

    async toggleUserStatus(userId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const u = await dbGet("users", userId);
      if (!u || u.role === "owner") return;

      u.status = u.status === "inactive" ? "active" : "inactive";
      await dbPut("users", u);
      (this.showToast || window.showToast || showToast)(isBn ? "স্ট্যাটাস পরিবর্তিত হয়েছে" : "Status updated");
      this.logActivity("security", "TOGGLE_USER_STATUS",
        `স্টাফ '${u.name}' এর স্ট্যাটাস '${u.status}' করা হয়েছে`,
        `Staff '${u.name}' status set to '${u.status}'`
      );
      this.renderSecurity(document.getElementById("viewContainer"));
    },

    async deleteStaffUser(userId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const u = await dbGet("users", userId);
      if (!u || u.role === "owner") {
        (this.showToast || window.showToast || showToast)(isBn ? "মালিক অ্যাকাউন্ট ডিলিট করা যাবে না" : "Cannot delete owner account");
        return;
      }

      const ok = await this.confirmAction(isBn ? `আপনি কি নিশ্চিত যে স্টাফ '${u.name}' কে স্থায়ীভাবে ডিলিট করতে চান?` : `Are you sure you want to delete staff '${u.name}'?`);
      if (!ok) return;

      await this.moveToRecycleBin("users", u, {
        itemType: "users",
        title: `স্টাফ: ${u.name} (@${u.username})`,
        summary: `রোল: ${u.role === 'manager' ? 'ম্যানেজার' : (u.role === 'cashier' ? 'ক্যাশিয়ার' : u.role)} • ফোন: ${u.phone || 'নেই'}`
      });
      (this.showToast || window.showToast || showToast)(isBn ? "স্টাফ রিসাইকেল বিনে পাঠানো হয়েছে (৩০ দিন সংরক্ষিত থাকবে) 🗑️" : "Staff moved to Recycle Bin 🗑️");
      this.logActivity("security", "DELETE_STAFF",
        `স্টাফ '${u.name}' (@${u.username}) রিসাইকেল বিনে পাঠানো হয়েছে`,
        `Staff '${u.name}' (@${u.username}) moved to Recycle Bin`
      );
      this.renderSecurity(document.getElementById("viewContainer"));
    },

    isUser2FAActive(u) {
      return Boolean(u && u.twoFactorEnabled !== false && String(u.twoFactorSecret || "").trim().length >= 8);
    },

    _canManageUser2FA(actor, targetUser) {
      if (!actor || !targetUser) return false;
      const isOwner = actor.role === "owner" || actor.id === "usr_owner_root" || actor.id === "user_owner_default";
      return isOwner || String(actor.id) === String(targetUser.id);
    },

    _refresh2FAViews() {
      const vc = document.getElementById("viewContainer");
      if (!vc) return;
      if (this.currentView === "security" && typeof this.renderSecurity === "function") {
        this.renderSecurity(vc);
      } else if (this.currentView === "settings" && typeof this.renderSettings === "function") {
        const secPanel = document.getElementById("settingsTabPanel_security");
        const wasOnSecurityTab = Boolean(secPanel && secPanel.style.display !== "none");
        Promise.resolve(this.renderSettings(vc)).then(() => {
          if (wasOnSecurityTab && typeof this.switchSettingsTab === "function") {
            this.switchSettingsTab("security");
          }
        });
      }
    },

    async viewUser2FA(userId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const targetId = userId || (this.currentUser && this.currentUser.id);
      const u = targetId ? await dbGet("users", targetId) : null;
      if (!u) return;

      const icon = (name, size = 15) => (typeof window.smpIcon === "function" ? window.smpIcon(name, size) : "");
      const canManage = this._canManageUser2FA(this.currentUser, u);
      const isActive = this.isUser2FAActive(u);

      if (!isActive) {
        const offHtml = `
          <div class="modal-header">
            <h3 class="modal-title" style="display:flex; align-items:center; gap:8px;">
              <span style="color:var(--text-muted); display:inline-flex;">${icon('shield', 18)}</span>
              <span>${isBn ? '2FA সিকিউরিটি স্ট্যাটাস' : '2FA Security Status'} — ${escapeHtml(u.name)}</span>
            </h3>
            <button type="button" class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="padding:24px 20px; text-align:center;">
            <div style="width:52px; height:52px; border-radius:8px; background:var(--bg-surface-alt); border:1px solid var(--border-color); color:var(--text-muted); display:inline-flex; align-items:center; justify-content:center; margin-bottom:12px;">
              ${icon('shield', 24)}
            </div>
            <div style="font-size:15px; font-weight:700; color:var(--text-main); margin-bottom:6px;">
              ${isBn ? 'এই অ্যাকাউন্টের জন্য 2FA বর্তমানে বন্ধ আছে' : '2FA is Currently Off for This Account'}
            </div>
            <p style="font-size:12.5px; color:var(--text-muted); line-height:1.6; max-width:380px; margin:0 auto;">
              ${isBn
                ? 'বর্তমানে এই অ্যাকাউন্টটি শুধু PIN বা পাসওয়ার্ড দিয়ে সুরক্ষিত। আপনি চাইলে এখনই Authenticator অ্যাপ যুক্ত করে ৬-ডিজিট OTP যাচাইয়ের মাধ্যমে 2FA চালু করতে পারেন।'
                : 'This account is currently protected by PIN/Password only. You can turn on 2FA anytime by linking an Authenticator app and verifying a 6-digit OTP.'}
            </p>
          </div>
          <div class="modal-footer" style="justify-content:space-between;">
            <button type="button" class="btn btn-sm btn-outline" onclick="App.closeModal()">${isBn ? 'বন্ধ করুন' : 'Close'}</button>
            ${canManage ? `
              <button type="button" class="btn btn-sm btn-primary" onclick="App.openEnable2FAModal('${u.id}')">
                ${icon('shield', 14)} <span>${isBn ? '2FA চালু করুন' : 'Turn On 2FA'}</span>
              </button>
            ` : ''}
          </div>
        `;
        this.openModal(offHtml);
        return;
      }

      const html = `
        <div class="modal-header">
          <h3 class="modal-title" style="display:flex; align-items:center; gap:8px;">
            <span style="color:var(--primary); display:inline-flex;">${icon('shield', 18)}</span>
            <span>${isBn ? '2FA Authenticator সেটআপ' : '2FA Authenticator Setup'} — ${escapeHtml(u.name)}</span>
          </h3>
          <button type="button" class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="padding:20px; text-align:center;">
          <p style="font-size:12.5px; color:var(--text-muted); margin-bottom:14px;">
            ${isBn ? 'মোবাইলে Google Authenticator বা Microsoft Authenticator অ্যাপ দিয়ে নিচের QR কোড স্ক্যান করুন:' : 'Scan this QR code with Google or Microsoft Authenticator on your phone:'}
          </p>
          <div style="display:flex; justify-content:center; margin-bottom:10px;">
            ${this.renderUserQRCodeSVG(u.twoFactorSecret, u.username)}
          </div>
          ${this.render2FAManualActions('user', u.id, { align: 'center' })}

          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:12px; margin:14px 0 6px;">
            <div style="font-size:12px; font-weight:700; color:var(--text-main); margin-bottom:8px;">
              ${isBn ? 'Authenticator অ্যাপের বর্তমান ৬-সংখ্যার কোড যাচাই করুন:' : 'Test Your Authenticator 6-Digit OTP:'}
            </div>
            <div style="display:flex; justify-content:center; gap:8px;">
              <input type="text" id="test2FAInput" inputmode="numeric" placeholder="000000" maxlength="6" class="form-control" style="max-width:160px; font-family:monospace; text-align:center; font-weight:700; font-size:16px; letter-spacing:2px; font-variant-numeric:tabular-nums;" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,6)" onkeydown="if(event.key==='Enter'){event.preventDefault(); App.testUser2FAOTP('${u.id}');}" />
              <button type="button" class="btn btn-sm btn-primary" onclick="App.testUser2FAOTP('${u.id}')">
                ${isBn ? 'যাচাই করুন' : 'Verify OTP'}
              </button>
            </div>
            <div id="test2FAResult" style="display:none;"></div>
          </div>

          <p style="font-size:11.5px; color:var(--text-muted); line-height:1.5; margin-top:10px;">
            ${isBn ? 'এটি ১০০% অফলাইনে কাজ করে। পাসওয়ার্ড ভুলে গেলে এই ৬-সংখ্যার কোড দিয়ে রিকভারি এবং চাইলে সরাসরি লগইন করতে পারবেন।' : 'Works 100% offline for instant password recovery and optional direct login.'}
          </p>
        </div>
        <div class="modal-footer" style="justify-content:space-between; flex-wrap:wrap; gap:8px;">
          ${canManage ? `
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-outline" onclick="App.openChange2FAModal('${u.id}')">
                ${icon('refreshCw', 14)} <span>${isBn ? '2FA পরিবর্তন করুন' : 'Change 2FA'}</span>
              </button>
              <button type="button" class="btn btn-sm btn-outline" style="color:var(--danger); border-color:rgba(239,68,68,0.35);" onclick="App.openDisable2FAModal('${u.id}')">
                ${icon('lock', 14)} <span>${isBn ? '2FA বন্ধ করুন' : 'Turn Off 2FA'}</span>
              </button>
            </div>
          ` : '<span></span>'}
          <button type="button" class="btn btn-sm btn-primary" onclick="App.closeModal()">${isBn ? 'সম্পন্ন' : 'Done'}</button>
        </div>
      `;

      this.openModal(html);
    },

    async testUser2FAOTP(userId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const inp = document.getElementById("test2FAInput");
      const res = document.getElementById("test2FAResult");
      if (!inp || !res) return;

      const code = inp.value.trim();
      const u = await dbGet("users", userId);
      if (!u || !u.twoFactorSecret) return;

      if (this.verifyTOTPCode(u.twoFactorSecret, code)) {
        res.style.display = "block";
        res.style.color = "var(--success)";
        res.style.background = "var(--success-lt)";
        res.style.padding = "8px 12px";
        res.style.borderRadius = "8px";
        res.style.marginTop = "10px";
        res.style.fontSize = "12px";
        res.style.fontWeight = "700";
        res.textContent = isBn ? "সঠিক. Authenticator কোডটি সঠিকভাবে সিঙ্ক আছে।" : "Valid. Authenticator OTP code is synced.";
      } else {
        res.style.display = "block";
        res.style.color = "var(--danger)";
        res.style.background = "var(--danger-lt)";
        res.style.padding = "8px 12px";
        res.style.borderRadius = "8px";
        res.style.marginTop = "10px";
        res.style.fontSize = "12px";
        res.style.fontWeight = "700";
        res.textContent = isBn ? "অকার্যকর কোড। অ্যাপের চলমান ৬-সংখ্যার কোডটি লিখুন বা ফোনের ঘড়ির সময় যাচাই করুন।" : "Invalid code. Check your current 6-digit OTP or device clock.";
      }
    },

    // Safe 2-Step 2FA Rotation (Never overwrites existing secret until password + new 6-digit OTP are both verified)
    async regenerateUser2FA(userId) {
      return this.openChange2FAModal(userId);
    },

    async _verifyActorCredential(actorUser, enteredVal) {
      const val = String(enteredVal || "").trim();
      if (!actorUser || !val) return false;
      if (actorUser.passwordHash && actorUser.passwordHash === this.hashString(val)) {
        return true;
      }
      const isOwnerAccount = actorUser.role === "owner" || actorUser.id === "usr_owner_root" || actorUser.id === "user_owner_default";
      if (isOwnerAccount && typeof verifyPinHash === "function") {
        const storedHash = this.settings?.hashedPin || localStorage.getItem("smp_hashedPin") || "";
        const storedSalt = this.settings?.pinSalt || localStorage.getItem("smp_pinSalt") || "";
        if (storedHash) {
          try {
            const check = await verifyPinHash(val, storedSalt, storedHash);
            if (check && check.matched) return true;
          } catch (e) {}
        }
      }
      return false;
    },

    async openChange2FAModal(targetUserId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const actor = this.currentUser;
      const resolvedId = targetUserId || (actor && actor.id);
      const targetUser = resolvedId ? await dbGet("users", resolvedId) : actor;
      if (!actor || !targetUser) return;

      // Enforce access control: users may only rotate their own 2FA unless acting as owner
      const isOwner = actor.role === "owner" || actor.id === "usr_owner_root" || actor.id === "user_owner_default";
      if (!isOwner && String(actor.id) !== String(targetUser.id)) {
        (this.showToast || window.showToast || showToast)(
          isBn ? "অন্য ইউজারের 2FA পরিবর্তনের অনুমতি নেই" : "You do not have permission to change another user's 2FA",
          "danger"
        );
        return;
      }

      this._change2FAState = {
        targetUserId: targetUser.id,
        targetName: targetUser.name || targetUser.username || "Admin",
        targetUsername: targetUser.username || "admin",
        step: 1,
        pendingSecret: null,
        verifiedActor: false
      };

      const icon = (name, size = 15) => (typeof window.smpIcon === "function" ? window.smpIcon(name, size) : "");
      const isSelf = String(actor.id) === String(targetUser.id);
      const stepLabel = isBn ? "ধাপ ১ / ২ — পরিচয় যাচাই" : "Step 1 of 2 — Verify Identity";

      const html = `
        <div class="modal-header">
          <h3 class="modal-title" style="display:flex; align-items:center; gap:8px;">
            <span style="color:var(--primary); display:inline-flex;">${icon('shield', 18)}</span>
            <span>${isBn ? '2FA পরিবর্তন করুন' : 'Change 2FA Authenticator'}</span>
          </h3>
          <button type="button" class="icon-btn" onclick="App.cancelChange2FA()">✕</button>
        </div>
        <form onsubmit="App.verifyChange2FAPassword(event)">
          <div class="modal-body" style="padding:18px 20px;">
            <div style="font-size:12px; font-weight:700; color:var(--primary); margin-bottom:10px;">
              ${stepLabel} · ${escapeHtml(targetUser.name)} (@${escapeHtml(targetUser.username)})
            </div>
            <p style="font-size:12.5px; color:var(--text-muted); line-height:1.55; margin:0 0 14px 0;">
              ${isBn
                ? (isSelf
                    ? "নতুন Authenticator QR তৈরি করার আগে নিরাপত্তার জন্য আপনার বর্তমান PIN বা পাসওয়ার্ড দিন। নতুন কোড যাচাই না হওয়া পর্যন্ত পুরোনো 2FA সচল থাকবে।"
                    : `স্টাফ '${escapeHtml(targetUser.name)}'-এর 2FA পরিবর্তন করতে আপনার অ্যাডমিন PIN বা পাসওয়ার্ড দিয়ে যাচাই করুন।`)
                : (isSelf
                    ? "Verify your current PIN or password before generating a new Authenticator QR. Your existing 2FA stays active until the new code is confirmed."
                    : `Enter your owner PIN or password to rotate 2FA for '${escapeHtml(targetUser.name)}'.`)}
            </p>
            <div class="form-group" style="margin-bottom:8px;">
              <label class="form-label" for="change2FAPasswordInput">${isBn ? 'আপনার বর্তমান PIN বা পাসওয়ার্ড *' : 'Your Current PIN or Password *'}</label>
              <div style="position:relative;">
                <input type="password" id="change2FAPasswordInput" class="form-control" required autocomplete="current-password" placeholder="${isBn ? 'বর্তমান PIN বা পাসওয়ার্ড লিখুন...' : 'Enter current PIN or password...'}" style="padding-right:42px;" />
                <button type="button" onclick="App.togglePasswordVisibility('change2FAPasswordInput', this)" style="position:absolute; right:6px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:var(--text-muted); padding:6px;" title="${isBn ? 'দেখুন/লুকান' : 'Show/Hide'}">${icon('eye', 16)}</button>
              </div>
            </div>
            <div id="change2FAStep1Error" style="color:var(--danger); font-size:12px; font-weight:700; display:none; margin-top:6px;"></div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" onclick="App.cancelChange2FA()">${isBn ? 'বাতিল' : 'Cancel'}</button>
            <button type="submit" class="btn btn-primary">${isBn ? 'পরবর্তী ধাপ' : 'Continue'}</button>
          </div>
        </form>
      `;

      this.openModal(html);
      setTimeout(() => {
        const inp = document.getElementById("change2FAPasswordInput");
        if (inp) inp.focus();
      }, 60);
    },

    async verifyChange2FAPassword(e) {
      if (e) e.preventDefault();
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const st = this._change2FAState;
      if (!st || !this.currentUser) return;

      const inp = document.getElementById("change2FAPasswordInput");
      const err = document.getElementById("change2FAStep1Error");
      const entered = inp ? inp.value.trim() : "";

      const valid = await this._verifyActorCredential(this.currentUser, entered);
      if (!valid) {
        if (err) {
          err.textContent = isBn ? "ভুল PIN বা পাসওয়ার্ড। অনুগ্রহ করে পুনরায় চেষ্টা করুন।" : "Incorrect PIN or password. Please try again.";
          err.style.display = "block";
        }
        if (inp) {
          inp.value = "";
          inp.focus();
        }
        return;
      }

      st.verifiedActor = true;
      st.step = 2;
      st.pendingSecret = this.generate2FASecret();
      this.renderChange2FAStep2();
    },

    renderChange2FAStep2() {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const st = this._change2FAState;
      if (!st || !st.verifiedActor || !st.pendingSecret) return;

      const icon = (name, size = 15) => (typeof window.smpIcon === "function" ? window.smpIcon(name, size) : "");
      const qrMarkup = this.renderUserQRCodeSVG(st.pendingSecret, st.targetUsername);

      const html = `
        <div class="modal-header">
          <h3 class="modal-title" style="display:flex; align-items:center; gap:8px;">
            <span style="color:var(--primary); display:inline-flex;">${icon('shield', 18)}</span>
            <span>${isBn ? 'নতুন 2FA সংযুক্ত ও যাচাই করুন' : 'Scan & Confirm New 2FA'}</span>
          </h3>
          <button type="button" class="icon-btn" onclick="App.cancelChange2FA()">✕</button>
        </div>
        <form onsubmit="App.confirmChange2FA(event)">
          <div class="modal-body" style="padding:18px 20px; text-align:center;">
            <div style="font-size:12px; font-weight:700; color:var(--primary); margin-bottom:10px;">
              ${isBn ? 'ধাপ ২ / ২ — নতুন QR স্ক্যান ও ৬-ডিজিট কোড যাচাই' : 'Step 2 of 2 — Scan New QR & Verify 6-Digit Code'} · ${escapeHtml(st.targetName)}
            </div>
            <p style="font-size:12.5px; color:var(--text-muted); line-height:1.5; margin:0 0 12px 0;">
              ${isBn
                ? "Google বা Microsoft Authenticator অ্যাপে নিচের নতুন QR কোড স্ক্যান করে ৬-ডিজিট কোড দিন। যাচাই সফল হলেই নতুন 2FA চালু হবে এবং পুরোনোটি বাতিল হবে।"
                : "Scan this new QR code in Google or Microsoft Authenticator and enter the 6-digit code. Your old 2FA remains untouched until confirmed."}
            </p>
            <div id="change2FAPendingQrWrap" style="display:flex; justify-content:center; margin:10px 0 10px;">
              ${qrMarkup}
            </div>
            <div style="margin-bottom:8px;">
              <button type="button" class="btn btn-xs btn-outline" onclick="App.refreshPending2FAQR()">
                ${icon('refreshCw', 13)} <span>${isBn ? 'ভিন্ন QR কোড তৈরি করুন' : 'Generate Different QR'}</span>
              </button>
            </div>
            <div style="margin-bottom:12px;">
              ${this.render2FAManualActions('rotate', '', { align: 'center' })}
            </div>
            <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:12px; text-align:left;">
              <label class="form-label" for="change2FANewOtpInput" style="display:block; text-align:center; margin-bottom:8px;">
                ${isBn ? 'নতুন Authenticator কোড (৬-ডিজিট) *' : 'New Authenticator Code (6-Digit) *'}
              </label>
              <div style="display:flex; justify-content:center;">
                <input type="text" id="change2FANewOtpInput" class="form-control" inputmode="numeric" maxlength="6" required autocomplete="one-time-code" placeholder="000000" style="max-width:190px; font-family:monospace; text-align:center; font-weight:700; font-size:18px; letter-spacing:0.25em; font-variant-numeric:tabular-nums;" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,6); const er=document.getElementById('change2FAStep2Error'); if(er) er.style.display='none';" />
              </div>
              <div id="change2FAStep2Error" style="color:var(--danger); font-size:12px; font-weight:700; display:none; text-align:center; margin-top:8px;"></div>
            </div>
          </div>
          <div class="modal-footer" style="justify-content:space-between;">
            <button type="button" class="btn btn-outline" onclick="App.cancelChange2FA()">${isBn ? 'বাতিল (পুরোনোটি রাখুন)' : 'Cancel (Keep Current)'}</button>
            <button type="submit" class="btn btn-primary">${icon('check', 15)} <span>${isBn ? 'যাচাই করে 2FA পরিবর্তন করুন' : 'Confirm & Save New 2FA'}</span></button>
          </div>
        </form>
      `;

      this.openModal(html);
      setTimeout(() => {
        const inp = document.getElementById("change2FANewOtpInput");
        if (inp) inp.focus();
      }, 60);
    },

    refreshPending2FAQR() {
      const st = this._change2FAState;
      if (!st || !st.verifiedActor) return;
      st.pendingSecret = this.generate2FASecret();
      const wrap = document.getElementById("change2FAPendingQrWrap");
      if (wrap) {
        wrap.innerHTML = this.renderUserQRCodeSVG(st.pendingSecret, st.targetUsername);
      }
      const inp = document.getElementById("change2FANewOtpInput");
      if (inp) {
        inp.value = "";
        inp.focus();
      }
      const err = document.getElementById("change2FAStep2Error");
      if (err) err.style.display = "none";
    },

    async confirmChange2FA(e) {
      if (e) e.preventDefault();
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const st = this._change2FAState;
      if (!st || !st.verifiedActor || !st.pendingSecret) return;

      const inp = document.getElementById("change2FANewOtpInput");
      const err = document.getElementById("change2FAStep2Error");
      const code = String(inp ? inp.value : "").replace(/[^0-9]/g, "").trim();

      if (code.length !== 6 || !this.verifyTOTPCode(st.pendingSecret, code)) {
        if (err) {
          err.textContent = isBn
            ? "কোডটি মেলেনি। নতুন স্ক্যান করা Authenticator এন্ট্রির বর্তমান ৬-ডিজিট কোড দিন।"
            : "Invalid code. Enter the live 6-digit code from the newly scanned Authenticator entry.";
          err.style.display = "block";
        }
        if (inp) inp.focus();
        return;
      }

      const u = await dbGet("users", st.targetUserId);
      if (!u) {
        this.cancelChange2FA();
        return;
      }

      u.twoFactorSecret = st.pendingSecret;
      u.twoFactorEnabled = true;
      u.twoFactorUpdatedAt = new Date().toISOString();
      await dbPut("users", u);

      if (this.currentUser && String(this.currentUser.id) === String(u.id)) {
        this.currentUser = u;
      }

      this._change2FAState = null;
      this.closeModal();

      (this.showToast || window.showToast || showToast)(
        isBn ? "নতুন 2FA সফলভাবে যাচাই ও পরিবর্তন হয়েছে" : "New 2FA verified and updated successfully",
        "success"
      );
      this.logActivity("security", "CHANGE_2FA",
        `ইউজার '${u.name}' (@${u.username}) এর 2FA Authenticator সফলভাবে পরিবর্তন করা হয়েছে`,
        `2FA Authenticator rotated and verified for user '${u.name}'`
      );

      this._refresh2FAViews();
    },

    cancelChange2FA() {
      this._change2FAState = null;
      this.closeModal();
    },

    // Enable 2FA Modal (OTP-verified activation with fresh secret & privacy-preserving manual import)
    async openEnable2FAModal(targetUserId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const actor = this.currentUser;
      const resolvedId = targetUserId || (actor && actor.id);
      const targetUser = resolvedId ? await dbGet("users", resolvedId) : actor;
      if (!actor || !targetUser) return;

      if (!this._canManageUser2FA(actor, targetUser)) {
        (this.showToast || window.showToast || showToast)(
          isBn ? "অন্য ইউজারের 2FA চালু করার অনুমতি নেই" : "You do not have permission to enable 2FA for another user",
          "danger"
        );
        return;
      }

      const freshSecret = this.generate2FASecret();
      this._enable2FAState = {
        targetUserId: targetUser.id,
        targetName: targetUser.name || targetUser.username || "Admin",
        targetUsername: targetUser.username || "admin",
        pendingSecret: freshSecret
      };

      const icon = (name, size = 15) => (typeof window.smpIcon === "function" ? window.smpIcon(name, size) : "");
      const qrMarkup = this.renderUserQRCodeSVG(freshSecret, this._enable2FAState.targetUsername);

      const html = `
        <div class="modal-header">
          <h3 class="modal-title" style="display:flex; align-items:center; gap:8px;">
            <span style="color:var(--primary); display:inline-flex;">${icon('shield', 18)}</span>
            <span>${isBn ? '2FA সিকিউরিটি চালু করুন' : 'Turn On 2FA Security'}</span>
          </h3>
          <button type="button" class="icon-btn" onclick="App.cancelEnable2FA()">✕</button>
        </div>
        <form onsubmit="App.confirmEnable2FA(event)">
          <div class="modal-body" style="padding:18px 20px; text-align:center;">
            <div style="font-size:12px; font-weight:700; color:var(--primary); margin-bottom:8px;">
              ${escapeHtml(this._enable2FAState.targetName)} (@${escapeHtml(this._enable2FAState.targetUsername)})
            </div>
            <p style="font-size:12.5px; color:var(--text-muted); line-height:1.55; margin:0 0 12px 0;">
              ${isBn
                ? "Google বা Microsoft Authenticator অ্যাপে QR কোড স্ক্যান করে বা নিচের ম্যানুয়াল বাটন দিয়ে যোগ করুন, এরপর ৬-ডিজিট কোড দিয়ে যাচাই করলেই 2FA চালু হয়ে যাবে।"
                : "Scan this QR code or use the manual buttons below in Google or Microsoft Authenticator, then verify the 6-digit code to turn on 2FA."}
            </p>
            <div id="enable2FAPendingQrWrap" style="display:flex; justify-content:center; margin:10px 0;">
              ${qrMarkup}
            </div>
            <div style="margin-bottom:8px;">
              <button type="button" class="btn btn-xs btn-outline" onclick="App.refreshEnable2FAQR()">
                ${icon('refreshCw', 13)} <span>${isBn ? 'ভিন্ন QR কোড তৈরি করুন' : 'Generate Different QR'}</span>
              </button>
            </div>
            <div style="margin-bottom:12px;">
              ${this.render2FAManualActions('enable', '', { align: 'center' })}
            </div>
            <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:12px; text-align:left;">
              <label class="form-label" for="enable2FAOtpInput" style="display:block; text-align:center; margin-bottom:8px;">
                ${isBn ? 'Authenticator অ্যাপের ৬-ডিজিট কোড দিন *' : 'Enter 6-Digit Authenticator Code *'}
              </label>
              <div style="display:flex; justify-content:center;">
                <input type="text" id="enable2FAOtpInput" class="form-control" inputmode="numeric" maxlength="6" required autocomplete="one-time-code" placeholder="000000" style="max-width:190px; font-family:monospace; text-align:center; font-weight:700; font-size:18px; letter-spacing:0.25em; font-variant-numeric:tabular-nums;" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,6); const er=document.getElementById('enable2FAError'); if(er) er.style.display='none';" />
              </div>
              <div id="enable2FAError" style="color:var(--danger); font-size:12px; font-weight:700; display:none; text-align:center; margin-top:8px;"></div>
            </div>
          </div>
          <div class="modal-footer" style="justify-content:space-between;">
            <button type="button" class="btn btn-outline" onclick="App.cancelEnable2FA()">${isBn ? 'বাতিল' : 'Cancel'}</button>
            <button type="submit" class="btn btn-primary">${icon('check', 15)} <span>${isBn ? 'যাচাই করে 2FA চালু করুন' : 'Verify & Turn On 2FA'}</span></button>
          </div>
        </form>
      `;

      this.openModal(html);
      setTimeout(() => {
        const inp = document.getElementById("enable2FAOtpInput");
        if (inp) inp.focus();
      }, 60);
    },

    refreshEnable2FAQR() {
      const st = this._enable2FAState;
      if (!st) return;
      st.pendingSecret = this.generate2FASecret();
      const wrap = document.getElementById("enable2FAPendingQrWrap");
      if (wrap) {
        wrap.innerHTML = this.renderUserQRCodeSVG(st.pendingSecret, st.targetUsername);
      }
      const inp = document.getElementById("enable2FAOtpInput");
      if (inp) {
        inp.value = "";
        inp.focus();
      }
      const err = document.getElementById("enable2FAError");
      if (err) err.style.display = "none";
    },

    async confirmEnable2FA(e) {
      if (e) e.preventDefault();
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const st = this._enable2FAState;
      if (!st || !st.pendingSecret || !this.currentUser) return;

      const inp = document.getElementById("enable2FAOtpInput");
      const err = document.getElementById("enable2FAError");
      const code = String(inp ? inp.value : "").replace(/[^0-9]/g, "").trim();

      if (code.length !== 6 || !this.verifyTOTPCode(st.pendingSecret, code)) {
        if (err) {
          err.textContent = isBn
            ? "কোডটি মেলেনি. Authenticator অ্যাপের বর্তমান ৬-ডিজিট কোড দিন এবং ফোনের সময় যাচাই করুন।"
            : "Invalid code. Enter the live 6-digit code from your Authenticator app and check device time.";
          err.style.display = "block";
        }
        if (inp) inp.focus();
        return;
      }

      const u = await dbGet("users", st.targetUserId);
      if (!u || !this._canManageUser2FA(this.currentUser, u)) {
        this.cancelEnable2FA();
        return;
      }

      u.twoFactorSecret = st.pendingSecret;
      u.twoFactorEnabled = true;
      u.twoFactorUpdatedAt = new Date().toISOString();
      await dbPut("users", u);

      if (this.currentUser && String(this.currentUser.id) === String(u.id)) {
        this.currentUser = u;
      }

      this._enable2FAState = null;
      this.closeModal();

      (this.showToast || window.showToast || showToast)(
        isBn ? `'${u.name}' এর জন্য 2FA সফলভাবে চালু হয়েছে!` : `2FA enabled successfully for '${u.name}'!`,
        "success"
      );
      this.logActivity("security", "USER_2FA_ENABLED",
        `ইউজার '${u.name}' (@${u.username}) এর জন্য 2FA সিকিউরিটি OTP যাচাইসহ চালু করা হয়েছে`,
        `2FA security enabled and verified via OTP for user '${u.name}'`
      );
      this._refresh2FAViews();
    },

    cancelEnable2FA() {
      this._enable2FAState = null;
      this.closeModal();
    },

    // Disable 2FA Modal (PIN/Password-verified deactivation + complete secret erasure)
    async openDisable2FAModal(targetUserId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const actor = this.currentUser;
      const resolvedId = targetUserId || (actor && actor.id);
      const targetUser = resolvedId ? await dbGet("users", resolvedId) : actor;
      if (!actor || !targetUser) return;

      if (!this._canManageUser2FA(actor, targetUser)) {
        (this.showToast || window.showToast || showToast)(
          isBn ? "অন্য ইউজারের 2FA বন্ধ করার অনুমতি নেই" : "You do not have permission to disable another user's 2FA",
          "danger"
        );
        return;
      }

      this._disable2FAState = {
        targetUserId: targetUser.id,
        targetName: targetUser.name || targetUser.username || "Admin",
        targetUsername: targetUser.username || "admin"
      };

      const icon = (name, size = 15) => (typeof window.smpIcon === "function" ? window.smpIcon(name, size) : "");
      const isSelf = String(actor.id) === String(targetUser.id);

      const html = `
        <div class="modal-header">
          <h3 class="modal-title" style="display:flex; align-items:center; gap:8px;">
            <span style="color:var(--danger); display:inline-flex;">${icon('lock', 18)}</span>
            <span>${isBn ? '2FA সিকিউরিটি বন্ধ করুন' : 'Turn Off 2FA Security'}</span>
          </h3>
          <button type="button" class="icon-btn" onclick="App.cancelDisable2FA()">✕</button>
        </div>
        <form onsubmit="App.confirmDisable2FA(event)">
          <div class="modal-body" style="padding:18px 20px;">
            <div style="font-size:12px; font-weight:700; color:var(--text-main); margin-bottom:10px;">
              ${escapeHtml(targetUser.name)} (@${escapeHtml(targetUser.username)})
            </div>
            <div style="background:rgba(239, 68, 68, 0.08); border:1px solid rgba(239, 68, 68, 0.25); border-radius:10px; padding:12px 14px; font-size:12px; color:var(--text-main); line-height:1.55; margin-bottom:14px;">
              <div style="font-weight:700; color:var(--danger); display:flex; align-items:center; gap:6px; margin-bottom:4px;">
                ${icon('alertTriangle', 15)} <span>${isBn ? 'গুরুত্বপূর্ণ সতর্কতা' : 'Important Notice'}</span>
              </div>
              <div style="color:var(--text-muted);">
                ${isBn
                  ? "2FA বন্ধ করলে বর্তমান Authenticator কী মুছে যাবে এবং OTP দিয়ে লগইন বা সেলফ-সার্ভিস পাসওয়ার্ড রিকভারি বন্ধ হয়ে যাবে। পরে চাইলে যেকোনো সময় নতুন করে 2FA চালু করতে পারবেন।"
                  : "Turning off 2FA clears the current Authenticator key and disables OTP login and self-service 2FA password recovery. You can re-enable it anytime with a fresh QR."}
              </div>
            </div>
            <div class="form-group" style="margin-bottom:6px;">
              <label class="form-label" for="disable2FAPasswordInput">
                ${isBn
                  ? (isSelf ? 'নিশ্চিত করতে আপনার বর্তমান PIN বা পাসওয়ার্ড দিন *' : 'নিশ্চিত করতে আপনার অ্যাডমিন PIN বা পাসওয়ার্ড দিন *')
                  : (isSelf ? 'Enter your current PIN or password to confirm *' : 'Enter your owner PIN or password to confirm *')}
              </label>
              <div style="position:relative;">
                <input type="password" id="disable2FAPasswordInput" class="form-control" required autocomplete="current-password" placeholder="${isBn ? 'বর্তমান PIN বা পাসওয়ার্ড লিখুন...' : 'Enter current PIN or password...'}" style="padding-right:42px;" oninput="const er=document.getElementById('disable2FAError'); if(er) er.style.display='none';" />
                <button type="button" onclick="App.togglePasswordVisibility('disable2FAPasswordInput', this)" style="position:absolute; right:6px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:var(--text-muted); padding:6px;" title="${isBn ? 'দেখুন/লুকান' : 'Show/Hide'}">${icon('eye', 16)}</button>
              </div>
            </div>
            <div id="disable2FAError" style="color:var(--danger); font-size:12px; font-weight:700; display:none; margin-top:6px;"></div>
          </div>
          <div class="modal-footer" style="justify-content:space-between;">
            <button type="button" class="btn btn-outline" onclick="App.cancelDisable2FA()">${isBn ? 'বাতিল (চালু রাখুন)' : 'Cancel (Keep On)'}</button>
            <button type="submit" class="btn btn-primary" style="background:var(--danger); border-color:var(--danger);">${icon('lock', 14)} <span>${isBn ? 'যাচাই করে 2FA বন্ধ করুন' : 'Verify & Turn Off 2FA'}</span></button>
          </div>
        </form>
      `;

      this.openModal(html);
      setTimeout(() => {
        const inp = document.getElementById("disable2FAPasswordInput");
        if (inp) inp.focus();
      }, 60);
    },

    async confirmDisable2FA(e) {
      if (e) e.preventDefault();
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const st = this._disable2FAState;
      if (!st || !this.currentUser) return;

      const inp = document.getElementById("disable2FAPasswordInput");
      const err = document.getElementById("disable2FAError");
      const entered = inp ? inp.value.trim() : "";

      const valid = await this._verifyActorCredential(this.currentUser, entered);
      if (!valid) {
        if (err) {
          err.textContent = isBn ? "ভুল PIN বা পাসওয়ার্ড। সঠিক তথ্য দিয়ে আবার চেষ্টা করুন।" : "Incorrect PIN or password. Please try again.";
          err.style.display = "block";
        }
        if (inp) {
          inp.value = "";
          inp.focus();
        }
        return;
      }

      const u = await dbGet("users", st.targetUserId);
      if (!u || !this._canManageUser2FA(this.currentUser, u)) {
        this.cancelDisable2FA();
        return;
      }

      u.twoFactorEnabled = false;
      u.twoFactorSecret = "";
      u.twoFactorUpdatedAt = new Date().toISOString();
      await dbPut("users", u);

      if (this.currentUser && String(this.currentUser.id) === String(u.id)) {
        this.currentUser = u;
      }

      this._disable2FAState = null;
      this.closeModal();

      (this.showToast || window.showToast || showToast)(
        isBn ? `'${u.name}' এর জন্য 2FA বন্ধ করা হয়েছে।` : `2FA has been turned off for '${u.name}'.`,
        "info"
      );
      this.logActivity("security", "USER_2FA_DISABLED",
        `ইউজার '${u.name}' (@${u.username}) এর 2FA সিকিউরিটি পাসওয়ার্ড যাচাইসহ বন্ধ করা হয়েছে`,
        `2FA security disabled (and secret cleared) for user '${u.name}'`
      );
      this._refresh2FAViews();
    },

    cancelDisable2FA() {
      this._disable2FAState = null;
      this.closeModal();
    },

    // Change Password Modal
    openChangePasswordModal() {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const html = `
        <div class="modal-header">
          <h3 class="modal-title">🔑 ${isBn ? 'পাসওয়ার্ড পরিবর্তন করুন' : 'Change Password'}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <form onsubmit="App.submitChangePassword(event)">
          <div class="modal-body" style="padding:16px;">
            <div class="form-group">
              <label class="form-label">${isBn ? 'বর্তমান পাসওয়ার্ড *' : 'Current Password *'}</label>
              <input type="password" id="currentPassInput" class="form-control" required autocomplete="current-password" />
            </div>
            <div class="form-group">
              <label class="form-label">${isBn ? 'নতুন পাসওয়ার্ড *' : 'New Password *'}</label>
              <input type="password" id="newPassInput" class="form-control" required autocomplete="new-password" />
            </div>
            <div class="form-group">
              <label class="form-label">${isBn ? 'নতুন পাসওয়ার্ড পুনরায় লিখুন *' : 'Confirm New Password *'}</label>
              <input type="password" id="confirmPassInput" class="form-control" required autocomplete="new-password" />
            </div>
            <div id="changePassError" style="color:var(--danger); font-size:12px; font-weight:700; display:none;"></div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? 'বাতিল' : 'Cancel'}</button>
            <button type="submit" class="btn btn-primary">${isBn ? 'পাসওয়ার্ড সেভ করুন' : 'Update Password'}</button>
          </div>
        </form>
      `;

      this.openModal(html);
    },

    async submitChangePassword(e) {
      e.preventDefault();
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const cur = document.getElementById("currentPassInput").value;
      const nw = document.getElementById("newPassInput").value;
      const conf = document.getElementById("confirmPassInput").value;
      const err = document.getElementById("changePassError");

      const curValid = await this._verifyActorCredential(this.currentUser, cur);
      if (!curValid) {
        err.textContent = isBn ? "বর্তমান পাসওয়ার্ড ভুল" : "Current password incorrect";
        err.style.display = "block";
        return;
      }

      if (nw.length < 4) {
        err.textContent = isBn ? "নতুন পাসওয়ার্ড কমপক্ষে ৪ ডিজিট হতে হবে" : "New password must be at least 4 chars";
        err.style.display = "block";
        return;
      }

      if (nw !== conf) {
        err.textContent = isBn ? "নতুন পাসওয়ার্ড দুটি মিলছে না" : "Passwords do not match";
        err.style.display = "block";
        return;
      }

      this.currentUser.passwordHash = this.hashString(nw);
      await dbPut("users", this.currentUser);
      if (typeof this.syncUserCredentialToSecuritySettings === "function") {
        await this.syncUserCredentialToSecuritySettings(this.currentUser, nw);
      }
      if (window.SelfHostedSync && typeof window.SelfHostedSync.syncAccountCredential === "function") {
        await window.SelfHostedSync.syncAccountCredential({
          userId: this.currentUser.id,
          username: this.currentUser.username,
          name: this.currentUser.name,
          role: this.currentUser.role,
          status: this.currentUser.status,
          currentCredential: cur,
          newCredential: nw,
          totpSecret: this.currentUser.twoFactorSecret || null,
          twoFactorEnabled: this.currentUser.twoFactorEnabled !== false && Boolean(this.currentUser.twoFactorSecret)
        });
      }
      this.closeModal();
      (this.showToast || window.showToast || showToast)(isBn ? "পাসওয়ার্ড সফলভাবে পরিবর্তিত হয়েছে ✅" : "Password updated successfully ✅");
      this.logActivity("security", "CHANGE_PASSWORD",
        `ইউজার '${this.currentUser.name}' নিজের পাসওয়ার্ড পরিবর্তন করেছেন`,
        `User '${this.currentUser.name}' changed password`
      );
    },

    // Self-Service 2FA Password Reset Modal
    openSelfService2FAResetModal() {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const html = `
        <div class="modal-header">
          <h3 class="modal-title">🔐 ${isBn ? '2FA দিয়ে পাসওয়ার্ড রিসেট' : 'Self-Service 2FA Password Reset'}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <form onsubmit="App.submitSelfService2FAReset(event)">
          <div class="modal-body" style="padding:18px;">
            <p style="font-size:12px; color:var(--text-muted); margin-bottom:14px;">
              ${isBn ? 'আপনার মোবাইলের Google / Microsoft Authenticator অ্যাপের ৬-সংখ্যার চলমান ওটিপি দিন:' : 'Enter current 6-digit OTP code from your Authenticator app:'}
            </p>
            <div class="form-group">
              <label class="form-label">${isBn ? 'ইউজারনেম *' : 'Username *'}</label>
              <input type="text" id="reset2FAUsername" class="form-control" required placeholder="admin / cashier" />
            </div>
            <div class="form-group">
              <label class="form-label">${isBn ? '৬-সংখ্যার Authenticator OTP *' : '6-digit Authenticator OTP *'}</label>
              <input type="text" id="reset2FAOtp" class="form-control" required placeholder="123456" maxlength="6" style="font-family:monospace; font-size:16px; font-weight:700; letter-spacing:2px;" />
            </div>
            <div class="form-group">
              <label class="form-label">${isBn ? 'নতুন পাসওয়ার্ড *' : 'New Password *'}</label>
              <div style="position:relative;">
                <input type="password" id="reset2FANewPass" class="form-control" required placeholder="${isBn ? 'কমপক্ষে ৪ ডিজিট' : 'Min 4 characters'}" autocomplete="new-password" style="padding-right:42px;" />
                <button type="button" onclick="App.togglePasswordVisibility('reset2FANewPass', this)" style="position:absolute; right:6px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:var(--text-muted); padding:8px; display:flex; align-items:center; justify-content:center; min-width:36px; min-height:36px; transition:color 0.2s ease, transform 0.15s ease;" title="${isBn ? 'পাসওয়ার্ড দেখুন' : 'Show Password'}">
                  <span style="display:inline-flex; align-items:center; justify-content:center; pointer-events:none;">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                  </span>
                </button>
              </div>
            </div>
            <div id="reset2FAError" style="color:var(--danger); font-size:12px; font-weight:700; display:none;"></div>
          </div>
          <div class="modal-footer" style="justify-content:flex-end;">
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn btn-sm btn-outline" onclick="App.closeModal()">${isBn ? 'বাতিল' : 'Cancel'}</button>
              <button type="submit" class="btn btn-sm btn-primary">${isBn ? 'রিসেট নিশ্চিত করুন' : 'Reset Password'}</button>
            </div>
          </div>
        </form>
      `;

      this.openModal(html);
    },

    async submitSelfService2FAReset(e) {
      e.preventDefault();
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const username = document.getElementById("reset2FAUsername").value.trim().toLowerCase();
      const otp = document.getElementById("reset2FAOtp").value.trim();
      const newPass = document.getElementById("reset2FANewPass").value;
      const err = document.getElementById("reset2FAError");

      const users = await dbGetAll("users") || [];
      const user = users.find(u => u.username.toLowerCase() === username);

      if (!user) {
        err.textContent = isBn ? "এই ইউজারনেম পাওয়া যায়নি" : "Username not found";
        err.style.display = "block";
        return;
      }

      if (user.twoFactorEnabled === false || !user.twoFactorSecret) {
        err.textContent = isBn
          ? "এই অ্যাকাউন্টে 2FA বন্ধ আছে। পাসওয়ার্ড রিসেট করতে শপ মালিক বা অ্যাডমিনের সাহায্য নিন।"
          : "2FA is turned off for this account. Please contact the shop owner or admin to reset your password.";
        err.style.display = "block";
        return;
      }

      if (!this.verifyTOTPCode(user.twoFactorSecret, otp)) {
        err.textContent = isBn ? "ভুল Authenticator ওটিপি কোড। অনুগ্রহ করে যাচাই করুন।" : "Invalid Authenticator OTP code";
        err.style.display = "block";
        return;
      }

      if (newPass.length < 4) {
        err.textContent = isBn ? "নতুন পাসওয়ার্ড কমপক্ষে ৪ ডিজিট হতে হবে" : "Password must be at least 4 characters";
        err.style.display = "block";
        return;
      }

      user.passwordHash = this.hashString(newPass);
      await dbPut("users", user);
      if (typeof this.syncUserCredentialToSecuritySettings === "function") {
        await this.syncUserCredentialToSecuritySettings(user, newPass);
      }
      if (window.SelfHostedSync && typeof window.SelfHostedSync.syncAccountCredential === "function") {
        await window.SelfHostedSync.syncAccountCredential({
          userId: user.id,
          username: user.username,
          name: user.name,
          role: user.role,
          status: user.status,
          currentCredential: otp,
          newCredential: newPass,
          totpSecret: user.twoFactorSecret || null,
          twoFactorEnabled: user.twoFactorEnabled !== false && Boolean(user.twoFactorSecret)
        });
      }
      this.closeModal();
      (this.showToast || window.showToast || showToast)(isBn ? "পাসওয়ার্ড সফলভাবে রিসেট হয়েছে ✅" : "Password reset successfully ✅");
      this.logActivity("security", "SELF_2FA_PASSWORD_RESET",
        `ইউজার '${user.name}' (@${user.username}) 2FA Authenticator ওটিপি দিয়ে পাসওয়ার্ড রিসেট করেছেন`,
        `User '${user.name}' reset password via 2FA OTP`
      );
    },

    // Keep global PBKDF2 app-lock settings synced whenever owner credential is reset via 2FA
    async syncUserCredentialToSecuritySettings(user, newCredential) {
      try {
        const clean = String(newCredential || "").trim();
        if (!user || !clean) return;
        const isOwner = user.role === "owner" || user.id === "usr_owner_root" || user.id === "user_owner_default" || user.username === "admin";
        if (!isOwner) return;

        const nextSecType = /^\d{4}$/.test(clean) ? "pin4" : (/^\d{6}$/.test(clean) ? "pin6" : "password");
        const pinSalt = typeof generateSalt === "function"
          ? generateSalt()
          : (Math.random().toString(36).slice(2) + Date.now().toString(36));
        const hashedPin = typeof hashPin === "function" ? await hashPin(clean, pinSalt) : "";

        this.settings = Object.assign(this.settings || {}, {
          securityType: nextSecType,
          hashedPin: hashedPin,
          pinSalt: pinSalt
        });
        await dbPut("settings", { id: "app_settings", ...this.settings });
        try {
          localStorage.setItem("smp_securityType", nextSecType);
          if (hashedPin) {
            localStorage.setItem("smp_hashedPin", hashedPin);
            localStorage.setItem("smp_pinSalt", pinSalt);
          }
          localStorage.removeItem("smp_pinCode");
        } catch (e) {}
      } catch (err) {
        console.warn("Security settings sync warning:", err);
      }
    },

    // User Switcher Modal
    async openSwitchUserModal() {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const users = await dbGetAll("users") || [];
      const activeUsers = users.filter(u => u.status !== "inactive");

      const html = `
        <div class="modal-header">
          <h3 class="modal-title">🔄 ${isBn ? 'ব্যবহারকারী পরিবর্তন (Switch User)' : 'Switch User'}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="padding:16px;">
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${activeUsers.map(u => `
              <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:12px; display:flex; justify-content:space-between; align-items:center; cursor:pointer; transition:all 0.12s;" onclick="App.promptSwitchUserAuth('${u.id}')">
                <div style="display:flex; align-items:center; gap:10px;">
                  <div style="width:38px; height:38px; border-radius:8px; background:var(--primary-lt); color:var(--primary); display:flex; align-items:center; justify-content:center; font-size:18px; font-weight:700;">
                    ${u.role === 'owner' ? '👑' : (u.role === 'manager' ? '👔' : '💳')}
                  </div>
                  <div>
                    <div style="font-weight:700; font-size:13.5px; color:var(--text-main);">${escapeHtml(u.name)}</div>
                    <div style="font-size:11.5px; color:var(--text-muted); font-family:monospace;">@${escapeHtml(u.username)}</div>
                  </div>
                </div>
                <button class="btn btn-xs btn-outline">${isBn ? 'লগইন' : 'Switch'}</button>
              </div>
            `).join('')}
          </div>
          <div style="margin-top:12px; border-top:1px solid var(--border-color); padding-top:12px;">
            <button type="button" class="btn btn-block" onclick="App.logoutAndLock();" style="color:var(--danger); background:var(--danger-lt); border:1px solid var(--danger); font-weight:700; padding:10px; border-radius:10px; display:flex; align-items:center; justify-content:center; gap:8px; width:100%; cursor:pointer;">
              <span style="font-size:16px;">🔒</span>
              <span>${isBn ? 'লগ আউট ও অ্যাপ লক' : 'Logout & Lock App'}</span>
            </button>
          </div>
        </div>
      `;

      this.openModal(html);
    },

    async promptSwitchUserAuth(userId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const u = await dbGet("users", userId);
      if (!u) return;

      const html = `
        <div class="modal-header">
          <h3 class="modal-title">🔒 ${escapeHtml(u.name)} - ${isBn ? 'লগইন যাচাই' : 'Verify Login'}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <form onsubmit="App.submitSwitchUserAuth(event, '${u.id}')">
          <div class="modal-body" style="padding:18px;">
            <div class="form-group">
              <label class="form-label">${isBn ? 'পাসওয়ার্ড বা ৬-সংখ্যার 2FA কোড লিখুন:' : 'Enter Password or 6-digit 2FA OTP:'}</label>
              <div style="position:relative;">
                <input type="password" id="switchUserAuthInput" class="form-control" required placeholder="${isBn ? 'পাসওয়ার্ড বা ওটিপি...' : 'Password or OTP...'}" autocomplete="current-password" style="padding-right:42px;" />
                <button type="button" onclick="App.togglePasswordVisibility('switchUserAuthInput', this)" style="position:absolute; right:6px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:var(--text-muted); padding:8px; display:flex; align-items:center; justify-content:center; min-width:36px; min-height:36px; transition:color 0.2s ease, transform 0.15s ease;" title="${isBn ? 'পাসওয়ার্ড দেখুন' : 'Show Password'}">
                  <span style="display:inline-flex; align-items:center; justify-content:center; pointer-events:none;">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                  </span>
                </button>
              </div>
            </div>
            <div id="switchAuthError" style="color:var(--danger); font-size:12px; font-weight:700; display:none;"></div>
          </div>
          <div class="modal-footer" style="justify-content:space-between;">
            <button type="button" class="btn btn-sm btn-ghost" onclick="App.openSelfService2FAResetModal()">
              🔑 ${isBn ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot Password?'}
            </button>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn btn-sm btn-outline" onclick="App.closeModal()">${isBn ? 'বাতিল' : 'Cancel'}</button>
              <button type="submit" class="btn btn-sm btn-primary">${isBn ? 'লগইন করুন' : 'Login'}</button>
            </div>
          </div>
        </form>
      `;

      this.openModal(html);
      setTimeout(() => {
        const inp = document.getElementById("switchUserAuthInput");
        if (inp) inp.focus();
      }, 150);
    },

    async submitSwitchUserAuth(e, userId) {
      e.preventDefault();
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const val = document.getElementById("switchUserAuthInput").value.trim();
      const err = document.getElementById("switchAuthError");

      const u = await dbGet("users", userId);
      if (!u || u.status === "inactive") return;

      const isPass = await this._verifyActorCredential(u, val);
      const is2FA = Boolean(val && u.twoFactorSecret && this.verifyTOTPCode(u.twoFactorSecret, val));
      const localOk = Boolean(isPass || is2FA);

      let serverResult = { verified: localOk, offlineFallback: true };
      if (window.SelfHostedSync && typeof window.SelfHostedSync.authenticateLogin === "function") {
        serverResult = await window.SelfHostedSync.authenticateLogin({
          userId: u.id,
          username: u.username,
          credential: val,
          localVerified: localOk,
          localUser: u
        });
      }

      const authorized = serverResult.verified || (serverResult.offlineFallback && localOk);
      if (authorized) {
        if (!serverResult.offlineFallback && serverResult.verified && !isPass && !is2FA && val) {
          u.passwordHash = this.hashString(val);
        }
        this.currentUser = u;
        u.lastLogin = new Date().toISOString();
        const _wasRemoteStub = Boolean(u.remoteDirectoryStub);
        if (_wasRemoteStub && window.SelfHostedSync) window.SelfHostedSync._suppressSync = true;
        try {
          await dbPut("users", u);
        } finally {
          if (_wasRemoteStub && window.SelfHostedSync) window.SelfHostedSync._suppressSync = false;
        }
        localStorage.setItem("smp_current_user_id", u.id);
        localStorage.setItem("smp_active_user_id", u.id);
        localStorage.removeItem("smp_app_is_locked");
        this.isLocked = false;
        this.closeModal();
        (this.showToast || window.showToast || showToast)(isBn ? `স্বাগতম, ${u.name}! 🎉` : `Welcome, ${u.name}! 🎉`);
        this.logActivity("security", "USER_LOGIN",
          `ইউজার '${u.name}' (@${u.username}) সফলভাবে লগইন করেছেন`,
          `User '${u.name}' (@${u.username}) logged in`
        );
        this.updateHeaderUI();
        this.navigate("dashboard");
      } else {
        err.textContent = isBn ? "ভুল পাসওয়ার্ড বা 2FA ওটিপি কোড" : "Invalid Password or 2FA OTP code";
        err.style.display = "block";
      }
    },

    // Save Inactivity Auto-Lock setting
    async saveAutoLockSetting(mins) {
      this.settings.autoLockMinutes = parseInt(mins) || 0;
      await dbPut("settings", Object.assign({ id: "app_settings" }, this.settings));
      (this.showToast || window.showToast || showToast)(((window.App?.currentLang || this.currentLang || "en") === "bn") ? "অটো-লক সেটিং সংরক্ষিত হয়েছে ✅" : "Auto-lock settings saved ✅");
    },

    // App Lock Now - Opens Full Screen Lock Screen with User Selection & Password Box
    async lockAppNow() {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      this.closeMobileHeaderMenu();
      this.closeModal();

      localStorage.setItem("smp_app_is_locked", "true");

      const lockOverlay = document.getElementById("pinLockScreen");
      if (!lockOverlay) return;

      let users = (await dbGetAll("users") || []).filter(u => u.status !== "inactive");
      if (users.length === 0) {
        users = [{ id: "admin_1", name: isBn ? "অ্যাডমিন" : "Admin", username: "admin", role: "admin" }];
      }

      if (this.currentUser && users.some(u => u.id === this.currentUser.id)) {
        this.selectedLockUserId = this.currentUser.id;
      } else {
        this.selectedLockUserId = users[0].id;
      }

      this.renderLockScreenUI(users);
      lockOverlay.style.display = "flex";
      this.isLocked = true;
      document.body.style.overflow = "hidden";

      setTimeout(() => {
        const inp = document.getElementById("lockScreenPasswordInput");
        if (inp) {
          inp.value = "";
          inp.focus();
        }
      }, 120);
    },

    toggleLockLanguage() {
      const newLang = ((window.App?.currentLang || this.currentLang || "en") === "bn") ? "en" : "bn";
      this.currentLang = newLang;
      if (window.App) window.App.currentLang = newLang;
      localStorage.setItem("smp_lang", newLang);
      const langDisplay = document.getElementById("langDisplay");
      if (langDisplay) langDisplay.textContent = newLang === "bn" ? "BN" : "EN";
      if (typeof updateLanguageUI === "function") {
        updateLanguageUI();
      }
      dbGetAll("users").then(users => {
        const activeUsers = (users || []).filter(u => u.status !== "inactive");
        this.renderLockScreenUI(activeUsers.length > 0 ? activeUsers : [{ id: "admin_1", name: newLang === "bn" ? "অ্যাডমিন" : "Admin", username: "admin", role: "admin" }]);
      });
    },

    toggleLockTheme() {
      const currentTheme = document.documentElement.getAttribute("data-theme") || localStorage.getItem("smp_theme") || "light";
      const newTheme = currentTheme === "dark" ? "light" : "dark";
      this.setTheme(newTheme);
      dbGetAll("users").then(users => {
        const activeUsers = (users || []).filter(u => u.status !== "inactive");
        this.renderLockScreenUI(activeUsers.length > 0 ? activeUsers : [{ id: "admin_1", name: ((window.App?.currentLang || this.currentLang || "en") === "bn") ? "অ্যাডমিন" : "Admin", username: "admin", role: "admin" }]);
      });
    },

    renderLockScreenUI(users) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const lockOverlay = document.getElementById("pinLockScreen");
      if (!lockOverlay) return;

      const logoUrl = this.settings?.shopLogo || this.settings?.shopLogoUrl || "";
      const storeName = this.settings?.shopName || this.settings?.storeName || (isBn ? "স্মার্ট শপ পিওএস" : "Shop Management Pro");
      const selectedUser = users.find(u => u.id === this.selectedLockUserId) || users[0];
      const currentTheme = document.documentElement.getAttribute("data-theme") || localStorage.getItem("smp_theme") || "light";

      // Role translations
      const getRoleLabel = (role) => {
        if (isBn) {
          if (role === 'owner') return 'মালিক';
          if (role === 'admin') return 'অ্যাডমিন';
          if (role === 'manager') return 'ম্যানেজার';
          return 'ক্যাশিয়ার / স্টাফ';
        } else {
          if (role === 'owner') return 'Owner';
          if (role === 'admin') return 'Admin';
          if (role === 'manager') return 'Manager';
          return 'Cashier / Staff';
        }
      };

      const html = `
        <div class="pin-lock-card" id="lockCardElement" style="max-width: 410px; width: 92%; max-height: 94vh; overflow-y: auto; padding: 22px 20px; position: relative; border-radius:8px;">
          
          <!-- Top Ambient Glow Aura -->
          <div class="lock-ambient-glow"></div>

          <!-- Top Non-Overlapping Utility Header (Flex Row) -->
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; position: relative; z-index: 5;">
            <div style="display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; color: var(--primary); background: rgba(15, 118, 110, 0.08); padding: 4px 10px; border-radius:8px; border: 1px solid rgba(15, 118, 110, 0.18);">
              <span style="width: 7px; height: 7px; border-radius: 50%; background: var(--primary); display: inline-block;"></span>
              <span>${isBn ? 'নিরাপদ সেশন লক' : 'Secure Session Lock'}</span>
            </div>

            <div style="display: flex; align-items: center; gap: 6px;">
              <button type="button" onclick="App.toggleLockLanguage()" class="btn btn-xs btn-outline" style="border-radius:8px; font-weight: 700; padding: 4px 10px; background: var(--bg-surface-alt); font-size: 11.5px; box-shadow: var(--shadow-sm);" title="${isBn ? 'Switch to English' : 'বাংলায় দেখুন'}">
                🌐 ${isBn ? 'English' : 'বাংলা'}
              </button>
              <button type="button" onclick="App.toggleLockTheme()" class="btn btn-xs btn-outline" style="border-radius:8px; font-weight: 700; padding: 4px 8px; background: var(--bg-surface-alt); font-size: 13px; box-shadow: var(--shadow-sm);" title="${isBn ? 'থিম পরিবর্তন করুন' : 'Toggle Theme'}">
                ${currentTheme === 'dark' ? '☀️' : '🌙'}
              </button>
            </div>
          </div>

          <!-- 1. Live Digital Clock & Calendar Date with Modern Standard Font -->
          <div class="lock-clock-box">
            <div class="lock-clock-digits">
              <span id="liveLockClockDigits">--:--:--</span>
              <span id="liveLockClockAmpm" class="lock-clock-ampm">--</span>
            </div>
            <div id="liveLockClockDate" class="lock-clock-date">--------</div>
          </div>

          <!-- Store Branding Header -->
          <div style="text-align: center; margin-bottom: 16px; position: relative; z-index: 2;">
            <div style="width: 48px; height: 48px; border-radius: 50%; background: rgba(15, 118, 110, 0.12); color: var(--primary); display: flex; align-items: center; justify-content: center; margin: 0 auto 8px; font-size: 24px; box-shadow: 0 0 20px rgba(15, 118, 110, 0.22);">
              🔒
            </div>
            <h3 style="font-size: 16.5px; font-weight:700; color: var(--text-main); margin-bottom: 2px; line-height: 1.2;">
              ${escapeHtml(storeName)}
            </h3>
            <p style="font-size: 11.5px; color: var(--text-muted); font-weight: 600;">
              ${isBn ? 'সেশনটি লক করা — প্রবেশ করতে পাসওয়ার্ড লিখুন' : 'Session locked — Enter password to resume'}
            </p>
          </div>

          <!-- Username & Password Form (no public user enumeration) -->
          <form onsubmit="App.submitLockScreenUnlock(event)" style="position: relative; z-index: 2;">
            <div style="margin-bottom: 12px; text-align: left;">
              <label for="lockScreenUsernameInput" style="font-size: 11.5px; font-weight: 700; color: var(--text-main); display: block; margin-bottom: 5px;">
                👤 ${isBn ? 'ইউজারনেম লিখুন:' : 'Username:'}
              </label>
              <input
                type="text"
                id="lockScreenUsernameInput"
                class="form-control"
                required
                autocomplete="username"
                autocapitalize="none"
                spellcheck="false"
                value="${escapeHtml(this._lastTypedLockUsername || '')}"
                placeholder="${isBn ? 'আপনার ইউজারনেম লিখুন (যেমন: admin)' : 'Enter your username (e.g. admin)'}"
                style="font-size: 14px; height: 44px; border-radius: 12px; background: var(--bg-surface); width: 100%;"
              />
            </div>

            <div style="margin-bottom: 14px; text-align: left;">
              <label id="lockUserPassLabel" for="lockScreenPasswordInput" style="font-size: 11.5px; font-weight: 700; color: var(--text-main); display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
                <span>🔑 ${isBn ? 'PIN / পাসওয়ার্ড (বা 2FA কোড) লিখুন:' : 'Enter PIN / Password (or 2FA Code):'}</span>
              </label>
              
              <div style="position: relative;">
                <input 
                  type="password" 
                  id="lockScreenPasswordInput" 
                  class="form-control" 
                  required 
                  placeholder="${isBn ? 'PIN, পাসওয়ার্ড বা ৬-ডিজিট 2FA কোড...' : 'PIN, password or 6-digit 2FA code...'}" 
                  style="padding-right: 42px; font-size: 14px; height: 46px; border-radius: 12px; background: var(--bg-surface); width: 100%;" 
                  autocomplete="current-password"
                  onkeyup="App.handleLockInputKey(event)"
                  onkeydown="App.handleLockInputKey(event)"
                />
                
                <button 
                  type="button" 
                  id="lockPassToggleBtn"
                  onclick="App.toggleLockPassVisibility()" 
                  style="position: absolute; right: 6px; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; color: var(--text-muted); padding: 8px; display: flex; align-items: center; justify-content: center; min-width: 36px; min-height: 36px; transition: color 0.2s ease, transform 0.15s ease;" 
                  title="${isBn ? 'পাসওয়ার্ড দেখুন' : 'Show Password'}"
                  aria-label="${isBn ? 'পাসওয়ার্ড দেখুন' : 'Show Password'}"
                >
                  <span id="lockPassEyeIcon" style="display: inline-flex; align-items: center; justify-content: center; pointer-events: none;">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                  </span>
                </button>
              </div>

              <!-- Caps Lock Indicator -->
              <div id="lockCapsLockBadge" class="caps-lock-badge">
                <span>⇪</span>
                <span>${isBn ? 'Caps Lock চালু আছে' : 'Caps Lock is ON'}</span>
              </div>

              <div id="lockScreenError" style="color: var(--danger); font-size: 11.5px; font-weight: 700; margin-top: 5px; display: none;"></div>
            </div>

            <button type="submit" class="btn btn-primary btn-block" style="height: 46px; font-size: 14px; font-weight:700; border-radius: 12px; background: var(--primary); box-shadow: 0 4px 14px rgba(15, 118, 110, 0.35); width: 100%;">
              🔓 ${isBn ? 'সিস্টেমে প্রবেশ করুন' : 'Unlock & Login'}
            </button>
          </form>

          <div style="margin-top: 12px; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; position: relative; z-index: 2;">
            <button type="button" class="btn btn-xs btn-ghost" onclick="App.openSelfService2FAResetModal()" style="color: var(--text-muted); font-weight: 600; font-size: 12px;">
              🔑 ${isBn ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot Password?'}
            </button>
            <span style="color: var(--border-color); font-size: 12px;">•</span>
            <button type="button" class="btn btn-xs btn-ghost" onclick="App.openLockServerConnectModal()" style="color: var(--primary); font-weight: 700; font-size: 12px;">
              🌐 ${isBn ? 'সার্ভার সংযোগ / পরিবর্তন' : 'Server Connection'}
            </button>
          </div>
          ${(() => {
            const activeSrvUrl = window.SelfHostedSync?.getServerUrl?.() || "";
            if (!activeSrvUrl) return "";
            return `<div style="margin-top: 6px; text-align: center; font-size: 11px; color: var(--text-muted); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; position: relative; z-index: 2;">${escapeHtml(activeSrvUrl)}</div>`;
          })()}
        </div>
      `;

      lockOverlay.innerHTML = html;
      if (typeof this.startLockClock === "function") {
        this.startLockClock();
      } else if (typeof window.App?.startLockClock === "function") {
        window.App.startLockClock();
      }
    },

    async selectLockUser(userId) {
      this.selectedLockUserId = userId;
      let users = (await dbGetAll("users") || []).filter(u => u.status !== "inactive");
      if (users.length === 0) users = [{ id: userId, name: "ইউজার", username: "user" }];
      this.renderLockScreenUI(users);
      const inp = document.getElementById("lockScreenPasswordInput");
      if (inp) {
        inp.value = "";
        inp.focus();
      }
    },

    togglePasswordVisibility(inputId = "confirmActionPassInput", btnEl = null) {
      const inp = typeof inputId === "string" ? document.getElementById(inputId) : inputId;
      if (!inp) return;
      const isCurrentlyPassword = inp.type === "password";
      inp.type = isCurrentlyPassword ? "text" : "password";

      const btn = btnEl || (typeof event !== "undefined" && event && event.currentTarget) || (inp.parentElement ? inp.parentElement.querySelector("button") : null);
      if (btn) {
        const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
        btn.title = isCurrentlyPassword 
          ? (isBn ? 'পাসওয়ার্ড লুকান' : 'Hide Password')
          : (isBn ? 'পাসওয়ার্ড দেখুন' : 'Show Password');
        btn.style.color = isCurrentlyPassword ? "var(--primary)" : "var(--text-muted)";
        
        const openEyeSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
        const closedEyeSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`;
        
        btn.innerHTML = `<span style="display:inline-flex; align-items:center; justify-content:center; pointer-events:none;">${isCurrentlyPassword ? closedEyeSvg : openEyeSvg}</span>`;
      }
      try { inp.focus(); } catch (e) {}
    },
    highlightSearchMatch(text, query) {
      if (!text) return "";
      if (!query || typeof query !== "string" || !query.trim()) return escapeHtml(text);
      const str = String(text);
      const escQuery = query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`(${escQuery})`, "gi");
      return escapeHtml(str).replace(regex, '<mark class="search-highlight">$1</mark>');
    },
    async shareCustomerWhatsAppReminder(customerId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const cust = await dbGet("customers", customerId);
      if (!cust) return;
      const due = parseFloat(cust.dueBalance) || 0;
      if (due <= 0) {
        (this.showToast || window.showToast || showToast)(isBn ? "এই কাস্টমারের কোনো বকেয়া নেই 🎉" : "No due balance for this customer 🎉", "info");
        return;
      }
      let phone = (cust.phone || "").replace(/[^0-9]/g, "");
      if (phone.startsWith("01")) phone = "88" + phone;
      const shopName = this.settings?.shopName || (isBn ? "আমাদের দোকান" : "Our Shop");
      const msg = isBn 
        ? `আসসালামু আলাইকুম ${cust.name}। ${shopName}-এ আপনার বর্তমান বকেয়া পাওনা ৳${due} । পরিশোধ করার বিনীত অনুরোধ। ধন্যবাদ!`
        : `Dear ${cust.name}, Outstanding balance at ${shopName} is ৳${due}. Kindly clear your due. Thank you!`;
      const url = "https://wa.me/" + (phone || "") + "?text=" + encodeURIComponent(msg);
      window.safeOpenExternal(url);
    },

    async submitLockScreenUnlock(e) {
      if (e) e.preventDefault();
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const typedUsername = (document.getElementById("lockScreenUsernameInput")?.value || "").trim().toLowerCase();
      const val = document.getElementById("lockScreenPasswordInput")?.value?.trim() || "";
      const err = document.getElementById("lockScreenError");
      const lockCard = document.getElementById("lockCardElement");

      if (!typedUsername) {
        if (err) {
          err.textContent = isBn ? "অনুগ্রহ করে আপনার ইউজারনেম লিখুন" : "Please enter your username";
          err.style.display = "block";
        }
        document.getElementById("lockScreenUsernameInput")?.focus();
        return;
      }

      this._lastTypedLockUsername = typedUsername;
      const users = (await dbGetAll("users") || []).filter(u => u.status !== "inactive");
      let u = users.find(x => String(x.username || "").trim().toLowerCase() === typedUsername) || null;

      const isPass = Boolean(u && val && u.passwordHash && u.passwordHash === this.hashString(val));
      let isPbkdf2Match = false;
      const isOwnerAccount = Boolean(u && (u.role === "owner" || u.id === "usr_owner_root" || u.id === "user_owner_default"));
      if (!isPass && u && val && isOwnerAccount && typeof verifyPinHash === "function") {
        const storedHash = this.settings?.hashedPin || localStorage.getItem("smp_hashedPin") || "";
        const storedSalt = this.settings?.pinSalt || localStorage.getItem("smp_pinSalt") || "";
        if (storedHash) {
          try {
            const check = await verifyPinHash(val, storedSalt, storedHash);
            isPbkdf2Match = Boolean(check && check.matched);
          } catch (err) {
            isPbkdf2Match = false;
          }
        }
      }
      const userHas2FA = Boolean(
        u && (this.isUser2FAActive ? this.isUser2FAActive(u) : (u.twoFactorEnabled !== false && u.twoFactorSecret))
      );
      const is2FA = Boolean(u && val && userHas2FA && this.verifyTOTPCode(u.twoFactorSecret, val));
      const localOk = Boolean(u && (isPass || isPbkdf2Match || is2FA));

      let serverResult = { verified: localOk, offlineFallback: true };
      if (window.SelfHostedSync && typeof window.SelfHostedSync.authenticateLogin === "function") {
        serverResult = await window.SelfHostedSync.authenticateLogin({
          userId: u?.id,
          username: typedUsername,
          credential: val,
          localVerified: localOk,
          localUser: u
        });
      }

      const authorized = serverResult.verified || (serverResult.offlineFallback && localOk);
      if (authorized) {
        if (!u && serverResult.user) {
          u = {
            id: serverResult.user.id,
            username: serverResult.user.username,
            name: serverResult.user.name,
            role: serverResult.user.role,
            status: serverResult.user.status || "active",
            twoFactorEnabled: Boolean(serverResult.user.twoFactorEnabled),
            permissions: Object.assign({}, this.DEFAULT_ROLE_PERMS?.[serverResult.user.role] || {}),
            remoteDirectoryStub: true,
            createdAt: new Date().toISOString()
          };
        } else if (u && serverResult.user) {
          u.role = serverResult.user.role || u.role;
          u.name = serverResult.user.name || u.name;
          u.status = serverResult.user.status || u.status;
          u.twoFactorEnabled = Boolean(serverResult.user.twoFactorEnabled);
        }
        if (!u) {
          if (err) {
            err.textContent = isBn ? "ভুল ইউজারনেম বা পাসওয়ার্ড" : "Invalid username or password";
            err.style.display = "block";
          }
          return;
        }
        this.selectedLockUserId = u.id;
        if (!serverResult.offlineFallback && serverResult.verified && !isPass && !is2FA && val) {
          u.passwordHash = this.hashString(val);
        }
        this.currentUser = u;
        u.lastLogin = new Date().toISOString();
        const _wasRemoteStub = Boolean(u.remoteDirectoryStub);
        if (_wasRemoteStub && window.SelfHostedSync) window.SelfHostedSync._suppressSync = true;
        try {
          await dbPut("users", u);
        } finally {
          if (_wasRemoteStub && window.SelfHostedSync) window.SelfHostedSync._suppressSync = false;
        }
        localStorage.setItem("smp_current_user_id", u.id);
        localStorage.setItem("smp_active_user_id", u.id);
        localStorage.removeItem("smp_app_is_locked");

        this.isLocked = false;
        const lockOverlay = document.getElementById("pinLockScreen");
        if (lockOverlay) lockOverlay.style.display = "none"; this.stopLockClock();
        document.body.style.overflow = "";

        (this.showToast || window.showToast || showToast)(
          isBn ? `স্বাগতম, ${u.name}! 🎉` : `Welcome, ${u.name}! 🎉`,
          "success"
        );

        this.logActivity("security", "USER_LOGIN",
          `ইউজার '${u.name}' (@${u.username}) লক স্ক্রিন থেকে সফলভাবে প্রবেশ করেছেন`,
          `User '${u.name}' unlocked session via lock screen`
        );

        this.updateHeaderUI();
        this.resetInactivityTimer();
        await this.navigate(this.currentView || "dashboard", false);
      } else {
        if (err) {
          err.textContent = isBn
            ? "ভুল ইউজারনেম, PIN, পাসওয়ার্ড বা ওটিপি কোড"
            : "Invalid username, PIN, password, or OTP code";
          err.style.display = "block";
        }
        if (lockCard) {
          lockCard.classList.remove("pin-shake");
          void lockCard.offsetWidth;
          lockCard.classList.add("pin-shake");
        }
        const inp = document.getElementById("lockScreenPasswordInput");
        if (inp) {
          inp.value = "";
          inp.focus();
        }
      }
    },

    async logoutAndLock() {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      this.closeMobileHeaderMenu();

      if (window.SelfHostedSync && typeof window.SelfHostedSync.logout === "function") {
        await window.SelfHostedSync.logout();
      }

      const userName = this.currentUser?.name || (isBn ? "ব্যবহারকারী" : "User");
      this.currentUser = null;
      localStorage.removeItem("smp_current_user_id");
      localStorage.removeItem("smp_active_user_id");

      (this.showToast || window.showToast || showToast)(
        isBn ? `🔒 ${userName} সফলভাবে লগ আউট হয়েছেন। অ্যাপ লক করা হলো।` : `🔒 ${userName} logged out. App locked.`,
        "info"
      );

      await this.lockAppNow();
    },


    
    // Global Store Logo Helper Method
    getStoreLogoUrl() {
      const s = this.settings || window.App?.settings || {};
      return s.shopLogo || s.shopLogoUrl || "";
    },

    async init() {
      try {
        await initDatabase();
        const savedSettings = await dbGet("settings", "app_settings");
        const _hadSavedSettingsAtBoot = Boolean(savedSettings);
        const _rawSavedShopNameAtBoot = savedSettings && savedSettings.shopName ? String(savedSettings.shopName).trim() : "";
        if (savedSettings) {
          this.settings = Object.assign(this.settings, savedSettings);
          if (!this.settings.shopName || this.settings.shopName === "মেসার্স জেনারেল স্টোর" || this.settings.shopName === "মেসার্স ভাই ভাই জেনারেল স্টোর" || this.settings.shopName === "My General Store") {
            this.settings.shopName = "বিসমিল্লাহ জেনারেল ও ডিপার্টমেন্টাল স্টোর";
            if (!this.settings.shopPhone || this.settings.shopPhone === "01712-345678") this.settings.shopPhone = "017XXXXXXXX";
            if (!this.settings.shopAddress || this.settings.shopAddress.includes("মিরপুর")) this.settings.shopAddress = "মেইন বাজার রোড, কানাইঘাট, সিলেট";
            if (!this.settings.shopEmail || this.settings.shopEmail.includes("bhaibhai")) this.settings.shopEmail = "name@example.com";
            if (!this.settings.invoiceFooterNotes) this.settings.invoiceFooterNotes = "আমাদের সাথে কেনাকাটার জন্য আন্তরিক ধন্যবাদ। বিক্রিত পণ্য ৭ দিনের মধ্যে ক্যাশ মেমোসহ পরিবর্তনযোগ্য। আবার আসবেন।";
            try { await dbPut("settings", { id: "app_settings", ...this.settings }); } catch (e) {}
          }
          if (savedSettings.securityScopes) {
            localStorage.setItem("smp_securityScopes", JSON.stringify(savedSettings.securityScopes));
          }
          if (savedSettings.hashedPin) localStorage.setItem("smp_hashedPin", savedSettings.hashedPin);
          else localStorage.removeItem("smp_hashedPin");
          if (savedSettings.pinSalt) localStorage.setItem("smp_pinSalt", savedSettings.pinSalt);
          else localStorage.removeItem("smp_pinSalt");
          // Plaintext PIN storage removed for security.
          localStorage.removeItem("smp_pinCode");
          if (savedSettings.securityType) localStorage.setItem("smp_securityType", savedSettings.securityType);
          if (savedSettings.setupCompleted) localStorage.setItem("smp_setup_completed", "true");
          if (savedSettings.businessMode || (savedSettings.enabledModules && typeof savedSettings.enabledModules === "object")) {
            try {
              localStorage.setItem("smp_module_prefs_v1", JSON.stringify({
                mode: savedSettings.businessMode || "simple",
                enabledModules: savedSettings.enabledModules || {}
              }));
            } catch (e) {}
          }
        } else {
          const storedScopes = localStorage.getItem("smp_securityScopes");
          if (storedScopes) {
            try { this.settings.securityScopes = JSON.parse(storedScopes); } catch(e) {}
          }
          try {
            const rawModPrefs = localStorage.getItem("smp_module_prefs_v1");
            if (rawModPrefs) {
              const parsed = JSON.parse(rawModPrefs);
              if (parsed && typeof parsed === "object") {
                this.settings.businessMode = parsed.mode || "simple";
                this.settings.enabledModules = parsed.enabledModules || {};
              }
            }
          } catch (e) {}
        }

        // Purge legacy Master Recovery Key & Security Question entries from browser storage
        try {
          localStorage.removeItem("smp_masterRecoveryKey");
          localStorage.removeItem("smp_recoveryQuestion");
          localStorage.removeItem("smp_recoveryAnswerHash");
          localStorage.removeItem("smp_recoveryAnswerSalt");
          if (this.settings) {
            delete this.settings.masterRecoveryKey;
            delete this.settings.recoveryQuestion;
            delete this.settings.recoveryAnswerHash;
            delete this.settings.recoveryAnswerSalt;
          }
        } catch (e) {}

        // Apply theme & accent color theme (IndexedDB takes priority, else localStorage, else defaults)
        const savedTheme = localStorage.getItem("smp_theme") || "light";
        this.setTheme(savedTheme);
        if (typeof this.applyAccentTheme === "function") {
          const bootAccent = (this.settings && this.settings.accentTheme)
            ? this.settings.accentTheme
            : (localStorage.getItem("smp_accent_theme") || "teal");
          this.settings = Object.assign(this.settings || {}, { accentTheme: bootAccent });
          this.applyAccentTheme(bootAccent, { persistLocal: true });
        }

        // Apply saved Font & Display settings (IndexedDB takes priority, else localStorage, else defaults)
        if (typeof this.applyFontSettings === "function") {
          let bootFontPrefs = {};
          if (this.settings && (this.settings.englishFont || this.settings.bengaliFont || this.settings.fontScale)) {
            bootFontPrefs = {
              englishFont: this.settings.englishFont,
              bengaliFont: this.settings.bengaliFont,
              fontScale: this.settings.fontScale
            };
          } else {
            try {
              const lsFonts = JSON.parse(localStorage.getItem("smp_font_prefs") || "null");
              if (lsFonts && typeof lsFonts === "object") {
                bootFontPrefs = lsFonts;
                this.settings = Object.assign(this.settings || {}, this.getEffectiveFontPrefs(lsFonts));
              }
            } catch (e) {}
          }
          this.applyFontSettings(bootFontPrefs, { persistLocal: true });
        }

        // Apply language (Default: English)
        const savedLang = localStorage.getItem("smp_lang") || "en";
        this.currentLang = savedLang;
        if (window.App) window.App.currentLang = savedLang;
        document.documentElement.lang = savedLang;
        const langDisplay = document.getElementById("langDisplay");
        if (langDisplay) langDisplay.textContent = savedLang === "bn" ? "BN" : "EN";
        if (typeof initDOMTranslateObserver === "function") {
          initDOMTranslateObserver();
        }
        if (typeof updateLanguageUI === "function") {
          updateLanguageUI();
        }

        // Preserve existing user records and permanently prevent destructive startup wipes
        localStorage.setItem("smp_purged_all_demo_data_v5", "true");
        localStorage.setItem("smp_clean_pure_v1", "true");
        localStorage.setItem("smp_clean_recurring_v2", "true");

        // Determine if this is a genuine first-time installation before seeding default categories/units
        const _needsFirstRunSetup = typeof this.shouldShowFirstRunSetup === "function"
          ? await this.shouldShowFirstRunSetup(_hadSavedSettingsAtBoot, _rawSavedShopNameAtBoot)
          : false;

        // Restore persisted active user session OR enforce login lock screen (after security settings are hydrated)
        await this.ensureDefaultUsers({ skipAutoLock: _needsFirstRunSetup });

        // Seed standard built-in categories & units automatically only when not awaiting first-time business preset selection
        if (!_needsFirstRunSetup) {
          await this.seedDefaultCategories(true);
          await this.seedDefaultUnits(true);
        }

        // Ensure standard built-in "Walk-in Customer" account exists for walk-in ledger integration
        try {
          const walkInCustomer = await dbGet("customers", "walk-in-customer");
          if (!walkInCustomer) {
            await dbPut("customers", {
              id: "walk-in-customer",
              name: "খুচরা ক্রেতা (সাধারণ বিক্রয়)",
              phone: "01XXXXXXXXX",
              address: "সাধারণ ক্যাশ কাউন্টার",
              dueBalance: 0,
              createdAt: new Date().toISOString()
            });
          }
        } catch (e) {
          console.error("Failed to seed walk-in customer:", e);
        }

        // Clean up any legacy duplicate purchase-return entries from income table
        try {
          const allIncomes = await dbGetAll("income");
          const orphanPrIncomes = (allIncomes || []).filter(i => i && i.id && String(i.id).startsWith("INC-PR-"));
          for (const item of orphanPrIncomes) {
            await dbDelete("income", item.id);
          }
        } catch (e) {}

        // Preserve user security settings and credentials across restarts
        try {
          if (this.settings) {
            if (!this.settings.securityType) {
              this.settings.securityType = localStorage.getItem("smp_securityType") || "none";
            }
            if (!this.settings.hashedPin && localStorage.getItem("smp_hashedPin")) {
              this.settings.hashedPin = localStorage.getItem("smp_hashedPin");
            }
          }
          // Request browser storage persistence to prevent eviction
          if (typeof navigator !== "undefined" && navigator.storage && navigator.storage.persist) {
            navigator.storage.persist().catch(() => {});
          }
        } catch(e) {}

        this.updateHeaderUI();

        // Automatic 30-day recycle bin cleanup & header badge update
        try {
          await this.cleanupExpiredRecycleBinItems();
          await this.updateRecycleBinBadge();
        } catch(e) {}

        // Automated cleanup of legacy combo pack records to guarantee 100% accurate physical inventory valuation
        try {
          const prods = await dbGetAll("products");
          const combos = (prods || []).filter(p => p && (p.isComboPack || p.category === "Combo / Offer Pack"));
          for (const cp of combos) {
            await dbDelete("products", cp.id);
          }
        } catch(e) {}

        this._initialized = true;

        // Process queued early calls
        if (this._queue && this._queue.length > 0) {
          const q = this._queue;
          this._queue = [];
          q.forEach(([fn, args]) => {
            if (typeof this[fn] === "function") this[fn].apply(this, args);
          });
        }

        // Setup inactivity timer
        this.resetInactivityTimer();
        window.addEventListener("mousemove", () => this.resetInactivityTimer());
        window.addEventListener("keydown", (e) => {
          this.resetInactivityTimer();


          // Physical keyboard listener for PIN lock screen keypad
          const lockScreen = document.getElementById("pinLockScreen");
          const pinCard = document.getElementById("pinLockCard") || document.getElementById("lockCardElement");
          const secType = (typeof getSecurityType === "function" ? getSecurityType() : "pin4");
          const isPinSec = secType === "pin4" || secType === "pin6";

          if (lockScreen && (lockScreen.style.display === "flex" || lockScreen.style.display === "block") && pinCard && pinCard.style.display !== "none" && isPinSec) {
            const activeTag = document.activeElement ? document.activeElement.tagName : "";
            const activeId = document.activeElement ? document.activeElement.id : "";
            if (activeTag !== "INPUT" || activeId === "pinInput") {
              if (e.key >= "0" && e.key <= "9") {
                e.preventDefault();
                this.handlePinKey(e.key);
              } else if (e.key === "Backspace") {
                e.preventDefault();
                this.backspacePinInput();
              } else if (e.key === "Escape" || e.key === "c" || e.key === "C") {
                e.preventDefault();
                this.clearPinInput();
              } else if (e.key === "Enter") {
                e.preventDefault();
                this.submitPinUnlock();
              }
            }
          }
        });
        window.addEventListener("touchstart", () => this.resetInactivityTimer());

        // Close mobile header popover on outside click
        document.addEventListener("click", (e) => {
          const p = document.getElementById("headerMobilePopover");
          const btn = document.getElementById("headerMobileMenuBtn");
          if (p && p.classList.contains("active")) {
            if (!p.contains(e.target) && (!btn || !btn.contains(e.target))) {
              p.classList.remove("active");
            }
          }
        });

        // Global event delegation for Recycle Bin actions to capture click events reliably
        document.addEventListener("click", (e) => {
          const btn = e.target.closest(".bin-action-btn");
          if (btn) {
            const action = btn.getAttribute("data-action");
            const id = btn.getAttribute("data-id");
            if (action && id) {
              e.preventDefault();
              e.stopPropagation();
              if (action === "restore") {
                this.restoreFromRecycleBin(id);
              } else if (action === "delete") {
                this.permanentlyDeleteFromBin(id);
              } else if (action === "view") {
                this.viewBinItemDetails(id);
              }
            }
          }
        });

        // Universal Browser & Mobile Hardware Back Sync (PopState Listener)
        window.addEventListener("popstate", (e) => {
          const globalModal = document.getElementById("globalModal");
          if (globalModal && globalModal.classList.contains("active")) {
            this.closeModal();
            return;
          }
          const confirmOverlay = document.getElementById("confirmModalOverlay");
          if (confirmOverlay && confirmOverlay.classList.contains("active")) {
            confirmOverlay.classList.remove("active");
            return;
          }
          const printModal = document.getElementById("printReceiptModal");
          if (printModal && printModal.style.display !== "none") {
            printModal.style.display = "none";
            return;
          }

          let targetView = "dashboard";
          if (e.state && e.state.view) {
            targetView = e.state.view;
          } else if (window.location.hash) {
            targetView = window.location.hash.replace("#", "");
          }

          if (this.currentView === "dashboard") {
            window.history.pushState({ view: "dashboard", smpNav: true }, '', '#dashboard');
            if (!this._exitToastShown) {
              this._exitToastShown = true;
              const isBn = this.currentLang === "bn";
              showToast(isBn ? "ড্যাশবোর্ড থেকে বের হতে আবার ব্যাক চাপুন" : "Press back again to exit", "warning", 2500);
              setTimeout(() => { this._exitToastShown = false; }, 2500);
            } else {
              try {
                window.close();
              } catch(e) {}
            }
            return;
          }

          if (targetView && targetView !== this.currentView) {
            this.isNavigatingBack = true;
            this.navigate(targetView, false);
            this.isNavigatingBack = false;
          }
        });

        // Determine initial view from URL hash if available
        const initialHashView = (window.location.hash || "").replace("#", "");
        if (initialHashView && initialHashView !== "dashboard") {
          this.currentView = initialHashView;
        } else {
          try {
            window.history.replaceState({ view: this.currentView || "dashboard", smpNav: true }, '', '#' + (this.currentView || 'dashboard'));
          } catch(e) {}
        }

        // Launch First-Time Installation Setup Wizard on fresh install, otherwise render view ONLY for authenticated sessions
        if (_needsFirstRunSetup && typeof this.openFirstRunSetup === "function") {
          this.openFirstRunSetup();
        } else if (this.currentUser && !this.isLocked) {
          await this.navigate(this.currentView, false);
        } else {
          const vc = document.getElementById("viewContainer");
          if (vc) vc.innerHTML = "";
          await this.lockAppNow();
        }
      } catch (err) {
        const errorMsg = (err && (err.message || err.name)) ? `${err.name || "Error"}: ${err.message || ""}` : (typeof err === "object" ? JSON.stringify(err) : String(err));
        console.warn("App init warning:", errorMsg);
        try {
          if (this.currentUser && !this.isLocked) {
            await this.navigate(this.currentView || "dashboard", false);
          } else {
            await this.lockAppNow();
          }
        } catch (navErr) {
          console.warn("Recovery navigation failed:", navErr);
        }
      }
    },

    updateHeaderUI() {
      const headerTitle = document.getElementById("headerShopName");
      const headerTitleMob = document.getElementById("headerShopNameMobile");
      const headerSub = document.getElementById("headerSubtitle");
      const headerLogo = document.getElementById("headerLogo");
      const shopNameStr = this.settings.shopName || "Shop Management Pro";
      if (headerTitle) headerTitle.textContent = shopNameStr;
      if (headerTitleMob) {
        headerTitleMob.textContent = shopNameStr.length > 18 ? shopNameStr.slice(0, 17) + "…" : shopNameStr;
      }
      if (headerSub) headerSub.textContent = this.settings.shopAddress || "Retail POS & Inventory System";
      const logoUrl = this.settings.shopLogo || this.settings.shopLogoUrl || "";
      if (headerLogo && logoUrl) {
        headerLogo.innerHTML = '<img src="' + logoUrl + '" style="width:100%; height:100%; object-fit:contain; border-radius:8px;" />';
      } else if (headerLogo) {
        headerLogo.textContent = (shopNameStr || "SMP").substring(0, 3).toUpperCase();
      }

      // Sync Desktop Left Sidebar Brand Logo & Name
      const dsShopName = document.getElementById("desktopSidebarShopName");
      const dsLogo = document.getElementById("desktopSidebarLogo");
      if (dsShopName) dsShopName.textContent = shopNameStr;
      if (dsLogo) {
        if (logoUrl) {
          dsLogo.innerHTML = '<img src="' + logoUrl + '" style="width:100%; height:100%; object-fit:contain; border-radius:8px;" />';
        } else {
          dsLogo.textContent = (shopNameStr || "SMP").substring(0, 3).toUpperCase();
        }
      }

      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const headerUserName = document.getElementById("headerUserName");
      const headerUserIcon = document.getElementById("headerUserIcon");
      if (headerUserName) {
        if (this.currentUser) {
          headerUserName.textContent = (this.currentUser.name || this.currentUser.username || "").split(" ")[0] || "User";
          if (headerUserIcon) {
            const rm = this.getRoleMeta ? this.getRoleMeta(this.currentUser.role, isBn) : { icon: "👤" };
            headerUserIcon.textContent = rm.icon || "👤";
          }
        } else {
          headerUserName.textContent = "";
          if (headerUserIcon) headerUserIcon.textContent = "👤";
        }
      }
      if (typeof this.initDesktopSidebar === "function") {
        this.initDesktopSidebar();
      }
      this.updatePopoverProfileUI();
      if (typeof this.updateNavLockIndicators === "function") {
        this.updateNavLockIndicators();
      }
    },

    updateNavLockIndicators() {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const navSelectors = "#desktopAppNav .nav-item, .mobile-bottom-nav .mobile-nav-item, #desktopSidebar .desktop-nav-item";
      document.querySelectorAll(navSelectors).forEach(el => {
        const onclickAttr = el.getAttribute("onclick") || "";
        const m = onclickAttr.match(/App\.navigate\(['"]([^'"]+)['"]\)/);
        if (!m) return;
        const targetView = m[1];
        if (!targetView || targetView === "dashboard" || targetView === "more") return;
        const permKey = this.getViewPermKey ? this.getViewPermKey(targetView) : null;
        const isAllowed = !permKey || this.hasPermission(permKey);
        let lockBadge = el.querySelector(".nav-perm-lock-badge");
        if (!isAllowed) {
          if (!lockBadge) {
            lockBadge = document.createElement("span");
            lockBadge.className = "nav-perm-lock-badge";
            lockBadge.style.cssText = "font-size:10px; margin-left:4px; opacity:0.9; display:inline-flex; align-items:center;";
            lockBadge.textContent = "🔒";
            el.appendChild(lockBadge);
          }
          el.setAttribute("title", isBn ? "🔒 সীমাবদ্ধ মডিউল — ম্যানেজার বা মালিকের অনুমোদন প্রয়োজন" : "🔒 Restricted Module — Requires Supervisor Override");
        } else if (lockBadge) {
          lockBadge.remove();
          el.removeAttribute("title");
        }
      });
    },

    toggleMobileHeaderMenu(e) {
      if (e) e.stopPropagation();
      const p = document.getElementById("headerMobilePopover");
      if (p) {
        const isOpening = !p.classList.contains("active");
        p.classList.toggle("active");
        if (isOpening) {
          this.updatePopoverProfileUI();
          if (typeof updateLanguageUI === "function") {
            updateLanguageUI();
          }
        }
      }
    },

    closeMobileHeaderMenu() {
      const p = document.getElementById("headerMobilePopover");
      if (p) p.classList.remove("active");
    },

    updatePopoverProfileUI() {
      const isBn = ((window.App?.currentLang || this.currentLang || (typeof getAppLang === "function" ? getAppLang() : "en")) === "bn");
      const nameEl = document.getElementById("popoverUserName");
      const roleEl = document.getElementById("popoverUserRole");
      const statusEl = document.getElementById("popoverStatusBadge");
      const avatarEl = document.getElementById("popoverUserAvatar");

      if (this.currentUser) {
        if (nameEl) nameEl.textContent = this.currentUser.name || this.currentUser.username || (isBn ? "ব্যবহারকারী" : "User");
        const r = this.currentUser.role || "cashier";
        const rm = this.getRoleMeta ? this.getRoleMeta(r, isBn) : { icon: "💳", label: isBn ? "স্টাফ" : "Staff", color: "#059669", bg: "rgba(16, 185, 129, 0.15)", border: "rgba(16, 185, 129, 0.35)" };
        if (roleEl) {
          roleEl.textContent = `${rm.icon} ${rm.label}`;
          roleEl.style.background = rm.bg;
          roleEl.style.color = rm.color;
          roleEl.style.border = `1px solid ${rm.border}`;
        }
        if (avatarEl) {
          avatarEl.textContent = rm.icon || "👤";
        }
      }
      if (statusEl) {
        const isOnline = navigator.onLine;
        const isStandalone = window.SelfHostedSync && typeof window.SelfHostedSync.isStandaloneOffline === "function" && window.SelfHostedSync.isStandaloneOffline();
        const hasServerUrl = window.SelfHostedSync && typeof window.SelfHostedSync.getServerUrl === "function" && Boolean(window.SelfHostedSync.getServerUrl());
        const isRealtime = window.SelfHostedSync && typeof window.SelfHostedSync.isRealtimeConnected === "function" && window.SelfHostedSync.isRealtimeConnected();
        const isAuthed = window.SelfHostedSync && typeof window.SelfHostedSync.isAuthenticated === "function" && window.SelfHostedSync.isAuthenticated();

        let connected = isOnline;
        if (!isStandalone && (hasServerUrl || window.SelfHostedSync)) {
          connected = isOnline && (isRealtime || isAuthed);
        } else if (isStandalone) {
          connected = false;
        }

        const label = isRealtime
          ? (isBn ? 'লাইভ সিঙ্ক' : 'Live Sync')
          : (connected ? (isBn ? 'অনলাইন সিঙ্ক' : 'Online Sync') : (isBn ? 'অফলাইন মোড' : 'Offline Mode'));
        statusEl.innerHTML = `<span class="status-dot ${connected ? 'online' : 'offline'}"></span> ${label}`;
      }

      // Explicitly update all popover text items
      const p = document.getElementById("headerMobilePopover");
      if (p) {
        p.querySelectorAll("[data-i18n]").forEach(el => {
          const k = el.getAttribute("data-i18n");
          if (k && typeof t === "function") {
            el.textContent = t(k);
          }
        });
      }

      // Explicitly update all bottom nav items
      const bNav = document.querySelector(".mobile-bottom-nav");
      if (bNav) {
        bNav.querySelectorAll("[data-i18n]").forEach(el => {
          const k = el.getAttribute("data-i18n");
          if (k && typeof t === "function") {
            el.textContent = t(k);
          }
        });
      }

      // Explicitly update desktop nav items
      const dNav = document.querySelector(".app-nav");
      if (dNav) {
        dNav.querySelectorAll("[data-i18n]").forEach(el => {
          const k = el.getAttribute("data-i18n");
          if (k && typeof t === "function") {
            el.textContent = t(k);
          }
        });
      }

      // Sync language on Desktop Sidebar & Desktop Header Context Bar
      this.syncDesktopSidebarLanguage(isBn);

      if (typeof this.updateNavLockIndicators === "function") {
        this.updateNavLockIndicators();
      }
    },

    syncDesktopSidebarLanguage(isBnParam) {
      const isBn = (typeof isBnParam === "boolean")
        ? isBnParam
        : ((window.App?.currentLang || this.currentLang || (typeof getAppLang === "function" ? getAppLang() : "en")) === "bn");
      const sidebar = document.getElementById("desktopSidebar");
      const contextBar = document.getElementById("desktopHeaderContextBar");
      const topAppNav = document.getElementById("desktopAppNav");
      [sidebar, contextBar, topAppNav].forEach(root => {
        if (!root) return;
        root.querySelectorAll("[data-en][data-bn]").forEach(el => {
          el.textContent = isBn ? el.getAttribute("data-bn") : el.getAttribute("data-en");
        });
        root.querySelectorAll("[data-placeholder-en][data-placeholder-bn]").forEach(inp => {
          inp.setAttribute("placeholder", isBn ? inp.getAttribute("data-placeholder-bn") : inp.getAttribute("data-placeholder-en"));
        });
        root.querySelectorAll(".desktop-nav-item").forEach(btn => {
          const lbl = btn.querySelector(".desktop-nav-label[data-en][data-bn]");
          if (lbl) {
            btn.setAttribute("title", isBn ? lbl.getAttribute("data-bn") : lbl.getAttribute("data-en"));
          }
        });
      });
      const allBtn = sidebar?.querySelector(".desktop-sidebar-all-btn");
      if (allBtn) {
        allBtn.setAttribute("title", isBn ? "সকল ফিচার ও মডিউল দেখুন (All Features)" : "View All Features & Modules");
      }
      const modeBtn = document.getElementById("desktopSidebarModeBtn");
      if (modeBtn) {
        const modeTitle = isBn ? "সক্রিয় মডিউল কাস্টমাইজ করুন" : "Customize Active Modules";
        modeBtn.setAttribute("title", modeTitle);
        modeBtn.setAttribute("aria-label", modeTitle);
      }
      if (typeof this.applyModuleVisibility === "function") {
        this.applyModuleVisibility();
      }
      if (this.currentView && typeof this.updateDesktopSidebarActive === "function") {
        this.updateDesktopSidebarActive(this.currentView);
      }
    },

    initDesktopSidebar() {
      if (this._desktopSidebarInitialized) return;
      this._desktopSidebarInitialized = true;
      try {
        const isCollapsed = localStorage.getItem("smp_desktop_sidebar_collapsed") === "1";
        document.body.classList.toggle("desktop-sidebar-collapsed", isCollapsed);
        const iconEl = document.getElementById("desktopSidebarToggleIcon");
        if (iconEl && typeof smpIcon === "function") iconEl.innerHTML = smpIcon(isCollapsed ? "chevronRight" : "chevronLeft", 15);

        const savedGroupsRaw = localStorage.getItem("smp_desktop_nav_groups");
        if (savedGroupsRaw) {
          const savedGroups = JSON.parse(savedGroupsRaw);
          if (savedGroups && typeof savedGroups === "object") {
            Object.keys(savedGroups).forEach(gid => {
              const grpEl = document.querySelector(`.desktop-nav-group[data-group-id="${gid}"]`);
              if (grpEl && savedGroups[gid] === true) {
                grpEl.classList.add("collapsed");
              }
            });
          }
        }
      } catch (e) {}

      // Close open desktop dropdowns when clicking outside, scrolling, or resizing
      document.addEventListener("click", (ev) => {
        if (!ev.target || (!ev.target.closest(".desktop-more-dropdown-wrap") && !ev.target.closest(".desktop-more-dropdown-menu"))) {
          this.closeAllDesktopDropdowns();
        }
      });
      window.addEventListener("scroll", (ev) => {
        if (ev.target && ev.target.classList && ev.target.classList.contains("desktop-more-dropdown-menu")) {
          return;
        }
        this.closeAllDesktopDropdowns();
      }, true);
      window.addEventListener("resize", () => {
        this.closeAllDesktopDropdowns();
      });

      // Keyboard shortcut Alt+S to toggle Desktop Sidebar
      document.addEventListener("keydown", (ev) => {
        if (ev.altKey && (ev.key === "s" || ev.key === "S")) {
          ev.preventDefault();
          this.toggleDesktopSidebar();
        }
      });

      this.syncDesktopSidebarLanguage();
      if (typeof this.applyModuleVisibility === "function") {
        this.applyModuleVisibility();
      }
    },

    // =========================================================================
    // BUSINESS MODES & OPTIONAL MODULE TOGGLES (Non-destructive menu cleaner)
    // =========================================================================
    getModuleCatalog() {
      return [
        // Sales & Customer Extras
        { key: "quotations", group: "sales", en: "Quotations & Estimates", bn: "কোটেশন ও দরপত্র", descEn: "Create price quotes and convert to sales", descBn: "কাস্টমারের জন্য দরপত্র তৈরি ও মেমোতে রূপান্তর" },
        { key: "deliveries", group: "sales", en: "Delivery & Courier", bn: "ডেলিভারি ও কুরিয়ার", descEn: "Track shipments, couriers, and COD status", descBn: "পার্সেল, কুরিয়ার ও ক্যাশ-অন-ডেলিভারি ট্র্যাকিং" },
        { key: "warranty_center", group: "sales", en: "Warranty & Servicing", bn: "ওয়ারেন্টি ও সার্ভিসিং", descEn: "IMEI/serial lookup and repair tickets", descBn: "IMEI/সিরিয়াল ও মেরামত সার্ভিস সেন্টার" },
        { key: "emi_ledger", group: "sales", en: "EMI Installments", bn: "কিস্তি খাতা (EMI)", descEn: "Monthly installment plans and reminders", descBn: "মাসিক কিস্তি পরিকল্পনা ও রিমাইন্ডার" },
        { key: "loyalty_center", group: "sales", en: "Loyalty & Coupons", bn: "লয়্যালটি ও কুপন", descEn: "Reward points, tiers, and promo codes", descBn: "রিওয়ার্ড পয়েন্ট ও ডিসকাউন্ট কুপন" },
        { key: "barcode", group: "sales", en: "Barcode Label Studio", bn: "বারকোড লেবেল স্টুডিও", descEn: "Design and print sticker barcodes", descBn: "স্টিকার বারকোড তৈরি ও প্রিন্ট" },

        // Inventory & Procurement Extras
        { key: "purchase_orders", group: "inventory", en: "Purchase Orders (PO)", bn: "ক্রয় অর্ডার (PO)", descEn: "Send supplier orders before receiving stock", descBn: "স্টক আনার আগে মহাজনের অর্ডার তালিকা" },
        { key: "purchase_returns", group: "inventory", en: "Purchase Returns", bn: "ক্রয় ফেরত", descEn: "Return damaged or wrong items to suppliers", descBn: "মহাজনের কাছে নষ্ট বা ভুল পণ্য ফেরত" },
        { key: "smart_reorder", group: "inventory", en: "Smart Reorder List", bn: "স্মার্ট ফর্দ (Reorder)", descEn: "Auto-suggested restock shopping list", descBn: "কম স্টক পণ্যের স্বয়ংক্রিয় ক্রয় তালিকা" },
        { key: "stock_history", group: "inventory", en: "Stock History", bn: "স্টক হিস্ট্রি", descEn: "Detailed stock-in and stock-out movement log", descBn: "পণ্য ঢোকা ও বের হওয়ার বিস্তারিত হিসাব" },
        { key: "stock_audit", group: "inventory", en: "Physical Stock Audit", bn: "স্টক অডিট", descEn: "Count shelves and reconcile discrepancies", descBn: "দোকানের বাস্তব স্টক গণনা ও মিলানো" },
        { key: "batches", group: "inventory", en: "Batch & Lot Tracking", bn: "ব্যাচ ও লট ট্র্যাকিং", descEn: "Track products by manufacturing lot", descBn: "ব্যাচ নম্বর অনুযায়ী পণ্য হিসাব" },
        { key: "expiry", group: "inventory", en: "Expiry Alerts", bn: "মেয়াদ উত্তীর্ণ অ্যালার্ট", descEn: "Monitor soon-to-expire stock items", descBn: "মেয়াদ শেষ হতে যাওয়া পণ্যের সতর্কবার্তা" },
        { key: "damage_register", group: "inventory", en: "Damage & Write-Off", bn: "ড্যামেজ খাতা", descEn: "Log broken, lost, or spoiled stock", descBn: "নষ্ট বা হারানো পণ্যের হিসাব" },
        { key: "inventory_valuation", group: "inventory", en: "Stock Valuation Report", bn: "স্টক মূল্যায়ন রিপোর্ট", descEn: "Total inventory worth by cost and retail", descBn: "ক্রয় ও বিক্রয় মূল্যে মোট স্টকের দাম" },

        // Accounts & Finance Extras
        { key: "cash_ledger", group: "finance", en: "Cash Book & Register", bn: "ক্যাশ খতিয়ান", descEn: "Running debit/credit cash book", descBn: "দৈনিক জমা-খরচের বিস্তারিত রোকড় বই" },
        { key: "bank_ledger", group: "finance", en: "Bank & Mobile Banking", bn: "ব্যাংক ও মোবাইল ব্যাংকিং", descEn: "Track bKash, Nagad, Rocket & bank accounts", descBn: "বিকাশ, নগদ, রকেট ও ব্যাংক অ্যাকাউন্ট" },
        { key: "income", group: "finance", en: "Other Income", bn: "অন্যান্য আয়", descEn: "Record non-sales income entries", descBn: "বিক্রির বাইরে অতিরিক্ত আয়ের হিসাব" },
        { key: "recurring", group: "finance", en: "Recurring Bills", bn: "নিয়মিত / মাসিক বিল", descEn: "Rent, electricity, internet & scheduled bills", descBn: "দোকান ভাড়া, বিদ্যুৎ ও মাসিক বিল" },
        { key: "cheque_register", group: "finance", en: "Cheque & PDC Register", bn: "চেক রেজিস্টার (PDC)", descEn: "Track issued and received post-dated cheques", descBn: "ব্যাংক চেক ও মেয়াদি চেকের হিসাব" },
        { key: "capital", group: "finance", en: "Capital & Drawings", bn: "মূলধন ও উত্তোলন", descEn: "Owner investment and personal withdrawals", descBn: "মালিকের পুঁজি জমা ও উত্তোলন" },
        { key: "fixed_assets", group: "finance", en: "Fixed Assets", bn: "স্থায়ী সম্পদ", descEn: "Furniture, AC, computers & depreciation", descBn: "ফার্নিচার, কম্পিউটার ও যন্ত্রপাতি হিসাব" },
        { key: "vat_ledger", group: "finance", en: "VAT & Tax Ledger", bn: "ভ্যাট ও ট্যাক্স লেজার", descEn: "VAT collection and NBR treasury challans", descBn: "ভ্যাট সংগ্রহ ও চালান হিসাব" },
        { key: "fiscal_closing", group: "finance", en: "Fiscal Year Closing", bn: "বর্ষ সমাপ্তি (Closing)", descEn: "Close accounting periods safely", descBn: "হিসাব বছর বন্ধ ও জের টানা" },

        // Staff & System Admin Extras
        { key: "staff_payroll", group: "admin", en: "Staff & Payroll", bn: "স্টাফ হাজিরা ও বেতন", descEn: "Attendance, salaries, loans & leaves", descBn: "কর্মচারীদের হাজিরা, বেতন ও ছুটি" },
        { key: "recycle_bin", group: "admin", en: "Recycle Bin", bn: "রিসাইকেল বিন", descEn: "Restore accidentally deleted items", descBn: "মুছে ফেলা তথ্য ফিরিয়ে আনার জায়গা" },
        { key: "audit", group: "admin", en: "System Audit Log", bn: "সিস্টেম অডিট লগ", descEn: "Track user actions and changes", descBn: "কে কখন কী পরিবর্তন করেছেন তার লগ" }
      ];
    },

    getBusinessModes() {
      return [
        {
          id: "simple",
          shortEn: "Simple Shop",
          shortBn: "সহজ দোকান",
          titleEn: "Simple Shop (Recommended)",
          titleBn: "সহজ দোকান (প্রস্তাবিত)",
          descEn: "Clean everyday menu for grocery, general & small retail stores.",
          descBn: "মুদি ও সাধারণ খুচরা দোকানের জন্য হালকা ও পরিষ্কার মেনু।",
          modules: ["bank_ledger", "purchase_returns"]
        },
        {
          id: "electronics",
          shortEn: "Electronics",
          shortBn: "ইলেকট্রনিক্স",
          titleEn: "Electronics & Mobile Shop",
          titleBn: "ইলেকট্রনিক্স ও মোবাইল শপ",
          descEn: "Adds Warranty/IMEI, EMI Installments, Quotations, Barcode & Delivery.",
          descBn: "ওয়ারেন্টি/IMEI, কিস্তি (EMI), কোটেশন, বারকোড ও ডেলিভারি সহ।",
          modules: ["bank_ledger", "purchase_returns", "warranty_center", "emi_ledger", "quotations", "barcode", "deliveries", "damage_register", "stock_history", "staff_payroll", "recycle_bin"]
        },
        {
          id: "wholesale",
          shortEn: "Wholesale",
          shortBn: "পাইকারি",
          titleEn: "Wholesale & Distribution",
          titleBn: "পাইকারি ও ডিস্ট্রিবিউশন",
          descEn: "Adds PO, Smart Reorder, Cheque/PDC, Deliveries, VAT, Capital & Staff.",
          descBn: "ক্রয় অর্ডার, স্মার্ট ফর্দ, চেক, ডেলিভারি, ভ্যাট ও স্টাফ পেরোল সহ।",
          modules: ["bank_ledger", "cash_ledger", "quotations", "deliveries", "purchase_orders", "purchase_returns", "smart_reorder", "stock_history", "stock_audit", "batches", "expiry", "damage_register", "inventory_valuation", "income", "recurring", "cheque_register", "capital", "vat_ledger", "staff_payroll", "recycle_bin", "audit"]
        },
        {
          id: "all",
          shortEn: "All Features",
          shortBn: "সব ফিচার",
          titleEn: "All Features (Full ERP)",
          titleBn: "সব ফিচার (পূর্ণাঙ্গ মোড)",
          descEn: "Show every single available module and ledger in the menus.",
          descBn: "অ্যাপের সকল ৪৩টি মডিউল ও খাতা মেনুতে দেখান।",
          modules: this.getModuleCatalog().map(m => m.key)
        }
      ];
    },

    getRecommendedBusinessMode(businessType) {
      const t = String(businessType || "grocery").toLowerCase();
      if (t === "electronics") return "electronics";
      if (t === "wholesale") return "wholesale";
      return "simple";
    },

    buildModuleEnabledMapForMode(modeId) {
      const modes = this.getBusinessModes();
      const target = modes.find(m => m.id === modeId) || modes[0];
      const presetSet = new Set(target ? target.modules : []);
      const nextMap = {};
      this.getModuleCatalog().forEach(m => { nextMap[m.key] = presetSet.has(m.key); });
      return nextMap;
    },

    getModulePrefs() {
      const catalog = this.getModuleCatalog();
      const modes = this.getBusinessModes();
      let mode = this.settings?.businessMode || null;
      let enabledModules = (this.settings?.enabledModules && typeof this.settings.enabledModules === "object")
        ? { ...this.settings.enabledModules }
        : null;

      if (!mode) {
        try {
          const raw = localStorage.getItem("smp_module_prefs_v1");
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === "object") {
              mode = parsed.mode || null;
              if (!enabledModules && parsed.enabledModules && typeof parsed.enabledModules === "object") {
                enabledModules = { ...parsed.enabledModules };
              }
            }
          }
        } catch (e) {}
      }

      if (!mode) mode = "simple";
      if (!enabledModules || Object.keys(enabledModules).length === 0) {
        const preset = modes.find(m => m.id === mode) || modes[0];
        const presetSet = new Set(preset.modules);
        enabledModules = {};
        catalog.forEach(m => { enabledModules[m.key] = presetSet.has(m.key); });
      } else {
        catalog.forEach(m => {
          if (typeof enabledModules[m.key] !== "boolean") enabledModules[m.key] = false;
        });
      }
      return { mode, enabledModules };
    },

    isModuleEnabled(viewKey) {
      if (!viewKey) return true;
      const aliasMap = {
        pos: "sales",
        cash_book: "cash_ledger",
        banking: "bank_ledger",
        warranty_lookup: "warranty_center",
        damage_writeoff: "damage_register",
        loyalty_credit: "loyalty_center",
        staff: "staff_payroll",
        recurring_transactions: "recurring",
        backup_restore: "backup",
        data_hub: "backup",
        recyclebin: "recycle_bin",
        units: "categories",
        user_manual: "help",
        compliance: "audit"
      };
      const key = aliasMap[viewKey] || viewKey;
      const optionalSet = new Set(this.getModuleCatalog().map(m => m.key));
      if (!optionalSet.has(key)) return true; // Core views & composite parents stay visible
      const prefs = this.getModulePrefs();
      return Boolean(prefs.enabledModules[key]);
    },

    async saveModulePrefs(mode, enabledModules) {
      this.settings = this.settings || {};
      this.settings.businessMode = mode;
      this.settings.enabledModules = { ...enabledModules };
      try {
        localStorage.setItem("smp_module_prefs_v1", JSON.stringify({
          mode,
          enabledModules: this.settings.enabledModules
        }));
      } catch (e) {}
      try {
        await dbPut("settings", { id: "app_settings", ...this.settings });
      } catch (e) {}
      this.applyModuleVisibility();
      if (typeof this.updateModulesSettingsUI === "function") {
        this.updateModulesSettingsUI();
      }
      const drawerContent = document.getElementById("leftDrawerContent");
      if (drawerContent && drawerContent.innerHTML.trim() && typeof renderMoreMenu === "function") {
        renderMoreMenu(drawerContent);
      }
    },

    async setBusinessMode(modeId) {
      const modes = this.getBusinessModes();
      const target = modes.find(m => m.id === modeId);
      if (!target) return;
      const presetSet = new Set(target.modules);
      const nextMap = {};
      this.getModuleCatalog().forEach(m => { nextMap[m.key] = presetSet.has(m.key); });
      await this.saveModulePrefs(modeId, nextMap);
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      showToast(
        isBn ? `${target.shortBn} মোড চালু হয়েছে — মেনু আপডেট করা হয়েছে` : `${target.shortEn} mode applied — menus updated`,
        "success",
        2600
      );
    },

    async toggleOptionalModule(modKey, checked) {
      const prefs = this.getModulePrefs();
      const nextMap = { ...prefs.enabledModules, [modKey]: Boolean(checked) };
      // Detect if the new selection exactly matches any preset
      let matchedMode = "custom";
      const modes = this.getBusinessModes();
      const catalog = this.getModuleCatalog();
      for (const preset of modes) {
        const presetSet = new Set(preset.modules);
        const exact = catalog.every(m => Boolean(nextMap[m.key]) === presetSet.has(m.key));
        if (exact) { matchedMode = preset.id; break; }
      }
      await this.saveModulePrefs(matchedMode, nextMap);
    },

    applyModuleVisibility() {
      const prefs = this.getModulePrefs();
      const modes = this.getBusinessModes();
      const activeModeObj = modes.find(m => m.id === prefs.mode);
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");

      // 1) Update desktop sidebar footer badge
      const badgeEl = document.getElementById("desktopSidebarModeBadge");
      if (badgeEl) {
        badgeEl.textContent = activeModeObj
          ? (isBn ? activeModeObj.shortBn : activeModeObj.shortEn)
          : (isBn ? "কাস্টম" : "Custom");
      }

      // 2) Filter desktop sidebar items and hide empty groups
      const groups = document.querySelectorAll("#desktopSidebarNavScroll .desktop-nav-group");
      groups.forEach(grp => {
        const items = grp.querySelectorAll(".desktop-nav-item");
        let visibleCount = 0;
        items.forEach(item => {
          const vKey = item.getAttribute("data-view") || "";
          const enabled = this.isModuleEnabled(vKey);
          item.style.display = enabled ? "" : "none";
          if (enabled) visibleCount++;
        });
        grp.style.display = visibleCount > 0 ? "" : "none";
      });

      // 3) Filter horizontal top navigation track (#desktopAppNav)
      const topNavItems = document.querySelectorAll("#desktopAppNav .nav-item");
      topNavItems.forEach(item => {
        const oc = item.getAttribute("onclick") || "";
        const m = oc.match(/navigate\(\s*['"]([^'"]+)['"]/);
        if (!m) return;
        const enabled = this.isModuleEnabled(m[1]);
        item.style.display = enabled ? "" : "none";
      });

      // 4) Filter any standalone UI entry points tagged with data-module-key (e.g. header popover links)
      document.querySelectorAll("[data-module-key]").forEach(el => {
        const modKey = el.getAttribute("data-module-key") || "";
        if (!modKey) return;
        el.style.display = this.isModuleEnabled(modKey) ? "" : "none";
      });

      if (typeof this.updateNavScrollButtons === "function") {
        setTimeout(() => this.updateNavScrollButtons(), 40);
      }
    },

    // Reusable Multi-Select Dropdown Component (supports 1, 2+, or all selections cleanly)
    _msRegistry: {},
    _msHandlers: {},
    _msGlobalBound: false,

    _ensureMsGlobalListeners() {
      if (this._msGlobalBound) return;
      this._msGlobalBound = true;
      document.addEventListener("click", (ev) => {
        if (!ev.target || !ev.target.closest(".smp-ms")) {
          this.closeAllMsPanels(true);
        }
      });
      document.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape") {
          this.closeAllMsPanels(false);
        }
      });
    },

    registerMsHandler(id, fn) {
      if (!this._msHandlers) this._msHandlers = {};
      this._msHandlers[id] = fn;
    },

    msSectionHeader(title, meta = "") {
      return `
        <div class="smp-ms-section-bar">
          <span>${title}</span>
          ${meta ? `<span style="font-size:11.5px; font-weight:700; color:var(--primary);">${meta}</span>` : ""}
        </div>
      `;
    },

    buildTabsHtml(opts = {}) {
      const items = Array.isArray(opts.items) ? opts.items : [];
      const active = opts.active !== undefined ? String(opts.active) : (items[0] ? String(items[0].value) : "");
      const escAttr = (s) => String(s == null ? "" : s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
      const escHtml = (s) => String(s == null ? "" : s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      const onSelectFn = opts.onSelectExpr || "";
      const extraAttrName = opts.dataAttr || "";
      return `
        <div class="smp-tab-bar${opts.compact ? " compact" : ""}" role="tablist" aria-label="${escAttr(opts.ariaLabel || "Tabs")}">
          ${items.map(it => {
            const val = String(it.value);
            const isAct = (val === active);
            const safeVal = val.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
            const cntHtml = (it.count !== undefined && it.count !== null && it.count !== "")
              ? `<span class="smp-tab-count">${escHtml(it.count)}</span>`
              : "";
            const iconHtml = it.icon ? `<span class="smp-tab-icon" aria-hidden="true">${it.icon}</span>` : "";
            const extraAttr = extraAttrName ? ` ${extraAttrName}="${escAttr(val)}"` : "";
            const clickHandler = typeof opts.buildOnClick === "function"
              ? opts.buildOnClick(val, safeVal)
              : `${onSelectFn}('${safeVal}')`;
            return `<button type="button" role="tab" aria-selected="${isAct ? "true" : "false"}"${extraAttr} class="smp-tab-btn${isAct ? " active" : ""}" onclick="${escAttr(clickHandler)}">${iconHtml}<span>${escHtml(it.label)}</span>${cntHtml}</button>`;
          }).join("")}
        </div>
      `;
    },

    _formatMsSummary(state, isBn) {
      const items = state.items || [];
      const vals = Array.isArray(state.pending) ? state.pending : [];
      if (vals.length === 0) return { text: state.placeholder || (isBn ? "নির্বাচন করুন" : "Select..."), badge: 0 };
      const labelOf = (v) => {
        const found = items.find(it => String(it.value) === String(v));
        if (!found) return String(v);
        const cntStr = (found.count !== undefined && found.count !== null && found.count !== "") ? ` (${found.count})` : "";
        return `${found.label}${cntStr}`;
      };
      if (vals.length === 1) {
        return { text: labelOf(vals[0]), badge: 0 };
      }
      if (vals.length === 2) {
        return { text: `${labelOf(vals[0])} + ${labelOf(vals[1])}`, badge: 2 };
      }
      return {
        text: isBn ? `${vals.length}টি নির্বাচিত: ${labelOf(vals[0])}...` : `${vals.length} selected: ${labelOf(vals[0])}...`,
        badge: vals.length
      };
    },

    buildMultiSelectHtml(opts = {}) {
      this._ensureMsGlobalListeners();
      const isBn = ((typeof getAppLang === "function" ? getAppLang() : (this.currentLang || "en")) === "bn");
      const id = opts.id || ("ms_" + Math.random().toString(36).slice(2, 8));
      const items = Array.isArray(opts.items) ? opts.items : [];
      const singleMode = Boolean(opts.singleMode);
      const allowAll = Boolean(opts.allowAll);
      const allValue = opts.allValue !== undefined ? String(opts.allValue) : "all";
      const validValues = new Set(items.map(i => String(i.value)));
      let selected = Array.isArray(opts.selected) ? opts.selected.map(String) : (opts.selected ? [String(opts.selected)] : []);
      selected = selected.filter(v => validValues.has(v));
      if (selected.length === 0 && items.length > 0) {
        selected = allowAll && validValues.has(allValue) ? [allValue] : [String(items[0].value)];
      }
      if (singleMode && selected.length > 1) selected = [selected[0]];

      if (!this._msRegistry) this._msRegistry = {};
      this._msRegistry[id] = {
        id,
        items,
        singleMode,
        allowAll,
        allValue,
        minSelected: Math.max(1, Number(opts.minSelected) || 1),
        values: [...selected],
        pending: [...selected],
        dirty: false,
        placeholder: opts.placeholder || (isBn ? "নির্বাচন করুন" : "Select..."),
      };
      const st = this._msRegistry[id];
      const summary = this._formatMsSummary(st, isBn);
      const hint = opts.hint || (singleMode
        ? (isBn ? "একটি নির্বাচন করুন" : "Choose an option")
        : (isBn ? "একাধিক সিলেক্ট করা যাবে (২+ একসাথে)" : "Check 2+ to view together"));

      const escAttr = (s) => String(s == null ? "" : s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

      let lastGroup = "__INIT__";
      const optionsHtml = items.map(it => {
        const val = String(it.value);
        const isSel = st.pending.includes(val);
        let grpHtml = "";
        if (it.group && it.group !== lastGroup) {
          lastGroup = it.group;
          grpHtml = `<div class="smp-ms-group">${escAttr(it.group)}</div>`;
        }
        const safeVal = val.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
        const safeId = id.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
        const countHtml = (it.count !== undefined && it.count !== null && it.count !== "")
          ? `<span class="smp-ms-opt-count">${escAttr(it.count)}</span>`
          : "";
        const onlyHtml = (!singleMode && val !== allValue && items.length > 2)
          ? `<button type="button" class="smp-ms-only" onclick="App.selectMsOnly('${safeId}','${safeVal}',event)" title="${isBn ? "শুধু এটি দেখুন" : "View only this"}">${isBn ? "শুধু" : "Only"}</button>`
          : "";
        return `
          ${grpHtml}
          <div class="smp-ms-option ${singleMode ? "single" : ""} ${isSel ? "selected" : ""}" data-ms-val="${escAttr(val)}" role="${singleMode ? "option" : "menuitemcheckbox"}" aria-selected="${isSel ? "true" : "false"}" tabindex="0" onclick="App.toggleMsOption('${safeId}','${safeVal}',event)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();App.toggleMsOption('${safeId}','${safeVal}',event);}">
            <span class="smp-ms-opt-left">
              <span class="smp-ms-check">${isSel ? (singleMode ? "●" : "✓") : ""}</span>
              <span class="smp-ms-opt-label">${escAttr(it.label)}</span>
            </span>
            <span class="smp-ms-opt-meta">${countHtml}${onlyHtml}</span>
          </div>
        `;
      }).join("");

      const safeId = id.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
      const resetLabel = allowAll ? (isBn ? "সব" : "All") : (isBn ? "রিসেট" : "Reset");

      return `
        <div class="smp-ms ${opts.compact ? "compact" : ""}" id="smpMs_${escAttr(id)}" data-ms-id="${escAttr(id)}">
          <button type="button" class="smp-ms-trigger" aria-haspopup="listbox" aria-expanded="false" aria-label="${escAttr(opts.ariaLabel || st.placeholder)}" onclick="App.toggleMsPanel('${safeId}', event)">
            <span class="smp-ms-trigger-text">
              ${opts.labelPrefix ? `<span class="smp-ms-prefix">${escAttr(opts.labelPrefix)}</span>` : ""}
              <span class="smp-ms-summary" id="smpMsSummary_${escAttr(id)}">${escAttr(summary.text)}</span>
            </span>
            <span class="smp-ms-right">
              <span class="smp-ms-badge" id="smpMsBadge_${escAttr(id)}" style="display:${summary.badge > 1 ? "inline-flex" : "none"};">${summary.badge > 1 ? summary.badge : ""}</span>
              <span class="smp-ms-chev" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
              </span>
            </span>
          </button>
          <div class="smp-ms-panel" role="listbox" ${singleMode ? "" : 'aria-multiselectable="true"'}>
            <div class="smp-ms-head">
              <span>${escAttr(hint)}</span>
              ${!singleMode ? `<button type="button" class="smp-ms-head-action" onclick="App.resetMsPanel('${safeId}', event)">${resetLabel}</button>` : ""}
            </div>
            <div class="smp-ms-list">
              ${optionsHtml}
            </div>
            ${!singleMode ? `
              <div class="smp-ms-foot">
                <span class="smp-ms-foot-status" id="smpMsStatus_${escAttr(id)}">${isBn ? `${st.pending.length}টি নির্বাচিত` : `${st.pending.length} selected`}</span>
                <button type="button" class="smp-ms-apply" onclick="App.applyMsPanel('${safeId}', event)">${isBn ? "প্রয়োগ করুন" : "Apply"}</button>
              </div>
            ` : ""}
          </div>
        </div>
      `;
    },

    _syncMsDom(id) {
      const st = this._msRegistry?.[id];
      const root = document.getElementById("smpMs_" + id);
      if (!st || !root) return;
      const isBn = ((typeof getAppLang === "function" ? getAppLang() : (this.currentLang || "en")) === "bn");
      root.querySelectorAll(".smp-ms-option").forEach(el => {
        const val = el.getAttribute("data-ms-val");
        const isSel = st.pending.includes(val);
        el.classList.toggle("selected", isSel);
        el.setAttribute("aria-selected", isSel ? "true" : "false");
        const chk = el.querySelector(".smp-ms-check");
        if (chk) chk.textContent = isSel ? (st.singleMode ? "●" : "✓") : "";
      });
      const statusEl = document.getElementById("smpMsStatus_" + id);
      if (statusEl) {
        statusEl.textContent = isBn ? `${st.pending.length}টি নির্বাচিত` : `${st.pending.length} selected`;
      }
      const summary = this._formatMsSummary(st, isBn);
      const sumEl = document.getElementById("smpMsSummary_" + id);
      if (sumEl) sumEl.textContent = summary.text;
      const badgeEl = document.getElementById("smpMsBadge_" + id);
      if (badgeEl) {
        badgeEl.style.display = summary.badge > 1 ? "inline-flex" : "none";
        badgeEl.textContent = summary.badge > 1 ? String(summary.badge) : "";
      }
    },

    closeAllMsPanels(autoApplyDirty = false) {
      document.querySelectorAll(".smp-ms.open").forEach(el => {
        const id = el.getAttribute("data-ms-id");
        el.classList.remove("open", "align-right");
        const trig = el.querySelector(".smp-ms-trigger");
        if (trig) trig.setAttribute("aria-expanded", "false");
        const st = id ? this._msRegistry?.[id] : null;
        if (st) {
          if (autoApplyDirty && st.dirty && !st.singleMode) {
            st.dirty = false;
            st.values = [...st.pending];
            const fn = this._msHandlers?.[id];
            if (typeof fn === "function") fn([...st.values]);
          } else {
            st.pending = [...st.values];
            st.dirty = false;
            this._syncMsDom(id);
          }
        }
      });
    },

    toggleMsPanel(id, ev) {
      if (ev) ev.stopPropagation();
      const root = document.getElementById("smpMs_" + id);
      const st = this._msRegistry?.[id];
      if (!root || !st) return;
      const willOpen = !root.classList.contains("open");
      this.closeAllMsPanels(true);
      if (willOpen) {
        st.pending = [...st.values];
        st.dirty = false;
        this._syncMsDom(id);
        root.classList.add("open");
        const trig = root.querySelector(".smp-ms-trigger");
        if (trig) trig.setAttribute("aria-expanded", "true");
        const panel = root.querySelector(".smp-ms-panel");
        if (panel) {
          const rect = panel.getBoundingClientRect();
          if (rect.right > window.innerWidth - 10) {
            root.classList.add("align-right");
          }
        }
      }
    },

    toggleMsOption(id, val, ev) {
      if (ev) ev.stopPropagation();
      const st = this._msRegistry?.[id];
      if (!st) return;
      const v = String(val);
      if (st.singleMode) {
        st.values = [v];
        st.pending = [v];
        st.dirty = false;
        this.closeAllMsPanels(false);
        const fn = this._msHandlers?.[id];
        if (typeof fn === "function") fn([v]);
        return;
      }
      if (st.allowAll && v === st.allValue) {
        st.pending = [st.allValue];
      } else {
        let next = st.pending.filter(x => !(st.allowAll && x === st.allValue));
        if (next.includes(v)) {
          next = next.filter(x => x !== v);
        } else {
          next.push(v);
        }
        if (next.length === 0) {
          next = st.allowAll ? [st.allValue] : [v];
        }
        st.pending = next;
      }
      st.dirty = true;
      this._syncMsDom(id);
    },

    selectMsOnly(id, val, ev) {
      if (ev) ev.stopPropagation();
      const st = this._msRegistry?.[id];
      if (!st) return;
      const v = String(val);
      st.values = [v];
      st.pending = [v];
      st.dirty = false;
      this.closeAllMsPanels(false);
      const fn = this._msHandlers?.[id];
      if (typeof fn === "function") fn([v]);
    },

    resetMsPanel(id, ev) {
      if (ev) ev.stopPropagation();
      const st = this._msRegistry?.[id];
      if (!st) return;
      const def = st.allowAll ? st.allValue : (st.items[0] ? String(st.items[0].value) : "");
      st.values = def ? [def] : [];
      st.pending = [...st.values];
      st.dirty = false;
      this.closeAllMsPanels(false);
      const fn = this._msHandlers?.[id];
      if (typeof fn === "function") fn([...st.values]);
    },

    applyMsPanel(id, ev) {
      if (ev) ev.stopPropagation();
      const st = this._msRegistry?.[id];
      if (!st) return;
      st.values = [...st.pending];
      st.dirty = false;
      this.closeAllMsPanels(false);
      const fn = this._msHandlers?.[id];
      if (typeof fn === "function") fn([...st.values]);
    },

    renderModulesSettingsPanelHtml() {
      const isBn = ((typeof getAppLang === "function" ? getAppLang() : (this.currentLang || "en")) === "bn");
      const prefs = this.getModulePrefs();
      const catalog = this.getModuleCatalog();
      const modes = this.getBusinessModes();
      const enabledCount = catalog.filter(m => prefs.enabledModules[m.key]).length;

      const groupMeta = [
        { id: "sales", titleEn: "Sales & Customer Extras", titleBn: "বিক্রয় ও কাস্টমার অতিরিক্ত মডিউল" },
        { id: "inventory", titleEn: "Inventory & Procurement Extras", titleBn: "স্টক ও ক্রয় অতিরিক্ত মডিউল" },
        { id: "finance", titleEn: "Accounts & Finance Extras", titleBn: "হিসাব ও অর্থ অতিরিক্ত মডিউল" },
        { id: "admin", titleEn: "Staff & System Admin Extras", titleBn: "স্টাফ ও সিস্টেম অ্যাডমিন" }
      ];

      return `
        <div class="smp-mode-banner">
          <div style="flex:1; min-width:220px;">
            <h3 class="smp-mode-banner-title">🧩 ${isBn ? 'ব্যবসার ধরন ও মডিউল কাস্টমাইজেশন' : 'Business Mode & Active Modules'}</h3>
            <p class="smp-mode-banner-sub">
              ${isBn
                ? 'অপ্রয়োজনীয় মেনু লুকিয়ে অ্যাপটি সহজ ও দ্রুত রাখুন। কোনো ফিচার বন্ধ করলে ডাটা কখনো মুছে যায় না—যেকোনো সময় আবার চালু করা যাবে।'
                : 'Hide menus you do not need to keep navigation clean and fast. Turning off a module never deletes data—re-enable it anytime.'}
            </p>
          </div>
          <span class="smp-mode-count-badge" id="smpModulesActiveBadge">
            ${isBn ? `চালু: ${enabledCount} / ${catalog.length} অতিরিক্ত` : `Active: ${enabledCount} / ${catalog.length} extra`}
          </span>
        </div>

        <div style="font-size:12.5px; font-weight:800; color:var(--text-main); margin-bottom:8px;">
          ${isBn ? '১. দ্রুত ব্যবসার ধরন নির্বাচন করুন (এক ক্লিকে):' : '1. Quick Business Mode Presets (1-click):'}
        </div>
        <div class="smp-mode-preset-grid" id="smpModePresetGrid">
          ${modes.map(m => {
            const isActive = prefs.mode === m.id;
            return `
              <button type="button" class="smp-mode-preset-card ${isActive ? 'active' : ''}" data-mode-id="${m.id}" onclick="App.setBusinessMode('${m.id}')">
                <span class="smp-mode-preset-head">
                  <span class="smp-mode-preset-title">${escapeHtml(isBn ? m.titleBn : m.titleEn)}</span>
                  <span class="smp-mode-preset-check">✓</span>
                </span>
                <span class="smp-mode-preset-desc">${escapeHtml(isBn ? m.descBn : m.descEn)}</span>
                <span class="smp-mode-preset-meta">
                  ${isBn ? `+${m.modules.length}টি অতিরিক্ত মডিউল` : `+${m.modules.length} extra modules`}
                </span>
              </button>
            `;
          }).join('')}
        </div>

        <div style="font-size:12.5px; font-weight:800; color:var(--text-main); margin-bottom:8px;">
          ${isBn ? '২. নিজের মতো করে প্রতিটি মডিউল চালু/বন্ধ করুন:' : '2. Fine-tune individual modules:'}
        </div>
        ${groupMeta.map(gm => {
          const items = catalog.filter(c => c.group === gm.id);
          const grpActive = items.filter(c => prefs.enabledModules[c.key]).length;
          return `
            <div class="smp-module-group">
              <div class="smp-module-group-header">
                <span>${escapeHtml(isBn ? gm.titleBn : gm.titleEn)}</span>
                <span class="smp-module-group-count" id="smpModGrpCount_${gm.id}">${grpActive} / ${items.length}</span>
              </div>
              <div class="smp-module-grid">
                ${items.map(mod => {
                  const checked = Boolean(prefs.enabledModules[mod.key]);
                  return `
                    <label class="smp-module-row" for="smpModToggle_${mod.key}">
                      <span class="smp-module-row-info">
                        <span class="smp-module-row-name" style="display:block;">${escapeHtml(isBn ? mod.bn : mod.en)}</span>
                        <span class="smp-module-row-desc" style="display:block;">${escapeHtml(isBn ? mod.descBn : mod.descEn)}</span>
                      </span>
                      <span class="smp-switch">
                        <input type="checkbox" id="smpModToggle_${mod.key}" data-mod-toggle="${mod.key}" ${checked ? 'checked' : ''} onchange="App.toggleOptionalModule('${mod.key}', this.checked)" />
                        <span class="smp-switch-track"></span>
                      </span>
                    </label>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        }).join('')}
      `;
    },

    updateModulesSettingsUI() {
      const prefs = this.getModulePrefs();
      const catalog = this.getModuleCatalog();
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const enabledCount = catalog.filter(m => prefs.enabledModules[m.key]).length;

      const badge = document.getElementById("smpModulesActiveBadge");
      if (badge) {
        badge.textContent = isBn
          ? `চালু: ${enabledCount} / ${catalog.length} অতিরিক্ত`
          : `Active: ${enabledCount} / ${catalog.length} extra`;
      }
      document.querySelectorAll("#smpModePresetGrid .smp-mode-preset-card").forEach(card => {
        card.classList.toggle("active", card.getAttribute("data-mode-id") === prefs.mode);
      });
      document.querySelectorAll("input[data-mod-toggle]").forEach(chk => {
        const key = chk.getAttribute("data-mod-toggle");
        chk.checked = Boolean(prefs.enabledModules[key]);
      });
      ["sales", "inventory", "finance", "admin"].forEach(gid => {
        const items = catalog.filter(c => c.group === gid);
        const grpActive = items.filter(c => prefs.enabledModules[c.key]).length;
        const el = document.getElementById("smpModGrpCount_" + gid);
        if (el) el.textContent = `${grpActive} / ${items.length}`;
      });
    },

    openModulesSettings() {
      if (typeof this.closeLeftDrawer === "function") this.closeLeftDrawer();
      this._activeSettingsTab = "modules";
      if (this.currentView === "settings" && typeof this.switchSettingsTab === "function") {
        this.switchSettingsTab("modules");
        return;
      }
      this.navigate("settings");
    },

    toggleDesktopSidebar() {
      const isNowCollapsed = document.body.classList.toggle("desktop-sidebar-collapsed");
      const iconEl = document.getElementById("desktopSidebarToggleIcon");
      if (iconEl && typeof smpIcon === "function") iconEl.innerHTML = smpIcon(isNowCollapsed ? "chevronRight" : "chevronLeft", 15);
      try {
        localStorage.setItem("smp_desktop_sidebar_collapsed", isNowCollapsed ? "1" : "0");
      } catch (e) {}
    },

    toggleDesktopSidebarGroup(groupId) {
      const grpEl = document.querySelector(`.desktop-nav-group[data-group-id="${groupId}"]`);
      if (!grpEl) return;
      const isCollapsed = grpEl.classList.toggle("collapsed");
      try {
        const savedRaw = localStorage.getItem("smp_desktop_nav_groups");
        const saved = savedRaw ? JSON.parse(savedRaw) : {};
        saved[groupId] = isCollapsed;
        localStorage.setItem("smp_desktop_nav_groups", JSON.stringify(saved));
      } catch (e) {}
    },

    filterDesktopSidebar(query) {
      const q = (query || "").toLowerCase().trim();
      const groups = document.querySelectorAll("#desktopSidebarNavScroll .desktop-nav-group");
      groups.forEach(grp => {
        const items = grp.querySelectorAll(".desktop-nav-item");
        let visibleCount = 0;
        items.forEach(item => {
          const vKey = (item.getAttribute("data-view") || "").toLowerCase();
          const modAllowed = typeof this.isModuleEnabled === "function" ? this.isModuleEnabled(vKey) : true;
          if (!q) {
            item.style.display = modAllowed ? "" : "none";
            if (modAllowed) visibleCount++;
            return;
          }
          const lbl = item.querySelector(".desktop-nav-label");
          const enTxt = (lbl && lbl.getAttribute("data-en") || "").toLowerCase();
          const bnTxt = (lbl && lbl.getAttribute("data-bn") || "").toLowerCase();
          const titleTxt = (item.getAttribute("title") || "").toLowerCase();
          const match = modAllowed && (enTxt.includes(q) || bnTxt.includes(q) || vKey.includes(q) || titleTxt.includes(q));
          item.style.display = match ? "" : "none";
          if (match) visibleCount++;
        });
        grp.style.display = visibleCount > 0 ? "" : "none";
        if (q && visibleCount > 0) grp.classList.remove("collapsed");
      });
    },

    updateDesktopSidebarActive(view) {
      const aliasMap = {
        pos: "sales",
        cash_book: "cash_ledger",
        banking: "bank_ledger",
        warranty_lookup: "warranty_center",
        damage_writeoff: "damage_register",
        loyalty_credit: "loyalty_center",
        staff: "staff_payroll",
        recurring_transactions: "recurring",
        backup_restore: "backup",
        data_hub: "backup",
        recyclebin: "recycle_bin",
        units: "categories",
        user_manual: "help",
        compliance: "audit"
      };
      const targetView = aliasMap[view] || view || "dashboard";
      const sidebar = document.getElementById("desktopSidebar");
      if (!sidebar) return;

      const isBn = ((window.App?.currentLang || this.currentLang || (typeof getAppLang === "function" ? getAppLang() : "en")) === "bn");
      let activeItem = null;
      sidebar.querySelectorAll(".desktop-nav-item").forEach(item => {
        const itemView = item.getAttribute("data-view");
        if (itemView === targetView) {
          item.classList.add("active");
          activeItem = item;
        } else {
          item.classList.remove("active");
        }
      });

      if (activeItem) {
        const parentGroup = activeItem.closest(".desktop-nav-group");
        if (parentGroup) {
          parentGroup.classList.remove("collapsed");
          const hdrSpan = parentGroup.querySelector(".desktop-nav-group-header span[data-en]");
          const catEl = document.getElementById("desktopBreadcrumbCat");
          if (hdrSpan && catEl) {
            const enCat = hdrSpan.getAttribute("data-en") || "";
            const bnCat = hdrSpan.getAttribute("data-bn") || "";
            catEl.setAttribute("data-en", enCat);
            catEl.setAttribute("data-bn", bnCat);
            catEl.textContent = isBn ? bnCat : enCat;
          }
        }
        const lblEl = activeItem.querySelector(".desktop-nav-label");
        const pageEl = document.getElementById("desktopBreadcrumbPage");
        if (lblEl && pageEl) {
          const enPage = lblEl.getAttribute("data-en") || lblEl.textContent;
          const bnPage = lblEl.getAttribute("data-bn") || lblEl.textContent;
          pageEl.setAttribute("data-en", enPage);
          pageEl.setAttribute("data-bn", bnPage);
          pageEl.textContent = isBn ? bnPage : enPage;
        }
      }
    },

    toggleDesktopActionDropdown(btnEl, event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      if (!btnEl) return;
      const wrap = btnEl.closest(".desktop-more-dropdown-wrap");
      if (!wrap) return;
      const wasOpen = wrap.classList.contains("open");
      this.closeAllDesktopDropdowns();
      if (!wasOpen) {
        wrap.classList.add("open");
        const menu = wrap.querySelector(".desktop-more-dropdown-menu") || wrap._portaledMenu;
        if (menu) {
          menu._originalParent = wrap;
          wrap._portaledMenu = menu;
          document.body.appendChild(menu);
          menu.classList.add("portal-open");

          const vw = window.innerWidth || document.documentElement.clientWidth || 360;
          const vh = window.innerHeight || document.documentElement.clientHeight || 640;
          const btnRect = btnEl.getBoundingClientRect();
          const menuRect = menu.getBoundingClientRect();
          const mWidth = Math.max(menuRect.width || 225, 225);
          const mHeight = Math.min(menuRect.height || 260, vh - 96);

          // Smart horizontal clamping so menu never overflows left or right edge
          let targetLeft;
          if (btnRect.left < vw * 0.45) {
            targetLeft = btnRect.left;
          } else {
            targetLeft = btnRect.right - mWidth;
          }
          targetLeft = Math.max(12, Math.min(targetLeft, vw - mWidth - 12));

          // Smart vertical clamping so menu stays above bottom nav / viewport edge
          let targetTop = btnRect.bottom + 6;
          const bottomReserved = vw < 768 ? 72 : 16;
          if (targetTop + mHeight > vh - bottomReserved && btnRect.top - mHeight - 6 > 12) {
            targetTop = btnRect.top - mHeight - 6;
          } else {
            targetTop = Math.max(12, Math.min(targetTop, vh - mHeight - bottomReserved));
          }

          menu.style.left = Math.round(targetLeft) + "px";
          menu.style.top = Math.round(targetTop) + "px";
          menu.style.right = "auto";
        }
      }
    },

    closeAllDesktopDropdowns() {
      document.querySelectorAll("body > .desktop-more-dropdown-menu.portal-open").forEach(menu => {
        menu.classList.remove("portal-open");
        if (menu._originalParent && document.body.contains(menu._originalParent)) {
          menu._originalParent.appendChild(menu);
        } else {
          menu.remove();
        }
      });
      document.querySelectorAll(".desktop-more-dropdown-wrap.open").forEach(el => {
        el.classList.remove("open");
      });
    },

    enhanceDesktopViewUI(container) {
      if (!container) return;
      // Only auto-group .card-header buttons on Desktop (>=1024px) so mobile 2-column button grids stay intact
      if ((window.innerWidth || document.documentElement.clientWidth || 1024) < 1024) return;
      const isBn = ((window.App?.currentLang || this.currentLang || (typeof getAppLang === "function" ? getAppLang() : "en")) === "bn");
      const headers = container.querySelectorAll(".card-header");
      headers.forEach(hdr => {
        if (hdr.getAttribute("data-desktop-enhanced") === "1") return;
        if (hdr.querySelector(".desktop-more-dropdown-wrap")) {
          hdr.setAttribute("data-desktop-enhanced", "1");
          return;
        }
        // Locate action button group inside .card-header
        let btnGroup = hdr.querySelector(".action-btn-grid");
        if (!btnGroup) {
          const childDivs = Array.from(hdr.children).filter(el => el.tagName === "DIV");
          if (childDivs.length > 0) {
            const candidate = childDivs[childDivs.length - 1];
            if (candidate.querySelectorAll("button, .btn").length >= 3) {
              btnGroup = candidate;
            }
          }
        }
        if (!btnGroup) return;

        const directBtns = Array.from(btnGroup.children).filter(el =>
          (el.tagName === "BUTTON" || el.classList.contains("btn")) &&
          el.style.display !== "none"
        );
        if (directBtns.length < 3) return;

        hdr.setAttribute("data-desktop-enhanced", "1");

        // Keep up to 2 primary/main buttons visible inline, move remaining buttons into "More Options ▾" dropdown
        const primaryBtns = directBtns.filter(b => b.classList.contains("btn-primary") || b.classList.contains("btn-success"));
        const keepInline = new Set();
        if (primaryBtns.length > 0) {
          primaryBtns.slice(0, 2).forEach(b => keepInline.add(b));
          if (keepInline.size === 1) {
            const firstOther = directBtns.find(b => !keepInline.has(b));
            if (firstOther) keepInline.add(firstOther);
          }
        } else {
          directBtns.slice(0, 2).forEach(b => keepInline.add(b));
        }

        const overflowBtns = directBtns.filter(b => !keepInline.has(b));
        if (overflowBtns.length < 2) return;

        const dropdownWrap = document.createElement("div");
        dropdownWrap.className = "desktop-more-dropdown-wrap";

        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "desktop-more-dropdown-btn";
        toggleBtn.setAttribute("onclick", "App.toggleDesktopActionDropdown(this, event)");
        toggleBtn.innerHTML = `<span>⚙️</span><span>${isBn ? "আরও অপশন" : "More Options"}</span><span style="font-size:10px; opacity:0.8;">▾</span>`;

        const menuDiv = document.createElement("div");
        menuDiv.className = "desktop-more-dropdown-menu";
        menuDiv.addEventListener("click", () => {
          setTimeout(() => this.closeAllDesktopDropdowns(), 60);
        });

        overflowBtns.forEach(btn => {
          menuDiv.appendChild(btn);
        });

        dropdownWrap.appendChild(toggleBtn);
        dropdownWrap.appendChild(menuDiv);
        btnGroup.appendChild(dropdownWrap);
      });
    },

    resetInactivityTimer() {
      if (this._inactivityTimeout) clearTimeout(this._inactivityTimeout);
      const autoLockMins = (this.settings && this.settings.autoLockMinutes !== undefined) ? this.settings.autoLockMinutes : 5;
      if (autoLockMins > 0) {
        this._inactivityTimeout = setTimeout(() => {
          if (this.currentUser || (typeof isPinActive === "function" && isPinActive())) {
            const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
            (this.showToast || window.showToast || showToast)(
              isBn ? "⏱️ অলসতার (Inactivity) কারণে অ্যাপ স্বয়ংক্রিয়ভাবে লক করা হয়েছে" : "⏱️ App automatically locked due to inactivity",
              "warning",
              4500
            );
            this.lockAppNow();
          }
        }, autoLockMins * 60 * 1000);
      }
    },

    focusPinInput(e) {
      return;
    },

    toggleTheme() {
      const current = document.documentElement.getAttribute("data-theme") || this.theme || "light";
      const newTheme = current === "dark" ? "light" : "dark";
      this.setTheme(newTheme);
    },

    setTheme(thm) {
      this.theme = thm === "dark" ? "dark" : "light";
      const isDark = this.theme === "dark";
      document.documentElement.setAttribute("data-theme", this.theme);
      try { localStorage.setItem("smp_theme", this.theme); } catch (e) {}
      const lightBtn = document.getElementById("themeModeBtn_light");
      const darkBtn = document.getElementById("themeModeBtn_dark");
      if (lightBtn) lightBtn.classList.toggle("active", !isDark);
      if (darkBtn) darkBtn.classList.toggle("active", isDark);
      const themeToggleBtn = document.getElementById("themeToggleBtn");
      if (themeToggleBtn) {
        themeToggleBtn.setAttribute("aria-pressed", isDark ? "true" : "false");
        themeToggleBtn.setAttribute("title", isDark ? "Switch to Light Mode" : "Switch to Dark Mode");
      }
      const themeIcon = document.getElementById("themeIcon");
      if (themeIcon) {
        themeIcon.innerHTML = isDark
          ? '<circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>'
          : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
      }
      if (typeof this.syncAccentBrandElements === "function") {
        this.syncAccentBrandElements();
      }
      if (typeof this.syncNativeSystemBars === "function") {
        this.syncNativeSystemBars(this.theme);
      }
    },

    getAccentThemeCatalog() {
      return [
        { id: "blue", nameEn: "Ocean Blue", nameBn: "ওশান ব্লু", descEn: "Classic SaaS", descBn: "ক্লাসিক প্রিমিয়াম", primary: "#2563eb", dark: "#1d4ed8", light: "#3b82f6" },
        { id: "emerald", nameEn: "Emerald Finance", nameBn: "এমেরাল্ড গ্রিন", descEn: "Business & POS", descBn: "বিজনেস ও ক্যাশ", primary: "#059669", dark: "#047857", light: "#10b981" },
        { id: "indigo", nameEn: "Indigo Modern", nameBn: "ইন্ডিগো মডার্ন", descEn: "Executive look", descBn: "আধুনিক কর্পোরেট", primary: "#4f46e5", dark: "#4338ca", light: "#6366f1" },
        { id: "teal", nameEn: "Teal Slate", nameBn: "টিল স্লেট", descEn: "Calm & crisp", descBn: "চোখের আরাম", primary: "#0d9488", dark: "#0f766e", light: "#14b8a6" },
        { id: "amber", nameEn: "Amber Gold", nameBn: "অ্যাম্বার গোল্ড", descEn: "Warm retail", descBn: "উষ্ণ রিটেল লুক", primary: "#d97706", dark: "#b45309", light: "#f59e0b" },
        { id: "rose", nameEn: "Rose Crimson", nameBn: "রোজ ক্রিমসন", descEn: "Bold storefront", descBn: "আকর্ষণীয় স্টাইল", primary: "#e11d48", dark: "#be123c", light: "#f43f5e" }
      ];
    },

    getEffectiveAccentTheme(override = null) {
      const cat = this.getAccentThemeCatalog();
      const validIds = new Set(cat.map(t => t.id));
      let ignoreLive = false;
      let explicitId = null;
      if (override && typeof override === "object") {
        ignoreLive = Boolean(override._ignoreLive);
        explicitId = override.accentTheme || null;
      } else if (typeof override === "string") {
        explicitId = override;
      }
      const lsAccent = (() => {
        try { return localStorage.getItem("smp_accent_theme"); } catch (e) { return null; }
      })();
      const candidate = explicitId || (!ignoreLive ? this._liveAccentTheme : null) || this.settings?.accentTheme || lsAccent || "blue";
      return validIds.has(candidate) ? candidate : "blue";
    },

    syncAccentBrandElements(themeId) {
      const resolved = this.getEffectiveAccentTheme(themeId);
      const entry = this.getAccentThemeCatalog().find(t => t.id === resolved) || this.getAccentThemeCatalog()[0];
      if (!entry) return;
      const s1 = document.getElementById("smpLogoStop1");
      const s2 = document.getElementById("smpLogoStop2");
      const s3 = document.getElementById("smpLogoStop3");
      if (s1) s1.setAttribute("stop-color", entry.dark);
      if (s2) s2.setAttribute("stop-color", entry.primary);
      if (s3) s3.setAttribute("stop-color", entry.light);
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute("content", this.theme === "dark" ? "#0b1120" : entry.primary);
      }
    },

    applyAccentTheme(themeId, options = {}) {
      const resolved = this.getEffectiveAccentTheme(
        options.persistLocal !== false
          ? { accentTheme: themeId, _ignoreLive: true }
          : themeId
      );
      document.documentElement.setAttribute("data-accent", resolved);
      this._liveAccentTheme = resolved;
      this.syncAccentBrandElements(resolved);
      if (options.persistLocal !== false) {
        try {
          localStorage.setItem("smp_accent_theme", resolved);
        } catch (e) {}
      }
      return resolved;
    },

    previewAccentTheme(themeId) {
      const resolved = this.applyAccentTheme(themeId, { persistLocal: false });
      const savedAccent = this.getEffectiveAccentTheme({ _ignoreLive: true });
      const savedFonts = this.getEffectiveFontPrefs({ _ignoreLive: true });
      const liveFonts = this.getEffectiveFontPrefs();
      this._hasUnsavedFontPreview = (
        resolved !== savedAccent ||
        liveFonts.englishFont !== savedFonts.englishFont ||
        liveFonts.bengaliFont !== savedFonts.bengaliFont ||
        Math.abs(liveFonts.fontScale - savedFonts.fontScale) > 0.005
      );
      const inp = document.getElementById("settingAccentTheme");
      if (inp) inp.value = resolved;
      document.querySelectorAll('#accentThemeCardGrid .smp-theme-card').forEach(btn => {
        const active = btn.getAttribute('data-accent-id') === resolved;
        btn.classList.toggle('active', active);
        const sw = btn.querySelector('.smp-theme-swatch');
        if (sw) sw.textContent = active ? '✓' : '';
      });
      this.updateFontPreviewUI(liveFonts);
    },

    /* ==========================================================================
       FIRST-TIME INSTALLATION SETUP WIZARD ENGINE (FIRST-INSTALL ONLY, SKIPPABLE)
       ========================================================================== */
    getSetupBusinessPresets() {
      return [
        {
          id: "grocery",
          icon: "cart",
          nameBn: "মুদি ও সুপারশপ",
          nameEn: "Grocery & Super Shop",
          descBn: "চাল-ডাল, তেল, পানীয়, স্ন্যাকস ও নিত্যপণ্য",
          descEn: "Staples, beverages, snacks & household items",
          categories: [
            { id: "CAT-GR1", name: "Groceries & Staples (চাল, ডাল ও খাদ্যশস্য)", type: "product" },
            { id: "CAT-GR2", name: "Cooking Oil & Spices (ভোজ্যতেল ও মসলা)", type: "product" },
            { id: "CAT-GR3", name: "Beverages & Cold Drinks (পানীয় ও সফট ড্রিংকস)", type: "product" },
            { id: "CAT-GR4", name: "Snacks, Biscuits & Bakery (বিস্কুট, স্ন্যাকস ও বেকারি)", type: "product" },
            { id: "CAT-GR5", name: "Dairy, Butter & Eggs (দুগ্ধজাত পণ্য ও ডিম)", type: "product" },
            { id: "CAT-GR6", name: "Personal Care & Toiletries (ব্যক্তিগত যত্ন ও প্রসাধন)", type: "product" },
            { id: "CAT-GR7", name: "Household & Cleaning (গৃহস্থালি ও পরিষ্কারক)", type: "product" },
            { id: "CAT-GR8", name: "Baby Care & Others (শিশুখাদ্য ও অন্যান্য)", type: "product" }
          ],
          units: [
            { id: "UNIT-1", name: "Pcs / Piece (পিস)" },
            { id: "UNIT-2", name: "Kg / Kilogram (কেজি)" },
            { id: "UNIT-3", name: "Gram / g (গ্রাম)" },
            { id: "UNIT-4", name: "Ltr / Liter (লিটার)" },
            { id: "UNIT-5", name: "ml / Milliliter (মিলি)" },
            { id: "UNIT-11", name: "Packet / Pkt (প্যাকেট)" },
            { id: "UNIT-13", name: "Dozen / Dz (ডজন)" }
          ]
        },
        {
          id: "electronics",
          icon: "smartphone",
          nameBn: "মোবাইল ও ইলেকট্রনিক্স",
          nameEn: "Mobile & Electronics",
          descBn: "ফোন, চার্জার, অডিও, গ্যাজেট ও পার্টস",
          descEn: "Phones, chargers, audio, gadgets & spares",
          categories: [
            { id: "CAT-EL1", name: "Smartphones & Feature Phones (স্মার্টফোন ও ফিচার ফোন)", type: "product" },
            { id: "CAT-EL2", name: "Chargers, Cables & Adapters (চার্জার, ক্যাবল ও অ্যাডাপ্টার)", type: "product" },
            { id: "CAT-EL3", name: "Headphones, Speakers & Audio (হেডফোন, স্পিকার ও অডিও)", type: "product" },
            { id: "CAT-EL4", name: "Power Banks & Batteries (পাওয়ার ব্যাংক ও ব্যাটারি)", type: "product" },
            { id: "CAT-EL5", name: "Covers, Glass & Accessories (কভার, গ্লাস ও অ্যাক্সেসরিজ)", type: "product" },
            { id: "CAT-EL6", name: "Computer & Peripherals (কম্পিউটার ও পেরিফেরাল)", type: "product" },
            { id: "CAT-EL7", name: "Spare Parts & Servicing (স্পেয়ার পার্টস ও সার্ভিসিং)", type: "product" }
          ],
          units: [
            { id: "UNIT-1", name: "Pcs / Piece (পিস)" },
            { id: "UNIT-14", name: "Set (সেট)" },
            { id: "UNIT-10", name: "Box (বক্স)" },
            { id: "UNIT-EL4", name: "Pair (জোড়া)" }
          ]
        },
        {
          id: "pharmacy",
          icon: "heartPulse",
          nameBn: "ফার্মেসি ও হেলথকেয়ার",
          nameEn: "Pharmacy & Healthcare",
          descBn: "ট্যাবলেট, সিরাপ, সার্জিক্যাল ও মেডিকেল",
          descEn: "Tablets, syrups, surgical & medical supplies",
          categories: [
            { id: "CAT-PH1", name: "Tablets (ট্যাবলেট)", type: "product" },
            { id: "CAT-PH2", name: "Capsules (ক্যাপসুল)", type: "product" },
            { id: "CAT-PH3", name: "Syrups & Suspensions (সিরাপ ও সাসপেনশন)", type: "product" },
            { id: "CAT-PH4", name: "Injections & Saline (ইনজেকশন ও স্যালাইন)", type: "product" },
            { id: "CAT-PH5", name: "Creams, Ointments & Drops (ক্রিম, অয়েন্টমেন্ট ও ড্রপস)", type: "product" },
            { id: "CAT-PH6", name: "Surgical & Medical Devices (সার্জিক্যাল ও মেডিকেল ডিভাইস)", type: "product" },
            { id: "CAT-PH7", name: "Baby Care & Supplements (বেবি কেয়ার ও সাপ্লিমেন্ট)", type: "product" }
          ],
          units: [
            { id: "UNIT-PH1", name: "Strip (পাতা/স্ট্রিপ)" },
            { id: "UNIT-1", name: "Pcs / Piece (পিস)" },
            { id: "UNIT-10", name: "Box (বক্স)" },
            { id: "UNIT-PH4", name: "Bottle (বোতল)" },
            { id: "UNIT-PH5", name: "Tube (টিউব)" },
            { id: "UNIT-11", name: "Packet / Pkt (প্যাকেট)" }
          ]
        },
        {
          id: "fashion",
          icon: "tag",
          nameBn: "গার্মেন্টস ও ফ্যাশন",
          nameEn: "Garments & Fashion",
          descBn: "শার্ট, প্যান্ট, পাঞ্জাবি, শাড়ি ও ফ্যাশন",
          descEn: "Apparel, footwear, bags & accessories",
          categories: [
            { id: "CAT-FA1", name: "Shirts & T-Shirts (শার্ট ও টি-শার্ট)", type: "product" },
            { id: "CAT-FA2", name: "Pants, Jeans & Trousers (প্যান্ট ও জিন্স)", type: "product" },
            { id: "CAT-FA3", name: "Panjabi & Traditional Wear (পাঞ্জাবি ও ফতুয়া)", type: "product" },
            { id: "CAT-FA4", name: "Saree, Three-Piece & Ladies (শাড়ি ও থ্রি-পিস)", type: "product" },
            { id: "CAT-FA5", name: "Kids Wear (কিডস ওয়্যার)", type: "product" },
            { id: "CAT-FA6", name: "Shoes & Footwear (জুতা ও স্যান্ডেল)", type: "product" },
            { id: "CAT-FA7", name: "Bags, Belts & Accessories (ব্যাগ, বেল্ট ও অ্যাক্সেসরিজ)", type: "product" }
          ],
          units: [
            { id: "UNIT-1", name: "Pcs / Piece (পিস)" },
            { id: "UNIT-14", name: "Set (সেট)" },
            { id: "UNIT-FA3", name: "Pair (জোড়া)" },
            { id: "UNIT-13", name: "Dozen / Dz (ডজন)" },
            { id: "UNIT-FA5", name: "Yard / Goj (গজ)" }
          ]
        },
        {
          id: "hardware",
          icon: "wrench",
          nameBn: "হার্ডওয়্যার ও ইলেকট্রিক",
          nameEn: "Hardware & Electric",
          descBn: "ক্যাবল, পাইপ, রঙ, টুলস ও স্যানিটারি",
          descEn: "Cables, plumbing, paints, tools & fittings",
          categories: [
            { id: "CAT-HW1", name: "Cables, Wires & Switches (ক্যাবল, ওয়্যার ও সুইচ)", type: "product" },
            { id: "CAT-HW2", name: "Lights, Fans & Electrical (লাইট, ফ্যান ও ইলেকট্রিক্যাল)", type: "product" },
            { id: "CAT-HW3", name: "Pipes, Plumbing & Sanitary (পাইপ, প্লাম্বিং ও স্যানিটারি)", type: "product" },
            { id: "CAT-HW4", name: "Paints, Polish & Brushes (রঙ, বার্নিশ ও ব্রাশ)", type: "product" },
            { id: "CAT-HW5", name: "Nuts, Bolts, Locks & Fittings (নাট-বোল্ট, তালা ও ফিটিংস)", type: "product" },
            { id: "CAT-HW6", name: "Hand & Power Tools (হ্যান্ড ও পাওয়ার টুলস)", type: "product" },
            { id: "CAT-HW7", name: "Construction & Cement (কনস্ট্রাকশন ও সিমেন্ট)", type: "product" }
          ],
          units: [
            { id: "UNIT-1", name: "Pcs / Piece (পিস)" },
            { id: "UNIT-8", name: "Feet / ft (ফুট)" },
            { id: "UNIT-6", name: "Meter / m (মিটার)" },
            { id: "UNIT-HW4", name: "Coil (কয়েল)" },
            { id: "UNIT-2", name: "Kg / Kilogram (কেজি)" },
            { id: "UNIT-10", name: "Box (বক্স)" },
            { id: "UNIT-4", name: "Ltr / Liter (লিটার)" }
          ]
        },
        {
          id: "cosmetics",
          icon: "gift",
          nameBn: "কসমেটিকস ও গিফট শপ",
          nameEn: "Cosmetics & Gift Shop",
          descBn: "স্কিনকেয়ার, পারফিউম, জুয়েলারি ও গিফট",
          descEn: "Skincare, perfumes, jewelry & gift items",
          categories: [
            { id: "CAT-CS1", name: "Skincare & Facewash (স্কিনকেয়ার ও ফেসওয়াশ)", type: "product" },
            { id: "CAT-CS2", name: "Makeup & Beauty (মেকআপ ও বিউটি প্রোডাক্ট)", type: "product" },
            { id: "CAT-CS3", name: "Perfumes & Body Sprays (পারফিউম ও বডি স্প্রে)", type: "product" },
            { id: "CAT-CS4", name: "Hair Care & Oils (হেয়ার কেয়ার ও অয়েল)", type: "product" },
            { id: "CAT-CS5", name: "Imitation & Jewelry (ইমিটেশন ও জুয়েলারি)", type: "product" },
            { id: "CAT-CS6", name: "Gift Items & Showpieces (গিফট আইটেম ও শোপিস)", type: "product" },
            { id: "CAT-CS7", name: "Ladies Bags & Purses (লেডিস ব্যাগ ও পার্স)", type: "product" }
          ],
          units: [
            { id: "UNIT-1", name: "Pcs / Piece (পিস)" },
            { id: "UNIT-10", name: "Box (বক্স)" },
            { id: "UNIT-CS3", name: "Bottle (বোতল)" },
            { id: "UNIT-14", name: "Set (সেট)" },
            { id: "UNIT-13", name: "Dozen / Dz (ডজন)" }
          ]
        },
        {
          id: "general",
          icon: "store",
          nameBn: "সাধারণ ব্যবসা (General Store)",
          nameEn: "General Business",
          descBn: "সব ধরনের ব্যবসার জন্য স্ট্যান্ডার্ড ক্যাটাগরি",
          descEn: "Standard all-purpose categories & units",
          categories: null,
          units: null
        }
      ];
    },

    async shouldShowFirstRunSetup(hadSavedSettings = false, rawShopName = "") {
      try {
        if (localStorage.getItem("smp_force_setup") === "true") return true;
        if (localStorage.getItem("smp_setup_completed") === "true") return false;
        if (this.settings && this.settings.setupCompleted === true) {
          localStorage.setItem("smp_setup_completed", "true");
          return false;
        }
        if (window.SelfHostedSync && typeof window.SelfHostedSync.fetchLockScreenDirectory === "function") {
          const remoteUsers = await window.SelfHostedSync.fetchLockScreenDirectory();
          if (Array.isArray(remoteUsers) && remoteUsers.length > 0) {
            localStorage.setItem("smp_setup_completed", "true");
            return false;
          }
        }
        const defaultNames = new Set([
          "",
          "Shop Management Pro",
          "বিসমিল্লাহ জেনারেল ও ডিপার্টমেন্টাল স্টোর",
          "মেসার্স জেনারেল স্টোর",
          "মেসার্স ভাই ভাই জেনারেল স্টোর",
          "My General Store"
        ]);
        if (hadSavedSettings && rawShopName && !defaultNames.has(rawShopName)) {
          this.settings.setupCompleted = true;
          localStorage.setItem("smp_setup_completed", "true");
          try { await dbPut("settings", { id: "app_settings", ...this.settings }); } catch (e) {}
          return false;
        }
        const [products, invoices, sales, purchases, expenses] = await Promise.all([
          dbGetAll("products").catch(() => []),
          dbGetAll("invoices").catch(() => []),
          dbGetAll("sales").catch(() => []),
          dbGetAll("purchases").catch(() => []),
          dbGetAll("expenses").catch(() => [])
        ]);
        const hasExistingData = (
          (products && products.length > 0) ||
          (invoices && invoices.length > 0) ||
          (sales && sales.length > 0) ||
          (purchases && purchases.length > 0) ||
          (expenses && expenses.length > 0)
        );
        if (hasExistingData) {
          this.settings.setupCompleted = true;
          localStorage.setItem("smp_setup_completed", "true");
          try { await dbPut("settings", { id: "app_settings", ...this.settings }); } catch (e) {}
          return false;
        }
        return true;
      } catch (e) {
        return false;
      }
    },

    openFirstRunSetup() {
      const overlay = document.getElementById("firstRunSetupOverlay");
      if (!overlay) return;
      const curLang = this.currentLang || localStorage.getItem("smp_lang") || "en";
      if (!localStorage.getItem("smp_lang") && typeof this.setLanguage === "function") {
        this.setLanguage("en");
      }
      const curTheme = document.documentElement.getAttribute("data-theme") || this.theme || "light";
      const curAccent = typeof this.getEffectiveAccentTheme === "function"
        ? this.getEffectiveAccentTheme()
        : (localStorage.getItem("smp_accent_theme") || "teal");
      const setup2FASecret = typeof this.generate2FASecret === "function"
        ? this.generate2FASecret()
        : "";

      this._setupDraft = {
        step: 1,
        onboardingMode: "new",
        connectUrl: window.SelfHostedSync?.getServerUrl?.() || "",
        connectBusy: false,
        connectError: "",
        connectNotice: "",
        lang: this.currentLang || curLang || "en",
        theme: curTheme,
        accentTheme: curAccent,
        shopName: "",
        shopPhone: "",
        shopAddress: "",
        currency: this.settings?.currency || "৳",
        shopLogo: this.settings?.shopLogo || "",
        businessType: "grocery",
        businessMode: this.getRecommendedBusinessMode("grocery"),
        businessModeManuallyChosen: false,
        ownerName: "Admin",
        username: "admin",
        authMode: "password",
        pinLength: 4,
        securityType: "password",
        pin: "",
        confirmPin: "",
        password: "admin",
        confirmPassword: "admin",
        showPin: true,
        twoFactorEnabled: false,
        twoFactorSecret: setup2FASecret,
        twoFactorOtp: "",
        twoFactorVerified: false,
        twoFactorError: "",
        errorMsg: "",
        saving: false
      };

      overlay.style.display = "flex";
      document.body.style.overflow = "hidden";
      this.renderFirstRunSetup();
    },

    setSetupOnboardingMode(mode) {
      if (!this._setupDraft) return;
      const target = mode === "connect" ? "connect" : "new";
      this._setupDraft.onboardingMode = target;
      this._setupDraft.errorMsg = "";
      this._setupDraft.connectError = "";
      if (target === "connect" && !this._setupDraft.connectUrl && window.SelfHostedSync?.getServerUrl) {
        this._setupDraft.connectUrl = window.SelfHostedSync.getServerUrl() || "";
      }
      this.renderFirstRunSetup();
      if (target === "connect") {
        setTimeout(() => {
          document.getElementById("setupConnectServerUrl")?.focus();
        }, 60);
      }
    },

    async connectExistingServerFromOnboarding(overrideUrl = null) {
      if (!this._setupDraft || this._setupDraft.connectBusy) return;
      const d = this._setupDraft;
      const isBn = d.lang === "bn";
      const inputEl = document.getElementById("setupConnectServerUrl");
      const rawUrl = String(overrideUrl !== null ? overrideUrl : (inputEl ? inputEl.value : d.connectUrl) || "").trim();
      d.connectUrl = rawUrl;
      d.connectError = "";
      d.connectNotice = "";

      if (!rawUrl) {
        d.connectError = isBn
          ? "সার্ভারের ঠিকানা দিন অথবা QR কোড স্ক্যান করুন (যেমন: http://192.168.1.50:3000)।"
          : "Enter a server URL or scan a QR code (e.g. http://192.168.1.50:3000).";
        this.renderFirstRunSetup();
        return;
      }

      if (!window.SelfHostedSync) {
        d.connectError = isBn ? "সার্ভার সিঙ্ক ক্লায়েন্ট প্রস্তুত নয়।" : "Server sync client unavailable.";
        this.renderFirstRunSetup();
        return;
      }

      d.connectBusy = true;
      this.renderFirstRunSetup();

      try {
        const check = await window.SelfHostedSync.testServerConnection(rawUrl);
        if (!check || !check.ok) {
          d.connectBusy = false;
          d.connectError = (isBn ? "সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে: " : "Could not connect to server: ") + (check?.error || (isBn ? "ঠিকানা যাচাই করুন" : "Verify address"));
          this.renderFirstRunSetup();
          return;
        }

        const saved = window.SelfHostedSync.setServerUrl(rawUrl);
        if (!saved || !saved.ok) {
          d.connectBusy = false;
          d.connectError = saved?.error || (isBn ? "অবৈধ সার্ভার URL।" : "Invalid server URL.");
          this.renderFirstRunSetup();
          return;
        }
        d.connectUrl = saved.normalized;

        if (check.initialized) {
          await window.SelfHostedSync.fetchLockScreenDirectory();

          this.settings = Object.assign(this.settings || {}, {
            setupCompleted: true,
            setupCompletedAt: new Date().toISOString()
          });

          window.SelfHostedSync._suppressSync = true;
          try {
            await dbPut("settings", { id: "app_settings", ...this.settings });
          } finally {
            window.SelfHostedSync._suppressSync = false;
          }

          try {
            localStorage.setItem("smp_setup_completed", "true");
            localStorage.removeItem("smp_force_setup");
            localStorage.setItem("smp_app_is_locked", "true");
          } catch (e) {}

          d.connectBusy = false;
          this.closeFirstRunSetup();
          if (typeof this.lockAppNow === "function") {
            await this.lockAppNow();
          }
          (this.showToast || window.showToast || showToast)(
            isBn
              ? "সার্ভার সংযুক্ত হয়েছে। এখন আপনার ইউজার বেছে নিয়ে লগইন করুন ✅"
              : "Server connected. Select your user account and log in ✅",
            "success",
            4500
          );
          return;
        }

        // Server reachable, but has no store yet -> guide user to create the first owner account
        d.connectBusy = false;
        d.onboardingMode = "new";
        d.step = 1;
        d.connectNotice = isBn
          ? `সার্ভার (${saved.normalized}) সংযুক্ত হয়েছে, তবে এতে এখনও কোনো দোকান তৈরি নেই। নিচের ফর্মে মালিকের অ্যাকাউন্ট তৈরি করে সেটআপ সম্পন্ন করুন।`
          : `Connected to server (${saved.normalized}), which has no store initialized yet. Create the owner account below to initialize it.`;
        this.renderFirstRunSetup();
      } catch (err) {
        d.connectBusy = false;
        d.connectError = (isBn ? "সংযোগ ত্রুটি: " : "Connection error: ") + (err && err.message ? err.message : String(err));
        this.renderFirstRunSetup();
      }
    },

    closeFirstRunSetup() {
      const overlay = document.getElementById("firstRunSetupOverlay");
      if (overlay) {
        overlay.style.display = "none";
        overlay.innerHTML = "";
      }
      document.body.style.overflow = "";
    },

    setSetupStep(targetStep) {
      if (!this._setupDraft) return;
      const d = this._setupDraft;
      const isBn = d.lang === "bn";
      const next = Math.max(1, Math.min(4, Number(targetStep) || 1));
      d.errorMsg = "";

      // Step 1: Owner Admin & Security credential validation
      if (d.step === 1 && next > 1) {
        const isPasswordMode = d.authMode === "password" || d.securityType === "password";
        if (isPasswordMode) {
          const pass = String(d.password || "").trim();
          const confirm = String(d.confirmPassword || "").trim();
          if (pass.length < 4) {
            d.errorMsg = isBn
              ? "মালিকের অ্যাকাউন্টের পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।"
              : "Owner account password must be at least 4 characters long.";
            this.renderFirstRunSetup();
            const inp = document.getElementById("setupPasswordInput");
            if (inp) inp.focus();
            return;
          }
          if (pass !== confirm) {
            d.errorMsg = isBn
              ? "দুটি পাসওয়ার্ড মেলেনি। অনুগ্রহ করে নিশ্চিতকরণ পাসওয়ার্ড যাচাই করুন।"
              : "Password and Confirm Password do not match.";
            this.renderFirstRunSetup();
            const inp = document.getElementById("setupConfirmPasswordInput");
            if (inp) inp.focus();
            return;
          }
        } else {
          const expectedLen = d.pinLength === 6 ? 6 : 4;
          const pin = String(d.pin || "").trim();
          const confirm = String(d.confirmPin || "").trim();
          if (!/^\d+$/.test(pin) || pin.length !== expectedLen) {
            d.errorMsg = isBn
              ? `মালিকের অ্যাকাউন্টের জন্য ঠিক ${expectedLen} ডিজিটের সংখ্যা দিয়ে PIN দিন।`
              : `Please enter an exact ${expectedLen}-digit numeric PIN for the owner account.`;
            this.renderFirstRunSetup();
            const inp = document.getElementById("setupPinInput");
            if (inp) inp.focus();
            return;
          }
          if (pin !== confirm) {
            d.errorMsg = isBn
              ? "দুটি PIN মেলেনি। অনুগ্রহ করে নিশ্চিতকরণ PIN যাচাই করুন।"
              : "PIN and Confirm PIN do not match.";
            this.renderFirstRunSetup();
            const inp = document.getElementById("setupConfirmPinInput");
            if (inp) inp.focus();
            return;
          }
        }
      }

      d.step = next;
      this.renderFirstRunSetup();
      const body = document.querySelector("#firstRunSetupOverlay .setup-body");
      if (body) body.scrollTop = 0;
    },

    setSetupLanguage(lang) {
      const target = lang === "bn" ? "bn" : "en";
      if (this._setupDraft) this._setupDraft.lang = target;
      if (typeof this.setLanguage === "function") {
        this.setLanguage(target);
      } else {
        this.currentLang = target;
        try { localStorage.setItem("smp_lang", target); } catch (e) {}
      }
      this.renderFirstRunSetup();
    },

    setSetupTheme(mode) {
      const target = mode === "dark" ? "dark" : "light";
      if (this._setupDraft) this._setupDraft.theme = target;
      if (typeof this.setTheme === "function") {
        this.setTheme(target);
      }
      this.renderFirstRunSetup();
    },

    setSetupAccent(accentId) {
      if (this._setupDraft) this._setupDraft.accentTheme = accentId;
      if (typeof this.applyAccentTheme === "function") {
        this.applyAccentTheme(accentId, { persistLocal: true });
      }
      this.renderFirstRunSetup();
    },

    updateSetupField(field, value, syncPreview = false) {
      if (!this._setupDraft) return;
      this._setupDraft[field] = value;
      if (this._setupDraft.errorMsg) {
        this._setupDraft.errorMsg = "";
        const errEl = document.getElementById("setupStepErrorBox");
        if (errEl) errEl.style.display = "none";
      }
      if (syncPreview) {
        const isBn = this._setupDraft.lang === "bn";
        const previewName = String(this._setupDraft.shopName || "").trim() || (isBn ? "আপনার দোকানের নাম" : "Your Store Name");
        const previewAddr = String(this._setupDraft.shopAddress || "").trim() || (isBn ? "দোকানের ঠিকানা এখানে দেখাবে" : "Store address appears here");
        const previewPhone = String(this._setupDraft.shopPhone || "").trim() || (isBn ? "০১৭XX-XXXXXX" : "+880 17XX-XXXXXX");
        const previewCurr = String(this._setupDraft.currency || "৳").trim() || "৳";
        const elName = document.getElementById("setupPreviewShopName");
        const elInvName = document.getElementById("setupPreviewInvShopName");
        const elAddr = document.getElementById("setupPreviewShopAddr");
        const elPhone = document.getElementById("setupPreviewShopPhone");
        const elAmt = document.getElementById("setupPreviewInvAmt");
        const elMonogram = document.getElementById("setupPreviewLogoMonogram");
        const elRailStore = document.getElementById("setupRailSnapStore");
        if (elName) elName.textContent = previewName;
        if (elInvName) elInvName.textContent = previewName;
        if (elAddr) elAddr.textContent = previewAddr;
        if (elPhone) elPhone.textContent = previewPhone;
        if (elAmt) elAmt.textContent = previewCurr + " 1,250.00";
        if (elRailStore) {
          const rawShop = String(this._setupDraft.shopName || "").trim();
          elRailStore.textContent = (rawShop || (isBn ? "নির্ধারিত হয়নি" : "Not set yet")) + " (" + previewCurr + ")";
        }
        if (elMonogram && !this._setupDraft.shopLogo) {
          elMonogram.textContent = previewName.slice(0, 2).toUpperCase();
        }
      }
    },

    setSetupCurrency(sym) {
      if (!this._setupDraft) return;
      this._setupDraft.currency = sym || "৳";
      this.renderFirstRunSetup();
    },

    handleSetupLogoUpload(input) {
      if (!this._setupDraft || !input || !input.files || !input.files[0]) return;
      const file = input.files[0];
      const isBn = this._setupDraft.lang === "bn";
      if (!file.type || !file.type.startsWith("image/")) {
        showToast(isBn ? "দয়া করে সঠিক ছবি (PNG/JPG/WebP) নির্বাচন করুন" : "Please choose a valid image file (PNG/JPG/WebP).", "warning");
        input.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          try {
            const maxDim = 256;
            let w = img.width || maxDim;
            let h = img.height || maxDim;
            if (w > maxDim || h > maxDim) {
              const ratio = Math.min(maxDim / w, maxDim / h);
              w = Math.max(1, Math.round(w * ratio));
              h = Math.max(1, Math.round(h * ratio));
            }
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, w, h);
            this._setupDraft.shopLogo = canvas.toDataURL("image/png", 0.9);
          } catch (e) {
            this._setupDraft.shopLogo = ev.target.result;
          }
          this.renderFirstRunSetup();
        };
        img.onerror = () => {
          showToast(isBn ? "লোগো লোড করা যায়নি।" : "Could not load image.", "danger");
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
      input.value = "";
    },

    clearSetupLogo() {
      if (!this._setupDraft) return;
      this._setupDraft.shopLogo = "";
      this.renderFirstRunSetup();
    },

    setSetupBusinessType(typeId) {
      if (!this._setupDraft) return;
      this._setupDraft.businessType = typeId || "grocery";
      if (!this._setupDraft.businessModeManuallyChosen) {
        this._setupDraft.businessMode = this.getRecommendedBusinessMode(this._setupDraft.businessType);
      }
      this.renderFirstRunSetup();
    },

    setSetupBusinessMode(modeId) {
      if (!this._setupDraft) return;
      const modes = this.getBusinessModes();
      const valid = modes.some(m => m.id === modeId);
      this._setupDraft.businessMode = valid ? modeId : "simple";
      this._setupDraft.businessModeManuallyChosen = true;
      this.renderFirstRunSetup();
    },

    setSetupAuthMode(mode) {
      if (!this._setupDraft) return;
      const target = mode === "password" ? "password" : "pin";
      this._setupDraft.authMode = target;
      this._setupDraft.securityType = target === "password"
        ? "password"
        : (this._setupDraft.pinLength === 6 ? "pin6" : "pin4");
      this._setupDraft.errorMsg = "";
      this.renderFirstRunSetup();
    },

    setSetupPinLength(len) {
      if (!this._setupDraft) return;
      const targetLen = Number(len) === 6 ? 6 : 4;
      this._setupDraft.authMode = "pin";
      this._setupDraft.pinLength = targetLen;
      this._setupDraft.securityType = targetLen === 6 ? "pin6" : "pin4";
      this._setupDraft.pin = String(this._setupDraft.pin || "").slice(0, targetLen);
      this._setupDraft.confirmPin = String(this._setupDraft.confirmPin || "").slice(0, targetLen);
      this._setupDraft.errorMsg = "";
      this.renderFirstRunSetup();
    },

    toggleSetupPinVisibility() {
      if (!this._setupDraft) return;
      this._setupDraft.showPin = !this._setupDraft.showPin;
      this.renderFirstRunSetup();
    },

    updateSetup2FAOtp(value) {
      if (!this._setupDraft) return;
      this._setupDraft.twoFactorOtp = String(value || "").replace(/[^0-9]/g, "").slice(0, 6);
      if (this._setupDraft.twoFactorError) {
        this._setupDraft.twoFactorError = "";
        const errEl = document.getElementById("setup2FAErrorBox");
        if (errEl) errEl.style.display = "none";
      }
      if (this._setupDraft.errorMsg) {
        this._setupDraft.errorMsg = "";
        const errEl = document.getElementById("setupStepErrorBox");
        if (errEl) errEl.style.display = "none";
      }
    },

    toggleSetup2FA(enabled) {
      if (!this._setupDraft) return;
      const d = this._setupDraft;
      const next = typeof enabled === "boolean" ? enabled : (d.twoFactorEnabled === false);
      d.twoFactorEnabled = next;
      d.twoFactorError = "";
      d.errorMsg = "";
      if (next) {
        if (!d.twoFactorSecret && typeof this.generate2FASecret === "function") {
          d.twoFactorSecret = this.generate2FASecret();
        }
      } else {
        d.twoFactorOtp = "";
        d.twoFactorVerified = false;
      }
      this.renderFirstRunSetup();
    },

    verifySetup2FA() {
      if (!this._setupDraft) return;
      const d = this._setupDraft;
      if (d.twoFactorEnabled === false) return;
      const isBn = d.lang === "bn";
      const code = String(d.twoFactorOtp || "").replace(/[^0-9]/g, "").trim();
      if (code.length !== 6) {
        d.twoFactorVerified = false;
        d.twoFactorError = isBn
          ? "Authenticator অ্যাপ থেকে প্রাপ্ত ঠিক ৬-ডিজিট কোড দিন।"
          : "Enter the exact 6-digit code from your Authenticator app.";
        this.renderFirstRunSetup();
        return;
      }
      const ok = Boolean(d.twoFactorSecret && typeof this.verifyTOTPCode === "function" && this.verifyTOTPCode(d.twoFactorSecret, code));
      if (!ok) {
        d.twoFactorVerified = false;
        d.twoFactorError = isBn
          ? "কোডটি মেলেনি। ফোনের সময় সঠিক আছে কি না দেখে বর্তমান ৬-ডিজিট কোড দিন।"
          : "Invalid code. Check your device clock and enter the current 6-digit code.";
        this.renderFirstRunSetup();
        return;
      }
      d.twoFactorVerified = true;
      d.twoFactorError = "";
      d.errorMsg = "";
      this.renderFirstRunSetup();
      showToast(
        isBn ? "২-ফ্যাক্টর সিকিউরিটি সফলভাবে যাচাই হয়েছে" : "2-Factor security verified successfully",
        "success"
      );
    },

    triggerSetupRestore() {
      const inp = document.getElementById("setupRestoreFileInput");
      if (inp) {
        inp.value = "";
        inp.click();
      }
    },

    handleSetupRestoreFile(input) {
      if (!input || !input.files || !input.files[0]) return;
      const file = input.files[0];
      if (typeof this.handleBackupFileSelect === "function") {
        this.handleBackupFileSelect(file);
      }
      input.value = "";
    },

    getDefaultCategoriesList() {
      return [
        // 25 Standard International Product Categories
        { id: "CAT-1", name: "Groceries & Staples (চাল, ডাল ও নিত্যপ্রয়োজনীয়)", type: "product" },
        { id: "CAT-2", name: "Beverages & Cold Drinks (পানীয় ও সফট ড্রিংকস)", type: "product" },
        { id: "CAT-3", name: "Bakery, Bread & Confectionery (বেকারি ও কনফেকশনারি)", type: "product" },
        { id: "CAT-4", name: "Snacks, Biscuits & Sweets (স্ন্যাকস, বিস্কুট ও মিষ্টি)", type: "product" },
        { id: "CAT-5", name: "Dairy, Butter & Eggs (দুগ্ধজাত পণ্য ও ডিম)", type: "product" },
        { id: "CAT-6", name: "Fresh Produce - Fruits & Vegetables (ফলমূল ও শাকসবজি)", type: "product" },
        { id: "CAT-7", name: "Fresh Meat, Fish & Seafood (কাঁচা মাংস ও মাছ)", type: "product" },
        { id: "CAT-8", name: "Frozen Foods & Ready Meals (ফ্রোজেন ও রেডি ফুড)", type: "product" },
        { id: "CAT-9", name: "Spices, Sauces & Condiments (মসলা, সস ও আচার)", type: "product" },
        { id: "CAT-10", name: "Personal Care & Toiletries (ব্যক্তিগত যত্ন ও প্রসাধন)", type: "product" },
        { id: "CAT-11", name: "Household Cleaning & Laundry (গৃহস্থালি ও পরিষ্কার-পরিচ্ছন্নতা)", type: "product" },
        { id: "CAT-12", name: "Baby Care & Infant Food (শিশুখাদ্য ও যত্ন)", type: "product" },
        { id: "CAT-13", name: "Health, Wellness & Pharmacy (স্বাস্থ্য ও ওষুধ)", type: "product" },
        { id: "CAT-14", name: "Consumer Electronics & Gadgets (ইলেক্ট্রনিক্স ও গ্যাজেটস)", type: "product" },
        { id: "CAT-15", name: "Electrical Appliances & Fittings (ইলেকট্রিক্যাল ও অ্যাপ্লায়েন্স)", type: "product" },
        { id: "CAT-16", name: "Clothing, Fashion & Apparel (পোশাক ও ফ্যাশন)", type: "product" },
        { id: "CAT-17", name: "Footwear & Leather Goods (জুতা ও চামড়াজাত পণ্য)", type: "product" },
        { id: "CAT-18", name: "Home, Kitchen & Living (গৃহস্থালী ও রান্নাঘরের সামগ্রী)", type: "product" },
        { id: "CAT-19", name: "Hardware, Tools & Building Materials (হার্ডওয়্যার ও টুলস)", type: "product" },
        { id: "CAT-20", name: "Stationery, Office & Books (স্টেশনারি ও বইপত্র)", type: "product" },
        { id: "CAT-21", name: "Toys, Games & Hobbies (খেলনা ও শখ)", type: "product" },
        { id: "CAT-22", name: "Automotive & Accessories (মোটরযান ও এক্সেসরিজ)", type: "product" },
        { id: "CAT-23", name: "Sports, Fitness & Outdoor (খেলাধুলা ও ফিটনেস)", type: "product" },
        { id: "CAT-24", name: "Pet Care & Supplies (পোষা প্রাণীর খাদ্য ও যত্ন)", type: "product" },
        { id: "CAT-25", name: "Services & Repairs (সেবা ও মেরামত)", type: "product" },

        // 14 Standard International Expense Categories
        { id: "CAT-E1", name: "Shop / Office Rent (দোকান / অফিস ভাড়া)", type: "expense" },
        { id: "CAT-E2", name: "Electricity & Utility Bills (বিদ্যুৎ ও ইউটিলিটি বিল)", type: "expense" },
        { id: "CAT-E3", name: "Staff Salaries & Wages (কর্মচারীদের বেতন)", type: "expense" },
        { id: "CAT-E4", name: "Office Refreshments & Food (চা-নাস্তা ও আপ্যায়ন)", type: "expense" },
        { id: "CAT-E5", name: "Transportation & Freight (পরিবহন ও বহন খরচ)", type: "expense" },
        { id: "CAT-E6", name: "Packaging & Materials (প্যাকেজিং খরচ)", type: "expense" },
        { id: "CAT-E7", name: "Repairs & Maintenance (দোকান মেরামত ও রক্ষণাবেক্ষণ)", type: "expense" },
        { id: "CAT-E8", name: "Internet, Phone & Communication (ইন্টারনেট ও ফোন)", type: "expense" },
        { id: "CAT-E9", name: "Taxes, License & Govt Fees (কর ও ট্রেড লাইসেন্স)", type: "expense" },
        { id: "CAT-E10", name: "Generator, Fuel & Energy (জ্বালানি ও জেনারেটর)", type: "expense" },
        { id: "CAT-E11", name: "Marketing, Ads & Promotion (বিজ্ঞাপন ও প্রচার)", type: "expense" },
        { id: "CAT-E12", name: "Insurance & Security (বীমা ও নিরাপত্তা)", type: "expense" },
        { id: "CAT-E13", name: "Bank Charges & Fees (ব্যাংক চার্জ ও প্রসেসিং ফি)", type: "expense" },
        { id: "CAT-E14", name: "Miscellaneous Expenses (অন্যান্য বিবিধ খরচ)", type: "expense" },

        // 7 Standard International Income Categories
        { id: "CAT-I1", name: "Product Sales Revenue (পণ্য বিক্রয় আয়)", type: "income" },
        { id: "CAT-I2", name: "Service & Maintenance Fees (সেবা ও সার্ভিস ফি)", type: "income" },
        { id: "CAT-I3", name: "Shipping & Delivery Fees (ডেলিভারি ফি আয়)", type: "income" },
        { id: "CAT-I4", name: "Scrap & Carton Sales (কার্টন ও স্ক্র্যাপ বিক্রি)", type: "income" },
        { id: "CAT-I5", name: "Supplier Rebate & Commission (সরবরাহকারী কমিশন)", type: "income" },
        { id: "CAT-I6", name: "Capital & Owner Investment (মূলধন / বিনিয়োগ)", type: "income" },
        { id: "CAT-I7", name: "Other Operating Income (অন্যান্য আনুষঙ্গিক আয়)", type: "income" },

        // Standard Delivery Couriers & Shipping Partners
        { id: "CAT-C1", name: "Steadfast Courier", type: "courier", notes: "ডেলিভারি পার্টনার (API সমর্থিত)" },
        { id: "CAT-C2", name: "Pathao Courier", type: "courier", notes: "ডেলিভারি পার্টনার" },
        { id: "CAT-C3", name: "RedX Delivery", type: "courier", notes: "ডেলিভারি পার্টনার" },
        { id: "CAT-C4", name: "Paperfly Courier", type: "courier", notes: "ডেলিভারি পার্টনার" },
        { id: "CAT-C5", name: "Sundarban Courier (সুন্দরবন)", type: "courier", notes: "কুরিয়ার সার্ভিস" },
        { id: "CAT-C6", name: "SA Paribahan (এসএ পরিবহন)", type: "courier", notes: "কুরিয়ার ও পার্সেল" },
        { id: "CAT-C7", name: "Own Delivery Man (দোকানের নিজস্ব ডেলিভারি)", type: "courier", notes: "ইন-হাউজ রাইডার" },

        // Standard Popular Brands & Manufacturers
        { id: "CAT-B1", name: "PRAN (প্রাণ)", type: "brand" },
        { id: "CAT-B2", name: "Square (স্কয়ার)", type: "brand" },
        { id: "CAT-B3", name: "ACI Limited", type: "brand" },
        { id: "CAT-B4", name: "Unilever", type: "brand" },
        { id: "CAT-B5", name: "Walton (ওয়ালটন)", type: "brand" },
        { id: "CAT-B6", name: "RFL Plastics", type: "brand" },
        { id: "CAT-B7", name: "Samsung", type: "brand" },
        { id: "CAT-B8", name: "Nestle", type: "brand" },

        // Standard Customer & Supplier Groups
        { id: "CAT-CT1", name: "Retail Customer (খুচরা ক্রেতা)", type: "customer_tier" },
        { id: "CAT-CT2", name: "Wholesale Buyer (পাইকারি ক্রেতা)", type: "customer_tier" },
        { id: "CAT-CT3", name: "VIP Regular (বিশেষ নিয়মিত ক্রেতা)", type: "customer_tier" },
        { id: "CAT-CT4", name: "Corporate Client (প্রাতিষ্ঠানিক ক্লায়েন্ট)", type: "customer_tier" },
        { id: "CAT-SG1", name: "Manufacturer / Factory (উৎপাদক / কারখানা)", type: "supplier_group" },
        { id: "CAT-SG2", name: "Importer / C&F (আমদানিকারক)", type: "supplier_group" },
        { id: "CAT-SG3", name: "Wholesale Distributor (পাইকারি ডিস্ট্রিবিউটর)", type: "supplier_group" },

        // Standard Fixed Asset Categories
        { id: "CAT-A1", name: "Furniture & Interior (আসবাবপত্র ও ডেকোরেশন)", type: "asset" },
        { id: "CAT-A2", name: "Computer, Printer & POS (কম্পিউটার ও আইটি)", type: "asset" },
        { id: "CAT-A3", name: "Refrigerator, AC & Cooler (ফ্রিজ, এসি ও চিলার)", type: "asset" },
        { id: "CAT-A4", name: "Delivery Van & Vehicle (ডেলিভারি ভ্যান / বাইক)", type: "asset" },
        { id: "CAT-A5", name: "Electric Generator & Solar (জেনারেটর ও পাওয়ার)", type: "asset" },

        // Standard Damage & Return Reasons
        { id: "CAT-DR1", name: "Expired Product (মেয়াদোত্তীর্ণ পণ্য)", type: "damage_reason" },
        { id: "CAT-DR2", name: "Broken / Physical Damage (ভাঙা বা নষ্ট)", type: "damage_reason" },
        { id: "CAT-DR3", name: "Factory Defect (কারখানা জনিত ত্রুটি)", type: "damage_reason" },
        { id: "CAT-DR4", name: "Customer Cancelled Return (পার্সেল ফেরত)", type: "damage_reason" },

        // Standard Staff Leave & HR Types
        { id: "CAT-L1", name: "Paid Leave (সবেতন ছুটি)", type: "leave_type" },
        { id: "CAT-L2", name: "Sick Leave (অসুস্থতাজনিত ছুটি)", type: "leave_type" },
        { id: "CAT-L3", name: "Unpaid Leave (বিনা বেতনে ছুটি)", type: "leave_type" },
        { id: "CAT-L4", name: "Casual / Emergency Leave (নৈমিত্তিক ছুটি)", type: "leave_type" }
      ];
    },

    getDefaultUnitsList() {
      return [
        { id: "UNIT-1", name: "Pcs / Piece (পিস)" },
        { id: "UNIT-2", name: "Kg / Kilogram (কেজি)" },
        { id: "UNIT-3", name: "Gram / g (গ্রাম)" },
        { id: "UNIT-4", name: "Ltr / Liter (লিটার)" },
        { id: "UNIT-5", name: "ml / Milliliter (মিলি)" },
        { id: "UNIT-6", name: "Meter / m (মিটার)" },
        { id: "UNIT-7", name: "cm / Centimeter (সেন্টিমিটার)" },
        { id: "UNIT-8", name: "Feet / ft (ফুট)" },
        { id: "UNIT-9", name: "Sq Ft / Square Feet (বর্গফুট)" },
        { id: "UNIT-10", name: "Box (বক্স)" },
        { id: "UNIT-11", name: "Packet / Pkt (প্যাকেট)" },
        { id: "UNIT-12", name: "Carton / Ctn (কার্টন)" },
        { id: "UNIT-13", name: "Dozen / Dz (ডজন)" },
        { id: "UNIT-14", name: "Set (সেট)" },
        { id: "UNIT-15", name: "Pair (জোড়া)" },
        { id: "UNIT-16", name: "Bottle / Btl (বোতল)" },
        { id: "UNIT-17", name: "Can (ক্যান)" },
        { id: "UNIT-18", name: "Roll (রোল)" },
        { id: "UNIT-19", name: "Bundle / Bndl (বান্ডিল)" },
        { id: "UNIT-20", name: "Bag / Sack (বস্তা / ব্যাগ)" },
        { id: "UNIT-21", name: "Hali / 4 Pcs (হালি)" },
        { id: "UNIT-22", name: "Hour / Hr (ঘণ্টা)" },
        { id: "UNIT-23", name: "Day (দিন)" },
        { id: "UNIT-24", name: "Unit (ইউনিট)" }
      ];
    },

    async seedDefaultCategories(silent = false) {
      const getCatsFn = typeof this.getDefaultCategoriesList === "function"
        ? this.getDefaultCategoriesList.bind(this)
        : (typeof window.App?.getDefaultCategoriesList === "function" ? window.App.getDefaultCategoriesList.bind(window.App) : null);
      const defaults = getCatsFn ? getCatsFn() : [];
      const existing = await dbGetAll("categories").catch(() => []);
      const existingNames = new Set((existing || []).map(c => (c.name || "").toLowerCase().trim()));
      let added = 0;
      for (const cat of defaults) {
        if (!existingNames.has(cat.name.toLowerCase().trim())) {
          await dbPut("categories", cat);
          existingNames.add(cat.name.toLowerCase().trim());
          added++;
        }
      }
      if (!silent && typeof showToast === "function") {
        showToast(added > 0 ? (added + "টি ক্যাটাগরি সফলভাবে যোগ করা হয়েছে") : "সকল ডিফল্ট ক্যাটাগরি ইতিমধ্যে বিদ্যমান আছে।", "success");
      }
      if (this.currentView === "categories" && typeof renderCategories === "function") renderCategories(document.getElementById("viewContainer"));
      if (this.currentView === "products" && typeof renderProducts === "function") renderProducts(document.getElementById("viewContainer"));
      if ((this.currentView === "pos" || this.currentView === "sales") && typeof renderSalesPOS === "function") renderSalesPOS(document.getElementById("viewContainer"));
    },

    async seedDefaultUnits(silent = false) {
      const getUnitsFn = typeof this.getDefaultUnitsList === "function"
        ? this.getDefaultUnitsList.bind(this)
        : (typeof window.App?.getDefaultUnitsList === "function" ? window.App.getDefaultUnitsList.bind(window.App) : null);
      const defaults = getUnitsFn ? getUnitsFn() : [];
      const existing = await dbGetAll("units").catch(() => []);
      const existingNames = new Set((existing || []).map(u => (u.name || "").toLowerCase().trim()));
      let added = 0;
      for (const unit of defaults) {
        if (!existingNames.has(unit.name.toLowerCase().trim())) {
          await dbPut("units", unit);
          existingNames.add(unit.name.toLowerCase().trim());
          added++;
        }
      }
      if (!silent && typeof showToast === "function") {
        showToast(added > 0 ? (added + "টি ইউনিট সফলভাবে যোগ করা হয়েছে") : "সকল ডিফল্ট ইউনিট ইতিমধ্যে বিদ্যমান আছে।", "success");
      }
      if (this.currentView === "categories" && typeof renderCategories === "function") renderCategories(document.getElementById("viewContainer"));
    },

    async seedBusinessTypeData(typeId) {
      const presets = typeof this.getSetupBusinessPresets === "function"
        ? this.getSetupBusinessPresets()
        : (typeof window.App?.getSetupBusinessPresets === "function" ? window.App.getSetupBusinessPresets() : []);
      const preset = (presets || []).find(p => p.id === typeId) || presets[presets.length - 1];
      if (!preset || preset.id === "general" || !preset.categories) {
        if (typeof this.seedDefaultCategories === "function") {
          await this.seedDefaultCategories(true);
        } else if (typeof window.App?.seedDefaultCategories === "function") {
          await window.App.seedDefaultCategories(true);
        }
        if (typeof this.seedDefaultUnits === "function") {
          await this.seedDefaultUnits(true);
        } else if (typeof window.App?.seedDefaultUnits === "function") {
          await window.App.seedDefaultUnits(true);
        }
        return;
      }

      // Seed tailored product categories + essential operational categories (expense, income, courier, tiers, etc.)
      const getCatsFn = typeof this.getDefaultCategoriesList === "function"
        ? this.getDefaultCategoriesList.bind(this)
        : (typeof window.App?.getDefaultCategoriesList === "function" ? window.App.getDefaultCategoriesList.bind(window.App) : null);
      const allDefaults = getCatsFn ? getCatsFn() : [];
      const nonProductDefaults = (allDefaults || []).filter(c => c.type !== "product");
      const targetCategories = [...(preset.categories || []), ...nonProductDefaults];
      const existingCats = await dbGetAll("categories").catch(() => []);
      const existingCatNames = new Set((existingCats || []).map(c => (c.name || "").toLowerCase().trim()));
      for (const cat of targetCategories) {
        if (!existingCatNames.has(cat.name.toLowerCase().trim())) {
          await dbPut("categories", cat);
          existingCatNames.add(cat.name.toLowerCase().trim());
        }
      }

      // Seed tailored measurement units
      const existingUnits = await dbGetAll("units").catch(() => []);
      const existingUnitNames = new Set((existingUnits || []).map(u => (u.name || "").toLowerCase().trim()));
      for (const unit of (preset.units || [])) {
        if (!existingUnitNames.has(unit.name.toLowerCase().trim())) {
          await dbPut("units", unit);
          existingUnitNames.add(unit.name.toLowerCase().trim());
        }
      }
    },

    async skipFirstRunSetup() {
      const d = this._setupDraft || {};
      const isBn = (d.lang || this.currentLang || "en") === "bn";

      // Disallow skip on Step 1 (Owner credentials MUST be set)
      if (d.step === 1) {
        this.setSetupStep(2);
        return;
      }

      const isPasswordMode = d.authMode === "password" || d.securityType === "password";
      let cleanCredential = isPasswordMode ? String(d.password || "").trim() : String(d.pin || "").trim();
      let securityType = isPasswordMode ? "password" : (d.pinLength === 6 ? "pin6" : "pin4");
      if (!cleanCredential) {
        d.step = 1;
        d.errorMsg = isBn ? "মালিকের পাসওয়ার্ড নির্ধারণ করা আবশ্যক।" : "Owner password is required.";
        this.renderFirstRunSetup();
        return;
      }

      const finalOwnerName = String(d.ownerName || "").trim() || (isBn ? "দোকানের মালিক" : "Store Owner");
      const finalUsername = String(d.username || "admin").trim().toLowerCase().replace(/\s+/g, "") || "admin";
      const want2FA = d.twoFactorEnabled !== false && Boolean(d.twoFactorSecret);

      try {
        await this.seedDefaultCategories(true);
        await this.seedDefaultUnits(true);

        const pinSalt = typeof generateSalt === "function"
          ? generateSalt()
          : (Math.random().toString(36).slice(2) + Date.now().toString(36));
        const hashedPin = typeof hashPin === "function"
          ? await hashPin(cleanCredential, pinSalt)
          : "";

        const skipBizType = d.businessType || "grocery";
        const skipMode = d.businessMode || this.getRecommendedBusinessMode(skipBizType);
        const skipModulesMap = this.buildModuleEnabledMapForMode(skipMode);

        this.settings = Object.assign(this.settings || {}, {
          shopName: isBn ? "আমার দোকান" : "My Store",
          currency: d.currency || "৳",
          currencySymbol: d.currency || "৳",
          accentTheme: d.accentTheme || "blue",
          businessType: skipBizType,
          businessMode: skipMode,
          enabledModules: skipModulesMap,
          securityType: securityType,
          hashedPin: hashedPin || undefined,
          pinSalt: pinSalt || undefined,
          setupCompleted: true,
          setupCompletedAt: new Date().toISOString()
        });
        await dbPut("settings", { id: "app_settings", ...this.settings });

        try {
          localStorage.setItem("smp_setup_completed", "true");
          localStorage.setItem("smp_theme", d.theme || "light");
          localStorage.setItem("smp_accent_theme", d.accentTheme || "teal");
          localStorage.setItem("smp_module_prefs_v1", JSON.stringify({
            mode: skipMode,
            enabledModules: skipModulesMap
          }));
          localStorage.setItem("smp_lang", d.lang || "en");
          localStorage.setItem("smp_securityType", securityType);
          if (hashedPin) {
            localStorage.setItem("smp_hashedPin", hashedPin);
            localStorage.setItem("smp_pinSalt", pinSalt);
          }
          localStorage.removeItem("smp_pinCode");
        } catch (e) {}

        // Seed ONLY Owner account into IndexedDB (NO dummy cashier)
        let ownerUser = {
          id: "usr_owner_root",
          username: finalUsername,
          name: finalOwnerName,
          role: "owner",
          passwordHash: this.hashString(cleanCredential),
          twoFactorSecret: want2FA ? d.twoFactorSecret : "",
          twoFactorEnabled: want2FA,
          twoFactorUpdatedAt: new Date().toISOString(),
          status: "active",
          permissions: Object.assign({}, this.DEFAULT_ROLE_PERMS.owner),
          hasCustomPassword: true,
          createdAt: new Date().toISOString(),
          lastLogin: new Date().toISOString()
        };
        await dbPut("users", ownerUser);
        this.currentUser = ownerUser;
        this.isLocked = false;
        try {
          localStorage.setItem("smp_active_user_id", ownerUser.id);
          localStorage.setItem("smp_current_user_id", ownerUser.id);
          localStorage.removeItem("smp_app_is_locked");
        } catch (e) {}

        // Register ONLY Owner on self-hosted SQLite server
        if (window.SelfHostedSync && typeof window.SelfHostedSync.claimFirstRunSetup === "function") {
          await window.SelfHostedSync.claimFirstRunSetup({
            owner: {
              userId: ownerUser.id,
              username: finalUsername,
              name: finalOwnerName,
              role: "owner",
              credential: cleanCredential,
              totpSecret: want2FA ? d.twoFactorSecret : undefined,
              twoFactorEnabled: want2FA
            },
            additionalUsers: []
          });
        }

        this.setTheme(d.theme || "light");
        if (typeof this.applyAccentTheme === "function") {
          this.applyAccentTheme(d.accentTheme || "teal", { persistLocal: true });
        }
        if (typeof this.setLanguage === "function") {
          this.setLanguage(d.lang || "en");
        }
        this.updateHeaderUI();
        if (typeof this.applyModuleVisibility === "function") {
          this.applyModuleVisibility();
        }
        this.closeFirstRunSetup();
        await this.navigate("dashboard", false);
        showToast(
          isBn
            ? "সেটআপ সম্পন্ন হয়েছে। মালিকের অ্যাকাউন্ট প্রস্তুত।"
            : "Setup complete. Owner account is ready.",
          "success",
          4000
        );
      } catch (err) {
        console.error("Skip setup error:", err);
        localStorage.setItem("smp_setup_completed", "true");
        this.closeFirstRunSetup();
        await this.lockAppNow();
      }
    },

    async completeFirstRunSetup() {
      if (!this._setupDraft || this._setupDraft.saving) return;
      const d = this._setupDraft;
      const isBn = d.lang === "bn";
      d.errorMsg = "";
      d.twoFactorError = "";

      const isPasswordMode = d.authMode === "password" || d.securityType === "password";
      let cleanCredential = "";
      let securityType = "pin4";

      // 1. Validate PIN (4 or 6 digits) OR Password (min 4 characters)
      if (isPasswordMode) {
        cleanCredential = String(d.password || "").trim();
        const cleanConfirm = String(d.confirmPassword || "").trim();
        if (cleanCredential.length < 4) {
          d.errorMsg = isBn
            ? "পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।"
            : "Password must be at least 4 characters long.";
          this.renderFirstRunSetup();
          return;
        }
        if (cleanCredential !== cleanConfirm) {
          d.errorMsg = isBn
            ? "দুটি পাসওয়ার্ড এক হয়নি। অনুগ্রহ করে পুনরায় যাচাই করুন।"
            : "Password and Confirm Password do not match.";
          this.renderFirstRunSetup();
          return;
        }
        securityType = "password";
      } else {
        const expectedLen = d.pinLength === 6 ? 6 : 4;
        cleanCredential = String(d.pin || "").trim();
        const cleanConfirm = String(d.confirmPin || "").trim();
        if (!/^\d+$/.test(cleanCredential) || cleanCredential.length !== expectedLen) {
          d.errorMsg = isBn
            ? `দয়া করে ঠিক ${expectedLen} ডিজিটের সংখ্যা দিয়ে PIN দিন।`
            : `Please enter an exact ${expectedLen}-digit numeric PIN.`;
          this.renderFirstRunSetup();
          return;
        }
        if (cleanCredential !== cleanConfirm) {
          d.errorMsg = isBn
            ? "দুটি PIN এক হয়নি। অনুগ্রহ করে পুনরায় যাচাই করুন।"
            : "PIN and Confirm PIN do not match.";
          this.renderFirstRunSetup();
          return;
        }
        securityType = expectedLen === 6 ? "pin6" : "pin4";
      }

      // 2. Validate 2FA QR Verification ONLY when 2FA toggle is ON (optional — user can toggle OFF to skip)
      const want2FA = d.twoFactorEnabled !== false;
      if (want2FA && !d.twoFactorVerified) {
        const cleanOtp = String(d.twoFactorOtp || "").replace(/[^0-9]/g, "").trim();
        if (cleanOtp.length === 6 && d.twoFactorSecret && typeof this.verifyTOTPCode === "function" && this.verifyTOTPCode(d.twoFactorSecret, cleanOtp)) {
          d.twoFactorVerified = true;
        } else {
          d.twoFactorError = isBn
            ? "2FA চালু রাখতে ৬-ডিজিট কোড যাচাই করুন, অথবা উপরের সুইচ দিয়ে 2FA বন্ধ/স্কিপ করে এগিয়ে যান।"
            : "Verify the 6-digit 2FA code, or toggle 2FA off above to skip for now.";
          d.errorMsg = d.twoFactorError;
          this.renderFirstRunSetup();
          return;
        }
      }

      d.saving = true;
      this.renderFirstRunSetup();

      try {
        const finalShopName = String(d.shopName || "").trim() || (isBn ? "আমার দোকান" : "My Store");
        const finalPhone = String(d.shopPhone || "").trim() || this.settings?.shopPhone || "";
        const finalAddress = String(d.shopAddress || "").trim() || this.settings?.shopAddress || "";
        const finalCurrency = String(d.currency || "৳").trim() || "৳";
        const finalOwnerName = String(d.ownerName || "").trim() || (isBn ? "দোকানের মালিক" : "Store Owner");
        const finalUsername = String(d.username || "admin").trim().toLowerCase().replace(/\s+/g, "") || "admin";

        const pinSalt = typeof generateSalt === "function"
          ? generateSalt()
          : (Math.random().toString(36).slice(2) + Date.now().toString(36));
        const hashedPin = typeof hashPin === "function"
          ? await hashPin(cleanCredential, pinSalt)
          : "";

        const finalBizType = d.businessType || "grocery";
        const finalBizMode = d.businessMode || this.getRecommendedBusinessMode(finalBizType);
        const finalEnabledModules = this.buildModuleEnabledMapForMode(finalBizMode);

        // 1. Save Settings to IndexedDB + localStorage (no plaintext PIN/password ever stored)
        this.settings = Object.assign(this.settings || {}, {
          shopName: finalShopName,
          shopPhone: finalPhone,
          shopAddress: finalAddress,
          currency: finalCurrency,
          currencySymbol: finalCurrency,
          shopLogo: d.shopLogo || "",
          accentTheme: d.accentTheme || "blue",
          businessType: finalBizType,
          businessMode: finalBizMode,
          enabledModules: finalEnabledModules,
          securityType: securityType,
          hashedPin: hashedPin,
          pinSalt: pinSalt,
          setupCompleted: true,
          setupCompletedAt: new Date().toISOString()
        });
        await dbPut("settings", { id: "app_settings", ...this.settings });

        try {
          localStorage.setItem("smp_setup_completed", "true");
          localStorage.setItem("smp_theme", d.theme || "light");
          localStorage.setItem("smp_accent_theme", d.accentTheme || "teal");
          localStorage.setItem("smp_lang", d.lang || "en");
          localStorage.setItem("smp_securityType", securityType);
          localStorage.setItem("smp_module_prefs_v1", JSON.stringify({
            mode: finalBizMode,
            enabledModules: finalEnabledModules
          }));
          if (hashedPin) {
            localStorage.setItem("smp_hashedPin", hashedPin);
            localStorage.setItem("smp_pinSalt", pinSalt);
          }
          localStorage.removeItem("smp_pinCode");
        } catch (e) {}

        // 2. Update Owner/Admin Profile + Credential Hash + Verified 2FA Secret in IndexedDB users store
        try {
          const users = await dbGetAll("users");
          let owner = (users || []).find(u => u.id === "usr_owner_root" || u.role === "owner" || u.username === "admin" || u.username === finalUsername);
          if (!owner) {
            owner = {
              id: "usr_owner_root",
              role: "owner",
              status: "active",
              permissions: Object.assign({}, this.DEFAULT_ROLE_PERMS.owner),
              createdAt: new Date().toISOString()
            };
          }
          owner.name = finalOwnerName;
          owner.username = finalUsername;
          owner.passwordHash = this.hashString(cleanCredential);
          owner.twoFactorSecret = want2FA ? d.twoFactorSecret : "";
          owner.twoFactorEnabled = want2FA;
          owner.twoFactorUpdatedAt = new Date().toISOString();
          owner.hasCustomPassword = true;
          owner.lastLogin = new Date().toISOString();
          await dbPut("users", owner);
          this.currentUser = owner;
          this.isLocked = false;
          try {
            localStorage.setItem("smp_active_user_id", owner.id);
            localStorage.setItem("smp_current_user_id", owner.id);
            localStorage.removeItem("smp_app_is_locked");
          } catch (e) {}
          const headerUserName = document.getElementById("headerUserName");
          if (headerUserName) headerUserName.textContent = owner.name;
        } catch (e) {
          console.warn("Owner profile update warning:", e);
        }

        // 3. Seed tailored Categories & Units for chosen Business Type (NO demo products)
        await this.seedBusinessTypeData(d.businessType || "grocery");

        // 3b. Register owner credentials on self-hosted SQLite server when hosted / URL configured
        if (window.SelfHostedSync && typeof window.SelfHostedSync.claimFirstRunSetup === "function") {
          const allUsers = await dbGetAll("users").catch(() => []);
          const ownerRec = (allUsers || []).find(u => u.id === "usr_owner_root" || u.role === "owner" || u.username === finalUsername);
          await window.SelfHostedSync.claimFirstRunSetup({
            owner: {
              userId: ownerRec?.id || "usr_owner_root",
              username: finalUsername,
              name: finalOwnerName,
              role: "owner",
              credential: cleanCredential,
              totpSecret: want2FA ? d.twoFactorSecret : undefined,
              twoFactorEnabled: want2FA
            },
            additionalUsers: [] // Fresh install creates only the owner account
          });
        }

        // 4. Sync full UI and launch Dashboard
        this.setTheme(d.theme || "light");
        if (typeof this.applyAccentTheme === "function") {
          this.applyAccentTheme(d.accentTheme || "teal", { persistLocal: true });
        }
        if (typeof this.setLanguage === "function") {
          this.setLanguage(d.lang || "en");
        }
        if (typeof this.applyModuleVisibility === "function") {
          this.applyModuleVisibility();
        }
        this.updateHeaderUI();
        this.closeFirstRunSetup();
        await this.navigate("dashboard", false);
        showToast(
          isBn ? `${finalShopName} সফলভাবে সেটআপ সম্পন্ন হয়েছে!` : `${finalShopName} is ready to use!`,
          "success",
          4000
        );
      } catch (err) {
        console.error("Setup completion error:", err);
        d.saving = false;
        d.errorMsg = (isBn ? "সেটআপ সেভ করতে সমস্যা হয়েছে: " : "Failed to save setup: ") + (err && err.message ? err.message : String(err));
        this.renderFirstRunSetup();
      }
    },

    renderFirstRunSetup() {
      const overlay = document.getElementById("firstRunSetupOverlay");
      if (!overlay || !this._setupDraft) return;
      const d = this._setupDraft;
      const isBn = d.lang === "bn";
      const icon = (name, size = 16) => (typeof window.smpIcon === "function" ? window.smpIcon(name, size) : "");
      const esc = (v) => (typeof escapeHtml === "function" ? escapeHtml(String(v ?? "")) : String(v ?? "").replace(/[&<>"\x27]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "\x27": "&#39;" }[m])));

      const steps = [
        { num: 1, code: isBn ? "০১" : "01", title: isBn ? "অ্যাডমিন ও সিকিউরিটি" : "Admin & Security", desc: isBn ? "মালিকের অ্যাকাউন্ট ও পাসওয়ার্ড" : "Owner account & password" },
        { num: 2, code: isBn ? "০২" : "02", title: isBn ? "ভাষা ও ডিজাইন" : "Language & Theme", desc: isBn ? "ভাষা, মোড ও ব্যাকআপ রিস্টোর" : "Locale, theme & restore" },
        { num: 3, code: isBn ? "০৩" : "03", title: isBn ? "দোকানের তথ্য" : "Store Identity", desc: isBn ? "নাম, ঠিকানা, মুদ্রা ও লোগো" : "Name, address, currency & logo" },
        { num: 4, code: isBn ? "০৪" : "04", title: isBn ? "ব্যবসার ধরন" : "Business Type", desc: isBn ? "রেডি ক্যাটাগরি ও পরিমাপ একক" : "Tailored categories & units" }
      ];

      const presets = this.getSetupBusinessPresets();
      const activePreset = presets.find(p => p.id === d.businessType) || presets[0];
      const recommendedBizMode = this.getRecommendedBusinessMode(d.businessType || "grocery");
      const activeBizModeId = d.businessMode || recommendedBizMode;
      const bizModes = this.getBusinessModes();
      const activeBizModeObj = bizModes.find(m => m.id === activeBizModeId) || bizModes[0];
      const snapBizMode = isBn ? activeBizModeObj.shortBn : activeBizModeObj.shortEn;
      const accents = typeof this.getAccentThemeCatalog === "function" ? this.getAccentThemeCatalog() : [];
      const progressPct = Math.round((d.step / 4) * 100);
      const currentStepMeta = steps[d.step - 1] || steps[0];

      const isPasswordMode = d.authMode === "password" || d.securityType === "password";
      const pinLen = d.pinLength === 6 ? 6 : 4;
      const snapShop = String(d.shopName || "").trim() || (isBn ? "নির্ধারিত হয়নি" : "Not set yet");
      const snapCurr = String(d.currency || "৳").trim() || "৳";
      const snapPreset = isBn ? activePreset.nameBn : activePreset.nameEn;
      const snapSecBase = isPasswordMode
        ? (isBn ? "পাসওয়ার্ড" : "Password")
        : (pinLen === 6 ? (isBn ? "৬-ডিজিট PIN" : "6-Digit PIN") : (isBn ? "৪-ডিজিট PIN" : "4-Digit PIN"));
      const wantSetup2FA = d.twoFactorEnabled !== false;
      const snapSec = !wantSetup2FA
        ? (isBn ? `${snapSecBase} (2FA বন্ধ)` : `${snapSecBase} (2FA Off)`)
        : (d.twoFactorVerified ? `${snapSecBase} + 2FA ✓` : `${snapSecBase} + 2FA`);

      const checkBadge = (active) => `<span class="setup-choice-check" aria-hidden="true">${active ? icon("check", 11) : ""}</span>`;

      let stepBodyHtml = "";
      const isConnectMode = d.onboardingMode === "connect";

      const modeSwitcherHtml = (d.step === 1 || isConnectMode) ? `
        <div class="setup-mode-switch" role="tablist" aria-label="${isBn ? "সেটআপ মোড" : "Setup Mode"}">
          <button type="button" role="tab" aria-selected="${!isConnectMode ? "true" : "false"}" class="setup-mode-tab ${!isConnectMode ? "active" : ""}" onclick="App.setSetupOnboardingMode('new')">
            ${icon("store", 15)} <span>${isBn ? "নতুন দোকান তৈরি (New Setup)" : "Create New Store"}</span>
          </button>
          <button type="button" role="tab" aria-selected="${isConnectMode ? "true" : "false"}" class="setup-mode-tab ${isConnectMode ? "active" : ""}" onclick="App.setSetupOnboardingMode('connect')">
            ${icon("globe", 15)} <span>${isBn ? "চলমান সার্ভারে কানেক্ট" : "Connect to Existing Server"}</span>
          </button>
        </div>
      ` : "";

      if (isConnectMode) {
        stepBodyHtml = `
          ${modeSwitcherHtml}
          <div class="setup-step-kicker">${isBn ? "ডিরেক্ট সার্ভার সংযোগ" : "DIRECT SERVER LINK"}</div>
          <h2 class="setup-heading">${isBn ? "চলমান সার্ভারের সাথে সংযুক্ত হোন" : "Connect to Your Existing Store Server"}</h2>
          <p class="setup-subheading">${isBn ? "আপনার পিসি বা ক্লাউডে আগে থেকেই দোকান সেটআপ করা থাকলে নতুন অ্যাকাউন্ট না বানিয়ে সরাসরি সার্ভারের সাথে যুক্ত হয়ে লগইন স্ক্রিনে যান।" : "If your store is already running on a PC or server, connect directly and jump straight to the login screen without creating dummy setup data."}</p>

          <div class="setup-connect-box">
            <div class="setup-field" style="margin-bottom:0;">
              <label for="setupConnectServerUrl">${isBn ? "সার্ভার URL / IP ঠিকানা *" : "Server URL / LAN Address *"}</label>
              <div class="setup-connect-url-row">
                <input
                  type="url"
                  id="setupConnectServerUrl"
                  class="form-control"
                  value="${esc(d.connectUrl || "")}"
                  placeholder="http://192.168.1.50:3000"
                  autocomplete="url"
                  style="font-variant-numeric:tabular-nums;"
                  oninput="App.updateSetupField('connectUrl', this.value)"
                  onkeydown="if(event.key==='Enter'){event.preventDefault(); App.connectExistingServerFromOnboarding();}"
                />
                <button type="button" class="btn btn-outline" onclick="App.openServerQrScannerModal('setup')" style="min-height:44px; border-radius:10px; white-space:nowrap;" ${d.connectBusy ? "disabled" : ""}>
                  📷 ${isBn ? "QR স্ক্যান করুন" : "Scan QR"}
                </button>
              </div>
            </div>

            ${d.connectError ? `<div id="setupConnectErrorBox" class="setup-inline-error" style="margin-top:12px;">${icon("alertTriangle", 15)} <span>${esc(d.connectError)}</span></div>` : ""}
            ${d.connectNotice ? `<div class="setup-inline-notice">${icon("info", 15)} <span>${esc(d.connectNotice)}</span></div>` : ""}
          </div>

          <ol class="setup-connect-tips">
            <li>${isBn ? "আপনার মূল ব্রাউজার বা পিসিতে অ্যাপ খুলে Settings → Database & Health → Pairing QR বাটন থেকে QR কোডটি স্ক্যান করুন।" : "Open Settings → Database & Health → Pairing QR on your main browser or PC to display a scannable link."}</li>
            <li>${isBn ? "একই Wi-Fi নেটওয়ার্কে থাকলে লোকাল IP ঠিকানা দিন (যেমন http://192.168.1.50:3000), অথবা ডিপ্লয় করা HTTPS ঠিকানা দিন।" : "On the same Wi-Fi LAN, enter the local server IP (e.g. http://192.168.1.50:3000) or your HTTPS URL."}</li>
            <li>${isBn ? "সংযোগ সম্পন্ন হলে সার্ভারের সব স্টাফ অ্যাকাউন্ট লোড হয়ে লগইন স্ক্রিন খুলবে এবং লগইন করলেই ডাটা রিয়েল-টাইম সিঙ্ক হবে।" : "Once connected, staff accounts load onto the Login Screen and data syncs live in real time after sign-in."}</li>
          </ol>
        `;
      } else if (d.step === 1) {
        const qrUser = String(d.username || "admin").trim() || "admin";
        const qrMarkup = (wantSetup2FA && d.twoFactorSecret && typeof this.renderUserQRCodeSVG === "function")
          ? this.renderUserQRCodeSVG(d.twoFactorSecret, qrUser)
          : "";

        stepBodyHtml = `
          ${modeSwitcherHtml}
          ${d.connectNotice ? `<div class="setup-inline-notice" style="margin-top:0; margin-bottom:16px;">${icon("info", 15)} <span>${esc(d.connectNotice)}</span></div>` : ""}
          <div class="setup-step-kicker">${currentStepMeta.code} · ${currentStepMeta.title}</div>
          <h2 class="setup-heading">${isBn ? "মালিকের অ্যাকাউন্ট ও সিকিউরিটি সেটআপ" : "Owner Account & Security Setup"}</h2>
          <p class="setup-subheading">${isBn ? "দোকানের ডেটা সুরক্ষিত রাখতে প্রথমে মালিক / প্রধান অ্যাডমিনের অ্যাকাউন্ট ও পাসওয়ার্ড নির্ধারণ করুন। পরবর্তীতে প্রয়োজন অনুযায়ী কর্মী যোগ করতে পারবেন।" : "Set up the primary owner account and password to secure your store data. Staff accounts can be added later on-demand."}</p>

          <div class="setup-pin-grid" style="margin-top:0;">
            <div class="setup-field" style="margin-bottom:0;">
              <label for="setupOwnerNameInput">${isBn ? "মালিক / অ্যাডমিনের নাম" : "Owner / Admin Name"}</label>
              <input type="text" id="setupOwnerNameInput" class="form-control" value="${esc(d.ownerName)}" placeholder="${isBn ? "যেমন: মোঃ তুফায়েল আম্বিয়া" : "e.g. Store Owner"}" oninput="App.updateSetupField('ownerName', this.value)" />
            </div>
            <div class="setup-field" style="margin-bottom:0;">
              <label for="setupUsernameInput">${isBn ? "ইউজারনেম *" : "Username *"}</label>
              <input type="text" id="setupUsernameInput" class="form-control" value="${esc(d.username)}" placeholder="admin" oninput="App.updateSetupField('username', this.value)" />
            </div>
          </div>

          <div class="setup-divider"></div>

          <div class="setup-section" style="margin-bottom:0;">
            <span class="setup-section-label">${isBn ? "লক ও পাসওয়ার্ডের ধরন" : "Lock Credential Type"}</span>
            <div class="setup-choice-grid-2">
              <button type="button" class="setup-choice-btn ${isPasswordMode ? "active" : ""}" onclick="App.setSetupAuthMode('password')">
                <span class="setup-choice-icon">${icon("key", 16)}</span>
                <span class="setup-choice-body">
                  <div class="setup-choice-title">${isBn ? "পাসওয়ার্ড" : "Password"}</div>
                  <div class="setup-choice-sub">${isBn ? "অক্ষর ও সংখ্যার শক্তিশালী পাসওয়ার্ড" : "Strong alphanumeric password"}</div>
                </span>
                ${checkBadge(isPasswordMode)}
              </button>
              <button type="button" class="setup-choice-btn ${!isPasswordMode ? "active" : ""}" onclick="App.setSetupAuthMode('pin')">
                <span class="setup-choice-icon">${icon("lock", 16)}</span>
                <span class="setup-choice-body">
                  <div class="setup-choice-title">${isBn ? "PIN লক" : "PIN Lock"}</div>
                  <div class="setup-choice-sub">${isBn ? "৪ বা ৬ ডিজিটের দ্রুত পিন" : "Quick 4 or 6-digit numeric PIN"}</div>
                </span>
                ${checkBadge(!isPasswordMode)}
              </button>
            </div>
          </div>

          ${!isPasswordMode ? `
            <div class="setup-pin-len-bar">
              <span class="setup-pin-len-label">${isBn ? "PIN-এর দৈর্ঘ্য নির্বাচন করুন" : "Select PIN length"}</span>
              <div class="setup-pin-len-seg" role="group" aria-label="PIN Length">
                <button type="button" class="setup-pin-len-btn ${pinLen === 4 ? "active" : ""}" onclick="App.setSetupPinLength(4)">${isBn ? "৪ ডিজিট" : "4 Digits"}</button>
                <button type="button" class="setup-pin-len-btn ${pinLen === 6 ? "active" : ""}" onclick="App.setSetupPinLength(6)">${isBn ? "৬ ডিজিট" : "6 Digits"}</button>
              </div>
            </div>
            <div class="setup-pin-grid">
              <div class="setup-field" style="margin-bottom:0;">
                <label for="setupPinInput">${isBn ? `${pinLen}-ডিজিট PIN দিন *` : `Enter ${pinLen}-Digit PIN *`}</label>
                <div class="setup-pin-input-wrap">
                  <input type="${d.showPin ? "text" : "password"}" id="setupPinInput" class="form-control" inputmode="numeric" maxlength="${pinLen}" autocomplete="new-password" value="${esc(d.pin)}" placeholder="${"•".repeat(pinLen)}" style="padding-right:42px; letter-spacing:0.2em; font-weight:700;" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,${pinLen}); App.updateSetupField('pin', this.value)" />
                  <button type="button" class="setup-pin-eye-btn" onclick="App.toggleSetupPinVisibility()" title="${isBn ? "দেখুন/লুকান" : "Show/Hide"}">${icon(d.showPin ? "eyeOff" : "eye", 16)}</button>
                </div>
              </div>
              <div class="setup-field" style="margin-bottom:0;">
                <label for="setupConfirmPinInput">${isBn ? "PIN নিশ্চিত করুন *" : "Confirm PIN *"}</label>
                <input type="${d.showPin ? "text" : "password"}" id="setupConfirmPinInput" class="form-control" inputmode="numeric" maxlength="${pinLen}" autocomplete="new-password" value="${esc(d.confirmPin)}" placeholder="${"•".repeat(pinLen)}" style="letter-spacing:0.2em; font-weight:700;" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,${pinLen}); App.updateSetupField('confirmPin', this.value)" />
              </div>
            </div>
          ` : `
            <div class="setup-pin-grid">
              <div class="setup-field" style="margin-bottom:0;">
                <label for="setupPasswordInput">${isBn ? "নতুন পাসওয়ার্ড (কমপক্ষে ৪ অক্ষর) *" : "New Password (min 4 chars) *"}</label>
                <div class="setup-pin-input-wrap">
                  <input type="${d.showPin ? "text" : "password"}" id="setupPasswordInput" class="form-control" autocomplete="new-password" value="${esc(d.password)}" placeholder="admin" style="padding-right:42px; font-weight:600;" oninput="App.updateSetupField('password', this.value)" />
                  <button type="button" class="setup-pin-eye-btn" onclick="App.toggleSetupPinVisibility()" title="${isBn ? "দেখুন/লুকান" : "Show/Hide"}">${icon(d.showPin ? "eyeOff" : "eye", 16)}</button>
                </div>
              </div>
              <div class="setup-field" style="margin-bottom:0;">
                <label for="setupConfirmPasswordInput">${isBn ? "পাসওয়ার্ড নিশ্চিত করুন *" : "Confirm Password *"}</label>
                <input type="${d.showPin ? "text" : "password"}" id="setupConfirmPasswordInput" class="form-control" autocomplete="new-password" value="${esc(d.confirmPassword)}" placeholder="admin" style="font-weight:600;" oninput="App.updateSetupField('confirmPassword', this.value)" />
              </div>
            </div>
          `}

          <div class="setup-2fa-wrap ${wantSetup2FA && d.twoFactorVerified ? "verified" : ""}">
            <div class="setup-2fa-toggle-bar">
              <div class="setup-2fa-toggle-info">
                <span class="setup-choice-icon" style="width:32px; height:32px; border-radius:9px; color:${wantSetup2FA ? "var(--primary)" : "var(--text-muted)"};">${icon("shield", 16)}</span>
                <div class="setup-2fa-toggle-meta">
                  <div class="setup-2fa-head" style="gap:6px;">
                    <span>${isBn ? "২-ফ্যাক্টর সিকিউরিটি (ঐচ্ছিক)" : "2-Factor Security (Optional)"}</span>
                  </div>
                  <div class="setup-2fa-toggle-sub">
                    ${wantSetup2FA
                      ? (isBn ? "অফলাইন Authenticator QR ও OTP সুরক্ষা — চাইলে এখন বন্ধ রাখতে পারেন" : "Offline Authenticator QR & OTP protection — toggle off to skip for now")
                      : (isBn ? "এখন বন্ধ রয়েছে — পরে সেটিংস থেকে চালু করা যাবে" : "Off for now — can be turned on anytime in Settings")}
                  </div>
                </div>
              </div>
              <div class="setup-2fa-toggle-right">
                <span class="setup-2fa-toggle-state ${wantSetup2FA ? (d.twoFactorVerified ? "verified" : "on") : ""}">
                  ${wantSetup2FA
                    ? (d.twoFactorVerified ? (isBn ? "যাচাইকৃত" : "Verified") : (isBn ? "চালু" : "On"))
                    : (isBn ? "বন্ধ / স্কিপ" : "Off / Skip")}
                </span>
                <button type="button" class="smp-switch" role="switch" aria-checked="${wantSetup2FA ? "true" : "false"}" aria-label="${isBn ? "২-ফ্যাক্টর সিকিউরিটি চালু বা বন্ধ করুন" : "Toggle 2-Factor Security"}" onclick="App.toggleSetup2FA()">
                  <span class="smp-switch-thumb"></span>
                </button>
              </div>
            </div>

            ${wantSetup2FA ? `
              <div class="setup-2fa-body">
                <div class="setup-2fa-qr-wrap" aria-label="2FA Authenticator QR Code">
                  ${qrMarkup}
                </div>
                <div class="setup-2fa-controls">
                  <div class="setup-2fa-desc" style="margin-top:0;">
                    ${isBn
                      ? "Google বা Microsoft Authenticator অ্যাপে QR কোড স্ক্যান করে বা নিচের ম্যানুয়াল বাটন দিয়ে যোগ করে ৬-ডিজিট কোড যাচাই করুন। এটি মূলত পাসওয়ার্ড/PIN রিকভারির জন্য—তবে চাইলে এই কোড দিয়েও সরাসরি লগইন করতে পারবেন।"
                      : "Scan this QR code or use the manual import buttons below in Google or Microsoft Authenticator, then verify the 6-digit code. Used for password/PIN recovery and optional direct login."}
                  </div>
                  ${!d.twoFactorVerified && typeof this.render2FAManualActions === "function"
                    ? this.render2FAManualActions("setup", "", { align: "left" })
                    : ""}
                  ${d.twoFactorVerified ? `
                    <div class="setup-2fa-verified">
                      ${icon("checkCircle", 16)}
                      <span>${isBn ? "২-ফ্যাক্টর সিকিউরিটি সফলভাবে যাচাই ও সংযুক্ত হয়েছে" : "2-Factor Authenticator verified and linked"}</span>
                    </div>
                  ` : `
                    <div class="setup-2fa-verify-row">
                      <input type="text" id="setup2FAOtpInput" class="form-control" inputmode="numeric" maxlength="6" autocomplete="one-time-code" value="${esc(d.twoFactorOtp)}" placeholder="000000" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,6); App.updateSetup2FAOtp(this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault(); App.verifySetup2FA();}" />
                      <button type="button" class="btn btn-primary" onclick="App.verifySetup2FA()" style="white-space:nowrap; min-height:44px; border-radius:10px; padding:0 18px;">
                        ${icon("check", 15)} <span>${isBn ? "কোড যাচাই করুন" : "Verify Code"}</span>
                      </button>
                    </div>
                    ${d.twoFactorError ? `<div id="setup2FAErrorBox" class="setup-inline-error">${icon("alertTriangle", 14)} <span>${esc(d.twoFactorError)}</span></div>` : ""}
                  `}
                  <div class="setup-2fa-note">
                    ${icon("info", 13)} <span>${isBn ? "বিকল্প জরুরি পুনরুদ্ধারের জন্য ডেভেলপার রিকভারি সিস্টেম সক্রিয় রয়েছে।" : "Developer Recovery Rescue remains available as an emergency fallback."}</span>
                  </div>
                </div>
              </div>
            ` : `
              <div class="setup-2fa-skipped">
                <span style="flex-shrink:0; margin-top:2px;">${icon("info", 14)}</span>
                <span>${isBn
                  ? "2FA ছাড়াই PIN বা পাসওয়ার্ড দিয়ে সেটআপ সম্পন্ন করা যাবে। পরবর্তীতে Settings → Security অথবা Security & Users প্যানেল থেকে যেকোনো সময় 2FA চালু করতে পারবেন।"
                  : "You can complete setup with PIN or password only and turn on 2FA anytime from Settings → Security."}</span>
              </div>
            `}
          </div>

          <div style="display:flex; align-items:center; gap:10px; margin-top:16px; padding:12px 14px; border-radius:10px; background:var(--bg-card); border:1px solid var(--border-color); font-size:12.5px; color:var(--text-muted);">
            <span style="color:var(--primary); flex-shrink:0;">${icon("shield", 15)}</span>
            <span>${isBn ? "মালিকের পাসওয়ার্ড নির্ধারণ করার পর পরবর্তী ধাপে ভাষা, ডিজাইন ও দোকানের তথ্য সেট করা যাবে বা স্কিপ করা যাবে।" : "After setting your owner password, you can configure language, theme, and store identity or skip remaining steps."}</span>
          </div>

          ${d.errorMsg && d.errorMsg !== d.twoFactorError ? `<div id="setupStepErrorBox" class="setup-inline-error" style="margin-top:14px;">${icon("alertTriangle", 15)} <span>${esc(d.errorMsg)}</span></div>` : ""}
        `;
      } else if (d.step === 2) {
        stepBodyHtml = `
          <div class="setup-step-kicker">${currentStepMeta.code} · ${currentStepMeta.title}</div>
          <h2 class="setup-heading">${isBn ? "আপনার সফটওয়্যার সাজিয়ে নিন" : "Personalize Your Workspace"}</h2>
          <p class="setup-subheading">${isBn ? "পছন্দের ভাষা, লাইট/ডার্ক মোড ও রঙ বেছে নিন। পরিবর্তনগুলো সাথে সাথেই দেখা যাবে।" : "Choose your preferred language, color mode, and accent theme. Changes preview live."}</p>

          <div class="setup-section">
            <span class="setup-section-label">${isBn ? "সফটওয়্যারের ভাষা (Language)" : "Interface Language"}</span>
            <div class="setup-choice-grid-2">
              <button type="button" class="setup-choice-btn ${d.lang !== "bn" ? "active" : ""}" onclick="App.setSetupLanguage('en')">
                <span class="setup-choice-icon">${icon("globe", 17)}</span>
                <span class="setup-choice-body">
                  <div class="setup-choice-title">English</div>
                  <div class="setup-choice-sub">International business format</div>
                </span>
                ${checkBadge(d.lang !== "bn")}
              </button>
              <button type="button" class="setup-choice-btn ${d.lang === "bn" ? "active" : ""}" onclick="App.setSetupLanguage('bn')">
                <span class="setup-choice-icon">${icon("globe", 17)}</span>
                <span class="setup-choice-body">
                  <div class="setup-choice-title">বাংলা (Bengali)</div>
                  <div class="setup-choice-sub">সহজ ও সাবলীল বাংলা ইন্টারফেস</div>
                </span>
                ${checkBadge(d.lang === "bn")}
              </button>
            </div>
          </div>

          <div class="setup-section">
            <span class="setup-section-label">${isBn ? "ডিসপ্লে মোড (Theme)" : "Appearance Mode"}</span>
            <div class="setup-choice-grid-2">
              <button type="button" class="setup-choice-btn ${d.theme !== "dark" ? "active" : ""}" onclick="App.setSetupTheme('light')">
                <span class="setup-choice-icon">${icon("sun", 17)}</span>
                <span class="setup-choice-body">
                  <div class="setup-choice-title">${isBn ? "লাইট মোড" : "Light Mode"}</div>
                  <div class="setup-choice-sub">${isBn ? "দিনের বেলা ব্যবহারের জন্য উজ্জ্বল" : "Clean, high-contrast light mode"}</div>
                </span>
                ${checkBadge(d.theme !== "dark")}
              </button>
              <button type="button" class="setup-choice-btn ${d.theme === "dark" ? "active" : ""}" onclick="App.setSetupTheme('dark')">
                <span class="setup-choice-icon">${icon("moon", 17)}</span>
                <span class="setup-choice-body">
                  <div class="setup-choice-title">${isBn ? "ডার্ক মোড" : "Dark Mode"}</div>
                  <div class="setup-choice-sub">${isBn ? "চোখের প্রশান্তির জন্য আরামদায়ক" : "Easy on the eyes in low light"}</div>
                </span>
                ${checkBadge(d.theme === "dark")}
              </button>
            </div>
          </div>

          <div class="setup-section">
            <span class="setup-section-label">${isBn ? "অ্যাকসেন্ট কালার (Accent Theme)" : "Accent Color Theme"}</span>
            <div class="setup-accent-grid">
              ${accents.map(a => {
                const isAct = d.accentTheme === a.id;
                return `
                  <button type="button" class="setup-accent-card ${isAct ? "active" : ""}" onclick="App.setSetupAccent('${a.id}')" title="${isBn ? a.nameBn : a.nameEn}">
                    <span class="setup-accent-swatch" style="background:${a.color};"></span>
                    <span class="setup-accent-name">${isBn ? a.nameBn : a.nameEn}</span>
                    ${isAct ? `<span class="setup-accent-check">${icon("check", 11)}</span>` : ""}
                  </button>
                `;
              }).join("")}
            </div>
          </div>

          <div class="setup-restore-card">
            <div class="setup-restore-info">
              <span class="setup-choice-icon" style="color:var(--primary);">${icon("downloadCloud", 17)}</span>
              <div>
                <div class="setup-choice-title">${isBn ? "পূর্বের ব্যাকআপ আছে?" : "Have an existing backup?"}</div>
                <div class="setup-choice-sub">${isBn ? "আগের ব্যাকআপ ফাইল রিস্টোর করলে সকল তথ্য স্বয়ংক্রিয়ভাবে ফিরে আসবে।" : "Restore a JSON backup file to bring back all your data instantly."}</div>
              </div>
            </div>
            <input type="file" id="setupRestoreFileInput" accept=".json" style="display:none;" onchange="App.handleSetupRestoreFile(this)" />
            <button type="button" class="btn btn-outline" onclick="App.triggerSetupRestore()" style="white-space:nowrap; border-radius:10px;">
              ${icon("folder", 15)} <span>${isBn ? "ফাইল বেছে নিন" : "Select Backup File"}</span>
            </button>
          </div>
        `;
      } else if (d.step === 3) {
        const previewName = String(d.shopName || "").trim() || (isBn ? "আপনার দোকানের নাম" : "Your Store Name");
        const previewAddr = String(d.shopAddress || "").trim() || (isBn ? "দোকানের ঠিকানা এখানে দেখাবে" : "Store address appears here");
        const previewPhone = String(d.shopPhone || "").trim() || (isBn ? "০১৭XX-XXXXXX" : "+880 17XX-XXXXXX");
        const previewCurr = String(d.currency || "৳").trim() || "৳";
        const currencies = ["৳", "$", "₹", "€", "£"];
        stepBodyHtml = `
          <div class="setup-step-kicker">${currentStepMeta.code} · ${currentStepMeta.title}</div>
          <h2 class="setup-heading">${isBn ? "আপনার দোকানের পরিচিতি দিন" : "Tell Us About Your Store"}</h2>
          <p class="setup-subheading">${isBn ? "এই তথ্যগুলো অ্যাপের হেডার, ক্যাশ মেমো এবং ইনভয়েসে স্বয়ংক্রিয়ভাবে ব্যবহৃত হবে।" : "These details appear automatically on your workspace header, receipts, and invoices."}</p>

          <div class="setup-step2-grid">
            <div>
              <div class="setup-field">
                <label for="setupShopNameInput">${isBn ? "দোকানের নাম" : "Shop / Business Name"}</label>
                <input type="text" id="setupShopNameInput" class="form-control" value="${esc(d.shopName)}" placeholder="${isBn ? "যেমন: বিসমিল্লাহ স্টোর / রহিম ট্রেডার্স" : "e.g. Bismillah General Store"}" oninput="App.updateSetupField('shopName', this.value, true)" />
              </div>

              <div class="setup-field">
                <label for="setupShopPhoneInput">${isBn ? "মোবাইল নম্বর" : "Phone Number"}</label>
                <input type="tel" id="setupShopPhoneInput" class="form-control" value="${esc(d.shopPhone)}" placeholder="${isBn ? "যেমন: 01711-000000" : "e.g. +880 1711-000000"}" oninput="App.updateSetupField('shopPhone', this.value, true)" />
              </div>

              <div class="setup-field">
                <label for="setupShopAddrInput">${isBn ? "দোকানের ঠিকানা" : "Shop Address"}</label>
                <input type="text" id="setupShopAddrInput" class="form-control" value="${esc(d.shopAddress)}" placeholder="${isBn ? "যেমন: মেইন রোড, মিরপুর-১০, ঢাকা" : "e.g. Main Market Road, Dhaka"}" oninput="App.updateSetupField('shopAddress', this.value, true)" />
              </div>

              <div class="setup-field">
                <label>${isBn ? "মুদ্রা প্রতীক (Currency)" : "Currency Symbol"}</label>
                <div class="setup-currency-row">
                  ${currencies.map(c => `
                    <button type="button" class="setup-currency-btn ${d.currency === c ? "active" : ""}" onclick="App.setSetupCurrency('${c}')">${c}</button>
                  `).join("")}
                  <input type="text" class="form-control setup-currency-custom" maxlength="6" value="${esc(d.currency)}" placeholder="${isBn ? "অন্য" : "Other"}" oninput="App.updateSetupField('currency', this.value, true)" />
                </div>
              </div>

              <div class="setup-field" style="margin-bottom:0;">
                <label>${isBn ? "দোকানের লোগো (ঐচ্ছিক)" : "Store Logo (Optional)"}</label>
                <div class="setup-logo-row">
                  <div class="setup-logo-thumb">
                    ${d.shopLogo ? `<img src="${d.shopLogo}" alt="Logo" />` : icon("store", 20)}
                  </div>
                  <label class="btn btn-outline" style="cursor:pointer; margin:0; min-height:40px; border-radius:10px;">
                    ${icon("camera", 15)} <span>${d.shopLogo ? (isBn ? "লোগো পরিবর্তন" : "Change Logo") : (isBn ? "লোগো আপলোড করুন" : "Upload Logo")}</span>
                    <input type="file" accept="image/*" style="display:none;" onchange="App.handleSetupLogoUpload(this)" />
                  </label>
                  ${d.shopLogo ? `<button type="button" class="setup-skip-btn" onclick="App.clearSetupLogo()" style="color:var(--danger);">${isBn ? "মুছুন" : "Remove"}</button>` : ""}
                </div>
              </div>
            </div>

            <div class="setup-preview-panel">
              <div class="setup-preview-kicker">
                <span>${isBn ? "লাইভ প্রিভিউ — হেডার ও রিসিট" : "Live Preview — Header & Receipt"}</span>
              </div>
              <div class="setup-preview-header-mock">
                <div class="setup-logo-thumb" style="width:36px; height:36px; border-radius:9px; font-size:12.5px; background:var(--primary); color:#fff; border:none;">
                  ${d.shopLogo ? `<img src="${d.shopLogo}" alt="Store Logo" style="background:#fff; padding:2px;" />` : `<span id="setupPreviewLogoMonogram">${esc(previewName.slice(0, 2).toUpperCase())}</span>`}
                </div>
                <div style="min-width:0; flex:1;">
                  <div id="setupPreviewShopName" style="font-size:13.5px; font-weight:700; color:var(--text-main); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(previewName)}</div>
                  <div id="setupPreviewShopAddr" style="font-size:11px; color:var(--text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(previewAddr)}</div>
                </div>
              </div>

              <div class="setup-preview-inv-mock">
                <div class="setup-preview-inv-head">
                  <div id="setupPreviewInvShopName" style="font-weight:700; font-size:13px; color:var(--text-main);">${esc(previewName)}</div>
                  <div id="setupPreviewShopPhone" style="font-size:11px; color:var(--text-muted); margin-top:2px; font-variant-numeric:tabular-nums;">${esc(previewPhone)}</div>
                </div>
                <div class="setup-preview-inv-line">
                  <span>${isBn ? "নমুনা বিল #INV-001" : "Sample Invoice #INV-001"}</span>
                  <span>${isBn ? "নগদ" : "Cash"}</span>
                </div>
                <div class="setup-preview-inv-line" style="margin-bottom:8px;">
                  <span>${isBn ? "আইটেম · ২টি" : "Items · 2"}</span>
                  <span>1,250.00</span>
                </div>
                <div class="setup-preview-inv-total">
                  <span>${isBn ? "মোট বিল" : "Grand Total"}</span>
                  <span id="setupPreviewInvAmt">${esc(previewCurr)} 1,250.00</span>
                </div>
              </div>
            </div>
          </div>
          ${d.errorMsg ? `<div id="setupStepErrorBox" class="setup-inline-error">${icon("alertTriangle", 15)} <span>${esc(d.errorMsg)}</span></div>` : ""}
        `;
      } else {
        const catNames = activePreset.categories
          ? activePreset.categories.map(c => c.name.split("(")[0].trim())
          : [isBn ? "২৫টি স্ট্যান্ডার্ড ক্যাটাগরি" : "25 Standard Categories"];
        const unitNames = activePreset.units
          ? activePreset.units.map(u => u.name.split("(")[0].trim())
          : [isBn ? "সব স্ট্যান্ডার্ড পরিমাপ একক" : "All Standard Units"];
        const summaryShop = String(d.shopName || "").trim() || (isBn ? "আমার দোকান" : "My Store");
        const summaryPreset = isBn ? activePreset.nameBn : activePreset.nameEn;
        const summarySec = !wantSetup2FA
          ? (isBn ? `${snapSecBase} (2FA বন্ধ)` : `${snapSecBase} (2FA Off)`)
          : (isPasswordMode
            ? (isBn ? "পাসওয়ার্ড + 2FA" : "Password + 2FA")
            : (pinLen === 6 ? (isBn ? "৬-ডিজিট PIN + 2FA" : "6-Digit PIN + 2FA") : (isBn ? "৪-ডিজিট PIN + 2FA" : "4-Digit PIN + 2FA")));

        stepBodyHtml = `
          <div class="setup-step-kicker">${currentStepMeta.code} · ${currentStepMeta.title}</div>
          <h2 class="setup-heading">${isBn ? "আপনার ব্যবসার ধরন বেছে নিন" : "Choose Your Business Type"}</h2>
          <p class="setup-subheading">${isBn ? "ব্যবসার ধরন অনুযায়ী প্রয়োজনীয় ক্যাটাগরি ও পরিমাপ একক অটো-লোড হবে। কোনো ডেমো প্রোডাক্ট যোগ হবে না—আপনার স্টক একদম পরিষ্কার থাকবে।" : "Relevant product categories and measurement units will be pre-loaded automatically. Zero demo products are added."}</p>

          <div class="setup-biz-grid">
            ${presets.map(p => {
              const isAct = d.businessType === p.id;
              const cntText = p.categories
                ? (isBn ? `${p.categories.length} ক্যাটাগরি · ${p.units.length} ইউনিট` : `${p.categories.length} categories · ${p.units.length} units`)
                : (isBn ? "সম্পূর্ণ স্ট্যান্ডার্ড সেট" : "Full standard set");
              return `
                <button type="button" class="setup-biz-card ${isAct ? "active" : ""}" onclick="App.setSetupBusinessType('${p.id}')">
                  <span class="setup-choice-icon">${icon(p.icon, 17)}</span>
                  <span class="setup-choice-body">
                    <div class="setup-choice-title">${isBn ? p.nameBn : p.nameEn}</div>
                    <div class="setup-choice-sub">${isBn ? p.descBn : p.descEn}</div>
                    <div class="setup-biz-count">${cntText}</div>
                  </span>
                  ${checkBadge(isAct)}
                </button>
              `;
            }).join("")}
          </div>

          <div class="setup-biz-preview">
            <div class="setup-biz-preview-row"><strong>${isBn ? "অটো-লোড ক্যাটাগরি:" : "Pre-loaded Categories:"}</strong> ${esc(catNames.join(" · "))}</div>
            <div class="setup-biz-preview-row"><strong>${isBn ? "পরিমাপ একক:" : "Measurement Units:"}</strong> ${esc(unitNames.join(" · "))}</div>
          </div>

          <div class="setup-mode-presets-box">
            <div class="setup-mode-presets-head">
              <div>
                <div class="setup-mode-presets-title">
                  ${icon("layers", 15)}
                  <span>${isBn ? "দ্রুত মেনু ও মডিউল মোড (এক ক্লিকে):" : "Quick Business Mode Presets (1-click):"}</span>
                </div>
                <div class="setup-mode-presets-sub">
                  ${isBn
                    ? "কোন ফিচারগুলো শুরু থেকেই মেনুতে চালু থাকবে তা বেছে নিন—অপ্রয়োজনীয় মেনু লুকানো থাকবে এবং পরে সেটিংস থেকে যেকোনো সময় পরিবর্তন করা যাবে।"
                    : "Choose which extra menus start active to keep your workspace clean—you can switch or customize modules anytime in Settings."}
                </div>
              </div>
            </div>
            <div class="smp-mode-preset-grid" id="setupModePresetGrid">
              ${bizModes.map(m => {
                const isActMode = activeBizModeId === m.id;
                const isRecMode = recommendedBizMode === m.id;
                return `
                  <button type="button" class="smp-mode-preset-card ${isActMode ? "active" : ""}" data-setup-mode-id="${m.id}" aria-pressed="${isActMode ? "true" : "false"}" onclick="App.setSetupBusinessMode('${m.id}')">
                    <span class="smp-mode-preset-head">
                      <span class="smp-mode-preset-title">${esc(isBn ? m.titleBn : m.titleEn)}</span>
                      <span class="smp-mode-preset-check">✓</span>
                    </span>
                    <span class="smp-mode-preset-desc">${esc(isBn ? m.descBn : m.descEn)}</span>
                    <span class="smp-mode-preset-meta">
                      <span>${isBn ? `+${m.modules.length}টি অতিরিক্ত মডিউল` : `+${m.modules.length} extra modules`}</span>
                      ${isRecMode ? `<span class="smp-mode-preset-rec">${isBn ? "আপনার ব্যবসার জন্য প্রস্তাবিত" : "Best Match"}</span>` : ""}
                    </span>
                  </button>
                `;
              }).join("")}
            </div>
          </div>

          ${d.errorMsg ? `<div id="setupStepErrorBox" class="setup-inline-error">${icon("alertTriangle", 15)} <span>${esc(d.errorMsg)}</span></div>` : ""}

          <div class="setup-summary-strip">
            <div class="setup-summary-item">
              <div class="setup-summary-item-label">${isBn ? "মালিকের অ্যাকাউন্ট" : "Owner Account"}</div>
              <div class="setup-summary-item-val">${esc(String(d.ownerName || d.username || "admin").trim())} (${esc(snapSec)})</div>
            </div>
            <div class="setup-summary-item">
              <div class="setup-summary-item-label">${isBn ? "দোকানের নাম" : "Store Name"}</div>
              <div class="setup-summary-item-val">${esc(summaryShop)} (${esc(d.currency || "৳")})</div>
            </div>
            <div class="setup-summary-item">
              <div class="setup-summary-item-label">${isBn ? "ব্যবসা ও মডিউল মোড" : "Business & Mode"}</div>
              <div class="setup-summary-item-val">${esc(summaryPreset)} · ${esc(snapBizMode)}</div>
            </div>
            <div class="setup-summary-item">
              <div class="setup-summary-item-label">${isBn ? "থিম ও ভাষা" : "Appearance"}</div>
              <div class="setup-summary-item-val">${d.lang === "bn" ? "বাংলা" : "English"} · ${d.theme === "dark" ? (isBn ? "ডার্ক" : "Dark") : (isBn ? "লাইট" : "Light")}</div>
            </div>
          </div>
        `;
      }

      overlay.innerHTML = `
        <div class="setup-wizard-shell">
          <aside class="setup-rail">
            <div>
              <div class="setup-brand">
                <span class="setup-brand-mark">${icon("store", 18)}</span>
                <div>
                  <div class="setup-brand-name">Shop Management Pro</div>
                  <div class="setup-brand-sub">${isBn ? "প্রথমবার ইনস্টলেশন সেটআপ" : "First-Time Setup"}</div>
                </div>
              </div>
              <nav class="setup-step-list" aria-label="Setup Steps">
                ${steps.map(s => {
                  const stateCls = d.step === s.num ? "active" : (d.step > s.num ? "done" : "");
                  return `
                    <button type="button" class="setup-step-nav-item ${stateCls}" ${d.step === s.num ? 'aria-current="step"' : ""} onclick="App.setSetupStep(${s.num})">
                      <span class="setup-step-num">${d.step > s.num ? icon("check", 13) : s.num}</span>
                      <span class="setup-step-meta">
                        <div class="setup-step-title">${s.title}</div>
                        <div class="setup-step-desc">${s.desc}</div>
                      </span>
                    </button>
                  `;
                }).join("")}
              </nav>
            </div>
            <div class="setup-rail-bottom">
              <div class="setup-rail-snapshot">
                <div class="setup-rail-snapshot-kicker">${isBn ? "লাইভ সেটআপ সারসংক্ষেপ" : "Live Setup Summary"}</div>
                <div class="setup-rail-snap-row">
                  <span class="setup-rail-snap-key">${isBn ? "দোকান" : "Store"}</span>
                  <span class="setup-rail-snap-val" id="setupRailSnapStore">${esc(snapShop)} (${esc(snapCurr)})</span>
                </div>
                <div class="setup-rail-snap-row">
                  <span class="setup-rail-snap-key">${isBn ? "ব্যবসা" : "Preset"}</span>
                  <span class="setup-rail-snap-val">${esc(snapPreset)}</span>
                </div>
                <div class="setup-rail-snap-row">
                  <span class="setup-rail-snap-key">${isBn ? "মোড" : "Mode"}</span>
                  <span class="setup-rail-snap-val">${esc(snapBizMode)}</span>
                </div>
                <div class="setup-rail-snap-row">
                  <span class="setup-rail-snap-key">${isBn ? "সুরক্ষা" : "Security"}</span>
                  <span class="setup-rail-snap-val ${wantSetup2FA && d.twoFactorVerified ? "verified" : ""}">${esc(snapSec)}</span>
                </div>
              </div>
              <div class="setup-rail-foot">
                <span style="color:var(--primary); flex-shrink:0; margin-top:1px;">${icon("shield", 14)}</span>
                <span>${isBn ? "সব তথ্য আপনার ডিভাইসেই অফলাইনে সুরক্ষিত থাকে।" : "All data stays private and offline on your device."}</span>
              </div>
            </div>
          </aside>

          <div class="setup-mobile-header">
            <div class="setup-mobile-top">
              <div class="setup-brand">
                <span class="setup-brand-mark" style="width:32px; height:32px; border-radius:9px;">${icon("store", 16)}</span>
                <div>
                  <div class="setup-brand-name" style="font-size:14px;">Shop Management Pro</div>
                  <div class="setup-brand-sub" style="font-variant-numeric:tabular-nums;">${isConnectMode ? (isBn ? "চলমান সার্ভারে কানেক্ট" : "Connect to Server") : (isBn ? `ধাপ ${d.step} / ৪ · ${currentStepMeta.title}` : `Step ${d.step} of 4 · ${currentStepMeta.title}`)}</div>
                </div>
              </div>
              ${!isConnectMode && d.step > 1 ? `<button type="button" class="setup-skip-btn" onclick="App.skipFirstRunSetup()" style="padding:6px 10px; font-size:12.5px;">${isBn ? "স্কিপ" : "Skip"}</button>` : ""}
            </div>
            <div class="setup-mobile-progress-track">
              <div class="setup-mobile-progress-fill" style="width:${isConnectMode ? 100 : progressPct}%;"></div>
            </div>
          </div>

          <div class="setup-main">
            <div class="setup-top-progress" aria-hidden="true">
              <div class="setup-top-progress-fill" style="width:${isConnectMode ? 100 : progressPct}%;"></div>
            </div>
            <div class="setup-topbar">
              <div class="setup-topbar-step">
                ${isConnectMode
                  ? `<strong>${isBn ? "সরাসরি সার্ভার সংযোগ" : "Direct Server Link"}</strong>`
                  : `<span>${isBn ? `ধাপ ${d.step} / ৪` : `Step ${d.step} of 4`}</span><span aria-hidden="true">·</span><strong>${currentStepMeta.title}</strong>`
                }
              </div>
              <div class="setup-topbar-pct">${isConnectMode ? (isBn ? "QR বা URL দিয়ে সংযোগ" : "Connect via URL or QR") : (isBn ? `${progressPct}% সম্পন্ন` : `${progressPct}% complete`)}</div>
            </div>
            <div class="setup-body">${stepBodyHtml}</div>
            <div class="setup-footer">
              <div class="setup-footer-left">
                ${isConnectMode
                  ? `<button type="button" class="btn btn-outline" onclick="App.setSetupOnboardingMode('new')" ${d.connectBusy ? "disabled" : ""}>${icon("chevronLeft", 15)} <span>${isBn ? "নতুন সেটআপে ফিরুন" : "Back to New Setup"}</span></button>`
                  : (d.step > 1
                    ? `<button type="button" class="btn btn-outline" onclick="App.setSetupStep(${d.step - 1})">${icon("chevronLeft", 15)} <span>${isBn ? "পূর্ববর্তী" : "Back"}</span></button>`
                    : "")
                }
              </div>
              <div class="setup-footer-right">
                ${isConnectMode
                  ? `<button type="button" class="btn btn-primary" onclick="App.connectExistingServerFromOnboarding()" ${d.connectBusy ? "disabled" : ""}>🔗 <span>${d.connectBusy ? (isBn ? "সংযোগ পরীক্ষা হচ্ছে..." : "Connecting...") : (isBn ? "যাচাই ও কানেক্ট করুন" : "Test & Connect Server")}</span></button>`
                  : `
                    ${d.step > 1 ? `<button type="button" class="setup-skip-btn" onclick="App.skipFirstRunSetup()">${isBn ? "এখন স্কিপ করুন" : "Skip for now"}</button>` : ""}
                    ${d.step < 4
                      ? `<button type="button" class="btn btn-primary" onclick="App.setSetupStep(${d.step + 1})"><span>${isBn ? "পরবর্তী ধাপ" : "Continue"}</span> ${icon("chevronRight", 15)}</button>`
                      : `<button type="button" class="btn btn-primary" onclick="App.completeFirstRunSetup()" ${d.saving ? "disabled" : ""}>${icon("checkCircle", 16)} <span>${d.saving ? (isBn ? "সংরক্ষণ হচ্ছে..." : "Finishing...") : (isBn ? "সেটআপ সম্পন্ন করুন" : "Complete Setup")}</span></button>`
                    }
                  `
                }
              </div>
            </div>
          </div>
        </div>
      `;
    },

    // --- FONT & DISPLAY TYPOGRAPHY ENGINE (APP UI + PRINT INVOICES) ---
    getFontCatalog() {
      return {
        english: [
          { id: "Plus Jakarta Sans", shortName: "Plus Jakarta Sans", labelEn: "Plus Jakarta Sans (Default — Modern Clean)", labelBn: "Plus Jakarta Sans (ডিফল্ট — আধুনিক ও স্পষ্ট)", noteEn: "Modern clean UI", noteBn: "আধুনিক ও স্পষ্ট UI", gfont: null },
          { id: "Inter", shortName: "Inter", labelEn: "Inter (Neutral High-Legibility)", labelBn: "Inter (নিরপেক্ষ ও উচ্চ পঠনযোগ্য)", noteEn: "Crisp neutral UI", noteBn: "পরিচ্ছন্ন ও সুস্পষ্ট", gfont: null },
          { id: "Outfit", shortName: "Outfit", labelEn: "Outfit (Geometric Smart)", labelBn: "Outfit (জিওমেট্রিক ও স্মার্ট)", noteEn: "Smart geometric", noteBn: "জিওমেট্রিক স্মার্ট", gfont: null },
          { id: "DM Sans", shortName: "DM Sans", labelEn: "DM Sans (Compact Business)", labelBn: "DM Sans (কম্প্যাক্ট ব্যবসায়িক)", noteEn: "Compact & clean", noteBn: "কম্প্যাক্ট ও মসৃণ", gfont: "DM+Sans:wght@400;500;600;700" },
          { id: "Manrope", shortName: "Manrope", labelEn: "Manrope (Balanced Financial)", labelBn: "Manrope (হিসাব ও টেবিলবান্ধব)", noteEn: "Financial clarity", noteBn: "হিসাব ও সংখ্যায় স্পষ্ট", gfont: "Manrope:wght@400;500;600;700;800" },
          { id: "Poppins", shortName: "Poppins", labelEn: "Poppins (Friendly Rounded)", labelBn: "Poppins (রাউন্ডেড ও আকর্ষণীয়)", noteEn: "Friendly rounded", noteBn: "রাউন্ডেড ও বন্ধুত্বপূর্ণ", gfont: "Poppins:wght@400;500;600;700" },
          { id: "Roboto", shortName: "Roboto", labelEn: "Roboto (Classic Android & Print)", labelBn: "Roboto (ক্লাসিক প্রিন্টবান্ধব)", noteEn: "Classic & print-ready", noteBn: "ক্লাসিক ও প্রিন্টবান্ধব", gfont: "Roboto:wght@400;500;700" },
          { id: "Lora", shortName: "Lora", labelEn: "Lora (Elegant Editorial Serif)", labelBn: "Lora (এলিগ্যান্ট সেরিফ ব্র্যান্ডিং)", noteEn: "Elegant serif", noteBn: "আভিজাত্যপূর্ণ সেরিফ", gfont: "Lora:wght@400;500;600;700" },
          { id: "system", shortName: "System Default", labelEn: "System Default (100% Offline Native)", labelBn: "সিস্টেম ডিফল্ট (১০০% অফলাইন নেটিভ)", noteEn: "Zero network needed", noteBn: "সম্পূর্ণ অফলাইন ফন্ট", gfont: null }
        ],
        bengali: [
          { id: "Hind Siliguri", shortName: "Hind Siliguri", labelEn: "Hind Siliguri (Default — Modern Clean)", labelBn: "হিন্দ শিলিগুড়ি — Hind Siliguri (ডিফল্ট — আধুনিক ও স্পষ্ট)", noteEn: "Modern clean Bangla", noteBn: "আধুনিক ও পরিষ্কার", gfont: null },
          { id: "Noto Sans Bengali", shortName: "Noto Sans Bengali", labelEn: "Noto Sans Bengali (Standard Print Clarity)", labelBn: "নোটো স্যান্স বাংলা — Noto Sans Bengali (প্রিন্টে স্পষ্ট)", noteEn: "Sharp conjuncts & print", noteBn: "যুক্তবর্ণ ও প্রিন্টে সেরা", gfont: null },
          { id: "Anek Bangla", shortName: "Anek Bangla", labelEn: "Anek Bangla (Modern Geometric)", labelBn: "অনেক বাংলা — Anek Bangla (আধুনিক জিওমেট্রিক)", noteEn: "Modern geometric", noteBn: "আধুনিক জিওমেট্রিক", gfont: "Anek+Bangla:wght@400;500;600;700" },
          { id: "Baloo Da 2", shortName: "Baloo Da 2", labelEn: "Baloo Da 2 (Soft & Rounded)", labelBn: "বালু দা ২ — Baloo Da 2 (নরম ও রাউন্ডেড)", noteEn: "Friendly rounded", noteBn: "নরম ও বন্ধুত্বপূর্ণ", gfont: "Baloo+Da+2:wght@400;500;600;700" },
          { id: "Tiro Bangla", shortName: "Tiro Bangla", labelEn: "Tiro Bangla (Classic Editorial Serif)", labelBn: "তিরো বাংলা — Tiro Bangla (ক্লাসিক এডিটরিয়াল)", noteEn: "Classic Bangla serif", noteBn: "ঐতিহ্যবাহী বুক স্টাইল", gfont: "Tiro+Bangla:ital@0;1" },
          { id: "Noto Serif Bengali", shortName: "Noto Serif Bengali", labelEn: "Noto Serif Bengali (Formal Traditional)", labelBn: "নোটো সেরিফ বাংলা — Noto Serif Bengali (ফরমাল প্রিন্ট)", noteEn: "Formal invoice serif", noteBn: "ফরমাল চালান ও রসিদ", gfont: "Noto+Serif+Bengali:wght@400;500;600;700" },
          { id: "Mina", shortName: "Mina", labelEn: "Mina (Slim Minimal)", labelBn: "মিনা — Mina (স্লিম ও মিনিমাল)", noteEn: "Slim & minimal", noteBn: "স্লিম ও আধুনিক", gfont: "Mina:wght@400;700" },
          { id: "system", shortName: "System Default", labelEn: "System Default (SolaimanLipi / Kalpurush)", labelBn: "সিস্টেম ডিফল্ট (সোলাইমানলিপি / কালপুরুষ — অফলাইন)", noteEn: "Offline native Bangla", noteBn: "১০০% অফলাইন নেটিভ", gfont: null }
        ],
        scales: [
          { value: 0.85, labelEn: "Compact", labelBn: "ছোট" },
          { value: 0.93, labelEn: "Cozy", labelBn: "কম্প্যাক্ট" },
          { value: 1.0, labelEn: "Normal", labelBn: "স্বাভাবিক" },
          { value: 1.08, labelEn: "Large", labelBn: "বড়" },
          { value: 1.16, labelEn: "XL", labelBn: "খুব বড়" }
        ]
      };
    },

    ensureGoogleFontLoaded(fontId) {
      if (!fontId || fontId === "system") return;
      const cat = this.getFontCatalog();
      const entry = [...cat.english, ...cat.bengali].find(f => f.id === fontId);
      if (!entry || !entry.gfont) return;
      if (document.querySelector(`link[data-smp-font="${fontId}"]`) || document.querySelector('link[data-smp-font-catalog="1"]')) {
        return;
      }
      try {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.setAttribute("data-smp-font", fontId);
        link.href = `https://fonts.googleapis.com/css2?family=${entry.gfont}&display=swap`;
        document.head.appendChild(link);
      } catch (e) {}
    },

    preloadFontCatalogPreviews() {
      if (this._fontCatalogPreloaded) return;
      this._fontCatalogPreloaded = true;
      if (document.querySelector('link[data-smp-font-catalog="1"]')) return;
      try {
        const cat = this.getFontCatalog();
        const families = [...cat.english, ...cat.bengali]
          .map(f => f.gfont)
          .filter(Boolean);
        if (!families.length) return;
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.setAttribute("data-smp-font-catalog", "1");
        link.href = `https://fonts.googleapis.com/css2?family=${families.join("&family=")}&display=swap`;
        document.head.appendChild(link);
      } catch (e) {}
    },

    getEffectiveFontPrefs(override) {
      const cat = this.getFontCatalog();
      const validEn = new Set(cat.english.map(f => f.id));
      const validBn = new Set(cat.bengali.map(f => f.id));
      let lsPrefs = null;
      try {
        lsPrefs = JSON.parse(localStorage.getItem("smp_font_prefs") || "null");
      } catch (e) {}
      const ignoreLive = Boolean(override && override._ignoreLive);
      const cleanOverride = override ? Object.assign({}, override) : {};
      delete cleanOverride._ignoreLive;
      const src = Object.assign(
        {},
        lsPrefs || {},
        this.settings || {},
        ignoreLive ? {} : (this._liveFontPrefs || {}),
        cleanOverride
      );
      const englishFont = validEn.has(src.englishFont) ? src.englishFont : "Plus Jakarta Sans";
      const bengaliFont = validBn.has(src.bengaliFont) ? src.bengaliFont : "Hind Siliguri";
      let fontScale = parseFloat(src.fontScale);
      if (!isFinite(fontScale) || fontScale < 0.85 || fontScale > 1.25) fontScale = 1.0;
      return { englishFont, bengaliFont, fontScale };
    },

    getEffectiveFontStack(forPrint = false, override = null) {
      const prefs = this.getEffectiveFontPrefs(override);
      const enCss = prefs.englishFont === "system"
        ? (prefs.bengaliFont === "system"
          ? 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto'
          : '"Segoe UI", "Helvetica Neue", Arial, Roboto')
        : `'${prefs.englishFont.replace(/'/g, "")}'`;
      const bnCss = prefs.bengaliFont === "system"
        ? "'SolaimanLipi', 'Kalpurush', 'Noto Sans Bengali'"
        : `'${prefs.bengaliFont.replace(/'/g, "")}'`;
      if (forPrint) {
        return `${enCss}, ${bnCss}, 'SolaimanLipi', 'Kalpurush', 'Noto Sans Bengali', system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      }
      return `${enCss}, ${bnCss}, 'Noto Sans Bengali', system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    },

    getPrintFontLinksHtml() {
      const prefs = this.getEffectiveFontPrefs();
      const cat = this.getFontCatalog();
      const baseFamilies = {
        "Plus Jakarta Sans": "Plus+Jakarta+Sans:wght@400;500;600;700;800",
        "Inter": "Inter:wght@400;500;600;700;800",
        "Outfit": "Outfit:wght@400;500;600;700;800",
        "Hind Siliguri": "Hind+Siliguri:wght@400;500;600;700",
        "Noto Sans Bengali": "Noto+Sans+Bengali:wght@400;500;600;700"
      };
      const families = [];
      [prefs.englishFont, prefs.bengaliFont].forEach(fid => {
        if (!fid || fid === "system") return;
        const entry = [...cat.english, ...cat.bengali].find(f => f.id === fid);
        const famStr = (entry && entry.gfont) ? entry.gfont : baseFamilies[fid];
        if (famStr && !families.includes(famStr)) families.push(famStr);
      });
      if (!families.length) return "";
      return `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=${families.join("&family=")}&display=swap" rel="stylesheet">`;
    },

    applyFontSettings(prefs = {}, options = {}) {
      const resolved = this.getEffectiveFontPrefs(Object.assign({ _ignoreLive: options.persistLocal !== false }, prefs));
      this.ensureGoogleFontLoaded(resolved.englishFont);
      this.ensureGoogleFontLoaded(resolved.bengaliFont);
      const enCss = resolved.englishFont === "system"
        ? (resolved.bengaliFont === "system"
          ? 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto'
          : '"Segoe UI", "Helvetica Neue", Arial, Roboto')
        : `'${resolved.englishFont.replace(/'/g, "")}'`;
      const bnCss = resolved.bengaliFont === "system"
        ? "'SolaimanLipi', 'Kalpurush', 'Noto Sans Bengali'"
        : `'${resolved.bengaliFont.replace(/'/g, "")}'`;
      const uiStack = this.getEffectiveFontStack(false, resolved);
      const printStack = this.getEffectiveFontStack(true, resolved);
      const root = document.documentElement;
      root.style.setProperty("--font-en", enCss);
      root.style.setProperty("--font-bn", bnCss);
      root.style.setProperty("--font-scale", String(resolved.fontScale));
      root.style.setProperty("--font-family", uiStack);
      root.style.setProperty("--font-print-family", printStack);
      this._liveFontPrefs = resolved;
      if (options.persistLocal !== false) {
        this._hasUnsavedFontPreview = false;
        try {
          localStorage.setItem("smp_font_prefs", JSON.stringify(resolved));
        } catch (e) {}
      }
      return resolved;
    },

    previewFontSettings(partial = {}) {
      const curEn = document.getElementById("settingEnglishFont")?.value || this._liveFontPrefs?.englishFont || this.settings?.englishFont;
      const curBn = document.getElementById("settingBengaliFont")?.value || this._liveFontPrefs?.bengaliFont || this.settings?.bengaliFont;
      const curSc = parseFloat(document.getElementById("settingFontScale")?.value || this._liveFontPrefs?.fontScale || this.settings?.fontScale || 1);
      const next = this.applyFontSettings({
        englishFont: partial.englishFont !== undefined ? partial.englishFont : curEn,
        bengaliFont: partial.bengaliFont !== undefined ? partial.bengaliFont : curBn,
        fontScale: partial.fontScale !== undefined ? partial.fontScale : curSc
      }, { persistLocal: false });

      const saved = this.getEffectiveFontPrefs({ _ignoreLive: true });
      const savedAccent = typeof this.getEffectiveAccentTheme === "function" ? this.getEffectiveAccentTheme({ _ignoreLive: true }) : "blue";
      const liveAccent = typeof this.getEffectiveAccentTheme === "function" ? this.getEffectiveAccentTheme() : "blue";
      this._hasUnsavedFontPreview = (
        next.englishFont !== saved.englishFont ||
        next.bengaliFont !== saved.bengaliFont ||
        Math.abs(next.fontScale - saved.fontScale) > 0.005 ||
        liveAccent !== savedAccent
      );

      const enSel = document.getElementById("settingEnglishFont");
      const bnSel = document.getElementById("settingBengaliFont");
      const scInp = document.getElementById("settingFontScale");
      if (enSel) enSel.value = next.englishFont;
      if (bnSel) bnSel.value = next.bengaliFont;
      if (scInp) scInp.value = String(next.fontScale);

      document.querySelectorAll('#englishFontCardGrid .smp-font-card').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-font-id') === next.englishFont);
      });
      document.querySelectorAll('#bengaliFontCardGrid .smp-font-card').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-font-id') === next.bengaliFont);
      });
      document.querySelectorAll('#fontScaleBtnGroup .smp-scale-btn').forEach(btn => {
        const val = parseFloat(btn.getAttribute('data-scale-val'));
        btn.classList.toggle('active', isFinite(val) && Math.abs(val - next.fontScale) < 0.02);
      });

      this.updateFontPreviewUI(next);
    },

    updateFontPreviewUI(prefsOverride) {
      const p = prefsOverride || this._liveFontPrefs || this.getEffectiveFontPrefs();
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const enDisp = p.englishFont === "system" ? (isBn ? "সিস্টেম ডিফল্ট" : "System Default") : p.englishFont;
      const bnDisp = p.bengaliFont === "system" ? (isBn ? "সিস্টেম ডিফল্ট" : "System Default") : p.bengaliFont;
      const pctStr = `${Math.round(p.fontScale * 100)}%`;
      const curAccentId = typeof this.getEffectiveAccentTheme === "function" ? this.getEffectiveAccentTheme() : "blue";
      const accentEntry = (typeof this.getAccentThemeCatalog === "function" ? this.getAccentThemeCatalog() : []).find(a => a.id === curAccentId) || { nameEn: "Ocean Blue", nameBn: "ওশান ব্লু" };
      const accentDisp = isBn ? accentEntry.nameBn : accentEntry.nameEn;

      const enLbl = document.getElementById("fontActiveEnLabel");
      const bnLbl = document.getElementById("fontActiveBnLabel");
      const scLbl = document.getElementById("fontActiveScaleLabel");
      const acLbl = document.getElementById("fontActiveAccentLabel");
      if (enLbl) enLbl.textContent = enDisp;
      if (bnLbl) bnLbl.textContent = bnDisp;
      if (scLbl) scLbl.textContent = pctStr;
      if (acLbl) acLbl.textContent = accentDisp;

      const statusBadge = document.getElementById("fontSaveStatusBadge");
      if (statusBadge) {
        if (this._hasUnsavedFontPreview) {
          statusBadge.className = "smp-font-status-pill unsaved";
          statusBadge.textContent = isBn ? "● অসংরক্ষিত প্রিভিউ — সেভ করুন" : "● Unsaved preview — Save";
        } else {
          statusBadge.className = "smp-font-status-pill saved";
          statusBadge.textContent = isBn ? "✓ সংরক্ষিত" : "✓ Saved";
        }
      }

      const metaLine = document.getElementById("fontPreviewMetaLine");
      if (metaLine) {
        metaLine.innerHTML = `
          <span>EN: <strong style="color:var(--text-main);">${escapeHtml(p.englishFont === "system" ? "System" : p.englishFont)}</strong></span>
          <span>BN: <strong style="color:var(--text-main);">${escapeHtml(p.bengaliFont === "system" ? "System" : p.bengaliFont)}</strong></span>
          <span>Scale: <strong style="color:var(--primary);">${pctStr}</strong></span>
          <span>Theme: <strong style="color:var(--primary);">${escapeHtml(accentEntry.nameEn)}</strong></span>
        `;
      }
    },

    async saveFontSettings() {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const curEn = document.getElementById("settingEnglishFont")?.value || this._liveFontPrefs?.englishFont || this.settings?.englishFont;
      const curBn = document.getElementById("settingBengaliFont")?.value || this._liveFontPrefs?.bengaliFont || this.settings?.bengaliFont;
      const curSc = parseFloat(document.getElementById("settingFontScale")?.value || this._liveFontPrefs?.fontScale || this.settings?.fontScale || 1);
      const curAccent = document.getElementById("settingAccentTheme")?.value || this._liveAccentTheme || this.settings?.accentTheme || "blue";
      const resolvedAccent = typeof this.applyAccentTheme === "function"
        ? this.applyAccentTheme(curAccent, { persistLocal: true })
        : curAccent;
      const resolved = this.applyFontSettings({
        englishFont: curEn,
        bengaliFont: curBn,
        fontScale: curSc
      }, { persistLocal: true });

      this.settings = Object.assign(this.settings || {}, {
        englishFont: resolved.englishFont,
        bengaliFont: resolved.bengaliFont,
        fontScale: resolved.fontScale,
        accentTheme: resolvedAccent
      });
      await dbPut("settings", { id: "app_settings", ...this.settings });
      this.updateFontPreviewUI(resolved);
      await logAudit("Display & Theme Updated", "System", `Theme: ${resolvedAccent}, EN: ${resolved.englishFont}, BN: ${resolved.bengaliFont}, Scale: ${Math.round(resolved.fontScale * 100)}%`);
      showToast(
        isBn ? "থিম, ফন্ট ও ডিসপ্লে সেটিংস সফলভাবে সংরক্ষিত হয়েছে" : "Theme, Font & Display settings saved successfully",
        "success"
      );
    },

    revertUnsavedFontPreview() {
      if (!this._hasUnsavedFontPreview) return;
      const saved = this.getEffectiveFontPrefs({ _ignoreLive: true });
      const savedAccent = typeof this.getEffectiveAccentTheme === "function" ? this.getEffectiveAccentTheme({ _ignoreLive: true }) : "blue";
      if (typeof this.applyAccentTheme === "function") {
        this.applyAccentTheme(savedAccent, { persistLocal: true });
      }
      this.applyFontSettings(saved, { persistLocal: true });
    },

    resetFontSettings() {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      if (typeof this.previewAccentTheme === "function") {
        this.previewAccentTheme("blue");
      }
      this.previewFontSettings({
        englishFont: "Plus Jakarta Sans",
        bengaliFont: "Hind Siliguri",
        fontScale: 1.0
      });
      showToast(
        isBn ? "ডিফল্ট থিম, ফন্ট ও সাইজ (১০০%) রিসেট হয়েছে — স্থায়ী করতে সেভ করুন।" : "Reset to default theme, fonts & 100% scale — click Save to persist.",
        "info"
      );
    },

    toggleLanguage() {
      const cur = (window.App && window.App.currentLang) || this.currentLang || (typeof getAppLang === "function" ? getAppLang() : "en");
      const nextLang = (cur === "bn") ? "en" : "bn";
      this.setLanguage(nextLang);
    },

    setLanguage(lang) {
      const targetLang = (lang === "bn") ? "bn" : "en";
      this.currentLang = targetLang;
      if (window.App) {
        window.App.currentLang = targetLang;
        window.App._activePrintRenderLang = null;
        if (window.App.printPreviewState && window.App.printPreviewState.options) {
          window.App.printPreviewState.options.printLanguage = targetLang;
        }
      }
      try {
        localStorage.setItem("smp_lang", targetLang);
      } catch(e) {}
      document.documentElement.lang = targetLang;
      const langDisplay = document.getElementById("langDisplay");
      if (langDisplay) langDisplay.textContent = targetLang === "bn" ? "BN" : "EN";
      if (typeof updateLanguageUI === "function") {
        updateLanguageUI();
      }
      if (typeof this.syncDesktopSidebarLanguage === "function") {
        this.syncDesktopSidebarLanguage(targetLang === "bn");
      }
      if (this.currentView) {
        this.navigate(this.currentView, false, true);
      }
      if (typeof showToast === "function") {
        showToast(targetLang === "bn" ? "ভাষা পরিবর্তন সম্পন্ন: বাংলা 🇧🇩" : "Language changed: English 🇬🇧", "success");
      }
    },

    scrollNav(direction) {
      const nav = document.getElementById("desktopAppNav");
      if (!nav) return;
      const scrollAmt = 260;
      nav.scrollBy({ left: direction === "left" ? -scrollAmt : scrollAmt, behavior: "smooth" });
      setTimeout(() => this.updateNavScrollButtons(), 320);
    },
    updateNavScrollButtons() {
      const nav = document.getElementById("desktopAppNav");
      const leftBtn = document.getElementById("navScrollLeftBtn");
      const rightBtn = document.getElementById("navScrollRightBtn");
      if (!nav || !leftBtn || !rightBtn) return;

      const hasOverflow = nav.scrollWidth > nav.clientWidth + 5;
      if (!hasOverflow) {
        leftBtn.style.display = "none";
        rightBtn.style.display = "none";
        return;
      }

      leftBtn.style.display = nav.scrollLeft > 10 ? "flex" : "none";
      rightBtn.style.display = (nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 10) ? "flex" : "none";
    },

    // View Navigation Router with Universal History Stack and Silent Live Refresh support
    async navigate(view, addToHistory = true, isOverrideAllowed = false, navOptions = {}) {
      let opts = navOptions;
      let historyFlag = addToHistory;
      let overrideFlag = isOverrideAllowed;
      if (typeof addToHistory === "object" && addToHistory !== null) {
        opts = addToHistory;
        historyFlag = opts.addToHistory !== false;
        overrideFlag = Boolean(opts.isOverrideAllowed);
      }
      const setupOverlay = document.getElementById("firstRunSetupOverlay");
      const isSetupVisible = Boolean(setupOverlay && setupOverlay.style.display && setupOverlay.style.display !== "none");
      if (this._initialized && !isSetupVisible && (!this.currentUser || this.isLocked)) {
        await this.lockAppNow();
        return;
      }
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const viewTitleMapBn = {
        sales: "POS ও বিক্রয় মেমো",
        pos: "POS ও বিক্রয় মেমো",
        sales_returns: "বিক্রয় ফেরত তালিকা",
        products: "পণ্য তালিকা ও স্টক",
        stock_history: "স্টক হিস্ট্রি ও ট্র্যাকিং",
        purchases: "ক্রয় চালান ও মহাজন হিসাব",
        purchase_returns: "ক্রয় ফেরত চালান",
        customers: "কাস্টমার অ্যাকাউন্ট ও খতিয়ান",
        suppliers: "মহাজন তালিকা ও অ্যাকাউন্ট",
        due: "বাকি খাতা (Due Ledger)",
        cash_closing: "দৈনিক ক্যাশ ক্লোজিং",
        cash_ledger: "ক্যাশ খতিয়ান ও রোকড় বই",
        cash_book: "ক্যাশ খতিয়ান ও রোকড় বই",
        bank_ledger: "ব্যাংক খতিয়ান ও ওয়ালেট",
        banking: "ব্যাংক খতিয়ান ও হিসাব",
        reports: "ব্যবসায়িক রিপোর্ট প্যানেল",
        vat_ledger: "ভ্যাট ও ট্যাক্স লেজার",
        inventory_valuation: "স্টক মূল্যায়ন রিপোর্ট",
        expiry: "মেয়াদ উত্তীর্ণ অ্যালার্ট",
        expenses: "খরচের খাতা",
        income: "অন্যান্য আয়ের হিসাব",
        invoices: "সকল বিক্রয় ইনভয়েস",
        capital: "মূলধন ও উত্তোলন",
        batches: "ব্যাচ ও মেয়াদ ব্যবস্থাপনা",
        recurring: "রিপিটিং চার্জ ও বিল",
        categories: "পণ্য ক্যাটাগরি প্যানেল",
        units: "পণ্য একক (Units) প্যানেল",
        barcode: "বারকোড ও প্রাইস ট্যাগ স্টুডিও",
        backup: "ব্যাকআপ ও ক্লাউড সিঙ্ক",
        security: "সিকিউরিটি ও স্টাফ পারমিশন",
        settings: "দোকানের মূল সেটিংস",
        recycle_bin: "স্মার্ট রিসাইকেল বিন",
        audit: "সিস্টেম অডিট ও হেলথ চেক",
        staff_payroll: "স্টাফ বেতন, হাজিরা ও অগ্রিম",
        quotations: "প্রাইস কোটেশন ও এস্টিমেট",
        purchase_orders: "ক্রয় অর্ডার / চাহিদাপত্র (PO)",
        stock_audit: "ফিজিক্যাল স্টক অডিট ও মিলকরণ",
        emi_ledger: "কিস্তি (EMI) খাতা",
        deliveries: "ডেলিভারি ও কুরিয়ার ট্র্যাকিং",
        warranty_center: "ওয়ারেন্টি, সার্ভিসিং ও ক্লেইম সেন্টার",
        warranty_lookup: "ওয়ারেন্টি, সার্ভিসিং ও ক্লেইম সেন্টার",
        damage_register: "ড্যামেজ ও নষ্ট পণ্য রাইট-অফ খাতা",
        damage_writeoff: "ড্যামেজ ও নষ্ট পণ্য রাইট-অফ খাতা",
        cheque_register: "চেক ও ব্যাংক ক্লিয়ারিং খাতা (PDC)",
        smart_reorder: "স্মার্ট রি-অর্ডার ও বাজারের ফর্দ",
        loyalty_center: "লয়্যালটি পয়েন্ট, মেম্বারশিপ ও কুপন",
        loyalty_credit: "লয়্যালটি পয়েন্ট, মেম্বারশিপ ও কুপন",
        fixed_assets: "ফিক্সড অ্যাসেট ও স্থায়ী সম্পদ খাতা",
        help: "ইউজার ম্যানুয়াল ও গাইড",
        more: "আরও ফিচার"
      };
      const viewTitleMapEn = {
        sales: "POS & Sales Register",
        pos: "POS & Sales Register",
        sales_returns: "Sales Returns List",
        products: "Product Catalog & Stock",
        stock_history: "Stock History & Tracking",
        purchases: "Purchase Orders & Supplier Accounts",
        purchase_returns: "Purchase Returns List",
        customers: "Customer Accounts & Ledger",
        suppliers: "Supplier Accounts & Ledger",
        due: "Due Ledger Book",
        cash_closing: "Daily Cash Closing",
        cash_ledger: "Cash Ledger & Register",
        cash_book: "Cash Ledger & Register",
        bank_ledger: "Bank & Digital Wallets Ledger",
        banking: "Banking & Accounts Ledger",
        reports: "Business Reports Panel",
        vat_ledger: "VAT & Tax Ledger",
        inventory_valuation: "Inventory Valuation Report",
        expiry: "Expiry Alerts & Tracking",
        expenses: "Expense Register",
        income: "Other Income Accounts",
        invoices: "All Sales Invoices",
        capital: "Capital & Drawings",
        batches: "Batch & Expiry Management",
        recurring: "Recurring Bills & Charges",
        categories: "Product Category Management",
        units: "Product Units Management",
        barcode: "Barcode & Price Label Studio",
        backup: "Backup & Cloud Sync",
        security: "Security & Staff Permissions",
        settings: "Shop Configuration & Settings",
        recycle_bin: "Smart Recycle Bin",
        audit: "International System Audit & Compliance",
        staff_payroll: "Staff Payroll, Attendance & Advances",
        quotations: "Quotations & Price Estimates",
        purchase_orders: "Supplier Purchase Orders (PO)",
        stock_audit: "Physical Stock Audit & Reconciliation",
        emi_ledger: "EMI Installment Ledger",
        deliveries: "Delivery & Courier Tracking",
        warranty_center: "Warranty, Service & RMA Center",
        warranty_lookup: "Warranty, Service & RMA Center",
        damage_register: "Damage & Write-Off Register",
        damage_writeoff: "Damage & Write-Off Register",
        cheque_register: "Cheque & PDC Clearing Register",
        smart_reorder: "Smart Reorder & Procurement Board",
        loyalty_center: "Loyalty, Membership & Coupons",
        loyalty_credit: "Loyalty, Membership & Coupons",
        fixed_assets: "Fixed Assets & Depreciation",
        help: "User Manual & Guide",
        more: "More Features"
      };

      if (typeof this.isModuleEnabled === "function" && !this.isModuleEnabled(view)) {
        const vTitle = isBn ? (viewTitleMapBn[view] || view) : (viewTitleMapEn[view] || view);
        showToast(
          isBn
            ? `'${vTitle}' মডিউলটি বর্তমানে বন্ধ আছে — Settings > Modules থেকে চালু করুন`
            : `'${vTitle}' module is currently turned off — enable it in Settings > Modules`,
          "warning",
          3200
        );
        if (!this.currentView) {
          return this.navigate("dashboard", false, true);
        }
        return;
      }

      const permKey = this.getViewPermKey ? this.getViewPermKey(view) : null;
      if (permKey && !overrideFlag && !this.hasPermission(permKey)) {
        const vTitle = isBn ? (viewTitleMapBn[view] || view) : (viewTitleMapEn[view] || view);
        this.guardAction(permKey, isBn ? `'${vTitle}' মডিউলে প্রবেশ` : `Access '${vTitle}'`, () => {
          this.navigate(view, historyFlag, true, opts);
        });
        return;
      }

      // Protect sensitive views with security PIN if configured
      if (isPinActive()) {
        if (view === "reports" || view === "inventory_valuation" || view === "capital") {
          if (this.currentView !== "reports" && this.currentView !== "inventory_valuation" && this.currentView !== "capital") {
            if (typeof isSecurityScopeEnabled === "function" && isSecurityScopeEnabled("reports")) {
              const pinOk = await window.App.requestPinUnlock(
                "ব্যবসায়িক রিপোর্ট নিরাপত্তা",
                "সংবেদনশীল ব্যবসায়িক রিপোর্ট ও লাভ-ক্ষতির খতিয়ান দেখার জন্য আপনার নিরাপত্তা পাসওয়ার্ড দিন:"
              );
              if (!pinOk) {
                const prev = this.currentView || "dashboard";
                // Update active states of the menus to match prev
                setTimeout(() => { this.navigate(prev, false); }, 50);
                return;
              }
            }
          }
        } else if (view === "cash_closing") {
          if (this.currentView !== "cash_closing") {
            if (typeof isSecurityScopeEnabled === "function" && isSecurityScopeEnabled("cash_closing")) {
              const pinOk = await window.App.requestPinUnlock(
                "ক্যাশ ক্লোজিং নিরাপত্তা",
                "ক্যাশ ক্লোজিং এবং দিনের হিসাব বন্ধ করার মডিউলে প্রবেশের জন্য আপনার নিরাপত্তা পাসওয়ার্ড দিন:"
              );
              if (!pinOk) {
                const prev = this.currentView || "dashboard";
                setTimeout(() => { this.navigate(prev, false); }, 50);
                return;
              }
            }
          }
        } else if (view === "settings" || view === "security") {
          if (this.currentView !== "settings" && this.currentView !== "security") {
            if (typeof isSecurityScopeEnabled === "function" && isSecurityScopeEnabled("settings")) {
              const isBn = this.currentLang === "bn";
              const secType = typeof getSecurityType === "function" ? getSecurityType() : "pin4";
              const typeName = secType === 'pin6' ? (isBn ? '৬-সংখ্যার পিন' : '6-digit PIN') : secType === 'pattern' ? (isBn ? 'প্যাটার্ন' : 'pattern') : secType === 'password' ? (isBn ? 'পাসওয়ার্ড' : 'password') : (isBn ? '৪-সংখ্যার পিন' : '4-digit PIN');
              const pinOk = await window.App.requestPinUnlock(
                isBn ? "সিকিউরিটি ও সেটিংস নিরাপত্তা" : "Security Access Authorization",
                isBn ? `সিকিউরিটি ও সেটিংস কন্ট্রোল প্যানেলে প্রবেশের জন্য আপনার ${typeName} দিন:` : `Enter your ${typeName} to access security controls & settings:`
              );
              if (!pinOk) {
                const prev = this.currentView || "dashboard";
                setTimeout(() => { this.navigate(prev, false); }, 50);
                return;
              }
            }
          }
        }
      }

      // Revert unsaved Font & Display live preview if leaving Settings without saving
      if (this.currentView === "settings" && view !== "settings" && this._hasUnsavedFontPreview && typeof this.revertUnsavedFontPreview === "function") {
        this.revertUnsavedFontPreview();
      }

      // Universal History Stack Management
      if (historyFlag !== false && !opts?.silent && !this.isNavigatingBack && this.currentView && this.currentView !== view) {
        if (!Array.isArray(this.navHistory)) this.navHistory = [];
        if (this.navHistory[this.navHistory.length - 1] !== this.currentView) {
          this.navHistory.push(this.currentView);
          if (this.navHistory.length > 30) this.navHistory.shift();
        }
        try {
          if (window.location.hash !== '#' + view) {
            window.history.pushState({ view: view, smpNav: true }, '', '#' + view);
          }
        } catch (e) {}
      } else if (!this.isNavigatingBack && !opts?.silent) {
        try {
          window.history.replaceState({ view: view, smpNav: true }, '', '#' + view);
        } catch (e) {}
      }

      this.currentView = view;

      // Update desktop nav
      document.querySelectorAll(".nav-item").forEach(el => el.classList.remove("active"));
      const navMap = {
        dashboard: "navDashboard",
        sales: "navSales",
        sales_returns: "navSalesReturns",
        products: "navProducts",
        stock_history: "navStockHistory",
        purchases: "navPurchases",
        purchase_returns: "navPurchaseReturns",
        customers: "navCustomers",
        suppliers: "navSuppliers",
        due: "navDue",
        cash_closing: "navCashClosing",
        cash_ledger: "navCashLedger",
        bank_ledger: "navBankLedger",
        reports: "navReports",
        emi_ledger: "navEmiLedger",
        deliveries: "navDeliveries",
        smart_reorder: "navSmartReorder",
        warranty_center: "navWarrantyCenter",
        warranty_lookup: "navWarrantyCenter",
        damage_register: "navDamageRegister",
        damage_writeoff: "navDamageRegister",
        cheque_register: "navChequeRegister",
        loyalty_center: "navLoyaltyCenter",
        loyalty_credit: "navLoyaltyCenter",
        fixed_assets: "navFixedAssets",
        more: "navMore"
      };
      const activeNavId = navMap[view];
      if (activeNavId) {
        const activeNav = document.getElementById(activeNavId);
        if (activeNav) {
          activeNav.classList.add("active");
          try {
            activeNav.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
          } catch (e) {}
        }
      }
      const pinnedMoreBtn = document.getElementById("navPinnedMoreBtn");
      if (pinnedMoreBtn) {
        if (view === "more") {
          pinnedMoreBtn.classList.add("active");
        } else {
          pinnedMoreBtn.classList.remove("active");
        }
      }

      if (this.updateNavScrollButtons) {
        setTimeout(() => this.updateNavScrollButtons(), 350);
      }

      // Update mobile nav
      document.querySelectorAll(".mobile-nav-item").forEach(el => el.classList.remove("active"));
      const mobNavMap = {
        dashboard: "mobNavDashboard",
        sales: "mobNavSales",
        products: "mobNavProducts",
        due: "mobNavDue",
      };
      const activeMobId = mobNavMap[view];
      if (activeMobId) {
        const activeMob = document.getElementById(activeMobId);
        if (activeMob) activeMob.classList.add("active");
      }

      const isSilent = Boolean(opts && (opts.silent || opts.isSilent));

      const container = document.getElementById("viewContainer");
      if (!container) return;

      // Preserve scroll coordinates and focused inputs before rendering if silent
      const prevWindowScrollX = window.scrollX;
      const prevWindowScrollY = window.scrollY;
      const prevContainerScroll = container.scrollTop;
      const activeEl = document.activeElement;
      const activeElId = (activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA" || activeEl.tagName === "SELECT")) ? activeEl.id : null;
      const selStart = (activeEl && typeof activeEl.selectionStart === "number") ? activeEl.selectionStart : null;
      const selEnd = (activeEl && typeof activeEl.selectionEnd === "number") ? activeEl.selectionEnd : null;

      if (!isSilent) {
        container.innerHTML = `<div class="empty-state"><div class="smp-inline-spinner" style="margin-bottom:8px;" aria-hidden="true"></div><p>${_txt("Loading...", "লোড হচ্ছে...")}</p></div>`;
        if (typeof this.setLoading === "function") this.setLoading(true);
        window.scrollTo(0, 0);
      }

      const _VIEW_MODULE_SCRIPTS = {
        renderDashboard: "/js/03-views-sales-inventory.js?v=25",
        renderSalesPOS: "/js/03-views-sales-inventory.js?v=25",
        renderProducts: "/js/03-views-sales-inventory.js?v=25",
        renderStockHistory: "/js/03-views-sales-inventory.js?v=25",
        renderPurchases: "/js/03-views-sales-inventory.js?v=25",
        renderCustomers: "/js/03-views-sales-inventory.js?v=25",
        renderSuppliers: "/js/03-views-sales-inventory.js?v=25",
        renderDueManagement: "/js/04-views-parties-cash.js?v=25",
        renderBankLedger: "/js/04-views-parties-cash.js?v=25",
        renderCashClosing: "/js/04-views-parties-cash.js?v=25",
        renderReports: "/js/05-views-reports-ledgers.js?v=25",
        renderVatLedger: "/js/05-views-reports-ledgers.js?v=25",
        renderCashLedger: "/js/05-views-reports-ledgers.js?v=25",
        renderInventoryValuation: "/js/05-views-reports-ledgers.js?v=25",
        renderExpiryManagement: "/js/05-views-reports-ledgers.js?v=25",
        renderExpenses: "/js/06-views-finance-tools.js?v=25",
        renderIncome: "/js/06-views-finance-tools.js?v=25",
        renderInvoices: "/js/06-views-finance-tools.js?v=25",
        renderBarcodeTools: "/js/06-views-finance-tools.js?v=25",
        renderCategories: "/js/06-views-finance-tools.js?v=25",
        renderBackupRestore: "/js/07-views-admin-misc.js?v=25",
        renderSettings: "/js/07-views-admin-misc.js?v=25",
        renderSecurity: "/js/07-views-admin-misc.js?v=25",
        renderMoreMenu: "/js/07-views-admin-misc.js?v=25",
        renderHelpCenter: "/js/07-views-admin-misc.js?v=25",
        renderSalesReturns: "/js/07-views-admin-misc.js?v=25",
        renderPurchaseReturns: "/js/07-views-admin-misc.js?v=25",
        renderCapitalManagement: "/js/07-views-admin-misc.js?v=25",
        renderBatchManagement: "/js/07-views-admin-misc.js?v=25",
        renderRecurringTransactions: "/js/07-views-admin-misc.js?v=25",
        renderRecycleBin: "/js/07-views-admin-misc.js?v=25",
        renderSystemAuditCenter: "/js/09-app-security-print-audit.js?v=25"
      };
      const _ensureViewFn = async (fnName) => {
        if (typeof window[fnName] === "function") return window[fnName];
        const src = _VIEW_MODULE_SCRIPTS[fnName];
        if (src) {
          await new Promise((resolve, reject) => {
            const s = document.createElement("script");
            s.src = src + "&retry=" + Date.now();
            s.onload = () => resolve();
            s.onerror = () => reject(new Error("Failed to load module script: " + src));
            document.body.appendChild(s);
          });
        }
        if (typeof window[fnName] !== "function") {
          throw new ReferenceError(fnName + " is not defined");
        }
        return window[fnName];
      };

      try {
        switch (view) {
          case "dashboard":
            await (await _ensureViewFn("renderDashboard"))(container);
            break;
          case "sales":
          case "pos":
            await (await _ensureViewFn("renderSalesPOS"))(container);
            break;
          case "products":
            await (await _ensureViewFn("renderProducts"))(container);
            break;
          case "stock_history":
            await (await _ensureViewFn("renderStockHistory"))(container);
            break;
          case "purchases":
            await (await _ensureViewFn("renderPurchases"))(container);
            break;
          case "customers":
            await (await _ensureViewFn("renderCustomers"))(container);
            break;
          case "suppliers":
            await (await _ensureViewFn("renderSuppliers"))(container);
            break;
          case "due":
            await (await _ensureViewFn("renderDueManagement"))(container);
            break;
          case "bank_ledger":
          case "banking":
            await (await _ensureViewFn("renderBankLedger"))(container);
            break;
          case "cash_closing":
            await (await _ensureViewFn("renderCashClosing"))(container);
            break;
          case "cash_ledger":
          case "cash_book":
            await (await _ensureViewFn("renderCashLedger"))(container);
            break;
          case "reports":
            await (await _ensureViewFn("renderReports"))(container);
            break;
          case "vat_ledger":
            await (await _ensureViewFn("renderVatLedger"))(container);
            break;
          case "inventory_valuation":
            await (await _ensureViewFn("renderInventoryValuation"))(container);
            break;
          case "expiry":
            await (await _ensureViewFn("renderExpiryManagement"))(container);
            break;
          case "expenses":
            await (await _ensureViewFn("renderExpenses"))(container);
            break;
          case "income":
            await (await _ensureViewFn("renderIncome"))(container);
            break;
          case "invoices":
            await (await _ensureViewFn("renderInvoices"))(container);
            break;
          case "sales_returns":
            await (await _ensureViewFn("renderSalesReturns"))(container);
            break;
          case "purchase_returns":
            await (await _ensureViewFn("renderPurchaseReturns"))(container);
            break;
          case "capital":
            await (await _ensureViewFn("renderCapitalManagement"))(container);
            break;
          case "batches":
            await (await _ensureViewFn("renderBatchManagement"))(container);
            break;
          case "recurring_transactions":
          case "recurring":
            await (await _ensureViewFn("renderRecurringTransactions"))(container);
            break;
          case "barcode":
            await (await _ensureViewFn("renderBarcodeTools"))(container);
            break;
          case "categories":
            await (await _ensureViewFn("renderCategories"))(container);
            break;
          case "units":
            this.categoryTab = "unit";
            this.currentView = "categories";
            await (await _ensureViewFn("renderCategories"))(container);
            break;
          case "backup":
          case "backup_restore":
          case "data_hub":
            await (await _ensureViewFn("renderBackupRestore"))(container);
            break;
          case "recycle_bin":
          case "recyclebin":
            await (await _ensureViewFn("renderRecycleBin"))(container);
            break;
          case "settings":
            await (await _ensureViewFn("renderSettings"))(container);
            break;
          case "security":
            await (await _ensureViewFn("renderSecurity"))(container);
            break;
          case "emi_ledger":
            await this.renderEmiLedgerView(container);
            break;
          case "deliveries":
            await this.renderDeliveriesView(container);
            break;
          case "staff":
          case "staff_payroll":
            await this.renderStaffPayrollView(container);
            break;
          case "quotations":
            await this.renderQuotationsView(container);
            break;
          case "purchase_orders":
            await this.renderPurchaseOrdersView(container);
            break;
          case "stock_audit":
            await this.renderStockAuditView(container);
            break;
          case "smart_reorder":
            await this.renderSmartReorderView(container);
            break;
          case "warranty_center":
          case "warranty_lookup":
            await this.renderWarrantyCenterView(container);
            break;
          case "damage_register":
          case "damage_writeoff":
            await this.renderDamageRegisterView(container);
            break;
          case "cheque_register":
            await this.renderChequeRegisterView(container);
            break;
          case "loyalty_center":
          case "loyalty_credit":
            await this.renderLoyaltyCenterView(container);
            break;
          case "fixed_assets":
            await this.renderFixedAssetsView(container);
            break;
          case "thermal_printer":
            await (await _ensureViewFn("renderSettings"))(container);
            this.openThermalPrinterModal();
            break;
          case "more":
            await (await _ensureViewFn("renderMoreMenu"))(container);
            this.openLeftDrawer();
            break;
          case "developer":
          case "developer_info":
            await (await _ensureViewFn("renderMoreMenu"))(container);
            this.openDeveloperInfoModal();
            break;
          case "help":
          case "user_manual":
            await (await _ensureViewFn("renderHelpCenter"))(container);
            break;
          case "audit":
          case "compliance":
            await (await _ensureViewFn("renderSystemAuditCenter"))(container);
            break;
          default:
            await (await _ensureViewFn("renderDashboard"))(container);
        }
        if (isSilent) {
          window.scrollTo(prevWindowScrollX, prevWindowScrollY);
          if (container && prevContainerScroll > 0) {
            container.scrollTop = prevContainerScroll;
          }
          if (activeElId) {
            const restoredEl = document.getElementById(activeElId);
            if (restoredEl && typeof restoredEl.focus === "function") {
              try {
                restoredEl.focus({ preventScroll: true });
                if (selStart !== null && selEnd !== null && typeof restoredEl.setSelectionRange === "function") {
                  restoredEl.setSelectionRange(selStart, selEnd);
                }
              } catch {}
            }
          }
        }
        if (typeof this.updateDesktopSidebarActive === "function") {
          this.updateDesktopSidebarActive(view);
        }
        if (typeof this.enhanceDesktopViewUI === "function") {
          try {
            this.enhanceDesktopViewUI(container);
          } catch (e) {}
        }
        if (typeof this.updatePopoverProfileUI === "function") {
          this.updatePopoverProfileUI();
        }
        if (typeof this.enhanceUxAndAccessibility === "function") {
          try {
            this.enhanceUxAndAccessibility(container);
          } catch (e) {}
        }
        if ((this.currentLang || window.App?.currentLang) === "en" && typeof translateDOMTree === "function") {
          setTimeout(() => { translateDOMTree(container); }, 15);
        }
      } finally {
        if (!isSilent && typeof this.setLoading === "function") {
          this.setLoading(false);
        }
      }
    },

    // Global top loading indicator helpers
    setLoading(active) {
      if (typeof this._loadingCount !== "number") this._loadingCount = 0;
      if (active) this._loadingCount += 1;
      else this._loadingCount = Math.max(0, this._loadingCount - 1);
      const bar = document.getElementById("smpGlobalLoadingBar");
      if (!bar) return;
      const isActive = this._loadingCount > 0;
      bar.classList.toggle("active", isActive);
      bar.setAttribute("aria-hidden", isActive ? "false" : "true");
    },

    async withLoading(fn) {
      this.setLoading(true);
      try {
        return await fn();
      } finally {
        this.setLoading(false);
      }
    },

    // Centralized accessibility & mobile keyboard ergonomics enhancer
    enhanceUxAndAccessibility(root) {
      if (!root || !root.querySelectorAll) return;
      const isBn = ((this.currentLang || window.App?.currentLang || "en") === "bn");

      // 1) Auto aria-label on modal close buttons missing one
      root.querySelectorAll("button").forEach((btn) => {
        if (btn.getAttribute("aria-label")) return;
        const txt = (btn.textContent || "").trim();
        const oc = btn.getAttribute("onclick") || "";
        const isClose =
          txt === "×" ||
          txt === "✕" ||
          txt === "✖" ||
          btn.classList.contains("modal-close") ||
          btn.classList.contains("close-btn") ||
          (/closeModal|closeConfirm|closeDrawer/i.test(oc) && (!txt || txt.length <= 2));
        if (isClose) {
          btn.setAttribute("aria-label", isBn ? "বন্ধ করুন" : "Close");
          if (!btn.getAttribute("title")) btn.setAttribute("title", isBn ? "বন্ধ করুন" : "Close");
        }
      });

      // 2) Add mobile-friendly inputmode on numeric/phone/PIN inputs
      root.querySelectorAll("input").forEach((inp) => {
        const type = (inp.getAttribute("type") || "text").toLowerCase();
        if (inp.hasAttribute("inputmode")) return;
        if (type === "hidden" || type === "checkbox" || type === "radio" || type === "file" || type === "date" || type === "time" || type === "datetime-local" || type === "color") return;
        const hint = `${inp.id || ""} ${inp.name || ""} ${inp.className || ""} ${inp.getAttribute("placeholder") || ""}`.toLowerCase();
        if (type === "tel" || /phone|mobile|whatsapp|contactno|contact_no|hotline/.test(hint)) {
          inp.setAttribute("inputmode", "tel");
        } else if (/pin|otp|port|passcode|year\b/.test(hint) && !/barcode|serial|imei/.test(hint)) {
          inp.setAttribute("inputmode", "numeric");
        } else if (type === "number" || /\b(price|rate|qty|quantity|amount|total|paid|due|discount|vat|tax|fee|cost|weight|stock|salary|budget|limit|percent|charge|deposit|withdraw|balance)\b/.test(hint)) {
          inp.setAttribute("inputmode", "decimal");
        }
      });

      // 3) Keyboard operability for clickable non-button elements
      root.querySelectorAll("div[onclick], span[onclick], li[onclick]").forEach((el) => {
        if (el.getAttribute("data-smp-a11y") === "1") return;
        if (el.getAttribute("role") || el.hasAttribute("tabindex")) return;
        if (el.closest("button, a, select, input, textarea")) return;
        const oc = el.getAttribute("onclick") || "";
        if (!oc || /stopPropagation\(\)\s*;?\s*$/.test(oc)) return;
        el.setAttribute("role", "button");
        el.setAttribute("tabindex", "0");
        el.setAttribute("data-smp-a11y", "1");
        el.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            if (ev.target !== el) return;
            ev.preventDefault();
            el.click();
          }
        });
      });

      // 4) Strip stray leading decorative emojis inside <option> labels for cleaner UI
      const leadEmojiRe = /^(?:[\u2600-\u27BF]|[\uD83C-\uDBFF][\uDC00-\uDFFF])[\uFE0F\u200D]*(?:\s+)/;
      root.querySelectorAll("select option").forEach((opt) => {
        if (!opt.textContent) return;
        const cleaned = opt.textContent.replace(leadEmojiRe, "");
        if (cleaned !== opt.textContent && cleaned.trim().length > 0) {
          opt.textContent = cleaned;
        }
      });
    },

    // Modal Manager
    openModal(htmlContent) {
      const container = document.getElementById("modalContainer");
      const overlay = document.getElementById("globalModal");
      if (container && overlay) {
        if ((this.currentLang || window.App?.currentLang) === "en" && typeof translateDOMString === "function") {
          htmlContent = translateDOMString(htmlContent);
        }
        const isPrintPrev = htmlContent.indexOf("print-preview-modal-dialog") !== -1;
        if (isPrintPrev) {
          overlay.classList.add("has-print-preview");
        } else {
          overlay.classList.remove("has-print-preview");
        }
        container.innerHTML = htmlContent;
        overlay.classList.add("active");
        if ((this.currentLang || window.App?.currentLang) === "en" && typeof translateDOMTree === "function") {
          translateDOMTree(container);
        }
        if (typeof this.enhanceUxAndAccessibility === "function") {
          try {
            this.enhanceUxAndAccessibility(container);
          } catch (e) {}
        }
      }
    },

    closeModal() {
      this.stopCameraScanner();
      if (typeof this.stopProductBarcodeScanner === "function") {
        this.stopProductBarcodeScanner();
      }
      if (typeof this.stopServerQrScanner === "function") {
        this.stopServerQrScanner();
      }
      if (window.App) {
        window.App._activePrintRenderLang = null;
      }
      const overlay = document.getElementById("globalModal");
      if (overlay) {
        overlay.classList.remove("active");
        overlay.classList.remove("has-print-preview");
        overlay.style.zIndex = "";
      }
      if (window.App && window.App._cleanupPrintPreviewPinch) {
        try { window.App._cleanupPrintPreviewPinch(); } catch(e) {}
      }
      if (this._pendingLiveRefresh && !this.isLocked && this.currentUser) {
        this._pendingLiveRefresh = false;
        setTimeout(() => {
          void this.navigate(this.currentView || "dashboard", false, false, { silent: true });
        }, 80);
      }
    },

    // CUSTOM ACTION CONFIRMATION MODAL (Replaces native window.confirm for 100% iframe reliability)
    confirmAction(options) {
      return new Promise((resolve) => {
        let opts = {};
        if (typeof options === "string") {
          opts = { message: options };
        } else if (options && typeof options === "object") {
          opts = Object.assign({}, options);
        }

        const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
        let title = opts.title;
        let message = opts.message || opts.text;
        let confirmText = opts.confirmText;
        let cancelText = opts.cancelText;
        let details = opts.details || "";
        if (!isBn) {
          title = title ? (typeof translateText === "function" ? translateText(title, "en") : title) : "Confirmation";
          message = message ? (typeof translateText === "function" ? translateText(message, "en") : message) : "Are you sure you want to proceed?";
          confirmText = confirmText ? (typeof translateText === "function" ? translateText(confirmText, "en") : confirmText) : "Yes, Confirm";
          cancelText = cancelText ? (typeof translateText === "function" ? translateText(cancelText, "en") : cancelText) : "Cancel";
          if (details && typeof translateText === "function") details = translateText(details, "en");
        } else {
          title = title || "নিশ্চিতকরণ";
          message = message || "আপনি কি এই কাজটি করতে নিশ্চিত?";
          confirmText = confirmText || "হ্যাঁ, নিশ্চিত";
          cancelText = cancelText || "বাতিল";
        }
        const isDanger = opts.danger !== false;
        const _clean = (s) => (typeof window._smpCleanFormalText === "function" ? window._smpCleanFormalText(s) : String(s || ""));
        title = _clean(title);
        message = _clean(message);
        confirmText = _clean(confirmText);
        cancelText = _clean(cancelText);
        if (details) details = _clean(details);

        const _rawIcon = String(opts.icon || "").replace(/[\uFE0E\uFE0F]/g, "").trim();
        const _confirmIconMap = {
          "🗑": "trash", "🧹": "trash", "⚠": "alertTriangle", "♻": "refreshCw",
          "↩": "arrowLeft", "🏦": "landmark", "🏛": "landmark", "💵": "banknote",
          "💰": "banknote", "💸": "banknote", "💳": "creditCard", "🛒": "cart",
          "🛍": "shoppingBag", "📦": "package", "🏷": "tag", "⚖": "scale",
          "👥": "users", "🏢": "building", "✏": "edit", "📝": "fileText",
          "📋": "clipboard", "📑": "fileText", "🧾": "receipt", "📤": "upload",
          "🚚": "truck", "💼": "briefcase", "📅": "calendar", "🔒": "lock",
          "🔓": "unlock", "🔍": "search", "🛡": "shield", "🎟": "tag", "🏖": "calendar"
        };
        const iconName = _confirmIconMap[_rawIcon] || (isDanger ? "alertTriangle" : "helpCircle");
        const iconColor = isDanger ? "var(--danger)" : "var(--primary)";
        const iconBg = isDanger ? "rgba(185, 28, 28, 0.08)" : "rgba(15, 118, 110, 0.08)";
        const iconBorder = isDanger ? "rgba(185, 28, 28, 0.2)" : "rgba(15, 118, 110, 0.2)";
        const iconSvg = typeof window.smpIcon === "function" ? window.smpIcon(iconName, 22) : "";

        const overlay = document.getElementById("confirmModalOverlay");
        const content = document.getElementById("confirmModalContent");
        if (!overlay || !content) {
          resolve(true);
          return;
        }

        const safeStr = (s) => typeof escapeHtml === "function" ? escapeHtml(s) : String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

        content.innerHTML = `
          <div style="background:var(--bg-surface); padding:24px 22px 20px; text-align:center;">
            <div style="width:48px; height:48px; border-radius:8px; background:${iconBg}; border:1px solid ${iconBorder}; color:${iconColor}; display:flex; align-items:center; justify-content:center; margin:0 auto 14px;">
              ${iconSvg}
            </div>
            <h3 style="font-size:16px; font-weight:700; color:var(--text-main); margin-bottom:6px; letter-spacing:-0.01em;">
              ${safeStr(title)}
            </h3>
            <p style="font-size:13px; color:var(--text-muted); line-height:1.55; margin-bottom:${details ? '12px' : '20px'};">
              ${safeStr(message)}
            </p>
            ${details ? `
              <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:6px; padding:10px 12px; font-size:12.5px; color:var(--text-main); text-align:left; margin-bottom:18px; line-height:1.5;">
                ${safeStr(details)}
              </div>
            ` : ''}
            <div style="display:flex; gap:8px; justify-content:center;">
              <button type="button" class="btn btn-outline" id="confirmModalCancelBtn" style="flex:1; padding:9px 14px; font-weight:600;">
                ${safeStr(cancelText)}
              </button>
              <button type="button" class="btn ${isDanger ? 'btn-danger' : 'btn-primary'}" id="confirmModalOkBtn" style="flex:1; padding:9px 14px; font-weight:600; ${isDanger ? 'background:var(--danger); border-color:var(--danger); color:#ffffff;' : ''}">
                ${safeStr(confirmText)}
              </button>
            </div>
          </div>
        `;

        overlay.classList.add("active");
        if (typeof this.enhanceUxAndAccessibility === "function") {
          try { this.enhanceUxAndAccessibility(content); } catch (e) {}
        }

        let resolved = false;
        const cleanup = (result) => {
          if (resolved) return;
          resolved = true;
          overlay.classList.remove("active");
          content.innerHTML = "";
          resolve(result);
        };

        const cancelBtn = document.getElementById("confirmModalCancelBtn");
        const okBtn = document.getElementById("confirmModalOkBtn");

        if (cancelBtn) cancelBtn.onclick = () => cleanup(false);
        if (okBtn) okBtn.onclick = () => { okBtn.disabled = true; if (cancelBtn) cancelBtn.disabled = true; cleanup(true); };

        overlay.onclick = (e) => {
          if (e.target === overlay) cleanup(false);
        };
      });
    },

    requestPinUnlock(title, message) {
      const _isBnPin = ((this.currentLang || window.App?.currentLang || "en") === "bn");
      if (!title) title = _isBnPin ? "নিরাপত্তা কোড নিশ্চিতকরণ" : "Security PIN Verification";
      if (!message) message = _isBnPin ? "অগ্রসর হতে আপনার নিরাপত্তা কোড দিন:" : "Enter your security PIN to proceed:";
      return new Promise((resolve) => {
        if (!isPinActive()) {
          resolve(true);
          return;
        }
        const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
        if (!isBn) {
          if (title === "নিরাপত্তা কোড নিশ্চিতকরণ") title = "Security Code Verification";
          else if (typeof translateText === "function") title = translateText(title, "en");
          if (message === "অগ্রসর হতে আপনার নিরাপত্তা কোড দিন:") message = "Enter your security code to proceed:";
          else if (typeof translateText === "function") message = translateText(message, "en");
        }

        // Check if this action/title has its security protection disabled
        if (typeof isSecurityScopeEnabled === "function" && !isSecurityScopeEnabled(title)) {
          resolve(true);
          return;
        }

        // Smart 5-Minute Session Authorization Check
        const str = String(title || "").toLowerCase();
        const isCritical = str.includes("pin_change") || str.includes("pin_remove") || str.includes("reset_") || str.includes("রিসেট") || str.includes("উদ্ধার");
        if (!isCritical && window.App && window.App._sessionAuthUntil && Date.now() < window.App._sessionAuthUntil) {
          resolve(true);
          return;
        }

        const overlay = document.getElementById("confirmModalOverlay");
        const content = document.getElementById("confirmModalContent");
        if (!overlay || !content) {
          resolve(false);
          return;
        }

        let lockoutInterval = null;
        const secType = typeof getSecurityType === "function" ? getSecurityType() : "pin4";
        /* isBn already defined */
        const isPinType = secType === "pin4" || secType === "pin6";
        const pinLen = secType === "pin6" ? 6 : 4;
        let reqPatternEngine = null;

        const renderForm = (errorText = "") => {
          if (lockoutInterval) {
            clearInterval(lockoutInterval);
            lockoutInterval = null;
          }

          const remaining = getPinLockoutRemainingSeconds();
          
          let displayMsg = message;
          if (remaining > 0) {
            displayMsg = isBn 
              ? `অতিরিক্ত ভুল চেষ্টার কারণে এন্ট্রি সাময়িকভাবে লক রয়েছে। আরও <span id="pinLockoutCountdown" style="font-weight:700; color:var(--danger);">${remaining}</span> সেকেন্ড অপেক্ষা করুন।` 
              : `Security Lockout! Please wait <span id="pinLockoutCountdown" style="font-weight:700; color:var(--danger);">${remaining}</span> seconds before trying again.`;
          }

          content.innerHTML = `
            <div style="background:var(--bg-surface); padding:24px 20px; text-align:center;">
              <div style="width:52px; height:52px; border-radius:50%; background:rgba(239, 68, 68, 0.12); display:flex; align-items:center; justify-content:center; margin:0 auto 14px; font-size:26px;">
                🔒
              </div>
              <h3 style="font-size:16.5px; font-weight:700; color:var(--text-main); margin-bottom:6px;">
                ${escapeHtml(title)}
              </h3>
              <p style="font-size:13px; color:var(--text-muted); line-height:1.5; margin-bottom:14px;">
                ${remaining > 0 ? displayMsg : escapeHtml(displayMsg)}
              </p>
              
              <!-- Input by Security Variety -->
              ${isPinType ? `
                <div style="margin-bottom:14px;">
                  <input type="tel" maxlength="${pinLen}" pattern="[0-9]*" inputmode="numeric" autocomplete="one-time-code" id="confirmActionPinInput" 
                    class="form-control" style="width:${secType === 'pin6' ? '200px' : '160px'}; font-size:22px; text-align:center; letter-spacing:6px; margin:0 auto; font-weight:bold; height:46px; border-radius:8px; -webkit-text-security:disc; text-security:disc;" 
                    placeholder="${secType === 'pin6' ? '••••••' : '••••'}" autofocus required ${remaining > 0 ? 'disabled' : ''} />
                </div>
              ` : secType === 'pattern' ? `
                <div style="margin-bottom:14px;">
                  <div class="pattern-lock-wrapper" style="margin:0 auto 8px;">
                    <canvas id="confirmActionPatternCanvas" class="pattern-lock-canvas" width="220" height="220"></canvas>
                  </div>
                  <button type="button" class="btn btn-xs btn-outline" id="confirmActionPatternResetBtn" style="font-size:11px;">
                    🔄 ${isBn ? 'প্যাটার্ন মুছুন' : 'Clear Pattern'}
                  </button>
                </div>
              ` : `
                <div style="margin-bottom:14px; position:relative; max-width:240px; margin-left:auto; margin-right:auto;">
                  <input type="password" id="confirmActionPassInput" 
                    class="form-control" style="font-size:15px; text-align:center; font-weight:bold; height:44px; border-radius:8px; padding-right:36px;" 
                    placeholder="${isBn ? 'পাসওয়ার্ড লিখুন' : 'Enter password'}" autofocus required ${remaining > 0 ? 'disabled' : ''} />
                  <button type="button" onclick="App.togglePasswordVisibility('confirmActionPassInput')" style="position:absolute; right:8px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; font-size:15px;">👁️</button>
                </div>
              `}

              ${errorText ? `
                <div id="confirmActionPinError" style="color:var(--danger); font-size:12.5px; font-weight:700; margin-bottom:12px; background:var(--danger-lt); padding:6px 10px; border-radius:6px;">
                  ❌ ${escapeHtml(errorText)}
                </div>
              ` : ''}

              <!-- 5-Minute Session Remember Option -->
              <div style="margin-bottom:14px; text-align:left; background:var(--bg-surface-alt); padding:8px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <label style="display:flex; align-items:center; gap:8px; cursor:pointer; margin:0; font-size:12px; color:var(--text-main); font-weight:600;">
                  <input type="checkbox" id="confirmActionRememberSession" style="width:15px; height:15px; cursor:pointer;" />
                  <span>${isBn ? 'পরবর্তী ৫ মিনিটের জন্য অনুমোদন মনে রাখুন' : 'Remember authorization for 5 minutes'}</span>
                </label>
              </div>

              <!-- Action Buttons -->
              <div style="display:flex; gap:10px; justify-content:center; margin-bottom:10px;">
                <button type="button" class="btn btn-outline" id="confirmActionPinCancelBtn" style="flex:1; padding:9px 16px; font-weight:600;">
                  ${isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button type="button" class="btn btn-primary" id="confirmActionPinOkBtn" style="flex:1; padding:9px 16px; font-weight:700; background:#dc2626; color:#ffffff; border-color:#dc2626;" ${remaining > 0 ? 'disabled' : ''}>
                  ${isBn ? 'নিশ্চিত করুন' : 'Confirm'}
                </button>
              </div>

              <!-- Forgot passcode link -->
              <div>
                <button type="button" id="confirmActionForgotBtn" style="background:none; border:none; color:var(--text-muted); font-size:11.5px; font-weight:600; cursor:pointer; text-decoration:underline;">
                  🔑 ${isBn ? 'পাসকোড ভুলে গেছেন? (উদ্ধার করুন)' : 'Forgot Passcode?'}
                </button>
              </div>
            </div>
          `;

          overlay.classList.add("active");

          // Wire Forgot Link
          const forgotBtn = document.getElementById("confirmActionForgotBtn");
          if (forgotBtn) {
            forgotBtn.onclick = () => {
              cleanup(false);
              window.App.openSelfService2FAResetModal();
            };
          }

          // Wire Pattern Canvas
          if (secType === "pattern") {
            const canvas = document.getElementById("confirmActionPatternCanvas");
            if (canvas && typeof initPatternCanvas === "function") {
              reqPatternEngine = initPatternCanvas(canvas, (seq) => {
                submitVal(seq);
              });
            }
            const resetBtn = document.getElementById("confirmActionPatternResetBtn");
            if (resetBtn && reqPatternEngine) {
              resetBtn.onclick = () => reqPatternEngine.clear();
            }
          }

          // Wire Pin Input
          const pinInput = document.getElementById("confirmActionPinInput");
          if (pinInput && remaining === 0) {
            pinInput.focus();
            pinInput.oninput = () => {
              if (pinInput.value.length === pinLen) {
                submitVal(pinInput.value);
              }
            };
            pinInput.onkeydown = (e) => {
              if (e.key === "Enter") {
                submitVal(pinInput.value);
              }
            };
          }

          // Wire Password Input
          const passInput = document.getElementById("confirmActionPassInput");
          if (passInput && remaining === 0) {
            passInput.focus();
            passInput.onkeydown = (e) => {
              if (e.key === "Enter") {
                submitVal(passInput.value);
              }
            };
          }

          if (remaining > 0) {
            lockoutInterval = setInterval(() => {
              const rem = getPinLockoutRemainingSeconds();
              const countdownEl = document.getElementById("pinLockoutCountdown");
              if (countdownEl) {
                countdownEl.innerText = rem;
              }
              if (rem <= 0) {
                clearInterval(lockoutInterval);
                lockoutInterval = null;
                renderForm();
              }
            }, 1000);
          }

          const cancelBtn = document.getElementById("confirmActionPinCancelBtn");
          const okBtn = document.getElementById("confirmActionPinOkBtn");

          if (cancelBtn) cancelBtn.onclick = () => cleanup(false);
          if (okBtn) {
            okBtn.onclick = () => {
              if (secType === "password") {
                const pIn = document.getElementById("confirmActionPassInput");
                submitVal(pIn ? pIn.value : "");
              } else if (isPinType) {
                const pIn = document.getElementById("confirmActionPinInput");
                submitVal(pIn ? pIn.value : "");
              }
            };
          }
        };

        const checkRememberSession = () => {
          const cb = document.getElementById("confirmActionRememberSession");
          if (cb && cb.checked) {
            window.App._sessionAuthUntil = Date.now() + 5 * 60 * 1000;
          }
        };

        const submitVal = async (entered) => {
          if (!entered) return;
          const isOk = await verifyPin(entered);
          if (isOk) {
            checkRememberSession();
            cleanup(true);
          } else {
            const remaining = getPinLockoutRemainingSeconds();
            if (remaining > 0) {
              renderForm(window.App.currentLang === "bn" ? `অতিরিক্ত ভুলের কারণে লক করা হয়েছে! আরও ${remaining} সেকেন্ড অপেক্ষা করুন।` : `Security Lockout! Please wait ${remaining} seconds.`);
            } else {
              renderForm(window.App.currentLang === "bn" ? "ভুল সিকিউরিটি কোড দেওয়া হয়েছে। আবার চেষ্টা করুন।" : "Wrong credentials. Please try again.");
            }
          }
        };

        let resolved = false;
        const cleanup = (result) => {
          if (resolved) return;
          resolved = true;
          if (lockoutInterval) {
            clearInterval(lockoutInterval);
            lockoutInterval = null;
          }
          overlay.classList.remove("active");
          content.innerHTML = "";
          resolve(result);
        };

        overlay.onclick = (e) => {
          if (e.target === overlay) cleanup(false);
        };

        renderForm();
      });
    },

    // RECYCLE BIN ENGINE
    async moveToRecycleBin(storeName, item, customMeta = {}) {
      if (!item) return null;
      const originalId = (item.id !== undefined && item.id !== null && item.id !== "")
         ? item.id
         : (item.invoiceNo || item.referenceNo || item.returnNo || item.billId || String(Date.now()));

      if (!window.__recycleBinLocks) window.__recycleBinLocks = new Set();
      const lockKey = storeName + ":" + String(originalId);
      if (window.__recycleBinLocks.has(lockKey)) {
        console.warn("moveToRecycleBin duplicate/concurrent call suppressed for:", lockKey);
        return null;
      }
      window.__recycleBinLocks.add(lockKey);

      try {
        // Query existing items to prevent duplicate records for the same deleted item
        const existingAll = (await dbGetAll("recycleBin")) || [];
        const existingEntry = existingAll.find(b => b.originalStore === storeName && String(b.originalId) === String(originalId));

        const binId = existingEntry ? existingEntry.id : ("BIN-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5));
        const now = new Date();
        const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
        let itemType = customMeta.itemType || storeName;
        let title = customMeta.title || item.name || item.title || item.invoiceNo || item.referenceNo || item.returnNo || originalId;
        let summary = customMeta.summary || "";
        if (!summary) {
          if (item.amount) summary = `পরিমাণ: ${formatMoney(item.amount)}`;
          else if (item.grandTotal) summary = `মোট বিল: ${formatMoney(item.grandTotal)}`;
          else if (item.total) summary = `মোট: ${formatMoney(item.total)}`;
          else if (item.currentStock !== undefined) summary = `স্টক: ${item.currentStock} ${item.unit || ''}`;
          else if (item.phone) summary = `ফোন: ${item.phone}`;
        }
        const binRecord = {
          id: binId,
          originalId: originalId,
          originalStore: storeName,
          itemType: itemType,
          title: String(title),
          summary: String(summary),
          data: JSON.parse(JSON.stringify(item)),
          deletedAt: now.toISOString(),
          expiresAt: expiresAt
        };

        // If duplicate records exist for this same item in DB, purge them
        for (const prev of existingAll) {
          if (prev.originalStore === storeName && String(prev.originalId) === String(originalId) && prev.id !== binId) {
            try { await dbDelete("recycleBin", prev.id); } catch (e) { console.warn("Database write warning:", e); }
          }
        }

        try {
          await dbPut("recycleBin", binRecord);
        } catch(err) {
          console.warn("Recycle bin write error, using fallback:", err);
          const fallbackList = getRecycleBinFallback();
          const existingIdx = fallbackList.findIndex(b => b.originalStore === storeName && String(b.originalId) === String(originalId));
          if (existingIdx !== -1) {
            fallbackList[existingIdx] = binRecord;
          } else {
            fallbackList.unshift(binRecord);
          }
          saveRecycleBinFallback(fallbackList);
        }
        try {
          await dbDelete(storeName, originalId);
        } catch(e) {
          console.warn(`Error deleting from ${storeName}:`, e);
        }
        try {
          await logAudit("Moved to Recycle Bin", binId, `${storeName} [${originalId}]: ${title}`);
          await this.updateRecycleBinBadge();
        } catch(e) {}
        return binRecord;
      } finally {
        setTimeout(() => {
          if (window.__recycleBinLocks) window.__recycleBinLocks.delete(lockKey);
        }, 800);
      }
    },

    async cleanupExpiredRecycleBinItems() {
      try {
        const all = await dbGetAll("recycleBin");
        if (!all || all.length === 0) return 0;
        const nowTime = Date.now();
        let purgedCount = 0;
        for (const item of all) {
          const deletedTime = new Date(item.deletedAt || 0).getTime();
          const expiresTime = item.expiresAt ? new Date(item.expiresAt).getTime() : (deletedTime + 30 * 24 * 60 * 60 * 1000);
          if (nowTime >= expiresTime) {
            await dbDelete("recycleBin", item.id);
            purgedCount++;
          }
        }
        if (purgedCount > 0) {
          console.log(`Recycle Bin: Purged ${purgedCount} expired records (>30 days)`);
        }
        return purgedCount;
      } catch(e) {
        console.warn("Recycle bin auto-cleanup error:", e);
        return 0;
      }
    },

    async _restoreBinItemWithSideEffects(binItem) {
      const storeName = binItem.originalStore;
      const originalData = binItem.data ? JSON.parse(JSON.stringify(binItem.data)) : null;
      if (!storeName || !originalData) return false;

      const linkedEmiPlans = originalData._linkedEmiPlans;
      const linkedDeliveries = originalData._linkedDeliveries;
      const linkedExpenseRecord = originalData._linkedExpenseRecord;
      delete originalData._linkedEmiPlans;
      delete originalData._linkedDeliveries;
      delete originalData._linkedExpenseRecord;

      await dbPut(storeName, originalData);

      if (storeName === "invoices" || storeName === "sales") {
        await dbPut("invoices", originalData);
        await dbPut("sales", originalData);
        if (originalData.taxAmount && parseFloat(originalData.taxAmount) > 0) {
          await this.recordVatEntryOnSale(originalData);
        }
        // Re-deduct product stock that was returned upon delete (including Combo Pack child items)
        for (const item of (originalData.items || [])) {
          const pId = item.id || item.productId;
          if (pId) {
            const updatedP = await recordStockMovement(pId, "Sale", -parseFloat(item.quantity || 0), "Restored Sale #" + (originalData.invoiceNo || originalData.id), originalData.invoiceNo || originalData.id);
            if (updatedP && updatedP.isComboPack && Array.isArray(updatedP.comboItems)) {
              for (const ci of updatedP.comboItems) {
                const childQty = (parseFloat(ci.qty) || 1) * parseFloat(item.quantity || 0);
                await recordStockMovement(ci.productId, "Sale", -childQty, `Restored Combo Child (${updatedP.name}) - Sale #${originalData.invoiceNo || originalData.id}`, originalData.invoiceNo || originalData.id);
              }
            }
          }
          await dbPut("saleItems", {
            id: item.saleItemId || ("SI-" + Date.now() + "-" + Math.random().toString(36).substr(2, 4)),
            saleId: originalData.id || originalData.invoiceNo,
            invoiceNo: originalData.invoiceNo || originalData.id,
            ...item
          });
        }
        // Restore any linked EMI Plans and Deliveries that were removed when the sale was deleted
        if (Array.isArray(linkedEmiPlans)) {
          for (const ep of linkedEmiPlans) {
            if (ep && ep.id) await dbPut("emiPlans", ep);
          }
        }
        if (Array.isArray(linkedDeliveries)) {
          for (const dlv of linkedDeliveries) {
            if (dlv && dlv.id) await dbPut("deliveries", dlv);
          }
        }
        // Re-apply customer due balance & loyalty points
        if (originalData.customerId) {
          const cust = await dbGet("customers", originalData.customerId);
          if (cust) {
            const invDue = parseFloat(originalData.dueAmount || originalData.due || 0);
            if (invDue > 0) {
              cust.dueBalance = roundMoney((parseFloat(cust.dueBalance) || 0) + invDue);
            }
            const ptsEarned = Math.floor(parseFloat(originalData.loyaltyPointsEarned) || 0);
            const ptsRedeemed = Math.floor(parseFloat(originalData.loyaltyPointsRedeemed) || 0);
            if (ptsEarned > 0 || ptsRedeemed > 0) {
              const currentPts = Math.floor(parseFloat(cust.loyaltyPoints) || 0);
              cust.loyaltyPoints = Math.max(0, currentPts + ptsEarned - ptsRedeemed);
            }
            cust.updatedAt = new Date().toISOString();
            await dbPut("customers", cust);
          }
        }
        // Re-deposit digital/bank paid amount
        if (originalData.bankAccountId && parseFloat(originalData.paidAmount || originalData.paid || 0) > 0) {
          const acc = await dbGet("bankAccounts", originalData.bankAccountId);
          if (acc) {
            const digitalAmt = originalData.splitPayment ? (parseFloat(originalData.splitPayment.digitalAmount ?? originalData.splitPayment.digital) || 0) : (['Bank', 'MFS', 'Card'].includes(originalData.paymentMethod) ? (parseFloat(originalData.paidAmount || originalData.paid) || 0) : 0);
            if (digitalAmt > 0) {
              acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) + digitalAmt);
              acc.updatedAt = new Date().toISOString();
              await dbPut("bankAccounts", acc);
              await dbPut("bankTransactions", {
                id: "BT-RES-" + Date.now(),
                accountId: acc.id,
                bankName: acc.bankName,
                type: "Deposit",
                amount: digitalAmt,
                source: "Restored Sale / বিক্রয় চালান রিস্টোর #" + (originalData.invoiceNo || originalData.id),
                refNo: originalData.invoiceNo || originalData.id,
                date: new Date().toISOString(),
                description: "Sale invoice restored from recycle bin #" + (originalData.invoiceNo || originalData.id),
                runningBalance: acc.currentBalance,
                createdAt: new Date().toISOString()
              });
            }
          }
        }
      } else if (storeName === "purchases") {
        for (const item of (originalData.items || [])) {
          const pId = item.productId || item.id;
          if (pId) {
            await recordStockMovement(pId, "Purchase", parseFloat(item.quantity || 0), "Restored Purchase #" + (originalData.referenceNo || originalData.id), originalData.id);
          }
        }
        const purDue = parseFloat(originalData.due || originalData.dueAmount || 0);
        if (originalData.supplierId && purDue > 0) {
          const supp = await dbGet("suppliers", originalData.supplierId);
          if (supp) {
            supp.dueBalance = roundMoney((parseFloat(supp.dueBalance) || 0) + purDue);
            supp.updatedAt = new Date().toISOString();
            await dbPut("suppliers", supp);
          }
        }
        if (originalData.bankAccountId && parseFloat(originalData.paid || 0) > 0) {
          const acc = await dbGet("bankAccounts", originalData.bankAccountId);
          if (acc) {
            const paidAmt = parseFloat(originalData.paid) || 0;
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - paidAmt);
            acc.updatedAt = new Date().toISOString();
            await dbPut("bankAccounts", acc);
            await dbPut("bankTransactions", {
              id: "BT-RES-" + Date.now(),
              accountId: acc.id,
              bankName: acc.bankName,
              type: "Withdraw",
              amount: paidAmt,
              destination: "Restored Purchase / ক্রয় চালান রিস্টোর #" + (originalData.referenceNo || originalData.id),
              refNo: originalData.id,
              date: new Date().toISOString(),
              description: "Purchase invoice restored from recycle bin #" + (originalData.referenceNo || originalData.id),
              runningBalance: acc.currentBalance,
              createdAt: new Date().toISOString()
            });
          }
        }
      } else if (storeName === "customerPayments" && originalData.customerId) {
        const cust = await dbGet("customers", originalData.customerId);
        if (cust) {
          cust.dueBalance = roundMoney((parseFloat(cust.dueBalance) || 0) - (parseFloat(originalData.amount) || 0));
          cust.updatedAt = new Date().toISOString();
          await dbPut("customers", cust);
        }
        if (originalData.bankAccountId && parseFloat(originalData.amount) !== 0) {
          const acc = await dbGet("bankAccounts", originalData.bankAccountId);
          if (acc) {
            const pAmt = parseFloat(originalData.amount) || 0;
            if (originalData.isRefund || pAmt < 0) {
              const absAmt = Math.abs(pAmt);
              acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - absAmt);
              await dbPut("bankAccounts", acc);
              await dbPut("bankTransactions", {
                id: "BT-RES-" + Date.now(),
                accountId: acc.id,
                bankName: acc.bankName,
                type: "Withdraw",
                amount: absAmt,
                destination: "Restored Customer Advance Refund / অগ্রিম ফেরত রিস্টোর: " + (originalData.customerName || originalData.customerId),
                refNo: originalData.id,
                date: new Date().toISOString(),
                description: "Customer advance refund restored from recycle bin",
                runningBalance: acc.currentBalance,
                createdAt: new Date().toISOString()
              });
            } else {
              acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) + pAmt);
              await dbPut("bankAccounts", acc);
              await dbPut("bankTransactions", {
                id: "BT-RES-" + Date.now(),
                accountId: acc.id,
                bankName: acc.bankName,
                type: "Deposit",
                amount: pAmt,
                source: "Restored Customer Due Collection / বাকি আদায় রিস্টোর: " + (originalData.customerName || originalData.customerId),
                refNo: originalData.id,
                date: new Date().toISOString(),
                description: "Customer payment restored from recycle bin",
                runningBalance: acc.currentBalance,
                createdAt: new Date().toISOString()
              });
            }
          }
        }
      } else if (storeName === "supplierPayments" && originalData.supplierId) {
        const supp = await dbGet("suppliers", originalData.supplierId);
        if (supp) {
          supp.dueBalance = roundMoney((parseFloat(supp.dueBalance) || 0) - (parseFloat(originalData.amount) || 0));
          supp.updatedAt = new Date().toISOString();
          await dbPut("suppliers", supp);
        }
        if (originalData.bankAccountId && parseFloat(originalData.amount) > 0) {
          const acc = await dbGet("bankAccounts", originalData.bankAccountId);
          if (acc) {
            const spAmt = parseFloat(originalData.amount) || 0;
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - spAmt);
            await dbPut("bankAccounts", acc);
            await dbPut("bankTransactions", {
              id: "BT-RES-" + Date.now(),
              accountId: acc.id,
              bankName: acc.bankName,
              type: "Withdraw",
              amount: spAmt,
              destination: "Restored Supplier Due Payment / মহাজন দেনা পরিশোধ রিস্টোর: " + (originalData.supplierName || originalData.supplierId),
              refNo: originalData.id,
              date: new Date().toISOString(),
              description: "Supplier payment restored from recycle bin",
              runningBalance: acc.currentBalance,
              createdAt: new Date().toISOString()
            });
          }
        }
      } else if (storeName === "expenses") {
        if (originalData.bankAccountId && parseFloat(originalData.amount) > 0) {
          const acc = await dbGet("bankAccounts", originalData.bankAccountId);
          if (acc) {
            const expAmt = parseFloat(originalData.amount) || 0;
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - expAmt);
            await dbPut("bankAccounts", acc);
            await dbPut("bankTransactions", {
              id: "BT-RES-" + Date.now(),
              accountId: acc.id,
              bankName: acc.bankName,
              type: "Withdraw",
              amount: expAmt,
              destination: "Restored Expense / খরচ রিস্টোর: " + (originalData.title || originalData.category),
              refNo: originalData.id,
              date: new Date().toISOString(),
              description: "Expense restored from recycle bin",
              runningBalance: acc.currentBalance,
              createdAt: new Date().toISOString()
            });
          }
        }
      } else if (storeName === "income") {
        if (originalData.bankAccountId && parseFloat(originalData.amount) > 0) {
          const acc = await dbGet("bankAccounts", originalData.bankAccountId);
          if (acc) {
            const incAmt = parseFloat(originalData.amount) || 0;
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) + incAmt);
            await dbPut("bankAccounts", acc);
            await dbPut("bankTransactions", {
              id: "BT-RES-" + Date.now(),
              accountId: acc.id,
              bankName: acc.bankName,
              type: "Deposit",
              amount: incAmt,
              source: "Restored Income / অন্যান্য আয় রিস্টোর: " + (originalData.title || originalData.category),
              refNo: originalData.id,
              date: new Date().toISOString(),
              description: "Income restored from recycle bin",
              runningBalance: acc.currentBalance,
              createdAt: new Date().toISOString()
            });
          }
        }
      } else if (storeName === "capital") {
        if (originalData.bankAccountId && parseFloat(originalData.amount) > 0) {
          const acc = await dbGet("bankAccounts", originalData.bankAccountId);
          if (acc) {
            const capAmt = parseFloat(originalData.amount) || 0;
            const isDrawing = originalData.type === "Drawing" || originalData.type === "Drawings";
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) + (isDrawing ? -capAmt : capAmt));
            acc.updatedAt = new Date().toISOString();
            await dbPut("bankAccounts", acc);
            await dbPut("bankTransactions", {
              id: "BT-RES-" + Date.now(),
              accountId: acc.id,
              bankName: acc.bankName,
              type: isDrawing ? "Withdraw" : "Deposit",
              amount: capAmt,
              source: isDrawing ? undefined : "Restored Capital / মূলধন রিস্টোর",
              destination: isDrawing ? "Restored Drawing / উত্তোলন রিস্টোর" : undefined,
              refNo: originalData.id,
              date: new Date().toISOString(),
              description: (isDrawing ? "Owner drawing" : "Owner capital") + " restored from recycle bin",
              runningBalance: acc.currentBalance,
              createdAt: new Date().toISOString()
            });
          }
        }
      } else if (storeName === "vat_ledger") {
        if (originalData.type === "payment" && originalData.bankAccountId && parseFloat(originalData.taxAmount) > 0) {
          const acc = await dbGet("bankAccounts", originalData.bankAccountId);
          if (acc) {
            const vAmt = parseFloat(originalData.taxAmount) || 0;
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - vAmt);
            acc.updatedAt = new Date().toISOString();
            await dbPut("bankAccounts", acc);
          }
        }
      } else if (storeName === "bankTransactions" && originalData.accountId) {
        const acc = await dbGet("bankAccounts", originalData.accountId);
        if (acc) {
          const amt = parseFloat(originalData.amount) || 0;
          if (originalData.type === "Deposit") {
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) + amt);
          } else if (originalData.type === "Withdraw" || originalData.type === "Withdrawal") {
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - amt);
          }
          await dbPut("bankAccounts", acc);
        }
      } else if (storeName === "salesReturns") {
        for (const item of (originalData.items || [])) {
          const pId = item.productId || item.id;
          if (pId) {
            const prod = await recordStockMovement(pId, "Sales Return", parseFloat(item.quantity || 0), "Restored SR #" + (originalData.returnNo || originalData.id), originalData.id);
            if (prod && prod.isComboPack && Array.isArray(prod.comboItems)) {
              for (const ci of prod.comboItems) {
                const childQty = (parseFloat(ci.qty) || 1) * parseFloat(item.quantity || 0);
                await recordStockMovement(ci.productId, "Sales Return", childQty, `Restored Combo Child (${prod.name}) - SR #${originalData.returnNo || originalData.id}`, originalData.id);
              }
            }
          }
        }
        if ((originalData.refundMethod === "due_deduction" || originalData.refundMethod === "Due") && originalData.customerId) {
          const cust = await dbGet("customers", originalData.customerId);
          if (cust) {
            cust.dueBalance = Math.max(0, roundMoney((parseFloat(cust.dueBalance) || 0) - (parseFloat(originalData.total) || 0)));
            cust.updatedAt = new Date().toISOString();
            await dbPut("customers", cust);
          }
        }
        if (originalData.bankAccountId && parseFloat(originalData.total || originalData.totalReturnAmount) > 0) {
          const acc = await dbGet("bankAccounts", originalData.bankAccountId);
          if (acc) {
            const srAmt = parseFloat(originalData.total || originalData.totalReturnAmount) || 0;
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - srAmt);
            await dbPut("bankAccounts", acc);
            await dbPut("bankTransactions", {
              id: "BT-RES-" + Date.now(),
              accountId: acc.id,
              bankName: acc.bankName,
              type: "Withdraw",
              amount: srAmt,
              destination: "Restored Sales Return / বিক্রয় ফেরত রিফান্ড রিস্টোর #" + (originalData.returnNo || originalData.id),
              refNo: originalData.id,
              date: new Date().toISOString(),
              description: "Sales return refund restored from recycle bin",
              runningBalance: acc.currentBalance,
              createdAt: new Date().toISOString()
            });
          }
        }
      } else if (storeName === "purchaseReturns") {
        for (const item of (originalData.items || [])) {
          const pId = item.productId || item.id;
          if (pId) {
            await recordStockMovement(pId, "Purchase Return", -parseFloat(item.quantity || 0), "Restored PR #" + (originalData.returnNo || originalData.id), originalData.id);
          }
        }
        if (originalData.refundMethod === "due_deduction" && originalData.supplierId) {
          const supp = await dbGet("suppliers", originalData.supplierId);
          if (supp) {
            const retAmt = parseFloat(originalData.totalReturnAmount ?? originalData.total) || 0;
            supp.dueBalance = Math.max(0, roundMoney((parseFloat(supp.dueBalance) || 0) - retAmt));
            supp.updatedAt = new Date().toISOString();
            await dbPut("suppliers", supp);
          }
        }
        if (originalData.bankAccountId && parseFloat(originalData.totalReturnAmount ?? originalData.total) > 0) {
          const acc = await dbGet("bankAccounts", originalData.bankAccountId);
          if (acc) {
            const prAmt = parseFloat(originalData.totalReturnAmount ?? originalData.total) || 0;
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) + prAmt);
            await dbPut("bankAccounts", acc);
            await dbPut("bankTransactions", {
              id: "BT-RES-" + Date.now(),
              accountId: acc.id,
              bankName: acc.bankName,
              type: "Deposit",
              amount: prAmt,
              source: "Restored Purchase Return / ক্রয় ফেরত রিস্টোর #" + (originalData.returnNo || originalData.id),
              refNo: originalData.id,
              date: new Date().toISOString(),
              description: "Purchase return refund restored from recycle bin",
              runningBalance: acc.currentBalance,
              createdAt: new Date().toISOString()
            });
          }
        }
      } else if (storeName === "staffPayroll") {
        const amt = parseFloat(originalData.amount) || 0;
        if (linkedExpenseRecord && linkedExpenseRecord.id) {
          await dbPut("expenses", linkedExpenseRecord);
        } else if (originalData.expenseId && amt > 0) {
          await dbPut("expenses", {
            id: originalData.expenseId,
            title: `স্টাফ ${originalData.payType || 'Salary'} — ${originalData.staffName || 'Staff'} (${originalData.month || ''})`,
            category: "Staff Salary & Payroll",
            amount: amt,
            paymentMethod: originalData.paymentMethod || "Cash",
            bankAccountId: originalData.bankAccountId || null,
            notes: originalData.notes || `Payroll Slip #${originalData.id}`,
            date: originalData.date || new Date().toISOString(),
            createdAt: originalData.createdAt || new Date().toISOString()
          });
        }
        if (originalData.paymentMethod !== "Cash" && originalData.bankAccountId && amt > 0) {
          const acc = await dbGet("bankAccounts", originalData.bankAccountId);
          if (acc) {
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - amt);
            await dbPut("bankAccounts", acc);
          }
        }
        if (originalData._linkedBankTxRecord && originalData._linkedBankTxRecord.id) {
          await dbPut("bankTransactions", Object.assign({}, originalData._linkedBankTxRecord));
        }
        const loanDed = parseFloat(originalData.breakdown?.loanDeduction) || 0;
        if (loanDed > 0 && originalData.staffId) {
          const allLoans = await dbGetAll("staffLoans");
          const staffLoan = (allLoans || []).find(l => String(l.staffId) === String(originalData.staffId));
          if (staffLoan) {
            staffLoan.remainingBalance = Math.max(0, roundMoney((parseFloat(staffLoan.remainingBalance) || 0) - loanDed));
            await dbPut("staffLoans", staffLoan);
          }
        }
      } else if (storeName === "staffLoans") {
        const loanAmt = parseFloat(originalData.loanAmount) || 0;
        if (originalData.paymentMethod !== "Cash" && originalData.bankAccountId && loanAmt > 0) {
          const acc = await dbGet("bankAccounts", originalData.bankAccountId);
          if (acc) {
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - loanAmt);
            await dbPut("bankAccounts", acc);
          }
        }
        if (originalData._linkedBankTxRecord && originalData._linkedBankTxRecord.id) {
          await dbPut("bankTransactions", Object.assign({}, originalData._linkedBankTxRecord));
        }
        if (Array.isArray(originalData._linkedRepaymentBankTxRecords)) {
          for (const repBt of originalData._linkedRepaymentBankTxRecords) {
            if (repBt && repBt.id) {
              await dbPut("bankTransactions", Object.assign({}, repBt));
              const repAmt = parseFloat(repBt.amount) || 0;
              if (repBt.accountId && repAmt > 0) {
                const repAcc = await dbGet("bankAccounts", repBt.accountId);
                if (repAcc) {
                  repAcc.currentBalance = roundMoney((parseFloat(repAcc.currentBalance) || 0) + repAmt);
                  repAcc.updatedAt = new Date().toISOString();
                  await dbPut("bankAccounts", repAcc);
                }
              }
            }
          }
        }
      } else if (storeName === "staffLeaves") {
        if (originalData.staffId && originalData.startDate) {
          const d1 = new Date(originalData.startDate);
          const days = Math.max(1, parseInt(originalData.days, 10) || 1);
          for (let i = 0; i < days && i < 31; i++) {
            const curD = new Date(d1.getTime() + i * 86400000);
            const ymd = formatDateToYMD(curD);
            await dbPut("staffAttendance", {
              id: `ATT-${ymd}-${originalData.staffId}`,
              staffId: originalData.staffId,
              staffName: originalData.staffName || "Staff",
              date: ymd,
              status: originalData.leaveType === "Unpaid Leave" ? "Unpaid Leave" : "Leave",
              inTime: "-",
              outTime: "-",
              otHours: 0,
              updatedAt: new Date().toISOString()
            });
          }
        }
      } else if (storeName === "damageWriteOffs") {
        const qty = parseFloat(originalData.quantity) || 0;
        const p = await dbGet("products", originalData.productId);
        if (p && qty > 0) {
          const prevStock = parseFloat(p.currentStock) || 0;
          p.currentStock = Math.max(0, roundMoney(prevStock - qty));
          p.updatedAt = new Date().toISOString();
          await dbPut("products", p);
          await dbPut("stockMovements", {
            id: "SM-" + originalData.id,
            productId: p.id,
            productName: p.name,
            type: "Damage Write-Off",
            previousStock: prevStock,
            changeQty: -qty,
            newStock: p.currentStock,
            reason: `Restored Damage Write-Off #${originalData.id}`,
            referenceId: originalData.id,
            date: originalData.date || new Date().toISOString(),
            createdAt: new Date().toISOString()
          });
        }
        if (originalData.postedExpense && parseFloat(originalData.totalLoss) > 0) {
          await dbPut("expenses", {
            id: "EXP-" + originalData.id,
            title: `ড্যামেজ রাইট-অফ: ${originalData.productName} (${qty} ${originalData.unit || 'pcs'})`,
            category: "Damaged / Stock Write-Off",
            amount: parseFloat(originalData.totalLoss) || 0,
            paymentMethod: "Stock Write-Off",
            notes: `Restored Voucher #${originalData.id}`,
            date: String(originalData.date || new Date().toISOString()).slice(0, 10),
            createdAt: originalData.createdAt || new Date().toISOString()
          });
        }
      } else if (storeName === "chequeRegister") {
        const amt = parseFloat(originalData.amount) || 0;
        if (originalData.status === "Cleared" && amt > 0) {
          const accounts = (await dbGetAll("bankAccounts")) || [];
          const targetAcc = originalData.targetBankAccountId ? await dbGet("bankAccounts", originalData.targetBankAccountId) : accounts[0];
          if (targetAcc) {
            if (originalData.chequeType === "Receivable") {
              targetAcc.currentBalance = roundMoney((parseFloat(targetAcc.currentBalance) || 0) + amt);
              await dbPut("bankAccounts", targetAcc);
              if (originalData.partyId) {
                const cust = await dbGet("customers", originalData.partyId);
                if (cust) {
                  cust.dueBalance = Math.max(0, roundMoney((parseFloat(cust.dueBalance) || 0) - amt));
                  await dbPut("customers", cust);
                }
              }
            } else {
              targetAcc.currentBalance = roundMoney((parseFloat(targetAcc.currentBalance) || 0) - amt);
              await dbPut("bankAccounts", targetAcc);
              if (originalData.partyId) {
                const sup = await dbGet("suppliers", originalData.partyId);
                if (sup) {
                  sup.dueBalance = Math.max(0, roundMoney((parseFloat(sup.dueBalance) || 0) - amt));
                  await dbPut("suppliers", sup);
                }
              }
            }
          }
          if (originalData._linkedBankTxRecord && originalData._linkedBankTxRecord.id) {
            await dbPut("bankTransactions", Object.assign({}, originalData._linkedBankTxRecord));
          }
          if (originalData._linkedPayRecord && originalData._linkedPayRecord.id) {
            const payStore = originalData.chequeType === "Receivable" ? "customerPayments" : "supplierPayments";
            await dbPut(payStore, Object.assign({}, originalData._linkedPayRecord));
          }
        }
      } else if (storeName === "stockAudits") {
        if (Array.isArray(originalData.adjustments)) {
          for (const adj of originalData.adjustments) {
            const diff = parseFloat(adj.variance) || 0;
            if (Math.abs(diff) > 0.0001 && adj.productId) {
              await recordStockMovement(
                adj.productId,
                "Physical Stock Audit (Restored)",
                diff,
                `Restored Stock Audit #${originalData.id}`,
                originalData.id,
                originalData.date || new Date().toISOString()
              );
            }
          }
        }
        if (originalData._linkedExpenseRecord) {
          const expCopy = Object.assign({}, originalData._linkedExpenseRecord);
          await dbPut("expenses", expCopy);
        }
      } else if (storeName === "cashClosings") {
        if (originalData._linkedBankTxRecord) {
          const btCopy = Object.assign({}, originalData._linkedBankTxRecord);
          await dbPut("bankTransactions", btCopy);
          if (btCopy.accountId) {
            const acc = await dbGet("bankAccounts", btCopy.accountId);
            if (acc) {
              acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) + (parseFloat(btCopy.amount) || 0));
              acc.updatedAt = new Date().toISOString();
              await dbPut("bankAccounts", acc);
            }
          }
        }
        if (originalData._linkedSurplusRecord) {
          await dbPut("income", Object.assign({}, originalData._linkedSurplusRecord));
        }
        if (originalData._linkedShortageRecord) {
          await dbPut("expenses", Object.assign({}, originalData._linkedShortageRecord));
        }
      } else if (storeName === "deliveries") {
        if (originalData._linkedCodPaymentRecord) {
          const cpCopy = Object.assign({}, originalData._linkedCodPaymentRecord);
          await dbPut("customerPayments", cpCopy);
          const codAmt = parseFloat(cpCopy.amount) || 0;
          if (cpCopy.customerId && codAmt > 0) {
            const cust = await dbGet("customers", cpCopy.customerId);
            if (cust) {
              cust.dueBalance = Math.max(0, roundMoney((parseFloat(cust.dueBalance) || 0) - codAmt));
              cust.updatedAt = new Date().toISOString();
              await dbPut("customers", cust);
            }
          }
          if (originalData.invoiceNo && codAmt > 0) {
            const inv = await dbGet("invoices", originalData.invoiceNo) || (await dbGetAll("invoices")).find(i => i.invoiceNo === originalData.invoiceNo);
            if (inv) {
              inv.paidAmount = roundMoney((parseFloat(inv.paidAmount) || 0) + codAmt);
              inv.dueAmount = Math.max(0, roundMoney((parseFloat(inv.dueAmount) || 0) - codAmt));
              await dbPut("invoices", inv);
              await dbPut("sales", inv);
            }
          }
        }
        if (originalData._linkedDlvExpenseRecord) {
          await dbPut("expenses", Object.assign({}, originalData._linkedDlvExpenseRecord));
        }
      } else if (storeName === "warrantyClaims") {
        if (Array.isArray(originalData._linkedIncomeRecords)) {
          for (const incRec of originalData._linkedIncomeRecords) {
            if (incRec && incRec.id) {
              await dbPut("income", Object.assign({}, incRec));
            }
          }
        }
        if (Array.isArray(originalData._linkedBankTxRecords)) {
          for (const btRec of originalData._linkedBankTxRecords) {
            if (btRec && btRec.id) {
              await dbPut("bankTransactions", Object.assign({}, btRec));
              if (btRec.accountId && (parseFloat(btRec.amount) || 0) > 0) {
                const acc = await dbGet("bankAccounts", btRec.accountId);
                if (acc) {
                  acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) + (parseFloat(btRec.amount) || 0));
                  acc.updatedAt = new Date().toISOString();
                  await dbPut("bankAccounts", acc);
                }
              }
            }
          }
        }
      } else if (storeName === "fixedAssets") {
        const faCost = parseFloat(originalData.purchaseCost) || 0;
        if ((originalData.paymentMethod === "Bank" || originalData.paymentMethod === "MFS") && originalData.bankAccountId && faCost > 0) {
          const acc = await dbGet("bankAccounts", originalData.bankAccountId);
          if (acc) {
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - faCost);
            acc.updatedAt = new Date().toISOString();
            await dbPut("bankAccounts", acc);
          }
        }
        if (originalData._linkedBankTxRecord && originalData._linkedBankTxRecord.id) {
          await dbPut("bankTransactions", Object.assign({}, originalData._linkedBankTxRecord));
        }
        if (originalData._linkedDisposalBankTxRecord && originalData._linkedDisposalBankTxRecord.id) {
          const dispBt = Object.assign({}, originalData._linkedDisposalBankTxRecord);
          await dbPut("bankTransactions", dispBt);
          const dispAmt = parseFloat(dispBt.amount) || 0;
          if (dispBt.accountId && dispAmt > 0) {
            const dispAcc = await dbGet("bankAccounts", dispBt.accountId);
            if (dispAcc) {
              dispAcc.currentBalance = roundMoney((parseFloat(dispAcc.currentBalance) || 0) + dispAmt);
              dispAcc.updatedAt = new Date().toISOString();
              await dbPut("bankAccounts", dispAcc);
            }
          }
        }
      }

      if (window.AccountingEngine && typeof window.AccountingEngine.onRecordPut === "function") {
        await window.AccountingEngine.onRecordPut(storeName, originalData);
      }
      return true;
    },

    async restoreFromRecycleBin(binId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      this.guardAction("security.recycle_bin_restore", isBn ? "রিসাইকেল বিন থেকে রেকর্ড রিস্টোর" : "Restore from Recycle Bin", async () => {
        const binItem = await dbGet("recycleBin", binId);
        if (!binItem) {
          showToast(_txt("Item not found in Recycle Bin", "রিসাইকেল বিনে আইটেম পাওয়া যায়নি"), "warning");
          return;
        }

        const storeName = binItem.originalStore;
        const originalData = binItem.data;
        if (!storeName || !originalData) {
          showToast(_txt("Error: Original data not found", "ত্রুটি: মূল তথ্য পাওয়া যায়নি"), "danger");
          return;
        }

        // Confirm restore with the user
        const confirmRestore = await App.confirmAction({
          title: isBn ? "রিসাইকেল বিন থেকে রিস্টোর নিশ্চিতকরণ" : "Confirm Restore from Recycle Bin",
          message: isBn ? `আপনি কি "${binItem.title}" রেকর্ডটি পুনরায় মূল তালিকায় রিস্টোর করতে চান?` : `Are you sure you want to restore "${binItem.title}"?`,
          details: isBn ? "রিস্টোর করার সাথে সাথে সংশ্লিষ্ট স্টক, বকেয়া, ব্যাংক ব্যালেন্স এবং জেনারেল লেজার স্বয়ংক্রিয়ভাবে পূর্বাবস্থায় সমন্বয় হবে।" : "All linked stock, party dues, bank balances, and General Ledger entries will be automatically restored.",
          confirmText: isBn ? "↩️ হ্যাঁ, রিস্টোর করুন" : "↩️ Yes, Restore",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: false,
          icon: "♻️"
        });
        if (!confirmRestore) return;

        // Ask for PIN code if security lock is configured in settings
        if (isPinActive()) {
          const pinOk = await window.App.requestPinUnlock(
            "রিস্টোর অনুমোদন",
            `"${binItem.title}" রিস্টোর করে ফিরিয়ে নেওয়ার জন্য আপনার নিরাপত্তা পাসওয়ার্ড দিন:`
          );
          if (!pinOk) return;
        }

        const lookupId = binItem.originalId || originalData.id || originalData.invoiceNo;
        const existing = lookupId ? await dbGet(storeName, lookupId) : null;
        if (existing) {
          const ok = await App.confirmAction({
            title: "রেকর্ড প্রতিস্থাপন নিশ্চিতকরণ",
            message: `একই আইডি (${lookupId}) বিশিষ্ট একটি রেকর্ড বর্তমানে মূল তালিকায় বিদ্যমান রয়েছে।`,
            details: "আপনি কি বর্তমান রেকর্ডটি প্রতিস্থাপন করে রিস্টোর করতে চান?",
            confirmText: "হ্যাঁ, ওভাররাইট করুন",
            cancelText: "বাতিল",
            danger: true,
            icon: "⚠️"
          });
          if (!ok) return;
        }

        await this._restoreBinItemWithSideEffects(binItem);

        await dbDelete("recycleBin", binId);
        await logAudit("Restored from Recycle Bin", binId, `${storeName} [${lookupId}]: ${binItem.title}`);
        await this.updateRecycleBinBadge();

        showToast(`"${binItem.title}" সফলভাবে মূল তালিকায় ফিরিয়ে নেওয়া হয়েছে!`, "success");
        if (this.currentView === "recycle_bin" || this.currentView === "recyclebin") {
          renderRecycleBin(document.getElementById("viewContainer"));
        } else if (this.currentView === "invoices" && typeof renderInvoices === "function") {
          renderInvoices(document.getElementById("viewContainer"));
        }
      });
    },

    async restoreAllFromRecycleBin() {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      this.guardAction("security.recycle_bin_restore", isBn ? "রিসাইকেল বিনের সব রিস্টোর" : "Restore All from Recycle Bin", async () => {
        const all = await dbGetAll("recycleBin");
        if (!all || all.length === 0) {
          showToast(_txt("Recycle Bin is empty", "রিসাইকেল বিন খালি"), "info");
          return;
        }
        const ok = await App.confirmAction({
          title: "সকল রেকর্ড রিস্টোর",
          message: `আপনি কি রিসাইকেল বিনে থাকা সকল (${all.length} টি) আইটেম তাদের পূর্বের তালিকায় ফিরিয়ে নিতে চান?`,
          details: "সকল রেকর্ডের সাথে সংশ্লিষ্ট স্টক, বকেয়া, ব্যাংক ব্যালেন্স ও ডাবল-এন্ট্রি খতিয়ান স্বয়ংক্রিয়ভাবে পুনরুদ্ধার হবে।",
          confirmText: "↩️ সব রিস্টোর করুন",
          cancelText: "বাতিল",
          danger: false,
          icon: "↩️"
        });
        if (!ok) return;

        // Ask for PIN code if security lock is configured in settings
        if (isPinActive()) {
          const pinOk = await window.App.requestPinUnlock(
            "সব রিস্টোর করার অনুমোদন",
            `রিসাইকেল বিনের সকল (${all.length} টি) রেকর্ড রিস্টোর করার জন্য আপনার নিরাপত্তা পাসওয়ার্ড দিন:`
          );
          if (!pinOk) return;
        }

        let restoredCount = 0;
        for (const binItem of all) {
          try {
            if (binItem.originalStore && binItem.data) {
              await this._restoreBinItemWithSideEffects(binItem);
              await dbDelete("recycleBin", binItem.id);
              restoredCount++;
            }
          } catch(err) {
            console.error("Restore error:", err);
          }
        }

        await logAudit("Bulk Restored from Recycle Bin", "All", `Successfully restored ${restoredCount} items back to original stores`);
        await this.updateRecycleBinBadge();
        showToast(`${restoredCount} টি রেকর্ড সফলভাবে রিস্টোর করা হয়েছে!`, "success");
        if (this.currentView === "recycle_bin" || this.currentView === "recyclebin") {
          renderRecycleBin(document.getElementById("viewContainer"));
        }
      });
    },

    async permanentlyDeleteFromBin(binId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      this.guardAction("security.recycle_bin_restore", isBn ? "রিসাইকেল বিন থেকে স্থায়ীভাবে মুছে ফেলা" : "Permanently Delete from Recycle Bin", async () => {
        const binItem = await dbGet("recycleBin", binId);
        if (!binItem) return;
        const ok = await App.confirmAction({
          title: "স্থায়ীভাবে মুছে ফেলার সতর্কতা",
          message: `"${binItem.title}" চিরতরে মুছে ফেলা হবে।`,
          details: "এটি আর কখনোই রিস্টোর বা পুনরুদ্ধার করা সম্ভব হবে না। আপনি কি সম্পূর্ণ নিশ্চিত?",
          confirmText: "❌ হ্যাঁ, চিরতরে মুছুন",
          cancelText: "বাতিল",
          danger: true,
          icon: "⚠️"
        });
        if (!ok) return;

        // Ask for PIN code if security lock is configured in settings
        if (isPinActive()) {
          const pinOk = await window.App.requestPinUnlock(
            "স্থায়ী ডিলিট অনুমোদন",
            `"${binItem.title}" চিরতরে মুছে ফেলার জন্য আপনার নিরাপত্তা পাসওয়ার্ড দিন:`
          );
          if (!pinOk) return;
        }

        await dbDelete("recycleBin", binId);
        await logAudit("Permanently Deleted", binId, `${binItem.originalStore}: ${binItem.title}`);
        await this.updateRecycleBinBadge();

        showToast("আইটেমটি স্থায়ীভাবে মুছে ফেলা হয়েছে", "info");
        if (this.currentView === "recycle_bin" || this.currentView === "recyclebin") {
          renderRecycleBin(document.getElementById("viewContainer"));
        }
      });
    },

    async emptyRecycleBin() {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      this.guardAction("security.recycle_bin_restore", isBn ? "রিসাইকেল বিন সম্পূর্ণ খালি করা" : "Empty Recycle Bin", async () => {
        const all = await dbGetAll("recycleBin");
        if (!all || all.length === 0) {
          showToast(_txt("Recycle Bin is already empty", "রিসাইকেল বিন ইতিমধ্যেই খালি"), "info");
          return;
        }
        const ok = await App.confirmAction({
          title: "রিসাইকেল বিন খালি করার চূড়ান্ত সতর্কতা",
          message: `রিসাইকেল বিনের সকল (${all.length} টি) রেকর্ড চিরতরে মুছে ফেলা হবে।`,
          details: "এই কাজটি আর কোনোভাবেই আনডু করা যাবে না। আপনি কি সম্পূর্ণ রিসাইকেল বিন খালি করতে চান?",
          confirmText: "🗑️ হ্যাঁ, সম্পূর্ণ খালি করুন",
          cancelText: "বাতিল",
          danger: true,
          icon: "⚠️"
        });
        if (!ok) return;

        // Ask for PIN code if security lock is configured in settings
        if (isPinActive()) {
          const pinOk = await window.App.requestPinUnlock(
            "রিসাইকেল বিন খালি করার অনুমোদন",
            "রিসাইকেল বিনের সব আইটেম চিরতরে মুছে ফেলার জন্য আপনার নিরাপত্তা পাসওয়ার্ড দিন:"
          );
          if (!pinOk) return;
        }

        await dbClear("recycleBin");
        await logAudit("Recycle Bin Emptied", "All", `Purged all ${all.length} items permanently`);
        await this.updateRecycleBinBadge();

        showToast(_txt("Recycle Bin cleared completely", "রিসাইকেল বিন সম্পূর্ণ খালি করা হয়েছে"), "success");
        if (this.currentView === "recycle_bin" || this.currentView === "recyclebin") {
          renderRecycleBin(document.getElementById("viewContainer"));
        }
      });
    },

    async updateRecycleBinBadge() {
      try {
        const binEl = document.getElementById("headerRecycleBinCount");
        if (!binEl) return;
        const items = (await dbGetAll("recycleBin")) || [];
        const seen = new Set();
        let uniqueCount = 0;
        for (const item of items) {
          const dedupKey = (item.originalStore || "") + "::" + String(item.originalId || item.id);
          if (!seen.has(dedupKey)) {
            seen.add(dedupKey);
            uniqueCount++;
          }
        }
        if (uniqueCount > 0) {
          binEl.textContent = uniqueCount > 99 ? "99+" : uniqueCount;
          binEl.style.display = "inline-flex";
        } else {
          binEl.style.display = "none";
        }
      } catch(e) {}
    },

    getRecycleBinTypeInfo(storeName, itemType) {
      if (itemType === "combo_pack") {
        return { icon: "🎁", label: _txt("Combo Pack", "কম্বো প্যাক"), badgeClass: "bg-purple-lt c-purple" };
      }
      const map = {
        products: { icon: "🛍️", label: _txt("Products", "পণ্য"), badgeClass: "bg-primary-lt c-primary" },
        expenses: { icon: "💸", label: _txt("Expenses", "খরচ"), badgeClass: "bg-danger-lt c-danger" },
        income: { icon: "💰", label: _txt("Other Income", "অন্যান্য আয়"), badgeClass: "bg-success-lt c-success" },
        customers: { icon: "👥", label: _txt("Customers", "কাস্টমার"), badgeClass: "bg-info-lt c-info" },
        suppliers: { icon: "🏢", label: _txt("Suppliers", "মহাজন / সাপ্লায়ার"), badgeClass: "bg-warning-lt c-warning" },
        invoices: { icon: "🧾", label: _txt("Sales Invoice", "বিক্রয় চালান"), badgeClass: "bg-primary-lt c-primary" },
        sales: { icon: "🧾", label: _txt("Sales Invoice", "বিক্রয় চালান"), badgeClass: "bg-primary-lt c-primary" },
        purchases: { icon: "🚚", label: _txt("Purchase Invoice", "ক্রয় চালান"), badgeClass: "bg-purple-lt c-purple" },
        salesReturns: { icon: "↩️", label: _txt("Sales Return", "বিক্রয় ফেরত"), badgeClass: "bg-danger-lt c-danger" },
        purchaseReturns: { icon: "📤", label: _txt("Purchase Return", "ক্রয় ফেরত"), badgeClass: "bg-warning-lt c-warning" },
        customerPayments: { icon: "💵", label: _txt("Due Collection", "বাকি আদায়"), badgeClass: "bg-success-lt c-success" },
        supplierPayments: { icon: "💳", label: _txt("Supplier Payment", "মহাজন দেনা পরিশোধ"), badgeClass: "bg-info-lt c-info" },
        capital: { icon: "💼", label: _txt("Capital / Drawing", "মূলধন / উত্তোলন"), badgeClass: "bg-primary-lt c-primary" },
        categories: { icon: "📑", label: _txt("Category", "ক্যাটাগরি"), badgeClass: "bg-info-lt c-info" },
        units: { icon: "⚖️", label: _txt("Unit", "পরিমাপ একক"), badgeClass: "bg-warning-lt c-warning" },
        recurringTransactions: { icon: "📅", label: _txt("Fixed Bill Schedule", "ফিক্সড বিল শিডিউল"), badgeClass: "bg-primary-lt c-primary" },
        bankAccounts: { icon: "🏦", label: _txt("Bank Account", "ব্যাংক অ্যাকাউন্ট"), badgeClass: "bg-primary-lt c-primary" },
        bankTransactions: { icon: "💳", label: _txt("Bank Transaction", "ব্যাংক লেনদেন"), badgeClass: "bg-info-lt c-info" },
        vat_ledger: { icon: "🏛️", label: _txt("VAT / Tax Record", "ভ্যাট / ট্যাক্স রেকর্ড"), badgeClass: "bg-purple-lt c-purple" },
        users: { icon: "👤", label: _txt("Staff User", "স্টাফ ব্যবহারকারী"), badgeClass: "bg-warning-lt c-warning" },
        staffPayroll: { icon: "🧑‍💼", label: _txt("Staff Payroll", "স্টাফ বেতন ও অগ্রিম"), badgeClass: "bg-primary-lt c-primary" },
        staffLoans: { icon: "🏦", label: _txt("Staff Loan", "স্টাফ লোন"), badgeClass: "bg-warning-lt c-warning" },
        staffLeaves: { icon: "🏖️", label: _txt("Staff Leave", "স্টাফ ছুটি"), badgeClass: "bg-info-lt c-info" },
        quotations: { icon: "📝", label: _txt("Price Quotation", "প্রাইস কোটেশন"), badgeClass: "bg-primary-lt c-primary" },
        purchaseOrders: { icon: "📋", label: _txt("Purchase Order (PO)", "ক্রয় অর্ডার (PO)"), badgeClass: "bg-purple-lt c-purple" },
        warrantyClaims: { icon: "🛡️", label: _txt("Warranty Claim", "ওয়ারেন্টি ও সার্ভিস জব"), badgeClass: "bg-warning-lt c-warning" },
        damageWriteOffs: { icon: "⚖️", label: _txt("Damage Write-Off", "ড্যামেজ রাইট-অফ"), badgeClass: "bg-danger-lt c-danger" },
        chequeRegister: { icon: "💳", label: _txt("Cheque / PDC", "চেক রেজিস্টার"), badgeClass: "bg-info-lt c-info" },
        discountCoupons: { icon: "🎟️", label: _txt("Discount Coupon", "ডিসকাউন্ট কুপন"), badgeClass: "bg-success-lt c-success" },
        fixedAssets: { icon: "🏢", label: _txt("Fixed Asset", "স্থায়ী সম্পদ"), badgeClass: "bg-primary-lt c-primary" }
      };
      return map[storeName] || map[itemType] || { icon: "📦", label: storeName ? _txt(storeName, storeName) : _txt("Record", "রেকর্ড"), badgeClass: "bg-info-lt c-info" };
    },

    setRecycleBinTabFilter(tab) {
      this.recycleBinFilterTab = tab;
      setActivePage("recycle_bin", 1);
      if (this.currentView === "recycle_bin" || this.currentView === "recyclebin") {
        renderRecycleBin(document.getElementById("viewContainer"));
      }
    },

    handleRecycleBinSearch(query) {
      this.recycleBinSearchQuery = query;
      setActivePage("recycle_bin", 1);
      if (typeof window !== "undefined" && window.event && (window.event.isComposing || this._isImeComposing)) return;
      if (this.currentView === "recycle_bin" || this.currentView === "recyclebin") {
        renderRecycleBin(document.getElementById("viewContainer"));
      }
    },

    async viewBinItemDetails(binId) {
      const item = await dbGet("recycleBin", binId);
      if (!item) return;

      const delTime = new Date(item.deletedAt || Date.now()).getTime();
      const expTime = item.expiresAt ? new Date(item.expiresAt).getTime() : (delTime + 30 * 24 * 60 * 60 * 1000);
      const daysLeft = Math.max(0, Math.ceil((expTime - Date.now()) / (1000 * 60 * 60 * 24)));
      const typeInfo = this.getRecycleBinTypeInfo(item.originalStore, item.itemType);

      const html = `
        <div class="modal-header">
          <h3 style="font-size:16px; font-weight:700; display:flex; align-items:center; gap:8px;">
            <span>🗑️</span>
            <span>মুছে ফেলা আইটেমের বিবরণ</span>
          </h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); padding:14px; border-radius:8px; border:1px solid var(--border-color); margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; align-items:center;">
              <span style="font-size:12px; color:var(--text-muted);">আইটেম শিরোনাম:</span>
              <span style="font-weight:700; font-size:14px; color:var(--text-main);">${escapeHtml(item.title)}</span>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; align-items:center;">
              <span style="font-size:12px; color:var(--text-muted);">ধরন / খাতা:</span>
              <span class="stat-badge ${typeInfo.badgeClass}" style="font-weight:700; font-size:11px;">${typeInfo.icon} ${typeInfo.label} (${item.originalStore})</span>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; align-items:center;">
              <span style="font-size:12px; color:var(--text-muted);">মুছে ফেলার সময়:</span>
              <span style="font-size:12.5px; font-weight:600;">${formatDate(item.deletedAt)} ${formatTime(item.deletedAt)}</span>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; align-items:center;">
              <span style="font-size:12px; color:var(--text-muted);">স্বয়ংক্রিয় স্থায়ী বিলুপ্তি:</span>
              <span style="font-size:12px; font-weight:700;" class="stat-badge ${daysLeft <= 7 ? 'bg-danger-lt c-danger' : 'bg-info-lt c-info'}">⏳ আর ${daysLeft} দিন পর বিলুপ্ত হবে</span>
            </div>
            ${item.summary ? `
              <div style="border-top:1px dashed var(--border-color); padding-top:8px; margin-top:8px;">
                <span style="font-size:12px; color:var(--text-muted);">সংক্ষেপ:</span>
                <div style="font-weight:600; color:var(--text-main); font-size:13px; margin-top:2px;">${escapeHtml(item.summary)}</div>
              </div>
            ` : ''}
          </div>

          <div style="margin-bottom:16px;">
            <div style="font-size:12px; font-weight:700; margin-bottom:6px; color:var(--text-muted);">সংরক্ষিত ডাটা স্ট্রাকচার:</div>
            <pre style="background:var(--bg-surface); padding:12px; border-radius:6px; border:1px solid var(--border-color); font-size:11.5px; max-height:180px; overflow:auto; color:var(--text-main); font-family:monospace;">${escapeHtml(JSON.stringify(item.data, null, 2))}</pre>
          </div>

          <div style="display:flex; justify-content:space-between; gap:10px; flex-wrap:wrap;">
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.permanentlyDeleteFromBin('${item.id}');">
              ❌ স্থায়ীভাবে মুছুন
            </button>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-outline" onclick="App.closeModal()">বন্ধ করুন</button>
              <button class="btn btn-primary" onclick="App.closeModal(); App.restoreFromRecycleBin('${item.id}');">
                ↩️ তালিকায় রিস্টোর করুন
              </button>
            </div>
          </div>
        </div>
      `;
      this.openModal(html);
    },

    // POS Cart Operations
    async addToCart(productIdOrProduct) {
      if (!this.cart) this.cart = [];
      const pId = (typeof productIdOrProduct === "object" && productIdOrProduct !== null) ? productIdOrProduct.id : productIdOrProduct;
      let product = (typeof productIdOrProduct === "object" && productIdOrProduct !== null && productIdOrProduct.name)
        ? productIdOrProduct
        : await dbGet("products", pId);

      if (!product && pId) {
        try {
          const allProds = await dbGetAll("products");
          product = allProds.find(p => String(p.id) === String(pId) || (p.barcode && String(p.barcode) === String(pId)) || (p.sku && String(p.sku) === String(pId)));
        } catch(e) {}
      }

      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      if (!product) {
        showToast(isBn ? "পণ্যটি খুঁজে পাওয়া যায়নি" : "Product not found", "warning");
        return;
      }
      const productId = product.id;

      const currentStock = parseFloat(product.currentStock !== undefined ? product.currentStock : product.stock) || 0;
      const unit = product.unit || "pcs";
      const existing = this.cart.find(i => String(i.productId) === String(productId));

      if (currentStock <= 0) {
        showToast(
          isBn ? `⚠️ "${product.name}" এর স্টক শেষ!` : `⚠️ "${product.name}" is out of stock!`,
          "warning"
        );
        return;
      }

      // Check Expiry Date Warning
      if (product.expiryDate) {
        const expTime = new Date(product.expiryDate).getTime();
        const todayTime = new Date().setHours(0, 0, 0, 0);
        if (expTime < todayTime) {
          showToast(`🛑 ${_txt("WARNING: Product has EXPIRED on", "সতর্কতা: এই পণ্যের মেয়াদ ইতিমধ্যে শেষ হয়েছে")} (${product.expiryDate})! "${product.name}"`, "danger");
        }
      }

      if (existing) {
        const currentQty = parseFloat(existing.quantity) || 0;
        if (currentQty >= currentStock) {
          showToast(
            isBn
              ? `⚠️ স্টকে পর্যাপ্ত পণ্য নেই! "${product.name}" এর সর্বোচ্চ মজুদ: ${currentStock} ${unit}`
              : `⚠️ Insufficient stock! "${product.name}" max available: ${currentStock} ${unit}`,
            "warning"
          );
          return;
        }
        existing.quantity = currentQty + 1;
        existing.stock = currentStock;
      } else {
        if (typeof App.triggerHaptic === "function") App.triggerHaptic([35]);
        const retailPrice = parseFloat(product.sellingPrice) || 0;
        const wholesalePrice = parseFloat(product.wholesalePrice) || 0;
        const useWholesale = this.posPriceMode === "wholesale" && wholesalePrice > 0;
        this.cart.push({
          productId: product.id,
          name: product.name,
          price: useWholesale ? wholesalePrice : retailPrice,
          retailPrice: retailPrice,
          wholesalePrice: wholesalePrice,
          purchasePrice: parseFloat(product.purchasePrice !== undefined ? product.purchasePrice : (product.buyPrice !== undefined ? product.buyPrice : (product.costPrice || 0))) || 0,
          unit: product.unit || "pcs",
          quantity: 1,
          discount: 0,
          stock: currentStock,
          hasWarranty: !!(product.hasWarranty || product.hasSerial),
          requiresSerial: !!product.requiresSerial,
          warrantyPeriod: product.defaultWarranty || product.warrantyPeriod || "",
          serialNumber: "",
          showWarrantyInput: !!(product.hasWarranty || product.hasSerial)
        });
      }

      if (!this.posTaxRateManual && (this.posTaxRate === undefined || this.posTaxRate === null || this.posTaxRate === 0)) {
        if (this.settings && parseFloat(this.settings.taxRate) > 0) {
          this.posTaxRate = parseFloat(this.settings.taxRate);
        }
      }

      this.syncPercentDiscountIfNeeded();
      this.posPaid = null; // reset to auto-calculate grand total
      showToast(
        isBn ? `${product.name} কার্টে যোগ হয়েছে` : `${product.name} added to cart`,
        "success"
      );
      if (this.currentView === "sales") {
        renderSalesPOS(document.getElementById("viewContainer"));
        setTimeout(() => {
          const cartBadge = document.querySelector(".pos-cart-badge, .pos-cart-summary, #posCartBadge");
          if (cartBadge) {
            cartBadge.classList.remove("cart-bump");
            void cartBadge.offsetWidth;
            cartBadge.classList.add("cart-bump");
          }
        }, 30);
      }
    },

    syncPercentDiscountIfNeeded() {
      if (this.posDiscountType === "percent") {
        const subtotal = roundMoney((this.cart || []).reduce((sum, item) => sum + (item.price * item.quantity - (parseFloat(item.discount) || 0)), 0));
        const pct = Math.min(100, Math.max(0, parseFloat(this.posDiscountPercent) || 0));
        this.posDiscount = roundMoney((subtotal * pct) / 100);
      }
    },

    updateCartItemRowLive(idx) {
      if (!this.cart || !this.cart[idx]) return;
      const item = this.cart[idx];
      const itemTotal = roundMoney((item.price * item.quantity) - (parseFloat(item.discount) || 0));
      const totalEl = document.getElementById(`cartItemTotal_${idx}`);
      if (totalEl) {
        totalEl.textContent = formatMoney(itemTotal);
      }
      const totalCartQty = this.cart.reduce((sum, i) => sum + (parseFloat(i.quantity) || 0), 0);
      const badgeEl = document.getElementById("posCartBadge");
      if (badgeEl) {
        badgeEl.textContent = Math.round(totalCartQty * 1000) / 1000;
      }
    },

    async setPosPriceMode(mode) {
      const targetMode = mode === "wholesale" ? "wholesale" : "retail";
      this.posPriceMode = targetMode;
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      if (Array.isArray(this.cart) && this.cart.length > 0) {
        const allProds = this.cachedProducts || await dbGetAll("products");
        this.cart.forEach(item => {
          const prod = (allProds || []).find(p => String(p.id) === String(item.productId));
          const rPrice = item.retailPrice !== undefined ? parseFloat(item.retailPrice) : (prod ? parseFloat(prod.sellingPrice) || 0 : item.price);
          const wPrice = item.wholesalePrice !== undefined ? parseFloat(item.wholesalePrice) : (prod ? parseFloat(prod.wholesalePrice) || 0 : 0);
          item.retailPrice = rPrice;
          item.wholesalePrice = wPrice;
          if (targetMode === "wholesale" && wPrice > 0) {
            item.price = wPrice;
          } else {
            item.price = rPrice;
          }
        });
      }
      this.syncPercentDiscountIfNeeded();
      this.posPaid = null;
      showToast(
        targetMode === "wholesale"
          ? (isBn ? "📦 পাইকারি মূল্য (Wholesale) মোড চালু হয়েছে" : "📦 Switched to Wholesale Price mode")
          : (isBn ? "🛍️ খুচরা মূল্য (Retail) মোড চালু হয়েছে" : "🛍️ Switched to Retail Price mode"),
        "info"
      );
      if (this.currentView === "sales") renderSalesPOS(document.getElementById("viewContainer"));
    },

    setCartItemPrice(idx, val, isTyping = false) {
      if (!this.cart || !this.cart[idx]) return;
      const newPrice = Math.max(0, parseFloat(val) || 0);
      this.cart[idx].price = newPrice;
      this.syncPercentDiscountIfNeeded();
      this.posPaid = null;
      this.updateCartItemRowLive(idx);
      this.updatePosTotalsLive();
    },

    setCartItemQuantityLive(idx, val) {
      if (!this.cart || !this.cart[idx]) return;
      const item = this.cart[idx];
      let q = parseFloat(val);
      if (isNaN(q) || q <= 0) return;
      const maxStock = parseFloat(item.stock) || 0;
      if (maxStock > 0 && q > maxStock) {
        q = maxStock;
      }
      item.quantity = Math.round(q * 1000) / 1000;
      this.syncPercentDiscountIfNeeded();
      this.posPaid = null;
      this.updateCartItemRowLive(idx);
      this.updatePosTotalsLive();
    },

    reduceFromCart(productId) {
      if (!this.cart) return;
      const existing = this.cart.find(i => String(i.productId) === String(productId));
      if (!existing) return;
      existing.quantity -= 1;
      if (existing.quantity <= 0) {
        this.cart = this.cart.filter(i => String(i.productId) !== String(productId));
      }
      this.syncPercentDiscountIfNeeded();
      this.posPaid = null;
      if (this.currentView === "sales") renderSalesPOS(document.getElementById("viewContainer"));
    },

    removeFromCartByProductId(productId) {
      if (!this.cart) return;
      this.cart = this.cart.filter(i => String(i.productId) !== String(productId));
      this.syncPercentDiscountIfNeeded();
      this.posPaid = null;
      if (this.currentView === "sales") renderSalesPOS(document.getElementById("viewContainer"));
    },

    removeCartItem(idx) {
      this.cart.splice(idx, 1);
      this.syncPercentDiscountIfNeeded();
      this.posPaid = null;
      if (this.currentView === "sales") renderSalesPOS(document.getElementById("viewContainer"));
    },

    async updateCartQty(idx, change) {
      if (this.cart[idx]) {
        const item = this.cart[idx];
        const currentQty = parseFloat(item.quantity) || 1;
        const newQty = currentQty + change;
        if (newQty <= 0) {
          this.removeCartItem(idx);
          return;
        }

        const product = await dbGet("products", item.productId);
        const maxStock = product ? (parseFloat(product.currentStock) || 0) : (parseFloat(item.stock) || 0);

        if (change > 0 && newQty > maxStock) {
          showToast(`⚠️ স্টকে পর্যাপ্ত পণ্য নেই! "${item.name}" এর সর্বোচ্চ মজুদ: ${maxStock} ${item.unit || 'pcs'}`, "warning");
          return;
        }

        item.quantity = newQty;
        item.stock = maxStock;
        this.syncPercentDiscountIfNeeded();
        this.posPaid = null;
        if (this.currentView === "sales") renderSalesPOS(document.getElementById("viewContainer"));
      }
    },

    async setCartItemQuantity(idx, val) {
      if (this.cart[idx]) {
        const item = this.cart[idx];
        let q = parseFloat(val);
        if (isNaN(q) || q <= 0) {
          q = 0.001;
        } else {
          q = Math.round(q * 1000) / 1000;
        }

        const product = await dbGet("products", item.productId);
        const maxStock = product ? (parseFloat(product.currentStock !== undefined ? product.currentStock : product.stock) || 0) : (parseFloat(item.stock) || 0);

        if (q > maxStock) {
          item.quantity = maxStock > 0 ? maxStock : 0.001;
          showToast(`⚠️ স্টকে পর্যাপ্ত পণ্য নেই! "${item.name}" এর সর্বোচ্চ মজুদ: ${maxStock} ${item.unit || 'pcs'}`, "warning");
        } else {
          item.quantity = q;
        }
        item.stock = maxStock;
        this.syncPercentDiscountIfNeeded();
        this.posPaid = null;
        this.updateCartItemRowLive(idx);
        this.updatePosTotalsLive();
      }
    },

    setCartItemDiscount(idx, val, isTyping = false) {
      if (this.cart[idx]) {
        this.cart[idx].discount = Math.max(0, parseFloat(val) || 0);
        this.syncPercentDiscountIfNeeded();
        this.posPaid = null;
        this.updateCartItemRowLive(idx);
        this.updatePosTotalsLive();
      }
    },

    toggleCartItemWarranty(idx) {
      if (this.cart && this.cart[idx]) {
        this.cart[idx].showWarrantyInput = !this.cart[idx].showWarrantyInput;
        if (this.currentView === "sales") {
          const container = document.getElementById("viewContainer");
          if (container) renderSalesPOS(container);
        }
      }
    },

    async clearCart(skipConfirm = false) {
      if (!skipConfirm && Array.isArray(this.cart) && this.cart.length > 0) {
        const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
        const ok = await App.confirmAction({
          title: isBn ? "পজ কার্ট খালি করার নিশ্চিতকরণ" : "Confirm Clear POS Cart",
          message: isBn ? `আপনি কি নিশ্চিত যে কার্টে থাকা সকল (${this.cart.length} টি) পণ্য সরিয়ে কার্ট খালি করতে চান?` : `Are you sure you want to remove all (${this.cart.length}) items from the cart?`,
          confirmText: isBn ? "🧹 হ্যাঁ, কার্ট খালি করুন" : "🧹 Yes, Clear Cart",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: true,
          icon: "🛒"
        });
        if (!ok) return;
      }
      this.cart = [];
      this.posDiscount = 0;
      this.posDiscountPercent = 0;
      this.posInvoiceNote = "";
      this.posPaid = null;
      this.posTaxRateManual = false;
      this.posTaxRate = parseFloat(this.settings?.taxRate) || 0;
      showToast("কার্ট খালি করা হয়েছে");
      if (this.currentView === "sales") renderSalesPOS(document.getElementById("viewContainer"));
    },

    _productComboboxes: {},

    getProductComboboxHtml(config) {
      const id = config.id || "prodCombobox";
      const selectedId = config.selectedId || "";
      const products = config.products || [];
      const placeholder = config.placeholder || "পণ্য খুঁজুন (নাম, বারকোড বা SKU)...";
      const onSelect = config.onSelect || "";
      const style = config.style || "";
      const required = !!config.required;
      const showCost = !!config.showCost;

      if (!this._productComboboxes) this._productComboboxes = {};
      this._productComboboxes[id] = {
        products: products,
        onSelect: onSelect,
        selectedId: selectedId,
        showCost: showCost
      };

      const selProd = (products || []).find(p => String(p.id) === String(selectedId));
      let displayVal = "";
      if (selProd) {
        displayVal = selProd.name || "";
      }

      const esc = (s) => (s || "").toString().replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

      return `
        <div class="product-combobox-wrapper" id="${id}_wrapper" style="${style}">
          <input type="hidden" id="${id}" name="${id}" class="${config.class || ''}" value="${esc(selectedId)}" ${required ? 'required' : ''} />
          <div class="product-combobox-input-group">
            <input type="text"
              id="${id}_search"
              class="form-control product-combobox-input"
              placeholder="${esc(placeholder)}"
              value="${esc(displayVal)}"
              autocomplete="off"
              onfocus="App.openProductCombobox('${id}')"
              onclick="App.openProductCombobox('${id}')"
              oninput="App.filterProductCombobox('${id}', true)"
              onkeydown="App.handleProductComboboxKey('${id}', event)"
            />
            <button type="button" class="product-combobox-clear-btn" title="ক্লিয়ার" onclick="App.clearProductCombobox('${id}')">✕</button>
          </div>
          <div id="${id}_dropdown" class="product-combobox-dropdown" style="display:none;"></div>
        </div>
      `;
    },

    openProductCombobox(id) {
      document.querySelectorAll(".product-combobox-dropdown").forEach(d => {
        if (d.id !== `${id}_dropdown`) d.style.display = "none";
      });

      const dropdown = document.getElementById(`${id}_dropdown`);
      const searchInp = document.getElementById(`${id}_search`);
      if (!dropdown) return;
      dropdown.style.display = "block";

      if (searchInp) {
        try {
          searchInp.select();
        } catch (_) {}
      }

      this.filterProductCombobox(id, false);
    },

    closeProductCombobox(id) {
      const dropdown = document.getElementById(`${id}_dropdown`);
      if (dropdown) {
        setTimeout(() => {
          dropdown.style.display = "none";
        }, 180);
      }
    },

    clearProductCombobox(id) {
      const state = this._productComboboxes ? this._productComboboxes[id] : null;
      const hiddenInp = document.getElementById(id);
      const searchInp = document.getElementById(`${id}_search`);

      if (searchInp) {
        searchInp.value = "";
        searchInp.focus();
      }

      if (hiddenInp) {
        hiddenInp.value = "";
        hiddenInp.dispatchEvent(new Event("change", { bubbles: true }));
      }

      if (state && state.onSelect) {
        if (typeof state.onSelect === "function") {
          state.onSelect("", null);
        } else if (typeof state.onSelect === "string") {
          const fnName = state.onSelect.replace(/^(?:window\.)?App\./, "");
          if (typeof this[fnName] === "function") {
            this[fnName]("", null);
          } else if (typeof window.App[fnName] === "function") {
            window.App[fnName]("", null);
          } else if (typeof window.App[state.onSelect] === "function") {
            window.App[state.onSelect]("", null);
          } else if (typeof window[state.onSelect] === "function") {
            window[state.onSelect]("", null);
          }
        }
      }

      this.openProductCombobox(id);
    },

    filterProductCombobox(id, isExplicitTyping = false) {
      const state = this._productComboboxes ? this._productComboboxes[id] : null;
      const searchInp = document.getElementById(`${id}_search`);
      const dropdown = document.getElementById(`${id}_dropdown`);
      if (!state || !dropdown || !searchInp) return;

      const rawVal = (searchInp.value || "").trim();
      let q = rawVal.toLowerCase();

      const currentSelectedId = document.getElementById(id)?.value || "";
      const selectedProd = (state.products || []).find(p => String(p.id) === String(currentSelectedId));
      const currentLabel = selectedProd ? (selectedProd.name || "").toLowerCase() : "";

      if (!isExplicitTyping || q === currentLabel || (selectedProd && q === (selectedProd.name || "").toLowerCase())) {
        q = "";
      }

      const products = state.products || [];
      const showCost = !!state.showCost;
      const esc = (s) => (s || "").toString().replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

      let html = "";
      let count = 0;

      for (const p of products) {
        const name = p.name || "";
        const barcode = p.barcode || "";
        const sku = p.sku || "";

        const matches = !q ||
          name.toLowerCase().includes(q) ||
          barcode.toLowerCase().includes(q) ||
          sku.toLowerCase().includes(q);

        if (matches) {
          count++;
          if (count > 80) break;

          const isSelected = String(p.id) === String(currentSelectedId);
          const stock = parseFloat(p.currentStock) || 0;
          const minStock = parseFloat(p.minStock) || 5;

          let stockClass = "in-stock";
          let stockText = `${_txt("Stock:", "মজুদ:")} ${stock} ${p.unit || "pcs"}`;
          if (stock <= 0) {
            stockClass = "out-of-stock";
            stockText = _txt("Out of Stock", "স্টক শেষ");
          } else if (stock <= minStock) {
            stockClass = "low-stock";
            stockText = `${_txt("Low Stock:", "কম মজুদ:")} ${stock} ${p.unit || "pcs"}`;
          }

          const price = showCost ? (p.costPrice || p.purchasePrice || 0) : (p.sellingPrice || 0);
          const priceLabel = showCost ? _txt("Cost:", "ক্রয়:") : _txt("Price:", "বিক্রয়:");

          html += `
            <div class="product-combobox-item ${isSelected ? 'selected' : ''}"
              data-id="${p.id}"
              onclick="App.selectProductCombobox('${id}', '${p.id}')"
              style="display: flex; flex-direction: column; align-items: stretch; gap: 4px; padding: 10px 12px;">
              
              <!-- Product Name (wrap naturally) -->
              <div class="product-combobox-item-name" style="font-weight: 700; font-size: 13px; color: var(--text-main); line-height: 1.4; word-break: break-word; text-align: left;">
                ${esc(name)}
              </div>
              
              <!-- Bottom Row containing Metadata and Badges -->
              <div class="product-combobox-item-meta" style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; font-size: 11px; margin-top: 2px; width: 100%;">
                <span style="color: var(--text-muted); font-size: 11px;">
                  ${barcode ? `Barcode: ${barcode}` : sku ? `SKU: ${sku}` : `ID: ${p.id}`}
                </span>
                <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">
                  <span class="product-combobox-badge-stock ${stockClass}">${stockText}</span>
                  <span class="product-combobox-badge-price">${priceLabel} ৳${parseFloat(price).toFixed(2)}</span>
                </div>
              </div>
              
            </div>
          `;
        }
      }

      if (!html) {
        html = `
          <div style="padding:10px; font-size:12px; color:var(--text-muted); text-align:center;">
            ${_txt("No products matched your search", "কোনো পণ্য খুঁজে পাওয়া যায়নি")}
          </div>
        `;
      }

      dropdown.innerHTML = html;
    },

    selectProductCombobox(id, prodId) {
      const state = this._productComboboxes ? this._productComboboxes[id] : null;
      if (!state) return;

      const p = (state.products || []).find(prod => String(prod.id) === String(prodId));
      const hiddenInp = document.getElementById(id);
      const searchInp = document.getElementById(`${id}_search`);

      if (p) {
        if (hiddenInp) {
          hiddenInp.value = p.id;
        }
        if (searchInp) {
          searchInp.value = p.name || "";
        }
      } else {
        if (hiddenInp) hiddenInp.value = "";
        if (searchInp) searchInp.value = "";
      }

      if (hiddenInp) {
        hiddenInp.dispatchEvent(new Event("change", { bubbles: true }));
      }

      if (state && state.onSelect) {
        if (typeof state.onSelect === "function") {
          state.onSelect(prodId, p, id);
        } else if (typeof state.onSelect === "string") {
          const fnName = state.onSelect.replace(/^(?:window\.)?App\./, "");
          if (typeof this[fnName] === "function") {
            this[fnName](prodId, p, id);
          } else if (typeof window.App[fnName] === "function") {
            window.App[fnName](prodId, p, id);
          } else if (typeof window.App[state.onSelect] === "function") {
            window.App[state.onSelect](prodId, p, id);
          } else if (typeof window[state.onSelect] === "function") {
            window[state.onSelect](prodId, p, id);
          }
        }
      }

      this.closeProductCombobox(id);
    },

    handleProductComboboxKey(id, event) {
      const dropdown = document.getElementById(`${id}_dropdown`);
      if (!dropdown) return;

      if (dropdown.style.display === "none") {
        if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter") {
          this.openProductCombobox(id);
          event.preventDefault();
        }
        return;
      }

      const items = dropdown.querySelectorAll(".product-combobox-item");
      if (items.length === 0) return;

      let activeIdx = -1;
      items.forEach((item, idx) => {
        if (item.classList.contains("active")) activeIdx = idx;
      });

      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (activeIdx !== -1) items[activeIdx].classList.remove("active");
        activeIdx = (activeIdx + 1) % items.length;
        items[activeIdx].classList.add("active");
        items[activeIdx].scrollIntoView({ block: "nearest" });
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        if (activeIdx !== -1) items[activeIdx].classList.remove("active");
        activeIdx = (activeIdx - 1 + items.length) % items.length;
        items[activeIdx].classList.add("active");
        items[activeIdx].scrollIntoView({ block: "nearest" });
      } else if (event.key === "Enter") {
        event.preventDefault();
        if (activeIdx !== -1) {
          items[activeIdx].click();
        } else if (items.length === 1) {
          items[0].click();
        }
      } else if (event.key === "Escape") {
        event.preventDefault();
        this.closeProductCombobox(id);
      }
    },

    _customerComboboxes: {},

    getCustomerComboboxHtml(config) {
      const id = config.id || "custCombobox";
      const selectedId = config.selectedId || "";
      const customers = config.customers || [];
      const allowWalkIn = config.allowWalkIn !== false;
      const placeholder = config.placeholder || "কাস্টমার খুঁজুন (নাম বা ফোন)...";
      const onSelect = config.onSelect || "";
      const style = config.style || "";
      const required = !!config.required;

      if (!this._customerComboboxes) this._customerComboboxes = {};
      this._customerComboboxes[id] = {
        customers: customers,
        allowWalkIn: allowWalkIn,
        onSelect: onSelect,
        selectedId: selectedId
      };

      const isWalkInId = (cid) => !cid || cid === "walk-in" || cid === "walk-in-customer" || cid === "c_default";
      const selCust = (customers || []).find(c => String(c.id) === String(selectedId) && !isWalkInId(c.id));
      let displayVal = "";
      if (selCust) {
        displayVal = `${selCust.name}${selCust.phone ? ' (' + selCust.phone + ')' : ''}`;
      } else if (allowWalkIn && isWalkInId(selectedId)) {
        displayVal = window.App?._txt ? window.App._txt("Walk-in Customer", "খুচরা ক্রেতা") : "খুচরা ক্রেতা";
      }

      const esc = (s) => (s || "").toString().replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

      return `
        <div class="customer-combobox-wrapper" id="${id}_wrapper" style="${style}">
          <input type="hidden" id="${id}" name="${id}" value="${esc(selectedId)}" ${required ? 'required' : ''} />
          <div class="customer-combobox-input-group">
            <input type="text"
              id="${id}_search"
              class="form-control customer-combobox-input"
              placeholder="${esc(placeholder)}"
              value="${esc(displayVal)}"
              autocomplete="off"
              onfocus="App.openCustomerCombobox('${id}')"
              onclick="App.openCustomerCombobox('${id}')"
              oninput="App.filterCustomerCombobox('${id}', true)"
              onkeydown="App.handleCustomerComboboxKey('${id}', event)"
            />
            <button type="button" class="customer-combobox-clear-btn" title="ক্লিয়ার" onclick="App.clearCustomerCombobox('${id}')">✕</button>
          </div>
          <div id="${id}_dropdown" class="customer-combobox-dropdown" style="display:none;"></div>
        </div>
      `;
    },

    openCustomerCombobox(id) {
      document.querySelectorAll(".customer-combobox-dropdown").forEach(d => {
        if (d.id !== `${id}_dropdown`) d.style.display = "none";
      });

      const dropdown = document.getElementById(`${id}_dropdown`);
      const searchInp = document.getElementById(`${id}_search`);
      if (!dropdown) return;
      dropdown.style.display = "block";

      // Select all text so typing immediately replaces existing name
      if (searchInp) {
        try {
          searchInp.select();
        } catch (_) {}
      }

      // Display all customers initially (not filtered by current selected name)
      this.filterCustomerCombobox(id, false);
    },

    closeCustomerCombobox(id) {
      const dropdown = document.getElementById(`${id}_dropdown`);
      if (dropdown) dropdown.style.display = "none";
    },

    clearCustomerCombobox(id) {
      const state = this._customerComboboxes ? this._customerComboboxes[id] : null;
      const hiddenInp = document.getElementById(id);
      const searchInp = document.getElementById(`${id}_search`);

      // Clear the search input box text completely so user can immediately type!
      if (searchInp) {
        searchInp.value = "";
        searchInp.focus();
      }

      if (hiddenInp) {
        hiddenInp.value = "";
        hiddenInp.dispatchEvent(new Event("change", { bubbles: true }));
      }

      if (id === "posCustomerSelect") {
        this.posCustomer = "";
        if (typeof this.updatePosCustomerAlert === "function") {
          this.updatePosCustomerAlert();
        }
      }

      if (state && state.onSelect) {
        if (typeof state.onSelect === "function") {
          state.onSelect("", null);
        } else if (typeof state.onSelect === "string") {
          const fnName = state.onSelect.replace(/^(?:window\.)?App\./, "");
          if (typeof this[fnName] === "function") {
            this[fnName]("", null);
          } else if (typeof window.App[fnName] === "function") {
            window.App[fnName]("", null);
          } else if (typeof window.App[state.onSelect] === "function") {
            window.App[state.onSelect]("", null);
          } else if (typeof window[state.onSelect] === "function") {
            window[state.onSelect]("", null);
          }
        }
      }

      // Open the dropdown showing ALL customers
      this.openCustomerCombobox(id);
    },

    filterCustomerCombobox(id, isExplicitTyping = false) {
      const state = this._customerComboboxes ? this._customerComboboxes[id] : null;
      const searchInp = document.getElementById(`${id}_search`);
      const dropdown = document.getElementById(`${id}_dropdown`);
      if (!state || !dropdown || !searchInp) return;

      const rawVal = (searchInp.value || "").trim();
      let q = rawVal.toLowerCase();

      // If user just opened/focused the input (not actively typing a search),
      // OR if the input value matches the currently selected customer label / Walk-in:
      // Treat query as empty ("") so ALL registered customers show in the dropdown!
      const currentSelectedId = document.getElementById(id)?.value || "";
      const selectedCust = (state.customers || []).find(c => String(c.id) === String(currentSelectedId));
      const currentLabel = selectedCust 
        ? `${selectedCust.name}${selectedCust.phone ? ' (' + selectedCust.phone + ')' : ''}`.toLowerCase()
        : (this._txt ? this._txt("Walk-in Customer", "খুচরা ক্রেতা").toLowerCase() : "walk-in customer");

      if (!isExplicitTyping || q === currentLabel || q === "walk-in customer" || q === "খুচরা ক্রেতা" || (selectedCust && q === (selectedCust.name || "").toLowerCase())) {
        q = "";
      }

      const isWalkInRec = (c) => !c || c.id === "walk-in-customer" || c.id === "c_default" || c.isDefault || c.name === "খুচরা ক্রেতা (সাধারণ বিক্রয়)" || c.name === "Walk-in Customer (General Sales)" || c.name === "Walk-in Customer";
      const rawCustomers = state.customers || [];
      const customers = rawCustomers.filter(c => !isWalkInRec(c));
      const appLang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || this.currentLang || "en"));
      const isBn = (appLang === "bn");

      let html = "";

      // Walk-in option
      if (state.allowWalkIn) {
        const isWalkInMatch = !q || "খুচরা ক্রেতা".includes(q) || "walk-in customer".includes(q) || "cash".includes(q);
        if (isWalkInMatch) {
          const isSelected = !currentSelectedId || currentSelectedId === "walk-in-customer" || currentSelectedId === "walk-in";
          html += `
            <div class="customer-combobox-item ${isSelected ? 'selected' : ''}" 
                 data-id="" 
                 onclick="App.selectCustomerCombobox('${id}', '')">
              <div>
                <div style="font-weight:700; color:var(--text-main); font-size:13px;">
                  👤 ${isBn ? "খুচরা ক্রেতা (সাধারণ বিক্রয়)" : "Walk-in Customer (General Sales)"}
                </div>
                <div style="font-size:11px; color:var(--text-muted);">${isBn ? "কোনো নাম/বাকি সংরক্ষণ হবে না" : "No account / Cash sale"}</div>
              </div>
              <span class="customer-combobox-badge-zero">${isBn ? "খুচরা" : "Default"}</span>
            </div>
          `;
        }
      }

      // Filter customers by query
      let matches = [];
      if (!q) {
        matches = customers.slice(0, 50);
      } else {
        const terms = q.split(/\s+/).filter(Boolean);
        for (const c of customers) {
          const nameStr = (c.name || "").toLowerCase();
          const phoneStr = (c.phone || "").toLowerCase();
          const addrStr = (c.address || "").toLowerCase();
          const compStr = (c.company || "").toLowerCase();
          const allStr = `${nameStr} ${phoneStr} ${addrStr} ${compStr}`;

          const matchesAll = terms.every(t => allStr.includes(t));
          if (matchesAll) {
            matches.push(c);
            if (matches.length >= 60) break;
          }
        }
      }

      if (matches.length === 0 && !html) {
        dropdown.innerHTML = `
          <div style="padding:16px; text-align:center; color:var(--text-muted); font-size:12.5px;">
            ⚠️ ${isBn ? "কোনো কাস্টমার পাওয়া যায়নি" : "No matching customer found"}
          </div>
        `;
        dropdown.style.display = "block";
        return;
      }

      const highlight = (text, query) => {
        if (!query || !text) return text || "";
        const terms = query.split(/\s+/).filter(Boolean);
        let res = text;
        terms.forEach(t => {
          const regex = new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, "gi");
          res = res.replace(regex, `<mark style="background:#fef08a; color:#000; padding:0 2px; border-radius:2px;">$1</mark>`);
        });
        return res;
      };

      matches.forEach(c => {
        const isSelected = String(c.id) === String(currentSelectedId);
        const bal = parseFloat(c.dueBalance) || 0;
        let badgeHtml = "";
        if (bal > 0) {
          badgeHtml = `<span class="customer-combobox-badge-due">${isBn ? 'বাকি: ৳' : 'Due: ৳'}${formatMoney(bal)}</span>`;
        } else if (bal < 0) {
          badgeHtml = `<span class="customer-combobox-badge-adv">${isBn ? 'অগ্রিম: ৳' : 'Adv: ৳'}${formatMoney(Math.abs(bal))}</span>`;
        } else {
          badgeHtml = `<span class="customer-combobox-badge-zero">${isBn ? 'পরিশোধিত' : 'Paid'}</span>`;
        }

        html += `
          <div class="customer-combobox-item ${isSelected ? 'selected' : ''}" 
               data-id="${c.id}" 
               onclick="App.selectCustomerCombobox('${id}', '${c.id}')">
            <div style="flex:1; min-width:0; padding-right:8px;">
              <div style="font-weight:700; color:var(--text-main); font-size:13px; text-overflow:ellipsis; overflow:hidden; white-space:nowrap;" class="customer-name">
                ${highlight(c.name, q)}
              </div>
              <div style="font-size:11px; color:var(--text-muted); display:flex; gap:8px;">
                ${c.phone ? `<span>📞 ${highlight(c.phone, q)}</span>` : ''}
                ${c.address ? `<span style="text-overflow:ellipsis; overflow:hidden; white-space:nowrap;">📍 ${escapeHtml(c.address)}</span>` : ''}
              </div>
            </div>
            <div>
              ${badgeHtml}
            </div>
          </div>
        `;
      });

      if (customers.length > 50 && !q) {
        html += `
          <div style="padding:6px 10px; font-size:11px; text-align:center; color:var(--text-muted); background:var(--bg-surface-alt, #f8fafc); border-top:1px dashed var(--border-color, #e2e8f0);">
            ${isBn ? `মোট ${customers.length} জন কাস্টমার (শীর্ষ ৫০ জন প্রদর্শিত)। নাম বা মোবাইল দিয়ে সার্চ করুন...` : `Total ${customers.length} customers (showing top 50). Type name or phone to search...`}
          </div>
        `;
      }

      dropdown.innerHTML = html;
      dropdown.style.display = "block";
    },

    selectCustomerCombobox(id, custId) {
      const state = this._customerComboboxes ? this._customerComboboxes[id] : null;
      const hiddenInp = document.getElementById(id);
      const searchInp = document.getElementById(`${id}_search`);
      const dropdown = document.getElementById(`${id}_dropdown`);

      if (dropdown) dropdown.style.display = "none";

      const customers = state ? state.customers : [];
      const c = (customers || []).find(cust => String(cust.id) === String(custId));

      if (hiddenInp) {
        hiddenInp.value = custId || "";
        hiddenInp.dispatchEvent(new Event("change", { bubbles: true }));
      }

      if (searchInp) {
        if (c) {
          searchInp.value = `${c.name}${c.phone ? ' (' + c.phone + ')' : ''}`;
        } else if (state && state.allowWalkIn) {
          searchInp.value = this._txt ? this._txt("Walk-in Customer", "খুচরা ক্রেতা") : "খুচরা ক্রেতা";
        } else {
          searchInp.value = "";
        }
      }

      // POS Customer Specific: ensure App.posCustomer & alert are immediately updated
      if (id === "posCustomerSelect") {
        this.posCustomer = custId || "";
        if (typeof this.updatePosCustomerAlert === "function") {
          this.updatePosCustomerAlert();
        }
      }

      if (state && state.onSelect) {
        if (typeof state.onSelect === "function") {
          state.onSelect(custId, c);
        } else if (typeof state.onSelect === "string") {
          const fnName = state.onSelect.replace(/^(?:window\.)?App\./, "");
          if (typeof this[fnName] === "function") {
            this[fnName](custId, c);
          } else if (typeof window.App[fnName] === "function") {
            window.App[fnName](custId, c);
          } else if (typeof window.App[state.onSelect] === "function") {
            window.App[state.onSelect](custId, c);
          } else if (typeof window[state.onSelect] === "function") {
            window[state.onSelect](custId, c);
          }
        }
      }
    },

    setCustomerComboboxValue(id, custId) {
      this.selectCustomerCombobox(id, custId);
    },

    handleCustomerComboboxKey(id, e) {
      const dropdown = document.getElementById(`${id}_dropdown`);
      if (!dropdown || dropdown.style.display === "none") {
        if (e.key === "ArrowDown" || e.key === "Enter") {
          this.openCustomerCombobox(id);
        }
        return;
      }

      const items = Array.from(dropdown.querySelectorAll(".customer-combobox-item"));
      if (items.length === 0) return;

      let activeIndex = items.findIndex(el => el.classList.contains("active"));

      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (activeIndex >= 0) items[activeIndex].classList.remove("active");
        activeIndex = (activeIndex + 1) % items.length;
        items[activeIndex].classList.add("active");
        items[activeIndex].scrollIntoView({ block: "nearest" });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (activeIndex >= 0) items[activeIndex].classList.remove("active");
        activeIndex = (activeIndex - 1 + items.length) % items.length;
        items[activeIndex].classList.add("active");
        items[activeIndex].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (activeIndex >= 0 && items[activeIndex]) {
          const custId = items[activeIndex].getAttribute("data-id") || "";
          this.selectCustomerCombobox(id, custId);
        } else if (items[0]) {
          const custId = items[0].getAttribute("data-id") || "";
          this.selectCustomerCombobox(id, custId);
        }
      } else if (e.key === "Escape") {
        this.closeCustomerCombobox(id);
      }
    },

    setPosCustomer(id) {
      this.posCustomer = id;
      this.updatePosCustomerAlert();
    },

    async updatePosCustomerAlert() {
      const alertArea = document.getElementById("posCustomerAlertArea");
      if (!alertArea) return;
      if (!this.posCustomer) {
        alertArea.innerHTML = "";
        return;
      }
      const selCust = await dbGet("customers", this.posCustomer);
      if (!selCust) {
        alertArea.innerHTML = "";
        return;
      }
      if (typeof this.buildPosCustomerAlertHtml === "function") {
        alertArea.innerHTML = this.buildPosCustomerAlertHtml(selCust);
        return;
      }
      alertArea.innerHTML = "";
    },

    setPosPayMethod(method) {
      this.posPayMethod = method;
      if (method === "Due") {
        this.posPaid = 0;
      } else if (method === "Split") {
        this.posSplitCash = 0;
        this.posSplitDigital = 0;
        this.posPaid = 0;
      } else {
        this.posSplitCash = undefined;
        this.posSplitDigital = undefined;
        this.posPaid = null;
      }
      if (this.currentView === "sales") renderSalesPOS(document.getElementById("viewContainer"));
    },
    setPosSplitCash(val, grandTotal) {
      const c = Math.max(0, parseFloat(val) || 0);
      this.posSplitCash = c;
      if (this.posSplitDigital === undefined) {
        this.posSplitDigital = 0;
      }
      this.posPaid = Math.round(((parseFloat(this.posSplitCash) || 0) + (parseFloat(this.posSplitDigital) || 0)) * 100) / 100;
      
      const paidInp = document.getElementById("posPaidInput");
      if (paidInp) paidInp.value = this.posPaid;
      
      this.updatePosTotalsLive();
    },
    setPosSplitDigital(val, grandTotal) {
      const d = Math.max(0, parseFloat(val) || 0);
      this.posSplitDigital = d;
      if (this.posSplitCash === undefined) {
        this.posSplitCash = 0;
      }
      this.posPaid = Math.round(((parseFloat(this.posSplitCash) || 0) + (parseFloat(this.posSplitDigital) || 0)) * 100) / 100;
      
      const paidInp = document.getElementById("posPaidInput");
      if (paidInp) paidInp.value = this.posPaid;
      
      this.updatePosTotalsLive();
    },

    setPosDiscountType(type) {
      this.posDiscountType = type === "percent" ? "percent" : "flat";
      this.posDiscount = 0;
      this.posDiscountPercent = 0;
      this.posPaid = null;
      if (this.currentView === "sales") {
        renderSalesPOS(document.getElementById("viewContainer"));
      }
    },
    togglePosExtraOptions() {
      this.posExtraOptionsOpen = !this.posExtraOptionsOpen;
      const panel = document.getElementById("posExtraOptionsPanel");
      const arrow = document.getElementById("posExtraOptionsArrow");
      if (panel) {
        const isHidden = panel.style.display === "none";
        panel.style.display = isHidden ? "flex" : "none";
        if (arrow) arrow.textContent = isHidden ? "▲" : "▼";
      } else if (this.currentView === "sales") {
        renderSalesPOS(document.getElementById("viewContainer"));
      }
    },
    setPosInvoiceNote(val) {
      this.posInvoiceNote = val || "";
    },
    setPosDiscount(val, isTyping = false) {
      const numVal = Math.max(0, parseFloat(val) || 0);
      const subtotal = roundMoney((this.cart || []).reduce((sum, item) => sum + (item.price * item.quantity - (parseFloat(item.discount) || 0)), 0));
      const isPercent = this.posDiscountType === "percent";
      const calcDisc = isPercent ? roundMoney((subtotal * Math.min(100, numVal)) / 100) : roundMoney(numVal);

      if (calcDisc > 0 && !this.hasPermission("pos.give_discount")) {
        const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
        this.guardAction("pos.give_discount", isBn ? "বিক্রয় ডিসকাউন্ট অনুমোদন (Authorize Discount)" : "Authorize Discount", () => {
          if (isPercent) {
            this.posDiscountPercent = Math.min(100, numVal);
            this.posDiscount = calcDisc;
          } else {
            this.posDiscount = calcDisc;
          }
          this.posPaid = null;
          const discInp = document.getElementById("posDiscountInput");
          if (discInp) discInp.value = isPercent ? this.posDiscountPercent : this.posDiscount;
          this.updatePosTotalsLive();
          if (!isTyping && this.currentView === "sales") {
            renderSalesPOS(document.getElementById("viewContainer"));
          }
        });
        const discInp = document.getElementById("posDiscountInput");
        if (discInp) discInp.value = isPercent ? (this.posDiscountPercent || 0) : (this.posDiscount || 0);
        return;
      }
      if (isPercent) {
        this.posDiscountPercent = Math.min(100, numVal);
        this.posDiscount = calcDisc;
      } else {
        this.posDiscount = calcDisc;
      }
      this.posPaid = null;
      this.updatePosTotalsLive();
      if (!isTyping && this.currentView === "sales") {
        renderSalesPOS(document.getElementById("viewContainer"));
      }
    },
    setPosTaxRate(val, isTyping = false) {
      this.posTaxRate = Math.max(0, parseFloat(val) || 0);
      this.posTaxRateManual = true;
      this.posPaid = null;
      this.updatePosTotalsLive();
      if (!isTyping && this.currentView === "sales") {
        renderSalesPOS(document.getElementById("viewContainer"));
      }
    },
    setPosPaid(val) {
      this.posPaid = parseFloat(val) || 0;
      this.syncEmiPaymentInteractivity();
      this.updatePosTotalsLive();
    },
    clearPosPaid() {
      this.posPaid = 0;
      const paidInp = document.getElementById("posPaidInput");
      if (paidInp) paidInp.value = 0;
      this.syncEmiPaymentInteractivity();
      this.updatePosTotalsLive();
    },
    addBanknotePreset(val, grandTotal) {
      const current = (this.posPaid !== null && this.posPaid !== undefined && this.posPaid !== 0) ? parseFloat(this.posPaid) : 0;
      if (current === grandTotal) {
        this.posPaid = parseFloat(val);
      } else {
        this.posPaid = Math.round((current + parseFloat(val)) * 100) / 100;
      }
      const paidInp = document.getElementById("posPaidInput");
      if (paidInp) paidInp.value = this.posPaid;
      this.syncEmiPaymentInteractivity();
      this.updatePosTotalsLive();
    },
    addCashPreset(amt, isExact, grandTotal) {
      if (isExact) {
        this.posPaid = grandTotal;
      } else {
        const current = (this.posPaid !== null && this.posPaid !== undefined) ? parseFloat(this.posPaid) : grandTotal;
        this.posPaid = Math.round((current + parseFloat(amt)) * 100) / 100;
      }
      const paidInp = document.getElementById("posPaidInput");
      if (paidInp) paidInp.value = this.posPaid;
      this.syncEmiPaymentInteractivity();
      this.updatePosTotalsLive();
    },
    syncEmiPaymentInteractivity() {
      if (this.currentView !== "sales") return;
      const isBn = ((this.currentLang || (typeof getAppLang === "function" ? getAppLang() : "bn")) === "bn");
      const subtotal = this.cart.reduce((sum, item) => sum + (item.price * item.quantity - (parseFloat(item.discount) || 0)), 0);
      const invoiceDiscount = parseFloat(this.posDiscount) || 0;
      const taxRate = parseFloat(this.posTaxRate) || parseFloat(this.settings.taxRate) || 0;
      const taxableAmount = Math.max(0, subtotal - invoiceDiscount);
      const taxAmount = (taxableAmount * taxRate) / 100;
      const grandTotal = Math.max(0, taxableAmount + taxAmount);
      const paidVal = (this.posPaid !== null && this.posPaid !== undefined) ? parseFloat(this.posPaid) : grandTotal;

      const isPaidInFull = (paidVal >= grandTotal && grandTotal > 0);
      const emiBtn = document.getElementById("posEmiToolbarBtn");
      const paidLabel = document.getElementById("posPaidAmountLabel");

      if (isPaidInFull) {
        // If an EMI plan was configured, auto-cancel it because full payment leaves no due
        if (this.posEmiConfig) {
          this.posEmiConfig = null;
          showToast(isBn ? "সম্পূর্ণ পরিশোধ করায় কিস্তি (EMI) প্ল্যান স্বয়ংক্রিয়ভাবে বাতিল হয়েছে।" : "Paid in full: EMI plan cleared.", "info");
        }
        if (emiBtn) {
          emiBtn.disabled = true;
          emiBtn.style.opacity = "0.45";
          emiBtn.style.cursor = "not-allowed";
          emiBtn.title = isBn ? "সম্পূর্ণ মূল্য পরিশোধ করায় কিস্তি প্রযোজ্য নয়" : "Paid in Full - EMI Not Applicable";
          emiBtn.classList.remove("btn-primary");
          emiBtn.classList.add("btn-outline");
          emiBtn.textContent = `📅 ${isBn ? "কিস্তি (EMI)" : "EMI"}`;
          emiBtn.onclick = () => showToast(isBn ? "সম্পূর্ণ মূল্য পরিশোধ করা হলে কিস্তি প্রযোজ্য নয়" : "Paid in full - EMI not applicable", "warning");
        }
        if (paidLabel) {
          paidLabel.textContent = isBn ? "পরিশোধিত টাকা:" : "Paid Amount:";
        }
      } else {
        // There is due remaining (paidVal < grandTotal)
        if (emiBtn) {
          emiBtn.disabled = false;
          emiBtn.style.opacity = "1";
          emiBtn.style.cursor = "pointer";
          emiBtn.onclick = () => this.openPosEmiConfigModal();
          if (this.posEmiConfig) {
            emiBtn.classList.add("btn-primary");
            emiBtn.classList.remove("btn-outline");
            emiBtn.title = isBn ? "কিস্তি প্ল্যান সংশোধন করুন" : "Edit Installment Plan";
            emiBtn.textContent = `📅 ${isBn ? `কিস্তি (${this.posEmiConfig.installmentsCount}টি)` : `EMI (${this.posEmiConfig.installmentsCount})`}`;
            if (paidLabel) {
              paidLabel.textContent = isBn ? "💵 নগদ ডাউনপেমেন্ট (অগ্রিম জমা):" : "💵 Down-Payment (Advance Cash):";
            }
          } else {
            emiBtn.classList.remove("btn-primary");
            emiBtn.classList.add("btn-outline");
            emiBtn.title = isBn ? "কিস্তি প্ল্যান যুক্ত করুন" : "Setup Installment Plan";
            emiBtn.textContent = `📅 ${isBn ? "কিস্তি (EMI)" : "EMI"}`;
            if (paidLabel) {
              paidLabel.textContent = isBn ? "পরিশোধিত টাকা:" : "Paid Amount:";
            }
          }
        }
      }
    },
    updatePosTotalsLive() {
      if (this.currentView !== "sales") return;
      const subtotal = roundMoney(this.cart.reduce((sum, item) => sum + (item.price * item.quantity - (parseFloat(item.discount) || 0)), 0));
      if (this.posDiscountType === "percent") {
        const pct = Math.min(100, Math.max(0, parseFloat(this.posDiscountPercent) || 0));
        this.posDiscount = roundMoney((subtotal * pct) / 100);
      }
      const invoiceDiscount = roundMoney(parseFloat(this.posDiscount) || 0);
      const taxRate = parseFloat(this.posTaxRate) || parseFloat(this.settings.taxRate) || 0;
      const taxableAmount = Math.max(0, roundMoney(subtotal - invoiceDiscount));
      const taxAmount = roundMoney((taxableAmount * taxRate) / 100);
      const grandTotal = Math.max(0, roundMoney(taxableAmount + taxAmount));
      const paidVal = (this.posPaid !== null && this.posPaid !== undefined) ? parseFloat(this.posPaid) : grandTotal;

      // Update Subtotal, Discount Badge, Grand Total, and Paid input elements in real-time
      const subtotalEl = document.getElementById("posSubtotalVal");
      if (subtotalEl) {
        subtotalEl.textContent = formatMoney(subtotal);
      }
      const discBadgeEl = document.getElementById("posCalculatedDiscountBadge");
      if (discBadgeEl) {
        discBadgeEl.textContent = invoiceDiscount > 0 ? `(-${formatMoney(invoiceDiscount)})` : "";
      }
      const grandTotalEl = document.getElementById("posGrandTotalVal");
      if (grandTotalEl) {
        grandTotalEl.textContent = formatMoney(grandTotal);
      }
      const taxAmountEl = document.getElementById("posTaxAmountVal");
      if (taxAmountEl) {
        taxAmountEl.textContent = formatMoney(taxAmount);
      }
      const paidInp = document.getElementById("posPaidInput");
      if (paidInp && (this.posPaid === null || this.posPaid === undefined)) {
        paidInp.value = grandTotal.toFixed(2);
      }

      let dueVal = 0;
      let changeVal = 0;
      if (paidVal >= grandTotal) {
        changeVal = roundMoney(paidVal - grandTotal);
        dueVal = 0;
      } else {
        dueVal = roundMoney(grandTotal - paidVal);
        changeVal = 0;
      }

      const dueContainer = document.getElementById("posDueChangeContainer");
      if (dueContainer) {
        if (changeVal > 0) {
          dueContainer.innerHTML = `
            <div style="background:var(--success-lt); border:1px solid var(--success); padding:6px 10px; border-radius:8px; display:flex; justify-content:space-between; align-items:center;">
              <span style="font-weight:700; color:var(--success); font-size:12.5px;">💰 ${t("change_amount")}:</span>
              <span style="font-size:16px; font-weight:700; color:var(--success); font-family:monospace;">${formatMoney(changeVal)}</span>
            </div>
          `;
        } else if (dueVal > 0) {
          dueContainer.innerHTML = `
            <div style="background:var(--danger-lt); border:1px solid var(--danger); padding:6px 10px; border-radius:8px; display:flex; justify-content:space-between; align-items:center;">
              <span style="font-weight:700; color:var(--danger); font-size:12.5px;">⚠️ ${t("due_amount")}:</span>
              <span style="font-size:16px; font-weight:700; color:var(--danger); font-family:monospace;">${formatMoney(dueVal)}</span>
            </div>
          `;
        } else {
          dueContainer.innerHTML = `
            <div style="font-size:11.5px; color:var(--success); font-weight:700; text-align:right;">
              ✓ ${_txt("Paid in Full", "সম্পূর্ণ পরিশোধিত")}
            </div>
          `;
        }
      }

      this.syncEmiPaymentInteractivity();
    },
    setPosCategory(cat) {
      this.activeFilter = cat;
      if (this.currentView === "sales") renderSalesPOS(document.getElementById("viewContainer"));
    },

    scrollPosCategories(offset) {
      const el = document.getElementById("posCategoryFilterBar");
      if (el) el.scrollBy({ left: offset, behavior: "smooth" });
    },

    async handlePosSearch(q, immediate = false) {
      this.searchQuery = q;
      const scrollArea = document.getElementById("posProductScrollArea");
      const clearBtn = document.getElementById("posSearchClearBtn");
      const countLabel = document.getElementById("posProductCountLabel");

      if (clearBtn) {
        clearBtn.style.display = q ? "flex" : "none";
      }

      if (typeof window !== "undefined" && window.event && (window.event.isComposing || this._isImeComposing)) return;

      if (this._posSearchDebounceTimer) {
        clearTimeout(this._posSearchDebounceTimer);
        this._posSearchDebounceTimer = null;
      }

      const executePosFilter = async () => {
        if (!scrollArea || !countLabel) {
          if (this.currentView === "sales") renderSalesPOS(document.getElementById("viewContainer"));
          return;
        }

        const products = await dbGetAll("products");
        let filtered = [...products];
        if (this.activeFilter && this.activeFilter !== "all") {
          filtered = filtered.filter(p => p.category === this.activeFilter);
        }
        if (q) {
          const cleanQ = q.toLowerCase().trim();
          filtered = filtered.filter(p => {
            if (!p) return false;
            if (p._posSearchTokens) return p._posSearchTokens.includes(cleanQ);
            const tokens = `${p.name || ""} ${p.category || ""} ${p.sku || ""} ${p.barcode || ""} ${p.batchNo || ""}`.toLowerCase();
            p._posSearchTokens = tokens;
            return tokens.includes(cleanQ);
          });
        }

        countLabel.textContent = `${filtered.length} ${_txt("products found", "টি পণ্য পাওয়া গেছে")}`;

        if (filtered.length === 0) {
          scrollArea.innerHTML = `
            <div class="product-grid">
              <div style="grid-column:1/-1;" class="empty-state">
                <p>${t("no_data")}</p>
                <button class="btn btn-sm btn-outline" onclick="App.openAddProductModal()">${t("add_product")}</button>
              </div>
            </div>
          `;
        } else {
          scrollArea.innerHTML = `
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
                      ${(p.image && /^(?:data:image\/|https?:\/\/|blob:|\/)/i.test(String(p.image).trim())) ? `<img src="${escapeHtml(String(p.image).trim())}" alt="${escapeHtml(p.name || '')}" />` : `<span class="pos-item-emoji">${getCategoryEmoji(p.category)}</span>`}
                    </div>
                    <div class="pos-item-name notranslate" translate="no" title="${escapeHtml(p.name || '')}">${escapeHtml(p.name || '')}</div>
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
                        <span>🚫 ${_txt("Out of Stock", "স্টক শেষ")}</span>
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
        }
      };

      if (immediate || !q) {
        executePosFilter();
      } else {
        this._posSearchDebounceTimer = setTimeout(executePosFilter, 85);
      }
    },

    clearPosSearch() {
      this.searchQuery = "";
      const searchInput = document.getElementById("posSearchInput");
      if (searchInput) searchInput.value = "";
      this.handlePosSearch("", true);
    },

    setPosMobileTab(tab) {
      this.posMobileTab = tab;
      if (this.currentView === "sales") renderSalesPOS(document.getElementById("viewContainer"));
    },

    // Fast Barcode Scan: Adds item to cart, increments quantity if already exists
    async handleFastBarcodeScan(code) {
      const c = String(code || "").trim();
      if (!c) return;
      const products = await dbGetAll("products");
      const matched = products.find(p =>
        (p.barcode && p.barcode.toLowerCase() === c.toLowerCase()) ||
        (p.sku && p.sku.toLowerCase() === c.toLowerCase()) ||
        (p.id && p.id.toLowerCase() === c.toLowerCase())
      );

      if (matched) {
        await this.addToCart(matched.id);
        const input = document.getElementById("posSearchInput") || document.getElementById("posFastBarcodeInput");
        if (input) {
          input.value = "";
          input.focus();
        }
      } else {
        showToast("বারকোড '" + c + "' এর কোনো পণ্য পাওয়া যায়নি", "warning");
      }
    },

    // CANONICAL HOLD CART SYSTEM
    holdCurrentCart() {
      if (this.cart.length === 0) {
        showToast(_txt("No items in cart to hold", "হোল্ড করার মতো কোনো পণ্য কার্টে নেই"), "warning");
        return;
      }
      this.openHoldCartModal();
    },

    openHoldCartModal() {
      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">⏸️ বর্তমান কার্ট হোল্ড / স্থগিত করুন</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">রেফারেন্স বা কারণ নোট:</label>
            <input type="text" id="holdCartNoteInput" class="form-control" value="${_txt("Customer Hold", "কাস্টমার হোল্ড")}" placeholder="${_txt("e.g., Customer went to bring cash", "যেমন: কাস্টমার টাকা আনতে গেছেন")}" required />
          </div>
          <p style="font-size:12px; color:var(--text-muted); margin-top:6px;">
            কার্টে থাকা ${this.cart.length} টি পণ্য সাময়িকভাবে সংরক্ষিত হবে এবং পরে যেকোনো সময় আবার রিস্টোর করা যাবে।
          </p>
          <div style="display:flex; gap:8px; margin-top:16px;">
            <button class="btn btn-primary btn-block" onclick="App.confirmHoldCart()">হোল্ড নিশ্চিত করুন</button>
            <button class="btn btn-outline" onclick="App.closeModal()">বাতিল</button>
          </div>
        </div>
      `;
      this.openModal(html);
    },

    async confirmHoldCart() {
      const inputEl = document.getElementById("holdCartNoteInput");
      const note = inputEl ? inputEl.value.trim() : "কাস্টমার হোল্ড";
      const heldId = "HOLD-" + Date.now();
      const customer = this.posCustomer ? await dbGet("customers", this.posCustomer) : null;
      const heldRecord = {
        id: heldId,
        items: JSON.parse(JSON.stringify(this.cart)),
        customerId: this.posCustomer,
        customerName: customer ? customer.name : "Walk-in Customer",
        discount: this.posDiscount,
        taxRate: this.posTaxRate,
        note: note || "Held Cart",
        createdAt: new Date().toISOString()
      };

      await dbPut("heldCarts", heldRecord);
      await logAudit("Cart Held", heldId, `Held ${this.cart.length} items. Note: ${heldRecord.note}`);

      this.cart = [];
      this.posDiscount = 0;
      this.posPaid = null;
      this.posCustomer = "";

      this.closeModal();
      showToast(_txt("Cart held successfully", "কার্ট সফলভাবে হোল্ড করা হয়েছে"), "success");
      this.navigate("sales");
    },

    setPosCatalogView(mode) {
      const normalized = mode === "list" ? "list" : "grid";
      this.posCatalogView = normalized;
      try {
        localStorage.setItem("smp_pos_catalog_view", normalized);
      } catch (e) {}
      if (this.currentView === "sales") {
        renderSalesPOS(document.getElementById("viewContainer"));
      }
    },

    async discardHeldCartInline(id) {
      await dbDelete("heldCarts", id);
      await logAudit("Held Cart Discarded", id, "Deleted held cart from POS strip");
      showToast(_txt("Held cart discarded", "হোল্ড কার্ট বাতিল করা হয়েছে"));
      if (this.currentView === "sales") {
        renderSalesPOS(document.getElementById("viewContainer"));
      }
    },

    async openHoldCartsModal() {
      const heldCarts = await dbGetAll("heldCarts");
      heldCarts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      let content = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700; display:inline-flex; align-items:center; gap:7px;">${smpIcon('pause', 16)} ${_txt("Saved / Held Carts", "সংরক্ষিত / হোল্ড কার্ট সমূহ")} (${heldCarts.length})</h3>
          <button class="icon-btn" onclick="App.closeModal()">${smpIcon('x', 15)}</button>
        </div>
        <div class="modal-body">
      `;

      if (heldCarts.length === 0) {
        content += '<div class="empty-state" style="padding:24px 12px; text-align:center;"><p style="color:var(--text-muted); font-size:13px;">কোনো সংরক্ষিত হোল্ড কার্ট নেই।</p></div>';
      } else {
        content += '<div style="display:flex; flex-direction:column; gap:10px;">';
        heldCarts.forEach(hc => {
          const totalAmt = (hc.items || []).reduce((sum, i) => sum + (i.price * i.quantity - (parseFloat(i.discount) || 0)), 0);
          content += `
            <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div style="flex:1; min-width:180px;">
                <div style="font-weight:700; font-size:14px; color:var(--text-main); margin-bottom:2px;">${escapeHtml(hc.note || "কাস্টমার হোল্ড")}</div>
                <div style="font-size:12px; color:var(--text-muted); margin-bottom:2px;">
                  <span>কাস্টমার: <strong>${escapeHtml(hc.customerName || "Walk-in Customer")}</strong></span> ·
                  <span>${(hc.items || []).length} টি পণ্য</span> ·
                  <strong style="color:var(--primary); font-variant-numeric:tabular-nums;">${formatMoney(totalAmt)}</strong>
                </div>
                <div style="font-size:11px; color:var(--text-muted);">সংরক্ষণ: ${formatTime(hc.createdAt)}</div>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button class="btn btn-sm btn-primary" onclick="App.resumeHeldCart('${hc.id}')">${smpIcon('check', 13)} রিস্টোর (চালু)</button>
                <button class="btn btn-sm btn-outline" onclick="App.editHeldCartNote('${hc.id}')">${smpIcon('edit', 13)} নোট এডিট</button>
                <button class="btn btn-sm btn-outline c-danger" onclick="App.discardHeldCart('${hc.id}')">${smpIcon('trash', 13)} বাতিল</button>
              </div>
            </div>
          `;
        });
        content += '</div>';
      }

      content += `
        </div>
        <div class="modal-footer" style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
          ${heldCarts.length > 0 ? `
            <button class="btn btn-sm btn-outline c-danger" onclick="App.clearAllHeldCarts()">${smpIcon('trash', 13)} সব ক্লিয়ার করুন</button>
          ` : `<div></div>`}
          <button class="btn btn-outline" onclick="App.closeModal()">বন্ধ করুন</button>
        </div>
      `;
      this.openModal(content);
    },

    async resumeHeldCart(id) {
      const hc = await dbGet("heldCarts", id);
      if (!hc) return;

      this.cart = JSON.parse(JSON.stringify(hc.items || []));
      this.posCustomer = hc.customerId || "";
      this.posDiscount = hc.discount || 0;
      this.posTaxRate = hc.taxRate || 0;
      this.posPaid = null;

      await dbDelete("heldCarts", id);
      await logAudit("Held Cart Resumed", id, "Restored back to POS");

      this.closeModal();
      showToast(_txt("Held cart restored", "হোল্ড কার্ট রিস্টোর করা হয়েছে"), "success");
      this.navigate("sales");
    },

    async discardHeldCart(id) {
      const hc = await dbGet("heldCarts", id);
      await dbDelete("heldCarts", id);
      await logAudit("Held Cart Discarded", id, "Deleted held cart");
      showToast(_txt("Held cart discarded", "হোল্ড কার্ট বাতিল করা হয়েছে"));
      await this.openHoldCartsModal();
      if (this.currentView === "sales") {
        renderSalesPOS(document.getElementById("viewContainer"));
      }
    },

    async clearAllHeldCarts() {
      await dbClear("heldCarts");
      await logAudit("All Held Carts Cleared", "ALL", "Cleared all held carts");
      showToast(_txt("All held carts cleared", "সকল সংরক্ষিত হোল্ড কার্ট মুছে ফেলা হয়েছে"));
      await this.openHoldCartsModal();
      if (this.currentView === "sales") {
        renderSalesPOS(document.getElementById("viewContainer"));
      }
    },

    async editHeldCartNote(id) {
      const hc = await dbGet("heldCarts", id);
      if (!hc) return;

      const totalAmt = (hc.items || []).reduce((sum, i) => sum + (i.price * i.quantity - (parseFloat(i.discount) || 0)), 0);
      const currentNote = (hc.note || "").replace(/"/g, '&quot;');

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">✏️ হোল্ড কার্ট নোট সম্পাদনা</h3>
          <button class="icon-btn" onclick="App.openHoldCartsModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:8px; padding:10px; margin-bottom:12px; font-size:12px;">
            <div><strong>কাস্টমার:</strong> ${escapeHtml(hc.customerName || "Walk-in Customer")}</div>
            <div><strong>পণ্য:</strong> ${(hc.items || []).length} টি • <strong>মোট বিল:</strong> ${formatMoney(totalAmt)}</div>
          </div>
          <form onsubmit="event.preventDefault(); App.saveHeldCartNote('${hc.id}');">
            <div class="form-group" style="margin-bottom:8px;">
              <label class="form-label" style="font-weight:600; font-size:13px;">নোট বা কারণ লিখুন:</label>
              <input type="text" id="editHeldCartNoteInput" class="form-control" value="${escapeAttr(currentNote)}" placeholder="${_txt("e.g., Customer went to bring cash", "যেমন: কাস্টমার টাকা আনতে গেছেন")}" required autofocus />
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:16px;">
              <button type="button" class="btn btn-xs btn-outline" onclick="document.getElementById('editHeldCartNoteInput').value='কাস্টমার টাকা আনতে গেছেন'">টাকা আনতে গেছেন</button>
              <button type="button" class="btn btn-xs btn-outline" onclick="document.getElementById('editHeldCartNoteInput').value='পরে এসে নিবেন'">পরে এসে নিবেন</button>
              <button type="button" class="btn btn-xs btn-outline" onclick="document.getElementById('editHeldCartNoteInput').value='অন্য পণ্য খুঁজছেন'">অন্য পণ্য খুঁজছেন</button>
              <button type="button" class="btn btn-xs btn-outline" onclick="document.getElementById('editHeldCartNoteInput').value='পেমেন্ট পেন্ডিং'">পেমেন্ট পেন্ডিং</button>
            </div>
            <div style="display:flex; gap:8px;">
              <button type="submit" class="btn btn-primary" style="flex:1;">💾 নোট সংরক্ষণ করুন</button>
              <button type="button" class="btn btn-outline" onclick="App.openHoldCartsModal()">ফিরে যান</button>
            </div>
          </form>
        </div>
      `;

      this.openModal(html);
    },

    async saveHeldCartNote(id) {
      const inputEl = document.getElementById("editHeldCartNoteInput");
      const note = inputEl ? inputEl.value.trim() : "";
      if (!note) return showToast(_txt("Please write a note", "দয়া করে একটি নোট লিখুন"), "warning");

      const hc = await dbGet("heldCarts", id);
      if (!hc) return;

      hc.note = note;
      await dbPut("heldCarts", hc);
      showToast(_txt("Note updated successfully", "নোট সফলভাবে আপডেট করা হয়েছে"), "success");
      await this.openHoldCartsModal();
    },

    // COMPLETE SALE
    async completeSale(autoPrint = false) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      if (this.cart.length === 0) {
        showToast(_txt("Cart is empty. Add products to proceed.", "কার্ট খালি। কোনো পণ্য যোগ করুন।"), "warning");
        return;
      }

      if (this._submittingSale) return;
      this._submittingSale = true;

      try {
        // Strict stock verification before processing sale
        for (const item of this.cart) {
          const prod = await dbGet("products", item.productId);
          const currentStock = prod ? (parseFloat(prod.currentStock) || 0) : 0;
          const reqQty = parseFloat(item.quantity) || 0;
          if (reqQty > currentStock) {
            this._submittingSale = false;
            const unitLabel = item.unit || 'pcs';
            showToast(
              isBn
                ? `⚠️ "${item.name}" এর পর্যাপ্ত স্টক নেই! বর্তমান মজুদ: ${currentStock} ${unitLabel}, কার্টে চেয়েছেন: ${reqQty}`
                : `⚠️ Insufficient stock for "${item.name}"! Available: ${currentStock} ${unitLabel}, requested: ${reqQty}`,
              "danger"
            );
            if (this.currentView === "sales") renderSalesPOS(document.getElementById("viewContainer"));
            return;
          }
        }

        const subtotal = roundMoney(this.cart.reduce((sum, item) => sum + (item.price * item.quantity - (parseFloat(item.discount) || 0)), 0));
        if (this.posDiscountType === "percent") {
          const pct = Math.min(100, Math.max(0, parseFloat(this.posDiscountPercent) || 0));
          this.posDiscount = roundMoney((subtotal * pct) / 100);
        }
        const rawInvoiceDiscount = parseFloat(this.posDiscount);
        if (Number.isFinite(rawInvoiceDiscount) && rawInvoiceDiscount < 0) {
          this._submittingSale = false;
          showToast(
            isBn ? "⚠️ ডিসকাউন্ট নেগেটিভ হতে পারে না" : "⚠️ Discount cannot be negative",
            "warning"
          );
          return;
        }
        const invoiceDiscount = roundMoney(Math.min(Math.max(0, Number.isFinite(rawInvoiceDiscount) ? rawInvoiceDiscount : 0), subtotal));
        const hasExplicitPosTax =
          this.posTaxRate !== null &&
          this.posTaxRate !== undefined &&
          this.posTaxRate !== "" &&
          Number.isFinite(parseFloat(this.posTaxRate));
        const taxRate = hasExplicitPosTax
          ? Math.max(0, parseFloat(this.posTaxRate))
          : Math.max(0, parseFloat(this.settings.taxRate) || 0);
        const taxableAmount = roundMoney(Math.max(0, subtotal - invoiceDiscount));
        const taxAmount = roundMoney((taxableAmount * taxRate) / 100);
        const grandTotal = roundMoney(Math.max(0, taxableAmount + taxAmount));

        let paid = grandTotal;
        if (this.posPaid !== null && this.posPaid !== undefined) {
          const paidStr = String(this.posPaid).trim();
          if (paidStr === "") {
            this._submittingSale = false;
            showToast(
              isBn ? "⚠️ অনুগ্রহ করে পেইড টাকার পরিমাণ লিখুন (বাকি হলে 0 লিখুন)!" : "⚠️ Please enter Paid amount (enter 0 for full due)!",
              "warning"
            );
            return;
          }
          const parsedPaid = parseFloat(paidStr);
          if (!Number.isFinite(parsedPaid) || parsedPaid < 0) {
            this._submittingSale = false;
            showToast(
              isBn ? "⚠️ পেইড টাকার পরিমাণ সঠিক নয়" : "⚠️ Paid amount must be a valid non-negative number",
              "warning"
            );
            return;
          }
          paid = roundMoney(parsedPaid);
        }
        let due = 0;
        let change = 0;
        if (paid >= grandTotal) {
          change = roundMoney(paid - grandTotal);
          due = 0;
        } else {
          due = roundMoney(grandTotal - paid);
          change = 0;
        }

        // Validate EMI Conflict: If EMI is configured but customer paid in full or more
        if (this.posEmiConfig && due <= 0) {
          const isBn = ((window.App?.currentLang || "en") === "bn");
          const proceedAsCash = await this.confirmAction({
            title: isBn ? "কিস্তি (EMI) বনাম সম্পূর্ণ নগদ পরিশোধ দ্বন্দ্ব" : "EMI vs Full Payment Conflict",
            message: isBn
              ? `আপনি কিস্তি (EMI) প্ল্যান যুক্ত করেছেন, কিন্তু পেইড ঘরে সম্পূর্ণ টাকা (${formatMoney(paid)}) পরিশোধ হিসেবে দেওয়া হয়েছে। ফলে কিস্তির কোনো বাকি টাকা অবশিষ্ট নেই!`
              : `You configured an EMI plan, but Paid Amount is Full (${formatMoney(paid)}). Zero due balance remains for installments!`,
            details: isBn
              ? `• মোট বিল: ${formatMoney(grandTotal)}\n• নগদ পরিশোধ: ${formatMoney(paid)}\n• অবশিষ্ট বাকি: ${formatMoney(due)}\n\n💡 সমাধান:\n১. কিছু টাকা নগদ ডাউনপেমেন্ট এবং বাকি টাকা কিস্তিতে রাখতে চাইলে 'ডাউনপেমেন্ট সংশোধন করুন' চাপুন।\n২. গ্রাহক যদি সম্পূর্ণ টাকাই নগদ দিয়ে দেন, তবে 'নগদ বিক্রয় (কিস্তি ছাড়া)' চাপুন।`
              : `• Grand Total: ${formatMoney(grandTotal)}\n• Paid: ${formatMoney(paid)}\n• Due: ${formatMoney(due)}\n\nOptions:\n1. To keep cash as down-payment and installment for the rest, click 'Adjust Down-Payment'.\n2. If paid in full, click 'Proceed as Full Cash Sale'.`,
            confirmText: isBn ? "নগদ বিক্রয় (কিস্তি ছাড়া)" : "Full Cash Sale (No EMI)",
            cancelText: isBn ? "ডাউনপেমেন্ট সংশোধন করুন" : "Adjust Down-Payment",
            icon: "💳"
          });
          if (!proceedAsCash) {
            this._submittingSale = false;
            this.openPosEmiConfigModal();
            return;
          } else {
            this.posEmiConfig = null;
          }
        }

        let emiExtraCharge = 0;
        if (this.posEmiConfig && due > 0) {
          emiExtraCharge = roundMoney(parseFloat(this.posEmiConfig.serviceCharge) || 0);
        }
        const effectiveDue = roundMoney(due + emiExtraCharge);

        // Customer check
        const posCustInput = document.getElementById("posCustomerSelect");
        const domCustId = (posCustInput && posCustInput.value) ? posCustInput.value.trim() : "";
        let customerId = this.posCustomer || domCustId || "walk-in-customer";
        if (customerId === "walk-in" || customerId === "c_default") customerId = "walk-in-customer";
        if (customerId !== "walk-in-customer") {
          this.posCustomer = customerId;
        }

        let customerName = t("walk_in_customer");
        let customerPhone = "";
        let manualCustomerObj = null;
        let customerPrevDue = 0;

        let isWalkInCustomer = !customerId || customerId === "walk-in-customer" || customerId === "c_default";
        let loadedCustomerObj = null;
        if (customerId && !isWalkInCustomer) {
          const cust = await dbGet("customers", customerId);
          if (cust) {
            loadedCustomerObj = cust;
            customerName = cust.name;
            customerPhone = cust.phone || "";
            customerPrevDue = parseFloat(cust.dueBalance) || 0;
            if (cust.isDefault || cust.id === "walk-in-customer" || cust.id === "c_default") {
              isWalkInCustomer = true;
            }
          }
        }

        // Walk-in default customer cannot have due balance. Open quick customer modal
        if (isWalkInCustomer && due > 0) {
          this._submittingSale = false;
          window.App.openQuickWalkInDueModal(due, grandTotal, paid);
          return;
        }

        // Customer Credit Limit Alert Check
        if (!isWalkInCustomer && loadedCustomerObj && due > 0) {
          const creditLim = parseFloat(loadedCustomerObj.creditLimit) || 0;
          const projectedDue = roundMoney(Math.max(0, customerPrevDue) + due);
          if (creditLim > 0 && projectedDue > creditLim) {
            const isBn = ((window.App?.currentLang || "en") === "bn");
            const proceedCredit = await this.confirmAction({
              title: isBn ? "কাস্টমার ক্রেডিট লিমিট অতিক্রম সতর্কতা" : "Customer Credit Limit Exceeded",
              message: isBn
                ? `"${customerName}" এর নির্ধারিত সর্বোচ্চ বাকির সীমা (${formatMoney(creditLim)}) অতিক্রম করছে!`
                : `"${customerName}" is exceeding their maximum credit limit (${formatMoney(creditLim)})!`,
              details: isBn
                ? `• পূর্বের বকেয়া: ${formatMoney(customerPrevDue)}\n• বর্তমান চালানের বাকি: ${formatMoney(due)}\n• নতুন মোট বকেয়া হবে: ${formatMoney(projectedDue)}\n• নির্ধারিত ক্রেডিট লিমিট: ${formatMoney(creditLim)}`
                : `• Previous Due: ${formatMoney(customerPrevDue)}\n• Current Invoice Due: ${formatMoney(due)}\n• Projected Total Due: ${formatMoney(projectedDue)}\n• Max Credit Limit: ${formatMoney(creditLim)}`,
              confirmText: isBn ? "হ্যাঁ, সীমা অতিক্রম করেই বিক্রি করুন" : "Proceed Anyway",
              cancelText: isBn ? "বাতিল করুন" : "Cancel",
              danger: true,
              icon: "🛡️"
            });
            if (!proceedCredit) {
              this._submittingSale = false;
              return;
            }
          }
        }

        // Check for items requiring Serial / IMEI
        for (const it of this.cart) {
          if (it.requiresSerial && (!it.serialNumber || !it.serialNumber.trim())) {
            showToast(isBn ? `⚠️ "${it.name}" এর জন্য সিরিয়াল / IMEI নম্বর দেওয়া আবশ্যক!` : `⚠️ Serial / IMEI required for "${it.name}"!`, "warning");
            this._submittingSale = false;
            return;
          }
        }

        let invoiceNo = "";
        let isEditing = false;
        let existingInv = null;

        if (this.editingInvoiceNo) {
          isEditing = true;
          invoiceNo = this.editingInvoiceNo;
          existingInv = await dbGet("invoices", invoiceNo) || (await dbGetAll("invoices")).find(i => i.invoiceNo === invoiceNo);
        } else {
          const prefix = this.settings.invoicePrefix || "INV-";
          invoiceNo = prefix + Date.now().toString().slice(-6);
        }

        const nowIso = new Date().toISOString();

        const bankAccInput = document.getElementById("posBankAccIdInput");
        const linkedBankAccountId = bankAccInput ? bankAccInput.value : (this.posBankAccId || "");

        // Validate account selection for digital and split payments
        if (['Bank', 'MFS', 'Card'].includes(this.posPayMethod) || (this.posPayMethod === 'Split' && parseFloat(this.posSplitDigital) > 0)) {
          if (!linkedBankAccountId || linkedBankAccountId === "undefined" || linkedBankAccountId === "null") {
            showToast(isBn ? "দয়া করে একটি অ্যাকাউন্ট নির্বাচন করুন।" : "Please select an account.", "danger");
            this._submittingSale = false;
            return;
          }
        }

        let linkedBankTxId = null;
        const netSplit = this.posPayMethod === "Split"
          ? normalizeSplitPayment(grandTotal, paid, {
              cash: this.posSplitCash,
              digitalAmount: this.posSplitDigital,
              digitalMethod: this.posSplitMethod || "bKash"
            })
          : null;
        const digitalPayAmt = netSplit
          ? netSplit.netDigital
          : (['Bank', 'MFS', 'Card'].includes(this.posPayMethod) ? roundMoney(Math.min(paid, grandTotal)) : 0);

        const curSessionUser = this.currentUser || window.App?.currentUser || { id: "owner", username: "admin", name: "Admin" };
        let selectedSalesmanId = curSessionUser.id || curSessionUser.username || "owner";
        let selectedSalesmanName = curSessionUser.name || curSessionUser.username || "Admin";
        if (isEditing && existingInv && (existingInv.salesmanId || existingInv.salesmanName)) {
          // Preserve original salesperson on invoice edits
          selectedSalesmanId = existingInv.salesmanId || null;
          selectedSalesmanName = existingInv.salesmanName || selectedSalesmanName;
        } else {
          const allStaffUsers = await dbGetAll("users");
          const matchedLoggedInStaff = (allStaffUsers || []).find(u =>
            u.id === curSessionUser.id ||
            (curSessionUser.username && u.username === curSessionUser.username) ||
            (curSessionUser.name && u.name === curSessionUser.name)
          );
          if (matchedLoggedInStaff) {
            selectedSalesmanId = matchedLoggedInStaff.id;
            selectedSalesmanName = matchedLoggedInStaff.name || matchedLoggedInStaff.username || selectedSalesmanName;
          }
        }

        const invoiceRecord = {
          id: invoiceNo,
          invoiceNo,
          customerId,
          customerName,
          customerPhone,
          salesmanId: selectedSalesmanId || null,
          salesmanName: selectedSalesmanName || null,
          updatedBy: isEditing ? (curSessionUser.name || curSessionUser.username || "Admin") : null,
          items: [...this.cart],
          subtotal,
          discount: invoiceDiscount,
          taxAmount,
          grandTotal,
          paidAmount: Math.min(paid, grandTotal),
          dueAmount: effectiveDue,
          changeAmount: change,
          previousDue: customerPrevDue,
          totalDue: roundMoney(customerPrevDue + effectiveDue),
          paymentMethod: (this.posEmiConfig && due > 0) ? "EMI" : this.posPayMethod,
          posEmiConfig: this.posEmiConfig ? { ...this.posEmiConfig } : null,
          bankAccountId: linkedBankAccountId,
          bankTxId: linkedBankTxId,
          splitPayment: netSplit ? {
            cash: netSplit.netCash,
            digitalMethod: netSplit.digitalMethod,
            digitalAmount: netSplit.netDigital,
            tenderedCash: Math.max(0, roundMoney(parseFloat(this.posSplitCash) || 0))
          } : null,
          loyaltyPointsEarned: (this.settings?.loyaltyEnabled !== false && !isWalkInCustomer) ? Math.floor(grandTotal / Math.max(1, parseFloat(this.settings?.loyaltyEarnPerUnit) || 100)) : 0,
          loyaltyPointsRedeemed: Math.floor(parseFloat(this.posLoyaltyRedeemedPts) || 0),
          appliedCouponId: this.posAppliedCoupon ? this.posAppliedCoupon.id : (existingInv?.appliedCouponId || null),
          appliedCouponCode: this.posAppliedCoupon ? this.posAppliedCoupon.code : (existingInv?.appliedCouponCode || null),
          priceMode: this.posPriceMode || "retail",
          notes: (this.posInvoiceNote || "").trim() || (existingInv?.notes || ""),
          date: nowIso,
          createdAt: nowIso
        };

        const storesList = ["sales", "invoices", "saleItems", "products", "stockMovements", "customers", "bankAccounts", "bankTransactions", "auditLogs", "auditLog"];
        const cartItems = [...this.cart];

        await dbRunTransaction(storesList, async (txStore, tx) => {
          // 1. Save manual customer if created
          if (manualCustomerObj) {
            await txStore("customers").put(manualCustomerObj);
          }

          // If editing an existing sale, revert previous states first
          if (isEditing && existingInv) {
            // Revert previous product stock levels (including Combo Pack constituent child items)
            for (const oldItem of (existingInv.items || [])) {
              const product = await txStore("products").get(oldItem.productId);
              if (product) {
                product.currentStock = (parseFloat(product.currentStock) || 0) + parseFloat(oldItem.quantity);
                product.updatedAt = nowIso;
                await txStore("products").put(product);
                if (product.isComboPack && Array.isArray(product.comboItems)) {
                  for (const ci of product.comboItems) {
                    const childProd = await txStore("products").get(ci.productId);
                    if (childProd) {
                      const restoreQty = (parseFloat(ci.qty) || 1) * (parseFloat(oldItem.quantity) || 1);
                      childProd.currentStock = (parseFloat(childProd.currentStock) || 0) + restoreQty;
                      childProd.updatedAt = nowIso;
                      await txStore("products").put(childProd);
                    }
                  }
                }
              }
            }

            // Revert previous customer due balance & loyalty points
            if (existingInv.customerId) {
              const oldCust = await txStore("customers").get(existingInv.customerId);
              if (oldCust) {
                if ((existingInv.dueAmount || existingInv.due) > 0) {
                  const prevDue = parseFloat(existingInv.dueAmount || existingInv.due || 0);
                  oldCust.dueBalance = roundMoney((parseFloat(oldCust.dueBalance) || 0) - prevDue);
                }
                const prevEarned = Math.floor(parseFloat(existingInv.loyaltyPointsEarned) || 0);
                const prevRedeemed = Math.floor(parseFloat(existingInv.loyaltyPointsRedeemed) || 0);
                if (prevEarned > 0 || prevRedeemed > 0) {
                  const currentPts = Math.floor(parseFloat(oldCust.loyaltyPoints) || 0);
                  oldCust.loyaltyPoints = Math.max(0, currentPts - prevEarned + prevRedeemed);
                }
                await txStore("customers").put(oldCust);
              }
            }

            // Revert previous bank deposit if invoice had bank/digital payment
            if (existingInv.bankAccountId) {
              const oldAccount = await txStore("bankAccounts").get(existingInv.bankAccountId);
              if (oldAccount) {
                const oldDigital = existingInv.splitPayment ? (parseFloat(existingInv.splitPayment.digitalAmount) || 0) : (['Bank', 'MFS', 'Card'].includes(existingInv.paymentMethod) ? (parseFloat(existingInv.paidAmount || existingInv.paid) || 0) : 0);
                if (oldDigital > 0) {
                  oldAccount.currentBalance = roundMoney((parseFloat(oldAccount.currentBalance) || 0) - oldDigital);
                  oldAccount.updatedAt = nowIso;
                  await txStore("bankAccounts").put(oldAccount);

                  await txStore("bankTransactions").put({
                    id: "BT-REV-" + Date.now(),
                    accountId: oldAccount.id,
                    bankName: oldAccount.bankName,
                    type: "Withdraw",
                    amount: oldDigital,
                    destination: "Reversal of Sale #" + invoiceNo,
                    refNo: invoiceNo,
                    date: nowIso,
                    description: "Sale payment reversal due to edit - Invoice #" + invoiceNo,
                    runningBalance: oldAccount.currentBalance,
                    createdAt: nowIso
                  });
                }
              }
            }

            // Clean up old saleItems linked to this invoiceNo
            const allSaleItems = await txStore("saleItems").getAll() || [];
            for (const si of allSaleItems) {
              if (si.invoiceNo === invoiceNo) {
                await txStore("saleItems").delete(si.id);
              }
            }

            // Clean up old stockMovements linked to this invoiceNo
            const allSMs = await txStore("stockMovements").getAll() || [];
            for (const sm of allSMs) {
              if (sm.referenceId === invoiceNo) {
                await txStore("stockMovements").delete(sm.id);
              }
            }
          }

          // 2. Save sales & invoices
          await txStore("sales").put(invoiceRecord);
          await txStore("invoices").put(invoiceRecord);

          // 3. Process each item in cart
          for (const item of cartItems) {
            await txStore("saleItems").put({
              id: "SI-" + Date.now() + "-" + Math.random().toString(36).substr(2, 4),
              invoiceNo,
              ...item
            });

            const product = await txStore("products").get(item.productId);
            if (!product) {
              throw new Error(`Product not found: ${item.productId}`);
            }

            const prevStock = parseFloat(product.currentStock) || 0;
            const changeQty = -parseFloat(item.quantity);
            const newStock = prevStock + changeQty;

            product.currentStock = newStock;
            product.updatedAt = nowIso;
            await txStore("products").put(product);

            await txStore("stockMovements").put({
              id: "SM-" + Date.now() + "-" + Math.random().toString(36).substr(2, 4),
              productId: item.productId,
              productName: product.name,
              type: "Sale",
              previousStock: prevStock,
              changeQty,
              newStock,
              reason: "Sale Invoice #" + invoiceNo,
              referenceId: invoiceNo,
              date: nowIso,
              createdAt: nowIso
            });

            // If this product is a Combo / Offer Pack, also deduct stock from constituent items
            if (product.isComboPack && Array.isArray(product.comboItems)) {
              for (const ci of product.comboItems) {
                const subProd = await txStore("products").get(ci.productId);
                if (subProd) {
                  const subPrev = parseFloat(subProd.currentStock) || 0;
                  const subDeduct = -(parseFloat(ci.qty || 1) * parseFloat(item.quantity || 1));
                  const subNext = subPrev + subDeduct;
                  subProd.currentStock = subNext;
                  subProd.updatedAt = nowIso;
                  await txStore("products").put(subProd);
                  await txStore("stockMovements").put({
                    id: "SM-CMB-" + Date.now() + "-" + Math.random().toString(36).substr(2, 4),
                    productId: subProd.id,
                    productName: subProd.name,
                    type: "Combo Pack Sale",
                    previousStock: subPrev,
                    changeQty: subDeduct,
                    newStock: subNext,
                    reason: `Combo Pack (${product.name}) - Inv #${invoiceNo}`,
                    referenceId: invoiceNo,
                    date: nowIso,
                    createdAt: nowIso
                  });
                }
              }
            }
          }

          // 4. Update bank account if digital payment
          if (digitalPayAmt > 0 && linkedBankAccountId) {
            const account = await txStore("bankAccounts").get(linkedBankAccountId);
            if (account) {
              const prevBal = parseFloat(account.currentBalance) || 0;
              account.currentBalance = roundMoney(prevBal + digitalPayAmt);
              account.updatedAt = nowIso;
              await txStore("bankAccounts").put(account);

              const bankTxId = "BT-" + Date.now();
              linkedBankTxId = bankTxId;
              
              const bankTx = {
                id: bankTxId,
                accountId: account.id,
                bankName: account.bankName,
                type: "Deposit",
                amount: digitalPayAmt,
                source: `POS Sale / বিক্রয় ইনভয়েস #${invoiceNo} (${this.posPayMethod})`,
                refNo: invoiceNo,
                date: nowIso,
                description: `POS sale deposit (${this.posPayMethod}) - Invoice #${invoiceNo} for ${customerName}`,
                runningBalance: account.currentBalance,
                createdAt: nowIso
              };
              await txStore("bankTransactions").put(bankTx);
              
              invoiceRecord.bankTxId = bankTxId;
              await txStore("sales").put(invoiceRecord);
              await txStore("invoices").put(invoiceRecord);
            }
          }

          // 5. Update customer due & Loyalty Points inside transaction
          if (!isWalkInCustomer && customerId) {
            const customerObj = await txStore("customers").get(customerId);
            if (customerObj) {
              if (effectiveDue > 0) {
                customerObj.dueBalance = roundMoney((parseFloat(customerObj.dueBalance) || 0) + effectiveDue);
              }
              if (this.settings?.loyaltyEnabled !== false) {
                const earnUnit = Math.max(1, parseFloat(this.settings?.loyaltyEarnPerUnit) || 100);
                const redeemedPts = Math.floor(parseFloat(this.posLoyaltyRedeemedPts) || 0);
                const earnedPts = Math.floor(grandTotal / earnUnit);
                const currentPts = Math.floor(parseFloat(customerObj.loyaltyPoints) || 0);
                customerObj.loyaltyPoints = Math.max(0, currentPts - redeemedPts + earnedPts);
              }
              customerObj.updatedAt = nowIso;
              await txStore("customers").put(customerObj);
            }
          }
        });

        // 6. Save EMI Plan if configured during POS checkout
        if (this.posEmiConfig && due > 0 && !isWalkInCustomer) {
          const count = Math.max(1, parseInt(this.posEmiConfig.installmentsCount) || 3);
          const freq = this.posEmiConfig.frequency || "monthly";
          const firstDateStr = this.posEmiConfig.firstDueDate || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
          const perInst = roundMoney(effectiveDue / count);
          const schedule = [];
          let accum = 0;
          for (let i = 0; i < count; i++) {
            const d = new Date(firstDateStr + "T00:00:00");
            if (freq === "weekly") d.setDate(d.getDate() + i * 7);
            else d.setMonth(d.getMonth() + i);
            const amt = (i === count - 1) ? roundMoney(effectiveDue - accum) : perInst;
            accum += amt;
            schedule.push({
              installmentNo: i + 1,
              dueDate: d.toISOString().slice(0, 10),
              amount: amt,
              paidAmount: 0,
              status: "Pending",
              paidAt: null
            });
          }
          await dbPut("emiPlans", {
            id: "EMI-" + Date.now(),
            invoiceNo,
            customerId,
            customerName,
            customerPhone,
            totalInvoiceAmount: grandTotal,
            downPayment: paid,
            totalEmiPrincipal: due,
            serviceCharge: emiExtraCharge,
            totalPayable: effectiveDue,
            remainingBalance: effectiveDue,
            installmentsCount: count,
            frequency: freq,
            status: "Active",
            guarantorName: this.posEmiConfig.guarantorName || "",
            guarantorPhone: this.posEmiConfig.guarantorPhone || "",
            guarantorNid: this.posEmiConfig.guarantorNid || "",
            guarantorAddress: this.posEmiConfig.guarantorAddress || "",
            notes: this.posEmiConfig.notes || "",
            schedule,
            createdAt: nowIso,
            updatedAt: nowIso
          });
        }

        // 7. Save Home Delivery / Courier Record if configured during POS checkout
        if (this.posDeliveryConfig) {
          await dbPut("deliveries", {
            id: "DEL-" + Date.now(),
            invoiceNo,
            customerId,
            recipientName: this.posDeliveryConfig.recipientName || customerName,
            recipientPhone: this.posDeliveryConfig.recipientPhone || customerPhone,
            address: this.posDeliveryConfig.address || "",
            courierName: this.posDeliveryConfig.courierName || "Steadfast",
            trackingId: this.posDeliveryConfig.trackingId || "",
            deliveryManName: this.posDeliveryConfig.deliveryManName || "",
            deliveryManPhone: this.posDeliveryConfig.deliveryManPhone || "",
            deliveryCharge: parseFloat(this.posDeliveryConfig.deliveryCharge) || 0,
            codAmount: due,
            status: this.posDeliveryConfig.status || "Pending",
            createdAt: nowIso
          });
        }

        // Record VAT entry if tax was applied
        if (invoiceRecord.taxAmount && parseFloat(invoiceRecord.taxAmount) > 0) {
          await this.recordVatEntryOnSale(invoiceRecord);
        }

        // Guarantee immediate posting to Double-Entry General Ledger (GL 1010 Cash, GL 1100 AR, GL 4010 Revenue)
        if (window.AccountingEngine && typeof window.AccountingEngine.syncOperationalRecordToJournal === "function") {
          try {
            await window.AccountingEngine.syncOperationalRecordToJournal("sales", invoiceRecord);
            await window.AccountingEngine.syncBaselineEquityAndOpeningBalances();
          } catch (accErr) {
            console.warn("Accounting sync on sale:", accErr);
          }
        }

        // Auto-reconcile customer/supplier ledgers & stock when editing an existing invoice
        if (isEditing && typeof this.reconcileCustomerAndSupplierBalances === "function") {
          await this.reconcileCustomerAndSupplierBalances();
        }

        // Refresh cash views if active
        if (this.currentView === "cash_ledger" && typeof renderCashLedger === "function") {
          renderCashLedger(document.getElementById("viewContainer"));
        } else if (this.currentView === "cash_closing" && typeof renderCashClosing === "function") {
          renderCashClosing(document.getElementById("viewContainer"));
        }

        // Track Discount Coupon Usage & Deduct Multi-Batch FEFO Lots
        if (!isEditing && this.posAppliedCoupon && this.posAppliedCoupon.id) {
          try {
            const cpn = await dbGet("discountCoupons", this.posAppliedCoupon.id);
            if (cpn) {
              cpn.usageCount = (parseInt(cpn.usageCount, 10) || 0) + 1;
              cpn.totalDiscountGiven = roundMoney((parseFloat(cpn.totalDiscountGiven) || 0) + invoiceDiscount);
              cpn.lastUsedAt = nowIso;
              await dbPut("discountCoupons", cpn);
            }
          } catch (_) {}
        }
        if (!isEditing && typeof this.deductProductBatchesFEFO === "function") {
          for (const soldIt of cartItems) {
            if (soldIt && soldIt.productId && (parseFloat(soldIt.quantity) || 0) > 0) {
              try { await this.deductProductBatchesFEFO(soldIt.productId, parseFloat(soldIt.quantity) || 0); } catch (_) {}
            }
          }
        }

        // Reset Cart & States
        this.cart = [];
        this.posDiscount = 0;
        this.posDiscountPercent = 0;
        this.posAppliedCoupon = null;
        this.posInvoiceNote = "";
        this.posPaid = null;
        this.posCustomer = "";
        this.editingInvoiceNo = null;
        this.editingInvoiceSalesmanId = null;
        this.editingInvoiceSalesmanName = null;
        this.posLoyaltyRedeemedPts = 0;
        this.posEmiConfig = null;
        this.posDeliveryConfig = null;

        if (typeof this.logActivity === "function") {
          await this.logActivity("pos", "NEW_SALE",
            `ইনভয়েস #${invoiceNo} সম্পন্ন হয়েছে (মোট: ৳${grandTotal.toFixed(2)}, পেইড: ৳${paid.toFixed(2)}, বাকি: ৳${due.toFixed(2)}, কাস্টমার: ${customerName})`,
            `Completed invoice #${invoiceNo} (Total: ৳${grandTotal.toFixed(2)}, Paid: ৳${paid.toFixed(2)}, Due: ৳${due.toFixed(2)}, Customer: ${customerName})`,
            { invoiceNo, grandTotal, paid, due, customerName }
          );
        }
        showToast(_txt("Sale completed successfully", "বিক্রি সফলভাবে সম্পন্ন হয়েছে"), "success");

        await this.viewInvoiceByNo(invoiceNo);
        if (autoPrint) {
          setTimeout(() => {
            if (this.isDirectThermalPrinterConnected && this.isDirectThermalPrinterConnected()) {
              this.executeDirectEscPosPrint("PREVIEW");
            } else if (typeof this.executePhysicalPrintFromPreview === "function") {
              this.executePhysicalPrintFromPreview();
            } else if (typeof this.triggerSystemPrint === "function") {
              this.triggerSystemPrint("POS_Invoice");
            } else {
              window.print();
            }
          }, 220);
        } else if (this.loadThermalPrinterConfig && this.loadThermalPrinterConfig().autoPrintOnPosSale && this.isDirectThermalPrinterConnected && this.isDirectThermalPrinterConnected()) {
          setTimeout(() => {
            this.executeDirectEscPosPrint("PREVIEW");
          }, 180);
        }

      } catch (err) {
        console.error("Sale transaction failed:", err);
        showToast("ভুল হয়েছে। বিক্রি সম্পন্ন করা যায়নি।", "error");
      } finally {
        this._submittingSale = false;
      }
    },

    // INVOICE RECEIPT VIEW & PRINT PREVIEW
    async viewInvoiceByNo(invoiceNo) {
      if (typeof this.openInvoicePrintPreview === "function") {
        await this.openInvoicePrintPreview(invoiceNo);
        return;
      }
      const inv = await dbGet("invoices", invoiceNo);
      if (!inv) return;

      const isThermal = String(this.settings.printerType || "").startsWith("thermal") || this.settings.printerType === "58mm" || this.settings.printerType === "80mm";

      let receiptHtml = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">🧾 বিক্রয় চালান ও রসিদ (#${escapeHtml(inv.invoiceNo)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" id="invoicePrintArea" style="${isThermal ? 'max-width:380px; margin:0 auto; font-family:monospace;' : ''}">
          <div style="text-align:center; margin-bottom:12px; border-bottom:1px dashed var(--border-color); padding-bottom:8px;">
            <h2 style="font-size:18px; font-weight:700; margin-bottom:2px;">${this.settings.shopName}</h2>
            <div style="font-size:11px; color:var(--text-muted);">${this.settings.shopAddress}</div>
            <div style="font-size:11px; color:var(--text-muted);">মোবাইল: ${this.settings.shopPhone}</div>
          </div>

          <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:8px;">
            <div>
              <div>ইনভয়েস: <strong>#${escapeHtml(inv.invoiceNo)}</strong></div>
              <div>তারিখ: ${formatDate(inv.createdAt || inv.date)} ${formatTime(inv.createdAt || inv.date)}</div>
            </div>
            <div style="text-align:right;">
              <div>ক্রেতা: <strong>${inv.customerName || t("walk_in_customer")}</strong></div>
              ${inv.customerPhone ? `<div>ফোন: ${inv.customerPhone}</div>` : ""}
            </div>
          </div>

          <!-- Items Table -->
          <table style="width:100%; font-size:12px; margin-bottom:10px; border-collapse:collapse;">
            <thead>
              <tr style="border-bottom:1px solid var(--border-color); border-top:1px solid var(--border-color);">
                <th style="padding:4px 0; text-align:left;">আইটেম</th>
                <th style="padding:4px 0; text-align:center;">পরিমাণ</th>
                <th style="padding:4px 0; text-align:right;">দর</th>
                <th style="padding:4px 0; text-align:right;">মোট</th>
              </tr>
            </thead>
            <tbody>
              ${(inv.items || []).map(i => `
                <tr style="border-bottom:1px dashed var(--border-color);">
                  <td style="padding:4px 0;">${escapeHtml(i.name)}</td>
                  <td style="padding:4px 0; text-align:center;">${i.quantity}</td>
                  <td style="padding:4px 0; text-align:right;">${formatMoney(i.price)}</td>
                  <td style="padding:4px 0; text-align:right; font-weight:700;">${formatMoney(i.price * i.quantity - (parseFloat(i.discount) || 0))}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>

          <!-- Totals -->
          <div style="display:flex; flex-direction:column; gap:4px; font-size:12px; border-bottom:1px dashed var(--border-color); padding-bottom:8px; margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between;">
              <span>সাব-টোটাল:</span>
              <span>${formatMoney(inv.subtotal)}</span>
            </div>
            ${inv.discount > 0 ? `
              <div style="display:flex; justify-content:space-between; color:var(--success);">
                <span>ছাড়:</span>
                <span>- ${formatMoney(inv.discount)}</span>
              </div>
            ` : ""}
            ${inv.taxAmount > 0 ? `
              <div style="display:flex; justify-content:space-between;">
                <span>ভ্যাট / ট্যাক্স:</span>
                <span>+ ${formatMoney(inv.taxAmount)}</span>
              </div>
            ` : ""}
            <div style="display:flex; justify-content:space-between; font-weight:700; font-size:15px; border-top:1px solid var(--border-color); padding-top:4px;">
              <span>সর্বমোট বিল:</span>
              <span>${formatMoney(inv.grandTotal)}</span>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span>পরিশোধ (${inv.paymentMethod}):</span>
              <span style="font-weight:700; color:var(--success);">${formatMoney(inv.paidAmount)}</span>
            </div>
            ${inv.dueAmount > 0 ? `
              <div style="display:flex; justify-content:space-between; font-weight:700; color:var(--danger);">
                <span>বকেয়া / বাকি:</span>
                <span>${formatMoney(inv.dueAmount)}</span>
              </div>
            ` : ""}
            ${inv.changeAmount > 0 ? `
              <div style="display:flex; justify-content:space-between; font-weight:700; color:var(--info);">
                <span>ফেরত টাকা:</span>
                <span>${formatMoney(inv.changeAmount)}</span>
              </div>
            ` : ""}
          </div>

          <div style="text-align:center; font-size:11px; color:var(--text-muted); margin-top:8px;">
            <div>${this.settings.invoiceFooterNotes || ''}</div>
            ${this.renderReceiptCodeBlock(inv)}
          </div>
        </div>
        <div class="modal-footer" style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-outline" style="color:#25D366; font-weight:700;" onclick="App.shareInvoiceWhatsApp('${inv.invoiceNo}')">📱 WhatsApp</button>
          <button class="btn btn-outline" onclick="App.openEditSaleModal('${inv.invoiceNo}')">✏️ এডিট</button>
          <button class="btn btn-primary" onclick="App.openInvoicePrintPreview('${inv.invoiceNo}')">🖨️ প্রিন্ট প্রিভিউ</button>
          <button class="btn btn-outline" onclick="App.closeModal()">ঠিক আছে</button>
        </div>
      `;

      this.openModal(receiptHtml);
    },

    printCurrentInvoiceModal() {
      const st = window.App.printPreviewState;
      if (st && st.config && typeof window.App.executePhysicalPrintFromPreview === "function") {
        window.App.executePhysicalPrintFromPreview();
        return;
      }
      const area = document.getElementById("invoicePrintArea");
      if (area) {
        if (typeof this.printHtml === "function") {
          this.printHtml(area.innerHTML, "Sales Invoice");
        } else if (typeof this.triggerSystemPrint === "function") {
          this.triggerSystemPrint("Sales Invoice");
        } else {
          window.print();
        }
      }
    },

    // DUE COLLECTION MODAL
    async openCollectCustomerDueModal(customerId = null) {
      const [customers, bankAccounts] = await Promise.all([
        dbGetAll("customers"),
        dbGetAll("bankAccounts")
      ]);
      const selected = customerId ? customers.find(c => c.id === customerId) : null;
      const custDue = selected ? (parseFloat(selected.dueBalance) || 0) : 0;
      const nowDt = formatLocalDateTimeInput(new Date());
      const isBn = (this.currentLang || window.App?.currentLang || "en") === "bn";

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">💵 ${isBn ? "কাস্টমার বাকি আদায়" : "Collect Customer Due"}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <form onsubmit="event.preventDefault(); App.submitCollectCustomerDue();">
            <div class="form-group">
              <label class="form-label">${isBn ? "কাস্টমার নির্বাচন করুন:" : "Select Customer:"}</label>
              ${App.getCustomerComboboxHtml({
                id: "collectCustId",
                selectedId: customerId,
                customers: customers,
                allowWalkIn: false,
                placeholder: isBn ? "কাস্টমার খুঁজুন (নাম বা ফোন)..." : "Search customer (name or phone)...",
                onSelect: "handleCollectCustChange",
                required: true
              })}
            </div>

            <div style="background:var(--bg-surface-alt); padding:10px; border-radius:6px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px; font-weight:600;">${isBn ? "বর্তমান বকেয়া:" : "Current Outstanding Due:"}</span>
              <span id="collectCustCurrentDue" style="font-size:16px; font-weight:700; color:var(--danger);">${formatMoney(custDue)}</span>
            </div>

            <div class="form-group">
              <label class="form-label">${isBn ? "তারিখ ও সময় *:" : "Date & Time *:"}</label>
              <input type="datetime-local" id="collectCustDateTime" class="form-control" value="${nowDt}" required />
            </div>

            <div class="form-group">
              <label class="form-label">${isBn ? "আদায়কৃত টাকা:" : "Amount Collected:"}</label>
              <input type="number" step="any" min="1" id="collectCustAmount" class="form-control" style="font-size:16px; font-weight:700;" value="${custDue > 0 ? custDue : ''}" placeholder="0.00" required />
            </div>

            <div class="form-group">
              <label class="form-label">${isBn ? "পেমেন্ট মাধ্যম:" : "Payment Method:"}</label>
              <select id="collectCustMethod" class="form-control" style="font-weight:600;" onchange="App.onPaymentMethodChange(this.value, 'collectCustBankGroup', 'collectCustBankAccId')">
                <option value="Cash">${isBn ? "💵 ক্যাশ টাকা (Cash)" : "💵 Cash"}</option>
                <option value="Bank">${isBn ? "🏦 ব্যাংক ট্রান্সফার (Bank Transfer)" : "🏦 Bank Transfer"}</option>
                <option value="MFS">${isBn ? "📱 মোবাইল ব্যাংকিং (MFS)" : "📱 MFS"}</option>
              </select>
            </div>
            <div class="form-group" id="collectCustBankGroup" style="display:none;">
              <label class="form-label">${isBn ? "ব্যাংক বা এমএফএস অ্যাকাউন্ট নির্বাচন করুন:" : "Select Bank / MFS Account:"}</label>
              <select id="collectCustBankAccId" class="form-control" style="font-weight:600;">
                ${(bankAccounts || []).length === 0 ? `<option value="">(কোনো অ্যাকাউন্ট নেই - আগে Banking থেকে অ্যাকাউন্ট যোগ করুন)</option>` : 
                  bankAccounts.map(a => `<option value="${a.id}">${escapeHtml(a.bankName)} (${escapeHtml(a.accountNumber || '')}) - ব্যালেন্স: ${formatMoney(a.currentBalance || 0)}</option>`).join("")}
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">${isBn ? "মন্তব্য / নোট:" : "Remarks / Notes:"}</label>
              <input type="text" id="collectCustNote" class="form-control" placeholder="${isBn ? 'যেমন: ক্যাশ রিসিট' : 'e.g. Due collection note'}" />
            </div>

            <div class="form-group" style="background:rgba(15, 118, 110, 0.05); border:1px dashed rgba(15, 118, 110, 0.3); border-radius:8px; padding:10px;">
              <label class="form-label" style="color:var(--primary); font-weight:700; margin-bottom:4px;">📅 ${isBn ? "আংশিক আদায় হলে পরবর্তী ওয়াদার তারিখ (ঐচ্ছিক):" : "Next Promise Date if Partial Paid (Optional):"}</label>
              <input type="date" id="collectCustNextPromiseDate" class="form-control" value="${selected?.duePromiseDate || ''}" />
              <div style="font-size:11px; color:var(--text-muted); margin-top:4px;">${isBn ? "পুরো বকেয়া পরিশোধ হলে ওয়াদার তারিখ স্বয়ংক্রিয়ভাবে ক্লিয়ার হয়ে যাবে।" : "If full due is paid, the promise date will be cleared automatically."}</div>
            </div>

            <button type="submit" class="btn btn-primary btn-block" style="margin-top:14px; font-weight:700;">
              ${isBn ? "আদায় সম্পন্ন করুন" : "Complete Collection"}
            </button>
          </form>
        </div>
      `;
      this.openModal(html);
    },

    async handleCollectCustChange(custId) {
      const c = await dbGet("customers", custId);
      const dueEl = document.getElementById("collectCustCurrentDue");
      const amtEl = document.getElementById("collectCustAmount");
      const nextPromEl = document.getElementById("collectCustNextPromiseDate");
      if (c && dueEl) {
        const dueVal = parseFloat(c.dueBalance) || 0;
        if (nextPromEl) nextPromEl.value = c.duePromiseDate || "";
        if (dueVal < 0) {
          dueEl.innerHTML = `<span style="color:var(--success); font-weight:700;">🌟 অগ্রিম জমা: ${formatMoney(Math.abs(dueVal))}</span>`;
          if (amtEl) amtEl.value = "";
        } else if (dueVal > 0) {
          dueEl.innerHTML = `<span style="color:var(--danger); font-weight:700;">${formatMoney(dueVal)}</span>`;
          if (amtEl) amtEl.value = dueVal;
        } else {
          dueEl.innerHTML = `<span style="color:var(--text-muted); font-weight:700;">৳0.00 (কোনো বাকি নেই)</span>`;
          if (amtEl) amtEl.value = "";
        }
      }
    },

    async submitCollectCustomerDue() {
      const custId = document.getElementById("collectCustId").value;
      const amt = parseFloat(document.getElementById("collectCustAmount").value) || 0;
      const method = document.getElementById("collectCustMethod").value;
      const bankAccId = document.getElementById("collectCustBankAccId")?.value;
      const note = document.getElementById("collectCustNote").value;
      const nextPromiseDate = (document.getElementById("collectCustNextPromiseDate")?.value || "").trim();
      const dtInput = document.getElementById("collectCustDateTime")?.value;
      const isoTimestamp = dtInput ? new Date(dtInput).toISOString() : new Date().toISOString();

      if (!custId || amt <= 0) {
        showToast(_txt("Please enter valid customer and collected amount", "সঠিক কাস্টমার ও আদায়ের পরিমাণ লিখুন"), "warning");
        return;
      }

      const customer = await dbGet("customers", custId);
      if (!customer) return;

      if (custId === "walk-in-customer" || custId === "c_default" || customer.id === "walk-in-customer" || customer.isDefault) {
        const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
        showToast(isBn ? "সাধারণ/খুচরা ক্রেতার ক্ষেত্রে বাকি রাখা বা বাকি আদায় সম্ভব নয়। অনুগ্রহ করে একজন রেজিস্টার্ড কাস্টমার নির্বাচন করুন।" : "Walk-in customers cannot have due payments", "warning");
        return;
      }

      const prevDue = parseFloat(customer.dueBalance) || 0;
      const calculatedNewDue = roundMoney(prevDue - amt);
      customer.dueBalance = calculatedNewDue;
      if (calculatedNewDue <= 0) {
        customer.duePromiseDate = "";
        customer.duePromisedAmount = 0;
        customer.dueFollowupNote = "";
      } else {
        if (nextPromiseDate) {
          customer.duePromiseDate = nextPromiseDate;
        }
        if ((parseFloat(customer.duePromisedAmount) || 0) > calculatedNewDue || nextPromiseDate) {
          customer.duePromisedAmount = calculatedNewDue;
        }
      }
      customer.updatedAt = new Date().toISOString();
      await dbPut("customers", customer);

      const paymentRecordId = "CP-" + Date.now();
      const bankTxId = "BT-" + Date.now();
      let linkedBankAccountId = null;
      let linkedBankTxId = null;

      if (method !== "Cash" && bankAccId) {
        const account = await dbGet("bankAccounts", bankAccId);
        if (account) {
          const prevBal = parseFloat(account.currentBalance) || 0;
          account.currentBalance = roundMoney(prevBal + amt);
          await dbPut("bankAccounts", account);
          linkedBankAccountId = account.id;

          const bankTx = {
            id: bankTxId,
            accountId: account.id,
            bankName: account.bankName,
            type: "Deposit",
            amount: amt,
            source: "Customer Due Collection / বাকি আদায়: " + customer.name,
            refNo: paymentRecordId,
            date: isoTimestamp,
            description: (window.isBn ? "কাস্টমার বাকি আদায় জমা: " : "Customer due collection deposit: ") + customer.name + (note ? ` (${note})` : ""),
            runningBalance: account.currentBalance,
            createdAt: isoTimestamp
          };
          await dbPut("bankTransactions", bankTx);
          linkedBankTxId = bankTx.id;
        }
      }

      const paymentRecord = {
        id: paymentRecordId,
        customerId: custId,
        customerName: customer.name,
        amount: amt,
        paymentMethod: method,
        bankAccountId: linkedBankAccountId,
        bankTxId: linkedBankTxId,
        previousDue: prevDue,
        newDue: customer.dueBalance,
        notes: note,
        date: isoTimestamp,
        createdAt: isoTimestamp
      };
      await dbPut("customerPayments", paymentRecord);

      await logAudit("Customer Due Collected", custId, `Collected ${amt} from ${customer.name} via ${method}. New Balance: ${calculatedNewDue}`);
      this.closeModal();
      if (calculatedNewDue < 0) {
        showToast(`বকেয়া পরিশোধ সম্পন্ন এবং অতিরিক্ত ৳${formatMoney(Math.abs(calculatedNewDue))} কাস্টমারের অগ্রিম জমা (Advance Credit) হিসেবে সংরক্ষিত হয়েছে!`, "success");
      } else {
        showToast(_txt("Due collection saved successfully", "বাকি আদায় সফলভাবে সংরক্ষিত হয়েছে"), "success");
      }
      if (this.currentView === "due") renderDueManagement(document.getElementById("viewContainer"));
      else if (this.currentView === "customers") renderCustomers(document.getElementById("viewContainer"));
      else if (this.currentView === "dashboard") renderDashboard(document.getElementById("viewContainer"));
      setTimeout(() => { this.openPaymentReceiptPrintPreview(paymentRecord.id, 'customer'); }, 150);
    },

    // CUSTOMER PROMISE DATE & CALL FOLLOW-UP TRACKER MODAL
    async openCustomerPromiseModal(customerId) {
      const c = await dbGet("customers", customerId);
      if (!c) return;
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const dueAmt = Math.max(0, roundMoney(parseFloat(c.dueBalance) || 0));
      const todayStr = formatDateToYMD(new Date());
      const curPromiseDate = c.duePromiseDate || todayStr;
      const curPromisedAmt = (parseFloat(c.duePromisedAmount) || 0) > 0 ? roundMoney(parseFloat(c.duePromisedAmount)) : dueAmt;
      const curNote = c.dueFollowupNote || "";
      const logs = Array.isArray(c.dueFollowupLogs) ? c.dueFollowupLogs : [];

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700; display:flex; align-items:center; gap:6px;">
            📅 ${isBn ? "কাস্টমার ওয়াদার তারিখ ও কল ফলো-আপ নোট" : "Customer Promise Date & Call Follow-up"}
          </h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="max-width:520px;">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:10px 12px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div>
              <div style="font-size:14px; font-weight:700; color:var(--text-main);">👤 ${escapeHtml(c.name)}</div>
              <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">
                ${c.phone ? `📞 <a href="tel:${escapeHtml(c.phone)}" style="color:var(--primary); font-weight:700; text-decoration:none;">${escapeHtml(c.phone)}</a>` : (isBn ? "ফোন নম্বর নেই" : "No phone")}
                ${c.address ? ` • 📍 ${escapeHtml(c.address)}` : ""}
              </div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:10.5px; color:var(--text-muted); font-weight:700;">${isBn ? "বর্তমান মোট বকেয়া" : "Current Due"}</div>
              <div style="font-size:16px; font-weight:700; color:var(--danger); font-family:monospace;">${formatMoney(dueAmt)}</div>
            </div>
          </div>

          <form onsubmit="event.preventDefault(); App.saveCustomerPromise('${c.id}');">
            <div class="form-group" style="margin-bottom:10px;">
              <label class="form-label" style="font-weight:700;">📅 ${isBn ? "পরিশোধের ওয়াদার তারিখ (Promise Date) *:" : "Promised Payment Date *:"}</label>
              <input type="date" id="custPromiseDateInput" class="form-control" value="${escapeHtml(curPromiseDate)}" required style="font-weight:700; font-size:14px;" />
              <div style="display:flex; gap:5px; flex-wrap:wrap; margin-top:6px;">
                <button type="button" class="btn btn-xs btn-outline" onclick="App.setPromiseQuickDate(0)">${isBn ? "আজ" : "Today"}</button>
                <button type="button" class="btn btn-xs btn-outline" onclick="App.setPromiseQuickDate(1)">${isBn ? "আগামীকাল" : "Tomorrow"}</button>
                <button type="button" class="btn btn-xs btn-outline" onclick="App.setPromiseQuickDate(3)">${isBn ? "+৩ দিন" : "+3 Days"}</button>
                <button type="button" class="btn btn-xs btn-outline" onclick="App.setPromiseQuickDate(7)">${isBn ? "+৭ দিন" : "+7 Days"}</button>
                <button type="button" class="btn btn-xs btn-outline" onclick="App.setPromiseQuickDate(15)">${isBn ? "+১৫ দিন" : "+15 Days"}</button>
                <button type="button" class="btn btn-xs btn-outline" onclick="App.setPromiseQuickDate(30)">${isBn ? "+১ মাস" : "+30 Days"}</button>
              </div>
            </div>

            <div class="form-group" style="margin-bottom:10px;">
              <label class="form-label" style="font-weight:700;">💵 ${isBn ? "ওয়াদাকৃত টাকার পরিমাণ (Promised Amount):" : "Promised Amount:"}</label>
              <input type="number" step="any" min="0" id="custPromisedAmountInput" class="form-control" value="${curPromisedAmt}" style="font-weight:700; font-size:14px;" />
            </div>

            <div class="form-group" style="margin-bottom:12px;">
              <label class="form-label" style="font-weight:700;">📝 ${isBn ? "কল নোট / কথোপকথনের বিবরণ (Call Follow-up Note):" : "Call Note / Follow-up Remarks:"}</label>
              <textarea id="custFollowupNoteInput" class="form-control" rows="2" placeholder="${isBn ? 'যেমন: ফোন রিসিভ করেছে, আগামী বৃহস্পতিবার বিকাশে পাঠাবে বলেছে...' : 'e.g. Answered call, promised to pay via bKash on Thursday...'}">${escapeHtml(curNote)}</textarea>
              <div style="display:flex; gap:5px; flex-wrap:wrap; margin-top:6px;">
                <button type="button" class="btn btn-xs btn-outline" style="font-size:10.5px;" onclick="App.appendPromiseQuickNote('${isBn ? "📞 ফোন রিসিভ করেছে, নির্ধারিত তারিখে পরিশোধ করবে" : "Answered call, promised to pay on date"}')">📞 ${isBn ? "ফোন রিসিভ করেছে" : "Answered Call"}</button>
                <button type="button" class="btn btn-xs btn-outline" style="font-size:10.5px;" onclick="App.appendPromiseQuickNote('${isBn ? "📵 ফোন রিসিভ করেনি / বন্ধ পাওয়া গেছে" : "Did not pick up / Phone switched off"}')">📵 ${isBn ? "রিসিভ করেনি/বন্ধ" : "No Answer"}</button>
                <button type="button" class="btn btn-xs btn-outline" style="font-size:10.5px;" onclick="App.appendPromiseQuickNote('${isBn ? "📱 বিকাশ বা ব্যাংকে পাঠাবে বলেছে" : "Promised to send via MFS/Bank"}')">📱 ${isBn ? "বিকাশ/ব্যাংকে দিবে" : "Will send via MFS"}</button>
                <button type="button" class="btn btn-xs btn-outline" style="font-size:10.5px;" onclick="App.appendPromiseQuickNote('${isBn ? "🏪 দোকানে এসে নগদ দিয়ে যাবে" : "Will visit shop and pay cash"}')">🏪 ${isBn ? "দোকানে এসে দিবে" : "Will visit shop"}</button>
              </div>
            </div>

            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="submit" class="btn btn-primary" style="flex:2; font-weight:700;">
                ✅ ${isBn ? "ওয়াদা ও কল নোট সংরক্ষণ করুন" : "Save Promise & Note"}
              </button>
              ${c.duePromiseDate ? `
                <button type="button" class="btn btn-outline c-danger" style="flex:1; font-weight:700;" onclick="App.clearCustomerPromise('${c.id}')">
                  🗑️ ${isBn ? "ওয়াদা মুছুন" : "Clear Date"}
                </button>
              ` : ""}
            </div>
          </form>

          ${logs.length > 0 ? `
            <div style="margin-top:14px; border-top:1px solid var(--border-color); padding-top:10px;">
              <div style="font-size:12px; font-weight:700; color:var(--text-main); margin-bottom:6px;">
                📜 ${isBn ? `পূর্ববর্তী তাগাদা ও কল লগ (${logs.length} বার)` : `Previous Follow-up History (${logs.length})`}
              </div>
              <div style="max-height:150px; overflow-y:auto; display:flex; flex-direction:column; gap:6px;">
                ${logs.slice(0, 15).map(lg => `
                  <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:6px; padding:6px 8px; font-size:11px;">
                    <div style="display:flex; justify-content:space-between; font-weight:700; color:var(--text-main);">
                      <span>📅 ${isBn ? "ওয়াদা:" : "Promised:"} ${lg.promiseDate ? formatDate(lg.promiseDate) : "-"} (${formatMoney(lg.promisedAmount || 0)})</span>
                      <span style="color:var(--text-muted); font-size:10px;">${lg.createdAt ? formatDate(lg.createdAt.slice(0, 10)) : ""}</span>
                    </div>
                    ${lg.note ? `<div style="color:var(--text-muted); margin-top:2px;">📝 ${escapeHtml(lg.note)}</div>` : ""}
                  </div>
                `).join("")}
              </div>
            </div>
          ` : ""}
        </div>
      `;
      this.openModal(html);
    },

    setPromiseQuickDate(offsetDays) {
      const inp = document.getElementById("custPromiseDateInput");
      if (!inp) return;
      const d = new Date();
      d.setDate(d.getDate() + (parseInt(offsetDays, 10) || 0));
      inp.value = formatDateToYMD(d);
    },

    appendPromiseQuickNote(text) {
      const inp = document.getElementById("custFollowupNoteInput");
      if (!inp) return;
      const cur = inp.value.trim();
      inp.value = cur ? `${cur} • ${text}` : text;
    },

    async saveCustomerPromise(customerId) {
      const c = await dbGet("customers", customerId);
      if (!c) return;
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const promiseDate = (document.getElementById("custPromiseDateInput")?.value || "").trim();
      const promisedAmt = Math.max(0, roundMoney(parseFloat(document.getElementById("custPromisedAmountInput")?.value) || 0));
      const note = (document.getElementById("custFollowupNoteInput")?.value || "").trim();
      const nowIso = new Date().toISOString();

      c.duePromiseDate = promiseDate;
      c.duePromisedAmount = promisedAmt > 0 ? promisedAmt : Math.max(0, roundMoney(parseFloat(c.dueBalance) || 0));
      c.dueFollowupNote = note;
      c.dueLastFollowupAt = nowIso;

      if (!Array.isArray(c.dueFollowupLogs)) c.dueFollowupLogs = [];
      c.dueFollowupLogs.unshift({
        id: "FLG-" + Date.now(),
        promiseDate,
        promisedAmount: c.duePromisedAmount,
        note,
        by: this.currentUser?.name || this.currentUser?.username || "Staff",
        createdAt: nowIso
      });
      if (c.dueFollowupLogs.length > 30) c.dueFollowupLogs = c.dueFollowupLogs.slice(0, 30);
      c.updatedAt = nowIso;

      await dbPut("customers", c);
      this.closeModal();
      showToast(isBn ? "কাস্টমারের ওয়াদার তারিখ ও কল নোট সংরক্ষিত হয়েছে" : "Customer promise date & call note saved", "success");
      if (this.currentView === "due") renderDueManagement(document.getElementById("viewContainer"));
      else if (this.currentView === "customers") renderCustomers(document.getElementById("viewContainer"));
    },

    async clearCustomerPromise(customerId) {
      const c = await dbGet("customers", customerId);
      if (!c) return;
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      c.duePromiseDate = "";
      c.duePromisedAmount = 0;
      c.dueFollowupNote = "";
      c.updatedAt = new Date().toISOString();
      await dbPut("customers", c);
      this.closeModal();
      showToast(isBn ? "ওয়াদার তারিখ মুছে ফেলা হয়েছে।" : "Promise date cleared.", "info");
      if (this.currentView === "due") renderDueManagement(document.getElementById("viewContainer"));
      else if (this.currentView === "customers") renderCustomers(document.getElementById("viewContainer"));
    },

    async shareFollowupWhatsApp(sourceType, id, instIndex = 0) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const shop = window.App.settings?.shopName || "বিসমিল্লাহ জেনারেল স্টোর";
      if (sourceType === "emi_installment") {
        const plan = await dbGet("emiPlans", id);
        if (!plan || !plan.schedule || !plan.schedule[instIndex]) return;
        const inst = plan.schedule[instIndex];
        const dueAmt = Math.max(0, roundMoney((parseFloat(inst.amount) || 0) - (parseFloat(inst.paidAmount) || 0)));
        const bdPhone = window.App.normalizeBdPhone(plan.customerPhone || "");
        const msg = isBn
          ? `প্রিয় ${plan.customerName},\n*${shop}* থেকে শুভেচ্ছা। আপনার কিস্তি খাতা (#${plan.invoiceNo})-এর কিস্তি #${inst.installmentNo} বাবদ *${formatMoney(dueAmt)}* টাকা পরিশোধের তারিখ: *${formatDate(inst.dueDate)}*।\nঅনুগ্রহপূর্বক নির্ধারিত সময়ে কিস্তি পরিশোধ করার জন্য বিনীত অনুরোধ করা হচ্ছে।\nধন্যবাদ, ${shop}`
          : `Dear ${plan.customerName},\nGreetings from *${shop}*. Your EMI installment #${inst.installmentNo} (Ref: #${plan.invoiceNo}) of *${formatMoney(dueAmt)}* is due on *${formatDate(inst.dueDate)}*.\nKindly arrange the payment at your convenience.\nThank you, ${shop}`;
        const waUrl = bdPhone ? `https://wa.me/${bdPhone}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
        window.safeOpenExternal(waUrl);
      } else {
        const cust = await dbGet("customers", id);
        if (!cust) return;
        const dueAmt = Math.max(0, roundMoney(parseFloat(cust.dueBalance) || 0));
        const promisedAmt = (parseFloat(cust.duePromisedAmount) || 0) > 0 ? roundMoney(parseFloat(cust.duePromisedAmount)) : dueAmt;
        const bdPhone = window.App.normalizeBdPhone(cust.phone || "");
        const datePartBn = cust.duePromiseDate ? ` আপনার ওয়াদার তারিখ: *${formatDate(cust.duePromiseDate)}* (ওয়াদাকৃত পরিমাণ: *${formatMoney(promisedAmt)}*)।` : "";
        const datePartEn = cust.duePromiseDate ? ` Your promised payment date is *${formatDate(cust.duePromiseDate)}* (Promised: *${formatMoney(promisedAmt)}*).` : "";
        const msg = isBn
          ? `প্রিয় ${cust.name},\n*${shop}* থেকে শুভেচ্ছা। আপনার বর্তমান মোট বকেয়া: *${formatMoney(dueAmt)}*।${datePartBn}\nঅনুগ্রহপূর্বক সুবিধাজনক সময়ে বকেয়া পরিশোধ করার জন্য বিনীত অনুরোধ করা হচ্ছে।\nধন্যবাদ, ${shop}`
          : `Dear ${cust.name},\nGreetings from *${shop}*. Your current outstanding due is *${formatMoney(dueAmt)}*.${datePartEn}\nKindly settle the due at your convenience.\nThank you, ${shop}`;
        const waUrl = bdPhone ? `https://wa.me/${bdPhone}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
        window.safeOpenExternal(waUrl);
      }
    },

    // SUPPLIER DUE PAYMENT MODAL
    async openPaySupplierDueModal(supplierId = null) {
      const suppliers = await dbGetAll("suppliers");
      const selected = supplierId ? suppliers.find(s => s.id === supplierId) : null;
      const suppDue = selected ? (parseFloat(selected.dueBalance) || 0) : 0;
      const nowDt = formatLocalDateTimeInput(new Date());
      const isBn = (this.currentLang || window.App?.currentLang || "en") === "bn";

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">🏢 ${isBn ? "মহাজন দেনা পরিশোধ" : "Pay Supplier Due"}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <form onsubmit="event.preventDefault(); App.submitPaySupplierDue();">
            <div class="form-group">
              <label class="form-label">${isBn ? "সাপ্লায়ার / মহাজন নির্বাচন:" : "Select Supplier:"}</label>
              <select id="paySuppId" class="form-control" onchange="App.handlePaySuppChange(this.value)" required>
                <option value="">${isBn ? "নির্বাচন করুন" : "-- Select Supplier --"}</option>
                ${suppliers.map(s => `
                  <option value="${s.id}" ${supplierId === s.id ? 'selected' : ''}>${escapeHtml(s.name)} - ${isBn ? "দেনা" : "Due"}: ${formatMoney(s.dueBalance || 0)}</option>
                `).join("")}
              </select>
            </div>

            <div style="background:var(--bg-surface-alt); padding:10px; border-radius:6px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px; font-weight:600;">${isBn ? "বর্তমান দেনা:" : "Current Outstanding Payable:"}</span>
              <span id="paySuppCurrentDue" style="font-size:16px; font-weight:700; color:var(--danger);">${formatMoney(suppDue)}</span>
            </div>

            <div class="form-group">
              <label class="form-label">${isBn ? "তারিখ ও সময় *:" : "Date & Time *:"}</label>
              <input type="datetime-local" id="paySuppDateTime" class="form-control" value="${nowDt}" required />
            </div>

            <div class="form-group">
              <label class="form-label">${isBn ? "পরিশোধের পরিমাণ:" : "Payment Amount:"}</label>
              <input type="number" step="any" min="1" id="paySuppAmount" class="form-control" style="font-size:16px; font-weight:700;" value="${suppDue > 0 ? suppDue : ''}" placeholder="0.00" required />
            </div>

            <div class="form-group">
              <label class="form-label">${isBn ? "পেমেন্ট মাধ্যম:" : "Payment Method:"}</label>
              <select id="paySuppMethod" class="form-control" style="font-weight:600;" onchange="App.onPaymentMethodChange(this.value, 'paySuppBankGroup', 'paySuppBankAccId')">
                <option value="Cash">${isBn ? "💵 ক্যাশ টাকা (Cash)" : "💵 Cash"}</option>
                <option value="Bank">${isBn ? "🏦 ব্যাংক ট্রান্সফার (Bank Transfer)" : "🏦 Bank Transfer"}</option>
                <option value="MFS">${isBn ? "📱 মোবাইল ব্যাংকিং (MFS)" : "📱 MFS"}</option>
              </select>
            </div>

            <div class="form-group" id="paySuppBankGroup" style="display:none;">
              <label class="form-label">${isBn ? "অ্যাকাউন্ট নির্বাচন করুন *:" : "Select Account *:"}</label>
              <select id="paySuppBankAccId" class="form-control" style="font-weight:600;">
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">${isBn ? "মন্তব্য / চেক নং:" : "Remarks / Cheque No:"}</label>
              <input type="text" id="paySuppNote" class="form-control" placeholder="${isBn ? 'পেমেন্ট নোট বা চেক নম্বর' : 'Payment note or cheque no'}" />
            </div>

            <button type="submit" class="btn btn-primary btn-block" style="margin-top:14px; font-weight:700;">
              ${isBn ? "পরিশোধ সম্পন্ন করুন" : "Complete Payment"}
            </button>
          </form>
        </div>
      `;
      this.openModal(html);
      // Initialize dropdown visibility
      this.onPaymentMethodChange('Cash', 'paySuppBankGroup', 'paySuppBankAccId');
    },

    async handlePaySuppChange(suppId) {
      const s = await dbGet("suppliers", suppId);
      const dueEl = document.getElementById("paySuppCurrentDue");
      const amtEl = document.getElementById("paySuppAmount");
      if (s && dueEl) {
        const dueVal = parseFloat(s.dueBalance) || 0;
        if (dueVal < 0) {
          dueEl.innerHTML = `<span style="color:var(--info); font-weight:700;">🌟 অগ্রিম প্রদান: ${formatMoney(Math.abs(dueVal))}</span>`;
          if (amtEl) amtEl.value = "";
        } else if (dueVal > 0) {
          dueEl.innerHTML = `<span style="color:var(--danger); font-weight:700;">${formatMoney(dueVal)}</span>`;
          if (amtEl) amtEl.value = dueVal;
        } else {
          dueEl.innerHTML = `<span style="color:var(--text-muted); font-weight:700;">৳0.00 (কোনো দেনা নেই)</span>`;
          if (amtEl) amtEl.value = "";
        }
      }
    },

    async submitPaySupplierDue() {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const suppId = document.getElementById("paySuppId").value;
      const amt = parseFloat(document.getElementById("paySuppAmount").value) || 0;
      const method = document.getElementById("paySuppMethod").value;
      const bankAccId = document.getElementById("paySuppBankAccId")?.value;
      const note = document.getElementById("paySuppNote").value;
      const dtInput = document.getElementById("paySuppDateTime")?.value;
      const isoTimestamp = dtInput ? new Date(dtInput).toISOString() : new Date().toISOString();

      if (method !== 'Cash' && !bankAccId) {
        showToast(isBn ? "পেমেন্ট মাধ্যমের জন্য একটি অ্যাকাউন্ট সিলেক্ট করুন" : "Please select an account for the payment method", "warning");
        return;
      }

      if (!suppId || amt <= 0) {
        showToast(_txt("Please enter valid supplier and payment amount", "সঠিক সাপ্লায়ার ও পরিশোধের পরিমাণ লিখুন"), "warning");
        return;
      }

      const supplier = await dbGet("suppliers", suppId);
      if (!supplier) return;

      const prevDue = parseFloat(supplier.dueBalance) || 0;
      const calculatedNewDue = prevDue - amt;
      supplier.dueBalance = calculatedNewDue;
      supplier.updatedAt = new Date().toISOString();
      await dbPut("suppliers", supplier);

      const paymentRecordId = "SP-" + Date.now();
      const bankTxId = "BT-" + Date.now();
      let linkedBankAccountId = null;
      let linkedBankTxId = null;

      if (method !== "Cash" && bankAccId) {
        const account = await dbGet("bankAccounts", bankAccId);
        if (account) {
          const prevBal = parseFloat(account.currentBalance) || 0;
          account.currentBalance = roundMoney(prevBal - amt);
          await dbPut("bankAccounts", account);
          linkedBankAccountId = account.id;

          const bankTx = {
            id: bankTxId,
            accountId: account.id,
            bankName: account.bankName,
            type: "Withdraw",
            amount: amt,
            source: "Supplier Due Payment / মহাজন দেনা পরিশোধ: " + supplier.name,
            refNo: paymentRecordId,
            date: isoTimestamp,
            description: (window.isBn ? "মহাজন দেনা পরিশোধ: " : "Supplier due payment: ") + supplier.name + (note ? ` (${note})` : ""),
            runningBalance: account.currentBalance,
            createdAt: isoTimestamp
          };
          await dbPut("bankTransactions", bankTx);
          linkedBankTxId = bankTx.id;
        }
      }

      const paymentRecord = {
        id: paymentRecordId,
        supplierId: suppId,
        supplierName: supplier.name,
        amount: amt,
        paymentMethod: method,
        bankAccountId: linkedBankAccountId,
        bankTxId: linkedBankTxId,
        previousDue: prevDue,
        newDue: supplier.dueBalance,
        notes: note,
        date: isoTimestamp,
        createdAt: isoTimestamp
      };
      await dbPut("supplierPayments", paymentRecord);

      await logAudit("Supplier Due Paid", suppId, `Paid ${amt} to ${supplier.name} via ${method}. New Balance: ${calculatedNewDue}`);
      this.closeModal();
      if (calculatedNewDue < 0) {
        showToast(`দেনা পরিশোধ সম্পন্ন এবং অতিরিক্ত ৳${formatMoney(Math.abs(calculatedNewDue))} মহাজন অগ্রিম হিসেবে সংরক্ষিত হয়েছে!`, "success");
      } else {
        showToast("মহাজন দেনা পরিশোধ সংরক্ষিত হয়েছে", "success");
      }
      if (this.currentView === "due") renderDueManagement(document.getElementById("viewContainer"));
      else if (this.currentView === "suppliers") renderSuppliers(document.getElementById("viewContainer"));
      else if (this.currentView === "dashboard") renderDashboard(document.getElementById("viewContainer"));
      setTimeout(() => { this.openPaymentReceiptPrintPreview(paymentRecord.id, 'supplier'); }, 150);
    },

    async deleteCustomerPayment(paymentId, customerId = null) {
      if (isPinActive()) {
        const pinOk = await window.App.requestPinUnlock(
          "বকেয়া আদায় ডিলিট নিরাপত্তা",
          "বকেয়া আদায়ের রেকর্ডটি মুছে ফেলার আগে আপনার নিরাপত্তা পাসওয়ার্ড দিন:"
        );
        if (!pinOk) return;
      }
      const payment = await dbGet("customerPayments", paymentId);
      if (!payment) return showToast("পেমেন্ট রেকর্ড পাওয়া যায়নি", "warning");

      const custId = customerId || payment.customerId;
      const cust = await dbGet("customers", custId);

      const ok = await App.confirmAction({
        title: "বাকি আদায়ের রেকর্ড মুছে ফেলার নিশ্চয়তা",
        message: `আপনি কি ${formatMoney(payment.amount || 0)} টাকার এই বাকি আদায়ের রেকর্ডটি মুছে ফেলতে চান?`,
        details: `এটি স্মার্ট রিসাইকেল বিনে ৩০ দিন সংরক্ষিত থাকবে। কাস্টমার (${cust ? cust.name : custId}) এর বকেয়া হিসাবে এই টাকা পুনরায় যোগ হবে।`,
        confirmText: "🗑️ রিসাইকেল বিনে পাঠান",
        cancelText: "বাতিল",
        danger: true,
        icon: "💵"
      });
      if (!ok) return;

      if (cust) {
        cust.dueBalance = (parseFloat(cust.dueBalance) || 0) + (parseFloat(payment.amount) || 0);
        cust.updatedAt = new Date().toISOString();
        await dbPut("customers", cust);
      }

      if (payment.bankAccountId) {
        const account = await dbGet("bankAccounts", payment.bankAccountId);
        if (account) {
          const amt = parseFloat(payment.amount) || 0;
          if (payment.isRefund || amt < 0) {
            const refundAmt = Math.abs(amt);
            account.currentBalance = roundMoney((parseFloat(account.currentBalance) || 0) + refundAmt);
            await dbPut("bankAccounts", account);
            await dbPut("bankTransactions", {
              id: "BT-DEL-" + Date.now(),
              accountId: account.id,
              bankName: account.bankName,
              type: "Deposit",
              amount: refundAmt,
              source: "Customer Advance Refund Deletion / কাস্টমার অগ্রিম ফেরত বাতিল: " + (cust ? cust.name : custId),
              refNo: payment.id,
              date: new Date().toISOString(),
              description: "Advance refund deleted, deposit back: " + (cust ? cust.name : custId),
              runningBalance: account.currentBalance,
              createdAt: new Date().toISOString()
            });
          } else {
            account.currentBalance = roundMoney((parseFloat(account.currentBalance) || 0) - amt);
            await dbPut("bankAccounts", account);
            await dbPut("bankTransactions", {
              id: "BT-DEL-" + Date.now(),
              accountId: account.id,
              bankName: account.bankName,
              type: "Withdraw",
              amount: amt,
              destination: "Customer Due Collection Deletion / কাস্টমার বাকি আদায় বাতিল: " + (cust ? cust.name : custId),
              refNo: payment.id,
              date: new Date().toISOString(),
              description: "Customer collection deleted, withdrawn: " + (cust ? cust.name : custId),
              runningBalance: account.currentBalance,
              createdAt: new Date().toISOString()
            });
          }
        }
      }

      await App.moveToRecycleBin("customerPayments", payment, {
        itemType: "customerPayment",
        title: `বাকি আদায়: ${formatMoney(payment.amount || 0)}`,
        summary: `কাস্টমার: ${cust ? cust.name : custId} • তারিখ: ${formatDate(payment.date || payment.createdAt)} • মাধ্যম: ${payment.paymentMethod || "Cash"}`
      });
      showToast("বাকি আদায়ের রেকর্ড রিসাইকেল বিনে পাঠানো হয়েছে (৩০ দিন সংরক্ষিত থাকবে)", "info");

      if (document.getElementById("customerLedgerArea")) {
        App.openCustomerLedgerModal(custId);
      }
      if (this.currentView === "due" && typeof renderDueManagement === "function") renderDueManagement(document.getElementById("viewContainer"));
      else if (this.currentView === "customers" && typeof renderCustomers === "function") renderCustomers(document.getElementById("viewContainer"));
      else if (this.currentView === "cash_closing" && typeof renderCashClosing === "function") renderCashClosing(document.getElementById("viewContainer"));
      else if (this.currentView === "dashboard" && typeof renderDashboard === "function") renderDashboard(document.getElementById("viewContainer"));
    },

    async deleteSupplierPayment(paymentId, supplierId = null) {
      if (isPinActive()) {
        const pinOk = await window.App.requestPinUnlock(
          "পরিশোধ ডিলিট নিরাপত্তা",
          "মহাজন পরিশোধের রেকর্ডটি মুছে ফেলার আগে আপনার নিরাপত্তা পাসওয়ার্ড দিন:"
        );
        if (!pinOk) return;
      }
      const payment = await dbGet("supplierPayments", paymentId);
      if (!payment) return showToast("পেমেন্ট রেকর্ড পাওয়া যায়নি", "warning");

      const suppId = supplierId || payment.supplierId;
      const supp = await dbGet("suppliers", suppId);

      const ok = await App.confirmAction({
        title: "মহাজন পরিশোধ রেকর্ড মুছে ফেলার নিশ্চয়তা",
        message: `আপনি কি ${formatMoney(payment.amount || 0)} টাকার এই পরিশোধ রেকর্ডটি মুছে ফেলতে চান?`,
        details: `এটি স্মার্ট রিসাইকেল বিনে ৩০ দিন সংরক্ষিত থাকবে। মহাজন (${supp ? supp.name : suppId}) এর দেনা হিসাবে এই টাকা পুনরায় যোগ হবে।`,
        confirmText: "🗑️ রিসাইকেল বিনে পাঠান",
        cancelText: "বাতিল",
        danger: true,
        icon: "💳"
      });
      if (!ok) return;

      if (supp) {
        supp.dueBalance = (parseFloat(supp.dueBalance) || 0) + (parseFloat(payment.amount) || 0);
        supp.updatedAt = new Date().toISOString();
        await dbPut("suppliers", supp);
      }

      if (payment.bankAccountId) {
        const account = await dbGet("bankAccounts", payment.bankAccountId);
        if (account) {
          const amt = parseFloat(payment.amount) || 0;
          account.currentBalance = roundMoney((parseFloat(account.currentBalance) || 0) + amt);
          await dbPut("bankAccounts", account);
          await dbPut("bankTransactions", {
            id: "BT-DEL-" + Date.now(),
            accountId: account.id,
            bankName: account.bankName,
            type: "Deposit",
            amount: amt,
            source: "Supplier Due Payment Deversal / মহাজন দেনা পরিশোধ বাতিল: " + (supp ? supp.name : suppId),
            refNo: payment.id,
            date: new Date().toISOString(),
            description: "Supplier payment deleted, refunded to account: " + (supp ? supp.name : suppId),
            runningBalance: account.currentBalance,
            createdAt: new Date().toISOString()
          });
        }
      }

      await App.moveToRecycleBin("supplierPayments", payment, {
        itemType: "supplierPayment",
        title: `মহাজন দেনা পরিশোধ: ${formatMoney(payment.amount || 0)}`,
        summary: `মহাজন: ${supp ? supp.name : suppId} • তারিখ: ${formatDate(payment.date || payment.createdAt)} • মাধ্যম: ${payment.paymentMethod || "Cash"}`
      });
      showToast("মহাজন পরিশোধ রেকর্ড রিসাইকেল বিনে পাঠানো হয়েছে (৩০ দিন সংরক্ষিত থাকবে)", "info");

      if (document.getElementById("supplierLedgerArea")) {
        App.openSupplierLedgerModal(suppId);
      }
      if (this.currentView === "due" && typeof renderDueManagement === "function") renderDueManagement(document.getElementById("viewContainer"));
      else if (this.currentView === "suppliers" && typeof renderSuppliers === "function") renderSuppliers(document.getElementById("viewContainer"));
      else if (this.currentView === "cash_closing" && typeof renderCashClosing === "function") renderCashClosing(document.getElementById("viewContainer"));
      else if (this.currentView === "dashboard" && typeof renderDashboard === "function") renderDashboard(document.getElementById("viewContainer"));
    },

    async openCustomerDueAdjustmentModal(customerId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const nowDt = formatLocalDateTimeInput(new Date());
      this.guardAction("customer.due_adjust", isBn ? "কাস্টমার বকেয়া ম্যানুয়াল সমন্বয় (Customer Due Adjustment)" : "Customer Due Adjustment", async () => {
        const c = await dbGet("customers", customerId);
        if (!c) return showToast("কাস্টমার পাওয়া যায়নি", "warning");
        if (c.id === "walk-in-customer" || c.id === "c_default" || c.isDefault) {
          return showToast(isBn ? "সাধারণ/খুচরা ক্রেতার ক্ষেত্রে বকেয়া সমন্বয় প্রযোজ্য নয়" : "Due adjustment is not applicable for Walk-in customer", "warning");
        }

        const curDue = parseFloat(c.dueBalance) || 0;
        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">⚖️ কাস্টমার বকেয়া সমন্বয় (${escapeHtml(c.name)})</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <form onsubmit="event.preventDefault(); App.submitCustomerDueAdjustment('${c.id}');">
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:6px; margin-bottom:12px;">
                <div style="font-size:12px; color:var(--text-muted);">বর্তমান রেকর্ডকৃত মোট বকেয়া:</div>
                <div style="font-size:18px; font-weight:700; color:var(--danger);">${formatMoney(curDue)}</div>
              </div>

              <div class="form-group">
                <label class="form-label">তারিখ ও সময় (Date & Time) *:</label>
                <input type="datetime-local" id="custAdjDateTime" class="form-control" value="${nowDt}" required />
              </div>

              <div class="form-group">
                <label class="form-label">সমন্বয়ের ধরন:</label>
                <select id="custAdjType" class="form-control" onchange="App.handleCustAdjTypeChange()">
                  <option value="deduct">বকেয়া কমানো (Discount / Waiver / ছাড়ে মওকুফ)</option>
                  <option value="add">বকেয়া বাড়ানো (Additional Charge / পূর্বের ভুল বকেয়া যোগ)</option>
                  <option value="set">সরাসরি নতুন ব্যালেন্স নির্ধারণ</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label" id="custAdjAmountLabel">টাকার পরিমাণ:</label>
                <input type="number" step="any" min="0.01" id="custAdjAmount" class="form-control" placeholder="0.00" required />
              </div>

              <div class="form-group">
                <label class="form-label">সমন্বয়ের কারণ / নোট:</label>
                <input type="text" id="custAdjReason" class="form-control" placeholder="${_txt("e.g., Special discount, balance correction, etc.", "যেমন: বিশেষ ছাড়, হিসাবের ভুল সংশোধন ইত্যাদি")}" required />
              </div>

              <div style="display:flex; gap:8px; margin-top:14px;">
                <button type="submit" class="btn btn-primary btn-block" style="font-weight:700;">সমন্বয় সংরক্ষণ করুন</button>
                <button type="button" class="btn btn-outline" onclick="App.closeModal()">বাতিল</button>
              </div>
            </form>
          </div>
        `;
        this.openModal(html);
      });
    },

    handleCustAdjTypeChange() {
      const type = document.getElementById("custAdjType")?.value;
      const label = document.getElementById("custAdjAmountLabel");
      if (label) {
        if (type === "set") label.textContent = "নতুন সঠিক ব্যালেন্স:";
        else label.textContent = "টাকার পরিমাণ:";
      }
    },

    async submitCustomerDueAdjustment(customerId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      this.guardAction("customer.due_adjust", isBn ? "কাস্টমার বকেয়া ম্যানুয়াল সমন্বয় (Customer Due Adjustment)" : "Customer Due Adjustment", async () => {
        if (isPinActive()) {
          const pinOk = await window.App.requestPinUnlock(
            "সমন্বয় অনুমোদন পাসওয়ার্ড",
            "ম্যানুয়াল বকেয়া সমন্বয় করার জন্য আপনার নিরাপত্তা পাসওয়ার্ড দিন:"
          );
          if (!pinOk) return;
        }

        const c = await dbGet("customers", customerId);
        if (!c) return;

        const type = document.getElementById("custAdjType").value;
        const amt = parseFloat(document.getElementById("custAdjAmount").value) || 0;
        const reason = document.getElementById("custAdjReason").value.trim();
        const dtInput = document.getElementById("custAdjDateTime")?.value;
        const isoTimestamp = dtInput ? new Date(dtInput).toISOString() : new Date().toISOString();

        if (isNaN(amt) || amt < 0) return showToast("সঠিক পরিমাণ লিখুন", "warning");
        if (!reason) return showToast("সমন্বয়ের কারণ উল্লেখ করুন", "warning");

        const curDue = parseFloat(c.dueBalance) || 0;
        let newDue = curDue;

        if (type === "deduct") {
          newDue = roundMoney(curDue - amt);
        } else if (type === "add") {
          newDue = roundMoney(curDue + amt);
        } else if (type === "set") {
          newDue = roundMoney(amt);
        }

        const diff = newDue - curDue;

        // Show confirmation modal
        const ok = await App.confirmAction({
          title: isBn ? "কাস্টমার বকেয়া সমন্বয় নিশ্চিতকরণ" : "Confirm Customer Due Adjustment",
          message: isBn ? `আপনি কি "${c.name}" এর বকেয়া অ্যাডজাস্টমেন্ট করতে নিশ্চিত?` : `Adjust due balance for "${c.name}"?`,
          details: isBn 
            ? `• পূর্বের বকেয়া: ${formatMoney(curDue)}\n• নতুন সমন্বিত বকেয়া: ${formatMoney(newDue)}\n• অ্যাডজাস্টমেন্ট পরিমাণ: ${formatMoney(Math.abs(diff))} (${diff < 0 ? 'বকেয়া হ্রাস/ছাড়' : diff > 0 ? 'বকেয়া বৃদ্ধি' : 'অপরিবর্তিত'})\n• কারণ / নোট: ${reason}`
            : `• Previous Due: ${formatMoney(curDue)}\n• New Adjusted Due: ${formatMoney(newDue)}\n• Adjustment Amount: ${formatMoney(Math.abs(diff))}\n• Reason: ${reason}`,
          confirmText: isBn ? "হ্যাঁ, সমন্বয় সংরক্ষণ করুন" : "Confirm Adjustment",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: false,
          icon: "⚖️"
        });

        if (!ok) return;

        c.dueBalance = newDue;
        c.updatedAt = new Date().toISOString();
        await dbPut("customers", c);

        // Record adjustment in customerPayments for ledger audit trail
        const isIncrease = diff > 0;
        const adjRecord = {
          id: "CADJ-" + Date.now(),
          customerId: c.id,
          customerName: c.name,
          amount: Math.abs(diff),
          paymentMethod: "Adjustment",
          adjustmentType: isIncrease ? "increase" : "decrease",
          previousDue: curDue,
          newDue: newDue,
          notes: `Due Adjustment (${type}): ${reason}`,
          date: isoTimestamp,
          createdAt: isoTimestamp
        };
        await dbPut("customerPayments", adjRecord);

        await logAudit("Customer Due Adjusted", c.id, `Adjusted due from ${curDue} to ${newDue}. Reason: ${reason}`);
        this.closeModal();
        showToast(isBn ? "কাস্টমার বকেয়া সফলভাবে সমন্বয় করা হয়েছে" : "Customer due adjusted successfully", "success");

        if (document.getElementById("customerLedgerArea")) {
          this.openCustomerLedgerModal(c.id);
        }
        if (this.currentView === "due" && typeof renderDueManagement === "function") renderDueManagement(document.getElementById("viewContainer"));
        else if (this.currentView === "customers" && typeof renderCustomers === "function") renderCustomers(document.getElementById("viewContainer"));
        else if (this.currentView === "dashboard" && typeof renderDashboard === "function") renderDashboard(document.getElementById("viewContainer"));
      });
    },

    async openSupplierDueAdjustmentModal(supplierId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const nowDt = formatLocalDateTimeInput(new Date());
      this.guardAction("supplier.due_adjust", isBn ? "সাপ্লায়ার দেনা ম্যানুয়াল সমন্বয় (Supplier Due Adjustment)" : "Supplier Due Adjustment", async () => {
        const s = await dbGet("suppliers", supplierId);
        if (!s) return showToast("মহাজন পাওয়া যায়নি", "warning");

        const curDue = parseFloat(s.dueBalance) || 0;
        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">⚖️ মহাজন দেনা সমন্বয় (${escapeHtml(s.name)})</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <form onsubmit="event.preventDefault(); App.submitSupplierDueAdjustment('${s.id}');">
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:6px; margin-bottom:12px;">
                <div style="font-size:12px; color:var(--text-muted);">বর্তমান রেকর্ডকৃত মোট দেনা:</div>
                <div style="font-size:18px; font-weight:700; color:var(--danger);">${formatMoney(curDue)}</div>
              </div>

              <div class="form-group">
                <label class="form-label">তারিখ ও সময় (Date & Time) *:</label>
                <input type="datetime-local" id="suppAdjDateTime" class="form-control" value="${nowDt}" required />
              </div>

              <div class="form-group">
                <label class="form-label">সমন্বয়ের ধরন:</label>
                <select id="suppAdjType" class="form-control" onchange="App.handleSuppAdjTypeChange()">
                  <option value="deduct">দেনা কমানো (Discount / Waiver / মহাজন ছাড় দিয়েছেন)</option>
                  <option value="add">দেনা বাড়ানো (Additional Charge / পূর্বের দেনা যোগ)</option>
                  <option value="set">সরাসরি নতুন দেনা নির্ধারণ</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label" id="suppAdjAmountLabel">টাকার পরিমাণ:</label>
                <input type="number" step="any" min="0.01" id="suppAdjAmount" class="form-control" placeholder="0.00" required />
              </div>

              <div class="form-group">
                <label class="form-label">সমন্বয়ের কারণ / নোট:</label>
                <input type="text" id="suppAdjReason" class="form-control" placeholder="${_txt("e.g., Special discount, balance correction, etc.", "যেমন: বিশেষ ছাড়, হিসাবের ভুল সংশোধন ইত্যাদি")}" required />
              </div>

              <div style="display:flex; gap:8px; margin-top:14px;">
                <button type="submit" class="btn btn-primary btn-block" style="font-weight:700;">সমন্বয় সংরক্ষণ করুন</button>
                <button type="button" class="btn btn-outline" onclick="App.closeModal()">বাতিল</button>
              </div>
            </form>
          </div>
        `;
        this.openModal(html);
      });
    },

    handleSuppAdjTypeChange() {
      const type = document.getElementById("suppAdjType")?.value;
      const label = document.getElementById("suppAdjAmountLabel");
      if (label) {
        if (type === "set") label.textContent = "নতুন সঠিক দেনা:";
        else label.textContent = "টাকার পরিমাণ:";
      }
    },

    async submitSupplierDueAdjustment(supplierId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      this.guardAction("supplier.due_adjust", isBn ? "সাপ্লায়ার দেনা ম্যানুয়াল সমন্বয় (Supplier Due Adjustment)" : "Supplier Due Adjustment", async () => {
        if (isPinActive()) {
          const pinOk = await window.App.requestPinUnlock(
            "সমন্বয় অনুমোদন পাসওয়ার্ড",
            "ম্যানুয়াল দেনা সমন্বয় করার জন্য আপনার নিরাপত্তা পাসওয়ার্ড দিন:"
          );
          if (!pinOk) return;
        }

        const s = await dbGet("suppliers", supplierId);
        if (!s) return;

        const type = document.getElementById("suppAdjType").value;
        const amt = parseFloat(document.getElementById("suppAdjAmount").value) || 0;
        const reason = document.getElementById("suppAdjReason").value.trim();
        const dtInput = document.getElementById("suppAdjDateTime")?.value;
        const isoTimestamp = dtInput ? new Date(dtInput).toISOString() : new Date().toISOString();

        if (isNaN(amt) || amt < 0) return showToast("সঠিক পরিমাণ লিখুন", "warning");
        if (!reason) return showToast("সমন্বয়ের কারণ উল্লেখ করুন", "warning");

        const curDue = parseFloat(s.dueBalance) || 0;
        let newDue = curDue;

        if (type === "deduct") {
          newDue = roundMoney(curDue - amt);
        } else if (type === "add") {
          newDue = roundMoney(curDue + amt);
        } else if (type === "set") {
          newDue = roundMoney(amt);
        }

        const diff = newDue - curDue;

        // Show confirmation modal
        const ok = await App.confirmAction({
          title: isBn ? "মহাজন দেনা সমন্বয় নিশ্চিতকরণ" : "Confirm Supplier Due Adjustment",
          message: isBn ? `আপনি কি "${s.name}" এর দেনা অ্যাডজাস্টমেন্ট করতে নিশ্চিত?` : `Adjust due balance for supplier "${s.name}"?`,
          details: isBn 
            ? `• পূর্বের দেনা: ${formatMoney(curDue)}\n• নতুন সমন্বিত দেনা: ${formatMoney(newDue)}\n• অ্যাডজাস্টমেন্ট পরিমাণ: ${formatMoney(Math.abs(diff))} (${diff < 0 ? 'দেনা হ্রাস/ছাড়' : diff > 0 ? 'দেনা বৃদ্ধি' : 'অপরিবর্তিত'})\n• কারণ / নোট: ${reason}`
            : `• Previous Payable: ${formatMoney(curDue)}\n• New Adjusted Payable: ${formatMoney(newDue)}\n• Adjustment Amount: ${formatMoney(Math.abs(diff))}\n• Reason: ${reason}`,
          confirmText: isBn ? "হ্যাঁ, দেনা সমন্বয় করুন" : "Confirm Adjustment",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: false,
          icon: "⚖️"
        });

        if (!ok) return;

        s.dueBalance = newDue;
        s.updatedAt = new Date().toISOString();
        await dbPut("suppliers", s);

        // Record adjustment in supplierPayments for ledger audit trail
        const isIncrease = diff > 0;
        const adjRecord = {
          id: "SADJ-" + Date.now(),
          supplierId: s.id,
          supplierName: s.name,
          amount: Math.abs(diff),
          paymentMethod: "Adjustment",
          adjustmentType: isIncrease ? "increase" : "decrease",
          previousDue: curDue,
          newDue: newDue,
          notes: `Due Adjustment (${type}): ${reason}`,
          date: isoTimestamp,
          createdAt: isoTimestamp
        };
        await dbPut("supplierPayments", adjRecord);

        await logAudit("Supplier Due Adjusted", s.id, `Adjusted due from ${curDue} to ${newDue}. Reason: ${reason}`);
        this.closeModal();
        showToast(isBn ? "মহাজন দেনা সফলভাবে সমন্বয় করা হয়েছে" : "Supplier due adjusted successfully", "success");

        if (document.getElementById("supplierLedgerArea")) {
          this.openSupplierLedgerModal(s.id);
        }
        if (this.currentView === "due" && typeof renderDueManagement === "function") renderDueManagement(document.getElementById("viewContainer"));
        else if (this.currentView === "suppliers" && typeof renderSuppliers === "function") renderSuppliers(document.getElementById("viewContainer"));
        else if (this.currentView === "dashboard" && typeof renderDashboard === "function") renderDashboard(document.getElementById("viewContainer"));
      });
    },

    // STOCK ADJUSTMENT & DAMAGE/LOSS WRITE-OFF VOUCHER MODAL
    async openStockAdjustmentModal(productId) {
      const p = await dbGet("products", productId);
      if (!p) return;
      const isBn = this.currentLang === "bn";
      const unitCost = parseFloat(p.purchasePrice) || 0;

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">⚖️ ${isBn ? "স্টক সমন্বয় ও ড্যামেজ রাইট-অফ ভাউচার" : "Stock Adjustment & Write-Off Voucher"}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; margin-bottom:12px; border:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div>
              <div style="font-weight:700; font-size:14px; color:var(--text-main);">${escapeHtml(p.name)}</div>
              <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
                ${isBn ? "বর্তমান মজুদ:" : "Current Stock:"} <strong style="color:var(--primary);">${p.currentStock} ${p.unit || (isBn ? "টি" : "pcs")}</strong> • ${isBn ? "ক্রয়মূল্য:" : "Unit Cost:"} <strong>${formatMoney(unitCost)}</strong>
              </div>
            </div>
          </div>

          <form onsubmit="event.preventDefault(); App.submitStockAdjustment('${p.id}');">
            <div class="form-group">
              <label class="form-label">${isBn ? "সমন্বয়ের ধরন:" : "Adjustment Type:"}</label>
              <select id="adjType" class="form-control" onchange="App.updateStockAdjLossPreview(${unitCost})">
                <option value="decrease" selected>${isBn ? "➖ বাদ দিন (-) / মজুদ হ্রাস (ড্যামেজ/নষ্ট/হারানো/স্যাম্পল)" : "➖ Decrease Stock (-) / Write-Off"}</option>
                <option value="increase">${isBn ? "➕ যোগ করুন (+) / মজুদ বৃদ্ধি" : "➕ Increase Stock (+)"}</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">${isBn ? "পরিমাণ:" : "Quantity:"}</label>
              <input type="number" step="any" min="0.01" id="adjQty" class="form-control" placeholder="${isBn ? 'যেমন: ৫' : 'e.g. 5'}" oninput="App.updateStockAdjLossPreview(${unitCost})" required />
            </div>

            <div class="form-group">
              <label class="form-label">${isBn ? "কারণ:" : "Reason:"}</label>
              <select id="adjReason" class="form-control" onchange="App.updateStockAdjLossPreview(${unitCost})">
                <option value="Damaged / Broken">${isBn ? "পণ্য নষ্ট বা ক্ষতিগ্রস্ত (Damaged)" : "Damaged / Broken"}</option>
                <option value="Expired">${isBn ? "মেয়াদ উত্তীর্ণ (Expired)" : "Expired"}</option>
                <option value="Sample / Free Stock">${isBn ? "ফ্রি স্যাম্পল বা উপহার (Sample / Free)" : "Sample / Free Stock"}</option>
                <option value="Lost / Theft">${isBn ? "হারানো বা চুরি (Lost / Theft)" : "Lost / Theft"}</option>
                <option value="Inventory Count Correction">${isBn ? "স্টক গণনায় ভুল সংশোধন (Count Correction)" : "Inventory Count Correction"}</option>
                <option value="Customer Return">${isBn ? "কাস্টমার ফেরত (Customer Return)" : "Customer Return"}</option>
                <option value="Other">${isBn ? "অন্যান্য কারণ (Other)" : "Other Reason"}</option>
              </select>
            </div>

            <!-- Financial Loss & Write-Off Voucher Box -->
            <div id="adjLossBox" style="background:var(--danger-subtle, #fef2f2); border:1px solid var(--danger, #ef4444); border-radius:8px; padding:10px 12px; margin-bottom:12px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                <span style="font-size:12px; font-weight:700; color:var(--danger);">💸 ${isBn ? "আনুমানিক আর্থিক ক্ষতি (ক্রয়মূল্য অনুযায়ী):" : "Estimated Financial Loss (At Cost):"}</span>
                <span id="adjLossVal" style="font-size:15px; font-weight:700; color:var(--danger); font-family:monospace;">৳0.00</span>
              </div>
              <label style="display:flex; align-items:center; gap:8px; font-size:12px; font-weight:600; cursor:pointer; margin-bottom:4px;">
                <input type="checkbox" id="adjPostExpense" checked style="accent-color:var(--danger); width:15px; height:15px;" />
                <span>${isBn ? "স্বয়ংক্রিয়ভাবে দোকানের খরচে (Expense) ও লাভ-ক্ষতি রিপোর্টে সমন্বয় করুন" : "Auto-post financial loss to Shop Expenses & P&L Report"}</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; font-size:12px; font-weight:600; cursor:pointer; margin:0;">
                <input type="checkbox" id="adjPrintVoucher" checked style="accent-color:var(--primary); width:15px; height:15px;" />
                <span>🖨️ ${isBn ? "সংরক্ষণের পর ড্যামেজ রাইট-অফ ভাউচার প্রিন্ট প্রিভিউ দেখান" : "Open printable Write-Off Voucher after saving"}</span>
              </label>
            </div>

            <div class="form-group">
              <label class="form-label">${isBn ? "মন্তব্য / বিবরণ (ঐচ্ছিক):" : "Remarks / Notes (Optional):"}</label>
              <input type="text" id="adjNotes" class="form-control" placeholder="${isBn ? 'অতিরিক্ত বিবরণ লিখুন' : 'Enter additional notes'}" />
            </div>

            <button type="submit" class="btn btn-primary btn-block" style="margin-top:14px; font-weight:700; height:42px; border-radius:10px;">
              🔒 ${isBn ? "স্টক আপডেট ও রাইট-অফ ভাউচার নিশ্চিত করুন" : "Authorize & Save Stock Adjustment"}
            </button>
          </form>
        </div>
      `;
      this.openModal(html);
    },

    updateStockAdjLossPreview(unitCost) {
      const type = document.getElementById("adjType")?.value || "decrease";
      const qty = parseFloat(document.getElementById("adjQty")?.value) || 0;
      const lossBox = document.getElementById("adjLossBox");
      const lossVal = document.getElementById("adjLossVal");
      if (lossBox) lossBox.style.display = type === "decrease" ? "block" : "none";
      if (lossVal) lossVal.textContent = formatMoney(roundMoney(qty * (parseFloat(unitCost) || 0)));
    },

    async submitStockAdjustment(productId) {
      const type = document.getElementById("adjType").value;
      const qty = parseFloat(document.getElementById("adjQty").value) || 0;
      const reason = document.getElementById("adjReason").value;
      const notes = (document.getElementById("adjNotes")?.value || "").trim();
      const postExpense = document.getElementById("adjPostExpense")?.checked;
      const printVoucher = document.getElementById("adjPrintVoucher")?.checked;
      const isBn = this.currentLang === "bn";

      if (qty <= 0) {
        showToast(isBn ? "সঠিক পরিমাণ লিখুন" : "Please enter a valid quantity", "warning");
        return;
      }

      if (isPinActive()) {
        const pinOk = await requireSecurity("adjust_stock", {
          title: isBn ? "স্টক সমন্বয় অনুমোদন পাসওয়ার্ড" : "Stock Adjustment Authorization",
          message: isBn 
            ? "পণ্যের মজুদ (স্টক) ম্যানুয়াল সমন্বয়ের জন্য আপনার সিকিউরিটি পিন বা পাসওয়ার্ড দিন:" 
            : "Enter your security PIN or password to authorize manual stock adjustment."
        });
        if (!pinOk) return;
      }

      const p = await dbGet("products", productId);
      const unitCost = p ? (parseFloat(p.purchasePrice) || 0) : 0;
      const lossAmount = type === "decrease" ? roundMoney(qty * unitCost) : 0;
      const voucherNo = "WO-" + Date.now().toString().slice(-6);
      const nowIso = new Date().toISOString();

      const changeQty = type === "increase" ? qty : -qty;
      await recordStockMovement(productId, "Manual Adjustment", changeQty, `${reason} (#${voucherNo})` + (notes ? " - " + notes : ""));

      if (type === "decrease" && postExpense && lossAmount > 0) {
        await dbPut("expenses", {
          id: "EXP-WO-" + Date.now(),
          category: "Damaged / Stock Write-Off",
          amount: lossAmount,
          paymentMethod: "Stock Write-Off",
          notes: `Stock Write-Off (#${voucherNo}): ${p ? p.name : productId} (${qty} ${p?.unit || 'pcs'} - ${reason}) ${notes}`,
          date: nowIso,
          createdAt: nowIso
        });
      }

      await logAudit("Stock Adjusted", productId, `Voucher: #${voucherNo}, Type: ${type}, Qty: ${changeQty}, Reason: ${reason}, Loss: ${lossAmount}`);

      this.closeModal();
      showToast(isBn ? "স্টক সফলভাবে সমন্বয় করা হয়েছে" : "Stock adjusted successfully", "success");
      if (this.currentView === "products") renderProducts(document.getElementById("viewContainer"));
      else if (this.currentView === "stock_history") renderStockHistory(document.getElementById("viewContainer"));
      else if (this.currentView === "dashboard") renderDashboard(document.getElementById("viewContainer"));

      if (printVoucher && typeof this.openStockAdjustmentVoucherPreview === "function") {
        setTimeout(() => {
          this.openStockAdjustmentVoucherPreview({
            voucherNo,
            date: nowIso,
            productName: p ? p.name : productId,
            unit: p ? (p.unit || "pcs") : "pcs",
            type,
            qty,
            unitCost,
            lossAmount,
            reason,
            notes,
            postedToExpense: !!(type === "decrease" && postExpense && lossAmount > 0)
          });
        }, 120);
      }
    },

    // CUSTOMER LEDGER MODAL & PRINTING
    async generateCustomerLedgerHtml(customerId, startDate = null, endDate = null) {
      const c = await dbGet("customers", customerId);
      if (!c) return "<p>কাস্টমার পাওয়া যায়নি</p>";
      const sales = await dbGetAll("sales");
      const payments = await dbGetAll("customerPayments");
      const salesReturns = await dbGetAll("salesReturns");

      const custSales = (sales || []).filter(s => s.customerId === customerId);
      const custPayments = (payments || []).filter(p => p.customerId === customerId);
      const custReturns = (salesReturns || []).filter(sr => sr.customerId === customerId && ["due", "due_deduction", "due deduction"].includes(String(sr.refundMethod || "").trim().toLowerCase()));

      let allEntries = [
        ...custSales.map(s => ({
          date: s.createdAt || s.date,
          type: "বিক্রয় চালান",
          ref: s.invoiceNo,
          debit: parseFloat(s.grandTotal) || 0,
          credit: parseFloat(s.paidAmount) || 0,
          note: (parseFloat(s.dueAmount) || 0) > 0 ? "বাকি চালান" : "নগদ পরিশোধিত"
        })),
        ...custPayments.map(p => {
          const isAdj = p.paymentMethod === "Adjustment";
          const isIncrease = isAdj && (p.adjustmentType === "increase" || p.newDue > p.previousDue || (p.notes && p.notes.includes("(add)")));
          return {
            date: p.createdAt || p.date,
            type: isAdj ? (isIncrease ? "বকেয়া বৃদ্ধি (সমন্বয়)" : "বকেয়া হ্রাস/ছাড় (সমন্বয়)") : "বাকি আদায়",
            ref: p.id,
            debit: isIncrease ? (parseFloat(p.amount) || 0) : 0,
            credit: isIncrease ? 0 : (parseFloat(p.amount) || 0),
            note: p.notes || ("পেমেন্ট মাধ্যম: " + (p.paymentMethod || "Cash"))
          };
        }),
        ...custReturns.map(r => ({
          date: r.createdAt || r.date,
          type: "বিক্রয় ফেরত",
          ref: r.returnNo || r.id,
          debit: 0,
          credit: parseFloat(r.total || r.totalReturnAmount) || 0,
          note: "বকেয়া সমন্বয় কর্তন"
        }))
      ].sort((a, b) => new Date(a.date) - new Date(b.date));

      const netCustPaymentsDue = custPayments.reduce((sum, p) => {
        const isAdj = p.paymentMethod === "Adjustment";
        const isIncrease = isAdj && (p.adjustmentType === "increase" || p.newDue > p.previousDue || (p.notes && p.notes.includes("(add)")));
        const amt = parseFloat(p.amount) || 0;
        return sum + (isIncrease ? amt : -amt);
      }, 0);

      const netTxDue = custSales.reduce((sum, s) => sum + (parseFloat(s.grandTotal || 0) - parseFloat(s.paidAmount || 0)), 0)
        + netCustPaymentsDue
        - custReturns.reduce((sum, r) => sum + (parseFloat(r.total || r.totalReturnAmount) || 0), 0);
      const currentDue = parseFloat(c.dueBalance) || 0;
      let initialOpening = 0;
      if (c.openingBalance !== undefined && c.openingBalance !== null && Math.abs((parseFloat(c.openingBalance) + netTxDue) - currentDue) < 0.01) {
        initialOpening = parseFloat(c.openingBalance) || 0;
      } else {
        initialOpening = Math.max(0, currentDue - netTxDue);
      }

      if (initialOpening > 0) {
        allEntries.unshift({
          date: c.createdAt || "2000-01-01T00:00:00Z",
          type: "প্রারম্ভিক বকেয়া",
          ref: "OPN",
          debit: initialOpening,
          credit: 0,
          note: "পূর্বের বকেয়া জের"
        });
      }

      const startTs = startDate ? new Date(startDate + "T00:00:00").getTime() : null;
      const endTs = endDate ? new Date(endDate + "T23:59:59.999").getTime() : null;

      let periodOpeningDue = 0;
      let periodEntries = [];

      allEntries.forEach(e => {
        const itemTs = new Date(e.date).getTime();
        if (startTs !== null && itemTs < startTs) {
          periodOpeningDue += (e.debit - e.credit);
        } else if ((startTs === null || itemTs >= startTs) && (endTs === null || itemTs <= endTs)) {
          periodEntries.push(e);
        }
      });

      if (startTs !== null) {
        periodEntries.unshift({
          date: startDate,
          type: "পূর্ববর্তী জের (B/F)",
          ref: "B/F",
          debit: periodOpeningDue > 0 ? periodOpeningDue : 0,
          credit: periodOpeningDue < 0 ? Math.abs(periodOpeningDue) : 0,
          note: "নির্বাচিত সময়কালের পূর্বের জের",
          isOpeningBF: true
        });
      }

      let running = 0;
      let totalDebit = 0;
      let totalCredit = 0;
      periodEntries.forEach(e => {
        if (!e.isOpeningBF) {
          totalDebit += e.debit;
          totalCredit += e.credit;
        }
        running += (e.debit - e.credit);
        e.balance = running;
      });

      const shopName = this.settings.shopName || "Shop Management Pro";
      const shopAddr = this.settings.address || "";
      const shopPhone = this.settings.phone || "";
      const shopEmail = this.settings.email || "";

      return `
        <div style="font-family:system-ui, -apple-system, sans-serif; padding:12px; color:#000;">
          <div class="header-box" style="text-align:center; border-bottom:2px solid #222; padding-bottom:8px; margin-bottom:12px;">
            <h1 style="font-size:20px; font-weight:700; margin:0 0 3px;">${shopName}</h1>
            <p style="font-size:11px; margin:2px 0; color:#444;">
              ${shopAddr ? shopAddr + ' | ' : ''}মোবাইল: ${shopPhone} ${shopEmail ? ' | ' + shopEmail : ''}
            </p>
            <div class="memo-title" style="font-size:14px; font-weight:700; text-transform:uppercase; margin-top:6px; letter-spacing:0.5px;">
              ${((window.App?.currentLang || "en") === "bn") ? "কাস্টমার খতিয়ান ও লেনদেন হিসাব বিবরণী" : "CUSTOMER LEDGER & TRANSACTION STATEMENT"}
            </div>
            ${(startDate || endDate) ? `
              <div style="font-size:11.5px; font-weight:700; color:#1e40af; margin-top:4px;">
                ${((window.App?.currentLang || "en") === "bn") ? `বিবরণী সময়কাল: ${startDate ? formatDate(startDate) : "শুরু"} হতে ${endDate ? formatDate(endDate) : "বর্তমান"}` : `Statement Period: ${startDate ? formatDate(startDate) : "Start"} to ${endDate ? formatDate(endDate) : "Present"}`}
              </div>
            ` : ''}
          </div>

          <div class="party-card" style="border:1px solid #555; padding:8px 12px; border-radius:4px; margin-bottom:12px; background:#fafafa; display:flex; justify-content:space-between; font-size:12px;">
            <div>
              <div><strong>${((window.App?.currentLang || "en") === "bn") ? "কাস্টমারের নাম:" : "Customer Name:"}</strong> ${escapeHtml(c.name)}</div>
              <div><strong>${((window.App?.currentLang || "en") === "bn") ? "মোবাইল নাম্বার:" : "Phone Number:"}</strong> ${c.phone || (((window.App?.currentLang || "en") === "bn") ? "নেই" : "N/A")}</div>
              <div><strong>${((window.App?.currentLang || "en") === "bn") ? "ঠিকানা:" : "Address:"}</strong> ${c.address || (((window.App?.currentLang || "en") === "bn") ? "নেই" : "N/A")}</div>
            </div>
            <div style="text-align:right;">
              <div><strong>${((window.App?.currentLang || "en") === "bn") ? "প্রিন্ট তারিখ:" : "Print Date:"}</strong> ${formatDate(new Date())} ${formatTime(new Date())}</div>
              ${startTs !== null ? `<div><strong>${((window.App?.currentLang || "en") === "bn") ? "পূর্বের জের (B/F):" : "Opening Balance (B/F):"}</strong> ${formatMoney(periodOpeningDue)}</div>` : ''}
              <div style="font-size:13px; font-weight:700; color:#b00; margin-top:2px;">
                ${(startDate || endDate) ? (((window.App?.currentLang || "en") === "bn") ? 'পিরিয়ড সমাপনী ব্যালেন্স' : 'Period Ending Due') : (((window.App?.currentLang || "en") === "bn") ? 'বর্তমান বকেয়া' : 'Current Due')}: ${formatMoney(running)}
              </div>
            </div>
          </div>

          <table style="width:100%; border-collapse:collapse; margin-bottom:12px; font-size:11px;">
            <thead>
              <tr style="background:#eee;">
                <th style="border:1px solid #555; padding:5px 6px; width:13%; text-align:center;">${((window.App?.currentLang || "en") === "bn") ? "তারিখ" : "Date"}</th>
                <th style="border:1px solid #555; padding:5px 8px; text-align:left;">${((window.App?.currentLang || "en") === "bn") ? "বিবরণ / রেফারেন্স" : "Description / Ref"}</th>
                <th style="border:1px solid #555; padding:5px 6px; width:15%; text-align:right;">${((window.App?.currentLang || "en") === "bn") ? "বিক্রয় বিল (+)" : "Sales (+)"}</th>
                <th style="border:1px solid #555; padding:5px 6px; width:15%; text-align:right;">${((window.App?.currentLang || "en") === "bn") ? "জমা / আদায় (-)" : "Receipt (-)"}</th>
                <th style="border:1px solid #555; padding:5px 6px; width:16%; text-align:right;">${((window.App?.currentLang || "en") === "bn") ? "বকেয়া ব্যালেন্স" : "Balance Due"}</th>
              </tr>
            </thead>
            <tbody>
              ${periodEntries.map(e => `
                <tr style="${e.isOpeningBF ? 'background:#f1f5f9; font-weight:700;' : ''}">
                  <td style="border:1px solid #555; padding:4px 6px; text-align:center;">${formatDate(e.date)}</td>
                  <td style="border:1px solid #555; padding:4px 8px;">${e.type} (#${e.ref}) ${e.note ? '- ' + e.note : ''}</td>
                  <td style="border:1px solid #555; padding:4px 6px; text-align:right;">${e.debit > 0 ? formatMoney(e.debit) : '-'}</td>
                  <td style="border:1px solid #555; padding:4px 6px; text-align:right; color:#0b6623;">${e.credit > 0 ? formatMoney(e.credit) : '-'}</td>
                  <td style="border:1px solid #555; padding:4px 6px; text-align:right; font-weight:700; color:${e.balance > 0 ? '#b00' : '#000'};">${formatMoney(e.balance)}</td>
                </tr>
              `).join("")}
            </tbody>
            <tfoot>
              <tr style="font-weight:bold; background:#eee;">
                <td colspan="2" style="border:1px solid #555; padding:6px 8px; text-align:right;">
                  ${startTs !== null ? (((window.App?.currentLang || "en") === "bn") ? 'এই সময়ের মোট:' : 'Period Total:') : (((window.App?.currentLang || "en") === "bn") ? 'সর্বমোট:' : 'Grand Total:')}
                </td>
                <td style="border:1px solid #555; padding:6px 6px; text-align:right;">${formatMoney(totalDebit)}</td>
                <td style="border:1px solid #555; padding:6px 6px; text-align:right; color:#0b6623;">${formatMoney(totalCredit)}</td>
                <td style="border:1px solid #555; padding:6px 6px; text-align:right; font-weight:700; color:#b00;">${formatMoney(running)}</td>
              </tr>
            </tfoot>
          </table>

          <div style="display:flex; justify-content:space-between; margin-top:50px; font-size:11px; padding:0 15px;">
            <div style="border-top:1px dashed #333; width:150px; text-align:center; padding-top:4px;">${((window.App?.currentLang || "en") === "bn") ? "কাস্টমার স্বাক্ষর" : "Customer Signature"}</div>
            <div style="border-top:1px dashed #333; width:150px; text-align:center; padding-top:4px;">${((window.App?.currentLang || "en") === "bn") ? "অনুমোদিত স্বাক্ষর" : "Authorized Signature"}</div>
          </div>
        </div>
      `;
    },

    async openCustomerLedgerModal(customerId, startDate = null, endDate = null, activePreset = "all") {
      const c = await dbGet("customers", customerId);
      if (!c) return;

      this._currentLedgerCustomerId = customerId;
      this._currentCustomerLedgerFilter = { customerId, startDate, endDate, activePreset };

      const sales = await dbGetAll("sales");
      const payments = await dbGetAll("customerPayments");
      const salesReturns = await dbGetAll("salesReturns");

      const custSales = (sales || []).filter(s => s.customerId === customerId);
      const custPayments = (payments || []).filter(p => p.customerId === customerId);
      const custReturns = (salesReturns || []).filter(sr => sr.customerId === customerId && ["due", "due_deduction", "due deduction"].includes(String(sr.refundMethod || "").trim().toLowerCase()));

      let allEntries = [
        ...custSales.map(s => ({
          date: s.createdAt || s.date,
          type: "Sale",
          ref: s.invoiceNo,
          debit: parseFloat(s.grandTotal) || 0,
          credit: parseFloat(s.paidAmount) || 0,
          note: (parseFloat(s.dueAmount) || 0) > 0 ? "বাকি চালান" : "পরিশোধিত চালান"
        })),
        ...custPayments.map(p => {
          const isRef = p.isRefund || (parseFloat(p.amount) || 0) < 0;
          const pAmt = parseFloat(p.amount) || 0;
          return {
            date: p.createdAt || p.date,
            type: isRef ? "Advance Refund" : "Due Payment",
            ref: p.id,
            rawId: p.id,
            debit: isRef ? Math.abs(pAmt) : 0,
            credit: !isRef ? pAmt : 0,
            note: p.notes || (isRef ? "অগ্রিম ফেরত (" + (p.paymentMethod || "Cash") + ")" : "বাকি আদায় (" + (p.paymentMethod || "Cash") + ")")
          };
        }),
        ...custReturns.map(r => ({
          date: r.createdAt || r.date,
          type: "Sales Return",
          ref: r.returnNo || r.id,
          debit: 0,
          credit: parseFloat(r.total || r.totalReturnAmount) || 0,
          note: "বিক্রয় ফেরত (বকেয়া কর্তন)"
        }))
      ].sort((a, b) => new Date(a.date) - new Date(b.date));

      const netTxDue = custSales.reduce((sum, s) => sum + (parseFloat(s.grandTotal || 0) - parseFloat(s.paidAmount || 0)), 0)
        - custPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0)
        - custReturns.reduce((sum, r) => sum + (parseFloat(r.total || r.totalReturnAmount) || 0), 0);
      const currentDue = parseFloat(c.dueBalance) || 0;
      let initialOpening = 0;
      if (c.openingBalance !== undefined && c.openingBalance !== null && Math.abs((parseFloat(c.openingBalance) + netTxDue) - currentDue) < 0.01) {
        initialOpening = parseFloat(c.openingBalance) || 0;
      } else {
        initialOpening = roundMoney(currentDue - netTxDue);
      }

      if (Math.abs(initialOpening) > 0.001) {
        allEntries.unshift({
          date: c.createdAt || "2000-01-01T00:00:00Z",
          type: "Opening Balance",
          ref: "OPN",
          debit: initialOpening > 0 ? initialOpening : 0,
          credit: initialOpening < 0 ? Math.abs(initialOpening) : 0,
          note: initialOpening > 0 ? "প্রারম্ভিক বকেয়া জের" : "প্রারম্ভিক অগ্রিম জমা"
        });
      }

      const startTs = startDate ? new Date(startDate + "T00:00:00").getTime() : null;
      const endTs = endDate ? new Date(endDate + "T23:59:59.999").getTime() : null;

      let periodOpeningDue = 0;
      let periodEntries = [];

      allEntries.forEach(e => {
        const itemTs = new Date(e.date).getTime();
        if (startTs !== null && itemTs < startTs) {
          periodOpeningDue += (e.debit - e.credit);
        } else if ((startTs === null || itemTs >= startTs) && (endTs === null || itemTs <= endTs)) {
          periodEntries.push(e);
        }
      });

      if (startTs !== null) {
        periodEntries.unshift({
          date: startDate,
          type: "পূর্ববর্তী জের (B/F)",
          ref: "B/F",
          debit: periodOpeningDue > 0 ? periodOpeningDue : 0,
          credit: periodOpeningDue < 0 ? Math.abs(periodOpeningDue) : 0,
          note: "নির্বাচিত সময়কালের পূর্ববর্তী বকেয়া জের",
          isOpeningBF: true
        });
      }

      let running = 0;
      let periodDebit = 0;
      let periodCredit = 0;
      periodEntries.forEach(e => {
        if (!e.isOpeningBF) {
          periodDebit += e.debit;
          periodCredit += e.credit;
        }
        running += (e.debit - e.credit);
        e.balance = running;
      });

      const periodEndingBalance = running;
      const isFiltered = !!(startDate || endDate);

      window.App._paginationCallbacks["customer_ledger"] = () => {
        App.openCustomerLedgerModal(customerId, startDate, endDate, activePreset);
      };
      const { items: paginatedPeriodEntries, paginationHtml: custLedgerPagHtml } = window.App.paginate(periodEntries, "customer_ledger");

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">📖 ${_txt("Customer Ledger Statement", "কাস্টমার খতিয়ান / লেজার")} (${escapeHtml(c.name)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" id="customerLedgerArea">
          <!-- Top Profile Info -->
          <div style="margin-bottom:12px; border-bottom:1px solid var(--border-color); padding-bottom:8px; display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px;">
            <div>
              <div style="font-size:16px; font-weight:700;">${escapeHtml(c.name)}</div>
              <div style="font-size:12px; color:var(--text-muted);">${_txt("Phone", "ফোন")}: ${c.phone || _txt("N/A", "নেই")} | ${_txt("Address", "ঠিকানা")}: ${c.address || _txt("N/A", "নেই")}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px; color:var(--text-muted);">${_txt("Current Total Due (Lifetime)", "বর্তমান মোট বকেয়া (সর্বমোট)")}</div>
              <div style="font-size:16px; font-weight:700; color:var(--danger);">${formatMoney(c.dueBalance || 0)}</div>
            </div>
          </div>

          <!-- Date Filter Toolbar (Custom View) -->
          <div class="no-print" style="background:var(--bg-surface-2, #f8fafc); border:1px solid var(--border-color, #e2e8f0); border-radius:8px; padding:10px 12px; margin-bottom:12px;">
            <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin-bottom:8px;">
              <span style="font-size:11px; font-weight:700; color:var(--text-muted); margin-right:4px;">${_txt("Timeframe:", "কাস্টম সময়কাল:")}</span>
              <button type="button" class="btn btn-xs ${activePreset === 'all' ? 'btn-primary' : 'btn-outline'}" onclick="App.openCustomerLedgerModal('${c.id}', null, null, 'all')">${_txt("All Transactions", "সব লেনদেন")}</button>
              <button type="button" class="btn btn-xs ${activePreset === 'today' ? 'btn-primary' : 'btn-outline'}" onclick="App.applyLedgerDatePreset('customer', '${c.id}', 'today')">${_txt("Today", "আজকের")}</button>
              <button type="button" class="btn btn-xs ${activePreset === 'this_month' ? 'btn-primary' : 'btn-outline'}" onclick="App.applyLedgerDatePreset('customer', '${c.id}', 'this_month')">${_txt("This Month", "চলতি মাস")}</button>
              <button type="button" class="btn btn-xs ${activePreset === 'last_month' ? 'btn-primary' : 'btn-outline'}" onclick="App.applyLedgerDatePreset('customer', '${c.id}', 'last_month')">${_txt("Last Month", "গত মাস")}</button>
              <button type="button" class="btn btn-xs ${activePreset === 'this_year' ? 'btn-primary' : 'btn-outline'}" onclick="App.applyLedgerDatePreset('customer', '${c.id}', 'this_year')">${_txt("This Year", "চলতি বছর")}</button>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; font-size:12px;">
              <div style="display:flex; align-items:center; gap:4px;">
                <span style="color:var(--text-muted); font-weight:600; font-size:11px;">${_txt("From:", "হতে:")}</span>
                <input type="date" id="custLedgerStart" class="form-control" style="width:130px; height:30px; font-size:11.5px; padding:2px 6px;" value="${startDate || ''}" />
              </div>
              <div style="display:flex; align-items:center; gap:4px;">
                <span style="color:var(--text-muted); font-weight:600; font-size:11px;">${_txt("To:", "পর্যন্ত:")}</span>
                <input type="date" id="custLedgerEnd" class="form-control" style="width:130px; height:30px; font-size:11.5px; padding:2px 6px;" value="${endDate || ''}" />
              </div>
              <button type="button" class="btn btn-xs btn-primary" style="height:30px; padding:0 12px; font-weight:bold;" onclick="App.submitCustomLedgerFilter('customer', '${c.id}')">
                🔍 ${_txt("Filter", "ফিল্টার")}
              </button>
              ${isFiltered ? `
                <button type="button" class="btn btn-xs btn-outline" style="height:30px; padding:0 10px;" onclick="App.openCustomerLedgerModal('${c.id}', null, null, 'all')">
                  🔄 ${_txt("Reset", "রিসেট")}
                </button>
              ` : ''}
            </div>
          </div>

          <!-- Filtered Period Summary Banner -->
          ${isFiltered ? `
            <div style="background:var(--primary-subtle, #eff6ff); border:1px solid var(--border-color, #bfdbfe); border-radius:6px; padding:8px 12px; font-size:11.5px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <strong>🗓️ নির্বাচিত সময়কাল:</strong> ${startDate ? formatDate(startDate) : "শুরু"} হতে ${endDate ? formatDate(endDate) : "বর্তমান"}
                <span style="color:var(--text-muted); margin-left:6px;">(${periodEntries.filter(e => !e.isOpeningBF).length} টি লেনদেন)</span>
              </div>
              <div style="display:flex; gap:12px; flex-wrap:wrap;">
                ${startTs !== null ? `<span>পূর্বের জের (B/F): <strong>${formatMoney(periodOpeningDue)}</strong></span>` : ''}
                <span>এই সময়ে বিল: <strong style="color:var(--danger);">${formatMoney(periodDebit)}</strong></span>
                <span>এই সময়ে জমা: <strong style="color:var(--success);">${formatMoney(periodCredit)}</strong></span>
                <span>পিরিয়ড শেষে জের: <strong style="color:var(--danger); font-size:13px;">${formatMoney(periodEndingBalance)}</strong></span>
              </div>
            </div>
          ` : ''}

          <!-- Transactions Table -->
          ${periodEntries.length === 0 ? '<div class="empty-state"><p>নির্বাচিত সময়কালে কোনো লেনদেন পাওয়া যায়নি</p></div>' : `
            <div class="table-container">
              <table>
                <thead>
                  <tr>
                    <th>তারিখ</th>
                    <th>বিবরণ / চালান</th>
                    <th style="text-align:right;">বিল (+)</th>
                    <th style="text-align:right;">জমা (-)</th>
                    <th style="text-align:right;">ব্যালেন্স</th>
                  </tr>
                </thead>
                <tbody>
                  ${paginatedPeriodEntries.map(e => `
                    <tr style="${e.isOpeningBF ? 'background:var(--bg-surface-2, #f1f5f9); font-weight:700;' : ''}">
                      <td style="font-size:11px;">${formatDate(e.date)}</td>
                      <td>
                        ${e.type} (#${e.ref}) ${e.note ? '- ' + e.note : ''}
                        ${e.type === "Sale" ? `
                          <button class="btn btn-xs btn-outline c-primary no-print" style="margin-left:6px; padding:2px 6px; font-size:10px; border-radius:4px;" onclick="event.stopPropagation(); App.openUnifiedChallanModal('sale', '${e.ref}')" title="চালান দেখুন">👁️ মেমো</button>
                          <button class="btn btn-xs btn-primary no-print" style="margin-left:3px; padding:2px 6px; font-size:10px; border-radius:4px;" onclick="event.stopPropagation(); App.openInvoicePrintPreview('${e.ref}')" title="প্রিন্ট করুন">🖨️ প্রিন্ট</button>
                        ` : e.type === "Sales Return" ? `
                          <button class="btn btn-xs btn-outline c-primary no-print" style="margin-left:6px; padding:2px 6px; font-size:10px; border-radius:4px;" onclick="event.stopPropagation(); App.openUnifiedChallanModal('sales_return', '${e.rawId}')" title="ফেরত চালান দেখুন">👁️ ফেরত</button>
                          <button class="btn btn-xs btn-primary no-print" style="margin-left:3px; padding:2px 6px; font-size:10px; border-radius:4px;" onclick="event.stopPropagation(); App.openSalesReturnPrintPreview('${e.rawId}')" title="প্রিন্ট করুন">🖨️ প্রিন্ট</button>
                        ` : (e.rawId && e.type === "Due Payment") ? `
                          <button class="btn btn-xs btn-outline c-primary no-print" style="margin-left:6px; padding:2px 6px; font-size:10px; border-radius:4px;" onclick="event.stopPropagation(); App.openUnifiedChallanModal('customer_payment', '${e.rawId}')" title="রসিদ বিবরণ দেখুন">👁️ রসিদ</button>
                          <button class="btn btn-xs btn-primary no-print" style="margin-left:3px; padding:2px 6px; font-size:10px; border-radius:4px;" onclick="event.stopPropagation(); App.openPaymentReceiptPrintPreview('${e.rawId}', 'customer')" title="রসিদ প্রিন্ট করুন">🖨️ প্রিন্ট</button>
                        ` : ''}
                        ${e.rawId && (e.type === "Due Payment" || e.type === "Adjustment") ? `
                          <button class="btn btn-xs btn-outline c-danger no-print" style="margin-left:6px; padding:2px 6px; font-size:10px; border-radius:4px;" onclick="App.deleteCustomerPayment('${e.rawId}', '${c.id}')" title="পেমেন্ট রেকর্ড মুছুন ও বকেয়া পুনরুদ্ধার করুন">🗑️ মুছুন</button>
                        ` : ''}
                      </td>
                      <td style="text-align:right; font-weight:600;">${e.debit > 0 ? formatMoney(e.debit) : '-'}</td>
                      <td style="text-align:right; color:var(--success); font-weight:600;">${e.credit > 0 ? formatMoney(e.credit) : '-'}</td>
                      <td style="text-align:right; font-weight:700; color:${e.balance > 0 ? 'var(--danger)' : 'var(--text-main)'};">${formatMoney(e.balance)}</td>
                    </tr>
                  `).join("")}
                </tbody>
                <tfoot>
                  <tr style="font-weight:bold; background:var(--bg-surface-2, #eee);">
                    <td colspan="2" style="text-align:right;">${isFiltered ? 'এই সময়ের মোট:' : 'সর্বমোট:'}</td>
                    <td style="text-align:right; color:var(--danger);">${formatMoney(periodDebit)}</td>
                    <td style="text-align:right; color:var(--success);">${formatMoney(periodCredit)}</td>
                    <td style="text-align:right; color:var(--danger); font-size:13px;">${formatMoney(periodEndingBalance)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <div style="display:flex; justify-content:flex-end; margin-top:8px;">${custLedgerPagHtml}</div>
          `}
        </div>
        <div class="modal-footer" style="display:flex; justify-content:space-between; align-items:center;">
          <button class="btn btn-outline" onclick="App.printCustomerLedger('${c.id}', '${startDate || ''}', '${endDate || ''}')">
            🖨️ খতিয়ান প্রিন্ট ${isFiltered ? '(নির্বাচিত সময়কাল)' : ''}
          </button>
          <button class="btn btn-primary" onclick="App.closeModal()">বন্ধ করুন</button>
        </div>
      `;
      this.openModal(html);
    },

    async printCustomerLedger(customerId = null, startDate = null, endDate = null) {
      const id = customerId || this._currentLedgerCustomerId;
      const sDate = startDate || (this._currentCustomerLedgerFilter ? this._currentCustomerLedgerFilter.startDate : null);
      const eDate = endDate || (this._currentCustomerLedgerFilter ? this._currentCustomerLedgerFilter.endDate : null);

      if (typeof this.openCustomerLedgerPrintPreview === "function") {
        return this.openCustomerLedgerPrintPreview(id, sDate, eDate);
      }
      const title = (this.settings.shopName || "Shop") + " - কাস্টমার খতিয়ান বিবরণী";
      if (id) {
        const html = await this.generateCustomerLedgerHtml(id, sDate, eDate);
        if (typeof this.printHtml === "function") {
          this.printHtml(html, title, { format: this.getPreferredPrintFormat("thermal-80") });
        } else if (typeof this.triggerSystemPrint === "function") {
          this.triggerSystemPrint(title);
        } else {
          window.print();
        }
      }
    },

    // SUPPLIER LEDGER MODAL & PRINTING
    async generateSupplierLedgerHtml(supplierId, startDate = null, endDate = null) {
      const s = await dbGet("suppliers", supplierId);
      if (!s) return "<p>মহাজন পাওয়া যায়নি</p>";
      const purchases = await dbGetAll("purchases");
      const payments = await dbGetAll("supplierPayments");
      const purchaseReturns = await dbGetAll("purchaseReturns");

      const suppPurchases = (purchases || []).filter(p => p.supplierId === supplierId);
      const suppPayments = (payments || []).filter(sp => sp.supplierId === supplierId);
      const suppReturns = (purchaseReturns || []).filter(pr => pr.supplierId === supplierId && ["due", "due_deduction", "due deduction"].includes(String(pr.refundMethod || "").trim().toLowerCase()));

      let allEntries = [
        ...suppPurchases.map(p => ({
          date: p.createdAt || p.date,
          type: "ক্রয় চালান",
          ref: p.referenceNo || p.id,
          debit: parseFloat(p.paid) || 0,
          credit: parseFloat(p.total) || 0,
          note: (parseFloat(p.due) || 0) > 0 ? "বাকি চালান ক্রয়" : "নগদ ক্রয়"
        })),
        ...suppPayments.map(sp => {
          const isAdj = sp.paymentMethod === "Adjustment";
          const isIncrease = isAdj && (sp.adjustmentType === "increase" || sp.newDue > sp.previousDue || (sp.notes && sp.notes.includes("(add)")));
          return {
            date: sp.createdAt || sp.date,
            type: isAdj ? (isIncrease ? "দেনা বৃদ্ধি (সমন্বয়)" : "দেনা হ্রাস/ছাড় (সমন্বয়)") : "দেনা পরিশোধ",
            ref: sp.id,
            debit: isIncrease ? 0 : (parseFloat(sp.amount) || 0),
            credit: isIncrease ? (parseFloat(sp.amount) || 0) : 0,
            note: sp.notes || ("পেমেন্ট মাধ্যম: " + (sp.paymentMethod || "Cash"))
          };
        }),
        ...suppReturns.map(r => ({
          date: r.createdAt || r.date,
          type: "ক্রয় ফেরত",
          ref: r.returnNo || r.id,
          debit: parseFloat(r.total || r.totalReturnAmount) || 0,
          credit: 0,
          note: "ক্রয় ফেরত (দেনা কর্তন)"
        }))
      ].sort((a, b) => new Date(a.date) - new Date(b.date));

      const netSuppPaymentsDue = suppPayments.reduce((sum, sp) => {
        const isAdj = sp.paymentMethod === "Adjustment";
        const isIncrease = isAdj && (sp.adjustmentType === "increase" || sp.newDue > sp.previousDue || (sp.notes && sp.notes.includes("(add)")));
        const amt = parseFloat(sp.amount) || 0;
        return sum + (isIncrease ? amt : -amt);
      }, 0);

      const netTxDue = suppPurchases.reduce((sum, p) => sum + (parseFloat(p.total || 0) - parseFloat(p.paid || 0)), 0)
        + netSuppPaymentsDue
        - suppReturns.reduce((sum, r) => sum + (parseFloat(r.total || r.totalReturnAmount) || 0), 0);
      const currentDue = parseFloat(s.dueBalance) || 0;
      let initialOpening = 0;
      if (s.openingBalance !== undefined && s.openingBalance !== null && Math.abs((parseFloat(s.openingBalance) + netTxDue) - currentDue) < 0.01) {
        initialOpening = parseFloat(s.openingBalance) || 0;
      } else {
        initialOpening = Math.max(0, currentDue - netTxDue);
      }

      if (initialOpening > 0) {
        allEntries.unshift({
          date: s.createdAt || "2000-01-01T00:00:00Z",
          type: "প্রারম্ভিক দেনা",
          ref: "OPN",
          debit: 0,
          credit: initialOpening,
          note: "প্রারম্ভিক দেনা জের"
        });
      }

      const startTs = startDate ? new Date(startDate + "T00:00:00").getTime() : null;
      const endTs = endDate ? new Date(endDate + "T23:59:59.999").getTime() : null;

      let periodOpeningDue = 0;
      let periodEntries = [];

      allEntries.forEach(e => {
        const itemTs = new Date(e.date).getTime();
        if (startTs !== null && itemTs < startTs) {
          periodOpeningDue += (e.credit - e.debit);
        } else if ((startTs === null || itemTs >= startTs) && (endTs === null || itemTs <= endTs)) {
          periodEntries.push(e);
        }
      });

      if (startTs !== null) {
        periodEntries.unshift({
          date: startDate,
          type: "পূর্ববর্তী জের (B/F)",
          ref: "B/F",
          credit: periodOpeningDue > 0 ? periodOpeningDue : 0,
          debit: periodOpeningDue < 0 ? Math.abs(periodOpeningDue) : 0,
          note: "নির্বাচিত সময়কালের পূর্বের দেনা জের",
          isOpeningBF: true
        });
      }

      let running = 0;
      let totalPayable = 0;
      let totalPaid = 0;
      periodEntries.forEach(e => {
        if (!e.isOpeningBF) {
          totalPayable += e.credit;
          totalPaid += e.debit;
        }
        running += (e.credit - e.debit);
        e.balance = running;
      });

      const shopName = this.settings.shopName || "Shop Management Pro";
      const shopAddr = this.settings.address || "";
      const shopPhone = this.settings.phone || "";
      const shopEmail = this.settings.email || "";

      return `
        <div style="font-family:system-ui, -apple-system, sans-serif; padding:12px; color:#000;">
          <div class="header-box" style="text-align:center; border-bottom:2px solid #222; padding-bottom:8px; margin-bottom:12px;">
            <h1 style="font-size:20px; font-weight:700; margin:0 0 3px;">${shopName}</h1>
            <p style="font-size:11px; margin:2px 0; color:#444;">
              ${shopAddr ? shopAddr + ' | ' : ''}মোবাইল: ${shopPhone} ${shopEmail ? ' | ' + shopEmail : ''}
            </p>
            <div class="memo-title" style="font-size:14px; font-weight:700; text-transform:uppercase; margin-top:6px; letter-spacing:0.5px;">
              মহাজন / সরবরাহকারী খতিয়ান ও লেনদেন হিসাব বিবরণী (SUPPLIER STATEMENT)
            </div>
            ${(startDate || endDate) ? `
              <div style="font-size:11.5px; font-weight:700; color:#1e40af; margin-top:4px;">
                বিবরণী সময়কাল: ${startDate ? formatDate(startDate) : "শুরু"} হতে ${endDate ? formatDate(endDate) : "বর্তমান"}
              </div>
            ` : ''}
          </div>

          <div class="party-card" style="border:1px solid #555; padding:8px 12px; border-radius:4px; margin-bottom:12px; background:#fafafa; display:flex; justify-content:space-between; font-size:12px;">
            <div>
              <div><strong>মহাজন / প্রতিষ্ঠান:</strong> ${escapeHtml(s.name)} ${s.company ? '(' + s.company + ')' : ''}</div>
              <div><strong>মোবাইল নাম্বার:</strong> ${escapeHtml(s.phone || "নেই")}</div>
              <div><strong>ঠিকানা:</strong> ${escapeHtml(s.address || "নেই")}</div>
            </div>
            <div style="text-align:right;">
              <div><strong>প্রিন্ট তারিখ:</strong> ${formatDate(new Date())} ${formatTime(new Date())}</div>
              ${startTs !== null ? `<div><strong>পূর্বের দেনা জের (B/F):</strong> ${formatMoney(periodOpeningDue)}</div>` : ''}
              <div style="font-size:13px; font-weight:700; color:#b00; margin-top:2px;">
                ${(startDate || endDate) ? 'পিরিয়ড সমাপনী দেনা' : 'বর্তমান প্রদেয় দেনা'}: ${formatMoney(running)}
              </div>
            </div>
          </div>

          <table style="width:100%; border-collapse:collapse; margin-bottom:12px; font-size:11px;">
            <thead>
              <tr style="background:#eee;">
                <th style="border:1px solid #555; padding:5px 6px; width:13%; text-align:center;">তারিখ</th>
                <th style="border:1px solid #555; padding:5px 8px; text-align:left;">বিবরণ / রেফারেন্স</th>
                <th style="border:1px solid #555; padding:5px 6px; width:15%; text-align:right;">চালান বিল (+)</th>
                <th style="border:1px solid #555; padding:5px 6px; width:15%; text-align:right;">পরিশোধ (-)</th>
                <th style="border:1px solid #555; padding:5px 6px; width:16%; text-align:right;">দেনা ব্যালেন্স</th>
              </tr>
            </thead>
            <tbody>
              ${periodEntries.map(e => `
                <tr style="${e.isOpeningBF ? 'background:var(--bg-surface-2, #f1f5f9); font-weight:700;' : ''}">
                  <td style="border:1px solid #555; padding:4px 6px; text-align:center;">${formatDate(e.date)}</td>
                  <td style="border:1px solid #555; padding:4px 8px;">${e.type} (#${e.ref}) ${e.note ? '- ' + e.note : ''}</td>
                  <td style="border:1px solid #555; padding:4px 6px; text-align:right;">${e.credit > 0 ? formatMoney(e.credit) : '-'}</td>
                  <td style="border:1px solid #555; padding:4px 6px; text-align:right; color:#0b6623;">${e.debit > 0 ? formatMoney(e.debit) : '-'}</td>
                  <td style="border:1px solid #555; padding:4px 6px; text-align:right; font-weight:700; color:${e.balance > 0 ? '#b00' : '#000'};">${formatMoney(e.balance)}</td>
                </tr>
              `).join("")}
            </tbody>
            <tfoot>
              <tr style="font-weight:bold; background:#eee;">
                <td colspan="2" style="border:1px solid #555; padding:6px 8px; text-align:right;">
                  ${startTs !== null ? 'এই সময়ের মোট:' : 'সর্বমোট:'}
                </td>
                <td style="border:1px solid #555; padding:6px 6px; text-align:right;">${formatMoney(totalPayable)}</td>
                <td style="border:1px solid #555; padding:6px 6px; text-align:right; color:#0b6623;">${formatMoney(totalPaid)}</td>
                <td style="border:1px solid #555; padding:6px 6px; text-align:right; font-weight:700; color:#b00;">${formatMoney(running)}</td>
              </tr>
            </tfoot>
          </table>

          <div style="display:flex; justify-content:space-between; margin-top:50px; font-size:11px; padding:0 15px;">
            <div style="border-top:1px dashed #333; width:150px; text-align:center; padding-top:4px;">মহাজন স্বাক্ষর</div>
            <div style="border-top:1px dashed #333; width:150px; text-align:center; padding-top:4px;">অনুমোদিত স্বাক্ষর</div>
          </div>
        </div>
      `;
    },

    async openSupplierLedgerModal(supplierId, startDate = null, endDate = null, activePreset = "all") {
      const s = await dbGet("suppliers", supplierId);
      if (!s) return;

      this._currentLedgerSupplierId = supplierId;
      this._currentSupplierLedgerFilter = { supplierId, startDate, endDate, activePreset };

      const purchases = await dbGetAll("purchases");
      const payments = await dbGetAll("supplierPayments");
      const purchaseReturns = await dbGetAll("purchaseReturns");

      const suppPurchases = (purchases || []).filter(p => p.supplierId === supplierId);
      const suppPayments = (payments || []).filter(sp => sp.supplierId === supplierId);
      const suppReturns = (purchaseReturns || []).filter(pr => pr.supplierId === supplierId && ["due", "due_deduction", "due deduction"].includes(String(pr.refundMethod || "").trim().toLowerCase()));

      let allEntries = [
        ...suppPurchases.map(p => ({
          date: p.createdAt || p.date,
          type: "Purchase",
          ref: p.referenceNo || p.id,
          debit: parseFloat(p.paid) || 0,
          credit: parseFloat(p.total) || 0,
          note: (parseFloat(p.due) || 0) > 0 ? "বাকি চালান ক্রয়" : "নগদ ক্রয়"
        })),
        ...suppPayments.map(sp => ({
          date: sp.createdAt || sp.date,
          type: "Due Paid",
          ref: sp.id,
          rawId: sp.id,
          debit: parseFloat(sp.amount) || 0,
          credit: 0,
          note: sp.notes || "দেনা পরিশোধ (" + (sp.paymentMethod || "Cash") + ")"
        })),
        ...suppReturns.map(r => ({
          date: r.createdAt || r.date,
          type: "Purchase Return",
          ref: r.returnNo || r.id,
          debit: parseFloat(r.total || r.totalReturnAmount) || 0,
          credit: 0,
          note: "ক্রয় ফেরত (দেনা কর্তন)"
        }))
      ].sort((a, b) => new Date(a.date) - new Date(b.date));

      const netTxDue = suppPurchases.reduce((sum, p) => sum + (parseFloat(p.total || 0) - parseFloat(p.paid || 0)), 0)
        - suppPayments.reduce((sum, sp) => sum + (parseFloat(sp.amount) || 0), 0)
        - suppReturns.reduce((sum, r) => sum + (parseFloat(r.total || r.totalReturnAmount) || 0), 0);
      const currentDue = parseFloat(s.dueBalance) || 0;
      let initialOpening = 0;
      if (s.openingBalance !== undefined && s.openingBalance !== null && Math.abs((parseFloat(s.openingBalance) + netTxDue) - currentDue) < 0.01) {
        initialOpening = parseFloat(s.openingBalance) || 0;
      } else {
        initialOpening = roundMoney(currentDue - netTxDue);
      }

      if (Math.abs(initialOpening) > 0.001) {
        allEntries.unshift({
          date: s.createdAt || "2000-01-01T00:00:00Z",
          type: "Opening Balance",
          ref: "OPN",
          debit: initialOpening < 0 ? Math.abs(initialOpening) : 0,
          credit: initialOpening > 0 ? initialOpening : 0,
          note: initialOpening > 0 ? "প্রারম্ভিক দেনা জের" : "প্রারম্ভিক অগ্রিম প্রদান"
        });
      }

      const startTs = startDate ? new Date(startDate + "T00:00:00").getTime() : null;
      const endTs = endDate ? new Date(endDate + "T23:59:59.999").getTime() : null;

      let periodOpeningDue = 0;
      let periodEntries = [];

      allEntries.forEach(e => {
        const itemTs = new Date(e.date).getTime();
        if (startTs !== null && itemTs < startTs) {
          periodOpeningDue += (e.credit - e.debit);
        } else if ((startTs === null || itemTs >= startTs) && (endTs === null || itemTs <= endTs)) {
          periodEntries.push(e);
        }
      });

      if (startTs !== null) {
        periodEntries.unshift({
          date: startDate,
          type: "পূর্ববর্তী জের (B/F)",
          ref: "B/F",
          credit: periodOpeningDue > 0 ? periodOpeningDue : 0,
          debit: periodOpeningDue < 0 ? Math.abs(periodOpeningDue) : 0,
          note: "নির্বাচিত সময়কালের পূর্ববর্তী দেনা জের",
          isOpeningBF: true
        });
      }

      let running = 0;
      let periodPayable = 0;
      let periodPaid = 0;
      periodEntries.forEach(e => {
        if (!e.isOpeningBF) {
          periodPayable += e.credit;
          periodPaid += e.debit;
        }
        running += (e.credit - e.debit);
        e.balance = running;
      });

      const periodEndingBalance = running;
      const isFiltered = !!(startDate || endDate);

      window.App._paginationCallbacks["supplier_ledger"] = () => {
        App.openSupplierLedgerModal(supplierId, startDate, endDate, activePreset);
      };
      const { items: paginatedPeriodEntries, paginationHtml: suppLedgerPagHtml } = window.App.paginate(periodEntries, "supplier_ledger");

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">📖 সাপ্লায়ার লেজার বিবরণী (${escapeHtml(s.name)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" id="supplierLedgerArea">
          <!-- Top Profile Info -->
          <div style="margin-bottom:12px; border-bottom:1px solid var(--border-color); padding-bottom:8px; display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px;">
            <div>
              <div style="font-size:16px; font-weight:700;">${escapeHtml(s.name)} ${s.company ? '(' + s.company + ')' : ''}</div>
              <div style="font-size:12px; color:var(--text-muted);">${_txt("Phone", "ফোন")}: ${s.phone || _txt("N/A", "নেই")} | ${_txt("Address", "ঠিকানা")}: ${s.address || _txt("N/A", "নেই")}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px; color:var(--text-muted);">${_txt("Current Total Payable (Lifetime)", "বর্তমান প্রদেয় মোট দেনা (সর্বমোট)")}</div>
              <div style="font-size:16px; font-weight:700; color:var(--danger);">${formatMoney(s.dueBalance || 0)}</div>
            </div>
          </div>

          <!-- Date Filter Toolbar (Custom View) -->
          <div class="no-print" style="background:var(--bg-surface-2, #f8fafc); border:1px solid var(--border-color, #e2e8f0); border-radius:8px; padding:10px 12px; margin-bottom:12px;">
            <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin-bottom:8px;">
              <span style="font-size:11px; font-weight:700; color:var(--text-muted); margin-right:4px;">${_txt("Timeframe:", "কাস্টম সময়কাল:")}</span>
              <button type="button" class="btn btn-xs ${activePreset === 'all' ? 'btn-primary' : 'btn-outline'}" onclick="App.openSupplierLedgerModal('${s.id}', null, null, 'all')">${_txt("All Transactions", "সব লেনদেন")}</button>
              <button type="button" class="btn btn-xs ${activePreset === 'today' ? 'btn-primary' : 'btn-outline'}" onclick="App.applyLedgerDatePreset('supplier', '${s.id}', 'today')">${_txt("Today", "আজকের")}</button>
              <button type="button" class="btn btn-xs ${activePreset === 'this_month' ? 'btn-primary' : 'btn-outline'}" onclick="App.applyLedgerDatePreset('supplier', '${s.id}', 'this_month')">${_txt("This Month", "চলতি মাস")}</button>
              <button type="button" class="btn btn-xs ${activePreset === 'last_month' ? 'btn-primary' : 'btn-outline'}" onclick="App.applyLedgerDatePreset('supplier', '${s.id}', 'last_month')">${_txt("Last Month", "গত মাস")}</button>
              <button type="button" class="btn btn-xs ${activePreset === 'this_year' ? 'btn-primary' : 'btn-outline'}" onclick="App.applyLedgerDatePreset('supplier', '${s.id}', 'this_year')">${_txt("This Year", "চলতি বছর")}</button>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; font-size:12px;">
              <div style="display:flex; align-items:center; gap:4px;">
                <span style="color:var(--text-muted); font-weight:600; font-size:11px;">${_txt("From:", "হতে:")}</span>
                <input type="date" id="suppLedgerStart" class="form-control" style="width:130px; height:30px; font-size:11.5px; padding:2px 6px;" value="${startDate || ''}" />
              </div>
              <div style="display:flex; align-items:center; gap:4px;">
                <span style="color:var(--text-muted); font-weight:600; font-size:11px;">${_txt("To:", "পর্যন্ত:")}</span>
                <input type="date" id="suppLedgerEnd" class="form-control" style="width:130px; height:30px; font-size:11.5px; padding:2px 6px;" value="${endDate || ''}" />
              </div>
              <button type="button" class="btn btn-xs btn-primary" style="height:30px; padding:0 12px; font-weight:bold;" onclick="App.submitCustomLedgerFilter('supplier', '${s.id}')">
                🔍 ${_txt("Filter", "ফিল্টার")}
              </button>
              ${isFiltered ? `
                <button type="button" class="btn btn-xs btn-outline" style="height:30px; padding:0 10px;" onclick="App.openSupplierLedgerModal('${s.id}', null, null, 'all')">
                  🔄 ${_txt("Reset", "রিসেট")}
                </button>
              ` : ''}
            </div>
          </div>

          <!-- Filtered Period Summary Banner -->
          ${isFiltered ? `
            <div style="background:var(--primary-subtle, #eff6ff); border:1px solid var(--border-color, #bfdbfe); border-radius:6px; padding:8px 12px; font-size:11.5px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <strong>🗓️ নির্বাচিত সময়কাল:</strong> ${startDate ? formatDate(startDate) : "শুরু"} হতে ${endDate ? formatDate(endDate) : "বর্তমান"}
                <span style="color:var(--text-muted); margin-left:6px;">(${periodEntries.filter(e => !e.isOpeningBF).length} টি লেনদেন)</span>
              </div>
              <div style="display:flex; gap:12px; flex-wrap:wrap;">
                ${startTs !== null ? `<span>পূর্বের দেনা (B/F): <strong>${formatMoney(periodOpeningDue)}</strong></span>` : ''}
                <span>এই সময়ে বিল: <strong style="color:var(--text-main);">${formatMoney(periodPayable)}</strong></span>
                <span>এই সময়ে পরিশোধ: <strong style="color:var(--success);">${formatMoney(periodPaid)}</strong></span>
                <span>পিরিয়ড শেষে দেনা: <strong style="color:var(--danger); font-size:13px;">${formatMoney(periodEndingBalance)}</strong></span>
              </div>
            </div>
          ` : ''}

          <!-- Transactions Table -->
          ${periodEntries.length === 0 ? '<div class="empty-state"><p>নির্বাচিত সময়কালে কোনো চালান পাওয়া যায়নি</p></div>' : `
            <div class="table-container">
              <table>
                <thead>
                  <tr>
                    <th>তারিখ</th>
                    <th>বিবরণ</th>
                    <th style="text-align:right;">চালান বিল (+)</th>
                    <th style="text-align:right;">পরিশোধ (-)</th>
                    <th style="text-align:right;">দেনা ব্যালেন্স</th>
                  </tr>
                </thead>
                <tbody>
                  ${paginatedPeriodEntries.map(e => `
                    <tr style="${e.isOpeningBF ? 'background:var(--bg-surface-2, #f1f5f9); font-weight:700;' : ''}">
                      <td style="font-size:11px;">${formatDate(e.date)}</td>
                      <td>
                        ${e.type} (#${e.ref}) ${e.note ? '- ' + e.note : ''}
                        ${e.type === "Purchase" ? `
                          <button class="btn btn-xs btn-outline c-primary no-print" style="margin-left:6px; padding:2px 6px; font-size:10px; border-radius:4px;" onclick="event.stopPropagation(); App.viewPurchaseDetails('${e.rawId || e.ref}')" title="ক্রয় চালান বিবরণ">📄 চালান</button>
                          <button class="btn btn-xs btn-primary no-print" style="margin-left:3px; padding:2px 6px; font-size:10px; border-radius:4px;" onclick="event.stopPropagation(); App.openPurchasePrintPreview('${e.rawId || e.ref}')" title="প্রিন্ট করুন">🖨️ প্রিন্ট</button>
                        ` : e.type === "Purchase Return" ? `
                          <button class="btn btn-xs btn-outline c-primary no-print" style="margin-left:6px; padding:2px 6px; font-size:10px; border-radius:4px;" onclick="event.stopPropagation(); App.openUnifiedChallanModal('purchase_return', '${e.rawId}')" title="ফেরত চালান দেখুন">📦 ফেরত</button>
                          <button class="btn btn-xs btn-primary no-print" style="margin-left:3px; padding:2px 6px; font-size:10px; border-radius:4px;" onclick="event.stopPropagation(); App.openPurchaseReturnPrintPreview('${e.rawId}')" title="প্রিন্ট করুন">🖨️ প্রিন্ট</button>
                        ` : (e.rawId && e.type === "Due Paid") ? `
                          <button class="btn btn-xs btn-outline c-primary no-print" style="margin-left:6px; padding:2px 6px; font-size:10px; border-radius:4px;" onclick="event.stopPropagation(); App.openUnifiedChallanModal('supplier_payment', '${e.rawId}')" title="ভাউচার বিবরণ দেখুন">👁️ ভাউচার</button>
                          <button class="btn btn-xs btn-primary no-print" style="margin-left:3px; padding:2px 6px; font-size:10px; border-radius:4px;" onclick="event.stopPropagation(); App.openPaymentReceiptPrintPreview('${e.rawId}', 'supplier')" title="ভাউচার প্রিন্ট করুন">🖨️ প্রিন্ট</button>
                        ` : ''}
                        ${e.rawId && (e.type === "Due Paid" || e.type === "Adjustment") ? `
                          <button class="btn btn-xs btn-outline c-danger no-print" style="margin-left:6px; padding:2px 6px; font-size:10px; border-radius:4px;" onclick="App.deleteSupplierPayment('${e.rawId}', '${s.id}')" title="পরিশোধ রেকর্ড মুছুন ও দেনা পুনরুদ্ধার করুন">🗑️ মুছুন</button>
                        ` : ''}
                      </td>
                      <td style="text-align:right; font-weight:600;">${e.credit > 0 ? formatMoney(e.credit) : '-'}</td>
                      <td style="text-align:right; color:var(--success); font-weight:600;">${e.debit > 0 ? formatMoney(e.debit) : '-'}</td>
                      <td style="text-align:right; font-weight:700; color:${e.balance > 0 ? 'var(--danger)' : 'var(--text-main)'};">${formatMoney(e.balance)}</td>
                    </tr>
                  `).join("")}
                </tbody>
                <tfoot>
                  <tr style="font-weight:bold; background:var(--bg-surface-2, #eee);">
                    <td colspan="2" style="text-align:right;">${isFiltered ? 'এই সময়ের মোট:' : 'সর্বমোট:'}</td>
                    <td style="text-align:right;">${formatMoney(periodPayable)}</td>
                    <td style="text-align:right; color:var(--success);">${formatMoney(periodPaid)}</td>
                    <td style="text-align:right; color:var(--danger); font-size:13px;">${formatMoney(periodEndingBalance)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <div style="display:flex; justify-content:flex-end; margin-top:8px;">${suppLedgerPagHtml}</div>
          `}
        </div>
        <div class="modal-footer" style="display:flex; justify-content:space-between; align-items:center;">
          <button class="btn btn-outline" onclick="App.printSupplierLedger('${s.id}', '${startDate || ''}', '${endDate || ''}')">
            🖨️ লেজার প্রিন্ট ${isFiltered ? '(নির্বাচিত সময়কাল)' : ''}
          </button>
          <button class="btn btn-primary" onclick="App.closeModal()">বন্ধ করুন</button>
        </div>
      `;
      this.openModal(html);
    },

    async printSupplierLedger(supplierId = null, startDate = null, endDate = null) {
      const id = supplierId || this._currentLedgerSupplierId;
      const sDate = startDate || (this._currentSupplierLedgerFilter ? this._currentSupplierLedgerFilter.startDate : null);
      const eDate = endDate || (this._currentSupplierLedgerFilter ? this._currentSupplierLedgerFilter.endDate : null);

      if (typeof this.openSupplierLedgerPrintPreview === "function") {
        return this.openSupplierLedgerPrintPreview(id, sDate, eDate);
      }
      const title = (this.settings.shopName || "Shop") + " - মহাজন খতিয়ান বিবরণী";
      if (id) {
        const html = await this.generateSupplierLedgerHtml(id, sDate, eDate);
        if (typeof this.printHtml === "function") {
          this.printHtml(html, title, { format: this.getPreferredPrintFormat("thermal-80") });
        } else if (typeof this.triggerSystemPrint === "function") {
          this.triggerSystemPrint(title);
        } else {
          window.print();
        }
      }
    },

    applyLedgerDatePreset(type, id, preset) {
      const now = new Date();
      let start = "";
      let end = "";
      const pad = n => String(n).padStart(2, '0');
      const toYMD = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

      if (preset === 'today') {
        start = toYMD(now);
        end = toYMD(now);
      } else if (preset === 'this_month') {
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        start = toYMD(firstDay);
        end = toYMD(now);
      } else if (preset === 'last_month') {
        const firstDay = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth(), 0);
        start = toYMD(firstDay);
        end = toYMD(lastDay);
      } else if (preset === 'this_year') {
        const firstDay = new Date(now.getFullYear(), 0, 1);
        start = toYMD(firstDay);
        end = toYMD(now);
      }

      if (type === 'customer') {
        this.openCustomerLedgerModal(id, start, end, preset);
      } else {
        this.openSupplierLedgerModal(id, start, end, preset);
      }
    },

    submitCustomLedgerFilter(type, id) {
      const startEl = document.getElementById(type === 'customer' ? 'custLedgerStart' : 'suppLedgerStart');
      const endEl = document.getElementById(type === 'customer' ? 'custLedgerEnd' : 'suppLedgerEnd');
      const start = startEl ? startEl.value : null;
      const end = endEl ? endEl.value : null;
      if (type === 'customer') {
        this.openCustomerLedgerModal(id, start || null, end || null, 'custom');
      } else {
        this.openSupplierLedgerModal(id, start || null, end || null, 'custom');
      }
    },


    // ADVANCE CASH & DIGITAL REFUND MODALS & LOGIC
    async openRefundCustomerAdvanceModal(customerId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const c = await dbGet("customers", customerId);
      if (!c) return showToast(isBn ? "কাস্টমার পাওয়া যায়নি" : "Customer not found", "warning");
      const bal = parseFloat(c.dueBalance) || 0;
      if (bal >= 0) return showToast(isBn ? "এই কাস্টমারের কোনো অগ্রিম জমা নেই" : "This customer has no advance credit balance", "info");
      const maxAdvance = Math.abs(bal);
      const bankAccounts = await dbGetAll("bankAccounts") || [];

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">💵 ${isBn ? `গ্রাহকের অগ্রিম জমা ফেরত (${c.name})` : `Refund Customer Advance (${c.name})`}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <form onsubmit="event.preventDefault(); App.submitRefundCustomerAdvance('${c.id}');">
            <div style="background:var(--success-subtle, #ecfdf5); border:1px solid var(--success, #10b981); padding:10px 12px; border-radius:6px; margin-bottom:12px;">
              <div style="font-size:12px; color:var(--text-muted);">${isBn ? "বর্তমান মোট অগ্রিম জমা স্থিতি:" : "Current Total Advance Credit:"}</div>
              <div style="font-size:18px; font-weight:700; color:var(--success);">🌟 ${formatMoney(maxAdvance)}</div>
              <div style="font-size:11px; color:var(--text-muted); margin-top:3px;">${isBn ? "দোকানের ক্যাশ ড্রয়ার বা ব্যাংক অ্যাকাউন্ট থেকে কাস্টমারকে অর্থ ফেরত দিয়ে অগ্রিম দায় সমন্বয় করতে এই ফর্মটি পূরণ করুন।" : "Refund advance credit from cash drawer or bank to adjust liability."}</div>
            </div>
            <div class="form-group">
              <label class="form-label">${isBn ? "ফেরত দেওয়ার পরিমাণ (টাকা) *:" : "Refund Amount (৳) *:"}</label>
              <input type="number" step="any" min="0.01" max="${maxAdvance}" id="refundCustAdvanceAmt" class="form-control" style="font-size:16px; font-weight:700;" value="${maxAdvance}" required />
            </div>
            <div class="form-group">
              <label class="form-label">${isBn ? "পেমেন্ট মাধ্যম (টাকা যেখান থেকে দিলেন):" : "Payment Method (Paid From):"}</label>
              <select id="refundCustAdvanceMethod" class="form-control" style="font-weight:600;" onchange="App.onPaymentMethodChange(this.value, 'refundCustBankGroup', 'refundCustBankAccId')">
                <option value="Cash">${isBn ? "💵 ক্যাশ ড্রয়ার (নগদ)" : "💵 Cash Drawer"}</option>
                <option value="Bank">${isBn ? "🏦 ব্যাংক ট্রান্সফার (Bank Transfer)" : "🏦 Bank Transfer"}</option>
                <option value="MFS">${isBn ? "📱 এমএফএস (বিকাশ/নগদ/রকেট)" : "📱 MFS (Mobile Financial Service)"}</option>
              </select>
            </div>
            <div class="form-group" id="refundCustBankGroup" style="display:none;">
              <label class="form-label">${isBn ? "অ্যাকাউন্ট নির্বাচন করুন *:" : "Select Account *:"}</label>
              <select id="refundCustBankAccId" class="form-control" style="font-weight:600;">
                ${bankAccounts.map(a => `<option value="${a.id}">${escapeHtml(a.bankName)} (${escapeHtml(a.accountNumber || '')}) - ব্যালেন্স: ${formatMoney(a.currentBalance || 0)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">${isBn ? "মন্তব্য / নোট:" : "Remarks / Note:"}</label>
              <input type="text" id="refundCustAdvanceNote" class="form-control" placeholder="${isBn ? 'যেমন: কাস্টমার পণ্য না নিয়ে অগ্রিম টাকা ফেরত নিয়েছেন' : 'e.g. Returned advance on customer request'}" />
            </div>
            <button type="submit" class="btn btn-warning btn-block" style="margin-top:14px; font-weight:700;">
              ${isBn ? "টাকা ফেরত সম্পন্ন করুন" : "Complete Advance Refund"}
            </button>
          </form>
        </div>
      `;
      this.openModal(html);
      this.onPaymentMethodChange('Cash', 'refundCustBankGroup', 'refundCustBankAccId');
    },

    async submitRefundCustomerAdvance(customerId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const c = await dbGet("customers", customerId);
      if (!c) return;
      const amt = parseFloat(document.getElementById("refundCustAdvanceAmt").value) || 0;
      const method = document.getElementById("refundCustAdvanceMethod").value || "Cash";
      const bankAccId = document.getElementById("refundCustBankAccId")?.value;
      const note = document.getElementById("refundCustAdvanceNote").value.trim();

      if (amt <= 0) return showToast(isBn ? "সঠিক পরিমাণ লিখুন" : "Enter a valid amount", "warning");
      const prevDue = parseFloat(c.dueBalance) || 0; // negative, e.g. -100
      const maxAdvance = Math.abs(prevDue);
      if (amt > maxAdvance + 0.01) return showToast(isBn ? `সর্বোচ্চ ৳${formatMoney(maxAdvance)} পর্যন্ত ফেরত দেওয়া যাবে` : `Maximum refund is ৳${formatMoney(maxAdvance)}`, "warning");

      let linkedBankAccountId = null;
      let linkedBankTxId = null;
      const refundRecordId = "REF-" + Date.now();
      const nowIso = new Date().toISOString();

      if (method !== "Cash") {
        if (!bankAccId) {
          showToast(isBn ? "পেমেন্ট অ্যাকাউন্টের জন্য একটি ব্যাংক বা এমএফএস নির্বাচন করুন" : "Please select a bank account", "warning");
          return;
        }
        const account = await dbGet("bankAccounts", bankAccId);
        if (account) {
          account.currentBalance = roundMoney((parseFloat(account.currentBalance) || 0) - amt);
          account.updatedAt = nowIso;
          await dbPut("bankAccounts", account);
          linkedBankAccountId = account.id;

          const bankTxId = "BT-" + Date.now();
          const bankTx = {
            id: bankTxId,
            accountId: account.id,
            bankName: account.bankName,
            type: "Withdraw",
            amount: amt,
            destination: "Customer Advance Refund / কাস্টমার অগ্রিম ফেরত: " + c.name,
            refNo: refundRecordId,
            date: nowIso,
            description: (isBn ? "কাস্টমার অগ্রিম ফেরত: " : "Customer advance refund: ") + c.name + (note ? ` (${note})` : ""),
            runningBalance: account.currentBalance,
            createdAt: nowIso
          };
          await dbPut("bankTransactions", bankTx);
          linkedBankTxId = bankTxId;
        }
      }

      const newDue = roundMoney(prevDue + amt); // e.g. -100 + 100 = 0
      c.dueBalance = newDue;
      c.updatedAt = nowIso;
      await dbPut("customers", c);

      // Record in customerPayments as a Refund
      const refundRecord = {
        id: refundRecordId,
        customerId: c.id,
        customerName: c.name,
        amount: -amt, // negative payment represents refund in double entry
        paymentMethod: method,
        bankAccountId: linkedBankAccountId,
        bankTxId: linkedBankTxId,
        previousDue: prevDue,
        newDue: newDue,
        notes: note || (isBn ? "Customer Advance Refund (অগ্রিম ফেরত)" : "Customer Advance Refund"),
        isRefund: true,
        date: nowIso,
        createdAt: nowIso
      };
      await dbPut("customerPayments", refundRecord);
      await logAudit("Customer Advance Refunded", c.id, `Refunded ৳${amt} advance to ${c.name} via ${method}. New Due Balance: ${newDue}`);

      this.closeModal();
      showToast(isBn ? `সফলভাবে ৳${formatMoney(amt)} কাস্টমারকে ফেরত দেওয়া হয়েছে!` : `Successfully refunded ৳${formatMoney(amt)} advance to customer!`, "success");
      if (this.currentView === "due") renderDueManagement(document.getElementById("viewContainer"));
      else if (this.currentView === "customers") renderCustomers(document.getElementById("viewContainer"));
      else if (this.currentView === "dashboard") renderDashboard(document.getElementById("viewContainer"));
    },

    // ADD / EDIT PRODUCT MODAL
    async openAddProductModal(productId = null) {
      if (productId) {
        // Ask for PIN code if security lock is configured in settings
        if (isPinActive()) {
          const pinOk = await window.App.requestPinUnlock(
            "পণ্য সম্পাদনা নিরাপত্তা",
            "পণ্যের তথ্য বা ক্রয়মূল্য পরিবর্তন/সম্পাদনা করার জন্য আপনার নিরাপত্তা পাসওয়ার্ড দিন:"
          );
          if (!pinOk) return;
        }
      }
      let p = null;
      if (productId) {
        if (typeof productId === "object" && productId !== null) {
          p = productId;
        } else {
          p = await dbGet("products", productId);
        }
      }

      const allCategories = await dbGetAll("categories");
      const categories = allCategories.filter(c => c.type === "product" || !c.type);
      if (p && p.category && !categories.some(c => c.name === p.category)) {
        categories.unshift({ id: "custom_" + Date.now(), name: p.category, type: "product" });
      }
      const brands = allCategories.filter(c => c.type === "brand");
      if (p && p.brand && !brands.some(b => b.name === p.brand)) {
        brands.unshift({ id: "custom_b_" + Date.now(), name: p.brand, type: "brand" });
      }
      const units = await dbGetAll("units");
      const products = (await dbGetAll("products")) || [];

      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">${p ? (isBn ? '✏️ পণ্য সম্পাদনা' : 'Edit Product') : (isBn ? '➕ নতুন পণ্য যোগ' : 'Add New Product')}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <form onsubmit="event.preventDefault(); App.saveProductForm('${p ? p.id : ''}');">
            <div class="form-group">
              <label class="form-label">${isBn ? 'পণ্যের নাম *:' : 'Product Name *:'}</label>
              <input type="text" id="prodName" class="form-control" value="${p ? escapeHtml(p.name) : ''}" required />
            </div>

            <div class="grid-3">
              <div class="form-group">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                  <label class="form-label" style="margin-bottom:0;">🛍️ ${isBn ? 'ক্যাটাগরি:' : 'Category:'}</label>
                  <a href="javascript:void(0)" onclick="App.openQuickAddCategoryModal('product')" style="font-size:11px; color:var(--primary); font-weight:700;">+ ${isBn ? 'নতুন' : 'New'}</a>
                </div>
                <select id="prodCat" class="form-control" style="font-weight:600;">
                  ${categories.map(c => `
                    <option value="${escapeHtml(c.name)}" ${p && p.category === c.name ? 'selected' : ''}>${escapeHtml(c.name)}</option>
                  `).join("")}
                </select>
              </div>
              <div class="form-group">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                  <label class="form-label" style="margin-bottom:0;">🏷️ ${isBn ? 'ব্র্যান্ড / কোম্পানি:' : 'Brand:'}</label>
                  <a href="javascript:void(0)" onclick="App.openQuickAddCategoryModal('brand')" style="font-size:11px; color:var(--primary); font-weight:700;">+ ${isBn ? 'নতুন' : 'New'}</a>
                </div>
                <select id="prodBrand" class="form-control" style="font-weight:600;">
                  <option value="">-- ${isBn ? 'ব্র্যান্ড নির্বাচন করুন' : 'Select Brand'} --</option>
                  ${brands.map(b => `
                    <option value="${escapeHtml(b.name)}" ${p && p.brand === b.name ? 'selected' : ''}>${escapeHtml(b.name)}</option>
                  `).join("")}
                </select>
              </div>
              <div class="form-group">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                  <label class="form-label" style="margin-bottom:0;">📐 ${isBn ? 'একক:' : 'Unit:'}</label>
                  <a href="javascript:void(0)" onclick="App.openAddUnitModal()" style="font-size:11px; color:var(--primary); font-weight:700;">+ ${isBn ? 'নতুন' : 'New'}</a>
                </div>
                <select id="prodUnit" class="form-control" style="font-weight:600;">
                  ${units.map(u => `
                    <option value="${escapeHtml(u.name)}" ${p && p.unit === u.name ? 'selected' : ''}>${escapeHtml(u.name)}</option>
                  `).join("")}
                </select>
              </div>
            </div>

            <div class="grid-2">
              <div class="form-group">
                <label class="form-label">${isBn ? 'SKU / পণ্য কোড:' : 'SKU / Product Code:'}</label>
                <input type="text" id="prodSku" class="form-control" value="${escapeAttr(p ? p.sku || '' : '')}" />
              </div>
              <div class="form-group">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                  <label class="form-label" style="margin-bottom:0;">🏷️ ${isBn ? 'বারকোড / কিউআর কোড:' : 'Barcode / QR:'}</label>
                  <button type="button" class="btn btn-xs btn-outline" onclick="App.generateRandomProductBarcode()" title="${isBn ? 'অটোমেটিক বারকোড তৈরি করুন' : 'Generate Unique Barcode'}" style="font-size:11px; padding:1px 6px;">
                    ⚡ ${isBn ? 'অটো তৈরি' : 'Auto Code'}
                  </button>
                </div>
                <div style="display:flex; gap:6px; align-items:stretch;">
                  <input type="text" id="prodBarcode" class="form-control" placeholder="${isBn ? 'বারকোড নম্বর বা স্ক্যান করুন...' : 'Barcode or scan...'}" value="${escapeAttr(p ? p.barcode || '' : '')}" style="flex:1; font-weight:600; font-family:monospace;" />
                  <button type="button" class="btn btn-primary" id="btnToggleProdScanner" onclick="App.toggleProductBarcodeScanner()" style="padding:0 10px; height:38px; display:inline-flex; align-items:center; gap:5px; white-space:nowrap;" title="${isBn ? 'ক্যামেরা দিয়ে বারকোড বা কিউআর স্ক্যান করুন' : 'Scan barcode or QR code with camera'}">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                    <span>${isBn ? 'স্ক্যান' : 'Scan'}</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Inline Live Camera Barcode/QR Scanner Box for Product Modal -->
            <div id="prodBarcodeScannerBox" style="display:none; margin:6px 0 14px 0; border:2px solid var(--primary); border-radius:12px; background:#0f172a; overflow:hidden; position:relative; box-shadow:0 2px 8px rgba(16,18,20,0.14);">
              <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 12px; background:#1e293b; border-bottom:1px solid #334155; color:#fff;">
                <div style="display:flex; align-items:center; gap:8px; font-size:12px; font-weight:700;">
                  <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#22c55e;"></span>
                  <span>📷 ${isBn ? 'লাইভ বারকোড ও কিউআর স্ক্যানার' : 'Live Barcode & QR Scanner'}</span>
                </div>
                <div style="display:flex; align-items:center; gap:6px;">
                  <button type="button" class="btn btn-xs btn-secondary" onclick="App.switchProductCamera()" title="${isBn ? 'ক্যামেরা পরিবর্তন' : 'Switch Camera'}" style="padding:3px 8px; font-size:11px; background:#334155; color:#fff; border:1px solid #475569;">
                    🔄 ${isBn ? 'ঘোরান' : 'Flip'}
                  </button>
                  <button type="button" class="btn btn-xs btn-secondary" onclick="App.toggleProductTorch()" title="${isBn ? 'ফ্ল্যাশলাইট' : 'Torch'}" style="padding:3px 8px; font-size:11px; background:#334155; color:#fff; border:1px solid #475569;">
                    💡
                  </button>
                  <button type="button" class="btn btn-xs btn-outline c-danger" onclick="App.stopProductBarcodeScanner()" title="${isBn ? 'স্ক্যানার বন্ধ' : 'Close'}" style="padding:3px 8px; font-size:11px; border-color:#ef4444; color:#ef4444;">
                    ✕
                  </button>
                </div>
              </div>

              <div style="position:relative; width:100%; height:220px; background:#000; display:flex; align-items:center; justify-content:center; overflow:hidden;">
                <video id="prodScannerVideo" playsinline autoplay muted style="width:100%; height:100%; object-fit:cover; display:block;"></video>

                <!-- Viewfinder Target Box Overlay -->
                <div style="position:absolute; inset:0; pointer-events:none; display:flex; align-items:center; justify-content:center;">
                  <div style="width:80%; height:70%; border:2px dashed rgba(34,197,94,0.85); border-radius:10px; position:relative; box-shadow:0 0 0 9999px rgba(0,0,0,0.45);">
                    <div style="width:100%; height:2px; background:linear-gradient(90deg, transparent, #22c55e, #4ade80, transparent); box-shadow:0 0 8px #22c55e; animation: laserSweep 2s infinite ease-in-out;"></div>
                    <div style="position:absolute; bottom:6px; left:0; right:0; text-align:center; font-size:11px; color:#fff; text-shadow:0 1px 3px #000; font-weight:600;">
                      ${isBn ? 'বারকোড বা কিউআর কোড ফ্রেমের মধ্যে রাখুন' : 'Align Barcode / QR inside frame'}
                    </div>
                  </div>
                </div>

                <!-- Camera Permission Error Overlay -->
                <div id="prodScannerPermOverlay" style="display:none; position:absolute; inset:0; background:rgba(15,23,42,0.95); flex-direction:column; align-items:center; justify-content:center; padding:12px; text-align:center; z-index:10;">
                  <div style="font-size:12px; color:#f87171; font-weight:700; margin-bottom:4px;">⚠️ ${isBn ? 'ক্যামেরা চালু করা যায়নি' : 'Camera Unavailable'}</div>
                  <div style="font-size:11px; color:#cbd5e1; margin-bottom:10px;">${isBn ? 'ব্রাউজারে পারমিশন দিন অথবা সরাসরি ফটো তুলে স্ক্যান করুন' : 'Allow camera permission or take photo to scan'}</div>
                  <div style="display:flex; gap:8px;">
                    <label class="btn btn-xs btn-primary" style="cursor:pointer; font-size:11px; padding:5px 10px;">
                      📸 ${isBn ? 'ফটো তুলুন' : 'Take Photo'}
                      <input type="file" accept="image/*" capture="environment" style="display:none;" onchange="App.handleProductScannerFile(this)" />
                    </label>
                    <label class="btn btn-xs btn-outline" style="cursor:pointer; font-size:11px; padding:5px 10px; color:#fff; border-color:#94a3b8;">
                      🖼️ ${isBn ? 'গ্যালারি' : 'Gallery'}
                      <input type="file" accept="image/*" style="display:none;" onchange="App.handleProductScannerFile(this)" />
                    </label>
                  </div>
                </div>
              </div>

              <!-- Bottom Bar with Photo Scan button & status -->
              <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 12px; background:#1e293b; border-top:1px solid #334155; font-size:11px; color:#94a3b8;">
                <span id="prodScannerStatusText">🎯 ${isBn ? 'ক্যামেরায় স্ক্যান হচ্ছে...' : 'Scanning with camera...'}</span>
                <label style="cursor:pointer; color:var(--primary); font-weight:600; display:inline-flex; align-items:center; gap:4px; margin-bottom:0;">
                  📸 <span>${isBn ? 'ফটো দিয়ে স্ক্যান' : 'Scan Photo'}</span>
                  <input type="file" accept="image/*" capture="environment" style="display:none;" onchange="App.handleProductScannerFile(this)" />
                </label>
              </div>
            </div>

            <div class="grid-3">
              <div class="form-group">
                <label class="form-label">${isBn ? 'ক্রয়মূল্য (৳) *:' : 'Purchase Price (৳) *:'}</label>
                <input type="number" step="any" min="0" id="prodCost" class="form-control" value="${p ? p.purchasePrice : ''}" oninput="App.calcProductMargin()" required />
              </div>
              <div class="form-group">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                  <label class="form-label" style="margin-bottom:0;">${isBn ? 'বিক্রয়মূল্য (৳) *:' : 'Selling Price (৳) *:'}</label>
                  <span id="productMarginText" style="font-size:11px; font-weight:700;"></span>
                </div>
                <input type="number" step="any" min="0" id="prodSell" class="form-control" value="${p ? p.sellingPrice : ''}" oninput="App.calcProductMargin()" required />
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? 'পাইকারি মূল্য (৳):' : 'Wholesale Price (৳):'}</label>
                <input type="number" step="any" min="0" id="prodWholesale" class="form-control" value="${p ? p.wholesalePrice || '' : ''}" />
              </div>
            </div>

            <div class="grid-3">
              <div class="form-group">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                  <label class="form-label" style="margin-bottom:0;">
                    ${p ? (isBn ? '🔒 বর্তমান মজুদ (লকড):' : '🔒 Current Stock (Locked):') : (isBn ? 'প্রাথমিক মজুদ (Opening):' : 'Initial Stock (Opening):')}
                  </label>
                  ${p ? `
                    <button type="button" class="btn btn-xs btn-outline" onclick="App.openStockAdjustmentModal('${p.id}')" title="${isBn ? 'স্টক সমন্বয় ভাউচার খুলুন' : 'Open Stock Adjustment Voucher'}" style="font-size:10.5px; padding:1px 6px; font-weight:700; color:var(--primary); border-color:var(--primary);">
                      ⚖️ ${isBn ? 'স্টক সমন্বয়' : 'Adjust'}
                    </button>
                  ` : ''}
                </div>
                <input type="number" step="any" id="prodStock" class="form-control" value="${p ? (p.currentStock ?? 0) : '0'}" ${p ? 'readonly style="background:var(--bg-surface-alt); cursor:not-allowed; opacity:0.9; font-weight:700;" title="' + (isBn ? 'স্টক সরাসরি পরিবর্তন করা যাবে না। স্টক সমন্বয়ের মাধ্যমে পরিবর্তন করুন।' : 'Direct stock edit disabled. Use stock adjustment.') + '"' : 'required'} />
                ${p ? `
                  <div style="font-size:10.5px; color:var(--text-muted); margin-top:3px; line-height:1.2;">
                    ${isBn ? '⚠️ সরাসরি এডিট বন্ধ। স্টক বাড়াতে/কমাতে সমন্বয় বা ক্রয়/বিক্রয় চালান ব্যবহার করুন।' : '⚠️ Direct edit disabled. Use Stock Adjustment or Purchase/Sale.'}
                  </div>
                ` : `
                  <div style="font-size:10.5px; color:var(--text-muted); margin-top:3px; line-height:1.2;">
                    ${isBn ? 'নতুন পণ্যের প্রারম্ভিক মজুদ হিসেবে সংরক্ষিত হবে।' : 'Recorded as opening inventory balance.'}
                  </div>
                `}
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? 'কম স্টক অ্যালার্ট:' : 'Low Stock Alert:'}</label>
                <input type="number" id="prodMin" class="form-control" value="${p ? p.minStock || 5 : 5}" />
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? 'সর্বোচ্চ ধারণক্ষমতা:' : 'Max Stock Capacity:'}</label>
                <input type="number" id="prodMax" class="form-control" value="${p ? p.maxStock || '' : ''}" />
              </div>
            </div>

            <div class="grid-2">
              <div class="form-group">
                <label class="form-label">${isBn ? 'ব্যাচ নং (Batch / Lot #):' : 'Batch / Lot #:'}</label>
                <input type="text" id="prodBatch" class="form-control" value="${p ? p.batchNo || '' : ''}" />
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? 'মেয়াদ উত্তীর্ণের তারিখ:' : 'Expiry Date:'}</label>
                <input type="date" id="prodExpiry" class="form-control" value="${p ? p.expiryDate || '' : ''}" />
              </div>
            </div>

            <!-- Warranty & IMEI/Serial Config inside Product Form -->
            <div style="margin-top:10px; padding:10px 12px; border-radius:8px; border:1px dashed var(--border-color); background:var(--bg-surface-alt);">
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-weight:700; font-size:13px; color:var(--text); margin:0;">
                <input type="checkbox" id="prodHasWarrantyChk" ${p && (p.hasWarranty || p.hasSerial) ? 'checked' : ''} onchange="document.getElementById('prodWarrantyConfigBox').style.display = this.checked ? 'grid' : 'none';" style="width:17px; height:17px;" />
                <span>🛡️ ${isBn ? 'এই পণ্যে ওয়ারেন্টি / সিরিয়াল (IMEI) প্রযোজ্য (যেমন: ইলেকট্রনিক্স)' : 'This product has Warranty / Serial (IMEI)'}</span>
              </label>
              <div id="prodWarrantyConfigBox" style="display:${p && (p.hasWarranty || p.hasSerial) ? 'grid' : 'none'}; grid-template-columns:1fr 1fr; gap:10px; margin-top:8px;">
                <div>
                  <label class="form-label" style="font-size:11px; margin-bottom:2px;">${isBn ? 'ডিফল্ট ওয়ারেন্টি মেয়াদ:' : 'Default Warranty Period:'}</label>
                  <input type="text" id="prodDefaultWarranty" class="form-control" style="font-size:12px; height:32px;" placeholder="${isBn ? 'যেমন: ১ বছর / ৬ মাস' : 'e.g. 1 Year'}" value="${p ? (escapeHtml(p.defaultWarranty || p.warrantyPeriod || '')) : ''}" />
                </div>
                <div style="display:flex; align-items:center; padding-top:16px;">
                  <label style="display:flex; align-items:center; gap:6px; font-size:12px; cursor:pointer; margin:0;">
                    <input type="checkbox" id="prodRequiresSerialChk" ${p && p.requiresSerial ? 'checked' : ''} style="width:15px; height:15px;" />
                    <span>🔢 ${isBn ? 'বিক্রির সময় সিরিয়াল / IMEI আবশ্যক' : 'Require Serial / IMEI on Sale'}</span>
                  </label>
                </div>
              </div>
            </div>

            <button type="submit" class="btn btn-primary btn-block" style="margin-top:14px; font-weight:700;">
              ${p ? (isBn ? 'পণ্য তথ্য আপডেট করুন' : 'Update Product') : (isBn ? 'পণ্য সংরক্ষণ করুন' : 'Save Product')}
            </button>
          </form>
        </div>
      `;
      this.openModal(html);
      setTimeout(() => this.calcProductMargin(), 60);
    },

    async saveProductForm(existingId) {
      // Security permission guard checks
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const permKey = existingId ? "inventory.edit_product" : "inventory.add";
      const permTitle = existingId 
        ? (isBn ? "পণ্য এডিট করার অনুমোদন" : "Authorize Edit Product")
        : (isBn ? "নতুন পণ্য যোগ করার অনুমোদন" : "Authorize Add Product");

      if (!this.hasPermission(permKey)) {
        this.guardAction(permKey, permTitle, async () => {
          await this.saveProductForm(existingId);
        });
        return;
      }

      const submitBtn = document.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      const name = document.getElementById("prodName").value.trim();
      const category = document.getElementById("prodCat").value;
      const brand = document.getElementById("prodBrand") ? document.getElementById("prodBrand").value.trim() : "";
      const unit = document.getElementById("prodUnit").value;
      const sku = document.getElementById("prodSku").value.trim();
      const barcode = document.getElementById("prodBarcode").value.trim();
      const purchasePrice = parseFloat(document.getElementById("prodCost").value) || 0;
      const sellingPrice = parseFloat(document.getElementById("prodSell").value) || 0;
      const wholesalePrice = parseFloat(document.getElementById("prodWholesale").value) || sellingPrice;
      const currentStock = parseFloat(document.getElementById("prodStock").value) || 0;
      const minStock = parseFloat(document.getElementById("prodMin").value) || 5;
      const maxStock = parseFloat(document.getElementById("prodMax").value) || 0;
      const batchNo = document.getElementById("prodBatch").value.trim();
      const expiryDate = document.getElementById("prodExpiry").value;
      const hasWarranty = !!document.getElementById("prodHasWarrantyChk")?.checked;
      const defaultWarranty = (document.getElementById("prodDefaultWarranty")?.value || "").trim();
      const requiresSerial = !!document.getElementById("prodRequiresSerialChk")?.checked;

      if (!name) return;

      const existingProd = existingId ? await dbGet("products", existingId) : null;
      const id = existingId || "PROD-" + Date.now();

      // Preserve existing product's currentStock from database during edits to prevent unlogged stock modifications
      const finalCurrentStock = existingProd ? (parseFloat(existingProd.currentStock) || 0) : currentStock;

      const product = {
        id,
        name,
        category,
        brand: brand || (existingProd ? existingProd.brand || "" : ""),
        unit,
        sku: sku || (existingProd ? existingProd.sku : id),
        barcode: barcode || (existingProd ? existingProd.barcode : id),
        purchasePrice,
        sellingPrice,
        wholesalePrice,
        currentStock: finalCurrentStock,
        minStock,
        maxStock,
        batchNo,
        expiryDate,
        hasWarranty,
        defaultWarranty,
        requiresSerial,
        image: existingProd ? existingProd.image : null,
        status: "Active",
        createdAt: existingProd ? existingProd.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      if (!existingId) {
        const productForDb = { ...product, currentStock: 0 };
        await dbPut("products", productForDb);
        await recordStockMovement(id, "Opening Stock", currentStock, "Initial Product Setup", id);
        await logAudit("Product Created", id, `Created product ${name}`);
      } else {
        await dbPut("products", product);
        await logAudit("Product Updated", id, `Updated product ${name}`);
      }

      this.closeModal();
      showToast("পণ্য সফলভাবে সংরক্ষিত হয়েছে", "success");

      if (this.currentView === "products") renderProducts(document.getElementById("viewContainer"));
    },

    async openProductActionsModal(productId) {
      const p = await dbGet("products", productId);
      if (!p) return;
      const isBn = (this.currentLang || window.App?.currentLang || "en") === "bn";

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">📦 ${escapeHtml(p.name)}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); padding:10px; border-radius:6px; margin-bottom:14px; border:1px solid var(--border-color);">
            <div style="font-size:13px; font-weight:700;">
              ${isBn ? `বর্তমান স্টক: ${p.currentStock} ${p.unit || "টি"}` : `Current Stock: ${p.currentStock} ${p.unit || "pcs"}`}
            </div>
            <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
              ${isBn ? `বিক্রয়মূল্য: ${formatMoney(p.sellingPrice)} | ক্রয়মূল্য: ${formatMoney(p.purchasePrice)}` : `Selling Price: ${formatMoney(p.sellingPrice)} | Cost Price: ${formatMoney(p.purchasePrice)}`}
            </div>
          </div>

          <div style="display:flex; flex-direction:column; gap:8px;">
            <button class="btn btn-primary" onclick="App.addToCart('${p.id}'); App.closeModal(); App.navigate('sales');">
              🛒 ${isBn ? "দ্রুত বিক্রি কার্টে যোগ করুন" : "Quick Add to Cart"}
            </button>
            <button class="btn btn-outline" onclick="App.openStockAdjustmentModal('${p.id}')">
              ⚖️ ${isBn ? "স্টক সমন্বয় (বৃদ্ধি / হ্রাস)" : "Adjust Stock (Increase / Decrease)"}
            </button>
            <button class="btn btn-outline" onclick="App.openAddProductModal('${p.id}')">
              ✏️ ${isBn ? "পণ্যের তথ্য সম্পাদনা" : "Edit Product Details"}
            </button>
            ${(typeof this.isModuleEnabled !== "function" || this.isModuleEnabled("stock_history")) ? `
            <button class="btn btn-outline" onclick="App.closeModal(); App.stockHistorySearch='${p.name}'; App.navigate('stock_history');">
              📜 ${isBn ? "এই পণ্যের স্টক হিস্ট্রি" : "View Stock History"}
            </button>
            ` : ""}
            <button class="btn btn-outline c-danger" onclick="App.deleteProduct('${p.id}')">
              🗑️ ${isBn ? "পণ্য মুছে ফেলুন" : "Delete Product"}
            </button>
          </div>
        </div>
      `;
      this.openModal(html);
    },

    async deleteProduct(productId) {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      this.guardAction("inventory.delete_product", isBn ? "পণ্য মুছে ফেলা" : "Delete Product", async () => {
        if (isPinActive()) {
          const pinOk = await window.App.requestPinUnlock(
            "পণ্য ডিলিট নিরাপত্তা",
            "পণ্যটি ডাটাবেজ থেকে মুছে ফেলার আগে আপনার নিরাপত্তা পাসওয়ার্ড দিন:"
          );
          if (!pinOk) return;
        }
        const p = await dbGet("products", productId);
        if (!p) return;
        const currentStock = parseFloat(p.currentStock) || 0;
        if (currentStock > 0) {
          const unitStr = p.unit || (isBn ? "টি" : "units");
          const msg = isBn
            ? `এই পণ্যটি মুছে ফেলা সম্ভব নয়! কারণ বর্তমানে দোকানে ${currentStock} ${unitStr} সক্রিয় স্টক রয়েছে। পণ্য মুছতে চাইলে আগে স্টক অ্যাডজাস্টমেন্ট করে স্টক শূন্য (০) করুন।`
            : `Cannot delete this product! There are currently ${currentStock} ${unitStr} in active stock. Adjust stock to 0 first.`;
          showToast(msg, "danger");
          return;
        }

        const name = p.name || productId;
        const ok = await App.confirmAction({
          title: "পণ্য মুছে ফেলার নিশ্চয়তা",
          message: `আপনি কি "${name}" মুছে ফেলতে চান?`,
          details: "এটি সরাসরি বিলুপ্ত হবে না; স্মার্ট রিসাইকেল বিনে ৩০ দিন সংরক্ষিত থাকবে এবং যেকোনো সময় রিস্টোর করা যাবে।",
          confirmText: "🗑️ রিসাইকেল বিনে পাঠান",
          cancelText: "বাতিল",
          danger: true,
          icon: "🛍️"
        });
        if (!ok) return;

        if (p) {
          await App.moveToRecycleBin("products", p, {
            itemType: "product",
            title: p.name || productId,
            summary: `স্টক: ${p.currentStock || 0} ${p.unit || 'পিস'} • বিক্রয়মূল্য: ${formatMoney(p.sellingPrice || p.price || 0)}`
          });
        } else {
          await dbDelete("products", productId);
        }
        App.closeModal();
        showToast("পণ্যটি রিসাইকেল বিনে পাঠানো হয়েছে (৩০ দিন সংরক্ষিত থাকবে)", "info");
        if (this.currentView === "products") renderProducts(document.getElementById("viewContainer"));
        else if (this.currentView === "pos") renderPos(document.getElementById("viewContainer"));
      });
    },

    // BACKUP & RESTORE IMPLEMENTATION
    // --- MODULAR DATA CONTROL CENTER: BACKUP, RESTORE & GRANULAR RESET ---

    _getBackupLocalStorageKeys() {
      return [
        "smp_hashedPin", "smp_pinSalt", "smp_pinCode", "smp_securityType",
        "smp_securityScopes", "smp_theme", "smp_lang",
        "smp_print_page_setup", "smp_preferred_print_format", "smp_escpos_printer_config",
        "smp_pinned_more_modules_v1", "smp_desktop_sidebar_collapsed", "smp_desktop_nav_groups",
        "smp_vat_type_filter", "smp_vat_date_range", "smp_font_prefs", "smp_accent_theme", "smp_pos_catalog_view", "smp_setup_completed"
      ];
    },

    _collectBackupLocalStorage() {
      const out = {};
      try {
        const staticKeys = this._getBackupLocalStorageKeys();
        staticKeys.forEach(k => {
          const v = localStorage.getItem(k);
          if (v !== null && v !== undefined) out[k] = v;
        });
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith("erp_per_page_")) {
            const v = localStorage.getItem(k);
            if (v !== null && v !== undefined) out[k] = v;
          }
        }
      } catch (e) {}
      return out;
    },

    _restoreBackupLocalStorage(lsObj) {
      if (!lsObj || typeof lsObj !== "object") return;
      try {
        const allowedStatic = new Set(this._getBackupLocalStorageKeys());
        for (const [k, v] of Object.entries(lsObj)) {
          if (v === null || v === undefined) continue;
          if (allowedStatic.has(k) || String(k).startsWith("erp_per_page_")) {
            localStorage.setItem(k, String(v));
          }
        }
      } catch (e) {}
    },

    async exportSafetySnapshot(prefix = "Emergency_PreReset") {
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      try {
        const backupData = {
          app: "Shop Management Pro",
          version: "4.0",
          type: "safety_snapshot",
          snapshotPrefix: prefix,
          exportedAt: new Date().toISOString(),
          stores: {},
          localStorage: this._collectBackupLocalStorage(),
          metadata: {
            storeCounts: {}
          }
        };
        for (const store of STORES) {
          const records = await dbGetAll(store);
          if (store === "settings") {
            backupData.stores[store] = (records || []).filter(r => r && r.id !== "smp_local_vault_snapshots" && !String(r.id).startsWith("smp_vault_data_"));
          } else {
            backupData.stores[store] = records || [];
          }
          backupData.metadata.storeCounts[store] = backupData.stores[store].length;
        }
        const jsonStr = JSON.stringify(backupData);
        let blob;
        let ext = ".enc";
        const safePass = window.App._lastEncryptionPassword || "";
        if (safePass) {
          try {
            const encryptedContent = await this.encryptTextWithPassword(jsonStr, safePass);
            blob = new Blob([encryptedContent], { type: "application/octet-stream" });
          } catch (encErr) {
            console.warn("Encrypted safety export failed, falling back to JSON:", encErr);
            blob = new Blob([jsonStr], { type: "application/json" });
            ext = ".json";
          }
        } else {
          blob = new Blob([jsonStr], { type: "application/json" });
          ext = ".json";
        }
        const ts = new Date().toISOString().replace(/[:.]/g, "-");
        const snapName = "ShopManagementPro_" + prefix + "_" + ts + ext;
        await window.App.downloadFileCompat(blob, snapName, ext === ".json" ? "application/json" : "application/octet-stream");
        (this.showToast || window.showToast || showToast)(
          isBn ? "📥 জরুরি সেফটি স্ন্যাপশট ফাইল ডাউনলোড হয়েছে।" : "📥 Safety snapshot file downloaded.",
          "info"
        );
        return true;
      } catch (err) {
        console.warn("Safety snapshot export warning:", err);
        return false;
      }
    },

    exportFullBackupJson() {
      return this.openEncryptedBackupModal();
    },

    exportFullBackupJSON() {
      return this.openEncryptedBackupModal();
    },
  });
