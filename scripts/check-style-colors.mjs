import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HtmlParser, Lexer, Parser, RecursiveAstVisitor } from '@angular/compiler';
import postcss from 'postcss';
import ts from 'typescript';
import { documentPaletteOutputs, staleDocumentPaletteOutputs } from './generate-document-palette.mjs';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const approved = new Set([
  'src/styles/tokens/_colors.scss',
  ...documentPaletteOutputs,
]);

const namedColors = new Set(`
  aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet
  brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue
  darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange
  darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise
  darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia
  gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo
  ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan
  lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue
  lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon
  mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen
  mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace
  olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip
  peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon
  sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen
  steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen
`.trim().split(/\s+/));

const colorProperty = /^(?:--|color$|background(?:$|-)|(?:border|outline)(?:$|-[\w-]*color$)|border-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?$|(?:-webkit-)?mask(?:$|-)|border-image(?:$|-)|text-decoration$|(?:-webkit-)?text-stroke$|column-rule$|(?:box|text)-shadow$|fill$|stroke$|[\w-]+-color$|filter$)/i;
const colorFunction = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|device-cmyk)$/i;
const expressionParser = new Parser(new Lexer());
const htmlParser = new HtmlParser();

export function colorLiterals(text, { named = true } = {}) {
  const pattern = /url\(\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|(?:\\.|[^)\\])*)\)|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})(?![\w-])|[$\w-]+/gi;
  const found = [];
  for (const match of text.matchAll(pattern)) {
    const value = match[0].toLowerCase();
    const offset = match.index;
    const tail = text.slice(offset + value.length);
    if (value.startsWith('#') || (named && namedColors.has(value) && !/^\s*\(/.test(tail))) {
      found.push({ value, offset });
    } else if (colorFunction.test(value) && /^\s*\(/.test(tail)) {
      let depth = 0;
      const start = offset + value.length + tail.indexOf('(');
      for (let end = start; end < text.length; end++) {
        if (text[end] === '(') depth++;
        if (text[end] === ')' && --depth === 0) {
          const argumentsText = text.slice(start + 1, end);
          // A function that only transforms existing colors from tokens is allowed.
          if (!/\bvar\s*\(|\$[\w-]+/.test(argumentsText) || /^[\d.\s+-]+(?:[, /]|$)/.test(argumentsText)) {
            found.push({ value: text.slice(offset, end + 1).replace(/\s+/g, ' ').toLowerCase(), offset });
          }
          break;
        }
      }
    }
  }
  return found;
}

function readCss(text, emit, base = 0, inline = false) {
  // Sass line comments are outside the CSS grammar. Preserve source offsets.
  const source = text.replace(/(^|[;{}][ \t]*)\/\/[^\r\n]*|^[ \t]*\/\/[^\r\n]*/gm,
    (match, prefix = '') => prefix + ' '.repeat(match.length - prefix.length));
  const prefix = inline ? 'x{' : '';
  const ast = postcss.parse(prefix + source + (inline ? '}' : ''));
  ast.walkDecls(declaration => {
    const { prop, value, raws } = declaration;
    const offset = declaration.source.start.offset - prefix.length + prop.length + raws.between.length;
    const rawValue = raws.value?.raw ?? value;
    emit(rawValue, 'css:' + prop, base + offset, { named: colorProperty.test(prop) || prop.startsWith('$') });
  });
}

function readBinding(text, emit, context, offset, location) {
  // Interpolation uses a separate parser entry point.
  const binding = text.includes('{{')
    ? expressionParser.parseInterpolation(text, location, offset)
    : expressionParser.parseBinding(text, location, offset);
  class Visitor extends RecursiveAstVisitor {
    visitLiteralPrimitive(node) {
      if (typeof node.value === 'string') emit(node.value, context, node.sourceSpan.start);
    }
    visitTemplateLiteralElement(node) {
      emit(node.text, context, node.sourceSpan.start);
    }
    visitLiteralMap(node) {
      node.keys.forEach(({ key }, index) => {
        if (colorProperty.test(key)) node.values[index].visit(this);
      });
    }
  }
  binding?.ast.visit(new Visitor());
}

function readHtml(text, emit, base = 0) {
  const { rootNodes } = htmlParser.parse(text, 'template', { tokenizeBlocks: true, tokenizeLet: true });
  function walk(nodes) {
    for (const node of nodes) {
      const attributes = node.attrs ?? [];
      for (const attr of attributes) {
        const name = attr.name.toLowerCase();
        const value = attr.value;
        const offset = base + (attr.valueSpan?.start.offset ?? attr.sourceSpan.start.offset);
        if (name === 'style') {
          if (value.includes('{{')) readBinding(value, emit, 'html:style', offset, attr.valueSpan ?? attr.sourceSpan);
          else readCss(value, emit, offset, true);
        } else if (['fill', 'stroke', 'stop-color', 'flood-color', 'lighting-color', 'color', 'bgcolor'].includes(name)
          || (node.name === 'meta' && name === 'content' && attributes.some(a => a.name === 'name' && a.value === 'theme-color'))) {
          if (value.includes('{{')) readBinding(value, emit, 'html:' + name, offset, attr.valueSpan ?? attr.sourceSpan);
          else emit(value, 'html:' + name, offset);
        } else if (name.startsWith('[') && name.endsWith(']')) {
          const property = name.slice(1, -1).replace(/^(?:attr\.|style\.)/, '');
          const colorInput = property === 'value' && node.name === 'input'
            && attributes.some(a => a.name === 'type' && a.value === 'color');
          if (colorInput || colorProperty.test(property) || ['style', 'ngstyle'].includes(property)) {
            readBinding(value, emit, 'html:' + name, offset, attr.valueSpan ?? attr.sourceSpan);
          }
        }
      }
      if (node.name === 'style') {
        for (const child of node.children) {
          if (typeof child.value === 'string') readCss(child.value, emit, base + child.sourceSpan.start.offset);
        }
      } else if (node.children) walk(node.children);
    }
  }
  walk(rootNodes);
}

function readTypeScript(text, file, emit) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const isPdf = /(?:^|\/)pdf\/|(?:^|\/)[^/]*\bpdf\b[^/]*\.ts$/i.test(file);
  const isLiteral = node => node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node));
  const emitExpression = (node, context) => {
    if (!node) return;
    if (isLiteral(node)) emit(node.text, context, node.getStart(source) + 1);
    else if (ts.isTemplateExpression(node)) {
      emit(node.head.text, context, node.head.getStart(source) + 1);
      for (const span of node.templateSpans) {
        emitExpression(span.expression, context);
        emit(span.literal.text, context, span.literal.getStart(source) + 1);
      }
    } else if (ts.isConditionalExpression(node)) {
      emitExpression(node.whenTrue, context);
      emitExpression(node.whenFalse, context);
    } else if (ts.isBinaryExpression(node)) {
      emitExpression(node.left, context);
      emitExpression(node.right, context);
    } else if (ts.isParenthesizedExpression(node)) emitExpression(node.expression, context);
  };
  const emitStyle = (node, name) => {
    if (name === 'cssText' && isLiteral(node)) readCss(node.text, emit, node.getStart(source) + 1, true);
    else if (colorProperty.test(name.replace(/[A-Z]/g, part => '-' + part.toLowerCase()))) {
      emitExpression(node, 'ts:style:' + name);
    }
  };
  const isStyleAccess = node => ts.isPropertyAccessExpression(node) && node.name.text === 'style';
  function visit(node) {
    // PDFMake accepts concrete strings in fields, callbacks and helper arguments.
    if (isPdf && isLiteral(node) && node.parent.name !== node) {
      const value = node.text.trim();
      const [color] = colorLiterals(value);
      if (color?.offset === 0 && color.value === value.toLowerCase().replace(/\s+/g, ' ')) {
        emit(value, 'ts:pdf-color', node.getStart(source) + 1 + node.text.indexOf(value));
      }
    }
    if (ts.isPropertyAssignment(node)) {
      const name = node.name.text;
      const value = node.initializer;
      if (name === 'styles') {
        const entries = ts.isArrayLiteralExpression(value) ? value.elements : [value];
        for (const entry of entries) if (isLiteral(entry)) readCss(entry.text, emit, entry.getStart(source) + 1);
      } else if ((name === 'template' || (isPdf && name === 'svg')) && isLiteral(value)) {
        readHtml(value.text, emit, value.getStart(source) + 1);
      } else if (!isPdf && /^(?:color|fillColor|lineColor|backgroundColor|borderColor|stroke|fill)$/i.test(name ?? '')) {
        emitExpression(value, 'ts:' + name);
      }
    }
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken
      && ts.isPropertyAccessExpression(node.left) && isStyleAccess(node.left.expression)) {
      emitStyle(node.right, node.left.name.text);
    }
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const method = node.expression.name.text;
      const [first, second, third] = node.arguments;
      if (method === 'setProperty' && isStyleAccess(node.expression.expression) && isLiteral(first)) {
        emitStyle(second, first.text);
      }
      if (method === 'setStyle' && isLiteral(second)) emitStyle(third, second.text);
      if (method === 'setAttribute' && isLiteral(first) && first.text === 'style') emitStyle(second, 'cssText');
      if (method === 'setAttribute' && isLiteral(first) && /^(?:fill|stroke|stop-color)$/.test(first.text)) emitStyle(second, first.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}

export function scanSource(file, source) {
  const hits = [];
  const emit = (value, context, offset, options) => {
    for (const color of colorLiterals(value, options)) {
      const line = source.slice(0, offset + color.offset).split('\n').length;
      hits.push({ file, line, context, value: color.value });
    }
  };
  if (/\.s?css$/i.test(file)) readCss(source, emit);
  else if (/\.html$/i.test(file)) readHtml(source, emit);
  else if (/\.ts$/i.test(file)) readTypeScript(source, file, emit);
  return hits;
}

export function collectFindings(root = projectRoot) {
  return ['src', 'public']
    .flatMap(directory => readdirSync(join(root, directory), { recursive: true, withFileTypes: true }))
    .filter(entry => entry.isFile() && /\.(scss|css|html|ts)$/i.test(entry.name) && !/\.(spec|test)\.ts$/i.test(entry.name))
    .flatMap(entry => {
      const absolute = join(entry.parentPath, entry.name);
      const file = relative(root, absolute).replaceAll('\\', '/');
      if (approved.has(file)) return [];
      try {
        return scanSource(file, readFileSync(absolute, 'utf8'));
      } catch (error) {
        throw new Error(file + ': ' + error.message, { cause: error });
      }
    })
    .sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.context.localeCompare(b.context));
}

export function fingerprint({ file, context, value }) {
  return [file, context, value].join(' | ');
}

export function compareBaseline(findings, baseline, exceptions = {}) {
  const counts = new Map();
  const exceptionCounts = new Map();
  const violations = [];
  let excepted = 0;
  for (const hit of findings) {
    const key = fingerprint(hit);
    const exception = Object.hasOwn(exceptions, key) ? exceptions[key] : undefined;
    const priorExceptions = exceptionCounts.get(key) ?? 0;
    if (exception?.reason?.trim() && priorExceptions < exception.count) {
      exceptionCounts.set(key, priorExceptions + 1);
      excepted++;
      continue;
    }
    const count = (counts.get(key) ?? 0) + 1;
    counts.set(key, count);
    if (count > (Object.hasOwn(baseline, key) ? baseline[key] : 0)) violations.push(hit);
  }
  const stale = Object.entries(baseline).filter(([key, count]) => (counts.get(key) ?? 0) < count)
    .map(([key]) => [key, counts.get(key) ?? 0]);
  return { violations, stale, excepted };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const stalePalette = staleDocumentPaletteOutputs();
    const { baseline, exceptions } = JSON.parse(readFileSync(new URL('./style-colors-baseline.json', import.meta.url), 'utf8'));
    const findings = collectFindings();
    const { violations, stale, excepted } = compareBaseline(findings, baseline, exceptions);
    for (const hit of violations) console.error(`${hit.file}:${hit.line} ${hit.value} (${hit.context})`);
    for (const [key, count] of stale) console.error(`Reducér baseline til ${count}: ${key}`);
    for (const path of stalePalette) console.error(`Manglende eller forældet dokumentpalet: ${path}. Kør npm run generate:document-palette.`);
    console.log(`Stylingkontrol: ${findings.length - excepted} forekomster under kontrol, ${excepted} deklarationsundtagelser, ${violations.length} nye fund, ${stale.length} baseline-poster til reduktion.`);
    if (violations.length || stale.length || stalePalette.length) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

