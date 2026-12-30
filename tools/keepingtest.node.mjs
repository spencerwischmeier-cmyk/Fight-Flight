// What is kept for offline play, and when (Keeping in src/shell.js), in plain Node: in lots, one after another, never while flying,
// nothing twice, tried again after a flight when there was no connection, and no music that has not been heard.
globalThis.window ??= globalThis; globalThis.location ??= { href: 'https://game.example/' };
const { Keeping, ART } = await import('../src/shell.js'), { offlineList } = await import('../src/sound-store.js');
let fails = 0; const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
let flying = false, t = 0, there = true; const sent = [];
const K = new Keeping({ send: async f => { sent.push(f); return there; }, busy: () => flying, clock: () => t, lot: 10 }), rest = () => new Promise(r => setImmediate(r));
const o = offlineList(), all = [...o.now, ...o.later];
flying = true; K.add(all); check('nothing is asked for in flight', sent.length === 0);
flying = false; K.add(all); check('back on the title the first lot goes, what any flight needs first', sent.length === 1 && sent[0].join() === o.now.slice(0, 10).join());
K.next(); check('one lot at a time', sent.length === 1);
K.answered({ kept: 10, failed: 0 }); check('the next follows the answer', sent.length === 2 && sent[1][0] === all[10]);
flying = true; K.answered({ kept: 10, failed: 0 }); check('a flight begun meanwhile is left alone', sent.length === 2);
flying = false; K.next(); K.answered({ kept: 1, failed: 9 }); check('no connection: it stops there', sent.length === 3);
K.next(); check('...and for a minute', sent.length === 3); t += 61000; K.next(); check('...and goes on with the same lot after that', sent.length === 4 && sent[3].join() === sent[2].join());
t += 100000; K.next(); check('no answer at all: asked again after a while', sent.length === 5 && sent[4].join() === sent[2].join());
for (let i = 0; i < 900 && K.list.length; i++) K.answered({ kept: 10, failed: 0 });
const files = new Set(sent.flat()); check('in the end all of it is kept, and no music but the title track, the first fight and the short pieces', all.every(f => files.has(f)) && [...files].filter(f => /music/.test(f) && !/sting-/.test(f)).length <= 2, `${files.size} files, ${sent.length} lots`);
K.answered({ kept: 10, failed: 0 }); const n = sent.length; K.add([...all, 'audio/music/storm-thunderhead.mp3']); check('a track heard later is asked for alone', sent.length === n + 1 && sent[n].join() === 'audio/music/storm-thunderhead.mp3');
there = false; K.answered({ kept: 1 }); K.add(['audio/x.mp3']); await rest(); check('no worker: forgotten until the next time', K.list.length === 0 && K.known.size === 0);
const { readdirSync } = await import('node:fs'); check('every photograph of art/ is on the list, and none that is not there', readdirSync(new URL('../art', import.meta.url)).filter(f => f.endsWith('.webp')).sort().join() === ART.filter(f => f.endsWith('.webp')).map(f => f.slice(4)).sort().join());
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
