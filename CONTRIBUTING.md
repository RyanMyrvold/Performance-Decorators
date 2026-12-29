# Contributing

For anything beyond a small fix, please open an issue first so we can agree on the approach.

## Setup

You need Node.js 22 or later.

```bash
npm install
npm test                 # type-check and run the tests
npm run test:coverage    # the same, and require full coverage (needs Node.js 24 or later)
npm run lint             # check style and formatting
npm run lint:fix         # fix what can be fixed automatically
npm run build            # compile to dist/
npm run test:consumer    # after a build, type-check code that uses the package
```

## Guidelines

- Name each file after what it exports, and mirror `src/` in `tests/`.
- Build decorators with `createWrapper`, which handles standard decorators and `experimentalDecorators`.
- Decorators that only report must never change what a method returns or throws. Use `observe` to follow a call and
  `notify` to run the user's handler.
- Show how each decorator is used in `tests/consumer/valid.ts`, and what it must reject in `tests/consumer/invalid.ts`.
- Branch from `main` and open the pull request against `main`.

Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
