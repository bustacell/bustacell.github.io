/* Backstage viewer: draws the public Map Atlas geometry (WebGL 2) in map coordinates, plus lines, lamps, sheets and labels. */
(() => {
  'use strict';
  const RAD = Math.PI / 180;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mix = (a, b, t) => a + (b - a) * t;

  const VS = `#version 300 es
  layout(location=0) in vec3 p; uniform mat4 vp; out vec3 w;
  void main(){ w=p; gl_Position=vp*vec4(p,1.); }`;
  const FS = `#version 300 es
  precision highp float; in vec3 w; out vec4 o;
  uniform vec3 eye, ca, cb, cc, sky; uniform vec4 clip[2], lp[6]; uniform vec3 lc[6];
  uniform float back, pan, canyon, dim;
  float h(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float n(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
    return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
  void main(){
    float e=0.; for(int i=0;i<2;i++) e=max(e, 1.-smoothstep(.86,1.,distance(w,clip[i].xyz)/max(clip[i].w,1.)));
    if(e<.01) discard;
    vec3 v=normalize(eye-w), N=normalize(cross(dFdx(w),dFdy(w))); if(dot(N,v)<0.) N=-N;
    if(back>.5){ float rim=pow(1.-abs(dot(N,v)),2.); o=vec4(mix(vec3(.10,.14,.22),vec3(.28,.36,.50),rim)*(.16+.3*rim)*e, (.05+.08*rim)*e); return; }
    vec3 c=N.z>.5?ca:(N.z<-.5?cc:cb); vec3 q=w;
    bool rock=canyon>.5 && (abs(w.y)>1380. || w.z<-440.);
    if(rock){
      q.x+=pan; float s=n(vec3(q.x/620.,q.y/70.,q.z/52.))*.55+n(vec3(q.x/210.,q.y/36.,q.z/27.))*.45;
      float band=n(vec3(q.x/300.,w.y/400.,w.z/240.));
      c=mix(vec3(.17,.12,.17),vec3(.62,.45,.43),s*.75+band*.35);
    } else { float g=n(q/190.)*.5+n(q/47.)*.35+n(q/13.)*.15; c*=.62+.76*g; }
    vec3 L=sky*(.34+.26*N.z)+vec3(.20,.19,.18)*max(dot(N,v),0.)*(.35+.65*max(dot(N,normalize(vec3(.35,-.5,.8))),0.));
    for(int i=0;i<6;i++){ vec3 d=lp[i].xyz-w; float r=length(d)/max(lp[i].w,1.); if(r<1.) L+=lc[i]*(1.-r)*(1.-r)*(.35+.65*max(dot(N,normalize(d)),0.)); }
    c*=L*dim*2.1; c=c/(1.+c*.45); o=vec4(pow(c,vec3(.92))*e,1.);
  }`;
  const LVS = `#version 300 es
  layout(location=0) in vec3 a; layout(location=1) in vec3 b; layout(location=2) in vec2 s; layout(location=3) in vec4 c;
  uniform mat4 vp; uniform vec2 px; out vec4 k; out float t;
  void main(){ vec4 A=vp*vec4(a,1.),B=vp*vec4(b,1.); vec2 d=(B.xy/B.w-A.xy/A.w)*px; d=length(d)>.001?normalize(d):vec2(1,0);
    vec4 P=s.x<.5?A:B; P.xy+=vec2(-d.y,d.x)*s.y/px*2.*P.w; gl_Position=P; k=c; t=sign(s.y); }`;
  const LFS = `#version 300 es
  precision highp float; in vec4 k; in float t; out vec4 o; void main(){ float a=k.a*(1.-smoothstep(.35,1.,abs(t))); o=vec4(k.rgb*a,a*.6); }`;
  const PVS = `#version 300 es
  layout(location=0) in vec4 p; layout(location=1) in vec4 c; uniform mat4 vp; uniform float sc; out vec4 k;
  void main(){ gl_Position=vp*vec4(p.xyz,1.); gl_PointSize=clamp(p.w*sc/gl_Position.w,7.,220.); k=c; }`;
  const PFS = `#version 300 es
  precision highp float; in vec4 k; out vec4 o; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard;
    float g=pow(1.-r,2.4); float core=1.-smoothstep(.16,.26,r); o=vec4((k.rgb*g+mix(k.rgb,vec3(1),.6)*core)*k.a,0.); }`;
  const QVS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec4 c; uniform mat4 vp; out vec4 k; out vec3 w; void main(){ gl_Position=vp*vec4(p,1.); k=c; w=p; }`;
  const QFS = `#version 300 es
  precision highp float; in vec4 k; in vec3 w; out vec4 o; uniform float tm;
  void main(){ float a=sin(w.x/70.+sin(w.y/90.+tm)*2.)+sin(w.y/54.+sin(w.x/110.-tm*.7)*2.4); float f=smoothstep(.9,1.9,a); o=vec4((k.rgb*(.75+.12*a)+f*.3)*k.a,k.a); }`;

  class Stage {
    constructor(canvas, labels, atlas) {
      this.canvas = canvas; this.labelBox = labels; this.atlas = atlas; this.meshes = new Map(); this.labelEls = [];
      const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power' });
      this.ok = !!gl; if (!gl) return;
      this.cam = null; this.setup();
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ok = false; });
      canvas.addEventListener('webglcontextrestored', () => { this.meshes.clear(); this.setup(); this.ok = true; canvas.dispatchEvent(new Event('stage-restored')); });
    }
    setup() {
      const gl = this.gl;
      const prog = (v, f) => {
        const p = gl.createProgram();
        for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
          const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
          gl.attachShader(p, sh);
        }
        gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
        const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); }
        return { p, u };
      };
      this.pm = prog(VS, FS); this.pl = prog(LVS, LFS); this.pp = prog(PVS, PFS); this.pq = prog(QVS, QFS);
      const dyn = (sizes) => {
        const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        const st = sizes.reduce((a, b) => a + b) * 4; let o = 0;
        sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, o); o += n * 4; });
        return { vao, buf, n: st / 4 };
      };
      this.dl = dyn([3, 3, 2, 4]); this.dp = dyn([4, 4]); this.dq = dyn([3, 4]);
      gl.bindVertexArray(null);
    }
    /* Atlas meshes are turned so that the floor plan sits straight. `ang` turns them back to map coordinates. */
    async load(id, ang) {
      if (this.meshes.has(id)) return this.meshes.get(id);
      const job = (async () => {
        const r = await fetch(`${this.atlas}data/m3d/${id}.m3d.gz`); if (!r.ok) throw new Error(`HTTP ${r.status}`);
        let buf = await r.arrayBuffer(); const head = new Uint8Array(buf, 0, 2);
        if (head[0] === 0x1f && head[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
        const d = new DataView(buf); if (d.getUint32(0, true) !== 0x334d5455) throw new Error('Unknown map format');
        const wide = d.getUint32(4, true) === 2, lo = [8, 12, 16].map((o) => d.getFloat32(o, true)), hi = [20, 24, 28].map((o) => d.getFloat32(o, true));
        const nv = d.getUint32(32, true), nt = d.getUint32(36, true), q = new Uint16Array(buf, 52, nv * 3), pos = new Float32Array(nv * 3);
        const c = Math.cos(-ang), s = Math.sin(-ang);
        for (let i = 0; i < nv * 3; i += 3) {
          const x = lo[0] + q[i] / 65535 * (hi[0] - lo[0]), y = lo[1] + q[i + 1] / 65535 * (hi[1] - lo[1]);
          pos[i] = x * c - y * s; pos[i + 1] = x * s + y * c; pos[i + 2] = lo[2] + q[i + 2] / 65535 * (hi[2] - lo[2]);
        }
        const io = 52 + nv * 6, idx = wide ? new Uint32Array(buf.slice(io, io + nt * 12)) : new Uint16Array(buf.slice(io, io + nt * 6));
        const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
        return { vao, n: nt * 3, type: wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
      })();
      this.meshes.set(id, job); job.catch(() => this.meshes.delete(id));
      const m = await job; this.meshes.set(id, m); return m;
    }
    eye(c) { const e = c.el * RAD, a = c.az * RAD; return [c.t[0] + c.d * Math.cos(e) * Math.cos(a), c.t[1] + c.d * Math.cos(e) * Math.sin(a), c.t[2] + c.d * Math.sin(e)]; }
    view(c) {
      const W = this.canvas.width, H = this.canvas.height, asp = W / H, E = this.eye(c), f = norm(sub(c.t, E)), r = norm(cross([0, 0, 1], f)), u = cross(f, r);
      /* fov is horizontal; tall pictures step back a little instead of cropping the sides */
      const sx = 1 / Math.tan(c.fov * RAD / 2), sy = sx * asp, near = Math.max(4, c.d * .004), far = c.d * 12 + 60000, k = (far + near) / (near - far), l = 2 * far * near / (near - far);
      const R = [...r, -dot(r, E)], U = [...u, -dot(u, E)], F = [...f, -dot(f, E)], m = new Float32Array(16);
      for (let i = 0; i < 4; i++) { m[i * 4] = R[i] * sx; m[i * 4 + 1] = U[i] * sy; m[i * 4 + 2] = -F[i] * k + (i === 3 ? l : 0); m[i * 4 + 3] = F[i]; }
      return { m, E, near, F, sx, W, H };
    }
    resize() {
      const b = this.canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.75), w = Math.max(2, Math.round(b.width * d)), h = Math.max(2, Math.round(b.height * d));
      if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
      this.dpr = d;
    }
    render(mesh, look, S) {
      if (!this.ok) return;
      this.resize(); const gl = this.gl, V = this.view(this.cam), { u } = this.pm;
      gl.viewport(0, 0, V.W, V.H); gl.clearColor(.012, .017, .03, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
      if (mesh) {
        gl.useProgram(this.pm.p); gl.uniformMatrix4fv(u.vp, false, V.m); gl.uniform3fv(u.eye, V.E);
        gl.uniform3fv(u.ca, look.floor); gl.uniform3fv(u.cb, look.wall); gl.uniform3fv(u.cc, look.ceil || look.wall); gl.uniform3fv(u.sky, look.sky || [.34, .37, .46]);
        const cl = new Float32Array(8); (S.clip || look.clip).forEach((c, i) => cl.set(c, i * 4)); gl.uniform4fv(u.clip, cl);
        const lp = new Float32Array(24), lc = new Float32Array(18); (S.lamps || look.lamps || []).slice(0, 6).forEach((l, i) => { lp.set(l.slice(0, 4), i * 4); lc.set(l.slice(4, 7), i * 3); });
        gl.uniform4fv(u.lp, lp); gl.uniform3fv(u.lc, lc); gl.uniform1f(u.pan, S.pan || 0); gl.uniform1f(u.canyon, look.canyon ? 1 : 0); gl.uniform1f(u.dim, S.dim ?? 1);
        gl.bindVertexArray(mesh.vao); gl.cullFace(gl.BACK); gl.uniform1f(u.back, 0); gl.drawElements(gl.TRIANGLES, mesh.n, mesh.type, 0);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.cullFace(gl.FRONT); gl.uniform1f(u.back, 1); gl.drawElements(gl.TRIANGLES, mesh.n, mesh.type, 0);
      }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
      const put = (D, arr) => { gl.bindVertexArray(D.vao); gl.bindBuffer(gl.ARRAY_BUFFER, D.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.DYNAMIC_DRAW); return arr.length / D.n; };
      if (S.quads?.length) {
        const a = []; for (const { p, c } of S.quads) for (const i of [0, 1, 2, 0, 2, 3]) a.push(...p[i], ...c);
        gl.useProgram(this.pq.p); gl.uniformMatrix4fv(this.pq.u.vp, false, V.m); gl.uniform1f(this.pq.u.tm, S.time || 0); gl.drawArrays(gl.TRIANGLES, 0, put(this.dq, a));
      }
      const depth = (p) => V.F[0] * p[0] + V.F[1] * p[1] + V.F[2] * p[2] + V.F[3];
      if (S.lines?.length) {
        for (const over of [false, true]) {
          const a = [];
          for (const [p0, q0, c, w, top] of S.lines) {
            if (!!top !== over) continue;
            let p = p0, q = q0; const dp = depth(p) - V.near * 1.5, dq = depth(q) - V.near * 1.5; if (dp < 0 && dq < 0) continue;
            if (dp < 0 || dq < 0) { const t = dp / (dp - dq), m = [mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t)]; if (dp < 0) p = m; else q = m; }
            const h = (w || 2) * this.dpr; for (const [e, s] of [[0, -h], [1, -h], [1, h], [0, -h], [1, h], [0, h]]) a.push(...p, ...q, e, s, ...c);
          }
          if (!a.length) continue;
          if (over) gl.disable(gl.DEPTH_TEST);
          gl.useProgram(this.pl.p); gl.uniformMatrix4fv(this.pl.u.vp, false, V.m); gl.uniform2f(this.pl.u.px, V.W, V.H); gl.drawArrays(gl.TRIANGLES, 0, put(this.dl, a));
        }
      }
      if (S.points?.length) {
        gl.disable(gl.DEPTH_TEST); gl.useProgram(this.pp.p); gl.uniformMatrix4fv(this.pp.u.vp, false, V.m); gl.uniform1f(this.pp.u.sc, V.sx * V.W);
        gl.drawArrays(gl.POINTS, 0, put(this.dp, S.points.flatMap(([p, r, c]) => [...p, r, ...c])));
      }
      gl.bindVertexArray(null); this.place(S.labels || [], V, depth);
    }
    place(L, V, depth) {
      const box = this.labelBox, W = V.W / this.dpr, H = V.H / this.dpr, used = [];
      while (this.labelEls.length < L.length) { const e = document.createElement('span'); box.append(e); this.labelEls.push(e); }
      this.labelEls.forEach((e, i) => {
        const l = L[i]; if (!l || depth(l.p) < V.near) { e.hidden = true; return; }
        if (e._t !== l.t) { e.textContent = e._t = l.t; e._w = 0; } if (e._k !== l.k) e.className = e._k = l.k || '';
        const P = [0, 1, 3].map((r) => V.m[r] * l.p[0] + V.m[4 + r] * l.p[1] + V.m[8 + r] * l.p[2] + V.m[12 + r]);
        const x = (P[0] / P[2] * .5 + .5) * W; let y = (.5 - P[1] / P[2] * .5) * H;
        e.hidden = x < 4 || x > W - 4 || y < 4 || y > H - 4; if (e.hidden) return;
        if (!e._w) { e._w = e.offsetWidth; e._h = e.offsetHeight; }
        const left = Math.min(Math.max(x + 14 + e._w > W - 6 ? x - 14 - e._w : x + 14, 6), Math.max(6, W - e._w - 6)); y -= e._h / 2;
        for (let g = 0; g < 8; g++) { const hit = used.find((b) => left < b[0] + b[2] && left + e._w > b[0] && y < b[1] + b[3] + 3 && y + e._h + 3 > b[1]); if (!hit) break; y = hit[1] + hit[3] + 4; }
        used.push([left, y, e._w, e._h]); e.style.transform = `translate(${left.toFixed(1)}px,${Math.min(y, H - e._h - 6).toFixed(1)}px)`;
      });
    }
  }
  window.AssaultStage = { Stage, mix, RAD };
})();
