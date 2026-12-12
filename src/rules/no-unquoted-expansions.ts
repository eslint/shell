/**
 * @fileoverview Rule to require quoting expansions that undergo word
 * splitting and globbing.
 */

//------------------------------------------------------------------------------
// Imports
//------------------------------------------------------------------------------

import type { ShellRuleDefinition, WordNode, WordPartNode } from "../types.js";
import { startsWithCommand } from "./utils.js";

//------------------------------------------------------------------------------
// Helpers
//------------------------------------------------------------------------------

/**
 * Parameters that always expand to values that cannot split, so quoting is
 * unnecessary.
 */
const SAFE_PARAMETERS = new Set(["?", "$", "!", "#", "-"]);

/**
 * Operators of the "use alternate value" expansion. `${var:+word}` expands
 * to `word` or to nothing, so it's `word` that needs quoting.
 */
const ALTERNATE_VALUE_OPERATORS = new Set(["+", ":+"]);

/**
 * Operators of the "use default value" expansion. `${var:-word}` expands to
 * `word` when the parameter is unset (or empty, with `:`).
 */
const DEFAULT_VALUE_OPERATORS = new Set(["-", ":-", "=", ":="]);

/**
 * Text that makes unquoted text split (whitespace) or glob (`*`, `?`, `[`,
 * and the extended glob operators `+(`, `@(` and `!(`) after expansion.
 */
const SPLIT_OR_GLOB_CHARS = /[\s*?[]|[+@!]\(/u;

/**
 * Checks whether a word has unquoted text that the shell would split or glob.
 * Escaped characters such as `\ ` are skipped because they don't split.
 * Extended glob patterns such as `@(a|b)` count too, because they expand to
 * matching file names when `extglob` is enabled. Inside `${...}` the parser
 * keeps them as literal text, elsewhere as `ExtendedGlob` parts.
 * @param word The word to check.
 * @returns `true` if the word has unquoted text that splits or globs.
 */
function hasSplittingText(word: WordNode): boolean {
	/*
	 * Join the parts into one string, because an extended glob can span
	 * parts: `@''(a|b)` is still `@(a|b)`. Escaped characters and other
	 * parts become `_`, so they can't split, glob, or join into `@(`.
	 */
	let text = "";

	for (const part of word.parts) {
		if (part.type === "ExtendedGlob") {
			return true;
		}

		if (part.type === "Literal") {
			text += part.value.replace(/\\./gsu, "_");
		} else if (!isEmptyQuotes(part)) {
			text += "_";
		}
	}

	return SPLIT_OR_GLOB_CHARS.test(text);
}

/**
 * Checks whether a word part is an empty quoted string, such as `''` or `""`.
 * @param part The word part to check.
 * @returns `true` if the part is empty quotes.
 */
function isEmptyQuotes(part: WordPartNode): boolean {
	return (
		(part.type === "SingleQuotedString" && part.value === "") ||
		(part.type === "DoubleQuotedString" && part.parts.length === 0)
	);
}

/** Heredoc-style redirect operators whose targets never word-split. */
const NON_SPLITTING_REDIRECTS = new Set(["<<", "<<-", "<<<"]);

//------------------------------------------------------------------------------
// Rule Definition
//------------------------------------------------------------------------------

const rule: ShellRuleDefinition<{
	MessageIds:
		| "unquotedParameterExpansion"
		| "unquotedCommandSubstitution"
		| "unquotedAlternateValue";
}> = {
	meta: {
		type: "problem",
		docs: {
			description:
				"Require quoting parameter expansions and command substitutions that are subject to word splitting",
			recommended: true,
			url: "https://github.com/eslint/shell/blob/main/docs/rules/no-unquoted-expansions.md",
		},
		fixable: "code",
		schema: [],
		messages: {
			unquotedParameterExpansion:
				'Double quote "{{expansion}}" to prevent word splitting and globbing.',
			unquotedCommandSubstitution:
				"Quote this command substitution to prevent word splitting.",
			unquotedAlternateValue:
				'Double quote the alternate value in "{{expansion}}" to prevent word splitting and globbing.',
		},
	},

	create(context) {
		const { sourceCode } = context;

		function checkWord(word: WordNode, isForWord = false): void {
			for (const part of word.parts) {
				if (
					part.type !== "ParameterExpansion" &&
					part.type !== "CommandSubstitution"
				) {
					continue;
				}

				if (part.type === "ParameterExpansion") {
					if (part.lengthOf) {
						continue;
					}

					const isAlternateValue =
						part.operator !== null &&
						ALTERNATE_VALUE_OPERATORS.has(part.operator);

					/*
					 * Safe parameters never split, but `${?:+word}` and
					 * `${!:-word}` can expand to `word`. Alternate values are
					 * checked below, and default values are checked here.
					 */
					if (!isAlternateValue && SAFE_PARAMETERS.has(part.name)) {
						const defaultWord =
							part.operator !== null &&
							DEFAULT_VALUE_OPERATORS.has(part.operator)
								? part.word
								: null;

						// Report the expansion only if its default value is
						// unquoted text that splits or globs.
						if (!defaultWord || !hasSplittingText(defaultWord)) {
							if (defaultWord) {
								checkWord(defaultWord, isForWord);
							}

							continue;
						}
					}

					if (isAlternateValue) {
						if (part.word) {
							// Quoting the whole expansion would change its meaning
							// when the parameter is unset, so there's no autofix.
							if (hasSplittingText(part.word)) {
								context.report({
									node: part,
									messageId: "unquotedAlternateValue",
									data: {
										expansion: sourceCode.getText(part),
									},
								});
							}

							checkWord(part.word, isForWord);
						}

						continue;
					}
				}

				// Only offer a fix when the expansion is the entire word.
				const isWholeWord =
					word.parts.length === 1 &&
					word.start === part.start &&
					word.end === part.end;
				const isLsIteration =
					isForWord &&
					part.type === "CommandSubstitution" &&
					startsWithCommand(part.body, "ls");

				context.report({
					node: part,
					messageId:
						part.type === "ParameterExpansion"
							? "unquotedParameterExpansion"
							: "unquotedCommandSubstitution",
					data:
						part.type === "ParameterExpansion"
							? { expansion: sourceCode.getText(part) }
							: {},
					fix:
						isWholeWord && !isLsIteration
							? fixer =>
									fixer.replaceText(
										word,
										`"${sourceCode.getText(word)}"`,
									)
							: undefined,
				});
			}
		}

		return {
			Command(node) {
				if (node.name) {
					checkWord(node.name);
				}

				for (const argument of node.arguments) {
					checkWord(argument);
				}
			},

			ForStatement(node) {
				for (const word of node.words) {
					checkWord(word, true);
				}
			},

			Redirect(node) {
				if (
					node.target &&
					!NON_SPLITTING_REDIRECTS.has(node.operator)
				) {
					checkWord(node.target);
				}
			},
		};
	},
};

export default rule;
