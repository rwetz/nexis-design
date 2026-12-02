// Vite plugin for the gallery: `virtual:gallery-props`, a props table for every
// component the package exports, read from the source with the TypeScript
// checker. Props inherited from React's DOM attribute types are left out (a
// row per aria-* attribute says nothing); variant props from cva and props
// from Radix primitives stay in. Not part of the package.
import { resolve } from "node:path";
import ts from "typescript";
import type { Plugin } from "vite";

export type PropRow = { name: string; type: string; default?: string; required: boolean; description?: string };

const ID = "virtual:gallery-props";
const RESOLVED = "\0" + ID;

function isDomAttr(decl: ts.Declaration): boolean {
  const file = decl.getSourceFile().fileName.replace(/\\/g, "/");
  return /\/node_modules\/(?:\.pnpm\/[^/]+\/node_modules\/)?@types\/react\//.test(file) || file.includes("/typescript/lib/");
}

function cleanType(text: string): string {
  return text
    .split(" | ")
    .filter((t) => t !== "undefined" && t !== "null")
    .join(" | ")
    .replace(/import\("[^"]+"\)\./g, "");
}

function defaultsOf(decl: ts.Declaration | undefined): Map<string, string> {
  const out = new Map<string, string>();
  if (!decl) return out;
  let fn: ts.SignatureDeclaration | undefined;
  if (ts.isFunctionDeclaration(decl)) fn = decl;
  else if (ts.isVariableDeclaration(decl) && decl.initializer) {
    const init = decl.initializer;
    if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) fn = init;
    else if (ts.isCallExpression(init)) {
      const a = init.arguments[0];
      if (a && (ts.isArrowFunction(a) || ts.isFunctionExpression(a))) fn = a;
    }
  }
  const p = fn?.parameters[0];
  if (p && ts.isObjectBindingPattern(p.name)) {
    for (const el of p.name.elements) {
      if (!el.initializer) continue;
      const key = (el.propertyName ?? el.name).getText();
      out.set(key, el.initializer.getText());
    }
  }
  return out;
}

export function collectProps(root: string): Record<string, PropRow[]> {
  const entry = resolve(root, "src/index.ts");
  const program = ts.createProgram([entry], {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
  });
  const checker = program.getTypeChecker();
  const sf = program.getSourceFile(entry);
  const mod = sf && checker.getSymbolAtLocation(sf);
  const out: Record<string, PropRow[]> = {};
  if (!mod) return out;

  for (const exp of checker.getExportsOfModule(mod)) {
    const name = exp.getName();
    if (!/^[A-Z]/.test(name)) continue;
    const sym = exp.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exp) : exp;
    const decl = sym.valueDeclaration ?? sym.declarations?.[0];
    if (!decl || !(sym.flags & (ts.SymbolFlags.Function | ts.SymbolFlags.Variable))) continue;
    const type = checker.getTypeOfSymbolAtLocation(sym, decl);
    const sig = type.getCallSignatures()[0];
    if (!sig || sig.parameters.length > 2) continue;
    const ret = checker.typeToString(sig.getReturnType());
    if (!/Element|ReactNode|ReactPortal|null/.test(ret)) continue;
    const param = sig.parameters[0];
    const defaults = defaultsOf(decl);
    const rows: PropRow[] = [];
    let inherited = false;
    if (param) {
      const pType = checker.getTypeOfSymbolAtLocation(param, decl);
      for (const prop of pType.getProperties()) {
        const decls = prop.declarations ?? [];
        if (decls.length && decls.every(isDomAttr)) {
          inherited = true;
          continue;
        }
        const pn = prop.getName();
        if (pn === "key" || pn === "ref") continue;
        const t = checker.getTypeOfSymbolAtLocation(prop, decls[0] ?? decl);
        rows.push({
          name: pn,
          type: cleanType(checker.typeToString(t, undefined, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseSingleQuotesForStringLiteralType)),
          default: defaults.get(pn),
          required: !(prop.flags & ts.SymbolFlags.Optional),
          description: ts.displayPartsToString(prop.getDocumentationComment(checker)).replace(/\s*—\s*/g, ": ") || undefined,
        });
      }
    }
    rows.sort((a, b) => Number(b.required) - Number(a.required) || a.name.localeCompare(b.name));
    if (inherited) rows.push({ name: "...props", type: "HTML attributes", required: false, description: "Everything else goes to the element, className and style included." });
    if (rows.length) out[name] = rows;
  }
  return out;
}

export function galleryProps(root: string): Plugin {
  let cache: string | undefined;
  return {
    name: "gallery-props",
    resolveId: (id) => (id === ID ? RESOLVED : undefined),
    load(id) {
      if (id !== RESOLVED) return;
      // The smoke tests mount every page; they do not need the checker's few seconds.
      if (process.env.VITEST) return "export default {};";
      cache ??= `export default ${JSON.stringify(collectProps(root))};`;
      return cache;
    },
    handleHotUpdate({ file, server }) {
      if (!/[\\/]src[\\/].*\.tsx?$/.test(file)) return;
      cache = undefined;
      const m = server.moduleGraph.getModuleById(RESOLVED);
      if (m) server.moduleGraph.invalidateModule(m);
    },
  };
}
