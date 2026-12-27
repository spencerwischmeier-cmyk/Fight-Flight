// A graphics chip that says yes to everything and draws nothing, for a real browser: put into the page before the game's own scripts, the whole game starts and runs with its real page,
// styles and menus, in seconds and with nothing drawn behind them (tools/menulook.chrome.mjs lays a photograph there). The browser's cousin of the one in tools/wholepage.mjs.
(() => {
  const C = globalThis.WebGL2RenderingContext ?? {}, own = new Map(); let n = 70000;
  const word = k => (typeof C[k] === 'number' ? C[k] : own.get(k) ?? (own.set(k, ++n), n));
  const yes = { getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }), getContextAttributes: () => ({ antialias: false, alpha: false }), getSupportedExtensions: () => [],
    getExtension: x => (/parallel/i.test(x) ? { COMPLETION_STATUS_KHR: 37297 } : /anisotropic/i.test(x) ? { MAX_TEXTURE_MAX_ANISOTROPY_EXT: 34047, TEXTURE_MAX_ANISOTROPY_EXT: 34046 } : /float|half/i.test(x) ? {} : null),
    getParameter: p => (p === word('VERSION') ? 'WebGL 2.0 (nothing)' : p === word('SHADING_LANGUAGE_VERSION') ? 'WebGL GLSL ES 3.00' : p === word('SCISSOR_BOX') || p === word('VIEWPORT') ? [0, 0, 844, 390] : /^(3379|34076|34024|35071|32883)$/.test(String(p)) ? 4096 : p === word('MAX_SAMPLES') ? 4 : 32),
    getProgramParameter: (p, w) => (w === word('ACTIVE_UNIFORMS') || w === word('ACTIVE_ATTRIBUTES') || w === word('ACTIVE_UNIFORM_BLOCKS') ? 0 : true), getShaderParameter: () => true, getProgramInfoLog: () => '', getShaderInfoLog: () => '', checkFramebufferStatus: () => word('FRAMEBUFFER_COMPLETE'),
    getAttribLocation: () => 0, getUniformBlockIndex: () => 0, isContextLost: () => false, getError: () => 0, getUniformLocation: () => null, fenceSync: () => ({}), clientWaitSync: () => word('ALREADY_SIGNALED'), getSyncParameter: () => word('SIGNALED'), readPixels: (...a) => { a.find(ArrayBuffer.isView)?.fill?.(128); } };
  const make = canvas => new Proxy({}, { get(_, k) { if (typeof k !== 'string') return undefined; if (k in yes) return yes[k]; if (k === 'canvas') return canvas; if (k === 'drawingBufferWidth') return canvas.width; if (k === 'drawingBufferHeight') return canvas.height; if (/^[A-Z][A-Z0-9_]+$/.test(k)) return word(k); if (/^create/.test(k)) return () => ({}); return () => {}; }, set: () => true });
  const P = HTMLCanvasElement.prototype, real = P.getContext;
  P.getContext = function (kind, ...a) { return /webgl/.test(kind) ? (this.__nothing ??= make(this)) : real.call(this, kind, ...a); };
})();
