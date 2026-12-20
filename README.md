# Game Studio · 一个项目级 AI 游戏开发技能

一个入口，按任务选择 18 份开发手册和一份开源检索指南。适用于新原型、现有工程和发行前检查。

## 安装到指定游戏

需要 Node.js 20+。在游戏目录之外打开终端，将示例中的游戏路径换成已有工程的根目录。已有本仓库时可跳过克隆。去掉 `--apply` 只预览。

```powershell
git clone https://github.com/rb1u/game_skills.git
node game_skills/scripts/install.mjs "D:\Games\MyGame" --apply
```

在仓库根目录可直接运行 `node scripts/install.mjs "D:\Games\MyGame" --apply`。也可以直接把整个 [game-studio](.opencode/skills/game-studio/) 文件夹复制到游戏的 `.opencode/skills/`。**退出并重启 OpenCode**，在目标游戏目录使用。无需改全局设置或根目录 AGENTS.md。复制后的项目独立，母版改动不会自动同步。安装脚本遇到同名不同内容会停止，不覆盖文件。

**旧版迁移**：若游戏里曾安装 12 个入口，先把该套旧 `game-*` 目录备份到技能扫描目录之外，确认无自定义修改后移出原位置，再装新版。旧 `docs/game-kit/` 可作资料备份，项目自己的 `docs/` 记录继续保留。不要移动无关的同名技能。运行 `opencode debug skill` 确认这一套只显示 `game-studio`。

## 怎样用

直接说目标即可。想确保使用它，就在开头写「用 game-studio」。无需手选子技能或输入斜杠命令。

- 「把商店按钮的文字改短，检查有没有截断。」→ 局部处理，不查 GitHub。
- 「攻击感觉轻飘飘。先看录像找原因，改完用相同武器和敌人做对比。」→ 调用手感相关小节，核对接触帧、声音和受击响应。
- 「玩家说后期无聊，先判断是重复决策还是成长太慢，不要急着加系统。」→ 沿一轮真实流程诊断，再选玩法或数值手册。
- 「准备发 Demo，完整测试存档、重开和发行包，逐项报告阻塞。」→ 高风险或全流程任务扩大覆盖。

## 文件放在哪里

- [唯一入口](.opencode/skills/game-studio/SKILL.md)：任务分流与验收。小改动无需阅读专项手册。
- [专项参考](.opencode/skills/game-studio/references/)：18 份游戏开发手册和 [GitHub 按需学习](.opencode/skills/game-studio/references/OPEN_SOURCE.md)。只有联网检索需要配置 GitHub CLI。
- [项目记录空表](.opencode/skills/game-studio/templates/)：只复制需要的到目标项目。
- [工具说明](.opencode/skills/game-studio/scripts/README.md)：测试进程、日志、数值、帧时间、WAV、Windows 图片对照和可选 FFmpeg 录屏。引擎输入与存档隔离仍需项目支持。
- 顶层 `scripts/` 只保留安装和自测。在资料库执行 `node scripts/selftest.mjs --cli` 测试临时安装和工具；另加 `--online` 验证联网学习。这不是游戏本身的测试。

## 什么时候值得用

Skill 提供的是可重复的工作方法，不会改变模型或自动改善审美。普通对话也能完成相同任务；要求清楚的小改动直接说更快。反复打磨、跨会话交接、复现困难的 Bug 和发行回归更能体现它的价值。衡量是否有效，看相同问题的返工次数、复现证据与玩家实测，而不是报告长度。
