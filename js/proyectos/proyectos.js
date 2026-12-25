/* Herramientas M&E · Sección Proyectos: Portfolio Radar (lista flotante, tarjetas bento y timeline) */
const PRJ={ q:'', tipo:'', moneda:'', estado:'', orden:'fin', vista:'lista', vistaManual:false };
const PRJ_DIAS_ALERTA=90;
const PRJ_ICON={
  prima:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 4v5"/>',
  matriz:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
  carpeta:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  buscar:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  tarjetas:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  lista:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  timeline:'<path d="M3 6h10M7 12h14M5 18h11"/>',
  limpiar:'<path d="M18 6 6 18M6 6l12 12"/>',
  filtro:'<path d="M3 5h18M6 12h12M10 19h4"/>'
};
const prjIco=(n,s=15)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${PRJ_ICON[n]}</svg>`;

const PRJ_MESES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const prjDate=s=>{ const [y,m,d]=s.split('-').map(Number); return new Date(y,m-1,d); };
const prjFmt=s=>{ const [y,m,d]=s.split('-'); return `${d}/${m}/${y}`; };
const prjFmtShort=s=>{ const [y,m,d]=s.split('-').map(Number); return `${d} ${PRJ_MESES[m-1]} ${y}`; };
const prjMoneyParts=(n,cur)=>({ cur, num:n.toLocaleString('es-VE',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2}) });
const prjMoney=(n,cur)=>`${cur} ${n.toLocaleString('es-VE',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2})}`;
const prjMoneyShort=n=>n>=1e6?`${(n/1e6).toLocaleString('es-VE',{maximumFractionDigits:1})} M`:n>=1e3?`${(n/1e3).toLocaleString('es-VE',{maximumFractionDigits:0})} mil`:n.toLocaleString('es-VE');
const prjNorm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const prjDias=(n,s='día',pl='días')=>`${n} ${n===1?s:pl}`;

function prjCalc(p){
  const hoy=new Date(); hoy.setHours(0,0,0,0);
  const ini=prjDate(p.inicio), fin=prjDate(p.fin), DAY=864e5;
  const total=Math.max(1,Math.round((fin-ini)/DAY)), trans=Math.round((hoy-ini)/DAY), resta=Math.round((fin-hoy)/DAY);
  const pct=Math.max(0,Math.min(100,trans/total*100));
  let estado='vigente';
  if(hoy<ini) estado='porIniciar'; else if(hoy>fin) estado='finalizado'; else if(resta<=PRJ_DIAS_ALERTA) estado='porFinalizar';
  return {pct,resta,trans,total,estado,urgente:estado==='porFinalizar'&&resta<=30};
}
const PRJ_ESTADOS={vigente:['Vigente','ok'],porFinalizar:['Por finalizar','warn'],finalizado:['Finalizado','off'],porIniciar:['Por iniciar','info']};

function prjTextosPlazo(c){
  const trans=c.trans>0?Math.min(c.trans,c.total):0;
  const transTxt=c.estado==='porIniciar'?'Sin iniciar':c.estado==='finalizado'?'Completado':`${trans}/${c.total} días`;
  const restaVal=c.estado==='finalizado'?'Cerrado':c.estado==='porIniciar'?`Inicia en ${prjDias(-c.trans)}`:c.resta===0?'Cierra hoy':`${prjDias(c.resta)}`;
  const restaShort=c.estado==='finalizado'?'Cerrado':c.estado==='porIniciar'?`En ${-c.trans}d`:c.resta===0?'Hoy':`${c.resta}d rest.`;
  const restaSub=c.estado==='finalizado'?`Hace ${prjDias(-c.resta)}`:c.estado==='porIniciar'?`Inicia en ${prjDias(-c.trans)}`:c.resta===0?'Cierra hoy':'Para el cierre';
  return {trans,transTxt,restaVal,restaShort,restaSub};
}

function prjPillLink(url,ic,txt){
  return url
    ?`<a class="pr-pill" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="Abrir ${txt} en una pestaña nueva">${prjIco(ic,13)}<span>${txt}</span></a>`
    :`<span class="pr-pill off" title="Sin ${txt.toLowerCase()} registrada">${prjIco(ic,13)}<span>${txt}</span></span>`;
}

function prjFiltrados(){
  const q=prjNorm(PRJ.q.trim());
  const L=PROYECTOS.map(p=>({...p,c:prjCalc(p)})).filter(p=>
    (!q||prjNorm(`${p.nombre} ${p.codigo}`).includes(q))&&(!PRJ.tipo||p.tipo===PRJ.tipo)&&(!PRJ.moneda||p.moneda===PRJ.moneda)&&
    (!PRJ.estado||(PRJ.estado==='vigente'?p.c.estado==='vigente'||p.c.estado==='porFinalizar':p.c.estado===PRJ.estado)));
  const by={
    fin:(a,b)=>(a.c.estado==='finalizado')-(b.c.estado==='finalizado')||a.fin.localeCompare(b.fin),
    inicio:(a,b)=>b.inicio.localeCompare(a.inicio),
    avance:(a,b)=>b.c.pct-a.c.pct,
    monto:(a,b)=>a.moneda.localeCompare(b.moneda)||b.monto-a.monto,
    nombre:(a,b)=>a.nombre.localeCompare(b.nombre,'es')||a.codigo.localeCompare(b.codigo)
  };
  return L.sort(by[PRJ.orden]||by.fin);
}

/* ===== Vista 1: Tabla de columnas (pulida) ===== */
function prjLink(url,ic,txt){
  return url
    ?`<a class="pj-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="Abrir ${txt.toLowerCase()} en una pestaña nueva">${prjIco(ic,14)}<span>${txt}</span></a>`
    :`<span class="pj-link off" title="No hay ${txt.toLowerCase()} registrada">${prjIco(ic,14)}<span>Sin ${txt.toLowerCase()}</span></span>`;
}

function prjTabla(L){
  return `<div class="scroll pj-tbl-wrap pr-tbl-wrap"><table class="pj-tbl">
    <thead><tr>
      <th>Proyecto</th>
      <th>Tipo</th>
      <th>Estado</th>
      <th class="num">Presupuesto</th>
      <th>Periodo</th>
      <th>Plazo transcurrido</th>
      <th>Días restantes</th>
      <th>Enlaces</th>
    </tr></thead>
    <tbody>${L.map(p=>{
      const c=p.c, [el,ec]=PRJ_ESTADOS[c.estado], pct=Math.round(c.pct), t=prjTextosPlazo(c);
      const trans=c.trans>0?Math.min(c.trans,c.total):0;
      const transLbl=c.estado==='porIniciar'?'Aún sin iniciar':c.estado==='finalizado'?'Plazo completado':`Han transcurrido ${prjDias(trans)}`;
      const restaVal=c.estado==='finalizado'?'0 días':c.estado==='porIniciar'?prjDias(c.total):c.resta===0?'Hoy':`Faltan ${prjDias(c.resta)}`;
      const restaSub=c.estado==='finalizado'?`Cerró hace ${prjDias(-c.resta)}`:c.estado==='porIniciar'?`Inicia en ${prjDias(-c.trans)}`:c.resta===0?'Cierra hoy':'Para el cierre';
      return `<tr class="t-${p.tipo==='Emergencia'?'em':'re'}${c.estado==='finalizado'?' done':''}">
        <td><div class="pj-tn">${esc(p.nombre)}</div><div class="pj-code">${esc(p.codigo)}</div></td>
        <td><span class="pj-tipo">${esc(p.tipo)}</span></td>
        <td><span class="pj-st ${ec}">${el}</span></td>
        <td class="num"><b>${prjMoney(p.monto,p.moneda)}</b></td>
        <td class="pj-tdates"><div><b>${prjFmt(p.inicio)}</b></div><small>al ${prjFmt(p.fin)}</small></td>
        <td class="pj-tprog">
          <div class="pj-ph"><b>${pct} %</b><span>${t.trans}/${c.total} días</span></div>
          <div class="pj-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Plazo transcurrido de ${esc(p.nombre)}"><i style="width:${c.pct}%;background-size:${c.pct>0?10000/c.pct:100}% 100%"></i></div>
          <div class="pj-pf"><span>${transLbl}</span></div>
        </td>
        <td class="pj-trem${c.estado==='porFinalizar'?' warn':c.estado==='finalizado'?' off':''}">
          <b class="pj-rv">${restaVal}</b>
          <small class="pj-rs">${restaSub}</small>
        </td>
        <td><div class="pj-tlinks">${prjLink(p.prima,'prima','PRIMA')}${prjLink(p.carpeta,'carpeta','Carpeta')}</div></td>
      </tr>`;
    }).join('')}</tbody>
  </table></div>`;
}

/* ===== Vista 2: Tarjetas bento ===== */
function prjCard(p,i=0){
  const c=p.c, [el,ec]=PRJ_ESTADOS[c.estado], pct=Math.round(c.pct), t=prjTextosPlazo(c);
  const mp=prjMoneyParts(p.monto,p.moneda);
  const tipoCls=p.tipo==='Emergencia'?'em':'re';
  return `<article class="pr-card t-${tipoCls}${c.estado==='finalizado'?' done':''}${c.urgente?' is-urgent':''}" style="--stagger:${Math.min(i,12)}">
    <div class="pr-card-top">
      <span class="pr-tag ${tipoCls}">${esc(p.tipo)}</span>
      <span class="pr-status ${ec}"><i class="pr-dot${c.urgente?' pulse':''}" aria-hidden="true"></i>${el}</span>
    </div>
    <div class="pr-card-head">
      <h3 class="pr-name">${esc(p.nombre)}</h3>
      <span class="pr-code">${esc(p.codigo)}</span>
    </div>
    <div class="pr-card-amt">
      <span class="pr-card-lbl">Presupuesto</span>
      <div><span class="pr-cur">${mp.cur}</span> <b class="pr-num">${mp.num}</b></div>
    </div>
    <div class="pr-card-time">
      <div class="pr-time-top">
        <span class="pr-pct"><b>${pct}%</b> <small>${t.transTxt}</small></span>
        <span class="pr-rem-badge ${ec}">${t.restaVal}</span>
      </div>
      <div class="pr-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Plazo transcurrido de ${esc(p.nombre)}">
        <i style="width:${c.pct}%"></i>
      </div>
      <div class="pr-time-bot">
        <span>${prjFmtShort(p.inicio)} → ${prjFmtShort(p.fin)}</span>
        <span>${t.restaSub}</span>
      </div>
    </div>
    <div class="pr-card-links">
      ${prjPillLink(p.prima,'prima','PRIMA')}
      ${prjPillLink(p.carpeta,'carpeta','Carpeta')}
    </div>
  </article>`;
}

/* ===== Vista 3: Timeline / Gantt interactivo ===== */
function prjTimeline(L){
  const DAY=864e5;
  const hoy=new Date(); hoy.setHours(0,0,0,0);
  const starts=L.map(p=>prjDate(p.inicio).getTime());
  const ends=L.map(p=>prjDate(p.fin).getTime());
  const minD=new Date(Math.min(...starts,hoy.getTime()));
  const maxD=new Date(Math.max(...ends,hoy.getTime()));
  // Alinear inicio al mes anterior y fin al mes siguiente para dar aire visual
  const tStart=new Date(minD.getFullYear(),minD.getMonth(),1).getTime();
  const tEnd=new Date(maxD.getFullYear(),maxD.getMonth()+2,1).getTime();
  const span=Math.max(DAY,tEnd-tStart);
  const posPct=ms=>Math.max(0,Math.min(100,(ms-tStart)/span*100));
  const hoyPct=posPct(hoy.getTime());

  // Marcas de meses (mostrar trimestral si el rango es largo)
  const totalMeses=(maxD.getFullYear()-minD.getFullYear())*12+(maxD.getMonth()-minD.getMonth())+2;
  const step=totalMeses>20?3:totalMeses>12?2:1;
  const ticks=[];
  let cur=new Date(minD.getFullYear(),minD.getMonth(),1);
  while(cur.getTime()<=tEnd){
    const left=posPct(cur.getTime());
    if(left<=98){
      ticks.push({ left, label:`${PRJ_MESES[cur.getMonth()]} ${String(cur.getFullYear()).slice(-2)}` });
    }
    cur=new Date(cur.getFullYear(),cur.getMonth()+step,1);
  }

  return `<div class="pr-tl-wrap">
    <div class="pr-tl-head">
      <div class="pr-tl-label">Proyecto</div>
      <div class="pr-tl-axis">
        ${ticks.map(tk=>`<span class="pr-tl-tick" style="left:${tk.left}%">${tk.label}</span>`).join('')}
        <span class="pr-tl-hoy-lbl" style="left:${hoyPct}%">Hoy</span>
      </div>
    </div>
    <div class="pr-tl-body">
      ${L.map((p,i)=>{
        const c=p.c, [el,ec]=PRJ_ESTADOS[c.estado], t=prjTextosPlazo(c);
        const left=posPct(prjDate(p.inicio).getTime());
        const right=posPct(prjDate(p.fin).getTime());
        const width=Math.max(2.2,right-left);
        const tipoCls=p.tipo==='Emergencia'?'em':'re';
        const tip=`${p.nombre} (${p.codigo}) · ${prjFmtShort(p.inicio)} → ${prjFmtShort(p.fin)} · ${prjMoney(p.monto,p.moneda)} · ${el}`;
        return `<div class="pr-tl-row t-${tipoCls}${c.estado==='finalizado'?' done':''}" style="--stagger:${Math.min(i,12)}">
          <div class="pr-tl-info">
            <div class="pr-tl-title"><span class="pr-name">${esc(p.nombre)}</span></div>
            <div class="pr-tl-sub"><span class="pr-code">${esc(p.codigo)}</span> · <span>${prjMoneyShort(p.monto)} ${p.moneda}</span></div>
          </div>
          <div class="pr-tl-track">
            ${ticks.map(tk=>`<i class="pr-tl-grid" style="left:${tk.left}%"></i>`).join('')}
            <i class="pr-tl-hoy" style="left:${hoyPct}%"></i>
            <div class="pr-tl-bar ${ec}" style="left:${left}%;width:${width}%" title="${esc(tip)}">
              <span class="pr-tl-bar-fill" style="width:${c.pct}%"></span>
              <span class="pr-tl-bar-txt">${t.restaShort}</span>
            </div>
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

/* ===== KPIs separados con color sutil e ícono ===== */
function prjResumen(L){
  const act=PRJ.estado==='finalizado'?L:L.filter(p=>p.c.estado!=='finalizado');
  const porFin=L.filter(p=>p.c.estado==='porFinalizar');
  const nextClose=porFin.length?Math.min(...porFin.map(p=>p.c.resta)):null;
  const sum=cur=>act.filter(p=>p.moneda===cur).reduce((a,p)=>a+p.monto,0);
  const usd=sum('USD'), eur=sum('EUR');
  const pl=(k,a,b)=>`${k} ${k===1?a:b}`;
  const em=act.filter(p=>p.tipo==='Emergencia').length, re=act.filter(p=>p.tipo==='Regular').length;
  const icClk='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  const icUsd='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M17 6.5c0-1.9-2.2-3.2-5-3.2S7 4.6 7 6.5s2.2 3 5 3.3 5 1.4 5 3.4-2.2 3.3-5 3.3-5-1.3-5-3.3"/></svg>';
  const icEur='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 6.5A6.5 6.5 0 0 0 6 12a6.5 6.5 0 0 0 11.5 5.5M4.5 10h9M4.5 14h9"/></svg>';
  return `<div class="pr-kpis">
    <div class="pr-kpi pk-oim">
      <div class="pr-kpi-top">
        <span class="pr-kpi-ic">${icono('proyectos',18)}</span>
        <span class="pr-kpi-lbl">Activos</span>
      </div>
      <b class="pr-kpi-val">${act.length}</b>
      <small class="pr-kpi-sub">${em} emergencia · ${re} regular</small>
    </div>
    <div class="pr-kpi pk-warn${porFin.length?' has-warn':''}">
      <div class="pr-kpi-top">
        <span class="pr-kpi-ic">${icClk}</span>
        <span class="pr-kpi-lbl">Cierran ≤ ${PRJ_DIAS_ALERTA}d</span>
      </div>
      <b class="pr-kpi-val">${porFin.length}</b>
      <small class="pr-kpi-sub">${nextClose!==null?`Próximo en ${prjDias(nextClose)}`:'Sin cierres próximos'}</small>
    </div>
    <div class="pr-kpi pk-usd">
      <div class="pr-kpi-top">
        <span class="pr-kpi-ic">${icUsd}</span>
        <span class="pr-kpi-lbl">Presupuesto USD</span>
      </div>
      <b class="pr-kpi-val">${usd?`$${prjMoneyShort(usd)}`:'—'}</b>
      <small class="pr-kpi-sub">${pl(act.filter(p=>p.moneda==='USD').length,'proyecto','proyectos')}</small>
    </div>
    <div class="pr-kpi pk-eur">
      <div class="pr-kpi-top">
        <span class="pr-kpi-ic">${icEur}</span>
        <span class="pr-kpi-lbl">Presupuesto EUR</span>
      </div>
      <b class="pr-kpi-val">${eur?`€${prjMoneyShort(eur)}`:'—'}</b>
      <small class="pr-kpi-sub">${pl(act.filter(p=>p.moneda==='EUR').length,'proyecto','proyectos')}</small>
    </div>
  </div>`;
}

function prjActiveCount(){
  return [PRJ.q.trim(),PRJ.tipo,PRJ.moneda,PRJ.estado].filter(Boolean).length;
}

function viewProyectosFiltros(){
  const opt=(v,l,cur)=>`<option value="${v}"${cur===v?' selected':''}>${l}</option>`;
  const seg=(k,vals)=>`<div class="pr-seg" role="group">${vals.map(([v,l])=>`<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${PRJ[k]===v}">${l}</button>`).join('')}</div>`;
  const n=prjActiveCount();
  return `<div class="pr-bar" role="search">
    <div class="pr-bar-head">
      <span class="pr-bar-title">${prjIco('filtro',14)}<span>Panel de filtros</span></span>
      <button class="pr-clear${n?' is-on':''}" type="button" id="pjClear" title="Borrar filtros">${prjIco('limpiar',13)}<span>Limpiar${n?` (${n})`:''}</span></button>
    </div>
    <div class="pr-bar-row">
      <label class="pr-search">
        ${prjIco('buscar',16)}
        <input id="pjQ" type="search" placeholder="Buscar proyecto o código…" value="${esc(PRJ.q)}" aria-label="Buscar por proyecto o código">
      </label>
      <div class="pr-bar-group">
        ${seg('tipo',[['','Todos'],['Emergencia','Emergencia'],['Regular','Regular']])}
        <select class="pr-sel" id="pjMoneda" aria-label="Filtrar por moneda">
          ${opt('','Moneda: Todas',PRJ.moneda)}
          ${opt('USD','USD',PRJ.moneda)}
          ${opt('EUR','EUR',PRJ.moneda)}
        </select>
        <select class="pr-sel" id="pjEstado" aria-label="Filtrar por estado">
          ${opt('','Estado: Todos',PRJ.estado)}
          ${opt('vigente','Vigentes',PRJ.estado)}
          ${opt('porFinalizar','Por finalizar',PRJ.estado)}
          ${opt('porIniciar','Por iniciar',PRJ.estado)}
          ${opt('finalizado','Finalizados',PRJ.estado)}
        </select>
        <select class="pr-sel" id="pjOrden" aria-label="Ordenar proyectos">
          ${opt('fin','Cierre más próximo',PRJ.orden)}
          ${opt('inicio','Inicio más reciente',PRJ.orden)}
          ${opt('avance','Mayor avance',PRJ.orden)}
          ${opt('monto','Mayor presupuesto',PRJ.orden)}
          ${opt('nombre','Nombre (A–Z)',PRJ.orden)}
        </select>
      </div>
    </div>
  </div>`;
}

function viewProyectos(){
  const vbtn=(v,l,ic)=>`<button type="button" data-k="vista" data-v="${v}" aria-pressed="${PRJ.vista===v}" title="${l}">${prjIco(ic,15)}<span>${l}</span></button>`;
  return `<div class="portal pj pr-page">
    <div class="pr-head">
      <div class="pr-head-left">
        <h1>Proyectos</h1>
        <span class="pr-count-pill" id="prCountPill"></span>
      </div>
      <div class="pr-vswitch" role="group" aria-label="Cambiar vista">
        ${vbtn('lista','Lista','lista')}
        ${vbtn('tarjetas','Tarjetas','tarjetas')}
        ${vbtn('timeline','Timeline','timeline')}
      </div>
    </div>
    <div id="pjFilters"></div>
    <div id="pjKpisOut"></div>
    <div id="pjOut"></div>
  </div>`;
}

function prjSyncVistaBtns(){
  document.querySelectorAll('.pr-vswitch button[data-k="vista"]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===PRJ.vista));
}

function prjPaint(){
  const L=prjFiltrados(), out=$('#pjOut');
  if(!out) return;
  if(!PRJ.vistaManual) PRJ.vista=(window.innerWidth<=900||(window.innerHeight<=600&&window.innerWidth>window.innerHeight))?'tarjetas':'lista';
  const kpiOut=$('#pjKpisOut');
  if(kpiOut) kpiOut.innerHTML=prjResumen(L);
  const pill=$('#prCountPill');
  if(pill) pill.textContent=`${L.length} ${L.length===1?'proyecto':'proyectos'}`;
  if(!L.length){
    out.innerHTML='<div class="p-box pj-empty">No hay proyectos que coincidan con los filtros seleccionados.</div>';
  } else if(PRJ.vista==='timeline'){
    out.innerHTML=prjTimeline(L);
  } else if(PRJ.vista==='tarjetas'){
    out.innerHTML=`<div class="pr-grid">${L.map((p,i)=>prjCard(p,i)).join('')}</div>`;
  } else {
    out.innerHTML=prjTabla(L);
  }
  prjSyncVistaBtns();
  const n=prjActiveCount();
  const cl=$('#pjClear');
  if(cl){ cl.classList.toggle('is-on',n>0); const sp=cl.querySelector('span'); if(sp) sp.textContent=n?`Limpiar (${n})`:'Limpiar'; }
}

let prjResizeObs=null;
function bindProyectos(){
  const sf=$('#pjFilters');
  if(sf) sf.innerHTML=viewProyectosFiltros();
  const qEl=$('#pjQ');
  if(qEl) qEl.addEventListener('input',e=>{ PRJ.q=e.target.value; prjPaint(); });
  document.querySelectorAll('.pr-seg button, .pr-vswitch button').forEach(b=>b.onclick=()=>{
    if(b.dataset.k==='vista') PRJ.vistaManual=true;
    PRJ[b.dataset.k]=b.dataset.v;
    document.querySelectorAll(`button[data-k="${b.dataset.k}"]`).forEach(x=>x.setAttribute('aria-pressed',x===b));
    prjPaint();
  });
  const mEl=$('#pjMoneda'); if(mEl) mEl.onchange=e=>{ PRJ.moneda=e.target.value; prjPaint(); };
  const eEl=$('#pjEstado'); if(eEl) eEl.onchange=e=>{ PRJ.estado=e.target.value; prjPaint(); };
  const oEl=$('#pjOrden'); if(oEl) oEl.onchange=e=>{ PRJ.orden=e.target.value; prjPaint(); };
  const cEl=$('#pjClear'); if(cEl) cEl.onclick=()=>{ Object.assign(PRJ,{q:'',tipo:'',moneda:'',estado:'',vistaManual:false}); $('#home').innerHTML=viewProyectos(); bindProyectos(); };
  if(prjResizeObs) prjResizeObs.disconnect();
  if(window.ResizeObserver&&$('#pjOut')){
    let lastW=0;
    prjResizeObs=new ResizeObserver(entries=>{
      const w=Math.round(entries[0]?.contentRect?.width||0);
      if(w&&w!==lastW){ lastW=w; if(!PRJ.vistaManual) prjPaint(); }
    });
    prjResizeObs.observe($('#pjOut'));
  }
  prjPaint();
}
