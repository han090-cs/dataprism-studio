/* ================= CHARTS ================= */
const CH={};let chN=0;
function chart(fn,name){const id=++chN;CH[id]={fn,name:name||''};return `<div class="chart" data-ch="${id}"></div>`;}
function drawCharts(root){
  $$('.chart',root).forEach(el=>{
    const c=CH[el.dataset.ch];if(!c)return;
    const w=Math.floor(el.clientWidth);if(w<60)return;
    try{
      el.innerHTML=c.fn(w);
      if(el.querySelector('svg'))el.insertAdjacentHTML('beforeend',
        `<div class="ch-dl"><button type="button" class="ch-dl-btn" aria-haspopup="true" aria-expanded="false" aria-label="Download this chart as SVG or PNG">↓ Save</button>`+
        `<div class="ch-dl-menu" hidden role="menu"><button type="button" role="menuitem" data-chfmt="svg">SVG</button><button type="button" role="menuitem" data-chfmt="png">PNG</button></div></div>`);
    }catch(e){el.innerHTML='';console.error(e);}
  });
}
/* ---- chart download: standalone SVG (styles + theme variables inlined,
   so the file looks right outside the app) and PNG rendered from it ---- */
const CH_VARS=['--surface','--ink','--ink2','--line','--grid','--accent','--accent-soft','--signal','--signal-ink','--c1','--c2','--c3','--c4','--c5','--c6','--c7','--c8'];
const CH_CSS='text{fill:var(--ink2);font:11px ui-monospace,Menlo,Consolas,monospace}'+
'.gl{stroke:var(--grid);stroke-width:1}.ax{stroke:var(--line);stroke-width:1}'+
'.bar{fill:var(--accent);opacity:.72}.bar.hot{fill:var(--signal);opacity:.85}'+
'.curve{fill:none;stroke:var(--accent);stroke-width:2}.curve2{fill:none;stroke:var(--signal);stroke-width:1.8}'+
'.shade{fill:var(--signal);opacity:.4}.mk{stroke:var(--signal);stroke-width:1.5;stroke-dasharray:4 3}'+
'.mk-t{fill:var(--signal-ink);font-weight:500}.pt{fill:var(--accent);opacity:.65}'+
'.band{fill:var(--accent);opacity:.14}.band2{fill:var(--accent);opacity:.07}'+
'.bx{fill:var(--accent-soft);stroke:var(--accent);stroke-width:1.3}.md{stroke:var(--signal);stroke-width:2}'+
'.wk{stroke:var(--accent);stroke-width:1.3;fill:none}.dm{fill:var(--ink)}'+
'.cib{stroke:var(--accent);stroke-width:3;stroke-linecap:round}.cip{fill:var(--signal)}'+
'.tt{fill:var(--ink);font-weight:500;font-size:12px;font-family:system-ui,sans-serif}';
function chartSlug(s){return String(s||'chart').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'chart';}
/* Pure string step (unit-tested): take the chart's <svg> markup plus the
   current theme variable values and return a self-contained SVG document. */
function standaloneSVG(svgMarkup,vars){
  const decls=CH_VARS.filter(k=>vars&&vars[k]).map(k=>`${k}:${vars[k]}`).join(';');
  const open=svgMarkup.replace(/^<svg\b[^>]*>/,m=>{
    let t=m;
    if(!/\bxmlns=/.test(t))t=t.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');
    return t+`<style>:root{${decls}}${CH_CSS}</style><rect width="100%" height="100%" fill="var(--surface)"/>`;
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n'+open;
}
function chartThemeVars(){
  const cs=getComputedStyle(document.documentElement),o={};
  CH_VARS.forEach(k=>{o[k]=cs.getPropertyValue(k).trim();});
  return o;
}
function saveBlob(name,blob){
  if(typeof framed!=='undefined'&&framed||window.Capacitor){toast('This viewer cannot download files. Open Statbook in a browser to save charts.');return;}
  try{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);toast(`Saved ${name}. Check your downloads folder.`);}
  catch(e){toast('Download failed in this browser.');}
}
function downloadChart(el,fmt){
  const svg=el.querySelector('svg');if(!svg)return;
  const c=CH[el.dataset.ch]||{};
  const base='statbook-'+chartSlug(c.name||svg.getAttribute('aria-label')||'chart');
  const text=standaloneSVG(new XMLSerializer().serializeToString(svg),chartThemeVars());
  if(fmt==='svg'){saveBlob(base+'.svg',new Blob([text],{type:'image/svg+xml'}));return;}
  const w=+svg.getAttribute('width')||600,h=+svg.getAttribute('height')||400,scale=2;
  const url=URL.createObjectURL(new Blob([text],{type:'image/svg+xml'}));
  const img=new Image();
  img.onload=()=>{
    try{
      const cv=document.createElement('canvas');cv.width=w*scale;cv.height=h*scale;
      cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
      cv.toBlob(b=>{URL.revokeObjectURL(url);if(b)saveBlob(base+'.png',b);else toast('PNG export failed in this browser. Try SVG.');},'image/png');
    }catch(e){URL.revokeObjectURL(url);toast('PNG export failed in this browser. Try SVG.');}
  };
  img.onerror=()=>{URL.revokeObjectURL(url);toast('PNG export failed in this browser. Try SVG.');};
  img.src=url;
}
if(typeof document!=='undefined'){
  document.addEventListener('click',e=>{
    const btn=e.target.closest?e.target.closest('.ch-dl-btn'):null;
    const item=e.target.closest?e.target.closest('[data-chfmt]'):null;
    if(item){const el=item.closest('.chart');const menu=item.closest('.ch-dl-menu');if(menu)menu.hidden=true;if(el)downloadChart(el,item.dataset.chfmt);return;}
    $$('.ch-dl-menu').forEach(m=>{if(!btn||m!==btn.nextElementSibling)m.hidden=true;});
    $$('.ch-dl-btn').forEach(b=>b.setAttribute('aria-expanded','false'));
    if(btn){const menu=btn.nextElementSibling;menu.hidden=!menu.hidden;btn.setAttribute('aria-expanded',String(!menu.hidden));}
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')$$('.ch-dl-menu').forEach(m=>{m.hidden=true;});
  });
}
if(typeof module!=='undefined'&&module.exports){module.exports={standaloneSVG,chartSlug,CH_VARS};}
function niceTicks(min,max,target){
  if(min===max){min-=1;max+=1;}
  const raw=(max-min)/target,mg=Math.pow(10,Math.floor(Math.log10(raw))),nm=raw/mg,step=(nm<1.5?1:nm<3?2:nm<7?5:10)*mg;
  const start=Math.ceil(min/step-1e-9)*step,t=[];
  for(let v=start;v<=max+step*1e-9;v+=step)t.push(+v.toPrecision(12));
  return {ticks:t,step};
}
function tk(v,step){const dec=Math.max(0,-Math.floor(Math.log10(step)+1e-9));return Math.abs(v)>=1e6||(Math.abs(v)<1e-3&&v!==0)?v.toExponential(1).replace('-','−'):v.toFixed(Math.min(dec,6)).replace('-','−');}
function xAxis(ticks,step,sx,y,iw,m){
  let s=`<line class="ax" x1="${m.l}" x2="${m.l+iw}" y1="${y}" y2="${y}"/>`;
  for(const t of ticks){const x=sx(t);s+=`<line class="gl" x1="${x}" x2="${x}" y1="${m.t}" y2="${y}"/><text x="${x}" y="${y+15}" text-anchor="middle">${tk(t,step)}</text>`;}
  return s;
}
function yAxis(ticks,step,sy,m,iw){
  let s='';
  for(const t of ticks){const y=sy(t);s+=`<line class="gl" x1="${m.l}" x2="${m.l+iw}" y1="${y}" y2="${y}"/><text x="${m.l-6}" y="${y+4}" text-anchor="end">${tk(t,step)}</text>`;}
  return s;
}
function svgWrap(w,h,body,label){return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label||'chart')}">${body}</svg>`;}

function histSVG(vals,w,opt={}){
  const n=vals.length,d=describe(vals),h=opt.h||Math.round(clamp(w*.5,160,230));
  let lo=d.min,hi=d.max;if(lo===hi){lo-=.5;hi+=.5;}
  const k=opt.bins||clamp(Math.ceil(Math.log2(n))+1,5,24),bw=(hi-lo)/k,counts=new Array(k).fill(0);
  vals.forEach(v=>{let i=Math.floor((v-lo)/bw);if(i>=k)i=k-1;counts[i]++;});
  const ym=Math.max(...counts),yt=niceTicks(0,ym,4),ymax=Math.max(ym,yt.ticks[yt.ticks.length-1]);
  const m={l:34,r:10,t:10,b:26},iw=w-m.l-m.r,ih=h-m.t-m.b,sx=v=>m.l+(v-lo)/(hi-lo)*iw,sy=c=>m.t+ih-c/ymax*ih;
  const xt=niceTicks(lo,hi,Math.max(3,Math.floor(iw/70)));
  let s=yAxis(yt.ticks,yt.step,sy,m,iw)+xAxis(xt.ticks,xt.step,sx,m.t+ih,iw,m);
  counts.forEach((c,i)=>{if(c)s+=`<rect class="bar" x="${sx(lo+i*bw)+.5}" y="${sy(c)}" width="${Math.max(1,iw/k-1)}" height="${m.t+ih-sy(c)}"/>`;});
  if(opt.curve!==false&&d.sd>0){let p='';for(let i=0;i<=80;i++){const x=lo+(hi-lo)*i/80,y=n*bw*normPdf((x-d.mean)/d.sd)/d.sd;p+=(i?'L':'M')+sx(x).toFixed(1)+','+sy(Math.min(y,ymax)).toFixed(1);}s+=`<path class="curve2" d="${p}"/>`;}
  return svgWrap(w,h,s,'Histogram');
}
function barsSVG(items,w){
  const rowH=24,m={l:Math.min(130,Math.max(50,Math.max(...items.map(i=>i[0].length))*6.6+8)),r:44,t:6,b:6},h=m.t+m.b+rowH*items.length,iw=w-m.l-m.r,mx=Math.max(...items.map(i=>i[1]));
  let s='';
  items.forEach(([l,c],i)=>{const y=m.t+i*rowH,bw=c/mx*iw;s+=`<text x="${m.l-8}" y="${y+16}" text-anchor="end">${esc(l.length>18?l.slice(0,17)+'…':l)}</text><rect class="bar" x="${m.l}" y="${y+4}" width="${Math.max(1,bw)}" height="${rowH-8}"/><text x="${m.l+bw+6}" y="${y+16}">${c}</text>`;});
  return svgWrap(w,h,s,'Category counts');
}
function distSVG(spec,w){
  const D=spec.D,p=spec.p,h=Math.round(clamp(w*.42,190,300)),m={l:46,r:14,t:18,b:28},iw=w-m.l-m.r,ih=h-m.t-m.b;
  let [lo,hi]=spec.range||D.support(p);const marks=spec.marks||[],shades=spec.shades||[];let s='';
  if(D.cont){
    const N=220,xs=[],ys=[];
    for(let i=0;i<=N;i++){const x=lo+(hi-lo)*i/N;xs.push(x);const y=D.pdf(x,p);ys.push(isFinite(y)?y:NaN);}
    const fin=ys.filter(v=>!isNaN(v));let ymax=(Math.max(...fin)*1.1)||1;
    for(let i=0;i<ys.length;i++)if(isNaN(ys[i]))ys[i]=ymax;
    const sx=x=>m.l+(x-lo)/(hi-lo)*iw,sy=y=>m.t+ih-Math.min(y,ymax)/ymax*ih,xt=niceTicks(lo,hi,Math.max(3,Math.floor(iw/80))),yt=niceTicks(0,ymax,4);
    s+=yAxis(yt.ticks,yt.step,sy,m,iw)+xAxis(xt.ticks,xt.step,sx,m.t+ih,iw,m);
    for(const [a0,b0] of shades){const a=Math.max(a0,lo),b=Math.min(b0,hi);if(!(a<b))continue;let d=`M${sx(a).toFixed(1)},${sy(0)}`;for(let i=0;i<=70;i++){const x=a+(b-a)*i/70,y=D.pdf(x,p);d+=`L${sx(x).toFixed(1)},${sy(isFinite(y)?y:ymax).toFixed(1)}`;}d+=`L${sx(b).toFixed(1)},${sy(0)}Z`;s+=`<path class="shade" d="${d}"/>`;}
    let cp='';xs.forEach((x,i)=>{cp+=(i?'L':'M')+sx(x).toFixed(1)+','+sy(ys[i]).toFixed(1);});s+=`<path class="curve" d="${cp}"/>`;
    marks.forEach(v=>{if(v>=lo&&v<=hi){const x=sx(v);s+=`<line class="mk" x1="${x}" x2="${x}" y1="${m.t}" y2="${m.t+ih}"/><text class="mk-t" x="${clamp(x,m.l+16,w-m.r-16)}" y="${m.t-5}" text-anchor="middle">${fmt(v,3)}</text>`;}});
  }else{
    for(const v of marks){lo=Math.min(lo,Math.floor(v));hi=Math.max(hi,Math.ceil(v));}
    for(const [a0,b0] of shades){if(isFinite(a0))lo=Math.min(lo,Math.floor(a0));if(isFinite(b0))hi=Math.max(hi,Math.ceil(b0));}
    lo=Math.max(lo,D.cdf(-1,p)===0&&D.pdf(0,p)>=0?0:lo);hi=Math.min(hi,lo+1500);
    const ks=[];for(let k=lo;k<=hi;k++)ks.push(k);const ps=ks.map(k=>D.pdf(k,p)),ymax=Math.max(...ps)*1.1||1;
    const sx=k=>m.l+(k-lo+.5)/(ks.length)*iw,sy=y=>m.t+ih-y/ymax*ih,bw=Math.max(1,iw/ks.length*.78),yt=niceTicks(0,ymax,4);
    s+=yAxis(yt.ticks,yt.step,sy,m,iw)+`<line class="ax" x1="${m.l}" x2="${m.l+iw}" y1="${m.t+ih}" y2="${m.t+ih}"/>`;
    const every=Math.max(1,Math.ceil(ks.length/Math.max(3,Math.floor(iw/34))));
    ks.forEach((k,i)=>{const hot=shades.some(([a,b])=>k>=a&&k<=b);s+=`<rect class="bar${hot?' hot':''}" x="${sx(k)-bw/2}" y="${sy(ps[i])}" width="${bw}" height="${m.t+ih-sy(ps[i])}"/>`;if(i%every===0)s+=`<text x="${sx(k)}" y="${m.t+ih+15}" text-anchor="middle">${k}</text>`;});
  }
  return svgWrap(w,h,s,'Probability distribution');
}
function boxSVG(groups,w){
  const rowH=40,lab=Math.max(...groups.map(g=>g.name.length)),m={l:Math.min(120,Math.max(56,lab*6.6+10)),r:14,t:8,b:26},h=m.t+m.b+rowH*groups.length,iw=w-m.l-m.r;
  const all=[].concat(...groups.map(g=>g.values));let lo=Math.min(...all),hi=Math.max(...all);if(lo===hi){lo-=1;hi+=1;}const padv=(hi-lo)*.04;lo-=padv;hi+=padv;
  const sx=v=>m.l+(v-lo)/(hi-lo)*iw,xt=niceTicks(lo,hi,Math.max(3,Math.floor(iw/80)));
  let s=xAxis(xt.ticks,xt.step,sx,m.t+rowH*groups.length,iw,m);
  groups.forEach((g,i)=>{
    const d=describe(g.values),iqr=d.q3-d.q1,lf=d.q1-1.5*iqr,hf=d.q3+1.5*iqr,inn=d.sorted.filter(v=>v>=lf&&v<=hf),wl=inn[0],wh=inn[inn.length-1],cy=m.t+i*rowH+rowH/2;
    s+=`<text x="${m.l-8}" y="${cy+4}" text-anchor="end">${esc(g.name.length>16?g.name.slice(0,15)+'…':g.name)}</text>`;
    s+=`<line class="wk" x1="${sx(wl)}" x2="${sx(d.q1)}" y1="${cy}" y2="${cy}"/><line class="wk" x1="${sx(d.q3)}" x2="${sx(wh)}" y1="${cy}" y2="${cy}"/>`;
    s+=`<line class="wk" x1="${sx(wl)}" x2="${sx(wl)}" y1="${cy-6}" y2="${cy+6}"/><line class="wk" x1="${sx(wh)}" x2="${sx(wh)}" y1="${cy-6}" y2="${cy+6}"/>`;
    s+=`<rect class="bx" x="${sx(d.q1)}" y="${cy-11}" width="${Math.max(1,sx(d.q3)-sx(d.q1))}" height="22" rx="2"/><line class="md" x1="${sx(d.median)}" x2="${sx(d.median)}" y1="${cy-11}" y2="${cy+11}"/>`;
    s+=`<path class="dm" d="M${sx(d.mean)},${cy-5}l4,5l-4,5l-4,-5z"/>`;
    d.sorted.filter(v=>v<lf||v>hf).forEach(v=>{s+=`<circle cx="${sx(v)}" cy="${cy}" r="2.5" fill="none" stroke="var(--signal)" stroke-width="1.3"/>`;});
  });
  return svgWrap(w,h,s,'Box plots by group');
}
function scatterSVG(o,w){
  const {x,y}=o,h=o.h||Math.round(clamp(w*.62,220,340)),m={l:50,r:14,t:12,b:40},iw=w-m.l-m.r,ih=h-m.t-m.b;
  let xl=Math.min(...x),xh=Math.max(...x),yl=Math.min(...y),yh=Math.max(...y);
  const bandAt=(xx,pred)=>{const r=o.reg,hw=o.tc*r.s*Math.sqrt((pred?1:0)+1/r.n+(xx-r.mx)**2/r.sxx),mid=r.b0+r.b1*xx;return [mid-hw,mid+hw];};
  if(o.reg&&o.band){for(const xx of [xl,xh]){const [a,b]=bandAt(xx,o.pred);yl=Math.min(yl,a);yh=Math.max(yh,b);}}
  if(xl===xh){xl-=1;xh+=1;}if(yl===yh){yl-=1;yh+=1;}
  const px=(xh-xl)*.04,py=(yh-yl)*.06;xl-=px;xh+=px;yl-=py;yh+=py;
  const sx=v=>m.l+(v-xl)/(xh-xl)*iw,sy=v=>m.t+ih-(v-yl)/(yh-yl)*ih,xt=niceTicks(xl,xh,Math.max(3,Math.floor(iw/80))),yt=niceTicks(yl,yh,5);
  let s=yAxis(yt.ticks,yt.step,sy,m,iw)+xAxis(xt.ticks,xt.step,sx,m.t+ih,iw,m);
  if(o.reg&&o.band){
    for(const pred of (o.pred?[true,false]:[false])){let up='',dn='';for(let i=0;i<=40;i++){const xx=xl+(xh-xl)*i/40,[a,b]=bandAt(xx,pred);up+=(i?'L':'M')+sx(xx).toFixed(1)+','+sy(b).toFixed(1);dn=`L${sx(xx).toFixed(1)},${sy(a).toFixed(1)}`+dn;}s+=`<path class="${pred?'band2':'band'}" d="${up}${dn}Z"/>`;}
  }
  if(o.connect){const pts=x.map((v,i)=>[v,y[i]]).sort((a,b)=>a[0]-b[0]);s+=`<path class="curve" d="${pts.map((q,i)=>(i?'L':'M')+sx(q[0]).toFixed(1)+','+sy(q[1]).toFixed(1)).join('')}"/>`;}
  const step=Math.max(1,Math.ceil(x.length/1500));
  for(let i=0;i<x.length;i+=step)s+=`<circle class="pt" cx="${sx(x[i]).toFixed(1)}" cy="${sy(y[i]).toFixed(1)}" r="3.2"/>`;
  if(o.line)s+=`<line class="curve2" x1="${sx(xl)}" y1="${sy(o.line.b0+o.line.b1*xl)}" x2="${sx(xh)}" y2="${sy(o.line.b0+o.line.b1*xh)}"/>`;
  if(o.mark)s+=`<circle cx="${sx(o.mark[0])}" cy="${sy(o.mark[1])}" r="5.5" fill="none" stroke="var(--signal)" stroke-width="2"/>`;
  s+=`<text class="tt" x="${m.l+iw/2}" y="${h-6}" text-anchor="middle">${esc(o.xl||'')}</text><text class="tt" transform="translate(12 ${m.t+ih/2}) rotate(-90)" text-anchor="middle">${esc(o.yl||'')}</text>`;
  return svgWrap(w,h,s,'Scatter plot');
}
function ciSVG(rows,est,w){
  const rowH=46,m={l:14,r:14,t:10,b:8},h=m.t+m.b+rowH*rows.length+18,iw=w-m.l-m.r;
  let lo=Math.min(...rows.map(r=>r.lo)),hi=Math.max(...rows.map(r=>r.hi));const pad=(hi-lo)*.18||1;lo-=pad;hi+=pad;
  const sx=v=>m.l+(v-lo)/(hi-lo)*iw;let s='';
  if(est!==undefined&&est!==null)s+=`<line class="mk" x1="${sx(est)}" x2="${sx(est)}" y1="${m.t}" y2="${m.t+rowH*rows.length}"/>`;
  rows.forEach((r,i)=>{const cy=m.t+i*rowH+28;
    s+=`<text class="tt" x="${m.l}" y="${cy-16}">${esc(r.method)}</text><line class="cib" x1="${sx(r.lo)}" x2="${sx(r.hi)}" y1="${cy}" y2="${cy}"/><line class="cib" x1="${sx(r.lo)}" x2="${sx(r.lo)}" y1="${cy-6}" y2="${cy+6}"/><line class="cib" x1="${sx(r.hi)}" x2="${sx(r.hi)}" y1="${cy-6}" y2="${cy+6}"/>`;
    s+=`<text x="${sx(r.lo)}" y="${cy+19}" text-anchor="middle">${fmt(r.lo,4)}</text><text x="${sx(r.hi)}" y="${cy+19}" text-anchor="middle">${fmt(r.hi,4)}</text>`;
    if(r.est!==undefined)s+=`<circle class="cip" cx="${sx(r.est)}" cy="${cy}" r="5"/>`;
  });
  return svgWrap(w,h,s,'Confidence intervals');
}

