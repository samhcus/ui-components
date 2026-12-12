import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { resolve, posix, extname } from 'node:path';
import { createHash } from 'node:crypto';
import ts from 'typescript';
export const sha256 = data => createHash('sha256').update(data).digest('hex');
// Release gate reports only a path and pattern label, never credential values.
export function assertPublicFile(path, bytes) {
  if (path.split('/').some(part => part.startsWith('.env') || ['.git', '.agents', '.claude', 'node_modules', '.next'].includes(part))) throw new Error(`Private/build path forbidden: ${path}`);
  const text = bytes.toString('utf8');
  const patterns = [
    ['private key', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
    ['GitHub token', /(?:gh[pousr]_[A-Za-z0-9]{25,}|github_pat_[A-Za-z0-9_]{25,})/],
    ['OpenAI token', /\bsk-(?:proj-)?[A-Za-z0-9_-]{30,}/],
    ['Slack token', /xox[baprs]-[A-Za-z0-9-]{20,}/],
    ['AWS access key', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
    ['credential URL', /https?:\/\/[^\s/:]+:[^\s/@]+@/],
  ];
  for (const [label, pattern] of patterns) if (pattern.test(text)) throw new Error(`Credential pattern ${label} in ${path}`);
}

export function listFiles(root, prefix = '') {
  return readdirSync(resolve(root, prefix)).sort().flatMap(name => {
    const path = prefix ? `${prefix}/${name}` : name;
    const stat = lstatSync(resolve(root, path));
    if (stat.isSymbolicLink()) throw new Error(`Symlink forbidden: ${path}`);
    if (stat.isDirectory()) return listFiles(root, path);
    if (!stat.isFile()) throw new Error(`Non-regular file: ${path}`);
    return [path];
  }).sort();
}
export function classify(path, bytes) {
  const extension = extname(path).toLowerCase();
  if (/\.(png|jpe?g|gif|svg|webp|avif|ico)$/i.test(path)) return { type: 'image' };
  if (/\.(mov|mp4|webm)$/i.test(path)) return { type: 'video' };
  if (/\.(mp3|wav|ogg|m4a)$/i.test(path)) return { type: 'audio' };
  try { new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return { type: 'binary' }; }
  if (bytes.includes(0)) return { type: 'binary' };
  const language = ({ '.tsx': 'tsx', '.ts': 'typescript', '.mjs': 'javascript', '.js': 'javascript', '.json': 'json', '.css': 'css', '.md': 'markdown', '.yaml': 'yaml', '.yml': 'yaml' })[extension] ?? (path === 'Dockerfile' ? 'dockerfile' : 'text');
  return { type: 'text', language };
}
export function buildSourceIndex(root) {
  const paths = listFiles(root), allowed = new Set(paths), sources = new Map(), imports = new Map();
  for (const path of paths) {
    const bytes = readFileSync(resolve(root, path));
    if (/\.(tsx?|m?js|css|json)$/.test(path)) sources.set(path, bytes.toString('utf8'));
  }
  function localImport(from, specifier) {
    if (!specifier.startsWith('.') && !specifier.startsWith('@/')) return null;
    const base = specifier.startsWith('@/') ? specifier.slice(2) : posix.normalize(posix.join(posix.dirname(from), specifier));
    const found = [base, ...['.ts', '.tsx', '.js', '.mjs', '.json', '.css', '.d.ts'].map(ext => base + ext), ...['index.ts', 'index.tsx', 'index.js'].map(file => `${base}/${file}`)].find(path => allowed.has(path));
    if (!found) throw new Error(`Unresolved local import: ${from} -> ${specifier}`);
    return found;
  }
  for (const [path, source] of sources) {
    const dependencies = new Set();
    if (/\.(tsx?|m?js)$/.test(path)) {
      const ast = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
      function visit(node) {
        if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
          const target = localImport(path, node.moduleSpecifier.text); if (target) dependencies.add(target);
        }
        if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(node.expression) && node.expression.text === 'require'))) {
          const argument = node.arguments[0];
          if (argument && ts.isStringLiteral(argument)) { const target = localImport(path, argument.text); if (target) dependencies.add(target); }
        }
        ts.forEachChild(node, visit);
      }
      visit(ast);
    } else if (path.endsWith('.css')) {
      for (const match of source.matchAll(/(?:@import\s+|url\(\s*)["']([^"']+)["']/g)) {
        const target = localImport(path, match[1]); if (target) dependencies.add(target);
      }
    }
    imports.set(path, [...dependencies].sort());
  }
  function closure(initial) {
    const result = new Set();
    function add(path) { if (!allowed.has(path)) throw new Error(`Unknown closure path: ${path}`); if (result.has(path)) return; result.add(path); for (const dependency of imports.get(path) ?? []) add(dependency); }
    for (const path of initial) add(path);
    return [...result].sort();
  }
  function exportsFor(path) {
    const ast = ts.createSourceFile(path, sources.get(path), ts.ScriptTarget.Latest, true), names = new Set();
    for (const statement of ast.statements) {
      if (ts.isExportAssignment(statement)) names.add('default');
      if (ts.isExportDeclaration(statement)) {
        if (statement.exportClause && ts.isNamedExports(statement.exportClause)) for (const element of statement.exportClause.elements) names.add(element.name.text);
        else if (statement.exportClause && ts.isNamespaceExport(statement.exportClause)) names.add(statement.exportClause.name.text);
        else names.add('*');
      }
      const modifiers = ts.canHaveModifiers(statement) ? ts.getModifiers(statement) : undefined;
      if (!modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword)) continue;
      if (modifiers.some(modifier => modifier.kind === ts.SyntaxKind.DefaultKeyword)) names.add('default');
      else if (statement.name && ts.isIdentifier(statement.name)) names.add(statement.name.text);
      if (ts.isVariableStatement(statement)) for (const declaration of statement.declarationList.declarations) {
        function binding(name) { if (ts.isIdentifier(name)) names.add(name.text); else for (const element of name.elements) if (ts.isBindingElement(element)) binding(element.name); }
        binding(declaration.name);
      }
    }
    return [...names].sort();
  }
  const contexts = {
    home: new Set(closure(['app/page.tsx'])),
    writing: new Set(closure(['app/writing/[slug]/page.tsx'])),
    sandbox: new Set(closure(['app/sandbox/page.tsx', 'app/sandbox/[tool]/page.tsx'])),
    chrome: new Set(closure(['app/layout.tsx'])),
  };
  const shared = paths.filter(path => !path.includes('/') || path.startsWith('types/') || path === 'app/globals.css');
  const publicPaths = paths.filter(path => path.startsWith('public/'));
  function selectAssets(sourcePaths) {
    const selected = new Set(), reasons = new Set();
    let fallback = false;
    function reference(value, dynamic = false) {
      if (!value.startsWith('/') || value.startsWith('//')) return;
      const clean = value.split(/[?#]/)[0];
      const exact = `public${clean}`;
      if (allowed.has(exact)) { selected.add(exact); reasons.add(`Referenced asset: ${clean}`); }
      const directoryMatches = clean !== '/' ? publicPaths.filter(path => path.startsWith(exact.endsWith('/') ? exact : exact + '/')) : [];
      if (directoryMatches.length) {
        for (const path of directoryMatches) selected.add(path);
        reasons.add(`Referenced asset directory: ${clean}`);
      }
      if (dynamic && clean === '/') {
        fallback = true; reasons.add('Unknown root dynamic asset prefix /: all public assets included conservatively');
      } else if (clean !== '/' && (dynamic || value.endsWith('/'))) {
        const matches = publicPaths.filter(path => path.startsWith(exact));
        if (matches.length) {
          for (const path of matches) selected.add(path);
          reasons.add(`Dynamic asset prefix: ${clean}`);
        }
      }
    }
    for (const path of sourcePaths) {
      const source = sources.get(path);
      if (!source) continue;
      // CSS URL expressions also occur inside JSX style objects and template strings.
      for (const match of source.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/g)) {
        const marker = match[1].indexOf('${');
        reference(marker >= 0 ? match[1].slice(0, marker) : match[1], marker >= 0);
      }
      if (/\.(tsx?|m?js)$/.test(path)) {
        const ast = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
        function visit(node) {
          if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) reference(node.text, ts.isBinaryExpression(node.parent) && node.parent.operatorToken.kind === ts.SyntaxKind.PlusToken);
          if (ts.isTemplateExpression(node)) reference(node.head.text, true);
          ts.forEachChild(node, visit);
        }
        visit(ast);
      } else if (path.endsWith('.css')) {
        for (const match of source.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/g)) reference(match[1]);
      } else if (path.endsWith('.json')) {
        function values(value) { if (typeof value === 'string') reference(value); else if (Array.isArray(value)) value.forEach(values); else if (value && typeof value === 'object') Object.values(value).forEach(values); }
        values(JSON.parse(source));
      }
    }
    return { paths: fallback ? publicPaths : [...selected].sort(), mode: fallback ? 'all' : 'references', reasons: [...reasons].sort() };
  }
  const components = paths.filter(path => path.startsWith('components/') && path.endsWith('.tsx')).map(path => {
    const basename = posix.basename(path, '.tsx');
    let context = contexts.chrome.has(path) ? 'chrome' : contexts.writing.has(path) && !contexts.home.has(path) ? 'writing' : contexts.home.has(path) ? 'home' : contexts.sandbox.has(path) ? 'sandbox' : 'source';
    if (path.startsWith('components/writing/') || path === 'components/writing-section.tsx') context = 'writing';
    if (/design|skills/.test(path)) context = 'design';
    if (/project|work-card/.test(path)) context = 'projects';
    const previewPath = path === 'components/writing/human-in-the-loop.tsx' ? '/writing/human-in-the-loop' : path === 'components/writing/crisis-governance.tsx' ? '/writing/crisis-governance-necropolitics' : path === 'components/writing/i-love-my-cats.tsx' ? '/writing/chi-chi-woto' : context === 'sandbox' ? '/sandbox' : context === 'writing' ? '/#writing' : context === 'design' ? '/#design' : context === 'projects' ? '/#projects' : '/';
    const codeFiles = closure([path, ...shared]);
    const assetSelection = selectAssets(closure([path, 'app/globals.css']));
    const files = [...new Set([...codeFiles, ...assetSelection.paths])].sort();
    return { id: path.slice('components/'.length, -'.tsx'.length).replaceAll('/', '--'), name: basename.split('-').map(word => word ? word[0].toUpperCase() + word.slice(1) : word).join(' '), path, exports: exportsFor(path), files, context, previewPath,
      packageFileCount: files.length + 1,
      contextRequirements: ['Original Next.js App Router with @/* alias', 'Original theme, tooltip, font, toast, and gradient providers as applicable', 'Original global CSS, DOM roots and route context as applicable'],
      assetSelection: { mode: assetSelection.mode, reasons: assetSelection.reasons },
    };
  });
  return { paths, imports, closure, components };
}
