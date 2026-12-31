#!/bin/zsh
set -eu
cd "$(dirname "$0")/.."
device=${FORMICA_DEVICE:-$(cat Apple/Device.local 2>/dev/null || true)}
[[ -n "$device" ]] || { echo "Bitte FORMICA_DEVICE setzen oder die Geräte-ID in Apple/Device.local hinterlegen."; exit 1; }
build="$PWD/output/apps/iPhoneBuild"
mkdir -p "$build"
xcodebuild -project Apple/Formica.xcodeproj -scheme Formica -configuration Debug \
  -destination 'generic/platform=iOS' -derivedDataPath "$build" \
  CONFIGURATION_BUILD_DIR="$build/Product" -allowProvisioningUpdates build
app="$build/Product/Formica.app"
codesign --verify --strict "$app"
xcrun devicectl device install app --device "$device" "$app" --timeout 120
echo "Formica ist installiert. Zum Start muss das iPhone entsperrt sein."
xcrun devicectl device process launch --device "$device" "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$app/Info.plist")" --timeout 30
