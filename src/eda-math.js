/* ================= EDA MATH (pure functions: arrays in, numbers out) ================= */
function edaShape(a){
  const n=a.length;if(n<4)return null;
  const m=mean(a);let m2=0,m3=0,m4=0;
  for(const x of a){const d=x-m,d2=d*d;m2+=d2;m3+=d2*d;m4+=d2*d2;}
  m2/=n;m3/=n;m4/=n;if(!(m2>0))return null;
  const g1=m3/Math.pow(m2,1.5),g2=m4/(m2*m2)-3;
  const G1=g1*Math.sqrt(n*(n-1))/(n-2),G2=((n-1)/((n-2)*(n-3)))*((n+1)*g2+6);
  const bc=(G1*G1+1)/(G2+3*Math.pow(n-1,2)/((n-2)*(n-3)));
  return {g1,g2,G1,G2,bc};
}
function edaOut(a){
  const s=[...a].sort((x,y)=>x-y),q1=quantile(s,.25),q3=quantile(s,.75),iqr=q3-q1;
  const lo=q1-1.5*iqr,hi=q3+1.5*iqr,lo3=q1-3*iqr,hi3=q3+3*iqr;
  let low=0,high=0,ext=0;
  for(const x of a){if(x<lo)low++;else if(x>hi)high++;if(x<lo3||x>hi3)ext++;}
  const med=quantile(s,.5),dev=s.map(x=>Math.abs(x-med)).sort((x,y)=>x-y),mad=quantile(dev,.5);
  let madOut=0;if(mad>0)for(const x of a)if(Math.abs(.6745*(x-med)/mad)>3.5)madOut++;
  return {q1,q3,iqr,lo,hi,low,high,n:low+high,ext,med,mad,madOut};
}
const EDA_SENT=[-1,-9,-99,-999,-9999,-99999,9,99,999,9999,99999,999999,9999999];
function edaSentinels(a){
  const n=a.length;if(n<20)return [];
  const cnt=new Map();a.forEach(x=>cnt.set(x,(cnt.get(x)||0)+1));const out=[];
  for(const v of EDA_SENT){
    const c=cnt.get(v)||0;if(c<Math.max(3,Math.ceil(n*.01))||c>n*.5)continue;
    const rest=a.filter(x=>x!==v);if(rest.length<10)continue;
    const s=[...rest].sort((x,y)=>x-y),q1=quantile(s,.25),q3=quantile(s,.75),iqr=q3-q1;
    const ok=v>0?v>q3+1.5*iqr:(v<q1-1.5*iqr||(v===-1&&s[0]>=0));
    if(ok)out.push({v,c});
  }
  return out;
}
const edaKey=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\s_\-.]+/g,' ').replace(/[^\p{L}\p{N} ]/gu,'').trim();
function edaVariants(counts){
  const g=new Map();
  counts.forEach((c,l)=>{const k=edaKey(l);if(!g.has(k))g.set(k,[]);g.get(k).push([l,c]);});
  return Array.from(g.values()).filter(a=>a.length>1).map(a=>a.sort((x,y)=>y[1]-x[1]));
}
function edaLev1(a,b){
  if(a===b)return null;
  const la=a.length,lb=b.length;if(Math.abs(la-lb)>1)return null;
  let i=0;while(i<la&&i<lb&&a[i]===b[i])i++;
  let da,db;
  if(la===lb){
    if(a.slice(i+1)===b.slice(i+1)){da=a[i];db=b[i];}
    else if(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2)){da=a[i]+a[i+1];db=b[i]+b[i+1];}
    else return null;
  }
  else if(la>lb){if(a.slice(i+1)!==b.slice(i))return null;da=a[i];db='';}
  else{if(b.slice(i+1)!==a.slice(i))return null;da='';db=b[i];}
  if(/\d/.test(da)||/\d/.test(db))return null;
  return true;
}
function edaTypos(counts){
  const L=Array.from(counts.entries());if(L.length>300||L.length<2)return [];
  const total=sum(L.map(x=>x[1])),out=[];
  for(const [a,ca] of L){
    if(a.length<4||ca>Math.max(3,Math.floor(total*.02)))continue;
    let best=null;
    for(const [b,cb] of L){if(cb<ca*3||edaKey(a)===edaKey(b))continue;if(edaLev1(a.toLowerCase(),b.toLowerCase())&&(!best||cb>best[1]))best=[b,cb];}
    if(best)out.push({rare:a,count:ca,common:best[0],commonCount:best[1]});
  }
  return out;
}
function edaDates(strs,fix){
  const n=strs.length;if(n<5)return null;
  let ymd=0,dm=0,f12=false,s12=false;
  for(const raw of strs){
    const s=(fix?fix(String(raw)):String(raw)).trim();
    let m=s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T].*)?$/);
    if(m){if(+m[2]>=1&&+m[2]<=12&&+m[3]>=1&&+m[3]<=31)ymd++;continue;}
    m=s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?:[ T].*)?$/);
    if(m){const a=+m[1],b=+m[2];if(a<1||a>31||b<1||b>31)continue;dm++;if(a>12)f12=true;if(b>12)s12=true;}
  }
  const hit=ymd+dm;if(hit/n<.8)return null;
  const order=ymd>dm?'ymd':(f12&&!s12?'dmy':(s12&&!f12?'mdy':(f12&&s12?'mixed':'ambiguous')));
  return {frac:hit/n,order};
}
function edaSpearman(x,y){
  const n=x.length;if(n<4)return null;
  const r=pearson(ranks(x),ranks(y));if(!isFinite(r))return null;
  if(Math.abs(r)>=1)return {r,p:0,n};
  const t=r*Math.sqrt((n-2)/(1-r*r));
  return {r,p:Math.min(1,2*tSf(Math.abs(t),n-2)),n};
}
function edaKruskal(groups){
  const k=groups.length,all=[];
  groups.forEach((g,i)=>g.forEach(v=>all.push([v,i])));
  const N=all.length;if(k<2||N<=k)return null;
  const rk=ranks(all.map(a=>a[0])),sums=new Array(k).fill(0);
  all.forEach((a,j)=>{sums[a[1]]+=rk[j];});
  let H=12/(N*(N+1))*sum(sums.map((s,i)=>s*s/groups[i].length))-3*(N+1);
  const cnt=new Map();all.forEach(a=>cnt.set(a[0],(cnt.get(a[0])||0)+1));
  let T=0;cnt.forEach(t=>{T+=t*t*t-t;});
  const corr=1-T/(N*N*N-N);if(!(corr>0))return null;
  H/=corr;return {H,df:k-1,p:chi2Sf(H,k-1),N};
}
function edaEta(groups){
  const k=groups.length,N=sum(groups.map(g=>g.length));if(k<2||N<=k)return null;
  const gm=sum(groups.map(g=>sum(g)))/N;let ssb=0,sst=0;
  groups.forEach(g=>{const m=mean(g);ssb+=g.length*(m-gm)*(m-gm);g.forEach(v=>{sst+=(v-gm)*(v-gm);});});
  if(!(sst>0))return {eta2:0,adj:0,k,N};
  const eta2=ssb/sst;return {eta2,adj:Math.max(0,1-(1-eta2)*(N-1)/(N-k)),k,N};
}
function edaChi(t){
  const R=t.length,C=t[0].length,rs=t.map(r=>sum(r)),cs=t[0].map((_,j)=>sum(t.map(r=>r[j]))),N=sum(rs);
  let x2=0,minE=Infinity;const z=t.map(r=>r.map(()=>0));
  for(let i=0;i<R;i++)for(let j=0;j<C;j++){
    const e=rs[i]*cs[j]/N;if(e>0){x2+=(t[i][j]-e)*(t[i][j]-e)/e;
      const v=e*(1-rs[i]/N)*(1-cs[j]/N);z[i][j]=v>0?(t[i][j]-e)/Math.sqrt(v):0;}
    minE=Math.min(minE,e);
  }
  const df=(R-1)*(C-1);
  return {x2,df,N,minE,z,p:df>0?chi2Sf(x2,df):1};
}
function edaCramer(t){
  const R=t.length,C=t[0].length,c=edaChi(t),n=c.N;if(n<2||R<2||C<2)return null;
  const phi2=c.x2/n,phi2c=Math.max(0,phi2-(R-1)*(C-1)/(n-1)),rc=R-(R-1)*(R-1)/(n-1),cc=C-(C-1)*(C-1)/(n-1);
  const den=Math.min(rc-1,cc-1);
  return {V:Math.sqrt(phi2/Math.min(R-1,C-1)),Vc:den>0?Math.min(1,Math.sqrt(phi2c/den)):0,x2:c.x2,df:c.df,p:c.p,n,minE:c.minE,z:c.z};
}
/* equal-frequency bins of x (by average rank), then eta of y within bins: catches curved patterns */
function edaBinned(x,y,kmax){
  const n=x.length;if(n<30)return null;
  const k=Math.max(3,Math.min(kmax||6,Math.floor(n/10))),rk=ranks(x),gr=[];
  for(let i=0;i<k;i++)gr.push([]);
  for(let i=0;i<n;i++){const b=Math.min(k-1,Math.floor((rk[i]-.5)/n*k));gr[b].push(y[i]);}
  const g=gr.filter(a=>a.length>=2);if(g.length<3)return null;
  const e=edaEta(g),kw=edaKruskal(g);if(!e||!kw)return null;
  return {adj:e.adj,eta2:e.eta2,p:kw.p,k:g.length,groups:g};
}
function edaBH(ps){
  const m=ps.length,idx=ps.map((p,i)=>[p,i]).sort((a,b)=>a[0]-b[0]),q=new Array(m);let prev=1;
  for(let r=m-1;r>=0;r--){const v=Math.min(prev,idx[r][0]*m/(r+1));q[idx[r][1]]=v;prev=v;}
  return q;
}
const edaLabel=s=>s<.1?'negligible':s<.3?'weak':s<.5?'moderate':s<.7?'strong':'very strong';
/* association strength (0 to 1) between two columns of any kind.
   a/b: {type:'num',v:[numbers]} or {type:'cat',v:[strings]} with equal length, null = missing */
function edaPair(a,b,cap){
  const n0=a.v.length;let rows=[];
  for(let i=0;i<n0;i++)if(a.v[i]!==null&&b.v[i]!==null)rows.push(i);
  const nAll=rows.length;
  if(cap&&rows.length>cap){const st=rows.length/cap,pick=[];for(let i=0;i<cap;i++)pick.push(rows[Math.floor(i*st)]);rows=pick;}
  const n=rows.length;if(n<5)return null;
  const A=rows.map(i=>a.v[i]),B=rows.map(i=>b.v[i]),sampled=n<nAll;
  if(a.type==='num'&&b.type==='num'){
    const sp=edaSpearman(A,B);if(!sp)return null;
    const pr=pearson(A,B);if(!isFinite(pr))return null;
    const b1=edaBinned(A,B,6),b2=edaBinned(B,A,6);
    const bin=(b1&&b2)?(b1.adj>=b2.adj?b1:b2):(b1||b2);
    const eb=bin?Math.sqrt(bin.adj):0,rho=Math.abs(sp.r);
    const nl=!!bin&&eb>rho+.2&&bin.p<.01;
    let p=sp.p;if(nl)p=Math.min(1,2*Math.min(sp.p,bin.p));
    const strength=nl?eb:rho;
    return {kind:'nn',n,nAll,sampled,strength,label:'ρ',value:sp.r,r:pr,rho:sp.r,pRho:sp.p,p,nl,etaBin:eb,pBin:bin?bin.p:null,
      note:(Math.abs(pr)-rho>.2)?'outliers':((rho-Math.abs(pr)>.2)?'curved':null)};
  }
  if(a.type!==b.type){
    const num=a.type==='num'?A:B,cat=a.type==='num'?B:A,m=new Map();
    for(let i=0;i<n;i++){if(!m.has(cat[i]))m.set(cat[i],[]);m.get(cat[i]).push(num[i]);}
    const lv=Array.from(m.entries()).filter(([,g])=>g.length>=2);
    if(lv.length<2||lv.length>30)return null;
    const gs=lv.map(x=>x[1]),e=edaEta(gs),kw=edaKruskal(gs);if(!e||!kw)return null;
    return {kind:'nc',n,nAll,sampled,strength:Math.sqrt(e.adj),label:'η',value:Math.sqrt(e.adj),eta2:e.eta2,H:kw.H,df:kw.df,p:kw.p,levels:lv.length};
  }
  const la=Array.from(new Set(A)),lb=Array.from(new Set(B));
  if(la.length<2||lb.length<2||la.length>30||lb.length>30)return null;
  const ia=new Map(la.map((l,i)=>[l,i])),ib=new Map(lb.map((l,i)=>[l,i])),t=la.map(()=>lb.map(()=>0));
  for(let i=0;i<n;i++)t[ia.get(A[i])][ib.get(B[i])]++;
  const cr=edaCramer(t);if(!cr)return null;
  return {kind:'cc',n,nAll,sampled,strength:cr.Vc,label:'V',value:cr.Vc,V:cr.V,x2:cr.x2,df:cr.df,p:cr.p,minE:cr.minE};
}
/* rows that are missing together, and whether missingness of column c relates to the other columns */
function edaMissPairs(M,minMiss){
  const out=[],k=M.length;
  for(let a=0;a<k;a++){
    let ca=0;for(const x of M[a])if(x)ca++;if(ca<minMiss)continue;
    for(let b=a+1;b<k;b++){
      let cb=0,both=0;const A=M[a],B=M[b];
      for(let i=0;i<A.length;i++){if(B[i])cb++;if(A[i]&&B[i])both++;}
      if(cb<minMiss)continue;
      const uni=ca+cb-both,j=uni?both/uni:0;if(j>=.9)out.push({a,b,jac:j,both});
    }
  }
  return out;
}

/* two-sample Kolmogorov-Smirnov (drift check) */
function edaKs2(a,b){
  const n1=a.length,n2=b.length;if(n1<2||n2<2)return null;
  const s1=a.slice().sort((x,y)=>x-y),s2=b.slice().sort((x,y)=>x-y);
  let i=0,j=0,d=0;
  while(i<n1||j<n2){const v=Math.min(i<n1?s1[i]:Infinity,j<n2?s2[j]:Infinity);
    while(i<n1&&s1[i]<=v)i++;while(j<n2&&s2[j]<=v)j++;
    const df=Math.abs(i/n1-j/n2);if(df>d)d=df;}
  if(d===0)return {d:0,p:1};
  const en=Math.sqrt((n1*n2)/(n1+n2)),lam=(en+0.12+0.11/en)*d;let sum=0;
  for(let k=1;k<=100;k++){const term=2*((k%2===1?1:-1)*Math.exp(-2*k*k*lam*lam));sum+=term;if(Math.abs(term)<1e-10)break;}
  return {d,p:Math.min(1,Math.max(0,sum))};
}
if(typeof module!=='undefined'&&module.exports){module.exports={edaShape,edaOut,edaSpearman,edaKruskal,edaEta,edaChi,edaCramer,edaBH,edaKs2};}

/* ================= PHASE 3 PURE HELPERS (worker ops, sampling, verdict text) =================
   These run identically on the main thread and inside the inline Web Worker:
   the worker source is assembled from these exact functions (see sbWorkerSource),
   so worker and fallback results cannot drift apart. */
const SB_LARGE_ROWS=50000;
function sbSampleIndices(n,cap){
  if(n<=cap)return Array.from({length:n},(_,i)=>i);
  /* Seeded random sample (not every k-th row: a regular step aliases with
     repeating patterns such as alternating groups). Same seed every time,
     so the same file always samples the same rows. */
  let seed=20270102;
  const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  const idx=Array.from({length:n},(_,i)=>i);
  for(let i=0;i<cap;i++){const j=i+Math.floor(rnd()*(n-i));const t=idx[i];idx[i]=idx[j];idx[j]=t;}
  return idx.slice(0,cap).sort((a,b)=>a-b);
}
/* cols: [{i, v:[number|null]}] -> [{a,b,r,p,n}] complete-pair Pearson/Spearman */
function sbCorrMatrix(cols,method){
  const pairs=[];
  for(let a=0;a<cols.length;a++)for(let b=a+1;b<cols.length;b++){
    const A=cols[a].v,B=cols[b].v,x=[],y=[];
    for(let r=0;r<A.length;r++)if(A[r]!==null&&B[r]!==null){x.push(A[r]);y.push(B[r]);}
    if(x.length<4)continue;
    const xx=method==='spearman'?ranks(x):x,yy=method==='spearman'?ranks(y):y;
    const r=pearson(xx,yy);if(!isFinite(r))continue;
    const df=x.length-2,p=Math.abs(r)>=1?0:betainc(df/(df+r*r*df/(1-r*r)),df/2,.5);
    pairs.push({a:cols[a].i,b:cols[b].i,r,p,n:x.length});
  }
  return pairs;
}
/* Percentile bootstrap CI. Same seeded algorithm the CI tab always used
   (mean: seed 7, median: seed 11), so results are unchanged. */
function sbBootstrap(a,o){
  const n=a.length,B=o.B,al=o.alpha,R=rng(o.seed),bm=[];
  for(let b=0;b<B;b++){
    if(o.stat==='median'){const r=[];for(let i=0;i<n;i++)r.push(a[Math.floor(R()*n)]);r.sort((p,q)=>p-q);bm.push(quantile(r,.5));}
    else{let s=0;for(let i=0;i<n;i++)s+=a[Math.floor(R()*n)];bm.push(s/n);}
  }
  bm.sort((p,q)=>p-q);
  return {lo:quantile(bm,al/2),hi:quantile(bm,1-al/2),B};
}
/* pairs: [{name,a:[numbers],b:[numbers]}] -> [{name,d,p}] two-sample KS */
function sbKsDrift(pairs){
  return pairs.map(q=>{const ks=edaKs2(q.a,q.b);return {name:q.name,d:ks?ks.d:null,p:ks?ks.p:null};});
}
/* Assemble the inline worker program from the very functions above.
   parts: {name: sourceString} for every dependency. */
function sbWorkerSource(parts){
  const decl=n=>/^(function|const|let|var)\b/.test(parts[n].trim())?parts[n]:'const '+n+'='+parts[n]+';';
  return ['"use strict";',
    decl('lgamma'),decl('betacf'),decl('betainc'),decl('sum'),decl('mean'),
    decl('quantile'),decl('ranks'),decl('pearson'),decl('rng'),decl('parseCSV'),
    decl('edaKs2'),decl('sbCorrMatrix'),decl('sbBootstrap'),decl('sbKsDrift'),
    'self.onmessage=function(e){var m=e.data;try{var out;',
    'if(m.op==="parse")out=parseCSV(m.payload.text);',
    'else if(m.op==="corr")out=sbCorrMatrix(m.payload.cols,m.payload.method);',
    'else if(m.op==="bootstrap")out=sbBootstrap(m.payload.a,m.payload.o);',
    'else if(m.op==="ks")out=sbKsDrift(m.payload.pairs);',
    'else throw new Error("unknown op "+m.op);',
    'self.postMessage({id:m.id,ok:true,out:out});',
    '}catch(err){self.postMessage({id:m.id,ok:false,error:String(err&&err.message||err)});}};'
  ].join('\n');
}
/* ---- bilingual verdict strings. Statistical terms stay in English;
   {name} placeholders are filled by sbT. Burmese is written as plain
   spoken explanation, not word-for-word translation. ---- */
const SB_STR={
  keyFindings:{en:'Key findings',mm:'အဓိက တွေ့ရှိချက်တွေ'},
  copyFindings:{en:'Copy findings',mm:'တွေ့ရှိချက်တွေ ကူးယူမယ်'},
  saveReport:{en:'Save report (HTML)',mm:'report သိမ်းမယ် (HTML)'},
  askAi:{en:'Ask AI to review',mm:'AI ကို စစ်ခိုင်းမယ်'},
  rowsColsMiss:{en:'{n} rows, {nc} numeric and {cc} category columns, with {m} missing value{s} ({pct}% of cells).',
    mm:'ဒေတာ {n} ကြောင်း ရှိတယ်။ numeric column {nc} ခုနဲ့ category column {cc} ခု ပါတယ်။ missing value {m} ခု ({pct}% of cells) ရှိတယ်။'},
  rowsColsNoMiss:{en:'{n} rows, {nc} numeric and {cc} category columns and no missing values.',
    mm:'ဒေတာ {n} ကြောင်း ရှိတယ်။ numeric column {nc} ခုနဲ့ category column {cc} ခု ပါတယ်။ missing value မရှိဘူး။'},
  strongest:{en:'Strongest numeric relationship: <b>{a}</b> and <b>{b}</b> (r = {r}, p {p}).',
    mm:'numeric column နှစ်ခုထဲမှာ ဆက်စပ်မှု အပြင်းဆုံးက <b>{a}</b> နဲ့ <b>{b}</b> ပါ (r = {r}, p {p})။'},
  groupClear:{en:'Clearest group difference: <b>{y}</b> by <b>{g}</b> ({test}, p {p}, {eff}).',
    mm:'အုပ်စုအလိုက် ကွာခြားမှု အထင်ရှားဆုံးက <b>{y}</b> ကို <b>{g}</b> နဲ့ ခွဲကြည့်တာပါ ({test}, p {p}, {eff})။'},
  groupClosest:{en:'Closest group difference: <b>{y}</b> by <b>{g}</b> ({test}, p {p}, {eff}).',
    mm:'အုပ်စုအလိုက် ကွာခြားမှုတွေထဲမှာ p အနည်းဆုံးက <b>{y}</b> ကို <b>{g}</b> နဲ့ ခွဲကြည့်တာပါ ({test}, p {p}, {eff})။ ဒါပေမဲ့ သေချာတယ်လို့ ပြောလို့ မရသေးဘူး။'},
  nonNormal:{en:'Possible departures from normality (Shapiro–Wilk p < 0.05): {names}. Consider rank-based tests for those columns.',
    mm:'normal distribution နဲ့ မကိုက်နိုင်တဲ့ column တွေ ရှိတယ် (Shapiro–Wilk p < 0.05): {names}။ ဒီ column တွေအတွက် rank-based test သုံးတာ ပိုသင့်တော်တယ်။'},
  multiComp:{en:'{k} group comparisons were run, so some “significant” results can appear by chance. The adjusted p-column corrects for this (Bonferroni).',
    mm:'group comparison {k} ခု လုပ်ထားတာမို့ “significant” လို့ ပေါ်လာတာတချို့က တိုက်ဆိုင်မှုကြောင့်လည်း ဖြစ်နိုင်တယ်။ Adj. p column က ဒါကို ပြင်ပေးထားတယ် (Bonferroni)။'},
  nextSteps:{en:'Next steps',mm:'နောက်ထပ် ဘာလုပ်မလဲ'},
  nextStepsBody:{en:'New here? Open <b>How to use</b> for a step-by-step guide and a “which test?” helper. Use <b>EDA</b> to check and understand your data step by step, <b>Explore</b> for detailed tables, <b>Hypothesis tests</b> to test a specific question, <b>Confidence intervals</b> for estimates with uncertainty, and <b>Regression</b> to model one column from another.',
    mm:'အခုမှ စသုံးတာလား? <b>How to use</b> မှာ အဆင့်ဆင့် လမ်းညွှန်နဲ့ “ဘယ် test သုံးရမလဲ” အကူအညီ ရှိတယ်။ ဒေတာကို အဆင့်ဆင့် စစ်ပြီး နားလည်ဖို့ <b>EDA</b>၊ ဇယားအသေးစိတ်အတွက် <b>Explore</b>၊ မေးခွန်းတစ်ခုကို တိတိကျကျ စမ်းဖို့ <b>Hypothesis tests</b>၊ မသေချာမှုနဲ့တကွ ခန့်မှန်းဖို့ <b>Confidence intervals</b>၊ column တစ်ခုကနေ နောက်တစ်ခုကို ခန့်မှန်းဖို့ <b>Regression</b> သုံးပါ။'},
  edaNeedFix:{en:'Fix them in step 2 before you test anything.',mm:'test မလုပ်ခင် step 2 မှာ အရင် ပြင်ပါ။'},
  edaGoDist:{en:'You can go on to the distributions.',mm:'distribution တွေကို ဆက်ကြည့်လို့ရပြီ။'},
  detailCurved:{en:'The pattern is curved: the average of {b} changes across {a} (or the reverse) more than a straight line or steady trend explains. A straight-line correlation understates it.',
    mm:'ပုံစံက ကွေးနေတယ်။ {a} ပြောင်းလာတာနဲ့အမျှ {b} ရဲ့ ပျမ်းမျှလည်း ပြောင်းတယ်၊ ဒါပေမဲ့ မျဉ်းဖြောင့်တစ်ခုတည်းနဲ့ ရှင်းပြလို့ မရဘူး။ correlation တစ်ခုတည်းကြည့်ရင် ဆက်စပ်မှုကို လျှော့တွက်မိနိုင်တယ်။'},
  detailOutliers:{en:'Pearson is much stronger than Spearman, so a few extreme points are probably creating the line. Look at the outliers.',
    mm:'Pearson က Spearman ထက် အများကြီး ပိုပြင်းနေတယ်။ တန်ဖိုးအစွန်းရောက် အနည်းငယ်က မျဉ်းကို ဆွဲထားတာ ဖြစ်နိုင်တယ်။ outlier တွေကို အရင် ကြည့်ပါ။'},
  detailSteady:{en:'Spearman is much stronger than Pearson: the two rise together steadily but not along a straight line. Try a log transform.',
    mm:'Spearman က Pearson ထက် အများကြီး ပိုပြင်းတယ်။ နှစ်ခုက အတူတူ တက်လာပေမဲ့ မျဉ်းဖြောင့်အတိုင်း မဟုတ်ဘူး။ log transform စမ်းကြည့်ပါ။'},
  detailNone:{en:'No clear relationship.',mm:'ဆက်စပ်မှု ရှင်းရှင်းလင်းလင်း မတွေ့ဘူး။'},
  detailNc:{en:'{label} link: the groups of {g} {diff} in {y}. The p-value comes from the rank-based Kruskal–Wallis test, so outliers do not distort it.',
    mm:'ဆက်စပ်မှုက {label}တယ်။ {g} အုပ်စုတွေကြားမှာ {y} {diff}။ p-value ကို rank-based Kruskal–Wallis test ကနေ ရထားတာမို့ outlier တွေကြောင့် လွဲမသွားဘူး။'},
  detailCc:{en:'Each cell shows the count and its standardized residual (small number). Teal = more than expected if the columns were unrelated, orange = fewer. Beyond ±2 is notable.',
    mm:'cell တစ်ခုချင်းစီမှာ အရေအတွက်နဲ့ standardized residual (ဂဏန်းအသေး) ပြထားတယ်။ အပြာစိမ်းရောင်က column နှစ်ခု မဆက်စပ်ဘူးဆိုရင် မျှော်လင့်ထားတာထက် ပိုများတာ၊ လိမ္မော်ရောင်က ပိုနည်းတာ။ ±2 ကျော်ရင် သတိထားသင့်တယ်။'},
  detailCcSmall:{en:' Some expected counts are below 5, so the p-value is approximate.',
    mm:' expected count တချို့က 5 အောက်နည်းနေလို့ p-value က ခန့်မှန်းခြေပဲ ဖြစ်တယ်။'},
  driftShifted:{en:'<b>{n} of {total} shared column{s} shifted</b> (p < 0.05) between {base} and {other} ({rows} rows).',
    mm:'<b>တူညီတဲ့ column {total} ခုထဲက {n} ခု ပြောင်းလဲသွားတယ်</b> (p < 0.05) — {base} နဲ့ {other} ({rows} ကြောင်း) ကို နှိုင်းယှဉ်ထားတာ။'},
  driftStable:{en:'No statistically significant shift across {total} shared columns against {other} ({rows} rows).',
    mm:'{other} ({rows} ကြောင်း) နဲ့ နှိုင်းယှဉ်ကြည့်တော့ တူညီတဲ့ column {total} ခုလုံးမှာ စာရင်းအင်းအရ သိသာတဲ့ ပြောင်းလဲမှု မတွေ့ဘူး။'},
  largeTitle:{en:'This file is large',mm:'ဖိုင်က ကြီးနေတယ်'},
  largeBody:{en:'{rows} rows. Analysis may be slow on a phone. Load a random sample of 50,000 rows from the whole file, or load all rows.',
    mm:'{rows} ကြောင်း ရှိတယ်။ ဖုန်းပေါ်မှာ ခွဲခြမ်းစိတ်ဖြာတာ နှေးနိုင်တယ်။ ဖိုင်ထဲက ကျပန်းရွေးထားတဲ့ row 50,000 sample ကို သုံးမလား၊ အကုန်လုံး တင်မလား ရွေးပါ။'},
  largeSample:{en:'Use 50,000-row sample',mm:'sample သုံးမယ် (50,000)'},
  largeAll:{en:'Load all rows',mm:'အကုန်လုံး တင်မယ်'},
  cancel:{en:'Cancel',mm:'မလုပ်တော့ဘူး'},
  resumeTitle:{en:'Resume last session?',mm:'အရင် session ကို ပြန်ဖွင့်မလား'},
  resumeBody:{en:'{name} · {rows} rows · saved {when} · {steps} cleaning step{s}. Stored only on this device.',
    mm:'{name} · {rows} ကြောင်း · {when} မှာ သိမ်းထားတာ · cleaning step {steps} ခု။ ဒီစက်ထဲမှာပဲ သိမ်းထားတာပါ။'},
  resumeBtn:{en:'Resume',mm:'ပြန်ဖွင့်မယ်'},
  discardBtn:{en:'Discard',mm:'ဖျက်လိုက်မယ်'},
  draftTooBig:{en:'This dataset is too large to auto-save on this device. Use “Save project” in the Data tab to keep it as a file.',
    mm:'ဒီဒေတာက ကြီးလွန်းလို့ ဒီစက်မှာ auto-save မလုပ်ထားဘူး။ Data tab က “Save project” နဲ့ ဖိုင်အဖြစ် သိမ်းထားပါ။'},
  detailStrength:{en:'{label} {dir} relationship.',mm:'{label}တဲ့ {dir} ဆက်စပ်မှု ရှိတယ်။'},
  edaAttn:{en:'{n} thing{s} need attention',mm:'သတိထားရမယ့် အချက် {n} ခု ရှိတယ်'},
  edaCheck:{en:'{n} worth checking',mm:'စစ်ကြည့်သင့်တာ {n} ခု ရှိတယ်'},
  edaNotes:{en:'{n} more notes.',mm:'မှတ်ချက်အသေး {n} ခုလည်း ရှိသေးတယ်။'},
  edaGood:{en:'<b>No serious problems found.</b>',mm:'<b>ပြဿနာအကြီးစား မတွေ့ဘူး။</b>'},
  edaSmallNotes:{en:'{n} small note{s} in step 2.',mm:'step 2 မှာ မှတ်ချက်အသေး {n} ခု ရှိတယ်။'},
  sampledLog:{en:'Large file: loaded a random sample of {cap} of {total} rows (seeded, so the same file samples the same rows) to keep analysis fast.',
    mm:'Large file: loaded a random sample of {cap} of {total} rows (seeded, so the same file samples the same rows) to keep analysis fast.'}
};
const SB_STRENGTH_MM={negligible:'မပြောပလောက်',weak:'အားနည်း',moderate:'အလယ်အလတ်အဆင့်ရှိ',strong:'ပြင်း',veryStrong:'အရမ်းပြင်း'};
function sbStrengthMM(s){return s<.1?SB_STRENGTH_MM.negligible:s<.3?SB_STRENGTH_MM.weak:s<.5?SB_STRENGTH_MM.moderate:s<.7?SB_STRENGTH_MM.strong:SB_STRENGTH_MM.veryStrong;}
function sbT(lang,key,params){
  const e=SB_STR[key];let s=e?(e[lang]||e.en):key;
  if(params)for(const k in params)s=s.split('{'+k+'}').join(String(params[k]));
  return s;
}
if(typeof module!=='undefined'&&module.exports){Object.assign(module.exports,{SB_LARGE_ROWS,sbSampleIndices,sbCorrMatrix,sbBootstrap,sbKsDrift,sbWorkerSource,SB_STR,sbT,sbStrengthMM});}
