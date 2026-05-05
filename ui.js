(function () {
	const elCode = document.getElementById("code");
	const elScan = document.getElementById("scanBtn");
	const elParse = document.getElementById("parseBtn");
	const elBody = document.getElementById("lexTableBody");
	const elTokCount = document.getElementById("tokCount");
	const elParseResult = document.getElementById("parseResult");

	let lastTokens = null;

	function escapeHtml(s) {
		return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
	}
	function tagClassFor(type) {
		switch (type) {
			case "KEYWORD":
				return "kw";
			case "ID":
				return "id";
			case "NUMBER":
				return "num";
			case "STRING":
				return "str";
			case "OP":
				return "op";
			case "SYMBOL":
				return "sym";
			case "EOF":
				return "eof";
			default:
				return "op";
		}
	}

	function renderTokens(tokens) {
		elBody.innerHTML = "";
		const show = tokens.slice(0, Math.max(0, tokens.length - 1));
		for (const t of show) {
			const tr = document.createElement("tr");
			const tdType = document.createElement("td");
			const tdLex = document.createElement("td");

			const spanTok = document.createElement("span");
			spanTok.className = "tok";
			const tag = document.createElement("span");
			tag.className = `tag ${tagClassFor(t.type)}`;
			tag.textContent = t.type;
			const meta = document.createElement("span");
			meta.style.color = "var(--muted)";
			meta.style.fontSize = "12px";
			meta.textContent = `${t.line}:${t.col}`;
			spanTok.appendChild(tag);
			spanTok.appendChild(meta);

			tdType.appendChild(spanTok);
			tdLex.className = "lexeme";
			tdLex.innerHTML = escapeHtml(t.lexeme);

			tr.appendChild(tdType);
			tr.appendChild(tdLex);
			elBody.appendChild(tr);
		}
		elTokCount.textContent = String(show.length);
	}

	function setParseStatus(kind, headline, details) {
		const klass = kind === "good" ? "good" : kind === "bad" ? "bad" : "warn";
		elParseResult.innerHTML = `
      <div class="status ${klass}">${escapeHtml(headline)}</div>
      <pre>${escapeHtml(details ?? "")}</pre>
    `;
	}

	function renderParseTree(root) {
		function make(n) {
			const li = document.createElement("li");
			li.className = "pt-node";

			const label = document.createElement("div");
			label.className = "pt-label";
			label.textContent = n.kind === "TOKEN" ? n.value : n.kind;
			li.appendChild(label);

			if (n.children && n.children.length) {
				const ul = document.createElement("ul");
				ul.className = "pt-children";
				for (const ch of n.children) {
					ul.appendChild(make(ch));
				}
				li.appendChild(ul);

				let open = true;
				label.classList.add("pt-parent");
				label.title = "Click to collapse/expand";
				label.addEventListener("click", (ev) => {
					ev.stopPropagation();
					open = !open;
					ul.style.display = open ? "" : "none";
					label.style.opacity = open ? "1" : ".85";
				});
			}
			return li;
		}

		const wrap = document.createElement("div");
		wrap.className = "pt-wrap";

		const title = document.createElement("div");
		title.className = "pt-title";
		title.textContent = "Parse tree";
		wrap.appendChild(title);

		const ul = document.createElement("ul");
		ul.className = "pt-root";
		ul.appendChild(make(root));
		wrap.appendChild(ul);
		return wrap;
	}

	function doScan() {
		const tokens = window.LunaScanner.scan(elCode.value);
		lastTokens = tokens;
		renderTokens(tokens);
		const bad = tokens.filter((t) => t.type === "ERROR");
		if (bad.length) {
			const t = bad[0];
			setParseStatus(
				"warn",
				"Scan finished with lexical errors",
				`First error token at ${t.line}:${t.col}\nLexeme: ${t.lexeme}`,
			);
		} else {
			setParseStatus("warn", "Scanned successfully", "Click Parse to validate the syntax using the scanned token stream.");
		}
		return tokens;
	}

	function doParse() {
		const tokens = lastTokens ?? doScan();
		const bad = tokens.filter((t) => t.type === "ERROR");
		if (bad.length) {
			const t = bad[0];
			setParseStatus(
				"bad",
				"Syntax Error (lexical)",
				`Unrecognized/invalid token at ${t.line}:${t.col}\nLexeme: ${t.lexeme}`,
			);
			return;
		}
		try {
			const tree = window.LunaParser.parse(tokens);
			setParseStatus("good", "Parsing Successful", "The input matches the LunaScript grammar.");
			elParseResult.appendChild(renderParseTree(tree));
		} catch (e) {
			if (e && e.name === "ParseError") {
				const t = e.token || { type: "?", lexeme: "?", line: "?", col: "?" };
				setParseStatus(
					"bad",
					"Syntax Error",
					`${e.message}\n\nAt token: ${t.type} ${JSON.stringify(t.lexeme)} (${t.line}:${t.col})`,
				);
			} else {
				setParseStatus("bad", "Parser crashed", String(e && e.stack ? e.stack : e));
			}
		}
	}

	elScan.addEventListener("click", doScan);
	elParse.addEventListener("click", doParse);

	elCode.value = `var x: int = 5;`;
})();
