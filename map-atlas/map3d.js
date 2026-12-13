/* UT Map Atlas — Zero-Dependency WebGL 3D Architectural Map Viewer
 * Renders compact quantized .m3d.gz BSP + StaticMesh + Terrain meshes for all
 * 64 UT99 and 119 UT2004 arenas with flat-shaded architectural lighting,
 * Dollhouse backface cutaway, roof toggle, height-level slicing, Studio /
 * Hologram / Blueprint render styles, and full Orbit + Pan + WASD Fly camera.
 */
(() => {
  "use strict";

  const VS_MESH_1 = `
    attribute vec3 aPos;
    uniform mat4 uVp;
    uniform float uMinY;
    uniform float uMaxY;
    varying vec3 vWorldPos;
    varying float vHeightT;
    void main() {
      vWorldPos = aPos;
      vHeightT = clamp((aPos.y - uMinY) / max(0.0001, uMaxY - uMinY), 0.0, 1.0);
      gl_Position = uVp * vec4(aPos, 1.0);
    }
  `;

  const VS_MESH_2 = `#version 300 es
    in vec3 aPos;
    uniform mat4 uVp;
    uniform float uMinY;
    uniform float uMaxY;
    out vec3 vWorldPos;
    out float vHeightT;
    void main() {
      vWorldPos = aPos;
      vHeightT = clamp((aPos.y - uMinY) / max(0.0001, uMaxY - uMinY), 0.0, 1.0);
      gl_Position = uVp * vec4(aPos, 1.0);
    }
  `;

  const FS_MESH_BODY = `
    precision highp float;

    uniform vec3 uCamPos;
    uniform int uPart;      // 0 = floor, 1 = wall, 2 = ceiling
    uniform int uStyle;     // 0 = studio, 1 = holo, 2 = blueprint
    uniform int uPalette;   // 0 = atlas, 1 = holo, 2 = thermal
    uniform float uClipY;
    uniform float uTime;

    VARYING_IN vec3 vWorldPos;
    VARYING_IN float vHeightT;
    FRAG_OUT_DECL

    vec3 samplePalette(float t, int pal) {
      t = clamp(t, 0.0, 1.0);
      if (pal == 1) {
        vec3 c0 = vec3(0.04, 0.22, 0.36);
        vec3 c1 = vec3(0.16, 0.68, 0.86);
        vec3 c2 = vec3(0.70, 0.96, 1.00);
        return t < 0.55 ? mix(c0, c1, t / 0.55) : mix(c1, c2, (t - 0.55) / 0.45);
      }
      if (pal == 2) {
        vec3 c0 = vec3(0.12, 0.14, 0.42);
        vec3 c1 = vec3(0.66, 0.18, 0.48);
        vec3 c2 = vec3(0.96, 0.56, 0.18);
        vec3 c3 = vec3(1.00, 0.90, 0.48);
        if (t < 0.33) return mix(c0, c1, t / 0.33);
        if (t < 0.66) return mix(c1, c2, (t - 0.33) / 0.33);
        return mix(c2, c3, (t - 0.66) / 0.34);
      }
      vec3 c0 = vec3(0.08, 0.20, 0.34);
      vec3 c1 = vec3(0.14, 0.46, 0.60);
      vec3 c2 = vec3(0.30, 0.74, 0.84);
      vec3 c3 = vec3(0.95, 0.78, 0.34);
      if (t < 0.38) return mix(c0, c1, t / 0.38);
      if (t < 0.75) return mix(c1, c2, (t - 0.38) / 0.37);
      return mix(c2, c3, (t - 0.75) / 0.25);
    }

    void main() {
      if (vWorldPos.y > uClipY) discard;

      // Razor-sharp flat architectural normal from screen-space derivatives
      vec3 dx = dFdx(vWorldPos);
      vec3 dy = dFdy(vWorldPos);
      vec3 N = normalize(cross(dx, dy));
      if (!gl_FrontFacing) N = -N;
      vec3 V = normalize(uCamPos - vWorldPos);
      float ndv = abs(dot(N, V));
      float fresnel = pow(1.0 - clamp(ndv, 0.0, 1.0), 2.2);

      // Subtle architectural world-space grid
      vec3 gCoord = abs(fract(vWorldPos * 8.0 - 0.5) - 0.5) / max(vec3(0.0001), fwidth(vWorldPos * 8.0));
      float gridLine = 1.0 - min(min(gCoord.x, gCoord.z), min(gCoord.y, 1.0));
      float grid = smoothstep(0.0, 0.9, clamp(gridLine, 0.0, 1.0));

      if (uStyle == 1) {
        float scan = 0.82 + 0.18 * sin(vWorldPos.y * 55.0 - uTime * 3.8);
        vec3 base = uPart == 0
          ? mix(vec3(0.10, 0.62, 0.86), vec3(0.98, 0.78, 0.28), vHeightT * 0.65)
          : (uPart == 1 ? vec3(0.10, 0.48, 0.72) : vec3(0.06, 0.26, 0.44));
        float rim = fresnel * 1.15 + grid * 0.22;
        vec3 col = base * (0.45 + 0.55 * abs(N.y) + rim) * scan;
        float alpha = uPart == 0 ? (0.42 + fresnel * 0.38) : (0.24 + fresnel * 0.45 + grid * 0.12);
        FRAG_OUT = vec4(col, clamp(alpha, 0.16, 0.88));
        return;
      }

      if (uStyle == 2) {
        vec3 base = uPart == 0 ? vec3(0.05, 0.11, 0.19) : vec3(0.03, 0.06, 0.11);
        vec3 lineCol = uPart == 0 ? vec3(0.32, 0.88, 1.0) : vec3(0.24, 0.62, 0.90);
        float shade = 0.65 + 0.35 * max(dot(N, normalize(vec3(0.4, 0.8, 0.5))), 0.0);
        vec3 col = base * shade + lineCol * (grid * 0.42 + fresnel * 0.48);
        FRAG_OUT = vec4(col, 0.94);
        return;
      }

      // 0: Architectural Studio lighting (3-point + elevation coding)
      vec3 Lkey  = normalize(vec3(0.55, 0.82, 0.42));
      vec3 Lfill = normalize(vec3(-0.68, 0.35, -0.52));
      vec3 Lrim  = normalize(vec3(-0.25, -0.60, 0.75));

      float dKey  = max(dot(N, Lkey), 0.0);
      float dFill = max(dot(N, Lfill), 0.0);
      float dRim  = max(dot(N, Lrim), 0.0);
      float hemi  = 0.5 + 0.5 * N.y;

      vec3 albedo;
      if (uPart == 0) {
        albedo = samplePalette(vHeightT, uPalette);
      } else if (uPart == 1) {
        vec3 loWall = vec3(0.14, 0.21, 0.32);
        vec3 hiWall = vec3(0.34, 0.46, 0.62);
        albedo = mix(loWall, hiWall, vHeightT * 0.85);
      } else {
        albedo = mix(vec3(0.10, 0.15, 0.24), vec3(0.22, 0.30, 0.42), vHeightT);
      }

      vec3 light = vec3(0.22, 0.26, 0.34) * (0.65 + 0.35 * hemi)
                 + vec3(0.98, 0.95, 0.90) * dKey * 0.82
                 + vec3(0.38, 0.68, 0.92) * dFill * 0.36
                 + vec3(0.35, 0.52, 0.72) * dRim * 0.16;

      vec3 col = albedo * light;
      vec3 H = normalize(Lkey + V);
      float spec = pow(max(dot(N, H), 0.0), 28.0) * (uPart == 0 ? 0.16 : 0.10);
      col += vec3(0.75, 0.90, 1.0) * spec;
      col += vec3(0.32, 0.82, 1.0) * (fresnel * 0.09 + grid * (uPart == 0 ? 0.05 : 0.03));

      float dist = length(uCamPos - vWorldPos);
      float fog = smoothstep(2.6, 7.5, dist) * 0.35;
      col = mix(col, vec3(0.03, 0.06, 0.11), fog);

      FRAG_OUT = vec4(col, 1.0);
    }
  `;

  const FS_MESH_1 = "#extension GL_OES_standard_derivatives : enable\n" +
    FS_MESH_BODY
      .replace(/VARYING_IN/g, "varying")
      .replace(/FRAG_OUT_DECL/g, "")
      .replace(/FRAG_OUT/g, "gl_FragColor");

  const FS_MESH_2 = "#version 300 es\n" +
    FS_MESH_BODY
      .replace(/VARYING_IN/g, "in")
      .replace(/FRAG_OUT_DECL/g, "out vec4 fragColor;")
      .replace(/FRAG_OUT/g, "fragColor");

  const VS_LINE_1 = `
    attribute vec3 aPos;
    attribute vec4 aCol;
    uniform mat4 uVp;
    varying vec4 vCol;
    void main() {
      vCol = aCol;
      gl_Position = uVp * vec4(aPos, 1.0);
    }
  `;

  const FS_LINE_1 = `
    precision mediump float;
    varying vec4 vCol;
    void main() {
      gl_FragColor = vCol;
    }
  `;

  const VS_LINE_2 = `#version 300 es
    in vec3 aPos;
    in vec4 aCol;
    uniform mat4 uVp;
    out vec4 vCol;
    void main() {
      vCol = aCol;
      gl_Position = uVp * vec4(aPos, 1.0);
    }
  `;

  const FS_LINE_2 = `#version 300 es
    precision mediump float;
    in vec4 vCol;
    out vec4 fragColor;
    void main() {
      fragColor = vCol;
    }
  `;

  function mat4Perspective(fovy, aspect, near, far) {
    const f = 1.0 / Math.tan(fovy * 0.5);
    const nf = 1.0 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0,
    ]);
  }

  function mat4LookAt(eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;
    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len; xy /= len; xz /= len;
    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;
    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1,
    ]);
  }

  function mat4Mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] =
          a[r] * b[c * 4] +
          a[4 + r] * b[c * 4 + 1] +
          a[8 + r] * b[c * 4 + 2] +
          a[12 + r] * b[c * 4 + 3];
      }
    }
    return o;
  }

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error("Map3D shader error:", gl.getShaderInfoLog(sh));
      return null;
    }
    return sh;
  }

  function linkProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error("Map3D link error:", gl.getProgramInfoLog(p));
      return null;
    }
    return p;
  }

  async function fetchDecompressedM3d(url) {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${url}`);
    let buf;
    // Handle both raw gzip bytes and CDN auto-decompressed responses cleanly
    const rawBuf = await resp.arrayBuffer();
    const head = new Uint8Array(rawBuf, 0, Math.min(4, rawBuf.byteLength));
    if (head[0] === 0x1f && head[1] === 0x8b && typeof DecompressionStream !== "undefined") {
      const ds = new DecompressionStream("gzip");
      const stream = new Blob([rawBuf]).stream().pipeThrough(ds);
      buf = await new Response(stream).arrayBuffer();
    } else {
      buf = rawBuf;
    }

    const dv = new DataView(buf);
    const magic =
      String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
    if (magic !== "UTM3") throw new Error(`Invalid .m3d magic: ${magic}`);

    const ver = dv.getUint32(4, true);
    const useU32 = ver === 2;
    const minx = dv.getFloat32(8, true);
    const miny = dv.getFloat32(12, true);
    const minz = dv.getFloat32(16, true);
    const maxx = dv.getFloat32(20, true);
    const maxy = dv.getFloat32(24, true);
    const maxz = dv.getFloat32(28, true);
    const numVerts = dv.getUint32(32, true);
    const numTris = dv.getUint32(36, true);
    const floorTris = dv.getUint32(40, true);
    const wallTris = dv.getUint32(44, true);
    const ceilTris = dv.getUint32(48, true);

    const cx = (minx + maxx) * 0.5;
    const cy = (miny + maxy) * 0.5;
    const cz = (minz + maxz) * 0.5;
    const span = Math.max(maxx - minx, maxy - miny, maxz - minz, 200);
    const scale = 2.0 / span;

    const sx = (maxx - minx) / 65535.0;
    const sy = (maxy - miny) / 65535.0;
    const sz = (maxz - minz) / 65535.0;

    const vByteOff = 52;
    const qVerts = new Uint16Array(buf, vByteOff, numVerts * 3);
    const pos = new Float32Array(numVerts * 3);
    for (let i = 0; i < numVerts; i++) {
      const i3 = i * 3;
      const ux = minx + qVerts[i3] * sx;
      const uy = miny + qVerts[i3 + 1] * sy;
      const uz = minz + qVerts[i3 + 2] * sz;
      // Unreal (x, y, z) -> WebGL (x, z, y) so +X right, +Z up, +Y toward viewer (un-mirrored!)
      pos[i3] = (ux - cx) * scale;
      pos[i3 + 1] = (uz - cz) * scale;
      pos[i3 + 2] = (uy - cy) * scale;
    }

    const iByteOff = vByteOff + numVerts * 6;
    const indices = useU32
      ? new Uint32Array(buf.slice(iByteOff, iByteOff + numTris * 12))
      : new Uint16Array(buf.slice(iByteOff, iByteOff + numTris * 6));

    return {
      bounds: [minx, miny, minz, maxx, maxy, maxz],
      center: [cx, cy, cz],
      scale,
      minYGl: (minz - cz) * scale,
      maxYGl: (maxz - cz) * scale,
      numVerts,
      numTris,
      floorTris,
      wallTris,
      ceilTris,
      useU32,
      pos,
      indices,
    };
  }

  const MESH_CACHE = new Map();

  class UTMap3DViewer {
    constructor(canvas) {
      this.canvas = canvas;
      const glOpts = { alpha: true, antialias: true, preserveDrawingBuffer: true };
      const gl = canvas.getContext("webgl2", glOpts) || canvas.getContext("webgl", glOpts);
      this.gl = gl;
      this.supported = !!gl;
      this.isWebGL2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;

      // Camera state
      this.yaw = -0.58;
      this.pitch = 0.56;
      this.dist = 2.35;
      this.target = [0, 0, 0];
      this.autoOrbit = true;

      // Display toggles
      this.style = 0;       // 0=studio, 1=holo, 2=blueprint
      this.cutaway = true;  // backface culling = dollhouse cutaway into indoor rooms!
      this.showRoofs = false;
      this.palette = 0;     // 0=atlas, 1=holo, 2=thermal

      // Data & runtime state
      this.mesh = null;
      this.mapId = null;
      this.loadingId = null;
      this.vp = new Float32Array(16);
      this.camPos = [0, 1, 2];
      this.keys = new Set();
      this.navLineCount = 0;
      this.gridLineCount = 0;

      if (!gl) return;

      if (!this.isWebGL2) {
        gl.getExtension("OES_standard_derivatives");
        this.hasU32 = !!gl.getExtension("OES_element_index_uint");
      } else {
        this.hasU32 = true;
      }

      this.progMesh = linkProgram(
        gl,
        this.isWebGL2 ? VS_MESH_2 : VS_MESH_1,
        this.isWebGL2 ? FS_MESH_2 : FS_MESH_1
      );
      this.progLine = linkProgram(
        gl,
        this.isWebGL2 ? VS_LINE_2 : VS_LINE_1,
        this.isWebGL2 ? FS_LINE_2 : FS_LINE_1
      );
      if (!this.progMesh || !this.progLine) {
        this.supported = false;
        return;
      }

      this.uMesh = {
        uVp: gl.getUniformLocation(this.progMesh, "uVp"),
        uMinY: gl.getUniformLocation(this.progMesh, "uMinY"),
        uMaxY: gl.getUniformLocation(this.progMesh, "uMaxY"),
        uCamPos: gl.getUniformLocation(this.progMesh, "uCamPos"),
        uPart: gl.getUniformLocation(this.progMesh, "uPart"),
        uStyle: gl.getUniformLocation(this.progMesh, "uStyle"),
        uPalette: gl.getUniformLocation(this.progMesh, "uPalette"),
        uClipY: gl.getUniformLocation(this.progMesh, "uClipY"),
        uTime: gl.getUniformLocation(this.progMesh, "uTime"),
      };
      this.aMeshPos = gl.getAttribLocation(this.progMesh, "aPos");

      this.uLineVp = gl.getUniformLocation(this.progLine, "uVp");
      this.aLinePos = gl.getAttribLocation(this.progLine, "aPos");
      this.aLineCol = gl.getAttribLocation(this.progLine, "aCol");

      this.bufPos = gl.createBuffer();
      this.bufIdx = gl.createBuffer();
      this.bufGridPos = gl.createBuffer();
      this.bufGridCol = gl.createBuffer();
      this.bufNavPos = gl.createBuffer();
      this.bufNavCol = gl.createBuffer();

      this._buildGrid();
    }

    _buildGrid() {
      const gl = this.gl;
      const pos = [];
      const col = [];
      const steps = 12;
      const ext = 1.25;
      for (let i = -steps; i <= steps; i++) {
        const t = (i / steps) * ext;
        const a = i === 0 ? 0.22 : 0.08;
        pos.push(t, 0, -ext, t, 0, ext, -ext, 0, t, ext, 0, t);
        for (let k = 0; k < 4; k++) col.push(0.22, 0.88, 1.0, a);
      }
      this.gridLineCount = pos.length / 3;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufGridPos);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufGridCol);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(col), gl.STATIC_DRAW);
    }

    async loadMap(mapId, url, detail) {
      if (!this.supported) return false;
      this.loadingId = mapId;
      try {
        let mesh = MESH_CACHE.get(url);
        if (!mesh) {
          mesh = await fetchDecompressedM3d(url);
          MESH_CACHE.set(url, mesh);
        }
        if (this.loadingId !== mapId) return false;
        this.mesh = mesh;
        this.mapId = mapId;
        this._uploadMesh(mesh);
        this._uploadNav(detail, mesh);
        this._repositionGrid(mesh);
        this.resetCamera();
        return true;
      } catch (err) {
        console.error("Map3D load error:", err);
        return false;
      }
    }

    _uploadMesh(mesh) {
      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufPos);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.pos, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufIdx);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
    }

    _repositionGrid(mesh) {
      const gl = this.gl;
      const y = mesh.minYGl - 0.015;
      const pos = [];
      const col = [];
      const steps = 10;
      const ext = 1.15;
      for (let i = -steps; i <= steps; i++) {
        const t = (i / steps) * ext;
        const a = i === 0 ? 0.18 : 0.07;
        pos.push(t, y, -ext, t, y, ext, -ext, y, t, ext, y, t);
        for (let k = 0; k < 4; k++) col.push(0.22, 0.88, 1.0, a);
      }
      this.gridLineCount = pos.length / 3;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufGridPos);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufGridCol);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(col), gl.STATIC_DRAW);
    }

    _uploadNav(detail, mesh) {
      const gl = this.gl;
      if (!detail || !detail.nav || !detail.nav.edges || !detail.nav.nodes) {
        this.navLineCount = 0;
        return;
      }
      const nodes = detail.nav.nodes;
      const edges = detail.nav.edges;
      const [cx, cy, cz] = mesh.center;
      const s = mesh.scale;
      const pos = new Float32Array(edges.length * 6);
      const col = new Float32Array(edges.length * 8);
      let vi = 0, ci = 0;
      for (let i = 0; i < edges.length; i++) {
        const na = nodes[edges[i][0]];
        const nb = nodes[edges[i][1]];
        if (!na || !nb) continue;
        pos[vi++] = (na[0] - cx) * s;
        pos[vi++] = (na[2] + 18 - cz) * s;
        pos[vi++] = (na[1] - cy) * s;
        pos[vi++] = (nb[0] - cx) * s;
        pos[vi++] = (nb[2] + 18 - cz) * s;
        pos[vi++] = (nb[1] - cy) * s;
        col[ci++] = 0.22; col[ci++] = 0.89; col[ci++] = 1.0; col[ci++] = 0.34;
        col[ci++] = 0.22; col[ci++] = 0.89; col[ci++] = 1.0; col[ci++] = 0.34;
      }
      this.navLineCount = vi / 3;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufNavPos);
      gl.bufferData(gl.ARRAY_BUFFER, pos.subarray(0, vi), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufNavCol);
      gl.bufferData(gl.ARRAY_BUFFER, col.subarray(0, ci), gl.STATIC_DRAW);
    }

    resetCamera() {
      this.yaw = -0.58;
      this.pitch = 0.54;
      this.dist = 2.25;
      this.target = [0, 0, 0];
    }

    setPalette(palName) {
      this.palette = palName === "holo" ? 1 : palName === "thermal" ? 2 : 0;
    }

    orbit(dx, dy) {
      this.yaw -= dx * 0.0075;
      this.pitch = Math.max(-1.54, Math.min(1.54, this.pitch + dy * 0.0068));
    }

    pan(dx, dy) {
      const panSpeed = this.dist * 0.0018;
      // Camera basis in WebGL space
      const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      const sp = Math.sin(this.pitch), cp = Math.cos(this.pitch);
      // Right vector: (cos(yaw), 0, -sin(yaw))
      const rx = cy, rz = -sy;
      // Up vector: (-sin(yaw)*sin(pitch), cos(pitch), -cos(yaw)*sin(pitch))
      const ux = -sy * sp, uy = cp, uz = -cy * sp;
      this.target[0] += (-dx * rx + dy * ux) * panSpeed;
      this.target[1] += (dy * uy) * panSpeed;
      this.target[2] += (-dx * rz + dy * uz) * panSpeed;
    }

    zoom(factor) {
      // factor > 1 zooms IN (decreases dist)
      this.dist = Math.max(0.08, Math.min(4.6, this.dist / factor));
    }

    stepCamera(dt, dragging) {
      if (this.autoOrbit && !dragging && this.keys.size === 0) {
        this.yaw += dt * 0.18;
      }
      if (this.keys.size > 0) {
        const speed = Math.max(0.22, this.dist * 0.72) * dt;
        const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
        const sp = Math.sin(this.pitch), cp = Math.cos(this.pitch);
        // Forward direction (from camera toward target)
        const fx = -sy * cp, fy = -sp, fz = -cy * cp;
        const rx = cy, rz = -sy;
        if (this.keys.has("w") || this.keys.has("arrowup")) {
          this.target[0] += fx * speed;
          this.target[1] += fy * speed;
          this.target[2] += fz * speed;
        }
        if (this.keys.has("s") || this.keys.has("arrowdown")) {
          this.target[0] -= fx * speed;
          this.target[1] -= fy * speed;
          this.target[2] -= fz * speed;
        }
        if (this.keys.has("d") || this.keys.has("arrowright")) {
          this.target[0] += rx * speed;
          this.target[2] += rz * speed;
        }
        if (this.keys.has("a") || this.keys.has("arrowleft")) {
          this.target[0] -= rx * speed;
          this.target[2] -= rz * speed;
        }
        if (this.keys.has("e") || this.keys.has(" ")) {
          this.target[1] += speed;
        }
        if (this.keys.has("q") || this.keys.has("c")) {
          this.target[1] -= speed;
        }
      }
    }

    worldToGl(ux, uy, uz) {
      if (!this.mesh) return [0, 0, 0];
      const [cx, cy, cz] = this.mesh.center;
      const s = this.mesh.scale;
      return [(ux - cx) * s, (uz - cz) * s, (uy - cy) * s];
    }

    project(ux, uy, uz, W, H) {
      if (!this.mesh) return null;
      const [gx, gy, gz] = this.worldToGl(ux, uy, uz);
      const m = this.vp;
      const cx = m[0] * gx + m[4] * gy + m[8] * gz + m[12];
      const cy = m[1] * gx + m[5] * gy + m[9] * gz + m[13];
      const cz = m[2] * gx + m[6] * gy + m[10] * gz + m[14];
      const cw = m[3] * gx + m[7] * gy + m[11] * gz + m[15];
      if (cw <= 0.005) return null;
      const ndcX = cx / cw;
      const ndcY = cy / cw;
      return {
        x: (ndcX * 0.5 + 0.5) * W,
        y: (0.5 - ndcY * 0.5) * H,
        depth: cz / cw,
        w: cw,
      };
    }

    render(W, H, timeSec, opts = {}) {
      if (!this.supported || !this.mesh) return false;
      const gl = this.gl;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, Math.round(W * dpr));
      const ch = Math.max(1, Math.round(H * dpr));
      if (this.canvas.width !== cw || this.canvas.height !== ch) {
        this.canvas.width = cw;
        this.canvas.height = ch;
      }

      gl.viewport(0, 0, cw, ch);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const aspect = cw / Math.max(1, ch);
      const proj = mat4Perspective((42 * Math.PI) / 180, aspect, 0.015, 24.0);
      const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      const sp = Math.sin(this.pitch), cp = Math.cos(this.pitch);
      const camX = this.target[0] + sy * cp * this.dist;
      const camY = this.target[1] + sp * this.dist;
      const camZ = this.target[2] + cy * cp * this.dist;
      this.camPos = [camX, camY, camZ];

      const view = mat4LookAt(this.camPos, this.target, [0, 1, 0]);
      this.vp = mat4Mul(proj, view);

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      // 1. Base architectural reference grid
      this._drawLines(this.bufGridPos, this.bufGridCol, this.gridLineCount);

      // 2. 3D Map Architecture (Floors, Walls, optional Ceilings)
      const mesh = this.mesh;
      const idxType = mesh.useU32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
      const idxBytes = mesh.useU32 ? 4 : 2;
      const isHolo = this.style === 1;

      if (this.cutaway && !isHolo) {
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.BACK);
        gl.frontFace(gl.CCW);
      } else {
        gl.disable(gl.CULL_FACE);
      }

      let clipY = 999.0;
      if (opts.clipMaxZ !== undefined && opts.clipMaxZ !== null) {
        clipY = (opts.clipMaxZ - mesh.center[2]) * mesh.scale;
      }

      gl.useProgram(this.progMesh);
      gl.uniformMatrix4fv(this.uMesh.uVp, false, this.vp);
      gl.uniform1f(this.uMesh.uMinY, mesh.minYGl);
      gl.uniform1f(this.uMesh.uMaxY, mesh.maxYGl);
      gl.uniform3f(this.uMesh.uCamPos, camX, camY, camZ);
      gl.uniform1i(this.uMesh.uStyle, this.style);
      gl.uniform1i(this.uMesh.uPalette, this.palette);
      gl.uniform1f(this.uMesh.uClipY, clipY);
      gl.uniform1f(this.uMesh.uTime, timeSec);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufPos);
      gl.enableVertexAttribArray(this.aMeshPos);
      gl.vertexAttribPointer(this.aMeshPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufIdx);

      if (isHolo) gl.depthMask(false);

      // Bucket 0: Floors & Ramps
      if (mesh.floorTris > 0) {
        gl.uniform1i(this.uMesh.uPart, 0);
        gl.drawElements(gl.TRIANGLES, mesh.floorTris * 3, idxType, 0);
      }
      // Bucket 1: Walls, Towers, Cliffs
      if (mesh.wallTris > 0) {
        gl.uniform1i(this.uMesh.uPart, 1);
        gl.drawElements(gl.TRIANGLES, mesh.wallTris * 3, idxType, mesh.floorTris * 3 * idxBytes);
      }
      // Bucket 2: Ceilings / Roofs (toggleable)
      if (this.showRoofs && mesh.ceilTris > 0) {
        gl.uniform1i(this.uMesh.uPart, 2);
        gl.drawElements(
          gl.TRIANGLES,
          mesh.ceilTris * 3,
          idxType,
          (mesh.floorTris + mesh.wallTris) * 3 * idxBytes
        );
      }

      if (isHolo) gl.depthMask(true);
      gl.disable(gl.CULL_FACE);

      // 3. Optional 3D Bot Navigation Graph (depth-tested against architecture)
      if (opts.showPaths && this.navLineCount > 0) {
        this._drawLines(this.bufNavPos, this.bufNavCol, this.navLineCount);
      }

      return true;
    }

    _drawLines(posBuf, colBuf, count) {
      if (!count) return;
      const gl = this.gl;
      gl.useProgram(this.progLine);
      gl.uniformMatrix4fv(this.uLineVp, false, this.vp);
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.enableVertexAttribArray(this.aLinePos);
      gl.vertexAttribPointer(this.aLinePos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, colBuf);
      gl.enableVertexAttribArray(this.aLineCol);
      gl.vertexAttribPointer(this.aLineCol, 4, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, count);
    }
  }

  window.UTMap3DViewer = UTMap3DViewer;
})();
