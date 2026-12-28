/* How far each spot of the background is dragged, in pixels. A moving ball pushes it, then it springs back. */
uniform sampler2D old;
uniform vec2 res, vel, p0, p1;
uniform float px, rad, hit, dt;
void main() {
  vec2 p = gl_FragCoord.xy, D = texture(old, (p - vel * .5) / res).xy;
  vec2 ab = p1 - p0;
  float k = clamp(dot(p - p0, ab) / (dot(ab, ab) + 1e-3), 0., 1.), d = length(p - p0 - ab * k);
  D = D * exp(-dt * 5.) + vel / px * hit * .34 * smoothstep(rad + 95. * px, rad * .9, d);
  float L = length(D);
  D *= min(1., 95. / (L + 1e-3));
  o = vec4(D, 0., 1.);
}
