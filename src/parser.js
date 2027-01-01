/* ================= PARSER (pure: CSV text + numbers, incl. Myanmar digits) ================= */
const DIGMAP=(()=>{const m={};[0x1040,0x0660,0x06F0,0xFF10].forEach(b=>{for(let i=0;i<10;i++)m[String.fromCharCode(b+i)]=String(i);});return m;})();
const normDigits=s=>s.replace(/[\u1040-\u1049\u0660-\u0669\u06F0-\u06F9\uFF10-\uFF19]/g,c=>DIGMAP[c]).replace(/\u066B/g,'.').replace(/\u066C/g,',').replace(/[\u2212\u2013]/g,'-');
const MISSING=new Set(['','na','n/a','nan','null','none','-','--','.','?']);
const isMissing=v=>MISSING.has(String(v).trim().toLowerCase());
function parseCSV(text){
  text=text.replace(/^\uFEFF/,'');
  const L0=text.split(/\r?\n/);let start=0,forced=null;
  while(start<L0.length&&(L0[start].trim()===''||/^\s*#/.test(L0[start])))start++;
  const sm=(L0[start]||'').match(/^sep=(.)\s*$/i);if(sm){forced=sm[1];start++;}
  if(start>0)text=L0.slice(start).join('\n');
  const first=text.split(/\r?\n/,1)[0]||'';
  let delim=forced||',';
  if(!forced){
    let best=-1;for(const c of [',',';','\t','|']){const n=first.split(c).length;if(n>best){best=n;delim=c;}}
    if(best<=1){
      const ls=text.split(/\r?\n/).filter(l=>l.trim()),t1=ls[0]?ls[0].trim().split(/\s+/).length:0,t2=ls[1]?ls[1].trim().split(/\s+/).length:0;
      if(t1>=2&&t1===t2){text=ls.map(l=>l.trim().split(/\s+/).join('\t')).join('\n');delim='\t';}
    }
  }
  const rows=[];let row=[],cell='',q=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(q){if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++;}else q=false;}else cell+=ch;}
    else if(ch==='"'&&cell.trim()===''){q=true;cell='';}
    else if(ch===delim){row.push(cell);cell='';}
    else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell);cell='';rows.push(row);row=[];}
    else cell+=ch;
  }
  if(cell!==''||row.length){row.push(cell);rows.push(row);}
  return {rows:rows.filter(r=>r.some(c=>c.trim()!=='')),delim};
}
function parseNum(s,delim){
  let t=normDigits(String(s)).trim().replace(/\s/g,'');
  if(t==='')return null;
  t=t.replace(/^\((.*)\)$/,'-$1').replace(/^([-+]?)(?:[$€£¥₹₩]|USD|EUR|GBP|JPY|MMK|THB|SGD)/i,'$1').replace(/(?:%|USD|EUR|GBP|JPY|MMK|THB|SGD|ks|kyat)$/i,'');
  if(delim!==','&&/^-?\d{1,3}(\.\d{3})+,\d+$/.test(t))t=t.replace(/\./g,'').replace(',','.');
  else if(delim!==','&&/^-?\d+,\d+$/.test(t))t=t.replace(',','.');
  else if(/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t))t=t.replace(/,/g,'');
  if(!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(t))return null;
  const v=Number(t);return isFinite(v)?v:null;
}
if(typeof module!=='undefined'&&module.exports){module.exports={MISSING,isMissing,parseCSV,parseNum,normDigits};}
