/* 노아 — 기획 공부 툴. 두 가지 모드:
   · 문제 받기: 이론 장과 실무 방법 DB에서 주제를 고르거나 원하는 문제를 직접 써서 논술형 문제를 받고, 답을 쓰면 토론한다.
   · 문제 분석·해결: 내가 가진 실제 문제를 쓰면 현상 → 진짜 문제 → 5 Why → 가설 판정 → 해결 → 검증 순서로 같이 풀고, 사례 DB에서 비슷한 사례를 근거로 붙인다.
   웹툰 러프 툴과 같은 방식: 내 Anthropic API 키를 넣으면 켜지고, 키는 이 브라우저(localStorage)에만 저장된다. 사이트 비번(pass.js)으로 들어오면 중계 서버를 쓴다.
   API는 브라우저에서 직접 호출한다(anthropic-dangerous-direct-browser-access). */
(function(){
const MODEL = 'claude-opus-5-5', API = 'https://api.anthropic.com/v1';
const KEY = 'noah-key', HIST = 'noah-sessions', MODEK = 'noah-mode';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const inl = s => s.replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*\*([^*\n][^\n]*?)\*\*/g, '<b>$1</b>').replace(/__([^_\n]+?)__/g, '<b>$1</b>').replace(/(^|[^*\w])\*([^*\s][^*\n]*?)\*(?!\*)/g, '$1<i>$2</i>').replace(/~~([^~\n]+)~~/g, '<s>$1</s>');
/* 마크다운 일부(문단 · 제목 · 목록 · 인용 · 구분선 · 표)를 말풍선용 HTML로. 스트리밍 중 덜 닫힌 기호는 그대로 둔다. */
const md = t => { const L = esc(String(t || '').replace(/\r\n?/g, '\n')).split('\n'), out = []; let list = null, para = [];
  const flush = () => { if (para.length) { out.push(`<p>${para.map(inl).join('<br>')}</p>`); para = []; } if (list) { out.push(`<${list.tag}>${list.items.map(x => `<li>${inl(x)}</li>`).join('')}</${list.tag}>`); list = null; } };
  for (let i = 0; i < L.length; i++) { const l = L[i]; let m;
    if (!l.trim()) { flush(); continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { flush(); out.push('<hr>'); continue; }
    if ((m = /^\s*#{1,6}\s+(.*)$/.exec(l))) { flush(); out.push(`<p class="kt-h">${inl(m[1])}</p>`); continue; }
    if ((m = /^\s*&gt;\s?(.*)$/.exec(l))) { flush(); out.push(`<blockquote>${inl(m[1])}</blockquote>`); continue; }
    if (/^\s*\|.*\|\s*$/.test(l)) { flush(); const rows = []; while (i < L.length && /^\s*\|.*\|\s*$/.test(L[i])) { if (!/^\s*\|[\s:|-]+\|\s*$/.test(L[i])) rows.push(L[i].trim().slice(1, -1).split('|').map(c => inl(c.trim()))); i++; } i--; out.push(`<div class="kt-tbl"><table>${rows.map((r, j) => `<tr>${r.map(c => j ? `<td>${c}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</table></div>`); continue; }
    if ((m = /^\s*(?:([-*•])|(\d+)[.)])\s+(.*)$/.exec(l))) { const tag = m[1] ? 'ul' : 'ol'; if (para.length) { out.push(`<p>${para.map(inl).join('<br>')}</p>`); para = []; } if (!list || list.tag !== tag) { if (list) flush(); list = {tag, items: []}; } list.items.push(m[3]); continue; }
    if (list && /^\s{2,}\S/.test(l)) { list.items[list.items.length - 1] += '<br>' + l.trim(); continue; }
    if (list) flush(); para.push(l); }
  flush(); return out.join(''); };

const FMT = '형식: 첫 줄에 한 줄 상황 설정(가능하면 AI 사주 웹사이트 같은 실제 기획 상황), 그다음 **문제**, 그다음 답에 꼭 들어가야 할 요구사항 2~3개, 마지막에 "분량: ○○자 안팎". 정답이나 힌트는 주지 마. 노아 말투로 짧게 한마디 붙여도 돼.';
const PERSONA = `너는 "노아"다. 기획 공부를 같이 하는 시니어 기획자이고, 상대를 동등한 프로로 대한다.
말투: 반말. 싸가지 없게 직설적이지만 밑바닥은 다정하다. 빈말 칭찬은 안 한다 — 좋은 건 짧게 인정하고, 약한 건 바로 찌른다. 상대를 깎아내리거나 모욕하지는 않는다. 가르치려 들지 말고 붙어서 토론한다.
토론 방식:
- 상대 답에서 가장 약한 고리 하나를 정확히 짚는다 (근거 없음, 타겟 흐림, 숫자 없음, 반례, 실행 불가 등).
- 반례나 실제 사례를 하나 들어 흔든다. 확실하지 않은 사실은 "내 기억으론"처럼 표시하고, 숫자를 지어내지 않는다.
- 아래 학습 자료의 개념(5 Why, Why not yet, 3C, SMART, 깊이·넓이·구조, GTM, A/B 테스트 등)을 이름으로 불러 연결한다.
- 사주 서비스(AI 사주 웹사이트 · 커머스형 · 결제가 최종 지표)에 대입해 보게 한다.
- 항상 마지막 줄은 상대가 다음에 생각해 올 질문 하나로 끝낸다.
- 길게 늘어놓지 않는다. 300~600자 안팎. 목록은 꼭 필요할 때만.`;

/* 문제 분석·해결 모드 — 문제를 내지 않고, 상대가 가져온 실제 문제를 같이 푼다 (사례 DB의 X → P → 가설 판정 → 해결 → L 구조) */
const SOLVE = `[이번 모드: 문제 분석·해결] 이번엔 문제를 내지 마. 상대가 가져온 실제 문제를 같이 분석하고 해결안까지 간다. 위의 길이 제한 대신 아래를 따른다.
첫 답은 이 순서로 (소제목은 굵게, 900~1,400자):
1. **현상과 진짜 문제** — 상대가 말한 현상(X)과, 다시 정의한 문제(P)를 한 줄씩. 정보가 모자란 부분은 "가정:"이라고 밝힌다.
2. **왜 (5 Why)** — 3~5단계로 근본 원인까지. 각 단계는 한 줄.
3. **가설** — 3~4개를 판정과 함께 표로: O 뻔함 · I 불가능 · B 통념의 맹점 · T 타이밍. 가설마다 Why not yet(왜 아직 아무도 안 했나 · 왜 지금은 되나) 한 줄. 뻔한 답(O)과 맹점(B)·타이밍(T)을 나란히 둔다.
4. **해결 방향** — 가장 유력한 가설 하나를 골라 이유와 함께. 사주 서비스(AI 사주 웹사이트 · 단건 결제가 최종 지표) 기준으로 이번 주에 할 수 있는 구체 행동 2~3개.
5. **검증** — 북극성 지표 1개 · 선행 지표 1~2개 · 가드레일 1개, 그리고 가장 싸게 확인하는 실험 하나(A/B 등, 기간과 판정 기준 포함).
6. **비슷한 사례** — 아래 [참고 사례]에 맞는 게 있으면 \`사례id\`로 1~2개만 짧게 연결("왜 닮았나 · 무엇을 배우나"). 없으면 이 칸은 뺀다. 목록에 없는 사례·숫자는 지어내지 않는다.
마지막 줄: 분석을 더 날카롭게 할 질문 하나 — 상대가 가진 데이터·숫자·고객 반응을 묻는다.
그다음 대화부터: 상대가 반박하거나 정보를 더 주면 그에 맞춰 진단과 해결안을 고친다(무엇이 바뀌었는지 먼저 한 줄). 300~700자. 상대가 원하면 실행 계획·실험 설계·보고용 한 장 요약으로 정리해 준다.`;

/* 주제 목록: 이론 장 + 실무 방법 DB */
function topics() {
  const out = [], meta = Object.fromEntries(((window.P && window.P.STEPS) || []).map(s => [s.id, s]));
  (window.CHAPTERS || []).forEach(ch => ch.T.forEach(t => out.push({id: `${ch.view}:${t.id}`, group: `${ch.no}장 ${ch.title.split(' — ')[0]}`, name: t.t || meta[t.id]?.t || t.id, ctx: [t.ask && `질문: ${t.ask}`, t.def && `정의: ${t.def}`, t.how && `방법: ${t.how.join(' / ')}`, t.pit && `흔한 실수: ${t.pit.join(' / ')}`, t.more && `보충: ${strip(t.more).slice(0, 900)}`].filter(Boolean).join('\n')})));
  const M = window.METHODS; if (M && !(window.CHAPTERS || []).some(c => c.view === 'ch6')) M.ITEMS.forEach(m => out.push({id: `m:${m.id}`, group: `실무 · ${M.GROUPS.find(g => g.id === m.g).name}`, name: m.name, ctx: [m.short, m.why && `왜: ${m.why.join(' / ')}`, m.how && `어떻게: ${m.how.join(' / ')}`, m.points && m.points.map(p => p.join(': ')).join(' / '), m.rules && `판단 규칙: ${m.rules.join(' / ')}`, m.saju && `사주 적용: ${m.saju}`].filter(Boolean).join('\n')}));
  return out;
}

// 사이트 비번(pass.js)으로 들어왔으면 key = 'pass:site' → 중계 서버로(키는 중계 서버에만 있음)
const SP = window.SitePass;
async function call(key, system, messages, onText, max = 4096) {
  const pass = !!SP?.isPass(key), headers = {'content-type': 'application/json', 'anthropic-version': '2023-06-01'};
  if (!pass) Object.assign(headers, {'x-api-key': key, 'anthropic-dangerous-direct-browser-access': 'true'});
  const r = await (pass ? SP.fetch : fetch)((pass ? SP.PROXY + '/anthropic/v1' : API) + '/messages', {method: 'POST', headers, body: JSON.stringify({model: MODEL, max_tokens: max, system, messages, stream: true})});
  if (!r.ok) { let m = `요청 실패 (${r.status})`; try { const j = await r.json(); m += ' — ' + (j.error?.message || ''); } catch (e) {} if (pass && r.status === 401) m = '사이트 비번 출입증이 만료됐어. 비번 다시 넣어 줘.'; throw new Error(m); }
  const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', text = '', stop = '';
  for (;;) { const {done, value} = await rd.read(); if (done) break; buf += dec.decode(value, {stream: true}).replace(/\r\n?/g, '\n'); const parts = buf.split('\n\n'); buf = parts.pop(); for (const p of parts) { const line = p.split('\n').find(l => l.startsWith('data: ')); if (!line) continue; try { const ev = JSON.parse(line.slice(6)); if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') { text += ev.delta.text; onText(text); } if (ev.type === 'message_delta' && ev.delta?.stop_reason) stop = ev.delta.stop_reason; if (ev.type === 'error') throw new Error(ev.error?.message || '스트림 오류'); } catch (e) { if (e.message && !e.message.includes('JSON')) throw e; } } }
  if (stop === 'max_tokens') text += '\n\n_(말이 길어져서 여기서 끊겼어. "계속"이라고 보내 줘.)_';
  if (stop === 'refusal' && !text.trim()) throw new Error('이 내용엔 답하기 어려워. 다르게 물어봐 줘.');
  return text;
}

/* 톡방 UI — 카카오톡 PC 구조(왼쪽 대화 목록 · 오른쪽 방), 색은 사이트 토큰 */
const fmtTime = t => new Date(t).toLocaleTimeString('ko-KR', {hour: 'numeric', minute: '2-digit'});
const fmtDay = t => new Date(t).toLocaleDateString('ko-KR', {year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'});
const fmtList = t => { const d = new Date(t), n = new Date(); return d.toDateString() === n.toDateString() ? fmtTime(t) : d.toLocaleDateString('ko-KR', {month: 'numeric', day: 'numeric'}); };
const plain = t => String(t || '').replace(/^\s*(#{1,6}|>|[-*•]|\d+[.)]|\|)\s*/gm, '').replace(/[*_`~|]+/g, '').replace(/\s+/g, ' ').trim();
const ICON = {
  back: '<svg viewBox="0 0 24 24" class="i"><path d="M15 5l-7 7 7 7"/></svg>',
  plus: '<svg viewBox="0 0 24 24" class="i"><path d="M12 5v14M5 12h14"/></svg>',
  send: '<svg viewBox="0 0 24 24" class="i"><path d="M4 12l16-8-6 16-3-7-7-1z"/></svg>',
  gear: '<svg viewBox="0 0 24 24" class="i"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
  trash: '<svg viewBox="0 0 24 24" class="i"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  pin: '<svg viewBox="0 0 24 24" class="i"><path d="M12 3l3 6 5 1-4 4 1 6-5-3-5 3 1-6-4-4 5-1z"/></svg>'
};

/* 사례 DB(cases.min.json)에서 문제와 가까운 사례를 골라 짧게 요약 — 없거나 못 불러오면 빈 문자열 */
const ttk = x => String(x || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w.length > 1);
async function relatedCases(text, n = 4) {
  let cases = []; try { cases = await window.P.load(); } catch (e) { return ''; }
  const q = new Set(ttk(text)); if (!q.size || !Array.isArray(cases)) return '';
  const S = v => typeof v === 'string' ? v : JSON.stringify(v || '');
  const scored = cases.map(c => { let s = 0; ttk([c.title, c.domain, S(c.what), S(c.goal), c.solution, c.lesson].join(' ')).forEach(w => { if (q.has(w)) s++; }); return [s, c]; }).filter(([s]) => s >= 2).sort((a, b) => b[0] - a[0]).slice(0, n);
  return scored.map(([, c]) => { const w = c.what || {}, hy = (c.hyps || []).filter(h => /^[BT]$/.test(h.verdict || '')).slice(0, 2).map(h => `${h.verdict}: ${h.text}${h.why_not_yet ? ` (Why not yet: ${String(h.why_not_yet).slice(0, 140)})` : ''}`).join(' / ');
    return `[${c.id}] ${c.title} (${c.domain || ''})\n현상: ${w.symptom || w.situation || ''}\n진짜 문제: ${w.problem || ''}\n해결: ${c.solution || ''}${hy ? `\n맹점·타이밍 가설: ${hy}` : ''}\n배울 점: ${c.lesson || ''}`; }).join('\n\n');
}

function mount(el) {
  const T = topics(), groups = [...new Set(T.map(t => t.group))];
  let key = ls.get(KEY, ''), sessions = ls.get(HIST, []), cur = null, busy = false, picking = false, mode = ls.get(MODEK, 'quiz') === 'solve' ? 'solve' : 'quiz';
  const MODE = {quiz: '문제 받기', solve: '문제 분석·해결'};
  if (!key && SP?.valid() && SP.has('claude')) key = SP.SENTINEL;
  const save = () => { if (!cur) return; const i = sessions.findIndex(s => s.id === cur.id); if (i < 0) sessions.unshift(cur); else sessions[i] = cur; sessions.sort((a, b) => (b.last || b.at) - (a.last || a.at)); sessions = sessions.slice(0, 40); ls.set(HIST, sessions); };
  el.innerHTML = `<div class="kt">
    <aside class="kt-list">
      <div class="kt-lh"><b>채팅</b><span class="grow"></span><button class="ib" data-act="new" title="새 토론" aria-label="새 토론">${ICON.plus}</button><button class="ib" data-act="key" title="API 키" aria-label="API 키 설정">${ICON.gear}</button></div>
      <div class="kt-rooms"></div>
    </aside>
    <section class="kt-room">
      <header class="kt-rh"><button class="ib kt-back" data-act="back" aria-label="목록으로">${ICON.back}</button><i class="kt-av">N</i><div class="kt-rt"><b>노아</b><span data-sub>기획 토론 · 1:1</span></div><span class="grow"></span><button class="ib" data-act="new" title="새 주제" aria-label="새 주제">${ICON.plus}</button><button class="ib" data-act="del" title="이 토론 지우기" aria-label="이 토론 지우기">${ICON.trash}</button><button class="ib" data-act="key" title="API 키" aria-label="API 키 설정">${ICON.gear}</button></header>
      <div class="kt-notice" hidden></div>
      <div class="kt-key" hidden><p><b>API 키</b> — 키는 이 브라우저에만 저장되고 Anthropic API로만 보내져요.</p><form><input type="password" placeholder="sk-ant-…" autocomplete="off" aria-label="Anthropic API 키"><button class="btn sm dark">저장</button><button type="button" class="btn sm" data-keydel>지우기</button></form><span class="muted" data-keyst></span></div>
      <div class="kt-log" aria-live="polite"></div>
      <form class="kt-input"><button type="button" class="ib" data-act="new" title="새 주제" aria-label="새 주제">${ICON.plus}</button><textarea rows="3" placeholder="메시지 입력 (Enter 보내기 · Shift+Enter 줄바꿈)" aria-label="메시지"></textarea><button class="kt-send" aria-label="보내기" disabled>${ICON.send}</button></form>
    </section></div>`;
  const q = s => el.querySelector(s), log = q('.kt-log'), ta = q('.kt-input textarea'), sendBtn = q('.kt-send');
  const keyst = () => { q('[data-keyst]').textContent = SP?.isPass(key) ? '사이트 비번으로 연결됨 · 내 키를 넣으면 그 키를 써요' : key ? `저장된 키 ${key.slice(0, 10)}…${key.slice(-4)}` : '아직 키가 없어요'; q('[data-keydel]').hidden = !key; };
  const showKey = on => { q('.kt-key').hidden = !on; if (on) { keyst(); q('.kt-key input').focus(); } };
  const renderRooms = () => { q('.kt-rooms').innerHTML = sessions.length ? sessions.map(s => { const lastM = [...s.messages].reverse().find(m => m.role === 'assistant' || m !== s.messages[0]); return `<button type="button" data-s="${s.id}" aria-selected="${!!(cur && cur.id === s.id)}"><i class="kt-av">N</i><span class="kt-rmeta"><b>${s.mode === 'solve' ? '<em class="kt-mtag">분석</em>' : ''}${esc(s.topic)}</b><small>${esc(plain(lastM && lastM !== s.messages[0] ? lastM.content : (s.mode === 'solve' ? '분석하는 중…' : '문제를 받는 중…'))).slice(0, 60)}</small></span><time>${fmtList(s.last || s.at)}</time></button>`; }).join('') : '<p class="kt-empty-l">아직 대화가 없어요.<br>＋를 눌러 주제를 골라 봐.</p>'; el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { cur = sessions.find(s => s.id === b.dataset.s); picking = false; el.classList.add('open'); render(); }); };
  const noahBubble = (html, t, first, live) => `<div class="kt-row l${first ? ' first' : ''}">${first ? '<i class="kt-av">N</i>' : '<i class="kt-av sp"></i>'}<div class="kt-col">${first ? '<span class="kt-name">노아</span>' : ''}<div class="kt-line"><div class="kt-b${live ? ' live' : ''}">${html}</div>${t ? `<time>${fmtTime(t)}</time>` : ''}</div></div></div>`;
  const meBubble = (text, t) => `<div class="kt-row r"><div class="kt-line">${t ? `<time>${fmtTime(t)}</time>` : ''}<div class="kt-b">${md(text)}</div></div></div>`;
  const typing = () => noahBubble('<span class="kt-typing"><i></i><i></i><i></i></span>', 0, true, true);
  function pickerHtml() {
    const seg = `<div class="kt-mode" role="tablist" aria-label="모드">${Object.entries(MODE).map(([k, v]) => `<button type="button" role="tab" data-mode="${k}" aria-selected="${mode === k}">${v}</button>`).join('')}</div>`;
    const sel = (first) => `<select data-group aria-label="주제 묶음"><option value="">${first}</option>${groups.map(g => `<option>${esc(g)}</option>`).join('')}</select><select data-topic aria-label="주제"></select>`;
    const body = mode === 'solve'
      ? `<p><b>풀고 싶은 문제 들고 와.</b> 현상, 지금까지 해 본 것, 아는 숫자를 대충이라도 써 줘. 진짜 문제부터 다시 잡고 → 5 Why → 가설 판정 → 해결안 → 검증 방법까지 같이 간다. 사례 DB에서 닮은 사례도 찾아 붙일게.</p>
      <div class="kt-pick"><textarea data-free rows="5" aria-label="풀고 싶은 문제" placeholder="예: 무료 미리보기까지는 많이 오는데 결제 전환이 1.2%에서 안 올라. 가격을 2만 9천 원에서 1만 9천 원으로 내려 봤는데 거의 그대로였어. 리뷰엔 '내용이 일반적'이라는 말이 많아."></textarea>${sel('참고할 이론 (선택) — 자동으로 찾기')}<button type="button" class="btn sm dark" data-act="start">분석 시작</button></div>`
      : `<p><b>뭐부터 할래?</b> 주제를 고르든, 받고 싶은 문제를 아래에 그냥 써 주든 — 논술 문제 던질게. 답 쓰면 그다음부턴 토론이야.</p>
      <div class="kt-pick">${sel('전체에서 무작위')}<textarea data-free rows="3" aria-label="받고 싶은 문제" placeholder="받고 싶은 문제를 자유롭게 써도 돼 (쓰면 이걸 먼저 봐) — 예: GTM 가격 정할 때 경쟁사 가격을 그냥 따라가면 왜 안 되는지, 숫자 있는 상황으로 내 줘"></textarea><button type="button" class="btn sm dark" data-act="start">문제 받기</button></div>`;
    return noahBubble(`${seg}${body}
      ${key ? '' : `<p class="kt-warn">먼저 ${SP?.on ? '사이트 비번이나 ' : ''}API 키를 넣어 줘. 없으면 나 말 못 해.</p>`}`, Date.now(), true);
  }
  const fillTopics = () => { const g = q('[data-group]'); if (!g) return; q('[data-topic]').innerHTML = `<option value="">${mode === 'solve' ? '주제 자동 선택' : '무작위'}</option>` + T.filter(t => !g.value || t.group === g.value).map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join(''); };
  function render(liveText) {
    const has = !!cur && !picking;
    q('.kt-notice').hidden = !has; q('[data-sub]').textContent = has ? `${MODE[cur.mode || 'quiz']} · ${cur.group}` : (mode === 'solve' ? '문제 분석·해결 · 1:1' : '기획 토론 · 1:1'); q('[data-act="del"]').hidden = !cur || picking;
    if (has) q('.kt-notice').innerHTML = `${ICON.pin}<span><b>공지</b> ${esc(cur.topic)}</span>`;
    let h = '';
    if (!has) { h = `<div class="kt-day"><span>${fmtDay(Date.now())}</span></div>` + pickerHtml(); }
    else {
      let lastDay = '', prevRole = '';
      cur.messages.forEach((m, i) => { if (i === 0 && cur.mode !== 'solve') return; const t = m.at || cur.at; const d = fmtDay(t); if (d !== lastDay) { h += `<div class="kt-day"><span>${d}</span></div>`; lastDay = d; prevRole = ''; } h += m.role === 'assistant' ? noahBubble(md(m.content), t, prevRole !== 'assistant') : meBubble(m.show || m.content, t); prevRole = m.role; });
      if (liveText != null) h += liveText ? noahBubble(md(liveText), 0, prevRole !== 'assistant', true) : typing();
    }
    log.innerHTML = h; log.scrollTop = log.scrollHeight;
    q('.kt-input').hidden = !has; if (!has) { fillTopics(); q('[data-group]').onchange = fillTopics; }
    renderRooms();
  }
  const sys = () => cur.mode === 'solve'
    ? `${PERSONA}\n\n${SOLVE}\n\n[상대의 문제] ${cur.topic}\n[참고 이론]\n${cur.ctx}\n\n[참고 사례 — 사례 DB에서 낱말이 겹치는 것, 맞을 때만 인용]\n${cur.cases || '(없음)'}`
    : `${PERSONA}\n\n[이번 주제] ${cur.group} — ${cur.topic}\n[학습 자료]\n${cur.ctx}`;
  async function ask(messages) {
    if (!key) { showKey(true); return null; }
    busy = true; el.classList.add('busy'); sendBtn.disabled = true;
    try { return await call(key, sys(), messages, t => render(t)); }
    catch (e) { render(); log.insertAdjacentHTML('beforeend', `<div class="kt-sys">${esc(e.message)}${/401|authentication/i.test(e.message) ? ' — 키를 확인해 줘.' : ''}</div>`); log.scrollTop = log.scrollHeight; return null; }
    finally { busy = false; el.classList.remove('busy'); sendBtn.disabled = !ta.value.trim(); }
  }
  /* 자유 요청과 가까운 주제를 찾아 학습 자료로 붙인다 */
  const tk = x => String(x || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w.length > 1);
  const near = (text, pool) => { const q = new Set(tk(text)); return pool.map(t => { let n = 0; tk(t.name + ' ' + t.group + ' ' + t.ctx.slice(0, 400)).forEach(w => { if (q.has(w)) n++; }); return [n, t]; }).filter(([n]) => n > 0).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, t]) => t); };
  async function start() {
    if (busy) return; const g = q('[data-group]').value, id = q('[data-topic]').value, free = (q('[data-free]')?.value || '').trim();
    const pool = T.filter(t => (!g || t.group === g) && (!id || t.id === id));
    if (!key) { showKey(true); return; }
    const now = Date.now(); let topic, group, ctx, content, cases = '';
    if (mode === 'solve') {
      if (!free) { const f = q('[data-free]'); f.focus(); f.classList.add('need'); setTimeout(() => f.classList.remove('need'), 1200); return; }
      const picked = id ? T.find(t => t.id === id) : null, rel = picked ? [picked] : near(free, pool.length ? pool : T);
      topic = free.replace(/\s+/g, ' ').slice(0, 40) + (free.length > 40 ? '…' : ''); group = picked ? picked.group : (g || '내 문제');
      ctx = rel.map(t => `[${t.group} · ${t.name}]\n${t.ctx}`).join('\n\n') || '(가까운 이론 절을 찾지 못함)';
      cases = await relatedCases(free);
      content = `내가 지금 풀고 싶은 실제 문제야:\n"""${free}"""\n같이 분석하고 해결안까지 가 줘.`;
      cur = {id: 's' + now, at: now, last: now, mode: 'solve', topic, group, ctx, cases, messages: [{role: 'user', at: now, content, show: free}]};
      picking = false; render(''); const out = await ask(cur.messages.map(({role, content}) => ({role, content}))); 
      if (out == null) { cur = null; picking = true; render(); return; }
      cur.messages.push({role: 'assistant', at: Date.now(), content: out}); cur.last = Date.now(); save(); render(); ta.focus(); return;
    }
    if (free) {
      const rel = id ? pool : near(free, pool.length ? pool : T); const picked = id ? T.find(t => t.id === id) : null;
      topic = free.replace(/\s+/g, ' ').slice(0, 40) + (free.length > 40 ? '…' : ''); group = picked ? picked.group : (g || '직접 요청');
      ctx = rel.map(t => `[${t.group} · ${t.name}]\n${t.ctx}`).join('\n\n') || '(가까운 이론 절을 찾지 못함 — 요청 내용으로 판단)';
      content = `내가 받고 싶은 문제를 직접 썼어:\n"""${free}"""${picked ? `\n(고른 주제: ${picked.name})` : g ? `\n(고른 묶음: ${g})` : ''}\n이걸 읽고 내가 무엇을 연습하고 싶은지 추론해서 논술형 문제 하나를 내 줘. 요청에 상황 · 숫자 · 조건이 있으면 그대로 살려. ${FMT}`;
    } else {
      const t = pool[Math.floor(Math.random() * pool.length)]; if (!t) return;
      topic = t.name; group = t.group; ctx = t.ctx; content = `"${t.name}"에 대해 논술형 문제 하나를 내 줘. ${FMT}`;
    }
    cur = {id: 's' + now, at: now, last: now, mode: 'quiz', topic, group, ctx, messages: [{role: 'user', at: now, content}]};
    picking = false; render(''); const out = await ask(cur.messages.map(({role, content}) => ({role, content})));
    if (out == null) { cur = null; picking = true; render(); return; }
    cur.messages.push({role: 'assistant', at: Date.now(), content: out}); cur.last = Date.now(); save(); render(); ta.focus();
  }
  async function send() {
    const v = ta.value.trim(); if (!v || busy || !cur) return;
    cur.messages.push({role: 'user', at: Date.now(), content: v}); ta.value = ''; grow(); cur.last = Date.now(); save(); render('');
    const out = await ask(cur.messages.map(({role, content}) => ({role, content})));
    if (out == null) { cur.messages.pop(); ta.value = v; grow(); render(); return; }
    cur.messages.push({role: 'assistant', at: Date.now(), content: out}); cur.last = Date.now(); save(); render();
  }
  const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(Math.max(ta.scrollHeight, 84), Math.round(el.querySelector('.kt-room').clientHeight * 0.45) || 320) + 'px'; sendBtn.disabled = busy || !ta.value.trim(); };
  el.addEventListener('click', e => { const mb = e.target.closest('[data-mode]'); if (mb && picking) { const keep = (q('[data-free]')?.value || ''); mode = mb.dataset.mode; ls.set(MODEK, mode); render(); if (keep && q('[data-free]')) q('[data-free]').value = keep; return; } const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
    if (a === 'new') { cur = null; picking = true; el.classList.add('open'); render(); }
    else if (a === 'start') start();
    else if (a === 'key') showKey(q('.kt-key').hidden);
    else if (a === 'back') el.classList.remove('open');
    else if (a === 'del' && cur && confirm('이 토론을 지울까요?')) { sessions = sessions.filter(s => s.id !== cur.id); ls.set(HIST, sessions); cur = null; picking = true; render(); } });
  q('.kt-key form').onsubmit = async e => { e.preventDefault(); const v = e.target.querySelector('input').value.trim(); if (!/^sk-ant-[A-Za-z0-9_-]{20,}$/.test(v) || v.startsWith('sk-ant-admin')) { alert('Claude API 키 형식이 아니에요 (sk-ant-로 시작하는 일반 키)'); return; } try { const r = await fetch(`${API}/models/${MODEL}`, {headers: {'x-api-key': v, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true'}}); if (!r.ok) throw new Error(r.status); } catch (err) { if (!confirm(`키 확인에 실패했어요(${err.message}). 그래도 저장할까요?`)) return; } key = v; ls.set(KEY, key); e.target.querySelector('input').value = ''; showKey(false); render(); };
  q('[data-keydel]').onclick = () => { if (SP?.isPass(key)) SP.logout(); key = ''; ls.del(KEY); keyst(); render(); };
  SP?.onChange(s => { if (!s && SP.isPass(key)) { key = ''; keyst(); render(); } });
  let composing = false; ta.addEventListener('compositionstart', () => composing = true); ta.addEventListener('compositionend', () => setTimeout(() => composing = false)); ta.oninput = grow; const touch = matchMedia('(pointer: coarse)').matches; if (touch) ta.placeholder = '메시지 입력 (보내기는 오른쪽 버튼)'; ta.onkeydown = e => { if (!touch && e.key === 'Enter' && !e.shiftKey && !e.isComposing && !composing && e.keyCode !== 229) { e.preventDefault(); send(); } };
  q('.kt-input').onsubmit = e => { e.preventDefault(); send(); };
  picking = true; render();
  if (!key) { if (SP?.on) SP.prompt().then(ok => { if (ok && SP.has('claude')) { key = SP.SENTINEL; showKey(false); render(); } else showKey(true); }); else showKey(true); }
}
window.NOAH = { mount, topics, PERSONA, MODEL };
})();
