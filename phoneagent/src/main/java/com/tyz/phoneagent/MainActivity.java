package com.tyz.phoneagent;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.Toast;

public class MainActivity extends Activity {

	private static final String TERMUX = "com.termux";
	private static final String RUN_PERMISSION = "com.termux.permission.RUN_COMMAND";
	private static final String TERMUX_BASH = "/data/data/com.termux/files/usr/bin/bash";
	private static final String TERMUX_HOME = "/data/data/com.termux/files/home";

	private WebView webView;
	private String pendingToken;

	@Override
	protected void onCreate(Bundle savedInstanceState) {
		super.onCreate(savedInstanceState);
		webView = new WebView(this);
		webView.setBackgroundColor(0xFF0E0F13);
		setContentView(webView);

		// The chat page is a local asset that talks to the Termux bridge on 127.0.0.1.
		WebSettings settings = webView.getSettings();
		settings.setJavaScriptEnabled(true);
		settings.setDomStorageEnabled(true);
		settings.setAllowFileAccess(true);
		settings.setAllowUniversalAccessFromFileURLs(true);
		settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
		webView.setWebChromeClient(new WebChromeClient());
		webView.addJavascriptInterface(new AppBridge(), "Android");
		webView.loadUrl("file:///android_asset/index.html");
	}

	@Override
	public void onBackPressed() {
		webView.evaluateJavascript("window.onBack && window.onBack()", value -> {
			if (!"true".equals(value)) {
				moveTaskToBack(true);
			}
		});
	}

	@Override
	public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
		super.onRequestPermissionsResult(requestCode, permissions, results);
		boolean granted = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
		if (granted && pendingToken != null) {
			launchBridge(pendingToken);
		} else if (!granted) {
			notifyPage("permission_denied");
		}
		pendingToken = null;
	}

	private boolean termuxInstalled() {
		try {
			getPackageManager().getPackageInfo(TERMUX, 0);
			return true;
		} catch (PackageManager.NameNotFoundException e) {
			return false;
		}
	}

	private void launchBridge(String token) {
		String safeToken = token.replaceAll("[^A-Za-z0-9]", "");
		String command = "pkill -f phone-bridge.js; termux-wake-lock 2>/dev/null; exec node \"$HOME/phone-bridge.js\" " + safeToken;

		// Termux RUN_COMMAND intent keeps node running as a background task.
		Intent intent = new Intent();
		intent.setClassName(TERMUX, "com.termux.app.RunCommandService");
		intent.setAction("com.termux.RUN_COMMAND");
		intent.putExtra("com.termux.RUN_COMMAND_PATH", TERMUX_BASH);
		intent.putExtra("com.termux.RUN_COMMAND_ARGUMENTS", new String[] { "-c", command });
		intent.putExtra("com.termux.RUN_COMMAND_WORKDIR", TERMUX_HOME);
		intent.putExtra("com.termux.RUN_COMMAND_BACKGROUND", true);
		try {
			startForegroundService(intent);
			notifyPage("bridge_started");
		} catch (Exception e) {
			notifyPage("bridge_failed");
		}
	}

	private void notifyPage(String event) {
		runOnUiThread(() -> webView.evaluateJavascript("window.onNative && window.onNative('" + event + "')", null));
	}

	private class AppBridge {

		@JavascriptInterface
		public boolean hasTermux() {
			return termuxInstalled();
		}

		@JavascriptInterface
		public void startBridge(String token) {
			runOnUiThread(() -> {
				if (!termuxInstalled()) {
					notifyPage("no_termux");
					return;
				}
				if (checkSelfPermission(RUN_PERMISSION) != PackageManager.PERMISSION_GRANTED) {
					pendingToken = token;
					requestPermissions(new String[] { RUN_PERMISSION }, 1);
					return;
				}
				launchBridge(token);
			});
		}

		@JavascriptInterface
		public void openTermux() {
			runOnUiThread(() -> {
				Intent intent = getPackageManager().getLaunchIntentForPackage(TERMUX);
				if (intent != null) {
					startActivity(intent);
				} else {
					notifyPage("no_termux");
				}
			});
		}

		@JavascriptInterface
		public void openAppSettings() {
			runOnUiThread(() -> {
				Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()));
				startActivity(intent);
			});
		}

		@JavascriptInterface
		public void openDevSettings() {
			runOnUiThread(() -> {
				try {
					startActivity(new Intent(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS));
				} catch (Exception e) {
					startActivity(new Intent(Settings.ACTION_SETTINGS));
				}
			});
		}

		@JavascriptInterface
		public void copy(String text) {
			runOnUiThread(() -> {
				ClipboardManager clipboard = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
				clipboard.setPrimaryClip(ClipData.newPlainText("phone-agent", text));
				Toast.makeText(MainActivity.this, "تم النسخ", Toast.LENGTH_SHORT).show();
			});
		}

		@JavascriptInterface
		public void toast(String text) {
			runOnUiThread(() -> Toast.makeText(MainActivity.this, text, Toast.LENGTH_SHORT).show());
		}
	}
}
