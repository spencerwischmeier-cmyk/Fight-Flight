// Bakes the picture that all smoke, dust, spray and flame is drawn from (src/smoke-picture.js, art/smoke.webp). Run by tools/bakesmoke.py.
// Each lump is worked out as a real cloud of soot in a box, 256 x 256 x 72: bulges on bulges, creased between, as a fireball's are.
// Light is let into it from six sides and what comes out toward the eye is written down: the mean of the six (m) and which way it leans (dx, dy).
// Four pages of 1024 x 1024, one byte a point: dx, dy, m, and how much it hides (a).
//   rows 0 and 1    four lumps of hard, rolling smoke; four of old, soft, torn smoke
//   row 2           two tongues of flame (m: how hot), two jets of thrown water
//   the last 256    two ropes of smoke that repeat along their length: fresh (128 high), and old and broken
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define W 1024
static uint8_t page[4][W * W];
static inline uint32_t hash3(int x, int y, int z, uint32_t s) { uint32_t h = x * 374761393u + y * 668265263u + z * 2147483647u + s * 1274126177u; h = (h ^ (h >> 13)) * 1103515245u; h ^= h >> 16; h *= 2246822519u; return h ^ (h >> 13); }
static inline float u01(uint32_t h) { return (h & 0xffffff) / 16777216.0f; }
static inline float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float ss(float a, float b, float x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
// value noise -1..1, out of a table of 64 numbers a side; px (a power of two): it repeats every px cells along x (0: never)
#define T 64
static float RND[T][T][T], PT[T / 2][T / 2][T / 2][3];
static void tables(void) { for (int z = 0; z < T; z++) for (int y = 0; y < T; y++) for (int x = 0; x < T; x++) RND[z][y][x] = u01(hash3(x, y, z, 5)); for (int z = 0; z < T / 2; z++) for (int y = 0; y < T / 2; y++) for (int x = 0; x < T / 2; x++) for (int c = 0; c < 3; c++) PT[z][y][x][c] = 0.5f + (u01(hash3(x, y, z, 77 + c)) - 0.5f) * 0.9f; }
static float vn(float x, float y, float z, uint32_t s, int px) {
  int i = floorf(x), j = floorf(y), k = floorf(z), mx = px && px < T ? px - 1 : T - 1; float u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  j += s * 7; k += s * 13; const float *a = &RND[k & 63][j & 63][0], *b = &RND[k & 63][(j + 1) & 63][0], *c = &RND[(k + 1) & 63][j & 63][0], *d = &RND[(k + 1) & 63][(j + 1) & 63][0]; int i0 = i & mx, i1 = (i + 1) & mx;
  float e = a[i0] + (a[i1] - a[i0]) * u, f = b[i0] + (b[i1] - b[i0]) * u, g = c[i0] + (c[i1] - c[i0]) * u, h = d[i0] + (d[i1] - d[i0]) * u; e += (f - e) * v; g += (h - g) * v; return (e + (g - e) * w) * 2 - 1;
}
static float fbm(float x, float y, float z, uint32_t s, int px, int oct) { float a = 0.5f, r = 0; for (int o = 0; o < oct; o++) { r += a * vn(x, y, z, s + o * 7, px); x *= 2; y = y * 2 + 3.7f; z = z * 2 + 1.3f; px *= 2; a *= 0.5f; } return r; }
// bulges: 1 in the middle of one, 0 in the creases between
static float bulge(float x, float y, float z, uint32_t s) {
  int i = floorf(x), j = floorf(y), k = floorf(z); float best = 9; x -= i; y -= j; z -= k; j += s * 5; k += s * 11;
  for (int c = -1; c < 2; c++) for (int b = -1; b < 2; b++) for (int a = -1; a < 2; a++) { const float *p = PT[(k + c) & 31][(j + b) & 31][(i + a) & 31]; float dx = a + p[0] - x, dy = b + p[1] - y, dz = c + p[2] - z, d = dx * dx + dy * dy + dz * dz; best = d < best ? d : best; }
  return cl(1 - best * 1.15f, 0, 1);
}
static float bulges(float x, float y, float z, uint32_t s, int px, int oct) { float a = 0.56f, r = 0, t = 0; for (int o = 0; o < oct; o++) { r += a * bulge(x, y, z, s + o * 13); t += a; x = x * 2; y = y * 2 + 5.1f; z = z * 2 + 2.9f; a *= 0.47f; } (void)px; return r / t; }

static float *D, *S[6];
// what the box looks like from in front, into the pages at (ox, oy). nx, ny, nz: its size; loop: it repeats along x; deep: how thick the smoke is
static void show(int nx, int ny, int nz, int ox, int oy, int loop, float deep) {
  size_t n = (size_t)nx * ny * nz; const float per = deep * 2.0f / ny;
#define AT(x, y, z) ((size_t)(z) * nx * ny + (size_t)(y) * nx + (x))
  // how much smoke there is between each point and the light, from each side in turn (0 right, 1 left, 2 above, 3 below, 4 in front, 5 behind)
  for (int d = 0; d < 6; d++) {
    int ax = d / 2, up = d % 2 == 0, N = ax == 0 ? nx : ax == 1 ? ny : nz, A = ax == 0 ? ny : nx, B = ax == 2 ? ny : nz;
    for (int b = 0; b < B; b++) for (int a = 0; a < A; a++) {
      float s = 0; int turns = ax == 0 && loop ? 2 : 1;
      for (int t = 0; t < turns; t++) for (int i = 0; i < N; i++) { int q = up ? N - 1 - i : i; size_t p = ax == 0 ? AT(q, a, b) : ax == 1 ? AT(a, q, b) : AT(a, b, q); s = ax == 0 && loop ? s * 0.985f + D[p] * per : s + D[p] * per; S[d][p] = s; }
    }
  }
  for (int y = 0; y < ny; y++) for (int x = 0; x < nx; x++) {
    float see = 1, L[6] = {0}, sum = 0;
    for (int z = nz - 1; z >= 0 && see > 0.003f; z--) {
      size_t p = AT(x, y, z); float d = D[p]; if (d <= 0) continue;
      float keep = expf(-d * per), w = see * (1 - keep); see *= keep; sum += w;
      for (int k = 0; k < 6; k++) { float s = S[k][p]; L[k] += w * (0.62f * expf(-s * 0.55f) + 0.30f * expf(-s * 0.13f) + 0.08f * expf(-s * 0.03f)); }          // (straight in, and scattered round inside)
    }
    float a = 1 - see, m = 0; if (sum > 1e-4f) for (int k = 0; k < 6; k++) { L[k] /= sum; m += L[k] / 6; }
    size_t o = (size_t)(oy + ny - 1 - y) * W + ox + x;
    page[0][o] = (uint8_t)(cl(0.5f + (L[0] - L[1]) * 0.5f, 0, 1) * 255 + 0.5f); page[1][o] = (uint8_t)(cl(0.5f + (L[2] - L[3]) * 0.5f, 0, 1) * 255 + 0.5f);
    page[2][o] = (uint8_t)(cl(m, 0, 1) * 255 + 0.5f); page[3][o] = (uint8_t)(cl(a, 0, 1) * 255 + 0.5f);
  }
  (void)n;
}
#define AT2(nx, ny, x, y, z) ((size_t)(z) * (nx) * (ny) + (size_t)(y) * (nx) + (x))
#define EACH(nx, ny, nz) for (int z = 0; z < nz; z++) for (int y = 0; y < ny; y++) for (int x = 0; x < nx; x++)

int main(int argc, char **argv) {
  size_t most = (size_t)1024 * 128 * 128; if (most < 256ul * 256 * 160) most = 256ul * 256 * 160;
  D = malloc(most * 4); for (int i = 0; i < 6; i++) S[i] = malloc(most * 4);
  tables(); const int N = 256, Z = 72;
  // hard, rolling smoke: a few big bulges, smaller ones on those, and a crust of small ones
  for (int k = 0; k < 4; k++) {
    uint32_t s = 100 + k * 91; float cx[7], cy[7], cz[7], cr[7]; int m = 6;
    for (int i = 0; i < m; i++) { float a = i * 2.4f + k, e = 0.16f + 0.2f * u01(hash3(i, k, 1, 9)); cx[i] = cosf(a) * e * 1.05f; cy[i] = sinf(a) * e; cz[i] = (u01(hash3(i, k, 2, 9)) - 0.5f) * 0.5f; cr[i] = 0.34f + 0.16f * u01(hash3(i, k, 3, 9)); }
    EACH(N, N, Z) {
      float px = (x + 0.5f) / N * 2 - 1, py = (y + 0.5f) / N * 2 - 1, pz = ((z + 0.5f) / Z * 2 - 1) * 0.8f, r0 = sqrtf(px * px + py * py);
      if (r0 > 0.985f) { D[AT2(N, N, x, y, z)] = 0; continue; }
      float far = -9; for (int i = 0; i < m; i++) { float dx = px - cx[i], dy = py - cy[i], dz = pz - cz[i], q = cr[i] - sqrtf(dx * dx + dy * dy + dz * dz); if (q > far) far = q; }
      if (far < -0.5f || far > 0.45f) { D[AT2(N, N, x, y, z)] = far > 0; continue; }
      float wx = px + 0.16f * fbm(px * 2.1f, py * 2.1f, pz * 2.1f, s, 0, 3), wy = py + 0.16f * fbm(px * 2.1f + 9, py * 2.1f, pz * 2.1f, s + 1, 0, 3), wz = pz + 0.16f * fbm(px * 2.1f, py * 2.1f + 9, pz * 2.1f, s + 2, 0, 3), in = -9;
      for (int i = 0; i < m; i++) { float dx = wx - cx[i], dy = wy - cy[i], dz = wz - cz[i], q = cr[i] - sqrtf(dx * dx + dy * dy + dz * dz); if (q > in) in = q; }
      if (in < -0.34f || in > 0.26f) { D[AT2(N, N, x, y, z)] = in > 0 ? ss(0.985f, 0.86f, r0) : 0; continue; }
      float b = bulges(wx * 3.1f + 20, wy * 3.1f + 20, wz * 3.1f + 20, s + 5, 0, 5);
      D[AT2(N, N, x, y, z)] = cl((in + (b - 0.36f) * 0.52f) * 15, 0, 1) * ss(0.985f, 0.86f, r0);
    }
    show(N, N, Z, k * N, 0, 0, 34);
  }
  // old smoke: the same thing hours of turning later: soft, holed, drawn out into rags
  for (int k = 0; k < 4; k++) {
    uint32_t s = 700 + k * 57;
    EACH(N, N, Z) {
      float px = (x + 0.5f) / N * 2 - 1, py = (y + 0.5f) / N * 2 - 1, pz = ((z + 0.5f) / Z * 2 - 1) * 0.8f, r0 = sqrtf(px * px + py * py);
      if (r0 > 0.985f) { D[AT2(N, N, x, y, z)] = 0; continue; }
      float wx = px + 0.42f * fbm(px * 1.5f, py * 1.5f, pz * 1.5f, s, 0, 4), wy = py + 0.42f * fbm(px * 1.5f + 9, py * 1.5f, pz * 1.5f, s + 1, 0, 4), wz = pz + 0.42f * fbm(px * 1.5f, py * 1.5f + 9, pz * 1.5f, s + 2, 0, 4), r = sqrtf(wx * wx + wy * wy * 1.15f + wz * wz * 1.4f);
      float b = bulges(wx * 2.3f + 20, wy * 2.3f + 20, wz * 2.3f + 20, s + 5, 0, 5), f = fbm(wx * 5 + 3, wy * 5, wz * 5, s + 9, 0, 4);
      D[AT2(N, N, x, y, z)] = cl((0.50f - r + (b - 0.42f) * 0.75f + f * 0.42f) * 2.6f, 0, 1) * ss(0.985f, 0.74f, r0);
    }
    show(N, N, Z, k * N, 256, 0, 11);
  }
  // tongues of flame: narrow at the top, torn off in licks; m is how hot
  for (int k = 0; k < 2; k++) {
    uint32_t s = 1500 + k * 33;
    for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) {
      float px = (x + 0.5f) / N * 2 - 1, py = (y + 0.5f) / N * 2 - 1, up = (py + 1) / 2, heat = 0, see = 1, r0 = sqrtf(px * px + py * py);
      for (int z = 0; z < 24; z++) {
        float pz = (z + 0.5f) / 24 * 2 - 1, bend = up * up * 0.34f;
        float wx = px + bend * 1.7f * fbm(1.3f, py * 1.5f - 4, pz * 1.2f, s, 0, 3) * 2 + 0.16f * fbm(px * 3, py * 2.2f, pz * 3, s + 1, 0, 3), wz = pz + bend * fbm(px + 5, py * 1.5f, 2.2f, s + 2, 0, 3) * 2;
        float wide = 0.10f + 0.50f * powf(cl(1 - up, 0, 1), 0.75f) * ss(0.0f, 0.20f, up), r = sqrtf(wx * wx + wz * wz) / wide, n = 1 - fabsf(2.1f * fbm(wx * 3.4f, py * 1.9f, wz * 3.4f, s + 5, 0, 4));
        float d = cl(1.12f - r - (0.25f + 1.2f * up) * (1 - n), 0, 1), keep = expf(-d * 0.84f); heat += see * (1 - keep) * cl(0.35f + 1.1f * d - 0.35f * up, 0, 1); see *= keep;
      }
      float a = (1 - see) * ss(0.99f, 0.86f, r0); size_t o = (size_t)(512 + N - 1 - y) * W + k * N + x;
      page[0][o] = page[1][o] = 128; page[2][o] = (uint8_t)(cl(1 - see > 0.002f ? heat / (1 - see) : 0, 0, 1) * 255); page[3][o] = (uint8_t)(cl(a, 0, 1) * 255);
    }
  }
  // thrown water: fingers that go up and out from the foot, beaded and torn at their ends
  for (int k = 0; k < 2; k++) {
    uint32_t s = 1900 + k * 41;
    EACH(N, N, Z) {
      float px = (x + 0.5f) / N * 2 - 1, py = (y + 0.5f) / N * 2 - 1, pz = (z + 0.5f) / Z * 2 - 1, up = (py + 1) / 2, r0 = sqrtf(px * px + py * py);
      if (r0 > 0.985f) { D[AT2(N, N, x, y, z)] = 0; continue; }
      float open = 0.16f + 0.52f * powf(up, 0.8f), qx = px / open, qz = pz / open, r = sqrtf(qx * qx + qz * qz), f = fbm(qx * 3.6f + 7, py * 0.9f, qz * 3.6f, s, 0, 5), b = bulges(px * 5 + 9, py * 3.2f + 9, pz * 5 + 9, s + 3, 0, 4);
      float top = 0.62f + 0.55f * fbm(qx * 1.6f + 3, 0.5f, qz * 1.6f, s + 7, 0, 3);
      D[AT2(N, N, x, y, z)] = cl((0.62f - r + f * 1.5f + (b - 0.45f) * 0.7f) * 2.6f, 0, 1) * ss(top + 0.24f, top - 0.18f, up) * ss(0.985f, 0.88f, r0) * (1 - 0.45f * up);
    }
    show(N, N, Z, 512 + k * N, 512, 0, 15);
  }
  // ropes of smoke, eight times as long as they are wide, and round again
  for (int k = 0; k < 2; k++) {
    uint32_t s = 2300 + k * 29; const int L = 1024, H = 128, Q = 72; const float len = 16;          // (in half widths)
    EACH(L, H, Q) {
      float px = (x + 0.5f) / L * len, py = (y + 0.5f) / H * 2 - 1, pz = (z + 0.5f) / Q * 2 - 1, f1 = 8 / len, edge = fabsf(py);
      float c1 = fbm(px * f1, 1.5f, 0.5f, s, 8, 3), c2 = fbm(px * f1, 7.5f, 0.5f, s + 1, 8, 3), g = fbm(px * f1 * 2, 3.5f, 0.5f, s + 2, 16, 3), r, d;
      if (!k) {
        float y1 = py - 0.30f * c1, z1 = pz - 0.30f * c2; r = sqrtf(y1 * y1 + z1 * z1);
        float b = bulges(px * 2, y1 * 2 + 9, z1 * 2 + 9, s + 5, 32, 4); d = cl((0.44f + 0.22f * g - r + (b - 0.42f) * 0.55f) * 9, 0, 1);
      } else {
        float wy = py - 0.5f * c1 + 0.4f * fbm(px, py * 2, pz * 2, s + 3, 16, 3), wz = pz - 0.4f * c2 + 0.4f * fbm(px, py * 2 + 5, pz * 2, s + 4, 16, 3); r = sqrtf(wy * wy + wz * wz);
        float b = bulges(px * 2, wy * 2 + 9, wz * 2 + 9, s + 5, 32, 4), f = fbm(px * 2, wy * 3, wz * 3, s + 8, 32, 4); d = cl((0.34f + 0.5f * g - r + (b - 0.42f) * 0.75f + f * 0.5f) * 2.6f, 0, 1);
      }
      D[AT2(L, H, x, y, z)] = d * ss(0.97f, 0.8f, edge);
    }
    show(L, H, Q, 0, 768 + k * 128, 1, k ? 8 : 20);
  }
  FILE *f = fopen(argv[1], "wb"); for (int i = 0; i < 4; i++) fwrite(page[i], 1, W * W, f); fclose(f); (void)argc; return 0;
}
