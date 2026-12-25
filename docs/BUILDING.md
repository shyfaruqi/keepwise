# Building Mirva

For an App Store release on your own Mac, follow the [Xcode guide](IOS.md).
It uses your Apple Developer team and requires no Expo account.

## Cloud builds

Every pull request and every push to `main` builds the apps on GitHub's servers. Nothing needs
to be installed on your computer.

| App | Workflow | What you get | Setup needed |
|---|---|---|---|
| Checks | **Check** | Lint, typecheck, tests, web build and browser checks | None |
| Android | **Build apps → Android** | `mirva-android-apk` (install on any Android phone) | None |
| Windows | **Build apps → Windows** | `mirva-windows-installer` (`.msi`, `.exe` and [MSIX](STORE.md)) | None |
| iOS Simulator | **Build iOS app → simulator** | A release build for Simulator on a Mac | Xcode with an iOS Simulator runtime to run it |
| iPhone | **Build iOS app → preview or production** | A signed build on expo.dev | Apple Developer account, linked Expo project, signing credentials and `EXPO_TOKEN` secret |
| Web | **Publish web app** | The app at `https://<user>.github.io/mirva/` | Turn on GitHub Pages |

## Getting the Android and Windows apps

1. Open the repository on GitHub and go to **Actions**.
2. Click the latest **Build apps** run (green check).
3. Scroll to **Artifacts** and download `mirva-android-apk` or `mirva-windows-installer`.
4. Unzip it.
   - **Android:** copy the `.apk` to your phone and open it. Allow "install unknown apps" when asked.
   - **Windows:** run the `.exe` or `.msi`. Windows SmartScreen may warn that the publisher is
     unknown, because the installer is not code-signed yet. Click **More info → Run anyway**.

The APK uses a test key. For Google Play, download `mirva-android-unsigned-aab`
from a verified main build and unzip it. Keep the upload key outside the repo
and use the same key for future releases. Increase `expo.android.versionCode`
in app.json before uploading another release. With JDK 17, use these commands
and enter passwords only at the local prompt.

```sh
jarsigner -keystore /path/to/upload.p12 -signedjar Mirva.aab app-release.aab mirva-upload
jarsigner -verify -verbose -certs Mirva.aab
java -jar bundletool.jar validate --bundle=Mirva.aab
```

Check the signing certificate against Play Console before uploading. Google
Play App Signing manages the separate key used on distributed APKs.

## iOS Simulator on a Mac

In Actions, run **Build iOS app** with **simulator**. Download the
`mirva-ios-simulator` artifact and unzip it, including the inner
`Mirva-Simulator.zip`. Open Simulator from Xcode, start an iPhone simulator
and drag `Mirva.app` onto it. This build runs without a Metro server.
It cannot be installed on a physical phone or uploaded to TestFlight.

## Signed mobile builds

For the first build, use an interactive terminal in this checkout so you can verify
the account, project and signing choices. Check that `app.mirva` is the intended
identifier on both platforms before registering it.

1. Run `npx eas-cli@latest login`, then `npx eas-cli@latest init` and commit the
   project link in `app.json`.
2. For Google Play, run `npx eas-cli@latest build --platform android --profile production`
   to build an AAB. Reuse the registered upload key for an existing app.
3. For the App Store, run `npx eas-cli@latest build --platform ios --profile production`
   and follow the Apple Developer prompts. For ad hoc testing, register devices with
   `npx eas-cli@latest device:create` and build with `--profile preview` instead.
4. For repeat iOS builds, add an Expo access token as the GitHub Actions secret
   `EXPO_TOKEN`. Run **Build iOS app** with the profile you configured. The signed
   job queues the build on EAS. Check the linked EAS build for the final result.

These commands do not submit to stores. Keep signing material out of Git.
With local versioning, retain the updated build numbers for the next release.

## Web

1. In GitHub, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Go to **Actions → Publish web app → Run workflow**.

The web version keeps its data in that browser, so it is separate from the phone app until
backup sync arrives. Use **Settings → Backup and Excel** to move data between them.

## Desktop and your phone

The Windows app keeps its own data. To move your plan between phone and PC, save a backup on one
and restore it on the other. Automatic sync through your iCloud Drive or Google Drive folder is
planned for version 1.1.
