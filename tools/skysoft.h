// The part of GLSL that the sky, sea and cloud shaders use, for clang (its vector types know .xz, .rgb and the rest), so
// tools/skysoft.mjs can compile those shaders word for word into a small program and draw them with no browser.
#include <ctime>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
#include <map>
#include <algorithm>
#include <chrono>
typedef float vec2 __attribute__((ext_vector_type(2)));
typedef float vec3 __attribute__((ext_vector_type(3)));
typedef float vec4 __attribute__((ext_vector_type(4)));
typedef unsigned uvec3 __attribute__((ext_vector_type(3)));
typedef int ivec3 __attribute__((ext_vector_type(3)));
#define I static inline __attribute__((always_inline))
template <class T> struct N_; template <> struct N_<vec2> { enum { n = 2 }; }; template <> struct N_<vec3> { enum { n = 3 }; }; template <> struct N_<vec4> { enum { n = 4 }; };
I vec2 V2(float a) { vec2 v; v.x = v.y = a; return v; }
I vec2 V2(float a, float b) { vec2 v; v.x = a; v.y = b; return v; }
I vec2 V2(vec2 a) { return a; }
I vec3 V3(float a) { vec3 v; v.x = v.y = v.z = a; return v; }
I vec3 V3(float a, float b, float c) { vec3 v; v.x = a; v.y = b; v.z = c; return v; }
I vec3 V3(vec2 a, float c) { return V3(a.x, a.y, c); }
I vec3 V3(float a, vec2 b) { return V3(a, b.x, b.y); }
I vec3 V3(vec3 a) { return a; }
I vec3 V3(uvec3 q) { return V3((float)q.x, (float)q.y, (float)q.z); }
I vec4 V4(float a) { vec4 v; v.x = v.y = v.z = v.w = a; return v; }
I vec4 V4(float a, float b, float c, float d) { vec4 v; v.x = a; v.y = b; v.z = c; v.w = d; return v; }
I vec4 V4(vec3 a, float d) { return V4(a.x, a.y, a.z, d); }
I vec4 V4(vec2 a, vec2 b) { return V4(a.x, a.y, b.x, b.y); }
I ivec3 I3(vec3 p) { ivec3 v; v.x = (int)p.x; v.y = (int)p.y; v.z = (int)p.z; return v; }
I uvec3 U3(ivec3 p) { uvec3 v; v.x = p.x; v.y = p.y; v.z = p.z; return v; }
I uvec3 U3(unsigned a, unsigned b, unsigned c) { uvec3 v; v.x = a; v.y = b; v.z = c; return v; }
#define EACH1(NAME, EXPR) I float NAME(float a) { return EXPR; } \
  template <class T, int n = N_<T>::n> I T NAME(T v) { T o; for (int i = 0; i < n; i++) { float a = v[i]; o[i] = EXPR; } return o; }
EACH1(gfract, a - __builtin_floorf(a)) EACH1(gfloor, __builtin_floorf(a)) EACH1(gabs, __builtin_fabsf(a)) EACH1(gsin, sinf(a)) EACH1(gcos, cosf(a)) EACH1(gexp, expf(a))
EACH1(gsqrt, __builtin_sqrtf(a)) EACH1(glog2, log2f(a)) EACH1(gexp2, exp2f(a))
#define EACH2(NAME, EXPR) I float NAME(float a, float b) { return EXPR; } \
  template <class T, int n = N_<T>::n> I T NAME(T v, T w) { T o; for (int i = 0; i < n; i++) { float a = v[i], b = w[i]; o[i] = EXPR; } return o; } \
  template <class T, int n = N_<T>::n> I T NAME(T v, float b) { T o; for (int i = 0; i < n; i++) { float a = v[i]; o[i] = EXPR; } return o; }
EACH2(gmin, b < a ? b : a) EACH2(gmax, a < b ? b : a) EACH2(gpow, powf(a, b)) EACH2(gmod, a - b * __builtin_floorf(a / b))
template <class T> I T gclamp(T a, float lo, float hi) { return gmin(gmax(a, lo), hi); }
template <class T, int n = N_<T>::n> I T gclamp(T a, T lo, T hi) { return gmin(gmax(a, lo), hi); }
I float gstep(float e, float x) { return x < e ? 0.f : 1.f; }
template <class T, int n = N_<T>::n> I T gstep(T e, T x) { T o; for (int i = 0; i < n; i++) o[i] = x[i] < e[i] ? 0.f : 1.f; return o; }
template <class T, int n = N_<T>::n> I T gstep(float e, T x) { T o; for (int i = 0; i < n; i++) o[i] = x[i] < e ? 0.f : 1.f; return o; }
I float gmix(float a, float b, float t) { return a + (b - a) * t; }
template <class T, int n = N_<T>::n> I T gmix(T a, T b, float t) { return a + (b - a) * t; }
template <class T, int n = N_<T>::n> I T gmix(T a, T b, T t) { return a + (b - a) * t; }
I float gsmoothstep(float a, float b, float x) { float t = gclamp((x - a) / (b - a), 0.f, 1.f); return t * t * (3.f - 2.f * t); }
template <class T, int n = N_<T>::n> I T gsmoothstep(float a, float b, T x) { T o; for (int i = 0; i < n; i++) o[i] = gsmoothstep(a, b, x[i]); return o; }
template <class T, int n = N_<T>::n> I T gsmoothstep(T a, T b, T x) { T o; for (int i = 0; i < n; i++) o[i] = gsmoothstep((float)a[i], (float)b[i], (float)x[i]); return o; }
template <class T, int n = N_<T>::n> I float dot(T a, T b) { float s = 0; for (int i = 0; i < n; i++) s += a[i] * b[i]; return s; }
template <class T, int n = N_<T>::n> I float length(T a) { return __builtin_sqrtf(dot(a, a)); }
I float inversesqrt(float a) { return 1.f / __builtin_sqrtf(a); }
template <class T, int n = N_<T>::n> I T normalize(T a) { return a / length(a); }
I vec3 cross(vec3 a, vec3 b) { return V3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
template <class T, int n = N_<T>::n> I T reflect(T i, T m) { return i - 2.f * dot(m, i) * m; }
I float atan(float y, float x) { return atan2f(y, x); }
struct mat3 { vec3 a, b, c; mat3(float p, float q, float r, float s, float t, float u, float v, float w, float x) : a(V3(p, q, r)), b(V3(s, t, u)), c(V3(v, w, x)) {} };
I vec3 operator*(const mat3 &m, vec3 v) { return m.a * v.x + m.b * v.y + m.c * v.z; }

static long READS = 0;                   // texture reads, the honest measure of what a pass costs a phone
struct Tex { long n = 0; int w = 1, h = 1, d = 1, ch = 4; bool clampEdge = false; std::vector<std::vector<vec4>> mip; };
typedef Tex *sampler2D; typedef Tex *sampler3D;
I int wrap(int a, int n, bool c) { return c ? (a < 0 ? 0 : a >= n ? n - 1 : a) : ((a % n) + n) % n; }
static vec4 lev(Tex *t, vec3 p, int l) {
  if (l >= (int)t->mip.size()) l = t->mip.size() - 1;
  int w = std::max(1, t->w >> l), h = std::max(1, t->h >> l), d = std::max(1, t->d >> l); const vec4 *m = t->mip[l].data();
  float x = p.x * w - .5f, y = p.y * h - .5f, z = d > 1 ? p.z * d - .5f : 0; int x0 = floorf(x), y0 = floorf(y), z0 = floorf(z); float fx = x - x0, fy = y - y0, fz = z - z0;
  int xa = wrap(x0, w, t->clampEdge), xb = wrap(x0 + 1, w, t->clampEdge), ya = wrap(y0, h, t->clampEdge), yb = wrap(y0 + 1, h, t->clampEdge), za = wrap(z0, d, false), zb = wrap(z0 + 1, d, false);
  auto sl = [&](int zz) { const vec4 *q = m + (size_t)zz * w * h; vec4 a = q[ya * w + xa] * (1 - fx) + q[ya * w + xb] * fx, b = q[yb * w + xa] * (1 - fx) + q[yb * w + xb] * fx; return a * (1 - fy) + b * fy; };
  return d > 1 ? sl(za) * (1 - fz) + sl(zb) * fz : sl(0);
}
static vec4 smp(Tex *t, vec3 p, float l) { READS++; t->n++; l = gclamp(l, 0.f, (float)t->mip.size() - 1); int a = (int)l; float f = l - a; vec4 v = lev(t, p, a); return f > 0.01f ? v * (1 - f) + lev(t, p, a + 1) * f : v; }
I vec4 textureLod(Tex *t, vec2 p, float l) { return smp(t, V3(p, 0), l); }
I vec4 textureLod(Tex *t, vec3 p, float l) { return smp(t, p, l); }
I vec4 texture(Tex *t, vec2 p) { return smp(t, V3(p, 0), 0); }
// (a patch longer than it is wide, as a phone's texture unit reads it: up to four looks along its long side; counted as one read, the looks in TAPS)
static long TAPS = 0, SLANT = 0;
static vec4 textureGrad(Tex *t, vec2 p, vec2 a, vec2 b) {
  float la = length(a) * t->w, lb = length(b) * t->w; vec2 way = la > lb ? a : b; float big = std::max(la, lb), small = std::max(std::min(la, lb), big / 4.f);
  int n = std::max(1, (int)ceilf(big / std::max(small, 1e-6f) - .01f)); if (big <= 1) n = 1; vec4 v = V4(0); long r = READS, k = t->n;
  for (int i = 0; i < n; i++) v += smp(t, V3(p + way * ((i + .5f) / n - .5f), 0), log2f(std::max(small, 1e-6f)));
  READS = r + 1; t->n = k + 1; TAPS += n; SLANT++; return v / (float)n;
}
I vec2 textureSize(Tex *t, int l) { return V2(std::max(1, t->w >> l), std::max(1, t->h >> l)); }
static void mips(Tex *t) {
  for (int l = 1; (std::max(t->w, std::max(t->h, t->d)) >> l) > 0; l++) {
    int pw = std::max(1, t->w >> (l - 1)), ph = std::max(1, t->h >> (l - 1)), pd = std::max(1, t->d >> (l - 1)), w = std::max(1, t->w >> l), h = std::max(1, t->h >> l), d = std::max(1, t->d >> l);
    std::vector<vec4> m((size_t)w * h * d); auto &q = t->mip[l - 1];
    for (int z = 0; z < d; z++) for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { vec4 s = V4(0); for (int k = 0; k < 8; k++) s += q[((size_t)std::min(pd - 1, z * 2 + (k >> 2)) * ph + std::min(ph - 1, y * 2 + ((k >> 1) & 1))) * pw + std::min(pw - 1, x * 2 + (k & 1))]; m[((size_t)z * h + y) * w + x] = s / 8.f; }
    t->mip.push_back(m);
  }
}
#define vec2(...) V2(__VA_ARGS__)
#define vec3(...) V3(__VA_ARGS__)
#define vec4(...) V4(__VA_ARGS__)
#define ivec3(...) I3(__VA_ARGS__)
#define uvec3(...) U3(__VA_ARGS__)
#define fract gfract
#define floor gfloor
#define abs gabs
#define sin gsin
#define cos gcos
#define exp gexp
#define exp2 gexp2
#define log2 glog2
#define sqrt gsqrt
#define min gmin
#define max gmax
#define pow gpow
struct bvec3 { bool x, y, z; };
static bvec3 lessThan(vec3 a, vec3 b) { return { a.x < b.x, a.y < b.y, a.z < b.z }; }
static vec3 gmix(vec3 a, vec3 b, bvec3 k) { return vec3(k.x ? b.x : a.x, k.y ? b.y : a.y, k.z ? b.z : a.z); }
#define mod gmod
#define clamp gclamp
#define step gstep
#define mix gmix
#define smoothstep gsmoothstep
