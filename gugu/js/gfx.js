// 고운 화면: 햇빛 그림자, 젖은 바닥 반사, 뭉게 연기, 번지는 빛
// 기기가 느리면 LEVEL을 한 칸씩 내리고, 그래도 느리거나 셰이더를 못 받는 기기면 예전 화면으로 돌아간다
(() => {
  'use strict';
  const G = window.GUGU, T3 = THREE, V3 = T3.Vector3, S = G.shared; let MAP = '';
  // 위에서부터 PC 높음 ~ 휴대폰 낮음. px: 짧은 변의 점 수, aa: 계단 줄이기, re: 바닥 반사 크기(0 = 하늘만), ev: 반사를 몇 번에 한 번 그릴지, dy: 움직이는 그림자, bl: 번지는 빛
  const LEVEL = [
    { px: 1080, aa: 4, re: 0.5, ev: 1, dy: 1024, bl: 1 }, { px: 820, aa: 4, re: 0.5, ev: 1, dy: 1024, bl: 1 }, { px: 640, aa: 2, re: 0.4, ev: 1, dy: 1024, bl: 1 },
    { px: 560, aa: 2, re: 0.4, ev: 2, dy: 768, bl: 1 }, { px: 480, aa: 0, re: 0.33, ev: 2, dy: 512, bl: 1 }, { px: 420, aa: 0, re: 0, ev: 1, dy: 512, bl: 0 },
  ];
  const gx = G.gfx = { on: false, bad: false, dead: false, lv: 3, LEVEL };
  let rd, scene, cam, fine = false;
  const u = gx.u = {
    sunD: { value: new V3(0, 1, 0) }, sunV: { value: new V3(0, 1, 0) }, sunC: { value: new V3() }, shS: { value: null }, shM: { value: new T3.Matrix4() }, dyS: { value: null }, dyM: { value: new T3.Matrix4() }, dyOn: { value: 0 }, shPx: { value: new T3.Vector2(1 / 2048, 1 / 1024) },
    envT: { value: null }, reT: { value: null }, reM: { value: new T3.Matrix4() }, reOn: { value: 0 }, wetT: { value: null }, noiT: { value: null }, fnt: { value: new V3(-99, 0.01, -99) },
    pudK: { value: 0 }, wetK: { value: 0.22 }, plY: { value: 0.11 }, mapS: { value: new T3.Vector2(52, 40) }, shK: { value: 0 }, litK: { value: 0 }, gloK: { value: 0 }, fxA: { value: new V3(0.42, 0.48, 0.56) }, fxS: { value: new V3(1.2, 1.12, 0.98) },
  };
  // 하늘의 모습. zen 꼭대기, hor 지평선, halo 해 둘레, cA/cB 구름의 밝은 쪽과 그늘, disk 해, bA/bB 먼 건물, win 먼 건물의 불 켜진 창, cov 구름이 덮은 정도, in 1이면 천장등이 줄지어 달린 실내
  const SKY = {
    day: { zen: [0.07, 0.22, 0.58], hor: [0.6, 0.74, 0.86], halo: [1, 0.82, 0.55], cA: [1.25, 1.2, 1.12], cB: [0.5, 0.56, 0.66], disk: [9, 8, 6], bA: [0.47, 0.58, 0.66], bB: [0.2, 0.26, 0.32] },
    dawn: { zen: [0.13, 0.24, 0.52], hor: [0.95, 0.66, 0.52], halo: [1.5, 0.85, 0.42], cA: [1.35, 0.98, 0.8], cB: [0.5, 0.44, 0.58], disk: [9, 6.4, 3.6], bA: [0.56, 0.5, 0.58], bB: [0.26, 0.23, 0.33], win: 0.06, cov: 0.03 },
    eve: { zen: [0.014, 0.026, 0.11], hor: [0.34, 0.17, 0.2], halo: [0.5, 0.2, 0.1], cA: [0.3, 0.17, 0.2], cB: [0.035, 0.035, 0.08], disk: [0, 0, 0], bA: [0.06, 0.055, 0.09], bB: [0.015, 0.016, 0.03], win: 0.5, cov: 0.02 },
    night: { zen: [0.005, 0.009, 0.034], hor: [0.075, 0.055, 0.12], halo: [0.03, 0.04, 0.07], cA: [0.09, 0.075, 0.13], cB: [0.02, 0.02, 0.05], disk: [0.9, 1, 1.3], bA: [0.03, 0.028, 0.05], bB: [0.008, 0.009, 0.018], win: 0.5 },
    smog: { zen: [0.2, 0.225, 0.15], hor: [0.27, 0.29, 0.2], halo: [0.35, 0.32, 0.16], cA: [0.42, 0.42, 0.3], cB: [0.15, 0.17, 0.12], disk: [1.5, 1.4, 0.8], bA: [0.2, 0.215, 0.16], bB: [0.12, 0.13, 0.1], win: 0.12, cov: -0.06 },
    ember: { zen: [0.06, 0.014, 0.014], hor: [0.62, 0.17, 0.05], halo: [1, 0.35, 0.1], cA: [1.05, 0.3, 0.08], cB: [0.1, 0.026, 0.022], disk: [0, 0, 0], bA: [0.09, 0.025, 0.02], bB: [0.03, 0.01, 0.01], win: 0.1, cov: -0.08 },
    in: { zen: [0.5, 0.53, 0.54], hor: [0.3, 0.33, 0.34], halo: [0, 0, 0], cA: [1.55, 1.6, 1.5], cB: [0, 0, 0], disk: [0, 0, 0], bA: [0.2, 0.2, 0.2], bB: [0.1, 0.1, 0.1], in: 1 },
  };
  // 지도마다 다른 분위기. pud 웅덩이(0 없음), wet 바닥의 물기, pl 비치는 바닥의 높이들, sh 밤과 실내에서 발밑에 지는 그늘, lit 창문에 켜진 불, a/s 연기에 닿는 하늘빛과 햇빛
  const LOOK = gx.LOOK = {
    home: { sky: 'dawn', pud: 0.06, wet: 0.2, pl: [0], lit: 0.14, a: [0.42, 0.45, 0.58], s: [1.2, 0.9, 0.62] },
    night: { sky: 'night', pud: 0.12, wet: 0.46, pl: [0], sh: 0.45, glo: 0.85, ex: 1.5, lit: 0.5, a: [0.24, 0.24, 0.35], s: [0.16, 0.18, 0.3] },
    office: { sky: 'day', pud: -0.12, wet: 0, pl: [0, 2.4], sh: 0.4, glo: 0.55, ex: 1.12, a: [0.5, 0.52, 0.55], s: [0.9, 0.86, 0.74] },
    city: { sky: 'day', pud: 0.075, wet: 0.22, pl: [0.11] },
    den: { sky: 'in', pud: -0.12, wet: 0, pl: [0], sh: 0.5, glo: 0.8, ex: 1.1, a: [0.42, 0.38, 0.32], s: [0, 0, 0] },
    road: { sky: 'dawn', pud: 0.04, wet: 0.14, pl: [0], a: [0.44, 0.44, 0.54], s: [1.25, 0.95, 0.68], lit: 0.08 },
    sub: { sky: 'in', pud: -0.12, wet: 0, pl: [0, 1, 2.4], sh: 0.6, glo: 0.8, ex: 1.18, a: [0.5, 0.54, 0.56], s: [0, 0, 0] },
    alley: { sky: 'night', pud: 0.13, wet: 0.4, pl: [0, 0.2, 0.4, 0.6], sh: 0.5, glo: 0.9, ex: 1.35, lit: 0.45, a: [0.24, 0.23, 0.34], s: [0.16, 0.18, 0.3] },
    back: { sky: 'night', pud: 0.1, wet: 0.42, pl: [0], sh: 0.45, glo: 0.9, ex: 1.15, lit: 0.3, a: [0.27, 0.26, 0.36], s: [0.16, 0.18, 0.3] },
    roof: { sky: 'smog', pud: 0.05, wet: 0.2, pl: [1, 1.4, 1.6, 2.2, 2.6], sh: 0.45, glo: 0.6, ex: 1.12, lit: 0.3, a: [0.36, 0.38, 0.29], s: [0.35, 0.34, 0.2] },
    plant: { sky: 'ember', pud: 0.05, wet: 0.24, pl: [0, 2.4], sh: 0.45, glo: 0.8, ex: 1.12, a: [0.36, 0.2, 0.17], s: [0.75, 0.3, 0.13] },
  };
  const noShadow = new T3.DepthTexture(1, 1); noShadow.compareFunction = T3.LessEqualCompare; const black = new T3.DataTexture(new Uint8Array(4), 1, 1); black.needsUpdate = true;

  // ---------- 함께 쓰는 셰이더 조각 ----------
  const HEAD = `uniform vec3 sunD,sunC,fnt,fxA,fxS; uniform vec2 mapS; uniform float pudK,wetK,plY,shK,litK; uniform highp sampler2DShadow shS,dyS; uniform mat4 shM,dyM,reM; uniform float dyOn,reOn; uniform vec2 shPx; uniform sampler2D envT,reT,wetT,noiT;`;
  const LIB = () => `
    vec3 env(vec3 d,float l){ vec3 c=textureLod(envT,vec2(atan(d.z,d.x)*.1591549+.5,asin(clamp(d.y,-1.,1.))*.3183099+.5),l).rgb; return c*c*1.6; }
    float tap(highp sampler2DShadow s,vec3 p,float r){ float v=0.; ${fine ? 'for(int i=-1;i<2;i++) for(int j=-1;j<2;j++) v+=texture(s,vec3(p.xy+vec2(i,j)*r,p.z)); return v/9.;' : 'v=texture(s,vec3(p.xy+vec2(-.7,-.3)*r,p.z))+texture(s,vec3(p.xy+vec2(.3,-.7)*r,p.z))+texture(s,vec3(p.xy+vec2(.7,.3)*r,p.z))+texture(s,vec3(p.xy+vec2(-.3,.7)*r,p.z)); return v*.25;'} }
    float dynVis(vec3 w,vec3 n){ if(dyOn<.5) return 1.; vec3 p=(dyM*vec4(w+n*.03,1.)).xyz; vec2 q=abs(p.xy-.5); return max(q.x,q.y)<.49&&p.z<1.?tap(dyS,vec3(p.xy,p.z-.0015),shPx.y*1.1):1.; }
    float sunVis(vec3 w,vec3 n,float far){ vec3 p=(shM*vec4(w+n*.05,1.)).xyz; float v=far; if(w.y<9.) v=mix(tap(shS,vec3(p.xy,p.z-.0004),shPx.x*1.3),far,smoothstep(7.,9.,w.y));
      return min(v,dynVis(w,n)); }
    vec3 show(vec3 c){ return sqrt(max(c,0.)); }`;
  const VERT = 'vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e;';

  // ---------- 하늘: 한 번 그려 두고 하늘, 유리 건물, 물웅덩이가 함께 쓴다 ----------
  const quad = new T3.Mesh(new T3.BufferGeometry().setAttribute('position', new T3.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)).setAttribute('uv', new T3.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))), qs = new T3.Scene(), qc = new T3.OrthographicCamera(); quad.frustumCulled = false; qs.add(quad);
  const pass = (fs, un) => new T3.ShaderMaterial({ uniforms: un, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 vU; ' + fs });
  function draw(mat, rt) { quad.material = mat; rd.setRenderTarget(rt); rd.render(qs, qc); }
  function noise() {
    const n = 256, d = new Uint8Array(n * n * 4), g = [];
    const lay = c => { const k = new Float32Array(c * c).map(() => Math.random()), a = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n * c, Y = y / n * c, i = X | 0, j = Y | 0, s = v => v * v * (3 - 2 * v), f = s(X - i), h = s(Y - j), q = (p, r) => k[(r % c) * c + p % c]; a[y * n + x] = (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - h) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * h; } return a; };
    for (const c of [4, 8, 16, 32, 64, 128]) g.push(lay(c));
    for (let i = 0; i < n * n; i++) { const f = o => { let v = 0, a = 0.5; for (let k = o; k < o + 4 && k < 6; k++) { v += g[k][i] * a; a *= 0.5; } return v * 266; }; d[i * 4] = f(0); d[i * 4 + 1] = f(1); d[i * 4 + 2] = f(2); d[i * 4 + 3] = g[5][i] * 255; }
    const t = new T3.DataTexture(d, n, n); t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  let envRT, dome;
  let skyM;
  function sky(k) {
    const w = fine ? 2048 : 1024; if (!envRT) envRT = new T3.WebGLRenderTarget(w, w / 2, { depthBuffer: false, generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter, magFilter: T3.LinearFilter, wrapS: T3.RepeatWrapping }); u.envT.value = envRT.texture;
    skyM ||= pass(`uniform vec3 sunD,zen,hor,halo,cA,cB,disk,bA,bB; uniform float win,cov,inn; uniform sampler2D noiT; float hs(float n){ return fract(sin(n*127.1)*43758.5); }
      float cl(vec2 p){ float n=texture2D(noiT,p).r*.62+texture2D(noiT,p*2.7+.3).g*.3+texture2D(noiT,p*7.3).b*.13; return smoothstep(.5-cov,.78-cov,n); }
      void main(){ float a=(vU.x-.5)*6.2831853,b=(vU.y-.5)*3.1415927; vec3 d=vec3(cos(b)*cos(a),sin(b),cos(b)*sin(a)); float h=max(d.y,0.), s=max(dot(d,sunD),0.);
        if(inn>.5){ vec2 p=d.xz/max(abs(d.y),.02)*.42; vec2 f=abs(fract(p)-.5); vec3 c=mix(hor,zen,smoothstep(-.05,.5,d.y))*(.85+.15*step(.02,abs(fract(p.x*2.)-.5))); c=mix(c,cA,step(f.x,.07)*step(f.y,.34)*step(.03,d.y)); if(d.y<0.) c=hor*.7; gl_FragColor=vec4(sqrt(c/1.6),1.); return; }
        vec3 c=mix(hor,zen,pow(h,.55)); c+=halo*(pow(s,8.)*.16+pow(s,60.)*.35);
        if(d.y>.015){ vec2 p=d.xz/(d.y+.16)*.075; float k=cl(p),k2=cl(p+sunD.xz*.012); vec3 cc=mix(cA,cB,clamp(k2*.85,0.,1.)); cc+=halo*pow(s,5.)*.35*(1.-k); c=mix(c,cc,k*smoothstep(.015,.16,d.y)*.92); } c+=disk*smoothstep(.9992,.9997,s);
        for(float L=0.;L<3.;L++){ float q=a/6.2831853*(46.+L*17.)+L*7.3,i=floor(q),f=fract(q),t=(.035+hs(i+L*31.)*.13+step(.86,hs(i*3.1+L))*.09)*(1.25-L*.28),e=step(b,t)*step(.03,f)*step(f,.99); vec2 g=vec2(f*7.,b*150.); float wn=step(.3,fract(g.x))*step(.35,fract(g.y))*step(1.,L);
          vec3 m=mix(bA,bB,L*.42)*(1.+hs(i*7.+L)*.35)*(.86+.22*step(.5,f))*(1.-.22*wn); m+=wn*step(hs(dot(floor(g),vec2(3.7,11.3))+i*17.),win*.6)*mix(vec3(.95,.62,.28),vec3(.5,.62,.75),step(.75,hs(i*5.+floor(g.y))))*min(1.,win*3.)*.8; c=mix(c,m,e); }
        c=mix(c,hor*.28,smoothstep(-.004,-.02,b)); gl_FragColor=vec4(sqrt(c/1.6),1.); }`, { sunD: u.sunD, noiT: u.noiT, ...Object.fromEntries(['zen', 'hor', 'halo', 'cA', 'cB', 'disk', 'bA', 'bB'].map(q => [q, { value: new V3() }])), win: { value: 0 }, cov: { value: 0 }, inn: { value: 0 } });
    const c = SKY[k], U = skyM.uniforms; for (const q in c) if (Array.isArray(c[q])) U[q].value.set(...c[q]); U.win.value = c.win || 0; U.cov.value = c.cov || 0; U.inn.value = c.in || 0; draw(skyM, envRT);
    if (!dome) { dome = new T3.Mesh(new T3.SphereGeometry(110, 32, 20), new T3.ShaderMaterial({ uniforms: u, side: T3.BackSide, depthWrite: false, vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vP; ${HEAD} ${LIB()} void main(){ gl_FragColor=vec4(show(env(normalize(vP),0.)),1.); }` })); dome.renderOrder = -11; dome.frustumCulled = false; scene.add(dome); }
  }

  // ---------- 지도 재질 ----------
  // GROUND 젖는 바닥(POL이 붙으면 닦아 놓은 바닥), TOWER 창문이 있는 벽(1~3 빌딩, 4 상가, 5 아파트), GLOSS 칠이나 유약, STONE 거친 돌. DRY는 물이 고이지 않는다
  const KIND = { asphalt: 'GROUND', paving: 'GROUND', cross: 'GROUND', tactile: 'GROUND', kerb: 'GROUND', floor: 'GROUND,POL .7', plate: 'GROUND,POL .3', roof: 'GROUND', ballast: 'GROUND,DRY', sand: 'GROUND', lawn: 'GROUND,DRY', rubber: 'GROUND', pile: 'ROUGH', carpet: 'ROUGH', ceil: 'ROUGH', oak: 'GLOSS .25', tile: 'GLOSS .45', train: 'GLOSS .5', steel: 'GLOSS .22', shutter: 'GLOSS .2', store: 'SHOP', brick: 'STONE', furnace: 'STONE', room: 'ROUGH', crate: 'STONE', bale: 'STONE', hazard: 'GLOSS .25',
    facade: 'TOWER 4', apt: 'TOWER 5', tower: 'TOWER 1', tower2: 'TOWER 2', tower3: 'TOWER 3', metal: 'GLOSS .5', tarp: 'GLOSS .8', red: 'GLOSS .7', taxi: 'GLOSS .9', bus: 'GLOSS .8', dark: 'GLOSS .35', white: 'GLOSS .3', marble: 'STONE', deck: 'STONE', concrete: 'STONE' };
  const SCALE = { paving: 1.7, asphalt: 1.35, marble: 1.25, deck: 1.1 }, NEW = {}, HAVE = ['apt', 'asphalt', 'bale', 'ballast', 'brick', 'carpet', 'ceil', 'concrete', 'crate', 'deck', 'facade', 'floor', 'furnace', 'hazard', 'lawn', 'leaf', 'marble', 'oak', 'paving', 'pile', 'plate', 'roof', 'room', 'rubber', 'sand', 'shutter', 'steel', 'store', 'tile', 'tower', 'tower2', 'tower3'], TONE = { asphalt: 0.8, cross: 0.8, concrete: 0.72, white: 1.3, tile: 0.85, ceil: 0.9, room: 1.5, carpet: 1.4 };
  const smooth = t => { const c = t.clone(); c.magFilter = T3.LinearFilter; c.minFilter = T3.LinearMipmapLinearFilter; c.anisotropy = fine ? 8 : 3; c.needsUpdate = true; return c; };
  function worldMat(tex, glass, lm) {
    const d = {}; for (const k of (KIND[tex] || '').split(',')) if (k) { const [a, b] = k.split(' '); d[a] = b || 1; } if (glass) { delete d.GLOSS; d.GLASS = 1; } if (tex === 'cross') d.CROSS = 1; if (NEW[tex] || tex === 'cross' && NEW.asphalt) d.RICH = 1;
    return new T3.ShaderMaterial({
      defines: d, uniforms: { map: { value: tex === 'cross' ? NEW.asphalt || smooth(G.TEX.asphalt) : NEW[tex] || smooth(G.TEX[tex]) }, uk: { value: tex === 'cross' ? 4 / 6 * SCALE.asphalt : NEW[tex] ? SCALE[tex] || 1 : 1 }, lightTex: { value: lm }, ...S, ...u }, transparent: glass, depthWrite: !glass, side: glass ? T3.DoubleSide : T3.FrontSide,
      vertexShader: `attribute vec2 aLight; attribute float aGlow; uniform float uk; varying float vG; varying vec2 vU,vL; varying vec3 vW,vN; varying float vD; void main(){ vU=uv*uk; vL=aLight; vG=aGlow; vN=normal; vec3 p=position; ${VERT} }`,
      fragmentShader: `const float tone=${(NEW[tex] || tex === 'cross') && TONE[tex] ? TONE[tex].toFixed(2) : '1.'}; uniform sampler2D map,lightTex; uniform float gain,time,gloK; varying float vG; varying vec2 vU,vL; varying vec3 vN; ${G.GLSL_FOG} ${HEAD} ${LIB()}
        void main(){ vec4 t=texture2D(map,vU); vec4 lm=texture2D(lightTex,vL); vec3 N=normalize(vN),V=normalize(cameraPosition-vW); float ng=max(dot(N,sunD),0.),far=clamp(lm.a/max(ng,.04),0.,1.);
          vec3 base=max(lm.rgb*2.-sunC*lm.a,vec3(.02))*gain, alb=t.rgb*t.rgb*tone, sun=sunC*sunC*1.75; float gl=0.,rough=3.,wet=0.;
        #if defined(RICH) && !defined(TOWER)
          { vec2 dx=dFdx(vU),dy=dFdy(vU); float st=1./640., h=t.g, hx=texture2D(map,vU+vec2(st,0.)).g, hy=texture2D(map,vU+vec2(0.,st)).g, fd=clamp(1.-length(dx)*90.,0.,1.); vec3 U=abs(N.x)>.5?vec3(0.,0.,1.):vec3(1.,0.,0.), W=abs(N.y)>.5?vec3(0.,0.,-1.):vec3(0.,1.,0.); N=normalize(N-(U*(hx-h)+W*(hy-h))*2.6*fd); }
        #endif
        #ifdef CROSS
          { float f=fract(vW.x), m=smoothstep(.16,.19,f)*(1.-smoothstep(.72,.75,f))*step(17.5,vW.z)*step(vW.z,26.5); float w=texture2D(noiT,vW.xz*.21).g*.6+t.g*.9; alb=mix(alb,vec3(.62,.62,.59)*(.75+t.g*.7),m*smoothstep(.3,.5,w)*.95); }
        #endif
        #ifdef GROUND
          float pud=0.; if(vN.y>.5){ vec2 g=vW.xz; float n1=texture2D(noiT,g*.031).r, n2=texture2D(noiT,g*.17).g; float open=clamp(far*1.4,.35,1.); pud=smoothstep(.5,.57,n1*.82+n2*.2-t.g*.08+pudK)*.95;
          #if defined(DRY)
            pud=0.;
          #elif defined(POL)
            pud*=.7*step(0.,pudK);
          #endif
            float dyw=texture2D(wetT,g/mapS).r; float fr=1.-smoothstep(fnt.y-.6,fnt.y+.5,length(g-fnt.xz)); wet=clamp(max(max(pud,dyw*1.2-n2*.35),fr*.9)+wetK+n2*.16*step(.01,wetK),0.,1.); pud=max(max(pud,smoothstep(.55,.95,dyw-n2*.2)),fr*(.55+n2*.5)); pud=min(pud,1.);
            vec2 q=g*.9+time*vec2(.05,.03); vec2 rp=(texture2D(noiT,q*.5).rg-.5)*(.03+.16*fr)+(texture2D(noiT,g*.9-time*.04).gr-.5)*.02; N=normalize(mix(N,vec3(rp.x,1.,rp.y),pud*.96)); alb*=mix(1.,.42,wet); }
        #endif
          float dv=dynVis(vW,normalize(vN)), vis=ng>0.?sunVis(vW,normalize(vN),far):0., nl=max(dot(N,sunD),0.); vec3 amb=base*base*1.25; amb+=sun*.035*(1.-abs(vN.y)); amb*=mix(1.,dv,shK*max(vN.y,0.));
          vec3 c=alb*(amb*(.8+.2*N.y+.1)+sun*nl*vis+dyn()*1.2);
          float nv=max(dot(N,V),0.); vec3 Rf=reflect(-V,N),H=normalize(V+sunD); float occ=clamp(dot(base,vec3(.6)),0.,1.);
        #ifdef GROUND
          if(vN.y>.5){ 
          #ifdef POL
            float k0=float(POL)*(1.-pud);
          #else
            float k0=0.;
          #endif
            float F=.025+.9*pow(1.-nv,4.2); vec3 r=env(vec3(Rf.x,abs(Rf.y),Rf.z),mix(4.5,1.,pud))*occ*(reOn>.5?.9:.5);
            float pl=max(pud,k0);
            if(reOn>.5&&vW.y>plY-.3&&vW.y<plY+.49){ vec4 rp=reM*vec4(vW,1.); vec2 ru=rp.xy/rp.w+N.xz*vec2(.5,.9)*.35; vec3 s=texture2D(reT,ru).rgb; r=mix(r,s*s,mix(.55,1.,pl)); }
            float k=mix(max(wet*.3,k0),1.,pud); F=mix(F,min(1.,F*1.5+.1),max(pud,k0)); c=c*(1.-F*k)+r*F*k; c+=sun*vis*(pow(max(dot(N,H),0.),mix(60.,900.,pud))*mix(.25*wet,5.,pud)); }
        #endif
        #ifdef TOWER
          float g= TOWER==2||TOWER==4 ? 1.-smoothstep(.12,.34,t.g) : TOWER==5 ? 1.-smoothstep(.2,.42,t.r) : smoothstep(.0,.07,t.b-t.r+(TOWER==1?.0:.02)); vec2 cell=floor(vU*(TOWER==1?vec2(4.):TOWER==2?vec2(8.,4.):TOWER==4?vec2(4.,2.):TOWER==5?vec2(3.,4.):vec2(6.,4.))); vec2 j=fract(sin(vec2(dot(cell,vec2(12.9,78.2)),dot(cell,vec2(39.3,11.1))))*4375.)-.5; vec3 X=vec3(vN.z,0.,-vN.x); vec3 Nw=normalize(vN+X*j.x*.05+vec3(0.,j.y*.05,0.)); vec3 q=reflect(-V,Nw); q.y=abs(q.y); float F=.16+.84*pow(1.-max(dot(Nw,V),0.),4.); c=mix(c,env(q,.5)*vec3(.82,.95,1.),g*F*(TOWER>3?.6:.9)*mix(.55,1.,smoothstep(1.,9.,vW.y)));
          { float on=step(fract(sin(dot(cell+floor(vW.xz*vN.zx*.001),vec2(17.3,61.7))+dot(vN,vec3(3.1,7.,5.3)))*9137.3),litK*.8), h=fract(dot(cell,vec2(.37,.71))); c+=g*on*mix(vec3(1.,.66,.3),vec3(.72,.86,1.),step(.7,h))*(.35+h*.45)*(.55+.45*texture2D(noiT,vU*3.).g+t.g*2.); } c+=g*sun*far*pow(max(dot(reflect(-V,normalize(vN)),sunD),0.),500.)*3.;
        #endif
        #ifdef GLOSS
          { float F=(.05+.75*pow(1.-nv,4.))*float(GLOSS); vec3 q=Rf; q.y=abs(q.y); c=mix(c,env(q,mix(5.,1.,float(GLOSS)))*occ,F); c+=sun*vis*pow(max(dot(N,H),0.),mix(30.,220.,float(GLOSS)))*float(GLOSS)*1.2; }
        #endif
        #ifdef SHOP
          { float g=smoothstep(.3,.62,t.r)*step(.12,fract(vU.y))*step(fract(vU.y),.76); vec3 q=Rf; q.y=abs(q.y); c=mix(c,env(q,1.)*occ,(.05+.5*pow(1.-nv,4.))*(1.-g)); c+=t.rgb*t.rgb*g*vec3(1.15,1.,.8)*mix(.35,.8,min(1.,litK*2.+.2)); }
        #endif
        #ifdef STONE
          c+=sun*vis*pow(max(dot(N,H),0.),40.)*.12*t.g;
        #endif
        #ifdef GLASS
          { vec3 Nf=dot(N,V)<0.?-N:N; float F=.07+.85*pow(1.-max(dot(Nf,V),0.),4.); vec3 q=reflect(-V,Nf); q.y=abs(q.y); float edge=step(.3,t.a)*step(.9,t.a); vec3 r=env(q,.8)+sun*pow(max(dot(q,sunD),0.),300.)*2.; vec3 o=mix(vec3(.55,.75,.72)*amb,alb*(amb+sun*.3),edge); float a=mix(.1,1.,edge); a=max(a,F); gl_FragColor=vec4(fogged(show(mix(o,r,edge>.5?F*.3:F/max(a,.01)))),a); return; }
        #endif
          c+=alb*vG*gloK*${tex === 'white' ? '2.6' : '1.'}; gl_FragColor=vec4(fogged(show(c)),1.); }`,
    });
  }

  // ---------- 나무: 잎 카드를 뭉쳐 둥근 나무를 만든다 ----------
  let tree, treeD, leafT;
  function trees(look) {
    tree = null; if (!G.MAPS[MAP].TREES.length) return; const R = Math.random; if (!leafT) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    for (let i = 0; i < 46; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * 92, l = 26 + R() * 16; g.save(); g.translate(128 + Math.cos(a) * q, 128 + Math.sin(a) * q); g.rotate(a + (R() - 0.5) * 1.8); const s = 0.45 + i / 46 * 0.75; g.fillStyle = `rgb(${88 * s + R() * 16 | 0},${142 * s + R() * 18 | 0},${44 * s | 0})`; g.beginPath(); g.moveTo(-l * 0.6, 0); g.quadraticCurveTo(0, -l * 0.42, l * 0.75, 0); g.quadraticCurveTo(0, l * 0.42, -l * 0.6, 0); g.fill(); g.strokeStyle = `rgba(190,215,120,${0.35 * s})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-l * 0.6, 0); g.lineTo(l * 0.7, 0); g.stroke(); g.restore(); }
    leafT = new T3.CanvasTexture(c); leafT.anisotropy = 2; leafT.colorSpace = T3.NoColorSpace; } const map = leafT;
    const pos = [], uv = [], nor = [], idx = [], n = new V3(), a = new V3(), b = new V3(), e = new T3.Euler();
    for (const [x, z, y = z > 28 ? 0 : 0.6] of G.MAPS[MAP].TREES) for (const [dx, dy, dz, r] of [[0, 3.35, 0, 1.3], [0.8, 2.85, 0.35, 0.95], [-0.75, 2.95, -0.3, 1], [0.1, 4.25, 0.1, 0.95], [-0.2, 2.9, 0.8, 0.85], [0.3, 3.1, -0.85, 0.85]]) for (let k = 0, m = (fine ? 74 : 46) * r | 0; k < m; k++) {
      const v = 1 - 2 * (k + 0.5) / m, t = k * 2.4; n.set(Math.cos(t) * Math.sqrt(1 - v * v), v, Math.sin(t) * Math.sqrt(1 - v * v)); const q = r * (0.62 + R() * 0.42), s = 0.34 + R() * 0.2; e.set(R() * 6, R() * 6, R() * 6); a.set(s, 0, 0).applyEuler(e); b.set(0, s, 0).applyEuler(e); const o = pos.length / 3, w = 0.35 + 0.65 * Math.min(1, q / r);
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x + dx + n.x * q + a.x * i + b.x * j, y + dy + n.y * q * 0.92 + a.y * i + b.y * j, z + dz + n.z * q + a.z * i + b.z * j); uv.push(i * 0.5 + 0.5, j * 0.5 + 0.5); nor.push(n.x * w, n.y * w, n.z * w); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    const q = new T3.BufferGeometry(); q.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); q.setAttribute('normal', new T3.Float32BufferAttribute(nor, 3)); q.setIndex(idx);
    const vs = `varying vec2 vU; varying vec3 vN,vW; varying float vD; uniform float time; void main(){ vU=uv; vN=normal; vec3 p=position; p.xz+=sin(time*1.6+p.x*2.+p.y*3.+p.z)*.022*smoothstep(1.5,4.,p.y); ${VERT} }`;
    tree = new T3.Mesh(q, new T3.ShaderMaterial({ uniforms: { map: { value: map }, ...S, ...u }, side: T3.DoubleSide, vertexShader: vs, fragmentShader: `uniform sampler2D map; varying vec2 vU; varying vec3 vN; ${G.GLSL_FOG} ${HEAD} ${LIB()} void main(){ vec4 t=texture2D(map,vU); if(t.a<.45) discard; float d=length(vN); vec3 N=normalize(vN+vec3(0.,.25,0.)),V=normalize(cameraPosition-vW),sun=sunC*sunC*1.75,alb=t.rgb*t.rgb; float ao=smoothstep(.55,1.,d)*.75+.25, vis=sunVis(vW,N,1.); vec3 c=alb*(fxA*.88*(.65+.45*N.y)*ao+sun*vis*(max(dot(N,sunD),0.)*.85+.12)+sun*vis*vec3(1.,1.15,.35)*pow(max(dot(-V,sunD),0.),3.)*.9+dyn()); gl_FragColor=vec4(fogged(show(c*1.25)),1.); }` }));
    treeD ||= new T3.ShaderMaterial({ uniforms: { map: { value: map }, time: { value: 0 } }, side: T3.DoubleSide, vertexShader: vs, fragmentShader: 'uniform sampler2D map; varying vec2 vU; void main(){ if(texture2D(map,vU).a<.45) discard; gl_FragColor=vec4(1.); }' });
    tree.frustumCulled = false; G.MAPS[MAP].group.add(tree);
  }

  // ---------- 자동차와 버스: 상자로 된 차 대신 둥근 차를 놓는다(부딪히는 자리는 그대로) ----------
  let cars, busT;
  function garage() {
    cars = new T3.Group(); G.MAPS[MAP].group.add(cars); if (!G.MAPS[MAP].CARS || !G.MAPS[MAP].CARS.length) return; const TINT = { white: [0.62, 0.63, 0.64], red: [0.5, 0.035, 0.03], dark: [0.02, 0.024, 0.03], taxi: [0.85, 0.36, 0.03], bus: [0.03, 0.13, 0.46], busr: [0.5, 0.05, 0.03], van: [0.5, 0.52, 0.5] };
    const loft = (st, pw, kind, out) => { const n = 24, o = out.p.length / 3; for (const [z, y0, y1, hw] of st) for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); out.p.push(Math.sign(c) * Math.abs(c) ** pw * hw, (y0 + y1) / 2 + Math.sign(s) * Math.abs(s) ** pw * (y1 - y0) / 2, z); out.k.push(kind); } for (let j = 0; j < st.length - 1; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i, b = a + n + 1; out.i.push(a, a + 1, b, a + 1, b + 1, b); } };
    const wheel = (x, z, r, w, out) => { const g = new T3.CylinderGeometry(r, r, w, 20).rotateZ(Math.PI / 2).translate(x, r, z), o = out.p.length / 3; out.p.push(...g.attributes.position.array); for (let i = 0; i < g.attributes.position.count; i++) out.k.push(2); for (const i of g.index.array) out.i.push(i + o); };
    const make = out => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(out.p, 3)); g.setAttribute('kind', new T3.Float32BufferAttribute(out.k, 1)); g.setIndex(out.i); g.computeVertexNormals(); return g; };
    const A = { p: [], k: [], i: [] }; loft([[0, 0.5, 0.5, 0], [0, 0.45, 0.55, 0.4], [0.02, 0.36, 0.64, 0.68], [0.12, 0.29, 0.71, 0.82], [0.5, 0.26, 0.79, 0.88], [1.05, 0.25, 0.87, 0.9], [2, 0.25, 0.91, 0.9], [3.3, 0.25, 0.93, 0.9], [3.9, 0.27, 0.92, 0.87], [4.12, 0.34, 0.86, 0.8], [4.19, 0.42, 0.78, 0.66], [4.2, 0.55, 0.65, 0.3], [4.2, 0.6, 0.6, 0]], 0.42, 0, A);
    loft([[0.85, 0.8, 0.86, 0.76], [1.2, 0.8, 1.08, 0.77], [1.62, 0.8, 1.38, 0.72], [1.9, 0.8, 1.44, 0.7], [2.6, 0.8, 1.45, 0.7], [3, 0.8, 1.36, 0.71], [3.4, 0.8, 1.15, 0.74], [3.8, 0.8, 0.93, 0.76]], 0.5, 1, A); for (const z of [0.82, 3.35]) for (const x of [-0.78, 0.78]) wheel(x, z, 0.33, 0.24, A);
    const B = { p: [], k: [], i: [] }; loft([[0, 1.6, 1.6, 0], [0, 1.4, 1.8, 0.6], [0.03, 0.5, 2.9, 1.08], [0.18, 0.36, 3.02, 1.18], [0.6, 0.34, 3.05, 1.2], [8.9, 0.34, 3.05, 1.2], [9.35, 0.36, 3.02, 1.18], [9.47, 0.5, 2.9, 1.08], [9.5, 1.4, 1.8, 0.6], [9.5, 1.6, 1.6, 0]], 0.2, 3, B); for (const z of [1.9, 7.4]) for (const x of [-1.05, 1.05]) wheel(x, z, 0.48, 0.3, B);
    const gA = make(A), gB = make(B);
    for (const [x, y, z, tex, along] of G.MAPS[MAP].CARS) {
      const bus = tex.startsWith('bus'), o = new T3.Mesh(bus ? gB : gA, new T3.ShaderMaterial({ defines: bus ? { BUS: 1 } : {}, uniforms: { tint: { value: new V3(...TINT[tex]) }, sk: { value: 1 }, amb: { value: new V3() }, ...S, ...u }, vertexShader: `attribute float kind; varying float vK,vD; varying vec3 vP,vN,vW,vM; void main(){ vK=kind; vP=position; vM=normal; vN=mat3(modelMatrix)*normal; vec3 p=position; ${VERT} }`,
        fragmentShader: `uniform vec3 tint,amb; varying float vK; varying vec3 vP,vN,vM; ${G.GLSL_FOG} ${HEAD} ${LIB()} void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW),sun=sunC*sunC*1.75,alb=tint,em=vec3(0.); float gl=1.,x=abs(vP.x),y=vP.y,z=vP.z;
          #ifdef BUS
            float side=step(.6,abs(vM.x)), win=side*step(1.35,y)*step(y,2.62)*step(.45,z)*step(z,9.1)*step(.05,abs(fract((z-.45)/1.44)-.5)*-1.+.5), fr=step(.6,abs(vM.z))*step(1.2,y)*step(y,2.75)*step(x,1.02); win=max(win,fr); float dr=side*step(.5,y)*step(y,2.62)*(step(abs(z-1.1),.5)+step(abs(z-4.9),.55)); win=max(win,dr*step(.04,abs(abs(z-(z<3.?1.1:4.9))-.02))); alb=mix(alb,vec3(.7,.72,.72),step(.86,y)*step(y,1.02)*(1.-win)+step(2.8,y)); float wz=min(abs(z-1.9),abs(z-7.4)); if(vK<2.5||vK>3.5){} else if(length(vec2(wz,y-.48))<.58&&x>.9){ alb=vec3(.006); gl=0.; }
            if(win>.5){ alb=vec3(.012,.02,.024); } float li=step(.6,abs(vM.z))*step(.6,y)*step(y,.8)*step(.7,x)*step(x,1.); if(li>.5) em=z<4.?vec3(.55,.55,.5):vec3(.5,.02,.01);
          #else
            float wz=min(abs(z-.82),abs(z-3.35)); if(vK<.5){ if(length(vec2(wz,y-.33))<.4&&x>.68){ alb=vec3(.006); gl=0.; } if(y<.36){ alb=vec3(.012); gl=.3; } float dl=min(min(abs(z-1.5),abs(z-2.45)),abs(z-3.)); if(x>.8&&dl<.008&&y>.4) alb*=.15; if(x>.35&&x<.74&&y>.56&&y<.68&&z<.3){ alb=vec3(.5); em=vec3(.35); } if(x>.42&&x<.8&&y>.62&&y<.76&&z>4.){ alb=vec3(.3,.01,.01); em=vec3(.22,.01,.01); } if(z<.12&&x<.33&&y>.42&&y<.6||z>4.15&&x<.22&&y>.5&&y<.62) alb=vec3(.03); }
            else if(vK<1.5){ if(!(vM.y>.8&&y>1.3)&&!(x>.5&&(abs(z-2.4)<.04||abs(z-3.12)<.05))) alb=vec3(.012,.018,.022); }
          #endif
          if(vK>1.5&&vK<2.5){ gl=.15; float r=length(vec2(min(abs(z-${bus ? '1.9' : '.82'}),abs(z-${bus ? '7.4' : '3.35'})),y-${bus ? '.48' : '.33'})); alb=abs(vM.x)>.5&&r<${bus ? '.27' : '.2'}?vec3(.34)*(.45+.55*step(.35,fract(atan(y-.33,z)*1.2))):vec3(.012); }
          float vis=sunVis(vW,N,1.),nl=max(dot(N,sunD),0.),nv=max(dot(N,V),0.); vec3 c=alb*(amb*(.65+.45*N.y)+sun*nl*vis+dyn()); vec3 q=reflect(-V,N); float F=(.06+.86*pow(1.-nv,4.))*gl, bl=smoothstep(-.12,.1,q.y); vec3 r=mix(amb*.22,env(vec3(q.x,max(q.y,.03),q.z),.7),bl)*mix(.55,1.,vis); if(reOn>.5&&q.y<0.) r=mix(r,amb*.16,.5); c=mix(c,r,F)+sun*vis*pow(max(dot(q,sunD),0.),350.)*3.*gl+em; c*=mix(.35,1.,smoothstep(0.,.45,y)); gl_FragColor=vec4(fogged(show(c)),1.); }` }));
      if (along) { o.rotation.y = Math.PI / 2; o.position.set(x, y, z + (bus ? 1.2 : 0.9)); } else o.position.set(x + 0.9, y, z); const w = bus ? 4.7 : 2.1; o.userData.at = along ? [x + w, z + 0.9] : [x + 0.9, z + w]; o.userData.gx = 1; cars.add(o);
      if (tex === 'taxi') { const l = new T3.Mesh(new T3.BoxGeometry(0.46, 0.13, 0.2), new T3.MeshBasicMaterial({ color: 0xffe9a0 })); l.position.set(0, 1.5, 2.2); o.add(l); }
    }
    busT ||= (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#101418'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#ffd36a'; g.font = '700 66px Galmuri11, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('99  구구역', 256, 52); const t = new T3.CanvasTexture(c); t.colorSpace = T3.NoColorSpace; return G.fogMat(new T3.MeshBasicMaterial({ map: t })); })();
    for (const [x, y, z, tex, along] of G.MAPS[MAP].CARS) if (tex.startsWith('bus') && along) for (const [q, a] of [[-0.01, Math.PI], [2.41, 0]]) { const m = new T3.Mesh(new T3.PlaneGeometry(1.7, 0.32), busT); m.position.set(x + 4.9, y + 2.83, z + q); m.rotation.y = a; cars.add(m); }
  }
  // 연기 고리: 두툼하고 가장자리가 풀어지는 도넛
  const ringG = new T3.TorusGeometry(0.24, 0.12, 14, 36), ringM = new Map(), ringOf = m => { if (!ringM.has(m)) ringM.set(m, new T3.ShaderMaterial({ uniforms: { col: { value: new V3(m.color.r, m.color.g, m.color.b) }, op: { value: m.opacity }, ...S, ...u }, transparent: true, depthWrite: false, vertexShader: `varying vec3 vN,vW,vP; varying float vD; uniform float time; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*normal); vec3 p=position+normal*sin(position.x*31.+time*3.)*sin(position.y*27.-time*2.)*.024; ${VERT} }`,
    fragmentShader: `uniform vec3 col; uniform float op,time; varying vec3 vN,vP; ${G.GLSL_FOG} ${HEAD} ${LIB()} void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); float a=atan(vP.y,vP.x)*.1591549,n=texture2D(noiT,vec2(a*2.,vP.z*1.5+time*.12)).r*.6+texture2D(noiT,vec2(a*5.,vP.z*3.-length(vP.xy)*2.-time*.2)).g*.5; float nv=abs(dot(N,V)); float al=smoothstep(.02,.5,nv+(n-.5)*.9)*smoothstep(.0,.35,nv)*mix(.45,1.,smoothstep(.4,2.,vD)); vec3 al2=mix(col*col,vec3(dot(col*col,vec3(.333))),step(abs(col.r-col.b),.1)); vec3 c=al2*(fxA*.76+fxS*1.06*sunVis(vW,vec3(0.),1.)*pow(clamp(dot(N,sunD)*.5+.55+(n-.5)*.5,0.,1.),2.)); if(col.b>col.r+.1||col.r>col.b+.2) c+=al2*.4; gl_FragColor=vec4(fogged(show(c)),al*op); }` })); return ringM.get(m); };

  // ---------- 그림자 ----------
  const lc = new T3.OrthographicCamera(), dc = new T3.OrthographicCamera(), half = new T3.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), plain = new T3.MeshBasicMaterial({ side: T3.DoubleSide, colorWrite: false }), v = new V3(), v2 = new V3();
  const depthRT = n => { const d = new T3.DepthTexture(n, n, T3.UnsignedIntType); d.compareFunction = T3.LessEqualCompare; d.magFilter = d.minFilter = T3.LinearFilter; return new T3.WebGLRenderTarget(n, n, { depthTexture: d, format: T3.RedFormat, generateMipmaps: false }); };
  let shRT, dyRT;
  function sunShadow() {
    if (u.sunC.value.lengthSq() < 0.001) { if (shRT) shRT.dispose(); shRT = depthRT(1); rd.setRenderTarget(shRT); rd.clear(); u.shS.value = shRT.depthTexture; return; }   // 건물과 나무의 그림자는 움직이지 않으니 한 번만 그린다
    const n = Math.min(fine ? 4096 : 2048, rd.capabilities.maxTextureSize), c = G.MAPS[MAP], [W, D] = c.SIZE; if (shRT) shRT.dispose(); shRT = depthRT(n); u.shPx.value.x = 1 / n; const far = Math.hypot(W, D) * 0.5 + 30; lc.position.set(W / 2, 0, D / 2).addScaledVector(u.sunD.value, far); lc.up.set(0, 0, -1); lc.lookAt(W / 2, 0, D / 2); lc.updateMatrixWorld();
    const b = [9e9, 9e9, -9e9, -9e9]; for (const x of [0, W]) for (const y of [0, 9]) for (const z of [0, D]) { v.set(x, y, z).applyMatrix4(lc.matrixWorldInverse); b[0] = Math.min(b[0], v.x); b[1] = Math.min(b[1], v.y); b[2] = Math.max(b[2], v.x); b[3] = Math.max(b[3], v.y); }
    [lc.left, lc.bottom, lc.right, lc.top] = b; lc.near = 1; lc.far = far * 2; lc.updateProjectionMatrix();
    const s = new T3.Scene(), mats = []; s.matrixWorldAutoUpdate = false; for (const o of [...c.group.children, ...cars.children]) { if (!o.isMesh || !o.visible || o.renderOrder === 4) continue; const k = o === tree ? treeD : o.userData.glass || o.material.transparent && o.userData.lm ? null : plain; if (k) mats.push([o, k]); }
    const list = mats.map(([o, k]) => { const m = new T3.Mesh(o.geometry, k); o.updateMatrixWorld(true); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.matrixWorld.copy(o.matrixWorld); m.frustumCulled = false; s.add(m); return m; });
    rd.setRenderTarget(shRT); rd.clear(); rd.render(s, lc); s.remove(...list); u.shS.value = shRT.depthTexture; u.shM.value.multiplyMatrices(half, lc.projectionMatrix).multiply(lc.matrixWorldInverse);
  }
  const casters = [];
  function actorShadow() {
    const r = 11; v.set(0, 0, -1).applyQuaternion(cam.quaternion); v.y = 0; v.normalize().multiplyScalar(7.5).add(cam.position); v.y = 1; dc.up.set(0, 0, -1); dc.position.copy(v).addScaledVector(u.sunD.value, 30); dc.lookAt(v); dc.left = dc.bottom = -r; dc.right = dc.top = r; dc.near = 1; dc.far = 60; dc.updateProjectionMatrix(); dc.updateMatrixWorld();
    const px = 2 * r / dyRT.width; v2.set(0, 0, 0).applyMatrix4(dc.matrixWorldInverse); v.set(v2.x - Math.round(v2.x / px) * px, v2.y - Math.round(v2.y / px) * px, 0).applyQuaternion(dc.quaternion); dc.position.add(v); dc.updateMatrixWorld();
    casters.length = 0; for (const o of scene.children) if (o.visible && o.userData.act && Math.hypot(o.position.x - cam.position.x, o.position.z - cam.position.z) < 22) o.traverseVisible(q => { if (q.userData.act) casters.push(q); });   // 새 물총에 달린 조각도 그림자 옷으로 갈아입힌다
    const vis = scene.children.map(o => o.visible); for (const o of scene.children) o.visible = false; for (const o of casters) { o.visible = true; o.userData.mat = o.material; o.material = o.userData.act.dmat(); }
    rd.setRenderTarget(dyRT); rd.clear(); rd.render(scene, dc); for (const o of casters) o.material = o.userData.mat; scene.children.forEach((o, i) => o.visible = vis[i]);
    u.dyM.value.multiplyMatrices(half, dc.projectionMatrix).multiply(dc.matrixWorldInverse);
  }
  // 발밑이 뜨지 않게 까는 동그란 그늘
  let blob;
  function blobs() {
    if (!blob) { blob = new T3.InstancedMesh(new T3.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T3.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 vU; void main(){ vU=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; void main(){ float r=1.-min(1.,length(vU)*2.); gl_FragColor=vec4(0.,0.,0.,r*r*.62); }' }), 40); blob.frustumCulled = false; blob.renderOrder = 1; scene.add(blob); }
    let n = 0; const m = new T3.Matrix4(), max = G.snipe.on ? 40 : 24; for (const o of scene.children) if (n < max && o.visible && o.userData.act && o.userData.blob !== 0) { const p = o.position, f = G.world.floorAt(p.x, p.z, p.y + 0.4), h = p.y - f; if (h > 1.6) continue; const s = (o.userData.blob || (o.userData.act.m === G.MODELS.hydrant ? 1.1 : 1.25) * o.scale.x) * (1 - h * 0.4); m.makeScale(s, 1, s).setPosition(p.x, f + 0.03, p.z); blob.setMatrixAt(n++, m); }
    blob.count = n; blob.instanceMatrix.needsUpdate = true;
  }

  // ---------- 젖은 바닥 기록: 물이 닿은 곳을 지도 그림에 칠하고 천천히 말린다 ----------
  let wetRT, wetS, wetC, wetI, dryM, dryT = 0; const splat = [];
  function wetInit() {
    wetC = new T3.OrthographicCamera(0, 52, 40, 0, -1, 1); wetS = new T3.Scene();
    wetI = new T3.InstancedMesh(new T3.PlaneGeometry(1, 1), new T3.ShaderMaterial({ transparent: true, depthTest: false, blending: T3.AdditiveBlending, uniforms: { noiT: u.noiT }, vertexShader: 'varying vec2 vU; varying vec2 vQ; void main(){ vU=uv-.5; vec4 w=instanceMatrix*vec4(position,1.); vQ=w.xy; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'uniform sampler2D noiT; varying vec2 vU,vQ; void main(){ float n=texture2D(noiT,vQ*.35).g; float a=1.-smoothstep(.12,.5,length(vU)+(n-.5)*.42); gl_FragColor=vec4(vec3(1.),a*.6); }' }), 64); wetI.frustumCulled = false; wetS.add(wetI);
    dryM = pass('void main(){ gl_FragColor=vec4(vec3(.0085),1.); }', {}); dryM.transparent = true; dryM.blending = T3.CustomBlending; dryM.blendEquation = T3.ReverseSubtractEquation; dryM.blendSrc = dryM.blendDst = T3.OneFactor; wetSize();
  }
  // 지도 크기에 맞춘다: 1미터에 16칸, 긴 지도는 8칸
  function wetSize() { const [W, D] = G.MAPS[MAP].SIZE, k = W * D > 3000 ? 8 : 16; if (!wetRT || wetRT.width !== W * k || wetRT.height !== D * k) { if (wetRT) wetRT.dispose(); wetRT = new T3.WebGLRenderTarget(W * k, D * k, { depthBuffer: false }); u.wetT.value = wetRT.texture; } wetC.right = W; wetC.top = D; wetC.updateProjectionMatrix(); u.mapS.value.set(W, D); wipe(); }
  const wipe = () => { rd.setRenderTarget(wetRT); rd.clear(); splat.length = 0; };
  gx.wet = (x, z, s) => { if (splat.length < 64) splat.push(x, z, s); };
  function wetStep(dt) {
    dryT += dt; if (dryT > 0.3) { dryT = 0; draw(dryM, wetRT); } if (!splat.length) return; const m = new T3.Matrix4(), k = splat.length / 3; for (let i = 0; i < k; i++) wetI.setMatrixAt(i, m.makeScale(splat[i * 3 + 2], splat[i * 3 + 2], 1).setPosition(splat[i * 3], splat[i * 3 + 1], 0)); splat.length = 0; wetI.count = k; wetI.instanceMatrix.needsUpdate = true; rd.setRenderTarget(wetRT); rd.render(wetS, wetC);
  }

  // ---------- 바닥 반사 ----------
  const rc = new T3.PerspectiveCamera(), cp = new T3.Vector4(), qv = new T3.Vector4(), plane = new T3.Plane(); let reRT;
  let PL = 0.11;
  // 비치는 높이는 발밑에서 가장 가까운 바닥을 따른다. 층이 있는 지도에서도 서 있는 층이 비친다
  function mirror() {
    const f = G.world.floorAt(cam.position.x, cam.position.z, cam.position.y - 1); let b = LOOK[MAP].pl[0]; for (const y of LOOK[MAP].pl) if (y <= f + 0.12) b = y; PL = u.plY.value = b;
    rc.position.set(cam.position.x, 2 * PL - cam.position.y, cam.position.z); rc.rotation.set(-cam.rotation.x, cam.rotation.y, -cam.rotation.z, 'YXZ'); rc.updateMatrixWorld(); rc.projectionMatrix.copy(cam.projectionMatrix); u.reM.value.copy(half).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
    // 바닥 아래쪽은 잘라 낸다
    plane.set(v.set(0, 1, 0), -PL - 0.03).applyMatrix4(rc.matrixWorldInverse); cp.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = rc.projectionMatrix.elements; qv.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(qv)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; rc.projectionMatrixInverse.copy(rc.projectionMatrix).invert();
    const on = u.reOn.value; u.reOn.value = 0; u.reT.value = black; blob.visible = false; dome.position.copy(rc.position); rd.setRenderTarget(reRT); rd.clear(); rd.render(scene, rc); blob.visible = true; dome.position.copy(cam.position); u.reOn.value = on; u.reT.value = reRT.texture;
  }

  // ---------- 물방울과 연기 ----------
  let fxOld, fxNew, trOld, trNew, jtOld, jtNew, velA;
  function fxInit() {
    const F = G.fx, g = F.pts.geometry; velA = new T3.BufferAttribute(new Float32Array(F.P.length * 4), 4); g.setAttribute('vel', velA); g.setAttribute('sd', new T3.BufferAttribute(new Float32Array(F.P.length).map(() => Math.random()), 1)); fxOld = F.pts.material;
    const max = Math.min(rd.getContext().getParameter(rd.getContext().ALIASED_POINT_SIZE_RANGE)[1], 1024);
    fxNew = new T3.ShaderMaterial({ uniforms: { hh: F.uH, ...S, ...u }, transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 col,vel; attribute vec2 sz; attribute float sd; uniform float hh; ${HEAD} varying vec4 vC,vR; varying float vS,vL,vK; varying vec3 vW,vE; varying float vD; void main(){ vC=col; vS=sz.y; vK=sd; vW=position; vec4 e=viewMatrix*vec4(position,1.); vD=-e.z; vE=normalize(mat3(viewMatrix)*sunD); gl_Position=projectionMatrix*e; float s=sz.x; bool drop=sz.y<.5, water=drop&&col.b>col.r+.02; vR=vec4(1.,0.,1.,0.);
          if(water){ vec2 q=(viewMatrix*vec4(vel.xyz,0.)).xy; float l=length(q); if(l>.01) vR.xy=q/l; float st=1.+min(l*.22,2.6); vR.z=st; s*=st*.95; vR.w=1.; } if(sz.y>.5&&sz.y<1.5) s*=1.5;
          gl_PointSize=clamp(s*projectionMatrix[1][1]*hh*.5/max(.1,-e.z),1.,min(${max.toFixed(1)},hh*(sz.y>1.5?.2:sz.y<.5?.12:.75))); vL=1.; vec3 p=(shM*vec4(position,1.)).xyz; if(sz.y>.5&&position.y<9.) vL=texture(shS,vec3(p.xy,p.z-.001)); }`,
      fragmentShader: `varying vec4 vC,vR; varying float vS,vL,vK; varying vec3 vE; uniform float time; ${G.GLSL_FOG} ${HEAD} ${LIB()} void main(){ vec2 p=gl_PointCoord-.5; p.y=-p.y; float a=vC.a; vec3 c=vC.rgb;
          if(vS>1.5){ float r=vK*6.28+time*(vK-.5)*5.; p=mat2(cos(r),sin(r),-sin(r),cos(r))*p; float w=.17*sqrt(max(0.,1.-4.*p.y*p.y))*(1.-p.y*.6); float x=abs(p.x+p.y*p.y*.35); if(x>w) discard; c*=.75+.5*smoothstep(.0,.03,x)-.3*step(.5,fract((p.y-x)*16.))*.35; c=show(c*c*(.55+.9*vL)); }
          else if(vS>.5){ float r0=length(p); if(r0>.5) discard; float an=vK*6.28+(vK-.5)*time*.5; vec2 q=mat2(cos(an),sin(an),-sin(an),cos(an))*p; vec2 o=vec2(vK*7.,vK*3.1); float n=texture2D(noiT,q*.42+o).r*.6+texture2D(noiT,q*1.05+o-time*.03).g*.45; float body=1.-smoothstep(.12,.5,r0+(.52-n)*.62); if(body<=.004) discard;
            float n2=texture2D(noiT,q*.42+o+vE.xy*vec2(1.,1.)*.05).r*.6+texture2D(noiT,q*1.05+o+vE.xy*.05-time*.03).g*.45; float z=sqrt(max(0.,.25-r0*r0))*2.; float li=clamp(dot(normalize(vec3(p*2.,z*.8+.15)),vE)*.5+.5+(n-n2)*2.6,0.,1.); vec3 al=c*c; vec3 s=al*(fxA+fxS*mix(.12,1.,vL)*li*li+dyn()); c=show(s); a*=body*1.15*smoothstep(.0,.25,vW.y+.05)*smoothstep(.35,1.3,vD); }
          else if(vR.w>.5){ p=vec2(dot(p,vR.xy),dot(p,vec2(-vR.y,vR.x))*vR.z)*2.; p.y/=1.-.35*p.x; float r=dot(p,p); if(r>1.) discard; vec3 n=vec3(vR.xy*p.x+vec2(-vR.y,vR.x)*p.y,sqrt(1.-r)); vec3 w=(vec4(n,0.)*viewMatrix).xyz, V=normalize(cameraPosition-vW); float F=.08+.92*pow(1.-n.z,2.5); vec3 up=env(reflect(-V,w),1.), th=env(refract(-V,w,.72),2.); vec3 s=mix(th*vec3(.7,.92,1.),up,F)+sunC*pow(max(dot(n,normalize(vE+vec3(0.,0.,1.))),0.),60.)*4.; c=show(s*1.1); a*=mix(.42,1.,F)+pow(max(dot(n,normalize(vE+vec3(0.,0.,1.))),0.),60.); a=min(a,1.); }
          else { float r=length(p); if(r>.5) discard; c*=1.25+.9*(1.-r*2.); a*=1.-smoothstep(.3,.5,r); }
          gl_FragColor=vec4(fogged(c),a); }` });
    trOld = F.trM.material; trNew = new T3.ShaderMaterial({ uniforms: { ...S, ...u }, transparent: true, depthWrite: false, side: T3.DoubleSide,
      vertexShader: `varying vec2 vQ; varying vec3 vC,vW,vSd; varying float vD,vI; ${HEAD} void main(){ mat4 m=instanceMatrix; vec3 o=(m*vec4(0.,0.,0.,1.)).xyz,ax=(m*vec4(0.,0.,1.,0.)).xyz; float th=length(m[0].xyz); vec3 s=normalize(cross(ax,cameraPosition-o)+1e-5); vQ=vec2(sign(position.x),position.z+.5); vec3 w=o+ax*(position.z*1.8-.4)+s*sign(position.x)*th*1.05*step(1e-5,th); vW=w; vSd=s; vC=instanceColor; vI=o.x+o.z; vec4 e=viewMatrix*vec4(w,1.); vD=-e.z; gl_Position=projectionMatrix*e; }`,
      fragmentShader: `varying vec2 vQ; varying vec3 vC,vSd; varying float vI; uniform float time; ${G.GLSL_FOG} ${HEAD} ${LIB()} void main(){ float n=texture2D(noiT,vec2(vQ.y*.55-time*2.6+vI*.3,vQ.x*.07+vI)).g, n2=texture2D(noiT,vec2(vQ.y*1.7-time*4.,vI*.7+vQ.x*.12)).b; float w=mix(.35,1.,smoothstep(0.,.75,vQ.y))*(1.-smoothstep(.9,1.,vQ.y)*.6)*(.55+n*.7); float x=abs(vQ.x)/w; if(x>1.) discard; vec3 V=normalize(cameraPosition-vW), N=normalize(vSd*vQ.x/w+V*sqrt(1.-x*x)+vec3(0.,n2-.5,0.)*.7); float F=.1+.9*pow(1.-max(dot(N,V),0.),2.); vec3 c=mix(mix(vC*vC,vec3(.75),.72)*.5+env(refract(-V,N,.75),2.)*.45,env(reflect(-V,N),1.)*1.2,F)+sunC*(pow(max(dot(N,normalize(V+sunD)),0.),70.)*3.+smoothstep(.6,.75,n2)*.55); gl_FragColor=vec4(fogged(show(c)),clamp(.22+F*.6+n2*.4,0.,.9)*smoothstep(0.,.4,vQ.y)*(1.-smoothstep(.55,1.,x))); }` });
  }
  // 벽에 튄 물 자국: 짙게 젖고 아래로 흘러내린다
  let dcOld, dcNew; const stain = () => dcNew ||= new T3.ShaderMaterial({ uniforms: { ...S, ...u }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 vU; varying vec3 vW; varying float vK; void main(){ mat4 m=instanceMatrix; vec3 o=(m*vec4(0.,0.,0.,1.)).xyz,n=normalize(cross(m[0].xyz,m[1].xyz)+1e-6),r=normalize(cross(vec3(0.,1.,0.),n)+1e-6); float s=length(m[0].xyz); vU=position.xy*2.; vK=fract(o.x*3.1+o.y*7.7+o.z*5.3); vec3 w=o+r*position.x*s*2.4+vec3(0.,1.,0.)*(position.y*3.4-.7)*s; if(abs(n.y)>.5) w=(m*vec4(position,1.)).xyz; vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader: `varying vec2 vU; varying vec3 vW; varying float vK; ${HEAD} void main(){ float n=texture2D(noiT,vU*.16+vK).g,d=texture2D(noiT,vec2(vU.x*.55+vK*5.,vK)).b; vec2 p=vU-vec2(0.,.4); float a=1.-smoothstep(.2,.62,length(p*vec2(1.,1.35))+(n-.5)*.7); float run=smoothstep(.5,.62,d)*(1.-smoothstep(.15,.5,abs(vU.x)))*step(vU.y,.4)*smoothstep(-1.,-.2,vU.y+(d-.5)); a=max(a,run*.85); gl_FragColor=vec4(.02,.03,.04,a*.3); }` });
  // 바닥분수
  let fnM; const fount = () => fnM ||= new T3.ShaderMaterial({ uniforms: { ...S, ...u }, transparent: true, depthWrite: false, side: T3.DoubleSide, vertexShader: `varying vec2 vU; varying vec3 vN,vW; varying float vD,vH; void main(){ vU=uv; vN=normal; vH=length(modelMatrix[1].xyz); vec3 p=position; p.xz*=1.3+.5*(1.-uv.y); ${VERT} }`,
    fragmentShader: `varying vec2 vU; varying vec3 vN; varying float vH; uniform float time; ${G.GLSL_FOG} ${HEAD} ${LIB()} void main(){ float n=texture2D(noiT,vec2(vU.x*.5,vU.y*vH*.32-time*1.5)).g,m=texture2D(noiT,vec2(vU.x*1.5+.3,vU.y*vH*.8-time*2.3)).b; vec3 V=normalize(cameraPosition-vW),N=normalize(vN+vec3(n-.5,0.,m-.5)*1.6); float nv=abs(dot(normalize(vN),V)),F=.1+.9*pow(1.-abs(dot(N,V)),2.); vec3 c=mix(vec3(.45,.62,.7),env(reflect(-V,N),1.),F)+sunC*sunC*smoothstep(.5,.75,m)*.8+pow(max(dot(N,normalize(V+sunD)),0.),40.)*2.; gl_FragColor=vec4(fogged(show(c)),clamp((.35+smoothstep(.38,.7,n)*.6)*smoothstep(0.,.35,nv)*(1.-smoothstep(.75,1.,vU.y)*.7),0.,.92)); }` });

  // ---------- 마무리: 번지는 빛, 색, 톤 ----------
  let main, bA, bB, brM, blM, enM;
  function target(w, h) {
    const L = LEVEL[gx.lv], ok = rd.extensions.has('EXT_color_buffer_float') || rd.extensions.has('EXT_color_buffer_half_float'), type = ok ? T3.HalfFloatType : T3.UnsignedByteType; for (const r of [main, bA, bB, reRT]) if (r) r.dispose();
    main = new T3.WebGLRenderTarget(w, h, { type, samples: L.aa, generateMipmaps: false }); const q = [Math.max(2, w >> 3), Math.max(2, h >> 3)]; bA = new T3.WebGLRenderTarget(...q, { type, depthBuffer: false }); bB = bA.clone(); reRT = L.re ? new T3.WebGLRenderTarget(Math.round(w * L.re), Math.round(h * L.re), { type }) : null; u.reOn.value = L.re ? 1 : 0; u.reT.value = black;
    if (!dyRT || dyRT.width !== L.dy) { if (dyRT) dyRT.dispose(); dyRT = depthRT(L.dy); u.dyS.value = dyRT.depthTexture; u.shPx.value.y = 1 / L.dy; } u.dyOn.value = 1;
    if (!brM) {
      brM = pass('uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++) for(int j=0;j<4;j++){ vec3 q=min(texture2D(t,vU+(vec2(i,j)-1.5)*px*2.).rgb,vec3(4.)); float l=max(q.r,max(q.g,q.b)); c+=q*smoothstep(.93,1.35,l); } gl_FragColor=vec4(c/16.,1.); }', { t: { value: null }, px: { value: new T3.Vector2() } });
      blM = pass('uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,vU).rgb*.2; for(float i=1.;i<6.;i++){ float w=.8*exp(-i*i*.09)/6.6; c+=(texture2D(t,vU+d*i*1.5).rgb+texture2D(t,vU-d*i*1.5).rgb)*w; } gl_FragColor=vec4(c,1.); }', { t: { value: null }, d: { value: new T3.Vector2() } });
      enM = pass(`uniform sampler2D t,b; uniform float bl,ex; void main(){ vec3 c=(texture2D(t,vU).rgb+texture2D(b,vU).rgb*bl)*ex; float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.18); c=(c-.45)*1.12+.47; c+=mix(vec3(-.012,.0,.02),vec3(.022,.008,-.016),smoothstep(.15,.85,l)); vec3 k=max(c,0.); c=mix(k,1.-.26*exp(-(k-.74)/.26),step(.74,k)); vec2 q=vU-.5; c*=1.-dot(q,q)*.42; c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, b: { value: null }, bl: { value: 0.55 }, ex: { value: 1 } });
    }
    brM.uniforms.t.value = main.texture; brM.uniforms.px.value.set(1 / w, 1 / h); enM.uniforms.t.value = main.texture; enM.uniforms.b.value = L.bl ? bA.texture : black;
  }

  // ---------- 켜고 끄기 ----------
  let old = [], made = false; const SET = {};   // SET: 지도마다 만들어 둔 나무와 자동차
  gx.init = (r, s, c) => { rd = r; scene = s; cam = c; gx.cam = c; gx.dead = !rd.capabilities.isWebGL2; };
  // 화질 설정과 기기에 맞는 첫 칸. q: 0 낮음, 1 보통, 2 높음
  gx.start = q => { const t = window.GUGU_TIER; gx.want = t !== undefined ? t : G.input.touch ? [6, 3, 2][q] : [4, 1, 0][q]; gx.lv = gx.want; slow = was = 0; keep = false; };
  gx.px = () => gx.on ? LEVEL[gx.lv].px : 0;
  function skins(only, wait) {
    const L = G.MAPS[MAP].group.children.filter(o => o.userData.lm && !(only && o.userData.hi && !only.includes(o.userData.tex))).map(o => [o, worldMat(o.userData.tex, o.userData.glass, o.userData.lm)]);
    const map = MAP, put = () => { for (const [o, m] of L) { if (o.userData.hi) o.userData.hi.dispose(); o.userData.hi = m; o.userData.lo ||= o.material; if (gx.on && MAP === map) o.material = m; } }; if (!wait) return put(); return [L.map(([o, m]) => Object.create(o, { material: { value: m } })), put];
  }
  // 고운 그림은 그 지도에 나오는 것만 받는다. 못 받으면 예전 그림을 부드럽게 해서 쓴다
  const got = {}; const one = k => got[k] ||= new Promise(ok => { const s = document.createElement('script'); s.onload = () => { const i = new Image(), q = window.GUGU_T2 && window.GUGU_T2[k]; if (!q) return ok(); i.onload = () => { const c = new T3.CanvasTexture(i); c.wrapS = c.wrapT = T3.RepeatWrapping; c.anisotropy = fine ? 8 : 3; c.colorSpace = T3.NoColorSpace; NEW[k] = c; if (k === 'marble') NEW.white = c; delete window.GUGU_T2[k]; ok(k); }; i.onerror = () => ok(); i.src = q; }; s.onerror = () => { got[k] = null; ok(); }; s.src = 'assets/t2/' + k + '.js'; document.head.append(s); });
  gx.fetch = name => { if (!G.MAPS[name] || !LOOK[name] || gx.dead || gx.lv >= LEVEL.length) return Promise.resolve(); const t = new Set(); for (const o of G.MAPS[name].group.children) if (o.userData.lm) { const k = o.userData.tex; t.add(k === 'white' ? 'marble' : k === 'cross' ? 'asphalt' : k); } return Promise.all([...t].filter(k => HAVE.includes(k) && !NEW[k]).map(one)); };
  // 불러오는 화면에서 잠깐만 기다린다. 늦게 오면 하는 도중에 갈아 끼운다
  // 오프닝 뒤에서 바깥을 준비할 때(game.js의 outside)는 넉넉히 기다린다: 검은 화면이면 8초, 엘리베이터에 탔으면 4.5초쯤
  gx.wait = () => new Promise(ok => { let t = 0; const k = setInterval(() => { t += G.hurry() ? 0.045 : 0.025; if (t > 2) { clearInterval(k); ok(); } }, 100); });
  gx.ready = name => Promise.race([gx.fetch(name), new Promise(ok => setTimeout(ok, 2500))]);
  function late(name) { gx.dressed = gx.fetch(name).then(async k => { k = k && k.filter(Boolean); if (!k || !k.length || !SET[name] || MAP !== name) return; if (k.includes('marble')) k.push('white'); if (k.includes('asphalt')) k.push('cross'); const [L, put] = skins(k, true); await compile(L, cam, scene); put(); }); }   // 셰이더가 다 된 뒤에 갈아입힌다(하는 도중에 멈칫하지 않게)
  gx.enter = st => {
    const want = LOOK[G.MAP] && !gx.dead && gx.lv < LEVEL.length; if (!want) return gx.leave();
    if (gx.on && MAP !== G.MAP) hush(); MAP = G.MAP; const k = { ...LOOK[MAP], ...st.look }, M = G.MAPS[MAP].group;
    fine = made ? fine : gx.lv < 3; const dark = st.sun[0] + st.sun[1] + st.sun[2] < 0.1, l = Math.hypot(...st.dir); u.sunD.value.set(...(dark ? [0.22, 0.96, 0.16] : st.dir.map(v => v / l))); u.sunC.value.set(...st.sun); const F = G.MAPS[MAP].FOUNT; F ? u.fnt.value.set(F.x, F.r, F.z) : u.fnt.value.set(-99, 0.01, -99);
    u.pudK.value = k.pud; u.wetK.value = k.wet; u.shK.value = k.sh || 0; u.litK.value = k.lit || 0; u.gloK.value = k.glo || 0; u.fxA.value.set(...(k.a || [0.42, 0.48, 0.56])); u.fxS.value.set(...(k.s || [1.2, 1.12, 0.98])); PL = u.plY.value = k.pl[0];
    if (!made) { u.shS.value = u.dyS.value = noShadow; u.reT.value = black; u.noiT.value = noise(); wetInit(); fxInit(); made = true; } sky(k.sky);
    if (!SET[MAP]) { const foli = M.children.filter(o => o.userData.leaf || o.userData.car); trees(); garage(); SET[MAP] = { tree, cars, foli }; skins(); } ({ tree, cars } = SET[MAP]);
    gx.on = true; for (const o of M.children) { if (o.userData.hi) o.material = o.userData.hi; if (o.renderOrder === 4) { o.userData.lo ||= o.material; o.material = fount(); } } for (const o of SET[MAP].foli) o.visible = false; dome.visible = cars.visible = true; if (tree) tree.visible = true;
    gx.relight = () => { for (const o of cars.children) if (o.userData.at) { const L = [0, 0, 0]; G.lightAt(...o.userData.at, L); o.material.uniforms.amb.value.set(...L.map((q, i) => Math.max(dark || k.sh ? 0.2 : 0.42, q - st.sun[i] * 0.75 * G.sunK) ** 2 * 1.25)); } }; gx.relight(); G.sky.visible = false; dcOld ||= G.fx.dcM.material; G.fx.dcM.material = stain(); G.fx.pts.material = fxNew; G.fx.trM.material = trNew; if (blob) blob.visible = true;
    for (const a of G.actors) a.skin(); sunShadow(); wetSize(); rd.setRenderTarget(null); G.resize(); G.canvas.style.imageRendering = 'auto'; late(MAP);
    const n = G.STAGES[G.ORDER[G.ORDER.indexOf(G.STAGES.indexOf(st)) + 1]]; if (n) setTimeout(() => gx.fetch(n.map), 9000);   // 다음 단계 그림을 미리 받아 둔다
  };
  // 지도 하나를 예전 모습으로 돌려놓는다
  function hush() { const q = SET[MAP]; if (!q) return; for (const o of G.MAPS[MAP].group.children) if (o.userData.lo) o.material = o.userData.lo; for (const o of q.foli) o.visible = true; q.cars.visible = false; if (q.tree) q.tree.visible = false; }
  gx.leave = () => {
    gx.relight = gx.dressed = null; if (!made || !gx.on) { gx.on = false; return; } gx.on = false; hush(); dome.visible = false; if (blob) blob.visible = false; G.sky.visible = true; G.fx.dcM.material = dcOld; G.fx.pts.material = fxOld; G.fx.trM.material = trOld; for (const r of [main, bA, bB, reRT]) if (r) r.dispose(); main = reRT = null; for (const a of G.actors) a.skin(); rd.setRenderTarget(null); G.resize(); G.canvas.style.imageRendering = '';
  };
  // 느리면 한 칸씩 내린다. 잠깐 끊기는 것은 봐준다
  // 내려도 빨라지지 않으면(배터리 절약으로 30번만 그리는 폰) 그림 탓이 아니니 되돌리고 그대로 둔다
  let slow = 0, last = 0, avg = 16, calm = 0, was = 0, keep = false;
  function pace(now) {
    const d = now - last; last = now; if (keep || d > 250 || d <= 0 || window.GUGU_TIER !== undefined) return; if (!G.playing || gx.busy) { calm = slow = 0; return; } if ((calm += d) < 2500) { avg = d; return; } avg += (d - avg) * 0.03; slow = avg > 23 ? slow + d : Math.max(0, slow - d * 2); if (slow < 2200) return; slow = 0; calm = 0; if (was && avg > was * 0.93 && was < 36) { keep = true; gx.lv--; return G.resize(); } was = avg; gx.lv++; if (gx.lv >= LEVEL.length) gx.leave(); else G.resize();
  }
  // 처음 그리는 순간에 셰이더를 한꺼번에 만드느라 화면이 몇 초씩 굳는다. 그래서 불러오는 동안 미리 만든다(되는 기기에서는 뒤에서 만들어 막대와 터치가 멈추지 않는다)
  // 오프닝에서 바깥을 아직 그리지 않을 때 지도와 하늘을 감춘다
  gx.veil = v => { G.MAPS[G.MAP].group.visible = !v; if (dome) dome.visible = !v && gx.on; if (G.sky) G.sky.visible = !v && !gx.on; };
  gx.dressed = gx.relight = null; gx.busy = false;   // busy: 오프닝 뒤에서 바깥을 준비하는 동안에는 느려도 화질을 안 내린다
  const nap = ms => new Promise(ok => setTimeout(ok, ms)), onto = () => rd.setRenderTarget(gx.on ? main : null);
  async function compile(L, c, s) {
    onto(); const ms = rd.compile({ traverse: f => L.forEach(f), traverseVisible() {} }, c, s), end = performance.now() + 8000; rd.setRenderTarget(null);   // 기다리는 동안 그리는 화면이 작은 도화지로 새지 않게
    for (;;) { for (const m of ms) { const p = rd.properties.get(m).currentProgram; if (!p || p.isReady()) ms.delete(m); } if (!ms.size || performance.now() > end) return; await nap(16); }
  }
  // 그래픽칩이 밀린 일을 끝낼 때까지 기다린다. 화면은 붙잡지 않는다
  gx.settle = async () => { const gl = rd.getContext(); if (!gl.fenceSync) return nap(0); const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), end = performance.now() + 4000; gl.flush(); do await nap(4); while (gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() < end); gl.deleteSync(f); };
  // 그런 다음 작은 도화지에 하나씩 나눠 그려 본다. 기기에 따라서는 정말로 그릴 때 만드는 것도 있고, 그림이 그래픽칩으로 올라가는 일도 여기서 끝난다
  // list: [장면, 카메라, 숨은 것까지, 카메라를 놓는 일]
  const seen = new Set(), tmpS = new T3.Scene(); tmpS.matrixWorldAutoUpdate = false;
  gx.warm = async (list, step = () => {}) => {
    if (gx.on) { for (const q of G.actors) q.skin(); wetStep(0.001); blobs(); actorShadow(); }   // 그림자 그림이 준비돼 있어야 그려진다
    const T = gx.on ? [main.samples, ...(reRT && main.samples ? [0] : [])].map(n => new T3.WebGLRenderTarget(128, 64, { type: main.texture.type, samples: n, generateMipmaps: false })) : [new T3.WebGLRenderTarget(128, 64)], all = [];   // 두 번째는 바닥에 비친 모습을 그리는 도화지와 같은 것
    for (const [s, c, hid, put] of list) { const L = [], add = o => { if (o.material && o.geometry && !o.isScene) L.push(o); }; hid ? s.traverse(add) : s.traverseVisible(add); s.updateMatrixWorld(); await compile(L, c, s); for (const o of L) all.push([o, c, put]); }
    let n = 0, k = 0, many = 2; const end = performance.now() + 15000; for (const [o, c, put] of all) {
      n++; if (performance.now() > end) break; if (!o.parent) continue; const m = o.material, p = rd.properties.get(m).currentProgram, q = m.uniforms && m.uniforms.map && m.uniforms.map.value || m.map, id = (p ? p.id : m.uuid) + '|' + m.side + m.blending + m.transparent + (q ? q.uuid : ''); if (seen.has(id)) continue; seen.add(id);
      const v = o.visible, f = o.frustumCulled; if (put) put(); o.visible = true; o.frustumCulled = false; tmpS.children = [o]; for (const t of T) { rd.setRenderTarget(t); rd.render(tmpS, c); } tmpS.children = []; o.visible = v; o.frustumCulled = f;
      if (++k >= many) { rd.setRenderTarget(null); const at = performance.now(); await gx.settle(); k = 0; many = performance.now() - at < 12 ? Math.min(16, many * 2) : Math.max(1, many >> 1); step(n / all.length); }
    }
    for (const t of T) t.dispose(); rd.setRenderTarget(null);
  };
  gx.size = (w, h) => { if (gx.on) target(w, h); };
  let tick = 0, lastT = 0;
  gx.render = (vs, vc, gun) => {
    if (gx.bad) { gx.bad = false; gx.dead = true; gx.leave(); return false; } pace(performance.now()); if (!gx.on) return false;
    const P = G.fx.P, a = velA.array, t = S.time.value, dt = Math.min(0.1, Math.max(0, t - lastT)); lastT = t; for (let i = 0, k = 0; i < P.length; i++, k += 4) { const o = P[i]; if (o.life > 0) { a[k] = o.vx; a[k + 1] = o.vy; a[k + 2] = o.vz; } } velA.needsUpdate = true; for (const r of G.haz.rings) if (r.m.material.isMeshBasicMaterial) { r.m.material = ringOf(r.m.material); r.m.geometry = ringG; }
    u.sunV.value.copy(u.sunD.value).transformDirection(cam.matrixWorldInverse); dome.position.copy(cam.position); const L = LEVEL[gx.lv]; cam.updateMatrixWorld(); for (const q of G.actors) q.skin(); wetStep(dt); blobs(); actorShadow(); if (reRT && tick++ % L.ev === 0) mirror();
    rd.setRenderTarget(main); rd.clear(); rd.render(scene, cam); if (gun) { rd.clearDepth(); rd.render(vs, vc); }
    if (L.bl) { draw(brM, bA); blM.uniforms.t.value = bA.texture; blM.uniforms.d.value.set(1 / bA.width, 0); draw(blM, bB); blM.uniforms.t.value = bB.texture; blM.uniforms.d.value.set(0, 1 / bA.height); draw(blM, bA); }
    enM.uniforms.ex.value = LOOK[MAP].ex || 1; draw(enM, null); return true;
  };

  // ---------- 비둘기와 사람, 총 ----------
  // 꼭짓점마다 부드러운 방향을 프레임별로 한 번만 계산해 둔다
  gx.normals = (m, f) => {
    m.nor ||= []; if (m.nor[f]) return m.nor[f]; const p = m.frames[f], ix = m.idx, n = m.nv;
    if (!m.weld) { const h = new Map(), q = m.frames[0], w = m.weld = new Uint16Array(n); for (let i = 0; i < n; i++) { const k = Math.round(q[i * 3] * 400) + ',' + Math.round(q[i * 3 + 1] * 400) + ',' + Math.round(q[i * 3 + 2] * 400); let o = h.get(k); if (o === undefined) h.set(k, o = i); w[i] = o; } }
    const w = m.weld, a = new Float32Array(n * 3), o = new Int8Array(n * 4); for (let i = 0; i < ix.length; i += 3) { const A = ix[i] * 3, B = ix[i + 1] * 3, C = ix[i + 2] * 3, x1 = p[B] - p[A], y1 = p[B + 1] - p[A + 1], z1 = p[B + 2] - p[A + 2], x2 = p[C] - p[A], y2 = p[C + 1] - p[A + 1], z2 = p[C + 2] - p[A + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; for (let k = 0; k < 3; k++) { const q = w[ix[i + k]] * 3; a[q] += x; a[q + 1] += y; a[q + 2] += z; } }
    for (let i = 0; i < n; i++) { const q = w[i] * 3, l = Math.hypot(a[q], a[q + 1], a[q + 2]) || 1; o[i * 4] = a[q] / l * 127; o[i * 4 + 1] = a[q + 1] / l * 127; o[i * 4 + 2] = a[q + 2] / l * 127; } return m.nor[f] = new T3.BufferAttribute(o, 4, true);
  };
  gx.actorMat = (U, vert, bone, view) => new T3.ShaderMaterial({
    uniforms: { ...U, ...u, map: { value: gx.soft(U.map.value) } }, side: T3.DoubleSide,
    vertexShader: vert.replace('void main(){', 'attribute vec4 nA,nB; varying vec3 vN; void main(){').replace('vec4 w=', 'vN=normalize(mat3(modelMatrix)*mix(nA.xyz,nB.xyz,k)); vec4 w='),
    fragmentShader: `uniform sampler2D map; uniform vec3 lit,tint,sunV; uniform vec4 flash; uniform float wet,zap,gho,time,sunK; varying vec2 vU; varying vec3 vP,vN; ${G.GLSL_FOG} ${HEAD} ${LIB()} ${bone}
      void main(){ if(gho>0.&&fract(sin(dot(floor(gl_FragCoord.xy/2.),vec2(12.99,78.23))+floor(time*12.))*43758.5)<gho) discard; vec3 V=normalize(${view ? '-vW' : 'cameraPosition-vW'}), fl=normalize(cross(dFdx(vW),dFdy(vW))), n=normalize(vN); if(dot(fl,n)<0.) fl=-fl; n=normalize(mix(n,fl,${view ? '.2' : '.12'})); if(dot(n,V)<-.15) n=-n; vec3 L=${view ? 'sunV' : 'sunD'};
        vec4 t=texture2D(map,vU); vec3 alb=t.rgb*tint; alb*=alb; { float st=1./900., h=t.g, hx=texture2D(map,vU+vec2(st,0.)).g, hy=texture2D(map,vU+vec2(0.,st)).g; n=normalize(n+${view ? '0.' : '1.'}*vec3(h-hx,h-hy,hx-h)*.5); }
        vec3 sun=sunC*sunC*1.75, amb=max(lit-sunC*sunK*.72,vec3(.3)); amb=amb*amb*1.3; float vis=${view ? 'sunK' : 'sunVis(vW,n,sunK)'}, nl=dot(n,L), up=${view ? 'n.y' : 'n.y'}; vec3 a=amb*(.62+.42*up)+sun*sunK*.06*(1.-up)*vec3(1.,.9,.75);
        float nv=max(dot(n,V),0.), rim=pow(1.-nv,3.); alb*=1.-.45*wet; vec3 c=alb*(a+sun*vis*(max(nl,0.)*.92+max(nl*.5+.3,0.)*.1)+dyn()*1.3); c+=(amb*.5+sun*vis*max(nl+.35,0.)*.35)*rim*(.12+alb*.8);
        vec3 H=normalize(V+L); vec3 q=reflect(-V,n); ${view ? 'q=(vec4(q,0.)*mat4(1.)).xyz;' : ''} float F=.04+.9*pow(1.-nv,4.); float gs=${view ? '.55' : '.08+wet*.85'}; c=mix(c,env(vec3(q.x,abs(q.y),q.z),mix(4.5,2.,gs))*(.35+.65*sunK),F*gs); c+=sun*max(vis,.12*wet)*(pow(max(dot(n,H),0.),mix(18.,110.,gs))*gs*gs*2.2);
        if(wet>.02){ vec2 g=vP.xy*vec2(46.,26.)+vec2(0.,time*1.1); vec2 i=floor(g); float h=fract(sin(dot(i,vec2(41.3,289.1)))*43758.5); vec2 d=fract(g)-.5-(vec2(h,fract(h*7.))-.5)*.5; float b=smoothstep(.24,.05,length(d))*step(1.-wet*.38,h); c+=b*(sun*(.25+vis*.75)*smoothstep(-.1,.2,dot(d,normalize(vec2(-.4,1.))))*.4+amb*.1); }
        vec3 o=show(c); o=mix(o,flash.rgb,flash.a); if(zap>.5) o=mix(vec3(.02,.05,.2),vec3(1.2,1.5,1.6),bone(n)); else if(zap>0.) o=o*.6+vec3(.15,.4,.75); gl_FragColor=vec4(${view ? 'o' : 'fogged(o)'},1.); }`,
  });
  const softs = new Map(); gx.soft = t => { if (!softs.has(t)) { const c = t.clone(); c.magFilter = T3.LinearFilter; c.minFilter = T3.LinearMipmapLinearFilter; c.anisotropy = 2; c.needsUpdate = true; softs.set(t, c); } return softs.get(t); };
  gx.depthMat = (U, vert) => new T3.ShaderMaterial({ uniforms: U, side: T3.DoubleSide, colorWrite: false, vertexShader: vert, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' });
})();
