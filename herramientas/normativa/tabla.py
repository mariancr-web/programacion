import json,re,collections,sys
CODE=r'(?:BYG|FYQ|FISQ|FISI|QUIM)\.\d\.[A-Z](?:\.\d+)+'
DESC=r'(?:CCL|CP|STEM|CD|CPSAA|CC|CE|CCEC)\d'
def norm(s): return re.sub(r'\s+',' ',s).strip()
def join(parts):
  out=''
  for p in parts:
    p=p.strip()
    if not p: continue
    if out.endswith('-') and p[:1].islower(): out=out[:-1]+p
    else: out+=(' ' if out else '')+p
  return norm(out)
def curso(code): return re.match(r'([A-Z]+)\.(\d)',code).group(0)
def clus(xs):
  out=[]
  for x in sorted(xs):
    if not out or x-out[-1]>15: out.append(x)
  return out
def tabla(f):
  L=[l for l in json.load(open(f)) if 100<l['y']<765 and not l['t'].startswith('EAR')]
  pages=collections.defaultdict(list)
  for l in L: pages[l['p']].append(l)
  prev=None
  crit=collections.OrderedDict(); ce=collections.defaultdict(list)
  cur={}  # pair-course -> current criterio key
  cece={}
  for p in sorted(pages):
    P=pages[p]
    codes=[l for l in P if re.fullmatch(CODE+r'\.*\s*',l['t'].strip()) and l['x']>250]
    starts=[l for l in P if re.match(r'\d+\.\d+\.',l['t'].strip()) and 150<l['x']]
    if not codes: 
      prev=None; continue
    cx=clus([l['x'] for l in codes]); sx=clus([l['x'] for l in starts])
    if len(sx)!=len(cx):
      if prev and len(prev[1])==len(cx): sx=prev[1]
      else: print('WARN layout',f[-30:],p,cx,sx,file=sys.stderr); continue
    prev=(cx,sx)
    # course per pair
    pc=[]
    for i,x in enumerate(cx):
      cs=collections.Counter(curso(l['t'].strip()) for l in codes if abs(l['x']-x)<15)
      pc.append(cs.most_common(1)[0][0])
    def col(l):
      if l['x']<sx[0]-5: return ('ce',None)
      for i in range(len(sx)):
        hi = cx[i]-3
        if sx[i]-5<=l['x']<hi: return ('cr',i)
        nxt = sx[i+1]-5 if i+1<len(sx) else 9999
        if cx[i]-3<=l['x']<nxt: return ('co',i)
      return ('?',None)
    # group by (col,y)
    rows=collections.defaultdict(list)
    for l in P:
      k=col(l)
      if k[0]=='?': continue
      rows[(k, round(l['y']/3))].append(l)
    items=sorted(rows.items(), key=lambda kv:(kv[0][0][0]=='co', kv[0][1], min(l['y'] for l in kv[1])))
    for (k,_),ls in items:
      ls.sort(key=lambda l:l['x']); t=norm(' '.join(l['t'] for l in ls)); y=min(l['y'] for l in ls)
      kind,i=k
      if kind=='ce':
        for c in set(pc):
          m=re.match(r'(\d+)\.\s+(.*)',t)
          if m and not re.match(DESC,t): cece[c]=m[1]; ce[(c,m[1])]=[m[2]]
          elif cece.get(c):
            ce[(c,cece[c])].append(t)
            if re.fullmatch(r'((?:'+DESC+r')(?:\.\d)?[,\s]*)+\.?',t) and not t.rstrip().endswith(','): cece[c]=None
      elif kind=='cr':
        c=pc[i]; m=re.match(r'(\d+)\.(\d+)\.\s*(.*)',t)
        if m: cur[c]=(c,f'{m[1]}.{m[2]}'); crit[cur[c]]=dict(txt=[m[3]],sab=[],y=(p,y))
        elif c in cur: crit[cur[c]]['txt'].append(t)
      elif kind=='co':
        c=pc[i]
        for cc in re.findall(CODE,t):
          # owner: latest criterio start in this course with y<= (p,y)
          own=None
          for kk,v in crit.items():
            if kk[0]==c and v['y']<=(p,y+6): own=kk
          if own: crit[own]['sab'].append(cc)
  out=collections.defaultdict(lambda:{'ce':{},'crit':{}})
  for (c,n),v in ce.items():
    t=join(v); m=re.search(r'\s((?:'+DESC+r')[\s,\.\dA-Z]*)$',t)
    out[c]['ce'][n]={'texto':t[:m.start()].strip() if m else t,'desc':re.findall(r'[A-Z]+\d(?:\.\d)?',m[1]) if m else []}
  for (c,n),v in crit.items():
    out[c]['crit'][n]={'texto':join(v['txt']),'saberes':sorted(set(v['sab']),key=v['sab'].index)}
  return out
if __name__=='__main__':
  o=tabla(sys.argv[1])
  for c,v in o.items():
    print(c, len(v['ce']), len(v['crit']), sum(len(x['saberes']) for x in v['crit'].values()))
    for n,x in list(v['crit'].items())[:2]: print('  ',n,x['texto'][:100],x['saberes'])
    for n,x in list(v['ce'].items())[:1]: print('  CE',n,x['texto'][:100],x['desc'])
