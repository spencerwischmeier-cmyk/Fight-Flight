// Compiles GLSL ES 3.00 programs with the machine's own Mesa (software drawing), no browser: see tools/glsltest.node.mjs.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef void *P; typedef int I; typedef unsigned U;
P eglGetPlatformDisplay(U, P, const long *); U eglInitialize(P, I *, I *); U eglChooseConfig(P, const I *, P *, I, I *); U eglBindAPI(U);
P eglCreateContext(P, P, P, const I *); U eglMakeCurrent(P, P, P, P); I eglGetError(void);
U glCreateShader(U); void glShaderSource(U, I, const char *const *, const I *); void glCompileShader(U); void glGetShaderiv(U, U, I *); void glGetShaderInfoLog(U, I, I *, char *);
U glCreateProgram(void); void glAttachShader(U, U); void glLinkProgram(U); void glGetProgramiv(U, U, I *); void glGetProgramInfoLog(U, I, I *, char *); const unsigned char *glGetString(U);
static char *rd(const char *f) { FILE *p = fopen(f, "rb"); fseek(p, 0, 2); long n = ftell(p); rewind(p); char *b = malloc(n + 1); fread(b, 1, n, p); b[n] = 0; fclose(p); return b; }
int main(int c, char **v) {
  P d = eglGetPlatformDisplay(0x31DD, 0, 0); I a, b, n; if (!eglInitialize(d, &a, &b)) { printf("no display %x\n", eglGetError()); return 2; }
  eglBindAPI(0x30A0); I at[] = { 0x3098, 3, 0x3038 }; P cfg = 0; I ca[] = { 0x3040, 0x40, 0x3038 }; eglChooseConfig(d, ca, &cfg, 1, &n);
  P x = eglCreateContext(d, n ? cfg : 0, 0, at); if (!x || !eglMakeCurrent(d, 0, 0, x)) { printf("no context %x\n", eglGetError()); return 2; }
  int bad = 0; char log[4000];
  for (int i = 1; i + 2 < c; i += 3) {
    U p = glCreateProgram(); int ok = 1;
    for (int k = 0; k < 2; k++) { U s = glCreateShader(k ? 0x8B30 : 0x8B31); const char *t = rd(v[i + 1 + k]); glShaderSource(s, 1, &t, 0); glCompileShader(s); I r; glGetShaderiv(s, 0x8B81, &r); if (!r) { ok = 0; glGetShaderInfoLog(s, 4000, 0, log); printf("FAIL %s (%s)\n%.900s\n", v[i], k ? "fragment" : "vertex", log); } glAttachShader(p, s); }
    if (ok) { glLinkProgram(p); I r; glGetProgramiv(p, 0x8B82, &r); if (!r) { ok = 0; glGetProgramInfoLog(p, 4000, 0, log); printf("FAIL %s (link)\n%.900s\n", v[i], log); } }
    if (ok) printf("PASS %s compiles\n", v[i]); else bad++;
  }
  printf(bad ? "%d shaders FAILED\n" : "all passed\n", bad); return bad ? 1 : 0;
}
