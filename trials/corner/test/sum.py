import sys,json,collections
R=[json.loads(l) for l in sys.stdin if l.startswith('[')]
print(len(R),'まるごと',sum(r[1]==1 for r in R),'%d%%'%(100*sum(r[1]==1 for r in R)/len(R)),'詰まり',sum(not r[4] for r in R),dict(collections.Counter(r[1] for r in R)))
for r in sorted(R,key=lambda r:r[1]):
    if r[1]==1: print(r[0],r[2],r[3])
