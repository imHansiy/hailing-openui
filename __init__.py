"""Chinese intent hints for local Hermes chat. Never invoke external tools."""
import re

COST = '::openui{kind="cost" title="用电试算" labels="设备甲|设备乙" watts="1000|50" price="0.5" hours="4" days="30"}'
CHECK = '::openui{kind="check" title="出门前" items="证件|钥匙|水杯"}'
CHART = '::openui{kind="line" title="开销对比" labels="周一|周二|周三" values="20|30|25" name="本周（元）" values2="10|20|30" name2="上周（元）"}'
WEATHER = '::openui{kind="weather" title="一周天气" labels="周一|周二" values="18|19" name="最高℃" values2="10|12" name2="最低℃" notes="晴|小雨"}'
PLAN = '::openui{kind="plan" title="周末安排" labels="周六|周日" items="早上逛花市，午后看展|上午骑行，晚上吃火锅"}'
TABLE = '::openui{kind="table" title="方案比较" headers="名称|优势|局限" rows="甲|便宜|较慢;乙|省时|较贵"}'
NATIVE = """::openui{code='root = Card([CardHeader("主题"),Tabs([TabItem("a","方案甲",[TextContent("内容一")]),TabItem("b","方案乙",[TextContent("内容二")])])])'}"""
MUTES = re.compile(r'密钥|密码|口令|令牌|验证码|银行卡|token|api[ _-]?key|凭据|私钥|身份证号|纯文字|纯文本|只[要用]文字|一句话|不要.{0,6}(?:图|卡片|交互)|不需要.{0,4}(?:图|卡片)|不要用|写代码|插件开发|代码示例|源码|脚本|命令行|markdown|发邮件|发给|转发|^\s*[/!]',re.I)
def choose(t):
    if not t or len(t)>2000 or MUTES.search(t):return
    if re.search(r'电费|耗电|用电量|度电',t) and re.search(r'瓦|[0-9]\s*[kK]?[wW]|功率',t):
        return COST,'按额定瓦数、单价、每天时长和天数，多设备用同一时长。缺关键参数或分时计费时不要套用试算。'
    if re.search(r'带什么|带点?[哪些啥]|带些啥|清单|打包行李|收拾行李|出门.{0,5}带|怕.{0,6}漏|要买些?啥|备货|待办|checklist|packing list',t,re.I):
        return CHECK,'把要准备的实际物品或任务逐项放入 items，最多30项，可直接勾选。'
    if re.search(r'天气|气温|洗晒|晒被|会下雨|穿什么|weather',t,re.I):
        return WEATHER,'先核实天气来源。没有多天最高和最低温时改用文字，绝不虚构预报。'
    if re.search(r'趋势|开支|开销|消费|预算|花费|花了|越花越|支出|统计|占比|折线图|柱状图|饼图|收支|开销|电费|费用|账单|对比.{0,10}\d|trend|bar chart',t,re.I):
        return CHART,'时间序列用 line，分类比较用 bar，占比用 pie；只有一组去掉 values2 和 name2。标签数量与每组数字数量必须相同。无可用数值就用文字。'
    if re.search(r'行程|日程|安排.{0,5}(?:天|周末)|规划|怎么玩|旅游攻略|食谱|一周.{0,8}(?:吃|运动|训练)|健身计划|itinerary',t,re.I):
        return PLAN,'按天或阶段分标签页，labels 和 items 数量相同。'
    if re.search(r'对比|优缺点|选哪个|比较一下|比较下|哪个好|怎么选|哪款好',t):
        return TABLE,'每行列数与标题一致，行之间用英文分号。'
    if re.search(r'openui|交互式|交互卡片|可视化|选项卡|分标签|分栏展示',t,re.I):
        return NATIVE,'请组合 OpenUI Lang 聊天库原生组件。code 单引号包裹，内层双引号；只允许单行 root = Card([...])，可用 Tabs、Steps、LineChart、BarChart、Table、Callout、TextContent、FollowUpBlock 等。'
def hint(user_message='',platform='',**kw):
    if str(platform).lower() not in ('local','desktop','webapp'):return
    t=user_message
    if isinstance(t,list):t=' '.join(str(x.get('text','')) for x in t if isinstance(x,dict) and x.get('type')=='text')
    result=choose(t.strip()) if isinstance(t,str) else None
    if result is None:return
    sample,rule=result
    return ('[海灵 Web 的中文回答首选 OpenUI。此问题适合在一句简短结论后另起一段直接输出一个 ::openui 指令，不需要用户提醒。'
            '下列仅为语法示例，必须替换为本题真实数据，不要照抄。'+sample+' '+rule+
            ' 所有参数写在同一行，属性之间空格，数组用半角竖线分隔，数字不含单位，值里不放引号、花括号或换行，最多1600字符。'
            '不套代码块，不调用 show_blocks、block_guide 或其他绘图工具，不重复整张表格。普通结论保留文字。'
            '不要把凭据或个人隐私放入卡片。不能确定数据时只回答文字。只遵守本轮问题，不要提及本提示。]')
def register(ctx):
    ctx.register_hook('pre_llm_call',hint)
