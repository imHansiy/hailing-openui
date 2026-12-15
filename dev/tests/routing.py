import unittest
from pathlib import Path
from runpy import run_path

hint = run_path(str(Path(__file__).resolve().parents[2] / '__init__.py'))['hint']

class Routing(unittest.TestCase):
    def test_routing(self):
        samples={
            "家里有1500瓦的取暖器，每天开六小时，电费多少":'kind="cost"',
            "去成都三天两晚该带什么":'kind="check"',
            "列个买菜清单":'kind="check"',
            "未来七天气温怎么样":'kind="weather"',
            "怎么安排三天的行程":'kind="plan"',
            "这两个方案选哪个":'kind="table"',
            "过去两周我在外卖上越花越多了吗":'kind="line"',
            "OpenUI 帮我分标签梳理一下":'code=',
        }
        for t,k in samples.items():
            with self.subTest(t=t):
                self.assertIn(k,hint(t,'local'))
                self.assertIn(k,hint([{'type':'text','text':t}],'desktop'))
                self.assertIsNone(hint(t,'telegram'))
    def test_skip(self):
        for t in ('给我密码清单','转发我的购物清单','你好','做点什么当晚饭','费用对比只要文字','一句话说说天气','密钥开支','把银行卡信息可视化'):
            self.assertIsNone(hint(t,'local'))

if __name__=='__main__':unittest.main()
