<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/Mirva-dark.svg">
    <img src="assets/brand/Mirva.svg" width="280" alt="Mirva">
  </picture>
</p>

<p align="center"><strong>Know how much you can safely spend, after every bill is covered.</strong></p>

---

Mirva is a free, open source app for iPhone, Android, Windows and the web. You enter your bills,
credit cards, loans and paychecks once. Then, whenever you type in what's in your bank
account, Mirva looks ahead, finds the tightest point before money comes in, and tells you
one number: **how much is safe to use today.**

## What it does

- **Safe to use:** one clear number, plus what to keep and by which date.
- **Any pay schedule:** weekly, every two weeks, twice a month, monthly or one-off, for
  everyone in the household. Paycheck amounts can change on a date you set, for example
  after hitting the Social Security tax cap and again on January 1.
- **Bills, cards and loans:** due dates, balances, interest rates and payments left, with a
  payoff calendar showing when each one ends.
- **Where extra money goes:** suggestions ranked by interest rate, so higher-cost debt gets
  paid first and savings get what's left.
- **Share with family:** send the current number to your family from your phone's share sheet.
- **Private by design.** Your plans stay on this device. Export an unencrypted copy to your own drive when needed. No Mirva account or server.
- **Household plans.** Keep separate checking accounts, record completed transfers and reconcile individual payments.
- **Try a purchase.** Compare balances and low points before saving a purchase or deposit.
- **Shared folders.** Invite family members through OneDrive, Google Drive or iCloud Drive. In a compatible desktop browser, choose a synced folder in Share plan, save a revision and check for updates. Elsewhere, use the system file picker. Review and import a copy as a new account. There is no automatic cross-device merge.
- **Bank linking (optional, later):** for people who want balances filled in automatically.

- **Backup and Excel:** save a backup file and an Excel workbook (Summary, Bills, Cards,
  Card payments, Paychecks, Savings, History) to iCloud Drive, Google Drive or your PC.

## Moving from Keepwise

Before uninstalling Keepwise, save a JSON backup from Settings → Backup and Excel.
Mirva uses new mobile and desktop application identifiers, so the operating system may give it a separate data folder.
In Mirva, choose Restore from a backup, review the accounts and confirm. Check your balances before removing the old app.
The web app reuses the existing plan when opened on the same browser origin. Both backup formats are accepted.

## Status

See the [interactive screen studies](docs/mockups.html) and [Windows Store build notes](docs/STORE.md). See [docs/BUILDING.md](docs/BUILDING.md) to get the
Android app, the Windows installer or the web version from the cloud builds.

## Tech

- React Native with Expo (TypeScript): one codebase for iPhone, Android and web
- Windows desktop: the web build wrapped with [Tauri](https://tauri.app) (small installer, uses
  the Edge WebView2 already on Windows)
- The forecast engine (`src/core`) is plain TypeScript with unit tests, shared by every platform
- SQLite on native phones and IndexedDB on web and Windows store versioned snapshots. The legacy plan is validated on migration. A JSON backup includes all accounts. Excel covers the active account.
- Optional bank link later: a small ASP.NET Core service with Plaid

## Run it yourself

```bash
npm install
npm run web          # in a browser
npm test             # financial domain and backup tests
npm run lint
npm run typecheck
npm run build:web
node tests/web.cjs   # Windows Edge or installed Playwright Chromium
npm run desktop:dev  # Windows desktop window (needs Rust)
```

## Contributing

Issues and pull requests are welcome. Please open an issue to discuss larger changes first.

Mirva gives guidance, not financial advice.

## License

Mirva is licensed under the [Apache License 2.0](LICENSE). You are free to use, change and
share the code, including commercially.

The Mirva name, logo and icon are not covered by the license (see [NOTICE](NOTICE)). If you
publish your own build, please give it a different name and icon.
