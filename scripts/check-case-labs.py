#!/usr/bin/env python3
"""Run the additional original case labs in isolated temporary directories."""
import json, pathlib, subprocess, tempfile
root=pathlib.Path(__file__).resolve().parents[1]
labs=json.loads((root/'docs/data/case-labs.json').read_text())
for key,lab in labs.items():
    with tempfile.TemporaryDirectory(prefix='unix-case-') as d:
        p=subprocess.run(['sh','-eu','-c',lab['command']],cwd=d,timeout=20,capture_output=True,text=True)
        assert p.returncode==0,(key,p.stdout,p.stderr)
        assert p.stdout.strip(),(key,'no observation')
        if key=='05-position':assert 'logical=2' in p.stdout
        elif key=='07-exit':assert p.stdout=='parent\nH',p.stdout
        elif key=='11-mutex':assert 'split=-40 complete=30' in p.stdout
        else:assert 'PASS' in p.stdout,(key,p.stdout)
        print('PASS case lab',key)
