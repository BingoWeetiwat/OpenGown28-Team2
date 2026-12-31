'use strict';
/* Open Gown 28 · Team 2 flipbook. Pages are untouched renders of the PDF; everything here is the platform around them. */
const N = 15, SONG = 'eitDnP0_83k', SONG_AT = 44.6, // "On a magic carpet ride", the swell just before the hook
  WISH = '-2L2nfZh4Ro', WISH_AT = 8.9; // 21st Century Orchestra: the full orchestra lands on the castle reveal (film 2.35 s)
const TITLES = ['Policy', 'ระยะที่ 1', 'ระยะที่ 2', 'ระยะที่ 3', 'ระยะที่ 4', 'ระยะที่ 5', 'ระยะที่ 6', 'Keywords', 'ผู้สมัครคนที่ I', 'ผู้สมัครคนที่ II', 'เหตุผลในการสมัคร', 'Q1', 'Q1 (ต่อ)', 'Q2', 'Q2 (ต่อ)'];
const $ = s => document.querySelector(s), B = document.body;
const pad = n => String(n).padStart(2, '0');
const url = (f, hi) => f === 'cover' ? 'img/front.webp' : f === 'back' ? 'img/back.webp' : f === 'end' ? 'img/end.webp' : `pages/${pad(f)}-${hi ? 'h' : 'm'}.webp`;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
let VW = innerWidth, VH = innerHeight;
const shape = innerWidth / innerHeight < 1 ? 'port' : 'land';
$('#bg').style.backgroundImage = `url(img/bg-${shape}.webp)`;
$('#gate').style.backgroundImage = `url(img/first-${shape}.webp)`;
const film = $('#film'); film.src = `video/intro-${shape}.mp4?v=1`; film.poster = `img/first-${shape}.webp`;

/* ───────── sound effects ───────── */
const Sfx = (() => {
  let ctx, out, on = true; const raw = {}, buf = {};
  for (const n of ['intro', 'introfx', 'flip1', 'flip2', 'flip3', 'cover', 'spark', 'tick']) raw[n] = fetch(`audio/${n}.mp3`).then(r => r.arrayBuffer()).catch(() => null);
  const load = n => buf[n] ||= raw[n].then(a => a && new Promise((ok, no) => ctx.decodeAudioData(a, ok, no))).catch(() => null);
  return {
    wake() {
      if (ctx) return ctx.resume();
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
      ctx = new C(); out = ctx.createGain(); out.gain.value = on ? 1 : 0; out.connect(ctx.destination); ctx.resume();
      for (const n in raw) load(n);
    },
    async play(n, g = .5, at = 0, pan = 0) {
      if (!ctx) return; const t0 = performance.now(), b = await load(n); if (!b) return;
      const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = b; v.gain.value = g; s.connect(v);
      if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; v.connect(p); p.connect(out); } else v.connect(out);
      s.start(0, Math.max(0, at + (at || n.startsWith('intro') ? (performance.now() - t0) / 1000 : 0)));
      return { stop(d = .5) { const t = ctx.currentTime; v.gain.setValueAtTime(v.gain.value, t); v.gain.linearRampToValueAtTime(0, t + d); s.stop(t + d + .05); } };
    },
    get on() { return on; },
    toggle() { on = !on; if (out) out.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .04); return on; }
  };
})();

/* ───────── the song, through YouTube's official player ───────── */
const Tune = (() => {
  let p, ready = false, cur = null, muted = false, vol = 78, tgt = 78, rate = 1.6, state = -1, dead = false, noWish = false, held = false; const box = $('#tune'), btn = $('#bMusic');
  window.onYouTubeIframeAPIReady = () => {
    p = new YT.Player('yt', {
      videoId: WISH, width: '100%', height: '100%', playerVars: { playsinline: 1, controls: 1, rel: 0, start: Math.floor(WISH_AT), iv_load_policy: 3, origin: location.origin },
      events: {
        onReady() { ready = true; p.getIframe().title = 'เพลงประกอบ — YouTube'; if (cur) load(); },
        onStateChange(e) { state = e.data; if (state === 1) { box.classList.remove('ask'); setBig(false, true); } if (state === 0 && cur === SONG) { p.seekTo(0); p.playVideo(); } paint(); },
        onError() { if (cur !== SONG) { noWish = true; return; } dead = true; box.classList.add('gone'); btn.disabled = true; btn.style.opacity = .35; }
      }
    });
  };
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true; s.onerror = () => { dead = true; box.classList.add('gone'); }; document.head.append(s);
  const load = () => { try { state = -1; mark = [0, 0]; muted ? p.mute() : p.unMute(); p.setVolume(vol); p.loadVideoById({ videoId: cur, startSeconds: cur === SONG ? SONG_AT : WISH_AT - .3 }); } catch {} };
  const live = () => state === 1 || state === 3;
  const paint = () => btn.setAttribute('aria-pressed', String(!muted && live()));
  let auto = false; const setBig = (b, onlyAuto) => { if (onlyAuto && !auto) return; auto = false; box.classList.toggle('big', b); };
  setInterval(() => { if (Math.abs(vol - tgt) > .5) { vol += Math.sign(tgt - vol) * Math.min(rate, Math.abs(tgt - vol)); if (ready && !muted) p.setVolume(vol); } }, 60);
  $('#tuneBig').onclick = () => setBig(!box.classList.contains('big'));
  // the player reports its position a few times a second; run a clock between reports
  let mark = [0, 0]; const now = () => { if (!ready || state !== 1) return 0; const t = p.getCurrentTime() || 0; if (t !== mark[0]) mark = [t, performance.now()]; return t ? t + Math.min(.6, (performance.now() - mark[1]) / 1000) : 0; };
  const use = id => { if (cur === id || dead) return; cur = id; if (ready) load(); };
  return {
    wish() { vol = tgt = 64; use(WISH); },
    // seconds into the opening according to the orchestra, or null when it is not playing
    beat() { if (cur !== WISH || noWish) return null; const t = now(); return t > WISH_AT - 1.5 && t < 31 ? t - WISH_AT : null; },
    // slow connection: hold the orchestra on its first beat until the film has loaded
    hold() { if (cur !== WISH || !ready || held) return; held = true; p.pauseVideo(); },
    resume() { if (!held) return; held = false; mark = [0, 0]; p.seekTo(WISH_AT - .25, true); p.playVideo(); },
    get noWish() { return dead || noWish; },
    fade() { if (cur === WISH) { rate = 9; tgt = 0; } },
    song() { if (cur === SONG) return; vol = 74; tgt = 92; rate = 1.6; use(SONG); },
    hush() { if (cur === WISH && ready) try { p.stopVideo(); } catch {} },
    // some phones refuse to start a YouTube video by script: point the reader to its own play button
    check() { if (!dead && cur && !live() && !muted) { box.classList.add('ask'); box.classList.add('big'); auto = true; } },
    toggle() {
      if (!ready || dead) return;
      if (!live()) { muted = false; p.unMute(); p.setVolume(vol); p.playVideo(); setTimeout(() => this.check(), 1800); }
      else if (muted) { muted = false; p.unMute(); p.setVolume(vol); } else { muted = true; p.mute(); }
      paint();
    },
    get info() { return { ready, state, muted, dead, noWish, vol, cur, t: ready && p.getCurrentTime ? p.getCurrentTime() : 0 }; }
  };
})();

/* ───────── sparkle canvases ───────── */
const Fx = (() => {
  const mk = id => { const c = $(id); return { c, x: c.getContext('2d') }; }, bk = mk('#back'), fr = mk('#front'); let D = 1;
  const size = () => { D = Math.min(devicePixelRatio || 1, 1.5); for (const l of [bk, fr]) { l.c.width = VW * D; l.c.height = VH * D; } };
  const sprite = (r, g, b, glint) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); let G = x.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, `rgba(255,252,240,1)`); G.addColorStop(.14, `rgba(${r},${g},${b},.85)`); G.addColorStop(.42, `rgba(${r},${g},${b},.18)`); G.addColorStop(1, `rgba(${r},${g},${b},0)`); x.fillStyle = G;
    if (glint) { x.globalAlpha = .55; x.fillRect(0, 0, 64, 64); x.globalAlpha = 1; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? 2.6 : 32; x.lineTo(32 + Math.cos(a) * q, 32 + Math.sin(a) * q); } x.fill(); } else x.fillRect(0, 0, 64, 64); return c; };
  const S = [sprite(255, 190, 92), sprite(255, 226, 170, 1), sprite(206, 160, 255), sprite(150, 196, 255, 1), sprite(255, 150, 190)];
  const P = [], R = Math.random; let last = 0;
  const add = (o, l = fr) => { if (P.length < 900) P.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 40, r: 5, t: 0, life: 1, s: 0, tw: 6 + R() * 12, ph: R() * 6, drag: 1.2, l }, o)); };
  const stars = Array.from({ length: 70 }, () => ({ x: R(), y: R() * .62, r: 1.4 + R() * 3.4, ph: R() * 6, f: .5 + R() * 1.6, s: R() < .2 ? 3 : R() < .5 ? 1 : 0 }));
  const petal = (() => { const c = document.createElement('canvas'); c.width = c.height = 40; const x = c.getContext('2d'); const g = x.createLinearGradient(6, 6, 34, 34); g.addColorStop(0, '#e3c2ff'); g.addColorStop(1, '#8d4fc4'); x.fillStyle = g; x.beginPath(); x.moveTo(20, 3); x.bezierCurveTo(37, 10, 33, 31, 20, 37); x.bezierCurveTo(9, 29, 5, 11, 20, 3); x.fill(); return c; })();
  const petals = Array.from({ length: 13 }, (_, i) => ({ x: R(), y: R(), v: .022 + R() * .03, a: R() * 6, w: .5 + R(), r: 7 + R() * 9, front: i % 4 === 0 }));
  const carpet = new Image(); carpet.src = 'img/carpet.webp'; let ride = null, nextRide = 9, nextStar = 4;
  function burst(x, y, n = 60, pow = 260, l = fr, cols = [0, 0, 1, 2]) { for (let i = 0; i < n; i++) { const a = R() * 6.283, v = pow * (.25 + .75 * Math.sqrt(R())); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 90, life: .7 + R() * .9, r: 3 + R() * 7, s: cols[R() * cols.length | 0], drag: 2.4 }, l); } }
  function rocket(x, y) { const y0 = VH + 10, n = 26; for (let i = 0; i < n; i++) setTimeout(() => add({ x: x + Math.sin(i * .5) * 3, y: lerp(y0, y, 1 - (1 - i / n) ** 2), vy: 30, life: .5, r: 5, s: 0, g: 30 }, bk), i * 20); setTimeout(() => burst(x, y, 95, 300, bk, [[0, 1], [2, 1], [4, 1], [3, 1]][R() * 4 | 0]), n * 20); }
  function frame(ms) {
    const t = ms / 1000, dt = Math.min(.05, t - last); last = t;
    for (const l of [bk, fr]) { l.x.setTransform(D, 0, 0, D, 0, 0); l.x.clearRect(0, 0, VW, VH); }
    const reading = !B.classList.contains('film') && !B.classList.contains('gate');
    if (reading) {
      bk.x.globalCompositeOperation = 'lighter';
      for (const s of stars) { const a = .15 + .85 * Math.max(0, Math.sin(t * s.f + s.ph)) ** 2, r = s.r * (1.4 + a) * 2; bk.x.globalAlpha = a * .8; bk.x.drawImage(S[s.s], s.x * VW - r, s.y * VH - r, r * 2, r * 2); }
      if (!calm) {
        if ((nextStar -= dt) < 0) { nextStar = 6 + R() * 9; const x = VW * (.1 + R() * .5), y = VH * (.05 + R() * .2), v = VW * .75; for (let i = 0; i < 34; i++) setTimeout(() => add({ x: x + v * i * .012, y: y + v * .32 * i * .012, vx: 20, vy: 8, life: .55, r: 7 - i * .04, s: i > 31 ? 1 : 0, g: 10 }, bk), i * 13); }
        if ((nextRide -= dt) < 0 && !ride && carpet.complete) { nextRide = 26 + R() * 14; const d = R() < .5 ? 1 : -1; ride = { t: 0, d, y: VH * (.2 + R() * .35), T: 11 }; }
        if (ride) { ride.t += dt; const u = ride.t / ride.T, w = Math.min(150, VW * .2), x = ride.d < 0 ? lerp(VW + w, -w, u) : lerp(-w, VW + w, u), y = ride.y + Math.sin(u * 9) * VH * .05; bk.x.save(); bk.x.globalCompositeOperation = 'source-over'; bk.x.globalAlpha = .95; bk.x.translate(x, y); bk.x.scale(-ride.d, 1); bk.x.rotate(Math.cos(u * 9) * .12); bk.x.drawImage(carpet, -w / 2, -w * .29, w, w * .58); bk.x.restore(); if (R() < .6) add({ x: x - ride.d * w * .4, y: y + (R() - .4) * w * .3, vx: -ride.d * 16, vy: 8, g: 16, life: 1 + R(), r: 3 + R() * 4, s: R() < .2 ? 1 : 0 }, bk); if (u >= 1) ride = null; }
        for (const q of petals) { q.y += q.v * dt; q.x += Math.sin(t * q.w + q.a) * .012 * dt; if (q.y > 1.05) { q.y = -.05; q.x = R(); } const c = q.front ? fr.x : bk.x; c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = q.front ? .8 : .7; c.translate(q.x * VW + Math.sin(t * q.w + q.a) * 30, q.y * VH); c.rotate(t * q.w * .6 + q.a); c.scale(1, .45 + .5 * Math.abs(Math.sin(t * q.w * 1.3 + q.a))); c.drawImage(petal, -q.r, -q.r, q.r * 2, q.r * 2); c.restore(); }
      }
    }
    fr.x.globalCompositeOperation = bk.x.globalCompositeOperation = 'lighter';
    for (let i = P.length; i--;) { const p = P[i]; p.t += dt; if (p.t >= p.life) { P[i] = P[P.length - 1]; P.pop(); continue; } const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const u = p.t / p.life, a = (1 - u) ** 1.3 * (.45 + .55 * Math.max(0, Math.sin(p.t * p.tw + p.ph))), r = p.r * (p.s % 2 ? 2.4 : 1.5); const c = p.l.x; c.globalAlpha = a; c.drawImage(S[p.s], p.x - r, p.y - r, r * 2, r * 2); }
    fr.x.globalAlpha = bk.x.globalAlpha = 1;
  }
  return { size, frame, add, burst, rocket };
})();

/* ───────── page-turn renderer (WebGL): a real sheet rolling over a cylinder ───────── */
const Sheet = (() => {
  const c = $('#gl'); const gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'high-performance' }); if (!gl) return null;
  let D = 1, lost = false; c.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  const GX = 72, GY = 28;
  const V = `attribute vec2 a;uniform vec2 V,O,S,N,Cn;uniform float side,sc,R,hard,ang,sh;varying vec2 q;varying float ph,zz;varying float ss;
const float PI=3.14159265,D=2300.;
void main(){vec2 p=vec2(a.x*S.x,(a.y-.5)*S.y);q=a;vec3 P;
 if(hard>.5){P=vec3(p.x*cos(ang),p.y,p.x*sin(ang));ph=ang;ss=0.;}
 else{float s=dot(p-Cn,N)+sc;ss=s;float r=max(R,.01);float f=clamp(s/r,0.,PI);ph=f;float along=s<0.?s:(s<PI*r?r*sin(s/r):-(s-PI*r));float z=s<0.?0.:(s<PI*r?r*(1.-cos(s/r)):2.*r);P=vec3(p+N*(along-s),z);}
 P.x*=side;zz=P.z;if(sh>0.){P.xy+=vec2(-side*P.z*.10,P.z*.16)*sh+vec2(0.,1.5)*sh;P.z=.5;}
 vec2 w=P.xy+O;vec2 cc=V*.5;float k=(D-P.z)/D;vec2 n=((w-cc)/cc)*vec2(1.,-1.);gl_Position=vec4(n,-(P.z)/1200.*k,k);}`;
  const F = `precision highp float;uniform sampler2D A,Bk;uniform float side,sh,hard,paper,glow,al;uniform vec2 S;varying vec2 q;varying float ph,zz,ss;
void main(){if(sh>0.){float e=smoothstep(0.,30.,zz);gl_FragColor=vec4(0.,0.,0.,al*e);return;}
 bool front=ph<1.5707963;float u=side>0.?q.x:1.-q.x;vec3 c;
 if(front)c=texture2D(A,vec2(u,q.y)).rgb;else{c=texture2D(Bk,vec2(1.-u,q.y)).rgb;if(paper>.5){vec3 g=texture2D(A,vec2(u,q.y)).rgb;c=mix(vec3(.955,.925,.89),g,.10);}}
 float cs=cos(ph);float L=hard>.5?(.66+.34*abs(cs)):(front?mix(.60,1.,pow(max(cs,0.),.55)):mix(.52,1.,pow(max(-cs,0.),.6)));
 float sp=hard>.5?0.:exp(-pow((ph-.62)/.26,2.))*.16+exp(-pow((ph-2.25)/.34,2.))*.13;
 c=c*L+vec3(1.,.88,.62)*sp;
 float gut=q.x*S.x;c*=1.-.42*exp(-gut/(S.x*.028))*(hard>.5?.4:1.);
 float ed=smoothstep(S.x*.010,0.,(1.-q.x)*S.x);c+=vec3(1.,.72,.30)*ed*glow*(.55);
 gl_FragColor=vec4(c,1.);}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, V)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, F)); gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P); gl.useProgram(P);
  const u = new Proxy({}, { get: (o, k) => o[k] ??= gl.getUniformLocation(P, k) });
  const g = [], ix = []; for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) g.push(i / GX, j / GY); for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const a = j * (GX + 1) + i; ix.push(a, a + 1, a + GX + 1, a + 1, a + GX + 2, a + GX + 1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  gl.clearColor(0, 0, 0, 0); const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const T = new Map(), wait = new Map();
  const load = f => { if (T.has(f)) return Promise.resolve(T.get(f)); if (wait.has(f)) return wait.get(f); const pr = new Promise((ok, no) => { const i = new Image(); i.onload = async () => { try { await i.decode?.(); } catch {} const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); T.set(f, t); wait.delete(f); ok(t); }; i.onerror = () => { wait.delete(f); no(); }; i.src = url(f); }); wait.set(f, pr); return pr; };
  return {
    load, has: f => T.has(f), get lost() { return lost; },
    keep(set) { for (const [f, t] of T) if (!set.has(f)) { gl.deleteTexture(t); T.delete(f); } },
    size() { D = Math.min(devicePixelRatio || 1, 2); c.width = VW * D; c.height = VH * D; gl.viewport(0, 0, c.width, c.height); },
    clear() { gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); },
    draw(s) { // s: ox,oy,w,h,side,front,back,paper,hard,ang | n,c,sc,R | clip
      this.clear(); gl.uniform2f(u.V, VW, VH); gl.uniform2f(u.O, s.ox, s.oy); gl.uniform2f(u.S, s.w, s.h); gl.uniform1f(u.side, s.side); gl.uniform1f(u.hard, s.hard ? 1 : 0); gl.uniform1f(u.ang, s.ang || 0); gl.uniform1f(u.paper, s.paper ? 1 : 0); gl.uniform1f(u.glow, s.glow ?? 1);
      if (!s.hard) { gl.uniform2f(u.N, ...s.n); gl.uniform2f(u.Cn, ...s.c); gl.uniform1f(u.sc, s.sc); gl.uniform1f(u.R, s.R); }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.get(s.front)); gl.uniform1i(u.A, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.get(s.back) || T.get(s.front)); gl.uniform1i(u.Bk, 1); gl.activeTexture(gl.TEXTURE0);
      const go = () => gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0);
      // soft contact shadow on the pages below
      gl.enable(gl.SCISSOR_TEST); const k = s.clip; gl.scissor(k[0] * D, (VH - k[3]) * D, (k[2] - k[0]) * D, (k[3] - k[1]) * D); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const m = s.hard ? 22 : 9; gl.uniform1f(u.al, .5 / m); for (let i = 1; i <= m; i++) { gl.uniform1f(u.sh, .3 + 2.1 * i / m); go(); } gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST); gl.uniform1f(u.sh, 0); go();
    }
  };
})();

/* ───────── book ───────── */
const Book = (() => {
  const el = $('#book'), imL = $('#imL'), imR = $('#imR'), sL = $('.slot.l'), sR = $('.slot.r'), board = $('#board'), eL = $('.edge.l'), eR = $('.edge.r');
  let one = false, F = [], L = [], s = 0, W = 0, H = 0, cx = 0, cy = 0, turn = null, tilt = [0, 0], hi = new Set(), shownL, shownR;
  // two-page: leaves of [front, back]; one-page: single faces with blank backs
  function plan() { if (one) { F = ['cover', ...Array.from({ length: N }, (_, i) => i + 1)]; L = F.slice(0, -1).map((f, i) => [f, i ? null : 'end']); } else { F = ['cover', 'end', ...Array.from({ length: N }, (_, i) => i + 1), 'back']; L = []; for (let i = 0; i < F.length; i += 2) L.push([F[i], F[i + 1]]); } }
  const left = k => one ? null : F[2 * k - 1] ?? null, right = k => one ? F[k] : F[2 * k] ?? null;
  const max = () => L.length;
  const page = () => { const f = one ? F[s] : typeof right(s) === 'number' && s === 1 ? right(s) : left(s) ?? right(s); return typeof f === 'number' ? f : f === 'back' ? N : 0; };
  const toS = p => one ? clamp(p, 0, N) : p === 0 ? 0 : Math.floor(p / 2) + 1;
  const shift = k => one ? -W / 2 : k <= 0 ? -W / 2 : k >= max() ? W / 2 : 0;
  function set(img, slot, f, side) { if ((side ? shownR : shownL) === f) return; side ? shownR = f : shownL = f; slot.style.visibility = f == null ? 'hidden' : ''; if (f == null) { img.removeAttribute('src'); return; } img.src = url(f, hi.has(f)); img.alt = typeof f === 'number' ? `หน้า ${f}: ${TITLES[f - 1]}` : 'ปกหนังสือ'; }
  function place(x) { el.style.transform = `translate3d(${cx + x}px,${cy - H / 2}px,0)`; }
  function boards(l, r) { board.style.left = l ? `${-W - 10}px` : '-3px'; board.style.right = r ? '-10px' : `${W - 3}px`; board.style.visibility = l || r ? '' : 'hidden'; }
  function rest() {
    set(imL, sL, left(s), 0); set(imR, sR, right(s), 1); place(shift(s)); const closed = s === 0 || (!one && s === max());
    boards(!one && s > 0, one || s < max()); const p = s / max(); eL.style.setProperty('--e', one || closed ? '0px' : `${2 + 7 * p}px`); eR.style.setProperty('--e', closed && s ? '0px' : `${2 + 7 * (1 - p)}px`);
    el.classList.toggle('one', one); ui(); warm();
  }
  function warm() { // textures around the reader, then the sharp versions of what is on screen
    const near = new Set(); for (let k = s - 2; k <= s + 1; k++) if (L[k]) for (const f of L[k]) if (f) near.add(f); if (F[s] && one) near.add(F[s]);
    if (Sheet && !Sheet.lost) { Sheet.keep(near); [...near].forEach(f => Sheet.load(f).catch(() => {})); }
    for (const [f, img, side] of [[left(s), imL, 0], [right(s), imR, 1]]) if (typeof f === 'number' && !hi.has(f)) { const i = new Image(); i.src = url(f, 1); i.decode().then(() => { hi.add(f); if ((side ? shownR : shownL) === f) img.src = i.src; }).catch(() => {}); }
  }
  function layout() {
    VW = innerWidth; VH = innerHeight; const p = page(), had = F.length; const cs = getComputedStyle(document.documentElement), top = parseFloat(cs.getPropertyValue('--top')), bot = parseFloat(cs.getPropertyValue('--bot'));
    one = VW / VH < 1.02 || VW < 700 && VH > 420; const aw = VW - (one ? 24 : 64), ah = VH - top - bot - 14; H = Math.min(ah, (one ? aw : aw / 2) * 4 / 3); W = Math.round(H * .75); H = Math.round(W * 4 / 3); cx = Math.round(VW / 2); cy = Math.round(top + 4 + ah / 2);
    el.style.setProperty('--w', W + 'px'); el.style.width = W + 'px'; el.style.height = H + 'px'; plan(); if (had) s = toS(p); turn = null; shownL = shownR = undefined; Sheet?.size(); Sheet?.clear(); Fx.size(); B.style.setProperty('--big', one ? Math.min(1.12, VW * .94 / $('#title h1').scrollWidth) : clamp(VW * .62 / ($('.og').offsetWidth + $('.team').offsetWidth + 20), 1.4, 3.2)); rest();
  }
  const isHard = k => k === 0 || (!one && k === L.length - 1);
  /* begin a turn. dir +1 forward, -1 back. the moving leaf is L[k]; it lies on side `sg` and local x runs 0(spine)…W(edge) */
  function begin(dir, y0 = H * .42) {
    if (turn) finish(true); const k = dir > 0 ? s : s - 1; if (k < 0 || k >= L.length) return null; const [f, b] = L[k];
    if (!Sheet || Sheet.lost || !Sheet.has(f) || (b && !Sheet.has(b))) { s += dir; rest(); flash(); return null; }
    // one-page books turn back by unrolling the previous sheet from the left
    const sg = one || dir > 0 ? 1 : -1; const rev = one && dir < 0;
    turn = { k, dir, sg, rev, hard: isHard(k), front: sg > 0 ? f : b, back: sg > 0 ? b : f, C: [W, y0], P: rev ? [-W, y0] : [W, y0], v: 0, snd: false };
    if (dir > 0) set(imR, sR, right(s + 1), 1); else if (!one) set(imL, sL, left(s - 1), 0);
    if (!one) { const lo = Math.min(s, s + dir), hi_ = Math.max(s, s + dir); boards(lo > 0, hi_ < max()); if (hi_ === max()) eR.style.setProperty('--e', '0px'); if (lo === 0) eL.style.setProperty('--e', '0px'); }
    draw(); return turn;
  }
  const prog = t => { const p = clamp((W - t.P[0]) / (2 * W)); return t.rev ? 1 - p : p; };
  function draw() {
    const t = turn; if (!t) return; let P = [...t.P]; const C = t.C; const p = prog(t); const sh = lerp(shift(s), shift(s + t.dir), t.hard ? (1 - Math.cos(Math.PI * p)) / 2 : p); place(sh);
    const ox = cx + sh, oy = cy, base = { ox, oy, w: W, h: H, side: t.sg, front: t.front, back: t.back, paper: !t.back, clip: [ox - (one ? 0 : W), oy - H / 2, ox + W, oy + H / 2] };
    if (t.hard) { Sheet.draw({ ...base, hard: 1, ang: Math.PI * (t.rev ? 1 - p : p), glow: .5 }); t.tip = [ox + t.sg * W * Math.cos(Math.PI * p), oy]; return; }
    for (let i = 0; i < 4; i++) for (const Sy of [-H / 2, H / 2]) { const m = Math.hypot(C[0], C[1] - Sy) - .5, dx = P[0], dy = P[1] - Sy, d = Math.hypot(dx, dy); if (d > m) P = [dx / d * m, Sy + dy / d * m]; }
    const dx = C[0] - P[0], dy = C[1] - P[1], cp = Math.hypot(dx, dy); if (cp < .8) { Sheet.draw({ ...base, n: [1, 0], c: C, sc: -1, R: 1, glow: 0 }); t.tip = [ox + t.sg * W, oy + C[1]]; return; }
    const n = [dx / cp, dy / cp], M = Math.min(...[-H / 2, H / 2].map(Sy => C[0] * n[0] + (C[1] - Sy) * n[1])); const R = Math.max(.4, Math.min(W * .15, cp * .24, (2 * M - cp) / Math.PI));
    Sheet.draw({ ...base, n, c: C, sc: (cp + Math.PI * R) / 2, R, glow: Math.min(1, cp / 60) }); t.tip = [ox + t.sg * P[0], oy + P[1]];
  }
  function sparks(t, n) { if (!t.tip || calm) return; const hh = t.hard ? H * .9 : H * .7; for (let i = 0; i < n; i++) Fx.add({ x: t.tip[0] + (Math.random() - .5) * 14, y: clamp(t.tip[1] + (Math.random() - .5) * hh, cy - H / 2, cy + H / 2), vx: (Math.random() - .5) * 70 + t.dir * 46, vy: -20 - Math.random() * 60, g: 95, life: .6 + Math.random() * .9, r: 2.5 + Math.random() * 6, s: Math.random() < .25 ? 1 : Math.random() < .25 ? 2 : 0 }); }
  function animate(done, ms) { const t = turn; if (!t) return; const from = [...t.P], end = (done !== t.rev) ? -W : W; const dist = Math.abs(end - from[0]) / (2 * W); const T = Math.max(240, (ms || (t.hard ? 1250 : 960)) * Math.sqrt(dist)); t.a = { t0: performance.now(), T, from, to: [end, t.C[1]], lift: t.C[1] > 0 ? -1 : 1, done, big: dist }; if (done && !t.snd) { t.snd = true; const pan = one ? 0 : -t.dir * .2; t.hard ? Sfx.play('cover', .38, 0, pan) : Sfx.play('flip' + (1 + Math.random() * 3 | 0), .35, 0, pan); } }
  function finish(now) { const t = turn; if (!t) return; if (now && !t.a) t.a = { done: prog(t) > .5 }; const d = t.a.done; turn = null; if (d) s += t.dir; shownL = shownR = undefined; Promise.resolve().then(() => 0); rest(); requestAnimationFrame(() => { if (!turn) Sheet.clear(); }); if (d && t.hard && !calm) flash(); t.then?.(); }
  function flash() { Fx.burst(cx, cy, 46, 380); }
  function tick(now) { const t = turn; if (!t) return; if (t.a) { const a = t.a, u = clamp((now - a.t0) / a.T), e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2, k = a.big < .6 ? 1 - (1 - u) ** 3 : lerp(e, u * u * (3 - 2 * u), .45); t.P = [lerp(a.from[0], a.to[0], k), lerp(a.from[1], a.to[1], k) + a.lift * Math.sin(Math.PI * k) * H * .10 * a.big]; draw(); if (u > .06 && u < .94) sparks(t, 2); if (u >= 1) finish(); } else draw(); }
  function go(dir, ms) { if (turn) { if (turn.a && turn.a.done) finish(true); else return; } const t = begin(dir, H * (.30 + Math.random() * .14)); if (t) animate(true, ms); return t; }
  function jump(p) { if (turn) finish(true); const k = toS(p); if (k === s) return; if (Math.abs(k - s) === 1) return go(k - s); const d = Math.sign(k - s); // riffle: hop to the neighbour, then turn the last leaf for real
    s = k - d; shownL = shownR = undefined; rest(); const ls = L[d > 0 ? s : s - 1].filter(Boolean); (Sheet && !Sheet.lost ? Promise.all(ls.map(Sheet.load)) : Promise.resolve()).catch(() => {}).then(() => { if (!turn && s === k - d) go(d, 760); }); }
  function ui() { const p = page(); const seek = $('#seek'); seek.value = p; seek.style.setProperty('--p', p / N * 100 + '%'); const a = left(s), b = right(s); const nums = [a, b].filter(f => typeof f === 'number'); $('#num').textContent = nums.length ? `หน้า ${nums.join('–')} / ${N}` : s === 0 ? 'ปก' : 'ปกหลัง'; $('#prev').disabled = s <= 0; $('#next').disabled = s >= max(); }
  /* pointer: drag a page by any part, or tap a side */
  let d = null; const stage = $('#stage');
  stage.addEventListener('pointerdown', e => {
    if (e.button || B.classList.contains('film') || B.classList.contains('gate')) return; const x = e.clientX - (cx + shift(s)), y = e.clientY - cy; const inBook = Math.abs(y) < H / 2 + 20 && x > (one ? -30 : left(s) == null ? -30 : -W - 30) && x < (right(s) == null ? 30 : W + 30);
    if (!inBook) { d = null; Fx.burst(e.clientX, e.clientY, 34, 210); Sfx.play('spark', .4); return; } if (turn) finish(true);
    d = { id: e.pointerId, x0: e.clientX, y0: e.clientY, lx: x, ly: y, t0: e.timeStamp, dir: 0, px: e.clientX, pt: e.timeStamp, v: 0 }; stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return hover(e); const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.dir) { if (Math.abs(dx) < 7) return; d.dir = one ? (dx < 0 ? 1 : -1) : d.lx > 0 ? 1 : -1; if (!one && Math.sign(dx) === d.dir) { d.dir = 0; return; } unpeek(); const t = begin(d.dir, clamp(d.ly, -H * .47, H * .47)); if (!t) { d = null; return; } el.classList.add('drag'); }
    const t = turn; if (!t || t.a) return; const k = t.rev ? 2.1 : clamp(2 * W / Math.max(W * .6, W + Math.abs(d.lx) * (one ? .2 : 1)), 1, 1.7); t.P = t.rev ? [clamp(-W + dx * k, -W, W), t.C[1] + dy * .6] : [clamp(W - Math.abs(Math.min(0, dx * d.dir)) * k, -W, W), t.C[1] + dy]; const dt = e.timeStamp - d.pt; if (dt > 0) d.v = lerp(d.v, (e.clientX - d.px) / dt, .5); d.px = e.clientX; d.pt = e.timeStamp; if (Math.abs(d.v) > .05) sparks(t, 1);
  });
  const up = e => { if (!d || e.pointerId !== d.id) return; const q = d; d = null; el.classList.remove('drag'); if (turn && !turn.a) { const f = -q.v * q.dir; animate(prog(turn) > .32 && f > -.35 || f > .3); return; } if (!q.dir && e.type === 'pointerup' && e.timeStamp - q.t0 < 600) { tap(q, e); } };
  let lastTap = 0, tapT; function tap(q, e) { const dir = one ? (q.lx > W * .32 ? 1 : -1) : q.lx > 0 ? 1 : -1; if (e.pointerType === 'touch' && e.timeStamp - lastTap < 300) { clearTimeout(tapT); lastTap = 0; const f = one ? F[s] : q.lx > 0 ? right(s) : left(s); if (typeof f === 'number') return Lens.open(f, e.clientX, e.clientY); } lastTap = e.timeStamp; clearTimeout(tapT); tapT = setTimeout(() => go(dir), e.pointerType === 'touch' ? 230 : 0); }
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  /* a corner lifts when the mouse comes near */
  let peek = 0; function hover(e) { if (!fine || calm || (turn && !turn.peek)) return; const x = e.clientX - (cx + shift(s)), y = e.clientY - cy; const dir = x > W * .80 && x < W + 14 && right(s) != null ? 1 : !one && x < -W * .80 && x > -W - 14 && left(s) != null ? -1 : 0, ok = dir && Math.abs(y) < H / 2 && Math.abs(y) > H * .30; const k = dir > 0 ? s : s - 1; if (!ok || isHard(k) || !L[k]) return unpeek(); if (!turn) { const t = begin(dir, Math.sign(y) * H / 2 * .995); if (!t) return; t.peek = true; el.style.cursor = 'grab'; } if (turn.dir !== dir) return unpeek(); const g = clamp((Math.abs(x) - W * .80) / (W * .2)); turn.P = [W - W * .05 - W * .07 * g, turn.C[1] - Math.sign(turn.C[1]) * H * (.02 + .03 * g)]; }
  function unpeek() { if (turn?.peek) { const t = turn; turn = null; shownL = shownR = undefined; Sheet.clear(); rest(); } }
  stage.addEventListener('pointerleave', () => { if (!d) unpeek(); });
  const _go = (dir, ms) => { unpeek(); return go(dir, ms); };
  return { layout, tick, go: _go, jump: p => { unpeek(); jump(p); }, el, get page() { return page(); }, get s() { return s; }, get one() { return one; }, get busy() { return !!turn; }, get geo() { return { W, H, cx, cy }; }, visible: () => [left(s), right(s)].filter(f => typeof f === 'number'), max, debug: () => turn };
})();

/* ───────── zoom reader ───────── */
const Lens = (() => {
  const el = $('#lens'), pan = el.querySelector('.pan'), im = el.querySelector('img'); let p = 1, k = 1, x = 0, y = 0, w = 1, h = 1; const pts = new Map(); let g = null, back = null;
  const fit = () => Math.min(VW / w, VH / h), put = () => { const a = VW - w * k, b = VH - h * k; x = a > 0 ? a / 2 : clamp(x, a, 0); y = b > 0 ? b / 2 : clamp(y, b - 76, 60); im.style.transform = `translate(${x}px,${y}px) scale(${k})`; };
  const zoom = (z, cx = VW / 2, cy = VH / 2) => { const n = clamp(z, fit(), 4); x = cx - (cx - x) * n / k; y = cy - (cy - y) * n / k; k = n; put(); };
  function show(n) { p = clamp(n, 1, N); el.querySelector('.ln').textContent = `หน้า ${p} / ${N}`; el.querySelector('.lp').disabled = p === 1; el.querySelector('.lx').disabled = p === N; im.src = url(p, 0); im.alt = `หน้า ${p}`; const i = new Image(), q = p; i.src = url(p, 1); i.decode().then(() => { if (p === q) im.src = i.src; }).catch(() => {}); }
  function open(n, cx, cy) { back = document.activeElement; w = 900; h = 1200; im.style.width = w + 'px'; im.style.height = h + 'px'; el.hidden = false; show(n); k = VW < 760 ? VW * 1.32 / w : Math.min(1.35, VW * .8 / w); x = (VW - w * k) / 2; y = VW < 760 ? -h * k * .16 : 40; put(); el.querySelector('.x').focus({ preventScroll: true }); }
  const close = () => { el.hidden = true; pts.clear(); Book.jump(p); back?.focus?.({ preventScroll: true }); };
  const step = d => { if (p + d < 1 || p + d > N) return; show(p + d); y = VW < 760 ? -h * k * .16 : 40; put(); Sfx.play('flip' + (1 + Math.random() * 3 | 0), .28); };
  pan.addEventListener('pointerdown', e => { pan.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); g = null; });
  pan.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; const o = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { x += e.clientX - o[0]; y += e.clientY - o[1]; put(); } else { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (g) { x += m[0] - g.m[0]; y += m[1] - g.m[1]; zoom(k * d / g.d, ...m); } g = { d, m }; } });
  let lt = 0; const up = e => { pts.delete(e.pointerId); g = null; if (e.type === 'pointerup') { if (e.timeStamp - lt < 280) zoom(k > VW * 1.6 / w ? VW * 1.0 / w : k * 1.8, e.clientX, e.clientY); lt = e.timeStamp; } }; pan.addEventListener('pointerup', up); pan.addEventListener('pointercancel', up);
  pan.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey) zoom(k * Math.exp(-e.deltaY * .01), e.clientX, e.clientY); else { x -= e.deltaX; y -= e.deltaY; put(); } }, { passive: false });
  el.querySelector('.x').onclick = close; el.querySelector('.lp').onclick = () => step(-1); el.querySelector('.lx').onclick = () => step(1); el.querySelector('.li').onclick = () => zoom(k * 1.3); el.querySelector('.lo').onclick = () => zoom(k / 1.3);
  return { open, close, step, zoom: f => zoom(k * f), get on() { return !el.hidden; }, resize: () => { if (!el.hidden) { k = Math.max(k, fit()); put(); } } };
})();

/* ───────── all pages ───────── */
const All = (() => { const el = $('#all'), grid = el.querySelector('.grid'); let made = false;
  const close = () => { el.hidden = true; };
  el.querySelector('.x').onclick = close;
  return { get on() { return !el.hidden; }, close, open() { if (!made) { made = true; for (let i = 1; i <= N; i++) { const b = document.createElement('button'); b.innerHTML = `<img loading="lazy" src="${url(i)}" alt=""><b>หน้า ${i}</b>${TITLES[i - 1]}`; b.onclick = () => { close(); Book.jump(i); }; grid.append(b); } } const v = Book.visible(); [...grid.children].forEach((b, i) => b.setAttribute('aria-current', String(v.includes(i + 1)))); el.hidden = false; el.querySelector('.x').focus({ preventScroll: true }); } };
})();

/* ───────── opening ───────── */
const og = $('.og'); og.innerHTML = [...og.textContent].map((c, i) => `<span class="c" style="--i:${i}">${c}</span>`).join(''); og.setAttribute('aria-label', 'Open Gown 28');
let phase = 'gate', introSnd = null, introStart = 0;
function toBook(quick) {
  if (phase === 'book') return; phase = 'book'; introSnd && quick && introSnd.stop(.6);
  B.classList.remove('film', 'born', 'named', 'gate', 'up'); $('#gate').classList.add('off'); setTimeout(() => { $('#gate').remove(); film.pause(); film.removeAttribute('src'); film.load(); film.style.display = 'none'; }, 1000);
  Tune.song(); setTimeout(() => Tune.check(), 3200);
  if (quick) { arrive(); }
}
let arrived = false;
function arrive() { if (arrived) return; arrived = true; const b = Book.el; b.classList.add('arrive'); setTimeout(() => { b.classList.remove('arrive'); if (Book.s === 0 && !Book.busy) Book.go(1, 1500); }, 1950); }
async function begin() {
  if (phase !== 'gate') return; phase = 'wait'; Sfx.wake(); calm ? Tune.song() : Tune.wish(); $('#gate').classList.add('lit'); Sfx.play('spark', .5); const r = $('#lamp').getBoundingClientRect(); Fx.burst(r.left + r.width * .5, r.top + r.height * .35, 90, 330);
  if (calm) return setTimeout(() => toBook(true), 500);
  try { film.play().then(() => { if (phase === 'wait') { film.pause(); film.currentTime = 0; } }).catch(() => {}); } catch {}
  const hv = setInterval(() => { if (film.readyState < 4 && Tune.beat() > -.06 && Tune.beat() !== null) Tune.hold(); }, 40);
  const ok = await Promise.race([new Promise(res => { const c = () => film.readyState >= 4 && res(true); c(); film.addEventListener('canplaythrough', () => res(true), { once: true }); const iv = setInterval(() => { c(); }, 150); setTimeout(() => clearInterval(iv), 15500); }), new Promise(res => film.addEventListener('error', () => res(false), { once: true })), new Promise(res => setTimeout(() => res(film.readyState >= 3), 15000))]);
  clearInterval(hv); if (ok) Tune.resume(); else return phase === 'wait' && toBook(true);
  if (Tune.beat() === null) await new Promise(res => setTimeout(res, 300)); if (phase !== 'wait') return;
  // let the orchestra lead: the film starts on its beat. No answer in time → the film plays with its own full soundtrack
  const cue = performance.now(); let led = false;
  while (performance.now() - cue < 4500 && !Tune.noWish) { const b = Tune.beat(); if (b !== null && b > -.06) { led = true; break; } await new Promise(res => setTimeout(res, 16)); }
  if (phase !== 'wait') return; if (!led) Tune.hush();
  phase = 'film'; B.classList.add('film'); B.classList.remove('gate');
  if (led) { const b = Tune.beat(); if (b > .15) film.currentTime = Math.min(b + .05, 2); }
  try { await film.play(); } catch { return toBook(true); }
  if (led) { const b = Tune.beat(); if (b !== null && b - film.currentTime > .1) film.currentTime = b + .05; }
  $('#gate').classList.add('off'); introStart = performance.now(); Sfx.play(led ? 'introfx' : 'intro', led ? .32 : .8, film.currentTime).then(x => { introSnd = x; if (phase === 'book' && !arrived) x?.stop(.2); });
}
let offAt = 0, trued = false;
function introTick() {
  if (phase !== 'film') return; const t = film.currentTime;
  // only a real stall is worth a jump (changing playbackRate makes Safari skip)
  const b = Tune.beat(), ms = performance.now(), off = b !== null && t < 8.6 && !film.seeking && Math.abs(b - t) > .4;
  if (!trued && b !== null && t > .7) { trued = true; if (t < 1.8 && Math.abs(b - t) > .12) film.currentTime = b + .05; } // still in the clouds: line up once
  if (!off) offAt = ms; else if (ms - offAt > 500) { offAt = ms + 1500; film.currentTime = b + .08; }
  if (t > 7.05) B.classList.add('named'); if (t > 8.45) B.classList.add('up');
  if (t > 9.36 && !B.classList.contains('born')) { B.classList.add('born'); arrive(); B.classList.add('settle'); }
  if (t > 9.5) { B.classList.remove('film', 'named', 'up'); phase = 'tail'; B.classList.add('tail'); }
}
function tailTick() { if (phase !== 'tail') return; if (film.currentTime > 9.95) Tune.fade(); if (film.currentTime > 10.4) Tune.song(); if (film.ended || film.currentTime > 10.9 || performance.now() - introStart > 16000) { B.classList.remove('tail', 'settle', 'born'); toBook(false); } }
$('#lamp').onclick = begin; $('#gate').addEventListener('click', e => { if (e.target.id === 'gate') begin(); });
$('#skip').onclick = () => { toBook(true); Sfx.play('spark', .4); };

/* ───────── buttons, keys, light on the cursor ───────── */
const click = f => () => { Sfx.play('tick', .35); f(); };
$('#prev').onclick = () => Book.go(-1); $('#next').onclick = () => Book.go(1);
$('#seek').addEventListener('input', e => { const v = +e.target.value; e.target.style.setProperty('--p', v / N * 100 + '%'); $('#num').textContent = v ? `หน้า ${v} / ${N}` : 'ปก'; }); $('#seek').addEventListener('change', e => Book.jump(+e.target.value));
$('#bAll').onclick = click(() => All.open()); $('#bZoom').onclick = click(() => { const v = Book.visible(); Lens.open(v[0] || 1); });
const fsEl = document.documentElement; if (!fsEl.requestFullscreen) $('#bFull').style.display = 'none'; else $('#bFull').onclick = click(() => document.fullscreenElement ? document.exitFullscreen() : fsEl.requestFullscreen().catch(() => {}));
$('#bFx').onclick = e => { const on = Sfx.toggle(); e.currentTarget.setAttribute('aria-pressed', String(on)); if (on) Sfx.play('spark', .4); };
$('#bMusic').onclick = () => Tune.toggle();
$('#genie').onclick = e => { const g = e.currentTarget; g.classList.remove('rub'); void g.offsetWidth; g.classList.add('rub'); const r = g.getBoundingClientRect(); Fx.burst(r.left + 8, r.top + 22, 70, 260); Sfx.play('spark', .55); for (let i = 0; i < 4; i++) setTimeout(() => Fx.rocket(VW * (.08 + .84 * Math.random()), VH * (.10 + .22 * Math.random())), 160 + i * 330); };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key;
  if (phase === 'gate') { if (k === 'Enter' || k === ' ') { e.preventDefault(); begin(); } return; } if (phase !== 'book') { if (k === 'Escape') toBook(true); return; }
  if (All.on) { if (k === 'Escape') All.close(); return; }
  if (Lens.on) { ({ Escape: Lens.close, ArrowRight: () => Lens.step(1), ArrowLeft: () => Lens.step(-1), '+': () => Lens.zoom(1.3), '=': () => Lens.zoom(1.3), '-': () => Lens.zoom(1 / 1.3) })[k]?.(); return; }
  if (e.target.id === 'seek') return; const m = { ArrowRight: () => Book.go(1), PageDown: () => Book.go(1), ArrowLeft: () => Book.go(-1), PageUp: () => Book.go(-1), Home: () => Book.jump(0), End: () => Book.jump(N), m: () => Tune.toggle(), M: () => Tune.toggle() }; if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); Book.go(1); } else if (m[k]) { e.preventDefault(); m[k](); }
});
let mx = .5, my = .5, bx = 0, by = 0, lx = 0, ly = 0;
addEventListener('pointermove', e => { mx = e.clientX / VW; my = e.clientY / VH; if (calm || phase !== 'book' || All.on || Lens.on) return; const d = Math.hypot(e.clientX - lx, e.clientY - ly); if (d > 16) { lx = e.clientX; ly = e.clientY; Fx.add({ x: lx + (Math.random() - .5) * 8, y: ly + (Math.random() - .5) * 8, vx: (Math.random() - .5) * 24, vy: 10 + Math.random() * 20, g: 50, life: .5 + Math.random() * .6, r: 2 + Math.random() * 4.5, s: Math.random() < .3 ? 1 : Math.random() < .25 ? 2 : 0 }); } }, { passive: true });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { Book.layout(); Lens.resize(); }, 120); });
document.addEventListener('gesturestart', e => e.preventDefault());

function loop(ms) { introTick(); tailTick(); Book.tick(ms); Fx.frame(ms); if (fine && !calm) { bx += ((.5 - mx) * 22 - bx) * .05; by += ((.5 - my) * 16 - by) * .05; $('#bg').style.transform = `translate3d(${bx.toFixed(2)}px,${by.toFixed(2)}px,0)`; } requestAnimationFrame(loop); }
Book.layout(); document.fonts?.ready.then(() => Book.layout()); requestAnimationFrame(loop);
// quietly fetch the rest once the reader is inside
const idle = window.requestIdleCallback || (f => setTimeout(f, 800)); let q = 1; const pre = () => { if (q > N) return; if (phase !== 'book') return setTimeout(pre, 700); const i = new Image(); i.onload = i.onerror = () => idle(pre); i.src = url(q++); }; setTimeout(pre, 1500);
window.__bk = { Book, Tune, Lens, get phase() { return phase; }, film };
