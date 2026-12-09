{
const VISTAS=[["curso","Curso"],["unidades","Temas"],["mapa","Mapa de criterios"],["criterios","Criterios y saberes"],["revision","Revisión"]];
const ORDEN=["1eso-byg","2eso-fyq","4eso-fyq","1bach-fyq","2bach-quim"];
const CORTO={"1eso-byg":"BioGeo","2eso-fyq":"FyQ","4eso-fyq":"FyQ","1bach-fyq":"FyQ","2bach-quim":"Química"};
const CLAVE="prog-borrador-v4-";
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const f1=x=>x==null?"":(Math.round(x*10)/10).toLocaleString("es-ES",{minimumFractionDigits:1,maximumFractionDigits:1});
const corto=(t,n)=>t.length>n?t.slice(0,n-1)+"…":t;
let D=null,mid="1eso-byg",vista="curso",udSel={},q="",ORIG={},INSTR=[];

if(!document.documentElement.dataset.theme&&matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.dataset.theme="dark";

const M=()=>D[mid];
const esInt=(m,k)=>m.momentos[k].includes("intermedia");
const numMom=(m,k)=>{const t=m.momentos[k];return t==="Final"?3:+t[0]};
const idx=(m,u)=>m.uds.indexOf(u);
const etiquetaMom=(m,k)=>{const t=m.momentos[k];return t==="Final"&&!m.momentos.includes("3.ª evaluación")?"3.ª ev. y final":t};
const cat=m=>Object.fromEntries(m.criterios.map(c=>[c.id,c]));
const sab=m=>Object.fromEntries(m.saberes.map(s=>[s.id,s.texto]));
const udLabel=u=>u.tipo==="examen"?"Ex":u.id;
const udChip=u=>u.tipo==="examen"?`Examen ${u.id[0]}.ª ev.`:`Tema ${udLabel(u)}`;
const pesoCrit=(m,id)=>{const c=m.criterios.find(x=>x.id===id);return c&&c.peso!=null?c.peso:100/m.criterios.length};
const critsUD=u=>[...new Set((u.criterios||[]).map(c=>c.criterio))];
const pesoUD=(m,u)=>critsUD(u).reduce((a,id)=>a+pesoCrit(m,id),0);
const pesoIns=(m,u,ins)=>{const ids=critsUD(u),tot=pesoUD(m,u);if(!tot)return 0;
  return 100*ins.criterios.filter(id=>ids.includes(id)).reduce((a,id)=>a+pesoCrit(m,id)/u.instrumentos.filter(i=>i.criterios.includes(id)).length,0)/tot};
const udsDeCrit=(m,id)=>m.uds.filter(u=>critsUD(u).includes(id));
const udsDeSab=(m,id)=>m.uds.filter(u=>(u.criterios||[]).some(c=>c.saberes.includes(id)));
const normaSab=(m,crit)=>{const c=m.criterios.find(x=>x.id===crit);return c?c.saberes.map(s=>s.saber):[]};
const bloqueDe=(m,id)=>{const p=id.split(".");const b=p[2],sb=p.length>4?p[2]+"."+p[3]:null;return {b,nb:m.bloques[b]||"",sb,nsb:sb?m.bloques[sb]||"":""}};

/* Evaluación de cada tema y cortes de las intermedias */
function entra(m,u,k){
  if(m.momentos[k]==="Final")return true;
  const n=numMom(m,k);
  if(esInt(m,k)){const c=m.cortes[n];return c!=null&&c>=0&&idx(m,u)<=c}
  return u.ev<=n;
}
function pct(m,u,k){
  if(!entra(m,u,k))return null;
  const tot=m.uds.filter(x=>entra(m,x,k)).reduce((a,x)=>a+pesoUD(m,x),0);
  return tot?100*pesoUD(m,u)/tot:null;
}
function prepara(m){
  m.uds.forEach((u,i)=>u._o=i);
  m.uds.sort((a,b)=>a.momento-b.momento||a._o-b._o);   // orden en que se dan
  m.uds.forEach(u=>{
    const k=u.excel.findIndex((v,i)=>v&&!esInt(m,i));
    u.ev=k<0?numMom(m,u.momento):numMom(m,k);
    u.pesoExcel=u.peso;
    u.criterios=u.criterios||[];u.instrumentos=(u.instrumentos||[]).filter(i=>i.nombre);
    const ids=critsUD(u);
    if(u.criterios.some(c=>(c.instrumentos||[]).length)){
      const nom=[];u.criterios.forEach(c=>(c.instrumentos||[]).forEach(i=>{if(!nom.includes(i.nombre))nom.push(i.nombre)}));
      u.instrumentos=nom.map(n=>({nombre:n,criterios:[...new Set(u.criterios.filter(c=>(c.instrumentos||[]).some(i=>i.nombre===n)).map(c=>c.criterio))]}));
    }else u.instrumentos.forEach(i=>{i.criterios=i.criterios.some(x=>/TODOS/i.test(x))?ids.slice():i.criterios.filter(x=>/^\d+\.\d+$/.test(x))});
    u.instrumentos.forEach(i=>{delete i.peso;delete i.saberes});
    u.criterios.forEach(c=>{delete c.instrumentos});
  });
  m.cortes={};
  m.momentos.forEach((t,k)=>{if(esInt(m,k)){let c=-1;m.uds.forEach((u,i)=>{if(u.excel[k])c=i});m.cortes[numMom(m,k)]=c}});
}
const estado=m=>({uds:m.uds,cortes:m.cortes});
/* Guardado: siempre en este navegador (copia y cola sin conexión) y, si has entrado con Google, en Firebase. */
let USR=null,NUBE="local",NUBE_MSG="",ONLINE=true;const T={},PEND={};
const leeLocal=k=>{try{return JSON.parse(localStorage.getItem(CLAVE+k)||"null")}catch(e){return null}};
const escribeLocal=(k,o)=>{try{localStorage.setItem(CLAVE+k,JSON.stringify(o))}catch(e){}};
function sube(k,t){
  if(!USR||!window.Nube)return;
  const loc=leeLocal(k);if(!loc)return;
  PEND[k]=t;NUBE="guardando";pintaNube();
  Nube.guardar(USR.uid,k,{json:JSON.stringify({uds:loc.uds,cortes:loc.cortes}),t}).then(()=>{
    const l=leeLocal(k);if(l&&l.t===t){l.subido=true;escribeLocal(k,l)}
    delete PEND[k];if(!Object.keys(PEND).length){NUBE="ok";NUBE_MSG=""}pintaNube();
  }).catch(e=>{delete PEND[k];NUBE="error";NUBE_MSG=Nube.mensaje(e);pintaNube()});
}
function guarda(k=mid){const t=Date.now();T[k]=t;escribeLocal(k,{...estado(D[k]),t,subido:false});sube(k,t)}
function aplica(k,o,t){D[k].uds=o.uds;D[k].cortes=o.cortes;T[k]=t}
function carga(k){const s=leeLocal(k);if(s&&s.uds){aplica(k,s,s.t||0)}}
function restablece(){const o=JSON.parse(ORIG[mid]);D[mid].uds=o.uds;D[mid].cortes=o.cortes;guarda()}
async function alEntrar(u){
  USR=u;
  if(!u){NUBE="local";NUBE_MSG="";if(window.Nube)Nube.dejar();pintaNube();return}
  NUBE="guardando";pintaNube();
  try{
    const r=await Nube.leerTodo(u.uid);
    for(const k of ORDEN){
      const rem=r[k],loc=leeLocal(k);
      if(loc&&!loc.subido&&(!rem||(loc.t||0)>rem.t))sube(k,loc.t||Date.now());
      else if(rem){aplica(k,JSON.parse(rem.json),rem.t);escribeLocal(k,{...estado(D[k]),t:rem.t,subido:true})}
    }
    if(!Object.keys(PEND).length)NUBE="ok";
    Nube.escuchar(u.uid,r=>{let cambia=false;
      for(const k of ORDEN){const rem=r[k];if(rem&&rem.t>(T[k]||0)&&!PEND[k]){aplica(k,JSON.parse(rem.json),rem.t);escribeLocal(k,{...estado(D[k]),t:rem.t,subido:true});cambia=true}}
      if(cambia&&!document.activeElement?.matches("input,select")){const y=scrollY;pinta();scrollTo(0,y)}});
  }catch(e){NUBE="error";NUBE_MSG=Nube.mensaje(e)}
  pinta();
}
function pintaNube(){
  const c=$("#cuenta");if(!c)return;
  if(!window.Nube){c.innerHTML="";return}
  c.innerHTML=USR?`<span class="nube ${NUBE}" title="${esc(NUBE_MSG)}">${{ok:ONLINE?"✓ Guardado":"Sin conexión",guardando:ONLINE?"Guardando…":"Sin conexión: se subirá al volver",error:"⚠ No se ha guardado",local:""}[NUBE]}</span><button class="mcr-btn mcr-btn--peq salir" data-a="salir" title="${esc(USR.email||"")}">Salir</button>`
    :`<button class="mcr-btn mcr-btn--peq" data-a="entrar">Entrar con Google</button>`;
  const a=$(".aviso-ed span");if(a)a.textContent=textoAviso();
}
const textoAviso=()=>USR?(NUBE==="error"?NUBE_MSG:`Se guarda en tu cuenta (${USR.email}) y se ve igual en todos tus aparatos.`):"Sin entrar, tus cambios se guardan solo en este navegador. Entra con Google para tenerlos en todos tus aparatos.";
const editado=()=>JSON.stringify(estado(M()))!==ORIG[mid];

/* Revisión en vivo */
function avisos(m){
  const a=[],C=cat(m);
  m.criterios.filter(c=>!udsDeCrit(m,c.id).length).forEach(c=>a.push(["Por decidir",`El criterio ${c.id} no se evalúa en ningún tema.`,c.texto]));
  m.criterios.filter(c=>c.peso==null).forEach(c=>a.push(["Por decidir",`El criterio ${c.id} no tiene peso en el Excel. De momento la web le da el mismo que a los demás.`,""]));
  m.uds.forEach(u=>{
    const T=u.tipo==="examen"?`«${u.nombre}»`:`Tema ${u.id} «${u.nombre}»`;
    if(!u.criterios.length){a.push(["Por decidir",`${T} no tiene criterios. Añádelos en su ficha.`,""]);return}
    if(!u.instrumentos.length)a.push(["Por decidir",`${T} no tiene instrumentos de evaluación.`,""]);
    const ids=critsUD(u);
    const sinI=ids.filter(id=>!u.instrumentos.some(i=>i.criterios.includes(id)));
    if(u.instrumentos.length&&sinI.length)a.push(["Por decidir",`${T}: ningún instrumento evalúa ${sinI.length===1?"el criterio":"los criterios"} ${sinI.join(", ")}.`,"Mientras no lo evalúe ningún instrumento, ese criterio no cuenta en la nota del tema."]);
    u.instrumentos.forEach(i=>{const fuera=i.criterios.filter(id=>!ids.includes(id));if(fuera.length)a.push(["Por decidir",`${T}: «${i.nombre}» dice evaluar ${fuera.join(", ")}, que no ${fuera.length===1?"está":"están"} entre los criterios del tema.`,""])});
    if(u.pesoExcel!=null&&Math.abs(pesoUD(m,u)-u.pesoExcel)>0.1)a.push(["Por decidir",`${T}: con sus ${ids.length} criterios pesa ${f1(pesoUD(m,u))}, pero el Excel usaba ${f1(u.pesoExcel)}. Por eso sus porcentajes no coinciden con los del Excel.`,"La web calcula el peso del tema sumando el peso de sus criterios, como hacía tu Excel. Si el bueno es el del Excel, quita o añade criterios en la ficha del tema."]);
  });
  const ids=new Set(m.saberes.map(s=>s.id));
  const sinT=m.saberes.filter(s=>!udsDeSab(m,s.id).length);
  if(sinT.length)a.push(["Por decidir",`${sinT.length===1?"El saber básico":"Los saberes básicos"} ${sinT.map(s=>s.id).join(", ")} no ${sinT.length===1?"está":"están"} en ningún tema.`,"La normativa pide trabajar todos los saberes del curso. Añádelos en el tema que corresponda, dentro del criterio con el que van."]);
  m.uds.forEach(u=>{const T=u.tipo==="examen"?`«${u.nombre}»`:`Tema ${u.id} «${u.nombre}»`;
    (u.criterios||[]).forEach(c=>{
      const aj=c.saberes.filter(s=>!ids.has(s));
      if(aj.length)a.push(["Por decidir",`${T}, criterio ${c.criterio}: ${aj.join(", ")} no ${aj.length===1?"es un saber":"son saberes"} de esta materia y curso.`,"Seguramente se copió de otra hoja del Excel. Quítalo y elige el bueno en el desplegable."]);
      const ns=normaSab(m,c.criterio),fuera=c.saberes.filter(s=>ids.has(s)&&!ns.includes(s));
      if(fuera.length)a.push(["Normativa",`${T}: con el criterio ${c.criterio} tienes ${fuera.join(", ")}, que la normativa no asocia a ese criterio.`,`Según la normativa, el ${c.criterio} va con ${ns.join(", ")}.`]);
    })});
  m.problemas.forEach(t=>a.push(["Excel",t,""]));
  return a;
}

function pintaCab(){
  const m=M();
  document.body.className=`mcr mcr-app curso-${m.curso}`;
  $("#titulo").textContent=`${m.materia} · ${m.cursoTxt}`;
  $("#materias").innerHTML=ORDEN.map(k=>{const x=D[k];return `<button class="mcr-filtro curso-${x.curso}" aria-pressed="${k===mid}" data-m="${k}">${esc(x.cursoTxt.replace("Bachillerato","Bach"))} · ${CORTO[k]}</button>`}).join("");
  const n=avisos(m).filter(x=>x[0]==="Por decidir").length;
  $("#vistas").innerHTML=VISTAS.map(([k,t])=>`<button role="tab" aria-selected="${k===vista}" data-v="${k}">${t}${k==="revision"&&n?`<span class="n">${n}</span>`:""}</button>`).join("");
}
const aviso=()=>`<div class="aviso-ed ${USR&&NUBE==="error"?"mal":""}"><span>${esc(textoAviso())}</span>${editado()?`<button class="mcr-btn mcr-btn--peq" data-a="reset">Volver a los datos del Excel</button>`:""}</div>`;

function vCurso(m){
  const temas=m.uds.filter(u=>u.tipo==="tema");
  const last=m.momentos.length-1;
  const n=avisos(m).filter(x=>x[0]==="Por decidir").length;
  let h=aviso()+`<div class="cifras">
    <div class="cifra"><b>${temas.length}</b><span>temas</span></div>
    <div class="cifra"><b>${m.criterios.length}</b><span>criterios de evaluación</span></div>
    <div class="cifra"><b>${m.saberes.length}</b><span>saberes básicos</span></div>
    <div class="cifra"><b>${m.competencias.length}</b><span>competencias específicas</span></div>
    <div class="cifra ${n?"mal":""}"><b>${n}</b><span>cosas por decidir</span></div></div>
  <h2 class="mcr-seccion">El curso de un vistazo</h2>
  <p class="nota">Cada bloque es un tema, en el orden en que se da; su altura es lo que pesa en la nota final. La raya marca hasta dónde entra cada intermedia. Toca un tema para ver y cambiar su ficha.</p>
  <div class="franja">`;
  for(const t of [1,2,3]){
    const us=m.uds.filter(u=>u.ev===t);
    const suma=us.reduce((a,u)=>a+(pct(m,u,last)||0),0);
    h+=`<div class="tri"><h3>${t}.ª evaluación <span>${f1(suma)} % del curso</span></h3>`+
      (us.map(u=>{const p=pct(m,u,last)||0;return `<button class="ud ${u.tipo}" data-ud="${esc(u.id)}" style="min-height:${Math.round(44+p*4)}px"><span class="num">${esc(udLabel(u))}</span><span class="nom">${esc(u.nombre)}</span><span class="pc">${f1(p)} %</span></button>`+Object.keys(m.cortes).filter(k=>m.cortes[k]===idx(m,u)).map(k=>`<div class="corte">Hasta aquí entra la ${k}.ª intermedia</div>`).join("")}).join("")||`<p class="vacia">Sin temas</p>`)+`</div>`;
  }
  h+=`</div><div class="leyenda"><span><i></i>Tema</span><span><i class="e"></i>Examen de evaluación</span><span><i class="v"></i>Proyecto de investigación</span></div>
  <h2 class="mcr-seccion">Peso de cada tema en cada evaluación</h2>
  <p class="nota">Cada tema pertenece a una evaluación. Las intermedias son un corte a mitad de trimestre: entra todo lo dado hasta ese tema, aunque ya sea de la evaluación siguiente. El porcentaje es el peso del tema entre la suma de lo que entra. Debajo, en rojo, lo que ponía tu Excel cuando no coincide.</p>
  <div class="cortes">${Object.keys(m.cortes).map(k=>`<label>${k}.ª intermedia: entra hasta <select data-a="corte" data-k="${k}">${m.uds.map((u,i)=>`<option value="${i}" ${i===m.cortes[k]?"selected":""}>${esc(udLabel(u))} · ${esc(corto(u.nombre,30))}</option>`).join("")}</select></label>`).join("")}</div>
  <div class="scroll"><table class="mcr-tabla"><thead><tr><th>Tema</th><th>Nombre</th><th class="r">Criterios</th><th class="r">Peso</th><th>Evaluación</th>${m.momentos.map((_,k)=>`<th class="r">${esc(etiquetaMom(m,k))}</th>`).join("")}</tr></thead><tbody>`+
  m.uds.map(u=>`<tr class="${u.tipo}"><td><b>${esc(udLabel(u))}</b></td><td class="t">${esc(u.nombre)}</td><td class="r">${critsUD(u).length}</td><td class="r">${f1(pesoUD(m,u))}</td>
    <td><select data-a="ev" data-u="${esc(u.id)}" aria-label="Evaluación de ${esc(u.nombre)}">${[1,2,3].map(n=>`<option value="${n}" ${n===u.ev?"selected":""}>${n}.ª</option>`).join("")}</select></td>
    ${m.momentos.map((_,k)=>{const c=pct(m,u,k),v=u.excel[k];const d=v!=null&&c!=null&&Math.abs(v-c)>0.15;const fx=v==null&&c!=null||v!=null&&c==null;return `<td class="r">${c==null?`<span class="fuera">·</span>`:f1(c)+" %"}${d||fx?`<span class="dif">Excel ${v==null?"—":f1(v)}</span>`:""}</td>`}).join("")}</tr>`).join("")+
  `</tbody></table></div>`;
  return h;
}

function vUnidades(m){
  const C=cat(m),S=sab(m);
  const id=udSel[mid]&&m.uds.some(u=>u.id===udSel[mid])?udSel[mid]:m.uds[0].id;
  const u=m.uds.find(x=>x.id===id);
  const last=m.momentos.length-1;
  const ids=critsUD(u);
  let h=aviso()+`<div class="uds"><nav class="lista-ud" aria-label="Temas">${m.uds.map(x=>`<button data-sel="${esc(x.id)}" aria-current="${x.id===id}"><b>${esc(udLabel(x))}</b>${esc(x.nombre)}</button>`).join("")}</nav><article>
  <header class="ficha__cab"><div class="ficha__num">${esc(udLabel(u))}</div>
   <input class="ficha__nom" data-a="nombre" value="${esc(u.nombre)}" aria-label="Nombre del tema">
   <div class="chips"><label class="chip ac">Evaluación <select data-a="ev" data-u="${esc(u.id)}">${[1,2,3].map(n=>`<option value="${n}" ${n===u.ev?"selected":""}>${n}.ª</option>`).join("")}</select></label><span class="chip">${ids.length} criterios · peso ${f1(pesoUD(m,u))}</span><span class="chip">${f1(pct(m,u,last))} % de la nota final</span></div></header>`;
  // Instrumentos
  const ordenIds=ids.slice().sort((a,b)=>a.localeCompare(b,"es",{numeric:true}));
  h+=`<h2 class="mcr-seccion">Instrumentos de evaluación</h2><p class="nota">Marca qué criterios evalúa cada instrumento. Su peso se calcula solo: todos los criterios valen igual y, si a un criterio lo evalúan varios instrumentos, su valor se reparte entre ellos.</p>`;
  const pi=u.instrumentos.map(ins=>pesoIns(m,u,ins));
  if(u.instrumentos.length)h+=`<div class="barra" role="img" aria-label="Reparto de instrumentos">${u.instrumentos.map((ins,n)=>pi[n]>0?`<span style="width:${pi[n]}%" title="${esc(ins.nombre)} ${f1(pi[n])} %">${pi[n]>=14?esc(corto(ins.nombre.split(" (")[0],18))+" "+f1(pi[n])+" %":""}</span>`:"").join("")}</div>`;
  h+=`<div class="instr">${u.instrumentos.map((ins,n)=>`<div class="instr__fila"><input data-a="inom" data-n="${n}" list="listaInstr" value="${esc(ins.nombre)}" aria-label="Instrumento"><b class="instr__pc">${f1(pi[n])} %</b><button class="x" data-a="iquita" data-n="${n}" aria-label="Quitar ${esc(ins.nombre)}">✕</button>
    <div class="chips instr__crit">${ordenIds.map(id=>`<button class="chip tog" aria-pressed="${ins.criterios.includes(id)}" data-a="tog" data-n="${n}" data-c="${id}" title="${esc((C[id]||{}).texto||"")}">${id}</button>`).join("")||`<span class="mcr-suave">Añade criterios al tema.</span>`}</div></div>`).join("")}</div>
  <div class="acc"><button class="mcr-btn mcr-btn--peq" data-a="iadd">+ Añadir instrumento</button></div>`;
  // Criterios
  h+=`<h2 class="mcr-seccion">Criterios y saberes del tema</h2><p class="nota">Aquí están los criterios que se trabajan en este tema. Para añadir otro, usa el desplegable del final; solo muestra los que todavía no están en el tema.</p>`;
  h+=u.criterios.map((c,i)=>{const k=C[c.criterio]||{};const sug=[...new Set((k.saberes||[]).map(s=>s.saber))].filter(s=>!c.saberes.includes(s));const resto=m.saberes.map(s=>s.id).filter(s=>!c.saberes.includes(s)&&!sug.includes(s));
    return `<div class="crit"><div class="crit__id">${esc(c.criterio)}</div><div>
    <div class="fila"><p class="crit__txt">${esc(k.texto||"")}</p><button class="x quitar" data-a="cquita" data-i="${i}" aria-label="Quitar el criterio ${esc(c.criterio)} de este tema">Quitar</button></div>
    <p class="mini">Se evalúa con</p><p class="${u.instrumentos.some(x=>x.criterios.includes(c.criterio))?"evalua":"evalua mal"}">${esc(u.instrumentos.filter(x=>x.criterios.includes(c.criterio)).map(x=>x.nombre).join(" · ")||"Ningún instrumento: márcalo arriba")}</p>
    <p class="mini">Saberes básicos</p><ul class="saberes">${c.saberes.map(s=>`<li><span><b>${esc(s)}</b> ${esc(S[s]||"")}${!S[s]?` <em class="marca mal">No es de esta materia</em>`:!(k.saberes||[]).some(x=>x.saber===s)?` <em class="marca">La normativa no lo asocia a este criterio</em>`:""}</span><button class="x" data-a="squita" data-i="${i}" data-s="${esc(s)}" aria-label="Quitar ${esc(s)}">✕</button></li>`).join("")}</ul>
    <select class="sel-add" data-a="sadd" data-i="${i}" aria-label="Añadir saber"><option value="">+ Añadir saber básico</option>${sug.length?`<optgroup label="Asociados a este criterio en la normativa">${sug.map(s=>`<option value="${esc(s)}">${esc(s)} · ${esc(corto(S[s]||"",70))}</option>`).join("")}</optgroup>`:""}<optgroup label="Otros saberes del curso">${resto.map(s=>`<option value="${esc(s)}">${esc(s)} · ${esc(corto(S[s]||"",70))}</option>`).join("")}</optgroup></select>
    </div></div>`}).join("")||`<p class="vacia">Este tema no tiene criterios.</p>`;
  const libres=m.criterios.filter(x=>!ids.includes(x.id));
  h+=`<div class="acc"><select class="sel-add" data-a="cadd" aria-label="Añadir criterio"><option value="">+ Añadir criterio</option>${libres.map(x=>`<option value="${x.id}">${x.id} · ${esc(corto(x.texto,80))}</option>`).join("")}</select></div>`;
  return h+`</article></div><datalist id="listaInstr">${INSTR.map(n=>`<option value="${esc(n)}">`).join("")}</datalist>`;
}

function vMapa(m){
  const uds=m.uds;
  let h=`<h2 class="mcr-seccion">Qué criterios se evalúan en cada tema</h2><p class="nota">Sustituye a las hojas «Relación» y «Relación simplificada». Se rellena solo con las fichas de los temas. En rojo, criterios que no se evalúan en ninguno.</p>
  <div class="scroll"><table class="mcr-tabla mapa"><thead><tr><th>Criterio</th>${uds.map(u=>`<th class="v" title="${esc(u.nombre)}">${esc(udLabel(u))} · ${esc(corto(u.nombre,22))}</th>`).join("")}<th class="r">Nº</th></tr></thead><tbody>`;
  for(const ce of m.competencias){
    h+=`<tr class="ce"><td colspan="${uds.length+2}">CE ${esc(ce.id)} · ${esc(corto(ce.texto,90))}</td></tr>`;
    for(const c of m.criterios.filter(x=>x.ce===ce.id)){
      const en=udsDeCrit(m,c.id);
      h+=`<tr class="${en.length?"":"sin"}"><td title="${esc(c.texto)}">${esc(c.id)}</td>${uds.map(u=>`<td class="c">${en.includes(u)?`<span class="p ${u.tipo==="examen"?"e":""}" aria-label="sí"></span>`:""}</td>`).join("")}<td class="r"><b>${en.length}</b></td></tr>`;
    }
  }
  return h+`</tbody></table></div>`;
}

function vCriterios(m){
  const S=sab(m),Q=q.trim().toLowerCase();
  const hi=t=>{const e=esc(t);if(!Q)return e;const i=e.toLowerCase().indexOf(esc(Q));return i<0?e:e.slice(0,i)+"<mark>"+e.slice(i,i+esc(Q).length)+"</mark>"+e.slice(i+esc(Q).length)};
  let h=`<div class="buscar"><input id="q" type="search" placeholder="Buscar en criterios y saberes (p. ej. «tabla periódica»)" value="${esc(q)}" aria-label="Buscar"></div>`;
  let n=0;
  for(const ce of m.competencias){
    const cs=m.criterios.filter(c=>c.ce===ce.id).filter(c=>!Q||(c.id+" "+c.texto+" "+c.saberes.map(s=>s.saber+" "+(S[s.saber]||"")).join(" ")).toLowerCase().includes(Q));
    if(!cs.length)continue;
    n+=cs.length;
    h+=`<section class="ce"><h3><b>CE ${esc(ce.id)}</b>${esc(ce.texto)}</h3><div class="chips">${ce.descriptores.map(d=>`<span class="chip" title="${esc(m.descriptores[d]||"")}">${esc(d)}</span>`).join("")}</div>`+
      cs.map(c=>{const en=udsDeCrit(m,c.id);const ss=[...new Set(c.saberes.map(s=>s.saber))];return `<div class="crit"><div class="crit__id">${esc(c.id)}</div><div><p>${hi(c.texto)}</p>
      <div class="chips"><span class="chip ac">${f1(pesoCrit(m,c.id))} % de la materia</span>${en.length?en.map(u=>`<button class="chip" data-ud="${esc(u.id)}">${esc(udChip(u))}</button>`).join(""):`<span class="chip mal">En ningún tema</span>`}</div>
      ${ss.length?`<details ${Q?"open":""}><summary>${ss.length} ${ss.length===1?"saber básico asociado":"saberes básicos asociados"} en la normativa</summary><ul>${ss.map(s=>`<li><b>${esc(s)}</b> ${hi(S[s]||"")}</li>`).join("")}</ul></details>`:""}</div></div>`}).join("")+`</section>`;
  }
  if(!n)h+=`<p class="vacia">Ningún criterio coincide con «${esc(q)}».</p>`;
  const ss=m.saberes.filter(s=>!Q||(s.id+" "+s.texto).toLowerCase().includes(Q));
  if(ss.length){
    h+=`<h2 class="mcr-seccion">Saberes básicos</h2><p class="nota">Todos los saberes del curso según la normativa, por bloques, con los temas donde los trabajas. En rojo, los que no están en ningún tema.</p>`;
    let bl=null,sb=null;
    h+=`<section class="ce saberes-bloques">`+ss.map(s=>{const B=bloqueDe(m,s.id);let t="";
      if(B.b!==bl){bl=B.b;sb=null;t+=`<h3><b>${esc(B.b)}</b>${esc(B.nb)}</h3>`}
      if(B.sb&&B.sb!==sb){sb=B.sb;t+=`<h4>${esc(B.sb)} · ${esc(B.nsb)}</h4>`}
      const en=udsDeSab(m,s.id),cr=m.criterios.filter(c=>c.saberes.some(x=>x.saber===s.id)).map(c=>c.id);
      return t+`<div class="crit"><div class="crit__id">${esc(s.id.split(".").slice(2).join("."))}</div><div><p>${hi(s.texto)}</p><div class="chips"><span class="chip" title="Criterios a los que lo asocia la normativa">Criterios ${esc(cr.join(", "))}</span>${en.length?en.map(u=>`<button class="chip" data-ud="${esc(u.id)}">${esc(udChip(u))}</button>`).join(""):`<span class="chip mal">En ningún tema</span>`}</div></div></div>`}).join("")+`</section>`;
  }
  return h+`<p class="fuente">Competencias, criterios, saberes y su relación: ${esc(m.fuente||"normativa")}.</p>`;
}

function vRevision(m){
  const a=avisos(m);
  const dec=a.filter(x=>x[0]==="Por decidir"),ex=a.filter(x=>x[0]==="Excel"),no=a.filter(x=>x[0]==="Normativa");
  let h=`<h2 class="mcr-seccion">Lo que tienes que decidir</h2><p class="nota">Esta lista se recalcula cada vez que cambias algo en un tema. Cuando esté vacía, la programación cuadra.</p>`;
  h+=dec.length?`<ul class="avisos">${dec.map(x=>`<li>${esc(x[1])}${x[2]?`<small>${esc(x[2])}</small>`:""}</li>`).join("")}</ul>`:`<ul class="avisos"><li class="ok">Todo cuadra.</li></ul>`;
  h+=`<h2 class="mcr-seccion">Diferencias con la normativa</h2><p class="nota">Saberes que tienes puestos con un criterio distinto del que marca la normativa. No es un error de cálculo: revisa si es intencionado.</p>`;
  h+=no.length?`<ul class="avisos gris">${no.map(x=>`<li>${esc(x[1])}${x[2]?`<small>${esc(x[2])}</small>`:""}</li>`).join("")}</ul>`:`<ul class="avisos"><li class="ok">Todo coincide con la normativa.</li></ul>`;
  h+=`<h2 class="mcr-seccion">Errores que tenía el Excel</h2><p class="nota">Son despistes de copiar y pegar entre hojas: números escritos a mano que no coinciden con lo que hay al lado, hojas de otra materia o fórmulas rotas. En la web no pueden pasar, porque cada cosa se escribe una vez y lo demás se calcula. Te los dejo por si quieres corregir el Excel mientras tanto.</p>`;
  h+=ex.length?`<ul class="avisos gris">${ex.map(x=>`<li>${esc(x[1])}</li>`).join("")}</ul>`:`<p class="vacia">Ninguno.</p>`;
  return h;
}

function pinta(){
  pintaCab();pintaNube();
  const v={curso:vCurso,unidades:vUnidades,mapa:vMapa,criterios:vCriterios,revision:vRevision}[vista];
  $("#vista").innerHTML=v(M());
}
function ruta(){
  const h=location.hash.slice(1);
  const k=ORDEN.find(x=>h.startsWith(x));
  if(k){mid=k;const r=h.slice(k.length+1);if(VISTAS.some(([x])=>x===r))vista=r}
  pinta();
}
const ir=()=>{const h=`#${mid}-${vista}`;if(location.hash!==h)location.hash=h;else pinta()};
const udAct=()=>{const m=M();const id=udSel[mid]&&m.uds.some(u=>u.id===udSel[mid])?udSel[mid]:m.uds[0].id;return m.uds.find(u=>u.id===id)};
const cambia=()=>{guarda();const y=scrollY;pinta();scrollTo(0,y)};

document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  const d=b.dataset;
  if(d.m){mid=d.m;ir();return}
  if(d.v){vista=d.v;ir();return}
  if(d.ud){udSel[mid]=d.ud;vista="unidades";ir();scrollTo({top:0});return}
  if(d.sel){udSel[mid]=d.sel;pinta();return}
  if(d.a==="reset"){restablece();pinta();return}
  if(d.a==="entrar"){Nube.entrar().catch(e=>{NUBE="error";NUBE_MSG=Nube.mensaje(e);pinta()});return}
  if(d.a==="salir"){Nube.salir();return}
  const u=udAct();if(!u)return;
  if(d.a==="iadd")u.instrumentos.push({nombre:"Nuevo instrumento",criterios:[]});
  else if(d.a==="iquita")u.instrumentos.splice(+d.n,1);
  else if(d.a==="cquita"){const id=u.criterios[+d.i].criterio;u.criterios.splice(+d.i,1);if(!critsUD(u).includes(id))u.instrumentos.forEach(i=>i.criterios=i.criterios.filter(x=>x!==id))}
  else if(d.a==="squita"){const c=u.criterios[+d.i];c.saberes=c.saberes.filter(s=>s!==d.s)}
  else if(d.a==="tog"){const id=d.c,ins=u.instrumentos[+d.n];ins.criterios=ins.criterios.includes(id)?ins.criterios.filter(x=>x!==id):[...ins.criterios,id]}
  else return;
  cambia();
});
document.addEventListener("change",e=>{
  const s=e.target,d=s.dataset,m=M();
  if(d.a==="corte"){m.cortes[d.k]=+s.value;cambia();return}
  if(d.a==="ev"){const u=m.uds.find(x=>x.id===d.u);u.ev=+s.value;cambia();return}
  const u=udAct();if(!u)return;
  if(d.a==="nombre"){u.nombre=s.value.trim()||u.nombre}
  else if(d.a==="inom"){u.instrumentos[+d.n].nombre=s.value.trim()||"Instrumento"}
  else if(d.a==="crit"){const c=u.criterios[+d.i],viejo=c.criterio;c.criterio=s.value;const k=m.criterios.find(x=>x.id===s.value);c.saberes=[...new Set((k?k.saberes:[]).map(x=>x.saber))];u.instrumentos.forEach(i=>{if(i.criterios.includes(viejo)&&!critsUD(u).includes(viejo))i.criterios=i.criterios.map(x=>x===viejo?s.value:x)})}
  else if(d.a==="sadd"){if(!s.value)return;u.criterios[+d.i].saberes.push(s.value)}
  else if(d.a==="cadd"){if(!s.value)return;const k=m.criterios.find(x=>x.id===s.value);u.criterios.push({criterio:s.value,saberes:[...new Set((k?k.saberes:[]).map(x=>x.saber))]})}
  else return;
  cambia();
});
document.addEventListener("input",e=>{
  if(e.target.id!=="q")return;q=e.target.value;const pos=e.target.selectionStart;pinta();const i=$("#q");i.focus();i.setSelectionRange(pos,pos);
});
addEventListener("hashchange",ruta);
fetch("datos.json").then(r=>r.json()).then(d=>{
  D=d;const nombres=new Set();
  for(const k of ORDEN){const m=D[k];
    m.uds.forEach(u=>{if(u.tipo==="examen")u.nombre="Examen de la "+u.id[0]+".ª evaluación"});
    prepara(m);ORIG[k]=JSON.stringify(estado(m));carga(k);
    m.uds.forEach(u=>u.instrumentos.forEach(i=>nombres.add(i.nombre)));
  }
  INSTR=[...nombres].sort((a,b)=>a.localeCompare(b,"es"));
  ruta();
  const engancha=()=>{Nube.conexion(v=>{ONLINE=v;pintaNube()});Nube.alCambiarUsuario(alEntrar);pintaNube()};
  if(window.Nube)engancha();else addEventListener("nube-lista",engancha,{once:true});
}).catch(err=>{$("#vista").innerHTML=`<p class="vacia">No se han podido cargar los datos.</p>`;console.error(err)});
}
