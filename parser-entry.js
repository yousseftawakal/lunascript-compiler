(function () {
	function parse(tokens) {
		const st = window.LunaParserCore.makeStream(tokens);
		const expr = window.LunaExprParser.createExpressionParser(st);
		const stmt = window.LunaStmtParser.createStatementParser(st, expr);
		return stmt.parseStart();
	}

	window.LunaParser = {
		parse,
		ParseError: window.LunaParserCore.ParseError,
	};
})();
