import json,re,sys
n=json.load(open(sys.argv[1])); d=json.load(open(sys.argv[2]))
def k(s): return re.sub(r'[^A-Z0-9]','',s.upper().replace('FISQ','FYQ'))
for mid,m in d.items():
  N=n[mid]; K={k(s['id']):s['id'] for s in N['saberes']}
  peso={c['id']:c.get('peso') for c in m['criterios']}
  m['codigo']=N['codigo']; m['bloques']=N['bloques']; m['competencias']=N['competencias']
  m['criterios']=[{'id':c['id'],'ce':c['ce'],'texto':c['texto'],'peso':peso.get(c['id']),'saberes':[{'saber':s} for s in c['saberes']]} for c in N['criterios']]
  m['saberes']=[{'id':s['id'],'texto':s['texto'],'bloque':s['bloque']} for s in N['saberes']]
  m['fuente']='Orden de 30 de mayo de 2023 (BOJA n.º 104, de 2 de junio de 2023)'
  for u in m['uds']:
    for c in u.get('criterios') or []:
      new=[]
      for s in c['saberes']:
        x=K.get(k(s),s)
        if x not in new: new.append(x)
      c['saberes']=new
json.dump(d,open(sys.argv[3],'w'),ensure_ascii=False,separators=(',',':'))
