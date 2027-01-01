#!/bin/bash
# Starts an empty 1920x1080 desktop with a real Chrome window. Chrome keeps its profile in $DEMO_HOME.
# Needs: xvfb openbox wmctrl xdotool google-chrome ffmpeg, a cursor theme (adwaita-icon-theme) and the Inter font.
set -e
export DISPLAY=${DISPLAY_NO:-:7} DEMO_HOME=${DEMO_HOME:-/home/demo}
export HOME=$DEMO_HOME XCURSOR_THEME=Adwaita XCURSOR_SIZE=36 LANG=en_US.UTF-8 XDG_CONFIG_HOME=$DEMO_HOME/.config XDG_DATA_HOME=$DEMO_HOME/.local/share
for p in chrome openbox Xvfb; do [ -f /tmp/rec-$p.pid ] && kill "$(cat /tmp/rec-$p.pid)" 2>/dev/null || true; done
sleep 1
Xvfb "$DISPLAY" -screen 0 1920x1080x24 -nolisten tcp >/dev/null 2>&1 & echo $! > /tmp/rec-Xvfb.pid
sleep 1
mkdir -p "$DEMO_HOME/.chrome/Default"
[ -f "$DEMO_HOME/.chrome/Default/Preferences" ] || echo '{"browser":{"custom_chrome_frame":true},"credentials_enable_service":false,"selectfile":{"last_directory":"'"$DEMO_HOME"'/Receipt photos"},"profile":{"password_manager_enabled":false}}' > "$DEMO_HOME/.chrome/Default/Preferences"
mkdir -p "$XDG_CONFIG_HOME/gtk-3.0" && printf '[Settings]\ngtk-font-name=Inter 15\ngtk-cursor-theme-name=Adwaita\ngtk-cursor-theme-size=36\n' > "$XDG_CONFIG_HOME/gtk-3.0/settings.ini"
cd "$DEMO_HOME"
openbox >/dev/null 2>&1 & echo $! > /tmp/rec-openbox.pid
google-chrome --user-data-dir="$DEMO_HOME/.chrome" --no-first-run --no-default-browser-check --password-store=basic \
  --disable-features=Translate,PasswordManagerOnboarding --disable-save-password-bubble --disable-notifications \
  --force-device-scale-factor=1.33 --remote-debugging-port=9333 --start-maximized --lang=en-US about:blank >/dev/null 2>&1 & echo $! > /tmp/rec-chrome.pid
for _ in $(seq 30); do curl -sf localhost:9333/json/version >/dev/null && break; sleep 1; done
sleep 2; wmctrl -r :ACTIVE: -b add,maximized_vert,maximized_horz && exit 0
echo "Chrome did not start"; exit 1
