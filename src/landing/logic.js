class Component extends DCLogic {
  constructor(p) {
    super(p);
    this.state = { cur: 0, tgt: 0, party: false, partyUser: false, pct: 0, ph: 'idle', dir: 1, ap: 0, pause: 0, mowed: {}, svc: 0, filter: 'todos', lb: -1, need: [], tipo: -1, size: -1, freq: -1, copied: false, gtick: 0, qstep: 0, qdir: 1 };
    this.N = 6;
    this.lock = false;
    this.onWheel = (e) => {
      if (this.state.lb >= 0) return;
      const pnl = this.panelEl();
      if (Math.abs(e.deltaY) < 8) return;
      const down = e.deltaY > 0;
      if (pnl) {
        const atEnd = pnl.scrollTop + pnl.clientHeight >= pnl.scrollHeight - 2;
        const atTop = pnl.scrollTop <= 1;
        if ((down && !atEnd) || (!down && !atTop)) return;
      }
      e.preventDefault();
      this.go(this.state.cur + (down ? 1 : -1));
    };
  }
  reduced() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  panelEl() { return this.root ? this.root.querySelectorAll('.pnl')[this.state.cur] : null; }
  componentDidMount() {
    if (this.root) this.root.addEventListener('wheel', this.onWheel, { passive: false });
    this.initField();
    this.raf = requestAnimationFrame((t) => this.frame(t));
    // galería en celular: cada pocos segundos cambia una de las fotos del mosaico
    this.gint = setInterval(() => {
      const st = this.state;
      if (st.cur !== 3 || st.lb >= 0 || this.reduced() || !this.isPhone() || (typeof document !== 'undefined' && document.hidden)) return;
      this.setState({ gtick: st.gtick + 1 });
    }, 2800);
  }
  isPhone() { try { return window.matchMedia('(max-width: 720px)').matches; } catch (e) { return false; } }
  finish(byUser) {
    if (this.state.party) return;
    this.setState({ party: true, partyUser: !!byUser });
  }
  restartGarden() { this.setState({ party: false }); this.resetField(); }
  // ===== jardín en canvas =====
  initField() {
    const NX = 34, NZ = 22, PER = 4;
    this.F = { NX, NZ, cut: new Uint8Array(NX * NZ), cutN: 0, total: NX * NZ, blades: [], parts: [], t0: performance.now(), mow: { pass: 0, x: -1.15, dir: 1 }, mouse: null, user: false, done: false };
    const rnd = (a, b) => a + Math.random() * (b - a);
    const greens = ['#3F6A1E', '#4D7B24', '#5E8C2B', '#6F9A33', '#83AA3C'];
    for (let cz = 0; cz < NZ; cz++) for (let cx = 0; cx < NX; cx++) for (let i = 0; i < PER; i++) {
      const x = -1 + (cx + Math.random()) / NX * 2, z = (cz + Math.random()) / NZ;
      this.F.blades.push({ x, z, cell: cz * NX + cx, h: 1, th: 1, w: rnd(0.8, 1.4), hv: rnd(0.75, 1.25), c: greens[(Math.random() * greens.length) | 0], ph: rnd(0, 6.28), hi: Math.random() < 0.08 });
    }
    // stepping-stone path
    this.F.stones = [];
    for (let i = 0; i < 9; i++) { const z = 0.05 + i * 0.1; this.F.stones.push({ x: Math.sin(z * 4.2) * 0.32 + 0.05, z, rx: 0.075 + Math.random() * 0.02, rz: 0.03, rot: Math.random() * 0.6 - 0.3, sh: 0.85 + Math.random() * 0.15 }); }
    this.F.stoneCell = new Uint8Array(NX * NZ);
    for (let cz = 0; cz < NZ; cz++) for (let cx = 0; cx < NX; cx++) {
      const x = -1 + (cx + 0.5) / NX * 2, z = (cz + 0.5) / NZ;
      if (this.F.stones.some((st) => ((x - st.x) / (st.rx * 1.05)) ** 2 + ((z - st.z) / (st.rz * 1.3)) ** 2 < 1)) this.F.stoneCell[cz * NX + cx] = 1;
    }
    this.F.stoneN = this.F.stoneCell.reduce((a, b) => a + b, 0);
    // el pasto crece hasta el borde de cada piedra (no se quita la celda completa)
    this.F.blades = this.F.blades.filter((b) => !this.F.stones.some((st) => ((b.x - st.x) / st.rx) ** 2 + ((b.z - st.z) / (st.rz * 1.2)) ** 2 < 1));
    this.F.blades.sort((a, b) => b.z - a.z);
    this.F.sprites = [
      { kind: 'round', x: -0.55, z: 0.9, col: '#C3C564', wild: '#58662A', size: 1.6, p: 0 },
      { kind: 'lance', x: -0.05, z: 0.96, col: '#E39448', wild: '#8F5320', size: 1.75, p: 0 },
      { kind: 'round', x: 0.5, z: 0.88, col: '#8A8B3F', wild: '#4A5225', size: 1.5, p: 0 },
      { kind: 'bush', x: -0.72, z: 0.45, col: '#8A8B3F', wild: '#55682A', size: 1.25, p: 0 },
      { kind: 'bush', x: 0.12, z: 0.3, col: '#C3C564', wild: '#55682A', size: 1.1, p: 0 },
      { kind: 'bush', x: 0.74, z: 0.55, col: '#A3A84F', wild: '#55682A', size: 1.25, p: 0 },
      { kind: 'flowers', x: -0.85, z: 0.82, size: 1, cols: ['#E39448', '#F6ECDD', '#E8C547'], p: 1 },
      { kind: 'flowers', x: 0.82, z: 0.8, size: 1, cols: ['#F6ECDD', '#E39448', '#D96C4A'], p: 1 },
      { kind: 'flowers', x: -0.3, z: 0.86, size: 0.8, cols: ['#E8C547', '#F6ECDD', '#E39448'], p: 1 }
    ];
  }
  resetField() {
    const F = this.F; if (!F) return;
    F.cut.fill(0); F.cutN = 0; F.done = false; F.user = false; F.t0 = performance.now();
    F.mow = { pass: 0, x: -1.15, dir: 1 };
    F.blades.forEach((b) => { b.th = 1; b.h = 0; });
    F.sprites.forEach((s) => { s.p = 0; });
    this.setState({ pct: 0 });
  }
  geom(W, H) {
    const k = 1.05, sF = 1 / (1 + k);
    const nearY = H * 0.84, farY = H * 0.36, hw = W * 0.47, cx = W / 2;
    const S = (z) => 1 / (1 + k * z);
    const Y = (z) => farY + (nearY - farY) * (S(z) - sF) / (1 - sF);
    const X = (x, z) => cx + x * hw * S(z);
    const inv = (px, py) => {
      const t = (py - farY) / (nearY - farY); const s = sF + t * (1 - sF);
      return { z: (1 / s - 1) / k, x: (px - cx) / (hw * s) };
    };
    return { S, Y, X, inv, nearY, farY, hw, cx };
  }
  cutAt(x, z, rx, rz, byUser) {
    const F = this.F; let n = 0;
    const x0 = Math.max(0, Math.floor((x - rx + 1) / 2 * F.NX)), x1 = Math.min(F.NX - 1, Math.floor((x + rx + 1) / 2 * F.NX));
    const z0 = Math.max(0, Math.floor((z - rz) * F.NZ)), z1 = Math.min(F.NZ - 1, Math.floor((z + rz) * F.NZ));
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
      const i = cz * F.NX + cx; if (!F.cut[i]) { F.cut[i] = 1; F.cutN++; n++; }
    }
    if (n) {
      if (byUser) F.user = true;
      F.sprites.forEach((s) => { if (Math.abs(s.x - x) < rx + 0.08 && Math.abs(s.z - z) < rz + 0.08) s.cut = true; });
    }
    return n;
  }
  emit(px, py, s, n) {
    const P = this.F.parts, cols = ['#A6D65E', '#C3C564', '#84BC43', '#D6E58A'];
    for (let i = 0; i < n; i++) P.push({ x: px, y: py, vx: (Math.random() - 0.5) * 3 * s - 1.2 * s, vy: -Math.random() * 3.2 * s - 1, life: 1, r: Math.random() * 6.28, c: cols[(Math.random() * 4) | 0], s });
    if (P.length > 220) P.splice(0, P.length - 220);
  }
  frame(now) {
    this.raf = requestAnimationFrame((t) => this.frame(t));
    const cv = this.cv; if (!cv || this.state.cur !== 0) return;
    const F = this.F, red = this.reduced();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const G = this.geom(W, H), t = now / 1000;
    const grow = red ? 1 : Math.min(1, (now - F.t0) / 1300);
    const ease = 1 - Math.pow(1 - grow, 3);
    const lift = (1 - ease) * 60;
    // automatic mower
    if (!red && grow >= 1 && !F.done && !this.state.party) {
      const m = F.mow, passes = Math.ceil(F.NZ / 2);
      m.x += m.dir * 0.042;
      const mz = 1 - (m.pass + 0.5) / passes;
      const n = this.cutAt(m.x, mz, 0.05, 0.5 / passes + 0.01, false);
      if (n && Math.random() < 0.9) this.emit(G.X(m.x, mz), G.Y(mz) + lift, G.S(mz), 2);
      if ((m.dir > 0 && m.x > 1.12) || (m.dir < 0 && m.x < -1.12)) { m.pass++; m.dir *= -1; if (m.pass >= passes) m.pass = passes - 1; }
      m.z = mz;
    }
    // mouse trimmer
    if (F.mouse && grow >= 1 && !this.state.party) {
      const w = G.inv(F.mouse.x, F.mouse.y);
      if (w.z >= 0 && w.z <= 1 && Math.abs(w.x) <= 1.02) {
        const n = this.cutAt(w.x, w.z, 0.1, 0.08, true);
        if (n) this.emit(F.mouse.x, F.mouse.y, G.S(w.z), 4);
      }
    }
    // shadow
    g.save(); g.globalAlpha = 0.55 * ease; g.fillStyle = 'rgba(0,0,0,.55)'; g.filter = 'blur(18px)';
    g.beginPath(); g.ellipse(G.cx, G.nearY + 40, G.hw * 1.05, 34, 0, 0, Math.PI * 2); g.fill(); g.restore();
    g.save(); g.translate(0, lift); g.globalAlpha = Math.min(1, ease * 1.4);
    // soil front + ground
    const nl = G.X(-1, 0), nr = G.X(1, 0), fl = G.X(-1, 1), fr = G.X(1, 1), ny = G.Y(0), fy = G.Y(1), depth = H * 0.07;
    const sg = g.createLinearGradient(0, ny, 0, ny + depth); sg.addColorStop(0, '#6B4A2B'); sg.addColorStop(0.25, '#5A3D22'); sg.addColorStop(1, '#2E1F12');
    g.fillStyle = sg; g.beginPath(); g.moveTo(nl, ny); g.lineTo(nr, ny); g.lineTo(nr - 6, ny + depth); g.lineTo(nl + 6, ny + depth); g.closePath(); g.fill();
    g.fillStyle = '#4D7B24'; g.fillRect(nl, ny - 1, nr - nl, 5);
    g.fillStyle = '#2F4A17'; g.beginPath(); g.moveTo(fl, fy); g.lineTo(fr, fy); g.lineTo(nr, ny); g.lineTo(nl, ny); g.closePath(); g.fill();
    // ground depth shading
    const gg = g.createLinearGradient(0, fy, 0, ny); gg.addColorStop(0, 'rgba(255,255,220,.05)'); gg.addColorStop(1, 'rgba(0,0,0,.18)');
    g.fillStyle = gg; g.beginPath(); g.moveTo(fl, fy); g.lineTo(fr, fy); g.lineTo(nr, ny); g.lineTo(nl, ny); g.closePath(); g.fill();
    // wooden fence along the back
    const fenceA = Math.max(0, Math.min(1, (ease - 0.35) / 0.4));
    if (fenceA > 0) {
      g.save(); g.globalAlpha *= fenceA;
      const fz = 1.0, fs = G.S(fz), fyy = G.Y(fz), postH = H * 0.07 * fs * (0.4 + 0.6 * fenceA);
      g.fillStyle = '#7A5230'; g.fillRect(G.X(-1, fz), fyy - postH * 0.75, G.X(1, fz) - G.X(-1, fz), postH * 0.09);
      g.fillRect(G.X(-1, fz), fyy - postH * 0.4, G.X(1, fz) - G.X(-1, fz), postH * 0.09);
      for (let k = 0; k <= 12; k++) { const px = G.X(-1 + k / 6, fz); g.fillStyle = k % 2 ? '#6E4219' : '#80552F'; g.fillRect(px - 2.2 * fs - 1, fyy - postH, 4.4 * fs + 2, postH); g.fillStyle = '#9A6A3C'; g.fillRect(px - 2.2 * fs - 1, fyy - postH, 4.4 * fs + 2, 2); }
      g.restore();
    }
    // mowed stripes on the ground
    for (let cz = 0; cz < F.NZ; cz++) {
      const z0 = cz / F.NZ, z1 = (cz + 1) / F.NZ, y0 = G.Y(z1), y1 = G.Y(z0);
      const stripe = Math.floor(cz / 2) % 2;
      for (let cx = 0; cx < F.NX; cx++) {
        if (!F.cut[cz * F.NX + cx]) continue;
        const xa = -1 + cx / F.NX * 2, xb = -1 + (cx + 1) / F.NX * 2;
        g.fillStyle = stripe ? '#86B547' : '#9CC655';
        g.beginPath(); g.moveTo(G.X(xa, z1), y0); g.lineTo(G.X(xb, z1) + 0.6, y0); g.lineTo(G.X(xb, z0) + 0.6, y1 + 0.6); g.lineTo(G.X(xa, z0), y1 + 0.6); g.closePath(); g.fill();
      }
    }
    // stones
    const stoneA = Math.max(0, Math.min(1, (ease - 0.25) / 0.4));
    F.stones.forEach((st) => {
      const ss = G.S(st.z), sx = G.X(st.x, st.z), sy = G.Y(st.z), rx = st.rx * G.hw * ss * stoneA, ry = st.rz * (G.nearY - G.farY) * 1.2 * stoneA + 0.1;
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(sx + 2, sy + 2, rx, ry, st.rot * 0.3, 0, 7); g.fill();
      g.fillStyle = `rgb(${Math.round(196 * st.sh)},${Math.round(186 * st.sh)},${Math.round(164 * st.sh)})`; g.beginPath(); g.ellipse(sx, sy, rx, ry, st.rot * 0.3, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(sx - rx * 0.25, sy - ry * 0.3, rx * 0.5, ry * 0.4, st.rot * 0.3, 0, 7); g.fill();
    });
    // sprites sorted with blades
    const sprites = F.sprites.slice();
    const mz = F.mow.z;
    if (!red && grow >= 1 && !F.done && !this.state.party && mz !== undefined) sprites.push({ kind: 'mower', x: F.mow.x, z: mz, dir: F.mow.dir });
    sprites.sort((a, b) => b.z - a.z);
    let si = 0;
    const baseH = H * 0.04, mx = F.mouse ? F.mouse.x : -9999, my = F.mouse ? F.mouse.y - lift : -9999;
    for (let i = 0; i < F.blades.length; i++) {
      const b = F.blades[i];
      while (si < sprites.length && sprites[si].z > b.z) { this.drawSprite(g, sprites[si], G, H, t, ease); si++; }
      const target = F.cut[b.cell] ? 0.2 : 1;
      const gz = Math.max(0, Math.min(1, ease * 1.8 - (1 - b.z) * 0.8));
      b.h += (target - b.h) * (target < b.h ? 0.35 : 0.04);
      const s = G.S(b.z), sx = G.X(b.x, b.z), sy = G.Y(b.z);
      const hp = baseH * s * b.h * b.hv * gz; if (hp < 0.6) continue;
      let sway = red ? 0 : Math.sin(t * 1.7 + b.x * 3.2 + b.z * 4 + b.ph * 0.3) * hp * 0.22;
      const dx = sx - mx, dy = sy - my, d2 = dx * dx + dy * dy, R = 70 * s + 20;
      if (d2 < R * R) { const d = Math.sqrt(d2) || 1; sway += (dx / d) * (R - d) / R * hp * 0.9; }
      const w = 2 * s * b.w + 0.5;
      g.fillStyle = F.cut[b.cell] ? (b.cell % 3 ? '#B4D46A' : '#9CC655') : b.c;
      if (b.hi && !F.cut[b.cell]) g.fillStyle = '#9FC24E';
      g.beginPath(); g.moveTo(sx - w, sy);
      g.quadraticCurveTo(sx - w * 0.3 + sway * 0.35, sy - hp * 0.55, sx + sway, sy - hp);
      g.quadraticCurveTo(sx + w * 0.3 + sway * 0.35, sy - hp * 0.55, sx + w, sy); g.fill();
    }
    while (si < sprites.length) { this.drawSprite(g, sprites[si], G, H, t, ease); si++; }
    // particles
    for (let i = F.parts.length - 1; i >= 0; i--) {
      const p = F.parts[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.18 * p.s + 0.05; p.life -= 0.025; p.r += 0.3;
      if (p.life <= 0) { F.parts.splice(i, 1); continue; }
      g.save(); g.globalAlpha = Math.min(1, p.life * 1.5); g.translate(p.x, p.y - lift); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-1.5, -3, 3, 6 * p.s + 2); g.restore();
    }
    // warm sunlight
    const sun = g.createRadialGradient(G.cx - G.hw * 0.6, G.farY - H * 0.1, 10, G.cx - G.hw * 0.4, G.farY, G.hw * 1.4);
    sun.addColorStop(0, 'rgba(255,230,160,.16)'); sun.addColorStop(1, 'rgba(255,230,160,0)');
    g.save(); g.beginPath(); g.moveTo(fl, fy); g.lineTo(fr, fy); g.lineTo(nr, ny); g.lineTo(nl, ny); g.closePath(); g.clip(); g.fillStyle = sun; g.fillRect(0, 0, W, H); g.restore();
    // trimmer cursor
    if (F.mouse && !this.state.party) {
      const w = G.inv(F.mouse.x, F.mouse.y);
      if (w.z >= 0 && w.z <= 1 && Math.abs(w.x) <= 1.05) {
        g.save(); g.strokeStyle = 'rgba(246,236,221,.55)'; g.lineWidth = 1.5; g.setLineDash([4, 5]);
        g.beginPath(); g.ellipse(F.mouse.x, F.mouse.y - lift, G.hw * 0.09 * G.S(w.z), G.hw * 0.04 * G.S(w.z), 0, 0, Math.PI * 2); g.stroke(); g.restore();
      }
    }
    g.restore();
    // progress & finish
    const pct = Math.round(F.cutN / F.total * 100);
    if (pct !== this.state.pct && now - (this.lastPct || 0) > 120) { this.lastPct = now; this.setState({ pct }); }
    if (F.cutN >= F.total && !F.done) { F.done = true; this.setState({ pct: 100 }); this.finish(F.user); }
  }
  drawSprite(g, sp, G, H, t, ease) {
    const s = G.S(sp.z), x = G.X(sp.x, sp.z), y = G.Y(sp.z);
    if (sp.kind === 'mower') {
      const u = H * 0.0016 * s * 30, bob = Math.sin(t * 30) * u * 0.04;
      g.save(); g.translate(x, y + bob); if (sp.dir < 0) g.scale(-1, 1);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, 0, u * 0.9, u * 0.22, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#1E1A12'; g.lineWidth = u * 0.08; g.lineCap = 'round'; g.beginPath(); g.moveTo(-u * 0.3, -u * 0.55); g.lineTo(-u * 1.1, -u * 1.35); g.lineTo(-u * 1.35, -u * 1.3); g.stroke();
      g.fillStyle = '#E39448'; g.beginPath(); g.roundRect(-u * 0.8, -u * 0.78, u * 1.5, u * 0.58, u * 0.16); g.fill();
      g.fillStyle = '#F0B46E'; g.fillRect(-u * 0.7, -u * 0.74, u * 1.3, u * 0.1);
      g.fillStyle = '#1E1A12'; g.beginPath(); g.roundRect(-u * 0.35, -u * 0.98, u * 0.6, u * 0.24, u * 0.06); g.fill();
      g.beginPath(); g.arc(-u * 0.5, -u * 0.12, u * 0.2, 0, 7); g.arc(u * 0.45, -u * 0.12, u * 0.2, 0, 7); g.fill();
      g.restore(); return;
    }
    if (sp.kind === 'flowers') {
      const bloom = Math.max(0, Math.min(1, (ease - 0.6) / 0.4)); if (bloom <= 0) return;
      const u = H * 0.0016 * s * 34 * sp.size;
      g.save(); g.translate(x, y);
      for (let k = 0; k < 9; k++) {
        const ox = (((k * 37) % 17) / 17 - 0.5) * u * 2.6, hgt = u * (0.7 + ((k * 13) % 7) / 10) * bloom, sw = Math.sin(t * 2 + k + sp.x * 5) * u * 0.08;
        g.strokeStyle = '#4D7B24'; g.lineWidth = Math.max(1, u * 0.06); g.beginPath(); g.moveTo(ox, 0); g.quadraticCurveTo(ox + sw * 0.5, -hgt * 0.5, ox + sw, -hgt); g.stroke();
        g.fillStyle = sp.cols[k % 3]; g.beginPath(); g.arc(ox + sw, -hgt, u * 0.16 * bloom, 0, 7); g.fill();
        g.fillStyle = '#E8C547'; g.beginPath(); g.arc(ox + sw, -hgt, u * 0.05 * bloom, 0, 7); g.fill();
      }
      g.restore(); return;
    }
    const target = sp.cut ? 1 : 0; sp.p += (target - sp.p) * 0.12;
    const pop = Math.max(0, Math.min(1, (ease - 0.55) / 0.45));
    if (pop <= 0) return;
    const sc = pop < 1 ? (pop * 1.12 - Math.max(0, pop - 0.85) * 0.8) : 1;
    const u = H * 0.0016 * s * sp.size * 34 * sc;
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(0, 0, u * (sp.kind === 'bush' ? 1.3 : 0.8), u * 0.22, 0, 0, Math.PI * 2); g.fill();
    const sway = Math.sin(t * 1.3 + sp.x * 4) * u * 0.05;
    const wildA = 1 - sp.p, cleanA = sp.p;
    if (sp.kind === 'bush') {
      if (wildA > 0.02) { g.globalAlpha = wildA; g.fillStyle = sp.wild;
        [[-0.8, -0.4, 0.55], [0, -0.65, 0.7], [0.8, -0.4, 0.55], [-0.35, -0.9, 0.45], [0.45, -0.95, 0.42]].forEach(([a, b, r]) => { g.beginPath(); g.arc(a * u + sway, b * u, r * u * (1 + 0.15 * wildA), 0, 7); g.fill(); });
        g.strokeStyle = sp.wild; g.lineWidth = u * 0.08; g.lineCap = 'round';
        [[-1.2, -0.6, -1.6, -1.1], [0.1, -1.3, 0.2, -1.9], [1.2, -0.6, 1.7, -1.0], [-0.5, -1.2, -0.8, -1.7]].forEach(([a, b, c2, d]) => { g.beginPath(); g.moveTo(a * u, b * u); g.lineTo(c2 * u + sway, d * u); g.stroke(); }); }
      if (cleanA > 0.02) { g.globalAlpha = cleanA; g.fillStyle = sp.col; g.beginPath(); g.ellipse(0, -u * 0.45, u * 1.15 * (0.7 + 0.3 * cleanA), u * 0.6, 0, Math.PI, 0); g.lineTo(u * 1.15, 0); g.lineTo(-u * 1.15, 0); g.fill();
        g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(-u * 0.35, -u * 0.7, u * 0.35, u * 0.14, -0.3, 0, 7); g.fill(); }
      g.restore(); return;
    }
    // trunk
    g.strokeStyle = '#6E4219'; g.lineWidth = u * 0.12; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(sway * 0.3, -u * 2.2); g.stroke();
    g.lineWidth = u * 0.07; g.beginPath(); g.moveTo(0, -u * 1.2); g.lineTo(-u * 0.4, -u * 1.6); g.moveTo(0, -u * 1.5); g.lineTo(u * 0.35, -u * 1.85); g.stroke();
    if (sp.kind === 'round') {
      if (wildA > 0.02) { g.globalAlpha = wildA; g.fillStyle = sp.wild;
        [[-0.6, -2.4, 0.7], [0.6, -2.5, 0.75], [0, -3.2, 0.8], [-0.4, -1.9, 0.55], [0.5, -1.95, 0.5], [0.1, -2.6, 0.7]].forEach(([a, b, r]) => { g.beginPath(); g.arc(a * u + sway, b * u, r * u * (1 + 0.2 * wildA), 0, 7); g.fill(); }); }
      if (cleanA > 0.02) { g.globalAlpha = cleanA; g.fillStyle = sp.col; g.beginPath(); g.ellipse(sway, -u * 2.65, u * 0.95, u * 1.25, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(sway - u * 0.3, -u * 3.05, u * 0.28, u * 0.42, -0.3, 0, 7); g.fill(); }
    } else {
      if (wildA > 0.02) { g.globalAlpha = wildA; g.fillStyle = sp.wild; g.beginPath(); g.moveTo(sway, -u * 4.4); g.quadraticCurveTo(u * 1.4 + sway, -u * 2.8, 0, -u * 1.2); g.quadraticCurveTo(-u * 1.4 + sway, -u * 2.8, sway, -u * 4.4); g.fill();
        g.strokeStyle = sp.wild; g.lineWidth = u * 0.1; [[0.9, -3], [-0.9, -3.1], [1, -2.2], [-1, -2.3]].forEach(([a, b]) => { g.beginPath(); g.moveTo(0, b * u); g.lineTo(a * 1.4 * u + sway, (b - 0.3) * u); g.stroke(); }); }
      if (cleanA > 0.02) { g.globalAlpha = cleanA; g.fillStyle = sp.col; g.beginPath(); g.moveTo(sway, -u * 4.2); g.quadraticCurveTo(u * 1.05 + sway, -u * 2.8, 0, -u * 1.4); g.quadraticCurveTo(-u * 1.05 + sway, -u * 2.8, sway, -u * 4.2); g.fill();
        g.strokeStyle = '#6E4219'; g.lineWidth = u * 0.06; g.beginPath(); g.moveTo(0, -u * 1.5); g.lineTo(sway * 0.8, -u * 3.9);
        [-2.2, -2.8, -3.3].forEach((b) => { g.moveTo(sway * 0.5, b * u); g.lineTo(-u * 0.4 + sway * 0.5, (b + 0.4) * u); g.moveTo(sway * 0.5, b * u); g.lineTo(u * 0.4 + sway * 0.5, (b + 0.4) * u); }); g.stroke(); }
    }
    g.restore();
  }
  componentWillUnmount() { if (this.root) this.root.removeEventListener('wheel', this.onWheel); clearTimeout(this.t1); clearTimeout(this.t2); clearTimeout(this.t3); clearTimeout(this.qt); clearInterval(this.gint); cancelAnimationFrame(this.raf); }
  go(i) {
    if (this.lock || i < 0 || i >= this.N || i === this.state.cur) return;
    const dir = i > this.state.cur ? 1 : -1;
    const swap = () => {
      this.setState({ cur: i, lb: -1, party: false }); if (i === 0) this.resetField();
      const els = this.root ? this.root.querySelectorAll('.pnl') : [];
      if (els[i]) els[i].scrollTop = 0;
    };
    if (this.reduced()) { swap(); return; }
    this.lock = true;
    this.setState({ ph: 'cover', dir, tgt: i });
    this.t1 = setTimeout(() => { swap(); this.setState({ ph: 'reveal' }); }, 570);
    this.t2 = setTimeout(() => { this.setState({ ph: 'idle' }); this.lock = false; }, 1320);
  }
  renderVals() {
    const st = this.state;
    // contenido editable (src/data/content.json, lo inyecta index.astro en window.__BUCHU__)
    const D = window.__BUCHU__ || { photos: [], services: [], steps: [], whatsapp: '' };
    const SIZE = { normal: '', ancha: 'w2', alta: 'h2', grande: 'w2 h2' };
    const P = D.photos.map((p) => ({ src: p.src, alt: p.alt, tags: p.tags || [], cls: SIZE[p.size] || '' }));

    // escenas
    const names = ['Inicio', 'Servicios', 'Cómo trabajamos', 'Trabajos', 'Cotiza', 'Contacto'];
    const light = [false, true, true, false, true, false];
    const isLight = light[st.cur];
    const sv = {};
    for (let i = 0; i < this.N; i++) { sv['p' + i] = i === st.cur ? 'on' : ''; sv['h' + i] = i !== st.cur; }
    const fg = isLight ? '#262A1A' : '#F6ECDD';
    const accent = isLight ? '#6B6C2E' : '#C9CB6A';
    const navItems = [[1, 'Servicios'], [2, 'Cómo trabajamos'], [3, 'Trabajos']].map(([i, label]) => ({
      label, go: () => this.go(i), weight: i === st.cur ? 600 : 400,
      color: i === st.cur ? accent : (isLight ? '#463F30' : '#DCD6C0')
    }));
    const dots = names.map((label, i) => {
      const on = i === st.cur;
      return { label, cur: on ? 'step' : 'false', go: () => this.go(i), ring: accent, bg: on ? accent : 'transparent', sc: on ? 1.5 : 1 };
    });
    const rots = [0, 90, 180, 270];
    const crot = (rots[(st.tgt || 0) % 4] + (st.dir < 0 ? 180 : 0)) % 360;
    const side = crot === 90 || crot === 270;
    const cw = side ? '100vh' : '100%', chh = side ? '100vw' : '100%';
    const cy = st.ph === 'cover' ? '-30.8%' : st.ph === 'reveal' ? '-100%' : '38.5%';
    const ct = st.ph === 'idle' ? 'none' : st.ph === 'cover' ? 'transform .55s cubic-bezier(.7,0,.3,1)' : 'transform .7s cubic-bezier(.5,0,.2,1)';

    const isTouch = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(hover: none)').matches;
    // servicios
    const S = D.services.map((v) => ({ name: v.name, src: v.src, text: v.text, items: v.points || [] }));
    const svcs = S.map((s, i) => {
      const on = i === st.svc;
      return { ...s, itemsTxt: s.items.join(' · '), num: '0' + (i + 1), on, rot: on ? 45 : 0, rows: on ? '1fr' : '0fr', pick: () => this.setState({ svc: i }) };
    });
    const waMsg = (txt) => 'https://wa.me/' + D.whatsapp + '?text=' + encodeURIComponent(txt);
    const svcCards = S.map((s) => ({ name: s.name, src: s.src, text: s.text,
      wa: waMsg('Hola, ¿cómo están? Quiero cotizar ' + s.name.toLowerCase() + '. ¿Me podrían dar un valor y decirme qué días tienen disponibles? ¡Gracias!'),
      waLabel: 'Cotizar ' + s.name + ' por WhatsApp' }));
    const svcImgs = S.map((s, i) => ({ src: s.src, alt: s.name, op: i === st.svc ? 1 : 0 }));

    // galería
    const F = [['todos', 'Todos'], ['costa', 'Costa'], ['campo', 'Campo'], ['casas', 'Casas']];
    const vis = P.map((p, i) => i).filter((i) => st.filter === 'todos' || P[i].tags.includes(st.filter));
    const filters = F.map(([id, label]) => {
      const on = id === st.filter;
      const n = id === 'todos' ? P.length : P.filter((p) => p.tags.includes(id)).length;
      return { label, count: String(n), on, fg: on ? '#F6ECDD' : '#BDB89C', pick: () => this.setState({ filter: id, lb: -1 }) };
    });
    let shown = 0;
    const photos = P.map((p, i) => {
      const on = vis.includes(i);
      const j = vis.indexOf(i);
      const d = on ? (shown++) * 45 : 0;
      return { ...p, off: !on, op: on ? 1 : 0.18, sc: on ? 1 : 0.94, gs: on ? 0 : 1, cur: on ? 'zoom-in' : 'default', delay: d + 'ms', open: () => { if (on) this.setState({ lb: j }); } };
    });
    const fi = F.findIndex(([id]) => id === st.filter);
    const lbOpen = st.lb >= 0 && st.lb < vis.length;
    const lb = lbOpen ? P[vis[st.lb]] : (P[0] || { alt: '' });
    // galería en celular: mosaico de hasta 5 fotos que cambian de a una, sin scroll
    const nS = Math.min(5, vis.length);
    const galSlots = [];
    for (let k = 0; k < nS; k++) {
      const cand = vis.map((i, j) => j).filter((j) => j % nS === k);
      const c = st.gtick > k ? Math.floor((st.gtick - k - 1) / nS) + 1 : 0;
      const shownJ = cand[c % cand.length];
      galSlots.push({
        cls: 's' + k, alt: P[vis[shownJ]].alt,
        imgs: cand.map((j) => ({ src: P[vis[j]].src, op: j === shownJ ? 1 : 0 })),
        open: () => this.setState({ lb: shownJ })
      });
    }
    const galCls = 'g' + nS;
    const lbImgs = vis.map((i, j) => ({ src: P[i].src, alt: P[i].alt, op: j === st.lb ? 1 : 0, sc: j === st.lb ? 1 : 0.97 }));

    // cotizador
    const Qs = [
      { key: 'need', multi: true, label: '¿Qué necesitas? (puedes elegir varios)', opts: ['Corte de pasto', 'Poda de árboles', 'Desmalezado', 'Orillado', 'Mantención'] },
      { key: 'tipo', label: '¿Dónde es?', opts: ['Casa', 'Parcela', 'Casa de playa', 'Condominio'] },
      { key: 'size', label: '¿Qué tamaño tiene?', opts: ['Patio chico', 'Jardín mediano', 'Terreno grande'] },
      { key: 'freq', label: '¿Cada cuánto?', opts: ['Una vez', 'Cada 15 días', 'Una vez al mes'] }
    ];
    const questions = Qs.map((q, qi) => ({
      n: '0' + (qi + 1), label: q.label, cls: qi === st.qstep ? (st.qdir < 0 ? 'cur back' : 'cur') : '',
      opts: q.opts.map((label, i) => {
        const on = q.multi ? st.need.includes(i) : st[q.key] === i;
        const pick = q.multi
          ? () => this.setState({ need: on ? st.need.filter((x) => x !== i) : st.need.concat(i).sort() })
          : () => this.setState({ [q.key]: on ? -1 : i });
        return { label, on, bg: on ? '#262A1A' : '#FFFFFF', fg: on ? '#F6ECDD' : '#262A1A', ring: on ? '#262A1A' : '#DCCDB4', pick };
      })
    }));
    const done = (st.need.length ? 1 : 0) + ['tipo', 'size', 'freq'].filter((k) => st[k] >= 0).length;
    const needTxt = ['un corte de pasto', 'podar unos árboles', 'desmalezar', 'orillar los bordes', 'la mantención del jardín'];
    const joinEs = (a) => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1];
    const parts = [];
    parts.push('Hola, ¿cómo están?');
    const what = st.need.length ? 'Les escribo porque necesito ' + joinEs(st.need.map((i) => needTxt[i])) : 'Les escribo para cotizar un trabajo de jardinería';
    const where = ['en mi casa', 'en mi parcela', 'en mi casa de playa', 'en el condominio donde vivo'][st.tipo];
    parts.push(what + (where ? ' ' + where : '') + '.');
    const size = ['Es un patio chico', 'Es un jardín de tamaño mediano', 'Es un terreno grande'][st.size];
    if (size) parts.push(size + '.');
    const freq = ['Sería por una vez, para dejarlo listo', 'Me interesa que vengan cada 15 días', 'Me interesa que vengan una vez al mes'][st.freq];
    if (freq) parts.push(freq + '.');
    parts.push('¿Me podrían dar un valor y decirme qué días tienen disponibles? ¡Gracias!');
    const quote = parts.join(' ');
    const UI = D.ui || { next: 'Siguiente', skip: 'Omitir', showMessage: 'Ver mensaje', of: 'de', question: 'Pregunta' };
    const answered = (qi) => qi === 0 ? st.need.length > 0 : st[Qs[qi].key] >= 0;
    const qGo = (n) => { this.setState({ qstep: Math.max(0, Math.min(Qs.length, n)), qdir: n < st.qstep ? -1 : 1 }); };


    return {
      ...sv,
      rootRef: (el) => { this.root = el; },
      themeCls: isLight ? 'light' : '',
      rootBg: isLight ? '#F6ECDD' : '#262A1A',
      fg, accent, muted: isLight ? '#6E6550' : '#B7B394',
      ctaBg: '#E39448', ctaFg: '#1E1A12',
      navItems, dots, counter: '0' + (st.cur + 1) + ' / 0' + this.N + '  ·  ' + names[st.cur],
      cw, chh, crot, cy, ct,
      next: () => this.go(st.cur + 1),
      goHome: () => this.go(0), goWorks: () => this.go(3), goQuote: () => this.go(4),
      onKey: (e) => {
        const tag = (e.target && e.target.tagName) || '';
        if (['ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A')) {
          const pnl = this.panelEl();
          if (pnl && pnl.scrollTop + pnl.clientHeight < pnl.scrollHeight - 2) return;
          e.preventDefault(); this.go(st.cur + 1);
        } else if (['ArrowUp', 'PageUp'].includes(e.key)) {
          const pnl = this.panelEl();
          if (pnl && pnl.scrollTop > 1) return;
          e.preventDefault(); this.go(st.cur - 1);
        } else if (e.key === 'Escape' && st.lb >= 0) { this.setState({ lb: -1 }); }
      },
      onTouchStart: (e) => { this.ty = e.touches[0].clientY; this.tx = e.touches[0].clientX; },
      onTouchEnd: (e) => {
        if (this.ty == null) return;
        const dy = this.ty - e.changedTouches[0].clientY, dx = this.tx - e.changedTouches[0].clientX;
        this.ty = null;
        // en la galería ampliada, deslizar a los lados cambia de foto
        if (st.lb >= 0) {
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && vis.length) this.setState({ lb: (st.lb + (dx > 0 ? 1 : -1) + vis.length) % vis.length });
          return;
        }
        if (Math.abs(dy) < 60 || Math.abs(dx) > Math.abs(dy)) return;
        const pnl = this.panelEl();
        if (pnl) {
          const atEnd = pnl.scrollTop + pnl.clientHeight >= pnl.scrollHeight - 2, atTop = pnl.scrollTop <= 1;
          if ((dy > 0 && !atEnd) || (dy < 0 && !atTop)) return;
        }
        this.go(st.cur + (dy > 0 ? 1 : -1));
      },
      hint: isTouch ? 'Toca el pasto para cortar' : 'Pasa el mouse para cortar el pasto',
      cvRef: (el) => { this.cv = el; },
      restart: () => this.restartGarden(),
      cvMove: (e) => { const r = e.currentTarget.getBoundingClientRect(); if (this.F) this.F.mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; },
      cvLeave: () => { if (this.F) this.F.mouse = null; },
      party: st.party, pct: st.pct, partySub: st.partyUser ? 'Lo hiciste tú. La próxima vez, déjanoslo a nosotros.' : 'Así queda tu jardín con Buchu.',
      svcs, svcImgs, svcCards, waGeneral: waMsg('Hola, ¿cómo están? Les escribo para cotizar un trabajo de jardinería.'), svcCaption: S[st.svc] ? S[st.svc].name : '',
      steps: D.steps.map((x, i) => ({ n: (i < 9 ? '0' : '') + (i + 1), title: x.title, text: x.text, d: 'd' + Math.min(i + 2, 5) })),
      filters, photos, indLeft: (fi * 25) + '%', lbOpen, lb, lbImgs, lbPos: (st.lb + 1) + ' / ' + vis.length,
      lbClose: () => this.setState({ lb: -1 }),
      lbPrev: () => this.setState({ lb: (st.lb - 1 + vis.length) % vis.length }),
      lbNext: () => this.setState({ lb: (st.lb + 1) % vis.length }),
      waHref: 'https://wa.me/' + D.whatsapp + '?text=' + encodeURIComponent(quote), questions, progress: Math.round((done / 4) * 100) + '%', quote,
      galSlots, galCls,
      qWrapCls: st.qstep >= Qs.length ? 'q-done' : '',
      qPos: UI.question + ' ' + Math.min(st.qstep + 1, Qs.length) + ' ' + UI.of + ' ' + Qs.length,
      qNextLabel: st.qstep >= Qs.length - 1 ? UI.showMessage : (answered(st.qstep) ? UI.next : UI.skip),
      qNextCls: answered(Math.min(st.qstep, Qs.length - 1)) || st.qstep >= Qs.length - 1 ? 'on' : '',
      qSegs: Qs.map((q, i) => ({ cls: i < st.qstep ? 'done' : i === st.qstep ? 'cur' : '', label: (i + 1) + ' ' + UI.of + ' ' + Qs.length })),
      qBackOff: st.qstep <= 0,
      qBack: () => qGo(st.qstep - 1), qNext: () => qGo(st.qstep + 1), qEdit: () => qGo(0)
    };
  }
}
