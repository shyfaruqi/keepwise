# Release Mirva from your Mac

## First release

1. Open a current stable Xcode, finish installing iOS support and sign in
   under **Xcode → Settings → Apple Accounts**. Choose the paid Apple
   Developer team that should publish Mirva. Check the seller name and
   pending agreements before registering the app.
2. In [Identifiers](https://developer.apple.com/account/resources/identifiers/list),
   register an explicit App ID for `app.mirva` if your team doesn't already
   own it. Mirva uses local reminders. Leave remote push and iCloud
   capabilities off. If the ID is unavailable, change only
   `expo.ios.bundleIdentifier` in app.json to an available ID your team owns
   before generating the workspace. Keep Android's package unchanged.
3. In [App Store Connect](https://appstoreconnect.apple.com/apps), choose
   **Apps → + → New App**. Select iOS, Mirva (subject to availability),
   English (US), the same bundle ID and a unique internal SKU such as
   `MIRVA-IOS-001`. Match the store version to `expo.version` (initially
   `0.1.0`). Confirm the team matches Xcode.

## Build and sign

Use Node.js 22.13+ on the 22.x line and CocoaPods. With Homebrew,
install missing tools with `brew install node@22 cocoapods` and put
`$(brew --prefix node@22)/bin` on your PATH if necessary. Check
`node -v`, `pod --version` and `xcodebuild -version` in Terminal.

For a fresh checkout run

```sh
git clone https://github.com/shyfaruqi/mirva.git
cd mirva
npm ci
npm run ios:xcode
```

For an existing clean checkout, switch to main and run `git pull --ff-only`
instead of cloning. The last command generates the iOS project, installs
pods and opens `ios/Mirva.xcworkspace`. Keep native settings in app.json
and config plugins because Expo can regenerate the ignored ios directory.
Do not commit certificates or provisioning profiles.

1. Select the **Mirva** project and **Mirva** target. Under **Signing &
   Capabilities**, enable **Automatically manage signing** and select the
   publishing team. Check the bundle ID, version and build (initially 1).
   Use a fresh build number for subsequent uploads by incrementing
   `expo.ios.buildNumber` and rerunning `npm run ios:xcode`.
2. Select **Product → Scheme → Edit Scheme → Run → Release** for a
   standalone test. Run on iPhone and iPad simulators. Choose **Try it with
   sample data**, open Calendar, preview and discard a purchase and check
   the Privacy policy link in Settings. On a test device verify offline
   relaunch, reminders, file export and restore using disposable data.
3. Capture the app with Simulator's **File → Save Screen** for both device
   families, using sample data. Check [Apple's current screenshot sizes](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications).
4. Select **Any iOS Device (arm64)** or a connected iPhone as destination.
   Confirm **Archive** uses **Release**. Choose **Product → Archive**.
   In Organizer, select the archive, validate it, then use **Distribute
   App → App Store Connect → Upload** with automatic signing. Check the
   version and build shown by Organizer and wait for processing in App
   Store Connect. Test that uploaded build using internal TestFlight.

## Submit for review

Select the processed build for the matching iOS version. Complete the
description, keywords, screenshots, copyright, age rating, content rights,
pricing, regions and review contact. Suggested category is Finance.
Confirm the seller and support contact before using these public links.

* [Support URL](https://github.com/shyfaruqi/mirva/blob/main/SUPPORT.md)
* [Privacy policy URL](https://github.com/shyfaruqi/mirva/blob/main/PRIVACY-IOS.md)
* Suggested subtitle — Plan bills between paydays
* Review notes — No login or bank connection is required. Select “Try it
  with sample data” on the opening screen to explore a household plan.
  Choose “Try a purchase” to see how a purchase affects projected balances.
  Reminders are optional and run locally.

Review App Privacy for the submitted build including SDKs. Mirva processes
plans on device and users choose export destinations. The current app
config declares no non-exempt encryption. Verify both answers for the
archive and complete any compliance prompts. Choose manual or automatic
release, then **Add for Review → Submit for Review**. Check the submission
status in App Review.

[Expo's Xcode instructions](https://docs.expo.dev/submit/ios-manual/)
and [Apple's submission guide](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app/)
cover the full workflow.
