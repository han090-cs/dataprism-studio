/* ================= MATH LIBRARY (pure functions) ================= */
function lgamma(x){
  if(x<0.5) return Math.log(Math.PI/Math.abs(Math.sin(Math.PI*x)))-lgamma(1-x);
  const g=7,c=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
  x-=1; let a=c[0]; const t=x+g+0.5;
  for(let i=1;i<g+2;i++) a+=c[i]/(x+i);
  return 0.5*Math.log(2*Math.PI)+(x+0.5)*Math.log(t)-t+Math.log(a);
}
function gser(a,x){let ap=a,del=1/a,s=del;for(let n=0;n<2000;n++){ap+=1;del*=x/ap;s+=del;if(Math.abs(del)<Math.abs(s)*1e-16)break;}return s*Math.exp(-x+a*Math.log(x)-lgamma(a));}
function gcf(a,x){const FP=1e-300;let b=x+1-a,c=1/FP,d=1/b,h=d;for(let i=1;i<2000;i++){const an=-i*(i-a);b+=2;d=an*d+b;if(Math.abs(d)<FP)d=FP;c=b+an/c;if(Math.abs(c)<FP)c=FP;d=1/d;const del=d*c;h*=del;if(Math.abs(del-1)<1e-16)break;}return Math.exp(-x+a*Math.log(x)-lgamma(a))*h;}
const gammaP=(a,x)=>x<=0?0:(x<a+1?gser(a,x):1-gcf(a,x));
const gammaQ=(a,x)=>x<=0?1:(x<a+1?1-gser(a,x):gcf(a,x));
const erfc=x=>x>=0?gammaQ(.5,x*x):1+gammaP(.5,x*x);
const normCdf=z=>0.5*erfc(-z/Math.SQRT2);
const normSf=z=>0.5*erfc(z/Math.SQRT2);
const normPdf=z=>Math.exp(-z*z/2)/Math.sqrt(2*Math.PI);
function normInv(p){
  if(p<=0)return -Infinity; if(p>=1)return Infinity;
  const a=[-3.969683028665376e+01,2.209460984245205e+02,-2.759285104469687e+02,1.383577518672690e+02,-3.066479806614716e+01,2.506628277459239e+00];
  const b=[-5.447609879822406e+01,1.615858368580409e+02,-1.556989798598866e+02,6.680131188771972e+01,-1.328068155288572e+01];
  const c=[-7.784894002430293e-03,-3.223964580411365e-01,-2.400758277161838e+00,-2.549732539343734e+00,4.374664141464968e+00,2.938163982698783e+00];
  const d=[7.784695709041462e-03,3.224671290700398e-01,2.445134137142996e+00,3.754408661907416e+00];
  let x; const pl=0.02425;
  if(p<pl){const q=Math.sqrt(-2*Math.log(p));x=(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);}
  else if(p<=1-pl){const q=p-0.5,r=q*q;x=(((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);}
  else{const q=Math.sqrt(-2*Math.log(1-p));x=-(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);}
  const e=normCdf(x)-p,u=e*Math.sqrt(2*Math.PI)*Math.exp(x*x/2);
  return x-u/(1+x*u/2);
}
function betacf(a,b,x){
  const FP=1e-300,qab=a+b,qap=a+1,qam=a-1;let c=1,d=1-qab*x/qap;if(Math.abs(d)<FP)d=FP;d=1/d;let h=d;
  for(let m=1;m<=2000;m++){
    const m2=2*m;let aa=m*(b-m)*x/((qam+m2)*(a+m2));
    d=1+aa*d;if(Math.abs(d)<FP)d=FP;c=1+aa/c;if(Math.abs(c)<FP)c=FP;d=1/d;h*=d*c;
    aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2));
    d=1+aa*d;if(Math.abs(d)<FP)d=FP;c=1+aa/c;if(Math.abs(c)<FP)c=FP;d=1/d;
    const del=d*c;h*=del;if(Math.abs(del-1)<1e-15)break;
  }
  return h;
}
function betainc(x,a,b){
  if(x<=0)return 0;if(x>=1)return 1;
  const bt=Math.exp(lgamma(a+b)-lgamma(a)-lgamma(b)+a*Math.log(x)+b*Math.log(1-x));
  return x<(a+1)/(a+b+2)?bt*betacf(a,b,x)/a:1-bt*betacf(b,a,1-x)/b;
}
function invCont(cdf,q,lo,hi){
  let i=0;while(cdf(hi)<q&&i++<300)hi=hi*2+1;
  i=0;while(cdf(lo)>q&&i++<300)lo=lo*2-1;
  for(let k=0;k<200;k++){const mid=(lo+hi)/2;if(cdf(mid)<q)lo=mid;else hi=mid;}
  return (lo+hi)/2;
}
function tCdf(t,df){const h=0.5*betainc(df/(df+t*t),df/2,.5);return t>0?1-h:h;}
const tSf=(t,df)=>tCdf(-t,df);
const tInv=(p,df)=>p===0.5?0:invCont(x=>tCdf(x,df),p,-10,10);
const chi2Cdf=(x,k)=>gammaP(k/2,x/2);
const chi2Sf=(x,k)=>gammaQ(k/2,x/2);
const chi2Inv=(p,k)=>invCont(x=>chi2Cdf(x,k),p,0,k*3+10);
const fCdf=(x,d1,d2)=>x<=0?0:betainc(d1*x/(d1*x+d2),d1/2,d2/2);
const fSf=(x,d1,d2)=>x<=0?1:betainc(d2/(d2+d1*x),d2/2,d1/2);
const betaInv=(q,a,b)=>{let lo=0,hi=1;for(let k=0;k<80;k++){const m=(lo+hi)/2;if(betainc(m,a,b)<q)lo=m;else hi=m;}return (lo+hi)/2;};

const sum=a=>a.reduce((s,x)=>s+x,0);
const mean=a=>sum(a)/a.length;
const vari=a=>{const m=mean(a);return sum(a.map(x=>(x-m)*(x-m)))/(a.length-1);};
const sd=a=>Math.sqrt(vari(a));
function quantile(s,q){const n=s.length;if(!n)return NaN;const h=(n-1)*q,lo=Math.floor(h),hi=Math.ceil(h);return s[lo]+(h-lo)*(s[hi]-s[lo]);}
function describe(a){
  const n=a.length,s=[...a].sort((x,y)=>x-y),m=mean(a),v=n>1?vari(a):NaN,sdv=Math.sqrt(v);
  let sk=NaN,ku=NaN;
  if(n>2&&sdv>0){const m2=sum(a.map(x=>(x-m)**2))/n,m3=sum(a.map(x=>(x-m)**3))/n,m4=sum(a.map(x=>(x-m)**4))/n;sk=m3/Math.pow(m2,1.5);ku=m4/(m2*m2)-3;}
  return {n,mean:m,sd:sdv,se:sdv/Math.sqrt(n),min:s[0],q1:quantile(s,.25),median:quantile(s,.5),q3:quantile(s,.75),max:s[n-1],skew:sk,kurt:ku,sorted:s};
}
function ranks(a){
  const idx=a.map((v,i)=>[v,i]).sort((x,y)=>x[0]-y[0]),r=new Array(a.length);let i=0;
  while(i<idx.length){let j=i;while(j+1<idx.length&&idx[j+1][0]===idx[i][0])j++;const rk=(i+j)/2+1;for(let k=i;k<=j;k++)r[idx[k][1]]=rk;i=j+1;}
  return r;
}
function pearson(x,y){
  const n=x.length,mx=mean(x),my=mean(y);let sxy=0,sxx=0,syy=0;
  for(let i=0;i<n;i++){const dx=x[i]-mx,dy=y[i]-my;sxy+=dx*dy;sxx+=dx*dx;syy+=dy*dy;}
  return sxy/Math.sqrt(sxx*syy);
}
function fmt(x,d=4){
  if(x===null||x===undefined||(typeof x==='number'&&isNaN(x)))return '—';
  if(typeof x!=='number')return String(x);
  if(!isFinite(x))return x>0?'∞':'−∞';
  if(x===0)return '0';
  const a=Math.abs(x);let s;
  if(a>=1e9||a<1e-4)s=x.toExponential(Math.max(1,d-1)).replace(/\.?0+e/,'e').replace('e+','e');
  else s=String(Number(x.toPrecision(Math.max(d,Math.floor(Math.log10(a))+1))));
  return s.replace('-','−');
}
const fmtP=p=>(p===null||isNaN(p))?'—':(p<1e-4?'< 0.0001':p.toFixed(4));
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function matInv(A){
  const n=A.length;let scale=0;for(let i=0;i<n;i++)scale=Math.max(scale,Math.abs(A[i][i]));
  const M=A.map((r,i)=>[...r,...Array.from({length:n},(_,j)=>i===j?1:0)]);
  for(let c=0;c<n;c++){
    let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;
    if(Math.abs(M[p][c])<1e-11*scale)return null;
    const tmp=M[c];M[c]=M[p];M[p]=tmp;
    const d=M[c][c];for(let j=0;j<2*n;j++)M[c][j]/=d;
    for(let r=0;r<n;r++){if(r===c)continue;const f=M[r][c];if(f!==0)for(let j=0;j<2*n;j++)M[r][j]-=f*M[c][j];}
  }
  return M.map(r=>r.slice(n));
}
function olsFit(X,y){
  const n=X.length,k=X[0].length,XtX=Array.from({length:k},()=>new Array(k).fill(0)),Xty=new Array(k).fill(0);
  for(let i=0;i<n;i++){const r=X[i];for(let a=0;a<k;a++){Xty[a]+=r[a]*y[i];for(let b=a;b<k;b++)XtX[a][b]+=r[a]*r[b];}}
  for(let a=0;a<k;a++)for(let b=0;b<a;b++)XtX[a][b]=XtX[b][a];
  const inv=matInv(XtX);if(!inv)return null;
  const beta=inv.map(row=>row.reduce((s,v,j)=>s+v*Xty[j],0)),fitted=X.map(r=>r.reduce((s,v,j)=>s+v*beta[j],0)),res=y.map((v,i)=>v-fitted[i]);
  const sse=sum(res.map(r=>r*r)),my=mean(y),sst=sum(y.map(v=>(v-my)*(v-my))),df=n-k,s2=sse/df;
  const se=inv.map((row,i)=>Math.sqrt(s2*row[i])),t=beta.map((b,i)=>b/se[i]),p=t.map(v=>betainc(df/(df+v*v),df/2,.5));
  const r2=1-sse/sst,adj=1-(1-r2)*(n-1)/df,F=((sst-sse)/(k-1))/(sse/df);
  return {n,k,beta,se,t,p,df,sse,sst,r2,adj,F,pF:fSf(F,k-1,df),s:Math.sqrt(s2),fitted,res};
}
function logitState(X,y,b){
  const n=X.length,k=b.length,H=Array.from({length:k},()=>new Array(k).fill(0)),g=new Array(k).fill(0),probs=[];let L=0;
  for(let i=0;i<n;i++){
    let z=0;for(let j=0;j<k;j++)z+=X[i][j]*b[j];
    const p=1/(1+Math.exp(-z)),w=Math.max(p*(1-p),1e-10);probs.push(p);
    L+=y[i]?Math.log(Math.max(p,1e-300)):Math.log(Math.max(1-p,1e-300));
    for(let a=0;a<k;a++){g[a]+=X[i][a]*(y[i]-p);for(let c=a;c<k;c++)H[a][c]+=w*X[i][a]*X[i][c];}
  }
  for(let a=0;a<k;a++)for(let c=0;c<a;c++)H[a][c]=H[c][a];
  return {H,g,L,probs};
}
function logitFit(X,y){
  const k=X[0].length;let b=new Array(k).fill(0);
  for(let it=0;it<100;it++){
    const st=logitState(X,y,b),inv=matInv(st.H);if(!inv)return null;
    const step=inv.map(row=>row.reduce((s,v,j)=>s+v*st.g[j],0));
    b=b.map((v,j)=>v+step[j]);
    if(b.some(v=>Math.abs(v)>30))return {diverged:true};
    if(Math.max(...step.map(Math.abs))<1e-9)break;
  }
  const st=logitState(X,y,b),inv=matInv(st.H);if(!inv)return null;
  const se=inv.map((r,i)=>Math.sqrt(r[i])),z=b.map((v,i)=>v/se[i]),p=z.map(v=>2*normSf(Math.abs(v)));
  const n=X.length,n1=sum(y),p0=n1/n,ll0=n1*Math.log(p0)+(n-n1)*Math.log(1-p0);
  return {beta:b,se,z,p,ll:st.L,ll0,mcf:1-st.L/ll0,aic:2*k-2*st.L,probs:st.probs,n,k};
}

/* ---------- Shapiro–Wilk (Royston 1995, algorithm AS R94) ---------- */
function swilk(xs){
  const n=xs.length;if(n<3||n>5000)return null;
  const x=[...xs].sort((a,b)=>a-b);if(x[n-1]-x[0]<1e-19)return null;
  const poly=(c,t)=>{let r=0,p=1;for(const k of c){r+=k*p;p*=t;}return r;};
  const nn2=Math.floor(n/2),a=new Array(nn2+1).fill(0);
  if(n===3)a[1]=Math.SQRT1_2;
  else{
    const m=[];let summ2=0;
    for(let i=1;i<=nn2;i++){m[i]=normInv((i-0.375)/(n+0.25));summ2+=m[i]*m[i];}
    summ2*=2;const ss=Math.sqrt(summ2),rsn=1/Math.sqrt(n);
    const a1=poly([0,.221157,-.147981,-2.07119,4.434685,-2.706056],rsn)-m[1]/ss;let i1,fac;
    if(n>5){const a2=-m[2]/ss+poly([0,.042981,-.293762,-1.752461,5.682633,-3.582633],rsn);fac=Math.sqrt((summ2-2*m[1]*m[1]-2*m[2]*m[2])/(1-2*a1*a1-2*a2*a2));a[2]=a2;i1=3;}
    else{fac=Math.sqrt((summ2-2*m[1]*m[1])/(1-2*a1*a1));i1=2;}
    a[1]=a1;for(let i=i1;i<=nn2;i++)a[i]=-m[i]/fac;
  }
  const mu=sum(x)/n;let ssq=0;for(const v of x)ssq+=(v-mu)*(v-mu);
  let num=0,sa2=0;for(let i=1;i<=nn2;i++){num+=a[i]*(x[n-i]-x[i-1]);sa2+=2*a[i]*a[i];}
  const W=Math.min(1,num*num/(sa2*ssq));let p;
  if(n===3){p=1.90985931710274*(Math.asin(Math.sqrt(W))-1.04719755119660);if(p<0)p=0;}
  else{
    const y0=Math.log(1-W);let y,mm,s;
    if(n<=11){const gamma=poly([-2.273,.459],n);if(y0>=gamma)return {W,p:1e-99,n};y=-Math.log(gamma-y0);mm=poly([.544,-.39978,.025054,-6.714e-4],n);s=Math.exp(poly([1.3822,-.77857,.062767,-.0020322],n));}
    else{const lx=Math.log(n);y=y0;mm=poly([-1.5861,-.31082,-.083751,.0038915],lx);s=Math.exp(poly([-.4803,-.082676,.0030302],lx));}
    p=normSf((y-mm)/s);
  }
  return {W,p,n};
}

/* ---------- Studentized range (Tukey HSD) by Gauss–Legendre integration ---------- */
const GLC={};
function glRule(n){
  if(GLC[n])return GLC[n];const x=[],w=[];
  for(let i=0;i<n;i++){let z=Math.cos(Math.PI*(i+.75)/(n+.5)),pp=1;
    for(let it=0;it<100;it++){let p1=1,p2=0;for(let j=1;j<=n;j++){const p3=p2;p2=p1;p1=((2*j-1)*z*p2-(j-1)*p3)/j;}pp=n*(z*p1-p2)/(z*z-1);const z1=z;z=z1-p1/pp;if(Math.abs(z-z1)<1e-15)break;}
    x.push(z);w.push(2/((1-z*z)*pp*pp));}
  return GLC[n]={x,w};
}
function glNodes(a,b,panels,n){
  const {x,w}=glRule(n),h=(b-a)/panels,X=[],Wt=[];
  for(let p=0;p<panels;p++){const mid=a+(p+.5)*h,half=h/2;for(let i=0;i<n;i++){X.push(mid+half*x[i]);Wt.push(half*w[i]);}}
  return {X,W:Wt};
}
let ZG=null;
function rangeCdf(w,k){
  if(!ZG){const g=glNodes(-8.5,8.5,4,16);ZG={X:g.X,W:g.W,pdf:g.X.map(normPdf),cdf:g.X.map(normCdf)};}
  let s=0;for(let i=0;i<ZG.X.length;i++){const d=ZG.cdf[i]-normCdf(ZG.X[i]-w);if(d>0)s+=ZG.W[i]*ZG.pdf[i]*Math.pow(d,k-1);}
  return Math.min(1,k*s);
}
function ptukey(q,k,df){
  if(!(q>0))return 0;
  const half=df/2,lc=Math.log(2)+half*Math.log(half)-lgamma(half);
  let lo=0,hi=1+10/Math.sqrt(df);if(df>=30){const sg=9/Math.sqrt(2*df);lo=Math.max(0,1-sg);hi=1+sg;}
  const g=glNodes(lo,hi,5,14);let s=0;
  for(let i=0;i<g.X.length;i++){const t=g.X[i];s+=g.W[i]*Math.exp(lc+(df-1)*Math.log(t)-df*t*t/2)*rangeCdf(q*t,k);}
  return Math.min(1,Math.max(0,s));
}
function qtukey(p,k,df){
  let lo=0,hi=4,flo=-p,fhi=ptukey(hi,k,df)-p;
  while(fhi<0&&hi<1e4){lo=hi;flo=fhi;hi*=2;fhi=ptukey(hi,k,df)-p;}
  let side=0;
  for(let i=0;i<60;i++){
    const x=(lo*fhi-hi*flo)/(fhi-flo),fx=ptukey(x,k,df)-p;
    if(Math.abs(fx)<1e-11||hi-lo<1e-10)return x;
    if(fx*fhi>0){hi=x;fhi=fx;if(side===-1)flo/=2;side=-1;}
    else{lo=x;flo=fx;if(side===1)fhi/=2;side=1;}
  }
  return (lo+hi)/2;
}

/* Variance inflation factors for a design matrix X whose first column is the
   intercept. Returns one VIF per predictor column (empty if < 2 predictors). */
function vifValues(X){
  const k=X[0].length,vif=[];
  if(k>2){for(let j=1;j<k;j++){const Xo=X.map(r=>r.filter((_,q)=>q!==j)),yo=X.map(r=>r[j]),f=olsFit(Xo,yo);vif.push(f&&f.r2<1-1e-12?1/(1-f.r2):Infinity);}}
  return vif;
}
/* ---------- APA-style result reporting (pure formatting) ----------
   apaResult(o) reads a hypothesis-test result object. o.apa names the
   reporting form: 't' (o.apaLabel e.g. "Welch's"), 'F', 'chi2' (o.apaN),
   'r' (o.apaLabel 'r' or 'r_s', effect value is the correlation),
   'U' (o.apaStat is U, o.stat is z), 'H'. Returns null when APA form
   does not apply. Rules: statistic 2 decimals; df integer, or 1 decimal
   for fractional (Welch) df; p to 3 decimals without a leading zero,
   p < .001 below that; bounded effect sizes (r, eta squared, V,
   epsilon squared, rank-biserial r) without a leading zero, d with one. */
const apaNum=(x,d)=>{const s=Math.abs(x).toFixed(d);return (x<0?'-':'')+s;};
const apaBounded=(x,d)=>{const s=apaNum(x,d);return s.replace(/^(-?)0\./,'$1.');};
const apaDf=df=>Number.isInteger(df)?String(df):df.toFixed(1);
function apaP(p){
  if(p===null||p===undefined||isNaN(p))return 'p = —';
  if(p<0.001)return 'p < .001';
  if(p>=0.9995)return 'p > .999';
  return 'p = '+apaBounded(p,3);
}
function apaResult(o){
  if(!o||!o.apa||!isFinite(o.stat))return null;
  const eff=o.effect&&isFinite(o.effect.value)?o.effect.value:null;
  switch(o.apa){
    case 't':{
      const label=o.apaLabel?o.apaLabel+' ':'';
      return `${label}t(${apaDf(o.df)}) = ${apaNum(o.stat,2)}, ${apaP(o.p)}`+(eff!==null?`, d = ${apaNum(eff,2)}`:'');
    }
    case 'F':
      return `F(${apaDf(o.df[0])}, ${apaDf(o.df[1])}) = ${apaNum(o.stat,2)}, ${apaP(o.p)}`+(eff!==null?`, η² = ${apaBounded(eff,2)}`:'');
    case 'chi2':
      return `χ²(${apaDf(o.df)}${o.apaN?`, N = ${o.apaN}`:''}) = ${apaNum(o.stat,2)}, ${apaP(o.p)}`+(eff!==null?`, V = ${apaBounded(eff,2)}`:'');
    case 'r':
      return eff===null?null:`${o.apaLabel||'r'}(${apaDf(o.df)}) = ${apaBounded(eff,2)}, ${apaP(o.p)}`;
    case 'U':
      return `U = ${apaNum(o.apaStat,2)}, z = ${apaNum(o.stat,2)}, ${apaP(o.p)}`+(eff!==null?`, r = ${apaBounded(eff,2)}`:'');
    case 'H':
      return `H(${apaDf(o.df)}) = ${apaNum(o.stat,2)}, ${apaP(o.p)}`+(eff!==null?`, ε² = ${apaBounded(eff,2)}`:'');
    default:return null;
  }
}
if(typeof module!=='undefined'&&module.exports){module.exports={lgamma,betacf,gammaP,gammaQ,normCdf,normSf,normPdf,normInv,betainc,tCdf,tSf,tInv,chi2Cdf,chi2Sf,chi2Inv,fCdf,fSf,sum,mean,vari,sd,quantile,describe,ranks,pearson,olsFit,vifValues,swilk,ptukey,qtukey,apaResult,apaP,apaDf,rng,fmt,fmtP};}
