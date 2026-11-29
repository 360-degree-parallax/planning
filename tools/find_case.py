"""db/cases.json에서 사례를 찾는 도구. 에이전트가 docs/so-what.md(1MB 넘음) 같은 생성 문서를 통째로 읽지 않게 한다.

    python3 tools/find_case.py 배송비                   # 낱말 (제목·상황·문제·가설·해결·결론·배울 점·사주 적용)
    python3 tools/find_case.py --metric checkout_conv   # 문제 지표 id (db/taxonomy.json metrics)
    python3 tools/find_case.py --stage checkout         # 사주 퍼널 단계 (주 단계 + 보조 단계)
    python3 tools/find_case.py --barrier belief         # 가설이나 사주 적용의 장벽 유형
    python3 tools/find_case.py --verdict B --deep       # 판정(O 뻔함 · I 불가능 · B 맹점 · T 타이밍), deep 사례만
    python3 tools/find_case.py --domain 커머스 --kind failure
    python3 tools/find_case.py --show amazon-prime      # 사례 하나를 읽기 쉬운 글로
    python3 tools/find_case.py --ids                    # id 목록만 (다른 명령에 넘길 때)

조건은 모두 AND. 결과 줄: id · 제목 · 분야 · 깊이 · 문제 지표 · 사주 단계 · 결론
"""
import argparse, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERDICT = {'O': 'obvious', 'I': 'impossible', 'B': 'blindspot', 'T': 'timing'}


def load(path=os.path.join(ROOT, 'db/cases.json')):
    return json.load(open(path, encoding='utf-8'))['cases']


def g(d, *keys):
    for k in keys:
        if not isinstance(d, dict):
            return None
        d = d.get(k)
    return d


def text_of(c):
    parts = [c.get('id'), c.get('title'), c.get('domain'), c.get('solution'), c.get('lesson'),
             g(c, 'what', 'situation'), g(c, 'what', 'symptom'), g(c, 'what', 'problem'),
             g(c, 'so_what', 'conclusion'), g(c, 'so_what', 'why_not_yet'), g(c, 'saju', 'idea')]
    for h in c.get('hyps') or []:
        parts += [h.get('text'), h.get('why_not_yet'), h.get('reason')]
    return ' '.join(p for p in parts if isinstance(p, str))


def barriers(c):
    out = {g(h, 'barrier', 'type') for h in c.get('hyps') or []}
    out.add(g(c, 'saju', 'wny', 'barrier'))
    return out - {None, ''}


def stages(c):
    s = c.get('saju') or {}
    return {s.get('stage'), *(s.get('also') or [])} - {None}


def match(c, a):
    if a.q and not all(w.lower() in text_of(c).lower() for w in a.q):
        return False
    if a.metric and g(c, 'problem_metric', 'id') != a.metric:
        return False
    if a.stage and a.stage not in stages(c):
        return False
    if a.barrier and a.barrier not in barriers(c):
        return False
    if a.verdict and VERDICT.get(a.verdict.upper(), a.verdict) not in {h.get('verdict') for h in c.get('hyps') or []}:
        return False
    if a.domain and a.domain not in (c.get('domain') or '') + ' ' + (c.get('domain_group') or ''):
        return False
    if a.kind and c.get('kind') != a.kind:
        return False
    if a.deep and c.get('depth') != 'deep':
        return False
    return True


def line(c):
    concl = g(c, 'so_what', 'conclusion') or c.get('solution') or ''
    return ' · '.join([c['id'], c.get('title', ''), c.get('domain', ''), c.get('depth', ''),
                       g(c, 'problem_metric', 'id') or '-', g(c, 'saju', 'stage') or '-', concl[:80]])


def show(c):
    L = [f"# {c['id']} | {c.get('title')} | {c.get('domain')} | {c.get('kind')} · {c.get('depth')}",
         f"출처: {c.get('source')}" + (' (확인됨)' if c.get('verified') else ' (미확인)')]
    for k, name in [('situation', '상황'), ('symptom', '현상'), ('problem', '다시 정의한 문제')]:
        if g(c, 'what', k):
            L.append(f'{name}: {g(c, "what", k)}')
    if c.get('problem_metric'):
        L.append(f"문제 지표: {g(c, 'problem_metric', 'id')} — {g(c, 'problem_metric', 'note') or ''}")
    L.append('가설:')
    for i, h in enumerate(c.get('hyps') or [], 1):
        b = g(h, 'barrier', 'type')
        L.append(f"  {i}. [{h.get('verdict')}·{h.get('perspective')}] {h.get('text')} — Why not yet: {h.get('why_not_yet')}" + (f' (장벽 {b})' if b else ''))
    if c.get('solution'):
        L.append(f"해결: {c['solution']}")
    if g(c, 'so_what', 'conclusion'):
        L.append(f"So what: {g(c, 'so_what', 'conclusion')}")
    if c.get('lesson'):
        L.append(f"배울 점: {c['lesson']}")
    for o in c.get('outcomes') or []:
        L.append(f"결과: {o.get('metric')} {o.get('before')} → {o.get('after')} ({o.get('context') or ''}) {o.get('evidence') or ''}".rstrip())
    if c.get('saju'):
        L.append(f"사주 적용 [{g(c, 'saju', 'stage')}]: {g(c, 'saju', 'idea')}")
        if g(c, 'saju', 'fit', 'verdict'):
            L.append(f"  적합성: {g(c, 'saju', 'fit', 'verdict')} — {g(c, 'saju', 'fit', 'key_difference') or ''}")
    for r in c.get('refs') or []:
        L.append(f'근거: {r}')
    return '\n'.join(L)


def main(argv=None, cases=None):
    p = argparse.ArgumentParser(description='db/cases.json 사례 찾기')
    p.add_argument('q', nargs='*', help='낱말(여러 개면 모두 들어간 사례)')
    p.add_argument('--metric'); p.add_argument('--stage'); p.add_argument('--barrier')
    p.add_argument('--verdict'); p.add_argument('--domain'); p.add_argument('--kind')
    p.add_argument('--deep', action='store_true')
    p.add_argument('--show', nargs='+', metavar='ID')
    p.add_argument('--ids', action='store_true')
    p.add_argument('--limit', type=int, default=40)
    a = p.parse_args(argv)
    cases = cases if cases is not None else load()
    if a.show:
        by = {c['id']: c for c in cases}
        out = [show(by[i]) if i in by else f'{i}: 없는 id' for i in a.show]
        print('\n\n'.join(out))
        return 0 if all(i in by for i in a.show) else 1
    hits = [c for c in cases if match(c, a)]
    # deep 사례를 먼저
    hits.sort(key=lambda c: c.get('depth') != 'deep')
    for c in hits[:a.limit]:
        print(c['id'] if a.ids else line(c))
    if not a.ids:
        more = f' (앞 {a.limit}개만, --limit로 늘림)' if len(hits) > a.limit else ''
        print(f'— {len(hits)}건{more}', file=sys.stderr)
    return 0


if __name__ == '__main__':
    sys.exit(main())
