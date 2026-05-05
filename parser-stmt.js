(function () {
	function createStatementParser(st, expr) {
		const { node, tokNode } = st;

		function parseStart() {
			const kids = [];
			kids.push(parseStatements());
			kids.push(st.expectTok("EOF"));
			return node("<Start>", kids);
		}

		function parseStatements() {
			const kids = [];
			kids.push(parseStatement());
			while (canStartStatement()) {
				kids.push(parseStatement());
			}
			return node("<Statements>", kids);
		}

		function canStartStatement() {
			const t = st.at();
			if (t.type === "EOF") return false;
			if (t.type === "KEYWORD") {
				return (
					t.lexeme === "type" ||
					t.lexeme === "var" ||
					t.lexeme === "const" ||
					t.lexeme === "if" ||
					t.lexeme === "func" ||
					t.lexeme === "return" ||
					t.lexeme === "for" ||
					t.lexeme === "while"
				);
			}
			if (t.type === "ID") return true;
			if (t.type === "OP" && (t.lexeme === "++" || t.lexeme === "--")) return true;
			return false;
		}

		function parseStatement() {
			const t = st.at();
			if (t.type === "KEYWORD") {
				switch (t.lexeme) {
					case "type":
						return node("<Statement>", [parseTypeDecl(), st.expectTok("SYMBOL", ";", "';'")]);
					case "var":
					case "const":
						return node("<Statement>", [parseDeclare(), st.expectTok("SYMBOL", ";", "';'")]);
					case "if":
						return node("<Statement>", [parseCondition()]);
					case "func":
						return node("<Statement>", [parseFuncDecl()]);
					case "return":
						return node("<Statement>", [parseReturn(), st.expectTok("SYMBOL", ";", "';'")]);
					case "for":
						return node("<Statement>", [parseForLoop()]);
					case "while":
						return node("<Statement>", [parseWhileLoop()]);
					default:
						break;
				}
			}

			if (t.type === "ID") {
				if (st.peek(1).type === "SYMBOL" && st.peek(1).lexeme === "(") {
					return node("<Statement>", [expr.parseFuncCall(), st.expectTok("SYMBOL", ";", "';'")]);
				}
				return node("<Statement>", [parseAssign(), st.expectTok("SYMBOL", ";", "';'")]);
			}

			if (t.type === "OP" && (t.lexeme === "++" || t.lexeme === "--")) {
				return node("<Statement>", [parseAssign(), st.expectTok("SYMBOL", ";", "';'")]);
			}

			throw new window.LunaParserCore.ParseError(
				`Unexpected token ${t.type}(${JSON.stringify(t.lexeme)}) at ${t.line}:${t.col} at start of statement`,
				t,
			);
		}

		function parseTypeDecl() {
			const kids = [];
			kids.push(st.expectTok("KEYWORD", "type", "'type'"));
			kids.push(st.expectTok("ID", null, "identifier"));
			kids.push(st.expectTok("OP", "=", "'='"));
			kids.push(parseTypeUnion());
			return node("<Type Decl>", kids);
		}

		function parseDeclare() {
			if (st.accept("KEYWORD", "var")) {
				const kids = [tokNode(st.prev()), parseTypedIDs()];
				const eq = st.acceptTok("OP", "=");
				if (eq) {
					kids.push(eq);
					kids.push(expr.parseExpression());
				}
				return node("<Declare>", kids);
			}
			if (st.accept("KEYWORD", "const")) {
				const kids = [tokNode(st.prev()), parseIDs(), st.expectTok("OP", "=", "'='"), expr.parseExpression()];
				return node("<Declare>", kids);
			}
			throw new window.LunaParserCore.ParseError(`Expected 'var' or 'const' declaration`, st.at());
		}

		function parseAssign() {
			if (st.accept("OP", "++")) {
				return node("<Assign>", [tokNode(st.prev()), st.expectTok("ID", null, "identifier")]);
			}
			if (st.accept("OP", "--")) {
				return node("<Assign>", [tokNode(st.prev()), st.expectTok("ID", null, "identifier")]);
			}

			const kids = [st.expectTok("ID", null, "identifier")];
			const post = st.acceptTok("OP", "++") || st.acceptTok("OP", "--");
			if (post) {
				kids.push(post);
				return node("<Assign>", kids);
			}

			while (st.accept("SYMBOL", ",")) {
				kids.push(tokNode(st.prev()));
				kids.push(st.expectTok("ID", null, "identifier"));
			}

			kids.push(st.expectTok("OP", "=", "'='"));
			kids.push(expr.parseExpression());
			return node("<Assign>", kids);
		}

		function parseFuncDecl() {
			const kids = [];
			kids.push(st.expectTok("KEYWORD", "func", "'func'"));
			kids.push(st.expectTok("ID", null, "identifier"));
			kids.push(st.expectTok("SYMBOL", "(", "'('"));
			if (!st.accept("SYMBOL", ")")) {
				kids.push(parseTypedIDs());
				kids.push(st.expectTok("SYMBOL", ")", "')'"));
			} else {
				kids.push(tokNode(st.prev()));
			}
			if (st.accept("SYMBOL", ":")) {
				kids.push(tokNode(st.prev()));
				kids.push(parseType());
			}
			kids.push(parseBlock());
			return node("<Func Decl>", kids);
		}

		function parseReturn() {
			const kids = [st.expectTok("KEYWORD", "return", "'return'")];
			if (!st.is("SYMBOL", ";")) {
				kids.push(expr.parseExpression());
			}
			return node("<Return>", kids);
		}

		function parseCondition() {
			const kids = [];
			kids.push(st.expectTok("KEYWORD", "if", "'if'"));
			kids.push(st.expectTok("SYMBOL", "(", "'('"));
			kids.push(expr.parseExpression());
			kids.push(st.expectTok("SYMBOL", ")", "')'"));
			kids.push(parseBlock());

			if (st.is("KEYWORD", "else")) {
				const t2 = st.peek(1);
				if (t2.type === "KEYWORD" && t2.lexeme === "if") {
					kids.push(parseElseIfChain());
					if (st.accept("KEYWORD", "else")) {
						kids.push(tokNode(st.prev()));
						kids.push(parseBlock());
					}
				} else {
					st.accept("KEYWORD", "else");
					kids.push(tokNode(st.prev()));
					kids.push(parseBlock());
				}
			}
			return node("<Condition>", kids);
		}

		function parseElseIfChain() {
			const kids = [];
			do {
				kids.push(st.expectTok("KEYWORD", "else", "'else'"));
				kids.push(st.expectTok("KEYWORD", "if", "'if'"));
				kids.push(st.expectTok("SYMBOL", "(", "'('"));
				kids.push(expr.parseExpression());
				kids.push(st.expectTok("SYMBOL", ")", "')'"));
				kids.push(parseBlock());
			} while (st.is("KEYWORD", "else") && st.peek(1).type === "KEYWORD" && st.peek(1).lexeme === "if");
			return node("<Else If>", kids);
		}

		function parseForLoop() {
			const kids = [];
			kids.push(st.expectTok("KEYWORD", "for", "'for'"));
			kids.push(st.expectTok("SYMBOL", "(", "'('"));
			kids.push(parseForInit());
			kids.push(st.expectTok("SYMBOL", ";", "';'"));
			kids.push(expr.parseExpression());
			kids.push(st.expectTok("SYMBOL", ";", "';'"));
			kids.push(parseAssign());
			kids.push(st.expectTok("SYMBOL", ")", "')'"));
			kids.push(parseBlock());
			return node("<For Loop>", kids);
		}

		function parseForInit() {
			if (st.is("KEYWORD", "var") || st.is("KEYWORD", "const")) {
				return node("<For Init>", [parseDeclare()]);
			}
			return node("<For Init>", [parseAssign()]);
		}

		function parseWhileLoop() {
			const kids = [];
			kids.push(st.expectTok("KEYWORD", "while", "'while'"));
			kids.push(st.expectTok("SYMBOL", "(", "'('"));
			kids.push(expr.parseExpression());
			kids.push(st.expectTok("SYMBOL", ")", "')'"));
			kids.push(parseBlock());
			return node("<While Loop>", kids);
		}

		function parseBlock() {
			const kids = [];
			kids.push(st.expectTok("SYMBOL", "{", "'{'"));
			kids.push(parseStatements());
			kids.push(st.expectTok("SYMBOL", "}", "'}'"));
			return node("<Block>", kids);
		}

		function parseTypedIDs() {
			const kids = [];
			kids.push(parseTypedID());
			while (st.accept("SYMBOL", ",")) {
				kids.push(tokNode(st.prev()));
				kids.push(parseTypedID());
			}
			return node("<Typed IDs>", kids);
		}

		function parseTypedID() {
			const kids = [st.expectTok("ID", null, "identifier")];
			if (st.accept("SYMBOL", ":")) {
				kids.push(tokNode(st.prev()));
				kids.push(parseTypeUnion());
			}
			return node("<Typed ID>", kids);
		}

		function parseIDs() {
			const kids = [st.expectTok("ID", null, "identifier")];
			while (st.accept("SYMBOL", ",")) {
				kids.push(tokNode(st.prev()));
				kids.push(st.expectTok("ID", null, "identifier"));
			}
			return node("<IDs>", kids);
		}

		function parseTypeUnion() {
			const kids = [];
			kids.push(parseType());
			while (st.accept("OP", "|")) {
				kids.push(tokNode(st.prev()));
				kids.push(parseType());
			}
			return node("<Type Union>", kids);
		}

		function parseType() {
			if (st.accept("ID")) return node("<Type>", [tokNode(st.prev())]);
			if (st.is("KEYWORD")) {
				const v = st.at().lexeme;
				if (v === "any" || v === "void" || v === "int" || v === "float" || v === "string" || v === "bool" || v === "null") {
					st.consume();
					return node("<Type>", [tokNode(st.prev())]);
				}
			}
			throw new window.LunaParserCore.ParseError("Expected a type (Id or builtin type keyword)", st.at());
		}

		return { parseStart };
	}

	window.LunaStmtParser = { createStatementParser };
})();
