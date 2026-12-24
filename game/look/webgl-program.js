// Compiles a pair of shaders and hands back setters for their uniforms by name.

export function makeProgram(gl, name, vertex, fragment, varyings = null) {
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DShadow;\n${source}`);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`${name}: ${gl.getShaderInfoLog(shader)}`);
    gl.attachShader(program, shader);
  }
  if (varyings) gl.transformFeedbackVaryings(program, varyings, gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`${name}: ${gl.getProgramInfoLog(program)}`);
  const places = new Map();
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i += 1) {
    const info = gl.getActiveUniform(program, i);
    places.set(info.name.replace('[0]', ''), { at: gl.getUniformLocation(program, info.name), type: info.type });
  }
  const samplers = new Map();
  return {
    program,
    use: () => gl.useProgram(program),
    /** Set any uniform; names the shader does not use are quietly skipped. */
    set(name2, value) {
      const slot = places.get(name2);
      if (!slot) return;
      switch (slot.type) {
        case gl.FLOAT: if (typeof value === 'number') gl.uniform1f(slot.at, value); else gl.uniform1fv(slot.at, value); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(slot.at, value); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(slot.at, value); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(slot.at, value); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(slot.at, false, value); break;
        default: gl.uniform1i(slot.at, value);
      }
    },
    texture(name2, texture) {
      const slot = places.get(name2);
      if (!slot) return;
      if (!samplers.has(name2)) samplers.set(name2, samplers.size);
      const unit = samplers.get(name2);
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(slot.at, unit);
    },
  };
}

/** A texture from bytes, floats or a canvas. */
export function makeTexture(gl, { width, height, data, inner, format, type, smooth = true, mipmaps = false, repeat = false }) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  if (data instanceof HTMLCanvasElement) gl.texImage2D(gl.TEXTURE_2D, 0, inner, format, type, data);
  else gl.texImage2D(gl.TEXTURE_2D, 0, inner, width, height, 0, format, type, data);
  const side = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, side);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, side);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, smooth ? gl.LINEAR : gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : smooth ? gl.LINEAR : gl.NEAREST);
  if (mipmaps) {
    gl.generateMipmap(gl.TEXTURE_2D);
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }
  return texture;
}
