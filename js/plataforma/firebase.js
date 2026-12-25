/* Herramientas M&E · Conexión con Firebase (Auth + Firestore) */
(function(){
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyBSmVbtr3lzuj2sGk1HnuVGndICJhyebHc",
    authDomain: "herramientasme-5a550.firebaseapp.com",
    projectId: "herramientasme-5a550",
    storageBucket: "herramientasme-5a550.firebasestorage.app",
    messagingSenderId: "232415955562",
    appId: "1:232415955562:web:439457f73db2cd1d6d9813"
  };

  // Correos de administradores principales (se les asigna rol 'admin' automáticamente al iniciar sesión)
  const SUPER_ADMIN_EMAILS = ['ymayorga@iom.int', 'yohanucv@gmail.com'];
  const isSuperAdminEmail = email => SUPER_ADMIN_EMAILS.includes(String(email || '').toLowerCase());
  const READ_NOTIFS_KEY = 'herramientas-me-notifs-leidas';

  const COL = {
    usuarios: 'me_usuarios',
    herramientas: 'me_herramientas',
    proyectos: 'me_proyectos',
    tableros: 'me_tableros',
    formularios: 'me_formularios',
    notificaciones: 'me_notificaciones'
  };

  // Respaldo de datos locales originales para la importación inicial
  const SEED = {
    proyectos: (typeof PROYECTOS !== 'undefined' && Array.isArray(PROYECTOS)) ? PROYECTOS.map(p => ({ ...p })) : [],
    tableros: (typeof TABLEROS !== 'undefined' && Array.isArray(TABLEROS)) ? TABLEROS.map(t => ({ ...t })) : [],
    formularios: (typeof FORMULARIOS !== 'undefined' && Array.isArray(FORMULARIOS)) ? FORMULARIOS.map(f => ({ ...f })) : []
  };

  const state = {
    ready: false,
    user: null,        // firebase.User
    profile: null,     // doc me_usuarios
    herramientas: {},  // { [id]: { id, nombre, activa, orden, grupo } }
    proyectos: [],
    tableros: [],
    formularios: [],
    notificaciones: [],
    readIds: loadReadIds(),
    listeners: new Set()
  };

  function loadReadIds(){
    try{
      const raw = localStorage.getItem(READ_NOTIFS_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    }catch(e){ return new Set(); }
  }
  function saveReadIds(){
    try{ localStorage.setItem(READ_NOTIFS_KEY, JSON.stringify([...state.readIds])); }catch(e){}
  }

  let app = null, auth = null, db = null;
  try{
    if(typeof firebase !== 'undefined' && firebase.initializeApp){
      app = firebase.apps.length ? firebase.app() : firebase.initializeApp(FIREBASE_CONFIG);
      auth = firebase.auth();
      db = firebase.firestore();
      state.ready = true;
    }
  }catch(err){
    console.warn('[Firebase] Error inicializando:', err);
  }

  function isAdmin(){
    if(!state.user) return false;
    if(state.profile && state.profile.rol === 'admin') return true;
    return isSuperAdminEmail(state.user.email);
  }

  function isToolActive(id){
    const cfg = state.herramientas[id];
    if(!cfg) return true; // por defecto activa si no está configurada
    return cfg.activa !== false;
  }

  function notify(event){
    state.listeners.forEach(fn => {
      try{ fn(event, state); }catch(e){ console.error(e); }
    });
  }

  function aplicarCatalogosEnMemoria(){
    if(state.proyectos.length && typeof PROYECTOS !== 'undefined' && Array.isArray(PROYECTOS)){
      PROYECTOS.length = 0;
      state.proyectos.forEach(p => PROYECTOS.push(p));
    }
    if(state.tableros.length && typeof TABLEROS !== 'undefined' && Array.isArray(TABLEROS)){
      TABLEROS.length = 0;
      state.tableros.forEach(t => TABLEROS.push(t));
    }
    if(state.formularios.length && typeof FORMULARIOS !== 'undefined' && Array.isArray(FORMULARIOS)){
      FORMULARIOS.length = 0;
      state.formularios.forEach(f => FORMULARIOS.push(f));
    }
  }

  async function ensureUserProfile(user){
    if(!db || !user) return null;
    const ref = db.collection(COL.usuarios).doc(user.uid);
    const snap = await ref.get();
    if(snap.exists){
      const data = snap.data();
      // Si es super admin y por algún motivo no tiene rol admin, lo aseguramos
      if(isSuperAdminEmail(user.email) && data.rol !== 'admin'){
        await ref.set({ rol: 'admin' }, { merge: true });
        data.rol = 'admin';
      }
      return { uid: user.uid, ...data };
    }
    const isSuper = isSuperAdminEmail(user.email);
    const nuevo = {
      uid: user.uid,
      nombre: user.displayName || (user.email || 'Usuario').split('@')[0],
      correo: user.email || '',
      rol: isSuper ? 'admin' : 'usuario',
      activo: true,
      creadoEn: firebase.firestore.FieldValue.serverTimestamp(),
      ultimoAcceso: firebase.firestore.FieldValue.serverTimestamp()
    };
    await ref.set(nuevo, { merge: true });
    return { ...nuevo, creadoEn: new Date().toISOString() };
  }

  function suscribirColecciones(){
    if(!db) return;

    // Herramientas (activar / desactivar)
    db.collection(COL.herramientas).onSnapshot(snap => {
      const map = {};
      snap.forEach(doc => { map[doc.id] = { id: doc.id, ...doc.data() }; });
      state.herramientas = map;
      notify('herramientas');
    }, err => console.warn('[Firebase] herramientas:', err.message));

    // Notificaciones
    db.collection(COL.notificaciones).orderBy('creadoEn', 'desc').limit(50).onSnapshot(snap => {
      const list = [];
      snap.forEach(doc => list.push({ id: doc.id, ...doc.data() }));
      state.notificaciones = list;
      notify('notificaciones');
    }, err => console.warn('[Firebase] notificaciones:', err.message));

    // Proyectos
    db.collection(COL.proyectos).onSnapshot(snap => {
      const list = [];
      snap.forEach(doc => list.push({ id: doc.id, ...doc.data() }));
      list.sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es'));
      state.proyectos = list;
      aplicarCatalogosEnMemoria();
      notify('proyectos');
    }, err => console.warn('[Firebase] proyectos:', err.message));

    // Tableros
    db.collection(COL.tableros).onSnapshot(snap => {
      const list = [];
      snap.forEach(doc => list.push({ id: doc.id, ...doc.data() }));
      list.sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es'));
      state.tableros = list;
      aplicarCatalogosEnMemoria();
      notify('tableros');
    }, err => console.warn('[Firebase] tableros:', err.message));

    // Formularios
    db.collection(COL.formularios).onSnapshot(snap => {
      const list = [];
      snap.forEach(doc => list.push({ id: doc.id, ...doc.data() }));
      list.sort((a, b) => (a.formulario || '').localeCompare(b.formulario || '', 'es'));
      state.formularios = list;
      aplicarCatalogosEnMemoria();
      notify('formularios');
    }, err => console.warn('[Firebase] formularios:', err.message));
  }

  if(state.ready){
    auth.onAuthStateChanged(async user => {
      state.user = user || null;
      if(user){
        try{
          state.profile = await ensureUserProfile(user);
          db.collection(COL.usuarios).doc(user.uid).set({
            ultimoAcceso: firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true }).catch(() => {});
        }catch(e){
          console.warn('[Firebase] perfil:', e.message);
          state.profile = {
            uid: user.uid,
            nombre: user.displayName || (user.email || '').split('@')[0],
            correo: user.email || '',
            rol: isSuperAdminEmail(user.email) ? 'admin' : 'usuario',
            activo: true
          };
        }
      } else {
        state.profile = null;
      }
      notify('auth');
    });
    suscribirColecciones();
  }

  function cleanId(str){
    return String(str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || ('item-' + Date.now());
  }

  function unreadNotifs(){
    return state.notificaciones.filter(n => n.activa !== false && !state.readIds.has(n.id));
  }

  function markNotifRead(id){
    state.readIds.add(id);
    saveReadIds();
    notify('notificaciones');
  }

  function markAllNotifsRead(){
    state.notificaciones.filter(n => n.activa !== false).forEach(n => state.readIds.add(n.id));
    saveReadIds();
    notify('notificaciones');
  }

  window.FB = {
    COL,
    state,
    SEED,
    isReady: () => state.ready,
    isAdmin,
    isToolActive,
    onChange(fn){ state.listeners.add(fn); return () => state.listeners.delete(fn); },

    async login(email, password){
      if(!auth) throw new Error('Firebase no está disponible.');
      const res = await auth.signInWithEmailAndPassword(email.trim(), password);
      return res.user;
    },

    async logout(){
      if(!auth) return;
      await auth.signOut();
    },

    async toggleTool(id, activa, meta = {}){
      if(!db) throw new Error('Sin conexión a Firebase');
      await db.collection(COL.herramientas).doc(id).set({
        id,
        nombre: meta.nombre || id,
        grupo: meta.grupo || '',
        activa: Boolean(activa),
        actualizadoEn: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    },

    async saveItem(collectionKey, id, data){
      if(!db) throw new Error('Sin conexión a Firebase');
      const colName = COL[collectionKey];
      const payload = { ...data, actualizadoEn: firebase.firestore.FieldValue.serverTimestamp() };
      delete payload.id;
      if(id){
        await db.collection(colName).doc(id).set(payload, { merge: true });
        return id;
      }
      const ref = await db.collection(colName).add({
        ...payload,
        creadoEn: firebase.firestore.FieldValue.serverTimestamp()
      });
      return ref.id;
    },

    async deleteItem(collectionKey, id){
      if(!db) throw new Error('Sin conexión a Firebase');
      await db.collection(COL[collectionKey]).doc(id).delete();
    },

    async listUsers(){
      if(!db) return [];
      const snap = await db.collection(COL.usuarios).get();
      const out = [];
      snap.forEach(doc => out.push({ uid: doc.id, ...doc.data() }));
      out.sort((a, b) => (a.nombre || a.correo || '').localeCompare(b.nombre || b.correo || '', 'es'));
      return out;
    },

    async updateUser(uid, patch){
      if(!db) throw new Error('Sin conexión a Firebase');
      await db.collection(COL.usuarios).doc(uid).set(patch, { merge: true });
    },

    async importLocalData(tipo){
      if(!db) throw new Error('Sin conexión a Firebase');
      const batch = db.batch();
      let count = 0;

      if(tipo === 'herramientas' && typeof HERRAMIENTAS !== 'undefined'){
        HERRAMIENTAS.forEach((h, i) => {
          const ref = db.collection(COL.herramientas).doc(h.id);
          batch.set(ref, { id: h.id, nombre: h.nombre, grupo: h.grupo || '', orden: i, activa: true }, { merge: true });
          count++;
        });
      } else if(tipo === 'proyectos'){
        SEED.proyectos.forEach((p, i) => {
          const docId = cleanId((p.codigo || '') + '-' + (p.nombre || '') + '-' + i);
          const ref = db.collection(COL.proyectos).doc(docId);
          batch.set(ref, { ...p }, { merge: true });
          count++;
        });
      } else if(tipo === 'tableros'){
        SEED.tableros.forEach((t, i) => {
          const docId = cleanId((t.proyecto || '') + '-' + (t.nombre || '') + '-' + i);
          const ref = db.collection(COL.tableros).doc(docId);
          batch.set(ref, { ...t }, { merge: true });
          count++;
        });
      } else if(tipo === 'formularios'){
        SEED.formularios.forEach((f, i) => {
          const docId = cleanId((f.proyecto || '') + '-' + (f.formulario || '') + '-' + i);
          const ref = db.collection(COL.formularios).doc(docId);
          batch.set(ref, { ...f }, { merge: true });
          count++;
        });
      }
      if(count > 0) await batch.commit();
      return count;
    },

    unreadNotifs,
    markNotifRead,
    markAllNotifsRead
  };

  window.isHerramientaActiva = isToolActive;
})();
