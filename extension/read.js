(()=>{
if(!studyFrameAllowed)return;
// Standalone question links reuse one path for different sets of questions.
const standalone=(page=location)=>studyQuestionPath(page.pathname);
const isSolutionPage=()=>location.pathname.startsWith('/ti/exam/solution/')||standalone();
// After a same-document navigation Chrome may still report the exercise URL
// to the worker. Reply only from the isolated script on a live solution page.
chrome.runtime.onMessage.addListener((m,s,reply)=>{
 if(s.id===chrome.runtime.id&&m?.action==='studySolutionURL')reply(isSolutionPage()?location.href:null);
});
// Search uses an opaque key and a single questionId. Share the regular
// question cache by ID without saving the opaque URL as a navigation link.
function solutionKey(page=location){
 if(!standalone(page))return page.pathname;
 const params=new URLSearchParams(page.search);
 if(page.pathname.startsWith('/ti/view/questions/key/')){
  const ids=params.getAll('questionId');
  if(ids.length===1&&/^\d{1,20}$/.test(ids[0]))return '/ti/view/questions/solution?'+ids[0];
  return page.pathname;
 }
 return page.pathname+'?'+(params.get('questionIds')||'');
}
const mounted=new Map(),stemSel='.question-choice-container > app-format-html';
const stable=x=>x?.textContent?.trim()||'';
const txt=x=>x?.innerText?.trim()||'';
const modelBadgeCSS=`.modelName{display:inline-block;vertical-align:middle;max-width:min(100%,30ch);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 7px;border:1px solid #beddd8;border-radius:6px;background:#f6fffc;color:#37645f;font:12px/18px 'Segoe UI','Microsoft YaHei',sans-serif}
.timeline .modelName{max-width:min(30%,26ch)}
.modelSource{display:inline-flex;align-items:center;vertical-align:middle;min-width:0;max-width:100%;background:#fff;border:1px solid #b9dfd5;color:#215b55;border-radius:7px;overflow:hidden;font:12px/21px 'Segoe UI','Microsoft YaHei',sans-serif}
.modelSource .modelRole{flex:none;padding:0 7px;background:#d9f2eb;color:#10655a;font-weight:600}
.modelSource .modelName{max-width:36ch;min-width:0;color:inherit;background:none;border:0;padding:0 8px;line-height:21px}
`;
const design=`
${modelBadgeCSS}
.sources{display:flex;flex-wrap:wrap;align-items:center;gap:5px 10px;margin-top:5px;color:#496861;font-size:12px}.sources a{color:#116699;text-decoration:underline;overflow-wrap:anywhere}

.batchBox{margin:0 0 14px;padding:12px 14px 10px;background:#f6faf9;border:1px solid #d8e7e2;border-radius:12px;container-type:inline-size}
.batchBox .choices{display:flex;flex-wrap:wrap;align-items:center;gap:7px}
.batchBox label{display:inline-flex;align-items:center;gap:7px;cursor:pointer;padding:5px 9px;border-radius:8px;border:1px solid #dae3e0;background:#fff;color:#506660;line-height:20px;max-width:100%;overflow-wrap:anywhere}
.batchBox label:has(:checked){background:#e6f4ef;color:#115f50;border-color:#a8d5c7}
.batchBox label:has(:focus-visible){outline:2px solid #187895;outline-offset:2px}.batchBox label:has(:disabled){cursor:default}
.batchBox input{accent-color:#16745f;margin:0;cursor:inherit}.batchBox label span{white-space:nowrap;font-size:12px;color:#57776d}
.batchBox label.complete{background:#edf2f1;border-color:transparent;color:#637570}
.batchBox label.complete input:checked{appearance:none;width:13px;height:13px;flex:none;border:0;border-radius:3px;background:#277963;display:grid;place-items:center;opacity:1}
.batchBox label.complete input:checked::before{content:'';width:4px;height:7px;border:solid white;border-width:0 2px 2px 0;transform:translateY(-1px) rotate(45deg)}
.batchBox label.complete span{color:#277263}.batchBox label span{font-variant-numeric:tabular-nums}
.batchBox .actions{margin-top:10px;padding-top:9px;border-top:1px solid #dfeae6;display:grid;align-items:center;grid-template-columns:auto minmax(0,1fr) auto;gap:8px 14px}
.batchBox .filters{grid-area:1/1;display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px}
.batchBox .filters label,.batchBox .all{display:inline-flex;align-items:center;justify-content:center;height:34px;line-height:20px;white-space:nowrap}
.batchBox .filters label{padding:0 9px;gap:6px;color:#98500c;background:#fff8ee;border:1px solid #efd1a4}
.batchBox .filters input{accent-color:#b65a08}
.batchBox .filters label:has(:checked){background:#ffebcf;color:#884007;border-color:#e49b45;font-weight:600}
.batchBox .all{padding:0;background:transparent;color:#176858}
.batchBox small,.batchBox .progress{grid-column:2;grid-row:1;overflow-wrap:anywhere}.batchBox small:empty{display:none}
.batchBox .go:before{content:none}.batchBox button:disabled{cursor:default}
.batchBox .go{grid-column:3;grid-row:1;display:inline-flex;justify-content:center;align-items:center;gap:8px;width:140px;max-width:100%;height:34px;white-space:nowrap;padding:4px 8px;border-radius:9px;transition:background .16s,box-shadow .16s}
.batchBox .go.running{cursor:pointer;background:#28635c}.batchBox .go.running:before{content:'';width:9px;height:9px;border-radius:2px;background:currentColor;animation:batchPulse 1.3s ease-in-out infinite}
@keyframes batchPulse{50%{opacity:.45;transform:scale(.84)}}@media(prefers-reduced-motion:reduce){.batchBox .go.running:before{animation:none}}
.batchBox .progress{display:flex;flex:1;align-items:center;gap:10px;min-width:0;font:500 13px/1.5 'Segoe UI',sans-serif;font-variant-numeric:tabular-nums;color:#24655b}
.batchBox .progress time{font:inherit;color:#526e68;white-space:nowrap;min-width:5.6em;text-align:right}
.batchBox .progress{flex-wrap:wrap;row-gap:2px}
.batchBox .batchUsage{flex-basis:100%;font-size:12px;color:#526e68}
.batchBox .batchUsage:empty{display:none}
.batchBox .track{flex:1;height:6px;background:#d9e9e5;border-radius:6px;overflow:hidden}.batchBox .fill{height:100%;background:linear-gradient(90deg,#329c87,#217e89);transform-origin:left;transition:transform .22s ease-out}
@container (max-width:425px){
 .batchBox .actions{grid-template-columns:1fr auto}.batchBox .go{grid-column:2}
 .batchBox .progress,.batchBox small{grid-column:1/-1;grid-row:2}
}
.batchBox [hidden]{display:none!important}
.chart button:is([data-analyzed],[data-old-cache]):after{content:'';position:absolute;width:4px;height:4px;right:2px;top:2px;border-radius:50%;background:#1873be}
.chart button[data-old-cache]:after{background:#c37419}
.go{background:linear-gradient(115deg,#008378ed,#146e99ed);border:1px solid #ffffff70;box-shadow:inset 0 1px #ffffff38,0 3px 9px #125d8124;padding:4px 13px;transition:box-shadow .18s,filter .18s}
.go:hover:enabled{filter:brightness(1.08);box-shadow:0 4px 12px #146f9238}
.go:focus-visible,button:focus-visible{outline:2px solid #187895;outline-offset:2px}
:host{--number-width:50px;all:initial;position:fixed;left:0;top:16vh;z-index:2147483600;color-scheme:only light;color:#203a42;font:14px/1.6 "Microsoft YaHei",sans-serif;pointer-events:none}
*{box-sizing:border-box}button{cursor:pointer;font:inherit;border:0;background:#08756b;color:white;border-radius:8px;padding:5px 10px}button:disabled{opacity:.65}
[hidden]{display:none!important}nav,.panel{pointer-events:auto;border:1px solid #d7e5ea;border-radius:13px;background:white;box-shadow:0 5px 22px #19384621;padding:6px}
nav{display:flex;flex-direction:column;max-height:76vh;gap:7px}nav>button{font-size:13px;padding:5px 0;line-height:1.4;overflow-wrap:anywhere;white-space:pre-line}
.chart{overflow:auto;scrollbar-width:none;overscroll-behavior:contain;display:grid;gap:5px}
.chart button{position:relative;width:var(--number-width);height:32px;border:1px solid #d5dfe3;border-radius:8px;padding:0 5px;color:#466170;background:#eff2f5;font:600 14px/22px 'Segoe UI',sans-serif;font-variant-numeric:tabular-nums}
.chart [data-result="正确"]{color:#12634c;background:#e5f5ee;border-color:#c7e4d8}
.chart [data-result="错误"]{color:#ab4139;background:#ffefea;border-color:#f4cec4}
.chart [data-result="未答"]{border-style:dashed;background:white}
.chart button[aria-current]{border:1px solid #146b93}
.chart button:focus-visible{outline:1px solid #226a9a;outline-offset:-2px}
.chart button.slow::before{content:'';position:absolute;left:2px;top:2px;width:10px;height:10px;box-sizing:border-box;border:1px solid currentColor;border-radius:50%;color:#be650d;background:linear-gradient(currentColor,currentColor) 50% 25%/1px 3px no-repeat,linear-gradient(currentColor,currentColor) 70% 50%/3px 1px no-repeat #fff5e1;pointer-events:none}
.panel{position:fixed;top:16vh;right:var(--tools-offset,51px);width:540px;max-width:calc(100vw - var(--tools-offset,51px) - 8px);max-height:var(--limit,77vh);padding:12px 14px 16px;overflow-wrap:anywhere;display:flex;flex-direction:column}
.panel>:is(.batchBox,.review,.cacheList,.modelList){overflow:auto;min-height:0;overscroll-behavior:contain;scrollbar-width:thin}
.panel>header .batchModel{min-width:0;max-width:calc(100% - 125px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 7px;border:1px solid #beddd8;border-radius:6px;background:#f6fffc;color:#37645f;font:12px/18px 'Segoe UI','Microsoft YaHei',sans-serif}
.panel>header .panelReset{margin-left:auto;display:inline-grid;place-items:center;width:28px;height:28px;padding:0;background:transparent;color:#58727c;border-radius:7px}
.panel>header .panelReset:hover{background:#eaf5f3;color:#00695e}
.panel>header .panelReset+button.close{margin-left:0}
.panel>header{touch-action:none;cursor:move;user-select:none;flex:none}
.panel>header:before{content:'';width:8px;height:14px;background:radial-gradient(circle,#839da3 1.1px,transparent 1.4px) 0 0/4px 5px}
.panel .grip{position:absolute;touch-action:none;user-select:none;z-index:2}
.grip:is(.n,.s){left:12px;right:12px;height:10px;cursor:ns-resize}
.grip:is(.e,.w){top:12px;bottom:12px;width:10px;cursor:ew-resize}
.grip:is(.ne,.sw,.nw,.se){width:19px;height:19px}
.grip:is(.ne,.sw){cursor:nesw-resize}.grip:is(.nw,.se){cursor:nwse-resize}
.grip:is(.n,.nw,.ne){top:-5px}.grip:is(.s,.sw,.se){bottom:-5px}
.grip:is(.w,.sw,.nw){left:-5px}.grip:is(.e,.se,.ne){right:-5px}
.grip.se:after{content:'';position:absolute;inset:0 8px 8px 0;background:linear-gradient(135deg,transparent 40%,#8da7ab 41% 50%,transparent 51% 64%,#8da7ab 65% 74%,transparent 75%)}
nav>.compact{display:grid;place-items:center;flex:none;height:24px;padding:0;border-radius:7px;background:#edf4f5;color:#28675f}
nav>.compact::before{content:'';width:6px;height:6px;box-sizing:content-box;border:solid currentColor;border-width:0 1.6px 1.6px 0;transform:translateX(2px) rotate(135deg)}
nav>.compact:hover{background:#d6ebe6;color:#12574f}
nav>.compact:focus-visible{outline:2px solid #328978;outline-offset:-2px}
nav[data-small]>:not(.compact){display:none}
.panel>header,.summary header{display:flex;align-items:center;gap:7px;flex-wrap:wrap}.panel>header{justify-content:space-between;margin-bottom:10px}.close{background:#edf3f5;color:#38505b;padding:1px 9px;font-size:19px}

.batchBox{margin:0}.panel:has(.batchBox[hidden]):not(:has(.review,.cacheList,.modelList)){display:none}
.panel:has(.modelList){width:350px}
.kit .modelToggle{--accent:#6955a1}
.modelList .modelRow{display:grid;width:100%;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;align-items:center;text-align:left;background:white;color:#26424b;padding:9px 10px;border:1px solid #dfebee;margin:6px 0}
.modelRow span,.modelRow small{grid-column:1;overflow-wrap:anywhere}.modelRow span{font-weight:600}
.modelList small{display:block;color:#63777e;font-size:12px}.modelRow b{grid-column:2;grid-row:1/3;font-size:12px;color:#08756b}
.modelList .modelRow[aria-pressed=true],.modelList .modelRow:hover:enabled{background:#edf9f6;border-color:#9ad0c3}
.modelList .modelRow[aria-pressed=true]{opacity:1;cursor:default}
.modelList .manageModels{margin-top:6px;background:#e8f5f1;color:#10695b;font-size:13px}
.panel:has(.cacheList){width:430px}
${studyCache.css}
.cacheList>small{display:block;color:#607881;font:400 12px/1.7 'Microsoft YaHei',sans-serif}
.refreshNotice{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;width:max-content;max-width:calc(100vw - 28px);padding:10px 14px;pointer-events:auto;background:white;border:1px solid #b6d7d5;box-shadow:0 4px 22px #133a4929;border-radius:12px;font-size:13px}
.refreshNotice button{flex:none}.refreshNotice .later{color:#4b676a;background:transparent;padding:4px}
.kit .cacheToggle{--accent:#a16626}
nav{width:var(--rail,52px);--number-width:calc(var(--rail,52px) - 8px);padding:3px;gap:4px;border-radius:0 10px 10px 0;border-left-color:transparent;box-shadow:0 4px 12px #19384616;clip-path:inset(-16px 0 -16px 0)}
nav>button{font-weight:600;text-wrap:balance}nav>button:not(.compact){flex:none;width:100%;height:44px;padding:4px;line-height:16px;font-size:12px}
nav .chart{gap:4px;contain:layout paint}nav .chart button{font-size:13px;padding-inline:1px}
nav .chart button.slow::before{top:auto;bottom:1px;left:1px}
.chart button.withTime{height:46px;display:grid;align-content:center;justify-items:center;padding:1px;line-height:19px}
.chart button.withTime.slow::before{display:none}
.chart .spent{font:500 11px/16px "Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}
.chart .spent.long,nav[data-slim] .chart .spent{font-size:9px}
.chart .slow .spent{color:#ad5000;background:#fff1d8;border-radius:4px;font-weight:700}
.timeFilter{display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px;margin:12px 0;font-size:13px}
.timeFilter select{font:inherit;padding:4px 7px;border:1px solid #b7d6ce;border-radius:6px;background:white;color:#12665b}
.timeFilter label{display:flex;align-items:center;gap:4px;cursor:pointer}.timeFilter input{accent-color:#12665b}
.timeFilter output{margin-left:auto;color:#526970}
nav[data-slim]{--number-width:calc(var(--rail) - 4px);padding:2px 1px;gap:3px}
nav[data-slim] .chart{gap:3px}nav[data-slim] .chart button{font-size:12px}
nav[data-slim] .chart button.slow::before{width:8px;height:8px}
nav[data-slim] .category{font-size:11px;line-height:14px;padding:4px 0}
nav[data-small]{width:21px;padding:0;border-radius:0 9px 9px 0;border-color:#cbdedc;border-left:0;background:#e3f1ef;box-shadow:0 2px 7px #19384614}
nav[data-small]>.compact{height:40px;border-radius:inherit;background:transparent}
nav[data-small]>.compact:hover{background:#d6ebe6}
nav[data-small]>.compact::before{transform:translateX(-2px) rotate(-45deg)}
nav[data-small][data-edge]{width:16px}
nav[data-small][data-edge]>.compact{height:42px}
@media (prefers-reduced-motion:no-preference){
 nav{animation:navEnter .14s ease-out}nav[data-small]{animation:tabEnter .14s ease-out}
 @keyframes navEnter{from{opacity:.6;transform:translateX(-5px)}}
 @keyframes tabEnter{from{opacity:.6;transform:translateX(-3px)}}
}
.batchToggle{position:relative;overflow:hidden;font-variant-numeric:tabular-nums}
.batchToggle.running{padding-inline:0!important;white-space:pre;font-size:12px;line-height:16px}
.batchToggle.running::after{content:'';position:absolute;inset:auto 0 0;height:3px;background:#8ce2c4;transform:scaleX(var(--progress));transform-origin:left}
@media (hover:hover){
 .chart button:hover{filter:brightness(.95) saturate(1.2)}
 .chart button:hover:not([aria-current]){border-color:#92b8c7}
}
@media (prefers-reduced-motion:no-preference){
 nav>button,.chart button:hover{transition:background-color .16s,color .16s,border-color .14s,filter .14s,box-shadow .16s,transform .14s ease-out}
 .chart button:active{transform:scale(.96);transition-duration:65ms}
 .batchToggle.running::after{transition:transform .2s ease-out}
}
.category{position:sticky;top:0;z-index:1;padding:6px 0 4px;background:white;font-size:12px;font-weight:600;line-height:16px;text-align:center;text-wrap:balance;color:#2c485f}
.panel:has(.review){width:min(1020px,calc(100vw - 72px));top:7vh;--limit:86vh}

.review{container-type:inline-size;color:#294642;font:13px/1.5 'Segoe UI','Microsoft YaHei',sans-serif;font-variant-numeric:tabular-nums;padding:0 5px 4px}
.totals,.counts,.counts>div,.siteRate,.major header,.times{display:flex;align-items:center}
.totals{background:#f1f6f5;border-radius:10px;padding:12px 16px;gap:18px;flex-wrap:wrap}
.siteRate,.counts>div{gap:8px;white-space:nowrap}.siteRate strong{font-size:21px;letter-spacing:-.03em;color:#11695f}
.counts{flex:1;justify-content:space-between;gap:6px 14px;flex-wrap:wrap;border-left:1px solid #d3e2df;padding-left:18px}
.counts b{font-size:16px}.passed{color:#126857}.late{color:#a15e0b}.wrong{color:#af4842}.blank,.overview small{color:#63737d}
.levels{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(155px,100%),1fr));gap:8px 20px;padding:10px 0}
.level{display:grid;grid-template-columns:auto 1fr auto;gap:6px 9px;align-items:center;color:#60716f;--tone:#687782}
.level[data-level="简单"]{--tone:#147663}.level[data-level="中等"]{--tone:#976214}.level[data-level="较难"]{--tone:#ad4545}
.level b,.level strong{color:var(--tone)}.level i{display:block;grid-column:1/-1;height:4px;border-radius:4px;background:#edf1f1}.level i i{background:var(--tone)}
.level{min-width:0;padding:5px 4px;background:transparent;text-align:left}
.level b{display:inline-flex;align-items:center;gap:7px;white-space:nowrap}
.level b:after{content:'';width:6px;height:6px;border-right:1.5px solid;border-bottom:1.5px solid;transform:translateY(-2px) rotate(45deg)}
.level[aria-expanded=true] b:after{transform:translateY(1px) rotate(225deg)}
.level:is(:hover,[aria-expanded=true]){background:color-mix(in srgb,var(--tone) 7%,white)}
.level:focus-visible{outline:2px solid var(--tone)}
.difficultyList{margin:0 0 16px;padding:11px 13px 13px;border:1px solid #d7e5ea;border-radius:10px;background:#f3f7fa}
.difficultyList header{display:flex;align-items:center;gap:9px;margin-bottom:9px;color:#36576a}
.difficultyList b{font-size:14px}.difficultyList small{font-size:12px}
.major{border-top:1px solid #e4eceb;padding:13px 3px 14px}.major:last-child{padding-bottom:2px}
.major header{flex-wrap:wrap;gap:4px 14px;margin-bottom:9px}.major b{font-size:15px}.major strong{font-weight:500;color:#42695f}
.times{margin-left:auto;color:#61716f;gap:5px 16px;flex-wrap:wrap;font-size:12px}.times span{white-space:nowrap}
.review .chart{grid-template-columns:repeat(auto-fill,var(--number-width));overflow:visible}
@container (max-width:810px){.counts{border:0;padding:0;flex-basis:100%}.totals{gap:8px}}
@container (max-width:610px){.times{margin-left:0;flex-basis:100%}.siteRate{flex-wrap:wrap;white-space:normal}.levels{gap:10px 12px;grid-template-columns:repeat(3,minmax(0,1fr))}.level{grid-template-columns:1fr auto;gap:3px 4px}.level strong{grid-row:1;grid-column:2}.level span{grid-column:1/-1;font-size:12px}.levels:has(>:nth-child(4)){grid-template-columns:repeat(2,minmax(0,1fr))}}
@container (max-width:390px){.counts{justify-content:flex-start}.totals{padding:10px}.levels,.levels:has(>:nth-child(4)){grid-template-columns:1fr}.level{grid-template-columns:auto 1fr auto;gap:4px 8px}.level span,.level strong{grid-area:auto}}
`;
const inlineCSS=`
:host{all:initial;color-scheme:only light;overflow-wrap:anywhere}
.sources{display:flex;flex-wrap:wrap;align-items:center;gap:5px 10px;margin-top:5px;color:#496861;font-size:12px}.sources a{color:#116699;text-decoration:underline;overflow-wrap:anywhere}
@media screen and (forced-colors:none){
 :is(textarea,.equation)::-webkit-scrollbar{width:8px!important;height:8px!important;background:transparent!important}
 :is(textarea,.equation)::-webkit-scrollbar-track,:is(textarea,.equation)::-webkit-scrollbar-corner{background:transparent!important;box-shadow:none!important}
 :is(textarea,.equation)::-webkit-scrollbar-thumb{background:rgba(43,47,54,.22)!important;background-clip:padding-box!important;border:3px solid transparent!important;border-radius:999px!important;box-shadow:none!important;min-height:36px;min-width:36px}
 :is(textarea,.equation)::-webkit-scrollbar-thumb:hover{background-color:rgba(43,47,54,.40)!important}
 :is(textarea,.equation)::-webkit-scrollbar-button{display:none!important}
}
:host{font:14px/1.75 'Microsoft YaHei',sans-serif;color:#234348;letter-spacing:normal;text-align:left}*{box-sizing:border-box}button,textarea{font:inherit}button{border:0;border-radius:9px;cursor:pointer;color:#00695e;background:#ecf7f5;padding:5px 12px}button:hover{filter:brightness(.95)}button:disabled{opacity:.75;cursor:wait}.go{background:#006f63;color:white;font-weight:600;white-space:nowrap;line-height:22px;border-radius:18px}.go:before{content:'✦  '}.wait:before,.working:before{content:'';display:inline-block;width:12px;height:12px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;vertical-align:-2px;margin-right:7px;animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.wait:before,.working:before{animation:none}}.summary,article{background:#f1f9f7;padding:12px 16px;border-radius:10px;margin:12px 0}.summary{border-left:3px solid #149786}header,.compose{display:flex;gap:10px;align-items:center;flex-wrap:wrap}strong,b,.status.working{color:#00695e}strong{margin-right:auto}small,time{font-size:12px;color:#546e70;font-variant-numeric:tabular-nums}p{white-space:pre-wrap;margin:4px 0;overflow-wrap:anywhere}.reason{margin:0 0 9px 34px;border-left:2px solid #c2dfda;padding:2px 10px;color:#344e54}.reason b{margin-right:10px}.reason small{margin-right:8px}.compose{margin-top:8px}textarea{flex:1;min-width:130px;resize:vertical;padding:8px 12px;background:white;color:inherit;border-radius:8px;border:1px solid #b7d6d1;line-height:1.6}textarea:focus{outline:2px solid #309989}section{padding:10px 0;border-bottom:1px solid #d2e6e2}.ask{color:#00695e;font-weight:bold}.err{color:#9e4416}.status:empty{display:none}.brief{padding:4px 0;color:#315752;font-size:13px}.marginNote{display:block;text-align:left;padding:2px 0 3px 9px;border-radius:0;border-left:2px solid #1b9888;background:transparent;color:#41615d;font:13px/1.65 'Microsoft YaHei',sans-serif;width:100%}.marginNote:hover{color:#006f62}.marginNote b{color:#007263}.outline{display:block;text-align:left;color:inherit;background:transparent;width:100%;padding:8px 4px;margin:3px 0;border-top:1px solid #d9e8e4;border-radius:0}.outline[aria-pressed=true],button.outline:hover{background:#e0f2ed}.quote{color:#68521e;border-bottom:2px solid #daa449;margin-left:9px}.outline div{margin-top:2px;overflow-wrap:anywhere}.basis{margin:7px 0;padding:6px 0 8px;border-bottom:1px solid #cfe4df;overflow-wrap:anywhere}.basis button{margin-left:6px;font-size:12px;background:#dceeea;padding:2px 8px}.equation,.inline-math{color:#093f41;white-space:normal;overflow-wrap:normal}.equation{display:block;max-width:100%;overflow-x:auto;padding:9px 4px;margin:5px 0;font-size:26px}.inline-math{font-size:21px;line-height:1.4;margin:0 3px}math{font-family:'Cambria Math',math}.equation math{width:max-content;margin:auto}

.go{background:linear-gradient(115deg,#008378ed,#146e99ed);border:1px solid #ffffff70;box-shadow:inset 0 1px #ffffff38,0 3px 9px #125d8124;padding:4px 13px;transition:box-shadow .18s,filter .18s}
:host(fenbi-study-action){display:inline-flex;align-items:center;vertical-align:middle;position:relative;width:94px;min-width:94px;flex:none}
:host(fenbi-study-action) .go{display:inline-flex;align-items:center;justify-content:center;gap:5px;width:94px;height:30px;flex:none;font-size:13px;padding:3px 11px;border-radius:10px;background:linear-gradient(115deg,#087f78,#176e91);box-shadow:inset 0 1px #ffffff36,0 2px 5px #125d811a}
:host(fenbi-study-action) .go:before{margin:0}
.live{display:flex;align-items:center;gap:6px;position:absolute;left:100%;padding-left:7px;max-width:var(--room,0px);overflow:hidden;pointer-events:none;contain:layout paint}
.live .elapsed{min-width:50px;flex:none}.live:has(.elapsed:empty),.live[data-room="none"]{display:none}
:host(fenbi-study-action) small{white-space:nowrap;color:#58717e;line-height:18px}
.elapsed{font:12px/18px 'Segoe UI','Microsoft YaHei',sans-serif;font-variant-numeric:tabular-nums;color:#58717e;white-space:nowrap}.elapsed:empty,:host(fenbi-study-action) small:empty{display:none}
.go:hover:enabled{filter:brightness(1.08);box-shadow:0 4px 12px #146f9238}
.go:focus-visible,button:focus-visible{outline:2px solid #187895;outline-offset:2px}
.summary,article,.brief:not(:empty){background:linear-gradient(115deg,rgba(222,249,244,.78),rgba(238,245,255,.76));border:1px solid #87bfcb60;border-radius:13px;box-shadow:inset 0 1px #fffd,0 4px 14px #1544620a;color:#203e4b}
.followBar,.demoBar{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px}
.followBar strong{font-size:14px;margin-right:0}
.compose{align-items:flex-end;background:#fff;border:1px solid #c4d9da;border-radius:12px;padding:9px 10px;transition:border-color .15s,box-shadow .15s}
.compose:focus-within{border-color:#5caaa4;box-shadow:0 0 0 3px #14877a12}
.compose>textarea{display:block;min-width:min(120px,100%);field-sizing:content;min-height:3.5em;max-height:12em;overflow-y:auto;resize:none;outline:none;border:0;border-radius:0;background:none;padding:2px 3px;line-height:1.6}
.compose>textarea::placeholder{color:#788d92}
.compose .go{margin-left:auto;min-width:76px;border-radius:9px;font-size:13px}
.compose .go:not(.wait):before{content:none}
.compose>.err{order:1;flex-basis:100%;font-size:13px;overflow-wrap:anywhere}
.demoBar{gap:4px 8px;flex:1;min-width:min(100%,152px)}
.demoTools{display:inline-flex;align-items:center;flex-wrap:wrap;max-width:100%;border:1px solid #dfdef2;border-radius:8px;background:#f6f5fe}
.demoBar button{font:12px/20px 'Microsoft YaHei',sans-serif;font-variant-numeric:tabular-nums;color:#57518b;background:transparent;white-space:nowrap;padding:3px 8px;border-radius:7px}
.demoBar button:hover:enabled{background:#e9e7fb;color:#463b91}
.demoBar .demo:not(.wait):before{content:'▶';font-size:9px;margin-right:5px}
.demoTools button+button{position:relative}
.demoTools button+button:before{content:'';position:absolute;left:0;top:6px;bottom:6px;border-left:1px solid #d8d5ed}
.demoBar .status{font-size:12px;color:#627b79}
.demoBar .err{flex-basis:100%;min-width:0;font-size:13px;overflow-wrap:anywhere}
.timeline{container-type:inline-size}
.timeline:not(:empty){margin:8px 0 12px}
.timeline details{position:relative;min-width:0;padding:0 0 1px 20px}
.timeline details:not(:last-child)::before{content:'';position:absolute;left:6px;top:18px;bottom:-18px;border-left:1px solid #afd4cd;pointer-events:none}
.timeline summary{display:flex;align-items:baseline;gap:8px;cursor:pointer;list-style:none;min-height:34px;line-height:22px;padding:7px 3px;color:#415e62}
.timeline summary::-webkit-details-marker{display:none}
.timeline summary::before{content:'';position:absolute;left:2px;top:14px;width:9px;height:9px;box-sizing:border-box;border:2px solid #7eafa7;border-radius:50%;background:white}
.timeline details[open]>summary::before{background:#087c71;border-color:#087c71;box-shadow:0 0 0 3px #0b827115}
.timeline summary:after{content:'';width:6px;height:6px;flex:none;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:translateY(-3px) rotate(45deg);margin-right:4px}
.timeline details[open]>summary:after{transform:rotate(225deg)}
.timeline summary .turnTime,.timeline summary .turnMeta{font:12px/20px 'Segoe UI','Microsoft YaHei',sans-serif;font-variant-numeric:tabular-nums;color:#637c7d}
.timeline summary .turnTime{white-space:nowrap;flex:none}
.timeline summary .turnMeta{margin-left:0}
.timeline summary .ask{flex:1;min-width:0;margin:0;font-size:14px;color:inherit;font-weight:500}
.timeline details:not([open]) .ask{white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
.timeline details[open]>summary,.timeline summary:hover{color:#08695f}.timeline details[open] .ask{font-weight:600}
.timeline .reply{padding:7px 13px 9px;margin:0 0 10px;border-radius:9px;background:#ffffffcf;overflow-wrap:anywhere}
@container (max-width:640px){
 .timeline summary{flex-wrap:wrap;gap:4px 8px}
 .timeline summary .ask{flex-basis:100%;order:1}
 .timeline summary .turnMeta{display:contents}
 .timeline summary .statsToggle{margin-left:auto}
 .timeline summary .turnUsage{order:2;flex-basis:100%}
}
@container (max-width:330px){
 .timeline summary{column-gap:4px;padding-inline:0}
 .timeline summary .removeItem{padding-inline:3px}
 .timeline summary .modelName{max-width:min(30%,max(44px,100% - 156px))}
}
.summary{background:linear-gradient(110deg,#edf9f6,#f8fcfb);border-color:#c6e5dd;border-left:3px solid #158678}
.summary header{gap:6px 9px}
.analysisBody{margin-top:9px;padding-top:8px;border-top:1px solid #cce7e0}
.summary header strong{margin-right:0}
.stemFold,.demoFold{display:inline-flex;align-items:center;gap:8px;background:transparent;padding:2px 4px 2px 0;font-size:14px;white-space:nowrap}
:is(.stemFold,.demoFold):after{content:'';width:6px;height:6px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(45deg) translateY(-2px)}
:is(.stemFold,.demoFold)[aria-expanded=false]:after{transform:rotate(-45deg)}
.demoHome[hidden],.demoBody[hidden],.analysisBody[hidden]{display:none!important}
.demoCard{background:linear-gradient(115deg,#f1f1ff,#fafaff);border:1px solid #d7d9f0;border-left:3px solid #7066bc;border-radius:13px;box-shadow:0 4px 14px #3532690a;margin:14px 0;padding:12px 16px;color:#36385e}
.demoCard .demoFold,.demoCard strong{color:#514797}
.demoBody{margin-top:10px;padding-top:9px;border-top:1px solid #dadcf2}
.demoCaption{font-size:13px;line-height:1.65;color:#49496a;white-space:pre-wrap;overflow-wrap:anywhere}.demoCaption:empty{display:none}
.versions{display:flex;align-items:center;flex-wrap:wrap;gap:7px 9px;font-size:13px}.versions[hidden]{display:none}
.versions .demoTime{font:12px/18px 'Segoe UI','Microsoft YaHei',sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;color:#655f88}.demoTime:empty{display:none}
.versions select{max-width:100%;padding:4px 8px;border-radius:7px;background:white;border:1px solid #c9cbe7;color:#464575;font:inherit}
.again,.removeItem{flex:none;padding:2px 7px;font-size:12px;border-radius:6px;white-space:nowrap}
.again{background:#fff;border:1px solid #b5d9d4}.againError{display:block;font-size:13px;overflow-wrap:anywhere}.againError:empty{display:none}
.removeItem{color:#706262;background:transparent}.removeItem:hover:enabled,.removeItem:focus-visible{color:#a3342e;background:#ffede9}
.demoCaution{display:block;margin-top:8px;color:#896027;font-size:12px}.demoCaution[hidden]{display:none}
.floatAction,.returnDemo{font-size:12px;color:#534995;border:1px solid #c9cbe7;background:#fff;padding:3px 9px;border-radius:7px;white-space:nowrap}
.returnDemo{margin:0 0 10px}.floatAction:before{content:'↗';margin-right:4px}
:host(fenbi-study-float){display:block;width:0;height:0}
.demoWindow{position:fixed;z-index:2147483599;display:flex;flex-direction:column;background:#fff;border:1px solid #accdcb;border-radius:14px;box-shadow:0 12px 44px #123d5033,0 2px 8px #123d5012;width:min(500px,calc(100vw - 20px));height:min(640px,calc(100dvh - 20px));min-width:min(305px,calc(100vw - 20px));min-height:min(245px,calc(100dvh - 20px));max-width:calc(100vw - 20px);max-height:calc(100dvh - 20px);resize:both;overflow:hidden;pointer-events:auto}
.demoWindow.desktop{inset:0;width:100%;height:100%;min-width:0;min-height:0;max-width:none;max-height:none;resize:none;border:0;border-radius:0;box-shadow:none}
.desktop .floatTitle{cursor:default;touch-action:auto;flex-wrap:wrap}
.desktop .floatTitle strong:before{display:none}
.floatTitle{display:flex;align-items:center;flex-wrap:wrap;gap:6px;flex:none;background:#eaf6f4;border-bottom:1px solid #d7eae7;padding:7px 10px;cursor:grab;user-select:none;touch-action:none}
.floatTitle:active{cursor:grabbing}.floatTitle strong{font-size:13px;color:#185d5c;margin-right:auto}.floatTitle strong:before{content:'⠿';margin-right:7px;color:#608883;font-size:16px}
.floatTitle button{background:white;color:#16645f;font-size:12px;padding:4px 8px;white-space:nowrap;border-radius:7px}
.floatTitle button:last-child,.floatTitle button[aria-pressed=true]{background:#11756b;color:#fff}
.floatContent{flex:1;overflow:auto;min-height:0;padding:8px 10px;overscroll-behavior:contain;scrollbar-width:thin;--fs-scene-height:clamp(200px,52dvh,520px)}
.demoWindow.large .versions,.demoWindow.large .demoCaption{display:none}
.demoWindow.large .demoBody{margin:0;padding:0;border:0}
.floatContent .demoCard{background:none;border:0;margin:0;padding:0;box-shadow:none}
.followBar .followFloat{margin-left:auto;border:1px solid #bbdcd4;border-radius:7px;white-space:nowrap;color:#0c6a60;background:#fff;font:12px/20px 'Microsoft YaHei',sans-serif;padding:3px 8px}
.followFloat:before{content:'↗';margin-right:4px}.followFloat[aria-pressed=true]:before{content:'↙'}
.floatContent:has(>.conversation){background:#f4f9f9}
.floatContent>.conversation{display:flex;flex-direction:column;height:100%;min-height:0}
.floatContent .timeline{flex:1;min-height:96px;position:relative;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;margin:0}
.floatContent .timeline:empty:before{content:'可以对照原题，在下方继续提问。';display:block;color:#69827e;text-align:center;font-size:13px;padding-top:24px}
.floatContent .compose{flex:none}.floatContent .compose textarea{max-height:min(12em,28dvh)}
.floatContent .versions{gap:6px}.floatContent .demoCaution{margin:5px 0 0}
.timeline .locate{font-size:12px;padding:5px 9px;white-space:nowrap;color:#256159;background:#fff;border:1px solid #c4ddd7}.timeline .locate{margin-left:8px}
:is(.analysisStats,.demoStats,.turnMeta){display:inline-flex;align-items:center;justify-content:flex-end;gap:6px;margin-left:auto;max-width:100%;text-align:right}
.analysisStats .statsText{min-width:0;line-height:1.5}
.analysisStats .restoreNotice{display:block;color:#815d20;font-size:12px}
.statsToggle{flex:none;background:none;color:#28736d;font-size:12px;padding:2px 4px;white-space:nowrap}
.statsToggle:hover{background:#e1f2ef}
.demoStats .statsToggle{color:#59508e}.demoStats .statsToggle:hover{background:#ebe9fb}
.summary .match{padding:1px 7px;border-radius:6px;white-space:nowrap;font:12px/18px 'Microsoft YaHei',sans-serif;color:#164792;background:#dceaff;font-weight:600;box-shadow:inset 0 0 0 1px #aac9f5}
.summary .match:is(.diff,.unknown){box-shadow:none}.summary .match.diff{color:#924510;background:#ffebd0}.summary .match.unknown{color:#54646c;background:#e8eef1}
.summary .difference{margin-top:9px;padding:6px 10px;border-left:2px solid #db9441;background:#fffbf3;color:#714722;font-size:13px;border-radius:0 6px 6px 0}
${modelBadgeCSS}
.demoCard .modelSource{border-color:#d0d0ee;color:#403d76}
.demoCard .modelRole{background:#e5e4fc;color:#54499f}
.summary strong,article strong,.review summary b{color:#086876}
article{background:#f4f9f9;border-color:#d4e6e6}textarea{background:#ffffffbf;border-color:#accdd9}
.reason,.marginNote{padding:5px 10px;border-radius:2px 8px 8px 2px;border-left:2px solid #64b6ba;background:linear-gradient(100deg,#e4f6f5bb,#edf4fc75);color:#314e5e}
.reason b,.marginNote b{color:#086d79}.brief:not(:empty){padding:6px 10px}.marginNote:hover{background:#d9f3f2}

:host(fenbi-study-pager){display:block;text-align:center;padding:14px 0 24px}button.nextModule{padding:8px 18px;color:#096d65;background:#edf7f5;border:1px solid #c6e4dd;font-size:14px}
:host(fenbi-study-note),:host(fenbi-study-panel){display:block;width:100%}
/* Keep measured space and live controls when an answer scrolls off screen. */
:host(fenbi-study-note)>.summary,:host(fenbi-study-note)>.reason,:host(fenbi-study-panel)>article{content-visibility:auto;contain-intrinsic-block-size:auto 0px}
`;
const inlineStyle=new CSSStyleSheet();inlineStyle.replaceSync(inlineCSS);
let mathModule;
const webPrefs=new Map();
let profiles=studyProfiles.normalize(),profilesLoaded=false,revision=0;
const profileReady=studyProfiles.load().then(value=>revision===0?updateProfiles(value):undefined).catch(()=>{});
async function updateProfiles(value){
 const version=++revision;
 await Promise.all(value.list.map(async({id})=>{
  if(!webPrefs.has(id)){const enabled=await studyWeb.get(id);if(!webPrefs.has(id))webPrefs.set(id,enabled)}
 }));
 if(version!==revision)return;
 profiles=value;profilesLoaded=true;report?.updateBatch?.();report?.syncModels?.();report?.insights?.repaint();
}
function addSources(parent,result){
 if(!result?.web&&!result?.searched)return;
 const line=add(parent,'div',result.searched?'已联网检索':'未收到联网检索记录','sources');
 for(const url of (result.sources||[])){
  try{const u=new URL(url);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)continue;
   const link=add(line,'a',u.hostname.replace(/^www\./,''));link.href=u.href;link.target='_blank';link.rel='noopener noreferrer';link.title=u.href;
  }catch{}
 }
}
function mathText(parent,text,cls=''){
 const p=add(parent,'p','',cls);
 renderInline(p,text,cls!=='ask');
}
function renderInline(p,text,bold=true){
 text=String(text??'');
 let target=p,opening='';
 function plain(value){
  if(!bold){p.append(value);return}
  let start=0;
  for(const m of value.matchAll(/\\\*\\\*|\*\*|\n/g)){
   target.append(value.slice(start,m.index));start=m.index+m[0].length;
   if(m[0]==='\n'){flush();p.append('\n')}
   else if(target===p){opening=m[0];target=document.createElement('strong')}
   else{
    if(target.textContent.trim())p.append(target);
    else p.append(opening,target.textContent,m[0]);
    target=p;
   }
  }
  target.append(value.slice(start));
 }
 // Preserve unmatched markers without extending emphasis into another paragraph.
 function flush(){if(target!==p){p.append(opening,...target.childNodes);target=p}}
 const pattern=/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([^\n]+?)\\\)|(?<![\\$])\$([^$\n]+?)\$(?!\$)/g;
 let end=0;
 for(const m of text.matchAll(pattern)){
  plain(text.slice(end,m.index));end=m.index+m[0].length;
  const block=!!(m[1]||m[2]),formula=(m[1]||m[2]||m[3]||m[4]).trim();
  const node=add(target,'span','',block?'equation':'inline-math');
  try{katex.render(formula,node,{displayMode:block,output:'mathml',trust:false,throwOnError:true,maxSize:12,maxExpand:500,strict:'ignore'})}
  catch{node.textContent=m[0]}
 }
 plain(text.slice(end));flush();
}
const commonStyle=new CSSStyleSheet();commonStyle.replaceSync(design);
function root(tag){const host=document.createElement(tag),shadow=host.attachShadow({mode:'closed'});shadow.adoptedStyleSheets=[tag==='fenbi-study-lite'?commonStyle:inlineStyle];return {host,shadow}}
function add(parent,tag,text='',cls=''){const el=document.createElement(tag);el.textContent=text;el.className=cls;parent.append(el);return el}
function button(parent,text,fn,cls=''){const b=add(parent,'button',text,cls);b.type='button';b.onclick=e=>{e.stopPropagation();if(e.isTrusted)fn()};return b}
function split(stem,marked){
 const blocks=[...stem.querySelectorAll('p')].map(txt).filter(Boolean);
 const source=marked?[marked]:blocks.length&&blocks.join('').replace(/\s/g,'')===txt(stem).replace(/\s/g,'')?blocks:[txt(stem)];
 return source.flatMap(s=>s.match(/[^。！？!?\n]+[。！？!?]*[”’」』）】]*/gu)||[]).map(s=>s.trim()).filter(Boolean).map((text,i)=>({n:i+1,text}));
}
function optionRows(stem){return [...stem.closest('.question-choice-container').querySelectorAll('.choice-radio,.choice-checkbox')]}
function isQuantity(card){
 const topic=txt(card.querySelector('[id^="section-keypoint-"]')).replace(/\s/g,'');
 const category=txt(card.querySelector('.title-left'))+' '+topic;
 return /数量关系|数学运算|数字推理|工程问题|行程问题|经济利润问题|排列组合问题|容斥问题|溶液问题|牛吃草问题|几何问题|年龄问题|最值问题/.test(category)||/专项智能练习[（(](数量关系|数学运算|数字推理)/.test(document.title.replace(/\s/g,''));
}
function imageSource(img,label){
 const candidates=[img.currentSrc,img.src,img.getAttribute('src')].filter(Boolean);
 // Reuse decoded pixels when the browser permits it, including page-local blob URLs.
 try{
  const canvas=document.createElement('canvas'),scale=Math.min(1,2000/Math.max(img.naturalWidth,img.naturalHeight));
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
  const png=canvas.toDataURL('image/png');if(png.startsWith('data:image/png;base64,')&&png.length<9000000)return png;
 }catch{ /* Cross-origin images are read by the extension worker below. */ }
 for(const value of candidates){try{
  const u=new URL(value,document.baseURI);
  if(['fb.fbstatic.cn','fb.fenbike.cn'].includes(u.hostname)&&['http:','https:'].includes(u.protocol)&&!u.port&&!u.username&&!u.password){u.protocol='https:';return u.href}
 }catch{}}
 const src=new URL(candidates[0],document.baseURI);
 throw Error(`${label}的来源暂不支持（${src.hostname||src.protocol}），未发送本题。`);
}
const imageNodes=new WeakMap();
function readPart(el,place,images){
 if(!el)return '';
 if(!el.querySelector('img,table'))return txt(el);
 function walk(n){
  if(n.nodeType===3)return n.data;
  if(n.nodeType!==1||n.matches('script,style,button,input,.input-radio,.input-checkbox,fenbi-study-note,fenbi-material-note,[hidden]'))return '';
  if(n.localName==='br')return '\n';
  if(n.localName==='img'){
   if(images===null)return '【图片未附】';
   const label=place+'图'+(images.length+1),src=n.currentSrc||n.src;
   if(!src||!n.complete||!n.naturalWidth)throw Error(label+'尚未加载，请等图片显示后重试。');
   const formula=[src,n.src].some(value=>value&&new URL(value,document.baseURI).pathname.replace(/\/$/,'')==='/api/planet/accessories/formulas');
   const item={label,src:imageSource(n,label),formula};images.push(item);imageNodes.set(item,n);return '【'+label+'】';
  }
  return Array.from(n.childNodes,walk).join('')+(n.matches('p,div,li,tr')?'\n':n.matches('td,th')?'\t':'');
 }
 return walk(el).trim();
}
function groupFor(card){
 const parent=card.closest('.resizable-container');
 if(parent&&card.closest('.right-section,.right,.questions-container')){
  const left=parent.querySelector(':scope > .left app-materials,:scope > .left app-material,:scope > .left .materials-container');
  if(left)return left;
 }
 return card.querySelector('app-materials,app-material')||null;
}
function materialNodes(group){
 const items=[...group.querySelectorAll('.material-content')].filter(e=>!e.parentElement.closest('.material-content'));
 if(items.length)return items;
 return [...group.querySelectorAll('app-format-html')].filter(e=>!e.closest('.ti-container .question-choice-container'));
}
function getMaterial(group,images){
 const nodes=materialNodes(group);
 if(!nodes.length)throw Error('共用材料尚未显示，请展开材料后重试。');
 return nodes.map((el,i)=>{
  if(images&&el.querySelector('canvas,math'))throw Error('材料含暂不支持的画布或 MathML，未发送本题。');
  const text=readPart(el,'材料',images);
  if(!text)throw Error('材料内容为空，等材料加载后再试。');
  return {part:i+1,paragraphs:text.split(/\n+/).map(x=>x.trim()).filter(Boolean).map((text,j)=>({n:j+1,text}))};
 });
}
let foldPrevious=true,foldRevision=0;
chrome.storage.local.get('foldPrevious').then(v=>{
 if(!foldRevision)foldPrevious=v.foldPrevious!==false;
}).catch(()=>{});
chrome.storage.onChanged.addListener((changes,area)=>{
 if(area==='local'&&changes.foldPrevious){foldRevision++;foldPrevious=changes.foldPrevious.newValue!==false}
});
function appendTurn(log,{text,answer,askedAt,source,elapsed,citation},remove,card){
 const turn=document.createElement('details'),summary=add(turn,'summary');turn.open=true;
 if(Number.isFinite(askedAt.getTime())){
  const when=add(summary,'time',askedAt.toTimeString().slice(0,5),'turnTime');
  when.dateTime=askedAt.toISOString();when.title=askedAt.toLocaleString('zh-CN');
 }
 mathText(summary,text,'ask');
 const meta=add(summary,'span','','turnMeta'),usage=add(meta,'span','','turnUsage');
 // Older turns stored a combined upload summary and duration in elapsed.
 const seconds=source?.time||/(\d+(?:\.\d+)?\s*秒)\s*$/.exec(elapsed||'')?.[1];
 studyTokens.show(usage,seconds?'耗时 '+seconds:'',source?.usage);
 statsControls(meta,usage,card,turn);
 modelBadge(summary,source?.model);
 if(remove)button(summary,'删除',()=>remove(turn),'removeItem').setAttribute('aria-label','删除这条追问和回答');
 const reply=add(turn,'div','','reply');
 if(citation)add(reply,'p',citation,'basis');
 mathText(reply,answer);addSources(reply,source);
 // Only a successful answer folds the immediately preceding turn in this conversation.
 const previous=log.lastElementChild;
 if(foldPrevious&&previous)previous.open=false;
 log.append(turn);return turn;
}
function showEvidence(summary,group,d,material,images){
 const row=add(summary,'div','','basis');add(row,'strong','材料依据　');renderInline(add(row,'span'),d.basis||'');
 if(!group)return;
 const evidence=materialEvidence(materialNodes(group),material,images,imageNodes,d);
 if(evidence)button(row,'定位材料',evidence.locate).title='依次查看本题使用的材料';
 return evidence;
}

function answerKey(value,q){
 if(Array.isArray(value))value=value.join('');
 if(q.type==='判断题')return studyJudgement.key(value);
 if(typeof value!=='string')return '';
 let key=value.normalize('NFKC').toUpperCase().replace(/^\s*(?:正确答案|答案)\s*:?/,'').replace(/[\s、,;，]+/g,'');
 if(!/^[A-Z]+$/.test(key)||[...key].some(k=>!q.options.some(o=>o[0]===k)))return '';
 key=[...new Set(key)].sort().join('');
 return q.type==='多选题'||key.length===1?key:'';
}
function fenbiReference(card,q){
 const info=card.querySelector('app-solution-overall');
 const answer=q.type==='判断题'?studyJudgement.read(info):answerKey(stable(info?.querySelector('.correct-answer')),q);
 const section=card.querySelector('[id^="section-solution-"]')?.cloneNode(true);
 let explanation='';
 if(section){
  section.querySelectorAll('[id^="section-"],.result-common-section-head,app-discussion-preview,app-solution-note,app-solution-video,[class*="comment"],[class*="discussion"],.your-answer,button,script,style,textarea,input,iframe,video').forEach(el=>el.remove());
  for(const el of section.querySelectorAll('img,canvas,svg'))el.replaceWith('【图略】');
  for(const el of section.querySelectorAll('p,br,li,div,tr'))el.after('\n');
  explanation=stable(section).replace(/\s+/g,' ').replace(/^解析\s*[:：]?\s*/,'').trim();
  if(/^(?:暂无解析|暂无|加载中[.…]*|loading|【图略】)$/i.test(explanation))explanation='';
  if(explanation.length>5000)explanation=explanation.slice(0,3500)+'【中间省略】'+explanation.slice(-1400);
 }
 return answer||explanation?{answer,explanation}:null;
}
function showComparison(head,summary,reference,lesson,q,card){
 const judge=q.type==='判断题';
 const badge=add(head,'span');
 let previous,note;
 function update(){
  const answer=judge?studyJudgement.read(card.querySelector('app-solution-overall')):reference?.answer;
  if(judge&&previous===answer)return;
  previous=answer;
  note?.remove();
  note=compare(badge,summary,judge?{answer,explanation:reference?.explanation}:reference,lesson,q);
 }
 update();
 return judge?update:null;
}
function compare(badge,summary,reference,lesson,q){
 const check=lesson.comparison,ai=answerKey(lesson.independentAnswer,q);
 const official=reference?.answer||(q.type!=='判断题'&&reference?.explanation?answerKey(check?.referenceAnswer,q):'');
 const text=v=>typeof v==='string'?v.trim():'';
 const mismatch=!!(reference&&ai&&official&&ai!==official);
 const conflict=mismatch||!!(reference&&(q.type!=='判断题'||official&&ai)&&check?.status==='different'&&text(check.difference));
 const local=q.type==='判断题'&&reference?.answer&&(!check?.status||check.status==='unknown');
 const agreed=!conflict&&ai&&ai===official&&(local||check?.status==='same');
 badge.textContent=conflict?'不一致':agreed?'一致':'未核对';
 badge.className='match'+(conflict?' diff':agreed?'':' unknown');
 const pair=ai&&official?`AI 初判 ${ai} · 粉笔 ${official}`:'';
 badge.title=!reference?'未读取到粉笔答案或解析':(pair||'缺少可核对的答案')+(pair&&(local||!reference.explanation)?'（仅核对选项）':'');
 if(!conflict)return;
 const note=add(summary,'div','','difference');
 if(pair)add(note,'b',pair);
 const reason=text(check?.difference),preference=text(check?.preference);
 if(!local||reason||preference)mathText(note,[reason,preference&&'倾向：'+preference].filter(Boolean).join('\n')||'模型未说明分歧原因和最终倾向。');
 return note;
}
function extract(card,stem,images,shared){
 return readModule(card,()=>extractVisible(card,stem,images,shared));
}
function extractVisible(card,stem,images,shared){
 if(!stem)throw Error('题干尚未加载完整。');
 const rows=optionRows(stem);
 if(card.querySelector('.question-choice-container canvas,.question-choice-container math'))throw Error('暂不支持画布或 MathML 题目。');
 const group=groupFor(card);
 if(!group&&card.closest('.resizable-container')?.querySelector('.left .left-section'))throw Error('材料尚未加载完整，未发送本题。');
 if(shared&&shared.group!==group)throw Error('材料已切换，未发送本题。');
 if(shared)images.push(...shared.images);
 const related=group?{material:shared?.material??getMaterial(group,images),number:txt(card.querySelector('.title-index'))}:{};
 const bodyText=readPart(stem,"题干",images);if(!bodyText)throw Error('未读取到题干文字，请检查题干是否已显示。');
 const title=txt(card.querySelector('.title-left'));
 const judge=/判断题|是非题/.test(title)||rows.some(r=>r.querySelector('.input-radio.true,.input-radio.false'));
 const multi=/多选题|多项选择|不定项选择/.test(title)||rows.some(r=>r.matches('.choice-checkbox'));
 const type=judge?'判断题':multi?'多选题':'单选题';
 if(judge?rows.length!==2:rows.length<4||rows.length>26)throw Error('当前读到 '+rows.length+' 个选项，请在'+type+'加载完整后重试。');
 const options=rows.map((row,i)=>{
  const key=String.fromCharCode(65+i),marker=row.querySelector('.input-radio,.input-checkbox');
  if(judge){
   const truth=marker?.matches('.true')?'正确':marker?.matches('.false')?'错误':txt(row.querySelector('.input-text,app-format-html'));
   if(truth!==(i?'错误':'正确'))throw Error('判断题正误选项尚未识别完整，请重试。');
   return key+' '+truth;
  }
  const label=txt(marker).normalize('NFKC').replace(/[.、:：]$/,'').trim();
  if(label!==key)throw Error('未识别第 '+(i+1)+' 个选项的标号，请检查题目排版。');
  const body=row.querySelector('img')?readPart(row,key+'项',images):txt(row.querySelector('.input-text'))||txt(row.querySelector('app-format-html'));
  if(!body)throw Error('未读取到 '+key+' 项的正文，可能是特殊排版或内容尚未显示。');
  return key+' '+body;
 });
 const topic=stable(card.querySelector('[id^="section-keypoint-"]')).replace(/^考点\s*/,'');
 const isFigureReasoning=/图形推理|图推专项|图形规律|图形分类|图形折叠|立体拼合|六面体折叠/.test(title+topic)||
  (!topic&&/图形推理|图推专项/.test(document.title))||
  /使.{0,15}呈现.{0,6}规律|填入问号处.{0,20}规律|将下列.{0,5}图形分为两类/.test(bodyText);
 return {...related,type,isFigureReasoning,quantity:!judge&&isQuantity(card),sentences:split(stem,stem.querySelector("img")?bodyText:null),options};
}
async function batchRequest(message,signal,prefs){
 if(!message.question?.animation){
  const custom=prefs??await studyPrompts.request(message.action==='review'?'review':message.question.followup?'follow':'single');
  if(Object.keys(custom).length)message.prompts=custom;
 }
 return new Promise((resolve,reject)=>{
  signal.throwIfAborted();
  const port=chrome.runtime.connect({name:'study-batch'});
  const cancel=()=>finish(null,signal.reason);
  function finish(value,error){
   signal.removeEventListener('abort',cancel);
   try{port.disconnect()}catch{/* The old extension port may already be gone. */}
   if(error)reject(error);else resolve(value);
  }
  signal.addEventListener('abort',cancel,{once:true});
  port.onMessage.addListener(value=>finish(value));
  port.onDisconnect.addListener(()=>{
   let message;
   try{message=chrome.runtime.lastError?.message}catch{message=studyCache.refreshMessage}
   finish(null,Error(message||'本机助手连接中断，请重试。'));
  });
  try{port.postMessage(message)}catch(e){finish(null,e)}
 });
}
// Anchor beside the type, never in Fenbi's right-hand tool group.
function placeAction(card,host){
 const index=card.querySelector('.title-index');
 const left=index?.closest('.title-left')||card.querySelector('.title-left');
 const type=(left||index?.closest('.title')||card).querySelector('.title-type-name,.title-type');
 const anchor=type||index;
 if(anchor){
  if(anchor.nextElementSibling!==host)anchor.after(host);
 }else if(left&&host.parentElement!==left)left.append(host);
}
const sourceStyle=new CSSStyleSheet();
sourceStyle.replaceSync(':host{font:12px/1.6 "Microsoft YaHei",sans-serif;color:#647789;overflow-wrap:anywhere;user-select:text;text-align:left}');
const sources=new Map();
const pagePrefs={sourceAtTop:true,hideAnswerCard:true,foldSolution:true,autoOpenAI:true,moduleOnly:false,reviewTimeDetails:false};
const pageValue=(key,value)=>(key==='moduleOnly'||key==='reviewTimeDetails')?value===true:value!==false;
function discardSource(card){
 const prev=sources.get(card);if(!prev)return;
 prev.origin.removeAttribute('data-fs-lite-original-source');prev.host.remove();sources.delete(card);
}
function syncSources(active){
 const cards=new Set(active&&pagePrefs.sourceAtTop?document.querySelectorAll('.ti-container'):[]);
 for(const card of sources.keys())if(!cards.has(card))discardSource(card);
 for(const card of cards){
  const origin=card.querySelector('[id^="section-source-"]'),stem=card.querySelector(stemSel);
  const text=stable(origin?.querySelector('.content')||origin).replace(/^来源[：:\s]*/,'');
  let entry=sources.get(card);
  if(entry&&entry.origin!==origin){discardSource(card);entry=null}
  if(!text||!stem){discardSource(card);continue}
  if(!entry){
   const host=document.createElement('fenbi-study-source'),shadow=host.attachShadow({mode:'closed'});
   shadow.adoptedStyleSheets=[sourceStyle];
   entry={host,origin,value:add(shadow,'span')};sources.set(card,entry);
  }
  if(entry.value.textContent!==text)entry.value.textContent=text;
  if(stem.previousElementSibling!==entry.host)stem.before(entry.host);
  if(!origin.hasAttribute('data-fs-lite-original-source'))origin.setAttribute('data-fs-lite-original-source','');
 }
}
// Fenbi keeps the text mounted. The active down arrow means already collapsed.
const solutions=new Map(),manualSolutions=new Set();
let prefsReady=false,solutionPath='';
const collapsed=toggle=>toggle.classList.contains('toggle-btn-active');
// Capture intent even when Fenbi replaces the button between scans.
window.addEventListener('click',e=>{
 if(!e.isTrusted||!pagePrefs.foldSolution||!isSolutionPage())return;
 const toggle=e.target.closest?.('.ti-container .result-common-container > .toggle-btn');
 if(!toggle)return;
 const box=toggle.parentElement,section=box.querySelector('[id^="section-solution-"]');
 if(!section)return;
 if(solutionPath!==solutionKey()){manualSolutions.clear();solutionPath=solutionKey()}
 const id=section.id,first=!manualSolutions.has(id),guarded=box.hasAttribute('data-fs-lite-fold');
 manualSolutions.add(id);box.removeAttribute('data-fs-lite-fold');solutions.delete(toggle);
 if(!first||(!guarded&&!collapsed(toggle)))return;
 // If the native panel was already open under the CSS guard, don't close it.
 if(!collapsed(toggle))e.stopImmediatePropagation();
 // A late native reset can undo the first expansion. Retry once, never after
 // another user click, a preference change, or navigation to another paper.
 const path=solutionKey();
 function cancel(next){
  if(next.isTrusted&&next.target.closest?.('.result-common-container')?.querySelector('[id^="section-solution-"]')?.id===id)finish();
 }
 function finish(){clearTimeout(timer);window.removeEventListener('click',cancel,true)}
 const timer=setTimeout(()=>{
  finish();
  if(path!==solutionKey()||!manualSolutions.has(id)||!pagePrefs.foldSolution)return;
  const current=document.getElementById(id)?.closest('.result-common-container')?.querySelector(':scope > .toggle-btn');
  if(current&&collapsed(current))current.click();
 },350);
 window.addEventListener('click',cancel,true);
},true);
function syncPage(active){
 syncSources(active);
 document.documentElement.toggleAttribute('data-fs-lite-hide-card',active&&pagePrefs.hideAnswerCard);
 if(!prefsReady)return;
 const fold=active&&pagePrefs.foldSolution;
 if(!fold||solutionPath!==solutionKey())manualSolutions.clear();
 solutionPath=solutionKey();
 for(const [toggle,entry] of solutions){
  const same=toggle.isConnected&&entry.box===toggle.parentElement&&entry.id===entry.box.querySelector('[id^="section-solution-"]')?.id;
  if(fold&&same&&entry.path===solutionPath)continue;
  solutions.delete(toggle);
  entry.box.removeAttribute('data-fs-lite-fold');
  if(!fold&&same&&entry.restore&&collapsed(toggle))toggle.click();
 }
 if(!fold)return;
 for(const toggle of document.querySelectorAll('.ti-container .result-common-container > .toggle-btn')){
  if(solutions.has(toggle))continue;
  const box=toggle.parentElement,id=box.querySelector('[id^="section-solution-"]')?.id;
  if(!id||manualSolutions.has(id))continue;
  // An exam may contain 150 instances of the native component. Do not
  // dispatch a framework click for each. The first real click lifts the guard.
  const entry={path:solutionPath,id,box,restore:standalone()&&!collapsed(toggle)};
  solutions.set(toggle,entry);
  box.setAttribute('data-fs-lite-fold','');
  if(entry.restore)toggle.click();
 }
}
const changedPrefs=new Set();
function withPaper(read){return report?.withPaper?report.withPaper(read):read()}
const refreshPage=()=>withPaper(()=>syncPage(isSolutionPage()));
chrome.storage.local.get(Object.keys(pagePrefs)).then(values=>{
 for(const key of Object.keys(pagePrefs))if(!changedPrefs.has(key))pagePrefs[key]=pageValue(key,values[key]);
}).catch(()=>{}).finally(()=>{prefsReady=true;refreshPage();if(pagePrefs.moduleOnly)report?.resetModules();if(pagePrefs.reviewTimeDetails)refreshTimeDisplay();resumeNearby()});
chrome.storage.onChanged.addListener((changes,area)=>{
 if(area!=='local')return;
 for(const key of Object.keys(pagePrefs))if(changes[key]){
  changedPrefs.add(key);pagePrefs[key]=pageValue(key,changes[key].newValue);
 }
 if(changes.moduleOnly)report?.resetModules();
 if(changes.reviewTimeDetails)refreshTimeDisplay();
 if(changes.sourceAtTop||changes.foldSolution||changes.hideAnswerCard)refreshPage();
 if(changes.autoOpenAI)resumeNearby();
});
// Fenbi can reuse the same stem and card nodes for a different set of choices.
// Only compute the detailed fingerprint for questions with a request or answer.
function questionKey(stem,group){
 const nodes=[stem,...optionRows(stem),...(group?materialNodes(group):[])];
 return JSON.stringify(nodes.map(el=>[stable(el),...[...el.querySelectorAll('img')].map(img=>img.getAttribute('src'))]));
}
// Compensate only for movement left over after native scroll anchoring.
// Read and restore within the same task, never after the user has scrolled.
const scrollRemainder=new WeakMap();
function holdReadingPosition(card,focusCard){
 if(!report||card.getBoundingClientRect().top>=innerHeight)return;
 // Prefer the selected question when it is still visible, including when the
 // previous question's tail occupies the top of the viewport.
 const preferred=focusCard||report.byNumber.get(report.selected);
 let anchor,top,score=Infinity;
 const candidates=new Set(focusCard?[]:report.nearby.keys());if(preferred)candidates.add(preferred);
 for(const c of candidates){
  const rect=c.getBoundingClientRect();
  if(!rect.height||rect.bottom<=60||rect.top>=innerHeight)continue;
  const stem=mounted.get(c)?.stem||c,box=stem.getBoundingClientRect();
  const visible=box.bottom>60&&box.top<innerHeight;
  const distance=Math.max(0,rect.top-innerHeight/2,innerHeight/2-rect.bottom);
  const rank=(visible?0:innerHeight)+(c===preferred?0:1)+distance;
  if(rank<score){anchor=stem;top=box.top;score=rank}
 }
 if(!anchor||(!card.contains(anchor)&&!(card.compareDocumentPosition(anchor)&Node.DOCUMENT_POSITION_FOLLOWING)))return;
 // Measure a glyph, since annotation spacing can change the first line's baseline.
 const text=document.createTreeWalker(anchor,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.data.trim()?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}).nextNode();
 let marker=anchor;
 if(text){const range=new Range(),start=text.data.search(/\S/);range.setStart(text,start);range.setEnd(text,start+1);if(range.getBoundingClientRect().height)marker=range}
 top=marker.getBoundingClientRect().top;
 const scroll=[];
 for(let el=anchor.parentElement;el&&el!==document.scrollingElement;el=el.parentElement){
  if(el.contains(card)&&el.scrollHeight>el.clientHeight&&/auto|scroll/.test(getComputedStyle(el).overflowY))scroll.push(el);
 }
 scroll.push(document.scrollingElement);
 const before=scroll.map(el=>el.scrollTop);
 return ()=>{
  for(const [index,el] of scroll.entries()){
   const previous=scrollRemainder.get(el);
   const carry=previous?.anchor===anchor&&previous.y===before[index]?previous.error:0;
   const delta=marker.getBoundingClientRect().top-top+carry;
   if(Math.abs(delta)>=.5/devicePixelRatio)el.scrollBy({top:delta,behavior:'instant'});
   const error=marker.getBoundingClientRect().top-top+carry;
   if(Math.abs(error)<1){scrollRemainder.set(el,{anchor,y:el.scrollTop,error});break}
   scrollRemainder.delete(el);
  }
 };
}
let paperCache,cacheFrame;
// Reuse the existing preference for analysis, review, demo and follow-up details.
let statsFolded=false,statsChanged=false;
function syncStats(group){
 const {details,toggle}=group;
 details.hidden=statsFolded;
 toggle.textContent=statsFolded?'展开详情':'收起详情';
 toggle.setAttribute('aria-expanded',String(!statsFolded));
}
function setStatsFolded(value){
 statsChanged=true;
 if(statsFolded===value)return;
 statsFolded=value;
 if(report?.statsGroup)syncStats(report.statsGroup);
 for(const state of mounted.values()){
  if(state.statsGroup)syncStats(state.statsGroup);
  state.requestStats?.forEach(syncStats);
 }
}
chrome.storage.local.get('analysisStatsFolded').then(pref=>{
 if(!statsChanged)setStatsFolded(pref.analysisStatsFolded===true);
}).catch(()=>{});
chrome.storage.onChanged.addListener((changes,area)=>{
 if(area==='local'&&changes.analysisStatsFolded)setStatsFolded(changes.analysisStatsFolded.newValue===true);
});
function statsControls(group,details,card,owner){
 const toggle=button(group,'',async()=>{
  const anchor=card||report?.byNumber.get(report.selected);
  const restore=anchor&&holdReadingPosition(anchor,anchor);
  setStatsFolded(!statsFolded);restore?.();
  try{await chrome.storage.local.set({analysisStatsFolded:statsFolded})}
  catch(e){if(!needsRefresh(e))toggle.title='未能保存偏好，本次切换仅在当前页面生效。'}
 },'statsToggle');
 toggle.title='同步展开或收起分析、复盘、演示和追问详情';
 const controls={details,toggle};
 if(owner){
  const state=mounted.get(card);
  (state.requestStats??=new Map()).set(owner,controls);
 }
 syncStats(controls);
 return controls;
}
function analysisStats(parent,card,restored,images,time,usage,byNumber=false,groupSize){
 const group=add(parent,'span','','analysisStats'),details=add(group,'span','','statsText');
 const label=add(details,'time');
 if(byNumber)add(details,'small','已按试卷和题号恢复，内容未完全核对。','restoreNotice');
 const pictures=images.length&&'识别到 '+images.length+' 张图';
 const combined=Number.isSafeInteger(groupSize)&&groupSize>1;
 const duration=combined?groupSize+' 题合计'+(time?'用时 '+time:''):time&&'分析用时 '+time;
 function updateCache(status){
  if(controls.status===status)return;
  controls.status=status;
  studyTokens.show(label,[status,pictures,duration].filter(Boolean).join(' · '),usage);
  const help=[];
  if(status==='本题已缓存')help.push(restored?'这次直接读取了本机保存的分析，没有再次调用 AI。':'分析已保存在这台电脑上，下次打开本题可以直接查看。');
  if(pictures)help.push('追问或生成演示时会再次发送这些图片。');
  help.push(combined?'耗时和 Token 是这 '+groupSize+' 道题共用一次请求的总数，各题显示同一份统计，请勿重复相加。':'Token 是 AI 处理内容的计量单位。这里显示的是生成这份分析时的用量。');
  label.title=[...help,label.title].filter(Boolean).join('\n');
 }
 const controls=statsControls(group,details,card);
 controls.updateCache=updateCache;
 updateCache(restored?'本题已缓存':'正在缓存');
 return controls;
}
// A manual selection always wins over late batch results and nearby cache restores.
const materialSelection=new WeakMap();
let floatingCard;
// Move the entire live card, including its nested shadow roots. The destination
// owns its styles and animation clock, while the original tab owns the data.
function floatCard(state,number,home,content,onChange,kind='演示'){
 const follow=kind==='追问',key=follow?'dockFollow':'dock';
 if((!follow&&!state.motion)||state[key])return;
 floatingCard?.();
 const {host,shadow}=root('fenbi-study-float');
 const pane=add(shadow,'div','','demoWindow'),bar=add(pane,'div','','floatTitle');
 const title='第 '+number+' 题 · '+kind;
 pane.setAttribute('role','region');pane.setAttribute('aria-label',title);
 const label=add(bar,'strong',title);
 const retry=button(bar,'独立窗口',openPopup);
 retry.title='若被拦截，请允许本站弹出窗口后重试';retry.hidden=true;
 if(!follow){
  let large=false;
  const expand=button(bar,'大画面',()=>{
   large=!large;
   if(large&&state.demoFolded)onChange(true);
   pane.classList.toggle('large',large);
   expand.setAttribute('aria-pressed',String(large));
   expand.textContent=large?'还原布局':'大画面';
   stage.scrollTop=0;fit();
  });
  expand.setAttribute('aria-pressed','false');
  expand.title='收起版本和说明，为动画留出更多空间';
 }
 button(bar,'定位题目',()=>{window.focus?.();state.stem.scrollIntoView({block:'center'})});
 button(bar,'放回题内',dock);
 const stage=add(pane,'div','','floatContent');
 let desktop,observer,inline=false,x,y,drag,resizeFrame=0;
 state[key]=floatingCard=dock;
 window.addEventListener('pagehide',dock);
 // Screen work area uses CSS pixels and already excludes the taskbar.
 const screen=window.screen;
 const width=Math.min(follow?560:620,Math.max(280,screen?.availWidth?screen.availWidth-32:innerWidth));
 const height=Math.min(follow?600:720,Math.max(240,screen?.availHeight?screen.availHeight-96:innerHeight));
 // Request the window during the click, before the browser consumes user activation.
 try{
  if(window.documentPictureInPicture?.requestWindow){
   window.documentPictureInPicture.requestWindow({width,height}).then(attachDesktop,openPopup);
  }else openPopup();
 }catch{openPopup()}
 function openPopup(){
  if(state[key]!==dock||desktop)return;
  let win;
  try{
   win=window.open?.('about:blank','_blank','popup=yes,resizable=yes,width='+width+',height='+height);
   if(win)win.opener=null;
  }catch{win?.close();win=null}
  if(win)attachDesktop(win);else showInline();
 }
 function attachDesktop(win){
  if(state[key]!==dock){win.close();return}
  try{
   if(win.closed)throw Error();
   const doc=win.document;
   doc.title=title+' · 粉笔精读';doc.documentElement.lang='zh-CN';
   doc.body.style.margin='0';
   const container=doc.createElement('fenbi-study-float');
   const layer=container.attachShadow({mode:'closed'});
   try{
    const sheet=new win.CSSStyleSheet();sheet.replaceSync(inlineCSS);
    layer.adoptedStyleSheets=[sheet];
   }catch{
    const style=doc.createElement('style');style.textContent=inlineCSS;layer.append(style);
   }
   doc.body.append(container);
   const next=new win.ResizeObserver(scheduleFit);
   win.addEventListener('pagehide',dock);
   if(inline){
    stopResizing();inline=false;
    bar.onpointerdown=bar.onpointermove=bar.onlostpointercapture=bar.onpointercancel=bar.onkeydown=null;
    bar.removeAttribute('tabindex');bar.removeAttribute('aria-label');
   }
   desktop=win;observer=next;retry.hidden=true;label.textContent=title;
   bar.title='拖动系统标题栏移动整个窗口，拖动边缘或四角调整大小';
   pane.classList.add('desktop');pane.style.left=pane.style.top='';
   layer.append(pane);host.remove();
   mountWindow();
  }catch{
   if(desktop===win)stopResizing();
   win.removeEventListener('pagehide',dock);desktop=null;win.close();
   showInline();
  }
 }
 function mountWindow(){
  stage.append(content);onChange(true);state.syncVisuals();
  observer.observe(stage);observer.observe(content);fit();
 }
 function showInline(){
  if(inline||state[key]!==dock)return;
  inline=true;shadow.append(pane);pane.classList.remove('desktop');
  label.textContent=title+' · 页内小窗';retry.hidden=!window.open;
  bar.title='拖动标题栏移动，拖动右下角调整大小';
  bar.tabIndex=0;bar.setAttribute('aria-label',title+'，用方向键移动小窗');
  document.body.append(host);
  x=innerWidth-pane.offsetWidth-65;y=72;
  enableDrag();
  observer=new ResizeObserver(scheduleFit);window.addEventListener('resize',scheduleFit);
  mountWindow();
 }
 function scheduleFit(){
  if(!resizeFrame&&state[key]===dock)resizeFrame=(desktop||window).requestAnimationFrame(()=>{
   resizeFrame=0;fit();
  });
 }
 function stopResizing(){
  observer?.disconnect();window.removeEventListener('resize',scheduleFit);
  if(resizeFrame)(desktop||window).cancelAnimationFrame(resizeFrame);
  resizeFrame=0;
 }
 function fit(){
  if(state[key]!==dock)return;
  const canvasHeight=!follow&&state.motion?.canvasHeight;
  if(canvasHeight&&stage.clientHeight){
   // Keep a usable canvas even when a long explanation needs scrolling.
   const floor=Math.min(320,Math.max(200,Math.round(stage.clientHeight*.48)));
   const room=Math.max(floor,stage.clientHeight-16-content.offsetHeight+canvasHeight);
   if(Math.abs(room-canvasHeight)>1)stage.style.setProperty('--fs-scene-height',room+'px');
  }
  if(!inline)return;
  x=Math.max(8,Math.min(x,innerWidth-pane.offsetWidth-12));
  y=Math.max(8,Math.min(y,innerHeight-pane.offsetHeight-12));
  pane.style.left=x+'px';pane.style.top=y+'px';
 }
 function enableDrag(){
  bar.onpointerdown=e=>{
   if(drag||e.button||e.target.closest('button'))return;
   bar.setPointerCapture(e.pointerId);
   drag={id:e.pointerId,dx:e.clientX-x,dy:e.clientY-y};
  };
  bar.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return;
   x=e.clientX-drag.dx;y=e.clientY-drag.dy;fit();
  };
  bar.onlostpointercapture=bar.onpointercancel=()=>{drag=null};
  bar.onkeydown=e=>{
   if(e.target!==bar)return;
   const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
   if(!delta)return;
   e.preventDefault();x+=delta[0]*20;y+=delta[1]*20;fit();
  };
 }
 function dock(){
  if(state[key]!==dock)return;
  stopResizing();
  window.removeEventListener('pagehide',dock);
  desktop?.removeEventListener('pagehide',dock);
  state[key]=floatingCard=null;
  home.append(content);host.remove();onChange(false);state.syncVisuals();
  if(desktop&&!desktop.closed)desktop.close();
 }
}
function needsRefresh(error,automatic=false){
 if(!studyCache.expired(error))return false;
 const view=report;
 if(!view?.shadow||view.checkingConnection||automatic&&view.refreshNotice)return true;
 view.checkingConnection=true;
 studyCache.verify().then(connected=>{
  view.checkingConnection=false;
  if(report!==view)return;
  if(connected){
   view.refreshNotice?.remove();view.refreshNotice=null;
   return;
  }
  if(!view.refreshNotice){
   const notice=view.refreshNotice=add(view.shadow,'div','','refreshNotice');
   notice.setAttribute('role','status');
   add(notice,'span','此页面暂时连不上插件。刷新前请先复制未保存的内容。');
   button(notice,'刷新页面',()=>location.reload());
   button(notice,'稍后',()=>{notice.hidden=true},'later');
  }
  if(!automatic)view.refreshNotice.hidden=false;
 });
 return true;
}
let jumpToCache=location.hash==='#study-cache'?solutionKey():null;
function paperTitle(){
 const selectors=['.exam-title','.paper-title','.report-title','.paper-name','.exam-name','.solution-title',
  '.solution-header .title','app-solution-header .title','.report-header .title','app-report-overall .title',
  '.header-title','header h1','header .title','.solution-main h1','h1'];
 for(const sel of selectors){
  const el=document.querySelector(sel),value=txt(el).replace(/\s+/g,' ');
  if(value&&value.length<=160&&!el.closest('.ti-container,.material-content')&&!/^(?:试卷解析|查看解析|答题报告|解析)$/.test(value))return value;
 }
 return document.title.replace(/\s*[-_|]\s*粉笔.*$/,'').trim().slice(0,160)||(standalone()?'专项练习':'粉笔试卷');
}
async function cacheDigest(text){
 const bytes=await crypto.subtle.digest('SHA-256',typeof text==='string'?new TextEncoder().encode(text):text);
 return Array.from(new Uint8Array(bytes,0,16),v=>v.toString(16).padStart(2,'0')).join('');
}
// Keep the exact DOM signature for in-flight changes. Across page loads ignore
// formatting whitespace and temporary CDN signatures, never formula arguments.
function stableCacheKey(raw){
 const rows=JSON.parse(raw);
 return JSON.stringify(rows.map(([text,...pictures])=>[
  text.replace(/[\s\u200b]+/g,' ').trim(),
  ...pictures.map(src=>{
   if(!src||!/^https?:/i.test(src))return src;
   try{
    const u=new URL(src);
    if(!['fb.fbstatic.cn','fb.fenbike.cn'].includes(u.hostname)||/\/formulas\/?$/.test(u.pathname))return src;
    for(const key of [...u.searchParams.keys()])if(/^(?:expires|signature|token|auth_key|x-oss-signature|x-oss-date|x-oss-expires|ossaccesskeyid)$/i.test(key))u.searchParams.delete(key);
    return u.href;
   }catch{return src}
  })
 ]));
}
// Blob URLs are new on every visit. Hash only existing in-page image data,
// without making a remote request or storing the pixels.
async function cacheIdentity(stableKey){
 const rows=JSON.parse(stableKey);
 async function imageId(src){
  if(!src)return src;
  try{
   if(src.startsWith('blob:'+location.origin+'/')){
    const response=await fetch(src,{signal:AbortSignal.timeout(2500)});
    if(!response.ok||!/^image\//i.test(response.headers.get('content-type')||''))return src;
    const blob=await response.blob();
    if(blob.size&&blob.size<=10000000)return 'image:'+await cacheDigest(await blob.arrayBuffer());
   }else if(/^(?:https?:)?\/\//i.test(src)){
    const u=new URL(src,'https://spa.fenbi.com');
    if(!['fb.fbstatic.cn','fb.fenbike.cn'].includes(u.hostname)||u.port||u.username||u.password)return src;
    u.protocol='https:';
    if(!/\/formulas\/?$/.test(u.pathname)){
     for(const key of [...u.searchParams.keys()])if(/^(?:x-amz-(?:date|credential|expires|signature|signedheaders|security-token)|x-oss-(?:credential|security-token|signature-version)|authkey|signature|expires|token|auth_key|ossaccesskeyid|x-oss-(?:signature|date|expires))$/i.test(key))u.searchParams.delete(key);
     u.searchParams.sort();
    }
    return u.href;
   }
  }catch{/* Keep the exact URL when an image is unavailable. */}
  return src;
 }
 const keys=await Promise.all(rows.map(async([text,...src])=>[
  text.replace(/(?<=[\u3400-\u9fff]) (?=[\u3400-\u9fff])/g,''),
  ...await Promise.all(src.map(imageId))
 ]));
 return cacheDigest(JSON.stringify(keys));
}
// The page can change its markup independently of the actual question. Compare
// the same text and pictures used for analysis, keeping only their digest.
async function lessonIdentity(question,images,textOnly=false){
 if(!question?.sentences?.length||!question.options?.length)return '';
 const clean=text=>text.normalize('NFC').replace(/[\u200b\ufeff]/g,'').replace(/\s+/g,' ').trim()
  .replace(/(?<=[\u3400-\u9fff]) (?=[\u3400-\u9fff])/g,'');
 const lines=parts=>clean(parts.map(p=>p.text).join('\n'));
 const content=[question.type,lines(question.sentences),question.options.map(clean),
  (question.material||[]).map(part=>lines(part.paragraphs))];
 if(textOnly)return cacheDigest(JSON.stringify(content));
 // imageSource already produces a PNG of decoded pixels where the page allows
 // it. Hash these individually instead of joining potentially large images.
 for(const {label,src} of images){
  const identity=src.startsWith('data:')?await cacheDigest(src):await cacheIdentity(stableCacheKey(JSON.stringify([['',src]])));
  content.push([label,identity]);
 }
 return cacheDigest(JSON.stringify(content));
}
function cacheSource({web,searched,sources,time,model,usage,groupSize}){
 return {web,searched,sources,time,model,usage,groupSize};
}
function modelBadge(parent,name,role){
 if(role){
  parent=add(parent,'span','','modelSource');
  add(parent,'span',role,'modelRole');
 }
 const badge=add(parent,'span','','modelName');
 function update(value){
  badge.textContent=typeof value==='string'&&value.trim()||'模型未知';
  badge.title=role?role+' · '+badge.textContent:badge.textContent;
 }
 update(name);return update;
}
function cachedDemoText(record,index){
 const text=record.captions?.[index];
 let caption=typeof text==='string'?text:'',elapsed=record.sceneTimes?.[index]||'';
 // Earlier versions appended the request duration directly to the caption.
 if(!record.sceneTimes){
  const suffix=/(?:^| · )(\d+\.\d 秒)$/.exec(caption);
  if(suffix){elapsed=suffix[1];caption=caption.slice(0,suffix.index)}
 }
 // A missing entry in an older version becomes null when the array is saved.
 return {caption,elapsed,usage:record.sceneUsage?.[index]??undefined};
}
function demoTimeLabel(picker,card){
 const group=add(picker,'span','','demoStats'),label=add(group,'time','','demoTime');
 statsControls(group,label,card,picker);
 return (elapsed,usage)=>studyTokens.show(label,elapsed?'生成耗时 '+elapsed:'',usage);
}
// Cache checks and requests can finish together. Touch only the affected numbers.
const changedNumbers=new Set();
function refreshCacheMarks(number){
 if(number)changedNumbers.add(number);
 if(!cacheFrame)cacheFrame=requestAnimationFrame(()=>{
  cacheFrame=0;
  report?.updateProgress(changedNumbers);
  changedNumbers.clear();
 });
}
// The index resolves for the whole paper at once. Yield between small batches
// of DOM fingerprints, giving the landing question and visible cards priority.
function waitForCacheCheck(session,number){
 return new Promise(resolve=>{
  const queue=session.checks??=new Map();
  function drain(){
   if(session!==paperCache){
    for(const done of queue.values())done();
    queue.clear();return;
   }
   let budget=6;
   function take(key){
    const done=queue.get(key);
    if(done&&budget){queue.delete(key);budget--;done()}
   }
   if(jumpToCache===session.path)take(session.first);
   for(const row of report?.nearby?.values()||[])if(row)take(row.n);
   for(const key of queue.keys()){if(!budget)break;take(key)}
   if(queue.size)setTimeout(drain,0);
  }
  if(!queue.size)queueMicrotask(drain);
  // A replaced card may reuse the same number while the old check is queued.
  queue.get(number)?.();
  queue.set(number,resolve);
 });
}
function loadPaper(path,generation={}){
 const knownId=paperCache?.path===path?paperCache.id:undefined;
 const session=paperCache={path,entries:{},error:'',generation,id:knownId};
 session.ready=studyCache.send('cacheIndex',{path}).then(({entries,disabled,id,hasReview})=>{
  session.entriesReady=true;session.hasReview=hasReview;
  session.disabled=disabled;session.entries=entries||{};session.id=id||knownId;
  session.first=Number(Object.keys(session.entries)[0]);
 }).catch(e=>{
  session.entriesReady=session.indexFailed=true;session.error=e.message;
  if(paperCache===session)needsRefresh(e,true);
 });
 return session;
}
chrome.storage.onChanged.addListener((changes,area)=>{
 if(area!=='local'||!paperCache||!report)return;
 const removed=changes.cacheRemoved?.newValue;
 if(removed||changes.cacheRenamed||changes.analysisCache)report.cachePanel?.schedule();
 if(!changes.analysisCache&&(!removed||removed.id&&paperCache.id&&removed.id!==paperCache.id))return;
 if(report.path!==solutionKey())return;
 if(removed?.review){
  if(paperCache.id===removed.id){paperCache.hasReview=false;report.insights.resetCache(true)}
  return;
 }
 if(removed?.number&&paperCache.id===removed.id){
  delete paperCache.entries[removed.number];
  for(const state of mounted.values())state.forgetAnswer(removed.number);
  report.updateBatch();return;
 }
 if(removed?.number)return;
 const session=loadPaper(report.path,removed?undefined:paperCache.generation);
 report.insights.resetCache(!!removed);
 for(const state of mounted.values())state.checkCache(session);
 report.updateBatch();
});
function mount(card,stem,number){
 const action=root('fenbi-study-action');placeAction(card,action.host);
 let panel,box,live,clock,followField;
 function ensurePanel(){
  if(panel)return;
  panel=state.panel=root('fenbi-study-panel');panel.host.style.display='none';
  box=add(panel.shadow,'article');card.querySelector('.question-choice-container').after(panel.host);
  live=add(action.shadow,'span','','live');clock=add(live,'small','','elapsed');
 }
 const state={group:groupFor(card),action,parts:[],controller:new AbortController(),stem,show:false,notes:null,id:card.querySelector('[id^="section-solution-"]')?.id};mounted.set(card,state);
 state.dispose=()=>{
  if(materialSelection.get(state.group)===state)materialSelection.delete(state.group);
  state.controller.abort();state.dock?.();state.dockFollow?.();state.images?.disconnect();state.evidence?.dispose();
  state.notes?.dispose();state.figures?.dispose();state.motion?.dispose();panel?.host.remove();
  for(const part of [action.host,...state.parts])part.remove();
 };
 function selectMaterial(){
  if(!state.group||mounted.get(card)!==state)return;
  const previous=materialSelection.get(state.group);
  if(previous===state)return;
  materialSelection.set(state.group,state);
  if(previous)previous.hide(card);
 }
 // Watch questions with answers or cache candidates, including shared material.
 function watchImages(){
  if(state.images)return;
  state.images=new MutationObserver(()=>{if(!state.matches())schedule()});
  const options={subtree:true,attributes:true,attributeFilter:['src']};
  state.images.observe(stem.parentElement,options);
  if(state.group)state.images.observe(state.group,options);
 }
 const original=stable(stem);let saved,busy=false,question,images=[],deferred=false;
 state.matches=()=>!state.fingerprint||state.fingerprint===questionKey(stem,state.group);
 const turns=[],versions=[];
 const recent=()=>turns.slice(-5).map(({text,answer})=>({question:text,answer}));
 let cached='',unmatched='',checking=false,wantOpen=false,meta,sessionAtRender;
 let storedDigest='',recordVersion='',clearing=false,pendingSave=Promise.resolve(),revision=0,removals=0,saving=0;
 state.needsLeaveWarning=()=>saving||clearing||go.classList.contains('wait')||
  (saved&&(busy||!storedDigest||paperCache?.disabled||box.querySelector('.cacheWarning')||
   followField?.value.trim()));
 state.forgetAnswer=key=>{
  if(String(number)!==key)return;
  revision++;removals++;
  storedDigest=recordVersion=cached=unmatched='';sessionAtRender=null;
  state.statsGroup?.updateCache('本题缓存已删除');
  readFailed=conflict=checkedRecord=false;
  if(!saved&&!busy)go.textContent='AI 分析';
 };
 let aliases=[],currentDigest,contentDigest,checkedRecord=false,conflict=false,readFailed=false;
 state.done=()=>!!(saved||!readFailed&&(cached||unmatched&&!conflict));
 state.hasOldCache=()=>!saved&&(readFailed||!!unmatched&&conflict);
 state.canAnalyze=()=>!checking&&!busy&&!state.done();
 state.canBatch=()=>state.canAnalyze()&&!unmatched&&!readFailed;
 state.batch=(id,web,signal,prepared)=>state.canBatch()&&analyze(id,true,web,signal,prepared);
 const go=button(action.shadow,'AI 分析',()=>{
  if(saved){if(!state.show)selectMaterial();show(!state.show);return}
  return cached||unmatched?restoreCache():analyze();
 },'go');
 const idleLabel=()=>readFailed?'重试缓存':conflict?'旧缓存':cached||unmatched?'查看解析':'AI 分析';
 state.deferred=()=>deferred;
 state.restoreNearby=(stillNear=()=>true)=>{
  if(deferred&&stillNear()){
   const restore=holdReadingPosition(card);
   show(true);restore?.();return Promise.resolve();
  }
  if(!saved&&!busy&&!checking&&!state.show&&!readFailed&&(cached||unmatched&&!checkedRecord))return restoreCache(false,true,stillNear);
 };
 state.checkCache=async session=>{
  if(deferred&&sessionAtRender&&sessionAtRender.generation!==session.generation)state.forgetAnswer(String(number));
  if(state.statsGroup){
   // Deleting the paper invalidates the saved version for every open answer.
   if(sessionAtRender&&sessionAtRender.generation!==session.generation)state.forgetAnswer(String(number));
   else if(!saving){
    const details=state.statsGroup;
    session.ready.then(()=>{
     if(session!==paperCache||state.statsGroup!==details||saving)return;
     if(details.status==='自动缓存已关闭'&&!session.disabled)details.updateCache('本题未缓存');
     else if(details.status==='本题未缓存'&&session.disabled)details.updateCache('自动缓存已关闭');
    });
   }
  }
  if(saved||busy)return;
  cached=unmatched=recordVersion='';readFailed=conflict=checkedRecord=false;checking=go.disabled=true;
  try{
   await session.ready;
   if(paperCache!==session||mounted.get(card)!==state)return;
   const expected=session.entries[number];
   if(!expected)return;
   await waitForCacheCheck(session,number);
   if(paperCache!==session||mounted.get(card)!==state||session.entries[number]!==expected)return;
   state.fingerprint=questionKey(stem,state.group);watchImages();
   const stableKey=stableCacheKey(state.fingerprint);
   let match=await cacheDigest(stableKey)===expected||
    (stableKey!==state.fingerprint&&await cacheDigest(state.fingerprint)===expected);
   if(!match){
    const digest=await cacheIdentity(stableKey);
    if(paperCache!==session||mounted.get(card)!==state)return;
    currentDigest=digest;match=digest===expected;
   }
   if(!state.matches()||paperCache!==session||session.entries[number]!==expected)return;
   if(match)cached=expected;else unmatched=expected;
  }catch{
   if(paperCache===session){
    session.error='无法核对本题缓存。';
    unmatched=session.entries[number]||'';readFailed=!!unmatched;
   }
  }
  finally{
   if(paperCache===session&&mounted.get(card)===state){
    checking=go.disabled=false;
    const label=idleLabel();if(go.textContent!==label)go.textContent=label;
    refreshCacheMarks(number);
    if((cached||unmatched)&&jumpToCache===session.path&&number===session.first){
     requestAnimationFrame(()=>{
      const row=report?.rowByCard?.get(card);
      if(row&&mounted.get(card)===state&&session===paperCache&&jumpToCache===session.path){
       jumpToCache=null;report.jump(row);
      }
     });
    }
    if(wantOpen&&(cached||unmatched))restoreCache();
    else if((cached||unmatched)&&report?.nearby?.has(card))report.queueRestore(card);
    wantOpen=false;
   }
  }
 };
 state.checkCache(paperCache);
 function persist(originalRecord){
  if(clearing)return;
  // Each write must use the version returned by the previous write from this card.
  const write=++revision,session=paperCache;
  saving++;
  return pendingSave=pendingSave.then(()=>saveRecord(session,write,originalRecord)).then(ok=>{
   const details=state.statsGroup;
   if(details&&write===revision){
    if(sessionAtRender?.generation!==paperCache?.generation)details.updateCache('本题未缓存');
    else if(ok)details.updateCache('本题已缓存');
    else if(session?.disabled||paperCache?.disabled)details.updateCache('自动缓存已关闭');
    else details.updateCache(storedDigest?'最新内容未缓存':'本题未缓存');
   }
   return ok;
  }).finally(()=>{saving--});
 }
 async function saveRecord(session,write,originalRecord){
  if(write!==revision||!session||session!==paperCache||session.disabled||session.path!==solutionKey()||mounted.get(card)!==state||!state.matches())return;
  // A later deletion must not be undone by an already-open conversation.
  if(sessionAtRender?.generation!==session.generation)return;
  try{
   const digest=currentDigest??=await cacheIdentity(stableCacheKey(state.fingerprint));
   contentDigest??=await lessonIdentity(question,images);
   if(write!==revision||paperCache!==session||solutionKey()!==session.path||mounted.get(card)!==state||!state.matches())return;
   const lesson={};
   for(const key of ['idea','quantity','choices','marks','imageMarks','image_marks','basis','quote','figure','materialMarks','materialFigures','isFigureReasoning','comparison','independentAnswer']){
    if(saved[key]!==undefined)lesson[key]=saved[key];
   }
   const record=originalRecord?{...originalRecord}:{lesson,meta,turns,scenes:versions.map(v=>v.scene),captions:versions.map(v=>v.caption),
    sceneModels:versions.map(v=>v.model),sceneTimes:versions.map(v=>v.elapsed),sceneUsage:versions.map(v=>v.usage)};
   record.contentDigest=contentDigest;
   record.textDigest=await lessonIdentity(question,images,true);
   record.pixelsKnown=images.every(img=>img.src.startsWith('data:'));
   if(paperCache!==session||solutionKey()!==session.path||mounted.get(card)!==state||!state.matches())return;
   // An older write may still be computing digests when an item is removed.
   if(write!==revision)return;
   record.aliases=aliases.filter(key=>key!==digest).slice(-6);
   const result=await studyCache.send('cacheWrite',{path:session.path,title:paperTitle(),number,digest,record,ifVersion:recordVersion});
   if(result.ok&&sessionAtRender?.generation===session.generation){
    recordVersion=result.version||'';storedDigest=session.entries[number]=digest;session.id=result.id;
    session.error='';box.querySelector('.cacheWarning')?.remove();report?.cachePanel?.schedule();return true;
   }
  }catch(e){
   session.error=e.message;
   needsRefresh(e,true);
   if(!box.querySelector('.cacheWarning'))add(box,'small','缓存未保存 · '+e.message,'err cacheWarning');
  }
 }
 function showRecord(record,reason,changed=false){
  // A changed page can still show the original answer in a separate read-only
  // panel. Never attach it to choices or send it as context for a new question.
  const d=record.lesson;
  add(box,'strong','第 '+number+' 题 · 缓存分析');
  modelBadge(box,record.meta?.model,'分析模型');
  state.statsGroup=analysisStats(box,card,true,[],record.meta?.time,record.meta?.usage,false,record.meta?.groupSize);
  add(box,changed?'p':'small',reason,changed?'err':'');
  if(d.basis)mathText(box,d.basis);
  mathText(box,d.idea);addSources(box,record.meta);
  for(const [key,info] of Object.entries(d.choices||{})){
   if(info?.why)mathText(box,[key,info.verdict,info.why].filter(Boolean).join(' · '));
  }
  const log=add(box,'div','','timeline');
  for(const turn of record.turns||[])appendTurn(log,{...turn,askedAt:new Date(turn.askedAt)},null,card);
  if(record.scenes?.length){
   const home=add(box,'div'),body=add(home,'div','','demoCard'),picker=add(body,'div','','versions');
   add(picker,'strong','缓存演示');
   const setModel=modelBadge(picker,null,'演示模型');
   const back=button(home,'演示已在小窗 · 放回题内',()=>state.dock?.(),'returnDemo');back.hidden=true;
   const detach=button(picker,'小窗',()=>floatCard(state,number,home,body,on=>{
    back.hidden=!on;detach.hidden=on;
   }),'floatAction');detach.disabled=true;
   add(body,'small','旧缓存 · 题目待核对，模型可能生成有误。','demoCaution');
   const stage=add(body,'div'),description=add(stage,'div','','demoCaption');
   const open=i=>{
    try{
     const scene=record.scenes[i],next=mountStudyMotion(stage,scene,null,true,scene.still===true);
     const {caption,elapsed,usage}=cachedDemoText(record,i);
     description.textContent=caption;setTime(elapsed,usage);
     state.motion?.dispose();state.motion=next;detach.disabled=false;setModel(record.sceneModels?.[i]);state.syncVisuals();
    }catch{add(stage,'small','本版没有可绘制的内容。')}
   };
   if(record.scenes.length>1)record.scenes.forEach((_,i)=>button(picker,'第 '+(i+1)+' 版',()=>open(i)));
   const setTime=demoTimeLabel(picker,card);
   open(record.scenes.length-1);
  }
  button(box,'关闭',()=>show(false));
  if(changed){
   button(box,'确认同题并恢复',()=>restoreCache(true),'go');
   button(box,'重新分析',()=>{state.dock?.();state.motion?.dispose();state.motion=null;analyze()});
  }else button(box,'重试加载',()=>restoreCache());
 }
 async function restoreCache(confirmMatch=false,nearbyOnly=false,stillNear=()=>true){
  if(!(cached||unmatched)||saved)return;
  if(needsRefresh(null,nearbyOnly))return;
  if(!nearbyOnly)selectMaterial();
  if(busy){if(!nearbyOnly)wantOpen=true;return}
  const session=paperCache,digest=cached||unmatched;
  const valid=()=>paperCache===session&&session.entries[number]===digest&&solutionKey()===session.path&&mounted.get(card)===state&&(wantOpen||stillNear())&&state.matches();
  state.dock?.();state.motion?.dispose();state.motion=null;
  busy=go.disabled=true;go.textContent='读取中';ensurePanel();state.requestStats?.clear();box.replaceChildren();
  let restore,display=false;
  try{
   const {record,version}=await studyCache.send('cacheRead',{path:session.path,number,digest});
   if(!valid())return;
   recordVersion=version||'';
   if(!record?.lesson)throw Error('缓存已移除或不可用。');
   const known=Array.isArray(record.aliases)?record.aliases.filter(k=>typeof k==='string'&&/^[a-f0-9]{32}$/.test(k)):[];
   let match=!!cached||confirmMatch||known.includes(currentDigest);
   let payload,media=[],changed=false;
   await prepareBatchImages(card,state.controller.signal);
   if(!valid())return;
   try{payload=extract(card,stem,media)}catch{/* The old explanation is still readable. */}
   // An unchanged URL can point to a replaced diagram. Check decoded bytes
   // when both visits have them, while preserving explicit user confirmations.
   const checkPixels=!!cached&&media.length&&record.pixelsKnown===true&&media.every(img=>img.src.startsWith('data:'));
   if(payload&&!confirmMatch&&(!match||checkPixels)){
    if(record.contentDigest){
     contentDigest=await lessonIdentity(payload,media);
     match=!!contentDigest&&record.contentDigest===contentDigest;
     // An image URL changing alone does not establish that the picture changed.
     if(!match&&contentDigest){
      const text=await lessonIdentity(payload,media,true);
      changed=record.textDigest?text!==record.textDigest||
       (record.pixelsKnown===true&&media.every(img=>img.src.startsWith('data:'))):!media.length;
     }
    }
    const d=record.lesson;
    if(!match&&!payload.quantity&&!d.quantity&&d.choices&&payload.options.some(o=>!d.choices[o[0]]))changed=true;
    if(!match&&payload.material&&!d.basis)changed=true;
   }
   if(!valid())return;
   conflict=changed;readFailed=false;
   if(changed){cached='';unmatched=digest}
   if(changed&&nearbyOnly&&!wantOpen){checkedRecord=true;refreshCacheMarks(number);return}
   if(!globalThis.katex&&/\$|\\[\[(]/.test(JSON.stringify(record))){
    try{await (mathModule??=import(chrome.runtime.getURL('vendor/katex.min.js')))}
    catch(e){mathModule=null;needsRefresh(e,true)}
   }
   if(!valid())return;
   checkedRecord=display=true;restore=holdReadingPosition(card);
   if(!payload)return showRecord(record,'原题尚未完整加载，暂时显示缓存内容。');
   if(changed)return showRecord(record,'题目内容与缓存不一致，请核对后使用。',true);
   images=media;question=payload;
   meta=record.meta||{};
   render(record.lesson,meta.time,{...meta,reference:fenbiReference(card,question),byNumber:!match},record);
   saved=record.lesson;sessionAtRender=session;storedDigest=digest;
   aliases=[...new Set([...known,digest])].slice(-7);
   unmatched='';conflict=false;
   // Reading a cache hit must not change its date or overwrite a newer answer.
   if(confirmMatch)await persist(record);
  }catch(e){
   if(mounted.get(card)!==state||paperCache!==session)return;
   if(needsRefresh(e,nearbyOnly)){show(false);return}
   readFailed=true;
   display=true;
   add(box,'p','无法恢复本题 · '+e.message,'err');
   button(box,'重试读取',restoreCache);
   button(box,'重新分析',()=>analyze(),'again');
   button(box,'关闭',()=>show(false));
  }finally{
   busy=go.disabled=wantOpen=false;
   if(mounted.get(card)===state){
    if(paperCache!==session)state.checkCache(paperCache);
    else if(display){show(true);restore?.();refreshCacheMarks(number)}
    else go.textContent=idleLabel();
   }
  }
 }
 function fitStatus(){
  const edge=card.querySelector('.title-right')||card.querySelector('.title')||card;
  const rect=edge.getBoundingClientRect();
  const end=edge.matches('.title-right')&&rect.width?rect.left:card.getBoundingClientRect().right;
  const space=end-action.host.getBoundingClientRect().right-8;
  live.dataset.room=space>=64?'time':'none';
  live.style.setProperty('--room',Math.max(0,space)+'px');
 }
 state.hide=focusCard=>{
  wantOpen=false;
  const restore=state.show&&focusCard?holdReadingPosition(card,focusCard):null;
  if(focusCard){state.dock?.();state.dockFollow?.()}
  show(false);restore?.();
 };
 state.expand=()=>{
  selectMaterial();
  if(saved&&!state.show)show(true);else if(cached||unmatched)restoreCache();else if(checking)wantOpen=true;
 };
 state.syncVisuals=()=>{
  const near=state.show&&report?.nearby?.has(card);
  state.notes?.show(state.show,!!near);state.figures?.show(!!near);
  state.motion?.show((!!state.dock||!!near)&&!state.demoFolded);
 };
 function show(on){
  if(!panel)return;
  if(on&&state.group){
   if(!materialSelection.has(state.group))selectMaterial();
   on=materialSelection.get(state.group)===state;
  }
  if(on&&deferred){
   if(!state.matches()){schedule();return}
   try{
    const warning=box.querySelector(".cacheWarning");
    render(saved,meta.time,{...meta,reference:fenbiReference(card,question)});
    if(warning)box.append(warning);
    deferred=false;
    state.statsGroup.updateCache(storedDigest?'本题已缓存':saving?'正在缓存':paperCache?.disabled?'自动缓存已关闭':'本题未缓存');
   }catch{
    if(!box.querySelector('.renderWarning'))add(box,'small','解析暂时无法显示，请收起后重试。','err renderWarning');
   }
  }
  state.show=on;
  for(const x of [...state.parts,panel.host])x.style.display=on?'block':'none';
  state.evidence?.show(on&&!state.analysisFolded);
  state.syncVisuals();
  go.textContent=go.disabled?'分析中':saved?(on?'收起解析':'查看解析'):idleLabel();
  go.setAttribute('aria-expanded',String(on));
 }
 go.setAttribute('aria-expanded','false');
 const str=v=>typeof v==='string'?v.trim():'';
 async function request(payload,status,web,signal,media=images,id,prepared){
  if(needsRefresh())throw Error(studyCache.refreshMessage);
  await profileReady;if(!profilesLoaded)throw Error('无法读取接口设置，请刷新。');
  // A batch pins its starting profile. Each interactive request uses the current one.
  const profile=id||profiles.active;
  if(!profiles.list.some(p=>p.id===profile))throw Error('接口已删除，请在插件设置中切换。');
  if(web===undefined)web=webPrefs.get(profile)===true;
  const start=performance.now(),elapsed=()=>((performance.now()-start)/1000).toFixed(1)+' 秒';
  const tick=()=>{(status===go?clock:status).textContent=(payload.animation?'生成中 · ':'')+elapsed()};tick();const timer=setInterval(tick,250);
  const stop=()=>clearInterval(timer);state.controller.signal.addEventListener('abort',stop,{once:true});
  try{
   if(mounted.get(card)!==state||stable(stem)!==original||groupFor(card)!==state.group||!state.matches())throw Error('题目已切换，请刷新页面。');
   const reference=prepared?.payload?prepared.reference:payload.followup?null:fenbiReference(card,payload);
   let result;
   if(prepared?.send)result=await prepared.send(number);
   else{
    const message={action:'analyze',web,profile,question:reference?{...payload,fenbiReference:reference}:payload,...(media.length?{images:media}:{})};
    const send=prepared?.transport??batchRequest;
    result=await send(message,signal?AbortSignal.any([signal,state.controller.signal]):state.controller.signal);
   }
   if(mounted.get(card)!==state||stable(stem)!==original||groupFor(card)!==state.group||!state.matches())throw Error('题目已切换，请刷新页面。');
   if(result?.error)throw studyTokens.error(result.error+(!web&&media.length&&/^HTTP (400|415|422)/.test(result.error)?' 请确认模型和接口支持图片输入。':''),result.usage);
   if(!globalThis.katex&&/\$|\\[\[(]/.test(JSON.stringify([result?.lesson,payload.followup]))){
    // Load the packaged renderer only when an answer may contain formulas.
    try{await (mathModule??=import(chrome.runtime.getURL('vendor/katex.min.js')))}
    catch(e){mathModule=null;needsRefresh(e,true)}
   }
   return {reference,data:result?.lesson,model:str(result?.model),usage:result?.usage,time:result?.groupTime||elapsed(),groupSize:result?.groupSize,web:result?.web??(web&&!payload.skipDiagramSearch),searched:result?.searched,sources:result?.sources};
  }catch(e){
   if(needsRefresh(e))throw Error(studyCache.refreshMessage);
   throw e;
  }finally{stop();state.controller.signal.removeEventListener('abort',stop);if(status!==go)status.textContent=payload.animation?'生成中':''}
 }
 function validateLesson(question,d,search){
  const math=question.quantity||d?.quantity===true;
  if(math)question.quantity=true;
  const answers=question.options.map(o=>d?.choices?.[o[0]]);
  if(!str(d?.idea))throw studyTokens.error("未收到题干分析，请重试。",search.usage);
  if(!math&&answers.some(x=>!str(x?.why)||!str(x?.verdict)))throw studyTokens.error('模型未完整解释所有选项，请重试。',search.usage);
  if(question.material&&!str(d.basis))throw studyTokens.error('模型未给出本题的材料依据，请重试。',search.usage);
  return {math,answers};
 }
 function drawLesson(question,images,d,time,search,record,redo,clearLesson){
  const {math,answers}=validateLesson(question,d,search);
  // Prepare the replacement off the page. A failed retry keeps the old answer intact.
  const parts=[];
  function insert(anchor){
   const part=root('fenbi-study-note');parts.push({anchor,host:part.host});return part.shadow;
  }
  const slot=insert(stem),summary=add(slot,'div','','summary'),head=add(summary,'header');
  const problem=add(summary,'div','','err againError');problem.setAttribute('role','status');
  const body=add(summary,'div','','analysisBody');
  const fold=button(head,'',()=>expandBody(body.hidden),'stemFold');
  add(fold,'strong',math?'解题思路':question.material?'本题分析':'题干分析');
  function expandBody(open){
   body.hidden=!open;fold.setAttribute('aria-expanded',String(open));
   state.analysisFolded=!open;
   state.evidence?.show(state.show&&open);
  }
  const evidence=question.material?showEvidence(body,state.group,d,question.material,images):null;
  mathText(body,d.idea);
  modelBadge(head,search.model,'分析模型');
  const refreshComparison=showComparison(head,body,search.reference,d,question,card);
  const statsGroup=analysisStats(head,card,!!record,images,time,search.usage,search.byNumber,search.groupSize);
  addSources(body,search);
  const again=button(head,'重新分析',redo,'again');
  again.title='重新分析本题，保留追问和演示';
  const clear=button(head,'清空分析',clearLesson,'removeItem');
  clear.title='清空本题的 AI 分析、追问、演示和缓存';
  if(!math)optionRows(stem).forEach((opt,i)=>{const key=question.options[i][0],info=answers[i];const row=add(insert(opt),'div','','reason');add(row,'b',`${key} · ${info.verdict}`);if(opt.querySelector(':is(.input-radio,.input-checkbox):is(.correct,.wrong)'))add(row,'small','你选的');renderInline(add(row,'span'),info.why||'')});
  delete d.scene;
  if(d.isFigureReasoning===true)question.isFigureReasoning=true;
  if(question.isFigureReasoning){
   delete d.imageMarks;delete d.image_marks;
   if(Array.isArray(d.marks))d.marks=d.marks.filter(m=>!m?.image);
  }
  const notes=stemNotes(stem,question.sentences,d.marks,summary);
  const marks=d.imageMarks??d.image_marks??d.marks?.filter?.(m=>m?.image);
  const figures=!question.isFigureReasoning&&Array.isArray(marks)&&marks.length?
   pictureNotes(images,imageNodes,marks,()=>report?.byNumber.get(report.selected)===card):null;
  if(figures)d.imageMarks=marks;
  state.notes?.dispose();state.figures?.dispose();
  for(const host of state.parts)host.remove();
  state.parts=parts.map(({anchor,host})=>{anchor.after(host);return host});
  state.evidence?.dispose();state.evidence=evidence;
  state.refreshComparison=refreshComparison;state.statsGroup=statsGroup;state.notes=notes;state.figures=figures;expandBody(true);
  return {slot,again,clear,problem};
 }
 function render(d,time,search,record){
  let view=drawLesson(question,images,d,time,search,record,redo,clearLesson);
  // The demo is a sibling of the analysis. Neither card owns the other's visibility.
  const home=add(view.slot,'div','','demoHome'),body=add(home,'div','','demoCard');
  home.hidden=true;
  const back=button(home,'演示已在小窗 · 放回题内',()=>state.dock?.(),'returnDemo');back.hidden=true;
  box.replaceChildren();
  const followBar=add(box,'div','','followBar');add(followBar,'strong','追问');
  const bar=add(followBar,'div','','demoBar'),tools=add(bar,'div','','demoTools');
  bar.setAttribute('role','group');bar.setAttribute('aria-label','题目演示');
  const demo=button(tools,'生成演示',generate,'demo');
  const locate=button(tools,'查看演示',locateDemo,'demoLink');locate.hidden=true;
  const pop=button(tools,'小窗',openWindow,'demoLink');pop.hidden=true;
  const demoStatus=add(bar,'div','','status');demoStatus.setAttribute('role','status');
  const conversation=add(box,'div','','conversation');
  const log=add(conversation,'div','','timeline');log.setAttribute('aria-live','polite');
  const compose=add(conversation,'div','','compose'),field=add(compose,'textarea');
  followField=field;
  field.rows=2;field.maxLength=1000;field.placeholder='围绕本题继续提问…';field.setAttribute('aria-label','追问');
  const followFloat=button(followBar,'追问小窗',()=>{
   if(state.dockFollow){state.dockFollow();return}
   floatCard(state,number,box,conversation,on=>{
    followFloat.textContent=on?'放回追问':'追问小窗';
    followFloat.title=on?'将追问放回题内':'在独立窗口查看对话和继续追问';
    followFloat.setAttribute('aria-pressed',String(on));
    if(on){
     log.scrollTop=log.lastElementChild?.offsetTop||0;
     if(!field.disabled)field.focus({preventScroll:true});
    }
   },'追问');
  },'followFloat');
  followFloat.title='在独立窗口查看对话和继续追问';
  followFloat.setAttribute('aria-pressed','false');
  const status=add(compose,'div','','status');status.setAttribute('role','status');
  const send=button(compose,'发送',ask,'go');
  field.onkeydown=e=>{if(e.isTrusted&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();ask()}};
  async function clearLesson(){
   if(busy||!saved||needsRefresh())return;
   clearing=true;lock(true);go.disabled=true;view.problem.textContent='';view.clear.textContent='清空中';
   try{
    await pendingSave;
    if(mounted.get(card)!==state||!state.matches())return;
    if(storedDigest&&sessionAtRender?.generation===paperCache?.generation){
     const session=paperCache;
     if(!session||session.path!==solutionKey())throw Error('试卷已切换，请刷新后重试。');
     const result=await studyCache.send('cacheRemoveAnswer',{path:session.path,number,digest:storedDigest,ifVersion:recordVersion});
     if(!result.ok)throw Error('缓存未能清除，请重试。');
     delete session.entries[number];
    }
    state.controller.signal.throwIfAborted();
    state.dock?.();state.dockFollow?.();followField=null;
    show(false);
    state.notes?.dispose();state.figures?.dispose();state.motion?.dispose();
    state.evidence?.dispose();state.evidence=state.notes=state.figures=state.motion=null;
    for(const host of state.parts)host.remove();
    state.parts=[];state.refreshComparison=state.statsGroup=null;state.requestStats?.clear();box.replaceChildren();turns.length=versions.length=0;
    saved=question=meta=sessionAtRender=contentDigest=currentDigest=undefined;
    images=[];aliases=[];cached=unmatched=storedDigest=recordVersion='';readFailed=conflict=checkedRecord=false;
   }catch(e){
    needsRefresh(e);
    view.problem.textContent='未清空分析。'+(e.message||'请重试。');
   }finally{
    clearing=false;lock(false);go.disabled=false;view.clear.textContent='清空分析';show(state.show);report?.updateBatch?.();
   }
  }
  async function redo(){
   if(busy||!saved||needsRefresh())return;
   lock(true);go.disabled=true;view.problem.textContent='';view.again.classList.add('wait');
   const session=paperCache,startedAt=removals;
   try{
    const {payload,media,result}=await fetchLesson(view.again);
    const restore=holdReadingPosition(card);
    view=drawLesson(payload,media,result.data,result.time,result,null,redo,clearLesson);
    view.again.disabled=view.clear.disabled=true;
    view.slot.append(home);
    question=payload;images=media;saved=result.data;meta=cacheSource(result);
    contentDigest=undefined;sessionAtRender=startedAt===removals?session:null;
    show(state.show);restore?.();await persist();
   }catch(e){
    view.problem.textContent='已保留原分析。'+(e.message||'请稍后重试。');
   }finally{
    lock(false);go.disabled=false;view.again.classList.remove('wait');view.again.textContent='重新分析';
    show(state.show);
   }
  }
  function showTurn(turn){
   turns.push(turn);
   const entry=appendTurn(log,{...turn,askedAt:new Date(turn.askedAt)},row=>{
    const index=turns.indexOf(turn);
    if(busy||index<0||needsRefresh()||!confirm('删除这条追问和对应回答？'))return;
    turns.splice(index,1);state.requestStats.delete(row);row.remove();persist();
   },card);
   if(state.dockFollow)log.scrollTop=entry.offsetTop;
  }
  let current=-1;
  const picker=add(body,'div','','versions');
  const foldDemo=button(picker,'',()=>expandDemo(state.demoFolded),'demoFold');
  add(foldDemo,'strong','题目演示');
  const setModel=modelBadge(picker,null,'演示模型');
  const select=add(picker,'select');select.setAttribute('aria-label','切换演示版本');
  const detach=button(picker,'小窗',openWindow,'floatAction');
  detach.title=pop.title='把整个演示框移到独立窗口，可拖动和调整大小';
  const remove=button(picker,'删除此版',removeVersion,'removeItem');
  const setTime=demoTimeLabel(picker,card);
  const stage=add(body,'div','','demoBody');
  const description=add(stage,'div','','demoCaption');
  const caution=add(stage,'small','模型可能生成有误，请结合原题核对。','demoCaution');caution.hidden=true;
  function expandDemo(open){
   state.demoFolded=stage.hidden=!open;
   foldDemo.setAttribute('aria-expanded',String(open));
   state.syncVisuals();
  }
  function openWindow(){
   floatCard(state,number,home,body,on=>{
    if(on)expandDemo(true);
    back.hidden=!on;
    detach.hidden=pop.hidden=on||!state.motion;
    locate.textContent=on?'放回题内':'查看演示';
   });
  }
  const demoLabel=()=>versions.length?'重新生成演示':'生成演示';
  function syncVersions(){
   select.replaceChildren();
   versions.forEach(({scene,modelOnly},i)=>{
    const kind=modelOnly?'静态模型':scene.kind==='cases'?'交互演示':'动画';
    select.add(new Option(`第 ${i+1} 版 · ${kind}`,String(i)));
   });
   select.value=String(current);
   home.hidden=!versions.length;locate.hidden=caution.hidden=!state.motion;
   demo.textContent=demoLabel();
  }
  function activate(index){
   const version=versions[index];
   const next=mountStudyMotion(stage,version.scene,edited=>{
    if(!clearing&&versions.includes(version)){version.scene=edited;if(saved)persist()}
   },true,version.modelOnly);
   state.motion?.dispose();state.motion=next;current=index;setModel(version.model);
   description.textContent=version.caption;setTime(version.elapsed,version.usage);
   demoStatus.className='status';demoStatus.textContent='';
   select.value=String(index);locate.hidden=caution.hidden=false;
   detach.hidden=pop.hidden=!!state.dock;
   expandDemo(true);
  }
  function choose(index){
   if(index>=0)try{activate(index);return}catch{}
   // Keep unreadable cached versions selectable so they can still be removed.
   state.dock?.();state.motion?.dispose();state.motion=null;current=index;setModel(versions[index]?.model);
   detach.hidden=pop.hidden=locate.hidden=caution.hidden=true;
   demoStatus.className='status';demoStatus.textContent='';
   setTime(versions[index]?.elapsed,versions[index]?.usage);
   description.textContent=index<0?'':'这个版本没有可绘制的图形。';
   expandDemo(true);
  }
  select.onchange=()=>choose(Number(select.value));
  function locateDemo(){
   if(!state.motion)return;
   if(state.dock){state.dock();return}
   expandDemo(true);body.scrollIntoView({block:'center'});
  }
  function removeVersion(){
   if(busy||current<0||needsRefresh()||!confirm('删除第 '+(current+1)+' 版演示？'))return;
   versions.splice(current,1);
   choose(Math.min(current,versions.length-1));syncVersions();persist();
  }
  function versionOf(scene,model,{caption,elapsed,usage}){
   return {scene,caption,elapsed,usage,model:model||'',modelOnly:scene.still===true&&scene.kind!=='cases'};
  }
  if(record){
   for(const turn of record.turns||[])showTurn(turn);
   for(const [i,scene] of (record.scenes||[]).entries()){
    if(scene&&typeof scene==='object')versions.push(versionOf(scene,record.sceneModels?.[i],cachedDemoText(record,i)));
   }
   if(versions.length){
    for(let i=versions.length-1;i>=0;i--){
     choose(i);
     if(state.motion)break;
    }
    syncVersions();
   }
  }
  function lock(value){
   busy=send.disabled=demo.disabled=view.again.disabled=view.clear.disabled=select.disabled=remove.disabled=value;
   for(const b of log.querySelectorAll('.removeItem'))b.disabled=value;
  }
  function trimHistory(payload){
   while(payload.history.length&&JSON.stringify(payload).length>22500)payload.history.shift();
   return payload;
  }
  async function generate(){
   if(busy||needsRefresh())return;
   lock(true);demo.textContent='生成中';demo.classList.add('wait');demoStatus.className='status';demoStatus.textContent='';
   try{
    const followup=(await studyPrompts.load(['demo'])).demo;
    const {marks,imageMarks,image_marks,comparison,...analysis}=saved;
    const payload={...question,analysis,animation:true,skipDiagramSearch:true,history:recent(),followup};
    if(current>=0&&state.motion){
     analysis.scene=versions[current].scene;
     if(analysis.scene.kind==='cases'){
      analysis.selected=state.motion?.active;
      if(JSON.stringify({...payload,history:[]}).length>22500){
       const {items,shared}=analysis.scene;
       const item=items.find(i=>i?.label===analysis.selected)||items[0];
       analysis.scene=item?.scene??shared;analysis.cases=items.map(i=>i?.label);
      }
     }
     if(JSON.stringify({...payload,history:[]}).length>22500)delete analysis.scene;
    }
    const result=await request(trimHistory(payload),demo);
    const {scene,answer}=result.data||{};
    if(!scene)throw studyTokens.error(str(answer)||'未生成演示，可调整旁边的提示词后重试。',result.usage);
    const rect=demo.getBoundingClientRect();
    const caption=str(answer);
    versions.push(versionOf(scene,result.model,{caption,elapsed:result.time,usage:result.usage??{}}));
    try{activate(versions.length-1)}catch{
     versions.pop();throw studyTokens.error('模型可能生成有误，没有可绘制的图形。'+(current>=0?'已保留上一版。':'')+(caption?' '+caption:''),result.usage);
    }
    syncVersions();
    if(await persist())demoStatus.textContent=[demoStatus.textContent,'已缓存'].filter(Boolean).join(' · ');
    if(!state.dock&&state.show&&rect.bottom>0&&rect.top<innerHeight)locateDemo();
   }catch(e){demoStatus.className='err';demoStatus.textContent=needsRefresh(e)?studyCache.refreshMessage:e.message||'生成演示失败，请重试。'}
   finally{lock(false);demo.textContent=demoLabel();demo.classList.remove('wait')}
  }
  async function ask(){
   const text=field.value.trim();if(!text||busy||needsRefresh())return;
   const askedAt=new Date();lock(true);field.disabled=true;send.textContent='回答中';send.classList.add('wait');status.className='status elapsed';
   try{
    const payload={...question,analysis:saved,history:recent(),followup:text};
    const result=await request(trimHistory(payload),status);const answer=str(result.data?.answer);if(!answer)throw studyTokens.error('回答为空，请重试。',result.usage);
    showTurn({text,answer,askedAt:askedAt.toISOString(),source:cacheSource(result)});
    field.value='';persist();
   }catch(e){status.className='err';status.textContent=e.message||'追问失败，请重试。'}
   finally{lock(false);field.disabled=false;send.textContent='发送';send.classList.remove('wait');if(state.show||state.dockFollow)field.focus({preventScroll:true})}
  }
 }
 async function fetchLesson(status,id,background=false,web,signal,prepared){
  if(!background)await prepareBatchImages(card,state.controller.signal);
  const media=prepared?.media??[],payload=prepared?.payload??extract(card,stem,media);
  if(!saved){
   state.fingerprint=questionKey(stem,state.group);watchImages();
   if(!background||report?.nearby.has(card)){
    fitStatus();window.addEventListener('resize',fitStatus);
   }
  }
  const result=await request(payload,status,web,signal,media,id,prepared);
  signal?.throwIfAborted();state.controller.signal.throwIfAborted();
  return {payload,media,result};
 }
 async function analyze(id,background=false,web,signal,prepared){
  if(!state.canAnalyze()||needsRefresh())return;
  if(!background)selectMaterial();
  const session=paperCache,startedAt=removals;
  ensurePanel();busy=go.disabled=true;refreshCacheMarks(number);state.requestStats?.clear();box.replaceChildren();go.classList.add('wait');go.textContent='分析中';
  let restore;
  if(!background)panel.host.style.display='none';
  try{
   const {payload,media,result}=await fetchLesson(go,id,background,web,signal,prepared);
   images=media;question=payload;
   // Validate every answer immediately, even when its UI will be built later.
   if(background&&(!pagePrefs.autoOpenAI||scrolling||!report?.nearby.has(card))){
    validateLesson(payload,result.data,result);deferred=true;
   }else{
    restore=holdReadingPosition(card);
    render(result.data,result.time,result);
   }
   saved=result.data;
   meta=cacheSource(result);contentDigest=undefined;
   sessionAtRender=startedAt===removals?session:null;persist();
   return true;
  }catch(e){
   if(background)throw e;
   add(box,'p',e.message||'请刷新后重试。','err');
   if(/超时|^HTTP (408|504|524)\b/.test(e.message))button(box,'重试',()=>analyze(),'go');
   button(box,'关闭',()=>show(false));
  }finally{
   busy=go.disabled=false;clock.textContent='';go.classList.remove('wait');

   window.removeEventListener('resize',fitStatus);show(!deferred&&(!!saved||!background));restore?.();
   if(deferred&&report?.warm.has(card))report.queueRestore(card);
   refreshCacheMarks(number);
  }
 }
}
function timeValue(value){
 const s=value.replace(/\s/g,'').replace('小时','时').replace('分钟','分');if(!s)return null;
 const match=s.match(/^(?:(\d+)时)?(?:(\d+)分)?(?:(\d+)秒)?$/);
 if(match)return Number(match[1]||0)*3600+Number(match[2]||0)*60+Number(match[3]||0);
 return /^\d+(?::\d{2}){1,2}$/.test(s)?s.split(':').reduce((t,i)=>60*t+Number(i),0):null;
}
const duration=n=>n==null?'—':n<60?n+'秒':Math.floor(n/60)+'分'+(n%60?n%60+'秒':'');
const pct=(n,d)=>d?Number((n*100/d).toFixed(1))+'%':'—';
function questionResult(card,info){
 // Fenbi also uses wrong-answer for the exam-wide distractor (易错项).
 if(card.matches('.correct'))return '正确';
 if(card.matches('.unanswered,.unanswer')||/未答|未作答/.test(stable(info)))return '未答';
 if(card.matches('.wrong')||info.querySelector('.your-answer.wrong-answer:not(.error-prone)'))return '错误';
 const choices=card.querySelector('.question-choice-container');
 if(choices?.querySelector('.input-radio.wrong,.input-checkbox.wrong,.input-checkbox.correctLost'))return '错误';
 return choices?.querySelector('.input-radio.correct,.input-checkbox.correct')?'正确':'未知';
}
function siteRate(info){
 const rate=stable(info.querySelector('.correct-rate')).replace(/\s/g,'').match(/^(\d+(?:\.\d+)?)%$/);
 return rate&&Number(rate[1])<=100?Number(rate[1]):null;
}
function stats(){
 const seen=new Set(),rows=[];
 for(const c of document.querySelectorAll('.ti-container')){
  const n=Number(stable(c.querySelector('.title-index')).match(/\d+/)?.[0]);if(!n||seen.has(n))continue;
  const info=c.querySelector('app-solution-overall');if(!info)continue;seen.add(n);
  const v=siteRate(info);
  const result=standalone()&&info.closest('.analysis-only')?'未知':questionResult(c,info);
  const point=c.querySelector('[id^="section-keypoint-"]');
  const labels=[...(point?.querySelectorAll('.solution-keypoint-item-name')||[])].map(stable);
  const topic=labels.length?labels.slice(0,2).join(' · '):stable(point).replace(/^考点\s*/,'');
  rows.push({c,n,result,rate:v,t:timeValue(stable(info.querySelector('.answer-time'))),topic,first:c.closest('.questions-container')?.querySelector('.ti-container')===c});
 }
 return rows.sort((a,b)=>a.n-b.n);
}
function examData(anchor){
 // Hidden report nodes still contain the original figures, independent of layout.
 const compact=node=>(node?.textContent||'').replace(/\s/g,'');
 const tree=anchor.querySelector('app-report-keypoints');
 const text=tree?compact(tree).split('总题数',1)[0]:compact(anchor),total=Number(text.match(/共计(\d+)题/)?.[1]||text.match(/\/(\d+)答对题目数/)?.[1]||0);
 const sections=[];
 for(const row of anchor.querySelectorAll('.report-keypoints-tree-item')){
  if(Number(row.parentElement.className.match(/tree-container-(\d+)/)?.[1])>0)continue;
  const line=compact(row),name=compact(row.querySelector('.report-keypoints-tree-item-name-text'))||line.split('总题数')[0];
  const count=Number(line.match(/总题数(\d+)/)?.[1]),right=Number(line.match(/答对(\d+)/)?.[1]);
  if(!name||!count||!(right>=0&&right<=count))continue;
  sections.push({name,count,right,seconds:timeValue(line.split('用时').pop())});
 }
 return {total,sections};
}
function major(text){
 const match=text.match(/政治理论|常识判断|言语理解|数量关系|判断推理|资料分析|综合应用能力|公共基础知识|科学推理|策略选择/);
 if(match)return match[0];
 if(/片段阅读|逻辑填空|语句表达|选词填空|篇章阅读/.test(text))return '言语理解';
 if(/逻辑判断|逻辑推理|类比推理|图形推理|定义判断/.test(text))return '判断推理';
 if(/数学运算|数字推理/.test(text))return '数量关系';
 if(/文字资料|统计表|综合资料|统计图/.test(text))return '资料分析';
 return '';
}
function splitExam(rows,exam){
 const sections=exam.sections.map(x=>({...x,name:major(x.name)||x.name}));
 const byNumber=new Map(),groups=new Map();
 const chapters=[...document.querySelectorAll('app-answer-card .chapter-card')];
 for(const chapter of chapters){
  const name=major(stable(chapter).replace(/\s/g,''));
  if(name)for(const b of chapter.querySelectorAll('.answer-btn'))byNumber.set(Number(stable(b)),name);
 }
 const count=sections.reduce((sum,x)=>sum+x.count,0);
 if(count===(exam.total||rows.length)&&count<=1000){
  let n=0;
  for(const section of sections)for(let i=0;i<section.count;i++){
   n++;if(!byNumber.has(n))byNumber.set(n,section.name);
  }
 }
 // Printed chapter boundaries are more precise than the aggregate score tree.
 for(const list of document.querySelectorAll('.tis-container')){
  let chapter='';
  for(const part of list.children){
   if(part.matches('.chapter-container')){
    chapter=major(stable(part).split(/[（(]/)[0].replace(/\s/g,''));continue;
   }
   if(chapter)for(const index of part.querySelectorAll('.ti-container .title-index')){
    const n=Number(stable(index).match(/\d+/)?.[0]);if(n)byNumber.set(n,chapter);
   }
  }
 }
 for(const row of rows){
  const name=byNumber.get(row.n)||major(row.topic)||major(document.title)||'全部题目';
  if(!groups.has(name))groups.set(name,[]);
  groups.get(name).push(row);
 }
 return [...groups].map(([name,items])=>{
  const matches=sections.filter(x=>x.name===name);
  const source=matches.length===1&&matches[0].count===items.length?matches[0]:null;
  const right=source?.right??items.filter(x=>x.result==='正确').length;
  return blockTimes({name,items,right,reported:source?.seconds});
 });
}
function blockTimes(block){
  const {items,reported}=block;
  block.seconds=reported??(items.every(x=>x.t!=null||x.result==='未答')?items.reduce((sum,x)=>sum+(x.t||0),0):null);
  const answered=items.filter(x=>x.t!=null&&['正确','错误'].includes(x.result));
  block.mean=answered.length?Math.round(answered.reduce((sum,x)=>sum+x.t,0)/answered.length):null;
  return block;
}
function averageScoreRate(rows,total){
 let sum=0,count=0;
 for(const row of rows)if(row.rate!=null){sum+=row.rate;count++}
 const expected=Math.max(total,rows.length);
 return {label:count?(sum/count).toFixed(2)+'%':'暂无',note:`全站平均得分率按每道题的全站正确率等权计算，缺失不计（${count}/${expected} 题）。`};
}
let report,targets=studyTiming.defaults;
let difficulty=studyDifficulty.defaults,difficultyChanged=false;
function applyDifficulty(value){
 difficulty=value;
 if(report&&pagePrefs.reviewTimeDetails)markTimes(report.rows,report.categories,report.buttons);
 report?.refreshReview?.();
}
studyDifficulty.load().then(value=>{if(!difficultyChanged)applyDifficulty(value)}).catch(()=>{});
const timed=r=>r.t!=null&&(r.result==='正确'||r.result==='错误');
const overtime=(r,categories)=>timed(r)&&r.t>studyTiming.limit(targets,categories.get(r.c));
// Optional review controls inspired by zyanchan (PR #5). Use only site-recorded times.
function refreshTimeDisplay(){
 if(!report)return;
 report.timeOrder='';report.onlySlowErrors=false;
 markTimes(report.rows,report.categories,report.buttons);report.refreshReview();report.fit();
}
function showSpent(b,r,category){
 const goal=studyTiming.limit(targets,category),seconds=r.t==null?'—':r.t+'秒';
 const extra=timed(r)?Math.max(0,r.t-goal)+'秒':'—';
 const title=[category+' · 第 '+r.n+' 题 · '+r.result,'难度：'+studyDifficulty.level(r.rate,difficulty),'用时：'+seconds,'目标：'+goal+'秒','超出：'+extra].join('\n');
 if(b.title!==title){
  b.title=title;b.classList.add('withTime');
  const line=b.querySelector('.spent')||add(b,'span','','spent');
  line.textContent=seconds;line.classList.toggle('long',seconds.length>4);
 }
 return title.replaceAll('\n','，');
}
function orderedQuestions(rows,order,errors,late){
 const result=rows.filter(r=>!errors||(late.has(r)&&r.result==='错误'));
 if(order)result.sort((a,b)=>{
  if(a.t==null||b.t==null)return Number(a.t==null)-Number(b.t==null)||a.n-b.n;
  return (a.t-b.t)*(order==='short'?1:-1)||a.n-b.n;
 });
 return result;
}
function markTime(r,categories,buttons,local=false){
  const over=overtime(r,categories),b=buttons?.get(r.n);
  if(b){
   b.classList.toggle('slow',over);
   if(!pagePrefs.reviewTimeDetails&&b.classList.contains('withTime')){
    b.classList.remove('withTime');b.querySelector('.spent')?.remove();
    b.removeAttribute('title');
   }
   const label=pagePrefs.reviewTimeDetails?showSpent(b,r,categories.get(r.c)):`第 ${r.n} 题，${r.result}${over?'，超时':''}`;
   if(b.getAttribute('aria-label')!==label)b.setAttribute('aria-label',label);
  }
  if(!over&&!local)return;
  const item=r.c.querySelector('app-solution-overall .answer-time')?.closest('.overall-item');
  item?.toggleAttribute('data-fs-lite-overtime',over);
  return over&&item;
}
function markTimes(rows=[],categories,buttons){
 const late=new Set();
 for(const r of rows){
  const item=markTime(r,categories,buttons);if(item)late.add(item);
 }
 for(const item of document.querySelectorAll('[data-fs-lite-overtime]'))if(!late.has(item))item.removeAttribute('data-fs-lite-overtime');
}
function applyTargets(value){targets=value;if(report){markTimes(report.rows,report.categories,report.buttons);report.refreshReview?.()}}
studyTiming.load().then(applyTargets).catch(()=>{});
chrome.storage.onChanged.addListener((changes,area)=>{
 if(area==='local')for(const key of Object.keys(changes))if(key.startsWith('studyWeb:')){webPrefs.set(key.slice(9),changes[key].newValue===true)}
 if(area==='local'&&changes.studyProfiles){
  if(studyCache.expired())needsRefresh();
  updateProfiles(studyProfiles.normalize(changes.studyProfiles.newValue)).catch(e=>needsRefresh(e));
 }
 if(area==='local'&&changes.studySeconds)applyTargets(studyTiming.normalize(changes.studySeconds.newValue));
 if(area==='local'&&changes.studyDifficulty){
  difficultyChanged=true;
  applyDifficulty(studyDifficulty.normalize(changes.studyDifficulty.newValue));
 }
});
function drawReview(details,view,rows,blocks,exam){
 const known=rows.filter(r=>r.result!=='未知');
 const late=new Set(rows.filter(r=>overtime(r,view.categories)));
 const count=result=>known.filter(r=>r.result===result).length;
 const passed=known.filter(r=>r.result==='正确'&&timed(r)&&!late.has(r)).length;
 const average=averageScoreRate(rows,exam.total);
 const overview=add(details,'div','','overview'),summary=add(overview,'div','','totals');
 const rate=add(summary,'div','','siteRate');rate.title=average.note;
 add(rate,'span',standalone()&&rows.length===1?'全站正确率':'本套题的全站平均得分率');add(rate,'strong',average.label);
 if(known.length){
  const counts=add(summary,'div','','counts');
  for(const [name,value,cls] of [['答对',`${count('正确')}/${known.length}`,'right'],['达标',passed,'passed'],['超时',late.size,'late'],['错题',count('错误'),'wrong'],['未答',count('未答'),'blank']]){
   const cell=add(counts,'div','',cls);add(cell,'span',name);add(cell,'b',String(value));
   if(cls==='passed')cell.title='有用时记录、答对且未超时的题目';
   if(cls==='late')cell.title='已答且超过目标用时的题目，可能与错题重叠';
  }
 }
 const missing=[exam.total>rows.length?`已读取 ${rows.length}/${exam.total} 题`:'',known.length&&rows.length>known.length?`${rows.length-known.length} 题结果未知`:''].filter(Boolean);
 if(missing.length)add(overview,'small',missing.join(' · '));
 const levels=add(overview,'div','','levels'),ranges=studyDifficulty.ranges(difficulty);
 const levelOf=r=>studyDifficulty.level(r.rate,difficulty);
 function fillNumbers(buttons,items,index){
  for(const r of items){
   const b=button(buttons,String(r.n),()=>view.jump(r,'review'));b.dataset.result=r.result;
   index.set(r.n,b);
   if(view.selected===r.n)b.setAttribute('aria-current','true');
   b.toggleAttribute('data-analyzed',!!mounted.get(r.c)?.done());
   b.classList.toggle('slow',late.has(r));
   b.setAttribute('aria-label',pagePrefs.reviewTimeDetails?showSpent(b,r,view.categories.get(r.c)):`第 ${r.n} 题，${r.result}，${levelOf(r)}，${duration(r.t)}${late.has(r)?'，超时':''}`);
  }
 }
 const group=add(overview,'section','','difficultyList');group.id='difficulty-questions';
 const heading=add(group,'header'),caption=add(heading,'b'),total=add(heading,'small');
 const list=add(group,'div','','chart');
 const groups=new Map();
 function expand(name){
  const items=groups.get(name);
  view.activeLevel=items?name:null;
  for(const tab of levels.children)tab.setAttribute('aria-expanded',String(tab.dataset.level===view.activeLevel));
  view.difficultyButtons.clear();list.replaceChildren();group.hidden=!items;
  if(!items)return;
  caption.textContent=name==='未分档'?'未分档题目':name+'题';
  total.textContent=`共 ${items.length} 题`;
  group.setAttribute('aria-label',name+'题号');
  fillNumbers(list,items,view.difficultyButtons);
 }
 for(const [level,range] of Object.entries(ranges)){
  const set=known.filter(r=>levelOf(r)===level);if(!set.length)continue;
  const right=set.filter(r=>r.result==='正确').length,ratio=pct(right,set.length);
  groups.set(level,set);
  const item=button(levels,'',()=>expand(view.activeLevel===level?null:level),'level');
  item.dataset.level=level;item.setAttribute('aria-controls',group.id);
  item.setAttribute('aria-label',`${level}，答对 ${right}/${set.length}，正确率 ${ratio}，查看题号`);
  item.title=level==='未分档'?range:range+'\n可在设置中的「难度范围」调整';
  add(item,'b',level);add(item,'span',`${right}/${set.length}`);add(item,'strong',ratio);
  add(add(item,'i'),'i').style.width=ratio;
 }
 expand(view.activeLevel);
 view.insights.mount(details);
 const tools=pagePrefs.reviewTimeDetails?add(details,'div','','timeFilter'):null;
 const numbers=add(details,'div','','numbers');
 const groupsByType=[];
 for(const {name,items,right,seconds,mean} of blocks){
  const area=add(numbers,'section','','major'),head=add(area,'header');
  add(head,'b',name);
  const recorded=standalone()?items.filter(r=>r.result!=='未知').length:items.length;
  add(head,'strong',recorded?`${right}/${recorded} · ${pct(right,recorded)}`:`${items.length} 题`);
  const times=add(head,'div','','times');
  if(seconds!=null)add(times,'span','用时 '+duration(seconds));
  if(mean!=null)add(times,'span','均时 '+duration(mean));
  const over=items.filter(r=>late.has(r)).length;
  if(over)add(times,'span',`超时 ${over} 题`,'late');
  view.insights.mountModule(area,name);
  const buttons=add(area,'div','','chart');buttons.setAttribute('aria-label',name);
  if(tools)groupsByType.push({buttons,items});
  else fillNumbers(buttons,items,view.reviewButtons);
 }
 if(!tools)return;
 const order=add(tools,'select');order.setAttribute('aria-label','按用时排序');
 for(const [key,label] of [['','原题顺序'],['long','用时从长到短'],['short','用时从短到长']])add(order,'option',label).value=key;
 order.value=view.timeOrder||'';
 const filter=add(tools,'label'),errors=add(filter,'input');errors.type='checkbox';errors.checked=!!view.onlySlowErrors;
 filter.append('只看超时错题');
 const visibleCount=add(tools,'output'),flat=add(details,'div','','chart');flat.setAttribute('aria-label','筛选后的题号');
 function updateList(){
  view.timeOrder=order.value;view.onlySlowErrors=errors.checked;
  const custom=!!order.value||errors.checked;
  numbers.hidden=custom;flat.hidden=!custom;
  view.reviewButtons.clear();flat.replaceChildren();
  if(custom){
   const matching=orderedQuestions(rows,order.value,errors.checked,late);
   fillNumbers(flat,matching,view.reviewButtons);
   visibleCount.textContent=matching.length?'显示 '+matching.length+' / '+rows.length+' 题':'没有超时错题';
  }else{
   for(const group of groupsByType){group.buttons.replaceChildren();fillNumbers(group.buttons,group.items,view.reviewButtons)}
   visibleCount.textContent='共 '+rows.length+' 题';
  }
 }
 order.onchange=errors.onchange=updateList;updateList();
}
function modelControls(view,tools,heading,close){
 const panel=view.details;
 const descriptions=new Map();
 let list,switching=false;
 const toggle=button(tools.rail,'切换模型',()=>{
  const open=!list;close();
  if(!open||needsRefresh())return;
  heading.textContent='切换模型';toggle.setAttribute('aria-expanded','true');
  list=add(panel,'div','','modelList');render();view.layout?.open('models');
 },'modelToggle');
 const label=tools.icon(toggle,'M3 7h17l-4-4m5 14H4l4 4M20 7l-4 4M4 17l4-4');
 toggle.setAttribute('aria-expanded','false');
 view.closeModels=()=>{
  descriptions.clear();list?.remove();list=null;toggle.setAttribute('aria-expanded','false');
 };
 view.syncModels=()=>{
  const active=profiles.list.find(p=>p.id===profiles.active);
  label.textContent=active?'切换模型 · '+active.name:'切换模型';
  toggle.setAttribute('aria-label',label.textContent);
  if(list&&!switching){descriptions.clear();render()}
 };
 view.syncModels();
 function render(error=''){
  list.replaceChildren();
  const rows=add(list,'div'),status=add(list,'small',error||(view.job.running?'正在进行的批量分析仍使用原模型。':'切换后对新请求生效。'));
  status.setAttribute('role','status');
  button(list,'模型设置',async()=>{
   try{if((await chrome.runtime.sendMessage({action:'openModelSettings'}))?.ok)return}
   catch(e){if(needsRefresh(e))return}
   status.textContent='请从插件设置打开「模型设置」。';
  },'manageModels');
  if(!profilesLoaded){
   status.textContent='正在读取模型…';
   profileReady.then(()=>{if(!profilesLoaded)status.textContent='无法读取模型，请检查模型设置。'});
   return;
  }
  for(const {id,name} of profiles.list){
   const active=id===profiles.active;
   const row=button(rows,'',()=>activate(id),'modelRow');
   row.disabled=true;row.setAttribute('aria-pressed',String(active));
   add(row,'span',name);
   const model=add(row,'small','读取中…');
   if(active)add(row,'b','使用中');
   // The worker only returns a model name and whether this profile can be used.
   describe(row,model,id,active);
  }
 }
 async function describe(row,model,id,active){
  try{
   if(!descriptions.has(id))descriptions.set(id,chrome.runtime.sendMessage({action:'batchModel',profile:id}));
   const info=await descriptions.get(id);
   model.textContent=info?.error||info?.model||(info?.model===''?'尚未配置':'无法读取模型');
   if(info?.model&&!info.ready)model.textContent+=' · 配置不完整';
   row.disabled=active||!info?.ready||switching;
  }catch(e){model.textContent='无法读取模型';needsRefresh(e,true)}
 }
 async function activate(id){
  if(switching||id===profiles.active||needsRefresh())return;
  switching=true;
  for(const row of list.querySelectorAll('.modelRow'))row.disabled=true;
  let error='';
  try{
   const latest=await studyProfiles.load();
   if(!latest.list.some(p=>p.id===id))throw Error('接口已移除，请重新选择。');
   const next={...latest,active:id};
   await studyProfiles.save(next);
   if(profiles.active!==id)await updateProfiles(next);
  }catch(e){
   if(!needsRefresh(e))error='切换失败，请在模型设置中检查配置。';
  }finally{
   switching=false;
   if(list)render(error);
  }
 }
}
function batchControls(view,tools,blocks,job){
 const box=add(view.details,'div','','batchBox');box.hidden=!job.open;
 const badge=add(view.details.querySelector('header'),'span','','batchModel');
 badge.parentNode.insertBefore(badge,badge.parentNode.querySelector('.panelReset'));badge.hidden=true;
 let lookup;
 async function showModel(){
  badge.hidden=!job.open;
  if(!job.open){if(!job.running)lookup=null;return}
  if(!profilesLoaded||job.running||lookup?.profiles===profiles)return;
  const request=lookup={profiles};
  badge.textContent='读取模型…';badge.title='';
  let result;
  try{result=await chrome.runtime.sendMessage({action:'batchModel',profile:profiles.active})}
  catch(e){needsRefresh(e)}
  if(lookup!==request)return;
  const name=result?.model;
  badge.textContent=name||(name===''?'未设置模型':'模型未知');
  badge.title=name?'当前模型 · '+name:badge.textContent;
 }
 const toggle=button(tools.rail,'批量分析',()=>{job.open=!job.open;box.hidden=!job.open;view.display(false);refresh(false)});
 toggle.className='batchToggle';const caption=tools.icon(toggle,'M13 2 4 14h7l-1 8 10-13h-8l1-7Z');view.box=box;view.toggle=toggle;
 const choices=add(box,'div','','choices'),actions=add(box,'div','','actions'),checks=[];
 const filters=add(actions,'div','','filters');
 const all=button(filters,'全选',()=>{
  const available=checks.filter(x=>!x.input.disabled);
  const on=available.some(x=>!x.input.checked);
  for(const x of available)x.input.checked=on;
  select();
 },'all');
 const filter=add(filters,'label'),wrong=add(filter,'input');
 wrong.type='checkbox';filter.append('仅错题');filter.title='只分析所选题型中答错的题，不含未答题。';
 wrong.onchange=()=>{job.message='';refresh(false)};
 const matches=row=>!wrong.checked||row.result==='错误';
 view.syncChoices=groups=>{
  const previous=new Map(checks.map(x=>[x.name,x]));checks.length=0;
  for(const {name} of groups){
   let check=previous.get(name);
   if(!check){
    const label=add(choices,'label'),input=add(label,'input');input.type='checkbox';
    input.checked=job.names.has(name);input.onchange=select;label.append(name);
    check={label,input,name,count:add(label,'span')};
   }
   const next=choices.children[checks.length];
   if(next!==check.label)choices.insertBefore(check.label,next||null);
   checks.push(check);previous.delete(name);
  }
  for(const check of previous.values())check.label.remove();
 };
 view.syncChoices(blocks);
 const info=add(actions,'small');info.setAttribute('role','status');
 const retryIndex=button(actions,'重试读取缓存',async()=>{
  if(job.running||report!==view||!paperCache?.indexFailed||needsRefresh())return;
  const session=loadPaper(view.path,paperCache.generation);
  job.message='';
  const checks=[...mounted.values()].map(state=>state.checkCache(session));
  refresh();
  await Promise.all(checks);
  if(report===view)refresh();
 });
 const progress=add(actions,'div','','progress'),track=add(progress,'div','','track'),fill=add(track,'div','','fill'),counter=add(progress,'span');
 const clock=add(progress,'time'),usage=add(progress,'span','','batchUsage');
 const elapsedSeconds=()=>((performance.now()-job.started)/1000).toFixed(1);
 view.updateClock=()=>{if(!box.hidden&&job.running)clock.textContent=`耗时 ${elapsedSeconds()} 秒`};
 progress.setAttribute('role','progressbar');progress.setAttribute('aria-label','分析进度');
 const start=button(actions,'开始分析',()=>{if(job.running)job.controller.abort();else run()},'go');
 function select(){job.names=new Set(checks.filter(x=>x.input.checked&&!x.input.disabled).map(x=>x.name));job.message='';refresh()}
 function queue(){
  return {rows:view.rows.filter(r=>matches(r)&&job.names.has(view.categories.get(r.c))&&mounted.get(r.c)?.canBatch()).sort((a,b)=>a.n-b.n)};
 }
 function mark(n){
  const state=mounted.get(view.byNumber.get(n)),analyzed=!!state?.done();
  const b=view.buttons.get(n);
  b?.toggleAttribute('data-old-cache',!!state?.hasOldCache());
  b?.toggleAttribute('data-analyzed',analyzed);
  view.reviewButtons.get(n)?.toggleAttribute('data-analyzed',analyzed);
  view.difficultyButtons.get(n)?.toggleAttribute('data-analyzed',analyzed);
 }
 function showProgress(){
  const running=!!job.running;
  const text=running?`批量分析中 ${job.done}/${job.total}`:'批量分析';
  if(caption.textContent===text&&toggle.classList.contains('running')===running)return;
  toggle.classList.toggle('running',running);
  caption.textContent=text;
  toggle.style.setProperty('--progress',running?job.done/job.total:0);
  toggle.setAttribute('aria-label',text);
 }
 view.updateProgress=numbers=>{
  for(const n of numbers)mark(n);
  if(box.hidden)showProgress();else refresh(false);
 };
 function refresh(allMarks=true){
  showModel();showProgress();
  if(allMarks)for(const n of view.buttons.keys())mark(n);
  toggle.setAttribute('aria-expanded',String(!box.hidden));
  if(box.hidden)return;
  const running=!!job.running;
  // Unfinished includes in-flight requests. Only idle questions may be queued.
  wrong.disabled=running;
  let available=0,selected=0,complete=0,count=0,pending=0,empty=0;
  for(const [i,{input,label,name,count:badge}] of checks.entries()){
   let remaining=0,ready=0,held=0,matched=0;
   for(const r of view.blocks[i].items){
    if(!matches(r))continue;
    matched++;
    const state=mounted.get(r.c);
    if(!state?.done())remaining++;
    if(state?.canBatch())ready++;
    if(state?.hasOldCache())held++;
   }
   const done=matched>0&&remaining===0;
   if(!matched)empty++;
   if(done){complete++;job.names.delete(name)}
   // A completion check is visual only. New questions must not be selected implicitly.
   input.checked=done||(matched>0&&job.names.has(name));
   input.disabled=running||!ready;
   label.classList.toggle('complete',done);
   pending+=held;
   const text=!matched?'无错题':done?'已完成':held===remaining?'待核对':!running&&!ready?'分析中':`剩 ${running?remaining-held:ready} 题`;
   if(badge.textContent!==text)badge.textContent=text;
   if(ready){available++;if(input.checked){selected++;count+=ready}}
  }
  all.disabled=running||!available;
  all.textContent=available&&selected===available?'取消全选':'全选';
  progress.hidden=!running;info.hidden=running;
  if(running){
   usage.textContent=job.usageText;
   progress.setAttribute('aria-valuemax',job.total);progress.setAttribute('aria-valuenow',job.done);
   fill.style.transform=`scaleX(${job.done/job.total})`;counter.textContent=`${job.done}/${job.total}`;view.updateClock();
  }
  start.disabled=!running&&(!count||!profilesLoaded);start.classList.toggle('running',running);
  const label=running?'停止':count?`开始分析 ${count} 题`:'开始分析';
  if(start.textContent!==label)start.textContent=label;
  retryIndex.hidden=running||!paperCache?.indexFailed;
  info.textContent=job.message||(paperCache?.indexFailed?'未能读取试卷缓存，批量分析可能重复消耗额度。':empty===checks.length?'暂无可识别的错题。':complete+empty===checks.length?(wrong.checked?'错题已全部分析。':'全部题目已分析。'):pending?'跳过 '+pending+' 道待核对的旧缓存。':!available?'正在分析。':count?'':'请选择题型。');
  info.title=!running&&job.message&&job.failureDetails||'';
 }
 view.updateBatch=refresh;
 async function run(){
  const rows=queue().rows,profile=profiles.active,web=webPrefs.get(profile)===true;
  if(job.running||!profilesLoaded||!rows.length||report!==view||needsRefresh())return;
  if(paperCache?.indexFailed&&!confirm('未能读取试卷缓存，可能重复分析已有结果并消耗额度。仍要分析这 '+rows.length+' 题吗？'))return;
  const controller=new AbortController();
  const signal=controller.signal;
  Object.assign(job,{controller,started:performance.now(),running:true,stop:false,web,done:0,total:rows.length,usageText:'',message:'准备题目…'});view.syncModuleBatch();refresh();
  const current=()=>report===view&&solutionKey()===view.path;
  const timer=setInterval(()=>{if(current())report.updateClock()},100);
  const errors=[];let success=0,cursor=0;
  // Count each transport once, before distributing its answer or validating
  // individual cards. A failed or cancelled request can still be billable.
  let batchPrefs,groupCheck,total=0,known=0,unknown=0;
  function usageText(final){
   if(!known)return unknown?'本批用量未知':'';
   const count=total.toLocaleString('zh-CN')+' Tokens';
   if(unknown)return '已统计 '+count+'（部分请求用量未知）';
   return (final?'本批共消耗 ':'已消耗 ')+count;
  }
  async function transport(message,requestSignal){
   if(Array.isArray(message.question.questions)){
    // A stale worker used to silently drop all subquestions. Check locally
    // before sending any material, even if the native helper is also old.
    groupCheck??=chrome.runtime.sendMessage({action:'studyPing',checkGroup:true}).catch(()=>null);
    if(!(await groupCheck)?.grouped)throw Error('扩展后台未更新，请在浏览器中重新加载插件，再刷新试卷。');
   }
   requestSignal.throwIfAborted();
   let result;
   try{
    result=await batchRequest(message,requestSignal,batchPrefs);
    return result;
   }finally{
    const count=result?.usage?.total;
    if(Number.isSafeInteger(count)&&count>=0&&Number.isSafeInteger(total+count)){total+=count;known++}
    else unknown++;
    job.usageText=usageText(false);
    if(current()&&!box.hidden)usage.textContent=job.usageText;
   }
  }
  const onlyWrong=wrong.checked;
  const valid=r=>{
   if(!current()||!r.c.isConnected||report.byNumber.get(r.n)!==r.c)return false;
   if(!onlyWrong)return true;
   const info=r.c.querySelector('app-solution-overall');
   return !!info&&questionResult(r.c,info)==='错误';
  };
  // Only the very same material element can join two selected questions.
  const tasks=[],byMaterial=new Map();
  for(const row of rows){
   const group=mounted.get(row.c)?.group;
   if(!group){tasks.push([row]);continue}
   if(!byMaterial.has(group)){
    const task=[];tasks.push(task);byMaterial.set(group,task);
   }
   byMaterial.get(group).push(row);
  }
  function failed(r,e){
   if(signal.aborted)return;
   errors.push({n:r.n,text:e.detail||e.message});
   if((job.web&&/^HTTP (400|404|422)/.test(e.message))||/HTTP (401|403|429)|联网需要|接口已删除|密钥|本机助手|重新加载插件/.test(e.message))job.stop=true;
  }
  async function worker(){
   while(!signal.aborted&&!job.stop&&cursor<tasks.length){
    if(needsRefresh(null,true)){job.stop=true;break}
    const task=tasks[cursor++];
    const ready=[];
    for(const r of task){
     if(signal.aborted||job.stop||!valid(r)){job.stop=true;return}
     if(!mounted.get(r.c)?.canBatch())continue;
     try{await prepareBatchImages(r.c,signal);ready.push(r)}
     catch(e){failed(r,e)}
    }
    while(ready.length&&!signal.aborted&&!job.stop){
     if(!ready.every(valid)){job.stop=true;return}
     const items=materialRequest(ready,profile,job.web,signal,failed,transport);
     await Promise.all(items.map(async item=>{
      try{if(await item.state.batch(profile,job.web,signal,{...item.prepared,transport}))success++}
      catch(e){failed(item.row,e)}
     }));
    }
    if(signal.aborted)return;
    job.done+=task.length;
    if(current())refreshCacheMarks();
   }
  }
  try{
   const [concurrency,prefs]=await Promise.all([studyBatch.load(),studyPrompts.request('batch'),profileReady]);
   batchPrefs=prefs;
   await Promise.all(Array.from({length:Math.min(concurrency,tasks.length)},worker));
  }catch(e){
   if(!needsRefresh(e))failed(rows[0],e);
   job.stop=true;
  }finally{
   clearInterval(timer);job.running=false;job.controller=null;view.syncModuleBatch();
   errors.sort((a,b)=>a.n-b.n);
   job.failureDetails=errors.map(e=>'第 '+e.n+' 题 · '+e.text).join('\n');
   const elapsed=elapsedSeconds();
   job.usageText=usageText(true);
   job.message=[onlyWrong?'仅错题':'',signal.aborted||job.stop?'已停止':'',`成功 ${success} 题`,`耗时 ${elapsed} 秒`,job.usageText,
    errors.length?`失败 ${errors.length} 题（${errors.map(e=>e.n).join('、')}）${errors[0].text}`:''].filter(Boolean).join(' · ');
   if(current())report.updateBatch();
  }
 }
}
// Consume one request's worth of rows. Recheck eligibility after loading images
// or waiting on a previous chunk, so a manual analysis is never sent twice.
function materialRequest(ready,profile,web,signal,failed,transport=batchRequest){
 const items=[];
 let shared,question,images;
 while(ready.length){
  const row=ready[0],state=mounted.get(row.c);
  if(!state?.canBatch()){ready.shift();continue}
  if(!items.length&&ready.length===1){ready.shift();return [{row,state}]}
  try{
   if(!shared){
    const group=state.group;
    if(!group){ready.shift();return [{row,state}]}
    images=[];
    const material=readModule(group,()=>getMaterial(group,images));
    shared={group,material,images:images.slice()};
    question={material,questions:[],references:[]};
   }
   if(state.group!==shared.group)break;
   const media=[],payload=extract(row.c,state.stem,media,shared);
   const reference=fenbiReference(row.c,payload);
   const {material,...part}=payload;
   part.number=row.n;
   const own=media.slice(shared.images.length);
   // Stay within the helper's text and image limits. Split before dispatch,
   // never retry an already billed request automatically.
   if(items.length&&(images.length+own.length>16||
      JSON.stringify({material,questions:[...question.questions,part]}).length>24000))break;
   question.questions.push(part);
   if(reference)question.references.push({number:row.n,...reference});
   for(const img of own)images.push({...img,number:row.n});
   items.push({row,state,prepared:{payload,media,reference}});
  }catch(e){failed(row,e)}
  ready.shift();
 }
 if(items.length<2)return items;
 // Share only the transport. Each card runs its normal validation, rendering,
 // cache write and follow-ups with its own local question and image labels.
 let pending;
 async function dispatch(){
  const start=performance.now();
  const result=await transport({action:'analyze',profile,web,question,images},signal);
  const groupTime=((performance.now()-start)/1000).toFixed(1)+' 秒';
  return {...result,groupTime,groupSize:items.length};
 }
 async function send(number){
  const result=await (pending??=dispatch());
  if(result.error)return result;
  const lessons=result.lesson?.lessons;
  if(!Array.isArray(lessons))return {...result,error:'未收到分题解析，请重新运行安装脚本，在浏览器中重新加载插件并刷新试卷。'};
  const matches=lessons.filter(x=>x?.number===number||x?.number===String(number));
  if(matches.length!==1)return {...result,error:matches.length?'模型返回了重复题号，请单题分析。':'模型漏答本题，请单题分析。'};
  const {number:ignored,...lesson}=matches[0];
  return {...result,lesson};
 }
 for(const item of items)item.prepared.send=send;
 return items;
}
async function prepareBatchImages(card,signal){
 const group=groupFor(card),nodes=[card.querySelector('.question-choice-container'),...(group?materialNodes(group):[])];
 const images=new Set(nodes.flatMap(n=>[...n?.querySelectorAll('img')||[]]));
 await Promise.all([...images].map(async img=>{
  if(img.complete&&img.naturalWidth)return;
   const loading=img.getAttribute('loading');
  img.loading='eager';let timer,release;
  const canceled=new Promise(resolve=>{release=resolve;signal.addEventListener('abort',release,{once:true})});
  try{await Promise.race([img.decode(),canceled,new Promise(resolve=>timer=setTimeout(resolve,10000))])}
  catch{}finally{if(loading===null)img.removeAttribute('loading');else img.setAttribute('loading',loading);clearTimeout(timer);signal.removeEventListener('abort',release)}
 }));
}
// Mark just the paired replacements so Fenbi's own structural edits still trigger a scan.
const moduleSlots=new WeakMap();
function moduleSwap(record){
 if(record.addedNodes.length!==1||record.removedNodes.length!==1)return false;
 const a=record.addedNodes[0],b=record.removedNodes[0];
 return moduleSlots.get(a)===b||moduleSlots.get(b)===a;
}
function parkUnit(node,slot){
 // Removing a subtree collapses live ranges to its former parent. Re-anchor our
 // ink and material highlights to the same text nodes in the detached tree.
 const anchors=[];
 function remember(range){
  if(!range.collapsed&&node.contains(range.startContainer)&&node.contains(range.endContainer))
   anchors.push([range,range.startContainer,range.startOffset,range.endContainer,range.endOffset]);
 }
 for(const card of node.matches('.ti-container')?[node]:node.querySelectorAll('.ti-container')){
  const state=mounted.get(card);
  for(const mark of state?.notes?.items||[])remember(mark.range);
  for(const range of state?.evidence?.ranges||[])remember(range);
 }
 node.replaceWith(slot);
 for(const [range,start,a,end,b] of anchors){
  if(start.length>=a&&end.length>=b){range.setStart(start,a);range.setEnd(end,b)}
 }
}
const moduleHidden='data-fs-lite-module-hidden';
function modulePages(view){
 const hidden=new Set(),parked=new Map(),units=new Map();
 let pager,next,active,destination;
 function attach(node){
  const slot=parked.get(node);if(!slot)return;
  parked.delete(node);
  // Never insert an old question into a replacement paper or move a node Fenbi reclaimed.
  if(node.parentNode)slot.remove();
  else if(slot.parentNode)slot.replaceWith(node);
 }
 function attachAll(){for(const node of parked.keys())attach(node)}
 function detachInactive(){
  if(view.job.running||view!==report)return;
  for(const node of hidden){
   if(!node.isConnected||node.querySelector('iframe,object,embed,video,audio'))continue;
   const slot=document.createComment('fenbi-study-module');
   moduleSlots.set(slot,node);parked.set(node,slot);parkUnit(node,slot);
  }
 }
 // Scans and preference changes need the full native tree, but never await here.
 view.withPaper=read=>{
  if(!parked.size)return read();
  attachAll();
  try{return read()}finally{detachInactive()}
 };
 // Batch extraction also needs live image and material nodes across async work.
 view.syncModuleBatch=()=>view.job.running?attachAll():detachInactive();
 function clearPage(){
  attachAll();
  for(const node of hidden)node.removeAttribute(moduleHidden);
  hidden.clear();pager?.host.remove();active=null;view.visibleRows=view.rows;
 }
 function index(){
  units.clear();
  if(!pagePrefs.moduleOnly||view.blocks.length<2||view.blocks.some(b=>b.name==='全部题目'))return;
  // Prefer a complete chapter or shared-material wrapper. Never hide a mixed wrapper.
  const owners=new Map();
  for(const {c} of view.rows){
   const name=view.categories.get(c);
   for(let el=c.parentElement;el&&el!==document.body;el=el.parentElement){
    if(!el.matches('.resizable-container,.questions-container,.tis-container > *'))continue;
    owners.set(el,owners.has(el)&&owners.get(el)!==name?null:name);
   }
  }
  for(const {c} of view.rows){
   const name=view.categories.get(c);let unit=c;
   for(let el=c.parentElement;el&&el!==document.body;el=el.parentElement)if(owners.get(el)===name)unit=el;
   units.set(unit,name);
  }
  for(const heading of document.querySelectorAll('.tis-container > .chapter-container')){
   if(heading.querySelector('.ti-container'))continue;
   const name=major(stable(heading).split(/[（(]/)[0].replace(/\s/g,''));
   if(view.blocks.some(b=>b.name===name))units.set(heading,name);
  }
 }
 function show(card,rebuild=false){
  if(rebuild){attachAll();index()}
  const name=units.size?view.categories.get(card)||view.blocks[0].name:null;
  if(!rebuild&&name===active)return;
  if(!name){clearPage();destination=null;return}
  active=name;
  const i=view.blocks.findIndex(b=>b.name===name);
  view.visibleRows=view.blocks[i].items;
  for(const node of hidden)if(!units.has(node)||units.get(node)===name){attach(node);node.removeAttribute(moduleHidden);hidden.delete(node)}
  for(const [node,owner] of units)if(owner!==name&&!hidden.has(node)){node.setAttribute(moduleHidden,'');hidden.add(node)}
  detachInactive();
  const following=view.blocks[i+1];destination=following?.items[0];
  if(!following){pager?.host.remove();return}
  if(!pager){
   pager=root('fenbi-study-pager');
   next=button(pager.shadow,'',()=>{if(destination)view.jump(destination)},'nextModule');
  }
  next.textContent='下一模块 · '+following.name+' →';
  let end=view.visibleRows.at(-1).c;
  while(end.parentElement&&!units.has(end))end=end.parentElement;
  if(end.nextElementSibling!==pager.host)end.after(pager.host);
 }
 view.resetModules=()=>{
  const card=view.byNumber.get(view.selected)||view.rows[0].c;
  const restore=active||pagePrefs.moduleOnly?holdReadingPosition(card,card):null;
  show(card,true);view.watchLayout();restore?.();track();
 };
 view.switchModule=card=>{
  if(!active||active===view.categories.get(card))return;
  show(card);view.watchLayout();
 };
 view.clearModules=clearPage;
 show(view.rows[0].c,true);
}
// innerText must see the native layout even for an off-module batch question.
// Restore the hidden wrapper synchronously before yielding to the browser.
function readModule(node,read){
 const wrapper=pagePrefs.moduleOnly&&node.closest(`[${moduleHidden}]`);
 if(!wrapper)return read();
 if(!wrapper.isConnected)return withPaper(()=>{
  if(!wrapper.isConnected)throw Error('题目已切换，请刷新页面。');
  return readModule(node,read);
 });
 wrapper.removeAttribute(moduleHidden);
 try{return read()}finally{wrapper.setAttribute(moduleHidden,'')}
}
function resumeNearby(){
 if(!report?.nearby||!pagePrefs.autoOpenAI)return;
 for(const card of report.nearby.keys())report.queueRestore(card);
 for(const card of report.warm)if(mounted.get(card)?.deferred())report.queueRestore(card);
}
// Only automatic reads wait here. Clicking a question always opens it directly.
function autoRestores(view,nearby){
 const queue=new Set();
 let frame=0,running=0;
 function resume(){
  if(!frame&&!scrolling&&report===view&&queue.size&&running<2)frame=requestAnimationFrame(next);
 }
 function next(){
  frame=0;
  if(scrolling||report!==view)return;
  if(!prefsReady||!pagePrefs.autoOpenAI){queue.clear();return}
  while(queue.size){
   const selected=view.byNumber.get(view.selected);
   const card=queue.has(selected)?selected:queue.values().next().value;
   queue.delete(card);
   const state=mounted.get(card);
   if(!state)continue;
   const inRange=()=>nearby.has(card)||(state.deferred()&&view.warm.has(card));
   if(!inRange())continue;
   // Siblings share the material. A hidden sibling can wait until selected.
   const current=state.group&&materialSelection.get(state.group);
   if(current&&current!==state)continue;
   const work=state.restoreNearby(()=>{
    if(report!==view||!pagePrefs.autoOpenAI||!inRange())return false;
    if(!scrolling)return true;
    // A read may finish during a new fling. Delay image extraction and
    // layout until scrolling stops. An explicit open bypasses this guard.
    queue.add(card);return false;
   });
   if(!work)continue;
   running++;
   work.finally(()=>{running--;resume()});
   break;
  }
  resume();
 }
 view.queueRestore=card=>{queue.add(card);resume()};
 return {resume,stop(){cancelAnimationFrame(frame);queue.clear()}};
}
// Match the rail's border-box width to Fenbi's actual left gutter, independent of viewport width.
function responsiveNav(view,nav,compact,toolbox){
 let mode='',rail=0,peek=false,manual=false,touched=false,frame=0,targets=new Set();
 function render(){
  const floating=mode==='tab'||mode==='edge';
  const small=floating?!peek:manual;
  const opening=nav.hasAttribute('data-small')&&!small;
  nav.toggleAttribute('data-slim',mode==='slim');
  nav.toggleAttribute('data-edge',mode==='edge');
  nav.toggleAttribute('data-small',small);
  compact.setAttribute('aria-label',small?'展开题号':'收起题号');
  compact.setAttribute('aria-expanded',String(!small));
  if(opening&&view.selected)view.reveal(view.selected);
 }
 // Fenbi often stretches .ti and the splitter across the entire window.
 // Use the question next to the tools, including its actual inner padding.
 let nearCard;
 view.alignTools=card=>{
  if(!card||card===nearCard)return;
  nearCard=card;
  const edges=[card.querySelector('.title'),card.querySelector('.question-choice-container')]
   .map(el=>el?.getBoundingClientRect()).filter(r=>r?.width&&r.height).map(r=>r.right);
  const edge=edges.length?Math.max(...edges):card.getBoundingClientRect().right;
  if(toolbox.align(Math.floor(document.documentElement.clientWidth-edge)))view.reposition();
 };
 function measure(){
  frame=0;if(report!==view)return;
  let left=Infinity;
  for(const el of targets){
   const rect=el.getBoundingClientRect();
   if(rect.width&&rect.height){left=Math.min(left,rect.left)}
  }
  const current=nearCard?.isConnected&&nearby.has(nearCard)?nearCard:view.visibleRows[0]?.c;nearCard=null;view.alignTools(current);
  if(!Number.isFinite(left))left=0;
  const width=left>=38?Math.min(52,Math.floor(left)):52;
  if(rail!==width){rail=width;nav.style.setProperty('--rail',rail+'px')}
  const next=left>=48?'wide':left>=38?'slim':left>=29?'tab':'edge';
  if(next===mode)return;
  mode=next;peek=false;render();
  if(view.job.running&&view.job.open)view.updateBatch(false);
 }
 function scheduleFit(){if(!frame)frame=requestAnimationFrame(measure)}
 // Include nearby cards so normal scrolling needs no full-paper geometry pass.
 const nearby=new Map();
 const restores=autoRestores(view,nearby);
 // Observe only changes in width. A paragraph expanding vertically cannot
 // change either gutter. Retain observations for cards that stay in range.
 const widths=new WeakMap(),observed=new Set();
 const observer=new ResizeObserver(entries=>{
  for(const e of entries){
   const w=e.borderBoxSize[0].inlineSize;
   if(widths.has(e.target)&&widths.get(e.target)!==w)scheduleFit();
   widths.set(e.target,w);
  }
 });
 const positions=new MutationObserver(scheduleFit);
 function watchNearby(){
  positions.disconnect();targets.clear();const next=new Set();
  for(const c of nearby.keys()){
   targets.add(c);
   for(const inner of [c.querySelector('.title'),c.querySelector('.question-choice-container')])if(inner)next.add(inner);
   for(const outer of [c.closest('.resizable-container'),c.closest('.ti')])if(outer)targets.add(outer);
  }
  for(const el of targets){next.add(el);positions.observe(el,{attributes:true,attributeFilter:['style','class']})}
  for(const el of observed)if(!next.has(el)){observer.unobserve(el);observed.delete(el);widths.delete(el)}
  for(const el of next)if(!observed.has(el)){observed.add(el);observer.observe(el,{box:'border-box'})}
  if(targets.size)scheduleFit();
 }
 // During a fling, only retain the newest viewport. Do not build annotations
 // or allocate canvases for questions that have already gone past.
 const pending=new Set();let geometryDirty=false;
 // Track crossings of the viewport centre instead of reading every nearby
 // card's geometry every few scroll events. Keep jump selection until moved.
 let centerObserver,centerHeight=-1,lastFollow=-Infinity;
 function watchCenter(){
  const height=document.documentElement.clientHeight;
  if(centerObserver&&height===centerHeight)return;
  centerObserver?.disconnect();centerHeight=height;watchPreview(height);
  const inset=Math.max(0,Math.floor(height/2)-1);
  centerObserver=new IntersectionObserver(entries=>{
   if(report!==view||view.jumpAnchor)return;
   // During fast scrolling skip intermediate selections. settled() always tracks the final card.
   const now=performance.now();
   if(scrolling&&now-lastFollow<80)return;
   for(const entry of entries)if(entry.isIntersecting){
    const row=view.rowByCard.get(entry.target);
    if(row&&row.n!==view.selected){lastFollow=now;view.select(row.n);break}
   }
  },{rootMargin:`-${inset}px 0px`});
  for(const {c} of view.visibleRows)centerObserver.observe(c);
 }
 view.watchCenter=watchCenter;
 view.settle=()=>{
  if(view!==report)return;
  if(geometryDirty){geometryDirty=false;watchNearby()}
  for(const card of pending){
   if(!nearby.has(card))continue;
   mounted.get(card)?.syncVisuals();view.queueRestore(card);
  }
  pending.clear();restores.resume();
 };
 const proximity=new IntersectionObserver(entries=>{
  if(report!==view)return;
  let changed=false;
  for(const entry of entries){
   const c=entry.target,row=view.rowByCard.get(c);
   if(!row||nearby.has(c)===entry.isIntersecting)continue;
   if(entry.isIntersecting)nearby.set(c,row);else nearby.delete(c);
   const state=mounted.get(c);
   if(entry.isIntersecting)pending.add(c);
   else{pending.delete(c);if(state?.show)state.syncVisuals()}
   changed=true;
  }
  if(changed){geometryDirty=true;if(!scrolling){view.settle();track()}}
 },{rootMargin:'450px 0px'});
 // Pre-render completed batch answers up to two viewports away. Disk reads
 // and live annotations stay confined to the smaller proximity window.
 const warm=new Set();
 let preview;
 function watchPreview(height){
  preview?.disconnect();warm.clear();
  preview=new IntersectionObserver(entries=>{
   if(report!==view)return;
   for(const e of entries){
    if(e.isIntersecting){
     warm.add(e.target);
     if(mounted.get(e.target)?.deferred())view.queueRestore(e.target);
    }else warm.delete(e.target);
   }
  },{rootMargin:`${height*2}px 0px`});
  for(const {c} of view.visibleRows)preview.observe(c);
 }
 view.warm=warm;
 view.nearby=nearby;
 view.watchLayout=()=>{
  proximity.disconnect();view.rowByCard=new Map(view.rows.map(r=>[r.c,r]));
  const visible=new Set(view.visibleRows.map(r=>r.c));
  for(const c of nearby.keys())if(!visible.has(c)){
   nearby.delete(c);pending.delete(c);mounted.get(c)?.syncVisuals();
  }
  for(const {c} of view.visibleRows)proximity.observe(c);
  centerHeight=-1;watchCenter();
  watchNearby();
 };
 view.fit=scheduleFit;
 view.stopLayout=()=>{restores.stop();centerObserver?.disconnect();proximity.disconnect();preview?.disconnect();observer.disconnect();positions.disconnect();cancelAnimationFrame(frame)};
 view.hidePeek=()=>{if(peek){peek=false;render()}};
 view.toggleNav=()=>{
  if(mode==='wide'||mode==='slim'){
   touched=true;manual=!manual;
   liteRailPreference('liteNavCollapsed',manual);
  }else peek=!peek;
  render();
 };
 liteRailPreference('liteNavCollapsed').then(collapsed=>{
  if(report===view&&!touched&&collapsed===true){manual=true;render()}
 }).catch(()=>{});
 view.watchLayout();
}
function clear(){
 cancelAnimationFrame(cacheFrame);cacheFrame=0;changedNumbers.clear();
 paperCache=null;
 report?.clearModules();
 report?.insights?.dispose();
 report?.cachePanel?.dispose();
 report?.stopLayout();report?.job.controller?.abort();report?.host.remove();report=undefined;
 syncCards([],new Set());
}
function syncCards(rows,keep){
 for(const [card,state] of mounted)if(!keep.has(card)){state.dispose();mounted.delete(card)}
 for(const r of rows)if(!mounted.has(r.c)){
  mount(r.c,r.c.querySelector(stemSel),r.n);mounted.get(r.c).text=r.text;
 }
}
function canOpenCachedPaper(view,item){
 if(view!==report||view.path!==solutionKey())return false;
 // Revisiting this very paper should not push a hash-only history entry.
 if(solutionKey(new URL(item.url))===view.path||item.id&&item.id===paperCache?.id){
  const row=view.rows.find(r=>paperCache?.entries[r.n]);
  if(row)view.jump(row);else view.dismiss();
  return false;
 }
 if(view.job.running||[...mounted.values()].some(state=>state.needsLeaveWarning())){
  return confirm('当前页有未完成的任务或未保存的内容。离开可能丢失进度。\n仍要在当前页打开试卷吗？按住 Ctrl 点击可另开标签页。');
 }
 return true;
}
function scan(){withPaper(scanPaper)}
function scanPaper(){
 const path=solutionKey();
 const active=isSolutionPage();
 syncPage(active);
 if(!active){markTimes();if(report)clear();return}
 if(report&&report.path!==path)clear();
 const rows=stats().filter(r=>r.c.querySelector(stemSel));if(!rows.length){
  if(report&&!report.emptySince){report.emptySince=performance.now();setTimeout(schedule,800);return}
  if(report&&performance.now()-report.emptySince<800)return;
  markTimes();clear();return;
 }
 if(report)report.emptySince=0;
 const anchor=document.querySelector('app-report-overall,.report-overall-container');
 const exam=anchor?examData(anchor):{sections:[],total:rows.length};
 const blocks=splitExam(rows,exam),categories=new Map(blocks.flatMap(b=>b.items.map(r=>[r.c,b.name])));
 const keep=new Set();
 for(const r of rows){
  const old=mounted.get(r.c),stem=r.c.querySelector(stemSel);r.text=stable(stem);
  const before=report?.byNumber.get(r.n);
  if(old){placeAction(r.c,old.action.host);old.refreshComparison?.()}
  if(old&&before===r.c&&old.stem===stem&&old.text===r.text&&old.group===groupFor(r.c)&&old.matches()&&old.action.host.isConnected&&(!old.panel||old.panel.host.isConnected)&&old.parts.every(e=>e.isConnected))keep.add(r.c);
 }
 if(report?.host.isConnected&&rows.length===report.rows.length&&keep.size===rows.length&&rows.every((r,i)=>r.n===report.rows[i].n&&r.result===report.rows[i].result&&categories.get(r.c)===report.categories.get(r.c))){
  markTimes(rows,categories,report.buttons);
  const changed=exam.total!==report.exam.total||rows.some((r,i)=>r.t!==report.rows[i].t||r.rate!==report.rows[i].rate||r.topic!==report.rows[i].topic);
  report.rows=rows;report.exam=exam;report.blocks=blocks;
  for(const r of rows)report.rowByCard.set(r.c,r);
  report.fit();if(changed)report.refreshReview();return;
 }
 // Fenbi progressively inserts questions and replaces stems. Keep the open panel,
 // its controls and the active batch alive while refreshing this same paper.
 if(!paperCache)loadPaper(path);
 syncCards(rows,keep);
 const byNumber=new Map(rows.map(r=>[r.n,r.c]));
 if(report){
  Object.assign(report,{rows,blocks,exam,categories,byNumber});
  if(!report.host.isConnected)document.body.append(report.host);
  report.syncChoices(blocks);report.syncChart();report.resetModules();report.refreshReview();report.updateBatch();track();return;
 }
 const {host,shadow}=root('fenbi-study-lite');
 const nav=add(shadow,'nav'),panel=add(shadow,'aside','','panel'),header=add(panel,'header'),heading=add(header,'strong','批量分析');
 nav.setAttribute('aria-label','题号导航');
 const job={open:false,names:new Set()};
 const view=report={host,shadow,job,blocks,exam,path,rows,categories,details:panel,buttons:new Map(),reviewButtons:new Map(),difficultyButtons:new Map(),byNumber};
 view.insights=studyPaperReview.create({
  view,header,add,button,modelBadge,mathText,statsControls,session:()=>paperCache,paperTitle,cacheDigest,cacheIdentity,
  groupFor,materialNodes,level:r=>studyDifficulty.level(r.rate,difficulty),
  question:card=>stableCacheKey(questionKey(card.querySelector(stemSel),groupFor(card))),
  loadMath:async()=>{
   if(globalThis.katex)return;
   try{await (mathModule??=import(chrome.runtime.getURL('vendor/katex.min.js')))}
   catch{mathModule=null}
  },active:()=>report===view&&solutionKey()===view.path,
  target:r=>studyTiming.limit(targets,view.categories.get(r.c)),
  profile:()=>profilesLoaded?profiles.list.find(p=>p.id===profiles.active):null,
  send:(profile,review,signal)=>batchRequest({action:'review',profile,review},signal)
 });
 const toolbox=mountLiteToolbox(shadow);
 const layout=view.layout=mountLitePanel(panel,header);
 const cacheButton=button(toolbox.rail,'试卷缓存',()=>{
  const open=!panel.querySelector('.cacheList');close();if(!open)return;
  if(needsRefresh())return;
  heading.textContent='试卷与练习';cacheButton.setAttribute('aria-expanded','true');
  const list=add(panel,'div','','cacheList');
  layout.open('cache');
  view.cachePanel=studyCache.manager(list,{
   path:view.path,number:()=>view.selected,canOpen:item=>canOpenCachedPaper(view,item),
   notice:()=>paperCache.disabled?'自动缓存已关闭，开启后可恢复分析。':paperCache.error,
   onError:e=>needsRefresh(e),
   settings:async()=>{
    try{if((await chrome.runtime.sendMessage({action:'openCacheSettings'}))?.ok)return}catch(e){if(needsRefresh(e))return}
    add(list,'small','请从插件设置打开「分析缓存」。');
   }
  });
 },'cacheToggle');
 toolbox.icon(cacheButton,'M3 6h7l2 2h9v12H3zM3 6V4h7l2 2h7v2M7 12h10M7 16h6');
 cacheButton.setAttribute('aria-expanded','false');
 const reviewButton=button(toolbox.rail,'整体复盘',()=>{
  const open=!panel.querySelector('.review');job.open=false;view.box.hidden=true;view.display(open);view.updateBatch(false);
 },'reviewToggle');toolbox.icon(reviewButton,'M3 3v17h18M7 15v-4m5 4V5m5 10V8');reviewButton.setAttribute('aria-expanded','false');
 view.display=open=>{
  view.closeModels();
  view.cachePanel?.dispose();view.cachePanel=null;
  panel.querySelector('.cacheList')?.remove();cacheButton.setAttribute('aria-expanded','false');
  view.reviewButtons.clear();view.difficultyButtons.clear();panel.querySelector('.review')?.remove();view.box.scrollTop=0;
  heading.textContent=open?'整体复盘':'批量分析';reviewButton.setAttribute('aria-expanded',String(open));
  view.insights.setVisible(open);
  if(open)drawReview(add(panel,'div','','review'),view,view.rows,view.blocks,view.exam);
  layout.open(open?'review':job.open?'batch':null);
 };
 view.refreshReview=()=>{
  const review=panel.querySelector('.review');if(!review)return;
  const scroll=review.scrollTop;view.reviewButtons.clear();
  const content=document.createDocumentFragment();
  drawReview(content,view,view.rows,view.blocks,view.exam);
  review.replaceChildren(content);review.scrollTop=scroll;
 };
 function close(){job.open=false;view.box.hidden=true;view.display(false);view.updateBatch(false)}
 view.dismiss=()=>{toolbox.dismiss();if(job.open||panel.querySelector('.review,.cacheList,.modelList'))close();view.hidePeek()};
 nav.addEventListener('click',e=>{if(!e.target.closest('button'))view.dismiss()});
 button(header,'×',close,'close').setAttribute('aria-label','关闭');
 shadow.addEventListener('click',e=>{if(e.target.closest('.kit .handle,.kit .blocks,.kit .shape,.kit .cube,.kit .notes')&&(job.open||panel.querySelector('.review,.cacheList,.modelList')))close()},true);
 view.reposition=layout.fit;
 shadow.addEventListener('keydown',e=>{if(e.key==='Escape')view.dismiss()});
 batchControls(view,toolbox,blocks,job);
 modelControls(view,toolbox,heading,close);
 toolbox.rail.append(cacheButton);
 toolbox.addWindows();
 const chart=add(nav,'div','','chart');
 const headings=new Map();
 view.select=(n,reveal=true)=>{
  if(view.selected===n)return;
  if(reveal)view.reveal(n);
  for(const index of [view.reviewButtons,view.difficultyButtons]){
   index.get(view.selected)?.removeAttribute('aria-current');
   index.get(n)?.setAttribute('aria-current','true');
  }
  const previous=view.byNumber.get(view.selected);
  view.buttons.get(view.selected)?.removeAttribute('aria-current');view.selected=n;
  view.cachePanel?.select(n);
  for(const c of [previous,view.byNumber.get(n)])mounted.get(c)?.figures?.refresh();
  const b=view.buttons.get(n);if(!b)return;
  b.setAttribute('aria-current','true');
 };
 view.reveal=n=>{
  const b=view.buttons.get(n);if(!b||nav.hasAttribute('data-small'))return;
  // Follow page scrolling just far enough to clear the sticky category label.
  const rect=b.getBoundingClientRect(),bounds=chart.getBoundingClientRect();
  const top=bounds.top+headings.get(n).offsetHeight;
  if(rect.top<top)chart.scrollTop-=top-rect.top;
  else if(rect.bottom>bounds.bottom)chart.scrollTop+=rect.bottom-bounds.bottom;
 };
 view.jump=(row,source)=>{
  if(source!=='review')close();
  view.switchModule(row.c);
  if(pagePrefs.autoOpenAI)mounted.get(row.c)?.expand();
  row.c.scrollIntoView({block:row.c.offsetHeight>innerHeight*.8?'start':'center',inline:'nearest',behavior:'instant'});if(row.c.getBoundingClientRect().top<65)window.scrollBy({top:row.c.getBoundingClientRect().top-80,behavior:'instant'});
  view.select(row.n,source!=='nav');view.hidePeek();
  // Keep the clicked row selected even when the page ends before it can center.
  view.jumpAnchor={card:row.c,top:row.c.getBoundingClientRect().top};
 };
 view.syncChart=()=>{
  const scroll=chart.scrollTop,content=document.createDocumentFragment();
  headings.clear();view.buttons.clear();
  for(const {name,items} of view.blocks){
   const heading=add(content,'div',name,'category');
   for(const row of items){
    headings.set(row.n,heading);
    const b=button(content,String(row.n),()=>view.jump(row,'nav'));
    b.dataset.result=row.result;view.buttons.set(row.n,b);
    if(view.selected===row.n)b.setAttribute('aria-current','true');
   }
  }
  chart.replaceChildren(content);chart.scrollTop=scroll;
  markTimes(view.rows,view.categories,view.buttons);
 };
 view.syncChart();
 const compact=button(nav,'',()=>{close();view.toggleNav()},'compact');
 view.updateBatch();document.body.append(host);modulePages(view);responsiveNav(view,nav,compact,toolbox);track();
}
let frame=0;
function track(){
 if(!report||frame)return;
 frame=requestAnimationFrame(()=>{
  frame=0;if(!report)return;
  const anchor=report.jumpAnchor;
  if(anchor&&Math.abs(anchor.card.getBoundingClientRect().top-anchor.top)<1)return;
  report.jumpAnchor=null;
  const mid=innerHeight/2,toolY=innerHeight*.16+105;let best,dist=Infinity,near,toolDist=Infinity;
  for(const row of report.nearby.values()){
   const rect=row.c.getBoundingClientRect();if(!rect.height||rect.bottom<0||rect.top>innerHeight)continue;
   const gap=Math.max(0,rect.top-mid,mid-rect.bottom);
   if(gap<dist){best=row;dist=gap}
   const distance=Math.max(0,rect.top-toolY,toolY-rect.bottom);
   if(distance<toolDist){near=row.c;toolDist=distance}
  }
  if(!scrolling)report.alignTools(near);
  if(best)report.select(best.n);
 });
}
let scrolling=false,settleTimer=0,lastScroll=0;
function settled(){
 const remaining=115-(performance.now()-lastScroll);
 if(remaining>1){settleTimer=setTimeout(settled,remaining);return}
 settleTimer=0;scrolling=false;report?.settle();track();
}
// Coalesce text-only updates. Any structural change in the same window wins.
const figureCards=new Set();
function updateFigures(){
 if(!report?.host.isConnected||report.path!==solutionKey())return false;
 const updates=[];
 for(const card of figureCards){
  const row=report.rowByCard.get(card),info=card.querySelector('app-solution-overall');
  if(!row||!info||!card.isConnected||questionResult(card,info)!==row.result)return false;
  const t=timeValue(stable(info.querySelector('.answer-time'))),rate=siteRate(info);
  if(row.t!==t||row.rate!==rate)updates.push({row,t,rate});
 }
 let timing=false;
 for(const {row,t,rate} of updates){
  row.rate=rate;
  if(row.t===t)continue;
  row.t=t;timing=true;
  markTime(row,report.categories,report.buttons,true);
 }
 if(timing)for(const block of report.blocks)blockTimes(block);
 if(updates.length)report.refreshReview();
 return true;
}
let scheduled=false,fullScan=false;
function schedule(local=false){
 if(local!==true)fullScan=true;
 if(scheduled)return;scheduled=true;
 const path=report?.path,last=performance.now()+850;
 function run(){
  if(scrolling&&path===solutionKey()&&performance.now()<last){setTimeout(run,125);return}
  const full=fullScan;scheduled=fullScan=false;
  const handled=!full&&updateFigures();figureCards.clear();
  if(!handled)scan();
 }
 setTimeout(run,125);
}
// Replacing an analysis removes several hosts before inserting their successors.
// Only rescan if Fenbi removed a host that we still expect to be on the page.
function studyMutation(r,el){
 if(r.type!=='childList')return false;
 for(const node of r.addedNodes)if(node.nodeType!==1||!node.localName.startsWith('fenbi-study-'))return false;
 for(const node of r.removedNodes){
  if(node.nodeType!==1||!node.localName.startsWith('fenbi-study-'))return false;
  if(node.isConnected)continue;
  const card=el?.closest('.ti-container'),state=mounted.get(card);
  if(node===report?.host||node===sources.get(card)?.host||node===state?.action.host||
     node===state?.panel?.host||state?.parts.includes(node))return false;
 }
 return true;
}
const observer=new MutationObserver(records=>{
 if(!report&&!isSolutionPage())return;
 if(report?.path!==solutionKey()){schedule();return}
 if(fullScan)return;
 const structural=records.some(r=>{
  const el=r.target.nodeType===1?r.target:r.target.parentElement;
  if(moduleSwap(r)||studyMutation(r,el))return false;
  if([...r.removedNodes].some(node=>moduleSlots.has(node)))return true;
  // Folded discussions, video and explanations are read on demand. Their
  // contents don't affect the index. Still catch replaced sections and cards.
  if(el?.closest('.title-right,[id^="section-solution-"],[id^="section-discussion-"],[id^="section-note-"],[id^="section-video-"]'))return false;
  // Image nodes may also be inserted in place of placeholders. Their text
  // and answer labels have not changed, and extraction reads the live DOM.
  if(r.type==='childList'&&el?.closest('.question-choice-container')&&
     [...r.addedNodes,...r.removedNodes].every(n=>n.nodeName==='IMG')){
   const state=mounted.get(el.closest('.ti-container'));
   if(state&&!state.fingerprint)return false;
  }
  if(el?.closest('app-solution-overall .correct-rate,app-solution-overall .answer-time')&&
     (r.type==='characterData'||[...r.addedNodes,...r.removedNodes].every(n=>n.nodeType===3))){
   const card=el.closest('.ti-container');
   if(report.rowByCard.has(card)){figureCards.add(card);return false}
  }
  if(el?.closest('.ti-container,.chapter-container,.chapter-card,.material-content,app-materials,app-material'))return true;
  return [...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches('.ti-container,.chapter-container,.chapter-card,fenbi-study-lite')||n.querySelector('.ti-container,.chapter-container,.chapter-card')));
 });
 if(structural||figureCards.size)schedule(!structural);
});
observer.observe(document.body,{childList:true,subtree:true,characterData:true});
// Make the destination visible before the native answer card scrolls to it.
window.addEventListener('click',e=>{
 if(!pagePrefs.moduleOnly||!report)return;
 const target=e.target.closest?.('app-answer-card .answer-btn');
 const card=target&&report.byNumber.get(Number(stable(target)));
 if(card)report.switchModule(card);
},true);
// Outside the closed shadow root, internal clicks are retargeted to the host.
window.addEventListener('click',e=>{
 if(report&&!e.composedPath().includes(report.host))report.dismiss();
},true);
let horizontal=window.scrollX;
window.addEventListener('scroll',e=>{
 if(!report||e.target!==document&&!e.target?.closest?.('.tis-container,.solution-main,.questions-main'))return;
 if(horizontal!==window.scrollX){horizontal=window.scrollX;report?.fit()}
 scrolling=true;lastScroll=performance.now();
 if(!settleTimer)settleTimer=setTimeout(settled,115);
 if(report.jumpAnchor)track();
},{passive:true,capture:true});
window.addEventListener('resize',()=>{report?.watchCenter();report?.fit();report?.reposition();track()});
window.addEventListener('popstate',schedule);window.navigation?.addEventListener('navigatesuccess',schedule);scan();
})();
