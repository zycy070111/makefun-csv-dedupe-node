// Fastest CSV Dedupe Sprint in Node -- make.fun entry.
//
// Reads /input/<id>.in, writes /output/<id>.out: the header once,
// unchanged; exact duplicate data rows removed, first occurrence
// kept in original order; rows compared as whole lines; a single
// trailing empty line ignored; every output line ends in a newline.
// With no /input directory it reads stdin and writes stdout instead.
//
// Speed notes: one read, one latin1 decode (byte-preserving, so any
// byte sequence round-trips exactly), one split, one Set pass, one
// join, one write. No per-row allocation beyond the split itself.
//
// This file is plain JavaScript in a .ts entrypoint: Node's built-in
// type stripping runs it directly (`node main.ts`), and keeping the
// syntax annotation-free means the hot loop pays no transpiler cost.
// CommonJS require (not ESM import) also avoids Node's
// MODULE_TYPELESS_PACKAGE_JSON reparse warning and its overhead,
// which matters in a speed sprint.
const { readdirSync, readFileSync, writeFileSync, mkdirSync } =
  require("node:fs");

function dedupe(text) {
  const lines = text.split("\n");
  // A final newline (or one trailing empty line) leaves a last "";
  // drop exactly one so it never becomes a phantom data row.
  if (lines[lines.length - 1] === "") lines.pop();
  if (lines.length === 0) return "";
  const seen = new Set();
  const out = [lines[0]]; // header: printed once, never deduplicated
  for (let i = 1; i < lines.length; i++) {
    const row = lines[i];
    const before = seen.size;
    seen.add(row); // one hash lookup: size only grows for a new row
    if (seen.size !== before) out.push(row);
  }
  return out.join("\n") + "\n";
}

let inputs = [];
try {
  inputs = readdirSync("/input").filter((f) => f.endsWith(".in"));
} catch {
  inputs = [];
}

if (inputs.length > 0) {
  mkdirSync("/output", { recursive: true });
  for (const file of inputs) {
    const text = readFileSync(`/input/${file}`, "latin1");
    writeFileSync(`/output/${file.slice(0, -3)}.out`, dedupe(text), "latin1");
  }
} else {
  const text = readFileSync(0, "latin1");
  process.stdout.write(Buffer.from(dedupe(text), "latin1"));
}
