/* Shop Management Pro — Module 02: Common UI Bridge, Bank Helpers, Pagination, PIN Security & Barcode Utilities */
  function renderPos(container) {
    if (typeof renderSalesPOS === "function") {
      return renderSalesPOS(container);
    }
    if (window.App && typeof window.App.navigate === "function") {
      return window.App.navigate("pos");
    }
  }
  window.renderPos = renderPos;

  /**
   * =========================================================================
   * SHOP MANAGEMENT PRO — ARCHITECTURAL CHARTER & UNIVERSAL MODULE STANDARDS
   * -------------------------------------------------------------------------
   * Whenever adding, refactoring, or extending features in this application,
   * ALWAYS automatically implement through these 12 Universal Engines:
   *
   * 1. UNIVERSAL PAGINATION:
   *    const { items, paginationHtml } = window.App.paginate(dataList, viewKey);
   * 2. UNIVERSAL PRINTING (Thermal 58/80mm & A4):
   *    window.App.printHtml(content, title, options);
   * 3. UNIVERSAL DATABASE (IndexedDB Offline-First):
   *    dbGet(store, id), dbGetAll(store), dbPut(store, obj), dbDelete(store, id)
   * 4. UNIVERSAL MONEY & CURRENCY:
   *    formatMoney(amount)
   * 5. UNIVERSAL DATE & TIME:
   *    formatDate(date), formatTime(date), formatDateTimeFriendly(date)
   * 6. UNIVERSAL LOCALIZATION (i18n):
   *    t(key) or _txt("English text", "বাংলা লেখা")
   * 7. UNIVERSAL MODALS & POPUPS:
   *    window.App.openModal(html, options), window.App.closeModal()
   * 8. UNIVERSAL BARCODE SCANNER:
   *    window.App.initBarcodeScanner()
   * 9. UNIVERSAL IME COMPOSITION (Avro/Gboard Bengali safety):
   *    document.addEventListener("compositionstart/update/end")
   * 10. UNIVERSAL WHATSAPP MESSAGING:
   *     Formatting, vouchers, reminder messages & statement sharing
   * 11. UNIVERSAL DATA EXPORT & BACKUP:
   *     exportToCsv(filename, headers, rows), window.App.exportBackup()
   * 12. UNIVERSAL AUDIT LOGGING:
   *     window.App.logAudit(module, action, details)
   * =========================================================================
   */
  window.App = window.App || {};
  window.App.escapeHtml = function(text) {
    if (typeof text !== 'string') return String(text);
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  };
  window.App.viewPages = window.App.viewPages || {};
  window.App.viewItemsPerPage = window.App.viewItemsPerPage || {};

  // Dual-Platform Native Android APK Detection & Safe System Helpers (Zero side effects on Web)
  window.App.isNativeAndroidApk = function() {
    try {
      return !!(
        (window.AndroidFileBridge && typeof window.AndroidFileBridge.saveAndShareFile === "function") ||
        (window.AndroidPrintBridge && typeof window.AndroidPrintBridge.printCurrentPage === "function") ||
        (window.AndroidSystemBridge && typeof window.AndroidSystemBridge.setTheme === "function")
      );
    } catch (e) {
      return false;
    }
  };

  window.App.syncNativeSystemBars = function(themeOverride) {
    try {
      const isNative = window.App.isNativeAndroidApk();
      if (isNative) {
        document.documentElement.classList.add("smp-native-android");
      } else {
        document.documentElement.classList.remove("smp-native-android");
      }
      const theme = themeOverride || document.documentElement.getAttribute("data-theme") || localStorage.getItem("smp_theme") || "light";
      if (window.AndroidSystemBridge && typeof window.AndroidSystemBridge.setTheme === "function") {
        window.AndroidSystemBridge.setTheme(theme === "dark" ? "dark" : "light");
      }
    } catch (e) {}
  };

  window.App.triggerSystemPrint = function(jobTitle = "Shop Management Pro Document", printOpts = {}) {
    const cleanTitle = String(jobTitle || "Shop_Management_Pro_Doc").replace(/[\/:*?"<>|]/g, "_").trim() || "Print_Document";
    try {
      if (window.AndroidPrintBridge && typeof window.AndroidPrintBridge.printCurrentPage === "function") {
        const format = String(printOpts?.format || "a4");
        const orientation = String(printOpts?.orientation || "portrait");
        window.AndroidPrintBridge.printCurrentPage(cleanTitle, format, orientation);
        return true;
      }
    } catch (err) {
      console.warn("AndroidPrintBridge error, falling back to window.print():", err);
    }
    try {
      window.focus();
      window.print();
    } catch (e) {
      console.warn("Direct window.print() error:", e);
    }
    return false;
  };

  window.App._sourceToBase64 = async function(source, fallbackMime = "application/octet-stream") {
    if (typeof source === "string") {
      if (source.startsWith("data:")) {
        const commaIdx = source.indexOf(",");
        if (commaIdx !== -1) {
          const header = source.slice(5, commaIdx);
          const payload = source.slice(commaIdx + 1);
          if (/;base64/i.test(header)) {
            return payload;
          }
          const decoded = decodeURIComponent(payload);
          const bytes = new TextEncoder().encode(decoded);
          let bin = "";
          const chunk = 0x8000;
          for (let i = 0; i < bytes.length; i += chunk) {
            bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
          }
          return btoa(bin);
        }
      }
      const bytes = new TextEncoder().encode(source);
      let bin = "";
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
      }
      return btoa(bin);
    }
    const blob = source instanceof Blob ? source : new Blob([source], { type: fallbackMime });
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || "");
        const idx = res.indexOf(",");
        resolve(idx !== -1 ? res.slice(idx + 1) : res);
      };
      reader.onerror = () => reject(reader.error || new Error("Failed to read Blob"));
      reader.readAsDataURL(blob);
    });
  };

  window.App.downloadFileCompat = async function(source, filename = "download.dat", mimeType = "application/octet-stream", options = {}) {
    const cleanName = String(filename || "download.dat").replace(/[\/:*?"<>|]/g, "_").trim() || "download.dat";
    const resolvedMime = mimeType || (source instanceof Blob && source.type) || "application/octet-stream";

    // Native Android APK Path: Save to Downloads + Open Native Share / Open With Sheet
    if (window.AndroidFileBridge && typeof window.AndroidFileBridge.saveAndShareFile === "function") {
      try {
        const base64Data = await window.App._sourceToBase64(source, resolvedMime);
        const shareTitle = String(options.shareTitle || cleanName);
        const autoShare = options.autoShare !== false;
        const rawResult = window.AndroidFileBridge.saveAndShareFile(base64Data, cleanName, resolvedMime, shareTitle, autoShare);
        let parsed = null;
        try { parsed = rawResult ? JSON.parse(rawResult) : null; } catch (e) {}
        if (parsed && parsed.ok) {
          return parsed;
        }
        throw new Error((parsed && parsed.error) || "Android native file bridge returned failure");
      } catch (nativeErr) {
        console.warn("AndroidFileBridge error:", nativeErr);
        throw nativeErr;
      }
    }

    // Standard Web Browser Path (Desktop / Mobile Chrome / Safari / Preview - Unchanged)
    if (typeof source === "string" && source.startsWith("data:")) {
      const a = document.createElement("a");
      a.href = source;
      a.download = cleanName;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return { ok: true, mode: "browser_data_url", filename: cleanName };
    }

    const blob = source instanceof Blob ? source : new Blob([source], { type: resolvedMime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = cleanName;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => {
      try { URL.revokeObjectURL(url); } catch (e) {}
    }, 10000);
    return { ok: true, mode: "browser_blob", filename: cleanName };
  };

  try { window.App.syncNativeSystemBars(); } catch (e) {}

  // Global Modal & Helper Aliases for Inline HTML
  window.openModal = function(htmlContent) {
    if (window.App && typeof window.App.openModal === 'function') {
      return window.App.openModal(htmlContent);
    }
  };
  window.closeModal = function() {
    if (window.App && typeof window.App.closeModal === 'function') {
      return window.App.closeModal();
    }
  };

  window.App.dismissBackupReminder = function() {
    // Snooze reminder for 3 days
    const snoozeDate = new Date(Date.now() - (4 * 24 * 60 * 60 * 1000)).toISOString();
    localStorage.setItem("smp_lastBackupDate", snoozeDate);
    const box = document.getElementById("backupReminderBanner");
    if (box) box.remove();
  };


  // --- BANKING & BANK LEDGER CONTROLLER METHODS ---
  window.App.setBankViewMode = function(mode) {
    window.App._bankViewMode = mode;
    if (window.App.currentView === "bank_ledger" || window.App.currentView === "banking") {
      renderBankLedger(document.getElementById("viewContainer"));
    }
  };

  window.App.filterBankByAccount = function(accId) {
    window.App._bankFilterAccount = accId;
    setActivePage("bank_ledger", 1);
    if (window.App.currentView === "bank_ledger" || window.App.currentView === "banking") {
      renderBankLedger(document.getElementById("viewContainer"));
    }
  };

  window.App.filterBankByType = function(t) {
    window.App._bankFilterType = t;
    setActivePage("bank_ledger", 1);
    if (window.App.currentView === "bank_ledger" || window.App.currentView === "banking") {
      renderBankLedger(document.getElementById("viewContainer"));
    }
  };

  window.App.filterBankByDateRange = function(r) {
    window.App._bankFilterDateRange = r;
    setActivePage("bank_ledger", 1);
    if (window.App.currentView === "bank_ledger" || window.App.currentView === "banking") {
      renderBankLedger(document.getElementById("viewContainer"));
    }
  };

  window.App.filterBankLedgerSearch = function(q) {
    window.App._bankFilterSearch = q;
    setActivePage("bank_ledger", 1);
    if (window.App.currentView === "bank_ledger" || window.App.currentView === "banking") {
      renderBankLedger(document.getElementById("viewContainer"));
    }
  };

  window.App.openAddBankAccountModal = async function(accountId = null) {
    const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
    const isBn = (lang === "bn");
    let acc = null;
    if (accountId) {
      acc = await dbGet("bankAccounts", accountId);
    }

    const htmlStr = `
      <div class="modal-header">
        <h3 class="modal-title">
          <span>${acc ? '✏️' : '➕'}</span>
          <span>${acc ? (isBn ? 'ব্যাংক অ্যাকাউন্ট পরিবর্তন' : 'Edit Bank Account') : (isBn ? 'নতুন ব্যাংক/ওয়ালেট অ্যাকাউন্ট যোগ' : 'Add Bank Account')}</span>
        </h3>
        <button class="modal-close" onclick="App.closeModal()">×</button>
      </div>
      <form onsubmit="App.saveBankAccount(event, '${acc ? acc.id : ''}')">
        <div class="modal-body" style="display:flex; flex-direction:column; gap:12px;">
          
          <div style="display:flex; gap:10px;">
            <div style="flex:1;">
              <label class="form-label">${isBn ? 'অ্যাকাউন্টের ধরন:' : 'Account Type:'}</label>
              <select id="bankAccType" class="form-control" style="font-weight:700;">
                <option value="Bank" ${acc?.type === "Bank" ? "selected" : ""}>🏦 ${isBn ? "বাণিজ্যিক ব্যাংক (Bank)" : "Commercial Bank"}</option>
                <option value="MFS" ${acc?.type === "MFS" ? "selected" : ""}>📱 ${isBn ? "মোবাইল ব্যাংকিং (MFS: বিকাশ/নগদ/রকেট)" : "MFS (bKash/Nagad/Rocket)"}</option>
                <option value="Card" ${acc?.type === "Card" ? "selected" : ""}>💳 ${isBn ? "পিওএস কার্ড মেশিন (Card Merchant)" : "POS Card Merchant"}</option>
              </select>
            </div>

            <div style="flex:1.5;">
              <label class="form-label">${isBn ? 'ব্যাংক / ওয়ালেটের নাম:' : 'Bank / Wallet Name:'} *</label>
              <input type="text" id="bankNameInput" class="form-control" required placeholder="${isBn ? 'যেমন: বিকাশ মার্চেন্ট, নগদ, রকেট, ইসলামী ব্যাংক' : 'e.g. bKash Merchant, Nagad, Islami Bank'}" value="${escapeHtml(acc?.bankName || '')}" />
            </div>
          </div>

          <div style="display:flex; gap:10px;">
            <div style="flex:1.5;">
              <label class="form-label">${isBn ? 'অ্যাকাউন্ট নম্বর:' : 'Account Number:'} *</label>
              <input type="text" id="bankAccNumInput" class="form-control" required placeholder="e.g. 5103881271" value="${escapeHtml(acc?.accountNumber || '')}" />
            </div>

            <div style="flex:1;">
              <label class="form-label">${isBn ? 'শাখা (Branch):' : 'Branch:'}</label>
              <input type="text" id="bankBranchInput" class="form-control" placeholder="${isBn ? 'শাখার নাম' : 'Branch name'}" value="${escapeHtml(acc?.branch || '')}" />
            </div>
          </div>

          <div>
            <label class="form-label">${isBn ? 'অ্যাকাউন্টধারীর নাম:' : 'Account Title / Holder Name:'}</label>
            <input type="text" id="bankAccHolderInput" class="form-control" placeholder="${isBn ? 'দোকান বা মালিকের নাম' : 'Store or Owner Name'}" value="${escapeHtml(acc?.accountName || (window.App.settings?.shopName || ''))}" />
          </div>

          ${!acc ? `
            <div>
              <label class="form-label">${isBn ? 'প্রারম্ভিক ব্যালেন্স (Opening Balance):' : 'Opening Balance:'}</label>
              <input type="number" min="0" step="any" id="bankOpeningBalInput" class="form-control" placeholder="0.00" value="0" />
            </div>
          ` : ''}

        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? 'বাতিল' : 'Cancel'}</button>
          <button type="submit" class="btn btn-primary">${isBn ? 'সংরক্ষণ করুন' : 'Save Account'}</button>
        </div>
      </form>
    `;

    window.App.openModal(htmlStr);
  };

  window.App.saveBankAccount = async function(event, existingId = '') {
    event.preventDefault();
    const formEl = event.target;
    if (formEl._submitting) return;
    formEl._submitting = true;
    const submitBtn = formEl.querySelector('button[type="submit"]');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.style.opacity = '0.7'; }
    try {
      const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
      const isBn = (lang === "bn");
      const type = document.getElementById("bankAccType")?.value || "Bank";
      const bankName = document.getElementById("bankNameInput")?.value.trim() || "";
      const accountNumber = document.getElementById("bankAccNumInput")?.value.trim() || "";
      const branch = document.getElementById("bankBranchInput")?.value.trim() || "";
      const accountName = document.getElementById("bankAccHolderInput")?.value.trim() || "";
      const openingBalance = roundMoney(parseFloat(document.getElementById("bankOpeningBalInput")?.value || 0) || 0);

      if (!bankName || !accountNumber) {
        showToast(isBn ? "অনুগ্রহ করে ব্যাংকের নাম ও অ্যাকাউন্ট নম্বর দিন" : "Please provide bank name and account number", "warning");
        return;
      }

      if (existingId) {
        const acc = await dbGet("bankAccounts", existingId);
        if (acc) {
          acc.type = type;
          acc.bankName = bankName;
          acc.accountNumber = accountNumber;
          acc.branch = branch;
          acc.accountName = accountName;
          await dbPut("bankAccounts", acc);
          showToast(isBn ? "অ্যাকাউন্ট সফলভাবে আপডেট হয়েছে" : "Account updated successfully", "success");
        }
      } else {
        const newAcc = {
          id: "BA-" + Date.now(),
          type,
          bankName,
          accountNumber,
          branch,
          accountName,
          openingBalance,
          currentBalance: openingBalance,
          createdAt: new Date().toISOString()
        };
        await dbPut("bankAccounts", newAcc);

        if (openingBalance > 0) {
          const initTx = {
            id: "BT-" + Date.now(),
            accountId: newAcc.id,
            type: "Deposit",
            amount: openingBalance,
            source: "Opening Balance",
            chequeNo: "OB-" + newAcc.id.substring(3, 7),
            refNo: "INIT-BAL",
            date: formatDateToYMD(new Date()),
            description: isBn ? "প্রারম্ভিক ব্যালেন্স জমা" : "Initial Opening Deposit",
            runningBalance: openingBalance,
            createdAt: new Date().toISOString()
          };
          await dbPut("bankTransactions", initTx);
        }

        showToast(isBn ? "নতুন ব্যাংক অ্যাকাউন্ট যুক্ত হয়েছে" : "New bank account added", "success");
      }

      window.App.closeModal();
      if (window.App.currentView === "bank_ledger" || window.App.currentView === "banking") {
        renderBankLedger(document.getElementById("viewContainer"));
      }
    } finally {
      formEl._submitting = false;
      if (submitBtn) { submitBtn.disabled = false; submitBtn.style.opacity = '1'; }
    }
  };

  window.App.deleteBankAccount = async function(id) {
    const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
    const isBn = (lang === "bn");
    const account = await dbGet("bankAccounts", id);
    if (!account) return showToast(isBn ? "ব্যাংক অ্যাকাউন্ট পাওয়া যায়নি" : "Bank account not found", "warning");

    const ok = await App.confirmAction({
      title: isBn ? "ব্যাংক অ্যাকাউন্ট মুছে ফেলার নিশ্চয়তা" : "Delete Bank Account Confirmation",
      message: isBn ? `আপনি কি নিশ্চিতভাবে '${account.bankName}' (${account.accountNumber || ''}) অ্যাকাউন্টটি মুছতে চান?` : `Are you sure you want to delete account '${account.bankName}' (${account.accountNumber || ''})?`,
      details: isBn ? "এটি স্মার্ট রিসাইকেল বিনে ৩০ দিন সংরক্ষিত থাকবে এবং যেকোনো সময় রিস্টোর করা যাবে।" : "This account will be safely kept in Recycle Bin for 30 days and can be restored anytime.",
      confirmText: isBn ? "🗑️ রিসাইকেল বিনে পাঠান" : "Move to Recycle Bin",
      cancelText: isBn ? "বাতিল" : "Cancel",
      danger: true,
      icon: "🏦"
    });
    if (!ok) return;

    await App.moveToRecycleBin("bankAccounts", account, {
      itemType: "bank_account",
      title: `${account.bankName} (${account.accountNumber || 'A/C'})`,
      summary: `ব্যালেন্স: ${formatMoney(account.currentBalance || 0)} • শাখা: ${account.branch || 'প্রধান শাখা'}`
    });
    showToast(isBn ? "ব্যাংক অ্যাকাউন্ট রিসাইকেল বিনে পাঠানো হয়েছে (৩০ দিন সংরক্ষিত থাকবে)" : "Account moved to Recycle Bin", "info");
    if (window.App.currentView === "bank_ledger" || window.App.currentView === "banking") {
      renderBankLedger(document.getElementById("viewContainer"));
    }
  };

  window.App.openBankDepositModal = async function(defaultAccountId = null) {
    const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
    const isBn = (lang === "bn");
    const accounts = await dbGetAll("bankAccounts");
    if (accounts.length === 0) {
      showToast(isBn ? "আগে একটি ব্যাংক অ্যাকাউন্ট তৈরি করুন" : "Please add a bank account first", "warning");
      window.App.openAddBankAccountModal();
      return;
    }

    const todayStr = formatDateToYMD(new Date());

    const htmlStr = `
      <div class="modal-header">
        <h3 class="modal-title">
          <span>📥</span>
          <span>${isBn ? 'ব্যাংকে টাকা জমা (Bank Deposit)' : 'Deposit to Bank Account'}</span>
        </h3>
        <button class="modal-close" onclick="App.closeModal()">×</button>
      </div>
      <form onsubmit="App.saveBankDeposit(event)">
        <div class="modal-body" style="display:flex; flex-direction:column; gap:12px;">
          
          <div style="display:flex; gap:10px;">
            <div style="flex:1;">
              <label class="form-label">${isBn ? 'অ্যাকাউন্ট ধরন:' : 'Account Type:'}</label>
              <select id="depBankType" class="form-control" onchange="App.updateBankDropdown('depBankType', 'depBankAcc')">
                <option value="All">${isBn ? 'সব' : 'All'}</option>
                <option value="Bank">${isBn ? 'ব্যাংক (Bank)' : 'Bank'}</option>
                <option value="MFS">${isBn ? 'মোবাইল ব্যাংকিং (MFS)' : 'MFS'}</option>
                <option value="Card">${isBn ? 'কার্ড (Card)' : 'Card'}</option>
              </select>
            </div>
            <div style="flex:2;">
              <label class="form-label">${isBn ? 'ব্যাংক অ্যাকাউন্ট:' : 'Account:'} *</label>
              <select id="depBankAcc" class="form-control" style="font-weight:700;">
                ${window.App.getFilteredAccountsHtml(accounts, "All", defaultAccountId)}
              </select>
            </div>
          </div>

          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <div style="flex:1.2; min-width:140px;">
              <label class="form-label">${isBn ? 'জমার পরিমাণ (৳):' : 'Deposit Amount (৳):'} *</label>
              <input type="number" min="1" step="any" id="depAmount" class="form-control" required placeholder="0.00" style="font-size:16px; font-weight:700; color:#10b981;" />
            </div>

            <div style="flex:1; min-width:160px;">
              <label class="form-label">${isBn ? 'তারিখ ও সময়:' : 'Date & Time:'} *</label>
              <input type="datetime-local" id="depDate" class="form-control" value="${formatLocalDateTimeInput(new Date())}" required />
            </div>
          </div>

          <div style="display:flex; gap:10px;">
            <div style="flex:1;">
              <label class="form-label">${isBn ? 'টাকার উৎস (Source):' : 'Source of Funds:'}</label>
              <select id="depSource" class="form-control">
                <option value="Cash Drawer">${isBn ? '💵 ক্যাশ ড্রয়ার (ক্যাশ ড্রপ)' : '💵 Cash Drawer (Cash Drop)'}</option>
                <option value="Owner Capital">${isBn ? '💼 মালিকের মূলধন' : '💼 Owner Capital'}</option>
                <option value="Direct Customer">${isBn ? '👤 কাস্টমার সরাসরি পেমেন্ট' : '👤 Customer Direct Transfer'}</option>
                <option value="Other Inflow">${isBn ? '📦 অন্যান্য উৎস' : '📦 Other Source'}</option>
              </select>
            </div>

            <div style="flex:1;">
              <label class="form-label">${isBn ? 'চেক নং / ডিপোজিট স্লিপ নং:' : 'Cheque / Deposit Slip No:'}</label>
              <input type="text" id="depChequeNo" class="form-control" placeholder="e.g. CQ-1601 / Slip-12" />
            </div>
          </div>

          <div>
            <label class="form-label">${isBn ? 'বিবরণ বা নোট:' : 'Description / Remarks:'}</label>
            <input type="text" id="depDescription" class="form-control" placeholder="${isBn ? 'যেমন: বিকালের ক্যাশ বিক্রি থেকে ব্যাংকে জমা' : 'e.g. Afternoon sales deposit to bank'}" />
          </div>

        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? 'বাতিল' : 'Cancel'}</button>
          <button type="submit" class="btn btn-primary" style="background:#10b981; border-color:#10b981;">${isBn ? 'জমা সম্পন্ন করুন' : 'Confirm Deposit'}</button>
        </div>
      </form>
    `;

    window.App.openModal(htmlStr);
  };

  window.App.saveBankDeposit = async function(event) {
    event.preventDefault();
    const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
    const isBn = (lang === "bn");
    const accountId = document.getElementById("depBankAcc")?.value;
    const amount = parseFloat(document.getElementById("depAmount")?.value || 0) || 0;
    const dateInput = document.getElementById("depDate")?.value;
    const isoTimestamp = dateInput ? new Date(dateInput).toISOString() : new Date().toISOString();
    const source = document.getElementById("depSource")?.value || "Cash Drawer";
    const chequeNo = document.getElementById("depChequeNo")?.value.trim() || "";
    const description = document.getElementById("depDescription")?.value.trim() || (isBn ? "ব্যাংক ডিপোজিট" : "Bank Deposit");

    if (!accountId || amount <= 0) {
      showToast(isBn ? "সঠিক পরিমাণ টাকা উল্লেখ করুন" : "Please enter a valid deposit amount", "warning");
      return;
    }

    const account = await dbGet("bankAccounts", accountId);
    if (!account) {
      showToast(isBn ? "অ্যাকাউন্ট পাওয়া যায়নি" : "Account not found", "danger");
      return;
    }

    account.currentBalance = roundMoney((parseFloat(account.currentBalance || 0)) + amount);
    await dbPut("bankAccounts", account);

    const tx = {
      id: "BT-" + Date.now(),
      accountId,
      bankName: account.bankName,
      type: "Deposit",
      amount,
      source,
      chequeNo: chequeNo || ("SLIP-" + Date.now().toString().slice(-4)),
      refNo: "DEP-" + (isoTimestamp.split("T")[0]),
      date: isoTimestamp,
      description,
      runningBalance: account.currentBalance,
      createdAt: isoTimestamp
    };
    await dbPut("bankTransactions", tx);
    await logAudit("Bank Deposit", tx.id, "Deposited " + amount + " to " + account.bankName);

    showToast(isBn ? ("৳" + amount + "সফলভাবে ব্যাংকে জমা হয়েছে") : ("৳" + amount + "deposited successfully"), "success");
    window.App.closeModal();

    if (window.App.currentView === "bank_ledger" || window.App.currentView === "banking") {
      renderBankLedger(document.getElementById("viewContainer"));
    } else if (window.App.currentView === "cash_closing") {
      renderCashClosing(document.getElementById("viewContainer"));
    }
  };

  window.App.openBankWithdrawModal = async function(defaultAccountId = null) {
    const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
    const isBn = (lang === "bn");
    const accounts = await dbGetAll("bankAccounts");
    if (accounts.length === 0) {
      showToast(isBn ? "আগে একটি ব্যাংক অ্যাকাউন্ট তৈরি করুন" : "Please add a bank account first", "warning");
      return;
    }

    const todayDtStr = formatLocalDateTimeInput(new Date());

    const htmlStr = `
      <div class="modal-header">
        <h3 class="modal-title">
          <span>📤</span>
          <span>${isBn ? 'ব্যাংক থেকে উত্তোলন (Withdraw to Cash Drawer)' : 'Withdraw to Cash Drawer'}</span>
        </h3>
        <button class="modal-close" onclick="App.closeModal()">×</button>
      </div>
      <form onsubmit="App.saveBankWithdraw(event)">
        <div class="modal-body" style="display:flex; flex-direction:column; gap:12px;">
          
          <div style="display:flex; gap:10px;">
            <div style="flex:1;">
              <label class="form-label">${isBn ? 'অ্যাকাউন্ট ধরন:' : 'Account Type:'}</label>
              <select id="wdBankType" class="form-control" onchange="App.updateBankDropdown('wdBankType', 'wdBankAcc')">
                <option value="All">${isBn ? 'সব' : 'All'}</option>
                <option value="Bank">${isBn ? 'ব্যাংক (Bank)' : 'Bank'}</option>
                <option value="MFS">${isBn ? 'মোবাইল ব্যাংকিং (MFS)' : 'MFS'}</option>
                <option value="Card">${isBn ? 'কার্ড (Card)' : 'Card'}</option>
              </select>
            </div>
            <div style="flex:2;">
              <label class="form-label">${isBn ? 'ব্যাংক অ্যাকাউন্ট:' : 'Account:'} *</label>
              <select id="wdBankAcc" class="form-control" style="font-weight:700;">
                ${window.App.getFilteredAccountsHtml(accounts, "All", defaultAccountId)}
              </select>
            </div>
          </div>

          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <div style="flex:1.2; min-width:140px;">
              <label class="form-label">${isBn ? 'উত্তোলনের পরিমাণ (৳):' : 'Withdrawal Amount (৳):'} *</label>
              <input type="number" min="1" step="any" id="wdAmount" class="form-control" required placeholder="0.00" style="font-size:16px; font-weight:700; color:#ef4444;" />
            </div>

            <div style="flex:1; min-width:160px;">
              <label class="form-label">${isBn ? 'তারিখ ও সময়:' : 'Date & Time:'} *</label>
              <input type="datetime-local" id="wdDate" class="form-control" value="${todayDtStr}" required />
            </div>
          </div>

          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <div style="flex:1; min-width:140px;">
              <label class="form-label">${isBn ? 'গন্তব্য (Destination):' : 'Destination / Purpose:'}</label>
              <select id="wdDestination" class="form-control">
                <option value="Cash Drawer">${isBn ? '💵 ক্যাশ কাউন্টার / ড্রয়ার' : '💵 Cash Counter / Drawer'}</option>
                <option value="Owner Drawing">${isBn ? '👤 মালিকের ব্যক্তিগত উত্তোলন' : '👤 Owner Personal Drawing'}</option>
                <option value="Supplier Payment">${isBn ? '🚚 সাপ্লায়ারকে সরাসরি ব্যাংক পেমেন্ট' : '🚚 Direct Supplier Payment'}</option>
                <option value="Bank Charges">${isBn ? '⚡ ব্যাংক চার্জ / কর কর্তন' : '⚡ Bank Fee / Tax Deduction'}</option>
              </select>
            </div>

            <div style="flex:1; min-width:140px;">
              <label class="form-label">${isBn ? 'চেক নং / স্লিপ নং:' : 'Cheque No / Slip No:'}</label>
              <input type="text" id="wdChequeNo" class="form-control" placeholder="e.g. CHQ-1234" />
            </div>
          </div>

          <div>
            <label class="form-label">${isBn ? 'বিবরণ বা উদ্দেশ্য:' : 'Description / Remarks:'}</label>
            <input type="text" id="wdDescription" class="form-control" placeholder="${isBn ? 'যেমন: দোকানের কেনাকাটা ও ভাংতির জন্য ব্যাংক থেকে উত্তোলন' : 'e.g. Cash withdrawn for daily float and purchase'}" />
          </div>

        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? 'বাতিল' : 'Cancel'}</button>
          <button type="submit" class="btn btn-primary" style="background:#ef4444; border-color:#ef4444;">${isBn ? 'উত্তোলন নিশ্চিত করুন' : 'Confirm Withdrawal'}</button>
        </div>
      </form>
    `;

    window.App.openModal(htmlStr);
  };

  window.App.saveBankWithdraw = async function(event) {
    event.preventDefault();
    const formEl = event.target;
    if (formEl._submitting) return;
    formEl._submitting = true;
    const submitBtn = formEl.querySelector('button[type="submit"]');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.style.opacity = '0.7'; }
    try {
      const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
      const isBn = (lang === "bn");
      const accountId = document.getElementById("wdBankAcc")?.value;
      const amount = roundMoney(parseFloat(document.getElementById("wdAmount")?.value || 0) || 0);
      const dateInput = document.getElementById("wdDate")?.value;
      const isoTimestamp = dateInput ? new Date(dateInput).toISOString() : new Date().toISOString();
      const destination = document.getElementById("wdDestination")?.value || "Cash Drawer";
      const chequeNo = document.getElementById("wdChequeNo")?.value.trim() || "";
      const description = document.getElementById("wdDescription")?.value.trim() || (isBn ? "ব্যাংক থেকে উত্তোলন" : "Bank Withdrawal");

      if (!accountId || amount <= 0) {
        showToast(isBn ? "সঠিক পরিমাণ টাকা উল্লেখ করুন" : "Please enter a valid withdrawal amount", "warning");
        return;
      }

      const account = await dbGet("bankAccounts", accountId);
      if (!account) {
        showToast(isBn ? "অ্যাকাউন্ট পাওয়া যায়নি" : "Account not found", "danger");
        return;
      }

      if ((parseFloat(account.currentBalance || 0)) < amount) {
        const okOverdraft = await App.confirmAction({
          title: isBn ? "অপর্যাপ্ত ব্যাংক ব্যালেন্স সতর্কতা" : "Insufficient Bank Balance Warning",
          message: isBn ? `এই অ্যাকাউন্টে বর্তমান ব্যালেন্স (${formatMoney(account.currentBalance || 0)}) উত্তোলনের পরিমাণের (${formatMoney(amount)}) চেয়ে কম!` : `Current account balance (${formatMoney(account.currentBalance || 0)}) is less than withdrawal amount (${formatMoney(amount)})!`,
          details: isBn ? "আপনি কি ওভারড্রাফট (ঋণাত্মক ব্যালেন্স) হিসেবে এই উত্তোলনটি সম্পন্ন করতে চান?" : "Do you still want to proceed with this withdrawal?",
          confirmText: isBn ? "হ্যাঁ, উত্তোলন করুন" : "Yes, Withdraw",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: true,
          icon: "⚠️"
        });
        if (!okOverdraft) return;
      }

      account.currentBalance = roundMoney((parseFloat(account.currentBalance || 0)) - amount);
      await dbPut("bankAccounts", account);

      const tx = {
        id: "BT-" + Date.now(),
        accountId,
        bankName: account.bankName,
        type: "Withdraw",
        amount,
        destination,
        chequeNo: chequeNo || ("WD-" + Date.now().toString().slice(-4)),
        refNo: "WD-" + (isoTimestamp.split("T")[0]),
        date: isoTimestamp,
        description,
        runningBalance: account.currentBalance,
        createdAt: isoTimestamp
      };
      await dbPut("bankTransactions", tx);
      await logAudit("Bank Withdrawal", tx.id, "Withdrawn " + amount + " from " + account.bankName + " to " + destination);

      showToast(isBn ? ("৳" + amount + "সফলভাবে উত্তোলন করা হয়েছে") : ("৳" + amount + "withdrawn successfully"), "success");
      window.App.closeModal();

      if (window.App.currentView === "bank_ledger" || window.App.currentView === "banking") {
        renderBankLedger(document.getElementById("viewContainer"));
      } else if (window.App.currentView === "cash_closing") {
        renderCashClosing(document.getElementById("viewContainer"));
      }
    } finally {
      formEl._submitting = false;
      if (submitBtn) { submitBtn.disabled = false; submitBtn.style.opacity = '1'; }
    }
  };

  window.App.openBankTransferModal = async function(defaultFromAccountId = null) {
    const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
    const isBn = (lang === "bn");
    const accounts = (await dbGetAll("bankAccounts")) || [];
    if (accounts.length < 2) {
      showToast(
        isBn
          ? "অ্যাকাউন্ট ট্রান্সফারের জন্য কমপক্ষে ২টি ব্যাংক বা মোবাইল ব্যাংকিং অ্যাকাউন্ট প্রয়োজন"
          : "At least 2 Bank or MFS accounts are required for Account-to-Account Transfer",
        "warning"
      );
      return;
    }

    const fromId = defaultFromAccountId || accounts[0].id;
    const defaultToAcc = accounts.find(a => String(a.id) !== String(fromId)) || accounts[1] || accounts[0];
    const toId = defaultToAcc ? defaultToAcc.id : "";
    const todayDtStr = formatLocalDateTimeInput(new Date());

    const htmlStr = `
      <div class="modal-header">
        <h3 class="modal-title">
          <span>🔄</span>
          <span>${isBn ? "ব্যাংক ও মোবাইল ব্যাংকিং আন্তঃট্রান্সফার (A/C to A/C)" : "Account-to-Account Transfer (Bank ↔ MFS)"}</span>
        </h3>
        <button class="modal-close" onclick="App.closeModal()">×</button>
      </div>
      <form onsubmit="App.saveBankTransfer(event)">
        <div class="modal-body" style="display:flex; flex-direction:column; gap:12px;">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:8px; padding:8px 12px; font-size:11.5px; color:var(--text-muted);">
            💡 ${isBn
              ? "কোনো চার্জ ছাড়াই সমপরিমাণ টাকা উৎস অ্যাকাউন্ট থেকে কমে গন্তব্য অ্যাকাউন্টে সরাসরি জমা হবে।"
              : "Direct equal-amount transfer with zero fee: deducts from source account and credits destination account."}
          </div>

          <!-- Source Account (From) -->
          <div style="border:1px solid rgba(239,68,68,0.3); background:rgba(239,68,68,0.03); padding:10px; border-radius:10px;">
            <div style="font-size:11.5px; font-weight:700; color:var(--danger); margin-bottom:6px;">
              📤 ${isBn ? "উৎস অ্যাকাউন্ট (যেখান থেকে টাকা কাটবে / From Account)" : "From Account (Source)"} *
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <div style="flex:1; min-width:110px;">
                <select id="trfFromType" class="form-control" style="height:36px; font-size:12px;" onchange="App.updateBankDropdown('trfFromType', 'trfFromAcc')">
                  <option value="All">${isBn ? "সকল ধরন" : "All Types"}</option>
                  <option value="Bank">${isBn ? "ব্যাংক (Bank)" : "Bank"}</option>
                  <option value="MFS">${isBn ? "মোবাইল ব্যাংকিং (MFS)" : "MFS"}</option>
                  <option value="Card">${isBn ? "কার্ড (Card)" : "Card"}</option>
                </select>
              </div>
              <div style="flex:2.2; min-width:180px;">
                <select id="trfFromAcc" class="form-control" style="font-weight:700; height:36px;" required>
                  ${window.App.getFilteredAccountsHtml(accounts, "All", fromId)}
                </select>
              </div>
            </div>
          </div>

          <!-- Destination Account (To) -->
          <div style="border:1px solid rgba(16,185,129,0.3); background:rgba(16,185,129,0.03); padding:10px; border-radius:10px;">
            <div style="font-size:11.5px; font-weight:700; color:var(--success); margin-bottom:6px;">
              📥 ${isBn ? "গন্তব্য অ্যাকাউন্ট (যেখানে টাকা জমা হবে / To Account)" : "To Account (Destination)"} *
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <div style="flex:1; min-width:110px;">
                <select id="trfToType" class="form-control" style="height:36px; font-size:12px;" onchange="App.updateBankDropdown('trfToType', 'trfToAcc')">
                  <option value="All">${isBn ? "সকল ধরন" : "All Types"}</option>
                  <option value="Bank">${isBn ? "ব্যাংক (Bank)" : "Bank"}</option>
                  <option value="MFS">${isBn ? "মোবাইল ব্যাংকিং (MFS)" : "MFS"}</option>
                  <option value="Card">${isBn ? "কার্ড (Card)" : "Card"}</option>
                </select>
              </div>
              <div style="flex:2.2; min-width:180px;">
                <select id="trfToAcc" class="form-control" style="font-weight:700; height:36px;" required>
                  ${window.App.getFilteredAccountsHtml(accounts, "All", toId)}
                </select>
              </div>
            </div>
          </div>

          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <div style="flex:1.2; min-width:150px;">
              <label class="form-label">${isBn ? "ট্রান্সফারের পরিমাণ (৳):" : "Transfer Amount (৳):"} *</label>
              <input type="number" min="1" step="any" id="trfAmount" class="form-control" required placeholder="0.00" style="font-size:16px; font-weight:700; color:var(--primary); font-family:monospace;" />
            </div>
            <div style="flex:1; min-width:160px;">
              <label class="form-label">${isBn ? "তারিখ ও সময়:" : "Date & Time:"} *</label>
              <input type="datetime-local" id="trfDate" class="form-control" value="${todayDtStr}" required />
            </div>
          </div>

          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <div style="flex:1; min-width:140px;">
              <label class="form-label">${isBn ? "ট্রানজেকশন আইডি / রেফারেন্স নং:" : "TrxID / Reference No:"}</label>
              <input type="text" id="trfRefNo" class="form-control" placeholder="${isBn ? 'যেমন: TRX-984512' : 'e.g. TRX-984512'}" />
            </div>
            <div style="flex:1.4; min-width:160px;">
              <label class="form-label">${isBn ? "বিবরণ বা নোট (ঐচ্ছিক):" : "Notes / Remarks (Optional):"}</label>
              <input type="text" id="trfDescription" class="form-control" placeholder="${isBn ? 'যেমন: ব্যাংক থেকে বিকাশে ফান্ড ট্রান্সফার' : 'e.g. Fund transfer from Bank to bKash'}" />
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
          <button type="submit" class="btn btn-primary" style="font-weight:700;">
            🔄 ${isBn ? "ট্রান্সফার সম্পন্ন করুন" : "Confirm Transfer"}
          </button>
        </div>
      </form>
    `;

    window.App.openModal(htmlStr);
  };

  window.App.saveBankTransfer = async function(event) {
    event.preventDefault();
    const formEl = event.target;
    if (formEl._submitting) return;
    formEl._submitting = true;
    const submitBtn = formEl.querySelector('button[type="submit"]');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.style.opacity = "0.7"; }
    try {
      const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
      const isBn = (lang === "bn");
      const fromAccId = document.getElementById("trfFromAcc")?.value;
      const toAccId = document.getElementById("trfToAcc")?.value;
      const amount = roundMoney(parseFloat(document.getElementById("trfAmount")?.value || 0) || 0);
      const dateInput = document.getElementById("trfDate")?.value;
      const isoTimestamp = dateInput ? new Date(dateInput).toISOString() : new Date().toISOString();
      const userRef = (document.getElementById("trfRefNo")?.value || "").trim();
      const userNotes = (document.getElementById("trfDescription")?.value || "").trim();

      if (!fromAccId || !toAccId) {
        showToast(isBn ? "উৎস এবং গন্তব্য উভয় অ্যাকাউন্ট নির্বাচন করুন" : "Please select both source and destination accounts", "warning");
        return;
      }
      if (String(fromAccId) === String(toAccId)) {
        showToast(isBn ? "উৎস এবং গন্তব্য অ্যাকাউন্ট একই হতে পারবে না" : "Source and destination accounts cannot be the same", "warning");
        return;
      }
      if (amount <= 0) {
        showToast(isBn ? "সঠিক ট্রান্সফার পরিমাণ উল্লেখ করুন" : "Please enter a valid transfer amount", "warning");
        return;
      }

      const [fromAcc, toAcc] = await Promise.all([
        dbGet("bankAccounts", fromAccId),
        dbGet("bankAccounts", toAccId)
      ]);
      if (!fromAcc || !toAcc) {
        showToast(isBn ? "অ্যাকাউন্ট পাওয়া যায়নি" : "Account not found", "danger");
        return;
      }

      const fromCurBal = parseFloat(fromAcc.currentBalance || 0);
      if (fromCurBal < amount) {
        const okOverdraft = await App.confirmAction({
          title: isBn ? "অপর্যাপ্ত ব্যালেন্স সতর্কতা" : "Insufficient Balance Warning",
          message: isBn
            ? `${fromAcc.bankName}-এ বর্তমান ব্যালেন্স (${formatMoney(fromCurBal)}) ট্রান্সফারের পরিমাণের (${formatMoney(amount)}) চেয়ে কম!`
            : `Current balance in ${fromAcc.bankName} (${formatMoney(fromCurBal)}) is less than transfer amount (${formatMoney(amount)})!`,
          details: isBn
            ? "আপনি কি তবুও এই আন্তঃট্রান্সফারটি সম্পন্ন করতে চান?"
            : "Do you still want to proceed with this transfer?",
          confirmText: isBn ? "হ্যাঁ, ট্রান্সফার করুন" : "Yes, Transfer",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: true,
          icon: "⚠️"
        });
        if (!okOverdraft) return;
      }

      const nowMs = Date.now();
      const trfGroupId = "TRF-" + nowMs;
      const outTxId = "BT-TRF-OUT-" + nowMs;
      const inTxId = "BT-TRF-IN-" + (nowMs + 1);
      const refCode = userRef || ("TRF-" + nowMs.toString().slice(-5));

      fromAcc.currentBalance = roundMoney(fromCurBal - amount);
      toAcc.currentBalance = roundMoney((parseFloat(toAcc.currentBalance || 0)) + amount);

      await dbPut("bankAccounts", fromAcc);
      await dbPut("bankAccounts", toAcc);

      const outDesc = userNotes
        ? `${isBn ? "ট্রান্সফার প্রদান" : "Transfer to"} → ${toAcc.bankName} (${userNotes})`
        : `${isBn ? "অ্যাকাউন্ট ট্রান্সফার প্রদান" : "Account Transfer to"} → ${toAcc.bankName}`;
      const inDesc = userNotes
        ? `${isBn ? "ট্রান্সফার গ্রহণ" : "Transfer from"} ← ${fromAcc.bankName} (${userNotes})`
        : `${isBn ? "অ্যাকাউন্ট ট্রান্সফার গ্রহণ" : "Account Transfer from"} ← ${fromAcc.bankName}`;

      const outTx = {
        id: outTxId,
        accountId: fromAcc.id,
        bankName: fromAcc.bankName,
        type: "Withdraw",
        isTransfer: true,
        transferDirection: "out",
        transferGroupId: trfGroupId,
        linkedTxId: inTxId,
        counterAccountId: toAcc.id,
        counterBankName: toAcc.bankName,
        amount,
        destination: `Account Transfer: ${toAcc.bankName}`,
        chequeNo: refCode,
        refNo: refCode,
        date: isoTimestamp,
        description: outDesc,
        runningBalance: fromAcc.currentBalance,
        createdAt: isoTimestamp
      };

      const inTx = {
        id: inTxId,
        accountId: toAcc.id,
        bankName: toAcc.bankName,
        type: "Deposit",
        isTransfer: true,
        transferDirection: "in",
        transferGroupId: trfGroupId,
        linkedTxId: outTxId,
        counterAccountId: fromAcc.id,
        counterBankName: fromAcc.bankName,
        amount,
        source: `Account Transfer: ${fromAcc.bankName}`,
        chequeNo: refCode,
        refNo: refCode,
        date: isoTimestamp,
        description: inDesc,
        runningBalance: toAcc.currentBalance,
        createdAt: isoTimestamp
      };

      await dbPut("bankTransactions", outTx);
      await dbPut("bankTransactions", inTx);
      await logAudit("Bank/MFS Transfer", trfGroupId, `Transferred ৳${amount} from ${fromAcc.bankName} to ${toAcc.bankName}`);

      showToast(
        isBn
          ? `🔄 ${fromAcc.bankName} হতে ${toAcc.bankName}-এ ${formatMoney(amount)} সফলভাবে ট্রান্সফার হয়েছে!`
          : `🔄 Transferred ${formatMoney(amount)} from ${fromAcc.bankName} to ${toAcc.bankName}!`,
        "success"
      );
      window.App.closeModal();

      if (window.App.currentView === "bank_ledger" || window.App.currentView === "banking") {
        renderBankLedger(document.getElementById("viewContainer"));
      } else if (window.App.currentView === "cash_closing") {
        renderCashClosing(document.getElementById("viewContainer"));
      }
    } finally {
      formEl._submitting = false;
      if (submitBtn) { submitBtn.disabled = false; submitBtn.style.opacity = "1"; }
    }
  };

  window.App.deleteBankTransaction = async function(txId) {
    const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
    const isBn = (lang === "bn");
    const tx = await dbGet("bankTransactions", txId);
    if (!tx) return showToast(isBn ? "ব্যাংক লেনদেন রেকর্ড পাওয়া যায়নি" : "Bank transaction not found", "warning");

    const amountStr = formatMoney(tx.amount || 0);
    const isTrf = Boolean(tx.isTransfer || String(tx.id || "").startsWith("BT-TRF-"));
    const typeLabel = isTrf
      ? (isBn ? "আন্তঃঅ্যাকাউন্ট ট্রান্সফার" : "Account Transfer")
      : (tx.type === "Deposit" ? (isBn ? "জমা" : "Deposit") : (isBn ? "উত্তোলন" : "Withdraw"));
    const bankDesc = tx.description || tx.destination || tx.source || (isBn ? "ব্যাংক লেনদেন" : "Transaction");

    // Check if this transaction is linked to a paired Account-to-Account Transfer
    const linkedTransferTx = tx.linkedTxId ? await dbGet("bankTransactions", tx.linkedTxId) : null;

    // Check if this transaction is linked to a VAT payment / Treasury challan
    const allVat = await dbGetAll("vat_ledger");
    const linkedVat = allVat.find(v => 
      (v.bankTxId && v.bankTxId === txId) ||
      (tx.vatEntryId && v.id === tx.vatEntryId) ||
      (v.type === "payment" && v.challanNo && (tx.chequeNo === v.challanNo || tx.refNo === "VAT-" + v.challanNo || (tx.refNo && tx.refNo.includes(v.challanNo))))
    );

    let detailsMsg = isBn 
      ? `বিবরণ: ${bankDesc} • সংশ্লিষ্ট ব্যাংক অ্যাকাউন্টের ব্যালেন্স ও রোকড় খতিয়ান স্বয়ংক্রিয়ভাবে পুনরায় সমন্বয় করা হবে।` 
      : `Details: ${bankDesc} • The account balance and cash flow will be automatically re-adjusted.`;

    if (linkedTransferTx) {
      detailsMsg += isBn
        ? `\n\n🔄 এটি একটি আন্তঃঅ্যাকাউন্ট ট্রান্সফার। এটি মুছে ফেললে উভয় অ্যাকাউন্টের (${tx.bankName || ''} এবং ${linkedTransferTx.bankName || ''}) ব্যালেন্সই পূর্বাবস্থায় ফিরে যাবে।`
        : `\n\n🔄 This is a paired Account-to-Account transfer. Deleting it will reverse the balances of both ${tx.bankName || ''} and ${linkedTransferTx.bankName || ''}.`;
    }

    if (linkedVat) {
      detailsMsg += isBn
        ? `\n\n🏛️ এটি সরকারি ভ্যাট চালানের (${linkedVat.challanNo ? 'চালান #' + linkedVat.challanNo : 'ভ্যাট জমা'}) সাথে সংযুক্ত। এই ব্যাংক লেনদেন মুছলে ভ্যাট লেজার থেকেও উক্ত চালানটি স্বয়ংক্রিয়ভাবে মুছে যাবে এবং সিংক্রোনাইজ হবে।`
        : `\n\n🏛️ This transaction is linked to VAT Treasury Challan (${linkedVat.challanNo ? '#' + linkedVat.challanNo : 'VAT Deposit'}). Deleting this will also remove the VAT challan from VAT Ledger for full synchronization.`;
    }

    const ok = await App.confirmAction({
      title: isBn ? "ব্যাংক লেনদেন মুছে ফেলার নিশ্চয়তা" : "Delete Bank Transaction Confirmation",
      message: isBn ? `আপনি কি নিশ্চিতভাবে এই ${typeLabel} লেনদেনটি (${amountStr}) মুছে ফেলতে চান?` : `Are you sure you want to delete this ${typeLabel} transaction (${amountStr})?`,
      details: detailsMsg,
      confirmText: isBn ? "🗑️ লেনদেন মুছুন" : "Delete Transaction",
      cancelText: isBn ? "বাতিল" : "Cancel",
      danger: true,
      icon: "🏦"
    });
    if (!ok) return;

    if (tx.accountId) {
      const account = await dbGet("bankAccounts", tx.accountId);
      if (account) {
        if (tx.type === "Deposit") {
          account.currentBalance = roundMoney((parseFloat(account.currentBalance || 0)) - (parseFloat(tx.amount || 0)));
        } else if (tx.type === "Withdraw" || tx.type === "Withdrawal") {
          account.currentBalance = roundMoney((parseFloat(account.currentBalance || 0)) + (parseFloat(tx.amount || 0)));
        }
        await dbPut("bankAccounts", account);
      }
    }

    // Reverse paired transfer transaction & its account balance if present
    if (linkedTransferTx) {
      if (linkedTransferTx.accountId) {
        const counterAcc = await dbGet("bankAccounts", linkedTransferTx.accountId);
        if (counterAcc) {
          if (linkedTransferTx.type === "Deposit") {
            counterAcc.currentBalance = roundMoney((parseFloat(counterAcc.currentBalance || 0)) - (parseFloat(linkedTransferTx.amount || 0)));
          } else if (linkedTransferTx.type === "Withdraw" || linkedTransferTx.type === "Withdrawal") {
            counterAcc.currentBalance = roundMoney((parseFloat(counterAcc.currentBalance || 0)) + (parseFloat(linkedTransferTx.amount || 0)));
          }
          await dbPut("bankAccounts", counterAcc);
        }
      }
      await App.moveToRecycleBin("bankTransactions", linkedTransferTx, {
        itemType: "bank_transaction",
        title: `${isBn ? "ট্রান্সফার জুটি: " : "Paired Transfer: "}${formatMoney(linkedTransferTx.amount || 0)}`,
        summary: `তারিখ: ${formatDate(linkedTransferTx.date || linkedTransferTx.createdAt)} • অ্যাকাউন্ট: ${linkedTransferTx.bankName || linkedTransferTx.accountId || ''}`
      });
    }

    // Move linked VAT challan to recycle bin if present
    if (linkedVat) {
      await App.moveToRecycleBin("vat_ledger", linkedVat, {
        itemType: "vat_ledger",
        title: `ভ্যাট চালান #${linkedVat.challanNo || linkedVat.id}`,
        summary: `পরিমাণ: ${formatMoney(linkedVat.taxAmount || 0)}`
      });
      await logAudit("VAT Deposit Synced Delete", linkedVat.id, `Moved VAT challan #${linkedVat.challanNo} to Recycle Bin as linked bank transaction ${txId} was deleted`);
    }

    await App.moveToRecycleBin("bankTransactions", tx, {
      itemType: "bank_transaction",
      title: `${isBn ? (tx.type === 'Deposit' ? 'ব্যাংক জমা: ' : 'ব্যাংক উত্তোলন: ') : (tx.type + ': ')}${formatMoney(tx.amount || 0)}`,
      summary: `তারিখ: ${formatDate(tx.date || tx.createdAt)} • অ্যাকাউন্ট: ${tx.accountId || ''}`
    });
    await logAudit("Bank Transaction Deleted", txId, `Moved ${tx.type} ৳${tx.amount} to Recycle Bin and re-adjusted balance`);

    showToast(isBn 
      ? (linkedVat ? "ব্যাংক লেনদেন ও ভ্যাট চালান রিসাইকেল বিনে পাঠানো হয়েছে এবং ব্যালেন্স সমন্বয় করা হয়েছে" : "ব্যাংক লেনদেন রিসাইকেল বিনে পাঠানো হয়েছে (৩০ দিন সংরক্ষিত থাকবে)!") 
      : (linkedVat ? "Bank transaction & linked VAT challan moved to Recycle Bin" : "Transaction moved to Recycle Bin"), "info");

    if (window.App.currentView === "bank_ledger" || window.App.currentView === "banking") {
      renderBankLedger(document.getElementById("viewContainer"));
    } else if (window.App.currentView === "cash_ledger" && typeof renderCashLedger === "function") {
      renderCashLedger(document.getElementById("viewContainer"));
    } else if (window.App.currentView === "vat_ledger" && typeof window.App.renderVatLedger === "function") {
      window.App.renderVatLedger();
    } else if (window.App.currentView === "cash_closing" && typeof renderCashClosing === "function") {
      renderCashClosing(document.getElementById("viewContainer"));
    } else if (window.App.currentView === "dashboard" && typeof renderDashboard === "function") {
      renderDashboard(document.getElementById("viewContainer"));
    }
  };

  window.App.openBankStatementPrintPreview = async function(accountId = "all") {
    const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
    const isBn = (lang === "bn");
    const [accounts, transactions] = await Promise.all([
      dbGetAll("bankAccounts"),
      dbGetAll("bankTransactions")
    ]);

    const selAcc = accountId === "all" ? (window.App._bankFilterAccount || "all") : accountId;
    const targetAccount = accounts.find(a => a.id === selAcc);
    
    let txList = transactions;
    if (selAcc !== "all") {
      txList = txList.filter(t => t.accountId === selAcc);
    }
    txList.sort((a, b) => new Date(a.date || a.createdAt) - new Date(b.date || b.createdAt));

    const totalDep = txList.filter(t => t.type === "Deposit").reduce((s, t) => s + (parseFloat(t.amount || 0)), 0);
    const totalWd = txList.filter(t => t.type === "Withdraw" || t.type === "Withdrawal").reduce((s, t) => s + (parseFloat(t.amount || 0)), 0);
    const currentNet = targetAccount ? (targetAccount.currentBalance || 0) : accounts.reduce((s, a) => s + (a.currentBalance || 0), 0);

    const shopName = window.App.settings?.shopName || (isBn ? "মেসার্স জেনারেল স্টোর" : "General Store");
    const shopAddr = window.App.settings?.address || window.App.settings?.shopAddress || "";
    const shopPhone = window.App.settings?.phone || window.App.settings?.shopPhone || "";

    window.App.openPrintPreviewModal({
      title: "🏦 " + (isBn ? "ব্যাংক স্টেটমেন্ট খতিয়ান প্রিভিউ" : "Bank Statement Preview"),
      docTitle: "Bank Statement - " + (targetAccount ? targetAccount.bankName : 'All Accounts'),
      defaultFormat: "a4",
      options: { showLogo: true, showSignatures: true },
      renderHtml: (format, opts) => {
        const isBn = (opts?.printLanguage || window.App?.printPreviewState?.options?.printLanguage || window.App?.currentLang || "en") === "bn";
        return `
          <div style="font-family:'Segoe UI', Roboto, sans-serif; padding:10px; color:#000;">
            <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:12px; margin-bottom:14px;">
              <h1 style="margin:0; font-size:22px; font-weight:700;">${shopName}</h1>
              <div style="font-size:12px; color:#444;">${shopAddr} ${shopPhone ? ' | ফোন: ' + shopPhone : ''}</div>
              <h2 style="margin:8px 0 0; font-size:16px; font-weight:700; text-transform:uppercase; letter-spacing:0.5px;">
                ${isBn ? "ব্যাংক অ্যাকাউন্ট লেনদেন খতিয়ান" : "Bank Statement & Ledger"}
              </h2>
              <div style="font-size:12px; color:#333; margin-top:2px;">
                ${targetAccount ? (targetAccount.bankName + ' | A/C: ' + targetAccount.accountNumber + (targetAccount.branch ? ' (' + targetAccount.branch + ')' : '')) : (isBn ? 'সকল ব্যাংক অ্যাকাউন্ট সমন্বিত স্টেটমেন্ট' : 'Consolidated All Bank Accounts Statement')}
              </div>
            </div>

            <!-- Statement Summary Bar -->
            <div style="display:flex; justify-content:space-between; background:#f8fafc; border:1px solid #cbd5e1; border-radius:6px; padding:10px 14px; margin-bottom:16px; font-size:12.5px;">
              <div><strong>${isBn ? "মোট জমা:" : "Total Deposits:"}</strong> <span style="color:#16a34a; font-weight:700;">+${formatMoney(totalDep)}</span></div>
              <div><strong>${isBn ? "মোট উত্তোলন:" : "Total Withdrawals:"}</strong> <span style="color:#dc2626; font-weight:700;">-${formatMoney(totalWd)}</span></div>
              <div><strong>${isBn ? "বর্তমান ব্যালেন্স:" : "Current Balance:"}</strong> <span style="color:var(--primary); font-weight:700;">${formatMoney(currentNet)}</span></div>
            </div>

            <table style="width:100%; border-collapse:collapse; font-size:12px; margin-bottom:24px;">
              <thead>
                <tr style="background:#f1f5f9; border-top:1px solid #000; border-bottom:1px solid #000;">
                  <th style="padding:6px; text-align:left;">${isBn ? "তারিখ" : "Date"}</th>
                  <th style="padding:6px; text-align:left;">${isBn ? "ব্যাংক / ওয়ালেট" : "Bank / Account"}</th>
                  <th style="padding:6px; text-align:left;">${isBn ? "চেক / ভাউচার" : "Cheque/Ref"}</th>
                  <th style="padding:6px; text-align:left;">${isBn ? "উৎস / বিবরণ" : "Description"}</th>
                  <th style="padding:6px; text-align:right;">${isBn ? "জমা (+)" : "Deposit (+)"}</th>
                  <th style="padding:6px; text-align:right;">${isBn ? "উত্তোলন (-)" : "Withdraw (-)"}</th>
                  <th style="padding:6px; text-align:right;">${isBn ? "ব্যালেন্স" : "Balance"}</th>
                </tr>
              </thead>
              <tbody>
                ${txList.map(t => {
                  const acc = accounts.find(a => a.id === t.accountId);
                  const isD = t.type === "Deposit";
                  return `
                    <tr style="border-bottom:1px solid #e2e8f0;">
                      <td style="padding:6px;">${t.date || (t.createdAt ? t.createdAt.split('T')[0] : '-')}</td>
                      <td style="padding:6px; font-weight:600;">${escapeHtml(acc ? acc.bankName : (t.bankName || 'Bank'))}</td>
                      <td style="padding:6px; font-family:monospace;">${escapeHtml(t.chequeNo || t.refNo || '-')}</td>
                      <td style="padding:6px;">${escapeHtml(t.description || '-')} ${t.source ? '(' + escapeHtml(t.source) + ')' : ''}</td>
                      <td style="padding:6px; text-align:right; font-weight:700; color:#16a34a;">${isD ? '+' + formatMoney(t.amount) : '-'}</td>
                      <td style="padding:6px; text-align:right; font-weight:700; color:#dc2626;">${!isD ? '-' + formatMoney(t.amount) : '-'}</td>
                      <td style="padding:6px; text-align:right; font-weight:700;">${formatMoney(t.runningBalance || 0)}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>

            ${opts.showSignatures ? `
              <div style="display:flex; justify-content:space-between; margin-top:40px; padding-top:10px;">
                <div style="text-align:center; width:160px; border-top:1px dashed #000; font-size:12px; padding-top:4px;">
                  ${isBn ? "অ্যাকাউন্ট্যান্ট / ক্যাশিয়ার" : "Accountant / Cashier"}
                </div>
                <div style="text-align:center; width:160px; border-top:1px dashed #000; font-size:12px; padding-top:4px;">
                  ${isBn ? "ম্যানেজার / স্বত্বাধিকারী" : "Authorized Signature"}
                </div>
              </div>
            ` : ''}
          </div>
        `;
      }
    });
  };

  window.App.openBankTransactionVoucher = async function(txId) {
    const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
    const isBn = (lang === "bn");
    const tx = await dbGet("bankTransactions", txId);
    if (!tx) return;
    const account = await dbGet("bankAccounts", tx.accountId);

    const shopName = window.App.settings?.shopName || (isBn ? "মেসার্স জেনারেল স্টোর" : "General Store");
    const shopAddr = window.App.settings?.address || window.App.settings?.shopAddress || "";

    window.App.openPrintPreviewModal({
      title: "📄 " + (isBn ? "ব্যাংক ভাউচার স্লিপ" : "Bank Voucher Slip"),
      docTitle: "Bank Voucher - " + (tx.chequeNo || tx.id),
      defaultFormat: "thermal-80",
      options: { showLogo: true, showSignatures: true },
      renderHtml: (format, opts) => {
        const isBn = (opts?.printLanguage || window.App?.printPreviewState?.options?.printLanguage || window.App?.currentLang || "en") === "bn";
        return `
          <div style="font-family:'Segoe UI', monospace, sans-serif; font-size:12px; color:#000; padding:8px;">
            <div style="text-align:center; border-bottom:1px dashed #000; padding-bottom:8px; margin-bottom:8px;">
              <h2 style="margin:0; font-size:16px; font-weight:700;">${shopName}</h2>
              <div style="font-size:11px;">${shopAddr}</div>
              <div style="font-weight:700; margin-top:4px; font-size:13px; text-transform:uppercase;">
                ${tx.type === 'Deposit' ? (isBn ? '📥 ব্যাংক জমা ভাউচার' : 'Bank Deposit Slip') : (isBn ? '📤 ব্যাংক উত্তোলন ভাউচার' : 'Bank Withdrawal Voucher')}
              </div>
            </div>

            <div style="line-height:1.6; margin-bottom:10px;">
              <div><strong>${isBn ? "তারিখ:" : "Date:"}</strong> ${tx.date || tx.createdAt?.split('T')[0]}</div>
              <div><strong>${isBn ? "ভাউচার / চেক নং:" : "Voucher/Cheque No:"}</strong> ${tx.chequeNo || tx.refNo || '-'}</div>
              <div><strong>${isBn ? "ব্যাংক:" : "Bank:"}</strong> ${account ? account.bankName : (tx.bankName || 'Bank')}</div>
              <div><strong>${isBn ? "অ্যাকাউন্ট নং:" : "A/C No:"}</strong> ${account ? account.accountNumber : '-'}</div>
              <div><strong>${isBn ? "উৎস / গন্তব্য:" : "Source / Dest:"}</strong> ${tx.source || tx.destination || '-'}</div>
              <div><strong>${isBn ? "বিবরণ:" : "Remarks:"}</strong> ${tx.description || '-'}</div>
            </div>

            <div style="border-top:1px dashed #000; border-bottom:1px dashed #000; padding:8px 0; margin:8px 0; display:flex; justify-content:space-between; font-size:14px; font-weight:700;">
              <span>${isBn ? "লেনদেনের পরিমাণ:" : "Amount:"}</span>
              <span style="color:${tx.type === 'Deposit' ? '#16a34a' : '#dc2626'};">৳ ${formatMoney(tx.amount || 0)}</span>
            </div>

            <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:700; margin-bottom:16px;">
              <span>${isBn ? "নতুন ব্যাংক ব্যালেন্স:" : "New Bank Balance:"}</span>
              <span>${formatMoney(tx.runningBalance || (account ? account.currentBalance : tx.amount))}</span>
            </div>

            <div style="display:flex; justify-content:space-between; margin-top:24px; padding-top:8px;">
              <div style="text-align:center; width:45%; border-top:1px dashed #000; font-size:11px; padding-top:2px;">
                ${isBn ? "ক্যাশিয়ার / কর্মকর্তা" : "Cashier"}
              </div>
              <div style="text-align:center; width:45%; border-top:1px dashed #000; font-size:11px; padding-top:2px;">
                ${isBn ? "গ্রহীতা / জমা প্রদানকারী" : "Received / Deposited"}
              </div>
            </div>
          </div>
        `;
      }
    });
  };

  window.App.shareBankStatementWhatsApp = async function() {
    const lang = (typeof getAppLang === "function" ? getAppLang() : (window.App?.currentLang || "en"));
    const isBn = (lang === "bn");
    const [accounts, transactions] = await Promise.all([
      dbGetAll("bankAccounts"),
      dbGetAll("bankTransactions")
    ]);
    const totalBalance = accounts.reduce((s, a) => s + (a.currentBalance || 0), 0);
    const todayStr = formatDateToYMD(new Date());

    let msg = "*🏦 " + (window.App.settings?.shopName || 'স্মার্ট শপ') + " - ব্যাংক স্টেটমেন্ট সারসংক্ষেপ*" + "\n";
    msg += "📅 তারিখ: " + todayStr + "\n";
    msg += "💰 মোট ব্যাংক ব্যালেন্স: " + formatMoney(totalBalance) + "\n\n";
    msg += "*অ্যাকাউন্ট অনুযায়ী ব্যালেন্স:*\n";
    accounts.forEach(a => {
      msg += "• " + a.bankName + " (" + a.accountNumber + "): " + formatMoney(a.currentBalance || 0) + "\n";
    });
    msg += "\n_সফটওয়্যার থেকে স্বয়ংক্রিয়ভাবে প্রেরিত।_";

    const url = "https://wa.me/?text=" + encodeURIComponent(msg);
    window.safeOpenExternal(url);
  };


  window.App.viewItemsPerPage = window.App.viewItemsPerPage || {};
  window.App.viewPages = window.App.viewPages || {};
  window.App._paginationCallbacks = window.App._paginationCallbacks || {};

  function getItemsPerPage(viewName) {
    if (!window.App.viewItemsPerPage[viewName]) {
      try {
        const saved = localStorage.getItem("erp_per_page_" + viewName);
        window.App.viewItemsPerPage[viewName] = saved ? parseInt(saved, 10) : 25;
      } catch (e) {
        window.App.viewItemsPerPage[viewName] = 25;
      }
    }
    return window.App.viewItemsPerPage[viewName] || 25;
  }
  window.App.getItemsPerPage = getItemsPerPage;

  function setItemsPerPage(viewName, val) {
    const size = parseInt(val, 10) || 25;
    window.App.viewItemsPerPage[viewName] = size;
    try {
      localStorage.setItem("erp_per_page_" + viewName, size);
    } catch (e) {}
  }
  window.App.setItemsPerPage = setItemsPerPage;

  function getActivePage(viewName) {
    if (!window.App.viewPages[viewName]) {
      window.App.viewPages[viewName] = 1;
    }
    return window.App.viewPages[viewName];
  }
  window.App.getActivePage = getActivePage;

  function setActivePage(viewName, pageNum) {
    window.App.viewPages[viewName] = Math.max(1, parseInt(pageNum, 10) || 1);
  }
  window.App.setActivePage = setActivePage;

  window.App.changePage = function(viewName, pageNum) {
    setActivePage(viewName, pageNum);
    if (window.App._paginationCallbacks && typeof window.App._paginationCallbacks[viewName] === "function") {
      window.App._paginationCallbacks[viewName](pageNum);
    } else {
      window.App.navigate(window.App.currentView);
    }
  };

  window.App.changeItemsPerPage = function(viewName, val) {
    const size = parseInt(val, 10) || 25;
    setItemsPerPage(viewName, size);
    setActivePage(viewName, 1);
    if (window.App._paginationCallbacks && typeof window.App._paginationCallbacks[viewName] === "function") {
      window.App._paginationCallbacks[viewName](1);
    } else {
      window.App.navigate(window.App.currentView);
    }
  };

  function renderPagination(viewName, totalItems) {
    if (!totalItems || totalItems <= 0) return "";
    const itemsPerPage = getItemsPerPage(viewName);
    const currentPage = getActivePage(viewName);
    const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
    const lang = window.App?.currentLang || "en";

    // Item range calculation
    const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, totalItems);

    // Number conversion helper for Bengali
    const toNum = (num) => lang === "bn" ? num.toString().replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[d]) : num;

    let pages = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        pages = [1, 2, 3, "...", totalPages];
      } else if (currentPage >= totalPages - 2) {
        pages = [1, "...", totalPages - 2, totalPages - 1, totalPages];
      } else {
        pages = [1, "...", currentPage, "...", totalPages];
      }
    }

    const prevText = lang === "bn" ? "‹ পূর্ববর্তী" : "‹ Prev";
    const nextText = lang === "bn" ? "পরবর্তী ›" : "Next ›";
    const firstText = "«";
    const lastText = "»";
    const viewText = lang === "bn" ? "প্রতি পেজে:" : "Show:";
    const allText = lang === "bn" ? "সব" : "All";
    const summaryText = lang === "bn" 
      ? `দেখানো হচ্ছে: <strong style="color:var(--primary); font-weight:700;">${toNum(startItem)}-${toNum(endItem)}</strong> / মোট <strong>${toNum(totalItems)}</strong>`
      : `Showing <strong style="color:var(--primary); font-weight:700;">${startItem}-${endItem}</strong> of <strong>${totalItems}</strong>`;

    return `
      <div class="pagination-enhanced-wrapper no-print" style="vertical-align:middle; margin-top:8px; margin-bottom:8px;">
        
        <!-- Top Section: Summary & Items per page -->
        <div class="pagination-top-row" style="display:inline-flex; align-items:center; gap:8px;">
          <!-- Summary Counter -->
          <span style="font-size:12px; color:var(--text-main); font-weight:500; white-space:nowrap; padding-right:4px;">
            ${summaryText}
          </span>

          <div class="pagination-divider" style="width:1px; height:16px; background:var(--border-color);"></div>

          <!-- Items Per Page Dropdown -->
          <div style="display:inline-flex; align-items:center; gap:4px;">
            <span style="font-size:11px; color:var(--text-muted); font-weight:600; white-space:nowrap;">${viewText}</span>
            <select onchange="App.changeItemsPerPage('${viewName}', this.value)" style="background:var(--bg-surface); border:1px solid var(--border-color); color:var(--text-main); font-size:11.5px; font-weight:700; outline:none; cursor:pointer; font-family:monospace; padding:3px 6px; border-radius:6px;">
              <option value="10" ${itemsPerPage === 10 ? "selected" : ""}>10</option>
              <option value="25" ${itemsPerPage === 25 ? "selected" : ""}>25</option>
              <option value="50" ${itemsPerPage === 50 ? "selected" : ""}>50</option>
              <option value="100" ${itemsPerPage === 100 ? "selected" : ""}>100</option>
              <option value="250" ${itemsPerPage === 250 ? "selected" : ""}>250</option>
              <option value="1000000" ${itemsPerPage >= 1000000 ? "selected" : ""}>${allText}</option>
            </select>
          </div>
        </div>

        <div class="pagination-divider" style="width:1px; height:16px; background:var(--border-color);"></div>

        <!-- Navigation Buttons Section -->
        <div class="pagination-nav-row" style="display:inline-flex; align-items:center; gap:3px;">
          <!-- First Page Button -->
          <button type="button" class="btn btn-outline btn-xs" style="padding:2px 7px; font-weight:700; font-size:11.5px; min-width:26px; border-radius:6px;" ${currentPage <= 1 ? "disabled" : ""} onclick="App.changePage('${viewName}', 1)" title="${lang === 'bn' ? 'প্রথম পৃষ্ঠা' : 'First Page'}">
            ${firstText}
          </button>

          <!-- Previous Page Button -->
          <button type="button" class="btn btn-outline btn-xs" style="padding:2px 9px; font-weight:600; font-size:11.5px; border-radius:6px;" ${currentPage <= 1 ? "disabled" : ""} onclick="App.changePage('${viewName}', ${currentPage - 1})">
            ${prevText}
          </button>

          <!-- Page Number Buttons -->
          <div style="display:inline-flex; align-items:center; gap:3px;">
            ${pages.map(p => {
              if (p === "...") {
                return `<span style="padding:0 3px; color:var(--text-muted); font-size:11.5px; font-weight:700;">...</span>`;
              }
              const isActive = p === currentPage;
              return `
                <button type="button" class="btn btn-xs ${isActive ? 'btn-primary' : 'btn-outline'}" style="min-width:26px; height:26px; padding:0 5px; display:inline-flex; align-items:center; justify-content:center; font-weight:700; font-size:11.5px; font-family:monospace; border-radius:6px;" onclick="App.changePage('${viewName}', ${p})">
                  ${toNum(p)}
                </button>
              `;
            }).join("")}
          </div>

          <!-- Next Page Button -->
          <button type="button" class="btn btn-outline btn-xs" style="padding:2px 9px; font-weight:600; font-size:11.5px; border-radius:6px;" ${currentPage >= totalPages ? "disabled" : ""} onclick="App.changePage('${viewName}', ${currentPage + 1})">
            ${nextText}
          </button>

          <!-- Last Page Button -->
          <button type="button" class="btn btn-outline btn-xs" style="padding:2px 7px; font-weight:700; font-size:11.5px; min-width:26px; border-radius:6px;" ${currentPage >= totalPages ? "disabled" : ""} onclick="App.changePage('${viewName}', ${totalPages})" title="${lang === 'bn' ? 'শেষ পৃষ্ঠা' : 'Last Page'}">
            ${lastText}
          </button>

          <!-- Direct Page Jump Dropdown (if totalPages > 3) -->
          ${totalPages > 3 ? `
            <div style="display:inline-flex; align-items:center; gap:4px; margin-left:4px;">
              <span style="font-size:11px; color:var(--text-muted); font-weight:600;">${lang === 'bn' ? 'পেজে যান:' : 'Jump:'}</span>
              <select onchange="App.changePage('${viewName}', parseInt(this.value, 10))" style="background:var(--bg-surface); border:1px solid var(--border-color); color:var(--text-main); font-size:11px; font-weight:700; outline:none; cursor:pointer; font-family:monospace; padding:2px 4px; border-radius:6px;">
                ${Array.from({length: totalPages}, (_, i) => i + 1).map(p => `
                  <option value="${p}" ${p === currentPage ? 'selected' : ''}>${toNum(p)}</option>
                `).join("")}
              </select>
            </div>
          ` : ''}
        </div>

      </div>
    `;
  }
  window.App.renderPagination = renderPagination;

  /**
   * =========================================================================
   * MANDATORY UNIVERSAL PAGINATION ENGINE (Shop Management Pro)
   * -------------------------------------------------------------------------
   * ARCHITECTURAL STANDARD:
   * Any current or future table, report, statement, ledger, or modal in this 
   * application MUST use this exact window.App.paginate() function. Never create
   * ad-hoc, separate, or duplicate pagination systems.
   *
   * Standard Usage:
   *   const { items, paginationHtml } = window.App.paginate(dataList, "my_view_key");
   *   // 1. Loop through `items` to display rows in table/cards
   *   // 2. Put `${paginationHtml}` in the card footer or toolbar
   *   // 3. For modals or subtabs, optionally register:
   *   //    window.App._paginationCallbacks["my_view_key"] = () => myRenderFn();
   * =========================================================================
   */
  window.App.paginate = function(list = [], viewName = "default") {
    const safeList = Array.isArray(list) ? list : [];
    const totalItems = safeList.length;
    const itemsPerPage = getItemsPerPage(viewName);
    const currentPage = getActivePage(viewName);
    const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
    const activePage = (currentPage > totalPages && totalPages > 0) ? totalPages : Math.max(1, currentPage);
    if (activePage !== currentPage) {
      setActivePage(viewName, activePage);
    }
    const items = safeList.slice((activePage - 1) * itemsPerPage, activePage * itemsPerPage);
    const paginationHtml = renderPagination(viewName, totalItems);
    return {
      items,
      pagedItems: items,
      paginatedItems: items,
      totalCount: totalItems,
      totalPages,
      currentPage: activePage,
      itemsPerPage,
      paginationHtml,
      html: paginationHtml
    };
  };

  // Universal IME Composition Tracker for Gboard / Avro Bengali Keyboards
  document.addEventListener("compositionstart", function(e) {
    if (e.target) e.target._isComposing = true;
    if (window.App) window.App._isImeComposing = true;
  }, true);

  document.addEventListener("compositionend", function(e) {
    if (e.target) e.target._isComposing = false;
    if (window.App) window.App._isImeComposing = false;
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) {
      setTimeout(() => {
        e.target.dispatchEvent(new Event("input", { bubbles: true }));
      }, 10);
    }
  }, true);

  window.App.safeSetHtml = function(container, html) {
    if (!container) return;
    const active = document.activeElement;
    if (active && (active._isComposing || window.App._isImeComposing)) {
      // Do NOT replace container while user is composing Bengali letters with Gboard / Avro
      return;
    }
    let activeId = null;
    let activeName = null;
    let activePlaceholder = null;
    let activeValue = null;
    let selStart = null;
    let selEnd = null;

    if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA")) {
      activeId = active.id;
      activeName = active.name;
      activePlaceholder = active.placeholder;
      activeValue = active.value;
      try {
        selStart = active.selectionStart;
        selEnd = active.selectionEnd;
      } catch(e){}
    }

    container.innerHTML = html;
    if (typeof getAppLang === "function" && getAppLang() === "en" && typeof translateDOMTree === "function") {
      try {
        translateDOMTree(container, "en");
      } catch (e) {}
    }
    if (window.App && typeof window.App.enhanceDesktopViewUI === "function") {
      try {
        window.App.enhanceDesktopViewUI(container);
      } catch (e) {}
    }

    if (activeId || activeName || activePlaceholder) {
      const restoreFocus = () => {
        let target = null;
        if (activeId) target = document.getElementById(activeId);
        if (!target && activeName) target = document.querySelector(`[name="${CSS.escape(activeName)}"]`);
        if (!target && activePlaceholder) target = document.querySelector(`input[placeholder="${CSS.escape(activePlaceholder)}"]`);

        if (target) {
          if (activeValue !== null && target.value !== activeValue) {
            target.value = activeValue;
          }
          try {
            target.focus({ preventScroll: true });
            if (selStart !== null && selEnd !== null) {
              target.setSelectionRange(selStart, selEnd);
            }
          } catch (e) {}
        }
      };

      restoreFocus();
      requestAnimationFrame(restoreFocus);
    }
  };


  function formatDateToYMD(dateInput) {
    if (!dateInput) return "";
    const d = (dateInput instanceof Date) ? dateInput : new Date(dateInput);
    if (isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function formatLocalDateTimeInput(dateInput = new Date()) {
    if (!dateInput) return "";
    const d = (dateInput instanceof Date) ? dateInput : new Date(dateInput);
    if (isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const h = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${y}-${m}-${day}T${h}:${min}`;
  }

  function formatDateOnly(dateStr, customOpts = null) {
    if (!dateStr || dateStr === "undefined" || dateStr === "null") return "";
    const d = (dateStr instanceof Date) ? dateStr : new Date(dateStr);
    if (isNaN(d.getTime())) return "";
    const isPrintOpen = typeof document !== "undefined" && document.getElementById("globalModal")?.classList.contains("has-print-preview");
    const printLang = (customOpts && customOpts.printLanguage) || window.App?._activePrintRenderLang || (isPrintOpen ? window.App?.printPreviewState?.options?.printLanguage : null);
    const isBn = printLang ? (printLang === "bn") : ((window.App?.currentLang || "en") === "bn");
    return d.toLocaleDateString(isBn ? "bn-BD" : "en-GB", {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  }
  function formatTime(dateStr, customOpts = null) {
    if (!dateStr || dateStr === "undefined" || dateStr === "null") return "";
    const d = (dateStr instanceof Date) ? dateStr : new Date(dateStr);
    if (isNaN(d.getTime())) return "";
    const isPrintOpen = typeof document !== "undefined" && document.getElementById("globalModal")?.classList.contains("has-print-preview");
    const printLang = (customOpts && customOpts.printLanguage) || window.App?._activePrintRenderLang || (isPrintOpen ? window.App?.printPreviewState?.options?.printLanguage : null);
    const isBn = printLang ? (printLang === "bn") : ((window.App?.currentLang || "en") === "bn");
    return d.toLocaleTimeString(isBn ? "bn-BD" : "en-GB", { hour: "2-digit", minute: "2-digit", hour12: true });
  }
  function formatDateTimeFriendly(dateStr) {
    if (!dateStr || dateStr === "undefined" || dateStr === "null") return "";
    const d = (dateStr instanceof Date) ? dateStr : new Date(dateStr);
    if (isNaN(d.getTime())) return "";
    const dateFormatted = formatDateOnly(d);
    const timeFormatted = formatTime(d);
    return timeFormatted ? `${dateFormatted}, ${timeFormatted}` : dateFormatted;
  }
  function formatDate(dateStr, includeTime = false) {
    if (!dateStr || dateStr === "undefined" || dateStr === "null") return "";
    const d = (dateStr instanceof Date) ? dateStr : new Date(dateStr);
    if (isNaN(d.getTime())) return "";
    if (includeTime) {
      return formatDateTimeFriendly(d);
    }
    return formatDateOnly(d);
  }
  function formatRecordDate(item, includeTime = true) {
    if (!item) return "";
    if (typeof item === "string" || item instanceof Date) return formatDate(item, includeTime);
    const val = item.createdAt || item.timestamp || item.date || item.saleDate;
    return formatDate(val, includeTime);
  }

  function escapeAttr(str) {
    if (str === null || str === undefined || str === "undefined" || str === "null") return "";
    if (typeof str === "number" && isNaN(str)) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }
  function escapeHtml(str) {
    return escapeAttr(str);
  }
  function roundMoney(num) {
    const val = Number(num);
    if (!Number.isFinite(val) || val === 0) return 0;
    const sign = val < 0 ? -1 : 1;
    const rounded = Math.round((Math.abs(val) + Number.EPSILON) * 100) / 100;
    return rounded === 0 ? 0 : sign * rounded;
  }
  window.roundMoney = roundMoney;

  // Normalize split payment so change is deducted from cash first and netCash + netDigital <= netPaid
  function normalizeSplitPayment(grandTotal, paidAmount, rawSplit) {
    const grand = Math.max(0, roundMoney(grandTotal));
    const netPaid = Math.max(0, roundMoney(Math.min(Math.max(0, Number(paidAmount) || 0), grand)));
    const rawCash = Math.max(0, roundMoney(rawSplit?.cash ?? rawSplit?.cashAmount ?? 0));
    const rawDig = Math.max(0, roundMoney(rawSplit?.digitalAmount ?? rawSplit?.digital ?? 0));
    const digitalMethod = rawSplit?.digitalMethod || "bKash";
    const netDigital = roundMoney(Math.min(rawDig, netPaid));
    const netCash = roundMoney(Math.max(0, Math.min(rawCash, roundMoney(netPaid - netDigital))));
    const change = roundMoney(Math.max(0, roundMoney(rawCash + rawDig) - netPaid));
    const remainder = roundMoney(Math.max(0, netPaid - roundMoney(netCash + netDigital)));
    return { netPaid, netCash, netDigital, change, remainder, digitalMethod };
  }
  window.normalizeSplitPayment = normalizeSplitPayment;
  function normalizePaymentMethod(method) {
    if (!method) return "Cash";
    const m = String(method).toLowerCase();
    if (m.includes("bank") || m.includes("transfer")) return "Bank";
    if (m.includes("mfs") || m.includes("bkash") || m.includes("nagad") || m.includes("rocket") || m.includes("upay")) return "MFS";
    if (m.includes("card") || m.includes("visa") || m.includes("master")) return "Card";
    if (m.includes("adjustment")) return "Adjustment";
    if (m.includes("due")) return "Due";
    if (m.includes("cash")) return "Cash";
    return "Cash";
  }
  window.escapeAttr = escapeAttr;
  window.escapeHtml = escapeHtml;
  window.roundMoney = roundMoney;
  if (window.App) {
    window.App.escapeAttr = escapeAttr;
    window.App.escapeHtml = escapeHtml;
    window.App.roundMoney = roundMoney;
  }
  function getFailedPinAttempts() {
    const s = (window.App && window.App.settings) ? window.App.settings : {};
    const lsVal = parseInt(localStorage.getItem("failedPinAttempts") || "0", 10) || 0;
    const dbVal = parseInt(s._failedPinAttempts || "0", 10) || 0;
    return Math.max(lsVal, dbVal);
  }
  function setFailedPinAttempts(val) {
    const clean = Math.max(0, parseInt(val, 10) || 0);
    localStorage.setItem("failedPinAttempts", String(clean));
    if (window.App && window.App.settings) {
      window.App.settings._failedPinAttempts = clean;
      try { dbPut("settings", { id: "app_settings", ...window.App.settings }); } catch (e) {}
    }
  }
  function getPinLockoutTime() {
    const s = (window.App && window.App.settings) ? window.App.settings : {};
    const lsVal = parseInt(localStorage.getItem("pinLockoutTime") || "0", 10) || 0;
    const dbVal = parseInt(s._pinLockoutTime || "0", 10) || 0;
    const maxTime = Math.max(lsVal, dbVal);
    return maxTime > 0 ? maxTime : null;
  }
  function setPinLockoutTime(val) {
    if (val === null) {
      localStorage.removeItem("pinLockoutTime");
      if (window.App && window.App.settings) {
        delete window.App.settings._pinLockoutTime;
        try { dbPut("settings", { id: "app_settings", ...window.App.settings }); } catch (e) {}
      }
    } else {
      localStorage.setItem("pinLockoutTime", String(val));
      if (window.App && window.App.settings) {
        window.App.settings._pinLockoutTime = val;
        try { dbPut("settings", { id: "app_settings", ...window.App.settings }); } catch (e) {}
      }
    }
  }

  function getSecurityType() {
    const s = window.App && window.App.settings ? window.App.settings : {};
    return s.securityType || localStorage.getItem("smp_securityType") || 'pin4';
  }

  async function hashPinLegacySha256(pin, salt) {
    if (!crypto || !crypto.subtle) {
      let hash = 0;
      const str = String(pin || "");
      for (let i = 0; i < str.length; i++) {
        hash = (hash << 5) - hash + str.charCodeAt(i);
        hash |= 0;
      }
      return "FB-" + hash + "-" + salt;
    }
    const encoder = new TextEncoder();
    const data = encoder.encode(salt + ":" + String(pin || ""));
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // OWASP ASVS v4.0 Compliant PBKDF2-HMAC-SHA256 (100,000 Iterations) Credential Hasher
  async function hashPin(pin, salt) {
    if (!crypto || !crypto.subtle || typeof crypto.subtle.importKey !== "function") {
      return await hashPinLegacySha256(pin, salt);
    }
    try {
      const encoder = new TextEncoder();
      const keyMaterial = await crypto.subtle.importKey(
        "raw",
        encoder.encode(String(pin || "")),
        { name: "PBKDF2" },
        false,
        ["deriveBits"]
      );
      const derivedBits = await crypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          salt: encoder.encode("SMP_PBKDF2_V1:" + String(salt || "")),
          iterations: 100000,
          hash: "SHA-256"
        },
        keyMaterial,
        256
      );
      const hex = Array.from(new Uint8Array(derivedBits)).map(b => b.toString(16).padStart(2, '0')).join('');
      return "PBKDF2v1$" + hex;
    } catch (e) {
      return await hashPinLegacySha256(pin, salt);
    }
  }

  // Universal verifier supporting both PBKDF2v1$ and legacy 1-round SHA-256 hashes
  async function verifyPinHash(entered, salt, storedHash) {
    if (!storedHash) return { matched: false, needsUpgrade: false };
    if (String(storedHash).startsWith("PBKDF2v1$")) {
      const candidate = await hashPin(entered, salt);
      return { matched: candidate === storedHash, needsUpgrade: false };
    }
    const legacyCandidate = await hashPinLegacySha256(entered, salt);
    if (legacyCandidate === storedHash) {
      return { matched: true, needsUpgrade: true };
    }
    const pbkdfCandidate = await hashPin(entered, salt);
    return { matched: pbkdfCandidate === storedHash, needsUpgrade: false };
  }
  window.verifyPinHash = verifyPinHash;
  window.hashPinWithSalt = hashPin;

  function getPinLockoutRemainingSeconds() {
    const lockoutTime = getPinLockoutTime();
    if (!lockoutTime) return 0;
    const diff = lockoutTime - Date.now();
    return diff > 0 ? Math.ceil(diff / 1000) : 0;
  }

  async function verifyPin(entered) {
    if (!window.App || !window.App.settings) return false;
    const settings = window.App.settings;
    
    const remaining = getPinLockoutRemainingSeconds();
    if (remaining > 0) {
      showToast(window.App.currentLang === "bn" ? `অতিরিক্ত ভুলের জন্য লক রয়েছে। আরও ${remaining} সেকেন্ড অপেক্ষা করুন।` : `Security Lockout! Please wait ${remaining} seconds.`, "warning");
      return false;
    }

    const pinCodeLegacy = settings.pinCode;
    const hashedPin = settings.hashedPin;
    const pinSalt = settings.pinSalt;
    
    let isOk = false;
    
    if (pinCodeLegacy && String(pinCodeLegacy).length >= 4) {
      if (String(entered) === String(pinCodeLegacy)) {
        isOk = true;
        const salt = "SALT-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5);
        const hashed = await hashPin(entered, salt);
        settings.pinSalt = salt;
        settings.hashedPin = hashed;
        delete settings.pinCode;
        localStorage.setItem("smp_pinSalt", salt);
        localStorage.setItem("smp_hashedPin", hashed);
        localStorage.removeItem("smp_pinCode");
        await dbPut("settings", { id: "app_settings", ...settings });
      }
    } else if (hashedPin && pinSalt) {
      const check = await verifyPinHash(entered, pinSalt, hashedPin);
      isOk = check.matched;
      if (isOk && check.needsUpgrade) {
        const upgradedHash = await hashPin(entered, pinSalt);
        settings.hashedPin = upgradedHash;
        localStorage.setItem("smp_hashedPin", upgradedHash);
        try { await dbPut("settings", { id: "app_settings", ...settings }); } catch (e) {}
      }
    } else {
      isOk = true;
    }

    if (isOk) {
      setFailedPinAttempts(0);
      setPinLockoutTime(null);
      if (window.App && typeof window.App.addSecurityAuditLog === "function") {
        window.App.addSecurityAuditLog("verify_success", "পাসকোড/পিন সফলভাবে যাচাই হয়েছে (PBKDF2-SHA256)", true);
      }
    } else {
      const attempts = getFailedPinAttempts() + 1;
      setFailedPinAttempts(attempts);
      if (window.App && typeof window.App.addSecurityAuditLog === "function") {
        window.App.addSecurityAuditLog("verify_failed", `ভুল পিন/পাসকোড দেওয়ার চেষ্টা (${attempts} বার)`, false);
      }
      if (attempts >= 3) {
        setPinLockoutTime(Date.now() + 30 * 1000);
        if (window.App && typeof window.App.addSecurityAuditLog === "function") {
          window.App.addSecurityAuditLog("lockout", "পরপর ৩ বার ভুল কোড দেওয়ায় ৩০ সেকেন্ড কুলডাউন লক সক্রিয় হয়েছে", false);
        }
        showToast(window.App.currentLang === "bn" ? "পরপর ৩ বার ভুল কোড দেওয়ায় নিরাপত্তা স্বার্থে ৩০ সেকেন্ডের জন্য সাময়িক লক করা হয়েছে।" : "3 failed attempts. Security locked for 30 seconds.", "danger");
      }
    }
    return isOk;
  }

  function isPinActive() {
    const s = (window.App && window.App.settings) ? window.App.settings : {};
    if (s.securityActive === false || s.pinActive === false) return false;
    const hasPin = Boolean(s.hashedPin || s.pinCode || localStorage.getItem("smp_hashedPin") || localStorage.getItem("smp_pinCode"));
    const secType = s.securityType || localStorage.getItem("smp_securityType");
    if (secType && secType !== "none" && hasPin) return true;
    if (hasPin && s.securityActive !== false && s.pinActive !== false) return true;
    return false;
  }

  function isSecurityScopeEnabled(scopeKeyOrTitle) {
    if (!isPinActive()) return false;
    const s = (window.App && window.App.settings) ? window.App.settings : {};
    let scopes = s.securityScopes;
    if (!scopes || (typeof scopes !== "object")) {
      try {
        const rawScopes = localStorage.getItem("smp_securityScopes");
        if (rawScopes) scopes = JSON.parse(rawScopes);
      } catch (e) {}
    }
    if (!scopes || typeof scopes !== "object") return true;

    const str = String(scopeKeyOrTitle || "").toLowerCase().trim();
    if (!str) return true;

    // Critical destructive/security actions always remain locked when PIN is active
    const isCriticalAlwaysLocked =
      str.includes("pin_change") ||
      str.includes("pin_remove") ||
      str.includes("রিসেট") ||
      str.includes("reset") ||
      str.includes("লগ মুছার") ||
      str.includes("clear logs") ||
      str.includes("বাৎসরিক ক্লোজিং") ||
      str.includes("fiscal") ||
      str.includes("লক রিমুভ") ||
      str.includes("master unlock");
    if (isCriticalAlwaysLocked) return true;

    const resolveScopeKey = (text) => {
      if (text.includes("export_data") || text.includes("export") || text.includes("এক্সপোর্ট")) return "export_data";
      if (text.includes("backup") || text.includes("ব্যাকআপ") || text.includes("rollback") || text.includes("রোলব্যাক")) return "backup";
      if (text.includes("settings") || text.includes("সেটিংস") || text.includes("security access") || text.includes("সিকিউরিটি ও সেটিংস")) return "settings";
      if (text.includes("cash_closing") || text.includes("cash closing") || text.includes("ক্যাশ ক্লোজিং")) return "cash_closing";
      if (text.includes("reports") || text.includes("ব্যবসায়িক রিপোর্ট") || text.includes("রিপোর্ট") || text.includes("profit/loss") || text.includes("প্রফিট")) return "reports";
      if (text.includes("delete") || text.includes("ডিলিট") || text.includes("মুছ") || text.includes("খালি") || text.includes("রিস্টোর")) return "delete";
      if (text.includes("edit") || text.includes("সম্পাদনা") || text.includes("এডিট") || text.includes("adjust_stock") || text.includes("সমন্বয়")) return "edit";
      return null;
    };

    const resolvedKey = resolveScopeKey(str);

    if (Array.isArray(scopes)) {
      if (scopes.length === 0) return true;
      for (const sc of scopes) {
        if (typeof sc === "string") {
          const sk = sc.toLowerCase();
          if (str.includes(sk) || sk.includes(str) || (resolvedKey && sk === resolvedKey)) return true;
        } else if (typeof sc === "object" && sc) {
          const k = String(sc.key || sc.id || "").toLowerCase();
          if (str.includes(k) || k.includes(str) || (resolvedKey && k === resolvedKey)) return sc.enabled !== false;
        }
      }
      return true;
    }

    // Standard object format saved by App.saveSettings(): { delete: true, edit: false, settings: false, ... }
    if (Object.prototype.hasOwnProperty.call(scopes, str)) {
      return scopes[str] !== false;
    }
    if (resolvedKey && Object.prototype.hasOwnProperty.call(scopes, resolvedKey)) {
      return scopes[resolvedKey] !== false;
    }
    return true;
  }

  async function requireSecurity(scopeKeyOrTitle, options = {}) {
    if (!isPinActive()) return true;
    if (!isSecurityScopeEnabled(scopeKeyOrTitle)) return true;
    const isBn = ((window.App?.currentLang || "en") === "bn");
    const title = options.title || (isBn ? "নিরাপত্তা অনুমোদন" : "Security Authorization");
    const msg = options.message || (isBn ? "অগ্রসর হতে আপনার নিরাপত্তা কোড দিন:" : "Enter your security code to proceed:");
    if (window.App && typeof window.App.requestPinUnlock === "function") {
      return await window.App.requestPinUnlock(title, msg);
    }
    console.warn("Security unlock requested but requestPinUnlock handler is not ready");
    return false; // Deny access when security is active but unlock prompt is unavailable
  }

  async function withSecurity(scopeKeyOrTitle, callback, options = {}) {
    const ok = await requireSecurity(scopeKeyOrTitle, options);
    if (ok && typeof callback === "function") {
      return await callback();
    }
    return false;
  }

  window.isPinActive = isPinActive;
  window.isSecurityScopeEnabled = isSecurityScopeEnabled;
  window.requireSecurity = requireSecurity;
  window.withSecurity = withSecurity;

  window.App = window.App || {};
  window.App.isPinActive = isPinActive;
  window.App.isSecurityScopeEnabled = isSecurityScopeEnabled;
  window.App.requireSecurity = requireSecurity;
  window.App.withSecurity = withSecurity;

  function _smpCleanFormalText(input) {
    if (input === null || input === undefined) return "";
    let s = String(input);
    // Remove UI emojis, dingbats, variation selectors, and excess spacing
    s = s.replace(/[\u200D\uFE0E\uFE0F]/g, "");
    try {
      s = s.replace(/\p{Extended_Pictographic}/gu, "");
    } catch (e) {}
    s = s.replace(/[\u2600-\u27BF]/g, "");
    // Formal accounting tone: replace exclamation marks with calm punctuation
    s = s.replace(/!+(?=\s+[\u0980-\u09FF])/g, "।");
    s = s.replace(/!+(?=\s+[A-Za-z])/g, ".");
    s = s.replace(/!+/g, "");
    s = s.replace(/\s{2,}/g, " ").replace(/^[\s:•·\-]+/, "").trim();
    return s;
  }
  window._smpCleanFormalText = _smpCleanFormalText;

  function showToast(msg, type = "info") {
    const lang = window.App?.currentLang || "en";
    if (lang === "en" && /[\u0980-\u09FF]/.test(msg) && typeof translateText === "function") {
      msg = translateText(msg, "en");
    }
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const isBn = ((window.App?.currentLang || "en") === "bn");
    if (!isBn && typeof msg === "string" && typeof translateText === "function") { msg = translateText(msg, "en"); }
    const cleanMsg = _smpCleanFormalText(msg);
    const toast = document.createElement("div");
    toast.className = "toast-item";
    toast.style.display = "flex";
    toast.style.alignItems = "center";
    toast.style.gap = "8px";
    let iconName = "info";
    if (type === "success") { toast.style.background = "var(--success)"; iconName = "checkCircle"; }
    else if (type === "warning") { toast.style.background = "var(--warning)"; iconName = "alertTriangle"; }
    else if (type === "danger" || type === "error") { toast.style.background = "var(--danger)"; iconName = "xCircle"; }
    else { toast.style.background = "var(--text-main)"; iconName = "info"; }

    const iconHtml = typeof window.smpIcon === "function" ? window.smpIcon(iconName, 15) : "";
    if (iconHtml) {
      const iconWrap = document.createElement("span");
      iconWrap.style.display = "inline-flex";
      iconWrap.style.flexShrink = "0";
      iconWrap.innerHTML = iconHtml;
      toast.appendChild(iconWrap);
    }
    const textSpan = document.createElement("span");
    textSpan.textContent = cleanMsg;
    toast.appendChild(textSpan);
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(8px)";
      setTimeout(() => toast.remove(), 220);
    }, 3200);
  }

  window.showToast = showToast;
  window.App.showToast = showToast;

  // (Duplicate updateLanguageUI removed to prevent hoisting clobber)

  // Barcode & QR Code Generators
  var CODE39_MAP = {
    "0": "000110100", "1": "100100001", "2": "001100001", "3": "101100000",
    "4": "000110001", "5": "100110000", "6": "001110000", "7": "000100101",
    "8": "100100100", "9": "001100100", "A": "100001001", "B": "001001001",
    "C": "101001000", "D": "000011001", "E": "100011000", "F": "001011000",
    "G": "000001101", "H": "100001100", "I": "001001100", "J": "000011100",
    "K": "100000011", "L": "001000011", "M": "101000010", "N": "000010011",
    "O": "100010010", "P": "001010010", "Q": "000000111", "R": "100000110",
    "S": "001000110", "T": "000010110", "U": "110000001", "V": "011000001",
    "W": "111000000", "X": "010010001", "Y": "110010000", "Z": "011010000",
    "-": "010000101", ".": "110000100", " ": "011000100", "$": "010101000",
    "/": "010100010", "+": "010001010", "%": "000101010", "*": "010010100"
  };

  function generateBarcodeSvg(rawText, width = 140, height = 40) {
    const text = String(rawText || "0000").trim();
    const sanitized = text.toUpperCase().replace(/[^0-9A-Z\-\.\ \$\CL/\+\%]/g, "-") || "0000";
    const code39Str = "*" + sanitized + "*";
    let totalUnits = 0;
    const chars = code39Str.split("");
    chars.forEach((c, idx) => {
      const pat = CODE39_MAP[c] || CODE39_MAP["-"];
      for (let i = 0; i < pat.length; i++) {
        totalUnits += pat[i] === "1" ? 2.2 : 1;
      }
      if (idx < chars.length - 1) totalUnits += 1;
    });

    const margin = Math.max(4, width * 0.04);
    const printableWidth = Math.max(10, width - margin * 2);
    const unitWidth = printableWidth / totalUnits;
    const barHeight = Math.max(14, height - 12);
    let curX = margin;
    let rects = "";

    chars.forEach((c, idx) => {
      const pat = CODE39_MAP[c] || CODE39_MAP["-"];
      for (let i = 0; i < pat.length; i++) {
        const isBar = i % 2 === 0;
        const isWide = pat[i] === "1";
        const w = (isWide ? 2.2 : 1) * unitWidth;
        if (isBar) {
          rects += '<rect x="' + curX.toFixed(2) + '" y="2" width="' + w.toFixed(2) + '" height="' + barHeight + '" fill="#000000"/>';
        }
        curX += w;
      }
      if (idx < chars.length - 1) {
        curX += 1 * unitWidth;
      }
    });

    const escapedText = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const fontSize = Math.min(10, Math.max(7, Math.floor(width / (text.length + 4))));
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '" style="display:inline-block; vertical-align:middle; background:#ffffff;">' +
      '<rect width="100%" height="100%" fill="#ffffff"/>' +
      rects +
      '<text x="' + (width / 2).toFixed(1) + '" y="' + (height - 2).toFixed(1) + '" font-family="system-ui, monospace, sans-serif" font-size="' + fontSize + '" font-weight="600" text-anchor="middle" fill="#000000" letter-spacing="0.5">' + escapedText + '</text>' +
    '</svg>';
  }

  function generateQrSvg(text, size = 120) {
    const str = String(text || "").trim();
    if (!str) return "";
    try {
      const qrFn = (typeof window !== "undefined" && typeof window.qrcode === "function")
        ? window.qrcode
        : (typeof qrcode === "function" ? qrcode : null);
      if (qrFn) {
        let qr = null;
        try {
          const utf8 = unescape(encodeURIComponent(str));
          qr = qrFn(0, "M");
          qr.addData(utf8);
          qr.make();
        } catch (e1) {
          try {
            qr = qrFn(0, "M");
            qr.addData(str);
            qr.make();
          } catch (e2) {
            try {
              const utf8 = unescape(encodeURIComponent(str));
              qr = qrFn(0, "L");
              qr.addData(utf8);
              qr.make();
            } catch (e3) {
              qr = qrFn(0, "L");
              qr.addData(str);
              qr.make();
            }
          }
        }
        if (qr) {
          let svg = qr.createSvgTag({ cellSize: 3, margin: 2, scalable: true });
          svg = svg.replace("<svg ", `<svg width="${size}px" height="${size}px" style="display:inline-block; vertical-align:middle; background:#ffffff; border-radius:4px; padding:2px; box-sizing:border-box;" `);
          return svg;
        }
      }
    } catch (err) {
      console.warn("generateQrSvg error:", err);
    }
    return "";
  }


  // VIEW 1: DASHBOARD (COMPACT RETAIL & CASH COUNTER VIEW)
