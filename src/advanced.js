/* ================= ADVANCED MATH (multivariate, ANOVA, time series) ================= */
function jacobiEig(S){
  const n=S.length,A=S.map(r=>r.slice()),V=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?1:0));
  for(let sw=0;sw<100;sw++){
    let off=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)off+=A[i][j]*A[i][j];
    if(off<1e-24)break;
    for(let p=0;p<n-1;p++)for(let q=p+1;q<n;q++){
      const apq=A[p][q];if(Math.abs(apq)<1e-300)continue;
      const th=(A[q][q]-A[p][p])/(2*apq),t=(th>=0?1:-1)/(Math.abs(th)+Math.sqrt(th*th+1)),c=1/Math.sqrt(t*t+1),s=t*c;
      for(let k=0;k<n;k++){const a=A[k][p],b=A[k][q];A[k][p]=c*a-s*b;A[k][q]=s*a+c*b;}
      for(let k=0;k<n;k++){const a=A[p][k],b=A[q][k];A[p][k]=c*a-s*b;A[q][k]=s*a+c*b;}
      for(let k=0;k<n;k++){const a=V[k][p],b=V[k][q];V[k][p]=c*a-s*b;V[k][q]=s*a+c*b;}
    }
  }
  const idx=A.map((_,i)=>i).sort((a,b)=>A[b][b]-A[a][a]);
  return {values:idx.map(i=>A[i][i]),vectors:idx.map(i=>{const v=V.map(r=>r[i]);let m=0;v.forEach(x=>{if(Math.abs(x)>Math.abs(m))m=x;});return m<0?v.map(x=>-x):v;})};
}
/* cols: array of variables (each an array of n values). Returns eigen-decomposition of the correlation or covariance matrix. */
function pcaFit(cols,useCorr){
  const p=cols.length,n=cols[0].length,mu=cols.map(mean),sg=cols.map(sd);
  const Z=cols.map((c,j)=>c.map(v=>useCorr?(v-mu[j])/sg[j]:v-mu[j]));
  const S=Array.from({length:p},(_,a)=>Array.from({length:p},(_,b)=>{let s=0;for(let i=0;i<n;i++)s+=Z[a][i]*Z[b][i];return s/(n-1);}));
  const e=jacobiEig(S),tot=sum(e.values);
  const scores=e.vectors.map(vec=>Array.from({length:n},(_,i)=>{let s=0;for(let j=0;j<p;j++)s+=Z[j][i]*vec[j];return s;}));
  return {values:e.values,vectors:e.vectors,explained:e.values.map(v=>v/tot),scores,mu,sg,n,p,useCorr};
}
function kmeansOnce(X,k,rand,maxIter){
  const n=X.length,d=X[0].length,C=[X[Math.floor(rand()*n)].slice()],d2=new Array(n).fill(Infinity);
  while(C.length<k){
    const last=C[C.length-1];let tot=0;
    for(let i=0;i<n;i++){let s=0;for(let j=0;j<d;j++){const q=X[i][j]-last[j];s+=q*q;}if(s<d2[i])d2[i]=s;tot+=d2[i];}
    let r=rand()*tot,pick=n-1;for(let i=0;i<n;i++){r-=d2[i];if(r<=0){pick=i;break;}}
    C.push(X[pick].slice());
  }
  const lab=new Array(n).fill(-1);
  for(let it=0;it<maxIter;it++){
    let moved=0;
    for(let i=0;i<n;i++){let b=0,bd=Infinity;for(let c=0;c<k;c++){let s=0;for(let j=0;j<d;j++){const q=X[i][j]-C[c][j];s+=q*q;}if(s<bd){bd=s;b=c;}}if(lab[i]!==b){lab[i]=b;moved++;}}
    if(!moved)break;
    const S=C.map(()=>new Array(d).fill(0)),cnt=new Array(k).fill(0);
    for(let i=0;i<n;i++){cnt[lab[i]]++;for(let j=0;j<d;j++)S[lab[i]][j]+=X[i][j];}
    for(let c=0;c<k;c++){
      if(cnt[c]){for(let j=0;j<d;j++)C[c][j]=S[c][j]/cnt[c];}
      else{let fi=0,fd=-1;for(let i=0;i<n;i++){let s=0;for(let j=0;j<d;j++){const q=X[i][j]-C[lab[i]][j];s+=q*q;}if(s>fd){fd=s;fi=i;}}C[c]=X[fi].slice();}
    }
  }
  let w=0;for(let i=0;i<n;i++)for(let j=0;j<d;j++){const q=X[i][j]-C[lab[i]][j];w+=q*q;}
  return {lab,C,wcss:w};
}
function kmeans(X,k,seed,restarts){
  const rand=rng(seed||1);let best=null;
  for(let r=0;r<(restarts||20);r++){const f=kmeansOnce(X,k,rand,200);if(!best||f.wcss<best.wcss-1e-12)best=f;}
  const order=best.C.map((c,i)=>i).sort((a,b)=>best.C[a][0]-best.C[b][0]),map=new Array(k);order.forEach((o,i)=>{map[o]=i;});
  return {lab:best.lab.map(l=>map[l]),C:order.map(o=>best.C[o]),wcss:best.wcss};
}
function silhouette(X,lab,k){
  const n=X.length,d=X[0].length,groups=Array.from({length:k},()=>[]);lab.forEach((l,i)=>groups[l].push(i));let tot=0;const per=new Array(k).fill(0);
  for(let i=0;i<n;i++){
    const mdist=idx=>{let s=0,c=0;for(const j of idx){if(j===i)continue;let q=0;for(let t=0;t<d;t++){const z=X[i][t]-X[j][t];q+=z*z;}s+=Math.sqrt(q);c++;}return c?s/c:0;};
    const own=groups[lab[i]];if(own.length<2){continue;}
    const a=mdist(own);let b=Infinity;for(let c=0;c<k;c++){if(c===lab[i]||!groups[c].length)continue;b=Math.min(b,mdist(groups[c]));}
    const s=(b-a)/Math.max(a,b);tot+=s;per[lab[i]]+=s;
  }
  return {mean:tot/n,per:per.map((s,c)=>groups[c].length?s/groups[c].length:0)};
}
function cronbach(cols){
  const k=cols.length,n=cols[0].length,alphaOf=cs=>{const kk=cs.length,tot=Array.from({length:n},(_,i)=>sum(cs.map(c=>c[i])));return kk/(kk-1)*(1-sum(cs.map(vari))/vari(tot));};
  const tot=Array.from({length:n},(_,i)=>sum(cols.map(c=>c[i]))),items=cols.map((c,j)=>{
    const rest=tot.map((t,i)=>t-c[i]);
    return {mean:mean(c),sd:sd(c),rit:pearson(c,rest),alphaDel:k>2?alphaOf(cols.filter((_,q)=>q!==j)):NaN};
  });
  let rs=0,cnt=0;for(let a=0;a<k;a++)for(let b=a+1;b<k;b++){rs+=pearson(cols[a],cols[b]);cnt++;}
  const rbar=rs/cnt;
  return {alpha:alphaOf(cols),alphaStd:k*rbar/(1+(k-1)*rbar),rbar,k,n,items};
}
function acfVals(x,maxLag){
  const n=x.length,m=mean(x);let c0=0;for(const v of x)c0+=(v-m)*(v-m);const r=[];
  for(let k=1;k<=maxLag;k++){let s=0;for(let t=k;t<n;t++)s+=(x[t]-m)*(x[t-k]-m);r.push(s/c0);}
  return r;
}
function pacfVals(r,maxLag){
  const out=[],phiPrev=[];
  for(let k=1;k<=maxLag;k++){
    let num=r[k-1],den=1;
    for(let j=1;j<k;j++){num-=phiPrev[j-1]*r[k-j-1];den-=phiPrev[j-1]*r[j-1];}
    const pk=num/den,phi=[];
    for(let j=1;j<k;j++)phi.push(phiPrev[j-1]-pk*phiPrev[k-j-1]);
    phi.push(pk);phiPrev.length=0;phi.forEach(v=>phiPrev.push(v));out.push(pk);
  }
  return out;
}
function ljungBox(r,n,h){let q=0;for(let k=1;k<=h;k++)q+=r[k-1]*r[k-1]/(n-k);q*=n*(n+2);return {Q:q,p:chi2Sf(q,h)};}
function decompose(y,m,mult){
  const n=y.length,trend=new Array(n).fill(null),half=Math.floor(m/2);
  for(let t=0;t<n;t++){
    if(m%2===1){if(t-half<0||t+half>=n)continue;let s=0;for(let j=-half;j<=half;j++)s+=y[t+j];trend[t]=s/m;}
    else{if(t-half<0||t+half>=n)continue;let s=.5*y[t-half]+.5*y[t+half];for(let j=-half+1;j<=half-1;j++)s+=y[t+j];trend[t]=s/m;}
  }
  const acc=Array.from({length:m},()=>[]);
  for(let t=0;t<n;t++)if(trend[t]!==null)acc[t%m].push(mult?y[t]/trend[t]:y[t]-trend[t]);
  let fig=acc.map(a=>mean(a));const fm=mean(fig);fig=fig.map(v=>mult?v/fm:v-fm);
  const seas=y.map((_,t)=>fig[t%m]),res=y.map((v,t)=>trend[t]===null?null:(mult?v/(trend[t]*seas[t]):v-trend[t]-seas[t]));
  return {trend,seasonal:seas,resid:res,figure:fig};
}
/* Exponential smoothing: method 'ses' | 'holt' | 'hw' (additive Holt–Winters). */
function esInit(y,method,m){
  if(method==='ses')return {l:y[0],b:0,s:[]};
  if(method==='holt')return {l:y[0],b:y[1]-y[0],s:[]};
  const a=mean(y.slice(0,m)),b2=mean(y.slice(m,2*m));
  return {l:a,b:(b2-a)/m,s:y.slice(0,m).map(v=>v-a)};
}
function esRun(y,pr,method,m){
  const st=esInit(y,method,m),n=y.length,fit=new Array(n).fill(null);let {l,b}=st;const s=st.s.slice(),[al,be,ga]=pr;let sse=0,cnt=0;
  const t0=method==='hw'?0:1;
  for(let t=t0;t<n;t++){
    const si=method==='hw'?s[t%m]:0,f=method==='ses'?l:l+b+si,e=y[t]-f;fit[t]=f;sse+=e*e;cnt++;
    if(method==='ses'){l=al*y[t]+(1-al)*l;}
    else if(method==='holt'){const ln=al*y[t]+(1-al)*(l+b);b=be*(ln-l)+(1-be)*b;l=ln;}
    else{const ln=al*(y[t]-si)+(1-al)*(l+b),bn=be*(ln-l)+(1-be)*b;s[t%m]=ga*(y[t]-l-b)+(1-ga)*si;l=ln;b=bn;}
  }
  return {fit,sse,cnt,l,b,s,n,method,m,pr};
}
function patternMin(f,x0,lo,hi,step0){
  let x=x0.slice(),fx=f(x),st=step0||.2;
  while(st>1e-4){
    let imp=false;
    for(let i=0;i<x.length;i++)for(const dir of [1,-1]){const y=x.slice();y[i]=clamp(x[i]+dir*st,lo,hi);if(y[i]===x[i])continue;const fy=f(y);if(fy<fx-1e-12){x=y;fx=fy;imp=true;}}
    if(!imp)st/=2;
  }
  return {x,f:fx};
}
function esFit(y,method,m){
  const np=method==='ses'?1:method==='holt'?2:3,grid=[.1,.4,.7,.95],lo=1e-4,hi=.9999,starts=[];
  const gen=(k,cur)=>{if(k===np){starts.push(cur);return;}for(const g of grid)gen(k+1,[...cur,g]);};gen(0,[]);
  const full=x=>[x[0],np>1?x[1]:0,np>2?x[2]:0];let best=null;
  for(const s0 of starts){const r=patternMin(x=>esRun(y,full(x),method,m).sse,s0,lo,hi,.2);if(!best||r.f<best.f-1e-12)best=r;}
  return esRun(y,full(best.x),method,m);
}
function esForecast(run,h){
  const out=[];for(let i=1;i<=h;i++){const t=run.n+i-1;out.push(run.method==='ses'?run.l:run.l+i*run.b+(run.method==='hw'?run.s[t%run.m]:0));}return out;
}
/* Two-way ANOVA (type II or III) with effect coding. ia, ib are level indexes. */
function twoWayAnova(y,ia,ib,la,lb,type,inter){
  const N=y.length,eff=(idx,L)=>Array.from({length:L-1},(_,j)=>idx.map(v=>v===j?1:(v===L-1?-1:0)));
  const A=eff(ia,la),B=eff(ib,lb),AB=[];if(inter)for(const a of A)for(const b of B)AB.push(a.map((v,i)=>v*b[i]));
  const mk=terms=>{const cols=[new Array(N).fill(1)];for(const t of terms)for(const c of t)cols.push(c);return Array.from({length:N},(_,i)=>cols.map(c=>c[i]));};
  const sse=terms=>{const X=mk(terms);if(X[0].length>=N)return NaN;const f=olsFit(X,y);return f?f.sse:NaN;};
  const full=inter?[A,B,AB]:[A,B],sseF=sse(full),np=1+A.length+B.length+AB.length,dfe=N-np;
  if(!(dfe>0)||isNaN(sseF))return null;
  const mse=sseF/dfe,rows=[];
  const ssA=type===3?sse(full.filter(t=>t!==A))-sseF:sse([B])-sse([A,B]);
  const ssB=type===3?sse(full.filter(t=>t!==B))-sseF:sse([A])-sse([A,B]);
  const ssAB=inter?(type===3?sse([A,B])-sseF:sse([A,B])-sseF):null;
  const add=(src,ss,df)=>{const F=(ss/df)/mse;rows.push({src,ss,df,ms:ss/df,F,p:fSf(F,df,dfe),eta:ss/(ss+sseF)});};
  add('A',ssA,la-1);add('B',ssB,lb-1);if(inter)add('A×B',ssAB,(la-1)*(lb-1));
  const X=mk(full),f=olsFit(X,y);
  return {rows,sse:sseF,dfe,mse,N,resid:f.res,fitted:f.fitted,r2:f.r2};
}

/* ================= EXTRA CHARTS (multi-line, stems, grouped scatter) ================= */
const SER=i=>`var(--c${(i%8)+1})`;
const MARK=(i,x,y,r)=>{const k=i%5,st=`style="fill:${SER(i)};stroke:var(--surface);stroke-width:1"`;
  if(k===0)return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" ${st}/>`;
  if(k===1)return `<rect x="${(x-r).toFixed(1)}" y="${(y-r).toFixed(1)}" width="${2*r}" height="${2*r}" ${st}/>`;
  if(k===2)return `<path d="M${x.toFixed(1)},${(y-r-1).toFixed(1)}L${(x+r+1).toFixed(1)},${(y+r).toFixed(1)}L${(x-r-1).toFixed(1)},${(y+r).toFixed(1)}Z" ${st}/>`;
  if(k===3)return `<path d="M${x.toFixed(1)},${(y-r-1.5).toFixed(1)}L${(x+r+1.5).toFixed(1)},${y.toFixed(1)}L${x.toFixed(1)},${(y+r+1.5).toFixed(1)}L${(x-r-1.5).toFixed(1)},${y.toFixed(1)}Z" ${st}/>`;
  return `<path d="M${(x-r).toFixed(1)},${(y-r).toFixed(1)}L${(x+r).toFixed(1)},${(y+r).toFixed(1)}M${(x+r).toFixed(1)},${(y-r).toFixed(1)}L${(x-r).toFixed(1)},${(y+r).toFixed(1)}" style="stroke:${SER(i)};stroke-width:2;fill:none"/>`;
};
function legendSVG(names,w,y0,shapes){
  let x=4,y=y0,s='';
  names.forEach((nm,i)=>{const t=String(nm).length>20?String(nm).slice(0,19)+'…':String(nm),wd=30+t.length*6.4;
    if(x+wd>w-6&&x>4){x=4;y+=16;}
    s+=shapes?MARK(i,x+7,y,4):`<line x1="${x}" x2="${x+16}" y1="${y}" y2="${y}" style="stroke:${SER(i)};stroke-width:2.4"/>`;
    s+=`<text x="${x+(shapes?16:22)}" y="${y+4}">${esc(t)}</text>`;x+=wd;});
  return {svg:s,h:y-y0+14};
}
/* o: {x, series:[{name,y,dash,color}], cat, xl, yl, h, band:{lo,hi,from}, hline, vline, hlineLabel} */
function linesSVG(o,w){
  const ser=o.series,n=o.x.length,h=o.h||Math.round(clamp(w*.5,170,260));
  const leg=ser.length>1?legendSVG(ser.map(q=>q.name),w,10):{svg:'',h:0};
  const m={l:50,r:14,t:10+leg.h,b:o.xl?40:26},iw=w-m.l-m.r,ih=h-m.t-m.b;
  let vals=[];ser.forEach(q=>q.y.forEach(v=>{if(v!==null&&isFinite(v))vals.push(v);}));
  if(o.band){o.band.lo.forEach(v=>{if(v!==null)vals.push(v);});o.band.hi.forEach(v=>{if(v!==null)vals.push(v);});}
  if(o.hline!==undefined&&o.hline!==null)vals.push(o.hline);
  let yl=Math.min(...vals),yh=Math.max(...vals);if(yl===yh){yl-=1;yh+=1;}const py=(yh-yl)*.07;yl-=py;yh+=py;
  const xs=o.cat?o.x.map((_,i)=>i):o.x.map(Number);let xl=Math.min(...xs),xh=Math.max(...xs);if(xl===xh){xl-=1;xh+=1;}
  const padx=o.cat?.5:(xh-xl)*.02;xl-=padx;xh+=padx;
  const sx=v=>m.l+(v-xl)/(xh-xl)*iw,sy=v=>m.t+ih-(v-yl)/(yh-yl)*ih,yt=niceTicks(yl,yh,5);
  let s=leg.svg+yAxis(yt.ticks,yt.step,sy,m,iw);
  if(o.cat){
    s+=`<line class="ax" x1="${m.l}" x2="${m.l+iw}" y1="${m.t+ih}" y2="${m.t+ih}"/>`;
    const every=Math.max(1,Math.ceil(n/Math.max(2,Math.floor(iw/60))));
    o.x.forEach((lb,i)=>{if(i%every===0){const t=String(lb);s+=`<text x="${sx(i)}" y="${m.t+ih+15}" text-anchor="middle">${esc(t.length>10?t.slice(0,9)+'…':t)}</text>`;}});
  }else{const xt=niceTicks(xl,xh,Math.max(3,Math.floor(iw/80)));s+=xAxis(xt.ticks,xt.step,sx,m.t+ih,iw,m);}
  if(o.band){let up='',dn='';const idx=[];o.band.lo.forEach((v,i)=>{if(v!==null)idx.push(i);});
    idx.forEach((i,k)=>{up+=(k?'L':'M')+sx(xs[i]).toFixed(1)+','+sy(o.band.hi[i]).toFixed(1);dn=`L${sx(xs[i]).toFixed(1)},${sy(o.band.lo[i]).toFixed(1)}`+dn;});
    if(idx.length)s+=`<path d="${up}${dn}Z" style="fill:var(--c2);opacity:.16"/>`;}
  if(o.hline!==undefined&&o.hline!==null)s+=`<line class="mk" x1="${m.l}" x2="${m.l+iw}" y1="${sy(o.hline)}" y2="${sy(o.hline)}"/>`;
  if(o.vline!==undefined&&o.vline!==null)s+=`<line class="mk" x1="${sx(o.vline)}" x2="${sx(o.vline)}" y1="${m.t}" y2="${m.t+ih}"/>`;
  const dots=o.dots!==undefined?o.dots:n<=40;
  ser.forEach((q,si)=>{
    const ci=q.color!==undefined?q.color:si;let d='',pen=false;
    q.y.forEach((v,i)=>{if(v===null||!isFinite(v)){pen=false;return;}d+=(pen?'L':'M')+sx(xs[i]).toFixed(1)+','+sy(v).toFixed(1);pen=true;});
    s+=`<path d="${d}" style="fill:none;stroke:${SER(ci)};stroke-width:${q.thin?1.4:2};${q.dash?'stroke-dasharray:5 4;':''}stroke-linejoin:round"/>`;
    if(dots&&!q.nodots)q.y.forEach((v,i)=>{if(v!==null&&isFinite(v))s+=MARK(ci,sx(xs[i]),sy(v),3);});
  });
  if(o.xl)s+=`<text class="tt" x="${m.l+iw/2}" y="${h-6}" text-anchor="middle">${esc(o.xl)}</text>`;
  if(o.yl)s+=`<text class="tt" transform="translate(12 ${m.t+ih/2}) rotate(-90)" text-anchor="middle">${esc(o.yl)}</text>`;
  return svgWrap(w,h,s,o.label||'Line chart');
}
/* o: {vals, bound (±), hline (≥0 threshold), xl, yl, h, sym, labels} stems from zero */
function stemSVG(o,w){
  const v=o.vals,n=v.length,h=o.h||Math.round(clamp(w*.4,150,210)),m={l:50,r:14,t:10,b:o.xl?40:26},iw=w-m.l-m.r,ih=h-m.t-m.b;
  let lo=Math.min(0,...v),hi=Math.max(0,...v);
  if(o.bound!==undefined){lo=Math.min(lo,-o.bound*1.15);hi=Math.max(hi,o.bound*1.15);}
  if(o.hline!==undefined){hi=Math.max(hi,o.hline*1.15);}
  if(o.sym){const a=Math.max(Math.abs(lo),Math.abs(hi));lo=-a;hi=a;}
  if(lo===hi)hi=lo+1;
  const sx=i=>m.l+(i+.5)/n*iw,sy=q=>m.t+ih-(q-lo)/(hi-lo)*ih,yt=niceTicks(lo,hi,4);
  let s=yAxis(yt.ticks,yt.step,sy,m,iw);
  const every=Math.max(1,Math.ceil(n/Math.max(3,Math.floor(iw/28))));
  v.forEach((q,i)=>{if(i%every===0||i===n-1)s+=`<text x="${sx(i)}" y="${m.t+ih+15}" text-anchor="middle">${o.labels?esc(o.labels[i]):i+1}</text>`;});
  s+=`<line class="ax" x1="${m.l}" x2="${m.l+iw}" y1="${sy(0)}" y2="${sy(0)}"/>`;
  if(o.bound!==undefined)for(const b of [o.bound,-o.bound])s+=`<line class="mk" x1="${m.l}" x2="${m.l+iw}" y1="${sy(b)}" y2="${sy(b)}"/>`;
  if(o.hline!==undefined)s+=`<line class="mk" x1="${m.l}" x2="${m.l+iw}" y1="${sy(o.hline)}" y2="${sy(o.hline)}"/>`;
  const sw=Math.max(2,Math.min(8,iw/n*.5));
  v.forEach((q,i)=>{const out=(o.bound!==undefined&&Math.abs(q)>o.bound)||(o.hline!==undefined&&q>o.hline);
    s+=`<line x1="${sx(i).toFixed(1)}" x2="${sx(i).toFixed(1)}" y1="${sy(0).toFixed(1)}" y2="${sy(q).toFixed(1)}" style="stroke:${out?'var(--signal)':'var(--accent)'};stroke-width:${sw.toFixed(1)}"/>`;});
  if(o.xl)s+=`<text class="tt" x="${m.l+iw/2}" y="${h-6}" text-anchor="middle">${esc(o.xl)}</text>`;
  if(o.yl)s+=`<text class="tt" transform="translate(12 ${m.t+ih/2}) rotate(-90)" text-anchor="middle">${esc(o.yl)}</text>`;
  return svgWrap(w,h,s,o.label||'Stem plot');
}
/* o: {x, y, g (group index per point), names, xl, yl, h} */
function groupScatterSVG(o,w){
  const {x,y,g}=o,G=o.names.length,h=o.h||Math.round(clamp(w*.66,230,360)),leg=legendSVG(o.names,w,10,true),m={l:50,r:14,t:10+leg.h,b:40},iw=w-m.l-m.r,ih=h-m.t-m.b;
  let xl=Math.min(...x),xh=Math.max(...x),yl=Math.min(...y),yh=Math.max(...y);if(xl===xh){xl-=1;xh+=1;}if(yl===yh){yl-=1;yh+=1;}
  const px=(xh-xl)*.05,py=(yh-yl)*.06;xl-=px;xh+=px;yl-=py;yh+=py;
  const sx=v=>m.l+(v-xl)/(xh-xl)*iw,sy=v=>m.t+ih-(v-yl)/(yh-yl)*ih,xt=niceTicks(xl,xh,Math.max(3,Math.floor(iw/80))),yt=niceTicks(yl,yh,5);
  let s=leg.svg+yAxis(yt.ticks,yt.step,sy,m,iw)+xAxis(xt.ticks,xt.step,sx,m.t+ih,iw,m);
  const step=Math.max(1,Math.ceil(x.length/2500));
  for(let i=0;i<x.length;i+=step)s+=MARK(g[i],sx(x[i]),sy(y[i]),3.2);
  if(o.centers)o.centers.forEach((c,i)=>{s+=`<g style="opacity:1"><circle cx="${sx(c[0]).toFixed(1)}" cy="${sy(c[1]).toFixed(1)}" r="8" style="fill:none;stroke:var(--ink);stroke-width:2"/><text x="${sx(c[0]).toFixed(1)}" y="${(sy(c[1])+4).toFixed(1)}" text-anchor="middle" style="font-weight:700;fill:var(--ink)">${i+1}</text></g>`;});
  s+=`<text class="tt" x="${m.l+iw/2}" y="${h-6}" text-anchor="middle">${esc(o.xl||'')}</text><text class="tt" transform="translate(12 ${m.t+ih/2}) rotate(-90)" text-anchor="middle">${esc(o.yl||'')}</text>`;
  return svgWrap(w,h,s,o.label||'Scatter plot by group');
}

/* ================= EXTRA TESTS (Friedman, McNemar) and REGRESSION DIAGNOSTICS ================= */
function friedmanCalc(rows){
  const n=rows.length,k=rows[0].length,R=new Array(k).fill(0);let tie=0;
  rows.forEach(r=>{ranks(r).forEach((q,j)=>{R[j]+=q;});const c=new Map();r.forEach(q=>c.set(q,(c.get(q)||0)+1));c.forEach(t=>{tie+=t*(t*t-1);});});
  const corr=1-tie/(n*k*(k*k-1)),chi=(12/(n*k*(k+1))*sum(R.map(x=>x*x))-3*n*(k+1))/corr;
  return {n,k,R,meanR:R.map(x=>x/n),chi,df:k-1,p:chi2Sf(chi,k-1),W:chi/(n*(k-1)),corr};
}
function exactMcNemarP(b,c){
  const N=b+c,m=Math.min(b,c);let s=0;
  for(let i=0;i<=m;i++)s+=Math.exp(logChoose(N,i)-N*Math.LN2);
  return Math.min(1,2*s);
}
TESTS.push(
 {id:'fr',grp:'Nonparametric',name:'Friedman test (repeated measures)',desc:'Rank-based test for the same subjects measured under three or more conditions (for example week 1, 2 and 3). It is the nonparametric version of repeated-measures ANOVA. Each row must be one subject.',
  fields:[{id:'p',type:'multi',label:'Conditions (tick 3 or more numeric columns)',cols:numCols,pick:l=>l.slice(-3)},F.alpha],
  run(v){
    const cols=v.p;need(cols.length>=3,'Tick at least 3 columns. For two columns use the paired t-test or Wilcoxon test.');
    const rows=[];for(let r=0;r<DS.n;r++){const row=cols.map(i=>DS.cols[i].num[r]);if(row.every(q=>q!==null))rows.push(row);}
    need(rows.length>=3,'Need at least 3 subjects with a value in every ticked column.');
    const f=friedmanCalc(rows);need(isFinite(f.chi),'All values within every subject are identical, so the test is undefined.');
    const k=f.k,se=Math.sqrt(k*(k+1)/(12*f.n)),pairs=[];
    for(let i=0;i<k;i++)for(let j=i+1;j<k;j++){const q=Math.abs(f.meanR[i]-f.meanR[j])/se,p=Math.max(0,Math.min(1,1-rangeCdf(q,k)));pairs.push([i,j,f.meanR[i]-f.meanR[j],q,p]);}
    const ex=pairs.map(q=>q[4]);
    return {name:"Friedman test",h0:'the distributions of the conditions are the same (no condition tends to rank higher)',h1:'at least one condition tends to rank higher or lower',statLabel:'χ²',stat:f.chi,df:f.df,p:f.p,alpha:v.alpha,
      effect:{label:"Kendall's W",value:f.W,note:mag(f.W,[.1,.3,.5])},
      details:[['Subjects (complete rows)',f.n],['Conditions',k],...cols.map((c,j)=>[`Mean rank: ${esc(colName(c))}`,fmt(f.meanR[j],4)])],
      plot:{dist:'chisq',params:{df:f.df},stat:f.chi,alt:'right'},
      html:`<h3>Pairwise comparisons (Nemenyi)</h3>`+tbl(['Pair','Difference in mean rank','q','p'],pairs.map(q=>[`${esc(colName(cols[q[0]]))} vs ${esc(colName(cols[q[1]]))}`,fmt(q[2],3),fmt(q[3],3),{h:fmtP(q[4]),c:q[4]<v.alpha?'s':''}]))+`<p class="note">Nemenyi p-values already allow for comparing all pairs. Read them only if the overall test is significant.</p>`,
      note:f.n<10?'With fewer than 10 subjects the chi-square approximation is rough. Treat the p-value as approximate.':'',
      sig:`At least one condition differs. Kendall's W = ${fmt(f.W,3)} shows how consistently subjects rank the conditions (0 = no agreement, 1 = perfect agreement).`,ns:'No evidence that the conditions differ.'};
  }},
 {id:'mc',grp:'Proportions',name:"McNemar's test (paired yes/no)",desc:'The same subjects answered a yes/no question twice (before and after). Tests whether the share of “yes” changed. Only the subjects who switched answers carry information.',
  fields:[{id:'a',type:'grp',label:'Measurement 1 (before)',def:'two'},{id:'b',type:'grp',label:'Measurement 2 (after)',def:'lasttwo'},{id:'m',type:'sel',label:'Method',options:[['auto','Automatic (exact when switchers < 25)'],['exact','Exact binomial'],['chi','Chi-square with continuity correction']],value:'auto'},F.alpha],
  run(v){
    need(v.a!==v.b,'Pick two different columns.');
    const la=levelsOf(v.a),lb=levelsOf(v.b);need(la.length===2&&lb.length===2,'Both columns must have exactly 2 values (for example yes and no).');
    need(la.every(l=>lb.includes(l)),`The two columns use different values (${la.join('/')} and ${lb.join('/')}). They must use the same two values.`);
    const L0=la[0],L1=la[1],A=DS.cols[v.a].cat,B=DS.cols[v.b].cat;let n11=0,n00=0,b=0,c=0;
    for(let r=0;r<DS.n;r++){if(A[r]===null||B[r]===null)continue;const x=A[r]===L1,y=B[r]===L1;if(x&&y)n11++;else if(!x&&!y)n00++;else if(x&&!y)b++;else c++;}
    const n=n11+n00+b+c;need(n>=2,'Need at least 2 complete pairs.');need(b+c>0,'Nobody changed their answer, so the test is undefined.');
    const method=v.m==='auto'?((b+c<25)?'exact':'chi'):v.m;let p,stat,statLabel,df=null,plot,name;
    if(method==='exact'){p=exactMcNemarP(b,c);stat=Math.min(b,c);statLabel='min(b, c)';name="McNemar's exact test";}
    else{stat=(Math.abs(b-c)-1)**2/(b+c);if(b===c)stat=0;statLabel='χ²';df=1;p=chi2Sf(stat,1);plot={dist:'chisq',params:{df:1},stat,alt:'right'};name="McNemar's test (continuity corrected)";}
    const p1=(n11+b)/n,p2=(n11+c)/n,nm=`${esc(colName(v.a))} → ${esc(colName(v.b))}`;
    return {name,h0:`the same share of “${esc(L1)}” at both times (b = c)`,h1:`the share of “${esc(L1)}” changed`,statLabel,stat,df,p,alpha:v.alpha,
      effect:{label:'Odds ratio b/c',value:c===0?Infinity:b/c,note:`${b} switched ${esc(L1)} → ${esc(L0)}, ${c} switched ${esc(L0)} → ${esc(L1)}`},
      details:[['Complete pairs',n],[`Share of “${esc(L1)}” before`,fmt(p1*100,4)+'%'],[`Share of “${esc(L1)}” after`,fmt(p2*100,4)+'%'],['Change (after − before)',fmt((p2-p1)*100,4)+' points'],['Switchers (b + c)',b+c],['Method',method==='exact'?'exact binomial':'chi-square, continuity corrected']],
      plot,html:`<h3>Paired counts</h3>`+tbl([nm,`After: ${esc(L1)}`,`After: ${esc(L0)}`],[[`Before: ${esc(L1)}`,n11,{h:`<b>${b}</b>`,c:''}],[`Before: ${esc(L0)}`,{h:`<b>${c}</b>`,c:''},n00]])+`<p class="note">Only the bold cells (b and c) matter for this test.</p>`,
      note:method==='chi'&&b+c<25?'Fewer than 25 subjects switched, so the exact test is more reliable.':'',
      sig:`The share of “${esc(L1)}” changed from ${fmt(p1*100,3)}% to ${fmt(p2*100,3)}%.`,ns:'No evidence that the share changed between the two measurements.'};
  }}
);
REG.push({id:'diag',name:'Regression diagnostics',desc:'Check whether a linear model can be trusted: multicollinearity (VIF), outliers and influential rows (Cook’s distance), normal residuals, constant spread (Breusch–Pagan) and independence (Durbin–Watson).',
  fields:[{id:'y',type:'num',label:'Response Y',def:'last'},{id:'p',type:'multi',label:'Predictors',pick:pickPreds}],
  run(v){
    const preds=v.p.filter(i=>i!==v.y);need(preds.length>0,'Tick at least one predictor (other than the response).');
    const d=design(v.y,preds,null),n=d.y.length,k=d.names.length;need(n>k+3,'Not enough complete rows for this many predictors.');
    const fit=olsFit(d.X,d.y);need(fit,'Some predictors are perfectly collinear (one is a combination of others). Untick one and try again.');
    const XtX=Array.from({length:k},(_,a)=>Array.from({length:k},(_,b)=>{let s=0;for(let i=0;i<n;i++)s+=d.X[i][a]*d.X[i][b];return s;})),inv=matInv(XtX);
    const h=d.X.map(r=>{let s=0;for(let a=0;a<k;a++)for(let b=0;b<k;b++)s+=r[a]*inv[a][b]*r[b];return s;});
    const std=fit.res.map((e,i)=>{const q=1-h[i];return q>1e-10?e/(fit.s*Math.sqrt(q)):0;});
    const cook=std.map((r,i)=>{const q=1-h[i];return q>1e-10?r*r*h[i]/(k*q):0;});
    const vif=vifValues(d.X);
    let num=0;for(let i=1;i<n;i++)num+=(fit.res[i]-fit.res[i-1])**2;const dw=num/fit.sse;
    const e2=fit.res.map(e=>e*e),aux=olsFit(d.X,e2);let bp=null;
    if(aux&&isFinite(aux.r2)){const lm=n*aux.r2;bp={lm,p:chi2Sf(lm,k-1),df:k-1};}
    const sw=(n>=3&&n<=5000&&sd(std)>0)?swilk(std):null;
    return {kind:'diag',d,fit,n,k,h,std,cook,vif,dw,bp,sw,v,thr:4/n};
  }});
function renderDiag(o){
  const {d,fit,n,k,h,std,cook,vif,dw,bp,sw,v,thr}=o,OK='<span class="pill">✓ OK</span>',W=t=>`<span class="pill warn">⚠ ${t}</span>`;
  const maxV=vif.length?Math.max(...vif):null,nOut=std.filter(r=>Math.abs(r)>3).length,nInf=cook.filter(c=>c>thr).length,levHi=h.filter(q=>q>2*k/n).length;
  const rows=[];
  rows.push(['Multicollinearity (largest VIF)',maxV===null?'needs 2+ predictors':(isFinite(maxV)?fmt(maxV,3):'∞'),maxV===null?'—':(maxV>10?W('Severe'):maxV>5?W('Moderate'):OK),'Below 5 is fine. Above 5 or 10 means predictors overlap, so individual coefficients are unstable.']);
  rows.push(['Outliers (|standardized residual| > 3)',String(nOut),nOut?W(`${nOut} row${nOut>1?'s':''}`):OK,'Rows the model predicts badly. Check them for entry errors before removing.']);
  rows.push(['Influential rows (Cook’s D > 4/n)',`${nInf} (cutoff ${fmt(thr,3)})`,nInf?W(`${nInf} row${nInf>1?'s':''}`):OK,'Rows that pull the fitted line a lot. Refit without them to see if conclusions change.']);
  rows.push(['High leverage (h > 2k/n)',String(levHi),levHi>n*.1?W('Many'):OK,'Rows with unusual predictor values.']);
  rows.push(['Normal residuals (Shapiro–Wilk)',sw?`W = ${fmt(sw.W,4)}, p ${fmtP(sw.p)}`:'n/a',sw?(sw.p<.05?W('Not normal'):OK):'—','Needed for exact p-values and intervals in small samples. Mild departures matter little when n is large.']);
  rows.push(['Constant spread (Breusch–Pagan)',bp?`LM = ${fmt(bp.lm,4)}, p ${fmtP(bp.p)}`:'n/a',bp?(bp.p<.05?W('Unequal spread'):OK):'—','A small p suggests the residual spread changes with the predictors (heteroscedasticity). Consider a log transform of Y.']);
  rows.push(['Independence (Durbin–Watson)',fmt(dw,4),(dw<1.5||dw>2.5)?W(dw<1.5?'Positive autocorrelation':'Negative autocorrelation'):OK,'Near 2 is ideal. Only meaningful if the rows are in time or collection order.']);
  const top=cook.map((c,i)=>[c,i]).sort((a,b)=>b[0]-a[0]).slice(0,5);
  const vt=vif.length?tbl(['Predictor','VIF','Tolerance (1/VIF)'],d.names.slice(1).map((nm,j)=>[esc(nm),{h:isFinite(vif[j])?fmt(vif[j],3):'∞',c:vif[j]>5?'s':''},isFinite(vif[j])?fmt(1/vif[j],3):'0'])):'';
  const issues=rows.filter(r=>String(r[2]).includes('warn')).length;
  return `<div class="card res"><div class="res-head"><div><div class="eyebrow">Diagnostics</div><h3>${esc(colName(v.y))} ~ ${d.names.slice(1).map(esc).join(' + ')}</h3></div><span class="badge ${issues?'sig':'ns'}">${issues?`${issues} thing${issues>1?'s':''} to check`:'No problems found'}</span></div>
  <div class="kpis"><div class="kpi"><span>n</span><b>${n}</b></div><div class="kpi"><span>Parameters</span><b>${k}</b></div><div class="kpi"><span>R²</span><b>${fmt(fit.r2,3)}</b></div><div class="kpi"><span>Residual std. error</span><b>${fmt(fit.s)}</b></div></div>
  ${tbl(['Check','Value','Status','What it means'],rows.map(r=>[r[0],r[1],r[2],`<small>${r[3]}</small>`]))}
  ${vt?`<h3>Variance inflation factors</h3>${vt}`:''}
  <h3>Rows with the largest Cook’s distance</h3>${tbl(['Row in data','Cook’s D','Leverage','Std. residual',esc(colName(v.y))],top.map(([c,i])=>[String(d.rows[i]+1),{h:fmt(c,3),c:c>thr?'s':''},fmt(h[i],3),fmt(std[i],3),fmt(d.y[i])]))}
  <div><div class="eyebrow">Residuals vs fitted · look for a flat, patternless cloud</div>${chart(w=>scatterSVG({x:fit.fitted,y:std,xl:'Fitted values',yl:'Std. residual',line:{b0:0,b1:0},h:Math.round(clamp(w*.45,180,260))},w))}</div>
  <div><div class="eyebrow">Normal Q–Q of standardized residuals · points on the line = normal</div>${chart(w=>qqSVG(std,w))}</div>
  <div><div class="eyebrow">Scale–location · √|std. residual| vs fitted; a rising trend means unequal spread</div>${chart(w=>scatterSVG({x:fit.fitted,y:std.map(r=>Math.sqrt(Math.abs(r))),xl:'Fitted values',yl:'√|Std. residual|',line:{b0:mean(std.map(r=>Math.sqrt(Math.abs(r)))),b1:0},h:Math.round(clamp(w*.45,180,260))},w))}</div>
  <div><div class="eyebrow">Cook’s distance by row order · orange stems pass the 4/n cutoff</div>${chart(w=>stemSVG({vals:cook,hline:thr,xl:'Row (in the order used)',yl:'Cook’s D'},w))}</div>
  <p class="note">Diagnostics describe how well a straight-line model fits. They do not prove or disprove cause and effect.</p></div>`;
}

/* ================= ADVANCED TAB: two-way ANOVA, reliability, PCA, clustering, time series ================= */
const ADV_ST={};
const advOrd=()=>[['-1','(row order)'],...numCols().map(i=>[String(i),colName(i)])];
function tsPrep(v){
  const col=DS.cols[v.y].num,idx=[];for(let r=0;r<DS.n;r++)if(col[r]!==null)idx.push(r);
  let ix=idx;
  if(v.ord>=0){need(v.ord!==v.y,'The time-order column must differ from the series.');const o=DS.cols[v.ord].num;ix=idx.filter(r=>o[r]!==null);ix.sort((a,b)=>o[a]-o[b]||a-b);}
  const dropped=DS.n-ix.length;
  return {y:ix.map(r=>col[r]),t:ix.map((r,i)=>v.ord>=0?DS.cols[v.ord].num[r]:i+1),name:colName(v.y),dropped,ordered:v.ord>=0};
}
function listIdx(list,n){return list.slice(0,n);}
function mkADV(){
  const tsF=[{id:'y',type:'num',label:'Series (numeric column)',def:'last'},{id:'ord',type:'selnum',label:'Time order',options:advOrd(),value:-1}];
  const grpOpt=[['-1','(none)'],...grpCols().filter(i=>DS.cols[i].uniq<=8).map(i=>[String(i),colName(i)])];
  return [
 {id:'tw',grp:'Compare groups',name:'Two-way ANOVA',desc:'Do two grouping columns (factors) affect an outcome, and does the effect of one depend on the other (interaction)? Works with unequal group sizes (Type II or III).',
  fields:[{id:'y',type:'num',label:'Outcome (numeric)',def:'last'},{id:'a',type:'grp',label:'Factor A',def:'first'},{id:'b',type:'grp',label:'Factor B',def:'second'},{id:'type',type:'sel',label:'Sum of squares',options:[['2','Type II (default)'],['3','Type III']],value:'2'},{id:'inter',type:'check',label:'Include interaction A × B',value:true},F.alpha],
  run(v){
    need(v.a!==v.b,'Pick two different grouping columns.');need(v.y!==v.a&&v.y!==v.b,'The outcome must be a different column from the two factors.');
    const la=levelsOf(v.a),lb=levelsOf(v.b);need(la.length>=2&&lb.length>=2,'Each factor needs at least 2 levels.');
    need(la.length<=12&&lb.length<=12,'Each factor can have at most 12 levels here. Merge rare levels first (Data tab).');
    const ya=DS.cols[v.y].num,A=DS.cols[v.a].cat,B=DS.cols[v.b].cat,ia=new Map(la.map((l,i)=>[l,i])),ib=new Map(lb.map((l,i)=>[l,i])),y=[],ai=[],bi=[];
    for(let r=0;r<DS.n;r++){if(ya[r]===null||A[r]===null||B[r]===null)continue;y.push(ya[r]);ai.push(ia.get(A[r]));bi.push(ib.get(B[r]));}
    const N=y.length;need(N>=la.length*lb.length+1,'Not enough rows for this many combinations of levels.');
    const cs=la.map(()=>lb.map(()=>[]));y.forEach((q,i)=>{cs[ai[i]][bi[i]].push(q);});
    const empty=[];la.forEach((a,i)=>lb.forEach((b,j)=>{if(!cs[i][j].length)empty.push(`${a} × ${b}`);}));
    need(!(v.inter&&empty.length),`These combinations have no data: ${empty.slice(0,4).join(', ')}${empty.length>4?'…':''}. Untick “Include interaction”, or merge levels.`);
    const res=twoWayAnova(y,ai,bi,la.length,lb.length,+v.type,v.inter);
    need(res&&res.rows.every(r=>isFinite(r.F)),v.inter?'There are too few observations to estimate the interaction. Each combination needs several rows, or untick “Include interaction”.':'The model could not be fitted. The two factors may be completely confounded.');
    const zg=[];cs.forEach(r=>r.forEach(c=>{if(c.length>=2){const m=describe(c).median;zg.push(c.map(q=>Math.abs(q-m)));}}));
    let lev=null;if(zg.length>=2&&sum(zg.map(g=>g.length))>zg.length){try{lev=anova(zg);if(!isFinite(lev.F))lev=null;}catch(e){lev=null;}}
    const sw=(N>=3&&N<=5000&&sd(res.resid)>0)?swilk(res.resid):null,sizes=cs.flat().map(c=>c.length);
    return {kind:'tw',v,la,lb,cs,res,lev,sw,N,balanced:Math.min(...sizes)===Math.max(...sizes)};
  }},
 {id:'cr',grp:'Scales and structure',name:"Cronbach's alpha (scale reliability)",desc:'Do several questionnaire items measure the same thing? Alpha near 1 means the items move together. Tick the items that belong to one scale. Reverse-coded items must be flipped first.',
  fields:[{id:'p',type:'multi',label:'Items (tick 2 or more numeric columns)',cols:numCols,pick:l=>listIdx(l,6)},F.lvl],
  run(v){
    const cols=v.p;need(cols.length>=2,'Tick at least 2 items.');
    const rows=[];for(let r=0;r<DS.n;r++){const row=cols.map(i=>DS.cols[i].num[r]);if(row.every(q=>q!==null))rows.push(row);}
    need(rows.length>=3,'Need at least 3 respondents with a value for every ticked item.');
    const data=cols.map((_,j)=>rows.map(r=>r[j]));
    data.forEach((c,j)=>need(sd(c)>0,`Item “${colName(cols[j])}” has the same value for everyone, so it cannot be scored. Untick it.`));
    const res=cronbach(data),n=rows.length,k=cols.length,g=1-v.lvl,df1=n-1,df2=(n-1)*(k-1);
    const fU=invCont(x=>fCdf(x,df1,df2),1-g/2,0,50),fL=invCont(x=>fCdf(x,df1,df2),g/2,0,50);
    return {kind:'cr',v,cols,res,n,k,ci:[1-(1-res.alpha)*fU,1-(1-res.alpha)*fL]};
  }},
 {id:'pca',grp:'Scales and structure',name:'Principal component analysis (PCA)',desc:'Compress several numeric columns into a few uncorrelated components that keep most of the variation. Shows how much each component explains and which columns drive it.',
  fields:[{id:'p',type:'multi',label:'Columns (tick 2 or more numeric columns)',cols:numCols,pick:l=>listIdx(l,6)},{id:'sc',type:'sel',label:'Scale',options:[['corr','Standardize columns (correlation matrix, recommended)'],['cov','Keep original units (covariance matrix)']],value:'corr'},{id:'col',type:'selnum',label:'Color points by',options:grpOpt,value:-1}],
  run(v){
    const cols=v.p;need(cols.length>=2,'Tick at least 2 numeric columns.');
    const rowsIdx=[];for(let r=0;r<DS.n;r++)if(cols.every(i=>DS.cols[i].num[r]!==null))rowsIdx.push(r);
    need(rowsIdx.length>=cols.length+2,'Not enough complete rows for this many columns.');
    const data=cols.map(i=>rowsIdx.map(r=>DS.cols[i].num[r]));data.forEach((c,j)=>need(sd(c)>0,`Column “${colName(cols[j])}” has no variation. Untick it.`));
    const fit=pcaFit(data,v.sc==='corr');
    return {kind:'pca',v,cols,fit,rowsIdx,names:cols.map(colName)};
  }},
 {id:'km',grp:'Scales and structure',name:'k-means clustering',desc:'Split rows into k groups of similar rows. Pick several numeric columns. The elbow chart and silhouette score help you choose k. Cluster numbers are arbitrary labels.',
  fields:[{id:'p',type:'multi',label:'Columns to cluster on (tick 2 or more)',cols:numCols,pick:l=>listIdx(l,3)},{id:'k',type:'selnum',label:'Number of clusters k',options:[2,3,4,5,6,7,8].map(q=>[q,q]),value:3},{id:'sc',type:'check',label:'Standardize columns first (recommended)',value:true},{id:'seed',type:'number',label:'Random seed',value:1}],
  run(v){
    const cols=v.p;need(cols.length>=2,'Tick at least 2 numeric columns.');
    const rowsIdx=[];for(let r=0;r<DS.n;r++)if(cols.every(i=>DS.cols[i].num[r]!==null))rowsIdx.push(r);
    const n=rowsIdx.length;need(n>=v.k*3,`Need at least ${v.k*3} complete rows for ${v.k} clusters.`);
    const raw=cols.map(i=>rowsIdx.map(r=>DS.cols[i].num[r]));raw.forEach((c,j)=>need(sd(c)>0,`Column “${colName(cols[j])}” has no variation. Untick it.`));
    const mu=raw.map(mean),sg=raw.map(sd),Z=rowsIdx.map((_,r)=>cols.map((_,j)=>v.sc?(raw[j][r]-mu[j])/sg[j]:raw[j][r]));
    const restarts=n<=2000?30:(n<=20000?6:2),seed=Math.max(1,Math.floor(v.seed)||1),res=kmeans(Z,v.k,seed,restarts);
    const tss=sum(Z[0].map((_,j)=>{const m=mean(Z.map(r=>r[j]));return sum(Z.map(r=>(r[j]-m)**2));}));
    const elbow=[];if(n<=50000){const top=Math.min(8,Math.floor(n/3));for(let q=1;q<=top;q++)elbow.push(q===1?tss:(q===v.k?res.wcss:kmeans(Z,q,seed,restarts).wcss));}
    let sil=null;const cap=1500;
    if(n<=cap)sil=silhouette(Z,res.lab,v.k);
    else{const st=Math.ceil(n/cap),pts=[],lb=[];for(let i=0;i<n;i+=st){pts.push(Z[i]);lb.push(res.lab[i]);}sil=silhouette(pts,lb,v.k);sil.sampled=pts.length;}
    const sizes=Array.from({length:v.k},(_,c)=>res.lab.filter(l=>l===c).length);
    const centers=Array.from({length:v.k},(_,c)=>cols.map((_,j)=>mean(raw[j].filter((_,i)=>res.lab[i]===c))));
    let proj=null;
    if(cols.length===2)proj={x:raw[0],y:raw[1],xl:colName(cols[0]),yl:colName(cols[1]),cx:centers.map(c=>c[0]),cy:centers.map(c=>c[1])};
    else{const pf=pcaFit(raw,v.sc),pe=pf.explained;proj={x:pf.scores[0],y:pf.scores[1],xl:`PC1 (${fmt(pe[0]*100,3)}%)`,yl:`PC2 (${fmt(pe[1]*100,3)}%)`,pc:true,
      cx:Array.from({length:v.k},(_,c)=>mean(pf.scores[0].filter((_,i)=>res.lab[i]===c))),cy:Array.from({length:v.k},(_,c)=>mean(pf.scores[1].filter((_,i)=>res.lab[i]===c)))};}
    return {kind:'km',v,cols,res,rowsIdx,n,tss,elbow,sil,sizes,centers,proj,restarts};
  }},
 {id:'dc',grp:'Time series',name:'Trend and seasonality (decomposition)',desc:'Split a series into a smooth trend, a repeating seasonal pattern and what is left over. Rows must be in time order (or choose a time column).',
  fields:[...tsF,{id:'m',type:'number',label:'Period (observations per cycle, e.g. 12 for monthly)',value:12},{id:'mode',type:'sel',label:'Seasonal effect',options:[['add','Additive (constant size)'],['mul','Multiplicative (grows with level)']],value:'add'}],
  run(v){
    const s=tsPrep(v),m=Math.round(v.m);need(m>=2&&m<=366,'Period must be a whole number from 2 to 366.');need(s.y.length>=2*m,`Need at least 2 full cycles (${2*m} values). This series has ${s.y.length}.`);
    const mult=v.mode==='mul';if(mult)need(s.y.every(q=>q>0),'Multiplicative mode needs every value to be above zero. Choose additive.');
    const d=decompose(s.y,m,mult),ok=d.resid.map((r,i)=>r!==null?i:-1).filter(i=>i>=0);
    const R=ok.map(i=>d.resid[i]),T=ok.map(i=>d.trend[i]),S=ok.map(i=>d.seasonal[i]);
    const comb=(a,b)=>a.map((q,i)=>mult?q*b[i]:q+b[i]),vr=x=>vari(x);
    const Ft=Math.max(0,1-vr(R)/vr(comb(T,R.map(r=>mult?r:r)))),Fs=Math.max(0,1-vr(R)/vr(comb(S,R)));
    return {kind:'dc',v,s,m,mult,d,Ft:mult?null:Ft,Fs:mult?null:Fs};
  }},
 {id:'ac',grp:'Time series',name:'Autocorrelation (ACF / PACF)',desc:'Is each value related to the ones before it? Bars outside the dashed band are significant. The Ljung–Box test asks whether the series is just random noise.',
  fields:[...tsF,{id:'lag',type:'number',label:'Maximum lag',value:20},{id:'diff',type:'sel',label:'Transform first',options:[['0','None'],['1','Difference once (remove trend)']],value:'0'}],
  run(v){
    const s=tsPrep(v);let y=s.y;if(v.diff==='1'){need(y.length>3,'Too few values to difference.');y=y.slice(1).map((q,i)=>q-s.y[i]);}
    const n=y.length;need(n>=8,'Need at least 8 values.');need(sd(y)>0,'The series is constant.');
    const L=clamp(Math.round(v.lag),1,Math.min(60,n-2)),r=acfVals(y,L),pa=pacfVals(r,L),lbs=[...new Set([5,10,15,20,L].filter(h=>h<=L))].sort((a,b)=>a-b).map(h=>({h,...ljungBox(r,n,h)}));
    return {kind:'ac',v,s,n,L,r,pa,lbs,diff:v.diff==='1',bound:1.959964/Math.sqrt(n)};
  }},
 {id:'fc',grp:'Time series',name:'Forecast (exponential smoothing)',desc:'Predict the next values. Simple smoothing suits flat series, Holt adds a trend, Holt–Winters adds seasonality. Smoothing weights are fitted automatically. Hold out the last points to test the forecast honestly.',
  fields:[...tsF,{id:'meth',type:'sel',label:'Method',options:[['ses','Simple exponential smoothing (level)'],['holt','Holt (level + trend)'],['hw','Holt–Winters additive (level + trend + season)']],value:'holt'},{id:'m',type:'number',label:'Period (only for Holt–Winters)',value:12},{id:'h',type:'number',label:'Forecast this many steps ahead',value:12},{id:'ho',type:'number',label:'Hold out last N points to test (0 = none)',value:0}],
  run(v){
    const s=tsPrep(v),n=s.y.length,m=Math.round(v.m),ho=Math.max(0,Math.round(v.ho)),H=ho>0?ho:clamp(Math.round(v.h),1,500),nt=n-ho;
    need(nt>=(v.meth==='hw'?2*m:4),v.meth==='hw'?`Holt–Winters needs at least 2 full cycles (${2*m} values) to fit. Reduce the hold-out or the period.`:'Too few values to fit. Reduce the hold-out.');
    if(v.meth==='hw')need(m>=2&&m<=366,'Period must be a whole number from 2 to 366.');
    need(sd(s.y)>0,'The series is constant.');
    const tr=s.y.slice(0,nt),run=esFit(tr,v.meth,v.meth==='hw'?m:1),fc=esForecast(run,H),cnt=run.cnt,sig=Math.sqrt(run.sse/cnt);
    const [al,be,ga]=run.pr,pi=fc.map((_,i)=>{const h=i+1;let acc=1;for(let j=1;j<h;j++){let c=v.meth==='ses'?al:al*(1+j*be)+(v.meth==="hw"&&j%m===0?ga:0);acc+=c*c;}return 1.959964*sig*Math.sqrt(acc);});
    const fit=run.fit,err=tr.map((q,i)=>fit[i]===null?null:q-fit[i]).filter(q=>q!==null);
    const rmse=Math.sqrt(sum(err.map(e=>e*e))/err.length),mae=mean(err.map(Math.abs));
    let test=null;if(ho>0){const act=s.y.slice(nt),e=act.map((q,i)=>q-fc[i]);test={rmse:Math.sqrt(sum(e.map(x=>x*x))/e.length),mae:mean(e.map(Math.abs)),mape:act.every(q=>q!==0)?mean(act.map((q,i)=>Math.abs(e[i]/q)))*100:null};}
    return {kind:'fc',v,s,n,nt,run,fc,pi,rmse,mae,test,H,m,ho};
  }}
  ];
}
/* ---------- renderers ---------- */
const fN=x=>fmt(x,4);
function renderTwoWay(o){
  const {v,la,lb,cs,res,lev,sw,N}=o,an=esc(colName(v.a)),bn=esc(colName(v.b)),nm=s=>s==='A'?an:(s==='B'?bn:`${an} × ${bn}`),al=v.alpha;
  const rows=res.rows.map(r=>[nm(r.src),fN(r.ss),r.df,fN(r.ms),fN(r.F),{h:fmtP(r.p),c:r.p<al?'s':''},fmt(r.eta,3)]);
  rows.push(['Residuals',fN(res.sse),res.dfe,fN(res.mse),'','','']);
  const ix=v.inter?res.rows[2]:null,sigMain=res.rows.filter(r=>r.src!=='A×B'&&r.p<al).map(r=>nm(r.src));
  const cell=(i,j)=>cs[i][j].length?`${fN(mean(cs[i][j]))} <small>(n=${cs[i][j].length})</small>`:'—';
  const rowM=i=>fN(mean([].concat(...cs[i]))),colM=j=>fN(mean([].concat(...cs.map(r=>r[j]))));
  const verdict=ix&&ix.p<al?`The effect of ${an} depends on ${bn} (interaction p = ${fmtP(ix.p)}). Describe the cell means rather than the main effects alone.`:
    (sigMain.length?`Significant at α = ${al}: ${sigMain.join(' and ')}${v.inter?`. The interaction is not significant (p = ${fmtP(ix.p)}), so each factor's effect looks similar at every level of the other.`:'.'}`:`No factor reaches significance at α = ${al}${v.inter?`, and the interaction is not significant (p = ${fmtP(ix.p)})`:''}.`);
  const warn=[];
  if(!o.balanced)warn.push(`Group sizes are unequal, so Type ${v.type==='3'?'III':'II'} sums of squares are used. Types II and III can give different answers when an interaction is present.`);
  if(lev&&lev.p<.05)warn.push(`Spread differs between cells (Brown–Forsythe p = ${fmtP(lev.p)}). Treat p-values with caution, or transform the outcome.`);
  if(sw&&sw.p<.05)warn.push(`Residuals depart from normal (Shapiro–Wilk p = ${fmtP(sw.p)}). With small cells, results may be unreliable.`);
  return `<div class="card res"><div class="res-head"><div><div class="eyebrow">Result</div><h3>Two-way ANOVA: ${esc(colName(v.y))} by ${an} ${v.inter?'×':'+'} ${bn}</h3></div><span class="badge ${(ix&&ix.p<al)||sigMain.length?'sig':'ns'}">${(ix&&ix.p<al)||sigMain.length?'Effect found':'No significant effect'}</span></div>
  <div class="kpis"><div class="kpi"><span>Rows used</span><b>${N}</b></div><div class="kpi"><span>Cells</span><b>${la.length}×${lb.length}</b><em>${o.balanced?'balanced':'unbalanced'}</em></div><div class="kpi"><span>Model R²</span><b>${fmt(res.r2,3)}</b></div><div class="kpi"><span>Residual SD</span><b>${fmt(Math.sqrt(res.mse),4)}</b></div></div>
  ${tbl(['Source','Sum of squares','df','Mean square','F','p','Partial η²'],rows)}
  <div class="verdict ${(ix&&ix.p<al)||sigMain.length?'sig':''}"><p>${verdict}</p>${warn.map(w=>`<p class="muted" style="margin-top:4px">${w}</p>`).join('')}</div>
  <div><div class="eyebrow">Interaction plot · parallel lines mean no interaction</div>${chart(w=>linesSVG({x:la,cat:true,series:lb.map((l,j)=>({name:`${colName(v.b)} = ${l}`,y:la.map((_,i)=>cs[i][j].length?mean(cs[i][j]):null)})),xl:colName(v.a),yl:`Mean of ${colName(v.y)}`,label:'Interaction plot'},w))}</div>
  <h3>Cell means</h3>${tbl([`${an} ↓ / ${bn} →`,...lb.map(esc),'All'],la.map((l,i)=>[esc(l),...lb.map((_,j)=>cell(i,j)),rowM(i)]).concat([['All',...lb.map((_,j)=>colM(j)),fN(mean([].concat(...cs.flat())))]]))}
  <p class="note">For pairwise comparisons between groups, use the one-way ANOVA with Tukey on one factor, or combine both columns into one in the Data tab.</p></div>`;
}
function renderCronbach(o){
  const {res,ci,n,k,cols,v}=o,a=res.alpha,lab=a>=.9?'excellent':a>=.8?'good':a>=.7?'acceptable':a>=.6?'questionable':a>=.5?'poor':'unacceptable';
  const worse=res.items.map((q,i)=>[q,i]).filter(([q])=>isFinite(q.alphaDel)&&q.alphaDel>a+.005).map(([,i])=>esc(colName(cols[i])));
  const neg=res.items.map((q,i)=>[q,i]).filter(([q])=>q.rit<0).map(([,i])=>esc(colName(cols[i])));
  return `<div class="card res"><div class="res-head"><div><div class="eyebrow">Reliability</div><h3>Cronbach’s alpha for ${k} items</h3></div><span class="badge ${a>=.7?'ns':'sig'}">${lab}</span></div>
  <div class="kpis"><div class="kpi"><span>Cronbach’s α</span><b>${fmt(a,3)}</b></div><div class="kpi"><span>${fmt(v.lvl*100,3)}% CI</span><b>${fmt(ci[0],3)} to ${fmt(ci[1],3)}</b></div><div class="kpi"><span>Standardized α</span><b>${fmt(res.alphaStd,3)}</b></div><div class="kpi"><span>Mean inter-item r</span><b>${fmt(res.rbar,3)}</b></div><div class="kpi"><span>Respondents</span><b>${n}</b></div></div>
  ${tbl(['Item','Mean','Std. dev.','Corrected item–total r','α if item deleted'],res.items.map((q,i)=>[esc(colName(cols[i])),fN(q.mean),fN(q.sd),{h:fmt(q.rit,3),c:q.rit<.3?'s':''},isFinite(q.alphaDel)?{h:fmt(q.alphaDel,3),c:q.alphaDel>a+.005?'s':''}:'—']))}
  <div class="verdict ${a<.7?'sig':''}"><p>Alpha = ${fmt(a,3)} is ${lab}. Common rules of thumb: 0.7 or more is acceptable for research, 0.8 or more is good, above 0.95 may mean redundant items.</p>
  ${neg.length?`<p class="muted" style="margin-top:4px">Negative item–total correlation: ${neg.join(', ')}. These items may be reverse-coded. Flip them (for example with a “max + 1 − value” transform) and run again.</p>`:''}
  ${worse.length?`<p class="muted" style="margin-top:4px">Removing ${worse.join(', ')} would raise alpha (orange).</p>`:''}</div>
  <p class="note">Orange item–total values are below 0.30, so the item relates weakly to the rest of the scale. Alpha assumes the items measure one idea. It does not prove they do.</p></div>`;
}
function renderPCA(o){
  const {fit,names,v,cols,rowsIdx}=o,p=fit.p,cum=[];let c=0;fit.explained.forEach(e=>{c+=e;cum.push(c);});
  const kais=fit.useCorr?fit.values.filter(l=>l>=1).length:null,n80=cum.findIndex(x=>x>=.8)+1,nShow=Math.min(p,5);
  ADV_ST.pca={fit,rowsIdx,keep:Math.max(2,Math.min(p,kais||2))};
  const ld=(j,q)=>fit.useCorr?fit.vectors[q][j]*Math.sqrt(fit.values[q]):fit.vectors[q][j];
  const grp=v.col>=0?v.col:null;let gi=null,gn=null;
  if(grp!==null){const lv=levelsOf(grp);if(lv.length<=8){const mp=new Map(lv.map((l,i)=>[l,i]));gi=rowsIdx.map(r=>{const q=DS.cols[grp].cat[r];return q===null?-1:mp.get(q);});gn=lv;}}
  const okp=gi?gi.map((q,i)=>q>=0?i:-1).filter(i=>i>=0):null;
  const pcts=q=>fmt(fit.explained[q]*100,3);
  return `<div class="card res"><div class="res-head"><div><div class="eyebrow">Result</div><h3>PCA of ${p} columns</h3></div><span class="badge ns">${fit.useCorr?'correlation matrix':'covariance matrix'}</span></div>
  <div class="kpis"><div class="kpi"><span>Rows used</span><b>${fit.n}</b></div><div class="kpi"><span>PC1 explains</span><b>${pcts(0)}%</b></div><div class="kpi"><span>PC1 + PC2</span><b>${fmt(cum[1]*100,3)}%</b></div><div class="kpi"><span>Components for 80%</span><b>${n80}</b></div>${kais!==null?`<div class="kpi"><span>Eigenvalue ≥ 1 (Kaiser)</span><b>${kais}</b></div>`:''}</div>
  ${tbl(['Component','Eigenvalue','% of variance','Cumulative %'],fit.values.map((l,q)=>[`PC${q+1}`,fN(l),fmt(fit.explained[q]*100,4),fmt(cum[q]*100,4)]))}
  <div><div class="eyebrow">Scree plot · look for the elbow${fit.useCorr?'; the dashed line is eigenvalue = 1':''}</div>${chart(w=>linesSVG({x:fit.values.map((_,q)=>`PC${q+1}`),cat:true,series:[{name:'Eigenvalue',y:fit.values}],hline:fit.useCorr?1:null,yl:'Eigenvalue',label:'Scree plot'},w))}</div>
  <h3>${fit.useCorr?'Loadings (correlation of each column with the component)':'Component weights (eigenvectors)'}</h3>
  <div class="tw"><table class="tbl heat"><thead><tr><th></th>${Array.from({length:nShow},(_,q)=>`<th>PC${q+1}</th>`).join('')}</tr></thead><tbody>${names.map((nm,j)=>`<tr><td>${esc(nm)}</td>${Array.from({length:nShow},(_,q)=>heatCell(ld(j,q))).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="note">Teal = positive, orange = negative. Columns with large values (about 0.5 or more) on a component drive it. Component signs are arbitrary.</p>
  <div><div class="eyebrow">Scores on the first two components${gn?' · shapes and colors show '+esc(colName(grp)):''}</div>${chart(w=>gn?groupScatterSVG({x:okp.map(i=>fit.scores[0][i]),y:okp.map(i=>fit.scores[1][i]),g:okp.map(i=>gi[i]),names:gn,xl:`PC1 (${pcts(0)}%)`,yl:`PC2 (${pcts(1)}%)`},w):scatterSVG({x:fit.scores[0],y:fit.scores[1],xl:`PC1 (${pcts(0)}%)`,yl:`PC2 (${pcts(1)}%)`,line:{b0:0,b1:0}},w))}</div>
  <div class="adv-act"><button class="btn" data-adv="pca-add" type="button">Add ${ADV_ST.pca.keep} component scores as columns</button></div></div>`;
}
function renderKM(o){
  const {v,cols,res,n,tss,elbow,sil,sizes,centers,proj}=o,k=v.k,between=1-res.wcss/tss,gi=res.lab,names=Array.from({length:k},(_,c)=>`Cluster ${c+1}`);
  ADV_ST.km={res,rowsIdx:o.rowsIdx,k};
  const q=sil.mean>.7?'strong':sil.mean>.5?'reasonable':sil.mean>.25?'weak':'no real structure';
  return `<div class="card res"><div class="res-head"><div><div class="eyebrow">Result</div><h3>k-means with k = ${k}</h3></div><span class="badge ${sil.mean>.25?'ns':'sig'}">${q} clusters</span></div>
  <div class="kpis"><div class="kpi"><span>Rows clustered</span><b>${n}</b></div><div class="kpi"><span>Silhouette</span><b>${fmt(sil.mean,3)}</b><em>${sil.sampled?`on ${sil.sampled} sampled rows · `:''}−1 to 1, higher = better</em></div><div class="kpi"><span>Variance between clusters</span><b>${fmt(between*100,3)}%</b></div><div class="kpi"><span>Within-cluster SS</span><b>${fN(res.wcss)}</b></div></div>
  ${tbl(['Cluster','Rows','Share',...cols.map(i=>`Mean ${esc(colName(i))}`),'Silhouette'],Array.from({length:k},(_,c)=>[`<b>${c+1}</b>`,sizes[c],fmt(sizes[c]/n*100,3)+'%',...centers[c].map(fN),fmt(sil.per[c],3)]))}
  <div><div class="eyebrow">${proj.pc?'Clusters on the first two principal components of your columns':'Clusters'} · shape and color mark the cluster, rings mark centers</div>${chart(w=>groupScatterSVG({x:proj.x,y:proj.y,g:gi,names,xl:proj.xl,yl:proj.yl,centers:proj.cx.map((x,c)=>[x,proj.cy[c]])},w))}</div>
  ${elbow.length>=3?`<div><div class="eyebrow">Elbow chart · pick k where the curve stops dropping steeply</div>${chart(w=>linesSVG({x:elbow.map((_,i)=>i+1),series:[{name:'Within-cluster SS',y:elbow}],vline:k,xl:'Number of clusters k',yl:'Within-cluster SS',label:'Elbow chart'},w))}</div>`:''}
  <p class="note">Clusters are found by distance, so they appear even in random data. A silhouette below 0.25 means the groups overlap a lot. ${v.sc?'Columns were standardized so each counts equally.':'Columns were not standardized, so large-valued columns dominate.'} ${o.restarts} random starts, seed ${Math.max(1,Math.floor(v.seed)||1)}.</p>
  <div class="adv-act"><button class="btn" data-adv="km-add" type="button">Add cluster labels as a column</button></div></div>`;
}
function renderDecomp(o){
  const {s,m,mult,d,Ft,Fs}=o,n=s.y.length,x=s.t,nm=esc(s.name);
  const panel=(arr,lab,col,hl)=>chart(w=>linesSVG({x,series:[{name:lab,y:arr,color:col}],yl:lab,h:Math.round(clamp(w*.34,120,170)),dots:false,hline:hl,label:lab},w));
  return `<div class="card res"><div class="res-head"><div><div class="eyebrow">Decomposition</div><h3>${nm}: trend, season (${m}) and remainder</h3></div><span class="badge ns">${mult?'multiplicative':'additive'}</span></div>
  <div class="kpis"><div class="kpi"><span>Values</span><b>${n}</b></div><div class="kpi"><span>Cycles</span><b>${fmt(n/m,3)}</b></div>${Ft!==null?`<div class="kpi"><span>Trend strength</span><b>${fmt(Ft,3)}</b><em>0 to 1</em></div><div class="kpi"><span>Seasonal strength</span><b>${fmt(Fs,3)}</b><em>0 to 1</em></div>`:''}</div>
  ${s.dropped?`<p class="note">${s.dropped} row${s.dropped>1?'s':''} with a missing value ${s.dropped>1?'were':'was'} skipped.</p>`:''}
  ${!s.ordered?'<p class="note">Rows are treated as being in time order. Use “Time order” to sort by a column.</p>':''}
  <div><div class="eyebrow">Observed</div>${panel(s.y,'Observed',0)}</div>
  <div><div class="eyebrow">Trend (centered moving average)</div>${panel(d.trend,'Trend',2)}</div>
  <div><div class="eyebrow">Seasonal pattern</div>${panel(d.seasonal,'Seasonal',1,mult?1:0)}</div>
  <div><div class="eyebrow">Remainder</div>${panel(d.resid,'Remainder',3,mult?1:0)}</div>
  <h3>Seasonal figure (one cycle)</h3>${tbl(['Position in cycle',...d.figure.map((_,i)=>String(i+1))],[[mult?'Ratio':'Effect',...d.figure.map(q=>fmt(q,3))]])}
  <p class="note">The trend is missing for the first and last half-cycle because a centered average needs data on both sides.${Ft!==null?' Strength values near 1 mean the component dominates the series.':''}</p></div>`;
}
function renderACF(o){
  const {s,n,L,r,pa,lbs,bound,diff}=o,sig=r.filter(q=>Math.abs(q)>bound).length,nm=esc(s.name),last=lbs[lbs.length-1];
  return `<div class="card res"><div class="res-head"><div><div class="eyebrow">Autocorrelation</div><h3>${nm}${diff?' (differenced)':''}</h3></div><span class="badge ${last.p<.05?'sig':'ns'}">${last.p<.05?'Not random noise':'Looks like noise'}</span></div>
  <div class="kpis"><div class="kpi"><span>Values</span><b>${n}</b></div><div class="kpi"><span>Lags shown</span><b>${L}</b></div><div class="kpi"><span>Lag-1 autocorrelation</span><b>${fmt(r[0],3)}</b></div><div class="kpi"><span>Outside the band</span><b>${sig}</b><em>of ${L} lags</em></div></div>
  <div><div class="eyebrow">Autocorrelation (ACF) · orange stems pass ±${fmt(bound,3)}</div>${chart(w=>stemSVG({vals:r,bound,sym:true,xl:'Lag',yl:'ACF',label:'ACF'},w))}</div>
  <div><div class="eyebrow">Partial autocorrelation (PACF)</div>${chart(w=>stemSVG({vals:pa,bound,sym:true,xl:'Lag',yl:'PACF',label:'PACF'},w))}</div>
  ${tbl(['Lags tested','Ljung–Box Q','p'],lbs.map(q=>[q.h,fN(q.Q),{h:fmtP(q.p),c:q.p<.05?'s':''}]))}
  <div class="verdict ${last.p<.05?'sig':''}"><p>${last.p<.05?`The values are related to earlier values (Ljung–Box p ${fmtP(last.p)} up to lag ${last.h}). A slowly fading ACF suggests a trend, spikes at a fixed spacing suggest seasonality. Try “Difference once”, or use the forecast tool.`:`No significant autocorrelation (Ljung–Box p = ${fmtP(last.p)}). The series behaves like random noise around its mean.`}</p></div>
  ${s.ordered?'':'<p class="note">Rows are treated as being in time order.</p>'}</div>`;
}
function renderForecast(o){
  const {v,s,n,nt,run,fc,pi,rmse,mae,test,H,m,ho}=o,meth={ses:'Simple exponential smoothing',holt:'Holt linear trend',hw:'Holt–Winters additive'}[v.meth],[al,be,ga]=run.pr;
  const x=[];for(let i=0;i<n+(ho?0:H);i++)x.push(i<n?s.t[i]:s.t[n-1]+(i-n+1)*((s.t[n-1]-s.t[0])/Math.max(1,n-1)||1));
  const L=x.length,obs=Array.from({length:L},(_,i)=>i<n?s.y[i]:null),fitS=Array.from({length:L},(_,i)=>(i<nt&&run.fit[i]!==null)?run.fit[i]:null),fcS=Array.from({length:L},(_,i)=>(i>=nt&&i-nt<H)?fc[i-nt]:null),lo=fcS.map((q,i)=>q===null?null:q-pi[i-nt]),hi=fcS.map((q,i)=>q===null?null:q+pi[i-nt]);
  const stepX=i=>x[nt+i];
  return `<div class="card res"><div class="res-head"><div><div class="eyebrow">Forecast</div><h3>${esc(s.name)}: ${meth}</h3></div><span class="badge ns">${ho?'hold-out test':H+' steps ahead'}</span></div>
  <div class="kpis"><div class="kpi"><span>α (level)</span><b>${fmt(al,3)}</b></div>${v.meth!=='ses'?`<div class="kpi"><span>β (trend)</span><b>${fmt(be,3)}</b></div>`:''}${v.meth==='hw'?`<div class="kpi"><span>γ (season)</span><b>${fmt(ga,3)}</b></div>`:''}<div class="kpi"><span>Fit RMSE</span><b>${fN(rmse)}</b></div><div class="kpi"><span>Fit MAE</span><b>${fN(mae)}</b></div></div>
  ${test?`<div class="verdict"><p><b>Hold-out test (last ${ho} points):</b> RMSE ${fN(test.rmse)}, MAE ${fN(test.mae)}${test.mape!==null?`, MAPE ${fmt(test.mape,3)}%`:''}. Compare these with the fit errors above. Much larger test errors mean the model does not generalize.</p></div>`:''}
  <div><div class="eyebrow">${ho?'Held-out actual values vs forecast':'Observed, fitted and forecast'} · shaded = approximate 95% prediction interval</div>${chart(w=>linesSVG({x,series:[{name:'Observed',y:obs,color:0},{name:'Fitted',y:fitS,color:0,dash:true,thin:true,nodots:true},{name:'Forecast',y:fcS,color:1}],band:{lo,hi},vline:x[nt-1],dots:false,xl:s.ordered?colName(v.ord):'Observation',yl:s.name,label:'Forecast chart'},w))}</div>
  ${tbl([s.ordered?'Time':'Step','Forecast','Lower 95%','Upper 95%',...(ho?['Actual']:[])],fc.map((q,i)=>[fmt(stepX(i),5),fN(q),fN(q-pi[i]),fN(q+pi[i]),...(ho?[fN(s.y[nt+i])]:[])]).slice(0,60))}
  <p class="note">Smoothing weights come from minimizing squared one-step errors. Intervals are approximate and assume normal, uncorrelated errors, so treat them as a guide. Forecasts further ahead are less certain. Rows are treated as evenly spaced in time.</p></div>`;
}
function renderAdv(o){
  return o.kind==='tw'?renderTwoWay(o):o.kind==='cr'?renderCronbach(o):o.kind==='pca'?renderPCA(o):o.kind==='km'?renderKM(o):o.kind==='dc'?renderDecomp(o):o.kind==='ac'?renderACF(o):renderForecast(o);
}
function invalidateExcept(keep){DATA_PANELS.forEach(id=>{if(id!==keep)delete $('#p-'+id).dataset.ready;});chipUpdate();}
BUILD.adv=function(){
  const specs=mkADV(),pn=$('#p-adv');
  pn.innerHTML=labShell('a','Advanced analysis','Two-way ANOVA, scale reliability, PCA, clustering and time-series tools. Pick a method and the result updates as you change columns.',specs,true).replace('<span class="lbl">Test</span>','<span class="lbl">Method</span>');
  makeLab('a',specs,renderAdv);
  if(!pn.dataset.wired){pn.dataset.wired='1';
    pn.addEventListener('click',e=>{
      const b=e.target.closest('[data-adv]');if(!b)return;
      try{
        if(b.dataset.adv==='pca-add'){const st=ADV_ST.pca;need(st,'Run a PCA first.');pushUndo();const names=[];
          for(let q=0;q<st.keep;q++){const arr=new Array(DS.n).fill(null);st.rowsIdx.forEach((r,i)=>{arr[r]=st.fit.scores[q][i];});names.push(addColumn(`PC${q+1}`,arr));}
          DS.log.push(`Added principal component scores ${names.join(', ')}.`);invalidateExcept('adv');toast(`Added ${names.join(', ')} to your data. They are numeric columns you can use anywhere.`);}
        else if(b.dataset.adv==='km-add'){const st=ADV_ST.km;need(st,'Run k-means first.');pushUndo();const arr=new Array(DS.n).fill('');st.rowsIdx.forEach((r,i)=>{arr[r]='C'+(st.res.lab[i]+1);});
          DS.body.forEach((r,i)=>r.push(arr[i]));let nm=`cluster_k${st.k}`,q=2;while(DS.cols.some(c=>c.name===nm))nm=`cluster_k${st.k}_${q++}`;
          const col=makeCol(nm,arr,DS.delim);col.type='cat';applyType(col,DS.delim);DS.cols.push(col);DS.log.push(`Added cluster labels ${nm} (k-means, k = ${st.k}).`);invalidateExcept('adv');toast(`Added the category column ${nm}. Use it as a group in tests and charts.`);}
      }catch(err){toast(err.message);}
    });
  }
};

