/* ================= UI HELPERS ================= */
function tbl(head,rows,cls){
  return `<div class="tw"><table class="tbl ${cls||''}"><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>typeof c==='object'&&c!==null?`<td class="${c.c||''}">${c.h}</td>`:`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function toast(msg){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>{t.hidden=true;},3600);}
function chipUpdate(){const c=$('#dsChip'),m=$('#sb-ds-meta');if(c){c.textContent=DS?DS.name:'No dataset';c.title=DS?DS.name:'';}if(m)m.textContent=DS?`${DS.n.toLocaleString()} rows × ${DS.cols.length} cols`:'Open CSV, TSV, or Excel';}
function header(title,desc){return `<div class="ph"><h2>${title}</h2><p>${desc}</p></div>`;}
const alphaOpts=[[0.1,'α = 0.10'],[0.05,'α = 0.05'],[0.01,'α = 0.01'],[0.001,'α = 0.001']];
const lvlOpts=[[0.9,'90%'],[0.95,'95%'],[0.99,'99%']];
const ALT=[['two','Two-sided (≠)'],['greater','Right-tailed (>)'],['less','Left-tailed (<)']];
const altSym=(alt,s,v)=>`${s} ${alt==='two'?'≠':alt==='greater'?'>':'<'} ${v}`;
const dirWord={two:'differs from',greater:'is greater than',less:'is less than'};

/* ================= SAMPLE DATA ================= */
function sampleCSV(){
  const r=rng(20261015),g=()=>{let u=0;while(u===0)u=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*r());};
  const L=['group,sex,age,hours_studied,pretest,posttest,passed'];
  for(let i=0;i<80;i++){
    const tr=i%2,sex=r()<.55?'F':'M',age=clamp(Math.round(21+2.2*g()),17,30),hrs=Math.max(1,Math.round((9+3*g()+(tr?1.5:0))*10)/10);
    const pre=Math.round((62+9*g())*10)/10,post=Math.round((20+.58*pre+1.6*hrs+6*tr+4.5*g())*10)/10;
    L.push([tr?'Treatment':'Control',sex,age,[7,31,58].includes(i)?'':hrs,pre,post,post>=70?'Yes':'No'].join(','));
  }
  return L.join('\n');
}
/* Built-in practice datasets. All synthetic (made up by these seeded
   generators, so every load is identical) and labelled as samples. */
const gaussOf=r=>()=>{let u=0;while(u===0)u=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*r());};
const csvQ=s=>/[",\n]/.test(s)?'"'+String(s).replace(/"/g,'""')+'"':String(s);
function sampleStudentSurvey(){
  const r=rng(20270102),g=gaussOf(r);
  const fac=[['Science',.08],['Arts',-.05],['Business',0],['Engineering',.12]];
  const L=['gender,faculty,year,study_hours_per_week,sleep_hours,screen_hours,stress_score,attendance_pct,gpa'];
  for(let i=0;i<180;i++){
    const [fname,foff]=fac[Math.floor(r()*4)],year=1+Math.floor(r()*4);
    const study=Math.max(1,Math.round((11+4.5*g())*10)/10),sleep=Math.round(clamp(7+.9*g(),4.5,9.5)*10)/10;
    const screen=Math.max(.5,Math.round((4.6+1.8*g())*10)/10);
    const stress=Math.round(clamp(5.6+.16*study-.55*sleep+1.4*g(),1,10));
    const attend=Math.round(clamp(82+9*g()-1.2*screen,45,100));
    const gpa=Math.round(clamp(2.55+.028*study+.09*sleep-.045*screen-.05*stress+.006*attend+foff+.28*g(),1.2,4)*100)/100;
    L.push([r()<.54?'Female':'Male',fname,year,study,i%37===13?'':sleep,screen,i%29===7?'NA':stress,attend,gpa].join(','));
  }
  return L.join('\n');
}
function sampleAgriWeather(){
  const r=rng(20270103),g=gaussOf(r),L=['week_start,rainfall_mm,temp_max_c,temp_min_c,humidity_pct,soil_moisture_pct,fertilizer_kg,pest_incidents,yield_kg'];
  const start=Date.UTC(2022,0,3);
  for(let i=0;i<208;i++){
    const wk=i%52,season=Math.sin((wk-14)/52*2*Math.PI); /* monsoon peak near week 27 */
    let rain=Math.max(0,Math.round((26+34*Math.max(0,season)+13*g())*10)/10);
    if(i===63||i===171)rain=Math.round(rain*3.4+120); /* storm weeks: outliers */
    const tmax=Math.round((32.5-2.6*Math.max(0,season)+1.5*g()+(i===98?6.5:0))*10)/10;
    const tmin=Math.round((tmax-8.5+1.1*g())*10)/10;
    const hum=Math.round(clamp(64+17*Math.max(0,season)+6*g(),35,98));
    const soil=Math.round(clamp(21+.34*rain+4*g(),6,58)*10)/10;
    const fert=Math.round(clamp(46+14*g(),8,90));
    const pest=Math.max(0,Math.round(3+2.2*g()+(hum>85?4:0)));
    let yld=Math.round(clamp(880+7.5*rain+6*fert-26*pest-9*Math.max(0,tmax-35)+95*g(),180,2600));
    if(i===63||i===171)yld=Math.round(yld*.42); /* flood damage */
    const d=new Date(start+i*7*864e5).toISOString().slice(0,10);
    L.push([d,rain,tmax,tmin,hum,i%41===19?'':soil,fert,pest,yld].join(','));
  }
  return L.join('\n');
}
function sampleMessySales(){
  const r=rng(20270104),g=gaussOf(r);
  const regions=['Yangon','Mandalay','Naypyidaw','Bago','Mawlamyine'];
  const products=[['Rice cooker',42000],['Electric fan',68500],['Water pump',145000],['Solar lamp',23500],['Phone charger',9800],['Cooking oil 5L',31000]];
  const money=v=>Math.round(v).toLocaleString('en-US')+' MMK';
  const L=['order_id,order_date,region,product,quantity,unit_price,discount,total,payment'];
  for(let i=0;i<220;i++){
    const [prod,base]=products[Math.floor(r()*products.length)];
    const price=Math.round(base*(1+.07*g())/100)*100,qty=1+Math.floor(Math.pow(r(),1.6)*38);
    const disc=r()<.45?0:[5,10,15,20][Math.floor(r()*4)];
    const total=price*qty*(1-disc/100);
    let region=regions[Math.floor(r()*regions.length)];
    const casing=r();if(casing<.18)region=region.toLowerCase();else if(casing<.3)region=region.toUpperCase();
    const day=1+Math.floor(r()*28),mon=1+Math.floor(r()*12),fmtD=r();
    const date=fmtD<.55?`2025-${String(mon).padStart(2,'0')}-${String(day).padStart(2,'0')}`
      :fmtD<.82?`${String(day).padStart(2,'0')}/${String(mon).padStart(2,'0')}/2025`
      :`${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][mon-1]} ${day} 2025`;
    L.push(['ORD-'+(1001+i),date,region,prod,qty,money(price),
      i%23===5?'':disc+'%',i%31===11?'N/A':money(total),
      i%27===9?'':['Cash','KBZPay','Card','WavePay'][Math.floor(r()*4)]].map(csvQ).join(','));
  }
  return L.join('\n');
}
const SAMPLE_SETS=[
 {id:'survey',label:'Student Survey',file:'sample_student_survey.csv',rows:180,
  desc:'180 students: faculty, study / sleep / screen hours, stress, GPA. A few missing values.',gen:sampleStudentSurvey},
 {id:'agri',label:'Agriculture / Weather',file:'sample_agriculture_weather.csv',rows:208,
  desc:'208 weeks of rainfall, temperature, soil moisture and yield, with storm-week outliers.',gen:sampleAgriWeather},
 {id:'sales',label:'Messy Sales',file:'sample_messy_sales.csv',rows:220,
  desc:'220 orders with formatted MMK prices, % discounts, mixed date formats, inconsistent region spelling and missing cells.',gen:sampleMessySales}
];

/* ================= TABS ================= */
const TABS=[['guide','How to use'],['report','Auto report'],['data','Data'],['eda','EDA'],['explore','Explore'],['charts','Charts'],['prob','Probability'],['tests','Hypothesis tests'],['ci','Confidence intervals'],['reg','Regression'],['adv','Advanced'],['ai','AI assistant'],['sci','Physics & Chemistry']];
const DATA_PANELS=['report','data','eda','explore','charts','tests','ci','reg','adv'];
let cur='report';
const BUILD={};
function showTab(id,push){
  cur=id;
  $$('.panel').forEach(p=>{p.hidden=p.id!=='p-'+id;});
  $$('#tabs button').forEach(b=>{const on=b.dataset.t===id;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);});
  const pn=$('#p-'+id);
  if(!pn.dataset.ready){try{BUILD[id]();pn.dataset.ready='1';}catch(e){console.error(e);delete pn.dataset.ready;pn.innerHTML='<div class="card"><h3>This tab could not load</h3><p class="muted">Something went wrong while building this view. Your data is still loaded.</p><p class="muted" style="font-family:monospace;font-size:12px">'+esc(e&&e.message?e.message:String(e))+'</p><button type="button" class="btn primary" data-panel-retry>Try again</button></div>';const rb=pn.querySelector('[data-panel-retry]');if(rb)rb.addEventListener('click',()=>showTab(id,false));}}
  drawCharts(pn);
  if(push){try{history.replaceState(null,'','#'+id);}catch(e){}window.scrollTo(0,0);}
}
function loadText(name,text,quiet,opts){
  opts=opts||{};
  const finish=(parsed,note)=>{
    let d;try{d=buildDataset(name,text,false,parsed);}catch(e){toast(e.message);return;}
    d.src=text;d.log=(d.pre||[]).slice();
    if(note)d.log.push(note);
    if(opts.extraLog)d.log.push(opts.extraLog);
    DS=d;UNDO.length=0;EDA_ST=edaFresh();EDA_M=null;chipUpdate();
    DATA_PANELS.forEach(id=>{delete $('#p-'+id).dataset.ready;});
    showTab('report',!quiet);
    if(opts.onDone)opts.onDone();
    if(typeof sbAutosaveSoon==='function')sbAutosaveSoon();
    if(!quiet)toast(`Loaded ${name}: ${DS.n.toLocaleString()} rows × ${DS.cols.length} columns.`+(DS.pre&&DS.pre.length?' '+DS.pre[0]:''));
  };
  const decide=parsed=>{
    const rows=Math.max(0,parsed.rows.length-1);
    if(rows>SB_LARGE_ROWS&&typeof sbLargeChoice==='function'){
      sbLargeChoice(rows).then(choice=>{
        if(choice==='cancel'){toast(typeof sbLang!=='undefined'&&sbLang==='mm'?'ဖိုင်ကို မတင်တော့ဘူး။':'Loading cancelled.');return;}
        if(choice==='sample'){
          const idx=sbSampleIndices(rows,SB_LARGE_ROWS);
          finish({rows:[parsed.rows[0],...idx.map(i=>parsed.rows[i+1])],delim:parsed.delim},
            sbT('en','sampledLog',{cap:SB_LARGE_ROWS.toLocaleString(),total:rows.toLocaleString()}));
        }else finish(parsed);
      });
      return;
    }
    finish(parsed);
  };
  /* Large text is parsed in the inline Web Worker so the page stays
     responsive; sbWorkerRun falls back to the main thread by itself. */
  if(text.length>262144&&typeof sbWorkerRun==='function'){
    toast(typeof sbLang!=='undefined'&&sbLang==='mm'?'ဖိုင်ကြီးကို ဖတ်နေတယ်…':'Reading large file…');
    sbWorkerRun('parse',{text}).then(decide).catch(()=>{try{decide(parseCSV(text));}catch(e){toast(e.message);}});
    return;
  }
  try{decide(parseCSV(text));}catch(e){toast(e.message);}
}

/* ================= GENERIC LAB (form + live result) ================= */
function colOpts(list){return list.map(i=>`<option value="${i}">${esc(DS.cols[i].name)}</option>`).join('');}
function fieldHTML(pre,f){
  const id=`${pre}-${f.id}`,L=`<span class="lbl">${f.label||''}</span>`;
  switch(f.type){
    case 'num':return `<label class="fld">${L}<select id="${id}">${colOpts(numCols())}</select></label>`;
    case 'grp':return `<label class="fld">${L}<select id="${id}">${colOpts(grpCols())}</select></label>`;
    case 'level':return `<label class="fld">${L}<select id="${id}"></select></label>`;
    case 'multi':{const list=f.cols?f.cols():multiCols(),sel=new Set(f.pick?f.pick(list):[]);return `<fieldset class="fld multi"><legend class="lbl">${f.label}</legend>${list.map(i=>`<label class="chk2"><input type="checkbox" data-multi="${f.id}" value="${i}"${sel.has(i)?' checked':''}><span>${esc(DS.cols[i].name)}</span></label>`).join('')}</fieldset>`;}
    case 'alt':return `<label class="fld"><span class="lbl">Alternative hypothesis</span><select id="${id}">${ALT.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></label>`;
    case 'selnum':case 'sel':return `<label class="fld">${L}<select id="${id}">${f.options.map(o=>{const [v,l]=Array.isArray(o)?o:[o,o];return `<option value="${v}"${String(v)===String(f.value)?' selected':''}>${l}</option>`;}).join('')}</select></label>`;
    case 'check':return `<label class="fld chk"><input type="checkbox" id="${id}"${f.value?' checked':''}><span>${f.label}</span></label>`;
    default:return `<label class="fld">${L}<input id="${id}" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${f.value===undefined?'':f.value}"></label>`;
  }
}
function pickDefault(list,tok,gi){
  if(!list.length)return '';
  if(tok==='last')return list[list.length-1];
  if(tok==='second')return list[Math.min(1,list.length-1)];
  if(tok==='n-2')return list[Math.max(0,list.length-2)];
  if(tok==='two')return list.find(i=>DS.cols[i].uniq===2)??list[0];
  if(tok==='lasttwo')return [...list].reverse().find(i=>DS.cols[i].uniq===2)??list[0];
  if(tok==='multi')return list.find(i=>DS.cols[i].type==='cat'&&DS.cols[i].uniq>=3&&DS.cols[i].uniq<=8)??list.find(i=>DS.cols[i].uniq>=3)??list[0];
  return list[0];
}
function makeLab(pre,specs,render){
  const sel=$('#'+pre+'sel'),form=$('#'+pre+'form'),out=$('#'+pre+'res'),desc=$('#'+pre+'desc');let spec=specs[0];
  const g=id=>$('#'+pre+'-'+id);
  function syncLevels(){
    spec.fields.filter(f=>f.type==='level').forEach(f=>{
      const el=g(f.id),gs=g(f.of);if(!el||!gs||gs.value==='')return;
      const lv=levelsOf(+gs.value),keep=el.value;
      el.innerHTML=lv.map(l=>`<option value="${esc(l)}">${esc(l)}</option>`).join('');
      el.value=lv.includes(keep)?keep:(lv[f.idx]??lv[0]);
    });
  }
  function build(){
    spec=specs.find(s=>s.id===sel.value)||specs[0];desc.textContent=spec.desc;
    form.innerHTML=spec.fields.map(f=>fieldHTML(pre,f)).join('');
    spec.fields.forEach(f=>{
      if(f.type==='num'||f.type==='grp'){const el=g(f.id),list=f.type==='num'?numCols():grpCols();if(list.length)el.value=pickDefault(list,f.def);}
    });
    syncLevels();
    spec.fields.forEach(f=>{if(f.follow){const el=g(f.id),src=g(f.follow);if(src&&src.value!==''){el.value=String(Math.round(mean(numVals(+src.value))*100)/100);}}});
    run();
  }
  function read(){
    const v={};
    spec.fields.forEach(f=>{
      const el=g(f.id);
      if(f.type==='num'||f.type==='grp'){v[f.id]=el.value===''?NaN:parseInt(el.value,10);need(!isNaN(v[f.id]),f.type==='num'?'This needs a numeric column. Load a CSV that has one.':'This needs a column with 2 to 30 distinct values (for example a group or category).');}
      else if(f.type==='multi')v[f.id]=$$('input[data-multi="'+f.id+'"]:checked',form).map(x=>+x.value);
      else if(f.type==='level'||f.type==='sel'||f.type==='alt')v[f.id]=el.value;
      else if(f.type==='selnum')v[f.id]=parseFloat(el.value);
      else if(f.type==='check')v[f.id]=el.checked;
      else{v[f.id]=parseFloat(el.value);need(isFinite(v[f.id]),`Enter a number for “${f.label}”.`);}
    });
    return v;
  }
  let runSeq=0;
  function run(){
    const seq=++runSeq;
    const done=(o,v)=>{if(seq!==runSeq)return;out.innerHTML=render(o,v,spec);addAIBtn(out);
      const ab=out.querySelector('.apa-copy');if(ab)ab.addEventListener('click',()=>copyText(ab.dataset.apa,'APA result copied.'));
      drawCharts(out);};
    const fail=e=>{if(seq!==runSeq)return;out.innerHTML=`<div class="card"><p class="err">${esc(e.message||String(e))}</p></div>`;drawCharts(out);};
    try{
      const v=read();
      if(spec.runAsync){
        out.innerHTML='<div class="card"><p class="muted">Calculating…</p></div>';
        spec.runAsync(v).then(o=>done(o,v),fail);
      }else done(spec.run(v),v);
    }catch(e){fail(e);}
  }
  sel.addEventListener('change',build);
  form.addEventListener('change',e=>{const f=spec.fields.find(x=>`${pre}-${x.id}`===e.target.id);if(f&&f.type==='grp')syncLevels();if(f&&f.type==='num'){spec.fields.forEach(q=>{if(q.follow===f.id){g(q.id).value=String(Math.round(mean(numVals(+e.target.value))*100)/100);}});}run();});
  form.addEventListener('input',e=>{if(e.target.type==='text')run();});
  build();
}

/* ---------- test spec fields ---------- */
const F={
  alpha:{id:'alpha',type:'selnum',label:'Significance level',options:alphaOpts,value:0.05},
  lvl:{id:'lvl',type:'selnum',label:'Confidence level',options:lvlOpts,value:0.95},
  alt:{id:'alt',type:'alt'}
};
const twoGroupFields=[{id:'y',type:'num',label:'Outcome (numeric)',def:'last'},{id:'g',type:'grp',label:'Grouped by',def:'two'},{id:'a',type:'level',of:'g',idx:0,label:'Group 1'},{id:'b',type:'level',of:'g',idx:1,label:'Group 2'}];
function twoGroups(v,min){
  need(v.a!==v.b,'Pick two different groups.');
  const m=byGroup(v.y,v.g),A=m.get(v.a),B=m.get(v.b);
  need(A&&B&&A.length>=min&&B.length>=min,`Each group needs at least ${min} non-missing values.`);
  return {A,B};
}
function groupStatsTable(items){
  return tbl(['Group','n','Mean','Std. dev.','Median'],items.map(([n,a])=>{const d=describe(a);return [esc(n),d.n,fmt(d.mean),fmt(d.sd),fmt(d.median)];}));
}
const TESTS=[
 {id:'t1',grp:'Compare means',name:'One-sample t-test',desc:'Is the mean of a column different from a target value?',
  fields:[{id:'x',type:'num',label:'Column',def:'last'},{id:'mu0',type:'number',label:'Hypothesized mean μ₀',value:0,follow:'x'},F.alt,F.alpha],
  run(v){
    const a=numVals(v.x);need(a.length>=3,'Need at least 3 non-missing values.');
    const n=a.length,m=mean(a),s=sd(a);need(s>0,'All values are identical, so the test is undefined.');
    const se=s/Math.sqrt(n),t=(m-v.mu0)/se,df=n-1,p=pT(t,df,v.alt),d=(m-v.mu0)/s,tc=tInv(1-v.alpha/2,df),nm=colName(v.x);
    return {apa:'t',name:'One-sample t-test',h0:`μ = ${v.mu0}`,h1:altSym(v.alt,'μ',v.mu0),statLabel:'t',stat:t,df,p,alpha:v.alpha,effect:{label:"Cohen's d",value:d,note:mag(d,[.2,.5,.8])},
      details:[['Column',esc(nm)],['n',n],['Sample mean x̄',fmt(m)],['Std. deviation s',fmt(s)],['Std. error',fmt(se)],[`${fmt((1-v.alpha)*100,3)}% CI for μ`,`${fmt(m-tc*se)} to ${fmt(m+tc*se)}`]],
      plot:{dist:'t',params:{df},stat:t,alt:v.alt},hist:a,
      sig:`The mean of ${esc(nm)} ${dirWord[v.alt]} ${v.mu0} by more than random sampling would usually produce.`,ns:`There is not enough evidence that the mean of ${esc(nm)} ${dirWord[v.alt]} ${v.mu0}.`};
  }},
 {id:'t2',grp:'Compare means',name:'Two-sample t-test',desc:'Do two groups have different means? Welch is the safe default; Student assumes equal variances.',
  fields:[...twoGroupFields,{id:'eq',type:'sel',label:'Variance assumption',options:[['welch','Welch (unequal variances)'],['pooled','Student (equal variances)']],value:'welch'},F.alt,F.alpha],
  run(v){
    const {A,B}=twoGroups(v,2),w=welch(A,B,v.eq==='pooled');need(isFinite(w.t),'Both groups have zero variance, so the test is undefined.');
    const p=pT(w.t,w.df,v.alt),tc=tInv(1-v.alpha/2,w.df),nm=colName(v.y);
    return {apa:'t',apaLabel:v.eq==='pooled'?"Student's":"Welch's",name:v.eq==='pooled'?"Student's two-sample t-test":"Welch's two-sample t-test",h0:`μ(${esc(v.a)}) = μ(${esc(v.b)})`,h1:altSym(v.alt,`μ(${esc(v.a)})`,`μ(${esc(v.b)})`),statLabel:'t',stat:w.t,df:w.df,p,alpha:v.alpha,
      effect:{label:"Cohen's d",value:w.d,note:mag(w.d,[.2,.5,.8])},
      details:[['Mean difference',fmt(w.diff)],['Std. error of difference',fmt(w.se)],[`${fmt((1-v.alpha)*100,3)}% CI for difference`,`${fmt(w.diff-tc*w.se)} to ${fmt(w.diff+tc*w.se)}`]],
      html:groupStatsTable([[v.a,A],[v.b,B]]),plot:{dist:'t',params:{df:w.df},stat:w.t,alt:v.alt},groups:[{name:v.a,values:A},{name:v.b,values:B}],
      sig:`${esc(nm)} differs between ${esc(v.a)} and ${esc(v.b)} more than chance alone would explain (direction: ${altSym(v.alt,esc(v.a),esc(v.b))}).`,ns:`The data do not show a reliable difference in ${esc(nm)} between ${esc(v.a)} and ${esc(v.b)}.`};
  }},
 {id:'pt',grp:'Compare means',name:'Paired t-test',desc:'Same subjects measured twice (before/after). Tests whether the average change is zero.',
  fields:[{id:'x',type:'num',label:'Measurement 1 (before)',def:'n-2'},{id:'y',type:'num',label:'Measurement 2 (after)',def:'last'},F.alt,F.alpha],
  run(v){
    need(v.x!==v.y,'Pick two different columns.');
    const [x,y]=pairVals(v.x,v.y);need(x.length>=3,'Need at least 3 complete pairs.');
    const d=y.map((q,i)=>q-x[i]),n=d.length,m=mean(d),s=sd(d);need(s>0,'All differences are identical, so the test is undefined.');
    const se=s/Math.sqrt(n),t=m/se,df=n-1,p=pT(t,df,v.alt),tc=tInv(1-v.alpha/2,df),dz=m/s;
    return {apa:'t',name:'Paired t-test',h0:'mean difference = 0',h1:altSym(v.alt,'mean difference',0)+` (${esc(colName(v.y))} − ${esc(colName(v.x))})`,statLabel:'t',stat:t,df,p,alpha:v.alpha,effect:{label:"Cohen's d_z",value:dz,note:mag(dz,[.2,.5,.8])},
      details:[['Complete pairs',n],[`Mean change (${esc(colName(v.y))} − ${esc(colName(v.x))})`,fmt(m)],['Std. deviation of changes',fmt(s)],[`${fmt((1-v.alpha)*100,3)}% CI for change`,`${fmt(m-tc*se)} to ${fmt(m+tc*se)}`]],
      plot:{dist:'t',params:{df},stat:t,alt:v.alt},hist:d,
      sig:`The average change from ${esc(colName(v.x))} to ${esc(colName(v.y))} is not zero (mean change ${fmt(m)}).`,ns:`The average change is consistent with zero.`};
  }},
 {id:'an',grp:'Compare means',name:'One-way ANOVA',desc:'Do three or more groups share the same mean? Includes pairwise comparisons that control the overall error rate.',
  fields:[{id:'y',type:'num',label:'Outcome (numeric)',def:'last'},{id:'g',type:'grp',label:'Grouped by',def:'multi'},{id:'pw',type:'sel',label:'Pairwise comparisons',options:[['tukey','Tukey HSD (recommended)'],['bonf','Welch t with Bonferroni']],value:'tukey'},F.alpha],
  run(v){
    const m=byGroup(v.y,v.g),items=Array.from(m.entries()).filter(([,a])=>a.length>=2).sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true}));
    need(items.length>=2,'Need at least 2 groups with 2 or more values each.');
    const r=anova(items.map(i=>i[1])),nm=colName(v.y);let pairs='';
    if(items.length>2&&v.pw==='tukey'){const k=items.length,msw=r.ssw/r.df2,qc=qtukey(1-v.alpha,k,r.df2),rows=[];
      for(let i=0;i<k;i++)for(let j=i+1;j<k;j++){const A=items[i][1],B=items[j][1],diff=mean(A)-mean(B),se=Math.sqrt(msw/2*(1/A.length+1/B.length)),pp=Math.min(1,Math.max(0,1-ptukey(Math.abs(diff)/se,k,r.df2))),hw=qc*se;
        rows.push([`${esc(items[i][0])} vs ${esc(items[j][0])}`,fmt(diff),`${fmt(diff-hw)} to ${fmt(diff+hw)}`,{h:fmtP(pp),c:pp<v.alpha?'s':''}]);}
      pairs=`<h3 style="margin-top:6px">Pairwise comparisons (Tukey HSD)</h3>`+tbl(['Pair','Mean diff.',`${fmt((1-v.alpha)*100,3)}% CI of difference`,'Adj. p'],rows);}
    else if(items.length>2){const K=items.length*(items.length-1)/2,rows=[];for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){const w=welch(items[i][1],items[j][1],false),pp=Math.min(1,pT(w.t,w.df,'two')*K);rows.push([`${esc(items[i][0])} vs ${esc(items[j][0])}`,fmt(w.diff),fmt(w.d,3),{h:fmtP(pp),c:pp<v.alpha?'s':''}]);}
      pairs=`<h3 style="margin-top:6px">Pairwise comparisons (Welch, Bonferroni-adjusted)</h3>`+tbl(['Pair','Mean diff.','Cohen\'s d','Adj. p'],rows);}
    return {apa:'F',name:'One-way ANOVA',h0:'all group means are equal',h1:'at least one group mean differs',statLabel:'F',stat:r.F,df:[r.df1,r.df2],p:r.p,alpha:v.alpha,effect:{label:'η² (eta squared)',value:r.eta2,note:mag(r.eta2,[.01,.06,.14])},
      details:[['Groups',r.k],['Total n',r.N],['Between-group SS',fmt(r.ssb)],['Within-group SS',fmt(r.ssw)]],html:groupStatsTable(items)+pairs,
      plot:{dist:'f',params:{d1:r.df1,d2:r.df2},stat:r.F,alt:'right'},groups:items.map(([n,a])=>({name:n,values:a})),
      sig:`${esc(nm)} is not the same across all groups (η² = ${fmt(r.eta2,3)}: about ${fmt(r.eta2*100,3)}% of the variation is between groups). See the pairwise table to find which groups differ.`,ns:`${esc(nm)} does not differ detectably across the groups.`};
  }},
 {id:'mw',grp:'Nonparametric',name:'Mann–Whitney U test',desc:'Rank-based alternative to the two-sample t-test. Use for skewed data or small samples.',
  fields:[...twoGroupFields,F.alt,F.alpha],
  run(v){
    const {A,B}=twoGroups(v,2),n1=A.length,n2=B.length,N=n1+n2,all=A.concat(B),rk=ranks(all),R1=sum(rk.slice(0,n1)),U1=R1-n1*(n1+1)/2;
    const cnt=new Map();all.forEach(x=>cnt.set(x,(cnt.get(x)||0)+1));let tie=0;cnt.forEach(c=>{tie+=c**3-c;});
    const mu=n1*n2/2,sg=Math.sqrt(n1*n2/12*((N+1)-tie/(N*(N-1))));need(sg>0,'All values are identical.');
    const dlt=U1-mu,cc=v.alt==='two'?0.5*Math.sign(dlt):(v.alt==='greater'?0.5:-0.5),z=(dlt-cc)/sg,p=Math.min(1,pZ(z,v.alt)),rb=2*U1/(n1*n2)-1,nm=colName(v.y);
    return {apa:'U',apaStat:U1,name:'Mann–Whitney U test (normal approximation)',h0:`${esc(nm)} distributions of ${esc(v.a)} and ${esc(v.b)} are the same`,h1:`${esc(v.a)} tends to be ${v.alt==='two'?'different from':v.alt==='greater'?'larger than':'smaller than'} ${esc(v.b)}`,statLabel:'z',stat:z,df:null,p,alpha:v.alpha,
      effect:{label:'Rank-biserial r',value:rb,note:mag(rb,[.1,.3,.5])},details:[['U (group 1)',fmt(U1)],['Median group 1',fmt(describe(A).median)],['Median group 2',fmt(describe(B).median)],['Ties corrected','yes']],
      html:groupStatsTable([[v.a,A],[v.b,B]]),plot:{dist:'z',stat:z,alt:v.alt},groups:[{name:v.a,values:A},{name:v.b,values:B}],
      sig:`Values of ${esc(nm)} in ${esc(v.a)} and ${esc(v.b)} are shifted relative to each other.`,ns:`No reliable shift in ${esc(nm)} between ${esc(v.a)} and ${esc(v.b)}.`};
  }},
 {id:'ft',grp:'Assumptions',name:'F-test for two variances',desc:'Do two groups have different spread? Sensitive to non-normal data.',
  fields:[...twoGroupFields,F.alt,F.alpha],
  run(v){
    const {A,B}=twoGroups(v,2),v1=vari(A),v2=vari(B);need(v2>0,'Group 2 has zero variance.');
    const F_=v1/v2,d1=A.length-1,d2=B.length-1,lo=fCdf(F_,d1,d2),hi=fSf(F_,d1,d2),p=v.alt==='two'?Math.min(1,2*Math.min(lo,hi)):(v.alt==='greater'?hi:lo);
    return {name:'F-test for equality of variances',h0:`σ²(${esc(v.a)}) = σ²(${esc(v.b)})`,h1:altSym(v.alt,`σ²(${esc(v.a)})`,`σ²(${esc(v.b)})`),statLabel:'F',stat:F_,df:[d1,d2],p,alpha:v.alpha,
      details:[['Variance group 1',fmt(v1)],['Variance group 2',fmt(v2)],['Ratio s₁²/s₂²',fmt(F_)]],html:groupStatsTable([[v.a,A],[v.b,B]]),plot:{dist:'f',params:{d1,d2},stat:F_,alt:F_>1?'right':'left'},
      note:'The plot shows the tail on the side of the observed ratio; for a two-sided test the p-value doubles that tail.',
      sig:`The spread of ${esc(colName(v.y))} differs between the groups.`,ns:`The groups have similar spread.`};
  }},
 {id:'cs',grp:'Relationships',name:'Chi-square test of independence',desc:'Are two categorical variables related? Works on counts of each combination.',
  fields:[{id:'a',type:'grp',label:'Variable 1 (rows)',def:'first'},{id:'b',type:'grp',label:'Variable 2 (columns)',def:'last'},F.alpha],
  run(v){
    need(v.a!==v.b,'Pick two different columns.');
    const c=contingency(v.a,v.b);need(c.ra.length>=2&&c.cb.length>=2,'Each variable needs at least 2 levels.');
    const r=chiSq(c.t);const rows=c.t.map((row,i)=>[esc(c.ra[i]),...row.map((o,j)=>`${o} <small>(${fmt(r.E[i][j],3)})</small>`)]);
    return {apa:'chi2',apaN:r.N,name:'Chi-square test of independence',h0:'the two variables are independent',h1:'the two variables are associated',statLabel:'χ²',stat:r.x2,df:r.df,p:r.p,alpha:v.alpha,effect:{label:"Cramér's V",value:r.V,note:mag(r.V,[.1,.3,.5])},
      details:[['Observations',r.N],['Smallest expected count',fmt(r.minE,3)]],html:`<h3>Observed counts (expected)</h3>`+tbl([esc(colName(v.a))+' ↓ / '+esc(colName(v.b))+' →',...c.cb.map(esc)],rows),
      plot:{dist:'chisq',params:{df:r.df},stat:r.x2,alt:'right'},note:r.minE<5?'Some expected counts are below 5, so the chi-square approximation may be unreliable. Consider merging rare categories.':'',
      sig:`${esc(colName(v.a))} and ${esc(colName(v.b))} are associated; the pattern of counts is unlikely under independence.`,ns:`No evidence that ${esc(colName(v.a))} and ${esc(colName(v.b))} are related.`};
  }},
 {id:'cr',grp:'Relationships',name:'Correlation test',desc:'Is there a linear (Pearson) or monotonic (Spearman) relationship between two numeric columns?',
  fields:[{id:'x',type:'num',label:'Variable X',def:'second'},{id:'y',type:'num',label:'Variable Y',def:'last'},{id:'m',type:'sel',label:'Method',options:[['pearson','Pearson'],['spearman','Spearman (rank)']],value:'pearson'},F.alt,F.alpha],
  run(v){
    need(v.x!==v.y,'Pick two different columns.');
    let [x,y]=pairVals(v.x,v.y);need(x.length>=4,'Need at least 4 complete pairs.');
    const raw=[x,y];if(v.m==='spearman'){x=ranks(x);y=ranks(y);}
    const n=x.length,r=pearson(x,y);need(isFinite(r),'One of the variables has no variation.');
    const df=n-2,t=Math.abs(r)>=1?Infinity:r*Math.sqrt(df/(1-r*r)),p=Math.abs(r)>=1?0:pT(t,df,v.alt),z=Math.atanh(Math.min(.999999,Math.abs(r)))*Math.sign(r),zc=normInv(1-v.alpha/2),se=1/Math.sqrt(n-3);
    return {apa:'r',apaLabel:v.m==='pearson'?'r':'r_s',name:`${v.m==='pearson'?'Pearson':'Spearman'} correlation test`,h0:'ρ = 0 (no correlation)',h1:altSym(v.alt,'ρ',0),statLabel:'t',stat:t,df,p,alpha:v.alpha,effect:{label:`r (${v.m})`,value:r,note:mag(r,[.1,.3,.5])},
      details:[['Complete pairs',n],['r²',fmt(r*r)],[`${fmt((1-v.alpha)*100,3)}% CI for ρ (Fisher z)`,n>3?`${fmt(Math.tanh(z-zc*se))} to ${fmt(Math.tanh(z+zc*se))}`:'—']],
      plot:isFinite(t)?{dist:'t',params:{df},stat:t,alt:v.alt}:null,scatter:{x:raw[0],y:raw[1],xl:colName(v.x),yl:colName(v.y)},
      sig:`${esc(colName(v.x))} and ${esc(colName(v.y))} are ${r>0?'positively':'negatively'} related (r = ${fmt(r,3)}). Correlation does not show cause.`,ns:`No reliable ${v.m==='pearson'?'linear ':''}relationship between ${esc(colName(v.x))} and ${esc(colName(v.y))}.`};
  }},
 {id:'p1',grp:'Proportions',name:'One-proportion z-test',desc:'Is a success rate different from a target? Enter counts directly.',
  fields:[{id:'x',type:'int',label:'Successes x',value:58},{id:'n',type:'int',label:'Trials n',value:100},{id:'p0',type:'number',label:'Hypothesized p₀',value:0.5},F.alt,F.alpha],
  run(v){
    need(Number.isInteger(v.x)&&Number.isInteger(v.n)&&v.n>0&&v.x>=0&&v.x<=v.n,'Successes and trials must be whole numbers with 0 ≤ x ≤ n.');need(v.p0>0&&v.p0<1,'p₀ must be between 0 and 1.');
    const ph=v.x/v.n,z=(ph-v.p0)/Math.sqrt(v.p0*(1-v.p0)/v.n),p=pZ(z,v.alt),h=2*Math.asin(Math.sqrt(ph))-2*Math.asin(Math.sqrt(v.p0)),[wl,wh]=wilson(v.x,v.n,normInv(1-v.alpha/2));
    return {name:'One-proportion z-test',h0:`p = ${v.p0}`,h1:altSym(v.alt,'p',v.p0),statLabel:'z',stat:z,df:null,p,alpha:v.alpha,effect:{label:"Cohen's h",value:h,note:mag(h,[.2,.5,.8])},
      details:[['Sample proportion p̂',fmt(ph)],[`${fmt((1-v.alpha)*100,3)}% Wilson CI`,`${fmt(wl)} to ${fmt(wh)}`],['n·p₀ and n·(1−p₀)',`${fmt(v.n*v.p0,3)} and ${fmt(v.n*(1-v.p0),3)}`]],plot:{dist:'z',stat:z,alt:v.alt},
      note:(v.n*v.p0<10||v.n*(1-v.p0)<10)?'n·p₀ or n·(1−p₀) is below 10, so the normal approximation is rough.':'',
      sig:`The true proportion ${dirWord[v.alt]} ${v.p0}.`,ns:`The data are consistent with p = ${v.p0}.`};
  }},
 {id:'p2',grp:'Proportions',name:'Two-proportion z-test',desc:'Do two groups have different success rates? Enter counts for each group.',
  fields:[{id:'x1',type:'int',label:'Group 1 successes',value:45},{id:'n1',type:'int',label:'Group 1 trials',value:100},{id:'x2',type:'int',label:'Group 2 successes',value:30},{id:'n2',type:'int',label:'Group 2 trials',value:90},F.alt,F.alpha],
  run(v){
    for(const [x,n] of [[v.x1,v.n1],[v.x2,v.n2]])need(Number.isInteger(x)&&Number.isInteger(n)&&n>0&&x>=0&&x<=n,'Counts must be whole numbers with 0 ≤ successes ≤ trials.');
    const p1=v.x1/v.n1,p2=v.x2/v.n2,pp=(v.x1+v.x2)/(v.n1+v.n2),se=Math.sqrt(pp*(1-pp)*(1/v.n1+1/v.n2));need(se>0,'Both groups are all successes or all failures.');
    const z=(p1-p2)/se,p=pZ(z,v.alt),sew=Math.sqrt(p1*(1-p1)/v.n1+p2*(1-p2)/v.n2),zc=normInv(1-v.alpha/2),h=2*Math.asin(Math.sqrt(p1))-2*Math.asin(Math.sqrt(p2));
    return {name:'Two-proportion z-test',h0:'p₁ = p₂',h1:altSym(v.alt,'p₁','p₂'),statLabel:'z',stat:z,df:null,p,alpha:v.alpha,effect:{label:"Cohen's h",value:h,note:mag(h,[.2,.5,.8])},
      details:[['p̂₁',fmt(p1)],['p̂₂',fmt(p2)],['Difference p̂₁ − p̂₂',fmt(p1-p2)],[`${fmt((1-v.alpha)*100,3)}% CI for difference`,`${fmt(p1-p2-zc*sew)} to ${fmt(p1-p2+zc*sew)}`],['Pooled proportion',fmt(pp)]],plot:{dist:'z',stat:z,alt:v.alt},
      sig:`The two success rates ${v.alt==='two'?'differ':v.alt==='greater'?'show group 1 higher':'show group 1 lower'}.`,ns:`No reliable difference between the two success rates.`};
  }},
 {id:'jb',grp:'Assumptions',name:'Normality (Jarque–Bera)',desc:'Does a column look normally distributed? Based on skewness and kurtosis; best with n ≥ 30.',
  fields:[{id:'x',type:'num',label:'Column',def:'last'},F.alpha],
  run(v){
    const a=numVals(v.x);need(a.length>=8,'Need at least 8 values.');const d=describe(a);need(d.sd>0,'All values are identical.');
    const jb=d.n/6*(d.skew**2+d.kurt**2/4),p=chi2Sf(jb,2);
    return {name:'Jarque–Bera normality test',h0:'the data are normally distributed',h1:'the data are not normally distributed',statLabel:'JB',stat:jb,df:2,p,alpha:v.alpha,
      details:[['n',d.n],['Skewness',fmt(d.skew)],['Excess kurtosis',fmt(d.kurt)]],plot:{dist:'chisq',params:{df:2},stat:jb,alt:'right'},hist:a,
      sig:`${esc(colName(v.x))} departs from a normal shape. Prefer rank-based tests or transformations.`,ns:`${esc(colName(v.x))} is consistent with a normal shape (this does not prove normality).`};
  }},
 {id:'sw',grp:'Assumptions',name:'Normality (Shapiro–Wilk)',desc:'The most widely used normality test, for 3 to 5000 values. Read it together with the Q–Q plot.',
  fields:[{id:'x',type:'num',label:'Column',def:'last'},F.alpha],
  run(v){
    const a=numVals(v.x);need(a.length>=3,'Need at least 3 values.');need(a.length<=5000,'Shapiro–Wilk works for up to 5000 values. Use Jarque–Bera for larger samples.');
    const d=describe(a);need(d.sd>0,'All values are identical.');const r=swilk(a);need(r,'The statistic could not be computed.');
    return {name:'Shapiro–Wilk normality test',h0:'the data come from a normal distribution',h1:'the data do not come from a normal distribution',statLabel:'W',stat:r.W,df:null,p:r.p,alpha:v.alpha,
      details:[['n',d.n],['Skewness',fmt(d.skew)],['Excess kurtosis',fmt(d.kurt)]],qq:a,hist:a,
      sig:`${esc(colName(v.x))} departs from a normal shape. Check the Q–Q plot to see how, then prefer rank-based tests or a transformation such as the log.`,ns:`${esc(colName(v.x))} is consistent with a normal shape (this does not prove normality).`,
      note:'With very large samples even harmless departures become significant, and with very small samples the test has little power. Judge the Q–Q plot as well.'};
  }},
 {id:'kw',grp:'Nonparametric',name:'Kruskal–Wallis test',desc:'Rank-based alternative to one-way ANOVA for three or more groups.',
  fields:[{id:'y',type:'num',label:'Outcome (numeric)',def:'last'},{id:'g',type:'grp',label:'Grouped by',def:'multi'},F.alpha],
  run(v){
    const items=Array.from(byGroup(v.y,v.g).entries()).sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true}));
    need(items.length>=2,'Need at least 2 groups with values.');
    const all=[].concat(...items.map(i=>i[1])),N=all.length,rk=ranks(all);let pos=0,H=0;
    const gs=items.map(([n,a])=>{const r=sum(rk.slice(pos,pos+a.length));pos+=a.length;H+=r*r/a.length;return [n,a,r];});
    H=12/(N*(N+1))*H-3*(N+1);
    const cnt=new Map();all.forEach(x=>cnt.set(x,(cnt.get(x)||0)+1));let tie=0;cnt.forEach(c=>{tie+=c**3-c;});
    const corr=1-tie/(N**3-N);need(corr>0,'All values are identical.');H/=corr;
    const df=items.length-1,p=chi2Sf(H,df),eps=H/(N-1);
    return {apa:'H',name:'Kruskal–Wallis test',h0:'all groups come from the same distribution',h1:'at least one group tends to have larger or smaller values',statLabel:'H',stat:H,df,p,alpha:v.alpha,effect:{label:'ε² (epsilon squared)',value:eps,note:mag(eps,[.01,.08,.26])},
      details:[['Groups',items.length],['Total n',N],['Tie correction factor',fmt(corr)]],
      html:tbl(['Group','n','Median','Mean rank'],gs.map(([n,a,r])=>[esc(n),a.length,fmt(describe(a).median),fmt(r/a.length)])),
      plot:{dist:'chisq',params:{df},stat:H,alt:'right'},groups:items.map(([n,a])=>({name:n,values:a})),
      sig:`The distribution of ${esc(colName(v.y))} differs between groups. Follow up with pairwise Mann–Whitney tests and adjust for multiple comparisons.`,ns:`No detectable difference in ${esc(colName(v.y))} across the groups.`};
  }},
 {id:'wsr',grp:'Nonparametric',name:'Wilcoxon signed-rank test',desc:'Rank-based alternative to the paired t-test. Uses the size and sign of each change.',
  fields:[{id:'x',type:'num',label:'Measurement 1 (before)',def:'n-2'},{id:'y',type:'num',label:'Measurement 2 (after)',def:'last'},F.alt,F.alpha],
  run(v){
    need(v.x!==v.y,'Pick two different columns.');
    const [x,y]=pairVals(v.x,v.y),d=y.map((q,i)=>q-x[i]).filter(q=>q!==0);need(d.length>=6,'Need at least 6 non-zero differences.');
    const n=d.length,rk=ranks(d.map(Math.abs));let Wp=0,Wm=0;d.forEach((q,i)=>{if(q>0)Wp+=rk[i];else Wm+=rk[i];});
    const cnt=new Map();d.forEach(q=>{const a=Math.abs(q);cnt.set(a,(cnt.get(a)||0)+1);});let tie=0;cnt.forEach(c=>{tie+=c**3-c;});
    const mu=n*(n+1)/4,sg=Math.sqrt(n*(n+1)*(2*n+1)/24-tie/48),dl=Wp-mu,cc=v.alt==='two'?0.5*Math.sign(dl):(v.alt==='greater'?0.5:-0.5),z=(dl-cc)/sg,p=Math.min(1,pZ(z,v.alt)),rb=(Wp-Wm)/(Wp+Wm);
    const nm=`${esc(colName(v.y))} − ${esc(colName(v.x))}`;
    return {name:'Wilcoxon signed-rank test (normal approximation)',h0:`the median of (${nm}) is 0`,h1:`the median of (${nm}) ${v.alt==='two'?'≠':v.alt==='greater'?'>':'<'} 0`,statLabel:'z',stat:z,df:null,p,alpha:v.alpha,effect:{label:'Rank-biserial r',value:rb,note:mag(rb,[.1,.3,.5])},
      details:[['Non-zero differences',n],['W⁺ (sum of positive ranks)',fmt(Wp)],['W⁻ (sum of negative ranks)',fmt(Wm)],['Median change',fmt(describe(d).median)]],
      plot:{dist:'z',stat:z,alt:v.alt},hist:d,
      sig:`There is a consistent shift between ${esc(colName(v.x))} and ${esc(colName(v.y))}.`,ns:`No consistent shift between ${esc(colName(v.x))} and ${esc(colName(v.y))}.`};
  }},
 {id:'lev',grp:'Assumptions',name:'Levene test (equal variances)',desc:'Do several groups have the same spread? Uses deviations from each group median (Brown–Forsythe), which is robust to non-normal data.',
  fields:[{id:'y',type:'num',label:'Outcome (numeric)',def:'last'},{id:'g',type:'grp',label:'Grouped by',def:'multi'},F.alpha],
  run(v){
    const items=Array.from(byGroup(v.y,v.g).entries()).filter(([,a])=>a.length>=2).sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true}));
    need(items.length>=2,'Need at least 2 groups with 2 or more values each.');
    const r=anova(items.map(([,a])=>{const md=describe(a).median;return a.map(x=>Math.abs(x-md));}));
    return {name:'Levene test (Brown–Forsythe)',h0:'all group variances are equal',h1:'at least one group variance differs',statLabel:'F',stat:r.F,df:[r.df1,r.df2],p:r.p,alpha:v.alpha,
      details:[['Groups',r.k],['Total n',r.N]],html:tbl(['Group','n','Std. dev.','Variance'],items.map(([n,a])=>[esc(n),a.length,fmt(sd(a)),fmt(vari(a))])),
      plot:{dist:'f',params:{d1:r.df1,d2:r.df2},stat:r.F,alt:'right'},groups:items.map(([n,a])=>({name:n,values:a})),
      sig:`The spread of ${esc(colName(v.y))} is not the same in all groups. Prefer Welch's t-test or Games–Howell style comparisons over equal-variance methods.`,ns:`The groups have similar spread, so equal-variance methods are reasonable.`};
  }},
 {id:'fe',grp:'Relationships',name:"Fisher's exact test (2×2)",desc:'Exact test for a 2×2 table of counts. Best when counts are small.',
  fields:[{id:'a',type:'int',label:'Group 1, outcome yes (a)',value:8},{id:'b',type:'int',label:'Group 1, outcome no (b)',value:2},{id:'c',type:'int',label:'Group 2, outcome yes (c)',value:1},{id:'d',type:'int',label:'Group 2, outcome no (d)',value:9},F.alt,F.alpha],
  run(v){
    for(const q of [v.a,v.b,v.c,v.d])need(Number.isInteger(q)&&q>=0,'Counts must be whole numbers of 0 or more.');
    const a=v.a,b=v.b,c=v.c,d=v.d,r1=a+b,r2=c+d,c1=a+c,N=r1+r2;need(r1>0&&r2>0&&c1>0&&c1<N,'Each row and column needs at least one observation.');
    const lp=k=>logChoose(r1,k)+logChoose(r2,c1-k)-logChoose(N,c1),lo=Math.max(0,c1-r2),hi=Math.min(r1,c1),pa=Math.exp(lp(a));let pg=0,pl=0,p2=0;
    for(let k=lo;k<=hi;k++){const pk=Math.exp(lp(k));if(k>=a)pg+=pk;if(k<=a)pl+=pk;if(pk<=pa*(1+1e-7))p2+=pk;}
    const p=Math.min(1,v.alt==='two'?p2:(v.alt==='greater'?pg:pl)),or=(b*c)===0?((a*d)===0?NaN:Infinity):(a*d)/(b*c);
    return {name:"Fisher's exact test",h0:'odds ratio = 1 (outcome is independent of group)',h1:v.alt==='two'?'odds ratio ≠ 1':(v.alt==='greater'?'odds ratio > 1 (group 1 more likely to have the outcome)':'odds ratio < 1 (group 1 less likely to have the outcome)'),statLabel:'Odds ratio',stat:or,df:null,p,alpha:v.alpha,
      details:[['Group 1 rate',`${fmt(a/r1,3)} (${a}/${r1})`],['Group 2 rate',`${fmt(c/r2,3)} (${c}/${r2})`],['Total n',N]],
      html:tbl(['','Outcome yes','Outcome no','Total'],[['Group 1',a,b,r1],['Group 2',c,d,r2],['Total',c1,N-c1,N]]),
      sig:`The outcome is related to group membership (sample odds ratio ${fmt(or,3)}).`,ns:`No reliable link between group and outcome at this sample size.`};
  }},
 {id:'z1',grp:'Compare means',name:'One-sample z-test (σ known)',desc:'Use when the population standard deviation is known in advance.',
  fields:[{id:'x',type:'num',label:'Column',def:'last'},{id:'mu0',type:'number',label:'Hypothesized mean μ₀',value:0,follow:'x'},{id:'sg',type:'number',label:'Known σ',value:10},F.alt,F.alpha],
  run(v){
    const a=numVals(v.x);need(a.length>=2,'Need at least 2 values.');need(v.sg>0,'σ must be positive.');
    const n=a.length,m=mean(a),se=v.sg/Math.sqrt(n),z=(m-v.mu0)/se,p=pZ(z,v.alt),zc=normInv(1-v.alpha/2),d=(m-v.mu0)/v.sg;
    return {name:'One-sample z-test',h0:`μ = ${v.mu0}`,h1:altSym(v.alt,'μ',v.mu0),statLabel:'z',stat:z,df:null,p,alpha:v.alpha,effect:{label:"Cohen's d",value:d,note:mag(d,[.2,.5,.8])},
      details:[['n',n],['Sample mean',fmt(m)],['Known σ',fmt(v.sg)],['Std. error σ/√n',fmt(se)],[`${fmt((1-v.alpha)*100,3)}% CI for μ`,`${fmt(m-zc*se)} to ${fmt(m+zc*se)}`]],plot:{dist:'z',stat:z,alt:v.alt},hist:a,
      sig:`The mean of ${esc(colName(v.x))} ${dirWord[v.alt]} ${v.mu0}.`,ns:`The data are consistent with a mean of ${v.mu0}.`};
  }},
 {id:'t2s',grp:'Compare means',name:'Two-sample t-test (summary numbers)',desc:'No CSV needed. Enter mean, standard deviation and size for each group.',
  fields:[{id:'m1',type:'number',label:'Group 1 mean',value:78.2},{id:'s1',type:'number',label:'Group 1 std. dev.',value:8.1},{id:'n1',type:'int',label:'Group 1 size',value:35},{id:'m2',type:'number',label:'Group 2 mean',value:72.9},{id:'s2',type:'number',label:'Group 2 std. dev.',value:7.4},{id:'n2',type:'int',label:'Group 2 size',value:32},
    {id:'eq',type:'sel',label:'Variance assumption',options:[['welch','Welch (unequal variances)'],['pooled','Student (equal variances)']],value:'welch'},F.alt,F.alpha],
  run(v){
    for(const [s,n] of [[v.s1,v.n1],[v.s2,v.n2]]){need(Number.isInteger(n)&&n>=2,'Group sizes must be whole numbers of at least 2.');need(s>=0,'Standard deviations cannot be negative.');}
    const q1=v.s1**2/v.n1,q2=v.s2**2/v.n2,sp=Math.sqrt(((v.n1-1)*v.s1**2+(v.n2-1)*v.s2**2)/(v.n1+v.n2-2));let se,df;
    if(v.eq==='pooled'){se=sp*Math.sqrt(1/v.n1+1/v.n2);df=v.n1+v.n2-2;}else{se=Math.sqrt(q1+q2);df=(q1+q2)**2/(q1*q1/(v.n1-1)+q2*q2/(v.n2-1));}
    need(se>0,'Both standard deviations are zero.');
    const diff=v.m1-v.m2,t=diff/se,p=pT(t,df,v.alt),tc=tInv(1-v.alpha/2,df),d=diff/sp;
    return {apa:'t',apaLabel:v.eq==='pooled'?"Student's":"Welch's",name:v.eq==='pooled'?"Student's two-sample t-test":"Welch's two-sample t-test",h0:'μ₁ = μ₂',h1:altSym(v.alt,'μ₁','μ₂'),statLabel:'t',stat:t,df,p,alpha:v.alpha,effect:{label:"Cohen's d",value:d,note:mag(d,[.2,.5,.8])},
      details:[['Mean difference',fmt(diff)],['Std. error',fmt(se)],[`${fmt((1-v.alpha)*100,3)}% CI for difference`,`${fmt(diff-tc*se)} to ${fmt(diff+tc*se)}`]],plot:{dist:'t',params:{df},stat:t,alt:v.alt},
      sig:'The two group means differ by more than sampling variation would usually produce.',ns:'The data do not show a reliable difference between the group means.'};
  }}
];
function renderTest(o){
  const sig=o.p<o.alpha,apa=apaResult(o);
  const kp=[[o.statLabel,fmt(o.stat,4)]];
  if(o.df!==null&&o.df!==undefined)kp.push(['df',Array.isArray(o.df)?o.df.map(d=>fmt(d,4)).join(', '):fmt(o.df,4)]);
  kp.push(['p-value',fmtP(o.p)]);
  if(o.effect)kp.push([o.effect.label,fmt(o.effect.value,3),o.effect.note]);
  return `<div class="card res">
    <div class="res-head"><div><div class="eyebrow">Result</div><h3>${o.name}</h3></div><span class="badge ${sig?'sig':'ns'}">${sig?'Reject H₀':'Fail to reject H₀'}</span></div>
    <div class="hyp"><div><b>H₀</b>${o.h0}</div><div><b>H₁</b>${o.h1}</div></div>
    <div class="kpis">${kp.map(k=>`<div class="kpi"><span>${k[0]}</span><b>${k[1]}</b>${k[2]?`<em>${k[2]}</em>`:''}</div>`).join('')}</div>
    <div class="verdict ${sig?'sig':''}"><p><b>${sig?(o.p<1e-4?`p < 0.0001, below α = ${o.alpha}.`:`p = ${fmtP(o.p)} < α = ${o.alpha}.`):`p = ${fmtP(o.p)} ≥ α = ${o.alpha}.`}</b> ${sig?o.sig:o.ns}</p>
    <p class="muted" style="margin-top:4px">Statistical significance is not the same as practical importance. Check the effect size and the context.</p></div>
    ${apa?`<div class="apa-row"><div><div class="eyebrow">APA style</div><code class="apa-text">${esc(apa)}</code></div><button class="btn apa-copy" type="button" data-apa="${esc(apa)}">Copy APA</button></div>`:''}
    ${o.plot?`<div><div class="eyebrow">Null distribution · shaded area = p-value</div>${chart(w=>distSVG(nullSpec(o.plot),w),o.name+' null distribution')}</div>`:''}
    ${o.groups?`<div><div class="eyebrow">Distribution by group · box = IQR, line = median, ◆ = mean</div>${chart(w=>boxSVG(o.groups,w),o.name+' by group')}</div>`:''}
    ${o.hist?`<div><div class="eyebrow">Data distribution</div>${chart(w=>histSVG(o.hist,w),o.name+' data distribution')}</div>`:''}
    ${o.qq?`<div><div class="eyebrow">Normal Q–Q plot · points close to the line = roughly normal</div>${chart(w=>qqSVG(o.qq,w),o.name+' Q-Q plot')}</div>`:''}
    ${o.scatter?`<div>${chart(w=>scatterSVG({...o.scatter,line:(()=>{const r=regress(o.scatter.x,o.scatter.y);return {b0:r.b0,b1:r.b1};})()},w))}</div>`:''}
    ${o.html||''}
    ${tbl(['Detail','Value'],o.details.map(d=>[d[0],String(d[1])]))}
    ${o.note?`<p class="note">${o.note}</p>`:''}
  </div>`;
}

/* ---------- confidence interval specs ---------- */
const CIS=[
 {id:'mc',name:'Mean (from a column)',desc:'t-interval for the population mean, plus a bootstrap interval that makes no normality assumption.',
  fields:[{id:'x',type:'num',label:'Column',def:'last'},F.lvl],
  run(v){
    const a=numVals(v.x);need(a.length>=3,'Need at least 3 values.');const d=describe(a),df=d.n-1,al=1-v.lvl,tc=tInv(1-al/2,df),me=tc*d.se;
    const R=rng(7),B=clamp(Math.floor(2e6/d.n),200,2000),bm=[];for(let b=0;b<B;b++){let s=0;for(let i=0;i<d.n;i++)s+=a[Math.floor(R()*d.n)];bm.push(s/d.n);}bm.sort((x,y)=>x-y);
    return {name:`${fmt(v.lvl*100,3)}% confidence interval for the mean of ${esc(colName(v.x))}`,est:d.mean,estLabel:'Sample mean',margin:me,
      rows:[{method:'t-interval',lo:d.mean-me,hi:d.mean+me,est:d.mean},{method:`Bootstrap percentile (${B} resamples)`,lo:quantile(bm,al/2),hi:quantile(bm,1-al/2),est:d.mean}],
      details:[['n',d.n],['Std. deviation',fmt(d.sd)],['Std. error',fmt(d.se)],[`t critical (df = ${df})`,fmt(tc)]],
      text:`If you repeated this study many times, about ${fmt(v.lvl*100,3)}% of intervals built this way would contain the true mean. This particular interval runs from ${fmt(d.mean-me)} to ${fmt(d.mean+me)}.`};
  },
  async runAsync(v){
    const a=numVals(v.x);
    if(a.length<=2000||typeof sbWorkerRun!=='function')return this.run(v);
    need(a.length>=3,'Need at least 3 values.');const d=describe(a),df=d.n-1,al=1-v.lvl,tc=tInv(1-al/2,df),me=tc*d.se;
    const B=clamp(Math.floor(2e6/d.n),200,2000);
    const bs=await sbWorkerRun('bootstrap',{a,o:{stat:'mean',seed:7,B,alpha:al}});
    return {name:`${fmt(v.lvl*100,3)}% confidence interval for the mean of ${esc(colName(v.x))}`,est:d.mean,estLabel:'Sample mean',margin:me,
      rows:[{method:'t-interval',lo:d.mean-me,hi:d.mean+me,est:d.mean},{method:`Bootstrap percentile (${B} resamples)`,lo:bs.lo,hi:bs.hi,est:d.mean}],
      details:[['n',d.n],['Std. deviation',fmt(d.sd)],['Std. error',fmt(d.se)],[`t critical (df = ${df})`,fmt(tc)]],
      text:`If you repeated this study many times, about ${fmt(v.lvl*100,3)}% of intervals built this way would contain the true mean. This particular interval runs from ${fmt(d.mean-me)} to ${fmt(d.mean+me)}.`};
  }},
 {id:'ms',name:'Mean (from summary numbers)',desc:'Enter mean, standard deviation and sample size directly.',
  fields:[{id:'m',type:'number',label:'Sample mean x̄',value:72.5},{id:'s',type:'number',label:'Std. deviation s',value:8.4},{id:'n',type:'int',label:'Sample size n',value:40},F.lvl],
  run(v){
    need(v.n>=2&&Number.isInteger(v.n),'n must be a whole number of at least 2.');need(v.s>=0,'s cannot be negative.');
    const df=v.n-1,al=1-v.lvl,tc=tInv(1-al/2,df),se=v.s/Math.sqrt(v.n),me=tc*se;
    return {name:`${fmt(v.lvl*100,3)}% confidence interval for a mean`,est:v.m,estLabel:'Sample mean',margin:me,rows:[{method:'t-interval',lo:v.m-me,hi:v.m+me,est:v.m},{method:'z-interval (if σ is known ≈ s)',lo:v.m-normInv(1-al/2)*se,hi:v.m+normInv(1-al/2)*se,est:v.m}],
      details:[['Std. error',fmt(se)],[`t critical (df = ${df})`,fmt(tc)],['z critical',fmt(normInv(1-al/2))]],text:`The margin of error is ±${fmt(me)}. Larger samples shrink it in proportion to 1/√n.`};
  }},
 {id:'md',name:'Difference of two means',desc:'Welch interval for μ₁ − μ₂ between two groups in your data.',
  fields:[...twoGroupFields,F.lvl],
  run(v){
    const {A,B}=twoGroups(v,2),w=welch(A,B,false),al=1-v.lvl,tc=tInv(1-al/2,w.df),me=tc*w.se;
    return {name:`${fmt(v.lvl*100,3)}% CI for mean(${esc(v.a)}) − mean(${esc(v.b)})`,est:w.diff,estLabel:'Difference',margin:me,rows:[{method:'Welch interval',lo:w.diff-me,hi:w.diff+me,est:w.diff}],
      details:[['Mean group 1',fmt(w.m1)],['Mean group 2',fmt(w.m2)],['Std. error',fmt(w.se)],['Welch df',fmt(w.df)]],
      text:(w.diff-me<=0&&w.diff+me>=0)?'The interval contains 0, so a zero difference is plausible at this confidence level.':'The interval excludes 0, so the groups differ at this confidence level.'};
  }},
 {id:'pr',name:'Proportion',desc:'Three standard intervals for a success rate. Wilson is the recommended default.',
  fields:[{id:'x',type:'int',label:'Successes x',value:58},{id:'n',type:'int',label:'Trials n',value:100},F.lvl],
  run(v){
    need(Number.isInteger(v.x)&&Number.isInteger(v.n)&&v.n>0&&v.x>=0&&v.x<=v.n,'Successes and trials must be whole numbers with 0 ≤ x ≤ n.');
    const al=1-v.lvl,z=normInv(1-al/2),p=v.x/v.n,me=z*Math.sqrt(p*(1-p)/v.n),[wl,wh]=wilson(v.x,v.n,z);
    const cl=v.x===0?0:betaInv(al/2,v.x,v.n-v.x+1),cu=v.x===v.n?1:betaInv(1-al/2,v.x+1,v.n-v.x);
    return {name:`${fmt(v.lvl*100,3)}% confidence interval for a proportion`,est:p,estLabel:'Sample proportion',margin:(wh-wl)/2,
      rows:[{method:'Wilson score',lo:wl,hi:wh,est:p},{method:'Clopper–Pearson (exact)',lo:cl,hi:cu,est:p},{method:'Wald (simple, can misbehave)',lo:Math.max(0,p-me),hi:Math.min(1,p+me),est:p}],
      details:[['Successes / trials',`${v.x} / ${v.n}`],['z critical',fmt(z)]],text:'Wilson and Clopper–Pearson stay inside 0–1 and behave well for small n or extreme p. Wald is shown for comparison.'};
  }},
 {id:'vr',name:'Variance and std. deviation',desc:'Chi-square interval for the spread of a column. Assumes roughly normal data.',
  fields:[{id:'x',type:'num',label:'Column',def:'last'},F.lvl],
  run(v){
    const a=numVals(v.x);need(a.length>=3,'Need at least 3 values.');const d=describe(a),df=d.n-1,al=1-v.lvl,lo=df*d.sd**2/chi2Inv(1-al/2,df),hi=df*d.sd**2/chi2Inv(al/2,df);
    return {name:`${fmt(v.lvl*100,3)}% CI for the standard deviation of ${esc(colName(v.x))}`,est:d.sd,estLabel:'Sample std. dev.',margin:(Math.sqrt(hi)-Math.sqrt(lo))/2,rows:[{method:'σ (std. deviation)',lo:Math.sqrt(lo),hi:Math.sqrt(hi),est:d.sd}],
      details:[['Sample variance s²',fmt(d.sd**2)],['Variance CI',`${fmt(lo)} to ${fmt(hi)}`],['df',df]],text:'This interval is sensitive to non-normality; treat it as approximate if the histogram is skewed.'};
  }},
 {id:'sm',name:'Sample size for a mean',desc:'How many observations are needed so the margin of error is at most E?',
  fields:[{id:'s',type:'number',label:'Expected std. deviation σ',value:10},{id:'e',type:'number',label:'Margin of error E',value:2},F.lvl],
  run(v){
    need(v.s>0&&v.e>0,'σ and E must be positive.');const z=normInv(1-(1-v.lvl)/2),n=Math.ceil((z*v.s/v.e)**2);
    return {name:'Required sample size for a mean',size:n,sizeNote:`n = (z·σ / E)² with z = ${fmt(z)}`,rows:null,details:[['σ',fmt(v.s)],['E',fmt(v.e)],['z critical',fmt(z)],['Unrounded n',fmt((z*v.s/v.e)**2)]],text:`You need at least ${n} observations. Halving E needs about four times as many.`};
  }},
 {id:'sp',name:'Sample size for a proportion',desc:'Use p = 0.5 when you have no prior estimate; it is the most conservative choice.',
  fields:[{id:'p',type:'number',label:'Expected proportion p',value:0.5},{id:'e',type:'number',label:'Margin of error E',value:0.03},F.lvl],
  run(v){
    need(v.p>0&&v.p<1&&v.e>0,'p must be between 0 and 1, and E must be positive.');const z=normInv(1-(1-v.lvl)/2),n=Math.ceil(z*z*v.p*(1-v.p)/(v.e*v.e));
    return {name:'Required sample size for a proportion',size:n,sizeNote:`n = z²·p(1−p) / E² with z = ${fmt(z)}`,rows:null,details:[['p',fmt(v.p)],['E',fmt(v.e)],['z critical',fmt(z)]],text:`You need at least ${n} respondents for a margin of error of ±${fmt(v.e*100,3)} percentage points.`};
  }},
 {id:'pd',name:'Paired difference (before/after)',desc:'t-interval for the average change between two measurements on the same subjects.',
  fields:[{id:'x',type:'num',label:'Measurement 1 (before)',def:'n-2'},{id:'y',type:'num',label:'Measurement 2 (after)',def:'last'},F.lvl],
  run(v){
    need(v.x!==v.y,'Pick two different columns.');
    const [x,y]=pairVals(v.x,v.y);need(x.length>=3,'Need at least 3 complete pairs.');
    const d=y.map((q,i)=>q-x[i]),s=describe(d),al=1-v.lvl,me=tInv(1-al/2,s.n-1)*s.se;
    return {name:`${fmt(v.lvl*100,3)}% CI for the mean change (${esc(colName(v.y))} − ${esc(colName(v.x))})`,est:s.mean,estLabel:'Mean change',margin:me,rows:[{method:'t-interval',lo:s.mean-me,hi:s.mean+me,est:s.mean}],
      details:[['Pairs',s.n],['Std. deviation of changes',fmt(s.sd)],['Std. error',fmt(s.se)]],text:(s.mean-me<=0&&s.mean+me>=0)?'The interval contains 0, so no change is plausible.':'The interval excludes 0, so the average change is real at this confidence level.'};
  }},
 {id:'md2',name:'Median (distribution-free)',desc:'Interval for the median using the bootstrap and an order-statistic method. Good for skewed data.',
  fields:[{id:'x',type:'num',label:'Column',def:'last'},F.lvl],
  run(v){
    const a=numVals(v.x);need(a.length>=5,'Need at least 5 values.');const s=describe(a),n=s.n,al=1-v.lvl,R=rng(11),B=clamp(Math.floor(2e6/n),200,2000),bm=[];
    for(let b=0;b<B;b++){const r=[];for(let i=0;i<n;i++)r.push(a[Math.floor(R()*n)]);r.sort((p,q)=>p-q);bm.push(quantile(r,.5));}
    bm.sort((p,q)=>p-q);const z=normInv(1-al/2),lo=Math.max(1,Math.floor((n+1)/2-z*Math.sqrt(n)/2)),hi=Math.min(n,Math.ceil((n+1)/2+z*Math.sqrt(n)/2));
    return {name:`${fmt(v.lvl*100,3)}% confidence interval for the median of ${esc(colName(v.x))}`,est:s.median,estLabel:'Sample median',margin:(s.sorted[hi-1]-s.sorted[lo-1])/2,
      rows:[{method:'Order statistics (normal approx.)',lo:s.sorted[lo-1],hi:s.sorted[hi-1],est:s.median},{method:`Bootstrap percentile (${B} resamples)`,lo:quantile(bm,al/2),hi:quantile(bm,1-al/2),est:s.median}],
      details:[['n',n],['Sample median',fmt(s.median)],['Order statistics used',`${lo}th and ${hi}th smallest`]],text:'The median is less affected by extreme values than the mean. Both methods make no normality assumption.'};
  },
  async runAsync(v){
    const a=numVals(v.x);
    if(a.length<=2000||typeof sbWorkerRun!=='function')return this.run(v);
    need(a.length>=5,'Need at least 5 values.');const s=describe(a),n=s.n,al=1-v.lvl,B=clamp(Math.floor(2e6/n),200,2000);
    const bs=await sbWorkerRun('bootstrap',{a,o:{stat:'median',seed:11,B,alpha:al}});
    const z=normInv(1-al/2),lo=Math.max(1,Math.floor((n+1)/2-z*Math.sqrt(n)/2)),hi=Math.min(n,Math.ceil((n+1)/2+z*Math.sqrt(n)/2));
    return {name:`${fmt(v.lvl*100,3)}% confidence interval for the median of ${esc(colName(v.x))}`,est:s.median,estLabel:'Sample median',margin:(s.sorted[hi-1]-s.sorted[lo-1])/2,
      rows:[{method:'Order statistics (normal approx.)',lo:s.sorted[lo-1],hi:s.sorted[hi-1],est:s.median},{method:`Bootstrap percentile (${B} resamples)`,lo:bs.lo,hi:bs.hi,est:s.median}],
      details:[['n',n],['Sample median',fmt(s.median)],['Order statistics used',`${lo}th and ${hi}th smallest`]],text:'The median is less affected by extreme values than the mean. Both methods make no normality assumption.'};
  }},
 {id:'pw',name:'Power and sample size (two means)',desc:'How many people per group are needed to detect an effect, and what power a given n gives. Normal approximation, within about 1 per group of exact t-based values.',
  fields:[{id:'d',type:'number',label:"Effect size (Cohen's d)",value:0.5},{id:'n',type:'int',label:'Planned size per group',value:50},{id:'alpha',type:'selnum',label:'Significance level',options:alphaOpts,value:0.05},{id:'pwr',type:'selnum',label:'Target power',options:[[0.8,'80%'],[0.9,'90%'],[0.95,'95%']],value:0.8}],
  run(v){
    need(v.d>0,"Effect size d must be positive (0.2 small, 0.5 medium, 0.8 large).");need(Number.isInteger(v.n)&&v.n>=2,'Group size must be a whole number of at least 2.');
    const za=normInv(1-v.alpha/2),zb=normInv(v.pwr),nReq=Math.ceil(2*((za+zb)/v.d)**2+za*za/4),ncp=v.d*Math.sqrt(v.n/2),pw=normCdf(ncp-za)+normCdf(-ncp-za);
    return {name:'Power analysis for a two-sample t-test',kpis:[['Required n per group',nReq,`for ${fmt(v.pwr*100,3)}% power`],['Total participants',2*nReq,''],[`Power with n = ${v.n}`,fmt(pw,3),'two-sided test']],rows:null,
      details:[['Effect size d',fmt(v.d)],['α',fmt(v.alpha)],['Target power',fmt(v.pwr)],['z(1−α/2) and z(power)',`${fmt(za)} and ${fmt(zb)}`]],text:`To detect d = ${fmt(v.d)} with ${fmt(v.pwr*100,3)}% power you need about ${nReq} per group. Smaller effects need far more people: halving d roughly quadruples n.`};
  }}
];
function renderCI(o,v){
  const lvl=v.lvl;
  return `<div class="card res"><div><div class="eyebrow">Result</div><h3>${o.name}</h3></div>
    ${o.kpis?`<div class="kpis">${o.kpis.map(k=>`<div class="kpi"><span>${k[0]}</span><b>${k[1]}</b>${k[2]?`<em>${k[2]}</em>`:''}</div>`).join('')}</div>`:o.size!==undefined?`<div class="kpis"><div class="kpi"><span>Required n</span><b>${o.size}</b><em>${o.sizeNote}</em></div></div>`
    :`<div class="kpis"><div class="kpi"><span>${o.estLabel}</span><b>${fmt(o.est)}</b></div><div class="kpi"><span>${esc(o.rows[0].method)}</span><b>${fmt(o.rows[0].lo)} to ${fmt(o.rows[0].hi)}</b></div><div class="kpi"><span>Margin of error</span><b>±${fmt(o.margin)}</b></div></div>
    ${chart(w=>ciSVG(o.rows,o.est,w))}
    ${o.rows.length>1?tbl(['Method',`Lower`,'Upper','Width'],o.rows.map(r=>[esc(r.method),fmt(r.lo),fmt(r.hi),fmt(r.hi-r.lo)])):''}`}
    <p>${o.text}</p>
    ${tbl(['Detail','Value'],o.details.map(d=>[d[0],String(d[1])]))}
  </div>`;
}

/* ---------- regression ---------- */
const REG=[{id:'lin',name:'Simple linear regression',desc:'Ordinary least squares with one predictor. The dark band is the confidence interval for the line; the light band is the prediction interval for a new observation.',
  fields:[{id:'x',type:'num',label:'Predictor X',def:'second'},{id:'y',type:'num',label:'Response Y',def:'last'},F.lvl,{id:'pb',type:'check',label:'Show prediction band',value:true},{id:'x0',type:'number',label:'Predict Y at X =',value:10,follow:'x'}],
  run(v){
    need(v.x!==v.y,'Pick two different columns.');
    const [x,y]=pairVals(v.x,v.y);need(x.length>=4,'Need at least 4 complete pairs.');const r=regress(x,y),al=1-v.lvl,tc=tInv(1-al/2,r.df);
    return {r,x,y,tc,v,al};
  }},
 {id:'multi',name:'Multiple linear regression',desc:'Predict one numeric column from several predictors at once. Category predictors become 0/1 dummy variables, with the first level as the reference.',
  fields:[{id:'y',type:'num',label:'Response Y',def:'last'},{id:'p',type:'multi',label:'Predictors',pick:pickPreds},F.lvl],
  run(v){
    const preds=v.p.filter(i=>i!==v.y);need(preds.length>0,'Tick at least one predictor (other than the response).');
    const d=design(v.y,preds,null);need(d.y.length>d.names.length+2,'Not enough complete rows for this many predictors.');
    const fit=olsFit(d.X,d.y);need(fit,'Some predictors are perfectly collinear (one is a combination of others). Untick one and try again.');
    return {kind:'multi',d,fit,v,tc:tInv(1-(1-v.lvl)/2,fit.df)};
  }},
 {id:'logit',name:'Logistic regression',desc:'Predict a yes/no outcome from numeric or category predictors. Coefficients are shown as odds ratios.',
  fields:[{id:'y',type:'grp',label:'Outcome column (2 values)',def:'lasttwo'},{id:'ok',type:'level',of:'y',idx:1,label:'Counts as 1 (success)'},{id:'p',type:'multi',label:'Predictors',pick:pickPreds},F.lvl],
  run(v){
    need(levelsOf(v.y).length===2,'The outcome column must have exactly 2 distinct values.');
    const preds=v.p.filter(i=>i!==v.y);need(preds.length>0,'Tick at least one predictor (other than the outcome).');
    const d=design(v.y,preds,v.ok),n1=sum(d.y);
    need(d.y.length>=d.names.length*3&&n1>=2&&d.y.length-n1>=2,'Not enough rows, or fewer than 2 cases of one outcome, for this many predictors.');
    const fit=logitFit(d.X,d.y);need(fit,'The model could not be fitted. Predictors may be collinear. Untick one and try again.');
    need(!fit.diverged,'The fit diverged. This usually means perfect separation: a predictor (or combination) predicts the outcome exactly. Remove or change a predictor.');
    const rk=ranks(fit.probs),n0=d.y.length-n1,R1=sum(rk.filter((_,i)=>d.y[i]===1)),auc=(R1-n1*(n1+1)/2)/(n1*n0),acc=d.y.filter((q,i)=>(fit.probs[i]>=.5?1:0)===q).length/d.y.length;
    return {kind:'logit',d,fit,v,auc,acc,n1,z:normInv(1-(1-v.lvl)/2)};
  }}];
const multiCols=()=>DS.cols.map((c,i)=>(c.type==='num'||(c.uniq>=2&&c.uniq<=6))?i:-1).filter(i=>i>=0);
function pickPreds(list){
  const nums=numCols(),yLast=nums[nums.length-1],sel=list.filter(i=>DS.cols[i].type==='num'&&i!==yLast).slice(0,3),cat=list.find(i=>DS.cols[i].type==='cat');
  if(cat!==undefined)sel.push(cat);
  return sel;
}
function design(yi,preds,ok){
  const specs=[];
  for(const i of preds){
    const c=DS.cols[i];
    if(c.type==='num')specs.push({name:c.name,get:r=>c.num[r]});
    else levelsOf(i).slice(1).forEach(l=>specs.push({name:`${c.name} = ${l}`,get:r=>c.cat[r]===null?null:(c.cat[r]===l?1:0)}));
  }
  need(specs.length>0,'The chosen predictors have no usable variation.');
  const yc=DS.cols[yi],X=[],y=[],rowsU=[];
  for(let r=0;r<DS.n;r++){
    const yv=ok===null?yc.num[r]:(yc.cat[r]===null?null:(yc.cat[r]===ok?1:0));
    if(yv===null)continue;
    const row=[1];let good=true;
    for(const s of specs){const q=s.get(r);if(q===null){good=false;break;}row.push(q);}
    if(good){X.push(row);y.push(yv);rowsU.push(r);}
  }
  return {X,y,rows:rowsU,names:['Intercept',...specs.map(s=>s.name)]};
}
function renderRegAny(o,v,spec){return o.kind==='diag'?renderDiag(o):(o.kind==='multi'?renderMulti(o):(o.kind==='logit'?renderLogit(o):renderReg(o)));}
function renderMulti(o){
  const {d,fit,v,tc}=o,al=1-v.lvl,sigT=d.names.map((n,i)=>[n,i]).filter(([n,i])=>i>0&&fit.p[i]<al).map(([n])=>esc(n));
  return `<div class="card res"><div class="res-head"><div><div class="eyebrow">Model</div><h3>${esc(colName(v.y))} ~ ${d.names.slice(1).map(esc).join(' + ')}</h3></div><span class="badge ${fit.pF<al?'sig':'ns'}">${fit.pF<al?'Model is significant':'Model not significant'}</span></div>
  <div class="kpis"><div class="kpi"><span>R²</span><b>${fmt(fit.r2,3)}</b><em>adjusted ${fmt(fit.adj,3)}</em></div><div class="kpi"><span>F-statistic</span><b>${fmt(fit.F,4)}</b><em>df ${fit.k-1}, ${fit.df}</em></div><div class="kpi"><span>Model p-value</span><b>${fmtP(fit.pF)}</b></div><div class="kpi"><span>Residual std. error</span><b>${fmt(fit.s)}</b></div><div class="kpi"><span>n</span><b>${fit.n}</b></div></div>
  ${tbl(['Term','Estimate','Std. error','t','p',`${fmt(v.lvl*100,3)}% CI`],d.names.map((n,i)=>[esc(n),fmt(fit.beta[i]),fmt(fit.se[i]),fmt(fit.t[i],3),{h:fmtP(fit.p[i]),c:fit.p[i]<al?'s':''},`${fmt(fit.beta[i]-tc*fit.se[i])} to ${fmt(fit.beta[i]+tc*fit.se[i])}`]))}
  <p class="verdict ${sigT.length?'sig':''}">Together the predictors explain ${fmt(fit.r2*100,3)}% of the variation in ${esc(colName(v.y))}. ${sigT.length?`Individually significant at ${fmt(al,2)}: ${sigT.join(', ')}. Each estimate is the expected change in ${esc(colName(v.y))} for a 1-unit increase, holding the other predictors fixed.`:'No single predictor is individually significant at this level.'} This shows association, not cause.</p>
  <div><div class="eyebrow">Actual vs fitted · points on the line mean perfect prediction</div>${chart(w=>scatterSVG({x:fit.fitted,y:d.y,xl:'Fitted',yl:'Actual',line:{b0:0,b1:1}},w))}</div>
  <div><div class="eyebrow">Residuals vs fitted · look for a flat, patternless cloud</div>${chart(w=>scatterSVG({x:fit.fitted,y:fit.res,xl:'Fitted',yl:'Residual',line:{b0:0,b1:0},h:Math.round(clamp(w*.42,170,250))},w))}</div></div>`;
}
function renderLogit(o){
  const {d,fit,v,auc,acc,n1,z}=o,al=1-v.lvl,y=d.y,pr=fit.probs;
  let tp=0,fp=0,tn=0,fn=0;y.forEach((q,i)=>{const pp=pr[i]>=.5;if(q&&pp)tp++;else if(!q&&pp)fp++;else if(!q&&!pp)tn++;else fn++;});
  const g0=pr.filter((_,i)=>!y[i]),g1=pr.filter((_,i)=>y[i]),sigT=d.names.map((n,i)=>[n,i]).filter(([n,i])=>i>0&&fit.p[i]<al);
  return `<div class="card res"><div><div class="eyebrow">Model</div><h3>P(${esc(colName(v.y))} = ${esc(v.ok)}) ~ ${d.names.slice(1).map(esc).join(' + ')}</h3></div>
  <div class="kpis"><div class="kpi"><span>Accuracy at 0.5</span><b>${fmt(acc*100,3)}%</b></div><div class="kpi"><span>AUC</span><b>${fmt(auc,3)}</b><em>0.5 = chance, 1 = perfect</em></div><div class="kpi"><span>McFadden R²</span><b>${fmt(fit.mcf,3)}</b></div><div class="kpi"><span>AIC</span><b>${fmt(fit.aic,5)}</b></div><div class="kpi"><span>n (cases = 1)</span><b>${fit.n}</b><em>${n1} are “${esc(v.ok)}”</em></div></div>
  ${tbl(['Term','Coefficient','Std. error','z','p','Odds ratio',`${fmt(v.lvl*100,3)}% CI (OR)`],d.names.map((n,i)=>[esc(n),fmt(fit.beta[i]),fmt(fit.se[i]),fmt(fit.z[i],3),{h:fmtP(fit.p[i]),c:fit.p[i]<al?'s':''},i?fmt(Math.exp(fit.beta[i]),4):'—',i?`${fmt(Math.exp(fit.beta[i]-z*fit.se[i]))} to ${fmt(Math.exp(fit.beta[i]+z*fit.se[i]))}`:'—']))}
  <p class="verdict ${sigT.length?'sig':''}">${sigT.length?sigT.map(([n,i])=>`A 1-unit increase in <b>${esc(n)}</b> multiplies the odds of “${esc(v.ok)}” by ${fmt(Math.exp(fit.beta[i]),3)} (p ${fmtP(fit.p[i])}).`).join(' '):'No predictor is individually significant at this level.'} Odds ratios above 1 raise the odds; below 1 lower them. This shows association, not cause.</p>
  <div><div class="eyebrow">Predicted probability by actual outcome · good models separate the two boxes</div>${chart(w=>boxSVG([{name:`not ${v.ok}`,values:g0},{name:String(v.ok),values:g1}],w))}</div>
  ${tbl(['Confusion matrix (cutoff 0.5)','Predicted 1','Predicted 0'],[['Actual 1',tp,fn],['Actual 0',fp,tn]])}</div>`;
}
function renderReg(o){
  const {r,x,y,tc,v}=o,c1=[r.b1-tc*r.se1,r.b1+tc*r.se1],c0=[r.b0-tc*r.se0,r.b0+tc*r.se0],yh=r.b0+r.b1*v.x0,cm=tc*r.s*Math.sqrt(1/r.n+(v.x0-r.mx)**2/r.sxx),pm=tc*r.s*Math.sqrt(1+1/r.n+(v.x0-r.mx)**2/r.sxx);
  const fit=x.map(q=>r.b0+r.b1*q),rr=Math.sign(r.b1)*Math.sqrt(Math.max(0,r.r2)),sig=r.p1<1-v.lvl;
  const sgn=r.b1<0?'−':'+';
  return `<div class="card res"><div class="res-head"><div><div class="eyebrow">Fitted line</div><h3 class="mono" style="font-size:18px">ŷ = ${fmt(r.b0)} ${sgn} ${fmt(Math.abs(r.b1))}·x</h3></div><span class="badge ${sig?'sig':'ns'}">${sig?'Slope is significant':'Slope not significant'}</span></div>
   <div class="kpis"><div class="kpi"><span>R²</span><b>${fmt(r.r2,3)}</b><em>adj. ${fmt(r.adj,3)}</em></div><div class="kpi"><span>r</span><b>${fmt(rr,3)}</b></div><div class="kpi"><span>Slope p-value</span><b>${fmtP(r.p1)}</b></div><div class="kpi"><span>n</span><b>${r.n}</b></div></div>
   ${chart(w=>scatterSVG({x,y,xl:colName(v.x),yl:colName(v.y),line:{b0:r.b0,b1:r.b1},reg:r,band:true,pred:v.pb,tc,mark:[v.x0,yh]},w))}
   <p class="verdict ${sig?'sig':''}">Each 1-unit increase in ${esc(colName(v.x))} goes with a change of ${fmt(r.b1)} in ${esc(colName(v.y))} (${fmt(v.lvl*100,3)}% CI ${fmt(c1[0])} to ${fmt(c1[1])}). The line explains ${fmt(r.r2*100,3)}% of the variation. This describes association, not cause.</p>
   ${tbl(['Term','Estimate','Std. error','t','p',`${fmt(v.lvl*100,3)}% CI`],[['Intercept',fmt(r.b0),fmt(r.se0),fmt(r.t0,3),{h:fmtP(r.p0),c:r.p0<1-v.lvl?'s':''},`${fmt(c0[0])} to ${fmt(c0[1])}`],[esc(colName(v.x)),fmt(r.b1),fmt(r.se1),fmt(r.t1,3),{h:fmtP(r.p1),c:sig?'s':''},`${fmt(c1[0])} to ${fmt(c1[1])}`]])}
   ${tbl(['Fit statistic','Value'],[['Residual std. error',`${fmt(r.s)} on ${r.df} df`],['F-statistic',`${fmt(r.t1**2)} on 1 and ${r.df} df`],['Sum of squared residuals',fmt(r.sse)]])}
   <div class="card" style="background:var(--surface2)"><div class="eyebrow">Prediction at ${esc(colName(v.x))} = ${fmt(v.x0)}</div>
     <div class="kpis" style="margin-top:8px"><div class="kpi"><span>Predicted ${esc(colName(v.y))}</span><b>${fmt(yh)}</b></div><div class="kpi"><span>Mean response CI</span><b>${fmt(yh-cm)} to ${fmt(yh+cm)}</b></div><div class="kpi"><span>Individual prediction interval</span><b>${fmt(yh-pm)} to ${fmt(yh+pm)}</b></div></div>
     ${(v.x0<Math.min(...x)||v.x0>Math.max(...x))?'<p class="note">This X is outside the range of your data, so the prediction is an extrapolation.</p>':''}</div>
   <div><div class="eyebrow">Residuals vs fitted values · look for a flat, patternless cloud</div>${chart(w=>scatterSVG({x:fit,y:r.res,xl:'Fitted values',yl:'Residuals',line:{b0:0,b1:0},h:Math.round(clamp(w*.42,170,250))},w))}</div>
  </div>`;
}

/* ================= CALCULATORS (probability + science) ================= */
const fact=n=>{let r=1n;for(let i=2n;i<=BigInt(n);i++)r*=i;return r;};
const bigFmt=b=>{const s=b.toString();return s.length>30?`${s[0]}.${s.slice(1,6)}e+${s.length-1}`:s.replace(/\B(?=(\d{3})+(?!\d))/g,',');};
const EL={H:1.008,He:4.0026,Li:6.94,Be:9.0122,B:10.81,C:12.011,N:14.007,O:15.999,F:18.998,Ne:20.18,Na:22.99,Mg:24.305,Al:26.982,Si:28.085,P:30.974,S:32.06,Cl:35.45,Ar:39.948,K:39.098,Ca:40.078,Sc:44.956,Ti:47.867,V:50.942,Cr:51.996,Mn:54.938,Fe:55.845,Co:58.933,Ni:58.693,Cu:63.546,Zn:65.38,Ga:69.723,Ge:72.63,As:74.922,Se:78.971,Br:79.904,Kr:83.798,Rb:85.468,Sr:87.62,Zr:91.224,Mo:95.95,Ag:107.87,Cd:112.41,Sn:118.71,Sb:121.76,I:126.9,Xe:131.29,Cs:132.91,Ba:137.33,W:183.84,Pt:195.08,Au:196.97,Hg:200.59,Pb:207.2,Ra:226,U:238.03};
function parseFormula(str){
  const parts=str.replace(/\s+/g,'').split(/[·*•]/),total={};
  for(const part of parts){
    if(!part)continue;
    const mm=part.match(/^(\d+)(.*)$/),mult=mm?+mm[1]:1,s=mm?mm[2]:part;let i=0;
    const num=()=>{const j=i;while(i<s.length&&/\d/.test(s[i]))i++;return i>j?+s.slice(j,i):1;};
    const group=()=>{
      const c={};
      while(i<s.length){
        const ch=s[i];
        if(ch==='('||ch==='['){i++;const inner=group();const n=num();for(const k in inner)c[k]=(c[k]||0)+inner[k]*n;}
        else if(ch===')'||ch===']'){i++;return c;}
        else if(/[A-Z]/.test(ch)){let sym=ch;i++;while(i<s.length&&/[a-z]/.test(s[i])){sym+=s[i];i++;}const n=num();if(!(sym in EL))throw new Error(`Unknown element “${sym}”.`);c[sym]=(c[sym]||0)+n;}
        else throw new Error(`Unexpected character “${ch}” in the formula.`);
      }
      return c;
    };
    const c=group();for(const k in c)total[k]=(total[k]||0)+c[k]*mult;
  }
  need(Object.keys(total).length>0,'Enter a formula such as H2O, Ca(OH)2 or CuSO4·5H2O.');
  return total;
}
const Rgas=8.314462618;
const CALCS={
 bayes:{title:'Bayes’ theorem (diagnostic test)',note:'How likely is the condition after a positive result? Enter probabilities as decimals.',
  fields:[{id:'prev',label:'Prevalence P(D)',value:'0.01'},{id:'sens',label:'Sensitivity P(+|D)',value:'0.95'},{id:'spec',label:'Specificity P(−|no D)',value:'0.90'}],
  compute(v){
    for(const k of ['prev','sens','spec'])if(v[k]===null||v[k]<0||v[k]>1)return {error:'Enter all three as probabilities between 0 and 1.'};
    const pp=v.sens*v.prev+(1-v.spec)*(1-v.prev),ppv=pp>0?v.sens*v.prev/pp:NaN,den=(1-v.sens)*v.prev+v.spec*(1-v.prev),npv=den>0?v.spec*(1-v.prev)/den:NaN;
    const tp=v.sens*v.prev*10000,fp=(1-v.spec)*(1-v.prev)*10000;
    return {rows:[['P(positive test)',pp,''],['P(condition | positive)',ppv,''],['P(no condition | negative)',npv,'']],note:`Out of 10,000 people: ${fmt(tp,4)} true positives and ${fmt(fp,4)} false positives, so a positive result is correct about ${fmt(ppv*100,3)}% of the time.`};
  }},
 events:{title:'Two events',note:'Union, conditional probability and independence from P(A), P(B) and P(A and B).',
  fields:[{id:'pa',label:'P(A)',value:'0.5'},{id:'pb',label:'P(B)',value:'0.4'},{id:'pab',label:'P(A and B)',value:'0.2'}],
  compute(v){
    if([v.pa,v.pb,v.pab].some(x=>x===null||x<0||x>1))return {error:'Enter all three as probabilities between 0 and 1.'};
    if(v.pab>Math.min(v.pa,v.pb)+1e-12||v.pab<Math.max(0,v.pa+v.pb-1)-1e-12)return {error:'P(A and B) is impossible for these P(A) and P(B).'};
    const ind=Math.abs(v.pab-v.pa*v.pb)<1e-9;
    return {rows:[['P(A or B)',v.pa+v.pb-v.pab,''],['P(A | B)',v.pb>0?v.pab/v.pb:NaN,''],['P(B | A)',v.pa>0?v.pab/v.pa:NaN,''],['P(A)·P(B)',v.pa*v.pb,'']],note:ind?'P(A and B) equals P(A)·P(B), so A and B are independent.':'P(A and B) differs from P(A)·P(B), so A and B are not independent.'};
  }},
 count:{title:'Counting: n!, permutations, combinations',note:'Exact integers for n up to 1000.',
  fields:[{id:'n',label:'Items n',value:'10'},{id:'k',label:'Chosen k',value:'3'}],
  compute(v){
    if(v.n===null||v.k===null||!Number.isInteger(v.n)||!Number.isInteger(v.k)||v.k<0||v.n<v.k||v.n>1000)return {error:'Use whole numbers with 0 ≤ k ≤ n ≤ 1000.'};
    const pr=fact(v.n)/fact(v.n-v.k);
    return {rows:[['n!',bigFmt(fact(v.n)),''],['Permutations P(n,k)',bigFmt(pr),''],['Combinations C(n,k)',bigFmt(pr/fact(v.k)),'']]};
  }},
 suvat:{title:'Constant acceleration (kinematics)',note:'Enter any three of the five quantities. The rest are solved.',
  fields:[{id:'u',label:'Initial velocity u',unit:'m/s',value:'0'},{id:'v',label:'Final velocity v',unit:'m/s',value:''},{id:'a',label:'Acceleration a',unit:'m/s²',value:'9.81'},{id:'t',label:'Time t',unit:'s',value:'3'},{id:'s',label:'Displacement s',unit:'m',value:''}],
  compute(v){
    const k={u:v.u,v:v.v,a:v.a,t:v.t,s:v.s},solved=new Set();
    if(Object.values(k).filter(x=>x!==null).length<3)return {error:'Enter any three values.'};
    const has=(...ks)=>ks.every(x=>k[x]!==null),set=(key,val)=>{if(k[key]===null&&isFinite(val)){k[key]=val;solved.add(key);return true;}return false;};
    for(let it=0;it<8;it++){
      let ch=false;
      if(has('u','a','t')){ch=set('v',k.u+k.a*k.t)||ch;ch=set('s',k.u*k.t+.5*k.a*k.t*k.t)||ch;}
      if(has('u','v','t')){if(k.t!==0)ch=set('a',(k.v-k.u)/k.t)||ch;ch=set('s',(k.u+k.v)*k.t/2)||ch;}
      if(has('u','v','a')&&k.a!==0){ch=set('t',(k.v-k.u)/k.a)||ch;ch=set('s',(k.v*k.v-k.u*k.u)/(2*k.a))||ch;}
      if(has('v','a','t')){ch=set('u',k.v-k.a*k.t)||ch;ch=set('s',k.v*k.t-.5*k.a*k.t*k.t)||ch;}
      if(has('u','v','s')){if(k.s!==0)ch=set('a',(k.v*k.v-k.u*k.u)/(2*k.s))||ch;if(k.u+k.v!==0)ch=set('t',2*k.s/(k.u+k.v))||ch;}
      if(has('u','a','s')){const q=k.u*k.u+2*k.a*k.s;if(q>=0)ch=set('v',Math.sqrt(q))||ch;}
      if(has('v','a','s')){const q=k.v*k.v-2*k.a*k.s;if(q>=0)ch=set('u',Math.sqrt(q))||ch;}
      if(has('u','t','s')&&k.t!==0)ch=set('v',2*k.s/k.t-k.u)||ch;
      if(has('v','t','s')&&k.t!==0)ch=set('u',2*k.s/k.t-k.v)||ch;
      if(has('a','t','s')&&k.t!==0)ch=set('u',(k.s-.5*k.a*k.t*k.t)/k.t)||ch;
      if(!ch)break;
    }
    if(Object.values(k).some(x=>x===null))return {error:'These values do not determine the rest. Try a different combination of three.'};
    const nm={u:['Initial velocity u','m/s'],v:['Final velocity v','m/s'],a:['Acceleration a','m/s²'],t:['Time t','s'],s:['Displacement s','m']};
    return {rows:['u','v','a','t','s'].map(q=>[nm[q][0],k[q],nm[q][1],solved.has(q)])};
  }},
 proj:{title:'Projectile motion',note:'Launch from height h₀ with no air resistance.',
  fields:[{id:'v0',label:'Launch speed',unit:'m/s',value:'20'},{id:'ang',label:'Angle above horizontal',unit:'°',value:'45'},{id:'h0',label:'Launch height h₀',unit:'m',value:'0'},{id:'g',label:'Gravity g',unit:'m/s²',value:'9.81'}],
  compute(v){
    if(v.v0===null||v.ang===null||v.g===null||v.g<=0)return {error:'Enter speed, angle and a positive g.'};
    const h0=v.h0??0,th=v.ang*Math.PI/180,vy=v.v0*Math.sin(th),vx=v.v0*Math.cos(th),disc=vy*vy+2*v.g*h0;
    if(disc<0)return {error:'The projectile never reaches the ground level (check h₀).'};
    const T=(vy+Math.sqrt(disc))/v.g;
    return {rows:[['Time of flight',T,'s',true],['Horizontal range',vx*T,'m',true],['Maximum height',h0+(vy>0?vy*vy/(2*v.g):0),'m',true],['Impact speed',Math.sqrt(vx*vx+(vy-v.g*T)**2),'m/s',true]]};
  }},
 ohm:{title:'Ohm’s law and power',note:'Enter any two of V, I, R, P.',
  fields:[{id:'V',label:'Voltage V',unit:'V',value:'12'},{id:'I',label:'Current I',unit:'A',value:''},{id:'R',label:'Resistance R',unit:'Ω',value:'6'},{id:'P',label:'Power P',unit:'W',value:''}],
  compute(v){
    let {V,I,R,P}=v;const s=new Set(),n=[V,I,R,P].filter(x=>x!==null).length;
    if(n<2)return {error:'Enter any two values.'};
    const orig={V,I,R,P};
    if(V!==null&&I!==null){R=V/I;P=V*I;}else if(V!==null&&R!==null){I=V/R;P=V*V/R;}else if(I!==null&&R!==null){V=I*R;P=I*I*R;}
    else if(V!==null&&P!==null){I=P/V;R=V*V/P;}else if(I!==null&&P!==null){V=P/I;R=P/(I*I);}else if(R!==null&&P!==null){V=Math.sqrt(P*R);I=Math.sqrt(P/R);}
    const o={V,I,R,P},nm={V:['Voltage V','V'],I:['Current I','A'],R:['Resistance R','Ω'],P:['Power P','W']};
    return {rows:['V','I','R','P'].map(q=>[nm[q][0],o[q],nm[q][1],orig[q]===null])};
  }},
 wave:{title:'Wave relation v = fλ',note:'Enter any two. Example: sound in air, 440 Hz.',
  fields:[{id:'f',label:'Frequency f',unit:'Hz',value:'440'},{id:'l',label:'Wavelength λ',unit:'m',value:''},{id:'v',label:'Wave speed v',unit:'m/s',value:'343'}],
  compute(v){
    let {f,l,v:sp}=v;const orig={f,l,sp};if([f,l,sp].filter(x=>x!==null).length<2)return {error:'Enter any two values.'};
    if(f!==null&&l!==null)sp=f*l;else if(f!==null&&sp!==null)l=sp/f;else l!==null&&sp!==null&&(f=sp/l);
    return {rows:[['Frequency f',f,'Hz',orig.f===null],['Wavelength λ',l,'m',orig.l===null],['Wave speed v',sp,'m/s',orig.sp===null],['Period T',1/f,'s',true]]};
  }},
 decay:{title:'Radioactive decay / half-life',note:'Use the same time unit for the half-life and elapsed time.',
  fields:[{id:'n0',label:'Initial amount N₀',value:'100'},{id:'th',label:'Half-life T½',unit:'any time unit',value:'5730'},{id:'t',label:'Elapsed time t',unit:'same unit',value:'10000'}],
  compute(v){
    if(v.n0===null||v.th===null||v.t===null||v.th<=0)return {error:'Enter N₀, a positive half-life and the elapsed time.'};
    const lam=Math.LN2/v.th,N=v.n0*Math.pow(2,-v.t/v.th);
    return {rows:[['Remaining N(t)',N,'',true],['Fraction remaining',N/v.n0,'',true],['Half-lives elapsed',v.t/v.th,'',true],['Decay constant λ',lam,'1/time',true],['Mean lifetime τ',1/lam,'time',true]]};
  }},
 gas:{title:'Ideal gas law PV = nRT',note:'Leave one box empty to solve for it. R = 8.314 kPa·L/(mol·K).',
  fields:[{id:'P',label:'Pressure P',unit:'kPa',value:'101.325'},{id:'V',label:'Volume V',unit:'L',value:''},{id:'n',label:'Amount n',unit:'mol',value:'1'},{id:'T',label:'Temperature T',unit:'K',value:'273.15'}],
  compute(v){
    let {P,V,n,T}=v;const blanks=[P,V,n,T].filter(x=>x===null).length;if(blanks!==1)return {error:'Leave exactly one value empty.'};
    const o={P,V,n,T};if(P===null)P=n*Rgas*T/V;else if(V===null)V=n*Rgas*T/P;else if(n===null)n=P*V/(Rgas*T);else T=P*V/(n*Rgas);
    const r={P,V,n,T},nm={P:['Pressure P','kPa'],V:['Volume V','L'],n:['Amount n','mol'],T:['Temperature T','K']};
    return {rows:['P','V','n','T'].map(q=>[nm[q][0],r[q],nm[q][1],o[q]===null]).concat([['Pressure in atm',P/101.325,'atm',true],['Temperature in °C',T-273.15,'°C',true]])};
  }},
 mm:{title:'Molar mass from a formula',note:'Supports parentheses and hydrates, e.g. Ca(OH)2, Al2(SO4)3, CuSO4·5H2O.',
  fields:[{id:'f',label:'Chemical formula',type:'text',value:'Ca(OH)2'},{id:'m',label:'Sample mass (optional)',unit:'g',value:'10'}],
  compute(v){
    let c;try{c=parseFormula(v.f||'');}catch(e){return {error:e.message};}
    const M=Object.entries(c).reduce((s,[k,n])=>s+EL[k]*n,0),rows=[['Molar mass',M,'g/mol',true]];
    if(v.m!==null){const mol=v.m/M;rows.push(['Amount',mol,'mol',true],['Molecules / formula units',mol*6.02214076e23,'',true]);}
    Object.entries(c).forEach(([k,n])=>rows.push([`${k} × ${n}`,EL[k]*n/M*100,'% by mass',false]));
    return {rows};
  }},
 molar:{title:'Molarity',note:'Concentration from mass, molar mass and solution volume.',
  fields:[{id:'m',label:'Mass of solute',unit:'g',value:'5.85'},{id:'M',label:'Molar mass',unit:'g/mol',value:'58.44'},{id:'V',label:'Solution volume',unit:'L',value:'0.5'}],
  compute(v){
    if(v.m===null||v.M===null||v.V===null||v.M<=0||v.V<=0)return {error:'Enter mass, molar mass and a positive volume.'};
    const n=v.m/v.M;return {rows:[['Amount',n,'mol',true],['Molarity',n/v.V,'mol/L',true],['Mass concentration',v.m/v.V,'g/L',true]]};
  }},
 dil:{title:'Dilution C₁V₁ = C₂V₂',note:'Leave one box empty to solve for it.',
  fields:[{id:'c1',label:'Stock concentration C₁',unit:'M',value:'12'},{id:'v1',label:'Stock volume V₁',unit:'mL',value:''},{id:'c2',label:'Final concentration C₂',unit:'M',value:'0.5'},{id:'v2',label:'Final volume V₂',unit:'mL',value:'250'}],
  compute(v){
    let {c1,v1,c2,v2}=v;if([c1,v1,c2,v2].filter(x=>x===null).length!==1)return {error:'Leave exactly one value empty.'};
    const o={c1,v1,c2,v2};if(c1===null)c1=c2*v2/v1;else if(v1===null)v1=c2*v2/c1;else if(c2===null)c2=c1*v1/v2;else v2=c1*v1/c2;
    const r={c1,v1,c2,v2},nm={c1:['Stock concentration C₁','M'],v1:['Stock volume V₁','mL'],c2:['Final concentration C₂','M'],v2:['Final volume V₂','mL']};
    return {rows:['c1','v1','c2','v2'].map(q=>[nm[q][0],r[q],nm[q][1],o[q]===null]).concat(v1!==null&&v2!==null?[['Solvent to add',v2-v1,'mL',true]]:[])};
  }},
 ph:{title:'pH, pOH and concentrations (25 °C)',note:'Enter pH or [H⁺].',
  fields:[{id:'ph',label:'pH',value:'3.5'},{id:'h',label:'[H⁺]',unit:'mol/L',value:''}],
  compute(v){
    let pH=v.ph;if(pH===null&&v.h!==null&&v.h>0)pH=-Math.log10(v.h);
    if(pH===null)return {error:'Enter a pH or a positive [H⁺].'};
    return {rows:[['pH',pH,'',v.ph===null],['pOH',14-pH,'',true],['[H⁺]',Math.pow(10,-pH),'mol/L',v.h===null],['[OH⁻]',Math.pow(10,pH-14),'mol/L',true]],note:pH<7?'Acidic solution.':(pH>7?'Basic solution.':'Neutral solution.')};
  }},
 hh:{title:'Buffer pH (Henderson–Hasselbalch)',note:'pH = pKa + log₁₀([A⁻]/[HA])',
  fields:[{id:'pka',label:'pKa',value:'4.76'},{id:'a',label:'[A⁻] conjugate base',unit:'mol/L',value:'0.2'},{id:'ha',label:'[HA] weak acid',unit:'mol/L',value:'0.1'}],
  compute(v){
    if(v.pka===null||v.a===null||v.ha===null||v.a<=0||v.ha<=0)return {error:'Enter pKa and two positive concentrations.'};
    return {rows:[['pH',v.pka+Math.log10(v.a/v.ha),'',true],['Ratio [A⁻]/[HA]',v.a/v.ha,'',true]]};
  }},
 arr:{title:'Arrhenius rate constant',note:'k = A·exp(−Ea / RT)',
  fields:[{id:'A',label:'Pre-exponential factor A',unit:'1/s',value:'1e13'},{id:'Ea',label:'Activation energy Ea',unit:'kJ/mol',value:'75'},{id:'T',label:'Temperature T',unit:'K',value:'298'}],
  compute(v){
    if(v.A===null||v.Ea===null||v.T===null||v.T<=0)return {error:'Enter A, Ea and a positive temperature.'};
    const k=v.A*Math.exp(-v.Ea*1000/(Rgas*v.T));return {rows:[['Rate constant k',k,'1/s',true],['Half-life (first order)',Math.LN2/k,'s',true]]};
  }},
 ea:{title:'Activation energy from two rates',note:'Ea = R·ln(k₂/k₁) / (1/T₁ − 1/T₂)',
  fields:[{id:'k1',label:'Rate k₁',value:'0.0012'},{id:'T1',label:'Temperature T₁',unit:'K',value:'298'},{id:'k2',label:'Rate k₂',value:'0.0048'},{id:'T2',label:'Temperature T₂',unit:'K',value:'308'}],
  compute(v){
    if([v.k1,v.T1,v.k2,v.T2].some(x=>x===null||x<=0)||v.T1===v.T2)return {error:'Enter positive values with different temperatures.'};
    return {rows:[['Activation energy Ea',Rgas*Math.log(v.k2/v.k1)/(1/v.T1-1/v.T2)/1000,'kJ/mol',true]]};
  }},
 unc:{title:'Uncertainty propagation',note:'Combine two measurements x ± δx and y ± δy (independent errors).',
  fields:[{id:'x',label:'x',value:'12.4'},{id:'dx',label:'δx',value:'0.2'},{id:'y',label:'y',value:'3.1'},{id:'dy',label:'δy',value:'0.1'},{id:'op',label:'Operation',type:'select',value:'*',options:[['+','x + y'],['-','x − y'],['*','x × y'],['/','x ÷ y']]}],
  compute(v){
    if([v.x,v.dx,v.y,v.dy].some(q=>q===null)||v.dx<0||v.dy<0)return {error:'Enter x, y and non-negative uncertainties.'};
    let z,dz;
    if(v.op==='+'||v.op==='-'){z=v.op==='+'?v.x+v.y:v.x-v.y;dz=Math.hypot(v.dx,v.dy);}
    else{if(v.x===0||v.y===0)return {error:'x and y must be non-zero for products and quotients.'};z=v.op==='*'?v.x*v.y:v.x/v.y;dz=Math.abs(z)*Math.hypot(v.dx/v.x,v.dy/v.y);}
    return {rows:[['Result z',z,'',true],['Uncertainty δz',dz,'',true],['Relative uncertainty',z!==0?dz/Math.abs(z)*100:NaN,'%',true]],note:`z = ${fmt(z,5)} ± ${fmt(dz,2)}`};
  }}
};
function calcCard(key){
  const c=CALCS[key];
  const fieldsHTML=c.fields.map(f=>{
    const id=`c-${key}-${f.id}`,lab=`<span class="lbl">${f.label}${f.unit?` <i>${f.unit}</i>`:''}</span>`;
    if(f.type==='select')return `<label class="fld">${lab}<select id="${id}">${f.options.map(([v,l])=>`<option value="${v}"${v===f.value?' selected':''}>${l}</option>`).join('')}</select></label>`;
    return `<label class="fld">${lab}<input id="${id}" type="text" ${f.type==='text'?'':'inputmode="decimal" '}autocomplete="off" spellcheck="false" value="${esc(f.value||'')}"></label>`;
  }).join('');
  return `<section class="card calc" data-calc="${key}"><h3>${c.title}</h3><p class="muted" style="margin-top:4px">${c.note||''}</p><div class="fields" style="margin-top:12px">${fieldsHTML}</div><div class="calc-out" aria-live="polite"></div></section>`;
}
function runCalc(card){
  const key=card.dataset.calc,c=CALCS[key],v={};
  c.fields.forEach(f=>{const el=$(`#c-${key}-${f.id}`);if(f.type==='select'||f.type==='text')v[f.id]=el.value;else{const t=el.value.trim();const x=t===''?null:parseFloat(t);v[f.id]=(x===null||isNaN(x))?null:x;}});
  const out=$('.calc-out',card);let r;
  try{r=c.compute(v);}catch(e){r={error:e.message};}
  if(r.error){out.innerHTML=`<p class="err">${esc(r.error)}</p>`;return;}
  out.innerHTML=`<div class="out">${r.rows.map(([l,val,u,s])=>`<div>${l}</div><div class="v ${s===true?'solved':''}">${typeof val==='number'?fmt(val,6):val}</div><div class="u">${u||''}</div>`).join('')}</div>${r.note?`<p class="note">${r.note}</p>`:''}`;
}
function wireCalcs(root){
  $$('.calc',root).forEach(runCalc);
  root.addEventListener('input',e=>{const c=e.target.closest('.calc');if(c)runCalc(c);});
  root.addEventListener('change',e=>{const c=e.target.closest('.calc');if(c)runCalc(c);});
}

if(typeof module!=='undefined'&&module.exports){module.exports={SAMPLE_SETS,sampleCSV};}
