const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const need=(c,m)=>{if(!c)throw new Error(m);};
const mag=(v,c)=>{const a=Math.abs(v);return a<c[0]?'negligible':a<c[1]?'small':a<c[2]?'medium':'large';};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

/* ================= DATASET ================= */
let DS=null;
