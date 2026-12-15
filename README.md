# 海灵 OpenUI

在 Hermes Webapp 里直接勾选采购清单、调整用电时长、查看开销趋势。插件根据中文问题提示模型选择合适的卡片，普通聊天仍可用文字回答。

**Hailing OpenUI** brings interactive [OpenUI](https://github.com/thesysdev/openui) cards to Hermes Webapp. It includes a Chinese intent hook, a prebuilt renderer and four local demos. No separate OpenUI Cloud account is required.

## 效果截图

这三张卡片来自插件内置示例。你可以对比两周的外卖开销、勾选已买的食材，或切换日期查看周末行程。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/overview-dark.png">
  <img src="docs/screenshots/overview.png" alt="两周外卖开销折线图、已勾选番茄和鸡蛋的购物清单，以及周日的骑行和喝茶安排" width="100%">
</picture>

[查看用电试算前后对比](#用电试算) · [安装插件](#安装)

## 安装

在运行 Hermes 的机器上执行以下命令。仓库已经包含编译好的渲染器，使用时无需安装 Node.js 依赖。

```bash
hermes plugins install imHansiy/hailing-openui
hermes plugins enable hailing-openui --no-allow-tool-override
```

1. 打开 Hermes Webapp 的「Hermes Market → 插件 → 已安装」。如未显示新插件，重新扫描或刷新页面。
2. 找到「海灵 OpenUI」，确认智能体和桌面端均已开启。不同浏览器可能需要单独打开桌面开关。
3. 进入「设置 → 插件 → 海灵 OpenUI」试用内置示例，或新建一个对话直接提问。

已在 Hermes Webapp v1.0.2 上测试。宿主需要支持 `TRANSCRIPT_DIRECTIVE_AREA`、`SandboxedFrame` 和插件 API。使用其他版本遇到加载问题时，先运行 `hermes plugins doctor hailing-openui`。旧版宿主可能需要重启 Hermes 后端才能挂载插件路由。

## 可以这样问

| 场景 | 提问示例 | 可以做什么 |
| --- | --- | --- |
| 用电试算 | 1500 瓦取暖器和 80 瓦暖脚垫，电费每度 0.6 元，每天开 6 小时，30 天多少钱？ | 拖动滑块，比较不同时长下的总价和每台设备的费用 |
| 采购清单 | 四个人吃火锅，锅和底料都有了，帮我列个买菜清单。 | 逐项勾选，查看完成进度 |
| 开销趋势 | 这周一到周五的午餐花费是 18、25、22、16、30 元，看看趋势。 | 在图表与明细之间切换 |
| 旅行安排 | 周末去成都玩两天，怎么安排行程？ | 按天切换行程标签 |

### 用电试算

把滑块从每天 **6 小时** 调到 **4 小时**，30 天的预估电费从 **170.64 元** 降到 **113.76 元**。下方的设备明细也会同步更新。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/electricity-dark.png">
  <img src="docs/screenshots/electricity.png" alt="取暖器和暖脚垫用电试算对比，左图每天使用 6 小时，右图每天使用 4 小时" width="100%">
</picture>

计算采用固定单价，默认各设备使用相同的时长并按额定功率运行。分时电价、温控和待机耗电会影响实际账单。

## 工作方式和限制

- Python 钩子为适合可视化的中文问题提供简短格式提示，由模型决定是否输出卡片。触发情况受模型、上下文及其他插件影响。
- 消息中的单行 `::openui{…}` 指令完整到达后，前端用 `@openuidev/react-ui` 0.20.5 的 `openuiChatLibrary` 在沙盒中渲染。支持预设数据格式和简短的 OpenUI Lang 组合。单卡建议控制在 1600 字符内，暂不支持逐词渲染。
- 图表、天气、清单等展示的数据来自模型和 Hermes 工具。插件不会自行查询天气或核实数值。请核对重要信息。
- 采购清单仅在当前浏览器保存勾选状态，以会话和卡片内容区分。同一会话中完全相同的清单共享进度。重新打开试算卡片时会恢复初始时长。
- 渲染器随插件分发。客户端校验其 SHA-256，卡片内禁用外部网络资源和任意工具调用。追问可填入对话框，需自行确认发送。请勿在卡片中输入密钥、密码等敏感数据。

## 开发与测试

运行时入口为根目录的 `plugin.yaml`、`__init__.py`、`desktop/plugin.js` 和 `dashboard/`。前端源码、锁文件及测试位于 `dev/`。修改源码后，请同时更新渲染器和加载器，避免校验值不一致。

```bash
cd dev
npm ci --ignore-scripts
npm run build
python3 notices.py
python3 -m unittest discover -s tests -p routing.py
```

浏览器测试需要 Python Playwright 和 Chromium。把环境变量 `CHROME` 设为本机 Chromium 可执行文件的绝对路径，再从 `dev/` 运行以下命令。测试采用本地模拟数据，无需连接真实 Hermes 账号。

```bash
python3 tests/render.py
node tests/host.mjs
python3 tests/host.py
```

`render.py` 验证试算、清单、状态恢复和标签切换。`host.py` 在模拟宿主中让第一次加载失败，检查自动重试和四个内置示例。

## 停用

关闭插件的桌面开关，再运行 `hermes plugins disable hailing-openui`。停用后，历史对话中的卡片指令可能显示为文字。

第三方依赖及许可信息见 [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt)。
