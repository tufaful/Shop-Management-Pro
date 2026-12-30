/* Shop Management Pro — Module 12: Staff & Payroll ERP, Quotations, PO, Audit, Standalone Suite, Final RBAC Guard Wrapper & App Boot */
    // ============================================================================
    // ENTERPRISE ERP MODULES:
    // 1. Staff Payroll, Attendance & Advance (স্টাফ বেতন, হাজিরা ও অগ্রিম)
    // 2. Price Quotations & Estimates (প্রাইস কোটেশন ও এস্টিমেট)
    // 3. Supplier Purchase Orders - PO (ক্রয় অর্ডার / চাহিদাপত্র)
    // 4. Physical Stock Audit & Cycle Count (ফিজিক্যাল স্টক অডিট ও মিলকরণ)
    // ============================================================================
    (function() {
      const getIsBn = () => (((window.App?._activePrintRenderLang || window.App?.currentLang || "en")) === "bn");

      // --------------------------------------------------------------------------
      // 1. ENTERPRISE STAFF PAYROLL, ATTENDANCE, LOANS, LEAVES & COMMISSION MODULE
      // --------------------------------------------------------------------------
      window.App.staffPayrollTab = window.App.staffPayrollTab || "roster";
      window.App.staffAttendanceDate = window.App.staffAttendanceDate || formatDateToYMD(new Date());
      window.App.staffSalarySheetMonth = window.App.staffSalarySheetMonth || formatDateToYMD(new Date()).slice(0, 7);
      window.App.staffSearchQuery = window.App.staffSearchQuery || "";
      window.App.staffStatusFilter = window.App.staffStatusFilter || "all";
      window.App.staffAttendanceSubView = window.App.staffAttendanceSubView || "daily";
      window.App.selectedAttendanceStaffId = window.App.selectedAttendanceStaffId || "";

      const _hrPagIds = [
        "hr_roster", "hr_attendance_daily", "hr_attendance_grid", "hr_attendance_single",
        "hr_payroll_sheet", "hr_loans", "hr_leaves", "hr_history"
      ];
      window.App._resetHrPagination = function() {
        if (typeof window.App.setActivePage === "function") {
          _hrPagIds.forEach(id => window.App.setActivePage(id, 1));
        }
      };

      window.App.switchStaffPayrollTab = function(tab) {
        window.App.staffPayrollTab = tab;
        window.App.staffPayrollTabs = [tab];
        window.App._resetHrPagination();
        const c = document.getElementById("viewContainer");
        if (c) window.App.renderStaffPayrollView(c);
      };

      window.App.onStaffPayrollSearch = function(val) {
        window.App.staffSearchQuery = String(val || "");
        window.App._resetHrPagination();
        const c = document.getElementById("viewContainer");
        if (!c) return;
        window.App.renderStaffPayrollView(c).then(() => {
          const inp = document.getElementById("staffHrSearchInput");
          if (inp) {
            inp.focus();
            const len = inp.value.length;
            try { inp.setSelectionRange(len, len); } catch (_) {}
          }
        });
      };

      window.App.setStaffPayrollFilter = function(filterKey) {
        window.App.staffStatusFilter = filterKey || "all";
        window.App.staffStatusFilters = [window.App.staffStatusFilter];
        window.App._resetHrPagination();
        const c = document.getElementById("viewContainer");
        if (c) window.App.renderStaffPayrollView(c);
      };

      window.App.setStaffAttendanceSubView = function(subView) {
        window.App.staffAttendanceSubView = subView || "daily";
        window.App._resetHrPagination();
        const c = document.getElementById("viewContainer");
        if (c) window.App.renderStaffPayrollView(c);
      };

      window.App.openSingleStaffMonthlyAttendance = function(staffId, monthStr) {
        window.App.staffPayrollTab = "attendance";
        window.App.staffAttendanceSubView = "single";
        if (staffId) window.App.selectedAttendanceStaffId = String(staffId);
        if (monthStr) window.App.staffSalarySheetMonth = String(monthStr);
        window.App._resetHrPagination();
        const c = document.getElementById("viewContainer");
        if (c) window.App.renderStaffPayrollView(c);
      };

      window.App.selectStaffForMonthlyAttendance = function(staffId) {
        window.App.selectedAttendanceStaffId = String(staffId || "");
        if (window.App.selectedAttendanceStaffId) {
          window.App.staffAttendanceSubView = "single";
        } else if (window.App.staffAttendanceSubView === "single") {
          window.App.staffAttendanceSubView = "daily";
        }
        window.App._resetHrPagination();
        const c = document.getElementById("viewContainer");
        if (c) window.App.renderStaffPayrollView(c);
      };

      // Helper: Format HH:MM (24h) to 12-hour AM/PM string
      function formatHmTo12Hour(hm) {
        if (!hm || typeof hm !== "string" || !hm.includes(":")) return "-";
        const [hRaw, mRaw] = hm.split(":");
        const h = parseInt(hRaw, 10);
        const m = parseInt(mRaw, 10);
        if (isNaN(h) || isNaN(m)) return hm;
        const ampm = h >= 12 ? "PM" : "AM";
        const h12 = h % 12 === 0 ? 12 : h % 12;
        return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${ampm}`;
      }

      // Helper: Format minutes into readable Hours & Minutes
      function formatMinutesToHrMin(totalMins, isBn = true) {
        const mins = Math.max(0, Math.round(Number(totalMins) || 0));
        if (mins <= 0) return "-";
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        if (isBn) {
          return h > 0 && m > 0 ? `${h} ঘণ্টা ${m} মি.` : h > 0 ? `${h} ঘণ্টা` : `${m} মি.`;
        }
        return h > 0 && m > 0 ? `${h}h ${m}m` : h > 0 ? `${h}h` : `${m}m`;
      }

      // Helper: Compute full 1..30/31 monthly In/Out timesheet for a single staff member
      window.App.computeSingleStaffFullMonthTimesheet = function(staff, monthPrefix, attendanceList, isBn = true) {
        const [yStr, mStr] = String(monthPrefix || "").split("-");
        const yearNum = parseInt(yStr, 10) || new Date().getFullYear();
        const monthNum = parseInt(mStr, 10) || (new Date().getMonth() + 1);
        const daysInMonth = new Date(yearNum, monthNum, 0).getDate() || 30;
        const sid = String(staff?.id || "");
        const shiftStart = staff?.shiftStart || "09:00";
        const shiftEnd = staff?.shiftEnd || "21:00";
        const shiftStartMin = parseHmToMinutes(shiftStart);
        const shiftEndMin = parseHmToMinutes(shiftEnd);

        const attByDate = {};
        (attendanceList || []).forEach(a => {
          if (a && String(a.staffId) === sid && String(a.date || "").startsWith(monthPrefix)) {
            attByDate[a.date] = a;
          }
        });

        const dayNamesBn = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
        const dayNamesEn = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

        let presentDays = 0;
        let lateDays = 0;
        let halfDays = 0;
        let leaveDays = 0;
        let unpaidLeaveDays = 0;
        let absentDays = 0;
        let unmarkedDays = 0;
        let totalWorkedMinutes = 0;
        let totalLateMinutes = 0;
        let totalEarlyOutMinutes = 0;
        let totalOtHours = 0;

        const rows = [];
        for (let d = 1; d <= daysInMonth; d++) {
          const dd = String(d).padStart(2, "0");
          const ymd = `${monthPrefix}-${dd}`;
          const dtObj = new Date(yearNum, monthNum - 1, d);
          const dow = dtObj.getDay();
          const dayName = isBn ? dayNamesBn[dow] : dayNamesEn[dow];
          const rec = attByDate[ymd] || null;
          const status = rec?.status || "Not Marked";
          const isWorkedStatus = status === "Present" || status === "Late" || status === "Half-Day";

          if (status === "Present") presentDays++;
          else if (status === "Late") { presentDays++; lateDays++; }
          else if (status === "Half-Day") halfDays++;
          else if (status === "Leave") leaveDays++;
          else if (status === "Unpaid Leave") unpaidLeaveDays++;
          else if (status === "Absent") absentDays++;
          else unmarkedDays++;

          const rawIn = isWorkedStatus ? (rec?.inTime && rec.inTime !== "-" ? rec.inTime : shiftStart) : "";
          const rawOut = isWorkedStatus ? (rec?.outTime && rec.outTime !== "-" ? rec.outTime : shiftEnd) : "";
          const in12h = isWorkedStatus && rawIn ? formatHmTo12Hour(rawIn) : "-";
          const out12h = isWorkedStatus && rawOut ? formatHmTo12Hour(rawOut) : "-";

          let workedMins = 0;
          let lateMins = 0;
          let earlyOutMins = 0;
          if (isWorkedStatus && rawIn && rawOut) {
            const inMin = parseHmToMinutes(rawIn);
            const outMin = parseHmToMinutes(rawOut);
            if (inMin !== null && outMin !== null) {
              workedMins = outMin >= inMin ? (outMin - inMin) : ((24 * 60 - inMin) + outMin);
              if (shiftStartMin !== null && inMin > shiftStartMin) {
                lateMins = inMin - shiftStartMin;
              }
              if (shiftEndMin !== null && outMin < shiftEndMin) {
                earlyOutMins = shiftEndMin - outMin;
              }
            }
          }

          const otHrs = parseFloat(rec?.otHours) || 0;
          totalWorkedMinutes += workedMins;
          totalLateMinutes += lateMins;
          totalEarlyOutMinutes += earlyOutMins;
          totalOtHours += otHrs;

          const timingNotes = [];
          const timingHtmlParts = [];
          if (isWorkedStatus) {
            if (lateMins > 0) {
              const lbl = isBn ? `${lateMins} মি. লেট` : `${lateMins}m Late`;
              timingNotes.push(lbl);
              timingHtmlParts.push(`<span style="color:var(--warning); font-weight:700;">⏰ ${lbl}</span>`);
            }
            if (earlyOutMins > 0) {
              const lbl = isBn ? `${earlyOutMins} মি. আর্লি আউট` : `${earlyOutMins}m Early Out`;
              timingNotes.push(lbl);
              timingHtmlParts.push(`<span style="color:var(--danger); font-weight:700;">⚠️ ${lbl}</span>`);
            }
            if (lateMins === 0 && earlyOutMins === 0) {
              const lbl = isBn ? "যথাসময়ে" : "On Time";
              timingNotes.push(lbl);
              timingHtmlParts.push(`<span style="color:var(--success); font-weight:700;">✔ ${lbl}</span>`);
            }
          } else {
            timingNotes.push("-");
            timingHtmlParts.push(`<span style="color:var(--text-muted);">-</span>`);
          }

          const stLabelBn = status === "Present" ? "✅ উপস্থিত" : status === "Late" ? "⏰ লেট" : status === "Half-Day" ? "🌗 হাফ-ডে" : status === "Leave" ? "🏖️ সবেতন ছুটি" : status === "Unpaid Leave" ? "💸 বিনা বেতনে ছুটি" : status === "Absent" ? "❌ অনুপস্থিত" : "⏳ অচিহ্নিত";
          const stPrintBn = status === "Present" ? "উপস্থিত (Present)" : status === "Late" ? "লেট (Late)" : status === "Half-Day" ? "হাফ-ডে (Half-Day)" : status === "Leave" ? "ছুটি (Leave)" : status === "Unpaid Leave" ? "বিনা বেতনে ছুটি" : status === "Absent" ? "অনুপস্থিত (Absent)" : "অচিহ্নিত (-)";

          rows.push({
            dayNum: d,
            ymd,
            dayName,
            status,
            stLabel: isBn ? stLabelBn : status,
            stPrintLabel: isBn ? stPrintBn : status,
            isWorkedStatus,
            inTime: rawIn || shiftStart,
            outTime: rawOut || shiftEnd,
            in12h,
            out12h,
            workedMins,
            workedLabel: formatMinutesToHrMin(workedMins, isBn),
            lateMins,
            earlyOutMins,
            timingNoteText: timingNotes.join(", "),
            timingNoteHtml: timingHtmlParts.join(" · "),
            otHours: otHrs
          });
        }

        return {
          monthPrefix,
          daysInMonth,
          shiftStart,
          shiftEnd,
          shiftStart12h: formatHmTo12Hour(shiftStart),
          shiftEnd12h: formatHmTo12Hour(shiftEnd),
          rows,
          presentDays,
          lateDays,
          halfDays,
          leaveDays,
          unpaidLeaveDays,
          absentDays,
          unmarkedDays,
          totalWorkedMinutes,
          totalWorkedLabel: formatMinutesToHrMin(totalWorkedMinutes, isBn),
          totalLateMinutes,
          totalLateLabel: formatMinutesToHrMin(totalLateMinutes, isBn),
          totalEarlyOutMinutes,
          totalEarlyOutLabel: formatMinutesToHrMin(totalEarlyOutMinutes, isBn),
          totalOtHours: roundMoney(totalOtHours)
        };
      };

      // Helper: Render compact visual progress bar
      function renderStaffProgressBar(pct, colorCss = "var(--primary)", heightPx = 6) {
        const clamped = Math.min(100, Math.max(0, Number(pct) || 0));
        return `
          <div style="width:100%; height:${heightPx}px; background:var(--border-color); border-radius:99px; overflow:hidden; margin-top:4px;">
            <div style="width:${clamped}%; height:100%; background:${colorCss}; border-radius:99px; transition:width 0.2s ease;"></div>
          </div>
        `;
      }

      // Helper: Calculate complete monthly breakdown for a staff member
      window.App.computeStaffMonthlyPayrollSummary = function(staff, monthPrefix, attendanceList, payrollList, loansList, leavesList, salesList) {
        const sid = String(staff.id);
        const sName = (staff.name || staff.username || "").trim().toLowerCase();
        const sUser = (staff.username || "").trim().toLowerCase();
        const baseSalary = parseFloat(staff.baseSalary) || 0;
        const dailyRate = roundMoney(baseSalary / 30);
        const otRate = parseFloat(staff.otRatePerHour) > 0 ? parseFloat(staff.otRatePerHour) : roundMoney(dailyRate / 8);
        const commPct = parseFloat(staff.salesCommissionPct ?? staff.commissionRate) || 0;
        const salesTarget = parseFloat(staff.monthlySalesTarget) || 0;
        const targetBonusConfig = parseFloat(staff.targetBonusAmount ?? staff.monthlyTargetBonus) || 0;
        const leaveQuota = parseFloat(staff.monthlyLeaveQuota !== undefined ? staff.monthlyLeaveQuota : 2) || 0;
        const latePerDayRule = Math.max(1, parseInt(staff.latePerDayDeduction, 10) || 3);

        // Attendance stats for monthPrefix
        const mAtt = (attendanceList || []).filter(a => String(a.staffId) === sid && (a.date || "").startsWith(monthPrefix));
        let presentDays = 0;
        let lateDays = 0;
        let halfDays = 0;
        let leaveDays = 0;
        let unpaidLeaveDays = 0;
        let absentDays = 0;
        let totalOtHours = 0;

        mAtt.forEach(a => {
          const st = a.status || "";
          if (st === "Present") presentDays++;
          else if (st === "Late") { presentDays++; lateDays++; }
          else if (st === "Half-Day") halfDays++;
          else if (st === "Leave") leaveDays++;
          else if (st === "Unpaid Leave") unpaidLeaveDays++;
          else if (st === "Absent") absentDays++;
          totalOtHours += parseFloat(a.otHours) || 0;
        });

        // Excess paid leave beyond monthly quota
        const excessPaidLeaveDays = Math.max(0, leaveDays - leaveQuota);
        const latePenaltyDays = Math.floor(lateDays / latePerDayRule);
        const effectiveDeductDays = roundMoney(absentDays + unpaidLeaveDays + (halfDays * 0.5) + latePenaltyDays + excessPaidLeaveDays);
        const attendanceDeduction = roundMoney(effectiveDeductDays * dailyRate);

        const otPay = roundMoney(totalOtHours * otRate);

        // Sales & Commission in monthPrefix (supports POS salesmanId, salespersonId, salesmanName, soldBy, cashier)
        const seenInvIds = new Set();
        const mSales = (salesList || []).filter(s => {
          if (!s) return false;
          const invKey = String(s.invoiceNo || s.id || "");
          if (invKey && seenInvIds.has(invKey)) return false;
          const d = (s.date || s.createdAt || "").slice(0, 7);
          if (d !== monthPrefix) return false;
          const sIdMatch = (s.salesmanId && String(s.salesmanId) === sid) || (s.salespersonId && String(s.salespersonId) === sid);
          const by = String(s.salesmanName || s.soldBy || s.cashier || s.createdBy || s.staffName || "").trim().toLowerCase();
          const nameMatch = Boolean(by && (by === sName || by === sUser));
          if (sIdMatch || nameMatch) {
            if (invKey) seenInvIds.add(invKey);
            return true;
          }
          return false;
        });
        const totalSalesAmount = roundMoney(mSales.reduce((sum, s) => sum + (parseFloat(s.grandTotal ?? s.netTotal ?? s.totalAmount ?? s.total) || 0), 0));
        const salesCommission = commPct > 0 ? roundMoney((totalSalesAmount * commPct) / 100) : 0;
        const targetAchievementPct = salesTarget > 0 ? Math.min(999, Math.round((totalSalesAmount / salesTarget) * 100)) : 0;
        const targetBonus = (salesTarget > 0 && totalSalesAmount >= salesTarget && targetBonusConfig > 0) ? roundMoney(targetBonusConfig) : 0;

        // Payroll entries in monthPrefix
        const mPayrolls = (payrollList || []).filter(p => String(p.staffId) === sid && (p.month || (p.date || "").slice(0, 7)) === monthPrefix);
        const advanceTaken = roundMoney(
          mPayrolls
            .filter(p => p.payType === "Salary Advance")
            .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0)
        );
        const bonusPaidDirect = roundMoney(
          mPayrolls
            .filter(p => p.payType === "Festival Bonus")
            .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0)
        );
        const salaryAlreadyPaid = roundMoney(
          mPayrolls
            .filter(p => p.payType === "Monthly Salary")
            .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0)
        );
        const totalPaidThisMonth = roundMoney(mPayrolls.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0));

        // Active Staff Loans
        const activeLoans = (loansList || []).filter(ln => String(ln.staffId) === sid && (parseFloat(ln.remainingBalance) || 0) > 0);
        const totalLoanBalance = roundMoney(activeLoans.reduce((sum, ln) => sum + (parseFloat(ln.remainingBalance) || 0), 0));
        const suggestedLoanEmi = roundMoney(
          activeLoans.reduce((sum, ln) => {
            const rem = parseFloat(ln.remainingBalance) || 0;
            const emi = parseFloat(ln.monthlyEmi) || rem;
            return sum + Math.min(rem, emi);
          }, 0)
        );

        const grossEarnings = roundMoney(baseSalary + otPay + salesCommission + targetBonus);
        const totalAutoDeductions = roundMoney(attendanceDeduction + advanceTaken + suggestedLoanEmi);
        const netPayableBeforeSalaryPaid = Math.max(0, roundMoney(grossEarnings - totalAutoDeductions));
        const remainingSalaryDue = Math.max(0, roundMoney(netPayableBeforeSalaryPaid - salaryAlreadyPaid));

        return {
          baseSalary,
          dailyRate,
          otRate,
          commPct,
          salesTarget,
          targetBonusConfig,
          targetBonus,
          targetAchievementPct,
          leaveQuota,
          latePerDayRule,
          presentDays,
          lateDays,
          halfDays,
          leaveDays,
          unpaidLeaveDays,
          absentDays,
          totalOtHours: roundMoney(totalOtHours),
          effectiveDeductDays,
          attendanceDeduction,
          otPay,
          totalSalesAmount,
          salesCount: mSales.length,
          salesCommission,
          advanceTaken,
          bonusPaidDirect,
          salaryAlreadyPaid,
          totalPaidThisMonth,
          totalLoanBalance,
          suggestedLoanEmi,
          grossEarnings,
          totalAutoDeductions,
          netPayable: netPayableBeforeSalaryPaid,
          remainingSalaryDue
        };
      };

      window.App.renderStaffPayrollView = async function(container) {
        if (!container) container = document.getElementById("viewContainer");
        if (!container) return;
        const isBn = getIsBn();
        const [users, attendanceList, payrollList, loansList, leavesList, salesRaw, invoicesRaw] = await Promise.all([
          dbGetAll("users"),
          dbGetAll("staffAttendance"),
          dbGetAll("staffPayroll"),
          dbGetAll("staffLoans"),
          dbGetAll("staffLeaves"),
          dbGetAll("sales"),
          dbGetAll("invoices")
        ]);
        const salesMap = new Map();
        (invoicesRaw || []).forEach(inv => { if (inv && (inv.invoiceNo || inv.id)) salesMap.set(String(inv.invoiceNo || inv.id), inv); });
        (salesRaw || []).forEach(s => { if (s && (s.invoiceNo || s.id)) salesMap.set(String(s.invoiceNo || s.id), s); });
        const salesList = Array.from(salesMap.values());

        const allStaffList = (users || []).filter(u => u && u.status !== "Deleted");
        const attDate = window.App.staffAttendanceDate || formatDateToYMD(new Date());
        const sheetMonth = window.App.staffSalarySheetMonth || attDate.slice(0, 7);
        const searchQ = (window.App.staffSearchQuery || "").trim().toLowerCase();
        const statusFilter = window.App.staffStatusFilter || "all";
        const selectedStaffStatuses = (Array.isArray(window.App.staffStatusFilters) && window.App.staffStatusFilters.length > 0)
          ? window.App.staffStatusFilters
          : [statusFilter];
        const attSubView = window.App.staffAttendanceSubView || "daily";

        // Pre-compute monthly summaries for all staff for fast KPI & filtering
        const summaryByStaffId = {};
        let totalMonthNetPayable = 0;
        let totalMonthRemainingDue = 0;
        let dueStaffCount = 0;
        let paidStaffCount = 0;
        let loanStaffCount = 0;

        allStaffList.forEach(s => {
          const c = window.App.computeStaffMonthlyPayrollSummary(s, sheetMonth, attendanceList, payrollList, loansList, leavesList, salesList);
          summaryByStaffId[String(s.id)] = c;
          totalMonthNetPayable += c.netPayable;
          totalMonthRemainingDue += c.remainingSalaryDue;
          if (c.remainingSalaryDue > 0) dueStaffCount++;
          else paidStaffCount++;
          if (c.totalLoanBalance > 0) loanStaffCount++;
        });

        // Apply Search & Status Filter
        const staffList = allStaffList.filter(s => {
          const c = summaryByStaffId[String(s.id)];
          if (searchQ) {
            const hay = `${s.name || ""} ${s.username || ""} ${s.designation || ""} ${s.role || ""} ${s.phone || ""}`.toLowerCase();
            if (!hay.includes(searchQ)) return false;
          }
          if (!selectedStaffStatuses.includes("all")) {
            const matched = selectedStaffStatuses.some(fk => {
              if (fk === "due") return c && c.remainingSalaryDue > 0;
              if (fk === "paid") return c && c.remainingSalaryDue <= 0;
              if (fk === "loan") return c && c.totalLoanBalance > 0;
              return false;
            });
            if (!matched) return false;
          }
          return true;
        });

        const todayAttMap = {};
        (attendanceList || []).forEach(a => {
          if (a && a.date === attDate && a.staffId) {
            todayAttMap[String(a.staffId)] = a;
          }
        });

        let presentToday = 0;
        let absentToday = 0;
        let lateToday = 0;
        allStaffList.forEach(s => {
          const rec = todayAttMap[String(s.id)];
          const st = rec ? rec.status : "";
          if (st === "Present" || st === "Half-Day" || st === "Late") presentToday++;
          if (st === "Late") lateToday++;
          if (st === "Absent" || st === "Unpaid Leave") absentToday++;
        });

        const monthPayrolls = (payrollList || []).filter(p => (p.month || (p.date || "").slice(0, 7)) === sheetMonth);
        const totalMonthPaid = monthPayrolls.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
        const totalMonthlyBase = allStaffList.reduce((sum, s) => sum + (parseFloat(s.baseSalary) || 0), 0);
        const totalActiveLoanBal = (loansList || []).reduce((sum, ln) => sum + Math.max(0, parseFloat(ln.remainingBalance) || 0), 0);
        const totalIssuedLoanAmt = (loansList || []).reduce((sum, ln) => sum + Math.max(0, parseFloat(ln.loanAmount) || 0), 0);
        const loanRecoveryPct = totalIssuedLoanAmt > 0 ? Math.round(((totalIssuedLoanAmt - totalActiveLoanBal) / totalIssuedLoanAmt) * 100) : 100;
        const attPresentPct = allStaffList.length > 0 ? Math.round((presentToday / allStaffList.length) * 100) : 0;
        const salaryPaidPct = (totalMonthPaid + totalMonthRemainingDue) > 0
          ? Math.round((totalMonthPaid / (totalMonthPaid + totalMonthRemainingDue)) * 100)
          : 0;

        const activeTab = window.App.staffPayrollTab || "roster";
        if (!window.App._paginationCallbacks) window.App._paginationCallbacks = {};
        const _reRenderHrHub = () => {
          const c = document.getElementById("viewContainer");
          if (c) window.App.renderStaffPayrollView(c);
        };
        [
          "hr_roster", "hr_attendance_daily", "hr_attendance_grid", "hr_attendance_single",
          "hr_payroll_sheet", "hr_loans", "hr_leaves", "hr_history"
        ].forEach(id => { window.App._paginationCallbacks[id] = _reRenderHrHub; });

        let tabBodyHtml = "";

        const selectedStaffTabs = (Array.isArray(window.App.staffPayrollTabs) && window.App.staffPayrollTabs.length > 0)
          ? window.App.staffPayrollTabs
          : [activeTab];
        const hasStaffTab = (k) => selectedStaffTabs.includes(k);
        const showMultiStaffHdr = selectedStaffTabs.length > 1;
        // TAB 1: STAFF ROSTER, SALARY STRUCTURE & COMMISSION
        if (hasStaffTab("roster")) {
          if (showMultiStaffHdr) tabBodyHtml += window.App.msSectionHeader(isBn ? "স্টাফ ও কমিশন" : "Roster & Commission", `${staffList.length}`);
          const { pagedItems: pagedRoster, paginationHtml: rosterPaginationHtml } = window.App.paginate(staffList, "hr_roster");
          tabBodyHtml += `
            <div class="sub-header-bar">
              <div style="font-size:13px; font-weight:700; color:var(--text-main);">
                👨‍💼 ${isBn ? `স্টাফ রস্টার, সেলস টার্গেট ও কমিশন (${staffList.length}/${allStaffList.length} জন)` : `Staff Roster, Sales Target & Commission (${staffList.length}/${allStaffList.length})`}
              </div>
              <div class="action-btn-grid">
                <button class="btn btn-sm btn-outline" onclick="App.openStaffRosterPrintPreview('${sheetMonth}')">
                  🖨️ ${isBn ? "স্টাফ তালিকা ও টার্গেট প্রিন্ট" : "Print Staff Roster"}
                </button>
                <button class="btn btn-sm btn-outline" onclick="App.openAddOrEditStaffPayrollProfileModal()">
                  ➕ ${isBn ? "নতুন স্টাফ যোগ" : "Add Staff"}
                </button>
                <button class="btn btn-sm btn-outline" onclick="App.switchStaffPayrollTab('salary_sheet')">
                  🧮 ${isBn ? "অটো বেতন শিট" : "Salary Sheet"}
                </button>
                <button class="btn btn-sm btn-primary" onclick="App.openPayStaffSalaryModal()">
                  💵 ${isBn ? "দ্রুত অগ্রিম / বেতন প্রদান" : "Quick Advance / Pay"}
                </button>
              </div>
            </div>
            <div style="overflow-x:auto;">
              <table class="data-table" style="width:100%; border-collapse:collapse; font-size:12.5px; font-variant-numeric:tabular-nums;">
                <thead>
                  <tr style="background:var(--bg-surface-alt); text-align:left; border-bottom:1px solid var(--border-color);">
                    <th style="padding:9px;">${isBn ? "স্টাফের নাম ও পদবী" : "Staff Name & Role"}</th>
                    <th style="padding:9px;">${isBn ? "ডিউটি ও OT হার" : "Shift & OT Rate"}</th>
                    <th style="padding:9px; text-align:right;">${isBn ? "মূল বেতন" : "Base Salary"}</th>
                    <th style="padding:9px; min-width:175px;">${isBn ? "সেলস টার্গেট ও কমিশন প্রগ্রেস" : "Sales Target & Commission"}</th>
                    <th style="padding:9px; text-align:right;">${isBn ? "লোন ব্যালেন্স" : "Loan Balance"}</th>
                    <th style="padding:9px; text-align:right;">${isBn ? `চলতি মাসের বকেয়া (${sheetMonth})` : `Net Due (${sheetMonth})`}</th>
                    <th style="padding:9px; text-align:center;">${isBn ? "অ্যাকশন" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedRoster.length === 0 ? `
                    <tr><td colspan="7" style="padding:22px; text-align:center; color:var(--text-muted);">${isBn ? "ফিল্টার অনুযায়ী কোনো স্টাফ পাওয়া যায়নি।" : "No matching staff members found."}</td></tr>
                  ` : pagedRoster.map(s => {
                    const calc = summaryByStaffId[String(s.id)] || window.App.computeStaffMonthlyPayrollSummary(s, sheetMonth, attendanceList, payrollList, loansList, leavesList, salesList);
                    const initials = String(s.name || s.username || "S").trim().slice(0, 2).toUpperCase();
                    const targetBarColor = calc.targetAchievementPct >= 100 ? "var(--success)" : calc.targetAchievementPct >= 50 ? "var(--primary)" : "var(--warning)";
                    return `
                      <tr style="border-bottom:1px solid var(--border-color);">
                        <td style="padding:8px 9px;">
                          <div style="display:flex; align-items:center; gap:9px;">
                            <div style="width:32px; height:32px; border-radius:8px; background:var(--bg-surface-alt); border:1px solid var(--border-color); display:flex; align-items:center; justify-content:center; font-weight:700; font-size:12px; color:var(--primary); flex-shrink:0;">
                              ${escapeHtml(initials)}
                            </div>
                            <div>
                              <div style="font-weight:700; color:var(--primary); cursor:pointer;" onclick="App.openStaffIndividualLedgerModal('${s.id}')" title="${isBn ? 'ক্লিক করে একক খতিয়ান ও জব কার্ড দেখুন' : 'View Staff Ledger'}">
                                ${escapeHtml(s.name || s.username || "Staff")}
                              </div>
                              <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(s.designation || s.role || "Staff")} · ${escapeHtml(s.phone || "-")}</div>
                            </div>
                          </div>
                        </td>
                        <td style="padding:8px 9px;">
                          <div style="font-size:11.5px; font-weight:700;">${escapeHtml(s.shiftStart || "09:00")} – ${escapeHtml(s.shiftEnd || "21:00")}</div>
                          <div style="font-size:11px; color:var(--text-muted);">OT: ${formatMoney(calc.otRate)}/h · ${isBn ? "ছুটি:" : "Leave:"} ${calc.leaveDays}/${calc.leaveQuota}d</div>
                        </td>
                        <td style="padding:8px 9px; text-align:right; font-weight:700;">${formatMoney(calc.baseSalary)}</td>
                        <td style="padding:8px 9px;">
                          <div style="display:flex; justify-content:space-between; font-size:11.5px; gap:4px; flex-wrap:wrap;">
                            <span style="font-weight:700; color:var(--success);">+${formatMoney(calc.salesCommission)} (${calc.commPct}%)</span>
                            ${calc.targetBonus > 0 ? `<span style="font-weight:700; color:var(--primary); background:rgba(15, 118, 110, 0.1); padding:0 5px; border-radius:4px; font-size:10.5px;">🏆 +${formatMoney(calc.targetBonus)}</span>` : ""}
                            <span style="font-weight:700; color:var(--text-muted);">${calc.salesTarget > 0 ? `${calc.targetAchievementPct}%` : ""}</span>
                          </div>
                          <div style="font-size:10.5px; color:var(--text-muted);">${isBn ? "বিক্রয়:" : "Sales:"} ${formatMoney(calc.totalSalesAmount)}${calc.salesTarget > 0 ? ` / ${formatMoney(calc.salesTarget)}` : ""} (${calc.salesCount || 0} ${isBn ? "টি বিল" : "bills"})</div>
                          ${calc.salesTarget > 0 ? renderStaffProgressBar(calc.targetAchievementPct, targetBarColor, 5) : ""}
                        </td>
                        <td style="padding:8px 9px; text-align:right; font-weight:700; color:${calc.totalLoanBalance > 0 ? 'var(--danger)' : 'var(--text-muted)'};">
                          ${formatMoney(calc.totalLoanBalance)}
                        </td>
                        <td style="padding:8px 9px; text-align:right;">
                          <div style="font-weight:700; color:${calc.remainingSalaryDue > 0 ? 'var(--warning)' : 'var(--success)'};">${formatMoney(calc.remainingSalaryDue)}</div>
                          <div style="font-size:10.5px; color:var(--text-muted);">${isBn ? "পরিশোধিত:" : "Paid:"} ${formatMoney(calc.totalPaidThisMonth)}</div>
                        </td>
                        <td style="padding:8px 9px; text-align:center;">
                          <div style="display:flex; gap:4px; justify-content:center; flex-wrap:nowrap;">
                            <button class="btn btn-xs btn-primary" onclick="App.openProcessMonthlySalaryModal('${s.id}', '${sheetMonth}')" title="${isBn ? 'অটো বেতন শিট ও পরিশোধ' : 'Settle Salary'}">🧮 ${isBn ? "বেতন দিন" : "Settle"}</button>
                            <button class="btn btn-xs btn-outline" onclick="App.openStaffSalarySlipBeforeSettle('${s.id}', '${sheetMonth}')" title="${isBn ? 'মাসিক বেতন স্লিপ প্রিন্ট' : 'Print Monthly Payslip'}">🖨️</button>
                            <button class="btn btn-xs btn-outline" onclick="App.openSingleStaffMonthlyAttendance('${s.id}', '${sheetMonth}')" title="${isBn ? 'একক স্টাফের মাসিক ইন-আউট হাজিরা রিপোর্ট' : 'Single Staff Monthly In/Out Report'}">📅 ${isBn ? "হাজিরা" : "In/Out"}</button>
                            <button class="btn btn-xs btn-outline" onclick="App.openStaffIndividualLedgerModal('${s.id}')" title="${isBn ? 'একক স্টাফ খতিয়ান ও জব কার্ড' : 'Staff Ledger & Job Card'}">📖</button>
                            <button class="btn btn-xs btn-outline" onclick="App.openAddOrEditStaffPayrollProfileModal('${s.id}')" title="${isBn ? 'বেতন ও কমিশন সেটআপ' : 'Edit Setup'}">✏️</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:10px;">${rosterPaginationHtml}</div>
          `;
        }

        // TAB 2: DAILY ATTENDANCE + MONTHLY 1-31 CALENDAR MATRIX + SINGLE STAFF MONTHLY IN/OUT REPORT
        if (hasStaffTab("attendance")) {
          if (showMultiStaffHdr) tabBodyHtml += window.App.msSectionHeader(isBn ? "হাজিরা ও ক্যালেন্ডার" : "Attendance & Grid");
          const [yStr, mStr] = sheetMonth.split("-");
          const daysInMonth = new Date(parseInt(yStr, 10) || 2026, parseInt(mStr, 10) || 1, 0).getDate() || 30;
          const monthAttLookup = {};
          (attendanceList || []).forEach(a => {
            if (a && a.staffId && (a.date || "").startsWith(sheetMonth)) {
              monthAttLookup[`${a.staffId}_${a.date}`] = a.status;
            }
          });

          // Ensure a valid staff is selected when in 'single' sub-view
          let selectedStaffObj = null;
          if (window.App.selectedAttendanceStaffId) {
            selectedStaffObj = allStaffList.find(u => String(u.id) === String(window.App.selectedAttendanceStaffId)) || null;
          }
          if (attSubView === "single" && !selectedStaffObj && allStaffList.length > 0) {
            selectedStaffObj = staffList[0] || allStaffList[0];
            window.App.selectedAttendanceStaffId = String(selectedStaffObj.id);
          }

          const singleTimesheet = (attSubView === "single" && selectedStaffObj)
            ? window.App.computeSingleStaffFullMonthTimesheet(selectedStaffObj, sheetMonth, attendanceList, isBn)
            : null;

          const { pagedItems: pagedDailyStaff, paginationHtml: dailyAttPaginationHtml } = window.App.paginate(staffList, "hr_attendance_daily");
          const { pagedItems: pagedGridStaff, paginationHtml: gridAttPaginationHtml } = window.App.paginate(staffList, "hr_attendance_grid");
          const { pagedItems: pagedSingleRows, paginationHtml: singleAttPaginationHtml } = singleTimesheet
            ? window.App.paginate(singleTimesheet.rows, "hr_attendance_single")
            : { pagedItems: [], paginationHtml: "" };

          tabBodyHtml += `
            <div class="sub-header-bar" style="margin-bottom:12px;">
              <div class="action-btn-grid" style="flex:1 1 auto;">
                <!-- Sub-View Toggle: Daily vs Monthly 1-31 Grid vs Single Staff Monthly Report -->
                <button class="btn btn-xs ${attSubView === 'daily' ? 'btn-primary' : 'btn-outline'}" onclick="App.setStaffAttendanceSubView('daily')">
                  📋 ${isBn ? "দৈনিক ইন-আউট ও OT" : "Daily In/Out & OT"}
                </button>
                <button class="btn btn-xs ${attSubView === 'grid' ? 'btn-primary' : 'btn-outline'}" onclick="App.setStaffAttendanceSubView('grid')">
                  🗓️ ${isBn ? `মাসিক ক্যালেন্ডার গ্রিড (১–${daysInMonth})` : `Monthly Grid (1–${daysInMonth})`}
                </button>
                <button class="btn btn-xs ${attSubView === 'single' ? 'btn-primary' : 'btn-outline'}" onclick="App.setStaffAttendanceSubView('single')">
                  👤 ${isBn ? "একক স্টাফ মাসিক রিপোর্ট (ইন-আউট)" : "Single Staff Monthly Report"}
                </button>
              </div>

              <div class="action-btn-grid" style="flex:1 1 auto;">
                <!-- Staff Selector Dropdown for Instant Single Staff Report -->
                <select class="form-control" style="width:auto; min-width:170px; height:36px; font-size:12px; font-weight:700;" onchange="App.selectStaffForMonthlyAttendance(this.value)" title="${isBn ? 'যেকোনো স্টাফের পুরো মাসের ইন-আউট রিপোর্ট দেখুন' : 'Select staff for monthly In/Out report'}">
                  <option value="">👥 ${isBn ? "-- সকল স্টাফ (একক রিপোর্ট) --" : "-- All Staff (Single Report) --"}</option>
                  ${allStaffList.map(u => `
                    <option value="${u.id}" ${(attSubView === 'single' && selectedStaffObj && String(selectedStaffObj.id) === String(u.id)) ? 'selected' : ''}>
                      👤 ${escapeHtml(u.name || u.username)} (${escapeHtml(u.designation || 'Staff')})
                    </option>
                  `).join("")}
                </select>

                ${attSubView === "daily" ? `
                  <input type="date" class="form-control" style="width:auto; height:36px; font-weight:700;" value="${attDate}" onchange="window.App.staffAttendanceDate=this.value; window.App.staffSalarySheetMonth=this.value.slice(0,7); App.renderStaffPayrollView();" />
                ` : `
                  <input type="month" class="form-control" style="width:auto; height:36px; font-weight:700;" value="${sheetMonth}" onchange="window.App.staffSalarySheetMonth=this.value; App.renderStaffPayrollView();" />
                `}

                ${attSubView === "daily" ? `
                  <button class="btn btn-sm btn-primary" onclick="App.markAllStaffAttendance('${attDate}', 'Present')">
                    ✅ ${isBn ? "সবাইকে উপস্থিত মার্ক করুন" : "Mark All Present"}
                  </button>
                  <button class="btn btn-sm btn-outline" onclick="App.openDailyAttendanceSheetPrint('${attDate}')">
                    🖨️ ${isBn ? "দৈনিক হাজিরা শিট প্রিন্ট" : "Print Daily Sheet"}
                  </button>
                ` : ""}
                ${attSubView === "grid" ? `
                  <button class="btn btn-sm btn-primary" onclick="App.openMonthlyAttendanceGridPrint('${sheetMonth}')">
                    🖨️ ${isBn ? `১–${daysInMonth} ক্যালেন্ডার গ্রিড প্রিন্ট (Landscape)` : `Print 1–${daysInMonth} Grid (Landscape)`}
                  </button>
                ` : ""}
                ${attSubView === "single" && selectedStaffObj ? `
                  <button class="btn btn-sm btn-primary" onclick="App.openStaffJobCardPrintPreview('${selectedStaffObj.id}', '${sheetMonth}')">
                    🖨️ ${isBn ? "একক স্টাফের ইন-আউট রিপোর্ট প্রিন্ট" : "Print Staff In/Out Report"}
                  </button>
                ` : ""}
                <button class="btn btn-sm btn-outline" onclick="App.openMonthlyAttendanceReportPrint('${sheetMonth}')">
                  🖨️ ${isBn ? "সকল স্টাফ সামারি প্রিন্ট" : "Print All Staff Summary"}
                </button>
              </div>
            </div>

            ${attSubView === "daily" ? `
              <div style="overflow-x:auto;">
                <table class="data-table" style="width:100%; border-collapse:collapse; font-size:12px; font-variant-numeric:tabular-nums;">
                  <thead>
                    <tr style="background:var(--bg-surface-alt); text-align:left; border-bottom:1px solid var(--border-color);">
                      <th style="padding:8px;">${isBn ? "স্টাফের নাম ও ডিউটি" : "Staff Name & Shift"}</th>
                      <th style="padding:8px; text-align:center;">${isBn ? "আজকের স্ট্যাটাস" : "Status"}</th>
                      <th style="padding:8px; text-align:center;">${isBn ? "ইন-টাইম (কখন ঢুকছে)" : "In-Time"}</th>
                      <th style="padding:8px; text-align:center;">${isBn ? "আউট-টাইম (কখন বের হয়েছে)" : "Out-Time"}</th>
                      <th style="padding:8px; text-align:center; width:85px;">${isBn ? "ওভারটাইম (ঘণ্টা)" : "OT (Hrs)"}</th>
                      <th style="padding:8px; text-align:center;">${isBn ? "দ্রুত হাজিরা ও একক রিপোর্ট" : "Quick Mark & Report"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${pagedDailyStaff.map(s => {
                      const rec = todayAttMap[String(s.id)] || {};
                      const st = rec.status || "Not Marked";
                      const inTime = rec.inTime || s.shiftStart || "09:00";
                      const outTime = rec.outTime || s.shiftEnd || "21:00";
                      const otHours = parseFloat(rec.otHours) || 0;
                      const badgeColor = st === "Present" ? "var(--success)" : st === "Late" ? "var(--warning)" : st === "Half-Day" ? "var(--warning)" : st === "Leave" ? "var(--primary)" : (st === "Absent" || st === "Unpaid Leave") ? "var(--danger)" : "var(--text-muted)";
                      const stLabelBn = st === "Present" ? "✅ উপস্থিত" : st === "Late" ? "⏰ লেট" : st === "Half-Day" ? "🌗 হাফ-ডে" : st === "Leave" ? "🏖️ ছুটি" : st === "Unpaid Leave" ? "💸 বিনা বেতনে ছুটি" : st === "Absent" ? "❌ অনুপস্থিত" : "⏳ অচিহ্নিত";
                      return `
                        <tr style="border-bottom:1px solid var(--border-color);" data-att-row="${s.id}">
                          <td style="padding:8px;">
                            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                              <span style="font-weight:700; color:var(--primary); cursor:pointer;" onclick="App.openSingleStaffMonthlyAttendance('${s.id}', '${sheetMonth}')">${escapeHtml(s.name || s.username || "Staff")}</span>
                              <button class="btn btn-xs btn-outline" style="padding:1px 6px; font-size:10.5px;" onclick="App.openSingleStaffMonthlyAttendance('${s.id}', '${sheetMonth}')" title="${isBn ? 'এই স্টাফের পুরো মাসের প্রতিদিনের ইন-আউট রিপোর্ট দেখুন' : 'View Single Staff Monthly In/Out Report'}">
                                📄 ${isBn ? "একক রিপোর্ট" : "Report"}
                              </button>
                            </div>
                            <div style="font-size:10.5px; color:var(--text-muted);">${escapeHtml(s.designation || "Staff")} · ${formatHmTo12Hour(s.shiftStart || "09:00")} – ${formatHmTo12Hour(s.shiftEnd || "21:00")}</div>
                          </td>
                          <td style="padding:8px; text-align:center; font-weight:700; color:${badgeColor};">${isBn ? stLabelBn : st}</td>
                          <td style="padding:8px; text-align:center;">
                            <input type="time" id="attIn_${s.id}" class="form-control" style="height:30px; font-size:11.5px; width:105px; margin:0 auto;" value="${escapeHtml(inTime)}" onchange="App.saveStaffAttendanceTimeAndOt('${s.id}', '${attDate}', 'in')" />
                          </td>
                          <td style="padding:8px; text-align:center;">
                            <input type="time" id="attOut_${s.id}" class="form-control" style="height:30px; font-size:11.5px; width:105px; margin:0 auto;" value="${escapeHtml(outTime)}" onchange="App.saveStaffAttendanceTimeAndOt('${s.id}', '${attDate}', 'out')" />
                          </td>
                          <td style="padding:8px; text-align:center;">
                            <input type="number" step="0.5" min="0" id="attOt_${s.id}" class="form-control" style="height:30px; font-size:12px; width:72px; text-align:center; font-weight:700; margin:0 auto;" value="${otHours}" onchange="App.saveStaffAttendanceTimeAndOt('${s.id}', '${attDate}', 'ot')" />
                          </td>
                          <td style="padding:8px; text-align:center;">
                            <div style="display:inline-flex; gap:3px; flex-wrap:nowrap; background:var(--bg-surface-alt); padding:3px; border-radius:6px; border:1px solid var(--border-color);">
                              <button class="btn btn-xs ${st === 'Present' ? 'btn-primary' : 'btn-outline'}" style="border:none;" onclick="App.markStaffDailyAttendance('${s.id}', '${attDate}', 'Present')">✅ ${isBn ? "উপস্থিত" : "P"}</button>
                              <button class="btn btn-xs ${st === 'Late' ? 'btn-primary' : 'btn-outline'}" style="border:none;" onclick="App.markStaffDailyAttendance('${s.id}', '${attDate}', 'Late')">⏰ ${isBn ? "লেট" : "L"}</button>
                              <button class="btn btn-xs ${st === 'Half-Day' ? 'btn-primary' : 'btn-outline'}" style="border:none;" onclick="App.markStaffDailyAttendance('${s.id}', '${attDate}', 'Half-Day')">🌗 ${isBn ? "হাফ" : "H"}</button>
                              <button class="btn btn-xs ${st === 'Leave' ? 'btn-primary' : 'btn-outline'}" style="border:none;" onclick="App.markStaffDailyAttendance('${s.id}', '${attDate}', 'Leave')">🏖️ ${isBn ? "ছুটি" : "LV"}</button>
                              <button class="btn btn-xs ${st === 'Absent' ? 'btn-primary' : 'btn-outline'}" style="border:none;" onclick="App.markStaffDailyAttendance('${s.id}', '${attDate}', 'Absent')">❌ ${isBn ? "অনুপস্থিত" : "A"}</button>
                            </div>
                          </td>
                        </tr>
                      `;
                    }).join("")}
                  </tbody>
                </table>
              </div>
              <div style="margin-top:10px;">${dailyAttPaginationHtml}</div>
            ` : attSubView === "grid" ? `
              <!-- Monthly 1-31 Visual Attendance Calendar Matrix -->
              <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:8px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                <span>💡 ${isBn ? "যেকোনো তারিখের ঘরে ক্লিক করে স্ট্যাটাস (P → L → H → LV → A) পরিবর্তন করুন, অথবা নামের পাশে 📄 বাটনে ক্লিক করে একক ইন-আউট রিপোর্ট দেখুন।" : "Click any day cell to cycle status, or click 📄 next to staff name for full In/Out report."}</span>
                <span>
                  <strong style="color:var(--success);">P</strong>=${isBn ? "উপস্থিত" : "Present"} ·
                  <strong style="color:var(--warning);">L</strong>=${isBn ? "লেট" : "Late"} ·
                  <strong style="color:var(--warning);">H</strong>=${isBn ? "হাফ-ডে" : "Half"} ·
                  <strong style="color:var(--primary);">LV</strong>=${isBn ? "ছুটি" : "Leave"} ·
                  <strong style="color:var(--danger);">A</strong>=${isBn ? "অনুপস্থিত" : "Absent"}
                </span>
              </div>
              <div style="overflow-x:auto; border:1px solid var(--border-color); border-radius:8px;">
                <table style="width:100%; border-collapse:collapse; font-size:11px; font-variant-numeric:tabular-nums;">
                  <thead>
                    <tr style="background:var(--bg-surface-alt); border-bottom:1px solid var(--border-color);">
                      <th style="padding:6px 8px; text-align:left; min-width:165px; position:sticky; left:0; background:var(--bg-surface-alt); z-index:1;">${isBn ? "স্টাফ ও একক রিপোর্ট" : "Staff & Report"}</th>
                      ${Array.from({ length: daysInMonth }, (_, idx) => {
                        const dNum = idx + 1;
                        return `<th style="padding:5px 3px; text-align:center; min-width:24px; border-left:1px solid var(--border-color);">${dNum}</th>`;
                      }).join("")}
                      <th style="padding:6px; text-align:center; border-left:1px solid var(--border-color);">P/L/A</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${pagedGridStaff.map(s => {
                      const c = summaryByStaffId[String(s.id)] || {};
                      const cellsHtml = Array.from({ length: daysInMonth }, (_, idx) => {
                        const dNum = String(idx + 1).padStart(2, "0");
                        const ymd = `${sheetMonth}-${dNum}`;
                        const st = monthAttLookup[`${s.id}_${ymd}`] || "";
                        const code = st === "Present" ? "P" : st === "Late" ? "L" : st === "Half-Day" ? "H" : st === "Leave" ? "LV" : (st === "Absent" || st === "Unpaid Leave") ? "A" : "·";
                        const color = st === "Present" ? "var(--success)" : (st === "Late" || st === "Half-Day") ? "var(--warning)" : st === "Leave" ? "var(--primary)" : (st === "Absent" || st === "Unpaid Leave") ? "var(--danger)" : "var(--text-muted)";
                        const bg = st === "Present" ? "rgba(22,163,74,0.10)" : (st === "Late" || st === "Half-Day") ? "rgba(217,119,6,0.12)" : st === "Leave" ? "rgba(37,99,235,0.10)" : (st === "Absent" || st === "Unpaid Leave") ? "rgba(220,38,38,0.12)" : "transparent";
                        return `
                          <td onclick="App.cycleStaffGridAttendance('${s.id}', '${ymd}')" title="${escapeHtml(s.name || s.username)} — ${ymd}: ${st || 'Not Marked'}" style="padding:5px 2px; text-align:center; font-weight:700; color:${color}; background:${bg}; border-left:1px solid var(--border-color); cursor:pointer; user-select:none;">
                            ${code}
                          </td>
                        `;
                      }).join("");
                      return `
                        <tr style="border-bottom:1px solid var(--border-color);">
                          <td style="padding:6px 8px; font-weight:700; white-space:nowrap; position:sticky; left:0; background:var(--bg-surface); z-index:1;">
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                              <span style="cursor:pointer; color:var(--primary);" onclick="App.openSingleStaffMonthlyAttendance('${s.id}', '${sheetMonth}')">${escapeHtml(s.name || s.username)}</span>
                              <button class="btn btn-xs btn-outline" style="padding:1px 5px; font-size:10px;" onclick="App.openSingleStaffMonthlyAttendance('${s.id}', '${sheetMonth}')" title="${isBn ? 'একক মাসিক ইন-আউট রিপোর্ট দেখুন' : 'View Single Staff Monthly Report'}">📄 ${isBn ? "রিপোর্ট" : "Log"}</button>
                            </div>
                          </td>
                          ${cellsHtml}
                          <td style="padding:6px; text-align:center; font-weight:700; white-space:nowrap; border-left:1px solid var(--border-color);">
                            <span style="color:var(--success);">${c.presentDays || 0}</span>/<span style="color:var(--warning);">${c.lateDays || 0}</span>/<span style="color:var(--danger);">${(c.absentDays || 0) + (c.unpaidLeaveDays || 0)}</span>
                          </td>
                        </tr>
                      `;
                    }).join("")}
                  </tbody>
                </table>
              </div>
              <div style="margin-top:10px;">${gridAttPaginationHtml}</div>
            ` : `
              <!-- Single Staff Full Month 1-30/31 In/Out Timesheet Report -->
              ${!selectedStaffObj || !singleTimesheet ? `
                <div style="padding:24px; text-align:center; color:var(--text-muted);">${isBn ? "একক রিপোর্ট দেখার জন্য উপরে ড্রপডাউন থেকে একজন স্টাফ নির্বাচন করুন।" : "Please select a staff member from the dropdown above."}</div>
              ` : `
                <div style="background:var(--bg-surface-alt); border:1px solid var(--border-color); border-radius:10px; padding:12px 14px; margin-bottom:12px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
                    <div>
                      <div style="font-size:15px; font-weight:700; color:var(--text-main);">
                        👤 ${escapeHtml(selectedStaffObj.name || selectedStaffObj.username)}
                        <span style="font-size:12px; font-weight:700; color:var(--text-muted);">(${escapeHtml(selectedStaffObj.designation || "Staff")} · 📞 ${escapeHtml(selectedStaffObj.phone || "-")})</span>
                      </div>
                      <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
                        ⏰ ${isBn ? "নির্ধারিত ডিউটি সময়:" : "Scheduled Shift:"}
                        <strong style="color:var(--primary);">${singleTimesheet.shiftStart12h} – ${singleTimesheet.shiftEnd12h}</strong>
                        • 🗓️ ${isBn ? `মাস: ${sheetMonth} (১ থেকে ${singleTimesheet.daysInMonth} তারিখ পূর্ণাঙ্গ ইন-আউট তালিকা)` : `Month: ${sheetMonth} (Full 1–${singleTimesheet.daysInMonth} Daily In/Out Log)`}
                      </div>
                    </div>
                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                      <button class="btn btn-xs btn-outline" onclick="App.openStaffIndividualLedgerModal('${selectedStaffObj.id}')">
                        📖 ${isBn ? "স্টাফ খতিয়ান" : "Staff Ledger"}
                      </button>
                      <button class="btn btn-xs btn-primary" onclick="App.openStaffJobCardPrintPreview('${selectedStaffObj.id}', '${sheetMonth}')">
                        🖨️ ${isBn ? "A4 জব-কার্ড / থার্মাল স্লিপ প্রিন্ট" : "Print A4 / Thermal Slip"}
                      </button>
                    </div>
                  </div>

                  <!-- Single Staff Monthly KPI Summary Strip -->
                  <div class="grid-4" style="gap:8px;">
                    <div style="background:var(--bg-surface); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                      <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "মোট উপস্থিতি ও ছুটি" : "Attendance Summary"}</div>
                      <div style="font-size:13px; font-weight:700; margin-top:2px;">
                        <span style="color:var(--success);">${isBn ? "উপস্থিত:" : "P:"} ${singleTimesheet.presentDays}</span> ·
                        <span style="color:var(--warning);">${isBn ? "হাফ:" : "H:"} ${singleTimesheet.halfDays}</span> ·
                        <span style="color:var(--primary);">${isBn ? "ছুটি:" : "LV:"} ${singleTimesheet.leaveDays}</span> ·
                        <span style="color:var(--danger);">${isBn ? "অনু:" : "A:"} ${singleTimesheet.absentDays + singleTimesheet.unpaidLeaveDays}</span>
                      </div>
                    </div>
                    <div style="background:var(--bg-surface); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                      <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "মাসে মোট কাজের সময়" : "Total Worked Hours"}</div>
                      <div style="font-size:14px; font-weight:700; color:var(--primary); margin-top:2px;">⏱️ ${singleTimesheet.totalWorkedLabel}</div>
                    </div>
                    <div style="background:var(--bg-surface); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                      <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "মোট লেট ও আর্লি আউট" : "Total Late & Early-Out"}</div>
                      <div style="font-size:12.5px; font-weight:700; margin-top:2px;">
                        <span style="color:var(--warning);">${isBn ? `লেট (${singleTimesheet.lateDays} দিন): ${singleTimesheet.totalLateLabel}` : `Late: ${singleTimesheet.totalLateLabel}`}</span>
                        ${singleTimesheet.totalEarlyOutMinutes > 0 ? ` · <span style="color:var(--danger);">${isBn ? `আর্লি: ${singleTimesheet.totalEarlyOutLabel}` : `Early: ${singleTimesheet.totalEarlyOutLabel}`}</span>` : ""}
                      </div>
                    </div>
                    <div style="background:var(--bg-surface); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color);">
                      <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "মোট ওভারটাইম (OT)" : "Total Overtime"}</div>
                      <div style="font-size:14px; font-weight:700; color:var(--success); margin-top:2px;">⚡ ${singleTimesheet.totalOtHours} ${isBn ? "ঘণ্টা" : "Hrs"}</div>
                    </div>
                  </div>
                </div>

                <!-- 1 to 30/31 Complete Daily Date, In-Time & Out-Time Table -->
                <div style="overflow-x:auto; border:1px solid var(--border-color); border-radius:8px;">
                  <table class="data-table" style="width:100%; border-collapse:collapse; font-size:12px; font-variant-numeric:tabular-nums;">
                    <thead>
                      <tr style="background:var(--bg-surface-alt); text-align:left; border-bottom:1px solid var(--border-color);">
                        <th style="padding:8px 10px;">${isBn ? "তারিখ ও বার" : "Date & Day"}</th>
                        <th style="padding:8px; text-align:center;">${isBn ? "হাজিরা স্ট্যাটাস" : "Status"}</th>
                        <th style="padding:8px; text-align:center;">${isBn ? "কখন ঢুকছে (In-Time)" : "In-Time (Entered)"}</th>
                        <th style="padding:8px; text-align:center;">${isBn ? "কখন বের হয়েছে (Out-Time)" : "Out-Time (Exited)"}</th>
                        <th style="padding:8px; text-align:center;">${isBn ? "লেট / আর্লি আউট হিসাব" : "Late / Early-Out"}</th>
                        <th style="padding:8px; text-align:center;">${isBn ? "মোট কাজের ঘণ্টা" : "Worked Hours"}</th>
                        <th style="padding:8px; text-align:center; width:85px;">${isBn ? "ওভারটাইম (OT)" : "OT (Hrs)"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${pagedSingleRows.map(r => {
                        const rowBg = r.status === "Absent" || r.status === "Unpaid Leave"
                          ? "rgba(220,38,38,0.04)"
                          : r.status === "Leave"
                          ? "rgba(37,99,235,0.04)"
                          : r.status === "Not Marked"
                          ? "transparent"
                          : "rgba(22,163,74,0.03)";
                        return `
                          <tr style="border-bottom:1px solid var(--border-color); background:${rowBg};">
                            <td style="padding:7px 10px;">
                              <div style="font-weight:700; color:var(--text-main);">${escapeHtml(r.ymd)}</div>
                              <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(r.dayName)}</div>
                            </td>
                            <td style="padding:7px 8px; text-align:center;">
                              <select id="singleAttStatus_${selectedStaffObj.id}_${r.ymd}" class="form-control" style="height:28px; font-size:11.5px; font-weight:700; width:135px; margin:0 auto;" onchange="App.saveSingleStaffDateAttendance('${selectedStaffObj.id}', '${r.ymd}', 'status')">
                                <option value="Not Marked" ${r.status === "Not Marked" ? "selected" : ""}>⏳ ${isBn ? "অচিহ্নিত (-)" : "Not Marked"}</option>
                                <option value="Present" ${r.status === "Present" ? "selected" : ""}>✅ ${isBn ? "উপস্থিত (Present)" : "Present"}</option>
                                <option value="Late" ${r.status === "Late" ? "selected" : ""}>⏰ ${isBn ? "লেট (Late)" : "Late"}</option>
                                <option value="Half-Day" ${r.status === "Half-Day" ? "selected" : ""}>🌗 ${isBn ? "হাফ-ডে (Half)" : "Half-Day"}</option>
                                <option value="Leave" ${r.status === "Leave" ? "selected" : ""}>🏖️ ${isBn ? "সবেতন ছুটি" : "Paid Leave"}</option>
                                <option value="Unpaid Leave" ${r.status === "Unpaid Leave" ? "selected" : ""}>💸 ${isBn ? "বিনা বেতনে ছুটি" : "Unpaid Leave"}</option>
                                <option value="Absent" ${r.status === "Absent" ? "selected" : ""}>❌ ${isBn ? "অনুপস্থিত (Absent)" : "Absent"}</option>
                              </select>
                            </td>
                            <td style="padding:7px 8px; text-align:center;">
                              <div style="display:flex; align-items:center; justify-content:center; gap:6px;">
                                <input type="time" id="singleAttIn_${selectedStaffObj.id}_${r.ymd}" class="form-control" style="height:28px; font-size:11.5px; width:104px;" value="${escapeHtml(r.inTime)}" onchange="App.saveSingleStaffDateAttendance('${selectedStaffObj.id}', '${r.ymd}', 'in')" />
                                <span style="font-size:11px; font-weight:700; color:${r.isWorkedStatus ? 'var(--primary)' : 'var(--text-muted)'}; min-width:58px; text-align:left;">${escapeHtml(r.in12h)}</span>
                              </div>
                            </td>
                            <td style="padding:7px 8px; text-align:center;">
                              <div style="display:flex; align-items:center; justify-content:center; gap:6px;">
                                <input type="time" id="singleAttOut_${selectedStaffObj.id}_${r.ymd}" class="form-control" style="height:28px; font-size:11.5px; width:104px;" value="${escapeHtml(r.outTime)}" onchange="App.saveSingleStaffDateAttendance('${selectedStaffObj.id}', '${r.ymd}', 'out')" />
                                <span style="font-size:11px; font-weight:700; color:${r.isWorkedStatus ? 'var(--primary)' : 'var(--text-muted)'}; min-width:58px; text-align:left;">${escapeHtml(r.out12h)}</span>
                              </div>
                            </td>
                            <td style="padding:7px 8px; text-align:center; font-size:11.5px;">
                              ${r.timingNoteHtml}
                            </td>
                            <td style="padding:7px 8px; text-align:center; font-weight:700; color:${r.workedMins > 0 ? 'var(--text-main)' : 'var(--text-muted)'};">
                              ${escapeHtml(r.workedLabel)}
                            </td>
                            <td style="padding:7px 8px; text-align:center;">
                              <input type="number" step="0.5" min="0" id="singleAttOt_${selectedStaffObj.id}_${r.ymd}" class="form-control" style="height:28px; font-size:11.5px; width:68px; text-align:center; font-weight:700; margin:0 auto;" value="${r.otHours}" onchange="App.saveSingleStaffDateAttendance('${selectedStaffObj.id}', '${r.ymd}', 'ot')" />
                            </td>
                          </tr>
                        `;
                      }).join("")}
                    </tbody>
                  </table>
                </div>
                <div style="margin-top:10px;">${singleAttPaginationHtml}</div>
              `}
            `}
          `;
        }

        // TAB 3: AUTOMATED MONTHLY SALARY SHEET GENERATOR + BULK PAY ALL
        if (hasStaffTab("salary_sheet")) {
          if (showMultiStaffHdr) tabBodyHtml += window.App.msSectionHeader(isBn ? "অটো মাসিক বেতন শিট" : "Auto Salary Sheet");
          const { pagedItems: pagedSalaryStaff, paginationHtml: salarySheetPaginationHtml } = window.App.paginate(staffList, "hr_payroll_sheet");
          tabBodyHtml += `
            <div class="sub-header-bar">
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <label style="font-size:12.5px; font-weight:700;">🗓️ ${isBn ? "বেতন শিটের মাস:" : "Salary Sheet Month:"}</label>
                <input type="month" class="form-control" style="width:auto; height:36px; font-weight:700;" value="${sheetMonth}" onchange="window.App.staffSalarySheetMonth=this.value; App.renderStaffPayrollView();" />
              </div>
              <div class="action-btn-grid">
                ${dueStaffCount > 0 ? `
                  <button class="btn btn-sm btn-primary" onclick="App.openBulkPayAllSalaryModal('${sheetMonth}')">
                    ⚡ ${isBn ? `এক ক্লিকে সবার বকেয়া পরিশোধ (${dueStaffCount} জন • ${formatMoney(totalMonthRemainingDue)})` : `Pay All Due (${dueStaffCount} • ${formatMoney(totalMonthRemainingDue)})`}
                  </button>
                ` : ""}
                <button class="btn btn-sm btn-outline" onclick="App.openFullSalarySheetPrintPreview('${sheetMonth}')">
                  🖨️ ${isBn ? "সম্পূর্ণ বেতন শিট প্রিন্ট" : "Print Full Salary Sheet"}
                </button>
              </div>
            </div>
            <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:10px; background:var(--bg-surface-alt); padding:8px 12px; border-radius:6px; border:1px solid var(--border-color);">
              💡 ${isBn
                ? "হাজিরা, ওভারটাইম, সেলস কমিশন, নেওয়া অগ্রিম ও লোন কিস্তি অনুযায়ী নিচের বেতন শিটটি স্বয়ংক্রিয়ভাবে তৈরি হয়েছে। এককভাবে এডিট করে পরিশোধ করতে 'বেতন পরিশোধ' বাটনে অথবা সবার বকেয়া একসাথে দিতে উপরে 'এক ক্লিকে সবার বকেয়া পরিশোধ' বাটনে ক্লিক করুন।"
                : "Auto-calculated from attendance, overtime, sales commission, advances & loan EMIs. Settle individually or click 'Pay All Due' to disburse all pending salaries at once."}
            </div>
            <div style="overflow-x:auto;">
              <table class="data-table" style="width:100%; border-collapse:collapse; font-size:12px; font-variant-numeric:tabular-nums;">
                <thead>
                  <tr style="background:var(--bg-surface-alt); text-align:left; border-bottom:1px solid var(--border-color);">
                    <th style="padding:8px;">${isBn ? "স্টাফ" : "Staff"}</th>
                    <th style="padding:8px; text-align:center;">${isBn ? "হাজিরা সারাংশ" : "Attendance"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "মূল বেতন" : "Base"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "+ OT ও কমিশন" : "+ OT & Comm."}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "− হাজিরা কর্তন" : "− Att. Deduct"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "− অগ্রিম ও লোন" : "− Adv & Loan"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "নিট প্রদেয়" : "Net Payable"}</th>
                    <th style="padding:8px; text-align:right;">${isBn ? "পরিশোধিত / বকেয়া" : "Paid / Due"}</th>
                    <th style="padding:8px; text-align:center;">${isBn ? "অ্যাকশন" : "Action"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedSalaryStaff.map(s => {
                    const c = summaryByStaffId[String(s.id)] || window.App.computeStaffMonthlyPayrollSummary(s, sheetMonth, attendanceList, payrollList, loansList, leavesList, salesList);
                    return `
                      <tr style="border-bottom:1px solid var(--border-color);">
                        <td style="padding:8px; font-weight:700;">${escapeHtml(s.name || s.username)}</td>
                        <td style="padding:8px; text-align:center; font-size:11px;">
                          <span style="color:var(--success); font-weight:700;">P:${c.presentDays}</span> ·
                          <span style="color:var(--warning); font-weight:700;">L:${c.lateDays}</span> ·
                          <span style="color:var(--warning); font-weight:700;">H:${c.halfDays}</span> ·
                          <span style="color:var(--danger); font-weight:700;">A:${c.absentDays + c.unpaidLeaveDays}</span>
                          ${c.totalOtHours > 0 ? `<div style="color:var(--primary); font-weight:700;">OT: ${c.totalOtHours}h</div>` : ""}
                        </td>
                        <td style="padding:8px; text-align:right; font-weight:700;">${formatMoney(c.baseSalary)}</td>
                        <td style="padding:8px; text-align:right; color:var(--success); font-weight:700;">
                          +${formatMoney(c.otPay + c.salesCommission + (c.targetBonus || 0))}
                          <div style="font-size:10px; color:var(--text-muted);">OT:${formatMoney(c.otPay)} · C:${formatMoney(c.salesCommission)}${c.targetBonus > 0 ? ` · 🏆B:${formatMoney(c.targetBonus)}` : ""}</div>
                        </td>
                        <td style="padding:8px; text-align:right; color:var(--danger); font-weight:700;">
                          −${formatMoney(c.attendanceDeduction)}
                          <div style="font-size:10px; color:var(--text-muted);">(${c.effectiveDeductDays} ${isBn ? "দিন" : "d"})</div>
                        </td>
                        <td style="padding:8px; text-align:right; color:var(--danger); font-weight:700;">
                          −${formatMoney(c.advanceTaken + c.suggestedLoanEmi)}
                          <div style="font-size:10px; color:var(--text-muted);">Adv:${formatMoney(c.advanceTaken)} · Loan:${formatMoney(c.suggestedLoanEmi)}</div>
                        </td>
                        <td style="padding:8px; text-align:right; font-weight:700; color:var(--primary);">${formatMoney(c.netPayable)}</td>
                        <td style="padding:8px; text-align:right;">
                          <div style="font-weight:700; color:${c.remainingSalaryDue > 0 ? 'var(--warning)' : 'var(--success)'};">${isBn ? "বকেয়া:" : "Due:"} ${formatMoney(c.remainingSalaryDue)}</div>
                          <div style="font-size:10.5px; color:var(--success);">${isBn ? "পরিশোধ:" : "Paid:"} ${formatMoney(c.salaryAlreadyPaid)}</div>
                        </td>
                        <td style="padding:8px; text-align:center;">
                          <div style="display:inline-flex; gap:4px; align-items:center; justify-content:center; flex-wrap:wrap;">
                            <button class="btn btn-xs btn-outline" onclick="App.openStaffSalarySlipBeforeSettle('${s.id}', '${sheetMonth}')" title="${isBn ? 'সেটেল করার আগে শুধু পে-স্লিপ প্রিন্ট করুন' : 'Print payslip without settling'}">
                              🖨️ ${isBn ? "প্রিন্ট" : "Print"}
                            </button>
                            <button class="btn btn-xs ${c.remainingSalaryDue > 0 ? 'btn-primary' : 'btn-outline'}" onclick="App.openProcessMonthlySalaryModal('${s.id}', '${sheetMonth}')">
                              💵 ${c.remainingSalaryDue > 0 ? (isBn ? "সেটেল" : "Settle") : (isBn ? "দেখুন" : "Review")}
                            </button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:10px;">${salarySheetPaginationHtml}</div>
          `;
        }

        // TAB 4: STAFF LOANS & MONTHLY EMI DEDUCTION LEDGER (staffLoans)
        if (hasStaffTab("loans")) {
          if (showMultiStaffHdr) tabBodyHtml += window.App.msSectionHeader(isBn ? "স্টাফ লোন ও কিস্তি" : "Loans & EMI");
          const sortedLoans = [...(loansList || [])]
            .filter(ln => !searchQ || String(ln.staffName || "").toLowerCase().includes(searchQ) || String(ln.id || "").toLowerCase().includes(searchQ))
            .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
          const { pagedItems: pagedLoans, paginationHtml: loansPaginationHtml } = window.App.paginate(sortedLoans, "hr_loans");
          tabBodyHtml += `
            <div class="sub-header-bar">
              <div style="font-size:13px; font-weight:700;">🏦 ${isBn ? "স্টাফ লোন ও মাসিক কিস্তি কর্তন খাতা" : "Staff Loans & Monthly EMI Ledger"}</div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button class="btn btn-sm btn-outline" onclick="App.openStaffLoanRegisterPrintPreview()">
                  🖨️ ${isBn ? "লোন রেজিস্টার প্রিন্ট" : "Print Loan Register"}
                </button>
                <button class="btn btn-sm btn-primary" onclick="App.openAddStaffLoanModal()">
                  ➕ ${isBn ? "নতুন স্টাফ লোন প্রদান" : "Issue Staff Loan"}
                </button>
              </div>
            </div>
            <div style="overflow-x:auto;">
              <table class="data-table" style="width:100%; border-collapse:collapse; font-size:12.5px; font-variant-numeric:tabular-nums;">
                <thead>
                  <tr style="background:var(--bg-surface-alt); text-align:left; border-bottom:1px solid var(--border-color);">
                    <th style="padding:9px;">${isBn ? "লোন আইডি ও তারিখ" : "Loan ID & Date"}</th>
                    <th style="padding:9px;">${isBn ? "স্টাফের নাম" : "Staff"}</th>
                    <th style="padding:9px; text-align:right;">${isBn ? "মোট ঋণ" : "Loan Amount"}</th>
                    <th style="padding:9px; text-align:right;">${isBn ? "মাসিক কিস্তি (EMI)" : "Monthly EMI"}</th>
                    <th style="padding:9px; min-width:160px;">${isBn ? "আদায় অগ্রগতি (Recovery)" : "Recovery Progress"}</th>
                    <th style="padding:9px; text-align:right;">${isBn ? "বর্তমান বকেয়া" : "Remaining Balance"}</th>
                    <th style="padding:9px; text-align:center;">${isBn ? "অ্যাকশন" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedLoans.length === 0 ? `
                    <tr><td colspan="7" style="padding:20px; text-align:center; color:var(--text-muted);">${isBn ? "কোনো স্টাফ লোন রেকর্ড নেই।" : "No staff loans issued yet."}</td></tr>
                  ` : pagedLoans.map(ln => {
                    const totalAmt = Math.max(1, parseFloat(ln.loanAmount) || 0);
                    const rem = Math.max(0, parseFloat(ln.remainingBalance) || 0);
                    const paid = Math.max(0, (parseFloat(ln.loanAmount) || 0) - rem);
                    const recPct = Math.min(100, Math.round((paid / totalAmt) * 100));
                    return `
                      <tr style="border-bottom:1px solid var(--border-color);">
                        <td style="padding:9px;">
                          <div style="font-weight:700; font-family:monospace;">#${escapeHtml(ln.id)}</div>
                          <div style="font-size:11px; color:var(--text-muted);">${escapeHtml((ln.date || "").split("T")[0])}</div>
                        </td>
                        <td style="padding:9px;">
                          <div style="font-weight:700;">${escapeHtml(ln.staffName || "-")}</div>
                          ${ln.notes ? `<div style="font-size:10.5px; color:var(--text-muted);">${escapeHtml(ln.notes)}</div>` : ""}
                        </td>
                        <td style="padding:9px; text-align:right; font-weight:700;">${formatMoney(ln.loanAmount || 0)}</td>
                        <td style="padding:9px; text-align:right; font-weight:700; color:var(--primary);">${formatMoney(ln.monthlyEmi || 0)}/mo</td>
                        <td style="padding:9px;">
                          <div style="display:flex; justify-content:space-between; font-size:11.5px;">
                            <span style="font-weight:700; color:var(--success);">${formatMoney(paid)}</span>
                            <span style="font-weight:700; color:var(--text-muted);">${recPct}%</span>
                          </div>
                          ${renderStaffProgressBar(recPct, "var(--success)", 5)}
                        </td>
                        <td style="padding:9px; text-align:right; font-weight:700; color:${rem > 0 ? 'var(--danger)' : 'var(--success)'};">${formatMoney(rem)}</td>
                        <td style="padding:9px; text-align:center;">
                          <div style="display:flex; gap:4px; justify-content:center; align-items:center; flex-wrap:wrap;">
                            <button class="btn btn-xs btn-outline" onclick="App.openStaffLoanPrintPreview('${ln.id}')" title="${isBn ? 'লোন ভাউচার প্রিন্ট' : 'Print Loan Voucher'}">🖨️ ${isBn ? "ভাউচার" : "Print"}</button>
                            <button class="btn btn-xs btn-outline" onclick="App.openStaffLoanRepaymentHistoryModal('${ln.id}')" title="${isBn ? 'কিস্তি আদায়ের ইতিহাস ও রসিদ' : 'Repayment History & Receipts'}">📜 ${(ln.repayments || []).length}</button>
                            ${rem > 0 ? `<button class="btn btn-xs btn-outline" onclick="App.collectStaffLoanInstallmentManual('${ln.id}')">📥 ${isBn ? "কিস্তি আদায়" : "Collect EMI"}</button>` : `<span style="color:var(--success); font-weight:700; font-size:11px;">✅ ${isBn ? "পরিশোধিত" : "Paid"}</span>`}
                            <button class="btn btn-xs btn-outline" style="color:var(--danger);" onclick="App.deleteStaffLoanRecord('${ln.id}')" title="${isBn ? 'লোন রেকর্ড মুছুন' : 'Delete Loan'}">🗑️</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:10px;">${loansPaginationHtml}</div>
          `;
        }

        // TAB 5: LEAVE QUOTA & APPROVAL MANAGEMENT (staffLeaves)
        if (hasStaffTab("leaves")) {
          if (showMultiStaffHdr) tabBodyHtml += window.App.msSectionHeader(isBn ? "ছুটি ব্যবস্থাপনা" : "Leaves");
          const sortedLeaves = [...(leavesList || [])]
            .filter(lv => !searchQ || String(lv.staffName || "").toLowerCase().includes(searchQ) || String(lv.reason || "").toLowerCase().includes(searchQ))
            .sort((a, b) => new Date(b.startDate || b.createdAt || 0) - new Date(a.startDate || a.createdAt || 0));
          const { pagedItems: pagedLeaves, paginationHtml: leavesPaginationHtml } = window.App.paginate(sortedLeaves, "hr_leaves");
          tabBodyHtml += `
            <div class="sub-header-bar">
              <div style="font-size:13px; font-weight:700;">🏖️ ${isBn ? "স্টাফ ছুটি অনুমোদন ও ছুটির কোটা ব্যবস্থাপনা" : "Staff Leave Quota & Approval Management"}</div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button class="btn btn-sm btn-outline" onclick="App.openStaffLeaveRegisterPrintPreview()">
                  🖨️ ${isBn ? "ছুটি রেজিস্টার প্রিন্ট" : "Print Leave Register"}
                </button>
                <button class="btn btn-sm btn-primary" onclick="App.openAddStaffLeaveModal()">
                  ➕ ${isBn ? "নতুন ছুটি মঞ্জুর / এন্ট্রি করুন" : "Grant / Record Leave"}
                </button>
              </div>
            </div>
            <div style="overflow-x:auto;">
              <table class="data-table" style="width:100%; border-collapse:collapse; font-size:12.5px; font-variant-numeric:tabular-nums;">
                <thead>
                  <tr style="background:var(--bg-surface-alt); text-align:left; border-bottom:1px solid var(--border-color);">
                    <th style="padding:9px;">${isBn ? "স্টাফের নাম" : "Staff"}</th>
                    <th style="padding:9px;">${isBn ? "ছুটির ধরন" : "Leave Type"}</th>
                    <th style="padding:9px;">${isBn ? "তারিখ (হতে - পর্যন্ত)" : "Date Range"}</th>
                    <th style="padding:9px; text-align:center;">${isBn ? "মোট দিন" : "Days"}</th>
                    <th style="padding:9px;">${isBn ? "কারণ" : "Reason"}</th>
                    <th style="padding:9px; text-align:center;">${isBn ? "স্ট্যাটাস ও অ্যাকশন" : "Status & Action"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedLeaves.length === 0 ? `
                    <tr><td colspan="6" style="padding:20px; text-align:center; color:var(--text-muted);">${isBn ? "কোনো ছুটির রেকর্ড নেই।" : "No leave records yet."}</td></tr>
                  ` : pagedLeaves.map(lv => `
                    <tr style="border-bottom:1px solid var(--border-color);">
                      <td style="padding:9px; font-weight:700;">${escapeHtml(lv.staffName || "-")}</td>
                      <td style="padding:9px;">${escapeHtml(lv.leaveType || "Paid Leave")}</td>
                      <td style="padding:9px; font-weight:700;">${escapeHtml(lv.startDate || "")} → ${escapeHtml(lv.endDate || "")}</td>
                      <td style="padding:9px; text-align:center; font-weight:700;">${lv.days || 1} ${isBn ? "দিন" : "d"}</td>
                      <td style="padding:9px;">${escapeHtml(lv.reason || "-")}</td>
                      <td style="padding:9px; text-align:center;">
                        <div style="display:flex; gap:6px; justify-content:center; align-items:center; flex-wrap:wrap;">
                          <span style="font-weight:700; color:var(--success); font-size:11.5px;">✅ ${escapeHtml(lv.status || "Approved")}</span>
                          <button class="btn btn-xs btn-outline" onclick="App.openStaffLeaveSlipPrintPreview('${lv.id}')" title="${isBn ? 'ছুটির স্লিপ প্রিন্ট' : 'Print Leave Slip'}">🖨️ ${isBn ? "স্লিপ" : "Slip"}</button>
                          <button class="btn btn-xs btn-outline" style="color:var(--danger);" onclick="App.deleteStaffLeaveRecord('${lv.id}')" title="${isBn ? 'ছুটি বাতিল করুন' : 'Delete Leave'}">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:10px;">${leavesPaginationHtml}</div>
          `;
        }

        // TAB 6: PAYMENT & ADVANCE HISTORY
        if (hasStaffTab("history")) {
          if (showMultiStaffHdr) tabBodyHtml += window.App.msSectionHeader(isBn ? "পে-স্লিপ ও হিস্ট্রি" : "Payment History");
          const sortedPayroll = [...(payrollList || [])]
            .filter(p => !searchQ || String(p.staffName || "").toLowerCase().includes(searchQ) || String(p.id || "").toLowerCase().includes(searchQ) || String(p.payType || "").toLowerCase().includes(searchQ))
            .sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0));
          const { pagedItems: pagedPayroll, paginationHtml: historyPaginationHtml } = window.App.paginate(sortedPayroll, "hr_history");
          tabBodyHtml += `
            <div class="sub-header-bar">
              <div style="font-size:13px; font-weight:700;">📜 ${isBn ? "বেতন, অগ্রিম ও বোনাস পরিশোধের খতিয়ান" : "Salary, Advance & Bonus Payment History"}</div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button class="btn btn-sm btn-outline" onclick="App.openPayrollHistoryRegisterPrint()">
                  🖨️ ${isBn ? "পেমেন্ট হিস্ট্রি প্রিন্ট" : "Print Payment History"}
                </button>
                <button class="btn btn-sm btn-primary" onclick="App.openPayStaffSalaryModal()">💵 ${isBn ? "দ্রুত অগ্রিম / বোনাস প্রদান" : "Quick Advance / Bonus"}</button>
              </div>
            </div>
            <div style="overflow-x:auto;">
              <table class="data-table" style="width:100%; border-collapse:collapse; font-size:12.5px; font-variant-numeric:tabular-nums;">
                <thead>
                  <tr style="background:var(--bg-surface-alt); text-align:left; border-bottom:1px solid var(--border-color);">
                    <th style="padding:9px;">${isBn ? "তারিখ ও স্লিপ" : "Date & Slip"}</th>
                    <th style="padding:9px;">${isBn ? "স্টাফের নাম" : "Staff"}</th>
                    <th style="padding:9px;">${isBn ? "ধরন ও মাস" : "Type & Month"}</th>
                    <th style="padding:9px;">${isBn ? "মাধ্যম" : "Method"}</th>
                    <th style="padding:9px; text-align:right;">${isBn ? "পরিশোধিত টাকা" : "Paid Amount"}</th>
                    <th style="padding:9px; text-align:center;">${isBn ? "অ্যাকশন" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedPayroll.length === 0 ? `
                    <tr><td colspan="6" style="padding:20px; text-align:center; color:var(--text-muted);">${isBn ? "এখনও কোনো বেতন বা অগ্রিম প্রদান রেকর্ড করা হয়নি।" : "No payroll records yet."}</td></tr>
                  ` : pagedPayroll.map(p => `
                    <tr style="border-bottom:1px solid var(--border-color);">
                      <td style="padding:9px;">
                        <div style="font-weight:700;">${escapeHtml((p.date || "").split("T")[0])}</div>
                        <div style="font-size:11px; color:var(--text-muted); font-family:monospace;">#${escapeHtml(p.id)}</div>
                      </td>
                      <td style="padding:9px; font-weight:700;">${escapeHtml(p.staffName || "-")}</td>
                      <td style="padding:9px;">
                        <span style="font-weight:700;">${escapeHtml(p.payType || "Salary")}</span>
                        <span style="font-size:11px; color:var(--text-muted); margin-left:4px;">· ${escapeHtml(p.month || "")}</span>
                      </td>
                      <td style="padding:9px;">${escapeHtml(p.paymentMethod || "Cash")}</td>
                      <td style="padding:9px; text-align:right; font-weight:700; color:var(--primary);">${formatMoney(p.amount || 0)}</td>
                      <td style="padding:9px; text-align:center;">
                        <div style="display:flex; gap:4px; justify-content:center; align-items:center;">
                          <button class="btn btn-xs btn-outline" onclick="App.openStaffPayslipPrintPreview('${p.id}')">🖨️ ${isBn ? "পে-স্লিপ" : "Slip"}</button>
                          <button class="btn btn-xs btn-outline" style="color:var(--danger);" onclick="App.deleteStaffPayrollRecord('${p.id}')" title="${isBn ? 'পেমেন্ট বাতিল ও রিভার্স করুন' : 'Reverse & Delete'}">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:10px;">${historyPaginationHtml}</div>
          `;
        }

        container.innerHTML = `
          <div class="card" style="margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
              <div>
                <h2 style="font-size:17px; font-weight:700; margin:0;">👨‍💼 ${isBn ? "স্টাফ বেতন, হাজিরা, লোন ও এইচআর প্যানেল" : "Staff Payroll, Attendance, Loans & HR Hub"}</h2>
                <div style="font-size:12px; color:var(--text-muted);">${isBn ? "অটো মাসিক বেতন শিট, ১–৩০ ক্যালেন্ডার হাজিরা গ্রিড, স্টাফ লোন, ছুটি, সেলস টার্গেট ও জব কার্ড প্রিন্ট" : "Auto salary sheet, 1–30 attendance grid, loans, leaves, sales target & job cards"}</div>
              </div>
              <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                ${dueStaffCount > 0 ? `
                  <button class="btn btn-xs btn-primary" onclick="App.openBulkPayAllSalaryModal('${sheetMonth}')">
                    ⚡ ${isBn ? `সবার বকেয়া পরিশোধ (${dueStaffCount})` : `Pay All Due (${dueStaffCount})`}
                  </button>
                ` : ""}
              </div>
            </div>

            <!-- Modern 4-Card KPI Summary Strip with Progress Bars -->
            <div class="grid-4" style="margin-bottom:12px; font-variant-numeric:tabular-nums;">
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--text-muted); font-weight:700;">
                  <span>${isBn ? "মোট স্টাফ ও আজ উপস্থিত" : "Total Staff & Present"}</span>
                  <span>${attPresentPct}%</span>
                </div>
                <div style="font-size:16px; font-weight:700; color:var(--text-main); margin-top:2px;">
                  ${allStaffList.length} ${isBn ? "জন" : ""} · <span style="color:var(--success);">✅${presentToday}</span> <span style="color:var(--warning);">⏰${lateToday}</span> <span style="color:var(--danger);">❌${absentToday}</span>
                </div>
                ${renderStaffProgressBar(attPresentPct, "var(--success)", 5)}
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--text-muted); font-weight:700;">
                  <span>${isBn ? `মাসিক নিট বেতন ও বকেয়া (${sheetMonth})` : `Net Payable & Due (${sheetMonth})`}</span>
                  <span style="color:var(--warning);">${dueStaffCount} ${isBn ? "জন বকেয়া" : "Due"}</span>
                </div>
                <div style="font-size:16px; font-weight:700; color:var(--primary); margin-top:2px;">
                  ${formatMoney(totalMonthRemainingDue)} <span style="font-size:11px; color:var(--text-muted); font-weight:600;">/ ${formatMoney(totalMonthlyBase)}</span>
                </div>
                ${renderStaffProgressBar(100 - salaryPaidPct, "var(--warning)", 5)}
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--text-muted); font-weight:700;">
                  <span>${isBn ? `পরিশোধিত বেতন ও অগ্রিম (${sheetMonth})` : `Paid (${sheetMonth})`}</span>
                  <span style="color:var(--success);">${salaryPaidPct}%</span>
                </div>
                <div style="font-size:16px; font-weight:700; color:var(--success); margin-top:2px;">${formatMoney(totalMonthPaid)}</div>
                ${renderStaffProgressBar(salaryPaidPct, "var(--success)", 5)}
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--text-muted); font-weight:700;">
                  <span>${isBn ? "চলমান লোন বকেয়া ও আদায়" : "Active Loans & Recovery"}</span>
                  <span>${loanRecoveryPct}% ${isBn ? "আদায়" : "Rec."}</span>
                </div>
                <div style="font-size:16px; font-weight:700; color:var(--danger); margin-top:2px;">${formatMoney(totalActiveLoanBal)}</div>
                ${renderStaffProgressBar(loanRecoveryPct, "var(--primary)", 5)}
              </div>
            </div>

            <!-- Horizontal Staff Tabs + Status Filter & Search -->
            <div class="staff-hr-toolbar-card" style="display:flex; flex-direction:column; gap:10px;">
              ${(() => {
                window.App.setStaffPayrollTab = (tab) => {
                  window.App.staffPayrollTab = tab || "roster";
                  window.App.staffPayrollTabs = [window.App.staffPayrollTab];
                  if (typeof window.App._resetHrPagination === "function") window.App._resetHrPagination();
                  const c = document.getElementById("viewContainer");
                  if (c) window.App.renderStaffPayrollView(c);
                };
                window.App.registerMsHandler("staffStatusMs", (vals) => {
                  window.App.staffStatusFilters = vals.length ? vals : ["all"];
                  window.App.staffStatusFilter = window.App.staffStatusFilters[0];
                  if (typeof window.App._resetHrPagination === "function") window.App._resetHrPagination();
                  const c = document.getElementById("viewContainer");
                  if (c) window.App.renderStaffPayrollView(c);
                });
                return `
                  ${window.App.buildTabsHtml({
                    ariaLabel: isBn ? "স্টাফ বিভাগসমূহ" : "Staff Payroll Sections",
                    active: selectedStaffTabs[0] || activeTab || "roster",
                    onSelectExpr: "App.setStaffPayrollTab",
                    compact: true,
                    items: [
                      { value: "roster", icon: "👥", label: isBn ? "স্টাফ ও কমিশন" : "Roster & Comm.", count: allStaffList.length },
                      { value: "attendance", icon: "📅", label: isBn ? "হাজিরা ও ক্যালেন্ডার" : "Attendance & Grid" },
                      { value: "salary_sheet", icon: "💵", label: isBn ? "অটো মাসিক বেতন শিট" : "Auto Salary Sheet" },
                      { value: "loans", icon: "🤝", label: isBn ? "স্টাফ লোন ও কিস্তি" : "Loans & EMI" },
                      { value: "leaves", icon: "🌴", label: isBn ? "ছুটি ব্যবস্থাপনা" : "Leaves" },
                      { value: "history", icon: "📜", label: isBn ? "পে-স্লিপ ও হিস্ট্রি" : "Payment History" },
                    ]
                  })}
                  <div class="smp-ms-toolbar" style="grid-template-columns:repeat(auto-fit, minmax(195px, 1fr));">
                    ${window.App.buildMultiSelectHtml({
                      id: "staffStatusMs",
                      ariaLabel: isBn ? "স্টাফ স্ট্যাটাস ফিল্টার" : "Filter by Staff Status",
                      labelPrefix: isBn ? "স্ট্যাটাস:" : "Status:",
                      selected: selectedStaffStatuses,
                      allowAll: true,
                      allValue: "all",
                      compact: true,
                      items: [
                        { value: "all", label: isBn ? "সব স্টাফ" : "All Staff", count: allStaffList.length },
                        { value: "due", label: isBn ? "বেতন বকেয়া" : "Salary Due", count: dueStaffCount },
                        { value: "paid", label: isBn ? "পরিশোধিত" : "Paid", count: paidStaffCount },
                        { value: "loan", label: isBn ? "লোন চালু" : "Has Loan", count: loanStaffCount },
                      ],
                      hint: isBn ? "একাধিক স্ট্যাটাস একসাথে ফিল্টার করুন" : "Check 2+ statuses together"
                    })}
                    <input type="search" id="staffHrSearchInput" class="form-control" style="height:36px; font-size:12px;" placeholder="🔍 ${isBn ? 'স্টাফ, পদবী বা মোবাইল খুঁজুন...' : 'Search staff...'}" value="${escapeHtml(window.App.staffSearchQuery || '')}" oninput="App.onStaffPayrollSearch(this.value)" />
                  </div>
                `;
              })()}
            </div>

            ${tabBodyHtml}
          </div>
        `;
      };

      // Cycle Attendance Status on 1-31 Monthly Calendar Grid Cell Click
      window.App.cycleStaffGridAttendance = async function(staffId, dateStr) {
        const staff = await dbGet("users", staffId);
        const id = `ATT-${dateStr}-${staffId}`;
        const existing = (await dbGet("staffAttendance", id)) || {};
        const order = ["Present", "Late", "Half-Day", "Leave", "Absent"];
        const idx = order.indexOf(existing.status || "");
        const nextStatus = order[(idx + 1) % order.length];
        await dbPut("staffAttendance", {
          id,
          staffId,
          staffName: staff ? (staff.name || staff.username || "Staff") : "Staff",
          date: dateStr,
          status: nextStatus,
          inTime: existing.inTime || (staff ? staff.shiftStart : "09:00") || "09:00",
          outTime: existing.outTime || (staff ? staff.shiftEnd : "21:00") || "21:00",
          otHours: parseFloat(existing.otHours) || 0,
          updatedAt: new Date().toISOString()
        });
        window.App.renderStaffPayrollView();
      };

      // One-Click Bulk Salary Disbursal Modal & Handler
      window.App.openBulkPayAllSalaryModal = async function(monthStr) {
        const isBn = getIsBn();
        const [users, attendanceList, payrollList, loansList, leavesList, salesList, invoicesList, bankAccounts] = await Promise.all([
          dbGetAll("users"),
          dbGetAll("staffAttendance"),
          dbGetAll("staffPayroll"),
          dbGetAll("staffLoans"),
          dbGetAll("staffLeaves"),
          dbGetAll("sales"),
          dbGetAll("invoices"),
          dbGetAll("bankAccounts")
        ]);
        const mergedSalesList = [...(salesList || []), ...(invoicesList || [])];
        const month = monthStr || window.App.staffSalarySheetMonth || formatDateToYMD(new Date()).slice(0, 7);
        const staffList = (users || []).filter(u => u && u.status !== "Deleted");
        const dueEntries = [];
        let grandDueTotal = 0;

        staffList.forEach(s => {
          const c = window.App.computeStaffMonthlyPayrollSummary(s, month, attendanceList, payrollList, loansList, leavesList, mergedSalesList);
          if (c.remainingSalaryDue > 0) {
            dueEntries.push({ staff: s, calc: c });
            grandDueTotal += c.remainingSalaryDue;
          }
        });

        if (dueEntries.length === 0) {
          showToast(isBn ? "এই মাসে কোনো স্টাফের বেতন বকেয়া নেই" : "No pending staff salaries for this month", "info");
          return;
        }

        const todayStr = formatDateToYMD(new Date());
        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">⚡ ${isBn ? `এক ক্লিকে সবার বকেয়া বেতন পরিশোধ (${month})` : `Bulk Pay All Pending Salaries (${month})`}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:640px;">
            <div style="background:var(--bg-surface-alt); padding:10px 14px; border-radius:8px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; border:1px solid var(--border-color);">
              <div>
                <div style="font-size:11.5px; color:var(--text-muted);">${isBn ? "মোট বকেয়া স্টাফ সংখ্যা:" : "Staff with Pending Salary:"} <strong>${dueEntries.length} ${isBn ? "জন" : ""}</strong></div>
                <div style="font-size:13px; font-weight:700;">${isBn ? "সর্বমোট পরিশোধযোগ্য নিট বেতন:" : "Total Net Payable Amount:"}</div>
              </div>
              <div style="font-size:20px; font-weight:700; color:var(--primary); font-variant-numeric:tabular-nums;">${formatMoney(grandDueTotal)}</div>
            </div>

            <div style="max-height:190px; overflow-y:auto; margin-bottom:12px; border:1px solid var(--border-color); border-radius:6px;">
              <table style="width:100%; border-collapse:collapse; font-size:12px; font-variant-numeric:tabular-nums;">
                <thead>
                  <tr style="background:var(--bg-surface-alt); text-align:left; border-bottom:1px solid var(--border-color);">
                    <th style="padding:6px 8px;">${isBn ? "স্টাফ" : "Staff"}</th>
                    <th style="padding:6px 8px; text-align:right;">${isBn ? "মূল + OT/কমিশন" : "Gross"}</th>
                    <th style="padding:6px 8px; text-align:right;">${isBn ? "কর্তন/অগ্রিম/লোন" : "Deductions"}</th>
                    <th style="padding:6px 8px; text-align:right;">${isBn ? "এখন প্রদেয়" : "Net Due"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${dueEntries.map(({ staff, calc }) => `
                    <tr style="border-bottom:1px solid var(--border-color);">
                      <td style="padding:6px 8px; font-weight:700;">${escapeHtml(staff.name || staff.username)}</td>
                      <td style="padding:6px 8px; text-align:right;">${formatMoney(calc.grossEarnings)}</td>
                      <td style="padding:6px 8px; text-align:right; color:var(--danger);">−${formatMoney(calc.totalAutoDeductions + calc.salaryAlreadyPaid)}</td>
                      <td style="padding:6px 8px; text-align:right; font-weight:700; color:var(--primary);">${formatMoney(calc.remainingSalaryDue)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>

            <form onsubmit="event.preventDefault(); App.submitBulkPayAllSalary('${month}');">
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "পেমেন্ট মাধ্যম:" : "Payment Method:"}</label>
                  <select id="bulkSalPayMethod" class="form-control" onchange="document.getElementById('bulkSalBankWrap').style.display = this.value === 'Cash' ? 'none' : 'block'">
                    <option value="Cash">${isBn ? "💵 নগদ ক্যাশ (Cash)" : "💵 Cash"}</option>
                    <option value="Bank">${isBn ? "🏦 ব্যাংক ট্রান্সফার" : "🏦 Bank"}</option>
                    <option value="MFS">${isBn ? "📱 বিকাশ / নগদ (MFS)" : "📱 MFS"}</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "পরিশোধের তারিখ:" : "Payment Date:"}</label>
                  <input type="date" id="bulkSalPayDate" class="form-control" value="${todayStr}" required />
                </div>
              </div>
              <div class="form-group" id="bulkSalBankWrap" style="display:none;">
                <label class="form-label">${isBn ? "ব্যাংক / ওয়ালেট অ্যাকাউন্ট:" : "Select Account:"}</label>
                <select id="bulkSalBankId" class="form-control">
                  ${(bankAccounts || []).map(a => `<option value="${a.id}">${escapeHtml(a.bankName)} (${formatMoney(a.currentBalance || 0)})</option>`).join("")}
                </select>
              </div>
              <button type="submit" class="btn btn-primary btn-block" style="margin-top:8px; font-weight:700;">
                ✅ ${isBn ? `সকল বকেয়া বেতন (${formatMoney(grandDueTotal)}) পরিশোধ নিশ্চিত করুন` : `Confirm Bulk Salary Payment (${formatMoney(grandDueTotal)})`}
              </button>
            </form>
          </div>
        `;
        window.App.openModal(html);
      };

      window.App.submitBulkPayAllSalary = async function(month) {
        const isBn = getIsBn();
        const paymentMethod = document.getElementById("bulkSalPayMethod")?.value || "Cash";
        const bankAccId = document.getElementById("bulkSalBankId")?.value || "";
        const dateStr = document.getElementById("bulkSalPayDate")?.value || formatDateToYMD(new Date());
        const nowIso = new Date(dateStr + "T12:00:00").toISOString();

        const [users, attendanceList, payrollList, loansList, leavesList, salesList, invoicesList] = await Promise.all([
          dbGetAll("users"),
          dbGetAll("staffAttendance"),
          dbGetAll("staffPayroll"),
          dbGetAll("staffLoans"),
          dbGetAll("staffLeaves"),
          dbGetAll("sales"),
          dbGetAll("invoices")
        ]);
        const mergedSalesList = [...(salesList || []), ...(invoicesList || [])];
        const staffList = (users || []).filter(u => u && u.status !== "Deleted");
        let paidCount = 0;
        let totalDisbursed = 0;

        for (const staff of staffList) {
          const c = window.App.computeStaffMonthlyPayrollSummary(staff, month, attendanceList, payrollList, loansList, leavesList, mergedSalesList);
          const amount = c.remainingSalaryDue;
          if (amount <= 0) continue;

          const staffName = staff.name || staff.username || "Staff";
          const suffix = `${Date.now().toString().slice(-5)}${paidCount}`;
          const payId = `PAY-${suffix}`;
          const expId = `EXP-SAL-${suffix}`;

          if (c.suggestedLoanEmi > 0) {
            let remToDeduct = c.suggestedLoanEmi;
            for (const ln of (loansList || [])) {
              if (String(ln.staffId) === String(staff.id) && (parseFloat(ln.remainingBalance) || 0) > 0 && remToDeduct > 0) {
                const curBal = parseFloat(ln.remainingBalance) || 0;
                const deductNow = Math.min(curBal, remToDeduct);
                ln.remainingBalance = roundMoney(curBal - deductNow);
                remToDeduct = roundMoney(remToDeduct - deductNow);
                await dbPut("staffLoans", ln);
              }
            }
          }

          await dbPut("staffPayroll", {
            id: payId,
            staffId: staff.id,
            staffName,
            payType: "Monthly Salary",
            month,
            amount,
            breakdown: {
              baseSalary: c.baseSalary,
              otPay: c.otPay,
              salesCommission: c.salesCommission,
              bonus: c.targetBonus || 0,
              attendanceDeduction: c.attendanceDeduction,
              advanceDeduction: c.advanceTaken,
              loanDeduction: c.suggestedLoanEmi
            },
            paymentMethod,
            bankAccountId: bankAccId || null,
            expenseId: expId,
            notes: "Bulk Monthly Salary Settlement",
            date: nowIso,
            createdAt: nowIso
          });

          await dbPut("expenses", {
            id: expId,
            title: `Monthly Salary: ${staffName} (${month})`,
            category: isBn ? "স্টাফ বেতন ও ভাতা" : "Staff Salary",
            amount,
            paymentMethod,
            bankAccountId: bankAccId || null,
            payrollId: payId,
            source: "staffPayroll",
            notes: `Bulk Slip #${payId}`,
            date: nowIso,
            createdAt: nowIso
          });

          paidCount++;
          totalDisbursed = roundMoney(totalDisbursed + amount);
        }

        if (paymentMethod !== "Cash" && bankAccId && totalDisbursed > 0) {
          const acc = await dbGet("bankAccounts", bankAccId);
          if (acc) {
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - totalDisbursed);
            await dbPut("bankAccounts", acc);
            await dbPut("bankTransactions", {
              id: "BT-SAL-BULK-" + Date.now(),
              accountId: acc.id,
              bankName: acc.bankName,
              type: "Withdraw",
              amount: totalDisbursed,
              destination: `Bulk Staff Salary (${paidCount} staff)`,
              refNo: `BULK-${month}`,
              date: nowIso,
              description: `Bulk Monthly Salary (${month}) for ${paidCount} staff`,
              createdAt: nowIso
            });
          }
        }

        window.App.closeModal();
        showToast(isBn ? `${paidCount} জন স্টাফের মোট ${formatMoney(totalDisbursed)} বেতন এক ক্লিকে পরিশোধ সম্পন্ন!` : `Paid ${formatMoney(totalDisbursed)} to ${paidCount} staff!`, "success");
        window.App.renderStaffPayrollView();
      };

      // Helper to parse HH:MM into minutes from midnight
      function parseHmToMinutes(hm) {
        if (!hm || typeof hm !== "string" || !hm.includes(":")) return null;
        const [h, m] = hm.split(":").map(n => parseInt(n, 10));
        if (isNaN(h) || isNaN(m)) return null;
        return h * 60 + m;
      }

      // Attendance Status + In/Out + OT Saver
      window.App.markStaffDailyAttendance = async function(staffId, dateStr, status) {
        const staff = await dbGet("users", staffId);
        const id = `ATT-${dateStr}-${staffId}`;
        const existing = (await dbGet("staffAttendance", id)) || {};
        const inTime = document.getElementById(`attIn_${staffId}`)?.value || existing.inTime || (staff ? staff.shiftStart : "09:00") || "09:00";
        const outTime = document.getElementById(`attOut_${staffId}`)?.value || existing.outTime || (staff ? staff.shiftEnd : "21:00") || "21:00";
        const otHours = parseFloat(document.getElementById(`attOt_${staffId}`)?.value ?? existing.otHours) || 0;

        await dbPut("staffAttendance", {
          id,
          staffId,
          staffName: staff ? (staff.name || staff.username || "Staff") : "Staff",
          date: dateStr,
          status,
          inTime,
          outTime,
          otHours,
          updatedAt: new Date().toISOString()
        });
        showToast(getIsBn() ? "হাজিরা আপডেট হয়েছে" : "Attendance updated", "success");
        window.App.renderStaffPayrollView();
      };

      window.App.saveStaffAttendanceTimeAndOt = async function(staffId, dateStr, changedField = "") {
        const staff = await dbGet("users", staffId);
        const id = `ATT-${dateStr}-${staffId}`;
        const existing = (await dbGet("staffAttendance", id)) || {};
        const inTime = document.getElementById(`attIn_${staffId}`)?.value || existing.inTime || "09:00";
        const outTime = document.getElementById(`attOut_${staffId}`)?.value || existing.outTime || "21:00";
        let otHours = parseFloat(document.getElementById(`attOt_${staffId}`)?.value) || 0;
        let status = existing.status || "Present";

        // Auto-calculate Overtime or Late when In/Out time is adjusted
        if (staff && (changedField === "in" || changedField === "out")) {
          const shiftStartMin = parseHmToMinutes(staff.shiftStart || "09:00");
          const shiftEndMin = parseHmToMinutes(staff.shiftEnd || "21:00");
          const inMin = parseHmToMinutes(inTime);
          const outMin = parseHmToMinutes(outTime);
          if (changedField === "out" && shiftEndMin !== null && outMin !== null && outMin > shiftEndMin) {
            const extraHrs = Math.round(((outMin - shiftEndMin) / 60) * 2) / 2;
            if (extraHrs > 0) {
              otHours = extraHrs;
              const otEl = document.getElementById(`attOt_${staffId}`);
              if (otEl) otEl.value = otHours;
            }
          }
          if (changedField === "in" && shiftStartMin !== null && inMin !== null && inMin > shiftStartMin + 15 && (!existing.status || existing.status === "Present")) {
            status = "Late";
          }
        }

        await dbPut("staffAttendance", {
          id,
          staffId,
          staffName: staff ? (staff.name || staff.username || "Staff") : "Staff",
          date: dateStr,
          status,
          inTime,
          outTime,
          otHours,
          updatedAt: new Date().toISOString()
        });
        showToast(getIsBn() ? "সময় ও ওভারটাইম সংরক্ষিত হয়েছে" : "Time & OT saved", "info");
        if (changedField === "in" || changedField === "out") {
          window.App.renderStaffPayrollView();
        }
      };

      // Save any date's status, In-Time, Out-Time, or OT directly from the Single Staff Monthly Report
      window.App.saveSingleStaffDateAttendance = async function(staffId, dateStr, changedField = "") {
        const staff = await dbGet("users", staffId);
        const id = `ATT-${dateStr}-${staffId}`;
        const existing = (await dbGet("staffAttendance", id)) || {};
        const statusEl = document.getElementById(`singleAttStatus_${staffId}_${dateStr}`);
        const inEl = document.getElementById(`singleAttIn_${staffId}_${dateStr}`);
        const outEl = document.getElementById(`singleAttOut_${staffId}_${dateStr}`);
        const otEl = document.getElementById(`singleAttOt_${staffId}_${dateStr}`);

        let status = statusEl ? statusEl.value : (existing.status || "Present");
        const inTime = inEl ? inEl.value : (existing.inTime || staff?.shiftStart || "09:00");
        const outTime = outEl ? outEl.value : (existing.outTime || staff?.shiftEnd || "21:00");
        let otHours = otEl ? (parseFloat(otEl.value) || 0) : (parseFloat(existing.otHours) || 0);

        if (status === "Not Marked" && (changedField === "in" || changedField === "out" || changedField === "ot")) {
          status = "Present";
        }

        if (staff && (changedField === "in" || changedField === "out")) {
          const shiftStartMin = parseHmToMinutes(staff.shiftStart || "09:00");
          const shiftEndMin = parseHmToMinutes(staff.shiftEnd || "21:00");
          const inMin = parseHmToMinutes(inTime);
          const outMin = parseHmToMinutes(outTime);
          if (changedField === "out" && shiftEndMin !== null && outMin !== null && outMin > shiftEndMin) {
            const extraHrs = Math.round(((outMin - shiftEndMin) / 60) * 2) / 2;
            if (extraHrs > 0) otHours = extraHrs;
          }
          if (changedField === "in" && shiftStartMin !== null && inMin !== null && inMin > shiftStartMin + 15 && status === "Present") {
            status = "Late";
          }
        }

        if (status === "Not Marked") {
          await dbDelete("staffAttendance", id);
        } else {
          await dbPut("staffAttendance", {
            id,
            staffId,
            staffName: staff ? (staff.name || staff.username || "Staff") : "Staff",
            date: dateStr,
            status,
            inTime,
            outTime,
            otHours,
            updatedAt: new Date().toISOString()
          });
        }
        showToast(getIsBn() ? `${dateStr} তারিখের ইন-আউট ও হাজিরা সংরক্ষিত হয়েছে!` : `Saved attendance for ${dateStr}!`, "success");
        window.App.renderStaffPayrollView();
      };

      window.App.markAllStaffAttendance = async function(dateStr, status) {
        const users = await dbGetAll("users");
        const staffList = (users || []).filter(u => u && u.status !== "Deleted");
        for (const s of staffList) {
          const id = `ATT-${dateStr}-${s.id}`;
          const existing = (await dbGet("staffAttendance", id)) || {};
          await dbPut("staffAttendance", {
            id,
            staffId: s.id,
            staffName: s.name || s.username || "Staff",
            date: dateStr,
            status,
            inTime: existing.inTime || s.shiftStart || "09:00",
            outTime: existing.outTime || s.shiftEnd || "21:00",
            otHours: parseFloat(existing.otHours) || 0,
            updatedAt: new Date().toISOString()
          });
        }
        showToast(getIsBn() ? "সকল স্টাফের হাজিরা সংরক্ষিত হয়েছে" : "All staff marked present", "success");
        window.App.renderStaffPayrollView();
      };

      // Staff Profile, Shift, OT, Leave Quota & Sales Commission Setup Modal
      window.App.openAddOrEditStaffPayrollProfileModal = async function(staffId = "") {
        const isBn = getIsBn();
        const staff = staffId ? await dbGet("users", staffId) : null;
        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">👨‍💼 ${staff ? (isBn ? "স্টাফ বেতন, ওভারটাইম, টার্গেট ও কমিশন সেটআপ" : "Edit Staff Salary, OT, Target & Commission") : (isBn ? "নতুন স্টাফ প্রোফাইল ও বেতন সেটআপ" : "Add New Staff HR & Payroll Profile")}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:660px;">
            <form onsubmit="event.preventDefault(); App.saveStaffPayrollProfile('${staff ? staff.id : ''}');">
              <!-- Section 1: Basic & Role Info -->
              <div style="background:var(--bg-surface-alt); padding:12px; border-radius:10px; border:1px solid var(--border-color); margin-bottom:12px;">
                <div style="font-size:12px; font-weight:700; color:var(--primary); margin-bottom:8px;">👤 ${isBn ? "সাধারণ ও পদবী তথ্য (Basic & Role Info)" : "Basic & Role Information"}</div>
                <div class="grid-3" style="gap:10px;">
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">${isBn ? "স্টাফের পূর্ণ নাম *:" : "Full Name *:"}</label>
                    <input type="text" id="spStaffName" class="form-control" value="${escapeHtml(staff ? (staff.name || staff.username || '') : '')}" required />
                  </div>
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">${isBn ? "পদবী (Designation):" : "Designation:"}</label>
                    <input type="text" id="spStaffDesig" class="form-control" value="${escapeHtml(staff ? (staff.designation || staff.role || 'Sales Staff') : 'Sales Staff')}" />
                  </div>
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">${isBn ? "মোবাইল নম্বর:" : "Phone Number:"}</label>
                    <input type="text" id="spStaffPhone" class="form-control" style="font-family:monospace;" value="${escapeHtml(staff ? (staff.phone || '') : '')}" placeholder="01XXXXXXXXX" />
                  </div>
                </div>
              </div>

              <!-- Section 2: Base Salary, Shift & Attendance Rules -->
              <div style="background:var(--bg-surface-alt); padding:12px; border-radius:10px; border:1px solid var(--border-color); margin-bottom:12px;">
                <div style="font-size:12px; font-weight:700; color:var(--primary); margin-bottom:8px;">⏰ ${isBn ? "মূল বেতন, ডিউটি শিফট ও হাজিরা নিয়ম (Base Salary, Shift & Attendance Rules)" : "Base Salary, Shift & Attendance Rules"}</div>
                <div class="grid-3" style="gap:10px; margin-bottom:10px;">
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">💵 ${isBn ? "মাসিক মূল বেতন (৳) *:" : "Monthly Base Salary (৳) *:"}</label>
                    <input type="number" step="any" min="0" id="spStaffBaseSalary" class="form-control" style="font-weight:700; font-variant-numeric:tabular-nums;" value="${staff ? (parseFloat(staff.baseSalary) || 0) : 0}" required />
                  </div>
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">⏰ ${isBn ? "ডিউটি শুরু (In):" : "Shift Start:"}</label>
                    <input type="time" id="spShiftStart" class="form-control" value="${escapeHtml(staff?.shiftStart || '09:00')}" />
                  </div>
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">⏰ ${isBn ? "ডিউটি শেষ (Out):" : "Shift End:"}</label>
                    <input type="time" id="spShiftEnd" class="form-control" value="${escapeHtml(staff?.shiftEnd || '21:00')}" />
                  </div>
                </div>
                <div class="grid-3" style="gap:10px;">
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">⚡ ${isBn ? "ওভারটাইম হার (৳/ঘণ্টা):" : "OT Rate (৳/hr):"}</label>
                    <input type="number" step="any" min="0" id="spOtRate" class="form-control" style="font-variant-numeric:tabular-nums;" value="${staff ? (parseFloat(staff.otRatePerHour) || 0) : 0}" placeholder="${isBn ? '০ দিলে অটো হিসাব' : '0 = Auto'}" />
                  </div>
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">🏖️ ${isBn ? "মাসিক সবেতন ছুটি:" : "Leave Quota (d):"}</label>
                    <input type="number" step="1" min="0" id="spLeaveQuota" class="form-control" style="font-variant-numeric:tabular-nums;" value="${staff?.monthlyLeaveQuota !== undefined ? staff.monthlyLeaveQuota : 2}" />
                  </div>
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">⚠️ ${isBn ? "কত লেটে ১ দিন কর্তন:" : "Late per 1d Ded.:"}</label>
                    <input type="number" step="1" min="1" id="spLateRule" class="form-control" style="font-variant-numeric:tabular-nums;" value="${staff?.latePerDayDeduction || 3}" />
                  </div>
                </div>
              </div>

              <!-- Section 3: Sales Commission & Target Bonus -->
              <div style="background:rgba(16,185,129,0.06); padding:12px; border-radius:10px; border:1px solid rgba(16,185,129,0.25); margin-bottom:12px;">
                <div style="font-size:12px; font-weight:700; color:var(--success); margin-bottom:8px;">🏆 ${isBn ? "POS বিক্রয় কমিশন (%) ও মাসিক টার্গেট বোনাস (Sales Commission & Target Bonus)" : "POS Sales Commission & Monthly Target Bonus"}</div>
                <div class="grid-3" style="gap:10px;">
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">💰 ${isBn ? "POS বিক্রয় কমিশন (%):" : "POS Sales Comm. (%):"}</label>
                    <input type="number" step="any" min="0" id="spCommPct" class="form-control" style="font-weight:700; color:var(--success); font-variant-numeric:tabular-nums;" value="${staff ? (parseFloat(staff.salesCommissionPct ?? staff.commissionRate) || 0) : 0}" placeholder="e.g. 1.5" />
                  </div>
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">🎯 ${isBn ? "মাসিক সেলস টার্গেট (৳):" : "Monthly Sales Target (৳):"}</label>
                    <input type="number" step="any" min="0" id="spSalesTarget" class="form-control" style="font-variant-numeric:tabular-nums;" value="${staff ? (parseFloat(staff.monthlySalesTarget) || 0) : 0}" placeholder="e.g. 200000" />
                  </div>
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">🏆 ${isBn ? "টার্গেট পূরণ বোনাস (৳):" : "Target Bonus (৳):"}</label>
                    <input type="number" step="any" min="0" id="spTargetBonus" class="form-control" style="font-weight:700; color:var(--primary); font-variant-numeric:tabular-nums;" value="${staff ? (parseFloat(staff.targetBonusAmount ?? staff.monthlyTargetBonus) || 0) : 0}" placeholder="${isBn ? 'টার্গেট পূরণে অটো বোনাস' : 'Auto bonus'}" />
                  </div>
                </div>
              </div>

              <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:8px; padding-top:10px; border-top:1px solid var(--border-color);">
                <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
                <button type="submit" class="btn btn-primary" style="font-weight:700;">
                  ✅ ${isBn ? "প্রোফাইল সংরক্ষণ করুন" : "Save Staff HR Profile"}
                </button>
              </div>
            </form>
          </div>
        `;
        window.App.openModal(html);
      };

      window.App.saveStaffPayrollProfile = async function(existingId = "") {
        const name = (document.getElementById("spStaffName")?.value || "").trim();
        const designation = (document.getElementById("spStaffDesig")?.value || "Sales Staff").trim();
        const phone = (document.getElementById("spStaffPhone")?.value || "").trim();
        const baseSalary = parseFloat(document.getElementById("spStaffBaseSalary")?.value) || 0;
        const shiftStart = document.getElementById("spShiftStart")?.value || "09:00";
        const shiftEnd = document.getElementById("spShiftEnd")?.value || "21:00";
        const otRatePerHour = parseFloat(document.getElementById("spOtRate")?.value) || 0;
        const monthlyLeaveQuota = parseInt(document.getElementById("spLeaveQuota")?.value, 10) || 0;
        const latePerDayDeduction = Math.max(1, parseInt(document.getElementById("spLateRule")?.value, 10) || 3);
        const monthlySalesTarget = parseFloat(document.getElementById("spSalesTarget")?.value) || 0;
        const salesCommissionPct = parseFloat(document.getElementById("spCommPct")?.value) || 0;
        const targetBonusAmount = parseFloat(document.getElementById("spTargetBonus")?.value) || 0;
        if (!name) return;

        let record = existingId ? await dbGet("users", existingId) : null;
        const prevCommPct = record ? (parseFloat(record.salesCommissionPct ?? record.commissionRate) || 0) : 0;
        const prevTarget = record ? (parseFloat(record.monthlySalesTarget) || 0) : 0;
        const prevBonus = record ? (parseFloat(record.targetBonusAmount ?? record.monthlyTargetBonus) || 0) : 0;
        const commOrBonusChanged = (salesCommissionPct !== prevCommPct) || (monthlySalesTarget !== prevTarget) || (targetBonusAmount !== prevBonus);

        const persistStaffProfile = async () => {
          if (!record) {
            record = {
              id: "USR-" + Date.now(),
              username: name.toLowerCase().replace(/\s+/g, "_"),
              role: "Staff",
              status: "Active",
              createdAt: new Date().toISOString()
            };
          }
          record.name = name;
          record.designation = designation;
          record.phone = phone;
          record.baseSalary = baseSalary;
          record.shiftStart = shiftStart;
          record.shiftEnd = shiftEnd;
          record.otRatePerHour = otRatePerHour;
          record.monthlyLeaveQuota = monthlyLeaveQuota;
          record.latePerDayDeduction = latePerDayDeduction;
          record.monthlySalesTarget = monthlySalesTarget;
          record.salesCommissionPct = salesCommissionPct;
          record.commissionRate = salesCommissionPct;
          record.targetBonusAmount = targetBonusAmount;
          record.updatedAt = new Date().toISOString();

          await dbPut("users", record);
          window.App.closeModal();
          showToast(getIsBn() ? "স্টাফের বেতন প্রোফাইল সংরক্ষিত হয়েছে" : "Staff profile saved", "success");
          if (window.App.currentView === "staff_payroll" || window.App.currentView === "staff") {
            window.App.renderStaffPayrollView();
          }
        };

        if (commOrBonusChanged && window.App.hasPermission && !window.App.hasPermission("hr.commission_bonus")) {
          const isBn = getIsBn();
          return window.App.guardAction(
            "hr.commission_bonus",
            isBn ? "POS বিক্রয় কমিশন (%) ও মাসিক টার্গেট বোনাস নির্ধারণ" : "Configure Sales Commission & Target Bonus",
            persistStaffProfile
          );
        }
        await persistStaffProfile();
      };

      // Interactive Monthly Salary Settlement Modal (Auto-Calculated + Fully Editable)
      window.App.openProcessMonthlySalaryModal = async function(staffId, monthStr) {
        const isBn = getIsBn();
        const [staff, attendanceList, payrollList, loansList, leavesList, salesRaw, invoicesRaw, bankAccounts] = await Promise.all([
          dbGet("users", staffId),
          dbGetAll("staffAttendance"),
          dbGetAll("staffPayroll"),
          dbGetAll("staffLoans"),
          dbGetAll("staffLeaves"),
          dbGetAll("sales"),
          dbGetAll("invoices"),
          dbGetAll("bankAccounts")
        ]);
        if (!staff) return;
        const salesMap = new Map();
        (invoicesRaw || []).forEach(inv => { if (inv && (inv.invoiceNo || inv.id)) salesMap.set(String(inv.invoiceNo || inv.id), inv); });
        (salesRaw || []).forEach(s => { if (s && (s.invoiceNo || s.id)) salesMap.set(String(s.invoiceNo || s.id), s); });
        const salesList = Array.from(salesMap.values());

        const month = monthStr || formatDateToYMD(new Date()).slice(0, 7);
        const c = window.App.computeStaffMonthlyPayrollSummary(staff, month, attendanceList, payrollList, loansList, leavesList, salesList);
        const todayStr = formatDateToYMD(new Date());

        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">🧮 ${isBn ? `মাসিক বেতন সমন্বয় ও পরিশোধ — ${escapeHtml(staff.name || staff.username)} (${month})` : `Settle Monthly Salary — ${escapeHtml(staff.name || staff.username)} (${month})`}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:660px;">
            <div style="background:var(--bg-surface-alt); padding:9px 12px; border-radius:8px; margin-bottom:8px; font-size:12px; border:1px solid var(--border-color); display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
              <span>✅ ${isBn ? "উপস্থিত:" : "Present:"} <strong>${c.presentDays}</strong> | ⏰ ${isBn ? "লেট:" : "Late:"} <strong>${c.lateDays}</strong> | 🌗 ${isBn ? "হাফ-ডে:" : "Half:"} <strong>${c.halfDays}</strong> | 🏖️ ${isBn ? "ছুটি:" : "Leave:"} <strong>${c.leaveDays}</strong> | ❌ ${isBn ? "অনুপস্থিত:" : "Absent:"} <strong>${c.absentDays + c.unpaidLeaveDays}</strong></span>
              <span>⚡ ${isBn ? "মোট ওভারটাইম:" : "Total OT:"} <strong>${c.totalOtHours}h</strong></span>
            </div>
            <div style="background:rgba(16,185,129,0.06); padding:8px 12px; border-radius:8px; margin-bottom:12px; font-size:11.5px; border:1px solid rgba(16,185,129,0.25); display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
              <span>🛍️ ${isBn ? "মাসিক POS বিক্রয়:" : "POS Sales:"} <strong>${formatMoney(c.totalSalesAmount)}</strong> (${c.salesCount || 0} ${isBn ? "বিল" : "bills"})${c.salesTarget > 0 ? ` • 🎯 ${isBn ? "টার্গেট:" : "Target:"} ${formatMoney(c.salesTarget)} (${c.targetAchievementPct}%)` : ""}</span>
              <span>💰 ${isBn ? `কমিশন (${c.commPct}%):` : `Comm (${c.commPct}%):`} <strong style="color:var(--success);">+${formatMoney(c.salesCommission)}</strong>${c.targetBonus > 0 ? ` • 🏆 ${isBn ? "টার্গেট বোনাস:" : "Target Bonus:"} <strong style="color:var(--primary);">+${formatMoney(c.targetBonus)}</strong>` : ""}</span>
            </div>
            <form onsubmit="event.preventDefault(); App.submitMonthlySalarySettlement('${staff.id}', '${month}');">
              <div class="grid-3">
                <div class="form-group">
                  <label class="form-label">➕ ${isBn ? "মূল বেতন (Base ৳):" : "Base Salary (৳):"}</label>
                  <input type="number" step="any" id="settleBaseSal" class="form-control" value="${c.baseSalary}" oninput="App.recalcSalarySettlementModal()" required />
                </div>
                <div class="form-group">
                  <label class="form-label">➕ ${isBn ? "ওভারটাইম ভাতা (OT ৳):" : "Overtime Pay (৳):"}</label>
                  <input type="number" step="any" id="settleOtPay" class="form-control" value="${c.otPay}" oninput="App.recalcSalarySettlementModal()" />
                </div>
                <div class="form-group">
                  <label class="form-label">➕ ${isBn ? "POS সেলস কমিশন (৳):" : "POS Sales Commission (৳):"}</label>
                  <input type="number" step="any" id="settleCommPay" class="form-control" value="${c.salesCommission}" oninput="App.recalcSalarySettlementModal()" />
                </div>
              </div>
              <div class="grid-4">
                <div class="form-group">
                  <label class="form-label">➕ ${isBn ? "টার্গেট ও অন্যান্য বোনাস (৳):" : "Target & Other Bonus (৳):"}</label>
                  <input type="number" step="any" id="settleBonusPay" class="form-control" value="${c.targetBonus || 0}" oninput="App.recalcSalarySettlementModal()" />
                </div>
                <div class="form-group">
                  <label class="form-label" style="color:var(--danger);">− ${isBn ? "হাজিরা/লেট কর্তন:" : "Att. Deduction:"}</label>
                  <input type="number" step="any" id="settleAttDeduct" class="form-control" value="${c.attendanceDeduction}" oninput="App.recalcSalarySettlementModal()" />
                </div>
                <div class="form-group">
                  <label class="form-label" style="color:var(--danger);">− ${isBn ? "অগ্রিম কর্তন:" : "Advance Deduct:"}</label>
                  <input type="number" step="any" id="settleAdvDeduct" class="form-control" value="${c.advanceTaken}" oninput="App.recalcSalarySettlementModal()" />
                </div>
                <div class="form-group">
                  <label class="form-label" style="color:var(--danger);">− ${isBn ? "লোন কিস্তি কর্তন:" : "Loan EMI Deduct:"}</label>
                  <input type="number" step="any" id="settleLoanDeduct" class="form-control" value="${c.suggestedLoanEmi}" oninput="App.recalcSalarySettlementModal()" />
                </div>
              </div>

              <div style="background:var(--bg-surface-alt); padding:10px 14px; border-radius:8px; margin:8px 0 12px 0; display:flex; justify-content:space-between; align-items:center; border:1px solid var(--border-color);">
                <div>
                  <div style="font-size:11.5px; color:var(--text-muted);">${isBn ? "ইতিমধ্যে পরিশোধিত বেতন:" : "Already Paid Salary:"} <strong>${formatMoney(c.salaryAlreadyPaid)}</strong></div>
                  <div style="font-size:13px; font-weight:700;">${isBn ? "হিসাবকৃত চূড়ান্ত প্রদেয় (Net Payable):" : "Calculated Net Payable:"}</div>
                </div>
                <div id="settleNetDisplay" style="font-size:20px; font-weight:700; color:var(--primary);">${formatMoney(c.remainingSalaryDue)}</div>
              </div>

              <div class="grid-3">
                <div class="form-group">
                  <label class="form-label">💵 ${isBn ? "এখন পরিশোধের পরিমাণ (৳) *:" : "Pay Now Amount (৳) *:"}</label>
                  <input type="number" step="any" min="1" id="settleFinalPayAmt" class="form-control" style="font-weight:700; font-size:16px;" value="${c.remainingSalaryDue > 0 ? c.remainingSalaryDue : c.netPayable}" required />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "পেমেন্ট মাধ্যম:" : "Payment Method:"}</label>
                  <select id="settlePayMethod" class="form-control" onchange="document.getElementById('settleBankWrap').style.display = this.value === 'Cash' ? 'none' : 'block'">
                    <option value="Cash">${isBn ? "💵 নগদ ক্যাশ (Cash)" : "💵 Cash"}</option>
                    <option value="Bank">${isBn ? "🏦 ব্যাংক ট্রান্সফার" : "🏦 Bank"}</option>
                    <option value="MFS">${isBn ? "📱 বিকাশ / নগদ (MFS)" : "📱 MFS"}</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "তারিখ:" : "Date:"}</label>
                  <input type="date" id="settlePayDate" class="form-control" value="${todayStr}" required />
                </div>
              </div>
              <div class="form-group" id="settleBankWrap" style="display:none;">
                <label class="form-label">${isBn ? "ব্যাংক / ওয়ালেট অ্যাকাউন্ট:" : "Select Account:"}</label>
                <select id="settleBankId" class="form-control">
                  ${(bankAccounts || []).map(a => `<option value="${a.id}">${escapeHtml(a.bankName)} (${formatMoney(a.currentBalance || 0)})</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "মন্তব্য / নোট:" : "Notes:"}</label>
                <input type="text" id="settlePayNotes" class="form-control" placeholder="${isBn ? 'যেমন: মাসিক বেতন চূড়ান্ত পরিশোধ' : 'e.g. Monthly salary final settlement'}" />
              <div class="grid-2" style="margin-top:12px; gap:8px;">
                <button type="button" class="btn btn-outline" style="font-weight:700; border-color:var(--primary); color:var(--primary);" onclick="App.printSalarySlipFromSettleModal('${staff.id}', '${month}')">
                  🖨️ ${isBn ? "শুধু প্রিন্ট করুন (আগে দেখুন)" : "Print Slip First"}
                </button>
                <button type="submit" class="btn btn-primary" style="font-weight:700;">
                  ✅ ${isBn ? "বেতন সেটেল ও পরিশোধ করুন" : "Confirm Settle & Pay"}
                </button>
              </div>
            </form>
          </div>
        `;
        window.App.openModal(html);
        window.App._settleAlreadyPaid = c.salaryAlreadyPaid || 0;
      };

      window.App.recalcSalarySettlementModal = function() {
        const base = parseFloat(document.getElementById("settleBaseSal")?.value) || 0;
        const ot = parseFloat(document.getElementById("settleOtPay")?.value) || 0;
        const comm = parseFloat(document.getElementById("settleCommPay")?.value) || 0;
        const bonus = parseFloat(document.getElementById("settleBonusPay")?.value) || 0;
        const attDed = parseFloat(document.getElementById("settleAttDeduct")?.value) || 0;
        const advDed = parseFloat(document.getElementById("settleAdvDeduct")?.value) || 0;
        const loanDed = parseFloat(document.getElementById("settleLoanDeduct")?.value) || 0;
        const alreadyPaid = parseFloat(window.App._settleAlreadyPaid) || 0;
        const net = Math.max(0, roundMoney((base + ot + comm + bonus) - (attDed + advDed + loanDed) - alreadyPaid));
        const disp = document.getElementById("settleNetDisplay");
        const amtInp = document.getElementById("settleFinalPayAmt");
        if (disp) disp.textContent = formatMoney(net);
        if (amtInp) amtInp.value = net;
      };

      window.App.submitMonthlySalarySettlement = async function(staffId, month) {
        const isBn = getIsBn();
        const staff = await dbGet("users", staffId);
        if (!staff) return;
        const baseSalary = parseFloat(document.getElementById("settleBaseSal")?.value) || 0;
        const otPay = parseFloat(document.getElementById("settleOtPay")?.value) || 0;
        const salesCommission = parseFloat(document.getElementById("settleCommPay")?.value) || 0;
        const bonus = parseFloat(document.getElementById("settleBonusPay")?.value) || 0;
        const attendanceDeduction = parseFloat(document.getElementById("settleAttDeduct")?.value) || 0;
        const advanceDeduction = parseFloat(document.getElementById("settleAdvDeduct")?.value) || 0;
        const loanDeduction = parseFloat(document.getElementById("settleLoanDeduct")?.value) || 0;
        const amount = parseFloat(document.getElementById("settleFinalPayAmt")?.value) || 0;
        const paymentMethod = document.getElementById("settlePayMethod")?.value || "Cash";
        const bankAccId = document.getElementById("settleBankId")?.value || "";
        const dateStr = document.getElementById("settlePayDate")?.value || formatDateToYMD(new Date());
        const notes = (document.getElementById("settlePayNotes")?.value || "").trim();

        if (amount <= 0) {
          showToast(isBn ? "পরিশোধের সঠিক পরিমাণ দিন" : "Enter valid payment amount", "warning");
          return;
        }

        const staffName = staff.name || staff.username || "Staff";
        const nowIso = new Date(dateStr + "T12:00:00").toISOString();
        const payId = "PAY-" + Date.now().toString().slice(-6);
        const expId = "EXP-SAL-" + Date.now().toString().slice(-6);

        // Deduct Loan EMI from active staffLoans if loanDeduction > 0
        if (loanDeduction > 0) {
          const allLoans = await dbGetAll("staffLoans");
          let remToDeduct = loanDeduction;
          for (const ln of (allLoans || [])) {
            if (String(ln.staffId) === String(staffId) && (parseFloat(ln.remainingBalance) || 0) > 0 && remToDeduct > 0) {
              const curBal = parseFloat(ln.remainingBalance) || 0;
              const deductNow = Math.min(curBal, remToDeduct);
              ln.remainingBalance = roundMoney(curBal - deductNow);
              remToDeduct = roundMoney(remToDeduct - deductNow);
              await dbPut("staffLoans", ln);
            }
          }
        }

        let bankTxId = null;
        if (paymentMethod !== "Cash" && bankAccId) {
          const acc = await dbGet("bankAccounts", bankAccId);
          if (acc) {
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - amount);
            await dbPut("bankAccounts", acc);
            bankTxId = "BT-SAL-" + payId;
            await dbPut("bankTransactions", {
              id: bankTxId,
              accountId: acc.id,
              bankName: acc.bankName,
              type: "Withdraw",
              amount,
              destination: `Staff Salary: ${staffName}`,
              refNo: payId,
              date: nowIso,
              description: `Monthly Salary (${month}) - ${staffName}`,
              runningBalance: acc.currentBalance,
              createdAt: nowIso
            });
          }
        }

        const payRecord = {
          id: payId,
          staffId,
          staffName,
          payType: "Monthly Salary",
          month,
          amount,
          breakdown: {
            baseSalary,
            otPay,
            salesCommission,
            bonus,
            attendanceDeduction,
            advanceDeduction,
            loanDeduction
          },
          paymentMethod,
          bankAccountId: bankAccId || null,
          bankTxId: bankTxId || null,
          expenseId: expId,
          notes,
          date: nowIso,
          createdAt: nowIso
        };
        await dbPut("staffPayroll", payRecord);

        await dbPut("expenses", {
          id: expId,
          title: `Monthly Salary: ${staffName} (${month})`,
          category: isBn ? "স্টাফ বেতন ও ভাতা" : "Staff Salary",
          amount,
          paymentMethod,
          bankAccountId: bankAccId || null,
          payrollId: payId,
          source: "staffPayroll",
          notes: `Slip #${payId}` + (notes ? ` - ${notes}` : ""),
          date: nowIso,
          createdAt: nowIso
        });

        window.App.closeModal();
        showToast(isBn ? "মাসিক বেতন পরিশোধ ও সমন্বয় সম্পন্ন হয়েছে" : "Monthly salary settled & posted", "success");
        window.App.renderStaffPayrollView();
        window.App.openStaffPayslipPrintPreview(payId);
      };

      // Quick Salary / Advance / Bonus Modal
      window.App.openPayStaffSalaryModal = async function(defaultStaffId = "") {
        const isBn = getIsBn();
        const [users, bankAccounts] = await Promise.all([
          dbGetAll("users"),
          dbGetAll("bankAccounts")
        ]);
        const staffList = (users || []).filter(u => u && u.status !== "Deleted");
        const curMonth = formatDateToYMD(new Date()).slice(0, 7);
        const todayStr = formatDateToYMD(new Date());

        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">💵 ${isBn ? "দ্রুত অগ্রিম, বেতন বা বোনাস প্রদান" : "Pay Staff Advance, Salary or Bonus"}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <form onsubmit="event.preventDefault(); App.submitStaffSalaryPayment();">
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "স্টাফ নির্বাচন করুন *:" : "Select Staff *:"}</label>
                  <select id="payStaffId" class="form-control" required onchange="App.onSelectStaffForSalaryModal(this.value)">
                    <option value="">${isBn ? "-- স্টাফ বেছে নিন --" : "-- Select Staff --"}</option>
                    ${staffList.map(s => `<option value="${s.id}" ${String(s.id) === String(defaultStaffId) ? 'selected' : ''}>${escapeHtml(s.name || s.username)} (${formatMoney(s.baseSalary || 0)})</option>`).join("")}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "পেমেন্টের ধরন *:" : "Payment Type *:"}</label>
                  <select id="payStaffType" class="form-control" required>
                    <option value="Salary Advance">${isBn ? "অগ্রিম প্রদান (Salary Advance)" : "Salary Advance"}</option>
                    <option value="Monthly Salary">${isBn ? "মাসিক বেতন (Monthly Salary)" : "Monthly Salary"}</option>
                    <option value="Festival Bonus">${isBn ? "উৎসব বোনাস / ওভারটাইম (Bonus)" : "Bonus / Overtime"}</option>
                  </select>
                </div>
              </div>
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "বেতনের মাস (Month):" : "Salary Month:"}</label>
                  <input type="month" id="payStaffMonth" class="form-control" value="${curMonth}" required />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "প্রদানের তারিখ:" : "Payment Date:"}</label>
                  <input type="date" id="payStaffDate" class="form-control" value="${todayStr}" required />
                </div>
              </div>
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "টাকার পরিমাণ (৳) *:" : "Amount (৳) *:"}</label>
                  <input type="number" step="any" min="1" id="payStaffAmount" class="form-control" style="font-size:16px; font-weight:700;" required />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "পেমেন্ট মাধ্যম:" : "Payment Method:"}</label>
                  <select id="payStaffMethod" class="form-control" onchange="document.getElementById('payStaffBankGroup').style.display = this.value === 'Cash' ? 'none' : 'block'">
                    <option value="Cash">${isBn ? "💵 নগদ ক্যাশ (Cash)" : "💵 Cash"}</option>
                    <option value="Bank">${isBn ? "🏦 ব্যাংক ট্রান্সফার" : "🏦 Bank"}</option>
                    <option value="MFS">${isBn ? "📱 বিকাশ / নগদ (MFS)" : "📱 MFS"}</option>
                  </select>
                </div>
              </div>
              <div class="form-group" id="payStaffBankGroup" style="display:none;">
                <label class="form-label">${isBn ? "ব্যাংক / ওয়ালেট অ্যাকাউন্ট:" : "Bank / Wallet Account:"}</label>
                <select id="payStaffBankId" class="form-control">
                  ${(bankAccounts || []).map(a => `<option value="${a.id}">${escapeHtml(a.bankName)} (${formatMoney(a.currentBalance || 0)})</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "মন্তব্য / নোট:" : "Notes:"}</label>
                <input type="text" id="payStaffNotes" class="form-control" placeholder="${isBn ? 'যেমন: কাজের ফাঁকে অগ্রিম গ্রহণ' : 'e.g. Salary advance'}" />
              </div>
              <button type="submit" class="btn btn-primary btn-block" style="margin-top:10px; font-weight:700;">
                ✅ ${isBn ? "পরিশোধ ও খরচে সমন্বয় করুন" : "Confirm Payment & Post to Expense"}
              </button>
            </form>
          </div>
        `;
        window.App.openModal(html);
      };

      window.App.onSelectStaffForSalaryModal = async function(staffId) {
        if (!staffId) return;
        const s = await dbGet("users", staffId);
        if (!s) return;
        const amtEl = document.getElementById("payStaffAmount");
        if (amtEl && !amtEl.value && s.baseSalary) {
          amtEl.value = parseFloat(s.baseSalary) || 0;
        }
      };

      window.App.submitStaffSalaryPayment = async function() {
        const isBn = getIsBn();
        const staffId = document.getElementById("payStaffId")?.value;
        const payType = document.getElementById("payStaffType")?.value || "Salary Advance";
        const month = document.getElementById("payStaffMonth")?.value || "";
        const dateStr = document.getElementById("payStaffDate")?.value || formatDateToYMD(new Date());
        const amount = parseFloat(document.getElementById("payStaffAmount")?.value) || 0;
        const paymentMethod = document.getElementById("payStaffMethod")?.value || "Cash";
        const bankAccId = document.getElementById("payStaffBankId")?.value || "";
        const notes = (document.getElementById("payStaffNotes")?.value || "").trim();

        if (!staffId || amount <= 0) {
          showToast(isBn ? "স্টাফ এবং সঠিক টাকার পরিমাণ দিন" : "Select staff and valid amount", "warning");
          return;
        }

        const staff = await dbGet("users", staffId);
        const staffName = staff ? (staff.name || staff.username || "Staff") : "Staff";
        const nowIso = new Date(dateStr + "T12:00:00").toISOString();
        const payId = "PAY-" + Date.now().toString().slice(-6);
        const expId = "EXP-SAL-" + Date.now().toString().slice(-6);

        let bankTxId = null;
        if (paymentMethod !== "Cash" && bankAccId) {
          const acc = await dbGet("bankAccounts", bankAccId);
          if (acc) {
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - amount);
            await dbPut("bankAccounts", acc);
            bankTxId = "BT-SAL-" + payId;
            await dbPut("bankTransactions", {
              id: bankTxId,
              accountId: acc.id,
              bankName: acc.bankName,
              type: "Withdraw",
              amount,
              destination: `Staff Payroll: ${staffName}`,
              refNo: payId,
              date: nowIso,
              description: `${payType} (${month}) - ${staffName}`,
              runningBalance: acc.currentBalance,
              createdAt: nowIso
            });
          }
        }

        const payRecord = {
          id: payId,
          staffId,
          staffName,
          payType,
          month,
          amount,
          paymentMethod,
          bankAccountId: bankAccId || null,
          bankTxId: bankTxId || null,
          expenseId: expId,
          notes,
          date: nowIso,
          createdAt: nowIso
        };
        await dbPut("staffPayroll", payRecord);

        await dbPut("expenses", {
          id: expId,
          title: `${payType}: ${staffName} (${month})`,
          category: isBn ? "স্টাফ বেতন ও ভাতা" : "Staff Salary",
          amount,
          paymentMethod,
          bankAccountId: bankAccId || null,
          payrollId: payId,
          source: "staffPayroll",
          notes: `Slip #${payId}` + (notes ? ` - ${notes}` : ""),
          date: nowIso,
          createdAt: nowIso
        });

        window.App.closeModal();
        showToast(isBn ? "পেমেন্ট ও খরচের খাতায় এন্ট্রি সম্পন্ন হয়েছে" : "Payment recorded & posted to expenses", "success");
        if (window.App.currentView === "staff_payroll" || window.App.currentView === "staff") {
          window.App.renderStaffPayrollView();
        }
      };

      // Reverse & Delete a Payroll Payment Record
      window.App.deleteStaffPayrollRecord = async function(payId) {
        const isBn = getIsBn();
        const rec = await dbGet("staffPayroll", payId);
        if (!rec) return;
        const amt = parseFloat(rec.amount) || 0;

        const ok = await App.confirmAction({
          title: isBn ? "বেতন/অগ্রিম রেকর্ড মুছে ফেলার নিশ্চয়তা" : "Confirm Delete Payroll Record",
          message: isBn ? `আপনি কি ${rec.staffName || 'স্টাফ'}-এর ${formatMoney(amt)} টাকার বেতন/অগ্রিম স্লিপ (#${rec.id}) বাতিল করতে চান?` : `Are you sure you want to delete payroll slip #${rec.id}?`,
          details: isBn ? "এটি স্মার্ট রিসাইকেল বিনে ৩০ দিন সংরক্ষিত থাকবে এবং খরচের খাতা, ব্যাংক ব্যালেন্স ও লোন কর্তন স্বয়ংক্রিয়ভাবে পূর্বাবস্থায় ফিরে যাবে।" : "Moved to Recycle Bin for 30 days. Linked expense, bank & loan balances will be reversed.",
          confirmText: isBn ? "🗑️ রিসাইকেল বিনে পাঠান" : "🗑️ Move to Recycle Bin",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: true,
          icon: "👥"
        });
        if (!ok) return;

        // Remove linked expense entry (preserve copy for restore)
        if (rec.expenseId) {
          const expRec = await dbGet("expenses", rec.expenseId);
          if (expRec) rec._linkedExpenseRecord = expRec;
          await dbDelete("expenses", rec.expenseId);
        }
        // Refund bank balance & remove linked bank transaction if paid via Bank/MFS
        if (rec.paymentMethod !== "Cash" && rec.bankAccountId && amt > 0) {
          const acc = await dbGet("bankAccounts", rec.bankAccountId);
          if (acc) {
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) + amt);
            await dbPut("bankAccounts", acc);
          }
          let linkedBt = rec.bankTxId ? await dbGet("bankTransactions", rec.bankTxId) : null;
          if (!linkedBt) {
            const allBts = (await dbGetAll("bankTransactions")) || [];
            linkedBt = allBts.find(b => b && (String(b.refNo) === String(rec.id) || String(b.id) === `BT-SAL-${rec.id}`));
          }
          if (linkedBt && linkedBt.id) {
            rec._linkedBankTxRecord = Object.assign({}, linkedBt);
            await dbDelete("bankTransactions", linkedBt.id);
          }
        }
        // Restore deducted loan balance if applicable
        const loanDed = parseFloat(rec.breakdown?.loanDeduction) || 0;
        if (loanDed > 0 && rec.staffId) {
          const allLoans = await dbGetAll("staffLoans");
          const staffLoan = (allLoans || []).find(l => String(l.staffId) === String(rec.staffId));
          if (staffLoan) {
            staffLoan.remainingBalance = roundMoney((parseFloat(staffLoan.remainingBalance) || 0) + loanDed);
            await dbPut("staffLoans", staffLoan);
          }
        }

        await App.moveToRecycleBin("staffPayroll", rec, {
          itemType: "staff_payroll",
          title: `স্টাফ পে-স্লিপ #${rec.id} (${rec.staffName || 'Staff'})`,
          summary: `ধরন: ${rec.payType || 'Salary'} • পরিমাণ: ${formatMoney(amt)} • মাধ্যম: ${rec.paymentMethod || 'Cash'}`
        });
        showToast(isBn ? "বেতন/অগ্রিম রেকর্ড রিসাইকেল বিনে পাঠানো হয়েছে ও হিসাব সমন্বয় হয়েছে" : "Payroll entry moved to Recycle Bin", "info");
        window.App.renderStaffPayrollView();
      };

      // Staff Loan & Monthly EMI Modals
      window.App.openAddStaffLoanModal = async function() {
        const isBn = getIsBn();
        const [users, bankAccounts] = await Promise.all([dbGetAll("users"), dbGetAll("bankAccounts")]);
        const staffList = (users || []).filter(u => u && u.status !== "Deleted");
        const todayStr = formatDateToYMD(new Date());
        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">🏦 ${isBn ? "নতুন স্টাফ লোন ও মাসিক কিস্তি নির্ধারণ" : "Issue New Staff Loan & EMI"}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:520px;">
            <form onsubmit="event.preventDefault(); App.submitStaffLoan();">
              <div class="form-group">
                <label class="form-label">${isBn ? "স্টাফ নির্বাচন করুন *:" : "Select Staff *:"}</label>
                <select id="lnStaffId" class="form-control" style="font-weight:700;" required>
                  <option value="">${isBn ? "-- স্টাফ বেছে নিন --" : "-- Select Staff --"}</option>
                  ${staffList.map(s => `<option value="${s.id}">${escapeHtml(s.name || s.username)}</option>`).join("")}
                </select>
              </div>
              <div class="grid-2" style="gap:10px;">
                <div class="form-group">
                  <label class="form-label">${isBn ? "মোট ঋণের পরিমাণ (৳) *:" : "Loan Amount (৳) *:"}</label>
                  <input type="number" step="any" min="1" id="lnAmount" class="form-control" style="font-weight:700; font-size:15px; font-variant-numeric:tabular-nums;" oninput="const a=parseFloat(this.value)||0, e=parseFloat(document.getElementById('lnMonthlyEmi')?.value)||0, p=document.getElementById('lnTenurePreview'); if(p) p.textContent=(a>0&&e>0)?Math.ceil(a/e)+' '+(${isBn ? "'মাস (আনুমানিক)'" : "'Months (Est.)'"}):'—';" required />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "মাসিক কিস্তি কর্তন (Monthly EMI ৳) *:" : "Monthly EMI Deduction (৳) *:"}</label>
                  <input type="number" step="any" min="1" id="lnMonthlyEmi" class="form-control" style="font-weight:700; font-size:15px; font-variant-numeric:tabular-nums;" oninput="const e=parseFloat(this.value)||0, a=parseFloat(document.getElementById('lnAmount')?.value)||0, p=document.getElementById('lnTenurePreview'); if(p) p.textContent=(a>0&&e>0)?Math.ceil(a/e)+' '+(${isBn ? "'মাস (আনুমানিক)'" : "'Months (Est.)'"}):'—';" required />
                </div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:8px 12px; border-radius:8px; margin-bottom:10px; border:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center; font-size:12px;">
                <span style="color:var(--text-muted);">📅 ${isBn ? "পরিশোধের সম্ভাব্য মেয়াদ (Estimated Repayment):" : "Estimated Repayment Tenure:"}</span>
                <strong id="lnTenurePreview" style="color:var(--primary); font-variant-numeric:tabular-nums;">—</strong>
              </div>
              <div class="grid-2" style="gap:10px;">
                <div class="form-group">
                  <label class="form-label">${isBn ? "প্রদানের মাধ্যম:" : "Disbursement Method:"}</label>
                  <select id="lnMethod" class="form-control" style="font-weight:700;" onchange="document.getElementById('lnBankGroup').style.display = this.value === 'Cash' ? 'none' : 'block'">
                    <option value="Cash">${isBn ? "💵 নগদ ক্যাশ (Cash)" : "💵 Cash"}</option>
                    <option value="Bank">${isBn ? "🏦 ব্যাংক ট্রান্সফার" : "🏦 Bank"}</option>
                    <option value="MFS">${isBn ? "📱 বিকাশ / নগদ (MFS)" : "📱 MFS"}</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "তারিখ:" : "Date:"}</label>
                  <input type="date" id="lnDate" class="form-control" value="${todayStr}" required />
                </div>
              </div>
              <div class="form-group" id="lnBankGroup" style="display:none;">
                <label class="form-label">${isBn ? "ব্যাংক / ওয়ালেট অ্যাকাউন্ট:" : "Bank / Wallet Account:"}</label>
                <select id="lnBankId" class="form-control">
                  ${(bankAccounts || []).map(a => `<option value="${a.id}">${escapeHtml(a.bankName)} (${formatMoney(a.currentBalance || 0)})</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "মন্তব্য:" : "Notes:"}</label>
                <input type="text" id="lnNotes" class="form-control" placeholder="${isBn ? 'যেমন: পারিবারিক প্রয়োজনে ঋণ' : 'e.g. Personal loan'}" />
              </div>
              <div class="modal-footer" style="margin-top:12px; padding-top:10px; border-top:1px solid var(--border-color); display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
                <button type="submit" class="btn btn-primary" style="font-weight:700;">
                  ✅ ${isBn ? "স্টাফ লোন সংরক্ষণ করুন" : "Save Staff Loan"}
                </button>
              </div>
            </form>
          </div>
        `;
        window.App.openModal(html);
      };

      window.App.submitStaffLoan = async function() {
        const staffId = document.getElementById("lnStaffId")?.value;
        const loanAmount = parseFloat(document.getElementById("lnAmount")?.value) || 0;
        const monthlyEmi = parseFloat(document.getElementById("lnMonthlyEmi")?.value) || 0;
        const paymentMethod = document.getElementById("lnMethod")?.value || "Cash";
        const bankAccId = document.getElementById("lnBankId")?.value || "";
        const dateStr = document.getElementById("lnDate")?.value || formatDateToYMD(new Date());
        const notes = (document.getElementById("lnNotes")?.value || "").trim();
        if (!staffId || loanAmount <= 0) return;

        const staff = await dbGet("users", staffId);
        const staffName = staff ? (staff.name || staff.username || "Staff") : "Staff";
        const nowIso = new Date(dateStr + "T12:00:00").toISOString();
        const loanId = "SLN-" + Date.now().toString().slice(-6);

        let bankTxId = null;
        if (paymentMethod !== "Cash" && bankAccId) {
          const acc = await dbGet("bankAccounts", bankAccId);
          if (acc) {
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - loanAmount);
            await dbPut("bankAccounts", acc);
            bankTxId = "BT-LOAN-" + loanId;
            await dbPut("bankTransactions", {
              id: bankTxId,
              accountId: acc.id,
              bankName: acc.bankName,
              type: "Withdraw",
              amount: loanAmount,
              destination: `Staff Loan: ${staffName}`,
              refNo: loanId,
              date: nowIso,
              description: `Staff Loan Disbursement - ${staffName}`,
              runningBalance: acc.currentBalance,
              createdAt: nowIso
            });
          }
        }

        await dbPut("staffLoans", {
          id: loanId,
          staffId,
          staffName,
          loanAmount,
          monthlyEmi: monthlyEmi > 0 ? monthlyEmi : loanAmount,
          remainingBalance: loanAmount,
          paymentMethod,
          bankAccountId: bankAccId || null,
          bankTxId: bankTxId || null,
          notes,
          date: nowIso,
          createdAt: nowIso
        });

        window.App.closeModal();
        showToast(getIsBn() ? "স্টাফ লোন রেকর্ড সংরক্ষিত হয়েছে" : "Staff loan saved", "success");
        window.App.staffPayrollTab = "loans";
        window.App.renderStaffPayrollView();
      };

      window.App.collectStaffLoanInstallmentManual = async function(loanId) {
        const isBn = getIsBn();
        const [ln, bankAccounts] = await Promise.all([
          dbGet("staffLoans", loanId),
          dbGetAll("bankAccounts")
        ]);
        if (!ln) return;
        const rem = Math.max(0, parseFloat(ln.remainingBalance) || 0);
        const suggested = Math.min(rem, parseFloat(ln.monthlyEmi) || rem);
        const afterRem = Math.max(0, roundMoney(rem - suggested));
        const todayStr = formatDateToYMD(new Date());
        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">📥 ${isBn ? `লোন কিস্তি আদায় — ${escapeHtml(ln.staffName)}` : `Collect Loan EMI — ${escapeHtml(ln.staffName)}`}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:500px;">
            <form onsubmit="event.preventDefault(); App.submitStaffLoanInstallmentManual('${ln.id}');">
              <div class="grid-3" style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:10px; margin-bottom:12px; border:1px solid var(--border-color); gap:8px; font-size:12px; text-align:center;">
                <div>
                  <div style="color:var(--text-muted);">${isBn ? "মোট ঋণ" : "Total Loan"}</div>
                  <div style="font-weight:700; font-variant-numeric:tabular-nums;">${formatMoney(ln.loanAmount || 0)}</div>
                </div>
                <div>
                  <div style="color:var(--text-muted);">${isBn ? "বর্তমান বকেয়া" : "Current Due"}</div>
                  <div style="font-weight:700; color:var(--danger); font-variant-numeric:tabular-nums;">${formatMoney(rem)}</div>
                </div>
                <div>
                  <div style="color:var(--text-muted);">${isBn ? "আদায়ের পর বকেয়া" : "Balance After"}</div>
                  <div id="lnAfterRemPreview" style="font-weight:700; color:var(--success); font-variant-numeric:tabular-nums;">${formatMoney(afterRem)}</div>
                </div>
              </div>
              <div class="grid-2" style="gap:10px;">
                <div class="form-group">
                  <label class="form-label">${isBn ? "আদায়ের পরিমাণ (৳) *:" : "Collection Amount (৳) *:"}</label>
                  <input type="number" step="any" min="1" max="${rem}" id="lnCollectAmt" class="form-control" style="font-weight:700; font-size:16px; font-variant-numeric:tabular-nums;" value="${suggested}" oninput="const v=parseFloat(this.value)||0, r=${rem}, el=document.getElementById('lnAfterRemPreview'); if(el) el.textContent=formatMoney(Math.max(0, r-v));" required />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "আদায়ের তারিখ:" : "Collection Date:"}</label>
                  <input type="date" id="lnCollectDate" class="form-control" value="${todayStr}" required />
                </div>
              </div>
              <div class="grid-2" style="gap:10px;">
                <div class="form-group">
                  <label class="form-label">${isBn ? "গ্রহণের মাধ্যম (Payment Method):" : "Receipt Method:"}</label>
                  <select id="lnCollectMethod" class="form-control" style="font-weight:700;" onchange="document.getElementById('lnCollectBankWrap').style.display=(this.value==='Cash')?'none':'block';">
                    <option value="Cash">${isBn ? "💵 নগদ ক্যাশ (Cash)" : "💵 Cash"}</option>
                    <option value="Bank">${isBn ? "🏦 ব্যাংক জমা (Bank)" : "🏦 Bank Deposit"}</option>
                    <option value="MFS">${isBn ? "📱 বিকাশ / নগদ (MFS)" : "📱 MFS Wallet"}</option>
                  </select>
                </div>
                <div class="form-group" id="lnCollectBankWrap" style="display:none;">
                  <label class="form-label">${isBn ? "ব্যাংক / ওয়ালেট অ্যাকাউন্ট:" : "Bank / Wallet Account:"}</label>
                  <select id="lnCollectBankId" class="form-control">
                    ${(bankAccounts || []).map(a => `<option value="${a.id}">${escapeHtml(a.bankName)} (${formatMoney(a.currentBalance || 0)})</option>`).join("")}
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "মন্তব্য / নোট (ঐচ্ছিক):" : "Notes (Optional):"}</label>
                <input type="text" id="lnCollectNotes" class="form-control" placeholder="${isBn ? 'যেমন: নগদ কিস্তি জমা' : 'e.g. Manual EMI payment'}" />
              </div>
              <div class="modal-footer" style="margin-top:12px; padding-top:10px; border-top:1px solid var(--border-color); display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
                <button type="submit" class="btn btn-primary" style="font-weight:700;">
                  ✅ ${isBn ? "কিস্তি আদায় ও ক্যাশ/ব্যাংকে জমা করুন" : "Confirm EMI Collection & Post"}
                </button>
              </div>
            </form>
          </div>
        `;
        window.App.openModal(html);
      };

      window.App.submitStaffLoanInstallmentManual = async function(loanId) {
        const ln = await dbGet("staffLoans", loanId);
        if (!ln) return;
        const rem = Math.max(0, parseFloat(ln.remainingBalance) || 0);
        const collectAmt = roundMoney(Math.min(rem, Math.max(0, parseFloat(document.getElementById("lnCollectAmt")?.value) || 0)));
        const paymentMethod = document.getElementById("lnCollectMethod")?.value || "Cash";
        const bankAccId = paymentMethod !== "Cash" ? (document.getElementById("lnCollectBankId")?.value || null) : null;
        const dateStr = document.getElementById("lnCollectDate")?.value || formatDateToYMD(new Date());
        const extraNote = (document.getElementById("lnCollectNotes")?.value || "").trim();
        if (collectAmt <= 0) return;

        const nowIso = new Date(dateStr + "T12:00:00").toISOString();
        const repId = "LREP-" + Date.now().toString().slice(-6);
        let bankTxId = null;

        if (paymentMethod !== "Cash" && bankAccId) {
          const acc = await dbGet("bankAccounts", bankAccId);
          if (acc) {
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) + collectAmt);
            acc.updatedAt = new Date().toISOString();
            await dbPut("bankAccounts", acc);
            bankTxId = "BT-LOAN-REP-" + repId;
            await dbPut("bankTransactions", {
              id: bankTxId,
              accountId: acc.id,
              bankName: acc.bankName,
              type: "Deposit",
              amount: collectAmt,
              source: `Staff Loan Repayment: ${ln.staffName}`,
              refNo: repId,
              date: nowIso,
              description: `Staff Loan EMI Collected (${ln.id}) - ${ln.staffName}`,
              runningBalance: acc.currentBalance,
              createdAt: nowIso
            });
          }
        }

        const newRem = roundMoney(rem - collectAmt);
        ln.remainingBalance = newRem;
        ln.repayments = Array.isArray(ln.repayments) ? ln.repayments : [];
        ln.repayments.push({
          id: repId,
          amount: collectAmt,
          paymentMethod,
          bankAccountId: bankAccId,
          bankTxId,
          date: nowIso,
          notes: extraNote,
          remainingAfter: newRem,
          createdAt: new Date().toISOString()
        });
        if (extraNote) ln.notes = (ln.notes ? ln.notes + " | " : "") + extraNote;
        ln.updatedAt = new Date().toISOString();
        await dbPut("staffLoans", ln);

        window.App.closeModal();
        showToast(getIsBn() ? `কিস্তি ${formatMoney(collectAmt)} (${paymentMethod}) আদায় ও হিসাব সমন্বিত হয়েছে!` : `Collected EMI ${formatMoney(collectAmt)} via ${paymentMethod}!`, "success");
        window.App.renderStaffPayrollView();
        window.App.printStaffLoanRepaymentReceipt(ln.id, repId);
      };

      window.App.openStaffLoanRepaymentHistoryModal = async function(loanId) {
        const isBn = getIsBn();
        const ln = await dbGet("staffLoans", loanId);
        if (!ln) return;
        const reps = Array.isArray(ln.repayments) ? ln.repayments.slice().reverse() : [];
        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">📜 ${isBn ? `লোন কিস্তি আদায়ের ইতিহাস — ${escapeHtml(ln.staffName)} (#${ln.id})` : `Loan Repayment History — ${escapeHtml(ln.staffName)}`}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:600px;">
            <div class="grid-3" style="background:var(--bg-surface-alt); padding:10px; border-radius:8px; margin-bottom:12px; text-align:center; font-size:12px;">
              <div><div style="color:var(--text-muted);">${isBn ? "মোট ঋণ" : "Principal"}</div><strong>${formatMoney(ln.loanAmount || 0)}</strong></div>
              <div><div style="color:var(--text-muted);">${isBn ? "আদায়কৃত" : "Recovered"}</div><strong style="color:var(--success);">${formatMoney(Math.max(0, (parseFloat(ln.loanAmount) || 0) - (parseFloat(ln.remainingBalance) || 0)))}</strong></div>
              <div><div style="color:var(--text-muted);">${isBn ? "অবশিষ্ট বকেয়া" : "Remaining"}</div><strong style="color:var(--danger);">${formatMoney(ln.remainingBalance || 0)}</strong></div>
            </div>
            ${reps.length === 0 ? `
              <div style="text-align:center; padding:24px; color:var(--text-muted);">${isBn ? "এখনো কোনো ম্যানুয়াল কিস্তি আদায় রেকর্ড নেই।" : "No manual repayment entries recorded yet."}</div>
            ` : `
              <div class="table-container">
                <table style="font-size:12px; width:100%;">
                  <thead><tr><th>${isBn ? "তারিখ ও রসিদ" : "Date & Ref"}</th><th>${isBn ? "মাধ্যম" : "Method"}</th><th style="text-align:right;">${isBn ? "আদায়" : "Collected"}</th><th style="text-align:right;">${isBn ? "অবশিষ্ট" : "Balance"}</th><th style="text-align:right;">${isBn ? "রসিদ" : "Receipt"}</th></tr></thead>
                  <tbody>
                    ${reps.map(r => `
                      <tr>
                        <td><strong>${formatDate(r.date)}</strong><div style="font-size:10.5px; font-family:monospace; color:var(--text-muted);">#${escapeHtml(r.id)}</div></td>
                        <td><span class="badge bg-primary-lt c-primary">${escapeHtml(r.paymentMethod || "Cash")}</span></td>
                        <td style="text-align:right; font-weight:700; color:var(--success); font-family:monospace;">+${formatMoney(r.amount)}</td>
                        <td style="text-align:right; font-family:monospace;">${formatMoney(r.remainingAfter || 0)}</td>
                        <td style="text-align:right;"><button type="button" class="btn btn-xs btn-outline" onclick="App.printStaffLoanRepaymentReceipt('${ln.id}', '${r.id}')">🖨️</button></td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        `;
        window.App.openModal(html);
      };

      window.App.printStaffLoanRepaymentReceipt = async function(loanId, repId) {
        const ln = await dbGet("staffLoans", loanId);
        if (!ln) return;
        const rep = (ln.repayments || []).find(r => r.id === repId);
        if (!rep) return;
        const shopName = window.App.settings?.shopName || "Shop Management Pro";
        window.App.openPrintPreviewModal({
          title: getIsBn() ? "স্টাফ লোন কিস্তি আদায়ের রসিদ" : "Staff Loan Repayment Receipt",
          docTitle: `Loan_Receipt_${rep.id}`,
          defaultFormat: "a4",
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?.currentLang || "en") === "bn";
            return `
              <div style="font-family:system-ui, sans-serif; padding:18px; color:#000; border:2px solid #000; border-radius:8px; max-width:620px; margin:0 auto;">
                <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:8px; margin-bottom:12px;">
                  <h2 style="margin:0; font-size:19px; font-weight:700;">${escapeHtml(shopName)}</h2>
                  <div style="display:inline-block; background:#000; color:#fff; padding:3px 12px; border-radius:4px; font-size:11.5px; font-weight:700; margin-top:4px;">${isBn ? "স্টাফ লোন কিস্তি আদায়ের রসিদ" : "STAFF LOAN REPAYMENT RECEIPT"}</div>
                </div>
                <div style="font-size:13px; line-height:1.85;">
                  <div><strong>${isBn ? "রসিদ নং:" : "Receipt No:"}</strong> #${escapeHtml(rep.id)} | <strong>${isBn ? "লোন নং:" : "Loan ID:"}</strong> #${escapeHtml(ln.id)}</div>
                  <div><strong>${isBn ? "স্টাফের নাম:" : "Staff Name:"}</strong> ${escapeHtml(ln.staffName)} | <strong>${isBn ? "তারিখ:" : "Date:"}</strong> ${formatDate(rep.date)}</div>
                  <div><strong>${isBn ? "পরিশোধ মাধ্যম:" : "Payment Method:"}</strong> ${escapeHtml(rep.paymentMethod || "Cash")}</div>
                  <div style="border:2px solid #000; padding:10px; text-align:center; margin:12px 0; font-size:18px; font-weight:700;">
                    ${isBn ? "আদায়কৃত কিস্তি:" : "Amount Collected:"} ${formatMoney(rep.amount)}
                  </div>
                  <div><strong>${isBn ? "মোট লোন:" : "Total Loan:"}</strong> ${formatMoney(ln.loanAmount || 0)} | <strong>${isBn ? "বর্তমান অবশিষ্ট বকেয়া:" : "Remaining Due:"}</strong> ${formatMoney(rep.remainingAfter ?? ln.remainingBalance ?? 0)}</div>
                  ${rep.notes ? `<div><strong>${isBn ? "মন্তব্য:" : "Notes:"}</strong> ${escapeHtml(rep.notes)}</div>` : ""}
                </div>
                <div style="display:flex; justify-content:space-between; margin-top:34px; font-size:12px; font-weight:700;">
                  <div style="border-top:1px solid #000; padding-top:4px; width:140px; text-align:center;">${isBn ? "স্টাফের স্বাক্ষর" : "Staff Signature"}</div>
                  <div style="border-top:1px solid #000; padding-top:4px; width:140px; text-align:center;">${isBn ? "কর্তৃপক্ষের স্বাক্ষর" : "Authorized Signature"}</div>
                </div>
              </div>
            `;
          }
        });
      };

      window.App.deleteStaffLoanRecord = async function(loanId) {
        const isBn = getIsBn();
        const ln = await dbGet("staffLoans", loanId);
        if (!ln) return;
        const ok = await App.confirmAction({
          title: isBn ? "স্টাফ লোন রেকর্ড মুছে ফেলার নিশ্চয়তা" : "Confirm Delete Staff Loan",
          message: isBn ? `আপনি কি ${ln.staffName || 'স্টাফ'}-এর ${formatMoney(ln.loanAmount || 0)} টাকার লোন রেকর্ডটি মুছে ফেলতে চান?` : `Delete loan record for ${ln.staffName}?`,
          details: isBn ? "এটি স্মার্ট রিসাইকেল বিনে ৩০ দিন সংরক্ষিত থাকবে এবং ব্যাংক থেকে প্রদান করা হয়ে থাকলে ব্যাংক ব্যালেন্স সমন্বয় হবে।" : "Moved to Recycle Bin for 30 days.",
          confirmText: isBn ? "🗑️ রিসাইকেল বিনে পাঠান" : "🗑️ Move to Recycle Bin",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: true,
          icon: "🏦"
        });
        if (!ok) return;

        const loanAmt = parseFloat(ln.loanAmount) || 0;
        if (ln.paymentMethod !== "Cash" && ln.bankAccountId && loanAmt > 0) {
          const acc = await dbGet("bankAccounts", ln.bankAccountId);
          if (acc) {
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) + loanAmt);
            await dbPut("bankAccounts", acc);
          }
          let linkedBt = ln.bankTxId ? await dbGet("bankTransactions", ln.bankTxId) : null;
          if (!linkedBt) {
            const allBts = (await dbGetAll("bankTransactions")) || [];
            linkedBt = allBts.find(b => b && (String(b.refNo) === String(ln.id) || String(b.id) === `BT-LOAN-${ln.id}`));
          }
          if (linkedBt && linkedBt.id) {
            ln._linkedBankTxRecord = Object.assign({}, linkedBt);
            await dbDelete("bankTransactions", linkedBt.id);
          }
        }
        // Reverse any Bank/MFS manual repayment deposits tied to this loan
        if (Array.isArray(ln.repayments) && ln.repayments.length > 0) {
          ln._linkedRepaymentBankTxRecords = [];
          for (const rep of ln.repayments) {
            if (rep && rep.paymentMethod !== "Cash" && rep.bankAccountId && (parseFloat(rep.amount) || 0) > 0) {
              const acc = await dbGet("bankAccounts", rep.bankAccountId);
              if (acc) {
                acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - (parseFloat(rep.amount) || 0));
                await dbPut("bankAccounts", acc);
              }
              if (rep.bankTxId) {
                const rbt = await dbGet("bankTransactions", rep.bankTxId);
                if (rbt) {
                  ln._linkedRepaymentBankTxRecords.push(Object.assign({}, rbt));
                  await dbDelete("bankTransactions", rbt.id);
                }
              }
            }
          }
        }

        await App.moveToRecycleBin("staffLoans", ln, {
          itemType: "staff_loan",
          title: `স্টাফ লোন #${ln.id} (${ln.staffName || 'Staff'})`,
          summary: `মোট ঋণ: ${formatMoney(loanAmt)} • অবশিষ্ট বকেয়া: ${formatMoney(ln.remainingBalance || 0)}`
        });
        showToast(isBn ? "স্টাফ লোন রেকর্ড রিসাইকেল বিনে পাঠানো হয়েছে" : "Staff loan moved to Recycle Bin", "info");
        window.App.renderStaffPayrollView();
      };

      // Staff Leave Management Modal
      window.App.openAddStaffLeaveModal = async function() {
        const isBn = getIsBn();
        const users = await dbGetAll("users");
        const staffList = (users || []).filter(u => u && u.status !== "Deleted");
        const todayStr = formatDateToYMD(new Date());
        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">🏖️ ${isBn ? "নতুন ছুটি মঞ্জুর ও রেকর্ড করুন" : "Grant & Record Staff Leave"}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:500px;">
            <form onsubmit="event.preventDefault(); App.submitStaffLeave();">
              <div class="grid-2" style="gap:10px;">
                <div class="form-group">
                  <label class="form-label">${isBn ? "স্টাফ নির্বাচন করুন *:" : "Select Staff *:"}</label>
                  <select id="lvStaffId" class="form-control" style="font-weight:700;" required>
                    <option value="">${isBn ? "-- স্টাফ বেছে নিন --" : "-- Select Staff --"}</option>
                    ${staffList.map(s => `<option value="${s.id}">${escapeHtml(s.name || s.username)}</option>`).join("")}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "ছুটির ধরন *:" : "Leave Type *:"}</label>
                  <select id="lvType" class="form-control" style="font-weight:700;">
                    <option value="Paid Leave">${isBn ? "সবেতন ছুটি (Paid Leave)" : "Paid Leave"}</option>
                    <option value="Sick Leave">${isBn ? "অসুস্থতাজনিত ছুটি (Sick Leave)" : "Sick Leave"}</option>
                    <option value="Unpaid Leave">${isBn ? "বিনা বেতনে ছুটি (Unpaid Leave)" : "Unpaid Leave"}</option>
                  </select>
                </div>
              </div>
              <div class="grid-2" style="gap:10px;">
                <div class="form-group">
                  <label class="form-label">${isBn ? "শুরুর তারিখ *:" : "Start Date *:"}</label>
                  <input type="date" id="lvStartDate" class="form-control" value="${todayStr}" onchange="const d1=new Date(this.value), d2=new Date(document.getElementById('lvEndDate')?.value||this.value), p=document.getElementById('lvDaysPreview'); if(p&&!isNaN(d1)&&!isNaN(d2)) p.textContent=Math.max(1, Math.round((d2-d1)/86400000)+1)+' '+(${isBn ? "'দিন'" : "'day(s)'"});" required />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "শেষ তারিখ *:" : "End Date *:"}</label>
                  <input type="date" id="lvEndDate" class="form-control" value="${todayStr}" onchange="const d2=new Date(this.value), d1=new Date(document.getElementById('lvStartDate')?.value||this.value), p=document.getElementById('lvDaysPreview'); if(p&&!isNaN(d1)&&!isNaN(d2)) p.textContent=Math.max(1, Math.round((d2-d1)/86400000)+1)+' '+(${isBn ? "'দিন'" : "'day(s)'"});" required />
                </div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:8px 12px; border-radius:8px; margin-bottom:10px; border:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center; font-size:12px;">
                <span style="color:var(--text-muted);">🗓️ ${isBn ? "মোট ছুটির দিন (হাজিরা শিটে অটো সিঙ্ক হবে):" : "Total Leave Duration (Auto-syncs to attendance):"}</span>
                <strong id="lvDaysPreview" style="color:var(--primary); font-variant-numeric:tabular-nums;">1 ${isBn ? "দিন" : "day(s)"}</strong>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "ছুটির কারণ:" : "Reason:"}</label>
                <input type="text" id="lvReason" class="form-control" placeholder="${isBn ? 'যেমন: অসুস্থতা বা পারিবারিক কাজ' : 'e.g. Medical or personal'}" />
              </div>
              <div class="modal-footer" style="margin-top:12px; padding-top:10px; border-top:1px solid var(--border-color); display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
                <button type="submit" class="btn btn-primary" style="font-weight:700;">
                  ✅ ${isBn ? "ছুটি অনুমোদন ও হাজিরায় সমন্বয় করুন" : "Approve Leave & Sync Attendance"}
                </button>
              </div>
            </form>
          </div>
        `;
        window.App.openModal(html);
      };

      window.App.submitStaffLeave = async function() {
        const staffId = document.getElementById("lvStaffId")?.value;
        const leaveType = document.getElementById("lvType")?.value || "Paid Leave";
        const startDate = document.getElementById("lvStartDate")?.value;
        const endDate = document.getElementById("lvEndDate")?.value;
        const reason = (document.getElementById("lvReason")?.value || "").trim();
        if (!staffId || !startDate || !endDate) return;

        const staff = await dbGet("users", staffId);
        const staffName = staff ? (staff.name || staff.username || "Staff") : "Staff";
        const d1 = new Date(startDate);
        const d2 = new Date(endDate);
        const days = Math.max(1, Math.round((d2 - d1) / 86400000) + 1);

        await dbPut("staffLeaves", {
          id: "SLV-" + Date.now().toString().slice(-6),
          staffId,
          staffName,
          leaveType,
          startDate,
          endDate,
          days,
          reason,
          status: "Approved",
          createdAt: new Date().toISOString()
        });

        // Auto-mark attendance as Leave or Unpaid Leave for each day in range
        for (let i = 0; i < days && i < 31; i++) {
          const curD = new Date(d1.getTime() + i * 86400000);
          const ymd = formatDateToYMD(curD);
          await dbPut("staffAttendance", {
            id: `ATT-${ymd}-${staffId}`,
            staffId,
            staffName,
            date: ymd,
            status: leaveType === "Unpaid Leave" ? "Unpaid Leave" : "Leave",
            inTime: "-",
            outTime: "-",
            otHours: 0,
            updatedAt: new Date().toISOString()
          });
        }

        window.App.closeModal();
        showToast(getIsBn() ? "ছুটি মঞ্জুর এবং হাজিরা শিটে আপডেট হয়েছে" : "Leave approved & synced to attendance", "success");
        window.App.staffPayrollTab = "leaves";
        window.App.renderStaffPayrollView();
      };

      window.App.deleteStaffLeaveRecord = async function(leaveId) {
        const isBn = getIsBn();
        const lv = await dbGet("staffLeaves", leaveId);
        if (!lv) return;
        const ok = await App.confirmAction({
          title: isBn ? "ছুটির রেকর্ড বাতিলের নিশ্চয়তা" : "Confirm Cancel Leave Record",
          message: isBn ? `আপনি কি ${lv.staffName || 'স্টাফ'}-এর ছুটি (${lv.startDate} হতে ${lv.endDate}) বাতিল করতে চান?` : `Cancel leave record for ${lv.staffName}?`,
          details: isBn ? "এটি রিসাইকেল বিনে সংরক্ষিত থাকবে এবং হাজিরা শিটের অটো-ছুটি এন্ট্রি মুছে যাবে।" : "Moved to Recycle Bin and attendance entries cleared.",
          confirmText: isBn ? "🗑️ রিসাইকেল বিনে পাঠান" : "🗑️ Move to Recycle Bin",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: true,
          icon: "🏖️"
        });
        if (!ok) return;

        if (lv.staffId && lv.startDate) {
          const d1 = new Date(lv.startDate);
          const days = Math.max(1, parseInt(lv.days, 10) || 1);
          for (let i = 0; i < days && i < 31; i++) {
            const curD = new Date(d1.getTime() + i * 86400000);
            const ymd = formatDateToYMD(curD);
            await dbDelete("staffAttendance", `ATT-${ymd}-${lv.staffId}`);
          }
        }
        await App.moveToRecycleBin("staffLeaves", lv, {
          itemType: "staff_leave",
          title: `স্টাফ ছুটি #${lv.id} (${lv.staffName || 'Staff'})`,
          summary: `${lv.leaveType || 'Leave'} • ${lv.startDate} থেকে ${lv.endDate} (${lv.days || 1} দিন)`
        });
        showToast(isBn ? "ছুটির রেকর্ড রিসাইকেল বিনে পাঠানো হয়েছে" : "Leave record moved to Recycle Bin", "info");
        window.App.renderStaffPayrollView();
      };

      // Individual Staff Ledger & Job Card Modal + Print
      window.App.openStaffIndividualLedgerModal = async function(staffId) {
        const isBn = getIsBn();
        const [staff, attendanceList, payrollList, loansList, leavesList, salesList, invoicesList, bankAccounts] = await Promise.all([
          dbGet("users", staffId),
          dbGetAll("staffAttendance"),
          dbGetAll("staffPayroll"),
          dbGetAll("staffLoans"),
          dbGetAll("staffLeaves"),
          dbGetAll("sales"),
          dbGetAll("invoices"),
          dbGetAll("bankAccounts")
        ]);
        if (!staff) return;
        const month = window.App.staffSalarySheetMonth || formatDateToYMD(new Date()).slice(0, 7);
        const c = window.App.computeStaffMonthlyPayrollSummary(staff, month, attendanceList, payrollList, loansList, leavesList, [...(salesList || []), ...(invoicesList || [])]);
        const staffPayments = (payrollList || [])
          .filter(p => String(p.staffId) === String(staffId))
          .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">📖 ${isBn ? `একক স্টাফ খতিয়ান ও জব কার্ড — ${escapeHtml(staff.name || staff.username)}` : `Staff Profile Ledger & Job Card — ${escapeHtml(staff.name || staff.username)}`}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:760px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; background:var(--bg-surface-alt); padding:10px 14px; border-radius:8px; margin-bottom:12px; border:1px solid var(--border-color);">
              <div>
                <div style="font-size:15px; font-weight:700;">${escapeHtml(staff.name || staff.username)} (${escapeHtml(staff.designation || "Staff")})</div>
                <div style="font-size:12px; color:var(--text-muted);">📞 ${escapeHtml(staff.phone || "-")} • ${isBn ? "মূল বেতন:" : "Base:"} <strong>${formatMoney(c.baseSalary)}</strong> • ${isBn ? "কমিশন:" : "Comm:"} <strong>${c.commPct}%</strong>${c.salesTarget > 0 ? ` • ${isBn ? "টার্গেট:" : "Target:"} <strong>${formatMoney(c.salesTarget)} (${c.targetAchievementPct}%)</strong>` : ""}</div>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button class="btn btn-sm btn-outline" onclick="App.closeModal(); App.openSingleStaffMonthlyAttendance('${staff.id}', '${month}');">
                  📅 ${isBn ? "মাসিক ইন-আউট টাইমশিট" : "Monthly In/Out"}
                </button>
                <button class="btn btn-sm btn-outline" onclick="App.openStaffJobCardPrintPreview('${staff.id}', '${month}')">
                  🖨️ ${isBn ? "জব কার্ড প্রিন্ট" : "Print Job Card"}
                </button>
                <button class="btn btn-sm btn-primary" onclick="App.openStaffFullLedgerPrintPreview('${staff.id}', '${month}')">
                  🖨️ ${isBn ? "পূর্ণাঙ্গ আর্থিক খতিয়ান প্রিন্ট" : "Print Full Ledger"}
                </button>
              </div>
            </div>

            <div class="grid-4" style="margin-bottom:12px;">
              <div style="padding:8px 10px; border:1px solid var(--border-color); border-radius:6px;">
                <div style="font-size:11px; color:var(--text-muted);">${isBn ? `হাজিরা (${month})` : `Attendance (${month})`}</div>
                <div style="font-size:13px; font-weight:700;">P:${c.presentDays} | L:${c.lateDays} | A:${c.absentDays + c.unpaidLeaveDays}</div>
              </div>
              <div style="padding:8px 10px; border:1px solid var(--border-color); border-radius:6px;">
                <div style="font-size:11px; color:var(--text-muted);">${isBn ? "ওভারটাইম, কমিশন ও বোনাস" : "OT, Comm & Bonus"}</div>
                <div style="font-size:13px; font-weight:700; color:var(--success);">+${formatMoney(c.otPay + c.salesCommission + (c.targetBonus || 0))}</div>
              </div>
              <div style="padding:8px 10px; border:1px solid var(--border-color); border-radius:6px;">
                <div style="font-size:11px; color:var(--text-muted);">${isBn ? "চলমান লোন বকেয়া" : "Loan Balance"}</div>
                <div style="font-size:13px; font-weight:700; color:var(--danger);">${formatMoney(c.totalLoanBalance)}</div>
              </div>
              <div style="padding:8px 10px; border:1px solid var(--border-color); border-radius:6px;">
                <div style="font-size:11px; color:var(--text-muted);">${isBn ? "চলতি মাসের নিট বকেয়া" : "Month Net Due"}</div>
                <div style="font-size:13px; font-weight:700; color:var(--primary);">${formatMoney(c.remainingSalaryDue)}</div>
              </div>
            </div>

            <div style="font-size:12.5px; font-weight:700; margin-bottom:6px;">📜 ${isBn ? "বেতন, অগ্রিম ও বোনাস লেনদেনের ইতিহাস" : "Salary & Advance Payment History"}</div>
            <div style="max-height:220px; overflow-y:auto; border:1px solid var(--border-color); border-radius:6px;">
              <table style="width:100%; border-collapse:collapse; font-size:12px;">
                <thead>
                  <tr style="background:var(--bg-surface-alt); text-align:left; border-bottom:1px solid var(--border-color);">
                    <th style="padding:7px 8px;">${isBn ? "তারিখ ও স্লিপ নং" : "Date & Slip #"}</th>
                    <th style="padding:7px 8px;">${isBn ? "ধরন ও মাস" : "Type & Month"}</th>
                    <th style="padding:7px 8px;">${isBn ? "মাধ্যম ও অ্যাকাউন্ট" : "Method & Account"}</th>
                    <th style="padding:7px 8px; text-align:right;">${isBn ? "পরিমাণ" : "Amount"}</th>
                    <th style="padding:7px 8px; text-align:center;">${isBn ? "অ্যাকশন" : "Action"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${staffPayments.length === 0 ? `
                    <tr><td colspan="5" style="padding:14px; text-align:center; color:var(--text-muted);">${isBn ? "কোনো লেনদেন নেই" : "No transactions found"}</td></tr>
                  ` : staffPayments.map(p => {
                    const acc = (bankAccounts || []).find(a => a.id === p.bankAccountId);
                    const accLabel = acc ? ` (${escapeHtml(acc.bankName)})` : "";
                    return `
                      <tr style="border-bottom:1px solid var(--border-color);">
                        <td style="padding:7px 8px;">
                          <div style="font-weight:700;">${escapeHtml((p.date || "").split("T")[0])}</div>
                          <div style="font-size:11px; color:var(--primary); font-family:monospace; font-weight:700;">#${escapeHtml(p.id)}</div>
                        </td>
                        <td style="padding:7px 8px; font-weight:700;">
                          ${escapeHtml(p.payType)}
                          <span style="font-size:11px; color:var(--text-muted); font-weight:400;">(${escapeHtml(p.month || "")})</span>
                        </td>
                        <td style="padding:7px 8px;">
                          <span style="font-weight:600;">${escapeHtml(p.paymentMethod || "Cash")}</span>
                          <span style="font-size:11px; color:var(--text-muted);">${accLabel}</span>
                        </td>
                        <td style="padding:7px 8px; text-align:right; font-weight:700; color:var(--primary); font-family:monospace;">${formatMoney(p.amount || 0)}</td>
                        <td style="padding:7px 8px; text-align:center;">
                          <button class="btn btn-xs btn-outline" onclick="App.openStaffPayslipPrintPreview('${p.id}')">🖨️ ${isBn ? "স্লিপ" : "Slip"}</button>
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          </div>
        `;
        window.App.openModal(html);
      };

      // =========================================================================
      // UNIFIED HR & PAYROLL PRINT ENGINE HELPERS (A4/A5/Legal + 80mm/58mm Thermal)
      // =========================================================================
      window.App.formatPrintMoneyInWords = function(amount, isBn = true) {
        const num = Math.round(Math.abs(parseFloat(amount) || 0));
        if (num === 0) return isBn ? "শূন্য টাকা মাত্র" : "Zero Taka Only";

        if (!isBn) {
          const onesEn = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
          const tensEn = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
          const twoDigitEn = (n) => n < 20 ? onesEn[n] : (tensEn[Math.floor(n / 10)] + (n % 10 ? " " + onesEn[n % 10] : ""));
          let rem = num;
          const parts = [];
          const crore = Math.floor(rem / 10000000); rem %= 10000000;
          const lakh = Math.floor(rem / 100000); rem %= 100000;
          const thousand = Math.floor(rem / 1000); rem %= 1000;
          const hundred = Math.floor(rem / 100); rem %= 100;
          if (crore > 0) parts.push((crore < 100 ? twoDigitEn(crore) : String(crore)) + " Crore");
          if (lakh > 0) parts.push(twoDigitEn(lakh) + " Lakh");
          if (thousand > 0) parts.push(twoDigitEn(thousand) + " Thousand");
          if (hundred > 0) parts.push(onesEn[hundred] + " Hundred");
          if (rem > 0) parts.push(twoDigitEn(rem));
          return parts.join(" ") + " Taka Only";
        }

        const bnWords = [
          "", "এক", "দুই", "তিন", "চার", "পাঁচ", "ছয়", "সাত", "আট", "নয়",
          "দশ", "এগারো", "বারো", "তেরো", "চৌদ্দ", "পনেরো", "ষোল", "সতেরো", "আঠারো", "উনিশ",
          "বিশ", "একুশ", "বাইশ", "তেইশ", "চব্বিশ", "পঁচিশ", "ছাব্বিশ", "সাতাশ", "আটাশ", "ঊনত্রিশ",
          "ত্রিশ", "একত্রিশ", "বত্রিশ", "তেত্রিশ", "চৌত্রিশ", "পঁয়ত্রিশ", "ছত্রিশ", "সাঁইত্রিশ", "আটত্রিশ", "ঊনচল্লিশ",
          "চল্লিশ", "একচল্লিশ", "বিয়াল্লিশ", "তেতাল্লিশ", "চুয়াল্লিশ", "পঁয়তাল্লিশ", "ছেচল্লিশ", "সাতচল্লিশ", "আটচল্লিশ", "ঊনপঞ্চাশ",
          "পঞ্চাশ", "একান্ন", "বায়ান্ন", "তিপ্পান্ন", "চুয়ান্ন", "পঞ্চান্ন", "ছাপ্পান্ন", "সাতান্ন", "আটান্ন", "ঊনষাট",
          "ষাট", "একষট্টি", "বাষট্টি", "তেষট্টি", "চৌষট্টি", "পঁয়ষট্টি", "ছেষট্টি", "সাতষট্টি", "আটষট্টি", "ঊনসত্তর",
          "সত্তর", "একাত্তর", "বাহাত্তর", "তিয়াত্তর", "চুয়াত্তর", "পঁচাত্তর", "ছিয়াত্তর", "সাতাত্তর", "আটাত্তর", "ঊনআশি",
          "আশি", "একাশি", "বিরাশি", "তিরাশি", "চুরাশি", "পঁচাশি", "ছিয়াশি", "সাতাশি", "আটাশি", "ঊননব্বই",
          "নব্বই", "একানব্বই", "বিরানব্বই", "তিরানব্বই", "চুরানব্বই", "পঁচানব্বই", "ছিয়ানব্বই", "সাতানব্বই", "আটানব্বই", "নিরানব্বই"
        ];
        let rem = num;
        const parts = [];
        const crore = Math.floor(rem / 10000000); rem %= 10000000;
        const lakh = Math.floor(rem / 100000); rem %= 100000;
        const thousand = Math.floor(rem / 1000); rem %= 1000;
        const hundred = Math.floor(rem / 100); rem %= 100;
        if (crore > 0) parts.push((crore < 100 ? bnWords[crore] : String(crore)) + " কোটি");
        if (lakh > 0) parts.push(bnWords[lakh] + " লক্ষ");
        if (thousand > 0) parts.push(bnWords[thousand] + " হাজার");
        if (hundred > 0) parts.push(bnWords[hundred] + " শত");
        if (rem > 0) parts.push(bnWords[rem]);
        return parts.join(" ") + " টাকা মাত্র";
      };

      window.App.buildHrPrintHeaderHtml = function(docTitle, subMeta = "", showLogo = true) {
        const s = window.App?.settings || {};
        const shopName = s.shopName || "বিসমিল্লাহ জেনারেল অ্যান্ড ডিপার্টমেন্টাল স্টোর";
        const shopAddr = s.shopAddress || "";
        const shopPhone = s.shopPhone || "";
        const shopLogo = s.shopLogo || "";
        return `
          <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:10px; margin-bottom:12px;">
            ${showLogo && shopLogo ? `<img src="${shopLogo}" alt="Logo" class="receipt-logo" style="max-height:46px; margin:0 auto 5px; display:block;" />` : ""}
            <div style="font-size:20px; font-weight:700; letter-spacing:0.2px; color:#000;">${escapeHtml(shopName)}</div>
            ${(shopAddr || shopPhone) ? `
              <div style="font-size:11.5px; color:#222; margin-top:2px;">
                ${escapeHtml(shopAddr)}${shopAddr && shopPhone ? " • " : ""}${shopPhone ? `📞 ${escapeHtml(shopPhone)}` : ""}
              </div>
            ` : ""}
            <div style="display:inline-block; background:#000; color:#fff; padding:3px 14px; border-radius:4px; font-size:12.5px; font-weight:700; margin-top:6px;">
              ${escapeHtml(docTitle)}
            </div>
            ${subMeta ? `<div style="font-size:11px; color:#333; margin-top:4px; font-weight:700;">${subMeta}</div>` : ""}
          </div>
        `;
      };

      window.App.buildHrPrintSignatureFooterHtml = function(leftLabel, midLabel, rightLabel) {
        const isBn = ((window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn");
        leftLabel = leftLabel || (isBn ? "স্টাফের স্বাক্ষর" : "Staff Signature");
        midLabel = midLabel || (isBn ? "হিসাবরক্ষক / এইচআর" : "Accountant / HR");
        rightLabel = rightLabel || (isBn ? "কর্তৃপক্ষ / মালিকের স্বাক্ষর" : "Authorized / Owner");
        return `
          <div class="receipt-footer-sig" style="display:flex; justify-content:space-between; align-items:flex-end; gap:16px; margin-top:42px; padding-top:6px; font-size:11.5px; font-weight:700; page-break-inside:avoid;">
            <div style="border-top:1.5px solid #000; padding-top:4px; min-width:135px; text-align:center;">${escapeHtml(leftLabel)}</div>
            <div style="border-top:1.5px solid #000; padding-top:4px; min-width:135px; text-align:center;">${escapeHtml(midLabel)}</div>
            <div style="border-top:1.5px solid #000; padding-top:4px; min-width:135px; text-align:center;">${escapeHtml(rightLabel)}</div>
          </div>
        `;
      };

      // 1. TAB 1 PRINT: STAFF ROSTER, SALES TARGET & COMMISSION SUMMARY
      window.App.openStaffRosterPrintPreview = async function(monthStr) {
        const isBn = getIsBn();
        const [users, attendanceList, payrollList, loansList, leavesList, salesList, invoicesList] = await Promise.all([
          dbGetAll("users"),
          dbGetAll("staffAttendance"),
          dbGetAll("staffPayroll"),
          dbGetAll("staffLoans"),
          dbGetAll("staffLeaves"),
          dbGetAll("sales"),
          dbGetAll("invoices")
        ]);
        const mergedSalesList = [...(salesList || []), ...(invoicesList || [])];
        const month = monthStr || window.App.staffSalarySheetMonth || formatDateToYMD(new Date()).slice(0, 7);
        const staffList = (users || []).filter(u => u && u.status !== "Deleted");
        const shopName = window.App?.settings?.shopName || "বিসমিল্লাহ জেনারেল অ্যান্ড ডিপার্টমেন্টাল স্টোর";
        const shopAddr = window.App?.settings?.shopAddress || "";
        const shopPhone = window.App?.settings?.shopPhone || "";

        let sumBase = 0, sumTarget = 0, sumSales = 0, sumComm = 0, sumLoans = 0, sumNetDue = 0;
        const rows = staffList.map(s => {
          const c = window.App.computeStaffMonthlyPayrollSummary(s, month, attendanceList, payrollList, loansList, leavesList, mergedSalesList);
          sumBase += c.baseSalary;
          sumTarget += c.salesTarget;
          sumSales += c.totalSalesAmount;
          sumComm += (c.salesCommission + (c.targetBonus || 0));
          sumLoans += c.totalLoanBalance;
          sumNetDue += c.remainingSalaryDue;
          return { s, c };
        });

        window.App.openPrintPreviewModal({
          title: isBn ? `স্টাফ রোস্টার, সেলস টার্গেট ও কমিশন শিট (${month})` : `Staff Roster, Sales Target & Commission (${month})`,
          docTitle: `Staff_Roster_${month}`,
          defaultFormat: "a4",
          options: { showLogo: true, showCustomer: true, showFooter: true, showSignatures: true, showWatermark: true },
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const isThermal = format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58";
            const showLogo = opts.showLogo !== false;
            const showSig = opts.showFooter !== false && opts.showSignatures !== false;

            if (isThermal) {
              return `
                <div class="pos-receipt" style="font-family:'Courier New', monospace; font-size:11px; color:#000; padding:4px; font-variant-numeric:tabular-nums;">
                  <div style="text-align:center; border-bottom:1.5px dashed #000; padding-bottom:6px; margin-bottom:6px;">
                    <div style="font-size:14px; font-weight:700;">${escapeHtml(shopName)}</div>
                    ${shopAddr ? `<div style="font-size:10px;">${escapeHtml(shopAddr)}</div>` : ""}
                    <div style="font-weight:700; margin-top:4px; border:1px solid #000; padding:2px 4px; display:inline-block;">
                      ${isBn ? `স্টাফ তালিকা ও টার্গেট (${month})` : `STAFF ROSTER (${month})`}
                    </div>
                  </div>
                  ${rows.map(({ s, c }, idx) => `
                    <div style="border-bottom:1px dotted #000; padding:4px 0;">
                      <div style="font-weight:700;">${idx + 1}. ${escapeHtml(s.name || s.username)} (${escapeHtml(s.designation || "Staff")})</div>
                      <div style="display:flex; justify-content:space-between;"><span>${isBn ? "বেতন:" : "Base:"} ${formatMoney(c.baseSalary)}</span><span>${isBn ? "কমিশন:" : "Comm:"} +${formatMoney(c.salesCommission)}</span></div>
                      <div style="display:flex; justify-content:space-between;"><span>${isBn ? "লোন:" : "Loan:"} ${formatMoney(c.totalLoanBalance)}</span><span style="font-weight:700;">${isBn ? "বকেয়া:" : "Due:"} ${formatMoney(c.remainingSalaryDue)}</span></div>
                    </div>
                  `).join("")}
                  <div style="border-top:1.5px dashed #000; padding-top:6px; margin-top:6px; font-weight:700;">
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "মোট মূল বেতন:" : "Total Base:"}</span><span>${formatMoney(sumBase)}</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "মোট কমিশন:" : "Total Comm:"}</span><span>+${formatMoney(sumComm)}</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "মোট লোন বকেয়া:" : "Total Loans:"}</span><span>${formatMoney(sumLoans)}</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "চলতি মাসের বকেয়া:" : "Total Net Due:"}</span><span>${formatMoney(sumNetDue)}</span></div>
                  </div>
                </div>
              `;
            }

            return `
              <div style="font-family:system-ui, -apple-system, sans-serif; padding:16px; color:#000; border:2px solid #000; border-radius:8px; font-variant-numeric:tabular-nums;">
                ${window.App.buildHrPrintHeaderHtml(
                  isBn ? `স্টাফ রোস্টার, সেলস টার্গেট ও কমিশন প্রতিবেদন (${month})` : `OFFICIAL STAFF ROSTER, TARGET & COMMISSION SHEET (${month})`,
                  `${isBn ? "মোট স্টাফ:" : "Total Staff:"} ${rows.length} ${isBn ? "জন" : ""} • ${isBn ? "প্রিন্ট তারিখ:" : "Printed:"} ${formatDateToYMD(new Date())}`,
                  showLogo
                )}
                <table style="width:100%; border-collapse:collapse; font-size:11.5px; margin-bottom:12px;">
                  <thead>
                    <tr style="background:#f3f4f6;">
                      <th style="border:1px solid #000; padding:6px; text-align:left;">#</th>
                      <th style="border:1px solid #000; padding:6px; text-align:left;">${isBn ? "স্টাফের নাম ও পদবী" : "Staff & Role"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:center;">${isBn ? "ডিউটি ও OT হার" : "Shift & OT"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "মূল বেতন" : "Base Salary"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "সেলস টার্গেট" : "Sales Target"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "অর্জিত বিক্রয়" : "Actual Sales"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "কমিশন" : "Commission"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "লোন ব্যালেন্স" : "Loan Bal."}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "নিট বকেয়া" : "Net Due"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${rows.map(({ s, c }, idx) => `
                      <tr>
                        <td style="border:1px solid #000; padding:6px; font-weight:700;">${idx + 1}</td>
                        <td style="border:1px solid #000; padding:6px;">
                          <div style="font-weight:700;">${escapeHtml(s.name || s.username)}</div>
                          <div style="font-size:10px; color:#333;">${escapeHtml(s.designation || "Staff")} ${s.phone ? `• ${escapeHtml(s.phone)}` : ""}</div>
                        </td>
                        <td style="border:1px solid #000; padding:6px; text-align:center; font-size:10.5px;">
                          <div>${escapeHtml(s.shiftStart || "09:00")}–${escapeHtml(s.shiftEnd || "21:00")}</div>
                          <div>OT: ${formatMoney(c.otRate)}/h</div>
                        </td>
                        <td style="border:1px solid #000; padding:6px; text-align:right; font-weight:700;">${formatMoney(c.baseSalary)}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:right;">${formatMoney(c.salesTarget)}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:right; font-weight:700;">${formatMoney(c.totalSalesAmount)} ${c.salesTarget > 0 ? `(${c.targetAchievementPct}%)` : ""}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:right; font-weight:700;">+${formatMoney(c.salesCommission)} (${c.commPct}%)</td>
                        <td style="border:1px solid #000; padding:6px; text-align:right; font-weight:700;">${formatMoney(c.totalLoanBalance)}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:right; font-weight:700;">${formatMoney(c.remainingSalaryDue)}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                  <tfoot>
                    <tr style="background:#f3f4f6; font-weight:700;">
                      <td colspan="3" style="border:1px solid #000; padding:7px 6px;">${isBn ? `সর্বমোট হিসাব (${rows.length} জন স্টাফ)` : `Grand Total (${rows.length} Staff)`}</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:right;">${formatMoney(sumBase)}</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:right;">${formatMoney(sumTarget)}</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:right;">${formatMoney(sumSales)}</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:right;">+${formatMoney(sumComm)}</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:right;">${formatMoney(sumLoans)}</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:right;">${formatMoney(sumNetDue)}</td>
                    </tr>
                  </tfoot>
                </table>
                <div style="border:1px dashed #000; padding:6px 10px; border-radius:6px; font-size:11.5px; background:#fafafa;">
                  <strong>🗣️ ${isBn ? "কথায় (মোট মাসিক মূল বেতন):" : "In Words (Total Base Salary):"}</strong> ${escapeHtml(window.App.formatPrintMoneyInWords(sumBase, isBn))}
                </div>
                ${showSig ? window.App.buildHrPrintSignatureFooterHtml(
                  isBn ? "প্রস্তুতকারীর স্বাক্ষর" : "Prepared By",
                  isBn ? "এইচআর / ম্যানেজার" : "HR / Manager",
                  isBn ? "মালিক / কর্তৃপক্ষের স্বাক্ষর" : "Authorized Signature"
                ) : ""}
              </div>
            `;
          }
        });
      };

      // 2. TAB 2 SUB-VIEW 1 PRINT: DAILY ATTENDANCE & IN-OUT REGISTER
      window.App.openDailyAttendanceSheetPrint = async function(dateStr) {
        const isBn = getIsBn();
        const attDate = dateStr || window.App.staffAttendanceDate || formatDateToYMD(new Date());
        const [users, attendanceList] = await Promise.all([dbGetAll("users"), dbGetAll("staffAttendance")]);
        const staffList = (users || []).filter(u => u && u.status !== "Deleted");
        const shopName = window.App?.settings?.shopName || "বিসমিল্লাহ জেনারেল অ্যান্ড ডিপার্টমেন্টাল স্টোর";
        const todayAttMap = {};
        (attendanceList || []).forEach(a => {
          if (a && a.date === attDate && a.staffId) todayAttMap[String(a.staffId)] = a;
        });

        let presCnt = 0, lateCnt = 0, halfCnt = 0, leaveCnt = 0, absCnt = 0, totalOt = 0;
        const rows = staffList.map(s => {
          const rec = todayAttMap[String(s.id)] || {};
          const st = rec.status || "Not Marked";
          if (st === "Present") presCnt++;
          else if (st === "Late") { presCnt++; lateCnt++; }
          else if (st === "Half-Day") halfCnt++;
          else if (st === "Leave") leaveCnt++;
          else if (st === "Absent" || st === "Unpaid Leave") absCnt++;
          const ot = parseFloat(rec.otHours) || 0;
          totalOt += ot;
          const in12 = formatHmTo12Hour(rec.inTime || s.shiftStart || "09:00");
          const out12 = formatHmTo12Hour(rec.outTime || s.shiftEnd || "21:00");
          const stBn = st === "Present" ? "উপস্থিত (P)" : st === "Late" ? "লেট (L)" : st === "Half-Day" ? "হাফ-ডে (H)" : st === "Leave" ? "ছুটি (LV)" : st === "Unpaid Leave" ? "বিনা বেতনে ছুটি" : st === "Absent" ? "অনুপস্থিত (A)" : "অচিহ্নিত (-)";
          return { s, st, stBn, in12, out12, ot };
        });

        window.App.openPrintPreviewModal({
          title: isBn ? `দৈনিক স্টাফ হাজিরা ও ইন-আউট শিট (${attDate})` : `Daily Staff Attendance Sheet (${attDate})`,
          docTitle: `Daily_Attendance_${attDate}`,
          defaultFormat: "a4",
          options: { showLogo: true, showFooter: true, showSignatures: true },
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const isThermal = format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58";
            const showLogo = opts.showLogo !== false;
            const showSig = opts.showFooter !== false && opts.showSignatures !== false;

            if (isThermal) {
              return `
                <div class="pos-receipt" style="font-family:'Courier New', monospace; font-size:11px; color:#000; padding:4px; font-variant-numeric:tabular-nums;">
                  <div style="text-align:center; border-bottom:1.5px dashed #000; padding-bottom:6px; margin-bottom:6px;">
                    <div style="font-size:14px; font-weight:700;">${escapeHtml(shopName)}</div>
                    <div style="font-weight:700; margin-top:3px;">${isBn ? `দৈনিক হাজিরা (${attDate})` : `DAILY ATTENDANCE (${attDate})`}</div>
                  </div>
                  ${rows.map((r, i) => `
                    <div style="border-bottom:1px dotted #000; padding:3px 0; display:flex; justify-content:space-between;">
                      <div>
                        <div style="font-weight:700;">${i + 1}. ${escapeHtml(r.s.name || r.s.username)}</div>
                        <div style="font-size:10px;">In:${r.in12} Out:${r.out12} ${r.ot > 0 ? `OT:${r.ot}h` : ""}</div>
                      </div>
                      <div style="font-weight:700;">${escapeHtml(isBn ? r.stBn : r.st)}</div>
                    </div>
                  `).join("")}
                  <div style="border-top:1.5px dashed #000; margin-top:6px; padding-top:4px; font-weight:700; font-size:10.5px;">
                    P:${presCnt} | L:${lateCnt} | H:${halfCnt} | LV:${leaveCnt} | A:${absCnt} | OT:${totalOt}h
                  </div>
                </div>
              `;
            }

            return `
              <div style="font-family:system-ui, -apple-system, sans-serif; padding:16px; color:#000; border:2px solid #000; border-radius:8px; font-variant-numeric:tabular-nums;">
                ${window.App.buildHrPrintHeaderHtml(
                  isBn ? `দৈনিক স্টাফ হাজিরা ও ইন-আউট রেজিস্টার (${attDate})` : `DAILY STAFF ATTENDANCE & IN-OUT REGISTER (${attDate})`,
                  `${isBn ? "উপস্থিত:" : "Present:"} ${presCnt} (${isBn ? "লেট:" : "Late:"} ${lateCnt}) • ${isBn ? "হাফ-ডে:" : "Half:"} ${halfCnt} • ${isBn ? "ছুটি:" : "Leave:"} ${leaveCnt} • ${isBn ? "অনুপস্থিত:" : "Absent:"} ${absCnt} • ${isBn ? "মোট OT:" : "Total OT:"} ${totalOt}h`,
                  showLogo
                )}
                <table style="width:100%; border-collapse:collapse; font-size:12px;">
                  <thead>
                    <tr style="background:#f3f4f6;">
                      <th style="border:1px solid #000; padding:6px; text-align:left;">#</th>
                      <th style="border:1px solid #000; padding:6px; text-align:left;">${isBn ? "স্টাফের নাম ও পদবী" : "Staff & Role"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:center;">${isBn ? "হাজিরা স্ট্যাটাস" : "Status"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:center;">${isBn ? "ইন-টাইম" : "In-Time"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:center;">${isBn ? "আউট-টাইম" : "Out-Time"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "ওভারটাইম" : "Overtime"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:center; width:110px;">${isBn ? "স্টাফের স্বাক্ষর" : "Signature"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${rows.map((r, i) => `
                      <tr>
                        <td style="border:1px solid #000; padding:6px; font-weight:700;">${i + 1}</td>
                        <td style="border:1px solid #000; padding:6px;">
                          <div style="font-weight:700;">${escapeHtml(r.s.name || r.s.username)}</div>
                          <div style="font-size:10px; color:#333;">${escapeHtml(r.s.designation || "Staff")}</div>
                        </td>
                        <td style="border:1px solid #000; padding:6px; text-align:center; font-weight:700;">${escapeHtml(isBn ? r.stBn : r.st)}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:center; font-weight:700;">${escapeHtml(r.in12)}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:center; font-weight:700;">${escapeHtml(r.out12)}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:right; font-weight:700;">${r.ot > 0 ? `${r.ot} ${isBn ? "ঘণ্টা" : "Hrs"}` : "-"}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:center;">....................</td>
                      </tr>
                    `).join("")}
                  </tbody>
                  <tfoot>
                    <tr style="background:#f3f4f6; font-weight:700;">
                      <td colspan="5" style="border:1px solid #000; padding:7px 6px;">
                        ${isBn ? `সর্বমোট (${rows.length} জন): উপস্থিত ${presCnt} • লেট ${lateCnt} • হাফ-ডে ${halfCnt} • ছুটি ${leaveCnt} • অনুপস্থিত ${absCnt}` : `Total (${rows.length}): P:${presCnt} • L:${lateCnt} • H:${halfCnt} • LV:${leaveCnt} • A:${absCnt}`}
                      </td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:right;">${totalOt} ${isBn ? "ঘণ্টা" : "Hrs"}</td>
                      <td style="border:1px solid #000; padding:7px 6px;"></td>
                    </tr>
                  </tfoot>
                </table>
                ${showSig ? window.App.buildHrPrintSignatureFooterHtml(
                  isBn ? "টাইমকিপার / সুপারভাইজার" : "Timekeeper / Supervisor",
                  isBn ? "এইচআর / ম্যানেজার" : "HR / Manager",
                  isBn ? "কর্তৃপক্ষের স্বাক্ষর" : "Authorized Signature"
                ) : ""}
              </div>
            `;
          }
        });
      };

      // 3. TAB 2 SUB-VIEW 2 PRINT: 1-TO-31 MONTHLY ATTENDANCE CALENDAR MATRIX (LANDSCAPE)
      window.App.openMonthlyAttendanceGridPrint = async function(monthStr) {
        const isBn = getIsBn();
        const month = monthStr || window.App.staffSalarySheetMonth || formatDateToYMD(new Date()).slice(0, 7);
        const [yStr, mStr] = month.split("-");
        const daysInMonth = new Date(parseInt(yStr, 10) || 2026, parseInt(mStr, 10) || 1, 0).getDate() || 30;
        const [users, attendanceList] = await Promise.all([dbGetAll("users"), dbGetAll("staffAttendance")]);
        const staffList = (users || []).filter(u => u && u.status !== "Deleted");
        const monthAttLookup = {};
        (attendanceList || []).forEach(a => {
          if (a && a.staffId && (a.date || "").startsWith(month)) {
            monthAttLookup[`${a.staffId}_${a.date}`] = a;
          }
        });

        window.App.openPrintPreviewModal({
          title: isBn ? `১–${daysInMonth} মাসিক ক্যালেন্ডার হাজিরা গ্রিড (${month})` : `1–${daysInMonth} Monthly Attendance Grid (${month})`,
          docTitle: `Monthly_Attendance_Grid_${month}`,
          defaultFormat: "a4",
          defaultOrientation: "landscape",
          options: { showLogo: true, showFooter: true, showSignatures: true },
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const isThermal = format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58";
            if (isThermal) {
              return `<div style="font-family:monospace; font-size:11px; padding:6px; text-align:center;">${isBn ? "১–৩১ তারিখের পূর্ণাঙ্গ গ্রিডের জন্য A4 বা Legal (Landscape) পেপার নির্বাচন করুন।" : "Please select A4 or Legal (Landscape) for the 1–31 grid."}</div>`;
            }
            const showLogo = opts.showLogo !== false;
            const showSig = opts.showFooter !== false && opts.showSignatures !== false;

            let grandP = 0, grandL = 0, grandH = 0, grandLV = 0, grandA = 0, grandOt = 0;

            const rowsHtml = staffList.map((s, idx) => {
              let pCnt = 0, lCnt = 0, hCnt = 0, lvCnt = 0, aCnt = 0, otSum = 0;
              const dayCells = Array.from({ length: daysInMonth }, (_, dIdx) => {
                const dNum = String(dIdx + 1).padStart(2, "0");
                const ymd = `${month}-${dNum}`;
                const rec = monthAttLookup[`${s.id}_${ymd}`];
                const st = rec?.status || "";
                otSum += (parseFloat(rec?.otHours) || 0);
                let code = "·";
                if (st === "Present") { code = "P"; pCnt++; }
                else if (st === "Late") { code = "L"; pCnt++; lCnt++; }
                else if (st === "Half-Day") { code = "H"; hCnt++; }
                else if (st === "Leave") { code = "LV"; lvCnt++; }
                else if (st === "Absent" || st === "Unpaid Leave") { code = "A"; aCnt++; }
                return `<td style="border:1px solid #000; padding:3px 1px; text-align:center; font-weight:700; font-size:9.5px;">${code}</td>`;
              }).join("");

              grandP += pCnt; grandL += lCnt; grandH += hCnt; grandLV += lvCnt; grandA += aCnt; grandOt += otSum;

              return `
                <tr>
                  <td style="border:1px solid #000; padding:4px 5px; font-weight:700; white-space:nowrap;">${idx + 1}. ${escapeHtml(s.name || s.username)}</td>
                  ${dayCells}
                  <td style="border:1px solid #000; padding:3px 4px; text-align:center; font-weight:700;">${pCnt}</td>
                  <td style="border:1px solid #000; padding:3px 4px; text-align:center; font-weight:700;">${lCnt}</td>
                  <td style="border:1px solid #000; padding:3px 4px; text-align:center; font-weight:700;">${hCnt}</td>
                  <td style="border:1px solid #000; padding:3px 4px; text-align:center; font-weight:700;">${lvCnt}</td>
                  <td style="border:1px solid #000; padding:3px 4px; text-align:center; font-weight:700;">${aCnt}</td>
                  <td style="border:1px solid #000; padding:3px 4px; text-align:right; font-weight:700;">${otSum > 0 ? otSum : "-"}</td>
                </tr>
              `;
            }).join("");

            return `
              <div style="font-family:system-ui, -apple-system, sans-serif; padding:12px; color:#000; border:2px solid #000; border-radius:8px; font-variant-numeric:tabular-nums;">
                ${window.App.buildHrPrintHeaderHtml(
                  isBn ? `মাসিক ১–${daysInMonth} তারিখ ক্যালেন্ডার হাজিরা ম্যাট্রিক্স (${month})` : `MONTHLY 1–${daysInMonth} ATTENDANCE CALENDAR MATRIX (${month})`,
                  isBn ? "সংকেত: P = উপস্থিত • L = লেট • H = হাফ-ডে • LV = ছুটি • A = অনুপস্থিত" : "Legend: P = Present • L = Late • H = Half-Day • LV = Leave • A = Absent",
                  showLogo
                )}
                <table style="width:100%; border-collapse:collapse; font-size:10px;">
                  <thead>
                    <tr style="background:#f3f4f6;">
                      <th style="border:1px solid #000; padding:4px 5px; text-align:left; min-width:115px;">${isBn ? "স্টাফের নাম" : "Staff Name"}</th>
                      ${Array.from({ length: daysInMonth }, (_, i) => `<th style="border:1px solid #000; padding:3px 1px; text-align:center; min-width:17px;">${i + 1}</th>`).join("")}
                      <th style="border:1px solid #000; padding:3px 4px; text-align:center;">P</th>
                      <th style="border:1px solid #000; padding:3px 4px; text-align:center;">L</th>
                      <th style="border:1px solid #000; padding:3px 4px; text-align:center;">H</th>
                      <th style="border:1px solid #000; padding:3px 4px; text-align:center;">LV</th>
                      <th style="border:1px solid #000; padding:3px 4px; text-align:center;">A</th>
                      <th style="border:1px solid #000; padding:3px 4px; text-align:right;">OT(h)</th>
                    </tr>
                  </thead>
                  <tbody>${rowsHtml}</tbody>
                  <tfoot>
                    <tr style="background:#f3f4f6; font-weight:700;">
                      <td colspan="${daysInMonth + 1}" style="border:1px solid #000; padding:5px 6px; text-align:right;">${isBn ? "সর্বমোট হাজিরা ও ওভারটাইম:" : "Grand Total:"}</td>
                      <td style="border:1px solid #000; padding:4px; text-align:center;">${grandP}</td>
                      <td style="border:1px solid #000; padding:4px; text-align:center;">${grandL}</td>
                      <td style="border:1px solid #000; padding:4px; text-align:center;">${grandH}</td>
                      <td style="border:1px solid #000; padding:4px; text-align:center;">${grandLV}</td>
                      <td style="border:1px solid #000; padding:4px; text-align:center;">${grandA}</td>
                      <td style="border:1px solid #000; padding:4px; text-align:right;">${grandOt}h</td>
                    </tr>
                  </tfoot>
                </table>
                ${showSig ? window.App.buildHrPrintSignatureFooterHtml(
                  isBn ? "টাইমকিপার / প্রস্তুতকারী" : "Prepared By",
                  isBn ? "এইচআর / ম্যানেজার" : "HR / Manager",
                  isBn ? "কর্তৃপক্ষের স্বাক্ষর" : "Authorized Signature"
                ) : ""}
              </div>
            `;
          }
        });
      };

      // 4. TAB 2 SUB-VIEW 3 PRINT: SINGLE STAFF MONTHLY JOB CARD & IN/OUT TIMESHEET
      window.App.openStaffJobCardPrintPreview = async function(staffId, monthStr) {
        const isBn = getIsBn();
        const [staff, attendanceList, payrollList, loansList, leavesList, salesList, invoicesList] = await Promise.all([
          dbGet("users", staffId),
          dbGetAll("staffAttendance"),
          dbGetAll("staffPayroll"),
          dbGetAll("staffLoans"),
          dbGetAll("staffLeaves"),
          dbGetAll("sales"),
          dbGetAll("invoices")
        ]);
        if (!staff) return;
        const month = monthStr || formatDateToYMD(new Date()).slice(0, 7);
        const c = window.App.computeStaffMonthlyPayrollSummary(staff, month, attendanceList, payrollList, loansList, leavesList, [...(salesList || []), ...(invoicesList || [])]);
        const shopName = window.App.settings?.shopName || "বিসমিল্লাহ জেনারেল অ্যান্ড ডিপার্টমেন্টাল স্টোর";
        const shopAddr = window.App.settings?.shopAddress || "";

        window.App.openPrintPreviewModal({
          title: isBn ? `একক স্টাফ মাসিক জব কার্ড ও টাইমশিট — ${staff.name || staff.username} (${month})` : `Staff Monthly Job Card — ${staff.name || staff.username} (${month})`,
          docTitle: `Staff_JobCard_${staff.id}_${month}`,
          defaultFormat: "a4",
          options: { showLogo: true, showCustomer: true, showFooter: true, showSignatures: true, showWatermark: true },
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const ts = window.App.computeSingleStaffFullMonthTimesheet(staff, month, attendanceList, isBn);
            const wordsStr = window.App.formatPrintMoneyInWords(c.netPayable, isBn);
            const isThermal = format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58";
            const showLogo = opts.showLogo !== false;
            const showStaff = opts.showCustomer !== false;
            const showSig = opts.showFooter !== false && opts.showSignatures !== false;

            if (isThermal) {
              return `
                <div class="pos-receipt" style="font-family:'Courier New', monospace; font-size:11px; color:#000; padding:4px; font-variant-numeric:tabular-nums;">
                  <div style="text-align:center; border-bottom:1.5px dashed #000; padding-bottom:6px; margin-bottom:6px;">
                    <div style="font-size:14px; font-weight:700;">${escapeHtml(shopName)}</div>
                    ${shopAddr ? `<div style="font-size:10px;">${escapeHtml(shopAddr)}</div>` : ""}
                    <div style="font-weight:700; margin-top:3px; border:1px solid #000; padding:2px 5px; display:inline-block;">
                      ${isBn ? `স্টাফ জব কার্ড (${month})` : `STAFF JOB CARD (${month})`}
                    </div>
                  </div>
                  ${showStaff ? `
                    <div class="receipt-customer-box" style="margin-bottom:6px; line-height:1.4;">
                      <div><strong>${isBn ? "স্টাফ:" : "Staff:"}</strong> ${escapeHtml(staff.name || staff.username)} (${escapeHtml(staff.designation || "Staff")})</div>
                      <div><strong>${isBn ? "ডিউটি:" : "Shift:"}</strong> ${escapeHtml(ts.shiftStart12h)} – ${escapeHtml(ts.shiftEnd12h)}</div>
                      <div><strong>${isBn ? "হাজিরা:" : "Att:"}</strong> P:${ts.presentDays} L:${ts.lateDays} H:${ts.halfDays} LV:${ts.leaveDays} A:${ts.absentDays + ts.unpaidLeaveDays}</div>
                      <div><strong>${isBn ? "মোট কাজ:" : "Worked:"}</strong> ${escapeHtml(ts.totalWorkedLabel)} | <strong>OT:</strong> ${ts.totalOtHours}h</div>
                    </div>
                  ` : ""}
                  <div style="border-top:1px dashed #000; border-bottom:1px dashed #000; padding:5px 0; margin:5px 0;">
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "মূল বেতন:" : "Base Salary:"}</span><span>${formatMoney(c.baseSalary)}</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "+ OT, কমিশন ও বোনাস:" : "+ OT, Comm & Bonus:"}</span><span>+${formatMoney(c.otPay + c.salesCommission + (c.targetBonus || 0))}</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "− মোট কর্তন/অগ্রিম:" : "− Deductions:"}</span><span>−${formatMoney(c.totalAutoDeductions)}</span></div>
                    <div style="display:flex; justify-content:space-between; font-weight:700; border-top:1px dotted #000; margin-top:3px; padding-top:3px;"><span>${isBn ? "নিট প্রদেয়:" : "Net Payable:"}</span><span>${formatMoney(c.netPayable)}</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "পরিশোধিত / বকেয়া:" : "Paid / Due:"}</span><span>${formatMoney(c.totalPaidThisMonth)} / ${formatMoney(c.remainingSalaryDue)}</span></div>
                  </div>
                  ${showSig ? `
                    <div class="receipt-footer-sig" style="display:flex; justify-content:space-between; margin-top:22px; font-size:10px;">
                      <span style="border-top:1px dashed #000; padding-top:2px;">${isBn ? "স্টাফের স্বাক্ষর" : "Staff Sig."}</span>
                      <span style="border-top:1px dashed #000; padding-top:2px;">${isBn ? "কর্তৃপক্ষ" : "Authorized"}</span>
                    </div>
                  ` : ""}
                </div>
              `;
            }

            return `
              <div style="font-family:system-ui, -apple-system, sans-serif; padding:14px; color:#000; border:2px solid #000; border-radius:8px; font-variant-numeric:tabular-nums;">
                ${window.App.buildHrPrintHeaderHtml(
                  isBn ? `একক স্টাফ মাসিক হাজিরা, ইন-আউট টাইমশিট ও বেতন জব কার্ড (${month})` : `SINGLE STAFF MONTHLY ATTENDANCE & PAYROLL JOB CARD (${month})`,
                  `${isBn ? "স্টাফ আইডি:" : "Staff ID:"} #${escapeHtml(staff.id)} • ${isBn ? "নির্ধারিত ডিউটি:" : "Shift:"} ${escapeHtml(ts.shiftStart12h)} – ${escapeHtml(ts.shiftEnd12h)}`,
                  showLogo
                )}
                ${showStaff ? `
                  <div class="receipt-customer-box" style="display:flex; justify-content:space-between; font-size:11.5px; margin-bottom:10px; gap:10px; flex-wrap:wrap; background:#f8fafc; padding:8px 12px; border:1px solid #000; border-radius:6px;">
                    <div>
                      <div><strong>${isBn ? "স্টাফের নাম:" : "Staff Name:"}</strong> ${escapeHtml(staff.name || staff.username)} (${escapeHtml(staff.designation || "Staff")})</div>
                      <div><strong>${isBn ? "মোবাইল:" : "Phone:"}</strong> ${escapeHtml(staff.phone || "-")} | <strong>${isBn ? "মোট কাজের সময়:" : "Total Worked:"}</strong> ${escapeHtml(ts.totalWorkedLabel)}</div>
                      <div><strong>${isBn ? "হাজিরা সামারি:" : "Attendance:"}</strong> ${isBn ? "উপস্থিত:" : "P:"} <strong>${ts.presentDays}</strong> (${isBn ? "লেট:" : "L:"} ${ts.lateDays}) | ${isBn ? "হাফ-ডে:" : "H:"} <strong>${ts.halfDays}</strong> | ${isBn ? "ছুটি:" : "LV:"} <strong>${ts.leaveDays}</strong> | ${isBn ? "অনুপস্থিত:" : "A:"} <strong>${ts.absentDays + ts.unpaidLeaveDays}</strong></div>
                    </div>
                    <div style="text-align:right;">
                      <div><strong>${isBn ? "মূল বেতন:" : "Base Salary:"}</strong> ${formatMoney(c.baseSalary)} | <strong>OT (${ts.totalOtHours}h):</strong> +${formatMoney(c.otPay)}</div>
                      <div><strong>${isBn ? "কমিশন ও বোনাস:" : "Comm & Bonus:"}</strong> +${formatMoney(c.salesCommission + (c.targetBonus || 0))} | <strong>${isBn ? "কর্তন/অগ্রিম:" : "Deductions:"}</strong> −${formatMoney(c.totalAutoDeductions)}</div>
                      <div><strong>${isBn ? "নিট প্রদেয়:" : "Net Payable:"}</strong> <strong>${formatMoney(c.netPayable)}</strong> (${isBn ? "পরিশোধিত:" : "Paid:"} ${formatMoney(c.totalPaidThisMonth)} | ${isBn ? "বকেয়া:" : "Due:"} <strong>${formatMoney(c.remainingSalaryDue)}</strong>)</div>
                    </div>
                  </div>
                ` : ""}
                <table style="width:100%; border-collapse:collapse; font-size:10.5px;">
                  <thead>
                    <tr style="border-top:2px solid #000; border-bottom:2px solid #000; text-align:left; background:#f3f4f6;">
                      <th style="border:1px solid #000; padding:4px 6px;">${isBn ? "তারিখ ও বার" : "Date & Day"}</th>
                      <th style="border:1px solid #000; padding:4px 6px;">${isBn ? "হাজিরা স্ট্যাটাস" : "Status"}</th>
                      <th style="border:1px solid #000; padding:4px 6px; text-align:center;">${isBn ? "কখন ঢুকছে (In)" : "In-Time"}</th>
                      <th style="border:1px solid #000; padding:4px 6px; text-align:center;">${isBn ? "কখন বের হয়েছে (Out)" : "Out-Time"}</th>
                      <th style="border:1px solid #000; padding:4px 6px; text-align:center;">${isBn ? "লেট / আর্লি আউট" : "Late / Early"}</th>
                      <th style="border:1px solid #000; padding:4px 6px; text-align:center;">${isBn ? "মোট কাজের ঘণ্টা" : "Worked Hrs"}</th>
                      <th style="border:1px solid #000; padding:4px 6px; text-align:right;">${isBn ? "ওভারটাইম" : "OT"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${ts.rows.map(r => `
                      <tr>
                        <td style="border:1px solid #d1d5db; padding:3px 6px; font-weight:700;">${escapeHtml(r.ymd)} (${escapeHtml(r.dayName)})</td>
                        <td style="border:1px solid #d1d5db; padding:3px 6px; font-weight:700;">${escapeHtml(r.stPrintLabel)}</td>
                        <td style="border:1px solid #d1d5db; padding:3px 6px; text-align:center; font-weight:700;">${escapeHtml(r.in12h)}</td>
                        <td style="border:1px solid #d1d5db; padding:3px 6px; text-align:center; font-weight:700;">${escapeHtml(r.out12h)}</td>
                        <td style="border:1px solid #d1d5db; padding:3px 6px; text-align:center;">${escapeHtml(r.timingNoteText)}</td>
                        <td style="border:1px solid #d1d5db; padding:3px 6px; text-align:center; font-weight:700;">${escapeHtml(r.workedLabel)}</td>
                        <td style="border:1px solid #d1d5db; padding:3px 6px; text-align:right; font-weight:700;">${r.otHours > 0 ? `${r.otHours} ${isBn ? "ঘণ্টা" : "h"}` : "-"}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                  <tfoot>
                    <tr style="border-top:2px solid #000; font-weight:700; background:#f3f4f6;">
                      <td colspan="4" style="border:1px solid #000; padding:5px 6px;">${isBn ? `মাসিক সর্বমোট হিসাব (${ts.daysInMonth} দিন)` : `Monthly Grand Total (${ts.daysInMonth} Days)`}</td>
                      <td style="border:1px solid #000; padding:5px 6px; text-align:center;">${isBn ? "লেট:" : "Late:"} ${escapeHtml(ts.totalLateLabel)}</td>
                      <td style="border:1px solid #000; padding:5px 6px; text-align:center;">${escapeHtml(ts.totalWorkedLabel)}</td>
                      <td style="border:1px solid #000; padding:5px 6px; text-align:right;">${ts.totalOtHours} ${isBn ? "ঘণ্টা" : "h"}</td>
                    </tr>
                  </tfoot>
                </table>
                <div style="border:1px dashed #000; padding:5px 10px; border-radius:6px; font-size:11px; margin-top:8px; background:#fafafa;">
                  <strong>🗣️ ${isBn ? "কথায় (নিট প্রদেয় বেতন):" : "In Words (Net Payable):"}</strong> ${escapeHtml(wordsStr)}
                </div>
                ${showSig ? window.App.buildHrPrintSignatureFooterHtml(
                  isBn ? "স্টাফের স্বাক্ষর" : "Staff Signature",
                  isBn ? "এইচআর / ম্যানেজার" : "HR / Manager",
                  isBn ? "কর্তৃপক্ষের স্বাক্ষর" : "Authorized Signature"
                ) : ""}
              </div>
            `;
          }
        });
      };

      // 5. TAB 2 ALL-STAFF MONTHLY ATTENDANCE SUMMARY PRINT
      window.App.openMonthlyAttendanceReportPrint = async function(monthStr) {
        const isBn = getIsBn();
        const month = monthStr || window.App.staffSalarySheetMonth || formatDateToYMD(new Date()).slice(0, 7);
        const [users, attendanceList] = await Promise.all([dbGetAll("users"), dbGetAll("staffAttendance")]);
        const staffList = (users || []).filter(u => u && u.status !== "Deleted");
        const shopName = window.App.settings?.shopName || "বিসমিল্লাহ জেনারেল অ্যান্ড ডিপার্টমেন্টাল স্টোর";

        let sumPres = 0, sumLate = 0, sumHalf = 0, sumLv = 0, sumAbs = 0, sumOt = 0;
        const rows = staffList.map(s => {
          const mAtt = (attendanceList || []).filter(a => String(a.staffId) === String(s.id) && (a.date || "").startsWith(month));
          const pres = mAtt.filter(a => a.status === "Present" || a.status === "Late").length;
          const late = mAtt.filter(a => a.status === "Late").length;
          const half = mAtt.filter(a => a.status === "Half-Day").length;
          const lv = mAtt.filter(a => a.status === "Leave").length;
          const abs = mAtt.filter(a => a.status === "Absent" || a.status === "Unpaid Leave").length;
          const ot = mAtt.reduce((sum, a) => sum + (parseFloat(a.otHours) || 0), 0);
          sumPres += pres; sumLate += late; sumHalf += half; sumLv += lv; sumAbs += abs; sumOt += ot;
          return { s, pres, late, half, lv, abs, ot };
        });

        window.App.openPrintPreviewModal({
          title: isBn ? `মাসিক হাজিরা সামারি রিপোর্ট (${month})` : `Monthly Attendance Summary (${month})`,
          docTitle: `Monthly_Attendance_${month}`,
          defaultFormat: "a4",
          options: { showLogo: true, showFooter: true, showSignatures: true },
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const isThermal = format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58";
            const showLogo = opts.showLogo !== false;
            const showSig = opts.showFooter !== false && opts.showSignatures !== false;

            if (isThermal) {
              return `
                <div class="pos-receipt" style="font-family:'Courier New', monospace; font-size:11px; color:#000; padding:4px; font-variant-numeric:tabular-nums;">
                  <div style="text-align:center; border-bottom:1.5px dashed #000; padding-bottom:6px; margin-bottom:6px;">
                    <div style="font-size:14px; font-weight:700;">${escapeHtml(shopName)}</div>
                    <div style="font-weight:700; margin-top:3px;">${isBn ? `মাসিক হাজিরা সামারি (${month})` : `MONTHLY ATTENDANCE (${month})`}</div>
                  </div>
                  ${rows.map((r, i) => `
                    <div style="border-bottom:1px dotted #000; padding:3px 0;">
                      <div style="font-weight:700;">${i + 1}. ${escapeHtml(r.s.name || r.s.username)}</div>
                      <div style="font-size:10px;">P:${r.pres} L:${r.late} H:${r.half} LV:${r.lv} A:${r.abs} | OT:${r.ot}h</div>
                    </div>
                  `).join("")}
                  <div style="border-top:1.5px dashed #000; margin-top:6px; padding-top:4px; font-weight:700;">
                    Total P:${sumPres} L:${sumLate} H:${sumHalf} LV:${sumLv} A:${sumAbs} | OT:${sumOt}h
                  </div>
                </div>
              `;
            }

            return `
              <div style="font-family:system-ui, -apple-system, sans-serif; padding:16px; color:#000; border:2px solid #000; border-radius:8px; font-variant-numeric:tabular-nums;">
                ${window.App.buildHrPrintHeaderHtml(
                  isBn ? `মাসিক স্টাফ হাজিরা ও ওভারটাইম সামারি রিপোর্ট (${month})` : `MONTHLY STAFF ATTENDANCE & OVERTIME SUMMARY (${month})`,
                  `${isBn ? "মোট স্টাফ:" : "Total Staff:"} ${rows.length} ${isBn ? "জন" : ""} • ${isBn ? "সর্বমোট ওভারটাইম:" : "Total OT:"} ${sumOt} ${isBn ? "ঘণ্টা" : "Hrs"}`,
                  showLogo
                )}
                <table style="width:100%; border-collapse:collapse; font-size:12px;">
                  <thead>
                    <tr style="background:#f3f4f6;">
                      <th style="border:1px solid #000; padding:6px; text-align:left;">#</th>
                      <th style="border:1px solid #000; padding:6px; text-align:left;">${isBn ? "স্টাফের নাম ও পদবী" : "Staff Name & Role"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:center;">${isBn ? "উপস্থিত (P)" : "Present"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:center;">${isBn ? "লেট (L)" : "Late"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:center;">${isBn ? "হাফ-ডে (H)" : "Half-Day"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:center;">${isBn ? "ছুটি (LV)" : "Leave"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:center;">${isBn ? "অনুপস্থিত (A)" : "Absent"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "মোট ওভারটাইম" : "Total OT"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${rows.map((r, i) => `
                      <tr>
                        <td style="border:1px solid #000; padding:6px; font-weight:700;">${i + 1}</td>
                        <td style="border:1px solid #000; padding:6px;">
                          <div style="font-weight:700;">${escapeHtml(r.s.name || r.s.username)}</div>
                          <div style="font-size:10px; color:#333;">${escapeHtml(r.s.designation || "Staff")}</div>
                        </td>
                        <td style="border:1px solid #000; padding:6px; text-align:center; font-weight:700;">${r.pres}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:center;">${r.late}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:center;">${r.half}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:center;">${r.lv}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:center; font-weight:700;">${r.abs}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:right; font-weight:700;">${r.ot} ${isBn ? "ঘণ্টা" : "h"}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                  <tfoot>
                    <tr style="background:#f3f4f6; font-weight:700;">
                      <td colspan="2" style="border:1px solid #000; padding:7px 6px;">${isBn ? `সর্বমোট হিসাব (${rows.length} জন স্টাফ)` : `Grand Total (${rows.length} Staff)`}</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:center;">${sumPres}</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:center;">${sumLate}</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:center;">${sumHalf}</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:center;">${sumLv}</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:center;">${sumAbs}</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:right;">${sumOt} ${isBn ? "ঘণ্টা" : "h"}</td>
                    </tr>
                  </tfoot>
                </table>
                ${showSig ? window.App.buildHrPrintSignatureFooterHtml(
                  isBn ? "প্রস্তুতকারীর স্বাক্ষর" : "Prepared By",
                  isBn ? "এইচআর / ম্যানেজার" : "HR / Manager",
                  isBn ? "কর্তৃপক্ষের স্বাক্ষর" : "Authorized Signature"
                ) : ""}
              </div>
            `;
          }
        });
      };

      // 6. TAB 3 PRINT: FULL MONTHLY SALARY SHEET WITH GRAND TOTALS & AMOUNT IN WORDS
      window.App.openFullSalarySheetPrintPreview = async function(monthStr) {
        const isBn = getIsBn();
        const month = monthStr || window.App.staffSalarySheetMonth || formatDateToYMD(new Date()).slice(0, 7);
        const [users, attendanceList, payrollList, loansList, leavesList, salesList, invoicesList] = await Promise.all([
          dbGetAll("users"),
          dbGetAll("staffAttendance"),
          dbGetAll("staffPayroll"),
          dbGetAll("staffLoans"),
          dbGetAll("staffLeaves"),
          dbGetAll("sales"),
          dbGetAll("invoices")
        ]);
        const mergedSalesList = [...(salesList || []), ...(invoicesList || [])];
        const staffList = (users || []).filter(u => u && u.status !== "Deleted");
        const shopName = window.App.settings?.shopName || "বিসমিল্লাহ জেনারেল অ্যান্ড ডিপার্টমেন্টাল স্টোর";

        let sumBase = 0, sumAdd = 0, sumAttDed = 0, sumAdvLoan = 0, sumNet = 0, sumPaid = 0, sumDue = 0;
        const rows = staffList.map(s => {
          const c = window.App.computeStaffMonthlyPayrollSummary(s, month, attendanceList, payrollList, loansList, leavesList, mergedSalesList);
          sumBase += c.baseSalary;
          sumAdd += (c.otPay + c.salesCommission + (c.targetBonus || 0));
          sumAttDed += c.attendanceDeduction;
          sumAdvLoan += (c.advanceTaken + c.suggestedLoanEmi);
          sumNet += c.netPayable;
          sumPaid += c.salaryAlreadyPaid;
          sumDue += c.remainingSalaryDue;
          return { s, c };
        });

        window.App.openPrintPreviewModal({
          title: isBn ? `মাসিক বেতন শিট (${month})` : `Monthly Salary Sheet (${month})`,
          docTitle: `Salary_Sheet_${month}`,
          defaultFormat: "a4",
          options: { showLogo: true, showFooter: true, showSignatures: true, showWatermark: true },
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const wordsStr = window.App.formatPrintMoneyInWords(sumNet, isBn);
            const isThermal = format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58";
            const showLogo = opts.showLogo !== false;
            const showSig = opts.showFooter !== false && opts.showSignatures !== false;

            if (isThermal) {
              return `
                <div class="pos-receipt" style="font-family:'Courier New', monospace; font-size:11px; color:#000; padding:4px; font-variant-numeric:tabular-nums;">
                  <div style="text-align:center; border-bottom:1.5px dashed #000; padding-bottom:6px; margin-bottom:6px;">
                    <div style="font-size:14px; font-weight:700;">${escapeHtml(shopName)}</div>
                    <div style="font-weight:700; margin-top:3px;">${isBn ? `মাসিক বেতন শিট (${month})` : `SALARY SHEET (${month})`}</div>
                  </div>
                  ${rows.map(({ s, c }, idx) => `
                    <div style="border-bottom:1px dotted #000; padding:4px 0;">
                      <div style="font-weight:700;">${idx + 1}. ${escapeHtml(s.name || s.username)}</div>
                      <div style="display:flex; justify-content:space-between;"><span>Base:${formatMoney(c.baseSalary)}</span><span>+OT/C:${formatMoney(c.otPay + c.salesCommission + (c.targetBonus || 0))}</span></div>
                      <div style="display:flex; justify-content:space-between;"><span>−Ded:${formatMoney(c.totalAutoDeductions)}</span><span style="font-weight:700;">Net:${formatMoney(c.netPayable)}</span></div>
                      <div style="display:flex; justify-content:space-between; font-size:10px;"><span>Paid:${formatMoney(c.salaryAlreadyPaid)}</span><span>Due:${formatMoney(c.remainingSalaryDue)}</span></div>
                    </div>
                  `).join("")}
                  <div style="border-top:1.5px dashed #000; padding-top:6px; margin-top:6px; font-weight:700;">
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "সর্বমোট নিট প্রদেয়:" : "Total Net:"}</span><span>${formatMoney(sumNet)}</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "মোট পরিশোধিত:" : "Total Paid:"}</span><span>${formatMoney(sumPaid)}</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "মোট বকেয়া:" : "Total Due:"}</span><span>${formatMoney(sumDue)}</span></div>
                  </div>
                </div>
              `;
            }

            return `
              <div style="font-family:system-ui, -apple-system, sans-serif; padding:16px; color:#000; border:2px solid #000; border-radius:8px; font-variant-numeric:tabular-nums;">
                ${window.App.buildHrPrintHeaderHtml(
                  isBn ? `অফিশিয়াল মাসিক স্টাফ বেতন শিট (${month})` : `OFFICIAL MONTHLY STAFF SALARY SHEET (${month})`,
                  `${isBn ? "মোট স্টাফ:" : "Total Staff:"} ${rows.length} ${isBn ? "জন" : ""} • ${isBn ? "নিট প্রদেয়:" : "Total Net:"} ${formatMoney(sumNet)} • ${isBn ? "বকেয়া:" : "Remaining Due:"} ${formatMoney(sumDue)}`,
                  showLogo
                )}
                <table style="width:100%; border-collapse:collapse; font-size:11px; margin-bottom:10px;">
                  <thead>
                    <tr style="background:#f3f4f6;">
                      <th style="border:1px solid #000; padding:6px 5px; text-align:left;">#</th>
                      <th style="border:1px solid #000; padding:6px 5px; text-align:left;">${isBn ? "স্টাফ ও পদবী" : "Staff & Role"}</th>
                      <th style="border:1px solid #000; padding:6px 5px; text-align:center;">${isBn ? "হাজিরা (P/L/A)" : "Att. (P/L/A)"}</th>
                      <th style="border:1px solid #000; padding:6px 5px; text-align:right;">${isBn ? "মূল বেতন" : "Base"}</th>
                      <th style="border:1px solid #000; padding:6px 5px; text-align:right;">${isBn ? "+ OT, কমিশন ও বোনাস" : "+ OT, Comm & Bonus"}</th>
                      <th style="border:1px solid #000; padding:6px 5px; text-align:right;">${isBn ? "− হাজিরা কর্তন" : "− Att. Ded"}</th>
                      <th style="border:1px solid #000; padding:6px 5px; text-align:right;">${isBn ? "− অগ্রিম ও লোন" : "− Adv & Loan"}</th>
                      <th style="border:1px solid #000; padding:6px 5px; text-align:right;">${isBn ? "নিট প্রদেয়" : "Net Payable"}</th>
                      <th style="border:1px solid #000; padding:6px 5px; text-align:right;">${isBn ? "পরিশোধ / বকেয়া" : "Paid / Due"}</th>
                      <th style="border:1px solid #000; padding:6px 5px; text-align:center; width:85px;">${isBn ? "স্বাক্ষর" : "Signature"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${rows.map(({ s, c }, idx) => `
                      <tr>
                        <td style="border:1px solid #000; padding:6px 5px; font-weight:700;">${idx + 1}</td>
                        <td style="border:1px solid #000; padding:6px 5px;">
                          <div style="font-weight:700;">${escapeHtml(s.name || s.username)}</div>
                          <div style="font-size:9.5px; color:#333;">${escapeHtml(s.designation || "Staff")}</div>
                        </td>
                        <td style="border:1px solid #000; padding:6px 5px; text-align:center; font-size:10px; font-weight:700;">
                          P:${c.presentDays} L:${c.lateDays} A:${c.absentDays + c.unpaidLeaveDays}
                          ${c.totalOtHours > 0 ? `<div>OT:${c.totalOtHours}h</div>` : ""}
                        </td>
                        <td style="border:1px solid #000; padding:6px 5px; text-align:right; font-weight:700;">${formatMoney(c.baseSalary)}</td>
                        <td style="border:1px solid #000; padding:6px 5px; text-align:right;">+${formatMoney(c.otPay + c.salesCommission + (c.targetBonus || 0))}</td>
                        <td style="border:1px solid #000; padding:6px 5px; text-align:right;">−${formatMoney(c.attendanceDeduction)}</td>
                        <td style="border:1px solid #000; padding:6px 5px; text-align:right;">−${formatMoney(c.advanceTaken + c.suggestedLoanEmi)}</td>
                        <td style="border:1px solid #000; padding:6px 5px; text-align:right; font-weight:700;">${formatMoney(c.netPayable)}</td>
                        <td style="border:1px solid #000; padding:6px 5px; text-align:right; font-size:10px;">
                          <div><strong>${isBn ? "বকেয়া:" : "Due:"} ${formatMoney(c.remainingSalaryDue)}</strong></div>
                          <div>${isBn ? "দেওয়া:" : "Paid:"} ${formatMoney(c.salaryAlreadyPaid)}</div>
                        </td>
                        <td style="border:1px solid #000; padding:6px 5px; text-align:center;">................</td>
                      </tr>
                    `).join("")}
                  </tbody>
                  <tfoot>
                    <tr style="background:#f3f4f6; font-weight:700;">
                      <td colspan="3" style="border:1px solid #000; padding:7px 5px;">${isBn ? `সর্বমোট হিসাব (${rows.length} জন স্টাফ)` : `Grand Total (${rows.length} Staff)`}</td>
                      <td style="border:1px solid #000; padding:7px 5px; text-align:right;">${formatMoney(sumBase)}</td>
                      <td style="border:1px solid #000; padding:7px 5px; text-align:right;">+${formatMoney(sumAdd)}</td>
                      <td style="border:1px solid #000; padding:7px 5px; text-align:right;">−${formatMoney(sumAttDed)}</td>
                      <td style="border:1px solid #000; padding:7px 5px; text-align:right;">−${formatMoney(sumAdvLoan)}</td>
                      <td style="border:1px solid #000; padding:7px 5px; text-align:right;">${formatMoney(sumNet)}</td>
                      <td style="border:1px solid #000; padding:7px 5px; text-align:right; font-size:10px;">
                        <div>${isBn ? "বকেয়া:" : "Due:"} ${formatMoney(sumDue)}</div>
                        <div>${isBn ? "দেওয়া:" : "Paid:"} ${formatMoney(sumPaid)}</div>
                      </td>
                      <td style="border:1px solid #000; padding:7px 5px;"></td>
                    </tr>
                  </tfoot>
                </table>
                <div style="border:1px dashed #000; padding:6px 10px; border-radius:6px; font-size:11.5px; background:#fafafa;">
                  <strong>🗣️ ${isBn ? "কথায় (সর্বমোট নিট প্রদেয়):" : "In Words (Total Net Payable):"}</strong> ${escapeHtml(wordsStr)}
                </div>
                ${showSig ? window.App.buildHrPrintSignatureFooterHtml(
                  isBn ? "প্রস্তুতকারীর স্বাক্ষর" : "Prepared By",
                  isBn ? "হিসাবরক্ষক / এইচআর" : "Accounts / HR",
                  isBn ? "মালিক / কর্তৃপক্ষের স্বাক্ষর" : "Authorized Signature"
                ) : ""}
              </div>
            `;
          }
        });
      };

      // 7. PRE-SETTLEMENT SALARY SLIP PRINT (A4/A5/Legal + 80mm/58mm Thermal)
      window.App.openStaffSalarySlipBeforeSettle = async function(staffId, monthStr) {
        const isBn = getIsBn();
        const [staff, attendanceList, payrollList, loansList, leavesList, salesList, invoicesList] = await Promise.all([
          dbGet("users", staffId),
          dbGetAll("staffAttendance"),
          dbGetAll("staffPayroll"),
          dbGetAll("staffLoans"),
          dbGetAll("staffLeaves"),
          dbGetAll("sales"),
          dbGetAll("invoices")
        ]);
        if (!staff) return;
        const month = monthStr || window.App.staffSalarySheetMonth || formatDateToYMD(new Date()).slice(0, 7);
        const c = window.App.computeStaffMonthlyPayrollSummary(staff, month, attendanceList, payrollList, loansList, leavesList, [...(salesList || []), ...(invoicesList || [])]);
        const shopName = window.App.settings?.shopName || "বিসমিল্লাহ জেনারেল অ্যান্ড ডিপার্টমেন্টাল স্টোর";
        const shopAddr = window.App.settings?.shopAddress || "";
        const shopPhone = window.App.settings?.shopPhone || "";
        const shopLogo = window.App.settings?.shopLogo || "";
        const todayStr = formatDateToYMD(new Date());
        const finalPayAmt = c.remainingSalaryDue > 0 ? c.remainingSalaryDue : c.netPayable;

        window.App.openPrintPreviewModal({
          title: isBn ? `বেতন স্লিপ — ${staff.name || staff.username} (${month})` : `Salary Slip — ${staff.name || staff.username} (${month})`,
          docTitle: `Salary_Slip_${staff.id}_${month}`,
          defaultFormat: "a4",
          options: { showLogo: true, showCustomer: true, showFooter: true, showSignatures: true, showWatermark: true, showStamp: false },
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const wordsStr = window.App.formatPrintMoneyInWords(finalPayAmt, isBn);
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
                    <div style="font-size:14.5px; font-weight:700;">${escapeHtml(shopName)}</div>
                    ${shopAddr ? `<div style="font-size:10px;">${escapeHtml(shopAddr)}</div>` : ""}
                    ${shopPhone ? `<div style="font-size:10px;">📞 ${escapeHtml(shopPhone)}</div>` : ""}
                    <div style="margin-top:4px; font-weight:700; border:1px solid #000; padding:2px 6px; display:inline-block;">
                      ${isBn ? `মাসিক পে-স্লিপ (${month})` : `SALARY SLIP (${month})`}
                    </div>
                  </div>
                  ${showStaff ? `
                    <div class="receipt-customer-box" style="margin-bottom:6px; font-size:11px; line-height:1.4;">
                      <div><strong>${isBn ? "স্টাফ:" : "Staff:"}</strong> ${escapeHtml(staff.name || staff.username)}</div>
                      <div><strong>${isBn ? "পদবী:" : "Role:"}</strong> ${escapeHtml(staff.designation || "Staff")} ${staff.phone ? `• ${escapeHtml(staff.phone)}` : ""}</div>
                      <div><strong>${isBn ? "হাজিরা:" : "Att:"}</strong> P:${c.presentDays} L:${c.lateDays} H:${c.halfDays} LV:${c.leaveDays} A:${c.absentDays + c.unpaidLeaveDays}</div>
                    </div>
                  ` : ""}
                  <div style="border-top:1px dashed #000; border-bottom:1px dashed #000; padding:5px 0; margin:5px 0; line-height:1.45;">
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "মূল বেতন:" : "Base Salary:"}</span><span>${formatMoney(c.baseSalary)}</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? `ওভারটাইম (${c.totalOtHours}h):` : `OT Pay (${c.totalOtHours}h):`}</span><span>+${formatMoney(c.otPay)}</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? `কমিশন (${c.commPct}%):` : `Commission:`}</span><span>+${formatMoney(c.salesCommission)}</span></div>
                    ${(c.targetBonus || 0) > 0 ? `<div style="display:flex; justify-content:space-between;"><span>${isBn ? "টার্গেট বোনাস:" : "Target Bonus:"}</span><span>+${formatMoney(c.targetBonus)}</span></div>` : ""}
                    <div style="display:flex; justify-content:space-between; font-weight:700;"><span>${isBn ? "মোট আয়:" : "Gross:"}</span><span>${formatMoney(c.grossEarnings)}</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "হাজিরা কর্তন:" : "Att. Ded:"}</span><span>−${formatMoney(c.attendanceDeduction)}</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "অগ্রিম ও লোন:" : "Adv & Loan:"}</span><span>−${formatMoney(c.advanceTaken + c.suggestedLoanEmi)}</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "ইতিমধ্যে পরিশোধিত:" : "Already Paid:"}</span><span>${formatMoney(c.salaryAlreadyPaid)}</span></div>
                    <div style="display:flex; justify-content:space-between; font-weight:700; font-size:12.5px; border-top:1px dotted #000; margin-top:4px; padding-top:4px;">
                      <span>${isBn ? "নিট প্রদেয়:" : "Net Payable:"}</span>
                      <span>${formatMoney(finalPayAmt)}</span>
                    </div>
                  </div>
                  <div style="font-size:10px; margin-bottom:6px;"><strong>${isBn ? "কথায়:" : "In Words:"}</strong> ${escapeHtml(wordsStr)}</div>
                  ${showSig ? `
                    <div class="receipt-footer-sig" style="display:flex; justify-content:space-between; margin-top:22px; font-size:10px;">
                      <span style="border-top:1px dashed #000; padding-top:2px;">${isBn ? "স্টাফের স্বাক্ষর" : "Staff Sig."}</span>
                      <span style="border-top:1px dashed #000; padding-top:2px;">${isBn ? "কর্তৃপক্ষ" : "Authorized"}</span>
                    </div>
                  ` : ""}
                </div>
              `;
            }

            return `
              <div style="font-family:system-ui, -apple-system, sans-serif; padding:18px; color:#000; border:2px solid #000; border-radius:8px; max-width:660px; margin:0 auto; position:relative; font-variant-numeric:tabular-nums;">
                ${showWm ? `<div class="receipt-watermark" style="position:absolute; top:50%; left:50%; transform:translate(-50%,-50%) rotate(-24deg); font-size:52px; font-weight:900; color:rgba(0,0,0,0.045); pointer-events:none; white-space:nowrap; z-index:0;">${c.remainingSalaryDue > 0 ? "SALARY DUE" : "SALARY PAID"}</div>` : ""}
                <div style="position:relative; z-index:1;">
                  ${window.App.buildHrPrintHeaderHtml(
                    isBn ? "স্টাফ মাসিক বেতন বিবরণী ও পে-স্লিপ" : "OFFICIAL MONTHLY STAFF SALARY SLIP",
                    `${isBn ? "বেতনের মাস:" : "Salary Month:"} ${escapeHtml(month)} • ${isBn ? "তারিখ:" : "Date:"} ${todayStr}`,
                    showLogo
                  )}

                  ${showStaff ? `
                    <div class="receipt-customer-box" style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:12px; background:#f9fafb; padding:9px 12px; border:1px solid #000; border-radius:6px;">
                      <div>
                        <div><strong>${isBn ? "স্টাফের নাম:" : "Staff Name:"}</strong> ${escapeHtml(staff.name || staff.username)}</div>
                        <div><strong>${isBn ? "পদবী:" : "Designation:"}</strong> ${escapeHtml(staff.designation || staff.role || "Sales Staff")}</div>
                        <div><strong>${isBn ? "মোবাইল:" : "Phone:"}</strong> ${escapeHtml(staff.phone || "-")}</div>
                      </div>
                      <div style="text-align:right;">
                        <div><strong>${isBn ? "হাজিরা সারসংক্ষেপ:" : "Attendance Summary:"}</strong></div>
                        <div>${isBn ? "উপস্থিত:" : "Present:"} <strong>${c.presentDays}</strong> | ${isBn ? "লেট:" : "Late:"} <strong>${c.lateDays}</strong> | ${isBn ? "হাফ-ডে:" : "Half:"} <strong>${c.halfDays}</strong></div>
                        <div>${isBn ? "ছুটি:" : "Leave:"} <strong>${c.leaveDays}</strong> | ${isBn ? "অনুপস্থিত:" : "Absent:"} <strong>${c.absentDays + c.unpaidLeaveDays}</strong> | OT: <strong>${c.totalOtHours}h</strong></div>
                      </div>
                    </div>
                  ` : ""}

                  <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:12px;">
                    <div style="border:1px solid #000; border-radius:4px; overflow:hidden;">
                      <div style="background:#f3f4f6; padding:6px 8px; font-weight:700; font-size:12px; border-bottom:1px solid #000;">➕ ${isBn ? "আয়ের বিবরণ" : "Earnings"}</div>
                      <table style="width:100%; border-collapse:collapse; font-size:12px;">
                        <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:6px 8px;">${isBn ? "মূল বেতন" : "Base Salary"}</td><td style="padding:6px 8px; text-align:right; font-weight:700;">${formatMoney(c.baseSalary)}</td></tr>
                        <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:6px 8px;">${isBn ? `ওভারটাইম ভাতা (${c.totalOtHours}h)` : `Overtime (${c.totalOtHours}h)`}</td><td style="padding:6px 8px; text-align:right; font-weight:700;">+${formatMoney(c.otPay)}</td></tr>
                        <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:6px 8px;">${isBn ? `সেলস কমিশন (${c.commPct}%)` : `Sales Commission (${c.commPct}%)`}</td><td style="padding:6px 8px; text-align:right; font-weight:700;">+${formatMoney(c.salesCommission)}</td></tr>
                        ${(c.targetBonus || 0) > 0 ? `<tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:6px 8px;">${isBn ? "টার্গেট বোনাস" : "Target Bonus"}</td><td style="padding:6px 8px; text-align:right; font-weight:700;">+${formatMoney(c.targetBonus)}</td></tr>` : ""}
                        <tr style="background:#fafafa; font-weight:700;"><td style="padding:6px 8px;">${isBn ? "মোট আয়" : "Gross Earnings"}</td><td style="padding:6px 8px; text-align:right;">${formatMoney(c.grossEarnings)}</td></tr>
                      </table>
                    </div>

                    <div style="border:1px solid #000; border-radius:4px; overflow:hidden;">
                      <div style="background:#f3f4f6; padding:6px 8px; font-weight:700; font-size:12px; border-bottom:1px solid #000;">➖ ${isBn ? "কর্তনের বিবরণ" : "Deductions"}</div>
                      <table style="width:100%; border-collapse:collapse; font-size:12px;">
                        <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:6px 8px;">${isBn ? `হাজিরা/লেট কর্তন (${c.effectiveDeductDays}d)` : `Attendance Ded. (${c.effectiveDeductDays}d)`}</td><td style="padding:6px 8px; text-align:right; font-weight:700;">−${formatMoney(c.attendanceDeduction)}</td></tr>
                        <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:6px 8px;">${isBn ? "নেওয়া অগ্রিম" : "Advance Taken"}</td><td style="padding:6px 8px; text-align:right; font-weight:700;">−${formatMoney(c.advanceTaken)}</td></tr>
                        <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:6px 8px;">${isBn ? "লোন কিস্তি কর্তন" : "Loan EMI"}</td><td style="padding:6px 8px; text-align:right; font-weight:700;">−${formatMoney(c.suggestedLoanEmi)}</td></tr>
                        <tr style="background:#fafafa; font-weight:700;"><td style="padding:6px 8px;">${isBn ? "মোট কর্তন" : "Total Deductions"}</td><td style="padding:6px 8px; text-align:right;">−${formatMoney(c.totalAutoDeductions)}</td></tr>
                      </table>
                    </div>
                  </div>

                  <div style="border:2px solid #000; padding:10px 14px; border-radius:6px; margin:10px 0; background:#f9fafb; display:flex; justify-content:space-between; align-items:center;">
                    <div>
                      <div style="font-size:12px; font-weight:700;">${isBn ? "ইতিমধ্যে পরিশোধিত:" : "Already Paid:"} <strong>${formatMoney(c.salaryAlreadyPaid)}</strong></div>
                      <div style="font-size:14px; font-weight:700; margin-top:2px;">${isBn ? "চূড়ান্ত নিট প্রদেয় বেতন:" : "Final Net Payable Salary:"}</div>
                    </div>
                    <div style="text-align:right;">
                      <div style="font-size:21px; font-weight:700; color:#000;">${formatMoney(finalPayAmt)}</div>
                      <div style="font-size:11px; font-weight:700;">
                        ${c.remainingSalaryDue > 0 ? (isBn ? "⚠️ বকেয়া" : "⚠️ Pending Settlement") : (isBn ? "✅ সম্পূর্ণ পরিশোধিত" : "✅ Fully Settled")}
                      </div>
                    </div>
                  </div>

                  <div style="border:1px dashed #000; padding:6px 10px; border-radius:6px; font-size:11.5px; background:#fafafa;">
                    <strong>🗣️ ${isBn ? "কথায়:" : "In Words:"}</strong> ${escapeHtml(wordsStr)}
                  </div>

                  ${showStamp ? `
                    <div class="receipt-stamp-box" style="text-align:right; margin-top:8px;">
                      <span style="display:inline-block; border:2px solid #000; padding:4px 12px; font-weight:700; font-size:11.5px; border-radius:4px; transform:rotate(-5deg);">
                        ${c.remainingSalaryDue > 0 ? (isBn ? "⏳ বেতন বকেয়া স্লিপ" : "⏳ SALARY DUE SLIP") : (isBn ? "✅ বেতন পরিশোধিত" : "✅ SALARY SETTLED")}
                      </span>
                    </div>
                  ` : ""}

                  ${showSig ? window.App.buildHrPrintSignatureFooterHtml(
                    isBn ? "স্টাফের স্বাক্ষর" : "Staff Signature",
                    isBn ? "হিসাবরক্ষক / এইচআর" : "Accounts / HR",
                    isBn ? "ক্যাশিয়ার / মালিকের স্বাক্ষর" : "Authorized Signature"
                  ) : ""}
                </div>
              </div>
            `;
          }
        });
      };

      // 8. PRINT SALARY SLIP DIRECTLY FROM SETTLEMENT MODAL (A4/A5/Legal + 80mm/58mm Thermal)
      window.App.printSalarySlipFromSettleModal = async function(staffId, month) {
        const isBn = getIsBn();
        const staff = await dbGet("users", staffId);
        if (!staff) return;
        const shopName = window.App.settings?.shopName || "বিসমিল্লাহ জেনারেল অ্যান্ড ডিপার্টমেন্টাল স্টোর";
        const shopAddr = window.App.settings?.shopAddress || "";
        const shopPhone = window.App.settings?.shopPhone || "";
        const shopLogo = window.App.settings?.shopLogo || "";
        const todayStr = document.getElementById("settlePayDate")?.value || formatDateToYMD(new Date());

        const baseSalary = parseFloat(document.getElementById("settleBaseSal")?.value) || 0;
        const otPay = parseFloat(document.getElementById("settleOtPay")?.value) || 0;
        const salesCommission = parseFloat(document.getElementById("settleCommPay")?.value) || 0;
        const bonus = parseFloat(document.getElementById("settleBonusPay")?.value) || 0;
        const attendanceDeduction = parseFloat(document.getElementById("settleAttDeduct")?.value) || 0;
        const advanceDeduction = parseFloat(document.getElementById("settleAdvDeduct")?.value) || 0;
        const loanDeduction = parseFloat(document.getElementById("settleLoanDeduct")?.value) || 0;
        const alreadyPaid = parseFloat(window.App._settleAlreadyPaid) || 0;
        const grossEarnings = roundMoney(baseSalary + otPay + salesCommission + bonus);
        const totalDeductions = roundMoney(attendanceDeduction + advanceDeduction + loanDeduction);
        const netPayable = Math.max(0, roundMoney(grossEarnings - totalDeductions - alreadyPaid));
        const payNowAmt = parseFloat(document.getElementById("settleFinalPayAmt")?.value) || netPayable;
        const notes = (document.getElementById("settlePayNotes")?.value || "").trim();

        window.App.openPrintPreviewModal({
          title: isBn ? `বেতন স্লিপ — ${staff.name || staff.username} (${month})` : `Salary Slip — ${staff.name || staff.username} (${month})`,
          docTitle: `Salary_Slip_${staff.id}_${month}`,
          defaultFormat: "a4",
          options: { showLogo: true, showCustomer: true, showFooter: true, showSignatures: true, showWatermark: true },
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const wordsStr = window.App.formatPrintMoneyInWords(payNowAmt, isBn);
            const isThermal = format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58";
            const showLogo = opts.showLogo !== false;
            const showStaff = opts.showCustomer !== false;
            const showSig = opts.showFooter !== false && opts.showSignatures !== false;

            if (isThermal) {
              return `
                <div class="pos-receipt" style="font-family:'Courier New', monospace; font-size:11.5px; color:#000; padding:4px; font-variant-numeric:tabular-nums;">
                  <div style="text-align:center; border-bottom:1.5px dashed #000; padding-bottom:6px; margin-bottom:6px;">
                    ${showLogo && shopLogo ? `<img src="${shopLogo}" alt="Logo" class="receipt-logo" style="max-height:38px; margin:0 auto 4px; display:block;" />` : ""}
                    <div style="font-size:14.5px; font-weight:700;">${escapeHtml(shopName)}</div>
                    ${shopAddr ? `<div style="font-size:10px;">${escapeHtml(shopAddr)}</div>` : ""}
                    <div style="margin-top:4px; font-weight:700; border:1px solid #000; padding:2px 6px; display:inline-block;">
                      ${isBn ? `বেতন সেটেলমেন্ট স্লিপ (${month})` : `SALARY SLIP (${month})`}
                    </div>
                  </div>
                  ${showStaff ? `
                    <div class="receipt-customer-box" style="margin-bottom:6px; font-size:11px;">
                      <div><strong>${isBn ? "স্টাফ:" : "Staff:"}</strong> ${escapeHtml(staff.name || staff.username)} (${escapeHtml(staff.designation || "Staff")})</div>
                      <div><strong>${isBn ? "তারিখ:" : "Date:"}</strong> ${escapeHtml(todayStr)}</div>
                    </div>
                  ` : ""}
                  <div style="border-top:1px dashed #000; border-bottom:1px dashed #000; padding:5px 0; margin:5px 0; line-height:1.45;">
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "মূল বেতন:" : "Base Salary:"}</span><span>${formatMoney(baseSalary)}</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "+ OT ও কমিশন:" : "+ OT & Comm:"}</span><span>+${formatMoney(otPay + salesCommission)}</span></div>
                    ${bonus > 0 ? `<div style="display:flex; justify-content:space-between;"><span>${isBn ? "+ বোনাস:" : "+ Bonus:"}</span><span>+${formatMoney(bonus)}</span></div>` : ""}
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "− মোট কর্তন:" : "− Deductions:"}</span><span>−${formatMoney(totalDeductions)}</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "ইতিমধ্যে পরিশোধিত:" : "Already Paid:"}</span><span>${formatMoney(alreadyPaid)}</span></div>
                    <div style="display:flex; justify-content:space-between; font-weight:700; font-size:12.5px; border-top:1px dotted #000; margin-top:4px; padding-top:4px;">
                      <span>${isBn ? "নিট প্রদেয়:" : "Net Payable:"}</span>
                      <span>${formatMoney(payNowAmt)}</span>
                    </div>
                  </div>
                  <div style="font-size:10px; margin-bottom:6px;"><strong>${isBn ? "কথায়:" : "In Words:"}</strong> ${escapeHtml(wordsStr)}</div>
                  ${showSig ? `
                    <div class="receipt-footer-sig" style="display:flex; justify-content:space-between; margin-top:22px; font-size:10px;">
                      <span style="border-top:1px dashed #000; padding-top:2px;">${isBn ? "স্টাফের স্বাক্ষর" : "Staff Sig."}</span>
                      <span style="border-top:1px dashed #000; padding-top:2px;">${isBn ? "কর্তৃপক্ষ" : "Authorized"}</span>
                    </div>
                  ` : ""}
                </div>
              `;
            }

            return `
              <div style="font-family:system-ui, -apple-system, sans-serif; padding:18px; color:#000; border:2px solid #000; border-radius:8px; max-width:660px; margin:0 auto; font-variant-numeric:tabular-nums;">
                ${window.App.buildHrPrintHeaderHtml(
                  isBn ? "স্টাফ মাসিক বেতন বিবরণী ও পে-স্লিপ" : "OFFICIAL STAFF SALARY SETTLEMENT SLIP",
                  `${isBn ? "বেতনের মাস:" : "Salary Month:"} ${escapeHtml(month)} • ${isBn ? "তারিখ:" : "Date:"} ${escapeHtml(todayStr)}`,
                  showLogo
                )}
                ${showStaff ? `
                  <div class="receipt-customer-box" style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:12px; background:#f9fafb; padding:8px 12px; border:1px solid #000; border-radius:6px;">
                    <div>
                      <div><strong>${isBn ? "স্টাফের নাম:" : "Staff Name:"}</strong> ${escapeHtml(staff.name || staff.username)}</div>
                      <div><strong>${isBn ? "পদবী:" : "Designation:"}</strong> ${escapeHtml(staff.designation || staff.role || "Sales Staff")}</div>
                      <div><strong>${isBn ? "মোবাইল:" : "Phone:"}</strong> ${escapeHtml(staff.phone || "-")}</div>
                    </div>
                    <div style="text-align:right;">
                      <div><strong>${isBn ? "স্লিপ স্ট্যাটাস:" : "Slip Status:"}</strong> <span style="font-weight:700;">${isBn ? "খসড়া / সেটেলমেন্ট পূর্ববর্তী" : "Draft / Pre-Settlement"}</span></div>
                      ${notes ? `<div><strong>${isBn ? "নোট:" : "Note:"}</strong> ${escapeHtml(notes)}</div>` : ""}
                    </div>
                  </div>
                ` : ""}

                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:12px;">
                  <div style="border:1px solid #000; border-radius:4px; overflow:hidden;">
                    <div style="background:#f3f4f6; padding:6px 8px; font-weight:700; font-size:12px; border-bottom:1px solid #000;">➕ ${isBn ? "আয়ের বিবরণ" : "Earnings"}</div>
                    <table style="width:100%; border-collapse:collapse; font-size:12px;">
                      <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:6px 8px;">${isBn ? "মূল বেতন" : "Base Salary"}</td><td style="padding:6px 8px; text-align:right; font-weight:700;">${formatMoney(baseSalary)}</td></tr>
                      <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:6px 8px;">${isBn ? "ওভারটাইম ভাতা" : "OT Pay"}</td><td style="padding:6px 8px; text-align:right; font-weight:700;">+${formatMoney(otPay)}</td></tr>
                      <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:6px 8px;">${isBn ? "সেলস কমিশন" : "Commission"}</td><td style="padding:6px 8px; text-align:right; font-weight:700;">+${formatMoney(salesCommission)}</td></tr>
                      ${bonus > 0 ? `<tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:6px 8px;">${isBn ? "বোনাস" : "Bonus"}</td><td style="padding:6px 8px; text-align:right; font-weight:700;">+${formatMoney(bonus)}</td></tr>` : ""}
                      <tr style="background:#fafafa; font-weight:700;"><td style="padding:6px 8px;">${isBn ? "মোট আয়" : "Gross Earnings"}</td><td style="padding:6px 8px; text-align:right;">${formatMoney(grossEarnings)}</td></tr>
                    </table>
                  </div>

                  <div style="border:1px solid #000; border-radius:4px; overflow:hidden;">
                    <div style="background:#f3f4f6; padding:6px 8px; font-weight:700; font-size:12px; border-bottom:1px solid #000;">➖ ${isBn ? "কর্তনের বিবরণ" : "Deductions"}</div>
                    <table style="width:100%; border-collapse:collapse; font-size:12px;">
                      <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:6px 8px;">${isBn ? "হাজিরা/লেট কর্তন" : "Attendance Ded."}</td><td style="padding:6px 8px; text-align:right; font-weight:700;">−${formatMoney(attendanceDeduction)}</td></tr>
                      <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:6px 8px;">${isBn ? "অগ্রিম কর্তন" : "Advance Ded."}</td><td style="padding:6px 8px; text-align:right; font-weight:700;">−${formatMoney(advanceDeduction)}</td></tr>
                      <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:6px 8px;">${isBn ? "লোন কিস্তি কর্তন" : "Loan EMI"}</td><td style="padding:6px 8px; text-align:right; font-weight:700;">−${formatMoney(loanDeduction)}</td></tr>
                      <tr style="background:#fafafa; font-weight:700;"><td style="padding:6px 8px;">${isBn ? "মোট কর্তন" : "Total Deductions"}</td><td style="padding:6px 8px; text-align:right;">−${formatMoney(totalDeductions)}</td></tr>
                    </table>
                  </div>
                </div>

                <div style="border:2px solid #000; padding:10px 14px; border-radius:6px; margin:10px 0; background:#f9fafb; display:flex; justify-content:space-between; align-items:center;">
                  <div>
                    <div style="font-size:12px; font-weight:700;">${isBn ? "ইতিমধ্যে পরিশোধিত:" : "Already Paid:"} <strong>${formatMoney(alreadyPaid)}</strong></div>
                    <div style="font-size:14px; font-weight:700; margin-top:2px;">${isBn ? "চূড়ান্ত নিট প্রদেয় বেতন:" : "Net Payable Salary:"}</div>
                  </div>
                  <div style="text-align:right;">
                    <div style="font-size:21px; font-weight:700; color:#000;">${formatMoney(payNowAmt)}</div>
                  </div>
                </div>

                <div style="border:1px dashed #000; padding:6px 10px; border-radius:6px; font-size:11.5px; background:#fafafa;">
                  <strong>🗣️ ${isBn ? "কথায়:" : "In Words:"}</strong> ${escapeHtml(wordsStr)}
                </div>

                ${showSig ? window.App.buildHrPrintSignatureFooterHtml(
                  isBn ? "স্টাফের স্বাক্ষর" : "Staff Signature",
                  isBn ? "হিসাবরক্ষক / এইচআর" : "Accounts / HR",
                  isBn ? "ক্যাশিয়ার / মালিকের স্বাক্ষর" : "Authorized Signature"
                ) : ""}
              </div>
            `;
          }
        });
      };

      // 9. OFFICIAL DISBURSED STAFF PAYSLIP PRINT (A4/A5/Legal + 80mm/58mm Thermal)
      window.App.openStaffPayslipPrintPreview = async function(payId) {
        const isBn = getIsBn();
        const p = await dbGet("staffPayroll", payId);
        if (!p) return;
        const [staff, bankAccounts] = await Promise.all([
          p.staffId ? dbGet("users", p.staffId) : Promise.resolve(null),
          dbGetAll("bankAccounts")
        ]);
        const acc = (bankAccounts || []).find(a => a.id === p.bankAccountId);
        const shopName = window.App.settings?.shopName || "বিসমিল্লাহ জেনারেল অ্যান্ড ডিপার্টমেন্টাল স্টোর";
        const shopAddr = window.App.settings?.shopAddress || "";
        const shopPhone = window.App.settings?.shopPhone || "";
        const shopLogo = window.App.settings?.shopLogo || "";
        const b = p.breakdown || null;
        const paidAmt = parseFloat(p.amount) || 0;
        const payDateStr = (p.date || "").split("T")[0] || formatDateToYMD(new Date());

        window.App.openPrintPreviewModal({
          title: isBn ? `স্টাফ পে-স্লিপ — #${p.id}` : `Official Payslip — #${p.id}`,
          docTitle: `Salary_Slip_${p.id}`,
          defaultFormat: "a4",
          options: { showLogo: true, showCustomer: true, showFooter: true, showSignatures: true, showWatermark: true, showStamp: false },
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const wordsStr = window.App.formatPrintMoneyInWords(paidAmt, isBn);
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
                    <div style="font-size:14.5px; font-weight:700;">${escapeHtml(shopName)}</div>
                    ${shopAddr ? `<div style="font-size:10px;">${escapeHtml(shopAddr)}</div>` : ""}
                    ${shopPhone ? `<div style="font-size:10px;">📞 ${escapeHtml(shopPhone)}</div>` : ""}
                    <div style="margin-top:4px; font-weight:700; border:1px solid #000; padding:2px 6px; display:inline-block;">
                      ${isBn ? "স্টাফ বেতন ও ভাতা রসিদ" : "OFFICIAL PAYSLIP"}
                    </div>
                  </div>
                  ${showStaff ? `
                    <div class="receipt-customer-box" style="margin-bottom:6px; font-size:11px; line-height:1.4;">
                      <div><strong>${isBn ? "স্লিপ নং:" : "Slip #:"}</strong> #${escapeHtml(p.id)}</div>
                      <div><strong>${isBn ? "তারিখ:" : "Date:"}</strong> ${escapeHtml(payDateStr)}</div>
                      <div><strong>${isBn ? "স্টাফ:" : "Staff:"}</strong> ${escapeHtml(p.staffName || staff?.name || "-")}</div>
                      ${staff?.designation ? `<div><strong>${isBn ? "পদবী:" : "Role:"}</strong> ${escapeHtml(staff.designation)}</div>` : ""}
                      <div><strong>${isBn ? "ধরন ও মাস:" : "Type & Month:"}</strong> ${escapeHtml(p.payType || "Salary")} (${escapeHtml(p.month || "-")})</div>
                      <div><strong>${isBn ? "মাধ্যম:" : "Method:"}</strong> ${escapeHtml(p.paymentMethod || "Cash")}${acc ? ` (${escapeHtml(acc.bankName)})` : ""}</div>
                    </div>
                  ` : ""}
                  ${b ? `
                    <div style="border-top:1px dashed #000; padding-top:4px; margin-top:4px; line-height:1.4;">
                      <div style="display:flex; justify-content:space-between;"><span>${isBn ? "মূল বেতন:" : "Base:"}</span><span>${formatMoney(b.baseSalary || 0)}</span></div>
                      <div style="display:flex; justify-content:space-between;"><span>${isBn ? "+ OT/কমিশন/বোনাস:" : "+ OT/Comm/Bonus:"}</span><span>+${formatMoney((b.otPay || 0) + (b.salesCommission || 0) + (b.bonus || 0))}</span></div>
                      <div style="display:flex; justify-content:space-between;"><span>${isBn ? "− হাজিরা কর্তন:" : "− Att. Ded:"}</span><span>−${formatMoney(b.attendanceDeduction || 0)}</span></div>
                      <div style="display:flex; justify-content:space-between;"><span>${isBn ? "− অগ্রিম ও লোন:" : "− Adv & Loan:"}</span><span>−${formatMoney((b.advanceDeduction || 0) + (b.loanDeduction || 0))}</span></div>
                    </div>
                  ` : ""}
                  <div style="border-top:1.5px dashed #000; border-bottom:1.5px dashed #000; padding:6px 0; margin:6px 0; display:flex; justify-content:space-between; font-size:13px; font-weight:700;">
                    <span>${isBn ? "পরিশোধিত নিট টাকা:" : "Net Paid:"}</span>
                    <span>${formatMoney(paidAmt)}</span>
                  </div>
                  <div style="font-size:10px; margin-bottom:6px;"><strong>${isBn ? "কথায়:" : "In Words:"}</strong> ${escapeHtml(wordsStr)}</div>
                  ${p.notes ? `<div style="font-size:10px; margin-bottom:6px;"><strong>${isBn ? "মন্তব্য:" : "Note:"}</strong> ${escapeHtml(p.notes)}</div>` : ""}
                  ${showSig ? `
                    <div class="receipt-footer-sig" style="display:flex; justify-content:space-between; margin-top:22px; font-size:10px;">
                      <span style="border-top:1px dashed #000; padding-top:2px;">${isBn ? "গ্রহীতার স্বাক্ষর" : "Staff Sig."}</span>
                      <span style="border-top:1px dashed #000; padding-top:2px;">${isBn ? "কর্তৃপক্ষ" : "Authorized"}</span>
                    </div>
                  ` : ""}
                </div>
              `;
            }

            return `
              <div style="font-family:system-ui, -apple-system, sans-serif; padding:18px; color:#000; border:2px solid #000; border-radius:8px; max-width:660px; margin:0 auto; position:relative; font-variant-numeric:tabular-nums;">
                ${showWm ? `<div class="receipt-watermark" style="position:absolute; top:50%; left:50%; transform:translate(-50%,-50%) rotate(-24deg); font-size:54px; font-weight:900; color:rgba(0,0,0,0.045); pointer-events:none; white-space:nowrap; z-index:0;">PAID VOUCHER</div>` : ""}
                <div style="position:relative; z-index:1;">
                  ${window.App.buildHrPrintHeaderHtml(
                    isBn ? "স্টাফ বেতন, অগ্রিম ও ভাতা পরিশোধ রসিদ" : "OFFICIAL STAFF PAYROLL DISBURSEMENT VOUCHER",
                    `${isBn ? "স্লিপ নং:" : "Slip No:"} #${escapeHtml(p.id)} • ${isBn ? "তারিখ:" : "Date:"} ${escapeHtml(payDateStr)}`,
                    showLogo
                  )}

                  ${showStaff ? `
                    <div class="receipt-customer-box" style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:12px; background:#f8fafc; padding:10px 14px; border:1px solid #000; border-radius:6px; flex-wrap:wrap; gap:10px;">
                      <div>
                        <div><strong>${isBn ? "স্টাফের নাম:" : "Staff Name:"}</strong> ${escapeHtml(p.staffName || staff?.name || "-")}</div>
                        <div><strong>${isBn ? "পদবী ও মোবাইল:" : "Role & Phone:"}</strong> ${escapeHtml(staff?.designation || "Staff")} ${staff?.phone ? `• 📞 ${escapeHtml(staff.phone)}` : ""}</div>
                        <div><strong>${isBn ? "পেমেন্টের ধরন:" : "Payment Type:"}</strong> ${escapeHtml(p.payType || "Salary")}</div>
                      </div>
                      <div style="text-align:right;">
                        <div><strong>${isBn ? "বেতনের মাস:" : "Salary Month:"}</strong> ${escapeHtml(p.month || "-")}</div>
                        <div><strong>${isBn ? "পেমেন্ট মাধ্যম:" : "Payment Method:"}</strong> ${escapeHtml(p.paymentMethod || "Cash")}${acc ? ` (${escapeHtml(acc.bankName)})` : ""}</div>
                        <div><strong>${isBn ? "ভাউচার স্ট্যাটাস:" : "Status:"}</strong> <span style="font-weight:700;">✅ ${isBn ? "পরিশোধিত" : "Paid"}</span></div>
                      </div>
                    </div>
                  ` : ""}

                  ${b ? `
                    <table style="width:100%; border-collapse:collapse; font-size:12px; margin-bottom:12px; border:1px solid #000;">
                      <thead>
                        <tr style="background:#f3f4f6;">
                          <th style="border:1px solid #000; padding:6px 8px; text-align:left;">${isBn ? "বেতন ও ভাতার বিবরণ" : "Salary Breakdown"}</th>
                          <th style="border:1px solid #000; padding:6px 8px; text-align:right;">${isBn ? "পরিমাণ" : "Amount"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr><td style="border:1px solid #000; padding:6px 8px;">${isBn ? "মাসিক মূল বেতন" : "Monthly Base Salary"}</td><td style="border:1px solid #000; padding:6px 8px; text-align:right; font-weight:700;">${formatMoney(b.baseSalary || 0)}</td></tr>
                        <tr><td style="border:1px solid #000; padding:6px 8px;">${isBn ? "ওভারটাইম, কমিশন ও বোনাস" : "+ Overtime, Commission & Bonus"}</td><td style="border:1px solid #000; padding:6px 8px; text-align:right; font-weight:700;">+${formatMoney((b.otPay || 0) + (b.salesCommission || 0) + (b.bonus || 0))}</td></tr>
                        <tr><td style="border:1px solid #000; padding:6px 8px;">${isBn ? "অনুপস্থিতি ও লেট কর্তন" : "− Attendance & Late Deduction"}</td><td style="border:1px solid #000; padding:6px 8px; text-align:right; font-weight:700;">−${formatMoney(b.attendanceDeduction || 0)}</td></tr>
                        <tr><td style="border:1px solid #000; padding:6px 8px;">${isBn ? "নেওয়া অগ্রিম ও লোন কিস্তি কর্তন" : "− Salary Advance & Loan EMI"}</td><td style="border:1px solid #000; padding:6px 8px; text-align:right; font-weight:700;">−${formatMoney((b.advanceDeduction || 0) + (b.loanDeduction || 0))}</td></tr>
                      </tbody>
                    </table>
                  ` : ""}

                  <div style="border:2px solid #000; padding:12px 16px; border-radius:6px; margin:12px 0; background:#f9fafb; display:flex; justify-content:space-between; align-items:center;">
                    <div>
                      <div style="font-size:13.5px; font-weight:700;">${isBn ? "পরিশোধিত নিট টাকা:" : "Net Paid Amount:"}</div>
                      ${p.notes ? `<div style="font-size:11.5px; color:#333; margin-top:2px;"><strong>${isBn ? "মন্তব্য:" : "Note:"}</strong> ${escapeHtml(p.notes)}</div>` : ""}
                    </div>
                    <div style="font-size:22px; font-weight:700; color:#000;">${formatMoney(paidAmt)}</div>
                  </div>

                  <div style="border:1px dashed #000; padding:6px 10px; border-radius:6px; font-size:11.5px; background:#fafafa;">
                    <strong>🗣️ ${isBn ? "কথায়:" : "In Words:"}</strong> ${escapeHtml(wordsStr)}
                  </div>

                  ${showStamp ? `
                    <div class="receipt-stamp-box" style="text-align:right; margin-top:8px;">
                      <span style="display:inline-block; border:2px solid #000; padding:4px 12px; font-weight:700; font-size:11.5px; border-radius:4px; transform:rotate(-5deg);">
                        ✅ ${isBn ? "বেতন ও ভাতা পরিশোধিত" : "PAID & VERIFIED"}
                      </span>
                    </div>
                  ` : ""}

                  ${showSig ? window.App.buildHrPrintSignatureFooterHtml(
                    isBn ? "গ্রহীতার (স্টাফ) স্বাক্ষর" : "Recipient (Staff) Signature",
                    isBn ? "হিসাবরক্ষক / ক্যাশিয়ার" : "Accounts / Cashier",
                    isBn ? "কর্তৃপক্ষের স্বাক্ষর" : "Authorized Signature"
                  ) : ""}
                </div>
              </div>
            `;
          }
        });
      };

      // 10. TAB 4 REGISTER PRINT: ALL STAFF LOANS & EMI RECOVERY REGISTER
      window.App.openStaffLoanRegisterPrintPreview = async function() {
        const isBn = getIsBn();
        const loansList = (await dbGetAll("staffLoans")) || [];
        const searchQ = String(window.App.staffSearchQuery || "").trim().toLowerCase();
        const sortedLoans = [...loansList]
          .filter(ln => !searchQ || String(ln.staffName || "").toLowerCase().includes(searchQ) || String(ln.id || "").toLowerCase().includes(searchQ))
          .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

        const shopName = window.App?.settings?.shopName || "বিসমিল্লাহ জেনারেল অ্যান্ড ডিপার্টমেন্টাল স্টোর";
        let sumLoan = 0, sumEmi = 0, sumPaid = 0, sumRem = 0;
        const rows = sortedLoans.map(ln => {
          const total = Math.max(0, parseFloat(ln.loanAmount) || 0);
          const emi = Math.max(0, parseFloat(ln.monthlyEmi ?? ln.monthlyInstallment) || 0);
          const rem = Math.max(0, parseFloat(ln.remainingBalance ?? ln.loanAmount) || 0);
          const paid = Math.max(0, total - rem);
          const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
          sumLoan += total; sumEmi += emi; sumPaid += paid; sumRem += rem;
          return { ln, total, emi, paid, rem, pct };
        });

        window.App.openPrintPreviewModal({
          title: isBn ? "স্টাফ লোন ও মাসিক কিস্তি রেজিস্টার (Staff Loan Register)" : "Staff Loans & EMI Register",
          docTitle: `Staff_Loans_Register_${formatDateToYMD(new Date())}`,
          defaultFormat: "a4",
          options: { showLogo: true, showFooter: true, showSignatures: true },
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const isThermal = format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58";
            const showLogo = opts.showLogo !== false;
            const showSig = opts.showFooter !== false && opts.showSignatures !== false;

            if (isThermal) {
              return `
                <div class="pos-receipt" style="font-family:'Courier New', monospace; font-size:11px; color:#000; padding:4px; font-variant-numeric:tabular-nums;">
                  <div style="text-align:center; border-bottom:1.5px dashed #000; padding-bottom:6px; margin-bottom:6px;">
                    <div style="font-size:14px; font-weight:700;">${escapeHtml(shopName)}</div>
                    <div style="font-weight:700; margin-top:3px;">${isBn ? "স্টাফ লোন রেজিস্টার" : "STAFF LOAN REGISTER"}</div>
                  </div>
                  ${rows.map((r, i) => `
                    <div style="border-bottom:1px dotted #000; padding:3px 0;">
                      <div style="font-weight:700;">${i + 1}. ${escapeHtml(r.ln.staffName || "-")} (#${escapeHtml(r.ln.id)})</div>
                      <div style="display:flex; justify-content:space-between;"><span>Loan:${formatMoney(r.total)}</span><span>Paid:${formatMoney(r.paid)}</span></div>
                      <div style="display:flex; justify-content:space-between;"><span>EMI:${formatMoney(r.emi)}</span><span style="font-weight:700;">Due:${formatMoney(r.rem)}</span></div>
                    </div>
                  `).join("")}
                  <div style="border-top:1.5px dashed #000; margin-top:6px; padding-top:4px; font-weight:700;">
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "মোট ঋণ:" : "Total Loan:"}</span><span>${formatMoney(sumLoan)}</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "মোট আদায়:" : "Recovered:"}</span><span>${formatMoney(sumPaid)}</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>${isBn ? "বর্তমান বকেয়া:" : "Total Due:"}</span><span>${formatMoney(sumRem)}</span></div>
                  </div>
                </div>
              `;
            }

            return `
              <div style="font-family:system-ui, -apple-system, sans-serif; padding:16px; color:#000; border:2px solid #000; border-radius:8px; font-variant-numeric:tabular-nums;">
                ${window.App.buildHrPrintHeaderHtml(
                  isBn ? "স্টাফ লোন ও মাসিক কিস্তি (EMI) কর্তন রেজিস্টার" : "STAFF LOANS & MONTHLY EMI RECOVERY REGISTER",
                  `${isBn ? "মোট লোন রেকর্ড:" : "Total Loans:"} ${rows.length} • ${isBn ? "চলমান বকেয়া:" : "Total Active Balance:"} ${formatMoney(sumRem)}`,
                  showLogo
                )}
                <table style="width:100%; border-collapse:collapse; font-size:11.5px; margin-bottom:10px;">
                  <thead>
                    <tr style="background:#f3f4f6;">
                      <th style="border:1px solid #000; padding:6px;">#</th>
                      <th style="border:1px solid #000; padding:6px; text-align:left;">${isBn ? "লোন আইডি ও তারিখ" : "Loan ID & Date"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:left;">${isBn ? "স্টাফ ও বিবরণ" : "Staff & Notes"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "মোট ঋণ" : "Loan Amount"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "মাসিক কিস্তি" : "Monthly EMI"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "আদায়কৃত টাকা" : "Recovered"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "বর্তমান বকেয়া" : "Remaining Due"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${rows.map((r, i) => `
                      <tr>
                        <td style="border:1px solid #000; padding:6px; font-weight:700;">${i + 1}</td>
                        <td style="border:1px solid #000; padding:6px;">
                          <div style="font-weight:700; font-family:monospace;">#${escapeHtml(r.ln.id)}</div>
                          <div style="font-size:10px;">${escapeHtml((r.ln.date || "").split("T")[0])}</div>
                        </td>
                        <td style="border:1px solid #000; padding:6px;">
                          <div style="font-weight:700;">${escapeHtml(r.ln.staffName || "-")}</div>
                          ${r.ln.notes ? `<div style="font-size:10px; color:#333;">${escapeHtml(r.ln.notes)}</div>` : ""}
                        </td>
                        <td style="border:1px solid #000; padding:6px; text-align:right; font-weight:700;">${formatMoney(r.total)}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:right;">${formatMoney(r.emi)}/mo</td>
                        <td style="border:1px solid #000; padding:6px; text-align:right;">${formatMoney(r.paid)} (${r.pct}%)</td>
                        <td style="border:1px solid #000; padding:6px; text-align:right; font-weight:700;">${formatMoney(r.rem)}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                  <tfoot>
                    <tr style="background:#f3f4f6; font-weight:700;">
                      <td colspan="3" style="border:1px solid #000; padding:7px 6px;">${isBn ? `সর্বমোট হিসাব (${rows.length} টি লোন)` : `Grand Total (${rows.length} Loans)`}</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:right;">${formatMoney(sumLoan)}</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:right;">${formatMoney(sumEmi)}/mo</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:right;">${formatMoney(sumPaid)}</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:right;">${formatMoney(sumRem)}</td>
                    </tr>
                  </tfoot>
                </table>
                <div style="border:1px dashed #000; padding:6px 10px; border-radius:6px; font-size:11.5px; background:#fafafa;">
                  <strong>🗣️ ${isBn ? "কথায় (চলমান মোট বকেয়া ঋণ):" : "In Words (Total Remaining Loan):"}</strong> ${escapeHtml(window.App.formatPrintMoneyInWords(sumRem, isBn))}
                </div>
                ${showSig ? window.App.buildHrPrintSignatureFooterHtml(
                  isBn ? "প্রস্তুতকারীর স্বাক্ষর" : "Prepared By",
                  isBn ? "হিসাবরক্ষক / এইচআর" : "Accounts / HR",
                  isBn ? "কর্তৃপক্ষের স্বাক্ষর" : "Authorized Signature"
                ) : ""}
              </div>
            `;
          }
        });
      };

      // 11. TAB 5 PRINT: SINGLE LEAVE APPROVAL SLIP / GATE PASS & LEAVE REGISTER
      window.App.openStaffLeaveSlipPrintPreview = async function(leaveId) {
        const isBn = getIsBn();
        const lv = await dbGet("staffLeaves", leaveId);
        if (!lv) return showToast(isBn ? "ছুটির রেকর্ড পাওয়া যায়নি" : "Leave record not found", "warning");
        const [staff, allLeaves] = await Promise.all([
          lv.staffId ? dbGet("users", lv.staffId) : Promise.resolve(null),
          dbGetAll("staffLeaves")
        ]);
        const curYear = String(lv.startDate || formatDateToYMD(new Date())).slice(0, 4);
        const usedDaysThisYear = (allLeaves || [])
          .filter(x => x && String(x.staffId) === String(lv.staffId) && String(x.startDate || "").startsWith(curYear) && x.leaveType !== "Unpaid Leave")
          .reduce((s, x) => s + (parseInt(x.days, 10) || 1), 0);
        const annualQuota = Math.max(1, parseInt(staff?.annualLeaveQuota, 10) || 14);
        const remQuota = Math.max(0, annualQuota - usedDaysThisYear);
        const shopName = window.App?.settings?.shopName || "বিসমিল্লাহ জেনারেল অ্যান্ড ডিপার্টমেন্টাল স্টোর";
        const shopAddr = window.App?.settings?.shopAddress || "";
        const shopLogo = window.App?.settings?.shopLogo || "";

        window.App.openPrintPreviewModal({
          title: isBn ? `স্টাফ ছুটি অনুমোদন স্লিপ — #${lv.id}` : `Staff Leave Approval Slip — #${lv.id}`,
          docTitle: `Leave_Slip_${lv.id}`,
          defaultFormat: "a4",
          options: { showLogo: true, showCustomer: true, showFooter: true, showSignatures: true, showWatermark: true },
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const isThermal = format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58";
            const showLogo = opts.showLogo !== false;
            const showStaff = opts.showCustomer !== false;
            const showSig = opts.showFooter !== false && opts.showSignatures !== false;

            if (isThermal) {
              return `
                <div class="pos-receipt" style="font-family:'Courier New', monospace; font-size:11.5px; color:#000; padding:4px; font-variant-numeric:tabular-nums;">
                  <div style="text-align:center; border-bottom:1.5px dashed #000; padding-bottom:6px; margin-bottom:6px;">
                    ${showLogo && shopLogo ? `<img src="${shopLogo}" alt="Logo" class="receipt-logo" style="max-height:38px; margin:0 auto 4px; display:block;" />` : ""}
                    <div style="font-size:14px; font-weight:700;">${escapeHtml(shopName)}</div>
                    ${shopAddr ? `<div style="font-size:10px;">${escapeHtml(shopAddr)}</div>` : ""}
                    <div style="font-weight:700; margin-top:3px; border:1px solid #000; padding:2px 6px; display:inline-block;">
                      ${isBn ? "স্টাফ ছুটি অনুমোদন স্লিপ" : "LEAVE APPROVAL SLIP"}
                    </div>
                  </div>
                  ${showStaff ? `
                    <div class="receipt-customer-box" style="margin-bottom:6px; line-height:1.4;">
                      <div><strong>${isBn ? "স্লিপ নং:" : "Slip #:"}</strong> #${escapeHtml(lv.id)}</div>
                      <div><strong>${isBn ? "স্টাফ:" : "Staff:"}</strong> ${escapeHtml(lv.staffName || staff?.name || "-")}</div>
                      <div><strong>${isBn ? "পদবী:" : "Role:"}</strong> ${escapeHtml(staff?.designation || "Staff")}</div>
                    </div>
                  ` : ""}
                  <div style="border-top:1px dashed #000; border-bottom:1px dashed #000; padding:5px 0; margin:5px 0; line-height:1.45;">
                    <div><strong>${isBn ? "ছুটির ধরন:" : "Leave Type:"}</strong> ${escapeHtml(lv.leaveType || "Paid Leave")}</div>
                    <div><strong>${isBn ? "সময়কাল:" : "Period:"}</strong> ${escapeHtml(lv.startDate || "")} → ${escapeHtml(lv.endDate || "")}</div>
                    <div><strong>${isBn ? "মোট দিন:" : "Total Days:"}</strong> ${lv.days || 1} ${isBn ? "দিন" : "Days"}</div>
                    <div><strong>${isBn ? "কারণ:" : "Reason:"}</strong> ${escapeHtml(lv.reason || "-")}</div>
                    <div><strong>${isBn ? "বার্ষিক কোটা:" : "Quota:"}</strong> ${usedDaysThisYear}/${annualQuota} (${isBn ? "বাকি:" : "Rem:"} ${remQuota}d)</div>
                  </div>
                  ${showSig ? `
                    <div class="receipt-footer-sig" style="display:flex; justify-content:space-between; margin-top:22px; font-size:10px;">
                      <span style="border-top:1px dashed #000; padding-top:2px;">${isBn ? "স্টাফের স্বাক্ষর" : "Staff Sig."}</span>
                      <span style="border-top:1px dashed #000; padding-top:2px;">${isBn ? "অনুমোদনকারী" : "Approved By"}</span>
                    </div>
                  ` : ""}
                </div>
              `;
            }

            return `
              <div style="font-family:system-ui, -apple-system, sans-serif; padding:18px; color:#000; border:2px solid #000; border-radius:8px; max-width:650px; margin:0 auto; font-variant-numeric:tabular-nums;">
                ${window.App.buildHrPrintHeaderHtml(
                  isBn ? "স্টাফ ছুটি অনুমোদন স্লিপ ও গেটপাস (LEAVE APPROVAL SLIP)" : "OFFICIAL STAFF LEAVE APPROVAL SLIP",
                  `${isBn ? "স্লিপ নং:" : "Slip No:"} #${escapeHtml(lv.id)} • ${isBn ? "স্ট্যাটাস:" : "Status:"} ✅ ${escapeHtml(lv.status || "Approved")}`,
                  showLogo
                )}
                ${showStaff ? `
                  <div class="receipt-customer-box" style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:12px; background:#f8fafc; padding:10px 14px; border:1px solid #000; border-radius:6px;">
                    <div>
                      <div><strong>${isBn ? "স্টাফের নাম:" : "Staff Name:"}</strong> ${escapeHtml(lv.staffName || staff?.name || "-")}</div>
                      <div><strong>${isBn ? "পদবী ও মোবাইল:" : "Role & Phone:"}</strong> ${escapeHtml(staff?.designation || "Staff")} ${staff?.phone ? `• 📞 ${escapeHtml(staff.phone)}` : ""}</div>
                    </div>
                    <div style="text-align:right;">
                      <div><strong>${isBn ? `বার্ষিক ছুটির কোটা (${curYear}):` : `Annual Quota (${curYear}):`}</strong> ${annualQuota} ${isBn ? "দিন" : "Days"}</div>
                      <div><strong>${isBn ? "ভোগকৃত / অবশিষ্ট ছুটি:" : "Used / Remaining:"}</strong> ${usedDaysThisYear} ${isBn ? "দিন" : "d"} / <strong>${remQuota} ${isBn ? "দিন" : "d"}</strong></div>
                    </div>
                  </div>
                ` : ""}
                <table style="width:100%; border-collapse:collapse; font-size:12.5px; margin-bottom:14px;">
                  <thead>
                    <tr style="background:#f3f4f6;">
                      <th style="border:1px solid #000; padding:8px; text-align:left;">${isBn ? "ছুটির ধরন" : "Leave Type"}</th>
                      <th style="border:1px solid #000; padding:8px; text-align:center;">${isBn ? "শুরুর তারিখ" : "Start Date"}</th>
                      <th style="border:1px solid #000; padding:8px; text-align:center;">${isBn ? "শেষ তারিখ" : "End Date"}</th>
                      <th style="border:1px solid #000; padding:8px; text-align:center;">${isBn ? "মোট দিন" : "Total Days"}</th>
                      <th style="border:1px solid #000; padding:8px; text-align:left;">${isBn ? "ছুটির কারণ" : "Reason"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style="border:1px solid #000; padding:8px; font-weight:700;">${escapeHtml(lv.leaveType || "Paid Leave")}</td>
                      <td style="border:1px solid #000; padding:8px; text-align:center; font-weight:700;">${escapeHtml(lv.startDate || "-")}</td>
                      <td style="border:1px solid #000; padding:8px; text-align:center; font-weight:700;">${escapeHtml(lv.endDate || "-")}</td>
                      <td style="border:1px solid #000; padding:8px; text-align:center; font-weight:700;">${lv.days || 1} ${isBn ? "দিন" : "Days"}</td>
                      <td style="border:1px solid #000; padding:8px;">${escapeHtml(lv.reason || "-")}</td>
                    </tr>
                  </tbody>
                </table>
                ${showSig ? window.App.buildHrPrintSignatureFooterHtml(
                  isBn ? "স্টাফের স্বাক্ষর" : "Staff Signature",
                  isBn ? "এইচআর / ম্যানেজার" : "HR / Manager",
                  isBn ? "অনুমোদনকারী কর্তৃপক্ষ" : "Approved By"
                ) : ""}
              </div>
            `;
          }
        });
      };

      window.App.openStaffLeaveRegisterPrintPreview = async function() {
        const isBn = getIsBn();
        const leavesList = (await dbGetAll("staffLeaves")) || [];
        const searchQ = String(window.App.staffSearchQuery || "").trim().toLowerCase();
        const sortedLeaves = [...leavesList]
          .filter(lv => !searchQ || String(lv.staffName || "").toLowerCase().includes(searchQ) || String(lv.reason || "").toLowerCase().includes(searchQ))
          .sort((a, b) => new Date(b.startDate || b.createdAt || 0) - new Date(a.startDate || a.createdAt || 0));
        const totalDays = sortedLeaves.reduce((s, lv) => s + (parseInt(lv.days, 10) || 1), 0);
        const shopName = window.App?.settings?.shopName || "বিসমিল্লাহ জেনারেল অ্যান্ড ডিপার্টমেন্টাল স্টোর";

        window.App.openPrintPreviewModal({
          title: isBn ? "স্টাফ ছুটি অনুমোদন রেজিস্টার (Staff Leave Register)" : "Staff Leave Register",
          docTitle: `Staff_Leave_Register_${formatDateToYMD(new Date())}`,
          defaultFormat: "a4",
          options: { showLogo: true, showFooter: true, showSignatures: true },
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const isThermal = format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58";
            const showLogo = opts.showLogo !== false;
            const showSig = opts.showFooter !== false && opts.showSignatures !== false;

            if (isThermal) {
              return `
                <div class="pos-receipt" style="font-family:'Courier New', monospace; font-size:11px; color:#000; padding:4px; font-variant-numeric:tabular-nums;">
                  <div style="text-align:center; border-bottom:1.5px dashed #000; padding-bottom:6px; margin-bottom:6px;">
                    <div style="font-size:14px; font-weight:700;">${escapeHtml(shopName)}</div>
                    <div style="font-weight:700; margin-top:3px;">${isBn ? "স্টাফ ছুটি রেজিস্টার" : "STAFF LEAVE REGISTER"}</div>
                  </div>
                  ${sortedLeaves.map((lv, i) => `
                    <div style="border-bottom:1px dotted #000; padding:3px 0;">
                      <div style="font-weight:700;">${i + 1}. ${escapeHtml(lv.staffName || "-")} (${lv.days || 1}d)</div>
                      <div style="font-size:10px;">${escapeHtml(lv.leaveType || "Paid")} • ${escapeHtml(lv.startDate || "")} → ${escapeHtml(lv.endDate || "")}</div>
                    </div>
                  `).join("")}
                  <div style="border-top:1.5px dashed #000; margin-top:6px; padding-top:4px; font-weight:700;">
                    ${isBn ? `মোট ছুটি এন্ট্রি: ${sortedLeaves.length} টি (${totalDays} দিন)` : `Total: ${sortedLeaves.length} records (${totalDays} days)`}
                  </div>
                </div>
              `;
            }

            return `
              <div style="font-family:system-ui, -apple-system, sans-serif; padding:16px; color:#000; border:2px solid #000; border-radius:8px; font-variant-numeric:tabular-nums;">
                ${window.App.buildHrPrintHeaderHtml(
                  isBn ? "স্টাফ ছুটি অনুমোদন ও ভোগকৃত ছুটির রেজিস্টার" : "OFFICIAL STAFF LEAVE APPROVAL REGISTER",
                  `${isBn ? "মোট রেকর্ড:" : "Total Records:"} ${sortedLeaves.length} • ${isBn ? "সর্বমোট ছুটির দিন:" : "Total Leave Days:"} ${totalDays} ${isBn ? "দিন" : "Days"}`,
                  showLogo
                )}
                <table style="width:100%; border-collapse:collapse; font-size:12px;">
                  <thead>
                    <tr style="background:#f3f4f6;">
                      <th style="border:1px solid #000; padding:6px;">#</th>
                      <th style="border:1px solid #000; padding:6px; text-align:left;">${isBn ? "স্টাফের নাম" : "Staff Name"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:left;">${isBn ? "ছুটির ধরন" : "Leave Type"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:center;">${isBn ? "তারিখ (হতে – পর্যন্ত)" : "Date Range"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:center;">${isBn ? "মোট দিন" : "Days"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:left;">${isBn ? "কারণ" : "Reason"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:center;">${isBn ? "স্ট্যাটাস" : "Status"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${sortedLeaves.map((lv, i) => `
                      <tr>
                        <td style="border:1px solid #000; padding:6px; font-weight:700;">${i + 1}</td>
                        <td style="border:1px solid #000; padding:6px; font-weight:700;">${escapeHtml(lv.staffName || "-")}</td>
                        <td style="border:1px solid #000; padding:6px;">${escapeHtml(lv.leaveType || "Paid Leave")}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:center; font-weight:700;">${escapeHtml(lv.startDate || "")} → ${escapeHtml(lv.endDate || "")}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:center; font-weight:700;">${lv.days || 1} ${isBn ? "দিন" : "d"}</td>
                        <td style="border:1px solid #000; padding:6px;">${escapeHtml(lv.reason || "-")}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:center; font-weight:700;">✅ ${escapeHtml(lv.status || "Approved")}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                  <tfoot>
                    <tr style="background:#f3f4f6; font-weight:700;">
                      <td colspan="4" style="border:1px solid #000; padding:7px 6px;">${isBn ? `সর্বমোট ছুটির হিসাব (${sortedLeaves.length} টি এন্ট্রি)` : `Grand Total (${sortedLeaves.length} Entries)`}</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:center;">${totalDays} ${isBn ? "দিন" : "Days"}</td>
                      <td colspan="2" style="border:1px solid #000; padding:7px 6px;"></td>
                    </tr>
                  </tfoot>
                </table>
                ${showSig ? window.App.buildHrPrintSignatureFooterHtml(
                  isBn ? "প্রস্তুতকারীর স্বাক্ষর" : "Prepared By",
                  isBn ? "এইচআর / ম্যানেজার" : "HR / Manager",
                  isBn ? "কর্তৃপক্ষের স্বাক্ষর" : "Authorized Signature"
                ) : ""}
              </div>
            `;
          }
        });
      };

      // 12. TAB 6 REGISTER PRINT: SALARY, ADVANCE & BONUS PAYMENT HISTORY REGISTER
      window.App.openPayrollHistoryRegisterPrint = async function() {
        const isBn = getIsBn();
        const payrollList = (await dbGetAll("staffPayroll")) || [];
        const searchQ = String(window.App.staffSearchQuery || "").trim().toLowerCase();
        const sortedPayroll = [...payrollList]
          .filter(p => !searchQ || String(p.staffName || "").toLowerCase().includes(searchQ) || String(p.id || "").toLowerCase().includes(searchQ) || String(p.payType || "").toLowerCase().includes(searchQ))
          .sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0));
        const totalPaid = sortedPayroll.reduce((s, p) => s + (parseFloat(p.amount) || 0), 0);
        const shopName = window.App?.settings?.shopName || "বিসমিল্লাহ জেনারেল অ্যান্ড ডিপার্টমেন্টাল স্টোর";

        window.App.openPrintPreviewModal({
          title: isBn ? "বেতন, অগ্রিম ও বোনাস পরিশোধের খতিয়ান" : "Salary, Advance & Bonus Payment Register",
          docTitle: `Payroll_Payment_History_${formatDateToYMD(new Date())}`,
          defaultFormat: "a4",
          options: { showLogo: true, showFooter: true, showSignatures: true },
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const wordsStr = window.App.formatPrintMoneyInWords(totalPaid, isBn);
            const isThermal = format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58";
            const showLogo = opts.showLogo !== false;
            const showSig = opts.showFooter !== false && opts.showSignatures !== false;

            if (isThermal) {
              return `
                <div class="pos-receipt" style="font-family:'Courier New', monospace; font-size:11px; color:#000; padding:4px; font-variant-numeric:tabular-nums;">
                  <div style="text-align:center; border-bottom:1.5px dashed #000; padding-bottom:6px; margin-bottom:6px;">
                    <div style="font-size:14px; font-weight:700;">${escapeHtml(shopName)}</div>
                    <div style="font-weight:700; margin-top:3px;">${isBn ? "বেতন ও অগ্রিম খতিয়ান" : "PAYROLL HISTORY"}</div>
                  </div>
                  ${sortedPayroll.map((p, i) => `
                    <div style="border-bottom:1px dotted #000; padding:3px 0; display:flex; justify-content:space-between;">
                      <div>
                        <div style="font-weight:700;">${i + 1}. ${escapeHtml(p.staffName || "-")}</div>
                        <div style="font-size:10px;">${escapeHtml((p.date || "").split("T")[0])} • ${escapeHtml(p.payType || "Salary")}</div>
                      </div>
                      <div style="font-weight:700;">${formatMoney(p.amount || 0)}</div>
                    </div>
                  `).join("")}
                  <div style="border-top:1.5px dashed #000; margin-top:6px; padding-top:4px; font-weight:700; display:flex; justify-content:space-between;">
                    <span>${isBn ? "সর্বমোট পরিশোধিত:" : "Total Paid:"}</span>
                    <span>${formatMoney(totalPaid)}</span>
                  </div>
                </div>
              `;
            }

            return `
              <div style="font-family:system-ui, -apple-system, sans-serif; padding:16px; color:#000; border:2px solid #000; border-radius:8px; font-variant-numeric:tabular-nums;">
                ${window.App.buildHrPrintHeaderHtml(
                  isBn ? "স্টাফ বেতন, অগ্রিম ও বোনাস পরিশোধের খতিয়ান রেজিস্টার" : "STAFF SALARY, ADVANCE & BONUS PAYMENT HISTORY REGISTER",
                  `${isBn ? "মোট ভাউচার:" : "Total Vouchers:"} ${sortedPayroll.length} • ${isBn ? "সর্বমোট পরিশোধিত:" : "Total Disbursed:"} ${formatMoney(totalPaid)}`,
                  showLogo
                )}
                <table style="width:100%; border-collapse:collapse; font-size:12px; margin-bottom:10px;">
                  <thead>
                    <tr style="background:#f3f4f6;">
                      <th style="border:1px solid #000; padding:6px;">#</th>
                      <th style="border:1px solid #000; padding:6px; text-align:left;">${isBn ? "তারিখ ও স্লিপ নং" : "Date & Slip #"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:left;">${isBn ? "স্টাফের নাম" : "Staff Name"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:left;">${isBn ? "পেমেন্টের ধরন ও মাস" : "Type & Month"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:center;">${isBn ? "মাধ্যম" : "Method"}</th>
                      <th style="border:1px solid #000; padding:6px; text-align:right;">${isBn ? "পরিশোধিত টাকা" : "Paid Amount"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${sortedPayroll.map((p, i) => `
                      <tr>
                        <td style="border:1px solid #000; padding:6px; font-weight:700;">${i + 1}</td>
                        <td style="border:1px solid #000; padding:6px;">
                          <div style="font-weight:700;">${escapeHtml((p.date || "").split("T")[0])}</div>
                          <div style="font-size:10px; font-family:monospace;">#${escapeHtml(p.id)}</div>
                        </td>
                        <td style="border:1px solid #000; padding:6px; font-weight:700;">${escapeHtml(p.staffName || "-")}</td>
                        <td style="border:1px solid #000; padding:6px;">
                          <span style="font-weight:700;">${escapeHtml(p.payType || "Salary")}</span>
                          ${p.month ? `<span style="font-size:10.5px; color:#333;"> (${escapeHtml(p.month)})</span>` : ""}
                        </td>
                        <td style="border:1px solid #000; padding:6px; text-align:center;">${escapeHtml(p.paymentMethod || "Cash")}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:right; font-weight:700;">${formatMoney(p.amount || 0)}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                  <tfoot>
                    <tr style="background:#f3f4f6; font-weight:700;">
                      <td colspan="5" style="border:1px solid #000; padding:7px 6px;">${isBn ? `সর্বমোট পরিশোধিত টাকা (${sortedPayroll.length} টি ভাউচার)` : `Grand Total Disbursed (${sortedPayroll.length} Vouchers)`}</td>
                      <td style="border:1px solid #000; padding:7px 6px; text-align:right;">${formatMoney(totalPaid)}</td>
                    </tr>
                  </tfoot>
                </table>
                <div style="border:1px dashed #000; padding:6px 10px; border-radius:6px; font-size:11.5px; background:#fafafa;">
                  <strong>🗣️ ${isBn ? "কথায়:" : "In Words:"}</strong> ${escapeHtml(wordsStr)}
                </div>
                ${showSig ? window.App.buildHrPrintSignatureFooterHtml(
                  isBn ? "প্রস্তুতকারীর স্বাক্ষর" : "Prepared By",
                  isBn ? "হিসাবরক্ষক / ক্যাশিয়ার" : "Accounts / Cashier",
                  isBn ? "কর্তৃপক্ষের স্বাক্ষর" : "Authorized Signature"
                ) : ""}
              </div>
            `;
          }
        });
      };

      // 13. SINGLE STAFF COMPLETE FINANCIAL LEDGER, LOANS & PAYMENT STATEMENT PRINT
      window.App.openStaffFullLedgerPrintPreview = async function(staffId, monthStr) {
        const isBn = getIsBn();
        const [staff, attendanceList, payrollList, loansList, leavesList, salesList, invoicesList, bankAccounts] = await Promise.all([
          dbGet("users", staffId),
          dbGetAll("staffAttendance"),
          dbGetAll("staffPayroll"),
          dbGetAll("staffLoans"),
          dbGetAll("staffLeaves"),
          dbGetAll("sales"),
          dbGetAll("invoices"),
          dbGetAll("bankAccounts")
        ]);
        if (!staff) return;
        const month = monthStr || window.App.staffSalarySheetMonth || formatDateToYMD(new Date()).slice(0, 7);
        const c = window.App.computeStaffMonthlyPayrollSummary(staff, month, attendanceList, payrollList, loansList, leavesList, [...(salesList || []), ...(invoicesList || [])]);
        const staffPayments = (payrollList || [])
          .filter(p => String(p.staffId) === String(staffId))
          .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
        const staffLoans = (loansList || [])
          .filter(l => String(l.staffId) === String(staffId))
          .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

        const totalLifetimePaid = staffPayments.reduce((s, p) => s + (parseFloat(p.amount) || 0), 0);
        const totalLoanIssued = staffLoans.reduce((s, l) => s + (parseFloat(l.loanAmount) || 0), 0);
        const totalLoanRem = staffLoans.reduce((s, l) => s + (parseFloat(l.remainingBalance ?? l.loanAmount) || 0), 0);
        const shopName = window.App?.settings?.shopName || "বিসমিল্লাহ জেনারেল অ্যান্ড ডিপার্টমেন্টাল স্টোর";

        window.App.openPrintPreviewModal({
          title: isBn ? `একক স্টাফ পূর্ণাঙ্গ আর্থিক খতিয়ান — ${staff.name || staff.username}` : `Staff Full Financial Ledger — ${staff.name || staff.username}`,
          docTitle: `Staff_Ledger_${staff.id}_${month}`,
          defaultFormat: "a4",
          options: { showLogo: true, showCustomer: true, showFooter: true, showSignatures: true, showWatermark: true },
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const wordsStr = window.App.formatPrintMoneyInWords(totalLifetimePaid, isBn);
            const isThermal = format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58";
            const showLogo = opts.showLogo !== false;
            const showStaff = opts.showCustomer !== false;
            const showSig = opts.showFooter !== false && opts.showSignatures !== false;

            if (isThermal) {
              return `
                <div class="pos-receipt" style="font-family:'Courier New', monospace; font-size:11px; color:#000; padding:4px; font-variant-numeric:tabular-nums;">
                  <div style="text-align:center; border-bottom:1.5px dashed #000; padding-bottom:6px; margin-bottom:6px;">
                    <div style="font-size:14px; font-weight:700;">${escapeHtml(shopName)}</div>
                    <div style="font-weight:700; margin-top:3px;">${isBn ? "একক স্টাফ আর্থিক খতিয়ান" : "STAFF FINANCIAL LEDGER"}</div>
                  </div>
                  <div style="margin-bottom:6px; line-height:1.4;">
                    <div><strong>${isBn ? "স্টাফ:" : "Staff:"}</strong> ${escapeHtml(staff.name || staff.username)} (${escapeHtml(staff.designation || "Staff")})</div>
                    <div><strong>${isBn ? "মূল বেতন:" : "Base:"}</strong> ${formatMoney(c.baseSalary)} | <strong>${isBn ? "চলতি বকেয়া:" : "Month Due:"}</strong> ${formatMoney(c.remainingSalaryDue)}</div>
                    <div><strong>${isBn ? "লোন বকেয়া:" : "Loan Due:"}</strong> ${formatMoney(totalLoanRem)}</div>
                  </div>
                  <div style="border-top:1px dashed #000; padding-top:4px; font-weight:700;">${isBn ? "পেমেন্ট ইতিহাস:" : "Payments:"}</div>
                  ${staffPayments.slice(0, 15).map(p => `
                    <div style="display:flex; justify-content:space-between; border-bottom:1px dotted #000; padding:2px 0;">
                      <span>${escapeHtml((p.date || "").split("T")[0])} (${escapeHtml(p.payType || "Sal")})</span>
                      <span style="font-weight:700;">${formatMoney(p.amount || 0)}</span>
                    </div>
                  `).join("")}
                  <div style="border-top:1.5px dashed #000; margin-top:5px; padding-top:4px; font-weight:700; display:flex; justify-content:space-between;">
                    <span>${isBn ? "সর্বমোট পরিশোধ:" : "Total Paid:"}</span>
                    <span>${formatMoney(totalLifetimePaid)}</span>
                  </div>
                </div>
              `;
            }

            return `
              <div style="font-family:system-ui, -apple-system, sans-serif; padding:16px; color:#000; border:2px solid #000; border-radius:8px; font-variant-numeric:tabular-nums;">
                ${window.App.buildHrPrintHeaderHtml(
                  isBn ? `একক স্টাফ পূর্ণাঙ্গ আর্থিক খতিয়ান ও লোন স্টেটমেন্ট (${month})` : `SINGLE STAFF COMPLETE FINANCIAL LEDGER & LOAN STATEMENT (${month})`,
                  `${isBn ? "স্টাফ আইডি:" : "Staff ID:"} #${escapeHtml(staff.id)} • ${isBn ? "প্রিন্ট তারিখ:" : "Printed:"} ${formatDateToYMD(new Date())}`,
                  showLogo
                )}
                ${showStaff ? `
                  <div class="receipt-customer-box" style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:12px; background:#f8fafc; padding:10px 14px; border:1px solid #000; border-radius:6px; gap:10px; flex-wrap:wrap;">
                    <div>
                      <div><strong>${isBn ? "স্টাফের নাম ও পদবী:" : "Staff Name & Role:"}</strong> ${escapeHtml(staff.name || staff.username)} (${escapeHtml(staff.designation || "Staff")})</div>
                      <div><strong>${isBn ? "মোবাইল:" : "Phone:"}</strong> ${escapeHtml(staff.phone || "-")} • <strong>${isBn ? "ডিউটি শিফট:" : "Shift:"}</strong> ${escapeHtml(staff.shiftStart || "09:00")}–${escapeHtml(staff.shiftEnd || "21:00")}</div>
                      <div><strong>${isBn ? "মাসিক মূল বেতন:" : "Base Salary:"}</strong> ${formatMoney(c.baseSalary)} • <strong>${isBn ? "কমিশন হার:" : "Commission:"}</strong> ${c.commPct}%</div>
                    </div>
                    <div style="text-align:right;">
                      <div><strong>${isBn ? `চলতি মাসের নিট প্রদেয় (${month}):` : `Month Net Payable (${month}):`}</strong> ${formatMoney(c.netPayable)}</div>
                      <div><strong>${isBn ? "চলতি মাসের বকেয়া বেতন:" : "Current Month Salary Due:"}</strong> <strong>${formatMoney(c.remainingSalaryDue)}</strong></div>
                      <div><strong>${isBn ? "চলমান লোন বকেয়া:" : "Active Loan Balance:"}</strong> <strong>${formatMoney(totalLoanRem)}</strong></div>
                    </div>
                  </div>
                ` : ""}

                ${staffLoans.length > 0 ? `
                  <div style="font-size:12px; font-weight:700; margin:8px 0 4px;">🏦 ${isBn ? "স্টাফ লোন ও কিস্তি আদায়ের বিবরণী" : "Staff Loans & EMI Statement"}</div>
                  <table style="width:100%; border-collapse:collapse; font-size:11.5px; margin-bottom:12px;">
                    <thead>
                      <tr style="background:#f3f4f6;">
                        <th style="border:1px solid #000; padding:5px; text-align:left;">${isBn ? "লোন নং ও তারিখ" : "Loan # & Date"}</th>
                        <th style="border:1px solid #000; padding:5px; text-align:left;">${isBn ? "বিবরণ" : "Notes"}</th>
                        <th style="border:1px solid #000; padding:5px; text-align:right;">${isBn ? "প্রদত্ত ঋণ" : "Loan Amt"}</th>
                        <th style="border:1px solid #000; padding:5px; text-align:right;">${isBn ? "মাসিক কিস্তি" : "Monthly EMI"}</th>
                        <th style="border:1px solid #000; padding:5px; text-align:right;">${isBn ? "আদায়কৃত" : "Recovered"}</th>
                        <th style="border:1px solid #000; padding:5px; text-align:right;">${isBn ? "বর্তমান বকেয়া" : "Remaining"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${staffLoans.map(l => {
                        const tot = Math.max(0, parseFloat(l.loanAmount) || 0);
                        const rem = Math.max(0, parseFloat(l.remainingBalance ?? l.loanAmount) || 0);
                        const rec = Math.max(0, tot - rem);
                        return `
                          <tr>
                            <td style="border:1px solid #000; padding:5px; font-weight:700;">#${escapeHtml(l.id)} (${escapeHtml((l.date || "").split("T")[0])})</td>
                            <td style="border:1px solid #000; padding:5px;">${escapeHtml(l.notes || "-")}</td>
                            <td style="border:1px solid #000; padding:5px; text-align:right; font-weight:700;">${formatMoney(tot)}</td>
                            <td style="border:1px solid #000; padding:5px; text-align:right;">${formatMoney(l.monthlyEmi || l.monthlyInstallment || 0)}</td>
                            <td style="border:1px solid #000; padding:5px; text-align:right;">${formatMoney(rec)}</td>
                            <td style="border:1px solid #000; padding:5px; text-align:right; font-weight:700;">${formatMoney(rem)}</td>
                          </tr>
                        `;
                      }).join("")}
                    </tbody>
                    <tfoot>
                      <tr style="background:#f3f4f6; font-weight:700;">
                        <td colspan="2" style="border:1px solid #000; padding:6px;">${isBn ? "সর্বমোট লোন হিসাব" : "Total Loans"}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:right;">${formatMoney(totalLoanIssued)}</td>
                        <td style="border:1px solid #000; padding:6px;"></td>
                        <td style="border:1px solid #000; padding:6px; text-align:right;">${formatMoney(Math.max(0, totalLoanIssued - totalLoanRem))}</td>
                        <td style="border:1px solid #000; padding:6px; text-align:right;">${formatMoney(totalLoanRem)}</td>
                      </tr>
                    </tfoot>
                  </table>
                ` : ""}

                <div style="font-size:12px; font-weight:700; margin:8px 0 4px;">📜 ${isBn ? "বেতন, অগ্রিম ও বোনাস পরিশোধের পূর্ণাঙ্গ খতিয়ান" : "Complete Salary, Advance & Bonus Payment Ledger"}</div>
                <table style="width:100%; border-collapse:collapse; font-size:11.5px; margin-bottom:10px;">
                  <thead>
                    <tr style="background:#f3f4f6;">
                      <th style="border:1px solid #000; padding:5px;">#</th>
                      <th style="border:1px solid #000; padding:5px; text-align:left;">${isBn ? "তারিখ ও স্লিপ নং" : "Date & Slip #"}</th>
                      <th style="border:1px solid #000; padding:5px; text-align:left;">${isBn ? "পেমেন্টের ধরন ও মাস" : "Type & Month"}</th>
                      <th style="border:1px solid #000; padding:5px; text-align:left;">${isBn ? "মাধ্যম ও অ্যাকাউন্ট" : "Method & Account"}</th>
                      <th style="border:1px solid #000; padding:5px; text-align:left;">${isBn ? "মন্তব্য" : "Notes"}</th>
                      <th style="border:1px solid #000; padding:5px; text-align:right;">${isBn ? "পরিশোধিত টাকা" : "Paid Amount"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${staffPayments.length === 0 ? `
                      <tr><td colspan="6" style="border:1px solid #000; padding:12px; text-align:center;">${isBn ? "কোনো পেমেন্ট রেকর্ড পাওয়া যায়নি" : "No payment records found"}</td></tr>
                    ` : staffPayments.map((p, idx) => {
                      const acc = (bankAccounts || []).find(a => a.id === p.bankAccountId);
                      return `
                        <tr>
                          <td style="border:1px solid #000; padding:5px; font-weight:700;">${idx + 1}</td>
                          <td style="border:1px solid #000; padding:5px; font-weight:700;">${escapeHtml((p.date || "").split("T")[0])} (#${escapeHtml(p.id)})</td>
                          <td style="border:1px solid #000; padding:5px; font-weight:700;">${escapeHtml(p.payType || "Salary")} ${p.month ? `(${escapeHtml(p.month)})` : ""}</td>
                          <td style="border:1px solid #000; padding:5px;">${escapeHtml(p.paymentMethod || "Cash")}${acc ? ` (${escapeHtml(acc.bankName)})` : ""}</td>
                          <td style="border:1px solid #000; padding:5px;">${escapeHtml(p.notes || "-")}</td>
                          <td style="border:1px solid #000; padding:5px; text-align:right; font-weight:700;">${formatMoney(p.amount || 0)}</td>
                        </tr>
                      `;
                    }).join("")}
                  </tbody>
                  <tfoot>
                    <tr style="background:#f3f4f6; font-weight:700;">
                      <td colspan="5" style="border:1px solid #000; padding:6px;">${isBn ? `সর্বমোট পরিশোধিত বেতন ও ভাতা (${staffPayments.length} টি ভাউচার)` : `Total Disbursed (${staffPayments.length} Vouchers)`}</td>
                      <td style="border:1px solid #000; padding:6px; text-align:right;">${formatMoney(totalLifetimePaid)}</td>
                    </tr>
                  </tfoot>
                </table>

                <div style="border:1px dashed #000; padding:6px 10px; border-radius:6px; font-size:11.5px; background:#fafafa;">
                  <strong>🗣️ ${isBn ? "কথায় (সর্বমোট পরিশোধিত):" : "In Words (Total Paid):"}</strong> ${escapeHtml(wordsStr)}
                </div>

                ${showSig ? window.App.buildHrPrintSignatureFooterHtml(
                  isBn ? "স্টাফের স্বাক্ষর" : "Staff Signature",
                  isBn ? "হিসাবরক্ষক / এইচআর" : "Accounts / HR",
                  isBn ? "কর্তৃপক্ষের স্বাক্ষর" : "Authorized Signature"
                ) : ""}
              </div>
            `;
          }
        });
      };

      // --------------------------------------------------------------------------
      // 2. PRICE QUOTATIONS & ESTIMATES MODULE (প্রাইস কোটেশন ও এস্টিমেট)
      // --------------------------------------------------------------------------
      window.App.quotationSearchQuery = window.App.quotationSearchQuery || "";
      window.App.quotationStatusFilter = window.App.quotationStatusFilter || "All";

      window.App.onQuotationSearch = function(val) {
        window.App.quotationSearchQuery = String(val || "");
        if (typeof window.App.setActivePage === "function") window.App.setActivePage("quotations_list", 1);
        window.App.renderQuotationsView().then(() => {
          const inp = document.getElementById("qtnSearchInput");
          if (inp) {
            inp.focus();
            const len = inp.value.length;
            try { inp.setSelectionRange(len, len); } catch (_) {}
          }
        });
      };

      window.App.renderQuotationsView = async function(container) {
        if (!container) container = document.getElementById("viewContainer");
        if (!container) return;
        const isBn = getIsBn();
        const quotations = (await dbGetAll("quotations")) || [];
        quotations.sort((a, b) => new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0));

        const pendingCount = quotations.filter(q => q.status !== "Converted").length;
        const convertedCount = quotations.filter(q => q.status === "Converted").length;
        const totalQuotedVal = quotations.reduce((s, q) => s + (parseFloat(q.netTotal) || 0), 0);

        const qSearch = (window.App.quotationSearchQuery || "").trim().toLowerCase();
        const qStatus = window.App.quotationStatusFilter || "All";
        const filteredQuotations = quotations.filter(q => {
          if (qStatus === "Pending" && q.status === "Converted") return false;
          if (qStatus === "Converted" && q.status !== "Converted") return false;
          if (qSearch) {
            const hay = `${q.id || ""} ${q.customerName || ""} ${q.customerPhone || ""}`.toLowerCase();
            if (!hay.includes(qSearch)) return false;
          }
          return true;
        });

        if (!window.App._paginationCallbacks) window.App._paginationCallbacks = {};
        window.App._paginationCallbacks["quotations_list"] = () => window.App.renderQuotationsView();
        const { pagedItems: pagedQuotations, paginationHtml: qtnPaginationHtml } = window.App.paginate(filteredQuotations, "quotations_list");

        container.innerHTML = `
          <div class="card" style="margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
              <div>
                <h2 style="font-size:17px; font-weight:700; margin:0;">📄 ${isBn ? "প্রাইস কোটেশন ও প্রাক্কলন মেমো (Quotations)" : "Price Quotations & Estimates"}</h2>
                <div style="font-size:12px; color:var(--text-muted);">${isBn ? "স্টক ও ক্যাশ অপরিবর্তিত রেখে কাস্টমারকে দরপত্র দিন এবং এক ক্লিকে POS বিলে রূপান্তর করুন" : "Create customer price estimates without deducting stock and convert to POS sale in 1 click"}</div>
              </div>
              <button class="btn btn-sm btn-primary" onclick="App.openCreateQuotationModal()">
                ➕ ${isBn ? "নতুন কোটেশন তৈরি করুন" : "New Quotation"}
              </button>
            </div>

            <div class="grid-3" style="margin-bottom:14px;">
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "মোট কোটেশন সংখ্যা" : "Total Quotations"}</div>
                <div style="font-size:18px; font-weight:700;">${quotations.length} (${isBn ? "অপেক্ষমাণ:" : "Pending:"} ${pendingCount})</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "বিক্রয়ে রূপান্তরিত" : "Converted to Sales"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--success);">${convertedCount}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "মোট প্রাক্কলিত মূল্য" : "Total Quoted Value"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--primary);">${formatMoney(totalQuotedVal)}</div>
              </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${[
                  { k: "All", l: isBn ? `সকল (${quotations.length})` : `All (${quotations.length})` },
                  { k: "Pending", l: isBn ? `⏳ অপেক্ষমাণ (${pendingCount})` : `Pending (${pendingCount})` },
                  { k: "Converted", l: isBn ? `✅ বিক্রয়ে রূপান্তরিত (${convertedCount})` : `Converted (${convertedCount})` }
                ].map(st => `
                  <button type="button" class="btn btn-xs ${qStatus === st.k ? 'btn-primary' : 'btn-outline'}" onclick="window.App.quotationStatusFilter='${st.k}'; window.App.setActivePage('quotations_list', 1); App.renderQuotationsView();">
                    ${st.l}
                  </button>
                `).join("")}
              </div>
              <input type="text" id="qtnSearchInput" class="form-control" style="max-width:260px; height:34px; font-size:12px;" placeholder="${isBn ? '🔍 কোটেশন নং, কাস্টমার বা মোবাইল...' : '🔍 Search quotation, customer...'}" value="${escapeHtml(window.App.quotationSearchQuery || '')}" oninput="App.onQuotationSearch(this.value)" />
            </div>

            <div style="overflow-x:auto;">
              <table class="data-table" style="width:100%; border-collapse:collapse; font-size:12.5px;">
                <thead>
                  <tr style="background:var(--bg-surface-alt); text-align:left;">
                    <th style="padding:9px;">${isBn ? "কোটেশন নং ও তারিখ" : "Quotation No & Date"}</th>
                    <th style="padding:9px;">${isBn ? "কাস্টমার" : "Customer"}</th>
                    <th style="padding:9px; text-align:center;">${isBn ? "পণ্য সংখ্যা" : "Items"}</th>
                    <th style="padding:9px; text-align:right;">${isBn ? "মোট প্রাক্কলিত টাকা" : "Net Total"}</th>
                    <th style="padding:9px; text-align:center;">${isBn ? "স্ট্যাটাস" : "Status"}</th>
                    <th style="padding:9px; text-align:center;">${isBn ? "অ্যাকশন" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedQuotations.length === 0 ? `
                    <tr><td colspan="6" style="padding:24px; text-align:center; color:var(--text-muted);">${isBn ? "কোনো কোটেশন পাওয়া যায়নি। উপরে 'নতুন কোটেশন তৈরি করুন' বাটনে ক্লিক করুন।" : "No quotations created yet."}</td></tr>
                  ` : pagedQuotations.map(q => `
                    <tr style="border-bottom:1px solid var(--border-color);">
                      <td style="padding:9px;">
                        <div style="font-weight:700; font-family:monospace;">#${escapeHtml(q.id)}</div>
                        <div style="font-size:11px; color:var(--text-muted);">${escapeHtml((q.date || "").split("T")[0])} ${q.validUntil ? `• ${isBn ? "মেয়াদ:" : "Valid:"} ${escapeHtml(q.validUntil)}` : ""}</div>
                      </td>
                      <td style="padding:9px;">
                        <div style="font-weight:700;">${escapeHtml(q.customerName || "Walk-in Customer")}</div>
                        <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(q.customerPhone || "")}</div>
                      </td>
                      <td style="padding:9px; text-align:center; font-weight:700;">${(q.items || []).length}</td>
                      <td style="padding:9px; text-align:right; font-weight:700; color:var(--primary);">${formatMoney(q.netTotal || 0)}</td>
                      <td style="padding:9px; text-align:center;">
                        <span style="font-weight:700; color:${q.status === 'Converted' ? 'var(--success)' : 'var(--warning)'};">
                          ${q.status === "Converted" ? (isBn ? "✅ বিক্রয়ে রূপান্তরিত" : "✅ Converted") : (isBn ? "⏳ অপেক্ষমাণ" : "⏳ Pending")}
                        </span>
                      </td>
                      <td style="padding:9px; text-align:center;">
                        <div style="display:flex; gap:5px; justify-content:center; flex-wrap:wrap;">
                          <button class="btn btn-xs btn-primary" onclick="App.convertQuotationToPosSale('${q.id}')" title="${isBn ? 'এক ক্লিকে POS কার্টে লোড করুন' : 'Convert to POS Sale'}">🛒 ${isBn ? "POS বিলে রূপান্তর" : "To POS"}</button>
                          <button class="btn btn-xs btn-outline" onclick="App.openQuotationPrintPreview('${q.id}')">🖨️ ${isBn ? "প্রিন্ট" : "Print"}</button>
                          <button class="btn btn-xs btn-outline c-danger" onclick="App.deleteQuotationRecord('${q.id}')">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:10px;">${qtnPaginationHtml}</div>
          </div>
        `;
      };

      window.App.openCreateQuotationModal = async function() {
        const isBn = getIsBn();
        const [products, customers] = await Promise.all([
          dbGetAll("products"),
          dbGetAll("customers")
        ]);
        window.App._quoteCatalog = (products || []).filter(p => p.status !== "Inactive");
        const validDate = formatDateToYMD(new Date(Date.now() + 7 * 86400000));

        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">📄 ${isBn ? "নতুন প্রাইস কোটেশন / এস্টিমেট তৈরি" : "Create Price Quotation / Estimate"}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:740px;">
            <form onsubmit="event.preventDefault(); App.submitCreateQuotation();">
              <div class="grid-3">
                <div class="form-group">
                  <label class="form-label">${isBn ? "কাস্টমারের নাম *:" : "Customer Name *:"}</label>
                  <input type="text" id="qtnCustName" list="qtnCustList" class="form-control" placeholder="${isBn ? 'কাস্টমার বা প্রতিষ্ঠানের নাম' : 'Customer / Company Name'}" required />
                  <datalist id="qtnCustList">
                    ${(customers || []).map(c => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.phone || '')}</option>`).join("")}
                  </datalist>
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "মোবাইল নম্বর:" : "Phone:"}</label>
                  <input type="text" id="qtnCustPhone" class="form-control" placeholder="01XXXXXXXXX" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "কোটেশনের মেয়াদ (Valid Until):" : "Valid Until:"}</label>
                  <input type="date" id="qtnValidUntil" class="form-control" value="${validDate}" />
                </div>
              </div>

              <div style="margin:10px 0 6px 0; display:flex; justify-content:space-between; align-items:center;">
                <span style="font-size:12.5px; font-weight:700;">📦 ${isBn ? "পণ্যের তালিকা ও দর" : "Quoted Items & Rates"}</span>
                <button type="button" class="btn btn-xs btn-outline" onclick="App.addQuotationLineRow()">➕ ${isBn ? "আরেকটি পণ্য যোগ করুন" : "Add Item Row"}</button>
              </div>

              <div id="qtnLinesContainer" style="display:flex; flex-direction:column; gap:6px; max-height:240px; overflow-y:auto; margin-bottom:10px;"></div>

              <div class="grid-2" style="align-items:center; background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px;">
                <div class="form-group" style="margin:0;">
                  <label class="form-label">${isBn ? "বিশেষ ছাড় / Discount (৳):" : "Discount (৳):"}</label>
                  <input type="number" step="any" min="0" id="qtnDiscount" class="form-control" value="0" oninput="App.recalcQuotationFormTotal()" />
                </div>
                <div style="text-align:right;">
                  <div style="font-size:11.5px; color:var(--text-muted); font-weight:700;">${isBn ? "সর্বমোট প্রাক্কলিত বিল:" : "Estimated Net Total:"}</div>
                  <div id="qtnNetTotalDisplay" style="font-size:20px; font-weight:700; color:var(--primary);">৳0.00</div>
                </div>
              </div>

              <div class="form-group" style="margin-top:8px;">
                <label class="form-label">${isBn ? "শর্তাবলী / নোট (ঐচ্ছিক):" : "Terms & Notes:"}</label>
                <input type="text" id="qtnNotes" class="form-control" placeholder="${isBn ? 'যেমন: ডেলিভারি চার্জ আলাদা, মূল্য ৭ দিন পর্যন্ত কার্যকর থাকবে' : 'e.g. Prices valid for 7 days'}" />
              </div>

              <button type="submit" class="btn btn-primary btn-block" style="margin-top:10px; font-weight:700;">
                ✅ ${isBn ? "কোটেশন সংরক্ষণ করুন" : "Save Quotation"}
              </button>
            </form>
          </div>
        `;
        window.App.openModal(html);
        window.App.addQuotationLineRow();
      };

      window.App.addQuotationLineRow = function() {
        const box = document.getElementById("qtnLinesContainer");
        if (!box) return;
        const prods = window.App._quoteCatalog || [];
        const row = document.createElement("div");
        row.className = "qtn-line-row";
        row.style.cssText = "display:grid; grid-template-columns:2fr 85px 110px 32px; gap:6px; align-items:center;";
        const isBn = getIsBn();
        row.innerHTML = `
          <select class="form-control qtn-prod-sel" onchange="App.onQuotationProdSelect(this)" required>
            <option value="">${isBn ? "-- পণ্য নির্বাচন করুন --" : "-- Select Product --"}</option>
            ${prods.map(p => `<option value="${p.id}" data-price="${parseFloat(p.sellingPrice) || 0}" data-name="${escapeHtml(p.name)}" data-unit="${escapeHtml(p.unit || 'pcs')}">${escapeHtml(p.name)} (${formatMoney(p.sellingPrice || 0)})</option>`).join("")}
          </select>
          <input type="number" step="any" min="0.01" class="form-control qtn-qty-inp" value="1" placeholder="${isBn ? "পরিমাণ" : "Qty"}" oninput="App.recalcQuotationFormTotal()" required />
          <input type="number" step="any" min="0" class="form-control qtn-price-inp" value="0" placeholder="${isBn ? "একক দর" : "Unit Price"}" oninput="App.recalcQuotationFormTotal()" required />
          <button type="button" class="btn btn-xs btn-outline c-danger" onclick="this.parentElement.remove(); App.recalcQuotationFormTotal();">✕</button>
        `;
        box.appendChild(row);
      };

      window.App.onQuotationProdSelect = function(selEl) {
        const opt = selEl.options[selEl.selectedIndex];
        const row = selEl.closest(".qtn-line-row");
        if (opt && row) {
          const priceInp = row.querySelector(".qtn-price-inp");
          if (priceInp) priceInp.value = parseFloat(opt.getAttribute("data-price")) || 0;
        }
        window.App.recalcQuotationFormTotal();
      };

      window.App.recalcQuotationFormTotal = function() {
        let subTotal = 0;
        document.querySelectorAll(".qtn-line-row").forEach(row => {
          const q = parseFloat(row.querySelector(".qtn-qty-inp")?.value) || 0;
          const p = parseFloat(row.querySelector(".qtn-price-inp")?.value) || 0;
          subTotal += q * p;
        });
        const disc = parseFloat(document.getElementById("qtnDiscount")?.value) || 0;
        const net = Math.max(0, subTotal - disc);
        const disp = document.getElementById("qtnNetTotalDisplay");
        if (disp) disp.textContent = formatMoney(net);
      };

      window.App.submitCreateQuotation = async function() {
        const isBn = getIsBn();
        const customerName = (document.getElementById("qtnCustName")?.value || "").trim();
        const customerPhone = (document.getElementById("qtnCustPhone")?.value || "").trim();
        const validUntil = document.getElementById("qtnValidUntil")?.value || "";
        const discount = parseFloat(document.getElementById("qtnDiscount")?.value) || 0;
        const notes = (document.getElementById("qtnNotes")?.value || "").trim();

        const items = [];
        document.querySelectorAll(".qtn-line-row").forEach(row => {
          const sel = row.querySelector(".qtn-prod-sel");
          const opt = sel ? sel.options[sel.selectedIndex] : null;
          const productId = sel ? sel.value : "";
          const quantity = parseFloat(row.querySelector(".qtn-qty-inp")?.value) || 0;
          const price = parseFloat(row.querySelector(".qtn-price-inp")?.value) || 0;
          if (productId && quantity > 0) {
            items.push({
              productId,
              name: opt ? (opt.getAttribute("data-name") || opt.text) : "Product",
              unit: opt ? (opt.getAttribute("data-unit") || "pcs") : "pcs",
              quantity,
              price,
              total: quantity * price
            });
          }
        });

        if (!customerName || items.length === 0) {
          showToast(isBn ? "কাস্টমারের নাম এবং অন্তত ১টি পণ্য যোগ করুন" : "Enter customer and at least 1 item", "warning");
          return;
        }

        const subTotal = items.reduce((s, i) => s + i.total, 0);
        const netTotal = Math.max(0, subTotal - discount);
        const nowIso = new Date().toISOString();
        const qtn = {
          id: "QTN-" + Date.now().toString().slice(-6),
          customerName,
          customerPhone,
          validUntil,
          items,
          subTotal,
          discount,
          netTotal,
          notes,
          status: "Pending",
          date: nowIso,
          createdAt: nowIso
        };

        await dbPut("quotations", qtn);
        window.App.closeModal();
        showToast(isBn ? "কোটেশন সংরক্ষিত হয়েছে" : "Quotation saved", "success");
        if (window.App.currentView === "quotations") window.App.renderQuotationsView();
      };

      window.App.convertQuotationToPosSale = async function(qtnId) {
        const isBn = getIsBn();
        const qtn = await dbGet("quotations", qtnId);
        if (!qtn) return;
        const products = await dbGetAll("products");
        const prodMap = {};
        (products || []).forEach(p => { prodMap[String(p.id)] = p; });

        window.App.cart = (qtn.items || []).map(it => {
          const p = prodMap[String(it.productId)];
          return {
            productId: it.productId,
            name: it.name,
            price: parseFloat(it.price) || 0,
            purchasePrice: p ? (parseFloat(p.purchasePrice) || 0) : 0,
            unit: it.unit || (p ? p.unit : "pcs") || "pcs",
            quantity: parseFloat(it.quantity) || 1,
            discount: 0,
            stock: p ? (parseFloat(p.currentStock) || 999) : 999
          };
        });
        window.App.posDiscount = parseFloat(qtn.discount) || 0;

        qtn.status = "Converted";
        qtn.convertedAt = new Date().toISOString();
        await dbPut("quotations", qtn);

        showToast(isBn ? "কোটেশনটি বিক্রয় কাউন্টারে (POS) লোড করা হয়েছে" : "Quotation loaded into POS cart", "success");
        window.App.navigate("sales");
      };

      window.App.openQuotationPrintPreview = async function(qtnId) {
        const q = await dbGet("quotations", qtnId);
        if (!q) return;
        const shopName = window.App.settings?.shopName || "বিসমিল্লাহ জেনারেল অ্যান্ড ডিপার্টমেন্টাল স্টোর";
        const shopPhone = window.App.settings?.shopPhone || "";
        const shopAddress = window.App.settings?.shopAddress || "";
        window.App.openPrintPreviewModal({
          title: getIsBn() ? "প্রাইস কোটেশন / দরপত্র" : "Price Quotation & Estimate",
          docTitle: `Quotation_${q.id}`,
          defaultFormat: "a4",
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const isThermal = format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58";
            const wordsStr = window.App.formatPrintMoneyInWords ? window.App.formatPrintMoneyInWords(q.netTotal || 0, isBn) : "";
            if (isThermal) {
              return `
                <div class="pos-receipt" style="font-family:'Courier New', monospace; font-size:11.5px; color:#000; padding:4px; font-variant-numeric:tabular-nums;">
                  <div style="text-align:center; border-bottom:1.5px dashed #000; padding-bottom:6px; margin-bottom:6px;">
                    <div style="font-size:14.5px; font-weight:700;">${escapeHtml(shopName)}</div>
                    ${shopAddress ? `<div style="font-size:10px;">${escapeHtml(shopAddress)}</div>` : ""}
                    ${shopPhone ? `<div style="font-size:10px;">📞 ${escapeHtml(shopPhone)}</div>` : ""}
                    <div style="margin-top:4px; font-weight:700; border:1px solid #000; padding:2px 6px; display:inline-block;">
                      ${isBn ? "প্রাইস কোটেশন" : "PRICE QUOTATION"}
                    </div>
                  </div>
                  <div style="margin-bottom:6px; font-size:11px; line-height:1.4;">
                    <div><strong>${isBn ? "কোটেশন নং:" : "Quotation No:"}</strong> #${escapeHtml(q.id)}</div>
                    <div><strong>${isBn ? "তারিখ:" : "Date:"}</strong> ${escapeHtml((q.date || "").split("T")[0])}</div>
                    ${q.validUntil ? `<div><strong>${isBn ? "মেয়াদ:" : "Valid Until:"}</strong> ${escapeHtml(q.validUntil)}</div>` : ""}
                    <div><strong>${isBn ? "গ্রাহক:" : "Customer:"}</strong> ${escapeHtml(q.customerName)}</div>
                    ${q.customerPhone ? `<div><strong>${isBn ? "মোবাইল:" : "Phone:"}</strong> ${escapeHtml(q.customerPhone)}</div>` : ""}
                  </div>
                  <table style="width:100%; border-collapse:collapse; font-size:11px; border-top:1px dashed #000; border-bottom:1px dashed #000; margin-bottom:6px;">
                    <thead>
                      <tr style="border-bottom:1px solid #000;">
                        <th style="padding:3px 0; text-align:left;">${isBn ? "পণ্য" : "Item"}</th>
                        <th style="padding:3px 2px; text-align:center;">${isBn ? "পরিমাণ" : "Qty"}</th>
                        <th style="padding:3px 0; text-align:right;">${isBn ? "মোট" : "Total"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${(q.items || []).map(it => `
                        <tr style="border-bottom:1px dotted #ccc;">
                          <td style="padding:3px 0; font-weight:700;">${escapeHtml(it.name)}</td>
                          <td style="padding:3px 2px; text-align:center;">${it.quantity} ${escapeHtml(it.unit || "")}</td>
                          <td style="padding:3px 0; text-align:right; font-weight:700;">${formatMoney(it.total)}</td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                  <div style="text-align:right; font-size:11.5px; line-height:1.45;">
                    <div>${isBn ? "মোট:" : "Subtotal:"} <strong>${formatMoney(q.subTotal || 0)}</strong></div>
                    ${q.discount ? `<div>${isBn ? "ছাড়:" : "Discount:"} <strong>-${formatMoney(q.discount)}</strong></div>` : ""}
                    <div style="font-size:13px; font-weight:700;">${isBn ? "সর্বমোট প্রাক্কলিত বিল:" : "Estimated Net Total:"} ${formatMoney(q.netTotal || 0)}</div>
                  </div>
                </div>
              `;
            }
            return `
              <div style="font-family:system-ui, sans-serif; padding:18px; color:#000; border:2px solid #000; border-radius:8px; font-variant-numeric:tabular-nums;">
                <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:10px; margin-bottom:12px;">
                  <div style="font-size:20px; font-weight:700;">${escapeHtml(shopName)}</div>
                  ${shopAddress ? `<div style="font-size:11.5px;">${escapeHtml(shopAddress)}</div>` : ""}
                  ${shopPhone ? `<div style="font-size:12px;">📞 ${escapeHtml(shopPhone)}</div>` : ""}
                  <div style="font-size:14px; font-weight:700; margin-top:4px; text-decoration:underline;">${isBn ? "প্রাইস কোটেশন / দরপত্র" : "PRICE QUOTATION & ESTIMATE"}</div>
                </div>
                <div style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:12px;">
                  <div>
                    <div><strong>${isBn ? "গ্রাহক:" : "Customer:"}</strong> ${escapeHtml(q.customerName)}</div>
                    ${q.customerPhone ? `<div><strong>${isBn ? "মোবাইল:" : "Phone:"}</strong> ${escapeHtml(q.customerPhone)}</div>` : ""}
                  </div>
                  <div style="text-align:right;">
                    <div><strong>${isBn ? "কোটেশন নং:" : "Quotation No:"}</strong> #${escapeHtml(q.id)}</div>
                    <div><strong>${isBn ? "তারিখ:" : "Date:"}</strong> ${escapeHtml((q.date || "").split("T")[0])}</div>
                    ${q.validUntil ? `<div><strong>${isBn ? "মেয়াদ:" : "Valid Until:"}</strong> ${escapeHtml(q.validUntil)}</div>` : ""}
                  </div>
                </div>
                <table style="width:100%; border-collapse:collapse; font-size:12.5px; margin-bottom:12px;">
                  <thead>
                    <tr style="border-bottom:2px solid #000; text-align:left; background:#f3f4f6;">
                      <th style="padding:6px; border:1px solid #000;">${isBn ? "পণ্যের বিবরণ" : "Item Description"}</th>
                      <th style="padding:6px; border:1px solid #000; text-align:center;">${isBn ? "পরিমাণ" : "Quantity"}</th>
                      <th style="padding:6px; border:1px solid #000; text-align:right;">${isBn ? "একক দর" : "Unit Price"}</th>
                      <th style="padding:6px; border:1px solid #000; text-align:right;">${isBn ? "মোট" : "Total"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${(q.items || []).map(it => `
                      <tr style="border-bottom:1px solid #ccc;">
                        <td style="padding:6px; border:1px solid #000; font-weight:700;">${escapeHtml(it.name)}</td>
                        <td style="padding:6px; border:1px solid #000; text-align:center;">${it.quantity} ${escapeHtml(it.unit || "")}</td>
                        <td style="padding:6px; border:1px solid #000; text-align:right;">${formatMoney(it.price)}</td>
                        <td style="padding:6px; border:1px solid #000; text-align:right; font-weight:700;">${formatMoney(it.total)}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
                <div style="text-align:right; font-size:13px; line-height:1.6;">
                  <div>${isBn ? "মোট:" : "Subtotal:"} <strong>${formatMoney(q.subTotal || 0)}</strong></div>
                  ${q.discount ? `<div>${isBn ? "ছাড়:" : "Discount:"} <strong>-${formatMoney(q.discount)}</strong></div>` : ""}
                  <div style="font-size:16px; font-weight:700;">${isBn ? "সর্বমোট প্রাক্কলিত বিল:" : "Estimated Net Total:"} ${formatMoney(q.netTotal || 0)}</div>
                </div>
                ${wordsStr ? `<div style="margin-top:8px; font-size:11.5px; border:1px dashed #000; padding:6px 10px; border-radius:6px;"><strong>🗣️ ${isBn ? "কথায়:" : "In Words:"}</strong> ${escapeHtml(wordsStr)}</div>` : ""}
                ${q.notes ? `<div style="margin-top:10px; font-size:11.5px; border-top:1px dashed #000; padding-top:6px;"><strong>${isBn ? "শর্তাবলী / নোট:" : "Terms / Notes:"}</strong> ${escapeHtml(q.notes)}</div>` : ""}
              </div>
            `;
          }
        });
      };

      window.App.deleteQuotationRecord = async function(qtnId) {
        const isBn = getIsBn();
        const q = await dbGet("quotations", qtnId);
        if (!q) return;
        const ok = await App.confirmAction({
          title: isBn ? "কোটেশন মুছে ফেলার নিশ্চয়তা" : "Confirm Delete Quotation",
          message: isBn ? `আপনি কি কোটেশন #${q.id} (${q.customerName || 'Customer'}) মুছে ফেলতে চান?` : `Delete quotation #${q.id}?`,
          details: isBn ? "এটি স্মার্ট রিসাইকেল বিনে ৩০ দিন সংরক্ষিত থাকবে এবং যেকোনো সময় পুনরুদ্ধার করা যাবে।" : "Moved to Recycle Bin for 30 days.",
          confirmText: isBn ? "🗑️ রিসাইকেল বিনে পাঠান" : "🗑️ Move to Recycle Bin",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: true,
          icon: "📝"
        });
        if (!ok) return;

        await App.moveToRecycleBin("quotations", q, {
          itemType: "quotation",
          title: `কোটেশন #${q.id}`,
          summary: `কাস্টমার: ${q.customerName || 'গ্রাহক'} • প্রাক্কলিত বিল: ${formatMoney(q.netTotal || 0)}`
        });
        showToast(isBn ? "কোটেশন রিসাইকেল বিনে পাঠানো হয়েছে" : "Quotation moved to Recycle Bin", "info");
        if (window.App.currentView === "quotations") window.App.renderQuotationsView();
      };

      // --------------------------------------------------------------------------
      // 3. SUPPLIER PURCHASE ORDERS (PO - ক্রয় অর্ডার / চাহিদাপত্র)
      // --------------------------------------------------------------------------
      window.App.poSearchQuery = window.App.poSearchQuery || "";
      window.App.poStatusFilter = window.App.poStatusFilter || "All";

      window.App.onPurchaseOrderSearch = function(val) {
        window.App.poSearchQuery = String(val || "");
        if (typeof window.App.setActivePage === "function") window.App.setActivePage("purchase_orders_list", 1);
        window.App.renderPurchaseOrdersView().then(() => {
          const inp = document.getElementById("poSearchInput");
          if (inp) {
            inp.focus();
            const len = inp.value.length;
            try { inp.setSelectionRange(len, len); } catch (_) {}
          }
        });
      };

      window.App.renderPurchaseOrdersView = async function(container) {
        if (!container) container = document.getElementById("viewContainer");
        if (!container) return;
        const isBn = getIsBn();
        const pos = (await dbGetAll("purchaseOrders")) || [];
        pos.sort((a, b) => new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0));

        const pendingCount = pos.filter(p => p.status !== "Received").length;
        const receivedCount = pos.filter(p => p.status === "Received").length;
        const totalPoVal = pos.reduce((s, p) => s + (parseFloat(p.totalCost ?? p.totalAmount) || 0), 0);

        const poSearch = (window.App.poSearchQuery || "").trim().toLowerCase();
        const poStatus = window.App.poStatusFilter || "All";
        const filteredPos = pos.filter(p => {
          if (poStatus === "Ordered" && p.status === "Received") return false;
          if (poStatus === "Received" && p.status !== "Received") return false;
          if (poSearch) {
            const hay = `${p.id || ""} ${p.supplierName || ""} ${p.notes || ""}`.toLowerCase();
            if (!hay.includes(poSearch)) return false;
          }
          return true;
        });

        if (!window.App._paginationCallbacks) window.App._paginationCallbacks = {};
        window.App._paginationCallbacks["purchase_orders_list"] = () => window.App.renderPurchaseOrdersView();
        const { pagedItems: pagedPos, paginationHtml: poPaginationHtml } = window.App.paginate(filteredPos, "purchase_orders_list");

        container.innerHTML = `
          <div class="card" style="margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
              <div>
                <h2 style="font-size:17px; font-weight:700; margin:0;">📋 ${isBn ? "ক্রয় অর্ডার ও মহাজন চাহিদাপত্র (Purchase Orders - PO)" : "Supplier Purchase Orders (PO)"}</h2>
                <div style="font-size:12px; color:var(--text-muted);">${isBn ? "মহাজনের কাছে পণ্যের চাহিদাপত্র (PO) তৈরি ও প্রিন্ট করুন এবং পণ্য আসলে এক ক্লিকে স্টকে গ্রহণ করুন" : "Create official supplier POs, print demand sheets & receive stock in 1 click"}</div>
              </div>
              <button class="btn btn-sm btn-primary" onclick="App.openCreatePurchaseOrderModal()">
                ➕ ${isBn ? "নতুন ক্রয় অর্ডার (PO) তৈরি" : "Create New PO"}
              </button>
            </div>

            <div class="grid-3" style="margin-bottom:14px;">
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "মোট ক্রয় অর্ডার (PO)" : "Total POs"}</div>
                <div style="font-size:18px; font-weight:700;">${pos.length} (${isBn ? "পেন্ডিং:" : "Pending:"} ${pendingCount})</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "গৃহীত চালান (Received)" : "Received into Stock"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--success);">${receivedCount}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "মোট অর্ডার মূল্য" : "Total PO Value"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--primary);">${formatMoney(totalPoVal)}</div>
              </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${[
                  { k: "All", l: isBn ? `সকল (${pos.length})` : `All (${pos.length})` },
                  { k: "Ordered", l: isBn ? `🚚 অর্ডারকৃত (${pendingCount})` : `Ordered (${pendingCount})` },
                  { k: "Received", l: isBn ? `✅ স্টকে গৃহীত (${receivedCount})` : `Received (${receivedCount})` }
                ].map(st => `
                  <button type="button" class="btn btn-xs ${poStatus === st.k ? 'btn-primary' : 'btn-outline'}" onclick="window.App.poStatusFilter='${st.k}'; window.App.setActivePage('purchase_orders_list', 1); App.renderPurchaseOrdersView();">
                    ${st.l}
                  </button>
                `).join("")}
              </div>
              <input type="text" id="poSearchInput" class="form-control" style="max-width:260px; height:34px; font-size:12px;" placeholder="${isBn ? '🔍 PO নং বা মহাজনের নাম...' : '🔍 Search PO or supplier...'}" value="${escapeHtml(window.App.poSearchQuery || '')}" oninput="App.onPurchaseOrderSearch(this.value)" />
            </div>

            <div style="overflow-x:auto;">
              <table class="data-table" style="width:100%; border-collapse:collapse; font-size:12.5px;">
                <thead>
                  <tr style="background:var(--bg-surface-alt); text-align:left;">
                    <th style="padding:9px;">${isBn ? "PO নং ও তারিখ" : "PO No & Date"}</th>
                    <th style="padding:9px;">${isBn ? "মহাজন / সাপ্লায়ার" : "Supplier"}</th>
                    <th style="padding:9px; text-align:center;">${isBn ? "আইটেম" : "Items"}</th>
                    <th style="padding:9px; text-align:right;">${isBn ? "আনুমানিক ক্রয়মূল্য" : "Total Cost"}</th>
                    <th style="padding:9px; text-align:center;">${isBn ? "স্ট্যাটাস" : "Status"}</th>
                    <th style="padding:9px; text-align:center;">${isBn ? "অ্যাকশন" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedPos.length === 0 ? `
                    <tr><td colspan="6" style="padding:24px; text-align:center; color:var(--text-muted);">${isBn ? "কোনো ক্রয় অর্ডার (PO) নেই। উপরে 'নতুন ক্রয় অর্ডার (PO) তৈরি' বাটনে ক্লিক করুন।" : "No purchase orders created yet."}</td></tr>
                  ` : pagedPos.map(po => {
                    const totOrd = (po.items || []).reduce((s, it) => s + (parseFloat(it.qty) || 0), 0);
                    const totRec = (po.items || []).reduce((s, it) => s + (parseFloat(it.receivedQty) || 0), 0);
                    const isPartial = po.status === "Partially Received" || (totRec > 0 && totRec < totOrd);
                    const isFull = po.status === "Received" || (totOrd > 0 && totRec >= totOrd);
                    return `
                    <tr style="border-bottom:1px solid var(--border-color);">
                      <td style="padding:9px;">
                        <div style="font-weight:700; font-family:monospace;">#${escapeHtml(po.id)}</div>
                        <div style="font-size:11px; color:var(--text-muted);">${escapeHtml((po.date || "").split("T")[0])} ${po.expectedDate ? `• ${isBn ? "ডেলিভারি:" : "Expected:"} ${escapeHtml(po.expectedDate)}` : ""}</div>
                      </td>
                      <td style="padding:9px; font-weight:700;">${escapeHtml(po.supplierName || "General Supplier")}</td>
                      <td style="padding:9px; text-align:center; font-weight:700;">
                        ${(po.items || []).length}
                        ${totOrd > 0 ? `<div style="font-size:10px; color:var(--text-muted);">${totRec}/${totOrd} ${isBn ? "গৃহীত" : "rcvd"}</div>` : ""}
                      </td>
                      <td style="padding:9px; text-align:right; font-weight:700; color:var(--primary);">${formatMoney(po.totalCost ?? po.totalAmount ?? 0)}</td>
                      <td style="padding:9px; text-align:center;">
                        <span style="font-weight:700; color:${isFull ? 'var(--success)' : (isPartial ? '#0284c7' : 'var(--warning)')};">
                          ${isFull ? (isBn ? "✅ সম্পূর্ণ গৃহীত" : "✅ Received") : (isPartial ? (isBn ? "📦 আংশিক গৃহীত" : "📦 Partial") : (isBn ? "🚚 অর্ডারকৃত" : "🚚 Ordered"))}
                        </span>
                      </td>
                      <td style="padding:9px; text-align:center;">
                        <div style="display:flex; gap:5px; justify-content:center; flex-wrap:wrap;">
                          ${!isFull ? `<button class="btn btn-xs btn-primary" onclick="App.receivePurchaseOrderToStock('${po.id}')">📥 ${isPartial ? (isBn ? "বাকি গ্রহণ" : "Receive Rest") : (isBn ? "পণ্য গ্রহণ" : "Receive Stock")}</button>` : ""}
                          <button class="btn btn-xs btn-outline" onclick="App.openPurchaseOrderPrintPreview('${po.id}')">🖨️ ${isBn ? "প্রিন্ট" : "Print"}</button>
                          <button class="btn btn-xs btn-outline c-danger" onclick="App.deletePurchaseOrderRecord('${po.id}')">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  `; }).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:10px;">${poPaginationHtml}</div>
          </div>
        `;
      };

      window.App.openCreatePurchaseOrderModal = async function() {
        const isBn = getIsBn();
        const [products, suppliers] = await Promise.all([
          dbGetAll("products"),
          dbGetAll("suppliers")
        ]);
        window.App._poCatalog = (products || []).filter(p => p.status !== "Inactive");
        const expDate = formatDateToYMD(new Date(Date.now() + 3 * 86400000));

        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">📋 ${isBn ? "নতুন ক্রয় অর্ডার / চাহিদাপত্র (PO) তৈরি" : "Create Supplier Purchase Order (PO)"}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:740px;">
            <form onsubmit="event.preventDefault(); App.submitCreatePurchaseOrder();">
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "মহাজন / সাপ্লায়ার নির্বাচন করুন *:" : "Select Supplier *:"}</label>
                  <select id="poSupplierSel" class="form-control" required>
                    <option value="">${isBn ? "-- মহাজন বেছে নিন --" : "-- Select Supplier --"}</option>
                    ${(suppliers || []).map(s => `<option value="${s.id}" data-name="${escapeHtml(s.name)}">${escapeHtml(s.name)} (${escapeHtml(s.phone || '')})</option>`).join("")}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "সম্ভাব্য ডেলিভারি তারিখ:" : "Expected Delivery Date:"}</label>
                  <input type="date" id="poExpectedDate" class="form-control" value="${expDate}" />
                </div>
              </div>

              <div style="margin:8px 0 6px 0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                <span style="font-size:12.5px; font-weight:700;">📦 ${isBn ? "অর্ডারকৃত পণ্যের তালিকা" : "Order Items"}</span>
                <div style="display:flex; gap:6px;">
                  <button type="button" class="btn btn-xs btn-outline" onclick="App.autoFillLowStockToPoForm()">⚡ ${isBn ? "লো-স্টক পণ্য অটো যোগ করুন" : "Auto-Fill Low Stock"}</button>
                  <button type="button" class="btn btn-xs btn-outline" onclick="App.addPurchaseOrderLineRow()">➕ ${isBn ? "পণ্য যোগ করুন" : "Add Item"}</button>
                </div>
              </div>

              <div id="poLinesContainer" style="display:flex; flex-direction:column; gap:6px; max-height:240px; overflow-y:auto; margin-bottom:10px;"></div>

              <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px;">
                <span style="font-size:12.5px; font-weight:700;">${isBn ? "মোট আনুমানিক ক্রয়মূল্য:" : "Estimated Total Cost:"}</span>
                <span id="poTotalCostDisplay" style="font-size:19px; font-weight:700; color:var(--primary);">৳0.00</span>
              </div>

              <div class="form-group" style="margin-top:8px;">
                <label class="form-label">${isBn ? "মহাজনের প্রতি নির্দেশনা / নোট:" : "Notes / Delivery Instructions:"}</label>
                <input type="text" id="poNotes" class="form-control" placeholder="${isBn ? 'যেমন: ভালো মানের নতুন ব্যাচের মাল পাঠাবেন' : 'e.g. Send fresh batch items'}" />
              </div>

              <button type="submit" class="btn btn-primary btn-block" style="margin-top:10px; font-weight:700;">
                ✅ ${isBn ? "ক্রয় অর্ডার (PO) সংরক্ষণ করুন" : "Save Purchase Order"}
              </button>
            </form>
          </div>
        `;
        window.App.openModal(html);
        window.App.addPurchaseOrderLineRow();
      };

      window.App.addPurchaseOrderLineRow = function(prefill = null) {
        const box = document.getElementById("poLinesContainer");
        if (!box) return;
        const prods = window.App._poCatalog || [];
        const row = document.createElement("div");
        row.className = "po-line-row";
        row.style.cssText = "display:grid; grid-template-columns:2fr 85px 110px 32px; gap:6px; align-items:center;";
        const isBn = getIsBn();
        row.innerHTML = `
          <select class="form-control po-prod-sel" onchange="App.onPoProdSelect(this)" required>
            <option value="">${isBn ? "-- পণ্য নির্বাচন করুন --" : "-- Select Product --"}</option>
            ${prods.map(p => `<option value="${p.id}" ${prefill && String(prefill.id) === String(p.id) ? 'selected' : ''} data-cost="${parseFloat(p.purchasePrice) || 0}" data-name="${escapeHtml(p.name)}" data-unit="${escapeHtml(p.unit || 'pcs')}">${escapeHtml(p.name)} (${isBn ? "স্টক:" : "Stock:"} ${p.currentStock || 0})</option>`).join("")}
          </select>
          <input type="number" step="any" min="0.01" class="form-control po-qty-inp" value="${prefill ? prefill.qty : 10}" placeholder="${isBn ? "পরিমাণ" : "Qty"}" oninput="App.recalcPoFormTotal()" required />
          <input type="number" step="any" min="0" class="form-control po-cost-inp" value="${prefill ? prefill.cost : 0}" placeholder="${isBn ? "ক্রয় দর" : "Buy Rate"}" oninput="App.recalcPoFormTotal()" required />
          <button type="button" class="btn btn-xs btn-outline c-danger" onclick="this.parentElement.remove(); App.recalcPoFormTotal();">✕</button>
        `;
        box.appendChild(row);
        window.App.recalcPoFormTotal();
      };

      window.App.onPoProdSelect = function(selEl) {
        const opt = selEl.options[selEl.selectedIndex];
        const row = selEl.closest(".po-line-row");
        if (opt && row) {
          const costInp = row.querySelector(".po-cost-inp");
          if (costInp) costInp.value = parseFloat(opt.getAttribute("data-cost")) || 0;
        }
        window.App.recalcPoFormTotal();
      };

      window.App.autoFillLowStockToPoForm = function() {
        const box = document.getElementById("poLinesContainer");
        if (!box) return;
        const prods = window.App._poCatalog || [];
        const lowItems = prods.filter(p => (parseFloat(p.currentStock) || 0) <= (parseFloat(p.minStock) || 5)).slice(0, 15);
        if (lowItems.length === 0) {
          showToast(getIsBn() ? "বর্তমানে কোনো লো-স্টক পণ্য নেই" : "No low-stock products found", "info");
          return;
        }
        box.innerHTML = "";
        lowItems.forEach(p => {
          const minS = parseFloat(p.minStock) || 5;
          const curS = parseFloat(p.currentStock) || 0;
          const sugQty = Math.max(10, (minS * 2) - curS);
          window.App.addPurchaseOrderLineRow({
            id: p.id,
            qty: sugQty,
            cost: parseFloat(p.purchasePrice) || 0
          });
        });
      };

      window.App.recalcPoFormTotal = function() {
        let total = 0;
        document.querySelectorAll(".po-line-row").forEach(row => {
          const q = parseFloat(row.querySelector(".po-qty-inp")?.value) || 0;
          const c = parseFloat(row.querySelector(".po-cost-inp")?.value) || 0;
          total += q * c;
        });
        const disp = document.getElementById("poTotalCostDisplay");
        if (disp) disp.textContent = formatMoney(total);
      };

      window.App.submitCreatePurchaseOrder = async function() {
        const isBn = getIsBn();
        const supSel = document.getElementById("poSupplierSel");
        const supplierId = supSel ? supSel.value : "";
        const supOpt = supSel && supSel.selectedIndex >= 0 ? supSel.options[supSel.selectedIndex] : null;
        const supplierName = supOpt ? (supOpt.getAttribute("data-name") || supOpt.text) : "Supplier";
        const expectedDate = document.getElementById("poExpectedDate")?.value || "";
        const notes = (document.getElementById("poNotes")?.value || "").trim();

        const items = [];
        document.querySelectorAll(".po-line-row").forEach(row => {
          const sel = row.querySelector(".po-prod-sel");
          const opt = sel ? sel.options[sel.selectedIndex] : null;
          const id = sel ? sel.value : "";
          const qty = parseFloat(row.querySelector(".po-qty-inp")?.value) || 0;
          const cost = parseFloat(row.querySelector(".po-cost-inp")?.value) || 0;
          if (id && qty > 0) {
            items.push({
              id,
              name: opt ? (opt.getAttribute("data-name") || opt.text) : "Product",
              unit: opt ? (opt.getAttribute("data-unit") || "pcs") : "pcs",
              qty,
              cost,
              total: qty * cost
            });
          }
        });

        if (!supplierId || items.length === 0) {
          showToast(isBn ? "মহাজন এবং অন্তত ১টি পণ্য নির্বাচন করুন" : "Select supplier and at least 1 product", "warning");
          return;
        }

        const totalCost = items.reduce((s, i) => s + i.total, 0);
        const nowIso = new Date().toISOString();
        const po = {
          id: "PO-" + Date.now().toString().slice(-6),
          supplierId,
          supplierName,
          expectedDate,
          items,
          totalCost,
          notes,
          status: "Ordered",
          date: nowIso,
          createdAt: nowIso
        };

        await dbPut("purchaseOrders", po);
        window.App.closeModal();
        showToast(isBn ? "ক্রয় অর্ডার (PO) সংরক্ষিত হয়েছে" : "Purchase Order saved", "success");
        if (window.App.currentView === "purchase_orders") window.App.renderPurchaseOrdersView();
      };

      window.App.receivePurchaseOrderToStock = async function(poId) {
        const isBn = getIsBn();
        const po = await dbGet("purchaseOrders", poId);
        if (!po) return;
        const items = Array.isArray(po.items) ? po.items : [];
        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">📥 ${isBn ? `পণ্য গ্রহণ (আংশিক / সম্পূর্ণ) — PO #${escapeHtml(po.id)}` : `Receive PO Stock (Partial / Full) — #${escapeHtml(po.id)}`}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:680px;">
            <div style="background:var(--bg-surface-alt); padding:9px 12px; border-radius:8px; margin-bottom:12px; font-size:12px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
              <span>🏭 <strong>${escapeHtml(po.supplierName || "Supplier")}</strong></span>
              <span>${isBn ? "বাকি থাকা পরিমাণ আংশিক বা সম্পূর্ণভাবে নিচে লিখে স্টকে গ্রহণ করুন।" : "Enter partial or full quantities received now."}</span>
            </div>
            <form onsubmit="event.preventDefault(); App.submitReceivePurchaseOrderToStock('${po.id}');">
              <div class="table-container" style="max-height:300px; overflow-y:auto;">
                <table style="font-size:12px; width:100%;">
                  <thead>
                    <tr>
                      <th>${isBn ? "পণ্যের নাম" : "Product"}</th>
                      <th style="text-align:center;">${isBn ? "অর্ডার" : "Ordered"}</th>
                      <th style="text-align:center;">${isBn ? "আগে গৃহীত" : "Rcvd"}</th>
                      <th style="text-align:center;">${isBn ? "বাকি" : "Pending"}</th>
                      <th style="width:105px;">${isBn ? "এখন গ্রহণ *" : "Receive Now *"}</th>
                      <th style="width:110px;">${isBn ? "ক্রয় দর (৳)" : "Unit Cost (৳)"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${items.map((it, idx) => {
                      const ord = parseFloat(it.qty) || 0;
                      const prev = parseFloat(it.receivedQty) || 0;
                      const rem = Math.max(0, roundMoney(ord - prev));
                      return `
                        <tr class="po-recv-row" data-idx="${idx}">
                          <td style="font-weight:700;">${escapeHtml(it.name || "Product")}</td>
                          <td style="text-align:center; font-family:monospace;">${ord}</td>
                          <td style="text-align:center; font-family:monospace; color:var(--success);">${prev}</td>
                          <td style="text-align:center; font-family:monospace; font-weight:700; color:${rem > 0 ? 'var(--warning)' : 'var(--success)'};">${rem}</td>
                          <td><input type="number" step="any" min="0" max="${Math.max(ord, rem + 9999)}" class="form-control po-recv-qty" value="${rem}" style="height:32px; font-weight:700;" /></td>
                          <td><input type="number" step="any" min="0" class="form-control po-recv-cost" value="${parseFloat(it.cost) || 0}" style="height:32px;" /></td>
                        </tr>
                      `;
                    }).join("")}
                  </tbody>
                </table>
              </div>
              <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
                <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
                <button type="submit" class="btn btn-primary" style="font-weight:700;">
                  📥 ${isBn ? "নিশ্চিত করে ক্রয় চালান ও স্টকে তুলুন" : "Confirm & Open Purchase Bill"}
                </button>
              </div>
            </form>
          </div>
        `;
        window.App.openModal(html);
      };

      window.App.submitReceivePurchaseOrderToStock = async function(poId) {
        const isBn = getIsBn();
        const po = await dbGet("purchaseOrders", poId);
        if (!po) return;
        const rows = document.querySelectorAll(".po-recv-row");
        const receiveBatch = [];
        rows.forEach(row => {
          const idx = parseInt(row.getAttribute("data-idx"), 10);
          const it = (po.items || [])[idx];
          if (!it) return;
          const rQty = Math.max(0, parseFloat(row.querySelector(".po-recv-qty")?.value) || 0);
          const rCost = Math.max(0, parseFloat(row.querySelector(".po-recv-cost")?.value) || parseFloat(it.cost) || 0);
          if (rQty > 0) {
            it.receivedQty = roundMoney((parseFloat(it.receivedQty) || 0) + rQty);
            receiveBatch.push({
              id: it.id,
              name: it.name,
              unit: it.unit || "pcs",
              qty: rQty,
              cost: rCost,
              total: roundMoney(rQty * rCost)
            });
          }
        });
        if (receiveBatch.length === 0) {
          showToast(isBn ? "অন্তত ১টি পণ্যের গ্রহণের পরিমাণ দিন" : "Enter receive quantity for at least 1 item", "warning");
          return;
        }
        const nowIso = new Date().toISOString();
        po.receiveHistory = Array.isArray(po.receiveHistory) ? po.receiveHistory : [];
        po.receiveHistory.push({ date: nowIso, items: receiveBatch });
        const allComplete = (po.items || []).every(it => (parseFloat(it.receivedQty) || 0) >= (parseFloat(it.qty) || 0));
        po.status = allComplete ? "Received" : "Partially Received";
        po.receivedAt = nowIso;
        await dbPut("purchaseOrders", po);
        window.App.closeModal();
        showToast(allComplete
          ? (isBn ? "✅ সম্পূর্ণ ক্রয় অর্ডার গ্রহণ হয়েছে। ক্রয় চালান সম্পন্ন করুন।" : "✅ Full PO received. Complete purchase bill.")
          : (isBn ? "📦 আংশিক পণ্য গ্রহণ (Partial Receive) রেকর্ড হয়েছে। বাকি অংশ পরে গ্রহণ করা যাবে।" : "📦 Partial PO receipt recorded. Remaining backorder tracked."),
          "success"
        );
        if (window.App.currentView === "purchase_orders") window.App.renderPurchaseOrdersView();
        if (typeof window.App.openMultiPurchaseModalFromReorder === "function") {
          await window.App.openMultiPurchaseModalFromReorder(receiveBatch, po.supplierId || "");
        }
      };

      window.App.openPurchaseOrderPrintPreview = async function(poId) {
        const po = await dbGet("purchaseOrders", poId);
        if (!po) return;
        const shopName = window.App.settings?.shopName || "বিসমিল্লাহ জেনারেল অ্যান্ড ডিপার্টমেন্টাল স্টোর";
        const shopPhone = window.App.settings?.shopPhone || "";
        const shopAddress = window.App.settings?.shopAddress || "";
        const poTotal = parseFloat(po.totalCost ?? po.totalAmount) || 0;
        window.App.openPrintPreviewModal({
          title: getIsBn() ? "ক্রয় অর্ডার / চাহিদাপত্র" : "Purchase Order (PO)",
          docTitle: `PO_${po.id}`,
          defaultFormat: "a4",
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const isThermal = format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58";
            const wordsStr = window.App.formatPrintMoneyInWords ? window.App.formatPrintMoneyInWords(poTotal, isBn) : "";
            if (isThermal) {
              return `
                <div class="pos-receipt" style="font-family:'Courier New', monospace; font-size:11.5px; color:#000; padding:4px; font-variant-numeric:tabular-nums;">
                  <div style="text-align:center; border-bottom:1.5px dashed #000; padding-bottom:6px; margin-bottom:6px;">
                    <div style="font-size:14.5px; font-weight:700;">${escapeHtml(shopName)}</div>
                    ${shopAddress ? `<div style="font-size:10px;">${escapeHtml(shopAddress)}</div>` : ""}
                    ${shopPhone ? `<div style="font-size:10px;">📞 ${escapeHtml(shopPhone)}</div>` : ""}
                    <div style="margin-top:4px; font-weight:700; border:1px solid #000; padding:2px 6px; display:inline-block;">
                      ${isBn ? "ক্রয় অর্ডার (PO)" : "PURCHASE ORDER"}
                    </div>
                  </div>
                  <div style="margin-bottom:6px; font-size:11px; line-height:1.4;">
                    <div><strong>${isBn ? "PO নং:" : "PO No:"}</strong> #${escapeHtml(po.id)}</div>
                    <div><strong>${isBn ? "তারিখ:" : "Date:"}</strong> ${escapeHtml((po.date || "").split("T")[0])}</div>
                    <div><strong>${isBn ? "মহাজন:" : "Supplier:"}</strong> ${escapeHtml(po.supplierName)}</div>
                    ${po.expectedDate ? `<div><strong>${isBn ? "ডেলিভারি তারিখ:" : "Expected Date:"}</strong> ${escapeHtml(po.expectedDate)}</div>` : ""}
                  </div>
                  <table style="width:100%; border-collapse:collapse; font-size:11px; border-top:1px dashed #000; border-bottom:1px dashed #000; margin-bottom:6px;">
                    <thead>
                      <tr style="border-bottom:1px solid #000;">
                        <th style="padding:3px 0; text-align:left;">${isBn ? "পণ্য" : "Item"}</th>
                        <th style="padding:3px 2px; text-align:center;">${isBn ? "পরিমাণ" : "Qty"}</th>
                        <th style="padding:3px 0; text-align:right;">${isBn ? "মোট" : "Total"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${(po.items || []).map(it => `
                        <tr style="border-bottom:1px dotted #ccc;">
                          <td style="padding:3px 0; font-weight:700;">${escapeHtml(it.name)}</td>
                          <td style="padding:3px 2px; text-align:center;">${it.qty || it.quantity} ${escapeHtml(it.unit || "")}</td>
                          <td style="padding:3px 0; text-align:right; font-weight:700;">${formatMoney(it.total)}</td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                  <div style="text-align:right; font-size:12.5px; font-weight:700;">
                    ${isBn ? "সর্বমোট অর্ডার মূল্য:" : "Total PO Value:"} ${formatMoney(poTotal)}
                  </div>
                </div>
              `;
            }
            return `
              <div style="font-family:system-ui, sans-serif; padding:18px; color:#000; border:2px solid #000; border-radius:8px; font-variant-numeric:tabular-nums;">
                <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:10px; margin-bottom:12px;">
                  <div style="font-size:20px; font-weight:700;">${escapeHtml(shopName)}</div>
                  ${shopAddress ? `<div style="font-size:11.5px;">${escapeHtml(shopAddress)}</div>` : ""}
                  ${shopPhone ? `<div style="font-size:12px;">📞 ${escapeHtml(shopPhone)}</div>` : ""}
                  <div style="font-size:14px; font-weight:700; margin-top:4px; text-decoration:underline;">${isBn ? "ক্রয় অর্ডার / চাহিদাপত্র" : "PURCHASE ORDER (PO)"}</div>
                </div>
                <div style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:12px;">
                  <div>
                    <div><strong>${isBn ? "মহাজন / সাপ্লায়ার:" : "Supplier:"}</strong> ${escapeHtml(po.supplierName)}</div>
                  </div>
                  <div style="text-align:right;">
                    <div><strong>${isBn ? "PO নং:" : "PO No:"}</strong> #${escapeHtml(po.id)}</div>
                    <div><strong>${isBn ? "তারিখ:" : "Date:"}</strong> ${escapeHtml((po.date || "").split("T")[0])}</div>
                    ${po.expectedDate ? `<div><strong>${isBn ? "ডেলিভারি তারিখ:" : "Expected Date:"}</strong> ${escapeHtml(po.expectedDate)}</div>` : ""}
                  </div>
                </div>
                <table style="width:100%; border-collapse:collapse; font-size:12.5px; margin-bottom:12px;">
                  <thead>
                    <tr style="border-bottom:2px solid #000; text-align:left; background:#f3f4f6;">
                      <th style="padding:6px; border:1px solid #000;">${isBn ? "পণ্যের নাম" : "Product Name"}</th>
                      <th style="padding:6px; border:1px solid #000; text-align:center;">${isBn ? "অর্ডার পরিমাণ" : "Order Qty"}</th>
                      <th style="padding:6px; border:1px solid #000; text-align:right;">${isBn ? "আনুমানিক দর" : "Unit Cost"}</th>
                      <th style="padding:6px; border:1px solid #000; text-align:right;">${isBn ? "মোট" : "Total"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${(po.items || []).map(it => `
                      <tr style="border-bottom:1px solid #ccc;">
                        <td style="padding:6px; border:1px solid #000; font-weight:700;">${escapeHtml(it.name)}</td>
                        <td style="padding:6px; border:1px solid #000; text-align:center;">${it.qty || it.quantity} ${escapeHtml(it.unit || "")}</td>
                        <td style="padding:6px; border:1px solid #000; text-align:right;">${formatMoney(it.cost)}</td>
                        <td style="padding:6px; border:1px solid #000; text-align:right; font-weight:700;">${formatMoney(it.total)}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
                <div style="text-align:right; font-size:15px; font-weight:700;">${isBn ? "সর্বমোট অর্ডার মূল্য:" : "Total Order Value:"} ${formatMoney(poTotal)}</div>
                ${wordsStr ? `<div style="margin-top:8px; font-size:11.5px; border:1px dashed #000; padding:6px 10px; border-radius:6px;"><strong>🗣️ ${isBn ? "কথায়:" : "In Words:"}</strong> ${escapeHtml(wordsStr)}</div>` : ""}
                ${po.notes ? `<div style="margin-top:10px; font-size:11.5px; border-top:1px dashed #000; padding-top:6px;"><strong>${isBn ? "নির্দেশনা:" : "Instructions:"}</strong> ${escapeHtml(po.notes)}</div>` : ""}
              </div>
            `;
          }
        });
      };

      window.App.deletePurchaseOrderRecord = async function(poId) {
        const isBn = getIsBn();
        const po = await dbGet("purchaseOrders", poId);
        if (!po) return;
        const ok = await App.confirmAction({
          title: isBn ? "ক্রয় অর্ডার (PO) মুছে ফেলার নিশ্চয়তা" : "Confirm Delete Purchase Order",
          message: isBn ? `আপনি কি ক্রয় অর্ডার #${po.id} (${po.supplierName || 'মহাজন'}) মুছে ফেলতে চান?` : `Delete PO #${po.id}?`,
          details: isBn ? "এটি স্মার্ট রিসাইকেল বিনে ৩০ দিন সংরক্ষিত থাকবে।" : "Moved to Recycle Bin for 30 days.",
          confirmText: isBn ? "🗑️ রিসাইকেল বিনে পাঠান" : "🗑️ Move to Recycle Bin",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: true,
          icon: "📋"
        });
        if (!ok) return;

        await App.moveToRecycleBin("purchaseOrders", po, {
          itemType: "purchase_order",
          title: `ক্রয় অর্ডার #${po.id}`,
          summary: `মহাজন: ${po.supplierName || 'Supplier'} • অর্ডার মূল্য: ${formatMoney(po.totalCost || po.totalAmount || 0)}`
        });
        showToast(isBn ? "ক্রয় অর্ডার রিসাইকেল বিনে পাঠানো হয়েছে" : "PO moved to Recycle Bin", "info");
        if (window.App.currentView === "purchase_orders") window.App.renderPurchaseOrdersView();
      };

      // --------------------------------------------------------------------------
      // 4. PHYSICAL STOCK AUDIT & CYCLE COUNT MODULE (ফিজিক্যাল স্টক অডিট)
      // --------------------------------------------------------------------------
      window.App.stockAuditTab = window.App.stockAuditTab || "sheet";
      window.App._stockAuditDraftCounts = window.App._stockAuditDraftCounts || {};
      window.App.stockAuditSearchQuery = window.App.stockAuditSearchQuery || "";

      window.App.renderStockAuditView = async function(container) {
        if (!container) container = document.getElementById("viewContainer");
        if (!container) return;
        const isBn = getIsBn();
        const [products, audits] = await Promise.all([
          dbGetAll("products"),
          dbGetAll("stockAudits")
        ]);
        const activeProducts = (products || []).filter(p => p.status !== "Inactive");
        const tab = window.App.stockAuditTab || "sheet";
        const saSearch = (window.App.stockAuditSearchQuery || "").trim().toLowerCase();

        if (!window.App._paginationCallbacks) window.App._paginationCallbacks = {};
        const _reRenderStockAudit = () => window.App.renderStockAuditView();
        window.App._paginationCallbacks["stock_audit_items"] = _reRenderStockAudit;
        window.App._paginationCallbacks["stock_audit_logs"] = _reRenderStockAudit;

        let bodyHtml = "";
        if (tab === "sheet") {
          const filteredAuditProducts = saSearch
            ? activeProducts.filter(p => `${p.name || ""} ${p.category || ""} ${p.sku || ""}`.toLowerCase().includes(saSearch))
            : activeProducts;
          const { pagedItems: pagedAuditProducts, paginationHtml: auditItemsPaginationHtml } = window.App.paginate(filteredAuditProducts, "stock_audit_items");
          bodyHtml = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
              <input type="text" id="stockAuditSearchInp" class="form-control" style="max-width:300px;" placeholder="${isBn ? '🔍 পণ্য বা ক্যাটাগরি খুঁজুন...' : '🔍 Search product or category...'}" value="${escapeHtml(window.App.stockAuditSearchQuery || '')}" oninput="App.filterStockAuditTable(this.value)" />
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <label style="display:flex; align-items:center; gap:6px; font-size:12px; font-weight:700; cursor:pointer;">
                  <input type="checkbox" id="stockAuditPostExpense" checked />
                  <span>${isBn ? "ঘাটতি স্টকের মূল্য স্বয়ংক্রিয়ভাবে খরচে সমন্বয় করুন" : "Auto-post shortage loss to Expenses"}</span>
                </label>
                <button class="btn btn-sm btn-primary" onclick="App.commitPhysicalStockAudit()">
                  ✅ ${isBn ? "স্টক সমন্বয় ও অডিট সংরক্ষণ করুন" : "Reconcile & Save Stock Audit"}
                </button>
              </div>
            </div>
            <div style="overflow-x:auto;">
              <table class="data-table" id="stockAuditWorksheetTable" style="width:100%; border-collapse:collapse; font-size:12.5px;">
                <thead>
                  <tr style="background:var(--bg-surface-alt); text-align:left; position:sticky; top:0; z-index:2;">
                    <th style="padding:9px;">${isBn ? "পণ্যের নাম ও ক্যাটাগরি" : "Product & Category"}</th>
                    <th style="padding:9px; text-align:center;">${isBn ? "সফটওয়্যার স্টক" : "System Stock"}</th>
                    <th style="padding:9px; text-align:center; width:130px;">${isBn ? "বাস্তব গণনা (Physical)" : "Physical Count"}</th>
                    <th style="padding:9px; text-align:center;">${isBn ? "পার্থক্য (Variance)" : "Variance"}</th>
                    <th style="padding:9px; text-align:right;">${isBn ? "আর্থিক প্রভাব" : "Value Impact"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedAuditProducts.length === 0 ? `
                    <tr><td colspan="5" style="padding:20px; text-align:center; color:var(--text-muted);">${isBn ? "কোনো পণ্য পাওয়া যায়নি।" : "No matching products found."}</td></tr>
                  ` : pagedAuditProducts.map(p => {
                    const sys = parseFloat(p.currentStock) || 0;
                    const draftVal = window.App._stockAuditDraftCounts[p.id];
                    const phys = draftVal !== undefined ? parseFloat(draftVal) : sys;
                    const diff = phys - sys;
                    const cost = parseFloat(p.purchasePrice) || 0;
                    const valImpact = diff * cost;
                    return `
                      <tr class="stock-audit-row" data-name="${escapeHtml((p.name || '').toLowerCase())}" style="border-bottom:1px solid var(--border-color); ${diff !== 0 ? 'background:rgba(15, 118, 110, 0.05);' : ''}">
                        <td style="padding:8px 9px;">
                          <div style="font-weight:700;">${escapeHtml(p.name)}</div>
                          <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(p.category || "-")} • ${isBn ? "ক্রয়মূল্য:" : "Buy Cost:"} ${formatMoney(cost)}</div>
                        </td>
                        <td style="padding:8px 9px; text-align:center; font-weight:700;">${sys} ${escapeHtml(p.unit || "pcs")}</td>
                        <td style="padding:8px 9px; text-align:center;">
                          <input type="number" step="any" class="form-control" style="height:32px; text-align:center; font-weight:700;" value="${phys}" data-pid="${p.id}" data-sys="${sys}" data-cost="${cost}" oninput="App.onStockAuditCountInput(this)" />
                        </td>
                        <td class="sa-diff-cell" style="padding:8px 9px; text-align:center; font-weight:700; color:${diff < 0 ? 'var(--danger)' : diff > 0 ? 'var(--success)' : 'var(--text-muted)'};">
                          ${diff > 0 ? '+' + diff : diff}
                        </td>
                        <td class="sa-val-cell" style="padding:8px 9px; text-align:right; font-weight:700; color:${valImpact < 0 ? 'var(--danger)' : valImpact > 0 ? 'var(--success)' : 'var(--text-muted)'};">
                          ${formatMoney(valImpact)}
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:10px;">${auditItemsPaginationHtml}</div>
          `;
        } else {
          const sortedAudits = [...(audits || [])].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
          const { pagedItems: pagedAudits, paginationHtml: auditLogsPaginationHtml } = window.App.paginate(sortedAudits, "stock_audit_logs");
          bodyHtml = `
            <div style="overflow-x:auto;">
              <table class="data-table" style="width:100%; border-collapse:collapse; font-size:12.5px;">
                <thead>
                  <tr style="background:var(--bg-surface-alt); text-align:left;">
                    <th style="padding:9px;">${isBn ? "অডিট নং ও তারিখ" : "Audit ID & Date"}</th>
                    <th style="padding:9px; text-align:center;">${isBn ? "সমন্বিত পণ্য সংখ্যা" : "Adjusted Items"}</th>
                    <th style="padding:9px; text-align:right;">${isBn ? "মোট ঘাটতি (Loss)" : "Total Shortage"}</th>
                    <th style="padding:9px; text-align:right;">${isBn ? "মোট অতিরিক্ত (Gain)" : "Total Surplus"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedAudits.length === 0 ? `
                    <tr><td colspan="4" style="padding:20px; text-align:center; color:var(--text-muted);">${isBn ? "পূর্ববর্তী কোনো স্টক অডিট রেকর্ড নেই।" : "No stock audit history yet."}</td></tr>
                  ` : pagedAudits.map(a => `
                    <tr style="border-bottom:1px solid var(--border-color);">
                      <td style="padding:9px;">
                        <div style="font-weight:700; font-family:monospace;">#${escapeHtml(a.id)}</div>
                        <div style="font-size:11px; color:var(--text-muted);">${escapeHtml((a.date || "").split("T")[0])}</div>
                      </td>
                      <td style="padding:9px; text-align:center; font-weight:700;">${(a.adjustments || []).length}</td>
                      <td style="padding:9px; text-align:right; font-weight:700; color:var(--danger);">${formatMoney(a.totalLossValue || 0)}</td>
                      <td style="padding:9px; text-align:right; font-weight:700; color:var(--success);">${formatMoney(a.totalGainValue || 0)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:10px;">${auditLogsPaginationHtml}</div>
          `;
        }

        container.innerHTML = `
          <div class="card" style="margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
              <div>
                <h2 style="font-size:17px; font-weight:700; margin:0;">🔍 ${isBn ? "ফিজিক্যাল স্টক অডিট ও স্টক মিলকরণ শিট" : "Physical Stock Audit & Reconciliation"}</h2>
                <div style="font-size:12px; color:var(--text-muted);">${isBn ? "দোকানের বাস্তব স্টক গণনা করে সফটওয়্যারের স্টকের সাথে গরমিল এক ক্লিকে সমন্বয় করুন" : "Compare physical shelf stock against system stock and reconcile variances in 1 click"}</div>
              </div>
              <div style="display:flex; gap:6px;">
                <button class="btn btn-sm ${tab === 'sheet' ? 'btn-primary' : 'btn-outline'}" onclick="window.App.stockAuditTab='sheet'; window.App.setActivePage('stock_audit_items', 1); App.renderStockAuditView();">🔍 ${isBn ? "স্টক গণনা শিট" : "Count Sheet"}</button>
                <button class="btn btn-sm ${tab === 'history' ? 'btn-primary' : 'btn-outline'}" onclick="window.App.stockAuditTab='history'; window.App.setActivePage('stock_audit_logs', 1); App.renderStockAuditView();">📜 ${isBn ? "অডিট হিস্ট্রি" : "Audit History"}</button>
              </div>
            </div>
            ${bodyHtml}
          </div>
        `;
      };

      window.App.filterStockAuditTable = function(q) {
        window.App.stockAuditSearchQuery = String(q || "");
        if (typeof window.App.setActivePage === "function") window.App.setActivePage("stock_audit_items", 1);
        window.App.renderStockAuditView().then(() => {
          const inp = document.getElementById("stockAuditSearchInp");
          if (inp) {
            inp.focus();
            const len = inp.value.length;
            try { inp.setSelectionRange(len, len); } catch (_) {}
          }
        });
      };

      window.App.onStockAuditCountInput = function(inp) {
        const pid = inp.getAttribute("data-pid");
        const sys = parseFloat(inp.getAttribute("data-sys")) || 0;
        const cost = parseFloat(inp.getAttribute("data-cost")) || 0;
        const phys = parseFloat(inp.value);
        if (isNaN(phys)) return;
        window.App._stockAuditDraftCounts[pid] = phys;
        const diff = roundMoney(phys - sys);
        const valImpact = roundMoney(diff * cost);
        const row = inp.closest("tr");
        if (row) {
          const diffCell = row.querySelector(".sa-diff-cell");
          const valCell = row.querySelector(".sa-val-cell");
          if (diffCell) {
            diffCell.textContent = diff > 0 ? `+${diff}` : `${diff}`;
            diffCell.style.color = diff < 0 ? "var(--danger)" : diff > 0 ? "var(--success)" : "var(--text-muted)";
          }
          if (valCell) {
            valCell.textContent = formatMoney(valImpact);
            valCell.style.color = valImpact < 0 ? "var(--danger)" : valImpact > 0 ? "var(--success)" : "var(--text-muted)";
          }
          row.style.background = diff !== 0 ? "rgba(37,99,235,0.05)" : "";
        }
      };

      window.App.commitPhysicalStockAudit = async function() {
        const isBn = getIsBn();
        const postExpense = document.getElementById("stockAuditPostExpense")?.checked;
        const products = await dbGetAll("products");
        const pendingAdjustments = [];
        let totalLossValue = 0;
        let totalGainValue = 0;

        for (const p of (products || [])) {
          if (window.App._stockAuditDraftCounts[p.id] === undefined) continue;
          const sys = parseFloat(p.currentStock) || 0;
          const phys = parseFloat(window.App._stockAuditDraftCounts[p.id]);
          if (isNaN(phys)) continue;
          const diff = roundMoney(phys - sys);
          if (Math.abs(diff) < 0.0001) continue;

          const cost = parseFloat(p.purchasePrice) || 0;
          const impact = roundMoney(diff * cost);
          if (impact < 0) totalLossValue += Math.abs(impact);
          else totalGainValue += impact;

          pendingAdjustments.push({
            productId: p.id,
            productName: p.name,
            systemStock: sys,
            physicalStock: phys,
            variance: diff,
            costImpact: impact
          });
        }

        if (pendingAdjustments.length === 0) {
          showToast(isBn ? "কোনো পণ্যের স্টকে পরিবর্তন বা গরমিল পাওয়া যায়নি" : "No stock variances entered to reconcile", "info");
          return;
        }

        const okAudit = await App.confirmAction({
          title: isBn ? "ফিজিক্যাল স্টক অডিট ও স্টক সমন্বয় নিশ্চিতকরণ" : "Confirm Physical Stock Audit Reconciliation",
          message: isBn
            ? `আপনি কি ${pendingAdjustments.length} টি পণ্যের বাস্তব স্টক সফটওয়্যারে চূড়ান্তভাবে সমন্বয় করতে চান?`
            : `Are you sure you want to reconcile ${pendingAdjustments.length} product stock counts?`,
          details: isBn
            ? `মোট স্টক ঘাটতি (Loss): ${formatMoney(totalLossValue)} • মোট অতিরিক্ত স্টক (Gain): ${formatMoney(totalGainValue)}`
            : `Total Shortage Loss: ${formatMoney(totalLossValue)} • Total Surplus Gain: ${formatMoney(totalGainValue)}`,
          confirmText: isBn ? "✅ হ্যাঁ, স্টক সমন্বয় করুন" : "✅ Reconcile Stock",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: totalLossValue > 0,
          icon: "🔍"
        });
        if (!okAudit) return;

        const auditId = "AUD-" + Date.now().toString().slice(-6);
        const nowIso = new Date().toISOString();

        for (const adj of pendingAdjustments) {
          await recordStockMovement(adj.productId, "Physical Stock Audit", adj.variance, `Stock Audit #${auditId} (System: ${adj.systemStock} -> Physical: ${adj.physicalStock})`, auditId, nowIso);
        }

        let linkedExpId = null;
        if (postExpense && totalLossValue > 0) {
          linkedExpId = "EXP-AUD-" + Date.now().toString().slice(-6);
          await dbPut("expenses", {
            id: linkedExpId,
            title: `ফিজিক্যাল স্টক অডিট ঘাটতি (#${auditId})`,
            category: "Damaged / Stock Write-Off",
            amount: roundMoney(totalLossValue),
            paymentMethod: "Stock Write-Off",
            notes: `Stock Audit #${auditId} (${pendingAdjustments.length} items adjusted)`,
            date: nowIso,
            createdAt: nowIso
          });
        }

        await dbPut("stockAudits", {
          id: auditId,
          date: nowIso,
          createdAt: nowIso,
          adjustments: pendingAdjustments,
          totalLossValue: roundMoney(totalLossValue),
          totalGainValue: roundMoney(totalGainValue),
          expenseId: linkedExpId
        });

        window.App._stockAuditDraftCounts = {};
        showToast(isBn ? `${pendingAdjustments.length} টি পণ্যের স্টক সফলভাবে সমন্বয় ও অডিট সংরক্ষিত হয়েছে!` : `Reconciled ${pendingAdjustments.length} products!`, "success");
        window.App.renderStockAuditView();
      };
    })();

    // ============================================================================
    // STANDALONE ENTERPRISE MODULES SUITE
    // 1. Warranty, Service & RMA Center (warranty_center / warranty_lookup)
    // 2. Damage, Waste & Write-Off Register (damage_register / damage_writeoff)
    // 3. Cheque & PDC Clearing Register (cheque_register)
    // 4. Smart Reorder & Procurement Board (smart_reorder)
    // 5. Loyalty, Membership Tiers & Coupons Hub (loyalty_center / loyalty_credit)
    // 6. Fixed Assets & Depreciation Register (fixed_assets)
    // ============================================================================
    (function initStandaloneEnterpriseModulesSuite() {
      const getIsBn = () => (((window.App?._activePrintRenderLang || window.App?.currentLang || "en")) === "bn");

      // --------------------------------------------------------------------------
      // 1. WARRANTY, AFTER-SALES SERVICE & RMA CENTER (ওয়ারেন্টি ও সার্ভিসিং সেন্টার)
      // --------------------------------------------------------------------------
      window.App.warrantyCenterTab = "claims";
      window.App.warrantyStatusFilter = "All";
      window.App.warrantySearchQuery = window.App.warrantySearchQuery || "";

      window.App.renderWarrantyCenterView = async function(container) {
        if (!container) container = document.getElementById("viewContainer");
        if (!container) return;
        const isBn = getIsBn();
        const tab = window.App.warrantyCenterTab || "claims";
        const statusFilter = window.App.warrantyStatusFilter || "All";
        const wSearch = (window.App.warrantySearchQuery || "").trim().toLowerCase();

        const [claimsRaw, invoicesRaw] = await Promise.all([
          dbGetAll("warrantyClaims"),
          dbGetAll("invoices")
        ]);
        const claims = (claimsRaw || []).slice().sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        const invoices = invoicesRaw || [];

        const receivedCnt = claims.filter(c => c.status === "Received").length;
        const supplierCnt = claims.filter(c => c.status === "Sent to Supplier").length;
        const readyCnt = claims.filter(c => c.status === "Ready / Replaced").length;
        const deliveredCnt = claims.filter(c => c.status === "Delivered to Customer").length;
        const totalServiceRev = claims.reduce((s, c) => s + (parseFloat(c.serviceChargePaid) || 0), 0);

        if (!window.App._paginationCallbacks) window.App._paginationCallbacks = {};
        const _reRenderWarranty = () => window.App.renderWarrantyCenterView();
        window.App._paginationCallbacks["warranty_claims"] = _reRenderWarranty;
        window.App._paginationCallbacks["warranty_rma"] = _reRenderWarranty;

        let bodyHtml = "";
        if (tab === "claims") {
          const filteredClaims = claims.filter(c => {
            if (statusFilter !== "All" && c.status !== statusFilter) return false;
            if (wSearch) {
              const hay = `${c.id || ""} ${c.itemName || ""} ${c.serialNumber || ""} ${c.customerName || ""} ${c.customerPhone || ""} ${c.invoiceNo || ""} ${c.issueNote || ""}`.toLowerCase();
              if (!hay.includes(wSearch)) return false;
            }
            return true;
          });
          const { pagedItems: pagedClaims, paginationHtml: claimsPaginationHtml } = window.App.paginate(filteredClaims, "warranty_claims");
          bodyHtml = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${[
                  { k: "All", l: isBn ? `সকল জব (${claims.length})` : `All (${claims.length})` },
                  { k: "Received", l: isBn ? `১. গৃহীত (${receivedCnt})` : `Received (${receivedCnt})` },
                  { k: "Sent to Supplier", l: isBn ? `২. কোম্পানিতে প্রেরিত (${supplierCnt})` : `At Supplier (${supplierCnt})` },
                  { k: "Ready / Replaced", l: isBn ? `৩. প্রস্তুত/রিপ্লেসড (${readyCnt})` : `Ready (${readyCnt})` },
                  { k: "Delivered to Customer", l: isBn ? `৪. হস্তান্তরিত (${deliveredCnt})` : `Delivered (${deliveredCnt})` }
                ].map(st => `
                  <button type="button" class="btn btn-xs ${statusFilter === st.k ? 'btn-primary' : 'btn-outline'}" onclick="window.App.warrantyStatusFilter='${st.k}'; window.App.setActivePage('warranty_claims', 1); App.renderWarrantyCenterView();">
                    ${st.l}
                  </button>
                `).join("")}
              </div>
              <input type="text" id="warrantyClaimsSearchInp" class="form-control" style="max-width:260px; height:34px; font-size:12px;" placeholder="${isBn ? 'টোকেন, সিরিয়াল, গ্রাহক বা ফোন খুঁজুন...' : 'Search token, serial, customer...'}" value="${escapeHtml(window.App.warrantySearchQuery || '')}" oninput="App.filterWarrantyClaimsTable(this.value)" />
            </div>

            <div class="table-container">
              <table id="warrantyClaimsTable" style="font-size:12px; width:100%;">
                <thead>
                  <tr>
                    <th>${isBn ? "টোকেন ও তারিখ" : "Token & Date"}</th>
                    <th>${isBn ? "পণ্য ও সিরিয়াল/IMEI" : "Product & Serial"}</th>
                    <th>${isBn ? "গ্রাহক ও রেফারেন্স চালান" : "Customer & Invoice"}</th>
                    <th>${isBn ? "সমস্যার বিবরণ ও সাপ্লায়ার RMA" : "Issue & RMA Info"}</th>
                    <th style="text-align:right;">${isBn ? "সার্ভিস চার্জ" : "Service Fee"}</th>
                    <th>${isBn ? "বর্তমান স্ট্যাটাস" : "Status"}</th>
                    <th style="text-align:right;">${isBn ? "অ্যাকশন" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedClaims.length === 0 ? `
                    <tr><td colspan="7" style="text-align:center; padding:28px; color:var(--text-muted);">${isBn ? "কোনো ওয়ারেন্টি ক্লেইম বা সার্ভিসিং রেকর্ড পাওয়া যায়নি।" : "No warranty claims or service jobs found."}</td></tr>
                  ` : pagedClaims.map(c => {
                    const searchStr = `${c.id} ${c.itemName} ${c.serialNumber} ${c.customerName} ${c.customerPhone} ${c.invoiceNo} ${c.issueNote}`.toLowerCase();
                    const fee = parseFloat(c.serviceChargePaid) || 0;
                    return `
                      <tr class="wc-row" data-search="${escapeHtml(searchStr)}">
                        <td>
                          <div style="font-weight:700; font-family:monospace; color:var(--primary);">#${escapeHtml(c.id)}</div>
                          <div style="font-size:10.5px; color:var(--text-muted);">${formatDate(c.createdAt)}</div>
                        </td>
                        <td>
                          <div style="font-weight:700;">📦 ${escapeHtml(c.itemName)}</div>
                          <div style="font-size:11px; font-family:monospace;">S/N: <code>${escapeHtml(c.serialNumber || "N/A")}</code></div>
                          ${c.replacementSerial ? `<div style="font-size:10.5px; color:var(--success); font-weight:700;">🔄 New S/N: ${escapeHtml(c.replacementSerial)}</div>` : ""}
                        </td>
                        <td>
                          <div style="font-weight:700;">👤 ${escapeHtml(c.customerName)}</div>
                          <div style="font-size:11px; color:var(--text-muted);">📞 ${escapeHtml(c.customerPhone || "-")} • 🧾 #${escapeHtml(c.invoiceNo || "DIRECT")}</div>
                        </td>
                        <td>
                          <div style="font-weight:700; color:var(--danger);">⚠️ ${escapeHtml(c.issueNote || "-")}</div>
                          ${c.supplierName ? `<div style="font-size:11px; color:var(--text-muted);">🏢 ${isBn ? "সাপ্লায়ার:" : "Supplier:"} ${escapeHtml(c.supplierName)} ${c.rmaRef ? `(${escapeHtml(c.rmaRef)})` : ""}</div>` : ""}
                        </td>
                        <td style="text-align:right; font-family:monospace;">
                          ${fee > 0 ? `<span class="badge bg-success-lt c-success" style="font-weight:700;">${formatMoney(fee)}</span>` : `<span style="color:var(--text-muted); font-size:11px;">${isBn ? "ফ্রি ওয়ারেন্টি" : "Free Warranty"}</span>`}
                        </td>
                        <td>
                          <select class="form-control" style="height:28px; font-size:11px; font-weight:700; width:155px; padding:2px 6px;" onchange="App.updateWarrantyClaimStatus('${c.id}', this.value); setTimeout(() => App.renderWarrantyCenterView(), 120);">
                            ${[
                              { v: "Received", l: isBn ? "১. কাস্টমার হতে গৃহীত" : "1. Received" },
                              { v: "Sent to Supplier", l: isBn ? "২. কোম্পানিতে প্রেরিত" : "2. Sent to Supplier" },
                              { v: "Ready / Replaced", l: isBn ? "৩. মেরামত/রিপ্লেস সম্পন্ন" : "3. Ready / Replaced" },
                              { v: "Delivered to Customer", l: isBn ? "৪. কাস্টমারকে হস্তান্তর" : "4. Delivered" }
                            ].map(st => `<option value="${st.v}" ${c.status === st.v ? 'selected' : ''}>${st.l}</option>`).join("")}
                          </select>
                        </td>
                        <td style="text-align:right;">
                          <div style="display:flex; gap:4px; justify-content:flex-end; flex-wrap:wrap;">
                            <button type="button" class="btn btn-xs btn-outline" onclick="App.openWarrantyClaimSlipPrint('${c.id}')" title="${isBn ? 'টোকেন প্রিন্ট' : 'Print Token'}">🖨️ ${isBn ? "স্লিপ" : "Slip"}</button>
                            <button type="button" class="btn btn-xs btn-outline" style="color:var(--primary); border-color:var(--primary);" onclick="App.openWarrantyRmaAndFeeModal('${c.id}')" title="${isBn ? 'RMA ও সার্ভিস চার্জ' : 'RMA & Service Fee'}">⚙️ ${isBn ? "RMA/ফি" : "RMA/Fee"}</button>
                            <button type="button" class="btn btn-xs btn-outline c-danger" onclick="App.deleteWarrantyClaim('${c.id}')" title="${isBn ? 'মুছুন' : 'Delete'}">🗑️</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:10px;">${claimsPaginationHtml}</div>
          `;
        } else if (tab === "lookup") {
          bodyHtml = `
            <div style="margin-bottom:12px;">
              <input type="text" id="warrantySearchInput" class="form-control" placeholder="${isBn ? 'সিরিয়াল/IMEI নম্বর, ইনভয়েস নং বা কাস্টমারের মোবাইল নম্বর লিখে খুঁজুন...' : 'Search by Serial/IMEI, Invoice No, or Customer Phone...'}" oninput="App.searchWarrantyRecords(this.value)" />
            </div>
            <div id="warrantySearchResults" style="max-height:520px; overflow-y:auto;"></div>
          `;
        } else if (tab === "supplier_rma") {
          const rmaClaims = claims.filter(c => c.status === "Sent to Supplier" || c.supplierName || c.rmaRef);
          const { pagedItems: pagedRmaClaims, paginationHtml: rmaPaginationHtml } = window.App.paginate(rmaClaims, "warranty_rma");
          bodyHtml = `
            <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color); margin-bottom:12px; font-size:12px;">
              🏢 ${isBn ? "যেসব ত্রুটিযুক্ত পণ্য রিপ্লেসমেন্ট বা মেরামতের জন্য সাপ্লায়ার/কোম্পানির কাছে পাঠানো হয়েছে সেগুলোর তালিকা ও ট্র্যাকিং:" : "Items sent to supplier/manufacturer for RMA replacement or repair:"}
            </div>
            <div class="table-container">
              <table style="font-size:12px; width:100%;">
                <thead>
                  <tr>
                    <th>${isBn ? "টোকেন নং" : "Token"}</th>
                    <th>${isBn ? "পণ্য ও পুরাতন সিরিয়াল" : "Product & Old S/N"}</th>
                    <th>${isBn ? "সাপ্লায়ার / কোম্পানি ও RMA নং" : "Supplier & RMA Ref"}</th>
                    <th>${isBn ? "নতুন রিপ্লেসমেন্ট সিরিয়াল" : "Replacement S/N"}</th>
                    <th>${isBn ? "স্ট্যাটাস" : "Status"}</th>
                    <th style="text-align:right;">${isBn ? "অ্যাকশন" : "Action"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedRmaClaims.length === 0 ? `
                    <tr><td colspan="6" style="text-align:center; padding:24px; color:var(--text-muted);">${isBn ? "বর্তমানে কোনো পণ্য কোম্পানিতে বা সাপ্লায়ার RMA তে নেই।" : "No supplier RMA items found."}</td></tr>
                  ` : pagedRmaClaims.map(c => `
                    <tr>
                      <td style="font-weight:700; font-family:monospace;">#${escapeHtml(c.id)}</td>
                      <td>
                        <div style="font-weight:700;">${escapeHtml(c.itemName)}</div>
                        <div style="font-size:11px;">Old S/N: <code>${escapeHtml(c.serialNumber || "N/A")}</code></div>
                      </td>
                      <td>
                        <div style="font-weight:700; color:var(--primary);">${escapeHtml(c.supplierName || (isBn ? "নির্ধারিত নয়" : "Not Assigned"))}</div>
                        <div style="font-size:11px;">RMA Ref: ${escapeHtml(c.rmaRef || "-")}</div>
                      </td>
                      <td>
                        ${c.replacementSerial ? `<span class="badge bg-success-lt c-success" style="font-family:monospace;">${escapeHtml(c.replacementSerial)}</span>` : `<span style="color:var(--text-muted);">-</span>`}
                      </td>
                      <td><span class="badge bg-warning-lt c-warning" style="font-weight:700;">${escapeHtml(c.status)}</span></td>
                      <td style="text-align:right;">
                        <button type="button" class="btn btn-xs btn-primary" onclick="App.openWarrantyRmaAndFeeModal('${c.id}')">✏️ ${isBn ? "RMA আপডেট" : "Update RMA"}</button>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:10px;">${rmaPaginationHtml}</div>
          `;
        }

        container.innerHTML = `
          <div class="card" style="margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
              <div>
                <h2 style="font-size:17px; font-weight:700; margin:0;">🛡️ ${isBn ? "ওয়ারেন্টি, আফটার-সেলস সার্ভিসিং ও RMA সেন্টার" : "Warranty, After-Sales Service & RMA Center"}</h2>
                <div style="font-size:12px; color:var(--text-muted);">${isBn ? "সিরিয়াল/IMEI ওয়ারেন্টি যাচাই, সার্ভিস জব টোকেন, কোম্পানি RMA ও পেইড সার্ভিস চার্জ ব্যবস্থাপনা" : "Serial/IMEI verification, service claim tokens, supplier RMA & paid repair billing"}</div>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn btn-sm btn-primary" onclick="App.openDirectWarrantyJobModal()">
                  ➕ ${isBn ? "নতুন সার্ভিসিং / ক্লেইম এন্ট্রি" : "New Service / Claim Job"}
                </button>
              </div>
            </div>

            <div class="grid-4" style="margin-bottom:14px;">
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "চলমান সার্ভিস জব" : "Active Claims"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--primary);">${receivedCnt + supplierCnt + readyCnt}${isBn ? " টি" : ""}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "কোম্পানি / সাপ্লায়ারে প্রেরিত" : "Sent to Supplier (RMA)"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--warning);">${supplierCnt}${isBn ? " টি" : ""}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "ডেলিভারির জন্য প্রস্তুত ও সম্পন্ন" : "Ready & Delivered"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--success);">${readyCnt} / ${deliveredCnt}${isBn ? " টি" : ""}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "আদায়কৃত সার্ভিসিং ফি" : "Collected Service Fees"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--success);">${formatMoney(totalServiceRev)}</div>
              </div>
            </div>

            <div style="display:flex; gap:6px; flex-wrap:wrap; border-bottom:1px solid var(--border-color); padding-bottom:10px; margin-bottom:14px;">
              <button type="button" class="btn btn-sm ${tab === 'claims' ? 'btn-primary' : 'btn-outline'}" onclick="window.App.warrantyCenterTab='claims'; window.App.setActivePage('warranty_claims', 1); App.renderWarrantyCenterView();">
                🛠️ ${isBn ? `সার্ভিস ও ক্লেইম খাতা (${claims.length})` : `Service & Claims (${claims.length})`}
              </button>
              <button type="button" class="btn btn-sm ${tab === 'lookup' ? 'btn-primary' : 'btn-outline'}" onclick="window.App.warrantyCenterTab='lookup'; window.App.setActivePage('warranty_serials', 1); App.renderWarrantyCenterView();">
                🔍 ${isBn ? "সিরিয়াল / ইনভয়েস ওয়ারেন্টি যাচাই" : "Serial / Invoice Warranty Lookup"}
              </button>
              <button type="button" class="btn btn-sm ${tab === 'supplier_rma' ? 'btn-primary' : 'btn-outline'}" onclick="window.App.warrantyCenterTab='supplier_rma'; window.App.setActivePage('warranty_rma', 1); App.renderWarrantyCenterView();">
                🏢 ${isBn ? `সাপ্লায়ার RMA ট্র্যাকিং (${supplierCnt})` : `Supplier RMA (${supplierCnt})`}
              </button>
            </div>

            ${bodyHtml}
          </div>
        `;

        if (tab === "lookup") {
          setTimeout(() => this.searchWarrantyRecords(""), 40);
        }
      };

      window.App.filterWarrantyClaimsTable = function(q) {
        window.App.warrantySearchQuery = String(q || "");
        if (typeof window.App.setActivePage === "function") window.App.setActivePage("warranty_claims", 1);
        window.App.renderWarrantyCenterView().then(() => {
          const inp = document.getElementById("warrantyClaimsSearchInp");
          if (inp) {
            inp.focus();
            const len = inp.value.length;
            try { inp.setSelectionRange(len, len); } catch (_) {}
          }
        });
      };

      window.App.openDirectWarrantyJobModal = async function() {
        const isBn = getIsBn();
        const [products, customers, suppliers] = await Promise.all([
          dbGetAll("products"),
          dbGetAll("customers"),
          dbGetAll("suppliers")
        ]);
        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">🛠️ ${isBn ? "নতুন ওয়ারেন্টি ক্লেইম বা সার্ভিসিং জব গ্রহণ" : "New Warranty Claim / Service Job"}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:580px;">
            <form onsubmit="event.preventDefault(); App.submitDirectWarrantyJob();">
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:10px; border:1px solid var(--border-color); margin-bottom:12px;">
                <div style="font-size:11.5px; font-weight:700; color:var(--primary); margin-bottom:8px;">👤 ${isBn ? "গ্রাহক ও পণ্যের তথ্য (Customer & Device Details)" : "Customer & Product Information"}</div>
                <div class="grid-2" style="gap:10px; margin-bottom:8px;">
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">${isBn ? "গ্রাহকের নাম *:" : "Customer Name *:"}</label>
                    <input type="text" id="dwjCustName" list="dwjCustList" class="form-control" required placeholder="${isBn ? 'গ্রাহকের নাম লিখুন' : 'Customer Name'}" />
                    <datalist id="dwjCustList">
                      ${(customers || []).map(c => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.phone || '')}</option>`).join("")}
                    </datalist>
                  </div>
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">${isBn ? "মোবাইল নম্বর *:" : "Customer Phone *:"}</label>
                    <input type="text" id="dwjCustPhone" class="form-control" style="font-family:monospace;" required placeholder="01XXXXXXXXX" />
                  </div>
                </div>
                <div class="grid-2" style="gap:10px;">
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">${isBn ? "পণ্যের নাম / মডেল *:" : "Product / Model Name *:"}</label>
                    <input type="text" id="dwjItemName" list="dwjProdList" class="form-control" required placeholder="${isBn ? 'পণ্যের নাম বা মডেল' : 'Product Name'}" />
                    <datalist id="dwjProdList">
                      ${(products || []).map(p => `<option value="${escapeHtml(p.name)}"></option>`).join("")}
                    </datalist>
                  </div>
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">${isBn ? "সিরিয়াল / IMEI নম্বর:" : "Serial / IMEI Number:"}</label>
                    <input type="text" id="dwjSerial" class="form-control" style="font-family:monospace;" placeholder="S/N or IMEI" />
                  </div>
                </div>
              </div>

              <div class="grid-2" style="gap:10px;">
                <div class="form-group">
                  <label class="form-label">${isBn ? "বিক্রয় চালান নং (যদি থাকে):" : "Sales Invoice No (Optional):"}</label>
                  <input type="text" id="dwjInvNo" class="form-control" style="font-family:monospace;" placeholder="e.g. INV-1001" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "সাপ্লায়ার / কোম্পানি (ঐচ্ছিক):" : "Supplier / Brand (Optional):"}</label>
                  <input type="text" id="dwjSupplier" list="dwjSupList" class="form-control" placeholder="${isBn ? 'কোম্পানি বা মহাজনের নাম' : 'Supplier Name'}" />
                  <datalist id="dwjSupList">
                    ${(suppliers || []).map(s => `<option value="${escapeHtml(s.name)}"></option>`).join("")}
                  </datalist>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "সমস্যার বিবরণ (Fault / Defect Details) *:" : "Problem / Issue Description *:"}</label>
                <input type="text" id="dwjIssue" class="form-control" required placeholder="${isBn ? 'যেমন: ডিসপ্লে আসেনা / ব্যাটারি ব্যাকআপ কম / পাওয়ার সমস্যা' : 'Describe fault'}" />
              </div>
              <div class="modal-footer" style="margin-top:12px; padding-top:10px; border-top:1px solid var(--border-color); display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
                <button type="submit" class="btn btn-primary" style="font-weight:700;">
                  ✅ ${isBn ? "জব সংরক্ষণ ও সার্ভিস টোকেন প্রিন্ট" : "Save Job & Print Service Token"}
                </button>
              </div>
            </form>
          </div>
        `;
        this.openModal(html);
      };

      window.App.submitDirectWarrantyJob = async function() {
        const customerName = (document.getElementById("dwjCustName")?.value || "").trim();
        const customerPhone = (document.getElementById("dwjCustPhone")?.value || "").trim();
        const itemName = (document.getElementById("dwjItemName")?.value || "").trim();
        const serialNumber = (document.getElementById("dwjSerial")?.value || "").trim() || "N/A";
        const invoiceNo = (document.getElementById("dwjInvNo")?.value || "").trim() || "WALK-IN";
        const supplierName = (document.getElementById("dwjSupplier")?.value || "").trim();
        const issueNote = (document.getElementById("dwjIssue")?.value || "").trim();
        if (!customerName || !itemName || !issueNote) return;

        const nowIso = new Date().toISOString();
        const claimId = "WCLM-" + Date.now().toString().slice(-6);
        await dbPut("warrantyClaims", {
          id: claimId,
          invoiceNo,
          customerName,
          customerPhone,
          itemName,
          serialNumber,
          supplierName,
          issueNote,
          status: "Received",
          serviceChargePaid: 0,
          createdAt: nowIso,
          updatedAt: nowIso
        });
        this.closeModal();
        showToast("নতুন ওয়ারেন্টি / সার্ভিস জব এন্ট্রি হয়েছে", "success");
        if (this.currentView === "warranty_center" || this.currentView === "warranty_lookup") {
          this.renderWarrantyCenterView();
        }
        this.openWarrantyClaimSlipPrint(claimId);
      };

      window.App.openWarrantyRmaAndFeeModal = async function(claimId) {
        const c = await dbGet("warrantyClaims", claimId);
        if (!c) return;
        const isBn = getIsBn();
        const [suppliers, accounts] = await Promise.all([
          dbGetAll("suppliers"),
          dbGetAll("bankAccounts")
        ]);

        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">⚙️ ${isBn ? `সাপ্লায়ার RMA ও পেইড সার্ভিস ফি (#${escapeHtml(c.id)})` : `Supplier RMA & Service Fee (#${escapeHtml(c.id)})`}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:560px;">
            <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; margin-bottom:12px; border:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; font-size:12px;">
              <div>
                <strong>📦 ${escapeHtml(c.itemName || '')}</strong> • <span style="font-family:monospace;">S/N: ${escapeHtml(c.serialNumber || 'N/A')}</span>
                <div style="color:var(--text-muted); margin-top:2px;">👤 ${escapeHtml(c.customerName || '')} (${escapeHtml(c.customerPhone || '')})</div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:11px; color:var(--text-muted);">${isBn ? "পূর্বে আদায়কৃত চার্জ" : "Previously Paid Fee"}</div>
                <div style="font-weight:700; color:var(--success); font-variant-numeric:tabular-nums;">${formatMoney(c.serviceChargePaid || 0)}</div>
              </div>
            </div>
            <form onsubmit="event.preventDefault(); App.saveWarrantyRmaAndFee('${c.id}');">
              <div class="grid-2" style="gap:10px;">
                <div class="form-group">
                  <label class="form-label">${isBn ? "সাপ্লায়ার / কোম্পানির নাম:" : "Supplier / Brand Name:"}</label>
                  <input type="text" id="wrmaSupplier" list="wrmaSupList" class="form-control" value="${escapeHtml(c.supplierName || '')}" placeholder="${isBn ? 'মহাজন বা কোম্পানির নাম' : 'Supplier Name'}" />
                  <datalist id="wrmaSupList">
                    ${(suppliers || []).map(s => `<option value="${escapeHtml(s.name)}"></option>`).join("")}
                  </datalist>
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "কোম্পানি RMA / চালান রেফারেন্স:" : "Supplier RMA Reference:"}</label>
                  <input type="text" id="wrmaRef" class="form-control" style="font-family:monospace;" value="${escapeHtml(c.rmaRef || '')}" placeholder="e.g. RMA-502" />
                </div>
              </div>
              <div class="grid-2" style="gap:10px;">
                <div class="form-group">
                  <label class="form-label">${isBn ? "নতুন রিপ্লেসমেন্ট সিরিয়াল/IMEI:" : "Replacement Serial/IMEI:"}</label>
                  <input type="text" id="wrmaNewSerial" class="form-control" style="font-family:monospace;" value="${escapeHtml(c.replacementSerial || '')}" placeholder="New replaced S/N" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "বর্তমান স্ট্যাটাস:" : "Job Status:"}</label>
                  <select id="wrmaStatus" class="form-control" style="font-weight:700;">
                    ${["Received", "Sent to Supplier", "Ready / Replaced", "Delivered to Customer"].map(st => `<option value="${st}" ${c.status === st ? 'selected' : ''}>${st}</option>`).join("")}
                  </select>
                </div>
              </div>

              <div style="background:rgba(16,185,129,0.06); padding:10px 12px; border-radius:8px; border:1px solid rgba(16,185,129,0.25); margin:10px 0;">
                <div style="font-size:12px; font-weight:700; color:var(--success); margin-bottom:8px;">💰 ${isBn ? "পেইড সার্ভিসিং / পার্টস ফি আদায় (ক্যাশ বা ব্যাংক লেজারে জমা হবে):" : "Paid Service / Repair Fee Collection:"}</div>
                <div class="grid-2" style="gap:10px;">
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">${isBn ? "নতুন আদায়কৃত সার্ভিস ফি (৳):" : "Collect Service Fee Now (৳):"}</label>
                    <input type="number" step="any" min="0" id="wrmaFeeAmt" class="form-control" value="0" style="font-weight:700; font-variant-numeric:tabular-nums;" />
                  </div>
                  <div class="form-group" style="margin:0;">
                    <label class="form-label">${isBn ? "পেমেন্ট মাধ্যম:" : "Payment Method:"}</label>
                    <select id="wrmaPayMethod" class="form-control" onchange="const bg = document.getElementById('wrmaBankGroup'); if(bg) bg.style.display = this.value === 'Cash' ? 'none' : 'block';">
                      <option value="Cash">💵 ${isBn ? "ক্যাশ (ক্যাশ লেজার)" : "Cash (Cash Ledger)"}</option>
                      <option value="Bank">🏦 ${isBn ? "ব্যাংক অ্যাকাউন্ট" : "Bank Account"}</option>
                      <option value="MFS">📱 ${isBn ? "MFS (বিকাশ/নগদ/রকেট)" : "MFS (bKash/Nagad/Rocket)"}</option>
                    </select>
                  </div>
                </div>
                <div class="form-group" id="wrmaBankGroup" style="display:none; margin-top:8px; margin-bottom:0;">
                  <label class="form-label">${isBn ? "ব্যাংক / ওয়ালেট অ্যাকাউন্ট নির্বাচন করুন:" : "Select Bank/MFS Account:"}</label>
                  <select id="wrmaBankAcc" class="form-control">
                    ${(accounts || []).map(b => `<option value="${b.id}">${escapeHtml(b.bankName)} (${escapeHtml(b.accountNumber || '')})</option>`).join("")}
                  </select>
                </div>
              </div>

              <div class="modal-footer" style="margin-top:12px; padding-top:10px; border-top:1px solid var(--border-color); display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
                <button type="submit" class="btn btn-primary" style="font-weight:700;">
                  💾 ${isBn ? "আপডেট ও সংরক্ষণ করুন" : "Save RMA & Service Fee"}
                </button>
              </div>
            </form>
          </div>
        `;
        this.openModal(html);
      };

      window.App.saveWarrantyRmaAndFee = async function(claimId) {
        const c = await dbGet("warrantyClaims", claimId);
        if (!c) return;
        const nowIso = new Date().toISOString();
        c.supplierName = (document.getElementById("wrmaSupplier")?.value || "").trim();
        c.rmaRef = (document.getElementById("wrmaRef")?.value || "").trim();
        c.replacementSerial = (document.getElementById("wrmaNewSerial")?.value || "").trim();
        c.status = document.getElementById("wrmaStatus")?.value || c.status;

        const addFee = Math.max(0, parseFloat(document.getElementById("wrmaFeeAmt")?.value) || 0);
        const method = document.getElementById("wrmaPayMethod")?.value || "Cash";
        const bankAccId = document.getElementById("wrmaBankAcc")?.value || "";

        if (addFee > 0) {
          c.serviceChargePaid = roundMoney((parseFloat(c.serviceChargePaid) || 0) + addFee);
          const incId = "INC-SRV-" + Date.now().toString().slice(-6);
          c._serviceIncomeIds = Array.isArray(c._serviceIncomeIds) ? c._serviceIncomeIds : [];
          c._serviceIncomeIds.push(incId);
          await dbPut("income", {
            id: incId,
            category: "Service & Repair Charge",
            title: `ওয়ারেন্টি/সার্ভিসিং চার্জ (#${c.id} - ${c.itemName})`,
            amount: addFee,
            paymentMethod: method,
            bankAccountId: method !== "Cash" ? bankAccId : null,
            notes: `Customer: ${c.customerName} (${c.customerPhone || ''}), S/N: ${c.serialNumber || 'N/A'}`,
            date: nowIso.slice(0, 10),
            createdAt: nowIso
          });

          if (method !== "Cash" && bankAccId) {
            const acc = await dbGet("bankAccounts", bankAccId);
            if (acc) {
              acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) + addFee);
              acc.updatedAt = nowIso;
              await dbPut("bankAccounts", acc);

              const btId = "BT-INC-" + incId;
              c._serviceBankTxIds = Array.isArray(c._serviceBankTxIds) ? c._serviceBankTxIds : [];
              c._serviceBankTxIds.push(btId);
              await dbPut("bankTransactions", {
                id: btId,
                accountId: acc.id,
                bankName: acc.bankName,
                type: "Deposit",
                amount: addFee,
                source: `Service Fee #${c.id} (${c.customerName})`,
                refNo: incId,
                date: nowIso,
                description: `Service & Repair Charge for #${c.id}`,
                runningBalance: acc.currentBalance,
                createdAt: nowIso
              });
            }
          }
        }

        c.updatedAt = nowIso;
        await dbPut("warrantyClaims", c);
        this.closeModal();
        showToast("ওয়ারেন্টি RMA ও সার্ভিস ফি সফলভাবে আপডেট হয়েছে", "success");
        if (this.currentView === "warranty_center" || this.currentView === "warranty_lookup") {
          this.renderWarrantyCenterView();
        }
      };

      window.App.deleteWarrantyClaim = async function(claimId) {
        const isBn = getIsBn();
        const c = await dbGet("warrantyClaims", claimId);
        if (!c) return;
        const ok = await App.confirmAction({
          title: isBn ? "ওয়ারেন্টি ক্লেইম রেকর্ড মুছে ফেলার নিশ্চয়তা" : "Confirm Delete Warranty Claim",
          message: isBn ? `আপনি কি ওয়ারেন্টি টোকেন #${c.id} (${c.itemName || 'পণ্য'}) মুছে ফেলতে চান?` : `Delete warranty claim #${c.id}?`,
          details: isBn ? "এটি স্মার্ট রিসাইকেল বিনে ৩০ দিন সংরক্ষিত থাকবে। যুক্ত থাকা সার্ভিস চার্জ আয় ও ব্যাংক লেনদেন স্বয়ংক্রিয়ভাবে পূর্বাবস্থায় ফিরে যাবে।" : "Moved to Recycle Bin for 30 days. Linked service fees & bank entries will be reversed.",
          confirmText: isBn ? "🗑️ রিসাইকেল বিনে পাঠান" : "🗑️ Move to Recycle Bin",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: true,
          icon: "🛡️"
        });
        if (!ok) return;

        // Clean up linked service charge income & bank transactions (preserve copies for Recycle Bin restore)
        const allInc = (await dbGetAll("income")) || [];
        const trackedIncIds = new Set(Array.isArray(c._serviceIncomeIds) ? c._serviceIncomeIds.map(String) : []);
        const matchedIncs = allInc.filter(inc => inc && (
          trackedIncIds.has(String(inc.id)) ||
          (String(inc.id).startsWith("INC-SRV-") && String(inc.title || "").includes(`#${c.id}`))
        ));
        c._linkedIncomeRecords = matchedIncs.map(x => Object.assign({}, x));
        const matchedIncIdSet = new Set(matchedIncs.map(x => String(x.id)));
        for (const inc of matchedIncs) {
          await dbDelete("income", inc.id);
        }

        const allBts = (await dbGetAll("bankTransactions")) || [];
        const trackedBtIds = new Set(Array.isArray(c._serviceBankTxIds) ? c._serviceBankTxIds.map(String) : []);
        const matchedBts = allBts.filter(bt => bt && (
          trackedBtIds.has(String(bt.id)) ||
          (bt.refNo && matchedIncIdSet.has(String(bt.refNo))) ||
          (String(bt.id).startsWith("BT-INC-") && (String(bt.source || "").includes(`#${c.id}`) || String(bt.description || "").includes(`#${c.id}`)))
        ));
        c._linkedBankTxRecords = matchedBts.map(x => Object.assign({}, x));
        for (const bt of matchedBts) {
          const btAmt = parseFloat(bt.amount) || 0;
          if (bt.accountId && btAmt > 0) {
            const acc = await dbGet("bankAccounts", bt.accountId);
            if (acc) {
              acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - btAmt);
              acc.updatedAt = new Date().toISOString();
              await dbPut("bankAccounts", acc);
            }
          }
          await dbDelete("bankTransactions", bt.id);
        }

        await App.moveToRecycleBin("warrantyClaims", c, {
          itemType: "warranty_claim",
          title: `ওয়ারেন্টি টোকেন #${c.id} (${c.itemName || 'Product'})`,
          summary: `গ্রাহক: ${c.customerName || '-'} • সিরিয়াল: ${c.serialNumber || 'N/A'} • স্ট্যাটাস: ${c.status || 'Received'}`
        });
        showToast("ওয়ারেন্টি রেকর্ড রিসাইকেল বিনে পাঠানো হয়েছে", "info");
        if (this.currentView === "warranty_center" || this.currentView === "warranty_lookup") {
          this.renderWarrantyCenterView();
        }
      };

      // --------------------------------------------------------------------------
      // 2. DAMAGE, WASTE & WRITE-OFF REGISTER (ড্যামেজ ও নষ্ট পণ্য রাইট-অফ খাতা)
      // --------------------------------------------------------------------------
      window.App.damageSearchQuery = window.App.damageSearchQuery || "";

      window.App.onDamageRegisterSearch = function(val) {
        window.App.damageSearchQuery = String(val || "");
        if (typeof window.App.setActivePage === "function") window.App.setActivePage("damage_register", 1);
        window.App.renderDamageRegisterView().then(() => {
          const inp = document.getElementById("damageSearchInput");
          if (inp) {
            inp.focus();
            const len = inp.value.length;
            try { inp.setSelectionRange(len, len); } catch (_) {}
          }
        });
      };

      window.App.renderDamageRegisterView = async function(container) {
        if (!container) container = document.getElementById("viewContainer");
        if (!container) return;
        const isBn = getIsBn();
        const [writeOffsRaw, movementsRaw, products] = await Promise.all([
          dbGetAll("damageWriteOffs"),
          dbGetAll("stockMovements"),
          dbGetAll("products")
        ]);

        // Merge explicit damageWriteOffs with any historical Damage stockMovements
        const recordsMap = new Map();
        (writeOffsRaw || []).forEach(w => {
          if (w && w.id) recordsMap.set(String(w.id), w);
        });
        (movementsRaw || []).forEach(m => {
          if (!m) return;
          const t = String(m.type || "").toLowerCase();
          const r = String(m.reason || "").toLowerCase();
          if ((t.includes("damage") || t.includes("write-off") || r.includes("damage") || r.includes("write-off") || r.includes("expired")) && (parseFloat(m.changeQty) || 0) < 0) {
            const refKey = m.referenceId && recordsMap.has(String(m.referenceId)) ? String(m.referenceId) : String(m.id);
            if (!recordsMap.has(refKey)) {
              const p = (products || []).find(pr => String(pr.id) === String(m.productId));
              const qty = Math.abs(parseFloat(m.changeQty) || 0);
              const unitCost = p ? (parseFloat(p.purchasePrice) || 0) : 0;
              recordsMap.set(refKey, {
                id: refKey,
                productId: m.productId,
                productName: m.productName || (p ? p.name : "Product"),
                unit: p ? (p.unit || "pcs") : "pcs",
                quantity: qty,
                unitCost,
                totalLoss: roundMoney(qty * unitCost),
                reasonCategory: "Damaged / Expired",
                notes: m.reason || "Stock Write-Off",
                date: m.date || m.createdAt,
                createdAt: m.createdAt || m.date
              });
            }
          }
        });

        const records = Array.from(recordsMap.values()).sort((a, b) => new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0));
        const curMonth = new Date().toISOString().slice(0, 7);
        const totalLossVal = records.reduce((s, r) => s + (parseFloat(r.totalLoss) || 0), 0);
        const monthLossVal = records.filter(r => String(r.date || r.createdAt || "").startsWith(curMonth)).reduce((s, r) => s + (parseFloat(r.totalLoss) || 0), 0);
        const totalUnits = records.reduce((s, r) => s + (parseFloat(r.quantity) || 0), 0);

        const dSearch = (window.App.damageSearchQuery || "").trim().toLowerCase();
        const filteredRecords = dSearch
          ? records.filter(r => `${r.id || ""} ${r.productName || ""} ${r.reasonCategory || ""} ${r.notes || ""}`.toLowerCase().includes(dSearch))
          : records;

        if (!window.App._paginationCallbacks) window.App._paginationCallbacks = {};
        window.App._paginationCallbacks["damage_register"] = () => window.App.renderDamageRegisterView();
        const { pagedItems: pagedDamageRecords, paginationHtml: damagePaginationHtml } = window.App.paginate(filteredRecords, "damage_register");

        container.innerHTML = `
          <div class="card" style="margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
              <div>
                <h2 style="font-size:17px; font-weight:700; margin:0;">⚖️ ${isBn ? "ড্যামেজ, নষ্ট ও মেয়াদোত্তীর্ণ পণ্য রাইট-অফ রেজিস্টার" : "Damage, Waste & Stock Write-Off Register"}</h2>
                <div style="font-size:12px; color:var(--text-muted);">${isBn ? "ভাঙা, পচা, মেয়াদোত্তীর্ণ বা নষ্ট পণ্যের স্টক কর্তন, ভাউচার প্রিন্ট ও ডাবল-এন্ট্রি ক্ষতি হিসাব" : "Record broken, expired or lost inventory with automatic stock deduction and write-off vouchers"}</div>
              </div>
              <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                <input type="text" id="damageSearchInput" class="form-control" style="max-width:240px; height:34px; font-size:12px;" placeholder="${isBn ? '🔍 ভাউচার, পণ্য বা কারণ খুঁজুন...' : '🔍 Search voucher, product...'}" value="${escapeHtml(window.App.damageSearchQuery || '')}" oninput="App.onDamageRegisterSearch(this.value)" />
                <button type="button" class="btn btn-sm btn-primary" onclick="App.openCreateDamageVoucherModal()">
                  ➕ ${isBn ? "নতুন ড্যামেজ রাইট-অফ ভাউচার" : "New Write-Off Voucher"}
                </button>
              </div>
            </div>

            <div class="grid-4" style="margin-bottom:14px;">
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "মোট রাইট-অফ ভাউচার" : "Total Write-Off Vouchers"}</div>
                <div style="font-size:18px; font-weight:700;">${records.length}${isBn ? " টি" : ""}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "চলতি মাসের ড্যামেজ ক্ষতি" : "This Month's Loss"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--danger);">${formatMoney(monthLossVal)}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "সর্বমোট স্টক রাইট-অফ ক্ষতি" : "Total Write-Off Loss"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--danger);">${formatMoney(totalLossVal)}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "মোট বিনষ্ট ইউনিট" : "Total Units Written Off"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--warning);">${roundMoney(totalUnits)}</div>
              </div>
            </div>

            <div class="table-container">
              <table style="font-size:12px; width:100%;">
                <thead>
                  <tr>
                    <th>${isBn ? "ভাউচার নং ও তারিখ" : "Voucher & Date"}</th>
                    <th>${isBn ? "পণ্যের নাম" : "Product"}</th>
                    <th>${isBn ? "ক্ষতির কারণ / ধরন" : "Reason Category"}</th>
                    <th style="text-align:center;">${isBn ? "পরিমাণ" : "Quantity"}</th>
                    <th style="text-align:right;">${isBn ? "ক্রয়মূল্য দর" : "Unit Cost"}</th>
                    <th style="text-align:right;">${isBn ? "মোট ক্ষতির পরিমাণ" : "Total Loss (৳)"}</th>
                    <th style="text-align:right;">${isBn ? "অ্যাকশন" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedDamageRecords.length === 0 ? `
                    <tr><td colspan="7" style="text-align:center; padding:28px; color:var(--text-muted);">${isBn ? "কোনো ড্যামেজ বা রাইট-অফ ভাউচার পাওয়া যায়নি।" : "No damage write-off records found."}</td></tr>
                  ` : pagedDamageRecords.map(r => `
                    <tr>
                      <td>
                        <div style="font-weight:700; font-family:monospace;">#${escapeHtml(r.id)}</div>
                        <div style="font-size:10.5px; color:var(--text-muted);">${formatDate(r.date || r.createdAt)}</div>
                      </td>
                      <td style="font-weight:700;">📦 ${escapeHtml(r.productName)}</td>
                      <td>
                        <span class="badge bg-danger-lt c-danger">${escapeHtml(r.reasonCategory || "Damage")}</span>
                        ${r.notes ? `<div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${escapeHtml(r.notes)}</div>` : ""}
                      </td>
                      <td style="text-align:center; font-weight:700; color:var(--danger);">-${r.quantity} ${escapeHtml(r.unit || "pcs")}</td>
                      <td style="text-align:right; font-family:monospace;">${formatMoney(r.unitCost || 0)}</td>
                      <td style="text-align:right; font-family:monospace; font-weight:700; color:var(--danger);">${formatMoney(r.totalLoss || 0)}</td>
                      <td style="text-align:right;">
                        <div style="display:flex; gap:4px; justify-content:flex-end;">
                          <button type="button" class="btn btn-xs btn-outline" onclick="App.openDamageVoucherPrintPreview('${r.id}')">${isBn ? "🖨️ ভাউচার" : "🖨️ Voucher"}</button>
                          <button type="button" class="btn btn-xs btn-outline c-danger" onclick="App.reverseDamageWriteOff('${r.id}')" title="${isBn ? "স্টক পুনরুদ্ধার ও বাতিল" : "Restore Stock & Reverse"}">${isBn ? "↩️ রিভার্স" : "↩️ Reverse"}</button>
                        </div>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:10px;">${damagePaginationHtml}</div>
          </div>
        `;
      };

      window.App.openCreateDamageVoucherModal = async function() {
        const isBn = getIsBn();
        const products = ((await dbGetAll("products")) || []).filter(p => !p.isComboPack);
        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">⚖️ ${isBn ? "নতুন ড্যামেজ / নষ্ট পণ্য রাইট-অফ ভাউচার" : "Create Damage / Stock Write-Off Voucher"}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:540px;">
            <form onsubmit="event.preventDefault(); App.submitDamageWriteOffVoucher();">
              <div class="form-group">
                <label class="form-label">${isBn ? "পণ্য নির্বাচন করুন *:" : "Select Product *:"}</label>
                <select id="dmgProdSel" class="form-control" style="font-weight:700;" required onchange="const opt=this.options[this.selectedIndex]; const c=document.getElementById('dmgUnitCost'); if(opt&&c){ c.value=opt.getAttribute('data-cost')||0; } App.recalcDamageModalPreview();">
                  <option value="">${isBn ? "-- পণ্য বেছে নিন --" : "-- Select Product --"}</option>
                  ${products.map(p => `<option value="${p.id}" data-cost="${parseFloat(p.purchasePrice) || 0}" data-stock="${parseFloat(p.currentStock) || 0}" data-unit="${escapeHtml(p.unit || 'pcs')}">${escapeHtml(p.name)} (${isBn ? "স্টক:" : "Stock:"} ${p.currentStock} ${escapeHtml(p.unit || 'pcs')}, ${isBn ? "ক্রয়মূল্য:" : "Cost:"} ${formatMoney(p.purchasePrice || 0)})</option>`).join("")}
                </select>
              </div>
              <div class="grid-2" style="gap:10px;">
                <div class="form-group">
                  <label class="form-label">${isBn ? "নষ্ট/ড্যামেজ পরিমাণ *:" : "Damaged Quantity *:"}</label>
                  <input type="number" step="any" min="0.01" id="dmgQty" class="form-control" value="1" required style="font-weight:700; font-variant-numeric:tabular-nums;" oninput="App.recalcDamageModalPreview()" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "একক ক্রয়মূল্য (৳):" : "Unit Cost Price (৳):"}</label>
                  <input type="number" step="any" min="0" id="dmgUnitCost" class="form-control" value="0" required style="font-weight:700; font-variant-numeric:tabular-nums;" oninput="App.recalcDamageModalPreview()" />
                </div>
              </div>
              <div style="background:rgba(239,68,68,0.06); padding:10px 12px; border-radius:8px; border:1px solid rgba(239,68,68,0.25); margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; font-size:12px;">
                <div>
                  <span style="color:var(--text-muted);">${isBn ? "কর্তনের পর অবশিষ্ট স্টক:" : "Stock After Write-Off:"}</span>
                  <strong id="dmgRemStockPreview" style="margin-left:4px; font-variant-numeric:tabular-nums;">—</strong>
                </div>
                <div>
                  <span style="color:var(--text-muted);">${isBn ? "মোট রাইট-অফ ক্ষতি (Total Loss):" : "Total Write-Off Loss:"}</span>
                  <strong id="dmgTotalLossPreview" style="margin-left:4px; font-size:15px; color:var(--danger); font-variant-numeric:tabular-nums;">৳0.00</strong>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "ক্ষতির কারণ / ধরন *:" : "Damage / Loss Category *:"}</label>
                <select id="dmgReasonCat" class="form-control" style="font-weight:700;">
                  <option value="ভাঙা বা পরিবহনজনিত ক্ষতি (Broken)">${isBn ? "ভাঙা বা পরিবহনজনিত ক্ষতি (Broken / Transit Damage)" : "Broken / Transit Damage"}</option>
                  <option value="মেয়াদোত্তীর্ণ পণ্য (Expired)">${isBn ? "মেয়াদোত্তীর্ণ পণ্য (Expired Stock)" : "Expired Stock"}</option>
                  <option value="পচা বা নষ্ট পণ্য (Spoiled)">${isBn ? "পচা বা নষ্ট পণ্য (Spoiled / Defective)" : "Spoiled / Defective"}</option>
                  <option value="স্টক ঘাটতি বা চুরি (Shrinkage)">${isBn ? "স্টক ঘাটতি বা চুরি (Theft / Shrinkage)" : "Theft / Shrinkage"}</option>
                  <option value="ফ্রি স্যাম্পল বা প্রমোশন (Sample)">${isBn ? "ফ্রি স্যাম্পল বা প্রমোশন (Promo / Sample)" : "Promo / Free Sample"}</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "বিস্তারিত নোট / মন্তব্য:" : "Notes / Remarks:"}</label>
                <input type="text" id="dmgNotes" class="form-control" placeholder="${isBn ? 'যেমন: কার্টন খোলার সময় ২ পিস ভাঙা পাওয়া গেছে' : 'Details about damage'}" />
              </div>
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer; background:var(--bg-surface-alt); padding:10px; border-radius:8px; border:1px solid var(--border-color); margin-bottom:12px; font-size:12px; font-weight:700;">
                <input type="checkbox" id="dmgPostExpense" checked />
                <span>${isBn ? "ডাবল-এন্ট্রি খরচ ও লাভ-ক্ষতি হিসাবে স্বয়ংক্রিয়ভাবে রাইট-অফ ব্যয় যুক্ত করুন" : "Automatically post loss to Operating Expenses & Double-Entry Ledger"}</span>
              </label>
              <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:8px; padding-top:10px; border-top:1px solid var(--border-color);">
                <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
                <button type="submit" class="btn btn-primary c-danger" style="font-weight:700;">
                  ✅ ${isBn ? "রাইট-অফ নিশ্চিত ও স্টক সমন্বয়" : "Confirm Write-Off & Deduct Stock"}
                </button>
              </div>
            </form>
          </div>
        `;
        this.openModal(html);
      };

      window.App.recalcDamageModalPreview = function() {
        const sel = document.getElementById("dmgProdSel");
        const opt = sel && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex] : null;
        const curStock = opt ? (parseFloat(opt.getAttribute("data-stock")) || 0) : 0;
        const unit = opt ? (opt.getAttribute("data-unit") || "pcs") : "pcs";
        const qty = parseFloat(document.getElementById("dmgQty")?.value) || 0;
        const cost = parseFloat(document.getElementById("dmgUnitCost")?.value) || 0;
        const lossEl = document.getElementById("dmgTotalLossPreview");
        const stockEl = document.getElementById("dmgRemStockPreview");
        if (lossEl) lossEl.textContent = formatMoney(roundMoney(qty * cost));
        if (stockEl) {
          if (opt && opt.value) {
            const rem = roundMoney(curStock - qty);
            stockEl.textContent = `${rem} ${unit}`;
            stockEl.style.color = rem < 0 ? "var(--danger)" : "var(--text-main)";
          } else {
            stockEl.textContent = "—";
          }
        }
      };

      window.App.submitDamageWriteOffVoucher = async function() {
        const pid = document.getElementById("dmgProdSel")?.value;
        const qty = parseFloat(document.getElementById("dmgQty")?.value) || 0;
        const unitCost = parseFloat(document.getElementById("dmgUnitCost")?.value) || 0;
        const reasonCategory = document.getElementById("dmgReasonCat")?.value || "Damaged";
        const notes = (document.getElementById("dmgNotes")?.value || "").trim();
        const postExp = !!document.getElementById("dmgPostExpense")?.checked;

        if (!pid || qty <= 0) return showToast("পণ্য এবং সঠিক পরিমাণ নির্বাচন করুন", "warning");
        const p = await dbGet("products", pid);
        if (!p) return;

        const nowIso = new Date().toISOString();
        const dmgId = "DMG-" + Date.now().toString().slice(-6);
        const totalLoss = roundMoney(qty * unitCost);

        // Deduct product stock & record stock movement
        const prevStock = parseFloat(p.currentStock) || 0;
        p.currentStock = Math.max(0, roundMoney(prevStock - qty));
        p.updatedAt = nowIso;
        await dbPut("products", p);

        await dbPut("stockMovements", {
          id: "SM-" + dmgId,
          productId: p.id,
          productName: p.name,
          type: "Damage Write-Off",
          previousStock: prevStock,
          changeQty: -qty,
          newStock: p.currentStock,
          reason: `${reasonCategory}${notes ? ': ' + notes : ''}`,
          referenceId: dmgId,
          date: nowIso,
          createdAt: nowIso
        });

        const dmgRecord = {
          id: dmgId,
          productId: p.id,
          productName: p.name,
          unit: p.unit || "pcs",
          quantity: qty,
          unitCost,
          totalLoss,
          reasonCategory,
          notes,
          postedExpense: postExp,
          date: nowIso,
          createdAt: nowIso
        };
        await dbPut("damageWriteOffs", dmgRecord);

        if (postExp && totalLoss > 0) {
          await dbPut("expenses", {
            id: "EXP-" + dmgId,
            title: `ড্যামেজ রাইট-অফ: ${p.name} (${qty} ${p.unit || 'pcs'})`,
            category: "Damaged / Stock Write-Off",
            amount: totalLoss,
            paymentMethod: "Stock Write-Off",
            notes: `Voucher #${dmgId} — ${reasonCategory} ${notes}`,
            date: nowIso.slice(0, 10),
            createdAt: nowIso
          });
        }

        this.closeModal();
        showToast("ড্যামেজ রাইট-অফ ভাউচার সংরক্ষিত ও স্টক সমন্বয় হয়েছে", "success");
        if (this.currentView === "damage_register" || this.currentView === "damage_writeoff") {
          this.renderDamageRegisterView();
        }
      };

      window.App.openDamageVoucherPrintPreview = async function(dmgId) {
        let r = await dbGet("damageWriteOffs", dmgId);
        if (!r) {
          const m = await dbGet("stockMovements", dmgId);
          if (m) {
            r = {
              id: m.id,
              productName: m.productName,
              quantity: Math.abs(parseFloat(m.changeQty) || 0),
              unit: "pcs",
              unitCost: 0,
              totalLoss: 0,
              reasonCategory: m.type,
              notes: m.reason,
              date: m.date || m.createdAt
            };
          }
        }
        if (!r) return;
        const shopName = this.settings?.shopName || "মেসার্স জেনারেল স্টোর";
        this.openPrintPreviewModal({
          title: getIsBn() ? "ড্যামেজ ও স্টক রাইট-অফ ভাউচার" : "Damage Write-Off Voucher",
          docTitle: `Damage_Voucher_${r.id}`,
          defaultFormat: "a4",
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const isThermal = format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58";
            if (isThermal) {
              return `
                <div class="pos-receipt" style="font-family:'Courier New', monospace; font-size:11.5px; color:#000; padding:4px; font-variant-numeric:tabular-nums;">
                  <div style="text-align:center; border-bottom:1.5px dashed #000; padding-bottom:6px; margin-bottom:6px;">
                    <div style="font-size:14.5px; font-weight:700;">${escapeHtml(shopName)}</div>
                    <div style="margin-top:4px; font-weight:700; border:1px solid #000; padding:2px 6px; display:inline-block;">
                      ${isBn ? "ড্যামেজ রাইট-অফ ভাউচার" : "DAMAGE WRITE-OFF VOUCHER"}
                    </div>
                  </div>
                  <div style="font-size:11px; line-height:1.45;">
                    <div><strong>${isBn ? "ভাউচার নং:" : "Voucher No:"}</strong> #${escapeHtml(r.id)}</div>
                    <div><strong>${isBn ? "তারিখ:" : "Date:"}</strong> ${formatDate(r.date || r.createdAt)}</div>
                    <div><strong>${isBn ? "পণ্য:" : "Product:"}</strong> ${escapeHtml(r.productName)}</div>
                    <div><strong>${isBn ? "কারণ:" : "Reason:"}</strong> ${escapeHtml(r.reasonCategory || "-")}</div>
                    <div><strong>${isBn ? "পরিমাণ:" : "Quantity:"}</strong> ${r.quantity} ${escapeHtml(r.unit || "pcs")}</div>
                    <div><strong>${isBn ? "একক ক্রয়মূল্য:" : "Unit Cost:"}</strong> ${formatMoney(r.unitCost || 0)}</div>
                    <div style="border-top:1px dashed #000; margin-top:4px; padding-top:4px; font-weight:700; font-size:12.5px;">
                      ${isBn ? "মোট ক্ষতি:" : "Total Loss:"} ${formatMoney(r.totalLoss || 0)}
                    </div>
                  </div>
                </div>
              `;
            }
            return `
              <div style="font-family:system-ui, sans-serif; padding:18px; color:#000; border:2px solid #000; border-radius:8px; font-variant-numeric:tabular-nums;">
                <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:10px; margin-bottom:14px;">
                  <h2 style="margin:0; font-size:20px; font-weight:700;">${escapeHtml(shopName)}</h2>
                  <div style="display:inline-block; background:#000; color:#fff; padding:3px 12px; border-radius:4px; font-size:12px; font-weight:700; margin-top:4px;">${isBn ? "ড্যামেজ ও স্টক রাইট-অফ ভাউচার" : "DAMAGE WRITE-OFF VOUCHER"}</div>
                </div>
                <div style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:12px;">
                  <div><strong>${isBn ? "ভাউচার নং:" : "Voucher No:"}</strong> #${escapeHtml(r.id)}</div>
                  <div><strong>${isBn ? "তারিখ:" : "Date:"}</strong> ${formatDate(r.date || r.createdAt)}</div>
                </div>
                <table style="width:100%; border-collapse:collapse; font-size:12.5px; margin-bottom:16px;">
                  <thead>
                    <tr style="background:#f1f5f9; border:1px solid #000;">
                      <th style="border:1px solid #000; padding:8px; text-align:left;">${isBn ? "পণ্যের বিবরণ" : "Product Description"}</th>
                      <th style="border:1px solid #000; padding:8px; text-align:left;">${isBn ? "ক্ষতির কারণ" : "Damage Reason"}</th>
                      <th style="border:1px solid #000; padding:8px; text-align:center;">${isBn ? "পরিমাণ" : "Quantity"}</th>
                      <th style="border:1px solid #000; padding:8px; text-align:right;">${isBn ? "একক ক্রয়মূল্য" : "Unit Cost"}</th>
                      <th style="border:1px solid #000; padding:8px; text-align:right;">${isBn ? "মোট ক্ষতি" : "Total Loss"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style="border:1px solid #000; padding:8px; font-weight:700;">${escapeHtml(r.productName)}</td>
                      <td style="border:1px solid #000; padding:8px;">${escapeHtml(r.reasonCategory || "-")} ${r.notes ? `<br/><small>${escapeHtml(r.notes)}</small>` : ""}</td>
                      <td style="border:1px solid #000; padding:8px; text-align:center; font-weight:700;">${r.quantity} ${escapeHtml(r.unit || "pcs")}</td>
                      <td style="border:1px solid #000; padding:8px; text-align:right;">${formatMoney(r.unitCost || 0)}</td>
                      <td style="border:1px solid #000; padding:8px; text-align:right; font-weight:700;">${formatMoney(r.totalLoss || 0)}</td>
                    </tr>
                  </tbody>
                </table>
                <div style="display:flex; justify-content:space-between; margin-top:40px; font-size:12px; font-weight:700;">
                  <div style="border-top:1px solid #000; padding-top:4px; width:140px; text-align:center;">${isBn ? "প্রস্তুতকারীর স্বাক্ষর" : "Prepared By"}</div>
                  <div style="border-top:1px solid #000; padding-top:4px; width:140px; text-align:center;">${isBn ? "মালিক / কর্তৃপক্ষের অনুমোদন" : "Authorized Signature"}</div>
                </div>
              </div>
            `;
          }
        });
      };

      window.App.reverseDamageWriteOff = async function(dmgId) {
        const isBn = getIsBn();
        const r = await dbGet("damageWriteOffs", dmgId);
        if (!r) return showToast("শুধুমাত্র সরাসরি তৈরি ড্যামেজ ভাউচার রিভার্স করা যাবে", "warning");
        const ok = await App.confirmAction({
          title: isBn ? "ড্যামেজ রাইট-অফ রিভার্স ও বাতিল নিশ্চিতকরণ" : "Confirm Reverse Damage Write-Off",
          message: isBn ? `আপনি কি ভাউচার #${r.id} বাতিল করে ${r.quantity} ${r.unit || 'pcs'} (${r.productName}) স্টকে ফেরত যোগ করতে চান?` : `Reverse damage voucher #${r.id} and restore ${r.quantity} units to stock?`,
          details: isBn ? "ভাউচারটি রিসাইকেল বিনে সংরক্ষিত থাকবে এবং স্টক ও খরচের খাতা স্বয়ংক্রিয়ভাবে পূর্বাবস্থায় ফিরে যাবে।" : "Moved to Recycle Bin. Stock and expense will be reversed.",
          confirmText: isBn ? "↩️ হ্যাঁ, রিভার্স ও রিসাইকেল বিনে পাঠান" : "↩️ Reverse & Recycle",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: true,
          icon: "⚖️"
        });
        if (!ok) return;

        const p = await dbGet("products", r.productId);
        if (p) {
          p.currentStock = roundMoney((parseFloat(p.currentStock) || 0) + (parseFloat(r.quantity) || 0));
          p.updatedAt = new Date().toISOString();
          await dbPut("products", p);
        }
        await dbDelete("stockMovements", "SM-" + dmgId);
        await dbDelete("expenses", "EXP-" + dmgId);
        if (window.AccountingEngine && typeof window.AccountingEngine.onRecordDelete === "function") {
          await window.AccountingEngine.onRecordDelete("expenses", "EXP-" + dmgId);
        }
        await App.moveToRecycleBin("damageWriteOffs", r, {
          itemType: "damage_writeoff",
          title: `ড্যামেজ রাইট-অফ #${r.id} (${r.productName || 'পণ্য'})`,
          summary: `পরিমাণ: ${r.quantity} ${r.unit || 'pcs'} • মোট ক্ষতি: ${formatMoney(r.totalLoss || 0)} • কারণ: ${r.reasonCategory || '-'}`
        });
        showToast("ড্যামেজ ভাউচার রিসাইকেল বিনে পাঠানো হয়েছে ও স্টক পুনরুদ্ধার সম্পন্ন হয়েছে", "success");
        if (this.currentView === "invoices" && typeof renderInvoices === "function") {
          renderInvoices(document.getElementById("viewContainer"));
        } else {
          this.renderDamageRegisterView();
        }
      };

      // --------------------------------------------------------------------------
      // 3. CHEQUE & PDC CLEARING REGISTER (চেক ও ব্যাংক ক্লিয়ারিং খাতা)
      // --------------------------------------------------------------------------
      window.App.chequeFilterType = "All";
      window.App.chequeSearchQuery = window.App.chequeSearchQuery || "";

      window.App.onChequeRegisterSearch = function(val) {
        window.App.chequeSearchQuery = String(val || "");
        if (typeof window.App.setActivePage === "function") window.App.setActivePage("cheque_register", 1);
        window.App.renderChequeRegisterView().then(() => {
          const inp = document.getElementById("chequeSearchInput");
          if (inp) {
            inp.focus();
            const len = inp.value.length;
            try { inp.setSelectionRange(len, len); } catch (_) {}
          }
        });
      };

      window.App.renderChequeRegisterView = async function(container) {
        if (!container) container = document.getElementById("viewContainer");
        if (!container) return;
        const isBn = getIsBn();
        const chequesRaw = (await dbGetAll("chequeRegister")) || [];
        const cheques = chequesRaw.slice().sort((a, b) => new Date(a.maturityDate || a.createdAt || 0) - new Date(b.maturityDate || b.createdAt || 0));
        const filter = window.App.chequeFilterType || "All";
        const cSearch = (window.App.chequeSearchQuery || "").trim().toLowerCase();

        const recPending = cheques.filter(c => c.chequeType === "Receivable" && (c.status === "Pending" || c.status === "Deposited")).reduce((s, c) => s + (parseFloat(c.amount) || 0), 0);
        const payPending = cheques.filter(c => c.chequeType === "Payable" && (c.status === "Pending" || c.status === "Deposited")).reduce((s, c) => s + (parseFloat(c.amount) || 0), 0);
        const clearedTotal = cheques.filter(c => c.status === "Cleared").reduce((s, c) => s + (parseFloat(c.amount) || 0), 0);
        const bouncedCount = cheques.filter(c => c.status === "Bounced").length;

        const filtered = cheques.filter(c => {
          if (filter !== "All") {
            if (filter === "Receivable" || filter === "Payable") {
              if (c.chequeType !== filter) return false;
            } else if (c.status !== filter) {
              return false;
            }
          }
          if (cSearch) {
            const hay = `${c.chequeNumber || ""} ${c.issuerBankName || ""} ${c.partyName || ""} ${c.notes || ""}`.toLowerCase();
            if (!hay.includes(cSearch)) return false;
          }
          return true;
        });

        if (!window.App._paginationCallbacks) window.App._paginationCallbacks = {};
        window.App._paginationCallbacks["cheque_register"] = () => window.App.renderChequeRegisterView();
        const { pagedItems: pagedCheques, paginationHtml: chequePaginationHtml } = window.App.paginate(filtered, "cheque_register");

        container.innerHTML = `
          <div class="card" style="margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
              <div>
                <h2 style="font-size:17px; font-weight:700; margin:0;">💳 ${isBn ? "চেক ও ব্যাংক ক্লিয়ারিং খাতা (PDC Cheque Register)" : "Cheque & PDC Clearing Register"}</h2>
                <div style="font-size:12px; color:var(--text-muted);">${isBn ? "কাস্টমারের প্রাপ্য চেক ও মহাজনের প্রদেয় চেকের মেয়াদ, ব্যাংক ক্লিয়ারিং, বকেয়া সমন্বয় ও বাউন্স ট্র্যাকিং" : "Manage post-dated cheques, bank clearing settlements, due adjustments & dishonored cheques"}</div>
              </div>
              <button type="button" class="btn btn-sm btn-primary" onclick="App.openAddChequeModal()">
                ➕ ${isBn ? "নতুন চেক এন্ট্রি করুন" : "New Cheque Entry"}
              </button>
            </div>

            <div class="grid-4" style="margin-bottom:14px;">
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "অপেক্ষমাণ প্রাপ্য চেক (কাস্টমার)" : "Pending Receivable Cheques"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--primary);">${formatMoney(recPending)}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "অপেক্ষমাণ প্রদেয় চেক (মহাজন)" : "Pending Payable Cheques"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--warning);">${formatMoney(payPending)}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "ক্লিয়ার / পাস হওয়া মোট টাকা" : "Total Cleared Amount"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--success);">${formatMoney(clearedTotal)}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "বাউন্স / ডিজঅনার চেক" : "Bounced Cheques"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--danger);">${bouncedCount}${isBn ? " টি" : ""}</div>
              </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${[
                  { k: "All", l: isBn ? "সকল চেক" : "All Cheques" },
                  { k: "Receivable", l: isBn ? "📥 প্রাপ্য চেক (কাস্টমার)" : "Receivable" },
                  { k: "Payable", l: isBn ? "📤 প্রদেয় চেক (মহাজন)" : "Payable" },
                  { k: "Pending", l: isBn ? "⏳ হাতে জমা (Pending)" : "Pending" },
                  { k: "Deposited", l: isBn ? "🏦 ব্যাংকে জমা (Clearing)" : "Deposited" },
                  { k: "Cleared", l: isBn ? "✅ পাস/ক্লিয়ারড" : "Cleared" },
                  { k: "Bounced", l: isBn ? "❌ বাউন্সড" : "Bounced" }
                ].map(f => `
                  <button type="button" class="btn btn-xs ${filter === f.k ? 'btn-primary' : 'btn-outline'}" onclick="window.App.chequeFilterType='${f.k}'; window.App.setActivePage('cheque_register', 1); App.renderChequeRegisterView();">
                    ${f.l}
                  </button>
                `).join("")}
              </div>
              <input type="text" id="chequeSearchInput" class="form-control" style="max-width:250px; height:34px; font-size:12px;" placeholder="${isBn ? '🔍 চেক নং, ব্যাংক বা পার্টি...' : '🔍 Search cheque, bank, party...'}" value="${escapeHtml(window.App.chequeSearchQuery || '')}" oninput="App.onChequeRegisterSearch(this.value)" />
            </div>

            <div class="table-container">
              <table style="font-size:12px; width:100%;">
                <thead>
                  <tr>
                    <th>${isBn ? "চেক নং ও ব্যাংক" : "Cheque No & Bank"}</th>
                    <th>${isBn ? "ধরন ও পার্টির নাম" : "Type & Party"}</th>
                    <th>${isBn ? "চেকের তারিখ (PDC Date)" : "Maturity Date"}</th>
                    <th style="text-align:right;">${isBn ? "টাকার পরিমাণ" : "Amount (৳)"}</th>
                    <th>${isBn ? "ক্লিয়ারিং স্ট্যাটাস" : "Status"}</th>
                    <th style="text-align:right;">${isBn ? "অ্যাকশন" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedCheques.length === 0 ? `
                    <tr><td colspan="6" style="text-align:center; padding:28px; color:var(--text-muted);">${isBn ? "কোনো চেক রেকর্ড পাওয়া যায়নি।" : "No cheque records found."}</td></tr>
                  ` : pagedCheques.map(c => `
                    <tr>
                      <td>
                        <div style="font-weight:700; font-family:monospace;">🔢 #${escapeHtml(c.chequeNumber)}</div>
                        <div style="font-size:11px; color:var(--text-muted);">🏦 ${escapeHtml(c.issuerBankName || "Bank")}</div>
                      </td>
                      <td>
                        <span class="badge ${c.chequeType === 'Receivable' ? 'bg-success-lt c-success' : 'bg-warning-lt c-warning'}">
                          ${c.chequeType === "Receivable" ? (isBn ? "📥 প্রাপ্য (Customer)" : "Receivable") : (isBn ? "📤 প্রদেয় (Supplier)" : "Payable")}
                        </span>
                        <div style="font-weight:700; margin-top:2px;">${escapeHtml(c.partyName)}</div>
                      </td>
                      <td>
                        <div style="font-weight:700;">📅 ${formatDate(c.maturityDate)}</div>
                        ${c.notes ? `<div style="font-size:10.5px; color:var(--text-muted);">${escapeHtml(c.notes)}</div>` : ""}
                      </td>
                      <td style="text-align:right; font-family:monospace; font-weight:700; font-size:13px;">${formatMoney(c.amount || 0)}</td>
                      <td>
                        <select class="form-control" style="height:28px; font-size:11px; font-weight:700; width:145px; padding:2px 6px;" onchange="App.updateChequeLifecycleStatus('${c.id}', this.value)" ${c.status === 'Cleared' ? `disabled title="${isBn ? "ক্লিয়ার হওয়া চেক ইতিমধ্যে লেজারে সমন্বিত" : "Cleared cheque already posted to ledger"}"` : ''}>
                          ${[
                            { v: "Pending", l: isBn ? "⏳ হাতে জমা (Pending)" : "Pending" },
                            { v: "Deposited", l: isBn ? "🏦 ব্যাংকে জমা (Deposited)" : "Deposited" },
                            { v: "Cleared", l: isBn ? "✅ পাস / ক্লিয়ার (Cleared)" : "Cleared" },
                            { v: "Bounced", l: isBn ? "❌ বাউন্স / বাতিল (Bounced)" : "Bounced" }
                          ].map(st => `<option value="${st.v}" ${c.status === st.v ? 'selected' : ''}>${st.l}</option>`).join("")}
                        </select>
                      </td>
                      <td style="text-align:right;">
                        <div style="display:flex; gap:4px; justify-content:flex-end;">
                          <button type="button" class="btn btn-xs btn-outline" onclick="App.openChequeVoucherPrintPreview('${c.id}')">${isBn ? "🖨️ স্লিপ" : "🖨️ Slip"}</button>
                          <button type="button" class="btn btn-xs btn-outline c-danger" onclick="App.deleteChequeRecord('${c.id}')">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:10px;">${chequePaginationHtml}</div>
          </div>
        `;
      };

      window.App.openAddChequeModal = async function() {
        const isBn = getIsBn();
        const [customers, suppliers, bankAccounts] = await Promise.all([
          dbGetAll("customers"),
          dbGetAll("suppliers"),
          dbGetAll("bankAccounts")
        ]);
        const todayStr = formatDateToYMD(new Date());

        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">💳 ${isBn ? "নতুন পোস্ট-ডেটেড চেক (PDC) এন্ট্রি" : "New Post-Dated Cheque (PDC) Entry"}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:540px;">
            <form onsubmit="event.preventDefault(); App.submitAddCheque();">
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "চেকের ধরন *:" : "Cheque Type *:"}</label>
                  <select id="chqType" class="form-control" style="font-weight:700;" onchange="App.onChequeTypeChange(this.value)">
                    <option value="Receivable">${isBn ? "📥 কাস্টমার হতে প্রাপ্ত চেক (Receivable)" : "📥 Received from Customer (Receivable)"}</option>
                    <option value="Payable">${isBn ? "📤 মহাজনকে প্রদত্ত চেক (Payable)" : "📤 Issued to Supplier (Payable)"}</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" id="chqPartyLabel">${isBn ? "কাস্টমার নির্বাচন করুন *:" : "Select Party *:"}</label>
                  <select id="chqPartySel" class="form-control" required>
                    ${(customers || []).map(c => `<option value="${c.id}" data-name="${escapeHtml(c.name)}">${escapeHtml(c.name)} (${isBn ? "বাকি:" : "Due:"} ${formatMoney(c.dueBalance || 0)})</option>`).join("")}
                  </select>
                </div>
              </div>
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "চেক নম্বর *:" : "Cheque Number *:"}</label>
                  <input type="text" id="chqNumber" class="form-control" required placeholder="e.g. CHQ-8849201" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "চেকের ব্যাংক ও শাখা *:" : "Issuing Bank & Branch *:"}</label>
                  <input type="text" id="chqBankName" class="form-control" required placeholder="${isBn ? 'যেমন: ইসলামী ব্যাংক, মতিঝিল শাখা' : 'e.g. Islami Bank'}" />
                </div>
              </div>
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "চেকের টাকার পরিমাণ (৳) *:" : "Cheque Amount (৳) *:"}</label>
                  <input type="number" step="any" min="1" id="chqAmount" class="form-control" required style="font-weight:700;" placeholder="0.00" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "নগদায়ন / ক্লিয়ারিং তারিখ (PDC Date) *:" : "Maturity / Clearing Date *:"}</label>
                  <input type="date" id="chqMaturityDate" class="form-control" value="${todayStr}" required style="font-weight:700;" />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "দোকানের যে ব্যাংক অ্যাকাউন্টে জমা/ক্লিয়ার হবে:" : "Target Store Bank Account for Clearing:"}</label>
                <select id="chqTargetBankAcc" class="form-control">
                  <option value="">${isBn ? "-- ক্লিয়ারিংয়ের সময় বা এখন নির্বাচন করুন --" : "-- Select Store Bank Account --"}</option>
                  ${(bankAccounts || []).map(b => `<option value="${b.id}">${escapeHtml(b.bankName)} (${escapeHtml(b.accountNumber || '')}) — ${isBn ? "ব্যালেন্স:" : "Balance:"} ${formatMoney(b.currentBalance || 0)}</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "রেফারেন্স চালান / মন্তব্য:" : "Reference / Notes:"}</label>
                <input type="text" id="chqNotes" class="form-control" placeholder="${isBn ? 'চালান নম্বর বা নোট' : 'Invoice ref or notes'}" />
              </div>
              <button type="submit" class="btn btn-primary btn-block" style="font-weight:700;">
                💾 ${isBn ? "চেক খাতায় সংরক্ষণ করুন" : "Save Cheque to Register"}
              </button>
            </form>
          </div>
        `;
        this._chqCustList = customers || [];
        this._chqSupList = suppliers || [];
        this.openModal(html);
      };

      window.App.onChequeTypeChange = function(type) {
        const isBn = getIsBn();
        const lbl = document.getElementById("chqPartyLabel");
        const sel = document.getElementById("chqPartySel");
        if (!sel) return;
        if (type === "Receivable") {
          if (lbl) lbl.textContent = isBn ? "কাস্টমার নির্বাচন করুন *:" : "Select Customer *:";
          sel.innerHTML = (this._chqCustList || []).map(c => `<option value="${c.id}" data-name="${escapeHtml(c.name)}">${escapeHtml(c.name)} (${isBn ? "বাকি:" : "Due:"} ${formatMoney(c.dueBalance || 0)})</option>`).join("");
        } else {
          if (lbl) lbl.textContent = isBn ? "মহাজন / সাপ্লায়ার নির্বাচন করুন *:" : "Select Supplier *:";
          sel.innerHTML = (this._chqSupList || []).map(s => `<option value="${s.id}" data-name="${escapeHtml(s.name)}">${escapeHtml(s.name)} (${isBn ? "পাওনা:" : "Payable:"} ${formatMoney(s.dueBalance || 0)})</option>`).join("");
        }
      };

      window.App.submitAddCheque = async function() {
        const chequeType = document.getElementById("chqType")?.value || "Receivable";
        const partySel = document.getElementById("chqPartySel");
        const partyId = partySel?.value || "";
        const partyName = partySel && partySel.selectedIndex >= 0 ? (partySel.options[partySel.selectedIndex].getAttribute("data-name") || "Party") : "Party";
        const chequeNumber = (document.getElementById("chqNumber")?.value || "").trim();
        const issuerBankName = (document.getElementById("chqBankName")?.value || "").trim();
        const amount = parseFloat(document.getElementById("chqAmount")?.value) || 0;
        const maturityDate = document.getElementById("chqMaturityDate")?.value || formatDateToYMD(new Date());
        const targetBankAccountId = document.getElementById("chqTargetBankAcc")?.value || "";
        const notes = (document.getElementById("chqNotes")?.value || "").trim();

        if (!chequeNumber || amount <= 0) return;
        const nowIso = new Date().toISOString();
        await dbPut("chequeRegister", {
          id: "CHQ-" + Date.now().toString().slice(-6),
          chequeType,
          partyId,
          partyName,
          chequeNumber,
          issuerBankName,
          amount: roundMoney(amount),
          maturityDate,
          targetBankAccountId,
          notes,
          status: "Pending",
          createdAt: nowIso,
          updatedAt: nowIso
        });
        this.closeModal();
        showToast("চেকটি সফলভাবে চেক খাতায় তালিকাভুক্ত হয়েছে", "success");
        this.renderChequeRegisterView();
      };

      window.App.updateChequeLifecycleStatus = async function(chequeId, newStatus) {
        const isBn = getIsBn();
        const c = await dbGet("chequeRegister", chequeId);
        if (!c) return;
        const nowIso = new Date().toISOString();
        const amt = parseFloat(c.amount) || 0;

        if (newStatus === "Cleared" || newStatus === "Bounced") {
          const okChq = await App.confirmAction({
            title: newStatus === "Cleared"
              ? (isBn ? "চেক ক্লিয়ারিং ও ব্যাংক সমন্বয় নিশ্চিতকরণ" : "Confirm Cheque Clearing")
              : (isBn ? "চেক বাউন্স / ডিজঅনার নিশ্চিতকরণ" : "Confirm Cheque Bounce"),
            message: newStatus === "Cleared"
              ? (isBn ? `আপনি কি চেক #${c.chequeNumber} (${c.partyName} — ${formatMoney(amt)}) পাস/ক্লিয়ার হিসেবে নিশ্চিত করতে চান?` : `Mark cheque #${c.chequeNumber} as Cleared?`)
              : (isBn ? `আপনি কি চেক #${c.chequeNumber} (${c.partyName}) বাউন্সড হিসেবে চিহ্নিত করতে চান?` : `Mark cheque #${c.chequeNumber} as Bounced?`),
            details: newStatus === "Cleared"
              ? (isBn ? "এটি দোকানের ব্যাংক ব্যালেন্স এবং কাস্টমার/মহাজনের বকেয়া খাতায় স্বয়ংক্রিয়ভাবে সমন্বয় করবে।" : "This will automatically adjust bank balance and party due ledger.")
              : (isBn ? "চেকটি ডিজঅনার তালিকায় যুক্ত হবে।" : "The cheque will be marked as dishonored."),
            confirmText: newStatus === "Cleared" ? (isBn ? "✅ হ্যাঁ, চেক পাস করুন" : "✅ Clear Cheque") : (isBn ? "❌ বাউন্স নিশ্চিত করুন" : "❌ Mark Bounced"),
            cancelText: isBn ? "বাতিল" : "Cancel",
            danger: newStatus === "Bounced",
            icon: "💳"
          });
          if (!okChq) {
            this.renderChequeRegisterView();
            return;
          }
        }

        if (newStatus === "Cleared" && c.status !== "Cleared") {
          const accounts = (await dbGetAll("bankAccounts")) || [];
          let targetAcc = c.targetBankAccountId ? await dbGet("bankAccounts", c.targetBankAccountId) : accounts[0];
          if (!targetAcc) {
            showToast("চেক ক্লিয়ার করার আগে 'ব্যাংক ও ওয়ালেট' মডিউলে অন্তত ১টি ব্যাংক হিসাব যোগ করুন", "warning");
            this.renderChequeRegisterView();
            return;
          }
          c.targetBankAccountId = targetAcc.id;

          if (c.chequeType === "Receivable") {
            // Deposit to store bank & reduce customer due
            targetAcc.currentBalance = roundMoney((parseFloat(targetAcc.currentBalance) || 0) + amt);
            targetAcc.updatedAt = nowIso;
            await dbPut("bankAccounts", targetAcc);

            const payId = "CPAY-CHQ-" + Date.now().toString().slice(-6);
            const chqBtId = "BT-CHQ-" + payId;
            c._clearedPayId = payId;
            c._clearedBankTxId = chqBtId;
            await dbPut("bankTransactions", {
              id: chqBtId,
              accountId: targetAcc.id,
              bankName: targetAcc.bankName,
              type: "Deposit",
              amount: amt,
              source: `Cheque Cleared #${c.chequeNumber} (${c.partyName})`,
              refNo: payId,
              date: nowIso,
              description: `Customer payment cheque #${c.chequeNumber} cleared`,
              runningBalance: targetAcc.currentBalance,
              createdAt: nowIso
            });

            if (c.partyId) {
              const cust = await dbGet("customers", c.partyId);
              if (cust) {
                const prevDue = parseFloat(cust.dueBalance) || 0;
                const newDue = Math.max(0, roundMoney(prevDue - amt));
                cust.dueBalance = newDue;
                cust.updatedAt = nowIso;
                await dbPut("customers", cust);

                await dbPut("customerPayments", {
                  id: payId,
                  customerId: cust.id,
                  customerName: cust.name,
                  amount: amt,
                  paymentMethod: "Bank",
                  bankAccountId: targetAcc.id,
                  previousDue: prevDue,
                  newDue: newDue,
                  notes: `Cheque Cleared #${c.chequeNumber} (${c.issuerBankName})`,
                  date: nowIso,
                  createdAt: nowIso
                });
              }
            }
          } else {
            // Payable cheque cleared -> withdraw from store bank & reduce supplier due
            targetAcc.currentBalance = roundMoney((parseFloat(targetAcc.currentBalance) || 0) - amt);
            targetAcc.updatedAt = nowIso;
            await dbPut("bankAccounts", targetAcc);

            const spayId = "SPAY-CHQ-" + Date.now().toString().slice(-6);
            const chqBtId = "BT-CHQ-" + spayId;
            c._clearedPayId = spayId;
            c._clearedBankTxId = chqBtId;
            await dbPut("bankTransactions", {
              id: chqBtId,
              accountId: targetAcc.id,
              bankName: targetAcc.bankName,
              type: "Withdraw",
              amount: amt,
              destination: `Supplier Cheque Cleared #${c.chequeNumber} (${c.partyName})`,
              refNo: spayId,
              date: nowIso,
              description: `Supplier payment cheque #${c.chequeNumber} cleared`,
              runningBalance: targetAcc.currentBalance,
              createdAt: nowIso
            });

            if (c.partyId) {
              const sup = await dbGet("suppliers", c.partyId);
              if (sup) {
                const prevDue = parseFloat(sup.dueBalance) || 0;
                const newDue = Math.max(0, roundMoney(prevDue - amt));
                sup.dueBalance = newDue;
                sup.updatedAt = nowIso;
                await dbPut("suppliers", sup);

                await dbPut("supplierPayments", {
                  id: spayId,
                  supplierId: sup.id,
                  supplierName: sup.name,
                  amount: amt,
                  paymentMethod: "Bank",
                  bankAccountId: targetAcc.id,
                  previousDue: prevDue,
                  newDue: newDue,
                  notes: `Cheque Cleared #${c.chequeNumber} (${c.issuerBankName})`,
                  date: nowIso,
                  createdAt: nowIso
                });
              }
            }
          }
          showToast(`✅ চেক #${c.chequeNumber} পাস হয়েছে এবং ব্যাংক ও বাকি খাতায় স্বয়ংক্রিয়ভাবে সমন্বয় হয়েছে!`, "success");
        } else {
          showToast(`💳 চেকের স্ট্যাটাস আপডেট হয়েছে: ${newStatus}`, "info");
        }

        c.status = newStatus;
        c.updatedAt = nowIso;
        await dbPut("chequeRegister", c);
        this.renderChequeRegisterView();
      };

      window.App.openChequeVoucherPrintPreview = async function(chequeId) {
        const c = await dbGet("chequeRegister", chequeId);
        if (!c) return;
        const shopName = this.settings?.shopName || "মেসার্স জেনারেল স্টোর";
        this.openPrintPreviewModal({
          title: getIsBn() ? "চেক রিসিভিং ও ক্লিয়ারিং ভাউচার" : "PDC Cheque Voucher",
          docTitle: `Cheque_Voucher_${c.id}`,
          defaultFormat: "a4",
          renderHtml: (format, opts = {}) => {
            const isBn = ((opts && opts.printLanguage) || window.App?._activePrintRenderLang || window.App?.currentLang || "en") === "bn";
            const isThermal = format === "thermal" || format === "thermal-80" || format === "thermal-58" || format === "thermal_58";
            const chqTypeStr = c.chequeType === "Receivable"
              ? (isBn ? "প্রাপ্য চেক (কাস্টমার)" : "Receivable Cheque (Customer)")
              : (isBn ? "প্রদেয় চেক (মহাজন)" : "Payable Cheque (Supplier)");
            const statusMapBn = { Pending: "অপেক্ষমাণ", Deposited: "ব্যাংকে জমা", Cleared: "পাস / ক্লিয়ারড", Bounced: "বাউন্সড / বাতিল" };
            const stStr = isBn ? (statusMapBn[c.status] || c.status) : (c.status || "Pending");
            const wordsStr = window.App.formatPrintMoneyInWords ? window.App.formatPrintMoneyInWords(c.amount || 0, isBn) : "";

            if (isThermal) {
              return `
                <div class="pos-receipt" style="font-family:'Courier New', monospace; font-size:11.5px; color:#000; padding:4px; font-variant-numeric:tabular-nums;">
                  <div style="text-align:center; border-bottom:1.5px dashed #000; padding-bottom:6px; margin-bottom:6px;">
                    <div style="font-size:14.5px; font-weight:700;">${escapeHtml(shopName)}</div>
                    <div style="margin-top:4px; font-weight:700; border:1px solid #000; padding:2px 6px; display:inline-block;">
                      ${isBn ? "চেক জমার রসিদ / ভাউচার" : "PDC CHEQUE VOUCHER"}
                    </div>
                  </div>
                  <div style="font-size:11px; line-height:1.45;">
                    <div><strong>${isBn ? "ভাউচার নং:" : "Voucher No:"}</strong> #${escapeHtml(c.id)}</div>
                    <div><strong>${isBn ? "চেকের ধরন:" : "Cheque Type:"}</strong> ${escapeHtml(chqTypeStr)}</div>
                    <div><strong>${isBn ? "পার্টির নাম:" : "Party Name:"}</strong> ${escapeHtml(c.partyName)}</div>
                    <div><strong>${isBn ? "চেক নম্বর:" : "Cheque No:"}</strong> #${escapeHtml(c.chequeNumber)}</div>
                    <div><strong>${isBn ? "ব্যাংক:" : "Bank:"}</strong> ${escapeHtml(c.issuerBankName)}</div>
                    <div><strong>${isBn ? "নগদায়নের তারিখ:" : "Maturity Date:"}</strong> ${formatDate(c.maturityDate)}</div>
                    <div><strong>${isBn ? "বর্তমান অবস্থা:" : "Status:"}</strong> ${escapeHtml(stStr)}</div>
                    <div style="border-top:1px dashed #000; margin-top:4px; padding-top:4px; font-weight:700; font-size:13px;">
                      ${isBn ? "চেকের পরিমাণ:" : "Cheque Amount:"} ${formatMoney(c.amount || 0)}
                    </div>
                  </div>
                </div>
              `;
            }

            return `
              <div style="font-family:system-ui, sans-serif; padding:18px; color:#000; border:2px solid #000; border-radius:8px; font-variant-numeric:tabular-nums;">
                <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:10px; margin-bottom:14px;">
                  <h2 style="margin:0; font-size:20px; font-weight:700;">${escapeHtml(shopName)}</h2>
                  <div style="display:inline-block; background:#000; color:#fff; padding:3px 12px; border-radius:4px; font-size:12px; font-weight:700; margin-top:4px;">${isBn ? "চেক জমার রসিদ / ভাউচার" : "PDC CHEQUE VOUCHER"}</div>
                </div>
                <div style="font-size:13px; line-height:1.8;">
                  <div><strong>${isBn ? "ভাউচার নং:" : "Voucher No:"}</strong> #${escapeHtml(c.id)} | <strong>${isBn ? "চেকের ধরন:" : "Cheque Type:"}</strong> ${escapeHtml(chqTypeStr)}</div>
                  <div><strong>${isBn ? "পার্টির নাম:" : "Party Name:"}</strong> ${escapeHtml(c.partyName)}</div>
                  <div><strong>${isBn ? "চেক নম্বর:" : "Cheque Number:"}</strong> <code>#${escapeHtml(c.chequeNumber)}</code> | <strong>${isBn ? "ব্যাংক:" : "Bank:"}</strong> ${escapeHtml(c.issuerBankName)}</div>
                  <div><strong>${isBn ? "নগদায়নের তারিখ:" : "Maturity Date:"}</strong> ${formatDate(c.maturityDate)} | <strong>${isBn ? "বর্তমান অবস্থা:" : "Current Status:"}</strong> <strong>${escapeHtml(stStr)}</strong></div>
                  <div style="border:2px solid #000; padding:10px; text-align:center; margin:12px 0; font-size:18px; font-weight:700;">
                    ${isBn ? "চেকের পরিমাণ:" : "Cheque Amount:"} ${formatMoney(c.amount || 0)}
                  </div>
                  ${wordsStr ? `<div style="border:1px dashed #000; padding:6px 10px; border-radius:6px; font-size:11.5px; margin-bottom:10px;"><strong>🗣️ ${isBn ? "কথায়:" : "In Words:"}</strong> ${escapeHtml(wordsStr)}</div>` : ""}
                </div>
                <div style="display:flex; justify-content:space-between; margin-top:36px; font-size:12px; font-weight:700;">
                  <div style="border-top:1px solid #000; padding-top:4px; width:140px; text-align:center;">${isBn ? "প্রদানকারী / গ্রাহকের স্বাক্ষর" : "Party Signature"}</div>
                  <div style="border-top:1px solid #000; padding-top:4px; width:140px; text-align:center;">${isBn ? "কর্তৃপক্ষের স্বাক্ষর" : "Authorized Signature"}</div>
                </div>
              </div>
            `;
          }
        });
      };

      window.App.deleteChequeRecord = async function(chequeId) {
        const isBn = getIsBn();
        const c = await dbGet("chequeRegister", chequeId);
        if (!c) return;
        const ok = await App.confirmAction({
          title: isBn ? "চেক রেকর্ড মুছে ফেলার নিশ্চয়তা" : "Confirm Delete Cheque Record",
          message: isBn ? `আপনি কি চেক #${c.chequeNumber} (${c.partyName || 'Party'} — ${formatMoney(c.amount || 0)}) মুছে ফেলতে চান?` : `Delete cheque #${c.chequeNumber}?`,
          details: isBn ? "এটি স্মার্ট রিসাইকেল বিনে ৩০ দিন সংরক্ষিত থাকবে। চেকটি পাস (Cleared) হয়ে থাকলে ব্যাংক ও পার্টির বকেয়া ব্যালেন্স স্বয়ংক্রিয়ভাবে পূর্বাবস্থায় ফিরে যাবে।" : "Moved to Recycle Bin for 30 days.",
          confirmText: isBn ? "🗑️ রিসাইকেল বিনে পাঠান" : "🗑️ Move to Recycle Bin",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: true,
          icon: "💳"
        });
        if (!ok) return;

        // If the cheque was already Cleared, reverse bank, bankTransactions, and party due balances
        const amt = parseFloat(c.amount) || 0;
        if (c.status === "Cleared" && amt > 0) {
          if (c.targetBankAccountId) {
            const acc = await dbGet("bankAccounts", c.targetBankAccountId);
            if (acc) {
              acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) + (c.chequeType === "Receivable" ? -amt : amt));
              await dbPut("bankAccounts", acc);
            }
          }
          // Remove linked bank transaction (preserve copy for Recycle Bin restore)
          let linkedBt = c._clearedBankTxId ? await dbGet("bankTransactions", c._clearedBankTxId) : null;
          if (!linkedBt) {
            const allBts = (await dbGetAll("bankTransactions")) || [];
            linkedBt = allBts.find(b => b && (
              (c._clearedPayId && String(b.refNo) === String(c._clearedPayId)) ||
              (String(b.id).startsWith("BT-CHQ-") && String(b.description || "").includes(`#${c.chequeNumber}`))
            ));
          }
          if (linkedBt && linkedBt.id) {
            c._linkedBankTxRecord = Object.assign({}, linkedBt);
            await dbDelete("bankTransactions", linkedBt.id);
          }

          if (c.chequeType === "Receivable" && c.partyId) {
            const cust = await dbGet("customers", c.partyId);
            if (cust) {
              cust.dueBalance = roundMoney((parseFloat(cust.dueBalance) || 0) + amt);
              await dbPut("customers", cust);
            }
            if (c._clearedPayId) {
              const payRec = await dbGet("customerPayments", c._clearedPayId);
              if (payRec) c._linkedPayRecord = Object.assign({}, payRec);
              await dbDelete("customerPayments", c._clearedPayId);
            }
          } else if (c.chequeType === "Payable" && c.partyId) {
            const sup = await dbGet("suppliers", c.partyId);
            if (sup) {
              sup.dueBalance = roundMoney((parseFloat(sup.dueBalance) || 0) + amt);
              await dbPut("suppliers", sup);
            }
            if (c._clearedPayId) {
              const payRec = await dbGet("supplierPayments", c._clearedPayId);
              if (payRec) c._linkedPayRecord = Object.assign({}, payRec);
              await dbDelete("supplierPayments", c._clearedPayId);
            }
          }
        }

        await App.moveToRecycleBin("chequeRegister", c, {
          itemType: "cheque_record",
          title: `চেক #${c.chequeNumber} (${c.partyName || 'Party'})`,
          summary: `${c.chequeType === 'Receivable' ? 'প্রাপ্য চেক' : 'প্রদেয় চেক'} • ব্যাংক: ${c.issuerBankName || '-'} • পরিমাণ: ${formatMoney(amt)}`
        });
        showToast("চেক রেকর্ড রিসাইকেল বিনে পাঠানো হয়েছে", "info");
        this.renderChequeRegisterView();
      };

      // --------------------------------------------------------------------------
      // 4. SMART REORDER & PROCUREMENT BOARD (স্মার্ট রি-অর্ডার ও বাজারের ফর্দ)
      // --------------------------------------------------------------------------
      window.App.smartReorderFilterMode = "low";
      window.App.smartReorderSupplierId = window.App.smartReorderSupplierId || "";
      window.App.smartReorderSearchQuery = window.App.smartReorderSearchQuery || "";

      window.App.onSmartReorderSearch = function(val) {
        window.App.smartReorderSearchQuery = String(val || "");
        if (typeof window.App.setActivePage === "function") window.App.setActivePage("smart_reorder", 1);
        window.App.renderSmartReorderView().then(() => {
          const inp = document.getElementById("smartReorderSearchInp");
          if (inp) {
            inp.focus();
            const len = inp.value.length;
            try { inp.setSelectionRange(len, len); } catch (_) {}
          }
        });
      };

      window.App.renderSmartReorderView = async function(container) {
        if (!container) container = document.getElementById("viewContainer");
        if (!container) return;
        const isBn = getIsBn();
        const [productsRaw, suppliers, purchases] = await Promise.all([
          dbGetAll("products"),
          dbGetAll("suppliers"),
          dbGetAll("purchases")
        ]);
        const products = (productsRaw || []).filter(p => !p.isComboPack && p.status !== "Inactive");

        const lastSupplierMap = {};
        (purchases || []).slice().sort((a, b) => new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0)).forEach(pur => {
          (pur.items || []).forEach(it => {
            const pid = it.productId || it.id;
            if (pid && !lastSupplierMap[pid] && (pur.supplierId || pur.supplierName)) {
              lastSupplierMap[pid] = { supplierId: pur.supplierId || "", supplierName: pur.supplierName || "" };
            }
          });
        });

        const outOfStockItems = products.filter(p => (parseFloat(p.currentStock) || 0) <= 0);
        const lowItems = products.filter(p => (parseFloat(p.currentStock) || 0) <= (parseFloat(p.minStock) || 5));
        const mode = window.App.smartReorderFilterMode || "low";
        const baseDisplayItems = mode === "out" ? outOfStockItems : mode === "all" ? products : lowItems;
        const supFilterId = String(window.App.smartReorderSupplierId || "");
        const srSearch = (window.App.smartReorderSearchQuery || "").trim().toLowerCase();

        const displayItems = baseDisplayItems.filter(p => {
          const lastSup = lastSupplierMap[p.id] || { supplierId: p.supplierId || "", supplierName: p.supplierName || "" };
          if (supFilterId && String(lastSup.supplierId) !== supFilterId) return false;
          if (srSearch) {
            const hay = `${p.name || ""} ${p.category || ""} ${lastSup.supplierName || ""}`.toLowerCase();
            if (!hay.includes(srSearch)) return false;
          }
          return true;
        });

        let estBudget = 0;
        displayItems.forEach(p => {
          const cur = parseFloat(p.currentStock) || 0;
          const min = parseFloat(p.minStock) || 5;
          const suggestQty = Math.max(5, (parseFloat(p.maxStock) || (min * 3)) - cur);
          estBudget += suggestQty * (parseFloat(p.purchasePrice) || 0);
        });

        if (!window.App._paginationCallbacks) window.App._paginationCallbacks = {};
        window.App._paginationCallbacks["smart_reorder"] = () => window.App.renderSmartReorderView();
        const { pagedItems: pagedReorderItems, paginationHtml: smartReorderPaginationHtml } = window.App.paginate(displayItems, "smart_reorder");

        container.innerHTML = `
          <div class="card" style="margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
              <div>
                <h2 style="font-size:17px; font-weight:700; margin:0;">⚡ ${isBn ? "স্মার্ট রি-অর্ডার ও স্বয়ংক্রিয় বাজারের ফর্দ (Procurement Board)" : "Smart Reorder & Procurement Board"}</h2>
                <div style="font-size:12px; color:var(--text-muted);">${isBn ? "স্টক কমে যাওয়া পণ্যগুলোর স্বয়ংক্রিয় বিশ্লেষণ, মহাজন ভিত্তিক ফর্দ তৈরি ও এক ক্লিকে ক্রয় চালান বা চাহিদাপত্র (PO)" : "Automated low-stock detection, supplier filtering & 1-click PO or Purchase conversion"}</div>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn btn-sm btn-outline" onclick="App.printSmartReorderPO()">🖨️ ${isBn ? "ফর্দ প্রিন্ট" : "Print List"}</button>
                <button type="button" class="btn btn-sm btn-outline" style="color:#25D366; border-color:#25D366;" onclick="App.shareSmartReorderWhatsApp()">💬 WhatsApp</button>
                <button type="button" class="btn btn-sm btn-outline" style="color:var(--primary); border-color:var(--primary);" onclick="App.saveSmartReorderAsPO()">📋 ${isBn ? "চাহিদাপত্র (PO) সংরক্ষণ" : "Save as PO"}</button>
                <button type="button" class="btn btn-sm btn-primary" onclick="App.convertReorderToPurchase()">📥 ${isBn ? "সরাসরি ক্রয় চালানে রূপান্তর" : "Convert to Purchase"}</button>
              </div>
            </div>

            <div class="grid-4" style="margin-bottom:14px;">
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "স্টক শূন্য (Out of Stock)" : "Out of Stock"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--danger);">${outOfStockItems.length}${isBn ? " টি" : ""}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "সর্বনিম্ন সীমার নিচে (Low Stock)" : "Low Stock Items"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--warning);">${lowItems.length}${isBn ? " টি" : ""}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "তালিকাভুক্ত মহাজন" : "Active Suppliers"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--primary);">${(suppliers || []).length}${isBn ? " জন" : ""}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "সম্ভাব্য ক্রয় বাজেট" : "Est. Reorder Budget"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--success);">${formatMoney(estBudget)}</div>
              </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn btn-xs ${mode === 'low' ? 'btn-primary' : 'btn-outline'}" onclick="window.App.smartReorderFilterMode='low'; window.App.setActivePage('smart_reorder', 1); App.renderSmartReorderView();">⚠️ ${isBn ? `সকল শর্ট-লিস্ট (${lowItems.length})` : `Low Stock (${lowItems.length})`}</button>
                <button type="button" class="btn btn-xs ${mode === 'out' ? 'btn-primary' : 'btn-outline'}" onclick="window.App.smartReorderFilterMode='out'; window.App.setActivePage('smart_reorder', 1); App.renderSmartReorderView();">🚨 ${isBn ? `স্টক শূন্য (${outOfStockItems.length})` : `Out of Stock (${outOfStockItems.length})`}</button>
                <button type="button" class="btn btn-xs ${mode === 'all' ? 'btn-primary' : 'btn-outline'}" onclick="window.App.smartReorderFilterMode='all'; window.App.setActivePage('smart_reorder', 1); App.renderSmartReorderView();">📦 ${isBn ? `সকল পণ্য (${products.length})` : `All Products (${products.length})`}</button>
              </div>
              <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                <input type="text" id="smartReorderSearchInp" class="form-control" style="max-width:210px; height:34px; font-size:12px;" placeholder="${isBn ? '🔍 পণ্য বা মহাজন খুঁজুন...' : '🔍 Search product...'}" value="${escapeHtml(window.App.smartReorderSearchQuery || '')}" oninput="App.onSmartReorderSearch(this.value)" />
                <select id="poSupplierSelect" class="form-control" style="width:auto; min-width:220px; height:34px; font-size:12px; font-weight:700;" onchange="window.App.smartReorderSupplierId=this.value; window.App.setActivePage('smart_reorder', 1); if(window.App.currentView==='smart_reorder'){App.renderSmartReorderView();}else{App.filterSmartReorderBySupplier(this.value);}">
                  <option value="">${isBn ? "-- সকল মহাজন / সাপ্লায়ার অনুযায়ী ফিল্টার --" : "-- Filter by Supplier --"}</option>
                  ${(suppliers || []).map(s => `<option value="${s.id}" ${String(s.id) === supFilterId ? 'selected' : ''} data-name="${escapeHtml(s.name)}" data-phone="${escapeHtml(s.phone || '')}">🏢 ${escapeHtml(s.name)} ${s.phone ? '(' + escapeHtml(s.phone) + ')' : ''}</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="table-container">
              <table style="font-size:12px; width:100%;">
                <thead>
                  <tr>
                    <th style="width:36px;"><input type="checkbox" checked onchange="document.querySelectorAll('.po-item-row:not([style*=none]) .po-item-chk').forEach(c => c.checked = this.checked)" /></th>
                    <th>${isBn ? "পণ্যের নাম ও সর্বশেষ মহাজন" : "Product & Last Supplier"}</th>
                    <th style="text-align:center;">${isBn ? "বর্তমান স্টক" : "Current Stock"}</th>
                    <th style="text-align:center;">${isBn ? "সর্বনিম্ন সীমা" : "Min Alert"}</th>
                    <th style="text-align:center;">${isBn ? "অর্ডার পরিমাণ" : "Order Qty"}</th>
                    <th style="text-align:right;">${isBn ? "সম্ভাব্য ক্রয়মূল্য (৳)" : "Unit Cost (৳)"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedReorderItems.length === 0 ? `
                    <tr><td colspan="6" style="text-align:center; padding:28px; color:var(--text-muted);">✅ ${isBn ? "সকল পণ্যের পর্যাপ্ত স্টক রয়েছে। কোনো শর্ট-লিস্ট নেই।" : "All products are well-stocked"}</td></tr>
                  ` : pagedReorderItems.map(p => {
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
                          ${lastSup.supplierName ? `<span class="badge bg-primary-lt c-primary" style="font-size:10px;">🏢 ${escapeHtml(lastSup.supplierName)}</span>` : `<span style="font-size:10.5px; color:var(--text-muted);">${escapeHtml(p.category || "")}</span>`}
                        </td>
                        <td style="text-align:center; color:${cur <= 0 ? 'var(--danger)' : 'var(--warning)'}; font-weight:700;">${cur} ${escapeHtml(p.unit || 'pcs')}</td>
                        <td style="text-align:center; font-weight:700; color:var(--text-muted);">${min} ${escapeHtml(p.unit || 'pcs')}</td>
                        <td style="text-align:center;">
                          <input type="number" class="form-control po-item-qty" value="${suggestQty}" min="1" step="any" style="width:80px; height:30px; margin:0 auto; text-align:center; font-weight:700;" />
                        </td>
                        <td style="text-align:right;">
                          <input type="number" class="form-control po-item-cost" value="${parseFloat(p.purchasePrice) || 0}" min="0" step="any" style="width:95px; height:30px; margin-left:auto; text-align:right; font-weight:700;" />
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:10px;">${smartReorderPaginationHtml}</div>
          </div>
        `;
      };

      window.App.saveSmartReorderAsPO = async function() {
        const items = this._collectSelectedPoItems();
        if (items.length === 0) return showToast("কমপক্ষে ১টি পণ্য নির্বাচন করুন", "warning");
        const supSel = document.getElementById("poSupplierSelect");
        const supplierId = supSel ? supSel.value : "";
        const supplierName = supSel && supSel.selectedIndex > 0 ? supSel.options[supSel.selectedIndex].getAttribute("data-name") : "General Supplier";
        const nowIso = new Date().toISOString();
        const poId = "PO-" + Date.now().toString().slice(-6);
        const totalEst = items.reduce((s, i) => s + i.total, 0);

        await dbPut("purchaseOrders", {
          id: poId,
          supplierId,
          supplierName,
          expectedDate: formatDateToYMD(new Date(Date.now() + 3 * 86400000)),
          items: items.map(it => ({
            productId: it.productId,
            name: it.name,
            unit: it.unit,
            quantity: it.qty,
            cost: it.cost,
            total: it.total
          })),
          totalAmount: roundMoney(totalEst),
          notes: "Generated from Smart Reorder Board",
          status: "Ordered",
          date: nowIso,
          createdAt: nowIso
        });
        showToast(`📋 ক্রয় অর্ডার (#${poId}) সফলভাবে সংরক্ষিত হয়েছে!`, "success");
        this.navigate("purchase_orders");
      };
      // --------------------------------------------------------------------------
      // 6. LOYALTY POINTS, MEMBERSHIP TIERS & DISCOUNT COUPONS HUB (লয়্যালটি ও কুপন খাতা)
      // --------------------------------------------------------------------------
      window.App.loyaltyCenterTab = "members";
      window.App.loyaltySearchQuery = window.App.loyaltySearchQuery || "";

      window.App.onLoyaltySearch = function(val) {
        window.App.loyaltySearchQuery = String(val || "");
        if (typeof window.App.setActivePage === "function") {
          window.App.setActivePage("loyalty_customers", 1);
          window.App.setActivePage("loyalty_coupons", 1);
        }
        window.App.renderLoyaltyCenterView().then(() => {
          const inp = document.getElementById("loyaltySearchInput");
          if (inp) {
            inp.focus();
            const len = inp.value.length;
            try { inp.setSelectionRange(len, len); } catch (_) {}
          }
        });
      };

      window.App.getCustomerLoyaltyTier = function(points) {
        const pts = Math.floor(parseFloat(points) || 0);
        if (pts >= 500) return { name: "Platinum VIP", icon: "💎", badge: "bg-primary-lt c-primary" };
        if (pts >= 200) return { name: "Gold Member", icon: "🥇", badge: "bg-warning-lt c-warning" };
        if (pts >= 50) return { name: "Silver Member", icon: "🥈", badge: "bg-success-lt c-success" };
        return { name: "Bronze / Regular", icon: "🥉", badge: "bg-neutral-lt" };
      };

      window.App.renderLoyaltyCenterView = async function(container) {
        if (!container) container = document.getElementById("viewContainer");
        if (!container) return;
        const isBn = getIsBn();
        const tab = window.App.loyaltyCenterTab || "members";
        const lSearch = (window.App.loyaltySearchQuery || "").trim().toLowerCase();
        const [customersRaw, couponsRaw] = await Promise.all([
          dbGetAll("customers"),
          dbGetAll("discountCoupons")
        ]);
        const customers = (customersRaw || []).filter(c => c && c.id !== "walk-in-customer" && c.id !== "c_default" && !c.isDefault);
        const coupons = (couponsRaw || []).slice().sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

        const totalPoints = customers.reduce((s, c) => s + Math.floor(parseFloat(c.loyaltyPoints) || 0), 0);
        const vipCount = customers.filter(c => (parseFloat(c.loyaltyPoints) || 0) >= 200).length;
        const redeemRate = parseFloat(this.settings?.loyaltyRedeemRate) || 1;
        const earnUnit = parseFloat(this.settings?.loyaltyEarnPerUnit) || 100;

        if (!window.App._paginationCallbacks) window.App._paginationCallbacks = {};
        const _reRenderLoyalty = () => window.App.renderLoyaltyCenterView();
        window.App._paginationCallbacks["loyalty_customers"] = _reRenderLoyalty;
        window.App._paginationCallbacks["loyalty_coupons"] = _reRenderLoyalty;

        let bodyHtml = "";
        if (tab === "members") {
          const filteredCustomers = lSearch
            ? customers.filter(c => `${c.name || ""} ${c.phone || ""}`.toLowerCase().includes(lSearch))
            : customers;
          const { pagedItems: pagedLoyaltyCustomers, paginationHtml: loyaltyMembersPaginationHtml } = window.App.paginate(filteredCustomers, "loyalty_customers");
          bodyHtml = `
            <div class="table-container">
              <table style="font-size:12px; width:100%;">
                <thead>
                  <tr>
                    <th>${isBn ? "কাস্টমারের নাম ও ফোন" : "Customer & Phone"}</th>
                    <th>${isBn ? "মেম্বারশিপ টায়ার" : "Membership Tier"}</th>
                    <th style="text-align:right;">${isBn ? "জমাকৃত পয়েন্ট ও মূল্যমান" : "Loyalty Points"}</th>
                    <th style="text-align:right;">${isBn ? "বর্তমান বাকি" : "Current Due"}</th>
                    <th style="text-align:right;">${isBn ? "সর্বোচ্চ বাকির সীমা (Credit Limit)" : "Credit Limit"}</th>
                    <th style="text-align:right;">${isBn ? "অ্যাকশন" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedLoyaltyCustomers.length === 0 ? `
                    <tr><td colspan="6" style="text-align:center; padding:24px; color:var(--text-muted);">${isBn ? "কোনো নিবন্ধিত কাস্টমার নেই।" : "No customers found."}</td></tr>
                  ` : pagedLoyaltyCustomers.map(c => {
                    const pts = Math.floor(parseFloat(c.loyaltyPoints) || 0);
                    const tier = this.getCustomerLoyaltyTier(pts);
                    const due = parseFloat(c.dueBalance) || 0;
                    const lim = parseFloat(c.creditLimit) || 0;
                    return `
                      <tr>
                        <td>
                          <div style="font-weight:700;">👤 ${escapeHtml(c.name)}</div>
                          <div style="font-size:11px; color:var(--text-muted);">📞 ${escapeHtml(c.phone || "-")}</div>
                        </td>
                        <td><span class="badge ${tier.badge}" style="font-weight:700;">${tier.icon} ${tier.name}</span></td>
                        <td style="text-align:right; font-family:monospace;">
                          <div style="font-weight:700; color:var(--primary);">⭐ ${pts} pts</div>
                          <div style="font-size:10.5px; color:var(--success);">≈ ${formatMoney(pts * redeemRate)} ${isBn ? "ছাড়যোগ্য" : "redeemable"}</div>
                        </td>
                        <td style="text-align:right; font-family:monospace; font-weight:700; color:${due > 0 ? 'var(--danger)' : 'var(--text-main)'};">${formatMoney(due)}</td>
                        <td style="text-align:right; font-family:monospace; font-weight:700;">
                          ${lim > 0 ? formatMoney(lim) : `<span style="color:var(--text-muted); font-size:11px;">${isBn ? "নির্ধারিত নয়" : "Not set"}</span>`}
                        </td>
                        <td style="text-align:right;">
                          <button type="button" class="btn btn-xs btn-outline" onclick="App.openLoyaltyCreditQuickModal(); setTimeout(() => { const s=document.getElementById('lcCustSelect'); if(s){s.value='${c.id}'; App.populateCustomerLoyaltyCreditFields('${c.id}');} }, 60);">${isBn ? "✏️ পয়েন্ট ও লিমিট" : "✏️ Points & Limit"}</button>
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:10px;">${loyaltyMembersPaginationHtml}</div>
          `;
        } else if (tab === "coupons") {
          const todayYmd = formatDateToYMD(new Date());
          const filteredCoupons = lSearch
            ? coupons.filter(cp => `${cp.code || ""} ${cp.title || ""}`.toLowerCase().includes(lSearch))
            : coupons;
          const { pagedItems: pagedCoupons, paginationHtml: loyaltyCouponsPaginationHtml } = window.App.paginate(filteredCoupons, "loyalty_coupons");
          bodyHtml = `
            <div class="table-container">
              <table style="font-size:12px; width:100%;">
                <thead>
                  <tr>
                    <th>${isBn ? "প্রোমো / কুপন কোড" : "Coupon Code"}</th>
                    <th>${isBn ? "ছাড়ের পরিমাণ" : "Discount"}</th>
                    <th>${isBn ? "সর্বনিম্ন বিল ও ব্যবহার" : "Min Bill & Usage"}</th>
                    <th>${isBn ? "মেয়াদ ও অবস্থা" : "Validity & Status"}</th>
                    <th style="text-align:right;">${isBn ? "অ্যাকশন" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedCoupons.length === 0 ? `
                    <tr><td colspan="5" style="text-align:center; padding:24px; color:var(--text-muted);">${isBn ? "কোনো ডিসকাউন্ট কুপন তৈরি করা হয়নি।" : "No discount coupons created yet."}</td></tr>
                  ` : pagedCoupons.map(cp => {
                    const isExpired = !!(cp.expiryDate && todayYmd > cp.expiryDate);
                    const isPaused = cp.status === "Paused";
                    const canApply = !isExpired && !isPaused;
                    const statusBadge = isExpired
                      ? `<span class="badge bg-danger-lt c-danger" style="font-size:10px;">⏰ ${isBn ? "মেয়াদোত্তীর্ণ" : "Expired"}</span>`
                      : (isPaused
                        ? `<span class="badge bg-warning-lt c-warning" style="font-size:10px;">⏸️ ${isBn ? "স্থগিত" : "Paused"}</span>`
                        : `<span class="badge bg-success-lt c-success" style="font-size:10px;">✅ ${isBn ? "সক্রিয়" : "Active"}</span>`);
                    const usageCount = parseInt(cp.usageCount, 10) || 0;
                    const totalGiven = parseFloat(cp.totalDiscountGiven) || 0;
                    return `
                      <tr style="${!canApply ? 'opacity:0.75;' : ''}">
                        <td>
                          <span class="badge bg-primary-lt c-primary" style="font-family:monospace; font-size:13px; font-weight:700;">🎟️ ${escapeHtml(cp.code)}</span>
                          <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${escapeHtml(cp.title || "")}</div>
                        </td>
                        <td style="font-weight:700; color:var(--success);">
                          ${cp.discountType === "Percent" ? `${cp.discountValue}% ${isBn ? "ছাড়" : "Off"}` : `${formatMoney(cp.discountValue)} ${isBn ? "ফ্ল্যাট ছাড়" : "Flat Off"}`}
                        </td>
                        <td style="font-family:monospace;">
                          <div>${isBn ? "ন্যূনতম:" : "Min:"} ${formatMoney(cp.minOrderAmount || 0)}</div>
                          <div style="font-size:10.5px; color:var(--text-muted);">${isBn ? `ব্যবহৃত: ${usageCount} বার` : `Used: ${usageCount}x`}${totalGiven > 0 ? ` (${formatMoney(totalGiven)})` : ""}</div>
                        </td>
                        <td>
                          <div>${escapeHtml(cp.expiryDate || (isBn ? "অনির্দিষ্ট" : "No Expiry"))}</div>
                          <div style="margin-top:2px;">${statusBadge}</div>
                        </td>
                        <td style="text-align:right;">
                          <div style="display:flex; gap:4px; justify-content:flex-end; flex-wrap:wrap;">
                            <button type="button" class="btn btn-xs btn-primary" ${!canApply ? "disabled" : ""} onclick="App.applyCouponToPosCart('${cp.id}')" title="${isBn ? 'POS কার্টে প্রয়োগ করুন' : 'Apply to POS Cart'}">🛒 POS</button>
                            <button type="button" class="btn btn-xs btn-outline" onclick="App.openCouponUsageHistoryModal('${cp.id}')" title="${isBn ? 'ব্যবহারের ইতিহাস' : 'Usage History'}">📊</button>
                            <button type="button" class="btn btn-xs btn-outline" onclick="App.openCreateCouponModal('${cp.id}')" title="${isBn ? 'এডিট করুন' : 'Edit Coupon'}">✏️</button>
                            <button type="button" class="btn btn-xs btn-outline" onclick="App.toggleCouponStatus('${cp.id}')" title="${isPaused ? (isBn ? 'সক্রিয় করুন' : 'Activate') : (isBn ? 'স্থগিত করুন' : 'Pause')}">${isPaused ? "▶️" : "⏸️"}</button>
                            <button type="button" class="btn btn-xs btn-outline c-danger" onclick="App.deleteCouponRecord('${cp.id}')" title="${isBn ? 'মুছে ফেলুন' : 'Delete'}">🗑️</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:10px;">${loyaltyCouponsPaginationHtml}</div>
          `;
        } else {
          bodyHtml = `
            <div style="max-width:520px; background:var(--bg-surface-alt); padding:14px; border-radius:10px; border:1px solid var(--border-color);">
              <h3 style="font-size:14px; font-weight:700; margin-top:0;">⚙️ ${isBn ? "লয়্যালটি পয়েন্ট অর্জন ও রিডিম নিয়মাবলী" : "Loyalty Program Rules"}</h3>
              <div class="form-group">
                <label class="form-label">${isBn ? "কত টাকা কেনাকাটায় ১ পয়েন্ট অর্জিত হবে? (৳):" : "Spend Amount per 1 Point (৳):"}</label>
                <input type="number" id="loyEarnUnitInp" class="form-control" value="${earnUnit}" min="1" />
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "১ পয়েন্ট রিডিম করলে কত টাকা ডিসকাউন্ট পাবে? (৳):" : "Redeem Value per 1 Point (৳):"}</label>
                <input type="number" step="any" id="loyRedeemRateInp" class="form-control" value="${redeemRate}" min="0.1" />
              </div>
              <button type="button" class="btn btn-primary" style="font-weight:700;" onclick="App.saveGlobalLoyaltySettings(); setTimeout(() => App.renderLoyaltyCenterView(), 100);">
                💾 ${isBn ? "লয়্যালটি নিয়ম সংরক্ষণ করুন" : "Save Loyalty Rules"}
              </button>
            </div>
          `;
        }

        const todayYmdSummary = formatDateToYMD(new Date());
        const activeCouponsCount = coupons.filter(cp => cp.status !== "Paused" && (!cp.expiryDate || todayYmdSummary <= cp.expiryDate)).length;

        container.innerHTML = `
          <div class="card" style="margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
              <div>
                <h2 style="font-size:17px; font-weight:700; margin:0;">⭐ ${isBn ? "লয়্যালটি পয়েন্ট, মেম্বারশিপ টায়ার ও ডিসকাউন্ট কুপন সেন্টার" : "Loyalty Points, VIP Tiers & Discount Coupons Hub"}</h2>
                <div style="font-size:12px; color:var(--text-muted);">${isBn ? "কাস্টমার পয়েন্ট রিওয়ার্ড, মেম্বারশিপ টায়ার (Silver/Gold/Platinum), ক্রেডিট লিমিট ও প্রোমো কুপন ব্যবস্থাপনা" : "Manage customer loyalty points, VIP membership tiers, credit limits & promo coupons"}</div>
              </div>
              <div style="display:flex; gap:6px;">
                <button type="button" class="btn btn-sm btn-outline" onclick="App.openLoyaltyCreditQuickModal()">🛡️ ${isBn ? "কুইক লিমিট/পয়েন্ট সেটার" : "Quick Setter"}</button>
                <button type="button" class="btn btn-sm btn-primary" onclick="App.openCreateCouponModal()">🎟️ ${isBn ? "নতুন ডিসকাউন্ট কুপন" : "New Coupon"}</button>
              </div>
            </div>

            <div class="grid-4" style="margin-bottom:14px;">
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "মোট নিবন্ধিত সদস্য" : "Total Members"}</div>
                <div style="font-size:18px; font-weight:700;">${customers.length}${isBn ? " জন" : ""}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "Gold ও Platinum VIP সদস্য" : "Gold & Platinum VIPs"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--warning);">${vipCount}${isBn ? " জন" : ""}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "মোট জমাকৃত পয়েন্ট" : "Total Active Points"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--primary);">⭐ ${totalPoints} (${formatMoney(totalPoints * redeemRate)})</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "সক্রিয় প্রোমো কুপন" : "Active Promo Coupons"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--success);">${activeCouponsCount} / ${coupons.length} ${isBn ? "টি" : ""}</div>
              </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; border-bottom:1px solid var(--border-color); padding-bottom:10px; margin-bottom:14px;">
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn btn-sm ${tab === 'members' ? 'btn-primary' : 'btn-outline'}" onclick="window.App.loyaltyCenterTab='members'; window.App.setActivePage('loyalty_customers', 1); App.renderLoyaltyCenterView();">👥 ${isBn ? "সদস্য টায়ার ও ক্রেডিট লিমিট" : "Members & Credit Limits"}</button>
                <button type="button" class="btn btn-sm ${tab === 'coupons' ? 'btn-primary' : 'btn-outline'}" onclick="window.App.loyaltyCenterTab='coupons'; window.App.setActivePage('loyalty_coupons', 1); App.renderLoyaltyCenterView();">🎟️ ${isBn ? `ডিসকাউন্ট কুপন (${coupons.length})` : `Promo Coupons (${coupons.length})`}</button>
                <button type="button" class="btn btn-sm ${tab === 'rules' ? 'btn-primary' : 'btn-outline'}" onclick="window.App.loyaltyCenterTab='rules'; App.renderLoyaltyCenterView();">⚙️ ${isBn ? "পয়েন্টের নিয়মাবলী" : "Program Rules"}</button>
              </div>
              ${tab !== "rules" ? `
                <input type="text" id="loyaltySearchInput" class="form-control" style="max-width:240px; height:34px; font-size:12px;" placeholder="${isBn ? '🔍 নাম, মোবাইল বা কুপন খুঁজুন...' : '🔍 Search member or coupon...'}" value="${escapeHtml(window.App.loyaltySearchQuery || '')}" oninput="App.onLoyaltySearch(this.value)" />
              ` : ""}
            </div>

            ${bodyHtml}
          </div>
        `;
      };

      window.App.openCreateCouponModal = async function(editId = null) {
        const isBn = getIsBn();
        const resolvedEditId = (typeof editId === "string" && editId.trim()) ? editId.trim() : null;
        const existing = resolvedEditId ? await dbGet("discountCoupons", resolvedEditId) : null;
        const validDate = existing ? (existing.expiryDate || "") : formatDateToYMD(new Date(Date.now() + 30 * 86400000));
        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">🎟️ ${existing ? (isBn ? "ডিসকাউন্ট কুপন এডিট করুন" : "Edit Discount Coupon") : (isBn ? "নতুন ডিসকাউন্ট কুপন / প্রোমো কোড তৈরি" : "Create Discount Coupon")}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:460px;">
            <form onsubmit="event.preventDefault(); App.submitCreateCoupon('${existing ? existing.id : ""}');">
              <div class="form-group">
                <label class="form-label">${isBn ? "কুপন কোড (Promo Code) *:" : "Coupon Code *:"}</label>
                <input type="text" id="cpnCode" class="form-control" required placeholder="e.g. EID100 / VIP10" value="${escapeHtml(existing?.code || '')}" style="text-transform:uppercase; font-weight:700; font-family:monospace;" />
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "অফারের নাম / বিবরণ:" : "Campaign Title:"}</label>
                <input type="text" id="cpnTitle" class="form-control" value="${escapeHtml(existing?.title || '')}" placeholder="${isBn ? 'যেমন: উৎসব বিশেষ ছাড়' : 'e.g. Festival Special'}" />
              </div>
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "ছাড়ের ধরন:" : "Discount Type:"}</label>
                  <select id="cpnType" class="form-control" style="font-weight:700;">
                    <option value="Fixed" ${existing?.discountType !== "Percent" ? "selected" : ""}>${isBn ? "৳ ফ্ল্যাট টাকা ছাড় (Fixed)" : "৳ Fixed Amount Discount"}</option>
                    <option value="Percent" ${existing?.discountType === "Percent" ? "selected" : ""}>${isBn ? "% শতকরা ছাড় (Percentage)" : "% Percentage Discount"}</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "ছাড়ের পরিমাণ *:" : "Discount Value *:"}</label>
                  <input type="number" step="any" min="1" id="cpnValue" class="form-control" required value="${existing ? (existing.discountValue || '') : ''}" style="font-weight:700;" />
                </div>
              </div>
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "সর্বনিম্ন বিলের শর্ত (৳):" : "Min Bill Amount (৳):"}</label>
                  <input type="number" step="any" min="0" id="cpnMinOrder" class="form-control" value="${existing ? (existing.minOrderAmount || 0) : 500}" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "মেয়াদ শেষের তারিখ:" : "Expiry Date:"}</label>
                  <input type="date" id="cpnExpiry" class="form-control" value="${escapeHtml(validDate)}" />
                </div>
              </div>
              ${existing ? `
                <div class="form-group">
                  <label class="form-label">${isBn ? "কুপনের অবস্থা (Status):" : "Coupon Status:"}</label>
                  <select id="cpnStatus" class="form-control" style="font-weight:700;">
                    <option value="Active" ${existing.status !== "Paused" ? "selected" : ""}>✅ ${isBn ? "সক্রিয় (Active)" : "Active"}</option>
                    <option value="Paused" ${existing.status === "Paused" ? "selected" : ""}>⏸️ ${isBn ? "স্থগিত (Paused)" : "Paused"}</option>
                  </select>
                </div>
              ` : ""}
              <button type="submit" class="btn btn-primary btn-block" style="font-weight:700;">✅ ${existing ? (isBn ? "পরিবর্তন সংরক্ষণ করুন" : "Update Coupon") : (isBn ? "কুপন সংরক্ষণ করুন" : "Save Coupon")}</button>
            </form>
          </div>
        `;
        this.openModal(html);
      };

      window.App.submitCreateCoupon = async function(editId = "") {
        const isBn = getIsBn();
        const code = (document.getElementById("cpnCode")?.value || "").trim().toUpperCase();
        const title = (document.getElementById("cpnTitle")?.value || "").trim();
        const discountType = document.getElementById("cpnType")?.value || "Fixed";
        const discountValue = parseFloat(document.getElementById("cpnValue")?.value) || 0;
        const minOrderAmount = parseFloat(document.getElementById("cpnMinOrder")?.value) || 0;
        const expiryDate = document.getElementById("cpnExpiry")?.value || "";
        if (!code || discountValue <= 0) return;

        const existing = editId ? await dbGet("discountCoupons", editId) : null;
        const nowIso = new Date().toISOString();
        const status = existing ? (document.getElementById("cpnStatus")?.value || existing.status || "Active") : "Active";

        await dbPut("discountCoupons", {
          id: existing ? existing.id : ("CPN-" + Date.now().toString().slice(-6)),
          code,
          title,
          discountType,
          discountValue,
          minOrderAmount,
          expiryDate,
          status,
          usageCount: existing ? (parseInt(existing.usageCount, 10) || 0) : 0,
          totalDiscountGiven: existing ? (parseFloat(existing.totalDiscountGiven) || 0) : 0,
          createdAt: existing ? (existing.createdAt || nowIso) : nowIso,
          updatedAt: nowIso
        });
        this.closeModal();
        showToast(existing ? (isBn ? `🎟️ প্রোমো কুপন '${code}' আপডেট হয়েছে!` : `🎟️ Promo coupon '${code}' updated!`) : (isBn ? `🎟️ প্রোমো কুপন '${code}' সফলভাবে তৈরি হয়েছে!` : `🎟️ Promo coupon '${code}' created!`), "success");
        window.App.loyaltyCenterTab = "coupons";
        this.renderLoyaltyCenterView();
      };

      window.App.toggleCouponStatus = async function(cpnId) {
        const isBn = getIsBn();
        const cp = await dbGet("discountCoupons", cpnId);
        if (!cp) return;
        cp.status = cp.status === "Paused" ? "Active" : "Paused";
        cp.updatedAt = new Date().toISOString();
        await dbPut("discountCoupons", cp);
        showToast(cp.status === "Paused"
          ? (isBn ? `⏸️ কুপন '${cp.code}' সাময়িক স্থগিত করা হয়েছে` : `⏸️ Coupon '${cp.code}' paused`)
          : (isBn ? `▶️ কুপন '${cp.code}' পুনরায় সক্রিয় করা হয়েছে` : `▶️ Coupon '${cp.code}' activated`), "info");
        this.renderLoyaltyCenterView();
      };

      window.App.openCouponUsageHistoryModal = async function(cpnId) {
        const isBn = getIsBn();
        const cp = await dbGet("discountCoupons", cpnId);
        if (!cp) return;
        const invs = (await dbGetAll("invoices")) || [];
        const matched = invs
          .filter(inv => inv && (inv.appliedCouponId === cp.id || (inv.appliedCouponCode && String(inv.appliedCouponCode).toUpperCase() === String(cp.code).toUpperCase())))
          .sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0));

        const totalUsed = Math.max(parseInt(cp.usageCount, 10) || 0, matched.length);
        const totalDisc = matched.reduce((s, i) => s + (parseFloat(i.discount) || 0), 0) || (parseFloat(cp.totalDiscountGiven) || 0);

        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">📊 ${isBn ? `কুপন ব্যবহারের ইতিহাস — ${escapeHtml(cp.code)}` : `Coupon Usage History — ${escapeHtml(cp.code)}`}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:600px;">
            <div class="grid-3" style="margin-bottom:12px;">
              <div style="background:var(--bg-surface-alt); padding:10px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:10.5px; color:var(--text-muted);">${isBn ? "কুপন কোড" : "Coupon Code"}</div>
                <div style="font-weight:700; font-family:monospace; color:var(--primary);">${escapeHtml(cp.code)}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:10.5px; color:var(--text-muted);">${isBn ? "মোট ব্যবহৃত হয়েছে" : "Total Redemptions"}</div>
                <div style="font-weight:700;">${totalUsed} ${isBn ? "বার" : "times"}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:10.5px; color:var(--text-muted);">${isBn ? "মোট প্রদত্ত ছাড়" : "Total Discount Given"}</div>
                <div style="font-weight:700; color:var(--success);">${formatMoney(totalDisc)}</div>
              </div>
            </div>
            ${matched.length === 0 ? `
              <div style="text-align:center; padding:20px; color:var(--text-muted); font-size:12.5px; border:1px dashed var(--border-color); border-radius:8px;">
                ${isBn ? "এখনো কোনো POS ইনভয়েসে এই কুপনটি ব্যবহৃত হয়নি।" : "This coupon has not been redeemed on any POS invoice yet."}
              </div>
            ` : `
              <div class="table-container" style="max-height:300px; overflow-y:auto;">
                <table style="font-size:12px; width:100%;">
                  <thead>
                    <tr>
                      <th>${isBn ? "তারিখ" : "Date"}</th>
                      <th>${isBn ? "ইনভয়েস নং" : "Invoice No"}</th>
                      <th>${isBn ? "কাস্টমার" : "Customer"}</th>
                      <th style="text-align:right;">${isBn ? "মোট বিল" : "Bill Total"}</th>
                      <th style="text-align:right;">${isBn ? "ছাড়" : "Discount"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${matched.map(inv => `
                      <tr>
                        <td>${formatDate(inv.date || inv.createdAt)}</td>
                        <td style="font-family:monospace; font-weight:700;">${escapeHtml(inv.invoiceNo || inv.id)}</td>
                        <td>${escapeHtml(inv.customerName || (isBn ? "সাধারণ ক্রেতা" : "Walk-in"))}</td>
                        <td style="text-align:right; font-family:monospace;">${formatMoney(inv.grandTotal || inv.total || 0)}</td>
                        <td style="text-align:right; font-family:monospace; font-weight:700; color:var(--success);">${formatMoney(inv.discount || 0)}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        `;
        this.openModal(html);
      };

      window.App.applyCouponToPosCart = async function(cpnId) {
        const isBn = getIsBn();
        const cp = await dbGet("discountCoupons", cpnId);
        if (!cp) return;
        if (cp.status === "Paused") {
          showToast(isBn ? `⏸️ কুপন '${cp.code}' বর্তমানে স্থগিত (Paused) অবস্থায় আছে!` : `⏸️ Coupon '${cp.code}' is currently paused!`, "warning");
          return;
        }
        const todayYmd = formatDateToYMD(new Date());
        if (cp.expiryDate && todayYmd > cp.expiryDate) {
          showToast(isBn ? `⏰ কুপন '${cp.code}' এর মেয়াদ (${cp.expiryDate}) উত্তীর্ণ হয়ে গেছে!` : `⏰ Coupon '${cp.code}' expired on ${cp.expiryDate}!`, "danger");
          return;
        }
        const subTotal = (this.cart || []).reduce((s, it) => s + ((parseFloat(it.price) || 0) * (parseFloat(it.quantity) || 1)), 0);
        if (cp.minOrderAmount > 0 && subTotal < cp.minOrderAmount) {
          showToast(isBn ? `এই কুপনটি ব্যবহারের জন্য POS কার্টে কমপক্ষে ${formatMoney(cp.minOrderAmount)} টাকার পণ্য থাকতে হবে!` : `POS cart subtotal must be at least ${formatMoney(cp.minOrderAmount)} to use this coupon!`, "warning");
          return;
        }
        const discAmt = cp.discountType === "Percent" ? roundMoney((subTotal * (parseFloat(cp.discountValue) || 0)) / 100) : (parseFloat(cp.discountValue) || 0);
        this.posDiscount = discAmt;
        this.posAppliedCoupon = { id: cp.id, code: cp.code, discountAmount: discAmt };
        showToast(isBn ? `🎟️ কুপন '${cp.code}' প্রয়োগ হয়েছে (${formatMoney(discAmt)} ছাড়)!` : `🎟️ Coupon '${cp.code}' applied (${formatMoney(discAmt)} off)!`, "success");
        this.navigate("sales");
      };

      window.App.deleteCouponRecord = async function(cpnId) {
        const isBn = getIsBn();
        const cp = await dbGet("discountCoupons", cpnId);
        if (!cp) return;
        const ok = await App.confirmAction({
          title: isBn ? "ডিসকাউন্ট কুপন মুছে ফেলার নিশ্চয়তা" : "Confirm Delete Discount Coupon",
          message: isBn ? `আপনি কি প্রোমো কুপন '${cp.code}' মুছে ফেলতে চান?` : `Delete promo coupon '${cp.code}'?`,
          details: isBn ? "এটি স্মার্ট রিসাইকেল বিনে ৩০ দিন সংরক্ষিত থাকবে।" : "Moved to Recycle Bin for 30 days.",
          confirmText: isBn ? "🗑️ রিসাইকেল বিনে পাঠান" : "🗑️ Move to Recycle Bin",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: true,
          icon: "🎟️"
        });
        if (!ok) return;

        await App.moveToRecycleBin("discountCoupons", cp, {
          itemType: "discount_coupon",
          title: `প্রোমো কুপন: ${cp.code}`,
          summary: `${cp.title || 'Discount Coupon'} • ছাড়: ${cp.discountType === 'Percent' ? cp.discountValue + '%' : formatMoney(cp.discountValue || 0)}`
        });
        showToast("কুপন রিসাইকেল বিনে পাঠানো হয়েছে", "info");
        this.renderLoyaltyCenterView();
      };

      // --------------------------------------------------------------------------
      // 7. FIXED ASSETS & DEPRECIATION REGISTER (ফিক্সড অ্যাসেট ও স্থায়ী সম্পদ খাতা)
      // --------------------------------------------------------------------------
      window.App.fixedAssetsSearchQuery = window.App.fixedAssetsSearchQuery || "";

      window.App.onFixedAssetsSearch = function(val) {
        window.App.fixedAssetsSearchQuery = String(val || "");
        if (typeof window.App.setActivePage === "function") window.App.setActivePage("fixed_assets", 1);
        window.App.renderFixedAssetsView().then(() => {
          const inp = document.getElementById("fixedAssetsSearchInp");
          if (inp) {
            inp.focus();
            const len = inp.value.length;
            try { inp.setSelectionRange(len, len); } catch (_) {}
          }
        });
      };

      window.App.computeAssetBookMetrics = function(asset) {
        const cost = parseFloat(asset.purchaseCost) || 0;
        const salvage = parseFloat(asset.salvageValue) || 0;
        const rate = parseFloat(asset.depreciationRate) || 10;
        const recordedDep = parseFloat(asset.accumulatedDepreciation) || 0;
        const pDate = new Date(asset.purchaseDate || asset.createdAt || Date.now());
        const yearsElapsed = Math.max(0, (Date.now() - pDate.getTime()) / (365.25 * 86400000));
        const depreciableBase = Math.max(0, cost - salvage);
        const calcAutoDep = Math.min(depreciableBase, roundMoney(cost * (rate / 100) * yearsElapsed));
        const totalAccDep = Math.max(recordedDep, calcAutoDep);
        const netBookValue = Math.max(salvage, roundMoney(cost - totalAccDep));
        return { cost, salvage, rate, totalAccDep, netBookValue, yearsElapsed: yearsElapsed.toFixed(1) };
      };

      window.App.renderFixedAssetsView = async function(container) {
        if (!container) container = document.getElementById("viewContainer");
        if (!container) return;
        const isBn = getIsBn();
        const assetsRaw = (await dbGetAll("fixedAssets")) || [];
        const assets = assetsRaw.slice().sort((a, b) => new Date(b.purchaseDate || b.createdAt || 0) - new Date(a.purchaseDate || a.createdAt || 0));

        let totalOriginalCost = 0;
        let totalAccDep = 0;
        let totalNetBookValue = 0;
        let activeCount = 0;
        let disposedCount = 0;
        assets.forEach(a => {
          const m = this.computeAssetBookMetrics(a);
          if (a.status === "Disposed") {
            disposedCount++;
          } else {
            activeCount++;
            totalOriginalCost += m.cost;
            totalAccDep += m.totalAccDep;
            totalNetBookValue += m.netBookValue;
          }
        });

        const faSearch = (window.App.fixedAssetsSearchQuery || "").trim().toLowerCase();
        const filteredAssets = faSearch
          ? assets.filter(a => `${a.name || ""} ${a.category || ""} ${a.serialTag || ""} ${a.id || ""} ${a.status || ""}`.toLowerCase().includes(faSearch))
          : assets;

        if (!window.App._paginationCallbacks) window.App._paginationCallbacks = {};
        window.App._paginationCallbacks["fixed_assets"] = () => window.App.renderFixedAssetsView();
        const { pagedItems: pagedAssets, paginationHtml: fixedAssetsPaginationHtml } = window.App.paginate(filteredAssets, "fixed_assets");

        container.innerHTML = `
          <div class="card" style="margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
              <div>
                <h2 style="font-size:17px; font-weight:700; margin:0;">🏢 ${isBn ? "ফিক্সড অ্যাসেট ও স্থায়ী সম্পদ খাতা (Fixed Assets & Depreciation)" : "Fixed Assets & Depreciation Register"}</h2>
                <div style="font-size:12px; color:var(--text-muted);">${isBn ? "দোকানের ফার্নিচার, এসি, কম্পিউটার, ফ্রিজ ও মেশিনারিজের ক্রয়মূল্য, অবচয় (Depreciation), বিক্রি/বাতিল (Disposal) ও নিট সম্পদ মূল্য" : "Track store equipment, furniture, electronics, accumulated depreciation, disposals & net book value"}</div>
              </div>
              <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                <input type="text" id="fixedAssetsSearchInp" class="form-control" style="max-width:220px; height:34px; font-size:12px;" placeholder="${isBn ? '🔍 সম্পদের নাম, ট্যাগ বা ক্যাটাগরি...' : '🔍 Search asset, tag, category...'}" value="${escapeHtml(window.App.fixedAssetsSearchQuery || '')}" oninput="App.onFixedAssetsSearch(this.value)" />
                <button type="button" class="btn btn-sm btn-outline" onclick="App.openFixedAssetsPrintPreview()">
                  🖨️ ${isBn ? "প্রিন্ট রেজিস্টার" : "Print Register"}
                </button>
                <button type="button" class="btn btn-sm btn-primary" onclick="App.openAddFixedAssetModal()">
                  ➕ ${isBn ? "নতুন স্থায়ী সম্পদ যোগ করুন" : "Add Fixed Asset"}
                </button>
              </div>
            </div>

            <div class="grid-4" style="margin-bottom:14px;">
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "সক্রিয় / মোট সম্পদ" : "Active / Total Assets"}</div>
                <div style="font-size:18px; font-weight:700;">${activeCount} / ${assets.length} ${isBn ? "টি" : ""}${disposedCount > 0 ? ` <span style="font-size:11px; color:var(--danger); font-weight:700;">(${disposedCount} ${isBn ? "বাতিল/বিক্রি" : "disposed"})</span>` : ""}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "সক্রিয় সম্পদের ক্রয়মূল্য" : "Active Original Cost"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--primary);">${formatMoney(totalOriginalCost)}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "পুঞ্জীভূত অবচয় (Accumulated Dep.)" : "Accumulated Depreciation"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--warning);">${formatMoney(totalAccDep)}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:11px; color:var(--text-muted); font-weight:700;">${isBn ? "বর্তমান নিট বই মূল্য (Net Book Value)" : "Current Net Book Value"}</div>
                <div style="font-size:18px; font-weight:700; color:var(--success);">${formatMoney(totalNetBookValue)}</div>
              </div>
            </div>

            <div class="table-container">
              <table style="font-size:12px; width:100%;">
                <thead>
                  <tr>
                    <th>${isBn ? "সম্পদের নাম ও ট্যাগ" : "Asset Name & Tag"}</th>
                    <th>${isBn ? "ক্যাটাগরি ও ক্রয়ের তারিখ" : "Category & Purchase Date"}</th>
                    <th style="text-align:right;">${isBn ? "ক্রয়মূল্য" : "Original Cost"}</th>
                    <th style="text-align:center;">${isBn ? "বার্ষিক অবচয় হার" : "Dep. Rate"}</th>
                    <th style="text-align:right;">${isBn ? "পুঞ্জীভূত অবচয়" : "Acc. Depreciation"}</th>
                    <th style="text-align:right;">${isBn ? "বর্তমান নিট মূল্য" : "Net Book Value"}</th>
                    <th style="text-align:right;">${isBn ? "অ্যাকশন" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${pagedAssets.length === 0 ? `
                    <tr><td colspan="7" style="text-align:center; padding:28px; color:var(--text-muted);">${isBn ? "কোনো স্থায়ী সম্পদ (Fixed Asset) তালিকাভুক্ত করা হয়নি।" : "No fixed assets registered yet."}</td></tr>
                  ` : pagedAssets.map(a => {
                    const m = this.computeAssetBookMetrics(a);
                    const isDisposed = a.status === "Disposed";
                    const glAmt = parseFloat(a.disposalGainLoss) || 0;
                    return `
                      <tr style="${isDisposed ? 'opacity:0.72; background:rgba(239,68,68,0.03);' : ''}">
                        <td>
                          <div style="font-weight:700;">🏢 ${escapeHtml(a.name)} ${isDisposed ? `<span class="badge bg-danger-lt c-danger" style="font-size:10px; margin-left:4px;">🏷️ ${isBn ? "বিক্রি/বাতিল" : "Disposed"}</span>` : ""}</div>
                          <div style="font-size:10.5px; font-family:monospace; color:var(--text-muted);">#${escapeHtml(a.id)} ${a.serialTag ? `• Tag: ${escapeHtml(a.serialTag)}` : ""}</div>
                          ${isDisposed ? `<div style="font-size:10.5px; color:${glAmt >= 0 ? 'var(--success)' : 'var(--danger)'}; margin-top:2px;">📅 ${formatDate(a.disposalDate)} • ${isBn ? "প্রাপ্তি:" : "Proceeds:"} ${formatMoney(a.disposalAmount || 0)} (${glAmt >= 0 ? (isBn ? "লাভ" : "Gain") : (isBn ? "ক্ষতি" : "Loss")}: ${formatMoney(Math.abs(glAmt))})</div>` : ""}
                        </td>
                        <td>
                          <span class="badge bg-primary-lt c-primary">${escapeHtml(a.category || "Equipment")}</span>
                          <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">📅 ${formatDate(a.purchaseDate)} (${m.yearsElapsed} ${isBn ? "বছর" : "yr"})</div>
                        </td>
                        <td style="text-align:right; font-family:monospace; font-weight:700;">${formatMoney(m.cost)}</td>
                        <td style="text-align:center; font-weight:700;">${m.rate}% / yr</td>
                        <td style="text-align:right; font-family:monospace; color:var(--warning); font-weight:700;">-${formatMoney(m.totalAccDep)}</td>
                        <td style="text-align:right; font-family:monospace; font-weight:700; color:${isDisposed ? 'var(--text-muted)' : 'var(--success)'}; font-size:13px;">${isDisposed ? formatMoney(0) : formatMoney(m.netBookValue)}</td>
                        <td style="text-align:right;">
                          <div style="display:flex; gap:4px; justify-content:flex-end; flex-wrap:wrap;">
                            <button type="button" class="btn btn-xs btn-outline" onclick="App.openFixedAssetHistoryModal('${a.id}')" title="${isBn ? 'অবচয় ও ইতিহাস দেখুন' : 'Depreciation & History'}">📜</button>
                            ${!isDisposed ? `
                              <button type="button" class="btn btn-xs btn-outline" onclick="App.openEditFixedAssetModal('${a.id}')" title="${isBn ? 'এডিট করুন' : 'Edit Asset'}">✏️</button>
                              <button type="button" class="btn btn-xs btn-outline" onclick="App.postAssetDepreciationCharge('${a.id}')" title="${isBn ? 'অবচয় খরচে চার্জ করুন' : 'Post Depreciation'}">📉</button>
                              <button type="button" class="btn btn-xs btn-outline" style="border-color:var(--warning); color:var(--warning);" onclick="App.openDisposeFixedAssetModal('${a.id}')" title="${isBn ? 'বিক্রি / বাতিল (Disposal)' : 'Dispose / Sell Asset'}">🏷️</button>
                            ` : ""}
                            <button type="button" class="btn btn-xs btn-outline c-danger" onclick="App.deleteFixedAsset('${a.id}')" title="${isBn ? 'মুছে ফেলুন' : 'Delete'}">🗑️</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
            <div style="margin-top:10px;">${fixedAssetsPaginationHtml}</div>
          </div>
        `;
      };

      window.App.openAddFixedAssetModal = async function() {
        const isBn = getIsBn();
        const accounts = (await dbGetAll("bankAccounts")) || [];
        const todayStr = formatDateToYMD(new Date());

        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">🏢 ${isBn ? "নতুন স্থায়ী সম্পদ (Fixed Asset) এন্ট্রি" : "Add New Fixed Asset"}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:540px;">
            <form onsubmit="event.preventDefault(); App.submitAddFixedAsset();">
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "সম্পদের নাম *:" : "Asset Name *:"}</label>
                  <input type="text" id="faName" class="form-control" required placeholder="${isBn ? 'যেমন: শোরুম এসি ২ টন / ডিসপ্লে ফ্রিজ / কম্পিউটার' : 'e.g. Showroom AC / Computer'}" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "ক্যাটাগরি *:" : "Asset Category *:"}</label>
                  <select id="faCategory" class="form-control" style="font-weight:700;">
                    <option value="Furniture & Rack">${isBn ? "ফার্নিচার ও ডিসপ্লে র‍্যাক (Furniture & Fixture)" : "Furniture & Display Rack"}</option>
                    <option value="Electronics & AC">${isBn ? "ইলেকট্রনিক্স ও এসি (Electronics & AC)" : "Electronics & AC"}</option>
                    <option value="Computer & POS">${isBn ? "কম্পিউটার, প্রিন্টার ও সিসিটিভি (IT & POS)" : "Computer, Printer & CCTV (IT & POS)"}</option>
                    <option value="Refrigerator & Machinery">${isBn ? "ফ্রিজ ও মেশিনারিজ (Machinery)" : "Refrigerator & Machinery"}</option>
                    <option value="Vehicle & Transport">${isBn ? "ডেলিভারি ভ্যান / বাইক (Vehicle)" : "Delivery Van / Bike (Vehicle)"}</option>
                  </select>
                </div>
              </div>
              <div class="grid-3">
                <div class="form-group">
                  <label class="form-label">${isBn ? "ক্রয়মূল্য (৳) *:" : "Purchase Cost (৳) *:"}</label>
                  <input type="number" step="any" min="1" id="faCost" class="form-control" required style="font-weight:700;" placeholder="0.00" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "বার্ষিক অবচয় হার (%):" : "Annual Dep. Rate (%):"}</label>
                  <input type="number" step="any" min="0" max="100" id="faDepRate" class="form-control" value="10" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "ভগ্নাবশেষ মূল্য (Salvage ৳):" : "Salvage Value (৳):"}</label>
                  <input type="number" step="any" min="0" id="faSalvage" class="form-control" value="0" />
                </div>
              </div>
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "ক্রয়ের তারিখ *:" : "Purchase Date *:"}</label>
                  <input type="date" id="faDate" class="form-control" value="${todayStr}" required />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "সিরিয়াল / অ্যাসেট ট্যাগ:" : "Serial / Asset Tag:"}</label>
                  <input type="text" id="faTag" class="form-control" placeholder="e.g. AST-01" />
                </div>
              </div>
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "অর্থ পরিশোধের মাধ্যম (Funding):" : "Payment / Funding Method:"}</label>
                  <select id="faPayMethod" class="form-control" style="font-weight:700;" onchange="document.getElementById('faBankWrap').style.display=(this.value==='Bank'||this.value==='MFS')?'block':'none';">
                    <option value="Cash">${isBn ? "💵 নগদ ক্যাশ (Cash)" : "💵 Cash"}</option>
                    <option value="Bank">${isBn ? "🏦 ব্যাংক অ্যাকাউন্ট (Bank)" : "🏦 Bank Account"}</option>
                    <option value="MFS">${isBn ? "📱 বিকাশ / নগদ (MFS)" : "📱 MFS Wallet"}</option>
                    <option value="Owner Capital">${isBn ? "💼 মালিকের মূলধন (Owner Capital)" : "💼 Owner Capital"}</option>
                    <option value="Existing Asset">${isBn ? "📋 পূর্বের সম্পদ / ওপেনিং (Non-Cash)" : "📋 Existing Asset (Opening)"}</option>
                  </select>
                </div>
                <div class="form-group" id="faBankWrap" style="display:none;">
                  <label class="form-label">${isBn ? "ব্যাংক / ওয়ালেট নির্বাচন:" : "Select Bank / Wallet:"}</label>
                  <select id="faBankId" class="form-control">
                    ${accounts.map(a => `<option value="${a.id}">${escapeHtml(a.bankName)} (${formatMoney(a.currentBalance || 0)})</option>`).join("")}
                  </select>
                </div>
              </div>
              <button type="submit" class="btn btn-primary btn-block" style="font-weight:700; margin-top:8px;">
                💾 ${isBn ? "স্থায়ী সম্পদ খাতায় সংরক্ষণ করুন" : "Save Fixed Asset"}
              </button>
            </form>
          </div>
        `;
        this.openModal(html);
      };

      window.App.submitAddFixedAsset = async function() {
        const name = (document.getElementById("faName")?.value || "").trim();
        const category = document.getElementById("faCategory")?.value || "Equipment";
        const purchaseCost = roundMoney(parseFloat(document.getElementById("faCost")?.value) || 0);
        const depreciationRate = parseFloat(document.getElementById("faDepRate")?.value) || 10;
        const salvageValue = roundMoney(parseFloat(document.getElementById("faSalvage")?.value) || 0);
        const purchaseDate = document.getElementById("faDate")?.value || formatDateToYMD(new Date());
        const serialTag = (document.getElementById("faTag")?.value || "").trim();
        const paymentMethod = document.getElementById("faPayMethod")?.value || "Cash";
        const bankAccountId = (paymentMethod === "Bank" || paymentMethod === "MFS") ? (document.getElementById("faBankId")?.value || null) : null;
        if (!name || purchaseCost <= 0) return;

        const nowIso = new Date().toISOString();
        const assetId = "AST-" + Date.now().toString().slice(-6);
        let bankTxId = null;

        if ((paymentMethod === "Bank" || paymentMethod === "MFS") && bankAccountId) {
          const acc = await dbGet("bankAccounts", bankAccountId);
          if (acc) {
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - purchaseCost);
            acc.updatedAt = nowIso;
            await dbPut("bankAccounts", acc);
            bankTxId = "BT-ASSET-" + assetId;
            await dbPut("bankTransactions", {
              id: bankTxId,
              accountId: acc.id,
              bankName: acc.bankName,
              type: "Withdraw",
              amount: purchaseCost,
              destination: `Fixed Asset: ${name}`,
              refNo: assetId,
              date: purchaseDate + "T12:00:00.000Z",
              description: `Fixed Asset Purchase: ${name} (${category})`,
              runningBalance: acc.currentBalance,
              createdAt: nowIso
            });
          }
        }

        await dbPut("fixedAssets", {
          id: assetId,
          name,
          category,
          purchaseCost,
          depreciationRate,
          salvageValue,
          accumulatedDepreciation: 0,
          purchaseDate,
          serialTag,
          paymentMethod,
          bankAccountId,
          bankTxId,
          createdAt: nowIso,
          updatedAt: nowIso
        });
        this.closeModal();
        showToast("স্থায়ী সম্পদটি সফলভাবে তালিকাভুক্ত হয়েছে", "success");
        this.renderFixedAssetsView();
      };

      window.App.postAssetDepreciationCharge = async function(assetId) {
        const isBn = getIsBn();
        const a = await dbGet("fixedAssets", assetId);
        if (!a) return;
        const m = this.computeAssetBookMetrics(a);
        const suggestedMonthlyDep = Math.max(100, roundMoney((m.cost * (m.rate / 100)) / 12));

        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">📉 ${isBn ? `অবচয় (Depreciation) চার্জ — ${escapeHtml(a.name)}` : `Post Depreciation — ${escapeHtml(a.name)}`}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:440px;">
            <form onsubmit="event.preventDefault(); App.submitAssetDepreciationCharge('${a.id}');">
              <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; margin-bottom:12px; font-size:12.5px;">
                <div>${isBn ? "ক্রয়মূল্য:" : "Original Cost:"} <strong>${formatMoney(m.cost)}</strong> (${isBn ? "অবচয় হার:" : "Rate:"} ${m.rate}%/yr)</div>
                <div>${isBn ? "বর্তমান নিট বই মূল্য:" : "Current Net Book Value:"} <strong style="color:var(--success);">${formatMoney(m.netBookValue)}</strong></div>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "অবচয় চার্জের পরিমাণ (৳) *:" : "Depreciation Amount (৳) *:"}</label>
                <input type="number" step="any" min="1" max="${Math.max(1, m.netBookValue)}" id="faDepChargeInput" class="form-control" style="font-weight:700; font-size:16px;" value="${suggestedMonthlyDep}" required />
              </div>
              <div style="display:flex; gap:8px; margin-top:12px;">
                <button type="submit" class="btn btn-primary btn-block" style="font-weight:700;">
                  ✅ ${isBn ? "অবচয় চার্জ নিশ্চিত করুন" : "Confirm Depreciation Charge"}
                </button>
                <button type="button" class="btn btn-outline" onclick="App.closeModal()">${isBn ? "বাতিল" : "Cancel"}</button>
              </div>
            </form>
          </div>
        `;
        this.openModal(html);
      };

      window.App.submitAssetDepreciationCharge = async function(assetId) {
        const a = await dbGet("fixedAssets", assetId);
        if (!a) return;
        const amt = parseFloat(document.getElementById("faDepChargeInput")?.value) || 0;
        if (amt <= 0) return;

        const nowIso = new Date().toISOString();
        const expId = "EXP-DEP-" + Date.now().toString().slice(-6);
        a.accumulatedDepreciation = roundMoney((parseFloat(a.accumulatedDepreciation) || 0) + amt);
        const mAfter = this.computeAssetBookMetrics(a);
        if (!Array.isArray(a.depreciationHistory)) a.depreciationHistory = [];
        a.depreciationHistory.push({
          id: "DEP-" + Date.now().toString().slice(-6),
          date: nowIso.slice(0, 10),
          amount: roundMoney(amt),
          expenseId: expId,
          netBookValueAfter: mAfter.netBookValue,
          createdAt: nowIso
        });
        a.updatedAt = nowIso;
        await dbPut("fixedAssets", a);

        await dbPut("expenses", {
          id: expId,
          title: `স্থায়ী সম্পদ অবচয় (Depreciation): ${a.name}`,
          category: "Asset Depreciation",
          amount: roundMoney(amt),
          paymentMethod: "Asset Depreciation",
          notes: `Asset #${a.id} (${a.category})`,
          date: nowIso.slice(0, 10),
          createdAt: nowIso
        });

        this.closeModal();
        showToast(`📉 ${formatMoney(amt)} টাকা অবচয় (Depreciation) চার্জ ও খরচের খাতায় সমন্বিত হয়েছে!`, "success");
        this.renderFixedAssetsView();
      };

      window.App.openEditFixedAssetModal = async function(assetId) {
        const isBn = getIsBn();
        const a = await dbGet("fixedAssets", assetId);
        if (!a) return;
        const categories = [
          ["Furniture & Rack", isBn ? "ফার্নিচার ও ডিসপ্লে র‍্যাক (Furniture & Fixture)" : "Furniture & Display Rack"],
          ["Electronics & AC", isBn ? "ইলেকট্রনিক্স ও এসি (Electronics & AC)" : "Electronics & AC"],
          ["Computer & POS", isBn ? "কম্পিউটার, প্রিন্টার ও সিসিটিভি (IT & POS)" : "Computer, Printer & CCTV (IT & POS)"],
          ["Refrigerator & Machinery", isBn ? "ফ্রিজ ও মেশিনারিজ (Machinery)" : "Refrigerator & Machinery"],
          ["Vehicle & Transport", isBn ? "ডেলিভারি ভ্যান / বাইক (Vehicle)" : "Delivery Van / Bike (Vehicle)"]
        ];
        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">✏️ ${isBn ? `স্থায়ী সম্পদ এডিট — ${escapeHtml(a.name)}` : `Edit Fixed Asset — ${escapeHtml(a.name)}`}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:520px;">
            <form onsubmit="event.preventDefault(); App.submitEditFixedAsset('${a.id}');">
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "সম্পদের নাম *:" : "Asset Name *:"}</label>
                  <input type="text" id="faEditName" class="form-control" required value="${escapeHtml(a.name || '')}" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "ক্যাটাগরি *:" : "Category *:"}</label>
                  <select id="faEditCategory" class="form-control" style="font-weight:700;">
                    ${categories.map(([v, lbl]) => `<option value="${v}" ${a.category === v ? "selected" : ""}>${lbl}</option>`).join("")}
                  </select>
                </div>
              </div>
              <div class="grid-3">
                <div class="form-group">
                  <label class="form-label">${isBn ? "ক্রয়মূল্য (৳) *:" : "Purchase Cost (৳) *:"}</label>
                  <input type="number" step="any" min="1" id="faEditCost" class="form-control" required style="font-weight:700;" value="${parseFloat(a.purchaseCost) || 0}" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "বার্ষিক অবচয় হার (%):" : "Dep. Rate (%):"}</label>
                  <input type="number" step="any" min="0" max="100" id="faEditDepRate" class="form-control" value="${parseFloat(a.depreciationRate) || 10}" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "ভগ্নাবশেষ মূল্য (৳):" : "Salvage Value (৳):"}</label>
                  <input type="number" step="any" min="0" id="faEditSalvage" class="form-control" value="${parseFloat(a.salvageValue) || 0}" />
                </div>
              </div>
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "ক্রয়ের তারিখ *:" : "Purchase Date *:"}</label>
                  <input type="date" id="faEditDate" class="form-control" value="${escapeHtml(String(a.purchaseDate || formatDateToYMD(new Date())).slice(0, 10))}" required />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "সিরিয়াল / অ্যাসেট ট্যাগ:" : "Serial / Asset Tag:"}</label>
                  <input type="text" id="faEditTag" class="form-control" value="${escapeHtml(a.serialTag || '')}" />
                </div>
              </div>
              <button type="submit" class="btn btn-primary btn-block" style="font-weight:700; margin-top:6px;">
                💾 ${isBn ? "পরিবর্তন সংরক্ষণ করুন" : "Save Asset Changes"}
              </button>
            </form>
          </div>
        `;
        this.openModal(html);
      };

      window.App.submitEditFixedAsset = async function(assetId) {
        const isBn = getIsBn();
        const a = await dbGet("fixedAssets", assetId);
        if (!a) return;
        const name = (document.getElementById("faEditName")?.value || "").trim();
        const category = document.getElementById("faEditCategory")?.value || a.category || "Equipment";
        const newCost = roundMoney(parseFloat(document.getElementById("faEditCost")?.value) || 0);
        const depreciationRate = parseFloat(document.getElementById("faEditDepRate")?.value) || 0;
        const salvageValue = roundMoney(parseFloat(document.getElementById("faEditSalvage")?.value) || 0);
        const purchaseDate = document.getElementById("faEditDate")?.value || a.purchaseDate;
        const serialTag = (document.getElementById("faEditTag")?.value || "").trim();
        if (!name || newCost <= 0) return;

        const nowIso = new Date().toISOString();
        const oldCost = roundMoney(parseFloat(a.purchaseCost) || 0);
        const costDelta = roundMoney(newCost - oldCost);
        if (Math.abs(costDelta) > 0.005 && (a.paymentMethod === "Bank" || a.paymentMethod === "MFS") && a.bankAccountId) {
          const acc = await dbGet("bankAccounts", a.bankAccountId);
          if (acc) {
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) - costDelta);
            acc.updatedAt = nowIso;
            await dbPut("bankAccounts", acc);
            const btId = a.bankTxId || ("BT-ASSET-" + a.id);
            const bt = await dbGet("bankTransactions", btId);
            if (bt) {
              bt.amount = newCost;
              bt.destination = `Fixed Asset: ${name}`;
              bt.description = `Fixed Asset Purchase (Edited): ${name} (${category})`;
              bt.runningBalance = acc.currentBalance;
              await dbPut("bankTransactions", bt);
            }
          }
        }

        a.name = name;
        a.category = category;
        a.purchaseCost = newCost;
        a.depreciationRate = depreciationRate;
        a.salvageValue = salvageValue;
        a.purchaseDate = purchaseDate;
        a.serialTag = serialTag;
        a.updatedAt = nowIso;
        await dbPut("fixedAssets", a);

        this.closeModal();
        showToast(isBn ? "স্থায়ী সম্পদের তথ্য সফলভাবে আপডেট হয়েছে" : "Fixed asset updated successfully", "success");
        this.renderFixedAssetsView();
      };

      window.App.openDisposeFixedAssetModal = async function(assetId) {
        const isBn = getIsBn();
        const a = await dbGet("fixedAssets", assetId);
        if (!a || a.status === "Disposed") return;
        const m = this.computeAssetBookMetrics(a);
        const accounts = (await dbGetAll("bankAccounts")) || [];
        const todayStr = formatDateToYMD(new Date());

        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">🏷️ ${isBn ? `সম্পদ বিক্রি / বাতিল (Asset Disposal) — ${escapeHtml(a.name)}` : `Dispose / Sell Asset — ${escapeHtml(a.name)}`}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:480px;">
            <div style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:8px; margin-bottom:12px; font-size:12.5px; border:1px solid var(--border-color);">
              <div>${isBn ? "মূল ক্রয়মূল্য:" : "Original Cost:"} <strong>${formatMoney(m.cost)}</strong> • ${isBn ? "পুঞ্জীভূত অবচয়:" : "Acc. Dep:"} <strong style="color:var(--warning);">${formatMoney(m.totalAccDep)}</strong></div>
              <div style="margin-top:4px;">${isBn ? "বর্তমান নিট বই মূল্য (NBV):" : "Current Net Book Value (NBV):"} <strong style="color:var(--primary); font-size:14px;">${formatMoney(m.netBookValue)}</strong></div>
            </div>
            <form onsubmit="event.preventDefault(); App.submitDisposeFixedAsset('${a.id}');">
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "বিক্রি / বাতিলের তারিখ *:" : "Disposal Date *:"}</label>
                  <input type="date" id="faDispDate" class="form-control" value="${todayStr}" required />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "বিক্রয়মূল্য / প্রাপ্ত অর্থ (৳) *:" : "Sale Proceeds / Scrap Value (৳) *:"}</label>
                  <input type="number" step="any" min="0" id="faDispProceeds" class="form-control" value="${m.netBookValue}" required style="font-weight:700;" oninput="const nbv=${m.netBookValue}; const p=parseFloat(this.value)||0; const d=p-nbv; const el=document.getElementById('faDispPreviewGL'); if(el){el.textContent=(d>=0?'+${isBn ? "লাভ (Gain)" : "Gain"}: ':'-${isBn ? "ক্ষতি (Loss)" : "Loss"}: ')+formatMoney(Math.abs(d)); el.style.color=d>=0?'var(--success)':'var(--danger)';}" />
                </div>
              </div>
              <div id="faDispPreviewGL" style="font-size:12px; font-weight:700; margin:-4px 0 10px 0; color:var(--success);">
                +${isBn ? "লাভ/ক্ষতি (Gain/Loss):" : "Gain/Loss:"} ${formatMoney(0)}
              </div>
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "প্রাপ্তির মাধ্যম:" : "Proceeds Received Via:"}</label>
                  <select id="faDispMethod" class="form-control" style="font-weight:700;" onchange="document.getElementById('faDispBankWrap').style.display=(this.value==='Bank'||this.value==='MFS')?'block':'none';">
                    <option value="Cash">💵 ${isBn ? "নগদ ক্যাশ (Cash)" : "Cash"}</option>
                    <option value="Bank">🏦 ${isBn ? "ব্যাংক অ্যাকাউন্ট (Bank)" : "Bank Account"}</option>
                    <option value="MFS">📱 ${isBn ? "বিকাশ / নগদ (MFS)" : "MFS Wallet"}</option>
                    <option value="Write-Off">🗑️ ${isBn ? "স্ক্র্যাপ / বাতিল (Zero Proceeds)" : "Scrap / Write-Off"}</option>
                  </select>
                </div>
                <div class="form-group" id="faDispBankWrap" style="display:none;">
                  <label class="form-label">${isBn ? "জমা ব্যাংক / ওয়ালেট:" : "Deposit Bank / Wallet:"}</label>
                  <select id="faDispBankId" class="form-control">
                    ${accounts.map(acc => `<option value="${acc.id}">${escapeHtml(acc.bankName)} (${formatMoney(acc.currentBalance || 0)})</option>`).join("")}
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "ক্রেতা / বাতিলের কারণ (ঐচ্ছিক):" : "Buyer / Disposal Notes:"}</label>
                <input type="text" id="faDispNotes" class="form-control" placeholder="${isBn ? 'যেমন: পুরাতন এসি বিক্রি বা নষ্ট হয়ে বাতিল' : 'e.g. Sold to buyer or scrapped'}" />
              </div>
              <button type="submit" class="btn btn-primary btn-block" style="font-weight:700; background:var(--warning); border-color:var(--warning); color:#111;">
                ✅ ${isBn ? "সম্পদ বিক্রি/বাতিল ও লেজার এন্ট্রি নিশ্চিত করুন" : "Confirm Disposal & Post GL Entry"}
              </button>
            </form>
          </div>
        `;
        this.openModal(html);
      };

      window.App.submitDisposeFixedAsset = async function(assetId) {
        const isBn = getIsBn();
        const a = await dbGet("fixedAssets", assetId);
        if (!a || a.status === "Disposed") return;

        const m = this.computeAssetBookMetrics(a);
        const disposalDate = document.getElementById("faDispDate")?.value || formatDateToYMD(new Date());
        const disposalMethod = document.getElementById("faDispMethod")?.value || "Cash";
        const disposalAmount = disposalMethod === "Write-Off" ? 0 : roundMoney(parseFloat(document.getElementById("faDispProceeds")?.value) || 0);
        const disposalBankAccountId = (disposalMethod === "Bank" || disposalMethod === "MFS") ? (document.getElementById("faDispBankId")?.value || null) : null;
        const disposalNotes = (document.getElementById("faDispNotes")?.value || "").trim();
        const disposalGainLoss = roundMoney(disposalAmount - m.netBookValue);
        const nowIso = new Date().toISOString();

        let disposalBankTxId = null;
        if (disposalAmount > 0 && (disposalMethod === "Bank" || disposalMethod === "MFS") && disposalBankAccountId) {
          const acc = await dbGet("bankAccounts", disposalBankAccountId);
          if (acc) {
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) + disposalAmount);
            acc.updatedAt = nowIso;
            await dbPut("bankAccounts", acc);
            disposalBankTxId = "BT-ASSET-DISP-" + a.id;
            await dbPut("bankTransactions", {
              id: disposalBankTxId,
              accountId: acc.id,
              bankName: acc.bankName,
              type: "Deposit",
              amount: disposalAmount,
              source: `Asset Disposal: ${a.name}`,
              refNo: "ADISP-" + a.id,
              date: disposalDate + "T12:00:00.000Z",
              description: `Fixed Asset Sale Proceeds: ${a.name} (${disposalNotes || a.category})`,
              runningBalance: acc.currentBalance,
              createdAt: nowIso
            });
          }
        }

        a.status = "Disposed";
        a.accumulatedDepreciation = m.totalAccDep;
        a.disposalDate = disposalDate;
        a.disposalAmount = disposalAmount;
        a.disposalMethod = disposalMethod;
        a.disposalBankAccountId = disposalBankAccountId;
        a.disposalBankTxId = disposalBankTxId;
        a.disposalBookValue = m.netBookValue;
        a.disposalGainLoss = disposalGainLoss;
        a.disposalNotes = disposalNotes;
        a.updatedAt = nowIso;
        await dbPut("fixedAssets", a);

        this.closeModal();
        showToast(isBn ? `🏷️ সম্পদ "${a.name}" বিক্রি/বাতিল সম্পন্ন হয়েছে এবং ডাবল-এন্ট্রি লেজারে পোস্ট হয়েছে!` : `🏷️ Asset "${a.name}" disposed & posted to General Ledger!`, "success");
        this.renderFixedAssetsView();
      };

      window.App.openFixedAssetHistoryModal = async function(assetId) {
        const isBn = getIsBn();
        const a = await dbGet("fixedAssets", assetId);
        if (!a) return;
        const m = this.computeAssetBookMetrics(a);
        const history = Array.isArray(a.depreciationHistory) ? a.depreciationHistory.slice().reverse() : [];
        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">📜 ${isBn ? `সম্পদ ও অবচয় ইতিহাস — ${escapeHtml(a.name)}` : `Asset & Depreciation Log — ${escapeHtml(a.name)}`}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:600px;">
            <div class="grid-3" style="margin-bottom:12px;">
              <div style="background:var(--bg-surface-alt); padding:10px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:10.5px; color:var(--text-muted);">${isBn ? "ক্রয়মূল্য ও মাধ্যম" : "Cost & Funding"}</div>
                <div style="font-weight:700; color:var(--primary);">${formatMoney(m.cost)}</div>
                <div style="font-size:10.5px; color:var(--text-muted);">${escapeHtml(a.paymentMethod || "Cash")} • ${formatDate(a.purchaseDate)}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:10.5px; color:var(--text-muted);">${isBn ? "পুঞ্জীভূত অবচয়" : "Acc. Depreciation"}</div>
                <div style="font-weight:700; color:var(--warning);">${formatMoney(m.totalAccDep)}</div>
                <div style="font-size:10.5px; color:var(--text-muted);">${m.rate}% / yr • Salvage: ${formatMoney(m.salvage)}</div>
              </div>
              <div style="background:var(--bg-surface-alt); padding:10px; border-radius:8px; border:1px solid var(--border-color);">
                <div style="font-size:10.5px; color:var(--text-muted);">${isBn ? "বর্তমান বই মূল্য" : "Net Book Value"}</div>
                <div style="font-weight:700; color:var(--success);">${a.status === "Disposed" ? formatMoney(0) : formatMoney(m.netBookValue)}</div>
                <div style="font-size:10.5px; color:var(--text-muted);">${a.status === "Disposed" ? (isBn ? "বিক্রি/বাতিল" : "Disposed") : (isBn ? "সক্রিয়" : "Active")}</div>
              </div>
            </div>
            ${a.status === "Disposed" ? `
              <div style="padding:10px 12px; border-radius:8px; background:rgba(239,68,68,0.06); border:1px solid rgba(239,68,68,0.25); margin-bottom:12px; font-size:12px;">
                <strong>🏷️ ${isBn ? "বিক্রি / বাতিল তথ্য (Disposal Record):" : "Disposal Summary:"}</strong>
                <div style="margin-top:4px;">${isBn ? "তারিখ:" : "Date:"} <strong>${formatDate(a.disposalDate)}</strong> • ${isBn ? "প্রাপ্তি:" : "Proceeds:"} <strong>${formatMoney(a.disposalAmount || 0)}</strong> (${escapeHtml(a.disposalMethod || "Cash")})</div>
                <div>${isBn ? "বিক্রির সময় NBV:" : "NBV at Disposal:"} <strong>${formatMoney(a.disposalBookValue || 0)}</strong> • ${(parseFloat(a.disposalGainLoss) || 0) >= 0 ? (isBn ? "লাভ (Gain):" : "Gain:") : (isBn ? "ক্ষতি (Loss):" : "Loss:")} <strong style="color:${(parseFloat(a.disposalGainLoss) || 0) >= 0 ? 'var(--success)' : 'var(--danger)'};">${formatMoney(Math.abs(parseFloat(a.disposalGainLoss) || 0))}</strong></div>
                ${a.disposalNotes ? `<div style="color:var(--text-muted); margin-top:2px;">📝 ${escapeHtml(a.disposalNotes)}</div>` : ""}
              </div>
            ` : ""}
            <h4 style="font-size:13px; font-weight:700; margin:8px 0;">📉 ${isBn ? `অবচয় চার্জের ইতিহাস (${history.length} টি)` : `Posted Depreciation Charges (${history.length})`}</h4>
            ${history.length === 0 ? `
              <div style="text-align:center; padding:18px; color:var(--text-muted); font-size:12px; border:1px dashed var(--border-color); border-radius:8px;">
                ${isBn ? "এখনো কোনো ম্যানুয়াল অবচয় চার্জ পোস্ট করা হয়নি।" : "No manual depreciation charges posted yet."}
              </div>
            ` : `
              <div class="table-container" style="max-height:240px; overflow-y:auto;">
                <table style="font-size:12px; width:100%;">
                  <thead>
                    <tr>
                      <th>${isBn ? "তারিখ" : "Date"}</th>
                      <th>${isBn ? "ভাউচার নং" : "Expense Ref"}</th>
                      <th style="text-align:right;">${isBn ? "অবচয় পরিমাণ" : "Dep. Amount"}</th>
                      <th style="text-align:right;">${isBn ? "চার্জ পরবর্তী NBV" : "NBV After"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${history.map(h => `
                      <tr>
                        <td>${formatDate(h.date)}</td>
                        <td style="font-family:monospace;">${escapeHtml(h.expenseId || h.id)}</td>
                        <td style="text-align:right; font-family:monospace; font-weight:700; color:var(--warning);">${formatMoney(h.amount || 0)}</td>
                        <td style="text-align:right; font-family:monospace; font-weight:700;">${formatMoney(h.netBookValueAfter || 0)}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        `;
        this.openModal(html);
      };

      window.App.openFixedAssetsPrintPreview = async function() {
        const isBn = getIsBn();
        const assets = ((await dbGetAll("fixedAssets")) || []).slice().sort((a, b) => new Date(b.purchaseDate || 0) - new Date(a.purchaseDate || 0));
        const shopName = this.settings?.shopName || "Shop Management Pro";
        let sumCost = 0, sumDep = 0, sumNbv = 0;
        const rows = assets.map((a, idx) => {
          const m = this.computeAssetBookMetrics(a);
          const isDisp = a.status === "Disposed";
          if (!isDisp) {
            sumCost += m.cost;
            sumDep += m.totalAccDep;
            sumNbv += m.netBookValue;
          }
          return `
            <tr>
              <td style="padding:6px; border:1px solid #cbd5e1; text-align:center;">${idx + 1}</td>
              <td style="padding:6px; border:1px solid #cbd5e1;"><strong>${escapeHtml(a.name)}</strong><div style="font-size:10px; color:#475569;">#${escapeHtml(a.id)}${a.serialTag ? ` • ${escapeHtml(a.serialTag)}` : ""}</div></td>
              <td style="padding:6px; border:1px solid #cbd5e1;">${escapeHtml(a.category || "-")}</td>
              <td style="padding:6px; border:1px solid #cbd5e1;">${formatDate(a.purchaseDate)}</td>
              <td style="padding:6px; border:1px solid #cbd5e1; text-align:right;">${formatMoney(m.cost)}</td>
              <td style="padding:6px; border:1px solid #cbd5e1; text-align:center;">${m.rate}%</td>
              <td style="padding:6px; border:1px solid #cbd5e1; text-align:right;">${formatMoney(m.totalAccDep)}</td>
              <td style="padding:6px; border:1px solid #cbd5e1; text-align:right; font-weight:700;">${isDisp ? formatMoney(0) : formatMoney(m.netBookValue)}</td>
              <td style="padding:6px; border:1px solid #cbd5e1; text-align:center;">${isDisp ? (isBn ? "বিক্রি/বাতিল" : "Disposed") : (isBn ? "সক্রিয়" : "Active")}</td>
            </tr>
          `;
        }).join("");

        const printHtml = `
          <div style="font-family:sans-serif; padding:20px; color:#0f172a;">
            <div style="text-align:center; border-bottom:2px solid #1e293b; padding-bottom:10px; margin-bottom:14px;">
              <h2 style="margin:0;">${escapeHtml(shopName)}</h2>
              <h3 style="margin:4px 0; color:var(--primary);">🏢 ${isBn ? "স্থায়ী সম্পদ ও অবচয় শিডিউল রেজিস্টার (Fixed Assets Schedule)" : "Fixed Assets & Depreciation Register"}</h3>
              <div style="font-size:12px; color:#475569;">${isBn ? "প্রিন্ট তারিখ:" : "Printed on:"} ${formatDate(new Date())}</div>
            </div>
            <div style="display:flex; justify-content:space-between; background:#f1f5f9; padding:10px 14px; border-radius:6px; margin-bottom:14px; font-size:12.5px;">
              <div>${isBn ? "সক্রিয় ক্রয়মূল্য:" : "Active Cost:"} <strong>${formatMoney(sumCost)}</strong></div>
              <div>${isBn ? "পুঞ্জীভূত অবচয়:" : "Accumulated Dep:"} <strong>${formatMoney(sumDep)}</strong></div>
              <div>${isBn ? "নিট বই মূল্য (NBV):" : "Net Book Value:"} <strong style="color:#15803d;">${formatMoney(sumNbv)}</strong></div>
            </div>
            <table style="width:100%; border-collapse:collapse; font-size:11.5px;">
              <thead>
                <tr style="background:#e2e8f0;">
                  <th style="padding:6px; border:1px solid #cbd5e1;">#</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; text-align:left;">${isBn ? "সম্পদের নাম" : "Asset Name"}</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; text-align:left;">${isBn ? "ক্যাটাগরি" : "Category"}</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; text-align:left;">${isBn ? "ক্রয় তারিখ" : "Purchased"}</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; text-align:right;">${isBn ? "ক্রয়মূল্য" : "Cost"}</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; text-align:center;">${isBn ? "হার" : "Rate"}</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; text-align:right;">${isBn ? "অবচয়" : "Acc. Dep."}</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; text-align:right;">${isBn ? "নিট মূল্য" : "NBV"}</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; text-align:center;">${isBn ? "অবস্থা" : "Status"}</th>
                </tr>
              </thead>
              <tbody>${rows || `<tr><td colspan="9" style="padding:16px; text-align:center;">No assets recorded.</td></tr>`}</tbody>
            </table>
          </div>
        `;
        if (typeof this.printHtml === "function") {
          this.printHtml(printHtml, "Fixed Assets Register", { format: "a4" });
        }
      };

      window.App.deleteFixedAsset = async function(assetId) {
        const isBn = getIsBn();
        const a = await dbGet("fixedAssets", assetId);
        if (!a) return;
        const ok = await App.confirmAction({
          title: isBn ? "স্থায়ী সম্পদ (Fixed Asset) মুছে ফেলার নিশ্চয়তা" : "Confirm Delete Fixed Asset",
          message: isBn ? `আপনি কি স্থায়ী সম্পদ "${a.name}" (#${a.id}) মুছে ফেলতে চান?` : `Delete fixed asset "${a.name}"?`,
          details: isBn ? "এটি স্মার্ট রিসাইকেল বিনে ৩০ দিন সংরক্ষিত থাকবে এবং যেকোনো সময় পুনরুদ্ধার করা যাবে।" : "Moved to Recycle Bin for 30 days.",
          confirmText: isBn ? "🗑️ রিসাইকেল বিনে পাঠান" : "🗑️ Move to Recycle Bin",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: true,
          icon: "🏢"
        });
        if (!ok) return;

        // Refund bank balance & clean up linked bank transaction if funded via Bank/MFS
        const faCost = parseFloat(a.purchaseCost) || 0;
        if ((a.paymentMethod === "Bank" || a.paymentMethod === "MFS") && a.bankAccountId && faCost > 0) {
          const acc = await dbGet("bankAccounts", a.bankAccountId);
          if (acc) {
            acc.currentBalance = roundMoney((parseFloat(acc.currentBalance) || 0) + faCost);
            acc.updatedAt = new Date().toISOString();
            await dbPut("bankAccounts", acc);
          }
          let linkedBt = a.bankTxId ? await dbGet("bankTransactions", a.bankTxId) : await dbGet("bankTransactions", "BT-ASSET-" + a.id);
          if (linkedBt && linkedBt.id) {
            a._linkedBankTxRecord = Object.assign({}, linkedBt);
            await dbDelete("bankTransactions", linkedBt.id);
          }
        }
        // Also reverse any disposal bank deposit if disposed via Bank/MFS
        const dispAmt = parseFloat(a.disposalAmount) || 0;
        if (a.status === "Disposed" && (a.disposalMethod === "Bank" || a.disposalMethod === "MFS") && a.disposalBankAccountId && dispAmt > 0) {
          const dAcc = await dbGet("bankAccounts", a.disposalBankAccountId);
          if (dAcc) {
            dAcc.currentBalance = roundMoney((parseFloat(dAcc.currentBalance) || 0) - dispAmt);
            dAcc.updatedAt = new Date().toISOString();
            await dbPut("bankAccounts", dAcc);
          }
          let dispBt = a.disposalBankTxId ? await dbGet("bankTransactions", a.disposalBankTxId) : await dbGet("bankTransactions", "BT-ASSET-DISP-" + a.id);
          if (dispBt && dispBt.id) {
            a._linkedDisposalBankTxRecord = Object.assign({}, dispBt);
            await dbDelete("bankTransactions", dispBt.id);
          }
        }

        await App.moveToRecycleBin("fixedAssets", a, {
          itemType: "fixed_asset",
          title: `স্থায়ী সম্পদ: ${a.name} (#${a.id})`,
          summary: `ক্যাটাগরি: ${a.category || '-'} • ক্রয়মূল্য: ${formatMoney(a.purchaseCost || 0)}`
        });
        showToast("স্থায়ী সম্পদ রিসাইকেল বিনে পাঠানো হয়েছে", "info");
        this.renderFixedAssetsView();
      };

      // --------------------------------------------------------------------------
      // 7B. MUSHAK VAT RETURN SUMMARY, RECURRING PAUSE & MULTI-BATCH FEFO ENGINE
      // --------------------------------------------------------------------------
      window.App.printVatReturnSummary = async function() {
        const isBn = getIsBn();
        const vatEntries = (await dbGetAll("vat_ledger")) || [];
        const shopName = this.settings?.shopName || "Shop Management Pro";
        const shopAddress = this.settings?.shopAddress || "";
        const shopBin = this.settings?.binNo || this.settings?.taxId || this.settings?.tradeLicense || "N/A";

        let totalTaxableSales = 0;
        let totalOutputVat = 0;
        let totalTreasuryDeposited = 0;
        const challanRows = [];
        const rateSummary = {};

        vatEntries.forEach(e => {
          const taxAmt = parseFloat(e.taxAmount) || 0;
          if (e.type === "collection") {
            const saleAmt = parseFloat(e.saleAmount) || 0;
            totalTaxableSales += saleAmt;
            totalOutputVat += taxAmt;
            const rKey = (parseFloat(e.taxRate) || 0) + "%";
            if (!rateSummary[rKey]) rateSummary[rKey] = { count: 0, sales: 0, vat: 0 };
            rateSummary[rKey].count++;
            rateSummary[rKey].sales += saleAmt;
            rateSummary[rKey].vat += taxAmt;
          } else {
            totalTreasuryDeposited += taxAmt;
            challanRows.push(e);
          }
        });
        const netPayable = roundMoney(totalOutputVat - totalTreasuryDeposited);

        const rateRowsHtml = Object.entries(rateSummary).map(([rate, st]) => `
          <tr>
            <td style="padding:6px; border:1px solid #cbd5e1; font-weight:700;">${escapeHtml(rate)}</td>
            <td style="padding:6px; border:1px solid #cbd5e1; text-align:center;">${st.count}</td>
            <td style="padding:6px; border:1px solid #cbd5e1; text-align:right;">${formatMoney(st.sales)}</td>
            <td style="padding:6px; border:1px solid #cbd5e1; text-align:right; font-weight:700;">${formatMoney(st.vat)}</td>
          </tr>
        `).join("");

        const challanRowsHtml = challanRows.map(c => `
          <tr>
            <td style="padding:6px; border:1px solid #cbd5e1;">${formatDate(c.date)}</td>
            <td style="padding:6px; border:1px solid #cbd5e1; font-family:monospace; font-weight:700;">${escapeHtml(c.challanNo || c.id)}</td>
            <td style="padding:6px; border:1px solid #cbd5e1;">${escapeHtml(c.paymentMethod || "Cash")}</td>
            <td style="padding:6px; border:1px solid #cbd5e1;">${escapeHtml(c.notes || "-")}</td>
            <td style="padding:6px; border:1px solid #cbd5e1; text-align:right; font-weight:700;">${formatMoney(c.taxAmount || 0)}</td>
          </tr>
        `).join("");

        const printHtml = `
          <div style="font-family:sans-serif; padding:22px; color:#0f172a;">
            <div style="text-align:center; border-bottom:2px solid #0f172a; padding-bottom:10px; margin-bottom:16px;">
              <div style="font-size:11px; font-weight:700; letter-spacing:1px; color:#475569;">${isBn ? "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার — জাতীয় রাজস্ব বোর্ড (মুষক-৯.১ সহায়ক সারাংশ)" : "VALUE ADDED TAX RETURN SUMMARY (MUSHAK-9.1 WORKING SHEET)"}</div>
              <h2 style="margin:4px 0;">${escapeHtml(shopName)}</h2>
              ${shopAddress ? `<div style="font-size:12px; color:#475569;">${escapeHtml(shopAddress)}</div>` : ""}
              <div style="font-size:12px; margin-top:4px;"><strong>BIN / Tax ID:</strong> ${escapeHtml(shopBin)} &nbsp;|&nbsp; <strong>${isBn ? "প্রস্তুতের তারিখ:" : "Prepared On:"}</strong> ${formatDate(new Date())}</div>
            </div>

            <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:10px; margin-bottom:16px;">
              <div style="border:1px solid #cbd5e1; border-radius:6px; padding:10px; background:#f8fafc;">
                <div style="font-size:10.5px; color:#475569;">${isBn ? "করযোগ্য মোট বিক্রয়" : "Taxable Sales Value"}</div>
                <div style="font-size:15px; font-weight:700;">${formatMoney(totalTaxableSales)}</div>
              </div>
              <div style="border:1px solid #cbd5e1; border-radius:6px; padding:10px; background:#f8fafc;">
                <div style="font-size:10.5px; color:#475569;">${isBn ? "মোট আউটপুট ভ্যাট (আদায়)" : "Total Output VAT"}</div>
                <div style="font-size:15px; font-weight:700; color:var(--primary);">${formatMoney(totalOutputVat)}</div>
              </div>
              <div style="border:1px solid #cbd5e1; border-radius:6px; padding:10px; background:#f8fafc;">
                <div style="font-size:10.5px; color:#475569;">${isBn ? "ট্রেজারি চালানে জমা" : "Treasury Deposited"}</div>
                <div style="font-size:15px; font-weight:700; color:#15803d;">${formatMoney(totalTreasuryDeposited)}</div>
              </div>
              <div style="border:1px solid #cbd5e1; border-radius:6px; padding:10px; background:#fef2f2;">
                <div style="font-size:10.5px; color:#991b1b;">${isBn ? "নিট প্রদেয় ভ্যাট দায়" : "Net Payable / Closing"}</div>
                <div style="font-size:15px; font-weight:700; color:#dc2626;">${formatMoney(Math.max(0, netPayable))}</div>
              </div>
            </div>

            <h4 style="margin:12px 0 6px 0; font-size:13px;">১. ${isBn ? "ভ্যাট হার অনুযায়ী বিক্রয় ও আউটপুট ভ্যাট বিশ্লেষণ" : "Output VAT Breakdown by Tax Rate"}</h4>
            <table style="width:100%; border-collapse:collapse; font-size:12px; margin-bottom:16px;">
              <thead>
                <tr style="background:#e2e8f0;">
                  <th style="padding:6px; border:1px solid #cbd5e1; text-align:left;">${isBn ? "ভ্যাট হার" : "VAT Rate"}</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; text-align:center;">${isBn ? "চালান সংখ্যা" : "Invoices"}</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; text-align:right;">${isBn ? "করযোগ্য বিক্রয়" : "Taxable Sales"}</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; text-align:right;">${isBn ? "আদায়কৃত ভ্যাট" : "Output VAT"}</th>
                </tr>
              </thead>
              <tbody>${rateRowsHtml || `<tr><td colspan="4" style="padding:12px; text-align:center; color:#64748b;">${isBn ? "কোনো ভ্যাট বিক্রয় রেকর্ড নেই" : "No VAT sales recorded"}</td></tr>`}</tbody>
            </table>

            <h4 style="margin:12px 0 6px 0; font-size:13px;">২. ${isBn ? "সরকারি কোষাগারে ট্রেজারি চালান জমার বিবরণ" : "Treasury Challan Deposits"}</h4>
            <table style="width:100%; border-collapse:collapse; font-size:12px;">
              <thead>
                <tr style="background:#e2e8f0;">
                  <th style="padding:6px; border:1px solid #cbd5e1; text-align:left;">${isBn ? "তারিখ" : "Date"}</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; text-align:left;">${isBn ? "চালান নং" : "Challan No"}</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; text-align:left;">${isBn ? "মাধ্যম" : "Method"}</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; text-align:left;">${isBn ? "বিবরণ" : "Notes"}</th>
                  <th style="padding:6px; border:1px solid #cbd5e1; text-align:right;">${isBn ? "জমার পরিমাণ" : "Amount"}</th>
                </tr>
              </thead>
              <tbody>${challanRowsHtml || `<tr><td colspan="5" style="padding:12px; text-align:center; color:#64748b;">${isBn ? "কোনো ট্রেজারি চালান জমা নেই" : "No treasury deposits recorded"}</td></tr>`}</tbody>
            </table>

            <div style="display:flex; justify-content:space-between; margin-top:36px; font-size:12px;">
              <div style="border-top:1px solid #334155; padding-top:4px; min-width:160px; text-align:center;">${isBn ? "প্রস্তুতকারীর স্বাক্ষর" : "Prepared By"}</div>
              <div style="border-top:1px solid #334155; padding-top:4px; min-width:160px; text-align:center;">${isBn ? "স্বত্বাধিকারী / অনুমোদিত স্বাক্ষর" : "Authorized Signatory"}</div>
            </div>
          </div>
        `;
        if (typeof this.printHtml === "function") {
          this.printHtml(printHtml, "Mushak VAT Return Summary", { format: "a4" });
        }
      };

      window.App.toggleRecurringTemplatePause = async function(billId) {
        const isBn = getIsBn();
        const bill = await dbGet("recurringTransactions", billId);
        if (!bill) return;
        bill.isPaused = !bill.isPaused;
        bill.updatedAt = new Date().toISOString();
        await dbPut("recurringTransactions", bill);
        showToast(bill.isPaused
          ? (isBn ? `⏸️ "${bill.title}" সাময়িকভাবে স্থগিত করা হয়েছে` : `⏸️ "${bill.title}" paused`)
          : (isBn ? `▶️ "${bill.title}" পুনরায় সক্রিয় করা হয়েছে` : `▶️ "${bill.title}" resumed`), "info");
        if (typeof renderRecurringTransactions === "function") {
          renderRecurringTransactions(document.getElementById("viewContainer"));
        }
      };

      window.App.syncProductEarliestExpiryFromBatches = async function(productId) {
        if (!productId) return;
        const p = await dbGet("products", productId);
        if (!p) return;
        const allBatches = (await dbGetAll("batches")) || [];
        const activeBatches = allBatches
          .filter(b => b && String(b.productId) === String(productId) && (parseFloat(b.qty) || 0) > 0 && b.expiryDate)
          .sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));
        if (activeBatches.length > 0) {
          p.expiryDate = activeBatches[0].expiryDate;
          p.batchNo = activeBatches[0].batchNo || p.batchNo || "";
          p.updatedAt = new Date().toISOString();
          await dbPut("products", p);
        }
      };

      window.App.openAddProductBatchModal = async function(defaultProductId = "", editBatchId = "") {
        const isBn = getIsBn();
        const [productsRaw, existing] = await Promise.all([
          dbGetAll("products"),
          editBatchId ? dbGet("batches", editBatchId) : Promise.resolve(null)
        ]);
        const products = (productsRaw || []).slice().sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
        const selectedProdId = existing ? existing.productId : (defaultProductId || (products[0]?.id || ""));
        const selectedProd = products.find(p => String(p.id) === String(selectedProdId));
        const defaultExp = existing?.expiryDate || formatDateToYMD(new Date(Date.now() + 180 * 86400000));

        const html = `
          <div class="modal-header">
            <h3 style="font-size:15px; font-weight:700;">📦 ${existing ? (isBn ? "ব্যাচ লট এডিট (Multi-Batch FEFO)" : "Edit Product Batch Lot") : (isBn ? "নতুন মাল্টি-ব্যাচ লট যোগ (FEFO)" : "Add New Product Batch Lot (FEFO)")}</h3>
            <button class="icon-btn" onclick="App.closeModal()">✕</button>
          </div>
          <div class="modal-body" style="max-width:480px;">
            <form onsubmit="event.preventDefault(); App.submitProductBatch('${existing ? existing.id : ""}');">
              <div class="form-group">
                <label class="form-label">${isBn ? "পণ্য নির্বাচন করুন *:" : "Select Product *:"}</label>
                <select id="batchProdId" class="form-control" required ${existing ? "disabled" : ""} onchange="const opt=this.options[this.selectedIndex]; const cp=document.getElementById('batchCostPrice'); if(cp && opt && opt.dataset.cost) cp.value=opt.dataset.cost;">
                  ${products.map(p => `<option value="${p.id}" data-cost="${parseFloat(p.purchasePrice) || 0}" ${String(p.id) === String(selectedProdId) ? "selected" : ""}>${escapeHtml(p.name)} (${isBn ? "স্টক:" : "Stock:"} ${p.currentStock || 0} ${escapeHtml(p.unit || "pcs")})</option>`).join("")}
                </select>
              </div>
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "ব্যাচ / লট নং *:" : "Batch / Lot No *:"}</label>
                  <input type="text" id="batchLotNo" class="form-control" required value="${escapeHtml(existing?.batchNo || ('LOT-' + Date.now().toString().slice(-5)))}" style="font-family:monospace; font-weight:700;" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "মেয়াদোত্তীর্ণের তারিখ *:" : "Expiry Date *:"}</label>
                  <input type="date" id="batchExpiryDate" class="form-control" required value="${escapeHtml(defaultExp)}" />
                </div>
              </div>
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">${isBn ? "লটের পরিমাণ (Qty) *:" : "Batch Quantity *:"}</label>
                  <input type="number" step="any" min="0" id="batchQty" class="form-control" required value="${existing ? (existing.qty || 0) : (selectedProd?.currentStock || 10)}" style="font-weight:700;" />
                </div>
                <div class="form-group">
                  <label class="form-label">${isBn ? "ক্রয়মূল্য / ইউনিট (৳):" : "Purchase Cost / Unit (৳):"}</label>
                  <input type="number" step="any" min="0" id="batchCostPrice" class="form-control" value="${existing ? (existing.purchasePrice || 0) : (parseFloat(selectedProd?.purchasePrice) || 0)}" />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">${isBn ? "নোট (ঐচ্ছিক):" : "Notes (Optional):"}</label>
                <input type="text" id="batchNotes" class="form-control" value="${escapeHtml(existing?.notes || '')}" placeholder="${isBn ? 'যেমন: নতুন শিপমেন্ট / সাপ্লায়ার চালান' : 'e.g. New shipment lot'}" />
              </div>
              <button type="submit" class="btn btn-primary btn-block" style="font-weight:700;">
                💾 ${existing ? (isBn ? "ব্যাচ আপডেট করুন" : "Update Batch Lot") : (isBn ? "ব্যাচ লট সংরক্ষণ করুন" : "Save Batch Lot")}
              </button>
            </form>
          </div>
        `;
        this.openModal(html);
      };

      window.App.submitProductBatch = async function(editBatchId = "") {
        const isBn = getIsBn();
        const existing = editBatchId ? await dbGet("batches", editBatchId) : null;
        const productId = existing ? existing.productId : (document.getElementById("batchProdId")?.value || "");
        const batchNo = (document.getElementById("batchLotNo")?.value || "").trim();
        const expiryDate = document.getElementById("batchExpiryDate")?.value || "";
        const qty = roundMoney(parseFloat(document.getElementById("batchQty")?.value) || 0);
        const purchasePrice = roundMoney(parseFloat(document.getElementById("batchCostPrice")?.value) || 0);
        const notes = (document.getElementById("batchNotes")?.value || "").trim();
        if (!productId || !batchNo || !expiryDate) return;

        const prod = await dbGet("products", productId);
        const nowIso = new Date().toISOString();
        const record = {
          id: existing ? existing.id : ("BCH-" + Date.now().toString().slice(-6) + "-" + Math.floor(Math.random() * 90 + 10)),
          productId,
          productName: prod?.name || existing?.productName || "Product",
          unit: prod?.unit || existing?.unit || "pcs",
          batchNo,
          expiryDate,
          qty: Math.max(0, qty),
          purchasePrice,
          notes,
          createdAt: existing ? (existing.createdAt || nowIso) : nowIso,
          updatedAt: nowIso
        };
        await dbPut("batches", record);
        await this.syncProductEarliestExpiryFromBatches(productId);

        this.closeModal();
        showToast(existing
          ? (isBn ? `📦 ব্যাচ '${batchNo}' আপডেট হয়েছে!` : `📦 Batch '${batchNo}' updated!`)
          : (isBn ? `📦 নতুন ব্যাচ লট '${batchNo}' যোগ হয়েছে (FEFO সক্রিয়)!` : `📦 Batch lot '${batchNo}' saved (FEFO active)!`), "success");
        if (typeof renderExpiryManagement === "function" && (this.currentView === "expiry" || this.currentView === "expiry_management")) {
          renderExpiryManagement(document.getElementById("viewContainer"));
        }
      };

      window.App.deleteProductBatch = async function(batchId) {
        const isBn = getIsBn();
        const b = await dbGet("batches", batchId);
        if (!b) return;
        const ok = await App.confirmAction({
          title: isBn ? "ব্যাচ লট মুছে ফেলার নিশ্চয়তা" : "Delete Batch Lot",
          message: isBn ? `আপনি কি "${b.productName}" এর ব্যাচ নং ${b.batchNo} মুছে ফেলতে চান?` : `Delete batch ${b.batchNo} for "${b.productName}"?`,
          confirmText: isBn ? "🗑️ মুছে ফেলুন" : "🗑️ Delete",
          cancelText: isBn ? "বাতিল" : "Cancel",
          danger: true,
          icon: "📦"
        });
        if (!ok) return;
        await dbDelete("batches", batchId);
        await this.syncProductEarliestExpiryFromBatches(b.productId);
        showToast(isBn ? "ব্যাচ লট মুছে ফেলা হয়েছে" : "Batch lot deleted", "info");
        if (typeof renderExpiryManagement === "function") {
          renderExpiryManagement(document.getElementById("viewContainer"));
        }
      };

      window.App.deductProductBatchesFEFO = async function(productId, soldQty) {
        let remaining = parseFloat(soldQty) || 0;
        if (!productId || remaining <= 0) return;
        const allBatches = (await dbGetAll("batches")) || [];
        const activeLots = allBatches
          .filter(b => b && String(b.productId) === String(productId) && (parseFloat(b.qty) || 0) > 0)
          .sort((a, b) => new Date(a.expiryDate || "9999-12-31") - new Date(b.expiryDate || "9999-12-31"));
        if (activeLots.length === 0) return;

        const nowIso = new Date().toISOString();
        for (const lot of activeLots) {
          if (remaining <= 0) break;
          const avail = parseFloat(lot.qty) || 0;
          const take = Math.min(avail, remaining);
          lot.qty = Math.max(0, roundMoney(avail - take));
          lot.updatedAt = nowIso;
          await dbPut("batches", lot);
          remaining = roundMoney(remaining - take);
        }
        await this.syncProductEarliestExpiryFromBatches(productId);
      };

      // --------------------------------------------------------------------------
      // 8. GRANULAR ACTION PERMISSION ENFORCEMENT (RBAC GUARD WRAPPERS)
      // --------------------------------------------------------------------------
      const actionPermGuards = [
        // Quotations & Estimates
        { fn: "openCreateQuotationModal", perm: "quotation.create", bn: "নতুন প্রাইস কোটেশন তৈরি", en: "Create Price Quotation" },
        { fn: "convertQuotationToPosSale", perm: "quotation.edit", bn: "কোটেশন থেকে POS সেল রূপান্তর", en: "Convert Quotation to POS Sale" },
        { fn: "deleteQuotationRecord", perm: "quotation.delete", bn: "প্রাইস কোটেশন ডিলিট", en: "Delete Price Quotation" },

        // Purchase Orders & Smart Reorder
        { fn: "openCreatePurchaseOrderModal", perm: "po.create", bn: "নতুন ক্রয় অর্ডার (PO) তৈরি", en: "Create Purchase Order (PO)" },
        { fn: "receivePurchaseOrderToStock", perm: "po.receive", bn: "PO থেকে স্টকে পণ্য গ্রহণ", en: "Receive PO into Stock" },
        { fn: "deletePurchaseOrderRecord", perm: "po.delete", bn: "ক্রয় অর্ডার (PO) ডিলিট", en: "Delete Purchase Order (PO)" },
        { fn: "saveSmartReorderAsPO", perm: "po.create", bn: "স্মার্ট রি-অর্ডার থেকে PO তৈরি", en: "Convert Reorder to PO" },
        { fn: "convertReorderToPurchase", perm: "po.create", bn: "স্মার্ট রি-অর্ডার থেকে ক্রয় চালান তৈরি", en: "Convert Reorder to Purchase" },

        // Physical Stock Audit, Multi-Batch FEFO & Damage Register
        { fn: "commitPhysicalStockAudit", perm: "stock_audit.reconcile", bn: "ফিজিক্যাল স্টক অডিট ও স্টক সমন্বয়", en: "Commit Physical Stock Audit" },
        { fn: "openAddProductBatchModal", perm: "inventory.batch_manage", bn: "মাল্টি-ব্যাচ লট (FEFO) যোগ ও এডিট", en: "Add/Edit Multi-Batch Lot (FEFO)" },
        { fn: "deleteProductBatch", perm: "inventory.batch_manage", bn: "মাল্টি-ব্যাচ লট ডিলিট", en: "Delete Multi-Batch Lot" },
        { fn: "openCreateDamageVoucherModal", perm: "damage.create", bn: "ড্যামেজ ও নষ্ট পণ্য রাইট-অফ এন্ট্রি", en: "Create Damage Write-Off Voucher" },
        { fn: "openQuickDamageWriteOffPicker", perm: "damage.create", bn: "দ্রুত ড্যামেজ রাইট-অফ এন্ট্রি", en: "Quick Damage Write-Off" },
        { fn: "reverseDamageWriteOff", perm: "damage.delete", bn: "ড্যামেজ রাইট-অফ রিভার্স ও স্টক ফেরত", en: "Reverse Damage Write-Off" },

        // Customer Due Promise Tracker & Daily Follow-up Center
        { fn: "openCustomerPromiseModal", perm: "customer.followup_promise", bn: "কাস্টমার ওয়াদার তারিখ ও কল নোট নির্ধারণ", en: "Set Customer Due Promise Date & Note" },
        { fn: "saveCustomerPromise", perm: "customer.followup_promise", bn: "কাস্টমার ওয়াদা ও তাগাদা নোট সংরক্ষণ", en: "Save Customer Due Promise & Follow-up Note" },
        { fn: "clearCustomerPromise", perm: "customer.followup_promise", bn: "কাস্টমার ওয়াদার তারিখ নিষ্পত্তি/মুছে ফেলা", en: "Clear Customer Due Promise Date" },

        // EMI Ledger
        { fn: "openCreateEmiModal", perm: "emi.create", bn: "নতুন কিস্তি (EMI) প্ল্যান তৈরি", en: "Create EMI Plan" },
        { fn: "openPosEmiConfigModal", perm: "emi.create", bn: "POS কিস্তি (EMI) কনফিগারেশন", en: "Configure POS EMI Plan" },
        { fn: "openCollectEmiInstallmentModal", perm: "emi.collect", bn: "কিস্তির (EMI) টাকা আদায়", en: "Collect EMI Installment" },
        { fn: "openRescheduleEmiModal", perm: "emi.edit", bn: "কিস্তির তারিখ পরিবর্তন (Reschedule)", en: "Reschedule EMI Installment" },
        { fn: "reverseEmiInstallmentPayment", perm: "emi.delete", bn: "কিস্তি জমার এন্ট্রি রিভার্স/বাতিল", en: "Reverse EMI Installment" },

        // Deliveries & Courier Tracking
        { fn: "openAddDeliveryModal", perm: "delivery.create", bn: "নতুন ডেলিভারি অর্ডার তৈরি/এডিট", en: "Create/Edit Delivery Order" },
        { fn: "openPosDeliveryConfigModal", perm: "delivery.create", bn: "POS ডেলিভারি ও কুরিয়ার বুকিং", en: "Configure POS Delivery" },
        { fn: "updateDeliveryStatus", perm: "delivery.update_status", bn: "ডেলিভারি স্ট্যাটাস আপডেট ও COD আদায়", en: "Update Delivery Status" },

        // Warranty & RMA Center
        { fn: "openDirectWarrantyJobModal", perm: "warranty.create", bn: "নতুন ওয়ারেন্টি ও সার্ভিসিং জব কার্ড এন্ট্রি", en: "Register Warranty/Service Job" },
        { fn: "openRegisterWarrantyClaimModal", perm: "warranty.create", bn: "ইনভয়েস ওয়ারেন্টি ক্লেইম রেজিস্টার", en: "Register Invoice Warranty Claim" },
        { fn: "openWarrantyRmaAndFeeModal", perm: "warranty.manage", bn: "ওয়ারেন্টি স্ট্যাটাস, RMA ও সার্ভিস চার্জ আপডেট", en: "Update Warranty RMA & Service Fee" },
        { fn: "updateWarrantyClaimStatus", perm: "warranty.manage", bn: "ওয়ারেন্টি ক্লেইম স্ট্যাটাস পরিবর্তন", en: "Update Warranty Claim Status" },
        { fn: "deleteWarrantyClaim", perm: "warranty.delete", bn: "ওয়ারেন্টি জব কার্ড ডিলিট", en: "Delete Warranty Job" },

        // Bank, MFS Wallets & Account-to-Account Transfer
        { fn: "openAddBankAccountModal", perm: "banking.manage_account", bn: "নতুন ব্যাংক বা ওয়ালেট একাউন্ট তৈরি/এডিট", en: "Add/Edit Bank or Wallet Account" },
        { fn: "saveBankAccount", perm: "banking.manage_account", bn: "ব্যাংক বা ওয়ালেট একাউন্ট সংরক্ষণ", en: "Save Bank or Wallet Account" },
        { fn: "deleteBankAccount", perm: "banking.delete_trx", bn: "ব্যাংক একাউন্ট মুছে ফেলা", en: "Delete Bank Account" },
        { fn: "openBankDepositModal", perm: "banking.deposit", bn: "ব্যাংক বা ওয়ালেটে টাকা জমা (Deposit)", en: "Deposit Funds to Bank/Wallet" },
        { fn: "saveBankDeposit", perm: "banking.deposit", bn: "ব্যাংক জমা সংরক্ষণ", en: "Save Bank Deposit" },
        { fn: "openBankWithdrawModal", perm: "banking.withdraw", bn: "ব্যাংক বা ওয়ালেট হতে টাকা উত্তোলন (Withdraw)", en: "Withdraw Funds from Bank/Wallet" },
        { fn: "saveBankWithdraw", perm: "banking.withdraw", bn: "ব্যাংক উত্তোলন সংরক্ষণ", en: "Save Bank Withdrawal" },
        { fn: "openBankTransferModal", perm: "banking.transfer", bn: "ব্যাংক ও মোবাইল ওয়ালেটের মধ্যে ফান্ড ট্রান্সফার", en: "Account-to-Account / Bank-to-MFS Transfer" },
        { fn: "saveBankTransfer", perm: "banking.transfer", bn: "ব্যাংক ও ওয়ালেট ফান্ড ট্রান্সফার সম্পন্ন করা", en: "Execute Bank-to-MFS Transfer" },
        { fn: "openEditBankTxModal", perm: "banking.edit_trx", bn: "ব্যাংক লেনদেন ও ট্রান্সফার সংশোধন", en: "Edit Bank Transaction" },
        { fn: "saveEditedBankTxModal", perm: "banking.edit_trx", bn: "সংশোধিত ব্যাংক লেনদেন সংরক্ষণ", en: "Save Edited Bank Transaction" },
        { fn: "deleteBankTransaction", perm: "banking.delete_trx", bn: "ব্যাংক লেনদেন বা ট্রান্সফার মুছে ফেলা", en: "Delete Bank Transaction" },

        // Cheque Register (PDC)
        { fn: "openAddChequeModal", perm: "cheque.create", bn: "নতুন চেক (PDC) এন্ট্রি", en: "Add New Cheque (PDC)" },
        { fn: "updateChequeLifecycleStatus", perm: "cheque.clear_bounce", bn: "চেক ক্লিয়ার (Honored) বা বাউন্স (Dishonored) আপডেট", en: "Update Cheque Clearing Status" },
        { fn: "deleteChequeRecord", perm: "cheque.delete", bn: "চেক রেকর্ড ডিলিট", en: "Delete Cheque Record" },

        // Loyalty, Membership & Discount Coupons
        { fn: "openLoyaltyCreditQuickModal", perm: "loyalty.manage_points", bn: "লয়্যালটি পয়েন্ট ও ক্রেডিট লিমিট সেটিংস", en: "Configure Loyalty & Credit Limits" },
        { fn: "saveGlobalLoyaltySettings", perm: "loyalty.manage_points", bn: "লয়্যালটি পয়েন্টের নিয়ম সংরক্ষণ", en: "Save Loyalty Program Rules" },
        { fn: "saveCustomerLoyaltyCreditConfig", perm: "customer.credit_limit_edit", bn: "কাস্টমার ক্রেডিট লিমিট ও পয়েন্ট আপডেট", en: "Update Customer Credit Limit & Points" },
        { fn: "openCreateCouponModal", perm: "coupon.create", bn: "ডিসকাউন্ট কুপন তৈরি ও এডিট", en: "Create/Edit Discount Coupon" },
        { fn: "toggleCouponStatus", perm: "coupon.create", bn: "ডিসকাউন্ট কুপন সক্রিয়/স্থগিত করা", en: "Pause/Activate Discount Coupon" },
        { fn: "deleteCouponRecord", perm: "coupon.delete", bn: "ডিসকাউন্ট কুপন ডিলিট", en: "Delete Discount Coupon" },

        // Fixed Assets & Depreciation
        { fn: "openAddFixedAssetModal", perm: "asset.manage", bn: "নতুন স্থায়ী সম্পদ (Fixed Asset) যোগ", en: "Add Fixed Asset" },
        { fn: "openEditFixedAssetModal", perm: "asset.manage", bn: "স্থায়ী সম্পদ এডিট", en: "Edit Fixed Asset" },
        { fn: "postAssetDepreciationCharge", perm: "asset.manage", bn: "স্থায়ী সম্পদের অবচয় (Depreciation) চার্জ", en: "Post Asset Depreciation Charge" },
        { fn: "openDisposeFixedAssetModal", perm: "asset.dispose", bn: "স্থায়ী সম্পদ বিক্রি বা বাতিল (Disposal)", en: "Dispose / Sell Fixed Asset" },
        { fn: "deleteFixedAsset", perm: "asset.dispose", bn: "স্থায়ী সম্পদ ডিলিট", en: "Delete Fixed Asset" },

        // HR, Staff Payroll, Attendance, Loans & Leaves
        { fn: "openAddOrEditStaffPayrollProfileModal", perm: "hr.manage_roster", bn: "স্টাফ বেতন প্রোফাইল তৈরি/এডিট", en: "Manage Staff Payroll Profile" },
        { fn: "saveStaffPayrollProfile", perm: "hr.manage_roster", bn: "স্টাফ বেতন ও এইচআর প্রোফাইল সংরক্ষণ", en: "Save Staff Payroll Profile" },
        { fn: "markStaffDailyAttendance", perm: "hr.attendance", bn: "স্টাফ দৈনিক হাজিরা এন্ট্রি", en: "Mark Staff Daily Attendance" },
        { fn: "markAllStaffAttendance", perm: "hr.attendance", bn: "সকল স্টাফের একত্রে হাজিরা এন্ট্রি", en: "Bulk Mark Staff Attendance" },
        { fn: "cycleStaffGridAttendance", perm: "hr.attendance", bn: "মান্থলি শিট হাজিরা পরিবর্তন", en: "Update Monthly Grid Attendance" },
        { fn: "saveStaffAttendanceTimeAndOt", perm: "hr.attendance", bn: "স্টাফ ইন/আউট টাইম ও ওভারটাইম সংরক্ষণ", en: "Save Staff Time & Overtime" },
        { fn: "saveSingleStaffDateAttendance", perm: "hr.attendance", bn: "স্টাফ হাজিরা ও ওভারটাইম আপডেট", en: "Update Staff Date Attendance" },
        { fn: "openProcessMonthlySalaryModal", perm: "hr.pay_salary", bn: "মাসিক বেতন শিট প্রসেস ও পরিশোধ", en: "Process Monthly Salary Settlement" },
        { fn: "openPayStaffSalaryModal", perm: "hr.pay_salary", bn: "স্টাফ বেতন / বোনাস প্রদান", en: "Pay Staff Salary / Bonus" },
        { fn: "openBulkPayAllSalaryModal", perm: "hr.pay_salary", bn: "এক ক্লিকে সকল স্টাফের বেতন পরিশোধ", en: "Bulk Pay All Staff Salaries" },
        { fn: "deleteStaffPayrollRecord", perm: "hr.delete_record", bn: "বেতন ভাউচার ডিলিট ও রিভার্স", en: "Delete Salary Voucher" },
        { fn: "openAddStaffLoanModal", perm: "hr.loans", bn: "স্টাফ অগ্রিম ও লোন প্রদান", en: "Issue Staff Loan / Advance" },
        { fn: "collectStaffLoanInstallmentManual", perm: "hr.loans", bn: "স্টাফ লোন কিস্তি আদায়", en: "Collect Staff Loan Installment" },
        { fn: "deleteStaffLoanRecord", perm: "hr.loans", bn: "স্টাফ লোন রেকর্ড ডিলিট", en: "Delete Staff Loan Record" },
        { fn: "openAddStaffLeaveModal", perm: "hr.leaves", bn: "স্টাফ ছুটি অনুমোদন ও এন্ট্রি", en: "Approve / Record Staff Leave" },
        { fn: "deleteStaffLeaveRecord", perm: "hr.leaves", bn: "স্টাফ ছুটির রেকর্ড ডিলিট", en: "Delete Staff Leave Record" },

        // Recycle Bin, Database Backup, Snapshot Vault & Granular Reset
        { fn: "restoreFromRecycleBin", perm: "security.recycle_bin_restore", bn: "রিসাইকেল বিন থেকে ডাটা পুনরুদ্ধার (Restore)", en: "Restore Item from Recycle Bin" },
        { fn: "permanentlyDeleteFromBin", perm: "recycle_bin.empty", bn: "রিসাইকেল বিন থেকে স্থায়ীভাবে ডিলিট", en: "Permanently Delete from Recycle Bin" },
        { fn: "emptyRecycleBin", perm: "recycle_bin.empty", bn: "রিসাইকেল বিন সম্পূর্ণ খালি করা", en: "Empty Recycle Bin" },
        { fn: "openEncryptedBackupModal", perm: "settings.database_backup", bn: "পাসওয়ার্ড এনক্রিপ্টেড ব্যাকআপ ডাউনলোড", en: "Download Encrypted Database Backup" },
        { fn: "executeStudioBackup", perm: "settings.database_backup", bn: "সম্পূর্ণ ডাটাবেজ ব্যাকআপ ডাউনলোড", en: "Download Full Database Backup" },
        { fn: "openModularBackupModal", perm: "settings.database_backup", bn: "মডিউল ভিত্তিক ব্যাকআপ এক্সপোর্ট/ইমপোর্ট", en: "Modular Backup Export/Import" },
        { fn: "openCreateSnapshotModal", perm: "settings.database_backup", bn: "নতুন টাইম-মেশিন স্ন্যাপশট ভল্ট তৈরি", en: "Create Time-Machine Vault Snapshot" },
        { fn: "rollbackToVaultSnapshot", perm: "settings.database_backup", bn: "স্ন্যাপশট ভল্ট থেকে ডাটা রোলব্যাক/রিস্টোর", en: "Rollback to Vault Snapshot" },
        { fn: "deleteVaultSnapshot", perm: "settings.database_backup", bn: "ভল্ট স্ন্যাপশট মুছে ফেলা", en: "Delete Vault Snapshot" },
        { fn: "openGranularResetModal", perm: "settings.database_backup", bn: "নির্বাচিত মডিউল বা ফ্যাক্টরি ডাটা রিসেট", en: "Granular / Selective Data Reset" },

        // VAT, Recurring Bills, Cash Closing, Deliveries & Stock Audit Destructive Actions
        { fn: "deleteVatEntry", perm: "vat.challan_entry", bn: "ভ্যাট ও চালান এন্ট্রি ডিলিট", en: "Delete VAT / Challan Entry" },
        { fn: "toggleRecurringTemplatePause", perm: "recurring.manage", bn: "রিপিটিং বিল স্থগিত/পুনরায় চালু", en: "Pause/Resume Recurring Bill" },
        { fn: "clearAllRecurringTemplates", perm: "recurring.manage", bn: "সকল রিপিটিং বিল টেমপ্লেট মুছে ফেলা", en: "Clear All Recurring Bill Templates" },
        { fn: "deleteCashClosingRecord", perm: "closing.reopen_day", bn: "দৈনিক ক্যাশ ক্লোজিং রেকর্ড ডিলিট ও রি-ওপেন", en: "Delete Cash Closing Record" },
        { fn: "deleteDeliveryOrder", perm: "delivery.delete", bn: "ডেলিভারি / কুরিয়ার অর্ডার ডিলিট", en: "Delete Delivery Order" },
        { fn: "deleteStockAuditRecord", perm: "stock_audit.delete", bn: "ফিজিক্যাল স্টক অডিট রেকর্ড ডিলিট", en: "Delete Stock Audit Record" }
      ];

      actionPermGuards.forEach(({ fn, perm, bn, en }) => {
        const orig = window.App[fn];
        if (typeof orig === "function" && !orig._permWrapped) {
          const wrapped = function(...args) {
            if (window.App.hasPermission && !window.App.hasPermission(perm)) {
              const isBn = getIsBn();
              return window.App.guardAction(perm, isBn ? bn : en, () => orig.apply(window.App, args));
            }
            return orig.apply(window.App, args);
          };
          wrapped._permWrapped = true;
          window.App[fn] = wrapped;
        }
      });

      // Refresh lock indicators once DOM & user state are ready
      setTimeout(() => {
        if (window.App && typeof window.App.updateNavLockIndicators === "function") {
          window.App.updateNavLockIndicators();
        }
      }, 600);
    })();

  // Boot application after all 12 modules and final RBAC permission wrappers are registered
  // Start app when DOM is fully loaded
  document.addEventListener("DOMContentLoaded", () => {
    if (navigator.storage && typeof navigator.storage.persist === "function") {
      navigator.storage.persist().catch(() => {});
    }
    window.App.init(); if (typeof App.initKeyboardShortcuts === "function") App.initKeyboardShortcuts();
  });
