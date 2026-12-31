#!/bin/zsh
set -eu
cd "$(dirname "$0")/.."
app="$PWD/output/apps/mac/Formica.app"
mkdir -p "$app/Contents/"{MacOS,Resources}
xcrun swiftc -parse-as-library -swift-version 5 -target "$(uname -m)-apple-macosx14.0" -O Apple/Sources/*.swift -o "$app/Contents/MacOS/Formica"
ditto Apple/Scene "$app/Contents/Resources/Scene"
cp Apple/Formica.icns "$app/Contents/Resources/"
cat > "$app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Formica</string>
<key>CFBundleIdentifier</key><string>de.michaelhein.formica.mac</string>
<key>CFBundleExecutable</key><string>Formica</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>2.1</string>
<key>CFBundleVersion</key><string>1</string>
<key>CFBundleIconFile</key><string>Formica.icns</string>
<key>LSMinimumSystemVersion</key><string>14.0</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
codesign --force --sign - "$app"
codesign --verify --strict "$app"
