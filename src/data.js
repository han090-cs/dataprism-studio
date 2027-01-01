/* ================= DATA ROBUSTNESS: encodings, JSON, undo, projects, sheets, extra cleaning steps ================= */
const BAD_EXT=/\.(pdf|docx?|pptx?|zip|gz|7z|rar|png|jpe?g|gif|webp|bmp|svg|mp3|mp4|mov|wav|exe|dmg|apk|pages|key)$/i;
function decodeBuf(buf){
  const b=new Uint8Array(buf);let enc='utf-8',off=0;
  if(b[0]===0xEF&&b[1]===0xBB&&b[2]===0xBF)off=3;
  else if(b[0]===0xFF&&b[1]===0xFE){enc='utf-16le';off=2;}
  else if(b[0]===0xFE&&b[1]===0xFF){enc='utf-16be';off=2;}
  else if(b.length>3&&b[1]===0&&b[3]===0&&b[0]!==0)enc='utf-16le';
  else if(b.length>3&&b[0]===0&&b[2]===0&&b[1]!==0)enc='utf-16be';
  try{return {text:new TextDecoder(enc,{fatal:enc==='utf-8'}).decode(off?b.subarray(off):b),enc};}
  catch(e){return {text:new TextDecoder('windows-1252').decode(b),enc:'windows-1252'};}
}
function jsonToCSV(o){
  const unwrap=x=>{
    if(Array.isArray(x))return x;
    if(x&&typeof x==='object'){
      const ent=Object.entries(x),arrs=ent.filter(([,v])=>Array.isArray(v)&&v.length&&v[0]&&typeof v[0]==='object');
      if(arrs.length===1)return arrs[0][1];
      if(ent.length&&ent.every(([,v])=>Array.isArray(v)&&(!v.length||typeof v[0]!=='object'))){const n=Math.max(...ent.map(([,v])=>v.length));return Array.from({length:n},(_,i)=>Object.fromEntries(ent.map(([k,v])=>[k,v[i]])));}
      return [x];
    }
    return null;
  };
  let rows=unwrap(o);need(rows&&rows.length,'That JSON does not contain table-like data (a list of records).');
  if(Array.isArray(rows[0])){const hdr=rows[0].map(String);rows=rows.slice(1).map(r=>Object.fromEntries(hdr.map((h,i)=>[h,r[i]])));}
  const flat=(v,pre,out,d)=>{
    if(v&&typeof v==='object'&&!Array.isArray(v)&&d<2){for(const [k,q] of Object.entries(v))flat(q,pre?pre+'.'+k:k,out,d+1);}
    else out[pre]=Array.isArray(v)?v.map(x=>(x&&typeof x==='object')?JSON.stringify(x):x).join(';'):((v&&typeof v==='object')?JSON.stringify(v):v);
  };
  const fr=rows.map(r=>{const out={};if(r&&typeof r==='object'&&!Array.isArray(r))flat(r,'',out,0);else out.value=r;return out;}),seen=new Set(),keys=[];
  fr.forEach(r=>Object.keys(r).forEach(k=>{if(!seen.has(k)){seen.add(k);keys.push(k);}}));
  need(keys.length>0,'That JSON has no fields to turn into columns.');
  const q=s=>{s=(s===null||s===undefined)?'':String(s);return /[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
  return [keys.map(q).join(','),...fr.map(r=>keys.map(k=>q(r[k])).join(','))].join('\n');
}
function handleText(name,text,enc){
  const t=text.replace(/^\uFEFF/,'').trim();
  if(t[0]==='{'||t[0]==='['){
    let obj;try{obj=JSON.parse(t);}catch(e){obj=undefined;}
    if(obj!==undefined){
      if(obj&&(obj.statbook||(typeof obj.csv==='string'&&obj.saved&&obj.name))){loadProject(obj);return;}
      try{loadText(name,jsonToCSV(obj),false,{extraLog:'Converted JSON records to a table.'});}catch(e){toast(e.message);}
      return;
    }
    if(t[0]==='{'&&t.indexOf('\n')>0){
      try{const objs=t.split(/\r?\n/).filter(l=>l.trim()).map(l=>JSON.parse(l));loadText(name,jsonToCSV(objs),false,{extraLog:'Converted JSON lines to a table.'});return;}catch(e){}
    }
  }
  loadText(name,text);
  if(enc&&enc!=='utf-8'&&DS&&DS.name===name){DS.log.push(`File text was read as ${enc}.`);}
}
function readFile(f){
  if(/\.(xlsx|xls|xlsm|xlsb|ods)$/i.test(f.name)){loadXLSX(f);return;}
  if(/\.numbers$/i.test(f.name)){toast('Apple Numbers files are not supported. Export as CSV first.');return;}
  if(BAD_EXT.test(f.name)){toast(`“${f.name}” is not a data table. Use CSV, TSV, TXT, JSON or Excel files.`);return;}
  if(f.size>60e6){toast('That file is over 60 MB, which is too big for the browser. Keep the columns you need in a spreadsheet and save a smaller copy.');return;}
  const fr=new FileReader();
  fr.onload=()=>{const d=decodeBuf(fr.result);handleText(f.name,d.text,d.enc);};
  fr.onerror=()=>toast('Could not read that file.');fr.readAsArrayBuffer(f);
}
/* ---------- undo ---------- */
const UNDO=[];
function pushUndo(){
  if(!DS)return;UNDO.push({body:DS.body.map(r=>r.slice()),names:DS.cols.map(c=>c.name),types:DS.cols.map(c=>c.type),log:DS.log.slice()});
  const cells=DS.body.length*DS.cols.length,cap=cells>1500000?2:(cells>300000?5:10);while(UNDO.length>cap)UNDO.shift();
}
function popUndo(){
  const s=UNDO.pop();if(!s)return false;
  DS.body=s.body;DS.log=s.log;DS.cols=s.names.map((nm,j)=>({name:nm,type:s.types[j]}));rebuild();return true;
}
/* ---------- project files ---------- */
const LABMAP={tests:'t',ci:'c',reg:'r',charts:'g',explore:'x',adv:'a'};
function captureLab(panel,pre){
  const pn=$('#p-'+panel);if(!pn||!pn.dataset.ready)return null;const sel=$('#'+pre+'sel',pn);if(!sel)return null;
  const f={},mu={};
  $$('[id^="'+pre+'-"]',pn).forEach(el=>{const k=el.id.slice(pre.length+1);f[k]=el.type==='checkbox'?el.checked:el.value;});
  $$('input[data-multi]',pn).forEach(el=>{const k=el.dataset.multi;mu[k]=mu[k]||[];if(el.checked)mu[k].push(+el.value);});
  return {sel:sel.value,f,mu};
}
function restoreLab(panel,pre,st){
  showTab(panel,false);const sel=$('#'+pre+'sel'),form=$('#'+pre+'form');if(!sel||!form||!st)return;
  if(Array.from(sel.options).some(o=>o.value===st.sel)){sel.value=st.sel;sel.dispatchEvent(new Event('change',{bubbles:true}));}
  Object.keys(st.f).forEach(k=>{
    const el=$('#'+pre+'-'+k);if(!el)return;
    if(el.type==='checkbox'){el.checked=!!st.f[k];}
    else if(el.tagName==='SELECT'){if(Array.from(el.options).some(o=>o.value===st.f[k])){el.value=st.f[k];el.dispatchEvent(new Event('change',{bubbles:true}));}}
    else{el.value=st.f[k];}
  });
  Object.keys(st.mu||{}).forEach(k=>{$$('input[data-multi="'+k+'"]',form).forEach(x=>{x.checked=st.mu[k].includes(+x.value);});});
  form.dispatchEvent(new Event('change',{bubbles:true}));
}
function captureProject(){
  const labs={};Object.keys(LABMAP).forEach(p=>{const s=captureLab(p,LABMAP[p]);if(s)labs[p]=s;});
  return {statbook:1,saved:new Date().toISOString(),name:DS.name,delim:DS.delim,csv:toCSV(),src:DS.src,log:DS.log,types:DS.cols.map(c=>c.type),tab:cur,labs,eda:edaSave()};
}
function loadProject(o){
  try{
    need(typeof o.csv==='string'&&o.csv.length>0,'This project file is damaged: it has no data.');
    const d=buildDataset(o.name||'project data',o.csv,true);
    d.src=typeof o.src==='string'?o.src:o.csv;d.log=Array.isArray(o.log)?o.log.map(String):[];
    (o.types||[]).forEach((t,j)=>{if(d.cols[j]&&(t==='num'||t==='cat')){d.cols[j].type=t;applyType(d.cols[j],d.delim);}});
    DS=d;UNDO.length=0;chipUpdate();edaLoad(o.eda);DATA_PANELS.forEach(id=>{delete $('#p-'+id).dataset.ready;});
    const labs=o.labs||{};Object.keys(LABMAP).forEach(p=>{if(labs[p])restoreLab(p,LABMAP[p],labs[p]);});
    showTab(TABS.some(t=>t[0]===o.tab)&&o.tab!=='ai'?o.tab:'report',true);
    if(typeof sbAutosaveSoon==='function')sbAutosaveSoon();
    toast(`Opened project “${d.name}”: ${d.n} rows × ${d.cols.length} columns.`);
  }catch(e){toast(e.message||'Could not open that project file.');}
}
function saveProject(){
  const base=(DS.name.replace(/\.[^.\]]+$/,'').replace(/[^\w.-]+/g,'_')||'analysis');
  saveFile(base+'.statbook.json',JSON.stringify(captureProject()),'application/json');
}
/* ---------- Excel sheets ---------- */
let WB=null;
function sheetInfo(nm){try{const ws=WB.wb.Sheets[nm],ref=ws&&ws['!ref'];if(!ref)return null;const r=window.XLSX.utils.decode_range(ref);return {rows:r.e.r-r.s.r+1,cols:r.e.c-r.s.c+1};}catch(e){return null;}}
function useSheet(nm){
  try{
    const csv=window.XLSX.utils.sheet_to_csv(WB.wb.Sheets[nm],{FS:',',blankrows:false,rawNumbers:true});need(csv.trim()!=='','That sheet is empty.');
    const multi=WB.wb.SheetNames.length>1;
    loadText(multi?`${WB.file} [${nm}]`:WB.file,csv,false,{onDone:()=>{if(DS&&multi){DS.sheets=WB.wb.SheetNames.slice();DS.sheet=nm;}}});
  }catch(e){toast(e.message||'Could not read that sheet.');}
}
function sheetPicker(){
  let d=$('#shDlg');if(!d){d=document.createElement('div');d.id='shDlg';d.hidden=true;document.body.appendChild(d);}
  d.innerHTML=`<div class="dlg" role="dialog" aria-modal="true" aria-label="Choose a sheet"><h3>Which sheet?</h3><p class="muted" style="margin:6px 0 10px">${esc(WB.file)} has ${WB.wb.SheetNames.length} sheets. Pick one to analyze. You can switch later in the Data tab.</p>
  <div class="shlist">${WB.wb.SheetNames.map((n,i)=>{const s=sheetInfo(n);return `<button class="btn" data-sheet="${i}" type="button"><b>${esc(n)}</b>${s?` <span class="muted">${s.rows} rows × ${s.cols} columns</span>`:''}</button>`;}).join('')}</div>
  <div style="margin-top:12px"><button class="btn" data-a="close" type="button">Cancel</button></div></div>`;
  d.hidden=false;
  d.onclick=e=>{const b=e.target.closest('button');
    if(b&&b.dataset.sheet!==undefined){d.hidden=true;useSheet(WB.wb.SheetNames[+b.dataset.sheet]);}
    else if((b&&b.dataset.a==='close')||e.target===d)d.hidden=true;};
}
function sheetCard(){
  return (DS.sheets&&WB&&DS.sheets.length>1)?`<div class="card"><label class="fld"><span class="lbl">Excel sheet</span><select id="sheetSel">${DS.sheets.map(n=>`<option value="${esc(n)}"${n===DS.sheet?' selected':''}>${esc(n)}</option>`).join('')}</select></label><p class="muted" style="margin-top:6px">Switching sheets loads that sheet and discards cleaning steps on this one.</p></div>`:'';
}
/* ---------- extra cleaning steps ---------- */
PREP.push(
 {id:'header',name:'Use a lower row as the column names',desc:'Excel exports often have a title or notes above the real header. Type which row of the current table holds the names. Rows above it are removed. Row 1 is the first data row shown in the preview.',
  fields:[{id:'k',t:'text',l:'Row number that holds the names'}],
  apply(v){
    const k=parseInt(v.k,10),all=[DS.cols.map(c=>c.name),...DS.body];need(k>=1&&k<=all.length-2,`Type a row number from 1 to ${all.length-2}.`);
    const seen={},names=all[k].map((h,i)=>String(h).trim()||('column_'+(i+1))).map(h=>{if(seen[h]){seen[h]++;return h+'_'+seen[h];}seen[h]=1;return h;});
    DS.body=all.slice(k+1);DS.cols=names.map((nm,j)=>makeCol(nm,DS.body.map(r=>r[j]),DS.delim));DS.n=DS.body.length;
    return `Used row ${k} as the column names and removed the rows above it.`;
  }},
 {id:'nohdr',name:'Treat the header row as data',desc:'Use this when the file had no header and the first data row was taken as the column names. Columns are renamed column_1, column_2, …',fields:[],
  apply(){const hdr=DS.cols.map(c=>c.name);DS.body=[hdr,...DS.body];DS.cols=hdr.map((_,j)=>makeCol('column_'+(j+1),DS.body.map(r=>r[j]),DS.delim));DS.n=DS.body.length;return 'Treated the header row as data and named the columns column_1, column_2, …';}},
 {id:'sort',name:'Sort rows',desc:'Order the rows by one column. Do this before time-series analysis if your rows are not in time order.',
  fields:[{id:'c',t:'any',l:'Sort by'},{id:'d',t:'sel',l:'Order',o:[['asc','Smallest first (A to Z)'],['desc','Largest first (Z to A)']]}],
  apply(v){
    const j=v.c,col=DS.cols[j],num=col.type==='num',dir=v.d==='desc'?-1:1;
    const idx=DS.body.map((r,i)=>[isMissing(r[j])?null:(num?parseNum(r[j],DS.delim):r[j]),i]);
    idx.sort((a,b)=>{if(a[0]===null&&b[0]===null)return a[1]-b[1];if(a[0]===null)return 1;if(b[0]===null)return -1;const c=num?a[0]-b[0]:String(a[0]).localeCompare(String(b[0]),undefined,{numeric:true});return c?c*dir:a[1]-b[1];});
    DS.body=idx.map(q=>DS.body[q[1]]);rebuild();return `Sorted rows by ${col.name} (${dir>0?'ascending':'descending'}).`;
  }},
 {id:'sample',name:'Take a random sample of rows',desc:'Keep a random subset of the rows. Helps when a very large file is slow. The sample is reproducible.',fields:[{id:'n',t:'text',l:'Number of rows to keep'}],
  apply(v){
    const n=parseInt(v.n,10);need(n>=2&&n<DS.body.length,`Type a number from 2 to ${DS.body.length-1}.`);
    const r=rng(12345),idx=DS.body.map((_,i)=>i);for(let i=idx.length-1;i>0;i--){const j=Math.floor(r()*(i+1));const t=idx[i];idx[i]=idx[j];idx[j]=t;}
    const keep=idx.slice(0,n).sort((a,b)=>a-b);DS.body=keep.map(i=>DS.body[i]);rebuild();return `Kept a random sample of ${n} rows.`;
  }},
 {id:'datepart',name:'Extract date parts',desc:'Turn a date column into numeric columns: year, month, day, weekday (1 = Monday) and days since the earliest date.',
  fields:[{id:'c',t:'any',l:'Date column'},{id:'o',t:'sel',l:'Order for dd/mm/yyyy style dates',o:[['dmy','Day/month/year (15/03/2024)'],['mdy','Month/day/year (03/15/2024)']]}],
  apply(v){
    const j=v.c,mk=(y,mo,d)=>{if(mo<1||mo>12||d<1||d>31)return null;const t=Date.UTC(y,mo-1,d);return new Date(t).getUTCMonth()===mo-1?t:null;};
    const P=s=>{s=normDigits(String(s)).trim();if(!s)return null;let m=s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);if(m)return mk(+m[1],+m[2],+m[3]);
      m=s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);if(m){let y=+m[3];if(y<100)y+=y<70?2000:1900;return v.o==='mdy'?mk(y,+m[1],+m[2]):mk(y,+m[2],+m[1]);}return null;};
    const ts=DS.body.map(r=>P(r[j])),ok=ts.filter(t=>t!==null);need(ok.length>=2,'Could not read dates in that column. Check the format and the order choice.');
    const min=Math.min(...ok),nm=DS.cols[j].name,U=t=>new Date(t),parts=[['year',t=>U(t).getUTCFullYear()],['month',t=>U(t).getUTCMonth()+1],['day',t=>U(t).getUTCDate()],['weekday',t=>((U(t).getUTCDay()+6)%7)+1],['days_since_start',t=>Math.round((t-min)/86400000)]];
    const added=parts.map(([k,f])=>addColumn(`${nm}_${k}`,ts.map(t=>t===null?null:f(t))));
    return `Extracted ${added.join(', ')} from ${nm} (${ok.length} of ${ts.length} dates read).`;
  }},
 {id:'melt',name:'Stack columns into long format',desc:'Turn several numeric columns (for example week1, week2, week3) into two columns: which column the value came from, and the value. This gives repeated measures a tidy shape for charts, two-way ANOVA and group tests. Keep an ID column so you know which rows belong to the same subject.',
  fields:[{id:'c',t:'multi',l:'Columns to stack (tick 2 or more)'},{id:'n',t:'text',l:'Name for the label column (e.g. week)'},{id:'vn',t:'text',l:'Name for the value column (e.g. score)'}],
  apply(v){
    const cols=v.c;need(cols.length>=2,'Tick at least 2 columns.');const keep=DS.cols.map((_,i)=>i).filter(i=>!cols.includes(i)),nm=String(v.n).trim()||'variable',vn=String(v.vn).trim()||'value';
    need(nm!==vn&&!keep.some(i=>DS.cols[i].name===nm||DS.cols[i].name===vn),'Choose names that no other column uses.');
    const body=[];DS.body.forEach(r=>{cols.forEach(c=>{body.push([...keep.map(i=>r[i]),DS.cols[c].name,r[c]]);});});
    const names=[...keep.map(i=>DS.cols[i].name),nm,vn];DS.body=body;DS.cols=names.map((n,j)=>makeCol(n,body.map(r=>r[j]),DS.delim));DS.n=body.length;
    DS.cols[DS.cols.length-2].type='cat';applyType(DS.cols[DS.cols.length-2],DS.delim);
    return `Stacked ${cols.length} columns into long format: ${body.length} rows, with ${nm} as the label and ${vn} as the value.`;
  }},
 {id:'extractnum',name:'Pull a number out of text',desc:'Create a numeric column from text such as “12 kg”, “3.5 hours” or “Grade 7”: the first number found in each cell.',fields:[{id:'c',t:'any',l:'Text column'}],
  apply(v){
    const j=v.c,out=DS.body.map(r=>{const m=normDigits(String(r[j])).match(/[-+]?\d[\d,]*\.?\d*(?:[eE][-+]?\d+)?|[-+]?\.\d+/);if(!m)return null;const x=parseFloat(m[0].replace(/,/g,''));return isFinite(x)?x:null;});
    const got=out.filter(x=>x!==null).length;need(got>0,'No numbers were found in that column.');const nm=addColumn(`num_${DS.cols[j].name}`,out);
    return `Added ${nm}: the first number in each ${DS.cols[j].name} cell (${got} found).`;
  }},
 {id:'numpair',name:'Compute ratio or difference (A / B, A − B)',desc:'Create a new numeric column from two existing numeric columns.',
  fields:[{id:'a',t:'num',l:'Column A'},{id:'b',t:'num',l:'Column B'},{id:'op',t:'sel',l:'Operation',o:[['ratio','Ratio (A / B)'],['diff','Difference (A − B)'],['sum','Sum (A + B)'],['prod','Product (A × B)']]}],
  apply(v){
    need(v.a!==v.b,'Pick two different numeric columns.');
    const A=DS.cols[v.a].num,B=DS.cols[v.b].num;
    const out=A.map((a,i)=>{const b=B[i];if(a===null||b===null)return null;if(v.op==='ratio')return b!==0?a/b:null;if(v.op==='diff')return a-b;if(v.op==='sum')return a+b;return a*b;});
    need(out.some(x=>x!==null),'No complete numeric pairs could be computed.');
    const tag={ratio:'per',diff:'minus',sum:'plus',prod:'times'}[v.op];
    const nm=addColumn(`${DS.cols[v.a].name}_${tag}_${DS.cols[v.b].name}`,out);
    return `Added column ${nm} (${DS.cols[v.a].name} ${tag} ${DS.cols[v.b].name}).`;
  }},
 {id:'combine',name:'Combine two columns into one group',desc:'Join two category columns, for example sex and treatment, into one column such as “F · drug”.',
  fields:[{id:'a',t:'any',l:'First column'},{id:'b',t:'any',l:'Second column'}],
  apply(v){
    need(v.a!==v.b,'Pick two different columns.');const out=DS.body.map(r=>(isMissing(r[v.a])||isMissing(r[v.b]))?'':`${r[v.a]} · ${r[v.b]}`),n0=`${DS.cols[v.a].name}_${DS.cols[v.b].name}`;
    let nm=n0,k=2;while(DS.cols.some(c=>c.name===nm))nm=`${n0}_${k++}`;DS.body.forEach((r,i)=>r.push(out[i]));
    const col=makeCol(nm,out,DS.delim);col.type='cat';applyType(col,DS.delim);DS.cols.push(col);return `Added ${nm}, combining ${DS.cols[v.a].name} and ${DS.cols[v.b].name} (${col.uniq} groups).`;
  }}
);
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-proj]');if(!b)return;
  if(b.dataset.proj==='save'){try{saveProject();}catch(x){toast(x.message);}}
  else if(b.dataset.proj==='cleardraft'){if(typeof sbClearDraft==='function')sbClearDraft();}
  else if(b.dataset.proj==='undo'){if(!popUndo()){toast('Nothing to undo.');return;}refreshData('Undid the last step.',cur==='eda'?'eda':'data');}
});

/* ================= DATA ADVISOR: reads the dataset and suggests what to run ================= */
let ADVISE=[];
function goPreset(tab,pre,id,preset){
  showTab(tab,true);const sel=$('#'+pre+'sel');if(!sel)return;
  sel.value=id;sel.dispatchEvent(new Event('change',{bubbles:true}));
  const form=$('#'+pre+'form');if(!preset||!form)return;
  Object.entries(preset).forEach(([k,val])=>{
    if(Array.isArray(val)){$$('input[data-multi="'+k+'"]',form).forEach(x=>{x.checked=val.includes(+x.value);});form.dispatchEvent(new Event('change',{bubbles:true}));}
    else{const el=$('#'+pre+'-'+k);if(!el)return;if(el.type==='checkbox'){el.checked=!!val;}else{el.value=String(val);}el.dispatchEvent(new Event('change',{bubbles:true}));}
  });
}
function advisorItems(){
  const out=[],nc=numCols(),add=(pri,title,why,go,fix)=>out.push({pri,title,why,go,fix:!!fix});
  const nm=i=>esc(colName(i));
  /* data problems first */
  const dupSet=new Set();let dups=0;DS.body.forEach(r=>{const k=r.join('\u0001');if(dupSet.has(k))dups++;else dupSet.add(k);});
  if(dups>0)add(0,`${dups} duplicate row${dups>1?'s':''}`,'Exact copies count twice in every test. Remove them if they are not real repeats.',{tab:'data',pre:'pp-op',id:'dup'},true);
  DS.cols.forEach((c,i)=>{
    const miss=c.missing/Math.max(1,DS.n);
    if(miss>=.2)add(0,`${nm(i)} is ${Math.round(miss*100)}% empty`,'Tests skip empty cells, so big gaps shrink your sample. Fill them or drop the column.',{tab:'data',pre:'pp-op',id:'fill'},true);
    else if(c.type==='num'&&c.uniq<=1&&DS.n>2)add(1,`${nm(i)} never changes`,'A column with one value cannot be tested. Ignore it or delete it.',{tab:'data',pre:'pp-op',id:'delcol'},true);
    else if(c.type==='num'&&c.uniq>=2&&c.uniq<=4&&DS.n>=30)add(2,`${nm(i)} has only ${c.uniq} different numbers`,'It may be a code for groups (1 = yes, 2 = no). If so, switch its type to Category in the Data tab.',{tab:'data'},true);
    else if(c.type==='cat'&&c.uniq>0&&c.uniq>=DS.n*.9&&DS.n>=20)add(3,`${nm(i)} looks like an ID or free text`,'Every row has its own value, so it cannot define groups. It is ignored in group tests.',{tab:'data'},true);
  });
  const skewed=nc.filter(i=>{const a=numVals(i);if(a.length<20)return false;const d=describe(a);return isFinite(d.skew)&&Math.abs(d.skew)>2&&d.min>0;});
  if(skewed.length)add(3,`${skewed.slice(0,2).map(nm).join(', ')} ${skewed.length>1?'are':'is'} strongly skewed`,'Try a log transform (Data → Add a transformed column), or use rank-based tests.',{tab:'data',pre:'pp-op',id:'xform'},true);
  const yNum=nc.length?nc[nc.length-1]:null,two=catCols().filter(i=>DS.cols[i].uniq===2),multi=catCols().filter(i=>DS.cols[i].uniq>=3&&DS.cols[i].uniq<=8);
  /* group comparisons: pick the most promising outcome/group pair */
  const groupPick=(cands)=>{let best=null;
    for(const g of cands)for(const y of nc){if(best&&best.n>=24)break;
      const m=byGroup(y,g),items=Array.from(m.entries()).filter(([,a])=>a.length>=2);if(items.length<2)continue;
      try{let p;if(items.length===2){const w=welch(items[0][1],items[1][1],false);if(!isFinite(w.t))continue;p=betainc(w.df/(w.df+w.t*w.t),w.df/2,.5);}else{const r=anova(items.map(q=>q[1]));p=r.p;}
        if(!best||p<best.p)best={g,y,p,items,n:(best?best.n:0)+1};else best.n++;}catch(e){}}
    return best;};
  const smallNonNormal=items=>items.some(([,a])=>a.length>=3&&a.length<30&&a.length<=5000&&sd(a)>0&&(()=>{const s=swilk(a);return s&&s.p<.05;})());
  const b2=groupPick(two);
  if(b2){const bad=smallNonNormal(b2.items),lv=levelsOf(b2.g),id=bad?'mw':'t2';
    add(10,`Compare ${nm(b2.y)} between ${nm(b2.g)}`,`${lv.length} groups and a numeric outcome${bad?'. Some groups are small and not bell-shaped, so a rank-based test is safer.':'. A t-test fits. Check the Q–Q plot for the assumptions.'}${b2.p<.05?' This pair looks promising.':''}`,{tab:'tests',pre:'t',id,preset:{y:b2.y,g:b2.g,a:lv[0],b:lv[1]}});}
  const bm=groupPick(multi);
  if(bm){const bad=smallNonNormal(bm.items),id=bad?'kw':'an';
    add(11,`Compare ${nm(bm.y)} across ${nm(bm.g)}`,`${levelsOf(bm.g).length} groups and a numeric outcome${bad?'. Small, non-normal groups, so use the rank-based Kruskal–Wallis test.':'. One-way ANOVA with Tukey pairwise comparisons fits.'}${bm.p<.05?' This pair looks promising.':''}`,{tab:'tests',pre:'t',id,preset:{y:bm.y,g:bm.g}});}
  /* two factors */
  const gcs=grpCols().filter(i=>DS.cols[i].uniq<=6&&i!==yNum);
  if(yNum!==null&&gcs.length>=2){const a=gcs[0],b=gcs[1];add(12,`Does ${nm(a)} change the effect of ${nm(b)} on ${nm(yNum)}?`,'Two grouping columns and a numeric outcome. Two-way ANOVA tests both factors and their interaction.',{tab:'adv',pre:'a',id:'tw',preset:{y:yNum,a,b}});}
  /* numeric pairs */
  const cn=nc.slice(0,12),prs=[];for(let a=0;a<cn.length;a++)for(let b=a+1;b<cn.length;b++){const [x,y]=pairVals(cn[a],cn[b]);if(x.length>=8){const r=pearson(x,y);if(isFinite(r))prs.push({a:cn[a],b:cn[b],r,n:x.length});}}
  prs.sort((p,q)=>Math.abs(q.r)-Math.abs(p.r));
  if(prs.length){const t=prs[0];add(13,`${nm(t.a)} and ${nm(t.b)} move together (r = ${fmt(t.r,3)})`,`The strongest numeric pair. Test it, then fit a line to describe it.`,{tab:'reg',pre:'r',id:'lin',preset:{x:t.a,y:t.b}});}
  if(nc.length>=3){const y=nc[nc.length-1],xs=nc.filter(i=>i!==y).slice(0,4);add(14,`Predict ${nm(y)} from the other columns`,'Several numeric columns. Multiple regression shows each one’s effect with the others held fixed. Run the diagnostics afterwards.',{tab:'reg',pre:'r',id:'multi',preset:{y,p:xs}});}
  /* logistic */
  if(two.length&&nc.length){const y=two[two.length-1],lv=levelsOf(y);add(15,`Predict ${nm(y)} (${esc(lv[0])}/${esc(lv[1])}) from numbers`,'A yes/no outcome with numeric predictors. Logistic regression gives odds ratios and an accuracy check.',{tab:'reg',pre:'r',id:'logit',preset:{y,ok:lv[1],p:nc.slice(0,3)}});}
  /* chi-square */
  const cc=catCols();if(cc.length>=2){let best=null;for(let a=0;a<cc.length&&a<6;a++)for(let b=a+1;b<cc.length&&b<6;b++){const c=contingency(cc[a],cc[b]);if(c.ra.length<2||c.cb.length<2)continue;const r=chiSq(c.t);if(isFinite(r.x2)&&(!best||r.p<best.p))best={a:cc[a],b:cc[b],p:r.p};}
    if(best)add(16,`Are ${nm(best.a)} and ${nm(best.b)} related?`,`Two category columns. The chi-square test compares observed counts with what independence would give.${best.p<.05?' This pair looks promising.':''}`,{tab:'tests',pre:'t',id:'cs',preset:{a:best.a,b:best.b}});}
  /* paired */
  const lowC=s=>s.toLowerCase(),pre=nc.find(i=>/(^|[^a-z])(pre|before|baseline|t1|time1)([^a-z]|$)/.test(lowC(colName(i)))),post=nc.find(i=>/(^|[^a-z])(post|after|followup|follow_up|t2|time2)([^a-z]|$)/.test(lowC(colName(i))));
  if(pre!==undefined&&post!==undefined&&pre!==post)add(9,`Did ${nm(post)} change from ${nm(pre)}?`,'The column names look like before and after measurements on the same rows. The paired t-test checks the average change.',{tab:'tests',pre:'t',id:'pt',preset:{x:pre,y:post}});
  /* scales */
  const likert=nc.filter(i=>DS.cols[i].uniq>=3&&DS.cols[i].uniq<=11);
  if(likert.length>=4&&prs.length){const sub=likert.slice(0,8),rs=[];for(let a=0;a<sub.length;a++)for(let b=a+1;b<sub.length;b++){const [x,y]=pairVals(sub[a],sub[b]);if(x.length>=8){const r=pearson(x,y);if(isFinite(r))rs.push(r);}}
    if(rs.length&&mean(rs)>=.25)add(17,`Do ${sub.length} columns form one scale?`,`They have few distinct values and correlate positively (average r = ${fmt(mean(rs),2)}). Cronbach’s alpha checks how consistent the items are.`,{tab:'adv',pre:'a',id:'cr',preset:{p:sub}});}
  if(nc.length>=4)add(18,'Simplify many numeric columns (PCA)','Four or more numeric columns. Principal components show which columns carry the same information.',{tab:'adv',pre:'a',id:'pca',preset:{p:nc.slice(0,6)}});
  if(nc.length>=2&&DS.n>=30)add(19,'Look for natural groups (k-means)','Cluster rows by several numeric columns. The elbow chart helps choose how many groups.',{tab:'adv',pre:'a',id:'km',preset:{p:nc.slice(0,3)}});
  /* time series */
  const timeName=DS.cols.findIndex(c=>/(^|[^a-z])(date|time|year|month|week|day|period|quarter|t)([^a-z]|$)/i.test(c.name));
  const mono=nc.find(i=>{const a=DS.cols[i].num.filter(v=>v!==null);return a.length>=12&&a.every((v,j)=>j===0||v>a[j-1]);});
  const ordCol=(timeName>=0&&DS.cols[timeName].type==='num')?timeName:(mono!==undefined?mono:null);
  if(nc.length&&(timeName>=0||mono!==undefined)&&DS.n>=12){const y=nc.filter(i=>i!==ordCol).slice(-1)[0];
    if(y!==undefined)add(8,`Look at ${nm(y)} over time`,`There is a ${ordCol!==null?esc(colName(ordCol))+' column that orders the rows':'time-like column'}. Check trend, repeating patterns and a forecast.`,{tab:'adv',pre:'a',id:'ac',preset:ordCol!==null?{y,ord:ordCol}:{y}});}
  if(!out.some(q=>!q.fix)&&nc.length)add(30,`Describe ${nm(nc[nc.length-1])}`,'A good first look: summary numbers, histogram, Q–Q plot and a normality check.',{tab:'explore',pre:'x',id:'desc',preset:{x:nc[nc.length-1]}});
  out.sort((a,b)=>a.pri-b.pri);return out;
}
function advisorCard(){
  let items;try{items=advisorItems();}catch(e){console.error(e);items=[];}
  ADVISE=items.slice(0,9);if(!ADVISE.length)return '';
  const fixes=ADVISE.filter(q=>q.fix),runs=ADVISE.filter(q=>!q.fix);
  const row=(q)=>`<div class="it${q.fix?' fix':''}"><b>${q.title}</b><span class="why">${q.why}</span><button class="btn${q.fix?'':' primary'}" data-advis="${ADVISE.indexOf(q)}" type="button">${q.fix?'Fix it':'Run it'}</button></div>`;
  return `<div class="card"><h3>What to do with this data</h3><p class="muted" style="margin-top:4px">Statbook looked at your columns and suggests these next steps. Each button opens the right tool with the columns already chosen.</p>
  ${fixes.length?`<div class="eyebrow" style="margin-top:12px">Fix first</div><div class="advis">${fixes.map(row).join('')}</div>`:''}
  ${runs.length?`<div class="eyebrow" style="margin-top:12px">Then analyze</div><div class="advis">${runs.map(row).join('')}</div>`:''}</div>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-advis]');if(!b)return;
  const q=ADVISE[+b.dataset.advis];if(!q)return;
  if(q.go.pre==='pp-op'){showTab('data',true);setTimeout(()=>{const s=$('#pp-op');if(s){s.value=q.go.id;s.dispatchEvent(new Event('change',{bubbles:true}));}},30);}
  else if(q.go.pre)goPreset(q.go.tab,q.go.pre,q.go.id,q.go.preset);
  else showTab(q.go.tab,true);
});

