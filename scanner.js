(function () {
	const KEYWORDS = new Set([
		"var",
		"const",
		"if",
		"else",
		"while",
		"for",
		"func",
		"return",
		"type",
		"any",
		"void",
		"int",
		"float",
		"string",
		"bool",
		"null",
	]);

	const SYMBOLS = new Set([";", ",", "(", ")", "{", "}", ":"]);
	const TWO_CHAR_OPS = new Set(["==", "!=", ">=", "<=", "&&", "||", "++", "--"]);
	const ONE_CHAR_OPS = new Set(["+", "-", "*", "/", "%", "=", ">", "<", "!", "|"]);

	function isLetter(ch) {
		return (ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z");
	}
	function isDigit(ch) {
		return ch >= "0" && ch <= "9";
	}
	function isAlphaNumeric(ch) {
		return isLetter(ch) || isDigit(ch);
	}

	function scan(source) {
		const tokens = [];
		let i = 0,
			line = 1,
			col = 1;

		function cur() {
			return source[i] ?? "\0";
		}
		function next() {
			return source[i + 1] ?? "\0";
		}
		function advance() {
			const ch = cur();
			i++;
			if (ch === "\n") {
				line++;
				col = 1;
			} else col++;
			return ch;
		}
		function add(type, lexeme, startLine, startCol) {
			tokens.push({ type, lexeme, line: startLine, col: startCol });
		}

		while (i < source.length) {
			const ch = cur();

			if (ch === " " || ch === "\t" || ch === "\r" || ch === "\n") {
				advance();
				continue;
			}

			if (ch === "#") {
				while (i < source.length && cur() !== "\n") advance();
				continue;
			}

			const startLine = line,
				startCol = col;

			if (ch === '"') {
				let lex = advance();
				let closed = false;
				while (i < source.length) {
					const c = cur();
					if (c === "\\") {
						lex += advance();
						if (i < source.length) lex += advance();
						continue;
					}
					if (c === '"') {
						lex += advance();
						closed = true;
						break;
					}
					if (c === "\n") {
						break;
					}
					lex += advance();
				}
				if (!closed) add("ERROR", lex, startLine, startCol);
				else add("STRING", lex, startLine, startCol);
				continue;
			}

			if (isLetter(ch)) {
				let lex = "";
				while (i < source.length && isAlphaNumeric(cur())) {
					lex += advance();
				}
				if (KEYWORDS.has(lex)) add("KEYWORD", lex, startLine, startCol);
				else add("ID", lex, startLine, startCol);
				continue;
			}

			if (isDigit(ch)) {
				let lex = "";
				while (i < source.length && isDigit(cur())) {
					lex += advance();
				}
				if (cur() === "." && isDigit(next())) {
					lex += advance();
					while (i < source.length && isDigit(cur())) {
						lex += advance();
					}
				}
				add("NUMBER", lex, startLine, startCol);
				continue;
			}

			const two = ch + next();
			if (TWO_CHAR_OPS.has(two)) {
				advance();
				advance();
				add("OP", two, startLine, startCol);
				continue;
			}
			if (ONE_CHAR_OPS.has(ch)) {
				advance();
				add("OP", ch, startLine, startCol);
				continue;
			}

			if (SYMBOLS.has(ch)) {
				advance();
				add("SYMBOL", ch, startLine, startCol);
				continue;
			}

			advance();
			add("ERROR", ch, startLine, startCol);
		}

		tokens.push({ type: "EOF", lexeme: "EOF", line, col });
		return tokens;
	}

	window.LunaScanner = { scan };
})();
