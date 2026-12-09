#!/usr/bin/env bash
# يُشغَّل على ماك (GitHub Actions): ينشئ مشروع Xcode من Capacitor ويضبطه للآيفون فقط
set -euo pipefail
cd "$(dirname "$0")/.."

npm run build
[ -d ios ] || npx cap add ios
npx cap sync ios

PL=ios/App/App/Info.plist
PB=/usr/libexec/PlistBuddy
set_key() { $PB -c "Delete :$1" "$PL" 2>/dev/null || true; $PB -c "Add :$1 $2 $3" "$PL"; }

set_key ITSAppUsesNonExemptEncryption bool false
set_key CFBundleDevelopmentRegion string ar
set_key UIStatusBarStyle string UIStatusBarStyleLightContent
set_key UIViewControllerBasedStatusBarAppearance bool false
# عمودي فقط، وآيفون فقط
$PB -c "Delete :UISupportedInterfaceOrientations" "$PL"
$PB -c "Add :UISupportedInterfaceOrientations array" "$PL"
$PB -c "Add :UISupportedInterfaceOrientations:0 string UIInterfaceOrientationPortrait" "$PL"
$PB -c "Delete :UISupportedInterfaceOrientations~ipad" "$PL" 2>/dev/null || true
$PB -c "Delete :UIRequiredDeviceCapabilities" "$PL"
$PB -c "Add :UIRequiredDeviceCapabilities array" "$PL"
$PB -c "Add :UIRequiredDeviceCapabilities:0 string arm64" "$PL"

sed -i '' 's/TARGETED_DEVICE_FAMILY = "1,2";/TARGETED_DEVICE_FAMILY = 1;/' ios/App/App.xcodeproj/project.pbxproj

# الأيقونة وشاشة البداية
cp assets/icon.png ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png
for f in ios/App/App/Assets.xcassets/Splash.imageset/*.png; do cp assets/splash.png "$f"; done

echo "--- Info.plist"; plutil -p "$PL"
echo "--- public"; du -sh ios/App/App/public; ls ios/App/App/public/audio | wc -l
