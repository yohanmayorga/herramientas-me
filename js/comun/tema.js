/* Herramientas M&E · Tema claro / oscuro y botones de la cabecera */
/* ============ Tema claro / oscuro ============ */
const THEME_KEY='depurador-ims-tema';
const mq=matchMedia('(prefers-color-scheme: dark)');
function currentTheme(){ return document.documentElement.dataset.theme||(mq.matches?'dark':'light'); }
function paintThemeBtn(){
  const t=currentTheme(), l=t==='dark'?'Modo claro':'Modo oscuro', ic=t==='dark'?'☀':'☾';
  document.querySelectorAll('.js-theme-btn').forEach(b=>{
    if(b.classList.contains('side-i')){
      b.innerHTML=`<span class="side-th-ic" aria-hidden="true">${ic}</span><span class="side-t">${l}</span>`;
    } else {
      b.innerHTML=`<span aria-hidden="true">${ic}</span><span class="blabel">${l}</span>`;
    }
    b.title=l;
    b.dataset.tip=l;
    b.setAttribute('aria-label',l);
    b.setAttribute('aria-pressed',String(t==='dark'));
  });
}
function toggleTheme(){
  const t=currentTheme()==='dark'?'light':'dark';
  document.documentElement.dataset.theme=t;
  try{ localStorage.setItem(THEME_KEY,t); }catch(e){}
  paintThemeBtn();
}
(()=>{ let t=null; try{ t=localStorage.getItem(THEME_KEY); }catch(e){} document.documentElement.dataset.theme=(t==='dark')?'dark':'light'; paintThemeBtn(); })(); // por defecto, modo claro
mq.addEventListener('change',paintThemeBtn);
document.addEventListener('click',e=>{ if(e.target.closest('.js-theme-btn')) toggleTheme(); });
