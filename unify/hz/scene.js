// 조로 홈 스크롤 장면: 0~1 스크롤 값(p) 하나로 카메라·건물·글자·Z 베기가 모두 움직인다
{
const $ = s => document.querySelector(s), root = document.documentElement;
const still = () => root.classList.remove('hz-on', 'hz-in', 'hz-hide');

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const io = t => t * t * (3 - 2 * t), out = t => 1 - Math.pow(1 - t, 3), inn = t => t * t * t;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

let R; try { if (window.THREE) R = new THREE.WebGLRenderer({ canvas: $('#hzC'), alpha: true, antialias: false, powerPreference: 'high-performance' }); } catch (e) {}
if (!root.classList.contains('hz-on')) {} else if (!R || !R.capabilities.isWebGL2) still(); else start();

async function start() {
 const LIME = new THREE.Color(.565, 1, .047), FOG = new THREE.Color(.008, .012, .012);
 const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .1, 900);
 const coarse = matchMedia('(pointer:coarse)').matches; let dpr = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 1.75);
 const TZ = -200, W = 26, H = 48, NC = 12, NF = 11, CW = W / NC, FH = H / NF, YC = 6 * FH, DEP = 11;   // 가운데 건물
 const M4 = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();
 const box = new THREE.BoxGeometry(1, 1, 1);
 const put = (m, i, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => m.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S3.set(sx, sy, sz)));

 // ── 하늘
 scene.add(new THREE.Mesh(new THREE.SphereGeometry(700, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 d;void main(){float h=normalize(d).y;gl_FragColor=vec4(mix(vec3(.022,.034,.026),vec3(.002,.003,.004),smoothstep(-.02,.34,h)),1.);}' })));

 // ── 도시: 창문은 셰이더가 그린다
 const list = [];
 for (let z = 120; z > -330; z -= 15) for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
  if (k === 0 && z < TZ + 22 && z > TZ - 30) continue;
  const w = 10 + rnd() * 4, d = 10 + rnd() * 3.5, tall = rnd() < .14 ? 34 : 0, h = (k ? 14 : 18) + rnd() * 26 + tall + (z < TZ - 30 ? 14 : 0);
  if (z < TZ - 26 && k === 0) list.push([s * 7.5, h, z, 14, d]); else list.push([s * (13.5 + w / 2 + k * 15.5), h, z + rnd() * 3, w, d]);
 }
 const cityG = box.clone(), sd = new Float32Array(list.length), sc = new Float32Array(list.length * 3);
 const cityV = 'attribute float aS;attribute vec3 aC;varying vec3 l,n;varying float s,dd;void main(){l=(position+vec3(0.,.5,0.))*aC;n=normal;s=aS;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vec4 v=viewMatrix*w;dd=-v.z;gl_Position=projectionMatrix*v;}';
 const cityF = `varying vec3 l,n;varying float s,dd;uniform float dim;uniform vec3 fog;
 float h(vec2 p){p=fract(p*vec2(123.34,456.21)+s);p+=dot(p,p+45.32);return fract(p.x*p.y);}
 void main(){vec3 c=vec3(.012,.015,.016);
  if(abs(n.y)<.5){vec2 g=(abs(n.x)>.5?vec2(l.z,l.y):vec2(l.x,l.y))/vec2(1.45,2.1)+60.,f=fract(g),i=floor(g);vec2 a=fwidth(g);
   vec2 e=max(a,vec2(.03));vec2 b=smoothstep(vec2(.14,.24)-e,vec2(.14,.24)+e,f)*(1.-smoothstep(vec2(.86,.8)-e,vec2(.86,.8)+e,f));
   float r=h(i),row=step(.86,h(vec2(3.,i.y)));float on=step(.66-row*.45,r)*(.35+.65*h(i+7.));
   vec3 t=mix(vec3(1.,.66,.34),vec3(.62,.8,1.),step(.55,h(vec2(s*9.,i.y))));t=mix(t,vec3(.565,1.,.047),step(.972,h(i+31.)));
   float far=smoothstep(.45,1.1,max(a.x,a.y));c+=mix(t*on*b.x*b.y,vec3(.16,.13,.09),far)*1.05;c+=vec3(.012)*step(.93,f.y);}
  float k=1.-exp(-pow(dd*.0062,2.));gl_FragColor=vec4(mix(c,fog,k)*dim,1.);}`;
 const mkCity = dim => { const m = new THREE.InstancedMesh(cityG, new THREE.ShaderMaterial({ vertexShader: cityV, fragmentShader: cityF, side: THREE.DoubleSide, uniforms: { dim: { value: dim }, fog: { value: FOG } } }), list.length); list.forEach((b, i) => { put(m, i, b[0], b[1] / 2, b[2], b[3], b[1], b[4]); sd[i] = rnd(); sc.set([b[3], b[1], b[4]], i * 3); }); m.frustumCulled = false; return m; };
 const real = new THREE.Group(), mirror = new THREE.Group(); mirror.scale.y = -1; scene.add(real, mirror);
 real.add(mkCity(1)); cityG.setAttribute('aS', new THREE.InstancedBufferAttribute(sd, 1)); cityG.setAttribute('aC', new THREE.InstancedBufferAttribute(sc, 3)); mirror.add(mkCity(.5));
 const road = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshBasicMaterial({ color: new THREE.Color(.006, .008, .008), transparent: true, opacity: .74 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -100); scene.add(road);

 // ── 길가 불빛과 차
 const lamps = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial(), 150);
 for (let i = 0; i < 150; i++) { const s = i % 2 ? 1 : -1, z = 120 - (i >> 1) * 4; put(lamps, i, s * 11.2, .12, z, .16, .16, 2.2); lamps.setColorAt(i, z < TZ + 12 ? C.set(0) : (i >> 1) % 5 ? C.setRGB(.5, .55, .5) : C.copy(LIME).multiplyScalar(1.6)); } lamps.frustumCulled = false; scene.add(lamps);

 // ── 판정 간판 (세로)
 try { await Promise.race([Promise.all([document.fonts.load('900 80px "JZ Scene"', '무조건가세요비추예조보고다시생각해스펙직무사전투잡이연봉퇴근행합격칼역재무인사구매타로')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
 const sign = (txt, on) => { const n = txt.length, c = document.createElement('canvas'); c.width = 128; c.height = 40 + n * 112; const g = c.getContext('2d');
  g.fillStyle = on ? '#c6ff3d' : '#0b0b0b'; g.fillRect(0, 0, 128, c.height); if (!on) { g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(8, 8, 112, c.height - 16); }
  g.fillStyle = on ? '#0b0b0b' : '#fff'; g.font = '900 88px "JZ Scene","Noto Sans KR","Malgun Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...txt].forEach((t, i) => g.fillText(t, 64, 80 + i * 112));
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return [t, c.height / 128]; };
 const words = [['가세요', 1], ['비추예요', 0], ['조건보고가세요', 0], ['무조건가세요', 1], ['다시생각해요', 0], ['직무사전', 1], ['투잡', 0], ['이직', 0], ['연봉', 1], ['스펙보고', 0]];
 words.forEach(([w, on], i) => { const [t, r] = sign(w, on), wd = 2.7, m = new THREE.Mesh(new THREE.PlaneGeometry(wd, wd * r), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, color: on ? 0xffffff : 0xdddddd }));
  m.position.set((i % 2 ? 1 : -1) * 11.4, 9 + wd * r / 2 + (i % 3), 62 - i * 20); real.add(m); mirror.add(m.clone()); });

 const traffic = window.zorroCars({ scene, mirror, FOG }), aim = new THREE.Raycaster(), mouse = new THREE.Vector2(9, 9); traffic.update(0, null, true);
 addEventListener('pointermove', e => mouse.set(e.clientX / vw * 2 - 1, 1 - e.clientY / vh * 2)); addEventListener('pointerdown', e => mouse.set(e.clientX / vw * 2 - 1, 1 - e.clientY / vh * 2)); document.addEventListener('pointerleave', () => mouse.set(9, 9));

 // ── 가면
 const mask = () => { const s = new THREE.Shape(); s.moveTo(0, .62); s.bezierCurveTo(.5, .8, 1.35, 1.12, 2.35, .86); s.bezierCurveTo(2.62, .3, 2.5, -.5, 1.75, -.92); s.bezierCurveTo(1.05, -1.2, .55, -.78, .3, -.38); s.quadraticCurveTo(0, -.12, -.3, -.38); s.bezierCurveTo(-.55, -.78, -1.05, -1.2, -1.75, -.92); s.bezierCurveTo(-2.5, -.5, -2.62, .3, -2.35, .86); s.bezierCurveTo(-1.35, 1.12, -.5, .8, 0, .62);
  for (const k of [-1, 1]) { const e = new THREE.Path(); e.moveTo(k * .55, -.02); e.bezierCurveTo(k * .85, .34, k * 1.4, .5, k * 1.82, .34); e.bezierCurveTo(k * 1.8, -.12, k * 1.45, -.42, k * 1.1, -.4); e.bezierCurveTo(k * .82, -.38, k * .64, -.2, k * .55, -.02); s.holes.push(e); }
  const tail = (a, b) => { const q = new THREE.Shape(); q.moveTo(2.38, .5); q.bezierCurveTo(2.9, .5 + a, 3.2, .2 + a, 3.75, .35 + b); q.lineTo(3.62, -.02 + b); q.bezierCurveTo(3.1, -.1 + a, 2.8, .1 + a, 2.44, .1); q.closePath(); return q; };
  return new THREE.ExtrudeGeometry([s, tail(.25, .5), tail(-.35, -.55)], { depth: .22, bevelEnabled: true, bevelSize: .04, bevelThickness: .05, bevelSegments: 2, curveSegments: 20 }).translate(-.35, 0, 0); };
 const mg = mask(), neon = new THREE.MeshBasicMaterial({ color: LIME.clone().multiplyScalar(1.15) }), sky = neon.clone();
 const beacon = new THREE.Mesh(mg, sky); beacon.scale.setScalar(4.2); beacon.position.set(0, H + 7, TZ - 4); scene.add(beacon);

 // ── 속이 보이는 건물
 const T = new THREE.Group(); T.position.z = TZ; scene.add(T);
 const mat = (r, g, b, o = {}) => new THREE.MeshStandardMaterial({ color: new THREE.Color(r, g, b), roughness: .7, metalness: .1, ...o });
 const inLab = (c, f) => c >= 4 && c <= 7 && (f === 5 || f === 6);
 const cx = c => (c + .5) * CW - W / 2;
 const wall = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial(), NC * NF), cells = [];
 for (let f = 0; f < NF; f++) for (let c = 0; c < NC; c++) { const i = f * NC + c, L = inLab(c, f); put(wall, i, cx(c), (f + .5) * FH, -DEP, L ? 0 : CW * .94, FH * .9, 1); cells.push([c, f, rnd()]); wall.setColorAt(i, C.set(0)); } T.add(wall);
 const steel = mat(.03, .034, .034), slabs = new THREE.InstancedMesh(box, steel, NF + 1 + 14); let n = 0;
 for (let f = 0; f <= NF; f++) { if (f === 6) { put(slabs, n++, -W / 2 + 2 * CW, f * FH, -DEP / 2, CW * 4, .3, DEP); put(slabs, n++, W / 2 - 2 * CW, f * FH, -DEP / 2, CW * 4, .3, DEP); } else put(slabs, n++, 0, f * FH, -DEP / 2, W + .3, .34, DEP + .2); }
 for (const x of [-W / 2, W / 2]) put(slabs, n++, x, H / 2, -DEP / 2, .4, H, DEP + .2); put(slabs, n++, 0, H / 2, -DEP - .3, W, H, .3);
 for (const x of [-2 * CW, 2 * CW]) put(slabs, n++, x, YC, -DEP / 2, .24, FH * 2, DEP);
 slabs.count = n; T.add(slabs);
 const crowd = window.zorroPeople({ T, W, H, NC, NF, CW, FH, cells, inLab, cx, LIME });
 // 연구소 방: 라임 네온 가면
 const lab = new THREE.Mesh(new THREE.PlaneGeometry(CW * 4, FH * 2), mat(.012, .015, .011)); lab.position.set(0, YC, -DEP + .05); T.add(lab);
 const logo = new THREE.Mesh(mg, neon); logo.position.set(0, YC + .2, -DEP + .5); T.add(logo);
 for (const x of [-3.2, 3.2]) { const b = new THREE.Mesh(box, neon); b.scale.set(.07, FH * 1.7, .07); b.position.set(x * 1.24, YC, -DEP + .3); T.add(b); }
 const L1 = new THREE.PointLight(LIME, 0, 26, 1.6); L1.position.set(0, YC + .4, -DEP + 3); T.add(L1);
 const L2 = new THREE.PointLight(0xffd9a8, 0, 70, 1.2); L2.position.set(-9, 34, 9); T.add(L2); const L3 = new THREE.PointLight(0xcfe6ff, 0, 70, 1.2); L3.position.set(10, 12, 9); T.add(L3);
 scene.add(new THREE.HemisphereLight(0x9fb6b0, 0x0a0c0b, .2));
 // 유리벽 조각: 가운데부터 터져 나간다
 const cr = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(1, 800, cr); cc.position.set(0, 26, TZ + 46); scene.add(cc); T.visible = false; cc.update(R, scene); T.visible = true;
 const envT = new THREE.PMREMGenerator(R).fromCubemap(cr.texture).texture;
 const PX = NC * 2, PY = NF * 2, NP = PX * PY, glass = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: new THREE.Color(.62, .7, .68), metalness: 1, roughness: .06, envMap: envT, envMapIntensity: 1.7 }), NP), pd = []; glass.frustumCulled = false; T.add(glass);
 for (let j = 0; j < PY; j++) for (let i = 0; i < PX; i++) { const x = (i + .5) * W / PX - W / 2, y = (j + .5) * H / PY, dx = x, dy = y - YC, r = Math.hypot(dx, dy); pd.push([x, y, clamp(r / 32) * .58 + rnd() * .1, dx * (1.1 + rnd() * 1.6) + (rnd() - .5) * 10, dy * (.7 + rnd()) + (rnd() - .3) * 12, 45 + rnd() * 50, (rnd() - .5) * 13, (rnd() - .5) * 13, (rnd() - .5) * 8, (rnd() - .5) * .012, (rnd() - .5) * .018]); }
 // 시작할 때 살짝 들썩이도록 작은 기울기를 준다
 let gq = -1; const shatter = q => { if (q === gq) return; gq = q; glass.visible = q < 1; for (let i = 0; i < NP; i++) { const d = pd[i], t = seg(q, d[2], d[2] + .32), e = t * t * (1.6 - .6 * t); put(glass, i, d[0] + d[3] * e, d[1] + d[4] * e, .12 + d[5] * e, W / PX - .07, H / PY - .07, .12, d[9] + d[6] * e, d[10] + d[7] * e, d[8] * e); } glass.instanceMatrix.needsUpdate = true; };
 const bars = [2, 3, 3, 4, 5, 5, 6, 7, 7, 8, 10, 11]; let bq = -1;
 const DK = new THREE.Color(.03, .04, .035), WM = new THREE.Color();
 const cellsTo = (q, calm, dim, wave, dark) => { const key = [q, calm, dim, wave, dark].join(); if (key === bq) return; bq = key; cells.forEach(([c, f, r], i) => { const h = bars[c] * out(seg(q, c * .03, .55 + c * .035)), li = clamp(h - f), warm = .2 + r * .42; WM.setRGB(warm, warm * .74, warm * .46); C.copy(WM).lerp(DK, out(seg(q, .1, .5))).lerp(LIME, li * .85).lerp(WM.multiplyScalar(.9), calm).multiplyScalar(1 - .93 * dim);
  const w = clamp((wave - crowd.delay(c)) / .1); if (w > 0 && crowd.colOf[i]) C.lerp(WM.copy(crowd.colOf[i]).multiplyScalar(w < 1 ? 1.5 : .5), w); wall.setColorAt(i, C.multiplyScalar(dark)); }); wall.instanceColor.needsUpdate = true; };

 // ── 후처리: 번짐·속도감·Z 베기
 const HF = R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
 const rt = new THREE.WebGLRenderTarget(4, 4, { type: HF, samples: 4 }), b1 = new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false }), b2 = b1.clone();
 const fsV = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fs = (f, u) => new THREE.ShaderMaterial({ vertexShader: fsV, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, transparent: false });
 const blur = fs('varying vec2 v;uniform sampler2D t;uniform vec2 d;uniform float k;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);vec3 s=texture2D(t,v+d*float(i)).rgb;if(k>.5)s=min(max(s-.42,0.)*1.3,vec3(2.));c+=s*g;w+=g;}gl_FragColor=vec4(c/w,1.);}', { t: { value: null }, d: { value: new THREE.Vector2() }, k: { value: 0 } });
 const comp = fs(`varying vec2 v;uniform sampler2D a,b;uniform float zoom,cut,draw,asp,tm,fade;
  float top(float x){return .74+.09*x;} float bot(float x){return .17+.09*x;}
  int pc(vec2 q){if(q.y>top(q.x))return 0;if(q.y<bot(q.x))return 1;float y=mix(.17,.83,q.x);return q.y>y?2:3;}
  float sd(vec2 p,vec2 s,vec2 e,float t){p.x*=asp;s.x*=asp;e.x*=asp;e=mix(s,e,clamp(t,0.,1.));vec2 d=e-s;return length(p-s-d*clamp(dot(p-s,d)/max(dot(d,d),1e-5),0.,1.));}
  vec3 tex(vec2 q){vec3 c=vec3(0.);if(zoom<.002)return texture2D(a,q).rgb;float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);for(int i=0;i<10;i++){float k=1.-zoom*(float(i)+j)/10.;c+=texture2D(a,(q-vec2(.5,.52))*k+vec2(.5,.52)).rgb;}return c/10.;}
  void main(){vec4 o=vec4(0.);float e=cut*cut*(1.6-.6*cut);
   for(int i=0;i<4;i++){vec2 f=i==0?vec2(.06,.36):i==1?vec2(-.06,-.36):i==2?vec2(-1.1,.10):vec2(1.1,-.10);vec2 q=v-f*e;
    if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;if(cut>0.&&pc(q)!=i)continue;
    vec3 c=tex(q)+texture2D(b,q).rgb*.7;vec2 u=q-.5;c*=1.-dot(u,u)*.75;c*=fade;
    if(draw>0.){float d=min(min(sd(q,vec2(0.,.74),vec2(1.,.83),draw*3.),draw>.333?sd(q,vec2(1.,.83),vec2(0.,.17),draw*3.-1.):9.),draw>.666?sd(q,vec2(0.,.17),vec2(1.,.26),draw*3.-2.):9.);
     float g=exp(-d*70.)+exp(-d*16.)*.45;c+=vec3(.565,1.,.047)*g*1.7+vec3(1.)*smoothstep(.0065,.002,d)*1.6;}
    float mx=max(c.r,max(c.g,c.b));if(mx>1.)c=mix(c/mx,vec3(1.),clamp((mx-1.5)*.22,0.,.9));c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9,78.2)))*43758.5)-.5)*.022;o=vec4(c,1.);break;}
   gl_FragColor=o;}`, { a: { value: rt.texture }, b: { value: b1.texture }, zoom: { value: 0 }, cut: { value: 0 }, draw: { value: 0 }, asp: { value: 1 }, tm: { value: 0 }, fade: { value: 1 } }); comp.blending = THREE.NoBlending;
 const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), comp), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad); R.autoClear = true; R.setClearColor(0, 0);
 const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(qs, qc); };

 // ── 카메라 길
 let was = '', vw = 1, vh = 1, keys = [], tall = false;
 const layout = () => { const r = $('#hzStage').getBoundingClientRect(), id = [r.width, r.height, dpr].join(); if (id === was || !root.classList.contains('hz-on')) return; was = id; vw = Math.max(1, r.width); vh = Math.max(1, innerHeight && r.height); tall = vw / vh < .85; R.setPixelRatio(dpr); R.setSize(vw, vh, false); const w = Math.round(vw * dpr), h = Math.round(vh * dpr); rt.setSize(w, h); b1.setSize(w >> 2, h >> 2); b2.setSize(w >> 2, h >> 2); comp.uniforms.asp.value = cam.aspect = vw / vh; cam.updateProjectionMatrix();
  const tn = Math.tan(cam.fov * Math.PI / 360), D = Math.max(54, (W / 2 + 2) / (tn * cam.aspect)); const look = tall ? 0 : -46;
  logo.scale.setScalar(Math.min(1.05, 2 * 6.8 * tn * cam.aspect * .62 / 6.3));
  const B = tall ? 30 : 27, near = tall ? 15.5 : 13.5;
  keys = [[0, 0, 66, 138, look, tall ? 14 : 26, -110], [.035, 0, 62, 128, look * .9, tall ? 14 : 26, -110], [.095, 0, 22, 84, 0, 12, -40], [.145, 0, 5.6, 30, 0, 7.6, -80], [.225, 0, 5.8, -92, 0, 16, TZ], [.28, 0, 21, TZ + D, 0, B, TZ], [.335, tall ? 0 : -5, 22, TZ + D * .95, 0, B, TZ], [.475, tall ? 0 : 5, 26, TZ + D * .87, 0, tall ? 27 : 26, TZ],
   [.545, tall ? -2.5 : -3.4, 37.6, TZ + near, tall ? -2.5 : -2.6, 36.9, TZ - 3], [.635, tall ? 2.5 : 3.4, 36.6, TZ + near, tall ? 2.5 : 2.6, 35.9, TZ - 3], [.7, 0, 25, TZ + D * .9, 0, tall ? 27 : 25, TZ], [.755, 0, 24, TZ + D * .86, 0, tall ? 27 : 25, TZ], [.81, tall ? -2.5 : -3.4, 15.4, TZ + near, tall ? -2.5 : -2.6, 14.6, TZ - 3], [.862, tall ? 2.5 : 3.4, 14.6, TZ + near, tall ? 2.5 : 2.6, 13.8, TZ - 3],
   [.898, 0, YC, TZ + 12, 0, YC, TZ - DEP], [.925, 0, YC, TZ - DEP + 7.6, 0, YC + .1, TZ - DEP], [1, 0, YC, TZ - DEP + 7.2, 0, YC + .1, TZ - DEP]]; };
 const path = (p, o) => { let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], h = b[0] - a[0], t = clamp((p - a[0]) / h), z = keys[i - 1] || a, y = keys[i + 2] || b, t2 = t * t, t3 = t2 * t;
  for (let k = 1; k < 7; k++) { const s = (b[k] - a[k]) / h, sl = i ? (a[k] - z[k]) / (a[0] - z[0]) : 0, sr = y !== b ? (y[k] - b[k]) / (y[0] - b[0]) : 0; const m = (q, w) => q * w <= 0 ? 0 : 2 * q * w / (q + w); o[k - 1] = (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * m(sl, s) + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * h * m(s, sr); } return o; };   // 되돌아가지 않는 부드러운 곡선
 addEventListener('resize', layout);

 // ── 글자
 const t = [0, 1, 2, 3, 4, 5, 6].map(i => $('#hzT' + i)), chips = [...document.querySelectorAll('.hz-chip')], cue = $('#hzCue'), shade = $('#hzShade'), note = $('#hzNote'), skip = $('#hzSkip'), drawer = $('#dzDr'), under = $('#hzUnder'), clock = $('#hzClock');
 const show = (el, p, a, b, c, d, far = 50) => { const i = out(seg(p, a, b)), o = inn(seg(p, c, d)); el.style.opacity = i * (1 - o); el.style.transform = `translateY(${(1 - i) * far - o * far}px) scale(${1 + o * .12})`; el.style.visibility = i * (1 - o) < .004 ? 'hidden' : 'visible'; };
 const texts = p => { const o = seg(p, .014, .052); t[0].style.opacity = 1 - o; t[0].style.transform = `translateY(${-70 * o}px)`; t[0].style.visibility = o > .99 ? 'hidden' : 'visible'; cue.style.opacity = shade.style.opacity = 1 - o; cue.style.visibility = o > .99 ? 'hidden' : 'visible';
  show(t[1], p, .095, .12, .175, .21); show(t[2], p, .25, .28, .32, .335); show(t[3], p, .37, .4, .475, .495); show(t[4], p, .525, .552, .628, .648); show(t[5], p, .652, .668, .695, .708, 20); show(t[6], p, .712, .742, .85, .87);
  const m = Math.min(1080, 1072 + Math.floor(seg(p, .656, .682) * 8.01)); clock.textContent = Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); clock.classList.toggle('go', m >= 1080);
  chips.forEach((el, i) => { const a = .405 + i * .013, k = out(seg(p, a, a + .02)), z = seg(p, .475, .495), L = i % 2 === 0; const y = i < 2 ? 0 : 1;
   if (tall) { el.style.left = L ? '16px' : 'auto'; el.style.right = L ? 'auto' : '16px'; el.style.bottom = `calc(var(--hz-b) + ${y ? 62 : 150}px)`; el.style.top = 'auto'; } else { const e = Math.max(24, vw / 2 - Math.max(250, vh * .33) - 250); el.style.left = L ? e + 'px' : 'auto'; el.style.right = L ? 'auto' : e + 'px'; el.style.top = (y ? 60 : 34) + '%'; el.style.bottom = 'auto'; }
   el.style.opacity = k * (1 - z); el.style.transform = `translateX(${(1 - k) * (L ? -70 : 70)}px) scale(${i === 3 ? 1 + (1 - k) * .9 : 1})`; });
  note.style.opacity = seg(p, .44, .455) * (1 - seg(p, .475, .49)); under.style.pointerEvents = 'auto'; under.inert = p < .985; skip.classList.toggle('on', p > .05 && p < .925); const s = seg(p, .945, 1); under.firstElementChild.style.transform = `scale(${.72 + .28 * out(s)})`; };

 // ── 돌리기
 let p = 0, goal = 0, last = 0, pz = 0, zoom = 0, slow = 0, seen = true, endN = -1; const ms = [], tell = n => { try { window.dzPage && window.dzPage(n); } catch (e) {} }; const o = [0, 0, 0, 0, 0, 0], wrap = $('#hz');
 const read = () => { const r = wrap.getBoundingClientRect(); goal = clamp(-r.top / Math.max(1, r.height - vh)); seen = r.bottom > 0; root.classList.toggle('hz-in', r.bottom > 90); root.classList.toggle('hz-hide', goal > .925 && r.bottom > 90 && !(drawer && !drawer.hidden)); };
 const frame = now => { requestAnimationFrame(frame); if (document.hidden || !root.classList.contains('hz-on')) return; read(); if (!seen) { last = now; return; } const raw = now - last, dt = Math.min(.05, raw / 1000 || .016); last = now;
  p += (goal - p) * (1 - Math.exp(-dt * 7.5)); if (Math.abs(goal - p) < 1e-5) p = goal;
  path(p, o); const br = Math.sin(now / 2600) * .25; cam.position.set(o[0], o[1] + (p < .9 ? br : br * .1), o[2]); cam.lookAt(o[3], o[4], o[5]);
  const v = Math.abs(o[2] - pz) / dt; pz = o[2]; zoom += (clamp((v - 14) / 900, 0, .13) * (p < .92 ? 1 : 0) - zoom) * .18;
  cam.updateMatrixWorld(); const over = p > .06 && p < .27 && Math.abs(mouse.x) <= 1; if (over) aim.setFromCamera(mouse, cam); traffic.update(dt, over ? aim.ray : null, p < .5 || (p > .65 && p < .82));
  shatter(seg(p, .322, .43)); const lit = seg(p, .33, .38), end = seg(p, .885, .92), calmW = io(seg(p, .49, .54)), dim = io(seg(p, .655, .685)), wave = seg(p, .7, .775), q3 = x => +x.toFixed(3);
  cellsTo(q3(seg(p, .36, .45)), q3(calmW), q3(dim), q3(wave), q3(lit * (1 - .8 * end)));
  if (T.visible = p > .02) crowd.update(now, { lit: lit * (1 - .82 * dim * (1 - seg(wave, .1, .8))) * (1 - .75 * end), look: seg(p, .385, .41) * (1 - seg(p, .53, .56)) + seg(p, .72, .76), tag: seg(p, .53, .585), tagOut: seg(p, .635, .665), tagTop: cam.position.y + .5, dim: dim * (1 - wave), wave: q3(wave), cheer: seg(p, .77, .8) });
  L2.intensity = L3.intensity = lit * 1.5 * (1 - .85 * dim * (1 - wave)) * (1 - .9 * end); L1.intensity = lit * (3 - 2.55 * end) * (1 - .9 * dim * (1 - wave)); sky.color.copy(LIME).multiplyScalar(1.15 * (1 - seg(p, .225, .265))); beacon.visible = p < .265; logo.visible = p > .3 && !(p > .662 && p < .712); beacon.rotation.y = Math.sin(now / 1800) * .25;
  const u = comp.uniforms; u.zoom.value = zoom; u.tm.value = now % 1000; u.draw.value = io(seg(p, .926, .952)); u.cut.value = seg(p, .954, .996);
  R.setRenderTarget(rt); R.render(scene, cam); blur.uniforms.t.value = rt.texture; blur.uniforms.k.value = 1; blur.uniforms.d.value.set(1.4 / b1.width, 0); pass(blur, b2); blur.uniforms.t.value = b2.texture; blur.uniforms.k.value = 0; blur.uniforms.d.value.set(0, 1.4 / b1.height); pass(blur, b1); blur.uniforms.t.value = b1.texture; blur.uniforms.d.value.set(3.2 / b1.width, 0); pass(blur, b2); blur.uniforms.t.value = b2.texture; blur.uniforms.d.value.set(0, 3.2 / b1.height); pass(blur, b1); pass(comp, null);
  texts(p);
  if (endN < 0) endN = goal > .5 ? 1 : 0; if (!endN && p > .985) { endN = 1; if (!window.hzSkipped) tell('home-end'); }   // 끝까지 내려 본 사람 (건너뛴 사람은 빼고, 한 번만)
  if (ms.length < 16 && raw < 3000) { ms.push(raw); if (ms.length === 16 && p < .03 && ms.slice(4).sort((a, b) => a - b)[6] > 90) { tell('home-lite'); return still(); } }   // 처음 16장면의 가운데 값이 초당 11장면도 안 되면 원래 홈으로
  slow = dt > .03 ? slow + 1 : Math.max(0, slow - 1); if (slow > 45 && dpr > .8) { dpr = Math.max(.75, dpr * .75); slow = 0; layout(); } };   // 느린 기기는 해상도를 스스로 낮춘다
 $('#hzC').addEventListener('webglcontextlost', still); layout(); read(); p = goal; requestAnimationFrame(frame);
 window.zorroScene = { get p() { return p; }, jump: x => { p = goal = x; }, near: () => traffic.near(cam) };
}
}
