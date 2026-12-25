/* Herramientas M&E · Sección Repositorio de tableros: filtros, KPIs, tabla y tarjetas */
const TBL={ q:'', proyecto:'', tipo:'', alcance:'', estado:'', actualizacion:'', frecuencia:'', vista:'lista', vistaManual:false };

const TBL_ICON={
  ext:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  buscar:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  reloj:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  sync:'<path d="M21 12a9 9 0 0 0-15.5-6.36L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15.5 6.36L21 16"/><path d="M16 16h5v5"/>',
  socio:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  general:'<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
  proyecto:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
  copiar:'<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  tarjetas:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  lista:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  limpiar:'<path d="M18 6 6 18M6 6l12 12"/>',
  filtro:'<path d="M3 5h18M6 12h12M10 19h4"/>'
};
const tbIco=(n,s=15)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${TBL_ICON[n]||''}</svg>`;
const tbNorm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

function tbEstadoClase(est){
  const e=tbNorm(est);
  if(e==='activo'||e==='vigente') return 'ok';
  if(e==='en desarrollo'||e==='pausado') return 'warn';
  return 'off';
}

function tbFiltrados(){
  const q=tbNorm(TBL.q.trim());
  return TABLEROS.map((t,idx)=>({...t,_idx:idx})).filter(t=>{
    if(q&&!tbNorm(`${t.nombre} ${t.proyecto} ${t.tipo} ${t.socio||''} ${t.alcance||''} ${t.descripcion||''} ${t.actualizacion||''} ${t.frecuencia||''} ${t.estado||''}`).includes(q)) return false;
    if(TBL.proyecto&&t.proyecto!==TBL.proyecto) return false;
    if(TBL.tipo&&t.tipo!==TBL.tipo) return false;
    if(TBL.alcance&&t.alcance!==TBL.alcance) return false;
    if(TBL.estado&&t.estado!==TBL.estado) return false;
    if(TBL.actualizacion&&t.actualizacion!==TBL.actualizacion) return false;
    if(TBL.frecuencia&&t.frecuencia!==TBL.frecuencia) return false;
    return true;
  });
}

/* ===== KPIs monocromáticos separados ===== */
function tbResumen(L){
  const activos=L.filter(t=>tbEstadoClase(t.estado)==='ok').length;
  const fin=L.filter(t=>tbEstadoClase(t.estado)==='off').length;
  const gens=L.filter(t=>t.alcance==='General').length;
  const socios=L.filter(t=>t.alcance!=='General').length;
  const proys=new Set(L.map(t=>t.proyecto).filter(p=>p&&tbNorm(p)!=='no aplica')).size;
  return `<div class="pr-kpis">
    <div class="pr-kpi">
      <div class="pr-kpi-top">
        <span class="pr-kpi-ic">${tbIco('tarjetas',17)}</span>
        <span class="pr-kpi-lbl">Tableros</span>
      </div>
      <b class="pr-kpi-val">${L.length}</b>
      <small class="pr-kpi-sub">${activos} activos · ${fin} finalizados</small>
    </div>
    <div class="pr-kpi">
      <div class="pr-kpi-top">
        <span class="pr-kpi-ic">${tbIco('general',17)}</span>
        <span class="pr-kpi-lbl">Generales</span>
      </div>
      <b class="pr-kpi-val">${gens}</b>
      <small class="pr-kpi-sub">Consolidados</small>
    </div>
    <div class="pr-kpi">
      <div class="pr-kpi-top">
        <span class="pr-kpi-ic">${tbIco('socio',17)}</span>
        <span class="pr-kpi-lbl">Por socio</span>
      </div>
      <b class="pr-kpi-val">${socios}</b>
      <small class="pr-kpi-sub">Seguimiento individual</small>
    </div>
    <div class="pr-kpi">
      <div class="pr-kpi-top">
        <span class="pr-kpi-ic">${tbIco('proyecto',17)}</span>
        <span class="pr-kpi-lbl">Proyectos</span>
      </div>
      <b class="pr-kpi-val">${proys}</b>
      <small class="pr-kpi-sub">Con tablero registrado</small>
    </div>
  </div>`;
}

function tbCard(t,i=0){
  const ec=tbEstadoClase(t.estado), done=ec==='off';
  const esGen=t.alcance==='General', sinProy=tbNorm(t.proyecto)==='no aplica';
  const tipoCls=t.tipo==='Emergencia'?'em':'re';
  return `<article class="pr-card t-${tipoCls}${done?' done':''}" style="--stagger:${Math.min(i,12)}">
    <div class="pr-card-top">
      <span class="pr-tag ${tipoCls}">${esc(t.proyecto)} · ${esc(t.tipo)}</span>
      <span class="pr-status ${ec}"><i class="pr-dot" aria-hidden="true"></i>${esc(t.estado)}</span>
    </div>
    <div>
      <h3 class="pr-name">${esc(t.nombre)}</h3>
      <div class="tb-sub">${tbIco(esGen?'general':'socio',13)}<span>${esc(esGen?(sinProy?'Consolidado general':'Consolidado general del proyecto'):`Socio: ${t.socio||t.nombre}`)}</span></div>
    </div>
    ${t.descripcion?`<p class="tb-desc">${esc(t.descripcion)}</p>`:''}
    <div class="tb-meta">
      <div class="tb-mitem">
        <span>${tbIco('sync',12)} Actualización</span>
        <b title="${esc(t.actualizacion)}">${esc(t.actualizacion)}</b>
      </div>
      <div class="tb-mitem">
        <span>${tbIco('reloj',12)} Frecuencia</span>
        <b title="${esc(t.frecuencia)}">${esc(t.frecuencia)}</b>
      </div>
    </div>
    <div class="tb-actions-pills">
      <a class="pr-pill tb-open" href="${esc(t.url)}" target="_blank" rel="noopener noreferrer" title="Abrir tablero en una pestaña nueva">${tbIco('ext',13)}<span>Abrir tablero</span></a>
      <button class="pr-pill tb-copy" type="button" data-copy="${esc(t.url)}" title="Copiar enlace del tablero" aria-label="Copiar enlace de ${esc(t.nombre)}">${tbIco('copiar',13)}</button>
    </div>
  </article>`;
}

function tbTabla(L){
  return `<div class="scroll pj-tbl-wrap"><table class="pj-tbl">
    <thead><tr>
      <th>Tablero</th>
      <th>Proyecto</th>
      <th>Alcance / Socio</th>
      <th>Estado</th>
      <th>Actualización</th>
      <th>Frecuencia</th>
      <th>Acciones</th>
    </tr></thead>
    <tbody>${L.map(t=>{
      const ec=tbEstadoClase(t.estado), done=ec==='off', esGen=t.alcance==='General';
      return `<tr class="t-${t.tipo==='Emergencia'?'em':'re'}${done?' done':''}">
        <td><div class="pj-tn">${esc(t.nombre)}</div></td>
        <td><span class="pj-tipo">${esc(t.proyecto)} · ${esc(t.tipo)}</span></td>
        <td><span class="tb-alc${esGen?' gen':''}">${esc(esGen?'General':t.socio||'Socio')}</span></td>
        <td><span class="pj-st ${ec}">${esc(t.estado)}</span></td>
        <td><span class="tb-tact">${esc(t.actualizacion)}</span></td>
        <td><span class="tb-tfreq">${tbIco('reloj',14)}${esc(t.frecuencia)}</span></td>
        <td>
          <div class="pj-tlinks">
            <a class="pj-link primary" href="${esc(t.url)}" target="_blank" rel="noopener noreferrer" title="Abrir tablero en una pestaña nueva">${tbIco('ext',14)}<span>Abrir</span></a>
            <button class="pj-link" type="button" data-copy="${esc(t.url)}" title="Copiar enlace">${tbIco('copiar',14)}<span>Copiar</span></button>
          </div>
        </td>
      </tr>`;
    }).join('')}</tbody>
  </table></div>`;
}

function tbActiveCount(){
  return [TBL.q.trim(),TBL.proyecto,TBL.tipo,TBL.alcance,TBL.estado,TBL.actualizacion,TBL.frecuencia].filter(Boolean).length;
}

function viewTablerosFiltros(){
  const opt=(v,l,cur)=>`<option value="${esc(v)}"${cur===v?' selected':''}>${esc(l)}</option>`;
  const seg=(k,vals)=>`<div class="pr-seg" role="group">${vals.map(([v,l])=>`<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${TBL[k]===v}">${l}</button>`).join('')}</div>`;
  const proys=[...new Set(TABLEROS.map(t=>t.proyecto))];
  const estados=[...new Set(['Activo','Finalizado',...TABLEROS.map(t=>t.estado)])];
  const acts=[...new Set(TABLEROS.map(t=>t.actualizacion))];
  const freqs=[...new Set(TABLEROS.map(t=>t.frecuencia))];
  const n=tbActiveCount();
  return `<div class="pr-bar" role="search">
    <div class="pr-bar-head">
      <span class="pr-bar-title">${tbIco('filtro',14)}<span>Panel de filtros</span></span>
      <button class="pr-clear${n?' is-on':''}" type="button" id="tbClear" title="Borrar filtros">${tbIco('limpiar',13)}<span>Limpiar${n?` (${n})`:''}</span></button>
    </div>
    <div class="pr-bar-row">
      <label class="pr-search">
        ${tbIco('buscar',16)}
        <input id="tbQ" type="search" placeholder="Buscar tablero, socio o proyecto…" value="${esc(TBL.q)}" aria-label="Buscar tableros">
      </label>
      <div class="pr-bar-group">
        ${seg('tipo',[['','Todos'],['Regular','Regular'],['Emergencia','Emergencia']])}
        ${seg('alcance',[['','Todos'],['General','General'],['Socio','Por socio']])}
        <select class="pr-sel" id="tbProyecto" aria-label="Filtrar por proyecto">${opt('','Proyecto: Todos',TBL.proyecto)}${proys.map(p=>opt(p,p,TBL.proyecto)).join('')}</select>
        <select class="pr-sel" id="tbEstado" aria-label="Filtrar por estado">${opt('','Estado: Todos',TBL.estado)}${estados.map(e=>opt(e,e,TBL.estado)).join('')}</select>
        <select class="pr-sel" id="tbAct" aria-label="Filtrar por actualización">${opt('','Actualización: Todas',TBL.actualizacion)}${acts.map(a=>opt(a,a,TBL.actualizacion)).join('')}</select>
        <select class="pr-sel" id="tbFreq" aria-label="Filtrar por frecuencia">${opt('','Frecuencia: Todas',TBL.frecuencia)}${freqs.map(f=>opt(f,f,TBL.frecuencia)).join('')}</select>
      </div>
    </div>
  </div>`;
}

function viewTableros(){
  const vbtn=(v,l,ic)=>`<button type="button" data-k="vista" data-v="${v}" aria-pressed="${TBL.vista===v}" title="${l}">${tbIco(ic,15)}<span>${l}</span></button>`;
  return `<div class="portal pj pr-page tb">
    <div class="pr-head">
      <div class="pr-head-left">
        <h1>Repositorio de tableros</h1>
        <span class="pr-count-pill" id="tbCountPill"></span>
      </div>
      <div class="pr-vswitch" role="group" aria-label="Cambiar vista">
        ${vbtn('lista','Lista','lista')}
        ${vbtn('tarjetas','Tarjetas','tarjetas')}
      </div>
    </div>
    <div id="tbFilters"></div>
    <div id="tbKpisOut"></div>
    <div id="tbOut"></div>
  </div>`;
}

function tbSyncVistaBtns(){
  document.querySelectorAll('.tb .pr-vswitch button[data-k="vista"]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===TBL.vista));
}

function tbCopyUrl(url){
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(url).then(()=>toast('Enlace del tablero copiado al portapapeles')).catch(()=>tbCopyFallback(url));
  } else {
    tbCopyFallback(url);
  }
}

function tbCopyFallback(url){
  const ta=document.createElement('textarea');
  ta.value=url; ta.style.position='fixed'; ta.style.opacity='0';
  document.body.appendChild(ta); ta.select();
  try{ document.execCommand('copy'); toast('Enlace del tablero copiado al portapapeles'); }catch(e){}
  ta.remove();
}

function tbPaint(){
  const L=tbFiltrados(), out=$('#tbOut');
  if(!out) return;
  if(!TBL.vistaManual) TBL.vista=(window.innerWidth<=960||(window.innerHeight<=600&&window.innerWidth>window.innerHeight))?'tarjetas':'lista';
  const kpiOut=$('#tbKpisOut');
  if(kpiOut) kpiOut.innerHTML=tbResumen(L);
  const pill=$('#tbCountPill');
  if(pill) pill.textContent=`${L.length} ${L.length===1?'tablero':'tableros'}`;
  if(!L.length){
    out.innerHTML='<div class="p-box pj-empty">No hay tableros que coincidan con los filtros seleccionados.</div>';
  } else {
    out.innerHTML=TBL.vista==='lista'?tbTabla(L):`<div class="pr-grid">${L.map((t,i)=>tbCard(t,i)).join('')}</div>`;
    if(!TBL.vistaManual&&TBL.vista==='lista'){
      const wrap=out.querySelector('.pj-tbl-wrap');
      if(wrap&&wrap.scrollWidth>wrap.clientWidth+2){
        TBL.vista='tarjetas';
        out.innerHTML=`<div class="pr-grid">${L.map((t,i)=>tbCard(t,i)).join('')}</div>`;
      }
    }
  }
  tbSyncVistaBtns();
  const n=tbActiveCount();
  const cl=$('#tbClear'); if(cl){ cl.classList.toggle('is-on',n>0); const sp=cl.querySelector('span'); if(sp) sp.textContent=n?`Limpiar (${n})`:'Limpiar'; }
  out.querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>tbCopyUrl(b.dataset.copy));
}

let tbResizeObs=null;
function bindTableros(){
  const sf=$('#tbFilters');
  if(sf) sf.innerHTML=viewTablerosFiltros();
  const qEl=$('#tbQ');
  if(qEl) qEl.addEventListener('input',e=>{ TBL.q=e.target.value; tbPaint(); });
  document.querySelectorAll('.tb .pr-seg button, .tb .pr-vswitch button').forEach(b=>b.onclick=()=>{
    if(b.dataset.k==='vista') TBL.vistaManual=true;
    TBL[b.dataset.k]=b.dataset.v;
    document.querySelectorAll(`.tb button[data-k="${b.dataset.k}"]`).forEach(x=>x.setAttribute('aria-pressed',x===b));
    tbPaint();
  });
  const pEl=$('#tbProyecto'); if(pEl) pEl.onchange=e=>{ TBL.proyecto=e.target.value; tbPaint(); };
  const eEl=$('#tbEstado'); if(eEl) eEl.onchange=e=>{ TBL.estado=e.target.value; tbPaint(); };
  const aEl=$('#tbAct'); if(aEl) aEl.onchange=e=>{ TBL.actualizacion=e.target.value; tbPaint(); };
  const fEl=$('#tbFreq'); if(fEl) fEl.onchange=e=>{ TBL.frecuencia=e.target.value; tbPaint(); };
  const cEl=$('#tbClear'); if(cEl) cEl.onclick=()=>{
    Object.assign(TBL,{q:'',proyecto:'',tipo:'',alcance:'',estado:'',actualizacion:'',frecuencia:'',vistaManual:false});
    $('#home').innerHTML=viewTableros();
    bindTableros();
  };
  if(tbResizeObs) tbResizeObs.disconnect();
  if(window.ResizeObserver&&$('#tbOut')){
    let lastW=0;
    tbResizeObs=new ResizeObserver(entries=>{
      const w=Math.round(entries[0]?.contentRect?.width||0);
      if(w&&w!==lastW){ lastW=w; if(!TBL.vistaManual) tbPaint(); }
    });
    tbResizeObs.observe($('#tbOut'));
  }
  tbPaint();
}
