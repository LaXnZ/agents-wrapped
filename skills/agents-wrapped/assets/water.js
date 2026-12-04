// The picture as a pool of water. A small fluid simulation runs on the graphics card and bends the artwork
// when someone touches it. Big moments drop a ring into it. Everything else on the page stays still.
// Without WebGL 2, or for people who prefer less motion, the plain picture is shown instead.
const Water = (() => {
  const canvas = document.getElementById('water'), VERT = '#version 300 es\nin vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}', HEAD = '#version 300 es\nprecision highp float;in vec2 u;out vec4 o;';
  const FRAG = {
    // Carries a field along with the water.
    advect: 'uniform sampler2D f,v;uniform vec2 a;uniform float dt,keep;void main(){o=texture(f,u-texture(v,u).xy*dt*a)*keep;}',
    // How far each point of the picture has been dragged from home. It is carried by the water and pulled back.
    drag: 'uniform sampler2D f,v;uniform vec2 a;uniform float dt,keep;void main(){vec2 m=texture(v,u).xy*dt*a;o=vec4((texture(f,u-m).xy-m)*keep,0.,1.);}',
    splat: 'uniform sampler2D f;uniform vec2 c,force;uniform float ratio,size;void main(){vec2 d=u-c;d.x*=ratio;o=vec4(texture(f,u).xy+force*exp(-dot(d,d)/size),0.,1.);}',
    // Ink, with its own colour. More of it covers what was there.
    ink: 'uniform sampler2D f;uniform vec2 c;uniform vec3 tint;uniform float ratio,size,much;void main(){vec2 d=u-c;d.x*=ratio;vec4 b=texture(f,u);float k=exp(-dot(d,d)/size)*much;o=vec4(tint*k+b.rgb*(1.-k),k+b.a*(1.-k));}',
    diverge: 'uniform sampler2D v;uniform vec2 px;void main(){o=vec4(.5*(texture(v,u+vec2(px.x,0.)).x-texture(v,u-vec2(px.x,0.)).x+texture(v,u+vec2(0.,px.y)).y-texture(v,u-vec2(0.,px.y)).y),0.,0.,1.);}',
    press: 'uniform sampler2D f,g;uniform vec2 px;void main(){o=vec4((texture(f,u+vec2(px.x,0.)).x+texture(f,u-vec2(px.x,0.)).x+texture(f,u+vec2(0.,px.y)).x+texture(f,u-vec2(0.,px.y)).x-texture(g,u).x)*.25,0.,0.,1.);}',
    free: 'uniform sampler2D f,v;uniform vec2 px;void main(){vec2 g=.5*vec2(texture(f,u+vec2(px.x,0.)).x-texture(f,u-vec2(px.x,0.)).x,texture(f,u+vec2(0.,px.y)).x-texture(f,u-vec2(0.,px.y)).x);o=vec4(texture(v,u).xy-g,0.,1.);}',
    show: `uniform sampler2D scene,d,dye;uniform vec4 drops[6];uniform float ratio;uniform vec4 pool;
      // Only the picture is water. The frame, the sides and the words are dry, with a soft shore between them.
      float wet(vec2 p){vec2 f=vec2(.045/ratio,.045);vec2 a=smoothstep(pool.xy,pool.xy+f,p)*(1.-smoothstep(pool.zw-f,pool.zw,p));return a.x*a.y;}
      vec2 ring(vec2 p){vec2 s=vec2(0.);for(int i=0;i<6;i++){vec4 k=drops[i];if(k.w<=0.)continue;vec2 d=(p-k.xy)*vec2(ratio,1.);float r=length(d)+1e-4,e=r-k.z*.62;s+=d/r*sin(e*52.)*exp(-e*e*130.)*exp(-k.z*2.1)*k.w*smoothstep(0.,.12,k.z);}return s/vec2(ratio,1.);}
      vec2 bend(vec2 p){return (texture(d,p).xy+ring(p))*wet(p);}
      void main(){vec2 b=bend(u),e=vec2(.0035,0.);float l=length(b);
        vec2 gx=bend(u+e.xy)-bend(u-e.xy),gy=bend(u+e.yx)-bend(u-e.yx);float light=clamp((gx.x*.8+gy.y-gx.y*.4)*8.,-.3,.34);
        vec2 split=b*.04*smoothstep(.006,.06,l);vec2 s=clamp(u+b,.0005,.9995);
        vec3 c=vec3(texture(scene,clamp(s+split,.0005,.9995)).r,texture(scene,s).g,texture(scene,clamp(s-split,.0005,.9995)).b);
        vec4 k=texture(dye,u+b*.4);float a=smoothstep(.015,.7,k.a)*.34*wet(u);c=mix(c,k.rgb/max(k.a,.001),a);
        c+=light>0.?light*light*1.15*vec3(1.,.98,.95):light*.16*c;o=vec4(c,1.);}`,
  };
  let gl, prog = {}, vel, pres, div, drag, dye, scene, w = 0, h = 0, ok = false, dry = false, awake = 0, pool = [0, 0, 1, 1]; const queue = [], drops = [];
  const make = (src) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, HEAD + src]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const at = {}; return { p, at: (n) => (at[n] ??= gl.getUniformLocation(p, n)) }; };
  const surface = (sw, sh) => { const one = () => { const tex = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, sw, sh, 0, gl.RGBA, gl.HALF_FLOAT, null); for (const k of ['MIN', 'MAG']) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}_FILTER`], gl.LINEAR); for (const k of ['S', 'T']) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_WRAP_${k}`], gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('no half float'); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { tex, fb }; }; return { w: sw, h: sh, a: one(), b: one(), flip() { [this.a, this.b] = [this.b, this.a]; } }; };
  const pass = (name, to, tex, set = {}) => {
    const p = prog[name]; gl.useProgram(p.p); let n = 0; for (const [k, t] of Object.entries(tex)) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.at(k), n++); }
    for (const [k, v] of Object.entries(set)) typeof v === 'number' ? gl.uniform1f(p.at(k), v) : v.length > 2 ? gl.uniform3f(p.at(k), ...v) : gl.uniform2f(p.at(k), v[0], v[1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.b.fb : null); gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height); gl.drawArrays(gl.TRIANGLES, 0, 3); to?.flip();
  };
  const open = () => {
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true }); if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float buffers');
    for (const k in FRAG) prog[k] = make(FRAG[k]); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    scene = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, scene); for (const k of ['MIN', 'MAG']) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}_FILTER`], gl.LINEAR); for (const k of ['S', 'T']) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_WRAP_${k}`], gl.CLAMP_TO_EDGE);
  };
  const close = () => { ok = false; canvas.hidden = true; document.body.classList.remove('wet'); };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); close(); });
  return {
    get on() { return ok; },
    /** vw and vh are the size of the page, pw and ph the size of the picture in real pixels. */
    size(vw, vh, pw, ph, still) {
      if (still || dry) return close(); w = vw; h = vh;
      try { if (!gl) open(); canvas.width = pw; canvas.height = ph; const r = vw / vh, s = 144, g = 256; if (!vel || vel.r !== r) { [vel, pres, div] = [surface(Math.round(s * r), s), surface(Math.round(s * r), s), surface(Math.round(s * r), s)]; drag = surface(Math.round(g * r), g); dye = surface(Math.round(384 * r), 384); vel.r = r; } ok = true; canvas.hidden = false; } catch { dry = true; close(); }
    },
    /** Gives up on the water for good, when the computer is too slow for it. */
    stop() { dry = true; close(); },
    /** The part of the page that is water, in page pixels. */
    pool(x0, y0, x1, y1) { pool = [x0 / w, 1 - y1 / h, x1 / w, 1 - y0 / h]; },
    /** Stirs the water at a point of the page, in the direction of the movement. */
    push(x, y, dx, dy, tint, size = 1) { if (ok && queue.length < 24) awake = 4, queue.push([x / w, 1 - y / h, dx, -dy, size, tint && tint.map((v) => v / 255)]); },
    /** Lets a drop fall. */
    drop(x, y, strength = 1) { if (!ok) return; awake = 4; drops.unshift({ x: x / w, y: 1 - y / h, age: 0, s: strength * 0.02 }); drops.length = Math.min(drops.length, 6); },
    /** Bends the picture while the water moves. Once it is still there is nothing to do, so the plain picture shows. */
    draw(picture, dt) {
      awake -= dt; document.body.classList.toggle('wet', awake > 0); if (awake <= 0) return;
      const r = w / h, a = [1 / r, 1], px = [1 / vel.w, 1 / vel.h]; dt = Math.min(dt, 1 / 30); gl.disable(gl.BLEND);
      pass('advect', vel, { f: vel.a.tex, v: vel.a.tex }, { a, dt, keep: Math.exp(-dt * 2.1) });
      for (const [x, y, dx, dy, s, tint] of queue.splice(0)) { pass('splat', vel, { f: vel.a.tex }, { c: [x, y], force: [dx, dy], ratio: r, size: 0.0042 * s }); if (tint) pass('ink', dye, { f: dye.a.tex }, { c: [x, y], tint, ratio: r, size: 0.0016 * s, much: Math.min(0.42, 0.06 + Math.hypot(dx, dy) * 0.5) }); }
      pass('diverge', div, { v: vel.a.tex }, { px }); for (let i = 0; i < 14; i++) pass('press', pres, { f: pres.a.tex, g: div.a.tex }, { px }); pass('free', vel, { f: pres.a.tex, v: vel.a.tex }, { px });
      pass('drag', drag, { f: drag.a.tex, v: vel.a.tex }, { a, dt, keep: Math.exp(-dt * 2.6) }); pass('advect', dye, { f: dye.a.tex, v: vel.a.tex }, { a, dt, keep: Math.exp(-dt * 1.1) });
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      const k = new Float32Array(24); drops.forEach((d, i) => { d.age += dt; k.set([d.x, d.y, d.age, d.age < 2.6 ? d.s : 0], i * 4); }); gl.useProgram(prog.show.p); gl.uniform4fv(prog.show.at('drops[0]'), k); gl.uniform4f(prog.show.at('pool'), ...pool);
      pass('show', null, { scene, d: drag.a.tex, dye: dye.a.tex }, { ratio: r });
    },
  };
})();
