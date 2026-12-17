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

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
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

import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

public class MainActivity extends BridgeActivity {
    private boolean isDarkTheme = false;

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
}
`;

fs.mkdirSync(path.dirname(mainActivityPath), { recursive: true });
fs.writeFileSync(mainActivityPath, mainActivityJava, "utf8");
console.log("[patch-android-native] Generated MainActivity.java with native Safe Area, PrintBridge & FileBridge");
