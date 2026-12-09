import sys, re, json, openpyxl, unicodedata
FILES = {
 "1eso-byg":  ("e3449713-ByG_-_1ESO.xlsx", "1eso", "Biología y Geología", "1.º ESO"),
 "2eso-fyq":  ("f5774617-FyQ_-_2ESO.xlsx", "2eso", "Física y Química", "2.º ESO"),
 "4eso-fyq":  ("8d68260c-FyQ_-_4ESO.xlsx", "4eso", "Física y Química", "4.º ESO"),
 "1bach-fyq": ("982d1195-FyQ_-_1Bach.xlsx", "1bach", "Física y Química", "1.º Bachillerato"),
 "2bach-quim":("1574b760-Qui_-_2Bach.xlsx", "2bach", "Química", "2.º Bachillerato"),
}
D="/mnt/user-data/uploads/"
def norm(s): return re.sub(r"\s+"," ",unicodedata.normalize("NFKD",str(s)).encode("ascii","ignore").decode().upper()).strip()
def clean(s):
    if s is None: return None
    s=str(s).replace(" "," ")
    return re.sub(r"[ \t]+"," ",s).strip()
def r2(x):
    try: return round(float(x),2)
    except: return None
CRIT=re.compile(r"^(\d+\.\d+)\.?\s+(.*)$",re.S)
SAB=re.compile(r"^([A-Z]+[0-9]?\.(?:[0-9]+\.)?(?:[A-Z]\.)(?:[0-9]+\.?)+)\s*(.*)$",re.S)
DESC=re.compile(r"^([A-Z]+[0-9](?:\.[0-9])?)\.\s+(.*)$",re.S)
CE=re.compile(r"^(\d+)\.\s+(.*)$",re.S)
problemas={}
def frase(s):
    if not s: return s
    s=s.strip(); low=s.lower()
    for a in ["iupac","adn","ph"]: pass
    return low[0].upper()+low[1:]

def prob(m,t): problemas.setdefault(m,[]).append(t)

def sabcode(s):
    m=SAB.match(s)
    if not m: return None,s
    return m.group(1).rstrip("."), clean(m.group(2))

out={}
for mid,(fn,curso,nombre,cursoTxt) in FILES.items():
    wb=openpyxl.load_workbook(D+fn,data_only=True)
    names=wb.sheetnames
    master=[n for n in names if n in("PARA COPIAR","COPIAR TEMAS")][0]
    ws=wb[master]
    # header row
    hdr=None
    for r in range(1,10):
        if norm(ws.cell(r,4).value or "").startswith("CRITERIOS"): hdr=r;break
    ces={};desc={};crits={};sabs={};rel=[]
    cur_ce=cur_cr=None
    for r in range(hdr+1, ws.max_row+1):
        b,c,d,e,f,g,h=[ws.cell(r,k).value for k in range(2,9)]
        if b and CE.match(clean(b)):
            m=CE.match(clean(b)); cur_ce=m.group(1); ces.setdefault(cur_ce,{"id":cur_ce,"texto":clean(m.group(2)),"descriptores":[]})
        if c:
            c=clean(c)
            m=DESC.match(c)
            if m:
                desc[m.group(1)]=clean(m.group(2))
                if cur_ce and m.group(1) not in ces[cur_ce]["descriptores"]: ces[cur_ce]["descriptores"].append(m.group(1))
            else:
                for code in re.findall(r"[A-Z]+[0-9](?:\.[0-9])?",c):
                    if cur_ce and code not in ces[cur_ce]["descriptores"]: ces[cur_ce]["descriptores"].append(code)
        if d and CRIT.match(clean(d)):
            m=CRIT.match(clean(d)); cur_cr=m.group(1)
            crits[cur_cr]={"id":cur_cr,"ce":cur_ce,"texto":clean(m.group(2)),"peso":r2(g),"saberes":[]}
        if e and cur_cr:
            code,txt=sabcode(clean(e))
            if code:
                sabs.setdefault(code,txt)
                temas=[clean(x) for x in re.split(r"[\n,]+",str(h or "")) if clean(x)]
                crits[cur_cr]["saberes"].append({"saber":code,"temas":temas})
    # UD table
    wr=wb["RESUMEN - CON PONDERACIONES"]
    pos=None
    for row in wr.iter_rows():
        for cc in row:
            if cc.value=="UD": pos=(cc.row,cc.column);break
        if pos:break
    r0,c0=pos
    heads=[clean(wr.cell(r0,c0+k).value) for k in range(12)]
    uds=[]
    for r in range(r0+1,r0+25):
        v=wr.cell(r,c0).value; n=wr.cell(r,c0+1).value
        if v is None or n is None: continue
        cols={}
        for k in range(4,12):
            hk=heads[k]
            if not hk: continue
            val=wr.cell(r,c0+k).value
            if isinstance(val,str) and val.startswith("#"): prob(mid,f"En la hoja «Resumen», la fórmula de la columna «{hk}» está rota ({val}) en la fila de «{frase(clean(n))}».")
            cols[hk]=r2(val) if not isinstance(val,str) else None
        uds.append({"id":str(v).strip(),"nombre":clean(n),"nCrit":wr.cell(r,c0+2).value,"peso":r2(wr.cell(r,c0+3).value),"pct":cols})
    # eval per UD
    for u in uds:
        ev=None
        for hk,val in u["pct"].items():
            if val:
                hk2=norm(hk)
                ev = 1 if "1" in hk2 else 2 if "2" in hk2 else 3
                break
        u["eval"]=ev or 3
        u["tipo"]="examen" if re.match(r"^\dEV$",u["id"]) else ("investigacion" if "INVESTIGA" in norm(u["nombre"]) else "tema")
        fin=[v for k,v in u["pct"].items() if "FINAL" in norm(k)]
        u["pesoCurso"]=fin[0] if fin else None
    # UD sheets
    udsheets=[n for n in names if re.match(r"^(\d+|\dEV)\b",n)]
    inv=[u for u in uds if u["tipo"]=="investigacion"]
    for sn in udsheets:
        ws=wb[sn]
        m=re.match(r"^(\d+EV|\d+)\s*(?:-\s*(.*))?$",sn)
        key=m.group(1); rest=m.group(2) or ""
        target=None
        if "INVESTIGA" in norm(rest):
            if len(inv)==1: target=inv[0]
            else:
                ev=int(key[0]); cand=[u for u in inv if u["eval"]==ev] or inv
                # by order
                idx=["1EV","2EV","3EV"].index(key) if key in["1EV","2EV","3EV"] else 0
                target=inv[min(idx,len(inv)-1)]
        else:
            target=next((u for u in uds if u["id"]==key and u["tipo"]!="investigacion"),None)
        if not target: prob(mid,f"La hoja «{sn}» no corresponde a ningún tema de la hoja «Resumen»."); continue
        b2=ws["B2"].value
        if str(b2).strip()!=str(key).strip() and target["tipo"]=="tema": prob(mid,f"La hoja «{sn}» tiene escrito arriba el número de tema «{b2 if b2 is not None else 'vacío'}» en vez de {key}: se copió de otra hoja y no se cambió.")
        # find columns
        hrow=6
        hdrs={norm(ws.cell(hrow,k).value or ""):k for k in range(1,ws.max_column+1)}
        cols=[k for k in range(1,ws.max_column+1) if norm(ws.cell(hrow,k).value or "").startswith("INSTRUMENTO")]
        ci=cols[0] if cols else 9
        cs=cols[1] if len(cols)>1 else None
        crl=[];cur=None;cur_s=None
        for r in range(hrow+1,ws.max_row+1):
            d=ws.cell(r,4).value; e=ws.cell(r,5).value; i=ws.cell(r,ci).value; j=ws.cell(r,ci+1).value
            if d and CRIT.match(clean(d)):
                cid=CRIT.match(clean(d)).group(1)
                cur={"criterio":cid,"saberes":[],"instrumentos":[]}; crl.append(cur)
            if cur is None: continue
            if e:
                code,_=sabcode(clean(e))
                if code and code not in cur["saberes"]: cur["saberes"].append(code)
            if i and clean(i):
                cur["instrumentos"].append({"nombre":clean(i).replace("\n"," "),"peso":r2(j)})
        target["criterios"]=crl
        insts=[]
        if cs:
            for r in range(hrow+1,ws.max_row+1):
                nm=ws.cell(r,cs).value
                if not nm or not clean(nm): continue
                crs=[clean(x).rstrip(".") for x in str(ws.cell(r,cs+2).value or "").split("\n") if clean(x)]
                sb=[clean(x) for x in str(ws.cell(r,cs+3).value or "").split("\n") if clean(x)]
                p=ws.cell(r,cs+4).value
                n=ws.cell(r,cs+1).value
                if isinstance(n,(int,float)) and crs and not any("TODOS" in norm(x) for x in crs) and int(n)!=len(crs) and target["tipo"]=="tema":
                    prob(mid,f"Tema {target['id']} «{frase(target['nombre'])}», tabla de instrumentos: en «{frase(clean(nm).replace(chr(10),' '))}» la columna «Nº de criterios asociados» pone {int(n)}, pero en la columna de al lado hay {len(crs)} {'criterio escrito' if len(crs)==1 else 'criterios escritos'} ({', '.join(crs)}). En la web el número se cuenta solo.")
                insts.append({"nombre":clean(nm).replace("\n"," "),"criterios":crs,"saberes":sb,"peso":r2(p)})
            tot=sum(x["peso"] or 0 for x in insts)
            if insts and abs(tot-100)>0.5 and target["tipo"]=="tema": prob(mid,f"Tema {target['id']} «{frase(target['nombre'])}»: los pesos de los instrumentos suman {str(round(tot,1)).replace('.',',')} % en vez de 100 %.")
        target["instrumentos"]=insts
        target["hoja"]=sn
        if target.get("nCrit") and len(crl)!=target["nCrit"] and target["tipo"]=="tema":
            prob(mid,f"Tema {target['id']} «{frase(target['nombre'])}»: en la hoja «Resumen» pone {target['nCrit']} criterios, pero en la hoja del tema hay {len(crl)}. Como el peso del tema sale de ese número, sus porcentajes cambian según cuál sea el bueno.")
    # foreign sheets
    for sn in names:
        ws=wb[sn]; t=norm(ws["A1"].value or ws["B1"].value or ws["C1"].value or "")
        if t and ("BIOLOG" in t)!=(mid=="1eso-byg") and ("FISICA" in t or "BIOLOG" in t or "QUIMICA" in t):
            prob(mid,f"La hoja «{sn}» es de otra materia: su título es «{clean(ws['A1'].value or ws['B1'].value or ws['C1'].value)}».")
        elif t and "BIOLOG" not in t and ("2" in t and "ESO" in t) and mid!="2eso-fyq":
            prob(mid,f"La hoja «{sn}» tiene el título de 2.º ESO («{clean(ws['A1'].value or ws['B1'].value)}»).")
    tw=sum(c["peso"] or 0 for c in crits.values())
    if abs(tw-100)>0.5: prob(mid,f"Los pesos de los criterios suman {str(round(tw,1)).replace('.',',')} % en vez de 100 %: " + ", ".join(c for c,v in crits.items() if not v["peso"]) + " no tiene peso.")
    sinUD=[c for c in crits if not any(c in [x["criterio"] for x in u.get("criterios",[])] for u in uds)]
    if sinUD: pass
    out[mid]={"id":mid,"curso":curso,"cursoTxt":cursoTxt,"materia":nombre,"competencias":list(ces.values()),"descriptores":desc,
       "criterios":list(crits.values()),"saberes":[{"id":k,"texto":v} for k,v in sorted(sabs.items())],"uds":uds,"hojas":names,"problemas":problemas.get(mid,[])}
json.dump(out,open(sys.argv[1],"w"),ensure_ascii=False,indent=1)
for k,v in out.items():
    print(k,len(v["competencias"]),"CE",len(v["criterios"]),"crit",len(v["saberes"]),"sab",len(v["uds"]),"uds", sum(1 for u in v["uds"] if u.get("criterios")),"con hoja")
    for p in v["problemas"]: print("   -",p)

# ---- capa 2: momentos, nombres bonitos, salida compacta
def etiqueta(h):
    h2=norm(h)
    if "FINAL" in h2: return "Final"
    n=re.search(r"(\d)",h2).group(1)
    return f"{n}.ª ev. intermedia" if "INT" in h2 else f"{n}.ª evaluación"
for mid,m in out.items():
    heads=[]
    for u in m["uds"]:
        for h in u["pct"]:
            if h not in heads: heads.append(h)
    m["momentos"]=[etiqueta(h) for h in heads]
    for u in m["uds"]:
        vals=[u["pct"].get(h) for h in heads]
        u["excel"]=vals
        u["momento"]=next((i for i,v in enumerate(vals) if v),len(heads)-1)
        u["nombre"]=frase(u["nombre"])
        del u["pct"]
        for c in u.get("criterios",[]):
            for i in c["instrumentos"]: i["nombre"]=frase(i["nombre"])
        for i in u.get("instrumentos",[]): i["nombre"]=frase(i["nombre"])
    for c in m["criterios"]:
        for s in c["saberes"]: s["temas"]=[frase(t) for t in s["temas"]]
json.dump(out,open(sys.argv[1],"w"),ensure_ascii=False,separators=(",",":"))
