/* Herramientas M&E · Tema claro / oscuro y botones de la cabecera */
/* ============ Tema claro / oscuro ============ */
const THEME_KEY='depurador-ims-tema';
const mq=matchMedia('(prefers-color-scheme: dark)');
function currentTheme(){ return document.documentElement.dataset.theme||(mq.matches?'dark':'light'); }
function paintThemeBtn(){
  const t=currentTheme(), l=t==='dark'?'Modo claro':'Modo oscuro', ic=t==='dark'?'☀':'☾';
  const moonSvg='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  const sunSvg='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-14.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2m-14.07 5.66-1.41 1.41m14.14-14.14-1.41 1.41"/></svg>';
  document.querySelectorAll('.js-theme-btn').forEach(b=>{
    if(b.classList.contains('side-act-btn')||b.classList.contains('top-icon-btn')){
      b.innerHTML=t==='dark'?sunSvg:moonSvg;
    } else if(b.classList.contains('side-i')){
      b.innerHTML=`<span class="side-th-ic" aria-hidden="true">${t==='dark'?sunSvg:moonSvg}</span><span class="side-t">${l}</span>`;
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
