<p align="center">
  <img src="assets/brand/keepwise-logo.svg" width="320" alt="Keepwise">
</p>

<p align="center"><strong>Know how much you can safely spend, after every bill is covered.</strong></p>

---

Keepwise is a free, open source app for iPhone, Android, Windows and the web. You enter your bills,
credit cards, loans and paychecks once. Then, whenever you type in what's in your bank
account, Keepwise looks ahead, finds the tightest point before money comes in, and tells you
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
- **Private by design:** your data stays on your phone and backs up to your own iCloud or
  Google Drive. No Keepwise account, no Keepwise server.
- **Bank linking (optional, later):** for people who want balances filled in automatically.

- **Backup and Excel:** save a backup file and an Excel workbook (Summary, Bills, Cards,
  Card payments, Paychecks, Savings, History) to iCloud Drive, Google Drive or your PC.

## Status

Version 0.1, the first working build. See [docs/BUILDING.md](docs/BUILDING.md) to get the
Android app, the Windows installer or the web version from the cloud builds.

## Tech

- React Native with Expo (TypeScript): one codebase for iPhone, Android and web
- Windows desktop: the web build wrapped with [Tauri](https://tauri.app) (small installer, uses
  the Edge WebView2 already on Windows)
- The forecast engine (`src/core`) is plain TypeScript with unit tests, shared by every platform
- Data is stored on the device; backups are a JSON file plus an Excel workbook
- Optional bank link later: a small ASP.NET Core service with Plaid

## Run it yourself

```bash
npm install
npm run web          # in a browser
npm test             # forecast engine tests
npm run desktop:dev  # Windows desktop window (needs Rust)
```

## Contributing

Issues and pull requests are welcome. Please open an issue to discuss larger changes first.

Keepwise gives guidance, not financial advice.

## License

Keepwise is licensed under the [Apache License 2.0](LICENSE). You are free to use, change and
share the code, including commercially.

The Keepwise name, logo and icon are not covered by the license (see [NOTICE](NOTICE)). If you
publish your own build, please give it a different name and icon.
