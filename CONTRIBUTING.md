# Contributing

For anything beyond a small fix, please open an issue first so we can agree on the approach.

## Setup

You need Node.js 22.12 or later.

```bash
npm install
npm test             # type-check and run the tests
npm run lint         # check style and formatting
npm run lint:fix     # fix what can be fixed automatically
npm run build        # compile to dist/
```

## Guidelines

- Name each file after what it exports, and mirror `src/` in `tests/`.
- Decorators that only report must never change what the method returns or throws. Use `observe` to follow a
  call and `notify` to run the user's handler.
- Cover new behaviour and bug fixes with tests.
- Branch from `main` and open the pull request against `main`.

Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
