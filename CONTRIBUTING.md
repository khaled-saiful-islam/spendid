# Contributing to Spendid

Spendid shows people what they can safely spend today. People trust it with their money life, so numbers have to be right and private data stays private.

## Set up

You need Docker and `make`.

```bash
git clone https://github.com/khaled-saiful-islam/spendid.git && cd spendid
make up        # the first start takes a few minutes. Then open http://localhost:8600
make demo      # demo people with a month of spending
```

Sign in as `maya` with the password `demo1234`. The README lists the [other accounts](README.md#test-accounts). Emails that the app sends in development arrive at http://localhost:8604.

You need an AI key only for Ask Spendid, voice and reading receipts. Everything else works without one.

## Find something to do

- Issues marked [good first issue](https://github.com/khaled-saiful-islam/spendid/labels/good%20first%20issue) are small and say where to look.
- Do you speak Malay? Better wording in `apps/web/src/i18n/ms/` is always welcome. [How translations work](docs/language.md).
- For something bigger, open an issue first, so we can agree on it before you spend time.

## Rules that matter most

1. **Money is whole numbers.** Store the smallest unit plus the currency, and use `toMinor` and `formatMinor` from `@spendid/shared`. Never do sums with decimals.
2. **Admins never see anyone's spending.** A test fails the build if admin code reads those tables.
3. **Sharing needs both people to agree,** and either can pause it.
4. **Ask Spendid never makes up a number.** Answers about money come from real data, or it says it doesn't know.
5. **No real spending data** in tests, screenshots or issues. Use the demo people.
6. **Wrap new screen text in `t()`** and add the Malay line.

[More about privacy](docs/privacy-and-data.md).

## Send a change

1. Make a branch from `main`.
2. Write a test, then the code.
3. Run these one at a time, because they share a database:

   ```bash
   make fix         # fixes the style
   make check       # lint and format
   make typecheck
   make test
   make e2e         # when you change a screen. Needs make up and make demo
   ```

4. Update the page in `docs/` if the behaviour changed.
5. Open a pull request that says what changed and why. Add a screenshot of the phone size if it's a screen.

Commit messages look like `fix: a bill due today counts as due`.

## Found a security problem?

Please don't open a public issue. Write to the owner privately through their [GitHub profile](https://github.com/khaled-saiful-islam).
