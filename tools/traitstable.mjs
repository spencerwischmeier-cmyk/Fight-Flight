// A small game round a real fight and a real flight, with an aircraft's trait in it (src/traits.js): for tools/traitstest.node.mjs and tools/traitsdo.node.mjs.
import * as THREE from 'three';
import { setup, step } from './pilotwatch.node.mjs';
import { installTraits } from '../src/traits.js';
export const dt = 1 / 60;
// a small game round a real fight and a real flight
export function table(row, level = 'normal', id = row?.id ?? 'none') {
  const F = setup(level, [3000, 3000, 9000]), hear = {}, news = [], heard = [], toasts = [], on = (n, f) => (hear[n] ??= []).push(f), emit = (n, ...a) => { news.push([n, ...a]); for (const f of hear[n] ?? []) f(...a); };
  const kept = new Map(), controls = { on: {}, pad: true, held() {} }, plane = { id, trait: row }, scene = new THREE.Scene();
  const G = { combat: F.combat, flight: F.flight, jet: { scene, model: { anchors: {}, size: { span: 12, length: 17 } }, group: new THREE.Group() }, controls, store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) }, progress: { flying: plane }, started: false, paused: false, mode: 'free',
    sound: { play: (n, o) => { heard.push(n); return { src: { playbackRate: { value: 1 } }, gain: { gain: { value: 1, setTargetAtTime() {} } } }; }, click() {} }, haptics: { pulse() {} }, rig: { knock() {}, punch() {}, mode: 'chase' }, toast: t => toasts.push(t), takeoff: { on: false }, landing: { on: false }, boss: { filming: false } };
  F.combat.onToast = t => toasts.push(t); const say = F.combat.onEvent; F.combat.onEvent = (n, ...a) => { say(n, ...a); emit(n, ...a); };
  const T = installTraits(G, on, emit), S = { G, F, T, news, heard, toasts, emit, plane, scene, controls };
  S.begin = (mode = 'free') => { G.started = true; G.mode = mode; F.combat.reset(); F.combat.enabled = false; emit('begin', { mode }); };
  S.end = () => { G.started = false; F.combat.reset(); emit('end'); };
  S.run = (secs, each) => { for (let i = 0; i < secs * 60; i++) { each?.(i); step(F); emit('tick', dt, F.inp, F.now); } };
  return S;
}
export const settle = async () => { for (let i = 0; i < 6; i++) await new Promise(r => setTimeout(r, 0)); };
