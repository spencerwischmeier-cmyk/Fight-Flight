// Makes art/foam.webp (by way of tools/bakefoam.py): sea foam, four greys side by side, two by two, each 512 x 512 for 14 m, seamless.
// 1 the net: old foam on dark water. Thousands of holes open in a sheet of foam one after another, each pushing what is round it aside, as drops
//   do on a marbler's tray: what is left between them are threads, thick where three meet. Its value says how soon foam covers a point: threads first, the middles of the big holes last.
// 2 the boil: heaps of white water, round above and creased between. 3 and 4: how the two together slope, for the sun.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define N 1024
static unsigned long long S = 88172645463325252ull;
static float rnd(void) { S ^= S << 13; S ^= S >> 7; S ^= S << 17; return (S >> 40) / 16777216.f; }
static float wrap(float d) { return d - rintf(d); }
static float h2(int x, int y, int s) { unsigned n = x * 374761393u + y * 668265263u + s * 2147483647u; n = (n ^ (n >> 13)) * 1274126177u; return ((n ^ (n >> 16)) & 0xffffff) / 16777215.f; }
static int m(int a, int p) { a %= p; return a < 0 ? a + p : a; }
// soft noise, p cells to the square
static float soft(float x, float y, int p, int s) { x *= p; y *= p; int i = floorf(x), j = floorf(y); float f = x - i, g = y - j; f = f * f * f * (f * (6 * f - 15) + 10); g = g * g * g * (g * (6 * g - 15) + 10);
  float a = h2(m(i, p), m(j, p), s), b = h2(m(i + 1, p), m(j, p), s), c = h2(m(i, p), m(j + 1, p), s), d = h2(m(i + 1, p), m(j + 1, p), s); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; }
static float fbm(float x, float y, int p, int s, int o) { float v = 0, k = .5f, t = 0; for (; o--; p *= 2, k *= .55f, s += 7) v += k * soft(x, y, p, s), t += k; return v / t; }
// round heaps, p to the square: 1 on top, falling to a crease
static float heap(float x, float y, int p, int s) { x *= p; y *= p; int i = floorf(x), j = floorf(y); float best = 0; for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) { int u = m(i + a, p), v = m(j + b, p); float cx = i + a + h2(u, v, s), cy = j + b + h2(u, v, s + 1), r = .72f + .45f * h2(u, v, s + 2), d = ((x - cx) * (x - cx) + (y - cy) * (y - cy)) / (r * r), q = d < 1 ? sqrtf(1 - d) * (.6f + .4f * h2(u, v, s + 3)) : 0; if (q > best) best = q; } return best; }
int main(int c, char **v) {
  int H = c > 2 ? atoi(v[2]) : 5200; float *hx = malloc(H * 4), *hy = malloc(H * 4), *hr = malloc(H * 4);
  for (int i = 0; i < H; i++) {          // (few big ones, very many small, and smaller where the foam lies thick)
    float t = (float)i / H; for (int k = 0; k < 30; k++) { hx[i] = rnd(); hy[i] = rnd(); if (rnd() < .12f + 1.1f * fbm(hx[i], hy[i], 3, 91, 3)) break; }
    float thick = fbm(hx[i], hy[i], 4, 17, 3); thick = thick < .40f ? 0 : thick > .62f ? 1 : (thick - .40f) / .22f;
    float r = .0042f * powf(rnd() + 1e-4f, -.62f) * (1.25f - .5f * t); if (r > .062f) r = .062f * (.5f + .5f * rnd()); hr[i] = r * (1 - .60f * thick); }
  float *out = malloc(N * N * 8), *A = out, *B = out + N * N;
  for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) {
    float px = (x + .5f) / N, py = (y + .5f) / N, val = 1e9f, wx = fbm(px, py, 6, 5, 3) - .5f, wy = fbm(px, py, 6, 55, 3) - .5f, qx = px + .13f * wx + .022f * (fbm(px, py, 19, 7, 2) - .5f), qy = py + .13f * wy + .022f * (fbm(px, py, 19, 77, 2) - .5f);          // (and drawn about by the water, or it is a bath of round bubbles)
    float bx = px + .035f * wx * 2, by = py + .035f * wy * 2;
    for (int i = H - 1; i >= 0; i--) { float dx = wrap(qx - hx[i]), dy = wrap(qy - hy[i]), d2 = dx * dx + dy * dy, r = hr[i], r2 = r * r; if (d2 > 49 * r2) continue;
      if (d2 < r2) { val = -(r - sqrtf(d2)) * 14 * 1.f; break; }
      float e = 1 - d2 / (49 * r2), k = sqrtf(1 - r2 / d2 * e * e); qx = hx[i] + dx * k; qy = hy[i] + dy * k; }
    if (val > 1e8f) val = .02f + .5f * fbm(qx, qy, 24, 23, 4) + .35f * (fbm(px, py, 5, 71, 3) - .5f);
    else val += .10f * (fbm(px, py, 40, 29, 3) - .5f);
    A[y * N + x] = val;
    float a = heap(bx, by, 7, 3), b2 = heap(bx + .02f * a, by, 15, 13), c2 = heap(bx, by + .012f * b2, 31, 33), d3 = heap(bx, by, 67, 43), f3 = heap(px, py, 131, 63);
    B[y * N + x] = .40f * a + .27f * b2 + .17f * c2 + .10f * d3 + .06f * f3 + .16f * (fbm(px, py, 3, 81, 3) - .5f);
  }
  FILE *f = fopen(v[1], "wb"); fwrite(out, 4, 2 * N * N, f); fclose(f); return 0;
}
