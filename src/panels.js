/* ================= PANEL BUILDERS ================= */
const TF={log:['Natural log',v=>v>0?Math.log(v):null],log1p:['log(1 + x) (keeps zeros)',v=>v>-1?Math.log1p(v):null],log10:['Log base 10',v=>v>0?Math.log10(v):null],sqrt:['Square root',v=>v>=0?Math.sqrt(v):null],sq:['Square',v=>v*v],recip:['Reciprocal (1/x)',v=>v!==0?1/v:null],z:['Standardize (z-score)'],mm:['Scale to 0–1'],center:['Center (subtract mean)'],rank:['Rank (1 = smallest)']};
function addColumn(name,vals){
  let nm=name,k=2;while(DS.cols.some(c=>c.name===nm))nm=`${name}_${k++}`;
  const raw=vals.map(v=>(v===null||!isFinite(v))?'':String(+v.toPrecision(10)));
  DS.body.forEach((r,i)=>r.push(raw[i]));
  DS.cols.push(makeCol(nm,raw,DS.delim));
  return nm;
}
function refreshData(msg,back){const y=window.scrollY;chipUpdate();DATA_PANELS.forEach(id=>{delete $('#p-'+id).dataset.ready;});showTab(back||'data',false);if(back==='eda')window.scrollTo(0,y);toast(msg);if(typeof sbAutosaveSoon==='function')sbAutosaveSoon();}
BUILD.data=function(){
  const pn=$('#p-data'),cols=DS.cols,head=cols.map(c=>`<th>${esc(c.name)}</th>`).join(''),body=DS.body.slice(0,30).map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('');
  pn.innerHTML=header('Data','Load a CSV, TSV, semicolon-separated or Excel file. Column types are detected automatically and you can correct them here. Clean, filter and save the data below.')+
  `<div class="card"><label class="drop"><b>Tap to choose a file</b> or drop it anywhere on this page<br><span class="muted">CSV, TSV or Excel. First row = column names. Text such as NA, null or blank counts as missing.</span><input type="file" aria-label="Choose a data file"></label>
   <p class="eyebrow" style="margin-top:16px">Or paste CSV text</p><textarea id="pasteBox" placeholder="name,score,group&#10;Ann,82,A&#10;Ben,75,B" spellcheck="false"></textarea>
   <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn primary" id="pasteGo" type="button">Analyze pasted data</button></div></div>
   <div class="card"><h3>Sample datasets <span class="muted">synthetic practice data</span></h3>
   <p class="muted" style="margin-top:4px">Made-up data built into Statbook for practice — not real measurements. One tap loads it (replacing the current dataset) and opens the Auto report.</p>
   <div class="sample-grid">${SAMPLE_SETS.map(s=>`<button class="btn sample-btn" type="button" data-sample="${s.id}"><b>${esc(s.label)}</b><span>${esc(s.desc)}</span></button>`).join('')}</div></div>
   ${sheetCard()}${dataCards()}
   <div class="card"><h3>Columns</h3><div style="margin-top:8px">${cols.map((c,i)=>`<div class="colrow"><b>${esc(c.name)}</b><select data-type="${i}" aria-label="Type of ${esc(c.name)}"><option value="num"${c.type==='num'?' selected':''}>Numeric</option><option value="cat"${c.type==='cat'?' selected':''}>Category</option></select><span class="mono">${c.uniq} unique</span><span class="mono">${c.missing} missing</span><span class="mono">${esc(c.raw.filter(v=>!isMissing(v)).slice(0,4).join(', '))}</span></div>`).join('')}</div></div>
   <div class="card"><h3>Preview <span class="muted">first ${Math.min(30,DS.n)} of ${DS.n} rows</span></h3><div class="tw" style="margin-top:8px;max-height:420px;overflow:auto"><table class="tbl"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div></div>`;
  $('#pasteGo').addEventListener('click',()=>{const t=$('#pasteBox').value.trim();if(!t){toast('Paste some CSV text first.');return;}handleText('pasted data',t);});
  $$('[data-sample]',pn).forEach(b=>b.addEventListener('click',()=>{const s=SAMPLE_SETS.find(x=>x.id===b.dataset.sample);if(s)loadText(s.file,s.gen());}));
  dataHandlers();
  pn.addEventListener('change',e=>{const i=e.target.dataset.type;if(i===undefined)return;DS.cols[+i].type=e.target.value;applyType(DS.cols[+i],DS.delim);['report','eda','explore','charts','tests','ci','reg','adv'].forEach(id=>{delete $('#p-'+id).dataset.ready;});BUILD.data.keep=true;toast(`${DS.cols[+i].name} is now ${e.target.value==='num'?'numeric':'a category'}. Reports will use this.`);});
};
BUILD.report=function(){
  const pn=$('#p-report'),nc=numCols(),cc=DS.cols.map((c,i)=>(c.type==='cat'&&c.uniq>=2&&c.uniq<=15)?i:-1).filter(i=>i>=0);
  const missCells=sum(DS.cols.map(c=>c.missing)),totalCells=DS.n*DS.cols.length;
  const finds=[];
  const numRows=nc.map(i=>{const a=numVals(i),d=a.length?describe(a):null;if(!d)return null;let jb=NaN;if(a.length>=3&&a.length<=5000&&d.sd>0){const s=swilk(a);if(s)jb=s.p;}else if(a.length>=8&&d.sd>0)jb=chi2Sf(a.length/6*(d.skew**2+d.kurt**2/4),2);return {i,d,jb,miss:DS.cols[i].missing};}).filter(Boolean);
  let html=header('Auto report','Every numeric and categorical column is summarized, then relationships and group differences are tested automatically.');
  html+=`<div class="card"><div class="kpis"><div class="kpi"><span>Rows</span><b>${DS.n}</b></div><div class="kpi"><span>Numeric columns</span><b>${nc.length}</b></div><div class="kpi"><span>Category columns</span><b>${DS.cols.length-nc.length}</b></div><div class="kpi"><span>Missing cells</span><b>${fmt(totalCells?missCells/totalCells*100:0,3)}%</b></div></div><div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><label class="drop" style="flex:1 1 260px;padding:14px"><b>Drop a CSV here</b> or tap to choose a file<input type="file" aria-label="Open another CSV file"></label><button class="btn" id="rData" type="button">Check column types</button></div></div>`;
  html+=advisorCard();
  // correlations
  const cn=nc.slice(0,12),pairsR=[];
  for(let a=0;a<cn.length;a++)for(let b=a+1;b<cn.length;b++){const [x,y]=pairVals(cn[a],cn[b]);if(x.length<4)continue;const r=pearson(x,y);if(!isFinite(r))continue;const df=x.length-2,p=Math.abs(r)>=1?0:betainc(df/(df+r*r*df/(1-r*r)),df/2,.5);pairsR.push({a:cn[a],b:cn[b],r,p,n:x.length});}
  const rm={};pairsR.forEach(q=>{rm[q.a+'-'+q.b]=q.r;rm[q.b+'-'+q.a]=q.r;});
  // group comparisons
  const gc=catCols().filter(i=>DS.cols[i].uniq<=8),comps=[];
  for(const g of gc)for(const y of nc){
    if(comps.length>=40)break;
    const m=byGroup(y,g),items=Array.from(m.entries()).filter(([,a])=>a.length>=2);if(items.length<2)continue;
    try{
      if(items.length===2){const w=welch(items[0][1],items[1][1],false);if(!isFinite(w.t))continue;comps.push({y,g,test:'Welch t',stat:w.t,p:betainc(w.df/(w.df+w.t*w.t),w.df/2,.5),eff:`d = ${fmt(w.d,3)}`,desc:`${items[0][0]} vs ${items[1][0]}`});}
      else{const r=anova(items.map(i=>i[1]));comps.push({y,g,test:'ANOVA F',stat:r.F,p:r.p,eff:`η² = ${fmt(r.eta2,3)}`,desc:`${items.length} groups`});}
    }catch(e){}
  }
  comps.sort((a,b)=>a.p-b.p);
  const assoc=[];const cl=catCols();
  for(let a=0;a<cl.length;a++)for(let b=a+1;b<cl.length;b++){if(assoc.length>=15)break;const c=contingency(cl[a],cl[b]);if(c.ra.length<2||c.cb.length<2)continue;const r=chiSq(c.t);if(!isFinite(r.x2))continue;assoc.push({a:cl[a],b:cl[b],x2:r.x2,df:r.df,p:r.p,V:r.V,lowE:r.minE<5});}
  assoc.sort((a,b)=>a.p-b.p);
  // findings (plain-language verdicts follow the EN/MM toggle)
  const L=(typeof sbLang!=='undefined'?sbLang:'en'),mmCls=L==='mm'?' mm':'';
  finds.push(missCells?sbT(L,'rowsColsMiss',{n:DS.n.toLocaleString(),nc:nc.length,cc:DS.cols.length-nc.length,m:missCells,s:missCells>1?'s':'',pct:fmt(missCells/totalCells*100,2)})
    :sbT(L,'rowsColsNoMiss',{n:DS.n.toLocaleString(),nc:nc.length,cc:DS.cols.length-nc.length}));
  const top=pairsR.slice().sort((a,b)=>Math.abs(b.r)-Math.abs(a.r))[0];
  if(top)finds.push(sbT(L,'strongest',{a:esc(colName(top.a)),b:esc(colName(top.b)),r:fmt(top.r,3),p:top.p<1e-4?'< 0.0001':'= '+fmtP(top.p)}));
  const tc=comps[0];
  if(tc)finds.push(sbT(L,tc.p<.05?'groupClear':'groupClosest',{y:esc(colName(tc.y)),g:esc(colName(tc.g)),test:tc.test,p:tc.p<1e-4?'< 0.0001':'= '+fmtP(tc.p),eff:tc.eff}));
  const nn=numRows.filter(r=>r.jb<.05).map(r=>esc(colName(r.i)));
  if(nn.length)finds.push(sbT(L,'nonNormal',{names:nn.join(', ')}));
  if(comps.length>1)finds.push(sbT(L,'multiComp',{k:comps.length}));
  html+=`<div class="card"><h3${mmCls?` class="${mmCls.trim()}"`:''}>${sbT(L,'keyFindings')}</h3><ul class="findings${mmCls}">${finds.map(f=>`<li>${f}</li>`).join('')}</ul><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn${mmCls}" id="rCopy" type="button">${sbT(L,'copyFindings')}</button><button class="btn${mmCls}" id="rSave" type="button">${sbT(L,'saveReport')}</button><button class="btn${mmCls}" data-ai="report" type="button">${sbT(L,'askAi')}</button></div></div>`;
  // numeric table
  if(numRows.length){
    html+=`<div class="card"><h3>Numeric columns</h3><div style="margin-top:8px">${tbl(['Column','n','Missing','Mean','Std. dev.','Min','Q1','Median','Q3','Max','Skew','Normality p'],numRows.map(r=>[esc(colName(r.i)),r.d.n,r.miss,fmt(r.d.mean),fmt(r.d.sd),fmt(r.d.min),fmt(r.d.q1),fmt(r.d.median),fmt(r.d.q3),fmt(r.d.max),fmt(r.d.skew,3),{h:fmtP(r.jb),c:r.jb<.05?'s':''}]))}</div><p class="note">Normality p is from the Shapiro–Wilk test (Jarque–Bera above 5000 values). Highlighted values suggest the column is not bell-shaped.</p></div>`;
    html+=`<div class="sec">Distributions</div><div class="grid">${numRows.slice(0,12).map(r=>`<div class="card"><h3 style="font-size:15px">${esc(colName(r.i))}</h3><p class="muted">mean ${fmt(r.d.mean,4)} · sd ${fmt(r.d.sd,3)} · orange line = matching normal curve</p>${chart(w=>histSVG(numVals(r.i),w),colName(r.i)+' histogram')}</div>`).join('')}</div>`;
  }
  if(cc.length)html+=`<div class="sec">Categories</div><div class="grid">${cc.slice(0,6).map(i=>{const cnt=new Map();DS.cols[i].cat.forEach(v=>{if(v!==null)cnt.set(v,(cnt.get(v)||0)+1);});const items=Array.from(cnt.entries()).sort((a,b)=>b[1]-a[1]);return `<div class="card"><h3 style="font-size:15px">${esc(colName(i))}</h3><p class="muted">${items.length} levels</p>${chart(w=>barsSVG(items,w),colName(i)+' counts')}</div>`;}).join('')}</div>`;
  if(cn.length>=2&&pairsR.length){
    html+=`<div class="sec">Correlations</div><div class="card"><div class="tw"><table class="tbl heat"><thead><tr><th></th>${cn.map(i=>`<th>${esc(colName(i))}</th>`).join('')}</tr></thead><tbody>${cn.map(a=>`<tr><td>${esc(colName(a))}</td>${cn.map(b=>{if(a===b)return `<td style="background:var(--surface2)">1</td>`;const r=rm[a+'-'+b];return r===undefined?'<td>—</td>':`<td class="${r>=0?'pos':'neg'}" style="--a:${Math.round(Math.min(.7,Math.abs(r))*100)}%">${r.toFixed(2)}</td>`;}).join('')}</tr>`).join('')}</tbody></table></div><p class="note">Teal = positive, orange = negative. Pearson r on complete pairs.</p>
    <div style="margin-top:12px">${tbl(['Pair','n','r','p'],pairsR.slice().sort((a,b)=>Math.abs(b.r)-Math.abs(a.r)).slice(0,8).map(q=>[`${esc(colName(q.a))} × ${esc(colName(q.b))}`,q.n,fmt(q.r,3),{h:fmtP(q.p),c:q.p<.05?'s':''}]))}</div></div>`;
  }
  if(comps.length){
    const K=comps.length;
    html+=`<div class="sec">Group differences</div><div class="card"><div class="tw">${tbl(['Outcome','Grouped by','Test','Statistic','p','Adj. p','Effect size'],comps.slice(0,24).map(c=>[esc(colName(c.y)),`${esc(colName(c.g))} <small>(${esc(c.desc)})</small>`,c.test,fmt(c.stat,3),{h:fmtP(c.p),c:c.p<.05?'s':''},{h:fmtP(Math.min(1,c.p*K)),c:c.p*K<.05?'s':''},c.eff]))}</div><p class="note">Welch t-test for two groups, one-way ANOVA for three or more. Orange = p below 0.05. Adjusted p multiplies by the number of comparisons (${K}).</p></div>`;
  }
  if(assoc.length)html+=`<div class="sec">Category associations</div><div class="card">${tbl(['Pair','χ²','df','p','Cramér\'s V'],assoc.map(q=>[`${esc(colName(q.a))} × ${esc(colName(q.b))}${q.lowE?' <small>(small counts)</small>':''}`,fmt(q.x2,3),q.df,{h:fmtP(q.p),c:q.p<.05?'s':''},fmt(q.V,3)]))}</div>`;
  if(!numRows.length&&!cc.length)html+=`<div class="card"><p class="muted">No analyzable columns were found. Check that the first row holds column names.</p></div>`;
  html+=`<div class="card"><h3${mmCls?` class="${mmCls.trim()}"`:''}>${sbT(L,'nextSteps')}</h3><p class="muted${mmCls}" style="margin-top:6px">${sbT(L,'nextStepsBody')}</p></div>`;
  pn.innerHTML=html;
  $('#rData').addEventListener('click',()=>showTab('data',true));
  $('#rSave').addEventListener('click',()=>{try{exportReport();}catch(e){toast(e.message);}});
  $('#rCopy').addEventListener('click',()=>{
    const txt=finds.map(f=>'• '+f.replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&')).join('\n');
    try{navigator.clipboard.writeText(txt).then(()=>toast('Findings copied.'),()=>toast('Copy was blocked. Select the text manually.'));}catch(e){toast('Copy was blocked. Select the text manually.');}
  });
};
function labShell(pre,title,desc,specs,groupBy){
  const opts=groupBy?Array.from(new Set(specs.map(s=>s.grp))).map(g=>`<optgroup label="${g}">${specs.filter(s=>s.grp===g).map(s=>`<option value="${s.id}">${s.name}</option>`).join('')}</optgroup>`).join(''):specs.map(s=>`<option value="${s.id}">${s.name}</option>`).join('');
  return header(title,desc)+`<div class="split"><section class="card"><label class="fld"${specs.length===1?' hidden':''}><span class="lbl">${groupBy?'Test':'Method'}</span><select id="${pre}sel">${opts}</select></label><p class="muted" id="${pre}desc" style="margin:8px 0 12px"></p><div class="fields" id="${pre}form"></div></section><div class="stack" id="${pre}res"></div></div>`;
}
const CHARTS=[
 {id:'hist',name:'Histogram',desc:'The shape of one numeric column. The orange line is the matching normal curve.',
  fields:[{id:'x',type:'num',label:'Column',def:'last'},{id:'bins',type:'selnum',label:'Bins',options:[[0,'Automatic'],[5,'5'],[10,'10'],[15,'15'],[20,'20'],[30,'30']],value:0}],
  run(v){const a=numVals(v.x);need(a.length>=2,'Need at least 2 values.');return {title:`Histogram of ${colName(v.x)}`,build:w=>histSVG(a,w,{bins:v.bins||undefined,h:Math.round(clamp(w*.5,200,320))}),note:`n = ${a.length}`};}},
 {id:'qq',name:'Normal Q–Q plot',desc:'Do the points follow the line? If so, the column is roughly normal. A curve or an S shape reveals skew or heavy tails.',
  fields:[{id:'x',type:'num',label:'Column',def:'last'}],
  run(v){const a=numVals(v.x);need(a.length>=3,'Need at least 3 values.');return {title:`Normal Q–Q plot of ${colName(v.x)}`,build:w=>qqSVG(a,w),note:`n = ${a.length}`};}},
 {id:'box',name:'Box plot by group',desc:'Compare a numeric column across groups. Box = middle 50%, line = median, diamond = mean.',
  fields:[{id:'y',type:'num',label:'Value (numeric)',def:'last'},{id:'g',type:'grp',label:'Grouped by',def:'two'}],
  run(v){const items=Array.from(byGroup(v.y,v.g).entries()).filter(([,a])=>a.length>=2).sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true}));need(items.length>=1,'No group has 2 or more values.');return {title:`${colName(v.y)} by ${colName(v.g)}`,build:w=>boxSVG(items.map(([n,a])=>({name:n,values:a})),w),note:`${items.length} groups`};}},
 {id:'scatter',name:'Scatter plot',desc:'The relationship between two numeric columns.',
  fields:[{id:'x',type:'num',label:'X axis',def:'second'},{id:'y',type:'num',label:'Y axis',def:'last'},{id:'fit',type:'check',label:'Show least-squares line',value:true}],
  run(v){need(v.x!==v.y,'Pick two different columns.');const [x,y]=pairVals(v.x,v.y);need(x.length>=3,'Need at least 3 complete pairs.');let line=null;if(v.fit){const r=regress(x,y);line={b0:r.b0,b1:r.b1};}return {title:`${colName(v.y)} vs ${colName(v.x)}`,build:w=>scatterSVG({x,y,xl:colName(v.x),yl:colName(v.y),line},w),note:`n = ${x.length} complete pairs${line?` · slope ${fmt(line.b1)}`:''}`};}},
 {id:'bar',name:'Bar chart of counts',desc:'How many rows fall in each category.',
  fields:[{id:'g',type:'grp',label:'Category column',def:'first'}],
  run(v){const cnt=new Map();DS.cols[v.g].cat.forEach(c=>{if(c!==null)cnt.set(c,(cnt.get(c)||0)+1);});const items=Array.from(cnt.entries()).sort((a,b)=>b[1]-a[1]).slice(0,25);return {title:`Counts of ${colName(v.g)}`,build:w=>barsSVG(items,w),note:`${cnt.size} distinct values`};}},
 {id:'line',name:'Line chart (row order)',desc:'A numeric column plotted in the order of the rows, useful for time series.',
  fields:[{id:'y',type:'num',label:'Column',def:'last'}],
  run(v){const xs=[],ys=[];DS.cols[v.y].num.forEach((q,i)=>{if(q!==null){xs.push(i+1);ys.push(q);}});need(ys.length>=2,'Need at least 2 values.');return {title:`${colName(v.y)} by row`,build:w=>scatterSVG({x:xs,y:ys,xl:'Row',yl:colName(v.y),connect:true},w),note:`${ys.length} points`};}},
 {id:'means',name:'Group means with confidence intervals',desc:'Mean of each group with its t-based interval. Intervals that do not overlap hint at a real difference.',
  fields:[{id:'y',type:'num',label:'Value (numeric)',def:'last'},{id:'g',type:'grp',label:'Grouped by',def:'two'},F.lvl],
  run(v){const items=Array.from(byGroup(v.y,v.g).entries()).filter(([,a])=>a.length>=2).sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true}));need(items.length>=1,'No group has 2 or more values.');const rows=items.map(([n,a])=>{const d=describe(a),me=tInv(1-(1-v.lvl)/2,d.n-1)*d.se;return {method:`${n} (n = ${d.n})`,lo:d.mean-me,hi:d.mean+me,est:d.mean};});return {title:`Mean ${colName(v.y)} by ${colName(v.g)}, ${fmt(v.lvl*100,3)}% CI`,build:w=>ciSVG(rows,undefined,w),note:'Dots are group means; bars are confidence intervals.'};}}
];
function renderChart(o){return `<div class="card res"><div><div class="eyebrow">Chart</div><h3>${esc(o.title)}</h3></div>${chart(o.build,o.title)}${o.note?`<p class="note">${esc(o.note)}</p>`:''}</div>`;}
BUILD.charts=function(){$('#p-charts').innerHTML=labShell('g','Charts','Pick a chart type and columns. The chart redraws as you change the choices.',CHARTS,false);makeLab('g',CHARTS,renderChart);};
BUILD.tests=function(){$('#p-tests').innerHTML=labShell('t','Hypothesis tests','Pick a test, choose columns, and the result updates instantly. Each result shows the null distribution, p-value, effect size and a plain-language reading.',TESTS,true);makeLab('t',TESTS,renderTest);};
BUILD.ci=function(){$('#p-ci').innerHTML=labShell('c','Confidence intervals','Estimates with their uncertainty, plus sample-size planning. Change the confidence level to see how the interval widens.',CIS,false);makeLab('c',CIS,renderCI);};
BUILD.reg=function(){
  $('#p-reg').innerHTML=labShell('r','Regression','Simple and multiple linear regression, and logistic regression for yes/no outcomes. Fits update as you change columns.',REG,false);
  makeLab('r',REG,renderRegAny);
  const xs=$('#r-x'),x0=$('#r-x0');if(xs&&x0&&xs.value!==''){x0.value=String(Math.round(mean(numVals(+xs.value))*100)/100);x0.dispatchEvent(new Event('input',{bubbles:true}));}
};
function initSim(){
  const out=$('#sim-out'),mode=$('#sim-mode'),src=$('#sim-src');
  const SRC={unif:['Uniform(0,1)',()=>Math.random(),.5,Math.sqrt(1/12)],exp:['Exponential(1)',()=>-Math.log(1-Math.random()),1,1],die:['a die roll (1–6)',()=>1+Math.floor(Math.random()*6),3.5,Math.sqrt(35/12)],coin:['a coin flip (0/1)',()=>Math.random()<.5?1:0,.5,.5]};
  function run(){
    const k=clamp(Math.floor(parseFloat($('#sim-k').value)||1),1,5000),n=clamp(Math.floor(parseFloat($('#sim-n').value)||0),10,200000),m=mode.value;
    $('#sim-wsrc').hidden=$('#sim-wk').hidden=m!=='clt';
    if(m==='clt'){
      const S=SRC[src.value],means=[];
      for(let i=0;i<Math.min(n,20000);i++){let s=0;for(let j=0;j<k;j++)s+=S[1]();means.push(s/k);}
      const d=describe(means),se=S[3]/Math.sqrt(k);
      out.innerHTML=`<div><div class="eyebrow">Central limit theorem</div><h3>Averages of ${k} draws from ${S[0]}, repeated ${means.length} times</h3></div>${chart(w=>histSVG(means,w))}${tbl(['','Simulated','Theory'],[['Mean of the averages',fmt(d.mean,4),fmt(S[2],4)],['Std. deviation of the averages',fmt(d.sd,4),fmt(se,4)]])}<p class="note">Try k = 1, 2, 5, 30. As k grows the histogram approaches the orange normal curve, even for a skewed source such as the exponential.</p>`;
    }else if(m==='coin'){
      let h=0;const xs=[],ys=[],step=Math.max(1,Math.ceil(n/500));
      for(let i=1;i<=n;i++){if(Math.random()<.5)h++;if(i%step===0||i===n){xs.push(i);ys.push(h/i);}}
      out.innerHTML=`<div><div class="eyebrow">Law of large numbers</div><h3>Proportion of heads over ${n} coin flips</h3></div>${chart(w=>scatterSVG({x:xs,y:ys,xl:'Number of flips',yl:'Proportion of heads',connect:true,line:{b0:.5,b1:0}},w))}<p class="note">After ${n} flips: ${h} heads = ${fmt(h/n,4)}. The orange line is the true 0.5. Early swings shrink as the number of flips grows.</p>`;
    }else{
      const cnt=new Array(13).fill(0);for(let i=0;i<n;i++)cnt[2+Math.floor(Math.random()*6)+Math.floor(Math.random()*6)]++;
      const rows=[];for(let s=2;s<=12;s++)rows.push([String(s),cnt[s],fmt(cnt[s]/n*100,3)+'%',fmt((6-Math.abs(s-7))/36*100,3)+'%']);
      out.innerHTML=`<div><div class="eyebrow">Two dice</div><h3>Sum of two dice, ${n} rolls</h3></div>${chart(w=>barsSVG(rows.map(r=>['Sum '+r[0],r[1]]),w))}${tbl(['Sum','Count','Observed','Theory'],rows)}`;
    }
    drawCharts(out);
  }
  $('#sim').addEventListener('change',run);$('#sim').addEventListener('input',e=>{if(e.target.type==='text')run();});
  $('#sim-go').addEventListener('click',run);run();
}
BUILD.prob=function(){
  const pn=$('#p-prob');
  pn.innerHTML=header('Probability','Distribution calculator with live curves, then Bayes’ theorem, two-event rules and counting.')+
  `<div class="split" id="dcCard"><section class="card"><label class="fld"><span class="lbl">Distribution</span><select id="dc-dist">${Object.entries(DISTS).map(([k,d])=>`<option value="${k}">${d.label}</option>`).join('')}</select></label>
  <div class="fields" id="dc-params" style="margin-top:12px"></div>
  <label class="fld" style="margin-top:12px"><span class="lbl">Question</span><select id="dc-mode"><option value="between">P(a ≤ X ≤ b)</option><option value="le">P(X ≤ x)</option><option value="ge">P(X ≥ x)</option><option value="eq">Density / P(X = x)</option><option value="inv">Find x for lower-tail probability</option></select></label>
  <div class="fields" style="margin-top:12px"><label class="fld" id="dc-wa"><span class="lbl">a</span><input id="dc-a" type="text" inputmode="decimal" value="-1.96"></label><label class="fld" id="dc-wb"><span class="lbl">b</span><input id="dc-b" type="text" inputmode="decimal" value="1.96"></label><label class="fld" id="dc-wx" hidden><span class="lbl">x</span><input id="dc-x" type="text" inputmode="decimal" value="1"></label><label class="fld" id="dc-wq" hidden><span class="lbl">Probability p</span><input id="dc-q" type="text" inputmode="decimal" value="0.95"></label></div></section>
  <div class="stack"><div class="card res" id="dc-out"></div></div></div>
  <div class="sec">Probability tools</div><div class="grid" id="probCalcs">${calcCard('bayes')}${calcCard('events')}${calcCard('count')}</div>
  <div class="sec">Simulation lab</div><div class="split" id="sim"><section class="card"><label class="fld"><span class="lbl">Experiment</span><select id="sim-mode"><option value="clt">Central limit theorem</option><option value="coin">Coin flips (law of large numbers)</option><option value="dice">Roll two dice</option></select></label>
  <div class="fields" style="margin-top:12px"><label class="fld" id="sim-wsrc"><span class="lbl">Source distribution</span><select id="sim-src"><option value="unif">Uniform(0,1)</option><option value="exp" selected>Exponential(1)</option><option value="die">Die roll</option><option value="coin">Coin flip</option></select></label><label class="fld" id="sim-wk"><span class="lbl">Draws per average (k)</span><input id="sim-k" type="text" inputmode="numeric" value="30"></label><label class="fld"><span class="lbl">Repetitions / flips / rolls</span><input id="sim-n" type="text" inputmode="numeric" value="2000"></label></div>
  <button class="btn primary" id="sim-go" type="button" style="margin-top:12px">Run again</button></section><div class="stack"><div class="card res" id="sim-out"></div></div></div>`;
  const dist=$('#dc-dist'),mode=$('#dc-mode');
  function params(){const D=DISTS[dist.value];$('#dc-params').innerHTML=D.params.map(q=>`<label class="fld"><span class="lbl">${q.l}</span><input id="dc-p-${q.k}" type="text" inputmode="decimal" value="${q.v}"></label>`).join('');
    const defaults={normal:['-1.96','1.96'],t:['-2.228','2.228'],chisq:['0','9.488'],f:['0','3.1'],exp:['0','2'],unif:['0.2','0.7'],binom:['6','10'],pois:['2','6']};const d=defaults[dist.value];$('#dc-a').value=d[0];$('#dc-b').value=d[1];$('#dc-x').value=d[1];}
  function update(){
    const key=dist.value,D=DISTS[key],p={};D.params.forEach(q=>{p[q.k]=parseFloat($('#dc-p-'+q.k).value);});
    const m=mode.value;$('#dc-wa').hidden=$('#dc-wb').hidden=m!=='between';$('#dc-wx').hidden=!(m==='le'||m==='ge'||m==='eq');$('#dc-wq').hidden=m!=='inv';
    const out=$('#dc-out');
    if(D.params.some(q=>!isFinite(p[q.k]))){out.innerHTML='<p class="err">Enter a number for every parameter.</p>';return;}
    const bad=D.valid(p);if(bad){out.innerHTML=`<p class="err">${bad}</p>`;return;}
    const a=parseFloat($('#dc-a').value),b=parseFloat($('#dc-b').value),x=parseFloat($('#dc-x').value),q=parseFloat($('#dc-q').value);
    const cont=D.cont,sf=D.sf||((v,pp)=>1-D.cdf(v,pp));let val,label,shades=[],marks=[],lbl2='';
    if(m==='le'){if(!isFinite(x)){out.innerHTML='<p class="err">Enter x.</p>';return;}val=cont?D.cdf(x,p):D.cdf(Math.floor(x),p);label=`P(X ≤ ${fmt(x)})`;shades=[[-Infinity,cont?x:Math.floor(x)]];marks=cont?[x]:[];}
    else if(m==='ge'){if(!isFinite(x)){out.innerHTML='<p class="err">Enter x.</p>';return;}val=cont?sf(x,p):1-D.cdf(Math.ceil(x)-1,p);label=`P(X ≥ ${fmt(x)})`;shades=[[cont?x:Math.ceil(x),Infinity]];marks=cont?[x]:[];}
    else if(m==='eq'){if(!isFinite(x)){out.innerHTML='<p class="err">Enter x.</p>';return;}val=D.pdf(cont?x:Math.round(x),p);label=cont?`Density f(${fmt(x)})`:`P(X = ${Math.round(x)})`;shades=cont?[]:[[Math.round(x),Math.round(x)]];marks=cont?[x]:[];}
    else if(m==='between'){if(!isFinite(a)||!isFinite(b)||a>b){out.innerHTML='<p class="err">Enter a and b with a ≤ b.</p>';return;}val=cont?D.cdf(b,p)-D.cdf(a,p):D.cdf(Math.floor(b),p)-D.cdf(Math.ceil(a)-1,p);label=`P(${fmt(a)} ≤ X ≤ ${fmt(b)})`;shades=[[a,b]];marks=cont?[a,b]:[];}
    else{if(!(q>0&&q<1)){out.innerHTML='<p class="err">Enter a probability strictly between 0 and 1.</p>';return;}const r=cont?D.inv(q,p):discInv(D,q,p);val=r;label=`x such that P(X ≤ x) = ${fmt(q)}`;shades=[[-Infinity,r]];marks=cont?[r]:[];lbl2=!cont?`P(X ≤ ${r}) = ${fmt(D.cdf(r,p),6)}`:'';}
    const isProb=m!=='inv'&&!(m==='eq'&&cont);
    const mu=D.mean(p),vr=D.vr(p);
    out.innerHTML=`<div><div class="eyebrow">${D.label} distribution</div><h3>${label}</h3></div>
      <div class="kpis"><div class="kpi"><span>${m==='inv'?'Quantile x':m==='eq'&&cont?'Density':'Probability'}</span><b>${fmt(val,6)}</b>${isProb?`<em>${fmt(val*100,5)}%</em>`:''}</div><div class="kpi"><span>Mean</span><b>${fmt(mu,5)}</b></div><div class="kpi"><span>Variance</span><b>${fmt(vr,5)}</b></div><div class="kpi"><span>Std. deviation</span><b>${fmt(Math.sqrt(vr),5)}</b></div></div>
      ${lbl2?`<p class="note">${lbl2}</p>`:''}${chart(w=>distSVG({D,p,shades,marks},w))}`;
    drawCharts(out);
  }
  dist.addEventListener('change',()=>{params();update();});
  $('#dcCard').addEventListener('input',update);$('#dcCard').addEventListener('change',update);
  params();update();wireCalcs($('#probCalcs'));initSim();
};
BUILD.sci=function(){
  $('#p-sci').innerHTML=header('Physics & Chemistry','Quick calculators with units. Edit any value and the answers update. Highlighted numbers in blue-green were solved for you.')+
  `<div class="sec">Physics</div><div class="grid" id="sciP">${['suvat','proj','ohm','wave','decay'].map(calcCard).join('')}</div>
   <div class="sec">Chemistry</div><div class="grid" id="sciC">${['gas','mm','molar','dil','ph','hh','arr','ea'].map(calcCard).join('')}</div>
   <div class="sec">Measurement</div><div class="grid" id="sciM">${calcCard('unc')}<section class="card"><h3>Fitting lab data?</h3><p class="muted" style="margin-top:8px">Load your measurements as a CSV, then use <b>Regression</b> for a calibration line (for example absorbance vs concentration), <b>Confidence intervals</b> for the mean of repeated readings, and <b>Hypothesis tests</b> to compare two conditions.</p><button class="btn primary" id="goReg" type="button" style="margin-top:12px">Open Regression</button></section></div>`;
  ['sciP','sciC','sciM'].forEach(id=>wireCalcs($('#'+id)));
  $('#goReg').addEventListener('click',()=>showTab('reg',true));
};

/* ================= NORMAL Q–Q PLOT ================= */
function qqSVG(vals,w){
  const s=[...vals].sort((a,b)=>a-b),n=s.length,th=s.map((_,i)=>normInv((i+1-.375)/(n+.25)));
  const q1=quantile(s,.25),q3=quantile(s,.75),z1=normInv(.25),z3=normInv(.75),b1=(q3-q1)/(z3-z1)||0,b0=q1-b1*z1;
  return scatterSVG({x:th,y:s,xl:'Theoretical normal quantile',yl:'Sample quantile',line:{b0,b1}},w);
}

/* ================= SAVE / COPY ================= */
const framed=(()=>{try{return window.self!==window.top;}catch(e){return true;}})();
function showText(title,text,note){
  let d=$('#txtDlg');if(!d){d=document.createElement('div');d.id='txtDlg';d.hidden=true;document.body.appendChild(d);}
  d.innerHTML=`<div class="dlg" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h3>${esc(title)}</h3><p class="muted" style="margin:6px 0 10px">${esc(note)}</p><textarea readonly spellcheck="false"></textarea><div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn primary" data-a="copy" type="button">Copy all</button><button class="btn" data-a="close" type="button">Close</button></div></div>`;
  const ta=$('textarea',d);ta.value=text;d.hidden=false;ta.focus();ta.select();
  d.onclick=e=>{const a=e.target.dataset&&e.target.dataset.a;
    if(a==='close'||e.target===d)d.hidden=true;
    else if(a==='copy'){ta.focus();ta.select();let ok=false;try{ok=document.execCommand('copy');}catch(x){}
      if(!ok){try{navigator.clipboard.writeText(text).then(()=>toast('Copied.'),()=>toast('Press and hold the text, then choose Copy.'));return;}catch(x){}toast('Press and hold the text, then choose Copy.');}else toast('Copied.');}};
}
function copyText(text,msg){
  try{navigator.clipboard.writeText(text).then(()=>toast(msg),()=>showText('Copy this text',text,'Your browser blocked automatic copying. Select all and copy.'));}
  catch(e){showText('Copy this text',text,'Your browser blocked automatic copying. Select all and copy.');}
}
function saveFile(name,text,mime){
  if(framed||window.Capacitor){showText(name,text,`This viewer cannot download files. Tap Copy all and paste into a new file named ${name}. The standalone Statbook file downloads directly.`);return;}
  try{const url=URL.createObjectURL(new Blob([text],{type:mime})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);toast(`Saved ${name}. Check your downloads folder.`);}
  catch(e){showText(name,text,'Download failed. Copy the text into a new file instead.');}
}
function toCSV(){
  const sep=DS.delim,q=s=>(s.includes(sep)||/["\n\r]/.test(s))?'"'+s.replace(/"/g,'""')+'"':s;
  return [DS.cols.map(c=>q(c.name)).join(sep),...DS.body.map(r=>r.map(q).join(sep))].join('\n');
}
function exportReport(){
  const pn=$('#p-report');need(pn&&pn.dataset.ready,'Open the Auto report first.');
  const cl=pn.cloneNode(true);$$('button,label.drop,.filebtn',cl).forEach(e=>e.remove());
  const css=$('#sb-style').textContent;
  const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Statbook report: ${esc(DS.name)}</title><style>${css}\nhtml{color-scheme:light dark}body{margin:0}.tabs,.top{display:none}</style></head><body><div class="wrap"><main><section class="panel">${cl.innerHTML}</section></main><p class="foot">Created with Statbook on ${new Date().toISOString().slice(0,10)}. Dataset: ${esc(DS.name)}, ${DS.n} rows.${DS.log.length?` Cleaning steps: ${esc(DS.log.join(' · '))}`:''}</p></div></body></html>`;
  saveFile('statbook-report.html',html,'text/html');
}

/* ================= EXCEL IMPORT (SheetJS, vendored locally, loaded on demand) ================= */
/* Local copy first (works offline; precached by the service worker).
   The CDN is only a fallback if the local file is missing. */
function loadXLSXLib(ok,err){
  if(window.XLSX){ok();return;}
  const s=document.createElement('script');s.src='xlsx.full.min.js';
  s.onload=ok;
  s.onerror=()=>{const c=document.createElement('script');c.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';c.onload=ok;c.onerror=err;document.head.appendChild(c);};
  document.head.appendChild(s);
}
function loadXLSX(f){
  const run=()=>{const fr=new FileReader();
    fr.onload=()=>{try{
      const wb=window.XLSX.read(new Uint8Array(fr.result),{type:'array',cellDates:true});
      need(wb.SheetNames.length>0,'That workbook has no sheets.');
      WB={wb,file:f.name};
      if(wb.SheetNames.length===1)useSheet(wb.SheetNames[0]);else sheetPicker();
    }catch(e){toast(e.message&&/sheet/i.test(e.message)?e.message:'Could not read that Excel file. Save it as CSV and try again.');}};
    fr.onerror=()=>toast('Could not read that file.');fr.readAsArrayBuffer(f);};
  if(window.XLSX){run();return;}
  toast('Loading the Excel reader…');
  loadXLSXLib(run,()=>toast('The Excel reader could not be loaded. Save the sheet as CSV, or use Paste CSV.'));
}

/* ================= DATA CLEANING STEPS ================= */
function rebuild(){
  const types=DS.cols.map(c=>c.type);DS.n=DS.body.length;
  DS.cols=DS.cols.map((c,j)=>{const nc=makeCol(c.name,DS.body.map(r=>r[j]),DS.delim);nc.type=types[j];applyType(nc,DS.delim);return nc;});
}
const OPS={eq:'equals',ne:'does not equal',gt:'is greater than',ge:'is at least',lt:'is less than',le:'is at most',has:'contains'};
const PREP=[
 {id:'fill',name:'Fill missing values',desc:'Replace blanks in one column with the mean, median, most common value, or a value you type.',
  fields:[{id:'c',t:'any',l:'Column'},{id:'m',t:'sel',l:'Fill with',o:[['mean','Mean (numeric columns)'],['median','Median (numeric columns)'],['mode','Most common value'],['value','A value I type']]},{id:'v',t:'text',l:'Value to use (only for “A value I type”)'}],
  apply(v){
    const j=v.c,col=DS.cols[j],miss=DS.body.filter(r=>isMissing(r[j])).length;need(miss>0,'That column has no missing values.');let f;
    if(v.m==='mean'||v.m==='median'){need(col.type==='num','Mean and median need a numeric column.');const a=numVals(j);need(a.length>0,'There are no numbers to average.');f=String(+(v.m==='mean'?mean(a):describe(a).median).toPrecision(10));}
    else if(v.m==='mode'){const cnt=new Map();DS.body.forEach(r=>{if(!isMissing(r[j]))cnt.set(r[j],(cnt.get(r[j])||0)+1);});need(cnt.size>0,'There are no values to take the most common one from.');f=Array.from(cnt.entries()).sort((a,b)=>b[1]-a[1])[0][0];}
    else{need(String(v.v).trim()!=='','Type the value to fill with.');f=String(v.v).trim();}
    DS.body.forEach(r=>{if(isMissing(r[j]))r[j]=f;});rebuild();
    return `Filled ${miss} missing value${miss>1?'s':''} in ${col.name} with ${f}.`;
  }},
 {id:'dropna',name:'Remove rows with missing values',desc:'Keep only rows where every column has a value.',fields:[],
  apply(){const keep=DS.body.filter(r=>r.every(c=>!isMissing(c)));need(keep.length<DS.body.length,'No rows have missing values.');need(keep.length>=2,'That would leave fewer than 2 rows.');const removed=DS.body.length-keep.length;DS.body=keep;rebuild();return `Removed ${removed} row${removed>1?'s':''} that had missing values.`;}},
 {id:'dup',name:'Remove duplicate rows',desc:'Delete rows that are exact copies of an earlier row.',fields:[],
  apply(){const seen=new Set(),keep=[];DS.body.forEach(r=>{const k=r.join('\u0001');if(!seen.has(k)){seen.add(k);keep.push(r);}});const removed=DS.body.length-keep.length;need(removed>0,'There are no duplicate rows.');need(keep.length>=2,'That would leave fewer than 2 rows.');DS.body=keep;rebuild();return `Removed ${removed} duplicate row${removed>1?'s':''}.`;}},
 {id:'filter',name:'Keep only rows where…',desc:'Filter the data to the rows that meet a condition.',
  fields:[{id:'c',t:'any',l:'Column'},{id:'op',t:'sel',l:'Condition',o:Object.entries(OPS)},{id:'v',t:'text',l:'Value'}],
  apply(v){
    const j=v.c,col=DS.cols[j],val=String(v.v).trim();need(val!=='','Type a value to compare with.');const num=parseNum(val,DS.delim);
    const test=r=>{const raw=r[j];if(isMissing(raw))return false;
      if(v.op==='has')return raw.toLowerCase().includes(val.toLowerCase());
      if(v.op==='eq'||v.op==='ne'){const eq=(col.type==='num'&&num!==null)?parseNum(raw,DS.delim)===num:raw.toLowerCase()===val.toLowerCase();return v.op==='eq'?eq:!eq;}
      const x=parseNum(raw,DS.delim);if(x===null||num===null)return false;
      return v.op==='gt'?x>num:(v.op==='ge'?x>=num:(v.op==='lt'?x<num:x<=num));};
    const keep=DS.body.filter(test),removed=DS.body.length-keep.length;
    need(removed>0,'Every row already meets that condition, so nothing changed.');need(keep.length>=2,'Fewer than 2 rows would remain. Try a different condition.');
    DS.body=keep;rebuild();return `Kept ${keep.length} rows where ${col.name} ${OPS[v.op]} ${val} (removed ${removed}).`;
  }},
 {id:'outlier',name:'Handle outliers',desc:'Find unusually high or low values in a numeric column, then remove them, cap them, or flag them.',
  fields:[{id:'c',t:'num',l:'Numeric column'},{id:'rule',t:'sel',l:'Rule',o:[['iqr','IQR rule (beyond 1.5 × IQR)'],['z3','z-score beyond ±3']]},{id:'act',t:'sel',l:'Action',o:[['flag','Add a 0/1 flag column'],['remove','Remove those rows'],['cap','Cap to the boundary']]}],
  apply(v){
    const j=v.c,a=numVals(j);need(a.length>=5,'Need at least 5 numeric values.');const d=describe(a);let lo,hi;
    if(v.rule==='iqr'){const iqr=d.q3-d.q1;lo=d.q1-1.5*iqr;hi=d.q3+1.5*iqr;}else{need(d.sd>0,'The column has no variation.');lo=d.mean-3*d.sd;hi=d.mean+3*d.sd;}
    const isOut=x=>x!==null&&(x<lo||x>hi),cnt=DS.cols[j].num.filter(isOut).length,nm=DS.cols[j].name;
    need(cnt>0,`No outliers found. The bounds are ${fmt(lo)} to ${fmt(hi)}.`);
    if(v.act==='remove'){const keep=DS.body.filter(r=>!isOut(parseNum(r[j],DS.delim)));need(keep.length>=2,'That would leave fewer than 2 rows.');DS.body=keep;rebuild();return `Removed ${cnt} outlier row${cnt>1?'s':''} in ${nm} (outside ${fmt(lo)} to ${fmt(hi)}).`;}
    if(v.act==='cap'){DS.body.forEach(r=>{const x=parseNum(r[j],DS.delim);if(x!==null){if(x<lo)r[j]=String(+lo.toPrecision(10));else if(x>hi)r[j]=String(+hi.toPrecision(10));}});rebuild();return `Capped ${cnt} value${cnt>1?'s':''} in ${nm} to the range ${fmt(lo)} to ${fmt(hi)}.`;}
    const fn=addColumn(`outlier_${nm}`,DS.cols[j].num.map(x=>x===null?null:(isOut(x)?1:0)));return `Added flag column ${fn}: ${cnt} outlier${cnt>1?'s':''} outside ${fmt(lo)} to ${fmt(hi)}.`;
  }},
 {id:'xform',name:'Add a transformed column',desc:'Create a new column from a numeric one: log, square root, z-score, ranks and more.',
  fields:[{id:'c',t:'num',l:'Numeric column'},{id:'t',t:'sel',l:'Transform',o:Object.entries(TF).map(([k,t])=>[k,t[0]])}],
  apply(v){
    const i=v.c,op=v.t,src=DS.cols[i].num,nn=numVals(i);need(nn.length>=2,'Need at least 2 numeric values.');let out;
    if(op==='z'){const m=mean(nn),s=sd(nn);need(s>0,'The column has no variation.');out=src.map(x=>x===null?null:(x-m)/s);}
    else if(op==='mm'){const mn=Math.min(...nn),mx=Math.max(...nn);need(mx>mn,'The column has no variation.');out=src.map(x=>x===null?null:(x-mn)/(mx-mn));}
    else if(op==='center'){const m=mean(nn);out=src.map(x=>x===null?null:x-m);}
    else if(op==='rank'){const idx=[],vv=[];src.forEach((x,r)=>{if(x!==null){idx.push(r);vv.push(x);}});const rk=ranks(vv);out=src.map(()=>null);idx.forEach((r,j)=>{out[r]=rk[j];});}
    else out=src.map(x=>x===null?null:TF[op][1](x));
    const nm=addColumn(`${op}_${DS.cols[i].name}`,out);return `Added column ${nm} (${TF[op][0].toLowerCase()} of ${DS.cols[i].name}).`;
  }},
 {id:'recode',name:'Make groups from a number',desc:'Turn a numeric column into a category column, for example age bands or high/low.',
  fields:[{id:'c',t:'num',l:'Numeric column'},{id:'m',t:'sel',l:'Split into',o:[['med','Two groups at the median (low / high)'],['ter','Three groups (Low / Medium / High)'],['q','Four groups by quartile (Q1–Q4)'],['cut','Two groups at a value I type']]},{id:'v',t:'text',l:'Cut value (only for “a value I type”)'}],
  apply(v){
    const i=v.c,src=DS.cols[i].num,nn=numVals(i),d=describe(nn);need(nn.length>=4,'Need at least 4 numeric values.');let f,cut;
    if(v.m==='med'){cut=d.median;f=x=>x<=cut?'low':'high';}
    else if(v.m==='ter'){const t1=quantile(d.sorted,1/3),t2=quantile(d.sorted,2/3);f=x=>x<=t1?'Low':x<=t2?'Medium':'High';}
    else if(v.m==='q'){f=x=>x<=d.q1?'Q1':x<=d.median?'Q2':x<=d.q3?'Q3':'Q4';}
    else{cut=parseNum(String(v.v),DS.delim);need(cut!==null,'Type a number to cut at.');f=x=>x<=cut?'low':'high';}
    const out=src.map(x=>x===null?'':f(x)),nm0=`${v.m==='q'?'quartile':'group'}_${DS.cols[i].name}`;
    let nm=nm0,k=2;while(DS.cols.some(c=>c.name===nm))nm=`${nm0}_${k++}`;
    DS.body.forEach((r,j)=>r.push(out[j]));const col=makeCol(nm,out,DS.delim);col.type='cat';applyType(col,DS.delim);DS.cols.push(col);
    return `Added category column ${nm} (${v.m==='q'?'quartiles':'low/high split'}${cut!==undefined?` at ${fmt(cut)}`:''}) from ${DS.cols[i].name}.`;
  }},
 {id:'rename',name:'Rename a column',desc:'Give a column a clearer name.',fields:[{id:'c',t:'any',l:'Column'},{id:'v',t:'text',l:'New name'}],
  apply(v){const nm=String(v.v).trim();need(nm!=='','Type the new name.');need(!DS.cols.some((c,i)=>i!==v.c&&c.name===nm),'Another column already uses that name.');const old=DS.cols[v.c].name;DS.cols[v.c].name=nm;return `Renamed column ${old} to ${nm}.`;}},
 {id:'delcol',name:'Delete a column',desc:'Remove a column you do not need.',fields:[{id:'c',t:'any',l:'Column'}],
  apply(v){need(DS.cols.length>1,'Keep at least one column.');const old=DS.cols[v.c].name;DS.body.forEach(r=>r.splice(v.c,1));DS.cols.splice(v.c,1);return `Deleted column ${old}.`;}}
];
function ppField(f){
  const id='pp-f-'+f.id,L=`<span class="lbl">${f.l}</span>`;
  if(f.t==='multi')return `<fieldset class="fld multi"><legend class="lbl">${f.l}</legend>${numCols().map(i=>`<label class="chk2"><input type="checkbox" data-ppm="${f.id}" value="${i}"><span>${esc(DS.cols[i].name)}</span></label>`).join('')}</fieldset>`;
  if(f.t==='any')return `<label class="fld">${L}<select id="${id}">${DS.cols.map((c,i)=>`<option value="${i}">${esc(c.name)}</option>`).join('')}</select></label>`;
  if(f.t==='num')return `<label class="fld">${L}<select id="${id}">${colOpts(numCols())}</select></label>`;
  if(f.t==='sel')return `<label class="fld">${L}<select id="${id}">${f.o.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></label>`;
  return `<label class="fld">${L}<input id="${id}" type="text" autocomplete="off" spellcheck="false"></label>`;
}
function ppRender(){const op=PREP.find(p=>p.id===$('#pp-op').value);$('#pp-desc').textContent=op.desc;$('#pp-fields').innerHTML=op.fields.map(ppField).join('');}
function ppApply(){
  const op=PREP.find(p=>p.id===$('#pp-op').value),v={};
  try{
    op.fields.forEach(f=>{if(f.t==='multi'){v[f.id]=$$('input[data-ppm="'+f.id+'"]:checked').map(x=>+x.value);return;}const el=$('#pp-f-'+f.id);if(f.t==='any'||f.t==='num'){v[f.id]=parseInt(el.value,10);need(!isNaN(v[f.id]),'This step needs a numeric column. Load data that has one.');}else v[f.id]=el.value;});
    pushUndo();let msg;try{msg=op.apply(v);}catch(e2){popUndo();throw e2;}
    DS.log.push(msg);refreshData(msg);
  }catch(e){toast(e.message);}
}
function dataCards(){
  return `<div class="card"><h3>Clean and prepare</h3><p class="muted" style="margin-top:4px">Each step changes the working copy of your data and is added to the log below. Reset goes back to the file you loaded.</p>
   <label class="fld" style="margin-top:12px"><span class="lbl">Step</span><select id="pp-op">${PREP.map(p=>`<option value="${p.id}">${p.name}</option>`).join('')}</select></label>
   <p class="muted" id="pp-desc" style="margin:8px 0 12px"></p><div class="fields" id="pp-fields"></div>
   <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn primary" id="pp-go" type="button">Apply step</button><button class="btn" data-proj="undo" type="button"${UNDO.length?'':' disabled'}>Undo last step${UNDO.length?` (${UNDO.length})`:''}</button><button class="btn" id="pp-reset" type="button">Reset to original</button></div></div>
   <div class="card"><h3>Save your data</h3><p class="muted" style="margin-top:4px">The cleaned copy, ready for other tools. “Save project” keeps the data, the cleaning log and your tool settings in one file you can open again later. A standalone HTML report is available from the Auto report tab.</p>
   <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn primary" id="sv-csv" type="button">Download cleaned CSV</button><button class="btn" id="sv-copy" type="button">Copy as text</button><button class="btn" data-proj="save" type="button">Save project</button><button class="btn" data-proj="cleardraft" type="button">Clear auto-saved draft</button></div>
   <p class="muted" style="margin-top:8px">Your working session (data + cleaning log) is auto-saved on this device only, so you can resume it after closing the tab. Nothing is uploaded. Very large datasets are not auto-saved.</p>
   <h3 style="margin-top:18px;font-size:15px">Cleaning log</h3>${DS.log.length?`<ol class="findings" style="margin-top:8px">${DS.log.map(l=>`<li>${esc(l)}</li>`).join('')}</ol>`:'<p class="muted" style="margin-top:6px">No steps yet.</p>'}</div>`;
}
function dataHandlers(){
  ppRender();
  const ssel=$('#sheetSel');if(ssel)ssel.addEventListener('change',()=>useSheet(ssel.value));
  $('#pp-op').addEventListener('change',ppRender);
  $('#pp-go').addEventListener('click',ppApply);
  $('#pp-reset').addEventListener('click',()=>{try{pushUndo();const nm=DS.name,src=DS.src,sh=DS.sheets,sn=DS.sheet;DS=buildDataset(nm,src);DS.src=src;DS.log=(DS.pre||[]).slice();DS.sheets=sh;DS.sheet=sn;refreshData('Data reset to the original file.');}catch(e){toast(e.message);}});
  $('#sv-csv').addEventListener('click',()=>saveFile((DS.name.replace(/\.[^.\]]+$/,'').replace(/[^\w.-]+/g,'_')||'data')+'_clean.csv',toCSV(),'text/csv'));
  $('#sv-copy').addEventListener('click',()=>copyText(toCSV(),'CSV text copied to the clipboard.'));
}

/* ================= EXPLORE ================= */
const isOutlier=(a)=>{const d=describe(a),i=d.q3-d.q1,lo=d.q1-1.5*i,hi=d.q3+1.5*i;return a.filter(x=>x<lo||x>hi).length;};
const heatCell=r=>`<td class="${r>=0?'pos':'neg'}" style="--a:${Math.round(Math.min(.75,Math.abs(r))*100)}%">${r.toFixed(2).replace('-','−')}</td>`;
const EXPL=[
 {id:'desc',name:'Describe one column',desc:'Every summary statistic for a numeric column, with a histogram, a Q–Q plot and a normality check.',
  fields:[{id:'x',type:'num',label:'Column',def:'last'}],
  run(v){
    const a=numVals(v.x),col=DS.cols[v.x];need(a.length>=2,'Need at least 2 values.');const d=describe(a),tc=tInv(.975,d.n-1),sw=(d.n>=3&&d.sd>0)?swilk(a):null;
    const rows=[['Count (non-missing)',d.n],['Missing',col.missing],['Mean',fmt(d.mean)],['95% CI for the mean',`${fmt(d.mean-tc*d.se)} to ${fmt(d.mean+tc*d.se)}`],['Std. deviation',fmt(d.sd)],['Std. error of the mean',fmt(d.se)],['Coefficient of variation',d.mean!==0?fmt(Math.abs(d.sd/d.mean)*100,3)+'%':'—'],
      ['Minimum',fmt(d.min)],['Q1 (25th percentile)',fmt(d.q1)],['Median',fmt(d.median)],['Q3 (75th percentile)',fmt(d.q3)],['Maximum',fmt(d.max)],['Range',fmt(d.max-d.min)],['IQR',fmt(d.q3-d.q1)],
      ['Skewness',fmt(d.skew,3)],['Excess kurtosis',fmt(d.kurt,3)],['Outliers (1.5 × IQR rule)',isOutlier(a)],['Shapiro–Wilk normality',sw?`W = ${fmt(sw.W,4)}, p ${sw.p<1e-4?'< 0.0001':'= '+fmtP(sw.p)}`:'—']];
    return {title:`Summary of ${col.name}`,html:`${tbl(['Statistic','Value'],rows.map(r=>[r[0],String(r[1])]))}<div><div class="eyebrow">Histogram · orange line = matching normal curve</div>${chart(w=>histSVG(a,w))}</div><div><div class="eyebrow">Normal Q–Q plot · points close to the line = roughly normal</div>${chart(w=>qqSVG(a,w))}</div>`,
      note:sw?(sw.p<.05?'The Shapiro–Wilk test suggests this column is not normal. Look at the Q–Q plot to see how, and consider rank-based tests or a transformation.':'No strong evidence against normality. This does not prove the data are normal, so check the Q–Q plot too.'):''};
  }},
 {id:'bygrp',name:'Summary by group',desc:'Count, mean, spread, confidence interval and range of a numeric column within each group.',
  fields:[{id:'y',type:'num',label:'Value (numeric)',def:'last'},{id:'g',type:'grp',label:'Grouped by',def:'two'}],
  run(v){
    const items=Array.from(byGroup(v.y,v.g).entries()).sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true}));need(items.length>=1,'No group has any values.');
    const row=(n,a)=>{const d=describe(a);let ci='—';if(d.n>=2){const me=tInv(.975,d.n-1)*d.se;ci=`${fmt(d.mean-me)} to ${fmt(d.mean+me)}`;}return [n,d.n,fmt(d.mean),fmt(d.sd),fmt(d.se),ci,fmt(d.median),fmt(d.min),fmt(d.max)];};
    const all=[].concat(...items.map(i=>i[1])),rows=items.map(([n,a])=>row(esc(n),a));rows.push(row('<b>All</b>',all));
    const bx=items.filter(([,a])=>a.length>=2);
    return {title:`${colName(v.y)} by ${colName(v.g)}`,html:`${tbl(['Group','n','Mean','Std. dev.','Std. error','95% CI for mean','Median','Min','Max'],rows)}${bx.length?`<div><div class="eyebrow">Distribution by group · box = IQR, line = median, ◆ = mean</div>${chart(w=>boxSVG(bx.map(([n,a])=>({name:n,values:a})),w))}</div>`:''}`,
      note:'To test whether the groups really differ, use Hypothesis tests: two-sample t-test for 2 groups, ANOVA for 3 or more.'};
  }},
 {id:'freq',name:'Frequency table',desc:'How often each value of a category column occurs, with percentages and a bar chart.',
  fields:[{id:'g',type:'grp',label:'Column',def:'first'}],
  run(v){
    const cnt=new Map(),col=DS.cols[v.g];col.cat.forEach(c=>{if(c!==null)cnt.set(c,(cnt.get(c)||0)+1);});
    const items=Array.from(cnt.entries()).sort((a,b)=>b[1]-a[1]),N=sum(items.map(i=>i[1]));need(N>0,'The column has no values.');let cum=0;
    const rows=items.map(([k,c])=>{cum+=c;return [esc(k),c,fmt(c/N*100,3)+'%',fmt(cum/N*100,3)+'%'];});
    if(col.missing)rows.push(['<i>missing</i>',col.missing,'—','—']);
    return {title:`Frequencies of ${col.name}`,html:`${tbl(['Value','Count','Percent','Cumulative %'],rows)}<div>${chart(w=>barsSVG(items.slice(0,25),w))}</div>`,note:`${items.length} distinct values · ${N} non-missing rows`};
  }},
 {id:'xtab',name:'Crosstab of two categories',desc:'Counts of every combination of two category columns, with percentages and a chi-square test.',
  fields:[{id:'a',type:'grp',label:'Rows',def:'first'},{id:'b',type:'grp',label:'Columns',def:'lasttwo'},{id:'pct',type:'sel',label:'Show percentages of',options:[['none','Counts only'],['row','Row total'],['col','Column total'],['all','Grand total']],value:'row'}],
  run(v){
    need(v.a!==v.b,'Pick two different columns.');const c=contingency(v.a,v.b),t=c.t,N=sum(t.map(r=>sum(r)));need(N>0,'There are no rows with both values present.');
    const rs=t.map(r=>sum(r)),cs=c.cb.map((_,j)=>sum(t.map(r=>r[j])));
    const cell=(i,j)=>{const n=t[i][j];if(v.pct==='none')return String(n);const den=v.pct==='row'?rs[i]:(v.pct==='col'?cs[j]:N);return `${n} <small>(${den?fmt(n/den*100,3):0}%)</small>`;};
    const rows=c.ra.map((r,i)=>[`<b>${esc(r)}</b>`,...c.cb.map((_,j)=>cell(i,j)),`<b>${rs[i]}</b>`]);rows.push(['<b>Total</b>',...cs.map(x=>`<b>${x}</b>`),`<b>${N}</b>`]);
    const keepR=t.map((r,i)=>sum(r)>0?i:-1).filter(i=>i>=0),keepC=c.cb.map((_,j)=>cs[j]>0?j:-1).filter(j=>j>=0);let tx='';
    if(keepR.length>=2&&keepC.length>=2){const r=chiSq(keepR.map(i=>keepC.map(j=>t[i][j])));tx=`Chi-square test of independence: χ²(${r.df}) = ${fmt(r.x2,4)}, p ${r.p<1e-4?'< 0.0001':'= '+fmtP(r.p)}, Cramér's V = ${fmt(r.V,3)}.${r.minE<5?' Some expected counts are below 5, so prefer Fisher exact for a 2×2 table.':''}`;}
    return {title:`${colName(v.a)} × ${colName(v.b)}`,html:tbl([`${esc(colName(v.a))} \\ ${esc(colName(v.b))}`,...c.cb.map(esc),'Total'],rows),note:tx};
  }},
 {id:'corr',name:'Correlation matrix',desc:'Pearson (linear) or Spearman (rank) correlation between several numeric columns, with p-values.',
  fields:[{id:'cols',type:'multi',label:'Columns',cols:numCols,pick:l=>l.slice(0,6)},{id:'m',type:'sel',label:'Method',options:[['pearson','Pearson (linear)'],['spearman','Spearman (rank, robust to outliers)']],value:'pearson'}],
  corrOut(v,pairs){
    const cl=v.cols,R={};
    pairs.forEach(q=>{R[q.a+'-'+q.b]=R[q.b+'-'+q.a]=q.r;});
    need(pairs.length,'No pair has 4 or more complete rows.');
    const m=`<div class="tw"><table class="tbl heat"><thead><tr><th></th>${cl.map(i=>`<th>${esc(colName(i))}</th>`).join('')}</tr></thead><tbody>${cl.map(a=>`<tr><td>${esc(colName(a))}</td>${cl.map(b=>a===b?'<td style="background:var(--surface2)">1</td>':(R[a+'-'+b]===undefined?'<td>—</td>':heatCell(R[a+'-'+b]))).join('')}</tr>`).join('')}</tbody></table></div>`;
    const K=pairs.length,list=tbl(['Pair','n','r','p','Adj. p'],pairs.slice().sort((x,y)=>Math.abs(y.r)-Math.abs(x.r)).map(q=>[`${esc(colName(q.a))} × ${esc(colName(q.b))}`,q.n,fmt(q.r,3),{h:fmtP(q.p),c:q.p<.05?'s':''},{h:fmtP(Math.min(1,q.p*K)),c:q.p*K<.05?'s':''}]));
    return {title:`${v.m==='spearman'?'Spearman':'Pearson'} correlations`,html:m+list,note:`Teal = positive, orange = negative. Computed on complete pairs. Adjusted p multiplies by the ${K} pair${K>1?'s':''} tested (Bonferroni). Correlation does not prove one thing causes the other.`};
  },
  run(v){
    need(v.cols.length>=2,'Tick at least 2 columns.');need(v.cols.length<=14,'Choose at most 14 columns.');
    return this.corrOut(v,sbCorrMatrix(v.cols.map(i=>({i,v:DS.cols[i].num})),v.m));
  },
  async runAsync(v){
    need(v.cols.length>=2,'Tick at least 2 columns.');need(v.cols.length<=14,'Choose at most 14 columns.');
    if(DS.n*v.cols.length<=200000||typeof sbWorkerRun!=='function')return this.run(v);
    const pairs=await sbWorkerRun('corr',{cols:v.cols.map(i=>({i,v:DS.cols[i].num})),method:v.m});
    return this.corrOut(v,pairs);
  }},
 {id:'miss',name:'Data quality check',desc:'Missing values, duplicates, constant or ID-like columns, text hiding in numeric columns, and outliers, with suggested fixes.',
  fields:[],
  run(){
    const total=DS.n*DS.cols.length,missC=sum(DS.cols.map(c=>c.missing)),seen=new Set();let dup=0,complete=0;
    DS.body.forEach(r=>{const k=r.join('\u0001');if(seen.has(k))dup++;else seen.add(k);if(r.every(c=>!isMissing(c)))complete++;});
    const issues=[];
    const rows=DS.cols.map(c=>{
      const present=DS.n-c.missing,notes=[];let out='—';
      if(c.type==='num'){const a=c.num.filter(x=>x!==null);if(a.length>=5){const o=isOutlier(a);out=o;if(o)notes.push(`${o} outlier${o>1?'s':''}`);}
        if(c.uniq<=1&&present)notes.push('constant');}
      else{const pn=c.raw.filter(x=>!isMissing(x)&&parseNum(x,DS.delim)!==null).length;
        if(present&&pn/present>=.5){notes.push('mostly numbers but typed as category; check for stray text');issues.push(`<b>${esc(c.name)}</b> looks numeric but has text entries. Find and fix them, or set its type in the Columns list.`);}
        if(present>5&&c.uniq===present)notes.push('every value is unique (ID or free text?)');
        else if(c.uniq>30&&present&&c.uniq/present>.5)notes.push('many distinct values');
        if(c.uniq<=1&&present)notes.push('constant');}
      if(c.missing/DS.n>.2){notes.push('over 20% missing');issues.push(`<b>${esc(c.name)}</b> is ${fmt(c.missing/DS.n*100,3)}% missing. Consider dropping it, or filling the gaps in Data.`);}
      return [esc(c.name),c.type==='num'?'Numeric':'Category',c.missing?`${c.missing} (${fmt(c.missing/DS.n*100,2)}%)`:'0',c.uniq,out,notes.length?esc(notes.join('; ')):{h:'<span class="muted">ok</span>'}];
    });
    if(dup)issues.unshift(`${dup} duplicate row${dup>1?'s':''}. Use “Remove duplicate rows” in Data unless repeated rows are real.`);
    if(missC&&complete<DS.n)issues.unshift(`${DS.n-complete} of ${DS.n} rows have at least one missing value. Each analysis uses only the rows it needs, but check whether the gaps follow a pattern.`);
    const kp=[['Rows',DS.n],['Columns',DS.cols.length],['Missing cells',`${missC} (${fmt(total?missC/total*100:0,2)}%)`],['Complete rows',complete],['Duplicate rows',dup]];
    return {title:'Data quality check',html:`<div class="kpis">${kp.map(k=>`<div class="kpi"><span>${k[0]}</span><b>${k[1]}</b></div>`).join('')}</div>${tbl(['Column','Type','Missing','Distinct','Outliers','Notes'],rows)}${issues.length?`<div><h3 style="font-size:15px;margin-bottom:6px">Suggested fixes</h3><ul class="findings">${issues.map(i=>`<li>${i}</li>`).join('')}</ul></div>`:'<p class="note">No obvious problems found.</p>'}`,note:'Outliers use the 1.5 × IQR rule. An outlier is not automatically an error, so look before deleting.'};
  }}
];
function renderExplore(o){return `<div class="card res"><div><div class="eyebrow">Explore</div><h3>${esc(o.title)}</h3></div>${o.html}${o.note?`<p class="note">${o.note}</p>`:''}</div>`;}
BUILD.explore=function(){
  $('#p-explore').innerHTML=labShell('x','Explore','Detailed descriptive tables, crosstabs, correlations and a data-quality check. Use these to understand your data before testing anything.',EXPL,false);
  makeLab('x',EXPL,renderExplore);
};

