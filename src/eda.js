/* ================= EDA: data model, extra cleaning steps, issue finder ================= */
const edaFresh=()=>({stage:'overview',notes:'',hide:[],target:null,grp:null,filter:'all',shown:12,pair:null,tpair:null,outCol:null,maxc:18,sort:'file',colab:false,drift:null,driftName:''});
let EDA_ST=edaFresh(),EDA_M=null,EDA_FIX=new Map(),EDA_FN=0;
const edaPct=x=>{const v=x*100;return v===0?'0%':(v<10?v.toFixed(1):v.toFixed(0))+'%';};
const edaIsId=c=>c.type==='cat'&&(DS.n-c.missing)>=20&&c.uniq>=.9*(DS.n-c.missing);

/* ---- extra cleaning steps (also listed in the Data tab) ---- */
PREP.push(
 {id:'dropsparse',name:'Remove mostly-empty rows',desc:'Delete rows where more than a chosen share of the cells are empty. Type 50 to remove rows that are over half empty.',
  fields:[{id:'p',t:'text',l:'Remove rows that are more than this % empty (1 to 99)'}],
  apply(v){
    const p=parseFloat(String(v.p).replace(',','.'));need(p>=1&&p<=99,'Type a percentage from 1 to 99.');
    const w=DS.cols.length,keep=DS.body.filter(r=>r.filter(isMissing).length/w*100<=p),removed=DS.body.length-keep.length;
    need(removed>0,`No row is more than ${p}% empty.`);need(keep.length>=2,'That would leave fewer than 2 rows.');
    DS.body=keep;rebuild();return `Removed ${removed} row${removed>1?'s':''} that were more than ${p}% empty.`;
  }},
 {id:'tonum',name:'Turn a text column into numbers',desc:'For a column that is mostly numbers with some stray text (for example “n/a?” or “12kg”). The stray cells become empty and the column is treated as numeric.',
  fields:[{id:'c',t:'any',l:'Column'}],
  apply(v){
    const j=v.c,nm=DS.cols[j].name;let bad=0;
    DS.body.forEach(r=>{if(!isMissing(r[j])&&parseNum(r[j],DS.delim)===null){r[j]='';bad++;}});
    need(DS.body.some(r=>parseNum(r[j],DS.delim)!==null),'That column has no numbers in it.');
    DS.cols[j].type='num';rebuild();return `Column ${nm} is now numeric (${bad} stray text cell${bad===1?'':'s'} emptied).`;
  }},
 {id:'sentinel',name:'Treat a code as missing',desc:'Some files use 999, -99 or 9 to mean “no answer”. Type that value and every matching cell in the column becomes empty.',
  fields:[{id:'c',t:'any',l:'Column'},{id:'v',t:'text',l:'Code to treat as missing'}],
  apply(v){
    const j=v.c,s=String(v.v).trim();need(s!=='','Type the code, for example 999.');const num=parseNum(s,DS.delim);let n=0;
    DS.body.forEach(r=>{const c=r[j];if(isMissing(c))return;const hit=num!==null&&parseNum(c,DS.delim)!==null?parseNum(c,DS.delim)===num:c.toLowerCase()===s.toLowerCase();if(hit){r[j]='';n++;}});
    need(n>0,`No cell in that column equals ${s}.`);rebuild();return `Emptied ${n} cell${n>1?'s':''} equal to ${s} in ${DS.cols[j].name}.`;
  }},
 {id:'normcat',name:'Merge spelling variants',desc:'Merge category values that differ only by capital letters, spaces or punctuation (Male, male, MALE). The most common spelling is kept.',
  fields:[{id:'c',t:'any',l:'Column'}],
  apply(v){
    const j=v.c,cnt=new Map();DS.body.forEach(r=>{if(!isMissing(r[j]))cnt.set(r[j],(cnt.get(r[j])||0)+1);});
    const groups=edaVariants(cnt);need(groups.length>0,'No spelling variants found in that column.');const map=new Map();let n=0;
    groups.forEach(g=>{g.slice(1).forEach(([l,c])=>{map.set(l,g[0][0]);n+=c;});});
    DS.body.forEach(r=>{if(map.has(r[j]))r[j]=map.get(r[j]);});DS.cols[j].type='cat';rebuild();
    return `Merged ${map.size} spelling variant${map.size>1?'s':''} in ${DS.cols[j].name} (${n} cell${n>1?'s':''} changed).`;
  }},
 {id:'recodeval',name:'Replace one value with another',desc:'Change every cell equal to the first value into the second value. Leave the second box empty to make those cells empty.',
  fields:[{id:'c',t:'any',l:'Column'},{id:'f',t:'text',l:'Value to replace'},{id:'t',t:'text',l:'New value (can be empty)'}],
  apply(v){
    const j=v.c,f=String(v.f).trim(),t=String(v.t).trim();need(f!=='','Type the value to replace.');let n=0;
    DS.body.forEach(r=>{if(r[j]===f){r[j]=t;n++;}});need(n>0,`No cell in that column equals “${f}”.`);
    rebuild();return `Replaced ${n} cell${n>1?'s':''} “${f}” with “${t}” in ${DS.cols[j].name}.`;
  }}
);
const edaPrep=(id,v)=>PREP.find(p=>p.id===id).apply(v);

/* ---- per-column profile ---- */
function edaCol(i){
  const c=DS.cols[i],n=DS.n,present=n-c.missing,o={i,name:c.name,type:c.type,missing:c.missing,miss:n?c.missing/n:0,present,uniq:c.uniq,flags:[]};
  const flag=(t,sev)=>o.flags.push({t,sev:sev||'info'});
  if(present===0){flag('all empty','high');return o;}
  if(c.uniq<=1&&present>0)flag('constant','med');
  if(o.miss>=.2)flag(`${edaPct(o.miss)} empty`,'high');else if(o.miss>=.05)flag(`${edaPct(o.miss)} empty`,'med');
  if(c.type==='num'){
    const a=numVals(i);o.n=a.length;
    const d=describe(a);Object.assign(o,{min:d.min,max:d.max,mean:d.mean,sd:d.sd,median:d.median,q1:d.q1,q3:d.q3,skew:d.skew,vals:a});
    o.integer=a.every(Number.isInteger);o.zeros=a.filter(x=>x===0).length;o.neg=a.filter(x=>x<0).length;
    if(a.length>=5){o.out=edaOut(a);if(o.out.n>0)flag(`${o.out.n} outlier${o.out.n>1?'s':''}`,o.out.ext>0?'med':'low');}
    o.shape=a.length>=4?edaShape(a):null;o.sent=edaSentinels(a);
    if(o.sent.length)flag('possible missing code','med');
    if(o.shape){const g=o.shape.G1;if(Math.abs(g)>=1&&a.length>=20)flag(g>0?'right-skewed':'left-skewed','low');
      if(o.shape.bc>.555&&Math.abs(g)<1&&a.length>=30)flag('maybe two humps','low');}
    if(o.integer&&c.uniq>=2&&c.uniq<=6&&a.length>=30)flag('few distinct numbers','low');
    o.stray=new Map();c.raw.forEach((s,r)=>{if(!isMissing(s)&&c.num[r]===null)o.stray.set(s,(o.stray.get(s)||0)+1);});
    if(o.stray.size)flag('text in number column','med');
  }else{
    const cnt=new Map();c.cat.forEach(v=>{if(v!==null)cnt.set(v,(cnt.get(v)||0)+1);});o.counts=cnt;
    const arr=Array.from(cnt.entries()).sort((a,b)=>b[1]-a[1]);o.top=arr[0];o.topShare=arr[0][1]/present;o.arr=arr;
    const pn=[];let numHit=0;arr.forEach(([s,k])=>{if(parseNum(s,DS.delim)!==null)numHit+=k;else pn.push([s,k]);});
    o.numLike=numHit/present;o.badNums=pn.slice(0,5);
    if(o.numLike>=.5&&o.numLike<1&&c.uniq>5)flag('numbers stored as text','med');
    o.date=(c.uniq>=3&&o.numLike<.5)?edaDates(c.cat.filter(v=>v!==null),normDigits):null;
    if(o.date)flag('looks like dates','info');
    if(edaIsId(c))flag('ID-like','info');
    else if(c.uniq>50)flag('many levels','low');
    o.variants=edaVariants(cnt);if(o.variants.length)flag('spelling variants','med');
    o.typos=edaTypos(cnt);if(o.typos.length)flag('possible typos','med');
    if(o.topShare>=.9&&c.uniq>=2)flag('one value dominates','low');
  }
  return o;
}

/* ---- whole-table model ---- */
function edaModel(){
  const P=DS.cols.map((_,i)=>edaCol(i));
  const seen=new Set();let dup=0,sparse=0,complete=0,empty=0;const w=DS.cols.length;
  DS.body.forEach(r=>{
    const k=r.join('\u0001');if(seen.has(k))dup++;else seen.add(k);
    const m=r.filter(isMissing).length;if(m===0)complete++;if(m===w)empty++;else if(m/w>.5)sparse++;
  });
  const miss=DS.cols.map(c=>c.type==='num'?c.num.map(v=>v===null):c.cat.map(v=>v===null));
  const M={P,dup,sparse,empty,complete,miss,missCells:sum(DS.cols.map(c=>c.missing)),rel:null,tgt:null,doc:null};
  M.coMiss=edaMissPairs(miss.filter((_,i)=>DS.cols[i].missing>0),Math.max(3,Math.ceil(DS.n*.01))).map(q=>{
    const idx=DS.cols.map((c,i)=>c.missing>0?i:-1).filter(i=>i>=0);return {a:idx[q.a],b:idx[q.b],jac:q.jac,both:q.both};});
  M.missDep=edaMissDep(M);
  M.red=edaRedundant();
  M.issues=edaIssues(M);
  return M;
}
function edaMissDep(M){
  const n=DS.n,res=[];
  const cand=DS.cols.map((c,i)=>i).filter(i=>{const m=DS.cols[i].missing;return m>=5&&n-m>=5;}).sort((a,b)=>DS.cols[b].missing-DS.cols[a].missing).slice(0,15);
  for(const c of cand){
    const ind=M.miss[c];
    for(let d=0;d<DS.cols.length;d++){
      if(d===c)continue;const D=DS.cols[d];
      if(D.type==='num'){
        const a=[],b=[];for(let r=0;r<n;r++){const v=D.num[r];if(v===null)continue;(ind[r]?a:b).push(v);}
        if(a.length<5||b.length<5)continue;const w=welch(a,b,false);if(!isFinite(w.t)||!isFinite(w.df))continue;
        res.push({c,d,kind:'num',p:betainc(w.df/(w.df+w.t*w.t),w.df/2,.5),eff:Math.abs(w.d),m1:w.m1,m2:w.m2});
      }else if(D.uniq>=2&&D.uniq<=10){
        const lv=Array.from(new Set(D.cat.filter(v=>v!==null))),ix=new Map(lv.map((l,i)=>[l,i])),t=lv.map(()=>[0,0]);let N=0;
        for(let r=0;r<n;r++){const v=D.cat[r];if(v===null)continue;t[ix.get(v)][ind[r]?0:1]++;N++;}
        if(N<20||sum(t.map(r=>r[0]))===0||sum(t.map(r=>r[1]))===0)continue;
        const ch=edaChi(t);res.push({c,d,kind:'cat',p:ch.p,eff:Math.sqrt(ch.x2/N)});
      }
    }
  }
  const q=edaBH(res.map(r=>r.p));res.forEach((r,i)=>{r.q=q[i];});
  return res.filter(r=>r.q<.01&&((r.kind==='num'&&r.eff>=.3)||(r.kind==='cat'&&r.eff>=.2))).sort((a,b)=>a.p-b.p).slice(0,8);
}
function edaRedundant(){
  const nc=numCols().filter(i=>DS.cols[i].uniq>1).slice(0,30),out=[];
  for(let a=0;a<nc.length;a++)for(let b=a+1;b<nc.length;b++){
    let [x,y]=pairVals(nc[a],nc[b]);if(x.length<10)continue;
    if(x.length>5000){const st=x.length/5000;x=Array.from({length:5000},(_,k)=>x[Math.floor(k*st)]);y=Array.from({length:5000},(_,k)=>y[Math.floor(k*st)]);}
    const r=pearson(x,y);if(isFinite(r)&&Math.abs(r)>=.95)out.push({a:nc[a],b:nc[b],r});
  }
  return out.sort((p,q)=>Math.abs(q.r)-Math.abs(p.r));
}

/* ---- issue finder: every issue has a plain reason and, where possible, a one-click fix ---- */
function edaIssues(M){
  const I=[],nm=i=>esc(DS.cols[i].name),reg=fn=>{const id=++EDA_FN;EDA_FIX.set(id,fn);return id;};
  const add=(grp,sev,title,why,fixes,txt)=>I.push({grp,sev,title,why,fixes:fixes||[],txt:txt||title});
  const fx=(label,fn)=>({label,fn});
  const N=DS.n,W=DS.cols.length;
  if(N<30)add('Sample size','med',`Only ${N} rows`,'With so few rows, tests have little power and normality checks are unreliable. Treat patterns as hints, not conclusions.',[]);
  if(M.dup>0)add('Rows',M.dup/N>.05?'high':'med',`${M.dup} duplicate row${M.dup>1?'s':''} (${edaPct(M.dup/N)})`,'Exact copies count twice in every test. Remove them unless repeated rows are real (for example identical purchases).',[fx('Remove duplicates',()=>edaPrep('dup',{}))]);
  if(M.sparse+M.empty>0)add('Rows',M.empty>0?'high':'med',`${M.sparse+M.empty} row${M.sparse+M.empty>1?'s are':' is'} mostly empty`,`${M.empty?M.empty+' completely empty. ':''}Rows with more than half their cells empty add noise and shrink every analysis.`,[fx('Remove rows over 50% empty',()=>edaPrep('dropsparse',{p:'50'}))]);
  M.P.forEach(p=>{
    const c=DS.cols[p.i],i=p.i,name=nm(i);
    if(p.present===0){add('Missing data','high',`${name} is completely empty`,'Nothing can be computed from it.',[fx('Delete column',()=>edaPrep('delcol',{c:i}))]);return;}
    if(c.uniq<=1)add('Column types and codes','med',`${name} never changes`,`Every filled cell is the same${p.type==='num'?` (${fmt(p.min,4)})`:` (“${esc(p.top[0])}”)`}. It cannot explain anything.`,[fx('Delete column',()=>edaPrep('delcol',{c:i}))]);
    if(p.miss>=.2){
      const fixes=[];
      if(p.type==='num')fixes.push(fx('Fill with median',()=>edaPrep('fill',{c:i,m:'median',v:''})));else fixes.push(fx('Fill with most common',()=>edaPrep('fill',{c:i,m:'mode',v:''})));
      fixes.push(fx('Delete column',()=>edaPrep('delcol',{c:i})));
      add('Missing data','high',`${name} is ${edaPct(p.miss)} empty`,'Tests skip empty cells, so a big gap shrinks your sample and can bias results. Fill the gaps (only if the reason for missing is harmless) or drop the column.',fixes);
    }else if(p.miss>=.05&&p.type==='num'){
      add('Missing data','low',`${name} is ${edaPct(p.miss)} empty`,'Moderate gaps. Check the missing-data pattern below before filling.',[fx('Fill with median',()=>edaPrep('fill',{c:i,m:'median',v:''}))]);
    }
    if(p.type==='num'){
      if(p.stray&&p.stray.size){const ex=Array.from(p.stray.entries()).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([s,k])=>`“${esc(s)}”${k>1?' ×'+k:''}`).join(', ');
        add('Column types and codes','med',`${name} has text among the numbers`,`${sum(Array.from(p.stray.values()))} cell${sum(Array.from(p.stray.values()))>1?'s':''} such as ${ex} cannot be read as numbers and are ignored as empty. Check the source for typos or units.`,[]);}
      p.sent.forEach(s=>add('Column types and codes','med',`${name}: ${s.c} cells equal ${s.v}`,`${s.v} is far from the rest of the values. It may be a code for “no answer”. If so it distorts the mean and every test.`,[fx(`Treat ${s.v} as missing`,()=>edaPrep('sentinel',{c:i,v:String(s.v)}))]));
      if(p.integer&&c.uniq>=2&&c.uniq<=6&&p.n>=30)add('Column types and codes','low',`${name} has only ${c.uniq} different numbers`,'It may be a code for groups (1 = yes, 2 = no) or a rating scale. If it is a code, treat it as a category.',[fx('Treat as category',()=>{DS.cols[i].type='cat';applyType(DS.cols[i],DS.delim);return `Column ${DS.cols[i].name} is now treated as a category.`;})]);
      if(p.out&&p.out.n>0){
        const o=p.out;
        add('Outliers and shape',o.ext>0?'med':'low',`${name}: ${o.n} outlier${o.n>1?'s':''} (${o.low} low, ${o.high} high)`,`Outside ${fmt(o.lo,4)} to ${fmt(o.hi,4)} by the 1.5 × IQR rule${o.ext?`; ${o.ext} are extreme (beyond 3 × IQR)`:''}. Real values or entry errors? Look at them below before changing anything.`,
          [fx('Cap at the limits',()=>edaPrep('outlier',{c:i,rule:'iqr',act:'cap'})),fx('Add 0/1 flag column',()=>edaPrep('outlier',{c:i,rule:'iqr',act:'flag'}))]);
      }
      if(p.shape&&p.n>=20&&Math.abs(p.shape.G1)>=1&&p.min>=0){
        const t=p.min>0?'log':'sqrt';
        add('Outliers and shape','low',`${name} is ${p.shape.G1>0?'right':'left'}-skewed (skewness ${fmt(p.shape.G1,2)})`,p.shape.G1>0?`Long tail to the right. Means are pulled up. A ${t==='log'?'log':'square-root'} transform often makes it more symmetric, or use rank-based tests.`:'Long tail to the left. Use medians or rank-based tests, or reflect and transform.',
          p.shape.G1>0?[fx(`Add ${t} column`,()=>edaPrep('xform',{c:i,t}))]:[]);
      }
    }else{
      if(p.numLike>=.5&&p.numLike<1&&c.uniq>5){
        const ex=p.badNums.slice(0,4).map(([s,k])=>`“${esc(s)}”${k>1?' ×'+k:''}`).join(', ');
        add('Column types and codes','med',`${name} looks numeric but has text`,`${edaPct(p.numLike)} of the values are numbers; the rest (${ex}) are not. Clean them up and it becomes a numeric column.`,[fx('Make numeric (empty the text)',()=>edaPrep('tonum',{c:i}))]);}
      if(p.date)add('Column types and codes','info',`${name} looks like dates`,`${edaPct(p.date.frac)} of the values read as dates${p.date.order==='ambiguous'?' (day/month order cannot be told apart; day first is assumed)':p.date.order==='mixed'?' (the day/month order is mixed, so check it)':''}. Pull out the year, month and weekday to use them in analysis.`,[fx('Extract year, month, day…',()=>edaPrep('datepart',{c:i,o:p.date.order==='mdy'?'mdy':'dmy'}))]);
      if(edaIsId(c))add('Column types and codes','info',`${name} looks like an ID or free text`,'Every row has its own value, so it cannot define groups. It is left out of group comparisons and association checks.',[fx('Delete column',()=>edaPrep('delcol',{c:i}))]);
      if(p.variants&&p.variants.length)add('Categories','med',`${name}: spelling variants of the same value`,p.variants.slice(0,3).map(g=>g.map(([l,k])=>`“${esc(l)}” (${k})`).join(' / ')).join('; ')+'. They are counted as different groups.',[fx('Merge variants',()=>edaPrep('normcat',{c:i}))]);
      if(p.typos&&p.typos.length)add('Categories','med',`${name}: possible typos`,p.typos.slice(0,4).map(t=>`“${esc(t.rare)}” (${t.count}) looks like “${esc(t.common)}” (${t.commonCount})`).join('; ')+'.',[fx('Correct the typos',()=>{
        let k=0;p.typos.forEach(t=>{edaPrep('recodeval',{c:i,f:t.rare,t:t.common});k+=t.count;});return `Corrected ${p.typos.length} possible typo${p.typos.length>1?'s':''} in ${DS.cols[i].name} (${k} cell${k>1?'s':''}).`;})]);
      if(p.topShare>=.9&&c.uniq>=2&&p.present>=20)add('Categories','low',`${name} is dominated by “${p.top[0]}” (${edaPct(p.topShare)})`,'Very unbalanced. Comparisons with the small groups have little power.',[]);
      else if(c.uniq>50&&!edaIsId(c))add('Categories','low',`${name} has ${c.uniq} different values`,'Too many levels to use as groups. Combine rare ones or leave it out.',[]);
    }
  });
  M.red.slice(0,6).forEach(q=>add('Redundancy','low',`${nm(q.a)} and ${nm(q.b)} are almost the same (r = ${fmt(q.r,3)})`,'They carry nearly the same information. In regression this causes unstable coefficients; one of them can usually go.',[fx(`Delete ${DS.cols[q.b].name}`,()=>edaPrep('delcol',{c:q.b}))]));
  if(M.missCells>0&&M.coMiss.length)M.coMiss.slice(0,3).forEach(q=>add('Missing data','info',`${nm(q.a)} and ${nm(q.b)} are empty on the same rows`,`${q.both} rows are missing both. The gaps likely come from one cause, such as a skipped section.`,[]));
  M.missDep.slice(0,4).forEach(r=>add('Missing data','med',`Gaps in ${nm(r.c)} are not random`,r.kind==='num'?`Rows where ${nm(r.c)} is empty have a different ${nm(r.d)} (mean ${fmt(r.m1,3)} against ${fmt(r.m2,3)}, adjusted p ${fmtP(r.q)}). Filling with a plain average would hide this.`:`Whether ${nm(r.c)} is empty depends on ${nm(r.d)} (adjusted p ${fmtP(r.q)}). Filling with a plain average would hide this.`,[]));
  const order={high:0,med:1,low:2,info:3};I.forEach((x,k)=>{x.k=k;});
  I.sort((a,b)=>order[a.sev]-order[b.sev]||a.k-b.k);
  return I;
}

/* ================= EDA: the six stages ================= */
const EDA_STAGES=[['overview','Overview'],['quality','Quality'],['dist','Distributions'],['rel','Relationships'],['target','Target'],['find','Findings'],['drift','Drift']];
const edaPlain=s=>String(s).replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
const edaTy=p=>p.type==='num'?'<span class="ty">#</span>':'<span class="ty">Aa</span>';
const edaVec=i=>({type:DS.cols[i].type,v:DS.cols[i].type==='num'?DS.cols[i].num:DS.cols[i].cat});
const edaPill=(t,sev)=>`<span class="pill${sev==='high'||sev==='med'?' warn':''}">${esc(t)}</span>`;
const edaBtn=(label,attrs,cls)=>`<button class="btn${cls?' '+cls:''}" type="button" ${attrs}>${label}</button>`;
function edaSpark(p,w,h){
  w=w||90;h=h||22;
  if(p.type==='num'){
    if(!(p.max>p.min)||!p.vals)return '';
    const a=p.vals,k=Math.min(18,Math.max(6,Math.ceil(Math.log2(a.length))+1)),c=new Array(k).fill(0),bw=(p.max-p.min)/k;
    a.forEach(v=>{let b=Math.floor((v-p.min)/bw);if(b>=k)b=k-1;c[b]++;});
    const mx=Math.max(...c),bd=w/k;
    return `<svg class="spk" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${c.map((v,i)=>{const bh=Math.max(1,v/mx*(h-2));return `<rect x="${(i*bd+.5).toFixed(1)}" y="${(h-bh).toFixed(1)}" width="${(bd-1).toFixed(1)}" height="${bh.toFixed(1)}"/>`;}).join('')}</svg>`;
  }
  if(!p.arr)return '';
  const top=p.arr.slice(0,4),tot=p.present;let x=0;
  return `<svg class="spk" width="${w}" height="12" viewBox="0 0 ${w} 12" aria-hidden="true"><rect class="bg" x="0" y="1" width="${w}" height="10" rx="2"/>${top.map((t,i)=>{const bw=t[1]/tot*w,r=`<rect x="${x.toFixed(1)}" y="1" width="${Math.max(1,bw-1).toFixed(1)}" height="10" opacity="${(.9-i*.2).toFixed(2)}"/>`;x+=bw;return r;}).join('')}</svg>`;
}
const edaShapeText=p=>{
  if(!p.shape||p.n<8)return '';const g=p.shape.G1,k=p.shape.G2;
  let t=Math.abs(g)<.5?'Roughly symmetric':(g>0?'Right':'Left')+'-skewed'+(Math.abs(g)>=1?' (strongly)':'');
  if(k>3)t+=', heavy tails';if(p.shape.bc>.555&&Math.abs(g)<1&&p.n>=30)t+=', maybe two humps';
  return t+'.';
};
function edaSW(p){if(p.sw!==undefined)return p.sw;p.sw=null;if(p.type==='num'&&p.n>=3&&p.n<=5000&&p.sd>0){try{p.sw=swilk(p.vals);}catch(e){p.sw=null;}}return p.sw;}

/* ---------- 1 Overview ---------- */
function edaVOverview(){
  const M=EDA_M,P=M.P,N=DS.n,W=DS.cols.length,sev={high:0,med:0,low:0,info:0};
  M.issues.forEach(x=>{sev[x.sev]++;});
  const nn=P.filter(p=>p.type==='num').length,kp=[['Rows',N],['Columns',W],['Numeric',nn],['Category',W-nn],['Empty cells',edaPct(N*W?M.missCells/(N*W):0)],['Complete rows',`${M.complete} (${edaPct(N?M.complete/N:0)})`],['Duplicate rows',M.dup]];
  const bad=sev.high+sev.med;
  const L=(typeof sbLang!=='undefined'?sbLang:'en');
  let verdict;
  if(L==='mm'){
    const parts=[];
    if(sev.high)parts.push(sbT(L,'edaAttn',{n:sev.high}));
    if(sev.med)parts.push(sbT(L,'edaCheck',{n:sev.med}));
    verdict=bad?`<b>${parts.join('၊ ')}။</b> ${sev.low+sev.info?sbT(L,'edaNotes',{n:sev.low+sev.info}):''} ${sbT(L,'edaNeedFix')}`
      :`${sbT(L,'edaGood')} ${sev.low+sev.info?sbT(L,'edaSmallNotes',{n:sev.low+sev.info}):''} ${sbT(L,'edaGoDist')}`;
  }else{
    verdict=bad?`<b>${sev.high?`${sev.high} thing${sev.high>1?'s need':' needs'} attention`:''}${sev.high&&sev.med?' and ':''}${sev.med?`${sev.med} worth checking`:''}.</b> ${sev.low+sev.info?`${sev.low+sev.info} more notes.`:''} Fix them in step 2 before you test anything.`:`<b>No serious problems found.</b> ${sev.low+sev.info?`${sev.low+sev.info} small note${sev.low+sev.info>1?'s':''} in step 2.`:''} You can go on to the distributions.`;
  }
  let order=P.map((_,i)=>i);const so=EDA_ST.sort;
  if(so==='miss')order.sort((a,b)=>P[b].miss-P[a].miss);else if(so==='flags')order.sort((a,b)=>P[b].flags.length-P[a].flags.length);else if(so==='name')order.sort((a,b)=>P[a].name.localeCompare(P[b].name));
  const rows=order.map(i=>{
    const p=P[i],num=p.type==='num'&&p.present>0;
    return [`<b>${esc(p.name)}</b>`,edaTy(p),{h:p.miss?`${p.missing} <small>(${edaPct(p.miss)})</small>`:'<span class="muted">0</span>',c:p.miss>=.2?'s':''},p.uniq,
      num?fmt(p.mean,4):(p.top?esc(p.top[0].length>16?p.top[0].slice(0,15)+'…':p.top[0]):'—'),num?fmt(p.median,4):'—',num?fmt(p.sd,3):(p.top?edaPct(p.topShare):'—'),
      num?`${fmt(p.min,4)} to ${fmt(p.max,4)}`:'—',{h:p.present?edaSpark(p):''},{h:p.flags.length?'<div class="eda-flags">'+p.flags.map(f=>edaPill(f.t,f.sev)).join(' ')+'</div>':'<div class="eda-flags"><span class="muted">ok</span></div>'}];
  });
  return `<div class="card"><div class="kpis">${kp.map(k=>`<div class="kpi"><span>${k[0]}</span><b>${k[1]}</b></div>`).join('')}</div>
    <p class="eda-verdict ${bad?'bad':''}${L==='mm'?' mm':''}">${verdict}</p><div class="eda-fixes" style="margin-top:10px">${edaBtn(`Go to Quality${bad?` (${bad})`:''}`,'data-eda-stage="quality"','primary')}${edaBtn('Skip to Distributions','data-eda-stage="dist"')}</div></div>
   <div class="card"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:end"><div><h3>Every column at a glance</h3><p class="muted" style="margin-top:4px"># = numeric, Aa = category. The shape column shows the histogram (numbers) or the largest groups (categories).</p></div>
    <label class="fld" style="min-width:170px"><span class="lbl">Sort by</span><select id="eda-sort">${[['file','File order'],['miss','Most empty first'],['flags','Most flags first'],['name','Name']].map(([v,l])=>`<option value="${v}"${EDA_ST.sort===v?' selected':''}>${l}</option>`).join('')}</select></label></div>
    <div style="margin-top:10px">${tbl(['Column','Type','Empty','Distinct','Mean / top','Median','SD / share','Range','Shape','Flags'],rows)}</div></div>`;
}

/* ---------- 2 Quality ---------- */
function edaMissSVG(w){
  const cols=DS.cols.map((c,i)=>i).filter(i=>DS.cols[i].missing>0).sort((a,b)=>DS.cols[b].missing-DS.cols[a].missing).slice(0,30);
  if(!cols.length)return '';
  const N=DS.n,bands=Math.min(48,N),bh=7,labH=92,m={l:8,r:8,t:6},cw=Math.max(8,Math.min(40,(w-m.l-m.r)/cols.length)),h=m.t+bands*bh+labH;let s='';
  cols.forEach((ci,k)=>{
    const x=m.l+k*cw,ind=EDA_M.miss[ci];
    for(let b=0;b<bands;b++){
      const r0=Math.floor(b*N/bands),r1=Math.floor((b+1)*N/bands);let c=0;for(let r=r0;r<r1;r++)if(ind[r])c++;
      const f=c/Math.max(1,r1-r0),y=m.t+b*bh;
      s+=f>0?`<rect x="${x.toFixed(1)}" y="${y}" width="${(cw-1.5).toFixed(1)}" height="${bh-1}" fill="var(--signal)" opacity="${(.3+.7*f).toFixed(2)}"/>`:`<rect x="${x.toFixed(1)}" y="${y}" width="${(cw-1.5).toFixed(1)}" height="${bh-1}" fill="var(--grid)"/>`;
    }
    const nm=DS.cols[ci].name,t=nm.length>14?nm.slice(0,13)+'…':nm;
    s+=`<text transform="translate(${(x+cw/2).toFixed(1)} ${m.t+bands*bh+8}) rotate(55)" text-anchor="start">${esc(t)}</text>`;
  });
  return svgWrap(w,h,s,'Missing-value map');
}
function edaOutRows(i){
  const p=EDA_M.P[i],o=p.out,c=DS.cols[i],rows=[];
  c.num.forEach((v,r)=>{if(v!==null&&(v<o.lo||v>o.hi))rows.push({r,v,d:v<o.lo?o.lo-v:v-o.hi});});
  rows.sort((a,b)=>b.d-a.d);return rows;
}
function edaVQuality(){
  const M=EDA_M,I=M.issues,sev={high:0,med:0,low:0,info:0};I.forEach(x=>{sev[x.sev]++;});
  const groups=['Rows','Missing data','Column types and codes','Categories','Outliers and shape','Redundancy','Sample size'];
  const sevT={high:'Needs attention',med:'Check',low:'Note',info:'Info'};
  let h=`<div class="card"><h3>Data quality</h3><p class="muted" style="margin-top:4px">${I.length?`${sev.high} need attention, ${sev.med} to check, ${sev.low+sev.info} notes. Each fix changes the working copy and can be undone.`:'Nothing suspicious found in the rows, columns, gaps, categories or outliers.'}</p></div>`;
  groups.forEach(g=>{
    const items=I.filter(x=>x.grp===g);if(!items.length)return;
    h+=`<div class="card"><h3>${g} <span class="pill">${items.length}</span></h3><div class="advis">${items.map(x=>{
      const btns=x.fixes.map(f=>{const id=++EDA_FN;EDA_FIX.set(id,f.fn);return edaBtn(esc(f.label),`data-eda-fix="${id}"`);}).join('');
      return `<div class="it ${x.sev==='high'?'fix':''}"><b><span class="pill sv-${x.sev}">${sevT[x.sev]}</span> ${x.title}</b><span class="why">${x.why}</span>${btns?`<div class="eda-fixes">${btns}</div>`:''}</div>`;}).join('')}</div></div>`;
  });
  const mc=DS.cols.map((c,i)=>i).filter(i=>DS.cols[i].missing>0).sort((a,b)=>DS.cols[b].missing-DS.cols[a].missing);
  if(mc.length){
    h+=`<div class="card"><h3>Where the gaps are</h3><p class="muted" style="margin-top:4px">${M.complete} of ${DS.n} rows are complete. Each column below has some empty cells; the map shows where, with rows in file order from top to bottom (orange = empty). Vertical stripes mean a column is empty in blocks; matching stripes in two columns mean they go missing together.</p>
     <div style="margin-top:10px">${chart(w=>edaMissSVG(w))}</div>
     <div style="margin-top:10px">${tbl(['Column','Empty cells','Share'],mc.slice(0,20).map(i=>[esc(DS.cols[i].name),DS.cols[i].missing,{h:`<span class="rbar-wrap"><span class="rbar" style="width:${Math.max(2,M.P[i].miss*100)}px"></span>${edaPct(M.P[i].miss)}</span>`}]))}</div></div>`;
  }
  const oc=M.P.filter(p=>p.out&&p.out.n>0).map(p=>p.i);
  if(oc.length){
    let sel=EDA_ST.outCol;if(sel===null||!oc.includes(sel))sel=oc[0];
    const rows=edaOutRows(sel).slice(0,15),o=M.P[sel].out,c=DS.cols[sel],others=DS.cols.map((_,i)=>i).filter(i=>i!==sel).slice(0,3);
    h+=`<div class="card"><h3>Outlier explorer</h3><p class="muted" style="margin-top:4px">Pick a column to see its most extreme rows. Limits are ${fmt(o.lo,4)} to ${fmt(o.hi,4)} (1.5 × IQR). Check whether they are real before changing them.</p>
     <label class="fld" style="margin-top:10px;max-width:320px"><span class="lbl">Column</span><select id="eda-outcol">${oc.map(i=>`<option value="${i}"${i===sel?' selected':''}>${esc(DS.cols[i].name)} (${M.P[i].out.n})</option>`).join('')}</select></label>
     <div style="margin-top:10px">${chart(w=>boxSVG([{name:c.name,values:M.P[sel].vals}],w))}</div>
     <div style="margin-top:6px">${tbl(['Row','Value','Beyond limit by',...others.map(i=>esc(DS.cols[i].name))],rows.map(q=>[q.r+1,fmt(q.v,5),fmt(q.d,4),...others.map(i=>esc(DS.body[q.r][i]))]))}</div>
     ${M.P[sel].out.n>15?`<p class="muted" style="margin-top:6px">Showing the 15 most extreme of ${M.P[sel].out.n}.</p>`:''}
     <div class="eda-fixes" style="margin-top:10px">${[['cap','Cap at the limits'],['flag','Add 0/1 flag column'],['remove','Remove these rows']].map(([a,l])=>{const id=++EDA_FN;EDA_FIX.set(id,()=>edaPrep('outlier',{c:sel,rule:'iqr',act:a}));return edaBtn(l,`data-eda-fix="${id}"`);}).join('')}</div></div>`;
  }
  return h;
}

/* ---------- 3 Distributions ---------- */
function edaVDist(){
  const M=EDA_M,P=M.P,f=EDA_ST.filter;
  let list=P.filter(p=>p.present>0);
  if(f==='num')list=list.filter(p=>p.type==='num');else if(f==='cat')list=list.filter(p=>p.type==='cat');else if(f==='flag')list=list.filter(p=>p.flags.some(x=>x.sev!=='info'));
  const gcols=DS.cols.map((c,i)=>(c.type==='cat'&&c.uniq>=2&&c.uniq<=6)?i:-1).filter(i=>i>=0);
  let grp=EDA_ST.grp;if(grp!==null&&!gcols.includes(grp))grp=null;
  const shown=list.slice(0,EDA_ST.shown);
  const cards=shown.map(p=>{
    const pills=p.flags.filter(x=>x.sev!=='info').map(x=>edaPill(x.t,x.sev)).join(' ');
    if(p.type==='num'){
      const sw=edaSW(p);let ch;
      if(grp!==null){const m=byGroup(p.i,grp),gs=Array.from(m.entries()).filter(([,a])=>a.length>=1).sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true})).map(([k,a])=>({name:k,values:a}));ch=gs.length?chart(w=>boxSVG(gs,w)):'<p class="muted">No rows have both values.</p>';}
      else ch=chart(w=>histSVG(p.vals,w,{h:150,curve:false}));
      return `<div class="card eda-col"><div class="eda-h"><b>${esc(p.name)}</b>${pills}</div><div class="eda-stats">n ${p.n} · mean ${fmt(p.mean,3)} · median ${fmt(p.median,3)} · sd ${fmt(p.sd,3)}${isFinite(p.skew)?' · skew '+fmt(p.skew,2):''}</div>${ch}
        <p class="muted">${edaShapeText(p)}${sw?` Shapiro–Wilk p ${fmtP(sw.p)}${sw.p<.05?' (not normal).':' (no evidence against normal).'}`:''}</p></div>`;
    }
    const items=p.arr.slice(0,8);
    return `<div class="card eda-col"><div class="eda-h"><b>${esc(p.name)}</b>${pills}</div><div class="eda-stats">${p.uniq} level${p.uniq>1?'s':''} · most common “${esc(p.top[0])}” ${edaPct(p.topShare)}</div>${chart(w=>barsSVG(items,w))}${p.uniq>8?`<p class="muted">Showing the 8 most common of ${p.uniq}.</p>`:''}</div>`;
  }).join('');
  const opt=(v,l)=>`<option value="${v}"${f===v?' selected':''}>${l}</option>`;
  return `<div class="card"><h3>Distributions</h3><p class="muted" style="margin-top:4px">The shape of every column. Check for skew, humps, gaps and cut-offs before choosing a test.</p>
   <div class="fields" style="margin-top:12px"><label class="fld"><span class="lbl">Show</span><select id="eda-filter">${opt('all','All columns')}${opt('num','Numeric only')}${opt('cat','Category only')}${opt('flag','Columns with flags')}</select></label>
   <label class="fld"><span class="lbl">Split numeric columns by</span><select id="eda-grp"><option value="">Nothing (histograms)</option>${gcols.map(i=>`<option value="${i}"${i===grp?' selected':''}>${esc(DS.cols[i].name)}</option>`).join('')}</select></label></div></div>
   <div class="eda-grid">${cards||'<div class="card"><p class="muted">No columns match.</p></div>'}</div>
   ${list.length>shown.length?`<div style="margin-top:12px;text-align:center">${edaBtn(`Show more (${list.length-shown.length} left)`,'data-eda-act="more"')}</div>`:''}`;
}

/* ---------- 4 Relationships ---------- */
function edaRelCols(max){
  const num=numCols().filter(i=>DS.cols[i].uniq>1&&DS.cols[i].num.filter(v=>v!==null).length>=5);
  const cat=DS.cols.map((c,i)=>(c.type==='cat'&&c.uniq>=2&&c.uniq<=30&&!edaIsId(c)&&DS.n-c.missing>=5)?i:-1).filter(i=>i>=0);
  return num.concat(cat).slice(0,max);
}
function edaRelCompute(){
  const max=EDA_ST.maxc;if(EDA_M.rel&&EDA_M.rel.max===max)return EDA_M.rel;
  const cols=edaRelCols(max),total=edaRelCols(9999).length,list=[],res=new Map();
  for(let a=0;a<cols.length;a++)for(let b=a+1;b<cols.length;b++){
    const r=edaPair(edaVec(cols[a]),edaVec(cols[b]),5000);if(!r)continue;
    r.i=cols[a];r.j=cols[b];list.push(r);res.set(cols[a]+'|'+cols[b],r);res.set(cols[b]+'|'+cols[a],r);
  }
  const q=edaBH(list.map(r=>r.p));list.forEach((r,k)=>{r.q=q[k];});
  return EDA_M.rel={max,cols,total,list,res};
}
const edaKindT={nn:'two numbers',nc:'number by group',cc:'two categories'};
function edaMeasure(r){return r.kind==='nn'?`ρ = ${fmt(r.value,3)}`:(r.kind==='nc'?`η = ${fmt(r.value,3)}`:`V = ${fmt(r.value,3)}`);}
function edaNote(r){
  const n=[];if(r.kind==='nn'){if(r.nl)n.push('curved pattern');else if(r.note==='outliers')n.push('a few points drive the line');else if(r.note==='curved')n.push('steady but not straight');}
  if(r.sampled)n.push(`${r.n} of ${r.nAll} rows`);if(r.kind==='cc'&&r.minE<5)n.push('small expected counts');
  return n.join('; ');
}
const edaBar=(s,w)=>`<span class="rbar-wrap"><span class="rbar" style="width:${Math.max(2,Math.round(s*(w||80)))}px"></span>${fmt(s,2)}</span>`;
function edaPairRows(list,withPair){
  return list.map(r=>[{h:`<span class="clk" data-pair="${r.i},${r.j}" tabindex="0" role="button">${esc(colName(r.i))} × ${esc(colName(r.j))}</span>`},edaKindT[r.kind],{h:edaBar(r.strength)},edaMeasure(r),r.n,{h:fmtP(r.p),c:r.q<.05?'s':''},{h:fmtP(r.q),c:r.q<.05?'s':''},esc(edaNote(r))]);
}
function edaDetail(i,j){
  const A=DS.cols[i],B=DS.cols[j],r=EDA_M.rel&&EDA_M.rel.res.get(i+'|'+j)||edaPair(edaVec(i),edaVec(j),5000);
  if(!r)return '<p class="muted">Not enough complete rows for this pair.</p>';
  let h=`<h3>${esc(A.name)} × ${esc(B.name)}</h3><p class="muted" style="margin-top:4px">${edaKindT[r.kind]}. ${r.n} complete rows${r.sampled?` (a regular sample of ${r.nAll})`:''}.</p>`;
  if(r.kind==='nn'){
    const [x,y]=pairVals(i,j),fit=regress(x,y);
    h+=`<div class="kpis" style="margin-top:10px"><div class="kpi"><span>Spearman ρ</span><b>${fmt(r.rho,3)}</b></div><div class="kpi"><span>Pearson r</span><b>${fmt(r.r,3)}</b></div><div class="kpi"><span>p (rank test)</span><b>${fmtP(r.p)}</b></div>${r.etaBin?`<div class="kpi"><span>Binned η</span><b>${fmt(r.etaBin,3)}</b></div>`:''}</div>
     <div style="margin-top:10px">${chart(w=>scatterSVG({x,y,xl:A.name,yl:B.name,line:{b0:fit.b0,b1:fit.b1}},w))}</div>`;
    const L=(typeof sbLang!=='undefined'?sbLang:'en'),read=[];
    if(r.nl)read.push(sbT(L,'detailCurved',{a:esc(A.name),b:esc(B.name)}));
    else if(r.note==='outliers')read.push(sbT(L,'detailOutliers'));
    else if(r.note==='curved')read.push(sbT(L,'detailSteady'));
    else if(Math.abs(r.rho)<.1)read.push(sbT(L,'detailNone'));
    else read.push(L==='mm'
      ?sbT(L,'detailStrength',{label:sbStrengthMM(Math.abs(r.rho)),dir:r.rho>0?'အပေါင်း':'အနုတ်'})
      :sbT(L,'detailStrength',{label:edaLabel(Math.abs(r.rho)),dir:r.rho>0?'positive':'negative'}));
    const n=x.length,k=Math.max(3,Math.min(6,Math.floor(n/10)));
    if(n>=30){const idx=x.map((v,q)=>q).sort((a,b)=>x[a]-x[b]),rows=[];
      for(let b=0;b<k;b++){const sl=idx.slice(Math.floor(b*n/k),Math.floor((b+1)*n/k));if(sl.length)rows.push([`${fmt(x[sl[0]],4)} to ${fmt(x[sl[sl.length-1]],4)}`,sl.length,fmt(mean(sl.map(q=>y[q])),4)]);}
      h+=`<div style="margin-top:8px">${tbl([`${esc(A.name)} range`,'n',`Mean of ${esc(B.name)}`],rows)}</div>`;}
    h+=`<p class="note${L==='mm'?' mm':''}">${read.join(' ')}</p>`;
  }else if(r.kind==='nc'){
    const ni=A.type==='num'?i:j,ci=A.type==='num'?j:i,m=byGroup(ni,ci),gs=Array.from(m.entries()).filter(([,a])=>a.length>=1).map(([k,a])=>({name:k,values:a,d:describe(a)})).sort((a,b)=>b.d.median-a.d.median).slice(0,12);
    h+=`<div class="kpis" style="margin-top:10px"><div class="kpi"><span>η (adjusted)</span><b>${fmt(r.value,3)}</b></div><div class="kpi"><span>Kruskal–Wallis H</span><b>${fmt(r.H,3)}</b></div><div class="kpi"><span>p</span><b>${fmtP(r.p)}</b></div><div class="kpi"><span>Groups</span><b>${r.levels}</b></div></div>
     <div style="margin-top:10px">${chart(w=>boxSVG(gs.map(g=>({name:g.name,values:g.values})),w))}</div>
     <div style="margin-top:6px">${tbl([esc(DS.cols[ci].name),'n','Mean','Median','SD'],gs.map(g=>[esc(g.name),g.d.n,fmt(g.d.mean,4),fmt(g.d.median,4),fmt(g.d.sd,3)]))}</div>
     <p class="note${(typeof sbLang!=='undefined'&&sbLang==='mm')?' mm':''}">${(typeof sbLang!=='undefined'&&sbLang==='mm')       ?sbT('mm','detailNc',{label:sbStrengthMM(r.value),g:esc(DS.cols[ci].name),y:esc(DS.cols[ni].name),diff:r.p<.05?'ကွာခြားတယ်':'ရှင်းရှင်းလင်းလင်း မကွာဘူး'})       :sbT('en','detailNc',{label:edaLabel(r.value),g:esc(DS.cols[ci].name),y:esc(DS.cols[ni].name),diff:r.p<.05?'differ':'do not clearly differ'})}</p>`;
  }else{
    const c=contingency(i,j),cr=edaCramer(c.t);
    if(cr){
      const tb=`<div class="tw"><table class="tbl heat"><thead><tr><th>${esc(A.name)} \\ ${esc(B.name)}</th>${c.cb.map(l=>`<th>${esc(l)}</th>`).join('')}</tr></thead><tbody>${c.ra.map((l,a)=>`<tr><td>${esc(l)}</td>${c.cb.map((_,b)=>{const z=cr.z[a][b];return `<td class="${z>=0?'pos':'neg'}" style="--a:${Math.round(Math.min(.75,Math.abs(z)/4)*100)}%">${c.t[a][b]}<br><small>${z>=0?'+':'−'}${Math.abs(z).toFixed(1)}</small></td>`;}).join('')}</tr>`).join('')}</tbody></table></div>`;
      h+=`<div class="kpis" style="margin-top:10px"><div class="kpi"><span>Cramér's V (corrected)</span><b>${fmt(cr.Vc,3)}</b></div><div class="kpi"><span>χ²</span><b>${fmt(cr.x2,3)}</b></div><div class="kpi"><span>p</span><b>${fmtP(cr.p)}</b></div></div>
       <div style="margin-top:10px">${tb}</div><p class="note${(typeof sbLang!=='undefined'&&sbLang==='mm')?' mm':''}">${sbT((typeof sbLang!=='undefined'?sbLang:'en'),'detailCc')}${cr.minE<5?sbT((typeof sbLang!=='undefined'?sbLang:'en'),'detailCcSmall'):''}</p>`;
    }
  }
  const act=[];
  if(r.kind==='nn')act.push(edaBtn('Fit a line (Regression)',`data-eda-go="reg|r|lin|${i}|${j}"`));
  if(r.kind==='nc'){const ni=A.type==='num'?i:j,ci=A.type==='num'?j:i;act.push(edaBtn('Compare groups (Tests)',`data-eda-go="tests|t|auto|${ni}|${ci}"`));}
  if(r.kind==='cc')act.push(edaBtn('Chi-square test (Tests)',`data-eda-go="tests|t|cs|${i}|${j}"`));
  return h+`<div class="eda-fixes" style="margin-top:10px">${act.join('')}</div>`;
}
function edaVRel(){
  const R=edaRelCompute();
  if(R.cols.length<2)return `<div class="card"><h3>Relationships</h3><p class="muted" style="margin-top:4px">Needs at least two usable columns (numbers, or categories with 2 to 30 levels that are not IDs).</p></div>`;
  const cols=R.cols,sorted=R.list.slice().sort((a,b)=>b.strength-a.strength);
  const hdr=cols.map(i=>`<th title="${esc(colName(i))}">${DS.cols[i].type==='num'?'# ':'Aa '}${esc(colName(i).length>10?colName(i).slice(0,9)+'…':colName(i))}</th>`).join('');
  const body=cols.map(a=>`<tr><td title="${esc(colName(a))}">${DS.cols[a].type==='num'?'# ':'Aa '}${esc(colName(a).length>14?colName(a).slice(0,13)+'…':colName(a))}</td>${cols.map(b=>{
    if(a===b)return '<td style="background:var(--surface2)">—</td>';
    const r=R.res.get(a+'|'+b);if(!r)return '<td class="na">·</td>';
    return `<td class="pos cl" data-pair="${a},${b}" style="--a:${Math.round(Math.min(.8,r.strength)*100)}%" title="${esc(colName(a))} × ${esc(colName(b))}: ${edaMeasure(r)}, p ${fmtP(r.p)}">${r.strength.toFixed(2)}</td>`;}).join('')}</tr>`).join('');
  const maxOpts=[8,12,18,24,30].map(v=>`<option value="${v}"${EDA_ST.maxc===v?' selected':''}>${v} columns</option>`).join('');
  const top=sorted.filter(r=>r.strength>=.1).slice(0,25);
  const red=sorted.filter(r=>r.strength>=.9);
  const sel=EDA_ST.pair;
  return `<div class="card"><h3>How strongly is everything related?</h3><p class="muted" style="margin-top:4px">One 0 to 1 strength for every pair, whatever the column types: numbers use Spearman ρ (or a curved-pattern check), number by group uses η, two categories use Cramér's V. Tap a cell or a pair for details. p-values use rank-based tests; q corrects for the ${R.list.length} pairs tested (Benjamini–Hochberg).</p>
   <div class="fields" style="margin-top:12px"><label class="fld"><span class="lbl">Columns to include</span><select id="eda-maxc">${maxOpts}</select></label></div>
   ${R.total>cols.length?`<p class="muted" style="margin-top:6px">Using the first ${cols.length} of ${R.total} usable columns (numbers first). Raise the number above to include more.</p>`:''}
   <div class="tw" style="margin-top:10px"><table class="tbl heat"><thead><tr><th></th>${hdr}</tr></thead><tbody>${body}</tbody></table></div>
   <p class="muted" style="margin-top:6px">Darker = stronger. 0.1 weak, 0.3 moderate, 0.5 strong, 0.7 very strong.</p></div>
   ${red.length?`<div class="card"><h3>Near-duplicates</h3><p class="muted" style="margin-top:4px">Strength 0.9 or more: ${red.slice(0,6).map(r=>`${esc(colName(r.i))} × ${esc(colName(r.j))}`).join(', ')}. One may be a copy or a function of the other.</p></div>`:''}
   <div class="card"><h3>Strongest pairs</h3><div style="margin-top:8px">${top.length?tbl(['Pair','Type','Strength','Measure','n','p','q','Note'],edaPairRows(top)):'<p class="muted">No pair reaches strength 0.1: the columns look unrelated.</p>'}</div></div>
   <div class="card" id="eda-detail">${sel?edaDetail(sel[0],sel[1]):'<p class="muted">Tap a pair to see its chart, numbers and a plain reading.</p>'}</div>`;
}

/* ---------- 5 Target ---------- */
function edaTargets(){return DS.cols.map((c,i)=>i).filter(i=>{const c=DS.cols[i];if(c.type==='num')return c.uniq>1&&numVals(i).length>=5;return c.uniq>=2&&c.uniq<=30&&!edaIsId(c)&&DS.n-c.missing>=5;});}
function edaTarget(){const t=edaTargets();if(!t.length)return null;if(EDA_ST.target!==null&&t.includes(EDA_ST.target))return EDA_ST.target;return t[t.length-1];}
function edaPattern(r,t){
  const f=r.i===t?r.j:r.i,F=DS.cols[f],T=DS.cols[t];
  if(r.kind==='nn')return r.nl?'curved pattern':(r.rho>0?`${esc(F.name)} up, ${esc(T.name)} up`:`${esc(F.name)} up, ${esc(T.name)} down`);
  if(r.kind==='nc'){
    const ni=F.type==='num'?f:t,ci=F.type==='num'?t:f,m=byGroup(ni,ci),gs=Array.from(m.entries()).filter(([,a])=>a.length>=2).map(([k,a])=>[k,mean(a)]).sort((a,b)=>b[1]-a[1]);
    if(gs.length<2)return '';return `${esc(DS.cols[ci].name)}: highest “${esc(gs[0][0])}” (${fmt(gs[0][1],3)}), lowest “${esc(gs[gs.length-1][0])}” (${fmt(gs[gs.length-1][1],3)})`;
  }
  return 'see details';
}
function edaTgtCompute(t){
  const key=t+'|'+EDA_ST.maxc;if(EDA_M.tgt&&EDA_M.tgt.key===key)return EDA_M.tgt;
  const feats=edaTargets().filter(i=>i!==t),list=[],tv=edaVec(t);
  feats.forEach(f=>{const r=edaPair(edaVec(f),tv,5000);if(r){r.i=f;r.j=t;list.push(r);}});
  const q=edaBH(list.map(r=>r.p));list.forEach((r,k)=>{r.q=q[k];});list.sort((a,b)=>b.strength-a.strength);
  return EDA_M.tgt={key,t,list};
}
function edaVTarget(){
  const cand=edaTargets();
  if(cand.length<2)return `<div class="card"><h3>Target</h3><p class="muted" style="margin-top:4px">Needs a target column and at least one other usable column.</p></div>`;
  const t=edaTarget(),T=DS.cols[t],P=EDA_M.P[t],R=edaTgtCompute(t);
  let sum1;
  if(T.type==='num'){sum1=`<div class="kpis"><div class="kpi"><span>Mean</span><b>${fmt(P.mean,4)}</b></div><div class="kpi"><span>Median</span><b>${fmt(P.median,4)}</b></div><div class="kpi"><span>SD</span><b>${fmt(P.sd,3)}</b></div><div class="kpi"><span>Skewness</span><b>${P.shape?fmt(P.shape.G1,2):'—'}</b></div></div><div style="margin-top:10px">${chart(w=>histSVG(P.vals,w,{h:170,curve:false}))}</div><p class="muted">${edaShapeText(P)}</p>`;}
  else{const items=P.arr.slice(0,10),imb=P.arr.length>=2?P.arr[0][1]/P.arr[P.arr.length-1][1]:1;sum1=`<div class="kpis"><div class="kpi"><span>Classes</span><b>${P.uniq}</b></div><div class="kpi"><span>Largest</span><b>${edaPct(P.topShare)}</b></div><div class="kpi"><span>Largest / smallest</span><b>${fmt(imb,3)}×</b></div></div><div style="margin-top:10px">${chart(w=>barsSVG(items,w))}</div>${P.topShare>=.8?'<p class="note">Very unbalanced classes: accuracy alone will mislead. Look at the smaller class specifically.</p>':''}`;}
  const top=R.list.filter(r=>r.strength>=.05).slice(0,20);
  const rows=top.map(r=>{const f=r.i;return [{h:`<span class="clk" data-tpair="${f}" tabindex="0" role="button">${esc(colName(f))}</span>`},DS.cols[f].type==='num'?'number':'category',{h:edaBar(r.strength)},edaMeasure(r),{h:fmtP(r.p),c:r.q<.05?'s':''},{h:fmtP(r.q),c:r.q<.05?'s':''},{h:esc(edaPattern(r,t))+(r.strength>=.95?' <span class="pill warn">almost a copy?</span>':'')}];});
  const sel=EDA_ST.tpair!==null&&EDA_ST.tpair!==undefined?EDA_ST.tpair:null;
  const numTop=R.list.filter(r=>DS.cols[r.i].type==='num'&&r.q<.05&&r.strength>=.1).slice(0,4).map(r=>r.i);
  const act=[];
  if(T.type==='num'&&numTop.length)act.push(edaBtn('Regression on the top numeric drivers',`data-eda-go="reg|r|multi|y:${t}|p:${numTop.join(',')}"`));
  else if(T.type==='cat'&&T.uniq===2&&numTop.length){const lv=levelsOf(t);act.push(edaBtn('Logistic regression on the top numeric drivers',`data-eda-go="reg|r|logit|y:${t}|ok:${esc(lv[1])}|p:${numTop.join(',')}"`));}
  return `<div class="card"><h3>What explains one column?</h3><p class="muted" style="margin-top:4px">Pick the column you care about (the outcome). Every other column is ranked by how strongly it goes with it.</p>
   <label class="fld" style="margin-top:12px;max-width:340px"><span class="lbl">Target column</span><select id="eda-target">${cand.map(i=>`<option value="${i}"${i===t?' selected':''}>${esc(colName(i))}</option>`).join('')}</select></label></div>
   <div class="card"><h3>${esc(T.name)}</h3><div style="margin-top:8px">${sum1}</div></div>
   <div class="card"><h3>Drivers of ${esc(T.name)}</h3><p class="muted" style="margin-top:4px">Strength 0 to 1 (same measure as in Relationships). A strong link is not proof of cause, and a column nearly identical to the target is often derived from it.</p>
   <div style="margin-top:8px">${rows.length?tbl(['Column','Kind','Strength','Measure','p','q','Pattern'],rows):'<p class="muted">No column reaches strength 0.05.</p>'}</div>
   ${act.length?`<div class="eda-fixes" style="margin-top:10px">${act.join('')}</div>`:''}</div>
   <div class="card" id="eda-tdetail">${sel!==null&&cand.includes(sel)&&sel!==t?edaDetail(sel,t):'<p class="muted">Tap a column name to see its chart and a plain reading.</p>'}</div>`;
}

