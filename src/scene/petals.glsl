/* Neon petals wrapped around every ball at once.
   Each ball is a charge: v is the potential and a is its field lines.
   A flat row of petals drawn in (a, v) bends around all of them, with no seams.
   s[0-4] are the balls, s[5] is the golf hole, s[6-7] are ripples. Each is x, y, radius, strength. */
uniform vec2 res;
uniform float px, t, sc;
uniform vec4 s[8], b[5];
uniform float hov[5];
uniform vec3 base, deep, mid, hot, cool, sun, ink;
vec3 petals(vec2 p, float M,
            float spin) { /* the golf hole only swirls the petals next to it, so the rest stays calm */
  if (s[5].w > .001) {
    vec2 h = p - s[5].xy;
    float k = s[5].w * exp(-dot(h, h) / (s[5].z * s[5].z * 5.)), c = cos(k * 2.6), n = sin(k * 2.6);
    p = s[5].xy + mat2(c, n, -n, c) * h * (1. + k * .9);
  }
  float v = 0., rip = 0.;
  vec2 e = vec2(1., 0.), gr = vec2(0.);
  for (int i = 0; i < 8; i++) {
    if (i == 5 || s[i].w <= .001) continue;
    vec2 q = p - s[i].xy;
    float d = length(q) + 1e-3;
    if (i > 5) {
      float D = d / px;
      rip += s[i].w * sin(D / 24. - t * 7.) * exp(-D / 230.) * .22;
      continue;
    }
    float R = s[i].z + 7. * px;
    int m = i == 0 ? 2 : 1;
    v += float(m) * s[i].w * log(d / R);
    vec2 u = q / d;
    for (int j = 0; j < m; j++) e = vec2(e.x * u.x - e.y * u.y, e.x * u.y + e.y * u.x);
    gr += float(m) * s[i].w * u / d;
  }
  v += rip;
  const float N = 8., K = 1.32, PI = 3.14159265;
  float a = atan(e.y, e.x) + spin, V = v * K - t * .07 - sc * 1.1 + 90., L = length(gr) + 1e-6, B = floor(V);
  float up = clamp(p.y / res.y + .16 * sin(p.x / res.x * 3. + t * .1), 0., 1.);
  vec3 neon = mix(hot, cool, smoothstep(.18, .86, up));
  vec3 c = deep; /* j=1 is the row behind, carried down so no gap shows between petals */
  for (int j = 1; j >= -1; j--) {
    float n = B + float(j), y = V - n, q = (a * N * .5 + mod(n, 2.) * PI * .5 + t * .02) / PI,
          w = abs(fract(q) - .5) * 2., h = 1.86 * pow(1. - w, .60);
    float dh = 1.86 * .60 * pow(max(1. - w, .02), -.40), gl = L * sqrt(K * K + dh * dh * N * N / PI / PI),
          D = (h - y) / gl / px; /* pixels inside the petal edge */
    float S = 1. / (L * px);     /* size of things here, in pixels */
    float lw = clamp(S * .022, .8, 3.2) * sqrt(M), aa = .75 * M / px;
    c = mix(
        c, min(base, mid * .5),
        .72 * step(D, 0.) * (1. - smoothstep(0., clamp(S * .30, 8., 42.), -D)) * smoothstep(1.98, 1.60, y));
    int k = int(mod(n, 3.));
    vec3 f;
    float q1 = clamp(y / 1.86, 0., 1.);
    if (k == 1) {
      f = mix(hot, sun, smoothstep(.15, .95, q1));
      float z = y * 8., sl = smoothstep(-.06, .06, abs(fract(z) - .5) - .5 + mix(.34, .04, q1));
      f = mix(f, base, sl * step(q1, .86) * smoothstep(2., 5., S * .09));
    } else if (k == 2) {
      f = mix(mid, deep, q1);
      float rib = abs(w) * S * PI / N;
      f = mix(f, neon, smoothstep(lw * .5 + aa, lw * .5 - aa, rib) * step(y, 1.3) * .9);
    } else {
      f = mix(base, deep, q1 * q1);
      for (int m = 1; m < 4; m++) {
        float r = abs(D - float(m) * S * .085) - lw * .36;
        f = mix(f, neon, smoothstep(aa, -aa, r) * (1. - float(m) * .24));
      }
    }
    f = mix(f, k == 1 ? ink : neon, smoothstep(lw + aa, lw - aa, D) * (k == 1 ? .95 : 1.));
    c = mix(c, f, smoothstep(-aa, aa, D));
  }
  return c;
}
