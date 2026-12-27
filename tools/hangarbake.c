// Follows the light through the hangar's hall (tools/hangarbake.mjs hands it the triangles and the points to be lit).
// usage: hangarbake tris.bin points.bin out.bin threads
// tris.bin: int n, then n x { 9 floats corners, float albedo }. points.bin: int n, int lamps, int panes, lamps x { x y z bank },
// panes x { corner 3, edge u 3, edge v 3, strength } (they shine to the side of u x v), then n x { p 3, n 3, float shadow rays a lamp, float paths }.
// out.bin: n x 3 floats: light from the lamps over the aircraft, of the evening through the gate behind it (panes with a strength below nothing), and of the day.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <pthread.h>
typedef struct { float x, y, z; } V;
static inline V vv(float a, float b, float c) { V r = { a, b, c }; return r; }
static inline V add(V a, V b) { return vv(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V sub(V a, V b) { return vv(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V mul(V a, float k) { return vv(a.x * k, a.y * k, a.z * k); }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return vv(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline V unit(V a) { float l = sqrtf(dot(a, a)); return mul(a, 1 / (l > 1e-12f ? l : 1)); }
typedef struct { V a, e1, e2, n; float alb; } Tri;
typedef struct { V lo, hi; int left, count; } Node;
static Tri *T; static int *order; static Node *N; static int nn = 0, nt;
static V *cen, *tlo, *thi;
static float axis(V v, int a) { return a == 0 ? v.x : a == 1 ? v.y : v.z; }
static int cmpAxis; static int cmp(const void *a, const void *b) { float d = axis(cen[*(int *)a], cmpAxis) - axis(cen[*(int *)b], cmpAxis); return d < 0 ? -1 : d > 0; }
static float area(V lo, V hi) { V d = sub(hi, lo); return d.x * d.y + d.y * d.z + d.z * d.x; }
static void grow(V *lo, V *hi, V a, V b) { lo->x = fminf(lo->x, a.x); lo->y = fminf(lo->y, a.y); lo->z = fminf(lo->z, a.z); hi->x = fmaxf(hi->x, b.x); hi->y = fmaxf(hi->y, b.y); hi->z = fmaxf(hi->z, b.z); }
static void build(int at, int from, int n) {
  V lo = vv(1e9, 1e9, 1e9), hi = vv(-1e9, -1e9, -1e9); for (int i = 0; i < n; i++) grow(&lo, &hi, tlo[order[from + i]], thi[order[from + i]]);
  N[at].lo = lo; N[at].hi = hi; N[at].left = from; N[at].count = n; if (n <= 4) return;
  float best = 1e30f; int ba = -1, bs = 0; float *sa = malloc(sizeof(float) * n);
  for (int a = 0; a < 3; a++) { cmpAxis = a; qsort(order + from, n, sizeof(int), cmp); V l = vv(1e9, 1e9, 1e9), h = vv(-1e9, -1e9, -1e9); for (int i = n - 1; i > 0; i--) { grow(&l, &h, tlo[order[from + i]], thi[order[from + i]]); sa[i] = area(l, h) * (n - i); }
    l = vv(1e9, 1e9, 1e9); h = vv(-1e9, -1e9, -1e9); for (int i = 1; i < n; i++) { grow(&l, &h, tlo[order[from + i - 1]], thi[order[from + i - 1]]); float c = area(l, h) * i + sa[i]; if (c < best) { best = c; ba = a; bs = i; } } }
  free(sa); if (cmpAxis != ba) { cmpAxis = ba; qsort(order + from, n, sizeof(int), cmp); }
  int l = nn; nn += 2; N[at].left = l; N[at].count = 0; build(l, from, bs); build(l + 1, from + bs, n - bs);
}
// the nearest thing hit (or, `any`, whether something is nearer than `far`)
static int hit(V o, V d, float far, int any, float *tOut) {
  V inv = vv(1 / d.x, 1 / d.y, 1 / d.z); int st[64], sp = 0, got = -1; st[sp++] = 0; float best = far;
  while (sp) { Node *q = &N[st[--sp]];
    float x0 = (q->lo.x - o.x) * inv.x, x1 = (q->hi.x - o.x) * inv.x, y0 = (q->lo.y - o.y) * inv.y, y1 = (q->hi.y - o.y) * inv.y, z0 = (q->lo.z - o.z) * inv.z, z1 = (q->hi.z - o.z) * inv.z;
    float n = fmaxf(fmaxf(fminf(x0, x1), fminf(y0, y1)), fmaxf(fminf(z0, z1), 0)), f = fminf(fminf(fmaxf(x0, x1), fmaxf(y0, y1)), fminf(fmaxf(z0, z1), best)); if (n > f) continue;
    if (!q->count) { V m = mul(sub(add(N[q->left].lo, N[q->left].hi), add(N[q->left + 1].lo, N[q->left + 1].hi)), 0.5f); if (dot(m, d) > 0) { st[sp++] = q->left; st[sp++] = q->left + 1; } else { st[sp++] = q->left + 1; st[sp++] = q->left; } continue; }
    for (int i = 0; i < q->count; i++) { Tri *t = &T[order[q->left + i]]; V p = cross(d, t->e2); float det = dot(t->e1, p); if (fabsf(det) < 1e-9f) continue; float id = 1 / det; V s = sub(o, t->a); float u = dot(s, p) * id; if (u < 0 || u > 1) continue; V r = cross(s, t->e1); float v = dot(d, r) * id; if (v < 0 || u + v > 1) continue; float k = dot(t->e2, r) * id; if (k > 1e-3f && k < best) { best = k; got = order[q->left + i]; if (any) return got; } } }
  *tOut = best; return got;
}
typedef struct { unsigned long long s; } R;
static inline float rnd(R *r) { r->s ^= r->s << 13; r->s ^= r->s >> 7; r->s ^= r->s << 17; return (float)((r->s >> 40) / 16777216.0); }
static float (*L)[4], (*P)[10], (*Q)[8]; static float (*out)[3]; static int nl, np, nq;
static void lamp(V p, V n, int i, R *r, float *e, float k, float soft) {
  float a = 6.2831853f * rnd(r), q = 0.33f * sqrtf(rnd(r)); V to = sub(vv(L[i][0] + q * cosf(a), L[i][1] - 0.02f, L[i][2] + q * sinf(a)), p); float r2 = dot(to, to), l = sqrtf(r2); to = mul(to, 1 / l);
  float c = dot(to, n), down = to.y; if (c <= 0 || down <= 0.02f) return; float t; if (hit(p, to, l - 0.03f, 1, &t) >= 0) return;
  float beam = (down - 0.70f) / 0.22f; beam = beam < 0 ? 0 : beam > 1 ? 1 : beam; float own = L[i][3] - (int)L[i][3], got = 124.0f * (own > 0 ? own * down : 0.035f + 0.965f * beam * beam * (3 - 2 * beam)) * c / (r2 + soft);      // (a bank with a fraction: a small light at the edge of the hall, that strong and no deep bell)
  if (soft > 0 && got > 2.5f) got = 2.5f;      // (a point a hand's breadth from a lamp would outshine all the others)
  e[(int)L[i][3]] += k * got;      // (a deep bell: a pool of light under each, little beyond it)
}
static void pane(V p, V n, int i, R *r, float *e, float k) {
  float *w = P[i]; V u = vv(w[3], w[4], w[5]), v = vv(w[6], w[7], w[8]), m = cross(u, v); float A = sqrtf(dot(m, m)); m = mul(m, 1 / A);
  V at = add(add(vv(w[0], w[1], w[2]), mul(u, rnd(r))), mul(v, rnd(r))), to = sub(at, p); float r2 = dot(to, to), l = sqrtf(r2); to = mul(to, 1 / l); float c = dot(to, n), f = -dot(to, m); if (c <= 0 || f <= 0) return;
  float t; if (hit(p, to, l - 0.05f, 1, &t) >= 0) return; float got = fabsf(w[9]) * A * c * f / (3.14159265f * (r2 + 0.3f)) * 3.0f; e[w[9] < 0 ? 1 : 2] += k * (got > 12 ? 12 : got);      // (a strength below nothing: the gate, kept apart from the day)
}
static void one(int i) {
  R r = { 88172645463325252ull ^ ((unsigned long long)(i + 1) * 0x9E3779B97F4A7C15ull) }; V p = vv(Q[i][0], Q[i][1], Q[i][2]), n = unit(vv(Q[i][3], Q[i][4], Q[i][5])); float e[3] = { 0, 0, 0 }; int S = (int)Q[i][6], M = (int)Q[i][7]; p = add(p, mul(n, 0.012f));
  for (int s = 0; s < S; s++) { for (int k = 0; k < nl; k++) lamp(p, n, k, &r, e, 1.0f / S, 0); for (int k = 0; k < np; k++) for (int q = 0; q < 6; q++) pane(p, n, k, &r, e, 1.0f / (6 * S)); }
  for (int s = 0; s < M; s++) { V o = p, nn_ = n; float w = 1.0f / M;
    for (int b = 0; b < 4; b++) { float a = 6.2831853f * rnd(&r), q = rnd(&r), sq = sqrtf(q); V t = unit(fabsf(nn_.y) > 0.9f ? cross(nn_, vv(1, 0, 0)) : cross(nn_, vv(0, 1, 0))), bt = cross(nn_, t), d = add(add(mul(t, sq * cosf(a)), mul(bt, sq * sinf(a))), mul(nn_, sqrtf(1 - q))); float far; int h = hit(o, d, 1e9f, 0, &far); if (h < 0) break;
      V m = T[h].n; if (dot(m, d) > 0) m = mul(m, -1); o = add(add(o, mul(d, far)), mul(m, 0.006f)); nn_ = m; w *= T[h].alb;
      for (int k = 0; k < 2; k++) lamp(o, m, (int)(rnd(&r) * nl) % nl, &r, e, w * nl / 2.0f, 4.0f); pane(o, m, (int)(rnd(&r) * np) % np, &r, e, w * np); } }
  for (int k = 0; k < 3; k++) out[i][k] = e[k];
}
static int next = 0; static void *work(void *x) { (void)x; for (;;) { int a = __sync_fetch_and_add(&next, 256); if (a >= nq) return 0; for (int i = a; i < a + 256 && i < nq; i++) one(i); } }
int main(int c, char **a) {
  FILE *f = fopen(a[1], "rb"); if (c < 5 || !f || fread(&nt, 4, 1, f) != 1) return 1; float *raw = malloc(nt * 40); if (fread(raw, 40, nt, f) != (size_t)nt) return 1; fclose(f);
  T = malloc(sizeof(Tri) * nt); order = malloc(4 * nt); N = malloc(sizeof(Node) * nt * 2); cen = malloc(sizeof(V) * nt); tlo = malloc(sizeof(V) * nt); thi = malloc(sizeof(V) * nt);
  for (int i = 0; i < nt; i++) { float *q = raw + i * 10; V A = vv(q[0], q[1], q[2]), B = vv(q[3], q[4], q[5]), C = vv(q[6], q[7], q[8]); T[i].a = A; T[i].e1 = sub(B, A); T[i].e2 = sub(C, A); T[i].n = unit(cross(T[i].e1, T[i].e2)); T[i].alb = q[9]; order[i] = i; tlo[i] = thi[i] = A; grow(&tlo[i], &thi[i], B, B); grow(&tlo[i], &thi[i], C, C); cen[i] = mul(add(tlo[i], thi[i]), 0.5f); }
  nn = 1; build(0, 0, nt);
  f = fopen(a[2], "rb"); if (!f || fread(&nq, 4, 1, f) != 1 || fread(&nl, 4, 1, f) != 1 || fread(&np, 4, 1, f) != 1) return 1; L = malloc(16 * nl); P = malloc(40 * np); Q = malloc(32 * (size_t)nq); out = malloc(12 * (size_t)nq);
  if (fread(L, 16, nl, f) != (size_t)nl || fread(P, 40, np, f) != (size_t)np || fread(Q, 32, nq, f) != (size_t)nq) return 1; fclose(f);
  int th = atoi(a[4]); pthread_t t[16]; for (int i = 0; i < th; i++) pthread_create(&t[i], 0, work, 0); for (int i = 0; i < th; i++) pthread_join(t[i], 0);
  f = fopen(a[3], "wb"); fwrite(out, 12, nq, f); fclose(f); return 0;
}
