/* 사주 시장조사 페이지 — window.MARKET의 탭·블록을 그린다. 주소 #탭id 로 탭을 연다. */
(function(){
const {theme} = window.P;
const root = document.querySelector('.mk[data-view=market]');
if (!root || !window.MARKET) return;
const {T, asof, GH} = window.MARKET;
const $ = s => root.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const num = v => typeof v === 'number' ? v.toLocaleString('ko-KR', {maximumFractionDigits: 1}) : v;

const B = {
  kpi: b => `<div class="mk-kpis">${b.items.map(i => `<div class="mk-kpi"><b>${i.v}</b><span>${i.k}</span>${i.s ? `<small>${i.s}</small>` : ''}</div>`).join('')}</div>`,
  table: b => `<div class="mk-tw"><table class="mk-t"><thead><tr>${b.head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  bars: b => {
    const max = Math.max(...b.items.map(i => i[1]));
    return `<div class="mk-bars" role="list">${b.items.map(([k, v]) => `<div class="mk-bar" role="listitem"><span class="k">${k}</span><span class="track"><i style="width:${(v / max * 100).toFixed(1)}%"></i></span><span class="v">${num(v)}${b.unit || ''}</span></div>`).join('')}</div>`;
  },
  heat: b => {
    const all = b.rows.flatMap(r => r[1]);
    const lv = v => v >= 200 ? 5 : v >= 130 ? 4 : v >= 110 ? 3 : v >= 95 ? 2 : v >= 60 ? 1 : 0;
    return `<div class="mk-tw"><table class="mk-heat"><thead><tr><th></th>${b.cols.map(c => `<th>${c}월</th>`).join('')}</tr></thead><tbody>${b.rows.map(([k, vs]) => `<tr><th scope="row">${k}</th>${vs.map(v => `<td class="l${lv(v)}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="mk-legend"><span class="l1">60~94</span><span class="l2">95~109</span><span class="l3">110~129</span><span class="l4">130~199</span><span class="l5">200+</span> · 100 = 그 묶음의 연평균</p>`;
  },
  list: b => `<ul class="mk-list">${b.items.map(i => `<li>${i}</li>`).join('')}</ul>`,
  note: b => `<div class="mk-note">${b.html}</div>`
};
const block = b => `<section class="mk-b">${b.title ? `<h3>${b.title}</h3>` : ''}${B[b.type](b)}${b.note ? `<p class="mk-bnote">${b.note}</p>` : ''}</section>`;

$('#mkdesc').textContent = `AI 사주 단건 구매 서비스 관점에서 모은 시장·경쟁사·고객 조사. 공개 자료 기준 ${asof}.`;
$('#mktabs').innerHTML = T.map(t => `<button type="button" role="tab" data-t="${t.id}">${esc(t.name)}</button>`).join('');

const show = id => {
  const t = T.find(x => x.id === id) || T[0];
  root.querySelectorAll('#mktabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t.id));
  $('#mkbody').innerHTML = `<p class="mk-lead">${t.lead}</p>${t.blocks.map(block).join('')}${t.doc ? `<p class="mk-src">원문·출처·한계: <a href="${GH}${t.doc}" target="_blank" rel="noopener noreferrer">docs/qa/${t.doc} ↗</a></p>` : ''}`;
  if (location.hash.slice(1) !== t.id) history.replaceState(null, '', '#' + t.id);
};
$('#mktabs').onclick = e => { const b = e.target.closest('button[data-t]'); if (!b) return; show(b.dataset.t); root.scrollIntoView({block: 'start'}); };
addEventListener('hashchange', () => show(decodeURIComponent(location.hash.slice(1))));
show(decodeURIComponent(location.hash.slice(1)));
theme();
})();
