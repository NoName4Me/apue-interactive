#!/usr/bin/env python3
"""Original local job service with durable publication and a mock remote.
No real printer, no IPP claim, no production authorization. Loopback only.
Use a private trusted directory. The mock remote is authoritative by job ID."""
import argparse, contextlib, fcntl, hashlib, http.server, json, os, pathlib, re
import tempfile, urllib.request, urllib.error

MAX_BODY = 65536
MAX_JOBS = 128
ID = re.compile(r"[A-Za-z0-9_-]{1,48}\Z")

def valid_id(value):
    if not isinstance(value, str) or not ID.fullmatch(value):
        raise ValueError("invalid job ID")
    return value

def digest(value):
    if not isinstance(value, str):
        raise ValueError("payload must be a string")
    data = value.encode("utf-8")
    if len(data) > MAX_BODY // 2:
        raise ValueError("payload too large")
    return hashlib.sha256(data).hexdigest()

def sync_dir(path):
    fd = os.open(path, os.O_RDONLY)
    try: os.fsync(fd)
    finally: os.close(fd)

def atomic(path, obj):
    data = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode()
    name = None
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, prefix=".tmp-", delete=False) as f:
            name = f.name
            f.write(data); f.flush(); os.fsync(f.fileno())
        os.replace(name, path)
        name = None
        sync_dir(path.parent)
    finally:
        if name is not None:
            with contextlib.suppress(FileNotFoundError): os.unlink(name)

class Store:
    def __init__(self, root):
        self.root = pathlib.Path(root)
        self.root.mkdir(mode=0o700, parents=True, exist_ok=True)
        self.jobs = self.root / "jobs"
        self.remote = self.root / "mock-remote"
        for p in (self.jobs, self.remote):
            p.mkdir(mode=0o700, exist_ok=True)
        sync_dir(self.root)

    @contextlib.contextmanager
    def locked(self):
        with open(self.root / ".lock", "a+b") as f:
            fcntl.flock(f, fcntl.LOCK_EX)
            try: yield
            finally: fcntl.flock(f, fcntl.LOCK_UN)

    def path(self, job_id):
        return self.jobs / (valid_id(job_id) + ".json")

    def remote_path(self, job_id):
        return self.remote / (valid_id(job_id) + ".json")

    def read(self, p):
        with open(p, encoding="utf-8") as f:
            return json.load(f)

    def submit(self, job_id, payload):
        job_id = valid_id(job_id)
        checksum = digest(payload)
        with self.locked():
            p = self.path(job_id)
            if p.exists():
                old = self.read(p)
                if old["digest"] != checksum:
                    raise FileExistsError("same ID, different content")
                return old
            if sum(1 for _ in self.jobs.glob("*.json")) >= MAX_JOBS:
                raise OverflowError("spool full")
            job = {"id": job_id, "digest": checksum, "payload": payload,
                   "state": "queued", "attempts": 0}
            atomic(p, job)
            return job

    def status(self, job_id):
        with self.locked():
            return self.read(self.path(job_id))

    def work(self, lose_reply=False):
        # Serializing the teaching worker with the same lock avoids reclaim
        # races. A process crash releases flock; running remains on disk.
        with self.locked():
            selected = None
            for p in sorted(self.jobs.glob("*.json")):
                j = self.read(p)
                if j["state"] == "queued":
                    selected = p, j
                    break
            if selected is None:
                return {"state": "idle"}
            p, job = selected
            job["state"] = "running"
            job["attempts"] += 1
            atomic(p, job)
            # Mock remote transaction: a stable ID is an idempotency key.
            rp = self.remote_path(job["id"])
            if rp.exists():
                record = self.read(rp)
                if record["digest"] != job["digest"]:
                    job["state"] = "failed"; atomic(p, job); return job
            else:
                atomic(rp, {"id": job["id"], "digest": job["digest"],
                            "state": "accepted"})
            if lose_reply:
                os._exit(75)  # controlled fault after remote commit, before local ack
            job["state"] = "accepted"
            atomic(p, job)
            return job

    def recover(self):
        results = []
        with self.locked():
            for p in sorted(self.jobs.glob("*.json")):
                job = self.read(p)
                if job["state"] not in ("running", "uncertain"):
                    continue
                rp = self.remote_path(job["id"])
                if rp.exists():
                    record = self.read(rp)
                    job["state"] = ("accepted" if record["digest"] == job["digest"]
                                    else "failed")
                else:
                    # Safe only because the local mock has authoritative lookup.
                    job["state"] = "queued"
                atomic(p, job)
                results.append({"id": job["id"], "state": job["state"]})
        return results

def public(job):
    return {k: v for k, v in job.items() if k != "payload"}

def serve(store, port):
    class Handler(http.server.BaseHTTPRequestHandler):
        def setup(self):
            super().setup()
            self.connection.settimeout(3)
        def send_json(self, status, value):
            data = json.dumps(value).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        def do_POST(self):
            if self.path != "/jobs":
                self.send_json(404, {"error": "unknown path"}); return
            try:
                n = int(self.headers.get("Content-Length", "-1"))
                if not 0 <= n <= MAX_BODY:
                    self.send_json(413, {"error": "invalid body length"}); return
                body = self.rfile.read(n)
                if len(body) != n: raise ValueError("incomplete body")
                req = json.loads(body)
                if not isinstance(req, dict): raise ValueError("object required")
                j = store.submit(req.get("id"), req.get("payload"))
                self.send_json(200, public(j))
            except FileExistsError: self.send_json(409, {"error": "ID conflict"})
            except OverflowError: self.send_json(503, {"error": "spool full"})
            except (ValueError, TypeError, UnicodeError): self.send_json(400, {"error": "invalid request"})
            except OSError: self.send_json(500, {"error": "storage error; outcome may be uncertain"})
        def do_GET(self):
            if not self.path.startswith("/jobs/"):
                self.send_json(404, {"error": "unknown path"}); return
            try: self.send_json(200, public(store.status(self.path[6:])))
            except (ValueError, FileNotFoundError): self.send_json(404, {"error": "not found"})
            except OSError: self.send_json(500, {"error": "storage error"})
    # Single-threaded educational server: bounded request handling, worker is a
    # separate process. This is not an internet-facing production HTTP server.
    with http.server.HTTPServer(("127.0.0.1", port), Handler) as server:
        print("PORT=" + str(server.server_port), flush=True)
        server.serve_forever()

def request(url, data=None):
    req = urllib.request.Request(url, data=None if data is None else json.dumps(data).encode(),
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=5) as response:
        return json.load(response)

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--root", default="spool")
    sub = p.add_subparsers(dest="command", required=True)
    s = sub.add_parser("serve"); s.add_argument("--port", type=int, default=0)
    s = sub.add_parser("submit"); s.add_argument("url"); s.add_argument("id"); s.add_argument("payload")
    s = sub.add_parser("status"); s.add_argument("url"); s.add_argument("id")
    s = sub.add_parser("work"); s.add_argument("--lose-reply", action="store_true")
    sub.add_parser("recover")
    a = p.parse_args()
    if a.command in ("submit", "status"):
        base = a.url.rstrip("/")
        val = request(base + "/jobs", {"id": a.id, "payload": a.payload}) if a.command == "submit" else request(base + "/jobs/" + valid_id(a.id))
    else:
        store = Store(a.root)
        if a.command == "serve": serve(store, a.port); return
        val = store.work(a.lose_reply) if a.command == "work" else store.recover()
    print(json.dumps(val, ensure_ascii=False))
if __name__ == "__main__":
    main()

