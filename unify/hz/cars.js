// 길 위의 차: 승용차·SUV·택시·버스. 차체·유리·바퀴·등이 있고, 마우스를 올리면 그 차로가 느려지며 차 안이 켜진다
window.zorroCars = ({ scene, mirror, FOG }) => {
 let seed = 99; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
 const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), HALF = new THREE.Quaternion().setFromAxisAngle(Y, Math.PI), ZERO = new THREE.Quaternion();
 const lin = h => new THREE.Color(h).convertSRGBToLinear();
 // 재질 번호: 0 차체 1 유리 2 바퀴 3 전조등 4 후미등 5 휠 6 택시등 7 번호판
 const ex = (s, w, b, taper = 0, from = .9) => { const g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 7 }).translate(0, 0, -(w - 2 * b) / 2).rotateY(-Math.PI / 2); if (taper) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setX(i, a.getX(i) * (1 - Math.max(0, a.getY(i) - from) * taper)); g.computeVertexNormals(); } return g; };
 const bx = (x, y, z, a, b, c) => new THREE.BoxGeometry(a, b, c).translate(x, y, z);
 const wheel = (x, z, r) => [[new THREE.CylinderGeometry(r, r, .26, 18).rotateZ(Math.PI / 2).translate(x, r, z), 2], [new THREE.CylinderGeometry(r * .64, r * .64, .28, 14).rotateZ(Math.PI / 2).translate(x, r, z), 5]];
 const poly = (pts, arcs) => { const s = new THREE.Shape(); let on = false; for (const q of pts) { if (q.length === 3) s.absarc(q[0], q[1], q[2], Math.PI, 0, true); else if (on) s.lineTo(q[0], q[1]); else { s.moveTo(q[0], q[1]); on = true; } } s.closePath(); return s; };
 const join = L => { const pos = [], nor = [], m = []; for (let [g, k] of L) { g = g.index ? g.toNonIndexed() : g; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) m.push(k); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); b.setAttribute('aM', new THREE.Float32BufferAttribute(m, 1)); return zorroWeld(b, ['position', 'normal', 'aM']); };
 const lights = (w, zf, zr, yf, yr) => [[bx(-w / 2 + .33, yf, zf, .44, .13, .12), 3], [bx(w / 2 - .33, yf, zf, .44, .13, .12), 3], [bx(-w / 2 + .3, yr, zr, .42, .15, .1), 4], [bx(w / 2 - .3, yr, zr, .42, .15, .1), 4], [bx(0, yr + .02, zr, w - .7, .045, .08), 4], [bx(0, yf - .2, zf + .02, .5, .12, .06), 7], [bx(0, yr - .24, zr - .02, .5, .12, .06), 7]];
 const wh = (w, a, b, r) => [-1, 1].flatMap(k => [...wheel(k * (w / 2 - .13), a, r), ...wheel(k * (w / 2 - .13), b, r)]);
 const sedan = [[ex(poly([[-2.22, .32], [-1.36, .36, .43], [1.38, .36, .43], [2.2, .3], [2.27, .55], [2.12, .74], [1.1, .95], [-1.62, 1], [-2.24, .93]]), 1.86, .09), 0],
  [ex(poly([[-1.72, .97], [-1.02, 1.4], [.22, 1.43], [1.2, .92]]), 1.66, .05, .42), 1], [ex(poly([[-1.12, 1.38], [.3, 1.41], [.16, 1.48], [-.98, 1.46]]), 1.62, .03, .42), 0], [bx(-.98, 1, .72, .16, .13, .1), 0], [bx(.98, 1, .72, .16, .13, .1), 0], ...wh(1.86, 1.38, -1.36, .36), ...lights(1.86, 2.2, -2.2, .66, .8)];
 const suv = [[ex(poly([[-2.18, .4], [-1.36, .42, .49], [1.36, .42, .49], [2.16, .38], [2.24, .7], [2.14, .98], [1.2, 1.14], [-2.1, 1.2], [-2.24, 1.05]]), 1.94, .1), 0],
  [ex(poly([[-2.12, 1.17], [-1.88, 1.68], [.3, 1.7], [1.18, 1.12]]), 1.76, .05, .3, 1.1), 1], [ex(poly([[-1.98, 1.66], [.38, 1.68], [.2, 1.77], [-1.84, 1.76]]), 1.74, .03, .3, 1.1), 0], [bx(-1.03, 1.2, .74, .17, .16, .11), 0], [bx(1.03, 1.2, .74, .17, .16, .11), 0], ...wh(1.94, 1.36, -1.36, .42), ...lights(1.94, 2.17, -2.2, .84, 1.02)];
 const taxi = [...sedan, [bx(0, 1.57, -.36, .62, .2, .24), 6]];
 const bus = [[ex(poly([[-5.1, .42], [-3, .46, .55], [3.1, .46, .55], [5.1, .42], [5.15, 1.25], [-5.12, 1.25]]), 2.3, .08), 0], [ex(poly([[-5.08, 1.24], [-5.05, 2.62], [4.95, 2.62], [5.12, 1.24]]), 2.24, .06), 1], [ex(poly([[-5.12, 2.58], [5.02, 2.58], [4.9, 3.06], [-5.02, 3.06]]), 2.3, .1), 0], ...wh(2.3, 3.1, -3, .46), ...lights(2.3, 5.1, -5.1, .8, .98)];
 const vs = 'attribute float aM,aH;varying vec3 l,n,e,c;varying float m,hv,dd,wz,rl;void main(){l=position;m=aM;hv=aH;c=instanceColor;n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);wz=w.z;rl=sign(instanceMatrix[2][2])*instanceMatrix[3][2];e=normalize(cameraPosition-w.xyz);vec4 v=viewMatrix*w;dd=-v.z;gl_Position=projectionMatrix*v;}';
 const fsrc = `varying vec3 l,n,e,c;varying float m,hv,dd,wz,rl;uniform vec3 fog;uniform vec2 door;uniform vec4 ax;uniform float hy,big,dim;
 float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 void main(){vec3 N=normalize(n),E=normalize(e),r=reflect(-E,N);float near=exp(-dd*dd/2600.),fr=pow(1.-max(dot(N,E),0.),3.),fc=max(dot(N,E),0.);
  vec2 q=vec2(atan(r.x,r.z)*5.+wz*.12,r.y*8.),i=floor(q),f=fract(q);float win=step(.52,h(i))*smoothstep(.1,.2,f.x)*smoothstep(.9,.8,f.x)*smoothstep(.15,.25,f.y)*smoothstep(.85,.75,f.y)*smoothstep(0.,.12,r.y);
  vec3 rf=mix(vec3(1.,.66,.34),vec3(.62,.8,1.),step(.5,h(i+9.)))*win+vec3(.05,.07,.07)*smoothstep(-.1,.6,r.y);
  vec3 o;float glow=0.;
  if(m<.5){vec3 a=c;o=a*(.14+.34*max(N.y,0.)+.2*abs(N.x))+a*near*fc*.6;o+=rf*(.12+.75*fr);
   if(abs(N.x)>.6&&l.y>ax.z){float s=min(abs(l.z-door.x),abs(l.z-door.y));o*=1.-.65*(1.-smoothstep(.012,.035,s))*near;}
   o=mix(o,a*(.42+.5*fc+.25*max(N.y,0.))+rf*.4,hv*.85)+vec3(.565,1.,.047)*fr*hv*.9;}
  else if(m<1.5){float s=0.;vec3 warm=mix(vec3(1.,.72,.42),vec3(.95,.95,.82),big);
   if(big>.5){if(abs(n.x)>.6){float z=mod(l.z,.86)-.43;s=max(1.-smoothstep(.13,.16,length(vec2(z,(l.y-1.66)*.9))),(1.-smoothstep(.24,.27,length(vec2(z,(l.y-1.22)*.8)))));s*=step(.35,h(vec2(floor(l.z/.86),3.)));float p=mod(l.z,1.72);s=max(s,1.-step(.09,min(p,1.72-p)));}else{s=1.-smoothstep(.15,.18,length(vec2(l.x-.6,l.y-1.7)));s=max(s,1.-smoothstep(.27,.31,length(vec2(l.x-.6,(l.y-1.25)*.8))));}}
   else{vec2 k=abs(N.x)>.6?vec2(min(abs(l.z-.12),abs(l.z+.82)),l.y-hy):vec2(abs(abs(l.x)-.38),l.y-hy);s=1.-smoothstep(.12,.15,length(k));s=max(s,1.-smoothstep(.2,.24,length(vec2(k.x,(k.y+.32)*.9))));if(abs(N.x)>.6)s=max(s,1.-smoothstep(.035,.05,abs(l.z+.38)));}
   o=vec3(.008,.011,.013)+warm*(mix(.13,.42,big)+.75*hv)*(1.-.88*s)*(.45+.55*fc)+rf*(.3+.6*fr)*(1.-.6*hv);}
  else if(m<2.5)o=vec3(.012)+vec3(.05)*near*fc;
  else if(m<3.5){o=vec3(1.7,1.58,1.3)*(1.+hv);glow=1.;}
  else if(m<4.5){o=vec3(1.7,.1,.05)*(1.+.6*hv);glow=1.;}
  else if(m<5.5){float z=l.z>0.?l.z-ax.x:l.z-ax.y;float a=atan(l.y-ax.w,z)+rl/ax.w;float sp=smoothstep(-.1,.25,cos(a*5.));o=mix(vec3(.02),vec3(.5,.52,.54),sp)*(.22+.8*near*fc+.5*hv);}
  else if(m<6.5){o=vec3(1.5,1.15,.35);glow=1.;}
  else o=vec3(.55,.56,.5)*(.2+.7*near);
  float k=1.-exp(-pow(dd*.0062,2.));gl_FragColor=vec4(mix(o,fog,k*(1.-.6*glow))*dim,1.);}`;
 const paint = ['#f2f2ef', '#f2f2ef', '#15171a', '#15171a', '#a9afb5', '#5b6168', '#27406e', '#8c1f22', '#cbb994', '#2f5b4a'];
 const KIND = { sedan: [sedan, 1.24, 2.25, [-.38, .82], [1.38, -1.36, .34, .36], 1.2, 0, 1.5], suv: [suv, 1.24, 2.25, [-.4, .84], [1.36, -1.36, .44, .42], 1.44, 0, 1.8], taxi: [taxi, 1.24, 2.25, [-.38, .82], [1.38, -1.36, .34, .36], 1.2, 0, 1.7], bus: [bus, 1.12, 5.15, [3.9, -.2], [3.1, -3, .5, .46], 1.7, 1, 3.1] };

 // ── 차로 여섯 개: 같은 차로는 같은 속도라 서로 뚫고 지나가지 않는다
 const LANE = [2.9, 5.95, 9], SPD = [17, 13.5, 10], NL = 9, LEN = 296, list = [], lanes = [], count = { sedan: 0, suv: 0, taxi: 0, bus: 0 };
 for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const L = { s, x: s * LANE[k], v: SPD[k] * (.9 + rnd() * .2), off: rnd() * LEN, slow: 1 }; lanes.push(L);
  for (let i = 0; i < NL; i++) { const r = rnd(), kind = k === 2 && i % 4 === 1 ? 'bus' : r < .2 ? 'taxi' : r < .52 ? 'suv' : 'sedan'; list.push({ L, kind, at: i * LEN / NL + (rnd() - .5) * 13, id: count[kind]++, h: 0, col: lin(kind === 'bus' ? pick(['#2a5fc4', '#3a9a4b']) : kind === 'taxi' ? '#e8842a' : pick(paint)), z: 0 }); } }
 const mesh = {}; for (const k in KIND) { const [parts, , , door, ax, hy, big] = KIND[k], n = Math.max(1, count[k]), g = join(parts), h = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('aH', h);
  const mk = dim => { const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fsrc, uniforms: { fog: { value: FOG }, door: { value: new THREE.Vector2(...door) }, ax: { value: new THREE.Vector4(...ax) }, hy: { value: hy }, big: { value: big }, dim: { value: dim } } }), n); m.frustumCulled = false; return m; };
  const a = mk(1), b = mk(.55); list.filter(c => c.kind === k).forEach(c => a.setColorAt(c.id, c.col)); b.instanceMatrix = a.instanceMatrix; b.instanceColor = a.instanceColor; scene.add(a); mirror.add(b); mesh[k] = { a, b, h }; }
 // 바닥에 번지는 전조등·후미등
 const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u;varying float dd;void main(){u=position.xz;vec4 v=viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);dd=-v.z;gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec2 u;varying float dd;void main(){float x=u.x*2.,z=u.y*2.;float w=exp(-pow(x/(.22+max(z,0.)*.55),2.)*1.6);float f=smoothstep(.22,.34,z)*pow(clamp((1.-z)/.72,0.,1.),1.6);float b=smoothstep(-.2,-.3,z)*pow(clamp((1.+z)/.74,0.,1.),2.6);vec3 o=vec3(1.,.9,.68)*f*w*.5+vec3(1.,.05,.025)*b*exp(-x*x*3.)*.5;gl_FragColor=vec4(o*exp(-pow(dd*.0062,2.)),1.);}' }), list.length); pool.frustumCulled = false; pool.renderOrder = 2; scene.add(pool);
 // 버스 행선지
 const led = t => { const c = document.createElement('canvas'); c.width = 384; c.height = 80; const g = c.getContext('2d'); g.fillStyle = '#080705'; g.fillRect(0, 0, 384, 80); g.fillStyle = '#ffb02e'; g.font = '900 58px "JZ Scene","Noto Sans KR","Malgun Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 192, 43); const x = new THREE.CanvasTexture(c); x.encoding = THREE.sRGBEncoding; x.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: x }); };
 const NAME = ['퇴근행', '이직행', '합격행', '칼퇴행', '연봉역', '투잡행'], ledG = new THREE.PlaneGeometry(1.75, .365), leds = list.filter(c => c.kind === 'bus').map((c, i) => { const m = led(NAME[i % NAME.length]), f = new THREE.Mesh(ledG, m), b = new THREE.Mesh(ledG, m); scene.add(f, b); return [c, f, b]; });
 // ── 매 장면
 const box = new THREE.Box3(), hit = new THREE.Vector3(); let shown = true;
 const update = (dt, ray, on) => { if (on !== shown) { shown = on; for (const k in mesh) mesh[k].a.visible = mesh[k].b.visible = on; pool.visible = on; leds.forEach(l => l[1].visible = l[2].visible = on); } if (!on) return;
  let best = null, bd = 150; if (ray) for (const c of list) { const [, sc, hl, , , , , ht] = KIND[c.kind]; box.min.set(c.L.x - 1.35, 0, c.z - hl * sc - .4); box.max.set(c.L.x + 1.35, ht * sc + .4, c.z + hl * sc + .4); if (ray.intersectBox(box, hit)) { const d = hit.distanceTo(ray.origin); if (d < bd) { bd = d; best = c; } } }
  for (const L of lanes) { const t = best && best.L === L ? .1 : 1; L.slow += (t - L.slow) * (1 - Math.exp(-dt * 5)); L.off += dt * L.v * L.slow; }
  list.forEach((c, i) => { const [, sc, hl, , , , , ht] = KIND[c.kind], u = (((c.at + c.L.off) % LEN) + LEN) % LEN, z = c.L.s > 0 ? 118 - u : -178 + u; c.z = z; c.h += ((c === best ? 1 : 0) - c.h) * (1 - Math.exp(-dt * 9)); const k = sc * (1 + c.h * .1), q = c.L.s > 0 ? HALF : ZERO;
   mesh[c.kind].a.setMatrixAt(c.id, M.compose(V.set(c.L.x, 0, z), q, S.set(k, k, k))); mesh[c.kind].h.setX(c.id, c.h); const L = hl * sc * 2 + 11; pool.setMatrixAt(i, M.compose(V.set(c.L.x, .04, z), q, S.set(4.6, 1, c.kind === 'bus' ? L * 1.5 : L * 1.05))); });
  for (const k in mesh) { mesh[k].a.instanceMatrix.needsUpdate = true; mesh[k].h.needsUpdate = true; } pool.instanceMatrix.needsUpdate = true;
  for (const [c, f, b] of leds) { const k = 1.12 * (1 + c.h * .1), d = 5.13 * k, s = c.L.s > 0 ? -1 : 1; f.scale.setScalar(k); b.scale.setScalar(k); f.position.set(c.L.x, 2.82 * k, c.z + s * d); f.rotation.y = s > 0 ? 0 : Math.PI; b.position.set(c.L.x, 2.82 * k, c.z - s * d); b.rotation.y = s > 0 ? Math.PI : 0; }
  return best; };
 // 시험용: 화면에 보이는 가까운 차의 자리
 const near = cam => list.map(c => { V.set(c.L.x, .9, c.z).project(cam); return [c.kind, V.x, V.y, cam.position.z - c.z, c.h]; }).filter(a => a[3] > 7 && Math.abs(a[1]) < .9 && Math.abs(a[2]) < .85).sort((a, b) => a[3] - b[3]).slice(0, 6);
 return { update, near };
};
