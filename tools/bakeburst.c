// Bakes the burst of a missile on an aircraft (src/burst-picture.js, art/burst.webp). Run by tools/bakeburst.py.
// Not drawn: worked out. A few litres of burning fuel are thrown out into a box of air that is still, and carried on the way the aircraft was going (to the right); the gas swells as it
// burns, leaves soot, cools by its own light, and rolls up. The air's own law (no more of it here than there but where something burns) is solved every step, on several grids, one coarser than the
// other. The box grows with the burst (`h`: how wide one of its cells is, in metres), so that the first tenth of a second is as fine as the last second.
// Written: 49 pictures, five bytes a point: which way its light leans (dx, dy), how bright it is lit from all round (m), how much it hides (a), how hot it is seen to be (h);
// and for each picture how wide the box was and where the middle of the burst stood.
//   bake <out> [cells across, 64 to 144] [seed]
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static int NX, NY, NZ; static size_t NN;
#define ID(i, j, k) ((size_t)(k) * NX * NY + (size_t)(j) * NX + (i))
#define EACH for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++)
#define PAR
static inline float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float ss(float a, float b, float x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
static inline uint32_t hash3(int x, int y, int z, uint32_t s) { uint32_t h = x * 374761393u + y * 668265263u + z * 2147483647u + s * 1274126177u; h = (h ^ (h >> 13)) * 1103515245u; h ^= h >> 16; h *= 2246822519u; return h ^ (h >> 13); }
static inline float u01(uint32_t h) { return (h & 0xffffff) / 16777216.0f; }
static float vn(float x, float y, float z, uint32_t s) {
  int i = floorf(x), j = floorf(y), k = floorf(z); float u = x - i, v = y - j, w = z - k, r = 0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  for (int c = 0; c < 8; c++) r += u01(hash3(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2), s)) * (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w); return r * 2 - 1;
}
// (the same out of a table, for the gusts: forty numbers a cell a step were half the work)
static float GT[64][64][64];
static inline float vt(float x, float y, float z) { int i = floorf(x), j = floorf(y), k = floorf(z); float u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); int i1 = (i + 1) & 63, j1 = (j + 1) & 63, k1 = (k + 1) & 63; i &= 63; j &= 63; k &= 63;
  float a = GT[k][j][i] + (GT[k][j][i1] - GT[k][j][i]) * u, b = GT[k][j1][i] + (GT[k][j1][i1] - GT[k][j1][i]) * u, c = GT[k1][j][i] + (GT[k1][j][i1] - GT[k1][j][i]) * u, d = GT[k1][j1][i] + (GT[k1][j1][i1] - GT[k1][j1][i]) * u; a += (b - a) * v; c += (d - c) * v; return a + (c - a) * w; }
static float fbm(float x, float y, float z, uint32_t s, int oct) { float a = 0.5f, r = 0; for (int o = 0; o < oct; o++) { r += a * vn(x, y, z, s + o * 7); x *= 2.03f; y = y * 2.03f + 3.7f; z = z * 2.03f + 1.3f; a *= 0.5f; } return r; }

static float *U, *V, *W, *T, *S, *F, *A, *B, *C, *Q, *P, *D, *WX, *WY, *WZ, *DP;
static inline float tri(const float *f, float x, float y, float z) {          // (x, y, z in cells, from the first one's own place)
  if (x < 0 || y < 0 || z < 0 || x > NX - 1.001f || y > NY - 1.001f || z > NZ - 1.001f) { if (x < -1 || y < -1 || z < -1 || x > NX || y > NY || z > NZ) return 0; x = cl(x, 0, NX - 1.001f); y = cl(y, 0, NY - 1.001f); z = cl(z, 0, NZ - 1.001f); }
  int i = (int)x, j = (int)y, k = (int)z; float u = x - i, v = y - j, w = z - k; const float *p = f + ID(i, j, k), *q = p + NX, *r = p + (size_t)NX * NY, *t = r + NX;
  float a = p[0] + (p[1] - p[0]) * u, b = q[0] + (q[1] - q[0]) * u, c = r[0] + (r[1] - r[0]) * u, d = t[0] + (t[1] - t[0]) * u; a += (b - a) * v; c += (d - c) * v; return a + (c - a) * w;
}
// what the air carries along for one step, there and back again to mend what the going blurs (MacCormack), kept within what stood round the place it came from
static void carry(const float *f, float *out, float ox, float oy, float oz, float s) {          // (ox..: where in its cell the number lives; s: cells a metre a second goes in this step)
  float *mid = Q;
  for (int pass = 0; pass < 2; pass++) { const float *src = pass ? mid : f; float *dst = pass ? out : mid, sg = pass ? 1 : -1;
    PAR for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) {
      float X = i + ox, Y = j + oy, Z = k + oz, u = tri(U, X, Y - 0.5f, Z - 0.5f), v = tri(V, X - 0.5f, Y, Z - 0.5f), w = tri(W, X - 0.5f, Y - 0.5f, Z); size_t id = ID(i, j, k);
      if ((fabsf(u) + fabsf(v) + fabsf(w)) * s < 0.04f) { dst[id] = f[id]; continue; }
      float hx = X - 0.5f * s * u, hy = Y - 0.5f * s * v, hz = Z - 0.5f * s * w;
      if (!pass) { u = tri(U, hx, hy - 0.5f, hz - 0.5f); v = tri(V, hx - 0.5f, hy, hz - 0.5f); w = tri(W, hx - 0.5f, hy - 0.5f, hz); dst[id] = tri(src, i - s * u, j - s * v, k - s * w); }
      else {
        hx = X + 0.5f * s * u; hy = Y + 0.5f * s * v; hz = Z + 0.5f * s * w; float u1 = tri(U, hx, hy - 0.5f, hz - 0.5f), v1 = tri(V, hx - 0.5f, hy, hz - 0.5f), w1 = tri(W, hx - 0.5f, hy - 0.5f, hz);
        float back = tri(mid, i + s * u1, j + s * v1, k + s * w1), r = mid[id] + 0.5f * (f[id] - back);
        hx = X - 0.5f * s * u; hy = Y - 0.5f * s * v; hz = Z - 0.5f * s * w; u = tri(U, hx, hy - 0.5f, hz - 0.5f); v = tri(V, hx - 0.5f, hy, hz - 0.5f); w = tri(W, hx - 0.5f, hy - 0.5f, hz);
        int a = (int)cl(i - s * u, 0, NX - 2), b = (int)cl(j - s * v, 0, NY - 2), c = (int)cl(k - s * w, 0, NZ - 2); float lo = 1e9f, hi = -1e9f;
        for (int q = 0; q < 8; q++) { float g = f[ID(a + (q & 1), b + (q >> 1 & 1), c + (q >> 2))]; lo = g < lo ? g : lo; hi = g > hi ? g : hi; }
        dst[id] = cl(r, lo, hi);
      }
    } }
}
// (the three that live in the middle of a cell go together: the way back is worked out once)
static void carry3(float *f[3], float *out[3], float s) {
  static float *mid[3]; if (!mid[0]) for (int q = 0; q < 3; q++) mid[q] = malloc(NN * 4);
  for (int pass = 0; pass < 2; pass++) EACH { size_t id = ID(i, j, k); float u = 0.5f * (U[id] + (i < NX - 1 ? U[id + 1] : 0)), v = 0.5f * (V[id] + (j < NY - 1 ? V[id + NX] : 0)), w = 0.5f * (W[id] + (k < NZ - 1 ? W[id + (size_t)NX * NY] : 0));
    if (!pass && (fabsf(u) + fabsf(v) + fabsf(w)) * s < 0.03f) { for (int q = 0; q < 3; q++) mid[q][id] = f[q][id]; continue; }
    if (pass && (fabsf(u) + fabsf(v) + fabsf(w)) * s < 0.03f) { for (int q = 0; q < 3; q++) out[q][id] = f[q][id]; continue; }
    if (pass && mid[0][id] + mid[1][id] + mid[2][id] < 1e-6f) { for (int q = 0; q < 3; q++) out[q][id] = 0; continue; }
    float X = i + 0.5f, Y = j + 0.5f, Z = k + 0.5f, hx = X - 0.5f * s * u, hy = Y - 0.5f * s * v, hz = Z - 0.5f * s * w, a = tri(U, hx, hy - 0.5f, hz - 0.5f), b = tri(V, hx - 0.5f, hy, hz - 0.5f), c = tri(W, hx - 0.5f, hy - 0.5f, hz);
    if (!pass) { for (int q = 0; q < 3; q++) mid[q][id] = tri(f[q], i - s * a, j - s * b, k - s * c); continue; }
    hx = X + 0.5f * s * u; hy = Y + 0.5f * s * v; hz = Z + 0.5f * s * w; float u1 = tri(U, hx, hy - 0.5f, hz - 0.5f), v1 = tri(V, hx - 0.5f, hy, hz - 0.5f), w1 = tri(W, hx - 0.5f, hy - 0.5f, hz);
    int ia = (int)cl(i - s * a, 0, NX - 2), ib = (int)cl(j - s * b, 0, NY - 2), ic = (int)cl(k - s * c, 0, NZ - 2);
    for (int q = 0; q < 3; q++) { const float *g = f[q]; float r = mid[q][id] + 0.5f * (g[id] - tri(mid[q], i + s * u1, j + s * v1, k + s * w1)), lo = 1e9f, hi = -1e9f; for (int n = 0; n < 8; n++) { float e = g[ID(ia + (n & 1), ib + (n >> 1 & 1), ic + (n >> 2))]; lo = e < lo ? e : lo; hi = e > hi ? e : hi; } out[q][id] = cl(r, lo, hi); } }
}
// how deep it lies in the smoke, by the shortest of the six ways out: what lies at the rim cools first, and the rim goes black round a heart that is still alight
static void deep(float *out, float h, float dense, float thick) {
  EACH out[ID(i, j, k)] = 1e9f; size_t st[3] = {1, NX, (size_t)NX * NY}; int n3[3] = {NX, NY, NZ};
  for (int ax = 0; ax < 3; ax++) { int a = (ax + 1) % 3, b = (ax + 2) % 3; for (int up = 0; up < 2; up++) for (int y = 0; y < n3[b]; y++) for (int x = 0; x < n3[a]; x++) { size_t p = x * st[a] + y * st[b] + (up ? (n3[ax] - 1) * st[ax] : 0); float s = 0; for (int n = 0; n < n3[ax]; n++) { s += (S[p] * dense + (F[p] * 0.6f + ss(0.25f, 0.9f, T[p])) * thick) * h; if (s < out[p]) out[p] = s; p += up ? -st[ax] : st[ax]; } } }
}
// the pressure: several grids, each half as fine
#define LV 7
static float *mp[LV], *mb[LV]; static int mx[LV], my[LV], mz[LV], lv;
static void smooth(int l, int n) {
  int X = mx[l], Y = my[l], Z = mz[l]; float *p = mp[l], *b = mb[l]; size_t sy = X, sz = (size_t)X * Y;
  for (int it = 0; it < n * 2; it++) { PAR for (int k = 0; k < Z; k++) for (int j = 0; j < Y; j++) for (int i = (j + k + it) & 1; i < X; i += 2) {
    size_t id = k * sz + j * sy + i; float s = (i ? p[id - 1] : 0) + (i < X - 1 ? p[id + 1] : 0) + (j ? p[id - sy] : 0) + (j < Y - 1 ? p[id + sy] : 0) + (k ? p[id - sz] : 0) + (k < Z - 1 ? p[id + sz] : 0); p[id] = (s - b[id]) / 6; } }
}
static void vee(int l) {
  if (l == lv - 1) { smooth(l, 30); return; }
  smooth(l, 2); int X = mx[l], Y = my[l], Z = mz[l], x = mx[l + 1], y = my[l + 1]; float *p = mp[l], *b = mb[l], *r = mb[l + 1], *e = mp[l + 1]; size_t sy = X, sz = (size_t)X * Y, n = (size_t)x * y * mz[l + 1];
  memset(r, 0, n * 4); memset(e, 0, n * 4);
  PAR for (int c = 0; c < mz[l + 1]; c++) for (int k = c * 2; k < c * 2 + 2; k++) for (int j = 0; j < Y; j++) for (int i = 0; i < X; i++) {
    size_t id = k * sz + j * sy + i; float s = (i ? p[id - 1] : 0) + (i < X - 1 ? p[id + 1] : 0) + (j ? p[id - sy] : 0) + (j < Y - 1 ? p[id + sy] : 0) + (k ? p[id - sz] : 0) + (k < Z - 1 ? p[id + sz] : 0) - 6 * p[id];
    r[(size_t)c * x * y + (j >> 1) * x + (i >> 1)] += (b[id] - s) * 0.5f; }          // (a mean of eight, times four for cells twice as wide)
  vee(l + 1);
  PAR for (int k = 0; k < Z; k++) for (int j = 0; j < Y; j++) for (int i = 0; i < X; i++) p[k * sz + j * sy + i] += e[(size_t)(k >> 1) * x * y + (j >> 1) * x + (i >> 1)];
  smooth(l, 3);
}
static void still(float h, float dt, const float *grow) {          // (what flows into a cell flows out of it, but where something burns)
  float *b = mb[0], *p = mp[0]; (void)dt;
  PAR for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) { int e = i < NX - 1 - i ? i : NX - 1 - i; e = j < e ? j : e; e = NY - 1 - j < e ? NY - 1 - j : e; e = k < e ? k : e; e = NZ - 1 - k < e ? NZ - 1 - k : e; if (e > 4) continue; size_t id = ID(i, j, k); float q = 0.4f + 0.12f * e; U[id] *= q; V[id] *= q; W[id] *= q; }          // (the walls of the box swallow what comes to them)
  PAR for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) { size_t id = ID(i, j, k); float u1 = i < NX - 1 ? U[id + 1] : U[id], v1 = j < NY - 1 ? V[id + NX] : V[id], w1 = k < NZ - 1 ? W[id + (size_t)NX * NY] : W[id]; b[id] = (u1 - U[id] + v1 - V[id] + w1 - W[id]) - grow[id] * h; if (i == NX - 1 || j == NY - 1 || k == NZ - 1) b[id] = 0; }
  for (int n = 0; n < 3; n++) vee(0);
  PAR for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) { size_t id = ID(i, j, k); U[id] -= p[id] - (i ? p[id - 1] : 0); V[id] -= p[id] - (j ? p[id - NX] : 0); W[id] -= p[id] - (k ? p[id - (size_t)NX * NY] : 0); }
}
// little whirls keep their strength (the grid would swallow them)
static void whirl(float h, float dt, float eps) {
  size_t sy = NX, sz = (size_t)NX * NY; float *m = C;
#define UC(p) (0.5f * (U[p] + U[(p) + 1]))
#define VC(p) (0.5f * (V[p] + V[(p) + sy]))
#define WC(p) (0.5f * (W[p] + W[(p) + sz]))
  memset(m, 0, NN * 4);
  PAR for (int k = 2; k < NZ - 2; k++) for (int j = 2; j < NY - 2; j++) for (int i = 2; i < NX - 2; i++) { size_t p = ID(i, j, k);
    float x = VC(p + sz) - VC(p - sz), y; x = (WC(p + sy) - WC(p - sy)) - x; y = (UC(p + sz) - UC(p - sz)) - (WC(p + 1) - WC(p - 1)); float z = (VC(p + 1) - VC(p - 1)) - (UC(p + sy) - UC(p - sy)); WX[p] = x * 0.5f / h; WY[p] = y * 0.5f / h; WZ[p] = z * 0.5f / h; m[p] = sqrtf(WX[p] * WX[p] + WY[p] * WY[p] + WZ[p] * WZ[p]); }
  PAR for (int k = 3; k < NZ - 3; k++) for (int j = 3; j < NY - 3; j++) for (int i = 3; i < NX - 3; i++) { size_t p = ID(i, j, k); if (m[p] < 0.5f) continue;
    float gx = m[p + 1] - m[p - 1], gy = m[p + sy] - m[p - sy], gz = m[p + sz] - m[p - sz], l = eps * h * dt / (sqrtf(gx * gx + gy * gy + gz * gz) + 1e-3f), on = cl((S[p] + F[p] + T[p]) * 4, 0, 1); gx *= l * on; gy *= l * on; gz *= l * on;
    U[p] += gy * WZ[p] - gz * WY[p]; V[p] += gz * WX[p] - gx * WZ[p]; W[p] += gx * WY[p] - gy * WX[p]; }
}
static void wider(float by) {          // (the box grows: everything laid out again in wider cells)
  float *all[6] = {U, V, W, T, S, F}; for (int q = 0; q < 6; q++) { float *f = all[q]; const float ox = q == 0 ? 0 : 0.5f, oy = q == 1 ? 0 : 0.5f, oz = q == 2 ? 0 : 0.5f;
    PAR for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) Q[ID(i, j, k)] = tri(f, (i + ox - NX * 0.5f) * by + NX * 0.5f - ox, (j + oy - NY * 0.5f) * by + NY * 0.5f - oy, (k + oz - NZ * 0.5f) * by + NZ * 0.5f - oz);
    memcpy(f, Q, NN * 4); }
}
static float *L6[6];
#define PX 146
static void show(FILE *f, float h, float dense, float thick) {
  size_t sy = NX, sz = (size_t)NX * NY; float *K = A; 
  PAR for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) { size_t p = ID(i, j, k); int e = i < NX - 1 - i ? i : NX - 1 - i; e = j < e ? j : e; e = NY - 1 - j < e ? NY - 1 - j : e; e = k < e ? k : e; e = NZ - 1 - k < e ? NZ - 1 - k : e; K[p] = (S[p] * dense + (F[p] * 0.6f + ss(0.25f, 0.9f, T[p])) * thick) * h * ss(1, 7, e); }
  for (int d = 0; d < 6; d++) { float *s = L6[d]; int up = !(d & 1);
    PAR for (int k = 0; k < (d < 4 ? NZ : NY); k++) { if (d < 2) for (int j = 0; j < NY; j++) { float a = 0; for (int n = 0; n < NX; n++) { size_t p = ID(up ? NX - 1 - n : n, j, k); a += K[p]; s[p] = a - K[p] * 0.5f; } }
      else if (d < 4) for (int i = 0; i < NX; i++) { float a = 0; for (int n = 0; n < NY; n++) { size_t p = ID(i, up ? NY - 1 - n : n, k); a += K[p]; s[p] = a - K[p] * 0.5f; } }
      else for (int i = 0; i < NX; i++) { float a = 0; for (int n = 0; n < NZ; n++) { size_t p = ID(i, k, up ? NZ - 1 - n : n); a += K[p]; s[p] = a - K[p] * 0.5f; } } } }
  // (light goes round corners inside smoke: straight in only, every hole threw a ruled beam)
  for (int d = 0; d < 6; d++) for (int n = 0; n < 2; n++) { float *g = L6[d]; memcpy(Q, g, NN * 4); for (int k = 1; k < NZ - 1; k++) for (int j = 1; j < NY - 1; j++) for (int i = 1; i < NX - 1; i++) { size_t p = ID(i, j, k); g[p] = 0.25f * Q[p] + 0.125f * (Q[p - 1] + Q[p + 1] + Q[p - sy] + Q[p + sy] + Q[p - sz] + Q[p + sz]); } }
  static uint8_t out[PX * PX * 5]; float *lx = L6[0], *ly = L6[2], *lm = L6[4];
  for (size_t p = 0; p < NN; p++) { if (K[p] <= 0 && (p < 1 || K[p - 1] <= 0)) { lx[p] = ly[p] = 0; lm[p] = 0.5f; continue; } float l[6]; for (int q = 0; q < 6; q++) { float e = L6[q][p]; l[q] = 0.62f * expf(-e * 0.55f) + 0.30f * expf(-e * 0.13f) + 0.08f * expf(-e * 0.03f); } lx[p] = l[0] - l[1]; ly[p] = l[2] - l[3]; lm[p] = (l[0] + l[1] + l[2] + l[3] + l[4] + l[5]) / 6; }
  for (int y = 0; y < PX; y++) for (int x = 0; x < PX; x++) { float X1 = 0, Y1 = 0, M1 = 0, hot = 0, see = 1, sum = 0;
    // (four sight lines a point)
    for (int q = 0; q < 4; q++) { float X = (x + 0.25f + 0.5f * (q & 1)) / PX * NX - 0.5f, Y = (1 - (y + 0.25f + 0.5f * (q >> 1)) / PX) * NY - 0.5f, se = 1;
      for (int n = NZ - 1; n >= 0 && se > 0.004f; n--) { float d = tri(K, X, Y, n); if (d <= 1e-4f) continue; float keep = expf(-d), w = se * (1 - keep), t = tri(T, X, Y, n); se *= keep; sum += w; hot += w * t * t * t; X1 += w * tri(lx, X, Y, n); Y1 += w * tri(ly, X, Y, n); M1 += w * tri(lm, X, Y, n); }
      see += (se - 1) * 0.25f; }
    float a = 1 - see; hot = sum > 1e-4f ? cbrtf(hot / sum) : 0; if (sum > 1e-4f) { X1 /= sum; Y1 /= sum; M1 /= sum; } else M1 = 0.5f;
    uint8_t *o = out + ((size_t)y * PX + x) * 5; o[0] = cl(0.5f + X1 * 0.5f, 0, 1) * 255 + 0.5f; o[1] = cl(0.5f + Y1 * 0.5f, 0, 1) * 255 + 0.5f; o[2] = cl(M1, 0, 1) * 255 + 0.5f; o[3] = cl(a, 0, 1) * 255 + 0.5f; o[4] = cl(hot, 0, 1) * 255 + 0.5f; }
  fwrite(out, 1, sizeof out, f);
}
static float env(const char *n, float d) { const char *s = getenv(n); return s ? atof(s) : d; }
int main(int argc, char **argv) {
  NY = NZ = argc > 2 ? atoi(argv[2]) : 64; NX = NY * 3 / 2; NN = (size_t)NX * NY * NZ; uint32_t seed = argc > 3 ? atoi(argv[3]) : 3; const int SHOTS = 49; const float LAST = env("LAST", 4.2f), POWER = env("POWER", 2.1f);
  float **all[] = {&U, &V, &W, &T, &S, &F, &A, &B, &C, &Q, &P, &D, &WX, &WY, &WZ, &DP}; for (size_t q = 0; q < sizeof all / sizeof *all; q++) *all[q] = calloc(NN, 4); for (int q = 0; q < 6; q++) L6[q] = calloc(NN, 4);
  for (int l = 0, x = NX, y = NY, z = NZ; l < LV; l++) { mx[l] = x; my[l] = y; mz[l] = z; mp[l] = calloc((size_t)x * y * z, 4); mb[l] = calloc((size_t)x * y * z, 4); lv = l + 1; if ((x | y | z) & 1 || y < 6) break; x /= 2; y /= 2; z /= 2; }
  for (int k = 0; k < 64; k++) for (int j = 0; j < 64; j++) for (int i = 0; i < 64; i++) GT[k][j][i] = u01(hash3(i, j, k, seed + 300)) * 2 - 1;
  float h = 13.0f / NY;          // (a box 13 m high to begin with)
  const float DRIFT = env("DRIFT", 46), OUT = env("OUT", 70), SWELL = env("SWELL", 7), BURN = env("BURN", 5), COOL = env("COOL", 2.2f), EPS = env("EPS", 9), DENSE = env("DENSE", 0.9f), THICK = env("THICK", 0.5f), R0 = env("R0", 2.0f);
  // the fuel: a few torn lumps in a row along the way it was going, the warhead's push outward uneven, so that it throws tongues
  float bx[9], by[9], bz[9], br[9]; for (int n = 0; n < 9; n++) { bx[n] = (n - 4) * 0.46f * R0 + (u01(hash3(n, 1, 1, seed)) - 0.5f) * 1.4f; by[n] = (u01(hash3(n, 2, 1, seed)) - 0.5f) * 2.3f; bz[n] = (u01(hash3(n, 3, 1, seed)) - 0.5f) * 2.3f; br[n] = R0 * (0.42f + 0.42f * u01(hash3(n, 4, 1, seed))) * (1.25f - 0.11f * abs(n - 4)); }
  PAR for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) { size_t p = ID(i, j, k); float x = (i + 0.5f - NX * 0.42f) * h, y = (j + 0.5f - NY * 0.5f) * h, z = (k + 0.5f - NZ * 0.5f) * h, in = -9, r = sqrtf(x * x + y * y + z * z) + 1e-3f;
    for (int n = 0; n < 9; n++) { float dx = x - bx[n], dy = y - by[n], dz = z - bz[n], q = br[n] - sqrtf(dx * dx + dy * dy + dz * dz); in = q > in ? q : in; }
    in += 1.1f * fbm(x * 0.9f, y * 0.9f, z * 0.9f, seed + 20, 5); F[p] = ss(-0.1f, 0.5f, in); T[p] = F[p] * (0.75f + 0.5f * fbm(x, y, z, seed + 60, 3));
    float dirx = x / r, diry = y / r, dirz = z / r, spike = cl(0.55f + 1.5f * fbm(dirx * 2.4f + 5, diry * 2.4f, dirz * 2.4f, seed + 40, 3), 0.1f, 2), v = OUT * spike * cl(r / R0, 0, 1.3f), near = ss(-1.0f, 0.2f, in);
    U[p] = (v * dirx + DRIFT * (0.7f + 0.9f * fbm(x * 0.8f, y * 0.8f, z * 0.8f, seed + 80, 3))) * near; V[p] = v * diry * near; W[p] = v * dirz * near; }
  FILE *f = fopen(argv[1], "wb"); float t = 0; int shot = 0, steps = 0; float *grow = P;
  while (shot < SHOTS) {
    float due = LAST * powf((shot + 0.35f) / (SHOTS - 0.65f), POWER);
    float top = 1; for (size_t p = 0; p < NN; p++) { float a = fabsf(U[p]), b = fabsf(V[p]), c = fabsf(W[p]); a = b > a ? b : a; a = c > a ? c : a; top = a > top ? a : top; }
    float dt = 4.0f * h / top; dt = dt > 0.05f ? 0.05f : dt; int now = 0; if (t + dt >= due) { dt = due - t; now = 1; } if (dt < 1e-5f) dt = 1e-5f;
    if (steps % 3 == 0) deep(DP, h, DENSE, THICK);
    // it burns: fuel to soot and heat, and the gas swells; most where there is air to be had
    PAR for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) { size_t p = ID(i, j, k); float q = 0; if (F[p] > 0.002f) { float r = BURN * (0.25f + 1.4f * (1 - F[p])) * (0.3f + cl(T[p], 0, 1)); q = F[p] * (1 - expf(-r * dt)); F[p] -= q; S[p] += q * 1.0f; T[p] = cl(T[p] + q * 1.5f, 0, 1.25f); }
      float o = T[p]; if (o > 0) { float e = expf(-DP[p] * 0.9f); T[p] = cl(o - (COOL * o * o * o * (0.12f + 2.6f * e) + (0.25f + 1.4f * e) * o) * dt, 0, 1.3f); } grow[p] = q * SWELL / dt; if (S[p] > 0) S[p] *= 1 - 0.05f * dt; }
    // (a ball that is thrown into still air is torn by it: little gusts on what is hot)
    { float g = env("GUST", 85) * dt * expf(-t * 1.3f), z0 = 1 / 6.5f, m = t * 9;
      EACH { if (!i || !j || !k) continue; size_t p = ID(i, j, k); float on = cl(T[p] * 1.6f + F[p], 0, 1); if (on < 0.05f) continue; float x = i * z0, y = j * z0, z = k * z0 + m; float q = 0.45f; U[p] += g * on * (vt(x, y, z) + 1.3f * vt(x * q + 7.3f, y * q, z * q)); V[p] += g * on * (vt(x + 21, y, z) + 1.3f * vt(x * q + 27.3f, y * q, z * q)); W[p] += g * on * (vt(x, y + 21, z) + 1.3f * vt(x * q, y * q + 27.3f, z * q)); } }
    whirl(h, dt, EPS * expf(-t * 1.1)); { float q = expf(-dt * 1.1f * ss(0.5f, 1.6f, t)); for (size_t p = 0; p < NN; p++) { U[p] *= q; V[p] *= q; W[p] *= q; } }          // (they die down: kept up for ever they blew ruled jets along the grid)
    still(h, dt, grow);
    float s = dt / h; float *a[3] = {A, B, D};
    carry(U, A, 0, 0.5f, 0.5f, s); carry(V, B, 0.5f, 0, 0.5f, s); carry(W, D, 0.5f, 0.5f, 0, s); (void)a;
    { float *in[3] = {T, S, F}, *to[3] = {WX, WY, WZ}; carry3(in, to, s); }
    memcpy(U, A, NN * 4); memcpy(V, B, NN * 4); memcpy(W, D, NN * 4); memcpy(T, WX, NN * 4); memcpy(S, WY, NN * 4); memcpy(F, WZ, NN * 4);
    t += dt; steps++; if (getenv("SAY")) { double sf = 0, st = 0, sv = 0; float tp = 0; for (size_t p = 0; p < NN; p++) { sf += F[p]; st += T[p]; float a = fabsf(U[p]) + fabsf(V[p]) + fabsf(W[p]); sv += a; tp = a > tp ? a : tp; } fprintf(stderr, "%d t %.4f dt %.5f top %.0f F %.0f T %.0f V %.0f next %.0f h %.3f\n", steps, t, dt, top, sf, st, sv, tp, h); }
    // how far out it reaches, and whether the box must grow
    { float far = 0; int ring[64] = {0}; double m = 0, mxs = 0; for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) { size_t p = ID(i, j, k); float q = S[p] * h * 3 + F[p] + T[p]; m += q; mxs += q * i; if (S[p] * DENSE * h + F[p] * 0.6f + ss(0.3f, 0.8f, T[p]) * 0.6f > 0.22f) { float ex = fabsf(i + 0.5f - NX * 0.5f) / (NX * 0.5f), ey = fabsf(j + 0.5f - NY * 0.5f) / (NY * 0.5f), ez = fabsf(k + 0.5f - NZ * 0.5f) / (NZ * 0.5f); ex = ey > ex ? ey : ex; ex = ez > ex ? ez : ex; ring[ex >= 0.999f ? 63 : (int)(ex * 64)]++; } }
      for (int q = 63, all = 0; q > 0; q--) if ((all += ring[q]) > NY / 2) { far = (q + 1) / 64.0f; break; }          // (a wisp or two do not count)
      if (far > 0.80f) { wider(1.09f); h *= 1.09f; }
      if (now) { show(f, h, DENSE, THICK); fprintf(stdout, "%d %.4f %.3f %.3f %d\n", shot, t, h * NY * 0.5f, far, steps); fflush(stdout); shot++; } }
  }
  fclose(f); return 0;
}
