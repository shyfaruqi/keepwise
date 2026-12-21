# Building Keepwise in the cloud

Every pull request and every push to `main` builds the apps on GitHub's servers. Nothing needs
to be installed on your computer.

| App | Workflow | What you get | Setup needed |
|---|---|---|---|
| Checks | **Check** | Lint, typecheck, tests, web build and browser checks | None |
| Android | **Build apps → Android** | `keepwise-android-apk` (install on any Android phone) | None |
| Windows | **Build apps → Windows** | `keepwise-windows-installer` (`.msi`, `.exe` and [MSIX](STORE.md)) | None |
| iPhone | **Build iPhone app (EAS)** | A build on expo.dev you can install with TestFlight or ad hoc | Apple Developer account, Expo account, `EXPO_TOKEN` secret |
| Web | **Publish web app** | The app at `https://<user>.github.io/keepwise/` | Turn on GitHub Pages |

## Getting the Android and Windows apps

1. Open the repository on GitHub and go to **Actions**.
2. Click the latest **Build apps** run (green check).
3. Scroll to **Artifacts** and download `keepwise-android-apk` or `keepwise-windows-installer`.
4. Unzip it.
   - **Android:** copy the `.apk` to your phone and open it. Allow "install unknown apps" when asked.
   - **Windows:** run the `.exe` or `.msi`. Windows SmartScreen may warn that the publisher is
     unknown, because the installer is not code-signed yet. Click **More info → Run anyway**.

The Android build is signed with a test key, which is fine for your own phones. Publishing to
Google Play needs a real upload key (EAS can create and store one).

## iPhone (one-time setup)

Apple only lets signed apps onto iPhones, and signing needs an Apple Developer account ($99 a year).

1. Create a free account at expo.dev.
2. On any computer with Node installed, run `npx eas-cli login`, then `npx eas-cli init` in this
   folder. Commit the `projectId` it adds to `app.json`.
3. Run `npx eas-cli credentials` once and sign in with your Apple account so EAS can create the
   certificates.
4. Create an access token at expo.dev → Account settings → Access tokens, and add it to the GitHub
   repository as a secret named `EXPO_TOKEN`.
5. In GitHub, go to **Actions → Build iPhone app (EAS) → Run workflow**.

## Web

1. In GitHub, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Go to **Actions → Publish web app → Run workflow**.

The web version keeps its data in that browser, so it is separate from the phone app until
backup sync arrives. Use **Settings → Backup and Excel** to move data between them.

## Desktop and your phone

The Windows app keeps its own data. To move your plan between phone and PC, save a backup on one
and restore it on the other. Automatic sync through your iCloud Drive or Google Drive folder is
planned for version 1.1.
