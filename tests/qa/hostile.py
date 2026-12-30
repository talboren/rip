#!/usr/bin/env python3
"""Runs ripgit on a pseudo-terminal over repositories with hostile names, messages and authors.

Usage: tests/qa/hostile.py RIPGIT [REPORT]     REPORT keeps the HTML for tests/qa/visual.cjs.
Checks: no control or bidirectional characters reach the terminal, nothing in a name is executed, and the
browser opener gets the report path as one argument."""
import json,os,pty,re,shutil,subprocess,sys,tempfile,time,unicodedata
B=os.path.abspath(sys.argv[1]); R=tempfile.mkdtemp(); failed=0
def check(what,ok,more=''):
    global failed
    print(f"  {'pass' if ok else 'FAIL'}  {what}"+('' if ok else f' {more}')); failed+=not ok
os.makedirs(R+'/code'); os.makedirs(R+'/home'); os.makedirs(R+'/bin')
env=dict(os.environ,HOME=R+'/home',DISPLAY=':0',TERM='xterm-256color',COLUMNS='100',PATH=R+'/bin:/usr/bin:/bin'); env.pop('NO_COLOR',None)
open(R+'/bin/xdg-open','w').write('#!/bin/sh\nfor a in "$@"; do printf "<%s>" "$a"; done > '+R+'/opened\n'); os.chmod(R+'/bin/xdg-open',0o755)
evil=[b'</script><script>window.PWN=1</script>',b'<img src=x onerror=window.PWN=1>',b'$(touch '+R.encode()+b'/pwned)`touch pwned2`;id',b'--help',b'-o',b'\x1b]0;TITLE\x07\x1b[2J\x1b]8;;http://evil.example\x1b\\link',b'\x1b]52;c;cm0gLXJm\x07clip',b'a\x9b31mC1',b'c1\xc2\x9b31m\xc2\x9d0;x\xc2\x9c',b'bidi\xe2\x80\xaegnp.exe',b'alm\xd8\x9c\xe2\x81\xa6x',b'zwj\xe2\x80\x8d\xc2\xad\xe1\xa0\x8ehid',b'\xff\xfe bad utf8',b'x'*240,b'tab\tcr\rnl\nend',b'javascript:alert(1)',b'__RIP_DATA__',b'\xe2\x80\xa8ls\xe2\x80\xa9ps',b'<!--<script>',b"'\"><svg onload=PWN=1>",b'\x1bPq#0;2;0;0;0\x1b\\dcs',b'\x1b\x1b[31mdouble',b'\x1b[3\x1b[1mnest']
t=1772366400
for i,e in enumerate(evil):
    name=e.replace(b'/',b'_')[:240]; d=os.path.join(R.encode(),b'code',name)
    subprocess.run([b'git',b'init',b'-q',b'-b',b'main',b'--',d],check=True,env=env)
    who=e.replace(b'<',b'(').replace(b'>',b')').replace(b'\n',b' ').replace(b'\0',b'')
    s=b'commit refs/heads/main\nauthor '+who+b' <maya@example.com> %d +0000\ncommitter x <maya@example.com> %d +0000\ndata %d\n%s\n'%(t+i,t+i,len(e),e)
    subprocess.run([b'git',b'-C',d,b'fast-import',b'--quiet',b'--force'],input=s,check=True,env=env)
open(R+'/home/.gitconfig','w').write('[user]\n\temail = maya@example.com\n')
def tty(args,cwd=None):
    pid,fd=pty.fork()
    if not pid:
        if cwd: os.chdir(cwd)
        os.execve(args[0],args,env)
    out=b''
    while True:
        try: c=os.read(fd,65536)
        except OSError: break
        if not c: break
        out+=c
    return os.waitstatus_to_exitcode(os.waitpid(pid,0)[1]),out
def bad(out):
    s=re.sub(rb'\x1b\[(\d+(;\d+)*)?m|\r\x1b\[K|\r  Reading \d+ of \d+',b'',out).replace(b'\r\n',b'\n').decode('utf8','replace')
    return sorted({f'U+{ord(c):04X}' for c in s if c not in '\n\u200d\u00ad\u180e' and unicodedata.category(c) in('Cc','Cf','Zl','Zp')})

odd=os.path.join(R,'home','--x $(id);"q\'<b>.html'); code,out=tty([B,R+'/code','--output',odd]); time.sleep(.5)
check('the scan finishes',code==0,code); check('the terminal gets no control characters',not bad(out),bad(out))
check('the browser gets the path as one argument',os.path.exists(R+'/opened') and open(R+'/opened').read()==f'<{odd}>')
check('no name was run as a command',not any('pwn' in f for f in os.listdir(R)) and not os.path.exists('pwned2'))
if len(sys.argv)>2: shutil.copy(odd,sys.argv[2])
seen=set()
for e in evil:
    d=os.path.join(R.encode(),b'code',e.replace(b'/',b'_')[:240])
    for a in ([b'mark',d,b'finished'],[b'mark',d,b'clear'],[d+b'-missing'],[b'--'+e]): seen.update(bad(tty([B.encode(),*a])[1]))
check('mark and error messages carry no control characters',not seen,seen)
j=json.loads(subprocess.run([B,R+'/code','--json'],env=env,capture_output=True).stdout); left=sum(x['count'] for x in j['scan']['skipped'])
check('every repository is listed or counted as left out',len(j['projects'])+left==len(evil),f"{len(j['projects'])} listed, {left} left out, {len(evil)} on disk")
os.remove(R+'/home/.gitconfig'); c,o=tty([B,R+'/code']); check('author suggestions carry no control characters',c==1 and not bad(o),bad(o))
shutil.rmtree(R); sys.exit(bool(failed))
