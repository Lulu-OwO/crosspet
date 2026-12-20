# OpenClaw Presence（实验性）

在 CrossPet 设置 → 接入 AI 里接入 OpenClaw，或在源码根目录运行 `python tools/integrate.py install openclaw`。仅启用桌宠端，不修改 Gateway。

OpenClaw 端需单独审核、加载本目录的本地插件 `crosspet-presence`，配置示例：`{"agentId":"demo"}`。改成要展示的单个 agent ID。两端同用户运行，使用一致的 CROSSPET_DATA_DIR、CROSSPET_STATE_DIR（默认按系统选择）。不要与同一 agent 的旧适配器并行写入。

工具开始与回合结束时写入 current-state.json（pose、event、tool、ts）及 seen-openclaw。只映射白名单工具名，不复制参数、结果或消息。最近收到事件不代表当前在线。多会话以最近事件为准。不包含气泡、语音或额度。

在设置中撤销或执行 `python tools/integrate.py uninstall openclaw`，后续事件不再写入。插件本身由 OpenClaw 管理。

测试：源码根目录运行 `node integrations/openclaw/test.mjs`，可用 PYTHON 指定解释器。使用模拟回调和临时目录，不启动桌宠或网关。
