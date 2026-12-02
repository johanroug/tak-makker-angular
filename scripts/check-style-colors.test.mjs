import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareBaseline, fingerprint, scanSource } from './check-style-colors.mjs';

test('SCSS detects literals in variables, gradients, shadows and var fallbacks', () => {
  const hits = scanSource('src/example.scss', [
    '// $ignored: #aaa;',
    '$brand: #12345678;',
    '#abc {',
    '  color: var(--color-text, rebeccapurple);',
    '  background: url("#fff") linear-gradient(#def, rgb(1 2 3 / .5), hsl(20 30% 40%));',
    '  box-shadow: 0 2px 6px #0008;',
    '  content: "black #fff";',
    '}',
  ].join('\n'));
  assert.deepEqual(hits.map(({ line, value }) => [line, value]), [
    [2, '#12345678'], [4, 'rebeccapurple'], [5, '#def'], [5, 'rgb(1 2 3 / .5)'],
    [5, 'hsl(20 30% 40%)'], [6, '#0008'],
  ]);
});

test('CSS detects plain named colors and ignores color keywords and comments', () => {
  assert.deepEqual(scanSource('src/example.css', 'p { color: white; border-color: currentColor; background: transparent; /* color: red */ }')
    .map(hit => hit.value), ['white']);
});

test('HTML detects CSS, Angular bindings and SVG attributes without flagging IDs or text', () => {
  const source = [
    '<a id="abc" href="#abc" title="white #fff">Red #ddd</a>',
    '<p style="color: #abc" [style.border-color]="ok ? \'#ddd\' : \'blue\'">Example</p>',
    '<p [ngStyle]="{color: \'yellow\', display: \'block\'}">Example</p>',
    '<svg><path fill="#fff" [attr.stroke]="\'red\'" /></svg>',
    '<input type="color" [value]="chosen || \'#202020\'" />',
    '<style>p { color: green }</style>',
  ].join('\n');
  assert.deepEqual(scanSource('src/example.html', source).map(({ line, value }) => [line, value]), [
    [2, '#abc'], [2, '#ddd'], [2, 'blue'], [3, 'yellow'], [4, '#fff'], [4, 'red'], [5, '#202020'], [6, 'green'],
  ]);
});

test('TypeScript detects style declarations, templates and CSSOM operations', () => {
  const source = [
    "const message = 'white #fff';",
    "const component = {styles: ['p { color: #abc }'], template: '<i style=\"color: red\"></i>'};",
    "element.style.backgroundColor = 'black';",
    "element.style.setProperty('--color-border', 'rgba(0, 0, 0, .5)');",
    "renderer.setStyle(element, 'color', condition ? 'blue' : 'var(--color-text)');",
    "element.setAttribute('style', 'color: #555');",
    "const options = { color: '#ccc' };",
  ].join('\n');
  assert.deepEqual(scanSource('src/example.ts', source).map(({ line, value }) => [line, value]), [
    [2, '#abc'], [2, 'red'], [3, 'black'], [4, 'rgba(0, 0, 0, .5)'], [5, 'blue'], [6, '#555'], [7, '#ccc'],
  ]);
});

test('baseline follows declarations across line moves and rejects duplicates and new values', () => {
  const existing = { file: 'src/example.css', context: 'css:color', value: '#abc', line: 2 };
  const duplicate = { ...existing, line: 4 };
  const other = { ...existing, value: '#123', line: 5 };
  const baseline = { [fingerprint(existing)]: 1 };
  assert.deepEqual(compareBaseline([{ ...existing, line: 9 }, duplicate, other], baseline).violations, [duplicate, other]);
  assert.deepEqual(compareBaseline([], baseline).stale, [[fingerprint(existing), 0]]);
});

test('exceptions require a reason and allow only the documented count', () => {
  const entry = { file: 'src/index.html', context: 'html:content', value: '#abc', line: 2 };
  const duplicate = { ...entry, line: 4 };
  const key = fingerprint(entry);
  assert.equal(compareBaseline([entry], {}, { [key]: { count: 1, reason: ' ' } }).violations.length, 1);
  assert.deepEqual(compareBaseline([entry, duplicate], {}, { [key]: { count: 1, reason: 'PWA metadata' } }), {
    violations: [duplicate], stale: [], excepted: 1,
  });
});
