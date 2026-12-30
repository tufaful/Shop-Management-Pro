# Shop Management Pro 🛍️

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Netlify-00C7B7?style=for-the-badge&logo=netlify)](https://shopmanagementpro.netlify.app/)
[![GitHub Profile](https://img.shields.io/badge/Developer-Tufaful%20Ambia-blue?style=for-the-badge&logo=github)](https://github.com/tufaful)
[![Repository](https://img.shields.io/badge/GitHub-Shop--Management--Pro-181717?style=for-the-badge&logo=github)](https://github.com/tufaful/Shop-Management-Pro)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg?style=for-the-badge)](https://www.gnu.org/licenses/gpl-3.0)
[![Zero External Cloud](https://img.shields.io/badge/Zero%20External%20Cloud-Self--Hosted%20SQLite-brightgreen?style=for-the-badge)](#-technical-stack--architecture)
[![Bilingual](https://img.shields.io/badge/Bilingual-English%20%7C%20Bengali-orange?style=for-the-badge)](#-technical-stack--architecture)

---

## 📖 Overview

**Shop Management Pro** is an enterprise-grade Point of Sale (POS), inventory, and retail ERP suite built for fast-moving stores, pharmacies, hardware shops, boutiques, and wholesale trading businesses.

Unlike subscription-based cloud POS systems that lock your records on third-party servers, **Shop Management Pro gives you 100% ownership with zero external dependencies**:

- **Zero External Cloud or Monthly Fees:** Never depends on Google, Firebase, external databases, or recurring SaaS licenses.
- **Run Offline or Self-Host Anywhere:** Use offline on a single browser (built app shell + Service Worker) or Android APK (**IndexedDB**), or host on your own **Server PC (Shop LAN)** or **Linux VPS (HTTPS)** using the built-in **SQLite** database for real-time multi-device synchronization.
- **Smart QR Pairing & Direct Server Link:** Instantly link new Android APK installs or counter browsers to your shop server by scanning a **Pairing QR Code** or entering your server address.
- **Live SQLite Telemetry & Database Dashboard:** Monitor database disk size (WAL engine), sync revisions, active records, tombstones, connected clients, and download encrypted server SQLite backups directly from Settings.
- **Uninterrupted Counter Speed:** Sub-millisecond local IndexedDB reads/writes with background outbox sync keep billing instant even when Wi-Fi flickers.
- **Bilingual UI & Thermal Receipts:** Full native support for **English 🇬🇧** (default) and **Bengali (বাংলা) 🇧🇩** with instant switching.

👉 **Live Demo:** **[https://shopmanagementpro.netlify.app/](https://shopmanagementpro.netlify.app/)**  
👉 **Complete Setup Guide:** **[INSTALL.md](INSTALL.md)**

---

## 🚀 Quick Links & Deployment Modes

| Resource | Link |
| :--- | :--- |
| **Step-by-Step Installation & Setup** | [INSTALL.md](INSTALL.md) |
| **Download Android APK (Pre-built)** | [GitHub Releases](https://github.com/tufaful/Shop-Management-Pro/releases) |
| **GitHub Repository** | [https://github.com/tufaful/Shop-Management-Pro](https://github.com/tufaful/Shop-Management-Pro) |
| **Live Web Demo** | [https://shopmanagementpro.netlify.app/](https://shopmanagementpro.netlify.app/) |
| **Support Email & WhatsApp** | [tufaful.inbox@gmail.com](mailto:tufaful.inbox@gmail.com) · [WhatsApp](https://wa.me/tufaful) |

### 🧭 Which Setup Should You Use?

| Deployment Mode | Ideal For | Data Storage | Instructions |
| :--- | :--- | :--- | :--- |
| **1. Single-PC Quick Start** | 1 computer with zero installation | Browser `IndexedDB` | [INSTALL.md → Section 1](INSTALL.md#1-single-pc-quick-start-offline-browser) |
| **2. Android Mobile App (APK)** | Mobile POS with Pairing QR / LAN sync | Device `IndexedDB` (or synced `SQLite`) | [INSTALL.md → Section 2](INSTALL.md#2-android-mobile-app-apk-installation) |
| **3. Shop LAN Multi-Device** | Multiple counter PCs + phones on shop Wi-Fi | **Server PC** local `SQLite` | [INSTALL.md → Section 3](INSTALL.md#3-shop-lan-multi-device-setup-server-pc--counters--mobiles) |
| **4. VPS / Website Domain (HTTPS)** | Multi-branch or remote access via custom URL | **Your VPS** local `SQLite` | [INSTALL.md → Section 4](INSTALL.md#4-vps--live-website-hosting-https) |
| **5. Android Phone Server (Termux)** | Budget LAN server on a spare Android phone | **Host Phone** local `SQLite` | [INSTALL.md → Section 5](INSTALL.md#5-android-phone-as-lan-server-termux-optional) |

---

## 📑 Table of Contents

- [📖 Overview](#-overview)
- [🚀 Quick Links & Deployment Modes](#-quick-links--deployment-modes)
- [🎯 Built for Every Retail Format](#-built-for-every-retail-format)
- [📸 Application Screenshots](#-application-screenshots)
- [✨ Key Enterprise Capabilities](#-key-enterprise-capabilities)
- [📋 Complete Module Directory (35+ Modules)](#-complete-module-directory-35-modules)
- [🖨️ Multi-Format Thermal & Invoice Print Engine](#️-multi-format-thermal--invoice-print-engine)
- [🛠 Technical Stack & Architecture](#-technical-stack--architecture)
- [📁 Repository Structure](#-repository-structure)
- [🔑 First-Run Setup & Account Security](#-first-run-setup--account-security)
- [⌨️ Keyboard Shortcuts Guide](#️-keyboard-shortcuts-guide)
- [🤝 Support & Contact](#-support--contact)
- [🛡 License](#-license)

---

## 🎯 Built for Every Retail Format

- **Supermarkets & Grocery Stores:** Fast barcode scanning, weigh-scale quantities, batch expiry tracking, and quick cash/MFS split tenders.
- **Pharmacies & Healthcare Retail:** Batch numbers, expiry warning alerts, and vendor procurement tracking.
- **Fashion & Apparel Boutiques:** Multi-unit stock, barcode sticky label printing, combo packs, and customer loyalty points.
- **Electronics & Hardware Stores:** Serialized warranty claim tracking, repair lifecycle stages, and EMI installment billing.
- **Wholesale & Distribution:** Bank/Cash/MFS multi-account ledger, customer credit books, and courier COD reconciliation.

---

## 📸 Application Screenshots

All screenshots below are **live captures directly from Shop Management Pro**.

### Executive Dashboard & Live KPIs
![Executive Dashboard](docs/screenshots/03-dashboard.png)

### 🚀 Onboarding & Session Security
| First-Run Setup Wizard (New / Server Connect) | Secure PIN / Password & 2FA Lock Screen |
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

| Role-Based Access Control (RBAC) & 2FA | Shop Settings, QR Pairing & SQLite Telemetry |
| :---: | :---: |
| ![Security RBAC & 2FA](docs/screenshots/18-security-users-2fa.png) | ![Shop Settings](docs/screenshots/19-settings.png) |

---

## ✨ Key Enterprise Capabilities

- **🛒 Point of Sale (POS) & Billing:** USB/Bluetooth/camera barcode scanning, dynamic category bar, split payments (Cash, Bank, bKash, Nagad, Rocket, Upay, Credit Due), held carts, live customer balance tracking, and EMI installment plans.
- **📑 Unified Horizontal Tab Navigation:** High-productivity horizontal tabs across 7 primary management hubs (Settings, Due Ledger, Reports Hub, Categories & Units, Staff & HR Payroll, System Audit Center, and Accounting Center Modal) replacing cumbersome dropdowns while retaining multi-select filter criteria.
- **⚡ 1-Click Business Mode Presets:** Built-in business mode presets (**Simple Shop**, **Electronics & Mobile**, **Wholesale & Distribution**, and **All Features / Full ERP**) with smart recommendations during First-Run Setup (Step 4) and in Settings to keep navigation lean and fast.
- **📊 12-Tab Enterprise Reports Hub:** Executive P&L, sales & purchase ledgers, expense tracking, customer dues with 1-click WhatsApp reminders, product/category analytics, courier COD reconciliation, fixed asset valuation, damage losses, payroll, VAT ledger, and 1-click CSV exports.
- **📦 Inventory, Batches & Expiry:** Multi-unit SKU pricing, batch expiry alerts, barcode sticker print studio, smart stock reorder suggestions, and full stock audit/reconciliation.
- **🏦 Multi-Account Finance & Cash Closing:** Manage cash drawers, commercial banks, mobile banking accounts, inter-account transfers, and daily shift cash closing variance logs.
- **👔 HR, Payroll, Warranty & Operations:** Staff directory, monthly salary vouchers, leave registers, serialized warranty/repair lifecycle tracking, combo bundles, and loyalty points.
- **🔒 Granular Security Scopes & Encrypted Vault:** Owner/Manager/Cashier RBAC permissions, 7 independently toggleable Master PIN scope locks (Settings access, Reports/Valuation, Cash Closing, Invoices/Edits, Deletions/Recycle Bin, Data Export, Backup Restore), permanent protection for critical operations (Data Reset, Clear Logs, Fiscal Closing/Unlock), 2FA TOTP Authenticator, financial lock dates, soft-delete Recycle Bin, and AES-256 encrypted backups.
- **🖥️ Self-Hosted Server & Pairing QR:** Link Android APKs and multi-device counters instantly via Pairing QR codes and monitor live database telemetry from the Settings dashboard.

---

## 📋 Complete Module Directory (43+ Modules)

| Domain | Included Modules |
| :--- | :--- |
| **Sales & POS** | POS Terminal · Sales Invoices · Sales Returns · Quotations / Proforma · Delivery Hub · Held Carts · EMI Installments |
| **Inventory & Stock** | Product Catalog · Stock History · Barcode Label Studio · Expiry Alerts · Measurement Units · Categories & Brands · Batches · Smart Reorder |
| **Procurement** | Purchase Orders & Invoices · Purchase Returns · Supplier Directory · Supplier Ledgers |
| **Customers & Dues** | Customer Directory · Due Book & Promises · 1-Click WhatsApp Reminders · Collection Slips · Loyalty Points |
| **Finance & Accounts** | Cash Book · Bank & MFS Accounts · Daily Cash Closing · Operating Expenses · Other Income · VAT Ledger · Capital Account · Recurring Payments |
| **Enterprise Ops** | Courier & COD Tracking · Fixed Assets Valuation · Damage Write-offs · HR & Payroll · Staff Leaves · Warranty Center · Combo Packs |
| **Reports & Audits** | 12-Tab Reports Hub · Profit & Loss Statement · Inventory Valuation · Stock Audit & Ledger Reconciliation · System Audit Center |
| **Security & System** | Owner/Staff Lock Screen · 2FA TOTP · 7 Granular Master PIN Scope Locks · Financial Lock Date · Recycle Bin · Vault Backup · Pairing QR & Server Dashboard |

---

## 🖨️ Multi-Format Thermal & Invoice Print Engine

- **Unified ESC/POS Direct Thermal Engine (58mm & 80mm):**
  - **Browser Direct (Chrome/Edge on `https://` or `localhost`):** WebUSB, WebBluetooth (BLE), and WebSerial/COM (`9600–115200` baud) with unplug detection and automatic USB/Serial reconnect on page reload.
  - **LAN / Wi-Fi Network Relay (`TCP 9100–9109`):** Authenticated server relay (`/api/printer/network-test` and `/api/printer/network-print`) restricted to private LAN IPv4 subnets (or `ALLOWED_PRINTER_HOSTS`), enabling 1-click ESC/POS printing from Safari, Firefox, mobile browsers, and HTTP LAN origins.
  - **Android APK Native Bridge (`AndroidThermalBridge`):** Built-in Bluetooth Classic (SPP/RFCOMM) and USB OTG printing directly from the Android APK without third-party apps.
  - **Bengali, Logo & QR Raster (`GS v 0`):** Renders crisp 1-bit monochrome Bengali text, shop logos, and QR/barcode graphics alongside auto paper cut (`GS V A`) and RJ11 cash drawer kick (`ESC p`).
- **Standard Commercial Invoices:** A4, A5, and Legal invoice layouts with custom theme colors and watermarks.
- **Labels, Barcode & Non-ESC/POS Printers:** Multi-column barcode sticker sheets, statements, and daily cash closing printouts. Label printers (`TSPL`/`ZPL`/`EPL`) and Windows GDI-only printers are supported via standard browser/system print preview.

---

## 🛠 Technical Stack & Architecture

- **Frontend Core:** Lightweight `index.html` shell with a commercial **Graphite & Deep Teal ERP** design system, unified SVG iconography, formal accounting micro-copy, modular CSS in `public/css/` (`01-core-base.css`, `02-layout-desktop.css`, `03-screen-components.css`, `04-print-thermal.css`), 12 modular JavaScript layers in `public/js/` (`01-core-db-i18n.js` to `12-staff-erp-permissions.js`), `qr-lib.js`, `icon.svg`, static `manifest.webmanifest`, and resilient offline Service Worker `sw.js` (`v25`), plus a Vite-bundled TypeScript sync bridge (`src/sql-sync-client.ts`).
- **Self-Hosted Server & Database:** Express (`server.ts`) powered by **Node.js 22.5+ built-in `node:sqlite`** in **WAL mode**, parameterized prepared statements, role-aware sync sanitization, frame-safe HTTP security headers, route-scoped JSON limits (`1 MB` default, `20 MB` on sync routes), authenticated LAN thermal printer relay (`TCP 9100–9109`, private-LAN validated, `512 KB` max payload), and atomic `BEGIN IMMEDIATE` multi-store commits.
- **Verified Accounting Integrity:** Double-entry General Ledger with symmetric `roundMoney()` precision (half-away-from-zero, non-finite safe), split-payment net-cash change handling that guarantees Debit = Credit balance, and targeted COGS journal reversal on invoice edits.
- **Real-Time WebSocket Sync:** Instant live multi-device synchronization via `/ws/sync` with fallback polling, auto-reconnect, and optional remote update toasts.
- **Zero-Dependency Auth & Session Security:** Server-salted `scrypt` password hashing, timing-safe checks, RFC 6238 2FA TOTP verification, HMAC-SHA256 Bearer session tokens held in client memory, and **SQLite-persisted session revocation and login rate limiting**.
- **Offline-First Resilience:** Local browser **IndexedDB** with write-through caching, **Service Worker app-shell precaching (`public/sw.js` `v25`)**, static Web App Manifest (`public/manifest.webmanifest`), and persistent mutation outbox synchronization for uninterrupted offline operation.
- **Dual-Mode Android APK & Pairing:** Capacitor 7 Android app with native Safe Area, `PrintBridge`, `FileBridge`, and `ThermalBridge` (`Bluetooth Classic SPP` + `USB OTG`), supporting direct server connection via URL or scanned Pairing QR codes.

---

## 📁 Repository Structure

```text
Shop-Management-Pro/
├── index.html                          # Lightweight app shell & boot loader (loads modular public/ assets)
├── server.ts                           # Self-hosted Express server (security headers, auth, WS sync & backup)
├── src/
│   ├── db/sqliteStore.ts               # Built-in Node.js SQLite (WAL) store, RBAC guards & telemetry
│   ├── middleware/selfAuth.ts          # HMAC session verification with SQLite-backed token revocation
│   └── sql-sync-client.ts              # Offline outbox + WebSocket real-time sync client
├── public/                             # Public static assets & modular bundles:
│   ├── css/                            # 4 modular CSS sheets (01-core-base to 04-print-thermal)
│   ├── js/                             # 12 modular JS layers (01-core-db-i18n to 12-staff-erp-permissions)
│   ├── qr-lib.js                       # Compact standalone QR code generator & camera decoder
│   ├── icon.svg                        # Vector application icon
│   ├── manifest.webmanifest            # Offline PWA manifest
│   └── sw.js                           # Offline-first Service Worker cache engine (v25)
├── scripts/
│   └── patch-android-native.mjs        # Android native bridges (Safe Area, PrintBridge, FileBridge & ThermalBridge)
├── package.json & vite.config.ts       # Build scripts & Vite configuration
├── .env.example                        # Server database path, CORS origins & ALLOWED_PRINTER_HOSTS template
├── capacitor.config.json               # Capacitor 7 Android wrapper configuration
├── INSTALL.md                          # Complete setup, LAN, VPS, APK, thermal printer & pairing QR guide
├── SUGGESTIONS.md                      # Improvement & roadmap suggestions summary
├── LICENSE                             # GNU General Public License v3.0 (GPL-3.0)
├── .github/
│   ├── ISSUE_TEMPLATE/                 # Bug report & feature request templates
│   └── workflows/
│       ├── build-apk.yml               # Automated GitHub Actions Android APK workflow
│       └── ci.yml                      # Continuous integration check workflow (`npm ci --legacy-peer-deps`)
└── docs/
    ├── suggestion.md                   # Complete architectural & commercial future roadmap
    └── screenshots/                    # 19 live application screenshots
```

---

## 🔑 First-Run Setup & Account Security

When you launch **Shop Management Pro** for the first time, the **First-Run Setup Wizard** guides you seamlessly through 4 steps:

1. **Step 1 — Admin & Security:** Set Owner name, username (default `admin`), authentication mode (4-digit PIN, 6-digit PIN, or alphanumeric Password), and optional 2FA TOTP setup. Alternatively, choose **Connect to Existing Server** to link instantly to an existing store.
2. **Step 2 — Language & Theme:** Select English / Bengali, Light / Dark mode, and Accent theme (Teal, Blue, Emerald, Purple, etc.) or restore a previous `.JSON` or `.ENC` vault backup file.
3. **Step 3 — Store Identity:** Enter shop name, contact number, address, currency symbol (`৳`, `$`, `₹`, etc.), and logo.
4. **Step 4 — Business Type & 1-Click Business Mode Presets:** Select your business category (Grocery, Mobile/Electronics, Pharmacy, Fashion, Hardware, Cosmetics, General) with automatic pre-loaded categories and units, plus 1-click **Quick Business Mode Presets** (Simple Shop, Electronics, Wholesale, All Features) tailored to your industry.

1. **Create New Store (Offline / Local Setup):** Set your Owner name, username (default `admin`), and password or PIN. The Setup Wizard guides you through language, store identity, and business presets.
2. **Connect to Existing Server (Direct Server Link):** Enter your self-hosted server URL or tap **Scan QR** to scan the **Pairing QR Code** from your main PC. Then sign in on the Lock Screen by typing your username and password/PIN (or 6-digit 2FA OTP).
3. **Lock Screen Server Switch:** Use the **Server Connection** button right on the Lock Screen to switch servers or switch to standalone offline mode anytime before logging in.

> **Security Notice:** All user passwords and PINs are securely salted and hashed via Node.js `scrypt` and client-side PBKDF2/SHA-256. Plaintext credentials are never saved, and public user directory listing is disabled for privacy. If an account forgets its password with 2FA enabled, reset it using a 6-digit Authenticator OTP code. Note that the Android APK keeps local-network HTTP enabled for offline shop Wi-Fi router sync; always use HTTPS (e.g. Nginx + Certbot) for remote or public internet hosting.

---

## ⌨️ Keyboard Shortcuts Guide

| Shortcut | Action | Description |
| :--- | :--- | :--- |
| **`F2`** | POS Search | Focus product search box in POS terminal |
| **`F4`** | Customer Lookup | Focus customer selector combobox |
| **`F8`** | Quick Checkout | Open POS checkout modal |
| **`Alt + M`** | Navigation Menu | Open navigation drawer |
| **`Alt + L`** | Toggle Language | Switch between English 🇬🇧 and Bengali (বাংলা) 🇧🇩 |
| **`ESC`** | Close Modal | Dismiss active dialog or print preview |

---

## 🤝 Support & Contact

- **Developer:** Tufaful Ambia
- **GitHub Repository:** [https://github.com/tufaful/Shop-Management-Pro](https://github.com/tufaful/Shop-Management-Pro)
- **Installation & Setup Guide:** [INSTALL.md](INSTALL.md)
- **Live Demo:** [https://shopmanagementpro.netlify.app/](https://shopmanagementpro.netlify.app/)
- **Support Email:** [tufaful.inbox@gmail.com](mailto:tufaful.inbox@gmail.com)
- **WhatsApp:** [https://wa.me/tufaful](https://wa.me/tufaful)

---

## 🛡 License

Distributed under the **[GNU General Public License v3.0](LICENSE)**. See [`LICENSE`](LICENSE) for full terms.

```text
Shop Management Pro
Copyright (C) 2026 Tufaful Ambia

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.
```

Developed with ❤️ by **Tufaful Ambia**.
