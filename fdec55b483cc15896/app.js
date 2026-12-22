"use strict";
const P = DATA.pessoas;
const $ = (s, r = document) => r.querySelector(s);
const el = (t, a = {}, h = "") => { const e = document.createElement(t); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); e.innerHTML = h; return e; };
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const NS = "http://www.w3.org/2000/svg";
const sv = (t, a = {}) => { const e = document.createElementNS(NS, t); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
const state = { foco: null, vivos: false, vista: "arvore" };

const nome = p => p.n || "(sem nome)";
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
const foto = p => (!oculto(p) && p.f.length) ? p.f[0][0] : null;
const apelido = p => { const t = (p.n || "").split(/\s+/).filter(w => w.length > 2 && !/^(de|da|do|dos|das|e)$/i.test(w)); return t.length ? t[t.length - 1] : ""; };

/* ---------- ficha ---------- */
function lk(i) { return `<span class="lk" data-p="${i}">${esc(nome(P[i]))}</span>`; }
function linha(rot, v) { return v ? `<div class="dado"><i>${rot}</i><span>${v}</span></div>` : ""; }
function evtxt(e) { return e ? [e.d, e.l].filter(Boolean).map(esc).join(" · ") : ""; }
const TIPO = { RESI: "Residência", CHR: "Baptismo", OCCU: "Ocupação", BURI: "Sepultura", EVEN: "Evento", EDUC: "Educação", RELI: "Religião" };
function ficha(i) {
  const p = P[i], a = $("#ficha"), oc = oculto(p);
  let h = `<button class="fechar" title="Fechar">×</button>`;
  const f = foto(p);
  h += f ? `<img class="retrato" src="fotos/${f}" alt="">` : `<div class="av ${classe(p)}" style="width:88px;height:88px;font-size:38px">${inicial(p)}</div>`;
  h += `<h2>${esc(nome(p))}</h2><div style="color:var(--suave)">${anos(p) || (oc ? "Pessoa possivelmente viva" : "")}</div>`;
  if (oc) h += `<div class="nota">Datas, locais e fotos de pessoas que podem estar vivas estão ocultos. Activa «Mostrar vivos» no topo para os veres.</div>`;
  else {
    h += `<h3>Vida</h3>` + linha("Nascimento", evtxt(p.b)) + linha("Morte", evtxt(p.d)) + linha("Profissão", esc(p.o));
    const ev = p.ev.filter(e => e.d || e.l || e.x);
    ev.forEach(e => h += linha(TIPO[e.t] || e.t, [e.d, e.l, e.x].filter(Boolean).map(esc).join(" · ")));
  }
  const g = (rot, arr) => arr.length ? `<h3>${rot}</h3>` + arr.map(x => `<div>${lk(x)} <small>${anos(P[x])}</small></div>`).join("") : "";
  h += g("Pais", p.p) + g("Cônjuges", p.u);
  p.u.forEach(u => { const un = DATA.unioes.find(x => (x.a === i && x.b === u) || (x.b === i && x.a === u)); if (un && un.m && !oc) h += linha("Casamento", evtxt(un.m) + " com " + lk(u)); });
  h += g("Filhos", p.c.slice().sort((x, y) => (ano(P[x].b) || 9999) - (ano(P[y].b) || 9999)));
  const irm = [...new Set(p.p.flatMap(x => P[x].c))].filter(x => x !== i);
  h += g("Irmãos", irm.sort((x, y) => (ano(P[x].b) || 9999) - (ano(P[y].b) || 9999)));
  if (!oc) {
    if (p.nt.length) h += `<h3>Notas</h3>` + p.nt.map(t => `<div class="nota">${esc(t)}</div>`).join("");
    if (p.f.length > (f ? 0 : 0)) h += `<h3>Fotografias</h3><div class="galeria">` + p.f.map(x => `<img src="fotos/${x[0]}" title="${esc(x[1])}" alt="${esc(x[1])}" data-g="${x[0]}">`).join("") + `</div>`;
  }
  if (p.t) h += `<div class="nota">Nível T: só consta numa árvore de membro do Geneanet, sem fontes primárias. Tratar como pista, não como facto.</div>`;
  h += `<h3>Fontes</h3>` + p.src.map(s => `<span class="tag">${esc({ quental: "Árvore Quental (MyHeritage)", virginio: "Árvore VirginioPacheco (MyHeritage)" }[s] || s)}</span>`).join("");
  h += `<div style="margin-top:18px"><button class="verarv" data-p="${i}" style="padding:6px 14px;border-radius:20px;border:1px solid var(--linha);background:none;color:var(--acento);font:inherit;cursor:pointer">Ver na árvore</button></div>`;
  a.innerHTML = h; a.hidden = false; $("main").classList.add("comficha");
}
document.addEventListener("click", e => {
  const l = e.target.closest(".lk"); if (l) { irPara(+l.dataset.p); return; }
  if (e.target.closest(".fechar")) { $("#ficha").hidden = true; $("main").classList.remove("comficha"); if (state.vista === "arvore") { ajusta(); aplica(); } }
  const v = e.target.closest(".verarv"); if (v) { mudarVista("arvore"); irPara(+v.dataset.p); }
  const g = e.target.closest("[data-g]"); if (g) window.open("fotos/" + g.dataset.g, "_blank");
  if (!e.target.closest(".ferr")) $("#sugestoes").hidden = true;
});
function irPara(i) { state.foco = i; ficha(i); if (state.vista === "arvore") desenhar(true); }

/* ---------- árvore ---------- */
const W = 188, H = 54, COL = 246, ROW = 66;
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
  lig.forEach(([a, b, t]) => {
    // a = nó "origem" (ancestral/pai) conforme t
    let x1, y1, x2, y2;
    if (t === "a") { x1 = b.x; y1 = b.y + H / 2; x2 = a.x + W; y2 = a.y + H / 2; } else { x1 = a.x + W; y1 = a.y + H / 2; x2 = b.x; y2 = b.y + H / 2; }
    const m = (x1 + x2) / 2;
    g.appendChild(sv("path", { class: "lig", d: `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}` }));
  });
  function cartao(n, extra) {
    const p = P[n.i], c = sv("g", { class: "cartao" + (n.i === foco ? " foco" : ""), transform: `translate(${n.x},${n.y})`, "data-i": n.i });
    c.appendChild(sv("rect", { width: W, height: H, rx: 10, class: classe(p) }));
    const f = foto(p), id = "cl" + (cid++);
    const cp = sv("clipPath", { id }); cp.appendChild(sv("circle", { cx: 28, cy: H / 2, r: 19 })); defs.appendChild(cp);
    if (f) { const im = sv("image", { href: "fotos/" + f, x: 9, y: H / 2 - 19, width: 38, height: 38, "clip-path": `url(#${id})`, preserveAspectRatio: "xMidYMid slice" }); c.appendChild(im); }
    else { c.appendChild(sv("circle", { cx: 28, cy: H / 2, r: 19, fill: "var(--papel)", opacity: .7 })); const t = sv("text", { x: 28, y: H / 2 + 6, "text-anchor": "middle", style: "font-size:17px" }); t.textContent = inicial(p); c.appendChild(t); }
    c.appendChild(sv("circle", { cx: 28, cy: H / 2, r: 19, fill: "none", stroke: "var(--ouro)", "stroke-width": 1.5 }));
    const palavras = nome(p).split(/\s+/), l1 = [], l2 = []; let len = 0;
    palavras.forEach(w => { if (len + w.length <= 21 && !l2.length) { l1.push(w); len += w.length + 1; } else l2.push(w); });
    let l2t = l2.join(" "); if (l2t.length > 22) l2t = l2t.slice(0, 21).replace(/\s\S*$/, "") + "…";
    const t1 = sv("text", { x: 54, y: l2t ? 20 : 25, class: "nome" }); t1.textContent = l1.join(" "); c.appendChild(t1);
    if (l2t) { const t2 = sv("text", { x: 54, y: 33, class: "nome" }); t2.textContent = l2t; c.appendChild(t2); }
    const t3 = sv("text", { x: 54, y: H - 6, class: "anos" }); t3.textContent = extra || anos(p); c.appendChild(t3);
    g.appendChild(c);
  }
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
  d.innerHTML = (f ? `<img class="av" src="fotos/${f}" alt="">` : `<div class="av ${classe(p)}">${inicial(p)}</div>`) + `<div><b>${esc(nome(p))}</b><span>${esc(anos(p))}${!oculto(p) && p.b && p.b.l ? " · " + esc(p.b.l.split(/[-,]/)[0].trim()) : ""}</span></div>`;
  d.onclick = () => ficha(p.i); return d;
}
function listaPessoas() {
  const q = $("#filtro").value.toLowerCase().trim(), so = $("#soFotos").checked, o = $("#ordem").value;
  let l = P.filter(p => (!q || (nome(p) + " " + (oculto(p) ? "" : (p.b?.l || "") + (p.d?.l || ""))).toLowerCase().includes(q)) && (!so || foto(p)));
  l.sort(o === "b" ? (a, b) => (ano(a.b) || 9999) - (ano(b.b) || 9999) : (a, b) => nome(a).localeCompare(nome(b), "pt"));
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
  Object.values(pts).forEach(o => {
    const m = L.circleMarker(o.c, { radius: Math.min(26, 6 + Math.sqrt(o.g.length) * 3), color: "#7b2d26", weight: 2, fillColor: "#b08a3e", fillOpacity: .7 }).addTo(camada);
    m.bindPopup(`<b>${esc(o.l)}</b> (${o.g.length})<br>` + o.g.slice(0, 14).map(([p, r]) => `<span class="lk" data-p="${p.i}">${esc(nome(p))}</span> <small>${r}</small>`).join("<br>") + (o.g.length > 14 ? "<br>…" : ""));
  });
  setTimeout(() => mapa.invalidateSize(), 50);
}

/* ---------- cronologia ---------- */
function cronologia() {
  const ev = [];
  P.forEach(p => { if (oculto(p)) return;
    if (p.b && p.b.y) ev.push([p.b.y, `★ ${lk(p.i)} nasceu${p.b.l ? " em " + esc(p.b.l) : ""}`]);
    if (p.d && p.d.y) ev.push([p.d.y, `† ${lk(p.i)} morreu${p.d.l ? " em " + esc(p.d.l) : ""}`]);
    p.ev.filter(e => e.y).forEach(e => ev.push([e.y, `${esc(TIPO[e.t] || e.t)}: ${lk(p.i)}${e.l ? ", " + esc(e.l) : ""}${e.x ? " (" + esc(e.x) + ")" : ""}`])); });
  DATA.unioes.forEach(u => { if (u.m && u.m.y && !oculto(P[u.a]) && !oculto(P[u.b])) ev.push([u.m.y, `⚭ ${lk(u.a)} e ${lk(u.b)} casaram${u.m.l ? " em " + esc(u.m.l) : ""}`]); });
  ev.sort((a, b) => b[0] - a[0]);
  let h = `<h2 style="margin-top:0">Cronologia da família <small>(do mais recente para o mais antigo)</small></h2><div class="tl">`, ult = null;
  ev.forEach(([y, t]) => { if (y !== ult) { h += `<div class="ano">${y}</div>`; ult = y; } h += `<div class="e">${t}</div>`; });
  $("#tempo").innerHTML = h + "</div>";
}

/* ---------- estatísticas ---------- */
function barras(titulo, pares, max) { const m = Math.max(...pares.map(x => x[1]), 1); return `<div class="cx"><h2>${titulo}</h2>` + pares.slice(0, max || 12).map(([k, v]) => `<div class="barrai"><b title="${esc(k)}">${esc(k)}</b><div style="width:${Math.max(4, v / m * 60)}%"></div><span>${v}</span></div>`).join("") + "</div>"; }
function estatisticas() {
  const cont = (arr) => { const c = {}; arr.forEach(x => x && (c[x] = (c[x] || 0) + 1)); return Object.entries(c).sort((a, b) => b[1] - a[1]); };
  const geracoes = (() => { const memo = {}; const prof = i => memo[i] ?? (memo[i] = (P[i].p.length ? 1 + Math.max(...P[i].p.map(prof)) : 1)); return Math.max(...P.map(p => prof(p.i))); })();
  const dec = cont(P.filter(p => !oculto(p) && p.b && p.b.y).map(p => Math.floor(p.b.y / 10) * 10 + "s")).sort((a, b) => parseInt(a[0]) - parseInt(b[0]));
  const loc = cont(P.filter(p => !oculto(p) && p.b && p.b.l).map(p => p.b.l.split(/[-,]/)[0].trim()));
  const sx = cont(P.map(p => p.s === "M" ? "Homens" : p.s === "F" ? "Mulheres" : "Sem indicação"));
  $("#stats").innerHTML = `<div class="kpis"><div class="kpi"><b>${P.length}</b>pessoas</div><div class="kpi"><b>${P.filter(p => p.f.length).length}</b>com fotografias</div><div class="kpi"><b>${geracoes}</b>gerações (maior linha)</div><div class="kpi"><b>${DATA.unioes.length}</b>casamentos com data ou local</div><div class="kpi"><b>${P.filter(p => p.b && p.b.y).length}</b>com ano de nascimento</div></div>`
    + barras("Apelidos mais frequentes", cont(P.map(apelido)), 14) + barras("Locais de nascimento", loc, 12) + barras("Nascimentos por década", dec, 30) + barras("Sexo", sx);
}

/* ---------- fontes e lacunas ---------- */
function notas() {
  const semPais = P.filter(p => !p.p.length && p.c.length && !oculto(p)).sort((a, b) => (ano(a.b) || 9999) - (ano(b.b) || 9999));
  const semData = P.filter(p => !(p.b && p.b.y) && !oculto(p)).length;
  $("#notas").innerHTML = `<div class="cx"><h2>Fontes usadas</h2><div class="dado"><i>MyHeritage</i><span>Árvores «Quental» (433 pessoas) e «VirginioPacheco» (250), exportadas em GEDCOM; fotografias do site de família.</span></div><div class="dado"><i>Livro de família</i><span>Relatório de 2018 (Luis Alberto Pacheco Quental), usado para confrontar dados.</span></div><div class="dado"><i>Arvore genealogica.xls</i><span>Lado materno (Oliveira Ferreira, Carreira e Silva) e profissões.</span></div><div class="dado"><i>Avós Hermano e Ilda</i><span>Legendas da apresentação de 2011 (Foz do Arelho, Bela Vista).</span></div></div>`
    + `<div class="cx"><h2>Divergências entre fontes</h2>` + (DATA.divergencias.length ? DATA.divergencias.map(d => `<div class="nota"><b>${esc(d.nome)}</b> — ${esc(d.campo)}: ${d.valores.map(esc).join(" ≠ ")} <small>(${esc(d.fonte)})</small>${d.decidido ? `<br><small>Decidido: ${esc(d.decidido)}</small>` : ""}</div>`).join("") : "Nenhuma.") + `</div>`
    + `<div class="cx"><h2>Pistas por confirmar</h2><p>Níveis: P registo paroquial ou civil visto; S obra com fonte citada; T árvore de membro ou memória familiar.</p>` + (DATA.pistas || []).map(x => `<div class="nota"><b>${esc(x.alvo)}</b> <small>[${esc(x.nivel)} · ${esc(x.estado)}]</small><br>${esc(x.facto)}${/^https?:/.test(x.url) ? ` <small><a href="${esc(x.url)}" target="_blank" rel="noopener">fonte</a></small>` : ""}</div>`).join("") + `</div>`
    + `<div class="cx"><h2>Ramos por completar</h2><p>${semData} pessoas sem ano de nascimento. Antepassados sem pais registados (pontos de partida para pesquisa):</p><div class="grelha">` + semPais.slice(0, 60).map(p => `<div class="pc" data-p="${p.i}"><div class="av ${classe(p)}">${inicial(p)}</div><div><b>${esc(nome(p))}</b><span>${esc(anos(p))}</span></div></div>`).join("") + `</div></div>`;
  $("#notas").querySelectorAll(".pc").forEach(d => d.onclick = () => ficha(+d.dataset.p));
}

/* ---------- navegação, pesquisa, tema ---------- */
function mudarVista(v) {
  state.vista = v;
  document.querySelectorAll(".vista").forEach(s => s.classList.toggle("on", s.id === "v-" + v));
  document.querySelectorAll("#abas button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
  if (v === "arvore") desenhar(true); else if (v === "pessoas") listaPessoas(); else if (v === "mapa") desenharMapa(); else if (v === "tempo") cronologia(); else if (v === "stats") estatisticas(); else notas();
}
$("#abas").onclick = e => { const b = e.target.closest("button"); if (b) mudarVista(b.dataset.v); };
$("#vivos").onchange = e => { state.vivos = e.target.checked; mudarVista(state.vista); if (!$("#ficha").hidden && state.foco != null) ficha(state.foco); };
$("#tema").onclick = () => { document.body.classList.toggle("escuro"); localStorage.setItem("tema", document.body.classList.contains("escuro") ? "e" : "c"); };
if (localStorage.getItem("tema") === "e") document.body.classList.add("escuro");
const sem = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
$("#busca").oninput = e => {
  const q = sem(e.target.value.trim()), u = $("#sugestoes"); if (q.length < 2) { u.hidden = true; return; }
  const r = P.filter(p => sem(nome(p)).includes(q)).slice(0, 12);
  u.innerHTML = r.map(p => `<li data-p="${p.i}">${esc(nome(p))} <small>${esc(anos(p))}</small></li>`).join("") || "<li>Sem resultados</li>"; u.hidden = false;
};
$("#sugestoes").onclick = e => { const li = e.target.closest("li[data-p]"); if (li) { $("#sugestoes").hidden = true; $("#busca").value = ""; mudarVista("arvore"); irPara(+li.dataset.p); } };
document.addEventListener("click", e => { const pc = e.target.closest(".pc[data-p]"); if (pc && !pc.onclick) ficha(+pc.dataset.p); });

const EU = (P.find(p => /^jo[aã]o de medeiros quental$/i.test(p.n) && p.b && p.b.y === 1900) || P.find(p => /nuno/i.test(p.n)) || P[0]).i;
$("#contagem").textContent = `${P.length} pessoas · ${P.filter(p => p.f.length).length} com fotografias`;
state.foco = EU; ficha(EU); mudarVista("arvore");
