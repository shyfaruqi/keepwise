<p align="center">
  <img src="assets/brand/keepwise-logo.svg" width="320" alt="Keepwise">
</p>

<p align="center"><strong>Know how much you can safely spend, after every bill is covered.</strong></p>

---

Keepwise is a free, open source phone app for iPhone and Android. You enter your bills,
credit cards, loans and paychecks once. Then, whenever you type in what's in your bank
account, Keepwise looks ahead, finds the tightest point before money comes in, and tells you
one number: **how much is safe to use today.**

## What it will do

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

## Status

Early planning. The first release targets iPhone and Android. A web version and browser
extension may follow.

## Tech

- React Native with Expo (TypeScript), one codebase for iPhone and Android
- SQLite on the device
- Backup to iCloud (iPhone) or Google Drive (Android)
- Optional bank link later: a small ASP.NET Core service with Plaid

## Contributing

Issues and pull requests are welcome. Please open an issue to discuss larger changes first.

Keepwise gives guidance, not financial advice.

## License

Keepwise is licensed under the [Apache License 2.0](LICENSE). You are free to use, change and
share the code, including commercially.

The Keepwise name, logo and icon are not covered by the license (see [NOTICE](NOTICE)). If you
publish your own build, please give it a different name and icon.
