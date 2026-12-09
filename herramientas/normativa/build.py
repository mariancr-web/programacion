import json,re,sys,difflib
sys.path.insert(0,'/tmp/normascr')
from parse import parse
from tabla import tabla
D='/tmp/norma/'
F={'1eso-byg':('ed5735b3-Biologi_a_y_Geologi_a','BYG.1'),'2eso-fyq':('faef3d05-Fi_sica_y_Qui_mica_-_ESO','FYQ.2'),'4eso-fyq':('faef3d05-Fi_sica_y_Qui_mica_-_ESO','FYQ.4'),'1bach-fyq':('660b3407-Fi_sica_y_Qui_mica_-_Bachillerato','FISQ.1'),'2bach-quim':('b00ce05d-Qui_mica_-_Bachillerato','QUIM.2')}
BLOQ={'BYG':{'A':'Proyecto científico','B':'Geología','C':'La célula','D':'Seres vivos','E':'Ecología y sostenibilidad'},
 'FYQ':{'A':'Las destrezas científicas básicas','B':'La materia','C':'La energía','D':'La interacción','E':'El cambio'},
 'FISQ':{'A':'Enlace químico y estructura de la materia','B':'Reacciones químicas','C':'Química orgánica','D':'Cinemática','E':'Estática y dinámica','F':'Energía'},
 'QUIM':{'A':'Enlace químico y estructura de la materia','A.1':'Espectros atómicos','A.2':'Principios cuánticos de la estructura atómica','A.3':'Tabla periódica y propiedades de los átomos','A.4':'Enlace químico y fuerzas intermoleculares','B':'Reacciones químicas','B.1':'Termodinámica química','B.2':'Cinética química','B.3':'Equilibrio químico','B.4':'Reacciones ácido-base','B.5':'Reacciones redox','C':'Química orgánica','C.1':'Isomería','C.2':'Reactividad orgánica','C.3':'Polímeros'}}
out={}
cache={}
for mid,(f,cur) in F.items():
  if f not in cache: cache[f]=(parse(D+f+'.json')[0], tabla(D+f+'.json'))
  sab,tab=cache[f]; t=tab[cur]; pre=cur.split('.')[0]
  S=[{'id':k,'texto':v,'bloque':k.split('.')[2]} for k,v in sab.items() if k.startswith(cur+'.')]
  out[mid]={'codigo':cur,
    'bloques':{k:v for k,v in BLOQ[pre].items()},
    'competencias':[{'id':n,'texto':v['texto'],'descriptores':v['desc']} for n,v in t['ce'].items()],
    'criterios':[{'id':n,'ce':n.split('.')[0],'texto':v['texto'],'saberes':v['saberes']} for n,v in t['crit'].items()],
    'saberes':S}
json.dump(out,open('/tmp/norma/normativa.json','w'),ensure_ascii=False,indent=1)
for mid,m in out.items():
  ids={s['id'] for s in m['saberes']}
  rel={x for c in m['criterios'] for x in c['saberes']}
  print(mid,len(m['competencias']),len(m['criterios']),len(m['saberes']),'rel sin texto:',sorted(rel-ids),'sin criterio:',sorted(ids-rel))
