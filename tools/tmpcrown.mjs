export { SKIES } from './act7shots.mjs';
const B = 'the-crown', S = n => ({ js: `console.log('AT ${n} ' + (J.K ? J.tellTest() : 'noK') + ' left ' + (J.K?.left ?? []).map(Number).join('') + ' gone0 ' + [...J.gone0].join() + ' now ' + G.boss.now + ' ph ' + J.phase + ' shown ' + J.shown + ' busy ' + J.K?.busy)` });
const W0 = "const K = J.K ?? C.crown; if (K && !K.wrapped) { K.wrapped = 1; for (const k of ['send', 'reset', 'clear', 'off']) { const f = K[k]; K[k] = function (...a) { console.log('AT call ' + k + ' ' + JSON.stringify(a[0]?.gone ?? null) + ' ' + new Error().stack.split('\\n').slice(2, 6).map(s => s.trim().split('/').pop()).join(' < ')); return f.apply(this, a); }; } }";
const WRAP = { js: W0 };
const at = n => [{ begin: [B, n] }, WRAP, { until: ['G.missions.run?.phase >= 0', 40, 'it begins'] }, S('a'), { until: ['J.K', 20, 'K'] }, WRAP, S('b'), { pass: 1 }, S('c'), { pass: 3 }, S('d')];
export const chosen = () => [...at(2), ...at(3)];
