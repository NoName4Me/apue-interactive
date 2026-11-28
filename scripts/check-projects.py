#!/usr/bin/env python3
import os, pathlib, pty, select, signal, socket, struct, subprocess, sys, tempfile, time, json, urllib.request, urllib.error
ROOT=pathlib.Path(__file__).resolve().parents[1]
def run(cmd,cwd,**kw):
    return subprocess.run([str(x) for x in cmd],cwd=cwd,timeout=8,check=True,capture_output=True,text=True,**kw)
def cc(src,out):
    run(["cc","-std=c11","-Wall","-Wextra","-Werror",src,"-o",out],out.parent)
def read_exact(sock,n):
    result=b""
    while len(result)<n:
        data=sock.recv(n-len(result))
        if not data: raise AssertionError("unexpected EOF")
        result+=data
    return result
def start(cmd,cwd):
    p=subprocess.Popen([str(x) for x in cmd],cwd=cwd,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
    if not select.select([p.stdout],[],[],8)[0]:
        p.kill();p.wait();raise AssertionError("service start timeout")
    line=p.stdout.readline().strip()
    if not line.startswith("PORT="):
        p.kill();p.wait();raise AssertionError("unexpected start: "+line)
    return p,int(line[5:])
def stop(p):
    if p.poll() is None:
        p.terminate()
        try: p.wait(5)
        except subprocess.TimeoutExpired: p.kill();p.wait()
    p.stdout.close();p.stderr.close()
with tempfile.TemporaryDirectory() as tmp:
    d=pathlib.Path(tmp)
    sh=d/"unixsh";cc(ROOT/"docs/projects/shell/shell.c",sh)
    out=run([sh],d,input="printf hello | wc -c\nprintf works\nexit\n")
    assert "5" in out.stdout and "works" in out.stdout,out
    # Real PTY job control: child shell owns controlling terminal; verify stop/restart.
    pid,fd=pty.fork()
    if pid==0:
        os.execv(str(sh),[str(sh)])
    def until(token):
        data=b"";deadline=time.monotonic()+6
        while token not in data and time.monotonic()<deadline:
            if select.select([fd],[],[],max(0,deadline-time.monotonic()))[0]:
                try: chunk=os.read(fd,4096)
                except OSError: break
                if not chunk: break
                data+=chunk
        assert token in data,(token,data)
        return data
    reaped=False
    try:
        until(b"unix$ ")
        os.write(fd,b"sleep 10\n")
        time.sleep(.15)
        os.write(fd,b"\x1a")
        until(b"stopped")
        os.write(fd,b"fg %1\n")
        time.sleep(.15)
        os.write(fd,b"\x03")
        until(b"unix$ ")
        os.write(fd,b"exit\n")
        deadline=time.monotonic()+5
        while True:
            got,st=os.waitpid(pid,os.WNOHANG)
            if got:
                reaped=True
                break
            assert time.monotonic()<deadline,"shell failed to exit"
            time.sleep(.03)
    finally:
        os.close(fd)
        if not reaped:
            try: os.kill(pid,signal.SIGKILL)
            except ProcessLookupError: pass
            try: os.waitpid(pid,0)
            except ChildProcessError: pass
    print("PASS shell: pipeline and PTY stop/foreground")
    tcp=d/"server";cc(ROOT/"docs/projects/tcp/server.c",tcp)
    p,port=start([tcp,"0"],d)
    try:
        with socket.create_connection(("127.0.0.1",port),timeout=4) as s:
            f=struct.pack("!I",3)+b"abc"
            s.sendall(f[:2]);s.sendall(f[2:]+f)
            assert read_exact(s,len(f)*2)==f*2
            s.shutdown(socket.SHUT_WR);assert s.recv(1)==b""
        with socket.create_connection(("127.0.0.1",port),timeout=4) as bad:
            bad.sendall(struct.pack("!I",1025))
            assert bad.recv(1)==b""
        with socket.create_connection(("127.0.0.1",port),timeout=4) as slow:
            slow.sendall(struct.pack("!I",10)+b"a")
            with socket.create_connection(("127.0.0.1",port),timeout=4) as fast:
                fast.sendall(f);assert read_exact(fast,len(f))==f
    finally: stop(p)
    print("PASS TCP: split/coalesced frames, half-close, oversize, slow peer")
    kv=d/"kv";cc(ROOT/"docs/projects/kv/kv.c",kv)
    run([kv,"put","a","one"],d);run([kv,"put","empty",""],d)
    assert run([kv,"get","a"],d).stdout=="one\n"
    assert run([kv,"get","empty"],d).stdout=="\n"
    run([kv,"put","a","two"],d);assert run([kv,"get","a"],d).stdout=="two\n"
    with open(d/"store.ukv","ab") as f:f.write(b"UKV1\x00")
    assert run([kv,"get","a"],d).stdout=="two\n"
    run([kv,"put","b","three"],d);assert run([kv,"get","b"],d).stdout=="three\n"
    run([kv,"del","a"],d)
    assert subprocess.run([kv,"get","a"],cwd=d,timeout=4).returncode==3
    with open(d/"store.ukv","r+b") as f:f.seek(20);f.write(b"Z")
    assert subprocess.run([kv,"list"],cwd=d,timeout=4,capture_output=True).returncode!=0
    print("PASS KV: update, empty, tombstone, truncated tail and corruption")
    spool=ROOT/"docs/projects/spool/spool.py";root=d/"spool"
    p,port=start([sys.executable,spool,"--root",root,"serve"],d)
    base=f"http://127.0.0.1:{port}"
    try:
        result=json.loads(run([sys.executable,spool,"submit",base,"job","demo"],d).stdout)
        assert result["state"]=="queued"
        fail=subprocess.run([sys.executable,spool,"--root",root,"work","--lose-reply"],cwd=d,timeout=5)
        assert fail.returncode==75
        assert json.loads(run([sys.executable,spool,"status",base,"job"],d).stdout)["state"]=="running"
        assert json.loads(run([sys.executable,spool,"--root",root,"recover"],d).stdout)==[{"id":"job","state":"accepted"}]
        assert json.loads(run([sys.executable,spool,"submit",base,"job","demo"],d).stdout)["state"]=="accepted"
        req=urllib.request.Request(base+"/jobs",data=b'{"id":"job","payload":"different"}',headers={"Content-Type":"application/json"})
        try: urllib.request.urlopen(req,timeout=4);raise AssertionError("conflict accepted")
        except urllib.error.HTTPError as e: assert e.code==409
        assert len(list((root/"mock-remote").glob("*.json")))==1
    finally: stop(p)
    print("PASS spool: durable submit, crash after remote commit, recovery, idempotency conflict")

