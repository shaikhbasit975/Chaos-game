# Chaos Cards — GitHub Actions & Local Android Build Guide (APK + AAB)

This project is built as a **React + TypeScript + Vite** app with **Capacitor** Android packaging (`capacitor.config.json`). It includes an automatic **GitHub Actions workflow** (`.github/workflows/build-android.yml`) that compiles **both** `.apk` and `.aab` files in the cloud when you upload/push this project to GitHub.

## 1. Automatic Build on GitHub (Easiest — No Android Studio Needed)

1. Unzip this project and upload/push all files (including `.github/workflows/build-android.yml`) to a **GitHub** repository (`main` or `master` branch).
2. Open your repository on GitHub and click the **Actions** tab.
3. Wait for **Build Android APK & AAB** to finish (or click **Run workflow** manually).
4. Once finished, open either:
   - **Releases** tab on your repo (recommended) → download `chaos-cards-v1.0.x.apk` & `chaos-cards-v1.0.x.aab` directly.
   - **Actions → Artifacts** → download `chaos-cards-apk` and `chaos-cards-aab`.

### Optional: Signed Release AAB on GitHub
To sign the `.aab` automatically for Google Play, add these **Repository Secrets** under **Settings → Secrets and variables → Actions**:
- `ANDROID_KEYSTORE_BASE64` (base64 of your `.jks` keystore file)
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

If you skip these secrets, the workflow still builds an installable `app-debug.apk` and an unsigned `app-release.aab`.

## 2. Local Build (Alternative)

```bash
npm install --legacy-peer-deps
npm install --no-save --legacy-peer-deps @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7
npm run build
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug    # android/app/build/outputs/apk/debug/app-debug.apk
./gradlew bundleRelease    # android/app/build/outputs/bundle/release/app-release.aab
```

## 3. Instant Mobile Install (PWA)

Open the hosted web link in **Chrome on Android** or **Safari on iOS** and tap **Install** / **Add to Home Screen**.
