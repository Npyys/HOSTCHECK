"""本机报告页面服务：仅监听 127.0.0.1，把体检页面与最近一次真实报告提供给浏览器。

页面首次打开时尚未采集，由用户在页面上点击「开始检查」触发 POST /api/rescan。
"""
import json
import os
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from . import __version__
from . import history as history_mod

_STATIC_MIME = {
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
}
_STATIC_DIRS = ("css", "js")


def _escape_for_script(text):
    """把 < > & 转义为 JSON 的 \\u 形式，避免报告内容提前闭合 <script>。"""
    return text.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")


class AppState:
    def __init__(self, version, page_html, rescan_fn=None, report=None, static_root=None, history=None, environment=None):
        self.version = version
        self.page_html = page_html
        self.static_root = static_root or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        self.rescan_fn = rescan_fn
        self.environment = environment or {}
        self.history = history if history is not None else history_mod.HistoryStore()
        self.report = report          # dict 或 None
        self.report_json = ""         # 已转义的紧凑 JSON 字符串
        self.lock = threading.Lock()
        self.started = time.time()
        if report is not None:
            self.set_report(report)

    def set_report(self, report):
        with self.lock:
            self.report = report
            compact = json.dumps(report, ensure_ascii=False, separators=(",", ":"))
            self.report_json = _escape_for_script(compact)

    def current_json(self):
        with self.lock:
            return self.report_json

    def read_static(self, rel_path):
        """安全读取 css/ 或 js/ 下的静态资源；拒绝目录穿越与未知类型。返回 (bytes, mime) 或 None。"""
        rel = rel_path.lstrip("/")
        parts = rel.split("/")
        if len(parts) != 2 or parts[0] not in _STATIC_DIRS or not parts[1] or parts[1].startswith("."):
            return None
        base = os.path.join(self.static_root, parts[0])
        full = os.path.abspath(os.path.join(base, parts[1]))
        if not full.startswith(os.path.abspath(base) + os.sep) or not os.path.isfile(full):
            return None
        ext = os.path.splitext(full)[1].lower()
        mime = _STATIC_MIME.get(ext)
        if not mime:
            return None
        try:
            with open(full, "rb") as fh:
                return fh.read(), mime
        except OSError:
            return None

    def render_page(self):
        rescan_ok = "true" if self.rescan_fn is not None else "false"
        head = ('<script>window.__HC_LOCAL__={"active":true,"rescan":' + rescan_ok +
                ',"version":' + json.dumps(self.version) +
                ',"env":' + json.dumps(self.environment or {}, ensure_ascii=False) + '};')
        rep = self.current_json()
        script = head + (('window.__HC_REPORT__=' + rep + ';') if rep else '') + '</script>\n'
        html = self.page_html
        idx = html.rfind("</body>")
        if idx < 0:
            return html + script
        return html[:idx] + script + html[idx:]


def make_handler(state):
    class Handler(BaseHTTPRequestHandler):
        server_version = "HostCheck/" + state.version

        def log_message(self, fmt, *args):
            # 静默常规访问日志，保持控制台干净
            pass

        def _send(self, code, body=b"", ctype="application/json; charset=utf-8"):
            if isinstance(body, str):
                body = body.encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            if body:
                self.wfile.write(body)

        def _json(self, code, obj):
            self._send(code, json.dumps(obj, ensure_ascii=False))

        def _json_body(self, limit=4 * 1024 * 1024):
            n = int(self.headers.get("Content-Length") or 0)
            if n <= 0:
                raise ValueError("请求体为空")
            if n > limit:
                raise ValueError("请求体过大")
            raw = self.rfile.read(n)
            try:
                return json.loads(raw.decode("utf-8"))
            except (UnicodeDecodeError, ValueError):
                raise ValueError("请求体不是有效的 JSON")

        def do_GET(self):
            parsed = urlparse(self.path)
            path = parsed.path
            query = parse_qs(parsed.query)
            if path in ("/", "/index.html"):
                self._send(200, state.render_page(), "text/html; charset=utf-8")
                return
            if path.startswith("/css/") or path.startswith("/js/"):
                asset = state.read_static(path)
                if asset is None:
                    self._send(404, b"Not Found", "text/plain; charset=utf-8")
                    return
                body, mime = asset
                self._send(200, body, mime)
                return
            if path == "/favicon.ico":
                self._send(204, b"", "image/x-icon")
                return
            if path == "/api/health":
                self._json(200, {"ok": True, "tool": "HOSTCHECK", "version": state.version,
                                 "uptimeSec": int(time.time() - state.started)})
                return
            if path == "/api/report":
                rep = state.current_json()
                if not rep:
                    self._json(404, {"error": "尚未检查，请先在页面点击「开始检查」"})
                    return
                self._send(200, rep)
                return
            if path == "/api/history":
                self._json(200, {"ok": True, "records": state.history.list_records(),
                                 "maxPerHost": state.history.max_per_host})
                return
            if path == "/api/history/record":
                rid = (query.get("id") or [""])[0]
                rec = state.history.get_record(rid)
                if rec is None:
                    self._json(404, {"error": "未找到该历史记录"})
                    return
                self._json(200, {"ok": True, "record": rec})
                return
            self._send(404, b"Not Found", "text/plain; charset=utf-8")

        def do_POST(self):
            parsed = urlparse(self.path)
            path = parsed.path
            if path == "/api/rescan":
                if state.rescan_fn is None:
                    self._json(409, {"error": "当前为离线页面模式，不支持本机采集；请在 Windows 上运行 python app.py。"})
                    return
                try:
                    # Content-Length 为 0，读取并丢弃可能存在的请求体
                    try:
                        n = int(self.headers.get("Content-Length") or 0)
                        if n > 0:
                            self.rfile.read(min(n, 65536))
                    except Exception:
                        pass
                    report = state.rescan_fn()
                    try:
                        state.history.add(report, source="local")
                    except Exception:
                        pass
                    state.set_report(report)
                    self._send(200, state.current_json())
                except Exception as exc:  # noqa: BLE001
                    self._json(500, {"error": "检查失败：%s" % exc})
                return
            if path == "/api/history":
                try:
                    payload = self._json_body()
                    if isinstance(payload, dict) and isinstance(payload.get("report"), dict):
                        report = payload.get("report")
                        source = payload.get("source") or "import"
                    else:
                        report = payload
                        source = "import"
                    rec = state.history.add(report, source=source)
                    self._json(200, {"ok": True, "record": rec})
                except ValueError as exc:
                    self._json(400, {"error": str(exc)})
                except Exception as exc:  # noqa: BLE001
                    self._json(500, {"error": "保存历史失败：%s" % exc})
                return
            if path == "/api/history/clear":
                try:
                    removed = state.history.clear()
                    self._json(200, {"ok": True, "removed": removed})
                except Exception as exc:  # noqa: BLE001
                    self._json(500, {"error": "清空历史失败：%s" % exc})
                return
            self._json(404, {"error": "未知接口"})

    return Handler


def build_server(state, port=0):
    """在 127.0.0.1 启动服务，返回 (httpd, url)。port=0 表示随机空闲端口。"""
    httpd = ThreadingHTTPServer(("127.0.0.1", int(port)), make_handler(state))
    httpd.daemon_threads = True
    url = "http://127.0.0.1:%d/" % httpd.server_address[1]
    return httpd, url


def default_version():
    return __version__