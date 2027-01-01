/* ---------- 6 Findings and export ---------- */
function edaFindings(){
  const M=EDA_M,F=[],N=DS.n,W=DS.cols.length,add=(stage,sev,text,key)=>F.push({stage,sev,text,key:key||stage+':'+text.slice(0,70)});
  const nn=M.P.filter(p=>p.type==='num').length;
  add('Overview','info',`${N} rows and ${W} columns (${nn} numeric, ${W-nn} category). ${edaPct(N*W?M.missCells/(N*W):0)} of cells are empty, ${M.complete} rows are complete and ${M.dup} are duplicates.`,'ov');
  M.issues.forEach(x=>add('Quality',x.sev,`${edaPlain(x.title)}. ${edaPlain(x.why)}`,'q:'+edaPlain(x.title).slice(0,70)));
  const nonN=M.P.filter(p=>p.type==='num'&&edaSW(p)&&edaSW(p).p<.05).map(p=>p.name),two=M.P.filter(p=>p.type==='num'&&p.shape&&p.shape.bc>.555&&Math.abs(p.shape.G1)<1&&p.n>=30).map(p=>p.name);
  if(nonN.length)add('Distributions','info',`Shapiro–Wilk rejects normality for ${nonN.length} numeric column${nonN.length>1?'s':''} (${nonN.slice(0,8).join(', ')}${nonN.length>8?', …':''}). Prefer rank-based tests or transform them.`,'d:nonnormal');
  if(two.length)add('Distributions','low',`${two.join(', ')} may have two humps, which can mean two mixed groups. Try splitting by a category.`,'d:humps');
  const R=edaRelCompute(),strong=R.list.filter(r=>r.q<.05&&r.strength>=.3).sort((a,b)=>b.strength-a.strength).slice(0,6);
  strong.forEach(r=>add('Relationships',r.strength>=.9?'low':'info',`${colName(r.i)} and ${colName(r.j)}: ${edaLabel(r.strength)} link (${edaMeasure(r)}, q ${fmtP(r.q)})${r.nl?', curved pattern':''}.`,'r:'+r.i+'|'+r.j));
  if(!strong.length&&R.list.length)add('Relationships','info','No pair has a moderate or stronger link after correcting for the number of pairs tested.','r:none');
  if(EDA_ST.target!==null||edaTargets().length>=2){
    const t=edaTarget();if(t!==null){const TR=edaTgtCompute(t),tp=TR.list.filter(r=>r.q<.05&&r.strength>=.1).slice(0,3);
      if(tp.length)add('Target',tp[0].strength>=.95?'med':'info',`Best explanations of ${DS.cols[t].name}: ${tp.map(r=>`${colName(r.i)} (${edaMeasure(r)})`).join(', ')}.`,'t:'+t);
      else add('Target','info',`No column clearly explains ${DS.cols[t].name} (strength below 0.1 or not significant after correction).`,'t:none:'+t);}
  }
  const o={high:0,med:1,low:2,info:3},so=['Overview','Quality','Distributions','Relationships','Target'];
  return F.sort((a,b)=>so.indexOf(a.stage)-so.indexOf(b.stage)||o[a.sev]-o[b.sev]);
}
function edaDoc(F){
  const M=EDA_M,R=EDA_M.rel,secs=[],inc=F.filter(f=>!EDA_ST.hide.includes(f.key));
  const when=new Date().toISOString().slice(0,10),N=DS.n,W=DS.cols.length;
  secs.push({h:'Data at a glance',b:[{p:`${DS.name}: ${N} rows × ${W} columns. Created ${when} with Statbook.`},{table:{head:['Column','Type','Empty','Distinct','Mean / most common','Median','SD','Min','Max'],rows:M.P.map(p=>{const num=p.type==='num'&&p.present>0;return [p.name,p.type==='num'?'numeric':'category',`${p.missing} (${edaPct(p.miss)})`,String(p.uniq),num?fmt(p.mean,4):(p.top?p.top[0]:'—'),num?fmt(p.median,4):'—',num?fmt(p.sd,3):'—',num?fmt(p.min,4):'—',num?fmt(p.max,4):'—'];})}}]});
  ['Quality','Distributions','Relationships','Target','Overview'].forEach(st=>{const l=inc.filter(f=>f.stage===st&&!(st==='Overview'));if(l.length)secs.push({h:st==='Quality'?'Data quality':st,b:[{ul:l.map(f=>({t:f.text,sev:f.sev}))}]});});
  if(R&&R.list.length){const top=R.list.slice().sort((a,b)=>b.strength-a.strength).filter(r=>r.strength>=.1).slice(0,15);
    if(top.length)secs.push({h:'Strongest relationships',b:[{table:{head:['Pair','Type','Strength','Measure','n','p','q'],rows:top.map(r=>[`${colName(r.i)} × ${colName(r.j)}`,edaKindT[r.kind],fmt(r.strength,2),edaMeasure(r),String(r.n),fmtP(r.p),fmtP(r.q)])}}]});}
  const t=EDA_M.tgt;if(t&&t.list.length&&DS.cols[t.t])secs.push({h:`Drivers of ${DS.cols[t.t].name}`,b:[{table:{head:['Column','Strength','Measure','p','q'],rows:t.list.filter(r=>r.strength>=.05).slice(0,15).map(r=>[colName(r.i),fmt(r.strength,2),edaMeasure(r),fmtP(r.p),fmtP(r.q)])}}]});
  if(DS.log.length)secs.push({h:'Cleaning steps applied',b:[{ul:DS.log.map(t=>({t}))}]});
  if(EDA_ST.notes.trim())secs.push({h:'Analyst notes',b:[{p:EDA_ST.notes.trim()}]});
  secs.push({h:'How to read the numbers',b:[{p:'Strength runs from 0 (unrelated) to 1 (identical): numbers use Spearman ρ, or a binned η when the pattern is curved; a number against a group uses the adjusted correlation ratio η; two categories use bias-corrected Cramér\'s V. p-values come from rank-based or chi-square tests. q is the Benjamini–Hochberg false-discovery-adjusted p across the pairs tested. A strong link is not proof of cause.'}]});
  return {title:`EDA report: ${DS.name}`,secs};
}
const edaMD=d=>{
  const cell=s=>String(s).replace(/\|/g,'\\|').replace(/\n/g,' ');let o=`# ${d.title}\n\n`;
  d.secs.forEach(s=>{o+=`## ${s.h}\n\n`;s.b.forEach(b=>{
    if(b.p)o+=b.p+'\n\n';
    if(b.ul)o+=b.ul.map(x=>`- ${x.sev?`**[${x.sev==='high'?'attention':x.sev==='med'?'check':x.sev==='low'?'note':'info'}]** `:''}${x.t}`).join('\n')+'\n\n';
    if(b.table)o+=`| ${b.table.head.map(cell).join(' | ')} |\n| ${b.table.head.map(()=>'---').join(' | ')} |\n${b.table.rows.map(r=>`| ${r.map(cell).join(' | ')} |`).join('\n')}\n\n`;
  });});
  return o;
};
const edaHTML=d=>{
  let o=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(d.title)}</title><style>:root{color-scheme:light dark;--bg:#fff;--ink:#111c28;--ink2:#52627a;--line:#d5dde8;--sf:#f4f7fa;--sig:#a3330a}@media (prefers-color-scheme:dark){:root{--bg:#0c131b;--ink:#e7eef6;--ink2:#95a6ba;--line:#26364a;--sf:#182431;--sig:#ffb48c}}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 system-ui,'Segoe UI',sans-serif}main{max-width:900px;margin:0 auto;padding:24px 16px 48px}h1{font-size:26px}h2{font-size:19px;margin-top:28px;border-bottom:1px solid var(--line);padding-bottom:4px}ul{padding-left:20px}li{margin:4px 0}.tag{font-size:11px;font-weight:700;text-transform:uppercase;color:var(--ink2);margin-right:6px}.tag.high,.tag.med{color:var(--sig)}.tw{overflow-x:auto}table{border-collapse:collapse;font-size:13px}th,td{border-bottom:1px solid var(--line);padding:5px 10px;text-align:left;white-space:nowrap}th{background:var(--sf)}p{max-width:75ch}</style></head><body><main><h1>${esc(d.title)}</h1>`;
  d.secs.forEach(s=>{o+=`<h2>${esc(s.h)}</h2>`;s.b.forEach(b=>{
    if(b.p)o+=`<p>${esc(b.p).replace(/\n/g,'<br>')}</p>`;
    if(b.ul)o+=`<ul>${b.ul.map(x=>`<li>${x.sev?`<span class="tag ${x.sev}">${x.sev==='high'?'attention':x.sev==='med'?'check':x.sev==='low'?'note':'info'}</span>`:''}${esc(x.t)}</li>`).join('')}</ul>`;
    if(b.table)o+=`<div class="tw"><table><thead><tr>${b.table.head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  });});
  return o+'</main></body></html>';
};
function edaVFind(){
  const F=edaFindings(),stages=['Overview','Quality','Distributions','Relationships','Target'],sevT={high:'Needs attention',med:'Check',low:'Note',info:'Info'};
  EDA_M.doc=F;
  const list=stages.map(st=>{const l=F.filter(f=>f.stage===st);if(!l.length)return '';
    return `<h4 class="eda-sub">${st}</h4>`+l.map(f=>`<label class="eda-find"><input type="checkbox" data-eda-hide="${esc(f.key)}"${EDA_ST.hide.includes(f.key)?'':' checked'}><span><span class="pill sv-${f.sev}">${sevT[f.sev]}</span> ${esc(f.text)}</span></label>`).join('');}).join('');
  return `<div class="card"><h3>Findings</h3><p class="muted" style="margin-top:4px">Everything the earlier steps found, in plain words. Untick what you do not want in the report, add your own notes, then copy or save it.</p><div style="margin-top:8px">${list}</div></div>
   <div class="card"><h3>Your notes</h3><label class="fld" style="margin-top:8px"><span class="lbl">Decisions, questions, what to do next</span><textarea id="eda-notes" rows="5" placeholder="For example: income is right-skewed, use log. Ask the client what 999 means in age.">${esc(EDA_ST.notes)}</textarea></label></div>
   <div class="card"><h3>Take it with you</h3><p class="muted" style="margin-top:4px">The report includes the column table, ticked findings, strongest relationships, cleaning log, and your notes.</p>
   <div class="eda-fixes" style="margin-top:10px">${edaBtn('Copy as Markdown','data-eda-act="copy-md"','primary')}${edaBtn('Save .md','data-eda-act="save-md"')}${edaBtn('Save .html','data-eda-act="save-html"')}${edaBtn('Report with charts (Auto report)','data-eda-stage="__report"')}</div></div>
   ${edaPyExportCard()}`;
}

/* ---------- EDA extensions: Python / Jupyter export & Dataset Drift check ---------- */
function edaDriftBarSVG(rows,w){
  const padL=122,padR=54,padT=10,padB=16,rowH=26,h=Math.max(90,padT+padB+rows.length*rowH),iw=Math.max(80,w-padL-padR);
  let s=`<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Distribution shift magnitude">`;
  rows.forEach((r,i)=>{
    const y=padT+i*rowH,bw=Math.max(2,clamp(r.mag,0,1)*iw),lbl=r.name.length>16?r.name.slice(0,15)+'…':r.name;
    s+=`<text x="${padL-8}" y="${y+16}" text-anchor="end">${esc(lbl)}</text>`;
    s+=`<rect x="${padL}" y="${y+5}" width="${bw.toFixed(1)}" height="15" rx="2" fill="${r.drifted?'var(--signal)':'var(--accent)'}" opacity="${r.drifted?.85:.55}"/>`;
    s+=`<text x="${(padL+bw+6).toFixed(1)}" y="${y+16}">${r.mag.toFixed(2)}</text>`;
  });
  return s+'</svg>';
}
function edaRunDrift(f){
  const runText=async text=>{
    try{
      /* Large comparison files are parsed in the worker; the KS tests for
         numeric columns also run there when there is enough data to matter.
         Both fall back to the identical main-thread functions. */
      let parsed=null;
      if(text.length>262144&&typeof sbWorkerRun==='function'){
        try{parsed=await sbWorkerRun('parse',{text});}catch(e){parsed=null;}
      }
      const comp=buildDataset(f.name,text,false,parsed||undefined),cmap=new Map(comp.cols.map(c=>[c.name,c])),out=[],ksPairs=[],ksSlots=[];
      DS.cols.forEach(bc=>{
        const cc=cmap.get(bc.name);if(!cc)return;
        if(bc.type==='num'&&cc.type==='num'){
          const a=bc.num.filter(v=>v!==null),b=cc.num.filter(v=>v!==null);
          const ma=a.length?mean(a):NaN,mb=b.length?mean(b):NaN,pct=(isFinite(ma)&&ma!==0)?((mb-ma)/Math.abs(ma))*100:NaN;
          ksSlots.push(out.length);ksPairs.push({name:bc.name,a,b});
          out.push({name:bc.name,type:'Numeric',test:'KS 2-sample',stat:'—',mag:0,p:null,
            shift:`${fmt(ma,3)} → ${fmt(mb,3)}${isFinite(pct)?` (${pct>=0?'+':''}${pct.toFixed(1)}%)`:''}`,drifted:false});
        }else if(bc.type!=='num'&&!edaIsId(bc)&&bc.uniq<=30){
          const a=bc.cat.filter(v=>v!==null),b=cc.cat.filter(v=>v!==null);
          const lv=Array.from(new Set([...a,...b]));
          if(lv.length>=2&&lv.length<=30){
            const t=lv.map(l=>[a.filter(x=>x===l).length,b.filter(x=>x===l).length]);
            const cr=edaCramer(t);
            const topOf=arr=>{const m=new Map();arr.forEach(v=>m.set(v,(m.get(v)||0)+1));const e=[...m.entries()].sort((x,y)=>y[1]-x[1]);return e[0]?e[0][0]:'—';};
            out.push({name:bc.name,type:'Category',test:'Chi-square',stat:cr?`χ² = ${cr.x2.toFixed(2)}`:'—',mag:cr?cr.Vc:0,p:cr?cr.p:null,
              shift:`Top: ${topOf(a)} → ${topOf(b)}`,drifted:!!(cr&&cr.p<0.05)});
          }
        }
      });
      if(ksPairs.length){
        const totalVals=ksPairs.reduce((s2,q)=>s2+q.a.length+q.b.length,0);
        let ksRes=null;
        if(totalVals>20000&&typeof sbWorkerRun==='function'){
          try{ksRes=await sbWorkerRun('ks',{pairs:ksPairs});}catch(e){ksRes=null;}
        }
        if(!ksRes)ksRes=sbKsDrift(ksPairs);
        ksRes.forEach((ks,k)=>{
          const row=out[ksSlots[k]];
          row.stat=ks.d===null?'—':`D = ${ks.d.toFixed(3)}`;
          row.mag=ks.d===null?0:ks.d;row.p=ks.p;row.drifted=!!(ks.p!==null&&ks.p<0.05);
        });
      }
      EDA_ST.driftName=f.name;EDA_ST.drift={n:comp.n,rows:out};
      toast(`Compared against ${f.name} (${out.length} shared columns).`);edaRender();
    }catch(err){toast(err.message||'Could not read that file.');}
  };
  if(/\.(xlsx|xls|xlsm|xlsb|ods)$/i.test(f.name)){
    const runX=()=>{const fr=new FileReader();fr.onload=()=>{try{const wb=window.XLSX.read(new Uint8Array(fr.result),{type:'array',cellDates:true});runText(window.XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]],{FS:',',blankrows:false,rawNumbers:true}));}catch(e){toast('Could not read that Excel file.');}};fr.readAsArrayBuffer(f);};
    loadXLSXLib(runX,()=>toast('Excel reader could not be loaded. Save comparison sheet as CSV.'));
  }else{const fr=new FileReader();fr.onload=()=>{const d=decodeBuf(fr.result);runText(d.text);};fr.readAsArrayBuffer(f);}
}
function edaVDrift(){
  const dr=EDA_ST.drift,nDr=dr?dr.rows.filter(r=>r.drifted).length:0;
  return `<div class="card"><h3>Compare with another dataset (Drift)</h3><p class="muted" style="margin-top:4px">Load a second CSV, TSV or Excel file (for example a test split or next month’s data) to check whether shared columns shifted. Uses two-sample KS for numbers and chi-square for categories.</p>
    <div style="margin-top:12px"><label class="drop"><b>Choose or drop a comparison file</b><br><span class="muted">Base: ${esc(DS.name)} (${DS.n} rows)</span><input type="file" id="eda-drift-file" data-local="1" accept=".csv,.tsv,.txt,.xlsx,.xls"></label></div>
    ${dr?`<div class="eda-verdict${nDr?' bad':''}${(typeof sbLang!=='undefined'&&sbLang==='mm')?' mm':''}" style="margin-top:12px">${nDr?sbT((typeof sbLang!=='undefined'?sbLang:'en'),'driftShifted',{n:nDr,total:dr.rows.length,s:dr.rows.length>1?'s':'',base:esc(DS.name),other:esc(EDA_ST.driftName),rows:dr.n.toLocaleString()}):sbT((typeof sbLang!=='undefined'?sbLang:'en'),'driftStable',{total:dr.rows.length,other:esc(EDA_ST.driftName),rows:dr.n.toLocaleString()})}</div><div class="eda-fixes" style="margin-top:10px">${edaBtn('Clear comparison','data-eda-act="drift-clear"')}</div>`:''}</div>
    ${dr&&dr.rows.length?`<div class="card"><h3>Shift magnitude (KS D / Cramér’s V)</h3><p class="muted" style="margin-top:4px">Orange = p < 0.05</p>${chart(w=>edaDriftBarSVG(dr.rows.slice().sort((a,b)=>b.mag-a.mag).slice(0,16),w))}</div>
    <div class="card"><h3>Column comparison</h3>${tbl(['Column','Type','Test','Statistic','p','Shift','Status'],dr.rows.map(r=>[esc(r.name),r.type,r.test,r.stat,{h:fmtP(r.p),c:r.drifted?'s':''},esc(r.shift),r.drifted?'<span class="pill warn">Shifted</span>':'<span class="pill">Stable</span>']))}</div>`:''}`;
}
function edaPyBlueprint(){
  const q=s=>JSON.stringify(s),nc=numCols(),nNames=nc.map(colName);
  const cNames=DS.cols.filter(c=>c.type!=='num'&&c.uniq>1&&!edaIsId(c)&&c.uniq<=30).map(c=>c.name);
  const consts=DS.cols.filter(c=>c.uniq<=1).map(c=>c.name);
  const tIdx=edaTarget(),tCol=(tIdx!==null&&DS.cols[tIdx])?DS.cols[tIdx]:null;
  const bp=[{type:'markdown',source:[`# Exploratory Data Analysis: \`${DS.name}\``,`- Rows: ${DS.n} | Columns: ${DS.cols.length}`,`- Numeric: ${nNames.join(', ')||'None'}`,`- Categorical: ${cNames.join(', ')||'None'}`,...(tCol?[`- Target: \`${tCol.name}\` (${tCol.type==='num'?'Regression':'Classification'})`]:[]),...(DS.log.length?['','- Applied in Statbook:',...DS.log.map(l=>`  - ${l}`)]:[])]}];
  const load=['import pandas as pd','import numpy as np','import plotly.express as px','from scipy import stats',''];
  if(EDA_ST.colab)load.push('try:','    from google.colab import files','    uploaded = files.upload()','    FILE_PATH = next(iter(uploaded.keys()))','except ImportError:',`    FILE_PATH = ${q(DS.name)}`);
  else load.push(`FILE_PATH = ${q(DS.name)}`);
  load.push(/\.xlsx?$/i.test(DS.name)?'df = pd.read_excel(FILE_PATH)':(DS.delim!==','?`df = pd.read_csv(FILE_PATH, sep=${q(DS.delim)})`:'df = pd.read_csv(FILE_PATH)'));
  load.push("print('Shape:', df.shape)",'df.head()');
  bp.push({type:'code',source:load});

  const clean=['df_clean = df.copy()'];
  if(EDA_M&&EDA_M.dup>0)clean.push('df_clean = df_clean.drop_duplicates()');
  if(consts.length)clean.push(`df_clean = df_clean.drop(columns=${JSON.stringify(consts)}, errors='ignore')`);
  DS.cols.forEach((c,ci)=>{
    if(c.missing===0||consts.includes(c.name))return;
    const cn=q(c.name);
    if(c.type==='num'){const d=describe(numVals(ci));clean.push(`df_clean[${cn}] = df_clean[${cn}].fillna(df_clean[${cn}].${d&&Math.abs(d.skew)>=1?'median':'mean'}())`);}
    else clean.push(`df_clean[${cn}] = df_clean[${cn}].fillna(df_clean[${cn}].mode()[0])`);
  });
  clean.push('df_clean.isna().sum()');
  bp.push({type:'markdown',source:['## 1. Cleaning']},{type:'code',source:clean});

  if(nNames.length){
    bp.push({type:'markdown',source:['## 2. Distributions & Normality']},{type:'code',source:[
      `num_cols = ${JSON.stringify(nNames)}`,'print(df_clean[num_cols].describe().T)','for col in num_cols:','    s = df_clean[col].dropna()','    if 3 <= len(s) <= 5000:','        w, pv = stats.shapiro(s)','        print(f"{col}: W={w:.3f}, p={pv:.4f}")',
      "    fig = px.histogram(df_clean, x=col, marginal='box', template='plotly_white', title=col)","    fig.add_vline(x=s.median(), line_color='#14191f')","    fig.add_vline(x=s.mean(), line_color='#c2410c', line_dash='dash')",'    fig.show()'
    ]});
  }
  if(nNames.length>=2){
    bp.push({type:'markdown',source:['## 3. Spearman Correlation']},{type:'code',source:[
      `corr = df_clean[${JSON.stringify(nNames)}].corr(method='spearman')`,
      "px.imshow(corr, text_auto='.2f', color_continuous_scale='RdBu_r', zmin=-1, zmax=1, template='plotly_white').show()"
    ]});
  }
  if(tCol){
    const isReg=tCol.type==='num',fNum=nNames.filter(n=>n!==tCol.name),fCat=cNames.filter(n=>n!==tCol.name);
    if(fNum.length||fCat.length){
      bp.push({type:'markdown',source:[`## 4. Baseline Model (${isReg?'Regression':'Classification'} — \`${tCol.name}\`)`]},{type:'code',source:[
        'from sklearn.model_selection import cross_val_score','from sklearn.compose import ColumnTransformer','from sklearn.pipeline import Pipeline','from sklearn.impute import SimpleImputer','from sklearn.preprocessing import StandardScaler, OneHotEncoder',
        isReg?'from sklearn.linear_model import Ridge\nfrom sklearn.ensemble import RandomForestRegressor':'from sklearn.linear_model import LogisticRegression\nfrom sklearn.ensemble import RandomForestClassifier','',
        `TARGET = ${q(tCol.name)}`,`num_features = ${JSON.stringify(fNum)}`,`cat_features = ${JSON.stringify(fCat)}`,
        'ml_df = df_clean.dropna(subset=[TARGET]).copy()','X, y = ml_df[num_features + cat_features], ml_df[TARGET]',
        "prep = ColumnTransformer([('num', Pipeline([('imp', SimpleImputer(strategy='median')), ('sc', StandardScaler())]), num_features), ('cat', Pipeline([('imp', SimpleImputer(strategy='most_frequent')), ('ohe', OneHotEncoder(handle_unknown='ignore'))]), cat_features)])",
        isReg?"models = {'Ridge': Ridge(), 'RandomForest': RandomForestRegressor(n_estimators=200, random_state=42)}":"models = {'LogReg': LogisticRegression(max_iter=1000), 'RandomForest': RandomForestClassifier(n_estimators=200, random_state=42)}",
        `scoring = ${isReg?"'r2'":"'f1_weighted'"}`,'cv = min(5, max(2, len(ml_df) // 4))',
        'for name, mdl in models.items():',"    pipe = Pipeline([('prep', prep), ('model', mdl)])",'    sc = cross_val_score(pipe, X, y, cv=cv, scoring=scoring)','    print(f"{name} ({cv}-fold {scoring}): {sc.mean():.3f} +/- {sc.std():.3f}")'
      ]});
    }
  }
  return bp;
}
function edaToPy(bp){return bp.map(b=>b.type==='markdown'?'# %% [markdown]\n'+b.source.map(l=>'# '+l).join('\n'):'# %%\n'+b.source.join('\n')).join('\n\n')+'\n';}
function edaToIpynb(bp){return JSON.stringify({nbformat:4,nbformat_minor:5,metadata:{kernelspec:{display_name:'Python 3',language:'python',name:'python3'},language_info:{name:'python',version:'3.11'}},cells:bp.map((b,i)=>{const c={id:'sb-cell-'+i,cell_type:b.type,metadata:{},source:b.source.map((l,k)=>k<b.source.length-1?l+'\n':l)};if(b.type==='code'){c.execution_count=null;c.outputs=[];}return c;})},null,2);}
function edaPyExportCard(){
  const bp=edaPyBlueprint(),py=edaToPy(bp),tIdx=edaTarget(),tNm=(tIdx!==null&&DS.cols[tIdx])?DS.cols[tIdx].name:null;
  return `<div class="card"><h3>Python &amp; Jupyter notebook</h3><p class="muted" style="margin-top:4px">Reproducible script (${bp.length} cells) matching your dataset${tNm?` with a scikit-learn baseline for <b>${esc(tNm)}</b> (change target in step 5)`:''}.</p>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">
      ${edaBtn('Download .ipynb','data-eda-act="save-ipynb"','primary')}${edaBtn('Download .py','data-eda-act="save-py"')}${edaBtn('Copy .py','data-eda-act="copy-py"')}
      <label class="fld chk" style="margin-left:auto;font-size:13px"><input type="checkbox" id="eda-colab"${EDA_ST.colab?' checked':''}><span>Colab file upload loader</span></label>
    </div>
    <details style="margin-top:12px"><summary class="muted" style="cursor:pointer">Preview Python script</summary><pre class="sb-code" style="margin-top:8px"><code>${esc(py)}</code></pre></details></div>`;
}

const EDA_VIEW={overview:edaVOverview,quality:edaVQuality,dist:edaVDist,rel:edaVRel,target:edaVTarget,find:edaVFind,drift:edaVDrift};

