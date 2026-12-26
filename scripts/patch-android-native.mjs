import fs from "fs";
import path from "path";

const androidDir = path.resolve(process.cwd(), "android");
const appMainDir = path.join(androidDir, "app", "src", "main");
const manifestPath = path.join(appMainDir, "AndroidManifest.xml");
const filePathsXmlPath = path.join(appMainDir, "res", "xml", "file_paths.xml");
const mainActivityPath = path.join(
  appMainDir,
  "java",
  "com",
  "tufaful",
  "shopmanagementpro",
  "MainActivity.java"
);

if (!fs.existsSync(manifestPath)) {
  throw new Error(`AndroidManifest.xml not found at ${manifestPath}`);
}

// 1. Patch AndroidManifest.xml (Camera, Cleartext LAN Sync, Legacy Downloads write, FileProvider)
let xml = fs.readFileSync(manifestPath, "utf8");

const ensurePermission = (permLine) => {
  const nameMatch = permLine.match(/android:name="([^"]+)"/);
  if (!nameMatch) return;
  const permName = nameMatch[1];
  if (xml.includes(permName)) return;
  if (xml.includes("android.permission.INTERNET")) {
    xml = xml.replace(
      /(<uses-permission[^>]*android\.permission\.INTERNET[^>]*\/>)/,
      `$1\n    ${permLine}`
    );
  } else {
    xml = xml.replace("</manifest>", `    ${permLine}\n</manifest>`);
  }
};

ensurePermission('<uses-permission android:name="android.permission.CAMERA" />');
ensurePermission(
  '<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />'
);
ensurePermission(
  '<uses-permission android:name="android.permission.BLUETOOTH" android:maxSdkVersion="30" />'
);
ensurePermission(
  '<uses-permission android:name="android.permission.BLUETOOTH_ADMIN" android:maxSdkVersion="30" />'
);
ensurePermission(
  '<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />'
);
ensurePermission(
  '<uses-permission android:name="android.permission.BLUETOOTH_SCAN" android:usesPermissionFlags="neverForLocation" />'
);
if (!xml.includes("android.hardware.usb.host")) {
  xml = xml.replace(
    "</manifest>",
    '    <uses-feature android:name="android.hardware.usb.host" android:required="false" />\n</manifest>'
  );
}

if (!xml.includes('android:usesCleartextTraffic="true"')) {
  xml = xml.replace(
    "<application",
    '<application\n        android:usesCleartextTraffic="true"'
  );
}

if (!xml.includes("androidx.core.content.FileProvider")) {
  const providerBlock = `
        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="\${applicationId}.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/file_paths" />
        </provider>`;
  xml = xml.replace("</application>", `${providerBlock}\n    </application>`);
}

fs.writeFileSync(manifestPath, xml, "utf8");
console.log("[patch-android-native] Updated AndroidManifest.xml");

// 2. Ensure res/xml/file_paths.xml supports cache/shared_exports & files
fs.mkdirSync(path.dirname(filePathsXmlPath), { recursive: true });
let filePathsXml = fs.existsSync(filePathsXmlPath)
  ? fs.readFileSync(filePathsXmlPath, "utf8")
  : '<?xml version="1.0" encoding="utf-8"?>\n<paths xmlns:android="http://schemas.android.com/apk/res/android">\n</paths>\n';

if (!filePathsXml.includes('path="shared_exports/"')) {
  filePathsXml = filePathsXml.replace(
    "</paths>",
    '    <cache-path name="shared_exports" path="shared_exports/" />\n    <files-path name="internal_files" path="." />\n</paths>'
  );
}
fs.writeFileSync(filePathsXmlPath, filePathsXml, "utf8");
console.log("[patch-android-native] Updated res/xml/file_paths.xml");

// 3. Write MainActivity.java with Safe Area Insets, SystemBar Contrast, PrintBridge, and FileBridge
const mainActivityJava = `package com.tufaful.shopmanagementpro;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.PendingIntent;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothSocket;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.hardware.usb.UsbConstants;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbDeviceConnection;
import android.hardware.usb.UsbEndpoint;
import android.hardware.usb.UsbInterface;
import android.hardware.usb.UsbManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Set;
import java.util.UUID;

public class MainActivity extends BridgeActivity {
    private static final String ACTION_USB_PERMISSION = "com.tufaful.shopmanagementpro.USB_PERMISSION";
    private static final int REQ_BT_CONNECT = 4102;
    private static final UUID SPP_UUID = UUID.fromString("00001101-0000-1000-8000-00805f9b34fb");

    private boolean isDarkTheme = false;
    private final Object thermalLock = new Object();
    private BluetoothSocket btSocket = null;
    private OutputStream btOutStream = null;
    private UsbDeviceConnection usbConnection = null;
    private UsbInterface usbClaimedInterface = null;
    private UsbEndpoint usbOutEndpoint = null;
    private String activeThermalType = "";
    private String activeThermalName = "";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, false);

        final View rootContent = findViewById(android.R.id.content);
        if (rootContent != null) {
            ViewCompat.setOnApplyWindowInsetsListener(rootContent, (v, windowInsets) -> {
                Insets sysBars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                );
                Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
                int bottomInset = Math.max(sysBars.bottom, ime.bottom);
                v.setPadding(sysBars.left, sysBars.top, sysBars.right, bottomInset);
                return WindowInsetsCompat.CONSUMED;
            });
        }

        applySystemBarAppearance(false);

        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.addJavascriptInterface(new SystemBridge(), "AndroidSystemBridge");
            webView.addJavascriptInterface(new PrintBridge(webView), "AndroidPrintBridge");
            webView.addJavascriptInterface(new FileBridge(), "AndroidFileBridge");
            webView.addJavascriptInterface(new ThermalBridge(), "AndroidThermalBridge");
        }
    }

    @Override
    public void onDestroy() {
        closeThermalConnections();
        super.onDestroy();
    }

    private void closeThermalConnections() {
        synchronized (thermalLock) {
            try {
                if (btOutStream != null) btOutStream.close();
            } catch (Exception ignored) {}
            try {
                if (btSocket != null) btSocket.close();
            } catch (Exception ignored) {}
            try {
                if (usbConnection != null && usbClaimedInterface != null) {
                    usbConnection.releaseInterface(usbClaimedInterface);
                }
            } catch (Exception ignored) {}
            try {
                if (usbConnection != null) usbConnection.close();
            } catch (Exception ignored) {}
            btOutStream = null;
            btSocket = null;
            usbConnection = null;
            usbClaimedInterface = null;
            usbOutEndpoint = null;
            activeThermalType = "";
            activeThermalName = "";
        }
    }

    private boolean hasBluetoothConnectPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            return ContextCompat.checkSelfPermission(this, Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED;
        }
        return true;
    }

    private BluetoothAdapter getBluetoothAdapterSafe() {
        try {
            BluetoothManager mgr = (BluetoothManager) getSystemService(Context.BLUETOOTH_SERVICE);
            return mgr != null ? mgr.getAdapter() : BluetoothAdapter.getDefaultAdapter();
        } catch (Exception ignored) {
            return null;
        }
    }

    @SuppressWarnings("deprecation")
    private void applySystemBarAppearance(boolean dark) {
        this.isDarkTheme = dark;
        Window window = getWindow();
        View decor = window.getDecorView();
        View rootContent = findViewById(android.R.id.content);
        int barBgColor = dark ? Color.parseColor("#111827") : Color.parseColor("#FFFFFF");

        if (rootContent != null) {
            rootContent.setBackgroundColor(barBgColor);
        }
        decor.setBackgroundColor(barBgColor);

        if (Build.VERSION.SDK_INT < 35) {
            window.setStatusBarColor(barBgColor);
            window.setNavigationBarColor(barBgColor);
        }

        WindowInsetsControllerCompat controller = new WindowInsetsControllerCompat(window, decor);
        controller.setAppearanceLightStatusBars(!dark);
        controller.setAppearanceLightNavigationBars(!dark);
    }

    private class SystemBridge {
        @JavascriptInterface
        public void setTheme(final String theme) {
            final boolean dark = "dark".equalsIgnoreCase(theme);
            runOnUiThread(() -> applySystemBarAppearance(dark));
        }

        @JavascriptInterface
        public String getPlatformInfo() {
            return "{\\"platform\\":\\"android\\",\\"sdkInt\\":" + Build.VERSION.SDK_INT + "}";
        }
    }

    private class PrintBridge {
        private final WebView webView;

        PrintBridge(WebView webView) {
            this.webView = webView;
        }

        @JavascriptInterface
        public void printCurrentPage(final String jobName, final String format, final String orientation) {
            runOnUiThread(() -> {
                try {
                    PrintManager printManager = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                    if (printManager == null) {
                        Toast.makeText(MainActivity.this, "Print service unavailable", Toast.LENGTH_SHORT).show();
                        return;
                    }
                    String safeTitle = (jobName == null || jobName.trim().isEmpty())
                        ? "Shop Management Pro Document"
                        : jobName.trim();
                    PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter(safeTitle);
                    PrintAttributes.Builder builder = new PrintAttributes.Builder();
                    String fmt = format == null ? "" : format.toLowerCase();
                    boolean isLand = "landscape".equalsIgnoreCase(orientation);
                    if ("a5".equals(fmt)) {
                        builder.setMediaSize(isLand ? PrintAttributes.MediaSize.ISO_A5.asLandscape() : PrintAttributes.MediaSize.ISO_A5);
                    } else if ("legal".equals(fmt)) {
                        builder.setMediaSize(isLand ? PrintAttributes.MediaSize.NA_LEGAL.asLandscape() : PrintAttributes.MediaSize.NA_LEGAL);
                    } else {
                        builder.setMediaSize(isLand ? PrintAttributes.MediaSize.ISO_A4.asLandscape() : PrintAttributes.MediaSize.ISO_A4);
                    }
                    printManager.print(safeTitle, adapter, builder.build());
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Print failed: " + e.getMessage(), Toast.LENGTH_LONG).show();
                }
            });
        }
    }

    private class FileBridge {
        @JavascriptInterface
        public String saveAndShareFile(String base64Data, String fileName, String mimeType, String shareTitle, boolean autoShare) {
            JSONObject result = new JSONObject();
            try {
                if (base64Data == null) {
                    throw new IllegalArgumentException("Empty file data");
                }
                byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);
                String cleanName = (fileName == null || fileName.trim().isEmpty())
                    ? ("export_" + System.currentTimeMillis() + ".dat")
                    : fileName.replaceAll("[\\\\\\\\/:*?\\"<>|]", "_").trim();
                String resolvedMime = (mimeType == null || mimeType.trim().isEmpty())
                    ? "application/octet-stream"
                    : mimeType.split(";")[0].trim();

                String savedLocation = "";
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    try {
                        ContentResolver resolver = getContentResolver();
                        ContentValues values = new ContentValues();
                        values.put(MediaStore.MediaColumns.DISPLAY_NAME, cleanName);
                        values.put(MediaStore.MediaColumns.MIME_TYPE, resolvedMime);
                        values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/ShopManagementPro");
                        values.put(MediaStore.Downloads.IS_PENDING, 1);

                        Uri collection = MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
                        Uri publicUri = resolver.insert(collection, values);
                        if (publicUri != null) {
                            try (OutputStream os = resolver.openOutputStream(publicUri)) {
                                if (os != null) {
                                    os.write(bytes);
                                }
                            }
                            values.clear();
                            values.put(MediaStore.Downloads.IS_PENDING, 0);
                            resolver.update(publicUri, values, null, null);
                            savedLocation = "Downloads/ShopManagementPro/" + cleanName;
                        }
                    } catch (Exception mediaErr) {
                        savedLocation = "";
                    }
                } else {
                    try {
                        File downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                        File appDir = new File(downloadsDir, "ShopManagementPro");
                        if (!appDir.exists()) appDir.mkdirs();
                        File outFile = new File(appDir, cleanName);
                        try (FileOutputStream fos = new FileOutputStream(outFile)) {
                            fos.write(bytes);
                        }
                        savedLocation = outFile.getAbsolutePath();
                    } catch (Exception legacyErr) {
                        savedLocation = "";
                    }
                }

                File shareDir = new File(getCacheDir(), "shared_exports");
                if (!shareDir.exists()) shareDir.mkdirs();
                File shareFile = new File(shareDir, cleanName);
                try (FileOutputStream fos = new FileOutputStream(shareFile)) {
                    fos.write(bytes);
                }
                Uri shareUri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", shareFile);

                if (autoShare) {
                    final String chooserTitle = (shareTitle == null || shareTitle.trim().isEmpty()) ? cleanName : shareTitle;
                    final String finalMime = resolvedMime;
                    runOnUiThread(() -> {
                        try {
                            Intent shareIntent = new Intent(Intent.ACTION_SEND);
                            shareIntent.setType(finalMime);
                            shareIntent.putExtra(Intent.EXTRA_STREAM, shareUri);
                            shareIntent.putExtra(Intent.EXTRA_SUBJECT, cleanName);
                            shareIntent.setClipData(ClipData.newRawUri("", shareUri));
                            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            Intent chooser = Intent.createChooser(shareIntent, chooserTitle);
                            chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            startActivity(chooser);
                        } catch (Exception ex) {
                            Toast.makeText(MainActivity.this, "Saved: " + cleanName, Toast.LENGTH_LONG).show();
                        }
                    });
                }

                result.put("ok", true);
                result.put("filename", cleanName);
                result.put("savedPath", savedLocation);
                result.put("shared", autoShare);
                return result.toString();
            } catch (Exception e) {
                try {
                    result.put("ok", false);
                    result.put("error", e.getMessage() != null ? e.getMessage() : "File save failed");
                } catch (Exception ignored) {}
                return result.toString();
            }
        }
    }

    private class ThermalBridge {
        @JavascriptInterface
        public boolean isAvailable() {
            return true;
        }

        @JavascriptInterface
        public String getStatus() {
            JSONObject out = new JSONObject();
            synchronized (thermalLock) {
                try {
                    boolean connected = ("android-bt".equals(activeThermalType) && btSocket != null && btSocket.isConnected() && btOutStream != null)
                        || ("android-usb".equals(activeThermalType) && usbConnection != null && usbOutEndpoint != null);
                    out.put("connected", connected);
                    out.put("type", connected ? activeThermalType : "");
                    out.put("name", connected ? activeThermalName : "");
                } catch (Exception ignored) {}
            }
            return out.toString();
        }

        @JavascriptInterface
        @SuppressLint("MissingPermission")
        public String getPairedBluetoothPrinters() {
            JSONObject out = new JSONObject();
            try {
                if (!hasBluetoothConnectPermission()) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        runOnUiThread(() -> ActivityCompat.requestPermissions(
                            MainActivity.this,
                            new String[]{Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.BLUETOOTH_SCAN},
                            REQ_BT_CONNECT
                        ));
                    }
                    out.put("ok", false);
                    out.put("needPermission", true);
                    out.put("devices", new JSONArray());
                    return out.toString();
                }
                BluetoothAdapter adapter = getBluetoothAdapterSafe();
                if (adapter == null || !adapter.isEnabled()) {
                    out.put("ok", false);
                    out.put("error", "Bluetooth is disabled");
                    out.put("devices", new JSONArray());
                    return out.toString();
                }
                JSONArray list = new JSONArray();
                Set<BluetoothDevice> bonded = adapter.getBondedDevices();
                if (bonded != null) {
                    for (BluetoothDevice dev : bonded) {
                        JSONObject item = new JSONObject();
                        item.put("name", dev.getName() != null ? dev.getName() : "Bluetooth Device");
                        item.put("address", dev.getAddress() != null ? dev.getAddress() : "");
                        list.put(item);
                    }
                }
                out.put("ok", true);
                out.put("devices", list);
            } catch (Exception e) {
                try {
                    out.put("ok", false);
                    out.put("error", e.getMessage() != null ? e.getMessage() : "Bluetooth list error");
                    out.put("devices", new JSONArray());
                } catch (Exception ignored) {}
            }
            return out.toString();
        }

        @JavascriptInterface
        @SuppressLint("MissingPermission")
        public String connectBluetooth(final String address) {
            JSONObject out = new JSONObject();
            try {
                if (!hasBluetoothConnectPermission()) {
                    out.put("ok", false);
                    out.put("error", "Bluetooth permission not granted");
                    return out.toString();
                }
                if (address == null || address.trim().isEmpty()) {
                    out.put("ok", false);
                    out.put("error", "Invalid Bluetooth address");
                    return out.toString();
                }
                BluetoothAdapter adapter = getBluetoothAdapterSafe();
                if (adapter == null || !adapter.isEnabled()) {
                    out.put("ok", false);
                    out.put("error", "Bluetooth is disabled");
                    return out.toString();
                }
                closeThermalConnections();
                BluetoothDevice device = adapter.getRemoteDevice(address.trim());
                try { adapter.cancelDiscovery(); } catch (Exception ignored) {}
                BluetoothSocket sock = device.createRfcommSocketToServiceRecord(SPP_UUID);
                sock.connect();
                OutputStream os = sock.getOutputStream();
                synchronized (thermalLock) {
                    btSocket = sock;
                    btOutStream = os;
                    activeThermalType = "android-bt";
                    activeThermalName = device.getName() != null ? device.getName() : address.trim();
                }
                out.put("ok", true);
                out.put("name", activeThermalName);
            } catch (Exception e) {
                closeThermalConnections();
                try {
                    out.put("ok", false);
                    out.put("error", e.getMessage() != null ? e.getMessage() : "Bluetooth connection failed");
                } catch (Exception ignored) {}
            }
            return out.toString();
        }

        @JavascriptInterface
        public String getUsbPrinters() {
            JSONObject out = new JSONObject();
            JSONArray list = new JSONArray();
            try {
                UsbManager usbManager = (UsbManager) getSystemService(Context.USB_SERVICE);
                if (usbManager != null) {
                    HashMap<String, UsbDevice> deviceMap = usbManager.getDeviceList();
                    for (UsbDevice dev : deviceMap.values()) {
                        boolean hasBulkOut = false;
                        for (int i = 0; i < dev.getInterfaceCount(); i++) {
                            UsbInterface iface = dev.getInterface(i);
                            int cls = iface.getInterfaceClass();
                            if (cls == UsbConstants.USB_CLASS_MASS_STORAGE || cls == UsbConstants.USB_CLASS_HUB || cls == UsbConstants.USB_CLASS_HID) {
                                continue;
                            }
                            for (int j = 0; j < iface.getEndpointCount(); j++) {
                                UsbEndpoint ep = iface.getEndpoint(j);
                                if (ep.getType() == UsbConstants.USB_ENDPOINT_XFER_BULK && ep.getDirection() == UsbConstants.USB_DIR_OUT) {
                                    hasBulkOut = true;
                                    break;
                                }
                            }
                            if (hasBulkOut) break;
                        }
                        if (hasBulkOut) {
                            JSONObject item = new JSONObject();
                            item.put("deviceName", dev.getDeviceName());
                            item.put("vendorId", dev.getVendorId());
                            item.put("productId", dev.getProductId());
                            String pName = dev.getProductName();
                            item.put("productName", (pName != null && !pName.trim().isEmpty()) ? pName : ("USB Printer " + dev.getVendorId() + ":" + dev.getProductId()));
                            list.put(item);
                        }
                    }
                }
                out.put("ok", true);
                out.put("devices", list);
            } catch (Exception e) {
                try {
                    out.put("ok", false);
                    out.put("error", e.getMessage() != null ? e.getMessage() : "USB scan failed");
                    out.put("devices", list);
                } catch (Exception ignored) {}
            }
            return out.toString();
        }

        @JavascriptInterface
        public String connectUsb(int vendorId, int productId) {
            JSONObject out = new JSONObject();
            try {
                UsbManager usbManager = (UsbManager) getSystemService(Context.USB_SERVICE);
                if (usbManager == null) {
                    out.put("ok", false);
                    out.put("error", "USB service unavailable");
                    return out.toString();
                }
                UsbDevice target = null;
                for (UsbDevice dev : usbManager.getDeviceList().values()) {
                    if (dev.getVendorId() == vendorId && dev.getProductId() == productId) {
                        target = dev;
                        break;
                    }
                }
                if (target == null) {
                    out.put("ok", false);
                    out.put("error", "USB printer not found");
                    return out.toString();
                }
                if (!usbManager.hasPermission(target)) {
                    Intent permIntent = new Intent(ACTION_USB_PERMISSION);
                    permIntent.setPackage(getPackageName());
                    int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ? PendingIntent.FLAG_MUTABLE : 0;
                    PendingIntent pi = PendingIntent.getBroadcast(MainActivity.this, 0, permIntent, flags);
                    usbManager.requestPermission(target, pi);
                    out.put("ok", false);
                    out.put("permissionRequested", true);
                    return out.toString();
                }
                UsbInterface foundIface = null;
                UsbEndpoint foundEp = null;
                for (int i = 0; i < target.getInterfaceCount(); i++) {
                    UsbInterface iface = target.getInterface(i);
                    for (int j = 0; j < iface.getEndpointCount(); j++) {
                        UsbEndpoint ep = iface.getEndpoint(j);
                        if (ep.getType() == UsbConstants.USB_ENDPOINT_XFER_BULK && ep.getDirection() == UsbConstants.USB_DIR_OUT) {
                            foundIface = iface;
                            foundEp = ep;
                            break;
                        }
                    }
                    if (foundEp != null) break;
                }
                if (foundIface == null || foundEp == null) {
                    out.put("ok", false);
                    out.put("error", "No USB bulk OUT endpoint found");
                    return out.toString();
                }
                closeThermalConnections();
                UsbDeviceConnection conn = usbManager.openDevice(target);
                if (conn == null || !conn.claimInterface(foundIface, true)) {
                    if (conn != null) conn.close();
                    out.put("ok", false);
                    out.put("error", "Failed to open USB interface");
                    return out.toString();
                }
                String pName = target.getProductName();
                synchronized (thermalLock) {
                    usbConnection = conn;
                    usbClaimedInterface = foundIface;
                    usbOutEndpoint = foundEp;
                    activeThermalType = "android-usb";
                    activeThermalName = (pName != null && !pName.trim().isEmpty()) ? pName : "USB Thermal Printer";
                }
                out.put("ok", true);
                out.put("name", activeThermalName);
            } catch (Exception e) {
                closeThermalConnections();
                try {
                    out.put("ok", false);
                    out.put("error", e.getMessage() != null ? e.getMessage() : "USB connection failed");
                } catch (Exception ignored) {}
            }
            return out.toString();
        }

        @JavascriptInterface
        public String writeBase64(String base64Data) {
            JSONObject out = new JSONObject();
            try {
                if (base64Data == null || base64Data.trim().isEmpty()) {
                    out.put("ok", false);
                    out.put("error", "Empty print data");
                    return out.toString();
                }
                byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);
                synchronized (thermalLock) {
                    if ("android-bt".equals(activeThermalType) && btOutStream != null) {
                        int chunk = 512;
                        for (int i = 0; i < bytes.length; i += chunk) {
                            int len = Math.min(chunk, bytes.length - i);
                            btOutStream.write(bytes, i, len);
                            btOutStream.flush();
                        }
                        out.put("ok", true);
                    } else if ("android-usb".equals(activeThermalType) && usbConnection != null && usbOutEndpoint != null) {
                        int chunk = 4096;
                        for (int i = 0; i < bytes.length; i += chunk) {
                            int len = Math.min(chunk, bytes.length - i);
                            byte[] slice = new byte[len];
                            System.arraycopy(bytes, i, slice, 0, len);
                            int sent = usbConnection.bulkTransfer(usbOutEndpoint, slice, len, 5000);
                            if (sent < 0) {
                                throw new Exception("USB bulk transfer failed");
                            }
                        }
                        out.put("ok", true);
                    } else {
                        out.put("ok", false);
                        out.put("error", "No active Android thermal printer");
                    }
                }
            } catch (Exception e) {
                try {
                    out.put("ok", false);
                    out.put("error", e.getMessage() != null ? e.getMessage() : "Printer write failed");
                } catch (Exception ignored) {}
            }
            return out.toString();
        }

        @JavascriptInterface
        public void disconnect() {
            closeThermalConnections();
        }
    }
}
`;

fs.mkdirSync(path.dirname(mainActivityPath), { recursive: true });
fs.writeFileSync(mainActivityPath, mainActivityJava, "utf8");
console.log("[patch-android-native] Generated MainActivity.java with Safe Area, PrintBridge, FileBridge & ThermalBridge");
