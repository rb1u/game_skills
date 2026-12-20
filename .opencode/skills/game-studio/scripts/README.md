# 游戏工具脚本手册

Node.js 20+，无需 npm 安装。示例在游戏根目录的 PowerShell 执行，先设置 `$s = '.\.opencode\skills\game-studio\scripts'`。输入输出使用目标项目的测试目录，不要放入发行包。只有需要查找外部技术经验时，按 [GitHub 检索说明](../references/OPEN_SOURCE.md) 使用 learn.mjs。

## 运行测试与收集日志

```powershell
node "$s\run.mjs" . 120 node --test
node "$s\analyze.mjs" log ".\game-run-示例\run.log"
```

第一条仅适用于已有 Node 测试的项目。参数依次为已有输出目录、超时秒数、实际可执行程序与参数。换成项目已验证的引擎测试入口，比如 Godot 现有测试脚本可用 `node "$s\run.mjs" . 120 godot --headless --path . --script res://tests/smoke.gd`。需自行提供 smoke.gd。不要启动会写正式存档的测试。脚本不自动隔离存档，也不模拟玩家输入。

每次生成独立 `game-run-*`，含标准输出与错误合并的 run.log、退出信息 result.json；子进程可用 GAME_TEST_OUTPUT 环境变量保存截图。超时返回 124，仅终止直接启动的进程，优先运行测试程序本体。使用引擎自带日志文件时直接传给 log。日志按 UTF-8 解析，只列前 30 条候选与总命中数，需核实上下文。

## 性能、数值和声音

```powershell
node "$s\analyze.mjs" frames frame-ms.txt 60
node "$s\analyze.mjs" stats rewards.txt
node "$s\analyze.mjs" drop 0.10 20
node "$s\analyze.mjs" wav mix.wav
```

- frames：输入单列正数帧时间（毫秒），第二参数为目标 FPS。输出帧时分位数、总帧数除以总时间的 FPS、超预算帧百分比。
- stats：同样使用空白或换行分隔的纯数字，无标题。适合实际跑局的单列数据。分位数按最近秩法。前后配置分别执行，保持样本和单位可比。
- drop：独立固定掉率，概率用小数，次数为整数。输出连续未获得概率、平均首次获得次数及 P50/P95，不适合保底或动态权重。
- wav：16 位 PCM RIFF WAV，统计各声道合并的样本峰值、RMS、满幅样本数。不是 LUFS 或真峰值。满幅样本仅提示检查削波，不替代试听。

## Windows 实机截图、无声录像与前后对照

```powershell
& "$s\record.ps1" -Title '游戏测试窗口完整标题' -Output before.png
& "$s\record.ps1" -Title '游戏测试窗口完整标题' -Output demo.mp4 -Seconds 12
& "$s\compare.ps1" before.png after.png pair.png
```

录制需 PATH 中有支持 gdigrab 与 libx264 的 FFmpeg。只指定游戏窗口，保持窗口可见，核实标题与结果；部分 GPU 窗口会黑屏，优先改用引擎截图或现有录像工具。声音另用引擎或录制软件导出。compare 使用 Windows PowerShell 5.1 和 System.Drawing，要求同尺寸原图，输出左旧右新 PNG，不覆盖已有文件。对照图不是质量评分。
