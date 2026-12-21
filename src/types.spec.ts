/**
 * @fileoverview Type-level tests for the syntax tree definitions.
 */

import { describe, expectTypeOf, it } from "vitest";
import type {
	ShellNode,
	ShellRuleDefinition,
	ShellRuleVisitor,
	CommandNode,
	IdentifierNode,
	ProgramNode,
	StatementNode,
	WordNode,
	WordPartNode,
} from "./types.js";

describe("types", () => {
	it("should type Program nodes", () => {
		const program: ProgramNode = {
			type: "Program",
			start: 0,
			end: 0,
			body: [],
			comments: [],
		};

		expectTypeOf(program.type).toEqualTypeOf<"Program">();
		expectTypeOf(program.body).toEqualTypeOf<StatementNode[]>();
		expectTypeOf(program).toMatchTypeOf<ShellNode>();
	});

	it("should type Command nodes as statements", () => {
		expectTypeOf<CommandNode>().toMatchTypeOf<StatementNode>();
		expectTypeOf<CommandNode["redirects"]>().toBeArray();
	});

	it("should discriminate word parts by type", () => {
		const part = { type: "Literal", start: 0, end: 1, value: "x" } as const;

		expectTypeOf(part).toMatchTypeOf<WordPartNode>();
	});

	it("should type rule definitions", () => {
		expectTypeOf<
			ShellRuleDefinition<{ MessageIds: "oops" }>
		>().toHaveProperty("create");
	});

	it("should allow selectors as visitor keys", () => {
		const visitor = {
			Command(node) {
				expectTypeOf(node).toEqualTypeOf<CommandNode>();
			},
			"Command:exit"(node) {
				expectTypeOf(node).toEqualTypeOf<CommandNode>();
			},
			"Command > Word"(node: WordNode) {
				expectTypeOf(node).toEqualTypeOf<WordNode>();
			},
			"Identifier[name='PATH']:exit"(node: IdentifierNode) {
				expectTypeOf(node).toEqualTypeOf<IdentifierNode>();
			},
		} satisfies ShellRuleVisitor;

		expectTypeOf(visitor).toExtend<ShellRuleVisitor>();
	});
});
