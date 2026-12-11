# Contributing to linecut-mcp

Contributions, bug fixes, and icon requests are welcome.

## Local Setup

`linecut-mcp` has zero runtime dependencies. Any Node 18+ installation can run the full test suite immediately:

```bash
git clone https://github.com/kc-3333/linecut-mcp.git
cd linecut-mcp
node --test test/linecut-mcp.test.mjs
```

## Ways to Contribute
- **Request new Free icons:** Open an **Icon Request** issue describing the slug and UI use case.
- **Add framework templates or bot adapters:** Keep zero runtime dependencies inside `package.json`, follow clean monochrome SVG defaults, and ensure `node --test test/linecut-mcp.test.mjs` passes cleanly.
- **Need custom SVG editing or PNG-to-SVG tracing?** Open the browser studio at [https://linecut.dev](https://linecut.dev).
