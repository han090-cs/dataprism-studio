function applyType(col,delim){
  col.num=col.raw.map(v=>isMissing(v)?null:parseNum(v,delim));
  col.cat=col.raw.map(v=>isMissing(v)?null:v);
  col.missing=col.type==='num'?col.num.filter(v=>v===null).length:col.cat.filter(v=>v===null).length;
}
function makeCol(name,raw,delim){
  const present=raw.filter(v=>!isMissing(v));
  const numeric=present.filter(v=>parseNum(v,delim)!==null).length;
  const col={name,raw,type:(present.length&&numeric/present.length>=0.9)?'num':'cat',uniq:new Set(present).size};
  applyType(col,delim);return col;
}
function buildDataset(name,text,forceHeader,parsed){
  const {rows,delim}=parsed||parseCSV(text);
  need(rows.length>=2,'The file needs a header row and at least one data row.');
  const notes=[];let hdr=rows[0].map(h=>h.trim()),data=rows.slice(1);
  if(!forceHeader&&rows.length>=3&&hdr.every(h=>h!==''&&parseNum(h,delim)!==null)){
    hdr=hdr.map((_,i)=>'column_'+(i+1));data=rows;
    notes.push('The first row was all numbers, so it was treated as data and the columns are named column_1, column_2, … Rename them in the Data tab.');
  }
  const width=hdr.length,cnt=new Map();data.forEach(r=>cnt.set(r.length,(cnt.get(r.length)||0)+1));
  const lens=[...cnt.entries()].filter(([l,c])=>l>width&&c>=Math.max(2,Math.ceil(data.length*.02))).map(([l])=>l);
  if(lens.length){
    const maxL=Math.max(...lens),plus1=data.filter(r=>r.length===width+1).length;
    if(plus1>=data.length*.9){hdr=['row_id',...hdr];notes.push('Every data row had one more cell than the header, so a first column named row_id was added.');}
    else{for(let i=width;i<maxL;i++)hdr.push('column_'+(i+1));notes.push('Some rows had more cells than the header, so extra columns were added.');}
  }
  const seen={},headers=hdr.map((h,i)=>h||('column_'+(i+1))).map(h=>{if(seen[h]){seen[h]++;return h+'_'+seen[h];}seen[h]=1;return h;});
  const body=data.map(r=>{const o=r.slice(0,headers.length).map(c=>c.trim());while(o.length<headers.length)o.push('');return o;});
  return {name,delim,n:body.length,body,cols:headers.map((h,j)=>makeCol(h,body.map(r=>r[j]),delim)),pre:notes};
}
const numCols=()=>DS.cols.map((c,i)=>c.type==='num'?i:-1).filter(i=>i>=0);
const grpCols=()=>DS.cols.map((c,i)=>(c.uniq>=2&&c.uniq<=30)?i:-1).filter(i=>i>=0);
const catCols=()=>DS.cols.map((c,i)=>(c.type==='cat'&&c.uniq>=2&&c.uniq<=10)?i:-1).filter(i=>i>=0);
const colName=i=>DS.cols[i].name;
const numVals=i=>DS.cols[i].num.filter(v=>v!==null);
function levelsOf(gi){
  const set=Array.from(new Set(DS.cols[gi].cat.filter(v=>v!==null)));
  return set.every(v=>parseNum(v,DS.delim)!==null)?set.sort((a,b)=>parseNum(a,DS.delim)-parseNum(b,DS.delim)):set.sort((a,b)=>a.localeCompare(b));
}
function byGroup(vi,gi){
  const m=new Map(),V=DS.cols[vi].num,G=DS.cols[gi].cat;
  for(let r=0;r<DS.n;r++){if(V[r]===null||G[r]===null)continue;if(!m.has(G[r]))m.set(G[r],[]);m.get(G[r]).push(V[r]);}
  return m;
}
function pairVals(i,j){
  const A=DS.cols[i].num,B=DS.cols[j].num,x=[],y=[];
  for(let r=0;r<DS.n;r++){if(A[r]!==null&&B[r]!==null){x.push(A[r]);y.push(B[r]);}}
  return [x,y];
}
function contingency(a,b){
  const A=DS.cols[a].cat,B=DS.cols[b].cat,ra=levelsOf(a),cb=levelsOf(b);
  const ia=new Map(ra.map((l,i)=>[l,i])),ib=new Map(cb.map((l,i)=>[l,i]));
  const t=ra.map(()=>cb.map(()=>0));
  for(let r=0;r<DS.n;r++){if(A[r]===null||B[r]===null)continue;t[ia.get(A[r])][ib.get(B[r])]++;}
  return {t,ra,cb};
}
function chiSq(t){
  const R=t.length,C=t[0].length,rs=t.map(r=>sum(r)),cs=t[0].map((_,j)=>sum(t.map(r=>r[j]))),N=sum(rs);
  const E=t.map((r,i)=>r.map((_,j)=>rs[i]*cs[j]/N));let x2=0,minE=Infinity;
  for(let i=0;i<R;i++)for(let j=0;j<C;j++){if(E[i][j]>0)x2+=(t[i][j]-E[i][j])**2/E[i][j];minE=Math.min(minE,E[i][j]);}
  const df=(R-1)*(C-1);
  return {x2,df,p:chi2Sf(x2,df),E,N,V:Math.sqrt(x2/(N*Math.min(R-1,C-1))),minE};
}

/* ================= TESTS (math) ================= */
const pT=(t,df,alt)=>alt==='two'?betainc(df/(df+t*t),df/2,.5):(alt==='greater'?tSf(t,df):tCdf(t,df));
const pZ=(z,alt)=>alt==='two'?2*normSf(Math.abs(z)):(alt==='greater'?normSf(z):normCdf(z));
function welch(a,b,pooled){
  const n1=a.length,n2=b.length,m1=mean(a),m2=mean(b),v1=vari(a),v2=vari(b);
  const sp=Math.sqrt(((n1-1)*v1+(n2-1)*v2)/(n1+n2-2));let se,df;
  if(pooled){se=sp*Math.sqrt(1/n1+1/n2);df=n1+n2-2;}
  else{const q1=v1/n1,q2=v2/n2;se=Math.sqrt(q1+q2);df=(q1+q2)**2/(q1*q1/(n1-1)+q2*q2/(n2-1));}
  return {n1,n2,m1,m2,v1,v2,se,df,t:(m1-m2)/se,diff:m1-m2,d:(m1-m2)/sp};
}
function anova(groups){
  const k=groups.length,N=sum(groups.map(g=>g.length)),grand=sum(groups.map(g=>sum(g)))/N;
  const ssb=sum(groups.map(g=>g.length*(mean(g)-grand)**2)),ssw=sum(groups.map(g=>{const m=mean(g);return sum(g.map(x=>(x-m)**2));}));
  const df1=k-1,df2=N-k;need(df2>0,'Not enough observations for ANOVA.');
  const F=(ssb/df1)/(ssw/df2);
  return {k,N,ssb,ssw,df1,df2,F,p:isFinite(F)?fSf(F,df1,df2):0,eta2:ssb/(ssb+ssw)};
}
function wilson(x,n,z){const p=x/n,den=1+z*z/n,c=(p+z*z/(2*n))/den,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/den;return [Math.max(0,c-h),Math.min(1,c+h)];}
function regress(x,y){
  const n=x.length,mx=mean(x),my=mean(y);let sxx=0,sxy=0,syy=0;
  for(let i=0;i<n;i++){const dx=x[i]-mx,dy=y[i]-my;sxx+=dx*dx;sxy+=dx*dy;syy+=dy*dy;}
  need(sxx>0,'X has no variation.');
  const b1=sxy/sxx,b0=my-b1*mx,res=y.map((v,i)=>v-(b0+b1*x[i])),sse=sum(res.map(r=>r*r)),df=n-2,s2=sse/df;
  const se1=Math.sqrt(s2/sxx),se0=Math.sqrt(s2*(1/n+mx*mx/sxx)),r2=syy>0?1-sse/syy:NaN;
  return {n,mx,my,sxx,syy,b0,b1,res,sse,df,s:Math.sqrt(s2),se0,se1,r2,adj:1-(1-r2)*(n-1)/df,t1:b1/se1,t0:b0/se0,p1:betainc(df/(df+(b1/se1)**2),df/2,.5),p0:betainc(df/(df+(b0/se0)**2),df/2,.5)};
}
function nullSpec(pl){
  const key=pl.dist==='z'?'normal':pl.dist,D=DISTS[key],p=pl.dist==='z'?{mu:0,sigma:1}:pl.params,s=pl.stat;let shades,range;
  if(pl.dist==='t'||pl.dist==='z'){
    const R=Math.max(4,Math.abs(s)*1.15);range=[-R,R];
    shades=pl.alt==='two'?[[-Infinity,-Math.abs(s)],[Math.abs(s),Infinity]]:(pl.alt==='greater'?[[s,Infinity]]:[[-Infinity,s]]);
  }else{
    range=[0,Math.max(D.inv(.995,p),s*1.15)];
    shades=pl.alt==='left'?[[0,s]]:[[s,Infinity]];
  }
  return {D,p,range,shades,marks:[s]};
}

/* ================= DISTRIBUTIONS ================= */
function logChoose(n,k){return lgamma(n+1)-lgamma(k+1)-lgamma(n-k+1);}
const DISTS={
  normal:{label:'Normal',cont:true,params:[{k:'mu',l:'Mean μ',v:0},{k:'sigma',l:'Std. deviation σ',v:1}],
    valid:p=>p.sigma>0?'':'σ must be positive.',pdf:(x,p)=>normPdf((x-p.mu)/p.sigma)/p.sigma,cdf:(x,p)=>normCdf((x-p.mu)/p.sigma),sf:(x,p)=>normSf((x-p.mu)/p.sigma),
    inv:(q,p)=>p.mu+p.sigma*normInv(q),mean:p=>p.mu,vr:p=>p.sigma**2,support:p=>[p.mu-4.2*p.sigma,p.mu+4.2*p.sigma]},
  t:{label:"Student's t",cont:true,params:[{k:'df',l:'Degrees of freedom',v:10}],
    valid:p=>p.df>0?'':'df must be positive.',pdf:(x,p)=>Math.exp(lgamma((p.df+1)/2)-lgamma(p.df/2))/Math.sqrt(p.df*Math.PI)*Math.pow(1+x*x/p.df,-(p.df+1)/2),
    cdf:(x,p)=>tCdf(x,p.df),sf:(x,p)=>tSf(x,p.df),inv:(q,p)=>tInv(q,p.df),mean:p=>p.df>1?0:NaN,vr:p=>p.df>2?p.df/(p.df-2):Infinity,support:p=>{const R=p.df<3?12:p.df<10?6:4.5;return [-R,R];}},
  chisq:{label:'Chi-square χ²',cont:true,params:[{k:'df',l:'Degrees of freedom',v:4}],
    valid:p=>p.df>0?'':'df must be positive.',pdf:(x,p)=>x<=0?(p.df<2?Infinity:(p.df===2?.5:0)):Math.exp((p.df/2-1)*Math.log(x)-x/2-(p.df/2)*Math.LN2-lgamma(p.df/2)),
    cdf:(x,p)=>chi2Cdf(x,p.df),sf:(x,p)=>chi2Sf(x,p.df),inv:(q,p)=>chi2Inv(q,p.df),mean:p=>p.df,vr:p=>2*p.df,support:p=>[0,chi2Inv(.999,p.df)]},
  f:{label:'F',cont:true,params:[{k:'d1',l:'Numerator df',v:3},{k:'d2',l:'Denominator df',v:20}],
    valid:p=>(p.d1>0&&p.d2>0)?'':'Both df must be positive.',
    pdf:(x,p)=>x<=0?(p.d1<2?Infinity:(p.d1===2?1:0)):Math.exp(.5*(p.d1*Math.log(p.d1*x)+p.d2*Math.log(p.d2)-(p.d1+p.d2)*Math.log(p.d1*x+p.d2))-Math.log(x)-(lgamma(p.d1/2)+lgamma(p.d2/2)-lgamma((p.d1+p.d2)/2))),
    cdf:(x,p)=>fCdf(x,p.d1,p.d2),sf:(x,p)=>fSf(x,p.d1,p.d2),inv:(q,p)=>invCont(x=>fCdf(x,p.d1,p.d2),q,0,10),mean:p=>p.d2>2?p.d2/(p.d2-2):NaN,
    vr:p=>p.d2>4?2*p.d2**2*(p.d1+p.d2-2)/(p.d1*(p.d2-2)**2*(p.d2-4)):Infinity,support:p=>[0,invCont(x=>fCdf(x,p.d1,p.d2),.99,0,10)]},
  exp:{label:'Exponential',cont:true,params:[{k:'rate',l:'Rate λ',v:1}],
    valid:p=>p.rate>0?'':'λ must be positive.',pdf:(x,p)=>x<0?0:p.rate*Math.exp(-p.rate*x),cdf:(x,p)=>x<0?0:1-Math.exp(-p.rate*x),inv:(q,p)=>-Math.log(1-q)/p.rate,
    mean:p=>1/p.rate,vr:p=>1/p.rate**2,support:p=>[0,-Math.log(.001)/p.rate]},
  unif:{label:'Uniform',cont:true,params:[{k:'a',l:'Minimum a',v:0},{k:'b',l:'Maximum b',v:1}],
    valid:p=>p.b>p.a?'':'b must be greater than a.',pdf:(x,p)=>(x>=p.a&&x<=p.b)?1/(p.b-p.a):0,cdf:(x,p)=>clamp((x-p.a)/(p.b-p.a),0,1),inv:(q,p)=>p.a+q*(p.b-p.a),
    mean:p=>(p.a+p.b)/2,vr:p=>(p.b-p.a)**2/12,support:p=>{const w=p.b-p.a;return [p.a-.15*w,p.b+.15*w];}},
  binom:{label:'Binomial',cont:false,params:[{k:'n',l:'Trials n',v:20},{k:'p',l:'Success prob. p',v:0.4}],
    valid:p=>(Number.isInteger(p.n)&&p.n>=1&&p.n<=100000)?((p.p>=0&&p.p<=1)?'':'p must be between 0 and 1.'):'n must be a whole number from 1 to 100000.',
    pdf:(k,p)=>(k<0||k>p.n||k!==Math.floor(k))?0:(p.p===0?(k===0?1:0):(p.p===1?(k===p.n?1:0):Math.exp(logChoose(p.n,k)+k*Math.log(p.p)+(p.n-k)*Math.log(1-p.p)))),
    cdf:(k,p)=>{if(k<0)return 0;if(k>=p.n)return 1;let s=0;for(let i=0;i<=Math.floor(k);i++)s+=DISTS.binom.pdf(i,p);return Math.min(1,s);},
    mean:p=>p.n*p.p,vr:p=>p.n*p.p*(1-p.p),support:p=>{const m=p.n*p.p,s=Math.sqrt(p.n*p.p*(1-p.p));return [Math.max(0,Math.floor(m-5*s)),Math.min(p.n,Math.ceil(m+5*s))];}},
  pois:{label:'Poisson',cont:false,params:[{k:'lam',l:'Mean λ',v:4}],
    valid:p=>(p.lam>0&&p.lam<=100000)?'':'λ must be between 0 and 100000.',
    pdf:(k,p)=>(k<0||k!==Math.floor(k))?0:Math.exp(-p.lam+k*Math.log(p.lam)-lgamma(k+1)),
    cdf:(k,p)=>{if(k<0)return 0;let s=0;for(let i=0;i<=Math.floor(k);i++)s+=DISTS.pois.pdf(i,p);return Math.min(1,s);},
    mean:p=>p.lam,vr:p=>p.lam,support:p=>[Math.max(0,Math.floor(p.lam-5*Math.sqrt(p.lam))),Math.ceil(p.lam+5*Math.sqrt(p.lam)+3)]}
};
function discInv(D,q,p){const hi=D.support(p)[1]*2+10;for(let k=0;k<=hi;k++)if(D.cdf(k,p)>=q-1e-12)return k;return hi;}

