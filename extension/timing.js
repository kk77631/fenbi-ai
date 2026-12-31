const studyTiming=(()=>{
 const valid=n=>Number.isInteger(n)&&n>=1&&n<=3600;
 const words=text=>[...new Set(String(text||'').split(/[\s,，、;；]+/).filter(Boolean))];
 function normalize(value){
  if(Array.isArray(value?.rules))return {rules:value.rules.filter(r=>valid(r?.seconds)&&typeof r.names==='string'&&words(r.names).length),fallback:valid(value.fallback)?value.fallback:60};
  // Preserve previous per-category targets, including custom values.
  const rules=[];
  for(const [name,n] of Object.entries({'数量关系':90,'资料分析':90,'判断推理':60})){
   const seconds=valid(value?.[name])?value[name]:n,group=rules.find(r=>r.seconds===seconds);
   if(group)group.names+='、'+name;else rules.push({names:name,seconds});
  }
  return {rules,fallback:valid(value?.其他题型)?value.其他题型:60};
 }
 function limit(settings,name){
  const label=name.replace(/\s/g,'').toLowerCase();
  return settings.rules.find(r=>words(r.names).some(word=>label.includes(word.toLowerCase())))?.seconds??settings.fallback;
 }
 const isLate=(row,target)=>['正确','错误'].includes(row.result)&&Number.isFinite(row.t)&&row.t>target;
 function describe(row,category,settings){
  const target=limit(settings,category);
  const recorded=Number.isFinite(row.t)&&row.t>=0;
  const answered=['正确','错误'].includes(row.result);
  const excess=recorded&&answered?Math.max(0,row.t-target):null;
  const seconds=recorded?row.t+'秒':'—';
  const title=[category+' · 第 '+row.n+' 题 · '+row.result,'难度：'+row.level,'答题时间：'+seconds,
   '目标用时：'+target+'秒','超出时间：'+(excess==null?'—':excess+'秒')].join('\n');
  return {seconds,title,late:isLate(row,target)};
 }
 function selectRows(rows,order,wrongLate,late){
  const selected=rows.filter(r=>!wrongLate||r.result==='错误'&&late.has(r));
  if(order==='asc'||order==='desc')selected.sort((a,b)=>{
   if((a.t==null)!==(b.t==null))return a.t==null?1:-1;
   return (order==='asc'?a.t-b.t:b.t-a.t)||a.n-b.n;
  });
  return selected;
 }
 return {words,normalize,limit,isLate,describe,selectRows,defaults:normalize(),async load(){return normalize((await chrome.storage.local.get('studySeconds')).studySeconds)}};
})();
const studyDifficulty=(()=>{
 const defaults={medium:45,easy:75};
 function valid(v){
  return Number.isFinite(v?.medium)&&Number.isFinite(v?.easy)&&v.medium>0&&v.medium<v.easy&&v.easy<=100;
 }
 const normalize=v=>valid(v)?v:defaults;
 function level(rate,{medium,easy}){
  return rate==null?'未分档':rate>=easy?'简单':rate>=medium?'中等':'较难';
 }
 function ranges({medium,easy}){
  return {
   简单:`全站正确率 ≥ ${easy}%`,
   中等:`${medium}% ≤ 全站正确率 < ${easy}%`,
   较难:`全站正确率 < ${medium}%`,
   未分档:'暂无全站正确率'
  };
 }
 return {defaults,valid,normalize,level,ranges,async load(){
  return normalize((await chrome.storage.local.get('studyDifficulty')).studyDifficulty);
 }};
})();
const studyTokens=(()=>{
 const format=new Intl.NumberFormat('zh-CN');
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 function label(usage){
  if(valid(usage?.total))return '消耗 '+format.format(usage.total)+' Tokens';
  // Partial counts must never be presented as the total.
  if(valid(usage?.input))return '输入消耗 '+format.format(usage.input)+' Tokens';
  if(valid(usage?.output))return '输出消耗 '+format.format(usage.output)+' Tokens';
  return usage===undefined?'Token 未记录':'Token 未返回';
 }
 function show(el,prefix,usage){
  const details=[];
  for(const [key,name] of [['input','输入'],['cached','其中缓存命中'],['output','输出'],['reasoning','其中推理']]){
   if(valid(usage?.[key]))details.push(name+' '+format.format(usage[key]));
  }
  el.title=details.join(' · ');
  el.textContent=[prefix,label(usage)].filter(Boolean).join(' · ');
 }
 function error(message,usage){
  return Object.assign(Error(usage===undefined?message:message+' · '+label(usage)),{detail:message});
 }
 return {show,error};
})();
const studyBatch={
 async load(){
  const {batchConcurrency:n}=await chrome.storage.local.get('batchConcurrency').catch(()=>({}));
  return Number.isInteger(n)&&n>=1&&n<=10?n:3;
 }
};
const studyPrompts=(()=>{
 const analysis='请先独立解题，简洁说明关键依据和解题思路。逐项解释选择或排除的理由，数量关系题写出关键算式并验算。';
 const items={
  single:['单题分析',analysis],batch:['批量分析',analysis],
  follow:['追问','直接回答最新问题，按需参考原题和最近对话。尽量简洁，有争议时说明依据和不确定性。'],
  demo:['生成演示','请结合本题和已发送的追问生成可播放的动画，从已知条件分步演示到结果。立体题展示折叠、拼合或转动观察的过程，平面题演示关键变化。需要对比时可增加切换按钮。核对题干和选项，说明尽量简短。'],
  review:['整卷复盘','只谈整卷取舍。按证据选两三个关键点，如失分分布、容易拿回的分、时间分配、下次做题顺序。说明优先级的理由，不把各模块逐个重复一遍。整卷通常不超过 200 字，讲清即可。'],
  module:['模块复盘','每个大模块写一份整体复盘，通常不超过 120 字，不设最低字数。先结合完成率、难度和节奏找出本模块最值得改善的共性问题。有重复失分或超时证据时，自然点出一两个相关知识点，结合题干、选项和作答给出适用的具体方法，说明看到什么信号时先做哪一步、何时可用提速技巧、下一组练习怎样验收。答对但超时侧重保持正确率下的提速；简单题反复出错先保准确；未答只谈取舍和补练。不要分考点列清单，不写题号、单题点评、原题内容或选项。']
 };
 const names=Object.keys(items),key=name=>name==='demo'?'demoPrompt':'studyPrompt.'+name;
 function value(name,text){
  if(text==null||text==='')return items[name][1];
  if(typeof text!=='string'||text.length>1200)throw Error('每项提示词最多 1200 字。');
  if(/\bsk-[\w-]{10,}|bearer\s+\S+|-----BEGIN .*PRIVATE KEY|(?:api[_-]?key|access_token)\s*[:=]/i.test(text))throw Error('提示词可能包含密钥，请移除后再保存。');
  return text.trim()||items[name][1];
 }
 const quick='先独立解题，用最短可靠的方法写三行。\n看什么：找出决定解法的关键词、数字或选项差异。\n怎么做：用本题条件演示，算到能选就停。\n下次遇到：点明适用条件和何时改用常规解法。\n逐项只讲关键差异，数量关系保留算式和验算。\n没有捷径就用常规解法，不从答案倒推。';
 function presets(name){
  const list=[{title:'默认',text:items[name][1]}];
  if(name==='single')list.push({title:'速解模式',text:quick});
  return list;
 }
 function normalize(name,raw){
  const fixed=presets(name);
  // Older releases stored only the active prompt as a string.
  if(typeof raw==='string'&&value(name,raw)!==items[name][1])return {active:'自定义',custom:[{title:'自定义',text:value(name,raw)}]};
  const custom=Array.isArray(raw?.custom)?raw.custom:[];
  const active=[...fixed,...custom].some(v=>v.title===raw?.active)?raw.active:'默认';
  return {active,custom};
 }
 function current(name,book){
  return [...presets(name),...book.custom].find(v=>v.title===book.active);
 }
 async function books(list){
  const raw=await chrome.storage.local.get(list.map(key));
  return Object.fromEntries(list.map(n=>[n,normalize(n,raw[key(n)])]));
 }
 async function load(list){
  const all=await books(list);
  return Object.fromEntries(list.map(n=>[n,value(n,current(n,all[n]).text)]));
 }
 async function write(name,book){
  if(!book.custom.length&&book.active==='默认')await chrome.storage.local.remove(key(name));
  else await chrome.storage.local.set({[key(name)]:book});
  return book;
 }
 function unique(book){
  let title='自定义',i=1;
  while(book.custom.some(v=>v.title===title))title='自定义 '+(++i);
  return title;
 }
 function edit(name,book,title,text,create=false){
  text=value(name,text);title=title.trim();
  if(!title||title.length>20)throw Error('标题请填写 1 至 20 个字。');
  value(name,title);
  const custom=book.custom.filter(v=>create||v.title!==book.active);
  if([...presets(name),...custom].some(v=>v.title===title))throw Error('标题已存在，请换一个。');
  const next={title,text};
  return {active:title,custom:custom.length===book.custom.length?[...custom,next]:book.custom.map(v=>v.title===book.active?next:v)};
 }
 async function request(name){
  const list=name==='review'?['review','module']:[name],values=await load(list);
  return Object.fromEntries(list.filter(n=>values[n]!==items[n][1]).map(n=>[n,values[n]]));
 }
 return {items,names,key,normalize,current,presets,books,unique,edit,write,load,request};
})();
const studyWeb={
 key:id=>'studyWeb:'+id,
 async get(id){const key=this.key(id);return (await chrome.storage.local.get(key))[key]===true},
 set(id,on){return chrome.storage.local.set({[this.key(id)]:on===true})}
};
const studyProfiles=(()=>{
 function normalize(value){
  const list=[{id:'default',name:value?.list?.find(p=>p.id==='default')?.name||'默认接口'},...(value?.list||[]).filter(p=>/^[a-f0-9]{32}$/.test(p.id))];
  return {list,active:list.some(p=>p.id===value?.active)?value.active:'default'};
 }
 return {normalize,async load(){return normalize((await chrome.storage.local.get('studyProfiles')).studyProfiles)},save:studyProfiles=>chrome.storage.local.set({studyProfiles})};
})();
