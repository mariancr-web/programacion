import pymupdf as fitz, sys, json
ESO={13:'Y',36:':',40:'.',44:'0',61:'9',62:'6',63:'h',66:'7',67:'ñ',69:'5',73:'«',75:'»',77:'é',80:';',87:'ü',89:'8',90:'w',99:'«',101:'»',103:'k'}
BACH={36:':',38:'ú',61:'/',63:'6',66:'5',81:'-',82:',',88:'«',90:'»',105:'w',106:'k',110:'Δ',121:'ö',172:'â',173:'ø'}
def lines(path, mp):
  d=fitz.open(path); out=[]
  for pn,p in enumerate(d):
    fix={}
    for sp in p.get_texttrace():
      if sp['font'].split('+')[-1]!='SourceSansPro-Regular': continue
      for c in sp['chars']:
        if c[1] in mp: fix[(round(c[2][0],1),round(c[2][1],1))]=mp[c[1]]
    for b in p.get_text('rawdict')['blocks']:
      for l in b.get('lines',[]):
        t=''; bold=False
        for sp in l['spans']:
          if 'Bold' in sp['font']: bold=True
          for c in sp['chars']:
            k=(round(c['origin'][0],1),round(c['origin'][1],1))
            t+=fix.get(k,c['c']) if 'SourceSansPro-Regular' in sp['font'] else c['c']
        if t.strip(): out.append(dict(p=pn+1,x=round(l['bbox'][0]),y=round(l['bbox'][1]),x1=round(l['bbox'][2]),t=t,b=bold))
  return out
if __name__=='__main__':
  f=sys.argv[1]; mp=ESO if 'ESO' in f or 'Biolog' in f else BACH
  L=lines(f'/mnt/user-data/uploads/{f}.pdf',mp)
  json.dump(L,open(f'/tmp/norma/{f}.json','w'),ensure_ascii=False)
  for l in L:
    if l['p']==int(sys.argv[2]): print(l['x'],l['y'],('B ' if l['b'] else '')+l['t'])
