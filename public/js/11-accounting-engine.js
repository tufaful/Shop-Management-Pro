/* Shop Management Pro — Module 11: Double-Entry Accounting Engine, Trial Balance, Financial Statements & 14-Point Reconciliation */
    // ============================================================================
    // PRODUCTION DOUBLE-ENTRY ACCOUNTING ENGINE, LEDGER & 14-POINT RECONCILIATION
    // ============================================================================
    (function initDoubleEntryAccountingEngine() {
      const DEFAULT_COA = [
        // ASSETS (1000-1999)
        { id: "1010", code: "1010", nameEn: "Cash in Hand", nameBn: "হাতে নগদ (Cash in Hand)", type: "Asset", category: "Current Asset", normalBalance: "Debit", parentCode: "1000", openingBalance: 0, active: true },
        { id: "1020", code: "1020", nameEn: "Petty Cash", nameBn: "খুচরা নগদ তহবিল (Petty Cash)", type: "Asset", category: "Current Asset", normalBalance: "Debit", parentCode: "1000", openingBalance: 0, active: true },
        { id: "1030", code: "1030", nameEn: "Bank Accounts", nameBn: "ব্যাংক হিসাবসমূহ (Bank Accounts)", type: "Asset", category: "Current Asset", normalBalance: "Debit", parentCode: "1000", openingBalance: 0, active: true },
        { id: "1040", code: "1040", nameEn: "Mobile Financial Services (MFS)", nameBn: "মোবাইল ব্যাংকিং (bKash/Nagad/Rocket)", type: "Asset", category: "Current Asset", normalBalance: "Debit", parentCode: "1000", openingBalance: 0, active: true },
        { id: "1100", code: "1100", nameEn: "Accounts Receivable (Customer Due)", nameBn: "প্রাপ্য হিসাব / কাস্টমার বকেয়া (Accounts Receivable)", type: "Asset", category: "Current Asset", normalBalance: "Debit", parentCode: "1000", openingBalance: 0, active: true },
        { id: "1150", code: "1150", nameEn: "Supplier Advance / Debit Balance", nameBn: "সাপ্লায়ার অগ্রিম / পাওনা সমন্বয়", type: "Asset", category: "Current Asset", normalBalance: "Debit", parentCode: "1000", openingBalance: 0, active: true },
        { id: "1200", code: "1200", nameEn: "Merchandise Inventory (Stock Asset)", nameBn: "মজুদ পণ্য সম্পদ (Inventory Asset)", type: "Asset", category: "Current Asset", normalBalance: "Debit", parentCode: "1000", openingBalance: 0, active: true },
        { id: "1300", code: "1300", nameEn: "Store Equipment & Fixed Assets", nameBn: "দোকানের আসবাবপত্র ও স্থায়ী সম্পদ", type: "Asset", category: "Non-Current Asset", normalBalance: "Debit", parentCode: "1000", openingBalance: 0, active: true },

        // LIABILITIES (2000-2999)
        { id: "2010", code: "2010", nameEn: "Accounts Payable (Supplier Due)", nameBn: "প্রদেয় হিসাব / মহাজন বকেয়া (Accounts Payable)", type: "Liability", category: "Current Liability", normalBalance: "Credit", parentCode: "2000", openingBalance: 0, active: true },
        { id: "2020", code: "2020", nameEn: "Customer Advance / Credit Balance", nameBn: "কাস্টমার অগ্রিম জমা (Customer Advance)", type: "Liability", category: "Current Liability", normalBalance: "Credit", parentCode: "2000", openingBalance: 0, active: true },
        { id: "2030", code: "2030", nameEn: "VAT & Tax Payable", nameBn: "প্রদেয় ভ্যাট ও ট্যাক্স (Tax Payable)", type: "Liability", category: "Current Liability", normalBalance: "Credit", parentCode: "2000", openingBalance: 0, active: true },
        { id: "2100", code: "2100", nameEn: "Short-Term Business Loans", nameBn: "স্বল্পমেয়াদী ব্যবসায়িক ঋণ", type: "Liability", category: "Current Liability", normalBalance: "Credit", parentCode: "2000", openingBalance: 0, active: true },
        { id: "2200", code: "2200", nameEn: "Long-Term Liabilities", nameBn: "দীর্ঘমেয়াদী দায় ও ঋণ", type: "Liability", category: "Long-Term Liability", normalBalance: "Credit", parentCode: "2000", openingBalance: 0, active: true },

        // EQUITY (3000-3999)
        { id: "3010", code: "3010", nameEn: "Owner's Capital", nameBn: "মালিকের মূলধন (Owner's Capital)", type: "Equity", category: "Equity", normalBalance: "Credit", parentCode: "3000", openingBalance: 0, active: true },
        { id: "3020", code: "3020", nameEn: "Owner's Drawings", nameBn: "মালিকের ব্যক্তিগত উত্তোলন (Owner's Drawings)", type: "Equity", category: "Contra Equity", normalBalance: "Debit", parentCode: "3000", openingBalance: 0, active: true },
        { id: "3030", code: "3030", nameEn: "Retained Earnings & Opening Equity", nameBn: "সংরক্ষিত আয় ও প্রারম্ভিক ইক্যুইটি", type: "Equity", category: "Equity", normalBalance: "Credit", parentCode: "3000", openingBalance: 0, active: true },

        // REVENUE (4000-4999)
        { id: "4010", code: "4010", nameEn: "Sales Revenue", nameBn: "বিক্রয় রাজস্ব (Sales Revenue)", type: "Revenue", category: "Operating Revenue", normalBalance: "Credit", parentCode: "4000", openingBalance: 0, active: true },
        { id: "4020", code: "4020", nameEn: "Sales Returns & Allowances", nameBn: "বিক্রয় ফেরত (Sales Returns)", type: "Revenue", category: "Contra Revenue", normalBalance: "Debit", parentCode: "4000", openingBalance: 0, active: true },
        { id: "4030", code: "4030", nameEn: "Sales Discounts", nameBn: "বিক্রয় ডিসকাউন্ট (Sales Discounts)", type: "Revenue", category: "Contra Revenue", normalBalance: "Debit", parentCode: "4000", openingBalance: 0, active: true },
        { id: "4100", code: "4100", nameEn: "Other Operating Income", nameBn: "অন্যান্য ব্যবসায়িক আয় (Other Income)", type: "Revenue", category: "Other Revenue", normalBalance: "Credit", parentCode: "4000", openingBalance: 0, active: true },

        // EXPENSES (5000-5999)
        { id: "5010", code: "5010", nameEn: "Cost of Goods Sold (COGS)", nameBn: "বিক্রিত পণ্যের ক্রয়মূল্য (COGS)", type: "Expense", category: "Direct Cost", normalBalance: "Debit", parentCode: "5000", openingBalance: 0, active: true },
        { id: "5020", code: "5020", nameEn: "Purchase Discounts Received", nameBn: "ক্রয় ডিসকাউন্ট প্রাপ্তি (Contra Cost)", type: "Expense", category: "Contra Expense", normalBalance: "Credit", parentCode: "5000", openingBalance: 0, active: true },
        { id: "5110", code: "5110", nameEn: "General Operating Expenses", nameBn: "সাধারণ পরিচালন খরচ (Operating Expenses)", type: "Expense", category: "Operating Expense", normalBalance: "Debit", parentCode: "5000", openingBalance: 0, active: true },
        { id: "5200", code: "5200", nameEn: "Inventory Shrinkage & Damage Write-Off", nameBn: "স্টক ঘাটতি ও ড্যামেজ রাইট-অফ খরচ", type: "Expense", category: "Operating Expense", normalBalance: "Debit", parentCode: "5000", openingBalance: 0, active: true }
      ];

      const coaMapCache = new Map();
      let _isSyncingEngine = false;

      function num(v) {
        const n = parseFloat(v);
        return Number.isFinite(n) ? Math.round((n + Number.EPSILON) * 100) / 100 : 0;
      }

      async function rawPut(storeName, item) {
        if (!item) return;
        if (typeof getFallbackStore === "function" && typeof saveFallbackStore === "function") {
          const list = getFallbackStore(storeName) || [];
          const existingIdx = list.findIndex(i => String(i && i.id) === String(item.id));
          if (existingIdx !== -1) list[existingIdx] = item;
          else list.unshift(item);
          saveFallbackStore(storeName, list);
        }
        try {
          const db = typeof getDb === "function" ? await getDb() : (typeof dbInstance !== "undefined" ? dbInstance : null);
          if (db && !isFallbackStorage && db.objectStoreNames && db.objectStoreNames.contains(storeName)) {
            await new Promise((resolve) => {
              try {
                const tx = db.transaction(storeName, "readwrite");
                const req = tx.objectStore(storeName).put(item);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
                req.onerror = () => resolve(false);
              } catch (_) {
                resolve(false);
              }
            });
          }
        } catch (_) {}
      }

      async function rawDelete(storeName, id) {
        if (id === undefined || id === null) return;
        if (typeof getFallbackStore === "function" && typeof saveFallbackStore === "function") {
          const list = (getFallbackStore(storeName) || []).filter(i => String(i && i.id) !== String(id));
          saveFallbackStore(storeName, list);
        }
        try {
          const db = typeof getDb === "function" ? await getDb() : (typeof dbInstance !== "undefined" ? dbInstance : null);
          if (db && !isFallbackStorage && db.objectStoreNames && db.objectStoreNames.contains(storeName)) {
            await new Promise((resolve) => {
              try {
                const tx = db.transaction(storeName, "readwrite");
                const req = tx.objectStore(storeName).delete(id);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
                req.onerror = () => resolve(false);
              } catch (_) {
                resolve(false);
              }
            });
          }
        } catch (_) {}
      }

      async function ensureChartOfAccounts() {
        const existing = await dbGetAll("chartOfAccounts") || [];
        const existingByCode = new Map(existing.map(a => [String(a.code || a.id), a]));
        for (const acc of DEFAULT_COA) {
          if (!existingByCode.has(acc.code)) {
            await rawPut("chartOfAccounts", { ...acc, createdAt: new Date().toISOString() });
            existingByCode.set(acc.code, acc);
          }
          coaMapCache.set(acc.code, existingByCode.get(acc.code));
        }
        return Array.from(existingByCode.values()).sort((a, b) => String(a.code).localeCompare(String(b.code)));
      }

      function resolveLiquidAccountCode(paymentMethod, bankAccount) {
        const m = String(paymentMethod || "Cash").trim().toLowerCase();
        if (m.includes("write-off") || m.includes("writeoff") || m.includes("depreciation") || m.includes("non-cash")) {
          return "3030";
        }
        if (m.includes("owner capital") || m === "capital") {
          return "3010";
        }
        if (m === "mfs" || m === "bkash" || m === "nagad" || m === "rocket" || (bankAccount && String(bankAccount.accountType).toUpperCase() === "MFS")) {
          return "1040";
        }
        if (m === "bank" || m === "card" || m === "cheque" || m === "bank transfer") {
          return "1030";
        }
        if (m === "petty cash" || m === "petty_cash") {
          return "1020";
        }
        return "1010";
      }

      function validateJournalLines(lines) {
        if (!Array.isArray(lines) || lines.length < 2) {
          throw new Error("A double-entry journal entry requires at least two lines (debit and credit).");
        }
        let totalDebit = 0;
        let totalCredit = 0;
        const cleanLines = [];

        for (const l of lines) {
          const dr = num(l.debit);
          const cr = num(l.credit);
          if (dr < 0 || cr < 0) {
            throw new Error("Journal line debit and credit amounts must be non-negative.");
          }
          if (dr === 0 && cr === 0) continue;
          if (dr > 0 && cr > 0) {
            throw new Error("A single journal line cannot have both Debit and Credit amounts > 0.");
          }
          const code = String(l.accountCode || "").trim();
          if (!code) {
            throw new Error("Every journal line must specify a valid Chart of Accounts code.");
          }
          const accMeta = coaMapCache.get(code) || DEFAULT_COA.find(a => a.code === code);
          if (!accMeta) {
            throw new Error(`Invalid or unknown account code: ${code}`);
          }
          totalDebit = num(totalDebit + dr);
          totalCredit = num(totalCredit + cr);
          cleanLines.push({
            accountCode: code,
            accountName: accMeta.nameEn,
            accountNameBn: accMeta.nameBn,
            accountType: accMeta.type,
            normalBalance: accMeta.normalBalance,
            debit: dr,
            credit: cr,
            memo: l.memo || ""
          });
        }

        if (cleanLines.length < 2) {
          throw new Error("Journal entry must have at least two non-zero lines.");
        }
        if (totalDebit <= 0) {
          throw new Error("Journal entry total debit/credit must be greater than zero.");
        }
        const diff = num(Math.abs(totalDebit - totalCredit));
        if (diff > 0.005) {
          throw new Error(`Unbalanced Journal Entry Rejected! Total Debits (${totalDebit}) !== Total Credits (${totalCredit}), Diff: ${diff}`);
        }

        return { cleanLines, totalDebit, totalCredit };
      }

      async function postJournalEntry(payload) {
        await ensureChartOfAccounts();
        const {
          entryId,
          transactionRef,
          sourceModule,
          postingDate,
          description,
          lines,
          referenceNo,
          createdBy,
          reversalOf
        } = payload || {};

        const { cleanLines, totalDebit, totalCredit } = validateJournalLines(lines);
        const nowIso = new Date().toISOString();
        const id = entryId || ("JE-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5));
        const pDate = postingDate || nowIso;

        // If replacing an existing deterministic entryId, remove its old generalLedger rows first
        const existingGl = await dbGetAll("generalLedger") || [];
        for (const glRow of existingGl) {
          if (glRow && String(glRow.journalEntryId) === String(id)) {
            await rawDelete("generalLedger", glRow.id);
          }
        }

        const jeRecord = {
          id,
          entryId: id,
          transactionRef: String(transactionRef || id),
          sourceModule: String(sourceModule || "Manual"),
          postingDate: pDate,
          description: String(description || ""),
          debitAccount: cleanLines.filter(l => l.debit > 0).map(l => l.accountCode).join(","),
          creditAccount: cleanLines.filter(l => l.credit > 0).map(l => l.accountCode).join(","),
          totalDebit,
          totalCredit,
          amount: totalDebit,
          lines: cleanLines,
          referenceNo: String(referenceNo || transactionRef || id),
          createdBy: String(createdBy || (window.App?.currentUser?.name || "System")),
          createdAt: nowIso,
          postingStatus: "Posted",
          reversalOf: reversalOf || null
        };

        await rawPut("journalEntries", jeRecord);

        for (let idx = 0; idx < cleanLines.length; idx++) {
          const line = cleanLines[idx];
          const glId = `${id}-L${idx + 1}`;
          await rawPut("generalLedger", {
            id: glId,
            journalEntryId: id,
            transactionRef: jeRecord.transactionRef,
            referenceNo: jeRecord.referenceNo,
            sourceModule: jeRecord.sourceModule,
            postingDate: pDate,
            accountCode: line.accountCode,
            accountName: line.accountName,
            accountNameBn: line.accountNameBn,
            accountType: line.accountType,
            normalBalance: line.normalBalance,
            debit: line.debit,
            credit: line.credit,
            description: line.memo || jeRecord.description,
            postingStatus: "Posted",
            createdAt: nowIso
          });
        }

        return jeRecord;
      }

      async function reverseJournalEntry(entryId, reason = "Reversed transaction") {
        const orig = await dbGet("journalEntries", entryId);
        if (!orig) return null;
        if (orig.postingStatus === "Reversed") return orig;

        const revLines = (orig.lines || []).map(l => ({
          accountCode: l.accountCode,
          debit: num(l.credit),
          credit: num(l.debit),
          memo: `Reversal of ${orig.id}: ${reason}`
        }));

        const revEntry = await postJournalEntry({
          entryId: `JE-REV-${orig.id}-${Date.now()}`,
          transactionRef: orig.transactionRef,
          sourceModule: orig.sourceModule,
          postingDate: new Date().toISOString(),
          description: `[REVERSAL] ${orig.description} (${reason})`,
          lines: revLines,
          referenceNo: orig.referenceNo,
          reversalOf: orig.id
        });

        orig.postingStatus = "Reversed";
        orig.reversedByEntryId = revEntry.id;
        orig.reversedAt = new Date().toISOString();
        await rawPut("journalEntries", orig);
        return revEntry;
      }

      async function removeJournalEntriesByRef(sourceModule, transactionRef) {
        const allJe = await dbGetAll("journalEntries") || [];
        const allGl = await dbGetAll("generalLedger") || [];
        const targetIds = new Set();
        for (const je of allJe) {
          if (!je) continue;
          if ((sourceModule && je.sourceModule === sourceModule && String(je.transactionRef) === String(transactionRef)) ||
              (!sourceModule && String(je.transactionRef) === String(transactionRef))) {
            targetIds.add(String(je.id));
            await rawDelete("journalEntries", je.id);
          }
        }
        if (targetIds.size > 0) {
          for (const gl of allGl) {
            if (gl && targetIds.has(String(gl.journalEntryId))) {
              await rawDelete("generalLedger", gl.id);
            }
          }
        }
      }

      async function removeJournalEntryById(entryId) {
        if (!entryId) return;
        const targetId = String(entryId);
        const allJe = await dbGetAll("journalEntries") || [];
        const allGl = await dbGetAll("generalLedger") || [];
        let deleted = false;
        for (const je of allJe) {
          if (je && String(je.id) === targetId) {
            await rawDelete("journalEntries", je.id);
            deleted = true;
          }
        }
        if (deleted) {
          for (const gl of allGl) {
            if (gl && String(gl.journalEntryId) === targetId) {
              await rawDelete("generalLedger", gl.id);
            }
          }
        }
      }

      // Compute cost of goods sold for a sale's item list
      async function computeSaleCogs(sale) {
        let totalCogs = 0;
        const items = Array.isArray(sale.items) ? sale.items : [];
        for (const it of items) {
          const qty = num(it.quantity || it.qty || 0);
          if (qty <= 0) continue;
          let unitCost = num(it.purchasePrice || it.costPrice || it.buyPrice || 0);
          if (unitCost <= 0 && (it.productId || it.id)) {
            const p = await dbGet("products", it.productId || it.id);
            if (p) unitCost = num(p.purchasePrice || p.costPrice || 0);
          }
          totalCogs = num(totalCogs + num(qty * unitCost));
        }
        return totalCogs;
      }

      // Synchronize a single operational record into balanced Double-Entry Journal Entries
      async function syncOperationalRecordToJournal(storeName, record) {
        if (!record || !record.id) return;
        await ensureChartOfAccounts();

        if (storeName === "sales" || storeName === "invoices") {
          const invNo = String(record.invoiceNo || record.id);
          const grandTotal = num(record.grandTotal ?? record.total ?? 0);
          const discount = num(record.discount || 0);
          const tax = num(record.taxAmount || record.tax || 0);
          const rawSubtotal = num(record.subtotal || (grandTotal + discount - tax));
          const grossSales = num(rawSubtotal > 0 ? rawSubtotal : (grandTotal + discount - tax));
          const paid = num(Math.min(num(record.paidAmount ?? record.paid ?? 0), grandTotal));
          const due = num(Math.max(0, grandTotal - paid));
          const pDate = record.date || record.createdAt || new Date().toISOString();

          let bankAcc = null;
          if (record.bankAccountId) bankAcc = await dbGet("bankAccounts", record.bankAccountId);
          const liquidCode = resolveLiquidAccountCode(record.paymentMethod, bankAcc);

          const lines = [];
          if (record.paymentMethod === "Split" && record.splitPayment) {
            const sp = normalizeSplitPayment(grandTotal, paid, record.splitPayment);
            const digCode = resolveLiquidAccountCode(sp.digitalMethod || "MFS", bankAcc);
            const cashDeb = num(sp.netCash + sp.remainder);
            if (cashDeb > 0) lines.push({ accountCode: "1010", debit: cashDeb, credit: 0, memo: `Cash received (Split) - Sale #${invNo}` });
            if (sp.netDigital > 0) lines.push({ accountCode: digCode, debit: sp.netDigital, credit: 0, memo: `${sp.digitalMethod || "MFS"} received (Split) - Sale #${invNo}` });
          } else {
            if (paid > 0) lines.push({ accountCode: liquidCode, debit: paid, credit: 0, memo: `Payment received (${record.paymentMethod || 'Cash'}) - Sale #${invNo}` });
          }
          if (due > 0) lines.push({ accountCode: "1100", debit: due, credit: 0, memo: `Customer receivable - Sale #${invNo}` });
          if (discount > 0) lines.push({ accountCode: "4030", debit: discount, credit: 0, memo: `Sales discount - Sale #${invNo}` });

          const netRevCheck = num(paid + due + discount - tax);
          if (netRevCheck > 0) {
            lines.push({ accountCode: "4010", debit: 0, credit: netRevCheck, memo: `Sales revenue - Sale #${invNo}` });
          }
          if (tax > 0) {
            lines.push({ accountCode: "2030", debit: 0, credit: tax, memo: `Output VAT/Tax - Sale #${invNo}` });
          }

          if (lines.length >= 2) {
            await postJournalEntry({
              entryId: `JE-SALE-${invNo}`,
              transactionRef: invNo,
              sourceModule: "Sales",
              postingDate: pDate,
              description: `Sales Invoice #${invNo} (${record.customerName || 'Walk-in'})`,
              lines,
              referenceNo: invNo
            });
          }

          const cogs = await computeSaleCogs(record);
          if (cogs > 0) {
            await postJournalEntry({
              entryId: `JE-COGS-${invNo}`,
              transactionRef: invNo,
              sourceModule: "Sales",
              postingDate: pDate,
              description: `Cost of Goods Sold & Inventory Deduction - Sale #${invNo}`,
              lines: [
                { accountCode: "5010", debit: cogs, credit: 0, memo: `COGS - Sale #${invNo}` },
                { accountCode: "1200", debit: 0, credit: cogs, memo: `Inventory reduction - Sale #${invNo}` }
              ],
              referenceNo: invNo
            });
          } else {
            await removeJournalEntryById(`JE-COGS-${invNo}`);
          }
        }

        else if (storeName === "purchases") {
          const purId = String(record.invoiceNo || record.id);
          const grandTotal = num(record.grandTotal ?? record.total ?? 0);
          const paid = num(Math.min(num(record.paidAmount ?? record.paid ?? 0), grandTotal));
          const due = num(Math.max(0, grandTotal - paid));
          const pDate = record.date || record.createdAt || new Date().toISOString();

          let bankAcc = null;
          if (record.bankAccountId) bankAcc = await dbGet("bankAccounts", record.bankAccountId);
          const liquidCode = resolveLiquidAccountCode(record.paymentMethod, bankAcc);

          if (grandTotal > 0) {
            const lines = [
              { accountCode: "1200", debit: grandTotal, credit: 0, memo: `Inventory purchase #${purId}` }
            ];
            if (paid > 0) lines.push({ accountCode: liquidCode, debit: 0, credit: paid, memo: `Paid via ${record.paymentMethod || 'Cash'} - Purchase #${purId}` });
            if (due > 0) lines.push({ accountCode: "2010", debit: 0, credit: due, memo: `Supplier payable - Purchase #${purId}` });

            await postJournalEntry({
              entryId: `JE-PUR-${purId}`,
              transactionRef: purId,
              sourceModule: "Purchases",
              postingDate: pDate,
              description: `Purchase #${purId} (${record.supplierName || 'Supplier'})`,
              lines,
              referenceNo: purId
            });
          }
        }

        else if (storeName === "customerPayments" || (storeName === "payments" && (record.type === "customer" || record.customerId))) {
          const payId = String(record.id);
          const amt = num(record.amount || 0);
          if (amt === 0) return;
          const pDate = record.date || record.createdAt || new Date().toISOString();
          const rawMethod = String(record.paymentMethod || record.method || "Cash").trim();
          const isAdj = rawMethod.toLowerCase() === "adjustment";
          let bankAcc = null;
          if (!isAdj && record.bankAccountId) bankAcc = await dbGet("bankAccounts", record.bankAccountId);
          const liquidCode = isAdj ? "3030" : resolveLiquidAccountCode(rawMethod, bankAcc);
          const absAmt = Math.abs(amt);
          const isReversal = amt < 0 || record.isRefund === true || (isAdj && record.adjustmentType === "increase");

          await postJournalEntry({
            entryId: `JE-CPAY-${payId}`,
            transactionRef: payId,
            sourceModule: "CustomerPayment",
            postingDate: pDate,
            description: isAdj ? `Customer due adjustment (${record.customerName || record.customerId || 'Customer'})` : (isReversal ? `Customer payment reversal (${record.customerName || record.customerId || 'Customer'})` : `Customer payment received (${record.customerName || record.customerId || 'Customer'})`),
            lines: [
              { accountCode: liquidCode, debit: isReversal ? 0 : absAmt, credit: isReversal ? absAmt : 0, memo: isAdj ? (record.notes || "Customer balance adjustment") : `Received via ${rawMethod}` },
              { accountCode: "1100", debit: isReversal ? absAmt : 0, credit: isReversal ? 0 : absAmt, memo: `Accounts Receivable` }
            ],
            referenceNo: payId
          });
        }

        else if (storeName === "supplierPayments" || (storeName === "payments" && (!record.customerId || record.supplierId))) {
          const payId = String(record.id);
          const amt = num(record.amount || 0);
          if (amt === 0) return;
          const pDate = record.date || record.createdAt || new Date().toISOString();
          const rawMethod = String(record.paymentMethod || record.method || "Cash").trim();
          const isAdj = rawMethod.toLowerCase() === "adjustment";
          let bankAcc = null;
          if (!isAdj && record.bankAccountId) bankAcc = await dbGet("bankAccounts", record.bankAccountId);
          const liquidCode = isAdj ? "3030" : resolveLiquidAccountCode(rawMethod, bankAcc);
          const absAmt = Math.abs(amt);
          const isIncrease = amt < 0 || record.isRefund === true || (isAdj && record.adjustmentType === "increase");

          await postJournalEntry({
            entryId: `JE-SPAY-${payId}`,
            transactionRef: payId,
            sourceModule: "SupplierPayment",
            postingDate: pDate,
            description: isAdj ? `Supplier payable adjustment (${record.supplierName || record.supplierId || 'Supplier'})` : `Supplier payment paid (${record.supplierName || record.supplierId || 'Supplier'})`,
            lines: [
              { accountCode: "2010", debit: isIncrease ? 0 : absAmt, credit: isIncrease ? absAmt : 0, memo: `Accounts Payable` },
              { accountCode: liquidCode, debit: isIncrease ? absAmt : 0, credit: isIncrease ? 0 : absAmt, memo: isAdj ? (record.notes || "Supplier balance adjustment") : `Paid via ${rawMethod}` }
            ],
            referenceNo: payId
          });
        }

        else if (storeName === "staffPayroll") {
          const payId = String(record.id);
          const amt = num(record.amount || 0);
          if (amt <= 0) return;
          const pDate = record.date || record.createdAt || new Date().toISOString();
          let bankAcc = null;
          if (record.bankAccountId) bankAcc = await dbGet("bankAccounts", record.bankAccountId);
          const liquidCode = resolveLiquidAccountCode(record.paymentMethod, bankAcc);

          await postJournalEntry({
            entryId: `JE-PAY-${payId}`,
            transactionRef: payId,
            sourceModule: "StaffPayroll",
            postingDate: pDate,
            description: `Staff Salary: ${record.staffName || 'Staff'} (${record.month || ''})`,
            lines: [
              { accountCode: "5110", debit: amt, credit: 0, memo: `Staff salary expense: ${record.staffName || ''}` },
              { accountCode: liquidCode, debit: 0, credit: amt, memo: `Paid via ${record.paymentMethod || 'Cash'}` }
            ],
            referenceNo: payId
          });
        }

        else if (storeName === "staffLoans") {
          const loanId = String(record.id);
          const amt = num(record.loanAmount ?? record.principalAmount ?? record.amount ?? 0);
          if (amt <= 0) return;
          const pDate = record.disbursementDate || record.date || record.createdAt || new Date().toISOString();
          let bankAcc = null;
          if (record.bankAccountId) bankAcc = await dbGet("bankAccounts", record.bankAccountId);
          const liquidCode = resolveLiquidAccountCode(record.paymentMethod, bankAcc);

          await postJournalEntry({
            entryId: `JE-LOAN-${loanId}`,
            transactionRef: loanId,
            sourceModule: "StaffLoan",
            postingDate: pDate,
            description: `Staff Loan: ${record.staffName || 'Staff'} (Principal)`,
            lines: [
              { accountCode: "1100", debit: amt, credit: 0, memo: `Staff loan advance: ${record.staffName || ''}` },
              { accountCode: liquidCode, debit: 0, credit: amt, memo: `Disbursed via ${record.paymentMethod || 'Cash'}` }
            ],
            referenceNo: loanId
          });

          // Post any manual loan repayments (Dr Cash/Bank/MFS, Cr 1100 Staff Loan Advance)
          if (Array.isArray(record.repayments)) {
            for (const rep of record.repayments) {
              const rAmt = num(rep?.amount || 0);
              if (!rep || !rep.id || rAmt <= 0) continue;
              let repBank = rep.bankAccountId ? await dbGet("bankAccounts", rep.bankAccountId) : null;
              const repLiquid = resolveLiquidAccountCode(rep.paymentMethod || "Cash", repBank);
              await postJournalEntry({
                entryId: `JE-LOAN-REP-${rep.id}`,
                transactionRef: loanId,
                sourceModule: "StaffLoan",
                postingDate: rep.date || rep.createdAt || pDate,
                description: `Staff Loan Repayment: ${record.staffName || 'Staff'} (#${rep.id})`,
                lines: [
                  { accountCode: repLiquid, debit: rAmt, credit: 0, memo: `Repayment via ${rep.paymentMethod || 'Cash'}` },
                  { accountCode: "1100", debit: 0, credit: rAmt, memo: `Staff loan principal recovered` }
                ],
                referenceNo: rep.id
              });
            }
          }
        }

        else if (storeName === "expenses") {
          const expId = String(record.id);
          // Prevent double-posting: Staff Payroll already posts JE-PAY-{payId} from the staffPayroll store
          if (expId.startsWith("EXP-SAL-") || record.payrollId || record.source === "staffPayroll") return;
          const amt = num(record.amount || 0);
          if (amt <= 0) return;
          const pDate = record.date || record.createdAt || new Date().toISOString();
          const pmLower = String(record.paymentMethod || "").toLowerCase();

          // Non-cash Inventory Damage / Stock Audit Write-Off -> Dr 5200 (Shrinkage), Cr 1200 (Inventory)
          if (expId.startsWith("EXP-DMG-") || expId.startsWith("EXP-WO-") || expId.startsWith("EXP-AUD-") || pmLower.includes("write-off") || pmLower.includes("writeoff")) {
            await postJournalEntry({
              entryId: `JE-EXP-${expId}`,
              transactionRef: expId,
              sourceModule: "Expenses",
              postingDate: pDate,
              description: `Stock Write-Off: ${record.title || record.category || expId}`,
              lines: [
                { accountCode: "5200", debit: amt, credit: 0, memo: `${record.category || 'Damage Write-Off'}: ${record.title || ''}` },
                { accountCode: "1200", debit: 0, credit: amt, memo: `Inventory reduced via ${record.paymentMethod || 'Stock Write-Off'}` }
              ],
              referenceNo: expId
            });
            return;
          }

          // Non-cash Fixed Asset Depreciation -> Dr 5110 (Operating/Depreciation Expense), Cr 1300 (Fixed Assets)
          if (expId.startsWith("EXP-DEP-") || pmLower.includes("depreciation")) {
            await postJournalEntry({
              entryId: `JE-EXP-${expId}`,
              transactionRef: expId,
              sourceModule: "Expenses",
              postingDate: pDate,
              description: `Asset Depreciation: ${record.title || record.category || expId}`,
              lines: [
                { accountCode: "5110", debit: amt, credit: 0, memo: `Depreciation charge: ${record.title || ''}` },
                { accountCode: "1300", debit: 0, credit: amt, memo: `Accumulated depreciation offset` }
              ],
              referenceNo: expId
            });
            return;
          }

          let bankAcc = null;
          if (record.bankAccountId) bankAcc = await dbGet("bankAccounts", record.bankAccountId);
          const liquidCode = resolveLiquidAccountCode(record.paymentMethod, bankAcc);

          await postJournalEntry({
            entryId: `JE-EXP-${expId}`,
            transactionRef: expId,
            sourceModule: "Expenses",
            postingDate: pDate,
            description: `Expense: ${record.title || record.category || expId}`,
            lines: [
              { accountCode: "5110", debit: amt, credit: 0, memo: `${record.category || 'Operating'}: ${record.title || ''}` },
              { accountCode: liquidCode, debit: 0, credit: amt, memo: `Paid via ${record.paymentMethod || 'Cash'}` }
            ],
            referenceNo: expId
          });
        }

        else if (storeName === "income") {
          const incId = String(record.id);
          const amt = num(record.amount || 0);
          if (amt <= 0) return;
          const pDate = record.date || record.createdAt || new Date().toISOString();
          let bankAcc = null;
          if (record.bankAccountId) bankAcc = await dbGet("bankAccounts", record.bankAccountId);
          const liquidCode = resolveLiquidAccountCode(record.paymentMethod, bankAcc);

          await postJournalEntry({
            entryId: `JE-INC-${incId}`,
            transactionRef: incId,
            sourceModule: "Income",
            postingDate: pDate,
            description: `Other Income: ${record.title || record.category || incId}`,
            lines: [
              { accountCode: liquidCode, debit: amt, credit: 0, memo: `Received via ${record.paymentMethod || 'Cash'}` },
              { accountCode: "4100", debit: 0, credit: amt, memo: `${record.category || 'Income'}: ${record.title || ''}` }
            ],
            referenceNo: incId
          });
        }

        else if (storeName === "salesReturns") {
          const srId = String(record.id);
          const amt = num(record.total || record.totalReturnAmount || 0);
          if (amt <= 0) return;
          const pDate = record.date || record.createdAt || new Date().toISOString();
          const refMethod = String(record.refundMethod || "cash").toLowerCase();
          let creditCode = "1010";
          if (refMethod === "due_deduction" || refMethod === "due") {
            creditCode = "1100";
          } else if (refMethod === "bank" || refMethod === "mfs") {
            let bankAcc = record.bankAccountId ? await dbGet("bankAccounts", record.bankAccountId) : null;
            creditCode = resolveLiquidAccountCode(refMethod, bankAcc);
          }

          await postJournalEntry({
            entryId: `JE-SR-${srId}`,
            transactionRef: srId,
            sourceModule: "SalesReturn",
            postingDate: pDate,
            description: `Sales Return #${srId} (${record.customerName || 'Customer'})`,
            lines: [
              { accountCode: "4020", debit: amt, credit: 0, memo: `Sales Return #${srId}` },
              { accountCode: creditCode, debit: 0, credit: amt, memo: `Refund/Adjustment (${record.refundMethod || 'cash'})` }
            ],
            referenceNo: srId
          });

          // Also restore inventory & reduce COGS for returned items
          let retCogs = 0;
          for (const it of (record.items || [])) {
            const q = num(it.quantity || it.qty || 0);
            let cost = num(it.purchasePrice || it.costPrice || 0);
            if (cost <= 0 && it.productId) {
              const p = await dbGet("products", it.productId);
              if (p) cost = num(p.purchasePrice || 0);
            }
            retCogs = num(retCogs + num(q * cost));
          }
          if (retCogs > 0) {
            await postJournalEntry({
              entryId: `JE-SR-COGS-${srId}`,
              transactionRef: srId,
              sourceModule: "SalesReturn",
              postingDate: pDate,
              description: `Inventory Restocked from Sales Return #${srId}`,
              lines: [
                { accountCode: "1200", debit: retCogs, credit: 0, memo: `Inventory restocked - SR #${srId}` },
                { accountCode: "5010", debit: 0, credit: retCogs, memo: `COGS reduction - SR #${srId}` }
              ],
              referenceNo: srId
            });
          }
        }

        else if (storeName === "purchaseReturns") {
          const prId = String(record.id);
          const amt = num(record.total || record.totalReturnAmount || 0);
          if (amt <= 0) return;
          const pDate = record.date || record.createdAt || new Date().toISOString();
          const refMethod = String(record.refundMethod || "cash").toLowerCase();
          let debitCode = "1010";
          if (refMethod === "due_deduction" || refMethod === "due") {
            debitCode = "2010";
          } else if (refMethod === "bank" || refMethod === "mfs") {
            let bankAcc = record.bankAccountId ? await dbGet("bankAccounts", record.bankAccountId) : null;
            debitCode = resolveLiquidAccountCode(refMethod, bankAcc);
          }

          await postJournalEntry({
            entryId: `JE-PR-${prId}`,
            transactionRef: prId,
            sourceModule: "PurchaseReturn",
            postingDate: pDate,
            description: `Purchase Return #${prId} (${record.supplierName || 'Supplier'})`,
            lines: [
              { accountCode: debitCode, debit: amt, credit: 0, memo: `Supplier refund/adjustment (${record.refundMethod || 'cash'})` },
              { accountCode: "1200", debit: 0, credit: amt, memo: `Inventory returned to supplier - PR #${prId}` }
            ],
            referenceNo: prId
          });
        }

        else if (storeName === "capital") {
          const capId = String(record.id);
          const amt = num(record.amount || 0);
          if (amt <= 0) return;
          const pDate = record.date || record.createdAt || new Date().toISOString();
          let bankAcc = record.bankAccountId ? await dbGet("bankAccounts", record.bankAccountId) : null;
          const liquidCode = resolveLiquidAccountCode(record.paymentMethod, bankAcc);

          if (record.type === "Drawing") {
            await postJournalEntry({
              entryId: `JE-CAP-${capId}`,
              transactionRef: capId,
              sourceModule: "Capital",
              postingDate: pDate,
              description: `Owner Drawing: ${record.notes || capId}`,
              lines: [
                { accountCode: "3020", debit: amt, credit: 0, memo: `Owner personal withdrawal` },
                { accountCode: liquidCode, debit: 0, credit: amt, memo: `Withdrawn via ${record.paymentMethod || 'Cash'}` }
              ],
              referenceNo: capId
            });
          } else {
            await postJournalEntry({
              entryId: `JE-CAP-${capId}`,
              transactionRef: capId,
              sourceModule: "Capital",
              postingDate: pDate,
              description: `Owner Capital Injection: ${record.notes || capId}`,
              lines: [
                { accountCode: liquidCode, debit: amt, credit: 0, memo: `Invested via ${record.paymentMethod || 'Cash'}` },
                { accountCode: "3010", debit: 0, credit: amt, memo: `Owner's Capital contribution` }
              ],
              referenceNo: capId
            });
          }
        }

        else if (storeName === "fixedAssets") {
          const assetId = String(record.id);
          const cost = num(record.purchaseCost || 0);
          if (cost <= 0) return;
          const pDate = record.purchaseDate || record.createdAt || new Date().toISOString();
          const pm = String(record.paymentMethod || "Existing Asset");
          const pmLow = pm.toLowerCase();
          let creditCode = "3010";
          if (!pmLow.includes("existing") && !pmLow.includes("opening") && !pmLow.includes("capital") && !pmLow.includes("non-cash")) {
            let bankAcc = record.bankAccountId ? await dbGet("bankAccounts", record.bankAccountId) : null;
            creditCode = resolveLiquidAccountCode(pm, bankAcc);
          }

          await postJournalEntry({
            entryId: `JE-ASSET-${assetId}`,
            transactionRef: assetId,
            sourceModule: "FixedAsset",
            postingDate: pDate,
            description: `Fixed Asset: ${record.name || assetId} (${record.category || 'Equipment'})`,
            lines: [
              { accountCode: "1300", debit: cost, credit: 0, memo: `Fixed asset acquired: ${record.name || assetId}` },
              { accountCode: creditCode, debit: 0, credit: cost, memo: `Funded via ${pm}` }
            ],
            referenceNo: assetId
          });

          // If asset was sold or scrapped (Disposed), derecognize remaining Net Book Value & post proceeds + gain/loss
          if (record.status === "Disposed") {
            const dispAmt = num(record.disposalAmount || 0);
            const accDep = num(record.accumulatedDepreciation || 0);
            const nbv = Math.max(0, num(cost - accDep));
            const dispDate = record.disposalDate || record.updatedAt || pDate;
            const dispMethod = String(record.disposalMethod || "Scrap Write-Off");
            const dispBank = record.disposalBankAccountId ? await dbGet("bankAccounts", record.disposalBankAccountId) : null;
            const dispLiquid = resolveLiquidAccountCode(dispMethod, dispBank);
            const dispLines = [];
            if (dispAmt > 0 && !dispMethod.toLowerCase().includes("scrap")) {
              dispLines.push({ accountCode: dispLiquid, debit: dispAmt, credit: 0, memo: `Asset disposal proceeds (${dispMethod})` });
            }
            if (nbv > 0) {
              dispLines.push({ accountCode: "1300", debit: 0, credit: nbv, memo: `Derecognize disposed asset NBV` });
            }
            const gainLoss = num((dispMethod.toLowerCase().includes("scrap") ? 0 : dispAmt) - nbv);
            if (gainLoss > 0.005) {
              dispLines.push({ accountCode: "4100", debit: 0, credit: gainLoss, memo: `Gain on disposal of ${record.name || assetId}` });
            } else if (gainLoss < -0.005) {
              dispLines.push({ accountCode: "5110", debit: Math.abs(gainLoss), credit: 0, memo: `Loss on disposal of ${record.name || assetId}` });
            }
            if (dispLines.length >= 2) {
              await postJournalEntry({
                entryId: `JE-ASSET-DISP-${assetId}`,
                transactionRef: assetId,
                sourceModule: "FixedAsset",
                postingDate: dispDate,
                description: `Fixed Asset Disposal: ${record.name || assetId}`,
                lines: dispLines,
                referenceNo: assetId
              });
            }
          }
        }

        else if (storeName === "vat_ledger") {
          if (record.type !== "payment") return;
          const vatId = String(record.id);
          const amt = num(record.taxAmount || 0);
          if (amt <= 0) return;
          const pDate = record.date || record.createdAt || new Date().toISOString();
          let bankAcc = record.bankAccountId ? await dbGet("bankAccounts", record.bankAccountId) : null;
          const liquidCode = resolveLiquidAccountCode(record.paymentMethod || "Bank", bankAcc);

          await postJournalEntry({
            entryId: `JE-VAT-${vatId}`,
            transactionRef: vatId,
            sourceModule: "VatPayment",
            postingDate: pDate,
            description: `Govt VAT Treasury Challan #${record.challanNo || vatId}`,
            lines: [
              { accountCode: "2030", debit: amt, credit: 0, memo: `VAT paid to NBR Treasury #${record.challanNo || vatId}` },
              { accountCode: liquidCode, debit: 0, credit: amt, memo: `Paid via ${record.paymentMethod || 'Bank'}` }
            ],
            referenceNo: record.challanNo || vatId
          });
        }

        else if (storeName === "bankTransactions") {
          // Only post standalone manual bank deposits/withdrawals/transfers that are NOT already linked to a sale/purchase/expense/income/return/capital/payroll/loan/asset/vat
          const txId = String(record.id);
          const desc = String(record.description || record.source || record.destination || "");
          const refStr = String(record.refNo || "");
          // Skip the incoming half of a paired Account-to-Account Transfer because the outgoing half (BT-TRF-OUT-...) posts the balanced journal entry
          if (txId.startsWith("BT-TRF-IN-") || (record.isTransfer && record.transferDirection === "in")) return;

          const isAutoLinked = txId.startsWith("BT-EXP-") || txId.startsWith("BT-INC-") || txId.startsWith("BT-CAP-") ||
                               txId.startsWith("BT-DRAW-") || txId.startsWith("BT-SR-") || txId.startsWith("BT-PR-") ||
                               txId.startsWith("BT-REV-") || txId.startsWith("BT-CHQ-") || txId.startsWith("BT-WAR-") ||
                               txId.startsWith("BT-ASSET-") || txId.startsWith("BT-SAL-") || txId.startsWith("BT-LOAN-") ||
                               txId.startsWith("BT-VAT-") ||
                               refStr.startsWith("PAY-") || refStr.startsWith("SLN-") || refStr.startsWith("BULK-") ||
                               refStr.startsWith("CPAY-CHQ-") || refStr.startsWith("SPAY-CHQ-") || refStr.startsWith("INC-SRV-") ||
                               refStr.startsWith("AST-") || refStr.startsWith("VAT-") || refStr.startsWith("LREP-") ||
                               desc.includes("Invoice #") || desc.includes("Sale payment") || desc.includes("Purchase #") ||
                               desc.includes("Customer payment") || desc.includes("Supplier payment") ||
                               desc.includes("Staff Salary") || desc.includes("Monthly Salary") || desc.includes("Staff Payroll") ||
                               desc.includes("Staff Loan") || desc.includes("Service & Repair Charge") || desc.includes("cheque #") ||
                               desc.includes("NBR VAT") || desc.includes("VAT Deposit");
          if (isAutoLinked) return;

          // Check if refNo matches an existing operational record
          if (record.refNo) {
            const ref = String(record.refNo);
            const hasSale = await dbGet("sales", ref) || await dbGet("invoices", ref);
            const hasPur = await dbGet("purchases", ref);
            const hasPay = await dbGet("customerPayments", ref) || await dbGet("supplierPayments", ref);
            const hasHrOrFin = await dbGet("staffPayroll", ref) || await dbGet("staffLoans", ref) ||
                               await dbGet("expenses", ref) || await dbGet("income", ref) || await dbGet("fixedAssets", ref);
            if (hasSale || hasPur || hasPay || hasHrOrFin) return;
          }

          const amt = num(record.amount || 0);
          if (amt <= 0) return;
          const pDate = record.date || record.createdAt || new Date().toISOString();
          const bankAcc = record.accountId ? await dbGet("bankAccounts", record.accountId) : null;
          const bankCode = (bankAcc && (String(bankAcc.accountType || bankAcc.type || "").toUpperCase().includes("MFS") || String(bankAcc.bankName || "").toLowerCase().match(/bkash|nagad|rocket|upay/))) ? "1040" : "1030";
          const tType = String(record.type || "").toLowerCase();

          // Handle direct Account-to-Account (Bank <-> MFS) Transfer
          if (txId.startsWith("BT-TRF-OUT-") || (record.isTransfer && (tType === "withdraw" || tType === "withdrawal" || tType === "out"))) {
            const counterAcc = record.counterAccountId ? await dbGet("bankAccounts", record.counterAccountId) : null;
            const counterCode = (counterAcc && (String(counterAcc.accountType || counterAcc.type || "").toUpperCase().includes("MFS") || String(counterAcc.bankName || "").toLowerCase().match(/bkash|nagad|rocket|upay/))) ? "1040" : "1030";
            await postJournalEntry({
              entryId: `JE-BT-${txId}`,
              transactionRef: txId,
              sourceModule: "BankTransaction",
              postingDate: pDate,
              description: `Account Transfer (${record.bankName || 'Source'} → ${record.counterBankName || 'Destination'}): ${desc || txId}`,
              lines: [
                { accountCode: counterCode, debit: amt, credit: 0, memo: `Transfer In to ${record.counterBankName || 'Destination'}` },
                { accountCode: bankCode, debit: 0, credit: amt, memo: `Transfer Out from ${record.bankName || 'Source'}` }
              ],
              referenceNo: record.refNo || txId
            });
            return;
          }

          if (tType === "deposit" || tType === "in") {
            const isOpening = desc.toLowerCase().includes("opening") || String(record.source || "").toLowerCase().includes("opening");
            const creditAcc = isOpening ? "3010" : "1010";
            await postJournalEntry({
              entryId: `JE-BT-${txId}`,
              transactionRef: txId,
              sourceModule: "BankTransaction",
              postingDate: pDate,
              description: `Bank Deposit (${record.bankName || 'Bank'}): ${desc || txId}`,
              lines: [
                { accountCode: bankCode, debit: amt, credit: 0, memo: `Bank/MFS Deposit` },
                { accountCode: creditAcc, debit: 0, credit: amt, memo: isOpening ? `Opening Bank Capital` : `Cash deposited to Bank` }
              ],
              referenceNo: txId
            });
          } else if (tType === "withdraw" || tType === "withdrawal" || tType === "out") {
            await postJournalEntry({
              entryId: `JE-BT-${txId}`,
              transactionRef: txId,
              sourceModule: "BankTransaction",
              postingDate: pDate,
              description: `Bank Withdrawal (${record.bankName || 'Bank'}): ${desc || txId}`,
              lines: [
                { accountCode: "1010", debit: amt, credit: 0, memo: `Cash withdrawn from Bank` },
                { accountCode: bankCode, debit: 0, credit: amt, memo: `Bank/MFS Withdrawal` }
              ],
              referenceNo: txId
            });
          }
        }
      }

      // Synchronize baseline opening balances (Cash opening, Bank opening without BT, Product opening stock without purchase, Customer/Supplier opening due)
      async function syncBaselineEquityAndOpeningBalances() {
        await ensureChartOfAccounts();

        const sales = await dbGetAll("sales") || [];
        const purchases = await dbGetAll("purchases") || [];
        const payments = [];
        const expenses = await dbGetAll("expenses") || [];
        const income = await dbGetAll("income") || [];
        const salesReturns = await dbGetAll("salesReturns") || [];
        const purchaseReturns = await dbGetAll("purchaseReturns") || [];
        const capital = await dbGetAll("capital") || [];
        const bankAccounts = await dbGetAll("bankAccounts") || [];
        const bankTransactions = await dbGetAll("bankTransactions") || [];
        const customers = await dbGetAll("customers") || [];
        const suppliers = await dbGetAll("suppliers") || [];
        const products = await dbGetAll("products") || [];

        // 1. Opening Cash from settings if configured
        const openingCash = num(window.App?.settings?.openingCash || 0);
        if (openingCash > 0) {
          await postJournalEntry({
            entryId: "JE-OPENING-CASH",
            transactionRef: "OPENING-CASH",
            sourceModule: "OpeningBalance",
            postingDate: "2020-01-01T00:00:00.000Z",
            description: "Opening Cash in Hand Balance",
            lines: [
              { accountCode: "1010", debit: openingCash, credit: 0, memo: "Opening Cash in Hand" },
              { accountCode: "3010", debit: 0, credit: openingCash, memo: "Opening Owner's Capital (Cash)" }
            ],
            referenceNo: "OPENING-CASH"
          });
        } else {
          await removeJournalEntriesByRef("OpeningBalance", "OPENING-CASH");
        }

        // 2. Bank & MFS Accounts: Ensure Ledger 1030/1040 matches actual bankAccounts.currentBalance
        // Calculate what already hit 1030 and 1040 from non-OpeningBalance entries
        const allGl = await dbGetAll("generalLedger") || [];
        let posted1030 = 0;
        let posted1040 = 0;
        let posted1100 = 0;
        let posted2020 = 0;
        let posted2010 = 0;
        let posted1200 = 0;

        for (const g of allGl) {
          if (!g || g.sourceModule === "OpeningBalance") continue;
          const netDr = num((g.debit || 0) - (g.credit || 0));
          const netCr = num((g.credit || 0) - (g.debit || 0));
          if (g.accountCode === "1030") posted1030 = num(posted1030 + netDr);
          else if (g.accountCode === "1040") posted1040 = num(posted1040 + netDr);
          else if (g.accountCode === "1100") posted1100 = num(posted1100 + netDr);
          else if (g.accountCode === "2020") posted2020 = num(posted2020 + netCr);
          else if (g.accountCode === "2010") posted2010 = num(posted2010 + netCr);
          else if (g.accountCode === "1200") posted1200 = num(posted1200 + netDr);
        }

        let actualBankBal = 0;
        let actualMfsBal = 0;
        for (const b of bankAccounts) {
          if (!b) continue;
          const bal = num(b.currentBalance || 0);
          if (String(b.accountType).toUpperCase() === "MFS") actualMfsBal = num(actualMfsBal + bal);
          else actualBankBal = num(actualBankBal + bal);
        }

        const unpostedBankOpening = num(actualBankBal - posted1030);
        if (Math.abs(unpostedBankOpening) > 0.01) {
          await postJournalEntry({
            entryId: "JE-OPENING-BANK",
            transactionRef: "OPENING-BANK",
            sourceModule: "OpeningBalance",
            postingDate: "2020-01-01T00:00:00.000Z",
            description: "Opening Bank Account Balance",
            lines: unpostedBankOpening > 0 ? [
              { accountCode: "1030", debit: unpostedBankOpening, credit: 0, memo: "Opening Bank Balance" },
              { accountCode: "3010", debit: 0, credit: unpostedBankOpening, memo: "Opening Capital (Bank)" }
            ] : [
              { accountCode: "3010", debit: Math.abs(unpostedBankOpening), credit: 0, memo: "Opening Bank Adjustment" },
              { accountCode: "1030", debit: 0, credit: Math.abs(unpostedBankOpening), memo: "Opening Bank Balance" }
            ],
            referenceNo: "OPENING-BANK"
          });
        } else {
          await removeJournalEntriesByRef("OpeningBalance", "OPENING-BANK");
        }

        const unpostedMfsOpening = num(actualMfsBal - posted1040);
        if (Math.abs(unpostedMfsOpening) > 0.01) {
          await postJournalEntry({
            entryId: "JE-OPENING-MFS",
            transactionRef: "OPENING-MFS",
            sourceModule: "OpeningBalance",
            postingDate: "2020-01-01T00:00:00.000Z",
            description: "Opening MFS Account Balance",
            lines: unpostedMfsOpening > 0 ? [
              { accountCode: "1040", debit: unpostedMfsOpening, credit: 0, memo: "Opening MFS Balance" },
              { accountCode: "3010", debit: 0, credit: unpostedMfsOpening, memo: "Opening Capital (MFS)" }
            ] : [
              { accountCode: "3010", debit: Math.abs(unpostedMfsOpening), credit: 0, memo: "Opening MFS Adjustment" },
              { accountCode: "1040", debit: 0, credit: Math.abs(unpostedMfsOpening), memo: "Opening MFS Balance" }
            ],
            referenceNo: "OPENING-MFS"
          });
        } else {
          await removeJournalEntriesByRef("OpeningBalance", "OPENING-MFS");
        }

        // 3. Customer Receivables (1100) and Customer Advance Credit (2020)
        // Reclassify any net negative customer dueBalance from 1100 to 2020 or opening due
        let actualAr = 0;
        let actualCustAdv = 0;
        for (const c of customers) {
          if (!c) continue;
          const d = num(c.dueBalance || 0);
          if (d > 0) actualAr = num(actualAr + d);
          else if (d < 0) actualCustAdv = num(actualCustAdv + Math.abs(d));
        }

        // If a customer overpaid or an edited sale reduced due below 0, reclassify between 1100 and 2020
        const diffAr = num(actualAr - posted1100);
        const diffAdv = num(actualCustAdv - posted2020);
        if (Math.abs(diffAr) > 0.01 || Math.abs(diffAdv) > 0.01) {
          if (Math.abs(diffAr - diffAdv) <= 0.01 && diffAr > 0) {
            // Exact reclassification between AR (1100) and Customer Advance (2020)
            await postJournalEntry({
              entryId: "JE-OPENING-AR-ADV",
              transactionRef: "OPENING-AR-ADV",
              sourceModule: "OpeningBalance",
              postingDate: new Date().toISOString(),
              description: "Customer Advance Credit Reclassification (Overpayment / Credit Balance)",
              lines: [
                { accountCode: "1100", debit: diffAr, credit: 0, memo: "Reclassify negative receivable to Customer Advance Liability" },
                { accountCode: "2020", debit: 0, credit: diffAdv, memo: "Customer Advance Credit Liability" }
              ],
              referenceNo: "OPENING-AR-ADV"
            });
          } else {
            await removeJournalEntriesByRef("OpeningBalance", "OPENING-AR-ADV");
            if (Math.abs(diffAr) > 0.01) {
              await postJournalEntry({
                entryId: "JE-OPENING-AR",
                transactionRef: "OPENING-AR",
                sourceModule: "OpeningBalance",
                postingDate: "2020-01-01T00:00:00.000Z",
                description: "Opening Customer Receivable Balance",
                lines: diffAr > 0 ? [
                  { accountCode: "1100", debit: diffAr, credit: 0, memo: "Opening Customer Due" },
                  { accountCode: "3030", debit: 0, credit: diffAr, memo: "Opening Retained Equity (AR)" }
                ] : [
                  { accountCode: "3030", debit: Math.abs(diffAr), credit: 0, memo: "Opening AR Adjustment" },
                  { accountCode: "1100", debit: 0, credit: Math.abs(diffAr), memo: "Opening Customer Due Adjustment" }
                ],
                referenceNo: "OPENING-AR"
              });
            } else {
              await removeJournalEntriesByRef("OpeningBalance", "OPENING-AR");
            }
            if (Math.abs(diffAdv) > 0.01) {
              await postJournalEntry({
                entryId: "JE-OPENING-CUSTADV",
                transactionRef: "OPENING-CUSTADV",
                sourceModule: "OpeningBalance",
                postingDate: "2020-01-01T00:00:00.000Z",
                description: "Customer Advance Liability Adjustment",
                lines: diffAdv > 0 ? [
                  { accountCode: "3030", debit: diffAdv, credit: 0, memo: "Customer Advance Equity Offset" },
                  { accountCode: "2020", debit: 0, credit: diffAdv, memo: "Customer Advance Credit" }
                ] : [
                  { accountCode: "2020", debit: Math.abs(diffAdv), credit: 0, memo: "Customer Advance Reduction" },
                  { accountCode: "3030", debit: 0, credit: Math.abs(diffAdv), memo: "Customer Advance Equity Offset" }
                ],
                referenceNo: "OPENING-CUSTADV"
              });
            } else {
              await removeJournalEntriesByRef("OpeningBalance", "OPENING-CUSTADV");
            }
          }
        } else {
          await removeJournalEntriesByRef("OpeningBalance", "OPENING-AR-ADV");
          await removeJournalEntriesByRef("OpeningBalance", "OPENING-AR");
          await removeJournalEntriesByRef("OpeningBalance", "OPENING-CUSTADV");
        }

        // 4. Supplier Payables (2010)
        let actualAp = 0;
        for (const s of suppliers) {
          if (!s) continue;
          const d = num(s.dueBalance || 0);
          if (d > 0) actualAp = num(actualAp + d);
        }
        const diffAp = num(actualAp - posted2010);
        if (Math.abs(diffAp) > 0.01) {
          await postJournalEntry({
            entryId: "JE-OPENING-AP",
            transactionRef: "OPENING-AP",
            sourceModule: "OpeningBalance",
            postingDate: "2020-01-01T00:00:00.000Z",
            description: "Opening Supplier Payable Balance",
            lines: diffAp > 0 ? [
              { accountCode: "3030", debit: diffAp, credit: 0, memo: "Opening Retained Equity (AP)" },
              { accountCode: "2010", debit: 0, credit: diffAp, memo: "Opening Supplier Due" }
            ] : [
              { accountCode: "2010", debit: Math.abs(diffAp), credit: 0, memo: "Supplier Payable Adjustment" },
              { accountCode: "3030", debit: 0, credit: Math.abs(diffAp), memo: "Opening Retained Equity (AP)" }
            ],
            referenceNo: "OPENING-AP"
          });
        } else {
          await removeJournalEntriesByRef("OpeningBalance", "OPENING-AP");
        }

        // 5. Inventory Valuation (1200) for opening stock or manual stock adjustments
        let actualInvVal = 0;
        for (const p of products) {
          if (!p) continue;
          const st = num(p.currentStock || 0);
          const cost = num(p.purchasePrice || p.costPrice || 0);
          if (st > 0 && cost > 0) {
            actualInvVal = num(actualInvVal + num(st * cost));
          }
        }
        const diffInv = num(actualInvVal - posted1200);
        if (Math.abs(diffInv) > 0.01) {
          await postJournalEntry({
            entryId: "JE-OPENING-INV",
            transactionRef: "OPENING-INV",
            sourceModule: "OpeningBalance",
            postingDate: "2020-01-01T00:00:00.000Z",
            description: "Opening Inventory Stock Valuation / Stock Adjustment",
            lines: diffInv > 0 ? [
              { accountCode: "1200", debit: diffInv, credit: 0, memo: "Opening Inventory Asset Valuation" },
              { accountCode: "3030", debit: 0, credit: diffInv, memo: "Opening Inventory Equity" }
            ] : [
              { accountCode: "5200", debit: Math.abs(diffInv), credit: 0, memo: "Inventory Shrinkage / Write-Off" },
              { accountCode: "1200", debit: 0, credit: Math.abs(diffInv), memo: "Inventory Asset Reduction" }
            ],
            referenceNo: "OPENING-INV"
          });
        } else {
          await removeJournalEntriesByRef("OpeningBalance", "OPENING-INV");
        }
      }

      // Safe, Versioned, Non-Destructive Legacy Data Migration
      async function migrateLegacyDataToDoubleEntry(forceResync = false) {
        if (_isSyncingEngine) return;
        _isSyncingEngine = true;
        try {
          await ensureChartOfAccounts();

          const sales = await dbGetAll("sales") || [];
          const invoices = await dbGetAll("invoices") || [];
          const purchases = await dbGetAll("purchases") || [];
          const payments = [];
          const customerPayments = await dbGetAll("customerPayments") || [];
          const supplierPayments = await dbGetAll("supplierPayments") || [];
          const staffPayroll = await dbGetAll("staffPayroll") || [];
          const staffLoans = await dbGetAll("staffLoans") || [];
          const expenses = await dbGetAll("expenses") || [];
          const income = await dbGetAll("income") || [];
          const salesReturns = await dbGetAll("salesReturns") || [];
          const purchaseReturns = await dbGetAll("purchaseReturns") || [];
          const capital = await dbGetAll("capital") || [];
          const fixedAssets = await dbGetAll("fixedAssets") || [];
          const vatLedger = await dbGetAll("vat_ledger") || [];
          const bankTransactions = await dbGetAll("bankTransactions") || [];

          // Deduplicate sales & invoices by invoiceNo / id
          const saleMap = new Map();
          for (const inv of invoices) {
            if (inv && (inv.invoiceNo || inv.id)) saleMap.set(String(inv.invoiceNo || inv.id), inv);
          }
          for (const s of sales) {
            if (s && (s.invoiceNo || s.id)) saleMap.set(String(s.invoiceNo || s.id), s);
          }

          if (forceResync) {
            const existingJe = await dbGetAll("journalEntries") || [];
            for (const je of existingJe) {
              if (je && je.sourceModule !== "Manual") {
                await rawDelete("journalEntries", je.id);
              }
            }
            const existingGl = await dbGetAll("generalLedger") || [];
            for (const gl of existingGl) {
              if (gl && gl.sourceModule !== "Manual") {
                await rawDelete("generalLedger", gl.id);
              }
            }
          }

          for (const s of saleMap.values()) await syncOperationalRecordToJournal("sales", s);
          for (const p of purchases) await syncOperationalRecordToJournal("purchases", p);
          for (const pay of payments) await syncOperationalRecordToJournal("payments", pay);
          for (const cp of customerPayments) await syncOperationalRecordToJournal("customerPayments", cp);
          for (const sp of supplierPayments) await syncOperationalRecordToJournal("supplierPayments", sp);
          for (const pr of staffPayroll) await syncOperationalRecordToJournal("staffPayroll", pr);
          for (const sl of staffLoans) await syncOperationalRecordToJournal("staffLoans", sl);
          for (const exp of expenses) await syncOperationalRecordToJournal("expenses", exp);
          for (const inc of income) await syncOperationalRecordToJournal("income", inc);
          for (const sr of salesReturns) await syncOperationalRecordToJournal("salesReturns", sr);
          for (const pr of purchaseReturns) await syncOperationalRecordToJournal("purchaseReturns", pr);
          for (const cap of capital) await syncOperationalRecordToJournal("capital", cap);
          for (const fa of fixedAssets) await syncOperationalRecordToJournal("fixedAssets", fa);
          for (const vt of vatLedger) await syncOperationalRecordToJournal("vat_ledger", vt);
          for (const bt of bankTransactions) await syncOperationalRecordToJournal("bankTransactions", bt);

          await syncBaselineEquityAndOpeningBalances();

          await rawPut("accountingMigrations", {
            id: "MIGRATION-V16-DOUBLE-ENTRY",
            version: 16,
            status: "Completed",
            migratedCounts: {
              sales: saleMap.size,
              purchases: purchases.length,
              payments: payments.length,
              customerPayments: customerPayments.length,
              supplierPayments: supplierPayments.length,
              staffPayroll: staffPayroll.length,
              staffLoans: staffLoans.length,
              expenses: expenses.length,
              income: income.length,
              salesReturns: salesReturns.length,
              purchaseReturns: purchaseReturns.length,
              capital: capital.length,
              fixedAssets: fixedAssets.length
            },
            completedAt: new Date().toISOString()
          });
        } finally {
          _isSyncingEngine = false;
        }
      }

      // Query General Ledger for an account or all accounts
      async function getGeneralLedger(accountCode = null, options = {}) {
        await ensureChartOfAccounts();
        const coa = await dbGetAll("chartOfAccounts") || [];
        const allGl = await dbGetAll("generalLedger") || [];
        const { startDate, endDate, referenceFilter, sourceModule } = options || {};

        const startMs = startDate ? new Date(startDate).setHours(0, 0, 0, 0) : null;
        const endMs = endDate ? new Date(endDate).setHours(23, 59, 59, 999) : null;
        const refQuery = referenceFilter ? String(referenceFilter).trim().toLowerCase() : "";

        const filteredAccounts = accountCode
          ? coa.filter(a => String(a.code) === String(accountCode))
          : coa;

        const ledgersByAccount = {};
        for (const acc of filteredAccounts) {
          const code = String(acc.code);
          const isDebitNormal = acc.normalBalance === "Debit";
          const accRows = allGl
            .filter(r => r && String(r.accountCode) === code && r.postingStatus === "Posted")
            .sort((a, b) => new Date(a.postingDate || a.createdAt || 0) - new Date(b.postingDate || b.createdAt || 0));

          let openingBalance = num(acc.openingBalance || 0);
          let periodDebit = 0;
          let periodCredit = 0;
          let runningBalance = openingBalance;
          const entries = [];

          for (const r of accRows) {
            const rowMs = new Date(r.postingDate || r.createdAt || 0).getTime();
            const dr = num(r.debit || 0);
            const cr = num(r.credit || 0);
            const delta = isDebitNormal ? num(dr - cr) : num(cr - dr);

            if (startMs && rowMs < startMs) {
              openingBalance = num(openingBalance + delta);
              runningBalance = openingBalance;
              continue;
            }
            if (endMs && rowMs > endMs) continue;
            if (sourceModule && r.sourceModule !== sourceModule) continue;
            if (refQuery) {
              const hay = `${r.transactionRef || ""} ${r.referenceNo || ""} ${r.description || ""} ${r.sourceModule || ""}`.toLowerCase();
              if (!hay.includes(refQuery)) continue;
            }

            periodDebit = num(periodDebit + dr);
            periodCredit = num(periodCredit + cr);
            runningBalance = num(runningBalance + delta);

            entries.push({
              ...r,
              debit: dr,
              credit: cr,
              runningBalance
            });
          }

          ledgersByAccount[code] = {
            account: acc,
            openingBalance,
            periodDebit,
            periodCredit,
            closingBalance: runningBalance,
            entries
          };
        }

        return accountCode ? (ledgersByAccount[String(accountCode)] || null) : ledgersByAccount;
      }

      // Generate Trial Balance directly from General Ledger
      async function getTrialBalance(options = {}) {
        const ledgers = await getGeneralLedger(null, options);
        const rows = [];
        let totalOpeningDebit = 0;
        let totalOpeningCredit = 0;
        let totalPeriodDebit = 0;
        let totalPeriodCredit = 0;
        let totalClosingDebit = 0;
        let totalClosingCredit = 0;

        for (const code of Object.keys(ledgers).sort()) {
          const l = ledgers[code];
          const acc = l.account;
          const isDebitNormal = acc.normalBalance === "Debit";

          const openBal = num(l.openingBalance);
          const openDr = (isDebitNormal && openBal > 0) ? openBal : (!isDebitNormal && openBal < 0 ? Math.abs(openBal) : 0);
          const openCr = (!isDebitNormal && openBal > 0) ? openBal : (isDebitNormal && openBal < 0 ? Math.abs(openBal) : 0);

          const perDr = num(l.periodDebit);
          const perCr = num(l.periodCredit);

          const closeBal = num(l.closingBalance);
          const closeDr = (isDebitNormal && closeBal > 0) ? closeBal : (!isDebitNormal && closeBal < 0 ? Math.abs(closeBal) : 0);
          const closeCr = (!isDebitNormal && closeBal > 0) ? closeBal : (isDebitNormal && closeBal < 0 ? Math.abs(closeBal) : 0);

          if (openDr === 0 && openCr === 0 && perDr === 0 && perCr === 0 && closeDr === 0 && closeCr === 0) {
            continue;
          }

          totalOpeningDebit = num(totalOpeningDebit + openDr);
          totalOpeningCredit = num(totalOpeningCredit + openCr);
          totalPeriodDebit = num(totalPeriodDebit + perDr);
          totalPeriodCredit = num(totalPeriodCredit + perCr);
          totalClosingDebit = num(totalClosingDebit + closeDr);
          totalClosingCredit = num(totalClosingCredit + closeCr);

          rows.push({
            accountCode: code,
            accountName: acc.nameEn,
            accountNameBn: acc.nameBn,
            accountType: acc.type,
            normalBalance: acc.normalBalance,
            openingDebit: openDr,
            openingCredit: openCr,
            periodDebit: perDr,
            periodCredit: perCr,
            closingDebit: closeDr,
            closingCredit: closeCr,
            closingBalance: closeBal
          });
        }

        const difference = num(Math.abs(totalClosingDebit - totalClosingCredit));
        const periodDifference = num(Math.abs(totalPeriodDebit - totalPeriodCredit));
        const isBalanced = difference <= 0.01 && periodDifference <= 0.01;

        return {
          rows,
          totalOpeningDebit,
          totalOpeningCredit,
          totalPeriodDebit,
          totalPeriodCredit,
          totalDebit: totalClosingDebit,
          totalCredit: totalClosingCredit,
          difference,
          periodDifference,
          isBalanced
        };
      }

      // Generate Profit & Loss Statement directly from General Ledger
      async function getProfitAndLoss(options = {}) {
        const ledgers = await getGeneralLedger(null, options);
        const bal = (code) => ledgers[code] ? num(ledgers[code].closingBalance) : 0;

        const salesRevenue = bal("4010");
        const salesReturns = bal("4020");
        const salesDiscounts = bal("4030");
        const netSales = num(salesRevenue - salesReturns - salesDiscounts);

        const grossCogs = bal("5010");
        const purchaseDiscounts = bal("5020");
        const cogs = num(grossCogs - purchaseDiscounts);

        const grossProfit = num(netSales - cogs);
        const otherIncome = bal("4100");
        const operatingExpenses = bal("5110");
        const inventoryShrinkage = bal("5200");
        const totalExpenses = num(operatingExpenses + inventoryShrinkage);

        const netProfit = num(grossProfit + otherIncome - totalExpenses);

        return {
          salesRevenue,
          salesReturns,
          salesDiscounts,
          netSales,
          cogs,
          grossProfit,
          otherIncome,
          operatingExpenses,
          inventoryShrinkage,
          totalExpenses,
          netProfit
        };
      }

      // Generate Balance Sheet directly from General Ledger & P&L
      async function getBalanceSheet(options = {}) {
        const ledgers = await getGeneralLedger(null, options);
        const pnl = await getProfitAndLoss(options);
        const bal = (code) => ledgers[code] ? num(ledgers[code].closingBalance) : 0;

        const cashInHand = bal("1010");
        const pettyCash = bal("1020");
        const bankAccounts = bal("1030");
        const mfsAccounts = bal("1040");
        const accountsReceivable = bal("1100");
        const supplierAdvance = bal("1150");
        const inventory = bal("1200");
        const fixedAssets = bal("1300");

        const currentAssets = num(cashInHand + pettyCash + bankAccounts + mfsAccounts + accountsReceivable + supplierAdvance + inventory);
        const nonCurrentAssets = num(fixedAssets);
        const totalAssets = num(currentAssets + nonCurrentAssets);

        const accountsPayable = bal("2010");
        const customerAdvance = bal("2020");
        const taxPayable = bal("2030");
        const shortTermLoans = bal("2100");
        const longTermLiabilities = bal("2200");

        const currentLiabilities = num(accountsPayable + customerAdvance + taxPayable + shortTermLoans);
        const totalLiabilities = num(currentLiabilities + longTermLiabilities);

        const ownersCapital = bal("3010");
        const ownersDrawings = bal("3020");
        const retainedEarnings = bal("3030");
        const currentPeriodProfit = num(pnl.netProfit);

        const totalEquity = num(ownersCapital + retainedEarnings + currentPeriodProfit - ownersDrawings);
        const totalLiabilitiesAndEquity = num(totalLiabilities + totalEquity);
        const difference = num(Math.abs(totalAssets - totalLiabilitiesAndEquity));
        const isBalanced = difference <= 0.01;

        return {
          assets: {
            cashInHand,
            pettyCash,
            totalCash: num(cashInHand + pettyCash),
            bankAccounts,
            mfsAccounts,
            totalBankAndMfs: num(bankAccounts + mfsAccounts),
            accountsReceivable,
            supplierAdvance,
            inventory,
            currentAssets,
            fixedAssets,
            nonCurrentAssets,
            totalAssets
          },
          liabilities: {
            accountsPayable,
            customerAdvance,
            taxPayable,
            shortTermLoans,
            currentLiabilities,
            longTermLiabilities,
            totalLiabilities
          },
          equity: {
            ownersCapital,
            retainedEarnings,
            currentPeriodProfit,
            ownersDrawings,
            totalEquity
          },
          totalAssets,
          totalLiabilities,
          totalEquity,
          totalLiabilitiesAndEquity,
          difference,
          isBalanced
        };
      }

      // Generate Cash Flow Statement directly from General Ledger liquid accounts (1010, 1020, 1030, 1040)
      async function getCashFlowStatement(options = {}) {
        const allGl = await dbGetAll("generalLedger") || [];
        const liquidCodes = new Set(["1010", "1020", "1030", "1040"]);

        let openingCashAndBank = 0;
        let operatingInflows = 0;
        let operatingOutflows = 0;
        let investingInflows = 0;
        let investingOutflows = 0;
        let financingInflows = 0;
        let financingOutflows = 0;

        for (const r of allGl) {
          if (!r || !liquidCodes.has(String(r.accountCode)) || r.postingStatus !== "Posted") continue;
          const dr = num(r.debit || 0);
          const cr = num(r.credit || 0);
          const mod = String(r.sourceModule || "");

          if (mod === "OpeningBalance") {
            openingCashAndBank = num(openingCashAndBank + dr - cr);
          } else if (mod === "Capital") {
            financingInflows = num(financingInflows + dr);
            financingOutflows = num(financingOutflows + cr);
          } else if (mod === "FixedAsset") {
            investingInflows = num(investingInflows + dr);
            investingOutflows = num(investingOutflows + cr);
          } else if (mod === "BankTransaction") {
            // Internal transfer between Cash (1010) and Bank (1030/1040) nets to 0 across total liquid pool,
            // while external capital deposit hits 3010
            operatingInflows = num(operatingInflows + dr);
            operatingOutflows = num(operatingOutflows + cr);
          } else {
            operatingInflows = num(operatingInflows + dr);
            operatingOutflows = num(operatingOutflows + cr);
          }
        }

        const netOperatingCashFlow = num(operatingInflows - operatingOutflows);
        const netInvestingCashFlow = num(investingInflows - investingOutflows);
        const netFinancingCashFlow = num(financingInflows - financingOutflows);
        const netCashMovement = num(netOperatingCashFlow + netInvestingCashFlow + netFinancingCashFlow);
        const closingCashAndBank = num(openingCashAndBank + netCashMovement);

        return {
          openingCashAndBank,
          operatingInflows,
          operatingOutflows,
          netOperatingCashFlow,
          investingInflows,
          investingOutflows,
          netInvestingCashFlow,
          financingInflows,
          financingOutflows,
          netFinancingCashFlow,
          netCashMovement,
          closingCashAndBank
        };
      }

      // Compute operational Cash in Hand from operational stores (independent of GL for cross-check)
      async function computeOperationalCashBalance() {
        const openingCash = num(window.App?.settings?.openingCash || 0);
        const sales = await dbGetAll("sales") || [];
        const invoices = await dbGetAll("invoices") || [];
        const purchases = await dbGetAll("purchases") || [];
        const payments = [];
        const customerPayments = await dbGetAll("customerPayments") || [];
        const supplierPayments = await dbGetAll("supplierPayments") || [];
        const staffPayroll = await dbGetAll("staffPayroll") || [];
        const staffLoans = await dbGetAll("staffLoans") || [];
        const expenses = await dbGetAll("expenses") || [];
        const income = await dbGetAll("income") || [];
        const salesReturns = await dbGetAll("salesReturns") || [];
        const purchaseReturns = await dbGetAll("purchaseReturns") || [];
        const capital = await dbGetAll("capital") || [];
        const fixedAssets = await dbGetAll("fixedAssets") || [];
        const vatLedger = await dbGetAll("vat_ledger") || [];
        const bankTransactions = await dbGetAll("bankTransactions") || [];

        const isDigital = (m) => {
          if (!m) return false;
          const s = String(m).trim().toLowerCase();
          return s === "due" || s === "adjustment" || s.includes("due_deduction") || s.includes("due deduction") || s.includes("bank") || s.includes("bkash") || s.includes("nagad") || s.includes("rocket") || s.includes("upay") || s.includes("card") || s.includes("mfs") || s.includes("cheque") || s.includes("digital") || s.includes("write-off") || s.includes("writeoff") || s.includes("depreciation") || s.includes("non-cash") || s.includes("owner capital") || s.includes("existing") || s.includes("opening");
        };

        // Deduplicate sales and invoices
        const saleMap = new Map();
        for (const inv of invoices) {
          if (inv && (inv.invoiceNo || inv.id)) saleMap.set(String(inv.invoiceNo || inv.id), inv);
        }
        for (const s of sales) {
          if (s && (s.invoiceNo || s.id)) saleMap.set(String(s.invoiceNo || s.id), s);
        }

        let cash = openingCash;
        for (const s of saleMap.values()) {
          if (!s) continue;
          const grand = num(s.grandTotal ?? s.total ?? 0);
          const paid = num(Math.min(num(s.paidAmount ?? s.paid ?? 0), grand));
          if (paid <= 0) continue;

          if (s.paymentMethod === "Split" && s.splitPayment) {
            const sp = normalizeSplitPayment(grand, paid, s.splitPayment);
            cash = num(cash + sp.netCash + sp.remainder);
          } else if (isDigital(s.paymentMethod)) {
            // digital payment, skip cash
          } else {
            cash = num(cash + paid);
          }
        }

        for (const p of purchases) {
          if (!p) continue;
          const grand = num(p.grandTotal ?? p.total ?? 0);
          const paid = num(Math.min(num(p.paidAmount ?? p.paid ?? 0), grand));
          if (paid > 0 && !isDigital(p.paymentMethod)) {
            cash = num(cash - paid);
          }
        }

        for (const pay of payments) {
          if (pay && !isDigital(pay.paymentMethod || pay.method)) {
            const amt = num(pay.amount || 0);
            const isCust = (pay.type === "customer" || pay.type === "Customer Payment" || pay.customerId) && !pay.supplierId;
            cash = num(cash + (isCust ? amt : -amt));
          }
        }

        for (const cp of customerPayments) {
          if (cp && !isDigital(cp.paymentMethod || cp.method)) {
            const amt = num(cp.amount || 0);
            cash = num(cash + amt);
          }
        }

        for (const sp of supplierPayments) {
          if (sp && !isDigital(sp.paymentMethod || sp.method)) {
            const amt = num(sp.amount || 0);
            cash = num(cash - amt);
          }
        }

        for (const pr of staffPayroll) {
          if (pr && !isDigital(pr.paymentMethod)) {
            cash = num(cash - num(pr.amount || 0));
          }
        }

        for (const l of staffLoans) {
          if (l && !isDigital(l.paymentMethod)) {
            cash = num(cash - num(l.loanAmount ?? l.principalAmount ?? l.amount ?? 0));
          }
          if (l && Array.isArray(l.repayments)) {
            for (const rep of l.repayments) {
              if (rep && !isDigital(rep.paymentMethod)) {
                cash = num(cash + num(rep.amount || 0));
              }
            }
          }
        }

        for (const exp of expenses) {
          if (!exp) continue;
          const expId = String(exp.id || "");
          // Skip payroll mirror expenses because staffPayroll already deducts them above
          if (expId.startsWith("EXP-SAL-") || exp.payrollId || exp.source === "staffPayroll") continue;
          if (!isDigital(exp.paymentMethod)) cash = num(cash - num(exp.amount || 0));
        }

        for (const inc of income) {
          if (inc && !isDigital(inc.paymentMethod)) cash = num(cash + num(inc.amount || 0));
        }

        for (const sr of salesReturns) {
          if (sr && !isDigital(sr.refundMethod)) {
            cash = num(cash - num(sr.total || sr.totalReturnAmount || 0));
          }
        }

        for (const pr of purchaseReturns) {
          if (pr && !isDigital(pr.refundMethod)) {
            cash = num(cash + num(pr.total || pr.totalReturnAmount || 0));
          }
        }

        for (const cap of capital) {
          if (cap && !isDigital(cap.paymentMethod)) {
            const amt = num(cap.amount || 0);
            cash = num(cash + (cap.type === "Drawing" ? -amt : amt));
          }
        }

        for (const fa of fixedAssets) {
          if (fa && fa.paymentMethod && !isDigital(fa.paymentMethod)) {
            cash = num(cash - num(fa.purchaseCost || 0));
          }
          if (fa && fa.status === "Disposed" && (parseFloat(fa.disposalAmount) || 0) > 0 && !isDigital(fa.disposalMethod) && !String(fa.disposalMethod || "").toLowerCase().includes("scrap")) {
            cash = num(cash + num(fa.disposalAmount || 0));
          }
        }

        for (const vt of vatLedger) {
          if (vt && vt.type === "payment" && !isDigital(vt.paymentMethod)) {
            cash = num(cash - num(vt.taxAmount || 0));
          }
        }

        for (const bt of bankTransactions) {
          if (!bt) continue;
          const txId = String(bt.id || "");
          const refStr = String(bt.refNo || "");
          const desc = String(bt.description || bt.source || bt.destination || "");
          const isAuto = bt.isTransfer || txId.startsWith("BT-TRF-") || txId.startsWith("BT-EMI-") ||
                         txId.startsWith("BT-EXP-") || txId.startsWith("BT-INC-") || txId.startsWith("BT-CAP-") ||
                         txId.startsWith("BT-DRAW-") || txId.startsWith("BT-SR-") || txId.startsWith("BT-PR-") ||
                         txId.startsWith("BT-REV-") || txId.startsWith("BT-CHQ-") || txId.startsWith("BT-WAR-") ||
                         txId.startsWith("BT-ASSET-") || txId.startsWith("BT-SAL-") || txId.startsWith("BT-LOAN-") ||
                         txId.startsWith("BT-VAT-") ||
                         refStr.startsWith("PAY-") || refStr.startsWith("SLN-") || refStr.startsWith("BULK-") ||
                         refStr.startsWith("CPAY-CHQ-") || refStr.startsWith("SPAY-CHQ-") || refStr.startsWith("INC-SRV-") ||
                         refStr.startsWith("AST-") || refStr.startsWith("VAT-") || refStr.startsWith("LREP-") ||
                         desc.includes("Invoice #") || desc.includes("Sale payment") || desc.includes("Purchase #") ||
                         desc.includes("Customer payment") || desc.includes("Supplier payment") ||
                         desc.includes("Staff Salary") || desc.includes("Monthly Salary") || desc.includes("Staff Payroll") ||
                         desc.includes("Staff Loan") || desc.includes("Service & Repair Charge") || desc.includes("cheque #") ||
                         desc.includes("NBR VAT") || desc.includes("VAT Deposit") ||
                         desc.toLowerCase().includes("opening") || String(bt.source || "").toLowerCase().includes("opening");
          if (isAuto) continue;
          const amt = num(bt.amount || 0);
          const tType = String(bt.type || "").toLowerCase();
          if (tType === "deposit" || tType === "in") cash = num(cash - amt);
          else if (tType === "withdraw" || tType === "withdrawal" || tType === "out") cash = num(cash + amt);
        }

        return cash;
      }

      // 14-Point Read-Only Financial Reconciliation Audit (NEVER mutates data)
      async function runReadOnlyReconciliationAudit() {
        await ensureChartOfAccounts();
        const tb = await getTrialBalance();
        const pnl = await getProfitAndLoss();
        const bs = await getBalanceSheet();
        const cf = await getCashFlowStatement();

        const sales = await dbGetAll("sales") || [];
        const purchases = await dbGetAll("purchases") || [];
        const expenses = await dbGetAll("expenses") || [];
        const income = await dbGetAll("income") || [];
        const customers = await dbGetAll("customers") || [];
        const suppliers = await dbGetAll("suppliers") || [];
        const products = await dbGetAll("products") || [];
        const bankAccounts = await dbGetAll("bankAccounts") || [];

        const opCash = await computeOperationalCashBalance();
        const glCash = num(bs.assets.totalCash);

        let opBankMfs = 0;
        for (const b of bankAccounts) {
          if (b) opBankMfs = num(opBankMfs + num(b.currentBalance || 0));
        }
        const glBankMfs = num(bs.assets.totalBankAndMfs);

        let opCustDue = 0;
        let opCustAdv = 0;
        for (const c of customers) {
          if (!c) continue;
          const d = num(c.dueBalance || 0);
          if (d > 0) opCustDue = num(opCustDue + d);
          else if (d < 0) opCustAdv = num(opCustAdv + Math.abs(d));
        }
        const glAr = num(bs.assets.accountsReceivable);
        const glCustAdv = num(bs.liabilities.customerAdvance);

        let opSuppDue = 0;
        for (const s of suppliers) {
          if (!s) continue;
          const d = num(s.dueBalance || 0);
          if (d > 0) opSuppDue = num(opSuppDue + d);
        }
        const glAp = num(bs.liabilities.accountsPayable);

        let opInvVal = 0;
        for (const p of products) {
          if (!p) continue;
          const st = num(p.currentStock || 0);
          const cost = num(p.purchasePrice || p.costPrice || 0);
          if (st > 0 && cost > 0) opInvVal = num(opInvVal + num(st * cost));
        }
        const glInv = num(bs.assets.inventory);

        let opGrossSales = 0;
        for (const s of sales) {
          if (!s) continue;
          const grand = num(s.grandTotal ?? s.total ?? 0);
          const disc = num(s.discount || 0);
          const tax = num(s.taxAmount || s.tax || 0);
          opGrossSales = num(opGrossSales + num(grand + disc - tax));
        }

        let opPurchasesTotal = 0;
        for (const p of purchases) {
          if (p) opPurchasesTotal = num(opPurchasesTotal + num(p.grandTotal ?? p.total ?? 0));
        }
        const allGl = await dbGetAll("generalLedger") || [];
        let glPurchaseDebits = 0;
        for (const g of allGl) {
          if (g && g.accountCode === "1200" && g.sourceModule === "Purchases") {
            glPurchaseDebits = num(glPurchaseDebits + num(g.debit || 0));
          }
        }

        let opExpensesTotal = 0;
        for (const e of expenses) {
          if (e) opExpensesTotal = num(opExpensesTotal + num(e.amount || 0));
        }

        let opIncomeTotal = 0;
        for (const i of income) {
          if (i) opIncomeTotal = num(opIncomeTotal + num(i.amount || 0));
        }

        const makeCheck = (id, name, nameBn, expected, actual, causeIfFailed, fixIfFailed) => {
          const exp = num(expected);
          const act = num(actual);
          const diff = num(Math.abs(exp - act));
          const passed = diff <= 0.01;
          return {
            id,
            name,
            nameBn,
            expected: exp,
            actual: act,
            difference: diff,
            passed,
            status: passed ? "PASS" : "FAIL",
            cause: passed ? "Matched" : causeIfFailed,
            recommendation: passed ? "None" : fixIfFailed
          };
        };

        const checks = [
          makeCheck(1, "Cash Operational Balance vs Cash GL (1010+1020)", "ক্যাশ ব্যালেন্স বনাম ক্যাশ লেজার (1010+1020)", opCash, glCash, "Cash transaction not posted to General Ledger", "Run Authorized Ledger Sync"),
          makeCheck(2, "Bank & MFS Accounts vs Bank/MFS GL (1030+1040)", "ব্যাংক ও MFS ব্যালেন্স বনাম লেজার (1030+1040)", opBankMfs, glBankMfs, "Bank/MFS balance out of sync with General Ledger", "Run Authorized Ledger Sync"),
          makeCheck(3, "Customer Receivables vs AR GL (1100)", "কাস্টমার বকেয়া বনাম প্রাপ্য হিসাব লেজার (1100)", opCustDue, glAr, "Customer dueBalance differs from AR Ledger 1100", "Recalculate Customer Due & Sync GL"),
          makeCheck(4, "Customer Advance Credit vs Liability GL (2020)", "কাস্টমার অগ্রিম জমা বনাম দায় লেজার (2020)", opCustAdv, glCustAdv, "Customer advance credit differs from Liability 2020", "Reclassify Customer Advance to 2020"),
          makeCheck(5, "Supplier Payables vs AP GL (2010)", "সাপ্লায়ার বকেয়া বনাম প্রদেয় হিসাব লেজার (2010)", opSuppDue, glAp, "Supplier dueBalance differs from AP Ledger 2010", "Recalculate Supplier Due & Sync GL"),
          makeCheck(6, "Inventory Valuation vs Inventory GL (1200)", "স্টক ভ্যালুয়েশন বনাম ইনভেন্টরি লেজার (1200)", opInvVal, glInv, "Product stock * purchasePrice differs from Inventory Asset 1200", "Sync Inventory Valuation to GL"),
          makeCheck(7, "Sales Invoices Total vs Sales Revenue GL (4010)", "বিক্রয় চালান মোট বনাম বিক্রয় রাজস্ব লেজার (4010)", opGrossSales, pnl.salesRevenue, "Sales invoice missing from Journal Entries", "Repost Sales Invoices to Journal"),
          makeCheck(8, "Purchase Invoices Total vs Inventory Purchases GL", "ক্রয় চালান মোট বনাম ইনভেন্টরি ক্রয় লেজার", opPurchasesTotal, glPurchaseDebits, "Purchase invoice missing from Journal Entries", "Repost Purchase Invoices to Journal"),
          makeCheck(9, "Expense Records Total vs Operating Expenses GL (5110)", "খরচের রেকর্ড বনাম পরিচালন খরচ লেজার (5110)", opExpensesTotal, pnl.operatingExpenses, "Expense record missing from Journal Entries", "Repost Expenses to Journal"),
          makeCheck(10, "Other Income Records vs Other Income GL (4100)", "অন্যান্য আয় বনাম আয় লেজার (4100)", opIncomeTotal, pnl.otherIncome, "Income record missing from Journal Entries", "Repost Income to Journal"),
          makeCheck(11, "Trial Balance Total Debit vs Total Credit", "ট্রায়াল ব্যালেন্স মোট ডেবিট বনাম মোট ক্রেডিট", tb.totalDebit, tb.totalCredit, "Unbalanced journal entry or corrupted ledger row", "Audit & Rebuild General Ledger from Posted JEs"),
          makeCheck(12, "Profit & Loss Net Profit vs Ledger Revenue - Expenses", "লাভ-ক্ষতি নিট মুনাফা বনাম লেজার রাজস্ব - ব্যয়", num(pnl.netSales + pnl.otherIncome - pnl.cogs - pnl.totalExpenses), pnl.netProfit, "P&L formula discrepancy", "Refresh Financial Statements"),
          makeCheck(13, "Balance Sheet Total Assets vs Liabilities + Equity", "ব্যালেন্স শিট মোট সম্পদ বনাম মোট দায় + ইক্যুইটি", bs.totalAssets, bs.totalLiabilitiesAndEquity, "Accounting equation out of balance", "Run Authorized Double-Entry Sync"),
          makeCheck(14, "Cash Flow Closing Liquid Balance vs Cash + Bank + MFS", "ক্যাশ ফ্লো সমাপনী ব্যালেন্স বনাম প্রকৃত ক্যাশ ও ব্যাংক", num(opCash + opBankMfs), cf.closingCashAndBank, "Cash flow statement liquid total differs from actual Cash + Bank", "Sync Liquid Account Transactions")
        ];

        const passedCount = checks.filter(c => c.passed).length;
        const failedCount = checks.length - passedCount;

        return {
          timestamp: new Date().toISOString(),
          totalChecks: checks.length,
          passedCount,
          failedCount,
          allPassed: failedCount === 0,
          checks,
          trialBalance: tb,
          profitAndLoss: pnl,
          balanceSheet: bs,
          cashFlow: cf
        };
      }

      // User-Authorized Reconciliation Repair (Explicitly separated from read-only audit)
      async function executeAuthorizedReconciliationRepair() {
        // 1. Reconcile operational sub-ledgers if App.reconcileAll exists
        if (window.App && typeof window.App.reconcileAll === "function") {
          await window.App.reconcileAll();
        }
        // 2. Rebuild and synchronize all Double-Entry Journal Entries & General Ledger
        await migrateLegacyDataToDoubleEntry(true);
        await logAudit("Authorized Accounting Reconciliation", "RECON-V16", "Executed user-authorized 14-point double-entry ledger reconciliation");
        return await runReadOnlyReconciliationAudit();
      }

      // Hooks called by dbPut, dbDelete, and dbRunTransaction
      const TRACKED_OPERATIONAL_STORES = new Set([
        "sales", "invoices", "purchases", "payments", "customerPayments", "supplierPayments", "staffPayroll", "staffLoans",
        "expenses", "income", "salesReturns", "purchaseReturns", "capital", "fixedAssets", "vat_ledger", "bankTransactions",
        "bankAccounts", "customers", "suppliers", "products", "deliveries", "emiPlans"
      ]);

      async function onRecordPut(storeName, item) {
        if (_isSyncingEngine || !TRACKED_OPERATIONAL_STORES.has(storeName)) return;
        _isSyncingEngine = true;
        try {
          await syncOperationalRecordToJournal(storeName, item);
          await syncBaselineEquityAndOpeningBalances();
        } finally {
          _isSyncingEngine = false;
        }
      }

      async function onRecordDelete(storeName, id) {
        if (_isSyncingEngine || !TRACKED_OPERATIONAL_STORES.has(storeName)) return;
        _isSyncingEngine = true;
        try {
          const moduleMap = {
            sales: "Sales",
            invoices: "Sales",
            purchases: "Purchases",
            payments: null,
            customerPayments: "CustomerPayment",
            supplierPayments: "SupplierPayment",
            staffPayroll: "StaffPayroll",
            staffLoans: "StaffLoan",
            expenses: "Expenses",
            income: "Income",
            salesReturns: "SalesReturn",
            purchaseReturns: "PurchaseReturn",
            capital: "Capital",
            fixedAssets: "FixedAsset",
            vat_ledger: "VatPayment",
            bankTransactions: "BankTransaction"
          };
          if (storeName in moduleMap) {
            await removeJournalEntriesByRef(moduleMap[storeName], id);
          }
          await syncBaselineEquityAndOpeningBalances();
        } finally {
          _isSyncingEngine = false;
        }
      }

      async function onTransactionCommitted(arg1, arg2) {
        if (_isSyncingEngine) return;
        // Normalize args: can be called as onTransactionCommitted(stagedOps) or onTransactionCommitted(storeNames, stagedOps)
        const ops = Array.isArray(arg1) && arg1.length > 0 && typeof arg1[0] === "object" && (arg1[0].op || arg1[0].store || arg1[0].storeName)
          ? arg1
          : (Array.isArray(arg2) ? arg2 : (Array.isArray(arg1) ? arg1 : []));

        if (!ops || ops.length === 0) return;

        const hasTracked = ops.some(op => {
          const s = op.store || op.storeName;
          return s && TRACKED_OPERATIONAL_STORES.has(s);
        });
        if (!hasTracked) return;

        _isSyncingEngine = true;
        try {
          for (const op of ops) {
            const storeName = op.store || op.storeName;
            const opType = op.op || op.type;
            const item = op.item !== undefined ? op.item : op.value;
            const key = op.key || (item && (item.id || item.invoiceNo));

            if (!storeName || !TRACKED_OPERATIONAL_STORES.has(storeName)) continue;

            if (opType === "put" && item) {
              await syncOperationalRecordToJournal(storeName, item);
            } else if (opType === "delete" && key) {
              const moduleMap = {
                sales: "Sales",
                invoices: "Sales",
                purchases: "Purchases",
                customerPayments: "CustomerPayment",
                supplierPayments: "SupplierPayment",
                staffPayroll: "StaffPayroll",
                staffLoans: "StaffLoan",
                expenses: "Expenses",
                income: "Income",
                salesReturns: "SalesReturn",
                purchaseReturns: "PurchaseReturn",
                capital: "Capital",
                bankTransactions: "BankTransaction"
              };
              await removeJournalEntriesByRef(moduleMap[storeName] || null, key);
            } else if (opType === "clear") {
              await migrateLegacyDataToDoubleEntry(true);
              return;
            }
          }
          await syncBaselineEquityAndOpeningBalances();
        } finally {
          _isSyncingEngine = false;
        }
      }

      // UI Modal for Double-Entry Accounting Center (COA, Journal, General Ledger, Trial Balance, P&L, Balance Sheet, Cash Flow, 14-Point Reconciliation)
      let _activeAccTab = "trial_balance";
      let _activeAccTabs = ["trial_balance"];
      let _selectedGlAccount = "1010";

      async function openAccountingCenterModal(initialTab = "trial_balance", glAccountCode = null) {
        if (Array.isArray(initialTab) && initialTab.length > 0) {
          _activeAccTabs = [...initialTab];
          _activeAccTab = _activeAccTabs[0];
        } else if (initialTab) {
          _activeAccTab = initialTab;
          _activeAccTabs = [initialTab];
        }
        if (glAccountCode) _selectedGlAccount = glAccountCode;
        const hasAccTab = (k) => _activeAccTabs.includes(k);
        const showMultiAccHdr = _activeAccTabs.length > 1;

        await ensureChartOfAccounts();
        const isBn = ((window.App?.currentLang || (typeof getAppLang === "function" ? getAppLang() : "en")) === "bn");
        const coa = await dbGetAll("chartOfAccounts") || [];
        const journals = (await dbGetAll("journalEntries") || []).sort((a, b) => new Date(b.postingDate || b.createdAt || 0) - new Date(a.postingDate || a.createdAt || 0));
        const tb = await getTrialBalance();
        const pnl = await getProfitAndLoss();
        const bs = await getBalanceSheet();
        const cf = await getCashFlowStatement();
        const recon = await runReadOnlyReconciliationAudit();
        const selectedLedger = await getGeneralLedger(_selectedGlAccount);

        let bodyContent = "";

        if (hasAccTab("coa")) {
          if (showMultiAccHdr) bodyContent += window.App.msSectionHeader(isBn ? "চার্ট অফ অ্যাকাউন্টস" : "Chart of Accounts");
          bodyContent += `
            <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
              <div style="font-weight:800; font-size:14px;">${isBn ? "চার্ট অফ অ্যাকাউন্টস (Hierarchical Chart of Accounts)" : "Hierarchical Chart of Accounts (COA)"}</div>
              <span style="font-size:12px; color:var(--text-muted);">${coa.length} ${isBn ? "টি হিসাব খাত" : "Accounts Active"}</span>
            </div>
            <div style="max-height:420px; overflow-y:auto; border:1px solid var(--border-color); border-radius:8px;">
              <table style="width:100%; border-collapse:collapse; font-size:12px;">
                <thead>
                  <tr style="background:var(--bg-surface-alt); text-align:left; border-bottom:1px solid var(--border-color);">
                    <th style="padding:8px;">${isBn ? "কোড" : "Code"}</th>
                    <th style="padding:8px;">${isBn ? "হিসাবের নাম (EN / BN)" : "Account Name (EN / BN)"}</th>
                    <th style="padding:8px;">${isBn ? "ধরন" : "Type"}</th>
                    <th style="padding:8px;">${isBn ? "ক্যাটাগরি" : "Category"}</th>
                    <th style="padding:8px;">${isBn ? "স্বাভাবিক জের" : "Normal Bal"}</th>
                    <th style="padding:8px; text-align:center;">${isBn ? "লেজার" : "Ledger"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${coa.map(a => `
                    <tr style="border-bottom:1px solid var(--border-color);">
                      <td style="padding:8px; font-weight:700; color:var(--primary);">${escapeHtml(a.code)}</td>
                      <td style="padding:8px;">
                        <div style="font-weight:700;">${escapeHtml(a.nameEn)}</div>
                        <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(a.nameBn || "")}</div>
                      </td>
                      <td style="padding:8px; font-weight:600;">${escapeHtml(a.type)}</td>
                      <td style="padding:8px; color:var(--text-muted);">${escapeHtml(a.category || "")}</td>
                      <td style="padding:8px;">${escapeHtml(a.normalBalance)}</td>
                      <td style="padding:8px; text-align:center;">
                        <button class="btn btn-xs btn-outline" onclick="window.AccountingEngine.openAccountingCenterModal('ledger', '${a.code}')">📖 ${isBn ? "খতিয়ান" : "View GL"}</button>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          `;
        }
        if (hasAccTab("journal")) {
          if (showMultiAccHdr) bodyContent += window.App.msSectionHeader(isBn ? "জার্নাল রেজিস্টার" : "Journal Entries");
          bodyContent += `
            <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
              <div style="font-weight:700; font-size:14px;">${isBn ? "ডাবল-এন্ট্রি জার্নাল রেজিস্টার (Journal Entries)" : "Double-Entry Journal Register"}</div>
              <span style="font-size:12px; color:var(--text-muted);">${journals.length} ${isBn ? "টি জার্নাল ভাউচার" : "Posted Entries"}</span>
            </div>
            <div style="max-height:420px; overflow-y:auto; border:1px solid var(--border-color); border-radius:8px;">
              <table style="width:100%; border-collapse:collapse; font-size:12px;">
                <thead>
                  <tr style="background:var(--bg-surface-alt); text-align:left; border-bottom:1px solid var(--border-color);">
                    <th style="padding:8px;">${isBn ? "তারিখ ও আইডি" : "Date & ID"}</th>
                    <th style="padding:8px;">${isBn ? "উৎস ও রেফারেন্স" : "Module & Ref"}</th>
                    <th style="padding:8px;">${isBn ? "বিবরণ ও ডেবিট/ক্রেডিট লাইন" : "Description & Lines"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "মোট ডেবিট" : "Total Debit"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "মোট ক্রেডিট" : "Total Credit"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${journals.slice(0, 150).map(j => `
                    <tr style="border-bottom:1px solid var(--border-color);">
                      <td style="padding:8px; white-space:nowrap;">
                        <div style="font-weight:700;">${escapeHtml(j.id)}</div>
                        <div style="font-size:11px; color:var(--text-muted);">${formatDate(j.postingDate)}</div>
                      </td>
                      <td style="padding:8px;">
                        <div style="font-weight:700; color:var(--primary);">${escapeHtml(j.sourceModule)}</div>
                        <div style="font-size:11px; color:var(--text-muted);">Ref: ${escapeHtml(j.referenceNo || j.transactionRef)}</div>
                      </td>
                      <td style="padding:8px;">
                        <div style="font-weight:700; margin-bottom:3px;">${escapeHtml(j.description)}</div>
                        ${(j.lines || []).map(l => `
                          <div style="font-size:11px; color:var(--text-muted);">
                            ${l.debit > 0 ? `<strong>Dr</strong> [${l.accountCode}] ${escapeHtml(l.accountName)}: ${formatMoney(l.debit)}` : `<span style="padding-left:14px;"><strong>Cr</strong> [${l.accountCode}] ${escapeHtml(l.accountName)}: ${formatMoney(l.credit)}</span>`}
                          </div>
                        `).join("")}
                      </td>
                      <td style="padding:8px; text-align:right; font-weight:700; color:var(--success);">${formatMoney(j.totalDebit)}</td>
                      <td style="padding:8px; text-align:right; font-weight:700; color:var(--primary);">${formatMoney(j.totalCredit)}</td>
                    </tr>
                  `).join("") || `<tr><td colspan="5" style="padding:16px; text-align:center; color:var(--text-muted);">No journal entries found.</td></tr>`}
                </tbody>
              </table>
            </div>
          `;
        }
        if (hasAccTab("ledger")) {
          if (showMultiAccHdr) bodyContent += window.App.msSectionHeader(isBn ? "জেনারেল লেজার" : "General Ledger");
          const entries = selectedLedger ? selectedLedger.entries : [];
          bodyContent += `
            <div style="margin-bottom:12px; display:flex; gap:10px; align-items:center; flex-wrap:wrap; justify-content:space-between;">
              <div style="display:flex; align-items:center; gap:8px;">
                <label style="font-size:12.5px; font-weight:700;">${isBn ? "হিসাব খাত:" : "Account:"}</label>
                <select class="form-control" style="max-width:320px; font-weight:700;" onchange="window.AccountingEngine.openAccountingCenterModal(null, this.value)">
                  ${coa.map(a => `<option value="${escapeAttr(a.code)}" ${String(a.code) === String(_selectedGlAccount) ? 'selected' : ''}>[${escapeHtml(a.code)}] ${escapeHtml(isBn ? (a.nameBn || a.nameEn) : a.nameEn)}</option>`).join("")}
                </select>
              </div>
              <div style="font-size:12.5px; font-weight:700;">
                ${isBn ? "সমাপনী জের (Closing Balance):" : "Closing Balance:"}
                <span style="color:var(--primary); font-size:14px; margin-left:4px;">${formatMoney(selectedLedger ? selectedLedger.closingBalance : 0)}</span>
                <span style="font-size:11px; color:var(--text-muted);">(${selectedLedger?.account?.normalBalance || ''})</span>
              </div>
            </div>
            <div style="max-height:390px; overflow-y:auto; border:1px solid var(--border-color); border-radius:8px;">
              <table style="width:100%; border-collapse:collapse; font-size:12px;">
                <thead>
                  <tr style="background:var(--bg-surface-alt); text-align:left; border-bottom:1px solid var(--border-color);">
                    <th style="padding:8px;">${isBn ? "তারিখ" : "Date"}</th>
                    <th style="padding:8px;">${isBn ? "ভাউচার / রেফারেন্স" : "Ref / Module"}</th>
                    <th style="padding:8px;">${isBn ? "বিবরণ" : "Description"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "ডেবিট (Dr)" : "Debit (Dr)"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "ক্রেডিট (Cr)" : "Credit (Cr)"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "চলমান জের (Balance)" : "Running Balance"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${entries.map(e => `
                    <tr style="border-bottom:1px solid var(--border-color);">
                      <td style="padding:8px; white-space:nowrap;">${formatDate(e.postingDate)}</td>
                      <td style="padding:8px;">
                        <div style="font-weight:700;">${escapeHtml(e.referenceNo || e.transactionRef)}</div>
                        <div style="font-size:10.5px; color:var(--text-muted);">${escapeHtml(e.sourceModule)}</div>
                      </td>
                      <td style="padding:8px;">${escapeHtml(e.description)}</td>
                      <td style="padding:8px; text-align:right; color:var(--success); font-weight:600;">${e.debit > 0 ? formatMoney(e.debit) : '-'}</td>
                      <td style="padding:8px; text-align:right; color:var(--danger); font-weight:600;">${e.credit > 0 ? formatMoney(e.credit) : '-'}</td>
                      <td style="padding:8px; text-align:right; font-weight:700;">${formatMoney(e.runningBalance)}</td>
                    </tr>
                  `).join("") || `<tr><td colspan="6" style="padding:16px; text-align:center; color:var(--text-muted);">No ledger transactions for this account.</td></tr>`}
                </tbody>
              </table>
            </div>
          `;
        }
        if (hasAccTab("trial_balance")) {
          if (showMultiAccHdr) bodyContent += window.App.msSectionHeader(isBn ? "ট্রায়াল ব্যালেন্স" : "Trial Balance");
          bodyContent += `
            <div style="margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <div style="font-weight:700; font-size:14px;">${isBn ? "ট্রায়াল ব্যালেন্স / রেওয়ামিল (Trial Balance)" : "Authoritative Trial Balance"}</div>
                <div style="font-size:11.5px; color:var(--text-muted);">${isBn ? "জেনারেল লেজার থেকে সরাসরি প্রস্তুতকৃত" : "Generated directly from General Ledger postings"}</div>
              </div>
              <div style="padding:6px 12px; border-radius:8px; font-weight:700; font-size:12.5px; background:${tb.isBalanced ? 'var(--success-lt)' : 'var(--danger-lt)'}; color:${tb.isBalanced ? 'var(--success)' : 'var(--danger)'};">
                ${tb.isBalanced ? (isBn ? "✅ ডেবিট = ক্রেডিট (BALANCED)" : "✅ BALANCED (Dr = Cr)") : `❌ UNBALANCED (Diff: ${formatMoney(tb.difference)})`}
              </div>
            </div>
            <div style="max-height:390px; overflow-y:auto; border:1px solid var(--border-color); border-radius:8px;">
              <table style="width:100%; border-collapse:collapse; font-size:12px;">
                <thead>
                  <tr style="background:var(--bg-surface-alt); text-align:left; border-bottom:1px solid var(--border-color);">
                    <th style="padding:8px;">${isBn ? "কোড" : "Code"}</th>
                    <th style="padding:8px;">${isBn ? "হিসাবের নাম" : "Account Title"}</th>
                    <th style="padding:8px;">${isBn ? "ধরন" : "Type"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "চলতি ডেবিট" : "Period Dr"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "চলতি ক্রেডিট" : "Period Cr"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "সমাপনী ডেবিট (Dr)" : "Closing Debit"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "সমাপনী ক্রেডিট (Cr)" : "Closing Credit"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${tb.rows.map(r => `
                    <tr style="border-bottom:1px solid var(--border-color); cursor:pointer;" onclick="window.AccountingEngine.openAccountingCenterModal('ledger', '${r.accountCode}')">
                      <td style="padding:8px; font-weight:700; color:var(--primary);">${escapeHtml(r.accountCode)}</td>
                      <td style="padding:8px; font-weight:700;">${escapeHtml(isBn ? (r.accountNameBn || r.accountName) : r.accountName)}</td>
                      <td style="padding:8px; color:var(--text-muted);">${escapeHtml(r.accountType)}</td>
                      <td style="padding:8px; text-align:right;">${r.periodDebit > 0 ? formatMoney(r.periodDebit) : '-'}</td>
                      <td style="padding:8px; text-align:right;">${r.periodCredit > 0 ? formatMoney(r.periodCredit) : '-'}</td>
                      <td style="padding:8px; text-align:right; font-weight:700; color:var(--success);">${r.closingDebit > 0 ? formatMoney(r.closingDebit) : '-'}</td>
                      <td style="padding:8px; text-align:right; font-weight:700; color:var(--primary);">${r.closingCredit > 0 ? formatMoney(r.closingCredit) : '-'}</td>
                    </tr>
                  `).join("")}
                </tbody>
                <tfoot>
                  <tr style="background:var(--bg-surface-alt); font-weight:700; border-top:2px solid var(--border-color);">
                    <td colspan="3" style="padding:10px;">${isBn ? "সর্বমোট (Total)" : "TOTAL"}</td>
                    <td style="padding:10px; text-align:right;">${formatMoney(tb.totalPeriodDebit)}</td>
                    <td style="padding:10px; text-align:right;">${formatMoney(tb.totalPeriodCredit)}</td>
                    <td style="padding:10px; text-align:right; color:var(--success);">${formatMoney(tb.totalDebit)}</td>
                    <td style="padding:10px; text-align:right; color:var(--primary);">${formatMoney(tb.totalCredit)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          `;
        }
        if (hasAccTab("statements")) {
          if (showMultiAccHdr) bodyContent += window.App.msSectionHeader(isBn ? "আর্থিক বিবরণী (P&L / BS)" : "P&L, Balance Sheet & CF");
          bodyContent += `
            <div class="grid-2" style="gap:14px; max-height:430px; overflow-y:auto;">
              <!-- Profit & Loss Statement -->
              <div style="border:1px solid var(--border-color); border-radius:8px; padding:12px; background:var(--bg-surface);">
                <h4 style="margin:0 0 10px 0; font-size:13.5px; font-weight:700; border-bottom:1px solid var(--border-color); padding-bottom:6px;">
                  📈 ${isBn ? "লাভ-ক্ষতি বিবরণী (Profit & Loss Statement)" : "Profit & Loss Statement"}
                </h4>
                <div style="display:flex; flex-direction:column; gap:6px; font-size:12px;">
                  <div style="display:flex; justify-content:space-between;"><span>${isBn ? "বিক্রয় রাজস্ব (Sales Revenue)" : "Sales Revenue"}:</span><strong>${formatMoney(pnl.salesRevenue)}</strong></div>
                  <div style="display:flex; justify-content:space-between; color:var(--danger);"><span>(-) ${isBn ? "বিক্রয় ফেরত (Sales Returns)" : "Sales Returns"}:</span><span>${formatMoney(pnl.salesReturns)}</span></div>
                  <div style="display:flex; justify-content:space-between; color:var(--danger);"><span>(-) ${isBn ? "বিক্রয় ডিসকাউন্ট (Discounts)" : "Sales Discounts"}:</span><span>${formatMoney(pnl.salesDiscounts)}</span></div>
                  <div style="display:flex; justify-content:space-between; border-top:1px dashed var(--border-color); padding-top:4px; font-weight:700;"><span>${isBn ? "নিট বিক্রয় (Net Sales)" : "Net Sales"}:</span><span>${formatMoney(pnl.netSales)}</span></div>
                  <div style="display:flex; justify-content:space-between; color:var(--danger);"><span>(-) ${isBn ? "বিক্রিত পণ্যের ব্যয় (COGS)" : "Cost of Goods Sold (COGS)"}:</span><span>${formatMoney(pnl.cogs)}</span></div>
                  <div style="display:flex; justify-content:space-between; border-top:1px solid var(--border-color); padding-top:4px; font-weight:700; color:var(--primary);"><span>${isBn ? "মোট মুনাফা (Gross Profit)" : "Gross Profit"}:</span><span>${formatMoney(pnl.grossProfit)}</span></div>
                  <div style="display:flex; justify-content:space-between; color:var(--success);"><span>(+) ${isBn ? "অন্যান্য আয় (Other Income)" : "Other Operating Income"}:</span><span>${formatMoney(pnl.otherIncome)}</span></div>
                  <div style="display:flex; justify-content:space-between; color:var(--danger);"><span>(-) ${isBn ? "পরিচালন খরচ (Operating Expenses)" : "Operating Expenses"}:</span><span>${formatMoney(pnl.totalExpenses)}</span></div>
                  <div style="display:flex; justify-content:space-between; border-top:2px solid var(--border-color); padding-top:6px; font-size:13.5px; font-weight:700; color:${pnl.netProfit >= 0 ? 'var(--success)' : 'var(--danger)'};">
                    <span>${isBn ? "নিট মুনাফা / ক্ষতি (Net Profit)" : "Net Profit / (Loss)"}:</span><span>${formatMoney(pnl.netProfit)}</span>
                  </div>
                </div>

                <h4 style="margin:16px 0 8px 0; font-size:13.5px; font-weight:700; border-bottom:1px solid var(--border-color); padding-bottom:6px;">
                  💵 ${isBn ? "নগদ প্রবাহ বিবরণী (Cash Flow Statement)" : "Cash Flow Statement"}
                </h4>
                <div style="display:flex; flex-direction:column; gap:5px; font-size:12px;">
                  <div style="display:flex; justify-content:space-between;"><span>${isBn ? "প্রারম্ভিক ক্যাশ ও ব্যাংক" : "Opening Cash & Bank"}:</span><strong>${formatMoney(cf.openingCashAndBank)}</strong></div>
                  <div style="display:flex; justify-content:space-between;"><span>${isBn ? "পরিচালন নগদ প্রবাহ (Operating)" : "Net Operating Cash Flow"}:</span><strong>${formatMoney(cf.netOperatingCashFlow)}</strong></div>
                  <div style="display:flex; justify-content:space-between;"><span>${isBn ? "বিনিয়োগ নগদ প্রবাহ (Investing)" : "Net Investing Cash Flow"}:</span><strong>${formatMoney(cf.netInvestingCashFlow)}</strong></div>
                  <div style="display:flex; justify-content:space-between;"><span>${isBn ? "অর্থায়ন নগদ প্রবাহ (Financing)" : "Net Financing Cash Flow"}:</span><strong>${formatMoney(cf.netFinancingCashFlow)}</strong></div>
                  <div style="display:flex; justify-content:space-between; border-top:2px solid var(--border-color); padding-top:5px; font-weight:700; color:var(--primary);">
                    <span>${isBn ? "সমাপনী ক্যাশ ও ব্যাংক (Closing)" : "Closing Cash & Bank"}:</span><span>${formatMoney(cf.closingCashAndBank)}</span>
                  </div>
                </div>
              </div>

              <!-- Balance Sheet -->
              <div style="border:1px solid var(--border-color); border-radius:8px; padding:12px; background:var(--bg-surface);">
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-color); padding-bottom:6px; margin-bottom:10px;">
                  <h4 style="margin:0; font-size:13.5px; font-weight:700;">🏛️ ${isBn ? "উদ্বৃত্তপত্র (Balance Sheet)" : "Balance Sheet"}</h4>
                  <span style="font-size:11px; font-weight:700; color:${bs.isBalanced ? 'var(--success)' : 'var(--danger)'};">${bs.isBalanced ? '✅ Assets = L + E' : '❌ Diff: ' + formatMoney(bs.difference)}</span>
                </div>
                <div style="display:flex; flex-direction:column; gap:5px; font-size:12px;">
                  <div style="font-weight:700; color:var(--primary);">${isBn ? "সম্পদসমূহ (ASSETS)" : "ASSETS"}</div>
                  <div style="display:flex; justify-content:space-between;"><span>• ${isBn ? "হাতে নগদ (Cash in Hand)" : "Cash in Hand"}:</span><span>${formatMoney(bs.assets.totalCash)}</span></div>
                  <div style="display:flex; justify-content:space-between;"><span>• ${isBn ? "ব্যাংক ও MFS ব্যালেন্স" : "Bank & MFS Balances"}:</span><span>${formatMoney(bs.assets.totalBankAndMfs)}</span></div>
                  <div style="display:flex; justify-content:space-between;"><span>• ${isBn ? "কাস্টমার বকেয়া (Accounts Receivable)" : "Accounts Receivable"}:</span><span>${formatMoney(bs.assets.accountsReceivable)}</span></div>
                  <div style="display:flex; justify-content:space-between;"><span>• ${isBn ? "মজুদ পণ্য (Inventory Valuation)" : "Inventory Asset"}:</span><span>${formatMoney(bs.assets.inventory)}</span></div>
                  <div style="display:flex; justify-content:space-between; border-top:1px solid var(--border-color); padding-top:4px; font-weight:700;"><span>${isBn ? "মোট সম্পদ (Total Assets)" : "Total Assets"}:</span><span>${formatMoney(bs.totalAssets)}</span></div>

                  <div style="font-weight:700; color:var(--danger); margin-top:8px;">${isBn ? "দায়সমূহ (LIABILITIES)" : "LIABILITIES"}</div>
                  <div style="display:flex; justify-content:space-between;"><span>• ${isBn ? "মহাজন বকেয়া (Accounts Payable)" : "Accounts Payable"}:</span><span>${formatMoney(bs.liabilities.accountsPayable)}</span></div>
                  <div style="display:flex; justify-content:space-between;"><span>• ${isBn ? "কাস্টমার অগ্রিম (Customer Advance)" : "Customer Advance Credit"}:</span><span>${formatMoney(bs.liabilities.customerAdvance)}</span></div>
                  <div style="display:flex; justify-content:space-between;"><span>• ${isBn ? "প্রদেয় ভ্যাট/ট্যাক্স (Tax Payable)" : "VAT & Tax Payable"}:</span><span>${formatMoney(bs.liabilities.taxPayable)}</span></div>
                  <div style="display:flex; justify-content:space-between; border-top:1px dashed var(--border-color); padding-top:4px; font-weight:700;"><span>${isBn ? "মোট দায় (Total Liabilities)" : "Total Liabilities"}:</span><span>${formatMoney(bs.totalLiabilities)}</span></div>

                  <div style="font-weight:700; color:var(--success); margin-top:8px;">${isBn ? "মালিকানা স্বত্ব (EQUITY)" : "OWNER'S EQUITY"}</div>
                  <div style="display:flex; justify-content:space-between;"><span>• ${isBn ? "মালিকের মূলধন ও প্রারম্ভিক ইক্যুইটি" : "Owner's Capital & Retained Equity"}:</span><span>${formatMoney(bs.equity.ownersCapital + bs.equity.retainedEarnings)}</span></div>
                  <div style="display:flex; justify-content:space-between;"><span>• ${isBn ? "চলতি মেয়াদের নিট মুনাফা" : "Current Period Net Profit"}:</span><span>${formatMoney(bs.equity.currentPeriodProfit)}</span></div>
                  <div style="display:flex; justify-content:space-between; color:var(--danger);"><span>• (-) ${isBn ? "মালিকের উত্তোলন (Drawings)" : "Owner's Drawings"}:</span><span>${formatMoney(bs.equity.ownersDrawings)}</span></div>
                  <div style="display:flex; justify-content:space-between; border-top:1px dashed var(--border-color); padding-top:4px; font-weight:700;"><span>${isBn ? "মোট ইক্যুইটি (Total Equity)" : "Total Equity"}:</span><span>${formatMoney(bs.totalEquity)}</span></div>

                  <div style="display:flex; justify-content:space-between; border-top:2px solid var(--border-color); padding-top:6px; font-weight:700; color:var(--primary);">
                    <span>${isBn ? "মোট দায় ও ইক্যুইটি (L + E)" : "Total Liabilities + Equity"}:</span><span>${formatMoney(bs.totalLiabilitiesAndEquity)}</span>
                  </div>
                </div>
              </div>
            </div>
          `;
        }
        if (hasAccTab("reconciliation")) {
          if (showMultiAccHdr) bodyContent += window.App.msSectionHeader(isBn ? "১৪-পয়েন্ট রিকনসিলিয়েশন" : "14-Point Reconciliation");
          bodyContent += `
            <div style="margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <div style="font-weight:700; font-size:14px;">${isBn ? "১৪-পয়েন্ট রিড-অনলি ফিন্যান্সিয়াল রিকনসিলিয়েশন অডিট" : "14-Point Read-Only Financial Reconciliation Audit"}</div>
                <div style="font-size:11.5px; color:var(--text-muted);">${isBn ? "অডিট চলাকালীন কোনো ডাটা পরিবর্তন করা হয় না। অমিল থাকলে অনুমোদিত রিপেয়ার বাটন ব্যবহার করুন।" : "Read-only audit never mutates records. Use Authorized Repair only if discrepancies exist."}</div>
              </div>
              <div style="display:flex; gap:8px; align-items:center;">
                <span style="padding:5px 10px; border-radius:6px; font-weight:700; font-size:12px; background:${recon.allPassed ? 'var(--success-lt)' : 'var(--danger-lt)'}; color:${recon.allPassed ? 'var(--success)' : 'var(--danger)'};">
                  ${recon.passedCount} / ${recon.totalChecks} PASSED
                </span>
                <button class="btn btn-xs btn-primary" onclick="window.AccountingEngine.executeAuthorizedReconciliationRepair().then(() => window.AccountingEngine.openAccountingCenterModal('reconciliation'))">
                  🛠️ ${isBn ? "অনুমোদিত রিকনসিলিয়েশন ও সিঙ্ক" : "Authorized Repair & Sync"}
                </button>
              </div>
            </div>
            <div style="max-height:390px; overflow-y:auto; border:1px solid var(--border-color); border-radius:8px;">
              <table style="width:100%; border-collapse:collapse; font-size:12px;">
                <thead>
                  <tr style="background:var(--bg-surface-alt); text-align:left; border-bottom:1px solid var(--border-color);">
                    <th style="padding:8px;">#</th>
                    <th style="padding:8px;">${isBn ? "পরীক্ষার বিবরণ (Reconciliation Check)" : "Reconciliation Check"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "প্রত্যাশিত (Operational)" : "Expected"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "প্রকৃত (Ledger)" : "Actual (GL)"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "পার্থক্য" : "Diff"}</th>
                    <th style="padding:8px; text-align:center;">${isBn ? "ফলাফল" : "Status"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${recon.checks.map(c => `
                    <tr style="border-bottom:1px solid var(--border-color);">
                      <td style="padding:8px; font-weight:700;">${c.id}</td>
                      <td style="padding:8px;">
                        <div style="font-weight:700;">${escapeHtml(isBn ? c.nameBn : c.name)}</div>
                        ${!c.passed ? `<div style="font-size:11px; color:var(--danger);">${escapeHtml(c.cause)} — ${escapeHtml(c.recommendation)}</div>` : ''}
                      </td>
                      <td style="padding:8px; text-align:right; font-weight:600;">${formatMoney(c.expected)}</td>
                      <td style="padding:8px; text-align:right; font-weight:600;">${formatMoney(c.actual)}</td>
                      <td style="padding:8px; text-align:right; font-weight:700; color:${c.passed ? 'var(--text-muted)' : 'var(--danger)'};">${formatMoney(c.difference)}</td>
                      <td style="padding:8px; text-align:center;">
                        <span style="font-weight:700; color:${c.passed ? 'var(--success)' : 'var(--danger)'};">${c.passed ? '✅ PASS' : '❌ FAIL'}</span>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          `;
        }

        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">🏛️ ${isBn ? "ডাবল-এন্ট্রি একাউন্টিং ও ফিন্যান্সিয়াল ইন্টিগ্রিটি সেন্টার" : "Double-Entry Accounting & Financial Integrity Center"}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:920px;">
            <div style="margin-bottom:14px;">
              ${window.App.buildTabsHtml({
                ariaLabel: isBn ? "একাউন্টিং রিপোর্ট বিভাগসমূহ" : "Accounting Views",
                active: _activeAccTabs[0] || _activeAccTab || "trial_balance",
                onSelectExpr: "AccountingEngine.openAccountingCenterModal",
                compact: true,
                items: [
                  { value: "trial_balance", icon: "⚖️", label: isBn ? "ট্রায়াল ব্যালেন্স" : "Trial Balance" },
                  { value: "statements", icon: "📈", label: isBn ? "আর্থিক বিবরণী (P&L / BS)" : "P&L, Balance Sheet & CF" },
                  { value: "ledger", icon: "📖", label: isBn ? "জেনারেল লেজার" : "General Ledger" },
                  { value: "journal", icon: "🧾", label: isBn ? "জার্নাল রেজিস্টার" : "Journal Entries" },
                  { value: "coa", icon: "🗂️", label: isBn ? "চার্ট অফ অ্যাকাউন্টস" : "Chart of Accounts" },
                  { value: "reconciliation", icon: "✅", label: isBn ? "১৪-পয়েন্ট রিকনসিলিয়েশন" : "14-Point Reconciliation" },
                ]
              })}
            </div>
            ${bodyContent}
          </div>
        `;
        window.App.openModal(html);
      }

      // Expose authoritative AccountingEngine API on window
      window.AccountingEngine = {
        DEFAULT_COA,
        ensureChartOfAccounts,
        validateJournalLines,
        postJournalEntry,
        reverseJournalEntry,
        removeJournalEntriesByRef,
        syncOperationalRecordToJournal,
        syncBaselineEquityAndOpeningBalances,
        migrateLegacyDataToDoubleEntry,
        getGeneralLedger,
        getTrialBalance,
        getProfitAndLoss,
        getBalanceSheet,
        getCashFlowStatement,
        computeOperationalCashBalance,
        runReadOnlyReconciliationAudit,
        executeAuthorizedReconciliationRepair,
        onRecordPut,
        onRecordDelete,
        onTransactionCommitted,
        openAccountingCenterModal
      };

      // Wrap moveToRecycleBin so deleting any operational record immediately removes/reverses its journal entries and refreshes Challan Hub if active
      if (window.App && typeof window.App.moveToRecycleBin === "function") {
        const origMoveToRecycle = window.App.moveToRecycleBin;
        window.App.moveToRecycleBin = async function(storeName, record, meta) {
          const res = await origMoveToRecycle.apply(this, arguments);
          if (record && (record.invoiceNo || record.id)) {
            await onRecordDelete(storeName, record.invoiceNo || record.id);
          }
          if (window.App.currentView === "invoices" && typeof renderInvoices === "function") {
            const vc = document.getElementById("viewContainer");
            if (vc) renderInvoices(vc);
          }
          return res;
        };
      }

      // Run initial non-destructive legacy migration once DB is ready
      setTimeout(() => {
        migrateLegacyDataToDoubleEntry(false).catch(err => console.warn("Initial accounting sync warning:", err));
      }, 600);
    })();
