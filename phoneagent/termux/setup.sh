#!/data/data/com.termux/files/usr/bin/bash
# One-time Termux setup for the Phone Agent app.
set -e

RAW=https://raw.githubusercontent.com/xzokol01-oss/apkai/main/phoneagent/termux

# Let the app start the bridge through Termux's RUN_COMMAND intent.
mkdir -p ~/.termux
touch ~/.termux/termux.properties
if grep -q '^\s*allow-external-apps' ~/.termux/termux.properties; then
	sed -i 's/^\s*allow-external-apps.*/allow-external-apps = true/' ~/.termux/termux.properties
else
	echo 'allow-external-apps = true' >> ~/.termux/termux.properties
fi
termux-reload-settings 2>/dev/null || true

curl -fsSL "$RAW/bridge.js" -o ~/phone-bridge.js

command -v node >/dev/null || echo "تنبيه: node غير مثبت (pkg install nodejs-lts)"
command -v claude >/dev/null || echo "تنبيه: claude غير مثبت"
[ -d ~/phone-harness ] || echo "تنبيه: مجلد ~/phone-harness غير موجود"

echo
echo "تم ✅ افتح تطبيق وكيل الجوال واضغط (تشغيل الجسر)."
echo "أو شغّله يدوياً: node ~/phone-bridge.js"
