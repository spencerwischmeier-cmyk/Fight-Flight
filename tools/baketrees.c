// The pictures of trees, bushes, stands, reeds and rock, grown and drawn in three dimensions (tools/baketrees.py runs this and packs five of its fifteen, those there is no photograph of, into art/trees-2.webp).
// Every leaf, needle, twig and bough is a small flat shape with a place in space; how much of the sky each sees is asked of a grid of how densely leaves stand
// (light goes through a crown as through smoke), so a crown is bright on top, dark within and has gaps that one sees through. Rock is a solid of blocks, marched into.
//   gcc -O3 -march=native -o baketrees baketrees.c -lm && ./baketrees out.bin        out: 1920 x 384 points of four floats: light, cover, the way the face looks (right, up)
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#define ONE 192
#define HIGH 384
#define MANY 10
#define SS 4
typedef struct { float x, y, z; } V;
static V v(float x, float y, float z) { V a = { x, y, z }; return a; }
static V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static V sub(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
static V mul(V a, float k) { return v(a.x * k, a.y * k, a.z * k); }
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V cross(V a, V b) { return v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static V unit(V a) { float l = sqrtf(dot(a, a)); return l > 1e-9f ? mul(a, 1 / l) : v(0, 1, 0); }
static V lerp(V a, V b, float t) { return add(mul(a, 1 - t), mul(b, t)); }
static unsigned long long seed1 = 1;
static float rnd(void) { seed1 = seed1 * 6364136223846793005ULL + 1442695040888963407ULL; return (float)((seed1 >> 40) & 0xffffff) / 16777216.0f; }
static float rn(void) { return (rnd() + rnd() + rnd() + rnd() - 2.0f) * 1.2f; }          // (about a bell, spread 0.7)
static float clampf(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static float ss(float a, float b, float x) { float t = clampf((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
static V ball(void) { for (;;) { V a = v(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); float d = dot(a, a); if (d < 1 && d > 1e-4f) return a; } }

// what a picture is made of: flat ovals (a, b: half its long and its short way) and round sticks (a: from here to its other end; rb[0], rb[1] how thick)
typedef struct { V p, a, b; float light; char stick; } Leaf;
static Leaf *leaf; static int leaves, room;
static void put(Leaf l) { if (leaves == room) { room = room ? room * 2 : 65536; leaf = realloc(leaf, room * sizeof(Leaf)); } leaf[leaves++] = l; }
static void flat(V p, V a, V b, float light) { Leaf l = { p, a, b, light, 0 }; put(l); }
static void stick(V p, V q, float r0, float r1, float light) { Leaf l = { p, sub(q, p), v(r0, r1, 0), light, 1 }; put(l); }
static void curve(V a, V m, V b, float r0, float r1, int n, float light) { V last = a; for (int i = 1; i <= n; i++) { float t = (float)i / n; V q = add(add(mul(a, (1 - t) * (1 - t)), mul(m, 2 * t * (1 - t))), mul(b, t * t)); stick(last, q, r0 + (r1 - r0) * (i - 1) / n, r0 + (r1 - r0) * t, light); last = q; } }
static V bend(V a, V m, V b, float t) { return add(add(mul(a, (1 - t) * (1 - t)), mul(m, 2 * t * (1 - t))), mul(b, t * t)); }
static void oval(V p, float r, float slim, V n, float light) { V a = unit(cross(n, ball())), b = cross(n, a); flat(p, mul(a, r), mul(b, r * slim), light); }

// ---- the drawing: a picture's own part of the sheet, in points four times as fine
static float *sheet; static float *zb, *lb, *nb; static int W, H;
static float tiltS, tiltC;
#define GN 72
static float *dens; static V lo, cellv;
static int cellAt(V p, int *i, int *j, int *k) { *i = (int)floorf((p.x - lo.x) / cellv.x); *j = (int)floorf((p.y - lo.y) / cellv.y); *k = (int)floorf((p.z - lo.z) / cellv.z); return *i >= 0 && *j >= 0 && *k >= 0 && *i < GN && *j < GN && *k < GN; }
static float densAt(V p) { int i, j, k; return cellAt(p, &i, &j, &k) ? dens[(k * GN + j) * GN + i] : 0; }
static V DIRS[40]; static float DW[40]; static int ND;
static void dirs(void) { ND = 0; float el[4] = { 80, 48, 18, -14 }; int n[4] = { 3, 7, 8, 6 }; float w[4] = { 1.0f, 1.0f, 0.62f, 0.16f }; for (int e = 0; e < 4; e++) for (int i = 0; i < n[e]; i++) { float a = 6.2832f * (i + 0.37f * e) / n[e], y = el[e] * 0.0174533f; DIRS[ND] = v(cosf(a) * cosf(y), sinf(y), sinf(a) * cosf(y)); DW[ND++] = w[e]; } }
// how much of the sky is seen from there, 0 to 1, a face's own way counted a little
static float skySeen(V p, V n, float thick, float floorY) {
  float s = 0, all = 0, step = (cellv.x + cellv.y + cellv.z) / 3;
  for (int d = 0; d < ND; d++) {
    float w = DW[d] * (0.45f + 0.55f * clampf(dot(n, DIRS[d]) * 0.8f + 0.4f, 0, 1)), tau = 0; all += w; V q = add(p, mul(DIRS[d], step * 1.1f)), go = mul(DIRS[d], step);
    for (int k = 0; k < 60 && tau < 5; k++, q = add(q, go)) { if (q.y < floorY || q.x < lo.x - step || q.y > lo.y + GN * cellv.y || q.x > lo.x + GN * cellv.x || q.z < lo.z || q.z > lo.z + GN * cellv.z) break; tau += densAt(q) * step; }
    s += w * expf(-tau * thick);
  }
  return s / all;
}
static void begin(int w, int h) { W = w * SS; H = h * SS; zb = realloc(zb, W * H * 4); lb = realloc(lb, W * H * 4); nb = realloc(nb, W * H * 8); for (int i = 0; i < W * H; i++) zb[i] = -1e9f; memset(lb, 0, W * H * 4); memset(nb, 0, W * H * 8); leaves = 0; }
// draws the list: `wide`, `high` metres (or whatever) across the picture; its foot at y = `foot`; thick: how dark leaves are to light
static void draw(float wide, float high, float foot, float thick, float floorY) {
  V hi = v(-1e9f, -1e9f, -1e9f); lo = v(1e9f, 1e9f, 1e9f);
  for (int i = 0; i < leaves; i++) { V p = leaf[i].p; if (p.x < lo.x) lo.x = p.x; if (p.y < lo.y) lo.y = p.y; if (p.z < lo.z) lo.z = p.z; if (p.x > hi.x) hi.x = p.x; if (p.y > hi.y) hi.y = p.y; if (p.z > hi.z) hi.z = p.z; }
  lo = sub(lo, v(0.01f, 0.01f, 0.01f)); hi = add(hi, v(0.01f, 0.01f, 0.01f)); cellv = mul(sub(hi, lo), 1.0f / GN); float vol = cellv.x * cellv.y * cellv.z;
  dens = realloc(dens, GN * GN * GN * 4); memset(dens, 0, GN * GN * GN * 4); int a, b, c;
  for (int i = 0; i < leaves; i++) if (!leaf[i].stick && cellAt(leaf[i].p, &a, &b, &c)) dens[(c * GN + b) * GN + a] += 0.5f * 3.14f * sqrtf(dot(leaf[i].a, leaf[i].a) * dot(leaf[i].b, leaf[i].b)) / vol;
  // (smoothed once: neighbours share, or every cell would show as a block)
  { float *t = malloc(GN * GN * GN * 4); for (int pass = 0; pass < 3; pass++) { int st = pass == 0 ? 1 : pass == 1 ? GN : GN * GN; memcpy(t, dens, GN * GN * GN * 4); for (int i = st; i < GN * GN * GN - st; i++) dens[i] = 0.5f * t[i] + 0.25f * (t[i - st] + t[i + st]); } free(t); }
  float sx = W / wide, sy = H / high;
  for (int i = 0; i < leaves; i++) {
    Leaf L = leaf[i];
    if (L.stick) {
      int n = 1 + (int)(sqrtf(dot(L.a, L.a)) * sy / 40); for (int part = 0; part < n; part++) {
        float t0 = (float)part / n, t1 = (float)(part + 1) / n; V p = add(L.p, mul(L.a, t0)), q = add(L.p, mul(L.a, t1)), mid = lerp(p, q, 0.5f);
        float vis = skySeen(mid, v(0, 0.3f, 1), thick, floorY), x0 = (p.x + wide / 2) * sx, x1 = (q.x + wide / 2) * sx, y0 = (p.y * tiltC - p.z * tiltS - foot) * sy, y1 = (q.y * tiltC - q.z * tiltS - foot) * sy, z0 = p.z * tiltC + p.y * tiltS, z1 = q.z * tiltC + q.y * tiltS, r0 = L.b.x + (L.b.y - L.b.x) * t0, r1 = L.b.x + (L.b.y - L.b.x) * t1, R = fmaxf(r0, r1) * sy + 1;
        float dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy + 1e-6f;
        for (int yy = (int)fmaxf(0, fminf(y0, y1) - R); yy <= fminf(H - 1, fmaxf(y0, y1) + R); yy++) for (int xx = (int)fmaxf(0, fminf(x0, x1) - R); xx <= fminf(W - 1, fmaxf(x0, x1) + R); xx++) {
          float t = clampf(((xx + 0.5f - x0) * dx + (yy + 0.5f - y0) * dy) / l2, 0, 1), ex = (xx + 0.5f - x0 - dx * t) / sx, ey = (yy + 0.5f - y0 - dy * t) / sy, r = r0 + (r1 - r0) * t, d2 = ex * ex + ey * ey; if (d2 > r * r) continue;
          float nz = sqrtf(1 - d2 / (r * r)), z = z0 + (z1 - z0) * t + r * nz; int o = yy * W + xx; if (z <= zb[o]) continue; zb[o] = z; lb[o] = L.light * (0.18f + 0.82f * vis) * (0.86f + 0.28f * rnd()); nb[o * 2] = ex / r; nb[o * 2 + 1] = ey / r;
        }
      }
      continue;
    }
    V n = unit(cross(L.a, L.b)); if (n.z * tiltC + n.y * tiltS < 0) n = mul(n, -1);
    // the crown's own roundness: which way leaves get fewer
    V g = v(densAt(add(L.p, v(-2.2f * cellv.x, 0, 0))) - densAt(add(L.p, v(2.2f * cellv.x, 0, 0))), densAt(add(L.p, v(0, -2.2f * cellv.y, 0))) - densAt(add(L.p, v(0, 2.2f * cellv.y, 0))), densAt(add(L.p, v(0, 0, -2.2f * cellv.z))) - densAt(add(L.p, v(0, 0, 2.2f * cellv.z)))); g = dot(g, g) > 1e-6f ? unit(g) : v(0, 0.6f, 0.8f);
    V m = unit(add(mul(n, 0.55f), g)); float vis = skySeen(L.p, m, thick, floorY), lite = L.light * (0.10f + 0.90f * powf(vis, 0.85f));
    float ax = L.a.x * sx, ay = (L.a.y * tiltC - L.a.z * tiltS) * sy, bx = L.b.x * sx, by = (L.b.y * tiltC - L.b.z * tiltS) * sy, cx = (L.p.x + wide / 2) * sx, cy = (L.p.y * tiltC - L.p.z * tiltS - foot) * sy, cz = L.p.z * tiltC + L.p.y * tiltS;
    float det = ax * by - ay * bx, ex = fabsf(ax) + fabsf(bx) + 0.5f, ey = fabsf(ay) + fabsf(by) + 0.5f; if (fabsf(det) < 0.25f) { float s = det < 0 ? -0.25f : 0.25f; det = s; }
    for (int yy = (int)fmaxf(0, cy - ey); yy <= fminf(H - 1, cy + ey); yy++) for (int xx = (int)fmaxf(0, cx - ex); xx <= fminf(W - 1, cx + ex); xx++) {
      float dx = xx + 0.5f - cx, dy = yy + 0.5f - cy, s = (dx * by - dy * bx) / det, t = (ax * dy - ay * dx) / det; if (s * s + t * t > 1) continue;
      int o = yy * W + xx; if (cz <= zb[o]) continue; zb[o] = cz; lb[o] = lite * (0.93f + 0.14f * s); nb[o * 2] = m.x; nb[o * 2 + 1] = m.y * tiltC - m.z * tiltS;
    }
  }
}
// into the sheet: picture k, from row y0 up; `mean`: how light it is to be on the whole
static void lay(int k, int y0, float mean, float spread) {
  int w = W / SS, h = H / SS; double s = 0, n = 0; for (int i = 0; i < W * H; i++) if (zb[i] > -1e8f) { s += lb[i]; n++; } float m0 = s / n;
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
    float l = 0, a = 0, nx = 0, ny = 0; for (int j = 0; j < SS; j++) for (int i = 0; i < SS; i++) { int o = (y * SS + j) * W + x * SS + i; if (zb[o] < -1e8f) continue; a++; l += lb[o]; nx += nb[o * 2]; ny += nb[o * 2 + 1]; }
    if (!a) continue; float *q = sheet + ((y0 + y) * ONE * MANY + k * ONE + x) * 4; if (x < 3 || x > w - 4) continue; q[0] = clampf(mean * powf(l / a / m0, spread), 0.02f, 1); q[1] = a / (SS * SS); q[2] = nx / a; q[3] = ny / a;
  }
  fprintf(stderr, "picture %d at %d: %d shapes, covers %.2f\n", k, y0, leaves, n / (W * H));
}

// ---- what grows
// a clump of leaves round a twig's end: `r` how big, `flatness` how level it lies
static void clump(V c, float r, float squash, int n, float size, float light, V out) {
  for (int i = 0; i < n; i++) { V d = ball(); float q = sqrtf(dot(d, d)); d = mul(d, (0.35f + 0.65f * q) / q * 0.98f); V p = add(c, v(d.x * r, d.y * r * squash, d.z * r)), nn = unit(add(add(mul(ball(), 0.9f), v(0, 0.55f, 0)), mul(unit(add(d, mul(out, 0.6f))), 0.5f))); oval(p, size * (0.65f + 0.7f * rnd()), 0.62f, nn, light * (0.80f + 0.4f * rnd())); }
}
// a broadleaf tree: `lobes` heads of its crown {x, y, z, r}; every one has a bough of its own from the trunk, twigs, and clumps on them
static void broad(V at, float s, const float (*lobes)[4], int n, float trunk, float fork, float lean, float leafSize, int twigs, int per, float light, float bark) {
  V foot = at, top = add(at, v(lean * s, fork * s, 0)); curve(foot, add(lerp(foot, top, 0.5f), v(0.02f * s, 0, 0)), top, trunk * s, trunk * 0.72f * s, 8, bark);
  for (int i = 0; i < n; i++) {
    V c = add(at, v(lobes[i][0] * s, lobes[i][1] * s, lobes[i][2] * s)); float r = lobes[i][3] * s; V from = lerp(foot, top, 0.72f + 0.28f * rnd()), m = add(lerp(from, c, 0.45f), v(0, 0.05f * s * (0.3f + rnd()), 0)); curve(from, m, c, trunk * 0.42f * s, trunk * 0.12f * s, 9, bark);
    for (int k = 0; k < twigs; k++) {
      V d = ball(); d = mul(unit(add(d, v(0, 0.22f, 0))), 0.50f + 0.55f * powf(rnd(), 0.7f)); if (d.y < -0.35f) d.y *= 0.55f; V e = add(c, v(d.x * r, d.y * r * 0.86f, d.z * r)), b = bend(from, m, c, 0.45f + 0.55f * rnd()); curve(b, add(lerp(b, e, 0.5f), v(0, 0.02f * s, 0)), e, trunk * 0.09f * s, trunk * 0.03f * s, 4, bark);
      float cr = r * (0.20f + 0.20f * rnd()); clump(e, cr, 0.62f, per, leafSize * s, light * (0.86f + 0.28f * rnd()), unit(d)); if (rnd() < 0.5f) clump(add(e, mul(ball(), cr * 1.3f)), cr * 0.6f, 0.6f, per / 3, leafSize * s, light, unit(d));
    }
  }
}
// a fir: whorls of boughs, each a spray of hanging twigs clothed in needles. `gaps`: an old one that has lost some
static void firTree(V at, float s, float girth, float old, float detail, float light) {
  V top = add(at, v(0.012f * old * s, s, 0)); curve(at, add(at, v(-0.022f * old * s, 0.5f * s, 0)), top, 0.0105f * s, 0.0012f * s, 14, 0.42f);
  float y = old > 0.5f ? 0.11f : 0.035f, hole[7][3]; for (int i = 0; i < 7; i++) { hole[i][0] = 0.12f + 0.75f * rnd(); hole[i][1] = 6.283f * rnd(); hole[i][2] = 0.03f + 0.05f * rnd(); }
  while (y < 0.985f) {
    int n = 5 + (int)(3 * rnd()); float turn = 6.283f * rnd(), full = girth * powf(1 - y, old > 0.5f ? 0.66f : 0.80f) * (y < 0.10f ? 0.80f + 2 * y : 1) + 0.006f;
    for (int i = 0; i < n; i++) {
      float a = turn + 6.283f * (i + 0.5f * rnd()) / n, len = full * (old > 0.5f ? 0.45f + 0.72f * rnd() : 0.74f + 0.36f * rnd()) * s; int miss = 0; if (old > 0.5f) for (int h = 0; h < 7; h++) if (fabsf(y - hole[h][0]) < hole[h][2] && cosf(a - hole[h][1]) > -0.1f) miss = 1; if (miss) continue;
      float yy = y + 0.012f * rn(), rise = 0.55f * powf(yy, 2.2f), droop = 0.34f * (1 - yy) + 0.05f * old; V out = v(cosf(a), 0, sinf(a)), side = v(-out.z, 0, out.x), b0 = add(at, v(0.012f * old * s * yy, yy * s, 0)), tip = add(b0, add(mul(out, len), v(0, len * (rise - droop), 0))), mid = add(lerp(b0, tip, 0.55f), v(0, -len * 0.10f * (1 - yy), 0));
      curve(b0, mid, tip, 0.0030f * s * (1 - 0.7f * yy), 0.0008f * s, 5, 0.40f);
      int tw = (int)(detail * (5 + 26 * len / (0.20f * s))); for (int t = 0; t < tw; t++) {
        float q = 0.10f + 0.90f * sqrtf(rnd()), sd = rnd() < 0.5f ? -1 : 1, tl = len * (0.10f + 0.36f * (1 - q)) * (0.6f + 0.7f * rnd()) + 0.004f * s; V p = bend(b0, mid, tip, q), dir = unit(add(add(mul(out, 0.75f), mul(side, sd * (0.55f + 0.6f * rnd()))), v(0, -0.30f * (1 - yy) - 0.28f * rnd(), 0)));
        int nd = 3 + (int)(tl / (0.0045f * s)); float lt = light * (0.72f + 0.34f * q + 0.22f * rnd()); for (int k = 0; k < nd; k++) { V c = add(p, mul(dir, tl * (k + rnd()) / nd)); c.y -= 0.20f * tl * ((float)k / nd) * ((float)k / nd) * (1 - yy); V nn = unit(add(v(0, 0.9f, 0), mul(ball(), 0.8f))), al = unit(add(dir, mul(ball(), 0.7f))), bb = unit(cross(nn, al)); flat(c, mul(al, 0.0065f * s * (0.7f + 0.6f * rnd())), mul(bb, 0.0023f * s), lt * (0.85f + 0.3f * rnd())); }
      }
    }
    y += (0.0135f + 0.010f * rnd()) * (old > 0.5f ? 1.25f : 1);
  }
  for (int i = 0; i < 40; i++) { V c = add(at, v(0.012f * old * s + 0.003f * rn() * s, s * (0.965f + 0.033f * rnd()), 0.003f * rn() * s)); flat(c, v(0.004f * s * rn(), 0.005f * s, 0), v(0.0016f * s, 0, 0), light); }
}
// a pine: a bare crooked trunk, a few heavy limbs, needles in level cushions at their ends
static void pineTree(V at, float s, float light, int limbs, float detail) {
  V a1 = add(at, v(0.035f * s, 0.50f * s, 0)), a2 = add(at, v(-0.005f * s, 0.93f * s, 0.01f * s)); curve(at, add(at, v(-0.015f * s, 0.26f * s, 0)), a1, 0.0125f * s, 0.0095f * s, 9, 0.52f); curve(a1, add(a1, v(0.022f * s, 0.2f * s, 0)), a2, 0.0095f * s, 0.0026f * s, 9, 0.62f);
  for (int i = 0; i < 5; i++) { V p = lerp(at, a1, 0.45f + 0.5f * rnd()); float a = 6.283f * rnd(); stick(p, add(p, v(cosf(a) * 0.05f * s, 0.008f * s * rn(), sinf(a) * 0.05f * s)), 0.0025f * s, 0.0008f * s, 0.5f); }          // (dead stubs)
  for (int i = 0; i < limbs; i++) {
    float t = (i + 0.7f * rnd()) / limbs, a = 2.399963f * i + 0.6f * rnd(), y = 0.02f + 0.96f * t, reach = (0.225f * powf(1 - 0.82f * t, 0.75f) + 0.02f) * (0.62f + 0.55f * rnd()) * s; V from = bend(a1, add(a1, v(0.022f * s, 0.2f * s, 0)), a2, y), out = v(cosf(a), 0, sinf(a)), tip = add(from, add(mul(out, reach), v(0, reach * (0.10f + 0.65f * t + 0.25f * rnd()), 0))), mid = add(lerp(from, tip, 0.5f), v(0, -0.10f * reach + 0.12f * reach * rnd(), 0));
    curve(from, mid, tip, 0.0055f * s * (1 - 0.6f * t), 0.0016f * s, 7, 0.70f);
    int cush = 4 + (int)(5 * rnd()); for (int c = 0; c < cush; c++) {
      float q = 0.48f + 0.55f * rnd(); V p = bend(from, mid, tip, fminf(q, 1)), e = add(p, v(0.050f * s * rn(), 0.010f * s + 0.016f * s * rnd(), 0.050f * s * rn())); stick(p, e, 0.0014f * s, 0.0008f * s, 0.55f); float r = (0.026f + 0.026f * rnd()) * s; int tufts = (int)(detail * (12 + 1500 * r * r / (s * s) * 14));
      for (int k = 0; k < tufts; k++) { V d = ball(), b = add(e, v(d.x * r * 1.35f, d.y * r * 0.42f, d.z * r * 1.35f)); float lt = light * (0.78f + 0.44f * rnd()); for (int nn = 0; nn < 7; nn++) { V dir = unit(add(add(ball(), v(0, 0.75f, 0)), mul(d, 0.5f))), sd = unit(cross(dir, ball())); flat(add(b, mul(dir, 0.0050f * s)), mul(dir, 0.0062f * s), mul(sd, 0.0015f * s), lt * (0.85f + 0.3f * rnd())); } }
    }
  }
}
// a bush: stems from the ground, clumps on them, as wide as `w` and as high as `h`
static void bushOf(float x, float w, float h, float d, int stems, int per, float size, float light, float spike) {
  for (int i = 0; i < stems; i++) {
    V dd = ball(); float up = powf(rnd(), 0.75f); V e = v(x + dd.x * w, h * up * sqrtf(fmaxf(0.04f, 1 - dd.x * dd.x * 0.85f)) + 0.02f, dd.z * d), b = v(x + dd.x * w * 0.4f, 0, dd.z * d * 0.4f); curve(b, add(lerp(b, e, 0.5f), v(0, 0.06f, 0)), e, 0.006f, 0.002f, 4, 0.42f); clump(e, 0.050f + 0.055f * rnd(), 0.8f, per, size, light * (0.82f + 0.36f * rnd()), unit(v(dd.x, 0.6f, dd.z)));
    if (rnd() < spike) { V t = add(e, v(0.10f * rn(), 0.10f + 0.12f * rnd(), 0.05f * rn())); stick(e, t, 0.0022f, 0.0008f, 0.75f); for (int k = 0; k < 14; k++) oval(add(lerp(e, t, rnd()), mul(ball(), 0.012f)), size * 0.8f, 0.5f, unit(add(ball(), v(0, 0.6f, 0))), light); }
  }
}

// ---- rock: lumps, each cut to its shape by a dozen planes and its edges worn, marched into
#define CUTS 13
typedef struct { V c, n[CUTS]; float d[CUTS], big, tone; } Lump; static Lump lump[48]; static int lumps; static float rough1, grassy;
static float h3(int x, int y, int z) { unsigned n = (unsigned)x * 73856093u ^ (unsigned)y * 19349663u ^ (unsigned)z * 83492791u; n = (n ^ (n >> 13)) * 1274126177u; return (float)((n ^ (n >> 16)) & 0xffff) / 65535.0f; }
static float noise3(V p) { int i = (int)floorf(p.x), j = (int)floorf(p.y), k = (int)floorf(p.z); float x = p.x - i, y = p.y - j, z = p.z - k; x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); z = z * z * (3 - 2 * z); float s = 0; for (int a = 0; a < 8; a++) s += h3(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2)) * ((a & 1) ? x : 1 - x) * ((a >> 1 & 1) ? y : 1 - y) * ((a >> 2) ? z : 1 - z); return s; }
static float fbm(V p) { return 0.5f * noise3(p) + 0.27f * noise3(mul(p, 2.13f)) + 0.15f * noise3(mul(p, 4.4f)) + 0.08f * noise3(mul(p, 9.1f)) - 0.5f; }
static int who; static float soft1 = 0.02f;
static float solid(V p) {
  float d = 1e9f; for (int i = 0; i < lumps; i++) { Lump *b = lump + i; V q = sub(p, b->c); float far = sqrtf(dot(q, q)) - b->big; if (far > d) continue; if (far > 0.25f) { if (far < d) { d = far; who = i; } continue; }
    float e = -1e9f; for (int k = 0; k < CUTS; k++) { float f = dot(q, b->n[k]) - b->d[k], h = clampf(0.5f + 0.5f * (f - e) / soft1, 0, 1); e = e < -1e8f ? f : e + (f - e) * h + soft1 * h * (1 - h); } if (e < d) { d = e; who = i; } }
  return d;
}
static float rockD(V p) { float d = solid(p); if (d > 0.12f) return d - 0.05f; float ledge = fabsf(noise3(v(p.x * 3, p.y * 15 + p.x * 3, p.z * 3)) - 0.5f); return d + rough1 * fbm(mul(p, 6)) + 0.45f * rough1 * fbm(mul(p, 19)) + 0.35f * rough1 * ss(0.09f, 0.0f, ledge); }
// a lump of rock about c, a x b x h across; its beds dip by `dip`; `level`: how much it is a slab with a level top
static void rock(float x, float y, float z, float a, float h, float b, float dip, float level, float tone) {
  Lump L; L.c = v(x, y, z); L.big = 1.15f * fmaxf(a, fmaxf(b, h)) + 0.02f; L.tone = tone;
  for (int k = 0; k < CUTS; k++) { V n = unit(ball()); if (k == 0) n = v(0.10f * rn(), 1, 0.12f * rn()); else if (k < 5) { float t = 1.5708f * k + 0.45f * rn(); n = v(cosf(t), 0.16f * rn() + 0.10f, sinf(t)); } n = unit(n); float d = (k == 0 ? 0.92f : k < 5 ? 0.90f : 0.86f + 0.16f * level) * sqrtf(n.x * n.x * a * a + n.y * n.y * h * h + n.z * n.z * b * b) * (0.90f + 0.16f * rnd()); float c1 = cosf(dip), s1 = sinf(dip); L.n[k] = v(n.x * c1 - n.y * s1, n.x * s1 + n.y * c1, n.z); L.d[k] = d; }
  lump[lumps++] = L;
}
static void march(float wide, float high, float foot, float cut) {
  float sx = W / wide, sy = H / high; int st = 2;          // (every second of the fine points: two looks a side for each of the sheet's)
  for (int yy = 0; yy < H; yy += st) for (int xx = 0; xx < W; xx += st) {
    float x = (xx + st * 0.5f) / sx - wide / 2, sY = (yy + st * 0.5f) / sy + foot, z = 1.6f; int hit = 0; V p = v(0, 0, 0); for (int k = 0; k < 130 && z > -1.6f; k++) { p = v(x, sY * tiltC + z * tiltS, z * tiltC - sY * tiltS); float d = rockD(p); if (d < 0.0012f) { hit = 1; break; } z -= fmaxf(d * 0.72f, 0.0012f); }
    if (!hit || p.y < cut) continue;
    float e = 0.004f; V n = unit(v(rockD(add(p, v(e, 0, 0))) - rockD(add(p, v(-e, 0, 0))), rockD(add(p, v(0, e, 0))) - rockD(add(p, v(0, -e, 0))), rockD(add(p, v(0, 0, e))) - rockD(add(p, v(0, 0, -e)))));
    solid(p); float tone = lump[who].tone, s = 0, all = 0; for (int d = 0; d < ND; d++) { float w = DW[d] * fmaxf(0, dot(n, DIRS[d]) + 0.12f); if (w <= 0) continue; all += w; float open = 1, t = 0.02f; for (int k = 0; k < 9 && open > 0.02f; k++) { float q = rockD(add(add(p, mul(n, 0.006f)), mul(DIRS[d], t))); open = fminf(open, clampf(0.5f + 7.0f * q / t, 0, 1)); t += fmaxf(q, 0.025f); if (t > 0.9f) break; } s += w * open; }
    float vis = s / fmaxf(all, 1e-4f), band = noise3(v(p.x * 2, p.y * 24, p.z * 2)), l = tone * (0.76f + 0.16f * band + 0.55f * fbm(mul(p, 9)) + 0.6f * fbm(mul(p, 40))) * (0.16f + 0.84f * vis); if (grassy > 0 && n.y > 0.80f + 0.25f * fbm(mul(p, 11))) l = l * 0.7f + 0.10f + 0.22f * rnd() * vis;
    for (int j = 0; j < st; j++) for (int i = 0; i < st; i++) { int o = (yy + j) * W + xx + i; zb[o] = z; lb[o] = l; nb[o * 2] = n.x; nb[o * 2 + 1] = n.y * tiltC - n.z * tiltS; }
  }
}

static void tilt(float deg) { tiltS = sinf(deg * 0.0174533f); tiltC = cosf(deg * 0.0174533f); }
int main(int argc, char **argv) {
  sheet = calloc(ONE * MANY * HIGH * 4, 4); dirs(); const float B = 0.985f;
  // 0 a fir clothed to the ground; 4 an old one
  seed1 = 31; tilt(9); begin(ONE, HIGH); firTree(v(0, 0, 0), 0.985f, 0.205f, 0, 1.0f, 1.0f); draw(0.5f, 1, -0.012f, 0.75f, 0); lay(0, 0, 0.50f, 0.78f);
  seed1 = 581; begin(ONE, HIGH); firTree(v(0, 0, 0), 0.985f, 0.190f, 1, 1.0f, 1.0f); draw(0.5f, 1, -0.012f, 0.75f, 0); lay(4, 0, 0.49f, 0.80f);
  // 1 a pine
  seed1 = 77; begin(ONE, HIGH); pineTree(v(-0.01f, 0, 0), 0.97f, 1.0f, 19, 1.0f); draw(0.5f, 1, -0.004f, 0.75f, 0); lay(1, 0, 0.44f, 0.95f);
  // 2 a broadleaf tree in full leaf (its picture is drawn 0.66 as wide as high)
  { static const float L[][4] = { { -0.15f, 0.42f, 0.04f, 0.13f }, { 0.16f, 0.45f, 0.02f, 0.135f }, { 0.0f, 0.40f, 0.15f, 0.13f }, { 0.02f, 0.42f, -0.16f, 0.13f }, { -0.19f, 0.60f, 0.0f, 0.12f }, { 0.19f, 0.63f, -0.03f, 0.115f }, { -0.05f, 0.62f, 0.17f, 0.14f }, { 0.09f, 0.60f, 0.14f, 0.12f }, { 0.0f, 0.66f, -0.15f, 0.13f }, { -0.10f, 0.78f, 0.04f, 0.12f }, { 0.10f, 0.80f, 0.02f, 0.12f }, { 0.0f, 0.88f, 0.0f, 0.095f }, { 0.0f, 0.56f, 0.0f, 0.12f } };
    seed1 = 131; begin(ONE, HIGH); broad(v(0, 0, 0), 1, L, 13, 0.021f, 0.36f, 0.012f, 0.0068f, 24, 85, 1.0f, 0.55f); draw(0.66f, 1, -0.004f, 0.62f, 0); lay(2, 0, 0.40f, 1.0f); }
  // 5 a tree the wind has bent, several stems
  { static const float L[][4] = { { -0.10f, 0.42f, 0.02f, 0.085f }, { 0.02f, 0.38f, 0.08f, 0.09f }, { 0.10f, 0.47f, -0.05f, 0.10f }, { -0.02f, 0.58f, 0.0f, 0.10f }, { 0.12f, 0.62f, 0.06f, 0.10f }, { 0.06f, 0.74f, 0.0f, 0.095f }, { 0.155f, 0.76f, -0.03f, 0.08f }, { 0.13f, 0.88f, 0.0f, 0.075f } };
    seed1 = 171; begin(ONE, HIGH); broad(v(-0.05f, 0, 0), 1, L, 4, 0.016f, 0.24f, 0.03f, 0.0066f, 22, 70, 1.0f, 0.6f); broad(v(-0.02f, 0, 0.02f), 1, L + 4, 4, 0.015f, 0.30f, 0.06f, 0.0066f, 22, 70, 1.0f, 0.6f); draw(0.5f, 1, -0.004f, 0.62f, 0); lay(5, 0, 0.39f, 1.0f); }
  // the lower halves: 3 gorse, 7 bramble (drawn about 1.55 as wide as high), 6 reeds and rough grass
  seed1 = 211; tilt(12); begin(ONE, HIGH / 2); bushOf(-0.30f, 0.34f, 0.60f, 0.30f, 85, 130, 0.0135f, 1, 0.5f); bushOf(0.26f, 0.42f, 0.82f, 0.34f, 130, 130, 0.0135f, 1, 0.5f); bushOf(0.0f, 0.68f, 0.34f, 0.40f, 90, 110, 0.0135f, 1, 0.3f); draw(1.55f, 1, -0.04f, 0.62f, 0); lay(3, 0, 0.40f, 1.0f);
  seed1 = 317; begin(ONE, HIGH / 2); bushOf(-0.36f, 0.30f, 0.42f, 0.30f, 60, 90, 0.0155f, 1, 0.8f); bushOf(0.12f, 0.36f, 0.56f, 0.34f, 80, 90, 0.0155f, 1, 0.9f); bushOf(0.42f, 0.26f, 0.38f, 0.30f, 45, 90, 0.0155f, 1, 0.8f); for (int i = 0; i < 46; i++) { V b = v(1.2f * (rnd() - 0.5f), 0, 0.4f * (rnd() - 0.5f)), e = add(b, v(0.42f * rn(), 0.35f + 0.55f * rnd(), 0.1f * rn())); curve(b, add(lerp(b, e, 0.5f), v(0, 0.22f, 0)), e, 0.0052f, 0.0022f, 8, 0.95f); for (int k = 0; k < 16; k++) oval(add(lerp(b, e, 0.3f + 0.7f * rnd()), add(v(0, 0.07f, 0), mul(ball(), 0.03f))), 0.016f, 0.6f, unit(add(ball(), v(0, 0.8f, 0))), 1.0f); } draw(1.55f, 1, -0.04f, 0.62f, 0); lay(7, 0, 0.40f, 1.0f);
  seed1 = 271; tilt(8); begin(ONE, HIGH / 2); for (int i = 0; i < 420; i++) { float a = 6.283f * rnd(), r = 0.20f * sqrtf(rnd()), tall = (0.42f + 0.50f * rnd()) * (1 - 1.1f * r); V b = v(cosf(a) * r * 1.5f, 0, sinf(a) * r), e = add(b, v((cosf(a) * r * 1.6f + 0.10f + 0.10f * rn()) * 1.0f, tall, sinf(a) * r)), m = add(b, v((e.x - b.x) * 0.25f, tall * 0.72f, 0)); float r0 = 0.0060f + 0.003f * rnd(); V last = b; for (int k = 1; k <= 9; k++) { float t = k / 9.0f; V q = bend(b, m, e, t); float lt = (0.35f + 0.75f * t) * (0.7f + 0.5f * rnd()); stick(last, q, r0 * (1.05f - 0.85f * (t - 0.11f)), r0 * (1.05f - 0.85f * t), lt); V mid = lerp(last, q, 0.5f); flat(mid, mul(sub(q, last), 0.4f), v(r0 * 0.6f, 0, 0), lt); last = q; } if (i % 7 == 0) for (int k = 0; k < 9; k++) flat(add(e, v(0.004f * rn(), -0.03f + 0.05f * k / 9, 0.004f)), v(0.002f, 0.012f, 0), v(0.007f, 0, 0), 1.1f); } draw(1.05f, 1, -0.03f, 0.35f, 0); lay(6, 0, 0.56f, 0.9f);
  // the upper halves: a boulder and a smaller one, a sheep, a log
  int up = HIGH / 2 + 3, hh = HIGH / 2 - 6; seed1 = 401; tilt(12); grassy = 0;
  begin(ONE, hh); lumps = 0; rough1 = 0.055f; soft1 = 0.06f; rock(-0.12f, 0.24f, 0, 0.36f, 0.36f, 0.34f, 0.18f, 0, 1.0f); rock(0.02f, 0.40f, -0.06f, 0.24f, 0.27f, 0.25f, -0.25f, 0, 0.97f); rock(0.33f, 0.10f, 0.14f, 0.17f, 0.18f, 0.17f, -0.3f, 0, 0.92f); rock(-0.40f, 0.04f, 0.22f, 0.08f, 0.08f, 0.08f, 0.3f, 0, 0.95f); march(1.12f, 1, -0.05f, -0.02f); lay(3, up, 0.44f, 1.0f);
  begin(ONE, hh); { V c = v(-0.04f, 0.56f, 0); for (int i = 0; i < 5200; i++) { V d = unit(ball()); if (d.y < -0.8f) continue; float bump1 = 1 + 0.05f * sinf(d.x * 9) * sinf(d.y * 8 + d.z * 7); V p = add(c, v(d.x * 0.38f * bump1, d.y * 0.245f * bump1, d.z * 0.22f * bump1)); oval(p, 0.020f, 0.7f, unit(add(d, mul(ball(), 0.5f))), 0.9f + 0.25f * rnd()); } for (int i = 0; i < 900; i++) { V d = unit(ball()); V p = add(v(0.42f, 0.62f, 0.03f), v(d.x * 0.115f - d.y * 0.02f, d.y * 0.085f - d.x * 0.03f, d.z * 0.06f)); oval(p, 0.014f, 0.8f, d, 0.18f); } for (int s = -1; s < 2; s += 2) { V e = v(0.35f, 0.68f, 0.07f * s); flat(e, v(-0.05f, 0.015f, 0.02f * s), v(0.006f, 0.02f, 0), 0.16f); } float lx[4] = { -0.28f, -0.20f, 0.16f, 0.24f }; for (int i = 0; i < 4; i++) stick(v(lx[i], 0.42f, i % 2 ? 0.1f : -0.1f), v(lx[i] + 0.01f, 0.0f, i % 2 ? 0.1f : -0.1f), 0.030f, 0.020f, 0.22f); } draw(1.15f, 1, -0.03f, 0.10f, 0); lay(6, up, 0.52f, 1.0f);
  tilt(8); begin(ONE, hh); stick(v(-1.62f, 0.15f, 0), v(0.2f, 0.17f, 0.05f), 0.115f, 0.135f, 1.0f); stick(v(0.2f, 0.17f, 0.05f), v(1.60f, 0.20f, 0), 0.135f, 0.155f, 0.95f); stick(v(0.5f, 0.2f, 0), v(0.78f, 0.80f, 0.05f), 0.05f, 0.025f, 0.9f); stick(v(-0.7f, 0.2f, 0), v(-0.95f, 0.56f, 0.03f), 0.04f, 0.02f, 0.95f); for (int i = 0; i < 7; i++) { float a = 0.9f * i; stick(v(1.52f, 0.2f, 0), v(1.66f + 0.06f * rnd(), 0.2f + 0.32f * sinf(a), 0.2f * cosf(a)), 0.05f, 0.015f, 0.8f); } for (int i = 0; i < 420; i++) { float x = -1.6f + 3.2f * rnd(), a = 3.0f * rnd(); flat(v(x, 0.16f + 0.02f * x + 0.13f * sinf(a), 0.14f * cosf(a)), v(0.09f, 0.002f, 0), v(0, 0.004f, 0), 0.4f + 0.9f * rnd()); } draw(3.6f, 1, -0.02f, 0.1f, 0); lay(7, up, 0.45f, 1.0f);
  // 8 stands of trees, the side of a wood: firs below, a mixed one above (drawn 1.65 as wide as high)
  { static const float L[][4] = { { -0.14f, 0.36f, 0.04f, 0.15f }, { 0.15f, 0.38f, 0.02f, 0.15f }, { 0.0f, 0.30f, 0.15f, 0.15f }, { -0.15f, 0.66f, 0.0f, 0.13f }, { 0.15f, 0.68f, 0.05f, 0.13f }, { 0.0f, 0.70f, 0.13f, 0.14f }, { 0.0f, 0.86f, 0.0f, 0.12f } };
    seed1 = 509; tilt(9); begin(ONE, HIGH / 2 - 4); for (int i = 0; i < 19; i++) { float x = -0.72f + 1.44f * (i + 0.6f * rnd()) / 18.6f, z = -0.34f + 0.50f * ((i * 7) % 19) / 19.0f, s = (0.56f + 0.42f * rnd()) * (fabsf(x) > 0.66f ? 0.85f : 1); if (i == 12 || i == 4) broad(v(x, 0, z), s * 0.8f, L, 7, 0.018f, 0.36f, 0, 0.012f, 12, 30, 1.05f, 0.5f); else firTree(v(x, 0, z), s, 0.155f + 0.03f * rnd(), 0, 0.42f, 1.0f); } for (int i = 0; i < 90; i++) { float x = 1.52f * (rnd() - 0.5f); clump(v(x, 0.03f + 0.03f * rnd(), 0.16f + 0.10f * rnd()), 0.05f, 0.8f, 60, 0.008f, 0.42f, v(0, 1, 0)); } draw(1.65f, 1, -0.045f, 0.75f, 0); lay(8, 0, 0.44f, 0.84f);
    seed1 = 613; begin(ONE, HIGH / 2 - 6); for (int i = 0; i < 17; i++) { float x = -0.72f + 1.44f * (i + 0.7f * rnd()) / 16.8f, z = -0.36f + 0.56f * ((i * 7) % 17) / 17.0f, s = (0.52f + 0.46f * rnd() * rnd() + 0.10f * (i % 3 == 0)) * (fabsf(x) > 0.62f ? 0.80f : 1), lt = 0.66f + 0.62f * rnd(); if (i == 3 || i == 8 || i == 14) firTree(v(x, 0, z), 0.72f + 0.24f * rnd(), 0.13f, 0, 0.42f, 0.85f); else broad(v(x, 0, z), s, L, 7, 0.017f, 0.34f, 0.03f * rn(), 0.0095f, 13, 44, lt, 0.4f); } for (int i = 0; i < 170; i++) { float x = 1.54f * (rnd() - 0.5f); clump(v(x, 0.04f + 0.13f * rnd() * rnd(), 0.16f + 0.10f * rnd()), 0.05f, 0.8f, 60, 0.008f, 0.75f, v(0, 1, 0)); } draw(1.65f, 1, -0.045f, 0.62f, 0); lay(8, HIGH / 2 + 2, 0.35f, 0.95f); }
  // 9 rock that stands out of a hillside (drawn about 1.6 as wide as high): ledges one on the other, joints upright, fallen blocks at the foot, grass on the shelves
  for (int two = 0; two < 2; two++) {
    seed1 = two ? 737 : 701; tilt(12); begin(ONE, HIGH / 2 - 6); lumps = 0; rough1 = 0.060f; grassy = 1; soft1 = 0.014f; float dip = two ? 0.16f : -0.13f;
    if (two) { rock(0.06f, 0.06f, -0.22f, 0.62f, 0.32f, 0.40f, dip, 1, 1.0f); rock(-0.36f, 0.08f, -0.02f, 0.26f, 0.26f, 0.26f, dip, 1, 0.92f); rock(0.33f, 0.12f, -0.10f, 0.25f, 0.36f, 0.28f, dip, 1, 1.08f); rock(0.02f, 0.28f, -0.30f, 0.24f, 0.36f, 0.3f, dip, 1, 0.95f); }
    else { rock(0.0f, 0.08f, -0.25f, 0.60f, 0.36f, 0.42f, dip, 1, 1.0f); rock(0.20f, 0.36f, -0.12f, 0.27f, 0.50f, 0.28f, dip, 1, 1.05f); rock(-0.18f, 0.20f, -0.06f, 0.24f, 0.36f, 0.26f, dip, 1, 0.92f); rock(0.45f, 0.08f, 0.0f, 0.20f, 0.23f, 0.24f, dip, 1, 0.96f); rock(-0.47f, 0.03f, 0.02f, 0.20f, 0.17f, 0.22f, dip, 1, 1.02f); }
    for (int i = 0; i < 13; i++) { float x = 1.16f * (rnd() - 0.5f), y = (0.06f + 0.42f * rnd()) * (1 - 1.1f * fabsf(x)), r = 0.07f + 0.10f * rnd(); rock(x, y, 0.16f - 0.35f * y + 0.05f * rn(), r * 1.25f, r * 0.95f, r, dip + 0.12f * rn(), 0.6f, 0.82f + 0.34f * rnd()); }
    for (int i = 0; i < 9; i++) { float r = 0.025f + 0.05f * rnd(); rock(1.36f * (rnd() - 0.5f), r * 0.5f, 0.30f + 0.14f * rnd(), r * 1.2f, r, r, rn(), 0, 0.9f + 0.2f * rnd()); }
    march(1.60f, 1, -0.07f, -0.01f); lay(9, two ? HIGH / 2 + 2 : 0, two ? 0.38f : 0.40f, 1.0f);
  }
  FILE *f = fopen(argv[1], "wb"); fwrite(sheet, 16, ONE * MANY * HIGH, f); fclose(f); return 0;
}
