/* Herramientas M&E · Navegación: menú lateral, rutas (#/...) y portada */
const NAV_KEY='herramientas-me-menu';
const NAV={ ruta:'inicio', manual:false, gruposCerrados:new Set() };

function navSide(){
  const item=(id,nombre,ic,extra='')=>`<a class="side-i${NAV.ruta===id?' on':''}" href="/${id}" data-tip="${esc(nombre)}" data-nav-label="${esc(nombre.toLowerCase())}"${NAV.ruta===id?' aria-current="page"':''}>${icono(ic,18)}<span class="side-t">${esc(nombre)}</span>${extra}</a>`;
  const mini=navCollapsed();
  return `<div class="side-brandrow">
      <a class="side-brand" href="/inicio" aria-label="Herramientas M&amp;E: ir al inicio">
        <span class="brand-mark" aria-hidden="true">M<span class="bm-e">E</span></span>
        <div class="side-brand-txt"><strong>Herramientas M&amp;E</strong><small>OIM Venezuela</small></div>
      </a>
      <button class="side-collapse" type="button" id="sideTog" aria-label="${mini?'Expandir menú':'Contraer menú'}" title="${mini?'Expandir menú':'Contraer menú'}">${icono(mini?'expandir':'contraer',15)}</button>
    </div>
    <label class="side-search" aria-label="Filtrar menú">
      ${icono('buscar',15)}
      <input type="search" id="sideSearch" placeholder="Buscar…" autocomplete="off">
      <kbd class="side-kbd" aria-hidden="true">/</kbd>
    </label>
    <div class="side-sec">${item('inicio','Inicio','inicio')}</div>
    ${[...new Set(HERRAMIENTAS.map(h=>h.grupo))].map(g=>{
      const cerrado=NAV.gruposCerrados.has(g)&&!mini;
      return `<div class="side-sec${cerrado?' closed':''}" data-nav-group="${esc(g)}">
        <button class="side-h side-gh" type="button" data-grupo="${esc(g)}" aria-expanded="${!cerrado}" title="${cerrado?'Expandir':'Contraer'} ${esc(g)}"><span>${esc(g)}</span>${icono('abajo',13)}</button>
        <div class="side-items"${cerrado?' hidden':''}>${HERRAMIENTAS.filter(h=>h.grupo===g).map(h=>item(h.id,h.nombre,h.icono,h.estado==='disponible'?'':'<span class="side-b">Pronto</span>')).join('')}</div>
      </div>`;
    }).join('')}
    <p class="side-empty" id="sideEmpty" hidden>Sin resultados</p>
    <div class="side-foot">
      <button class="side-i js-theme-btn" type="button" aria-pressed="false" data-tip="Cambiar tema"><span class="side-th-ic" aria-hidden="true">☾</span><span class="side-t">Modo oscuro</span></button>
    </div>`;
}

function estadoChip(e){ return e==='disponible'?'<span class="chip-st ok">Disponible</span>':'<span class="chip-st dev">En desarrollo</span>'; }

function viewProximamente(h){
  return `<div class="portal"><a class="p-back" href="/inicio">${icono('contraer',16)} Inicio</a>
    <section class="p-hero p-soon"><span class="p-ic">${icono(h.icono,28)}</span><div><div class="p-soonh"><h1>${esc(h.nombre)}</h1>${estadoChip(h.estado)}</div><p>${esc(h.resumen)}</p></div></section>
    <section class="p-box"><h2 class="p-title">Lo que incluirá</h2><ul class="p-list">${h.puntos.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
    <p class="muted" style="margin:14px 0 0">Esta herramienta está en preparación. Para sugerencias, escribe a <a href="mailto:ymayorga@iom.int">ymayorga@iom.int</a>.</p></section></div>`;
}

function navCollapsed(){ return Boolean(NAV.manual); }

function navDrawer(open){
  if(open) filterDrawer(false);
  document.body.classList.toggle('side-open',open);
  $('#btnMenu').setAttribute('aria-expanded',open?'true':'false');
}

function filterDrawer(open){
  if(open) navDrawer(false);
  document.body.classList.toggle('filters-open',open);
  document.querySelectorAll('[data-fopen]').forEach(b=>b.setAttribute('aria-expanded',open?'true':'false'));
}

function navApply(){
  const side=$('#side'), sideFilters=$('#sideFilters'), home=$('#home'), wrap=document.querySelector('.wrap'), h=HERRAMIENTAS.find(x=>x.id===NAV.ruta);
  const enFiltros=NAV.ruta==='proyectos'||NAV.ruta==='tableros'||NAV.ruta==='formularios';
  document.body.classList.toggle('side-mini',navCollapsed());
  document.body.classList.toggle('con-filtros',enFiltros);
  filterDrawer(false);
  side.innerHTML=navSide();
  if(typeof paintThemeBtn==='function') paintThemeBtn();
  $('#sideTog').onclick=()=>{ NAV.manual=!navCollapsed(); navApply(); };
  side.querySelectorAll('.side-gh').forEach(b=>b.onclick=()=>{
    const g=b.dataset.grupo;
    if(NAV.gruposCerrados.has(g)) NAV.gruposCerrados.delete(g); else NAV.gruposCerrados.add(g);
    navApply();
  });
  const sInp=$('#sideSearch'), sEmpty=$('#sideEmpty');
  if(sInp){
    sInp.addEventListener('input',()=>{
      const q=sInp.value.trim().toLowerCase();
      let vis=0;
      side.querySelectorAll('.side-i[data-nav-label]').forEach(a=>{
        const ok=!q||a.dataset.navLabel.includes(q);
        a.hidden=!ok;
        if(ok) vis++;
      });
      side.querySelectorAll('[data-nav-group]').forEach(sec=>{
        const items=sec.querySelector('.side-items');
        const has=[...sec.querySelectorAll('.side-i[data-nav-label]')].some(a=>!a.hidden);
        sec.hidden=Boolean(q)&&!has;
        if(q&&has&&items) items.hidden=false;
        else if(!q&&items) items.hidden=NAV.gruposCerrados.has(sec.dataset.navGroup)&&!navCollapsed();
      });
      if(sEmpty) sEmpty.hidden=!(q&&vis===0);
    });
  }
  side.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{
    navDrawer(false);
    if(a.getAttribute('href')==='/depurador-ims'&&NAV.ruta==='depurador-ims'){
      S.guide=false; S.dash=false;
      if(S.step===1){ S.loadMode=null; S.pending=null; }
      render();
    }
  }));
  if(sideFilters){
    sideFilters.hidden=!enFiltros;
    if(!enFiltros) sideFilters.innerHTML='';
  }
  const enDep=NAV.ruta==='depurador-ims';
  wrap.hidden=!enDep; home.hidden=enDep;
  document.title=h?`${h.nombre} · Herramientas M&E`:'Herramientas M&E';
  if(enDep){ render(); return; }
  home.innerHTML=!h?viewPortada():h.vista?h.vista():viewProximamente(h);
  if(!h&&typeof bindPortada==='function') bindPortada();
  else if(h&&h.enlazar) h.enlazar();
  window.scrollTo(0,0);
}

function navRoute(){
  let rawPath='';
  if(location.hash&&location.hash.startsWith('#/')){
    rawPath=location.hash.replace(/^#\/?/,'');
    if(location.protocol!=='file:') history.replaceState(null,'','/'+(rawPath||'inicio'));
  } else if(location.protocol!=='file:'){
    rawPath=location.pathname.replace(/^\/+|\/+$/g,'');
    if(rawPath==='index.html') rawPath='';
  }
  const parts=(rawPath||'inicio').split('/');
  let ruta=parts[0];
  if(ruta==='apis') ruta='formularios';
  if(ruta!=='inicio'&&!HERRAMIENTAS.some(h=>h.id===ruta)) ruta='inicio';
  if(ruta==='depurador-ims'&&parts[1]){ // accesos directos desde la portada
    if(parts[1]==='guia') S.guide=true;
    else { S.guide=false; S.dash=false; if(S.step===1) S.loadMode=parts[1]==='multiple'?'multi':'single'; }
    if(location.protocol!=='file:') history.replaceState(null,'','/depurador-ims');
  }
  NAV.ruta=ruta;
  navDrawer(false);
  navApply();
}

function navInit(){
  $('#btnMenu').innerHTML=icono('menu');
  $('#btnMenu').onclick=()=>navDrawer(!document.body.classList.contains('side-open'));
  $('#sideScrim').onclick=()=>navDrawer(false);
  const fScrim=$('#filterScrim'); if(fScrim) fScrim.onclick=()=>filterDrawer(false);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(document.body.classList.contains('side-open')) navDrawer(false);
      if(document.body.classList.contains('filters-open')) filterDrawer(false);
    }
    if((e.key==='/'||(e.key.toLowerCase()==='k'&&(e.metaKey||e.ctrlKey)))&&!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'')){
      const sInp=$('#sideSearch');
      if(sInp&&!navCollapsed()){ e.preventDefault(); sInp.focus(); sInp.select(); }
    }
  });
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
    const a=e.target.closest('a[href]');
    if(!a) return;
    const raw=a.getAttribute('href')||'';
    if(!raw.startsWith('/')||raw.startsWith('//')||a.target==='_blank'||a.hasAttribute('download')) return;
    e.preventDefault();
    if(raw==='/depurador-ims'&&NAV.ruta==='depurador-ims'){
      navDrawer(false);
      S.guide=false; S.dash=false;
      if(S.step===1){ S.loadMode=null; S.pending=null; }
      render();
      return;
    }
    if(location.protocol==='file:'){
      location.hash='#'+raw;
      return;
    }
    if(location.pathname!==raw) history.pushState(null,'',raw);
    navRoute();
  });
  const top=document.querySelector('header.top'), setH=()=>{
    const h=(top&&getComputedStyle(top).display!=='none')?top.offsetHeight:0;
    document.documentElement.style.setProperty('--toph',h+'px');
  };
  setH(); if(window.ResizeObserver) new ResizeObserver(setH).observe(top);
  window.addEventListener('resize',setH);
  window.addEventListener('resize',()=>{
    const enMovilH=window.innerHeight<=600&&window.innerWidth>window.innerHeight;
    if(window.innerWidth>900&&!enMovilH&&document.body.classList.contains('side-open')) navDrawer(false);
    if(window.innerWidth>1160&&!enMovilH&&document.body.classList.contains('filters-open')) filterDrawer(false);
  });
  window.addEventListener('popstate',navRoute);
  window.addEventListener('hashchange',navRoute);
  navRoute();
}
