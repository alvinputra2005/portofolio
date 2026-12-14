import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const root = process.cwd();
function filesIn(directory) {
  return fs.readdirSync(directory, {withFileTypes: true}).flatMap(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? filesIn(file) : /\.(?:tsx?|mjs)$/.test(file) ? [file] : [];
  });
}
const files = [
  ...["src", "scripts", "tests"].flatMap(directory => filesIn(path.join(root, directory))),
  ...fs.readdirSync(root).filter(file => /\.(?:tsx?|mjs)$/.test(file)).map(file => path.join(root, file)),
];
const config = ts.readConfigFile("tsconfig.json", ts.sys.readFile);
const {options} = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
const imports = new Map();
const packages = new Set();
for (const file of files) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  const dependencies = [];
  function visit(node) {
    const literal = (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) ? node.moduleSpecifier
      : ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || node.expression.getText(source) === "require") ? node.arguments[0] : undefined;
    if (literal && ts.isStringLiteral(literal)) {
      const name = literal.text;
      if (!name.startsWith(".") && !name.startsWith("@/")) packages.add(name.startsWith("@") ? name.split("/").slice(0, 2).join("/") : name.split("/")[0]);
      const resolved = ts.resolveModuleName(name, file, options, ts.sys).resolvedModule?.resolvedFileName;
      if (resolved && !resolved.includes("node_modules")) dependencies.push(path.resolve(resolved));
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  imports.set(file, dependencies);
}
const visited = new Set();
function walk(file) {
  if (visited.has(file)) return;
  visited.add(file);
  for (const dependency of imports.get(file) || []) walk(dependency);
}
for (const file of files.filter(file => !file.startsWith(path.join(root, "src")) || file.startsWith(path.join(root, "src/app")) || file === path.join(root, "src/proxy.ts"))) walk(file);
console.log("Source modules unreachable from app routes, scripts, and tests:");
console.log(files.filter(file => file.startsWith(path.join(root, "src")) && !visited.has(file)).map(file => path.relative(root, file)).join("\n") || "None");
console.log("Dependencies without imports (inspect config/tool usage before removal):");
const manifest = JSON.parse(fs.readFileSync("package.json", "utf8"));
console.log(Object.keys(manifest.dependencies).filter(name => !packages.has(name)).join("\n"));
