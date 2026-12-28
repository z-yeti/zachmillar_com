/* The balls, drawn over the background after it bends.
   The name is dark glass. The links are chrome: circle inversion folds the petals outside into each one.
   b[i] is squash angle, squash, radius, spin. gb is the golf ball: x, y, radius, ring strength. gm is its
   rotation. */
uniform sampler2D under, pull;
uniform float on;
uniform vec4 gb;
uniform mat3 gm;
float h(float x) { return fract(sin(x * 127.1) * 43758.5453); }
void main() {
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
  vec2 g = gl_FragCoord.xy, D = on * texture(pull, g / res).xy * px;
  float row = floor(p.y / (px * 4.));
  D *= .82 + .36 * h(row);
  o = vec4(texture(under, (g - D * 1.22) / res).r, texture(under, (g - D) / res).g,
           texture(under, (g - D * .78) / res).b, 1.);
  if (s[5].w > .01) {
    float k = length(p - s[5].xy) / (s[5].z * s[5].w), R = s[5].z;
    vec3 rim = mix(hot, cool, .5 + .5 * sin(atan(p.y - s[5].y, p.x - s[5].x) + t * 2.5));
    o.rgb = mix(mix(rim, vec3(.03, .01, .11), smoothstep(1., 1. - 9. * px / R, k)), o.rgb,
                smoothstep(1. - 1.5 * px / R, 1., k));
    o.rgb += rim * .5 * smoothstep(1.9, 1., k) * step(1., k);
  }
  if (gb.z > .5) {
    vec2 q = (p - gb.xy) / gb.z;
    float k = length(q), e = px / gb.z;
    vec3 dark = vec3(.03, .01, .11);
    o.rgb = mix(o.rgb, dark, .62 * smoothstep(1.75, .9, length(q - vec2(0., .16))));
    float ring = 1.62 + .16 * sin(t * 3.2);
    o.rgb = mix(o.rgb, mix(sun, vec3(1.), .25), gb.w * smoothstep(2.6 * e, 1.2 * e, abs(k - ring)));
    if (k < 1.) {
      vec3 n = vec3(q, sqrt(1. - k * k)), m = n * gm;
      float D = 9.;
      for (int i = 0; i < 64; i++) {
        float z = 1. - (2. * float(i) + 1.) / 64., a = float(i) * 2.3999632;
        D = min(D, distance(m, vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z)));
      }
      float l = clamp(dot(n, normalize(vec3(-.45, -.65, .75))), 0., 1.);
      vec3 f = mix(mix(hot, mid, .45), vec3(1.), smoothstep(-.05, .62, l));
      f = mix(f, mix(hot, vec3(.45, .35, .75), .55), .62 * smoothstep(.165 + e, .165 - e, D));
      o.rgb = mix(f, o.rgb, smoothstep(1. - 1.5 * e, 1., k));
    }
    o.rgb = mix(o.rgb, dark, smoothstep(1. - 1.5 * e, 1., k) * smoothstep(1. + 4. * e, 1. + 2.5 * e, k));
  }
  for (int i = 0; i < 5; i++) {
    if (b[i].z < 1.) continue;
    vec2 q = p - s[i].xy;
    float R = b[i].z, ca = cos(b[i].x), sa = sin(b[i].x);
    vec2 l = vec2(ca * q.x + sa * q.y, -sa * q.x + ca * q.y) / vec2(1. - b[i].y, 1. + b[i].y * .6);
    float d = length(l), k = d / R;
    if (k >= 1.) continue;
    float kk = max(k, .16), M = 1. / (kk * kk);
    vec3 c = petals(s[i].xy + normalize(q + 1e-3) * (R + 5. * px) / kk, M, b[i].w);
    float H = hov[i];
    vec3 f, rainbow = mix(hot, cool, clamp(l.y / R * .6 + .5, 0., 1.)), W = vec3(.35, .45, .2);
    if (i == 0)
      f = mix(base, c, smoothstep(.62, 1.02, k) * .62);
    else { /* chrome: dark turns light, light turns dark. The veil keeps the label readable */
      float y = smoothstep(.02, .60, abs(dot(c - base, W))),
            veil = max(mix(.86, .10, smoothstep(.30, .86, k)),
                       .88 * smoothstep(.36, .20, abs(l.y) / R) * smoothstep(1., .86, k));
      if (i == 4) veil = max(veil, .92 * smoothstep(.8, .5, k));
      vec3 ch = mix(ink, mix(base, rainbow, .45), y);
      ch = mix(ch, mix(base, ink, .42), smoothstep(.62, 1.02, k) * .75);
      ch = mix(ch, ink, veil);
      vec3 gl = mix(c, base,
                    max(mix(.80, .0, smoothstep(.35, .9, k)),
                        .80 * smoothstep(.36, .20, abs(l.y) / R) * smoothstep(1., .86, k)));
      f = mix(ch, gl, H);
    }
    float ring = smoothstep(1. - 3.5 * px / R, 1. - 2.2 * px / R, k);
    f = mix(f, mix(base, rainbow, i == 0 ? 0. : H), ring);
    o.rgb = mix(f, o.rgb, smoothstep(1. - 1.5 * px / R, 1., k));
    return;
  }
}
