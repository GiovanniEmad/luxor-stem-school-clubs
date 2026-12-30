# Luxor STEM Clubs for Android and Windows

[Download both apps](https://luxor-stem-school-clubs.vercel.app/#apps) · [Release notes](../CHANGELOG.md) · [Checksums](SHA256SUMS.txt)

| Android | Windows |
| --- | --- |
| <img src="../public/android-app.webp" width="200" alt="Android layout with five tabs and the latest posts"> | <img src="../public/windows-app.webp" width="680" alt="Desktop layout with the sidebar and three posts"> |
| Android 8 or later, current Android System WebView | Windows 10 or 11 x64 with [WebView2 Evergreen](https://developer.microsoft.com/microsoft-edge/webview2/) |

## Install and use

Download the file matching your device. The Android APK carries the same local signing certificate as the first build. Keep your existing installation to install this update. On Windows, close the earlier app and run the new portable EXE. The Windows build has no Authenticode publisher signature. Check the SHA-256 value before opening either file.

From PowerShell in the downloads directory, run the following and compare against [the published values](SHA256SUMS.txt).

```powershell
Get-FileHash .\LuxorSTEMClubs-Windows.exe -Algorithm SHA256
Get-FileHash .\LuxorSTEMClubs-Android.apk -Algorithm SHA256
```

The school site loads inside Android WebView or Microsoft WebView2. Select **Resources** to read a PDF, switch pages, zoom or watch video. Other document formats can be saved to the device. Use **Offline library** for a searchable directory, a physics video and a maths activity. Reconnect for your account, live posts, uploads and bookmarks. Credentials are never embedded in the app.

- Android uses a bottom navigation bar. Use the menu for the offline library, language and leadership tools. The system picker handles file selection and saving.
- Windows uses a sidebar that switches to compact navigation on smaller windows. A persistent WebView2 profile under the user's local app data keeps sessions between launches.
- HTTPS links stay inside the app. Check the hostname of external content and use the return button to get back to school. Some third-party sign-in providers restrict embedded views.
- The in-app PDF reader uses the locally served PDF.js distribution. No document is sent to an external preview service.

## Build both clients

Start at the repository root with Node 24 and npm. The bundle script generates the offline page, domain and icon. It defaults to the published site. To target another deployment set `CLUB_URL` to its HTTPS origin before running the script.

```bash
npm ci
npm run clients
node tests/clients.mjs
```

For Windows, use Go 1.27.5 and Bash. Run `bash clients/windows/build.sh` on the build host. This tests destination handling, generates an icon and version manifest, and builds an x64 GUI executable into `clients/windows/dist-build/`. The desktop loader is bundled. The WebView2 runtime must be installed on the target computer.

For Android, install Java, SDK platform 35 and build tools 35. Set `TOOLS` to the build tools directory, `PLATFORM` to the absolute path of android.jar and `KEYSTORE` to a private signing keystore. Supply `SIGNING_PASSWORD` in the build environment. The script uses javac or the compiler jar specified by `ECJ`. Run `bash clients/android/build.sh`. The signed file is in `clients/android/dist/`. Both scripts support `OUTPUT_DIR`.

Keep the Android keystore backed up separately. Each Android update must use the same app ID and certificate and an increased version code. Never commit a signing password, private key or a live environment file.

## Release checks

Confirm the site origin in the offline bundle before packaging. Test the production build against [the checklist](TESTING.md). Give the two outputs their download names in the release notes, generate `SHA256SUMS.txt`, and keep the release tag and [site download links](../app/apps.tsx) in sync. Verify the downloaded files against their local hashes.
