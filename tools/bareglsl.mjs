// A script's shader text without its comments, for the joined files (tools/join.mjs): esbuild takes the comments out of the script, but what stands in a `...` is a word to it, so every shader went to the phone, and
// to its graphics chip's translator, with all that is explained in it: a quarter of the text. Lines and margins stay (tools/where.mjs counts lines, and some shaders are mended by looking for a line of them).
// Left alone: a comment with something put into it (${...}), or at the very end of a piece (what is hung on behind it may lie in it). tools/bareglsltest.node.mjs plays the game both ways and lays every shader beside its twin.
import path from 'node:path';
import { createRequire } from 'node:module';
const root = path.resolve(import.meta.dirname, '..'); let found;
function acorn() { if (found !== undefined) return found; found = null; for (const at of [process.env.ACORN, root, '/opt/npm-tools', '/opt/node-tools']) if (at) try { return found = createRequire(path.join(at, 'x.js'))('acorn'); } catch { /* the next */ } return found; }
const GLSL = /\b(?:vec[234]|mat[234]|float|uniform|varying|sampler2D|gl_FragColor)\b/, PAGE = /<\/?[a-z][a-z0-9]*[\s>]|https?:/;
// (a shader that is mended by looking for one of its comments would not be mended any more, and nobody would hear of it: so that is refused)
const MARK = /\.(?:replace|replaceAll|split|indexOf|includes)\(\s*(['"`])((?:(?!\1)[^\\\n]|\\.)*?(?<!:)\/\/(?:(?!\1)[^\\\n]|\\.)*)\1/;
export function bareGlsl(src, name = '') {
  { const m = MARK.exec(src); if (m) throw new Error(`${name}: ${m[0].slice(0, 90)}: look for a line of the shader, not for a comment in it (the joined files have none)`); }
  const A = acorn(); if (!A || !src.includes('`') || !GLSL.test(src)) return src;      // (none on this machine: the files are larger, nothing else)
  const cuts = [], look = n => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(look); return; }
    if (n.type === 'TemplateLiteral') {
      const all = n.quasis.map(q => src.slice(q.start, q.end)), text = all.join(' ');
      if (GLSL.test(text) && !PAGE.test(text)) {
        let within = false;      // (in a comment that something has been put into: it goes on to the end of its line)
        n.quasis.forEach((q, k) => {
          const t = all[k]; let i = 0; if (within) { const e = /\n|\\n/.exec(t); if (!e) return; i = e.index; within = false; }
          for (const m of t.slice(i).matchAll(/[ \t]*\/\/(?:(?!\\n)[^\n])*/g)) { const from = i + m.index, to = from + m[0].length; if (to < t.length) cuts.push([q.start + from, q.start + to]); else if (k < n.quasis.length - 1) within = true; }
        });
      }
    }
    for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') look(n[k]);
  };
  look(A.parse(src, { ecmaVersion: 'latest', sourceType: 'module' })); cuts.sort((a, b) => a[0] - b[0]);
  let out = '', at = 0; for (const [a, b] of cuts) { out += src.slice(at, a); at = b; } return out + src.slice(at);
}
