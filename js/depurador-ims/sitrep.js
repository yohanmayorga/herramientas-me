/* Herramientas M&E · SITREP */
/* ============ SITREP (depurador múltiple) ============ */
const SIT_STATES=['La Guaira','Carabobo','Distrito Capital','Miranda','Yaracuy'];
const SIT_ALOJ=['cesar nieves','polideportivo','mare abajo','campo de golf','playa grande'];
const sitState=v=>SIT_STATES.find(s=>fold(s)===fold(v))||'La Guaira';
const SIT_ALOJ_NAMES=['Polideportivo José María Vargas','Estadio César Nieves','Estadio Playa Grande','Campo de golf','Mare Abajo'];
const SIT_NO_KIT_RE=/^(n[uú]mero de|litros de)|\b(usos\s+(de\s+)?(ba[nñ]os|duchas|lavander[ií]a)|personas\s+del\s+grupo\s+que\s+usaron\s+el\s+servicio|litros\s+de\s+agua\s+potable|personas\s+que\s+accedieron\s+al\s+servicio)\b/i;
const sitIsWashKit=name=>/\b(bidon|bidones|filtro|filtros|higiene|tobo|tobos)\b/.test(fold(name));
const sitKitType=(formType,name)=>formType==='wash'||sitIsWashKit(name)?'WASH':'NFI';
const sitIsComSalud=a=>!!a&&fold(a.tipoAct)==='actividades de salud y smaps';
const sitSocioLabel=v=>toText(v)||'(vacío)';
const sitSocioKey=v=>fold(sitSocioLabel(v));
function sitExclSet(){
  if(!S.mm) return new Set();
  if(!(S.mm.sitExclSocios instanceof Set)) S.mm.sitExclSocios=new Set();
  return S.mm.sitExclSocios;
}
const sitSocioOk=v=>!sitExclSet().has(sitSocioKey(v));
function sitComSex(a,stats){
  const pos=v=>Math.max(0,Number(v)||0);
  let h=pos(a.ninos)+pos(a.hombres)+pos(a.hombres60);
  let m=pos(a.ninas)+pos(a.mujeres)+pos(a.mujeres60);
  const nr=pos(a.nr);
  if(nr>0){
    if(stats) stats.imputed+=nr;
    const half=Math.floor(nr/2), rem=nr-half*2;
    h+=half; m+=half;
    if(rem){
      const seed=sitHashStr(`com|${a.code||a.n||''}|${a.fecha||''}`);
      if(seed%2===0) m+=1; else h+=1;
    }
  }
  return {h,m,tot:h+m};
}
function sitSocioCatalog(){
  const M=S.mm; if(!M) return [];
  const F=M.filters||{}, inP=d=>!!d&&(!F.from||d>=F.from)&&(!F.to||d<=F.to);
  const TAG={salud:'Salud',mental:'Salud mental',comunitarias:'Comunitarias (Salud y SMAPS)',proteccion:'Protección',psicosocial:'Psicosocial',nfi:'NFI',wash:'WASH'};
  const map=new Map();
  const touch=(raw,tag)=>{
    const label=sitSocioLabel(raw), key=fold(label);
    let cur=map.get(key);
    if(!cur){ cur={key,label,forms:[],formSet:new Set(),recPer:0,recAll:0,actPer:0,actAll:0,partPer:0,partAll:0}; map.set(key,cur); }
    if(!cur.formSet.has(tag)){ cur.formSet.add(tag); cur.forms.push(tag); }
    return cur;
  };
  mmIncluded().forEach(it=>{
    if(it.type==='registro') return;
    const o=it.obj, tag=TAG[it.type]||it.label;
    if(it.type==='comunitarias'){
      (o.rows||[]).forEach(a=>{
        if(!sitIsComSalud(a)||(o.sel&&!o.sel.has(a.type))) return;
        const c=touch(a.socio,tag), tot=sitComSex(a).tot;
        c.actAll++; c.partAll+=tot;
        if(inP(a.fecha)){ c.actPer++; c.partPer+=tot; }
      });
      return;
    }
    (o.rows||[]).forEach(a=>{
      const c=touch(a.socio,tag);
      c.recAll++;
      if(inP(a.fecha)) c.recPer++;
    });
  });
  return [...map.values()].map(s=>{
    const parts=[];
    if(s.recPer>0) parts.push(`${fmt(s.recPer)} reg.`);
    if(s.actPer>0) parts.push(`${fmt(s.actPer)} act. (${fmt(s.partPer)} pers.)`);
    if(!parts.length) parts.push(`0 en periodo (${fmt(s.recAll+s.actAll)} total)`);
    s.meta=`${s.forms.join(', ')} · ${parts.join(' · ')}`;
    return s;
  }).sort((a,b)=>(b.recPer+b.partPer)-(a.recPer+a.partPer)||(b.recAll+b.partAll)-(a.recAll+a.partAll)||a.label.localeCompare(b.label,'es'));
}
function sitSociosSummaryText(){
  const list=sitSocioCatalog();
  if(!list.length) return 'Sin formularios con campo de socio implementador';
  const excl=sitExclSet(), inc=list.filter(s=>!excl.has(s.key)), out=list.filter(s=>excl.has(s.key));
  if(!out.length) return `Todos (${list.length}): ${list.map(s=>s.label).join(', ')}.`;
  if(!inc.length) return `Ninguno seleccionado (0 de ${list.length}). Excluidos: ${out.map(s=>s.label).join(', ')}.`;
  return `Incluidos (${inc.length} de ${list.length}): ${inc.map(s=>s.label).join(', ')}. Excluidos: ${out.map(s=>s.label).join(', ')}.`;
}
function sitSociosPanelHtml(){
  const list=sitSocioCatalog();
  if(!list.length) return '<p class="muted" style="margin:0;font-size:13.5px">No hay formularios incluidos con socios o equipos implementadores para filtrar.</p>';
  const excl=sitExclSet(), selN=list.filter(s=>!excl.has(s.key)).length;
  const stCls=selN===list.length?'ok':(selN?'warn':'bad');
  const stTxt=selN===list.length?`Todos (${list.length})`:`${selN} de ${list.length} seleccionados`;
  return `<div class="row" style="justify-content:space-between;margin:0 0 8px;gap:8px">
    <div class="row" style="gap:6px"><button class="btn sm" type="button" data-sitsoc-all>Seleccionar todos</button><button class="btn sm" type="button" data-sitsoc-none>Quitar todos</button></div>
    <span class="status ${stCls}" data-sitsoc-cnt data-sitsoc-badge="1">${stTxt}</span>
  </div>
  <div style="max-height:195px;overflow:auto;padding-right:4px">
    ${list.map(s=>`<label class="check" style="margin:5px 0;font-size:13.5px"><input type="checkbox" data-sitsoc="${esc(s.key)}" ${excl.has(s.key)?'':'checked'} style="margin-top:2px"><span><b>${esc(s.label)}</b> <span class="muted" style="font-size:12.5px">· ${esc(s.meta)}</span></span></label>`).join('')}
  </div>
  <p class="muted" style="font-size:12.5px;margin:8px 0 0">Marca los socios o equipos implementadores que deben contar en ambos SITREP (atenciones, kits y actividades comunitarias de Salud y SMAPS).</p>`;
}
function sitSociosDetailsHtml(){
  const list=sitSocioCatalog();
  if(!list.length) return '';
  const excl=sitExclSet(), selN=list.filter(s=>!excl.has(s.key)).length, filtered=selN!==list.length;
  return `<details class="cat" style="margin:2px 0" ${filtered?'open':''}>
    <summary><span>Socios / equipos a contar</span><span class="cnt" data-sitsoc-cnt>${filtered?`${selN} de ${list.length} seleccionados`:`Todos (${list.length})`}</span></summary>
    <div class="body">
      <div class="row" style="margin:4px 0 6px;gap:6px"><button class="btn sm" type="button" data-sitsoc-all>Seleccionar todos</button><button class="btn sm" type="button" data-sitsoc-none>Quitar todos</button></div>
      ${list.map(s=>`<label style="align-items:flex-start;padding:3px 0"><input type="checkbox" data-sitsoc="${esc(s.key)}" ${excl.has(s.key)?'':'checked'} style="margin-top:3px"><span><b>${esc(s.label)}</b> <span class="cnt">· ${esc(s.meta)}</span></span></label>`).join('')}
    </div>
  </details>`;
}
function bindSitSocios(root){
  if(!root) return;
  const upd=()=>{
    const bxs=[...root.querySelectorAll('[data-sitsoc]')];
    if(!bxs.length) return;
    const selN=bxs.filter(b=>b.checked).length, tot=bxs.length;
    const cnt=root.querySelector('[data-sitsoc-cnt]');
    if(cnt){
      cnt.textContent=selN===tot?`Todos (${tot})`:`${selN} de ${tot} seleccionados`;
      if(cnt.dataset.sitsocBadge){
        cnt.className=`status ${selN===tot?'ok':(selN?'warn':'bad')}`;
      }
    }
  };
  root.querySelectorAll('[data-sitsoc]').forEach(cb=>cb.onchange=()=>{
    const excl=sitExclSet();
    if(cb.checked) excl.delete(cb.dataset.sitsoc); else excl.add(cb.dataset.sitsoc);
    upd();
  });
  const btnAll=root.querySelector('[data-sitsoc-all]');
  if(btnAll) btnAll.onclick=()=>{ const excl=sitExclSet(); root.querySelectorAll('[data-sitsoc]').forEach(cb=>{ cb.checked=true; excl.delete(cb.dataset.sitsoc); }); upd(); };
  const btnNone=root.querySelector('[data-sitsoc-none]');
  if(btnNone) btnNone.onclick=()=>{ const excl=sitExclSet(); root.querySelectorAll('[data-sitsoc]').forEach(cb=>{ cb.checked=false; excl.add(cb.dataset.sitsoc); }); upd(); };
}
const sitExcelDate=ymdStr=>{
  if(!ymdStr||!/^\d{4}-\d{2}-\d{2}$/.test(ymdStr)) return null;
  const [y,m,d]=ymdStr.split('-').map(Number);
  return new Date(Date.UTC(y,m-1,d));
};

function sitrepData(){
  const M=S.mm, F=M.filters, inP=d=>!!d&&(!F.from||d>=F.from)&&(!F.to||d<=F.to), its=mmIncluded(), by=t=>its.find(it=>it.type===t);
  const zero=()=>Object.fromEntries(SIT_STATES.map(s=>[s,0])), sets=()=>Object.fromEntries(SIT_STATES.map(s=>[s,new Set()]));
  const R={cccm:zero(),shelter:sets(),wash:sets(),health:zero(),prot:zero()}, qty={NFI:0,WASH:0};
  const has={cccm:false,shelter:false,wash:false,health:false,prot:false}, aloj=new Set(SIT_ALOJ_NAMES.map(fold));
  let famsTot=0, persTot=0;
  const aggMap=new Map(), kitDetailMap=new Map(), allDates=[];
  const addAgg=(sector,estado,fecha,val)=>{
    if(!fecha||!val) return;
    const k=`${sector}|${estado||''}|${fecha}`;
    let cur=aggMap.get(k);
    if(!cur){ cur={sector,estado:estado||'',famCode:'',fecha,val,dedup:false}; aggMap.set(k,cur); }
    else cur.val+=val;
    allDates.push(fecha);
  };
  const addKitDetail=(sector,estado,famCode,fecha,val)=>{
    if(!fecha||!val) return;
    const k=`${sector}|${estado||''}|${famCode}|${fecha}`;
    if(!kitDetailMap.has(k)) kitDetailMap.set(k,{sector,estado:estado||'',famCode,fecha,val,dedup:true});
    allDates.push(fecha);
  };
  const reg=by('registro');
  if(reg){ has.cccm=true; const o=reg.obj;
    o.fams.forEach(f=>{ if(o.famByNum.get(f.num)!==f||!f.created) return; const n=(o.byFam.get(f.num)||[]).length;
      addAgg('Familias (Total)','',f.created,1);
      if(n>0) addAgg('Personas (Total)','',f.created,n);
      if(n>0&&aloj.has(fold(f.alojamiento))) addAgg('CCCM','La Guaira',f.created,n);
      if(!inP(f.created)) return;
      famsTot++; persTot+=n; if(aloj.has(fold(f.alojamiento))) R.cccm['La Guaira']+=n; }); }
  const kitMap=new Map(), kitRows=[];
  ['nfi','wash'].forEach(t=>{ const it=by(t); if(!it) return; const o=it.obj;
    (o.kits||[]).forEach(k=>{
      if(!k||!k.name||SIT_NO_KIT_RE.test(k.label||k.name)) return;
      const tipo=sitKitType(t,k.name), key=`${tipo}|${fold(k.name)}`;
      if(!kitMap.has(key)) kitMap.set(key,{kit:k.name,tipo,qtyPeriod:0,qtyAll:0});
    });
    o.rows.forEach(a=>{
      if(!sitSocioOk(a.socio)) return;
      const cats=new Set(), allCats=new Set(), inPer=inP(a.fecha), st=sitState(a.estado);
      a.items.forEach(x=>{
        const k=o.kits[x.ki];
        if(!k||!x.q||SIT_NO_KIT_RE.test(k.label||k.name)) return;
        const c=sitKitType(t,k.name), key=`${c}|${fold(k.name)}`;
        let entry=kitMap.get(key);
        if(!entry){ entry={kit:k.name,tipo:c,qtyPeriod:0,qtyAll:0}; kitMap.set(key,entry); }
        entry.qtyAll+=x.q;
        allCats.add(c);
        kitRows.push({caso:a.caso||'',code:a.code||'',fecha:a.fecha||null,tipo:c,kit:entry.kit,q:x.q});
        if(a.fecha) allDates.push(a.fecha);
        if(inPer){ entry.qtyPeriod+=x.q; qty[c]+=x.q; cats.add(c); }
      });
      if(a.fecha&&a.ps.length){
        const famKey=a.caso||(a.fam&&a.fam.code)||a.code||'';
        allCats.forEach(c=>{
          if(c==='NFI') has.shelter=true; else has.wash=true;
          addKitDetail(c==='NFI'?'Shelter and settlements':'WASH',st,famKey,a.fecha,a.ps.length);
        });
      }
      if(inPer){
        cats.forEach(c=>{ const tgt=c==='NFI'?R.shelter:R.wash; if(c==='NFI') has.shelter=true; else has.wash=true; a.ps.forEach(p=>tgt[st].add(p)); });
      }
    });
  });
  kitRows.sort((a,b)=>(a.fecha||'').localeCompare(b.fecha||'')||a.code.localeCompare(b.code)||a.tipo.localeCompare(b.tipo)||a.kit.localeCompare(b.kit));
  const kitCatalog=[...kitMap.values()].sort((a,b)=>a.tipo.localeCompare(b.tipo)||b.qtyPeriod-a.qtyPeriod||b.qtyAll-a.qtyAll||a.kit.localeCompare(b.kit));
  const kitDates=kitRows.map(r=>r.fecha).filter(Boolean).sort();
  const kitFrom=F.from||kitDates[0]||'', kitTo=F.to||kitDates[kitDates.length-1]||'';
  const kitTotalPeriod=kitCatalog.reduce((s,x)=>s+x.qtyPeriod,0);
  ['salud','mental'].forEach(t=>{ const it=by(t); if(!it) return; has.health=true; it.obj.rows.forEach(a=>{
    if(!sitSocioOk(a.socio)) return;
    if(a.fecha) addAgg('Health',sitState(a.estado),a.fecha,1);
    if(inP(a.fecha)) R.health[sitState(a.estado)]++; }); });
  { const it=by('comunitarias'); if(it){ const o=it.obj; o.rows.forEach(a=>{
    if(!sitIsComSalud(a)||(o.sel&&!o.sel.has(a.type))) return;
    has.health=true;
    if(!sitSocioOk(a.socio)) return;
    const tot=sitComSex(a).tot;
    if(a.fecha&&tot>0) addAgg('Health',sitState(a.estado),a.fecha,tot);
    if(inP(a.fecha)&&tot>0) R.health[sitState(a.estado)]+=tot; }); } }
  const protIt=by('proteccion');
  if(protIt){ has.prot=true; protIt.obj.rows.forEach(a=>{
    if(!sitSocioOk(a.socio)) return;
    if(a.fecha) addAgg('Protection',sitState(a.estado),a.fecha,1);
    if(inP(a.fecha)) R.prot[sitState(a.estado)]++; }); }
  { const it=by('psicosocial'); if(it){ has.prot=true; it.obj.rows.forEach(a=>{
    if(!sitSocioOk(a.socio)) return;
    const crossed=a.cross&&protIt&&a.cross.some(b=>sitSocioOk(b.socio));
    if(crossed) return;
    if(a.fecha) addAgg('Protection',sitState(a.estado),a.fecha,1);
    if(inP(a.fecha)) R.prot[sitState(a.estado)]++; }); } }
  const kitDet=[...kitDetailMap.values()].sort((a,b)=>a.sector.localeCompare(b.sector)||a.estado.localeCompare(b.estado)||a.famCode.localeCompare(b.famCode)||a.fecha.localeCompare(b.fecha));
  const aggDet=[...aggMap.values()].sort((a,b)=>a.sector.localeCompare(b.sector)||a.estado.localeCompare(b.estado)||a.fecha.localeCompare(b.fecha));
  const detailRows=[...aggDet,...kitDet];
  allDates.sort();
  const sitFrom=F.from||allDates[0]||'', sitTo=F.to||allDates[allDates.length-1]||'';
  const vals=r=>SIT_STATES.map(s=>typeof r[s]==='number'?r[s]:r[s].size);
  const rows=[['CCCM',vals(R.cccm),null,has.cccm],['Shelter and settlements',vals(R.shelter),qty.NFI,has.shelter],['WASH',vals(R.wash),qty.WASH,has.wash],['Health',vals(R.health),null,has.health],['Protection',vals(R.prot),null,has.prot]];
  const atn=rows.reduce((t,[, v,,h])=>t+(h?v.reduce((a,b)=>a+b,0):0),0);
  return {rows,fams:famsTot,people:persTot,atn,F,has,qty,detailRows,sitFrom,sitTo,kitRows,kitCatalog,kitFrom,kitTo,kitTotalPeriod};
}
async function sitrepExport(){
  mmApplyPeriod();
  const X=sitrepData(), F=X.F, per=F.from&&F.to?`${dmy(F.from)} – ${dmy(F.to)}`:'Todo el periodo';
  const fname=`SITREP${F.from&&F.to?`_${F.from}_a_${F.to}`:''}.xlsx`;
  const criterios=[
    ['CCCM','Todas las personas del Registro de Familias cuyas familias marcaron como alojamiento: Polideportivo José María Vargas, Estadio César Nieves, Estadio Playa Grande, Campo de golf o Mare Abajo. Todas se asignan a La Guaira. Periodo según la fecha de registro.'],
    ['Shelter and settlements','Personas distintas (integrantes de la familia según el Registro) de las entregas que incluyeron kits clasificados como NFI, por estado de la entrega. «Cantidades entregadas»: unidades de kits NFI.'],
    ['WASH','Misma lógica que Shelter, con los kits clasificados como WASH (de los formularios NFI y WASH).'],
    ['Health','Número de líneas de los formularios de salud y salud mental (cada línea es una persona atendida) más la suma de participantes de las actividades comunitarias cuyo Tipo de actividad es «Actividades de salud y SMAPS», por estado de la atención o actividad.'],
    ['Protection','Número de líneas del formulario de protección más las líneas de atención psicosocial (cada línea es una persona atendida), por estado de la atención. Las atenciones psicosociales que también están registradas en el formulario de protección se cuentan una sola vez.'],
    ['Socios / equipos implementadores',sitSociosSummaryText()],
    ['Estados','Las personas de estados distintos a La Guaira, Carabobo, Distrito Capital, Miranda y Yaracuy, o sin estado registrado, se suman a La Guaira.'],
    ['Familias (Total)','Todas las familias del Registro de Familias registradas en el periodo.'],
    ['Personas (Total)','Todas las personas (integrantes) de esas familias del Registro de Familias.'],
    ['Atenciones (Total)','Suma de la columna Total de la tabla (CCCM, Shelter and settlements, WASH, Health y Protection).'],
    ['Personas en kits','En Shelter y WASH se cuentan los integrantes de la familia que figuran en el Registro de Familias, sin repetir dentro de cada estado.'],
    ['Filtro de fecha (tabla superior) y pestaña Atenciones','La tabla superior del SITREP lee de la pestaña «Atenciones» (personas, familias y atenciones) y de la pestaña «Kits» (cantidades entregadas). Las celdas B3 (Fecha desde) y D3 (Fecha hasta) permiten filtrar dinámicamente por rango de fechas o dejarlas vacías para ver todo el acumulado.'],
    ['Cuadro de kits (SITREP) y pestaña Kits','La pestaña «Kits» consolida todas las entregas de los formularios NFI y WASH (Código de familia, Código de asistencia, Fecha, Tipo de kit, Kit y Cantidad). En NFI, todo kit que contenga bidón/bidones, filtros de agua, higiene/kits de higiene o tobo/tobos se clasifica como WASH; en WASH todos los kits son WASH y se excluyen las columnas de servicios (usos y personas de baños, duchas y lavandería, litros de agua potable y personas que accedieron al servicio). El cuadro de kits en la hoja «SITREP» suma las cantidades desde la pestaña «Kits» y permite filtrar dinámicamente por Tipo de kit (Todos, NFI o WASH) y por rango de fechas (Fecha desde / Fecha hasta).']];
  if(window.ExcelJS){
    const wb=new ExcelJS.Workbook(), ws=wb.addWorksheet('SITREP',{views:[{showGridLines:false}]});
    const peach='FFFBE0D4', blue='FFDCE8F7', yellow='FFFFFF00', filterBg='FFFFF9DB', thin={style:'thin',color:{argb:'FF000000'}}, box={top:thin,left:thin,bottom:thin,right:thin};
    ws.columns=[{width:38},{width:15},{width:18},{width:16},{width:12},{width:12},{width:12},{width:3},{width:22},{width:12}];
    ws.getCell('A1').value='SITREP · OIM Venezuela'; ws.getCell('A1').font={bold:true,size:14,color:{argb:'FF0033A0'}};
    ws.getCell('A2').value=`Periodo: ${per} · Generado el ${dmy(TODAY_YMD)}`; ws.getCell('A2').font={italic:true,color:{argb:'FF555555'}};

    // Filtro de fecha para la tabla superior (todo el acumulado o rango personalizado)
    const topFlt=ws.getRow(3);
    topFlt.getCell(1).value='Fecha desde'; topFlt.getCell(1).font={bold:true}; topFlt.getCell(1).border=box; topFlt.getCell(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:blue}};
    const tfFrom=topFlt.getCell(2); tfFrom.value=sitExcelDate(X.sitFrom); tfFrom.numFmt='dd/mm/yyyy'; tfFrom.font={bold:true}; tfFrom.border=box; tfFrom.fill={type:'pattern',pattern:'solid',fgColor:{argb:filterBg}}; tfFrom.alignment={horizontal:'center'};
    topFlt.getCell(3).value='Fecha hasta'; topFlt.getCell(3).font={bold:true}; topFlt.getCell(3).border=box; topFlt.getCell(3).fill={type:'pattern',pattern:'solid',fgColor:{argb:blue}};
    const tfTo=topFlt.getCell(4); tfTo.value=sitExcelDate(X.sitTo); tfTo.numFmt='dd/mm/yyyy'; tfTo.font={bold:true}; tfTo.border=box; tfTo.fill={type:'pattern',pattern:'solid',fgColor:{argb:filterBg}}; tfTo.alignment={horizontal:'center'};
    topFlt.getCell(5).value='Vacío = todo el acumulado'; topFlt.getCell(5).font={italic:true,size:9.5,color:{argb:'FF666666'}};

    const hr=ws.getRow(4); ['Sector',...SIT_STATES,'Total'].forEach((h,i)=>{ const c=hr.getCell(i+1); c.value=h; c.font={bold:true}; c.border=box; });
    const NF='#,##0;-#,##0;"-"', colLet=['B','C','D','E','F'];
    const lastD=Math.max(2,X.detailRows.length+1), lastK=Math.max(2,X.kitRows.length+1);
    X.rows.forEach(([name,v,q,has],i)=>{ const rIdx=5+i, r=ws.getRow(rIdx); r.getCell(1).value=name; r.getCell(1).font={bold:true}; r.getCell(1).border=box;
      v.forEach((n,j)=>{ const c=r.getCell(2+j);
        c.value=has&&X.detailRows.length
          ? {formula:`SUMIFS(Atenciones!$G$2:$G$${lastD},Atenciones!$A$2:$A$${lastD},$A${rIdx},Atenciones!$B$2:$B$${lastD},${colLet[j]}$4)`,result:n}
          : (has?n:null);
        c.numFmt=NF; c.border=box; });
      const t=r.getCell(7); t.value=has?{formula:`SUM(B${rIdx}:F${rIdx})`,result:v.reduce((a,b)=>a+b,0)}:null; t.numFmt=NF; t.border=box; t.fill={type:'pattern',pattern:'solid',fgColor:{argb:blue}};
      if(q!=null&&has){ const a=r.getCell(9), b=r.getCell(10), kitCat=name==='WASH'?'WASH':'NFI';
        a.value='Cantidades entregadas';
        b.value=X.kitRows.length
          ? {formula:`SUMIFS(Kits!$F$2:$F$${lastK},Kits!$D$2:$D$${lastK},"${kitCat}",Kits!$C$2:$C$${lastK},">="&IF($B$3="",0,$B$3),Kits!$C$2:$C$${lastK},"<="&IF($D$3="",999999,$D$3))`,result:q}
          : q;
        b.numFmt='#,##0'; [a,b].forEach(c=>{ c.border=box; c.fill={type:'pattern',pattern:'solid',fgColor:{argb:peach}}; }); } });
    [['Familias (Total)',X.fams,X.has.cccm&&X.detailRows.length?{formula:`SUMIFS(Atenciones!$G$2:$G$${lastD},Atenciones!$A$2:$A$${lastD},"Familias (Total)")`,result:X.fams}:X.fams],
     ['Personas (Total)',X.people,X.has.cccm&&X.detailRows.length?{formula:`SUMIFS(Atenciones!$G$2:$G$${lastD},Atenciones!$A$2:$A$${lastD},"Personas (Total)")`,result:X.people}:X.people],
     ['Atenciones (Total)',X.atn,{formula:'SUM(G5:G9)',result:X.atn}]].forEach(([l,_v,val],i)=>{ const r=ws.getRow(11+i); const a=r.getCell(1), b=r.getCell(2); a.value=l; b.value=val; b.numFmt='#,##0';
      [a,b].forEach(c=>{ c.font={bold:true}; c.border=box; c.fill={type:'pattern',pattern:'solid',fgColor:{argb:yellow}}; }); });
    [[peach,'Cantidades'],[blue,'Personas']].forEach(([col,l],i)=>{ const r=ws.getRow(15+i); const a=r.getCell(1), b=r.getCell(2); a.fill={type:'pattern',pattern:'solid',fgColor:{argb:col}}; b.value=l; [a,b].forEach(c=>c.border=box); });

    // Cuadro de kits entregados (debajo del cuadro principal en la pestaña SITREP)
    ws.getCell('A18').value='Kits entregados (NFI y WASH)';
    ws.getCell('A18').font={bold:true,size:12,color:{argb:'FF0033A0'}};

    const fltRows=[
      ['Tipo de kit','Todos',null,'Desplegable: Todos, NFI o WASH'],
      ['Fecha desde',sitExcelDate(X.kitFrom),'dd/mm/yyyy','Fecha inicial del filtro (vacío = desde el inicio)'],
      ['Fecha hasta',sitExcelDate(X.kitTo),'dd/mm/yyyy','Fecha final del filtro (vacío = hasta el final)']
    ];
    fltRows.forEach(([lbl,val,fmtStr,help],idx)=>{
      const r=ws.getRow(19+idx), cA=r.getCell(1), cB=r.getCell(2), cC=r.getCell(3);
      cA.value=lbl; cA.font={bold:true}; cA.border=box; cA.fill={type:'pattern',pattern:'solid',fgColor:{argb:blue}};
      cB.value=val; cB.font={bold:true}; cB.border=box; cB.fill={type:'pattern',pattern:'solid',fgColor:{argb:filterBg}};
      cB.alignment={horizontal:'center'};
      if(fmtStr) cB.numFmt=fmtStr;
      cC.value=help; cC.font={italic:true,size:9.5,color:{argb:'FF666666'}};
    });
    ws.getCell('B19').dataValidation={
      type:'list',
      allowBlank:true,
      formulae:['"Todos,NFI,WASH"'],
      showErrorMessage:true,
      errorTitle:'Valor no válido',
      error:'Selecciona Todos, NFI o WASH'
    };

    const khr=ws.getRow(23);
    ['Kit','Tipo de kit','Cantidad entregada'].forEach((h,i)=>{
      const c=khr.getCell(i+1);
      c.value=h; c.font={bold:true}; c.border=box;
      c.fill={type:'pattern',pattern:'solid',fgColor:{argb:blue}};
      if(i===1) c.alignment={horizontal:'center'};
      if(i===2) c.alignment={horizontal:'right'};
    });

    X.kitCatalog.forEach((item,idx)=>{
      const rIdx=24+idx, r=ws.getRow(rIdx);
      const cKit=r.getCell(1), cTipo=r.getCell(2), cQty=r.getCell(3);
      cKit.value=item.kit; cKit.border=box;
      cTipo.value=item.tipo; cTipo.border=box; cTipo.alignment={horizontal:'center'};
      cQty.value=X.kitRows.length
        ? {formula:`IF(AND($B$19<>"",$B$19<>"Todos",$B$19<>B${rIdx}),0,SUMIFS(Kits!$F$2:$F$${lastK},Kits!$E$2:$E$${lastK},A${rIdx},Kits!$D$2:$D$${lastK},B${rIdx},Kits!$C$2:$C$${lastK},">="&IF($B$20="",0,$B$20),Kits!$C$2:$C$${lastK},"<="&IF($B$21="",999999,$B$21)))`,result:item.qtyPeriod}
        : 0;
      cQty.numFmt=NF; cQty.border=box;
    });

    const totRowIdx=24+X.kitCatalog.length, tr=ws.getRow(totRowIdx);
    tr.getCell(1).value='Total kits entregados';
    tr.getCell(2).value='';
    tr.getCell(3).value=X.kitCatalog.length
      ? {formula:`SUBTOTAL(9,C24:C${23+X.kitCatalog.length})`,result:X.kitTotalPeriod}
      : 0;
    tr.getCell(3).numFmt=NF;
    [1,2,3].forEach(ci=>{
      const c=tr.getCell(ci);
      c.font={bold:true}; c.border=box;
      c.fill={type:'pattern',pattern:'solid',fgColor:{argb:peach}};
    });
    if(X.kitCatalog.length){
      ws.autoFilter={from:{row:23,column:1},to:{row:23+X.kitCatalog.length,column:3}};
    }

    // Pestaña consolidada «Kits» (NFI + WASH)
    const ks=wb.addWorksheet('Kits',{views:[{state:'frozen',ySplit:1}]});
    ks.columns=[
      {width:20},
      {width:22},
      {width:14},
      {width:14},
      {width:38},
      {width:14}
    ];
    const ksHead=ks.getRow(1);
    ['Código de familia','Código de asistencia','Fecha','Tipo de kit','Kit','Cantidad'].forEach((h,i)=>{
      const c=ksHead.getCell(i+1);
      c.value=h; c.font={bold:true,color:{argb:'FFFFFFFF'}};
      c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF0033A0'}};
      c.border=box;
    });
    X.kitRows.forEach((kr,idx)=>{
      const r=ks.getRow(2+idx);
      r.getCell(1).value=kr.caso;
      r.getCell(2).value=kr.code;
      const cF=r.getCell(3); cF.value=sitExcelDate(kr.fecha); cF.numFmt='dd/mm/yyyy';
      const cT=r.getCell(4); cT.value=kr.tipo; cT.alignment={horizontal:'center'};
      r.getCell(5).value=kr.kit;
      const cQ=r.getCell(6); cQ.value=kr.q; cQ.numFmt='#,##0';
    });
    ks.autoFilter={from:{row:1,column:1},to:{row:Math.max(1,X.kitRows.length+1),column:6}};

    // Pestaña consolidada «Atenciones» (agregada por día + bloques contiguos por familia para cálculo instantáneo en Excel)
    const bs=wb.addWorksheet('Atenciones',{views:[{state:'frozen',ySplit:1}]});
    bs.columns=[
      {width:24},
      {width:16},
      {width:20},
      {width:14},
      {width:12},
      {width:12},
      {width:14}
    ];
    const bsHead=bs.getRow(1);
    ['Sector','Estado','Código de familia','Fecha','Cantidad','En periodo','Cantidad neta'].forEach((h,i)=>{
      const c=bsHead.getCell(i+1);
      c.value=h; c.font={bold:true,color:{argb:'FFFFFFFF'}};
      c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF0033A0'}};
      c.border=box;
    });
    let prevKey='', startRow=2, prevInBlock=false;
    X.detailRows.forEach((dr,idx)=>{
      const rIdx=2+idx, r=bs.getRow(rIdx);
      r.getCell(1).value=dr.sector;
      r.getCell(2).value=dr.estado;
      r.getCell(3).value=dr.famCode;
      const cF=r.getCell(4); cF.value=sitExcelDate(dr.fecha); cF.numFmt='dd/mm/yyyy';
      const cV=r.getCell(5); cV.value=dr.val; cV.numFmt='#,##0';
      const inInit=(!X.sitFrom||dr.fecha>=X.sitFrom)&&(!X.sitTo||dr.fecha<=X.sitTo)?1:0;
      const cP=r.getCell(6); cP.value={formula:`IF(AND(D${rIdx}>=IF(SITREP!$B$3="",0,SITREP!$B$3),D${rIdx}<=IF(SITREP!$D$3="",999999,SITREP!$D$3)),1,0)`,result:inInit}; cP.numFmt='#,##0';
      let netFormula=`IF(F${rIdx}=1,E${rIdx},0)`, netRes=inInit?dr.val:0;
      if(dr.dedup){
        const blkKey=`${dr.sector}|${dr.estado}|${dr.famCode}`;
        if(blkKey!==prevKey){ prevKey=blkKey; startRow=rIdx; prevInBlock=false; }
        if(rIdx>startRow) netFormula=`IF(AND(F${rIdx}=1,SUM($F$${startRow}:$F${rIdx-1})=0),E${rIdx},0)`;
        netRes=(inInit&&!prevInBlock)?dr.val:0;
        if(inInit) prevInBlock=true;
      }
      const cN=r.getCell(7); cN.value={formula:netFormula,result:netRes}; cN.numFmt='#,##0';
    });
    bs.autoFilter={from:{row:1,column:1},to:{row:Math.max(1,X.detailRows.length+1),column:7}};

    const cs=wb.addWorksheet('Criterios'); cs.columns=[{width:28},{width:110}]; cs.getCell('A1').value='Cómo se calcula cada cifra'; cs.getCell('A1').font={bold:true,size:13,color:{argb:'FF0033A0'}};
    criterios.forEach(([a,b],i)=>{ const r=cs.getRow(3+i); r.getCell(1).value=a; r.getCell(1).font={bold:true}; r.getCell(2).value=b; r.getCell(2).alignment={wrapText:true,vertical:'top'}; r.getCell(1).alignment={vertical:'top'}; });
    const buf=await wb.xlsx.writeBuffer();
    await saveFile(fname,new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})); return;
  }
  // Respaldo sin formato (si ExcelJS no cargó)
  const wb=XLSX.utils.book_new(), aoa=[['SITREP · OIM Venezuela'],[`Periodo: ${per}`],['Fecha desde',X.sitFrom||'','Fecha hasta',X.sitTo||''],['Sector',...SIT_STATES,'Total','','Cantidades entregadas'],
    ...X.rows.map(([n,v,q,h])=>[n,...(h?v:v.map(()=>null)),h?v.reduce((a,b)=>a+b,0):null,'',q!=null&&h?q:null]),[],['Familias (Total)',X.fams],['Personas (Total)',X.people],['Atenciones (Total)',X.atn],
    [],['Kits entregados (NFI y WASH)'],['Tipo de kit','Todos'],['Fecha desde',X.kitFrom||''],['Fecha hasta',X.kitTo||''],[],['Kit','Tipo de kit','Cantidad entregada'],
    ...X.kitCatalog.map(k=>[k.kit,k.tipo,k.qtyPeriod]),['Total kits entregados','',X.kitTotalPeriod]];
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(aoa),'SITREP');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Código de familia','Código de asistencia','Fecha','Tipo de kit','Kit','Cantidad'],...X.kitRows.map(r=>[r.caso,r.code,r.fecha||'',r.tipo,r.kit,r.q])]),'Kits');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Sector','Estado','Código de familia','Fecha','Cantidad','Deduplicar'],...X.detailRows.map(r=>[r.sector,r.estado,r.famCode,r.fecha||'',r.val,r.dedup?'Sí':'No'])]),'Atenciones');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Concepto','Criterio'],...criterios]),'Criterios');
  await saveFile(fname,xlsxBlob(wb));
}

/* ============ SITREP versión K ============ */
const SIT_K_NAMES_M=new Set('marcos,darwin,carlos,jose,luis,juan,jesus,pedro,miguel,alexander,anderson,jefferson,emerson,yerson,brayan,bryan,kevin,anthony,yorman,wilmer,edwin,erwin,ender,douglas,franklin,richard,robert,ronald,hector,victor,oscar,daniel,gabriel,rafael,samuel,david,angel,manuel,antonio,francisco,javier,jorge,ramon,simon,eduardo,alejandro,andres,diego,sebastian,mateo,santiago,nicolas,cristian,christian,jonathan,jhon,jhonny,freddy,william,henry,omar,cesar,julio,raul,ruben,felipe,fernando,ricardo,gustavo,alberto,alfredo,arturo,enrique,ernesto,esteban,fabian,gerardo,guillermo,hernan,hugo,ignacio,ivan,jaime,joaquin,joel,leonardo,lorenzo,lucas,marcelo,mario,martin,mauricio,nelson,nestor,orlando,pablo,patricio,roberto,rodrigo,rogelio,sergio,tomas,ulises,vicente,walter,xavier,yohan,yonathan,joshua,luca,bautista,isaias,elias,matias,tobias,jeremias,zacarias,noah,alex,danny,dennis,edgar,efren,elvis,enmanuel,emmanuel,erick,eugenio,felix,francis,gregorio,israel,jairo,jorman,junior,kendry,kleiber,leandro,lenin,maikel,moises,neomar,oswaldo,reinaldo,rey,ronny,wilfredo,yeison,yender,yoel,yovanny,yovani,abraham,adrian,agustin,alvaro,armando,augusto,benjamin,bernardo,camilo,claudio,cristobal,damian,dario,deivis,domingo,eleazar,eloy,emilio,ezequiel,fermin,fidel,german,gilberto,gonzalo,heriberto,humberto,ismael,johan,johander,josue,julian,leonel,luciano,mariano,maximo,melvin,misael,norberto,octavio,ovidio,pascual,pastor,ramiro,randy,renato,rene,rodolfo,roman,romulo,salomon,salvador,saul,segundo,teodoro,valentin,vladimir,williams,wilson,wuilmer,yonaiker,yonder,yorvis'.split(','));
const SIT_K_NAMES_F=new Set('maria,carmen,ana,rosa,genesis,yulimar,daniela,paola,valeria,andrea,carolina,alejandra,gabriela,patricia,claudia,sandra,monica,veronica,laura,lucia,sofia,camila,valentina,isabella,victoria,mariana,natalia,stephanie,estefania,yessica,jessica,yelitza,mileidy,mileidis,yuleidis,yuleidy,karelys,karelis,yusmery,yusmar,yennifer,jennifer,katherine,roxana,grecia,oriana,fabiola,adriana,beatriz,blanca,cecilia,clara,cristina,diana,elena,elizabeth,elsa,erika,esther,evelyn,flor,gloria,graciela,ines,ingrid,irene,isabel,johanna,juana,julia,karla,liliana,lorena,luisa,luz,magdalena,marcela,margarita,marisol,marlene,marta,martha,mayra,mercedes,milagros,miriam,nadia,nancy,nelly,norma,olga,raquel,rebeca,rita,rocio,rosario,consuelo,amparo,ruth,judith,edith,sara,silvia,sonia,susana,teresa,vanessa,virginia,viviana,wendy,xiomara,yolanda,zuleima,yulexy,yulexis,yuraima,yurbis,zoraida,nohelia,noelia,keyla,keila,kemberly,kimberly,stefany,yamileth,yarelys,yarisbel,yaritza,yasmil,yenny,jenny,yohana,yoana,yoleida,yorlenis,yudith,yuliana,yulianny,yusneidy,abigail,adela,agustina,aida,alba,alicia,alma,altagracia,amalia,amanda,amelia,anabel,anais,andreina,angela,angelica,antonia,aracelis,ariana,arianna,astrid,aura,aurora,barbara,belen,belkis,bertha,betzaida,brenda,caridad,carina,carla,catalina,celeste,celia,chiquinquira,cindy,coromoto,dalia,damaris,dayana,debora,deisy,delia,delvalle,denise,desiree,deyanira,digna,dolores,dora,doris,dulce,elba,eliana,elisa,elvira,emilia,emma,esmeralda,esperanza,estela,estrella,eugenia,eunice,eva,fanny,fatima,felicia,fernanda,flora,francisca,geraldine,gisela,gladys,glenda,gregoria,guadalupe,haydee,helena,hilda,iliana,indira,irma,ivonne,jacqueline,jaqueline,jazmin,jimena,josefa,josefina,julieta,karina,katty,kelly,kenia,leonor,leticia,lidia,ligia,lilia,lina,linda,lissette,liz,lourdes,lucila,magaly,maite,manuela,marbella,marianela,maribel,maricela,mariela,marina,maritza,marjorie,matilde,mayerling,melanie,melissa,migdalia,mildred,mireya,morela,myriam,natacha,nayibe,neida,nereida,neyda,nidia,nieves,noemi,nora,noris,nuria,odalis,ofelia,omaira,otilia,pamela,pastora,paula,paulina,perla,petra,pilar,priscila,rafaela,ramona,reina,renata,reyna,romina,rosalba,rosalia,rosana,rosaura,rosibel,rubi,salome,samanta,samantha,sarai,scarlet,selena,sheila,shirley,silvana,socorro,sol,soledad,soraya,stefania,sulay,tamara,tania,tatiana,valery,vanesa,vilma,violeta,waleska,ximena,yadira,yajaira,yamila,yaneth,yanira,yaquelin,yarelis,yasmin,yazmin,yesenia,yessenia,yolimar,yomaira,yoselin,yoselyn,yris,ysabel,yuleima,yulitza,yusleidy,zaida,zaira,zulay,zulema,zulma'.split(','));

function sitHashStr(s){
  const str=String(s||'');
  let h=0;
  for(let i=0;i<str.length;i++) h=((h*31)+str.charCodeAt(i))|0;
  return Math.abs(h);
}

function sitResolveSex(p,fallbackName,fallbackKey,cache,stats){
  if(p&&typeof p==='object'&&cache.has(p)) return cache.get(p);
  const ns=normSexo(p&&typeof p==='object'?p.sexo:null);
  if(ns==='Hombre'||ns==='Mujer'){
    if(p&&typeof p==='object') cache.set(p,ns);
    return ns;
  }
  if(stats) stats.imputed++;
  let res=null;
  if(p&&typeof p==='object'&&typeof isPreg==='function'&&isPreg(p)) res='Mujer';
  if(!res){
    const nm=String((p&&typeof p==='object'&&p.name)||fallbackName||'').trim();
    const seed=sitHashStr(p&&typeof p==='object'?`${p.fam??''}|${p.n??''}|${nm}`:`${fallbackKey||''}|${nm}`);
    if(typeof mmInferSex==='function'){
      res=mmInferSex({name:nm,perfil:(p&&typeof p==='object'&&p.perfil)||null},seed).sexo;
    } else {
      const toks=nm.split(/\s+/).filter(Boolean);
      for(const tok of toks.slice(0,2)){
        const fn=fold(tok);
        if(!fn||fn.length<2) continue;
        if(SIT_K_NAMES_M.has(fn)){ res='Hombre'; break; }
        if(SIT_K_NAMES_F.has(fn)){ res='Mujer'; break; }
      }
      if(!res){
        const fn=fold(toks[0]||'');
        if(fn.length>=3){
          if(/(o|os|win|son|er|iel|on)$/.test(fn)) res='Hombre';
          else if(/(a|th|lyn|lin|ys|is)$/.test(fn)) res='Mujer';
        }
      }
      if(!res) res=seed%2===0?'Mujer':'Hombre';
    }
  }
  res=res==='Hombre'?'Hombre':'Mujer';
  if(p&&typeof p==='object') cache.set(p,res);
  return res;
}

function sitKitCatK(formType,o,ki,k){
  if(formType==='wash') return 'WASH';
  if(sitIsWashKit(k.name)) return 'WASH';
  if(o&&Array.isArray(o.cat)&&o.cat[ki]==='WASH') return 'WASH';
  return 'NFI';
}

function sitrepKData(){
  const M=S.mm, F=M.filters, inP=d=>!!d&&(!F.from||d>=F.from)&&(!F.to||d<=F.to), its=mmIncluded(), by=t=>its.find(it=>it.type===t);
  const sexCache=new Map(), stats={imputed:0};
  const aloj=new Set(SIT_ALOJ_NAMES.map(fold));
  const allDates=[], regRows=[], aggMap=new Map(), kitFamMap=new Map(), allKitRows=[], kitMap=new Map();

  const addAgg=(servicio,fecha,h,m)=>{
    if(!fecha||(h===0&&m===0)) return;
    const k=`${servicio}|${fecha}`;
    let cur=aggMap.get(k);
    if(!cur){ cur={servicio,famCode:'',fecha,h,m,dedup:false}; aggMap.set(k,cur); }
    else { cur.h+=h; cur.m+=m; }
    allDates.push(fecha);
  };
  const addFamDedup=(servicio,famCode,fecha,h,m)=>{
    if(!fecha||(h===0&&m===0)) return;
    const k=`${servicio}|${famCode}|${fecha}`;
    if(!kitFamMap.has(k)) kitFamMap.set(k,{servicio,famCode,fecha,h,m,dedup:true});
    allDates.push(fecha);
  };

  let benefUnicos=0;
  const cnt={
    aloj:{h:0,m:0},
    nfi:{hSet:new Set(),mSet:new Set(),qty:0},
    salud:{h:0,m:0},
    wash:{hSet:new Set(),mSet:new Set(),qty:0},
    prot:{h:0,m:0,qty:0}
  };

  // 1. Registro de Familias -> Beneficiarios únicos + Alojamiento temporal
  const reg=by('registro');
  if(reg){
    const o=reg.obj;
    o.fams.forEach(f=>{
      if(o.famByNum.get(f.num)!==f||!f.created) return;
      const ps=o.byFam.get(f.num)||[];
      let h=0, m=0;
      ps.forEach(p=>{
        const sx=sitResolveSex(p,p.name,`reg|${f.num}|${p.n}`,sexCache,stats);
        if(sx==='Hombre') h++; else m++;
      });
      const isAlojTemp=aloj.has(fold(f.alojamiento));
      regRows.push({code:f.code||'',fecha:f.created,estado:f.estado||'',alojamiento:f.alojamiento||'',esAlojTemp:isAlojTemp?'Sí':'No',h,m,tot:h+m});
      allDates.push(f.created);
      if(isAlojTemp&&(h+m)>0) addAgg('Alojamiento temporal',f.created,h,m);
      if(inP(f.created)){
        benefUnicos+=h+m;
        if(isAlojTemp){ cnt.aloj.h+=h; cnt.aloj.m+=m; }
      }
    });
  }
  regRows.sort((a,b)=>a.fecha.localeCompare(b.fecha)||a.code.localeCompare(b.code));

  // 2. Kits NFI y WASH -> Artículos esenciales y Agua, Saneamiento e Higiene (con reclasificación NFI -> WASH)
  ['nfi','wash'].forEach(t=>{
    const it=by(t); if(!it) return; const o=it.obj;
    (o.kits||[]).forEach((k,ki)=>{
      if(!k||!k.name||SIT_NO_KIT_RE.test(k.label||k.name)) return;
      const tipo=sitKitCatK(t,o,ki,k), key=`${tipo}|${fold(k.name)}`;
      if(!kitMap.has(key)) kitMap.set(key,{kit:k.name,tipo,qtyPeriod:0,qtyAll:0});
    });
    o.rows.forEach(a=>{
      if(!sitSocioOk(a.socio)) return;
      const cats=new Set(), allCats=new Set(), inPer=inP(a.fecha);
      a.items.forEach(x=>{
        const k=o.kits[x.ki];
        if(!k||!x.q||SIT_NO_KIT_RE.test(k.label||k.name)) return;
        const c=sitKitCatK(t,o,x.ki,k), key=`${c}|${fold(k.name)}`;
        let entry=kitMap.get(key);
        if(!entry){ entry={kit:k.name,tipo:c,qtyPeriod:0,qtyAll:0}; kitMap.set(key,entry); }
        entry.qtyAll+=x.q;
        allCats.add(c);
        allKitRows.push({caso:a.caso||'',code:a.code||'',fecha:a.fecha||null,tipo:c,kit:entry.kit,q:x.q});
        if(a.fecha) allDates.push(a.fecha);
        if(inPer){
          entry.qtyPeriod+=x.q;
          if(c==='NFI') cnt.nfi.qty+=x.q; else cnt.wash.qty+=x.q;
          cats.add(c);
        }
      });
      if(a.fecha&&a.ps&&a.ps.length&&allCats.size){
        let h=0, m=0;
        a.ps.forEach(p=>{
          const sx=sitResolveSex(p,p.name,`kit|${a.caso}|${p.n}`,sexCache,stats);
          if(sx==='Hombre') h++; else m++;
        });
        const famKey=a.num!=null?`F-${String(a.num).padStart(6,'0')}`:(a.caso||(a.fam&&a.fam.code)||a.code||'');
        allCats.forEach(c=>{
          addFamDedup(c==='NFI'?'Artículos esenciales':'Agua, Saneamiento e Higiene',famKey,a.fecha,h,m);
        });
        if(inPer){
          cats.forEach(c=>{
            const tgt=c==='NFI'?cnt.nfi:cnt.wash;
            a.ps.forEach(p=>{
              const sx=sitResolveSex(p,p.name,`kit|${a.caso}|${p.n}`,sexCache,stats);
              if(sx==='Hombre') tgt.hSet.add(p); else tgt.mSet.add(p);
            });
          });
        }
      }
    });
  });

  // 3. Salud, Salud mental y Actividades comunitarias ("Actividades de salud y SMAPS") -> Salud
  ['salud','mental'].forEach(t=>{
    const it=by(t); if(!it) return;
    it.obj.rows.forEach((a,idx)=>{
      if(!a.fecha||!sitSocioOk(a.socio)) return;
      const sx=sitResolveSex(a.p,a.benef,`${t}|${a.pkey||a.code||idx}`,sexCache,stats);
      const h=sx==='Hombre'?1:0, m=sx==='Mujer'?1:0;
      addAgg('Salud',a.fecha,h,m);
      if(inP(a.fecha)){ cnt.salud.h+=h; cnt.salud.m+=m; }
    });
  });
  {
    const it=by('comunitarias');
    if(it){
      const o=it.obj;
      o.rows.forEach(a=>{
        if(!a.fecha||!sitIsComSalud(a)||(o.sel&&!o.sel.has(a.type))||!sitSocioOk(a.socio)) return;
        const {h,m}=sitComSex(a,stats);
        if(h===0&&m===0) return;
        addAgg('Salud',a.fecha,h,m);
        if(inP(a.fecha)){ cnt.salud.h+=h; cnt.salud.m+=m; }
      });
    }
  }

  // 4. Protección (con kits de dignidad) y Atención psicosocial (sin cruce duplicado) -> Protección
  const protItK=by('proteccion');
  if(protItK){
    protItK.obj.rows.forEach((a,idx)=>{
      if(!sitSocioOk(a.socio)) return;
      const inPer=inP(a.fecha);
      if(a.fecha){
        const sx=sitResolveSex(a.p,a.benef,`prot|${a.pkey||a.code||idx}`,sexCache,stats);
        const h=sx==='Hombre'?1:0, m=sx==='Mujer'?1:0;
        addAgg('Protección',a.fecha,h,m);
        if(inPer){ cnt.prot.h+=h; cnt.prot.m+=m; }
      }
      [['Echo kit dignidad',a.kitEcho],['US kit dignidad',a.kitUs],['DHR Kit dignidad',a.kitDhr]].forEach(([kName,q])=>{
        if(!q||q<=0) return;
        allKitRows.push({caso:a.caso||'',code:a.code||'',fecha:a.fecha||null,tipo:'Protección',kit:kName,q});
        if(a.fecha) allDates.push(a.fecha);
        if(inPer) cnt.prot.qty+=q;
      });
    });
  }
  {
    const it=by('psicosocial');
    if(it){
      it.obj.rows.forEach((a,idx)=>{
        if(!a.fecha||!sitSocioOk(a.socio)) return;
        const crossed=a.cross&&protItK&&a.cross.some(b=>sitSocioOk(b.socio));
        if(crossed) return;
        const sx=sitResolveSex(a.p,a.benef,`psi|${a.pkey||a.code||idx}`,sexCache,stats);
        const h=sx==='Hombre'?1:0, m=sx==='Mujer'?1:0;
        addAgg('Protección',a.fecha,h,m);
        if(inP(a.fecha)){ cnt.prot.h+=h; cnt.prot.m+=m; }
      });
    }
  }

  allKitRows.sort((a,b)=>(a.fecha||'').localeCompare(b.fecha||'')||a.tipo.localeCompare(b.tipo)||a.code.localeCompare(b.code)||a.kit.localeCompare(b.kit));
  const kitCatalog=[...kitMap.values()].sort((a,b)=>a.tipo.localeCompare(b.tipo)||b.qtyPeriod-a.qtyPeriod||b.qtyAll-a.qtyAll||a.kit.localeCompare(b.kit));
  const kitTotalPeriod=kitCatalog.reduce((s,x)=>s+x.qtyPeriod,0);

  const aggDet=[...aggMap.values()].sort((a,b)=>a.servicio.localeCompare(b.servicio)||a.fecha.localeCompare(b.fecha));
  const famDet=[...kitFamMap.values()].sort((a,b)=>a.servicio.localeCompare(b.servicio)||a.famCode.localeCompare(b.famCode)||a.fecha.localeCompare(b.fecha));
  const attRows=[...aggDet,...famDet];

  allDates.sort();
  const sitFrom=F.from||allDates[0]||'', sitTo=F.to||allDates[allDates.length-1]||'';

  const services=[
    {name:'Alojamiento temporal',h:cnt.aloj.h,m:cnt.aloj.m,qtyCat:null,qty:null},
    {name:'Artículos esenciales',h:cnt.nfi.hSet.size,m:cnt.nfi.mSet.size,qtyCat:'NFI',qty:cnt.nfi.qty},
    {name:'Salud',h:cnt.salud.h,m:cnt.salud.m,qtyCat:null,qty:null},
    {name:'Agua, Saneamiento e Higiene',h:cnt.wash.hSet.size,m:cnt.wash.mSet.size,qtyCat:'WASH',qty:cnt.wash.qty},
    {name:'Protección',h:cnt.prot.h,m:cnt.prot.m,qtyCat:'Protección',qty:cnt.prot.qty}
  ];
  const servBrindados=services.reduce((s,r)=>s+r.h+r.m,0);

  return {F,sitFrom,sitTo,benefUnicos,servBrindados,services,regRows,attRows,allKitRows,kitCatalog,kitTotalPeriod,imputedSex:stats.imputed};
}

async function sitrepKExport(){
  mmApplyPeriod();
  const X=sitrepKData(), F=X.F;
  const fname=`SITREP_version_K${F.from&&F.to?`_${F.from}_a_${F.to}`:''}.xlsx`;
  const criterios=[
    ['Filtro superior de fechas','Las celdas B1 (Fecha desde) y D1 (Fecha hasta) filtran dinámicamente todos los indicadores superiores, la Tabla de Sexo simplificada, las cantidades entregadas y (por defecto) el cuadro inferior de kits. Si se dejan vacías, se muestra todo el acumulado.'],
    ['Beneficiarios únicos','Conteo de personas (pestaña beneficiaries_vzl vinculada a familias únicas en vzl_cases) del Registro de Familias según la fecha de registro, leído desde la pestaña oculta «Registro».'],
    ['Servicios brindados','Suma de la columna Total de la Tabla de Sexo simplificada (personas alcanzadas en cada servicio).'],
    ['Asignación de sexo (Hombre / Mujer)',`Toda persona sin sexo registrado o con un valor distinto de Hombre o Mujer se asigna de forma determinística a Hombre o Mujer (por condición de embarazo/lactancia, por nombre de pila, por terminación del nombre o por semilla fija por persona), garantizando que Hombre + Mujer cuadre al 100 % con el Total. Registros con sexo imputado en esta corrida: ${X.imputedSex}.`],
    ['Alojamiento temporal','Personas del Registro de Familias cuyas familias marcaron como alojamiento: Polideportivo José María Vargas, Estadio César Nieves, Estadio Playa Grande, Campo de golf o Mare Abajo, según la fecha de registro.'],
    ['Artículos esenciales','Personas distintas (integrantes de la familia según el Registro, sin repetir familia en el periodo seleccionado) beneficiadas por entregas de kits clasificados como NFI. «Cantidades entregadas»: suma de unidades de kits NFI.'],
    ['Salud','Atenciones de los formularios de salud y salud mental (cada línea representa a una persona atendida en esa consulta/sesión) más la suma de participantes de las actividades comunitarias cuyo Tipo de actividad es «Actividades de salud y SMAPS», desglosadas por sexo (niños y hombres en Hombre; niñas y mujeres en Mujer).'],
    ['Socios / equipos implementadores',sitSociosSummaryText()],
    ['Agua, Saneamiento e Higiene','Personas distintas (integrantes de la familia según el Registro, sin repetir familia en el periodo seleccionado) beneficiadas por entregas de kits WASH, incluyendo tanto el formulario WASH como los kits del formulario NFI que tributan a WASH (bidones, filtros de agua, kits de higiene, tobos o los clasificados manualmente como WASH). Se excluyen columnas de usos/litros de servicios. «Cantidades entregadas»: suma de unidades de kits WASH.'],
    ['Protección','Atenciones del formulario de protección más las atenciones psicosociales no duplicadas con protección, desglosadas por sexo. «Cantidades entregadas»: suma de kits de dignidad registrados en el Excel de protección (Echo kit dignidad, US kit dignidad y DHR Kit dignidad).'],
    ['Cuadro inferior de kits (NFI y WASH)','Lista el catálogo de kits NFI y WASH entregados con filtro dinámico por Tipo de kit (Todos, NFI o WASH) y rango de fechas vinculado por defecto a B1 y D1.'],
    ['Pestañas ocultas de respaldo','Las pestañas «Registro», «Atenciones», «Kits» y «Criterios» quedan ocultas para mantener limpia la presentación; haz clic derecho sobre la pestaña «SITREP» → «Mostrar…» en Excel para auditar todas las bases y fórmulas.']
  ];

  if(window.ExcelJS){
    const wb=new ExcelJS.Workbook();
    const ws=wb.addWorksheet('SITREP',{views:[{showGridLines:false}]});
    const darkTeal='FF156082', bandBlue='FFC0E6F5', white='FFFFFFFF', yellow='FFFFFF00', filterBg='FFFFF9DB';
    const thinBlack={style:'thin',color:{argb:'FF000000'}}, thinCyan={style:'thin',color:{argb:'FF44B3E1'}};
    const boxBlack={top:thinBlack,left:thinBlack,bottom:thinBlack,right:thinBlack};
    const NF='#,##0';

    ws.columns=[{width:38},{width:15},{width:15},{width:15},{width:23}];

    const lastR=Math.max(2,X.regRows.length+1);
    const lastA=Math.max(2,X.attRows.length+1);
    const lastK=Math.max(2,X.allKitRows.length+1);

    // Fila 1: Filtro de rango de fechas arriba de todo
    const rFlt=ws.getRow(1);
    rFlt.height=20;
    const fLbl1=rFlt.getCell(1); fLbl1.value='Fecha desde'; fLbl1.font={bold:true,color:{argb:white}}; fLbl1.fill={type:'pattern',pattern:'solid',fgColor:{argb:darkTeal}}; fLbl1.border=boxBlack; fLbl1.alignment={vertical:'middle'};
    const fFrom=rFlt.getCell(2); fFrom.value=sitExcelDate(X.sitFrom); fFrom.numFmt='dd/mm/yyyy'; fFrom.font={bold:true}; fFrom.fill={type:'pattern',pattern:'solid',fgColor:{argb:filterBg}}; fFrom.border=boxBlack; fFrom.alignment={horizontal:'center',vertical:'middle'};
    const fLbl2=rFlt.getCell(3); fLbl2.value='Fecha hasta'; fLbl2.font={bold:true,color:{argb:white}}; fLbl2.fill={type:'pattern',pattern:'solid',fgColor:{argb:darkTeal}}; fLbl2.border=boxBlack; fLbl2.alignment={vertical:'middle'};
    const fTo=rFlt.getCell(4); fTo.value=sitExcelDate(X.sitTo); fTo.numFmt='dd/mm/yyyy'; fTo.font={bold:true}; fTo.fill={type:'pattern',pattern:'solid',fgColor:{argb:filterBg}}; fTo.border=boxBlack; fTo.alignment={horizontal:'center',vertical:'middle'};
    const fHint=rFlt.getCell(5); fHint.value='Vacío = todo el acumulado'; fHint.font={italic:true,size:9.5,color:{argb:'FF666666'}}; fHint.alignment={vertical:'middle'};

    ws.getRow(2).height=10;

    // Filas 3 y 4: Beneficiarios únicos y Servicios brindados (idéntico a la imagen)
    const kpiRows=[
      ['Beneficiarios únicos', X.regRows.length
        ? {formula:`SUMIFS(Registro!$G$2:$G$${lastR},Registro!$B$2:$B$${lastR},">="&IF($B$1="",0,$B$1),Registro!$B$2:$B$${lastR},"<="&IF($D$1="",999999,$D$1))`,result:X.benefUnicos}
        : X.benefUnicos],
      ['Servicios brindados', {formula:'SUM(D10:D14)',result:X.servBrindados}]
    ];
    kpiRows.forEach(([lbl,val],idx)=>{
      const r=ws.getRow(3+idx);
      r.height=20;
      const cA=r.getCell(1), cB=r.getCell(2);
      cA.value=lbl;
      cA.font={size:11,color:{argb:white}};
      cA.fill={type:'pattern',pattern:'solid',fgColor:{argb:darkTeal}};
      cA.alignment={vertical:'middle'};
      cA.border={top:idx===0?thinBlack:undefined,bottom:idx===1?thinBlack:undefined,left:thinBlack,right:thinBlack};
      cB.value=val;
      cB.numFmt=NF;
      cB.font={bold:true,size:11,color:{argb:'FF000000'}};
      cB.fill={type:'pattern',pattern:'solid',fgColor:{argb:white}};
      cB.alignment={horizontal:'right',vertical:'middle'};
      cB.border=boxBlack;
    });

    ws.getRow(5).height=12;

    // Fila 6: Banner amarillo TABLA DE SEXO SIMPLIFICADA
    const rBanner=ws.getRow(6);
    rBanner.height=20;
    const cBan=rBanner.getCell(1);
    cBan.value='TABLA DE SEXO SIMPLIFICADA';
    cBan.font={bold:true,size:11,color:{argb:'FF000000'}};
    cBan.fill={type:'pattern',pattern:'solid',fgColor:{argb:yellow}};
    cBan.alignment={vertical:'middle'};

    ws.getRow(7).height=10;

    // Fila 8: Subtítulo Tabla de Sexo simplificada
    const rSub=ws.getRow(8);
    rSub.height=19;
    rSub.getCell(1).value='Tabla de Sexo simplificada';
    rSub.getCell(1).font={size:11,color:{argb:'FF000000'}};
    rSub.getCell(1).alignment={vertical:'middle'};

    // Fila 9: Encabezado de la tabla principal
    const rHead=ws.getRow(9);
    rHead.height=20;
    ['Servicio','Hombre','Mujer','Total','Cantidades entregadas'].forEach((h,i)=>{
      const c=rHead.getCell(i+1);
      c.value=h;
      c.font={bold:true,size:11,color:{argb:white}};
      c.fill={type:'pattern',pattern:'solid',fgColor:{argb:darkTeal}};
      c.alignment={horizontal:i===0?'left':'right',vertical:'middle'};
      c.border={top:thinCyan,bottom:thinCyan,left:i===0?thinCyan:undefined,right:i===4?thinCyan:undefined};
    });

    // Filas 10 a 14: Servicios desglosados por Hombre, Mujer, Total y Cantidades entregadas
    X.services.forEach((srv,i)=>{
      const rIdx=10+i, r=ws.getRow(rIdx), bg=i%2===0?bandBlue:white;
      r.height=20;
      const cSrv=r.getCell(1), cH=r.getCell(2), cM=r.getCell(3), cT=r.getCell(4), cQ=r.getCell(5);
      cSrv.value=srv.name;
      cH.value=X.attRows.length
        ? {formula:`SUMIFS(Atenciones!$H$2:$H$${lastA},Atenciones!$A$2:$A$${lastA},$A${rIdx})`,result:srv.h}
        : srv.h;
      cM.value=X.attRows.length
        ? {formula:`SUMIFS(Atenciones!$I$2:$I$${lastA},Atenciones!$A$2:$A$${lastA},$A${rIdx})`,result:srv.m}
        : srv.m;
      cT.value={formula:`SUM(B${rIdx}:C${rIdx})`,result:srv.h+srv.m};
      if(srv.qtyCat){
        cQ.value=X.allKitRows.length
          ? {formula:`SUMIFS(Kits!$F$2:$F$${lastK},Kits!$D$2:$D$${lastK},"${srv.qtyCat}",Kits!$C$2:$C$${lastK},">="&IF($B$1="",0,$B$1),Kits!$C$2:$C$${lastK},"<="&IF($D$1="",999999,$D$1))`,result:srv.qty}
          : srv.qty;
        cQ.numFmt=NF;
      } else {
        cQ.value=null;
      }
      [cH,cM,cT].forEach(c=>{ c.numFmt=NF; });
      [cSrv,cH,cM,cT,cQ].forEach((c,ci)=>{
        c.font={size:11,color:{argb:'FF000000'}};
        c.fill={type:'pattern',pattern:'solid',fgColor:{argb:bg}};
        c.alignment={horizontal:ci===0?'left':'right',vertical:'middle'};
        c.border={
          top:thinCyan,
          bottom:thinCyan,
          left:ci===0?thinCyan:undefined,
          right:(ci===3||ci===4)?thinCyan:undefined
        };
      });
    });

    ws.getRow(15).height=12;
    ws.getRow(16).height=10;

    // Cuadro inferior: Kits entregados (NFI y WASH), igual que en el SITREP actual
    const rKitTitle=ws.getRow(17);
    rKitTitle.height=22;
    rKitTitle.getCell(1).value='Kits entregados (NFI y WASH)';
    rKitTitle.getCell(1).font={bold:true,size:12,color:{argb:darkTeal}};
    rKitTitle.getCell(1).alignment={vertical:'middle'};

    const sitSerial=ymdStr=>{
      if(!ymdStr||!/^\d{4}-\d{2}-\d{2}$/.test(ymdStr)) return '';
      const [y,m,d]=ymdStr.split('-').map(Number);
      return (Date.UTC(y,m-1,d)-Date.UTC(1899,11,30))/86400000;
    };
    const fltRows=[
      ['Tipo de kit','Todos',null,'Desplegable: Todos, NFI o WASH'],
      ['Fecha desde',{formula:'IF(B1="","",B1)',result:sitSerial(X.sitFrom)},'dd/mm/yyyy','Vinculada a B1 (puedes escribir otra fecha)'],
      ['Fecha hasta',{formula:'IF(D1="","",D1)',result:sitSerial(X.sitTo)},'dd/mm/yyyy','Vinculada a D1 (puedes escribir otra fecha)']
    ];
    fltRows.forEach(([lbl,val,fmtStr,help],idx)=>{
      const r=ws.getRow(18+idx), cA=r.getCell(1), cB=r.getCell(2), cC=r.getCell(3);
      r.height=19;
      cA.value=lbl; cA.font={bold:true,color:{argb:white}}; cA.border=boxBlack; cA.fill={type:'pattern',pattern:'solid',fgColor:{argb:darkTeal}}; cA.alignment={vertical:'middle'};
      cB.value=val; cB.font={bold:true}; cB.border=boxBlack; cB.fill={type:'pattern',pattern:'solid',fgColor:{argb:filterBg}};
      cB.alignment={horizontal:'center',vertical:'middle'};
      if(fmtStr) cB.numFmt=fmtStr;
      cC.value=help; cC.font={italic:true,size:9.5,color:{argb:'FF666666'}}; cC.alignment={vertical:'middle'};
    });
    ws.getCell('B18').dataValidation={
      type:'list',
      allowBlank:true,
      formulae:['"Todos,NFI,WASH"'],
      showErrorMessage:true,
      errorTitle:'Valor no válido',
      error:'Selecciona Todos, NFI o WASH'
    };

    ws.getRow(21).height=10;

    const khr=ws.getRow(22);
    khr.height=20;
    ['Kit','Tipo de kit','Cantidad entregada'].forEach((h,i)=>{
      const c=khr.getCell(i+1);
      c.value=h; c.font={bold:true,color:{argb:white}};
      c.fill={type:'pattern',pattern:'solid',fgColor:{argb:darkTeal}};
      c.border={top:thinCyan,bottom:thinCyan,left:i===0?thinCyan:undefined,right:i===2?thinCyan:undefined};
      c.alignment={horizontal:i===0?'left':(i===1?'center':'right'),vertical:'middle'};
    });

    X.kitCatalog.forEach((item,idx)=>{
      const rIdx=23+idx, r=ws.getRow(rIdx), bg=idx%2===0?bandBlue:white;
      r.height=19;
      const cKit=r.getCell(1), cTipo=r.getCell(2), cQty=r.getCell(3);
      cKit.value=item.kit;
      cTipo.value=item.tipo;
      cQty.value=X.allKitRows.length
        ? {formula:`IF(AND($B$18<>"",$B$18<>"Todos",$B$18<>B${rIdx}),0,SUMIFS(Kits!$F$2:$F$${lastK},Kits!$E$2:$E$${lastK},A${rIdx},Kits!$D$2:$D$${lastK},B${rIdx},Kits!$C$2:$C$${lastK},">="&IF($B$19="",0,$B$19),Kits!$C$2:$C$${lastK},"<="&IF($B$20="",999999,$B$20)))`,result:item.qtyPeriod}
        : 0;
      cQty.numFmt=NF;
      [cKit,cTipo,cQty].forEach((c,ci)=>{
        c.fill={type:'pattern',pattern:'solid',fgColor:{argb:bg}};
        c.border={top:thinCyan,bottom:thinCyan,left:ci===0?thinCyan:undefined,right:ci===2?thinCyan:undefined};
        c.alignment={horizontal:ci===0?'left':(ci===1?'center':'right'),vertical:'middle'};
      });
    });

    const totRowIdx=23+X.kitCatalog.length, tr=ws.getRow(totRowIdx);
    tr.height=20;
    tr.getCell(1).value='Total kits entregados';
    tr.getCell(2).value='';
    tr.getCell(3).value=X.kitCatalog.length
      ? {formula:`SUBTOTAL(9,C23:C${22+X.kitCatalog.length})`,result:X.kitTotalPeriod}
      : 0;
    tr.getCell(3).numFmt=NF;
    [1,2,3].forEach(ci=>{
      const c=tr.getCell(ci);
      c.font={bold:true,color:{argb:white}};
      c.fill={type:'pattern',pattern:'solid',fgColor:{argb:darkTeal}};
      c.border={top:thinBlack,bottom:thinBlack,left:ci===1?thinBlack:undefined,right:ci===3?thinBlack:undefined};
      c.alignment={horizontal:ci===3?'right':'left',vertical:'middle'};
    });
    if(X.kitCatalog.length){
      ws.autoFilter={from:{row:22,column:1},to:{row:22+X.kitCatalog.length,column:3}};
    }

    // ============ PESTAÑAS OCULTAS DE CÁLCULO ============

    // 1. Pestaña oculta «Registro» (base de Beneficiarios únicos)
    const rs=wb.addWorksheet('Registro',{state:'hidden',views:[{state:'frozen',ySplit:1}]});
    rs.columns=[{width:20},{width:16},{width:18},{width:30},{width:12},{width:12},{width:18}];
    const rsHead=rs.getRow(1);
    ['Código de familia','Fecha de registro','Estado','Alojamiento','Hombre','Mujer','Total beneficiarios'].forEach((h,i)=>{
      const c=rsHead.getCell(i+1);
      c.value=h; c.font={bold:true,color:{argb:white}};
      c.fill={type:'pattern',pattern:'solid',fgColor:{argb:darkTeal}};
      c.border=boxBlack;
    });
    X.regRows.forEach((rr,idx)=>{
      const r=rs.getRow(2+idx);
      r.getCell(1).value=rr.code;
      const cF=r.getCell(2); cF.value=sitExcelDate(rr.fecha); cF.numFmt='dd/mm/yyyy';
      r.getCell(3).value=rr.estado;
      r.getCell(4).value=rr.alojamiento;
      const cH=r.getCell(5); cH.value=rr.h; cH.numFmt=NF;
      const cM=r.getCell(6); cM.value=rr.m; cM.numFmt=NF;
      const cT=r.getCell(7); cT.value=rr.tot; cT.numFmt=NF;
    });
    rs.autoFilter={from:{row:1,column:1},to:{row:Math.max(1,X.regRows.length+1),column:7}};

    // 2. Pestaña oculta «Atenciones» (base de Servicios brindados por Hombre y Mujer con deduplicación dinámica)
    const bs=wb.addWorksheet('Atenciones',{state:'hidden',views:[{state:'frozen',ySplit:1}]});
    bs.columns=[{width:28},{width:20},{width:14},{width:12},{width:12},{width:12},{width:12},{width:14},{width:14}];
    const bsHead=bs.getRow(1);
    ['Servicio','Código de familia','Fecha','Hombre','Mujer','Total','En periodo','Hombre neto','Mujer neta'].forEach((h,i)=>{
      const c=bsHead.getCell(i+1);
      c.value=h; c.font={bold:true,color:{argb:white}};
      c.fill={type:'pattern',pattern:'solid',fgColor:{argb:darkTeal}};
      c.border=boxBlack;
    });
    let prevKey='', startRow=2, prevInBlock=false;
    X.attRows.forEach((dr,idx)=>{
      const rIdx=2+idx, r=bs.getRow(rIdx);
      r.getCell(1).value=dr.servicio;
      r.getCell(2).value=dr.famCode;
      const cF=r.getCell(3); cF.value=sitExcelDate(dr.fecha); cF.numFmt='dd/mm/yyyy';
      const cH=r.getCell(4); cH.value=dr.h; cH.numFmt=NF;
      const cM=r.getCell(5); cM.value=dr.m; cM.numFmt=NF;
      const cT=r.getCell(6); cT.value=dr.h+dr.m; cT.numFmt=NF;
      const inInit=(!X.sitFrom||dr.fecha>=X.sitFrom)&&(!X.sitTo||dr.fecha<=X.sitTo)?1:0;
      const cP=r.getCell(7);
      cP.value={formula:`IF(AND(C${rIdx}>=IF(SITREP!$B$1="",0,SITREP!$B$1),C${rIdx}<=IF(SITREP!$D$1="",999999,SITREP!$D$1)),1,0)`,result:inInit};
      cP.numFmt=NF;
      let hFormula=`IF(G${rIdx}=1,D${rIdx},0)`, mFormula=`IF(G${rIdx}=1,E${rIdx},0)`;
      let hRes=inInit?dr.h:0, mRes=inInit?dr.m:0;
      if(dr.dedup){
        const blkKey=`${dr.servicio}|${dr.famCode}`;
        if(blkKey!==prevKey){ prevKey=blkKey; startRow=rIdx; prevInBlock=false; }
        if(rIdx>startRow){
          hFormula=`IF(AND(G${rIdx}=1,SUM($G$${startRow}:$G${rIdx-1})=0),D${rIdx},0)`;
          mFormula=`IF(AND(G${rIdx}=1,SUM($G$${startRow}:$G${rIdx-1})=0),E${rIdx},0)`;
        }
        hRes=(inInit&&!prevInBlock)?dr.h:0;
        mRes=(inInit&&!prevInBlock)?dr.m:0;
        if(inInit) prevInBlock=true;
      }
      const cHN=r.getCell(8); cHN.value={formula:hFormula,result:hRes}; cHN.numFmt=NF;
      const cMN=r.getCell(9); cMN.value={formula:mFormula,result:mRes}; cMN.numFmt=NF;
    });
    bs.autoFilter={from:{row:1,column:1},to:{row:Math.max(1,X.attRows.length+1),column:9}};

    // 3. Pestaña oculta «Kits» (entregas de NFI, WASH y kits de dignidad de Protección)
    const ks=wb.addWorksheet('Kits',{state:'hidden',views:[{state:'frozen',ySplit:1}]});
    ks.columns=[{width:20},{width:22},{width:14},{width:16},{width:38},{width:14}];
    const ksHead=ks.getRow(1);
    ['Código de familia','Código de asistencia','Fecha','Tipo de kit','Kit','Cantidad'].forEach((h,i)=>{
      const c=ksHead.getCell(i+1);
      c.value=h; c.font={bold:true,color:{argb:white}};
      c.fill={type:'pattern',pattern:'solid',fgColor:{argb:darkTeal}};
      c.border=boxBlack;
    });
    X.allKitRows.forEach((kr,idx)=>{
      const r=ks.getRow(2+idx);
      r.getCell(1).value=kr.caso;
      r.getCell(2).value=kr.code;
      const cF=r.getCell(3); cF.value=sitExcelDate(kr.fecha); cF.numFmt='dd/mm/yyyy';
      const cT=r.getCell(4); cT.value=kr.tipo; cT.alignment={horizontal:'center'};
      r.getCell(5).value=kr.kit;
      const cQ=r.getCell(6); cQ.value=kr.q; cQ.numFmt=NF;
    });
    ks.autoFilter={from:{row:1,column:1},to:{row:Math.max(1,X.allKitRows.length+1),column:6}};

    // 4. Pestaña oculta «Criterios»
    const cs=wb.addWorksheet('Criterios',{state:'hidden'});
    cs.columns=[{width:34},{width:110}];
    cs.getCell('A1').value='Cómo se calcula cada cifra (SITREP versión K)';
    cs.getCell('A1').font={bold:true,size:13,color:{argb:darkTeal}};
    criterios.forEach(([a,b],i)=>{
      const r=cs.getRow(3+i);
      r.getCell(1).value=a; r.getCell(1).font={bold:true}; r.getCell(1).alignment={vertical:'top'};
      r.getCell(2).value=b; r.getCell(2).alignment={wrapText:true,vertical:'top'};
    });

    const buf=await wb.xlsx.writeBuffer();
    await saveFile(fname,new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
    return;
  }

  // Respaldo sin ExcelJS
  const wb=XLSX.utils.book_new();
  const aoa=[
    ['Fecha desde',X.sitFrom||'','Fecha hasta',X.sitTo||'','Vacío = todo el acumulado'],
    [],
    ['Beneficiarios únicos',X.benefUnicos],
    ['Servicios brindados',X.servBrindados],
    [],
    ['TABLA DE SEXO SIMPLIFICADA'],
    [],
    ['Tabla de Sexo simplificada'],
    ['Servicio','Hombre','Mujer','Total','Cantidades entregadas'],
    ...X.services.map(s=>[s.name,s.h,s.m,s.h+s.m,s.qtyCat?s.qty:null]),
    [],
    [],
    ['Kits entregados (NFI y WASH)'],
    ['Tipo de kit','Todos'],
    ['Fecha desde',X.sitFrom||''],
    ['Fecha hasta',X.sitTo||''],
    [],
    ['Kit','Tipo de kit','Cantidad entregada'],
    ...X.kitCatalog.map(k=>[k.kit,k.tipo,k.qtyPeriod]),
    ['Total kits entregados','',X.kitTotalPeriod]
  ];
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(aoa),'SITREP');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Código de familia','Fecha de registro','Estado','Alojamiento','Hombre','Mujer','Total beneficiarios'],...X.regRows.map(r=>[r.code,r.fecha,r.estado,r.alojamiento,r.h,r.m,r.tot])]),'Registro');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Servicio','Código de familia','Fecha','Hombre','Mujer','Total','Deduplicar'],...X.attRows.map(r=>[r.servicio,r.famCode,r.fecha,r.h,r.m,r.h+r.m,r.dedup?'Sí':'No'])]),'Atenciones');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Código de familia','Código de asistencia','Fecha','Tipo de kit','Kit','Cantidad'],...X.allKitRows.map(r=>[r.caso,r.code,r.fecha||'',r.tipo,r.kit,r.q])]),'Kits');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Concepto','Criterio'],...criterios]),'Criterios');
  wb.Workbook={Sheets:[{Hidden:0},{Hidden:1},{Hidden:1},{Hidden:1},{Hidden:1}]};
  await saveFile(fname,xlsxBlob(wb));
}
