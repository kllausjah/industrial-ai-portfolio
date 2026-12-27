# 判断力笔记

用一条小记录来区分事实、解释和反证，再留下一个可验证的预测。记录不是诊断工具，AI 不替你做选择。

## 在 Windows 上使用

1. 解压整个 ZIP，不要只从压缩包内双击。
2. **先试用、不装东西：**用 Edge 或 Chrome 打开「判断力笔记-离线版.html」，点「试用一条示例」。这份文件不调用 AI。
3. **用 AI：**装有 Python 3.9 或以上时，双击 `Start-AI.cmd`。在本机窗口输入服务商提供的 API 地址、模型名、API 密钥。模型名不要填账号或密码。退出后，密钥不保留。
4. 浏览器打开 `http://127.0.0.1:8765`。写笔记，点「请 AI 复核」，在预览里删掉敏感内容，确认后才发送。用完关闭启动窗口即可。若之前开了 `Start.cmd`，先关闭再运行 `Start-AI.cmd`。

不接 AI 也可以运行 `Start.cmd`。macOS / Linux 用 `python3 server.py --open`，连接 AI 用 `python3 server.py --configure --open`。没有第三方 Python 依赖。若浏览器未自动打开，复制终端显示的本机地址。

## 接口

支持 OpenAI 兼容的 Chat Completions（非仅支持 Responses 的服务）。示例地址：[OpenAI](https://developers.openai.com/api/reference/overview/) `https://api.openai.com/v1`；[DeepSeek](https://api-docs.deepseek.com/) `https://api.deepseek.com`。也可填以 `/chat/completions` 结尾的完整接口。模型名按服务商后台填写。接口可能收费，订阅会员不等于已经开通 API。可在启动前设置环境变量 `META_API_BASE`、`META_API_MODEL`、`META_API_KEY`。不要把密钥写进笔记、网页或备份。

只启用本机监听；默认不让同一 Wi-Fi 的其他设备访问。用户点击明确发送后，本机程序才把预览中的文字及固定的复核指令发给你所选服务商。服务商的数据保留、访问权限及计费以你的设置和条款为准。密钥只在进程内使用，不传给界面。笔记默认保存在当前浏览器的本地存储，**未加密、不自动跨设备同步**；API 复核结果临时显示，不随笔记保存。离线 HTML、本机地址、不同设备和浏览器的笔记相互独立，想迁移就用「导出备份／导入备份」。JSON 只在本地下载，同 ID 导入会跳过，不覆盖现有记录。

## 预测的分数

预测须是到了某日能回答「发生／没发生」的事件。首次保存后锁定原始预测、验证日和概率。只有明确结果计分：例如预测会发生的概率为 60%，最后没发生，该条 Brier 分数是 `(0.60−0)²=0.36`，越小越好。「无法确认」不计分。样本少，先把分数当复盘提示。

## 校验

软件带有测试：`python -m unittest -v` 验证本机 HTTP 及模拟 AI 服务；安装了 Node 时，`node test_logic.js` 验证预测锁定、分数和备份逻辑。没有使用任何真实 API 密钥做测试。
