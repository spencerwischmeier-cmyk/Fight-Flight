// Runs a vertex shader over a list of corners with the machine's own Mesa, no browser, and writes where each corner came out: see tools/jetglsltest.node.mjs.
// usage: glslrun <vert> <in> <out>     in: 24 places of 16 numbers, then for each corner its place (3), normal (3) and piece (1); out: gl_Position (4), vNormal (3) or nothing where there is none
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef void *P; typedef int I; typedef unsigned U; typedef float F;
P eglGetPlatformDisplay(U, P, const long *); U eglInitialize(P, I *, I *); U eglChooseConfig(P, const I *, P *, I, I *); U eglBindAPI(U); P eglCreateContext(P, P, P, const I *); U eglMakeCurrent(P, P, P, P);
U glCreateShader(U); void glShaderSource(U, I, const char *const *, const I *); void glCompileShader(U); U glCreateProgram(void); void glAttachShader(U, U); void glLinkProgram(U); void glGetProgramiv(U, U, I *); void glUseProgram(U); U glGetError(void);
void glTransformFeedbackVaryings(U, I, const char *const *, U); I glGetAttribLocation(U, const char *); I glGetUniformLocation(U, const char *); void glUniformMatrix4fv(I, I, unsigned char, const F *); void glUniformMatrix3fv(I, I, unsigned char, const F *);
void glGenBuffers(I, U *); void glBindBuffer(U, U); void glBufferData(U, long, const void *, U); void glVertexAttribPointer(U, I, U, unsigned char, I, const void *); void glEnableVertexAttribArray(U); void glBindBufferBase(U, U, U);
void glEnable(U); void glBeginTransformFeedback(U); void glEndTransformFeedback(void); void glDrawArrays(U, I, I); void *glMapBufferRange(U, long, long, U); void glFinish(void); void glGenFramebuffers(I, U *); void glBindFramebuffer(U, U); void glGenRenderbuffers(I, U *); void glBindRenderbuffer(U, U); void glRenderbufferStorage(U, U, I, I); void glFramebufferRenderbuffer(U, U, U, U);
static char *rd(const char *f, long *n) { FILE *p = fopen(f, "rb"); if (!p) exit(3); fseek(p, 0, 2); *n = ftell(p); rewind(p); char *b = malloc(*n + 1); fread(b, 1, *n, p); b[*n] = 0; fclose(p); return b; }
int main(int c, char **v) {
  P d = eglGetPlatformDisplay(0x31DD, 0, 0); I a, b, n; if (!eglInitialize(d, &a, &b)) return 2;
  eglBindAPI(0x30A0); I at[] = { 0x3098, 3, 0x3038 }, ca[] = { 0x3040, 0x40, 0x3038 }; P cfg = 0; eglChooseConfig(d, ca, &cfg, 1, &n);
  P x = eglCreateContext(d, n ? cfg : 0, 0, at); if (!x || !eglMakeCurrent(d, 0, 0, x)) return 2;
  long l; U p = glCreateProgram(); for (int k = 0; k < 2; k++) { U s = glCreateShader(k ? 0x8B30 : 0x8B31); const char *t = k ? "#version 300 es\nprecision highp float; out vec4 c; void main() { c = vec4(0.0); }" : rd(v[1], &l);      // (its own pixels are not asked for: their pictures would all have to be there)
    glShaderSource(s, 1, &t, 0); glCompileShader(s); glAttachShader(p, s); }
  const char *out[] = { "gl_Position", "vNormal" }; int wide = 7; b = 0;
  for (a = 2; a && !b; a--) { wide = a == 2 ? 7 : 4; glTransformFeedbackVaryings(p, a, out, 0x8C8C); glLinkProgram(p); glGetProgramiv(p, 0x8B82, &b); }      // (a shadow's shader has no vNormal to give)
  if (!b) { printf("does not link\n"); return 1; }
  glUseProgram(p); F *in = (F *)rd(v[2], &l); int count = (l / 4 - 384) / 7;
  F one[16] = { 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1 }, three[9] = { 1, 0, 0, 0, 1, 0, 0, 0, 1 }; const char *m[] = { "modelMatrix", "modelViewMatrix", "projectionMatrix", "viewMatrix" };
  for (int k = 0; k < 4; k++) glUniformMatrix4fv(glGetUniformLocation(p, m[k]), 1, 0, one);
  glUniformMatrix3fv(glGetUniformLocation(p, "normalMatrix"), 1, 0, three); glUniformMatrix4fv(glGetUniformLocation(p, "uMoves[0]"), 24, 0, in);
  U fb, rb; glGenFramebuffers(1, &fb); glBindFramebuffer(0x8D40, fb); glGenRenderbuffers(1, &rb); glBindRenderbuffer(0x8D41, rb); glRenderbufferStorage(0x8D41, 0x8058, 4, 4); glFramebufferRenderbuffer(0x8D40, 0x8CE0, 0x8D41, rb);      // (nothing is drawn, but there must be somewhere to draw)
  U B[2]; glGenBuffers(2, B); glBindBuffer(0x8892, B[0]); glBufferData(0x8892, l - 1536, in + 384, 0x88E4);
  const char *names[] = { "position", "normal", "aMove" }; int size[] = { 3, 3, 1 }, off = 0; for (int k = 0; k < 3; off += size[k++]) { I w = glGetAttribLocation(p, names[k]); if (w >= 0) { glEnableVertexAttribArray(w); glVertexAttribPointer(w, size[k], 0x1406, 0, 28, (void *)(long)(off * 4)); } }
  glBindBufferBase(0x8C8E, 0, B[1]); glBufferData(0x8C8E, (long)count * wide * 4, 0, 0x88E9); glEnable(0x8C89); glBeginTransformFeedback(0); glDrawArrays(0, 0, count); glEndTransformFeedback(); glFinish();
  F *r = glMapBufferRange(0x8C8E, 0, (long)count * wide * 4, 1); U e = glGetError(); if (!r || e) { printf("error %x\n", e); return 1; }
  FILE *o = fopen(v[3], "wb"); fwrite(r, 4, (size_t)count * wide, o); fclose(o); return 0;
}
