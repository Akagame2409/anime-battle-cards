package com.animeclash.android;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.inputmethod.EditorInfo;
import android.webkit.SslErrorHandler;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.net.http.SslError;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

public final class MainActivity extends Activity {
    private static final String PREFERENCES = "anime_clash_android";
    private static final String SERVER_KEY = "server_url";
    private static final int BACKGROUND = Color.rgb(8, 10, 18);
    private static final int PANEL = Color.rgb(17, 21, 34);
    private static final int TEXT = Color.rgb(245, 243, 240);
    private static final int MUTED = Color.rgb(170, 177, 193);
    private static final int ACCENT = Color.rgb(255, 107, 53);

    private EditText serverInput;
    private LinearLayout serverPanel;
    private WebView gameView;
    private TextView statusView;
    private Uri allowedOrigin;
    private int pageHttpErrorCode;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Window window = getWindow();
        window.setStatusBarColor(BACKGROUND);
        window.setNavigationBarColor(BACKGROUND);
        window.getDecorView().setSystemUiVisibility(0);

        buildScreen();
        configureWebView();

        String savedUrl = getSharedPreferences(PREFERENCES, MODE_PRIVATE)
                .getString(SERVER_KEY, "");
        serverInput.setText(savedUrl);
        if (!savedUrl.isEmpty()) {
            connectToServer(savedUrl);
        }
    }

    private void buildScreen() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(BACKGROUND);
        root.setPadding(dp(16), dp(10), dp(16), 0);

        LinearLayout header = new LinearLayout(this);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setOrientation(LinearLayout.HORIZONTAL);

        TextView title = new TextView(this);
        title.setText("ANIME CLASH");
        title.setTextColor(TEXT);
        title.setTextSize(18);
        title.setLetterSpacing(0.08f);
        title.setTypeface(android.graphics.Typeface.DEFAULT, android.graphics.Typeface.BOLD);
        header.addView(title, new LinearLayout.LayoutParams(0, dp(52), 1));

        Button serverButton = button("SERVIDOR");
        serverButton.setOnClickListener(view -> {
            if (gameView.getVisibility() != View.VISIBLE) {
                serverPanel.setVisibility(View.VISIBLE);
                return;
            }
            serverPanel.setVisibility(serverPanel.getVisibility() == View.VISIBLE ? View.GONE : View.VISIBLE);
            if (serverPanel.getVisibility() == View.VISIBLE) {
                serverInput.requestFocus();
            }
        });
        header.addView(serverButton);
        root.addView(header);

        statusView = new TextView(this);
        statusView.setText("Informe o endereço do servidor do jogo.");
        statusView.setTextColor(MUTED);
        statusView.setTextSize(12);
        statusView.setGravity(Gravity.CENTER_VERTICAL);
        root.addView(statusView, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(38)));

        serverPanel = new LinearLayout(this);
        serverPanel.setOrientation(LinearLayout.VERTICAL);
        serverPanel.setPadding(dp(16), dp(16), dp(16), dp(16));
        serverPanel.setBackgroundColor(PANEL);

        TextView heading = new TextView(this);
        heading.setText("Conecte-se à arena");
        heading.setTextColor(TEXT);
        heading.setTextSize(20);
        heading.setTypeface(android.graphics.Typeface.DEFAULT, android.graphics.Typeface.BOLD);
        serverPanel.addView(heading);

        TextView help = new TextView(this);
        help.setText("Use a URL HTTPS do jogo ou o IP local do computador com a porta 3000. No emulador Android, use http://10.0.2.2:3000.");
        help.setTextColor(MUTED);
        help.setTextSize(13);
        help.setPadding(0, dp(8), 0, dp(14));
        serverPanel.addView(help);

        serverInput = new EditText(this);
        serverInput.setSingleLine(true);
        serverInput.setTextColor(TEXT);
        serverInput.setHintTextColor(Color.rgb(125, 135, 155));
        serverInput.setHint("https://seu-servidor.example");
        serverInput.setTextSize(14);
        serverInput.setPadding(dp(12), 0, dp(12), 0);
        serverInput.setBackgroundColor(Color.rgb(12, 16, 27));
        serverInput.setInputType(android.text.InputType.TYPE_CLASS_TEXT
                | android.text.InputType.TYPE_TEXT_VARIATION_URI);
        serverInput.setImeOptions(EditorInfo.IME_ACTION_GO);
        serverPanel.addView(serverInput, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(50)));

        Button connectButton = button("CONECTAR AO JOGO");
        LinearLayout.LayoutParams buttonParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(50));
        buttonParams.topMargin = dp(12);
        serverPanel.addView(connectButton, buttonParams);
        connectButton.setOnClickListener(view -> connectToServer(serverInput.getText().toString()));
        serverInput.setOnEditorActionListener((view, actionId, event) -> {
            if (actionId == EditorInfo.IME_ACTION_GO) {
                connectToServer(serverInput.getText().toString());
                return true;
            }
            return false;
        });

        root.addView(serverPanel);

        gameView = new WebView(this);
        gameView.setBackgroundColor(BACKGROUND);
        gameView.setVisibility(View.GONE);
        root.addView(gameView, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));

        setContentView(root);
    }

    private Button button(String label) {
        Button button = new Button(this);
        button.setText(label);
        button.setTextColor(TEXT);
        button.setTextSize(12);
        button.setAllCaps(false);
        button.setBackgroundTintList(android.content.res.ColorStateList.valueOf(ACCENT));
        return button;
    }

    private void configureWebView() {
        WebSettings settings = gameView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            settings.setSafeBrowsingEnabled(true);
        }

        gameView.setWebChromeClient(new WebChromeClient());
        gameView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri target = request.getUrl();
                if (isAllowedOrigin(target)) return false;
                Toast.makeText(MainActivity.this, "A navegação para outro servidor foi bloqueada.", Toast.LENGTH_SHORT).show();
                return true;
            }

            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                pageHttpErrorCode = 0;
                statusView.setText("Conectando à arena…");
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (pageHttpErrorCode == 0) {
                    statusView.setText("Conectado · " + allowedOrigin.getHost());
                }
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    statusView.setText("Não foi possível conectar. Confira o endereço e se o servidor está ativo.");
                }
            }

            @Override
            public void onReceivedHttpError(WebView view, WebResourceRequest request,
                                            android.webkit.WebResourceResponse response) {
                if (request.isForMainFrame()) {
                    pageHttpErrorCode = response.getStatusCode();
                    statusView.setText("O servidor respondeu com erro HTTP " + pageHttpErrorCode + ".");
                }
            }

            @Override
            public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
                handler.cancel();
                statusView.setText("Certificado HTTPS inválido. A conexão foi bloqueada.");
            }
        });
    }

    private void connectToServer(String rawUrl) {
        String value = rawUrl == null ? "" : rawUrl.trim();
        Uri candidate = Uri.parse(value);
        String scheme = candidate.getScheme();
        if (candidate.getHost() == null
                || candidate.getUserInfo() != null
                || !("https".equalsIgnoreCase(scheme) || "http".equalsIgnoreCase(scheme))
                || (candidate.getPath() != null && !candidate.getPath().isEmpty()
                    && !"/".equals(candidate.getPath()))
                || candidate.getQuery() != null
                || candidate.getFragment() != null) {
            statusView.setText("Informe uma URL válida, como https://seu-servidor.example.");
            return;
        }

        String normalizedUrl = value.endsWith("/") ? value : value + "/";
        allowedOrigin = Uri.parse(normalizedUrl);
        serverInput.setText(normalizedUrl);
        getSharedPreferences(PREFERENCES, MODE_PRIVATE)
                .edit()
                .putString(SERVER_KEY, normalizedUrl)
                .apply();
        serverPanel.setVisibility(View.GONE);
        gameView.setVisibility(View.VISIBLE);
        gameView.loadUrl(normalizedUrl);
    }

    private boolean isAllowedOrigin(Uri target) {
        if (allowedOrigin == null || target.getHost() == null) return false;
        return allowedOrigin.getScheme().equalsIgnoreCase(target.getScheme())
                && allowedOrigin.getHost().equalsIgnoreCase(target.getHost())
                && effectivePort(allowedOrigin) == effectivePort(target);
    }

    private int effectivePort(Uri uri) {
        if (uri.getPort() != -1) return uri.getPort();
        return "https".equalsIgnoreCase(uri.getScheme()) ? 443 : 80;
    }

    @Override
    public void onBackPressed() {
        if (gameView != null && gameView.getVisibility() == View.VISIBLE && gameView.canGoBack()) {
            gameView.goBack();
            return;
        }
        if (serverPanel != null && serverPanel.getVisibility() != View.VISIBLE) {
            serverPanel.setVisibility(View.VISIBLE);
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (gameView != null) {
            gameView.stopLoading();
            gameView.destroy();
        }
        super.onDestroy();
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}
