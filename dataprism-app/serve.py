#!/usr/bin/env python3
"""DataPrism launcher. Serves the app and, if you run a local AI server (Ollama, LM Studio,
llama.cpp), forwards /ai/v1/* to it so the browser needs no special settings.
Needs only Python 3.8+. No internet needed.

  python serve.py                 open the app on this computer
  python serve.py --lan           also let a phone on the same Wi-Fi open it
  python serve.py --ai http://127.0.0.1:1234   point at a specific AI server
"""
import argparse, http.client, json, mimetypes, os, socket, sys, threading, urllib.parse, webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
AI_CANDIDATES = ["http://127.0.0.1:11434", "http://127.0.0.1:1234", "http://127.0.0.1:8080"]
mimetypes.add_type("application/manifest+json", ".webmanifest")
mimetypes.add_type("text/javascript", ".js")
UPSTREAM = {"url": None, "fixed": False}


def probe(base, timeout=1.5):
    u = urllib.parse.urlparse(base)
    try:
        c = http.client.HTTPConnection(u.hostname, u.port or 80, timeout=timeout)
        c.request("GET", "/v1/models")
        ok = c.getresponse().status == 200
        c.close()
        return ok
    except OSError:
        return False


def find_upstream():
    if UPSTREAM["fixed"]:
        return UPSTREAM["url"]
    if UPSTREAM["url"] and probe(UPSTREAM["url"], 0.6):
        return UPSTREAM["url"]
    for cand in AI_CANDIDATES:
        if probe(cand):
            UPSTREAM["url"] = cand
            return cand
    return UPSTREAM["url"]


class Handler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.0"          # streamed replies end when the connection closes

    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        if self.path.split("?")[0].endswith(("sw.js", "index.html", "/")):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        if "/ai/" not in (self.path or ""):
            super().log_message(fmt, *args)

    def _json(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _proxy(self):
        path = urllib.parse.urlparse(self.path)
        upstream_path = path.path[3:] + ("?" + path.query if path.query else "")   # strip "/ai"
        if not upstream_path.startswith("/v1/"):
            return self._json(404, {"error": "Only /ai/v1/... is forwarded."})
        base = find_upstream()
        if not base:
            return self._json(502, {"error": "No local AI server found. Start Ollama or LM Studio first."})
        u = urllib.parse.urlparse(base)
        body = None
        if self.command == "POST":
            n = int(self.headers.get("Content-Length") or 0)
            body = self.rfile.read(n) if n else b""
        try:
            c = http.client.HTTPConnection(u.hostname, u.port or 80, timeout=600)
            hdrs = {"Content-Type": self.headers.get("Content-Type", "application/json"), "Accept": self.headers.get("Accept", "*/*")}
            c.request(self.command, upstream_path, body=body, headers=hdrs)
            r = c.getresponse()
        except OSError as e:
            return self._json(502, {"error": f"The AI server did not answer: {e}"})
        self.send_response(r.status)
        self.send_header("Content-Type", r.getheader("Content-Type", "application/json"))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Accel-Buffering", "no")
        self.end_headers()
        try:
            while True:
                chunk = r.read1(8192)
                if not chunk:
                    break
                self.wfile.write(chunk)
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            pass
        finally:
            c.close()

    def do_GET(self):
        if self.path.startswith("/ai/"):
            return self._proxy()
        return super().do_GET()

    def do_POST(self):
        if self.path.startswith("/ai/"):
            return self._proxy()
        self._json(405, {"error": "POST is only used for /ai/."})


def lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("10.255.255.255", 1))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except OSError:
        return None


def main():
    ap = argparse.ArgumentParser(description="DataPrism launcher")
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--lan", action="store_true", help="listen on your Wi-Fi so a phone can open the app")
    ap.add_argument("--ai", help="address of your AI server, e.g. http://127.0.0.1:11434")
    ap.add_argument("--no-browser", action="store_true")
    a = ap.parse_args()
    if a.ai:
        UPSTREAM.update(url=a.ai.rstrip("/"), fixed=True)
    host = "0.0.0.0" if a.lan else "127.0.0.1"
    try:
        srv = ThreadingHTTPServer((host, a.port), Handler)
    except OSError:
        print(f"Port {a.port} is busy. Try:  python serve.py --port {a.port + 1}")
        sys.exit(1)
    url = f"http://localhost:{a.port}/"
    print("\nDataPrism is running.\n")
    print(f"  On this computer:  {url}")
    if a.lan:
        ip = lan_ip()
        if ip:
            print(f"  On your phone:     http://{ip}:{a.port}/   (same Wi-Fi)")
        print("  Note: with --lan, anyone on your Wi-Fi can open the app and use your AI server.")
    ai = find_upstream()
    print(f"  Local AI server:   {ai if ai and probe(ai) else 'not found yet (start Ollama or LM Studio; the app will find it)'}")
    print("\nPress Ctrl+C to stop.\n")
    if not a.no_browser:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
