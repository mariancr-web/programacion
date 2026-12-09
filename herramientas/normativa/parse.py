import json,re,collections,sys
CODE=r'(?:BYG|FYQ|FISQ|FISI|QUIM)\.\d\.[A-Z](?:\.\d+)+'
def norm(s): return re.sub(r'\s+',' ',s).strip()
def join(parts):
  out=''
  for p in parts:
    p=p.strip()
    if out.endswith('-') and p[:1].islower(): out=out[:-1]+p
    else: out+=(' ' if out else '')+p
  return norm(out)
def parse(f):
  L=[l for l in json.load(open(f)) if 100<l['y']<760 and not re.fullmatch(r'\d{8}',l['t'].strip())]
  L.sort(key=lambda l:(l['p'],l['x']>250 and not re.match(r'\d+\.\d+\.',l['t']) and l['x']<400, l['y']))
  # ---- saberes
  sab={}
  bycol=collections.defaultdict(list)
  for l in L: bycol[(l['p'],l['x']//20)].append(l)
  seq=sorted(L,key=lambda l:(l['p'],l['x']//20,l['y']))
  cur=None; last=None
  for l in seq:
    t=l['t'].strip()
    m=re.match(r'('+CODE+r')\.?\s+(\S.*)',t)
    if m and l['x']<400:
      cur=m[1]; sab[cur]=[m[2]]; last=l; continue
    seguido = cur and last and not l['b'] and not re.match(CODE,t) and not re.match(r'[A-H]\. [A-ZÁÉÍÓÚ]',t) and (
      (l['p']==last['p'] and abs(l['x']-last['x'])<6 and 0<l['y']-last['y']<14) or
      (not sab[cur][-1].rstrip().endswith('.') and l['y']<170 and ((l['p']==last['p'] and l['x']>last['x']+100) or (l['p']==last['p']+1 and l['x']<100))))
    if seguido:
      sab[cur].append(t); last=l; continue
    cur=None
  sab={k:join(v) for k,v in sab.items()}
  # ---- tabla
  tab=[l for l in L if 300<0 or True]
  starts=[]; ces=[]; codes=[]; crit_lines=[]; ce_lines=[]
  for l in L:
    t=l['t'].strip()
    if re.fullmatch(CODE+r'\.*',t) and l['x']>=400: codes.append(l)
    elif 200<l['x']<400 and l['x']>200: crit_lines.append(l)
    elif l['x']<100: ce_lines.append(l)
  key=lambda l:(l['p'],l['y'])
  # criterio starts
  crits=[]
  for l in sorted(crit_lines,key=key):
    m=re.match(r'(\d+)\.(\d+)\.\s*(.*)',l['t'].strip())
    if m: crits.append(dict(id=f'{m[1]}.{m[2]}',k=key(l),x=l['x'],txt=[m[3]],sab=[]))
    elif crits and l['x']==crits[-1]['x']: crits[-1]['txt'].append(l['t'])
  def owner(l):
    o=None
    for c in crits:
      if c['k']<=key(l): o=c
      else: break
    return o
  for l in sorted(codes,key=key):
    o=owner(l)
    if o: o['sab'].append(re.sub(r'\.+$','',l['t'].strip()))
  return sab,crits,ce_lines
if __name__=='__main__':
  sab,crits,ce=parse(sys.argv[1])
  print(len(sab)); 
  for k in list(sab)[:3]: print(k,sab[k])
  for c in crits[:3]+crits[-2:]: print(c['id'],c['k'],join(c['txt'])[:90],c['sab'])
  print(len(crits))
