# LunaScript | Scanner & Recursive Descent Parser (Web GUI)

## **[Live demo](https://yousseftawakal.github.io/lunascript-compiler)**

This project is a small web-based front-end for a simple programming language called **LunaScript**. It includes:

- A **manual scanner (lexer)** that reads input character-by-character and produces a token stream.
- A **recursive descent parser** that validates the token stream against the LunaScript grammar and builds a **parse tree**.
- A simple **HTML/CSS UI** to scan, parse, display a lexical table, and visualize the parse tree.

---

## How to use

1. Paste/write LunaScript code in the textarea.
2. Click **Scan** to generate the lexical tokens table.
3. Click **Parse** to validate syntax and generate the parse tree.

### Output

- **Lexical table**: shows `Token Type` and `Lexeme`.
- **Parsing result**:
  - Success: shows “Parsing Successful” + a **scrollable, collapsible** parse tree.
  - Failure: shows the first syntax error with token + position.

---

## Project structure

- **`index.html`**
  - UI layout (textarea, buttons, token table, parse result panel)
  - Loads CSS + JS files in the correct order
- **`styles.css`**
  - Clean dark UI styling
  - Hides scrollbars (scrolling still works)
  - Parse tree styling (scrollable container + collapsible nodes)

### Scanner

- **`scanner.js`**
  - Exposes `window.LunaScanner.scan(source)`
  - Token types emitted:
    - `KEYWORD`, `ID`, `NUMBER`, `STRING`, `OP`, `SYMBOL`, `ERROR`, `EOF`
  - Skips:
    - Whitespace
    - Comments starting with `#` (until end of line)
  - Operators:
    - Prefers 2-character operators first (`==`, `!=`, `>=`, `<=`, `&&`, `||`, `++`, `--`)
    - Then 1-character operators (`+ - * / % = > < ! |`)

### Parser (split into modules)

- **`parser-core.js`**
  - `ParseError`
  - Token stream helpers (`accept`, `expect`, lookahead)
  - Parse tree node helpers
- **`parser-expr.js`**
  - Expression parsing only (operator precedence implemented by layered functions)
- **`parser-stmt.js`**
  - Statements / blocks / declarations / control flow parsing
- **`parser-entry.js`**
  - Exposes `window.LunaParser.parse(tokens)` used by the UI

### UI

- **`ui.js`**
  - Wires **Scan** and **Parse** buttons
  - Renders:
    - tokens table
    - parse result message
    - parse tree (collapsible on click)
