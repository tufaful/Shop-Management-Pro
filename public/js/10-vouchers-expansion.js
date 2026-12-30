/* Shop Management Pro — Module 10: Unified 20-Document Challan/Voucher Modals, Edits & Enterprise Expansion Suite */
    // Unified Challan & Voucher Hub Helpers
    
    // =========================================================================
    // UNIFIED CHALLAN & VOUCHER DETAILS / ACTION MODALS (ALL 20 DOCUMENT TYPES)
    // =========================================================================
    window.App.openUnifiedChallanModal = async function(docType, rawId) {
      if (!docType || !rawId) return;
      if (docType === "sale") return window.App.openInvoiceActionsModal(rawId);
      if (docType === "purchase") return window.App.openPurchaseActionsModal(rawId);
      if (docType === "expense") return window.App.openExpenseActionsModal(rawId);
      if (docType === "income") return window.App.openIncomeActionsModal(rawId);
      if (docType === "customer_payment") return window.App.openCustomerPaymentActionsModal(rawId);
      if (docType === "supplier_payment") return window.App.openSupplierPaymentActionsModal(rawId);
      if (docType === "sales_return") return window.App.openSalesReturnActionsModal(rawId);
      if (docType === "purchase_return") return window.App.openPurchaseReturnActionsModal(rawId);
      if (docType === "capital") return window.App.openCapitalActionsModal(rawId);
      if (docType === "vat") return window.App.openVatActionsModal(rawId);
      if (docType === "bank") return window.App.openBankTxActionsModal(rawId);
      if (docType === "closing") return window.App.openCashClosingActionsModal(rawId);
      if (docType === "delivery") return window.App.openDeliveryActionsModal(rawId);
      if (docType === "quotation") return window.App.openQuotationActionsModal(rawId);
      if (docType === "po") return window.App.openPurchaseOrderActionsModal(rawId);
      if (docType === "payroll") return window.App.openPayrollActionsModal(rawId);
      if (docType === "staff_loan") return window.App.openStaffLoanActionsModal(rawId);
      if (docType === "damage") return window.App.openDamageActionsModal(rawId);
      if (docType === "cheque") return window.App.openChequeActionsModal(rawId);
      if (docType === "warranty") return window.App.openWarrantyActionsModal(rawId);
      if (docType === "audit") return window.App.openStockAuditActionsModal(rawId);
    };

    // Unified Print Dispatcher (All 20 Voucher Types)
    window.App.printUnifiedChallan = async function(docType, rawId) {
      if (!docType || !rawId) return;
      if (docType === "sale") return window.App.openInvoicePrintPreview(rawId);
      if (docType === "purchase") return window.App.openPurchasePrintPreview ? window.App.openPurchasePrintPreview(rawId) : window.App.viewPurchaseDetails(rawId);
      if (docType === "expense") return window.App.openExpensePrintPreview(rawId);
      if (docType === "income") return window.App.openIncomePrintPreview(rawId);
      if (docType === "customer_payment") return window.App.openPaymentReceiptPrintPreview(rawId, "customer");
      if (docType === "supplier_payment") return window.App.openPaymentReceiptPrintPreview(rawId, "supplier");
      if (docType === "sales_return") return window.App.openSalesReturnPrintPreview ? window.App.openSalesReturnPrintPreview(rawId) : window.App.viewSalesReturnVoucher(rawId);
      if (docType === "purchase_return") return window.App.openPurchaseReturnPrintPreview ? window.App.openPurchaseReturnPrintPreview(rawId) : window.App.viewPurchaseReturnVoucher(rawId);
      if (docType === "capital") return window.App.openCapitalPrintPreview(rawId);
      if (docType === "vat") return window.App.openVatChallanReceiptModal(rawId);
      if (docType === "bank") return window.App.openBankTransactionVoucher(rawId);
      if (docType === "closing") return window.App.openCashClosingPrintPreview(rawId);
      if (docType === "delivery") return window.App.openDeliverySlipPrintPreview(rawId);
      if (docType === "quotation") return window.App.openQuotationPrintPreview(rawId);
      if (docType === "po") return window.App.openPurchaseOrderPrintPreview(rawId);
      if (docType === "payroll") return window.App.openStaffPayslipPrintPreview(rawId);
      if (docType === "staff_loan") return window.App.openStaffLoanPrintPreview(rawId);
      if (docType === "damage") return window.App.openDamageVoucherPrintPreview(rawId);
      if (docType === "cheque") return window.App.openChequeVoucherPrintPreview(rawId);
      if (docType === "warranty") return window.App.openWarrantyClaimSlipPrint(rawId);
      if (docType === "audit") return window.App.openStockAuditPrintPreview(rawId);
    };

    // Unified WhatsApp Share Dispatcher (All 20 Voucher Types)
    window.App.shareUnifiedChallanWhatsApp = async function(docType, rawId) {
      if (!docType || !rawId) return;
      if (docType === "sale" && typeof window.App.shareInvoiceWhatsApp === "function") {
        return window.App.shareInvoiceWhatsApp(rawId);
      }
      if (docType === "delivery" && typeof window.App.shareDeliveryWhatsApp === "function") {
        return window.App.shareDeliveryWhatsApp(rawId);
      }
      if (docType === "closing") {
        if (typeof window.App.shareSingleClosingWhatsApp === "function") return window.App.shareSingleClosingWhatsApp(rawId);
        if (typeof window.App.shareCashClosingWhatsApp === "function") return window.App.shareCashClosingWhatsApp();
      }
      // Generic smart WhatsApp summary for any voucher type
      const list = window.App.lastFilteredChallans || [];
      const item = list.find(c => String(c.rawId) === String(rawId) && c.docType === docType);
      const shopName = window.App?.settings?.shopName || "মেসার্স জেনারেল স্টোর";
      const shopPhone = window.App?.settings?.shopPhone || "";
      const refNo = item ? item.refNo : rawId;
      const typeName = item ? item.typeName : docType.toUpperCase();
      const party = item ? item.party : "";
      const amt = item ? formatMoney(item.amount) : "";
      const paid = item ? formatMoney(item.paid) : "";
      const due = item && item.due > 0 ? `\nবকেয়া: ${formatMoney(item.due)}` : "";
      const notes = item && item.notes ? `\nবিবরণ: ${item.notes}` : "";
      const dt = item ? formatDate(item.date) : formatDate(new Date());

      const msg = `*${shopName}*\n📄 *${typeName}* (#${refNo})\n📅 তারিখ: ${dt}\n👤 পক্ষ: ${party}\n💰 পরিমাণ: ${amt}\n✅ পরিশোধ/প্রাপ্তি: ${paid}${due}${notes}\n${shopPhone ? `📞 যোগাযোগ: ${shopPhone}` : ""}`;
      let cleanPhone = (item && item.phone) ? String(item.phone).replace(/[^0-9]/g, "") : "";
      if (cleanPhone.length === 11 && cleanPhone.startsWith("01")) cleanPhone = "88" + cleanPhone;
      const waUrl = cleanPhone.length >= 11
        ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/?text=${encodeURIComponent(msg)}`;

      const a = document.createElement("a");
      a.href = waUrl;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };

    // Unified Edit Dispatcher (All 20 Voucher Types)
    window.App.editUnifiedChallan = async function(docType, rawId) {
      if (!docType || !rawId) return;
      if (docType === "sale") return window.App.openEditSaleModal(rawId);
      if (docType === "purchase") return window.App.openEditPurchaseModal(rawId);
      if (docType === "expense") return window.App.openEditExpenseModal(rawId);
      if (docType === "income") return window.App.openEditIncomeModal(rawId);
      if (docType === "customer_payment") return window.App.openEditCustomerPaymentModal(rawId);
      if (docType === "supplier_payment") return window.App.openEditSupplierPaymentModal(rawId);
      if (docType === "sales_return") return window.App.openEditSalesReturnModal(rawId);
      if (docType === "purchase_return") return window.App.openEditPurchaseReturnModal(rawId);
      if (docType === "capital") return window.App.openEditCapitalModal(rawId);
      if (docType === "vat") return window.App.openEditVatModal(rawId);
      if (docType === "bank") return window.App.openEditBankTxModal(rawId);
      if (docType === "closing") return window.App.openEditCashClosingModal(rawId);
      if (docType === "delivery") return window.App.openAddDeliveryModal(rawId);
      if (docType === "quotation") return window.App.openEditQuotationModal(rawId);
      if (docType === "po") return window.App.openEditPurchaseOrderModal(rawId);
      if (docType === "payroll") return window.App.openEditPayrollModal(rawId);
      if (docType === "staff_loan") return window.App.openEditStaffLoanModal(rawId);
      if (docType === "damage") return window.App.openEditDamageModal(rawId);
      if (docType === "cheque") return window.App.openEditChequeModal(rawId);
      if (docType === "warranty") return window.App.openWarrantyRmaAndFeeModal(rawId);
      if (docType === "audit") return window.App.openEditStockAuditModal(rawId);
    };

    // Unified Delete & Reverse Dispatcher (All 20 Voucher Types -> Smart Recycle Bin + Full Reversal)
    window.App.deleteUnifiedChallan = async function(docType, rawId) {
      if (!docType || !rawId) return;
      if (docType === "sale") return window.App.deleteSale(rawId);
      if (docType === "purchase") return window.App.deletePurchase(rawId);
      if (docType === "expense") return window.App.deleteExpense(rawId);
      if (docType === "income") return window.App.deleteIncome(rawId);
      if (docType === "customer_payment") return window.App.deleteCustomerPayment(rawId);
      if (docType === "supplier_payment") return window.App.deleteSupplierPayment(rawId);
      if (docType === "sales_return") return window.App.deleteSalesReturn(rawId);
      if (docType === "purchase_return") return window.App.deletePurchaseReturn(rawId);
      if (docType === "capital") return window.App.deleteCapitalRecord(rawId);
      if (docType === "vat") return window.App.deleteVatEntry(rawId);
      if (docType === "bank") return window.App.deleteBankTransaction(rawId);
      if (docType === "closing") return window.App.deleteCashClosingRecord(rawId);
      if (docType === "delivery") return window.App.deleteDeliveryOrder(rawId);
      if (docType === "quotation") return window.App.deleteQuotationRecord(rawId);
      if (docType === "po") return window.App.deletePurchaseOrderRecord(rawId);
      if (docType === "payroll") return window.App.deleteStaffPayrollRecord(rawId);
      if (docType === "staff_loan") return window.App.deleteStaffLoanRecord(rawId);
      if (docType === "damage") return window.App.reverseDamageWriteOff(rawId);
      if (docType === "cheque") return window.App.deleteChequeRecord(rawId);
      if (docType === "warranty") return window.App.deleteWarrantyClaim(rawId);
      if (docType === "audit") return window.App.deleteStockAuditRecord(rawId);
    };

    // 1. Sales Invoice Details & Actions Modal
    window.App.openInvoiceActionsModal = async function(invoiceNoOrId) {
      const sales = await dbGetAll("sales") || [];
      const s = sales.find(item => (item.invoiceNo && item.invoiceNo.toString() === invoiceNoOrId.toString()) || (item.id && item.id.toString() === invoiceNoOrId.toString()));
      if (!s) {
        return showToast("বিক্রয় চালান পাওয়া যায়নি", "warning");
      }
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const invNo = s.invoiceNo || s.id;
      const grand = parseFloat(s.grandTotal ?? s.total ?? 0) || 0;
      const paid = parseFloat(s.paidAmount ?? s.paid ?? 0) || 0;
      const due = parseFloat(s.dueAmount ?? s.due ?? 0) || Math.max(0, grand - paid);
      const items = (s.items && Array.isArray(s.items)) ? s.items : [];
      const totalPcs = items.reduce((acc, it) => acc + (parseFloat(it.quantity ?? it.qty ?? 1) || 1), 0);
      const hasRealPhone = s.customerPhone && !s.customerPhone.includes("XXXX") && s.customerPhone !== "undefined" && s.customerPhone.trim() !== "";

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700; display:flex; align-items:center; gap:6px;">
            <span>🛒</span> <span>${isBn ? "বিক্রয় চালান ও ক্যাশ মেমো" : "Sales Invoice & Memo"} (#${invNo})</span>
          </h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
              <div><strong>${isBn ? "ক্রেতার নাম:" : "Customer:"}</strong> <span style="color:var(--text-main); font-weight:700;">${escapeHtml(s.customerName || (isBn ? "সাধারণ ক্রেতা" : "Walk-in Customer"))}</span> ${hasRealPhone ? `<span style="font-family:monospace; color:var(--text-muted);">(${escapeHtml(s.customerPhone)})</span>` : ""}</div>
              <div><strong>${isBn ? "পেমেন্ট মাধ্যম:" : "Method:"}</strong> <span class="badge" style="font-size:11px;">${s.paymentMethod || "Cash"}</span></div>
            </div>

            <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:8px; padding:10px 12px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <div style="font-size:11px; color:var(--text-muted);">${isBn ? "মোট বিক্রয় মূল্য" : "Grand Total"}</div>
                <div style="font-size:18px; font-weight:700; font-family:monospace; color:var(--primary);">${formatMoney(grand)}</div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:11px; color:var(--text-muted);">${isBn ? "পরিশোধ / বকেয়া" : "Paid / Due"}</div>
                <div style="font-size:14px; font-weight:700; font-family:monospace;">
                  <span style="color:var(--success);">+${formatMoney(paid)}</span>
                  ${due > 0 ? ` / <span style="color:var(--danger);">${formatMoney(due)} (বাকি)</span>` : ''}
                </div>
              </div>
            </div>

            <div style="font-size:12px; color:var(--text-muted); margin-bottom:6px;">
              <strong>📅 ${isBn ? "তারিখ ও সময়:" : "Date & Time:"}</strong> ${formatDate(s.createdAt || s.date)} ${formatTime(s.createdAt || s.date)}
            </div>

            ${items.length > 0 ? `
              <div style="margin-top:8px; border-top:1px dashed var(--border-color); padding-top:8px;">
                <div style="font-weight:700; font-size:11.5px; color:var(--text-muted); margin-bottom:4px;">
                  📦 ${isBn ? `পণ্য তালিকা (${items.length} আইটেম / ${totalPcs} পিস):` : `Items (${items.length} items / ${totalPcs} pcs):`}
                </div>
                <div style="max-height:140px; overflow-y:auto; font-size:11.5px;">
                  ${items.map(it => {
                    const q = parseFloat(it.quantity ?? it.qty ?? 1) || 1;
                    const pr = parseFloat(it.price ?? it.sellingPrice ?? it.rate ?? 0) || 0;
                    const itSub = parseFloat(it.subtotal ?? (pr * q)) || (pr * q);
                    const rawUnit = (it.unit && it.unit !== "undefined" && it.unit !== "null") ? it.unit : (isBn ? "পিস" : "pcs");
                    const displayUnit = (rawUnit.toLowerCase() === "pcs" && isBn) ? "পিস" : rawUnit;
                    return `
                    <div style="display:flex; justify-content:space-between; padding:3px 0; border-bottom:1px dotted rgba(0,0,0,0.05);">
                      <span>• ${escapeHtml(it.name || it.productName || (isBn ? "পণ্য" : "Item"))} (${q} ${escapeHtml(displayUnit)})</span>
                      <strong style="font-family:monospace;">${formatMoney(itSub)}</strong>
                    </div>`;
                  }).join("")}
                </div>
              </div>
            ` : ""}

            ${s.notes ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:6px;"><strong>📝 ${isBn ? "নোট:" : "Note:"}</strong> ${escapeHtml(s.notes)}</div>` : ""}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openInvoicePrintPreview('${invNo}')" style="font-weight:700;">
              🖨️ ${isBn ? "প্রিন্ট চালান" : "Print Invoice"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareInvoiceWhatsApp('${invNo}')">
              📱 ${isBn ? "WhatsApp শেয়ার" : "WhatsApp Share"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openEditSaleModal('${invNo}')" style="font-weight:700;">
              ✏️ ${isBn ? "চালান এডিট করুন" : "Edit Invoice"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.deleteSale('${invNo}')" style="font-weight:700;">
              🗑️ ${isBn ? "চালানটি মুছুন" : "Delete Invoice"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // 2. Purchase Bill Details & Actions Modal
    window.App.openPurchaseActionsModal = async function(purchaseId) {
      return window.App.viewPurchaseDetails(purchaseId);
    };

    // 3. Customer Payment Receipt Details & Actions Modal
    window.App.openCustomerPaymentActionsModal = async function(paymentId) {
      const cp = await dbGet("customerPayments", paymentId);
      if (!cp) return showToast("পেমেন্ট রেকর্ড পাওয়া যায়নি", "warning");
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const recNo = cp.receiptNo || cp.id;

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700; display:flex; align-items:center; gap:6px;">
            <span>👤</span> <span>${isBn ? "কাস্টমার বকেয়া আদায় রসিদ" : "Customer Money Receipt"} (#${recNo})</span>
          </h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
              <div><strong>${isBn ? "কাস্টমার:" : "Customer:"}</strong> <span style="color:var(--text-main); font-weight:700;">${escapeHtml(cp.customerName || (isBn ? "কাস্টমার" : "Customer"))}</span> ${cp.customerPhone ? `<span style="font-family:monospace; color:var(--text-muted);">(${escapeHtml(cp.customerPhone)})</span>` : ""}</div>
              <div><strong>${isBn ? "পেমেন্ট মাধ্যম:" : "Method:"}</strong> <span class="badge" style="font-size:11px;">${cp.paymentMethod || "Cash"}</span></div>
            </div>

            <div style="font-size:18px; font-weight:700; color:var(--success); margin-bottom:8px; font-family:monospace;">
              ${isBn ? "আদায়ের পরিমাণ:" : "Amount Received:"} +${formatMoney(cp.amount)}
            </div>

            <div style="font-size:12px; color:var(--text-muted); margin-bottom:6px;">
              <strong>📅 ${isBn ? "তারিখ ও সময়:" : "Date & Time:"}</strong> ${formatDate(cp.createdAt || cp.date)} ${formatTime(cp.createdAt || cp.date)}
            </div>

            ${cp.notes ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:6px;"><strong>📝 ${isBn ? "নোট:" : "Note:"}</strong> ${escapeHtml(cp.notes)}</div>` : ""}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openPaymentReceiptPrintPreview('${cp.id}', 'customer')" style="font-weight:700;">
              🖨️ ${isBn ? "প্রিন্ট মানি রিসিট" : "Print Receipt"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareUnifiedChallanWhatsApp('customer_payment', '${cp.id}')">
              📱 ${isBn ? "WhatsApp শেয়ার" : "WhatsApp Share"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openEditCustomerPaymentModal('${cp.id}')" style="font-weight:700;">
              ✏️ ${isBn ? "রসিদ এডিট করুন" : "Edit Receipt"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.deleteCustomerPayment('${cp.id}')" style="font-weight:700;">
              🗑️ ${isBn ? "রসিদ মুছুন (রিভার্স)" : "Delete & Reverse"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // 4. Supplier Payment Voucher Details & Actions Modal
    window.App.openSupplierPaymentActionsModal = async function(paymentId) {
      const sp = await dbGet("supplierPayments", paymentId);
      if (!sp) return showToast("মহাজন পরিশোধ রেকর্ড পাওয়া যায়নি", "warning");
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const recNo = sp.receiptNo || sp.id;

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700; display:flex; align-items:center; gap:6px;">
            <span>🏭</span> <span>${isBn ? "মহাজন দেনা পরিশোধ ভাউচার" : "Supplier Payment Voucher"} (#${recNo})</span>
          </h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
              <div><strong>${isBn ? "মহাজন / সাপ্লায়ার:" : "Supplier:"}</strong> <span style="color:var(--text-main); font-weight:700;">${escapeHtml(sp.supplierName || (isBn ? "সাপ্লায়ার" : "Supplier"))}</span> ${sp.supplierPhone ? `<span style="font-family:monospace; color:var(--text-muted);">(${escapeHtml(sp.supplierPhone)})</span>` : ""}</div>
              <div><strong>${isBn ? "পেমেন্ট মাধ্যম:" : "Method:"}</strong> <span class="badge" style="font-size:11px;">${sp.paymentMethod || "Cash"}</span></div>
            </div>

            <div style="font-size:18px; font-weight:700; color:var(--warning); margin-bottom:8px; font-family:monospace;">
              ${isBn ? "পরিশোধিত টাকা (৳):" : "Amount Paid (৳):"} -${formatMoney(sp.amount)}
            </div>

            <div style="font-size:12px; color:var(--text-muted); margin-bottom:6px;">
              <strong>📅 ${isBn ? "তারিখ ও সময়:" : "Date & Time:"}</strong> ${formatDate(sp.createdAt || sp.date)} ${formatTime(sp.createdAt || sp.date)}
            </div>

            ${sp.notes ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:6px;"><strong>📝 ${isBn ? "নোট:" : "Note:"}</strong> ${escapeHtml(sp.notes)}</div>` : ""}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openPaymentReceiptPrintPreview('${sp.id}', 'supplier')" style="font-weight:700;">
              🖨️ ${isBn ? "প্রিন্ট ভাউচার" : "Print Voucher"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareUnifiedChallanWhatsApp('supplier_payment', '${sp.id}')">
              📱 ${isBn ? "WhatsApp শেয়ার" : "WhatsApp Share"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openEditSupplierPaymentModal('${sp.id}')" style="font-weight:700;">
              ✏️ ${isBn ? "ভাউচার এডিট করুন" : "Edit Voucher"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.deleteSupplierPayment('${sp.id}')" style="font-weight:700;">
              🗑️ ${isBn ? "ভাউচার মুছুন (রিভার্স)" : "Delete & Reverse"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // 5. Sales Return Details & Actions Modal
    window.App.openSalesReturnActionsModal = async function(returnId) {
      const sr = await dbGet("salesReturns", returnId);
      if (!sr) return showToast("বিক্রয় ফেরত রেকর্ড পাওয়া যায়নি", "warning");
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700; display:flex; align-items:center; gap:6px;">
            <span>↩️</span> <span>${isBn ? "বিক্রয় ফেরত মেমো" : "Sales Return Slip"} (#${sr.returnNo || sr.id})</span>
          </h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
              <div><strong>${isBn ? "ক্রেতা:" : "Customer:"}</strong> <span style="color:var(--text-main); font-weight:700;">${escapeHtml(sr.customerName || (isBn ? "ক্রেতা" : "Customer"))}</span></div>
              <div><strong>${isBn ? "ইনভয়েস #:" : "Invoice #:"}</strong> #${escapeHtml(sr.invoiceNo || "-")}</div>
            </div>

            <div style="font-size:18px; font-weight:700; color:var(--danger); margin-bottom:8px; font-family:monospace;">
              ${isBn ? "ফেরত মূল্য:" : "Return Amount:"} ${formatMoney(sr.totalReturnAmount || sr.total)}
            </div>

            <div style="font-size:12px; color:var(--text-muted); margin-bottom:6px;">
              <strong>📅 ${isBn ? "তারিখ ও সময়:" : "Date & Time:"}</strong> ${formatDate(sr.createdAt || sr.date)} ${formatTime(sr.createdAt || sr.date)}
            </div>

            ${(sr.items && Array.isArray(sr.items) && sr.items.length > 0) ? `
              <div style="margin-top:8px; border-top:1px dashed var(--border-color); padding-top:8px;">
                <div style="font-weight:700; font-size:11.5px; color:var(--text-muted); margin-bottom:4px;">
                  📦 ${isBn ? `ফেরত পণ্য তালিকা (${sr.items.length} টি):` : `Returned Items (${sr.items.length}):`}
                </div>
                <div style="max-height:120px; overflow-y:auto; font-size:11.5px;">
                  ${sr.items.map(it => {
                    const q = parseFloat(it.quantity ?? it.qty ?? 1) || 1;
                    const pr = parseFloat(it.sellingPrice ?? it.price ?? 0) || 0;
                    const tot = parseFloat(it.total ?? (q * pr)) || (q * pr);
                    const name = it.productName || it.name || "পণ্য";
                    return `
                    <div style="display:flex; justify-content:space-between; padding:3px 0; border-bottom:1px dotted rgba(0,0,0,0.05);">
                      <span>• ${escapeHtml(name)} (${q} টি)</span>
                      <strong style="font-family:monospace;">${formatMoney(tot)}</strong>
                    </div>`;
                  }).join("")}
                </div>
              </div>
            ` : ""}
            ${sr.reason ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:6px;"><strong>📝 ${isBn ? "কারণ:" : "Reason:"}</strong> ${escapeHtml(sr.reason)}</div>` : ""}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openSalesReturnPrintPreview ? App.openSalesReturnPrintPreview('${sr.id}') : App.viewSalesReturnVoucher('${sr.id}')" style="font-weight:700;">
              🖨️ ${isBn ? "প্রিন্ট মেমো" : "Print Return Slip"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareUnifiedChallanWhatsApp('sales_return', '${sr.id}')">
              📱 ${isBn ? "WhatsApp শেয়ার" : "WhatsApp Share"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openEditSalesReturnModal('${sr.id}')" style="font-weight:700;">
              ✏️ ${isBn ? "এডিট করুন" : "Edit"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.deleteSalesReturn('${sr.id}')" style="font-weight:700;">
              🗑️ ${isBn ? "ফেরত মেমো মুছুন" : "Delete Return"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // 6. Purchase Return Details & Actions Modal
    window.App.openPurchaseReturnActionsModal = async function(returnId) {
      const pr = await dbGet("purchaseReturns", returnId);
      if (!pr) return showToast("ক্রয় ফেরত রেকর্ড পাওয়া যায়নি", "warning");
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700; display:flex; align-items:center; gap:6px;">
            <span>📦</span> <span>${isBn ? "ক্রয় ফেরত চালান" : "Purchase Return Slip"} (#${pr.returnNo || pr.id})</span>
          </h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
              <div><strong>${isBn ? "মহাজন:" : "Supplier:"}</strong> <span style="color:var(--text-main); font-weight:700;">${escapeHtml(pr.supplierName || (isBn ? "সাপ্লায়ার" : "Supplier"))}</span></div>
              <div><strong>${isBn ? "ক্রয় চালান #:" : "Purchase #:"}</strong> #${pr.purchaseRef || pr.purchaseId || "-"}</div>
            </div>

            <div style="font-size:18px; font-weight:700; color:var(--warning); margin-bottom:8px; font-family:monospace;">
              ${isBn ? "ফেরত মূল্য:" : "Return Amount:"} ${formatMoney(pr.totalReturnAmount || pr.total)}
            </div>

            <div style="font-size:12px; color:var(--text-muted); margin-bottom:6px;">
              <strong>📅 ${isBn ? "তারিখ ও সময়:" : "Date & Time:"}</strong> ${formatDate(pr.createdAt || pr.date)} ${formatTime(pr.createdAt || pr.date)}
            </div>

            ${(pr.items && Array.isArray(pr.items) && pr.items.length > 0) ? `
              <div style="margin-top:8px; border-top:1px dashed var(--border-color); padding-top:8px;">
                <div style="font-weight:700; font-size:11.5px; color:var(--text-muted); margin-bottom:4px;">
                  📦 ${isBn ? `ফেরত পণ্য তালিকা (${pr.items.length} টি):` : `Returned Items (${pr.items.length}):`}
                </div>
                <div style="max-height:120px; overflow-y:auto; font-size:11.5px;">
                  ${pr.items.map(it => {
                    const q = parseFloat(it.quantity ?? it.qty ?? 1) || 1;
                    const prc = parseFloat(it.purchasePrice ?? it.costPrice ?? 0) || 0;
                    const tot = parseFloat(it.total ?? (q * prc)) || (q * prc);
                    const name = it.productName || it.name || "পণ্য";
                    return `
                    <div style="display:flex; justify-content:space-between; padding:3px 0; border-bottom:1px dotted rgba(0,0,0,0.05);">
                      <span>• ${escapeHtml(name)} (${q} টি)</span>
                      <strong style="font-family:monospace;">${formatMoney(tot)}</strong>
                    </div>`;
                  }).join("")}
                </div>
              </div>
            ` : ""}
            ${pr.reason ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:6px;"><strong>📝 ${isBn ? "কারণ:" : "Reason:"}</strong> ${escapeHtml(pr.reason)}</div>` : ""}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openPurchaseReturnPrintPreview ? App.openPurchaseReturnPrintPreview('${pr.id}') : App.viewPurchaseReturnVoucher('${pr.id}')" style="font-weight:700;">
              🖨️ ${isBn ? "প্রিন্ট চালান" : "Print Return"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareUnifiedChallanWhatsApp('purchase_return', '${pr.id}')">
              📱 ${isBn ? "WhatsApp শেয়ার" : "WhatsApp Share"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openEditPurchaseReturnModal('${pr.id}')" style="font-weight:700;">
              ✏️ ${isBn ? "এডিট করুন" : "Edit"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.deletePurchaseReturn('${pr.id}')" style="font-weight:700;">
              🗑️ ${isBn ? "ফেরত চালানটি মুছুন" : "Delete Return"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // 7. Capital & Drawings Details & Actions Modal
    window.App.openCapitalActionsModal = async function(capitalId) {
      const c = await dbGet("capital", capitalId);
      if (!c) return showToast("মূলধন রেকর্ড পাওয়া যায়নি", "warning");
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const isDrawing = (c.type === "Drawing" || c.type === "Drawings");

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700; display:flex; align-items:center; gap:6px;">
            <span>💼</span> <span>${isDrawing ? (isBn ? "ব্যক্তিগত নগদ উত্তোলন ভাউচার" : "Owner Drawings Voucher") : (isBn ? "মূলধন বিনিয়োগ ভাউচার" : "Capital Investment Voucher")} (#${c.id})</span>
          </h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
              <div><strong>${isBn ? "বিনিয়োগকারী / মালিক:" : "Owner:"}</strong> <span style="color:var(--text-main); font-weight:700;">${escapeHtml(c.investorName || (isBn ? "মালিক" : "Owner"))}</span></div>
              <div><strong>${isBn ? "মাধ্যম:" : "Method:"}</strong> <span class="badge" style="font-size:11px;">${c.paymentMethod || "Cash"}</span></div>
            </div>

            <div style="font-size:18px; font-weight:700; color:${isDrawing ? 'var(--danger)' : 'var(--success)'}; margin-bottom:8px; font-family:monospace;">
              ${isDrawing ? (isBn ? "উত্তোলন:" : "Drawings:") : (isBn ? "বিনিয়োগ:" : "Capital In:")} ${isDrawing ? '-' : '+'}${formatMoney(c.amount)}
            </div>

            <div style="font-size:12px; color:var(--text-muted); margin-bottom:6px;">
              <strong>📅 ${isBn ? "তারিখ ও সময়:" : "Date & Time:"}</strong> ${formatDate(c.createdAt || c.date)} ${formatTime(c.createdAt || c.date)}
            </div>

            ${c.notes ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;"><strong>📝 ${isBn ? "বিবরণ:" : "Notes:"}</strong> ${escapeHtml(c.notes)}</div>` : ""}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openCapitalPrintPreview('${c.id}')" style="font-weight:700;">
              🖨️ ${isBn ? "প্রিন্ট ভাউচার" : "Print Voucher"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareUnifiedChallanWhatsApp('capital', '${c.id}')">
              📱 ${isBn ? "WhatsApp শেয়ার" : "WhatsApp Share"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openEditCapitalModal('${c.id}')" style="font-weight:700;">
              ✏️ ${isBn ? "ভাউচার এডিট করুন" : "Edit Voucher"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.deleteCapitalRecord('${c.id}')" style="font-weight:700;">
              🗑️ ${isBn ? "রেকর্ডটি মুছুন" : "Delete Record"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // 8. VAT Treasury Challan Details & Actions Modal
    window.App.openVatActionsModal = async function(vatId) {
      const v = await dbGet("vat_ledger", vatId);
      if (!v) return showToast("ট্যাক্স রেকর্ড পাওয়া যায়নি", "warning");
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700; display:flex; align-items:center; gap:6px;">
            <span>🏛️</span> <span>${isBn ? "সরকারি ভ্যাট ট্রেজারি চালান" : "Govt VAT Treasury Challan"}</span>
          </h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
              <div><strong>${isBn ? "প্রতিষ্ঠান:" : "Authority:"}</strong> <span style="color:var(--text-main); font-weight:700;">${escapeHtml(v.partyName || "জাতীয় রাজস্ব বোর্ড (NBR)")}</span></div>
              <div><strong>${isBn ? "চালান নম্বর:" : "Challan #:"}</strong> #${v.challanNo || v.id}</div>
            </div>

            <div style="font-size:18px; font-weight:700; color:var(--warning); margin-bottom:8px; font-family:monospace;">
              ${isBn ? "ভ্যাট পরিশোধ:" : "VAT Paid:"} -${formatMoney(v.taxAmount)}
            </div>

            <div style="font-size:12px; color:var(--text-muted); margin-bottom:6px;">
              <strong>📅 ${isBn ? "তারিখ:" : "Date:"}</strong> ${formatDate(v.date || v.createdAt)}
            </div>

            ${v.note ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;"><strong>📝 ${isBn ? "নোট:" : "Note:"}</strong> ${escapeHtml(v.note)}</div>` : ""}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openVatChallanReceiptModal('${v.id}')" style="font-weight:700;">
              📜 ${isBn ? "চালান স্লিপ প্রিন্ট" : "Print Challan Slip"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareUnifiedChallanWhatsApp('vat', '${v.id}')">
              📱 ${isBn ? "WhatsApp শেয়ার" : "WhatsApp Share"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openEditVatModal('${v.id}')" style="font-weight:700;">
              ✏️ ${isBn ? "চালান এডিট করুন" : "Edit Challan"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.deleteVatEntry('${v.id}')" style="font-weight:700;">
              🗑️ ${isBn ? "চালান মুছুন" : "Delete Challan"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // 9. Bank Transaction Slip Details & Actions Modal
    window.App.openBankTxActionsModal = async function(bankTxId) {
      const bt = await dbGet("bankTransactions", bankTxId);
      if (!bt) return showToast("ব্যাংক লেনদেন রেকর্ড পাওয়া যায়নি", "warning");
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700; display:flex; align-items:center; gap:6px;">
            <span>🏦</span> <span>${bt.type === "Deposit" ? (isBn ? "ব্যাংক জমা স্লিপ" : "Bank Deposit Slip") : (isBn ? "ব্যাংক উত্তোলন স্লিপ" : "Bank Withdrawal Slip")}</span>
          </h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
              <div><strong>${isBn ? "ব্যাংক / ওয়ালেট:" : "Bank:"}</strong> <span style="color:var(--text-main); font-weight:700;">${escapeHtml(bt.bankName || "Bank")}</span></div>
              <div><strong>${isBn ? "চেক / ভাউচার #:" : "Ref #:"}</strong> #${bt.refNo || bt.chequeNo || bt.id}</div>
            </div>

            <div style="font-size:18px; font-weight:700; color:${bt.type === 'Deposit' ? 'var(--success)' : 'var(--danger)'}; margin-bottom:8px; font-family:monospace;">
              ${bt.type === 'Deposit' ? (isBn ? "জমা:" : "Deposit:") : (isBn ? "উত্তোলন:" : "Withdrawal:")} ${bt.type === 'Deposit' ? '+' : '-'}${formatMoney(bt.amount)}
            </div>

            <div style="font-size:12px; color:var(--text-muted); margin-bottom:6px;">
              <strong>📅 ${isBn ? "তারিখ ও সময়:" : "Date & Time:"}</strong> ${formatDate(bt.createdAt || bt.date)} ${formatTime(bt.createdAt || bt.date)}
            </div>

            ${bt.description ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;"><strong>📝 ${isBn ? "বিবরণ:" : "Description:"}</strong> ${escapeHtml(bt.description)}</div>` : ""}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openBankTransactionVoucher('${bt.id}')" style="font-weight:700;">
              🏦 ${isBn ? "ব্যাংক স্লিপ প্রিন্ট" : "Print Bank Slip"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareUnifiedChallanWhatsApp('bank', '${bt.id}')">
              📱 ${isBn ? "WhatsApp শেয়ার" : "WhatsApp Share"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openEditBankTxModal('${bt.id}')" style="font-weight:700;">
              ✏️ ${isBn ? "এডিট করুন" : "Edit Slip"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.deleteBankTransaction('${bt.id}')" style="font-weight:700;">
              🗑️ ${isBn ? "লেনদেন মুছুন" : "Delete Transaction"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // 10. Cash Closing Details & Actions Modal
    window.App.openCashClosingActionsModal = async function(closingDateOrId) {
      const closings = await dbGetAll("cashClosings") || [];
      const cc = closings.find(c => (c.date && c.date === closingDateOrId) || (c.id && c.id.toString() === closingDateOrId.toString()));
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const closeDate = (cc && cc.date) ? cc.date : closingDateOrId;
      const closeId = (cc && (cc.id || cc.date)) ? (cc.id || cc.date) : closingDateOrId;
      const actual = cc ? (parseFloat(cc.actualCash ?? cc.countedCash ?? 0) || 0) : 0;
      const bankDrop = cc ? (parseFloat(cc.cashDrop ?? cc.bankDeposit ?? 0) || 0) : 0;

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700; display:flex; align-items:center; gap:6px;">
            <span>📑</span> <span>${isBn ? "দৈনিক ক্যাশ ক্লোজিং চালান" : "Daily Cash Closing Statement"} (${formatDate(closeDate)})</span>
          </h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
              <div><strong>${isBn ? "তারিখ:" : "Date:"}</strong> <span style="color:var(--text-main); font-weight:700;">${formatDate(closeDate)}</span></div>
              <div><strong>${isBn ? "ক্লোজিং কর্তা:" : "Closed By:"}</strong> ${escapeHtml(cc?.closedByName || (isBn ? "ক্যাশিয়ার" : "Cashier"))}</div>
            </div>

            <div style="font-size:18px; font-weight:700; color:var(--primary); margin-bottom:6px; font-family:monospace;">
              ${isBn ? "সমাপনী ক্যাশ স্থিতি:" : "Closing Drawer Cash:"} ${formatMoney(actual)}
            </div>
            ${bankDrop > 0 ? `<div style="font-size:12.5px; font-weight:700; color:var(--success); margin-bottom:6px;">🏦 ${isBn ? "ব্যাংক সেফ ড্রপ জমা:" : "Bank Safe Drop:"} ${formatMoney(bankDrop)}</div>` : ""}

            ${cc?.notes ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;"><strong>📝 ${isBn ? "নোট:" : "Note:"}</strong> ${escapeHtml(cc.notes)}</div>` : ""}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openCashClosingPrintPreview('${closeDate}')" style="font-weight:700;">
              🖨️ ${isBn ? "ক্লোজিং প্রিন্ট" : "Print Statement"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareUnifiedChallanWhatsApp('closing', '${closeId}')">
              📱 ${isBn ? "WhatsApp পাঠান" : "WhatsApp"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openEditCashClosingModal('${closeId}')" style="font-weight:700;">
              ✏️ ${isBn ? "এডিট করুন" : "Edit Statement"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.deleteCashClosingRecord('${closeId}')" style="font-weight:700;">
              🗑️ ${isBn ? "ক্লোজিং মুছুন (রিভার্স)" : "Delete & Reverse"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // 11. Courier & Delivery Slip Details & Actions Modal
    window.App.openDeliveryActionsModal = async function(deliveryId) {
      const d = await dbGet("deliveries", deliveryId);
      if (!d) return showToast("ডেলিভারি স্লিপ পাওয়া যায়নি", "warning");
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const cod = parseFloat(d.codAmount) || 0;
      const fee = parseFloat(d.deliveryCharge) || 0;

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700; display:flex; align-items:center; gap:6px;">
            <span>🚚</span> <span>${isBn ? "কুরিয়ার ও ডেলিভারি পার্সেল স্লিপ" : "Courier & Delivery Slip"} (#${escapeHtml(d.trackingCode || d.invoiceNo || d.id)})</span>
          </h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
              <div><strong>${isBn ? "প্রাপক:" : "Recipient:"}</strong> <span style="font-weight:700;">${escapeHtml(d.customerName || "Customer")}</span> ${d.customerPhone ? `(${escapeHtml(d.customerPhone)})` : ""}</div>
              <div><strong>${isBn ? "স্ট্যাটাস:" : "Status:"}</strong> <span class="badge">${escapeHtml(d.status || "Pending")}</span></div>
            </div>
            <div style="margin-bottom:6px;"><strong>${isBn ? "কুরিয়ার সার্ভিস:" : "Courier:"}</strong> ${escapeHtml(d.courierName || "Courier")} • <strong>${isBn ? "চালান #:" : "Invoice #:"}</strong> #${escapeHtml(d.invoiceNo || "-")}</div>
            <div style="font-size:17px; font-weight:700; color:var(--primary); font-family:monospace; margin-bottom:6px;">
              ${isBn ? "কন্ডিশন (COD):" : "COD Amount:"} ${formatMoney(cod)} <span style="font-size:12px; color:var(--text-muted);">(${isBn ? "চার্জ:" : "Fee:"} ${formatMoney(fee)})</span>
            </div>
            ${d.address ? `<div style="font-size:12px; color:var(--text-muted);">📍 ${escapeHtml(d.address)}</div>` : ""}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openDeliverySlipPrintPreview('${d.id}')" style="font-weight:700;">
              🖨️ ${isBn ? "পার্সেল স্লিপ প্রিন্ট" : "Print Slip"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareDeliveryWhatsApp('${d.id}')">
              📱 ${isBn ? "WhatsApp ট্র্যাকিং" : "WhatsApp Share"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openAddDeliveryModal('${d.id}')" style="font-weight:700;">
              ✏️ ${isBn ? "এডিট করুন" : "Edit Delivery"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.deleteDeliveryOrder('${d.id}')" style="font-weight:700;">
              🗑️ ${isBn ? "ডেলিভারি মুছুন (রিভার্স)" : "Delete & Reverse"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // 12. Quotation Details & Actions Modal
    window.App.openQuotationActionsModal = async function(qtnId) {
      const q = await dbGet("quotations", qtnId);
      if (!q) return showToast("কোটেশন পাওয়া যায়নি", "warning");
      const isBn = ((window.App?.currentLang || "en") === "bn");

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">📋 ${isBn ? "প্রাইস কোটেশন ও এস্টিমেট" : "Price Quotation"} (#${escapeHtml(q.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
              <div><strong>${isBn ? "ক্রেতা:" : "Customer:"}</strong> <strong>${escapeHtml(q.customerName || "Walk-in")}</strong> ${q.customerPhone ? `(${escapeHtml(q.customerPhone)})` : ""}</div>
              <div><span class="badge">${escapeHtml(q.status || "Pending")}</span></div>
            </div>
            <div style="font-size:18px; font-weight:700; color:var(--primary); font-family:monospace; margin-bottom:6px;">
              ${isBn ? "প্রস্তাবিত মূল্য:" : "Quoted Total:"} ${formatMoney(q.grandTotal || q.subtotal || 0)}
            </div>
            <div style="font-size:12px; color:var(--text-muted);">📅 ${isBn ? "তারিখ:" : "Date:"} ${formatDate(q.date || q.createdAt)} • ${isBn ? "মেয়াদ:" : "Valid Until:"} ${q.validUntil ? formatDate(q.validUntil) : "-"}</div>
            ${q.notes ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">📝 ${escapeHtml(q.notes)}</div>` : ""}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openQuotationPrintPreview('${q.id}')" style="font-weight:700;">
              🖨️ ${isBn ? "কোটেশন প্রিন্ট" : "Print Quotation"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareUnifiedChallanWhatsApp('quotation', '${q.id}')">
              📱 ${isBn ? "WhatsApp শেয়ার" : "WhatsApp Share"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openEditQuotationModal('${q.id}')" style="font-weight:700;">
              ✏️ ${isBn ? "এডিট করুন" : "Edit Quotation"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.deleteQuotationRecord('${q.id}')" style="font-weight:700;">
              🗑️ ${isBn ? "কোটেশন মুছুন" : "Delete Quotation"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // 13. Purchase Order (PO) Details & Actions Modal
    window.App.openPurchaseOrderActionsModal = async function(poId) {
      const po = await dbGet("purchaseOrders", poId);
      if (!po) return showToast("পারচেজ অর্ডার পাওয়া যায়নি", "warning");
      const isBn = ((window.App?.currentLang || "en") === "bn");

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">📝 ${isBn ? "সাপ্লায়ার ক্রয় অর্ডার (PO)" : "Purchase Order (PO)"} (#${escapeHtml(po.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
              <div><strong>${isBn ? "সাপ্লায়ার:" : "Supplier:"}</strong> <strong>${escapeHtml(po.supplierName || "Supplier")}</strong></div>
              <div><span class="badge">${escapeHtml(po.status || "Ordered")}</span></div>
            </div>
            <div style="font-size:18px; font-weight:700; color:var(--warning); font-family:monospace; margin-bottom:6px;">
              ${isBn ? "আনুমানিক অর্ডার মূল্য:" : "Estimated Total:"} ${formatMoney(po.grandTotal || 0)}
            </div>
            <div style="font-size:12px; color:var(--text-muted);">📅 ${isBn ? "তারিখ:" : "Date:"} ${formatDate(po.date || po.createdAt)} • ${isBn ? "সম্ভাব্য ডেলিভারি:" : "Expected:"} ${po.expectedDate ? formatDate(po.expectedDate) : "-"}</div>
            ${po.notes ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">📝 ${escapeHtml(po.notes)}</div>` : ""}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openPurchaseOrderPrintPreview('${po.id}')" style="font-weight:700;">
              🖨️ ${isBn ? "PO প্রিন্ট" : "Print PO"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareUnifiedChallanWhatsApp('po', '${po.id}')">
              📱 ${isBn ? "WhatsApp অর্ডার" : "WhatsApp Share"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openEditPurchaseOrderModal('${po.id}')" style="font-weight:700;">
              ✏️ ${isBn ? "এডিট করুন" : "Edit PO"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.deletePurchaseOrderRecord('${po.id}')" style="font-weight:700;">
              🗑️ ${isBn ? "PO মুছুন" : "Delete PO"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // 14. Staff Payroll Payslip Details & Actions Modal
    window.App.openPayrollActionsModal = async function(payId) {
      const p = await dbGet("staffPayroll", payId);
      if (!p) return showToast("বেতন ভাউচার পাওয়া যায়নি", "warning");
      const isBn = ((window.App?.currentLang || "en") === "bn");

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">👔 ${isBn ? "স্টাফ বেতন ও পে-স্লিপ ভাউচার" : "Staff Salary Payslip"} (#${escapeHtml(p.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
              <div><strong>${isBn ? "স্টাফের নাম:" : "Staff:"}</strong> <strong>${escapeHtml(p.staffName || "Staff")}</strong></div>
              <div><strong>${isBn ? "মাস:" : "Month:"}</strong> ${escapeHtml(p.month || "-")}</div>
            </div>
            <div style="font-size:18px; font-weight:700; color:var(--danger); font-family:monospace; margin-bottom:6px;">
              ${isBn ? "প্রদত্ত বেতন:" : "Salary Paid:"} -${formatMoney(p.amount || 0)}
            </div>
            <div style="font-size:12px; color:var(--text-muted);">💳 ${escapeHtml(p.paymentMethod || "Cash")} • 📅 ${formatDate(p.date || p.createdAt)}</div>
            ${p.notes ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">📝 ${escapeHtml(p.notes)}</div>` : ""}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openStaffPayslipPrintPreview('${p.id}')" style="font-weight:700;">
              🖨️ ${isBn ? "পে-স্লিপ প্রিন্ট" : "Print Payslip"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareUnifiedChallanWhatsApp('payroll', '${p.id}')">
              📱 ${isBn ? "WhatsApp শেয়ার" : "WhatsApp Share"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openEditPayrollModal('${p.id}')" style="font-weight:700;">
              ✏️ ${isBn ? "এডিট করুন" : "Edit Payslip"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.deleteStaffPayrollRecord('${p.id}')" style="font-weight:700;">
              🗑️ ${isBn ? "ভাউচার মুছুন (রিভার্স)" : "Delete & Reverse"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // 15. Staff Loan & Advance Details & Actions Modal
    window.App.openStaffLoanActionsModal = async function(loanId) {
      const ln = await dbGet("staffLoans", loanId);
      if (!ln) return showToast("স্টাফ লোন ভাউচার পাওয়া যায়নি", "warning");
      const isBn = ((window.App?.currentLang || "en") === "bn");

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">💳 ${isBn ? "স্টাফ লোন ও অগ্রিম ভাউচার" : "Staff Loan & Advance Voucher"} (#${escapeHtml(ln.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
              <div><strong>${isBn ? "স্টাফের নাম:" : "Staff:"}</strong> <strong>${escapeHtml(ln.staffName || "Staff")}</strong></div>
              <div><strong>${isBn ? "মাধ্যম:" : "Method:"}</strong> ${escapeHtml(ln.paymentMethod || "Cash")}</div>
            </div>
            <div style="font-size:18px; font-weight:700; color:var(--warning); font-family:monospace; margin-bottom:6px;">
              ${isBn ? "প্রদত্ত লোন:" : "Loan Amount:"} ${formatMoney(ln.loanAmount || 0)}
            </div>
            <div style="font-size:12px; color:var(--text-muted); margin-bottom:4px;">
              ${isBn ? "অবশিষ্ট লোন ব্যালেন্স:" : "Remaining Balance:"} <strong style="color:var(--danger);">${formatMoney(ln.remainingBalance ?? ln.loanAmount ?? 0)}</strong> • ${isBn ? "মাসিক কিস্তি:" : "Monthly Ded:"} ${formatMoney(ln.monthlyInstallment || 0)}
            </div>
            ${ln.notes ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">📝 ${escapeHtml(ln.notes)}</div>` : ""}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openStaffLoanPrintPreview('${ln.id}')" style="font-weight:700;">
              🖨️ ${isBn ? "লোন স্লিপ প্রিন্ট" : "Print Loan Slip"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareUnifiedChallanWhatsApp('staff_loan', '${ln.id}')">
              📱 ${isBn ? "WhatsApp শেয়ার" : "WhatsApp Share"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openEditStaffLoanModal('${ln.id}')" style="font-weight:700;">
              ✏️ ${isBn ? "এডিট করুন" : "Edit Loan"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.deleteStaffLoanRecord('${ln.id}')" style="font-weight:700;">
              🗑️ ${isBn ? "লোন মুছুন (রিভার্স)" : "Delete & Reverse"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // 16. Damage & Stock Write-Off Details & Actions Modal
    window.App.openDamageActionsModal = async function(dmgId) {
      const dmg = await dbGet("damageWriteOffs", dmgId);
      if (!dmg) return showToast("ড্যামেজ ভাউচার পাওয়া যায়নি", "warning");
      const isBn = ((window.App?.currentLang || "en") === "bn");

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">⚖️ ${isBn ? "ড্যামেজ ও স্টক রাইট-অফ ভাউচার" : "Damage Write-Off Voucher"} (#${escapeHtml(dmg.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
              <div><strong>${isBn ? "পণ্য:" : "Product:"}</strong> <strong>${escapeHtml(dmg.productName || "Product")}</strong></div>
              <div><strong>${isBn ? "পরিমাণ:" : "Qty:"}</strong> <span class="badge">${dmg.quantity} ${escapeHtml(dmg.unit || "pcs")}</span></div>
            </div>
            <div style="font-size:18px; font-weight:700; color:var(--danger); font-family:monospace; margin-bottom:6px;">
              ${isBn ? "মোট ক্ষতির পরিমাণ:" : "Total Loss:"} ${formatMoney(dmg.totalLoss || 0)}
            </div>
            <div style="font-size:12px; color:var(--text-muted);">📌 ${escapeHtml(dmg.reasonCategory || "-")} • 📅 ${formatDate(dmg.date || dmg.createdAt)}</div>
            ${dmg.notes ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">📝 ${escapeHtml(dmg.notes)}</div>` : ""}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openDamageVoucherPrintPreview('${dmg.id}')" style="font-weight:700;">
              🖨️ ${isBn ? "ভাউচার প্রিন্ট" : "Print Voucher"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareUnifiedChallanWhatsApp('damage', '${dmg.id}')">
              📱 ${isBn ? "WhatsApp শেয়ার" : "WhatsApp Share"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openEditDamageModal('${dmg.id}')" style="font-weight:700;">
              ✏️ ${isBn ? "এডিট করুন" : "Edit Voucher"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.reverseDamageWriteOff('${dmg.id}')" style="font-weight:700;">
              🗑️ ${isBn ? "রিভার্স ও মুছুন" : "Reverse & Delete"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // 17. Cheque & PDC Clearing Details & Actions Modal
    window.App.openChequeActionsModal = async function(chequeId) {
      const chq = await dbGet("chequeRegister", chequeId);
      if (!chq) return showToast("চেক রেকর্ড পাওয়া যায়নি", "warning");
      const isBn = ((window.App?.currentLang || "en") === "bn");

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">🏧 ${isBn ? "চেক ও PDC ক্লিয়ারিং ভাউচার" : "Cheque & PDC Clearing Slip"} (#${escapeHtml(chq.chequeNumber || chq.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
              <div><strong>${isBn ? "পক্ষ:" : "Party:"}</strong> <strong>${escapeHtml(chq.partyName || "Party")}</strong> (${chq.chequeType === "Receivable" ? "প্রাপ্য চেক" : "প্রদেয় চেক"})</div>
              <div><span class="badge">${escapeHtml(chq.status || "Pending")}</span></div>
            </div>
            <div style="font-size:18px; font-weight:700; color:var(--primary); font-family:monospace; margin-bottom:6px;">
              ${isBn ? "চেকের পরিমাণ:" : "Cheque Amount:"} ${formatMoney(chq.amount || 0)}
            </div>
            <div style="font-size:12px; color:var(--text-muted);">🏦 ${escapeHtml(chq.bankName || "Bank")} • 📅 ${isBn ? "ম্যাচিউরিটি:" : "Maturity:"} ${formatDate(chq.maturityDate || chq.date)}</div>
            ${chq.notes ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">📝 ${escapeHtml(chq.notes)}</div>` : ""}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openChequeVoucherPrintPreview('${chq.id}')" style="font-weight:700;">
              🖨️ ${isBn ? "চেক স্লিপ প্রিন্ট" : "Print Slip"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareUnifiedChallanWhatsApp('cheque', '${chq.id}')">
              📱 ${isBn ? "WhatsApp শেয়ার" : "WhatsApp Share"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openEditChequeModal('${chq.id}')" style="font-weight:700;">
              ✏️ ${isBn ? "এডিট করুন" : "Edit Cheque"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.deleteChequeRecord('${chq.id}')" style="font-weight:700;">
              🗑️ ${isBn ? "চেক মুছুন (রিভার্স)" : "Delete & Reverse"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // 18. Warranty & RMA Job Card Details & Actions Modal
    window.App.openWarrantyActionsModal = async function(claimId) {
      const w = await dbGet("warrantyClaims", claimId);
      if (!w) return showToast("ওয়ারেন্টি জব কার্ড পাওয়া যায়নি", "warning");
      const isBn = ((window.App?.currentLang || "en") === "bn");

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">🛡️ ${isBn ? "ওয়ারেন্টি ও সার্ভিসিং জব কার্ড" : "Warranty & RMA Job Card"} (#${escapeHtml(w.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
              <div><strong>${isBn ? "ক্রেতা:" : "Customer:"}</strong> <strong>${escapeHtml(w.customerName || "Customer")}</strong> ${w.customerPhone ? `(${escapeHtml(w.customerPhone)})` : ""}</div>
              <div><span class="badge">${escapeHtml(w.status || "Received")}</span></div>
            </div>
            <div style="margin-bottom:6px;"><strong>📦 ${isBn ? "পণ্য:" : "Product:"}</strong> ${escapeHtml(w.productName || "-")} ${w.serialNo ? `(SN: ${escapeHtml(w.serialNo)})` : ""}</div>
            <div style="font-size:16px; font-weight:700; color:var(--success); font-family:monospace; margin-bottom:6px;">
              ${isBn ? "সার্ভিস চার্জ:" : "Service Fee:"} ${formatMoney(w.serviceCharge || 0)} (${w.serviceChargePaid ? "Paid" : "Unpaid/Free"})
            </div>
            <div style="font-size:12px; color:var(--text-muted);">⚠️ ${escapeHtml(w.issueDescription || "-")}</div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openWarrantyClaimSlipPrint('${w.id}')" style="font-weight:700;">
              🖨️ ${isBn ? "জব কার্ড প্রিন্ট" : "Print Job Card"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareUnifiedChallanWhatsApp('warranty', '${w.id}')">
              📱 ${isBn ? "WhatsApp আপডেট" : "WhatsApp Share"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openWarrantyRmaAndFeeModal('${w.id}')" style="font-weight:700;">
              ✏️ ${isBn ? "RMA ও চার্জ এডিট" : "Edit Job Card"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.deleteWarrantyClaim('${w.id}')" style="font-weight:700;">
              🗑️ ${isBn ? "জব কার্ড মুছুন" : "Delete Job Card"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // 19. Physical Stock Audit Details & Actions Modal
    window.App.openStockAuditActionsModal = async function(auditId) {
      const a = await dbGet("stockAudits", auditId);
      if (!a) return showToast("স্টক অডিট শিট পাওয়া যায়নি", "warning");
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const adjs = Array.isArray(a.adjustments) ? a.adjustments : [];

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">🔍 ${isBn ? "ফিজিক্যাল স্টক অডিট ও মিলকরণ ভাউচার" : "Physical Stock Audit Voucher"} (#${escapeHtml(a.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
              <div><strong>${isBn ? "সমন্বয়কৃত আইটেম:" : "Items Reconciled:"}</strong> <strong>${adjs.length} টি পণ্য</strong></div>
              <div>📅 ${formatDate(a.date || a.createdAt)}</div>
            </div>
            <div style="display:flex; gap:14px; margin-bottom:8px; font-family:monospace; font-weight:700;">
              <span style="color:var(--danger);">${isBn ? "স্টক ঘাটতি (Loss):" : "Shortage Loss:"} ${formatMoney(a.totalLossValue || 0)}</span>
              <span style="color:var(--success);">${isBn ? "অতিরিক্ত স্টক (Gain):" : "Surplus Gain:"} ${formatMoney(a.totalGainValue || 0)}</span>
            </div>
            <div style="max-height:130px; overflow-y:auto; border-top:1px dashed var(--border-color); padding-top:6px; font-size:11.5px;">
              ${adjs.map(it => `
                <div style="display:flex; justify-content:space-between; padding:3px 0; border-bottom:1px dotted rgba(0,0,0,0.05);">
                  <span>• ${escapeHtml(it.productName)} (সিস্টেম: ${it.systemStock} → বাস্তব: ${it.physicalStock})</span>
                  <strong style="color:${it.variance < 0 ? 'var(--danger)' : 'var(--success)'};">${it.variance > 0 ? '+' + it.variance : it.variance} (${formatMoney(it.costImpact || 0)})</strong>
                </div>
              `).join("")}
            </div>
            ${a.notes ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:6px;">📝 ${escapeHtml(a.notes)}</div>` : ""}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary" onclick="App.closeModal(); App.openStockAuditPrintPreview('${a.id}')" style="font-weight:700;">
              🖨️ ${isBn ? "অডিট শিট প্রিন্ট" : "Print Audit"}
            </button>
            <button class="btn btn-outline" style="color:#25D366; font-weight:700; border-color:#25D366;" onclick="App.shareUnifiedChallanWhatsApp('audit', '${a.id}')">
              📱 ${isBn ? "WhatsApp শেয়ার" : "WhatsApp Share"}
            </button>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn btn-outline" onclick="App.closeModal(); App.openEditStockAuditModal('${a.id}')" style="font-weight:700;">
              ✏️ ${isBn ? "নোট এডিট করুন" : "Edit Audit"}
            </button>
            <button class="btn btn-outline c-danger" onclick="App.closeModal(); App.deleteStockAuditRecord('${a.id}')" style="font-weight:700;">
              🗑️ ${isBn ? "অডিট মুছুন ও স্টক রিভার্স" : "Reverse & Delete"}
            </button>
          </div>
        </div>
      `;
      window.App.openModal(html);
    };

    // =========================================================================
    // PRINT PREVIEWS FOR STAFF LOAN & STOCK AUDIT
    // =========================================================================
    window.App.openStaffLoanPrintPreview = async function(loanId) {
      const ln = await dbGet("staffLoans", loanId);
      if (!ln) return showToast("স্টাফ লোন রেকর্ড পাওয়া যায়নি", "warning");
      const staff = ln.staffId ? await dbGet("users", ln.staffId) : null;
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const shopName = window.App?.settings?.shopName || "মেসার্স জেনারেল স্টোর";
      const shopAddr = window.App?.settings?.shopAddress || "";
      const shopPhone = window.App?.settings?.shopPhone || "";
      const shopLogo = window.App?.settings?.shopLogo || "";
      const totalLoan = Math.max(0, parseFloat(ln.loanAmount) || 0);
      const monthlyEmi = Math.max(0, parseFloat(ln.monthlyEmi ?? ln.monthlyInstallment) || 0);
      const remBal = Math.max(0, parseFloat(ln.remainingBalance ?? ln.loanAmount) || 0);
      const paidAmt = Math.max(0, totalLoan - remBal);
      const recPct = totalLoan > 0 ? Math.min(100, Math.round((paidAmt / totalLoan) * 100)) : 0;
      const dateStr = formatDate(ln.date || ln.createdAt);
      const wordsStr = typeof window.App.formatPrintMoneyInWords === "function"
        ? window.App.formatPrintMoneyInWords(totalLoan, isBn)
        : "";

      window.App.openPrintPreviewModal({
        title: isBn ? "স্টাফ লোন ও অগ্রিম ভাউচার" : "Staff Loan & Advance Voucher",
        docTitle: `Staff_Loan_${ln.id}`,
        defaultFormat: "a4",
        options: { showLogo: true, showCustomer: true, showFooter: true, showSignatures: true, showWatermark: true, showStamp: false },
        renderHtml: (format, opts = {}) => {
          const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
          const dateStr = formatDate(ln.date || ln.createdAt);
          const wordsStr = typeof window.App.formatPrintMoneyInWords === "function"
            ? window.App.formatPrintMoneyInWords(totalLoan, isBn)
            : "";
          const isThermal = format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58";
          const showLogo = opts.showLogo !== false;
          const showStaff = opts.showCustomer !== false;
          const showSig = opts.showFooter !== false && opts.showSignatures !== false;
          const showWm = opts.showWatermark !== false;
          const showStamp = !!opts.showStamp;

          if (isThermal) {
            return `
              <div class="pos-receipt" style="font-family:'Courier New', monospace; font-size:11.5px; color:#000; padding:4px; font-variant-numeric:tabular-nums;">
                <div style="text-align:center; border-bottom:1.5px dashed #000; padding-bottom:6px; margin-bottom:6px;">
                  ${showLogo && shopLogo ? `<img src="${shopLogo}" alt="Logo" class="receipt-logo" style="max-height:38px; margin:0 auto 4px; display:block;" />` : ""}
                  <div style="font-size:15px; font-weight:700;">${escapeHtml(shopName)}</div>
                  ${shopAddr ? `<div style="font-size:10px;">${escapeHtml(shopAddr)}</div>` : ""}
                  ${shopPhone ? `<div style="font-size:10px;">📞 ${escapeHtml(shopPhone)}</div>` : ""}
                  <div style="margin-top:4px; font-weight:700; font-size:11.5px; border:1px solid #000; padding:2px 6px; display:inline-block;">
                    ${isBn ? "স্টাফ লোন ও কিস্তি ভাউচার" : "STAFF LOAN VOUCHER"}
                  </div>
                </div>
                ${showStaff ? `
                  <div class="receipt-customer-box" style="margin-bottom:6px; line-height:1.4; font-size:11px;">
                    <div><strong>${isBn ? "লোন নং:" : "Loan ID:"}</strong> #${escapeHtml(ln.id)}</div>
                    <div><strong>${isBn ? "তারিখ:" : "Date:"}</strong> ${escapeHtml(dateStr)}</div>
                    <div><strong>${isBn ? "স্টাফ:" : "Staff:"}</strong> ${escapeHtml(ln.staffName || staff?.name || "Staff")}</div>
                    ${staff?.designation ? `<div><strong>${isBn ? "পদবী:" : "Role:"}</strong> ${escapeHtml(staff.designation)}</div>` : ""}
                    <div><strong>${isBn ? "মাধ্যম:" : "Method:"}</strong> ${escapeHtml(ln.paymentMethod || "Cash")}</div>
                  </div>
                ` : ""}
                <div style="border-top:1px dashed #000; border-bottom:1px dashed #000; padding:6px 0; margin:6px 0; line-height:1.5;">
                  <div style="display:flex; justify-content:space-between; font-weight:700; font-size:12.5px;">
                    <span>${isBn ? "মোট প্রদত্ত লোন:" : "Loan Amount:"}</span>
                    <span>${formatMoney(totalLoan)}</span>
                  </div>
                  <div style="display:flex; justify-content:space-between;">
                    <span>${isBn ? "মাসিক কিস্তি:" : "Monthly EMI:"}</span>
                    <span>${formatMoney(monthlyEmi)}</span>
                  </div>
                  <div style="display:flex; justify-content:space-between;">
                    <span>${isBn ? "আদায়কৃত টাকা (" + recPct + "%):" : "Recovered (" + recPct + "%):"}</span>
                    <span>${formatMoney(paidAmt)}</span>
                  </div>
                  <div style="display:flex; justify-content:space-between; font-weight:700; border-top:1px dotted #000; padding-top:4px; margin-top:4px;">
                    <span>${isBn ? "বর্তমান বকেয়া:" : "Remaining Due:"}</span>
                    <span>${formatMoney(remBal)}</span>
                  </div>
                </div>
                ${wordsStr ? `<div style="font-size:10px; margin-bottom:6px;"><strong>${isBn ? "কথায়:" : "In Words:"}</strong> ${escapeHtml(wordsStr)}</div>` : ""}
                ${ln.notes ? `<div style="font-size:10px; margin-bottom:6px;"><strong>${isBn ? "বিবরণ:" : "Note:"}</strong> ${escapeHtml(ln.notes)}</div>` : ""}
                ${showSig ? `
                  <div class="receipt-footer-sig" style="display:flex; justify-content:space-between; margin-top:24px; font-size:10px;">
                    <span style="border-top:1px dashed #000; padding-top:2px;">${isBn ? "স্টাফের স্বাক্ষর" : "Staff Sig."}</span>
                    <span style="border-top:1px dashed #000; padding-top:2px;">${isBn ? "কর্তৃপক্ষ" : "Authorized"}</span>
                  </div>
                ` : ""}
              </div>
            `;
          }

          return `
            <div style="font-family:system-ui, -apple-system, sans-serif; padding:18px; color:#000; border:2px solid #000; border-radius:8px; position:relative; font-variant-numeric:tabular-nums;">
              ${showWm ? `<div class="receipt-watermark" style="position:absolute; top:48%; left:50%; transform:translate(-50%,-50%) rotate(-24deg); font-size:52px; font-weight:900; color:rgba(0,0,0,0.045); pointer-events:none; white-space:nowrap; z-index:0;">${remBal <= 0 ? (isBn ? "লোন পরিশোধিত" : "LOAN SETTLED") : (isBn ? "স্টাফ লোন" : "STAFF LOAN")}</div>` : ""}
              <div style="position:relative; z-index:1;">
                ${typeof window.App.buildHrPrintHeaderHtml === "function"
                  ? window.App.buildHrPrintHeaderHtml(
                      isBn ? "স্টাফ লোন ও মাসিক কিস্তি ভাউচার" : "OFFICIAL STAFF LOAN & EMI VOUCHER",
                      `${isBn ? "ভাউচার নং" : "Voucher No"}: #${escapeHtml(ln.id)} • ${isBn ? "তারিখ" : "Date"}: ${escapeHtml(dateStr)}`,
                      showLogo
                    )
                  : `<div style="text-align:center; border-bottom:2px solid #000; padding-bottom:10px; margin-bottom:14px;"><h2 style="margin:0; font-size:20px; font-weight:700;">${escapeHtml(shopName)}</h2></div>`
                }

                ${showStaff ? `
                  <div class="receipt-customer-box" style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:14px; background:#f8fafc; padding:10px 14px; border:1px solid #000; border-radius:6px; gap:12px; flex-wrap:wrap;">
                    <div>
                      <div><strong>${isBn ? "স্টাফের নাম:" : "Staff Name:"}</strong> ${escapeHtml(ln.staffName || staff?.name || "Staff")}</div>
                      <div><strong>${isBn ? "পদবী ও মোবাইল:" : "Role & Phone:"}</strong> ${escapeHtml(staff?.designation || (isBn ? "স্টাফ" : "Staff"))} ${staff?.phone ? `• 📞 ${escapeHtml(staff.phone)}` : ""}</div>
                    </div>
                    <div style="text-align:right;">
                      <div><strong>${isBn ? "পেমেন্ট মাধ্যম:" : "Payment Method:"}</strong> ${escapeHtml(ln.paymentMethod || "Cash")}</div>
                      <div><strong>${isBn ? "লোন স্ট্যাটাস:" : "Loan Status:"}</strong> <span style="font-weight:700;">${remBal > 0 ? (isBn ? "চলমান" : "Active") : (isBn ? "পরিশোধিত" : "Settled")}</span></div>
                    </div>
                  </div>
                ` : ""}

                <table style="width:100%; border-collapse:collapse; font-size:12.5px; margin-bottom:14px;">
                  <thead>
                    <tr style="background:#f1f5f9;">
                      <th style="border:1px solid #000; padding:8px; text-align:left;">${isBn ? "বিবরণ / উদ্দেশ্য" : "Particulars / Reason"}</th>
                      <th style="border:1px solid #000; padding:8px; text-align:right;">${isBn ? "মোট প্রদত্ত ঋণ" : "Loan Amount"}</th>
                      <th style="border:1px solid #000; padding:8px; text-align:right;">${isBn ? "মাসিক কিস্তি" : "Monthly EMI"}</th>
                      <th style="border:1px solid #000; padding:8px; text-align:right;">${isBn ? "আদায়কৃত টাকা" : "Recovered"}</th>
                      <th style="border:1px solid #000; padding:8px; text-align:right;">${isBn ? "বর্তমান বকেয়া" : "Remaining Balance"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style="border:1px solid #000; padding:9px 8px; font-weight:700;">${escapeHtml(ln.notes || (isBn ? "স্টাফ লোন / বেতন অগ্রিম প্রদান" : "Staff Loan / Salary Advance"))}</td>
                      <td style="border:1px solid #000; padding:9px 8px; text-align:right; font-weight:700;">${formatMoney(totalLoan)}</td>
                      <td style="border:1px solid #000; padding:9px 8px; text-align:right; font-weight:700;">${formatMoney(monthlyEmi)} / ${isBn ? "মাস" : "mo"}</td>
                      <td style="border:1px solid #000; padding:9px 8px; text-align:right; font-weight:700;">${formatMoney(paidAmt)} (${recPct}%)</td>
                      <td style="border:1px solid #000; padding:9px 8px; text-align:right; font-weight:700;">${formatMoney(remBal)}</td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr style="background:#f3f4f6; font-weight:700;">
                      <td style="border:1px solid #000; padding:8px;">${isBn ? "সর্বমোট হিসাব" : "Grand Total"}</td>
                      <td style="border:1px solid #000; padding:8px; text-align:right;">${formatMoney(totalLoan)}</td>
                      <td style="border:1px solid #000; padding:8px; text-align:right;">${formatMoney(monthlyEmi)}</td>
                      <td style="border:1px solid #000; padding:8px; text-align:right;">${formatMoney(paidAmt)}</td>
                      <td style="border:1px solid #000; padding:8px; text-align:right;">${formatMoney(remBal)}</td>
                    </tr>
                  </tfoot>
                </table>

                ${wordsStr ? `
                  <div style="border:1px dashed #000; padding:7px 12px; border-radius:6px; font-size:12px; margin-bottom:14px; background:#fafafa;">
                    <strong>🗣️ ${isBn ? "কথায় (প্রদত্ত লোন):" : "In Words (Loan Amount):"}</strong> ${escapeHtml(wordsStr)}
                  </div>
                ` : ""}

                ${showStamp ? `
                  <div class="receipt-stamp-box" style="text-align:right; margin:10px 0;">
                    <span style="display:inline-block; border:2px solid #000; padding:4px 12px; font-weight:700; font-size:12px; border-radius:4px; transform:rotate(-5deg);">
                      ${remBal <= 0 ? (isBn ? "✅ লোন সম্পূর্ণ পরিশোধিত" : "✅ LOAN FULLY PAID") : (isBn ? "🏦 অনুমোদিত স্টাফ লোন" : "🏦 APPROVED STAFF LOAN")}
                    </span>
                  </div>
                ` : ""}

                ${showSig && typeof window.App.buildHrPrintSignatureFooterHtml === "function"
                  ? window.App.buildHrPrintSignatureFooterHtml(
                      isBn ? "গ্রহীতার (স্টাফ) স্বাক্ষর" : "Recipient (Staff) Signature",
                      isBn ? "হিসাবরক্ষক / এইচআর" : "Accounts / HR",
                      isBn ? "কর্তৃপক্ষ / মালিকের স্বাক্ষর" : "Authorized Signature"
                    )
                  : ""}
              </div>
            </div>
          `;
        }
      });
    };

    window.App.openStockAuditPrintPreview = async function(auditId) {
      const a = await dbGet("stockAudits", auditId);
      if (!a) return showToast("স্টক অডিট শিট পাওয়া যায়নি", "warning");
      const shopName = window.App?.settings?.shopName || "মেসার্স জেনারেল স্টোর";
      const adjs = Array.isArray(a.adjustments) ? a.adjustments : [];
      window.App.openPrintPreviewModal({
        title: _txt("Physical Stock Audit & Reconciliation Report", "ফিজিক্যাল স্টক অডিট ও মিলকরণ প্রতিবেদন"),
        docTitle: `Stock_Audit_${a.id}`,
        defaultFormat: "a4",
        renderHtml: (format, opts = {}) => {
          const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
          return `
          <div style="font-family:system-ui, sans-serif; padding:16px; color:#000;">
            <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:10px; margin-bottom:14px;">
              <h2 style="margin:0; font-size:20px; font-weight:700;">${escapeHtml(shopName)}</h2>
              <div style="font-size:14px; font-weight:700; margin-top:4px;">${isBn ? `ফিজিক্যাল স্টক অডিট ও স্টক মিলকরণ ভাউচার (#${escapeHtml(a.id)})` : `Physical Stock Audit & Reconciliation Voucher (#${escapeHtml(a.id)})`}</div>
              <div style="font-size:11.5px; color:#444;">${isBn ? "তারিখ:" : "Date:"} ${formatDate(a.date || a.createdAt)} • ${isBn ? `মোট সমন্বয়কৃত পণ্য: ${adjs.length} টি` : `Total Adjusted Items: ${adjs.length}`}</div>
            </div>
            <div style="display:flex; justify-content:space-between; background:#f8fafc; border:1px solid #000; padding:8px 12px; margin-bottom:12px; font-size:12.5px; font-weight:700;">
              <div>${isBn ? "মোট স্টক ঘাটতি:" : "Total Shortage Loss:"} ${formatMoney(a.totalLossValue || 0)}</div>
              <div>${isBn ? "মোট অতিরিক্ত স্টক:" : "Total Surplus Gain:"} ${formatMoney(a.totalGainValue || 0)}</div>
            </div>
            <table style="width:100%; border-collapse:collapse; font-size:12px;">
              <thead>
                <tr style="background:#f1f5f9;">
                  <th style="border:1px solid #000; padding:6px; text-align:left;">${isBn ? "পণ্যের নাম" : "Product Name"}</th>
                  <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "সিস্টেম স্টক" : "System Stock"}</th>
                  <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "বাস্তব স্টক" : "Physical Stock"}</th>
                  <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "পার্থক্য" : "Variance"}</th>
                  <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "আর্থিক প্রভাব" : "Financial Impact"}</th>
                </tr>
              </thead>
              <tbody>
                ${adjs.map(it => `
                  <tr>
                    <td style="border:1px solid #000; padding:6px; font-weight:700;">${escapeHtml(it.productName)}</td>
                    <td style="border:1px solid #000; padding:6px; text-align:right;">${it.systemStock}</td>
                    <td style="border:1px solid #000; padding:6px; text-align:right;">${it.physicalStock}</td>
                    <td style="border:1px solid #000; padding:6px; text-align:right; font-weight:700;">${it.variance > 0 ? '+' + it.variance : it.variance}</td>
                    <td style="border:1px solid #000; padding:6px; text-align:right; font-weight:700;">${formatMoney(it.costImpact || 0)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
          `;
        }
      });
    };

    // =========================================================================
    // FULL REVERSAL DELETE HANDLERS FOR CLOSING, DELIVERY & STOCK AUDIT
    // =========================================================================
    window.App.deleteCashClosingRecord = async function(closingDateOrId) {
      const closings = await dbGetAll("cashClosings") || [];
      const cc = closings.find(c => (c.id && String(c.id) === String(closingDateOrId)) || (c.date && String(c.date) === String(closingDateOrId)));
      if (!cc) return showToast("ক্যাশ ক্লোজিং রেকর্ড পাওয়া যায়নি", "warning");

      const ok = await App.confirmAction({
        title: "দৈনিক ক্যাশ ক্লোজিং বাতিল ও রিভার্স নিশ্চিতকরণ",
        message: `আপনি কি ${formatDate(cc.date)} তারিখের ক্যাশ ক্লোজিং স্টেটমেন্টটি মুছে ফেলতে চান?`,
        details: "ক্লোজিংয়ের সাথে যুক্ত ব্যাংক সেফ ড্রপ জমা এবং অটো-অ্যাডজাস্টেড ক্যাশ উদ্বৃত্ত/ঘাটতি ভাউচার স্বয়ংক্রিয়ভাবে রিভার্স হবে এবং রিসাইকেল বিনে সংরক্ষিত থাকবে।",
        confirmText: "🗑️ হ্যাঁ, রিভার্স ও রিসাইকেল বিনে পাঠান",
        cancelText: "বাতিল",
        danger: true,
        icon: "📑"
      });
      if (!ok) return;

      const closeDate = cc.date;
      const dropTxId = `BT-DROP-${closeDate}`;
      const dropTx = await dbGet("bankTransactions", dropTxId);
      if (dropTx) {
        cc._linkedBankTxRecord = Object.assign({}, dropTx);
        if (dropTx.accountId) {
          const acc = await dbGet("bankAccounts", dropTx.accountId);
          if (acc) {
            acc.currentBalance = Math.max(0, roundMoney((parseFloat(acc.currentBalance) || 0) - (parseFloat(dropTx.amount) || 0)));
            acc.updatedAt = new Date().toISOString();
            await dbPut("bankAccounts", acc);
          }
        }
        await dbDelete("bankTransactions", dropTxId);
        if (window.AccountingEngine && typeof window.AccountingEngine.onRecordDelete === "function") {
          await window.AccountingEngine.onRecordDelete("bankTransactions", dropTxId);
        }
      }

      const surplusId = `INC-SURPLUS-${closeDate}`;
      const surplusRec = await dbGet("income", surplusId);
      if (surplusRec) {
        cc._linkedSurplusRecord = Object.assign({}, surplusRec);
        await dbDelete("income", surplusId);
        if (window.AccountingEngine && typeof window.AccountingEngine.onRecordDelete === "function") {
          await window.AccountingEngine.onRecordDelete("income", surplusId);
        }
      }

      const shortageId = `EXP-SHORTAGE-${closeDate}`;
      const shortageRec = await dbGet("expenses", shortageId);
      if (shortageRec) {
        cc._linkedShortageRecord = Object.assign({}, shortageRec);
        await dbDelete("expenses", shortageId);
        if (window.AccountingEngine && typeof window.AccountingEngine.onRecordDelete === "function") {
          await window.AccountingEngine.onRecordDelete("expenses", shortageId);
        }
      }

      await App.moveToRecycleBin("cashClosings", cc, {
        itemType: "cash_closing",
        title: `ক্যাশ ক্লোজিং স্টেটমেন্ট (${formatDate(closeDate)})`,
        summary: `সমাপনী ক্যাশ: ${formatMoney(cc.actualCash ?? cc.countedCash ?? 0)} • ব্যাংক জমা: ${formatMoney(cc.cashDrop ?? cc.bankDeposit ?? 0)}`
      });

      showToast("ক্যাশ ক্লোজিং রিসাইকেল বিনে পাঠানো হয়েছে এবং ব্যাংক/ক্যাশ সমন্বয় রিভার্স হয়েছে", "info");
      if (window.App.currentView === "invoices" && typeof renderInvoices === "function") {
        renderInvoices(document.getElementById("viewContainer"));
      } else if (window.App.currentView === "cash_closing" && typeof renderCashClosing === "function") {
        renderCashClosing(document.getElementById("viewContainer"));
      }
    };

    window.App.deleteDeliveryOrder = async function(deliveryId) {
      const d = await dbGet("deliveries", deliveryId);
      if (!d) return showToast("ডেলিভারি অর্ডার পাওয়া যায়নি", "warning");

      const ok = await App.confirmAction({
        title: "কুরিয়ার ডেলিভারি স্লিপ মুছে ফেলা ও রিভার্স নিশ্চিতকরণ",
        message: `আপনি কি চালান #${d.invoiceNo || d.id}-এর কুরিয়ার ডেলিভারি রেকর্ডটি মুছে ফেলতে চান?`,
        details: "ডেলিভারির কারণে আদায়কৃত কন্ডিশন (COD) পেমেন্ট বা ডেলিভারি খরচের ভাউচার থাকলে তা স্বয়ংক্রিয়ভাবে রিভার্স হবে এবং রিসাইকেল বিনে সংরক্ষিত থাকবে।",
        confirmText: "🗑️ হ্যাঁ, রিভার্স ও রিসাইকেল বিনে পাঠান",
        cancelText: "বাতিল",
        danger: true,
        icon: "🚚"
      });
      if (!ok) return;

      // Reverse linked COD customer payment if Delivered
      if (d.status === "Delivered" && d.invoiceNo) {
        const allCp = await dbGetAll("customerPayments") || [];
        const codPay = allCp.find(cp => cp.id && String(cp.id).startsWith("CPAY-COD-") && cp.notes && cp.notes.includes(`#${d.invoiceNo}`));
        if (codPay) {
          d._linkedCodPaymentRecord = Object.assign({}, codPay);
          const codAmt = parseFloat(codPay.amount) || 0;
          if (codPay.customerId && codAmt > 0) {
            const cust = await dbGet("customers", codPay.customerId);
            if (cust) {
              cust.dueBalance = roundMoney((parseFloat(cust.dueBalance) || 0) + codAmt);
              cust.updatedAt = new Date().toISOString();
              await dbPut("customers", cust);
            }
          }
          const inv = await dbGet("invoices", d.invoiceNo) || (await dbGetAll("invoices")).find(i => i.invoiceNo === d.invoiceNo);
          if (inv && codAmt > 0) {
            inv.paidAmount = Math.max(0, roundMoney((parseFloat(inv.paidAmount) || 0) - codAmt));
            inv.dueAmount = roundMoney((parseFloat(inv.dueAmount) || 0) + codAmt);
            await dbPut("invoices", inv);
            await dbPut("sales", inv);
          }
          await dbDelete("customerPayments", codPay.id);
          if (window.AccountingEngine && typeof window.AccountingEngine.onRecordDelete === "function") {
            await window.AccountingEngine.onRecordDelete("customerPayments", codPay.id);
          }
        }
      }

      // Reverse linked courier expense if any
      if (d.invoiceNo) {
        const allExp = await dbGetAll("expenses") || [];
        const dlvExp = allExp.find(e => e.id && (String(e.id).startsWith("EXP-DLV-") || String(e.id).startsWith("EXP-DLVRET-")) && e.title && e.title.includes(`#${d.invoiceNo}`));
        if (dlvExp) {
          d._linkedDlvExpenseRecord = Object.assign({}, dlvExp);
          await dbDelete("expenses", dlvExp.id);
          if (window.AccountingEngine && typeof window.AccountingEngine.onRecordDelete === "function") {
            await window.AccountingEngine.onRecordDelete("expenses", dlvExp.id);
          }
        }
      }

      await App.moveToRecycleBin("deliveries", d, {
        itemType: "delivery",
        title: `কুরিয়ার পার্সেল #${d.trackingCode || d.invoiceNo || d.id} (${d.customerName || 'Customer'})`,
        summary: `কুরিয়ার: ${d.courierName || '-'} • COD: ${formatMoney(d.codAmount || 0)} • স্ট্যাটাস: ${d.status || 'Pending'}`
      });

      showToast("ডেলিভারি স্লিপ রিসাইকেল বিনে পাঠানো হয়েছে এবং সংশ্লিষ্ট হিসাব রিভার্স হয়েছে", "info");
      if (window.App.currentView === "invoices" && typeof renderInvoices === "function") {
        renderInvoices(document.getElementById("viewContainer"));
      } else if (window.App.currentView === "deliveries" && typeof window.App.renderDeliveriesView === "function") {
        window.App.renderDeliveriesView(document.getElementById("viewContainer"));
      }
    };

    window.App.deleteStockAuditRecord = async function(auditId) {
      const aud = await dbGet("stockAudits", auditId);
      if (!aud) return showToast("স্টক অডিট রেকর্ড পাওয়া যায়নি", "warning");

      const adjs = Array.isArray(aud.adjustments) ? aud.adjustments : [];
      const ok = await App.confirmAction({
        title: "ফিজিক্যাল স্টক অডিট বাতিল ও স্টক রিভার্স নিশ্চিতকরণ",
        message: `আপনি কি স্টক অডিট ভাউচার #${aud.id} (${adjs.length} টি পণ্য) মুছে ফেলে স্টক পূর্বাবস্থায় ফিরিয়ে নিতে চান?`,
        details: "অডিটের কারণে যেসব পণ্যের স্টক কমানো বা বাড়ানো হয়েছিল তা স্বয়ংক্রিয়ভাবে বিপরীত সমন্বয় (Reverse) হবে এবং ঘাটতি খরচের ভাউচার থাকলে তাও মুছে যাবে।",
        confirmText: "🗑️ হ্যাঁ, স্টক রিভার্স ও রিসাইকেল বিনে পাঠান",
        cancelText: "বাতিল",
        danger: true,
        icon: "🔍"
      });
      if (!ok) return;

      const nowIso = new Date().toISOString();
      for (const adj of adjs) {
        const diff = parseFloat(adj.variance) || 0;
        if (Math.abs(diff) > 0.0001 && adj.productId) {
          await recordStockMovement(
            adj.productId,
            "Stock Audit Reversal",
            -diff,
            `Reversed Physical Stock Audit #${aud.id}`,
            aud.id,
            nowIso
          );
        }
      }

      const allExp = await dbGetAll("expenses") || [];
      const linkedExp = allExp.find(e => (aud.expenseId && e.id === aud.expenseId) || (String(e.id || "").startsWith("EXP-AUD-") && ((e.notes && e.notes.includes(aud.id)) || (e.title && e.title.includes(aud.id)))));
      if (linkedExp) {
        aud._linkedExpenseRecord = Object.assign({}, linkedExp);
        await dbDelete("expenses", linkedExp.id);
        if (window.AccountingEngine && typeof window.AccountingEngine.onRecordDelete === "function") {
          await window.AccountingEngine.onRecordDelete("expenses", linkedExp.id);
        }
      }

      await App.moveToRecycleBin("stockAudits", aud, {
        itemType: "stock_audit",
        title: `ফিজিক্যাল স্টক অডিট #${aud.id} (${adjs.length} আইটেম)`,
        summary: `স্টক ঘাটতি: ${formatMoney(aud.totalLossValue || 0)} • অতিরিক্ত স্টক: ${formatMoney(aud.totalGainValue || 0)}`
      });

      showToast("স্টক অডিট রিভার্স করে রিসাইকেল বিনে পাঠানো হয়েছে", "info");
      if (window.App.currentView === "invoices" && typeof renderInvoices === "function") {
        renderInvoices(document.getElementById("viewContainer"));
      } else if (window.App.currentView === "stock_audit" && typeof window.App.renderStockAuditView === "function") {
        window.App.renderStockAuditView();
      }
    };

    // =========================================================================
    // EDIT MODALS WITH LIVE BALANCE & LEDGER SYNC FOR ALL VOUCHER TYPES
    // =========================================================================
    window.App.openEditCustomerPaymentModal = async function(paymentId) {
      const cp = await dbGet("customerPayments", paymentId);
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!cp) return showToast(isBn ? "পেমেন্ট রসিদ পাওয়া যায়নি" : "Payment receipt not found", "warning");
      const oldAmt = parseFloat(cp.amount) || 0;
      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">✏️ ${isBn ? "কাস্টমার বকেয়া আদায় রসিদ সংশোধন" : "Edit Customer Payment Receipt"} (#${escapeHtml(cp.receiptNo || cp.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="max-width:500px;">
          <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; margin-bottom:12px; border:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div>
              <div style="font-size:11px; color:var(--text-muted);">${isBn ? "কাস্টমার ও তারিখ" : "Customer & Date"}</div>
              <div style="font-size:13px; font-weight:700;">👤 ${escapeHtml(cp.customerName || "Walk-in")} • <span style="font-weight:600; color:var(--text-muted);">${formatDate(cp.date || cp.createdAt)}</span></div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px; color:var(--text-muted);">${isBn ? "পূর্বের আদায়" : "Previous Amount"}</div>
              <div style="font-size:15px; font-weight:700; color:var(--primary); font-variant-numeric:tabular-nums;">${formatMoney(oldAmt)}</div>
            </div>
          </div>
          <div class="grid-2" style="gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "আদায়কৃত টাকার পরিমাণ (৳) *:" : "Collected Amount (৳) *:"}</label>
              <input type="number" id="editCpAmount" class="form-control" step="any" style="font-weight:700; font-size:15px; font-variant-numeric:tabular-nums;" value="${oldAmt}" />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "পেমেন্ট মাধ্যম:" : "Payment Method:"}</label>
              <select id="editCpMethod" class="form-control" style="font-weight:700;">
                ${["Cash", "bKash", "Nagad", "Bank", "Cheque"].map(m => `<option value="${m}" ${cp.paymentMethod === m ? 'selected' : ''}>${m}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">${isBn ? "নোট / বিবরণ:" : "Notes / Remarks:"}</label>
            <input type="text" id="editCpNotes" class="form-control" value="${escapeHtml(cp.notes || '')}" placeholder="${isBn ? 'মন্তব্য লিখুন...' : 'Enter notes...'}" />
          </div>
          <div style="font-size:11.5px; color:var(--text-muted); background:rgba(15, 118, 110, 0.06); padding:8px 10px; border-radius:6px; margin-bottom:12px;">
            🔄 ${isBn ? "সংরক্ষণ করলে কাস্টমারের বকেয়া লেজার এবং সংযুক্ত ব্যাংক/ক্যাশ ব্যালেন্স স্বয়ংক্রিয়ভাবে সমন্বয় হবে।" : "Saving automatically syncs customer due balance and linked bank/cash ledger."}
          </div>
          <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:8px; padding-top:10px; border-top:1px solid var(--border-color);">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
            <button type="button" class="btn btn-primary" style="font-weight:700;" onclick="App.saveEditedCustomerPayment('${cp.id}')">💾 ${isBn ? "সংরক্ষণ ও বকেয়া সমন্বয়" : "Save & Sync Balance"}</button>
          </div>
        </div>
      `;
      this.openModal(html);
    };

    window.App.saveEditedCustomerPayment = async function(paymentId) {
      const cp = await dbGet("customerPayments", paymentId);
      if (!cp) return;
      const oldAmt = parseFloat(cp.amount) || 0;
      const newAmt = parseFloat(document.getElementById("editCpAmount")?.value) || 0;
      if (newAmt <= 0) return showToast("সঠিক টাকার পরিমাণ দিন", "warning");
      const diff = roundMoney(newAmt - oldAmt);

      if (cp.customerId && Math.abs(diff) > 0.001) {
        const cust = await dbGet("customers", cp.customerId);
        if (cust) {
          cust.dueBalance = Math.max(0, roundMoney((parseFloat(cust.dueBalance) || 0) - diff));
          cust.updatedAt = new Date().toISOString();
          await dbPut("customers", cust);
        }
      }
      if (cp.bankAccountId && Math.abs(diff) > 0.001) {
        const acc = await dbGet("bankAccounts", cp.bankAccountId);
        if (acc) {
          acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) + diff);
          await dbPut("bankAccounts", acc);
        }
      }
      cp.amount = newAmt;
      cp.paymentMethod = document.getElementById("editCpMethod")?.value || cp.paymentMethod;
      cp.notes = document.getElementById("editCpNotes")?.value || "";
      cp.updatedAt = new Date().toISOString();
      await dbPut("customerPayments", cp);
      this.closeModal();
      showToast("কাস্টমার পেমেন্ট রসিদ ও বকেয়া ব্যালেন্স আপডেট হয়েছে", "success");
      if (this.currentView === "invoices" && typeof renderInvoices === "function") renderInvoices(document.getElementById("viewContainer"));
    };

    window.App.openEditSupplierPaymentModal = async function(paymentId) {
      const sp = await dbGet("supplierPayments", paymentId);
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!sp) return showToast(isBn ? "মহাজন পেমেন্ট ভাউচার পাওয়া যায়নি" : "Supplier payment voucher not found", "warning");
      const oldAmt = parseFloat(sp.amount) || 0;
      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">✏️ ${isBn ? "মহাজন দেনা পরিশোধ ভাউচার সংশোধন" : "Edit Supplier Payment Voucher"} (#${escapeHtml(sp.receiptNo || sp.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="max-width:500px;">
          <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; margin-bottom:12px; border:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div>
              <div style="font-size:11px; color:var(--text-muted);">${isBn ? "মহাজন / সাপ্লায়ার ও তারিখ" : "Supplier & Date"}</div>
              <div style="font-size:13px; font-weight:700;">🏭 ${escapeHtml(sp.supplierName || "Supplier")} • <span style="font-weight:600; color:var(--text-muted);">${formatDate(sp.date || sp.createdAt)}</span></div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px; color:var(--text-muted);">${isBn ? "পূর্বের পরিশোধ" : "Previous Amount"}</div>
              <div style="font-size:15px; font-weight:700; color:var(--danger); font-variant-numeric:tabular-nums;">${formatMoney(oldAmt)}</div>
            </div>
          </div>
          <div class="grid-2" style="gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "পরিশোধিত টাকার পরিমাণ (৳) *:" : "Paid Amount (৳) *:"}</label>
              <input type="number" id="editSpAmount" class="form-control" step="any" style="font-weight:700; font-size:15px; font-variant-numeric:tabular-nums;" value="${oldAmt}" />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "পেমেন্ট মাধ্যম:" : "Payment Method:"}</label>
              <select id="editSpMethod" class="form-control" style="font-weight:700;">
                ${["Cash", "bKash", "Nagad", "Bank", "Cheque"].map(m => `<option value="${m}" ${sp.paymentMethod === m ? 'selected' : ''}>${m}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">${isBn ? "নোট / বিবরণ:" : "Notes / Remarks:"}</label>
            <input type="text" id="editSpNotes" class="form-control" value="${escapeHtml(sp.notes || '')}" placeholder="${isBn ? 'মন্তব্য লিখুন...' : 'Enter notes...'}" />
          </div>
          <div style="font-size:11.5px; color:var(--text-muted); background:rgba(15, 118, 110, 0.06); padding:8px 10px; border-radius:6px; margin-bottom:12px;">
            🔄 ${isBn ? "সংরক্ষণ করলে মহাজনের দেনা ব্যালেন্স এবং সংযুক্ত ব্যাংক/ক্যাশ লেজার স্বয়ংক্রিয়ভাবে সমন্বয় হবে।" : "Saving automatically syncs supplier payable balance and linked bank/cash ledger."}
          </div>
          <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:8px; padding-top:10px; border-top:1px solid var(--border-color);">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
            <button type="button" class="btn btn-primary" style="font-weight:700;" onclick="App.saveEditedSupplierPayment('${sp.id}')">💾 ${isBn ? "সংরক্ষণ ও মহাজন খাতা সমন্বয়" : "Save & Sync Payable"}</button>
          </div>
        </div>
      `;
      this.openModal(html);
    };

    window.App.saveEditedSupplierPayment = async function(paymentId) {
      const sp = await dbGet("supplierPayments", paymentId);
      if (!sp) return;
      const oldAmt = parseFloat(sp.amount) || 0;
      const newAmt = parseFloat(document.getElementById("editSpAmount")?.value) || 0;
      if (newAmt <= 0) return showToast("সঠিক টাকার পরিমাণ দিন", "warning");
      const diff = roundMoney(newAmt - oldAmt);

      if (sp.supplierId && Math.abs(diff) > 0.001) {
        const sup = await dbGet("suppliers", sp.supplierId);
        if (sup) {
          sup.dueBalance = Math.max(0, roundMoney((parseFloat(sup.dueBalance) || 0) - diff));
          sup.updatedAt = new Date().toISOString();
          await dbPut("suppliers", sup);
        }
      }
      if (sp.bankAccountId && Math.abs(diff) > 0.001) {
        const acc = await dbGet("bankAccounts", sp.bankAccountId);
        if (acc) {
          acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - diff);
          await dbPut("bankAccounts", acc);
        }
      }
      sp.amount = newAmt;
      sp.paymentMethod = document.getElementById("editSpMethod")?.value || sp.paymentMethod;
      sp.notes = document.getElementById("editSpNotes")?.value || "";
      sp.updatedAt = new Date().toISOString();
      await dbPut("supplierPayments", sp);
      this.closeModal();
      showToast("মহাজন পেমেন্ট ভাউচার ও বকেয়া ব্যালেন্স আপডেট হয়েছে", "success");
      if (this.currentView === "invoices" && typeof renderInvoices === "function") renderInvoices(document.getElementById("viewContainer"));
    };

    window.App.openEditCapitalModal = async function(capitalId) {
      const c = await dbGet("capital", capitalId);
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!c) return showToast(isBn ? "মূলধন ভাউচার পাওয়া যায়নি" : "Capital voucher not found", "warning");
      const isDrawing = c.type === "Drawing";
      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">✏️ ${isBn ? "মূলধন ও উত্তোলন ভাউচার সংশোধন" : "Edit Capital / Drawing Voucher"} (#${escapeHtml(c.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="max-width:480px;">
          <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; margin-bottom:12px; border:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <span class="badge ${isDrawing ? 'bg-danger-lt c-danger' : 'bg-success-lt c-success'}">${isDrawing ? (isBn ? '💸 উত্তোলন (Drawing)' : '💸 Owner Drawing') : (isBn ? '💼 মূলধন জমা (Capital In)' : '💼 Capital Injection')}</span>
              <span style="font-size:12px; color:var(--text-muted); margin-left:6px;">${formatDate(c.date || c.createdAt)}</span>
            </div>
            <div style="font-weight:700; font-variant-numeric:tabular-nums;">${formatMoney(c.amount || 0)}</div>
          </div>
          <div class="grid-2" style="gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "বিনিয়োগকারী / মালিকের নাম:" : "Investor / Owner Name:"}</label>
              <input type="text" id="editCapOwner" class="form-control" value="${escapeHtml(c.investorName || 'মালিক')}" />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "টাকার পরিমাণ (৳) *:" : "Amount (৳) *:"}</label>
              <input type="number" id="editCapAmount" class="form-control" step="any" style="font-weight:700; font-size:15px; font-variant-numeric:tabular-nums;" value="${parseFloat(c.amount) || 0}" />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:14px;">
            <label class="form-label">${isBn ? "নোট / বিবরণ:" : "Notes / Remarks:"}</label>
            <input type="text" id="editCapNotes" class="form-control" value="${escapeHtml(c.notes || '')}" />
          </div>
          <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:8px; padding-top:10px; border-top:1px solid var(--border-color);">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
            <button type="button" class="btn btn-primary" style="font-weight:700;" onclick="App.saveEditedCapitalModal('${c.id}')">💾 ${isBn ? "পরিবর্তন সংরক্ষণ করুন" : "Save Changes"}</button>
          </div>
        </div>
      `;
      this.openModal(html);
    };

    window.App.saveEditedCapitalModal = async function(capitalId) {
      const c = await dbGet("capital", capitalId);
      if (!c) return;
      const newAmt = parseFloat(document.getElementById("editCapAmount")?.value) || 0;
      if (newAmt <= 0) return showToast("সঠিক টাকার পরিমাণ দিন", "warning");
      c.investorName = document.getElementById("editCapOwner")?.value || c.investorName;
      c.amount = newAmt;
      c.notes = document.getElementById("editCapNotes")?.value || "";
      c.updatedAt = new Date().toISOString();
      await dbPut("capital", c);
      this.closeModal();
      showToast("মূলধন ভাউচার সফলভাবে আপডেট হয়েছে", "success");
      if (this.currentView === "invoices" && typeof renderInvoices === "function") renderInvoices(document.getElementById("viewContainer"));
    };

    window.App.openEditVatModal = async function(vatId) {
      const v = await dbGet("vat_ledger", vatId);
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!v) return showToast(isBn ? "ভ্যাট চালান পাওয়া যায়নি" : "VAT Challan not found", "warning");
      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">✏️ ${isBn ? "সরকারি ভ্যাট ট্রেজারি চালান সংশোধন" : "Edit Govt. VAT Treasury Challan"}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="max-width:480px;">
          <div class="grid-2" style="gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "চালান নম্বর:" : "Challan No:"}</label>
              <input type="text" id="editVatChallanNo" class="form-control" style="font-family:monospace; font-weight:700;" value="${escapeHtml(v.challanNo || v.id)}" />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "ভ্যাট টাকার পরিমাণ (৳) *:" : "VAT Amount (৳) *:"}</label>
              <input type="number" id="editVatAmount" class="form-control" step="any" style="font-weight:700; font-size:15px; font-variant-numeric:tabular-nums;" value="${parseFloat(v.taxAmount) || 0}" />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:14px;">
            <label class="form-label">${isBn ? "নোট / বিবরণ:" : "Notes / Remarks:"}</label>
            <input type="text" id="editVatNote" class="form-control" value="${escapeHtml(v.note || '')}" />
          </div>
          <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:8px; padding-top:10px; border-top:1px solid var(--border-color);">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
            <button type="button" class="btn btn-primary" style="font-weight:700;" onclick="App.saveEditedVatModal('${v.id}')">💾 ${isBn ? "পরিবর্তন সংরক্ষণ করুন" : "Save Changes"}</button>
          </div>
        </div>
      `;
      this.openModal(html);
    };

    window.App.saveEditedVatModal = async function(vatId) {
      const v = await dbGet("vat_ledger", vatId);
      if (!v) return;
      v.challanNo = document.getElementById("editVatChallanNo")?.value || v.challanNo;
      v.taxAmount = parseFloat(document.getElementById("editVatAmount")?.value) || v.taxAmount;
      v.note = document.getElementById("editVatNote")?.value || "";
      v.updatedAt = new Date().toISOString();
      await dbPut("vat_ledger", v);
      this.closeModal();
      showToast("ভ্যাট চালান আপডেট হয়েছে", "success");
      if (this.currentView === "invoices" && typeof renderInvoices === "function") renderInvoices(document.getElementById("viewContainer"));
    };

    window.App.openEditBankTxModal = async function(bankTxId) {
      const bt = await dbGet("bankTransactions", bankTxId);
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!bt) return showToast(isBn ? "ব্যাংক স্লিপ পাওয়া যায়নি" : "Bank transaction slip not found", "warning");
      const oldAmt = parseFloat(bt.amount) || 0;
      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">✏️ ${isBn ? "ব্যাংক লেনদেন স্লিপ সংশোধন" : "Edit Bank Transaction Slip"} (#${escapeHtml(bt.refNo || bt.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="max-width:500px;">
          <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; margin-bottom:12px; border:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(bt.bankName || "Bank Account")}</div>
              <div style="font-size:13px; font-weight:700;">${bt.type === "Deposit" ? (isBn ? "📥 জমা (Deposit)" : "📥 Deposit") : (isBn ? "📤 উত্তোলন (Withdraw)" : "📤 Withdraw")}${bt.transferPairId ? ` • 🔄 ${isBn ? "অ্যাকাউন্ট ট্রান্সফার" : "Paired Transfer"}` : ""}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px; color:var(--text-muted);">${isBn ? "পূর্বের পরিমাণ" : "Previous Amount"}</div>
              <div style="font-size:15px; font-weight:700; font-variant-numeric:tabular-nums;">${formatMoney(oldAmt)}</div>
            </div>
          </div>
          <div class="grid-2" style="gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "টাকার পরিমাণ (৳) *:" : "Amount (৳) *:"}</label>
              <input type="number" id="editBtAmount" class="form-control" step="any" style="font-weight:700; font-size:15px; font-variant-numeric:tabular-nums;" value="${oldAmt}" />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "রেফারেন্স / চেক নম্বর:" : "Reference / Cheque No:"}</label>
              <input type="text" id="editBtRef" class="form-control" style="font-family:monospace;" value="${escapeHtml(bt.refNo || bt.chequeNo || '')}" />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">${isBn ? "বিবরণ / নোট:" : "Description / Notes:"}</label>
            <input type="text" id="editBtDesc" class="form-control" value="${escapeHtml(bt.description || '')}" />
          </div>
          <div style="font-size:11.5px; color:var(--text-muted); background:rgba(15, 118, 110, 0.06); padding:8px 10px; border-radius:6px; margin-bottom:12px;">
            🔄 ${isBn ? "সংরক্ষণ করলে সংশ্লিষ্ট ব্যাংক ও মোবাইল ওয়ালেট ব্যালেন্স স্বয়ংক্রিয়ভাবে সমন্বয় হবে।" : "Saving automatically recalculates linked bank and MFS account balances."}
          </div>
          <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:8px; padding-top:10px; border-top:1px solid var(--border-color);">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
            <button type="button" class="btn btn-primary" style="font-weight:700;" onclick="App.saveEditedBankTxModal('${bt.id}')">💾 ${isBn ? "সংরক্ষণ ও ব্যালেন্স সমন্বয়" : "Save & Sync Balance"}</button>
          </div>
        </div>
      `;
      this.openModal(html);
    };

    window.App.saveEditedBankTxModal = async function(bankTxId) {
      const bt = await dbGet("bankTransactions", bankTxId);
      if (!bt) return;
      const oldAmt = parseFloat(bt.amount) || 0;
      const newAmt = parseFloat(document.getElementById("editBtAmount")?.value) || 0;
      if (newAmt <= 0) return showToast("সঠিক টাকার পরিমাণ দিন", "warning");
      const diff = roundMoney(newAmt - oldAmt);

      if (bt.accountId && Math.abs(diff) > 0.001) {
        const acc = await dbGet("bankAccounts", bt.accountId);
        if (acc) {
          if (bt.type === "Deposit") acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) + diff);
          else acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - diff);
          acc.updatedAt = new Date().toISOString();
          await dbPut("bankAccounts", acc);
          bt.runningBalance = acc.currentBalance;
        }
      }
      bt.amount = newAmt;
      bt.refNo = document.getElementById("editBtRef")?.value || bt.refNo;
      bt.description = document.getElementById("editBtDesc")?.value || "";
      bt.updatedAt = new Date().toISOString();
      await dbPut("bankTransactions", bt);

      if (bt.transferPairId && Math.abs(diff) > 0.001) {
        const pairTx = await dbGet("bankTransactions", bt.transferPairId);
        if (pairTx) {
          if (pairTx.accountId) {
            const pairAcc = await dbGet("bankAccounts", pairTx.accountId);
            if (pairAcc) {
              if (pairTx.type === "Deposit") pairAcc.currentBalance = roundMoney((parseFloat(pairAcc.currentBalance) || 0) + diff);
              else pairAcc.currentBalance = roundMoney((parseFloat(pairAcc.currentBalance) || 0) - diff);
              pairAcc.updatedAt = new Date().toISOString();
              await dbPut("bankAccounts", pairAcc);
              pairTx.runningBalance = pairAcc.currentBalance;
            }
          }
          pairTx.amount = newAmt;
          pairTx.refNo = bt.refNo;
          pairTx.updatedAt = new Date().toISOString();
          await dbPut("bankTransactions", pairTx);
        }
      }

      this.closeModal();
      showToast("ব্যাংক লেনদেন ও অ্যাকাউন্ট ব্যালেন্স আপডেট হয়েছে", "success");
      if (this.currentView === "invoices" && typeof renderInvoices === "function") renderInvoices(document.getElementById("viewContainer"));
      if (this.currentView === "bank_ledger" && typeof renderBankLedger === "function") renderBankLedger(document.getElementById("viewContainer"));
    };

    window.App.openEditCashClosingModal = async function(closingDateOrId) {
      const closings = await dbGetAll("cashClosings") || [];
      const cc = closings.find(c => (c.id && String(c.id) === String(closingDateOrId)) || (c.date && String(c.date) === String(closingDateOrId)));
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!cc) return showToast(isBn ? "ক্যাশ ক্লোজিং পাওয়া যায়নি" : "Cash closing record not found", "warning");
      const expectedCash = parseFloat(cc.expectedDrawerCash ?? cc.expectedCash ?? 0) || 0;
      const actualCash = parseFloat(cc.actualCash ?? cc.countedCash ?? 0) || 0;
      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">✏️ ${isBn ? "ক্যাশ ক্লোজিং স্টেটমেন্ট সংশোধন" : "Edit Cash Closing Statement"} (${formatDate(cc.date)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="max-width:480px;">
          <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; margin-bottom:12px; border:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-size:11px; color:var(--text-muted);">${isBn ? "হিসাব অনুযায়ী প্রত্যাশিত ক্যাশ" : "Expected Drawer Cash"}</div>
              <div style="font-size:14px; font-weight:700; font-variant-numeric:tabular-nums;">${formatMoney(expectedCash)}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px; color:var(--text-muted);">${isBn ? "পূর্বের গণনাকৃত ক্যাশ" : "Previously Counted"}</div>
              <div style="font-size:14px; font-weight:700; color:var(--primary); font-variant-numeric:tabular-nums;">${formatMoney(actualCash)}</div>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:10px;">
            <label class="form-label">${isBn ? "গণনাকৃত সমাপনী ক্যাশ (৳) *:" : "Actual Counted Cash (৳) *:"}</label>
            <input type="number" id="editCcActual" class="form-control" step="any" style="font-weight:700; font-size:16px; font-variant-numeric:tabular-nums;" value="${actualCash}" />
          </div>
          <div class="form-group" style="margin-bottom:14px;">
            <label class="form-label">${isBn ? "মন্তব্য / নোট:" : "Notes / Remarks:"}</label>
            <input type="text" id="editCcNotes" class="form-control" value="${escapeHtml(cc.notes || '')}" />
          </div>
          <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:8px; padding-top:10px; border-top:1px solid var(--border-color);">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
            <button type="button" class="btn btn-primary" style="font-weight:700;" onclick="App.saveEditedCashClosing('${cc.id || cc.date}')">💾 ${isBn ? "ক্লোজিং আপডেট করুন" : "Update Closing"}</button>
          </div>
        </div>
      `;
      this.openModal(html);
    };

    window.App.saveEditedCashClosing = async function(closingDateOrId) {
      const closings = await dbGetAll("cashClosings") || [];
      const cc = closings.find(c => (c.id && String(c.id) === String(closingDateOrId)) || (c.date && String(c.date) === String(closingDateOrId)));
      if (!cc) return;
      const newActual = parseFloat(document.getElementById("editCcActual")?.value) || 0;
      cc.actualCash = newActual;
      cc.countedCash = newActual;
      cc.variance = roundMoney(newActual - (parseFloat(cc.expectedDrawerCash ?? cc.expectedCash ?? newActual) || 0));
      cc.notes = document.getElementById("editCcNotes")?.value || "";
      cc.updatedAt = new Date().toISOString();
      await dbPut("cashClosings", cc);
      this.closeModal();
      showToast("ক্যাশ ক্লোজিং স্টেটমেন্ট আপডেট হয়েছে", "success");
      if (this.currentView === "invoices" && typeof renderInvoices === "function") renderInvoices(document.getElementById("viewContainer"));
    };

    window.App.openEditQuotationModal = async function(qtnId) {
      const q = await dbGet("quotations", qtnId);
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!q) return showToast(isBn ? "কোটেশন পাওয়া যায়নি" : "Quotation not found", "warning");
      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">✏️ ${isBn ? "প্রাইস কোটেশন সংশোধন" : "Edit Price Quotation"} (#${escapeHtml(q.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="max-width:500px;">
          <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; margin-bottom:12px; border:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-size:11px; color:var(--text-muted);">${isBn ? "কোটেশন তারিখ ও আইটেম" : "Date & Items"}</div>
              <div style="font-size:13px; font-weight:700;">📅 ${formatDate(q.date || q.createdAt)} • ${(q.items || []).length} ${isBn ? "টি পণ্য" : "items"}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px; color:var(--text-muted);">${isBn ? "প্রস্তাবিত মূল্য" : "Quoted Total"}</div>
              <div style="font-size:15px; font-weight:700; color:var(--primary); font-variant-numeric:tabular-nums;">${formatMoney(q.grandTotal || q.total || 0)}</div>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:10px;">
            <label class="form-label">${isBn ? "ক্রেতার নাম:" : "Customer Name:"}</label>
            <input type="text" id="editQtnCustomer" class="form-control" value="${escapeHtml(q.customerName || '')}" />
          </div>
          <div class="grid-2" style="gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "মেয়াদ উত্তীর্ণের তারিখ:" : "Valid Until:"}</label>
              <input type="date" id="editQtnValid" class="form-control" value="${String(q.validUntil || '').slice(0, 10)}" />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "স্ট্যাটাস:" : "Status:"}</label>
              <select id="editQtnStatus" class="form-control" style="font-weight:700;">
                ${["Pending", "Approved", "Converted", "Expired"].map(s => `<option value="${s}" ${q.status === s ? 'selected' : ''}>${s}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:14px;">
            <label class="form-label">${isBn ? "নোট / শর্তাবলী:" : "Notes / Terms:"}</label>
            <input type="text" id="editQtnNotes" class="form-control" value="${escapeHtml(q.notes || '')}" />
          </div>
          <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:8px; padding-top:10px; border-top:1px solid var(--border-color);">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
            <button type="button" class="btn btn-primary" style="font-weight:700;" onclick="App.saveEditedQuotation('${q.id}')">💾 ${isBn ? "কোটেশন আপডেট করুন" : "Update Quotation"}</button>
          </div>
        </div>
      `;
      this.openModal(html);
    };

    window.App.saveEditedQuotation = async function(qtnId) {
      const q = await dbGet("quotations", qtnId);
      if (!q) return;
      q.customerName = document.getElementById("editQtnCustomer")?.value || q.customerName;
      q.validUntil = document.getElementById("editQtnValid")?.value || q.validUntil;
      q.status = document.getElementById("editQtnStatus")?.value || q.status;
      q.notes = document.getElementById("editQtnNotes")?.value || "";
      q.updatedAt = new Date().toISOString();
      await dbPut("quotations", q);
      this.closeModal();
      showToast("কোটেশন আপডেট হয়েছে", "success");
      if (this.currentView === "invoices" && typeof renderInvoices === "function") renderInvoices(document.getElementById("viewContainer"));
    };

    window.App.openEditPurchaseOrderModal = async function(poId) {
      const po = await dbGet("purchaseOrders", poId);
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!po) return showToast(isBn ? "পারচেজ অর্ডার পাওয়া যায়নি" : "Purchase Order not found", "warning");
      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">✏️ ${isBn ? "পারচেজ অর্ডার (PO) সংশোধন" : "Edit Purchase Order (PO)"} (#${escapeHtml(po.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="max-width:500px;">
          <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; margin-bottom:12px; border:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-size:11px; color:var(--text-muted);">${isBn ? "অর্ডার তারিখ ও আইটেম" : "Order Date & Items"}</div>
              <div style="font-size:13px; font-weight:700;">📅 ${formatDate(po.date || po.createdAt)} • ${(po.items || []).length} ${isBn ? "টি পণ্য" : "items"}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px; color:var(--text-muted);">${isBn ? "প্রাক্কলিত মোট" : "Estimated Total"}</div>
              <div style="font-size:15px; font-weight:700; color:var(--primary); font-variant-numeric:tabular-nums;">${formatMoney(po.totalAmount || po.grandTotal || 0)}</div>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:10px;">
            <label class="form-label">${isBn ? "সাপ্লায়ার / মহাজন:" : "Supplier / Vendor:"}</label>
            <input type="text" id="editPoSupplier" class="form-control" value="${escapeHtml(po.supplierName || '')}" />
          </div>
          <div class="grid-2" style="gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "সম্ভাব্য ডেলিভারি তারিখ:" : "Expected Delivery Date:"}</label>
              <input type="date" id="editPoExpected" class="form-control" value="${String(po.expectedDate || '').slice(0, 10)}" />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "স্ট্যাটাস:" : "Status:"}</label>
              <select id="editPoStatus" class="form-control" style="font-weight:700;">
                ${["Ordered", "Received", "Cancelled"].map(s => `<option value="${s}" ${po.status === s ? 'selected' : ''}>${s}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:14px;">
            <label class="form-label">${isBn ? "নোট / নির্দেশনা:" : "Notes / Instructions:"}</label>
            <input type="text" id="editPoNotes" class="form-control" value="${escapeHtml(po.notes || '')}" />
          </div>
          <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:8px; padding-top:10px; border-top:1px solid var(--border-color);">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
            <button type="button" class="btn btn-primary" style="font-weight:700;" onclick="App.saveEditedPurchaseOrder('${po.id}')">💾 ${isBn ? "PO আপডেট করুন" : "Update PO"}</button>
          </div>
        </div>
      `;
      this.openModal(html);
    };

    window.App.saveEditedPurchaseOrder = async function(poId) {
      const po = await dbGet("purchaseOrders", poId);
      if (!po) return;
      po.supplierName = document.getElementById("editPoSupplier")?.value || po.supplierName;
      po.expectedDate = document.getElementById("editPoExpected")?.value || po.expectedDate;
      po.status = document.getElementById("editPoStatus")?.value || po.status;
      po.notes = document.getElementById("editPoNotes")?.value || "";
      po.updatedAt = new Date().toISOString();
      await dbPut("purchaseOrders", po);
      this.closeModal();
      showToast("পারচেজ অর্ডার (PO) আপডেট হয়েছে", "success");
      if (this.currentView === "invoices" && typeof renderInvoices === "function") renderInvoices(document.getElementById("viewContainer"));
    };

    window.App.openEditPayrollModal = async function(payId) {
      const p = await dbGet("staffPayroll", payId);
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!p) return showToast(isBn ? "বেতন ভাউচার পাওয়া যায়নি" : "Payroll voucher not found", "warning");
      const oldAmt = parseFloat(p.amount) || 0;
      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">✏️ ${isBn ? "স্টাফ বেতন ভাউচার সংশোধন" : "Edit Staff Payroll Voucher"} (#${escapeHtml(p.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="max-width:480px;">
          <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; margin-bottom:12px; border:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(p.payType || "Monthly Salary")} • ${escapeHtml(p.month || "")}</div>
              <div style="font-size:13px; font-weight:700;">👨‍💼 ${escapeHtml(p.staffName || "Staff")}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px; color:var(--text-muted);">${isBn ? "পূর্বের প্রদত্ত টাকা" : "Previous Amount"}</div>
              <div style="font-size:15px; font-weight:700; color:var(--primary); font-variant-numeric:tabular-nums;">${formatMoney(oldAmt)}</div>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:10px;">
            <label class="form-label">${isBn ? "প্রদত্ত নিট বেতন / অগ্রিম (৳) *:" : "Paid Salary / Advance Amount (৳) *:"}</label>
            <input type="number" id="editPayAmount" class="form-control" step="any" style="font-weight:700; font-size:16px; font-variant-numeric:tabular-nums;" value="${oldAmt}" />
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">${isBn ? "নোট / বিবরণ:" : "Notes / Remarks:"}</label>
            <input type="text" id="editPayNotes" class="form-control" value="${escapeHtml(p.notes || '')}" />
          </div>
          <div style="font-size:11.5px; color:var(--text-muted); background:rgba(15, 118, 110, 0.06); padding:8px 10px; border-radius:6px; margin-bottom:12px;">
            🔄 ${isBn ? "সংরক্ষণ করলে খরচের খাতা (Expenses) এবং ব্যাংক ব্যালেন্স স্বয়ংক্রিয়ভাবে সমন্বয় হবে।" : "Saving automatically updates linked Expense record and Bank balance."}
          </div>
          <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:8px; padding-top:10px; border-top:1px solid var(--border-color);">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
            <button type="button" class="btn btn-primary" style="font-weight:700;" onclick="App.saveEditedPayrollModal('${p.id}')">💾 ${isBn ? "সংরক্ষণ ও খরচ সমন্বয়" : "Save & Sync Expense"}</button>
          </div>
        </div>
      `;
      this.openModal(html);
    };

    window.App.saveEditedPayrollModal = async function(payId) {
      const p = await dbGet("staffPayroll", payId);
      if (!p) return;
      const oldAmt = parseFloat(p.amount) || 0;
      const newAmt = parseFloat(document.getElementById("editPayAmount")?.value) || 0;
      if (newAmt <= 0) return showToast("সঠিক টাকার পরিমাণ দিন", "warning");
      const diff = roundMoney(newAmt - oldAmt);

      if (p.bankAccountId && Math.abs(diff) > 0.001) {
        const acc = await dbGet("bankAccounts", p.bankAccountId);
        if (acc) {
          acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - diff);
          await dbPut("bankAccounts", acc);
        }
      }
      if (p.expenseId) {
        const exp = await dbGet("expenses", p.expenseId);
        if (exp) {
          exp.amount = newAmt;
          exp.notes = document.getElementById("editPayNotes")?.value || exp.notes;
          await dbPut("expenses", exp);
        }
      }
      p.amount = newAmt;
      p.notes = document.getElementById("editPayNotes")?.value || "";
      p.updatedAt = new Date().toISOString();
      await dbPut("staffPayroll", p);
      this.closeModal();
      showToast("স্টাফ বেতন ভাউচার ও খরচের খাতা আপডেট হয়েছে", "success");
      if (this.currentView === "invoices" && typeof renderInvoices === "function") renderInvoices(document.getElementById("viewContainer"));
    };

    window.App.openEditStaffLoanModal = async function(loanId) {
      const ln = await dbGet("staffLoans", loanId);
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!ln) return showToast(isBn ? "স্টাফ লোন পাওয়া যায়নি" : "Staff loan not found", "warning");
      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">✏️ ${isBn ? "স্টাফ লোন ও অগ্রিম ভাউচার সংশোধন" : "Edit Staff Loan Voucher"} (#${escapeHtml(ln.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="max-width:480px;">
          <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; margin-bottom:12px; border:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-size:11px; color:var(--text-muted);">${isBn ? "স্টাফের নাম" : "Staff Member"}</div>
              <div style="font-size:13px; font-weight:700;">👨‍💼 ${escapeHtml(ln.staffName || "Staff")}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px; color:var(--text-muted);">${isBn ? "বর্তমান অবশিষ্ট বকেয়া" : "Remaining Balance"}</div>
              <div style="font-size:15px; font-weight:700; color:var(--danger); font-variant-numeric:tabular-nums;">${formatMoney(ln.remainingBalance || 0)}</div>
            </div>
          </div>
          <div class="grid-2" style="gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "প্রদত্ত লোনের পরিমাণ (৳) *:" : "Loan Amount (৳) *:"}</label>
              <input type="number" id="editLnAmount" class="form-control" step="any" style="font-weight:700; font-variant-numeric:tabular-nums;" value="${parseFloat(ln.loanAmount) || 0}" />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "মাসিক কিস্তি কর্তন (৳):" : "Monthly Installment (৳):"}</label>
              <input type="number" id="editLnInstallment" class="form-control" step="any" style="font-weight:700; font-variant-numeric:tabular-nums;" value="${parseFloat(ln.monthlyInstallment || ln.monthlyEmi) || 0}" />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:14px;">
            <label class="form-label">${isBn ? "নোট / বিবরণ:" : "Notes / Remarks:"}</label>
            <input type="text" id="editLnNotes" class="form-control" value="${escapeHtml(ln.notes || '')}" />
          </div>
          <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:8px; padding-top:10px; border-top:1px solid var(--border-color);">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
            <button type="button" class="btn btn-primary" style="font-weight:700;" onclick="App.saveEditedStaffLoan('${ln.id}')">💾 ${isBn ? "লোন ভাউচার আপডেট করুন" : "Update Loan Voucher"}</button>
          </div>
        </div>
      `;
      this.openModal(html);
    };

    window.App.saveEditedStaffLoan = async function(loanId) {
      const ln = await dbGet("staffLoans", loanId);
      if (!ln) return;
      const oldAmt = parseFloat(ln.loanAmount) || 0;
      const newAmt = parseFloat(document.getElementById("editLnAmount")?.value) || 0;
      if (newAmt <= 0) return showToast("সঠিক টাকার পরিমাণ দিন", "warning");
      const diff = roundMoney(newAmt - oldAmt);

      if (ln.bankAccountId && Math.abs(diff) > 0.001) {
        const acc = await dbGet("bankAccounts", ln.bankAccountId);
        if (acc) {
          acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - diff);
          await dbPut("bankAccounts", acc);
        }
      }
      const emiVal = parseFloat(document.getElementById("editLnInstallment")?.value) || 0;
      ln.loanAmount = newAmt;
      ln.remainingBalance = Math.max(0, roundMoney((parseFloat(ln.remainingBalance ?? oldAmt) || 0) + diff));
      ln.monthlyInstallment = emiVal;
      ln.monthlyEmi = emiVal;
      ln.notes = document.getElementById("editLnNotes")?.value || "";
      ln.updatedAt = new Date().toISOString();
      await dbPut("staffLoans", ln);
      this.closeModal();
      showToast("স্টাফ লোন ভাউচার আপডেট হয়েছে", "success");
      if (this.currentView === "invoices" && typeof renderInvoices === "function") renderInvoices(document.getElementById("viewContainer"));
    };

    window.App.openEditDamageModal = async function(dmgId) {
      const dmg = await dbGet("damageWriteOffs", dmgId);
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!dmg) return showToast(isBn ? "ড্যামেজ ভাউচার পাওয়া যায়নি" : "Damage voucher not found", "warning");
      const oldQty = parseFloat(dmg.quantity) || 1;
      const oldCost = parseFloat(dmg.unitCost) || 0;
      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">✏️ ${isBn ? "ড্যামেজ ও স্টক রাইট-অফ ভাউচার সংশোধন" : "Edit Damage Write-Off Voucher"} (#${escapeHtml(dmg.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="max-width:480px;">
          <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; margin-bottom:12px; border:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-size:11px; color:var(--text-muted);">${isBn ? "পণ্যের নাম" : "Product"}</div>
              <div style="font-size:13px; font-weight:700;">📦 ${escapeHtml(dmg.productName || '')}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px; color:var(--text-muted);">${isBn ? "মোট ক্ষতির পরিমাণ" : "Total Write-Off Loss"}</div>
              <div id="editDmgLossPreview" style="font-size:15px; font-weight:700; color:var(--danger); font-variant-numeric:tabular-nums;">${formatMoney(roundMoney(oldQty * oldCost))}</div>
            </div>
          </div>
          <div class="grid-2" style="gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "নষ্ট পণ্যের পরিমাণ" : "Damaged Qty"} (${escapeHtml(dmg.unit || 'pcs')}) *:</label>
              <input type="number" id="editDmgQty" class="form-control" step="any" style="font-weight:700; font-variant-numeric:tabular-nums;" value="${oldQty}" oninput="const q=parseFloat(this.value)||0, c=parseFloat(document.getElementById('editDmgCost')?.value)||0, el=document.getElementById('editDmgLossPreview'); if(el) el.textContent=formatMoney(q*c);" />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "একক ক্রয়মূল্য (৳) *:" : "Unit Cost (৳) *:"}</label>
              <input type="number" id="editDmgCost" class="form-control" step="any" style="font-weight:700; font-variant-numeric:tabular-nums;" value="${oldCost}" oninput="const c=parseFloat(this.value)||0, q=parseFloat(document.getElementById('editDmgQty')?.value)||0, el=document.getElementById('editDmgLossPreview'); if(el) el.textContent=formatMoney(q*c);" />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:14px;">
            <label class="form-label">${isBn ? "নোট / কারণ:" : "Notes / Reason:"}</label>
            <input type="text" id="editDmgNotes" class="form-control" value="${escapeHtml(dmg.notes || '')}" />
          </div>
          <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:8px; padding-top:10px; border-top:1px solid var(--border-color);">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
            <button type="button" class="btn btn-primary" style="font-weight:700;" onclick="App.saveEditedDamageModal('${dmg.id}')">💾 ${isBn ? "সংরক্ষণ ও স্টক সমন্বয়" : "Save & Sync Stock"}</button>
          </div>
        </div>
      `;
      this.openModal(html);
    };

    window.App.saveEditedDamageModal = async function(dmgId) {
      const dmg = await dbGet("damageWriteOffs", dmgId);
      if (!dmg) return;
      const oldQty = parseFloat(dmg.quantity) || 0;
      const newQty = parseFloat(document.getElementById("editDmgQty")?.value) || 0;
      const newCost = parseFloat(document.getElementById("editDmgCost")?.value) || 0;
      if (newQty <= 0) return showToast("সঠিক পরিমাণ দিন", "warning");
      const qtyDiff = roundMoney(newQty - oldQty);
      const newTotalLoss = roundMoney(newQty * newCost);

      if (dmg.productId && Math.abs(qtyDiff) > 0.0001) {
        const p = await dbGet("products", dmg.productId);
        if (p) {
          p.currentStock = Math.max(0, roundMoney((parseFloat(p.currentStock) || 0) - qtyDiff));
          p.updatedAt = new Date().toISOString();
          await dbPut("products", p);
        }
      }
      dmg.quantity = newQty;
      dmg.unitCost = newCost;
      dmg.totalLoss = newTotalLoss;
      dmg.notes = document.getElementById("editDmgNotes")?.value || "";
      dmg.updatedAt = new Date().toISOString();
      await dbPut("damageWriteOffs", dmg);

      const linkedExp = await dbGet("expenses", "EXP-" + dmg.id);
      if (linkedExp) {
        linkedExp.amount = newTotalLoss;
        linkedExp.title = `ড্যামেজ রাইট-অফ: ${dmg.productName} (${newQty} ${dmg.unit || 'pcs'})`;
        await dbPut("expenses", linkedExp);
      }
      this.closeModal();
      showToast("ড্যামেজ ভাউচার, স্টক ও খরচের হিসাব আপডেট হয়েছে", "success");
      if (this.currentView === "invoices" && typeof renderInvoices === "function") renderInvoices(document.getElementById("viewContainer"));
    };

    window.App.openEditChequeModal = async function(chequeId) {
      const chq = await dbGet("chequeRegister", chequeId);
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!chq) return showToast(isBn ? "চেক পাওয়া যায়নি" : "Cheque record not found", "warning");
      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">✏️ ${isBn ? "চেক ও PDC রেকর্ড সংশোধন" : "Edit Cheque / PDC Record"} (#${escapeHtml(chq.chequeNumber || chq.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="max-width:480px;">
          <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; margin-bottom:12px; border:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(chq.partyName || chq.type || "Cheque")}</div>
              <div style="font-size:13px; font-weight:700;">🎫 #${escapeHtml(chq.chequeNumber || chq.id)}</div>
            </div>
            <div style="font-size:15px; font-weight:700; color:var(--primary); font-variant-numeric:tabular-nums;">${formatMoney(chq.amount || 0)}</div>
          </div>
          <div class="grid-2" style="gap:10px; margin-bottom:10px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "চেক নম্বর:" : "Cheque Number:"}</label>
              <input type="text" id="editChqNo" class="form-control" style="font-family:monospace; font-weight:700;" value="${escapeHtml(chq.chequeNumber || '')}" />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">${isBn ? "ম্যাচিউরিটি তারিখ:" : "Maturity Date:"}</label>
              <input type="date" id="editChqMatDate" class="form-control" value="${String(chq.maturityDate || '').slice(0, 10)}" />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:10px;">
            <label class="form-label">${isBn ? "ব্যাংকের নাম:" : "Bank Name:"}</label>
            <input type="text" id="editChqBank" class="form-control" value="${escapeHtml(chq.bankName || '')}" />
          </div>
          <div class="form-group" style="margin-bottom:14px;">
            <label class="form-label">${isBn ? "নোট / বিবরণ:" : "Notes:"}</label>
            <input type="text" id="editChqNotes" class="form-control" value="${escapeHtml(chq.notes || '')}" />
          </div>
          <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:8px; padding-top:10px; border-top:1px solid var(--border-color);">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
            <button type="button" class="btn btn-primary" style="font-weight:700;" onclick="App.saveEditedChequeModal('${chq.id}')">💾 ${isBn ? "চেক তথ্য আপডেট করুন" : "Update Cheque"}</button>
          </div>
        </div>
      `;
      this.openModal(html);
    };

    window.App.saveEditedChequeModal = async function(chequeId) {
      const chq = await dbGet("chequeRegister", chequeId);
      if (!chq) return;
      chq.chequeNumber = document.getElementById("editChqNo")?.value || chq.chequeNumber;
      chq.bankName = document.getElementById("editChqBank")?.value || chq.bankName;
      chq.maturityDate = document.getElementById("editChqMatDate")?.value || chq.maturityDate;
      chq.notes = document.getElementById("editChqNotes")?.value || "";
      chq.updatedAt = new Date().toISOString();
      await dbPut("chequeRegister", chq);
      this.closeModal();
      showToast("চেক রেকর্ড আপডেট হয়েছে", "success");
      if (this.currentView === "invoices" && typeof renderInvoices === "function") renderInvoices(document.getElementById("viewContainer"));
    };

    window.App.openEditStockAuditModal = async function(auditId) {
      const aud = await dbGet("stockAudits", auditId);
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!aud) return showToast(isBn ? "স্টক অডিট পাওয়া যায়নি" : "Stock audit not found", "warning");
      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">✏️ ${isBn ? "ফিজিক্যাল স্টক অডিট নোট সংশোধন" : "Edit Physical Stock Audit Note"} (#${escapeHtml(aud.id)})</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="max-width:460px;">
          <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; margin-bottom:12px; border:1px solid var(--border-color); font-size:12px;">
            📅 ${formatDate(aud.date || aud.createdAt)} • ${isBn ? "নিরীক্ষিত পণ্য:" : "Audited Items:"} <strong>${(aud.items || []).length}</strong>
          </div>
          <div class="form-group" style="margin-bottom:14px;">
            <label class="form-label">${isBn ? "অডিট নোট / মন্তব্য:" : "Audit Notes / Remarks:"}</label>
            <input type="text" id="editAudNotes" class="form-control" value="${escapeHtml(aud.notes || '')}" placeholder="${isBn ? 'অডিটের মন্তব্য লিখুন...' : 'Enter audit remarks...'}" />
          </div>
          <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:8px; padding-top:10px; border-top:1px solid var(--border-color);">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
            <button type="button" class="btn btn-primary" style="font-weight:700;" onclick="App.saveEditedStockAuditModal('${aud.id}')">💾 ${isBn ? "সংরক্ষণ করুন" : "Save Notes"}</button>
          </div>
        </div>
      `;
      this.openModal(html);
    };

    window.App.saveEditedStockAuditModal = async function(auditId) {
      const aud = await dbGet("stockAudits", auditId);
      if (!aud) return;
      aud.notes = document.getElementById("editAudNotes")?.value || "";
      aud.updatedAt = new Date().toISOString();
      await dbPut("stockAudits", aud);
      this.closeModal();
      showToast("স্টক অডিট তথ্য আপডেট হয়েছে", "success");
      if (this.currentView === "invoices" && typeof renderInvoices === "function") renderInvoices(document.getElementById("viewContainer"));
    };

    window.App.exportChallanHubCSV = function() {
      const items = window.App.lastFilteredChallans || [];
      if (!items || items.length === 0) {
        return showToast("এক্সপোর্ট করার মতো কোনো চালান পাওয়া যায়নি", "warning");
      }
      let csv = "Date,Type,Challan/Ref No,Party,Particulars,Payment Method,Total Amount,Paid Amount,Due Amount\n";
      items.forEach(c => {
        const d = formatDate(c.date) + " " + formatTime(c.date);
        const t = `"${(c.typeName || '').replace(/"/g, '""')}"`;
        const ref = `"${(c.refNo || '').replace(/"/g, '""')}"`;
        const party = `"${(c.party || '').replace(/"/g, '""')}"`;
        const notes = `"${(c.notes || '').replace(/"/g, '""')}"`;
        const method = `"${(c.paymentMethod || '').replace(/"/g, '""')}"`;
        const amt = parseFloat(c.amount) || 0;
        const paid = parseFloat(c.paid) || 0;
        const due = parseFloat(c.due) || 0;
        csv += `${d},${t},${ref},${party},${notes},${method},${amt},${paid},${due}\n`;
      });
      const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
      Promise.resolve(window.App.downloadFileCompat(blob, `Challans_Vouchers_${new Date().toISOString().split("T")[0]}.csv`, "text/csv;charset=utf-8;")).then(() => {
        showToast("চালান রেজিস্টার CSV এক্সপোর্ট সফল হয়েছে", "success");
      }).catch(() => {
        showToast("CSV এক্সপোর্ট করতে সমস্যা হয়েছে", "error");
      });
    };

    window.App.printChallanHubRegister = function() {
      const items = window.App.lastFilteredChallans || [];
      if (!items || items.length === 0) {
        return showToast("প্রিন্ট করার জন্য কোনো চালান ডাটা নেই", "warning");
      }
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const shopName = window.App?.settings?.shopName || "মেসার্স জেনারেল স্টোর";
      const shopAddr = window.App?.settings?.shopAddress || "";
      const shopPhone = window.App?.settings?.shopPhone || "";

      let totalAmt = 0, totalPaid = 0, totalDue = 0;
      items.forEach(c => {
        totalAmt += (parseFloat(c.amount) || 0);
        totalPaid += (parseFloat(c.paid) || 0);
        totalDue += (parseFloat(c.due) || 0);
      });

      const filterCatName = (window.App.challanCategoryFilter && window.App.challanCategoryFilter !== "all") 
        ? ` (${window.App.challanCategoryFilter.toUpperCase()})` : "";

      window.App.openPrintPreviewModal({
        title: isBn ? `সকল চালান ও ভাউচার রেজিস্টার${filterCatName}` : `Consolidated Challans & Vouchers Register`,
        docTitle: `Challans_Register_${new Date().toISOString().split("T")[0]}`,
        defaultFormat: "a4",
        options: { showLogo: true, showSignatures: true },
        renderHtml: (format, opts) => {
          const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
          return `
            <div style="font-family:'Segoe UI', Roboto, sans-serif; padding:10px; color:#000;">
              <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:10px; margin-bottom:12px;">
                <h1 style="margin:0; font-size:22px; font-weight:700;">${shopName}</h1>
                <div style="font-size:12px; color:#444;">${shopAddr} ${shopPhone ? (isBn ? ' | ফোন: ' : ' | Phone: ') + shopPhone : ''}</div>
                <h2 style="margin:6px 0 0; font-size:15px; font-weight:700; text-transform:uppercase; letter-spacing:0.5px;">
                  ${isBn ? "সমন্বিত চালান ও ভাউচার রেজিস্টার" : "Consolidated Challans & Vouchers Register"}
                </h2>
                <div style="font-size:11px; color:#555; margin-top:2px;">
                  ${isBn ? "প্রিন্টের তারিখ:" : "Printed on:"} ${formatDate(new Date())} ${formatTime(new Date())} | ${isBn ? `মোট রেকর্ড: ${items.length} টি` : `Total Records: ${items.length}`}
                </div>
              </div>

              <!-- Summary Metrics -->
              <div style="display:flex; justify-content:space-between; background:#f8fafc; border:1px solid #cbd5e1; border-radius:6px; padding:8px 12px; margin-bottom:14px; font-size:12px;">
                <div><strong>${isBn ? "মোট চালানের মূল্য:" : "Total Volume:"}</strong> <span style="color:var(--primary); font-weight:700;">${formatMoney(totalAmt)}</span></div>
                <div><strong>${isBn ? "মোট পরিশোধ/প্রাপ্তি:" : "Total Paid/Received:"}</strong> <span style="color:#16a34a; font-weight:700;">${formatMoney(totalPaid)}</span></div>
                <div><strong>${isBn ? "মোট বকেয়া:" : "Total Due:"}</strong> <span style="color:#dc2626; font-weight:700;">${formatMoney(totalDue)}</span></div>
              </div>

              <table style="width:100%; border-collapse:collapse; font-size:11px; margin-bottom:20px;">
                <thead>
                  <tr style="background:#f1f5f9; border-top:1px solid #000; border-bottom:1px solid #000;">
                    <th style="padding:6px; text-align:left; width:80px;">${isBn ? "তারিখ" : "Date"}</th>
                    <th style="padding:6px; text-align:left; width:95px;">${isBn ? "ধরন" : "Type"}</th>
                    <th style="padding:6px; text-align:left; width:90px;">${isBn ? "চালান/মেমো #" : "Ref/Inv #"}</th>
                    <th style="padding:6px; text-align:left;">${isBn ? "পক্ষ ও বিবরণ" : "Party & Notes"}</th>
                    <th style="padding:6px; text-align:left; width:70px;">${isBn ? "মাধ্যম" : "Method"}</th>
                    <th style="padding:6px; text-align:right; width:85px;">${isBn ? "মোট মূল্য" : "Amount"}</th>
                    <th style="padding:6px; text-align:right; width:80px;">${isBn ? "পরিশোধ" : "Paid"}</th>
                    <th style="padding:6px; text-align:right; width:75px;">${isBn ? "বকেয়া" : "Due"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${items.map((c, i) => `
                    <tr style="border-bottom:1px solid #e2e8f0; background:${i % 2 === 0 ? '#fff' : '#f8fafc'};">
                      <td style="padding:5px 6px;">${formatDate(c.date)}</td>
                      <td style="padding:5px 6px; font-weight:700;">${c.icon} ${typeof window.translateText === "function" ? window.translateText(c.typeName || "", isBn ? "bn" : "en") : c.typeName}</td>
                      <td style="padding:5px 6px; font-family:monospace; font-weight:700;">#${c.refNo}</td>
                      <td style="padding:5px 6px;">
                        <strong>${escapeHtml(c.party)}</strong>
                        ${c.notes ? `<div style="font-size:9.5px; color:#555;">${escapeHtml(c.notes)}</div>` : ''}
                      </td>
                      <td style="padding:5px 6px;">${c.paymentMethod}</td>
                      <td style="padding:5px 6px; text-align:right; font-family:monospace; font-weight:700;">${formatMoney(c.amount)}</td>
                      <td style="padding:5px 6px; text-align:right; font-family:monospace; color:#16a34a;">${formatMoney(c.paid)}</td>
                      <td style="padding:5px 6px; text-align:right; font-family:monospace; color:${c.due > 0 ? '#dc2626' : '#555'};">${c.due > 0 ? formatMoney(c.due) : '-'}</td>
                    </tr>
                  `).join("")}
                </tbody>
                <tfoot>
                  <tr style="border-top:2px solid #000; font-weight:700; background:#f8fafc;">
                    <td colspan="5" style="padding:7px 6px; text-align:right;">${isBn ? "সর্বমোট যোগফল:" : "Grand Total:"}</td>
                    <td style="padding:7px 6px; text-align:right; font-family:monospace; font-size:12px;">${formatMoney(totalAmt)}</td>
                    <td style="padding:7px 6px; text-align:right; font-family:monospace; font-size:12px; color:#16a34a;">${formatMoney(totalPaid)}</td>
                    <td style="padding:7px 6px; text-align:right; font-family:monospace; font-size:12px; color:#dc2626;">${formatMoney(totalDue)}</td>
                  </tr>
                </tfoot>
              </table>

              <!-- Signatures -->
              <div style="display:flex; justify-content:space-between; margin-top:40px; padding:0 20px; font-size:11px;">
                <div style="text-align:center; border-top:1px dashed #666; width:160px; padding-top:4px;">
                  ${isBn ? "হিসাব রক্ষকের স্বাক্ষর" : "Accountant Signature"}
                </div>
                <div style="text-align:center; border-top:1px dashed #666; width:160px; padding-top:4px;">
                  ${isBn ? "ম্যানেজার / স্বত্বাধিকারী" : "Authorized Signature"}
                </div>
              </div>
            </div>
          `;
        }
      });
    };

    window.App.openCapitalPrintPreview = async function(capitalId) {
      const c = await dbGet("capital", capitalId);
      if (!c) return showToast("মূলধন রেকর্ড পাওয়া যায়নি", "warning");
      const isBnInit = ((window.App?.currentLang || "en") === "bn");
      const shopName = window.App?.settings?.shopName || "মেসার্স জেনারেল স্টোর";
      const shopAddr = window.App?.settings?.shopAddress || "";
      const shopPhone = window.App?.settings?.shopPhone || "";
      const isDrawing = (c.type === "Drawing" || c.type === "Drawings");
      const initTitleStr = isDrawing ? (isBnInit ? "ব্যক্তিগত নগদ উত্তোলন ভাউচার" : "Owner Drawings Voucher") : (isBnInit ? "মূলধন বিনিয়োগ ভাউচার" : "Capital Investment Voucher");

      window.App.openPrintPreviewModal({
        title: initTitleStr,
        docTitle: `Capital_Voucher_${c.id}`,
        defaultFormat: "thermal-80",
        options: { showLogo: true, showSignatures: true },
        renderHtml: (format, opts) => {
          const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
          const docTitleStr = isDrawing ? (isBn ? "ব্যক্তিগত নগদ উত্তোলন ভাউচার" : "Owner Drawings Voucher") : (isBn ? "মূলধন বিনিয়োগ ভাউচার" : "Capital Investment Voucher");
          if (format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58") {
            return `
              <div class="pos-receipt" style="font-family:'Courier New', monospace; font-size:12px; color:#000; padding:4px;">
                <div style="text-align:center; border-bottom:1px dashed #000; padding-bottom:6px; margin-bottom:8px;">
                  <div style="font-size:15px; font-weight:700;">${shopName}</div>
                  <div style="font-size:10px;">${shopAddr}</div>
                  ${shopPhone ? `<div style="font-size:10px;">${isBn ? "ফোন:" : "Phone:"} ${shopPhone}</div>` : ''}
                  <div style="font-weight:700; margin-top:4px; font-size:12px; border:1px solid #000; padding:2px 4px; display:inline-block;">
                    ${docTitleStr}
                  </div>
                </div>
                <div style="font-size:11px; margin-bottom:6px; line-height:1.4;">
                  <div><strong>${isBn ? "ভাউচার নং:" : "Voucher No:"}</strong> #${c.id}</div>
                  <div><strong>${isBn ? "তারিখ:" : "Date:"}</strong> ${formatDate(c.createdAt || c.date)} ${formatTime(c.createdAt || c.date)}</div>
                  <div><strong>${isBn ? "মালিক / বিনিয়োগকারী:" : "Owner / Investor:"}</strong> ${c.investorName || (isBn ? "ব্যবসায়ের মালিক" : "Owner")}</div>
                  <div><strong>${isBn ? "পেমেন্ট মাধ্যম:" : "Payment Method:"}</strong> ${c.paymentMethod || "Cash"}</div>
                </div>
                <div style="border-top:1px dashed #000; border-bottom:1px dashed #000; padding:8px 0; margin:6px 0; display:flex; justify-content:space-between; font-size:13px; font-weight:700;">
                  <span>${isDrawing ? (isBn ? "উত্তোলনের পরিমাণ:" : "Drawings Amount:") : (isBn ? "বিনিয়োগের পরিমাণ:" : "Investment Amount:")}</span>
                  <span>${formatMoney(c.amount)}</span>
                </div>
                ${c.notes ? `<div style="font-size:10.5px; margin:4px 0;"><strong>${isBn ? "বিবরণ:" : "Description:"}</strong> ${escapeHtml(c.notes)}</div>` : ''}
                <div style="text-align:center; margin-top:20px; font-size:10px; border-top:1px dashed #000; padding-top:4px;">
                  ${isBn ? "স্বাক্ষর:" : "Signature:"} ____________________
                </div>
              </div>
            `;
          }
          return `
            <div style="font-family:'Segoe UI', Roboto, sans-serif; padding:16px; color:#000; max-width:700px; margin:0 auto;">
              <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:12px; margin-bottom:16px;">
                <h1 style="margin:0; font-size:22px; font-weight:700;">${shopName}</h1>
                <div style="font-size:12px; color:#444;">${shopAddr} ${shopPhone ? (isBn ? ' | ফোন: ' : ' | Phone: ') + shopPhone : ''}</div>
                <h2 style="margin:8px 0 0; font-size:16px; font-weight:700; text-transform:uppercase;">
                  ${docTitleStr}
                </h2>
              </div>
              <div style="display:flex; justify-content:space-between; background:#f8fafc; border:1px solid #cbd5e1; border-radius:6px; padding:10px 14px; margin-bottom:16px; font-size:12.5px;">
                <div>
                  <div><strong>${isBn ? "ভাউচার নম্বর:" : "Voucher No:"}</strong> #${c.id}</div>
                  <div><strong>${isBn ? "তারিখ:" : "Date:"}</strong> ${formatDate(c.createdAt || c.date)} ${formatTime(c.createdAt || c.date)}</div>
                </div>
                <div style="text-align:right;">
                  <div><strong>${isBn ? "মালিক / পার্টনার:" : "Owner / Partner:"}</strong> ${c.investorName || (isBn ? "ব্যবসায়ের মালিক" : "Owner")}</div>
                  <div><strong>${isBn ? "লেনদেনের মাধ্যম:" : "Payment Method:"}</strong> ${c.paymentMethod || "Cash"}</div>
                </div>
              </div>
              <table style="width:100%; border-collapse:collapse; font-size:13px; margin-bottom:24px;">
                <thead>
                  <tr style="background:#f1f5f9; border-top:1px solid #000; border-bottom:1px solid #000;">
                    <th style="padding:8px; text-align:left;">${isBn ? "বিবরণ / লেনদেনের খাত" : "Particulars / Transaction Head"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "মোট পরিমাণ (টাকা)" : "Total Amount"}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style="border-bottom:1px solid #cbd5e1;">
                    <td style="padding:12px 8px;">
                      <div style="font-weight:700; font-size:14px;">${isDrawing ? (isBn ? "ব্যক্তিগত প্রয়োজনে নগদ টাকা উত্তোলন" : "Personal Cash Drawings by Owner") : (isBn ? "ব্যবসায়ের চলতি মূলধন বিনিয়োগ" : "Working Capital Investment")}</div>
                      <div style="font-size:12px; color:#555; margin-top:4px;">${escapeHtml(c.notes || (isBn ? "মালিকানাস্বত্ব সমন্বয়" : "Owner Equity Adjustment"))}</div>
                    </td>
                    <td style="padding:12px 8px; text-align:right; font-family:monospace; font-size:16px; font-weight:700;">
                      ${formatMoney(c.amount)}
                    </td>
                  </tr>
                </tbody>
              </table>
              <div style="display:flex; justify-content:space-between; margin-top:60px; padding:0 30px; font-size:12px;">
                <div style="text-align:center; border-top:1px dashed #000; width:180px; padding-top:6px;">
                  ${isBn ? "মালিকের স্বাক্ষর" : "Owner Signature"}
                </div>
                <div style="text-align:center; border-top:1px dashed #000; width:180px; padding-top:6px;">
                  ${isBn ? "ক্যাশিয়ার / হিসাবরক্ষক" : "Cashier / Accountant"}
                </div>
              </div>
            </div>
          `;
        }
      });
    };

    // ============================================================================
    // ENTERPRISE EXPANSION MODULES (POS CRM, EMI, INVENTORY, HR, DELIVERY, ESC/POS)
    // ============================================================================

    // 1. POS CUSTOMER ALERT BUILDER (Loyalty Points + Redeem + Credit Limit + Due/Advance)
    window.App.buildPosCustomerAlertHtml = function(selCust) {
      if (!selCust || selCust.id === "walk-in-customer" || selCust.id === "c_default") return "";
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const bal = parseFloat(selCust.dueBalance) || 0;
      const creditLim = parseFloat(selCust.creditLimit) || 0;
      const pts = Math.floor(parseFloat(selCust.loyaltyPoints) || 0);
      const tier = pts >= 1000 ? "👑 VIP" : (pts >= 500 ? "🥇 Gold" : (pts >= 100 ? "🥈 Silver" : "Regular"));
      const loyaltyEnabled = (window.App?.settings?.loyaltyEnabled !== false) && (typeof window.App?.isModuleEnabled !== "function" || window.App.isModuleEnabled("loyalty_center"));
      const redeemRate = Math.max(0.1, parseFloat(window.App?.settings?.loyaltyRedeemRate) || 1);
      const redeemedPts = Math.floor(parseFloat(window.App?.posLoyaltyRedeemedPts) || 0);

      let html = "";

      // Due or Advance Banner
      if (bal < 0) {
        html += `
          <div style="background:var(--success-subtle, #ecfdf5); border:1px solid var(--success, #10b981); border-radius:6px; padding:6px 10px; margin-bottom:6px; font-size:11.5px; color:var(--text-main); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <span style="font-weight:700; color:var(--success);">🌟 ${_txt("Customer Advance Deposit:", "গ্রাহকের অগ্রিম জমা:")} <strong>${formatMoney(Math.abs(bal))}</strong></span>
              <div style="font-size:10.5px; color:var(--text-muted); margin-top:1px;">${_txt("Adjusted against dues in new sales invoice.", "নতুন বিক্রয় চালানে এই অগ্রিম থেকে বকেয়া সমন্বয় হবে।")}</div>
            </div>
            <span class="badge bg-success-lt c-success" style="font-size:10px; font-weight:700;">${_txt("Advance Credit", "অগ্রিম ব্যালেন্স")}</span>
          </div>
        `;
      } else if (bal > 0) {
        html += `
          <div style="background:var(--danger-subtle, #fef2f2); border:1px solid var(--danger, #ef4444); border-radius:6px; padding:5px 10px; margin-bottom:6px; font-size:11.5px; display:flex; justify-content:space-between; align-items:center;">
            <span style="font-weight:700; color:var(--danger);">⚠️ ${_txt("Previous Due:", "পূর্বের বকেয়া:")} <strong>${formatMoney(bal)}</strong></span>
            <button type="button" class="btn btn-xs btn-outline" style="padding:1px 6px; font-size:10px;" onclick="App.openCollectCustomerDueModal('${selCust.id}')">${_txt("Collect Due", "বাকি আদায়")}</button>
          </div>
        `;
      }

      // Credit Limit Alert Bar
      if (creditLim > 0) {
        const usagePct = Math.min(100, Math.round((Math.max(0, bal) / creditLim) * 100));
        const isOver = bal >= creditLim;
        const isNear = !isOver && usagePct >= 80;
        html += `
          <div style="background:var(--bg-surface-alt); border:1px solid ${isOver ? 'var(--danger)' : (isNear ? 'var(--warning)' : 'var(--border-color)')}; border-radius:6px; padding:5px 10px; margin-bottom:6px; font-size:11px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:3px;">
              <span style="font-weight:700; color:${isOver ? 'var(--danger)' : 'var(--text-main)'};">🛡️ ${_txt("Credit Limit:", "বাকির সীমা:")} ${formatMoney(creditLim)}</span>
              <span style="font-weight:700; color:${isOver ? 'var(--danger)' : (isNear ? 'var(--warning)' : 'var(--success)')};">
                ${isOver ? (isBn ? '🛑 সীমা অতিক্রম' : '🛑 Limit Exceeded') : `${isBn ? 'ব্যবহার:' : 'Used:'} ${usagePct}% (${isBn ? 'বাকি দেওয়া যাবে:' : 'Avail:'} ${formatMoney(Math.max(0, creditLim - Math.max(0, bal)))})`}
              </span>
            </div>
            <div style="width:100%; height:5px; background:var(--border-color); border-radius:4px; overflow:hidden;">
              <div style="width:${usagePct}%; height:100%; background:${isOver ? 'var(--danger)' : (isNear ? 'var(--warning)' : 'var(--primary)')};"></div>
            </div>
          </div>
        `;
      }

      // Loyalty Points & Membership Bar
      if (loyaltyEnabled && (pts > 0 || redeemedPts > 0)) {
        html += `
          <div style="background:var(--primary-lt); border:1px solid rgba(15, 118, 110, 0.28); border-radius:6px; padding:5px 10px; margin-bottom:8px; font-size:11.5px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
            <div>
              <span style="font-weight:700; color:var(--primary);">⭐ ${isBn ? 'লয়্যালটি পয়েন্ট:' : 'Loyalty Points:'} <strong>${pts}</strong></span>
              <span class="badge bg-primary-lt c-primary" style="font-size:11px; margin-left:4px;">${tier}</span>
              <span style="font-size:10.5px; color:var(--text-muted); margin-left:4px;">(≈ ${formatMoney(pts * redeemRate)})</span>
            </div>
            ${redeemedPts > 0 ? `
              <button type="button" class="btn btn-xs btn-outline c-danger" style="padding:1px 7px; font-size:10.5px; font-weight:700;" onclick="App.cancelPosLoyaltyRedeem()">
                ✕ ${isBn ? `রিডিম বাতিল (${redeemedPts} pts)` : `Cancel Redeem (${redeemedPts} pts)`}
              </button>
            ` : `
              <button type="button" class="btn btn-xs btn-primary" style="padding:2px 8px; font-size:10.5px; font-weight:700;" onclick="App.redeemPosLoyaltyPoints('${selCust.id}')">
                🎁 ${isBn ? 'পয়েন্ট ভাঙান (Redeem)' : 'Redeem Points'}
              </button>
            `}
          </div>
        `;
      }

      return html;
    };

    window.App.redeemPosLoyaltyPoints = async function(custId) {
      const c = await dbGet("customers", custId || this.posCustomer);
      if (!c) return;
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const pts = Math.floor(parseFloat(c.loyaltyPoints) || 0);
      if (pts <= 0) {
        return showToast(isBn ? "এই কাস্টমারের কোনো লয়্যালটি পয়েন্ট জমা নেই" : "No loyalty points available", "warning");
      }
      const redeemRate = Math.max(0.1, parseFloat(this.settings?.loyaltyRedeemRate) || 1);
      const subtotal = this.cart.reduce((s, i) => s + (i.price * i.quantity - (parseFloat(i.discount) || 0)), 0);
      if (subtotal <= 0) {
        return showToast(isBn ? "আগে কার্টে পণ্য যোগ করুন" : "Add items to cart first", "warning");
      }
      const maxRedeemablePts = Math.min(pts, Math.floor(subtotal / redeemRate));
      const discAmt = roundMoney(maxRedeemablePts * redeemRate);
      this.posLoyaltyRedeemedPts = maxRedeemablePts;
      this.posDiscount = roundMoney((parseFloat(this.posDiscount) || 0) + discAmt);
      this.posPaid = null;
      showToast(isBn ? `🎉 ${maxRedeemablePts} পয়েন্ট রিডিম করে ৳${discAmt} ডিসকাউন্ট যোগ হয়েছে!` : `🎉 Redeemed ${maxRedeemablePts} points for ৳${discAmt} discount!`, "success");
      if (this.currentView === "sales") renderSalesPOS(document.getElementById("viewContainer"));
    };

    window.App.cancelPosLoyaltyRedeem = function() {
      const redeemRate = Math.max(0.1, parseFloat(this.settings?.loyaltyRedeemRate) || 1);
      const redeemedPts = Math.floor(parseFloat(this.posLoyaltyRedeemedPts) || 0);
      if (redeemedPts > 0) {
        const discAmt = roundMoney(redeemedPts * redeemRate);
        this.posDiscount = Math.max(0, roundMoney((parseFloat(this.posDiscount) || 0) - discAmt));
        this.posLoyaltyRedeemedPts = 0;
        this.posPaid = null;
      }
      if (this.currentView === "sales") renderSalesPOS(document.getElementById("viewContainer"));
    };

    // POS Quick EMI Config Modal & Down-Payment Calculator
    window.App.recalcPosEmiModalSummary = function(grandTotal) {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const downPayment = roundMoney(parseFloat(document.getElementById("posEmiDownPayment")?.value) || 0);
      const count = Math.max(1, parseInt(document.getElementById("posEmiCount")?.value) || 3);
      const freq = document.getElementById("posEmiFreq")?.value || "monthly";
      const profitVal = parseFloat(document.getElementById("posEmiProfitVal")?.value) || 0;
      const profitType = document.getElementById("posEmiProfitType")?.value || "flat";

      const rawDue = Math.max(0, roundMoney(grandTotal - downPayment));
      let extraCharge = 0;
      if (profitVal > 0) {
        extraCharge = profitType === "percent" ? roundMoney((rawDue * profitVal) / 100) : roundMoney(profitVal);
      }
      const totalEmiDue = roundMoney(rawDue + extraCharge);
      const perInst = roundMoney(totalEmiDue / count);

      const box = document.getElementById("posEmiSummaryBox");
      if (box) {
        if (downPayment >= grandTotal && grandTotal > 0) {
          box.innerHTML = `
            <div style="background:var(--danger-lt); color:var(--danger); border:1px solid var(--danger); padding:8px 10px; border-radius:6px; font-weight:700; font-size:12px;">
              ⚠️ ${isBn ? "ডাউনপেমেন্ট মোট বিলের সমান বা বেশি। কোনো বকেয়া নেই, ফলে কিস্তি প্ল্যানের প্রয়োজন হবে না। সম্পূর্ণ পরিশোধ হলে এটি সাধারণ নগদ বিক্রয় হবে।" : "Down-payment equals or exceeds total. Zero due remains, EMI not applicable."}
            </div>
          `;
        } else {
          box.innerHTML = `
            <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
              <span>${isBn ? 'মূল বকেয়া (Principal):' : 'Principal Due:'}</span>
              <span style="font-weight:700;">${formatMoney(rawDue)}</span>
            </div>
            ${extraCharge > 0 ? `
              <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px; color:var(--primary);">
                <span>${isBn ? 'প্রফিট / সার্ভিস চার্জ:' : 'Profit / Service Charge:'}</span>
                <span style="font-weight:700;">+ ${formatMoney(extraCharge)}</span>
              </div>
            ` : ''}
            <div style="display:flex; justify-content:space-between; font-size:13px; font-weight:700; border-top:1px dashed var(--border-color); padding-top:4px; margin-bottom:4px;">
              <span>${isBn ? 'মোট কিস্তির পরিমাণ:' : 'Total EMI Payable:'}</span>
              <span style="color:var(--danger);">${formatMoney(totalEmiDue)}</span>
            </div>
            <div style="display:flex; justify-content:space-between; font-size:12px; color:var(--text-muted);">
              <span>${isBn ? 'প্রতি কিস্তিতে পরিশোধ:' : 'Per Installment:'}</span>
              <span style="font-weight:700; color:var(--success); font-size:13px;">${formatMoney(perInst)} / ${freq === 'weekly' ? (isBn ? 'সপ্তাহ' : 'week') : (isBn ? 'মাস' : 'month')} (${count}টি কিস্তি)</span>
            </div>
          `;
        }
      }
    };

    window.App.openPosEmiConfigModal = async function() {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!this.posCustomer || this.posCustomer === "walk-in-customer" || this.posCustomer === "c_default") {
        return showToast(isBn ? "কিস্তিতে (EMI) বিক্রির জন্য আগে একজন নিবন্ধিত কাস্টমার নির্বাচন করুন" : "Please select a registered customer first for EMI", "warning");
      }

      // Compute current POS grand total
      const subtotal = roundMoney(this.cart.reduce((sum, item) => sum + (item.price * item.quantity - (parseFloat(item.discount) || 0)), 0));
      const invoiceDiscount = roundMoney(parseFloat(this.posDiscount) || 0);
      const taxRate = parseFloat(this.posTaxRate) || parseFloat(this.settings.taxRate) || 0;
      const taxableAmount = roundMoney(Math.max(0, subtotal - invoiceDiscount));
      const taxAmount = roundMoney((taxableAmount * taxRate) / 100);
      const grandTotal = roundMoney(Math.max(0, taxableAmount + taxAmount));

      let defaultDownPayment = 0;
      if (this.posEmiConfig && this.posEmiConfig.downPayment !== undefined) {
        defaultDownPayment = parseFloat(this.posEmiConfig.downPayment) || 0;
      } else if (this.posPaid !== null && this.posPaid !== undefined && parseFloat(this.posPaid) < grandTotal) {
        defaultDownPayment = parseFloat(this.posPaid) || 0;
      }

      const cfg = this.posEmiConfig || {
        installmentsCount: 3,
        frequency: "monthly",
        firstDueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        downPayment: defaultDownPayment,
        profitVal: 0,
        profitType: "flat",
        guarantorName: "",
        guarantorPhone: "",
        guarantorNid: "",
        guarantorAddress: "",
        notes: ""
      };

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">📅 ${isBn ? "কিস্তি (EMI) প্ল্যান ও ডাউনপেমেন্ট সেটআপ" : "Setup Installment (EMI) Plan & Down-Payment"}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--primary-lt); border:1px solid var(--primary); border-radius:8px; padding:10px 12px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-size:11.5px; color:var(--text-muted); font-weight:700;">${isBn ? "বর্তমান মোট বিক্রয় মূল্য (Grand Total):" : "Invoice Grand Total:"}</div>
              <div style="font-size:18px; font-weight:700; color:var(--primary); font-family:monospace;">${formatMoney(grandTotal)}</div>
            </div>
            <div style="text-align:right; font-size:11.5px; color:var(--text-muted);">
              💡 ${isBn ? "নগদ ডাউনপেমেন্ট বাদে বাকি টাকা কিস্তিতে ভাগ হবে" : "Balance after down-payment will be split"}
            </div>
          </div>
          <form onsubmit="event.preventDefault(); App.savePosEmiConfig(${grandTotal});">
            <div class="form-group" style="margin-bottom:10px;">
              <label class="form-label" style="font-weight:700; color:var(--text-main);">
                💵 ${isBn ? "নগদ ডাউনপেমেন্ট / অগ্রিম ক্যাশ জমা (৳) *:" : "Cash Down-Payment / Upfront Cash (৳) *:"}
              </label>
              <div style="position:relative; display:flex; align-items:center;">
                <input type="number" id="posEmiDownPayment" class="form-control" min="0" max="${grandTotal}" step="any" style="font-size:16px; font-weight:700; font-family:monospace; padding-right:50px;" value="${cfg.downPayment !== undefined ? cfg.downPayment : defaultDownPayment}" oninput="App.recalcPosEmiModalSummary(${grandTotal})" required />
                <button type="button" class="btn btn-xs btn-ghost" style="position:absolute; right:6px; font-size:11px; font-weight:700; color:var(--primary);" onclick="document.getElementById('posEmiDownPayment').value=0; App.recalcPosEmiModalSummary(${grandTotal});">
                  ${isBn ? '০ টাকা' : 'Zero'}
                </button>
              </div>
              <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
                ${isBn ? "গ্রাহক বিক্রির মুহূর্তে যে নগদ টাকা দেবেন তা এখানে লিখুন (এটি ক্যাশ লেজারে জমা হবে)।" : "Enter the cash collected right now (will be recorded in Cash Ledger as Down-Payment)."}
              </div>
            </div>

            <div class="grid-2" style="gap:10px; margin-bottom:10px;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">${isBn ? "মোট কিস্তির সংখ্যা *:" : "Number of Installments *:"}</label>
                <input type="number" id="posEmiCount" class="form-control" min="1" max="60" value="${cfg.installmentsCount || 3}" oninput="App.recalcPosEmiModalSummary(${grandTotal})" required />
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">${isBn ? "কিস্তির ধরন:" : "Installment Frequency:"}</label>
                <select id="posEmiFreq" class="form-control" onchange="App.recalcPosEmiModalSummary(${grandTotal})">
                  <option value="monthly" ${cfg.frequency === 'monthly' ? 'selected' : ''}>${isBn ? "মাসিক কিস্তি (Monthly)" : "Monthly"}</option>
                  <option value="weekly" ${cfg.frequency === 'weekly' ? 'selected' : ''}>${isBn ? "সাপ্তাহিক কিস্তি (Weekly)" : "Weekly"}</option>
                </select>
              </div>
            </div>

            <div class="grid-2" style="gap:10px; margin-bottom:10px;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">${isBn ? "প্রথম কিস্তির তারিখ *:" : "First Installment Date *:"}</label>
                <input type="date" id="posEmiFirstDate" class="form-control" value="${cfg.firstDueDate}" required />
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">${isBn ? "প্রফিট / সার্ভিস চার্জ (সুদ):" : "Profit / Service Charge:"}</label>
                <div style="display:flex; gap:4px;">
                  <input type="number" id="posEmiProfitVal" min="0" step="any" class="form-control" style="flex:1;" value="${cfg.profitVal || 0}" placeholder="0" oninput="App.recalcPosEmiModalSummary(${grandTotal})" />
                  <select id="posEmiProfitType" class="form-control" style="width:90px;" onchange="App.recalcPosEmiModalSummary(${grandTotal})">
                    <option value="flat" ${cfg.profitType === 'flat' ? 'selected' : ''}>৳ Flat</option>
                    <option value="percent" ${cfg.profitType === 'percent' ? 'selected' : ''}>% Rate</option>
                  </select>
                </div>
              </div>
            </div>

            <!-- Dynamic Live Summary Calculation Box -->
            <div id="posEmiSummaryBox" style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:8px; padding:10px 12px; margin-bottom:12px;"></div>

            <!-- Collapsible / Organized Guarantor Section -->
            <div style="border:1px solid var(--border-color); border-radius:8px; padding:10px; margin-bottom:10px; background:var(--bg-surface);">
              <div style="font-weight:700; font-size:12px; color:var(--text-main); margin-bottom:6px; display:flex; align-items:center; gap:6px;">
                <span>🛡️ ${isBn ? "জামিনদার (Guarantor) ও অন্যান্য তথ্য (ঐচ্ছিক)" : "Guarantor Details (Optional)"}</span>
              </div>
              <div class="grid-2" style="gap:8px; margin-bottom:6px;">
                <input type="text" id="posEmiGuarName" class="form-control" value="${escapeHtml(cfg.guarantorName || '')}" placeholder="${isBn ? 'জামিনদারের নাম' : 'Guarantor Name'}" />
                <input type="text" id="posEmiGuarPhone" class="form-control" value="${escapeHtml(cfg.guarantorPhone || '')}" placeholder="${isBn ? 'জামিনদারের মোবাইল' : 'Guarantor Phone'}" />
              </div>
              <div class="grid-2" style="gap:8px; margin-bottom:6px;">
                <input type="text" id="posEmiGuarNid" class="form-control" value="${escapeHtml(cfg.guarantorNid || '')}" placeholder="${isBn ? 'জামিনদারের এনআইডি (NID)' : 'Guarantor NID'}" />
                <input type="text" id="posEmiGuarAddress" class="form-control" value="${escapeHtml(cfg.guarantorAddress || '')}" placeholder="${isBn ? 'ঠিকানা ও সম্পর্ক' : 'Address & Relation'}" />
              </div>
              <input type="text" id="posEmiNotes" class="form-control" value="${escapeHtml(cfg.notes || '')}" placeholder="${isBn ? 'অন্যান্য শর্তাবলী বা নোট' : 'Terms or Notes'}" />
            </div>

            <div style="display:flex; gap:8px; margin-top:12px;">
              ${this.posEmiConfig ? `<button type="button" class="btn btn-outline c-danger" onclick="App.posEmiConfig=null; App.closeModal(); renderSalesPOS(document.getElementById('viewContainer'));">✕ ${isBn ? 'কিস্তি বাতিল' : 'Remove EMI'}</button>` : ''}
              <button type="submit" class="btn btn-primary" style="flex:1; font-weight:700;">✅ ${isBn ? "কিস্তি প্ল্যান যুক্ত করুন" : "Apply EMI Plan"}</button>
            </div>
          </form>
        </div>
      `;
      this.openModal(html);
      // Initialize summary calculation immediately
      setTimeout(() => this.recalcPosEmiModalSummary(grandTotal), 50);
    };

    window.App.savePosEmiConfig = function(passedGrandTotal) {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const downPayment = roundMoney(parseFloat(document.getElementById("posEmiDownPayment")?.value) || 0);
      const count = Math.max(1, parseInt(document.getElementById("posEmiCount")?.value) || 3);
      const freq = document.getElementById("posEmiFreq")?.value || "monthly";
      const firstDueDate = document.getElementById("posEmiFirstDate")?.value || new Date().toISOString().slice(0, 10);
      const profitVal = parseFloat(document.getElementById("posEmiProfitVal")?.value) || 0;
      const profitType = document.getElementById("posEmiProfitType")?.value || "flat";

      const subtotal = roundMoney(this.cart.reduce((sum, item) => sum + (item.price * item.quantity - (parseFloat(item.discount) || 0)), 0));
      const invoiceDiscount = roundMoney(parseFloat(this.posDiscount) || 0);
      const taxRate = parseFloat(this.posTaxRate) || parseFloat(this.settings.taxRate) || 0;
      const taxableAmount = roundMoney(Math.max(0, subtotal - invoiceDiscount));
      const taxAmount = roundMoney((taxableAmount * taxRate) / 100);
      const grandTotal = roundMoney(Math.max(0, taxableAmount + taxAmount));

      if (downPayment >= grandTotal && grandTotal > 0) {
        showToast(isBn ? "ডাউনপেমেন্ট মোট বিলের সমান বা বেশি হতে পারে না। সম্পূর্ণ টাকা পরিশোধ হলে সাধারণ নগদ বিক্রয় করুন।" : "Down-payment cannot be equal to or greater than grand total. If fully paid, proceed as regular cash sale.", "warning");
        return;
      }

      const rawDue = Math.max(0, roundMoney(grandTotal - downPayment));
      let extraCharge = 0;
      if (profitVal > 0) {
        extraCharge = profitType === "percent" ? roundMoney((rawDue * profitVal) / 100) : roundMoney(profitVal);
      }

      this.posPaid = downPayment;
      this.posEmiConfig = {
        installmentsCount: count,
        frequency: freq,
        firstDueDate,
        downPayment,
        profitVal,
        profitType,
        serviceCharge: extraCharge,
        guarantorName: (document.getElementById("posEmiGuarName")?.value || "").trim(),
        guarantorPhone: (document.getElementById("posEmiGuarPhone")?.value || "").trim(),
        guarantorNid: (document.getElementById("posEmiGuarNid")?.value || "").trim(),
        guarantorAddress: (document.getElementById("posEmiGuarAddress")?.value || "").trim(),
        notes: (document.getElementById("posEmiNotes")?.value || "").trim()
      };

      this.closeModal();
      showToast(isBn ? `🎉 কিস্তি প্ল্যান যুক্ত হয়েছে! ক্যাশ পেইড ঘরে ৳${formatMoney(downPayment)} ডাউনপেমেন্ট সেট হয়েছে।` : `🎉 EMI plan attached! Paid set to ৳${formatMoney(downPayment)} down-payment.`, "success");
      if (this.currentView === "sales") renderSalesPOS(document.getElementById("viewContainer"));
    };

    // POS Quick Delivery / Courier Config Modal
    window.App.openPosDeliveryConfigModal = async function() {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      let cust = null;
      if (this.posCustomer && this.posCustomer !== "walk-in-customer") {
        cust = await dbGet("customers", this.posCustomer);
      }
      const cfg = this.posDeliveryConfig || {
        courierName: "Steadfast",
        trackingId: "",
        deliveryManName: "",
        deliveryManPhone: "",
        deliveryCharge: 60,
        recipientName: cust ? cust.name : "",
        recipientPhone: cust ? cust.phone : "",
        address: cust ? cust.address : "",
        status: "Pending",
        notes: ""
      };
      
      const allCategories = await dbGetAll("categories") || [];
      const courierCats = allCategories.filter(c => c.type === "courier");
      const defaultCourierNames = ["Steadfast", "Pathao", "RedX", "Paperfly", "Sundarban Courier", "SA Paribahan", "Own Delivery Man"];
      const courierList = courierCats.length > 0 ? courierCats.map(c => c.name) : defaultCourierNames;
      if (cfg.courierName && !courierList.includes(cfg.courierName)) {
        courierList.unshift(cfg.courierName);
      }

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">🚚 ${isBn ? "হোম ডেলিভারি ও কুরিয়ার বুকিং" : "Home Delivery & Courier Info"}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <form onsubmit="event.preventDefault(); App.savePosDeliveryConfig();">
            <div class="grid-2">
              <div class="form-group">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                  <label class="form-label" style="margin-bottom:0;">${isBn ? "কুরিয়ার সার্ভিস / মাধ্যম *:" : "Courier / Method *:"}</label>
                  <a href="javascript:void(0)" onclick="App.openQuickAddCategoryModal('courier')" style="font-size:11px; color:var(--primary); font-weight:700;">+ ${isBn ? "নতুন কুরিয়ার" : "New"}</a>
                </div>
                <select id="posDelivCourier" class="form-control" style="font-weight:600;">
                  ${courierList.map(c => `<option value="${escapeHtml(c)}" ${cfg.courierName === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "ট্র্যাকিং / কনসাইনমেন্ট আইডি:" : "Tracking / Consignment ID:"}</label>
                <input type="text" id="posDelivTracking" class="form-control" value="${escapeHtml(cfg.trackingId || '')}" placeholder="e.g. SF-982341" />
              </div>
            </div>
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label">${isBn ? "প্রাপকের নাম *:" : "Recipient Name *:"}</label>
                <input type="text" id="posDelivRecName" class="form-control" value="${escapeHtml(cfg.recipientName || '')}" required />
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "প্রাপকের মোবাইল *:" : "Recipient Phone *:"}</label>
                <input type="text" id="posDelivRecPhone" class="form-control" value="${escapeHtml(cfg.recipientPhone || '')}" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">${isBn ? "ডেলিভারি ঠিকানা *:" : "Delivery Address *:"}</label>
              <input type="text" id="posDelivAddress" class="form-control" value="${escapeHtml(cfg.address || '')}" required placeholder="${isBn ? 'বাসা, রোড, এলাকা, জেলা' : 'Full street address'}" />
            </div>
            <div class="grid-3">
              <div class="form-group">
                <label class="form-label">${isBn ? "ডেলিভারি চার্জ (৳):" : "Delivery Fee (৳):"}</label>
                <input type="number" step="any" min="0" id="posDelivCharge" class="form-control" value="${cfg.deliveryCharge || 0}" />
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "ডেলিভারি ম্যানের নাম:" : "Rider Name:"}</label>
                <input type="text" id="posDelivManName" class="form-control" value="${escapeHtml(cfg.deliveryManName || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "ডেলিভারি ম্যানের ফোন:" : "Rider Phone:"}</label>
                <input type="text" id="posDelivManPhone" class="form-control" value="${escapeHtml(cfg.deliveryManPhone || '')}" />
              </div>
            </div>
            <div style="display:flex; gap:8px; margin-top:14px;">
              ${this.posDeliveryConfig ? `<button type="button" class="btn btn-outline c-danger" onclick="App.posDeliveryConfig=null; App.closeModal(); renderSalesPOS(document.getElementById('viewContainer'));">✕ ${isBn ? 'ডেলিভারি বাতিল' : 'Remove'}</button>` : ''}
              <button type="submit" class="btn btn-primary" style="flex:1; font-weight:700;">✅ ${isBn ? "ডেলিভারি তথ্য যুক্ত করুন" : "Attach Delivery Info"}</button>
            </div>
          </form>
        </div>
      `;
      this.openModal(html);
    };

    window.App.savePosDeliveryConfig = function() {
      this.posDeliveryConfig = {
        courierName: document.getElementById("posDelivCourier")?.value || "Steadfast",
        trackingId: (document.getElementById("posDelivTracking")?.value || "").trim(),
        recipientName: (document.getElementById("posDelivRecName")?.value || "").trim(),
        recipientPhone: (document.getElementById("posDelivRecPhone")?.value || "").trim(),
        address: (document.getElementById("posDelivAddress")?.value || "").trim(),
        deliveryCharge: parseFloat(document.getElementById("posDelivCharge")?.value) || 0,
        deliveryManName: (document.getElementById("posDelivManName")?.value || "").trim(),
        deliveryManPhone: (document.getElementById("posDelivManPhone")?.value || "").trim(),
        status: "Pending"
      };
      this.closeModal();
      showToast(_txt("Delivery details attached to sale", "চলতি বিক্রয়ে হোম ডেলিভারি তথ্য যুক্ত হয়েছে"), "success");
      if (this.currentView === "sales") renderSalesPOS(document.getElementById("viewContainer"));
    };

    // Stock Adjustment / Damage Write-Off Printable Voucher Preview
    window.App.openStockAdjustmentVoucherPreview = function(v) {
      if (!v) return;
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const shopName = window.App?.settings?.shopName || "মেসার্স জেনারেল স্টোর";
      const shopAddr = window.App?.settings?.shopAddress || "";
      const shopPhone = window.App?.settings?.shopPhone || "";

      window.App.openPrintPreviewModal({
        title: isBn ? "স্টক সমন্বয় ও ড্যামেজ রাইট-অফ ভাউচার" : "Stock Adjustment & Write-Off Voucher",
        docTitle: `Stock_WriteOff_${v.voucherNo}`,
        defaultFormat: "thermal-80",
        renderHtml: (format, opts = {}) => {
          const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
          return `
            <div style="font-family:system-ui, sans-serif; padding:12px; color:#000;">
              <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:8px; margin-bottom:10px;">
                <h2 style="margin:0; font-size:18px; font-weight:700;">${escapeHtml(shopName)}</h2>
                <div style="font-size:11px; color:#444;">${escapeHtml(shopAddr)} ${shopPhone ? ' | ' + escapeHtml(shopPhone) : ''}</div>
                <div style="display:inline-block; background:#000; color:#fff; padding:2px 10px; border-radius:4px; font-size:11px; font-weight:700; margin-top:5px;">
                  ${v.type === "decrease" ? (isBn ? "ড্যামেজ / লস রাইট-অফ ভাউচার" : "DAMAGE / LOSS WRITE-OFF VOUCHER") : (isBn ? "স্টক বৃদ্ধি ভাউচার" : "STOCK INCREASE VOUCHER")}
                </div>
              </div>
              <div style="font-size:12px; line-height:1.6; margin-bottom:10px;">
                <div><strong>${isBn ? "ভাউচার নং:" : "Voucher No:"}</strong> #${escapeHtml(v.voucherNo)}</div>
                <div><strong>${isBn ? "তারিখ:" : "Date:"}</strong> ${formatDate(v.date)} ${formatTime(v.date)}</div>
                <div><strong>${isBn ? "পণ্যের নাম:" : "Product Name:"}</strong> ${escapeHtml(v.productName)}</div>
                <div><strong>${isBn ? "সমন্বয়ের কারণ:" : "Adjustment Reason:"}</strong> ${escapeHtml(v.reason)}</div>
                <div><strong>${isBn ? "পরিমাণ:" : "Quantity:"}</strong> ${v.type === "decrease" ? "-" : "+"}${v.qty} ${escapeHtml(v.unit)}</div>
                <div><strong>${isBn ? "একক ক্রয়মূল্য:" : "Unit Cost:"}</strong> ${formatMoney(v.unitCost)}</div>
                ${v.lossAmount > 0 ? `<div style="font-size:14px; font-weight:700; color:#b91c1c; margin-top:4px; border-top:1px dashed #000; padding-top:4px;">${isBn ? "আর্থিক ক্ষতির পরিমাণ:" : "Financial Loss Amount:"} ${formatMoney(v.lossAmount)}</div>` : ""}
                ${v.postedToExpense ? `<div style="font-size:11px; color:#15803d; font-weight:700;">${isBn ? "✓ খরচের খাতায় ও লাভ-ক্ষতি রিপোর্টে সমন্বয়কৃত" : "✓ Posted to Expense Ledger & Profit/Loss Report"}</div>` : ""}
                ${v.notes ? `<div><strong>${isBn ? "মন্তব্য:" : "Remarks:"}</strong> ${escapeHtml(v.notes)}</div>` : ""}
              </div>
              <div style="display:flex; justify-content:space-between; margin-top:36px; font-size:11px;">
                <div style="border-top:1px dashed #000; padding-top:4px; width:120px; text-align:center;">${isBn ? "প্রস্তুতকারী" : "Prepared By"}</div>
                <div style="border-top:1px dashed #000; padding-top:4px; width:120px; text-align:center;">${isBn ? "অনুমোদনকারী" : "Authorized By"}</div>
              </div>
            </div>
          `;
        }
      });
    };

    // ============================================================================
    // 2. EMI / INSTALLMENT LEDGER MODULE (কিস্তি ও EMI খাতা)
    // ============================================================================
    window.App.emiStatusFilter = window.App.emiStatusFilter || "All";
    window.App.emiSearchQuery = window.App.emiSearchQuery || "";

    window.App.onEmiLedgerSearch = function(val) {
      window.App.emiSearchQuery = String(val || "");
      if (typeof window.App.setActivePage === "function") window.App.setActivePage("emi_ledger", 1);
      window.App.renderEmiLedgerView(document.getElementById("viewContainer")).then(() => {
        const inp = document.getElementById("emiLedgerSearchInput");
        if (inp) {
          inp.focus();
          const len = inp.value.length;
          try { inp.setSelectionRange(len, len); } catch (_) {}
        }
      });
    };

    window.App.renderEmiLedgerView = async function(container) {
      if (!container) container = document.getElementById("viewContainer");
      if (!container) return;
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const plans = await dbGetAll("emiPlans");
      plans.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

      const todayStr = new Date().toISOString().slice(0, 10);
      let totalActiveReceivable = 0;
      let overdueCount = 0;
      let upcomingTodayCount = 0;

      plans.forEach(p => {
        const rem = parseFloat(p.remainingBalance) || 0;
        if (rem > 0) {
          totalActiveReceivable += rem;
          (p.schedule || []).forEach(inst => {
            if (inst.status !== "Paid") {
              if (inst.dueDate < todayStr) overdueCount++;
              else if (inst.dueDate === todayStr) upcomingTodayCount++;
            }
          });
        }
      });

      const statusFilter = this.emiStatusFilter || "All";
      const searchQ = (this.emiSearchQuery || "").trim().toLowerCase();
      const filteredPlans = plans.filter(p => {
        const rem = parseFloat(p.remainingBalance) || 0;
        const hasOverdue = rem > 0 && (p.schedule || []).some(inst => inst.status !== "Paid" && inst.dueDate < todayStr);
        if (statusFilter === "Active" && rem <= 0) return false;
        if (statusFilter === "Overdue" && !hasOverdue) return false;
        if (statusFilter === "Completed" && rem > 0) return false;
        if (searchQ) {
          const hay = `${p.customerName || ""} ${p.customerPhone || ""} ${p.invoiceNo || ""} ${p.id || ""} ${p.guarantor?.name || ""}`.toLowerCase();
          if (!hay.includes(searchQ)) return false;
        }
        return true;
      });

      window.App._paginationCallbacks["emi_ledger"] = () => {
        window.App.renderEmiLedgerView(document.getElementById("viewContainer"));
      };
      const { items: pagedPlans, paginationHtml: emiPaginationHtml } = window.App.paginate(filteredPlans, "emi_ledger");

      this.safeSetHtml(container, `
        <div class="card">
          <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px;">
              <span>📅</span>
              <span>${_txt("Installment / EMI Ledger", "কিস্তি ও EMI ট্র্যাকিং খাতা")}</span>
              <span class="stat-badge bg-primary-lt c-primary" style="font-size:12px;">(${filteredPlans.length}/${plans.length})</span>
            </h2>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn btn-primary" onclick="App.openCreateEmiModal()">
                + ${_txt("New EMI Plan", "নতুন কিস্তি খাতা খুলুন")}
              </button>
            </div>
          </div>

          <div class="product-kpi-grid" style="margin-bottom:14px;">
            <div class="product-kpi-card">
              <div class="product-kpi-label">📅 ${_txt("Active EMI Plans", "চলমান কিস্তির খাতা")}</div>
              <div class="product-kpi-val">${plans.filter(p => (parseFloat(p.remainingBalance) || 0) > 0).length} ${_txt("plans", "টি")}</div>
            </div>
            <div class="product-kpi-card">
              <div class="product-kpi-label">💰 ${_txt("Total EMI Receivable", "কিস্তিতে মোট পাওনা")}</div>
              <div class="product-kpi-val" style="color:var(--primary);">${formatMoney(totalActiveReceivable)}</div>
            </div>
            <div class="product-kpi-card">
              <div class="product-kpi-label">⏰ ${_txt("Due Today", "আজকের কিস্তি")}</div>
              <div class="product-kpi-val" style="color:var(--warning);">${upcomingTodayCount} ${_txt("inst.", "টি")}</div>
            </div>
            <div class="product-kpi-card">
              <div class="product-kpi-label">🚨 ${_txt("Overdue Installments", "মেয়াদোত্তীর্ণ বকেয়া কিস্তি")}</div>
              <div class="product-kpi-val" style="color:var(--danger);">${overdueCount} ${_txt("inst.", "টি")}</div>
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${[
                { k: "All", l: isBn ? `সকল খাতা (${plans.length})` : `All (${plans.length})` },
                { k: "Active", l: isBn ? "চলমান কিস্তি" : "Active" },
                { k: "Overdue", l: isBn ? "মেয়াদোত্তীর্ণ বকেয়া" : "Overdue" },
                { k: "Completed", l: isBn ? "সম্পূর্ণ পরিশোধিত" : "Completed" }
              ].map(st => `
                <button type="button" class="btn btn-xs ${statusFilter === st.k ? 'btn-primary' : 'btn-outline'}" onclick="window.App.emiStatusFilter='${st.k}'; window.App.setActivePage('emi_ledger', 1); App.renderEmiLedgerView();">
                  ${st.l}
                </button>
              `).join("")}
            </div>
            <input type="text" id="emiLedgerSearchInput" class="form-control" style="max-width:260px; height:34px; font-size:12px;" placeholder="${isBn ? '🔍 গ্রাহক, মোবাইল বা চালান নং খুঁজুন...' : '🔍 Search customer, phone, invoice...'}" value="${escapeHtml(this.emiSearchQuery || '')}" oninput="App.onEmiLedgerSearch(this.value)" />
          </div>

          ${filteredPlans.length === 0 ? `
            <div class="empty-state" style="padding:36px 16px;">
              <div style="font-size:36px; margin-bottom:8px;">📅</div>
              <p style="font-weight:700; font-size:15px;">${_txt("No EMI / Installment plans recorded yet", "কোনো কিস্তি বা EMI প্ল্যান পাওয়া যায়নি")}</p>
              <p style="font-size:12px; color:var(--text-muted); margin-bottom:12px;">${_txt("You can create an EMI plan directly during POS Checkout or click 'New EMI Plan' above.", "পজ (POS) থেকে বিক্রির সময় অথবা উপরের 'নতুন কিস্তি খাতা খুলুন' বাটনে ক্লিক করে কিস্তি তৈরি করুন।")}</p>
              <button class="btn btn-primary" onclick="App.openCreateEmiModal()">+ ${_txt("Create First EMI Plan", "প্রথম কিস্তি খাতা খুলুন")}</button>
            </div>
          ` : `
            <div style="display:flex; flex-direction:column; gap:12px;">
              ${pagedPlans.map(p => {
                const rem = parseFloat(p.remainingBalance) || 0;
                const isCompleted = rem <= 0;
                const schedule = p.schedule || [];
                const paidCount = schedule.filter(s => s.status === "Paid").length;
                return `
                  <div style="background:var(--bg-surface); border:1px solid var(--border-color); border-left:4px solid ${isCompleted ? 'var(--success)' : 'var(--primary)'}; border-radius:12px; padding:14px;">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
                      <div>
                        <div style="font-size:15px; font-weight:700; color:var(--text-main); display:flex; align-items:center; gap:8px;">
                          <span>👤 ${escapeHtml(p.customerName)}</span>
                          <span class="badge ${isCompleted ? 'bg-success-lt c-success' : 'bg-primary-lt c-primary'}" style="font-size:11px;">
                            ${isCompleted ? _txt("✓ Completed", "✓ সম্পূর্ণ পরিশোধিত") : `${paidCount}/${schedule.length} ${_txt("Paid", "কিস্তি পরিশোধিত")}`}
                          </span>
                        </div>
                        <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
                          📞 ${escapeHtml(p.customerPhone || "-")}${p.customerNid ? ` • 🪪 ${escapeHtml(p.customerNid)}` : ""}${p.guarantor?.name ? ` • 🛡️ ${isBn ? "জামিনদার:" : "Guarantor:"} <strong>${escapeHtml(p.guarantor.name)}</strong> (${escapeHtml(p.guarantor.phone || "-")})` : ""} • 🧾 ${_txt("Invoice:", "চালান:")} <strong>#${escapeHtml(p.invoiceNo || p.id)}</strong> • 🗓️ ${formatDate(p.createdAt)}
                        </div>
                      </div>
                      <div style="text-align:right;">
                        <div style="font-size:11.5px; color:var(--text-muted);">${_txt("Remaining EMI Due:", "অবশিষ্ট কিস্তি পাওনা:")}</div>
                        <div style="font-size:17px; font-weight:700; color:${isCompleted ? 'var(--success)' : 'var(--danger)'}; font-family:monospace;">${formatMoney(rem)}</div>
                        <div style="display:flex; gap:5px; justify-content:flex-end; margin-top:4px; flex-wrap:wrap;">
                          <button type="button" class="btn btn-xs btn-outline" onclick="App.openEmiSchedulePrintPreview('${p.id}')">🖨️ ${_txt("Schedule Card", "কিস্তি কার্ড")}</button>
                          ${!isCompleted ? `<button type="button" class="btn btn-xs btn-outline" style="color:#25D366; border-color:#25D366;" onclick="App.sendEmiWhatsAppReminder('${p.id}')">💬 ${_txt("Reminder", "তাগাদা")}</button>` : ""}
                        </div>
                      </div>
                    </div>

                    <div class="table-container" style="margin-top:6px;">
                      <table style="font-size:12px;">
                        <thead>
                          <tr>
                            <th>#${_txt("Inst.", "কিস্তি")}</th>
                            <th>${_txt("Due Date", "পরিশোধের তারিখ")}</th>
                            <th style="text-align:right;">${_txt("Amount", "কিস্তির টাকা")}</th>
                            <th style="text-align:right;">${_txt("Paid", "জমা")}</th>
                            <th>${_txt("Status", "স্ট্যাটাস")}</th>
                            <th style="text-align:right;">${_txt("Action", "অ্যাকশন")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${schedule.map((inst, idx) => {
                            const instPaid = inst.status === "Paid";
                            const isOverdue = !instPaid && inst.dueDate < todayStr;
                            return `
                              <tr>
                                <td style="font-weight:700;">#${inst.installmentNo || (idx + 1)}</td>
                                <td style="color:${isOverdue ? 'var(--danger)' : 'var(--text-main)'}; font-weight:${isOverdue ? '800' : '500'};">
                                  ${formatDate(inst.dueDate)} ${isOverdue ? `<span class="badge bg-danger-lt c-danger" style="font-size:11px;">${_txt("Overdue", "মেয়াদোত্তীর্ণ")}</span>` : ''}
                                  ${inst.rescheduled ? `<span class="badge bg-warning-lt c-warning" style="font-size:11px;" title="${escapeHtml(inst.rescheduleNote || '')}">🔄 ${_txt("Rescheduled", "পরিবর্তিত")}</span>` : ''}
                                </td>
                                <td style="text-align:right; font-family:monospace; font-weight:700;">${formatMoney(inst.amount)}</td>
                                <td style="text-align:right; font-family:monospace; color:var(--success); font-weight:700;">${formatMoney(inst.paidAmount || 0)}</td>
                                <td>
                                  <span class="badge ${instPaid ? 'bg-success-lt c-success' : (isOverdue ? 'bg-danger-lt c-danger' : 'bg-warning-lt c-warning')}" style="font-size:10.5px;">
                                    ${instPaid ? _txt("Paid", "পরিশোধিত") : _txt("Pending", "বাকি")}
                                  </span>
                                </td>
                                <td style="text-align:right;">
                                  <div style="display:inline-flex; gap:4px; align-items:center; justify-content:flex-end;">
                                    ${instPaid ? `
                                      <span style="font-size:11px; color:var(--text-muted); margin-right:2px;">${inst.paidAt ? formatDate(inst.paidAt) : '✓'}</span>
                                      <button type="button" class="btn btn-xs btn-outline" onclick="App.openEmiPaymentReceiptPreview('${p.id}', ${idx})" title="${isBn ? 'রসিদ প্রিন্ট' : 'Print EMI Receipt'}">🧾</button>
                                      <button type="button" class="btn btn-xs btn-outline" style="color:var(--danger);" onclick="App.reverseEmiInstallmentPayment('${p.id}', ${idx})" title="${isBn ? 'ভুল কিস্তি জমা বাতিল ও রিভার্স করুন' : 'Reverse / Cancel EMI collection'}">↩️</button>
                                    ` : `
                                      <button type="button" class="btn btn-xs btn-outline" style="font-size:11px;" onclick="App.openRescheduleEmiModal('${p.id}', ${idx})" title="${isBn ? 'কিস্তির তারিখ পরিবর্তন / রিশিডিউল' : 'Reschedule due date'}">
                                        📅 ${isBn ? "তারিখ বদল" : "Reschedule"}
                                      </button>
                                      <button type="button" class="btn btn-xs btn-primary" onclick="App.openCollectEmiInstallmentModal('${p.id}', ${idx})">
                                        💵 ${_txt("Collect", "কিস্তি আদায়")}
                                      </button>
                                    `}
                                  </div>
                                </td>
                              </tr>
                            `;
                          }).join("")}
                        </tbody>
                      </table>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
            <div style="margin-top:12px;">${emiPaginationHtml}</div>
          `}
        </div>
      `);
    };

    window.App.openCreateEmiModal = async function() {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const customers = (await dbGetAll("customers")).filter(c => c.id !== "walk-in-customer" && c.id !== "c_default");
      const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">📅 ${isBn ? "নতুন কিস্তি (EMI) খাতা তৈরি" : "Create New EMI Plan"}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="max-width:680px;">
          <form onsubmit="event.preventDefault(); App.saveManualEmiPlan();">
            <div class="form-group">
              <label class="form-label">${isBn ? "কাস্টমার নির্বাচন করুন *:" : "Select Customer *:"}</label>
              <select id="manualEmiCustId" class="form-control" required onchange="const opt=this.options[this.selectedIndex]; if(opt && opt.dataset.due) { document.getElementById('manualEmiBaseAmount').value = opt.dataset.due; App.recalcManualEmiTotal(); }">
                <option value="">${isBn ? "-- কাস্টমার নির্বাচন করুন --" : "-- Select Customer --"}</option>
                ${customers.map(c => `<option value="${c.id}" data-due="${parseFloat(c.dueBalance) || 0}">${escapeHtml(c.name)} (${escapeHtml(c.phone || '-')}) - বকেয়া: ${formatMoney(c.dueBalance || 0)}</option>`).join("")}
              </select>
            </div>

            <!-- মূল বকেয়া এবং মুনাফা / সার্ভিস চার্জ যোগ -->
            <div class="grid-3">
              <div class="form-group">
                <label class="form-label">${isBn ? "মূল বকেয়া/পণ্যমূল্য (৳) *:" : "Base Principal (৳) *:"}</label>
                <input type="number" step="any" min="1" id="manualEmiBaseAmount" class="form-control" required placeholder="e.g. 15000" oninput="App.recalcManualEmiTotal()" />
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "মুনাফা/চার্জের ধরন:" : "Profit / Charge Type:"}</label>
                <select id="manualEmiProfitType" class="form-control" onchange="App.recalcManualEmiTotal()">
                  <option value="none">${isBn ? "কোনো প্রফিট নেই (0%)" : "No Profit (0%)"}</option>
                  <option value="percentage">${isBn ? "শতকরা হার (% Profit)" : "Percentage (%)"}</option>
                  <option value="fixed">${isBn ? "এককালীন টাকা (৳ Fixed)" : "Fixed Amount (৳)"}</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "মুনাফা/চার্জের পরিমাণ:" : "Profit / Fee Value:"}</label>
                <input type="number" step="any" min="0" id="manualEmiProfitVal" class="form-control" value="0" placeholder="e.g. 5 or 500" oninput="App.recalcManualEmiTotal()" />
              </div>
            </div>

            <!-- মোট কিস্তির অর্থ ডিসপ্লে স্ট্রিপ -->
            <div style="background:var(--bg-surface-alt); padding:10px 14px; border-radius:8px; border:1px solid var(--border-color); margin-bottom:12px; display:flex; justify-content:space-between; align-items:center;">
              <div>
                <div style="font-size:11.5px; color:var(--text-muted);">${isBn ? "হিসাবকৃত সর্বমোট কিস্তি অর্থ (মূল + মুনাফা):" : "Total EMI Amount (Base + Profit):"}</div>
                <div style="font-size:12px; font-weight:700;" id="manualEmiBreakdownTxt">মূল: ৳০ + প্রফিট: ৳০</div>
              </div>
              <div id="manualEmiTotalDisplay" style="font-size:20px; font-weight:700; color:var(--primary); font-family:monospace;">৳০</div>
            </div>

            <div class="grid-3">
              <div class="form-group">
                <label class="form-label">${isBn ? "মোট কিস্তির সংখ্যা *:" : "Installments Count *:"}</label>
                <input type="number" min="1" max="60" id="manualEmiCount" class="form-control" value="3" required oninput="App.recalcManualEmiTotal()" />
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "কিস্তির ধরন:" : "Frequency:"}</label>
                <select id="manualEmiFreq" class="form-control">
                  <option value="monthly">${isBn ? "মাসিক কিস্তি (Monthly)" : "Monthly"}</option>
                  <option value="weekly">${isBn ? "সাপ্তাহিক কিস্তি (Weekly)" : "Weekly"}</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "প্রথম কিস্তির তারিখ *:" : "First Due Date *:"}</label>
                <input type="date" id="manualEmiStart" class="form-control" value="${nextMonth}" required />
              </div>
            </div>

            <!-- জামিনদার ও এনআইডি তথ্য সেকশন (Guarantor & NID) -->
            <div style="border:1px dashed var(--border-color); border-radius:8px; padding:12px; margin-bottom:12px; background:var(--bg-surface);">
              <div style="font-size:13px; font-weight:700; margin-bottom:8px; color:var(--text-main); display:flex; align-items:center; gap:6px;">
                <span>🛡️</span>
                <span>${isBn ? "জামিনদার (Guarantor) ও এনআইডি তথ্য (ঐচ্ছিক কিন্তু সুপারিশকৃত)" : "Guarantor & Customer NID Info (Optional)"}</span>
              </div>
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "গ্রাহকের এনআইডি / জন্মনিবন্ধন:" : "Customer NID / Reg No:"}</label>
                  <input type="text" id="manualEmiCustNid" class="form-control" placeholder="10/17 digit NID" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "গ্রাহকের বিকল্প ফোন নম্বর:" : "Customer Alt Phone:"}</label>
                  <input type="text" id="manualEmiCustAltPhone" class="form-control" placeholder="01XXXXXXXXX" />
                </div>
              </div>
              <div class="grid-3" style="margin-top:6px;">
                <div class="form-group">
                  <label class="form-label">${isBn ? "জামিনদারের নাম:" : "Guarantor Name:"}</label>
                  <input type="text" id="manualEmiGuarName" class="form-control" placeholder="${isBn ? 'নাম লিখুন' : 'Full name'}" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "জামিনদারের ফোন:" : "Guarantor Phone:"}</label>
                  <input type="text" id="manualEmiGuarPhone" class="form-control" placeholder="01XXXXXXXXX" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "সম্পর্ক:" : "Relation:"}</label>
                  <input type="text" id="manualEmiGuarRelation" class="form-control" placeholder="${isBn ? 'যেমন: ভাই / বন্ধু / পিতা' : 'e.g. Brother / Friend'}" />
                </div>
              </div>
              <div class="grid-2" style="margin-top:6px;">
                <div class="form-group">
                  <label class="form-label">${isBn ? "জামিনদারের এনআইডি:" : "Guarantor NID:"}</label>
                  <input type="text" id="manualEmiGuarNid" class="form-control" placeholder="NID Number" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "জামিনদারের ঠিকানা:" : "Guarantor Address:"}</label>
                  <input type="text" id="manualEmiGuarAddress" class="form-control" placeholder="${isBn ? 'গ্রাম, থানা, জেলা' : 'Village, City'}" />
                </div>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">${isBn ? "রেফারেন্স চালান নং / পণ্যের বিবরণ:" : "Invoice Ref / Product Description:"}</label>
              <input type="text" id="manualEmiNotes" class="form-control" placeholder="${isBn ? 'যেমন: ওয়ালটন ফ্রিজ কিস্তি বা ইনভয়েস #INV-1002' : 'e.g. Walton Fridge EMI / Invoice #1002'}" />
            </div>
            <button type="submit" class="btn btn-primary btn-block" style="margin-top:14px; font-weight:700;">💾 ${isBn ? "কিস্তি প্ল্যান সংরক্ষণ করুন" : "Save EMI Plan"}</button>
          </form>
        </div>
      `;
      this.openModal(html);
    };

    // Recalculate EMI Total including Base + Profit/Service Charge
    window.App.recalcManualEmiTotal = function() {
      const base = parseFloat(document.getElementById("manualEmiBaseAmount")?.value) || 0;
      const profitType = document.getElementById("manualEmiProfitType")?.value || "none";
      const profitVal = parseFloat(document.getElementById("manualEmiProfitVal")?.value) || 0;
      const count = Math.max(1, parseInt(document.getElementById("manualEmiCount")?.value) || 1);
      let profitAmt = 0;
      if (profitType === "percentage") {
        profitAmt = roundMoney((base * profitVal) / 100);
      } else if (profitType === "fixed") {
        profitAmt = roundMoney(profitVal);
      }
      const total = roundMoney(base + profitAmt);
      const perInst = roundMoney(total / count);

      const totalDisp = document.getElementById("manualEmiTotalDisplay");
      const breakdownDisp = document.getElementById("manualEmiBreakdownTxt");
      if (totalDisp) totalDisp.textContent = formatMoney(total);
      if (breakdownDisp) {
        breakdownDisp.innerHTML = `মূল: ${formatMoney(base)} + মুনাফা/চার্জ: ${formatMoney(profitAmt)} • প্রতি কিস্তি: <strong>${formatMoney(perInst)}</strong> (${count}টি)`;
      }
      return { base, profitType, profitVal, profitAmt, total, perInst };
    };

    window.App.saveManualEmiPlan = async function() {
      const custId = document.getElementById("manualEmiCustId")?.value;
      const base = roundMoney(parseFloat(document.getElementById("manualEmiBaseAmount")?.value) || 0);
      const profitType = document.getElementById("manualEmiProfitType")?.value || "none";
      const profitVal = parseFloat(document.getElementById("manualEmiProfitVal")?.value) || 0;
      let profitAmt = 0;
      if (profitType === "percentage") profitAmt = roundMoney((base * profitVal) / 100);
      else if (profitType === "fixed") profitAmt = roundMoney(profitVal);
      const principal = roundMoney(base + profitAmt);

      const count = Math.max(1, parseInt(document.getElementById("manualEmiCount")?.value) || 3);
      const freq = document.getElementById("manualEmiFreq")?.value || "monthly";
      const startDateStr = document.getElementById("manualEmiStart")?.value || new Date().toISOString().slice(0, 10);
      const custNid = (document.getElementById("manualEmiCustNid")?.value || "").trim();
      const custAltPhone = (document.getElementById("manualEmiCustAltPhone")?.value || "").trim();
      const guarName = (document.getElementById("manualEmiGuarName")?.value || "").trim();
      const guarPhone = (document.getElementById("manualEmiGuarPhone")?.value || "").trim();
      const guarRelation = (document.getElementById("manualEmiGuarRelation")?.value || "").trim();
      const guarNid = (document.getElementById("manualEmiGuarNid")?.value || "").trim();
      const guarAddress = (document.getElementById("manualEmiGuarAddress")?.value || "").trim();
      const notes = (document.getElementById("manualEmiNotes")?.value || "").trim();

      if (!custId || principal <= 0) return;
      const cust = await dbGet("customers", custId);
      if (!cust) return;

      const perInst = roundMoney(principal / count);
      const schedule = [];
      for (let i = 0; i < count; i++) {
        const d = new Date(startDateStr);
        if (freq === "weekly") d.setDate(d.getDate() + i * 7);
        else d.setMonth(d.getMonth() + i);
        const instAmt = (i === count - 1) ? roundMoney(principal - perInst * (count - 1)) : perInst;
        schedule.push({
          installmentNo: i + 1,
          dueDate: d.toISOString().slice(0, 10),
          amount: instAmt,
          paidAmount: 0,
          status: "Pending",
          paidAt: null
        });
      }

      const nowIso = new Date().toISOString();
      await dbPut("emiPlans", {
        id: "EMI-" + Date.now(),
        invoiceNo: notes || "MANUAL-EMI",
        customerId: cust.id,
        customerName: cust.name,
        customerPhone: cust.phone || "",
        customerAltPhone: custAltPhone,
        customerNid: custNid,
        baseAmount: base,
        profitType,
        profitVal,
        profitAmount: profitAmt,
        totalInvoiceAmount: principal,
        downPayment: 0,
        totalEmiPrincipal: principal,
        remainingBalance: principal,
        installmentsCount: count,
        frequency: freq,
        guarantor: {
          name: guarName,
          phone: guarPhone,
          relation: guarRelation,
          nid: guarNid,
          address: guarAddress
        },
        schedule,
        status: "Active",
        notes,
        createdAt: nowIso,
        updatedAt: nowIso
      });

      this.closeModal();
      showToast(_txt("EMI Plan created successfully", "নতুন কিস্তি খাতা সফলভাবে তৈরি হয়েছে"), "success");
      if (this.currentView === "emi_ledger") this.renderEmiLedgerView(document.getElementById("viewContainer"));
      if (this.currentView === "due") {
        this.dueTab = "emi_ledger";
        renderDueManagement(document.getElementById("viewContainer"));
      }
    };

    window.App.openCollectEmiInstallmentModal = async function(planId, instIndex) {
      const plan = await dbGet("emiPlans", planId);
      if (!plan || !plan.schedule || !plan.schedule[instIndex]) return;
      const inst = plan.schedule[instIndex];
      const bankAccounts = (await dbGetAll("bankAccounts")) || [];
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const dueAmt = roundMoney((parseFloat(inst.amount) || 0) - (parseFloat(inst.paidAmount) || 0));
      const maxRem = roundMoney(parseFloat(plan.remainingBalance) || dueAmt);
      const todayStr = new Date().toISOString().slice(0, 10);
      const isOverdue = inst.dueDate && inst.dueDate < todayStr;

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">💵 ${isBn ? `কিস্তি আদায় (#${inst.installmentNo})` : `Collect EMI Installment (#${inst.installmentNo})`}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color); margin-bottom:12px; font-size:12.5px;">
            <div><strong>${isBn ? "কাস্টমার:" : "Customer:"}</strong> ${escapeHtml(plan.customerName)} (${escapeHtml(plan.customerPhone || "-")})</div>
            <div><strong>${isBn ? "এই কিস্তির তারিখ:" : "Due Date:"}</strong> ${formatDate(inst.dueDate)} • <strong>${isBn ? "এই কিস্তির বকেয়া:" : "Installment Due:"}</strong> <span style="color:var(--primary); font-weight:700;">${formatMoney(dueAmt)}</span></div>
            <div><strong>${isBn ? "মোট অবশিষ্ট কিস্তি পাওনা:" : "Total Remaining EMI:"}</strong> <span style="color:var(--danger); font-weight:700;">${formatMoney(maxRem)}</span> ${isBn ? "(চাইলে একসাথে একাধিক কিস্তি বা আংশিক জমা নিতে পারবেন)" : "(Partial or multiple installments allowed)"}</div>
          </div>
          <form onsubmit="event.preventDefault(); App.submitCollectEmiInstallment('${plan.id}', ${instIndex});">
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label">${isBn ? "কিস্তি বাবদ জমা টাকা (৳) *:" : "Collected Principal (৳) *:"}</label>
                <input type="number" step="any" min="1" max="${maxRem}" id="emiCollectAmt" class="form-control" value="${dueAmt}" required style="font-size:16px; font-weight:700;" />
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "বিলম্ব ফি / জরিমানা (৳ ঐচ্ছিক):" : "Late Fee / Fine (৳ Optional):"}</label>
                <input type="number" step="any" min="0" id="emiLateFeeAmt" class="form-control" value="0" placeholder="0" style="${isOverdue ? 'border-color:var(--warning);' : ''}" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">${isBn ? "পেমেন্ট মাধ্যম:" : "Payment Method:"}</label>
              <select id="emiCollectMethod" class="form-control" onchange="const g = document.getElementById('emiCollectBankGroup'); if (g) g.style.display = this.value === 'Cash' ? 'none' : 'block';">
                <option value="Cash">💵 Cash (ক্যাশ টাকা)</option>
                <option value="MFS">📱 মোবাইল ব্যাংকিং (MFS: বিকাশ/নগদ/রকেট)</option>
                <option value="Bank">🏦 Bank (ব্যাংক)</option>
              </select>
            </div>
            <div class="form-group" id="emiCollectBankGroup" style="display:none;">
              <label class="form-label">${isBn ? "জমাযোগ্য ব্যাংক / এমএফএস অ্যাকাউন্ট:" : "Deposit Account:"}</label>
              <select id="emiCollectBankAccId" class="form-control">
                ${bankAccounts.map(b => `<option value="${b.id}">${escapeHtml(b.bankName)} (${escapeHtml(b.accountNumber || '')}) - ব্যালেন্স: ${formatMoney(b.currentBalance || 0)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">${isBn ? "মন্তব্য (ঐচ্ছিক):" : "Notes (Optional):"}</label>
              <input type="text" id="emiCollectNotes" class="form-control" placeholder="${isBn ? 'রসিদ নং বা মন্তব্য' : 'Receipt notes'}" />
            </div>
            <div style="display:flex; align-items:center; gap:6px; margin-top:6px;">
              <input type="checkbox" id="emiPrintReceiptChk" checked style="width:16px; height:16px;" />
              <label for="emiPrintReceiptChk" style="font-size:12px; font-weight:700; cursor:pointer;">🖨️ ${isBn ? "কিস্তি জমার মানি রিসিট প্রিন্ট প্রিভিউ দেখান" : "Show EMI Money Receipt Print Preview"}</label>
            </div>
            <button type="submit" class="btn btn-primary btn-block" style="margin-top:14px; font-weight:700;">✅ ${isBn ? "কিস্তি জমা ও মূল বকেয়া সমন্বয় করুন" : "Confirm Installment Collection"}</button>
          </form>
        </div>
      `;
      this.openModal(html);
    };

    window.App.submitCollectEmiInstallment = async function(planId, instIndex) {
      const plan = await dbGet("emiPlans", planId);
      if (!plan || !plan.schedule || !plan.schedule[instIndex]) return;
      const amt = roundMoney(parseFloat(document.getElementById("emiCollectAmt")?.value) || 0);
      const lateFee = roundMoney(parseFloat(document.getElementById("emiLateFeeAmt")?.value) || 0);
      const method = document.getElementById("emiCollectMethod")?.value || "Cash";
      const bankAccId = document.getElementById("emiCollectBankAccId")?.value;
      const notes = (document.getElementById("emiCollectNotes")?.value || "").trim();
      const shouldPrint = !!document.getElementById("emiPrintReceiptChk")?.checked;
      if (amt <= 0) return;

      const nowIso = new Date().toISOString();
      // Distribute collected amount across target installment and subsequent pending installments if > single installment due
      let remainingToApply = amt;
      for (let i = instIndex; i < plan.schedule.length && remainingToApply > 0; i++) {
        const row = plan.schedule[i];
        if (row.status === "Paid") continue;
        const rowDue = Math.max(0, roundMoney((parseFloat(row.amount) || 0) - (parseFloat(row.paidAmount) || 0)));
        const applyHere = Math.min(remainingToApply, rowDue);
        if (applyHere > 0) {
          row.paidAmount = roundMoney((parseFloat(row.paidAmount) || 0) + applyHere);
          row.paidAt = nowIso;
          row.paymentMethod = method;
          if (lateFee > 0 && i === instIndex) row.lateFeePaid = roundMoney((parseFloat(row.lateFeePaid) || 0) + lateFee);
          if (row.paidAmount >= roundMoney(parseFloat(row.amount) || 0)) {
            row.status = "Paid";
          }
          remainingToApply = roundMoney(remainingToApply - applyHere);
        }
      }
      // If still remaining (e.g., earlier pending installments exist), apply to any earlier pending installments
      for (let i = 0; i < instIndex && remainingToApply > 0; i++) {
        const row = plan.schedule[i];
        if (row.status === "Paid") continue;
        const rowDue = Math.max(0, roundMoney((parseFloat(row.amount) || 0) - (parseFloat(row.paidAmount) || 0)));
        const applyHere = Math.min(remainingToApply, rowDue);
        if (applyHere > 0) {
          row.paidAmount = roundMoney((parseFloat(row.paidAmount) || 0) + applyHere);
          row.paidAt = nowIso;
          row.paymentMethod = method;
          if (row.paidAmount >= roundMoney(parseFloat(row.amount) || 0)) {
            row.status = "Paid";
          }
          remainingToApply = roundMoney(remainingToApply - applyHere);
        }
      }

      plan.remainingBalance = Math.max(0, roundMoney((parseFloat(plan.remainingBalance) || 0) - amt));
      if (plan.remainingBalance <= 0 || plan.schedule.every(s => s.status === "Paid")) {
        plan.status = "Completed";
      }
      plan.updatedAt = nowIso;
      await dbPut("emiPlans", plan);

      // Record late fee into income store if any
      if (lateFee > 0) {
        await dbPut("income", {
          id: "INC-EMIFEE-" + Date.now(),
          category: "EMI Late Fee / Service Charge",
          title: `কিস্তি বিলম্ব ফি: ${plan.customerName} (#${plan.invoiceNo})`,
          amount: lateFee,
          paymentMethod: method,
          notes: `EMI Plan ${plan.id} Installment #${instIndex + 1}`,
          date: nowIso.slice(0, 10),
          createdAt: nowIso
        });
      }

      // Sync with Bank / MFS account if method is digital
      if (method !== "Cash" && bankAccId) {
        const account = await dbGet("bankAccounts", bankAccId);
        if (account) {
          const totalDeposit = amt + (lateFee > 0 ? lateFee : 0);
          account.currentBalance = roundMoney((parseFloat(account.currentBalance) || 0) + totalDeposit);
          account.updatedAt = nowIso;
          await dbPut("bankAccounts", account);

          await dbPut("bankTransactions", {
            id: "BT-EMI-" + Date.now(),
            accountId: account.id,
            bankName: account.bankName,
            type: "Deposit",
            amount: totalDeposit,
            source: `EMI Installment #${instIndex + 1}: ${plan.customerName}`,
            refNo: plan.invoiceNo || plan.id,
            date: nowIso,
            description: `EMI installment collection for invoice #${plan.invoiceNo}`,
            runningBalance: account.currentBalance,
            createdAt: nowIso
          });
        }
      }

      // Sync with Customer Due Balance & customerPayments store
      if (plan.customerId) {
        const cust = await dbGet("customers", plan.customerId);
        if (cust) {
          const prevDue = parseFloat(cust.dueBalance) || 0;
          const newDue = Math.max(0, roundMoney(prevDue - amt));
          cust.dueBalance = newDue;
          cust.updatedAt = nowIso;
          await dbPut("customers", cust);

          await dbPut("customerPayments", {
            id: "CPAY-EMI-" + Date.now(),
            customerId: cust.id,
            customerName: cust.name,
            amount: amt,
            paymentMethod: method,
            previousDue: prevDue,
            newDue: newDue,
            notes: `EMI Installment #${instIndex + 1} (${plan.invoiceNo})${lateFee > 0 ? ` + Late Fee: ${lateFee}` : ''} ${notes}`,
            date: nowIso,
            createdAt: nowIso
          });
        }
      }

      // Sync underlying invoice's paidAmount & dueAmount
      if (plan.invoiceNo && plan.invoiceNo !== "MANUAL-EMI") {
        const inv = await dbGet("invoices", plan.invoiceNo) || (await dbGetAll("invoices")).find(i => i.invoiceNo === plan.invoiceNo);
        if (inv) {
          inv.paidAmount = roundMoney((parseFloat(inv.paidAmount) || 0) + amt);
          inv.dueAmount = Math.max(0, roundMoney((parseFloat(inv.dueAmount) || 0) - amt));
          inv.updatedAt = nowIso;
          await dbPut("invoices", inv);
          await dbPut("sales", inv);
        }
      }

      this.closeModal();
      showToast(_txt("Installment collected & customer ledger updated", "কিস্তি সফলভাবে আদায় ও কাস্টমার খতিয়ানে সমন্বয় হয়েছে"), "success");
      if (this.currentView === "emi_ledger") this.renderEmiLedgerView(document.getElementById("viewContainer"));
      if (this.currentView === "due") renderDueManagement(document.getElementById("viewContainer"));
      if (shouldPrint) {
        this.openEmiPaymentReceiptPreview(plan.id, instIndex, amt, lateFee, method);
      }
    };

    // Reschedule EMI Installment Due Date Modal
    window.App.openRescheduleEmiModal = async function(planId, instIndex) {
      const plan = await dbGet("emiPlans", planId);
      if (!plan || !plan.schedule || !plan.schedule[instIndex]) return;
      const inst = plan.schedule[instIndex];
      const isBn = ((window.App?.currentLang || "en") === "bn");

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">🔄 ${isBn ? `কিস্তির তারিখ রিশিডিউল (#${inst.installmentNo})` : `Reschedule Installment (#${inst.installmentNo})`}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body" style="max-width:460px;">
          <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color); margin-bottom:12px; font-size:12.5px;">
            <div><strong>${isBn ? "কাস্টমার:" : "Customer:"}</strong> ${escapeHtml(plan.customerName)}</div>
            <div><strong>${isBn ? "বর্তমান কিস্তির পরিমাণ:" : "Installment Amount:"}</strong> <span style="color:var(--primary); font-weight:700;">${formatMoney(inst.amount)}</span></div>
            <div><strong>${isBn ? "বর্তমান পরিশোধের তারিখ:" : "Current Due Date:"}</strong> ${formatDate(inst.dueDate)}</div>
          </div>
          <form onsubmit="event.preventDefault(); App.submitRescheduleEmi('${plan.id}', ${instIndex});">
            <div class="form-group">
              <label class="form-label">${isBn ? "নতুন পরিশোধের তারিখ *:" : "New Due Date *:"}</label>
              <input type="date" id="reschedNewDate" class="form-control" value="${inst.dueDate}" required style="font-weight:700;" />
            </div>
            <div class="form-group">
              <label class="form-label">${isBn ? "রিশিডিউলের কারণ / মন্তব্য:" : "Reason / Notes:"}</label>
              <input type="text" id="reschedReason" class="form-control" placeholder="${isBn ? 'যেমন: কাস্টমারের অনুরোধে সময় বৃদ্ধি' : 'e.g. Customer request'}" />
            </div>
            <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:12px;">
              💡 ${isBn ? "তারিখ পরিবর্তন করলে কিস্তি শিডিউল কার্ড এবং অ্যালার্ট স্বয়ংক্রিয়ভাবে আপডেট হবে।" : "Updating due date will update schedule cards and alerts automatically."}
            </div>
            <button type="submit" class="btn btn-primary btn-block" style="font-weight:700;">
              ✅ ${isBn ? "তারিখ পরিবর্তন নিশ্চিত করুন" : "Confirm Reschedule"}
            </button>
          </form>
        </div>
      `;
      this.openModal(html);
    };

    window.App.submitRescheduleEmi = async function(planId, instIndex) {
      const plan = await dbGet("emiPlans", planId);
      if (!plan || !plan.schedule || !plan.schedule[instIndex]) return;
      const newDate = document.getElementById("reschedNewDate")?.value;
      const reason = (document.getElementById("reschedReason")?.value || "").trim();
      if (!newDate) return;

      const inst = plan.schedule[instIndex];
      inst.dueDate = newDate;
      inst.rescheduled = true;
      inst.rescheduleNote = reason || "Date adjusted";
      plan.updatedAt = new Date().toISOString();

      await dbPut("emiPlans", plan);
      this.closeModal();
      showToast(_txt("Installment date rescheduled", "কিস্তির পরিশোধের তারিখ সফলভাবে পরিবর্তন হয়েছে"), "success");
      if (this.currentView === "emi_ledger") this.renderEmiLedgerView(document.getElementById("viewContainer"));
      if (this.currentView === "due") renderDueManagement(document.getElementById("viewContainer"));
    };

    // Reverse / Cancel an already paid EMI installment collection
    window.App.reverseEmiInstallmentPayment = async function(planId, instIndex) {
      const plan = await dbGet("emiPlans", planId);
      if (!plan || !plan.schedule || !plan.schedule[instIndex]) return;
      const inst = plan.schedule[instIndex];
      const paidAmt = parseFloat(inst.paidAmount) || 0;
      if (paidAmt <= 0) return;

      const isBn = ((window.App?.currentLang || "en") === "bn");
      const okRev = await App.confirmAction({
        title: isBn ? "কিস্তি আদায় বাতিল ও রিভার্স নিশ্চিতকরণ" : "Confirm EMI Installment Reversal",
        message: isBn
          ? `আপনি কি নিশ্চিত যে কিস্তি #${inst.installmentNo}-এর ${formatMoney(paidAmt)} টাকা আদায় বাতিল ও রিভার্স করতে চান?`
          : `Are you sure you want to reverse payment of ${formatMoney(paidAmt)} for installment #${inst.installmentNo}?`,
        details: isBn
          ? "এটি কাস্টমারের বকেয়া ও ক্যাশ/ব্যাংক খাতায় পূর্বের মতো সমন্বয় করবে।"
          : "This will restore the customer due balance and reverse the cash/bank entry.",
        confirmText: isBn ? "↩️ হ্যাঁ, রিভার্স করুন" : "↩️ Reverse Payment",
        cancelText: isBn ? "বাতিল" : "Cancel",
        danger: true,
        icon: "↩️"
      });
      if (!okRev) return;

      const nowIso = new Date().toISOString();
      const lateFee = parseFloat(inst.lateFeePaid) || 0;

      // 1. Restore installment status to Pending
      inst.paidAmount = 0;
      inst.status = "Pending";
      inst.paidAt = null;
      inst.lateFeePaid = 0;

      // 2. Increase remaining balance on EMI plan
      plan.remainingBalance = roundMoney((parseFloat(plan.remainingBalance) || 0) + paidAmt);
      plan.status = "Active";
      plan.updatedAt = nowIso;
      await dbPut("emiPlans", plan);

      // 3. Restore customer due balance
      if (plan.customerId) {
        const cust = await dbGet("customers", plan.customerId);
        if (cust) {
          cust.dueBalance = roundMoney((parseFloat(cust.dueBalance) || 0) + paidAmt);
          cust.updatedAt = nowIso;
          await dbPut("customers", cust);

          await dbPut("customerPayments", {
            id: "CPAY-REV-" + Date.now(),
            customerId: cust.id,
            customerName: cust.name,
            amount: -paidAmt,
            paymentMethod: inst.paymentMethod || "Cash",
            previousDue: roundMoney(cust.dueBalance - paidAmt),
            newDue: cust.dueBalance,
            notes: `REVERSAL: EMI Installment #${instIndex + 1} (${plan.invoiceNo}) payment cancelled`,
            date: nowIso,
            createdAt: nowIso
          });
        }
      }

      // 4. Restore invoice due amount if attached
      if (plan.invoiceNo && plan.invoiceNo !== "MANUAL-EMI") {
        const inv = await dbGet("invoices", plan.invoiceNo) || (await dbGetAll("invoices")).find(i => i.invoiceNo === plan.invoiceNo);
        if (inv) {
          inv.paidAmount = Math.max(0, roundMoney((parseFloat(inv.paidAmount) || 0) - paidAmt));
          inv.dueAmount = roundMoney((parseFloat(inv.dueAmount) || 0) + paidAmt);
          inv.updatedAt = nowIso;
          await dbPut("invoices", inv);
          await dbPut("sales", inv);
        }
      }

      showToast(_txt("Installment payment reversed successfully", "কিস্তি জমা বাতিল ও বকেয়া খাতা সফলভাবে রিভার্স হয়েছে"), "info");
      if (this.currentView === "emi_ledger") this.renderEmiLedgerView(document.getElementById("viewContainer"));
      if (this.currentView === "due") renderDueManagement(document.getElementById("viewContainer"));
    };

    window.App.openEmiPaymentReceiptPreview = async function(planId, instIndex, customPaidAmt = null, lateFeeAmt = 0, payMethod = "Cash") {
      const p = await dbGet("emiPlans", planId);
      if (!p) return;
      const inst = (p.schedule && p.schedule[instIndex]) ? p.schedule[instIndex] : { installmentNo: instIndex + 1, paidAmount: customPaidAmt || 0, paidAt: new Date().toISOString() };
      const paidVal = customPaidAmt !== null ? customPaidAmt : (parseFloat(inst.paidAmount) || 0);
      const feeVal = lateFeeAmt || (parseFloat(inst.lateFeePaid) || 0);
      const shopName = this.settings?.shopName || "মেসার্স জেনারেল স্টোর";
      const shopPhone = this.settings?.shopPhone || "";

      this.openPrintPreviewModal({
        title: _txt("EMI Installment Payment Receipt", "কিস্তি জমার মানি রিসিট"),
        docTitle: `EMI_Receipt_${p.id}_${inst.installmentNo}`,
        defaultFormat: "thermal-80",
        renderHtml: (format, opts = {}) => {
          const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
          return `
          <div style="font-family:system-ui, sans-serif; padding:12px; color:#000;">
            <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:8px; margin-bottom:10px;">
              <h2 style="margin:0; font-size:18px; font-weight:700;">${escapeHtml(shopName)}</h2>
              <div style="font-size:11.5px;">${escapeHtml(shopPhone)}</div>
              <div style="display:inline-block; background:#000; color:#fff; padding:2px 10px; border-radius:4px; font-size:11px; font-weight:700; margin-top:4px;">${isBn ? "কিস্তি জমার রসিদ" : "EMI MONEY RECEIPT"}</div>
            </div>
            <div style="font-size:12px; line-height:1.6;">
              <div><strong>${isBn ? "গ্রাহকের নাম:" : "Customer Name:"}</strong> ${escapeHtml(p.customerName)} (${escapeHtml(p.customerPhone || "-")})</div>
              <div><strong>${isBn ? "চালান / খাতা নং:" : "Invoice / Plan No:"}</strong> #${escapeHtml(p.invoiceNo)}</div>
              <div><strong>${isBn ? "কিস্তি নং:" : "Installment No:"}</strong> #${inst.installmentNo} | <strong>${isBn ? "তারিখ:" : "Date:"}</strong> ${formatDate(inst.paidAt || new Date())}</div>
              <div><strong>${isBn ? "পেমেন্ট মাধ্যম:" : "Payment Method:"}</strong> ${escapeHtml(payMethod || inst.paymentMethod || "Cash")}</div>
              <div style="border-top:1px dashed #000; border-bottom:1px dashed #000; padding:6px 0; margin:6px 0;">
                <div style="display:flex; justify-content:space-between; font-size:14px; font-weight:700;">
                  <span>${isBn ? "জমাকৃত কিস্তি:" : "Paid Installment:"}</span>
                  <span>${formatMoney(paidVal)}</span>
                </div>
                ${feeVal > 0 ? `
                  <div style="display:flex; justify-content:space-between; font-size:12px;">
                    <span>${isBn ? "বিলম্ব ফি / চার্জ:" : "Late Fee / Charge:"}</span>
                    <span>${formatMoney(feeVal)}</span>
                  </div>
                ` : ""}
                <div style="display:flex; justify-content:space-between; font-size:12.5px; font-weight:700; margin-top:4px;">
                  <span>${isBn ? "অবশিষ্ট কিস্তি বকেয়া:" : "Remaining EMI Balance:"}</span>
                  <span>${formatMoney(p.remainingBalance)}</span>
                </div>
              </div>
            </div>
            <div style="text-align:center; font-size:11px; margin-top:12px;">${isBn ? "ধন্যবাদ। সময়মতো কিস্তি পরিশোধ করুন।" : "Thank you. Please pay installments on time."}</div>
          </div>
          `;
        }
      });
    };

    window.App.sendEmiWhatsAppReminder = async function(planId) {
      const p = await dbGet("emiPlans", planId);
      if (!p) return;
      const nextInst = (p.schedule || []).find(s => s.status !== "Paid");
      let phone = (p.customerPhone || "").replace(/[^0-9]/g, "");
      if (phone.startsWith("01")) phone = "88" + phone;
      const shopName = this.settings?.shopName || "আমাদের দোকান";
      const dueDateTxt = nextInst ? formatDate(nextInst.dueDate) : "যথাসময়ে";
      const instAmtTxt = nextInst ? formatMoney((parseFloat(nextInst.amount) || 0) - (parseFloat(nextInst.paidAmount) || 0)) : formatMoney(p.remainingBalance);
      const msg = encodeURIComponent(`প্রিয় ${p.customerName},\n${shopName} থেকে আপনার কিস্তি (#${p.invoiceNo}) পরিশোধের বিনীত তাগাদা।\n📅 কিস্তির তারিখ: ${dueDateTxt}\n💵 কিস্তির পরিমাণ: ${instAmtTxt}\n📊 মোট অবশিষ্ট কিস্তি পাওনা: ${formatMoney(p.remainingBalance)}\nঅনুগ্রহ করে যথাসময়ে কিস্তি পরিশোধ করুন। ধন্যবাদ!`);
      const link = document.createElement("a");
      link.href = phone ? `https://wa.me/${phone}?text=${msg}` : `https://wa.me/?text=${msg}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
    };

    window.App.openEmiSchedulePrintPreview = async function(planId) {
      const p = await dbGet("emiPlans", planId);
      if (!p) return;
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const shopName = window.App?.settings?.shopName || "মেসার্স জেনারেল স্টোর";
      const shopPhone = window.App?.settings?.shopPhone || "";

      window.App.openPrintPreviewModal({
        title: isBn ? "কিস্তি শিডিউল কার্ড" : "EMI Installment Schedule Card",
        docTitle: `EMI_Card_${p.id}`,
        defaultFormat: "a4",
        renderHtml: (format, opts = {}) => {
          const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
          return `
          <div style="font-family:system-ui, sans-serif; padding:14px; color:#000;">
            <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:8px; margin-bottom:12px;">
              <h2 style="margin:0; font-size:20px; font-weight:700;">${escapeHtml(shopName)}</h2>
              <div style="font-size:12px;">${escapeHtml(shopPhone)}</div>
              <div style="display:inline-block; background:#000; color:#fff; padding:3px 12px; border-radius:4px; font-size:12px; font-weight:700; margin-top:4px;">
                ${isBn ? "কিস্তি পরিশোধের সময়সূচী কার্ড" : "EMI INSTALLMENT SCHEDULE"}
              </div>
            </div>
            <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:12px; background:#f8fafc; padding:10px; border:1px solid #cbd5e1; border-radius:6px; flex-wrap:wrap; gap:8px;">
              <div>
                <div><strong>${isBn ? "গ্রাহকের নাম:" : "Customer Name:"}</strong> ${escapeHtml(p.customerName)}</div>
                <div><strong>${isBn ? "মোবাইল:" : "Mobile:"}</strong> ${escapeHtml(p.customerPhone || "-")}${p.customerAltPhone ? ` / ${escapeHtml(p.customerAltPhone)}` : ""}</div>
                ${p.customerNid ? `<div><strong>${isBn ? "এনআইডি / জন্মনিবন্ধন:" : "NID / Reg No:"}</strong> ${escapeHtml(p.customerNid)}</div>` : ""}
              </div>
              <div style="text-align:right;">
                <div><strong>${isBn ? "চালান / রেফারেন্স:" : "Invoice / Ref:"}</strong> #${escapeHtml(p.invoiceNo)}</div>
                <div><strong>${isBn ? "মোট কিস্তির টাকা:" : "Total EMI Amount:"}</strong> ${formatMoney(p.totalEmiPrincipal)}${p.profitAmount > 0 ? (isBn ? ` (মূল: ${formatMoney(p.baseAmount || 0)} + চার্জ: ${formatMoney(p.profitAmount)})` : ` (Principal: ${formatMoney(p.baseAmount || 0)} + Charge: ${formatMoney(p.profitAmount)})`) : ""}</div>
                <div><strong>${isBn ? "অবশিষ্ট বকেয়া:" : "Remaining Balance:"}</strong> <strong style="color:#dc2626;">${formatMoney(p.remainingBalance)}</strong></div>
              </div>
            </div>

            ${p.guarantor?.name ? `
              <div style="background:#f1f5f9; padding:8px 12px; border:1px dashed #64748b; border-radius:6px; margin-bottom:12px; font-size:11.5px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
                <div><strong>🛡️ ${isBn ? "জামিনদারের নাম:" : "Guarantor Name:"}</strong> ${escapeHtml(p.guarantor.name)} ${p.guarantor.relation ? `(${escapeHtml(p.guarantor.relation)})` : ""} | <strong>${isBn ? "ফোন:" : "Phone:"}</strong> ${escapeHtml(p.guarantor.phone || "-")}</div>
                <div>${p.guarantor.nid ? `<strong>${isBn ? "এনআইডি:" : "NID:"}</strong> ${escapeHtml(p.guarantor.nid)} | ` : ""}<strong>${isBn ? "ঠিকানা:" : "Address:"}</strong> ${escapeHtml(p.guarantor.address || "-")}</div>
              </div>
            ` : ""}

            <table style="width:100%; border-collapse:collapse; font-size:12px;">
              <thead>
                <tr style="background:#f1f5f9; border:1px solid #000;">
                  <th style="border:1px solid #000; padding:6px; text-align:center;">${isBn ? "কিস্তি নং" : "Inst. No"}</th>
                  <th style="border:1px solid #000; padding:6px;">${isBn ? "পরিশোধের তারিখ" : "Due Date"}</th>
                  <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "কিস্তির পরিমাণ" : "Installment Amt"}</th>
                  <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "পরিশোধিত" : "Paid Amt"}</th>
                  <th style="border:1px solid #000; padding:6px; text-align:center;">${isBn ? "স্ট্যাটাস" : "Status"}</th>
                </tr>
              </thead>
              <tbody>
                ${(p.schedule || []).map(inst => `
                  <tr>
                    <td style="border:1px solid #cbd5e1; padding:6px; text-align:center; font-weight:700;">#${inst.installmentNo}</td>
                    <td style="border:1px solid #cbd5e1; padding:6px;">${formatDate(inst.dueDate)}${inst.rescheduled ? (isBn ? ' (পরিবর্তিত)' : ' (Rescheduled)') : ''}</td>
                    <td style="border:1px solid #cbd5e1; padding:6px; text-align:right; font-weight:700;">${formatMoney(inst.amount)}</td>
                    <td style="border:1px solid #cbd5e1; padding:6px; text-align:right; font-weight:700; color:#16a34a;">${formatMoney(inst.paidAmount || 0)}</td>
                    <td style="border:1px solid #cbd5e1; padding:6px; text-align:center; font-weight:700;">${inst.status === "Paid" ? (isBn ? "✓ পরিশোধিত" : "✓ Paid") : (isBn ? "বাকি" : "Pending")}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>

            <div style="display:flex; justify-content:space-between; margin-top:42px; font-size:12px; font-weight:700;">
              <div style="border-top:1px solid #000; padding-top:4px; width:130px; text-align:center;">${isBn ? "গ্রাহকের স্বাক্ষর" : "Customer Signature"}</div>
              ${p.guarantor?.name ? `<div style="border-top:1px solid #000; padding-top:4px; width:130px; text-align:center;">${isBn ? "জামিনদারের স্বাক্ষর" : "Guarantor Signature"}</div>` : ""}
              <div style="border-top:1px solid #000; padding-top:4px; width:130px; text-align:center;">${isBn ? "কর্তৃপক্ষের স্বাক্ষর" : "Authorized Signature"}</div>
            </div>
          </div>
          `;
        }
      });
    };

    // ============================================================================
    // 3. SERIAL / IMEI & WARRANTY LOOKUP + CLAIM TRACKING MODULE (সিরিয়াল ও ওয়ারেন্টি যাচাই ও ক্লেইম)
    // ============================================================================
    window.App.openWarrantyLookupModal = async function() {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">🛡️ ${isBn ? "সিরিয়াল / IMEI, ওয়ারেন্টি যাচাই ও সার্ভিস ক্লেইম ট্র্যাকিং" : "Serial / IMEI, Warranty Verification & Claim Tracking"}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="display:flex; gap:8px; margin-bottom:12px;">
            <input type="text" id="warrantySearchInput" class="form-control" placeholder="${isBn ? 'সিরিয়াল/IMEI নম্বর, ইনভয়েস নং বা কাস্টমারের মোবাইল নম্বর লিখুন...' : 'Enter Serial/IMEI, Invoice No, or Customer Phone...'}" oninput="App.searchWarrantyRecords(this.value)" autofocus />
          </div>
          <div id="warrantySearchResults" style="max-height:420px; overflow-y:auto;"></div>
        </div>
      `;
      this.openModal(html);
      setTimeout(() => this.searchWarrantyRecords(""), 40);
    };

    window.App.searchWarrantyRecords = async function(query, preservePage = false) {
      const box = document.getElementById("warrantySearchResults");
      if (!box) return;
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (query !== undefined && query !== null) {
        this._warrantyLookupLastQuery = String(query);
      }
      const q = (this._warrantyLookupLastQuery || "").trim().toLowerCase();
      if (!preservePage && typeof this.setActivePage === "function") {
        this.setActivePage("warranty_serials", 1);
      }
      if (!this._paginationCallbacks) this._paginationCallbacks = {};
      this._paginationCallbacks["warranty_serials"] = () => {
        window.App.searchWarrantyRecords(window.App._warrantyLookupLastQuery || "", true);
      };

      const [invoices, claims] = await Promise.all([
        dbGetAll("invoices"),
        dbGetAll("warrantyClaims")
      ]);
      const matches = [];

      invoices.forEach(inv => {
        (inv.items || []).forEach((item, itemIdx) => {
          const hasWarrantyOrSerial = !!(item.serialNumber || item.warrantyPeriod);
          const matchText = `${inv.invoiceNo || ""} ${inv.customerName || ""} ${inv.customerPhone || ""} ${item.name || ""} ${item.serialNumber || ""} ${item.warrantyPeriod || ""}`.toLowerCase();
          if ((!q && hasWarrantyOrSerial) || (q && matchText.includes(q))) {
            const existingClaim = (claims || []).find(c => c.invoiceNo === inv.invoiceNo && (c.productId === item.productId || c.itemName === item.name));
            matches.push({ inv, item, itemIdx, existingClaim });
          }
        });
      });

      const activeClaimsHtml = (claims || []).length > 0 ? `
        <div style="margin-bottom:14px; background:var(--bg-surface); border:1px solid var(--primary); border-radius:10px; padding:10px;">
          <div style="font-size:12.5px; font-weight:700; color:var(--primary); margin-bottom:8px;">🛠️ ${isBn ? `চলমান ওয়ারেন্টি সার্ভিস ও ক্লেইম খাতা (${claims.length} টি):` : `Active Warranty Claims (${claims.length}):`}</div>
          ${claims.slice().reverse().slice(0, 15).map(c => `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:7px 10px; background:var(--bg-surface-alt); border-radius:8px; border:1px solid var(--border-color); margin-bottom:6px; font-size:11.5px;">
              <div>
                <div><strong>#${escapeHtml(c.id)}</strong> • 📦 <strong>${escapeHtml(c.itemName)}</strong> (S/N: <code>${escapeHtml(c.serialNumber || 'N/A')}</code>)</div>
                <div style="color:var(--text-muted);">👤 ${escapeHtml(c.customerName)} (${escapeHtml(c.customerPhone || '-')}) • ⚠️ সমস্যা: ${escapeHtml(c.issueNote || '-')}</div>
              </div>
              <div style="display:flex; align-items:center; gap:6px;">
                <select class="form-control" style="height:28px; font-size:11px; font-weight:700; width:auto; padding:2px 6px;" onchange="App.updateWarrantyClaimStatus('${c.id}', this.value)">
                  ${[
                    { v: "Received", l: isBn ? "১. কাস্টমার হতে গৃহীত (Received)" : "1. Received" },
                    { v: "Sent to Supplier", l: isBn ? "২. কোম্পানিতে প্রেরিত (Sent to Supplier)" : "2. Sent to Supplier" },
                    { v: "Ready / Replaced", l: isBn ? "৩. মেরামত/রিপ্লেস সম্পন্ন (Ready)" : "3. Ready / Replaced" },
                    { v: "Delivered to Customer", l: isBn ? "৪. কাস্টমারকে হস্তান্তর (Delivered)" : "4. Delivered" }
                  ].map(st => `<option value="${st.v}" ${c.status === st.v ? 'selected' : ''}>${st.l}</option>`).join("")}
                </select>
                <button type="button" class="btn btn-xs btn-outline" onclick="App.openWarrantyClaimSlipPrint('${c.id}')" title="Print Service Token">🖨️ স্লিপ</button>
              </div>
            </div>
          `).join("")}
        </div>
      ` : "";

      if (matches.length === 0) {
        box.innerHTML = activeClaimsHtml + `<div class="empty-state" style="padding:24px;"><p style="font-size:13px; color:var(--text-muted);">${isBn ? "কোনো ওয়ারেন্টি বা সিরিয়াল রেকর্ড পাওয়া যায়নি। পজ (POS) কার্টে পণ্যের নিচে সিরিয়াল বা ওয়ারেন্টি লিখে বিক্রি করলে এখানে দেখা যাবে।" : "No matching warranty or serial records found."}</p></div>`;
        return;
      }

      const { pagedItems: pagedMatches, paginationHtml: serialPaginationHtml } = window.App.paginate(matches, "warranty_serials");

      box.innerHTML = activeClaimsHtml + pagedMatches.map(({ inv, item, itemIdx, existingClaim }) => {
        const saleDate = new Date(inv.createdAt || inv.date);
        const daysPassed = Math.max(0, Math.floor((Date.now() - saleDate.getTime()) / 86400000));
        return `
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:10px 12px; margin-bottom:8px; font-size:12px;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap;">
              <div>
                <div style="font-weight:700; font-size:13.5px; color:var(--text-main);">📦 ${escapeHtml(item.name)}</div>
                <div style="color:var(--text-muted); margin-top:2px;">
                  🧾 <strong>#${escapeHtml(inv.invoiceNo)}</strong> • 👤 ${escapeHtml(inv.customerName || "Walk-in")} ${inv.customerPhone ? `(${escapeHtml(inv.customerPhone)})` : ""}
                </div>
              </div>
              <div style="display:flex; gap:5px;">
                ${existingClaim ? `
                  <span class="badge bg-warning-lt c-warning" style="font-weight:700;">🛠️ Claim: ${escapeHtml(existingClaim.status)}</span>
                  <button type="button" class="btn btn-xs btn-outline" onclick="App.openWarrantyClaimSlipPrint('${existingClaim.id}')">🖨️ টোকেন</button>
                ` : `
                  <button type="button" class="btn btn-xs btn-primary" onclick="App.openRegisterWarrantyClaimModal('${inv.invoiceNo}', ${itemIdx})">🛠️ ${isBn ? "ওয়ারেন্টি ক্লেইম গ্রহণ" : "Register Claim"}</button>
                `}
                <button type="button" class="btn btn-xs btn-outline" onclick="App.closeModal(); App.viewInvoiceByNo('${inv.invoiceNo}');">👁️ ${isBn ? "চালান" : "Invoice"}</button>
              </div>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:6px; padding-top:6px; border-top:1px dashed var(--border-color);">
              <span class="badge bg-primary-lt c-primary" style="font-family:monospace;">🔢 S/N: ${escapeHtml(item.serialNumber || "N/A")}</span>
              <span class="badge bg-success-lt c-success">🛡️ ${isBn ? "ওয়ারেন্টি:" : "Warranty:"} ${escapeHtml(item.warrantyPeriod || "N/A")}</span>
              <span class="badge bg-neutral-lt">🗓️ ${isBn ? `বিক্রির তারিখ: ${formatDate(inv.createdAt || inv.date)} (${daysPassed} দিন আগে)` : `Sold: ${formatDate(inv.createdAt || inv.date)} (${daysPassed}d ago)`}</span>
            </div>
          </div>
        `;
      }).join("") + `<div style="margin-top:10px;">${serialPaginationHtml}</div>`;
    };

    window.App.openRegisterWarrantyClaimModal = async function(invoiceNo, itemIdx) {
      const inv = await dbGet("invoices", invoiceNo) || (await dbGetAll("invoices")).find(i => i.invoiceNo === invoiceNo);
      if (!inv || !inv.items || !inv.items[itemIdx]) return;
      const item = inv.items[itemIdx];
      const isBn = ((window.App?.currentLang || "en") === "bn");

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">🛠️ ${isBn ? "নতুন ওয়ারেন্টি ক্লেইম ও সার্ভিস এন্ট্রি" : "Register Warranty Service Claim"}</h3>
          <button class="icon-btn" onclick="App.openWarrantyLookupModal()">✕</button>
        </div>
        <div class="modal-body" style="max-width:500px;">
          <div style="background:var(--bg-surface-alt); padding:12px; border-radius:10px; border:1px solid var(--border-color); margin-bottom:14px; font-size:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
              <div style="font-size:13.5px; font-weight:700;">📦 ${escapeHtml(item.name)}</div>
              <span class="badge bg-primary-lt c-primary" style="font-family:monospace;">S/N: ${escapeHtml(item.serialNumber || "N/A")}</span>
            </div>
            <div style="display:flex; justify-content:space-between; color:var(--text-muted); flex-wrap:wrap; gap:6px;">
              <span>🧾 ${isBn ? "চালান:" : "Invoice:"} <strong>#${escapeHtml(inv.invoiceNo)}</strong></span>
              <span>👤 ${escapeHtml(inv.customerName || "Walk-in")} (${escapeHtml(inv.customerPhone || "-")})</span>
            </div>
          </div>
          <form onsubmit="event.preventDefault(); App.saveWarrantyClaim('${inv.invoiceNo}', ${itemIdx});">
            <div class="form-group">
              <label class="form-label">${isBn ? "পণ্যের সমস্যার বিবরণ (Fault / Issue Details) *:" : "Problem / Defect Description *:"}</label>
              <input type="text" id="wcIssueInp" class="form-control" required placeholder="${isBn ? 'যেমন: পাওয়ার আসছে না / ডিসপ্লে সমস্যা' : 'e.g. No power / Display issue'}" />
            </div>
            <div class="form-group">
              <label class="form-label">${isBn ? "গ্রাহকের মোবাইল নম্বর *:" : "Customer Phone *:"}</label>
              <input type="text" id="wcPhoneInp" class="form-control" style="font-family:monospace; font-weight:700;" value="${escapeHtml(inv.customerPhone || '')}" required />
            </div>
            <div class="modal-footer" style="margin-top:14px; padding-top:10px; border-top:1px solid var(--border-color); display:flex; justify-content:flex-end; gap:8px;">
              <button type="button" class="btn btn-outline" onclick="App.openWarrantyLookupModal()">${isBn ? "ফিরে যান" : "Back"}</button>
              <button type="submit" class="btn btn-primary" style="font-weight:700;">✅ ${isBn ? "ক্লেইম গ্রহণ ও টোকেন প্রিন্ট" : "Save Claim & Print Token"}</button>
            </div>
          </form>
        </div>
      `;
      this.openModal(html);
    };

    window.App.saveWarrantyClaim = async function(invoiceNo, itemIdx) {
      const inv = await dbGet("invoices", invoiceNo) || (await dbGetAll("invoices")).find(i => i.invoiceNo === invoiceNo);
      if (!inv || !inv.items || !inv.items[itemIdx]) return;
      const item = inv.items[itemIdx];
      const issueNote = (document.getElementById("wcIssueInp")?.value || "").trim();
      const customerPhone = (document.getElementById("wcPhoneInp")?.value || "").trim();
      const nowIso = new Date().toISOString();
      const claimId = "WCLM-" + Date.now().toString().slice(-6);

      await dbPut("warrantyClaims", {
        id: claimId,
        invoiceNo: inv.invoiceNo,
        customerId: inv.customerId || null,
        customerName: inv.customerName || "Walk-in Customer",
        customerPhone,
        productId: item.productId,
        itemName: item.name,
        serialNumber: item.serialNumber || "N/A",
        warrantyPeriod: item.warrantyPeriod || "N/A",
        issueNote,
        status: "Received",
        createdAt: nowIso,
        updatedAt: nowIso
      });

      showToast("ওয়ারেন্টি ক্লেইম এন্ট্রি সম্পন্ন হয়েছে", "success");
      this.openWarrantyClaimSlipPrint(claimId);
    };

    window.App.updateWarrantyClaimStatus = async function(claimId, newStatus) {
      const c = await dbGet("warrantyClaims", claimId);
      if (!c) return;
      c.status = newStatus;
      c.updatedAt = new Date().toISOString();
      await dbPut("warrantyClaims", c);
      showToast(`✅ ওয়ারেন্টি স্ট্যাটাস আপডেট হয়েছে: ${newStatus}`, "success");
      const searchInp = document.getElementById("warrantySearchInput");
      if (searchInp) this.searchWarrantyRecords(searchInp.value);
    };

    window.App.openWarrantyClaimSlipPrint = async function(claimId) {
      const c = await dbGet("warrantyClaims", claimId);
      if (!c) return;
      const shopName = this.settings?.shopName || "মেসার্স জেনারেল স্টোর";
      const shopPhone = this.settings?.shopPhone || "";

      this.openPrintPreviewModal({
        title: _txt("Warranty Service Slip", "ওয়ারেন্টি সার্ভিস রিসিভিং টোকেন"),
        docTitle: `Warranty_Token_${c.id}`,
        defaultFormat: "thermal-80",
        renderHtml: (format, opts = {}) => {
          const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
          return `
          <div style="font-family:system-ui, sans-serif; padding:12px; color:#000; border:1px solid #000;">
            <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:6px; margin-bottom:8px;">
              <h2 style="margin:0; font-size:17px; font-weight:700;">${escapeHtml(shopName)}</h2>
              <div style="font-size:11px;">${escapeHtml(shopPhone)}</div>
              <div style="display:inline-block; background:#000; color:#fff; padding:2px 8px; border-radius:4px; font-size:11px; font-weight:700; margin-top:4px;">${isBn ? "ওয়ারেন্টি সার্ভিস টোকেন" : "WARRANTY CLAIM SLIP"}</div>
            </div>
            <div style="font-size:12px; line-height:1.6;">
              <div><strong>${isBn ? "টোকেন নং:" : "Token No:"}</strong> #${escapeHtml(c.id)} | <strong>${isBn ? "তারিখ:" : "Date:"}</strong> ${formatDate(c.createdAt)}</div>
              <div><strong>${isBn ? "গ্রাহক:" : "Customer:"}</strong> ${escapeHtml(c.customerName)} (${escapeHtml(c.customerPhone || "-")})</div>
              <div><strong>${isBn ? "রেফারেন্স চালান:" : "Ref Invoice:"}</strong> #${escapeHtml(c.invoiceNo)}</div>
              <div style="border-top:1px dashed #000; border-bottom:1px dashed #000; padding:6px 0; margin:6px 0;">
                <div><strong>${isBn ? "পণ্য:" : "Product:"}</strong> ${escapeHtml(c.itemName)}</div>
                <div><strong>${isBn ? "সিরিয়াল / IMEI:" : "Serial / IMEI:"}</strong> ${escapeHtml(c.serialNumber)}</div>
                <div><strong>${isBn ? "সমস্যার বিবরণ:" : "Issue Description:"}</strong> ${escapeHtml(c.issueNote)}</div>
                <div><strong>${isBn ? "বর্তমান অবস্থা:" : "Current Status:"}</strong> <strong>${escapeHtml(c.status)}</strong></div>
              </div>
            </div>
            <div style="font-size:10.5px; text-align:center; margin-top:10px;">${isBn ? "পণ্যটি ডেলিভারি নেওয়ার সময় অবশ্যই এই টোকেনটি সাথে আনবেন।" : "Please bring this token when collecting your product."}</div>
          </div>
          `;
        }
      });
    };

    // ============================================================================
    // 4. SMART REORDER / AUTO PURCHASE ORDER SHORT-LIST (স্মার্ট বাজারের ফর্দ)
    // ============================================================================
    window.App.openSmartReorderModal = async function() {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const [products, suppliers, purchases] = await Promise.all([
        dbGetAll("products"),
        dbGetAll("suppliers"),
        dbGetAll("purchases")
      ]);

      // Map each productId to its most recent supplier from purchase history
      const lastSupplierMap = {};
      (purchases || []).slice().sort((a, b) => new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0)).forEach(pur => {
        (pur.items || []).forEach(it => {
          const pid = it.productId || it.id;
          if (pid && !lastSupplierMap[pid] && (pur.supplierId || pur.supplierName)) {
            lastSupplierMap[pid] = {
              supplierId: pur.supplierId || "",
              supplierName: pur.supplierName || ""
            };
          }
        });
      });

      const lowItems = products.filter(p => !p.isComboPack && (parseFloat(p.currentStock) || 0) <= (parseFloat(p.minStock) || 5));

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">📋 ${isBn ? "অটো পারচেজ অর্ডার / স্মার্ট বাজারের ফর্দ (Short-List)" : "Smart Reorder / Auto Purchase Order List"}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
            <div style="font-size:12.5px; color:var(--text-muted);">
              ${isBn ? `মোট <strong>${lowItems.length} টি</strong> পণ্যের স্টক সর্বনিম্ন সীমার নিচে নেমে এসেছে।` : `Found <strong>${lowItems.length}</strong> products at or below minimum stock alert.`}
            </div>
            <select id="poSupplierSelect" class="form-control" style="width:auto; min-width:220px; height:36px; font-size:12.5px; font-weight:700;" onchange="App.filterSmartReorderBySupplier(this.value)">
              <option value="">${isBn ? "-- সকল মহাজন / সাপ্লায়ার (All Suppliers) --" : "-- All Suppliers --"}</option>
              ${suppliers.map(s => `<option value="${s.id}" data-name="${escapeHtml(s.name)}" data-phone="${escapeHtml(s.phone || '')}">🏢 ${escapeHtml(s.name)} ${s.phone ? '(' + escapeHtml(s.phone) + ')' : ''}</option>`).join("")}
            </select>
          </div>

          ${lowItems.length === 0 ? `
            <div class="empty-state" style="padding:28px;">
              <div style="font-size:32px; margin-bottom:6px;">✅</div>
              <p style="font-weight:700;">${isBn ? "সকল পণ্যের পর্যাপ্ত স্টক রয়েছে। কোনো শর্ট-লিস্ট নেই।" : "All products are well-stocked"}</p>
            </div>
          ` : `
            <div class="table-container" style="max-height:320px; overflow-y:auto; margin-bottom:12px;">
              <table style="font-size:12px;">
                <thead>
                  <tr>
                    <th><input type="checkbox" checked onchange="document.querySelectorAll('.po-item-row:not([style*=none]) .po-item-chk').forEach(c => c.checked = this.checked)" /></th>
                    <th>${isBn ? "পণ্যের নাম ও সর্বশেষ মহাজন" : "Product & Last Supplier"}</th>
                    <th style="text-align:center;">${isBn ? "বর্তমান স্টক" : "Stock"}</th>
                    <th style="text-align:center;">${isBn ? "অর্ডার পরিমাণ" : "Order Qty"}</th>
                    <th style="text-align:right;">${isBn ? "সম্ভাব্য ক্রয়মূল্য (৳)" : "Est. Unit Cost"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${lowItems.map(p => {
                    const cur = parseFloat(p.currentStock) || 0;
                    const min = parseFloat(p.minStock) || 5;
                    const max = parseFloat(p.maxStock) || (min * 3);
                    const suggestQty = Math.max(5, max - cur);
                    const lastSup = lastSupplierMap[p.id] || { supplierId: p.supplierId || "", supplierName: p.supplierName || "" };
                    return `
                      <tr class="po-item-row" data-id="${p.id}" data-name="${escapeHtml(p.name)}" data-unit="${escapeHtml(p.unit || 'pcs')}" data-supplier-id="${escapeHtml(lastSup.supplierId)}" data-supplier-name="${escapeHtml(lastSup.supplierName)}">
                        <td><input type="checkbox" class="po-item-chk" checked /></td>
                        <td>
                          <div style="font-weight:700;">${escapeHtml(p.name)}</div>
                          ${lastSup.supplierName ? `<span class="badge bg-primary-lt c-primary" style="font-size:10px;">🏢 ${escapeHtml(lastSup.supplierName)}</span>` : ""}
                        </td>
                        <td style="text-align:center; color:var(--danger); font-weight:700;">${cur} ${escapeHtml(p.unit || 'pcs')}</td>
                        <td style="text-align:center;">
                          <input type="number" class="form-control po-item-qty" value="${suggestQty}" min="1" step="any" style="width:75px; height:30px; margin:0 auto; text-align:center; font-weight:700;" />
                        </td>
                        <td style="text-align:right;">
                          <input type="number" class="form-control po-item-cost" value="${parseFloat(p.purchasePrice) || 0}" min="0" step="any" style="width:90px; height:30px; margin-left:auto; text-align:right; font-weight:700;" />
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>

            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn btn-outline" style="flex:1; font-weight:700;" onclick="App.printSmartReorderPO()">🖨️ ${isBn ? "বাজারের ফর্দ প্রিন্ট" : "Print PO"}</button>
              <button type="button" class="btn btn-outline" style="flex:1; font-weight:700; color:#25D366; border-color:#25D366;" onclick="App.shareSmartReorderWhatsApp()">💬 ${isBn ? "হোয়াটসঅ্যাপে পাঠান" : "WhatsApp PO"}</button>
              <button type="button" class="btn btn-primary" style="flex:1.2; font-weight:700;" onclick="App.convertReorderToPurchase()">📥 ${isBn ? "সরাসরি ক্রয় চালানে রূপান্তর" : "Convert to Purchase"}</button>
            </div>
          `}
        </div>
      `;
      this.openModal(html);
    };

    window.App.filterSmartReorderBySupplier = function(supplierId) {
      const supSel = document.getElementById("poSupplierSelect");
      const supName = supSel && supSel.selectedIndex > 0 ? (supSel.options[supSel.selectedIndex].getAttribute("data-name") || "").toLowerCase() : "";
      const rows = document.querySelectorAll(".po-item-row");
      rows.forEach(r => {
        if (!supplierId) {
          r.style.display = "";
          const chk = r.querySelector(".po-item-chk");
          if (chk) chk.checked = true;
          return;
        }
        const rowSupId = r.getAttribute("data-supplier-id") || "";
        const rowSupName = (r.getAttribute("data-supplier-name") || "").toLowerCase();
        const isMatch = (rowSupId && String(rowSupId) === String(supplierId)) || (supName && rowSupName && rowSupName === supName);
        r.style.display = isMatch ? "" : "none";
        const chk = r.querySelector(".po-item-chk");
        if (chk) chk.checked = isMatch;
      });
    };

    window.App._collectSelectedPoItems = function() {
      const rows = document.querySelectorAll(".po-item-row");
      const items = [];
      rows.forEach(r => {
        if (r.style.display === "none") return;
        const chk = r.querySelector(".po-item-chk");
        if (chk && chk.checked) {
          const qty = Math.max(0.01, parseFloat(r.querySelector(".po-item-qty")?.value) || 1);
          const cost = Math.max(0, parseFloat(r.querySelector(".po-item-cost")?.value) || 0);
          items.push({
            productId: r.getAttribute("data-id"),
            name: r.getAttribute("data-name"),
            unit: r.getAttribute("data-unit") || "pcs",
            qty,
            cost,
            total: roundMoney(qty * cost)
          });
        }
      });
      return items;
    };

    window.App.printSmartReorderPO = function() {
      const items = this._collectSelectedPoItems();
      if (items.length === 0) return showToast("কমপক্ষে ১টি পণ্য নির্বাচন করুন", "warning");
      const supSel = document.getElementById("poSupplierSelect");
      const supName = supSel && supSel.selectedIndex > 0 ? supSel.options[supSel.selectedIndex].getAttribute("data-name") : "সাধারণ বাজারের ফর্দ / যেকোনো মহাজন";
      const totalEst = items.reduce((s, i) => s + i.total, 0);
      const shopName = this.settings?.shopName || "মেসার্স জেনারেল স্টোর";

      this.openPrintPreviewModal({
        title: _txt("Purchase Order List", "পারচেজ অর্ডার / বাজারের ফর্দ"),
        docTitle: "Purchase_Order_List",
        defaultFormat: "a4",
        renderHtml: (format, opts = {}) => {
          const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
          const dispSup = (supName === "সাধারণ বাজারের ফর্দ / যেকোনো মহাজন" && !isBn) ? "General Reorder / Any Supplier" : supName;
          return `
          <div style="font-family:system-ui, sans-serif; padding:14px; color:#000;">
            <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:8px; margin-bottom:12px;">
              <h2 style="margin:0; font-size:20px; font-weight:700;">${escapeHtml(shopName)}</h2>
              <div style="display:inline-block; background:#000; color:#fff; padding:2px 10px; border-radius:4px; font-size:12px; font-weight:700; margin-top:4px;">${isBn ? "পারচেজ অর্ডার / বাজারের ফর্দ" : "PURCHASE ORDER"}</div>
              <div style="font-size:11.5px; margin-top:4px;">${isBn ? "মহাজন:" : "Supplier:"} <strong>${escapeHtml(dispSup)}</strong> | ${isBn ? "তারিখ:" : "Date:"} ${formatDate(new Date())}</div>
            </div>
            <table style="width:100%; border-collapse:collapse; font-size:12px;">
              <thead>
                <tr style="background:#f1f5f9; border:1px solid #000;">
                  <th style="border:1px solid #000; padding:6px;">${isBn ? "ক্র নং" : "SL"}</th>
                  <th style="border:1px solid #000; padding:6px; text-align:left;">${isBn ? "পণ্যের বিবরণ" : "Item Description"}</th>
                  <th style="border:1px solid #000; padding:6px; text-align:center;">${isBn ? "অর্ডার পরিমাণ" : "Order Qty"}</th>
                  <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "সম্ভাব্য দর" : "Est. Rate"}</th>
                  <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "মোট" : "Total"}</th>
                </tr>
              </thead>
              <tbody>
                ${items.map((it, idx) => `
                  <tr>
                    <td style="border:1px solid #cbd5e1; padding:6px; text-align:center;">${idx + 1}</td>
                    <td style="border:1px solid #cbd5e1; padding:6px; font-weight:700;">${escapeHtml(it.name)}</td>
                    <td style="border:1px solid #cbd5e1; padding:6px; text-align:center; font-weight:700;">${it.qty} ${escapeHtml(it.unit)}</td>
                    <td style="border:1px solid #cbd5e1; padding:6px; text-align:right;">${formatMoney(it.cost)}</td>
                    <td style="border:1px solid #cbd5e1; padding:6px; text-align:right; font-weight:700;">${formatMoney(it.total)}</td>
                  </tr>
                `).join("")}
              </tbody>
              <tfoot>
                <tr style="border-top:2px solid #000; font-weight:700;">
                  <td colspan="4" style="padding:7px; text-align:right;">${isBn ? "সম্ভাব্য সর্বমোট:" : "Estimated Total:"}</td>
                  <td style="padding:7px; text-align:right;">${formatMoney(totalEst)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          `;
        }
      });
    };

    window.App.shareSmartReorderWhatsApp = function() {
      const items = this._collectSelectedPoItems();
      if (items.length === 0) return;
      const supSel = document.getElementById("poSupplierSelect");
      let phone = supSel && supSel.selectedIndex > 0 ? (supSel.options[supSel.selectedIndex].getAttribute("data-phone") || "").replace(/[^0-9]/g, "") : "";
      if (phone.startsWith("01")) phone = "88" + phone;
      const shopName = this.settings?.shopName || "আমাদের দোকান";
      const lines = items.map((it, i) => `${i + 1}. ${it.name} - ${it.qty} ${it.unit}`).join("\n");
      const msg = encodeURIComponent(`📋 *পারচেজ অর্ডার (বাজারের ফর্দ)*\n🏪 ${shopName}\n📅 তারিখ: ${formatDate(new Date())}\n\n${lines}\n\nঅনুগ্রহ করে উপরোক্ত পণ্যগুলো পাঠানোর ব্যবস্থা করবেন।`);
      const link = document.createElement("a");
      link.href = phone ? `https://wa.me/${phone}?text=${msg}` : `https://wa.me/?text=${msg}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
    };

    window.App.convertReorderToPurchase = async function() {
      const items = this._collectSelectedPoItems();
      if (items.length === 0) return showToast("কমপক্ষে ১টি পণ্য নির্বাচন করুন", "warning");
      const supSel = document.getElementById("poSupplierSelect");
      const selectedSupplierId = supSel ? supSel.value : "";
      this.closeModal();
      await this.openMultiPurchaseModalFromReorder(items, selectedSupplierId);
    };

    window.App.openMultiPurchaseModalFromReorder = async function(items, defaultSupplierId = "") {
      const suppliers = await dbGetAll("suppliers");
      const accounts = await dbGetAll("bankAccounts");
      const isBn = ((window.App?.currentLang || this.currentLang || "en") === "bn");
      const nowDt = formatLocalDateTimeInput(new Date());
      const totalCost = items.reduce((sum, it) => sum + (it.qty * it.cost), 0);

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">📥 ${isBn ? `বাজারের ফর্দ হতে নতুন ক্রয় ভাউচার (${items.length} টি পণ্য)` : `New Purchase Voucher from PO (${items.length} items)`}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <form onsubmit="event.preventDefault(); App.submitMultiPurchaseFromReorder();">
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label">${isBn ? "সাপ্লায়ার / মহাজন *:" : "Supplier *:"}</label>
                <select id="reorderPurSupplier" class="form-control" required style="font-weight:700;">
                  <option value="">${isBn ? "-- মহাজন নির্বাচন করুন --" : "-- Select Supplier --"}</option>
                  ${suppliers.map(s => `<option value="${s.id}" ${String(s.id) === String(defaultSupplierId) ? 'selected' : ''}>${escapeHtml(s.name)} ${s.company ? '(' + escapeHtml(s.company) + ')' : ''}</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "তারিখ ও সময় *:" : "Date & Time *:"}</label>
                <input type="datetime-local" id="reorderPurDate" class="form-control" value="${nowDt}" required />
              </div>
            </div>

            <!-- Items Table -->
            <div class="table-container" style="max-height:240px; overflow-y:auto; margin-bottom:12px;">
              <table style="font-size:12px;">
                <thead>
                  <tr>
                    <th>${isBn ? "পণ্য" : "Product"}</th>
                    <th style="text-align:center;">${isBn ? "পরিমাণ" : "Qty"}</th>
                    <th style="text-align:right;">${isBn ? "ক্রয়দর (৳)" : "Rate"}</th>
                    <th style="text-align:right;">${isBn ? "মোট" : "Total"}</th>
                  </tr>
                </thead>
                <tbody id="reorderPurTbody">
                  ${items.map((it, idx) => `
                    <tr class="reorder-pur-row" data-id="${it.productId}" data-name="${escapeHtml(it.name)}">
                      <td><div style="font-weight:700;">${escapeHtml(it.name)}</div></td>
                      <td style="text-align:center;">
                        <input type="number" step="any" min="0.01" class="form-control rpur-qty" value="${it.qty}" style="width:75px; height:28px; text-align:center; margin:0 auto; font-weight:700;" oninput="App.recalcReorderPurTotal()" />
                      </td>
                      <td style="text-align:right;">
                        <input type="number" step="any" min="0" class="form-control rpur-cost" value="${it.cost}" style="width:85px; height:28px; text-align:right; margin-left:auto; font-weight:700;" oninput="App.recalcReorderPurTotal()" />
                      </td>
                      <td style="text-align:right; font-weight:700; font-family:monospace;" class="rpur-line-total">${formatMoney(it.total)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>

            <!-- Totals & Payment Grid -->
            <div style="background:var(--bg-surface-alt); padding:10px 14px; border-radius:8px; border:1px solid var(--border-color); margin-bottom:12px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <span style="font-weight:700;">${isBn ? "সর্বমোট ক্রয় বিল:" : "Grand Total:"}</span>
                <span id="reorderPurGrandTotal" style="font-size:16px; font-weight:700; color:var(--primary); font-family:monospace;">${formatMoney(totalCost)}</span>
              </div>
              <div class="grid-2">
                <div class="form-group" style="margin:0;">
                  <label class="form-label">${isBn ? "নগদ পরিশোধ (৳):" : "Paid Amount (৳):"}</label>
                  <input type="number" step="any" min="0" id="reorderPurPaid" class="form-control" value="0" placeholder="0.00" style="font-weight:700;" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">${isBn ? "পেমেন্ট মাধ্যম:" : "Payment Method:"}</label>
                  <select id="reorderPurMethod" class="form-control" style="font-weight:700;" onchange="const g = document.getElementById('reorderPurBankGroup'); if (g) g.style.display = this.value === 'Cash' ? 'none' : 'block';">
                    <option value="Cash">💵 Cash (ক্যাশ টাকা)</option>
                    <option value="Bank">🏦 Bank Transfer</option>
                    <option value="MFS">📱 মোবাইল ব্যাংকিং (MFS: বিকাশ/নগদ/রকেট)</option>
                  </select>
                </div>
              </div>
              <div class="form-group" id="reorderPurBankGroup" style="display:none; margin-top:8px;">
                <label class="form-label">${isBn ? "টাকা কর্তনযোগ্য ব্যাংক / এমএফএস অ্যাকাউন্ট:" : "Debit Account:"}</label>
                <select id="reorderPurBankAcc" class="form-control">
                  ${accounts.map(b => `<option value="${b.id}">${escapeHtml(b.bankName)} (${escapeHtml(b.accountNumber || '')}) - ব্যালেন্স: ${formatMoney(b.currentBalance || 0)}</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">${isBn ? "চালান রেফারেন্স নং / নোট:" : "Invoice Ref / Notes:"}</label>
              <input type="text" id="reorderPurRef" class="form-control" placeholder="${isBn ? 'সাপ্লায়ার চালান নম্বর বা মন্তব্য' : 'Supplier invoice ref'}" />
            </div>

            <button type="submit" class="btn btn-primary btn-block" style="margin-top:14px; font-weight:700; height:42px;">
              📥 ${isBn ? "ক্রয় নিশ্চিত করুন ও স্টক আপডেট করুন" : "Confirm Purchase & Update Stock"}
            </button>
          </form>
        </div>
      `;
      this.openModal(html);
    };

    window.App.recalcReorderPurTotal = function() {
      let total = 0;
      document.querySelectorAll(".reorder-pur-row").forEach(r => {
        const qty = parseFloat(r.querySelector(".rpur-qty")?.value) || 0;
        const cost = parseFloat(r.querySelector(".rpur-cost")?.value) || 0;
        const line = roundMoney(qty * cost);
        total += line;
        const lineEl = r.querySelector(".rpur-line-total");
        if (lineEl) lineEl.textContent = formatMoney(line);
      });
      const gtEl = document.getElementById("reorderPurGrandTotal");
      if (gtEl) gtEl.textContent = formatMoney(total);
    };

    window.App.submitMultiPurchaseFromReorder = async function() {
      const supplierId = document.getElementById("reorderPurSupplier")?.value;
      if (!supplierId) return showToast("মহাজন নির্বাচন করুন", "warning");
      const dtVal = document.getElementById("reorderPurDate")?.value;
      const nowIso = dtVal ? new Date(dtVal).toISOString() : new Date().toISOString();
      const supplier = await dbGet("suppliers", supplierId);
      const supplierName = supplier ? supplier.name : "Supplier";

      let grandTotal = 0;
      const purchaseItems = [];
      document.querySelectorAll(".reorder-pur-row").forEach(r => {
        const pId = r.getAttribute("data-id");
        const pName = r.getAttribute("data-name");
        const qty = parseFloat(r.querySelector(".rpur-qty")?.value) || 0;
        const cost = parseFloat(r.querySelector(".rpur-cost")?.value) || 0;
        if (pId && qty > 0) {
          const line = roundMoney(qty * cost);
          grandTotal += line;
          purchaseItems.push({
            productId: pId,
            productName: pName,
            quantity: qty,
            purchasePrice: cost,
            totalPrice: line
          });
        }
      });

      if (purchaseItems.length === 0) return showToast("কমপক্ষে ১টি পণ্য পরিমাণসহ রাখুন", "warning");

      const paid = Math.min(grandTotal, Math.max(0, parseFloat(document.getElementById("reorderPurPaid")?.value) || 0));
      const due = Math.max(0, roundMoney(grandTotal - paid));
      const method = document.getElementById("reorderPurMethod")?.value || "Cash";
      const bankAccId = document.getElementById("reorderPurBankAcc")?.value;
      const refNo = (document.getElementById("reorderPurRef")?.value || "").trim() || ("PO-PUR-" + Date.now().toString().slice(-6));
      const purchaseId = "PUR-" + Date.now();

      // Transaction to save purchase, items, update products, movements, supplier due & bank
      const storesList = ["purchases", "purchaseItems", "products", "stockMovements", "suppliers", "bankAccounts", "bankTransactions", "auditLogs", "auditLog"];
      await dbRunTransaction(storesList, async (txStore) => {
        const purRecord = {
          id: purchaseId,
          referenceNo: refNo,
          supplierId,
          supplierName,
          items: purchaseItems,
          total: grandTotal,
          paid,
          due,
          paymentMethod: method,
          bankAccountId: method !== "Cash" ? bankAccId : null,
          date: nowIso,
          createdAt: nowIso
        };
        await txStore("purchases").put(purRecord);

        for (const item of purchaseItems) {
          await txStore("purchaseItems").put({
            id: "PI-" + Date.now() + "-" + Math.random().toString(36).substr(2, 4),
            purchaseId,
            ...item
          });

          const p = await txStore("products").get(item.productId);
          if (p) {
            const prevStock = parseFloat(p.currentStock) || 0;
            const newStock = roundMoney(prevStock + item.quantity);
            p.currentStock = newStock;
            p.purchasePrice = item.purchasePrice;
            p.updatedAt = nowIso;
            await txStore("products").put(p);

            await txStore("stockMovements").put({
              id: "SM-PUR-" + Date.now() + "-" + Math.random().toString(36).substr(2, 4),
              productId: p.id,
              productName: p.name,
              type: "Purchase",
              previousStock: prevStock,
              changeQty: item.quantity,
              newStock: newStock,
              reason: `PO Reorder Purchase #${refNo}`,
              referenceId: purchaseId,
              date: nowIso,
              createdAt: nowIso
            });
          }
        }

        if (due > 0 && supplier) {
          const prevDue = parseFloat(supplier.dueBalance) || 0;
          supplier.dueBalance = roundMoney(prevDue + due);
          supplier.updatedAt = nowIso;
          await txStore("suppliers").put(supplier);
        }

        if (paid > 0 && method !== "Cash" && bankAccId) {
          const acc = await txStore("bankAccounts").get(bankAccId);
          if (acc) {
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - paid);
            acc.updatedAt = nowIso;
            await txStore("bankAccounts").put(acc);

            await txStore("bankTransactions").put({
              id: "BT-PUR-" + Date.now(),
              accountId: acc.id,
              bankName: acc.bankName,
              type: "Withdraw",
              amount: paid,
              destination: `Purchase #${refNo} (${supplierName})`,
              refNo: purchaseId,
              date: nowIso,
              description: `Payment for purchase from ${supplierName}`,
              runningBalance: acc.currentBalance,
              createdAt: nowIso
            });
          }
        }
      });

      this.closeModal();
      showToast(_txt("Purchase confirmed & stock updated successfully", "ক্রয় চালান সফলভাবে সম্পন্ন ও স্টক আপডেট হয়েছে"), "success");
      if (this.currentView === "purchases" && typeof renderPurchases === "function") {
        renderPurchases(document.getElementById("viewContainer"));
      }
    };

    // ============================================================================
    // 6. HOME DELIVERY & COURIER TRACKING MODULE (হোম ডেলিভারি ও কুরিয়ার ট্র্যাকিং)
    // ============================================================================
    window.App.deliverySearchQuery = window.App.deliverySearchQuery || "";

    window.App.onDeliverySearch = function(val) {
      window.App.deliverySearchQuery = String(val || "");
      if (typeof window.App.setActivePage === "function") window.App.setActivePage("courier_deliveries", 1);
      const targetBox = document.getElementById("invoicesInlineDeliveryContainer") || document.getElementById("viewContainer");
      window.App.renderDeliveriesView(targetBox).then(() => {
        const inp = document.getElementById("deliverySearchInput");
        if (inp) {
          inp.focus();
          const len = inp.value.length;
          try { inp.setSelectionRange(len, len); } catch (_) {}
        }
      });
    };

    window.App.renderDeliveriesView = async function(container) {
      if (!container) container = document.getElementById("viewContainer");
      if (!container) return;
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const deliveries = await dbGetAll("deliveries");
      deliveries.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

      const statusFilter = this.deliveryStatusFilter || "All";
      const searchQ = (this.deliverySearchQuery || "").trim().toLowerCase();
      let filtered = statusFilter === "All" ? deliveries : deliveries.filter(d => d.status === statusFilter);
      if (searchQ) {
        filtered = filtered.filter(d => {
          const hay = `${d.invoiceNo || ""} ${d.id || ""} ${d.customerName || ""} ${d.customerPhone || ""} ${d.address || ""} ${d.courierName || ""} ${d.trackingId || ""} ${d.deliveryManName || ""}`.toLowerCase();
          return hay.includes(searchQ);
        });
      }

      const totalCodSum = filtered.reduce((s, d) => s + (parseFloat(d.codAmount) || 0), 0);
      const totalFeeSum = filtered.reduce((s, d) => s + (parseFloat(d.deliveryCharge || d.deliveryFee) || 0), 0);

      window.App._paginationCallbacks["courier_deliveries"] = () => {
        const targetBox = document.getElementById("invoicesInlineDeliveryContainer") || document.getElementById("viewContainer");
        window.App.renderDeliveriesView(targetBox);
      };
      const { items: pagedDeliveries, paginationHtml: deliveriesPaginationHtml } = window.App.paginate(filtered, "courier_deliveries");

      this.safeSetHtml(container, `
        <div class="card">
          <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <h2 class="card-title" style="margin:0; display:flex; align-items:center; gap:8px;">
              <span>🚚</span>
              <span>${_txt("Home Delivery & Courier Tracking", "হোম ডেলিভারি ও কুরিয়ার ট্র্যাকিং")}</span>
              <span class="stat-badge bg-primary-lt c-primary" style="font-size:12px;">(${filtered.length}/${deliveries.length})</span>
            </h2>
            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
              <span class="stat-badge bg-danger-lt c-danger" style="font-size:11.5px; font-weight:700;">COD: ${formatMoney(totalCodSum)}</span>
              <span class="stat-badge bg-primary-lt c-primary" style="font-size:11.5px; font-weight:700;">Fee: ${formatMoney(totalFeeSum)}</span>
              <button type="button" class="btn btn-primary" onclick="App.openAddDeliveryModal()">
                + ${_txt("New Courier / Delivery", "নতুন ডেলিভারি এন্ট্রি")}
              </button>
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:14px;">
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${["All", "Pending", "In Transit", "Delivered", "Returned"].map(st => `
                <button type="button" class="btn btn-xs ${statusFilter === st ? 'btn-primary' : 'btn-outline'}" onclick="App.deliveryStatusFilter='${st}'; App.setActivePage('courier_deliveries', 1); App.renderDeliveriesView(document.getElementById('invoicesInlineDeliveryContainer') || document.getElementById('viewContainer'));">
                  ${st === "All" ? _txt("All Orders", "সকল অর্ডার") : st} (${st === "All" ? deliveries.length : deliveries.filter(d => d.status === st).length})
                </button>
              `).join("")}
            </div>
            <input type="text" id="deliverySearchInput" class="form-control" style="max-width:250px; height:34px; font-size:12px;" placeholder="${isBn ? '🔍 চালান, প্রাপক, ফোন বা ট্র্যাকিং খুঁজুন...' : '🔍 Search invoice, customer, tracking...'}" value="${escapeHtml(this.deliverySearchQuery || '')}" oninput="App.onDeliverySearch(this.value)" />
          </div>

          ${filtered.length === 0 ? `
            <div class="empty-state" style="padding:32px;">
              <div style="font-size:34px; margin-bottom:6px;">🚚</div>
              <p style="font-weight:700;">${_txt("No delivery orders found", "কোনো ডেলিভারি বা কুরিয়ার অর্ডার পাওয়া যায়নি")}</p>
            </div>
          ` : `
            <div class="table-container">
              <table style="font-size:12px;">
                <thead>
                  <tr>
                    <th>${_txt("Invoice / Date", "চালান ও তারিখ")}</th>
                    <th>${_txt("Customer & Address", "প্রাপক ও ঠিকানা")}</th>
                    <th>${_txt("Courier & Tracking", "কুরিয়ার ও ট্র্যাকিং")}</th>
                    <th style="text-align:right;">${_txt("COD / Charge", "কন্ডিশন ও চার্জ")}</th>
                    <th>${_txt("Status", "স্ট্যাটাস")}</th>
                    <th style="text-align:right;">${_txt("Actions", "অ্যাকশন")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedDeliveries.map(d => `
                    <tr>
                      <td>
                        <div style="font-weight:700; font-family:monospace;">#${escapeHtml(d.invoiceNo || d.id)}</div>
                        <div style="font-size:10.5px; color:var(--text-muted);">${formatDate(d.createdAt)}</div>
                      </td>
                      <td>
                        <div style="font-weight:700;">${escapeHtml(d.customerName)} (${escapeHtml(d.customerPhone || "-")})</div>
                        <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(d.address || "-")}</div>
                      </td>
                      <td>
                        <span class="badge bg-primary-lt c-primary">${escapeHtml(d.courierName || "Courier")}</span>
                        ${d.trackingId ? `<div style="font-size:11px; font-family:monospace; margin-top:2px;">ID: ${escapeHtml(d.trackingId)}</div>` : ""}
                        ${d.deliveryManName ? `<div style="font-size:10.5px; color:var(--text-muted);">🛵 ${escapeHtml(d.deliveryManName)} (${escapeHtml(d.deliveryManPhone || "")})</div>` : ""}
                      </td>
                      <td style="text-align:right; font-family:monospace;">
                        <div style="font-weight:700; color:var(--danger);">COD: ${formatMoney(d.codAmount || 0)}</div>
                        <div style="font-size:10.5px; color:var(--text-muted);">Fee: ${formatMoney(d.deliveryCharge || 0)}</div>
                      </td>
                      <td>
                        <select class="form-control" style="height:28px; font-size:11px; font-weight:700; width:115px; padding:2px 6px;" onchange="App.updateDeliveryStatus('${d.id}', this.value)">
                          ${["Pending", "In Transit", "Delivered", "Returned"].map(st => `<option value="${st}" ${d.status === st ? 'selected' : ''}>${st}</option>`).join("")}
                        </select>
                      </td>
                      <td style="text-align:right;">
                        <div style="display:flex; justify-content:flex-end; gap:4px;">
                          <button type="button" class="btn btn-xs btn-outline" onclick="App.openDeliverySlipPrintPreview('${d.id}')" title="Print Slip">🖨️</button>
                          <button type="button" class="btn btn-xs btn-outline" style="color:#25D366;" onclick="App.shareDeliveryWhatsApp('${d.id}')" title="WhatsApp Tracking">💬</button>
                          <button type="button" class="btn btn-xs btn-outline" onclick="App.openAddDeliveryModal('${d.id}')" title="Edit">✏️</button>
                        </div>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:12px;">${deliveriesPaginationHtml}</div>
          `}
        </div>
      `);
    };

    window.App.updateDeliveryStatus = async function(deliveryId, newStatus) {
      const d = await dbGet("deliveries", deliveryId);
      if (!d) return;
      if ((newStatus === "Delivered" || newStatus === "Returned") && d.status !== newStatus) {
        this.openDeliveryStatusConfirmModal(d, newStatus);
        return;
      }
      d.status = newStatus;
      d.updatedAt = new Date().toISOString();
      await dbPut("deliveries", d);
      showToast(_txt(`Delivery status updated to ${newStatus}`, `ডেলিভারি স্ট্যাটাস আপডেট হয়েছে: ${newStatus}`), "success");
      if (this.currentView === "deliveries" || this.currentView === "invoices") {
        this.renderDeliveriesView(document.getElementById("invoicesInlineDeliveryContainer") || document.getElementById("viewContainer"));
      }
    };

    window.App.openDeliveryStatusConfirmModal = async function(d, targetStatus) {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const codAmt = parseFloat(d.codAmount) || 0;
      const dlvFee = parseFloat(d.deliveryCharge) || 0;

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">🚚 ${targetStatus === "Delivered" ? (isBn ? "✅ পার্সেল ডেলিভারি সম্পন্ন ও হিসাব সমন্বয়" : "✅ Confirm Delivery & Ledger Settlement") : (isBn ? "↩️ পার্সেল রিটার্ন ও স্টক ফেরত নিশ্চিতকরণ" : "↩️ Confirm Parcel Return & Stock Restore")}</h3>
          <button class="icon-btn" onclick="App.closeModal(); App.renderDeliveriesView(document.getElementById('invoicesInlineDeliveryContainer') || document.getElementById('viewContainer'));">✕</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color); margin-bottom:12px; font-size:12.5px; line-height:1.5;">
            <div><strong>চালান নং:</strong> #${escapeHtml(d.invoiceNo)} • <strong>কুরিয়ার:</strong> ${escapeHtml(d.courierName)}</div>
            <div><strong>প্রাপক:</strong> ${escapeHtml(d.customerName)} (${escapeHtml(d.customerPhone || "-")})</div>
            <div><strong>কন্ডিশন (COD):</strong> <span style="color:var(--danger); font-weight:700;">${formatMoney(codAmt)}</span> • <strong>ডেলিভারি চার্জ:</strong> ${formatMoney(dlvFee)}</div>
          </div>

          ${targetStatus === "Delivered" ? `
            <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:14px;">
              <label style="display:flex; align-items:flex-start; gap:8px; cursor:pointer; background:var(--success-lt); padding:10px; border-radius:8px; border:1px solid var(--success);">
                <input type="checkbox" id="dlvConfirmSettleCod" ${codAmt > 0 ? 'checked' : ''} style="margin-top:3px; width:16px; height:16px;" />
                <div style="font-size:12px;">
                  <div style="font-weight:700; color:var(--success);">${isBn ? `কন্ডিশনের টাকা (${formatMoney(codAmt)}) ক্যাশ আদায় ও বকেয়া সমন্বয় করুন` : `Collect COD (${formatMoney(codAmt)}) & Settle Invoice Due`}</div>
                  <div style="color:var(--text-muted); font-size:11px;">${isBn ? "চালানের বকেয়া পরিশোধিত হবে এবং কাস্টমারের বকেয়া খাতা থেকে স্বয়ংক্রিয়ভাবে কমে যাবে।" : "Marks linked invoice as paid and reduces customer due balance."}</div>
                </div>
              </label>

              <label style="display:flex; align-items:flex-start; gap:8px; cursor:pointer; background:var(--bg-surface); padding:10px; border-radius:8px; border:1px solid var(--border-color);">
                <input type="checkbox" id="dlvConfirmExpenseFee" ${dlvFee > 0 ? 'checked' : ''} style="margin-top:3px; width:16px; height:16px;" />
                <div style="font-size:12px;">
                  <div style="font-weight:700;">${isBn ? `কুরিয়ার / ডেলিভারি চার্জ (${formatMoney(dlvFee)}) খরচের খাতায় যুক্ত করুন` : `Record Delivery Fee (${formatMoney(dlvFee)}) in Expenses`}</div>
                  <div style="color:var(--text-muted); font-size:11px;">${isBn ? "দোকানের কুরিয়ার খরচ হিসেবে খরচের খাতায় লিপিবদ্ধ হবে।" : "Adds courier fee to daily store expenses."}</div>
                </div>
              </label>
            </div>
          ` : `
            <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:14px;">
              <label style="display:flex; align-items:flex-start; gap:8px; cursor:pointer; background:var(--warning-lt); padding:10px; border-radius:8px; border:1px solid var(--warning);">
                <input type="checkbox" id="dlvConfirmRestoreStock" checked style="margin-top:3px; width:16px; height:16px;" />
                <div style="font-size:12px;">
                  <div style="font-weight:700; color:#b45309;">${isBn ? "চালানের পণ্যগুলো পুনরায় ইনভেন্টরি স্টকে ফেরত যোগ করুন এবং বকেয়া বাতিল করুন" : "Restore Invoice Items to Stock & Cancel Invoice Due"}</div>
                  <div style="color:var(--text-muted); font-size:11px;">${isBn ? "পণ্যগুলো স্টকে ফিরে আসবে (কম্বো প্যাকসহ) এবং কাস্টমারের বকেয়া সমন্বয় হবে।" : "Restores product stock and reverses unpaid customer due."}</div>
                </div>
              </label>

              <label style="display:flex; align-items:flex-start; gap:8px; cursor:pointer; background:var(--bg-surface); padding:10px; border-radius:8px; border:1px solid var(--border-color);">
                <input type="checkbox" id="dlvConfirmReturnFee" ${dlvFee > 0 ? 'checked' : ''} style="margin-top:3px; width:16px; height:16px;" />
                <div style="font-size:12px;">
                  <div style="font-weight:700;">${isBn ? `রিটার্ন কুরিয়ার চার্জ (${formatMoney(dlvFee)}) খরচের খাতায় যুক্ত করুন` : `Record Return Courier Fee (${formatMoney(dlvFee)}) in Expenses`}</div>
                </div>
              </label>
            </div>
          `}

          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-outline" style="flex:1; font-weight:700;" onclick="App.closeModal(); App.renderDeliveriesView(document.getElementById('invoicesInlineDeliveryContainer') || document.getElementById('viewContainer'));">${isBn ? "বাতিল" : "Cancel"}</button>
            <button type="button" class="btn btn-primary" style="flex:1.5; font-weight:700;" onclick="App.confirmDeliveryStatusUpdate('${d.id}', '${targetStatus}')">✅ ${isBn ? "নিশ্চিত ও সমন্বয় করুন" : "Confirm & Sync"}</button>
          </div>
        </div>
      `;
      this.openModal(html);
    };

    window.App.confirmDeliveryStatusUpdate = async function(deliveryId, targetStatus) {
      const d = await dbGet("deliveries", deliveryId);
      if (!d) return;
      const nowIso = new Date().toISOString();
      const codAmt = parseFloat(d.codAmount) || 0;
      const dlvFee = parseFloat(d.deliveryCharge) || 0;

      if (targetStatus === "Delivered") {
        const settleCod = !!document.getElementById("dlvConfirmSettleCod")?.checked;
        const recordFee = !!document.getElementById("dlvConfirmExpenseFee")?.checked;

        if (settleCod && codAmt > 0 && d.invoiceNo) {
          const inv = await dbGet("invoices", d.invoiceNo) || (await dbGetAll("invoices")).find(i => i.invoiceNo === d.invoiceNo);
          if (inv) {
            const settleAmt = Math.min(codAmt, parseFloat(inv.dueAmount) || codAmt);
            inv.paidAmount = roundMoney((parseFloat(inv.paidAmount) || 0) + settleAmt);
            inv.dueAmount = Math.max(0, roundMoney((parseFloat(inv.dueAmount) || 0) - settleAmt));
            inv.updatedAt = nowIso;
            await dbPut("invoices", inv);
            await dbPut("sales", inv);
          }
          if (d.customerId || (inv && inv.customerId)) {
            const cid = d.customerId || inv.customerId;
            const cust = await dbGet("customers", cid);
            if (cust) {
              const prevDue = parseFloat(cust.dueBalance) || 0;
              const newDue = Math.max(0, roundMoney(prevDue - codAmt));
              cust.dueBalance = newDue;
              cust.updatedAt = nowIso;
              await dbPut("customers", cust);

              await dbPut("customerPayments", {
                id: "CPAY-COD-" + Date.now(),
                customerId: cust.id,
                customerName: cust.name,
                amount: codAmt,
                paymentMethod: "Cash",
                previousDue: prevDue,
                newDue: newDue,
                notes: `Courier COD Collected (#${d.invoiceNo} - ${d.courierName})`,
                date: nowIso,
                createdAt: nowIso
              });
            }
          }
        }

        if (recordFee && dlvFee > 0) {
          await dbPut("expenses", {
            id: "EXP-DLV-" + Date.now(),
            category: "Courier & Delivery Charge",
            title: `ডেলিভারি চার্জ: #${d.invoiceNo} (${d.courierName})`,
            amount: dlvFee,
            paymentMethod: "Cash",
            notes: `Recipient: ${d.customerName}`,
            date: nowIso.slice(0, 10),
            createdAt: nowIso
          });
        }
      } else if (targetStatus === "Returned") {
        const restoreStock = !!document.getElementById("dlvConfirmRestoreStock")?.checked;
        const recordReturnFee = !!document.getElementById("dlvConfirmReturnFee")?.checked;

        if (restoreStock && d.invoiceNo && !d.stockRestored) {
          const inv = await dbGet("invoices", d.invoiceNo) || (await dbGetAll("invoices")).find(i => i.invoiceNo === d.invoiceNo);
          if (inv && Array.isArray(inv.items)) {
            for (const item of inv.items) {
              const p = await dbGet("products", item.productId);
              if (p) {
                const prevStock = parseFloat(p.currentStock) || 0;
                const changeQty = parseFloat(item.quantity) || 0;
                p.currentStock = roundMoney(prevStock + changeQty);
                p.updatedAt = nowIso;
                await dbPut("products", p);

                await dbPut("stockMovements", {
                  id: "SM-DLVRET-" + Date.now() + "-" + Math.random().toString(36).substr(2, 4),
                  productId: p.id,
                  productName: p.name,
                  type: "Return",
                  previousStock: prevStock,
                  changeQty: changeQty,
                  newStock: p.currentStock,
                  reason: `Returned Courier Delivery #${d.invoiceNo} (${d.courierName})`,
                  referenceId: d.invoiceNo,
                  date: nowIso,
                  createdAt: nowIso
                });

                if (p.isComboPack && Array.isArray(p.comboItems)) {
                  for (const ci of p.comboItems) {
                    const cp = await dbGet("products", ci.productId);
                    if (cp) {
                      const childPrev = parseFloat(cp.currentStock) || 0;
                      const childRestore = ((parseFloat(ci.qty) || 1) * changeQty);
                      cp.currentStock = roundMoney(childPrev + childRestore);
                      cp.updatedAt = nowIso;
                      await dbPut("products", cp);

                      await dbPut("stockMovements", {
                        id: "SM-DLVRET-CMB-" + Date.now() + "-" + Math.random().toString(36).substr(2, 4),
                        productId: cp.id,
                        productName: cp.name,
                        type: "Return",
                        previousStock: childPrev,
                        changeQty: childRestore,
                        newStock: cp.currentStock,
                        reason: `Returned Combo Child Item (${p.name}) - Courier #${d.invoiceNo}`,
                        referenceId: d.invoiceNo,
                        date: nowIso,
                        createdAt: nowIso
                      });
                    }
                  }
                }
              }
            }
            const unpaidDue = parseFloat(inv.dueAmount) || 0;
            if (unpaidDue > 0 && inv.customerId) {
              const cust = await dbGet("customers", inv.customerId);
              if (cust) {
                cust.dueBalance = Math.max(0, roundMoney((parseFloat(cust.dueBalance) || 0) - unpaidDue));
                cust.updatedAt = nowIso;
                await dbPut("customers", cust);
              }
            }
            inv.dueAmount = 0;
            inv.status = "Returned";
            inv.updatedAt = nowIso;
            await dbPut("invoices", inv);
            await dbPut("sales", inv);
            d.stockRestored = true;
          }
        }

        if (recordReturnFee && dlvFee > 0) {
          await dbPut("expenses", {
            id: "EXP-DLVRET-" + Date.now(),
            category: "Courier & Delivery Charge",
            title: `পার্সেল রিটার্ন চার্জ: #${d.invoiceNo} (${d.courierName})`,
            amount: dlvFee,
            paymentMethod: "Cash",
            notes: `Returned Parcel: ${d.customerName}`,
            date: nowIso.slice(0, 10),
            createdAt: nowIso
          });
        }
      }

      d.status = targetStatus;
      d.updatedAt = nowIso;
      await dbPut("deliveries", d);
      this.closeModal();
      showToast(_txt(`Delivery marked as ${targetStatus} & accounts synced!`, `ডেলিভারি '${targetStatus}' হিসেবে আপডেট ও হিসাব সমন্বয় সম্পন্ন হয়েছে!`), "success");
      if (this.currentView === "deliveries" || this.currentView === "invoices") {
        this.renderDeliveriesView(document.getElementById("invoicesInlineDeliveryContainer") || document.getElementById("viewContainer"));
      }
    };

    window.App.openAddDeliveryModal = async function(deliveryId = null) {
      const d = deliveryId ? await dbGet("deliveries", deliveryId) : null;
      const isBn = ((window.App?.currentLang || "en") === "bn");

      const allCategories = await dbGetAll("categories") || [];
      const courierCats = allCategories.filter(c => c.type === "courier");
      const defaultCourierNames = ["Steadfast", "Pathao", "RedX", "Paperfly", "Sundarban Courier", "SA Paribahan", "Own Delivery Man"];
      const courierList = courierCats.length > 0 ? courierCats.map(c => c.name) : defaultCourierNames;
      if (d && d.courierName && !courierList.includes(d.courierName)) {
        courierList.unshift(d.courierName);
      }

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">🚚 ${d ? (isBn ? "ডেলিভারি তথ্য সম্পাদনা" : "Edit Delivery") : (isBn ? "নতুন কুরিয়ার / হোম ডেলিভারি বুকিং" : "New Delivery Order")}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <form onsubmit="event.preventDefault(); App.saveDeliveryForm('${d ? d.id : ''}');">
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label">${isBn ? "ইনভয়েস নং:" : "Invoice No:"}</label>
                <input type="text" id="dlvInvNo" class="form-control" value="${escapeHtml(d ? d.invoiceNo : '')}" placeholder="e.g. INV-1001" />
              </div>
              <div class="form-group">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                  <label class="form-label" style="margin-bottom:0;">${isBn ? "কুরিয়ার সার্ভিস:" : "Courier Service:"}</label>
                  <a href="javascript:void(0)" onclick="App.openQuickAddCategoryModal('courier')" style="font-size:11px; color:var(--primary); font-weight:700;">+ ${isBn ? "নতুন কুরিয়ার" : "New"}</a>
                </div>
                <select id="dlvCourier" class="form-control" style="font-weight:600;">
                  ${courierList.map(c => `<option value="${escapeHtml(c)}" ${d && d.courierName === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join("")}
                </select>
              </div>
            </div>
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label">${isBn ? "প্রাপকের নাম *:" : "Recipient Name *:"}</label>
                <input type="text" id="dlvName" class="form-control" value="${escapeHtml(d ? d.customerName : '')}" required />
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "মোবাইল নম্বর *:" : "Phone Number *:"}</label>
                <input type="text" id="dlvPhone" class="form-control" value="${escapeHtml(d ? d.customerPhone : '')}" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">${isBn ? "ডেলিভারি ঠিকানা *:" : "Delivery Address *:"}</label>
              <input type="text" id="dlvAddr" class="form-control" value="${escapeHtml(d ? d.address : '')}" required />
            </div>
            <div class="grid-3">
              <div class="form-group">
                <label class="form-label">${isBn ? "ট্র্যাকিং আইডি:" : "Tracking ID:"}</label>
                <input type="text" id="dlvTrack" class="form-control" value="${escapeHtml(d ? d.trackingId : '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "কন্ডিশন (COD ৳):" : "COD Amount (৳):"}</label>
                <input type="number" step="any" id="dlvCod" class="form-control" value="${d ? (d.codAmount || 0) : 0}" />
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "ডেলিভারি চার্জ (৳):" : "Delivery Charge (৳):"}</label>
                <input type="number" step="any" id="dlvFee" class="form-control" value="${d ? (d.deliveryCharge || 60) : 60}" />
              </div>
            </div>
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label">${isBn ? "ডেলিভারি ম্যানের নাম:" : "Delivery Man Name:"}</label>
                <input type="text" id="dlvManName" class="form-control" value="${escapeHtml(d ? (d.deliveryManName || '') : '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "ডেলিভারি ম্যানের ফোন:" : "Delivery Man Phone:"}</label>
                <input type="text" id="dlvManPhone" class="form-control" value="${escapeHtml(d ? (d.deliveryManPhone || '') : '')}" />
              </div>
            </div>
            <button type="submit" class="btn btn-primary btn-block" style="margin-top:14px; font-weight:700;">💾 ${isBn ? "ডেলিভারি সংরক্ষণ করুন" : "Save Delivery"}</button>
          </form>
        </div>
      `;
      this.openModal(html);
    };

    window.App.saveDeliveryForm = async function(existingId) {
      const existing = existingId ? await dbGet("deliveries", existingId) : null;
      const nowIso = new Date().toISOString();
      const rec = {
        ...(existing || {}),
        id: existingId || ("DLV-" + Date.now()),
        invoiceNo: (document.getElementById("dlvInvNo")?.value || "").trim() || "DIRECT",
        courierName: document.getElementById("dlvCourier")?.value || "Steadfast",
        customerName: (document.getElementById("dlvName")?.value || "").trim(),
        customerPhone: (document.getElementById("dlvPhone")?.value || "").trim(),
        address: (document.getElementById("dlvAddr")?.value || "").trim(),
        trackingId: (document.getElementById("dlvTrack")?.value || "").trim(),
        codAmount: parseFloat(document.getElementById("dlvCod")?.value) || 0,
        deliveryCharge: parseFloat(document.getElementById("dlvFee")?.value) || 0,
        deliveryManName: (document.getElementById("dlvManName")?.value || "").trim(),
        deliveryManPhone: (document.getElementById("dlvManPhone")?.value || "").trim(),
        status: existing ? existing.status : "Pending",
        createdAt: existing ? existing.createdAt : nowIso,
        updatedAt: nowIso
      };
      await dbPut("deliveries", rec);
      this.closeModal();
      showToast(_txt("Delivery saved", "ডেলিভারি রেকর্ড সংরক্ষিত হয়েছে"), "success");
      if (this.currentView === "deliveries" || this.currentView === "invoices") {
        this.renderDeliveriesView(document.getElementById("invoicesInlineDeliveryContainer") || document.getElementById("viewContainer"));
      }
    };

    window.App.openDeliverySlipPrintPreview = async function(deliveryId) {
      const d = await dbGet("deliveries", deliveryId);
      if (!d) return;
      const shopName = this.settings?.shopName || "মেসার্স জেনারেল স্টোর";
      const shopPhone = this.settings?.shopPhone || "";
      this.openPrintPreviewModal({
        title: _txt("Parcel Shipping Label", "পার্সেল শিপিং লেবেল"),
        docTitle: `Shipping_Slip_${d.id}`,
        defaultFormat: "thermal-80",
        renderHtml: (format, opts = {}) => {
          const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
          return `
          <div style="font-family:system-ui, sans-serif; padding:10px; color:#000; border:2px solid #000; border-radius:6px;">
            <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:6px; margin-bottom:8px;">
              <div style="font-size:16px; font-weight:700;">🚚 ${escapeHtml(d.courierName)}</div>
              ${d.trackingId ? `<div style="font-size:13px; font-weight:700; font-family:monospace;">${isBn ? "ট্র্যাকিং:" : "Tracking:"} ${escapeHtml(d.trackingId)}</div>` : ""}
            </div>
            <div style="font-size:12px; line-height:1.5; margin-bottom:8px;">
              <div style="font-size:10px; font-weight:700; text-transform:uppercase; color:#555;">${isBn ? "প্রাপক:" : "Deliver To:"}</div>
              <div style="font-size:15px; font-weight:700;">${escapeHtml(d.customerName)}</div>
              <div style="font-size:13px; font-weight:700;">📞 ${escapeHtml(d.customerPhone)}</div>
              <div style="font-weight:600;">📍 ${escapeHtml(d.address)}</div>
            </div>
            <div style="border-top:2px dashed #000; border-bottom:2px dashed #000; padding:6px 0; margin:6px 0; text-align:center;">
              <div style="font-size:11px; font-weight:700;">${isBn ? "ক্যাশ অন ডেলিভারি (কন্ডিশন):" : "Cash on Delivery (COD):"}</div>
              <div style="font-size:18px; font-weight:700;">${formatMoney(d.codAmount || 0)}</div>
            </div>
            <div style="font-size:10.5px; color:#333;">
              <div><strong>${isBn ? "প্রেরক:" : "From:"}</strong> ${escapeHtml(shopName)} (${escapeHtml(shopPhone)})</div>
              <div><strong>${isBn ? "রেফারেন্স চালান:" : "Ref Invoice:"}</strong> #${escapeHtml(d.invoiceNo)}</div>
            </div>
          </div>
          `;
        }
      });
    };

    window.App.shareDeliveryWhatsApp = async function(deliveryId) {
      const d = await dbGet("deliveries", deliveryId);
      if (!d) return;
      let phone = (d.customerPhone || "").replace(/[^0-9]/g, "");
      if (phone.startsWith("01")) phone = "88" + phone;
      const shopName = this.settings?.shopName || "আমাদের দোকান";
      const msg = encodeURIComponent(`প্রিয় ${d.customerName},\n${shopName} থেকে আপনার অর্ডার (#${d.invoiceNo}) কুরিয়ারে পাঠানো হয়েছে।\n🚚 কুরিয়ার: ${d.courierName}\n🔢 ট্র্যাকিং আইডি: ${d.trackingId || "প্রক্রিয়াধীন"}\n💰 কন্ডিশন (COD): ${formatMoney(d.codAmount || 0)}\nধন্যবাদ!`);
      const link = document.createElement("a");
      link.href = phone ? `https://wa.me/${phone}?text=${msg}` : `https://wa.me/?text=${msg}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
    };

    // ============================================================================
    // 7. UNIFIED ESC/POS DIRECT THERMAL PRINTER ENGINE
    // Supports: WebUSB, WebBluetooth (BLE), WebSerial/COM, LAN/Wi-Fi TCP (9100),
    // and Android Native Bridge (Bluetooth Classic SPP + USB OTG).
    // ============================================================================
    window.App._escPosBytesToBase64 = function(bytes) {
      let binary = "";
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
      }
      return btoa(binary);
    };

    window.App.hasAndroidThermalBridge = function() {
      try {
        return typeof window !== "undefined" && !!(window.AndroidThermalBridge && typeof window.AndroidThermalBridge.writeBase64 === "function");
      } catch (_) {
        return false;
      }
    };

    window.App.loadThermalPrinterConfig = function() {
      const defaults = {
        paperWidthMm: 80, // 58 | 80
        printMode: "raster", // 'raster' (Bengali + Logo + QR) | 'text' (Fast ASCII)
        autoCut: true,
        openCashDrawer: false,
        autoPrintOnPosSale: false,
        includeImages: true,
        feedLines: 3,
        baudRate: 9600,
        networkHost: "",
        networkPort: 9100,
        lastConnType: "",
        lastUsbVendorId: null,
        lastUsbProductId: null,
        lastUsbName: "",
        lastSerialVendorId: null,
        lastSerialProductId: null,
        lastAndroidBtAddress: "",
        lastAndroidBtName: "",
        lastAndroidUsbVendorId: null,
        lastAndroidUsbProductId: null,
        lastAndroidUsbName: ""
      };
      try {
        const raw = localStorage.getItem("smp_escpos_printer_config");
        if (raw) {
          const parsed = JSON.parse(raw);
          return { ...defaults, ...parsed };
        }
      } catch (err) {
        console.warn("Could not read thermal printer config:", err);
      }
      return defaults;
    };

    window.App.saveThermalPrinterConfig = function(patch = {}) {
      const current = this.loadThermalPrinterConfig();
      const updated = { ...current, ...patch };
      this.thermalPrinterConfig = updated;
      try {
        localStorage.setItem("smp_escpos_printer_config", JSON.stringify(updated));
      } catch (err) {
        console.warn("Could not persist thermal printer config:", err);
      }
      return updated;
    };

    window.App.thermalPrinterConfig = window.App.loadThermalPrinterConfig();

    window.App.thermalPrinterConn = {
      type: null, // 'usb' | 'bluetooth' | 'serial' | 'network' | 'android-bt' | 'android-usb'
      deviceName: "",
      usbDevice: null,
      usbInterface: 0,
      usbEndpoint: 1,
      btDevice: null,
      btCharacteristic: null,
      serialPort: null,
      networkHost: "",
      networkPort: 9100,
      androidAddress: ""
    };

    window.App._pendingEscPosReceiptText = "";
    window.App._pendingEscPosReceiptItems = null;
    window.App._returnToPrintPreviewState = null;

    window.App.isDirectThermalPrinterConnected = function() {
      const conn = this.thermalPrinterConn;
      if (!conn || !conn.type) return false;
      if (conn.type === "usb") {
        return !!(conn.usbDevice && conn.usbDevice.opened === true);
      }
      if (conn.type === "bluetooth") {
        return !!(conn.btCharacteristic && conn.btDevice && conn.btDevice.gatt && conn.btDevice.gatt.connected === true);
      }
      if (conn.type === "serial") {
        return !!(conn.serialPort && conn.serialPort.writable);
      }
      if (conn.type === "network") {
        return !!(conn.networkHost && /^(\d{1,3}\.){3}\d{1,3}$/.test(conn.networkHost));
      }
      if (conn.type === "android-bt" || conn.type === "android-usb") {
        if (!this.hasAndroidThermalBridge()) return false;
        try {
          if (typeof window.AndroidThermalBridge.getStatus === "function") {
            const st = JSON.parse(window.AndroidThermalBridge.getStatus() || "{}");
            return !!st.connected;
          }
        } catch (_) {}
        return !!conn.deviceName;
      }
      return false;
    };

    window.App.syncThermalPrinterStateFlags = function() {
      const conn = this.thermalPrinterConn || {};
      this._usbPrinterDevice = conn.usbDevice || null;
      this._btPrinterCharacteristic = conn.btCharacteristic || null;
      this._serialPrinterPort = conn.serialPort || null;

      const badge = document.getElementById("settingsThermalStatusBadge");
      if (badge) {
        const isBn = ((window.App?.currentLang || "en") === "bn");
        const connected = this.isDirectThermalPrinterConnected();
        const typeLabel = (conn.type || "").toUpperCase().replace("-", " ");
        badge.className = `badge ${connected ? "bg-success-lt c-success" : "bg-neutral-lt"}`;
        badge.textContent = connected
          ? `${isBn ? "সংযুক্ত:" : "Connected:"} ${conn.deviceName || "POS Printer"} (${typeLabel})`
          : (isBn ? "সংযুক্ত নয়" : "Not Connected");
      }
    };

    window.App._capturePendingEscPosFromDom = function(paperEl) {
      if (!paperEl) return;
      const cfgNow = this.loadThermalPrinterConfig();
      const charWidth = cfgNow.paperWidthMm === 58 ? 32 : 48;
      this._pendingEscPosReceiptText = this.extractFormattedReceiptTextFromDom(paperEl, charWidth);
      this._pendingEscPosReceiptItems = this.extractFormattedReceiptItemsFromDom(paperEl, charWidth);
      if (this.printPreviewState) {
        this._returnToPrintPreviewState = { ...this.printPreviewState };
      }
    };

    window.App.openThermalPrinterModal = function() {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const existingPaper = document.getElementById("printPreviewPaper");
      if (existingPaper) {
        this._capturePendingEscPosFromDom(existingPaper);
      }

      const conn = this.thermalPrinterConn;
      const cfg = this.loadThermalPrinterConfig();
      const isConnected = this.isDirectThermalPrinterConnected();
      const hasAndroid = this.hasAndroidThermalBridge();
      const hasUsb = typeof navigator !== "undefined" && !!navigator.usb;
      const hasBt = typeof navigator !== "undefined" && !!navigator.bluetooth;
      const hasSerial = typeof navigator !== "undefined" && !!navigator.serial;
      const isInsecureHttp = typeof window !== "undefined" && window.isSecureContext === false && !hasAndroid;
      const hasPending = !!(this._pendingEscPosReceiptText || (this._pendingEscPosReceiptItems && this._pendingEscPosReceiptItems.length));

      let androidBtHtml = "";
      let androidUsbHtml = "";
      if (hasAndroid) {
        try {
          if (typeof window.AndroidThermalBridge.getPairedBluetoothPrinters === "function") {
            const btRes = JSON.parse(window.AndroidThermalBridge.getPairedBluetoothPrinters() || "{}");
            if (btRes.needPermission) {
              androidBtHtml = `<div style="font-size:11.5px; color:var(--warning); margin-top:4px;">${isBn ? "Android Settings থেকে Bluetooth (Nearby Devices) পারমিশন দিন, তারপর আবার খুলুন।" : "Grant Bluetooth (Nearby Devices) permission in Android Settings and reopen."}</div>`;
            } else if (Array.isArray(btRes.devices) && btRes.devices.length) {
              androidBtHtml = btRes.devices.map(d => `
                <button type="button" class="btn btn-xs btn-outline" style="margin:3px 4px 0 0; font-weight:600;"
                  data-address="${escapeHtml(String(d.address || ""))}" data-name="${escapeHtml(String(d.name || "BT Printer"))}"
                  onclick="App.connectAndroidBluetoothPrinter(this.dataset.address, this.dataset.name)">
                  ${escapeHtml(d.name || "BT Printer")} (${escapeHtml(d.address || "")})
                </button>`).join("");
            } else {
              androidBtHtml = `<div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">${isBn ? "কোনো পেয়ার করা Bluetooth প্রিন্টার পাওয়া যায়নি।" : "No paired Bluetooth printers found. Pair in Android Bluetooth Settings first."}</div>`;
            }
          }
        } catch (err) {
          console.warn("Android BT list failed:", err);
        }
        try {
          if (typeof window.AndroidThermalBridge.getUsbPrinters === "function") {
            const usbRes = JSON.parse(window.AndroidThermalBridge.getUsbPrinters() || "{}");
            if (Array.isArray(usbRes.devices) && usbRes.devices.length) {
              androidUsbHtml = usbRes.devices.map(d => `
                <button type="button" class="btn btn-xs btn-outline" style="margin:3px 4px 0 0; font-weight:600;"
                  data-vendor="${Number(d.vendorId) || 0}" data-product="${Number(d.productId) || 0}" data-name="${escapeHtml(String(d.productName || "USB Printer"))}"
                  onclick="App.connectAndroidUsbPrinter(Number(this.dataset.vendor), Number(this.dataset.product), this.dataset.name)">
                  ${escapeHtml(d.productName || "USB Thermal Printer")}
                </button>`).join("");
            } else {
              androidUsbHtml = `<div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">${isBn ? "কোনো USB OTG প্রিন্টার শনাক্ত হয়নি।" : "No USB OTG thermal printers detected."}</div>`;
            }
          }
        } catch (err) {
          console.warn("Android USB list failed:", err);
        }
      }

      const typeLabel = (conn.type || "").toUpperCase().replace("-", " ");
      const baudOptions = [9600, 19200, 38400, 57600, 115200];

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">${isBn ? "থার্মাল প্রিন্টার কনফিগারেশন (ESC/POS)" : "Thermal Printer Configuration (ESC/POS)"}</h3>
          <div style="display:flex; gap:6px; align-items:center;">
            ${this._returnToPrintPreviewState ? `
              <button type="button" class="btn btn-xs btn-outline" style="font-weight:700;" onclick="App.restoreSavedPrintPreviewFromThermal()">
                ${isBn ? "প্রিভিউতে ফিরুন" : "Back to Preview"}
              </button>
            ` : ""}
            <button class="icon-btn" onclick="App.closeModal()">×</button>
          </div>
        </div>
        <div class="modal-body" style="max-width:600px;">
          <!-- Connection Status Banner -->
          <div style="background:${isConnected ? 'var(--success-lt)' : 'var(--bg-surface-alt)'}; border:1px solid ${isConnected ? 'var(--success)' : 'var(--border-color)'}; border-radius:8px; padding:11px 14px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
            <div>
              <div style="font-size:13px; font-weight:700; color:${isConnected ? 'var(--success)' : 'var(--text-main)'};">
                ${isConnected
                  ? `${isBn ? 'সংযুক্ত প্রিন্টার:' : 'Connected:'} ${escapeHtml(conn.deviceName)} [${typeLabel}]`
                  : (isBn ? 'বর্তমানে কোনো ডিরেক্ট থার্মাল প্রিন্টার সংযুক্ত নেই' : 'No direct thermal printer connected')}
              </div>
              <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">
                ${isBn
                  ? "৫৮ মিমি ও ৮০ মিমি ESC/POS প্রিন্টারে বাংলা ফন্ট, দোকানের লোগো ও QR কোড সরাসরি প্রিন্ট হয়।"
                  : "Supports 58mm & 80mm ESC/POS printers with Bengali raster text, shop logo, and QR code."}
              </div>
            </div>
            ${isConnected ? `<button type="button" class="btn btn-xs btn-outline c-danger" style="font-weight:700;" onclick="App.disconnectThermalPrinter()">${isBn ? "সংযোগ বিচ্ছিন্ন" : "Disconnect"}</button>` : ""}
          </div>

          ${isInsecureHttp ? `
            <div style="background:rgba(217, 119, 6, 0.08); border:1px solid rgba(217, 119, 6, 0.35); border-radius:8px; padding:9px 12px; margin-bottom:12px; font-size:11.5px; color:var(--text-main); line-height:1.45;">
              <strong>${isBn ? "LAN HTTP নোট:" : "LAN HTTP Notice:"}</strong>
              ${isBn
                ? "এই ঠিকানায় (HTTP) ব্রাউজার নিরাপত্তার কারণে WebUSB, WebBluetooth ও WebSerial বন্ধ রাখে। নিচের Wi-Fi/LAN প্রিন্টার (TCP 9100) ব্যবহার করুন অথবা HTTPS / Android APK ব্যবহার করুন।"
                : "Browsers disable WebUSB, WebBluetooth, and WebSerial on non-HTTPS LAN origins. Use the LAN/Network Printer (TCP 9100) below, HTTPS, or the Android APK."}
            </div>
          ` : ""}

          ${hasPending ? `
            <div style="background:rgba(15, 118, 110, 0.06); border:1px dashed var(--primary); border-radius:8px; padding:9px 12px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <div style="font-size:12px; font-weight:700; color:var(--primary);">
                ${isBn ? "প্রিন্ট প্রিভিউর রসিদটি ডিরেক্ট প্রিন্টের জন্য প্রস্তুত" : "Receipt from Print Preview is ready for ESC/POS print"}
              </div>
              <button type="button" class="btn btn-xs btn-primary" style="font-weight:700;" onclick="App.executeDirectEscPosPrint('PENDING')">
                ${isBn ? "এই রসিদটি প্রিন্ট করুন" : "Print Pending Receipt"}
              </button>
            </div>
          ` : ""}

          ${hasAndroid ? `
            <!-- Android Native Bridge (Bluetooth Classic SPP & USB OTG) -->
            <div style="background:var(--bg-surface-alt); border:1px solid rgba(15, 118, 110, 0.32); border-radius:8px; padding:11px 12px; margin-bottom:12px;">
              <div style="font-size:12.5px; font-weight:700; color:var(--primary); margin-bottom:6px;">
                ${isBn ? "Android নেটিভ প্রিন্টার (Bluetooth Classic SPP ও USB OTG)" : "Android Native Printers (Bluetooth Classic SPP & USB OTG)"}
              </div>
              <div style="margin-bottom:6px;">
                <div style="font-size:11px; font-weight:700; color:var(--text-muted);">${isBn ? "পেয়ার করা Bluetooth প্রিন্টার:" : "Paired Bluetooth Printers:"}</div>
                ${androidBtHtml}
              </div>
              <div>
                <div style="font-size:11px; font-weight:700; color:var(--text-muted);">${isBn ? "USB OTG প্রিন্টার:" : "USB OTG Printers:"}</div>
                ${androidUsbHtml}
              </div>
            </div>
          ` : `
            <!-- Browser Direct Methods Grid (WebUSB, WebBluetooth, WebSerial) -->
            <div class="grid-3" style="gap:8px; margin-bottom:12px;">
              <button type="button" class="btn btn-outline" style="height:64px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; font-weight:700; border-color:${conn.type === 'usb' ? 'var(--success)' : 'var(--border-color)'}; color:${conn.type === 'usb' ? 'var(--success)' : 'var(--primary)'};" onclick="App.connectUsbThermalPrinter()">
                <span style="font-size:12px;">${isBn ? "USB প্রিন্টার" : "Connect USB"}</span>
                <span style="font-size:10px; color:var(--text-muted); font-weight:600;">${hasUsb ? "WebUSB Ready" : (isBn ? "সমর্থিত নয়" : "Unavailable")}</span>
              </button>
              <button type="button" class="btn btn-outline" style="height:64px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; font-weight:700; border-color:${conn.type === 'bluetooth' ? 'var(--success)' : 'var(--border-color)'}; color:${conn.type === 'bluetooth' ? 'var(--success)' : 'var(--primary)'};" onclick="App.connectBluetoothThermalPrinter()">
                <span style="font-size:12px;">${isBn ? "Bluetooth (BLE)" : "Bluetooth (BLE)"}</span>
                <span style="font-size:10px; color:var(--text-muted); font-weight:600;">${hasBt ? "BLE ESC/POS" : (isBn ? "সমর্থিত নয়" : "Unavailable")}</span>
              </button>
              <button type="button" class="btn btn-outline" style="height:64px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; font-weight:700; border-color:${conn.type === 'serial' ? 'var(--success)' : 'var(--border-color)'}; color:${conn.type === 'serial' ? 'var(--success)' : 'var(--primary)'};" onclick="App.connectSerialThermalPrinter()">
                <span style="font-size:12px;">${isBn ? "Serial / COM" : "Serial / COM"}</span>
                <span style="font-size:10px; color:var(--text-muted); font-weight:600;">${hasSerial ? `${cfg.baudRate || 9600} baud` : (isBn ? "সমর্থিত নয়" : "Unavailable")}</span>
              </button>
            </div>
          `}

          <!-- LAN / Wi-Fi Network Thermal Printer (TCP 9100 Relay) -->
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:8px; padding:11px 12px; margin-bottom:12px;">
            <div style="font-size:12.5px; font-weight:700; color:var(--text-main); margin-bottom:2px;">
              ${isBn ? "Wi-Fi / LAN নেটওয়ার্ক থার্মাল প্রিন্টার (TCP 9100)" : "Wi-Fi / LAN Network Thermal Printer (TCP 9100)"}
            </div>
            <div style="font-size:11px; color:var(--text-muted); margin-bottom:8px;">
              ${isBn ? "যেকোনো ব্রাউজার (Safari, Firefox, মোবাইল বা HTTP LAN) থেকে সার্ভারের মাধ্যমে প্রিন্ট করুন।" : "Works across all browsers (Safari, Firefox, mobile, and HTTP LAN) via the server relay."}
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:end;">
              <div style="flex:1; min-width:160px;">
                <label style="display:block; font-size:11px; font-weight:700; color:var(--text-muted); margin-bottom:3px;">${isBn ? "প্রিন্টার IP ঠিকানা" : "Printer LAN IP"}</label>
                <input type="text" id="thermalNetHostInput" class="form-control" style="height:34px; font-size:12.5px;" placeholder="192.168.1.200" value="${escapeHtml(cfg.networkHost || "")}" />
              </div>
              <div style="width:92px;">
                <label style="display:block; font-size:11px; font-weight:700; color:var(--text-muted); margin-bottom:3px;">${isBn ? "পোর্ট" : "Port"}</label>
                <input type="number" id="thermalNetPortInput" class="form-control" style="height:34px; font-size:12.5px;" min="9100" max="9109" value="${Number(cfg.networkPort) || 9100}" />
              </div>
              <button type="button" class="btn btn-sm btn-outline" style="height:34px; font-weight:700;" onclick="App.testNetworkThermalPrinterConn()">
                ${isBn ? "টেস্ট" : "Test"}
              </button>
              <button type="button" class="btn btn-sm btn-primary" style="height:34px; font-weight:700;" onclick="App.connectNetworkThermalPrinter()">
                ${isBn ? "সংযুক্ত করুন" : "Save & Connect"}
              </button>
            </div>
          </div>

          <!-- ESC/POS Hardware Configuration -->
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:8px; padding:12px; margin-bottom:14px;">
            <div style="font-size:12.5px; font-weight:700; margin-bottom:8px; color:var(--text-main);">
              ${isBn ? "হার্ডওয়্যার ও এনকোডিং সেটিংস" : "Hardware & Encoding Settings"}
            </div>
            <div class="grid-3" style="gap:8px; margin-bottom:10px;">
              <div>
                <label style="display:block; font-size:11px; font-weight:700; color:var(--text-muted); margin-bottom:3px;">${isBn ? "রোলের মাপ" : "Paper Width"}</label>
                <select class="form-control" style="height:34px; font-size:12px; font-weight:700;" onchange="App.saveThermalPrinterConfig({ paperWidthMm: parseInt(this.value, 10) })">
                  <option value="80" ${cfg.paperWidthMm === 80 ? "selected" : ""}>80mm (576 dots)</option>
                  <option value="58" ${cfg.paperWidthMm === 58 ? "selected" : ""}>58mm (384 dots)</option>
                </select>
              </div>
              <div>
                <label style="display:block; font-size:11px; font-weight:700; color:var(--text-muted); margin-bottom:3px;">${isBn ? "প্রিন্ট মোড" : "Encoding Mode"}</label>
                <select class="form-control" style="height:34px; font-size:12px; font-weight:700;" onchange="App.saveThermalPrinterConfig({ printMode: this.value })">
                  <option value="raster" ${cfg.printMode !== "text" ? "selected" : ""}>${isBn ? "Raster (বাংলা + QR)" : "Raster (Unicode/QR)"}</option>
                  <option value="text" ${cfg.printMode === "text" ? "selected" : ""}>${isBn ? "Fast ASCII Text" : "Fast ASCII Text"}</option>
                </select>
              </div>
              <div>
                <label style="display:block; font-size:11px; font-weight:700; color:var(--text-muted); margin-bottom:3px;">${isBn ? "Serial Baud Rate" : "Serial Baud Rate"}</label>
                <select class="form-control" style="height:34px; font-size:12px; font-weight:700;" onchange="App.saveThermalPrinterConfig({ baudRate: parseInt(this.value, 10) })">
                  ${baudOptions.map(b => `<option value="${b}" ${Number(cfg.baudRate || 9600) === b ? "selected" : ""}>${b}</option>`).join("")}
                </select>
              </div>
            </div>

            <div style="display:flex; gap:14px; flex-wrap:wrap; align-items:center; font-size:12px; font-weight:600;">
              <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" ${cfg.autoCut !== false ? "checked" : ""} onchange="App.saveThermalPrinterConfig({ autoCut: this.checked })" />
                <span>${isBn ? "অটো পেপার কাট" : "Auto Paper Cut"}</span>
              </label>
              <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" ${cfg.includeImages !== false ? "checked" : ""} onchange="App.saveThermalPrinterConfig({ includeImages: this.checked })" />
                <span>${isBn ? "লোগো ও QR প্রিন্ট" : "Print Logo & QR"}</span>
              </label>
              <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" ${cfg.openCashDrawer ? "checked" : ""} onchange="App.saveThermalPrinterConfig({ openCashDrawer: this.checked })" />
                <span>${isBn ? "ক্যাশ ড্রয়ার (RJ11)" : "Open Cash Drawer"}</span>
              </label>
              <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" ${cfg.autoPrintOnPosSale ? "checked" : ""} onchange="App.saveThermalPrinterConfig({ autoPrintOnPosSale: this.checked })" />
                <span>${isBn ? "POS বিলে অটো প্রিন্ট" : "Auto Print on POS Sale"}</span>
              </label>
            </div>
          </div>

          <!-- Action Buttons: Test Print & Open Cash Drawer -->
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" style="flex:1; font-weight:700; height:38px;" onclick="App.executeDirectEscPosPrint('TEST_PRINT')">
              ${isBn ? "টেস্ট রসিদ প্রিন্ট করুন" : "Send Test ESC/POS Receipt"}
            </button>
            <button type="button" class="btn btn-outline" style="font-weight:700; height:38px;" onclick="App.kickEscPosCashDrawer()">
              ${isBn ? "ক্যাশ ড্রয়ার খুলুন" : "Open Drawer"}
            </button>
          </div>
        </div>
      `;
      this.openModal(html);
    };

    window.App.restoreSavedPrintPreviewFromThermal = function() {
      const saved = this._returnToPrintPreviewState;
      if (saved && typeof this.openPrintPreviewModal === "function") {
        this.openPrintPreviewModal(saved);
      } else {
        this.closeModal();
      }
    };

    window.App._openUsbDeviceInternal = async function(device) {
      await device.open();
      if (device.configuration === null) await device.selectConfiguration(1);
      let ifaceNum = 0;
      let epNum = 1;
      let foundOut = false;
      for (const iface of (device.configuration?.interfaces || [])) {
        for (const alt of (iface.alternates || [])) {
          const outEp = (alt.endpoints || []).find(e => e.direction === "out");
          if (outEp) {
            ifaceNum = iface.interfaceNumber;
            epNum = outEp.endpointNumber;
            foundOut = true;
            break;
          }
        }
        if (foundOut) break;
      }
      await device.claimInterface(ifaceNum);
      const name = device.productName || device.manufacturerName || "USB Thermal Printer";
      this.thermalPrinterConn = {
        type: "usb",
        deviceName: name,
        usbDevice: device,
        usbInterface: ifaceNum,
        usbEndpoint: epNum,
        btDevice: null,
        btCharacteristic: null,
        serialPort: null,
        networkHost: "",
        networkPort: 9100,
        androidAddress: ""
      };
      this.saveThermalPrinterConfig({
        lastConnType: "usb",
        lastUsbVendorId: device.vendorId || null,
        lastUsbProductId: device.productId || null,
        lastUsbName: name
      });
      this.syncThermalPrinterStateFlags();
      return name;
    };

    window.App.connectUsbThermalPrinter = async function(stayOnPage = false) {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (this.hasAndroidThermalBridge()) {
        this.openThermalPrinterModal();
        return;
      }
      if (!navigator.usb) {
        return showToast(isBn ? "এই ব্রাউজার বা HTTP ঠিকানায় WebUSB সমর্থিত নয়। HTTPS/Chrome অথবা LAN (9100) ব্যবহার করুন।" : "WebUSB unavailable in this browser or HTTP context. Use Chrome on HTTPS or LAN (9100).", "warning");
      }
      try {
        const device = await navigator.usb.requestDevice({ filters: [] });
        const name = await this._openUsbDeviceInternal(device);
        showToast(isBn ? `USB প্রিন্টার সংযুক্ত হয়েছে: ${name}` : `Connected to ${name}`, "success");
        if (stayOnPage && this.currentView === "settings" && typeof renderSettings === "function") {
          renderSettings(document.getElementById("viewContainer"));
        } else {
          this.openThermalPrinterModal();
        }
      } catch (err) {
        if (err && err.name !== "NotFoundError") {
          console.warn("USB printer connect failed:", err);
          showToast(isBn ? "USB প্রিন্টার সংযোগ ব্যর্থ হয়েছে: " + (err.message || "") : "USB Printer connection failed", "warning");
        } else {
          showToast(isBn ? "USB প্রিন্টার নির্বাচন বাতিল করা হয়েছে" : "USB Printer selection cancelled", "info");
        }
      }
    };

    window.App.connectBluetoothThermalPrinter = async function(stayOnPage = false) {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (this.hasAndroidThermalBridge()) {
        this.openThermalPrinterModal();
        return;
      }
      if (!navigator.bluetooth) {
        return showToast(isBn ? "এই ব্রাউজার বা HTTP ঠিকানায় WebBluetooth সমর্থিত নয়। HTTPS/Chrome, Android APK অথবা LAN (9100) ব্যবহার করুন।" : "WebBluetooth unavailable in this browser or HTTP context. Use Chrome on HTTPS, Android APK, or LAN (9100).", "warning");
      }
      try {
        const optionalEscPosServices = [
          "000018f0-0000-1000-8000-00805f9b34fb",
          "0000ff00-0000-1000-8000-00805f9b34fb",
          "0000ffe0-0000-1000-8000-00805f9b34fb",
          "49535343-fe7d-4ae5-8fa9-9fafd205e455",
          "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
          "00001101-0000-1000-8000-00805f9b34fb",
          "0000ae30-0000-1000-8000-00805f9b34fb",
          "0000fee7-0000-1000-8000-00805f9b34fb",
          "6e400001-b5a3-f393-e0a9-e50e24dcca9e"
        ];
        const device = await navigator.bluetooth.requestDevice({
          acceptAllDevices: true,
          optionalServices: optionalEscPosServices
        });
        const server = await device.gatt.connect();
        const services = await server.getPrimaryServices();
        let writeChar = null;
        for (const svc of services) {
          try {
            const chars = await svc.getCharacteristics();
            for (const ch of chars) {
              if (ch.properties.writeWithoutResponse || ch.properties.write) {
                writeChar = ch;
                break;
              }
            }
          } catch (_) {}
          if (writeChar) break;
        }
        if (!writeChar) throw new Error(isBn ? "প্রিন্টারের রাইটেবল সার্ভিস পাওয়া যায়নি" : "No writable GATT characteristic found");

        device.addEventListener("gattserverdisconnected", () => {
          if (window.App.thermalPrinterConn?.btDevice === device) {
            window.App.thermalPrinterConn = { type: null, deviceName: "", usbDevice: null, btDevice: null, btCharacteristic: null, serialPort: null, networkHost: "", networkPort: 9100, androidAddress: "" };
            window.App.syncThermalPrinterStateFlags();
          }
        });

        this.thermalPrinterConn = {
          type: "bluetooth",
          deviceName: device.name || "Bluetooth POS Printer",
          usbDevice: null,
          btDevice: device,
          btCharacteristic: writeChar,
          serialPort: null,
          networkHost: "",
          networkPort: 9100,
          androidAddress: ""
        };
        this.saveThermalPrinterConfig({ lastConnType: "bluetooth" });
        this.syncThermalPrinterStateFlags();
        showToast(isBn ? `Bluetooth প্রিন্টার সংযুক্ত হয়েছে: ${this.thermalPrinterConn.deviceName}` : `Connected to ${this.thermalPrinterConn.deviceName}`, "success");
        if (stayOnPage && this.currentView === "settings" && typeof renderSettings === "function") {
          renderSettings(document.getElementById("viewContainer"));
        } else {
          this.openThermalPrinterModal();
        }
      } catch (err) {
        if (err && err.name !== "NotFoundError") {
          console.warn("Bluetooth printer connect failed:", err);
          showToast(isBn ? "ব্লুটুথ প্রিন্টার সংযোগ ব্যর্থ হয়েছে: " + (err.message || "") : "Bluetooth connection failed", "warning");
        } else {
          showToast(isBn ? "ব্লুটুথ প্রিন্টার নির্বাচন বাতিল করা হয়েছে" : "Bluetooth selection cancelled", "info");
        }
      }
    };

    window.App.connectSerialThermalPrinter = async function(stayOnPage = false) {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!navigator.serial) {
        return showToast(isBn ? "এই ব্রাউজার বা HTTP ঠিকানায় WebSerial সমর্থিত নয়। ডেস্কটপ Chrome/Edge বা LAN (9100) ব্যবহার করুন।" : "WebSerial unavailable in this browser or HTTP context. Use desktop Chrome/Edge or LAN (9100).", "warning");
      }
      try {
        const cfg = this.loadThermalPrinterConfig();
        const port = await navigator.serial.requestPort();
        const baud = parseInt(cfg.baudRate, 10) || 9600;
        await port.open({ baudRate: baud });
        const info = typeof port.getInfo === "function" ? port.getInfo() : {};
        this.thermalPrinterConn = {
          type: "serial",
          deviceName: `Serial / COM (${baud} baud)`,
          usbDevice: null,
          btDevice: null,
          btCharacteristic: null,
          serialPort: port,
          networkHost: "",
          networkPort: 9100,
          androidAddress: ""
        };
        this.saveThermalPrinterConfig({
          lastConnType: "serial",
          lastSerialVendorId: info.usbVendorId || null,
          lastSerialProductId: info.usbProductId || null
        });
        this.syncThermalPrinterStateFlags();
        showToast(isBn ? "Serial/COM থার্মাল প্রিন্টার সংযুক্ত হয়েছে" : "Connected to Serial/COM Printer", "success");
        if (stayOnPage && this.currentView === "settings" && typeof renderSettings === "function") {
          renderSettings(document.getElementById("viewContainer"));
        } else {
          this.openThermalPrinterModal();
        }
      } catch (err) {
        if (err && err.name !== "NotFoundError") {
          console.warn("Serial printer connect failed:", err);
          showToast(isBn ? "Serial পোর্ট সংযোগ ব্যর্থ হয়েছে" : "Serial port connection failed", "warning");
        }
      }
    };

    window.App.testNetworkThermalPrinterConn = async function() {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const host = (document.getElementById("thermalNetHostInput")?.value || "").trim();
      const port = parseInt(document.getElementById("thermalNetPortInput")?.value || "9100", 10) || 9100;
      if (!host) {
        return showToast(isBn ? "প্রিন্টারের LAN IP ঠিকানা লিখুন" : "Enter the printer LAN IP address", "warning");
      }
      if (!window.SelfHostedSync?.testNetworkThermalPrinter) {
        return showToast(isBn ? "নেটওয়ার্ক প্রিন্টার রিলে উপলব্ধ নয়" : "Network printer relay unavailable", "warning");
      }
      showToast(isBn ? "প্রিন্টারের সাথে সংযোগ যাচাই হচ্ছে..." : "Checking printer connection...", "info");
      const res = await window.SelfHostedSync.testNetworkThermalPrinter(host, port);
      if (res.ok) {
        showToast(isBn ? `LAN প্রিন্টার সচল আছে (${host}:${port})` : `LAN printer reachable (${host}:${port})`, "success");
      } else {
        showToast(res.error || (isBn ? "LAN প্রিন্টার পাওয়া যায়নি" : "Could not reach LAN printer"), "danger");
      }
    };

    window.App.connectNetworkThermalPrinter = async function() {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const host = (document.getElementById("thermalNetHostInput")?.value || "").trim();
      const port = parseInt(document.getElementById("thermalNetPortInput")?.value || "9100", 10) || 9100;
      if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(host)) {
        return showToast(isBn ? "সঠিক IPv4 ঠিকানা লিখুন (যেমন 192.168.1.200)" : "Enter a valid LAN IPv4 address (e.g. 192.168.1.200)", "warning");
      }
      if (port < 9100 || port > 9109) {
        return showToast(isBn ? "পোর্ট ৯১০০ থেকে ৯১০৯ এর মধ্যে হতে হবে" : "TCP port must be between 9100 and 9109", "warning");
      }
      this.saveThermalPrinterConfig({
        lastConnType: "network",
        networkHost: host,
        networkPort: port
      });
      this.thermalPrinterConn = {
        type: "network",
        deviceName: `${host}:${port}`,
        usbDevice: null,
        btDevice: null,
        btCharacteristic: null,
        serialPort: null,
        networkHost: host,
        networkPort: port,
        androidAddress: ""
      };
      this.syncThermalPrinterStateFlags();
      showToast(isBn ? `LAN প্রিন্টার সংরক্ষিত ও সংযুক্ত: ${host}:${port}` : `Connected to LAN printer ${host}:${port}`, "success");
      this.openThermalPrinterModal();
    };

    window.App.connectAndroidBluetoothPrinter = function(address, name) {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!this.hasAndroidThermalBridge()) return;
      try {
        const res = JSON.parse(window.AndroidThermalBridge.connectBluetooth(address) || "{}");
        if (!res.ok) {
          return showToast(res.error || (isBn ? "Bluetooth সংযোগ ব্যর্থ হয়েছে" : "Bluetooth connection failed"), "danger");
        }
        this.thermalPrinterConn = {
          type: "android-bt",
          deviceName: name || res.name || address,
          usbDevice: null,
          btDevice: null,
          btCharacteristic: null,
          serialPort: null,
          networkHost: "",
          networkPort: 9100,
          androidAddress: address
        };
        this.saveThermalPrinterConfig({
          lastConnType: "android-bt",
          lastAndroidBtAddress: address,
          lastAndroidBtName: name || res.name || address
        });
        this.syncThermalPrinterStateFlags();
        showToast(isBn ? `Android Bluetooth প্রিন্টার সংযুক্ত: ${this.thermalPrinterConn.deviceName}` : `Connected to ${this.thermalPrinterConn.deviceName}`, "success");
        this.openThermalPrinterModal();
      } catch (err) {
        console.warn("Android BT connect error:", err);
        showToast(isBn ? "Android Bluetooth সংযোগে ত্রুটি" : "Android Bluetooth connect error", "danger");
      }
    };

    window.App.connectAndroidUsbPrinter = function(vendorId, productId, name) {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!this.hasAndroidThermalBridge()) return;
      try {
        const res = JSON.parse(window.AndroidThermalBridge.connectUsb(vendorId, productId) || "{}");
        if (res.permissionRequested) {
          return showToast(isBn ? "USB পারমিশন মঞ্জুর করে আবার বাটনে চাপ দিন" : "Approve the USB permission prompt, then tap again", "info");
        }
        if (!res.ok) {
          return showToast(res.error || (isBn ? "USB OTG সংযোগ ব্যর্থ হয়েছে" : "USB OTG connection failed"), "danger");
        }
        this.thermalPrinterConn = {
          type: "android-usb",
          deviceName: name || res.name || "USB OTG Printer",
          usbDevice: null,
          btDevice: null,
          btCharacteristic: null,
          serialPort: null,
          networkHost: "",
          networkPort: 9100,
          androidAddress: ""
        };
        this.saveThermalPrinterConfig({
          lastConnType: "android-usb",
          lastAndroidUsbVendorId: vendorId,
          lastAndroidUsbProductId: productId,
          lastAndroidUsbName: this.thermalPrinterConn.deviceName
        });
        this.syncThermalPrinterStateFlags();
        showToast(isBn ? `USB OTG প্রিন্টার সংযুক্ত: ${this.thermalPrinterConn.deviceName}` : `Connected to ${this.thermalPrinterConn.deviceName}`, "success");
        this.openThermalPrinterModal();
      } catch (err) {
        console.warn("Android USB connect error:", err);
        showToast(isBn ? "USB OTG সংযোগে ত্রুটি" : "USB OTG connect error", "danger");
      }
    };

    window.App.autoReconnectThermalPrinter = async function() {
      if (this.isDirectThermalPrinterConnected()) return;
      const cfg = this.loadThermalPrinterConfig();
      if (!cfg.lastConnType) return;

      try {
        if (cfg.lastConnType === "network" && cfg.networkHost && /^(\d{1,3}\.){3}\d{1,3}$/.test(cfg.networkHost)) {
          this.thermalPrinterConn = {
            type: "network",
            deviceName: `${cfg.networkHost}:${Number(cfg.networkPort) || 9100}`,
            usbDevice: null,
            btDevice: null,
            btCharacteristic: null,
            serialPort: null,
            networkHost: cfg.networkHost,
            networkPort: Number(cfg.networkPort) || 9100,
            androidAddress: ""
          };
          this.syncThermalPrinterStateFlags();
          return;
        }
        if (cfg.lastConnType === "usb" && typeof navigator !== "undefined" && navigator.usb?.getDevices) {
          const devices = await navigator.usb.getDevices();
          const match = devices.find(d =>
            (cfg.lastUsbVendorId && d.vendorId === cfg.lastUsbVendorId && (!cfg.lastUsbProductId || d.productId === cfg.lastUsbProductId)) ||
            (devices.length === 1)
          );
          if (match && !match.opened) {
            await this._openUsbDeviceInternal(match);
          }
          return;
        }
        if (cfg.lastConnType === "serial" && typeof navigator !== "undefined" && navigator.serial?.getPorts) {
          const ports = await navigator.serial.getPorts();
          const match = ports.find(p => {
            const info = typeof p.getInfo === "function" ? p.getInfo() : {};
            return cfg.lastSerialVendorId && info.usbVendorId === cfg.lastSerialVendorId && (!cfg.lastSerialProductId || info.usbProductId === cfg.lastSerialProductId);
          }) || (ports.length === 1 ? ports[0] : null);
          if (match && !match.writable) {
            const baud = parseInt(cfg.baudRate, 10) || 9600;
            await match.open({ baudRate: baud });
            this.thermalPrinterConn = {
              type: "serial",
              deviceName: `Serial / COM (${baud} baud)`,
              usbDevice: null,
              btDevice: null,
              btCharacteristic: null,
              serialPort: match,
              networkHost: "",
              networkPort: 9100,
              androidAddress: ""
            };
            this.syncThermalPrinterStateFlags();
          }
          return;
        }
        if (cfg.lastConnType === "android-bt" && this.hasAndroidThermalBridge() && cfg.lastAndroidBtAddress) {
          const res = JSON.parse(window.AndroidThermalBridge.connectBluetooth(cfg.lastAndroidBtAddress) || "{}");
          if (res.ok) {
            this.thermalPrinterConn = {
              type: "android-bt",
              deviceName: cfg.lastAndroidBtName || res.name || cfg.lastAndroidBtAddress,
              usbDevice: null,
              btDevice: null,
              btCharacteristic: null,
              serialPort: null,
              networkHost: "",
              networkPort: 9100,
              androidAddress: cfg.lastAndroidBtAddress
            };
            this.syncThermalPrinterStateFlags();
          }
        }
      } catch (err) {
        console.warn("Thermal printer auto-reconnect skipped:", err);
      }
    };

    window.App.disconnectThermalPrinter = async function(stayOnPage = false) {
      const conn = this.thermalPrinterConn || {};
      try {
        if (conn.usbDevice && conn.usbDevice.opened) {
          try {
            await conn.usbDevice.releaseInterface(conn.usbInterface || 0);
          } catch (relErr) {
            console.warn("USB releaseInterface warning:", relErr);
          }
          await conn.usbDevice.close();
        }
        if (conn.btDevice && conn.btDevice.gatt?.connected) {
          conn.btDevice.gatt.disconnect();
        }
        if (conn.serialPort) {
          await conn.serialPort.close();
        }
        if ((conn.type === "android-bt" || conn.type === "android-usb") && this.hasAndroidThermalBridge()) {
          window.AndroidThermalBridge.disconnect();
        }
      } catch (err) {
        console.warn("Thermal printer disconnect warning:", err);
      }
      this.thermalPrinterConn = { type: null, deviceName: "", usbDevice: null, usbInterface: 0, usbEndpoint: 1, btDevice: null, btCharacteristic: null, serialPort: null, networkHost: "", networkPort: 9100, androidAddress: "" };
      this.saveThermalPrinterConfig({ lastConnType: "" });
      this.syncThermalPrinterStateFlags();
      showToast(_txt("Printer disconnected", "প্রিন্টার সংযোগ বিচ্ছিন্ন করা হয়েছে"), "info");
      if (stayOnPage && this.currentView === "settings" && typeof renderSettings === "function") {
        renderSettings(document.getElementById("viewContainer"));
      } else {
        this.openThermalPrinterModal();
      }
    };

    // Listen for USB & Serial hardware unplug events
    if (typeof navigator !== "undefined" && !window._smpThermalDisconnectListenersAttached) {
      window._smpThermalDisconnectListenersAttached = true;
      if (navigator.usb && typeof navigator.usb.addEventListener === "function") {
        navigator.usb.addEventListener("disconnect", (event) => {
          if (window.App?.thermalPrinterConn?.type === "usb" && window.App.thermalPrinterConn.usbDevice === event.device) {
            window.App.thermalPrinterConn = { type: null, deviceName: "", usbDevice: null, usbInterface: 0, usbEndpoint: 1, btDevice: null, btCharacteristic: null, serialPort: null, networkHost: "", networkPort: 9100, androidAddress: "" };
            window.App.syncThermalPrinterStateFlags();
          }
        });
      }
      if (navigator.serial && typeof navigator.serial.addEventListener === "function") {
        navigator.serial.addEventListener("disconnect", (event) => {
          if (window.App?.thermalPrinterConn?.type === "serial" && window.App.thermalPrinterConn.serialPort === event.target) {
            window.App.thermalPrinterConn = { type: null, deviceName: "", usbDevice: null, usbInterface: 0, usbEndpoint: 1, btDevice: null, btCharacteristic: null, serialPort: null, networkHost: "", networkPort: 9100, androidAddress: "" };
            window.App.syncThermalPrinterStateFlags();
          }
        });
      }
    }

    // Send raw byte buffer over USB, Bluetooth BLE, Serial COM, LAN TCP 9100, or Android Native Bridge
    window.App.sendRawEscPosBytes = async function(payload) {
      const conn = this.thermalPrinterConn;
      if (!conn || !conn.type) throw new Error("No printer connected");

      if (conn.type === "usb" && conn.usbDevice && conn.usbDevice.opened) {
        const chunkSize = 4096;
        for (let i = 0; i < payload.length; i += chunkSize) {
          const slice = payload.slice(i, i + chunkSize);
          await conn.usbDevice.transferOut(conn.usbEndpoint || 1, slice);
        }
      } else if (conn.type === "bluetooth" && conn.btCharacteristic && conn.btDevice?.gatt?.connected) {
        const chunkSize = 128;
        for (let i = 0; i < payload.length; i += chunkSize) {
          const slice = payload.slice(i, i + chunkSize);
          if (conn.btCharacteristic.properties.writeWithoutResponse) {
            await conn.btCharacteristic.writeValueWithoutResponse(slice);
          } else {
            await conn.btCharacteristic.writeValue(slice);
          }
          await new Promise(r => setTimeout(r, 12));
        }
      } else if (conn.type === "serial" && conn.serialPort?.writable) {
        const writer = conn.serialPort.writable.getWriter();
        try {
          await writer.write(payload);
        } finally {
          writer.releaseLock();
        }
      } else if (conn.type === "network" && conn.networkHost) {
        if (!window.SelfHostedSync?.sendNetworkThermalPrint) {
          throw new Error("Network printer relay unavailable");
        }
        const b64 = this._escPosBytesToBase64(payload);
        const res = await window.SelfHostedSync.sendNetworkThermalPrint(conn.networkHost, conn.networkPort || 9100, b64);
        if (!res.ok) {
          throw new Error(res.error || "Network printer send failed");
        }
      } else if ((conn.type === "android-bt" || conn.type === "android-usb") && this.hasAndroidThermalBridge()) {
        const b64 = this._escPosBytesToBase64(payload);
        const res = JSON.parse(window.AndroidThermalBridge.writeBase64(b64) || "{}");
        if (!res.ok) {
          throw new Error(res.error || "Android printer write failed");
        }
      } else {
        throw new Error("Printer stream unavailable");
      }
    };

    window.App.kickEscPosCashDrawer = async function() {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      if (!this.isDirectThermalPrinterConnected()) {
        return showToast(isBn ? "আগে থার্মাল প্রিন্টার সংযুক্ত করুন" : "Please connect a thermal printer first", "warning");
      }
      try {
        const kickBytes = new Uint8Array([0x1B, 0x40, 0x1B, 0x70, 0x00, 0x19, 0xFA, 0x1B, 0x70, 0x01, 0x19, 0xFA]);
        await this.sendRawEscPosBytes(kickBytes);
        showToast(isBn ? "ক্যাশ ড্রয়ার খোলার কমান্ড পাঠানো হয়েছে" : "Cash drawer kick pulse sent", "success");
      } catch (err) {
        console.warn("Cash drawer kick failed:", err);
        showToast(isBn ? "ক্যাশ ড্রয়ার খুলতে ত্রুটি হয়েছে" : "Failed to open cash drawer", "danger");
      }
    };

    // Load an image data URL / same-origin URL safely for canvas rasterization
    window.App._loadRasterImageSafe = function(src, timeoutMs = 2000) {
      return new Promise((resolve) => {
        if (!src || typeof src !== "string") return resolve(null);
        const img = new Image();
        let done = false;
        const finish = (val) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve(val);
        };
        const timer = setTimeout(() => finish(null), timeoutMs);
        if (!src.startsWith("data:") && !src.startsWith("blob:")) {
          img.crossOrigin = "anonymous";
        }
        img.onload = () => finish(img);
        img.onerror = () => finish(null);
        img.src = src;
      });
    };

    // Encode a rendered canvas into 1-Bit Monochrome ESC/POS Raster Bit Image bands (GS v 0)
    window.App._canvasToEscPosRasterBytes = function(canvas) {
      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;
      const bytesPerRow = canvasWidth / 8;
      const ctx = canvas.getContext("2d");
      const imgData = ctx.getImageData(0, 0, canvasWidth, canvasHeight).data;
      const bandHeight = 24;
      const chunks = [];
      let totalLength = 0;

      for (let yStart = 0; yStart < canvasHeight; yStart += bandHeight) {
        const h = Math.min(bandHeight, canvasHeight - yStart);
        const header = new Uint8Array([
          0x1D, 0x76, 0x30, 0x00,
          bytesPerRow & 0xFF, (bytesPerRow >> 8) & 0xFF,
          h & 0xFF, (h >> 8) & 0xFF
        ]);
        const bitmap = new Uint8Array(bytesPerRow * h);
        for (let row = 0; row < h; row++) {
          const y = yStart + row;
          for (let byteIdx = 0; byteIdx < bytesPerRow; byteIdx++) {
            let byteVal = 0;
            for (let bit = 0; bit < 8; bit++) {
              const x = byteIdx * 8 + bit;
              const pIdx = (y * canvasWidth + x) * 4;
              const alpha = imgData[pIdx + 3];
              if (alpha > 80) {
                const lum = 0.299 * imgData[pIdx] + 0.587 * imgData[pIdx + 1] + 0.114 * imgData[pIdx + 2];
                if (lum < 170) {
                  byteVal |= (1 << (7 - bit));
                }
              }
            }
            bitmap[row * bytesPerRow + byteIdx] = byteVal;
          }
        }
        chunks.push(header, bitmap);
        totalLength += header.length + bitmap.length;
      }

      const result = new Uint8Array(totalLength);
      let offset = 0;
      for (const c of chunks) {
        result.set(c, offset);
        offset += c.length;
      }
      return result;
    };

    // Convert structured text lines (+ optional rasterized images) into GS v 0 ESC/POS bytes
    window.App.renderTextLinesToEscPosRasterBytes = function(rawText, widthMm = 80) {
      const canvasWidth = widthMm === 58 ? 384 : 576;
      const baseFontSize = widthMm === 58 ? 20 : 22;
      const headerFontSize = widthMm === 58 ? 24 : 27;
      const lineHeight = Math.round(baseFontSize * 1.42);
      const padX = 10;
      const maxTextWidth = canvasWidth - padX * 2;
      const fontStack = `system-ui, -apple-system, "Noto Sans Bengali", sans-serif`;

      const tempCanvas = document.createElement("canvas");
      const tempCtx = tempCanvas.getContext("2d");

      const wrapSegment = (text, maxW, fontSpec) => {
        tempCtx.font = fontSpec;
        const words = String(text || "").trim().split(/\s+/);
        const out = [];
        let cur = "";
        for (const w of words) {
          const test = cur ? `${cur} ${w}` : w;
          if (tempCtx.measureText(test).width > maxW && cur) {
            out.push(cur);
            cur = w;
          } else {
            cur = test;
          }
        }
        if (cur) out.push(cur);
        return out.length ? out : [""];
      };

      const rawLines = String(rawText || "").split(/\r?\n/);
      const drawOps = [];
      let curY = 12;

      for (const rawLine of rawLines) {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          curY += Math.round(lineHeight * 0.55);
          continue;
        }
        if (/^[=]{6,}$/.test(trimmed)) {
          drawOps.push({ type: "doubleDivider", y: curY + 8 });
          curY += 18;
          continue;
        }
        if (/^[\-.*_]{6,}$/.test(trimmed)) {
          drawOps.push({ type: "dashedDivider", y: curY + 7 });
          curY += 16;
          continue;
        }
        if (trimmed.startsWith("[H]")) {
          const clean = trimmed.slice(3).trim();
          const fontSpec = `700 ${headerFontSize}px ${fontStack}`;
          const lines = wrapSegment(clean, maxTextWidth, fontSpec);
          for (const l of lines) {
            drawOps.push({ type: "center", text: l, y: curY, font: fontSpec });
            curY += Math.round(headerFontSize * 1.38);
          }
          continue;
        }
        if (trimmed.startsWith("[C]")) {
          const clean = trimmed.slice(3).trim();
          const fontSpec = `700 ${baseFontSize}px ${fontStack}`;
          const lines = wrapSegment(clean, maxTextWidth, fontSpec);
          for (const l of lines) {
            drawOps.push({ type: "center", text: l, y: curY, font: fontSpec });
            curY += lineHeight;
          }
          continue;
        }
        if (trimmed.includes("||")) {
          const parts = trimmed.split("||");
          const leftStr = (parts[0] || "").trim();
          const rightStr = parts.slice(1).join(" ").trim();
          const fontSpec = `700 ${baseFontSize}px ${fontStack}`;
          tempCtx.font = fontSpec;
          const rightW = tempCtx.measureText(rightStr).width;
          const availLeftW = Math.max(canvasWidth * 0.45, maxTextWidth - rightW - 16);
          const leftLines = wrapSegment(leftStr, availLeftW, fontSpec);
          leftLines.forEach((lText, idx) => {
            drawOps.push({
              type: "twoCol",
              left: lText,
              right: idx === 0 ? rightStr : "",
              y: curY,
              font: fontSpec
            });
            curY += lineHeight;
          });
          continue;
        }
        const fontSpec = `700 ${baseFontSize}px ${fontStack}`;
        const lines = wrapSegment(trimmed, maxTextWidth, fontSpec);
        for (const l of lines) {
          drawOps.push({ type: "left", text: l, y: curY, font: fontSpec });
          curY += lineHeight;
        }
      }

      const canvasHeight = Math.max(64, curY + 18);
      const canvas = document.createElement("canvas");
      canvas.width = canvasWidth;
      canvas.height = canvasHeight;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      ctx.fillStyle = "#000000";
      ctx.textBaseline = "top";

      for (const op of drawOps) {
        if (op.type === "doubleDivider") {
          ctx.strokeStyle = "#000000";
          ctx.lineWidth = 2;
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(padX, op.y - 2);
          ctx.lineTo(canvasWidth - padX, op.y - 2);
          ctx.moveTo(padX, op.y + 3);
          ctx.lineTo(canvasWidth - padX, op.y + 3);
          ctx.stroke();
        } else if (op.type === "dashedDivider") {
          ctx.strokeStyle = "#000000";
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(padX, op.y);
          ctx.lineTo(canvasWidth - padX, op.y);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (op.type === "center") {
          ctx.font = op.font;
          ctx.textAlign = "center";
          ctx.fillText(op.text, canvasWidth / 2, op.y);
        } else if (op.type === "twoCol") {
          ctx.font = op.font;
          ctx.textAlign = "left";
          ctx.fillText(op.left, padX, op.y);
          if (op.right) {
            ctx.textAlign = "right";
            ctx.fillText(op.right, canvasWidth - padX, op.y);
          }
        } else if (op.type === "left") {
          ctx.font = op.font;
          ctx.textAlign = "left";
          ctx.fillText(op.text, padX, op.y);
        }
      }

      return this._canvasToEscPosRasterBytes(canvas);
    };

    // Async raster renderer supporting text + centered logo & QR/barcode images
    window.App.renderReceiptItemsToEscPosRasterBytes = async function(items, widthMm = 80) {
      const hasImages = Array.isArray(items) && items.some(it => it && it.type === "image");
      if (!hasImages) {
        const plain = (items || []).filter(it => it && it.type === "text").map(it => it.text).join("\n");
        return this.renderTextLinesToEscPosRasterBytes(plain, widthMm);
      }

      const canvasWidth = widthMm === 58 ? 384 : 576;
      const chunks = [];
      let totalLen = 0;
      const pushChunk = (bytes) => {
        if (bytes && bytes.length) {
          chunks.push(bytes);
          totalLen += bytes.length;
        }
      };

      for (const item of items) {
        if (!item) continue;
        if (item.type === "text" && item.text && item.text.trim()) {
          pushChunk(this.renderTextLinesToEscPosRasterBytes(item.text, widthMm));
        } else if (item.type === "image" && item.src) {
          const img = await this._loadRasterImageSafe(item.src);
          if (!img || !img.naturalWidth || !img.naturalHeight) continue;
          const maxImgW = item.kind === "logo" ? Math.round(canvasWidth * 0.42) : Math.round(canvasWidth * 0.56);
          const maxImgH = item.kind === "logo" ? 110 : 220;
          const scale = Math.min(maxImgW / img.naturalWidth, maxImgH / img.naturalHeight, 1.5);
          const drawW = Math.max(24, Math.round(img.naturalWidth * scale));
          const drawH = Math.max(24, Math.round(img.naturalHeight * scale));
          const canvas = document.createElement("canvas");
          canvas.width = canvasWidth;
          canvas.height = drawH + 16;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          const drawX = Math.round((canvasWidth - drawW) / 2);
          ctx.drawImage(img, drawX, 8, drawW, drawH);
          try {
            pushChunk(this._canvasToEscPosRasterBytes(canvas));
          } catch (taintErr) {
            console.warn("Skipped cross-origin image during ESC/POS rasterization:", taintErr);
          }
        }
      }

      if (!totalLen) {
        return this.renderTextLinesToEscPosRasterBytes("", widthMm);
      }
      const out = new Uint8Array(totalLen);
      let offset = 0;
      for (const c of chunks) {
        out.set(c, offset);
        offset += c.length;
      }
      return out;
    };

    // Extract structured receipt items including logos & QR/barcode SVGs/IMGs for full raster printing
    window.App.extractFormattedReceiptItemsFromDom = function(rootEl, charWidth = 48) {
      if (!rootEl) return [];
      const cfg = this.loadThermalPrinterConfig();
      const allowImages = cfg.includeImages !== false;
      const clone = rootEl.cloneNode(true);
      clone.querySelectorAll(".receipt-watermark, button, script, style").forEach(el => el.remove());

      const items = [];
      let textCounter = 0;
      const imgTokens = new Map();

      if (allowImages) {
        clone.querySelectorAll("img, svg").forEach((el) => {
          const tag = el.tagName.toLowerCase();
          if (tag === "svg") {
            const w = parseFloat(el.getAttribute("width") || "0");
            const h = parseFloat(el.getAttribute("height") || "0");
            const vb = el.getAttribute("viewBox") || "";
            if ((w > 0 && w < 28 && h > 0 && h < 28) && !el.closest(".receipt-code-block, .qr-code, [class*='qr'], [class*='barcode']")) {
              el.remove();
              return;
            }
            if (!el.getAttribute("xmlns")) el.setAttribute("xmlns", "http://www.w3.org/2000/svg");
            if (!el.getAttribute("width") && vb) {
              const vbParts = vb.trim().split(/\s+/);
              if (vbParts.length === 4) {
                el.setAttribute("width", vbParts[2]);
                el.setAttribute("height", vbParts[3]);
              }
            }
            try {
              const svgStr = new XMLSerializer().serializeToString(el);
              const dataUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgStr);
              const token = `__SMP_IMG_TOKEN_${++textCounter}__`;
              const isQr = !!(el.closest(".receipt-code-block, .qr-code, [class*='qr'], [class*='barcode']") || el.querySelectorAll("rect, path").length >= 4);
              imgTokens.set(token, { type: "image", src: dataUrl, kind: isQr ? "qr" : "logo" });
              const placeholder = document.createElement("div");
              placeholder.textContent = `\n${token}\n`;
              el.replaceWith(placeholder);
            } catch (_) {
              el.remove();
            }
          } else if (tag === "img") {
            const src = (el.getAttribute("src") || "").trim();
            if (!src || /^(javascript|vbscript):/i.test(src)) {
              el.remove();
              return;
            }
            const token = `__SMP_IMG_TOKEN_${++textCounter}__`;
            const isLogo = !!el.closest(".receipt-logo, .shop-logo, header") || /logo/i.test(el.className || "") || /logo/i.test(el.alt || "");
            imgTokens.set(token, { type: "image", src, kind: isLogo ? "logo" : "qr" });
            const placeholder = document.createElement("div");
            placeholder.textContent = `\n${token}\n`;
            el.replaceWith(placeholder);
          }
        });
      } else {
        clone.querySelectorAll("svg, img").forEach(el => el.remove());
      }

      clone.querySelectorAll("h1, h2, h3, .receipt-shop-name").forEach(h => {
        const txt = (h.innerText || h.textContent || "").replace(/\s+/g, " ").trim();
        if (txt && !txt.includes("__SMP_IMG_TOKEN_")) h.textContent = `\n[H]${txt}\n`;
      });

      clone.querySelectorAll("table").forEach(tbl => {
        const rowsOut = ["--------------------------------"];
        tbl.querySelectorAll("tr").forEach((tr, rIdx) => {
          const cells = Array.from(tr.querySelectorAll("th, td")).map(c => (c.innerText || c.textContent || "").replace(/\s+/g, " ").trim()).filter(Boolean);
          if (cells.length >= 2) {
            const left = cells.slice(0, -1).join(" · ");
            const right = cells[cells.length - 1];
            rowsOut.push(`${left} || ${right}`);
            if (rIdx === 0 && tr.querySelector("th")) rowsOut.push("--------------------------------");
          } else if (cells.length === 1) {
            rowsOut.push(cells[0]);
          }
        });
        rowsOut.push("--------------------------------");
        const replacement = document.createElement("div");
        replacement.textContent = "\n" + rowsOut.join("\n") + "\n";
        tbl.replaceWith(replacement);
      });

      clone.querySelectorAll("div").forEach(div => {
        const st = div.getAttribute("style") || "";
        if (st.includes("space-between") && div.children.length === 2 && !div.querySelector("div, table")) {
          const c1 = (div.children[0].innerText || div.children[0].textContent || "").replace(/\s+/g, " ").trim();
          const c2 = (div.children[1].innerText || div.children[1].textContent || "").replace(/\s+/g, " ").trim();
          if (c1 && c2 && !c1.includes("__SMP_IMG_TOKEN_") && !c2.includes("__SMP_IMG_TOKEN_")) {
            div.textContent = `\n${c1} || ${c2}\n`;
          }
        }
      });

      const raw = (clone.innerText || clone.textContent || "")
        .replace(/[ \t]+\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

      let textBuf = [];
      const flushText = () => {
        const joined = textBuf.join("\n").trim();
        if (joined) items.push({ type: "text", text: joined });
        textBuf = [];
      };
      for (const line of raw.split(/\r?\n/)) {
        const t = line.trim();
        if (imgTokens.has(t)) {
          flushText();
          items.push(imgTokens.get(t));
        } else {
          textBuf.push(line);
        }
      }
      flushText();
      return items;
    };

    // Text-only extractor kept for ASCII mode & backwards compatibility
    window.App.extractFormattedReceiptTextFromDom = function(rootEl, charWidth = 48) {
      if (!rootEl) return "";
      const clone = rootEl.cloneNode(true);
      clone.querySelectorAll(".receipt-watermark, button, script, style, svg, img").forEach(el => el.remove());

      clone.querySelectorAll("h1, h2, h3, .receipt-shop-name").forEach(h => {
        const txt = (h.innerText || h.textContent || "").replace(/\s+/g, " ").trim();
        if (txt) h.textContent = `\n[H]${txt}\n`;
      });

      clone.querySelectorAll("table").forEach(tbl => {
        const rowsOut = ["--------------------------------"];
        tbl.querySelectorAll("tr").forEach((tr, rIdx) => {
          const cells = Array.from(tr.querySelectorAll("th, td")).map(c => (c.innerText || c.textContent || "").replace(/\s+/g, " ").trim()).filter(Boolean);
          if (cells.length >= 2) {
            const left = cells.slice(0, -1).join(" · ");
            const right = cells[cells.length - 1];
            rowsOut.push(`${left} || ${right}`);
            if (rIdx === 0 && tr.querySelector("th")) rowsOut.push("--------------------------------");
          } else if (cells.length === 1) {
            rowsOut.push(cells[0]);
          }
        });
        rowsOut.push("--------------------------------");
        const replacement = document.createElement("div");
        replacement.textContent = "\n" + rowsOut.join("\n") + "\n";
        tbl.replaceWith(replacement);
      });

      clone.querySelectorAll("div").forEach(div => {
        const st = div.getAttribute("style") || "";
        if (st.includes("space-between") && div.children.length === 2 && !div.querySelector("div, table")) {
          const c1 = (div.children[0].innerText || div.children[0].textContent || "").replace(/\s+/g, " ").trim();
          const c2 = (div.children[1].innerText || div.children[1].textContent || "").replace(/\s+/g, " ").trim();
          if (c1 && c2) div.textContent = `\n${c1} || ${c2}\n`;
        }
      });

      return (clone.innerText || clone.textContent || "")
        .replace(/[ \t]+\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    };

    window.App.formatStructuredReceiptForAscii = function(structuredText, charWidth = 48) {
      const lines = String(structuredText || "").split(/\r?\n/);
      return lines.map(line => {
        let t = line.trim();
        if (!t) return "";
        if (t.startsWith("[H]") || t.startsWith("[C]")) {
          const clean = t.slice(3).trim();
          const pad = Math.max(0, Math.floor((charWidth - clean.length) / 2));
          return " ".repeat(pad) + clean;
        }
        if (t.includes("||")) {
          const parts = t.split("||");
          const left = (parts[0] || "").trim();
          const right = parts.slice(1).join(" ").trim();
          const gap = Math.max(2, charWidth - left.length - right.length);
          return left + " ".repeat(gap) + right;
        }
        return t;
      }).join("\n");
    };

    window.App.executeDirectEscPosPrint = async function(mode) {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const paperEl = document.getElementById("printPreviewPaper");
      const cfg = this.loadThermalPrinterConfig();
      const charWidth = cfg.paperWidthMm === 58 ? 32 : 48;

      if (paperEl && mode === "PREVIEW") {
        this._capturePendingEscPosFromDom(paperEl);
      }

      if (!this.isDirectThermalPrinterConnected()) {
        showToast(
          isBn
            ? "প্রথমে USB, Bluetooth, Serial, LAN বা Android প্রিন্টার সংযুক্ত করুন"
            : "Please connect a USB, Bluetooth, Serial, LAN, or Android thermal printer first",
          "info"
        );
        this.openThermalPrinterModal();
        return;
      }

      const conn = this.thermalPrinterConn;
      const shopName = this.settings?.shopName || "Shop Management Pro";
      const shopAddr = this.settings?.shopAddress || "";
      const shopPhone = this.settings?.shopPhone || "";

      let bodyText = "";
      let bodyItems = null;

      if (mode === "PENDING" && (this._pendingEscPosReceiptItems?.length || this._pendingEscPosReceiptText)) {
        bodyText = this._pendingEscPosReceiptText;
        bodyItems = this._pendingEscPosReceiptItems;
      } else if (mode === "PREVIEW" && (paperEl || this._pendingEscPosReceiptText)) {
        bodyText = paperEl ? this.extractFormattedReceiptTextFromDom(paperEl, charWidth) : this._pendingEscPosReceiptText;
        bodyItems = paperEl ? this.extractFormattedReceiptItemsFromDom(paperEl, charWidth) : this._pendingEscPosReceiptItems;
      } else {
        bodyText = [
          `[H]${shopName}`,
          shopAddr ? `[C]${shopAddr}` : "",
          shopPhone ? `[C]${isBn ? "ফোন: " : "Tel: "}${shopPhone}` : "",
          "================================",
          `[C]${isBn ? "ডিরেক্ট থার্মাল প্রিন্টার টেস্ট স্লিপ" : "ESC/POS HARDWARE DIAGNOSTIC SLIP"}`,
          "--------------------------------",
          `${isBn ? "তারিখ ও সময়:" : "Date/Time:"} || ${new Date().toLocaleTimeString()}`,
          `${isBn ? "ডিভাইস:" : "Device:"} || ${conn.deviceName || "POS Printer"}`,
          `${isBn ? "প্রোটোকল:" : "Protocol:"} || ${(conn.type || "").toUpperCase()}`,
          `${isBn ? "পেপার রোল:" : "Paper Roll:"} || ${cfg.paperWidthMm}mm (${cfg.paperWidthMm === 58 ? "384 dots" : "576 dots"})`,
          `${isBn ? "এনকোডিং:" : "Encoding:"} || ${cfg.printMode === "text" ? "Fast ASCII" : "GS v 0 Raster"}`,
          "--------------------------------",
          `${isBn ? "বাংলা যুক্তাক্ষর:" : "Bengali Test:"} || ক্ষ, জ্ঞ, ঞ্চ, শ্র, ৳১,২৫০`,
          `${isBn ? "অটো কাটার:" : "Auto Cutter:"} || ${cfg.autoCut !== false ? "ON" : "OFF"}`,
          "================================",
          `[C]${isBn ? "বাংলা ও ইংরেজি প্রিন্ট প্রস্তুত" : "ESC/POS Printer Ready"}`
        ].filter(Boolean).join("\n");
      }

      try {
        showToast(isBn ? "থার্মাল প্রিন্টারে ডাটা পাঠানো হচ্ছে..." : "Sending data to thermal printer...", "info");

        const initBytes = new Uint8Array([0x1B, 0x40]);
        let contentBytes;
        const cleanAsciiText = this.formatStructuredReceiptForAscii(bodyText, charWidth);
        const hasNonAscii = /[^\x00-\x7F]/.test(cleanAsciiText);
        const hasRasterImages = Array.isArray(bodyItems) && bodyItems.some(it => it && it.type === "image");

        if (cfg.printMode !== "text" || hasNonAscii || hasRasterImages) {
          if (Array.isArray(bodyItems) && bodyItems.length) {
            contentBytes = await this.renderReceiptItemsToEscPosRasterBytes(bodyItems, cfg.paperWidthMm);
          } else {
            contentBytes = this.renderTextLinesToEscPosRasterBytes(bodyText, cfg.paperWidthMm);
          }
        } else {
          const encoder = new TextEncoder();
          contentBytes = encoder.encode(cleanAsciiText + "\n");
        }

        const feedCount = Math.max(1, parseInt(cfg.feedLines, 10) || 3);
        const feedBytes = new Uint8Array([0x1B, 0x64, feedCount]);
        const cutBytes = cfg.autoCut !== false ? new Uint8Array([0x1D, 0x56, 0x41, 0x10]) : new Uint8Array(0);
        const drawerBytes = cfg.openCashDrawer ? new Uint8Array([0x1B, 0x70, 0x00, 0x19, 0xFA]) : new Uint8Array(0);

        const totalLen = initBytes.length + contentBytes.length + feedBytes.length + cutBytes.length + drawerBytes.length;
        const payload = new Uint8Array(totalLen);
        let offset = 0;
        payload.set(initBytes, offset); offset += initBytes.length;
        payload.set(contentBytes, offset); offset += contentBytes.length;
        payload.set(feedBytes, offset); offset += feedBytes.length;
        if (cutBytes.length) { payload.set(cutBytes, offset); offset += cutBytes.length; }
        if (drawerBytes.length) { payload.set(drawerBytes, offset); offset += drawerBytes.length; }

        await this.sendRawEscPosBytes(payload);
        showToast(isBn ? "সরাসরি থার্মাল প্রিন্টারে প্রিন্ট সম্পন্ন হয়েছে" : "Printed directly on thermal printer", "success");
      } catch (err) {
        console.error("ESC/POS Direct Print Error:", err);
        showToast(isBn ? "ডিরেক্ট প্রিন্টে ত্রুটি: প্রিন্টারের সংযোগ বা পাওয়ার যাচাই করুন" : ("Direct print failed: " + (err?.message || "check printer connection")), "danger");
      }
    };

    // Silently restore previously authorized USB, Serial, LAN, or Android BT printer on startup
    if (typeof window !== "undefined" && !window._smpThermalAutoReconnectScheduled) {
      window._smpThermalAutoReconnectScheduled = true;
      setTimeout(() => {
        if (window.App && typeof window.App.autoReconnectThermalPrinter === "function") {
          window.App.autoReconnectThermalPrinter();
        }
      }, 1500);
    }

    // ============================================================================
    // 9. LOYALTY POINTS & CUSTOMER CREDIT LIMIT CONTROL CENTER MODAL
    // ============================================================================
    window.App.openLoyaltyCreditQuickModal = async function() {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const customers = ((await dbGetAll("customers")) || []).filter(c => c && c.id !== "walk-in-customer" && c.id !== "c_default" && !c.isDefault);
      const earnUnit = parseFloat(this.settings?.loyaltyEarnPerUnit) || 100;
      const redeemRate = parseFloat(this.settings?.loyaltyRedeemRate) || 1;

      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">⭐ ${isBn ? "লয়্যালটি পয়েন্ট ও কাস্টমার ক্রেডিট লিমিট কন্ট্রোল" : "Loyalty Points & Customer Credit Limit Control"}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <!-- Store-wide Loyalty Rule Settings -->
          <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:8px; padding:10px 12px; margin-bottom:14px;">
            <div style="font-size:12.5px; font-weight:700; color:var(--primary); margin-bottom:8px;">⚙️ ${isBn ? "লয়্যালটি পয়েন্টের নিয়ম সেটআপ:" : "Loyalty Program Rules:"}</div>
            <div class="grid-3" style="align-items:end;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label" style="font-size:11px;">${isBn ? "কত টাকা কেনাকাটায় ১ পয়েন্ট?" : "Spend (৳) per 1 Point:"}</label>
                <input type="number" id="loyEarnUnitInp" class="form-control" value="${earnUnit}" min="1" />
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label" style="font-size:11px;">${isBn ? "১ পয়েন্ট সমান কত টাকা ছাড়?" : "Discount (৳) per 1 Point:"}</label>
                <input type="number" step="any" id="loyRedeemRateInp" class="form-control" value="${redeemRate}" min="0.1" />
              </div>
              <button type="button" class="btn btn-primary" style="height:38px; font-weight:700;" onclick="App.saveGlobalLoyaltySettings()">💾 ${isBn ? "নিয়ম সেভ করুন" : "Save Rules"}</button>
            </div>
          </div>

          <!-- Per-Customer Credit Limit & Points Setter -->
          <form onsubmit="event.preventDefault(); App.saveCustomerLoyaltyCreditConfig();" style="background:var(--bg-surface); border:1px solid var(--border-color); border-radius:8px; padding:12px; margin-bottom:14px;">
            <div style="font-size:12.5px; font-weight:700; margin-bottom:8px;">🛡️ ${isBn ? "নির্দিষ্ট কাস্টমারের সর্বোচ্চ বাকির সীমা (Credit Limit) ও পয়েন্ট নির্ধারণ:" : "Set Customer Credit Limit & Loyalty Points:"}</div>
            <div class="form-group">
              <label class="form-label">${isBn ? "কাস্টমার নির্বাচন করুন *:" : "Select Customer *:"}</label>
              <select id="lcCustSelect" class="form-control" onchange="App.populateCustomerLoyaltyCreditFields(this.value)" required>
                <option value="">${isBn ? "-- কাস্টমার বেছে নিন --" : "-- Select Customer --"}</option>
                ${customers.map(c => `<option value="${c.id}">${escapeHtml(c.name)} (${escapeHtml(c.phone || '')}) — ${isBn ? 'বর্তমান বাকি:' : 'Due:'} ${formatMoney(c.dueBalance || 0)}</option>`).join("")}
              </select>
            </div>
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label">🛡️ ${isBn ? "সর্বোচ্চ বাকির সীমা / Credit Limit (৳):" : "Max Credit Limit (৳):"}</label>
                <input type="number" step="any" min="0" id="lcCreditLimitInp" class="form-control" placeholder="${isBn ? 'যেমন: ১০০০০ (০ দিলে আনলিমিটেড)' : 'e.g. 10000 (0 = No Limit)'}" />
              </div>
              <div class="form-group">
                <label class="form-label">⭐ ${isBn ? "জমাকৃত লয়্যালটি পয়েন্ট:" : "Loyalty Points Balance:"}</label>
                <input type="number" step="1" min="0" id="lcPointsInp" class="form-control" placeholder="0" />
              </div>
            </div>
            <button type="submit" class="btn btn-primary btn-block" style="font-weight:700;">✅ ${isBn ? "কাস্টমারের ক্রেডিট লিমিট ও পয়েন্ট আপডেট করুন" : "Update Customer Credit Limit & Points"}</button>
          </form>

          <!-- Customer List Overview -->
          <div style="max-height:180px; overflow-y:auto;">
            <table style="width:100%; font-size:12px; border-collapse:collapse;">
              <thead>
                <tr style="background:var(--bg-surface-alt); text-align:left;">
                  <th style="padding:6px;">${isBn ? "কাস্টমার" : "Customer"}</th>
                  <th style="padding:6px; text-align:right;">${isBn ? "বর্তমান বাকি" : "Current Due"}</th>
                  <th style="padding:6px; text-align:right;">${isBn ? "বাকির সীমা" : "Credit Limit"}</th>
                  <th style="padding:6px; text-align:right;">${isBn ? "পয়েন্ট" : "Points"}</th>
                </tr>
              </thead>
              <tbody>
                ${customers.map(c => {
                  const pts = Math.floor(parseFloat(c.loyaltyPoints) || 0);
                  const lim = parseFloat(c.creditLimit) || 0;
                  const due = parseFloat(c.dueBalance) || 0;
                  return `
                    <tr style="border-bottom:1px solid var(--border-color); cursor:pointer;" onclick="document.getElementById('lcCustSelect').value='${c.id}'; App.populateCustomerLoyaltyCreditFields('${c.id}');">
                      <td style="padding:6px; font-weight:700;">${escapeHtml(c.name)}</td>
                      <td style="padding:6px; text-align:right; color:${due > 0 ? 'var(--danger)' : 'var(--text-main)'}; font-weight:700;">${formatMoney(due)}</td>
                      <td style="padding:6px; text-align:right; font-weight:700;">${lim > 0 ? formatMoney(lim) : '<span style="color:var(--text-muted);">নির্ধারিত নয়</span>'}</td>
                      <td style="padding:6px; text-align:right; color:var(--primary); font-weight:700;">⭐ ${pts}</td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
      this.openModal(html);
    };

    window.App.populateCustomerLoyaltyCreditFields = async function(custId) {
      if (!custId) return;
      const c = await dbGet("customers", custId);
      if (!c) return;
      const limInp = document.getElementById("lcCreditLimitInp");
      const ptsInp = document.getElementById("lcPointsInp");
      if (limInp) limInp.value = parseFloat(c.creditLimit) || 0;
      if (ptsInp) ptsInp.value = Math.floor(parseFloat(c.loyaltyPoints) || 0);
    };

    window.App.saveGlobalLoyaltySettings = async function() {
      const earnUnit = Math.max(1, parseFloat(document.getElementById("loyEarnUnitInp")?.value) || 100);
      const redeemRate = Math.max(0.1, parseFloat(document.getElementById("loyRedeemRateInp")?.value) || 1);
      if (!this.settings) this.settings = {};
      this.settings.loyaltyEnabled = true;
      this.settings.loyaltyEarnPerUnit = earnUnit;
      this.settings.loyaltyRedeemRate = redeemRate;
      await dbPut("settings", { id: "app_settings", ...this.settings });
      showToast("লয়্যালটি পয়েন্টের নিয়ম সংরক্ষিত হয়েছে", "success");
    };

    window.App.saveCustomerLoyaltyCreditConfig = async function() {
      const custId = document.getElementById("lcCustSelect")?.value;
      if (!custId) return;
      const c = await dbGet("customers", custId);
      if (!c) return;
      c.creditLimit = Math.max(0, parseFloat(document.getElementById("lcCreditLimitInp")?.value) || 0);
      c.loyaltyPoints = Math.max(0, Math.floor(parseFloat(document.getElementById("lcPointsInp")?.value) || 0));
      c.updatedAt = new Date().toISOString();
      await dbPut("customers", c);
      showToast(`✅ "${c.name}" এর ক্রেডিট লিমিট ও লয়্যালটি পয়েন্ট সংরক্ষিত হয়েছে!`, "success");
      this.openLoyaltyCreditQuickModal();
    };

    // ============================================================================
    // 10. QUICK PRODUCT PICKER FOR DAMAGE / SAMPLE WRITE-OFF VOUCHER
    // ============================================================================
    window.App.openQuickDamageWriteOffPicker = async function() {
      const isBn = ((window.App?.currentLang || "en") === "bn");
      const products = (await dbGetAll("products")) || [];
      if (products.length === 0) {
        return showToast(isBn ? "আগে পণ্য তালিকায় পণ্য যোগ করুন" : "Add products to inventory first", "warning");
      }
      const html = `
        <div class="modal-header">
          <h3 style="font-size:15px; font-weight:700;">⚖️ ${isBn ? "ড্যামেজ / নষ্ট বা স্যাম্পল স্টক রাইট-অফ ভাউচার" : "Damage / Loss Stock Write-Off Voucher"}</h3>
          <button class="icon-btn" onclick="App.closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <p style="font-size:12.5px; color:var(--text-muted); margin-bottom:10px;">
            ${isBn ? "যে পণ্যটি নষ্ট, ভেঙে গেছে বা ফ্রি স্যাম্পল হিসেবে দেওয়া হয়েছে সেটি নির্বাচন করে রাইট-অফ ভাউচার তৈরি করুন:" : "Select the product to create a Damage/Loss Write-Off Voucher:"}
          </p>
          <div class="form-group">
            <label class="form-label">${isBn ? "পণ্য নির্বাচন করুন:" : "Select Product:"}</label>
            <select id="quickWoProdSelect" class="form-control">
              ${products.map(p => `<option value="${p.id}">${escapeHtml(p.name)} (${isBn ? 'মজুদ:' : 'Stock:'} ${p.currentStock} ${p.unit || 'pcs'})</option>`).join("")}
            </select>
          </div>
          <button type="button" class="btn btn-primary btn-block" style="font-weight:700; margin-top:12px;" onclick="const pid = document.getElementById('quickWoProdSelect')?.value; if(pid) App.openStockAdjustmentModal(pid);">
            ⚖️ ${isBn ? "রাইট-অফ ও স্টক সমন্বয় ফর্ম খুলুন" : "Open Write-Off & Adjustment Form"}
          </button>
        </div>
      `;
      this.openModal(html);
    };
