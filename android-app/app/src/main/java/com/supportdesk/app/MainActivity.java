package com.supportdesk.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.Toast;

public class MainActivity extends Activity {

    private static final String PREFS_NAME = "support_desk_prefs";
    private static final String KEY_SERVER_URL = "server_url";
    // Default points to Android Emulator host loopback; users can change to LAN IP (e.g. http://192.168.1.10:8080) or live domain
    private static final String DEFAULT_URL = "http://10.0.2.2:8080";

    private static final int REQ_FILE_CHOOSER = 1001;
    private static final int REQ_CAMERA_PERM = 1002;

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private Uri cameraImageUri;
    private String currentBaseUrl;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        currentBaseUrl = prefs.getString(KEY_SERVER_URL, DEFAULT_URL);

        FrameLayout root = new FrameLayout(this);
        webView = new WebView(this);
        root.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));

        // Subtle floating settings button (top-right corner, semi-transparent) to configure Server URL anytime
        Button serverBtn = new Button(this);
        serverBtn.setText("⚙");
        serverBtn.setTextSize(14f);
        serverBtn.setAlpha(0.65f);
        serverBtn.setPadding(0, 0, 0, 0);
        FrameLayout.LayoutParams btnParams = new FrameLayout.LayoutParams(96, 96);
        btnParams.gravity = Gravity.BOTTOM | Gravity.START;
        btnParams.setMargins(24, 0, 0, 24);
        serverBtn.setOnClickListener(v -> showServerUrlDialog());
        root.addView(serverBtn, btnParams);

        setContentView(root);

        configureWebView();
        loadAppUrl();
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void configureWebView() {
        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(webView, true);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme();
                if ("tel".equalsIgnoreCase(scheme) || "mailto".equalsIgnoreCase(scheme)) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (Exception e) {
                        Toast.makeText(MainActivity.this, "No app found to handle link", Toast.LENGTH_SHORT).show();
                    }
                    return true;
                }
                return false;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    showOfflineScreen();
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M &&
                        checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_CAMERA_PERM);
                }

                openImagePicker();
                return true;
            }
        });
    }

    private void openImagePicker() {
        Intent cameraIntent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
        cameraImageUri = null;
        try {
            ContentValues values = new ContentValues();
            values.put(MediaStore.Images.Media.TITLE, "SupportTicket_" + System.currentTimeMillis());
            values.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            cameraImageUri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
            if (cameraImageUri != null) {
                cameraIntent.putExtra(MediaStore.EXTRA_OUTPUT, cameraImageUri);
            }
        } catch (Exception ignored) {
            cameraImageUri = null;
        }

        Intent galleryIntent = new Intent(Intent.ACTION_GET_CONTENT);
        galleryIntent.addCategory(Intent.CATEGORY_OPENABLE);
        galleryIntent.setType("image/*");

        Intent chooser = Intent.createChooser(galleryIntent, "Select or Capture Photo");
        if (cameraImageUri != null) {
            chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{cameraIntent});
        }
        startActivityForResult(chooser, REQ_FILE_CHOOSER);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE_CHOOSER) {
            if (filePathCallback == null) return;
            Uri[] results = null;
            if (resultCode == RESULT_OK) {
                if (data != null && data.getData() != null) {
                    results = new Uri[]{data.getData()};
                } else if (cameraImageUri != null) {
                    results = new Uri[]{cameraImageUri};
                }
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    private void loadAppUrl() {
        webView.loadUrl(currentBaseUrl);
    }

    private void showOfflineScreen() {
        String safeUrl = currentBaseUrl.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
        String html = "<!DOCTYPE html><html><head><meta name='viewport' content='width=device-width,initial-scale=1'>"
                + "<style>body{font-family:sans-serif;background:#f8fafc;color:#0f172a;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center}"
                + ".card{background:#fff;padding:28px 22px;border-radius:14px;box-shadow:0 4px 16px rgba(0,0,0,.08);max-width:360px;width:100%}"
                + "h2{margin:0 0 8px;font-size:20px}p{color:#64748b;font-size:13.5px;line-height:1.5;margin:0 0 18px}"
                + "button{width:100%;padding:12px;border:none;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;margin-bottom:10px}"
                + ".primary{background:#2563eb;color:#fff}.secondary{background:#e2e8f0;color:#0f172a}</style></head><body>"
                + "<div class='card'><div style='font-size:40px;margin-bottom:8px'>📡</div>"
                + "<h2>Cannot Connect to Server</h2>"
                + "<p>Server URL:<br><strong>" + safeUrl + "</strong><br><br>Make sure the Support Desk Node.js server is running on your PC/LAN or cloud.</p>"
                + "<button class='primary' onclick='AndroidBridge.retry()'>🔄 Retry Connection</button>"
                + "<button class='secondary' onclick='AndroidBridge.changeServer()'>⚙ Change Server URL</button>"
                + "</div></body></html>";
        webView.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
    }

    private void showServerUrlDialog() {
        EditText input = new EditText(this);
        input.setInputType(InputType.TYPE_TEXT_VARIATION_URI);
        input.setText(currentBaseUrl);
        input.setHint("http://192.168.1.10:8080");

        new AlertDialog.Builder(this)
                .setTitle("Support Desk Server URL")
                .setMessage("Enter your Node.js server address (e.g. http://192.168.x.x:8080 or https://support.yourdomain.com):")
                .setView(input)
                .setPositiveButton("Save & Connect", (dialog, which) -> {
                    String entered = input.getText().toString().trim();
                    if (!entered.isEmpty()) {
                        if (!entered.startsWith("http://") && !entered.startsWith("https://")) {
                            entered = "http://" + entered;
                        }
                        if (entered.endsWith("/")) {
                            entered = entered.substring(0, entered.length() - 1);
                        }
                        currentBaseUrl = entered;
                        getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
                                .edit()
                                .putString(KEY_SERVER_URL, currentBaseUrl)
                                .apply();
                        loadAppUrl();
                    }
                })
                .setNegativeButton("Cancel", null)
                .show();
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    public class AndroidBridge {
        @JavascriptInterface
        public void retry() {
            runOnUiThread(MainActivity.this::loadAppUrl);
        }

        @JavascriptInterface
        public void changeServer() {
            runOnUiThread(MainActivity.this::showServerUrlDialog);
        }
    }
}
