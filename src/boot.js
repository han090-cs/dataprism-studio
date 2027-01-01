/* ---------- shell, events ---------- */
function edaRender(){
  const body=$('#eda-body');if(!body||!EDA_M)return;
  EDA_FIX.clear();
  $$('#eda-nav button').forEach(b=>{const on=b.dataset.edaStage===EDA_ST.stage;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);});
  const heavy=(EDA_ST.stage==='rel'||EDA_ST.stage==='find'||EDA_ST.stage==='target')&&DS.n*DS.cols.length>150000&&!EDA_M.rel;
  const go=()=>{let h;try{h=EDA_VIEW[EDA_ST.stage]();}catch(e){console.error(e);h=`<div class="card"><p class="err">${esc(e.message||String(e))}</p></div>`;}
    body.innerHTML=h;drawCharts(body);};
  if(heavy){body.innerHTML='<div class="card"><p class="muted">Calculating…</p></div>';setTimeout(go,30);}else go();
}
/* columns can move or vanish after a fix, so remember the picks by name */
const edaNames=()=>{const n=i=>(i===null||i===undefined||!DS.cols[i])?null:DS.cols[i].name;return {target:n(EDA_ST.target),grp:n(EDA_ST.grp),outCol:n(EDA_ST.outCol),pair:EDA_ST.pair?EDA_ST.pair.map(n):null,tpair:n(EDA_ST.tpair)};};
function edaRemap(o){
  const ix=n=>{if(n===null)return null;const k=DS.cols.findIndex(c=>c.name===n);return k<0?null:k;};
  EDA_ST.target=ix(o.target);EDA_ST.grp=ix(o.grp);EDA_ST.outCol=ix(o.outCol);EDA_ST.tpair=ix(o.tpair);
  if(o.pair){const a=ix(o.pair[0]),b=ix(o.pair[1]);EDA_ST.pair=(a===null||b===null)?null:[a,b];}else EDA_ST.pair=null;
}
function edaSave(){const n=edaNames();return {notes:EDA_ST.notes,hide:EDA_ST.hide,stage:EDA_ST.stage,target:n.target,grp:n.grp};}
function edaLoad(o){
  EDA_ST=edaFresh();EDA_M=null;if(!o||typeof o!=='object')return;
  if(typeof o.notes==='string')EDA_ST.notes=o.notes.slice(0,20000);
  if(Array.isArray(o.hide))EDA_ST.hide=o.hide.map(String).slice(0,500);
  if(EDA_STAGES.some(s=>s[0]===o.stage))EDA_ST.stage=o.stage;
  const ix=n=>{if(typeof n!=='string')return null;const k=DS.cols.findIndex(c=>c.name===n);return k<0?null:k;};
  EDA_ST.target=ix(o.target);EDA_ST.grp=ix(o.grp);
}
function edaFix(fn){
  const y=window.scrollY,keep=edaNames();
  try{pushUndo();let msg;try{msg=fn();}catch(e){popUndo();throw e;}DS.log.push(msg);edaRemap(keep);
    chipUpdate();DATA_PANELS.forEach(id=>{delete $('#p-'+id).dataset.ready;});showTab('eda',false);window.scrollTo(0,y);toast(msg);}
  catch(e){toast(e.message||String(e));}
}
function edaGo(spec){
  const p=spec.split('|'),tab=p[0],pre=p[1],id=p[2];let preset={};
  if(id==='lin'){preset={x:+p[3],y:+p[4]};}
  else if(id==='cs'){preset={a:+p[3],b:+p[4]};}
  else if(id==='auto'){const y=+p[3],g=+p[4],lv=levelsOf(g).length;goPreset('tests','t',lv===2?'t2':'aov',{y,g});return;}
  else{p.slice(3).forEach(kv=>{const k=kv.indexOf(':'),key=kv.slice(0,k),val=kv.slice(k+1);preset[key]=key==='p'?val.split(',').map(Number):(key==='ok'?val:+val);});}
  goPreset(tab,pre,id,preset);
}
function edaSetStage(s){
  if(s==='__report'){showTab('report',true);return;}
  EDA_ST.stage=s;edaRender();window.scrollTo({top:Math.max(0,($('#eda-nav').getBoundingClientRect().top+window.scrollY)-70),behavior:'auto'});
}
BUILD.eda=function(){
  const pn=$('#p-eda');EDA_M=edaModel();
  const bad=EDA_M.issues.filter(x=>x.sev==='high'||x.sev==='med').length;
  pn.innerHTML=header('EDA','Explore your data in order: what you have, what is wrong, what each column looks like, how columns relate, what explains your target, and a findings list to export. Fixes are one tap and can be undone.')+
   `<nav id="eda-nav" class="eda-nav" role="tablist" aria-label="EDA steps">${EDA_STAGES.map(([id,l],k)=>`<button type="button" role="tab" data-eda-stage="${id}">${k+1} ${l}${id==='quality'&&bad?` <span class="bdg">${bad}</span>`:''}</button>`).join('')}</nav><div id="eda-body"></div>
   <div class="eda-foot"><button class="btn" data-proj="undo" type="button"${UNDO.length?'':' disabled'}>Undo last fix${UNDO.length?` (${UNDO.length})`:''}</button></div>`;
  if(!pn._edaWired){
    pn._edaWired=true;
    pn.addEventListener('click',e=>{
      const t=e.target;let el;
      if((el=t.closest('[data-eda-stage]'))){edaSetStage(el.dataset.edaStage);return;}
      if((el=t.closest('[data-eda-fix]'))){const fn=EDA_FIX.get(+el.dataset.edaFix);if(fn)edaFix(fn);return;}
      if((el=t.closest('[data-pair]'))){const q=el.dataset.pair.split(',').map(Number);EDA_ST.pair=q;const d=$('#eda-detail');if(d){d.innerHTML=edaDetail(q[0],q[1]);drawCharts(d);d.scrollIntoView({block:'nearest',behavior:'smooth'});}return;}
      if((el=t.closest('[data-tpair]'))){EDA_ST.tpair=+el.dataset.tpair;const d=$('#eda-tdetail');if(d){d.innerHTML=edaDetail(EDA_ST.tpair,edaTarget());drawCharts(d);d.scrollIntoView({block:'nearest',behavior:'smooth'});}return;}
      if((el=t.closest('[data-eda-go]'))){try{edaGo(el.dataset.edaGo);}catch(err){toast(err.message);}return;}
      if((el=t.closest('[data-eda-act]'))){
        const a=el.dataset.edaAct;
        if(a==='more'){EDA_ST.shown+=12;edaRender();return;}
        const d=edaDoc(EDA_M.doc||edaFindings());
        if(a==='copy-md')copyText(edaMD(d),'Report copied as Markdown.');
        else if(a==='save-md')saveFile((DS.name.replace(/\.[^.]+$/,'').replace(/[^\w.-]+/g,'_')||'data')+'_eda.md',edaMD(d),'text/markdown');
        else if(a==='save-html')saveFile((DS.name.replace(/\.[^.]+$/,'').replace(/[^\w.-]+/g,'_')||'data')+'_eda.html',edaHTML(d),'text/html');
        else if(a==='save-ipynb'){const st=DS.name.replace(/\.[^.]+$/,'').replace(/[^\w.-]+/g,'_')||'data';saveFile(`eda_${st}.ipynb`,edaToIpynb(edaPyBlueprint()),'application/x-ipynb+json');}
        else if(a==='save-py'){const st=DS.name.replace(/\.[^.]+$/,'').replace(/[^\w.-]+/g,'_')||'data';saveFile(`eda_${st}.py`,edaToPy(edaPyBlueprint()),'text/x-python');}
        else if(a==='copy-py')copyText(edaToPy(edaPyBlueprint()),'Python script copied.');
        else if(a==='drift-clear'){EDA_ST.drift=null;EDA_ST.driftName='';edaRender();}
      }
    });
    pn.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.clk')){e.preventDefault();e.target.click();}});
    pn.addEventListener('change',e=>{
      const t=e.target;
      if(t.id==='eda-sort'){EDA_ST.sort=t.value;edaRender();}
      else if(t.id==='eda-filter'){EDA_ST.filter=t.value;EDA_ST.shown=12;edaRender();}
      else if(t.id==='eda-grp'){EDA_ST.grp=t.value===''?null:+t.value;edaRender();}
      else if(t.id==='eda-maxc'){EDA_ST.maxc=+t.value;EDA_ST.pair=null;edaRender();}
      else if(t.id==='eda-target'){EDA_ST.target=+t.value;EDA_ST.tpair=null;edaRender();}
      else if(t.id==='eda-outcol'){EDA_ST.outCol=+t.value;edaRender();}
      else if(t.id==='eda-colab'){EDA_ST.colab=t.checked;edaRender();}
      else if(t.id==='eda-drift-file'){const f=t.files&&t.files[0];if(f)edaRunDrift(f);t.value='';}
      else if(t.dataset&&t.dataset.edaHide!==undefined){const k=t.dataset.edaHide,i=EDA_ST.hide.indexOf(k);if(t.checked){if(i>=0)EDA_ST.hide.splice(i,1);}else if(i<0)EDA_ST.hide.push(k);}
    });
    pn.addEventListener('input',e=>{if(e.target.id==='eda-notes')EDA_ST.notes=e.target.value;});
  }
  edaRender();
};

/* ================= BOOT ================= */
const NAV_GROUPS=[
  ['Workspace',['report','data','eda']],
  ['Analysis',['explore','charts','tests','ci','reg','adv']],
  ['Reference',['prob','sci','ai','guide']]
];
const tabLabel=id=>(TABS.find(t=>t[0]===id)||[id,id])[1];
$('#tabs').innerHTML=NAV_GROUPS.map(([g,ids])=>`<div class="sb-grp">${g}</div>`+ids.map(id=>`<button type="button" role="tab" data-t="${id}">${tabLabel(id)}</button>`).join('')).join('');
const sbSide=$('#sb-side'),sbBack=$('#sb-backdrop'),sbMenu=$('#sb-menu-btn'),sbClose=$('#sb-close-btn');
const setDrawer=open=>{
  if(!sbSide)return;
  sbSide.classList.toggle('open',open);
  if(sbBack)sbBack.hidden=!open;
  if(sbMenu)sbMenu.setAttribute('aria-expanded',String(open));
};
if(sbMenu)sbMenu.addEventListener('click',()=>setDrawer(!sbSide.classList.contains('open')));
if(sbClose)sbClose.addEventListener('click',()=>setDrawer(false));
if(sbBack)sbBack.addEventListener('click',()=>setDrawer(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape')setDrawer(false);});
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b){showTab(b.dataset.t,true);setDrawer(false);}});
(function initTheme(){
  const btn=$('#sb-theme-btn');
  const sunSvg='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  const moonSvg='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  const apply=mode=>{
    document.documentElement.setAttribute('data-theme',mode);
    if(btn)btn.innerHTML=(mode==='dark'?sunSvg+'<span>Light mode</span>':moonSvg+'<span>Dark mode</span>');
    try{localStorage.setItem('sb-theme',mode);}catch(e){}
  };
  let saved='light';
  try{const v=localStorage.getItem('sb-theme');if(v==='dark'||v==='light')saved=v;}catch(e){}
  apply(saved);
  if(btn)btn.addEventListener('click',()=>apply(document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark'));
})();
$('#pasteBtn').addEventListener('click',()=>{showTab('data',true);setTimeout(()=>{const t=$('#pasteBox');if(t)t.focus();},60);});
document.addEventListener('change',e=>{if(e.target&&e.target.type==='file'&&!e.target.dataset.local){const f=e.target.files[0];if(f)readFile(f);e.target.value='';}});
let dragN=0;
const hasFiles=e=>e.dataTransfer&&Array.from(e.dataTransfer.types||[]).some(t=>t==='Files'||t==='application/x-moz-file');
document.addEventListener('dragenter',e=>{if(hasFiles(e)){e.preventDefault();dragN++;$('#dropAll').hidden=false;}},true);
document.addEventListener('dragleave',e=>{if(hasFiles(e)){dragN=Math.max(0,dragN-1);if(!dragN)$('#dropAll').hidden=true;}},true);
document.addEventListener('dragover',e=>{if(hasFiles(e)){e.preventDefault();e.dataTransfer.dropEffect='copy';}},true);
document.addEventListener('drop',e=>{
  if(!hasFiles(e))return;
  e.preventDefault();dragN=0;$('#dropAll').hidden=true;
  let f=e.dataTransfer.files&&e.dataTransfer.files[0];
  if(!f&&e.dataTransfer.items){for(const it of e.dataTransfer.items){if(it.kind==='file'){f=it.getAsFile();if(f)break;}}}
  if(f)readFile(f);else toast('No file was received. Use Open CSV or Paste CSV instead.');
},true);
let rt;window.addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>drawCharts($('#p-'+cur)),120);});
loadText('sample_students.csv',sampleCSV(),true);
const h=(location.hash||'').slice(1);
if(h&&TABS.some(t=>t[0]===h))showTab(h,false);
