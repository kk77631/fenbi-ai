const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=name=>fs.readFileSync(path.resolve(__dirname,'../extension',name),'utf8');
const load=(file,name)=>vm.runInNewContext(source(file)+'\n'+name);
const clock=load('question-clock.js','studyQuestionClock');
const timing=load('timing.js','studyTiming');
const rows=[['错误',61],['正确',123],['错误',60],['错误',null],['未答',98],['错误',101],['正确',0],['错误',61]]
 .map(([result,t],i)=>({n:i+1,result,t,level:'中等'}));
const info=(r,name='政治理论',settings=timing.defaults)=>timing.describe(r,name,settings);
const late=new Set(rows.filter(r=>info(r).late));
const order=(dir,filter=false)=>timing.selectRows(rows,dir,filter,late).map(r=>r.n);

test('超时严格大于目标，答对也可能超时',()=>{
 assert.equal(info(rows[0]).late,true);
 assert.equal(info(rows[1]).late,true);
 assert.equal(info(rows[2]).late,false);
 assert.equal(info(rows[4]).late,false);
});
test('题号下方显示秒数，悬停信息含难度、目标和超出时间',()=>{
 const d=info(rows[5],'资料分析');
 assert.equal(d.seconds,'101秒');
 for(const value of ['第 6 题','错误','难度：中等','答题时间：101秒','目标用时：90秒','超出时间：11秒'])assert.ok(d.title.includes(value));
 assert.ok(info(rows[2]).title.includes('超出时间：0秒'));
});
test('缺失值和零秒分开显示',()=>{
 assert.equal(info(rows[3]).seconds,'—');
 assert.equal(info(rows[6]).seconds,'0秒');
 assert.ok(info(rows[3]).title.includes('超出时间：—'));
});
test('自定义题型用时生效',()=>{
 const settings=timing.normalize({rules:[{names:'政治、常识',seconds:65}],fallback:45});
 assert.equal(info(rows[0],'政治理论',settings).late,false);
 assert.equal(info(rows[0],'言语理解',settings).late,true);
});
test('排序不改变原题序，同秒按题号，缺失排最后',()=>{
 assert.deepEqual(order('desc'),[2,6,5,1,8,3,7,4]);
 assert.deepEqual(order('asc'),[7,3,1,8,5,6,2,4]);
 assert.deepEqual(order('original'),[1,2,3,4,5,6,7,8]);
});
test('答错且超时可与排序叠加，排除未答和无用时',()=>{
 assert.deepEqual(order('original',true),[1,6,8]);
 assert.deepEqual(order('desc',true),[6,1,8]);
 assert.deepEqual(timing.selectRows(rows,'asc',true,new Set()),[]);
});
test('切题后返回，保留零头并分别累计',()=>{
 const tick=clock.create();
 tick('a',1,false,0);tick('a',2,false,1600);tick('a',1,false,4900);
 assert.equal(tick('a',1,false,5300).seconds,2);
 assert.equal(tick('a',2,false,5300).seconds,3);
});
test('暂停时题干消失，恢复后排除暂停时长',()=>{
 const tick=clock.create();
 tick('a',8,false,0);tick('a',null,true,2500);
 const pause=tick('a',null,true,65000);
 assert.equal(pause.number,8);assert.equal(pause.seconds,2);
 tick('a',8,false,66000);
 assert.equal(tick('a',8,false,66500).seconds,3);
});
test('无活动题号时不计入下一题，跨卷及退出后清零',()=>{
 const tick=clock.create();
 tick('a',1,false,10);tick('a',null,false,3010);
 assert.equal(tick('a',1,false,6000).seconds,3);
 assert.equal(tick('b',1,false,7000).seconds,0);
 tick(null,null,false,11000);
 assert.equal(tick('b',1,false,15000).seconds,0);
});
test('延迟刷新不会丢秒，分钟可超过 59',()=>{
 const tick=clock.create();
 tick('a',1,false,100);
 assert.equal(clock.format(tick('a',1,false,3605100).seconds),'60:05');
 assert.equal(clock.format(0),'00:00');
});
test('当前题优先读答题卡，否则读视口内题号',()=>{
 const title=(textContent,top)=>({textContent,closest:()=>({getBoundingClientRect:()=>({width:300,height:400,top,bottom:top+400})})});
 const doc={querySelector:()=>null,querySelectorAll:()=>[title('12.',-390),title('13.',10)]};
 assert.equal(clock.active(doc,800),13);
 doc.querySelector=()=>({textContent:'12'});
 assert.equal(clock.active(doc,800),12);
});
test('清单包含计时器，引用的脚本可解析',()=>{
 const files=JSON.parse(source('manifest.json')).content_scripts.flatMap(c=>c.js);
 assert.ok(files.includes('question-clock.js'));
 for(const file of files)new vm.Script(source(file),{filename:file});
});

test('自定义难度与计时标签一致',()=>{
 const levels=load('timing.js','studyDifficulty');
 const config=levels.normalize({medium:35,easy:65});
 const r={...rows[0],level:levels.level(70,config)};
 assert.ok(info(r).title.includes('难度：简单'));
 assert.equal(levels.level(70,levels.defaults),'中等');
});
test('交卷后按同一文档的最新路由识别解析页，拒绝外站',async()=>{
 const base='https://spa.fenbi.com/ti/exam/';
 const sender={url:base+'exercise/123',tab:{id:9},documentId:'original'};
 let url=base+'solution/123';
 const chrome={tabs:{sendMessage:async(id,msg,options)=>{
  assert.equal(id,9);assert.equal(options.documentId,'original');
  assert.equal(msg.action,'studySolutionURL');return url;
 }}};
 const src=source('worker.js');
 const check=vm.runInNewContext(src.slice(0,src.indexOf('const notSolution'))+'\ncurrentSolution',{chrome,URL});
 assert.equal(await check(sender),url);
 assert.equal(await check({...sender,url:'https://example.org/'}),undefined);
 url='https://example.org/ti/exam/solution/123';
 assert.equal(await check(sender),undefined);
});
test('扩展 ID 与助手注册一致，合并后仍加载两个复盘模块',()=>{
 const m=JSON.parse(source('manifest.json'));
 const id=require('node:crypto').createHash('sha256').update(Buffer.from(m.key,'base64')).digest('hex').slice(0,32).replace(/./g,c=>String.fromCharCode(97+parseInt(c,16)));
 assert.equal(id,'ckhjnnlonaknkiopjfdpjegiihojlbcp');
 const list=m.content_scripts.flatMap(c=>c.js);
 for(const file of ['timing.js','review.js','question-clock.js'])assert.ok(list.includes(file)&&list.indexOf(file)<list.indexOf('read.js'));
});
