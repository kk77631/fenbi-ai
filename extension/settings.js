(async()=>{
'use strict';
const $=s=>document.querySelector(s);
$('#version').textContent='v'+chrome.runtime.getManifest().version;
function setupPaging(){
 const input=$('#pageSize'),status=$('#pageStatus'),summary=$('#pageValue');
 function show(){
  const n=Number(localStorage.getItem('notePageSize'));
  input.value=Number.isInteger(n)&&n>=1&&n<=200?n:10;
  summary.textContent=`每页 ${input.value} 张`;
  input.removeAttribute('aria-invalid');status.textContent='';
 }
 function save(){
  if(!input.checkValidity()){
   input.setAttribute('aria-invalid','true');status.className='bad';
   status.textContent='请输入 1 到 200 之间的整数，当前修改未保存。';return false;
  }
  try{localStorage.setItem('notePageSize',String(input.valueAsNumber))}
  catch{status.className='bad';status.textContent='保存失败，请重试。';return false}
  show();status.className='';status.textContent='已保存';return true;
 }
 show();input.onchange=save;
 input.oninput=()=>{status.textContent='';input.removeAttribute('aria-invalid')};
 $('#paging').onsubmit=e=>{e.preventDefault();save()};
 $('#paging a').onclick=e=>{if(!save()){e.preventDefault();input.focus()}};
 window.addEventListener('storage',e=>{if(e.key==='notePageSize'&&document.activeElement!==input)show()});
 window.addEventListener('pageshow',e=>{if(e.persisted)show()});
}
setupPaging();
async function setupCache(){
 const section=$('#cache'),field=$('#cacheEnabled'),out=$('#cacheStatus');
 const refresh=$('#refreshCache'),clear=$('#clearCache');
 let busy=false,total=0;
 function summary(){
  $('#cacheValue').textContent=field.checked?'自动保存':'已关闭';
 }
 function message(text,error=false){out.textContent=text;out.className=error?'bad':''}
 async function update(clearAll=false){
  if(busy)return;
  if(clearAll&&!confirm('清空全部试卷的分析、追问、演示和复盘缓存？笔记和接口设置会保留。'))return;
  busy=clear.disabled=refresh.disabled=true;message('正在读取…');
  try{
   if(clearAll)await studyCache.send('cacheClear');
   const data=await studyCache.send('cacheInfo');total=data.total;
   $('#cacheCount').textContent='试卷与练习 · '+total+' 套';
   $('#pluginFolder').textContent=data.folder;$('#cacheFolder').textContent=data.cache;
   $('#pluginBytes').textContent=studyCache.size(data.installed)+'（扩展和本机助手）';
   $('#cacheBytes').textContent=studyCache.size(data.bytes);
   summary();message(clearAll?'已清空，当前页面的分析保留到刷新。':'');
  }catch(e){message(e.message,true)}
  finally{busy=refresh.disabled=false;clear.disabled=!total}
 }
 refresh.onclick=()=>update();clear.onclick=()=>update(true);
 section.ontoggle=()=>{if(section.open)update()};
 window.addEventListener('focus',()=>{if(section.open)update()});
 if(location.hash==='#cache'){section.open=true;section.scrollIntoView({block:'start'})}
 try{field.checked=(await chrome.storage.local.get('analysisCache')).analysisCache!==false;field.disabled=false;summary()}
 catch{message('读取缓存开关失败，请刷新。',true)}
 field.onchange=async()=>{
  field.disabled=true;
  try{await chrome.storage.local.set({analysisCache:field.checked});summary();message(field.checked?'已开启自动缓存。':'已暂停自动保存和恢复，已有缓存仍可管理。')}
  catch{field.checked=!field.checked;message('保存开关失败，请重试。',true)}
  finally{field.disabled=false}
 };
 chrome.storage.onChanged.addListener((changes,area)=>{
  if(area==='local'&&changes.analysisCache){field.checked=changes.analysisCache.newValue!==false;summary()}
 });
}
setupCache();
async function setupPage(){
 const optIn=['liveQuestionTime','reviewTimeDetails','moduleOnly'];
 const keys=['hideTimer','sourceAtTop','hideAnswerCard','foldSolution','autoOpenAI',...optIn],out=$('#sourceStatus');
 let prefs;
 try{prefs=await chrome.storage.local.get(keys)}catch{out.textContent='读取页面设置失败，请刷新后重试。';return}
 function syncClock(){
  const clock=$('#liveQuestionTime'),hidden=$('#hideTimer').checked;
  clock.disabled=hidden;clock.parentElement.lastChild.textContent=hidden?'显示单题实时计时（请先关闭隐藏用时）':'显示单题实时计时';
 }
 for(const key of keys){
  const field=$('#'+key);field.checked=key==='hideTimer'?studyReading.hideTimer(prefs[key]):optIn.includes(key)?prefs[key]===true:prefs[key]!==false;field.disabled=false;
  field.onchange=async()=>{
   field.disabled=true;out.textContent='';
   try{await chrome.storage.local.set({[key]:field.checked})}
   catch{field.checked=!field.checked;out.textContent='保存失败，请重试。'}
   finally{field.disabled=false;if(key==='hideTimer'||key==='liveQuestionTime')syncClock()}
  };
 }
 syncClock();
}
setupPage();
async function setupReading(){
 const font=$('#font'),size=$('#size'),reset=$('#resetReading'),status=$('#readingStatus');
 for(const name of Object.keys(studyReading.fonts))font.add(new Option(name,name));
 for(let n=14;n<=28;n++)size.add(new Option(n+' px',String(n)));
 function show(value){
  font.value=value.font;size.value=String(value.size);
  $('#readingValue').textContent=value.font+' · '+value.size+' px';studyReading.apply($('#sample'),value);
 }
 try{show(await studyReading.load());font.disabled=size.disabled=reset.disabled=false}
 catch{status.className='bad';status.textContent='读取排版设置失败，请重新加载插件。';return}
 async function save(value){
  show(value);
  try{await chrome.storage.local.set({studyReading:value});status.className='';status.textContent='已保存，题干、选项和材料同步更新'}
  catch{status.className='bad';status.textContent='保存失败，请重试。'}
 }
 font.onchange=size.onchange=()=>save({font:font.value,size:Number(size.value)});
 reset.onclick=()=>save(studyReading.normalize());
}
setupReading();
function setupPrompts(){
 const {items,names,key,books,normalize,current,presets,unique,edit,write}=studyPrompts;
 const section=$('#prompts'),find=s=>section.querySelector(s);
 const picker=find('select'),title=find('.versionTitle'),input=find('textarea'),status=find('output');
 const create=find('.newVersion'),remove=find('.deleteVersion'),cancel=find('.cancelVersion'),reset=find('.defaultVersion'),submit=find('.save');
 let active='single',saving=false,ready=false;
 const tabs=new Map(),saved={},draft={};
 const dirty=n=>ready&&(draft[n].create||draft[n].title!==saved[n].active||draft[n].text.trim()!==current(n,saved[n]).text);
 const custom=n=>saved[n].custom.some(v=>v.title===saved[n].active);
 function resetDraft(n){draft[n]={...current(n,saved[n])}}
 function update(message,error=false){
  const busy=!ready||saving,changed=dirty(active),adding=draft[active]?.create;
  title.disabled=input.disabled=busy;submit.disabled=busy||!changed;
  create.disabled=picker.disabled=busy||changed;
  remove.hidden=!ready||adding||!custom(active);remove.disabled=busy||changed;
  cancel.hidden=!changed;cancel.disabled=busy;
  reset.hidden=changed;reset.disabled=busy||saved[active].active==='默认';
  status.className=error?'bad':'';status.textContent=message??(changed?(adding?'另存为新版本':'尚未保存'):'');
  for(const [name,b] of tabs){b.disabled=saving;b.textContent=items[name][0]+(dirty(name)?' ·':'');b.setAttribute('aria-pressed',String(name===active))}
 }
 function select(name,message,error=false){
  active=name;picker.replaceChildren();
  if(ready){
   const book=saved[name];
   for(const v of [...presets(name),...book.custom])picker.add(new Option(v.title,v.title));
   picker.value=book.active;
   title.value=draft[name].title;input.value=draft[name].text;
  }
  input.setAttribute('aria-label',items[name][0]+'提示词');update(ready?message:'读取中…',error);
 }
 for(const name of names){
  const tab=document.createElement('button');tab.onclick=()=>select(name);
  find('.modes').append(tab);tabs.set(name,tab);
 }
 picker.onchange=()=>commit(()=>({...saved[active],active:picker.value}),'已切换');
 create.onclick=()=>{
  draft[active]={create:true,title:'',text:input.value};select(active);title.focus();
 };
 remove.onclick=()=>{
  const book=saved[active];
  if(confirm(`删除「${book.active}」并切回默认？`))commit(()=>({active:'默认',custom:book.custom.filter(v=>v.title!==book.active)}),'已删除');
 };
 title.oninput=input.oninput=()=>{
  const d=draft[active];d.title=title.value;d.text=input.value;
  if(!d.create&&!custom(active)&&dirty(active)){
   d.create=true;
   if(d.title===saved[active].active)title.value=d.title=unique(saved[active]);
  }
  update();
 };
 cancel.onclick=()=>{resetDraft(active);select(active)};
 reset.onclick=()=>commit(()=>({...saved[active],active:'默认'}),'已恢复默认');
 submit.onclick=()=>commit(()=>{
  if(!input.value.trim())throw Error('请填写提示词。');
  return edit(active,saved[active],title.value,input.value,draft[active].create);
 },'已保存');
 async function commit(make,message){
  if(!ready||saving)return;
  saving=true;update('保存中…');let error=false;
  try{saved[active]=await write(active,make());resetDraft(active)}
  catch(e){message=e.message||'保存失败';error=true}
  finally{saving=false;select(active,message,error)}
 }
 chrome.storage.onChanged.addListener((changes,area)=>{
  if(area!=='local'||!ready)return;
  for(const n of names){
   const change=changes[key(n)];if(!change||saving&&n===active)continue;
   const keep=dirty(n);saved[n]=normalize(n,change.newValue);
   if(!keep)resetDraft(n);
   else if(draft[n].title!==saved[n].active)draft[n].create=true;
   if(n===active)select(n,keep?'已保留草稿':undefined);
  }
 });
 window.addEventListener('beforeunload',e=>{
  if(saving||names.some(dirty)){e.preventDefault();e.returnValue=true}
 });
 select(active);
 books(names).then(all=>{
  Object.assign(saved,all);for(const n of names)resetDraft(n);ready=true;select(active);
 }).catch(()=>update('读取失败，请刷新后重试。',true));
}
setupPrompts();
async function setupModels(){
 if(location.hash==='#models'){
  const section=$('#models').closest('details');section.open=true;section.scrollIntoView({block:'start'});
 }
 const form=$('#modelForm'),out=$('#modelStatus'),list=$('#profiles'),name=$('#profileName'),secret=$('#secret');
 const web=$('#webSearch'),url=$('#endpoint'),format=$('#format'),model=$('#model'),params=$('#params');
 let profiles,selected,openedName,busy=false,locked=true,ready=false,dirty=false;
 const conflict='此接口已在其他页面更名或删除，请复制需要保留的修改后刷新。';
 const outdated=()=>selected&&profiles.list.find(p=>p.id===selected)?.name!==openedName;
 async function latestProfiles(){
  profiles=await studyProfiles.load();
  if(outdated()){tabs();throw Error(conflict)}
 }
 function message(text,bad=false){out.className=bad?'bad':'';out.textContent=text}
 const test=$('#testProfile'),result=$('#testStatus');
 function lock(value){
  locked=value;secret.value='';secret.required=!locked;secret.disabled=busy||locked;
  secret.placeholder=locked?'已加密保存，清除配置后可重新填写':'请填写密钥';
  $('#keyState').textContent=locked?'已锁定':'';
 }
 function searchType(){
  return /^deepseek-(?:v[\d.]+-)?flash/i.test(model.value.trim())?'deepseek_web_search':'web_search';
 }
 let autoTool=false;
 function showParams(data){
  web.checked=!!data.tools?.length;
  const tool=data.tools?.[0];
  autoTool=tool?.type===searchType()&&Object.keys(tool).length===1;
  params.value=Object.keys(data).length?JSON.stringify(data,null,2):'';
  params.rows=Math.max(4,Math.min(10,params.value.split('\n').length));
 }
 function parameters(){
  let data;try{data=JSON.parse(params.value.trim()||'{}')}catch{throw Error('JSON 格式有误，请检查双引号、逗号和括号。')}
  if(!data||Array.isArray(data)||typeof data!=='object')throw Error('参数需要写成 JSON 对象。');
  const reserved=/^(model|messages|input|instructions|tool_choice|stream|stream_options|response_format|store|background|api[_-]?key|authorization|headers|__proto__|constructor|prototype)$/i;
  for(const k of Object.keys(data))if(reserved.test(k)||!k.trim())throw Error(`参数 ${k} 由插件管理，请从 JSON 中移除。`);
  if(Object.keys(data).some(k=>/^tools$/i.test(k)&&k!=='tools'))throw Error('请用小写 tools。');
  if('tools' in data){
   if(!Array.isArray(data.tools)||data.tools.length>1||data.tools.length===1&&!['web_search','web_search_preview','deepseek_web_search'].includes(data.tools[0]?.type))
    throw Error('tools 只支持一种联网搜索工具。可删除此项后勾选「联网搜索」自动填写。');
   if(!data.tools.length)delete data.tools;
  }
  if('text' in data&&(!data.text||typeof data.text!=='object'||Array.isArray(data.text)||'format' in data.text))throw Error('text 须为对象，text.format 由插件管理。');
  return data;
 }
 function request(extra=parameters()){
  let u;try{u=new URL(url.value)}catch{throw Error('请填写有效的 API 地址。')}
  if(u.username||u.password||u.hash||!['https:','http:'].includes(u.protocol))throw Error('请使用 HTTP 或 HTTPS 地址，地址中不能包含账户信息或片段。');
  if([...u.searchParams.keys()].some(k=>/^(key|api[_-]?key|access_token|token|authorization)$/i.test(k)))throw Error('请将密钥放在 API Key 输入框中。');
  const path=u.pathname.replace(/\/+$/,''),base=/\/v1$/i.test(path)||(!path&&u.hostname==='api.deepseek.com');
  const tool=extra.tools?.[0].type,needsResponses=!!tool&&tool!=='deepseek_web_search';
  const resp=format.value==='responses'||format.value==='auto'&&(/\/responses$/i.test(path)||base&&needsResponses);
  if(needsResponses&&u.hostname==='api.deepseek.com'&&searchType()==='deepseek_web_search')
   throw Error('DeepSeek Flash 请用 deepseek_web_search。');
  if(needsResponses&&!resp)throw Error('此搜索工具需要 Responses 格式及对应的请求地址。');
  if(base)u.pathname=path+(resp?'/responses':'/chat/completions');
  const data={model:model.value.trim()||'〈模型 ID〉',store:false,...extra};
  const prompt='〈插件按题型生成的提示词〉',input='〈本题内容及可用的粉笔参考〉';
  if(resp){data.instructions=prompt;data.input=input;if(!tool)data.text={...data.text,format:{type:'json_object'}}}
  else{data.messages=[{role:'system',content:prompt},{role:'user',content:input}];if(!tool)data.response_format={type:'json_object'}}
  return {extra,preview:`POST ${u.href}\nContent-Type: application/json\nAuthorization: Bearer ••••••••\n\n${JSON.stringify(data,null,2)}`};
 }
 function preview(target){
  $('#httpWarning').hidden=!/^http:/i.test(url.value.trim());
  const hint=$('#paramHint');hint.className='';
  let extra;
  try{
   extra=parameters();
   if(target===web){
    if(web.checked)extra.tools=[{type:searchType()}];else delete extra.tools;
    showParams(extra);
   }else{
    if(target===params)autoTool=false;
    if(target===model&&autoTool&&extra.tools&&extra.tools[0].type!==searchType()){
     extra.tools[0].type=searchType();showParams(extra);
    }
    web.checked=!!extra.tools;
   }
   $('#requestPreview').textContent=request(extra).preview;hint.textContent='';
  }catch(e){
   if(target===web&&!extra)web.checked=!web.checked;
   $('#requestPreview').textContent='请先修正配置。';hint.className='bad';hint.textContent=e.message;
  }
 }
 function tabs(){
  const open=!form.hidden;list.replaceChildren();
  const entries=selected?[...profiles.list]:[...profiles.list,{id:'',name:'新接口'}];
  if(selected&&!entries.some(p=>p.id===selected))entries.push({id:selected,name:'已删除的接口'});
  for(const entry of entries){
   const row=document.createElement('div'),tab=document.createElement('button'),label=document.createElement('b');
   const active=entry.id===profiles.active,chosen=entry.id===selected;
   row.className='provider'+(active?' active':'');tab.type='button';tab.className='providerTitle';label.textContent=entry.name;tab.append(label);
   if(active){const tag=document.createElement('span');tag.textContent='使用中';tab.append(tag);$('#activeName').textContent=entry.name}
   tab.setAttribute('aria-expanded',String(chosen&&open));tab.onclick=()=>{
    if(busy)return;
    if(chosen&&ready){form.hidden=!form.hidden;tab.setAttribute('aria-expanded',String(!form.hidden));return}
    if(!dirty||confirm('放弃尚未保存的配置修改？'))run(()=>show(entry.id));
   };
   row.append(tab);list.append(row);if(chosen)row.append(form);
  }
  $('#activate').hidden=!selected||selected===profiles.active||!locked||dirty||outdated();
  $('#erase').hidden=!selected||outdated();$('#removeProfile').hidden=!selected||selected==='default'||outdated();
 }
 async function run(task){
  if(busy)return;busy=true;$('#addProfile').disabled=true;
  for(const field of form.elements)field.disabled=true;
  try{await task()}catch(e){message(e.message,true)}finally{
   busy=false;$('#addProfile').disabled=!profiles;
   for(const field of form.elements)field.disabled=!ready;
   secret.disabled=locked||!ready;$('#erase').disabled=$('#removeProfile').disabled=false;
  }
 }
 async function send(action,profile,fields={}){
  const r=await chrome.runtime.sendMessage({action,profile,...fields});
  if(r?.error==='该参数由插件管理：tools')throw Error('请运行新版安装脚本更新本机助手，再重新加载插件。');
  if(!r||r.error)throw studyTokens.error(r?.error||'本机助手未响应',r?.usage);
  if(r.profile!==profile)throw Error('请先运行新版安装脚本更新本机助手。');
  return r;
 }
 async function show(id){
  selected=id;ready=false;dirty=false;$('#httpWarning').hidden=true;result.textContent='';form.reset();form.hidden=false;lock(true);secret.placeholder='等待本机助手连接';$('#keyState').textContent='';form.querySelector('details').open=false;
  openedName=name.value=profiles.list.find(p=>p.id===id)?.name||'';url.value=id==='default'?url.defaultValue:'';
  tabs();message('');$('#requestPreview').textContent='';$('#paramHint').textContent='';
  const r=id?await send('status',id):{};
  format.value=r.format||'auto';url.value=r.url||url.value;model.value=r.model||'';
  const extra={...r.parameters};
  // Convert the per-profile checkbox in the editor only. A test never saves changes.
  if(id&&!r.jsonSearch&&!extra.tools&&await studyWeb.get(id))extra.tools=[{type:searchType()}];
  showParams(extra);
  lock(!!r.hasKey||!!r.keyLocked);ready=true;tabs();if(url.value)preview();
  if(r.keyLocked&&!r.hasKey)message('地址与原密钥不匹配，请恢复原地址，或清除配置后重新填写。',true);
 }
 form.oninput=e=>{result.textContent='';dirty=true;$('#activate').hidden=true;message('');preview(e?.target)};
 $('#addProfile').onclick=async()=>{if(dirty&&!confirm('放弃尚未保存的配置修改？'))return;await run(()=>show(''));name.focus()};
 $('#activate').onclick=()=>run(async()=>{
  const r=await send('status',selected);if(!r.hasKey||!r.model)throw Error('请先保存完整配置。');
  await latestProfiles();
  profiles.active=selected;await studyProfiles.save(profiles);tabs();message('已切换，后续分析将使用此接口。');
 });
 function modelFields(){
  const {extra}=request();
  const fields={format:format.value,url:url.value.trim(),model:model.value.trim(),parameters:extra,jsonSearch:true};
  if(!fields.model)throw Error('请填写模型 ID。');
  if(!locked){fields.key=secret.value.trim();if(!fields.key)throw Error('请填写 API Key。')}
  return fields;
 }
 test.onclick=()=>run(async()=>{
  message('');result.title='';result.className='pending';test.textContent='测试中…';
  const start=performance.now(),elapsed=()=>((performance.now()-start)/1000).toFixed(1)+' 秒';
  const tick=()=>{result.textContent='正在测试 · '+elapsed()};tick();const timer=setInterval(tick,200);
  try{
   const fields=modelFields(),id=selected||crypto.randomUUID().replaceAll('-','');
   const r=await send('test',id,fields);
   if(r.tested!==true)throw Error('请运行新版安装脚本更新本机助手。');
   const search=fields.parameters.tools?(r.searched?' · 已联网检索':' · 未检测到联网检索'):'';
   result.className='';studyTokens.show(result,`请求成功 · ${r.protocol} · ${elapsed()}${search}`,r.usage);
  }catch(e){result.className='bad';result.textContent=`测试失败 · ${elapsed()} · ${e.message}`}
  finally{clearInterval(timer);test.textContent='测试请求'}
 });
 form.onsubmit=e=>{e.preventDefault();run(async()=>{
  await latestProfiles();
  const label=name.value.trim(),id=selected||crypto.randomUUID().replaceAll('-','');
  if(!label||profiles.list.some(p=>p.name===label&&p.id!==id))throw Error('请填写不重复的接口名称。');
  const fields=modelFields();result.textContent='';
  const r=await send('save',id,fields);if(!r.hasKey)throw Error('接口未保存密钥。');
  await latestProfiles();
  lock(true);selected=id;openedName=label;dirty=false;
  const entry=profiles.list.find(p=>p.id===id);if(entry)entry.name=label;else profiles.list.push({id,name:label});
  profiles.active=id;await studyProfiles.save(profiles);await studyWeb.set(id,!!fields.parameters.tools);tabs();preview();message('已保存并设为当前接口。');
 })};
 function clear(remove){return run(async()=>{
  await latestProfiles();
  const label=profiles.list.find(p=>p.id===selected).name;
  if(!confirm(remove?`删除接口「${label}」及本机密钥？`:`清除「${label}」的地址、参数和密钥？接口名称将保留。`))return;
  await send('erase',selected);await studyWeb.set(selected,false);
  if(remove){
   profiles=await studyProfiles.load();profiles.list=profiles.list.filter(p=>p.id!==selected);
   if(profiles.active===selected)profiles.active='default';
   await studyProfiles.save(profiles);
  }
  await show(remove?profiles.active:selected);message(remove?'已删除接口。':'配置已清除，可以重新填写密钥。');
 })}
 $('#erase').onclick=()=>clear(false);$('#removeProfile').onclick=()=>clear(true);
 // A quick switch on a solution page must not reset unsaved form fields.
 chrome.storage.onChanged.addListener((changes,area)=>{
  if(area!=='local'||!changes.studyProfiles||!profiles)return;
  const next=studyProfiles.normalize(changes.studyProfiles.newValue);
  profiles=next;tabs();
  if(outdated())message(conflict,true);
 });
 await run(async()=>{profiles=await studyProfiles.load();await show(profiles.active)});
}
setupModels();

async function setupBatch(){
 const field=$('#batchConcurrency'),out=$('#batchStatus');
 for(let i=1;i<=10;i++)field.add(new Option(i===1?'1 个 · 依次发送':i===3?'3 个 · 默认':i+' 个',String(i)));
 function render(n){field.value=String(n);$('#batchValue').textContent=n===1?'依次发送':`并发 ${n} 个请求`}
 render(await studyBatch.load());field.disabled=false;
 field.onchange=async()=>{
  const n=Number(field.value);field.disabled=true;out.textContent='';
  try{await chrome.storage.local.set({batchConcurrency:n});render(n);out.className='';out.textContent='已保存'}
  catch{render(await studyBatch.load());out.className='bad';out.textContent='保存失败，请重试。'}finally{field.disabled=false}
 };
}
setupBatch();
async function setupTimeline(){
 const field=$('#foldPrevious'),out=$('#foldStatus');
 function render(value){field.checked=value!==false;$('#foldValue').textContent=field.checked?'自动收起':'手动折叠'}
 try{render((await chrome.storage.local.get('foldPrevious')).foldPrevious);field.disabled=false}
 catch{out.textContent='读取偏好失败，请刷新后重试。';return}
 field.onchange=async()=>{
  const value=field.checked;field.disabled=true;
  try{await chrome.storage.local.set({foldPrevious:value});render(value);out.className='';out.textContent='已保存'}
  catch{render(!value);out.className='bad';out.textContent='保存失败，请重试。'}finally{field.disabled=false}
 };
}
setupTimeline();

async function setupTiming(){
 const form=$('#timing'),status=$('#timing output'),rows=$('#times');
 function row(rule){
  const line=document.createElement('div'),seconds=document.createElement('input');line.className='rule';
  seconds.type='number';seconds.min=1;seconds.max=3600;seconds.required=true;seconds.setAttribute('aria-label','目标秒数');seconds.value=rule.seconds;
  if(rule.names!==undefined){
   const names=document.createElement('input'),remove=document.createElement('button');names.type='text';names.required=true;names.value=rule.names;names.placeholder='例如 言语理解、政治理论';names.setAttribute('aria-label','题型关键词');
   remove.type='button';remove.textContent='删除';remove.onclick=()=>{line.remove();status.textContent='更改后请保存用时。'};
   line.append(names,seconds,'秒',remove);rows.insertBefore(line,rows.querySelector('.fallback')?.parentElement||null);
  }else{const label=document.createElement('span');label.className='fallback';label.textContent='其他未匹配题型';line.append(label,seconds,'秒');rows.append(line)}
 }
 function render(value){rows.replaceChildren();value.rules.forEach(row);row({seconds:value.fallback})}
 try{render(await studyTiming.load());form.querySelectorAll('button').forEach(b=>b.disabled=false)}catch{status.textContent='读取用时设置失败，请重新加载插件。';return}
 form.oninput=()=>status.textContent='';
 $('#addRule').onclick=()=>{row({names:'',seconds:60});rows.lastElementChild.previousElementSibling.firstChild.focus()};
 $('#defaults').onclick=()=>{render(studyTiming.defaults);status.textContent='点击「保存用时」后应用默认值。'};
 form.onsubmit=async e=>{
  e.preventDefault();const rules=[];status.className='bad';
  for(const field of rows.querySelectorAll('input[type=text]')){
   const names=studyTiming.words(field.value).join('、');if(!names){status.textContent='请填写有效的题型关键词。';field.focus();return}
   rules.push({names,seconds:field.nextElementSibling.valueAsNumber});
  }
  try{await chrome.storage.local.set({studySeconds:{rules,fallback:rows.lastElementChild.querySelector('input').valueAsNumber}});status.className='';status.textContent='已保存，复盘已按新用时更新。'}
  catch{status.textContent='保存失败，请重试。'}
 };
}
setupTiming();

async function setupDifficulty(){
 const form=$('#difficulty'),medium=$('#mediumRate'),easy=$('#easyRate'),preview=$('#difficultyPreview');
 const save=$('#saveDifficulty'),reset=$('#resetDifficulty'),status=$('#difficultyStatus');
 function summary(v){$('#difficultyValue').textContent=`${v.medium}% / ${v.easy}%`}
 function check(){
  const value={medium:medium.valueAsNumber,easy:easy.valueAsNumber};
  const valid=studyDifficulty.valid(value);
  save.disabled=preview.hidden=!valid;
  status.className=valid?'':'bad';
  status.textContent=valid?'':'两个起点须大于 0 且不超过 100，中等起点须低于简单起点。';
  if(!valid)return;
  preview.replaceChildren();
  const ranges=studyDifficulty.ranges(value);
  for(const name of ['简单','中等','较难']){
   const label=document.createElement('b'),range=document.createElement('span');
   label.textContent=name;range.textContent=ranges[name];preview.append(label,range);
  }
  return value;
 }
 function fill(value){medium.value=value.medium;easy.value=value.easy;check()}
 try{
  const value=await studyDifficulty.load();
  fill(value);summary(value);medium.disabled=easy.disabled=reset.disabled=false;
 }catch{status.className='bad';status.textContent='读取难度范围失败，请重新加载插件。';return}
 form.oninput=check;
 reset.onclick=()=>{fill(studyDifficulty.defaults);status.textContent='点击「保存范围」后应用默认值。'};
 form.onsubmit=async e=>{
  e.preventDefault();
  const value=check();if(!value)return;
  for(const el of form.elements)el.disabled=true;
  try{
   await chrome.storage.local.set({studyDifficulty:value});
   summary(value);status.textContent='已保存，整体复盘已同步更新。';
  }catch{status.className='bad';status.textContent='保存失败，请重试。'}
  finally{for(const el of form.elements)el.disabled=false}
 };
}
setupDifficulty();

})();
