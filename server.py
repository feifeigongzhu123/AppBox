#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
AppBox 本地预览服务器（只读）
------------------------------
只负责把静态文件发给浏览器，没有任何上传、写入或删除接口。

    python server.py

默认端口 8080，可用环境变量 PORT 修改。
"""

import mimetypes
import os
import socket
import sys
import threading
import urllib.parse
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE = Path(__file__).resolve().parent


def lan_ip() -> str:
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        sock.connect(("8.8.8.8", 80))
        ip = sock.getsockname()[0]
        sock.close()
        return ip
    except Exception:
        return "127.0.0.1"


def safe_join(root: Path, relative: str) -> Path:
    candidate = (root / relative).resolve()
    root = root.resolve()
    if candidate != root and root not in candidate.parents:
        raise ValueError("illegal path")
    return candidate


class Handler(BaseHTTPRequestHandler):
    server_version = "AppBox/2.0"
    protocol_version = "HTTP/1.1"

    def do_GET(self):
        try:
            parsed = urllib.parse.urlparse(self.path)
            path = urllib.parse.unquote(parsed.path)

            if path in ("/", "/index.html"):
                return self.serve(BASE / "index.html")

            if path.startswith("/assets/"):
                return self.serve(safe_join(BASE / "assets", path[len("/assets/"):]))

            if path.startswith("/apps/"):
                rest = path[len("/apps/"):]
                if not rest or rest.endswith("/"):
                    rest += "index.html"
                return self.serve(safe_join(BASE / "apps", rest))

            if path.startswith("/files/"):
                return self.serve(safe_join(BASE / "files", path[len("/files/"):]))

            if path == "/data/apps.json":
                return self.serve(BASE / "data" / "apps.json")

            return self.not_found()

        except ValueError:
            return self.not_found()
        except Exception:
            self.send_error(500)

    def serve(self, target: Path):
        if target.is_dir():
            target = target / "index.html"
        if not target.is_file():
            return self.not_found()

        ctype = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
        if target.suffix == ".json":
            ctype = "application/json; charset=utf-8"
        elif target.suffix in (".js", ".mjs"):
            ctype = "application/javascript; charset=utf-8"
        elif target.suffix == ".css":
            ctype = "text/css; charset=utf-8"
        elif target.suffix in (".html", ".htm"):
            ctype = "text/html; charset=utf-8"

        data = target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(data)

    def not_found(self):
        body = b"404 Not Found"
        self.send_response(404)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        # 只记录失败请求，静态资源日志太吵
        status = str(args[1] if len(args) > 1 else "200")
        if status.startswith(("4", "5")):
            sys.stderr.write("[%s] %s\n" % (self.log_date_time_string(), fmt % args))


def main():
    port = int(os.environ.get("PORT", "8080"))
    server = ThreadingHTTPServer(("0.0.0.0", port), Handler)
    server.daemon_threads = True

    print()
    print("  AppBox 本地预览")
    print("  ------------------------------------------")
    print("  本机:   http://localhost:%d/" % port)
    print("  局域网: http://%s:%d/" % (lan_ip(), port))
    print("  只读模式，没有上传接口")
    print("  按 Ctrl+C 停止")
    print()

    if "--no-browser" not in sys.argv and os.environ.get("APPBOX_NO_BROWSER", "") != "1":
        threading.Timer(0.9, lambda: webbrowser.open("http://localhost:%d/" % port)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n  已停止。")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
