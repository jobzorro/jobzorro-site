




const RULES = 6;
const EPOCH = '2026-10-01';
const RK = ['사원', '대리', '과장', '차장', '부장'];
const DAILY = ['higher', 'today', 'sniper', 'road', 'run', 'cup', 'line'];
const GAMES = DAILY.concat(['endless']);


function hash32(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
  return h >>> 0;
}
function rng(seed) {
  let a = hash32(String(seed));
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pickR(r, a) { return a[Math.floor(r() * a.length)]; }
function shuffleR(r, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }


function kstDay(ms) { return new Date((ms == null ? Date.now() : ms) + 9 * 3600e3).toISOString().slice(0, 10); }
function dayMs(day) { return Date.parse(day + 'T00:00:00Z'); }
function addDays(day, n) { return new Date(dayMs(day) + n * 864e5).toISOString().slice(0, 10); }
function dayIndex(day) { return Math.round((dayMs(day) - dayMs(EPOCH)) / 864e5); }
function dow(day) { return new Date(dayMs(day)).getUTCDay(); }

const V6_FROM = '2026-11-09';
function v6(day) { return day >= V6_FROM || (typeof globalThis !== 'undefined' && globalThis.__V6 === true); }
function isoWeek(day) {
  const wd = (dow(day) + 6) % 7, thu = dayMs(day) + (3 - wd) * 864e5, y = new Date(thu).getUTCFullYear();
  return y + '-W' + String(1 + Math.floor((thu - Date.UTC(y, 0, 1)) / 864e5 / 7)).padStart(2, '0');
}
function weekDays(day) { const mon = addDays(day, -((dow(day) + 6) % 7)); return [0, 1, 2, 3, 4, 5, 6].map(k => addDays(mon, k)); }
function msToMidnight(ms) { const k = (ms == null ? Date.now() : ms) + 9 * 3600e3; return 864e5 - (k % 864e5); }


function load(D) {
  const all = D.co.map(r => ({ n: r[0], o: r[1], slug: r[2], ind: r[3], m: r[4], rk: r[5], g: r[6], ex: r[7], to: r[8], tt: r[9], s0: r[10],
    sido: r[11], exR: r[12], lg: r[13] || '', lt: r[14] || 0, hl: r[15], grp: r[16], jump: r[17] || 0, rt: r[18] || 0, my: r[19] || 0, pub: r[20], ag: r[21] || 0, yoy: r[22] == null ? null : r[22], up: r[23] == null ? null : r[23] }));
  const by = {}; all.forEach(c => { by[c.n] = c; });
  const P = all.filter(c => c.g), H = P.filter(c => c.hl);
  H.forEach((c, i) => { c.tier = i < 120 ? 0 : i < 400 ? 1 : 2; });
  P.forEach(c => { if (c.tier == null) c.tier = 3; });
  const med = {}, gs = {};
  P.forEach(c => { (gs[c.grp] = gs[c.grp] || []).push(c.rk[2]); });
  Object.keys(gs).forEach(g => { const a = gs[g].sort((x, y) => x - y); med[g] = a[Math.floor(a.length / 2)]; });
  P.forEach(c => { c.twist = c.rk[2] / med[c.grp]; });
  const ver = hash32(P.map(c => [c.n, c.rk.join(','), c.m, c.ex, c.exR, c.to, c.tt, c.s0, c.sido, c.hl, c.grp, c.jump, c.rt, c.my, c.pub, c.ag].join(':')).join('|')).toString(36) + '-' + P.length;
  return { all, by, P, H, med, nego: D.nego, ver };
}


const STATS = {
  pay: { lb: '과장 연봉', v: c => c.rk[2], hi: 1 },
  s0: { lb: '신입 기준 연봉', v: c => c.s0 || 0, hi: 1 },
  tt: { lb: '평균 근속', v: c => c.tt || 0, hi: 1 },
  to: { lb: '1년 퇴사율', v: c => c.to || 0, hi: 0 },
  ex: { lb: '임원 평균 연봉', v: c => (c.exR ? c.ex : 0), hi: 1 },
};
const HIGHER_N = 10, HIGHER_MS = 15000;
function higherBand(i) { return i < 3 ? [1.18, 1.8] : i < 7 ? [1.07, 1.3] : [1.02, 1.13]; }
function findPair(r, list, key, b, used, same) {
  const S = STATS[key];
  for (let t = 0; t < 900; t++) {
    const a = pickR(r, list), c = pickR(r, list);
    if (a === c || used[a.n] || used[c.n]) continue;
    if (same && t < 500 && a.grp !== c.grp) continue;
    const va = S.v(a), vc = S.v(c);
    if (!(va > 0 && vc > 0) || (key === 'to' && (va < .01 || vc < .01))) continue;
    const q = Math.max(va, vc) / Math.min(va, vc);
    if (q >= b[0] && q <= b[1]) return [a, c];
  }
  return null;
}
function higherWin(q, ctx) { const S = STATS[q.k], va = S.v(ctx.by[q.a]), vb = S.v(ctx.by[q.b]); return (va > vb) === !!S.hi ? 'a' : 'b'; }
function genHigher(day, ctx) {
  const r = rng('higher|' + day), keys = shuffleR(r, ['pay', 'pay', 's0', 's0', 'tt', 'tt', 'to', 'to', 'ex', 'ex']), used = {}, qs = [];
  const L = ctx.H.filter(c => c.tier < 2);
  for (let i = 0; i < HIGHER_N; i++) {
    let pr = null;
    for (let b = 0; !pr && b < 3; b++) pr = findPair(r, b < 2 ? L : ctx.P, keys[i], b ? [1.02, 3] : higherBand(i), used, r() < .4);
    used[pr[0].n] = used[pr[1].n] = 1;
    qs.push({ a: pr[0].n, b: pr[1].n, k: keys[i] });
  }
  return { game: 'higher', day, qs };
}

function endlessQ(r, ctx, round, streak, used) {
  const k = round <= 3 ? 'pay' : pickR(r, ['pay', 'pay', 's0', 'tt', 'to', 'ex']);
  const b = streak < 3 ? [1.15, 1.6] : streak < 7 ? [1.07, 1.25] : [1.02, 1.12];
  const pr = findPair(r, ctx.P, k, b, used, r() < .4) || findPair(r, ctx.P, k, b, {}, false);
  return { a: pr[0].n, b: pr[1].n, k };
}
function higherBonus(ms) { ms = Math.max(0, Math.min(HIGHER_MS, Number(ms) || 0)); return Math.round(20 * (HIGHER_MS - ms) / HIGHER_MS); }

function scoreHigher(pz, ans, ctx) {
  ans = Array.isArray(ans) ? ans : [];
  let score = 0, ok = 0, ms = 0; const per = [];
  pz.qs.forEach((q, i) => {
    const x = ans[i] || {}, t = Math.max(0, Number(x.ms) || 0);
    const hit = (x.p === 'a' || x.p === 'b') && t <= HIGHER_MS && x.p === higherWin(q, ctx);
    const pts = hit ? 100 + higherBonus(t) : 0;
    ok += hit ? 1 : 0; score += pts; ms += Math.min(t, HIGHER_MS); per.push(pts);
  });
  return { score, aux: ok, perfect: ok === HIGHER_N, per, ms };
}



const TODAY_N = 8, TODAY_PICKS = 3, TODAY_CLUES = 5;
const TODAY_BASE = 500, TODAY_CLUE = 80, TODAY_MISS = 60, TODAY_FLOOR = 50;
const TODAY_SAME = [3, 5, 7];
function todayAns(day, ctx) {
  const k = dayIndex(day), blk = Math.floor(k / 30), pos = k - blk * 30, half = ((blk % 2) + 2) % 2;
  const cand = ctx.H.filter(c => (hash32('half|' + c.n) & 1) === half);
  const r = rng('today|' + blk), T = [0, 1, 2].map(t => shuffleR(r, cand.filter(c => c.tier === t))), ptr = [0, 0, 0];
  let ans = null;
  for (let j = 0; j <= pos; j++) {
    const w = dow(addDays(EPOCH, blk * 30 + j));
    const allowed = w === 1 ? [0] : w === 5 ? [1] : (w === 0 || w === 6) ? [2] : [0, 1];
    let t = allowed.length > 1 && r() < .5 ? allowed[1] : allowed[0];
    if (ptr[t] >= T[t].length) t = [0, 1, 2].find(x => ptr[x] < T[x].length);
    ans = T[t][ptr[t]++];
  }
  return ans;
}


function todayCands(A, day, ctx, N, same) {
  N = N || TODAY_N;
  const r = rng('today8|' + day), t = A.tier, used = { [A.n]: 1 }, out = [];
  const L = ctx.H.filter(c => c.n !== A.n && c.tier <= t);
  const far = c => Math.abs(Math.log(c.m / A.m));
  const take = (list, k) => { shuffleR(r, list).forEach(c => { if (out.length < k && !used[c.n]) { used[c.n] = 1; out.push(c); } }); };
  const near = L.filter(c => c.grp === A.grp).sort((x, y) => far(x) - far(y) || (x.n < y.n ? -1 : 1));
  const want = same != null ? same : TODAY_SAME[t] || 5;
  take(t === 0 ? near : near.slice(0, want + (t === 1 ? 6 : 3)), want);
  take(near, want);
  const rest = L.filter(c => c.grp !== A.grp);
  take(t === 0 ? rest : rest.filter(c => far(c) < Math.log(3)), N - 1);
  take(rest, N - 1);
  return shuffleR(r, out.concat([A])).map(c => c.n);
}
function genToday(day, ctx, v) {
  const A = todayAns(day, ctx);
  v = v || (day >= TODAY2_FROM ? 3 : 1);
  if (v === 4) return { game: 'today', v: 4, day, no: dayIndex(day) + 1, ans: A.n, tier: A.tier, cands: todayCands(A, day, ctx, T4_N, [3, 4, 5][A.tier] || 4) };
  if (v === 3) { const P = t3Premise(A, day, ctx); return { game: 'today', v: 3, day, no: dayIndex(day) + 1, ans: A.n, tier: A.tier, pre: P.pre, cands: P.cands }; }
  if (v === 2) return { game: 'today', v: 2, day, no: dayIndex(day) + 1, ans: A.n, tier: A.tier };
  return { game: 'today', day, no: dayIndex(day) + 1, ans: A.n, tier: A.tier, cands: todayCands(A, day, ctx) };
}



const TODAY2_FROM = '2026-11-01', TODAY2_TRIES = 7, TODAY2_STEP = 60;
const TODAY2_COLS = [['grp', '업종'], ['sido', '지역'], ['m', '직원 수'], ['s', '사원 연봉'], ['tt', '평균 근속']];

function today2Cell(k, A, G) {
  if (k === 'grp') return { st: A.grp === G.grp ? 'g' : 'x', dir: 0 };
  if (k === 'sido') return !A.sido || !G.sido ? { st: 'n', dir: 0 } : { st: A.sido === G.sido ? 'g' : 'x', dir: 0 };
  const v = c => k === 'm' ? c.m : k === 's' ? c.rk[0] : c.tt || 0, a = v(A), g = v(G);
  if (!(a > 0 && g > 0)) return { st: 'n', dir: 0 };
  const near = k === 'tt' ? [Math.abs(a - g) <= .5, Math.abs(a - g) <= 2] : k === 'm' ? [a / g <= 1.1 && g / a <= 1.1, a / g <= 1.6 && g / a <= 1.6] : [a / g <= 1.04 && g / a <= 1.04, a / g <= 1.12 && g / a <= 1.12];
  return { st: A.n === G.n || near[0] ? 'g' : near[1] ? 'y' : 'x', dir: A.n === G.n || near[0] ? 0 : a > g ? 1 : -1 };
}
function today2Row(pz, ctx, name) { const A = ctx.by[pz.ans], G = ctx.by[name]; return TODAY2_COLS.map(c => today2Cell(c[0], A, G)); }

function simToday2(pz, log, ctx) {
  if (!Array.isArray(log) || log.length > TODAY2_TRIES) return null;
  let solved = false, done = false; const seen = {}, seq = [];
  for (const a of log) {
    const c = typeof a === 'string' && ctx.by[a];
    if (done || !c || !c.hl || !c.g || seen[a]) return null;
    seen[a] = 1;
    if (a === pz.ans) { solved = done = true; seq.push('o'); } else seq.push('x');
    if (log.length && seq.length >= TODAY2_TRIES) done = true;
  }
  return { n: log.length, solved, done, wrong: seq.filter(x => x === 'x').length, seq: seq.join('') };
}



const T3_N = 12, T3_MAXQ = 5, T3_FREE = 0, T3_Q = 50, T3_EARLY = 150, T3_EARLY_MAX = 2, T3_FLOOR = 50;

const T3_KEYS = { grp: c => c.grp, sido: c => c.sido || '', pub: c => (c.pub ? 1 : 0), m: c => c.m, s0: c => c.s0 || 0, r1: c => c.rk[1], r2: c => c.rk[2], r4: c => c.rk[4],
  tt: c => c.tt || 0, to: c => c.to || 0, rt: c => c.rt || 0, ag: c => c.ag || 0, my: c => c.my || 0, jump: c => c.jump || 0,

  ex: c => c.ex || 0, lad: c => Math.round(c.rk[4] / c.rk[0] * 100) / 100, tw: c => Math.round(c.twist * 100) / 100, yoy: c => c.yoy, up: c => c.up };
function t3Ask(c, q) {
  q = String(q || ''); if (q[0] === '~') { const r = t3Ask(c, q.slice(1)); return r === null ? null : !r; }
  const m = /^([a-z0-9]+):(.{1,24})$/.exec(q); if (!m || !c || !T3_KEYS[m[1]]) return null;
  const v = T3_KEYS[m[1]](c); if (v == null) return null;
  if (m[1] === 'grp' || m[1] === 'sido') return v === m[2];
  const x = Number(m[2]); if (!isFinite(x)) return null;
  return v > x;
}



const T3_PRE = ['r4:10000', 'r1:6000', 'r2:8000', 'm:10000', '~m:1000', 'tt:15', '~tt:6', 'pub:0', 'ag:40', 'my:5', 'rt:3.6', 'jump:0', 's0:5000', '~to:0.05', 'grp:', 'sido:'];
const T3_NEEDS = ['tt', 'rt', 's0', 'to', 'ag', 'ex'];
const t3Has = (c, k) => { const v = T3_KEYS[k](c); return v != null && (T3_NEEDS.indexOf(k) < 0 || v > 0); };


const T3_PRE2_FROM = '2026-11-02';
const T3_PRE2 = ['r4:10000', 's0:5000', 'r1:6000', 'ex:30000', 'lad:2', 'tw:1.2', 'my:5', '~my:-3', 'up:15', 'yoy:5', '~yoy:1',
  'tt:15', '~tt:5', '~to:0.1', 'to:0.3', 'pub:0', 'ag:35', 'rt:3.5', '~rt:2.7', 'grp:', 'sido:'];
const T3_PRE2_TAIL = ['m:10000', '~m:1000'];

const T3_PRE3 = ['r4:10000', 's0:5000', 'r1:6000', 'r2:8000', 'tt:15', '~tt:5', 'pub:0', 'ag:40'];
function t3Premise(A, day, ctx) {
  const r = rng('t3pre|' + day), list = shuffleR(r, (v6(day) ? T3_PRE3 : day >= T3_PRE2_FROM ? T3_PRE2 : T3_PRE).filter(q => q !== 'grp:' && q !== 'sido:')).concat(day >= T3_PRE2_FROM ? T3_PRE2_TAIL : [], ['grp:' + A.grp, A.sido ? 'sido:' + A.sido : '']).filter(Boolean);
  const key = q => q.replace('~', '').split(':')[0], has = t3Has;
  for (const q of list) {
    const k = key(q);
    if (!has(A, k) || t3Ask(A, q) !== true) continue;
    const base = ctx.H.filter(c => c.n !== A.n && has(c, k)), near = base.filter(c => c.tier <= Math.max(1, A.tier)), P = near.length >= 40 ? near : base;
    const yes = P.filter(c => t3Ask(c, q)), no = P.filter(c => !t3Ask(c, q)), ny = 3 + (r() < .5 ? 1 : 0);
    if (yes.length < ny || no.length < T3_N - 1 - ny) continue;
    return { pre: q, cands: shuffleR(r, shuffleR(r, yes).slice(0, ny).concat(shuffleR(r, no).slice(0, T3_N - 1 - ny)).map(c => c.n).concat([A.n])) };
  }
  return { pre: '', cands: todayCands(A, day, ctx, T3_N, [4, 5, 6][A.tier] || 5) };
}
function t3Final(pz, alive, log, ctx) {
  let pool = alive.filter(n => n !== pz.ans);
  if (ctx && pz.pre && v6(pz.day)) { const fit = pool.filter(n => t3Ask(ctx.by[n], pz.pre) === true); if (fit.length) pool = fit; }
  const L = pool.length ? pool : pz.cands.filter(n => n !== pz.ans);
  const h = hash32('t3d|' + pz.day + '|' + log.join('|')), d = L[h % L.length];
  return h & 1 ? [pz.ans, d] : [d, pz.ans];
}


const T3_FIN = 3;
function t3Seed(pz, qs) { return 't3q|' + pz.day + '|' + qs.join(','); }
function t3Used(pz, qs) { const U = {}; qs.forEach(q => { U[q] = 1; }); if (pz.pre) U[pz.pre.replace('~', '')] = 1; return U; }
function t3CanFin(pz, alive, asks, qs, ctx) {
  if (!v6(pz.day)) return true;
  return alive.length <= T3_FIN || asks >= T3_MAXQ || !t3Questions(alive, ctx, t3Used(pz, qs), 6, pz.pre, t3Seed(pz, qs)).length;
}
function simToday3(pz, log, ctx) {
  if (!Array.isArray(log) || log.length > T3_MAXQ + T3_EARLY_MAX + 1) return null;
  const A = ctx.by[pz.ans], nv = v6(pz.day); let alive = pz.cands.slice(), asks = 0, ew = 0, solved = false, done = false, early = false, fin = null; const steps = [], qs = [], seq = [];
  for (let i = 0; i < log.length; i++) {
    const a = log[i];
    if (done || typeof a !== 'string') return null;
    if (a[0] === '?') {
      const q = a.slice(1), yes = t3Ask(A, q); if (yes === null || asks >= T3_MAXQ || qs.indexOf(q) >= 0) return null;
      if (nv && t3Questions(alive, ctx, t3Used(pz, qs), 6, pz.pre, t3Seed(pz, qs)).indexOf(q) < 0) return null;
      const out = alive.filter(n => t3Ask(ctx.by[n], q) !== yes); alive = alive.filter(n => out.indexOf(n) < 0);
      asks++; qs.push(q); steps.push({ q, yes, out }); seq.push('q'); continue;
    }
    if (a[0] === '!') {
      const n = a.slice(1); if (alive.indexOf(n) < 0 || ew >= T3_EARLY_MAX) return null;
      if (n === pz.ans) { solved = done = early = true; seq.push('O'); continue; }
      ew++; alive = alive.filter(x => x !== n); steps.push({ g: n, out: [n] }); seq.push('e'); continue;
    }
    if (nv && !t3CanFin(pz, alive, asks, qs, ctx)) return null;
    fin = t3Final(pz, alive, log.slice(0, i), nv ? ctx : null);
    if (fin.indexOf(a) < 0) return null;
    solved = a === pz.ans; done = true; seq.push(solved ? 'o' : 'x');
  }
  const R = { alive, asks, ew, early, solved, done, steps, fin: fin || t3Final(pz, alive, log, nv ? ctx : null), seq: seq.join('') };
  if (nv) { R.qs = qs; R.canFin = t3CanFin(pz, alive, asks, qs, ctx); }
  return R;
}
function today3Pts(asks, ew) { return Math.max(T3_FLOOR, 500 - T3_Q * Math.max(0, asks - T3_FREE) - T3_EARLY * (ew || 0)); }

const T3_VALS = { m: [300, 500, 1000, 2000, 3000, 5000, 10000, 20000, 30000], s0: [3000, 3500, 4000, 4500, 5000, 5500, 6000], r1: [4000, 4500, 5000, 5500, 6000, 6500, 7000, 8000],
  r2: [5000, 6000, 7000, 8000, 9000, 10000], r4: [7000, 8000, 9000, 10000, 12000, 15000], tt: [3, 5, 7, 10, 12, 15, 18, 20], to: [.03, .05, .08, .1, .15, .2],
  rt: [3, 3.2, 3.4, 3.6, 3.8, 4], ag: [10, 20, 30, 40, 50], pub: [0], my: [0], jump: [0],
  ex: [10000, 15000, 20000, 30000, 40000], lad: [1.6, 1.8, 2, 2.2], tw: [1], yoy: [2, 3, 5, 7], up: [5, 10, 15, 20] };


const T3_PICK = 5;
function t3Questions(alive, ctx, used, lim, pre, seed) {
  const C = alive.map(n => ctx.by[n]), N = C.length, cand = [], U = used || {}, PK = String(pre || '').replace('~', '').split(':')[0];
  const bal = q => { const y = C.filter(c => t3Ask(c, q)).length; return y > 0 && y < N ? Math.abs(y - N / 2) / N : null; };
  if (seed != null) {
    const r = rng(seed), K = {}, add = (k, x) => { (K[k] = K[k] || []).push(x); };
    ['grp', 'sido'].forEach(k => { if (k === PK) return; const seen = {}; C.forEach(c => { const v = T3_KEYS[k](c); if (v && !seen[v]) { seen[v] = 1; const q = k + ':' + v, b = bal(q); if (b != null && !U[q]) add(k, [q, b]); } }); });
    Object.keys(T3_VALS).forEach(k => { if (k === PK || C.some(c => !t3Has(c, k))) return; T3_VALS[k].forEach(v => { const q = k + ':' + v, b = bal(q); if (b != null && !U[q]) add(k, [q, b]); }); });
    const out = Object.keys(K).sort().map(k => { const L = K[k].sort((a, c) => a[1] - c[1] || (a[0] < c[0] ? -1 : 1)).slice(0, T3_PICK); return L[Math.floor(r() * L.length)][0]; });
    return shuffleR(r, out).slice(0, lim || 6);
  }
  ['grp', 'sido'].forEach(k => { if (k === PK) return; const seen = {}; C.forEach(c => { const v = T3_KEYS[k](c); if (v && !seen[v]) { seen[v] = 1; const q = k + ':' + v, b = bal(q); if (b != null && !U[q]) cand.push([q, b]); } }); });
  Object.keys(T3_VALS).forEach(k => {
    if (k === PK || C.some(c => !t3Has(c, k))) return;
    const b = T3_VALS[k].map(v => [k + ':' + v, bal(k + ':' + v)]).filter(x => x[1] != null && !U[x[0]]).sort((a, c) => a[1] - c[1])[0]; if (b) cand.push(b);
  });
  const best = {}; cand.forEach(x => { const k = x[0].split(':')[0]; if (k === 'grp' || k === 'sido') { if (!best[k] || x[1] < best[k][1]) best[k] = x; } });
  const L = cand.filter(x => { const k = x[0].split(':')[0]; return !(k === 'grp' || k === 'sido') || best[k] === x; }).sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1));
  return L.slice(0, lim || 6).map(x => x[0]);
}


const T4_N = 10, T4_TRIES = 4, T4_STEP = 120;
function simToday4(pz, log, ctx) {
  if (!Array.isArray(log) || log.length > T4_TRIES) return null;
  let solved = false, done = false; const seen = {}, seq = [];
  for (const a of log) {
    if (done || typeof a !== 'string' || pz.cands.indexOf(a) < 0 || seen[a]) return null;
    seen[a] = 1;
    if (a === pz.ans) { solved = done = true; seq.push('o'); } else seq.push('x');
    if (seq.length >= T4_TRIES) done = true;
  }
  return { n: log.length, solved, done, wrong: seq.filter(x => x === 'x').length, seq: seq.join('') };
}
function today4Pts(miss) { return Math.max(0, 500 - T4_STEP * miss); }
function today2Pts(miss) { return Math.max(0, 500 - TODAY2_STEP * miss); }

function today2Emoji(pz, ctx, log) { return log.map(n => today2Row(pz, ctx, n).map(c => c.st === 'g' ? '🟩' : c.st === 'y' ? '🟨' : '⬛').join('')); }

function sizeBand(m) { return m < 1000 ? '1,000명 미만' : m < 3000 ? '1,000~3,000명' : m < 5000 ? '3,000~5,000명' : m < 10000 ? '5,000명~1만 명' : m < 30000 ? '1만~3만 명' : '3만 명 이상'; }
function ageBand(a) { return a >= 38 ? '38년 이상' : a >= 30 ? '30~37년' : a >= 20 ? '20~29년' : a >= 10 ? '10~19년' : '10년 안'; }
function fmtMan(v) { return Math.round(v).toLocaleString('ko-KR'); }
function todayClues(pz, ctx) {
  const A = ctx.by[pz.ans];

  const age = A.tt > 0 ? { k: 'tt', lb: '평균 근속', v: A.tt.toFixed(1) + '년', sub: '' }
    : { k: 'pay', lb: '과장 연봉', v: '약 ' + fmtMan(Math.round(A.rk[2] / 100) * 100) + '만원', sub: '근속 자료가 없어 대신' };
  const last = A.rt > 0 ? { k: 'rt', lb: '평점', v: '★ ' + A.rt.toFixed(1) + ' / 5', sub: '잡플래닛·블라인드 평균' }
    : A.my ? { k: 'my', lb: '직원 증감', v: (A.my > 0 ? '+' : '') + A.my.toFixed(1) + '%', sub: '1년 사이 · 평점 자료가 없어 대신' }
    : { k: 'top', lb: '부장 연봉', v: '약 ' + fmtMan(Math.round(A.rk[4] / 100) * 100) + '만원', sub: '평점 자료가 없어 대신' };
  return [
    { k: 'grp', lb: '업종', v: A.grp, sub: '' },
    { k: 'm', lb: '직원 수', v: sizeBand(A.m), sub: '' },
    { k: 's', lb: '사원 연봉', v: '약 ' + fmtMan(Math.round(A.rk[0] / 100) * 100) + '만원', sub: '연봉 연구소 추정' },
    age, last];
}


function simToday(pz, log) {
  if (!Array.isArray(log) || log.length > TODAY_CLUES - 1 + TODAY_PICKS) return null;
  let open = 1, solved = false, done = false; const wrong = [], seq = [];
  for (const a of log) {
    if (done || typeof a !== 'string') return null;
    if (a === '?') { if (open >= TODAY_CLUES) return null; open++; seq.push('c'); continue; }
    if (pz.cands.indexOf(a) < 0 || wrong.indexOf(a) >= 0) return null;
    if (a === pz.ans) { solved = done = true; seq.push('o'); continue; }
    wrong.push(a); seq.push('x'); open = Math.min(TODAY_CLUES, open + 1);
    if (wrong.length >= TODAY_PICKS) done = true;
  }
  return { open, wrong, solved, done, seq: seq.join('') };
}
function todayPts(open, miss) { return Math.max(TODAY_FLOOR, TODAY_BASE - TODAY_CLUE * (open - 1) - TODAY_MISS * miss); }


function scoreToday(pz, ans, ctx) {
  if (pz.v === 3) {
    const Q = simToday3(pz, ans && ans.log, ctx);
    if (!Q || !Q.done) return { score: 0, aux: 0, solved: false, bad: true, perfect: false, seq: '' };
    return { score: Q.solved ? today3Pts(Q.asks, Q.ew) : 0, aux: Q.solved ? Q.asks + 1 : 0, solved: Q.solved, early: Q.early, ew: Q.ew, seq: Q.seq, perfect: Q.solved && Q.asks <= 1 && !Q.ew, open: Q.asks, wrong: [] };
  }
  if (pz.v === 4) {
    const Q = simToday4(pz, ans && ans.log, ctx);
    if (!Q || !Q.done) return { score: 0, aux: 0, solved: false, bad: true, perfect: false, seq: '' };
    return { score: Q.solved ? today4Pts(Q.wrong) : 0, aux: Q.solved ? Q.n : 0, solved: Q.solved, seq: Q.seq, perfect: Q.solved && Q.n <= 2, open: Q.n, wrong: [] };
  }
  if (pz.v === 2) {
    const Q = simToday2(pz, ans && ans.log, ctx);
    if (!Q || !Q.done) return { score: 0, aux: 0, solved: false, bad: true, perfect: false, seq: '' };
    return { score: Q.solved ? today2Pts(Q.wrong) : 0, aux: Q.solved ? Q.n : 0, solved: Q.solved, seq: Q.seq, perfect: Q.solved && Q.n <= 2, open: Q.n, wrong: [] };
  }
  const R = simToday(pz, ans && ans.log);
  if (!R || !R.done) return { score: 0, aux: 0, solved: false, bad: true, perfect: false, open: 1, wrong: [], seq: '' };
  const score = R.solved ? todayPts(R.open, R.wrong.length) : 0;
  return { score, aux: R.solved ? R.open : 0, solved: R.solved, open: R.open, wrong: R.wrong, seq: R.seq, perfect: R.solved && R.open <= 2 };
}

function todayEmoji(R) { return ['🔎'.repeat(R.open) + '⬜'.repeat(TODAY_CLUES - R.open), R.seq.replace(/c/g, '').replace(/x/g, '❌').replace(/o/g, '✅')]; }
function firstChar(n) { const m = String(n).replace(/^\s*(\(주\)|㈜|주식회사)\s*/, '').match(/[가-힣A-Za-z0-9]/); return m ? m[0].toUpperCase() : '?'; }


const SNIPER_N = 5, SN_LO = 2000, SN_HI = 22000, SN_STEP = 50;
function genSniper(day, ctx) {
  const r = rng('sniper|' + day), ranks = shuffleR(r, [0, 1, 2, 3, 4]), tw = Math.floor(r() * SNIPER_N), used = {};
  const known = ctx.H.filter(c => c.tier < 2), twist = known.filter(c => c.twist >= 1.35 || c.twist <= .72);
  const qs = ranks.map((ri, i) => {
    const L = i === tw && twist.length ? twist : known;
    let c = null;
    for (let t = 0; t < 600; t++) { c = pickR(r, L); if (!used[c.n] && c.rk[ri] < SN_HI - 500 && c.rk[ri] > SN_LO + 300) break; }
    used[c.n] = 1;
    return { n: c.n, ri, tw: i === tw ? 1 : 0 };
  });
  return { game: 'sniper', day, qs };
}
function sniperErr(truth, v) { return Math.round((v - truth) / truth * 1000) / 10; }


const SN2_FROM = '2026-12-28';
function sniperRule(day) { return String(day || '') >= SN2_FROM ? { ok: 5, cut: 3 } : { ok: 3, cut: 4 }; }
function sniperPts(e, day) { const R = sniperRule(day); e = Math.abs(e); return e <= R.ok ? 100 : Math.max(0, 100 - R.cut * Math.ceil(e - R.ok - 1e-9)); }
function sniperVal(v) { v = Number(v); return isFinite(v) && v > 0 ? Math.max(SN_LO, Math.min(SN_HI, Math.round(v / SN_STEP) * SN_STEP)) : null; }

function scoreSniper(pz, ans, ctx) {
  ans = Array.isArray(ans) ? ans : [];
  let score = 0; const per = [], errs = [];
  pz.qs.forEach((q, i) => {
    const v = sniperVal(ans[i]), truth = ctx.by[q.n].rk[q.ri];
    const e = v == null ? null : sniperErr(truth, v), pts = e == null ? 0 : sniperPts(e, pz.day);
    score += pts; per.push(pts); errs.push(e);
  });
  return { score, aux: errs.filter(e => e != null).length, perfect: score >= 450, per, errs };
}



function curve(c, x) {
  x = Math.max(0, x);
  const i = Math.min(4, Math.floor(x / 4)), f = (x - 4 * i) / 4;
  return i < 4 ? c.rk[i] + (c.rk[i + 1] - c.rk[i]) * f : c.rk[4] * Math.min(1.1, 1 + .01 * (x - 16));
}

function negoMul(u, N) {
  const a = N.p25 - (N.p50 - N.p25), z = N.p75 + (N.p75 - N.p50);
  return u < .25 ? a + (N.p25 - a) * u / .25 : u < .5 ? N.p25 + (N.p50 - N.p25) * (u - .25) / .25
    : u < .75 ? N.p50 + (N.p75 - N.p50) * (u - .5) / .25 : N.p75 + (z - N.p75) * Math.min(1, (u - .75) / .25);
}


const ROAD_SC = { new: '신입 공채', jr: '중고신입', dev: '개발자', pub: '공기업 준비생' };
const ROAD_WEEK = ['pub', 'new', 'jr', 'dev', 'new', 'jr', 'pub'];


const ROAD_SC_FROM = '2026-10-29';
function roadScen(day) { return day < ROAD_SC_FROM ? 'new' : ROAD_WEEK[dow(day)]; }
const DEV_GRP = { 'IT·게임': 1, '통신·미디어': 1, '반도체·전자': 1 };
function devCo(c) { return !!DEV_GRP[c.grp]; }
function genRoad1(day, ctx) {
  const sc = roadScen(day);
  if (sc !== 'new') return genRoadSc(sc, day, ctx);

  const r = rng('road|' + day), used = {}, P = ctx.P;
  const hiPay = P.slice().sort((a, b) => b.rk[2] - a.rk[2] || (a.n < b.n ? -1 : 1)).slice(0, 250);
  const take = (list, f) => {
    for (let t = 0; t < 400; t++) { const c = pickR(r, list); if (!used[c.n] && (!f || f(c))) { used[c.n] = 1; return c; } }
    const c = list.find(x => !used[x.n]) || P.find(x => !used[x.n]); used[c.n] = 1; return c;
  };
  const sz = [P.filter(c => c.m >= 5000), P.filter(c => c.m >= 1500 && c.m < 5000), P.filter(c => c.m < 1500)];
  const u3 = () => [0, 1, 2].map(() => [r(), r(), r()]);
  const steps = [{ o: shuffleR(r, sz.map(L => ({ n: take(L.length ? L : P).n, kind: 'new' }))), u: u3() }];
  for (let k = 1; k < 5; k++) {
    const A = take(hiPay), B = take(P, c => c.my >= 8 || (c.rt && c.rt < 3.2) || c.jump);
    steps.push({ o: shuffleR(r, [{ n: A.n, kind: 'same' }, { n: B.n, kind: 'up' }]), u: u3() });
  }
  return { game: 'road', day, sc, steps };
}




function genRoadSc(sc, day, ctx) {
  const r = rng('road|' + sc + '|' + day), used = {}, P = ctx.P;
  const byPay = L => L.slice().sort((a, b) => b.rk[2] - a.rk[2] || (a.n < b.n ? -1 : 1));
  const take = (list, f) => {
    for (let t = 0; t < 400; t++) { const c = pickR(r, list); if (!used[c.n] && (!f || f(c))) { used[c.n] = 1; return c; } }
    const c = list.find(x => !used[x.n] && (!f || f(x))) || list.find(x => !used[x.n]) || P.find(x => !used[x.n]); used[c.n] = 1; return c;
  };
  const u3 = () => [0, 1, 2].map(() => [r(), r(), r()]);
  const shaky = c => c.my >= 8 || (c.rt && c.rt < 3.2) || c.jump;
  const pz = { game: 'road', day, sc, steps: [] };
  if (sc === 'jr') {
    const home = take(P.filter(c => c.m < 1500 && c.m >= 200));
    pz.x0 = 2; pz.home = home.n;
    const big = [P.filter(c => c.m >= 5000), P.filter(c => c.m >= 1500 && c.m < 5000)];
    pz.steps.push({ o: shuffleR(r, big.map(L => ({ n: take(L).n, kind: 'jr' }))), u: u3() });
    const hiPay = byPay(P).slice(0, 250);
    for (let k = 1; k < 5; k++) { const A = take(hiPay), B = take(P, shaky); pz.steps.push({ o: shuffleR(r, [{ n: A.n, kind: 'same' }, { n: B.n, kind: 'up' }]), u: u3() }); }
  } else if (sc === 'dev') {
    const DV = P.filter(devCo), hiPay = byPay(DV).slice(0, 50);
    const sz = [DV.filter(c => c.m >= 3000), DV.filter(c => c.m >= 800 && c.m < 3000), DV.filter(c => c.m < 800)];
    pz.steps.push({ o: shuffleR(r, sz.map(L => ({ n: take(L.length ? L : DV).n, kind: 'new' }))), u: u3() });
    for (let k = 1; k < 5; k++) { const A = take(hiPay), B = take(DV, shaky); pz.steps.push({ o: shuffleR(r, [{ n: A.n, kind: 'same' }, { n: B.n, kind: 'up' }]), u: u3() }); }
  } else {
    const PB = P.filter(c => c.pub), priv = byPay(P.filter(c => !c.pub)).slice(0, 250);
    const sz = [PB.filter(c => c.m >= 5000), PB.filter(c => c.m >= 2000 && c.m < 5000), PB.filter(c => c.m < 2000)];
    pz.steps.push({ o: shuffleR(r, sz.map(L => ({ n: take(L.length ? L : PB).n, kind: 'new' }))), u: u3() });
    for (let k = 1; k < 5; k++) { const A = take(PB), B = take(priv); pz.steps.push({ o: shuffleR(r, [{ n: A.n, kind: 'same' }, { n: B.n, kind: 'up' }]), u: u3() }); }
  }
  return pz;
}


function roadOffer(ctx, o, x, s) {
  const T = ctx.by[o.n], N = ctx.nego;
  const O = o.kind === 'new' ? (T.s0 || T.rk[0] * .92) : o.kind === 'jr' ? (T.s0 || T.rk[0] * .92) * 1.05
    : Math.max(s * .92, Math.min(curve(T, x + (o.kind === 'up' ? 4 : 0)), s * 1.5));
  return { O, lo: Math.round(O * negoMul(0, N) / N.p50 / 100) * 100, hi: Math.round(O * negoMul(1, N) / N.p50 / 100) * 100,
    reach: o.kind !== 'new' && O >= s * 1.3 };
}
function roadRisk(c) { return Math.min(.25, Math.max(.03, (c.to || 0) * 1.5)) + (c.rt && c.rt < 3 ? .08 : 0) + (c.my <= -10 ? .05 : 0); }

function roadRiskSc(pz, c) { const p = roadRisk(c); return pz.sc === 'pub' && c.pub ? p * .3 : p; }
function roadPicks(picks) { return [0, 1, 2, 3, 4].map(k => { const p = Math.floor(Number((picks || [])[k])); return p >= 0 && p <= 2 ? p : 2 - (k === 0 ? 2 : 0); }); }

function roadStart(pz, ctx) { const c = pz.home ? ctx.by[pz.home] : null, x = pz.x0 || 0; return { x, c, s: c ? curve(c, x - 1) : 0 }; }

function simRoad1(pz, ctx, picks) {
  picks = roadPicks(picks);
  const N = ctx.nego, years = [], log = [], S0 = roadStart(pz, ctx);
  let x = S0.x, s = S0.s, c = S0.c;
  for (let k = 0; k < 5; k++) {
    const st = pz.steps[k], p = picks[k], u = st.u[p], o = (k === 0 && !pz.home) || p < 2 ? st.o[p] : null;
    let moved = false, failed = false, start = 0, nego = 0;
    if (o) {
      const of = roadOffer(ctx, o, x, s);
      if (of.reach && u[0] < .35) failed = true;
      else { moved = true; c = ctx.by[o.n]; nego = k ? negoMul(u[1], N) / N.p50 : 1; start = of.O * nego; }
    }
    if (!moved) start = s * curve(c, x) / curve(c, x - 1);
    let y2 = start * curve(c, x + 1) / curve(c, x), ev = '', bonus = 0;
    const pr = roadRiskSc(pz, c);
    if (u[2] < pr) { ev = 'cut'; y2 = start; }
    else if (pz.sc === 'dev' && devCo(c) && u[2] > .78) { ev = 'stock'; bonus = start * (c.my >= 8 ? .9 : .35); }
    else if (c.jump && u[2] < pr + .6) { ev = 'jump'; bonus = start * Math.min(c.jump, 80) / 100 * .5; }
    else if (u[2] > .9) { ev = 'star'; y2 *= 1.05; }
    years.push(Math.round(start), Math.round(y2 + bonus));
    log.push({ k, x, pick: p, o: o ? o.n : '', kind: o ? o.kind : 'stay', co: c.n, moved, failed, ev,
      start: Math.round(start), y2: Math.round(y2), bonus: Math.round(bonus), nego: Math.round(nego * 1000) / 1000 });
    s = y2; x += 2;
  }
  const total = years.reduce((a, b) => a + b, 0), e = years.findIndex(v => v >= 10000);
  return { years, log, total, eok: e < 0 ? 0 : e + 1, picks };
}

function scoreRoad1(pz, ans, ctx) { const R = simRoad1(pz, ctx, ans); return { score: R.total, aux: R.eok, perfect: false, picks: R.picks, R }; }









const ENDINGS1 = [['startup', '스타트업 대박'], ['boss', '억대 연봉 부장'], ['hopper', '이직의 신'], ['lifer', '대기업 정년각'],
  ['survivor', '구조조정 생존자'], ['burnout', '번아웃 퇴사'], ['normal', '무난한 직장인']];
const roadTopCache = new WeakMap();

function roadTotals(pz, ctx) {
  let a = roadTopCache.get(pz);
  if (!a) { a = []; for (let n = 0; n < 243; n++) a.push(simRoad1(pz, ctx, [0, 1, 2, 3, 4].map(k => Math.floor(n / 3 ** k) % 3)).total); a.sort((x, y) => y - x); roadTopCache.set(pz, a); }
  return a;
}
function roadEnding1(pz, ctx, picks) {
  const R = simRoad1(pz, ctx, picks), L = R.log, by = ctx.by;
  const moves = L.filter(l => l.moved && (l.k > 0 || !!pz.home)).length, cuts = L.filter(l => l.ev === 'cut').length;
  let run = 0, low = 0;
  L.forEach(l => { const c = by[l.co]; run = c.rt > 0 && c.rt < 3 ? run + 1 : 0; low = Math.max(low, run); });
  const top = roadTotals(pz, ctx), cut5 = top[Math.ceil(top.length * .05) - 1];
  const id = L.some(l => (l.ev === 'jump' || l.ev === 'stock') && by[l.co].my >= 8) ? 'startup'
    : R.total >= cut5 && R.eok > 0 ? 'boss'
    : moves >= 4 ? 'hopper'
    : moves === 0 && !L.some(l => l.failed) && cuts <= 1 && by[L[0].co].m >= 5000 ? 'lifer'
    : cuts >= 2 ? 'survivor'
    : low >= 3 ? 'burnout'
    : 'normal';
  return { id, lb: ENDINGS1.find(e => e[0] === id)[1], moves, cuts, low, top: top.indexOf(R.total) + 1, R };
}






const ROAD2_FROM = '2026-10-30';
function roadV(day) { return day >= ROAD2_FROM ? 2 : 1; }

const ROAD3_FROM = '2026-11-02';
function road3(day) { return day >= ROAD3_FROM || (typeof globalThis !== 'undefined' && globalThis.__ROAD3 === true); }

const WEEK_OFF = { road: ['2026-W44'] };
function weekOff(game, day) { return (WEEK_OFF[game] || []).indexOf(isoWeek(day)) >= 0; }

const R2_SLOTS = [[0, 'job'], [1, 'work'], [2, 'life'], [3, 'job'], [5, 'work'], [6, 'life'], [7, 'job'], [8, 'work'],
  [10, 'life'], [11, 'work'], [12, 'job'], [13, 'life'], [15, 'work'], [16, 'job'], [17, 'life'], [18, 'work']];
const R2_N = R2_SLOTS.length + 1;

const R2_W = { money: 25, hp: 2, cr: 2, hap: 2 };
function r2Score(total, S) { return Math.round(total / 10000 * R2_W.money + S.hp * R2_W.hp + S.cr * R2_W.cr + S.hap * R2_W.hap); }
function genRoad2(day, ctx) {
  const base = genRoad1(day, ctx), r = rng('road2|' + day), P = ctx.P;
  const used = {}; base.steps.forEach(st => st.o.forEach(o => { used[o.n] = 1; }));
  if (base.home) used[base.home] = 1;
  const mid = P.filter(c => !used[c.n] && c.m >= 300 && c.m < 3000 && !c.pub);
  const spare = [0, 1, 2].map(() => { const c = pickR(r, mid.length ? mid : P); used[c.n] = 1; return c.n; });
  const ed = R2_SLOTS.map(() => r()), u = R2_SLOTS.map(() => [0, 1, 2].map(() => [r(), r(), r()])), yd = Array.from({ length: 20 }, () => r());
  return Object.assign({}, base, { v: 2, spare, ed, u, yd, v3: road3(day) ? 1 : 0, dk: day }, v6(day) ? { v6: 1 } : {});
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function r2Add(S, d) { ['hp', 'cr', 'hap'].forEach(k => { if (d[k]) S[k] = clamp(S[k] + d[k], 0, 100); }); }
const PARTNER = '배우자';



const R2_EV = {

  w_weekend: { t: 'work', ch: [0, 2], q: S => '팀장님이 조심스럽게 물었다. "이번 분기 큰 프로젝트, 맡아 볼래요? 주말도 좀 써야 할 거예요."',
    o: () => [
      { lb: '맡는다', h: { cr: 2, hp: -1, m: 1 }, f: (S, u) => { r2Add(S, { cr: 8, hp: -8 }); if (u[0] < .5) { S.bonus += S.s * .08; return '프로젝트가 잘 끝났다. 특별 성과급을 받았다.'; } return '결과는 평범했다. 그래도 일을 크게 보는 법을 배웠다.'; } },
      { lb: '이번엔 사양한다', h: { hap: 1, cr: -1 }, f: S => { r2Add(S, { hap: 3, cr: -2, hp: 2 }); return '주말은 지켰다. 프로젝트는 동기에게 돌아갔다.'; } }] },
  w_study: { t: 'work', ch: [0, 2], q: () => '퇴근 후 다니는 야간 대학원과 직무 자격증 과정 안내 메일이 왔다.',
    o: () => [
      { lb: '대학원에 등록한다', h: { cr: 2, hp: -1, hap: -1 }, f: S => { r2Add(S, { cr: 10, hp: -6, hap: -2 }); S.cert = 1; return '2년 동안 저녁이 없었다. 대신 이력서에 굵은 한 줄이 생겼다.'; } },
      { lb: '자격증만 딴다', h: { cr: 1 }, f: S => { r2Add(S, { cr: 5, hp: -2 }); return '주말 몇 달을 들여 자격증을 땄다.'; } },
      { lb: '지금은 쉰다', h: { hp: 1 }, f: S => { r2Add(S, { hp: 4, hap: 1 }); return '퇴근 후엔 그냥 쉬었다. 그것도 필요했다.'; } }] },
  w_mentor: { t: 'work', ch: [1, 2], q: () => '신입 후배의 사수를 맡아 달라는 부탁을 받았다.',
    o: () => [
      { lb: '맡는다', h: { cr: 1, hap: 1, hp: -1 }, f: S => { r2Add(S, { cr: 4, hap: 4, hp: -3 }); return '가르치면서 내가 더 배웠다. 후배는 지금도 연락을 한다.'; } },
      { lb: '내 일이 먼저다', h: { cr: 1 }, f: S => { r2Add(S, { cr: 2, hap: -1 }); return '내 일에 집중했다. 조금 미안한 마음은 남았다.'; } }] },
  w_conflict: { t: 'work', ch: [0, 3], c: (S, c) => !c.rt || c.rt < 3.6, q: () => '새로 온 팀장과 자꾸 부딪힌다. 회의가 끝나면 머리가 지끈거린다.',
    o: () => [
      { lb: '참고 버틴다', h: { hp: -1, cr: 1 }, f: S => { r2Add(S, { hp: -7, cr: 2 }); return '1년을 버텼다. 팀장이 먼저 다른 부서로 갔다.'; } },
      { lb: '인사팀과 면담한다', h: { hap: 1 }, f: (S, u) => { if (u[0] < .55) { r2Add(S, { hap: 6 }); return '다른 팀으로 옮겼다. 숨통이 트였다.'; } r2Add(S, { cr: -4, hap: -3 }); return '면담 이야기가 팀장 귀에 들어갔다. 한동안 불편했다.'; } },
      { lb: '이직을 준비한다', h: { cr: 1, hp: -1 }, f: S => { r2Add(S, { hp: -2, cr: 1 }); S.hunt = 1; return '헤드헌터 몇 명에게 이력서를 보내 두었다. 다음 제안은 협상이 수월할 것 같다.'; } }] },
  w_reorg: { t: 'work', ch: [0, 3], c: (S, c) => c.my >= 8 || c.my <= -5, w: 1.3, q: () => '조직 개편 공지. 새로 생기는 팀에 사람을 모은다고 한다.',
    o: () => [
      { lb: '새 팀에 자원한다', h: { cr: 2, hp: -1 }, f: (S, u) => { if (u[0] < .6) { r2Add(S, { cr: 8 }); S.raise *= 1.03; return '새 팀이 자리를 잡았다. 연봉도 조금 올랐다.'; } r2Add(S, { cr: 2, hp: -5 }); return '새 팀은 1년 만에 다시 쪼개졌다. 고생만 했다.'; } },
      { lb: '지금 자리에 남는다', h: { hap: 1 }, f: S => { r2Add(S, { hap: 1 }); return '남았다. 바뀐 건 자리 배치 정도였다.'; } }] },
  w_cut: { t: 'work', ch: [1, 3], c: (S, c, pz) => !S.su && !S.retired && roadRiskSc(pz, c) >= .1, w: 2, q: () => '구조조정 소문이 현실이 됐다. "앞으로 2년 연봉 동결"이라는 공지가 붙었다.',
    o: S => [
      { lb: '버틴다', h: { m: -1, hp: -1 }, f: S => { S.freeze = 2; S.cuts++; S.cutStay = S.cn; r2Add(S, { hp: -5, cr: 1 }); return '2년 동안 연봉이 그대로였다. 그래도 자리는 지켰다.'; } },
      { lb: '희망퇴직하고 옮긴다', h: { m: 0, hap: -1 }, f: (S, u, ctx, pz) => { S.bonus += S.s * .6; S.mul = .7; S.cuts++; r2Move(S, ctx.by[pz.spare[0]], S.s * .97); r2Add(S, { hap: -3 }); return '위로금을 받고 나왔다. 몇 달 쉬고 ' + S.cname + '에 들어갔다.'; } }] },
  w_head: { t: 'work', ch: [0, 3], c: S => !S.retired && !S.su, q: () => '모르는 번호로 전화가 왔다. 헤드헌터였다. "지금보다 조건 좋은 자리가 있어요."',
    o: () => [
      { lb: '면접만 본다', h: { cr: 1, hp: -1 }, f: S => { S.hunt = 1; r2Add(S, { cr: 2, hp: -2 }); return '시장에서 내 값이 얼마인지 알게 됐다. 다음 이직 협상이 유리해졌다.'; } },
      { lb: '정중히 끊는다', h: { hap: 1 }, f: S => { r2Add(S, { hap: 2 }); return '지금 자리가 좋다고 답했다. 번호는 저장해 두었다.'; } }] },
  w_overseas: { t: 'work', ch: [1, 2], c: (S, c) => c.m >= 3000 && !S.su, q: () => '해외 법인 3년 파견 공고가 났다. 지원자가 많지 않다고 한다.',
    o: S => [
      { lb: '지원한다', h: { cr: 2, m: 1, hap: -1 }, f: S => { r2Add(S, { cr: 10, hp: -3, hap: S.married ? -8 : -2 }); S.raise *= 1.06; S.abroad = 1; return S.married ? '3년을 떨어져 지냈다. 영상 통화가 일상이 됐다.' : '낯선 도시에서 3년. 일도 사람도 넓어졌다.'; } },
      { lb: '여기서의 생활이 먼저다', h: { hap: 1 }, f: S => { r2Add(S, { hap: 3 }); return '남았다. 파견은 후배가 갔다.'; } }] },
  w_side: { t: 'work', ch: [0, 2], q: () => '퇴근 후 사이드 프로젝트를 같이 하자는 친구의 연락이 왔다.',
    o: () => [
      { lb: '같이 한다', h: { cr: 1, hp: -1, m: 1 }, f: (S, u) => { r2Add(S, { cr: 5, hp: -5, hap: 2 }); if (u[0] < .22) { S.bonus += S.s * .3; return '작은 서비스가 예상보다 잘 됐다. 쏠쏠한 부수입이 생겼다.'; } return '돈은 안 됐지만, 만드는 재미를 알았다.'; } },
      { lb: '응원만 한다', h: { hap: 1 }, f: S => { r2Add(S, { hap: 2, hp: 1 }); return '응원만 했다. 친구는 꽤 오래 그 일을 했다.'; } }] },
  w_star: { t: 'work', ch: [1, 3], q: () => '연말 평가 시즌. 함께 낸 큰 성과를 누구 몫으로 적을지 고민된다.',
    o: () => [
      { lb: '내 성과로 강하게 쓴다', h: { m: 1, cr: 1, hap: -1 }, f: (S, u) => { if (u[0] < .55) { S.raise *= 1.05; r2Add(S, { cr: 5 }); return '고과 S. 연봉이 한 번 더 올랐다.'; } r2Add(S, { hap: -5, cr: 1 }); return '평가는 그대로였고, 팀 분위기만 차가워졌다.'; } },
      { lb: '팀 몫으로 나눈다', h: { hap: 1, cr: 1 }, f: S => { r2Add(S, { hap: 5, cr: 2 }); return '팀이 나를 다시 봤다. 다음 프로젝트에 다들 나를 불렀다.'; } }] },
  w_night: { t: 'work', ch: [0, 3], c: (S, c) => !c.rt || c.rt < 3.4, w: 1.2, q: () => '마감 시즌. 몇 주째 밤 11시 퇴근이다.',
    o: () => [
      { lb: '끝까지 달린다', h: { cr: 1, hp: -2 }, f: S => { r2Add(S, { cr: 5, hp: -9 }); return '마감은 맞췄다. 거울 속 얼굴이 낯설었다.'; } },
      { lb: '칼퇴를 지킨다', h: { hp: 1, cr: -1 }, f: S => { r2Add(S, { hp: 3, cr: -3 }); return '정시에 나왔다. 눈치는 좀 보였다.'; } }] },
  w_founder: { t: 'work', ch: [1, 3], ch6: [1, 2], w: 1.6, c: S => S.cr >= 45 && !S.su && !S.retired, q: () => '예전 동료가 차린 회사에서 합류 제안이 왔다. 연봉은 깎이지만 지분을 준다고 한다.',
    o: () => [
      { lb: '합류한다', h: { m: -1, cr: 1, hap: 1 }, f: (S, u, ctx, pz) => { S.su = 1; S.suY = S.y + 3; S.suU = u[0]; S.moves++; S.cname = '동료의 스타트업'; S.s *= .85; r2Add(S, { cr: 4, hap: 4, hp: -4 }); return '명함이 바뀌었다. 3년 뒤에 결판이 난다.'; } },
      { lb: '거절한다', h: { hap: 0 }, f: S => { r2Add(S, { hap: 1 }); return '응원한다고 답했다. 가끔 소식을 찾아본다.'; } }] },
  w_retire: { t: 'work', ch: [3, 3], c: (S, c) => !S.su && !S.retired && c.m >= 1000, w: 1.5, q: () => '희망퇴직 공고가 났다. 위로금 조건이 나쁘지 않다.',
    o: () => [
      { lb: '신청하고 2막을 연다', h: { m: 0, hap: 2, hp: 1 }, f: S => { S.bonus += S.s * 1.2; S.retired = 1; S.cname = '인생 2막(작은 회사·자문)'; S.s *= .55; r2Add(S, { hap: 8, hp: 8 }); return '위로금을 받고 나왔다. 일은 줄었고, 저녁이 생겼다.'; } },
      { lb: '정년까지 간다', h: { hp: -1 }, f: S => { r2Add(S, { hp: -2, cr: 2 }); return '남았다. 사무실이 조금 조용해졌다.'; } }] },
  w_quietW: { t: 'work', ch: [0, 3], w: .3, q: () => '큰일 없는 한 해. 일이 손에 익었다.',
    o: () => [
      { lb: '업무를 넓힌다', h: { cr: 1 }, f: S => { r2Add(S, { cr: 4, hp: -2 }); return '옆 팀 일까지 배워 두었다.'; } },
      { lb: '여유를 즐긴다', h: { hp: 1, hap: 1 }, f: S => { r2Add(S, { hp: 3, hap: 2 }); return '오랜만에 숨을 골랐다.'; } }] },

  w_glass: { t: 'work', ch: [1, 2], g: 0, w: 1.4, q: () => '같은 성과를 낸 동기가 먼저 승진했다. 이유를 물으니 "다음엔 꼭"이라는 답만 돌아왔다.',
    o: () => [
      { lb: '근거를 들고 이의를 낸다', h: { cr: 1, m: 1 }, f: (S, u) => { if (u[0] < .55) { S.raise *= 1.04; r2Add(S, { cr: 6 }); return '평가가 다시 열렸다. 늦었지만 승진했다.'; } r2Add(S, { cr: 2, hap: -4 }); return '결과는 바뀌지 않았다. 그래도 기록은 남겼다.'; } },
      { lb: '이직으로 돌파한다', h: { cr: 1 }, f: S => { S.hunt = 1; r2Add(S, { cr: 3, hp: -2 }); return '조용히 이력서를 다듬었다. 다음 제안은 협상이 수월할 것 같다.'; } },
      { lb: '이번엔 넘긴다', h: { hap: -1 }, f: S => { r2Add(S, { hap: -3, hp: 1 }); return '넘겼다. 대신 다음 평가 자료를 미리 모았다.'; } }] },
  w_mentorW: { t: 'work', ch: [0, 1], g: 0, q: () => '회사에 롤모델로 삼을 여자 선배가 거의 없다. 다른 회사 여성 리더 모임에서 초대를 받았다.',
    o: () => [
      { lb: '나가 본다', h: { cr: 1, hap: 1 }, f: S => { r2Add(S, { cr: 5, hap: 3, hp: -2 }); return '먼저 길을 간 사람들이 있었다. 고민이 조금 가벼워졌다.'; } },
      { lb: '바빠서 넘긴다', h: { hp: 1 }, f: S => { r2Add(S, { hp: 2 }); return '다음 기회로 미뤘다.'; } }] },
  w_drink: { t: 'work', ch: [0, 1], g: 1, q: () => '선배들이 "남자는 술자리에서 크는 거야"라며 2차, 3차로 붙잡는다.',
    o: () => [
      { lb: '끝까지 남는다', h: { cr: 1, hp: -1 }, f: S => { r2Add(S, { cr: 4, hp: -6 }); return '선배들과 가까워졌다. 다음 날 아침이 길었다.'; } },
      { lb: '먼저 일어난다', h: { hp: 1 }, f: S => { r2Add(S, { hp: 3, cr: -1, hap: 1 }); return '내일 일정을 핑계로 먼저 나왔다. 아무 일도 없었다.'; } }] },
  w_transfer: { t: 'work', ch: [1, 2], g: 1, w: 1.4, c: S => !S.su, q: () => '지방 사업장 순환 근무 차례가 돌아왔다. "남자들은 다 한 번씩 가."',
    o: () => [
      { lb: '간다', h: { cr: 2, m: 1, hap: -1 }, f: S => { r2Add(S, { cr: 7, hap: S.married ? -7 : -3, hp: -2 }); S.raise *= 1.04; return '2년을 지방에서 보냈다. 현장을 아는 사람이 됐다.'; } },
      { lb: '사정을 말하고 남는다', h: { hap: 1, cr: -1 }, f: S => { r2Add(S, { cr: -3, hap: 3 }); return '이번엔 빠졌다. 인사 기록에 작은 메모가 남았다.'; } },
      { lb: '이참에 이직을 본다', h: { cr: 1 }, f: S => { S.hunt = 1; r2Add(S, { cr: 2, hp: -2 }); return '이직 시장을 알아봤다. 다음 제안은 협상이 수월할 것 같다.'; } }] },
  w_home: { t: 'work', fixed: 1, q: () => '회사 밖에서 보내는 한 해. 아이는 하루가 다르게 자란다.',
    o: () => [
      { lb: '복귀 준비 공부를 한다', h: { cr: 1, hp: -1 }, f: S => { r2Add(S, { cr: 7, hp: -3 }); return '아이가 잠든 밤마다 강의를 들었다. 업계 소식도 놓치지 않았다.'; } },
      { lb: '아이와의 시간에 집중한다', h: { hap: 2 }, f: S => { r2Add(S, { hap: 6, hp: 2 }); return '이 시간은 다시 오지 않는다고 생각했다.'; } }] },

  w_team: { t: 'work', fixed: 1, q: S => S.cr >= (S.v6 ? 40 : 55) ? '팀장 자리가 비었다. 상무님이 불렀다. "팀 한번 맡아 볼래요?"' : '후배가 먼저 팀장이 됐다. 축하 회식 자리가 조금 길게 느껴졌다.',
    o: S => S.cr >= (S.v6 ? 40 : 55) ? [
      { lb: '팀장을 맡는다', h: { cr: 2, m: 1, hp: -1 }, f: S => { S.track = 'mgr'; S.raise *= 1.06; r2Add(S, { cr: 12, hp: -6, hap: -2 }); return '팀장이 됐다. 내 일보다 팀원 일을 먼저 보게 됐다.'; } },
      { lb: '실무 전문가로 남는다', h: { cr: 1, hap: 1 }, f: S => { S.track = 'exp'; r2Add(S, { cr: 7, hap: 4 }); return '직접 일하는 쪽을 골랐다. 이 분야에서 내 이름이 알려지기 시작했다.'; } }] : [
      { lb: '축하하고 내 일을 한다', h: { hap: 1, cr: 1 }, f: S => { r2Add(S, { hap: 2, cr: 4 }); return '진심으로 축하했다. 내 속도로 가기로 했다.'; } },
      { lb: '전문가 길을 정한다', h: { cr: 1 }, f: S => { S.track = 'exp'; r2Add(S, { cr: 6, hp: -2 }); return '관리자 대신 전문가 쪽으로 방향을 잡았다.'; } },
      { lb: '이직을 알아본다', h: { cr: 1, hp: -1 }, f: S => { S.hunt = 1; r2Add(S, { cr: 2, hp: -2 }); return '이력서를 꺼냈다. 다음 제안은 협상이 수월할 것 같다.'; } }] },
  w_exec: { t: 'work', fixed: 1, q: S => S.su ? '스타트업에서 맞는 몇 번째 겨울. 투자 시장이 얼어붙었다는 뉴스가 이어진다.' : S.retired ? '두 번째 일터에도 익숙해졌다.' : S.track === 'mgr' ? '임원 승진 후보 명단에 이름이 올랐다.' : S.track === 'exp' ? '업계 세미나에서 강연 요청이 들어왔다.' : '20년 차를 앞두고, 다음 10년을 생각하게 됐다.',
    o: S => S.su || S.retired ? [
      { lb: '버틴다', h: { cr: 1, hp: -1 }, f: S => { r2Add(S, { cr: 4, hp: -4 }); return '한 해를 더 버텼다.'; } },
      { lb: '속도를 늦춘다', h: { hp: 1, hap: 1 }, f: S => { r2Add(S, { hp: 4, hap: 3 }); return '일을 조금 줄였다.'; } }]
      : S.track === 'mgr' ? [
      { lb: '임원에 도전한다', h: { cr: 2, m: 1, hp: -1 }, f: (S, u) => { const p = S.v6 ? clamp((S.cr - 25) / 50, .15, .8) : clamp((S.cr - 40) / 70, .1, .8); if (u[0] < p) { S.exec = 1; S.raise *= S.v6 ? 1.05 : 1.1; r2Add(S, S.v6 ? { cr: 10, hp: -10, hap: -4 } : { cr: 20, hp: -6 }); return '임원이 됐다. 1년 계약직이라는 말이 실감 났다.'; } r2Add(S, { cr: -3, hap: -4 }); return '이번엔 아니었다. 명단에서 이름이 빠졌다.'; } },
      { lb: '팀장으로 남는다', h: { hap: 1, hp: 1 }, f: S => { r2Add(S, { hap: 4, hp: 3 }); return '팀장 자리가 좋다고 말했다. 진심이었다.'; } }]
      : S.track === 'exp' ? [
      { lb: '책을 쓰고 강연한다', h: { cr: 2, m: 1, hp: -1 }, f: S => { S.bonus += S.s * .05; r2Add(S, { cr: 12, hp: -4 }); return '책 한 권이 나왔다. 이 분야에서 찾는 사람이 됐다.'; } },
      { lb: '조용히 일한다', h: { hap: 1 }, f: S => { r2Add(S, { hap: 3, cr: 2 }); return '말보다 일로 남기기로 했다.'; } }]
      : [
      { lb: '창업을 준비한다', h: { cr: 1, hp: -1, hap: 1 }, f: S => { r2Add(S, { cr: 6, hp: -5, hap: 3 }); S.prep = 1; S.prepY = S.y; return '주말마다 사업 계획서를 고쳤다.'; } },
      { lb: '자격·학위를 딴다', h: { cr: 2, hp: -1 }, f: S => { r2Add(S, { cr: 8, hp: -5 }); return '늦은 공부였다. 그래서 더 집중했다.'; } },
      { lb: '지금 자리를 지킨다', h: { hap: 1, hp: 1 }, f: S => { r2Add(S, { hap: 3, hp: 2 }); return '지금 자리에서 할 수 있는 일을 했다.'; } }] },


  l_love: { t: 'life', ch: [0, 0], ch6: [0, 1], w6: 3, c6: S => !S.dating && !S.married, q: () => '친구가 소개팅을 주선하겠다고 한다. 요즘 주말이 조금 허전하긴 했다.',
    o: () => [
      { lb: '나가 본다', h: { hap: 2 }, f: S => { S.dating = 1; r2Add(S, { hap: 7, hp: -1 }); return '생각보다 말이 잘 통했다. 주말 약속이 생겼다.'; } },
      { lb: '일에 집중한다', h: { cr: 1 }, f: S => { r2Add(S, { cr: 4 }); return '지금은 일이 먼저라고 생각했다.'; } },
      { lb: '혼자만의 취미를 찾는다', h: { hap: 1, hp: 1 }, f: S => { r2Add(S, { hap: 4, hp: 4 }); return '주말마다 산에 갔다. 혼자인 시간이 좋아졌다.'; } }] },
  l_money: { t: 'life', ch: [0, 1], q: () => '첫 목돈이 모였다. 통장을 몇 번이나 다시 들여다봤다.',
    o: () => [
      { lb: '부모님께 여행을 보내 드린다', h: { hap: 2 }, f: S => { r2Add(S, { hap: 6 }); return '부모님이 사진을 잔뜩 보내왔다.'; } },
      { lb: '나에게 투자한다', h: { cr: 1 }, f: S => { r2Add(S, { cr: 4, hap: 1 }); return '강의와 책에 썼다. 아깝지 않았다.'; } },
      { lb: '그대로 모은다', h: { hap: 1 }, f: S => { r2Add(S, { hap: 2, hp: 1 }); return '숫자가 늘어나는 걸 보는 것도 즐거웠다.'; } }] },
  l_move: { t: 'life', ch: [0, 2], q: () => '출퇴근에 왕복 세 시간. 회사 근처 집 공고를 봤다.',
    o: () => [
      { lb: '이사한다', h: { hp: 1, hap: 1 }, f: S => { r2Add(S, { hp: 6, hap: 2 }); return '아침 한 시간이 생겼다.'; } },
      { lb: '그대로 산다', h: { hp: -1 }, f: S => { r2Add(S, { hp: -3, hap: 1 }); return '지하철에서 책을 읽기로 했다.'; } }] },
  l_house: { t: 'life', ch: [1, 2], q: () => '전세 계약이 끝나 간다. 마침 청약 공고가 났다.',
    o: () => [
      { lb: '청약을 넣는다', h: { hap: 1 }, f: (S, u) => { if (u[0] < .3) { r2Add(S, { hap: 10 }); return '당첨됐다. 몇 번이고 문자를 다시 봤다.'; } r2Add(S, { hap: -2 }); return '떨어졌다. 다음 공고를 달력에 적었다.'; } },
      { lb: '전세를 연장한다', h: { hap: 0 }, f: S => { r2Add(S, { hap: 1 }); return '익숙한 동네에 2년 더 살기로 했다.'; } },
      { lb: '부모님 댁 근처로 간다', h: { hp: 1, hap: 1 }, f: S => { r2Add(S, { hp: 3, hap: 3 }); return '주말 저녁을 부모님과 자주 먹었다.'; } }] },
  l_trip: { t: 'life', ch: [1, 3], q: () => '안식 휴가 2주를 쓸 수 있게 됐다.',
    o: () => [
      { lb: '멀리 떠난다', h: { hap: 1, hp: 1 }, f: S => { r2Add(S, { hap: 6, hp: 6 }); return '처음 가 보는 도시에서 2주를 보냈다.'; } },
      { lb: '밀린 일을 정리한다', h: { cr: 1, hp: -1 }, f: S => { r2Add(S, { cr: 3, hp: -2 }); return '휴가는 다음으로 미뤘다.'; } }] },
  l_friends: { t: 'life', ch: [1, 3], q: () => '오랜만의 동기 모임. 다들 사는 모습이 제각각이다.',
    o: () => [
      { lb: '모임을 자주 만든다', h: { hap: 1 }, f: S => { r2Add(S, { hap: 5, hp: -1 }); return '한 달에 한 번 모이기로 했다. 정말로 지켰다.'; } },
      { lb: '운동 모임을 만든다', h: { hp: 1, hap: 1 }, f: S => { r2Add(S, { hp: 5, hap: 2 }); return '토요일 아침마다 같이 뛰었다.'; } }] },
  l_check: { t: 'life', ch: [2, 3], q: () => '건강검진 결과지에 빨간 글씨가 늘었다.',
    o: () => [
      { lb: '운동을 시작한다', h: { hp: 2 }, f: S => { r2Add(S, { hp: 10, cr: -1 }); return '퇴근 후 한 시간은 운동하는 시간이 됐다.'; } },
      { lb: '나중에 챙긴다', h: { hp: -1 }, f: S => { r2Add(S, { hp: -4, cr: 2 }); return '일이 바빴다. 결과지는 서랍에 들어갔다.'; } }] },
  l_kidschool: { t: 'life', ch: [3, 3], c: S => S.kids, w: 1.6, q: () => '아이가 중학교에 간다. 학원 이야기가 식탁에 자주 오른다.',
    o: () => [
      { lb: '아이와 더 많이 논다', h: { hap: 2 }, f: S => { r2Add(S, { hap: 8, cr: -1 }); return '주말엔 아이와 자전거를 탔다.'; } },
      { lb: '학군 좋은 곳으로 이사', h: { hap: 0, hp: -1 }, f: S => { r2Add(S, { hap: 2, hp: -4 }); return '출퇴근은 멀어졌지만 아이는 새 학교에 잘 적응했다.'; } }] },
  l_quietL: { t: 'life', ch: [0, 3], w: .3, q: () => '조용히 지나간 한 해. 저녁 시간이 조금 남는다.',
    o: () => [
      { lb: '책을 읽는다', h: { cr: 1, hap: 1 }, f: S => { r2Add(S, { cr: 2, hap: 2 }); return '한 해에 스무 권을 읽었다.'; } },
      { lb: '푹 쉰다', h: { hp: 1 }, f: S => { r2Add(S, { hp: 4 }); return '잘 쉬었다.'; } }] },

  l_houseM: { t: 'life', ch: [0, 1], ch6: [0, 2], g: 1, c: S => S.dating, c6: S => S.dating && !S.married, w: 2, q: () => '결혼 이야기가 나오자 "집은 남자가 해 와야지"라는 말이 먼저 나왔다.',
    o: () => [
      { lb: '대출로 집을 마련한다', h: { hap: 1, hp: -1 }, f: S => { r2Add(S, { hap: 4, hp: -5 }); return '집이 생겼다. 매달 갚는 숫자도 생겼다.'; } },
      { lb: '둘이 같이 모으자고 한다', h: { hap: 1 }, f: S => { r2Add(S, { hap: 3 }); return '이야기가 길어졌지만, 둘이 같은 계획을 세웠다.'; } }] },
  l_askW: { t: 'life', ch: [0, 1], g: 0, w: 1.4, q: () => '회식 자리에서 상사가 묻는다. "결혼은 언제 해? 하면 일은 계속할 거지?"',
    o: () => [
      { lb: '웃어넘긴다', h: { hap: -1 }, f: S => { r2Add(S, { hap: -2, cr: 1 }); return '웃어넘겼다. 집에 오는 길이 길었다.'; } },
      { lb: '정중하게 선을 긋는다', h: { hap: 1 }, f: (S, u) => { if (u[0] < .6) { r2Add(S, { hap: 4 }); return '"그건 제 계획대로 할게요." 그 뒤로는 묻지 않았다.'; } r2Add(S, { hap: 2, cr: -2 }); return '분위기가 잠깐 싸해졌다. 그래도 후회는 없다.'; } }] },

  l_marry: { t: 'life', fixed: 1, q: S => S.dating ? '오래 만난 사람과 결혼 이야기가 나왔다.' : '친구들의 청첩장이 쌓인다. 나는 어떻게 살고 싶은지 생각해 본다.',
    o: S => S.dating ? [
      { lb: '결혼한다', h: { hap: 2, hp: -1 }, f: S => { S.married = 1; r2Add(S, { hap: 12, hp: -2 }); return '작은 결혼식을 올렸다. ' + PARTNER + '와 같은 집으로 퇴근한다.'; } },
      { lb: '조금 더 미룬다', h: { hap: 0 }, f: S => { r2Add(S, { hap: -1, cr: 2 }); return '지금은 아니라고 말했다. ' + PARTNER + '가 될 사람은 기다려 주기로 했다.'; } },
      { lb: '헤어지고 내 길을 간다', h: { hap: -1, cr: 1 }, f: S => { S.dating = 0; S.solo = 1; r2Add(S, { hap: -4, cr: 4 }); return '서로 다른 길을 가기로 했다. 한동안 일에 몰두했다.'; } }] : [
      { lb: '소개를 받아 본다', h: { hap: 1 }, f: S => { S.dating = 1; r2Add(S, { hap: 4 }); return '좋은 사람을 만났다. 천천히 알아 가기로 했다.'; } },
      { lb: '혼자의 삶을 가꾼다', h: { hap: 1, hp: 1 }, f: S => { S.solo = 1; r2Add(S, { hap: 5, hp: 2 }); return '혼자 사는 집을 내 취향으로 채웠다.'; } }] },
  l_baby: { t: 'life', fixed: 1, q: S => S.married ? (S.g ? PARTNER + '가 임신 소식을 전했다. 반가운 마음 다음에 회사 생각이 났다.' : '아이가 생겼다. 기쁨 다음에 회사 생각이 따라왔다.')
      : S.dating ? '만나는 사람이 이제는 결혼하자고 한다.' : '혼자 산 지 10년. 시간이 꽤 내 것이다.',
    o: S => S.married ? (S.g ? [
      { lb: '육아휴직 1년 (팀 첫 남자)', h: { hap: 2, m: -2, cr: -1 }, f: (S, u, ctx) => { S.kids = 1; S.kidY = S.y; S.mul = .4; S.leave = 1; r2Add(S, { hap: 16, cr: -5, hp: -3 }); if (ctx.by[S.cn] && ctx.by[S.cn].rt && ctx.by[S.cn].rt < 3.3) { r2Add(S, { hap: -4, cr: -3 }); return '팀에서 처음 쓰는 남자 육아휴직이었다. 눈치가 보였지만 아이의 첫걸음을 봤다.'; } return '팀에서 처음 쓰는 남자 육아휴직이었다. 아이의 첫걸음을 내 눈으로 봤다.'; } },
      { lb: PARTNER + '가 쉬고, 나는 칼퇴한다', h: { hap: 1, hp: -1 }, f: S => { S.kids = 1; S.kidY = S.y; r2Add(S, { hap: 9, hp: -5 }); return '6시 퇴근을 지켰다. 밤에는 내가 아이를 재웠다.'; } },
      { lb: '가장이니 일에 더 집중한다', h: { cr: 1, m: 1, hap: -1 }, f: S => { S.kids = 1; S.kidY = S.y; S.raise *= 1.03; r2Add(S, { cr: 5, hap: 1, hp: -6 }); return '야근을 마다하지 않았다. 아이 사진은 휴대폰으로 더 많이 봤다.'; } }]
      : [
      { lb: '출산휴가와 육아휴직 1년', h: { hap: 2, m: -2, cr: -1 }, f: (S, u, ctx) => { S.kids = 1; S.kidY = S.y; S.mul = .4; S.leave = 1; r2Add(S, { hap: 15, cr: -6, hp: -4 }); if (ctx.by[S.cn] && ctx.by[S.cn].rt && ctx.by[S.cn].rt < 3.3) { S.backHit = 1; return '1년을 아이와 보냈다. 복귀해 보니 내 자리에 다른 사람이 앉아 있었다.'; } return '1년을 아이와 보냈다. 복귀한 날 팀원들이 꽃을 준비해 두었다.'; } },
      { lb: '휴가만 쓰고 단축근무로 복귀', h: { hap: 1, m: -1, hp: -1 }, f: S => { S.kids = 1; S.kidY = S.y; S.mul = .8; S.short = 2; r2Add(S, { hap: 9, hp: -5, cr: -1 }); return '석 달 만에 복귀했다. 2년 동안 4시에 퇴근해 아이를 데리러 갔다.'; } },
      { lb: '퇴사하고 아이에 집중', h: { hap: 2, m: -2, cr: -2 }, f: S => { S.kids = 1; S.kidY = S.y; S.off = 1; S.mul = .3; r2Add(S, { hap: 16, cr: -14, hp: -2 }); return '사원증을 반납했다. 2년 뒤에 다시 일하기로 마음먹었다.'; } }])
      : S.dating ? [
      { lb: '결혼한다', h: { hap: 2 }, f: S => { S.married = 1; r2Add(S, { hap: 11 }); return '늦은 만큼 단단한 결혼이었다.'; } },
      { lb: '지금처럼 지낸다', h: { hap: 1 }, f: S => { r2Add(S, { hap: 4 }); return '각자의 집, 같은 주말. 이대로도 좋았다.'; } }] : [
      { lb: '반려동물을 들인다', h: { hap: 2 }, f: S => { r2Add(S, { hap: 9, hp: 2 }); return '퇴근길 발걸음이 빨라졌다. 기다리는 녀석이 있다.'; } },
      { lb: '대학원에 간다', h: { cr: 2, hp: -1 }, f: S => { S.cert = 1; r2Add(S, { cr: 9, hp: -4 }); return '서른 중반의 대학원. 수업이 이렇게 재밌는 줄 몰랐다.'; } },
      { lb: '긴 여행을 떠난다', h: { hap: 2, hp: 1, m: -1 }, f: S => { S.mul = .85; r2Add(S, { hap: 9, hp: 7 }); return '무급휴가 두 달. 돌아와서 일이 다시 재밌어졌다.'; } }] },
  l_parent: { t: 'life', fixed: 1, ch: [3, 3], q: () => '부모님이 편찮으시다는 연락을 받았다.',
    o: () => [
      { lb: '가족돌봄휴직을 쓴다', h: { hap: 1, m: -1, cr: -1 }, f: S => { S.mul = .75; r2Add(S, { hap: 7, hp: -4, cr: -2 }); return '석 달을 병원에서 보냈다. 부모님 손을 오래 잡았다.'; } },
      { lb: '주말마다 내려간다', h: { hp: -1, hap: 1 }, f: S => { r2Add(S, { hp: -6, hap: 4 }); return '금요일 밤 기차가 익숙해졌다.'; } },
      { lb: '형제와 나눠 맡는다', h: { hap: 0 }, f: S => { r2Add(S, { hap: 1, hp: -1 }); return '돌아가며 챙기기로 했다. 단체 대화방이 바빠졌다.'; } }] },
  l_health: { t: 'life', fixed: 1, q: () => '아침에 일어나기가 힘들다. 몸이 먼저 신호를 보낸다.',
    o: () => [
      { lb: '석 달 쉰다', h: { hp: 2, m: -1 }, f: S => { S.mul = Math.min(S.mul, .75); r2Add(S, { hp: 25, cr: -3, hap: 3 }); return '석 달을 쉬었다. 다시 아침이 가벼워졌다.'; } },
      { lb: '운동부터 시작한다', h: { hp: 1 }, f: S => { r2Add(S, { hp: 12, cr: -1 }); return '새벽 수영을 시작했다.'; } },
      { lb: '조금만 더 버틴다', h: { hp: -1, cr: 1 }, f: S => { r2Add(S, { hp: -5, cr: 2 }); return '버텼다. 몸은 기억하고 있을 것이다.'; } }] },


  w_grad: { t: 'work', ch: [0, 2], v3: 1, w: 1.3, c: S => !S.cert && !S.su && !S.off, q: () => '야간 대학원 원서 마감이 이번 주다. 퇴근 후 2년, 어떤 전공으로 갈까?',
    o: S => r3Pick(S, 'grad', 3, R3_GRAD).map(m => ({ lb: m[0], h: m[1], f: (S, u) => { S.cert = 1; return m[2](S, u); } })) },

  w_suidea: { t: 'work', ch: [1, 2], v3: 1, w: 1.2, c: S => S.cr >= 40 && !S.su && !S.retired && !S.off && !S.suPlan, q: () => '샤워하다가 떠오른 사업 아이디어가 며칠째 머리에서 떠나지 않는다.',
    o: () => [
      { lb: '퇴사하고 창업한다', h: { cr: 1, hap: 1, m: -1 }, f: S => { S.suPlan = 1; S.suIdeaY = S.y; r2Add(S, { cr: 3, hap: 3, hp: -2 }); return '사표를 품에 넣고 다니기 시작했다. 아이템부터 정하기로 했다.'; } },
      { lb: '주말에 시제품만 만든다', h: { cr: 1, hp: -1 }, f: (S, u) => { r2Add(S, { cr: 3, hp: -4 }); if (u[0] < .3) { S.bonus += S.s * .15; return '시제품이 입소문을 탔다. 작은 부수입이 생겼다.'; } return '주말이 사라졌다. 그래도 만드는 건 재밌었다.'; } },
      { lb: '접는다', h: { hap: -1 }, f: S => { r2Add(S, { hap: -2, hp: 1 }); return '아이디어 노트를 서랍에 넣었다. 가끔 꺼내 본다.'; } }] },
  w_supick: { t: 'work', ch: [1, 3], v3: 1, w: 40, c: S => (S.suPlan || S.prep) && !S.su && !S.retired && !S.off, q: () => '창업 아이템 최종 후보 세 개. 이 중 하나에 앞으로 3년을 건다.',
    o: S => r3Pick(S, 'su', 3, R3_SU).map(it => ({ lb: it[0], h: { m: -1, cr: 2, hap: it[1] >= .45 ? 1 : 2 }, f: (S, u) => {
      S.su = 1; S.suMine = 1; S.suItem = it[0]; S.suP = it[1]; S.suPay = it[2]; S.suBase = S.s; S.suY = Math.min(S.y + 3, 19); S.suU = u[0]; S.moves++; S.suPlan = 0; S.prep = 0;
      S.cname = it[0] + ' 대표'; S.s *= .6; r2Add(S, { cr: 6, hap: 5, hp: -6 });
      return '\'' + it[0] + '\' 대표가 됐다. ' + it[3] + ' 3년 안에 결판이 난다.'; } })) },
  w_ai: { t: 'work', ch: [1, 3], v3: 1, q: () => '회사에 AI 자동화가 들어왔다. 내 업무의 절반이 사라질 수도 있다는 말이 돈다.',
    o: () => [
      { lb: 'AI를 제일 잘 쓰는 사람이 된다', h: { cr: 2, hp: -1, m: 1 }, f: S => { r2Add(S, { cr: 8, hp: -4 }); S.raise *= 1.03; return '사내 AI 담당이 됐다. 다들 나한테 물어본다.'; } },
      { lb: '사람만 할 수 있는 일로 옮긴다', h: { cr: 1, hap: 1 }, f: S => { r2Add(S, { cr: 4, hap: 3 }); return '고객을 만나는 일로 옮겼다. 사람 상대가 의외로 맞았다.'; } },
      { lb: '모른 척 버틴다', h: { cr: -1 }, f: (S, u) => { if (u[0] < .4) { r2Add(S, { cr: -6, hap: -4 }); return '내 업무가 정말 자동화됐다. 남는 시간이 불편했다.'; } r2Add(S, { cr: -2 }); return '생각보다 느리게 바뀌었다. 한숨 돌렸다.'; } }] },
  w_whistle: { t: 'work', ch: [1, 3], v3: 1, w: .7, c: S => !S.su && !S.retired, q: () => '부서 장부에서 이상한 숫자를 발견했다. 위에서 시킨 일인 것 같다.',
    o: () => [
      { lb: '감사팀에 제보한다', h: { cr: 1, hap: 1, hp: -1 }, f: (S, u) => { if (u[0] < .55) { r2Add(S, { cr: 10, hap: 5, hp: -3 }); return '감사가 시작됐다. 회사가 나를 다시 봤다.'; } r2Add(S, { cr: -6, hap: -4, hp: -4 }); S.hunt = 1; return '조용히 한직으로 밀려났다. 이력서를 다시 열었다.'; } },
      { lb: '상사에게 직접 묻는다', h: { cr: 1 }, f: (S, u) => { if (u[0] < .5) { r2Add(S, { cr: 4, hap: 2 }); return '실수였다고 했다. 숫자는 바로잡혔다.'; } r2Add(S, { hap: -5, hp: -2 }); return '"모르는 게 좋을 거야." 그 말이 오래 남았다.'; } },
      { lb: '못 본 척한다', h: { hap: -1 }, f: S => { r2Add(S, { hap: -4, hp: -1 }); return '눈을 감았다. 밤에 잠이 잘 안 왔다.'; } }] },
  w_mna: { t: 'work', ch: [1, 3], v3: 1, w: .8, c: S => !S.su && !S.retired && !S.off, q: () => '아침 뉴스에 우리 회사 매각 기사가 떴다. 메신저가 폭발했다.',
    o: () => [
      { lb: '새 주인 밑에서 기회를 본다', h: { m: 1, cr: 1, hp: -1 }, f: (S, u) => { if (u[0] < .5) { S.raise *= 1.08; r2Add(S, { cr: 6 }); return '새 대주주가 핵심 인력에게 연봉을 올려 줬다. 내가 거기 있었다.'; } S.freeze = 1; if (S.v6) { S.cuts++; S.cutStay = S.cn; } r2Add(S, { hap: -4, hp: -3 }); return '통합 작업으로 1년이 갔다. 연봉은 동결이었다.'; } },
      { lb: '위로금 받고 이직을 준비한다', h: { m: 1, cr: 1 }, f: S => { S.bonus += S.s * .3; S.hunt = 1; r2Add(S, { cr: 2, hap: 1 }); return '위로금을 챙겼다. 다음 제안은 협상이 수월할 것 같다.'; } }] },
  w_remote: { t: 'work', ch: [0, 2], v3: 1, q: () => '회사가 주 3일 재택을 시범 운영한다. 신청자를 받는다.',
    o: () => [
      { lb: '재택을 신청한다', h: { hp: 1, hap: 1, cr: -1 }, f: S => { r2Add(S, { hp: 5, hap: 4, cr: -2 }); return '출퇴근 세 시간이 사라졌다. 점심엔 산책을 했다.'; } },
      { lb: '사무실로 나간다', h: { cr: 1 }, f: S => { r2Add(S, { cr: 4, hp: -1 }); return '텅 빈 사무실에서 팀장님과 가까워졌다.'; } }] },


  l_spark: { t: 'life', ch: [0, 1], v3: 1, w: 1.3, wk6: [0, 1], c: S => !S.married && !S.dating, q: () => '옆 팀 동료와 점심을 같이 먹는 날이 늘었다. 메신저 답장이 유난히 빠르다.',
    o: () => [
      { lb: '고백한다', h: { hap: 2 }, f: (S, u) => { if (u[0] < .55) { S.dating = 1; r2Add(S, { hap: 10 }); return '사내 연애 시작. 엘리베이터에서 모른 척하는 게 제일 어렵다.'; } r2Add(S, { hap: -6 }); return '"좋은 동료로 지내요." 한동안 회의실이 어색했다.'; } },
      { lb: '친구로 남는다', h: { hap: 0 }, f: S => { r2Add(S, { hap: 1 }); return '좋은 점심 친구가 됐다. 그것도 괜찮았다.'; } },
      { lb: '데이팅 앱을 깐다', h: { hap: 1 }, f: (S, u) => { if (u[0] < .45) { S.dating = 1; r2Add(S, { hap: 7 }); return '세 번째 만남에서 통했다. 사진보다 실물이 나았다.'; } r2Add(S, { hap: -2 }); return '대화만 백 번. 앱을 지웠다.'; } }] },
  l_ldr: { t: 'life', ch: [0, 2], v3: 1, w: 1.4, c: S => S.dating && !S.married, q: () => '연인이 해외 발령을 받았다. 2년 동안 장거리 연애가 될 것 같다.',
    o: () => [
      { lb: '기다린다', h: { hap: 1 }, f: (S, u) => { if (u[0] < .6) { r2Add(S, { hap: 6 }); S.bond = 1; return '시차를 넘긴 영상 통화 2년. 공항 마중이 연애의 하이라이트였다.'; } S.dating = 0; r2Add(S, { hap: -8 }); return '시차에 지쳤다. 마지막 통화는 짧았다.'; } },
      { lb: '휴직하고 따라간다', h: { hap: 2, m: -1, cr: -1 }, f: S => { S.mul = .5; S.bond = 1; r2Add(S, { hap: 10, cr: -6 }); return '반년을 낯선 도시에서 같이 살았다. 사진이 제일 많은 해다.'; } },
      { lb: '헤어진다', h: { hap: -1, cr: 1 }, f: S => { S.dating = 0; r2Add(S, { hap: -5, cr: 3 }); return '서로를 위해 놓아주기로 했다. 그해 일만 했다.'; } }] },
  l_meetpar: { t: 'life', ch: [1, 2], v3: 1, w: 1.2, c: S => S.dating && !S.married, q: () => '연인의 부모님과 첫 식사. "그래서 연봉은 얼마나…" 분위기가 싸늘하다.',
    o: () => [
      { lb: '솔직하게 다 말한다', h: { hap: 1 }, f: (S, u) => { if (u[0] < .6) { S.bond = 1; r2Add(S, { hap: 6 }); return '"솔직해서 좋네." 디저트가 나올 때쯤 웃음이 나왔다.'; } r2Add(S, { hap: -5 }); return '숫자가 나오자 대화가 끊겼다. 집에 오는 길에 둘이 한참 말이 없었다.'; } },
      { lb: '정성으로 승부한다', h: { hap: 1, hp: -1 }, f: S => { r2Add(S, { hap: 4, hp: -3 }); S.bond = 1; return '명절마다 선물을 들고 갔다. 세 번째 명절에 밥을 두 공기 주셨다.'; } },
      { lb: '둘이 정하면 된다고 버틴다', h: { hap: 0 }, f: S => { r2Add(S, { hap: 2 }); return '연인이 내 편을 들었다. 그게 제일 고마웠다.'; } }] },
  l_ex: { t: 'life', ch: [1, 2], v3: 1, w: .9, c: S => !S.married, q: () => '새벽 1시, 전 연인에게서 문자가 왔다. "자니?"',
    o: () => [
      { lb: '답장한다', h: { hap: 1 }, f: (S, u) => { if (u[0] < .35) { S.dating = 1; S.bond = 1; r2Add(S, { hap: 8 }); return '다시 만났다. 이번엔 서로 조금 더 어른이었다.'; } r2Add(S, { hap: -7, hp: -2 }); return '역시 아니었다. 왜 헤어졌는지 30분 만에 기억났다.'; } },
      { lb: '읽고 답하지 않는다', h: { hap: 1 }, f: S => { r2Add(S, { hap: 2 }); return '다음 날 아침, 아무 일도 없던 것처럼 출근했다.'; } },
      { lb: '차단한다', h: { hp: 1 }, f: S => { r2Add(S, { hap: 1, hp: 2 }); return '단호하게. 잠이 잘 왔다.'; } }] },

  l_late: { t: 'life', ch: [2, 3], v3: 1, w: 1.8, c: S => !S.married && !S.divorced, q: S => S.dating ? '오래 만난 사람이 조심스럽게 말했다. "우리, 이제 결혼할까?"' : '마흔 즈음, 동호회에서 만난 사람과 자꾸 웃게 된다.',
    o: S => [
      { lb: '결혼한다', h: { hap: 2, hp: -1 }, f: S => { S.married = 1; S.wed = 1; S.dating = 1; r2Add(S, { hap: 12, hp: -2 }); return '늦은 만큼 단단한 결혼식. 하객들이 제일 많이 운 결혼식이었다.'; } },
      { lb: '같이 살아 보고 정한다', h: { hap: 1 }, f: S => { S.dating = 1; r2Add(S, { hap: 6 }); return '칫솔 두 개가 나란히 꽂혔다. 서두를 필요는 없었다.'; } },
      { lb: '지금의 자유가 좋다', h: { hap: 1, hp: 1 }, f: S => { S.solo = 1; r2Add(S, { hap: 3, hp: 2 }); return '혼자의 저녁이 좋다고 솔직하게 말했다.'; } }] },
  l_crisis: { t: 'life', ch: [2, 3], v3: 1, w: 1.8, c: S => S.married, q: () => '대화가 줄었다. 식탁엔 휴대폰 두 개만 켜져 있다. 각방을 쓰기 시작했다.',
    o: () => [
      { lb: '부부 상담을 받는다', h: { hap: 1, m: -1 }, f: (S, u) => { S.bonus -= S.s * .03; if (u[0] < .65) { r2Add(S, { hap: 9 }); return '상담실에서 처음으로 울었다. 그날 밤 오랜만에 같이 산책했다.'; } r2Add(S, { hap: -3 }); return '상담은 다섯 번에서 멈췄다. 아직 숙제가 남았다.'; } },
      { lb: '둘만의 여행을 떠난다', h: { hap: 1, hp: 1 }, f: (S, u) => { r2Add(S, { hp: 3 }); if (u[0] < .5) { r2Add(S, { hap: 7 }); return '연애할 때 갔던 바다에 다시 갔다. 그때 이야기를 밤새 했다.'; } r2Add(S, { hap: -2 }); return '여행 내내 싸웠다. 그래도 싸울 기운은 남아 있었다.'; } },
      { lb: '이혼한다', h: { hap: -1, m: -2, hp: -1 }, f: S => { S.married = 0; S.divorced = 1; S.dating = 0; S.bonus -= S.s * .5; r2Add(S, { hap: -10, hp: -5, cr: 2 }); return '도장을 찍었다. 재산을 나누고 작은 집으로 옮겼다. 이상하게 숨은 쉬어졌다.'; } }] },
  l_rewed: { t: 'life', ch: [2, 3], v3: 1, w: 2, c: S => S.divorced && !S.married, q: () => '이혼하고 몇 해. 친구가 "좋은 사람 있는데"라며 웃는다.',
    o: () => [
      { lb: '다시 사랑해 본다', h: { hap: 2 }, f: (S, u) => { if (u[0] < .6) { S.married = 1; S.wed = 1; r2Add(S, { hap: 12 }); return '두 번째 결혼식은 작고 조용했다. 이번엔 서로 더 많이 묻는다.'; } S.dating = 1; r2Add(S, { hap: 5 }); return '천천히 만나기로 했다. 서두르지 않기로.'; } },
      { lb: '혼자가 편하다', h: { hap: 1, hp: 1 }, f: S => { S.solo = 1; r2Add(S, { hap: 5, hp: 3 }); return '혼자 사는 집에 화분이 늘었다. 이대로 좋다.'; } }] },

  l_babylate: { t: 'life', ch: [2, 3], v3: 1, w: 2.2, w6: 10, c: S => S.married && !S.kids, q: () => '마흔이 가까워지자 아이 생각이 다시 났다.',
    o: () => [
      { lb: '난임 병원에 다닌다', h: { hap: 1, hp: -1, m: -1 }, f: (S, u) => { S.bonus -= S.s * .05; r2Add(S, { hp: -6 }); if (u[0] < .5) { S.kids = 1; S.kidY = S.y; r2Add(S, { hap: 14 }); return '두 줄! 기다린 만큼 둘이 같이 울었다.'; } r2Add(S, { hap: -4 }); return '이번엔 아니었다. 서로의 손을 오래 잡았다.'; } },
      { lb: '입양을 알아본다', h: { hap: 2, cr: -1 }, f: S => { S.kids = 1; S.kidY = S.y; r2Add(S, { hap: 12, cr: -2, hp: -3 }); return '1년의 서류 끝에 아이가 왔다. 첫날 밤, 셋이 같은 방에서 잤다.'; } },
      { lb: '둘이서 행복하자', h: { hap: 1, hp: 1 }, f: S => { r2Add(S, { hap: 5, hp: 2 }); return '둘만의 여행 계획을 세웠다. 그것도 가족이다.'; } }] },
  l_second: { t: 'life', ch: [2, 3], v3: 1, w: 1.2, w6: 2.5, c: S => S.kids && !S.kid2 && S.married, q: () => '첫째가 동생을 갖고 싶다고 조른다. 식탁에서 둘째 이야기가 나왔다.',
    o: () => [
      { lb: '둘째를 낳는다', h: { hap: 2, hp: -2, m: -1 }, f: S => { S.kid2 = 1; S.kidY = S.y; S.mul = .9; r2Add(S, { hap: 10, hp: -7 }); return '집이 두 배로 시끄러워졌다. 웃음도 두 배.'; } },
      { lb: '하나로 충분하다', h: { hap: 1, hp: 1 }, f: S => { r2Add(S, { hap: 3, hp: 2 }); return '첫째에게 더 집중하기로 했다.'; } }] },
  l_kidsick: { t: 'life', ch: [2, 3], v3: 1, w: 1.6, w6: 2.5, c: S => S.kids, q: () => '새벽 3시, 아이 열이 40도. 오늘 오전엔 중요한 발표가 있다.',
    o: () => [
      { lb: '연차 내고 병원에 간다', h: { hap: 1, cr: -1 }, f: S => { r2Add(S, { hap: 6, cr: -3, hp: -2 }); return '응급실에서 아침을 맞았다. 발표는 후배가 했다. 아이는 금방 나았다.'; } },
      { lb: '부모님께 부탁하고 발표한다', h: { cr: 1, hap: -1 }, f: S => { r2Add(S, { cr: 5, hap: -3, hp: -3 }); return '발표는 잘 끝났다. 점심시간에 영상 통화로 아이 얼굴부터 봤다.'; } },
      { lb: '재택으로 바꿔 달라고 한다', h: { hap: 1 }, f: (S, u) => { if (u[0] < .6) { r2Add(S, { hap: 4, cr: 1 }); return '화면을 켜고 발표했다. 무릎엔 아이가 잠들어 있었다.'; } r2Add(S, { hap: -2, cr: -2 }); return '"이번만"이라는 말에 팀장 표정이 굳었다.'; } }] },
  l_daycare: { t: 'life', ch: [2, 3], v3: 1, w: 1.2, w6: 2.5, c: S => S.kids && S.y - S.kidY < 6, q: () => '어린이집 대기 번호 87번. 아침 등원 전쟁이 매일 반복된다.',
    o: () => [
      { lb: '조부모 찬스를 쓴다', h: { hap: 1, hp: 1 }, f: S => { r2Add(S, { hap: 3, hp: 3 }); return '할머니 집이 아이의 두 번째 집이 됐다. 명절 선물이 커졌다.'; } },
      { lb: '등하원 시터를 쓴다', h: { hp: 1, m: -1 }, f: S => { S.bonus -= S.s * .12; r2Add(S, { hp: 5, cr: 2 }); return '월급의 꽤 많은 몫이 나갔다. 대신 아침이 조용해졌다.'; } },
      { lb: '직장어린이집 있는 회사를 찾는다', h: { cr: 1 }, f: S => { S.hunt = 1; r2Add(S, { cr: 2, hp: -2 }); return '채용 공고에서 \'직장어린이집\'부터 찾게 됐다.'; } }] },

  l_coin: { t: 'life', ch: [0, 2], v3: 1, w: .9, q: () => '점심시간마다 동기들이 코인 차트 얘기뿐이다. "지금 안 타면 늦어."',
    o: () => [
      { lb: '모은 돈을 몰빵한다', h: { m: 1, hap: -1 }, f: (S, u) => { if (u[0] < .25) { S.bonus += S.s * .8; r2Add(S, { hap: 6 }); return '떡상! 계좌를 몇 번이나 새로고침했다.'; } S.bonus -= S.s * .3; r2Add(S, { hap: -7, hp: -3 }); return '한강 물 온도를 검색했다. 수업료가 비쌌다.'; } },
      { lb: '적립식 ETF만 산다', h: { m: 1 }, f: (S, u) => { if (u[0] < .8) { S.bonus += S.s * .08; return '재미는 없었다. 대신 꾸준히 불었다.'; } return '그해 시장이 안 좋았다. 그래도 계속 샀다.'; } },
      { lb: '관심 끈다', h: { hap: 1 }, f: S => { r2Add(S, { hap: 1 }); return '앱을 깔지 않았다. 점심시간이 조용해졌다.'; } }] },
  l_band: { t: 'life', ch: [1, 3], v3: 1, w: .8, q: () => '회사 직장인 밴드에서 드러머를 구한다. 고등학교 때 쳐 본 적은 있다.',
    o: () => [
      { lb: '합류한다', h: { hap: 2, hp: -1 }, f: S => { r2Add(S, { hap: 8, hp: -2, cr: 1 }); return '연말 공연에서 사장님이 앙코르를 외쳤다.'; } },
      { lb: '관객으로만 간다', h: { hap: 1 }, f: S => { r2Add(S, { hap: 2 }); return '맨 앞줄에서 응원봉을 흔들었다.'; } }] },
};

function r3Pick(S, tag, n, L) { return shuffleR(rng('r3|' + S.dk + '|' + tag + '|' + S.y), L).slice(0, n); }

const R3_GRAD = [
  ['경영(MBA)', { cr: 2, m: 1, hp: -1 }, S => { r2Add(S, { cr: 9, hp: -6 }); S.raise *= 1.04; return 'MBA 동기들이 다 다른 회사 사람이었다. 인맥이 두 배가 됐다.'; }],
  ['데이터·AI', { cr: 2, hp: -1 }, (S, u) => { r2Add(S, { cr: 10, hp: -7 }); S.hunt = 1; if (u[1] < .4) { S.raise *= 1.05; return '논문 주제가 회사 프로젝트가 됐다. 연봉 협상이 쉬워졌다.'; } return '파이썬 에러와 2년을 싸웠다. 헤드헌터 연락이 늘었다.'; }],
  ['노무·인사(HRD)', { cr: 1, hap: 1 }, S => { r2Add(S, { cr: 6, hap: 3, hp: -4 }); S.track = S.track || 'exp'; return '사람과 조직을 공부했다. 팀원 면담이 달라졌다.'; }],
  ['회계·세무', { cr: 1, m: 1 }, S => { r2Add(S, { cr: 6, hp: -4 }); S.raise *= 1.03; return '숫자에 강해졌다. 연말정산 때마다 동료들이 줄을 섰다.'; }],
  ['상담심리', { hap: 2, cr: 1 }, S => { r2Add(S, { hap: 8, cr: 2, hp: -3 }); return '남의 마음을 듣다가 내 마음도 들렸다.'; }],
  ['디자인·UX', { cr: 1, hap: 1 }, (S, u) => { r2Add(S, { cr: 5, hap: 4, hp: -4 }); if (u[1] < .3) { S.bonus += S.s * .15; return '졸업 작품이 공모전에서 상을 탔다. 상금도 있었다.'; } return '보는 눈이 달라졌다. 회사 화면이 다 거슬리기 시작했다.'; }],
  ['부동산학', { m: 1, hap: -1 }, (S, u) => { r2Add(S, { cr: 3, hp: -4 }); if (u[1] < .4) { S.bonus += S.s * .4; r2Add(S, { hap: 4 }); return '수업에서 본 동네에 집을 샀다. 몇 년 뒤 뉴스에 나왔다.'; } r2Add(S, { hap: -3 }); return '이론은 완벽했다. 시장은 이론대로 움직이지 않았다.'; }]];

const R3_SU = [
  ['반려동물 건강 기록 앱', .38, 3, '강아지 산책 데이터로 병원 예약까지 잇는다.'],
  ['AI 면접 코치', .32, 4, '취준생이 밤마다 AI와 모의 면접을 본다.'],
  ['무인 빨래방 체인', .55, 1.5, '동네마다 하나씩, 24시간 돌아간다.'],
  ['시니어 병원 동행 서비스', .45, 2, '바쁜 자식 대신 부모님 병원 길을 함께한다.'],
  ['중고 명품 AI 감정', .3, 4, '사진 한 장으로 진품을 가린다.'],
  ['K-뷰티 해외 직구몰', .42, 2.5, '한국 화장품을 지구 반대편까지 보낸다.'],
  ['1인 가구 반찬 구독', .4, 2, '혼자 사는 사람의 냉장고를 채운다.'],
  ['인디 게임 스튜디오', .2, 6, '대박 아니면 쪽박, 게임 하나에 전부를 건다.'],
  ['탄소 배출 측정 SaaS', .28, 5, '공장 굴뚝의 탄소를 숫자로 보여 준다.'],
  ['숏폼 자격증 강의', .45, 2, '1분짜리 영상으로 자격증을 딴다.'],
  ['동네 소형 PT 체인', .5, 1.6, '퇴근길 20분 운동을 판다.'],
  ['웹툰 캐릭터 굿즈', .35, 3, '좋아하는 웹툰 주인공을 책상 위로 데려온다.']];
const R2_FIXED = { 6: 'l_marry', 10: 'l_baby', 11: 'w_team', 15: 'w_exec', 17: 'l_parent' };
function r2Move(S, c, start) { S.c = c; S.cn = c.n; S.cname = c.n; S.s = start; S.moves++; S.su = 0; S.retired = 0; S.raise = 1; }

function r2Slot(pz, ctx, S, k) {
  const [y, t] = R2_SLOTS[k], ch = Math.floor(y / 5);

  if (pz.v6 && t !== 'life' && !S.su && !S.retired && !S.off && (S.suPlan ? y - S.suIdeaY >= 2 : S.prep && y - S.prepY >= 1)) {
    const E = R2_EV.w_supick; return { k, y, t: 'work', ch, id: 'w_supick', q: E.q(S), opts: E.o(S) };
  }
  if (t === 'job') {
    const jk = R2_SLOTS.slice(0, k + 1).filter(s => s[1] === 'job').length - 1, st = pz.steps[jk];
    const first = jk === 0 && !pz.home, x = S.x, s = S.s;
    if (S.off) {
      const opts = st.o.map(o => ({ job: 1, o: { n: o.n, kind: 're' }, of: r2Re(ctx, ctx.by[o.n], x) }));
      return { k, y, t, ch, id: 'job_re', q: '2년이 지났다. 다시 일할 곳을 찾는다. 공백을 묻는 면접관도, 반겨 주는 면접관도 있었다.', opts: opts.concat([{ stay: 1, lb: '1년 더 아이 곁에 있는다' }]) };
    }
    if (S.su || S.retired) {
      const opts = st.o.map(o => ({ job: 1, o, of: roadOffer(ctx, o, x, s) }));
      return { k, y, t, ch, id: 'job', q: S.su ? '스타트업 밖에서 제안이 왔다. 지분을 두고 나갈지 고민된다.' : '옛 동료가 다시 같이 일하자고 한다.', opts: opts.concat([{ stay: 1, lb: S.su ? '스타트업에 남는다' : '지금 일을 계속한다' }]) };
    }
    const opts = st.o.map(o => ({ job: 1, o, of: roadOffer(ctx, o, x, s) }));
    return { k, y, t, ch, id: 'job', first, q: '', opts: first ? opts : opts.concat([{ stay: 1, lb: '남는다' }]) };
  }
  let id = R2_FIXED[y];
  if (pz.v3) {
    if (id === 'l_marry' && !S.dating && !(pz.v6 && !S.married && !S.solo)) id = null;
    if (id === 'l_baby' && !S.married && !S.dating) id = null;
    if (id === 'l_parent') id = null;
  }
  if (t === 'work' && S.off) id = 'w_home';
  if (t === 'life' && S.hp < (pz.v3 ? 25 : 35) && id !== 'l_marry' && id !== 'l_baby' && !(pz.v3 && S.used.l_health)) id = 'l_health';
  if (!id) {
    const V = !!pz.v6;
    const L = Object.keys(R2_EV).filter(e => { const E = R2_EV[e], C = (V && E.ch6) || E.ch, cf = (V && E.c6) || E.c; return (E.t === t || (V && t === 'work' && E.wk6 && ch >= E.wk6[0] && ch <= E.wk6[1])) && (!E.fixed || (pz.v3 && e === 'l_parent' && ch === 3)) && (!E.v3 || pz.v3) && !(V && e === 'w_supick') && !S.used[e] && ch >= C[0] && ch <= C[1] && (E.g == null || E.g === S.g) && (!cf || cf(S, S.c, pz)); });
    const W = L.map(e => (e === 'l_parent' ? 2 : V && R2_EV[e].w6 != null ? R2_EV[e].w6 : R2_EV[e].w || 1) * (e === 'w_cut' ? roadRiskSc(pz, S.c) * 6 : 1)), sum = W.reduce((a, b) => a + b, 0);
    let d = pz.ed[k] * sum; id = L[L.length - 1];
    for (let i = 0; i < L.length; i++) { d -= W[i]; if (d < 0) { id = L[i]; break; } }
  }
  const E = R2_EV[id], O = E.o(S);

  return { k, y, t, ch, id, q: E.q(S), opts: pz.v6 ? shuffleR(rng('r2o|' + pz.dk + '|' + id + '|' + y), O) : O };
}

function r2Re(ctx, T, x) { const O = curve(T, x) * .85, N = ctx.nego; return { O, lo: Math.round(O * negoMul(0, N) / N.p50 / 100) * 100, hi: Math.round(O * negoMul(1, N) / N.p50 / 100) * 100, reach: false }; }
function r2Picks(picks) { const a = Array.isArray(picks) ? picks : String(picks || '').split(''); return Array.from({ length: R2_N }, (_, i) => { const p = Math.floor(Number(a[i])); return p >= 0 && p <= 2 ? p : -1; }); }


function r2Tune(S, op, u, before, L) {
  const h = op.h || {}, up = (h.cr || 0) > 0 || (h.m || 0) > 0, dc0 = S.cr - before.cr;
  if (dc0 > 2) r2Add(S, { cr: -Math.round(dc0 * .25) });
  const dh0 = S.hp - before.hp; if (up && dh0 < -1) r2Add(S, { hp: Math.round(dh0 * .5) });
  if (!up && ((h.hp || 0) > 0 || (h.cr || 0) < 0)) {
    const dh = S.hp - before.hp, dp = S.hap - before.hap, dc = S.cr - before.cr;
    r2Add(S, { hp: dh > 0 ? Math.round(dh * .5) : 0, hap: dp > 0 ? Math.round(dp * .5) : 0, cr: dc < -1 ? -Math.round(dc / 2) : 0 });
  } else if (up && op.f.length < 2 && u[2] < .35) {
    const dc = S.cr - before.cr;
    r2Add(S, { cr: dc > 1 ? -Math.round(dc / 2) : 0, hp: -4 });
    L.txt += ' 다만 무리한 만큼 몸이 먼저 지쳤다.'; L.over = 1;
  }
}





const R2_NG = { head: .2, over: 1.06, counter: .94, base: .5 };
function r2NegoOn(sl, op) { return !!(sl && op && op.job && !sl.first && (op.o.kind === 'same' || op.o.kind === 'up')); }
function r2NegoCap(S, of, u, N) { return Math.round(of.O * negoMul(clamp(u[1] * .8 + R2_NG.head + (S.cr - 50) / 200 + (S.hunt ? .15 : 0), 0, 1), N) / N.p50 / 10) * 10; }
function r2Nego(S, of, u, N, a) {
  const r10 = v => Math.round(v / 10) * 10;
  const cap = r2NegoCap(S, of, u, N), H = r2NegoHint(S, of, u, N);
  const first = of.lo, counter = Math.max(first, r10(cap * R2_NG.counter)), pp = clamp(R2_NG.base + (S.cr - 50) / 100, .25, .8);
  const ask = Math.max(first, Math.round(Number(a && a.ask) || first));
  const B = { cap, first, counter, pp, ask };
  if (ask <= cap) return Object.assign(B, { zone: 'ok', r: 'ok', s: ask });
  if (ask <= Math.max(cap * R2_NG.over, H.hi)) {
    if (!(a && a.push)) return Object.assign(B, { zone: 'counter', r: 'counter', s: counter });
    return u[2] < pp ? Object.assign(B, { zone: 'counter', r: 'push', s: cap }) : Object.assign(B, { zone: 'counter', r: 'gone', out: 1 });
  }
  return a && a.walk ? Object.assign(B, { zone: 'hard', r: 'walk', out: 1 }) : Object.assign(B, { zone: 'hard', r: 'hard', s: first });
}

function r2NegoHint(S, of, u, N) {
  const cap = r2NegoCap(S, of, u, N), span = of.hi - of.lo;
  const lv = S.hunt ? 3 : S.cr >= 60 ? 2 : S.cr >= 40 ? 1 : 0, w = Math.max(100, span * [.7, .5, .35, .2][lv]);
  const lo = Math.max(of.lo, Math.floor((cap - w * (.2 + .6 * u[0])) / 50) * 50), hi = Math.ceil((lo + w) / 50) * 50;
  return { lo, hi: Math.max(hi, Math.ceil(cap / 50) * 50), lv };
}

function simRoad2(pz, ctx, picks, stop, ng) {
  picks = r2Picks(picks);
  const g = picks[0] === 1 ? 1 : 0, S0 = roadStart(pz, ctx), N = ctx.nego;
  const S = { g, y: 0, x: S0.x, s: S0.s, c: S0.c, cn: S0.c ? S0.c.n : '', cname: S0.c ? S0.c.n : '', hp: 70, cr: S0.c ? 30 : 25, hap: 55, raise: 1, mul: 1, bonus: 0, freeze: 0, hunt: 0,
    moves: 0, cuts: 0, burn: 0, fails: 0, used: {}, dk: pz.day || '', v6: pz.v6 ? 1 : 0, dating: 0, married: 0, kids: 0, off: 0, rest: 0, track: '', firstCo: S0.c ? S0.c.n : '', maxS: 0, eokY: 0, starts: [] };
  const years = [], log = [], notes = [], out = [g];
  let k = 0;
  for (let y = 0; y < 20; y++) {
    S.y = y; S.mul = 1; S.bonus = 0; notes[y] = [];

    if (S.su && S.suY === y && S.suMine) {
      if (S.suU < S.suP) { S.bonus += S.suBase * S.suPay; S.suWin = 1; r2Add(S, { cr: 12, hap: 10 }); notes[y].push('my_win'); }
      else if (S.suU < S.suP + .3) { S.s = S.suBase * .9; r2Add(S, { cr: 6, hap: 2 }); notes[y].push('my_ok'); }
      else { S.mul = .4; r2Move(S, ctx.by[pz.spare[1]], curve(ctx.by[pz.spare[1]], S.x) * .9); S.moves--; r2Add(S, { hap: -8, hp: -5, cr: 3 }); notes[y].push('my_fail'); }
      S.suMine = S.su ? 1 : 0;
    } else if (S.su && S.suY === y) {
      if (S.suU < .3) { S.bonus += S.s * 2.5; S.suWin = 1; r2Add(S, { cr: 10, hap: 8 }); notes[y].push('su_win'); }
      else if (S.suU < .62) { r2Add(S, { cr: 5 }); notes[y].push('su_ok'); }
      else { S.mul = .4; r2Move(S, ctx.by[pz.spare[1]], curve(ctx.by[pz.spare[1]], S.x) * .9); S.moves--; r2Add(S, { hap: -6, hp: -4 }); notes[y].push('su_fail'); }
    }
    if (S.reAuto === y) { const T = ctx.by[pz.spare[2]]; r2Move(S, T, r2Re(ctx, T, S.x).O); S.moves--; S.off = 0; S.back = 1; S.reAuto = 0; notes[y].push('re_auto'); }
    if (S.rest) { S.mul = Math.min(S.mul, .5); S.rest = 0; notes[y].push('rest'); }
    const prevS = S.s;
    let moved = false, slotLog = null;
    if (k < R2_SLOTS.length && R2_SLOTS[k][0] === y) {
      const sl = r2Slot(pz, ctx, S, k);
      if (stop != null && k >= stop) return { stop: true, S, years, log, notes, slot: sl, picks: out };
      let p = picks[k + 1]; if (!(p >= 0 && p < sl.opts.length)) p = sl.opts.length - 1;
      out.push(p);
      const op = sl.opts[p], u = pz.u[k][p], before = { hp: S.hp, cr: S.cr, hap: S.hap };
      slotLog = { k, y, x: S.x, t: sl.t, id: sl.id, pick: p, lb: op.lb || '', txt: '', moved: false, failed: false };
      if (op.job) {
        const T = ctx.by[op.o.n], of = op.of, fp = clamp(.35 - (S.cr - 50) / 250, .1, .5);
        const G = ng && ng[k] && r2NegoOn(sl, op) ? r2Nego(S, of, u, N, ng[k]) : null;
        if (G) slotLog.ng = { r: G.r, ask: G.ask, cap: G.cap, first: G.first, was: Math.round(S.s), to: T.n, got: G.out ? 0 : Math.round(G.s) };
        if (of.reach && u[0] < fp) { slotLog.failed = true; S.fails++; r2Add(S, { hap: -3 }); slotLog.txt = 'fail'; if (G) delete slotLog.ng; }
        else if (G && G.out) { slotLog.failed = true; r2Add(S, { hap: G.r === 'gone' ? -4 : -1 }); slotLog.txt = G.r; }
        else {
          const nego = G ? G.s / of.O : sl.first || op.o.kind === 're' ? 1 : negoMul(clamp(u[1] + (S.cr - 50) / 200 + (S.hunt ? .15 : 0), 0, 1), N) / N.p50;
          const first = sl.first;
          r2Move(S, T, of.O * nego); if (first) S.moves = 0; else if (op.o.kind === 're') { S.moves--; S.off = 0; S.back = 1; }
          if (first) S.firstCo = T.n;
          moved = true; slotLog.moved = true; slotLog.nego = Math.round(nego * 1000) / 1000; slotLog.kind = op.o.kind;
          r2Add(S, first ? { hap: 3 } : op.o.kind === 'up' ? { cr: 6, hp: -3 } : op.o.kind === 're' ? { cr: 6, hap: 3 } : { cr: 3 });
          S.hunt = 0; S.backHit = 0;
        }
      } else if (op.stay) {
        if (S.off) { S.reAuto = y + 1; slotLog.txt = 'more'; } else slotLog.txt = 'stay';
        if (sl.id === 'job' && !S.su && !S.retired) { r2Add(S, S.v6 ? { hap: 2, hp: 2 } : { hap: 1 }); if (S.v6 && !S.freeze) S.raise *= 1.03; }
      } else {
        S.used[sl.id] = 1;
        slotLog.txt = op.f(S, u, ctx, pz);
        if (S.v6) r2Tune(S, op, u, before, slotLog);
      }
      slotLog.co = S.cname; slotLog.d = { hp: S.hp - before.hp, cr: S.cr - before.cr, hap: S.hap - before.hap };
      k++;
    }

    if (S.off) { S.mul = Math.min(S.mul, y === S.kidY ? .3 : 0); notes[y].push('gap'); }
    else if (!moved && S.c && y > 0 && prevS === S.s) {
      if (S.freeze > 0) { S.freeze--; notes[y].push('freeze'); }
      else if (!S.su && !S.retired) S.s *= curve(S.c, S.x) / curve(S.c, S.x - 1);
      else if (S.su) S.s *= 1.03;
    }
    if (S.raise !== 1) { S.s *= S.raise; S.raise = 1; }
    if (S.short > 0) { S.mul = Math.min(S.mul, .8); S.short--; }

    const c = S.c, dd = pz.yd[y];
    if (c && S.mul > 0 && !S.su && !S.retired) {
      if (pz.sc === 'dev' && devCo(c) && dd > .9) { S.bonus += S.s * (c.my >= 8 ? .6 : .25); notes[y].push('stock'); }
      else if (c.jump && dd < .3) { S.bonus += S.s * Math.min(c.jump, 80) / 100 * .5; notes[y].push('jump'); }
    }
    const inc = Math.round(S.s * S.mul + S.bonus);
    years.push(inc);
    if (S.s > S.maxS) S.maxS = S.s;
    if (!S.eokY && inc >= 10000) S.eokY = y + 1;

    if (c && S.mul > 0) {
      const rt = c.rt || 3.3;
      if (S.v6 && S.su) r2Add(S, { hp: -2, hap: 1, cr: 1 });
      else if (S.v6 && S.retired) r2Add(S, { hp: 1, hap: 1 });
      else r2Add(S, { hp: rt < 3 ? -5 : rt < 3.4 ? -3 : rt >= 3.7 ? 1 : -1, hap: rt < 3 ? -3 : rt >= 3.7 ? 2 : 0, cr: S.v6 ? (rt >= 3.7 ? 1 : 0) : (S.su || c.my >= 8 ? 2 : 1) });
    }
    if (y >= 14) r2Add(S, { hp: -1 });
    if (S.kids && y - S.kidY < 4) r2Add(S, { hp: -2, hap: 1 });
    r2Add(S, { hap: S.married ? 1 : S.v6 ? 0 : -1 });
    if (S.hp <= 12 && !S.rest) { S.rest = 1; S.burn++; S.hp = 50; r2Add(S, { cr: -5, hap: -5 }); notes[y].push('burn'); }
    if (slotLog) log.push(Object.assign(slotLog, { inc, s: Math.round(S.s), notes: notes[y].slice() }));
    else log.push({ y, x: S.x, quiet: 1, inc, s: Math.round(S.s), co: S.cname, notes: notes[y].slice() });
    if (!S.off) S.x++;
  }
  if (stop != null) return { stop: false, S, years, log, notes, slot: null, picks: out };
  const total = years.reduce((a, b) => a + b, 0);
  return { years, log, notes, total, S, eok: S.eokY, picks: out, score: r2Score(total, S) };
}


const ENDINGS2 = [['exec', '임원의 길'], ['startup', '스타트업 대박'], ['boss', '9년 안에 억대 연봉'], ['expert', '업계 전문가'], ['returner', '다시 일어선 사람'],
  ['second', '인생 2막'], ['family', '가족이 1순위'], ['hopper', '이직의 신'], ['lifer', '한 회사 20년'], ['balance', '워라밸 장인'],
  ['solo', '자유로운 싱글'], ['late', '늦게 핀 꽃'], ['survivor', '구조조정 생존자'], ['burnout', '번아웃 퇴사'], ['normal', '무난한 직장인']];

function r2End6(S, ctx, a5, z5) {
  return S.exec ? 'exec' : S.suWin ? 'startup' : S.eokY && S.eokY <= 9 ? 'boss'
    : S.track === 'exp' && S.cr >= 60 ? 'expert' : (S.back || S.burn >= 1) && S.cr >= 50 && S.hp >= 42 ? 'returner'
    : S.retired ? 'second' : S.kids && S.hap >= 70 ? 'family' : S.moves >= 4 ? 'hopper'
    : S.moves === 0 && S.cn === S.firstCo ? 'lifer'
    : S.hp >= 50 && S.hap >= 60 ? 'balance' : !S.married && S.hap >= 70 ? 'solo'
    : z5 >= a5 * 2.6 ? 'late' : S.cuts >= 1 && S.cutStay && S.cutStay === S.cn ? 'survivor' : S.burn >= 2 || (S.burn >= 1 && S.hp < 30) || S.hp < 15 ? 'burnout' : 'normal';
}
function roadEnding2(pz, ctx, picks) {
  const R = simRoad2(pz, ctx, picks), S = R.S, Y = R.years;
  const a5 = Y.slice(0, 5).reduce((a, b) => a + b, 0) / 5, z5 = Y.slice(15).reduce((a, b) => a + b, 0) / 5;
  const id = S.v6 ? r2End6(S, ctx, a5, z5) : S.exec ? 'exec' : S.suWin ? 'startup' : S.eokY && S.eokY <= 9 ? 'boss'
    : S.track === 'exp' && S.cr >= 88 ? 'expert' : (S.back || S.burn >= 1) && S.cr >= 58 && S.hp >= 42 ? 'returner'
    : S.retired ? 'second' : S.kids && S.hap >= 70 ? 'family' : S.moves >= 4 ? 'hopper'
    : S.moves === 0 && !S.fails && ctx.by[S.firstCo] && ctx.by[S.firstCo].m >= 5000 ? 'lifer'
    : S.hp >= 60 && S.hap >= 65 ? 'balance' : !S.married && S.hap >= 70 ? 'solo'
    : z5 >= a5 * 2.6 ? 'late' : S.cuts >= 2 ? 'survivor' : S.burn >= 2 || (S.burn >= 1 && S.hp < 30) || S.hp < 15 ? 'burnout' : 'normal';
  return { id, lb: ENDINGS2.find(e => e[0] === id)[1], R };
}


function genRoad(day, ctx) { return roadV(day) === 2 ? genRoad2(day, ctx) : genRoad1(day, ctx); }
function simRoad(pz, ctx, picks, stop) { return pz.v === 2 ? simRoad2(pz, ctx, picks, stop) : simRoad1(pz, ctx, picks); }
function scoreRoad(pz, ans, ctx) {
  if (pz.v !== 2) return scoreRoad1(pz, ans, ctx);
  const R = simRoad2(pz, ctx, ans); return { score: R.score, aux: R.eok, perfect: false, picks: R.picks, R };
}
function roadEnding(pz, ctx, picks) { return pz.v === 2 ? roadEnding2(pz, ctx, picks) : roadEnding1(pz, ctx, picks); }
const ENDINGS = ENDINGS2;



const THEMES = { all: '전체', it: 'IT·게임', food: '식품·유통', fin: '금융', pub: '공기업', rev: '연봉 반전', local: '지방 강자' };
const CUP_FAR = { 서울: 1, 경기: 1, 인천: 1, '': 1 };
function cupPool(ctx, theme) {
  if (theme === 'rev') { const L = ctx.P.filter(c => c.m >= 1000).sort((a, b) => b.twist - a.twist || (a.n < b.n ? -1 : 1)); return L.slice(0, 24).concat(L.slice(-24)); }
  const f = { it: c => c.grp === 'IT·게임' || c.grp === '통신·미디어', food: c => c.grp === '식품' || c.grp === '유통·상사', fin: c => c.grp === '금융', pub: c => !!c.pub, local: c => !CUP_FAR[c.sido || ''] }[theme] || (() => true);
  let L = ctx.P.filter(c => c.m >= 2000 && f(c));
  if (L.length < 32) { const W = ctx.P.filter(c => c.m >= 500 && f(c)); if (W.length > L.length) L = W; }
  if (L.length < 16) L = ctx.P.filter(f);
  return L;
}
function cupSize(L) { return L.length >= 32 ? 16 : 8; }




const CUP_W = [40, 60, 80, 100], CUP_EYE = 12;
function genCup(day, ctx) { const L = cupPool(ctx, 'all'); return { game: 'cup', day, all: shuffleR(rng('cup16|' + day), L).slice(0, cupSize(L)).map(c => c.n) }; }
function simCup(all, ans) {
  if (!Array.isArray(ans) || ans.length !== all.length - 1) return null;
  let round = all.slice(), r = 0, k = 0; const ms = [];
  while (round.length > 1) {
    const nx = [];
    for (let i = 0; i < round.length; i += 2) { const p = ans[k++]; if (p !== 0 && p !== 1) return null; ms.push({ r, a: round[i], b: round[i + 1], w: round[i + p] }); nx.push(round[i + p]); }
    round = nx; r++;
  }
  return { ms, champ: round[0] };
}

function cupShare(rates, n) { const x = (rates && rates[n]) || [0, 0]; return (Math.max(0, +x[1] || 0) + 5) / (Math.max(0, +x[0] || 0) + 10); }
function cupMaj(rates, a, b) { const sa = cupShare(rates, a), sb = cupShare(rates, b); return { pa: sa / (sa + sb), maj: sa === sb ? '' : sa > sb ? a : b }; }


const CUP_MIN = 5;
function cupMaj6(rates, a, b) {
  const xa = (rates && rates[a]) || [0, 0], xb = (rates && rates[b]) || [0, 0], M = cupMaj(rates, a, b);
  if (!(+xa[0] >= CUP_MIN) || !(+xb[0] >= CUP_MIN) || !M.maj || Math.round(M.pa * 100) === 50) return { pa: M.pa, maj: '', und: 1 };
  return M;
}
function scoreCupAll(all, ans, ctx, rates, six) {
  const S = simCup(all, ans);
  if (!S) return { score: 0, aux: 0, bad: true, perfect: false, seq: '' };
  let score = 0, agree = 0;
  const per = six ? S.ms.map(m => { const M = cupMaj6(rates, m.a, m.b), w = CUP_W[m.r] || 100; if (M.und) { score += Math.round(w / 2); return 2; } if (M.maj === m.w) { agree++; score += w; return 1; } return 0; })
    : S.ms.map(m => { const M = cupMaj(rates, m.a, m.b), ok = !M.maj || M.maj === m.w; if (ok) { agree++; score += CUP_W[m.r] || 100; } return ok ? 1 : 0; });
  const by = all.map(n => ctx.by[n]).sort((x, y) => y.rk[1] - x.rk[1]), eyeR = by.findIndex(c => c.n === S.champ) + 1, eye = (all.length - eyeR) * CUP_EYE;
  return { score: score + eye, aux: agree, agree, eye, eyeR, champ: S.champ, per, ms: S.ms, perfect: agree === S.ms.length, seq: ans.join('') };
}

function cupMax(all, ctx, rates) {
  let L = all.map(n => ({ [n]: 0 })), r = 0;
  while (L.length > 1) {
    const nx = [], w = CUP_W[r] || 100;
    for (let i = 0; i < L.length; i += 2) {
      const o = {};
      for (const a in L[i]) for (const b in L[i + 1]) {
        const M = cupMaj6(rates, a, b), s = L[i][a] + L[i + 1][b];
        for (const c of [a, b]) o[c] = Math.max(o[c] == null ? -1 : o[c], s + (M.und ? Math.round(w / 2) : M.maj === c ? w : 0));
      }
      nx.push(o);
    }
    L = nx; r++;
  }
  const by = all.map(n => ctx.by[n]).sort((x, y) => y.rk[1] - x.rk[1]);
  return Math.max(...by.map((c, i) => L[0][c.n] + (all.length - 1 - i) * CUP_EYE));
}
function scoreCup(pz, ans, ctx, rates) { return scoreCupAll(pz.all, ans, ctx, rates, v6(pz.day)); }

function cupCheck(ctx, theme, picks) {
  if (!THEMES[theme] || !Array.isArray(picks)) return null;
  const L = cupPool(ctx, theme), ok = new Set(L.map(c => c.n)), n = picks.length + 1, agg = {}, alive = new Set();
  if ((n !== 16 && n !== 8) || n > L.length) return null;
  for (let i = 0; i < picks.length; i++) {
    const w = String((picks[i] || [])[0] || ''), l = String((picks[i] || [])[1] || '');
    if (!ok.has(w) || !ok.has(l) || w === l) return null;
    if (i < n / 2) { if (agg[w] || agg[l]) return null; agg[w] = [0, 0, 0]; agg[l] = [0, 0, 0]; alive.add(w); alive.add(l); }
    else if (!alive.has(w) || !alive.has(l)) return null;
    agg[w][0]++; agg[l][0]++; agg[w][1]++; alive.delete(l);
  }
  if (alive.size !== 1) return null;
  const champ = [...alive][0]; agg[champ][2] = 1;
  return { champ, agg };
}



function bossOf(day, ctx) {
  const wk = isoWeek(day), y = wk.slice(0, 4), n = +wk.slice(6), L = shuffleR(rng('boss|' + y), ctx.H.filter(c => c.tier === 0));
  return L[(n - 1) % L.length].n;
}


const NICK_A = ['판교', '여의도', '강남', '광화문', '을지로', '성수', '마곡', '송도', '구로', '상암', '가산', '테헤란', '칼퇴', '야근', '월급', '연봉', '출근', '퇴근', '이직', '승진', '성과급', '연차', '점심', '회식', '법카', '사원증', '탕비실', '월요일', '금요일', '반차'];
const NICK_B = ['불주먹', '요정', '도사', '장인', '사냥꾼', '감별사', '대장', '고수', '막내', '부장', '요원', '마법사', '탐정', '기사', '총잡이', '여왕', '왕자', '다람쥐', '호랑이', '펭귄', '곰돌이', '감자', '고양이', '수달', '빌런', '천재', '전설', '박사'];
const NICK_BLOCK = ['씨발', '시발', '씨빨', 'ㅅㅂ', '병신', 'ㅂㅅ', '븅신', '개새', '새끼', '좆', '존나', '졸라', '섹스', '자지', '보지', '니미', '느금', '엠창', '애미', '애비', '썅', '지랄', '미친', '꺼져', '닥쳐', '일베', '한남', '한녀', '틀딱', '자살', '살인', '마약',
  'fuck', 'shit', 'bitch', 'sex', 'porn', 'nigger', 'admin', '관리자', '운영자', '운영진', '취업조로', '조로', 'zorro', 'jobzorro'];
function makeNick(r) { for (;;) { const s = pickR(r, NICK_A) + pickR(r, NICK_B); if (s.length <= 10) return s; } }
function nickCheck(s) {
  s = String(s || '').trim();
  if (s.length < 2 || s.length > 10) return '2~10자로 지어 주세요.';
  if (!/^[가-힣A-Za-z0-9]+$/.test(s)) return '한글·영문·숫자만 쓸 수 있어요(띄어쓰기 없이).';
  const low = s.toLowerCase().replace(/[0-9]/g, '');
  if (NICK_BLOCK.some(w => low.indexOf(w) >= 0)) return '쓸 수 없는 말이 들어 있어요.';
  return '';
}





const LINE_N = [3, 4, 4, 5, 5], LINE_PT = 100, LINE_PERF = 150;

const LINE_GAP6 = [.06, .06, .06, .04, .04];
function lineRounds(seed, ctx, nv) {
  const r = rng('line|' + seed), H = ctx.H.filter(c => c.tier <= 1);
  return LINE_N.map((n, k) => {
    const GAP = nv ? LINE_GAP6[k] : .04;
    let best = null, ok2 = null, last = null;
    for (let t = 0; t < 200; t++) {
      const ppl = [], used = {}; let guard = 0;
      while (ppl.length < n && guard++ < 50) {
        let c = H[Math.floor(r() * H.length)], ri = Math.floor(r() * 5);
        if (k % 2 && ppl.length === 1) { c = ppl[0].c; ri = (ppl[0].ri + 1 + Math.floor(r() * 3)) % 5; }
        if (used[c.n + ri]) continue; used[c.n + ri] = 1;
        ppl.push({ c, ri, v: c.rk[ri] });
      }
      const vs = ppl.map(p => p.v).sort((a, b) => b - a);
      const gap = vs.every((v, i) => !i || (vs[i - 1] - v) / vs[i - 1] >= GAP), span = (vs[0] - vs[n - 1]) / vs[0];
      const gs = {}; ppl.forEach(q => { gs[q.c.grp] = 1; });
      last = ppl; if (gap && !ok2) ok2 = ppl;
      if (gap && span < [.75, .65, .55, .5, .45][k] && Object.keys(gs).length >= n - (k % 2)) { best = ppl; break; }
    }
    best = best || ok2 || last;
    return best.map(p => ({ n: p.c.n, ri: p.ri, v: p.v }));
  });
}
function genLine(day, ctx) { return { game: 'line', day, R: lineRounds(day, ctx, v6(day)) }; }

function lineCheck(P, pick) { const vs = P.map(p => p.v).sort((a, b) => b - a); return pick.map((j, i) => P[j].v === vs[i]); }
function linePick(a, n) { return Array.isArray(a) && a.length === n && a.every(j => Number.isInteger(j) && j >= 0 && j < n) && new Set(a).size === n; }


function linePairs(P, pick) { let ok = 0, tot = 0; for (let i = 0; i < pick.length; i++) for (let j = i + 1; j < pick.length; j++) { tot++; if (P[pick[i]].v > P[pick[j]].v) ok++; } return { ok, tot }; }
function lineMarks(P, pick, nv) {
  if (!nv) return lineCheck(P, pick);
  return pick.map((a, i) => (i === 0 || P[pick[i - 1]].v > P[a].v) && (i === pick.length - 1 || P[a].v > P[pick[i + 1]].v));
}

function linePts(P, pick, nv) {
  const perf = lineCheck(P, pick).every(Boolean);
  const base = nv ? Math.round(linePairs(P, pick).ok / linePairs(P, pick).tot * P.length * LINE_PT) : lineCheck(P, pick).filter(Boolean).length * LINE_PT;
  return base + (perf ? LINE_PERF : 0);
}
function scoreLine(pz, ans) {
  if (!Array.isArray(ans) || ans.length !== pz.R.length || !pz.R.every((P, k) => linePick(ans[k], P.length))) return { bad: 1, score: 0, aux: 0 };
  const nv = v6(pz.day);
  let score = 0, ok = 0, perf = 0, pairs = 0; const res = [], marks = [];
  pz.R.forEach((P, k) => {
    const r = lineCheck(P, ans[k]), c = r.filter(Boolean).length;
    if (nv) { score += linePts(P, ans[k], true); pairs += linePairs(P, ans[k]).ok; } else score += c * LINE_PT + (c === P.length ? LINE_PERF : 0);
    ok += c; if (c === P.length) perf++;
    res.push(r.map(x => (x ? 'o' : 'x')).join(''));
    marks.push(lineMarks(P, ans[k], nv).map(x => (x ? 'o' : 'x')).join(''));
  });
  return nv ? { score, aux: perf, ok, pairs, res: marks, seq: res.join('-'), perfect: perf === pz.R.length }
    : { score, aux: perf, ok, res, seq: res.join('-'), perfect: perf === pz.R.length };
}





const RUN_MONEY_MAX = 30000, RUN_BONUS_MAX = 2000, RUN_EL_MIN = 45;
function genRun(day) { return { day, seed: 'day|' + day }; }
function scoreRun(pz, ans) {
  const a = ans || {}, n = k => Number.isInteger(a[k]) ? a[k] : -1;
  const m = n('m'), b = n('b'), s = n('s'), el = n('el'), h = n('h');
  if (m < 0 || m > RUN_MONEY_MAX || b < 0 || b > RUN_BONUS_MAX || s !== m + b || el < RUN_EL_MIN || el > 1800 || h < 0 || h > 200) return { bad: 1, score: 0, aux: 0 };
  return { score: s, aux: b > 0 ? 1 : 0, el };
}
function gen(game, day, ctx) { return game === 'higher' ? genHigher(day, ctx) : game === 'today' ? genToday(day, ctx) : game === 'sniper' ? genSniper(day, ctx) : game === 'road' ? genRoad(day, ctx) : game === 'run' ? genRun(day) : game === 'cup' ? genCup(day, ctx) : game === 'line' ? genLine(day, ctx) : null; }

function score(game, pz, ans, ctx, rates) { return game === 'higher' ? scoreHigher(pz, ans, ctx) : game === 'today' ? scoreToday(pz, ans, ctx) : game === 'sniper' ? scoreSniper(pz, ans, ctx) : game === 'road' ? scoreRoad(pz, ans, ctx) : game === 'run' ? scoreRun(pz, ans) : game === 'cup' ? scoreCup(pz, ans, ctx, rates) : game === 'line' ? scoreLine(pz, ans) : null; }

export { sniperRule, cupMax, R2_NG, r2NegoOn, r2Nego, r2NegoHint, RULES, V6_FROM, v6, EPOCH, RK, DAILY, GAMES, hash32, rng, pickR, shuffleR, kstDay, addDays, dayIndex, dow, isoWeek, weekDays, msToMidnight, load, STATS, HIGHER_N, HIGHER_MS, higherWin, higherBonus, genHigher, endlessQ, scoreHigher, TODAY_N, TODAY_PICKS, TODAY_CLUES, TODAY_BASE, TODAY_CLUE, TODAY_MISS, TODAY_FLOOR, genToday, todayCands, sizeBand, ageBand, todayClues, simToday, todayPts, scoreToday, todayEmoji, firstChar, SNIPER_N, SN_LO, SN_HI, SN_STEP, genSniper, sniperErr, sniperPts, sniperVal, scoreSniper, curve, negoMul, ROAD_SC, ROAD_WEEK, ROAD_SC_FROM, roadScen, ROAD2_FROM, roadV, WEEK_OFF, weekOff, R2_SLOTS, R2_N, R2_W, R2_EV, ROAD3_FROM, R3_GRAD, R3_SU, r2Score, simRoad2, roadEnding2, ENDINGS1, ENDINGS2, devCo, genRoad, roadOffer, roadRisk, roadRiskSc, roadStart, simRoad, scoreRoad, ENDINGS, roadTotals, roadEnding, RUN_MONEY_MAX, RUN_BONUS_MAX, RUN_EL_MIN, genRun, scoreRun, THEMES, cupPool, cupSize, cupCheck, CUP_W, CUP_EYE, genCup, simCup, cupShare, cupMaj, cupMaj6, CUP_MIN, scoreCupAll, scoreCup, T3_N, T3_MAXQ, T3_FREE, T3_Q, T3_PRE, T3_PRE2, T3_PRE2_FROM, t3Premise, T3_EARLY, T3_EARLY_MAX, T3_FLOOR, t3Ask, t3Final, simToday3, today3Pts, t3Questions, T3_PRE3, T3_FIN, T3_PICK, t3Seed, t3Used, t3CanFin, T4_N, T4_TRIES, T4_STEP, simToday4, today4Pts, TODAY2_FROM, TODAY2_TRIES, TODAY2_STEP, TODAY2_COLS, today2Cell, today2Row, simToday2, today2Pts, today2Emoji, LINE_N, LINE_PT, LINE_PERF, lineRounds, genLine, lineCheck, scoreLine, LINE_GAP6, linePairs, lineMarks, linePts, bossOf, makeNick, nickCheck, NICK_A, NICK_B, gen, score };
