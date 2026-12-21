# AGENTS.md

Guidance for AI coding agents working in this repository.

## Project overview

`@eslint/shell` is an ESLint language plugin for shell scripts, written in TypeScript (ESM). It provides:

- Shell language definitions (`shell/bash`, `shell/posix`, `shell/mksh`) built on `ShellLanguage` and `ShellSourceCode`.
- A parser that wraps [`mvdan-sh`](https://www.npmjs.com/package/mvdan-sh) and translates its tree into an ESTree-style tree.
- ShellCheck-inspired rules and a `recommended` config.

## Repository layout

| Path                  | Contents                                                                                       |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| `src/index.ts`        | Plugin entry: languages, rule registry, `recommended` config                                   |
| `src/languages/`      | `ShellLanguage` and `ShellSourceCode` implementations                                          |
| `src/parser/`         | `parse.ts` (mvdan-sh wrapper and tree translation), `mvdan-sh.d.ts` (types for the dependency) |
| `src/rules/`          | One file per rule, plus shared helpers in `utils.ts`                                           |
| `src/types.ts`        | Node types and `ShellRuleDefinition`                                                           |
| `src/visitor-keys.ts` | Traversal keys for each node type                                                              |
| `docs/rules/`         | One Markdown doc per rule                                                                      |
| `docs/syntax-tree.md` | Reference for the syntax tree format                                                           |
| `tests/`              | Integration tests (`*.test.ts`) that run the plugin through ESLint's `Linter`                  |

Unit tests live next to their sources as `*.spec.ts`.

## Commands

```bash
npm install
npm test               # Vitest: src/**/*.spec.ts and tests/**/*.test.ts
npm run test:types     # tsc type check
npm run lint           # ESLint
npm run lint:unused    # Knip: unused files, exports, and dependencies
npm run lint:types     # Are the Types Wrong: type definitions of the packed package
npm run fmt:check      # Prettier check (npm run fmt to write)
npm run build          # Compile to dist/
```

CI runs `fmt:check`, `lint`, `lint:unused`, `lint:types`, `build`, `test`, and `test:types`. Run all of them before opening a pull request.

## Code conventions

- Prettier formats the code (tabs, ESLint org style). Don't hand-format.
- Source files start with a `@fileoverview` JSDoc block and use `//---` section banners (`Imports`, `Rule Definition`, and so on). Follow the style of nearby files.
- Use `.js` extensions in relative imports (ESM with TypeScript).
- Pre-commit hooks (yorkie + lint-staged) run Prettier and ESLint on staged files. Don't bypass them.

## Syntax tree notes

- Nodes carry only `start`/`end` character offsets, with no `range` or `loc`. In rules, use `sourceCode.getRange(node)` and `sourceCode.getLoc(node)`.
- mvdan-sh reports positions as UTF-8 **byte** offsets. `src/parser/parse.ts` converts them to character offsets. Any new position field must go through that conversion.
- mvdan-sh operator fields are numeric enums. The wrapper derives operator text by slicing the source between child positions rather than keeping enum tables.
- When adding or changing a node type, update `src/types.ts`, `src/visitor-keys.ts`, and `docs/syntax-tree.md` together.
- Visitor functions do not receive a `parent` argument.

## Adding or changing a rule

1. Add `src/rules/<rule-id>.ts`, typed with `ShellRuleDefinition`. Set `meta.docs.description`, `meta.docs.recommended`, and `meta.docs.url` (`https://github.com/eslint/shell/blob/main/docs/rules/<rule-id>.md`).
2. Add `src/rules/<rule-id>.spec.ts` using `RuleTester`, covering every new code path, including fixes and suggestions.
3. Register the rule in `src/index.ts`, and in the `recommended` config if it belongs there.
4. Add `docs/rules/<rule-id>.md`. `tests/rule-docs.test.ts` enforces its format:
    - The first line is `# <rule-id>`, and the third line is `meta.docs.description` followed by a period.
    - Each `Examples of **incorrect** code` / `Examples of **correct** code` heading is followed by a `bash` code block. Those examples are linted, so they must behave as labeled.
5. Add a row to the Rules table in `README.md`.

## Pull requests

Follow the ESLint pull request conventions in
<https://raw.githubusercontent.com/eslint/.github/refs/heads/master/docs/agents/pull-requests.md>.
Read that document before you write a commit message, open a pull request, or comment on one. It covers title and commit message prefixes, description style, scope, test requirements, and the required AI disclosure.

In short:

- Start PR titles and commit messages with `feat:`, `fix:`, `docs:`, `test:`, `perf:`, `refactor:`, `chore:`, or `ci:`. Mark breaking changes with `!` (for example `fix!:`). Release-please builds the changelog from these prefixes.
- Keep each pull request to one unit of work, with tests for all new code paths.
- Disclose AI assistance and name the model, as that document describes. Pull requests that don't will be closed without review.

The linked document is the source of truth. If this summary disagrees with it, follow the linked document.
