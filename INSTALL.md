# Installation & Setup Guide — Shop Management Pro

Welcome to **Shop Management Pro**. You can run the application completely offline on a single device, or host it yourself on a **Server PC** or **VPS** using the built-in **SQLite** database—with **zero subscriptions, zero external cloud services, and zero separate database software**.

---

## Quick Mode Comparison

Choose the setup that best matches your store:

| Setup Option | Best For | Requirements | Data Storage | Guide |
| :--- | :--- | :--- | :--- | :--- |
| **1. Single-PC Quick Start** | 1 computer, zero installation | Any modern browser | Local Browser (`IndexedDB`) | [Go to Section 1](#1-single-pc-quick-start-offline-browser) |
| **2. Android Mobile App (APK)** | Phone/tablet POS (offline or synced) | Android phone / POS device | On-device `IndexedDB` (or linked `SQLite`) | [Go to Section 2](#2-android-mobile-app-apk-installation) |
| **3. Shop LAN Multi-Device** | Multiple counter PCs + mobiles on shop Wi-Fi | **Server PC** with Node.js 22.5+ | **Server PC** (`SQLite` file) | [Go to Section 3](#3-shop-lan-multi-device-setup-server-pc--counters--mobiles) |
| **4. VPS / Website (HTTPS)** | Multi-branch or remote access anywhere | Linux VPS + domain name | **Your VPS** (`SQLite` file) | [Go to Section 4](#4-vps--live-website-hosting-https) |

---

## 1. Single-PC Quick Start (Offline Browser)

Ideal if you run a single counter and want to start immediately without installing Node.js or a server:

1. Download [`index.html`](index.html) and [`favicon.ico`](favicon.ico) from **[https://github.com/tufaful/Shop-Management-Pro](https://github.com/tufaful/Shop-Management-Pro)**.
2. Put both files in a folder and double-click `index.html` to launch in Chrome, Edge, Firefox, or Safari.
3. Complete the **Setup Wizard** and start billing immediately.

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

## 5. Updating Without Losing Data

Because `data/` and `.env` are excluded from Git, updating from `https://github.com/tufaful/Shop-Management-Pro` leaves your SQLite database completely untouched:

```bash
cd Shop-Management-Pro
git pull origin main
npm install --legacy-peer-deps
npm run build
```
Then restart the server (`NODE_ENV=production npm start` on Server PC, or `pm2 restart shop-management-pro` on VPS), and install the latest APK release on Android devices.

---

## 6. Daily Backup & Security Checklist

- **One-File Server Backup:** Regularly copy `data/shop_management.sqlite` to a USB drive or private cloud backup folder.
- **In-App Encrypted Backups:** Use **Backup & Restore → Encrypted Vault** for password-protected AES-256 backups on offline browsers or phones.
- **Protect Recovery Utilities:** Keep [`tools/developer_recovery.html`](tools/developer_recovery.html) private—never upload it to public web folders.
- **Default Login (if Setup Skipped):** See [README.md → Default Login](README.md#-default-login-if-setup-skipped).
- **Emergency Access Recovery:** See [README.md → Developer Emergency Recovery](README.md#%EF%B8%8F-developer-emergency-recovery).

---

## 7. Quick Troubleshooting

- **Counter PC or APK cannot reach Server PC:** Confirm both devices are on the same Wi-Fi, verify Server PC's IP (`ipconfig` / `hostname -I`), and ensure TCP port `3000` is allowed in the Server PC firewall.
- **`node:sqlite` error when starting server:** Check `node -v` and upgrade to **Node.js v22.5 or newer**.
- **Temporary Wi-Fi outage during billing:** Keep billing normally—offline changes queue safely in IndexedDB and sync to SQLite automatically once the server reconnects.

---

**License:** [GNU General Public License v3.0](LICENSE)
