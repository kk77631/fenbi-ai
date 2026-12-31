// Page-local only. Never overwrite Fenbi's recorded answer times.
const studyQuestionClock=(()=>{
 function create(){
  const totals=new Map();
  let paper,current=null,start=null;
  return function update(path,number,paused,now){
   if(path!==paper){totals.clear();paper=path;current=null;start=null}
   if(start!==null)totals.set(current,(totals.get(current)||0)+Math.max(0,now-start));
   current=path?(paused?current??number:number):null;
   start=current&&!paused?now:null;
   return {number:current,seconds:Math.floor((totals.get(current)||0)/1000),paused};
  };
 }
 function format(seconds){
  return [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
 }
 function index(el){return Number(el?.textContent.match(/\d+/)?.[0])||null}
 function active(doc,height){
  const selected=doc.querySelector('app-answer-card .answer-btn:is(.current,.active,.focus,[aria-current="true"]),.ti-container:is(.current,.active) .title-index');
  const highlighted=index(selected);
  if(highlighted)return highlighted;
  let best=null,dist=Infinity,only=null,count=0;
  for(const title of doc.querySelectorAll('.title-index')){
   const n=index(title);if(!n)continue;
   const card=title.closest('.ti-container,app-question,.question-container')||title.parentElement;
   const rect=card.getBoundingClientRect();
   if(!rect.width||!rect.height)continue;
   count++;only=n;
   if(rect.bottom<=0||rect.top>=height)continue;
   const gap=Math.max(0,rect.top-height*.35,height*.35-rect.bottom);
   if(gap<dist){dist=gap;best=n}
  }
  return best??(count===1?only:null);
 }
 function install(){
  const update=create();
  let badge,interval,frame,observer;
  function sync(){
   const path=location.pathname;
   if(!path.startsWith('/ti/exam/exercise/')){
    update(null,null,false,performance.now());
    clearInterval(interval);interval=null;observer?.disconnect();badge?.remove();return;
   }
   if(!interval){
    interval=setInterval(sync,1000);
    observer=new MutationObserver(records=>{
     if(records.some(r=>r.target!==badge))schedule();
    });
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','aria-current','hidden']});
   }
   const paused=!!document.querySelector('.modal-overlay .modal-stop-bg-image')?.getClientRects().length;
   const state=update(path,paused?null:active(document,innerHeight),paused,performance.now());
   if(!state.number||document.documentElement.classList.contains('fs-exercise')){badge?.remove();return}
   if(!badge){
    badge=document.createElement('fenbi-study-clock');
    badge.setAttribute('role','timer');
   }
   if(!badge.isConnected)document.body.append(badge);
   const label='第 '+state.number+' 题 · '+format(state.seconds)+(paused?' · 暂停':'');
   if(badge.textContent!==label)badge.textContent=label;
   badge.toggleAttribute('data-paused',paused);
  }
  function schedule(){
   if(!frame)frame=requestAnimationFrame(()=>{frame=0;sync()});
  }
  window.addEventListener('popstate',schedule);
  window.navigation?.addEventListener('navigatesuccess',schedule);
  window.addEventListener('scroll',()=>{if(interval)schedule()},{capture:true,passive:true});
  window.addEventListener('pageshow',schedule);
  window.addEventListener('resize',schedule);
  window.addEventListener('pagehide',()=>update(location.pathname,null,true,performance.now()));
  sync();
 }
 return {create,format,active,install};
})();
if(typeof document!=='undefined'&&typeof studyFrameAllowed!=='undefined'&&studyFrameAllowed)studyQuestionClock.install();
