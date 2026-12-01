# Contributing to dynamic-table-pkg

Thanks for helping. Bug reports, documentation fixes, new features and tests are all welcome.

Please read and follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to contribute

- **Report a bug:** [open a bug report](https://github.com/HassanAarish/dynamic-table-pkg/issues/new?template=bug_report.yml). Include the package version, your React version, and a small code example that shows the problem.
- **Suggest a feature:** [open a feature request](https://github.com/HassanAarish/dynamic-table-pkg/issues/new?template=feature_request.yml). Describe the problem you're trying to solve, not only the solution you have in mind.
- **Ask a question:** open an issue with your question.
- **Send a pull request:** see below. For anything larger than a small fix, open an issue first so we can agree on the approach before you spend time on it.
- **Report a security problem:** do **not** open a public issue. Follow [SECURITY.md](SECURITY.md).

## Development setup

You need **Node.js 22.22 or newer** and npm (the repo includes an `.nvmrc`, so `nvm use` picks the right version).

```bash
# 1. Fork the repo on GitHub, then clone your fork
git clone https://github.com/<your-username>/dynamic-table-pkg.git
cd dynamic-table-pkg

# 2. Install dependencies
npm install

# 3. Check everything works
npm run typecheck
npm test
npm run build
```

### Useful scripts

| Command              | What it does                                         |
| :------------------- | :--------------------------------------------------- |
| `npm run build`      | Builds the package into `dist/` (JS, types and CSS) |
| `npm test`           | Runs the test suite once                            |
| `npm run test:watch` | Runs tests in watch mode while you work             |
| `npm run typecheck`  | Type-checks the project with TypeScript             |

### Trying your changes in a real app

```bash
npm run build
npm pack                      # creates dynamic-table-pkg-<version>.tgz
cd ../your-test-app
npm install ../dynamic-table-pkg/dynamic-table-pkg-<version>.tgz
```

### Project layout

```
src/
  index.ts                      # Public entry point: everything exported from here is public API
  global.css                    # Styles (Tailwind CSS v4), built to dist/dynamic-table-pkg.css
  types/index.ts                # Public TypeScript types
  components/
    DynamicTable/               # Table component + tests
    Pagination/                 # Pagination component
```

## Pull request process

1. Create a branch from `main` with a short descriptive name, such as `fix/empty-page-after-filter` or `feat/column-sorting`.
2. Make your change and keep the pull request focused on one thing.
3. Add or update tests in a `*.test.tsx` file next to the component.
4. If you change the public API or behaviour, update `README.md`.
5. Add a line to the `[Unreleased]` section of [CHANGELOG.md](CHANGELOG.md) under `Added`, `Changed`, `Fixed`, `Removed` or `Deprecated`.
6. Make sure `npm run typecheck`, `npm test` and `npm run build` all pass. CI runs the same checks on every pull request.
7. Open the pull request and fill in the template.

A maintainer will review it. Please be patient. This is maintained in spare time.

### Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(optional scope): <short summary>
```

Common types: `feat` (new feature), `fix` (bug fix), `docs`, `style`, `refactor`, `test`, `build`, `chore`.

Examples:

```
feat(pagination): allow hiding the page-size selector
fix(table): reset to the last page when data shrinks
docs: add server-side pagination example
```

Mark breaking changes with `!` after the type (`feat!: ...`) and explain them in the commit body.

## Coding guidelines

- Write TypeScript with `strict` mode. Avoid `any` in new public types.
- Don't add runtime dependencies without discussing it first. The package should stay small. `react` and `react-dom` are peer dependencies.
- Styles must only affect this package's own elements (classes prefixed `dt-`, or Tailwind utilities on our own markup). Never add global selectors such as `body`, `button` or `*`.
- Keep components accessible: use semantic table markup, `aria-*` labels on controls, and keyboard-usable buttons.

## Versioning and releases (maintainers)

The project follows [Semantic Versioning](https://semver.org/):

- **MAJOR** (`1.0.0` → `2.0.0`): breaking changes to props, exports or styles.
- **MINOR** (`0.1.0` → `0.2.0`): new backwards-compatible features.
- **PATCH** (`0.1.0` → `0.1.1`): backwards-compatible bug fixes.

While the version is `0.x`, minor releases may still contain breaking changes. They will always be listed in the changelog.

Release steps:

1. In `CHANGELOG.md`, rename `[Unreleased]` to the new version and today's date, add a fresh empty `[Unreleased]` section, and update the comparison links at the bottom.
2. Commit the changelog: `git commit -am "docs: changelog for vX.Y.Z"`.
3. Bump the version, which also creates a commit and a `vX.Y.Z` git tag: `npm version patch|minor|major`.
4. Push the commit and tag: `git push --follow-tags`.
5. On GitHub, create a release for the `vX.Y.Z` tag, paste in the changelog entry, and click **Publish release**.

Publishing the release starts the [Publish to npm](.github/workflows/publish.yml) workflow. It checks that the tag matches the version in `package.json`, runs the type check and tests, builds, and publishes to npm through [trusted publishing](https://docs.npmjs.com/trusted-publishers), with no npm token needed. Follow it in the **Actions** tab. If it fails, nothing is published; fix the problem and use **Re-run jobs**.

Dependency updates come in automatically as Dependabot pull requests every Monday (see `.github/dependabot.yml`). Merge them once CI is green.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
