# 更新日志

本项目遵循[语义化版本](https://semver.org/lang/zh-CN/)，变更记录按 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 组织。

## 未发布

### 计划

- 根据真实问题反馈校准规则、补充误报说明并修复兼容性问题，详见 [ROADMAP.md](ROADMAP.md)。

## [1.0.0] - 2026-12-17

首个公开版本。

### 新增

- 18 条可解释规则，覆盖持久化启动、账号与登录、远程入口、网络与劫持、进程与服务、浏览器扩展、证书与防护、系统痕迹 8 类位置。
- 本机只读采集：注册表、计划任务 XML、进程与监听端口、本地管理员组、hosts、系统代理、根证书、Chrome / Edge 配置、Defender 状态与 Windows 版本。
- 本机 Web 工作台：检查前环境自检、开始检查、扫描进度、体检报告、风险明细、规则库、设置与历史记录。
- 处置后复检：记录“已处理 / 已加白 / 已确认”标记，重新采集后对比已消除、仍存在和新增项。
- 历史记录持久化：按“主机名 + 用户名”分别保存到 `data/history/`，不依赖浏览器本地存储。
- 报告导出：脱敏离线 HTML（隐藏主机名、用户名与个人目录，附 SHA-256 完整性摘要）、JSON、Markdown 处置清单、分享长图和浏览器打印 / PDF。
- 每条发现提供证据位置、判定依据、误报说明、只读人工复核步骤与处置建议。
- 一键启动脚本 `start.bat`，同时支持 PyCharm 直接运行与命令行参数（`--json`、`--port`、`--out`、`--version`）。
- 零第三方依赖，仅需 Windows 10 / 11 x64 与 Python 3.10 及以上；服务只监听 `127.0.0.1`。
- 静态在线演示、独立样例报告、界面截图、演示 GIF、中英文 README 与架构流程图。
- GitHub Actions 工作流：`ci.yml` 执行编译、语法与本地服务冒烟检查；`pages.yml` 部署 `docs/` 下的静态演示。

### 说明

- 定位为只读体检工具：不修改注册表、不结束进程、不自动修复、不联网、不上传数据。
- 普通用户权限下，R-16 的 Defender 排除项读取受限时标记为“未完成检查”，不扣分。

---

# Changelog

Versions follow [Semantic Versioning](https://semver.org/). The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

### Planned

- Rule calibration, false-positive notes and compatibility fixes driven by real issue reports. See [ROADMAP.md](ROADMAP.md).

## [1.0.0] - 2026-12-17

First public release.

### Added

- 18 explainable rules covering eight areas: startup persistence, accounts and logon, remote access, network and hijacking, processes and services, browser extensions, certificates and protection, system artifacts.
- Read-only local collection: registry, scheduled task XML, processes and listening ports, local administrators, hosts file, system proxy, root certificates, Chrome / Edge configuration, Defender state and Windows version.
- Local web workbench: pre-scan environment check, scan progress, report, findings, rule library, settings and history.
- Post-remediation recheck: mark items as handled, whitelisted or acknowledged, then compare resolved, remaining and newly added findings after a new scan.
- Persistent history stored per host and per user under `data/history/`, independent of browser local storage.
- Exports: redacted offline HTML (hides hostname, username and personal paths; includes a SHA-256 integrity digest), JSON, Markdown checklist, share image and browser print / PDF.
- Every finding includes evidence location, rule reasoning, false-positive notes, read-only manual checks and remediation advice.
- One-click `start.bat`, PyCharm support and command-line options (`--json`, `--port`, `--out`, `--version`).
- Zero third-party dependencies; requires only Windows 10 / 11 x64 and Python 3.10+. The service binds to `127.0.0.1` only.
- Static online demo, standalone sample report, screenshots, demo GIF, bilingual README and architecture diagram.
- GitHub Actions workflows: `ci.yml` runs compile, syntax and local-service smoke checks; `pages.yml` deploys the static demo under `docs/`.

### Notes

- Read-only by design: no registry writes, no process termination, no auto-fix, no network calls and no uploads.
- Under a standard user account, Defender exclusions in R-16 may be marked as not completed when access is blocked, without deducting points.