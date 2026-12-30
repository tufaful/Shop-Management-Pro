# Installation & Setup Guide — Shop Management Pro

Welcome to **Shop Management Pro**. You can run the application completely offline on a single device, or host it yourself on a **Server PC** or **VPS** using the built-in **SQLite** database—with **zero subscriptions, zero external cloud services, and zero separate database software**.

---

## Quick Mode Comparison

Choose the setup that best matches your store:

| Setup Option | Best For | Requirements | Data Storage | Guide |
| :--- | :--- | :--- | :--- | :--- |
| **1. Single-PC Quick Start** | 1 computer, local offline browser | Modern browser (built app or local static server) | Local Browser (`IndexedDB` + Service Worker) | [Go to Section 1](#1-single-pc-quick-start-offline-browser) |
| **2. Android Mobile App (APK)** | Phone/tablet POS (offline or synced) | Android phone / POS device | On-device `IndexedDB` (or linked `SQLite`) | [Go to Section 2](#2-android-mobile-app-apk-installation) |
| **3. Shop LAN Multi-Device** | Multiple counter PCs + mobiles on shop Wi-Fi | **Server PC** with Node.js 22.5+ | **Server PC** (`SQLite` file) | [Go to Section 3](#3-shop-lan-multi-device-setup-server-pc--counters--mobiles) |
| **4. VPS / Website (HTTPS)** | Multi-branch or remote access anywhere | Linux VPS + domain name | **Your VPS** (`SQLite` file) | [Go to Section 4](#4-vps--live-website-hosting-https) |
| **5. Android Phone Server (Termux, Optional)** | Budget LAN server on a spare Android phone | Android phone + Termux (Node.js 22.5+) | **Host Phone** (`SQLite` file) | [Go to Section 5](#5-android-phone-as-lan-server-termux-optional) |

---

## 1. Single-PC Quick Start (Offline Browser)

Ideal if you run a single counter and want to use offline browser storage (`IndexedDB` + Service Worker cache):

1. Download or clone the repository from **[https://github.com/tufaful/Shop-Management-Pro](https://github.com/tufaful/Shop-Management-Pro)**.
2. Run `npm install --legacy-peer-deps && npm run build`, then serve the generated `dist/` folder with any local static server (or run `npm start` and open `http://localhost:3000`).
3. Note: The app shell is split across `index.html` and `public/` modular assets (`public/css/01..04.css`, `public/js/01..12.js`, `qr-lib.js`, `icon.svg`, `manifest.webmanifest`, and `sw.js`), so opening a lone `index.html` file via `file://` will not load styles, scripts, or the offline Service Worker.
4. The app launches in **English** by default (switch between English and Bengali anytime from the header toggle or `Alt + L`). Complete the **Setup Wizard** (with 1-click **Quick Business Mode Presets**) and start billing—once loaded, the Service Worker keeps the app working offline.

> **Important:** Data stays inside that browser's local **IndexedDB**. Use **Backup & Restore → Encrypted Vault** regularly to save backups outside the browser.

---

## 2. Android Mobile App (APK) Installation

No coding or Android build tools are needed—simply install the pre-built APK provided in the repository.

### Step 1: Download the APK
Open **[https://github.com/tufaful/Shop-Management-Pro/releases](https://github.com/tufaful/Shop-Management-Pro/releases)** and download the latest `.apk` file.

### Step 2: Install on Android
1. Open the downloaded `.apk` file on your Android phone or POS tablet.
2. Allow **"Install unknown apps"** if Android prompts you, then finish installing.

### Step 3: Choose Offline or Synced Mode
- **Standalone Offline Mode (Default):** Open the app, complete the Setup Wizard, and start working immediately. All data is stored safely on your phone (`IndexedDB`).
- **Connected POS Sync Mode (Optional):** To connect the phone to your **Server PC** (Section 3) or **VPS Website** (Section 4), skip onboarding on first open, go to **Settings → Database Storage → Self-Hosted Server URL**, enter your server URL (`http://<Server-PC-IP>:3000` or `https://pos.yourshop.com`), tap **Test & Connect**, then tap **Logout & Lock** and sign in with your shop account.

---

## 3. Shop LAN Multi-Device Setup (Server PC + Counters + Mobiles)

Use this setup when one computer in your shop (**Server PC**) holds the central **SQLite** database and all counter PCs and Android phones share live stock, invoices, and customer balances over shop Wi-Fi.

### Step 1: Install Node.js & Git (On the Server PC Only)
Install **Node.js v22.5+** (includes built-in SQLite) and **Git** on your **Server PC**:

- **Windows (PowerShell / CMD):**
  ```powershell
  winget install OpenJS.NodeJS.LTS
  winget install Git.Git
  ```
  *(Or download manually from [nodejs.org](https://nodejs.org/) and [git-scm.com](https://git-scm.com/), then restart your terminal.)*

- **Ubuntu / Debian Linux:**
  ```bash
  sudo apt update
  sudo apt install -y curl git
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt install -y nodejs
  ```

- **macOS (Homebrew):**
  ```bash
  brew install node@22 git
  ```

Verify the installed versions (`node -v` must be `v22.5.0` or newer):
```bash
node -v && git --version
```

> Make sure the **Server PC**, counter PCs, and Android phones are connected to the **same Wi-Fi / LAN router**. Counter PCs do not need Node.js installed.

### Step 2: Download, Build & Start the Server
On the **Server PC**, open PowerShell/Terminal and run:

```bash
git clone https://github.com/tufaful/Shop-Management-Pro.git
cd Shop-Management-Pro
npm install --legacy-peer-deps
npm run build
```

*(Optional)* Copy `.env.example` to `.env` if you want to customize the database file path (`SQLITE_DB_PATH`, default `./data/shop_management.sqlite`) or set a persistent `SESSION_SECRET`:
```bash
cp .env.example .env
```

Start the server on port `3000`:
- **Windows (PowerShell):**
  ```powershell
  $env:NODE_ENV="production"; npm start
  ```
- **Windows (Command Prompt / CMD):**
  ```cmd
  set NODE_ENV=production && npm start
  ```
- **Linux / macOS:**
  ```bash
  NODE_ENV=production npm start
  ```

When started, the server **automatically creates `data/shop_management.sqlite`** and all database tables.

### Step 3: Check Server PC IP & Open Firewall Port `3000`
1. **Find the Server PC's LAN IP:**
   - **Windows:** Run `ipconfig` in CMD and copy the **IPv4 Address** (e.g., `192.168.1.50`).
   - **Linux / macOS:** Run `hostname -I` or `ifconfig`.
   - *(Tip: Reserve a static IP for your Server PC inside your router settings so it never changes on reboot.)*
2. **Allow TCP Port `3000` in Firewall:**
   - **Windows:** **Windows Defender Firewall → Advanced Settings → Inbound Rules → New Rule → Port → TCP → `3000` → Allow the connection**.
   - **Linux (UFW):** `sudo ufw allow 3000/tcp`

### Step 4: Initialize Store & Staff Accounts (On Server PC)
1. Open a browser on the **Server PC** and visit **`http://localhost:3000`**.
2. The setup wizard opens on **Step 1: Admin & Security** — set the Owner account name, username, and custom password or PIN. (You can then configure store identity, theme, and business type, or click **Skip for now**).
3. After setup, open **Staff & Security** inside the app whenever you need to add separate usernames and PINs/passwords for your cashiers and counter staff.

### Step 5: Connect Counter PCs & Android Mobiles
- **Counter PCs:** Open Chrome or Edge on any counter computer on the same Wi-Fi and visit **`http://192.168.1.50:3000`** *(use your Server PC's IP)*. Select an account on the **Lock Screen** and log in. *(Use the browser's **Install App / Create Shortcut** option to pin it to the desktop.)*
- **Android Mobiles:** Open the installed APK (Section 2), go to **Settings → Database Storage → Self-Hosted Server URL**, enter **`http://192.168.1.50:3000`**, tap **Test & Connect**, then tap **Logout & Lock** and sign in with your shop account.

---

## 4. VPS & Live Website Hosting (HTTPS)

Deploy **Shop Management Pro** on your own Ubuntu/Debian VPS (DigitalOcean, Hetzner, AWS EC2, Contabo, etc.) with a custom domain such as `https://pos.yourshop.com` so branches and mobile devices sync securely over HTTPS.

### Step 1: Install Node.js 22+, Nginx, Certbot & PM2
```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs git nginx certbot python3-certbot-nginx
sudo npm install -g pm2
```

### Step 2: Clone, Configure & Launch with PM2
```bash
git clone https://github.com/tufaful/Shop-Management-Pro.git
cd Shop-Management-Pro
npm install --legacy-peer-deps
npm run build
cp .env.example .env
```

Edit `.env` with your SQLite location, persistent session secret, and domain:
```env
SQLITE_DB_PATH=./data/shop_management.sqlite
SESSION_SECRET=replace_with_a_long_random_64_char_secret
ALLOWED_ORIGINS=https://pos.yourshop.com,https://localhost
```

Start persistently using PM2:
```bash
NODE_ENV=production pm2 start "npm start" --name shop-management-pro
pm2 save
pm2 startup
```

### Step 3: Configure Nginx & Free SSL Certificate
Create `/etc/nginx/sites-available/shop-management-pro`:
```nginx
server {
    listen 80;
    server_name pos.yourshop.com;

    client_max_body_size 25M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable the site and activate HTTPS:
```bash
sudo ln -s /etc/nginx/sites-available/shop-management-pro /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d pos.yourshop.com
```

### Step 4: Connect Web Browsers & Android APKs
- **Web Browsers:** Open `https://pos.yourshop.com` and complete the **First-Run Setup Wizard**.
- **Android APK:** Enter `https://pos.yourshop.com` under **Settings → Database Storage → Self-Hosted Server URL**, tap **Test & Connect**, then unlock with your shop credentials.

---

## 5. Android Phone as LAN Server (Termux, Optional)

If you do not have a dedicated Server PC or VPS, you can run the full **Node.js + SQLite** server on a spare Android smartphone using **Termux** so other counter PCs and Android APKs on the same Wi-Fi or hotspot can sync in real time.

> **Important:** Treat this as an optional budget setup for local shop Wi-Fi (LAN). For 24/7 commercial uptime or remote multi-branch access, use a **Server PC (Section 3)** or **VPS (Section 4)**.

### Step 1: Install Termux (Do Not Use Play Store)
Install Termux from an officially maintained source:
- **[Termux on F-Droid](https://f-droid.org/packages/com.termux/)** *(Recommended)*
- **[Termux GitHub Releases](https://github.com/termux/termux-app/releases)**

*(Avoid the outdated Google Play Store build, as package updates are broken there.)*

### Step 2: Update Packages & Install Prerequisites
Open Termux and run:
```bash
pkg update && pkg upgrade -y
pkg install git nodejs-lts -y
```
*(Optional: add `sqlite` only if you want the CLI tool for manual database inspection or backups.)*

Verify the installed versions — **`node -v` must be `v22.5.0` or newer** because the server uses Node.js's built-in `node:sqlite` module:
```bash
node -v && npm -v && git --version
```

### Step 3: Clone, Install Dependencies & Build
```bash
cd ~
git clone https://github.com/tufaful/Shop-Management-Pro.git
cd ~/Shop-Management-Pro
npm install --legacy-peer-deps
```

If a modern version of `npm` blocks `esbuild` install scripts during installation, review and approve the listed `esbuild` entries, then rebuild:
```bash
npm install-scripts ls
npm install-scripts approve <listed-esbuild-package>
npm rebuild esbuild
```
*(Example entries look like `esbuild@0.25.12` or `esbuild@0.28.2`, depending on your lockfile. Note that approving scripts updates `package.json` locally—see Section 6 before pulling updates.)*

Build the production frontend bundle (`dist/`):
```bash
npm run build
```

### Step 4: Prevent Android From Stopping the Server
1. Open **Android Settings → Apps → Termux → Battery** and set it to **Unrestricted / Don't optimize**.
2. Acquire a wake lock inside Termux before starting the server:
   ```bash
   termux-wake-lock
   ```

### Step 5: Start the Server
```bash
cd ~/Shop-Management-Pro
NODE_ENV=production npm start
```
The server listens on port `3000` (`0.0.0.0:3000`) and automatically creates `data/shop_management.sqlite`.

### Step 6: Connect This Phone & Other Shop Devices
- **On the Host Phone:** Open a browser and visit **`http://localhost:3000`**. Complete the **First-Run Setup Wizard** on first launch.
- **Find the Host Phone's LAN IP:** Check **Android Settings → Wi-Fi → Connected Network → IP address** (e.g., `192.168.1.55`), or run `ifconfig` / `ip addr` in Termux. *(Reserve a static IP on your router if possible so it stays constant.)*
- **On Other Counter PCs / Android APKs (Same Wi-Fi or Hotspot):** Open **`http://192.168.1.55:3000`** in a browser, or link the APK via **Pairing QR** / **Settings → Database Storage → Self-Hosted Server URL**.

### Daily Startup & Shutdown
After initial setup, you do not need to reinstall or rebuild every day:
- **Start:**
  ```bash
  termux-wake-lock
  cd ~/Shop-Management-Pro
  NODE_ENV=production npm start
  ```
- **Stop:** Press **`CTRL + C`** inside Termux (and optionally run `termux-wake-unlock`).

### Operational Reminders
- The host phone must stay powered on and connected to the shop Wi-Fi (or act as the shop hotspot).
- If the host phone is lost, reset, or Termux is uninstalled, local data is lost—back up `data/shop_management.sqlite` regularly and also use **In-App Encrypted Vault** backups.

---

## 6. Updating Without Losing Data

Because `data/` and `.env` are excluded from Git, updating from `https://github.com/tufaful/Shop-Management-Pro` leaves your SQLite database completely untouched:

1. Stop the running server (`CTRL + C`, or `pm2 stop shop-management-pro` on VPS).
2. Check for any local changes first (for example, if `npm install-scripts approve` edited `package.json`):
   ```bash
   cd Shop-Management-Pro
   git status
   ```
   *(If `package.json` was modified only by `allowScripts`, back up or stash your change before pulling, then re-check after updating.)*
3. Pull the latest stable code, update dependencies, and rebuild:
   ```bash
   git fetch origin
   git pull --ff-only origin main
   npm install --legacy-peer-deps
   npm run build
   ```
4. Restart the server (`NODE_ENV=production npm start` on Server PC / Termux, or `pm2 restart shop-management-pro` on VPS), and install the latest APK release on Android devices.

---

## 7. Daily Backup & Security Checklist

- **One-File Server Backup:** Stop the server before manually copying `data/shop_management.sqlite` to a USB drive or private backup folder (or download a live backup from **Settings**).
- **In-App Encrypted Backups:** Use **Backup & Restore → Encrypted Vault** for password-protected AES-256 backups on offline browsers or phones.
- **Production Hardening:** The server applies frame-safe HTTP security headers and route-scoped JSON limits (`1 MB` default, `20 MB` on sync endpoints). Always serve remote/public deployments over HTTPS (Nginx + Certbot) and set a persistent `SESSION_SECRET` in `.env` so sessions survive server restarts.
- **First-Run Setup & Account Security:** See [README.md → First-Run Setup & Account Security](README.md#-first-run-setup--account-security).

---

## 8. Thermal Printer Setup (ESC/POS)

Open **Settings → Invoice & Print → Direct Thermal Printer (ESC/POS)** (or click **Direct ESC/POS** inside any Print Preview) and choose the method matching your device:

| Mode | Where It Works | Notes |
| :--- | :--- | :--- |
| **WebUSB / WebBluetooth (BLE) / WebSerial** | Desktop Chrome / Edge on **`https://`** or **`http://localhost`** | First-time browser permission prompt required. USB, Serial (`9600–115200` baud), and LAN auto-reconnect after reload; BLE requires a click to reconnect. |
| **Wi-Fi / LAN Network Printer (`TCP 9100–9109`)** | **All browsers** (Chrome, Safari, Firefox, mobile) & **HTTP LAN** | Relayed securely through your shop's `server.ts` on the same LAN. Private LAN IPv4 addresses (`192.168.x.x`, `10.x.x.x`, `172.16–31.x.x`) are allowed by default; add extra hosts via `ALLOWED_PRINTER_HOSTS` in `.env`. |
| **Android APK Native (`Bluetooth Classic SPP` / `USB OTG`)** | **Shop Management Pro Android APK** | Pair Bluetooth printers in Android Settings first, then grant **Nearby Devices / Bluetooth** (or **USB** for OTG cables) when prompted. *(Requires an APK built from the latest release.)* |

> **Compatibility Note:** Direct ESC/POS mode works with most 58mm and 80mm receipt printers (Epson, Xprinter receipt series, Rongta, Hoin, Gprinter, Bixolon, POS-58/80, and Star in ESC/POS mode) including Bengali raster text, shop logos, QR codes, auto-cut, and RJ11 cash drawer kick. Label/barcode printers (`TSPL`/`ZPL`/`EPL`) and Windows GDI-only printers should use the standard **Print Preview** dialog.

---

## 9. Quick Troubleshooting

- **Counter PC or APK cannot reach Server PC / Termux phone:** Confirm all devices are on the same Wi-Fi/hotspot, verify the host IP (`ipconfig` / `hostname -I` / Android Wi-Fi settings), and ensure TCP port `3000` is allowed in the Server PC firewall.
- **`node:sqlite` error when starting server:** Check `node -v` and upgrade to **Node.js v22.5 or newer** (Node.js 18 and 20 are not supported).
- **`esbuild` install script blocked or build fails:** Run `npm install-scripts ls`, approve the listed `esbuild` entries, then run `npm rebuild esbuild` and `npm run build`.
- **WebUSB / WebBluetooth / WebSerial shows unavailable on LAN IP:** Browsers block these APIs on non-HTTPS LAN origins (`http://192.168.x.x:3000`). Use **Wi-Fi/LAN Network Printer (`TCP 9100`)**, enable HTTPS, or use the **Android APK**.
- **LAN Network Printer (`TCP 9100`) cannot connect:** Ensure the shop server (`server.ts`) runs on the **same local network** as the printer, verify the printer's static IP and port (`9100–9109`), and run **Test** in the ESC/POS modal.
- **Termux server stops when phone screen locks:** Disable Battery Optimization for Termux in Android Settings and run `termux-wake-lock` before `npm start`.
- **Temporary Wi-Fi outage during billing:** Keep billing normally—offline changes queue safely in IndexedDB and sync to SQLite automatically once the server reconnects.
- **`git pull --ff-only` rejected:** Run `git status` to inspect local edits (such as `package.json` modified by `allowScripts`) and preserve or resolve them before pulling.

---

**License:** [GNU General Public License v3.0](LICENSE)
