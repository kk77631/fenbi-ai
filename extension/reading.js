const studyReading=(()=>{
 const hideTimerDefault=false;
 const hideTimer=value=>typeof value==='boolean'?value:hideTimerDefault;
 const fonts={'跟随粉笔':'','宋体':"'Times New Roman',SimSun,'宋体',serif",'微软雅黑':"'Microsoft YaHei',sans-serif",'仿宋':"'Times New Roman',FangSong,'仿宋',serif",'楷体':"'Times New Roman',KaiTi,'楷体',serif",'黑体':"SimHei,'黑体',sans-serif",'系统默认':'system-ui,sans-serif'};
 function normalize(value){
  const font=Object.hasOwn(fonts,value?.font)?value.font:'跟随粉笔',size=value?.size;
  return {font,size:Number.isInteger(size)&&size>=14&&size<=28?size:18};
 }
 function apply(el,values){const {font,size}=normalize(values);el.style.setProperty('--fs-family',fonts[font]);el.style.setProperty('--fs-size',size+'px')}
 return {fonts,normalize,apply,hideTimer,async load(){return normalize((await chrome.storage.local.get('studyReading')).studyReading)}};
})();

// Classroom and pre-class exercises share the same embedded question app.
// Allow only a direct child of either official HTTPS parent.
const studyFrameAllowed=window===window.top||
 (window.parent===window.top&&['https://pc.fenbi.com','https://www.fenbi.com'].includes(location.ancestorOrigins?.[0]));
const studyQuestionPath=path=>/^\/ti\/view\/questions\/(?:solution|key\/[\w~-]+)\/?$/.test(path);
if(location.protocol==='https:'&&studyFrameAllowed){
 // Optional practice timer inspired by zyanchan, PR #5. No timing data leaves this page.
 let live=false,clock,hide=studyReading.hideTimer(),reading,active=false;
 function practiceClock(path){
  const elapsed=new Map(),badge=document.createElement('fenbi-question-time');
  badge.setAttribute('role','timer');
  let current=0,last=performance.now(),running=false,frame=0;
  function visibleQuestion(){
   const chosen=document.querySelector('app-answer-card .answer-btn:is(.current,.active,.focus,[aria-current="true"]),.ti-container:is(.current,.active) .title-index');
   const number=node=>Number(node?.textContent.match(/[0-9]+/)?.[0])||0;
   if(number(chosen))return number(chosen);
   let distance=Infinity,question=0;
   for(const title of document.querySelectorAll('.ti-container .title-index')){
    const rect=title.closest('.ti-container').getBoundingClientRect();
    if(!rect.width||rect.bottom<=0||rect.top>=innerHeight)continue;
    const gap=Math.max(0,rect.top-innerHeight/3,innerHeight/3-rect.bottom);
    if(gap<distance){distance=gap;question=number(title)}
    if(!gap)break;
   }
   return question;
  }
  function tick(){
   if(path!==location.pathname){sync();return}
   const now=performance.now();
   if(running)elapsed.set(current,elapsed.get(current)+now-last);
   last=now;
   const paused=document.hidden||!!document.querySelector('.modal-overlay .modal-stop-bg-image')?.getClientRects().length;
   if(!paused)current=visibleQuestion();
   running=!!current&&!paused;
   if(!current||!document.body){badge.remove();return}
   if(!elapsed.has(current))elapsed.set(current,0);
   const seconds=Math.floor(elapsed.get(current)/1000),pad=n=>String(n).padStart(2,'0');
   const label='第 '+current+' 题 · '+pad(Math.floor(seconds/60))+':'+pad(seconds%60)+(paused?' · 暂停':'');
   if(label!==badge.textContent)badge.textContent=label;
   if(!badge.isConnected)document.body.append(badge);
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;tick()})}
  const events=new AbortController(),options={capture:true,passive:true,signal:events.signal};
  for(const event of ['scroll','click','keyup','resize'])window.addEventListener(event,schedule,options);
  document.addEventListener('visibilitychange',tick,options);
  const observer=new MutationObserver(records=>{if(records.some(r=>r.target!==badge))schedule()});
  observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-current','class','hidden']});
  const timer=setInterval(tick,1000);tick();
  return {path,stop(){clearInterval(timer);observer.disconnect();events.abort();cancelAnimationFrame(frame);badge.remove()}};
 }
 function sync(){
  const root=document.documentElement;if(!root)return;
  const exercise=location.pathname.startsWith('/ti/exam/exercise/');
  active=exercise||studyQuestionPath(location.pathname)||location.pathname.startsWith('/ti/exam/solution/');
  root.classList.toggle('fs-exercise',exercise&&hide);
  const path=exercise&&live&&!hide?location.pathname:null;
  if(clock&&clock.path!==path){clock.stop();clock=null}
  if(path&&!clock)clock=practiceClock(path);
  root.toggleAttribute('data-lite-reading',active&&!!reading);
  root.toggleAttribute('data-lite-font',active&&!!studyReading.fonts[reading?.font]);
  if(active&&reading)studyReading.apply(root,reading);
  else for(const name of ['--fs-family','--fs-size'])root.style.removeProperty(name);
 }
 sync();if(!document.documentElement){const init=new MutationObserver(()=>{if(document.documentElement){sync();init.disconnect()}});init.observe(document,{childList:true})}
 window.addEventListener('popstate',sync);window.navigation?.addEventListener('currententrychange',sync);
 const changed=new Set();
 chrome.storage.local.get(['hideTimer','studyReading','liveQuestionTime']).then(p=>{if(!changed.has('liveQuestionTime'))live=p.liveQuestionTime===true;if(!changed.has('hideTimer'))hide=studyReading.hideTimer(p.hideTimer);if(!changed.has('studyReading'))reading=studyReading.normalize(p.studyReading);sync()}).catch(()=>{/* Keep the initial defaults. */});
 chrome.storage.onChanged.addListener((changes,area)=>{
  if(area!=='local'||!('hideTimer' in changes||'studyReading' in changes||'liveQuestionTime' in changes))return;
  for(const key of ['hideTimer','studyReading','liveQuestionTime'])if(changes[key])changed.add(key);
  if(changes.liveQuestionTime)live=changes.liveQuestionTime.newValue===true;
  if(changes.hideTimer)hide=studyReading.hideTimer(changes.hideTimer.newValue);
  if(changes.studyReading)reading=studyReading.normalize(changes.studyReading.newValue);
  sync();
 });
}
