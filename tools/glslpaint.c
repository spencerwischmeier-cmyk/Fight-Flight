// Draws one picture with a GLSL ES 3.00 fragment shader and one 256 x 256 RGBA noise sheet, on the machine's own Mesa (no
// browser, no queue): glslpaint vert frag width height noise.raw out.raw   (see tools/lookhurtlab.mjs)
// With a seventh thing, corners.raw (nine floats a corner: place, normal, uv, kind), it draws those triangles with a depth
// buffer instead of one that fills the picture (tools/skinview.mjs).
#include <stdio.h>
#include <stdlib.h>
typedef void *P; typedef int I; typedef unsigned U; typedef float F;
P eglGetPlatformDisplay(U, P, const long *); U eglInitialize(P, I *, I *); U eglChooseConfig(P, const I *, P *, I, I *); U eglBindAPI(U); P eglCreateContext(P, P, P, const I *); U eglMakeCurrent(P, P, P, P);
U glCreateShader(U); void glShaderSource(U, I, const char *const *, const I *); void glCompileShader(U); void glGetShaderiv(U, U, I *); void glGetShaderInfoLog(U, I, I *, char *);
U glCreateProgram(void); void glAttachShader(U, U); void glLinkProgram(U); void glUseProgram(U); I glGetUniformLocation(U, const char *); void glUniform1i(I, I);
void glGenTextures(I, U *); void glBindTexture(U, U); void glTexImage2D(U, I, I, I, I, I, U, U, const void *); void glTexParameteri(U, U, I); void glGenerateMipmap(U); void glActiveTexture(U);
void glGenFramebuffers(I, U *); void glBindFramebuffer(U, U); void glFramebufferTexture2D(U, U, U, U, I); void glViewport(I, I, I, I); void glDrawArrays(U, I, I); void glReadPixels(I, I, I, I, U, U, void *); void glGenVertexArrays(I, U *); void glBindVertexArray(U);
void glGenBuffers(I, U *); void glBindBuffer(U, U); void glBufferData(U, long, const void *, U); void glVertexAttribPointer(U, I, U, unsigned char, I, const void *); void glEnableVertexAttribArray(U); void glEnable(U); void glClear(U); void glClearColor(F, F, F, F); void glGenRenderbuffers(I, U *); void glBindRenderbuffer(U, U); void glRenderbufferStorage(U, U, I, I); void glFramebufferRenderbuffer(U, U, U, U);
static long size; 
static char *rd(const char *f) { FILE *p = fopen(f, "rb"); fseek(p, 0, 2); long n = ftell(p); rewind(p); size = n; char *b = malloc(n + 1); if (fread(b, 1, n, p) != n) exit(3); b[n] = 0; fclose(p); return b; }
int main(int c, char **v) {
  if (c < 7) return 2;
  P d = eglGetPlatformDisplay(0x31DD, 0, 0); I a, b, n; if (!eglInitialize(d, &a, &b)) return 2;
  eglBindAPI(0x30A0); I at[] = { 0x3098, 3, 0x3038 }, ca[] = { 0x3040, 0x40, 0x3038 }; P cfg = 0; eglChooseConfig(d, ca, &cfg, 1, &n);
  P x = eglCreateContext(d, n ? cfg : 0, 0, at); if (!x || !eglMakeCurrent(d, 0, 0, x)) return 2;
  U p = glCreateProgram(); char log[2000]; I r, w = atoi(v[3]), h = atoi(v[4]);
  for (int k = 0; k < 2; k++) { U s = glCreateShader(k ? 0x8B30 : 0x8B31); const char *t = rd(v[1 + k]); glShaderSource(s, 1, &t, 0); glCompileShader(s); glGetShaderiv(s, 0x8B81, &r); if (!r) { glGetShaderInfoLog(s, 2000, 0, log); printf("%s\n", log); return 1; } glAttachShader(p, s); }
  glLinkProgram(p); glUseProgram(p);
  U t[2], f, va; glGenTextures(2, t); glBindTexture(0x0DE1, t[1]); glTexImage2D(0x0DE1, 0, 0x8058, w, h, 0, 0x1908, 0x1401, 0); glGenFramebuffers(1, &f); glBindFramebuffer(0x8D40, f); glFramebufferTexture2D(0x8D40, 0x8CE0, 0x0DE1, t[1], 0);
  glActiveTexture(0x84C0); glBindTexture(0x0DE1, t[0]); glTexImage2D(0x0DE1, 0, 0x8058, 256, 256, 0, 0x1908, 0x1401, rd(v[5])); glGenerateMipmap(0x0DE1); glTexParameteri(0x0DE1, 0x2801, 0x2703); glTexParameteri(0x0DE1, 0x2800, 0x2601); glUniform1i(glGetUniformLocation(p, "uGrain"), 0);
  glGenVertexArrays(1, &va); glBindVertexArray(va); glViewport(0, 0, w, h);
  for (int k = 0; k + 8 < c && k < 3; k++) { U q; I n = k == 1 ? 1024 : 2048; glGenTextures(1, &q); glActiveTexture(0x84C1 + k); glBindTexture(0x0DE1, q); glTexImage2D(0x0DE1, 0, k ? 0x8058 : 0x8C43, n, n, 0, 0x1908, 0x1401, rd(v[8 + k])); glGenerateMipmap(0x0DE1); glTexParameteri(0x0DE1, 0x2801, 0x2703); glTexParameteri(0x0DE1, 0x2800, 0x2601); glTexParameteri(0x0DE1, 0x84FE, 8); glUniform1i(glGetUniformLocation(p, k == 0 ? "uMap" : k == 1 ? "uOrm" : "uNorm"), 1 + k); }      // (the painter's three sheets: "sheet" in tools/skinview.mjs)
  if (c > 7) { U m, z; char *t3 = rd(v[7]); long much = size; glGenBuffers(1, &m); glBindBuffer(0x8892, m); glBufferData(0x8892, much, t3, 0x88E4); for (long k = 0, o = 0; k < 4; k++) { I many = "3321"[k] - '0'; glVertexAttribPointer(k, many, 0x1406, 0, 36, (void *)(o * 4)); glEnableVertexAttribArray(k); o += many; }
    glGenRenderbuffers(1, &z); glBindRenderbuffer(0x8D41, z); glRenderbufferStorage(0x8D41, 0x81A6, w, h); glFramebufferRenderbuffer(0x8D40, 0x8D00, 0x8D41, z); glEnable(0x0B71); glEnable(0x0B44); glClearColor(0.42, 0.55, 0.72, 1); glClear(0x4100); glDrawArrays(4, 0, much / 36); }
  else glDrawArrays(4, 0, 3);
  char *o = malloc(w * h * 4); glReadPixels(0, 0, w, h, 0x1908, 0x1401, o); FILE *q = fopen(v[6], "wb"); fwrite(o, 1, w * h * 4, q); fclose(q); return 0;
}
