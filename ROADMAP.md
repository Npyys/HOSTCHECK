# 路线图

v1.0.0 已冻结核心功能。后续迭代以真实 Issue、用户反馈和可复现问题为依据，不为了增加数量堆叠功能，也不改变“只检查、不修复”的定位。

## 近期：v1.0.x 稳定维护

- 修复 Windows 10 / 11 不同版本上的采集兼容性问题。
- 根据误报、漏报反馈校准规则条件与严重等级。
- 完善规则说明、误报说明与只读人工复核步骤。
- 补充回归夹具与 CI 检查，保持核心功能可复现。

## 中期：v1.1 体验与可解释性

以下方向按反馈优先级选择，不承诺固定时间表：

- 报告与风险明细的阅读、筛选和对比体验。
- 历史记录趋势展示与多次报告对比。
- 文档、FAQ 与英文说明的持续补充。

## 明确不做

- 不自动修复、不修改注册表、不结束进程、不删除文件。
- 不联网查杀、不上传主机信息、不加入遥测。
- 不支持 Windows 7、macOS 或 Linux。
- 不引入第三方 Python 运行依赖。

## 反馈方式

- GitHub Issues：提交误报、漏报、兼容性问题或文档建议；请注明 Windows 版本、运行权限、规则编号和脱敏后的证据截图。
- Pull Request：欢迎修复缺陷、补充规则说明和测试样例，提交前请先阅读现有规则与检测边界。

---

# Roadmap

Core features are frozen for v1.0.0. Later work is driven by real issues, user feedback and reproducible problems. The project does not add features for quantity and keeps its read-only, check-only positioning.

## Near term: v1.0.x maintenance

- Fix collection compatibility issues across Windows 10 / 11 builds.
- Calibrate rule conditions and severity levels from false-positive and false-negative reports.
- Improve rule descriptions, false-positive notes and read-only manual verification steps.
- Expand regression fixtures and CI checks to keep core behavior reproducible.

## Mid term: v1.1 usability and explainability

Directions are chosen by feedback priority; no fixed schedule is promised:

- Reading, filtering and comparison experience for reports and findings.
- History trends and comparison across multiple reports.
- Ongoing improvements to documentation, FAQ and English notes.

## Explicitly out of scope

- No auto-fix, no registry changes, no process termination and no file deletion.
- No cloud scanning, no upload of host information and no telemetry.
- No support for Windows 7, macOS or Linux.
- No third-party Python runtime dependencies.

## Feedback

- GitHub Issues: report false positives, false negatives, compatibility problems or documentation suggestions. Include Windows version, privilege level, rule ID and redacted evidence screenshots.
- Pull Requests: bug fixes, rule notes and test fixtures are welcome. Please check the existing rules and scope first.