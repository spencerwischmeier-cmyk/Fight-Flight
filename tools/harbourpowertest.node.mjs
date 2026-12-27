// The hidden harbour's lamps can be put out and lit again in the scenery as it stands, whatever else stands on the land (round 22: the viaduct was put
// into the same list behind the harbour, and the night raid ended in an error). It looks at how the call finds the harbour, without building the islands.
import fs from 'fs';
const s = fs.readFileSync(new URL('../src/scenery.js', import.meta.url), 'utf8'), i = s.indexOf('power(on) {'), body = s.slice(i, i + 400);
const ok = i > 0 && /crags\.find\(c => c\.power\)/.test(body) && !/crags\.at\(/.test(s); console.log(ok ? 'PASS' : 'FAIL', 'the harbour is found by what it can do, not by its place in a list'); console.log(ok ? 'all passed' : 'FAILED'); process.exit(ok ? 0 : 1);
