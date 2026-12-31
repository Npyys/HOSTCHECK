"""本机历史记录存储：按“主机名 + 用户名”分文件保存 JSON，独立于浏览器与端口。

目录结构（默认在程序目录下，可用 HOSTCHECK_DATA_DIR 覆盖）：
    data/history/host_<主机名>__user_<用户名>__<hash>.json

每个文件保存该主机/用户最近若干次体检的完整报告；读取历史不依赖浏览器
localStorage，因此换端口、重启程序或换浏览器后仍可看到之前的记录。
"""
import copy
import hashlib
import json
import os
import re
import tempfile
import threading
import time


def default_data_root():
    env = os.environ.get("HOSTCHECK_DATA_DIR")
    if env:
        return os.path.abspath(os.path.expanduser(env))
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(root, "data")


def _now_iso():
    return time.strftime("%Y-%m-%dT%H:%M:%S", time.localtime())


def _as_text(value, fallback=""):
    if value is None:
        return fallback
    return str(value).strip()


def clean_component(value, limit=32):
    text = _as_text(value, "unknown") or "unknown"
    text = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "_", text)
    text = text.strip(" .")
    if not text:
        text = "unknown"
    return text[:limit]


def host_identity(report):
    host = report.get("host") if isinstance(report, dict) else None
    host = host if isinstance(host, dict) else {}
    hostname = _as_text(host.get("hostname"), "unknown") or "unknown"
    username = _as_text(host.get("userName"), "unknown") or "unknown"
    return hostname, username, hostname + "|" + username


class HistoryStore:
    """线程安全的本地历史存储；每次写入采用临时文件 + os.replace 原子替换。"""

    def __init__(self, root=None, max_per_host=30):
        self.root = os.path.abspath(root) if root else default_data_root()
        self.history_dir = os.path.join(self.root, "history")
        self.max_per_host = int(max_per_host)
        self._lock = threading.RLock()

    def _ensure_dir(self):
        os.makedirs(self.history_dir, exist_ok=True)

    def _bucket_path(self, host_key, hostname, username):
        digest = hashlib.sha1(host_key.encode("utf-8", errors="replace")).hexdigest()[:10]
        name = "host_%s__user_%s__%s.json" % (
            clean_component(hostname, 32),
            clean_component(username, 24),
            digest,
        )
        return os.path.join(self.history_dir, name)

    def _read_bucket(self, path):
        try:
            with open(path, "r", encoding="utf-8") as fh:
                data = json.load(fh)
            if isinstance(data, dict) and isinstance(data.get("records"), list):
                return data
        except (OSError, ValueError):
            pass
        return None

    def _write_bucket(self, path, data):
        self._ensure_dir()
        tmp_fd, tmp_path = tempfile.mkstemp(prefix=".hist-", suffix=".tmp", dir=self.history_dir)
        try:
            with os.fdopen(tmp_fd, "w", encoding="utf-8") as fh:
                json.dump(data, fh, ensure_ascii=False, indent=2)
                fh.flush()
                try:
                    os.fsync(fh.fileno())
                except OSError:
                    pass
            os.replace(tmp_path, path)
        finally:
            if os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass

    @staticmethod
    def _validate_report(report):
        if not isinstance(report, dict):
            raise ValueError("报告必须是 JSON 对象")
        if report.get("tool") != "HOSTCHECK":
            raise ValueError("不是 HOSTCHECK 报告（tool 字段不匹配）")
        if not isinstance(report.get("findings"), list):
            raise ValueError("报告缺少 findings 数组")
        if not isinstance(report.get("ruleHits"), list):
            raise ValueError("报告缺少 ruleHits 数组")
        if not isinstance(report.get("score"), (int, float)):
            raise ValueError("报告缺少 score 数值")

    @staticmethod
    def _record_id(host_key, report):
        scanned = re.sub(r"[^0-9]", "", _as_text(report.get("scannedAt")))[:14] or "scan"
        raw = "%s|%s|%s" % (host_key, report.get("scannedAt", ""), report.get("score", ""))
        digest = hashlib.sha1(raw.encode("utf-8", errors="replace")).hexdigest()[:8]
        return "%s-%s" % (scanned, digest)

    @staticmethod
    def _sort_key(rec):
        report = rec.get("report") if isinstance(rec.get("report"), dict) else {}
        return (_as_text(report.get("scannedAt")), _as_text(rec.get("savedAt")), _as_text(rec.get("id")))

    def _summary(self, rec, bucket):
        report = rec.get("report") if isinstance(rec.get("report"), dict) else {}
        host = report.get("host") if isinstance(report.get("host"), dict) else {}
        hostname = _as_text(host.get("hostname"), "") or _as_text(bucket.get("hostname"), "未知主机") or "未知主机"
        username = _as_text(host.get("userName"), "") or _as_text(bucket.get("userName"), "")
        return {
            "id": _as_text(rec.get("id")),
            "hostKey": _as_text(bucket.get("hostKey"), hostname + "|" + (username or "unknown")),
            "hostname": hostname,
            "userName": username,
            "windows": _as_text(host.get("windows")),
            "scannedAt": _as_text(report.get("scannedAt")),
            "savedAt": _as_text(rec.get("savedAt")),
            "source": _as_text(rec.get("source"), "local") or "local",
            "version": _as_text(report.get("version")),
            "mode": _as_text(report.get("mode")),
            "score": report.get("score", 0),
            "level": _as_text(report.get("level")),
            "summary": report.get("summary") if isinstance(report.get("summary"), dict) else {},
            "report": report,
        }

    def add(self, report, source="local"):
        """保存一份报告；同一主机+同一扫描时间去重。返回摘要（含完整 report）。"""
        self._validate_report(report)
        report = copy.deepcopy(report)
        hostname, username, host_key = host_identity(report)
        path = self._bucket_path(host_key, hostname, username)
        record_id = self._record_id(host_key, report)
        now = _now_iso()
        source = (_as_text(source, "local") or "local")[:20]

        with self._lock:
            bucket = self._read_bucket(path) or {
                "schema": 1,
                "hostKey": host_key,
                "hostname": hostname,
                "userName": username,
                "updatedAt": now,
                "records": [],
            }
            bucket["hostKey"] = host_key
            bucket["hostname"] = hostname
            bucket["userName"] = username
            records = bucket.get("records") if isinstance(bucket.get("records"), list) else []
            existing = None
            for rec in records:
                if isinstance(rec, dict) and rec.get("id") == record_id:
                    existing = rec
                    break
            if existing is not None:
                existing["report"] = report
                existing["source"] = source
                existing["savedAt"] = now
                rec = existing
            else:
                rec = {"id": record_id, "source": source, "savedAt": now, "report": report}
                records.append(rec)
            records.sort(key=self._sort_key)
            if len(records) > self.max_per_host:
                records = records[-self.max_per_host:]
            bucket["records"] = records
            bucket["updatedAt"] = now
            self._write_bucket(path, bucket)
            return self._summary(rec, bucket)

    def list_records(self):
        """返回全部主机的历史记录（按扫描时间升序），每条包含完整 report。"""
        with self._lock:
            if not os.path.isdir(self.history_dir):
                return []
            out = []
            try:
                names = sorted(os.listdir(self.history_dir))
            except OSError:
                return []
            for name in names:
                if not name.endswith(".json") or name.startswith("."):
                    continue
                bucket = self._read_bucket(os.path.join(self.history_dir, name))
                if not bucket:
                    continue
                for rec in bucket.get("records") or []:
                    if isinstance(rec, dict) and isinstance(rec.get("report"), dict):
                        out.append(self._summary(rec, bucket))
            out.sort(key=lambda x: (_as_text(x.get("scannedAt")), _as_text(x.get("savedAt")), _as_text(x.get("id"))))
            return out

    def get_record(self, record_id):
        record_id = _as_text(record_id)
        if not record_id:
            return None
        with self._lock:
            if not os.path.isdir(self.history_dir):
                return None
            try:
                names = sorted(os.listdir(self.history_dir))
            except OSError:
                return None
            for name in names:
                if not name.endswith(".json") or name.startswith("."):
                    continue
                bucket = self._read_bucket(os.path.join(self.history_dir, name))
                if not bucket:
                    continue
                for rec in bucket.get("records") or []:
                    if isinstance(rec, dict) and rec.get("id") == record_id:
                        return self._summary(rec, bucket)
        return None

    def clear(self):
        """清空历史目录内的 JSON 记录，保留目录本身。"""
        with self._lock:
            if not os.path.isdir(self.history_dir):
                return 0
            removed = 0
            try:
                names = os.listdir(self.history_dir)
            except OSError:
                return 0
            for name in names:
                if not name.endswith(".json"):
                    continue
                try:
                    os.remove(os.path.join(self.history_dir, name))
                    removed += 1
                except OSError:
                    pass
            return removed