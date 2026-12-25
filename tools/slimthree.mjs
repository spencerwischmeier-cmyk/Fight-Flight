// Makes lib/three-<version>/ out of node_modules/three: the library as it is published, with its comments and
// indentation taken out (three stopped shipping a smaller build of its own). Nothing in the code is renamed, moved or
// rewritten, and the licence at the top stays. Run it again when the version changes, then change the import map in
// index.html, and nothing else.
// usage: node tools/slimthree.mjs            (tools/loadlisttest.node.mjs checks what it made against the original)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Take the comments and the indentation out of a script. It reads the script piece by piece, so a // inside a string,
// a template or a regular expression is left alone. Every line end is kept unless the line is empty (a script may lean
// on them to end a statement).
export function slim(s) {
  let done = [], out = '', i = 0, last = '';                     // last: the last thing written that was not a space (tells a division from a regular expression)
  // (`out` is the line being written, `done` the lines before it)
  const n = s.length, stack = [], line = () => { const l = out.replace(/[ \t]+$/, ''); if (l) done.push(l, '\n'); out = ''; };                     // stack: template literals we are inside a ${ } of, with the braces open since
  const word = /[A-Za-z0-9_$]/, before = /(?:^|[^A-Za-z0-9_$.])(?:return|typeof|case|in|of|delete|void|throw|new|else|do|instanceof|yield|await)$/;
  const template = () => {                            // from just after the ` or the } to the next ${ or the closing `
    while (i < n) {
      if (s[i] === '\\') { out += s[i] + s[i + 1]; i += 2; }
      else if (s[i] === '`') { out += s[i++]; last = '`'; return; }
      else if (s[i] === '$' && s[i + 1] === '{') { out += '${'; i += 2; stack.push(0); last = '{'; return; }
      else out += s[i++];
    }
  };
  while (i < n) {
    const c = s[i], d = s[i + 1];
    if (c === '/' && d === '/') { while (i < n && s[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') {
      const e = s.indexOf('*/', i + 2) + 2, text = s.slice(i, e);
      if (/@license|@preserve/.test(text)) out += text; else if (text.includes('\n')) line(); else out += ' ';
      i = e; continue;
    }
    if (c === '"' || c === "'") { const from = i++; while (s[i] !== c) i += s[i] === '\\' ? 2 : 1; out += s.slice(from, ++i); last = c; continue; }
    if (c === '`') { out += c; i++; template(); continue; }
    if (c === '/' && (!last || /[(,=:[!&|?{};+\-*%<>~^]/.test(last) || (word.test(last) && before.test(out.trimEnd().slice(-14))))) {
      const from = i++; let set = false;
      while (s[i] !== '/' || set) { if (s[i] === '\\') i++; else if (s[i] === '[') set = true; else if (s[i] === ']') set = false; i++; }
      i++; while (word.test(s[i] ?? '')) i++;
      out += s.slice(from, i); last = '/x'; continue;
    }
    if (c === '\n') {                                 // no spaces before a line end, no empty lines, no indentation after it
      line();
      i++; while (s[i] === ' ' || s[i] === '\t' || s[i] === '\r') i++;
      continue;
    }
    if (stack.length) {
      if (c === '{') stack[stack.length - 1]++;
      else if (c === '}' && stack[stack.length - 1]-- === 0) { stack.pop(); out += c; i++; template(); continue; }
    }
    out += c; i++;
    if (c > ' ') last = c;
  }
  line();
  return done.join('');
}

if (import.meta.filename === process.argv[1]) {
  const root = path.resolve(import.meta.dirname, '..'), from = path.join(root, 'node_modules/three'), V = JSON.parse(fs.readFileSync(path.join(from, 'package.json'), 'utf8')).version;
  const to = path.join(root, `lib/three-${V}`); fs.mkdirSync(to, { recursive: true });
  for (const f of ['three.module.js', 'three.core.js']) {
    const a = fs.readFileSync(path.join(from, 'build', f), 'utf8'), b = slim(a);
    fs.writeFileSync(path.join(to, f), b);
    console.log(f, `${a.length} to ${b.length} bytes; as sent ${zlib.gzipSync(a).length} to ${zlib.gzipSync(b).length}`);
  }
  fs.copyFileSync(path.join(from, 'LICENSE'), path.join(to, 'LICENSE'));
}
