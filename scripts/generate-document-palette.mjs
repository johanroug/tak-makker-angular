import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const sourcePath = 'src/styles/tokens/document-palette.json';
const sassPath = 'src/styles/tokens/_document-palette.scss';
const typeScriptPath = 'src/app/core/offers/document-palette.generated.ts';
const root = fileURLToPath(new URL('../', import.meta.url));

export const documentPaletteOutputs = [sassPath, typeScriptPath];

export function generateDocumentPaletteOutputs(projectRoot = root) {
  const { colors, pdf } = JSON.parse(readFileSync(resolve(projectRoot, sourcePath), 'utf8'));
  const sass = Object.entries(colors).map(([name, value]) => {
    if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name) ||
        typeof value !== 'string' || !/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value)) {
      throw new Error(`Ugyldig dokumentfarve i ${sourcePath}: ${name}`);
    }
    return `$${name}: ${value};`;
  });
  const pdfColors = Object.fromEntries(Object.entries(pdf).map(([name, key]) => {
    if (typeof key !== 'string' || !Object.hasOwn(colors, key)) {
      throw new Error(`Ukendt PDF-farvereference i ${sourcePath}: ${name} → ${key}`);
    }
    return [name, colors[key]];
  }));
  const header = `// Generated from ${sourcePath} by npm run generate:document-palette.\n\n`;
  return new Map([
    [sassPath, header + sass.join('\n') + '\n'],
    [typeScriptPath, header + `export const pdfDocumentColors = ${JSON.stringify(pdfColors, null, 2)} as const;\n`],
  ]);
}

export function staleDocumentPaletteOutputs(projectRoot = root) {
  return [...generateDocumentPaletteOutputs(projectRoot)].filter(([path, expected]) => {
    const file = resolve(projectRoot, path);
    return !existsSync(file) || readFileSync(file, 'utf8').replaceAll('\r\n', '\n') !== expected;
  }).map(([path]) => path);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.includes('--check')) {
      const stale = staleDocumentPaletteOutputs();
      if (stale.length) {
        throw new Error(`Kør npm run generate:document-palette. Manglende eller forældede filer: ${stale.join(', ')}`);
      }
      console.log('Dokumentpalettens genererede filer er opdaterede.');
    } else {
      for (const [path, content] of generateDocumentPaletteOutputs()) {
        writeFileSync(resolve(root, path), content);
      }
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
