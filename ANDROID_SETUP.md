# SurakshaSetu — Android App & APK Build Guide

> **Important status note:** An Android APK has **not** been compiled inside this environment. This repository contains the PWA manifest, PNG icons, splash screen, Capacitor configuration, runtime permission helpers, Android back-navigation handling, and shared backend support so you can build and sign the APK locally in **Android Studio**.

## Prerequisites
- **Node.js 20+** and `npm`
- **Android Studio** (with Android SDK Platform 34+ and Build Tools)
- **JDK 17** (bundled with modern Android Studio)
- Your deployed HTTPS backend URL (the exact same Express server that powers the web app)

## 1. Connect the Android App to the Same Backend
Before building the web bundle for Android, set `VITE_API_BASE_URL` to your deployed HTTPS SurakshaSetu server so the website and Android APK share the same API routes (`/api/assistant`, `/api/maps/*`, `/api/alerts/*`, `/api/relay/*`, `/api/admin/*`):

```bash
# Example (.env.production.local)
VITE_API_BASE_URL=https://YOUR-SURAKSHASETU-DOMAIN
```

On the backend server, `server.ts` already allows Capacitor Android WebView origins (`https://localhost`, `capacitor://localhost`, `http://localhost`). Add any extra origins via `ALLOWED_ORIGINS` if needed.

## 2. Build the Web App & Add the Android Project
```bash
npm install
npm run build
npm run android:add
npm run android:sync
```

If `android/` already exists, simply run:
```bash
npm run build && npm run android:sync
```

## 3. Apply Permissions & Network Security Config
1. Open `android/app/src/main/AndroidManifest.xml` and merge the permissions from `android-config/AndroidManifest.permissions.xml`:
   - `INTERNET`, `ACCESS_NETWORK_STATE`
   - `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION` (requested on-demand when tapping **Detect GPS**)
   - `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS` (requested on-demand when tapping **Microphone** in Suraksha AI)
   - `POST_NOTIFICATIONS` (requested on-demand when enabling **Condition alerts**)
2. Copy `android-config/network_security_config.xml` to:
   `android/app/src/main/res/xml/network_security_config.xml`
3. Add `android:networkSecurityConfig="@xml/network_security_config"` and `android:usesCleartextTraffic="false"` to the `<application>` tag in `AndroidManifest.xml`.

## 4. App Icons & Splash Screen Assets
Prepared assets are already saved in `public/`:
- `public/pwa-192x192.png` (192×192 standard icon)
- `public/pwa-512x512.png` (512×512 standard icon)
- `public/pwa-maskable-512x512.png` (512×512 padded adaptive/maskable icon)
- `public/apple-touch-icon.png` (180×180 iOS home screen icon)
- `public/splash-screen.png` (1080×1920 lavender & light pink splash screen)

You can generate all Android density buckets (`mipmap-*` and `drawable-port-*`) automatically using `@capacitor/assets`:
```bash
npx @capacitor/assets generate --android
```
(Or copy `splash-screen.png` to `android/app/src/main/res/drawable/splash.png` and set launcher icons via Android Studio **Image Asset Studio**.)

## 5. Build the APK in Android Studio
1. Open the Android project:
   ```bash
   npm run android:open
   ```
2. Wait for **Gradle Sync** to complete.
3. For a **Debug APK** (for testing on your phone):
   - Menu: **Build → Build Bundle(s) / APK(s) → Build APK(s)**
   - Output: `android/app/build/outputs/apk/debug/app-debug.apk`
4. For a **Signed Release APK**:
   - Menu: **Build → Generate Signed Bundle / APK... → APK**
   - Create or select your keystore, pick `release`, and finish the wizard.
   - Store your keystore securely outside source control.

## 6. Android WebView Permissions & Back Navigation
- **Back navigation:** Pressing the Android hardware/gesture back button closes any open modal first, then returns to the previous in-app screen, then returns to Home, and only exits the app from Home.
- **On-demand permissions:** No permissions are prompted on startup. Location, microphone, and notification prompts appear only when the user explicitly interacts with those features.
- **WebView WebRTC audio:** In `MainActivity.java` / Capacitor's `BridgeWebChromeClient`, microphone requests from `getUserMedia` are bridged after runtime `RECORD_AUDIO` permission is granted.

## 7. Installing as a PWA (No APK Required)
- **Android (Chrome/Edge):** Open the app in Chrome and tap **Install** in the top navigation bar (or menu **⋮ → Install app**).
- **iOS (Safari):** Tap **Share → Add to Home Screen**.
