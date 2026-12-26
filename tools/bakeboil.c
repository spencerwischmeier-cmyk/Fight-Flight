// Bakes the face of a great body of smoke (src/smoke-body.js, art/boil.webp): bulges on bulges, creased between, that repeat both ways. Run by tools/bakeboil.py.
// Worked out as a real slab of soot, light let in from six sides as in bakesmoke.c. Four pages of 512 x 512, one byte a point: which way the
// light leans (dx, dy), its mean (m: dark in the creases), and how far the smoke stands out there (h).
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#define N 512
#define Z 112
#define CELLS 4          // great bulges across the picture
static float *D, *S[6]; static uint8_t page[4][N * N];
static inline uint32_t hash3(int x, int y, int z, uint32_t s) { uint32_t h = x * 374761393u + y * 668265263u + z * 2147483647u + s * 1274126177u; h = (h ^ (h >> 13)) * 1103515245u; h ^= h >> 16; h *= 2246822519u; return h ^ (h >> 13); }
static inline float u01(uint32_t h) { return (h & 0xffffff) / 16777216.0f; }
static inline float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline int wrap(int a, int p) { a %= p; return a < 0 ? a + p : a; }
static float vn(float x, float y, float z, uint32_t s, int p) {
  int i = floorf(x), j = floorf(y), k = floorf(z); float u = x - i, v = y - j, w = z - k, r = 0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  for (int c = 0; c < 2; c++) for (int b = 0; b < 2; b++) for (int a = 0; a < 2; a++) r += (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w) * u01(hash3(wrap(i + a, p), wrap(j + b, p), k + c, s));
  return r * 2 - 1;
}
static float fbm(float x, float y, float z, uint32_t s, int p, int oct) { float a = 0.5f, r = 0; for (int o = 0; o < oct; o++) { r += a * vn(x, y, z, s + o * 7, p); x *= 2; y *= 2; z = z * 2 + 1.3f; p *= 2; a *= 0.5f; } return r; }
// the nearest of many balls of uneven size: 1 in the middle of one, 0 in the creases
#define TAB 64
static float PT[5][8][TAB][TAB][4];
static float bulge(float x, float y, float z, int o, int p) {
  int i = floorf(x), j = floorf(y), k = floorf(z); float best = 9; x -= i; y -= j; z -= k;
  for (int c = -1; c < 2; c++) for (int b = -1; b < 2; b++) for (int a = -1; a < 2; a++) { const float *q = PT[o][(k + c + 8) & 7][wrap(j + b, p)][wrap(i + a, p)]; float dx = a + q[0] - x, dy = b + q[1] - y, dz = c + q[2] - z, d = (dx * dx + dy * dy + dz * dz) * q[3]; best = d < best ? d : best; }
  return cl(1 - best * 1.05f, 0, 1);
}
#define AT(x, y, z) (((size_t)(z) * N + (y)) * N + (x))
int main(int argc, char **argv) {
  size_t n = (size_t)N * N * Z; D = malloc(n * 4); for (int i = 0; i < 6; i++) S[i] = malloc(n * 4);
  for (int o = 0; o < 5; o++) for (int k = 0; k < 8; k++) for (int j = 0; j < TAB; j++) for (int i = 0; i < TAB; i++) { for (int c = 0; c < 3; c++) PT[o][k][j][i][c] = 0.5f + (u01(hash3(i, j, k, 77 + c + o * 9)) - 0.5f) * 0.96f; PT[o][k][j][i][3] = 0.72f + 1.5f * u01(hash3(i, j, k, 99 + o * 9)) * u01(hash3(i, j, k, 98 + o * 9)); }
  const float per1 = (float)CELLS / N, dz = 2.0f / Z;
  #pragma omp parallel for schedule(dynamic)
  for (int z = 0; z < Z; z++) for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) {
    float px = (x + 0.5f) * per1, py = (y + 0.5f) * per1, pz = (z + 0.5f) * dz;
    if (pz < 0.10f) { D[AT(x, y, z)] = 1; continue; }
    float q = 0.36f * fbm(px, py, pz, 5, CELLS, 3), r = 0.36f * fbm(px, py, pz + 9, 6, CELLS, 3), t = 0.30f * fbm(px, py, pz + 19, 7, CELLS, 3), wx = px + q, wy = py + r, wz = pz + t;
    float base = 0.86f - pz + 0.62f * fbm(px * 0.5f, py * 0.5f, 3.3f, 8, CELLS / 2, 2);
    if (base < -0.75f || base > 0.95f) { D[AT(x, y, z)] = base > 0; continue; }
    float a = 0.56f, b = 0, s = 0, X = wx, Y = wy, W = wz; int p = CELLS; for (int o = 0; o < 5; o++) { b += a * bulge(X, Y, W, o, p); s += a; X *= 2; Y *= 2; W = W * 2 + 0.37f; p *= 2; a *= 0.50f; }
    D[AT(x, y, z)] = cl((base + (b / s - 0.44f) * 1.45f) * 13, 0, 1);
  }
  const float deep = 9;          // (how thick the soot is, a bulge's width)
  for (int d = 0; d < 6; d++) {
    int ax = d / 2, up = d % 2 == 0, M = ax == 2 ? Z : N, A = N, B = ax == 2 ? N : Z, turns = ax == 2 ? 1 : 2; float st = (ax == 2 ? dz : per1) * deep, keep = ax == 2 ? 1 : 0.978f;
    #pragma omp parallel for
    for (int b = 0; b < B; b++) for (int a = 0; a < A; a++) { float s = 0; for (int t = 0; t < turns; t++) for (int i = 0; i < M; i++) { int q = up ? M - 1 - i : i; size_t p = ax == 0 ? AT(q, a, b) : ax == 1 ? AT(a, q, b) : AT(a, b, q); s = s * keep + D[p] * st; S[d][p] = s; } }
  }
  for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) {
    float see = 1, L[6] = {0}, sum = 0, high = 0;
    for (int z = Z - 1; z >= 0 && see > 0.003f; z--) {
      size_t p = AT(x, y, z); float d = D[p]; if (d <= 0) continue; float keep = expf(-d * deep * dz * 3.0f), w = see * (1 - keep); see *= keep; sum += w; high += w * (z + 0.5f) / Z;
      for (int k = 0; k < 6; k++) { float s = S[k][p]; L[k] += w * (0.62f * expf(-s * 0.9f) + 0.28f * expf(-s * 0.22f) + 0.10f * expf(-s * 0.05f)); }
    }
    // (from behind nothing comes: the mean is of the other five)
    float m = 0; for (int k = 0; k < 6; k++) { L[k] /= sum; if (k != 5) m += L[k] / 5; }
    size_t o = (size_t)(N - 1 - y) * N + x; page[0][o] = cl(0.5f + (L[0] - L[1]) * 0.5f, 0, 1) * 255 + 0.5f; page[1][o] = cl(0.5f + (L[2] - L[3]) * 0.5f, 0, 1) * 255 + 0.5f; page[2][o] = cl(m, 0, 1) * 255 + 0.5f; page[3][o] = cl(high / sum, 0, 1) * 255 + 0.5f;
  }
  for (int c = 0; c < 4; c++) { double s = 0, q = 0; for (int i = 0; i < N * N; i++) { s += page[c][i]; q += (double)page[c][i] * page[c][i]; } s /= N * N; fprintf(stderr, "page %d: mean %.0f, spread %.0f\n", c, s, sqrt(q / (N * N) - s * s)); }
  FILE *f = fopen(argv[1], "wb"); for (int i = 0; i < 4; i++) fwrite(page[i], 1, N * N, f); fclose(f); (void)argc; return 0;
}
