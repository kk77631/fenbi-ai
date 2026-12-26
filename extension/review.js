// Shared by single-question comparisons and whole-paper evidence.
const studyJudgement=(()=>{
 function key(value){
  if(typeof value==='boolean')return value?'A':'B';
  if(typeof value!=='string')return '';
  const token=value.normalize('NFKC').toUpperCase().replace(/[\s\u200b\ufe0e\ufe0f]/g,'').replace(/^(正确答案|你的答案|答案):?/,'');
  if(/^(A|对|正确|TRUE|[√✓✔]|A\(正确\)|A\(对\))$/.test(token))return 'A';
  if(/^(B|错|错误|FALSE|[×✕✖✗✘X]|B\(错误\)|B\(错\))$/.test(token))return 'B';
  return '';
 }
 function read(info,personal=false){
  const cell=info?.querySelector(personal?'.your-answer:not(.error-prone)':'.correct-answer:not(.your-answer,.error-prone)');
  if(!cell)return '';
  const icons=cell.querySelectorAll('svg');
  if(icons.length>1)return '';
  const icon=icons[0];
  const keys=new Set([cell.textContent,cell.getAttribute('aria-label'),icon?.getAttribute('aria-label')].map(key).filter(Boolean));
  // Only Fenbi's known tick and cross templates have a non-text fallback.
  if(icon?.matches('.true-false-icon')){
   const box=icon.getAttribute('viewBox')?.trim().replace(/[\s,]+/g,' ');
   const paths=icon.querySelectorAll('path[d]:not([d=""])').length;
   if(box==='0 0 15 12'&&paths===1)keys.add('A');
   if(box==='0 0 12 12'&&paths===2)keys.add('B');
  }
  return keys.size===1?[...keys][0]:'';
 }
 return {key,read};
})();

// The numerical evidence always comes from Fenbi's current solution page.
// The model only explains and groups the locally identified items.
const studyPaperReview=(()=>{
 const css=new CSSStyleSheet();
 css.replaceSync([
  '.panel>header .weakToggle{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-width:94px;height:30px;padding:3px 11px;color:white;border:1px solid #ffffff70;border-radius:10px;background:linear-gradient(115deg,#087f78,#176e91);font:600 13px/22px "Microsoft YaHei",sans-serif;box-shadow:inset 0 1px #ffffff36,0 2px 5px #125d811a}',
  '.weakToggle:before{content:"✦"}.weakToggle:hover{filter:brightness(1.08)}.weakToggle.wait:before{content:"";display:inline-block;width:12px;height:12px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:reviewSpin .8s linear infinite}@keyframes reviewSpin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.weakToggle.wait:before{animation:none}}',
  '.panel>header .reviewClock{font:12px/18px "Segoe UI","Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums;color:#58717e;min-width:50px;white-space:nowrap}.weakStats{font-variant-numeric:tabular-nums}.weakHead .modelSource{max-width:100%}',
  '.weakBox{container-type:inline-size}.weakBox,.major .weakCard{background:#f1f9f7;border-left:3px solid #149786;border-radius:10px;margin:0 0 16px;padding:12px 16px;color:#273e49;font:14px/1.55 "Microsoft YaHei",sans-serif;overflow-wrap:anywhere}',
  '.weakHead,.weakActions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.weakHead{justify-content:space-between}.weakHead:not(:last-child){margin-bottom:8px}.weakBox small{color:#647781;font-size:12px}.weakActions button{font-size:12px;border-radius:6px;padding:4px 10px;background:white;border:1px solid #dce5e9;color:#43616c}.weakBox .weakWarn{color:#9a4c16}',
  '.weakIntro,.weakCard{line-height:1.8;white-space:pre-line;text-wrap:pretty}.major .weakCard{line-height:1.8;margin-bottom:10px}:is(.weakIntro,.weakCard) p{margin:0;min-width:0;overflow-wrap:anywhere}:is(.weakIntro,.weakCard) p+p{margin-top:7px}:is(.weakIntro,.weakCard) .equation{display:block;overflow-x:auto;max-width:100%;padding:5px 0;font-size:19px}:is(.weakIntro,.weakCard) .inline-math{display:inline-block;vertical-align:middle;max-width:100%;overflow-x:auto;font-size:17px}:is(.weakIntro,.weakCard) math{font-family:Cambria Math,math;width:max-content}.weakCard[hidden]{display:none}',
  '@container (max-width:480px){.major .weakCard,.weakIntro{font-size:13px}.weakBox,.major .weakCard{padding:10px}}'
 ].join('\n'));
 const clip=(s,n)=>{s=String(s||'').replace(/\s+/g,' ').trim();return s.length<=n?s:s.slice(0,n-1)+'…'};
 const clean=(s,n)=>clip(String(s||'').replace(/https?:\/\/\S+|sk-[\w-]{10,}|[\w.+-]+@[\w.-]+\.\w+|\b1[3-9]\d{9}\b/gi,'[已省略]'),n);
 function summarize(view,target,levelOf){
  const rows=view.rows,groups=new Map(),levels=new Map();
  const total=Math.max(rows.length,view.exam.total||0);
  const overview={total,known:0,right:0,wrong:0,blank:0,late:0,levels:[]};
  for(const item of rows){
   const row={...item,level:levelOf(item)};
   if(!['正确','错误','未答'].includes(row.result))continue;
   const topic=clean(view.categories.get(row.c),64)||'全部题目';
   const id=view.categories.get(row.c);
   if(!groups.has(id))groups.set(id,{group:groups.size+1,name:id,topic,count:0,right:0,wrong:0,blank:0,late:0,timed:0,seconds:0,lateRight:0,levels:[],skills:new Map(),questions:[]});
   const g=groups.get(id),limit=target(row),seconds=row.t;
   const late=row.result!=='未答'&&seconds!=null&&seconds>limit;
   const bucket=row.result==='错误'?'wrong':row.result==='未答'?'blank':'right';
   const label=clean(Array.from(row.c.querySelectorAll('.solution-keypoint-item-name')).at(-1)?.textContent,45);
   const skill=label&&label!=='考点'?label:'未标注';
   if(!g.skills.has(skill))g.skills.set(skill,{skill,count:0,wrong:0,blank:0,lateRight:0});
   const stats=g.skills.get(skill);stats.count++;
   if(bucket!=='right')stats[bucket]++;else if(late)stats.lateRight++;
   g.questions.push({row,skill,limit});
   const level=levels.get(row.level)||{level:row.level,count:0,right:0,wrong:0,blank:0};
   levels.set(row.level,level);
   level.count++;level[bucket]++;overview.known++;overview[bucket]++;g.count++;g[bucket]++;
   let band=g.levels.find(b=>b.level===row.level);
   if(!band){band={level:row.level,count:0,right:0,wrong:0,blank:0};g.levels.push(band)}
   band.count++;band[bucket]++;
   if(bucket!=='blank'&&Number.isFinite(seconds)){g.timed++;g.seconds+=seconds}
   if(late){overview.late++;g.late++;if(bucket==='right')g.lateRight++}
  }
  overview.levels=[...levels.values()];
  overview.consolidate=overview.right===total&&total>0&&overview.late===0;
  const allTopics=[...groups.values()];
  const topics=allTopics.map(({group,topic,count,right,wrong,blank,late,timed,seconds,lateRight,levels})=>
   ({group,topic,count,right,wrong,blank,late,timed,seconds,lateRight,levels}));
  topics.forEach((t,i)=>{t.skills=[...allTopics[i].skills.values()]});
  const summary={overview,topics};
  return {overview,allTopics,summary};
 }
 // Read only question text and answer markers, never the whole solution card.
 function evidence(data,groupFor,materialNodes){
  const materials=new Map();
  const text=el=>{
   if(!el)return '';
   if(el.matches('img,svg,canvas'))return '[图片省略]';
   const copy=el.cloneNode(true);
   for(const node of copy.querySelectorAll('script,style,textarea,input,button,iframe,app-solution-note,app-discussion-preview,[class*="comment"],[class*="discussion"],fenbi-study-note,fenbi-study-panel'))node.remove();
   for(const img of copy.querySelectorAll('img,svg,canvas'))img.replaceWith('[图片省略]');
   for(const br of copy.querySelectorAll('br'))br.replaceWith(' ');
   return clean(copy.textContent,Infinity);
  };
  const letters=el=>{
   const a=text(el).toUpperCase().replace(/^(正确答案|你的答案)|[\s、,，:：]/g,'');
   return /^(?:[A-Z]{1,26}|正确|错误|√|×)$/.test(a)?a:'';
  };
  function question({row,skill,limit}){
   const {c,n,result,rate,level,t}=row,info=c.querySelector('app-solution-overall');
   const stem=text(c.querySelector('.question-choice-container > app-format-html'));
   const choices=[...c.querySelectorAll('.question-choice-container :is(.choice-radio,.choice-checkbox)')];
   let marked='';
   const options=choices.map((el,i)=>{
    const marker=el.querySelector('.input-radio,.input-checkbox'),letter=String.fromCharCode(65+i);
    if(marker?.matches('.correct,.wrong,.selected,.checked'))marked+=letter;
    const value=marker?.matches('.true')?'正确':marker?.matches('.false')?'错误':text(el.querySelector('.input-text,app-format-html'))||(el.querySelector('img,svg,canvas')?'[图片省略]':'');
    return value?letter+' '+value:'';
   });
   if(!stem||options.length<2||options.includes(''))throw Error(`第 ${n} 题的题干或选项不完整，请加载后重试。`);
   const judge=options.length===2&&options[0]==='A 正确'&&options[1]==='B 错误';
   const answer=judge?studyJudgement.read(info):letters(info?.querySelector('.correct-answer'));
   const personal=judge?studyJudgement.read(info,true):letters(info?.querySelector('.your-answer:not(.error-prone)'));
   const picked=result==='未答'?'':personal||marked||(result==='正确'?answer:'');
   const q={n,stem,options,answer,picked,result,rate,seconds:result==='未答'?null:t,limit,level,skill};
   const group=groupFor(c);
   if(group){
    if(!materials.has(group)){
     const parts=materialNodes(group).map(text).filter(Boolean);
     if(!parts.length)throw Error(`第 ${n} 题的材料尚未加载，请展开后重试。`);
     materials.set(group,{number:materials.size+1,parts});
    }
    q.material=materials.get(group).number;
   }
   return q;
  }
  const topics=data.summary.topics.map((topic,i)=>({...topic,questions:data.allTopics[i].questions.map(question)}));
  const overview={...data.overview};
  if(materials.size)overview.materials=[...materials.values()].map(item=>item.parts);
  return {overview,topics};
 }
 function validate(reply,data,history=false){
  if(reply?.error)throw studyTokens.error(reply.error,reply.usage);
  const lesson=reply?.lesson,plan=new Map();
  const line=(value,n)=>typeof value==='string'?clip(value,n):'';
  const prose=(value,n)=>typeof value==='string'?value.trim().slice(0,n).replace(/\r\n?/g,'\n'):'';
  const idea=prose(lesson?.idea,800);
  if(Array.isArray(lesson?.plan))for(const entry of lesson.plan){
   const group=Number(entry?.group);
   // Older records only stored the module number. New records also retain the label.
   const module=history&&entry?.topic?data.allTopics.find(t=>t.topic===entry.topic):data.allTopics[group-1];
   const text=prose(entry?.text,480);
   if(!Number.isInteger(group)||!module||!text||plan.has(module.name))continue;
   plan.set(module.name,text);
  }
  if(!idea||!plan.size)throw studyTokens.error('复盘内容不完整，请重试或切换模型。',reply?.usage);
  return {idea,plan,model:line(reply.model,80),usage:reply.usage};
 }
 function create({view,header,add,button,modelBadge,mathText,statsControls,loadMath,active,target,profile,send,session,paperTitle,cacheDigest,cacheIdentity,question,groupFor,materialNodes,level}){
  view.shadow.adoptedStyleSheets=[...view.shadow.adoptedStyleSheets,css];
  let opened=false,slot,data,job,result,notice='';
  let checking=false,saving=false,checked=false,cached=false,version='',epoch=0;
  // Only the digest crosses the local cache boundary. Model evidence stays separate.
  function identity(summary){
   return JSON.stringify([summary,view.rows.map(r=>{
    const answer=r.c.querySelector('app-solution-overall');
    const choices=Array.from(r.c.querySelectorAll('.question-choice-container :is(.input-radio,.input-checkbox)'),
     el=>el.matches('.correct,.wrong,.selected,.checked')?1:0);
    const judge=choices.length===2;
    return [r.n,question(r.c),view.categories.get(r.c),r.result,r.t,target(r),r.rate,level(r),r.topic,
     judge?studyJudgement.read(answer):answer?.querySelector('.correct-answer')?.textContent.trim(),
     judge?studyJudgement.read(answer,true):answer?.querySelector('.your-answer:not(.error-prone)')?.textContent.trim(),choices];
   })]);
  }
  // Keep the exact request signature, plus a separate check for the same attempt
  // after site-wide rates or temporary image URLs have changed.
  async function attemptKey(signature){
   const [,rows]=JSON.parse(signature);
   const attempt=[];
   for(const [number,content,category,result,time,limit,rate,difficulty,...answers] of rows){
    const hasImages=JSON.parse(content).some(part=>part.length>1);
    attempt.push([number,hasImages?await cacheIdentity(content):content,category,result,time,limit,...answers]);
   }
   return cacheDigest(JSON.stringify(attempt));
  }
  function resetCache(removed){
   epoch++;checking=saving=checked=false;
   if(removed){result=null;notice=version='';cached=false}
   if(!toggle.hidden)view.refreshReview();else syncHeader();
  }
  async function restore(){
   const s=session(),stamp=epoch;
   const valid=()=>active()&&stamp===epoch&&s===session();
   checking=true;syncHeader();
   try{
    await s.ready;
    if(!valid()||s.disabled)return;
    if(!s.hasReview){version='';return}
    const saved=await studyCache.send('cacheReviewRead',{path:view.path});
    if(!valid()||saved.disabled)return;
    if(!saved.record){version='';return}
    version=saved.version;
    const record=saved.record;
    if(record.format!==1)throw Error();
    const signature=data.signature,exact=record.key===await cacheDigest(signature);
    const matching=exact||!!record.attempt&&record.attempt===await attemptKey(signature);
    if(!valid())return;
    const parsed=validate(record,data,!matching);
    if(!/^\d+(\.\d+)?$/.test(record.elapsed))throw Error('复盘耗时无效');
    await prepareMath(parsed);
    if(!valid())return;
    result={...parsed,elapsed:record.elapsed,history:!matching,folded:!matching};
    cached=opened=true;notice='';
    view.refreshReview();
   }catch{
    if(valid()){opened=true;notice='复盘缓存读取失败，请刷新页面重试。';view.refreshReview()}
   }finally{
    if(stamp===epoch){checking=false;checked=valid();repaint()}
   }
  }
  async function save(s,stamp){
   cached=false;
   if(!s||s.disabled||stamp!==epoch||s!==session())return;
   saving=true;
   const valid=()=>active()&&stamp===epoch&&s===session();
   try{
    if(s.indexFailed)throw Error('缓存索引读取失败，请刷新页面。');
    const {idea,model,usage,elapsed}=result;
    const plan=data.allTopics.filter(t=>result.plan.has(t.name)).map(t=>({group:t.group,topic:t.topic,text:result.plan.get(t.name)}));
    const signature=data.signature;
    const [key,attempt]=await Promise.all([cacheDigest(signature),attemptKey(signature)]);
    const record={format:1,model,usage,elapsed,lesson:{idea,plan},key,attempt};
    if(!valid())return;
    const saved=await studyCache.send('cacheReviewWrite',{path:view.path,title:paperTitle(),record,ifVersion:version});
    if(!valid()||saved.disabled)return;
    if(!saved.ok||!saved.version)throw Error('请运行安装脚本更新本机助手。');
    version=saved.version;s.hasReview=cached=true;view.cachePanel?.schedule();
   }catch(e){if(valid())notice='复盘未缓存 · '+clip(e.message,140)}
   finally{if(stamp===epoch){saving=false;repaint()}}
  }
  async function remove(){
   if(!cached||saving||job||!active()||!confirm('只清除本卷 AI 复盘缓存？单题分析和笔记会保留。'))return;
   const stamp=epoch,s=session();saving=true;repaint();
   try{
    const response=await studyCache.send('cacheReviewRemove',{path:view.path,ifVersion:version});
    if(!response.ok)throw Error('请刷新页面重试。');
    if(active()&&s===session()&&stamp===epoch){s.hasReview=false;resetCache(true)}
   }catch(e){if(stamp===epoch)notice='未能清除复盘 · '+clip(e.message,140)}
   finally{if(stamp===epoch){saving=false;repaint()}}
  }
  async function prepareMath(parsed){
   if([parsed.idea,...parsed.plan.values()].some(text=>/\$|\\[\[(]/.test(text)))await loadMath();
  }
  const hint='将全卷题目文字和作答情况发给 AI，可能收费。';
  const toggle=button(header,'AI 复盘',()=>{
   if(job){job.controller.abort();syncHeader();return}
   opened=true;view.refreshReview();
   const area=view.details.querySelector('.review');if(area)area.scrollTop=0;
   if(slot&&data.overview.known===data.overview.total&&data.allTopics.length)run();
  },'weakToggle');
  const clock=add(header,'time','','reviewClock');
  clock.hidden=toggle.hidden=true;
  function tick(){
   if(job&&!clock.hidden){
    clock.textContent=((performance.now()-job.start)/1000).toFixed(1)+' 秒';
   }
  }
  function syncHeader(){
   toggle.setAttribute('aria-busy',String(!!job));
   toggle.disabled=job?job.controller.signal.aborted||saving:checking||saving||!profile();
   toggle.classList.toggle('wait',!!job);
   toggle.textContent=job?'停止':result?'重新复盘':'AI 复盘';
   clock.hidden=toggle.hidden||!job;
   if(job)tick();else clock.textContent='';
   toggle.title=job?'停止本次复盘，已发送的请求仍可能收费。':hint;
  }
  function stopJob(){
   if(!job)return;
   clearInterval(job.timer);job.controller.abort();job=null;
  }
  function discard(){
   stopJob();epoch++;checking=saving=checked=cached=false;version='';result=null;notice='';
  }
  function mount(parent){
   sections.clear();slot=view.statsGroup=null;syncHeader();
   // Local charts need no model evidence or question signatures without a saved review.
   if(!opened&&!job&&!result&&!session()?.hasReview){
    data=null;
    if(!checked&&!checking&&!session()?.entriesReady){
     const s=session();checking=true;syncHeader();
     s.ready.then(()=>{
      if(!active()||s!==session())return;
      checking=false;
      if(s.hasReview)view.refreshReview();else syncHeader();
     });
    }
    return;
   }
   const next=summarize(view,target,level);
   const complete=next.overview.known===next.overview.total&&next.allTopics.length;
   next.signature=complete?identity(next.summary):JSON.stringify(next.summary);
   if(data&&next.signature!==data.signature){
    const had=job||result;discard();
    if(had)notice='试卷数据已变化，已更新统计。请按新数据重新生成建议。';
   }
   data=next;
   if(complete&&session()?.hasReview&&!checked&&!checking&&!job&&!result)restore();
   if(!opened){syncHeader();return}
   slot=add(parent,'section','','weakBox');
   slot.setAttribute('aria-label','本卷复盘');
   repaint();
  }
  function paragraphs(parent,text){
   for(const part of text.split(/\n\s*\n/))if(part.trim())mathText(parent,part.trim());
  }
  const sections=new Map();
  function renderModule(el,name){
   el.replaceChildren();el.hidden=!opened||!!job||!result||result.folded;
   if(el.hidden)return;
   const item=result.plan.get(name);
   if(item)paragraphs(el,item);
   else add(el,'small','模型未返回此模块的分析。');
  }
  function mountModule(parent,name){
   if(!opened)return;
   const el=add(parent,'div','','weakCard');sections.set(name,el);renderModule(el,name);
  }
  function repaint(){
   syncHeader();if(!slot||!data)return;
   for(const [name,el] of sections)renderModule(el,name);
   const {overview:o}=data;
   view.statsGroup=null;slot.replaceChildren();
   slot.hidden=!!job;
   if(job)return;
   if(!o.known||o.known<o.total){
    const msg=!o.known?'没有个人作答记录，暂不能复盘。':
     '还有 '+(o.total-o.known)+' 题未读取或结果未知。请先加载完整试卷，避免按部分题目分析。';
    add(slot,'small',msg,'weakInfo');
    return;
   }
   if(!result&&!notice){slot.hidden=true;return}
   if(result){
    const head=add(slot,'div','','weakHead');
    modelBadge(head,result.model,'复盘模型');
    const actions=add(head,'div','','weakActions');
    const stats=add(actions,'small','','weakStats');
    stats.classList.toggle('weakCached',cached);
    const prefix=(cached?'已缓存 · ':'')+'耗时 '+result.elapsed+' 秒';
    studyTokens.show(stats,prefix,result.usage);
    view.statsGroup=statsControls(actions,stats);
    const fold=button(actions,result.folded?(result.history?'查看上次复盘':'展开复盘'):'收起复盘',()=>{
     result.folded=!result.folded;repaint();
    },'subtle');
    fold.setAttribute('aria-expanded',String(!result.folded));
    if(cached)button(actions,'清除复盘缓存',remove,'subtle').disabled=saving;
   }
   if(notice)add(slot,'small',notice,'weakInfo weakWarn').setAttribute('role','alert');
   if(result&&!result.folded)paragraphs(add(slot,'div','','weakIntro'),result.idea);
  }
  async function run(){
   if(checking||saving||job||!active()||!profile()||!data.allTopics.length||data.overview.known!==data.overview.total)return;
   const {id,name}=profile();
   const s=session(),stamp=epoch;
   const controller=new AbortController(),start=performance.now();
   const request=job={controller,start,timer:setInterval(tick,250)};
   notice='';repaint();
   const valid=()=>job===request&&active()&&!controller.signal.aborted;
   try{
    const check=await chrome.runtime.sendMessage({action:'batchModel',profile:id});
    if(!valid())return;
    if(!check?.ready)throw Error(check?.error||'当前模型未配置完整，请先检查接口和密钥。');
    if(s!==session()||stamp!==epoch||data.signature!==identity(summarize(view,target,level).summary))throw Error('试卷已变化，请重新确认。');
    const payload=evidence(data,groupFor,materialNodes);
    if(JSON.stringify(payload).length>200000)throw Error('全卷文字超过复盘长度上限，未发送。');
    const reply=await send(id,payload,controller.signal);
    if(!valid())return;
    const parsed=validate(reply,data);
    await prepareMath(parsed);
    if(!valid())return;
    if(data.signature!==identity(summarize(view,target,level).summary)){notice='试卷已变化，请重新确认。';view.refreshReview();return}
    result={...parsed,folded:false,model:parsed.model||check.model||name,elapsed:((performance.now()-start)/1000).toFixed(1)};
    await save(s,stamp);
   }catch(error){
    if(job===request&&active()){
     const reason=controller.signal.aborted?'已停止，已发出的请求仍可能收费。':studyCache.expired(error)?studyCache.refreshMessage:clip(error.message,190)||'复盘失败，请重试。';
     notice=reason;
    }
   }finally{clearInterval(request.timer);if(job===request){job=null;repaint()}}
  }
  return {mount,mountModule,repaint,resetCache,setVisible(open){toggle.hidden=!open;syncHeader();if(!open){slot=view.statsGroup=null;sections.clear()}},dispose(){discard();slot=data=null}};
 }
 return {create};
})();
