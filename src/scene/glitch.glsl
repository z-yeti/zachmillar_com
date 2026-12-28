/* The damaged screen: torn rows, split colors, scanlines. g is how strong it is. */
uniform sampler2D a;
uniform vec2 res;
uniform float px, g, t, lite;
float h(float x) { return fract(sin(x * 127.1) * 43758.5453); }
void main() {
  vec2 p = gl_FragCoord.xy;
  float y = (res.y - p.y) / px, T = floor(t * 7.), F = smoothstep(0., 1., fract(t * 7.)), b = floor(y / 46.),
        n = mix(h(b + T * 3.1), h(b + T * 3.1 + 3.1), F);
  float tear =
      smoothstep(1. - g * .6, 1., n) * (mix(h(b * 1.7 + T), h(b * 1.7 + T + 1.), F) - .5) * 130. * g +
      sin(y * .05 + t * 9.) * 5. * g;
  p.x += tear * px;
  float s = (1.4 + g * 16.) * px;
  vec3 c =
      vec3(texture(a, (p - vec2(s, 0)) / res).r, texture(a, p / res).g, texture(a, (p + vec2(s, 0)) / res).b);
  float l = .5 + .5 * cos(y * 6.28318 / 3.);
  c *= 1. - l * mix(.20, .07, lite);
  o = vec4(c, 1);
}
