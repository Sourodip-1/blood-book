import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const fmt = require("../out/format.js");

// Validate package.json & Blood grammar JSON
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
assert.equal(pkg.contributes.notebooks[0].type, "blood-book");
assert.equal(pkg.contributes.notebooks[0].selector[0].filenamePattern, "*.bbook");

const grammar = JSON.parse(fs.readFileSync("syntaxes/blood.tmLanguage.json", "utf8"));
assert.equal(grammar.scopeName, "source.blood");

// Validate Geist HTML table helper
const tableHtml = fmt.renderGeistTableHtml(
  JSON.stringify({ headers: ["Model", "Acc"], rows: [["LogReg", "1.0"]] }),
);
assert.ok(tableHtml.includes("LogReg") && tableHtml.includes("tabular-nums"));

// Validate starter notebook factory
const starter = fmt.makeStarterNotebookJson("Demo");
assert.equal(starter.cells.length, 2);
assert.equal(starter.cells[0].kind, "markdown");
assert.equal(starter.cells[1].kind, "code");
assert.ok(starter.cells[0].source.includes(".bbook"));

// Validate real .bbook files normalize & roundtrip cleanly
const files = [
  path.resolve("../examples/hello_ml.bbook"),
  path.resolve("../../blood_sklearn/notebooks/01_classification.bbook"),
];
for (const f of files) {
  const raw = JSON.parse(fs.readFileSync(f, "utf8"));
  const norm = fmt.normalizeNotebook(raw);
  assert.ok(norm.cells.length >= 2, `expected cells in ${f}`);
  const encoded = JSON.stringify(norm, null, 2) + "\n";
  const roundtrip = fmt.normalizeNotebook(JSON.parse(encoded));
  assert.equal(roundtrip.title, norm.title);
  assert.equal(roundtrip.cells.length, norm.cells.length);
}

console.log("ok: vscode-blood-book format, grammar, manifest, and .bbook roundtrip passed");
