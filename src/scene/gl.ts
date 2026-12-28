/* A few full-screen passes, nothing more. */
export type Target = { texture: WebGLTexture; buffer: WebGLFramebuffer; size(): void };
export type Uniforms = Record<string, WebGLUniformLocation | null>;

const VERTEX = "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}";
const HEADER = "#version 300 es\nprecision highp float;out vec4 o;\n";

export const createGL = (canvas: HTMLCanvasElement) => {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) return null;

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const shader = (type: number, source: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
  };

  return {
    gl,
    /** Whether we can store the drag field. Without it, balls still move but nothing bends. */
    float: !!gl.getExtension("EXT_color_buffer_float"),

    /** Compiles a pass. Call the result to switch to it and get its uniforms. */
    pass(fragment: string) {
      const program = gl.createProgram()!;
      gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
      gl.attachShader(program, shader(gl.FRAGMENT_SHADER, HEADER + fragment));
      gl.bindAttribLocation(program, 0, "a");
      gl.linkProgram(program);
      const uniforms: Uniforms = {};
      const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) ?? 0;
      for (let i = 0; i < count; i++) {
        const name = gl.getActiveUniform(program, i)!.name.replace("[0]", "");
        uniforms[name] = gl.getUniformLocation(program, name);
      }
      return () => {
        gl.useProgram(program);
        return uniforms;
      };
    },

    target(float = false): Target {
      const texture = gl.createTexture()!;
      const buffer = gl.createFramebuffer()!;
      return {
        texture,
        buffer,
        size() {
          gl.bindTexture(gl.TEXTURE_2D, texture);
          const [format, type] = float ? [gl.RGBA16F, gl.HALF_FLOAT] : [gl.RGBA8, gl.UNSIGNED_BYTE];
          gl.texImage2D(gl.TEXTURE_2D, 0, format, canvas.width, canvas.height, 0, gl.RGBA, type, null);
          for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
          for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
            gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
          gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        },
      };
    },

    texture(unit: number, target: Target) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, target.texture);
    },

    /** Matches the canvas to the window and returns the pixel ratio used. */
    size(maxRatio: number) {
      const ratio = Math.min(devicePixelRatio, maxRatio);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      return ratio;
    },

    draw(target?: Target) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target?.buffer ?? null);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
};
