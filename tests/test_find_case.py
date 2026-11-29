import contextlib, io, os, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'tools'))
import find_case

CASES = [
    {'id': 'a', 'title': '배송비 고민', 'domain': '커머스', 'domain_group': '커머스', 'kind': 'real', 'depth': 'deep',
     'problem_metric': {'id': 'pay_frequency'}, 'saju': {'stage': 'repeat_pay', 'also': ['checkout'], 'wny': {'barrier': 'belief'}},
     'hyps': [{'text': '연회비', 'verdict': 'blindspot', 'barrier': {'type': 'belief'}}], 'so_what': {'conclusion': '계산을 없애라'}},
    {'id': 'b', 'title': '장바구니 이탈', 'domain': '커머스', 'kind': 'failure', 'depth': 'tagged',
     'problem_metric': {'id': 'first_pay_conv'}, 'saju': {'stage': 'first_pay'},
     'hyps': [{'text': '숨긴 비용', 'verdict': 'obvious', 'barrier': {'type': 'competition'}}], 'solution': '처음부터 보여라'},
]


def run(*argv):
    out, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        code = find_case.main(list(argv), cases=CASES)
    return code, out.getvalue().split()


class T(unittest.TestCase):
    def test_word(self):
        self.assertEqual(run('--ids', '배송비')[1], ['a'])
        self.assertEqual(run('--ids', '비용')[1], ['b'])

    def test_filters_and(self):
        self.assertEqual(run('--ids', '--stage', 'checkout')[1], ['a'])  # 보조 단계도 찾음
        self.assertEqual(run('--ids', '--barrier', 'belief', '--verdict', 'B')[1], ['a'])
        self.assertEqual(run('--ids', '--metric', 'first_pay_conv', '--kind', 'failure')[1], ['b'])
        self.assertEqual(run('--ids', '--deep', '--metric', 'first_pay_conv')[1], [])

    def test_show_missing(self):
        code, _ = run('--show', 'zzz')
        self.assertEqual(code, 1)

    def test_real_db_ids_unique(self):
        ids = [c['id'] for c in find_case.load()]
        self.assertEqual(len(ids), len(set(ids)))


if __name__ == '__main__':
    unittest.main()
