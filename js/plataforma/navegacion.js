/* Herramientas M&E · Navegación: menú lateral, rutas (#/...) y portada */
const NAV_KEY='herramientas-me-menu';
const NAV={ ruta:'inicio', manual:false, gruposCerrados:new Set() };

function navSide(){
  const fb=window.FB;
  const esAdmin=fb&&fb.isAdmin();
  const visible=h=>esAdmin||(typeof window.isHerramientaActiva!=='function')||window.isHerramientaActiva(h.id);
  const item=(id,nombre,ic,extra='')=>`<a class="side-i${NAV.ruta===id?' on':''}" href="/${id}" data-tip="${esc(nombre)}" data-nav-label="${esc(nombre.toLowerCase())}"${NAV.ruta===id?' aria-current="page"':''}>${icono(ic,18)}<span class="side-t">${esc(nombre)}</span>${extra}</a>`;
  const mini=navCollapsed();
  const grupos=[...new Set(HERRAMIENTAS.filter(visible).map(h=>h.grupo))];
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
    </label>
    <div class="side-sec">${item('inicio','Inicio','inicio')}</div>
    ${grupos.map(g=>{
      const cerrado=NAV.gruposCerrados.has(g)&&!mini;
      const items=HERRAMIENTAS.filter(h=>h.grupo===g&&visible(h));
      return `<div class="side-sec${cerrado?' closed':''}" data-nav-group="${esc(g)}">
        <button class="side-h side-gh" type="button" data-grupo="${esc(g)}" aria-expanded="${!cerrado}" title="${cerrado?'Expandir':'Contraer'} ${esc(g)}"><span>${esc(g)}</span>${icono('abajo',13)}</button>
        <div class="side-items"${cerrado?' hidden':''}>${items.map(h=>{
          const off=(typeof window.isHerramientaActiva==='function')&&!window.isHerramientaActiva(h.id);
          const badge=off?'<span class="side-b">Inactiva</span>':(h.estado==='disponible'?'':'<span class="side-b">Pronto</span>');
          return item(h.id,h.nombre,h.icono,badge);
        }).join('')}</div>
      </div>`;
    }).join('')}
    <p class="side-empty" id="sideEmpty" hidden>Sin resultados</p>
    <div class="side-foot">
      <div class="side-foot-bar">
        ${esAdmin?`<a class="side-act-btn${NAV.ruta==='admin'?' on':''}" href="/admin" title="Panel de control" aria-label="Panel de control" data-tip="Panel de control"${NAV.ruta==='admin'?' aria-current="page"':''}>${icono('candado',18)}</a>`:''}
        <button class="side-act-btn" id="btnNotif" type="button" title="Notificaciones" aria-label="Notificaciones" aria-expanded="false" data-tip="Notificaciones">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          <span class="notif-badge side-act-badge" id="notifBadge" hidden>0</span>
        </button>
        <button class="side-act-btn js-theme-btn" id="btnTheme" type="button" aria-label="Modo oscuro" aria-pressed="false" title="Modo oscuro" data-tip="Modo oscuro"></button>
      </div>
      <button class="side-user-btn" id="btnUser" type="button" aria-expanded="false" data-tip="Iniciar sesión">
        <span class="top-avatar" id="userAvatar">?</span>
        <span class="side-user-meta">
          <strong class="side-user-name" id="userName">Iniciar sesión</strong>
          <small class="side-user-role" id="userRole">Cuenta</small>
        </span>
        <span class="side-user-chev" aria-hidden="true">${icono('abajo',14)}</span>
      </button>
    </div>`;
}

function positionSideDrop(btn, drop){
  if(!btn||!drop) return;
  const r=btn.getBoundingClientRect();
  const isMobile=window.innerWidth<=900||(window.innerHeight<=600&&window.innerWidth>window.innerHeight);
  if(isMobile){
    drop.style.left='12px';
    drop.style.right='12px';
    drop.style.bottom='12px';
    drop.style.top='auto';
    drop.style.width='auto';
    drop.style.maxWidth='none';
  } else {
    drop.style.left=Math.round(r.right+10)+'px';
    drop.style.right='auto';
    drop.style.top='auto';
    drop.style.bottom=Math.max(12,Math.round(window.innerHeight-r.bottom))+'px';
    drop.style.width='';
    drop.style.maxWidth='';
  }
}

function closeSideDrops(){
  const nd=$('#notifDrop'), ud=$('#userDrop');
  const bn=$('#btnNotif'), bu=$('#btnUser');
  if(nd) nd.hidden=true;
  if(ud) ud.hidden=true;
  if(bn) bn.setAttribute('aria-expanded','false');
  if(bu) bu.setAttribute('aria-expanded','false');
}

function updateTopBar(){
  const fb=window.FB;
  const topTitle=$('#topTitle');
  if(topTitle){
    if(NAV.ruta==='admin') topTitle.textContent='Panel de control';
    else {
      const h=HERRAMIENTAS.find(x=>x.id===NAV.ruta);
      topTitle.textContent=h?h.nombre:'Inicio';
    }
  }
  // Notificaciones
  const badge=$('#notifBadge'), countEl=$('#notifCount'), list=$('#notifList');
  if(fb&&list){
    const activas=fb.state.notificaciones.filter(n=>n.activa!==false);
    const unread=fb.unreadNotifs();
    const txt=unread.length>9?'9+':String(unread.length);
    if(badge){ badge.textContent=txt; badge.hidden=unread.length===0; }
    if(countEl){ countEl.textContent=txt; countEl.hidden=unread.length===0; }
    if(!activas.length){
      list.innerHTML='<div class="notif-empty">No hay notificaciones por ahora.</div>';
    } else {
      list.innerHTML=activas.slice(0,20).map(n=>{
        const isUnread=!fb.state.readIds.has(n.id);
        return `<div class="notif-item${isUnread?' unread':''}" data-notif-id="${esc(n.id)}">
          <strong>${esc(n.titulo||'Aviso')}</strong>
          <p>${esc(n.mensaje||'')}</p>
          <small>${typeof adminFmtDate==='function'?adminFmtDate(n.creadoEn):''}</small>
        </div>`;
      }).join('');
      list.querySelectorAll('[data-notif-id]').forEach(el=>el.onclick=()=>{
        fb.markNotifRead(el.dataset.notifId);
      });
    }
  }
  // Usuario
  const avatar=$('#userAvatar'), nameEl=$('#userName'), roleEl=$('#userRole'), btnUser=$('#btnUser'), drop=$('#userDrop');
  if(avatar&&nameEl&&drop){
    const u=fb&&fb.state.user;
    if(u){
      const cfgName=(fb.state.profile&&typeof fb.state.profile.nombre==='string')?fb.state.profile.nombre.trim():'';
      const disp=cfgName||u.displayName||u.email||'Usuario';
      const initials=disp.split(/[\s@.]+/).filter(Boolean).map(w=>w[0]).join('').slice(0,2).toUpperCase()||'U';
      const rolTxt=fb.isAdmin()?'Administrador':'Usuario';
      avatar.textContent=initials;
      nameEl.textContent=disp;
      if(roleEl) roleEl.textContent=rolTxt;
      if(btnUser) btnUser.dataset.tip=disp;
      drop.innerHTML=`<div class="dd-user-head"><strong>${esc(disp)}</strong><small>${esc(u.email||'')}</small><small style="margin-top:2px;font-weight:600;color:var(--accent)">${rolTxt}</small></div>
        ${fb.isAdmin()?`<a class="dd-item" href="/admin">${icono('candado',16)} Panel de control</a>`:''}
        <button class="dd-item danger" type="button" id="ddLogout">Cerrar sesión</button>`;
      const lo=drop.querySelector('#ddLogout');
      if(lo) lo.onclick=async()=>{
        closeSideDrops();
        await fb.logout();
        if(typeof toast==='function') toast('Sesión cerrada');
        if(NAV.ruta==='admin') navApply();
      };
    } else {
      avatar.textContent='?';
      nameEl.textContent='Iniciar sesión';
      if(roleEl) roleEl.textContent='Acceder';
      if(btnUser) btnUser.dataset.tip='Iniciar sesión';
      drop.innerHTML='';
    }
  }
}

function openLoginDlg(){
  const dlg=$('#loginDlg');
  if(!dlg) return;
  const err=$('#loginErr');
  if(err){ err.hidden=true; err.textContent=''; }
  dlg.showModal();
  const em=$('#loginEmail'); if(em) setTimeout(()=>em.focus(),40);
}
window.openLoginDlg=openLoginDlg;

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
  const enFiltros=false;
  document.body.classList.toggle('side-mini',navCollapsed());
  document.body.classList.toggle('con-filtros',false);
  filterDrawer(false);
  closeSideDrops();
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
      if(S.step>1&&typeof askRestart==='function'){ askRestart(); return; }
      S.guide=false; S.dash=false;
      if(S.step===1) S.loadMode=null;
      render();
    }
  }));
  if(sideFilters){
    sideFilters.hidden=!enFiltros;
    if(!enFiltros) sideFilters.innerHTML='';
  }
  updateTopBar();
  const enAdmin=NAV.ruta==='admin';
  const enDep=NAV.ruta==='depurador-ims';
  if(enAdmin){
    wrap.hidden=true; home.hidden=false;
    document.title='Panel de control · Herramientas M&E';
    home.innerHTML=typeof viewAdmin==='function'?viewAdmin():'';
    if(typeof bindAdmin==='function') bindAdmin();
    window.scrollTo(0,0);
    return;
  }
  // Si una herramienta fue desactivada y el usuario no es admin
  if(h&&typeof window.isHerramientaActiva==='function'&&!window.isHerramientaActiva(h.id)&&!(window.FB&&window.FB.isAdmin())){
    wrap.hidden=true; home.hidden=false;
    document.title=`${h.nombre} · No disponible`;
    home.innerHTML=`<div class="portal"><div class="adm-gate"><h2>Herramienta no disponible</h2><p class="muted">Este módulo está desactivado temporalmente por el administrador.</p><a class="btn primary" href="/inicio">Ir al inicio</a></div></div>`;
    window.scrollTo(0,0);
    return;
  }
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
  if(ruta!=='inicio'&&ruta!=='admin'&&!HERRAMIENTAS.some(h=>h.id===ruta)) ruta='inicio';
  if(ruta==='depurador-ims'&&parts[1]){ // accesos directos desde la portada
    if(parts[1]==='guia') S.guide=true;
    else { S.guide=false; S.dash=false; if(S.step===1) S.loadMode=null; }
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
      closeSideDrops();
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
      if(S.step>1&&typeof askRestart==='function'){ askRestart(); return; }
      S.guide=false; S.dash=false;
      if(S.step===1) S.loadMode=null;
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

  // Barra lateral: notificaciones y usuario (delegado para sobrevivir re-renders de navSide)
  const notifDrop=$('#notifDrop'), readAll=$('#notifReadAll'), userDrop=$('#userDrop');
  if(readAll){ readAll.onclick=()=>{ if(window.FB) window.FB.markAllNotifsRead(); }; }
  document.addEventListener('click',e=>{
    const bn=e.target.closest('#btnNotif');
    if(bn&&notifDrop){
      e.stopPropagation();
      const willOpen=notifDrop.hidden;
      closeSideDrops();
      if(willOpen){
        positionSideDrop(bn,notifDrop);
        notifDrop.hidden=false;
        bn.setAttribute('aria-expanded','true');
      }
      return;
    }
    const bu=e.target.closest('#btnUser');
    if(bu&&userDrop){
      e.stopPropagation();
      if(!window.FB||!window.FB.state.user){ closeSideDrops(); openLoginDlg(); return; }
      const willOpen=userDrop.hidden;
      closeSideDrops();
      if(willOpen){
        positionSideDrop(bu,userDrop);
        userDrop.hidden=false;
        bu.setAttribute('aria-expanded','true');
      }
      return;
    }
    if(e.target.closest('#userDrop a[href]')){ closeSideDrops(); return; }
    if(!e.target.closest('#notifDrop')&&!e.target.closest('#userDrop')) closeSideDrops();
  });
  window.addEventListener('resize',()=>{
    if(notifDrop&&!notifDrop.hidden) positionSideDrop($('#btnNotif'),notifDrop);
    if(userDrop&&!userDrop.hidden) positionSideDrop($('#btnUser'),userDrop);
  });

  // Modal de login
  const loginForm=$('#loginForm'), loginCancel=$('#loginCancel'), loginDlg=$('#loginDlg');
  if(loginCancel&&loginDlg) loginCancel.onclick=()=>loginDlg.close();
  if(loginForm&&loginDlg){
    loginForm.addEventListener('submit',async e=>{
      e.preventDefault();
      const err=$('#loginErr'), btn=$('#loginSubmit');
      if(err){ err.hidden=true; err.textContent=''; }
      if(btn) btn.disabled=true;
      try{
        await window.FB.login($('#loginEmail').value, $('#loginPass').value);
        loginDlg.close();
        loginForm.reset();
        if(typeof toast==='function') toast('Sesión iniciada');
      }catch(ex){
        if(err){
          err.hidden=false;
          err.textContent='Correo o contraseña incorrectos.';
        }
      } finally {
        if(btn) btn.disabled=false;
      }
    });
  }

  // Modal admin cerrar
  const admDlg=$('#adminItemDlg'), admClose=$('#admDlgClose'), admCancel=$('#admDlgCancel');
  if(admClose&&admDlg) admClose.onclick=()=>admDlg.close();
  if(admCancel&&admDlg) admCancel.onclick=()=>admDlg.close();

  // Escuchar cambios en tiempo real de Firebase
  if(window.FB&&window.FB.onChange){
    window.FB.onChange(ev=>{
      updateTopBar();
      if(ev==='auth'||ev==='herramientas'){ navApply(); return; }
      if(NAV.ruta==='admin'){ navApply(); return; }
      if(ev==='proyectos'&&(NAV.ruta==='inicio'||NAV.ruta==='proyectos')) navApply();
      if(ev==='tableros'&&(NAV.ruta==='inicio'||NAV.ruta==='tableros')) navApply();
      if(ev==='formularios'&&(NAV.ruta==='inicio'||NAV.ruta==='formularios')) navApply();
    });
  }

  navRoute();
}
