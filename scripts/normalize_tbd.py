import re,sys
s=open(sys.argv[1]).read()
def fix(m):
    t=[x.strip() for x in m.group(1).split(',')]
    macos=any(x.startswith('arm64') and x.endswith('-macos') for x in t)
    return 'targets: [ '+', '.join((['arm64-macos'] if macos else [])+[x for x in t if x=='x86_64-macos'] or ['x86_64-macos'])+' ]'
s=re.sub(r'targets:\s*\[([^\]]*)\]',fix,s)
open(sys.argv[2],'w').write(s)
