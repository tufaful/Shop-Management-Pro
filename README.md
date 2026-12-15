# Shop Management Pro 🛍️

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Netlify-00C7B7?style=for-the-badge&logo=netlify)](https://shopmanagementpro.netlify.app/)
[![GitHub Profile](https://img.shields.io/badge/Developer-Tufaful%20Ambia-blue?style=for-the-badge&logo=github)](https://github.com/tufaful)
[![Repository](https://img.shields.io/badge/GitHub-shop--management--pro-181717?style=for-the-badge&logo=github)](https://github.com/tufaful/shop-management-pro)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg?style=for-the-badge)](https://opensource.org/licenses/Apache-2.0)
[![Offline-First](https://img.shields.io/badge/Offline--First-100%25-brightgreen?style=for-the-badge)](#-technical-stack--architecture)
[![Bilingual](https://img.shields.io/badge/Bilingual-English%20%7C%20Bengali-orange?style=for-the-badge)](#-technical-stack--architecture)

---

## 🌐 Live Web App

Experience the full-featured, offline-ready application directly in your browser:  
👉 **[https://shopmanagementpro.netlify.app/](https://shopmanagementpro.netlify.app/)**

---

## 📖 Introduction & Executive Overview

**Shop Management Pro** is a modern, enterprise-grade business management suite, Point of Sale (POS), and retail ERP engineered specifically for fast-paced retail counters, commercial trading houses, and growing enterprises.

Unlike conventional cloud-based point-of-sale software that charges recurring monthly subscriptions, requires constant high-speed internet connectivity, and stores sensitive customer and sales records on third-party servers, **Shop Management Pro runs 100% offline and locally inside your web browser**. Delivered as a **standalone, zero-dependency single-file web application (`index.html`)**, you can launch it instantly by double-clicking the file on any desktop, laptop, tablet, or smartphone.

### 🌟 Why Choose Shop Management Pro?

1. **Complete Data Sovereignty & 100% Privacy:**
   All your business records—sales history, purchase costs, profit margins, customer credit ledgers, and employee payroll—remain strictly inside your device’s local browser database (IndexedDB). No data is ever transmitted to external servers.

2. **Zero Recurring Fees or Subscriptions:**
   Own your software outright with zero ongoing licensing fees, no per-transaction charges, and no user limits.

3. **Lightning-Fast Counter Performance:**
   Engineered with in-memory store caching and tokenized search indexing, product lookups, barcode scans, and view switches execute in less than a millisecond with zero lag or buffering.

4. **Resilient Offline Architecture:**
   Operates seamlessly during internet outages, network blackouts, or remote counter setups. Never miss a customer checkout due to a server failure.

5. **Built-in Bilingual Support:**
   Full native support for both **English 🇬🇧** and **Bengali (বাংলা) 🇧🇩** with one-click real-time language toggling.

### 🎯 Who is it Built For?

Shop Management Pro is designed to handle the daily operations of diverse business formats:

- **Supermarkets & Grocery Stores:** High-speed barcode scanning, batch expiry tracking, and instant weigh-scale pricing.
- **Pharmacies & Healthcare Retail:** Drug batch numbers, near-expiry alerts, and supplier procurement tracking.
- **Fashion & Apparel Boutiques:** Multi-unit inventory, barcode sticker printing, customer loyalty points, and combo packs.
- **Electronics & Hardware Stores:** Serialized warranty claim tracking, repair center stages, and EMI installment billing.
- **Wholesale & Distribution Traders:** Multi-account banking (Bank/Cash/MFS), customer credit ledgers, and delivery partner COD reconciliation.

---

## 📑 Table of Contents

- [🌐 Live Web App](#-live-web-app)
- [📖 Introduction & Executive Overview](#-introduction--executive-overview)
- [🚀 Quick Links](#-quick-links)
- [📸 Application Screenshots](#-application-screenshots)
- [✨ Core Enterprise Highlights](#-core-enterprise-highlights)
  - [🛒 Point of Sale (POS) & Billing](#-point-of-sale-pos--billing)
  - [📊 Enterprise Reports Hub (12 Sub-Tabs)](#-enterprise-reports-hub-12-sub-tabs)
  - [📦 Advanced Inventory, Batches & Expiry](#-advanced-inventory-batches--expiry)
  - [🚚 Courier Partners & COD Reconciliation](#-courier-partners--cod-reconciliation)
  - [🏦 Multi-Account Financial Ledger (Bank, Cash & MFS)](#-multi-account-financial-ledger-bank-cash--mfs)
  - [👔 HR, Staff Payroll & Leave Register](#-hr-staff-payroll--leave-register)
  - [🛡️ Warranty Claims & Repair Center](#️-warranty-claims--repair-center)
  - [🎁 Combo Product Bundles & Loyalty Points](#-combo-product-bundles--loyalty-points)
  - [⚠️ Damage & Inventory Loss Write-Offs](#️-damage--inventory-loss-write-offs)
  - [🏢 Fixed Assets & Net Book Valuation](#-fixed-assets--net-book-valuation)
  - [🏛️ Govt Sales Tax & VAT Ledger](#️-govt-sales-tax--vat-ledger)
  - [🔒 Security, Master PIN & Encrypted Vault](#-security-master-pin--encrypted-vault)
- [📋 Complete Module Directory (35+ Modules)](#-complete-module-directory-35-modules)
- [📁 Repository Structure](#-repository-structure)
- [🛠 Technical Stack & Architecture](#-technical-stack--architecture)
- [🖨️ Multi-Format Thermal & Invoice Print Engine](#️-multi-format-thermal--invoice-print-engine)
- [📥 Installation & Deployment](#-installation--deployment)
  - [🌟 Priority 1: Commercial Database & SaaS Architecture Guide](#-priority-1-commercial-database--saas-architecture-guide-multi-user--enterprise)
  - [📱 Priority 2: Pre-Built Android APK](#-priority-2-pre-built-android-apk-ready-for-instant-installation)
  - [💻 Priority 3: Browser Usage & Static Web Deployment (For Practice Only)](#-priority-3-browser-usage--static-web-deployment-for-practice-only)
- [🔑 Default Login (If Setup Skipped)](#-default-login-if-setup-skipped)
- [🛠️ Developer Emergency Recovery](#️-developer-emergency-recovery)
- [⌨️ Keyboard Shortcuts Guide](#️-keyboard-shortcuts-guide)
- [🤝 Developer Contact & Support](#-developer-contact--support)
- [🛡 License](#-license)

---

## 🚀 Quick Links

| Resource | URL |
| :--- | :--- |
| **Live Web App** | [https://shopmanagementpro.netlify.app/](https://shopmanagementpro.netlify.app/) |
| **GitHub Repository** | [https://github.com/tufaful/shop-management-pro](https://github.com/tufaful/shop-management-pro) |
| **Database & SaaS Guide** | [docs/suggestion.md](docs/suggestion.md) |
| **Pre-Built Android APK** | [releases/Shop_Management_Pro_v1.0.0.APK](releases/Shop_Management_Pro_v1.0.0.APK) |
| **Developer Recovery Tool** | [tools/developer_recovery.html](tools/developer_recovery.html) |
| **Developer Profile** | [https://github.com/tufaful](https://github.com/tufaful) |
| **Support Email** | [tufaful.inbox@gmail.com](mailto:tufaful.inbox@gmail.com) |
| **WhatsApp Support** | [https://wa.me/tufaful](https://wa.me/tufaful) |

---

## 📸 Application Screenshots

All screenshots below are **live captures directly from Shop Management Pro** populated with realistic retail counter data.

### Executive Dashboard & Live KPIs
![Executive Dashboard](docs/screenshots/03-dashboard.png)

### 🚀 Onboarding & Session Security
| First-Run Setup Wizard | Secure PIN / Password & 2FA Lock Screen |
| :---: | :---: |
| ![First-Run Setup Wizard](docs/screenshots/01-first-run-setup.png) | ![Secure Session Lock Screen](docs/screenshots/02-lock-screen.png) |

### 🛒 Core Point of Sale (POS), Inventory & Procurement
| Point of Sale (POS) Billing Terminal | Products & Inventory Stock Catalog |
| :---: | :---: |
| ![POS Terminal](docs/screenshots/04-pos-terminal.png) | ![Products & Stock](docs/screenshots/05-products-inventory.png) |

| All Challans & Sales Invoices Hub | Purchase & Stock-In Management |
| :---: | :---: |
| ![Sales Invoices Hub](docs/screenshots/06-invoices.png) | ![Purchases Management](docs/screenshots/07-purchases.png) |

### 👥 Customers, Suppliers & Due Collections
| Customer Directory & Balances | Customer Due Book & Promise Follow-up |
| :---: | :---: |
| ![Customers Directory](docs/screenshots/08-customers.png) | ![Due Book Ledger](docs/screenshots/09-due-ledger.png) |

| Supplier Directory & Payables | Installment / EMI Ledger & Schedules |
| :---: | :---: |
| ![Suppliers Directory](docs/screenshots/10-suppliers.png) | ![EMI Installments Ledger](docs/screenshots/16-emi-installments.png) |

### 🏦 Multi-Account Finance, Cash Closing & Analytics
| Bank & MFS Accounts (bKash, Nagad, Bank) | Daily Cash Closing & Reconciliation |
| :---: | :---: |
| ![Bank & MFS Accounts](docs/screenshots/11-bank-mfs-ledger.png) | ![Daily Cash Closing](docs/screenshots/12-cash-closing.png) |

| Operating Expenses & Vouchers | Enterprise Reports & P&L Analytics Hub |
| :---: | :---: |
| ![Expenses Tracker](docs/screenshots/13-expenses.png) | ![Enterprise Reports Hub](docs/screenshots/14-reports-hub.png) |

### 🚚 Delivery, HR Payroll, RBAC Security & Settings
| Home Delivery & Courier COD Tracking | Staff Payroll, Attendance & HR Hub |
| :---: | :---: |
| ![Courier & COD Tracking](docs/screenshots/15-deliveries-courier.png) | ![Staff Payroll & HR](docs/screenshots/17-hr-payroll.png) |

| Role-Based Access Control (RBAC) & 2FA | Shop Settings & System Configuration |
| :---: | :---: |
| ![Security RBAC & 2FA](docs/screenshots/18-security-users-2fa.png) | ![Shop Settings](docs/screenshots/19-settings.png) |

---

## ✨ Core Enterprise Highlights

### 🛒 Point of Sale (POS) & Billing
- **Ultra-Fast Checkout:** Instant lookup via hardware barcode scanner, built-in device camera scanner, or fuzzy in-memory search.
- **Dynamic Category Bar:** Filter items by category with visual stock indicators, low-stock warnings, and out-of-stock guards.
- **Cashier Hotkeys:** Keyboard-driven sales workflow (`F2` search, `F4` customer lookup, `F8` checkout modal, `ESC` close).
- **Split Tenders & Flexible Payment:** Accept Cash, Bank Transfer, Mobile Banking (bKash, Nagad, Rocket, Upay), or Partial/Credit Due.
- **Held Carts (Suspended Sales):** Park multiple customer carts with custom timestamps and notes; resume or discard them anytime with one click.
- **Live Customer Combobox Sync:** Automatically calculates customer outstanding balance, overdue alerts, and lifetime purchasing history during checkout.
- **EMI & Installment Configurator:** Configure flexible installment plans for high-value sales with custom down-payments and monthly installments.

### 📊 Enterprise Reports Hub (12 Sub-Tabs)
1. **Overview & Executive P&L:** Real-time Gross Sales Revenue, COGS, Operating Expenses, Net Profit, and Gross Margin %.
2. **Sales Invoices Report:** Filter sales invoices by date range, cashier, payment method, or fulfillment status.
3. **Purchases & Vendor Ledger:** Track procurement invoices, supplier payment histories, and outstanding accounts payable.
4. **Operating Expenses & Other Income:** Log store operational overheads (rent, utilities, packaging) and secondary income streams.
5. **Customer Dues & Receivables:** Track outstanding balances with a 1-click automated WhatsApp payment reminder generator.
6. **Product Performance Analytics:** Analyze sales volume, gross profit per SKU, and stock turnover velocity.
7. **Category & Brand Breakdown:** Comparative revenue and margin performance across product categories and brands.
8. **Courier & COD Analytics:** Monitor shipment volume, delivered parcels, collected COD funds, and courier shipping fees.
9. **Fixed Assets Valuation:** Real-time asset register, initial purchase costs, depreciation schedules, and net book valuations.
10. **Damage & Loss Write-Offs:** Incident logs, damaged inventory write-offs, and total financial losses.
11. **HR, Staff Payroll & Leaves:** Monthly staff base salary allocations, payout vouchers, and employee leave records.
12. **Govt Sales Tax & VAT Ledger:** Sales tax collections, input VAT credits, and official treasury deposit challans.
- **Date Filters & CSV Export:** Filter by predefined ranges (Today, Yesterday, Last 7 Days, This Month, Last Month, This Year, Custom) and export clean CSV reports with 1-click.

### 📦 Advanced Inventory, Batches & Expiry
- **Multi-Unit SKU Management:** Track products with customized measurement units (Pcs, Kg, Ltr, Box, Pack, Dozen, etc.).
- **Batch Numbers & Expiry Alerts:** Manage inventory batches, track expiry dates, receive near-expiry warning alerts, and enforce low-stock thresholds.
- **Barcode Sticker Print Studio:** Generate and print custom barcode sticky labels in multi-column grid layouts with prices, barcodes, and shop names.
- **Smart Stock Reorder:** Automatically calculates suggested reorder quantities based on historical sales velocity.

### 🚚 Courier Partners & COD Reconciliation
- **Courier Directory:** Pre-configured for major delivery partners (Steadfast, Pathao, RedX, Paperfly, Sundarban, SA Paribahan, etc.).
- **Parcel Shipment Tracking:** Link sales invoices to tracking numbers and parcel delivery states (Pending, In-Transit, Delivered, Returned).
- **COD Fund Reconciliation:** Track Cash-On-Delivery collected funds against pending courier disbursements and return shipping adjustments.

### 🏦 Multi-Account Financial Ledger (Bank, Cash & MFS)
- **Triple-Tender Cash Flow:** Manage Physical Cash Drawer, Commercial Bank Accounts, and Mobile Financial Services (bKash, Nagad, Rocket, Upay).
- **Deposits, Withdrawals & Transfers:** Record inter-account fund transfers, bank deposits, cash withdrawals, and MFS fee deductions.
- **Daily Cash Closing Register:** Record opening balance, actual counted cash, system expected cash, variance, and closing audit remarks.

### 👔 HR, Staff Payroll & Leave Register
- **Employee Directory:** Manage staff profiles, designations, base salaries, contact details, and joining dates.
- **Salary Disbursement Engine:** Process monthly payroll payments with printable salary vouchers and automated cash book entries.
- **Staff Leave Register:** Record casual, sick, and annual leave requests with approval status tracking.

### 🛡️ Warranty Claims & Repair Center
- **Warranty Ticket System:** Log customer warranty claims with serial numbers, issue descriptions, and claim dates.
- **Lifecycle Tracking:** Track repair stages (Received, Under Inspection, Sent to Vendor, Repaired, Replaced, Delivered).
- **Automated Customer Alerts:** Generate SMS and WhatsApp notification templates for warranty claim status updates.

### 🎁 Combo Product Bundles & Loyalty Points
- **Combo Product Kits:** Create bundled product packages (e.g., Grocery Combo, Gift Pack) that automatically deduct individual component inventory upon sale.
- **Customer Loyalty Points:** Award reward points based on purchase amounts, track balances, and redeem points for instant discounts during checkout.

### ⚠️ Damage & Inventory Loss Write-Offs
- **Inventory Write-Off Log:** Record broken, expired, or spoiled merchandise with reason codes and cost assessments.
- **Automated Stock Deduction:** Instantly deducts damaged quantities from live stock while recording net financial losses in the P&L statement.

### 🏢 Fixed Assets & Net Book Valuation
- **Asset Registration:** Record store machinery, computers, barcode scanners, POS hardware, electricals, and furniture.
- **Depreciation Schedules:** Track initial acquisition costs, accumulated depreciation, and real-time net book values.

### 🏛️ Govt Sales Tax & VAT Ledger
- **Automated VAT Sync:** Synchronizes invoice sales tax and calculates net tax payable.
- **Treasury Deposit Vouchers:** Log government tax authority treasury deposits with challan numbers and dates.

### 🔒 Security, Master PIN & Encrypted Vault
- **Master PIN Security:** Restrict access to administrative configurations, financial reports, settings, and deletion operations with a master PIN.
- **Financial Lock Date:** Prevent historical transaction tampering, editing, or deletion prior to a set accounting lock date.
- **Triple Backup Vault:**
  1. **Plain JSON Backup:** Human-readable full database backup.
  2. **Encrypted AES-256 Vault:** Password-protected encrypted snapshot for secure offsite archival.
  3. **Modular CSV Exports:** Export individual database tables (Products, Sales, Customers, Expenses) to spreadsheet format.
- **Recycle Bin & Data Recovery:** Soft-delete safeguard allowing easy restoration of accidentally deleted records.

---

## 📋 Complete Module Directory (35+ Modules)

| Category | Included Features & Pages |
| :--- | :--- |
| **Sales & POS** | 🛒 POS Terminal · 🧾 Sales Invoices · ↩️ Sales Returns · 📑 Quotations / Proforma Invoices · 🚚 Delivery Hub · ⏳ Held Carts · 📅 EMI Installments |
| **Inventory & Stock** | 📦 Product Catalog · 📜 Stock History · 🏷️ Barcode Sticky Labels · ⏰ Expiry Alerts · ⚖️ Measurement Units · 📂 Categories & Brands · 📦 Batches & Expiry · 🔄 Smart Reorder |
| **Procurement** | 📥 Purchase Orders & Invoices · 📤 Purchase Returns · 🏢 Supplier Directory · 📑 Supplier Ledgers |
| **Customers & Dues** | 👥 Customer Directory · 📒 Customer Due Ledgers · 💬 1-Click WhatsApp Reminders · 💳 Collection Slips · 🌟 Loyalty Points |
| **Finance & Accounts** | 💵 Cash Book · 🏦 Bank & MFS Accounts (bKash/Nagad/Rocket/Upay) · 📉 Daily Cash Closing · 💸 Overhead Expenses · 💰 Other Income · 🏛️ VAT Ledger · 💼 Capital Account · 🔁 Recurring Payments |
| **Enterprise Ops** | 🚚 Courier & COD Tracking · 🏢 Fixed Assets Valuation · ⚠️ Damage Write-offs · 👔 HR & Payroll · 🏖️ Staff Leaves · 🛡️ Warranty Center · 🎁 Combo Packs |
| **Reports & Analytics** | 📊 12-Subtab Reports Hub · 📈 Profit & Loss Statement · 🏷️ Inventory Valuation · 🔍 Stock Audit & Reconciliation |
| **Security & System** | 🔒 Master PIN Lock · 🔒 Financial Lock Date · ♻️ Recycle Bin · 💾 Encrypted Vault Backup & Restore · ⚙️ Shop Settings & Printer Config |

---

## 📁 Repository Structure

```text
shop-management-pro/
├── index.html                          # Standalone offline-first web application
├── favicon.ico                         # Application icon
├── README.md                           # Project overview, screenshots & deployment guide
├── LICENSE                             # Apache License 2.0
├── .gitignore                          # Git ignore rules
├── .github/
│   └── ISSUE_TEMPLATE/                 # Bug report & feature request templates
├── docs/
│   ├── suggestion.md                   # Commercial Database & SaaS Architecture Guide
│   └── screenshots/                    # 20 live application screenshots
├── releases/
│   └── Shop_Management_Pro_v1.0.0.APK  # Pre-built installable Android APK
└── tools/
    └── developer_recovery.html         # Offline Challenge-Response Emergency Recovery Tool
```

---

## 🛠 Technical Stack & Architecture

- **Runtime Architecture:** Pure Vanilla TypeScript / JavaScript with reactive DOM rendering (Zero external frontend frameworks).
- **Styling Engine:** Responsive utility styling with built-in Dark & Light themes, mobile touch optimization, and fluid viewport scaling.
- **Persistence Layer:** Client-side IndexedDB database engine providing sub-millisecond offline read/write operations with LocalStorage safety fallback.
- **Data Caching & Indexing:** In-memory store cache with write-through mutation sync and tokenized search indexing for instant 0ms barcode and text lookups.
- **Localization Engine:** Native English 🇬🇧 and Bengali (বাংলা) 🇧🇩 translation switcher with real-time UI re-rendering.
- **Distribution Model:** Standalone Single-File Application (`index.html`). No Node.js runtime or backend server required for end users.

---

## 🖨️ Multi-Format Thermal & Invoice Print Engine

Shop Management Pro features a built-in multi-format print engine with live print preview:

- **ESC/POS Thermal Receipts:** Optimized for 80mm and 58mm thermal receipt printers with receipt auto-cutter alignment.
- **Standard Commercial Invoices:** Printable A4 and A5 invoice layouts for formal commercial billing.
- **Barcode Sticker Sheets:** Customizable multi-column printable barcode stickers.
- **Ledger & Closing Reports:** Dedicated print sheets for Customer Ledgers, Supplier Ledgers, Daily Cash Closings, and Bank Statements.

---

## 📥 Installation & Deployment

Shop Management Pro is engineered for zero-friction portability. Depending on your business scale (single counter vs multi-branch enterprise), choose your deployment pathway below:

> ⚠️ **IMPORTANT DATA STORAGE & SECURITY WARNING**  
> If you run this application directly in a standard web browser (Chrome, Safari, Edge) or static hosting without an external database, **all your business records (sales, inventory, customers) are stored locally in your browser's IndexedDB**.  
> * **Risk Notice:** Clearing browser cache, uninstalling the browser, or using "Incognito/Private" mode will permanently erase your data unless you regularly export backups via the encrypted vault!  
> * **💡 Strategic Recommendation:**  
>   * **For Multi-User / Multi-Branch / High Security:** **DO NOT rely solely on local browser storage.** Always follow **Priority 1** below (`docs/suggestion.md`) for robust cloud synchronization or dedicated SQL databases.  
>   * **For Single User / Single Counter:** Follow **Priority 2** below to package the app into a secure Android APK or run as a standalone offline tool.

---

### 🌟 Priority 1: Commercial Database & SaaS Architecture Guide (Multi-User & Enterprise)
> 📘 **Looking to scale, connect an external database, or launch as a commercial SaaS?**  
> Read the exhaustive architectural roadmap covering local database integration, zero-cost Google Drive syncing, and multi-tenant SaaS business models:  
> 🔗 **[`docs/suggestion.md` — Commercial SaaS & Database Integration Guide](docs/suggestion.md)**

* **Key Pathways Detailed:**
  1. *Zero-Cost Google Drive Sync* (`IndexedDB` + Google Drive API for lifetime 100% free multi-device backup).
  2. *Localhost & LAN SQLite* (Node.js Express + SQLite for store Wi-Fi multi-device access).
  3. *Hybrid Enterprise Sync* (`IndexedDB` + Cloud SQL PostgreSQL / Supabase).
  4. *Commercial SaaS Platform* (Multi-Tenant subscription platform).

---

### 📱 Priority 2: Pre-Built Android APK (Ready for Instant Installation)
If you want to use **Shop Management Pro** immediately as a native Android app on your phone, tablet, or touch POS terminal without compiling code:

* **📦 Download Pre-Built APK:**  
  Download the official pre-built APK directly from the `releases/` folder:  
  👉 **[`releases/Shop_Management_Pro_v1.0.0.APK`](releases/Shop_Management_Pro_v1.0.0.APK)**

* **📲 How to Install:**
  1. Download `Shop_Management_Pro_v1.0.0.APK` to your Android device or POS terminal.
  2. Tap the downloaded file to install (allow "Install from Unknown Sources" if prompted by Android security).
  3. Launch **Shop Management Pro** and enjoy 100% offline, lightning-fast retail POS operations!

*(Developer Note: If you prefer to wrap `index.html` yourself or build from source using Capacitor or [WebToApp](https://github.com/shiaho777/web-to-app) builders, you can find the source code in this repository).*

---

### 💻 Priority 3: Browser Usage & Static Web Deployment (For Practice Only)
You can run **Shop Management Pro** instantly in any web browser or via static web hosting strictly for testing, practice, and personal experimentation.

#### 🚀 Deployment Options (For Practice):
1. **Direct Local File (Offline):** Download or clone `index.html` and double-click to open in any web browser (Chrome, Edge, Firefox, Safari)—ideal for quick practice.
2. **Static Cloud Hosting:** Host `index.html` on **Netlify**, **Vercel**, or **GitHub Pages** (or use the Live Demo at [https://shopmanagementpro.netlify.app/](https://shopmanagementpro.netlify.app/)) for trial evaluation.
3. **Progressive Web App (PWA):** Open the web app on your phone/desktop browser and select **"Add to Home Screen"** to test standalone app launching.

#### ⚠️ Important Practice Precautions:
* **Browser Data Storage (IndexedDB):** When running via a web browser for practice, all records are stored locally in your browser's temporary IndexedDB storage.
* **Risk of Data Loss:** Clearing browser cache/cookies, uninstalling the browser, or using 'Incognito/Private' mode will permanently erase your practice data.
* **Best Practices:** For actual production or commercial business use, always use **Priority 1 (SaaS/Cloud)** or **Priority 2 (Android APK)** instead of browser practice mode.

---

## 🔑 Default Login (If Setup Skipped)

If you click **Skip** during the First-Run Setup Wizard, the application marks setup as complete, seeds two default local user accounts, and opens the Lock Screen.

| Account / Display Name | Username | Default Password | Role & Access |
| :--- | :--- | :--- | :--- |
| **Owner** | `admin` | `admin` | `owner` — Full System Access |
| **Cashier (Staff)** | `cashier` | `123456` | `cashier` — Counter & POS Access |

### How to Sign In
1. On the **Lock Screen**, select the desired user (**Owner** or **Cashier (Staff)**) from the **Select User** dropdown.
2. Enter the matching default password above (`admin` for Owner, `123456` for Cashier) and click **Unlock & Login**.

> **Security Notice:** Always change the default passwords immediately after your first login from **Settings → Security** or **Security & Users**.

---

## 🛠️ Developer Emergency Recovery

**Shop Management Pro** includes an offline **Challenge-Response Emergency Recovery System** ([`tools/developer_recovery.html`](tools/developer_recovery.html)) designed for situations where a store owner loses **both** their PIN/password and their 2FA Authenticator access (or has 2FA disabled and cannot sign in)—allowing safe account restoration without wiping local IndexedDB business data.

![Developer Recovery Tool](docs/screenshots/20-developer-recovery.png)

### How the Challenge-Response Workflow Works
1. **Generate a Dynamic Challenge Code (Store App):**
   - On the **Lock Screen**, click **Forgot Password?** → **Developer Rescue** (also accessible from **Security & Users** when logged in).
   - The app displays a fresh dynamic **Challenge Code** (e.g., `CHL-XXXX-XXXX`). Copy and send this code to the developer or system administrator.
2. **Compute the Master Rescue Token (`tools/developer_recovery.html`):**
   - Open [`tools/developer_recovery.html`](tools/developer_recovery.html) locally in any browser (runs 100% offline, supports English & Bengali, Light & Dark themes, token verification, and recent token history).
   - Paste the customer's Challenge Code to generate the matching **Master Rescue Token** (`REC-XXXX-XXXX`), then copy or share it via WhatsApp.
3. **Unlock & Reset Password (Store App):**
   - The store owner enters the `REC-XXXX-XXXX` token along with a new password (minimum 4 characters) in the Developer Rescue modal to immediately regain full access while preserving all store data.

### Quick Access Methods (For Administrators & Developers)
- **Direct File:** Open [`tools/developer_recovery.html`](tools/developer_recovery.html) directly from the repository or a private admin folder.
- **Keyboard Shortcut:** Press **`Ctrl + Alt + Shift + D`** inside the app.
- **Hidden Modal Trigger:** Tap the 🛠️ wrench icon **10 times** in the **Developer Emergency Rescue** modal header.

> ⚠️ **Production Deployment Security Warning:** Never deploy `tools/developer_recovery.html` to public customer-facing servers or bundle it inside end-user APK builds. Keep this utility strictly private on the developer's or support administrator's own device.

---

## ⌨️ Keyboard Shortcuts Guide

| Shortcut | Action | Operational Description |
| :--- | :--- | :--- |
| **`F2`** | POS Search | Focus product search box in POS terminal |
| **`F4`** | Customer Lookup | Focus customer selector combobox |
| **`F8`** | Quick Checkout | Trigger POS checkout modal |
| **`Alt + M`** | Navigation Menu | Open feature navigation drawer |
| **`Alt + L`** | Toggle Language | Switch between English 🇬🇧 and Bengali (বাংলা) 🇧🇩 |
| **`Ctrl + Alt + Shift + D`** | Developer Recovery | Open standalone `tools/developer_recovery.html` rescue tool |
| **`ESC`** | Close Modal | Dismiss any active modal dialog or print preview |

---

## 🤝 Developer Contact & Support

- **Developer:** Tufaful Ambia
- **Live Demo:** [https://shopmanagementpro.netlify.app/](https://shopmanagementpro.netlify.app/)
- **GitHub Profile:** [https://github.com/tufaful](https://github.com/tufaful)
- **Repository:** [https://github.com/tufaful/shop-management-pro](https://github.com/tufaful/shop-management-pro)
- **Support Email:** [tufaful.inbox@gmail.com](mailto:tufaful.inbox@gmail.com)
- **WhatsApp Support:** [https://wa.me/tufaful](https://wa.me/tufaful)

---

## 🛡 License

Distributed under the **[Apache License, Version 2.0](LICENSE)**. See [`LICENSE`](LICENSE) for the full license text and patent grant terms.

```text
Copyright 2026 Tufaful Ambia

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
```

Developed with ❤️ by **Tufaful Ambia**.
