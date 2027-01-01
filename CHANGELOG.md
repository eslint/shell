# Changelog

## [0.3.0](https://github.com/eslint/shell/compare/shell-v0.2.0...shell-v0.3.0) (2027-01-01)


### ⚠ BREAKING CHANGES

* add `languages` and `dialects` metadata to Shell rules ([#52](https://github.com/eslint/shell/issues/52))

### Bug Fixes

* add `languages` and `dialects` metadata to Shell rules ([#52](https://github.com/eslint/shell/issues/52)) ([a8ec804](https://github.com/eslint/shell/commit/a8ec8040eb33c048ba60d2343c940cc60a2c3a17))
* allow selectors as keys in `ShellRuleVisitor` ([#57](https://github.com/eslint/shell/issues/57)) ([027e0f8](https://github.com/eslint/shell/commit/027e0f88d500663a3c41bdfe7c6edc4355226a7c))

## [0.2.0](https://github.com/eslint/shell/compare/shell-v0.1.2...shell-v0.2.0) (2026-12-11)


### ⚠ BREAKING CHANGES

* `shell/recommended` no longer sets `files` or `language`. Configs that extend it must specify both.
* Stop passing parent to visitor functions during traversal ([#41](https://github.com/eslint/shell/issues/41))

### Features

* remove `files` and `language` from recommended config ([#50](https://github.com/eslint/shell/issues/50)) ([d3b0951](https://github.com/eslint/shell/commit/d3b09510738ee34565363a2acd1882fe1eb8be77))


### Bug Fixes

* `validateLanguageOptions` type signature and add type checks ([#34](https://github.com/eslint/shell/issues/34)) ([bbd3fbd](https://github.com/eslint/shell/commit/bbd3fbd3baca11ba9d1261c99596aa7612d3a780))
* make plugin object assignable to ESLint's `Plugin` type ([#49](https://github.com/eslint/shell/issues/49)) ([a4515ff](https://github.com/eslint/shell/commit/a4515ff7cfd225db1d3935d02e361e6f51ccf68a))
* Stop passing parent to visitor functions during traversal ([#41](https://github.com/eslint/shell/issues/41)) ([a9abdd5](https://github.com/eslint/shell/commit/a9abdd5e0ff45e8f533651706c1c95073eebc2d9))


### Code Refactoring

* Base `ShellLanguageOptions` on core `LanguageOptions` ([#43](https://github.com/eslint/shell/issues/43)) ([ea548b5](https://github.com/eslint/shell/commit/ea548b577147e6d6903d357b309aa10a69b6f5e2))

## [0.1.2](https://github.com/eslint/shell/compare/shell-v0.1.1...shell-v0.1.2) (2026-11-06)


### Bug Fixes

* Bump minor version to trigger new release ([ef7acaf](https://github.com/eslint/shell/commit/ef7acaf5073f7a5bb77e870c99fb738a133f989e))

## [0.1.1](https://github.com/eslint/shell/compare/shell-v0.1.0...shell-v0.1.1) (2026-11-06)


### Bug Fixes

* Remove ShellCheck codes from rule messages ([#26](https://github.com/eslint/shell/issues/26)) ([6aa7b41](https://github.com/eslint/shell/commit/6aa7b418075d5869d1fe354b6569036a29dd65b9))

## 0.1.0 (2026-10-31)


### Features

* add no-backticks rule ([#5](https://github.com/eslint/shell/issues/5)) ([4865716](https://github.com/eslint/shell/commit/4865716bf79a1774b52296fc72ba17e45caba84b))
* add no-expansions-in-single-quotes rule ([#6](https://github.com/eslint/shell/issues/6)) ([c9e7066](https://github.com/eslint/shell/commit/c9e7066ed684bf65d3f3dc4044e2723e89e72651))
* add no-ls-iteration rule ([#9](https://github.com/eslint/shell/issues/9)) ([9843c99](https://github.com/eslint/shell/commit/9843c99ee3d45f23cbfd3a286aa1e3219f2d81f2))
* add no-unquoted-expansions rule ([#7](https://github.com/eslint/shell/issues/7)) ([91c8028](https://github.com/eslint/shell/commit/91c8028098f173dce47a00e9bc18546323e1c314))
* add no-unused-vars rule ([#14](https://github.com/eslint/shell/issues/14)) ([e6e168d](https://github.com/eslint/shell/commit/e6e168dc699ffeee794f7094d21fab21ec7a1d72))
* add no-useless-cat rule ([#10](https://github.com/eslint/shell/issues/10)) ([688ef4d](https://github.com/eslint/shell/commit/688ef4d8e55afce43e80bdab703441309057f822))
* add no-useless-echo rule ([#8](https://github.com/eslint/shell/issues/8)) ([90031e8](https://github.com/eslint/shell/commit/90031e8cdd7a9c57e592c18a3e4a3c21e259db26))
* add no-variables-in-printf-format rule ([#13](https://github.com/eslint/shell/issues/13)) ([a2bf100](https://github.com/eslint/shell/commit/a2bf1002d5be74242a647ce905ecd00bcfc96a18))
* add require-cd-guard rule ([#12](https://github.com/eslint/shell/issues/12)) ([636b122](https://github.com/eslint/shell/commit/636b122cf574c40a69c7a049cb89d6e1e667c8d8))
* add require-read-r rule ([#11](https://github.com/eslint/shell/issues/11)) ([1273743](https://github.com/eslint/shell/commit/127374340e14fc09e9585cccae3e62798a90de2d))
* add shell languages ([#3](https://github.com/eslint/shell/issues/3)) ([b8d4236](https://github.com/eslint/shell/commit/b8d4236968dc17a9be9768603e343623afa1cef0))
* add shell parser ([#2](https://github.com/eslint/shell/issues/2)) ([50cf077](https://github.com/eslint/shell/commit/50cf0777ba47510affa36dc402fd23137ace983f))
