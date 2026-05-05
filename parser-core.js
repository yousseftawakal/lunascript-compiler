(function () {
	class ParseError extends Error {
		constructor(message, token) {
			super(message);
			this.name = "ParseError";
			this.token = token;
		}
	}

	function node(kind, children = [], value = null) {
		return { kind, value, children };
	}
	function tokNode(t) {
		return node("TOKEN", [], `${t.type}:${t.lexeme} @${t.line}:${t.col}`);
	}

	function makeStream(tokens) {
		let p = 0;
		function at() {
			return tokens[p] ?? tokens[tokens.length - 1];
		}
		function prev() {
			return tokens[p - 1];
		}
		function consume() {
			p++;
			return prev();
		}
		function is(type, lexeme) {
			const t = at();
			if (type && t.type !== type) return false;
			if (lexeme && t.lexeme !== lexeme) return false;
			return true;
		}
		function accept(type, lexeme) {
			if (is(type, lexeme)) {
				p++;
				return true;
			}
			return false;
		}
		function acceptTok(type, lexeme) {
			if (!is(type, lexeme)) return null;
			p++;
			return tokNode(prev());
		}
		function expect(type, lexeme, expectedLabel) {
			const t = at();
			if (accept(type, lexeme)) return prev();
			const got = `${t.type}(${JSON.stringify(t.lexeme)}) at ${t.line}:${t.col}`;
			const exp = expectedLabel ?? (lexeme ? `${type} ${JSON.stringify(lexeme)}` : type);
			throw new ParseError(`Expected ${exp} but got ${got}`, t);
		}
		function expectTok(type, lexeme, expectedLabel) {
			const t = expect(type, lexeme, expectedLabel);
			return tokNode(t);
		}
		function peek(n) {
			return tokens[p + n] ?? tokens[tokens.length - 1];
		}

		return { at, prev, peek, consume, is, accept, acceptTok, expect, expectTok, node, tokNode };
	}

	window.LunaParserCore = { ParseError, node, tokNode, makeStream };
})();
