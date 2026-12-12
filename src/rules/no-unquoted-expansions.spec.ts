/**
 * @fileoverview Tests for the no-unquoted-expansions rule.
 */

import { RuleTester } from "eslint";
import { ShellLanguage } from "../languages/shell-language.js";
import rule from "./no-unquoted-expansions.js";

const ruleTester = new RuleTester({
	plugins: {
		shell: {
			languages: { bash: new ShellLanguage() },
		},
		// eslint-disable-next-line @typescript-eslint/no-explicit-any -- plugin shape is validated by ESLint at runtime.
	} as any,
	language: "shell/bash",
});

ruleTester.run("no-unquoted-expansions", rule as never, {
	valid: [
		// Quoted expansions
		'echo "$var"',
		'echo "${var}"',
		'echo "$(pwd)"',
		'cp "$src" "$dest"',
		'for f in "$@"; do echo "$f"; done',
		// Safe special parameters
		"echo $?",
		"echo $$",
		"echo $#",
		"echo $!",
		"echo $-",
		"echo ${#arr}",
		// Assignments don't word-split
		"x=$y",
		"x=$(pwd)",
		// [[ ]] doesn't word-split
		"[[ $x == foo ]]",
		// Case discriminants don't word-split
		"case $x in a) ;; esac",
		// Arithmetic contexts don't word-split
		"echo $((x + 1))",
		// Heredoc delimiters and herestrings
		"cat <<< $var",
		// Alternate values that are quoted or can't split
		'echo ${var:+"$var"}',
		'echo ${var+"$var"}',
		'echo ${var:+"--name=$var"}',
		"echo ${var:+--verbose}",
		"echo ${var:+}",
		'for f in ${files:+"$files"}; do echo "$f"; done',
		'echo ${flag:+"two words"}',
		"echo ${flag:+'two words'}",
		"echo ${flag:+two\\ words}",
		'echo ${flag+"*.txt"}',
		'echo ${flag:+"@(a|b)"}',
		// Escaped characters don't form an extended glob
		"echo ${flag:+@\\ (a|b)}",
		"echo ${flag:+\\@(a|b)}",
		"echo ${flag:+@'x'(a|b)}",
		// Alternate values of safe special parameters
		"echo ${?:+--verbose}",
		'echo ${#:+"$out"}',
		// Default values of safe special parameters that can't split
		"echo ${?:-0}",
		"echo ${!:-none}",
		'echo ${!:-"two words"}',
	],
	invalid: [
		{
			code: "echo ${flag:+two words}",
			output: null,
			errors: [
				{
					messageId: "unquotedAlternateValue",
					data: { expansion: "${flag:+two words}" },
					line: 1,
					column: 6,
					endLine: 1,
					endColumn: 24,
				},
			],
		},
		{
			code: "echo ${flag+*.txt}",
			output: null,
			errors: [
				{
					messageId: "unquotedAlternateValue",
					data: { expansion: "${flag+*.txt}" },
					line: 1,
					column: 6,
					endLine: 1,
					endColumn: 19,
				},
			],
		},
		{
			code: "echo ${flag:+-o $out}",
			output: null,
			errors: [
				{
					messageId: "unquotedAlternateValue",
					data: { expansion: "${flag:+-o $out}" },
					line: 1,
					column: 6,
					endLine: 1,
					endColumn: 22,
				},
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "$out" },
					line: 1,
					column: 17,
					endLine: 1,
					endColumn: 21,
				},
			],
		},
		{
			// Extended glob patterns expand to file names when `extglob` is enabled
			code: "echo ${flag:+@(a|b)}",
			output: null,
			errors: [
				{
					messageId: "unquotedAlternateValue",
					data: { expansion: "${flag:+@(a|b)}" },
					line: 1,
					column: 6,
					endLine: 1,
					endColumn: 21,
				},
			],
		},
		{
			code: "echo ${flag+!(*.md)}",
			output: null,
			errors: [
				{
					messageId: "unquotedAlternateValue",
					data: { expansion: "${flag+!(*.md)}" },
					line: 1,
					column: 6,
					endLine: 1,
					endColumn: 21,
				},
			],
		},
		{
			code: "echo ${?:+$out}",
			output: 'echo ${?:+"$out"}',
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "$out" },
					line: 1,
					column: 11,
					endLine: 1,
					endColumn: 15,
				},
			],
		},
		{
			code: "echo ${?:+*.txt}",
			output: null,
			errors: [
				{
					messageId: "unquotedAlternateValue",
					data: { expansion: "${?:+*.txt}" },
					line: 1,
					column: 6,
					endLine: 1,
					endColumn: 17,
				},
			],
		},
		{
			// Empty quotes don't stop an extended glob: `@''(a|b)` is `@(a|b)`
			code: "echo ${flag:+@''(a|b)}",
			output: null,
			errors: [
				{
					messageId: "unquotedAlternateValue",
					data: { expansion: "${flag:+@''(a|b)}" },
					line: 1,
					column: 6,
					endLine: 1,
					endColumn: 23,
				},
			],
		},
		{
			code: 'echo ${flag:+@""(a|b)}',
			output: null,
			errors: [
				{
					messageId: "unquotedAlternateValue",
					data: { expansion: '${flag:+@""(a|b)}' },
					line: 1,
					column: 6,
					endLine: 1,
					endColumn: 23,
				},
			],
		},
		{
			// `$!` is unset when no background job has run
			code: "echo ${!:-two words}",
			output: 'echo "${!:-two words}"',
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "${!:-two words}" },
					line: 1,
					column: 6,
					endLine: 1,
					endColumn: 21,
				},
			],
		},
		{
			code: "echo ${flag:+${!:-two words}}",
			output: 'echo ${flag:+"${!:-two words}"}',
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "${!:-two words}" },
					line: 1,
					column: 14,
					endLine: 1,
					endColumn: 29,
				},
			],
		},
		{
			code: "echo ${!:-$out}",
			output: 'echo ${!:-"$out"}',
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "$out" },
					line: 1,
					column: 11,
					endLine: 1,
					endColumn: 15,
				},
			],
		},
		{
			code: "echo ${var:+$var}",
			output: 'echo ${var:+"$var"}',
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "$var" },
					line: 1,
					column: 13,
					endLine: 1,
					endColumn: 17,
				},
			],
		},
		{
			code: "echo ${var+$(pwd)}",
			output: 'echo ${var+"$(pwd)"}',
			errors: [
				{
					messageId: "unquotedCommandSubstitution",
					line: 1,
					column: 12,
					endLine: 1,
					endColumn: 18,
				},
			],
		},
		{
			code: "echo ${var:+--name=$var}",
			output: null,
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "$var" },
					line: 1,
					column: 20,
					endLine: 1,
					endColumn: 24,
				},
			],
		},
		{
			code: "echo ${var:-$other}",
			output: 'echo "${var:-$other}"',
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "${var:-$other}" },
					line: 1,
					column: 6,
					endLine: 1,
					endColumn: 20,
				},
			],
		},
		{
			code: "echo $var",
			output: 'echo "$var"',
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "$var" },
					line: 1,
					column: 6,
					endLine: 1,
					endColumn: 10,
				},
			],
		},
		{
			code: "echo ${var}",
			output: 'echo "${var}"',
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "${var}" },
					line: 1,
					column: 6,
					endLine: 1,
					endColumn: 12,
				},
			],
		},
		{
			// The message quotes the expansion as written
			code: "echo ${arr[@]}",
			output: 'echo "${arr[@]}"',
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "${arr[@]}" },
					line: 1,
					column: 6,
					endLine: 1,
					endColumn: 15,
				},
			],
		},
		{
			code: "echo ${var:-default}",
			output: 'echo "${var:-default}"',
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "${var:-default}" },
					line: 1,
					column: 6,
					endLine: 1,
					endColumn: 21,
				},
			],
		},
		{
			code: "echo $@",
			output: 'echo "$@"',
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "$@" },
					line: 1,
					column: 6,
					endLine: 1,
					endColumn: 8,
				},
			],
		},
		{
			code: "echo $1",
			output: 'echo "$1"',
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "$1" },
					line: 1,
					column: 6,
					endLine: 1,
					endColumn: 8,
				},
			],
		},
		{
			code: "rm $(ls)",
			output: 'rm "$(ls)"',
			errors: [
				{
					messageId: "unquotedCommandSubstitution",
					line: 1,
					column: 4,
					endLine: 1,
					endColumn: 9,
				},
			],
		},
		{
			// Expansion in the command-name position
			code: "$cmd --help",
			output: '"$cmd" --help',
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "$cmd" },
					line: 1,
					column: 1,
					endLine: 1,
					endColumn: 5,
				},
			],
		},
		{
			// Mixed word: report but do not autofix
			code: "echo prefix$var",
			output: null,
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "$var" },
					line: 1,
					column: 12,
					endLine: 1,
					endColumn: 16,
				},
			],
		},
		{
			code: "for f in $files; do echo ok; done",
			output: 'for f in "$files"; do echo ok; done',
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "$files" },
					line: 1,
					column: 10,
					endLine: 1,
					endColumn: 16,
				},
			],
		},
		{
			code: "cat > $out",
			output: 'cat > "$out"',
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "$out" },
					line: 1,
					column: 7,
					endLine: 1,
					endColumn: 11,
				},
			],
		},
		{
			code: "cp $a $b",
			output: 'cp "$a" "$b"',
			errors: [
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "$a" },
					line: 1,
					column: 4,
					endLine: 1,
					endColumn: 6,
				},
				{
					messageId: "unquotedParameterExpansion",
					data: { expansion: "$b" },
					line: 1,
					column: 7,
					endLine: 1,
					endColumn: 9,
				},
			],
		},
	],
});
