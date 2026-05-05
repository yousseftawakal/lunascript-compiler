(function () {
	function createExpressionParser(st) {
		const { node, tokNode } = st;

		function parseExpression() {
			return node("<Expression>", [parseOrExp()]);
		}

		function parseOrExp() {
			const kids = [];
			kids.push(parseAndExp());
			while (st.accept("OP", "||")) {
				kids.push(tokNode(st.prev()));
				kids.push(parseAndExp());
			}
			return node("<Or Exp>", kids);
		}

		function parseAndExp() {
			const kids = [];
			kids.push(parseCompExp());
			while (st.accept("OP", "&&")) {
				kids.push(tokNode(st.prev()));
				kids.push(parseCompExp());
			}
			return node("<And Exp>", kids);
		}

		function isCompOp() {
			return (
				st.is("OP", "==") ||
				st.is("OP", "!=") ||
				st.is("OP", ">") ||
				st.is("OP", "<") ||
				st.is("OP", ">=") ||
				st.is("OP", "<=")
			);
		}

		function parseCompExp() {
			const kids = [];
			kids.push(parseAddExp());
			while (isCompOp()) {
				kids.push(tokNode(st.consume()));
				kids.push(parseAddExp());
			}
			return node("<Comp Exp>", kids);
		}

		function parseAddExp() {
			const kids = [];
			kids.push(parseMulExp());
			while (st.is("OP", "+") || st.is("OP", "-")) {
				kids.push(tokNode(st.consume()));
				kids.push(parseMulExp());
			}
			return node("<Add Exp>", kids);
		}

		function parseMulExp() {
			const kids = [];
			kids.push(parseUnaryExp());
			while (st.is("OP", "*") || st.is("OP", "/") || st.is("OP", "%")) {
				kids.push(tokNode(st.consume()));
				kids.push(parseUnaryExp());
			}
			return node("<Mul Exp>", kids);
		}

		function parseUnaryExp() {
			const kids = [];
			const op = st.acceptTok("OP", "+") || st.acceptTok("OP", "-") || st.acceptTok("OP", "!");
			if (op) {
				kids.push(op);
				kids.push(parseTerm());
				return node("<Unary Exp>", kids);
			}
			kids.push(parseTerm());
			return node("<Unary Exp>", kids);
		}

		function parseFuncCall() {
			const kids = [];
			kids.push(st.expectTok("ID", null, "identifier"));
			kids.push(st.expectTok("SYMBOL", "(", "'('"));
			if (!st.accept("SYMBOL", ")")) {
				kids.push(parseArgs());
				kids.push(st.expectTok("SYMBOL", ")", "')'"));
			} else {
				kids.push(tokNode(st.prev()));
			}
			return node("<Func Call>", kids);
		}

		function parseArgs() {
			const kids = [];
			kids.push(parseExpression());
			while (st.accept("SYMBOL", ",")) {
				kids.push(tokNode(st.prev()));
				kids.push(parseExpression());
			}
			return node("<Args>", kids);
		}

		function parseTerm() {
			const t = st.at();
			if (t.type === "ID") {
				if (st.peek(1).type === "SYMBOL" && st.peek(1).lexeme === "(") {
					return node("<Term>", [parseFuncCall()]);
				}
				st.accept("ID");
				return node("<Term>", [tokNode(st.prev())]);
			}
			if (st.accept("NUMBER")) return node("<Term>", [tokNode(st.prev())]);
			if (st.accept("STRING")) return node("<Term>", [tokNode(st.prev())]);
			if (st.accept("SYMBOL", "(")) {
				const kids = [tokNode(st.prev()), parseExpression(), st.expectTok("SYMBOL", ")", "')'")];
				return node("<Term>", kids);
			}
			throw new window.LunaParserCore.ParseError(
				"Expected a term (Id, Number, String, FuncCall, or parenthesized expression)",
				t,
			);
		}

		return { parseExpression, parseFuncCall };
	}

	window.LunaExprParser = { createExpressionParser };
})();
