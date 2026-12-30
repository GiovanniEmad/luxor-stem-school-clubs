# Companion apps

The offline view is built from [the club model](../app/model.ts) and [the client template](../clients/hub.html). It includes search, language switching, a video and a quiz. The current feed, account management and online documents open in the device browser. No account password is bundled. The generated clients have a fixed target, so rebuild after switching from a private preview to Vercel.

## Common build step

From the repository root use Node 24 and npm. Supply your real HTTPS domain in place of the example below. When omitted, the test bundle deliberately uses the reserved example.invalid domain.

```bash
npm ci
CLUB_URL=https://your-school.example npm run clients
node tests/clients.mjs
```

## Windows

Use Go 1.27.5 or compatible. The x64 GUI application uses the WebView2 runtime. It opens the live site in a browser if initialization fails. A portable, unsigned build does not establish publisher trust.

```bash
cd clients/windows
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -buildvcs=false -trimpath -ldflags="-s -w -H=windowsgui" -o LuxorSTEMClubs.exe .
```

## Android

Use Java, Android SDK platform 35 and Android build tools 35. Set `TOOLS` to the build tools directory and `PLATFORM` to the absolute path of android.jar. Use a local keystore in `KEYSTORE` and a private environment variable called `SIGNING_PASSWORD`. The script uses javac by default or the compiler jar specified by `ECJ`. From the root run `bash clients/android/build.sh`. The output is in the Android client's dist directory unless `OUTPUT_DIR` is set.

Use a school-controlled signing key for production releases. Keep it private and backed up. A locally signed evaluation APK may need to be uninstalled before a version signed by a different key can be installed. The app targets Android 15 and has a minimum API level of 26.
