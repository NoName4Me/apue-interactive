#!/usr/bin/env python3
"""Execute original guide commands in isolated directories with time limits.
Actual output checks are intentionally separate from prose."""
import json,pathlib,subprocess,tempfile
root=pathlib.Path(__file__).resolve().parents[1]
guides=json.loads((root/'docs/data/guides.json').read_text())
expected={
'01-layers':['before 0','after 5'],'02-limits':['OPEN_MAX'],
'03-offset':["b'A' b'B' b'A'","b'A' b'E'","b'F'"],
'04-links':["1 False","0 b'old'"],'05-buffer':['XX'],
'06-calendar':['-04:00','-05:00'],'07-memory':['7 9'],
'08-fork':["10 b'B'"],'09-jobs':['group leader check 0'],
'10-masks':['done=1 blocked=1'],'11-cond':['[7]'],'12-sigfork':['spawned','status 0'],
'13-shutdown':['[0, 1, 2]'],'14-poll':["True b'A'","True b'BC'","EAGAIN","b''"],
'15-pipes':["b'X'","writer remains","EOF b''"],'16-transfer':["[b'abc', b'z'] 0"],
'17-rights':["b'B'"],'18-vmin':["b''","b'x'"],'19-pair':['tty True False','hello'],
'20-recovery':["[b'A', b'B'] valid_end 18 tail 2"],'21-uncertain':['accepted','remote effects 1']}
for key,guide in guides.items():
    with tempfile.TemporaryDirectory(prefix='unix-guide-') as tmp:
        p=subprocess.run(['sh','-eu','-c',guide['lab']],cwd=tmp,timeout=15,text=True,capture_output=True)
        assert p.returncode==0,(key,p.returncode,p.stdout,p.stderr)
        for needle in expected.get(key,[]): assert needle in p.stdout,(key,needle,p.stdout)
        print('PASS guide lab',key)
