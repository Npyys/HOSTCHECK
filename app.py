#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""电脑被黑了吗 · HOSTCHECK（Python 版）入口。

用法（在 PyCharm 中直接 Run 本文件即可）：
    python app.py                 启动本机服务并打开浏览器页面，在页面上点击「开始检查」
    python app.py --no-browser    只启动服务，不自动打开浏览器
    python app.py --json          不启动页面，直接在终端输出 JSON 报告
    python app.py --out report.json  指定报告 JSON 保存路径（默认 hostcheck-report.json）

运行环境：Windows 10 / 11，Python 3.10+，仅使用标准库，无需安装第三方依赖。
全部采集为只读操作：不写注册表、不结束进程、不修改系统配置、不访问网络。
"""
import argparse
import json
import os
import sys
import threading
import time
import webbrowser

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

from hostcheck import __version__  # noqa: E402

APP_NAME = "HOSTCHECK"
PRODUCT = "电脑被黑了吗"
PAGE_FILE = os.path.join(HERE, "html", "index.html")


def _fix_console():
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass


def _require_windows():
    if os.name != "nt":
        print("HOSTCHECK 的本机采集仅支持 Windows 10 / 11。当前系统：%s" % os.name, file=sys.stderr)
        sys.exit(2)


def load_page_html():
    with open(PAGE_FILE, "r", encoding="utf-8") as fh:
        return fh.read()


def run_scan(out_path=None):
    """执行一次真实采集 + 规则判定 + 报告组装，并按需写入 JSON 文件。返回报告字典。"""
    from hostcheck import collect, report as report_mod
    from hostcheck.engine import evaluate

    snap = collect.collect()
    findings, hits = evaluate(snap)
    rep = report_mod.build_report(snap, findings, hits, __version__, mode="live（真实采集）")
    if out_path:
        try:
            with open(out_path, "w", encoding="utf-8") as fh:
                json.dump(rep, fh, ensure_ascii=False, indent=2)
        except OSError as exc:
            print("警告：报告文件写入失败（%s）：%s" % (out_path, exc), file=sys.stderr)
    return rep


def _environment_info():
    """检查前环境自检信息：Python 版本、系统版本、架构与是否管理员。"""
    import platform
    elevated = False
    try:
        import ctypes
        elevated = bool(ctypes.windll.shell32.IsUserAnAdmin())
    except Exception:
        pass
    os_label = platform.system() + " " + platform.release()
    try:
        ver = sys.getwindowsversion()
        if ver.build >= 22000:
            os_label = "Windows 11（Build %s）" % ver.build
        elif ver.major == 10:
            os_label = "Windows 10（Build %s）" % ver.build
    except Exception:
        pass
    return {
        "python": platform.python_version(),
        "os": os_label,
        "arch": platform.machine(),
        "elevated": elevated,
    }


def main():
    _fix_console()
    ap = argparse.ArgumentParser(description="电脑被黑了吗 · HOSTCHECK（只读本机体检）")
    ap.add_argument("--version", action="store_true", help="输出版本号")
    ap.add_argument("--json", action="store_true", help="不启动页面，直接在终端输出 JSON 报告")
    ap.add_argument("--out", default="hostcheck-report.json", help="报告 JSON 保存路径（默认 hostcheck-report.json）")
    ap.add_argument("--port", type=int, default=0, help="本机页面服务端口（默认随机空闲端口，仅监听 127.0.0.1）")
    ap.add_argument("--no-browser", action="store_true", help="启动服务但不自动打开浏览器")
    args = ap.parse_args()

    if args.version:
        print("%s %s" % (APP_NAME, __version__))
        return

    _require_windows()

    out_path = args.out if os.path.isabs(args.out) else os.path.join(HERE, args.out)

    if args.json:
        t0 = time.time()
        rep = run_scan(out_path)
        try:
            from hostcheck.history import HistoryStore
            HistoryStore().add(rep, source="cli")
        except Exception as exc:  # noqa: BLE001
            print("警告：历史记录写入失败：%s" % exc, file=sys.stderr)
        sys.stdout.write(json.dumps(rep, ensure_ascii=False, indent=2) + "\n")
        print("\n检查完成：评分 %d / 100（%s），发现 %d 项，用时 %.1f 秒；报告已写入 %s" % (
            rep["score"], rep["level"], rep["summary"]["total"], time.time() - t0, out_path), file=sys.stderr)
        return

    from hostcheck import web
    from hostcheck.report import format_text

    try:
        page_html = load_page_html()
    except OSError as exc:
        print("找不到页面文件 %s：%s" % (PAGE_FILE, exc), file=sys.stderr)
        sys.exit(1)
    for sub in ("css/styles.css", "js/main.js"):
        if not os.path.isfile(os.path.join(HERE, sub)):
            print("缺少页面资源 %s，请确认 html/、css/、js/ 与 app.py 位于同一目录。" % sub, file=sys.stderr)
            sys.exit(1)

    def rescan():
        t0 = time.time()
        rep = run_scan(out_path)
        print(format_text(rep), end="", flush=True)
        print("（本次检查用时 %.1f 秒，报告已写入 %s）\n" % (time.time() - t0, out_path), flush=True)
        return rep

    state = web.AppState(__version__, page_html, rescan_fn=rescan, report=None, static_root=HERE,
                         environment=_environment_info())
    httpd, url = web.build_server(state, args.port)

    print("电脑被黑了吗 · HOSTCHECK v%s（Python 版）" % __version__)
    print("本机页面：%s" % url)
    print("服务仅监听 127.0.0.1，不对外网开放；请在浏览器页面点击「开始检查」。")
    print("首次启动不会自动采集；关闭本窗口或按 Ctrl+C 结束服务。\n")

    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    if not args.no_browser:
        try:
            webbrowser.open(url)
        except Exception:
            print("未能自动打开浏览器，请手动在浏览器访问：%s" % url)
    try:
        while True:
            time.sleep(3600)
    except KeyboardInterrupt:
        print("\n已停止本机服务。")
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    main()