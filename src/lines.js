// Rebuilds the lines of a DARS from its PDF, which prints two columns side by side
async function darsLines(doc){
  const out=[]; const header=[];
  for(let n=1;n<=doc.numPages;n++){
    const p=await doc.getPage(n); const tc=await p.getTextContent();
    const rot=(p.rotate||0)%180!==0;
    const rows=new Map(); let minX=Infinity, cw=0, cwN=0;
    for(const it of tc.items){ if(!it.str) continue;
      const x=rot?it.transform[5]:it.transform[4]; minX=Math.min(minX,x);
      if(it.str.length>2&&it.width){cw+=it.width/it.str.length;cwN++;} }
    cw=cwN?cw/cwN:4.8;
    for(const it of tc.items){ if(!it.str) continue;
      const y=Math.round(rot?it.transform[4]:-it.transform[5]);
      const x=rot?it.transform[5]:it.transform[4];
      const col=Math.round((x-minX)/cw); if(!(col<400)) continue; // text far off the page isn't part of the audit
      if(!rows.has(y)) rows.set(y,[]);
      const r=rows.get(y); for(let i=0;i<it.str.length&&col+i<400;i++){ if(it.str[i]!==' '||r[col+i]===undefined) r[col+i]=it.str[i]; }
    }
    const ys=[...rows.keys()].sort((a,b)=>a-b);
    const strs=ys.map(y=>{const r=rows.get(y);let s='';for(let i=0;i<r.length;i++)s+=r[i]??' ';return s;});
    // divider column: most common index of '|'
    const cnt={}; strs.forEach(s=>{for(let i=40;i<s.length;i++) if(s[i]==='|') cnt[i]=(cnt[i]||0)+1;});
    const div=+Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0]?.[0]||65;
    const L=[],R=[]; let body=false;
    for(const s of strs){
      if(!body){ if(/-{5,} COLUMN/.test(s)) body=true; else if(n===1) header.push(s.trim()); continue; }
      L.push(s.slice(0,div).trimEnd()); R.push(s.slice(div+1).trimEnd());
    }
    out.push(...L,...R);
  }
  const lines=out.map(s=>s.replace(/\s+$/,'')).filter(s=>!/\*{5,} CONTINUED/.test(s));
  return {header,lines};
}
if(typeof module!=='undefined') module.exports={darsLines};
