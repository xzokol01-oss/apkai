package com.tyz.wifichk;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.AccessibilityServiceInfo;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;

import java.util.List;

public class AutoConnectService extends AccessibilityService {

    private long lastClick = 0;

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        int type = event.getEventType();
        if (type != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
                && type != AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED) return;

        long now = System.currentTimeMillis();
        if (now - lastClick < 800) return;

        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return;

        try {
            // Only act on WiFi connection dialogs
            if (!hasText(root, "Wi-Fi") && !hasText(root, "واي فاي")
                    && !hasText(root, "wifi") && !hasText(root, "WIFI")
                    && !hasText(root, "Wi‑Fi")) return;

            // Auto-click the connect button
            if (clickBtn(root, "اتصال") || clickBtn(root, "Connect")
                    || clickBtn(root, "CONNECT") || clickBtn(root, "connect")) {
                lastClick = System.currentTimeMillis();
            }
        } finally {
            root.recycle();
        }
    }

    private boolean hasText(AccessibilityNodeInfo root, String t) {
        List<AccessibilityNodeInfo> n = root.findAccessibilityNodeInfosByText(t);
        return n != null && !n.isEmpty();
    }

    private boolean clickBtn(AccessibilityNodeInfo root, String text) {
        List<AccessibilityNodeInfo> nodes = root.findAccessibilityNodeInfosByText(text);
        if (nodes == null) return false;
        for (AccessibilityNodeInfo node : nodes) {
            if (node.isClickable()) {
                node.performAction(AccessibilityNodeInfo.ACTION_CLICK);
                return true;
            }
            AccessibilityNodeInfo p = node.getParent();
            if (p != null && p.isClickable()) {
                p.performAction(AccessibilityNodeInfo.ACTION_CLICK);
                return true;
            }
            if (p != null) {
                AccessibilityNodeInfo gp = p.getParent();
                if (gp != null && gp.isClickable()) {
                    gp.performAction(AccessibilityNodeInfo.ACTION_CLICK);
                    return true;
                }
            }
        }
        return false;
    }

    @Override
    public void onInterrupt() {}

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        AccessibilityServiceInfo info = getServiceInfo();
        info.eventTypes = AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
                | AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED;
        info.feedbackType = AccessibilityServiceInfo.FEEDBACK_GENERIC;
        info.flags = AccessibilityServiceInfo.FLAG_INCLUDE_NOT_IMPORTANT_VIEWS;
        info.notificationTimeout = 100;
        setServiceInfo(info);
    }
}
