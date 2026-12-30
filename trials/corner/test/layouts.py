# レベル3: こぶの並びと曲がり角の高さを総当たりし、考えどころが残るものだけを layouts.json に書く（1分ほど）。plans は解き方なので、遊ぶ前の人は見ない
# 残す条件: 液でゆるめるこぶの選び方が2通り以上ある、片側だけこすっては解けない、液なしでは解けない
import itertools,json,collections
CA,CB=446,578
def ev(bs): return sorted(((300+24*b-(CA if s<0 else CB))-14,b,s) for b,s in bs)
def sols(bs):
    E=ev(bs); K=sorted(b for b,_ in bs); ds=sorted({0}|set(K)|{b-1 for b in K}); out=[]
    def rec(k,dL,dR,w,leans,path,wet):
        if k==len(E): out.append((wet,tuple(path))); return
        D,b,s=E[k]; reach=13.1+max(0,D-4)/24
        for nL in ds:
            if nL<dL or nL>dL and nL>reach: continue
            for nR in ds:
                if nR<dR or nR>dR and nR>reach: continue
                ww=w or wet and (dL<=wet-1<=nL or dR<=wet-1<=nR)
                if nL>=b and nR>=b: continue
                if wet==b and ww: rec(k+1,nL,nR,ww,leans,path+[(nL,nR)],wet); continue
                o,ln=(nR,1) if s<0 else (nL,-1)
                if o<b or any(l!=ln and D-d<32 for d,l in leans): continue
                rec(k+1,nL,nR,ww,leans+[(D,ln)],path+[(nL,nR)],wet)
    for wet in [None]+K: rec(0,0,0,False,[],[],wet)
    return out
import random
ok=[]; tot=0
for CA in (434,446,458):
  for CB in (566,578,590):
    for n in (4,5):
      for bs in itertools.combinations([(b,-1) for b in range(8,17)]+[(b,1) for b in range(13,17)],n):
        if len({b for b,_ in bs})<n or len({s for _,s in bs})<2: continue
        E=ev(bs)
        if E[0][0]<8: continue
        tot+=1; S=sols(bs)
        if not S: continue
        wets={w for w,_ in S}; one=any(all(p[0]==0 for p in P) or all(p[1]==0 for p in P) for _,P in S)
        if len(wets)<2 or one or None in wets: continue
        # 手順をいちばん浅くすむ解に直す
        plans=[]
        for w in sorted(wets):
            P=min((P for ww,P in S if ww==w),key=lambda P:(sum(P[-1]),sum(a+b for a,b in P)))
            ops=[];dL=dR=0;done=False
            for nL,nR in P:
                for c,o,m in (('L',dL,nL),('R',dR,nR)):
                    if not done and o<=w-1<=m: 
                        if w-1>o: ops.append(c+str(w-1))
                        ops.append(c.lower()+'5'); done=True
                    if m>o: ops.append(c+str(m))
                dL,dR=nL,nR; ops.append('*')
            plans.append(' '.join(ops))
        side=lambda s:sorted({b for b,_ in bs}|{b-1 for b,_ in bs}|{1,3,5,17 if s<0 else 16})
        ok.append(dict(A=CA,B=CB,knots=bs,wets=sorted(wets),plans=plans,stick=[(i,-1) for i in side(-1)]+[(i,1) for i in side(1)]))
print(tot,'通りのうち条件を満たす並び',len(ok),'左右を入れ替えて',len(ok)*2)
random.Random(3).shuffle(ok); json.dump(ok,open('layouts.json','w'),separators=(',',':'))
