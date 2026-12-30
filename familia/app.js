"use strict";
const P = DATA.pessoas;
const $ = (s, r = document) => r.querySelector(s);
const el = (t, a = {}, h = "") => { const e = document.createElement(t); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); e.innerHTML = h; return e; };
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const NS = "http://www.w3.org/2000/svg";
const sv = (t, a = {}) => { const e = document.createElementNS(NS, t); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
const state = { foco: null, vivos: true, rel: true, vista: "arvore" };

function rotulo(p) {
  const pa = p.p.map(i => P[i]).find(q => q && q.n); if (pa) return (p.s === "F" ? "Filha" : p.s === "M" ? "Filho" : "Filho(a)") + " de " + pa.n;
  const co = p.u.map(i => P[i]).find(q => q && q.n); if (co) return (p.s === "F" ? "Esposa" : p.s === "M" ? "Marido" : "Cônjuge") + " de " + co.n;
  return "(sem nome)";
}
const nome = p => p.n || rotulo(p);
const oculto = p => p.v && !state.vivos;
const ano = e => (e && e.y) || null;
function anos(p) {
  if (oculto(p)) return "";
  const b = ano(p.b), d = ano(p.d);
  if (b && d) return `${b}–${d}`;
  if (b) return p.d ? `${b}–` : `n. ${b}`;
  if (d) return `† ${d}`;
  return p.d ? "†" : "";
}
const inicial = p => (nome(p).match(/\p{L}/u) || ["?"])[0].toUpperCase();
const classe = p => p.s === "M" ? "m" : p.s === "F" ? "f" : "x";
const urlF = f => (window.FOTOS || {})[f] || "fotos/" + f;  // no site online as fotografias vêm decifradas
const foto = p => { const f = !oculto(p) && p.f.find(x => x.length < 3); return f ? f[0] : null; };  // casas e grupos não servem de retrato
const apelido = p => { const t = (p.n || "").split(/\s+/).filter(w => w.length > 2 && !/^(de|da|do|dos|das|e)$/i.test(w)); return t.length ? t[t.length - 1] : ""; };

/* ---------- relação de parentesco com os pais de Nuno ---------- */
function ascend(i) { const m = new Map([[i, 0]]); let f = [i]; for (let g = 1; f.length && g < 16; g++) { const n = []; f.forEach(x => P[x].p.forEach(q => { if (!m.has(q)) { m.set(q, g); n.push(q); } })); f = n; } return m; }
const ORD = ["", "", "", "bis", "tris", "tetra", "penta"];
function termo(da, db, s, meio) {
  const F = s === "F", mf = (m, f) => F ? f : m;
  if (da === 0 && db === 0) return "a mesma pessoa";
  if (da === 0) return db === 1 ? mf("pai", "mãe") : db === 2 ? mf("avô", "avó") : db <= 6 ? ORD[db] + mf("avô", "avó") : `antepassado (${db}.ª geração acima)`;
  if (db === 0) return da === 1 ? mf("filho", "filha") : da === 2 ? mf("neto", "neta") : da <= 6 ? ORD[da] + mf("neto", "neta") : `descendente (${da}.ª geração abaixo)`;
  if (da === 1 && db === 1) return (meio ? "meio-" : "") + mf("irmão", "irmã");
  if (da === 1) return db === 2 ? mf("tio", "tia") : mf("tio", "tia") + "-" + (db === 3 ? "" : ORD[db - 1]) + mf("avô", "avó");
  if (db === 1) return da === 2 ? mf("sobrinho", "sobrinha") : mf("sobrinho", "sobrinha") + "-" + (da === 3 ? "" : ORD[da - 1]) + mf("neto", "neta");
  const g = Math.min(da, db) - 1, d = Math.abs(da - db), b = mf("primo", "prima");
  return b + (g === 1 ? (F ? " direita" : " direito") : ` em ${g}.º grau`) + (d ? ` (afastado ${d} ${d === 1 ? "geração" : "gerações"})` : "");
}
function relacao(a, b) {
  if (a === b) return "é a própria pessoa";
  const A = ascend(a), B = ascend(b); let melhor = null;
  A.forEach((da, x) => { if (B.has(x)) { const db = B.get(x); if (!melhor || da + db < melhor[0] + melhor[1]) melhor = [da, db, x]; } });
  if (melhor) {
    const [da, db] = melhor; let meio = false;
    if (da === 1 && db === 1) { const comuns = [...A.keys()].filter(x => B.has(x) && A.get(x) === 1).length; meio = comuns < 2; }
    return termo(da, db, P[a].s, meio);
  }
  for (const c of P[a].u) { const r = relacaoSangue(c, b); if (r) return `${P[a].s === "F" ? "mulher" : "marido"} de ${nome(P[c])} (${r} de ${nome(P[b])})`; }
  for (const c of P[b].u) { const r = relacaoSangue(a, c); if (r) return `${r} de ${nome(P[c])}, cônjuge de ${nome(P[b])}`; }
  // familiar de quem casou na família: «avó de X, mulher de Y (tio de Z)»
  let longe = null;
  P.forEach(c => c.u.forEach(r => { const x = relacaoSangue(a, c.i), y = x && relacaoSangue(r, b); if (y && !longe) longe = `${x} de ${nome(c)}, ${c.s === "F" ? "mulher" : "marido"} de ${nome(P[r])} (${y} de ${nome(P[b])})`; }));
  return longe;
}
function relacaoSangue(a, b) {
  const A = ascend(a), B = ascend(b); let m = null;
  A.forEach((da, x) => { if (B.has(x)) { const db = B.get(x); if (!m || da + db < m[0] + m[1]) m = [da, db]; } });
  return m ? termo(m[0], m[1], P[a].s, false) : null;
}
const PAIS_REF = () => [P.find(p => /^lu[ií]s alberto pacheco quental/i.test(p.n)), P.find(p => /^rita maria e silva de oliveira ferreira/i.test(p.n))].filter(Boolean);


/* ---------- caminho visual de parentesco ---------- */
const _cm = {};
function subida(a, X) { if (a === X) return [a]; const da = ascend(a).get(X); for (const q of P[a].p) { const m = ascend(q); if (m.has(X) && m.get(X) === da - 1) return [a, ...subida(q, X)]; } return [a]; }
function caminhoSangue(a, b) {
  const A = ascend(a), B = ascend(b); let m = null;
  A.forEach((da, x) => { if (B.has(x)) { const db = B.get(x); if (!m || da + db < m.t) m = { t: da + db, x }; } });
  return m ? { esq: subida(a, m.x), dir: subida(b, m.x), x: m.x } : null;
}
function caminho(i) {
  if (i in _cm) return _cm[i];
  let best = null; const len = c => c.esq.length + c.dir.length;
  PAIS_REF().forEach(r => { if (r.i === i) return; const c = caminhoSangue(i, r.i); if (c && (!best || len(c) < len(best))) best = { ...c, ref: r.i }; });
  if (!best) PAIS_REF().forEach(r => P[i].u.forEach(s => { const c = caminhoSangue(s, r.i); if (c && (!best || len(c) + 1 < len(best))) best = { esq: [i, ...c.esq], dir: c.dir, x: c.x, ref: r.i }; }));
  // sem sangue nem casamento directo: o caminho mais curto por pais, filhos e casamentos
  if (!best) PAIS_REF().forEach(r => { const c = caminhoLigado(i, r.i); if (c && (!best || c.length < len(best))) best = { esq: c, dir: [r.i], x: r.i, ref: r.i }; });
  if (best) {
    best.nos = [...best.esq, ...best.dir.slice(0, -1).reverse()];
    best.set = new Set(best.nos); best.ar = new Set();
    for (let k = 0; k + 1 < best.nos.length; k++) { const a = best.nos[k], b = best.nos[k + 1]; best.ar.add(Math.min(a, b) + "-" + Math.max(a, b)); }
  }
  return (_cm[i] = best);
}
function caminhoLigado(a, b) {
  const de = new Map([[a, null]]); let f = [a];
  while (f.length && !de.has(b)) { const n = []; f.forEach(x => [...P[x].p, ...P[x].c, ...P[x].u].forEach(q => { if (!de.has(q)) { de.set(q, x); n.push(q); } })); f = n; }
  if (a === b || !de.has(b)) return null;
  const c = [b]; while (c[0] !== a) c.unshift(de.get(c[0]));
  return c;
}
const arCm = (cm, a, b) => cm && cm.ar.has(Math.min(a, b) + "-" + Math.max(a, b));
function curto(p) { const w = nome(p).split(/\s+/).filter(t => t.length > 2 && !/^(de|da|do|dos|das)$/i.test(t)); return w.length > 1 ? w[0] + " " + w[w.length - 1] : (w[0] || nome(p)); }
function htmlV(i) {
  const cm = caminho(i); if (!cm) return "";
  const esq = cm.esq.slice(0, -1).reverse(), dir = cm.dir.slice(0, -1).reverse(), X = cm.x;
  const Wd = 300, cx = Wd / 2, dy = 66, top = 34, n = Math.max(esq.length, dir.length), Ht = top + (n + 1) * dy - 14;
  const L = esq.length && dir.length ? [cx - 78, cx + 78] : [cx, cx];
  let s = `<svg class="vcam" viewBox="0 0 ${Wd} ${Ht}" role="img" aria-label="Caminho de parentesco">`, defs = "", elems = "", linhas = "";
  const pos = [];
  const no = (id, x, y, papel) => {
    const p = P[id], f = foto(p), r = 19, cid = "vc" + id + "_" + papel;
    if (f) defs += `<clipPath id="${cid}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath>`;
    elems += `<g class="vno lk ${papel}" data-p="${id}">` + (f ? `<image href="${urlF(f)}" x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" clip-path="url(#${cid})" preserveAspectRatio="xMidYMin slice"/>` : `<circle cx="${x}" cy="${y}" r="${r}" class="${classe(p)}"/><text x="${x}" y="${y + 5}" text-anchor="middle" class="ini">${esc(inicial(p))}</text>`) + `<circle cx="${x}" cy="${y}" r="${r}" class="an"/><text x="${x}" y="${y + r + 13}" text-anchor="middle" class="nm">${esc(curto(p))}</text></g>`;
  };
  const lig = (x1, y1, x2, y2, tracejada) => linhas += `<path d="M${x1},${y1} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2}"${tracejada ? ' stroke-dasharray="4 5"' : ""}/>`;
  const yX = top;
  // ligações pai-filho ou casamento (tracejado)
  const faz = (arr, x) => { let prev = X, px = cx, py = yX; arr.forEach((id, k) => { const y = top + (k + 1) * dy, filho = [[prev, id], [id, prev]].some(([m, n]) => P[m].c.includes(n) || P[n].p.includes(m)); lig(px, py, x, y, !filho); pos.push([id, x, y, id === i ? "eu" : (id === cm.ref ? "ref" : "")]); prev = id; px = x; py = y; }); };
  faz(esq, L[0]); faz(dir, L[1]);
  pos.push([X, cx, yX, X === i ? "eu" : X === cm.ref ? "ref" : "x"]);
  pos.forEach(([id, x, y, papel]) => no(id, x, y, papel));
  return `<div class="relacao vis"><i>Parentesco com ${esc(curto(P[cm.ref]))}</i>${s}<defs>${defs}</defs><g class="vlig">${linhas}</g>${elems}</svg></div>`;
}

/* ---------- ficha ---------- */
function lk(i) { return `<span class="lk" data-p="${i}">${esc(nome(P[i]))}</span>`; }
function linha(rot, v) { return v ? `<div class="dado"><i>${rot}</i><span>${v}</span></div>` : ""; }
function evtxt(e) { return e ? [e.d, e.l].filter(Boolean).map(esc).join(" · ") : ""; }
const TIPO = { RESI: "Residência", CHR: "Baptismo", OCCU: "Ocupação", BURI: "Sepultura", EVEN: "Evento", EDUC: "Educação", RELI: "Religião", EMIG: "Emigração", EPIS: "Episódio" };
/* Dados derivados (calculados das relações; nunca são factos de fonte) */
function estNasc(i) {
  const p = P[i], med = v => { v = v.filter(Boolean).sort((x, y) => x - y); return v.length ? v[Math.floor(v.length / 2)] : 0; };
  const ay = p.ev.map(e => +((/\d{4}/.exec(e.d || "") || [0])[0])).filter(Boolean);
  if (ay.length) { const m = Math.min(...ay); if (p.ev.some(e => /BAPM|CHR/.test(e.t) && (e.d || "").includes(m))) return [m, "a partir do baptismo"]; }
  const irm = [...new Set(p.p.flatMap(x => P[x].c))].filter(x => x !== i).map(x => ano(P[x].b));
  if (med(irm)) return [med(irm), "a partir dos irmãos"];
  const pa = p.p.map(x => ano(P[x].b)).filter(Boolean);
  if (pa.length) return [Math.round(pa.reduce((x, y) => x + y) / pa.length) + 30, "a partir dos pais"];
  const fi = p.c.map(x => ano(P[x].b)).filter(Boolean);
  if (fi.length) return [Math.min(...fi) - 28, "a partir dos filhos"];
  const co = p.u.map(x => ano(P[x].b)).filter(Boolean);
  if (co.length) return [co[0], "a partir do cônjuge"];
  return null;
}
/* ---------- local de nascimento estimado (só pelos irmãos, sempre assinalado) ---------- */
function locEst(i) {
  const p = P[i]; if (oculto(p) || (p.b && (p.b.c || p.b.l))) return null;
  const irm = [...new Set(p.p.flatMap(q => P[q].c))].filter(x => x !== i && P[x].b && P[x].b.c && !oculto(P[x]));
  if (!irm.length) return null;
  const ks = new Set(irm.map(x => P[x].b.c.join(","))); if (ks.size !== 1) return null;
  return { c: P[irm[0]].b.c, l: P[irm[0]].b.l, n: irm.length };
}
function derivadas(i) {
  const p = P[i], b = ano(p.b), d = ano(p.d); let h = "";
  if (!b) { let e = estNasc(i); const lim = Math.min(d || 9999, ...p.ev.map(x => +((/\d{4}/.exec(x.d || "") || [9999])[0]))); if (e && e[0] > lim) e = [lim - 20, "limite pelos seus próprios eventos"]; if (e) h += linha("Nascimento (estimado)", `<em class="incerto">c. ${e[0]} (${e[1]}; não é facto de fonte)</em>`); }
  const le = locEst(i); if (le) h += linha("Local de nascimento (estimado)", `<em class="incerto">${esc(le.l)} (${le.n} ${le.n > 1 ? "irmãos nasceram" : "irmão nasceu"} aí; não é facto de fonte)</em>`);
  if (b && d && d >= b) h += linha("Idade ao falecer", `${d - b} anos`);
  p.p.forEach(x => { const q = P[x], y = ano(q.b); if (b && y && b > y) h += linha(q.s === "F" ? "Idade da mãe ao nascer" : "Idade do pai ao nascer", `${b - y} anos`); });
  return h;
}
/* ---------- contexto histórico (acontecimentos de conhecimento geral; não são factos de cada pessoa) ---------- */
const CTX = [
  { a: 1755, t: "Terramoto de Lisboa (1 de Novembro)", r: null, f: "história geral de Portugal" },
  { a: 1811, t: "Erupção submarina da Sabrina ao largo de São Miguel (Junho)", r: /miguel|ponta garça|vila franca|ponta delgada|ribeira grande|povoa/i, f: "vulcanologia dos Açores" },
  { a: 1828, z: 1834, t: "Guerra Civil Liberal: os Açores (Terceira) foram base dos liberais", r: /a[cç]ores|miguel|terceira|ponta garça|vila franca|ponta delgada/i, f: "história de Portugal" },
  { a: 1878, z: 1900, t: "Emigração portuguesa (Madeira e Açores) para o Havai, em plantações de cana-do-açúcar", r: /hava[ií]|hawai|hilo|honolulu|maui|kauai/i, f: "história da emigração portuguesa para o Havai" },
  { a: 1880, z: 1920, t: "Grande vaga de emigração portuguesa para o Brasil", r: /brasil|rio de janeiro|s[ãa]o paulo|santos/i, f: "história da emigração portuguesa" },
  { a: 1910, t: "Implantação da República em Portugal (5 de Outubro)", r: null, f: "história de Portugal" },
  { a: 1914, z: 1918, t: "Primeira Guerra Mundial (Portugal participa a partir de 1916)", r: null, f: "história de Portugal" },
  { a: 1918, t: "Gripe pneumónica, que atingiu Portugal no Outono", r: null, f: "história da saúde em Portugal" },
  { a: 1933, t: "Início do Estado Novo (Constituição de 1933)", r: null, f: "história de Portugal" },
  { a: 1939, z: 1945, t: "Segunda Guerra Mundial (Portugal neutro; Açores com bases aliadas desde 1943)", r: null, f: "história de Portugal" },
  { a: 1957, z: 1958, t: "Erupção dos Capelinhos (Faial), com emigração açoriana para os EUA", r: /a[cç]ores|miguel|terceira|faial|ponta garça|vila franca|ponta delgada/i, f: "história dos Açores" },
  { a: 1961, z: 1974, t: "Guerra Colonial portuguesa", r: null, f: "história de Portugal" },
  { a: 1974, t: "Revolução de 25 de Abril", r: null, f: "história de Portugal" },
  { a: 1980, t: "Sismo de 1 de Janeiro nos Açores (Terceira, Graciosa e São Jorge)", r: /a[cç]ores|miguel|terceira|ponta garça|vila franca|ponta delgada/i, f: "história dos Açores" }
];
function contextoDe(i) {
  const p = P[i]; if (oculto(p)) return "";
  const b = p.b && p.b.y; if (!b) return "";
  const f = Math.min((p.d && p.d.y) || b + 80, b + 100);
  const locais = [p.b && p.b.l, p.d && p.d.l, ...p.ev.map(e => e.l)].filter(Boolean).join(" | ");
  const L = CTX.filter(c => (c.z || c.a) >= b && c.a <= f && (c.r ? c.r.test(locais) : true))
    .map(c => ({ c, loc: c.r ? 0 : 1, idade: Math.max(c.a, b) - b })).sort((x, y) => x.loc - y.loc || x.c.a - y.c.a).slice(0, 6).sort((x, y) => x.c.a - y.c.a);
  if (!L.length) return "";
  const b0 = b;
  return `<h3>Contexto histórico</h3><p class="peq">Acontecimentos do tempo e dos lugares desta pessoa. Não são factos registados sobre ela.</p>` + L.map(({ c, idade }) => `<div class="dado"><i>${c.a}${c.z ? "–" + c.z : ""}</i><span>${esc(c.t)}${b0 ? ` <small>(${c.a < b0 ? "em curso quando nasceu" : idade ? "aos " + idade + " anos" : "no ano do nascimento"})</small>` : ""}</span></div>`).join("");
}

/* ---------- completude da ficha ---------- */
const CRIT = [["nome", 2, p => p.n], ["ano de nascimento", 3, p => p.b && p.b.y], ["local de nascimento", 2, p => p.b && p.b.l], ["pais", 3, p => p.p.length],
  ["data de morte", 2, p => p.v || (p.d && (p.d.y || p.d.d))], ["local de morte", 1, p => p.v || !p.d || p.d.l || !(p.d.y || p.d.d)], ["profissão", 1, p => p.o], ["fotografia", 1, p => p.f.length]];
function lacunasDe(i) {
  const p = P[i], falta = CRIT.filter(c => !c[2](p)), tot = CRIT.reduce((a, c) => a + c[1], 0);
  return { falta: falta.map(c => c[0]), pct: Math.round(100 * (1 - falta.reduce((a, c) => a + c[1], 0) / tot)) };
}
function completudeHtml(i) {
  const l = lacunasDe(i);
  return `<div class="compl" title="Quanto da ficha tem dados de fonte (nome, nascimento, pais, morte, profissão, foto)"><div class="cbar"><i style="width:${l.pct}%"></i></div><small>Dados de base: ${l.pct}%${l.falta.length ? " · falta: " + esc(l.falta.join(", ")) : ""}</small></div>`;
}

// Resumo em prosa gerado só com os dados da ficha (nada inventado); datas e locais só quando existem.
function resumoDe(i) {
  const p = P[i], m = p.s === "F", pt = [];
  const dd = d => /^\d/.test(d) ? "em " + d : d.charAt(0).toLowerCase() + d.slice(1), dl = e => e ? [e.d && dd(e.d), e.l && ("em " + e.l)].filter(Boolean).join(", ") : "";
  const nomes = a => { const n = a.map(x => nome(P[x])); return n.length > 1 ? n.slice(0, -1).join(", ") + " e " + n[n.length - 1] : n[0] || ""; };
  const fl = (m ? "Filha de " : "Filho de ") + nomes(p.p);
  if (p.b) pt.push("Nasceu " + dl(p.b) + (p.p.length ? ", " + fl.charAt(0).toLowerCase() + fl.slice(1) : "") + ".");
  else if (p.p.length) pt.push(fl + ".");
  if (p.o) pt.push("Foi " + p.o.charAt(0).toLowerCase() + p.o.slice(1).replace(/\.$/, "") + ".");
  p.u.forEach(u => { const un = DATA.unioes.find(x => (x.a === i && x.b === u) || (x.b === i && x.a === u)); pt.push("Casou com " + nome(P[u]) + (un && un.m ? " " + dl(un.m) : "") + "."); });
  if (p.c.length) pt.push("Teve " + p.c.length + (p.c.length === 1 ? (P[p.c[0]].s === "F" ? " filha registada: " : " filho registado: ") : " filhos registados: ") + nomes(p.c.slice().sort((x, y) => (ano(P[x].b) || 9999) - (ano(P[y].b) || 9999))) + ".");
  const irm = [...new Set(p.p.flatMap(x => P[x].c))].filter(x => x !== i);
  if (irm.length) pt.push((irm.length === 1 ? "Tinha 1 irmão registado." : "Tinha " + irm.length + " irmãos registados."));
  if (p.d) pt.push("Faleceu " + dl(p.d) + ".");
  return pt.length > 1 ? pt.join(" ") : "";
}

function ficha(i) {
  const p = P[i], a = $("#ficha"), oc = oculto(p);
  let h = `<button class="fechar" title="Fechar">×</button>`;
  const f = foto(p);
  h += f ? `<img class="retrato" src="${urlF(f)}" alt="">` : `<div class="semfoto">${inicial(p)}</div>`;
  h += `<h2>${esc(nome(p))}</h2><div class="vida">${anos(p) || (oc ? "Pessoa possivelmente viva" : "")}</div>`;
  h += state.rel ? htmlV(i) : "";
  if (p.k === "quental:I86") h += `<a class="btn pessoal-lk" href="https://coolio1.github.io/" target="_blank" rel="noopener">Página pessoal ↗</a>`;
  if (!oc) h += completudeHtml(i);
  if (oc) h += `<div class="nota">Datas, locais e fotos de pessoas que podem estar vivas estão ocultos. Activa «Mostrar vivos» no topo para os veres.</div>`;
  else {
    { const rs = resumoDe(i); if (rs) h += `<h3>Resumo</h3><div class="nota resumo">${esc(rs)}</div>`; }
    h += `<h3>Vida</h3>` + linha("Nascimento", evtxt(p.b)) + linha("Morte", evtxt(p.d)) + linha("Profissão", esc(p.o));
    h += derivadas(i);
    const ev = p.ev.filter(e => e.d || e.l || e.x);
    ev.forEach(e => h += linha(TIPO[e.t] || e.t, [e.d, e.l, e.x].filter(Boolean).map(esc).join(" · ")));
  }
  const g = (rot, arr) => arr.length ? `<h3>${rot}</h3><div class="pessoas-lk">` + arr.map(x => `<span class="chip lk" data-p="${x}">${esc(nome(P[x]))} <small>${anos(P[x])}</small></span>`).join("") + `</div>` : "";
  h += g("Pais", p.p) + g("Cônjuges", p.u);
  p.u.forEach(u => { const un = DATA.unioes.find(x => (x.a === i && x.b === u) || (x.b === i && x.a === u)); if (un && un.m && !oc) h += linha("Casamento", evtxt(un.m) + (un.m.nota ? ` <em class="incerto">(${esc(un.m.nota)})</em>` : "") + " com " + lk(u)); });
  h += g("Filhos", p.c.slice().sort((x, y) => (ano(P[x].b) || 9999) - (ano(P[y].b) || 9999)));
  const irm = [...new Set(p.p.flatMap(x => P[x].c))].filter(x => x !== i);
  h += g("Irmãos", irm.sort((x, y) => (ano(P[x].b) || 9999) - (ano(P[y].b) || 9999)));
  if (!oc) {
    if (p.nt.length) h += `<h3>Notas</h3>` + p.nt.map((t, n) => `<div class="nota">${esc(t)}${EH_DUVIDA.test(t) ? confBotoes(i, n) : ""}</div>`).join("");
    if (p.mc && p.mc.length) h += `<h3>Nas fontes</h3>` + p.mc.map(([f, t]) => `<div class="nota"><em>${esc(f)}</em><br>${esc(t)}</div>`).join("");
    if (p.f.length > (f ? 0 : 0)) h += `<h3>Fotografias</h3><div class="galeria">` + p.f.map(x => `<img src="${urlF(x[0])}" title="${esc(x[1])}" alt="${esc(x[1])}" data-g="${x[0]}">`).join("") + `</div>`;
  }
  if (p.t) h += `<div class="nota">Nível T: só consta numa árvore de membro do Geneanet, sem fontes primárias. Tratar como pista, não como facto.</div>`;
  h += `<h3>Fontes</h3>` + p.src.map(s => `<span class="tag">${esc({ quental: "Árvore Quental (MyHeritage)", virginio: "Árvore VirginioPacheco (MyHeritage)" }[s] || s)}</span>`).join("");
  h += `<div style="margin-top:26px"><button class="verarv btn" data-p="${i}">Ver na árvore</button> <button class="centrar btn" data-p="${i}">Ver no tronco</button></div>`;
  h += comentariosHtml(i);
  a.innerHTML = h; a.hidden = false; $("main").classList.add("comficha"); comCarrega(i);
}
/* ---------- dúvidas por confirmar: botões que preenchem o comentário da ficha ---------- */
const EH_DUVIDA = /por confirmar/i;
function confBotoes(i, n) { return `<div class="conf"><small>Sabes? </small><button class="btn conf-b" data-p="${i}" data-n="${n}" data-m="c">Confirmo</button><button class="btn conf-b" data-p="${i}" data-n="${n}" data-m="e">Está errado</button><button class="btn conf-b" data-p="${i}" data-n="${n}" data-m="x">Acrescentar / corrigir</button></div>`; }
function confPreenche(i, n, m) {
  if (state.foco !== i || $("#ficha").hidden) { state.foco = i; ficha(i); }
  const t = $("#comTexto"); if (!t) return; /* sem comentários (versão local): a ficha abre na mesma */
  const cit = (P[i].nt[n] || "").replace(/\s+/g, " ").slice(0, 110);
  t.value = ({ c: "Confirmo: ", e: "Está errado: ", x: "Sobre: " })[m] + "«" + cit + (cit.length >= 110 ? "…" : "") + "» " + ({ c: "", e: "O correcto é: ", x: "Acrescento: " })[m];
  $("#coment").scrollIntoView({ block: "center" }); t.focus(); t.setSelectionRange(t.value.length, t.value.length);
}
function duvidasPorPessoa() { return P.filter(p => !oculto(p)).map(p => ({ p, d: p.nt.map((t, n) => [n, t]).filter(([, t]) => EH_DUVIDA.test(t)) })).filter(x => x.d.length); }
function painelDuvidas() {
  const L = duvidasPorPessoa(), asc = ascend(EU), tot = L.reduce((a, x) => a + x.d.length, 0);
  L.sort((a, b) => (asc.has(a.p.i) ? asc.get(a.p.i) : 99) - (asc.has(b.p.i) ? asc.get(b.p.i) : 99));
  return `<div class="cx" id="duvidas"><h2>Por confirmar: ajuda a família (${tot} dúvidas em ${L.length} pessoas)</h2><p>Cada nota abaixo foi lida em registos antigos ou numa árvore e ainda não está confirmada. Se sabes, carrega em «Confirmo», «Está errado» ou «Acrescentar / corrigir»: abre-se a ficha com o comentário já preenchido, só tens de acrescentar o teu nome e enviar. Os mais próximos de nós primeiro.</p>`
    + L.map(x => `<div class="duv-p"><b class="lk" data-p="${x.p.i}">${esc(nome(x.p))}</b> <small>${esc(anos(x.p))}</small>` + x.d.map(([n, t]) => `<div class="nota">${esc(t.length > 420 ? t.slice(0, 420) + "…" : t)}${confBotoes(x.p.i, n)}</div>`).join("") + `</div>`).join("") + `</div>`;
}
/* ---------- comentários (cifrados no navegador; o servidor só guarda texto cifrado) ---------- */
const b64 = u8 => btoa(String.fromCharCode(...u8)), deb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
function comentariosHtml(i) {
  if (!window.COMENT || !window.CHAVE) return "";
  const nm = esc(localStorage.getItem("cm_nome") || "");
  return `<div class="coment" id="coment"><h3>Comentários e correcções</h3><div id="comLista"><small>A carregar…</small></div>
    <input id="comNome" placeholder="O teu nome" value="${nm}" maxlength="60"><textarea id="comTexto" rows="3" maxlength="2000" placeholder="Viste algo errado ou queres acrescentar? Escreve aqui (datas, nomes, histórias, fotografias)."></textarea>
    <button class="btn" id="comEnviar" data-p="${i}">Enviar comentário</button><small id="comEstado"></small><small class="aviso">Ficheiros e fotografias são bem-vindos por email para <b>${esc(DATA.contacto || "")}</b>. Se forem muito grandes (vídeos, álbuns), diz no email e combinamos outra forma.</small><small class="aviso">Os comentários ficam visíveis para toda a família e são guardados cifrados.</small></div>`;
}
async function comFetch(met, q, corpo) {
  const C = window.COMENT, r = await fetch(`${C.url}/rest/v1/comentarios${q}`, { method: met, headers: { apikey: C.chave, Authorization: "Bearer " + C.chave, "Content-Type": "application/json", Prefer: "return=minimal" }, body: corpo ? JSON.stringify(corpo) : undefined });
  if (!r.ok) throw new Error(r.status); return met === "GET" ? r.json() : null;
}
async function comDecifra(c) { const u = deb64(c); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.slice(0, 12) }, window.CHAVE, u.slice(12)))); }
async function comCarrega(i) {
  const L = $("#comLista"); if (!L) return;
  try {
    const R = await fetch(`${window.COMENT.url}/rest/v1/comentarios?p=eq.${encodeURIComponent(P[i].k)}&select=c,criado&order=criado.asc`, { headers: { apikey: window.COMENT.chave, Authorization: "Bearer " + window.COMENT.chave } }).then(r => r.json());
    const itens = []; for (const x of R) { try { const d = await comDecifra(x.c); itens.push(`<div class="cm"><b>${esc(d.a || "Anónimo")}</b> <small>${esc(new Date(x.criado).toLocaleDateString("pt-PT"))}</small><div>${esc(d.t)}</div></div>`); } catch (e) { } }
    L.innerHTML = itens.join("") || `<small>Ainda sem comentários.</small>`;
  } catch (e) { L.innerHTML = `<small>Não foi possível carregar os comentários.</small>`; }
}
async function comEnvia(i) {
  const t = $("#comTexto").value.trim(), n = $("#comNome").value.trim(), est = $("#comEstado"); if (!t) return;
  est.textContent = "A enviar…"; localStorage.setItem("cm_nome", n);
  try {
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, window.CHAVE, new TextEncoder().encode(JSON.stringify({ a: n, t }))));
    await comFetch("POST", "", { p: P[i].k, c: b64(new Uint8Array([...iv, ...ct])) });
    $("#comTexto").value = ""; est.textContent = "Enviado. Obrigado!"; comCarrega(i);
  } catch (e) { est.textContent = "Não foi possível enviar. Tenta mais tarde."; }
}
document.addEventListener("click", e => {
  const cb = e.target.closest(".conf-b"); if (cb) { confPreenche(+cb.dataset.p, +cb.dataset.n, cb.dataset.m); return; }
  if (e.target.id === "comEnviar") { comEnvia(+e.target.dataset.p); return; }
  const l = e.target.closest(".lk"); if (l) { irPara(+l.dataset.p); return; }
  if (e.target.closest(".fechar")) { $("#ficha").hidden = true; $("main").classList.remove("comficha"); if (state.vista === "arvore") { ajusta(); aplica(); } }
  if (e.target.closest(".voltar")) { if (HIST.length) history.back(); return; }
  const ce = e.target.closest(".centrar"); if (ce) { mudarVista("tronco"); irPara(+ce.dataset.p); if (innerWidth <= 760) { $("#ficha").hidden = true; $("main").classList.remove("comficha"); } return; }
  const v = e.target.closest(".verarv"); if (v) { mudarVista("arvore"); irPara(+v.dataset.p); }
  const g = e.target.closest("[data-g]"); if (g) window.open(urlF(g.dataset.g), "_blank");
  if (!e.target.closest(".ferr")) $("#sugestoes").hidden = true;
});
const RAMOS = [["Quental", "Q"], ["Oliveira Ferreira", "O"]];
function titulo(i) {
  const R = PAIS_REF(); if (!R.length || i == null) return;
  let k = R[0] && R[0].i === i ? 0 : R[1] && R[1].i === i ? 1 : -1;
  if (k < 0) { const c = caminho(i); if (c) k = R[1] && c.ref === R[1].i ? 1 : 0; }
  if (k < 0) return;
  state.ramo = k; const [nm, l] = RAMOS[k]; $(".marca h1").textContent = "Família " + nm; $(".brasao").textContent = l; document.title = "Árvore da família " + nm;
}
document.querySelector(".marca").title = "Mudar para a outra família";
document.querySelector(".marca").onclick = () => { const R = PAIS_REF(); const k = state.ramo === 1 ? 0 : 1; if (R[k]) { irPara(R[k].i); } };
function aplicaFoco(i) { state.foco = i; titulo(i); if (state.vista !== "tronco" || !$("#ficha").hidden) ficha(i); if (state.vista === "arvore") desenhar(true); else if (state.vista === "tronco") trDesenha(); }
const HIST = [];
function irPara(i) {
  if (state.foco != null && i !== state.foco) { HIST.push(state.foco); history.pushState({ f: i }, ""); }
  aplicaFoco(i); voltaBt();
}
function voltaBt() { document.querySelectorAll(".voltar").forEach(b => b.disabled = !HIST.length); }
window.addEventListener("popstate", () => { if (HIST.length) { aplicaFoco(HIST.pop()); voltaBt(); } });

/* ---------- árvore ---------- */
const W = 208, H = 60, COL = 270, ROW = 74;
const GEN_A = ["Em foco", "Pais", "Avós", "Bisavós", "Trisavós", "Tetravós", "Pentavós"], GEN_D = ["Em foco", "Filhos", "Netos", "Bisnetos", "Trinetos"];
let vb = { k: 1, x: 0, y: 0 };
function ordFilhos(arr) { return arr.slice().sort((a, b) => (ano(P[a].b) || 9999) - (ano(P[b].b) || 9999)); }
function pais2(i) { const ps = P[i].p.slice(0, 2); return ps.sort((a, b) => (P[a].s === "M" ? 0 : 1) - (P[b].s === "M" ? 0 : 1)); }
function desenhar(ajustar) {
  const svg = $("#tela"); svg.innerHTML = "";
  const gA = +$("#gAsc").value, gD = +$("#gDesc").value, foco = state.foco;
  const nos = [], lig = []; let folha = 0;
  const vistos = new Set();
  function anc(i, g) {
    const n = { i, g, x: -g * COL, f: [] };
    vistos.add(i + ":a" + g);
    const ps = g < gA ? pais2(i) : [];
    ps.forEach(pp => n.f.push(anc(pp, g + 1)));
    n.y = n.f.length ? n.f.reduce((s, c) => s + c.y, 0) / n.f.length : folha++ * ROW;
    nos.push(n); n.f.forEach(c => lig.push([c, n, "a"]));
    return n;
  }
  const raizA = anc(foco, 0);
  let folhaD = 0;
  function desc(i, g) {
    const n = { i, g, x: g * COL, f: [] };
    const fs = g < gD ? ordFilhos(P[i].c) : [];
    fs.forEach(c => n.f.push(desc(c, g + 1)));
    n.y = n.f.length ? n.f.reduce((s, c) => s + c.y, 0) / n.f.length : folhaD++ * ROW;
    return n;
  }
  const raizD = desc(foco, 0);
  const dy = raizA.y - raizD.y;
  (function add(n) { n.y += dy; if (n.g > 0) { nos.push(n); } n.f.forEach(c => { add(c); lig.push([n, c, "d"]); }); })(raizD);
  const g = sv("g"); svg.appendChild(g);
  const defs = sv("defs"); svg.appendChild(defs); let cid = 0;
  const cmT = state.rel ? caminho(foco) : null;
  lig.forEach(([a, b, t]) => {
    // a = nó "origem" (ancestral/pai) conforme t
    let x1, y1, x2, y2;
    if (t === "a") { x1 = b.x; y1 = b.y + H / 2; x2 = a.x + W; y2 = a.y + H / 2; } else { x1 = a.x + W; y1 = a.y + H / 2; x2 = b.x; y2 = b.y + H / 2; }
    const m = (x1 + x2) / 2;
    g.appendChild(sv("path", { class: "lig" + (arCm(cmT, a.i, b.i) ? " cam" : ""), d: `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}` }));
  });
  function cartao(n, extra) {
    const p = P[n.i], c = sv("g", { class: "cartao " + classe(p) + (n.i === foco ? " foco" : "") + (cmT ? (cmT.set.has(n.i) ? " cam" : " apag") : ""), transform: `translate(${n.x},${n.y})`, "data-i": n.i });
    c.appendChild(sv("rect", { width: W, height: H, rx: 13, class: "base" }));
    c.appendChild(sv("rect", { x: 0, y: 12, width: 4, height: H - 24, rx: 2, class: "faixa" }));
    const f = foto(p), id = "cl" + (cid++), cy = H / 2;
    const cp = sv("clipPath", { id }); cp.appendChild(sv("circle", { cx: 33, cy, r: 21 })); defs.appendChild(cp);
    if (f) { c.appendChild(sv("image", { href: urlF(f), x: 12, y: cy - 21, width: 42, height: 42, "clip-path": `url(#${id})`, preserveAspectRatio: "xMidYMin slice" })); }
    else { c.appendChild(sv("circle", { cx: 33, cy, r: 21, class: "ini" })); const t = sv("text", { x: 33, y: cy + 7, "text-anchor": "middle", class: "letra" }); t.textContent = inicial(p); c.appendChild(t); }
    c.appendChild(sv("circle", { cx: 33, cy, r: 21, class: "anel" }));
    const palavras = nome(p).split(/\s+/), l1 = [], l2 = []; let len = 0;
    palavras.forEach(w => { if (len + w.length <= 19 && !l2.length) { l1.push(w); len += w.length + 1; } else l2.push(w); });
    let l2t = l2.join(" "); if (l2t.length > 20) l2t = l2t.slice(0, 19).replace(/\s\S*$/, "") + "…";
    const t1 = sv("text", { x: 64, y: l2t ? 22 : 28, class: "nome" }); t1.textContent = l1.join(" "); c.appendChild(t1);
    if (l2t) { const t2 = sv("text", { x: 64, y: 38, class: "nome" }); t2.textContent = l2t; c.appendChild(t2); }
    const t3 = sv("text", { x: 64, y: H - 8, class: "anos" }); t3.textContent = extra || anos(p); c.appendChild(t3);
    g.appendChild(c);
  }
  const minY = Math.min(...nos.map(n => n.y)), vistosG = new Set();
  nos.forEach(n => { const k = n.x; if (vistosG.has(k)) return; vistosG.add(k); const r = n.x <= 0 ? GEN_A[-Math.round(n.x / COL)] : GEN_D[Math.round(n.x / COL)]; if (r) { const t = sv("text", { x: n.x + W / 2, y: minY - 22, class: "gen" }); t.textContent = r; g.appendChild(t); } });
  nos.forEach(n => cartao(n));
  // cônjuges do foco por baixo
  P[foco].u.forEach((u, k) => { const n = { i: u, x: 0, y: raizA.y + (k + 1) * (H + 14) }; cartao(n, "⚭ " + (anos(P[u]) || "cônjuge")); });
  if (ajustar) ajusta();
  aplica();
}
function aplica() { const g = $("#tela g"); if (g) g.setAttribute("transform", `translate(${vb.x},${vb.y}) scale(${vb.k})`); }
function ajusta() {
  const svg = $("#tela"), g = $("#tela g"); if (!g) return;
  const b = g.getBBox(), r = svg.getBoundingClientRect(), pad = 60;
  vb.k = Math.min(1.1, (r.width - pad * 2) / b.width, (r.height - pad * 2) / b.height);
  vb.x = r.width / 2 - (b.x + b.width / 2) * vb.k; vb.y = r.height / 2 - (b.y + b.height / 2) * vb.k;
}
function zoom(f, cx, cy) { const r = $("#tela").getBoundingClientRect(); cx = cx ?? r.width / 2; cy = cy ?? r.height / 2; const k = Math.max(.15, Math.min(2.5, vb.k * f)); vb.x = cx - (cx - vb.x) * k / vb.k; vb.y = cy - (cy - vb.y) * k / vb.k; vb.k = k; aplica(); }
(function ligaTela() {
  const s = $("#tela"); let arr = null, mov = 0;
  s.addEventListener("wheel", e => { e.preventDefault(); const r = s.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  s.addEventListener("pointerdown", e => { arr = { x: e.clientX, y: e.clientY, vx: vb.x, vy: vb.y }; mov = 0; });
  s.addEventListener("pointermove", e => { if (!arr) return; const dx = e.clientX - arr.x, dy = e.clientY - arr.y; mov = Math.max(mov, Math.abs(dx) + Math.abs(dy)); if (mov > 4) { vb.x = arr.vx + dx; vb.y = arr.vy + dy; aplica(); } });
  window.addEventListener("pointerup", e => { if (arr && mov <= 4) { const c = e.target.closest && e.target.closest(".cartao"); if (c) irPara(+c.dataset.i); } arr = null; });
  $("#zmais").onclick = () => zoom(1.25); $("#zmenos").onclick = () => zoom(1 / 1.25);
  $("#ajustar").onclick = () => { ajusta(); aplica(); };
  $("#eu").onclick = () => irPara(EU);
  $("#gAsc").onchange = $("#gDesc").onchange = () => desenhar(true);
})();

/* ---------- pessoas ---------- */
function cartaoPessoa(p) {
  const f = foto(p), d = el("div", { class: "pc", "data-p": p.i });
  d.innerHTML = (f ? `<img class="av" src="${urlF(f)}" alt="" loading="lazy" decoding="async">` : `<div class="av ${classe(p)}">${inicial(p)}</div>`) + `<div class="tx"><b>${esc(nome(p))}</b><span>${esc(anos(p))}${!oculto(p) && p.b && p.b.l ? " · " + esc(p.b.l.split(/[-,]/)[0].trim()) : ""}</span></div>`;
  d.onclick = () => ficha(p.i); return d;
}
function listaPessoas() {
  const q = $("#filtro").value.toLowerCase().trim(), so = $("#soFotos").checked, o = $("#ordem").value;
  let l = P.filter(p => (!q || (nome(p) + " " + (oculto(p) ? "" : (p.b?.l || "") + (p.d?.l || ""))).toLowerCase().includes(q)) && (!so || foto(p)));
  const sn = p => p.n ? 0 : 1;  // pessoas sem nome ficam no fim
  l.sort((a, b) => sn(a) - sn(b) || (o === "b" ? (ano(a.b) || 9999) - (ano(b.b) || 9999) : nome(a).localeCompare(nome(b), "pt")));
  const c = $("#lista"); c.innerHTML = ""; l.slice(0, 600).forEach(p => c.appendChild(cartaoPessoa(p)));
  if (l.length > 600) c.appendChild(el("div", {}, `… e mais ${l.length - 600}. Afina a pesquisa.`));
}
["#filtro", "#soFotos", "#ordem"].forEach(s => $(s).addEventListener("input", listaPessoas));

/* ---------- mapa ---------- */
let mapa = null, camada = null;
function desenharMapa() {
  if (typeof L === "undefined") { $("#mapa").innerHTML = `<div class="conteudo">O mapa precisa de ligação à internet (Leaflet e mosaicos OpenStreetMap).</div>`; return; }
  if (!mapa) { mapa = L.map("mapa").setView([38.9, -13], 5); L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap" }).addTo(mapa); }
  if (camada) camada.remove(); camada = L.layerGroup().addTo(mapa);
  const pts = {};
  P.forEach(p => { if (oculto(p)) return;
    const add = (e, rot) => { if (e && e.c) { const k = e.c.join(","); (pts[k] = pts[k] || { c: e.c, l: e.l, g: [] }).g.push([p, rot]); } };
    add(p.b, "nasceu"); add(p.d, "morreu"); p.ev.forEach(e => add(e, (TIPO[e.t] || "evento").toLowerCase())); });
  const est = {};
  P.forEach(p => { const e = locEst(p.i); if (e) { const k = e.c.join(","); (est[k] = est[k] || { c: e.c, l: e.l, g: [] }).g.push(p); } });
  Object.values(est).forEach(o => {
    const m = L.circleMarker(o.c, { radius: Math.min(22, 5 + Math.sqrt(o.g.length) * 3), color: "#b4527b", weight: 2, dashArray: "4 4", fillColor: "#b4527b", fillOpacity: .08 }).addTo(camada);
    m.bindPopup(`<b>${esc(o.l)}</b> · nascimentos estimados (${o.g.length})<br><small>Local provável: os irmãos nasceram aqui. Não é facto de fonte.</small><br>` + o.g.slice(0, 14).map(p => `<span class="lk" data-p="${p.i}">${esc(nome(p))}</span>`).join("<br>"));
  });
  Object.values(pts).forEach(o => {
    const m = L.circleMarker(o.c, { radius: Math.min(26, 6 + Math.sqrt(o.g.length) * 3), color: "#1d5576", weight: 2, fillColor: "#b4527b", fillOpacity: .6 }).addTo(camada);
    m.bindPopup(`<b>${esc(o.l)}</b> (${o.g.length})<br>` + o.g.slice(0, 14).map(([p, r]) => `<span class="lk" data-p="${p.i}">${esc(nome(p))}</span> <small>${r}</small>`).join("<br>") + (o.g.length > 14 ? "<br>…" : ""));
  });
  setTimeout(() => mapa.invalidateSize(), 50);
}

/* ---------- cronologia ---------- */
function cronologia() {
  const ev = [];
  P.forEach(p => { if (oculto(p)) return;
    if (p.b && p.b.y) ev.push([p.b.y, "nasc", "★", `${lk(p.i)} nasceu${p.b.l ? " em " + esc(p.b.l) : ""}`]);
    if (p.d && p.d.y) ev.push([p.d.y, "mort", "†", `${lk(p.i)} morreu${p.d.l ? " em " + esc(p.d.l) : ""}`]);
    p.ev.filter(e => e.y).forEach(e => ev.push([e.y, "", "·", `${esc(TIPO[e.t] || e.t)}: ${lk(p.i)}${e.l ? ", " + esc(e.l) : ""}${e.x ? " (" + esc(e.x) + ")" : ""}`])); });
  DATA.unioes.forEach(u => { if (u.m && u.m.y && !oculto(P[u.a]) && !oculto(P[u.b])) ev.push([u.m.y, "cas", "⚭", `${lk(u.a)} e ${lk(u.b)} casaram${u.m.l ? " em " + esc(u.m.l) : ""}`]); });
  ev.sort((a, b) => b[0] - a[0]);
  let h = `<h2>Cronologia da família <small>do mais recente para o mais antigo</small></h2><div class="tl">`, ult = null;
  ev.forEach(([y, cl, s, t]) => { if (y !== ult) { if (ult !== null) h += `</div>`; h += `<div class="ano">${y}</div><div class="evs">`; ult = y; } h += `<div class="e ${cl}" data-s="${s}"><span>${t}</span></div>`; });
  $("#tempo").innerHTML = h + "</div></div>";
}

/* ---------- estatísticas ---------- */
function barras(titulo, pares, max) { const m = Math.max(...pares.map(x => x[1]), 1); return `<div class="cx"><h2>${titulo}</h2>` + pares.slice(0, max || 12).map(([k, v]) => `<div class="barrai"><b title="${esc(k)}">${esc(k)}</b><div style="width:${Math.max(4, v / m * 60)}%"></div><span>${v}</span></div>`).join("") + "</div>"; }
function colunas(titulo, pares) { const m = Math.max(...pares.map(x => x[1]), 1); return `<div class="cx"><h2>${titulo}</h2><div class="colunas">` + pares.map(([k, v]) => `<div class="col" title="${esc(k)}: ${v}"><span>${v}</span><i style="height:${Math.max(2, v / m * 78)}%"></i><span>${esc(k.replace(/s$/, ""))}</span></div>`).join("") + "</div></div>"; }
function estatisticas() {
  const cont = (arr) => { const c = {}; arr.forEach(x => x && (c[x] = (c[x] || 0) + 1)); return Object.entries(c).sort((a, b) => b[1] - a[1]); };
  const geracoes = (() => { const memo = {}; const prof = i => memo[i] ?? (memo[i] = (P[i].p.length ? 1 + Math.max(...P[i].p.map(prof)) : 1)); return Math.max(...P.map(p => prof(p.i))); })();
  const dec = cont(P.filter(p => !oculto(p) && p.b && p.b.y).map(p => Math.floor(p.b.y / 10) * 10 + "s")).sort((a, b) => parseInt(a[0]) - parseInt(b[0]));
  const loc = cont(P.filter(p => !oculto(p) && p.b && p.b.l).map(p => p.b.l.split(/[-,]/)[0].trim()));
  const sx = cont(P.map(p => p.s === "M" ? "Homens" : p.s === "F" ? "Mulheres" : "Sem indicação"));
  $("#stats").innerHTML = `<div class="kpis"><div class="kpi"><b>${P.length}</b>pessoas</div><div class="kpi"><b>${P.filter(p => p.f.length).length}</b>com fotografias</div><div class="kpi"><b>${geracoes}</b>gerações (maior linha)</div><div class="kpi"><b>${DATA.unioes.length}</b>casamentos com data ou local</div><div class="kpi"><b>${P.filter(p => p.b && p.b.y).length}</b>com ano de nascimento</div></div>`
    + barras("Apelidos mais frequentes", cont(P.map(apelido)), 14) + barras("Locais de nascimento", loc, 12) + colunas("Nascimentos por década", dec) + barras("Sexo", sx) + estatMais(cont);
}
function estatMais(cont) {
  const V = P.filter(p => !oculto(p)), med = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : 0;
  const prim = p => (p.n || "").split(/\s+/)[0];
  const nomes = cont(V.filter(p => p.s === "M").map(prim)).slice(0, 10), nomesF = cont(V.filter(p => p.s === "F").map(prim)).slice(0, 10);
  const idades = V.filter(p => p.b && p.b.y && p.d && p.d.y && !p.v && p.d.y >= p.b.y && p.d.y - p.b.y <= 110);
  const sec = {}; idades.forEach(p => { const k = "Séc. " + (Math.floor(p.b.y / 100) + 1); (sec[k] = sec[k] || []).push(p.d.y - p.b.y); });
  const idSec = Object.entries(sec).sort().map(([k, a]) => [`${k} (${a.length})`, med(a)]);
  const fil = []; P.forEach(a => a.u.forEach(ub => { if (ub <= a.i) return; const c = a.c.filter(x => P[ub].c.includes(x)).length; if (c) fil.push(c); }));
  const nf = cont(fil.map(c => c >= 8 ? "8 ou mais" : String(c))).sort((x, y) => parseInt(x[0]) - parseInt(y[0]));
  const porGer = { M: [], F: [] }; V.forEach(p => { if (!(p.b && p.b.y)) return; p.p.forEach(q => { const q2 = P[q]; if (q2.b && q2.b.y && p.b.y > q2.b.y && p.b.y - q2.b.y < 60) (q2.s === "F" ? porGer.F : porGer.M).push(p.b.y - q2.b.y); }); });
  const reg = x => (x || "").split(",").pop().trim();
  const lm = cont(V.filter(p => p.d && p.d.l).map(p => reg(p.d.l))), ln = cont(V.filter(p => p.b && p.b.l).map(p => reg(p.b.l)));
  const lmort = cont(V.filter(p => p.d && p.d.l).map(p => p.d.l.split(/[-,]/)[0].trim()));
  return barras("Nomes de homens mais frequentes", nomes, 10) + barras("Nomes de mulheres mais frequentes", nomesF, 10)
    + barras("Idade média ao falecer, por século de nascimento (n)", idSec, 8)
    + barras("Filhos por casal (só casais com filhos registados)", nf, 9) + `<div class="cx"><h2>Entre gerações</h2><div class="dado"><i>Idade do pai ao nascer um filho</i><span>${med(porGer.M)} anos (${porGer.M.length} casos)</span></div><div class="dado"><i>Idade da mãe ao nascer um filho</i><span>${med(porGer.F)} anos (${porGer.F.length} casos)</span></div><div class="dado"><i>Média de filhos por casal</i><span>${med(fil)} (${fil.length} casais com filhos registados)</span></div></div>`
    + barras("Onde morreram (local)", lmort, 12) + barras("Região ou país de morte", lm, 10) + barras("Região ou país de nascimento", ln, 10);
}

/* ---------- neste dia ---------- */
const MES_C = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MES_L = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
function diaMes(s) {
  const m = /^(\d{1,2})\s+(?:de\s+)?([A-Za-zçÇ]+)/.exec(s || ""); if (!m) return null;
  const mi = MES_C.indexOf(m[2].slice(0, 3).toLowerCase()); const d = +m[1];
  return mi < 0 || d < 1 || d > 31 ? null : [mi, d];
}
function eventosDoAno() {
  const L = [], add = (e, i, txt, sim) => { const dm = diaMes(e && e.d); if (dm) L.push({ m: dm[0], d: dm[1], y: e.y || null, i, txt, l: e.l || "", sim }); };
  P.forEach(p => { if (oculto(p)) return;
    add(p.b, p.i, "nasceu", "★"); add(p.d, p.i, "faleceu", "†");
    p.ev.forEach(e => add(e, p.i, ({ CHR: "foi baptizado(a)", BURI: "foi sepultado(a)", EMIG: "emigrou", MARR: "casou" })[e.t] || (TIPO[e.t] || "evento").toLowerCase(), "·")); });
  DATA.unioes.forEach(u => { if (u.m && !oculto(P[u.a]) && !oculto(P[u.b])) add(u.m, u.a, "casou com " + nome(P[u.b]), "⚭"); });
  return L;
}
const DIA = { m: new Date().getMonth(), d: new Date().getDate() };
function nesteDia() {
  const L = eventosDoAno(), hoje = new Date(), ano0 = hoje.getFullYear();
  const mostra = (m, d) => L.filter(x => x.m === m && x.d === d).sort((a, b) => (a.y || 9999) - (b.y || 9999));
  const linhaEv = x => `<div class="e" data-s="${x.sim}"><span>${x.y ? `<b>${x.y}</b> · ` : ""}${lk(x.i)} ${esc(x.txt)}${x.l ? " em " + esc(x.l) : ""}${x.y ? ` <small>(há ${ano0 - x.y} anos)</small>` : ""}</span></div>`;
  const hojeEv = mostra(DIA.m, DIA.d);
  let h = `<h2>Neste dia <small>quem nasceu, casou ou faleceu a cada data</small></h2><div class="cx"><div class="barra"><select id="diaM" aria-label="Mês">${MES_L.map((n, k) => `<option value="${k}"${k === DIA.m ? " selected" : ""}>${n}</option>`).join("")}</select><select id="diaD" aria-label="Dia">${Array.from({ length: 31 }, (_, k) => `<option${k + 1 === DIA.d ? " selected" : ""}>${k + 1}</option>`).join("")}</select><button id="diaHoje">Hoje</button></div>`
    + `<h2>${DIA.d} de ${MES_L[DIA.m]}</h2>` + (hojeEv.length ? `<div class="evs">${hojeEv.map(linhaEv).join("")}</div>` : `<p>Sem registos de datas completas para este dia.</p>`) + `</div>`;
  const prox = []; for (let k = 1; k <= 30; k++) { const t = new Date(ano0, hoje.getMonth(), hoje.getDate() + k); mostra(t.getMonth(), t.getDate()).forEach(x => prox.push([k, t, x])); }
  h += `<div class="cx"><h2>Nos próximos 30 dias</h2>` + (prox.length ? `<div class="evs">${prox.map(([k, t, x]) => `<div class="e" data-s="${x.sim}"><span><b>${t.getDate()} ${MES_C[t.getMonth()]}</b> · ${lk(x.i)} ${esc(x.txt)}${x.y ? ` <small>(${x.y})</small>` : ""}</span></div>`).join("")}</div>` : "<p>Nenhuma data completa nos próximos 30 dias.</p>") + `</div>`
    + `<div class="cx"><h2>Datas conhecidas por mês</h2><p>${MES_L.map((n, k) => `${n}: <b>${L.filter(x => x.m === k).length}</b>`).join(" · ")}. Só entram datas com dia e mês.</p></div>`;
  $("#dia").innerHTML = h;
  $("#diaM").onchange = e => { DIA.m = +e.target.value; nesteDia(); };
  $("#diaD").onchange = e => { DIA.d = +e.target.value; nesteDia(); };
  $("#diaHoje").onclick = () => { DIA.m = hoje.getMonth(); DIA.d = hoje.getDate(); nesteDia(); };
}

/* ---------- fontes e lacunas ---------- */
function notas() {
  const semPais = P.filter(p => !p.p.length && p.c.length && !oculto(p)).sort((a, b) => (ano(a.b) || 9999) - (ano(b.b) || 9999));
  const semData = P.filter(p => !(p.b && p.b.y) && !oculto(p)).length;
  $("#notas").innerHTML = painelDuvidas() + `<div class="cx"><h2>Fontes usadas</h2><div class="dado"><i>MyHeritage</i><span>Árvores «Quental» (433 pessoas) e «VirginioPacheco» (250), exportadas em GEDCOM; fotografias do site de família.</span></div><div class="dado"><i>Livro de família</i><span>Relatório de 2018 (Luis Alberto Pacheco Quental), usado para confrontar dados.</span></div><div class="dado"><i>Folha «Família Quental»</i><span>Manuscrito de c. 1998–99 com filhos, netos e idades.</span></div><div class="dado"><i>Arvore genealogica.xls</i><span>Lado materno (Oliveira Ferreira, Carreira e Silva) e profissões.</span></div><div class="dado"><i>Avós Hermano e Ilda</i><span>Legendas da apresentação de 2011 (Foz do Arelho, Bela Vista).</span></div><div class="dado"><i>PDFs da família</i><span>Ementa do casamento (1966), discurso de 2016, Anuário da Universidade do Porto 1958-59, Récita do Liceu, artigo do Hawaii Tribune-Herald (2019).</span></div><div class="dado"><i>Notas de família</i><span>Emails de familiares (2018–2023) e quadro dos descendentes de Agostinho e Isabel (2023).</span></div><div class="dado"><i>Geneanet e Geneall</i><span>Árvores de membros (eliseumanuel, tavaressilva) e fichas, lidas em Dezembro de 2026.</span></div><div class="dado"><i>Índice de passaportes</i><span>Ponta Garça–Havai 1879–1883 (R. DeMello).</span></div><div class="dado"><i>Imprensa e arquivos</i><span>Diário do Governo, Câmara de Vila Franca do Campo, Arquivo Histórico da Presidência da República.</span></div></div></div>`
    + `<div class="cx"><h2>Divergências entre fontes</h2>` + (DATA.divergencias.length ? DATA.divergencias.map(d => `<div class="nota"><b>${esc(d.nome)}</b> — ${esc(d.campo)}: ${d.valores.map(esc).join(" ≠ ")} <small>(${esc(d.fonte)})</small>${d.decidido ? `<br><small>Decidido: ${esc(d.decidido)}</small>` : ""}</div>`).join("") : "Nenhuma.") + `</div>`
    + `<div class="cx"><h2>Pistas por confirmar</h2><p>Níveis: P registo paroquial ou civil visto; S obra com fonte citada; T árvore de membro ou memória familiar.</p>` + (DATA.pistas || []).map(x => `<div class="nota"><b>${esc(x.alvo)}</b> <small>[${esc(x.nivel)} · ${esc(x.estado)}]</small><br>${esc(x.facto)}${/^https?:/.test(x.url) ? ` <small><a href="${esc(x.url)}" target="_blank" rel="noopener">fonte</a></small>` : ""}</div>`).join("") + `</div>`
    + (() => { const asc = ascend(EU); const L = [...asc.keys()].filter(i => !oculto(P[i])).map(i => ({ i, g: asc.get(i), ...lacunasDe(i) })).filter(x => x.falta.length).sort((a, b) => a.pct - b.pct || a.g - b.g).slice(0, 40);
      return `<div class="cx"><h2>Antepassados com ficha mais incompleta</h2><p>Ordenados pelo que falta (nome, nascimento, pais, morte, profissão, foto). Os mais úteis para quem tiver registos ou memórias.</p><div class="grelha">` + L.map(x => `<div class="pc" data-p="${x.i}"><div class="av ${classe(P[x.i])}" style="aspect-ratio:3/1">${inicial(P[x.i])}</div><div class="tx"><b>${esc(nome(P[x.i]))}</b><span>${x.pct}% · falta ${esc(x.falta.slice(0, 3).join(", "))}</span></div></div>`).join("") + `</div></div>`; })()
    + `<div class="cx"><h2>Ramos por completar</h2><p>${semData} pessoas sem ano de nascimento. Antepassados sem pais registados (pontos de partida para pesquisa):</p><div class="grelha">` + semPais.slice(0, 60).map(p => `<div class="pc" data-p="${p.i}"><div class="av ${classe(p)}" style="aspect-ratio:3/1">${inicial(p)}</div><div class="tx"><b>${esc(nome(p))}</b><span>${esc(anos(p)) || "sem datas"}</span></div></div>`).join("") + `</div></div>`;
  $("#notas").querySelectorAll(".pc").forEach(d => d.onclick = () => ficha(+d.dataset.p));
}

/* ---------- biblioteca ---------- */
function biblioteca() {
  const L = DATA.biblioteca || [];
  $("#biblioteca").innerHTML = `<div class="cx"><h2>Biblioteca</h2><p>Documentos da família guardados neste site.</p></div>` + L.map((b, n) => `<div class="cx doc"><h2>${esc(b.t)}</h2><p>${esc(b.d)}</p><small>${b.x.toUpperCase()} · ${b.k} MB</small><div style="margin-top:10px"><button class="btn" data-n="${n}">Abrir</button></div></div>`).join("");
  $("#biblioteca").querySelectorAll("button[data-n]").forEach(bt => bt.onclick = async () => {
    const b = L[+bt.dataset.n]; let url;
    bt.textContent = "A abrir…";
    try {
      const MIME = { pdf: "application/pdf" }, partes = [];
      for (const f of b.f) {
        const r = new Uint8Array(await (await fetch("biblioteca/" + f)).arrayBuffer());
        partes.push(window.CHAVE ? await crypto.subtle.decrypt({ name: "AES-GCM", iv: r.slice(0, 12) }, window.CHAVE, r.slice(12)) : r);
      }
      url = URL.createObjectURL(new Blob(partes, { type: MIME[b.x] || "application/octet-stream" }));
    } catch (e) { bt.textContent = "Erro ao abrir"; return; }
    bt.textContent = "Abrir";
    if (b.x === "pdf") {
      const v = document.createElement("div"); v.className = "leitor";
      v.innerHTML = `<div class="barra"><b>${esc(b.t)}</b><a class="btn" href="${url}" download="${esc(b.t)}.pdf">Descarregar</a><button class="btn">Fechar</button></div><iframe src="${url}"></iframe>`;
      v.querySelector("button").onclick = () => v.remove(); document.body.appendChild(v);
    } else { const a = document.createElement("a"); a.href = url; a.download = b.t + "." + b.x; a.click(); }
  });
}

/* ---------- O Tronco: um corte em ferradura; o centro é o passado, cada anel uma década, cada traço uma vida ---------- */
const TR = { sel: null, foco: null, D: 3, lado: "ambos", ns: [], geo: null }, TR_HOJE = 2026;
const TR_MARCOS = [[1834, "Liberalismo"], [1910, "República"], [1974, "25 de Abril"]];
const TR_ATE = ["", "Até aos pais", "Até aos avós", "Até aos bisavós", "Até aos trisavós", "Até aos tetravós", "Até aos pentavós", "Até aos 7.os avós", "Até aos 8.os avós", "Até aos 9.os avós"];

/* ano de nascimento para desenhar: o registado, a estimativa da ficha ou, na falta delas, geração a geração */
let TR_ANOS = null;
function trAnos() {
  if (TR_ANOS) return TR_ANOS;
  const a = P.map((p, i) => { if (ano(p.b)) return [ano(p.b), false]; const e = estNasc(i); return e ? [e[0], true] : ano(p.d) ? [ano(p.d) - 60, true] : null; });
  for (let mudou = true; mudou;) {
    mudou = false;
    P.forEach((p, i) => {
      if (a[i]) return;
      const de = (l, dif) => { const v = l.filter(x => a[x]).map(x => a[x][0] + dif); return v.length ? Math.round(v.reduce((x, y) => x + y) / v.length) : 0; };
      const y = de(p.p, 30) || de(p.c, -28) || de(p.u, 0) || de([...new Set(p.p.flatMap(x => P[x].c))].filter(x => x !== i), 0);
      if (y) { a[i] = [Math.min(y, ano(p.d) ? ano(p.d) - 1 : TR_HOJE), true]; mudou = true; }
    });
  }
  return TR_ANOS = a;
}
/* pessoas do corte, pela ordem em que dão a volta: ramo do pai, a própria (com irmãos, cônjuge e filhos), ramo da mãe */
function trPessoas(f) {
  const out = [], visto = new Set();
  let fundo = 0; // gerações que existem acima da pessoa em foco
  const junta = (i, lado, g) => {
    if (i == null || !P[i] || visto.has(i) || oculto(P[i])) return;
    const t = trAnos()[i]; if (!t) return;
    visto.add(i);
    const p = P[i], [b, bEst] = t, d = ano(p.d), vivo = !d && p.v && b > TR_HOJE - 105;
    out.push({ i, lado, g, p, b, bEst, vivo, dEst: !d && !vivo, e: d || (vivo ? TR_HOJE : Math.min(TR_HOJE, b + 60)) });
  };
  const sobe = (i, lado, g) => {
    if (g > 9) return;
    const pai = P[i].p.find(q => P[q].s !== "F"), mae = P[i].p.find(q => P[q].s === "F");
    fundo = Math.max(fundo, g);
    const mostra = g <= TR.D && (g === 0 || TR.lado === "ambos" || TR.lado === lado);
    if (pai != null) sobe(pai, lado || "p", g + 1);
    if (i === f) {
      [...new Set(P[f].p.flatMap(x => P[x].c))].filter(x => x !== f).forEach(x => junta(x, "eu", 0));
      junta(f, "eu", 0);
      P[f].u.forEach(x => junta(x, "eu", 0)); P[f].c.forEach(x => junta(x, "eu", -1));
    } else if (mostra) junta(i, lado, g);
    if (mae != null) sobe(mae, lado || "m", g + 1);
  };
  sobe(f, "", 0);
  out.fundo = fundo;
  return out;
}
/* nomes iguais no mesmo corte: juntar o segundo nome e, se preciso, o ano */
function trRotulos(ns) {
  const chave = t => t.normalize("NFD").replace(/\p{M}/gu, "");
  const conta = () => ns.reduce((m, n) => m.set(chave(n.rot), (m.get(chave(n.rot)) || 0) + 1), new Map());
  ns.forEach(n => n.rot = curto(n.p));
  let c = conta();
  ns.forEach(n => { const w = nome(n.p).split(/\s+/).filter(t => !/^(de|da|do|dos|das|e)$/i.test(t)); if (c.get(chave(n.rot)) > 1 && w.length > 2) n.rot = `${w[0]} ${w[1]} ${w[w.length - 1]}`; });
  c = conta();
  ns.forEach(n => { if (c.get(chave(n.rot)) > 1) n.rot += ` (${n.bEst ? "c. " : ""}${n.b})`; });
}
const TR_REGUA = document.createElement("canvas").getContext("2d");
function trLargura(t, forte) { TR_REGUA.font = `${forte ? 700 : 400} ${TR.geo.fs}px ${getComputedStyle(document.body).fontFamily}`; return TR_REGUA.measureText(t).width; }
/* cadeia de pais e filhos entre duas pessoas do corte */
function trCadeia(de, ate, por) {
  const antes = new Map([[de, null]]), fila = [de];
  while (fila.length) {
    const i = fila.shift(); if (i === ate) break;
    for (const j of [...P[i].p, ...P[i].c]) if (por.has(j) && !antes.has(j)) { antes.set(j, i); fila.push(j); }
  }
  const c = []; if (antes.has(ate)) for (let i = ate; i != null; i = antes.get(i)) c.push(i);
  return c;
}
function trDesenha() {
  const svg = $("#troncoSvg"), rolo = $("#troncoRolo"), W = rolo.clientWidth, H = rolo.clientHeight;
  if (!W || !H) return;
  const f = state.foco ?? EU;
  if (TR.foco !== f) { TR.foco = f; TR.sel = f; TR.lado = "ambos"; }
  const ns = TR.ns = trPessoas(f), por = new Map(ns.map(n => [n.i, n]));
  trRotulos(ns);
  const R = Math.max(60, Math.min(W / 2 - 8, (H - 34) / 1.5)), cx = W / 2, cy = R + 8 + Math.max(0, (H - 34 - 1.5 * R) / 2), R0 = R * .17;
  const meia = 2 * Math.PI / 3, cima = -Math.PI / 2;
  TR.geo = { cx, cy, R, R0, fs: W < 600 ? 12.5 : 14 };
  const T0 = Math.floor(Math.min(TR_HOJE - 100, ...ns.map(n => n.b)) / 10) * 10 - 10;
  const t = a => a < 1800 ? 1800 - (1800 - a) * .35 : a; // antes de 1800 os anéis ficam mais juntos
  const r = a => R0 + (t(Math.min(a, TR_HOJE)) - t(T0)) / (TR_HOJE - t(T0)) * (R - R0);
  const pt = (ang, raio) => [+(cx + raio * Math.cos(ang)).toFixed(1), +(cy + raio * Math.sin(ang)).toFixed(1)];
  const arco = (raio, a1, a2) => `M${pt(a1, raio)} A${raio.toFixed(1)},${raio.toFixed(1)} 0 ${Math.abs(a2 - a1) > Math.PI ? 1 : 0} ${a2 > a1 ? 1 : 0} ${pt(a2, raio)}`;

  // ângulos: com os dois lados, a pessoa em foco e os seus ficam no topo
  const eu = ns.filter(n => n.lado === "eu"), pp = ns.filter(n => n.lado === "p"), mm = ns.filter(n => n.lado === "m");
  const espalha = (l, a, b) => l.forEach((n, k) => { n.ang = a + (b - a) * (k + .5) / l.length; n.vao = (b - a) / l.length; });
  if (pp.length && mm.length) {
    const larg = Math.min(meia * .5, eu.length * 2 * meia / ns.length);
    espalha(pp, cima - meia, cima - larg / 2); espalha(eu, cima - larg / 2, cima + larg / 2); espalha(mm, cima + larg / 2, cima + meia);
  } else espalha(ns, cima - meia, cima + meia);

  const s = por.get(TR.sel) || por.get(f) || [...ns].sort((a, b) => b.b - a.b)[0];
  if (s) TR.sel = s.i;
  const junto = s ? ns.filter(n => n !== s && n.b <= s.e && n.e >= s.b) : [];
  const perto = new Set(s ? [s.i, ...P[s.i].p, ...P[s.i].c] : []);
  const cadeia = s && por.has(f) ? trCadeia(s.i, f, por) : [];

  // fundo: casca, anéis, anos (à direita da abertura) e acontecimentos (à esquerda)
  const a1 = cima - meia, a2 = cima + meia;
  let h = `<path d="M${cx},${cy} L${pt(a1, R + 4)} A${R + 4},${R + 4} 0 1 1 ${pt(a2, R + 4)} Z" class="lenho"/><path d="${arco(R + 4, a1, a2)}" class="casca"/>`;
  for (let a = T0 + 10; a < TR_HOJE; a += 10) if (r(a) - R0 > 3) h += `<path d="${arco(r(a), a1, a2)}" class="anel${a % 50 ? "" : " forte"}"/>`;
  let ultimo = -99;
  [1800, 1850, 1900, 1950, 2000].filter(a => a > T0).forEach(a => { if (r(a) - ultimo < 24) return; ultimo = r(a); const [x, y] = pt(a2, r(a)); h += `<text x="${x}" y="${y + 17}" class="anoanel" text-anchor="middle">${a}</text>`; });
  let yAnt = -99;
  TR_MARCOS.filter(m => m[0] > T0).reverse().forEach(([a, nm]) => {
    const [x, y] = pt(a1, r(a)); h += `<path d="${arco(r(a), a1, a2)}" class="marco"/>`;
    if (Math.abs(y + 17 - yAnt) >= 15) { yAnt = y + 17; h += `<text x="${x}" y="${y + 17}" class="marcoT" text-anchor="middle">${nm}</text>`; }
  });
  // quem viveu ao mesmo tempo que a pessoa escolhida
  if (s) { const r1 = r(s.b), r2 = Math.max(r(s.e), r1 + 2); h += `<path d="${arco((r1 + r2) / 2, a1, a2)}" class="tempo" style="stroke-width:${(r2 - r1).toFixed(1)}"/>`; }
  // filiação: pais e filhos da pessoa escolhida e o caminho até à pessoa em foco
  const liga = new Set();
  const une = (filho, pai) => {
    const c = por.get(filho), p = por.get(pai), k = filho + "-" + pai; if (!c || !p || liga.has(k)) return; liga.add(k);
    const raio = r(c.b); h += `<path d="${arco(raio, c.ang, p.ang)} L${pt(p.ang, Math.min(raio, r(p.e)))}" class="filiacao"/>`;
  };
  if (s) { P[s.i].p.forEach(q => une(s.i, q)); P[s.i].c.forEach(c => une(c, s.i)); }
  cadeia.forEach((i, k) => { const j = cadeia[k + 1]; if (j != null) P[i].p.includes(j) ? une(i, j) : une(j, i); });

  const fs = TR.geo.fs;
  ns.forEach(n => {
    const r1 = r(n.b), r2 = Math.max(r(n.e), r1 + 3), [x1, y1] = pt(n.ang, r1), [x2, y2] = pt(n.ang, r2);
    const esp = Math.max(3, Math.min(11, n.vao * (r1 + r2) / 2 * .4));
    const sel = n === s, cam = cadeia.includes(n.i);
    const cls = `vida ${n.lado}${sel ? " sel" : ""}${cam || perto.has(n.i) ? " liga" : ""}${n.i === f ? " foco" : ""}${n.bEst || n.dEst ? " incerta" : ""}${!sel && !junto.includes(n) && !cam && !perto.has(n.i) ? " fora" : ""}`;
    h += `<g class="${cls}" data-t="${n.i}"><path d="M${x1},${y1} L${x2},${y2}" class="traco" style="stroke-width:${esp.toFixed(1)}"/>`;
    if (n.i === f) h += `<circle cx="${x2}" cy="${y2}" r="${(esp * .9).toFixed(1)}" class="eufoco"/>`;
    // o nome vai na parte vazia do gomo: por fora do traço nas pessoas antigas, por dentro nas recentes
    const fora = R - 4 - (r2 + 7), dentro = r1 - 6 - R0, porFora = fora >= dentro, cabe = porFora ? fora : dentro;
    const forte = sel || n.i === f, w = nome(n.p).split(/\s+/).filter(x => !/^(de|da|do|dos|das|e)$/i.test(x));
    const formas = [...(W < 600 && n.lado === "eu" && n !== s && n.i !== f ? [w.slice(0, /^(maria|jo[aã]o|lu[ií]s|ana|jos[eé])$/i.test(w[0]) && w.length > 2 ? 2 : 1).join(" ")] : []), n.rot, w.length > 1 ? `${w[0]} ${w[w.length - 1]}` : w[0], w[0]];
    let txt = formas.find(x => trLargura(x, forte) <= cabe);
    const estreito = n.vao * (porFora ? r2 + 12 : Math.max(R0, r1 - 40)) < fs * .95;
    const esconde = (estreito || !txt) && !sel && !perto.has(n.i) && n.i !== f;
    if (!esconde) {
      txt = txt || w[0];
      const g = n.ang * 180 / Math.PI, virar = Math.cos(n.ang) < -1e-6, [tx, ty] = pt(n.ang, porFora ? r2 + 7 : r1 - 6);
      const fim = porFora === virar;
      h += `<text x="${tx}" y="${ty}" dy="0.35em" text-anchor="${fim ? "end" : "start"}" transform="rotate(${(virar ? g + 180 : g).toFixed(1)} ${tx} ${ty})" style="font-size:${fs}px">${esc(txt)}</text>`;
    }
    h += `</g>`;
  });
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("width", W); svg.setAttribute("height", H);
  svg.innerHTML = h;
  trPainel(f, s, junto, ns);
}
function trPainel(f, s, junto, ns) {
  const fundo = ns.fundo, D = Math.min(TR.D, Math.max(1, fundo));
  $("#troncoFoco").textContent = "Tronco de " + (ns.find(n => n.i === f)?.rot || curto(P[f]));
  $("#trAte").textContent = fundo ? TR_ATE[D] : "Sem pais conhecidos";
  $("#trMenos").disabled = D <= 1; $("#trMais").disabled = D >= fundo;
  document.querySelectorAll("#trLado button").forEach(b => b.classList.toggle("on", b.dataset.l === TR.lado));
  const painel = $("#troncoPainel");
  if (!s) { painel.innerHTML = "<p>Sem datas suficientes para desenhar este corte.</p>"; return; }
  const chip = n => `<button class="chip ${n.lado}" data-t="${n.i}">${esc(n.rot)}</button>`;
  const rel = s.i === f ? "Pessoa no centro deste tronco" : relacao(s.i, f);
  const nomesG = g => g < 0 ? "Filhos" : g === 0 ? "A mesma geração" : (GEN_A[g] || `${g}.os avós`);
  const geracoes = [...new Set(ns.map(n => n.g))].sort((a, b) => a - b);
  const aberto = $("#trQuem")?.open;
  painel.innerHTML =
    `<div class="passa"><button data-passo="-1" aria-label="Pessoa anterior">‹</button><h2>${esc(nome(s.p))}</h2><button data-passo="1" aria-label="Pessoa seguinte">›</button></div>` +
    (rel ? `<p class="rel">${esc(rel[0].toUpperCase() + rel.slice(1))}${s.i === f ? "" : ` de ${esc(ns.find(n => n.i === f)?.rot || curto(P[f]))}`}</p>` : "") +
    `<div class="quando">${s.bEst ? "c. " : ""}${s.b} – ${s.vivo ? "hoje" : s.dEst ? "?" : s.e}${s.p.b && s.p.b.l ? ` · ${esc(s.p.b.l)}` : ""}</div>` +
    `<div class="acoes"><button class="btn" data-ficha="${s.i}">Abrir ficha</button>${s.i !== f ? `<button class="btn" data-seguir="${s.i}">Ver o tronco desta pessoa</button>` : ""}</div>` +
    (s.p.o ? `<p>${esc(s.p.o)}</p>` : "") +
    (ns.some(n => n.i === f) ? "" : `<p class="junto">A pessoa no centro não aparece: pode estar viva e oculta, ou não ter datas que permitam situá-la.</p>`) +
    (junto.length ? `<p class="junto">Viveram ao mesmo tempo:</p><div class="chips">${junto.slice(0, 8).map(chip).join("")}${junto.length > 8 ? `<span class="junto">e mais ${junto.length - 8}</span>` : ""}</div>` : "") +
    `<details id="trQuem"${aberto ? " open" : ""}><summary>Quem está neste corte (${ns.length})</summary>${geracoes.map(g => `<h4>${nomesG(g)}</h4><div class="chips">${ns.filter(n => n.g === g).map(chip).join("")}</div>`).join("")}</details>` +
    `<p class="dica">O centro é o passado, a casca é hoje. Cada traço é uma vida; os traços claros têm datas incertas. Toca num traço para saber quem é.</p>`;
}
function trEscolhe(i) { TR.sel = i; trDesenha(); $("#troncoLado").scrollTop = 0; }
function trPasso(d) {
  const ns = TR.ns, k = ns.findIndex(n => n.i === TR.sel);
  if (ns.length) trEscolhe(ns[(k + d + ns.length) % ns.length].i);
}
function trLiga() {
  if (TR.ligado) return; TR.ligado = true;
  const svg = $("#troncoSvg");
  // o gomo inteiro é a zona de toque
  svg.addEventListener("click", e => {
    const q = svg.getBoundingClientRect(), { cx, cy, R, R0 } = TR.geo, x = e.clientX - q.left - cx, y = e.clientY - q.top - cy, raio = Math.hypot(x, y);
    if (raio < R0 * .5 || raio > R + 16) return;
    let ang = Math.atan2(y, x); if (ang > Math.PI / 2) ang -= 2 * Math.PI;
    let melhor = null; TR.ns.forEach(n => { const d = Math.abs(n.ang - ang); if (d <= n.vao && (!melhor || d < melhor[0])) melhor = [d, n.i]; });
    if (melhor) trEscolhe(melhor[1]);
  });
  svg.addEventListener("keydown", e => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); trPasso(e.key === "ArrowRight" ? 1 : -1); }
    else if (e.key === "Enter") { e.preventDefault(); ficha(TR.sel); }
  });
  $("#troncoPainel").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.t != null) trEscolhe(+b.dataset.t);
    else if (b.dataset.passo) trPasso(+b.dataset.passo);
    else if (b.dataset.ficha != null) ficha(+b.dataset.ficha);
    else if (b.dataset.seguir != null) irPara(+b.dataset.seguir);
  });
  const geracao = d => { TR.D = Math.max(1, Math.min(Math.max(1, TR.ns.fundo), Math.min(TR.D, TR.ns.fundo) + d)); trDesenha(); };
  $("#trMais").onclick = () => geracao(1);
  $("#trMenos").onclick = () => geracao(-1);
  $("#trLado").onclick = e => { const b = e.target.closest("button"); if (b) { TR.lado = b.dataset.l; trDesenha(); } };
  $("#trEu").onclick = () => { TR.D = 3; TR.lado = "ambos"; TR.foco = null; irPara(EU); };
  let antes = "", pedido = 0;
  new ResizeObserver(() => {
    const d = $("#troncoRolo"), medida = d.clientWidth + "x" + d.clientHeight;
    if (medida === antes || !d.clientWidth) return; antes = medida;
    cancelAnimationFrame(pedido); pedido = requestAnimationFrame(trDesenha);
  }).observe($("#troncoRolo"));
  document.fonts.ready.then(() => { if (state.vista === "tronco") trDesenha(); });
}
function tronco() { trLiga(); trDesenha(); }

/* ---------- navegação, pesquisa, tema ---------- */
function mudarVista(v) {
  state.vista = v;
  document.querySelectorAll(".vista").forEach(s => s.classList.toggle("on", s.id === "v-" + v));
  document.querySelectorAll("#abas button").forEach(b => { b.classList.toggle("on", b.dataset.v === v); if (b.dataset.v === v && b.scrollIntoView) b.scrollIntoView({ block: "nearest", inline: "nearest" }); });
  if (v === "tronco") tronco(); else if (v === "arvore") desenhar(true); else if (v === "pessoas") listaPessoas(); else if (v === "mapa") desenharMapa(); else if (v === "tempo") cronologia(); else if (v === "dia") nesteDia(); else if (v === "stats") estatisticas(); else if (v === "biblioteca") biblioteca(); else notas();
}
$("#abas").onclick = e => { const b = e.target.closest("button"); if (b) mudarVista(b.dataset.v); };
$("#rel").onchange = e => { state.rel = e.target.checked; mudarVista(state.vista); if (!$("#ficha").hidden && state.foco != null) ficha(state.foco); };
$("#vivos").onchange = e => { state.vivos = e.target.checked; mudarVista(state.vista); if (!$("#ficha").hidden && state.foco != null) ficha(state.foco); };
$("#tema").onclick = () => { document.body.classList.toggle("escuro"); document.body.classList.toggle("t5", !document.body.classList.contains("escuro")); localStorage.setItem("tema", document.body.classList.contains("escuro") ? "e" : "c"); };
if (localStorage.getItem("tema") === "e") document.body.classList.add("escuro"); else document.body.classList.add("t5");
const sem = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
$("#busca").oninput = e => {
  const q = sem(e.target.value.trim()), u = $("#sugestoes"); if (q.length < 2) { u.hidden = true; return; }
  const r = P.filter(p => sem(nome(p)).includes(q)).slice(0, 12);
  u.innerHTML = r.map(p => `<li data-p="${p.i}">${esc(nome(p))} <small>${esc(anos(p))}</small></li>`).join("") || "<li>Sem resultados</li>"; u.hidden = false;
};
$("#sugestoes").onclick = e => { const li = e.target.closest("li[data-p]"); if (li) { $("#sugestoes").hidden = true; $("#busca").value = ""; mudarVista(state.vista === "tronco" ? "tronco" : "arvore"); irPara(+li.dataset.p); } };
document.addEventListener("click", e => { const pc = e.target.closest(".pc[data-p]"); if (pc && !pc.onclick) ficha(+pc.dataset.p); });

const EU = (P.find(p => /^jo[aã]o de medeiros quental$/i.test(p.n) && p.b && p.b.y === 1900) || P.find(p => /nuno/i.test(p.n)) || P[0]).i;
$("#contagem").textContent = `${P.length} pessoas · ${P.filter(p => p.f.length).length} com fotografias`;
state.foco = EU;
const hash = location.hash.slice(1).split(","), vistas = ["tronco", "arvore", "pessoas", "mapa", "tempo", "dia", "stats", "biblioteca", "notas"];
if (hash.includes("claro")) document.body.classList.remove("escuro");
for (const t of ["t1","t2","t3","t4","t5"]) if (hash.includes(t)) { document.body.classList.remove("escuro","t5"); document.body.classList.add(t); }
if (hash.includes("escuro")) document.body.classList.remove("t5");
if (hash.includes("escuro")) document.body.classList.add("escuro");
if (hash.includes("vivos")) { state.vivos = true; $("#vivos").checked = true; }
if (hash.includes("ficha")) ficha(EU);
mudarVista(vistas.find(v => hash.includes(v)) || "arvore");
