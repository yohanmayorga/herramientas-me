/* Herramientas M&E · Panel de Control de Administración (#/admin) */
const ADMIN_ST = {
  tab: 'herramientas',
  users: [],
  usersLoaded: false,
  editModal: null
};

function adminToast(msg){
  if(typeof toast === 'function') toast(msg);
  else alert(msg);
}

function adminFmtDate(ts){
  if(!ts) return '—';
  let d = null;
  if(typeof ts.toDate === 'function') d = ts.toDate();
  else if(typeof ts === 'string' || typeof ts === 'number') d = new Date(ts);
  if(!d || isNaN(d)) return '—';
  return d.toLocaleDateString('es-VE', { day:'2-digit', month:'short', year:'numeric' });
}

function adminRenderHerramientas(){
  const list = (typeof HERRAMIENTAS !== 'undefined' ? HERRAMIENTAS : []);
  const fb = window.FB;
  return `<div class="adm-card">
    <div class="adm-card-h">
      <div>
        <h2>Herramientas y módulos</h2>
        <p class="muted">Activa o desactiva qué módulos están visibles y disponibles para los usuarios en el menú lateral.</p>
      </div>
      <button class="btn sm" type="button" id="admSyncTools">Sincronizar catálogo</button>
    </div>
    <div class="adm-tools">
      ${list.map(h => {
        const activa = fb.isToolActive(h.id);
        return `<div class="adm-tool-row">
          <span class="adm-tool-ic">${icono(h.icono, 18)}</span>
          <div class="adm-tool-info">
            <strong>${esc(h.nombre)}</strong>
            <small>${esc(h.grupo)} · <code>/${esc(h.id)}</code></small>
          </div>
          <span class="chip-st ${activa ? 'ok' : 'dev'}">${activa ? 'Activa' : 'Desactivada'}</span>
          <label class="adm-switch" title="${activa ? 'Desactivar' : 'Activar'} ${esc(h.nombre)}">
            <input type="checkbox" data-adm-tool="${esc(h.id)}" data-tool-name="${esc(h.nombre)}" data-tool-grupo="${esc(h.grupo)}" ${activa ? 'checked' : ''}>
            <span class="adm-slider"></span>
          </label>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

function adminRenderProyectos(){
  const rows = window.FB.state.proyectos;
  return `<div class="adm-card">
    <div class="adm-card-h">
      <div>
        <h2>Proyectos (${rows.length})</h2>
        <p class="muted">Los cambios se reflejan en tiempo real en el Dashboard y en el módulo Proyectos.</p>
      </div>
      <div class="adm-actions">
        ${rows.length === 0 ? `<button class="btn sm" type="button" data-adm-import="proyectos">Importar locales (${window.FB.SEED.proyectos.length})</button>` : ''}
        <button class="btn sm primary" type="button" data-adm-new="proyectos">+ Nuevo proyecto</button>
      </div>
    </div>
    ${rows.length === 0
      ? `<div class="adm-empty">Aún no hay proyectos en Firebase. Pulsa <strong>Importar locales</strong> para subir los ${window.FB.SEED.proyectos.length} proyectos actuales en un clic.</div>`
      : `<div class="scroll"><table class="adm-table">
          <thead><tr><th>Nombre</th><th>Código</th><th>Tipo</th><th>Inicio</th><th>Fin</th><th>Monto</th><th class="adm-th-act">Acciones</th></tr></thead>
          <tbody>${rows.map(p => `<tr>
            <td><strong>${esc(p.nombre)}</strong></td>
            <td><code>${esc(p.codigo || '—')}</code></td>
            <td>${esc(p.tipo || '—')}</td>
            <td>${esc(p.inicio || '—')}</td>
            <td>${esc(p.fin || '—')}</td>
            <td class="num">${esc(p.moneda || 'USD')} ${Number(p.monto || 0).toLocaleString('es-VE')}</td>
            <td class="adm-act">
              <button class="btn sm" type="button" data-adm-edit="proyectos" data-id="${esc(p.id)}">Editar</button>
              <button class="btn sm adm-del" type="button" data-adm-del="proyectos" data-id="${esc(p.id)}">Eliminar</button>
            </td>
          </tr>`).join('')}</tbody>
        </table></div>`}
  </div>`;
}

function adminRenderTableros(){
  const rows = window.FB.state.tableros;
  return `<div class="adm-card">
    <div class="adm-card-h">
      <div>
        <h2>Repositorio de tableros (${rows.length})</h2>
        <p class="muted">Gestiona los tableros de Power BI visibles en la plataforma.</p>
      </div>
      <div class="adm-actions">
        ${rows.length === 0 ? `<button class="btn sm" type="button" data-adm-import="tableros">Importar locales (${window.FB.SEED.tableros.length})</button>` : ''}
        <button class="btn sm primary" type="button" data-adm-new="tableros">+ Nuevo tablero</button>
      </div>
    </div>
    ${rows.length === 0
      ? `<div class="adm-empty">Aún no hay tableros en Firebase. Pulsa <strong>Importar locales</strong> para subir los ${window.FB.SEED.tableros.length} tableros actuales.</div>`
      : `<div class="scroll"><table class="adm-table">
          <thead><tr><th>Nombre</th><th>Proyecto</th><th>Socio</th><th>Estado</th><th>Frecuencia</th><th class="adm-th-act">Acciones</th></tr></thead>
          <tbody>${rows.map(t => `<tr>
            <td><strong>${esc(t.nombre)}</strong></td>
            <td>${esc(t.proyecto || '—')}</td>
            <td>${esc(t.socio || '—')}</td>
            <td><span class="chip-st ${t.estado === 'Activo' ? 'ok' : 'dev'}">${esc(t.estado || '—')}</span></td>
            <td>${esc(t.frecuencia || '—')}</td>
            <td class="adm-act">
              <button class="btn sm" type="button" data-adm-edit="tableros" data-id="${esc(t.id)}">Editar</button>
              <button class="btn sm adm-del" type="button" data-adm-del="tableros" data-id="${esc(t.id)}">Eliminar</button>
            </td>
          </tr>`).join('')}</tbody>
        </table></div>`}
  </div>`;
}

function adminRenderFormularios(){
  const rows = window.FB.state.formularios;
  return `<div class="adm-card">
    <div class="adm-card-h">
      <div>
        <h2>Formularios Kobo (${rows.length})</h2>
        <p class="muted">Administra enlaces de recolección y exportación API.</p>
      </div>
      <div class="adm-actions">
        ${rows.length === 0 ? `<button class="btn sm" type="button" data-adm-import="formularios">Importar locales (${window.FB.SEED.formularios.length})</button>` : ''}
        <button class="btn sm primary" type="button" data-adm-new="formularios">+ Nuevo formulario</button>
      </div>
    </div>
    ${rows.length === 0
      ? `<div class="adm-empty">Aún no hay formularios en Firebase. Pulsa <strong>Importar locales</strong> para subir los ${window.FB.SEED.formularios.length} formularios actuales.</div>`
      : `<div class="scroll"><table class="adm-table">
          <thead><tr><th>Formulario</th><th>Proyecto</th><th>Área</th><th>Tipo</th><th class="adm-th-act">Acciones</th></tr></thead>
          <tbody>${rows.map(f => `<tr>
            <td><strong>${esc(f.formulario || f.nombre || '—')}</strong></td>
            <td>${esc(f.proyecto || '—')}</td>
            <td>${esc(f.area || '—')}</td>
            <td>${esc(f.tipo || '—')}</td>
            <td class="adm-act">
              <button class="btn sm" type="button" data-adm-edit="formularios" data-id="${esc(f.id)}">Editar</button>
              <button class="btn sm adm-del" type="button" data-adm-del="formularios" data-id="${esc(f.id)}">Eliminar</button>
            </td>
          </tr>`).join('')}</tbody>
        </table></div>`}
  </div>`;
}

function adminRenderNotificaciones(){
  const rows = window.FB.state.notificaciones;
  const tipos = { info:'Información', alerta:'Alerta', nuevo:'Novedad' };
  return `<div class="adm-card">
    <div class="adm-card-h">
      <div>
        <h2>Notificaciones (${rows.length})</h2>
        <p class="muted">Los avisos activos aparecen en la campana del encabezado para todos los usuarios.</p>
      </div>
      <button class="btn sm primary" type="button" data-adm-new="notificaciones">+ Nueva notificación</button>
    </div>
    ${rows.length === 0
      ? `<div class="adm-empty">No hay notificaciones creadas todavía.</div>`
      : `<div class="adm-notifs">${rows.map(n => `<div class="adm-notif-row${n.activa === false ? ' is-off' : ''}">
          <div class="adm-notif-body">
            <div class="adm-notif-top">
              <span class="adm-nt-tag ${esc(n.tipo || 'info')}">${esc(tipos[n.tipo] || 'Información')}</span>
              <strong>${esc(n.titulo || 'Sin título')}</strong>
              <small class="muted">${adminFmtDate(n.creadoEn)}</small>
            </div>
            <p>${esc(n.mensaje || '')}</p>
          </div>
          <div class="adm-act">
            <label class="adm-switch" title="${n.activa === false ? 'Activar' : 'Desactivar'}">
              <input type="checkbox" data-adm-notif-toggle="${esc(n.id)}" ${n.activa !== false ? 'checked' : ''}>
              <span class="adm-slider"></span>
            </label>
            <button class="btn sm adm-del" type="button" data-adm-del="notificaciones" data-id="${esc(n.id)}">Eliminar</button>
          </div>
        </div>`).join('')}</div>`}
  </div>`;
}

function adminRenderUsuarios(){
  const rows = ADMIN_ST.users;
  return `<div class="adm-card">
    <div class="adm-card-h">
      <div>
        <h2>Usuarios (${rows.length})</h2>
        <p class="muted">Gestiona los roles y accesos de los usuarios que han iniciado sesión.</p>
      </div>
      <button class="btn sm" type="button" id="admReloadUsers">Actualizar lista</button>
    </div>
    ${rows.length === 0
      ? `<div class="adm-empty">Cargando usuarios o no hay registros todavía…</div>`
      : `<div class="scroll"><table class="adm-table">
          <thead><tr><th>Nombre visible</th><th>Correo</th><th>Rol</th><th>Último acceso</th><th>Estado</th></tr></thead>
          <tbody>${rows.map(u => {
            const self = window.FB.state.user && window.FB.state.user.uid === u.uid;
            return `<tr>
              <td><div style="display:flex;align-items:center;gap:6px"><input class="in" style="min-width:160px;padding:5px 8px" type="text" data-adm-uname="${esc(u.uid)}" value="${esc(u.nombre || '')}" placeholder="Sin nombre (usa correo)">${self ? '<span class="adm-self">Tú</span>' : ''}</div></td>
              <td>${esc(u.correo || '—')}</td>
              <td>
                <select class="in" data-adm-role="${esc(u.uid)}" ${self ? 'disabled' : ''}>
                  <option value="usuario" ${u.rol !== 'admin' ? 'selected' : ''}>Usuario</option>
                  <option value="admin" ${u.rol === 'admin' ? 'selected' : ''}>Administrador</option>
                </select>
              </td>
              <td>${adminFmtDate(u.ultimoAcceso)}</td>
              <td><span class="chip-st ${u.activo === false ? 'dev' : 'ok'}">${u.activo === false ? 'Inactivo' : 'Activo'}</span></td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>`}
  </div>`;
}

function viewAdmin(){
  const fb = window.FB;
  if(!fb || !fb.isReady()){
    return `<div class="portal"><div class="adm-card"><h2>Firebase no disponible</h2><p class="muted">Verifica tu conexión a internet e intenta recargar la página.</p></div></div>`;
  }
  if(!fb.state.user){
    return `<div class="portal"><div class="adm-gate">
      <h2>Acceso de administrador</h2>
      <p class="muted">Inicia sesión con tu cuenta de administrador para gestionar herramientas, datos, notificaciones y usuarios.</p>
      <button class="btn primary" type="button" data-open-login>Iniciar sesión</button>
    </div></div>`;
  }
  if(!fb.isAdmin()){
    return `<div class="portal"><div class="adm-gate">
      <h2>Acceso restringido</h2>
      <p class="muted">Tu cuenta (<strong>${esc(fb.state.user.email)}</strong>) no tiene permisos de administrador.</p>
      <a class="btn" href="/inicio">Volver al inicio</a>
    </div></div>`;
  }

  const tabs = [
    ['herramientas','Herramientas'],
    ['proyectos','Proyectos'],
    ['tableros','Tableros'],
    ['formularios','Formularios'],
    ['notificaciones','Notificaciones'],
    ['usuarios','Usuarios']
  ];
  let body = '';
  if(ADMIN_ST.tab === 'herramientas') body = adminRenderHerramientas();
  else if(ADMIN_ST.tab === 'proyectos') body = adminRenderProyectos();
  else if(ADMIN_ST.tab === 'tableros') body = adminRenderTableros();
  else if(ADMIN_ST.tab === 'formularios') body = adminRenderFormularios();
  else if(ADMIN_ST.tab === 'notificaciones') body = adminRenderNotificaciones();
  else if(ADMIN_ST.tab === 'usuarios') body = adminRenderUsuarios();

  return `<div class="portal adm-wrap">
    <div class="adm-head">
      <div>
        <h1>Panel de control</h1>
        <p class="muted">Administra herramientas activas, catálogos en la nube, notificaciones y usuarios.</p>
      </div>
      <div class="adm-kpis-mini">
        <span><strong>${fb.state.proyectos.length}</strong> proyectos</span>
        <span><strong>${fb.state.tableros.length}</strong> tableros</span>
        <span><strong>${fb.state.formularios.length}</strong> formularios</span>
        <span><strong>${fb.state.notificaciones.filter(n => n.activa !== false).length}</strong> avisos</span>
      </div>
    </div>
    <div class="adm-tabs" role="tablist">
      ${tabs.map(([id, lbl]) => `<button type="button" class="adm-tab${ADMIN_ST.tab === id ? ' on' : ''}" data-adm-tab="${id}" role="tab" aria-selected="${ADMIN_ST.tab === id}">${esc(lbl)}</button>`).join('')}
    </div>
    ${body}
  </div>`;
}

function adminSchema(tipo){
  if(tipo === 'proyectos'){
    return [
      ['nombre','Nombre del proyecto','text',true],
      ['codigo','Código','text',false],
      ['tipo','Tipo','select',['Regular','Emergencia']],
      ['inicio','Fecha de inicio','date',false],
      ['fin','Fecha de cierre','date',false],
      ['monto','Monto','number',false],
      ['moneda','Moneda','select',['USD','EUR']],
      ['prima','Enlace PRIMA','url',false],
      ['carpeta','Enlace Carpeta SharePoint','url',false]
    ];
  }
  if(tipo === 'tableros'){
    return [
      ['nombre','Título del tablero','text',true],
      ['proyecto','Proyecto','text',false],
      ['tipo','Tipo','select',['Regular','Emergencia']],
      ['alcance','Alcance','select',['General','Socio']],
      ['socio','Socio implementador','text',false],
      ['estado','Estado','select',['Activo','Finalizado']],
      ['actualizacion','Actualización','select',['Automática','Manual']],
      ['frecuencia','Frecuencia','text',false],
      ['url','Enlace Power BI','url',true],
      ['descripcion','Descripción','textarea',false]
    ];
  }
  if(tipo === 'formularios'){
    return [
      ['formulario','Nombre del formulario','text',true],
      ['proyecto','Proyecto','text',false],
      ['area','Área temática','text',false],
      ['tipo','Tipo','select',['Regular','Emergencia']],
      ['url','Enlace del formulario','url',false],
      ['apiCsv','Enlace API CSV','url',false],
      ['apiXlsx','Enlace API XLSX','url',false]
    ];
  }
  return [
    ['titulo','Título del aviso','text',true],
    ['tipo','Tipo','select',['info','alerta','nuevo']],
    ['mensaje','Mensaje','textarea',true]
  ];
}

function openAdminForm(tipo, existing){
  const dlg = document.getElementById('adminItemDlg');
  if(!dlg) return;
  const schema = adminSchema(tipo);
  const titleMap = { proyectos:'proyecto', tableros:'tablero', formularios:'formulario', notificaciones:'notificación' };
  dlg.querySelector('#admDlgTitle').textContent = (existing ? 'Editar ' : 'Nueva ') + (titleMap[tipo] || 'registro');
  const form = dlg.querySelector('#admDlgForm');
  form.innerHTML = schema.map(([key, label, type, opt]) => {
    const val = existing && existing[key] != null ? existing[key] : (type === 'select' ? opt[0] : '');
    if(type === 'select'){
      const labels = { info:'Información', alerta:'Alerta', nuevo:'Novedad' };
      return `<label class="adm-field"><span>${esc(label)}</span><select class="in" name="${key}">${opt.map(o => `<option value="${esc(o)}" ${String(val) === String(o) ? 'selected' : ''}>${esc(labels[o] || o)}</option>`).join('')}</select></label>`;
    }
    if(type === 'textarea'){
      return `<label class="adm-field adm-full"><span>${esc(label)}</span><textarea class="in" name="${key}" rows="3" ${opt ? 'required' : ''}>${esc(val)}</textarea></label>`;
    }
    return `<label class="adm-field"><span>${esc(label)}</span><input class="in" type="${type}" name="${key}" value="${esc(val)}" ${type === 'number' ? 'step="any"' : ''} ${opt ? 'required' : ''}></label>`;
  }).join('');

  dlg.querySelector('#admDlgSave').onclick = async () => {
    const data = {};
    for(const [key, , type, opt] of schema){
      const el = form.elements[key];
      if(!el) continue;
      let v = el.value.trim();
      if(opt === true && !v){ el.focus(); return; }
      if(type === 'number') v = v === '' ? 0 : Number(v);
      data[key] = v === '' ? null : v;
    }
    if(tipo === 'notificaciones' && !existing) data.activa = true;
    try{
      await window.FB.saveItem(tipo, existing ? existing.id : null, data);
      dlg.close();
      adminToast(existing ? 'Registro actualizado' : 'Registro creado');
    }catch(e){
      adminToast('Error: ' + e.message);
    }
  };
  dlg.showModal();
}

async function loadAdminUsers(){
  try{
    ADMIN_ST.users = await window.FB.listUsers();
    ADMIN_ST.usersLoaded = true;
    if(NAV.ruta === 'admin' && ADMIN_ST.tab === 'usuarios') navApply();
  }catch(e){
    adminToast('No se pudieron cargar los usuarios: ' + e.message);
  }
}

function bindAdmin(){
  document.querySelectorAll('[data-open-login]').forEach(b => b.onclick = () => {
    if(typeof openLoginDlg === 'function') openLoginDlg();
  });
  document.querySelectorAll('[data-adm-tab]').forEach(b => b.onclick = () => {
    ADMIN_ST.tab = b.dataset.admTab;
    navApply();
    if(ADMIN_ST.tab === 'usuarios' && !ADMIN_ST.usersLoaded) loadAdminUsers();
  });
  if(ADMIN_ST.tab === 'usuarios' && !ADMIN_ST.usersLoaded && window.FB.isAdmin()) loadAdminUsers();

  const reloadBtn = document.getElementById('admReloadUsers');
  if(reloadBtn) reloadBtn.onclick = () => loadAdminUsers();

  const syncBtn = document.getElementById('admSyncTools');
  if(syncBtn) syncBtn.onclick = async () => {
    try{
      const n = await window.FB.importLocalData('herramientas');
      adminToast(`Catálogo sincronizado (${n} herramientas)`);
    }catch(e){ adminToast('Error: ' + e.message); }
  };

  document.querySelectorAll('[data-adm-tool]').forEach(inp => inp.onchange = async () => {
    try{
      await window.FB.toggleTool(inp.dataset.admTool, inp.checked, {
        nombre: inp.dataset.toolName,
        grupo: inp.dataset.toolGrupo
      });
      adminToast(`${inp.dataset.toolName}: ${inp.checked ? 'activada' : 'desactivada'}`);
    }catch(e){
      inp.checked = !inp.checked;
      adminToast('Error: ' + e.message);
    }
  });

  document.querySelectorAll('[data-adm-import]').forEach(b => b.onclick = async () => {
    const tipo = b.dataset.admImport;
    b.disabled = true;
    try{
      const n = await window.FB.importLocalData(tipo);
      adminToast(`Se importaron ${n} registros de ${tipo}.`);
    }catch(e){
      adminToast('Error al importar: ' + e.message);
      b.disabled = false;
    }
  });

  document.querySelectorAll('[data-adm-new]').forEach(b => b.onclick = () => openAdminForm(b.dataset.admNew, null));
  document.querySelectorAll('[data-adm-edit]').forEach(b => b.onclick = () => {
    const tipo = b.dataset.admEdit, id = b.dataset.id;
    const item = (window.FB.state[tipo] || []).find(x => x.id === id);
    if(item) openAdminForm(tipo, item);
  });
  document.querySelectorAll('[data-adm-del]').forEach(b => b.onclick = async () => {
    const tipo = b.dataset.admDel, id = b.dataset.id;
    if(!confirm('¿Eliminar este registro de Firebase?')) return;
    try{
      await window.FB.deleteItem(tipo, id);
      adminToast('Registro eliminado');
    }catch(e){ adminToast('Error: ' + e.message); }
  });

  document.querySelectorAll('[data-adm-notif-toggle]').forEach(inp => inp.onchange = async () => {
    try{
      await window.FB.saveItem('notificaciones', inp.dataset.admNotifToggle, { activa: inp.checked });
      adminToast(inp.checked ? 'Notificación activada' : 'Notificación oculta');
    }catch(e){
      inp.checked = !inp.checked;
      adminToast('Error: ' + e.message);
    }
  });

  document.querySelectorAll('[data-adm-uname]').forEach(inp => inp.onchange = async () => {
    const uid = inp.dataset.admUname;
    const nombre = inp.value.trim();
    try{
      await window.FB.updateUser(uid, { nombre });
      if(window.FB.state.user && window.FB.state.user.uid === uid && window.FB.state.profile){
        window.FB.state.profile.nombre = nombre;
        if(typeof updateTopBar === 'function') updateTopBar();
      }
      adminToast(nombre ? 'Nombre actualizado' : 'Usará el correo hasta que asignes un nombre');
    }catch(e){ adminToast('Error: ' + e.message); }
  });

  document.querySelectorAll('[data-adm-role]').forEach(sel => sel.onchange = async () => {
    try{
      await window.FB.updateUser(sel.dataset.admRole, { rol: sel.value });
      adminToast('Rol actualizado');
      loadAdminUsers();
    }catch(e){ adminToast('Error: ' + e.message); }
  });
}
