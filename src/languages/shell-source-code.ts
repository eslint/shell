/**
 * @fileoverview The ShellSourceCode class, the SourceCode implementation that
 * ESLint uses to interact with a parsed shell script.
 */

//------------------------------------------------------------------------------
// Import
//------------------------------------------------------------------------------

import {
	ConfigCommentParser,
	Directive,
	TextSourceCodeBase,
	VisitNodeStep,
} from "@eslint/plugin-kit";
import type {
	DirectiveType,
	FileProblem,
	RulesConfig,
	SourceLocation,
	SourceRange,
	TraversalStep,
} from "@eslint/core";
import { visitorKeys } from "../visitor-keys.js";
import type {
	ShellLanguageOptions,
	ShellNode,
	CommentNode,
	ProgramNode,
} from "../types.js";

//------------------------------------------------------------------------------
// Helpers
//------------------------------------------------------------------------------

const commentParser = new ConfigCommentParser();

const INLINE_CONFIG =
	/^\s*eslint(?:-enable|-disable(?:(?:-next)?-line)?)?(?:\s|$)/u;

/**
 * The directive labels ESLint understands, mapped to directive types.
 */
const DIRECTIVE_TYPES = new Map<string, DirectiveType>([
	["eslint-disable", "disable"],
	["eslint-enable", "enable"],
	["eslint-disable-line", "disable-line"],
	["eslint-disable-next-line", "disable-next-line"],
]);

//------------------------------------------------------------------------------
// Types
//------------------------------------------------------------------------------

/**
 * The options for the Shell source code instance.
 */
export interface ShellSourceCodeOptions {
	text: string;
	ast: ProgramNode;
}

/**
 * SourceCode implementation for shell scripts. Nodes carry `start`/`end`
 * character offsets; `getLoc()` and `getRange()` derive positions from
 * those offsets, so nodes have no `loc` or `range` properties.
 */
export class ShellSourceCode extends TextSourceCodeBase<{
	LangOptions: ShellLanguageOptions;
	RootNode: ProgramNode;
	SyntaxElementWithLoc: ShellNode;
	ConfigNode: CommentNode;
}> {
	/**
	 * The comment nodes in the source code.
	 */
	comments: CommentNode[];

	/**
	 * Cache of parent nodes.
	 */
	#parents = new Map<ShellNode, ShellNode>();

	/**
	 * Cached traversal steps.
	 */
	#steps: VisitNodeStep[] | null = null;

	/**
	 * Collection of inline configuration comments.
	 */
	#inlineConfigComments: CommentNode[] | null = null;

	/**
	 * Creates a new instance.
	 * @param options The options for the instance.
	 * @param options.text The source code text.
	 * @param options.ast The root AST node.
	 */
	constructor({ text, ast }: ShellSourceCodeOptions) {
		super({ text, ast });
		this.comments = ast.comments;
	}

	/**
	 * Returns the loc information for the given node.
	 * @param node The node to get the loc information for.
	 * @returns The loc information for the node.
	 */
	getLoc(node: ShellNode): SourceLocation {
		// `TextSourceCodeBase#getLocFromIndex()` uses the root location as its reference.
		// Compute it directly here to avoid infinite recursion.
		if (node === this.ast) {
			const lines = this.lines;

			return {
				start: {
					line: 1,
					column: 1,
				},
				end: {
					line: lines.length,
					// The non-null assertion is safe because `this.lines`
					// contains at least one line, even for empty input.
					column: lines.at(-1)!.length + 1,
				},
			};
		}

		return {
			start: this.getLocFromIndex(node.start),
			end: this.getLocFromIndex(node.end),
		};
	}

	/**
	 * Returns the range information for the given node.
	 * @param node The node to get the range information for.
	 * @returns The range information for the node.
	 */
	getRange(node: ShellNode): SourceRange {
		return [node.start, node.end];
	}

	/**
	 * Returns the parent of the given node.
	 * @param node The node to get the parent of.
	 * @returns The parent of the node, or `undefined` if it has no recorded parent.
	 */
	getParent(node: ShellNode): ShellNode | undefined {
		this.#ensureTraversed();
		return this.#parents.get(node);
	}

	/**
	 * Traverses the AST on first use to populate the parent cache.
	 */
	#ensureTraversed(): void {
		if (!this.#steps) {
			void [...this.traverse()];
		}
	}

	/**
	 * Traverse the source code and return the steps that were taken.
	 * @returns The steps that were taken while traversing the source code.
	 */
	traverse(): Iterable<TraversalStep> {
		if (this.#steps) {
			return this.#steps.values();
		}

		const steps: VisitNodeStep[] = (this.#steps = []);

		/**
		 * Recursively visits a node and its children.
		 * @param node The node to visit.
		 * @param parent The parent of the node.
		 */
		const visit = (
			node: ShellNode,
			parent: ShellNode | undefined,
		): void => {
			if (parent) {
				this.#parents.set(node, parent);
			}

			steps.push(
				new VisitNodeStep({
					target: node,
					phase: 1,
					args: [node],
				}),
			);

			for (const key of visitorKeys[node.type] ?? []) {
				const child = (node as unknown as Record<string, unknown>)[key];

				if (Array.isArray(child)) {
					for (const element of child) {
						if (element) {
							visit(element as ShellNode, node);
						}
					}
				} else if (child) {
					visit(child as ShellNode, node);
				}
			}

			steps.push(
				new VisitNodeStep({
					target: node,
					phase: 2,
					args: [node],
				}),
			);
		};

		visit(this.ast, undefined);

		return steps.values();
	}

	/**
	 * Returns all comments that look like inline ESLint configuration.
	 * @returns An array of all inline configuration nodes.
	 */
	getInlineConfigNodes(): CommentNode[] {
		if (!this.#inlineConfigComments) {
			this.#inlineConfigComments = this.comments.filter(comment =>
				INLINE_CONFIG.test(comment.text),
			);
		}

		return this.#inlineConfigComments;
	}

	/**
	 * Returns directives for disabling/enabling rules found in comments,
	 * such as `# eslint-disable-next-line shell/no-backticks`.
	 * @returns Information that ESLint needs to further process the directives.
	 */
	getDisableDirectives(): {
		directives: Directive[];
		problems: FileProblem[];
	} {
		const directives: Directive[] = [];
		const problems: FileProblem[] = [];

		for (const comment of this.getInlineConfigNodes()) {
			const parsed = commentParser.parseDirective(comment.text.trim());

			if (!parsed) {
				continue;
			}

			const directiveType = DIRECTIVE_TYPES.get(parsed.label);

			if (!directiveType) {
				continue;
			}

			directives.push(
				new Directive({
					type: directiveType,
					node: comment,
					value: parsed.value,
					justification: parsed.justification,
				}),
			);
		}

		return { directives, problems };
	}

	/**
	 * Applies `# eslint rule: severity` configuration comments.
	 * @returns Information that ESLint needs to further process the rule configurations.
	 */
	applyInlineConfig(): {
		configs: { config: { rules: RulesConfig }; loc: SourceLocation }[];
		problems: FileProblem[];
	} {
		const configs: {
			config: { rules: RulesConfig };
			loc: SourceLocation;
		}[] = [];
		const problems: FileProblem[] = [];

		for (const comment of this.getInlineConfigNodes()) {
			const parsed = commentParser.parseDirective(comment.text.trim());

			if (!parsed || parsed.label !== "eslint") {
				continue;
			}

			const parseResult = commentParser.parseJSONLikeConfig(parsed.value);

			if (parseResult.ok) {
				configs.push({
					config: { rules: parseResult.config },
					loc: this.getLoc(comment),
				});
			} else {
				problems.push({
					ruleId: null,
					message: parseResult.error.message,
					loc: this.getLoc(comment),
				});
			}
		}

		return { configs, problems };
	}
}
