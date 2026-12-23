// DARS text -> structured audit
const GRADES='A|A-|B\\+|B|B-|C\\+|C|C-|D\\+|D|D-|FN|FS|F|IPPF|IP|TTC|TR|CR|NC|PR|WP|WF|WN|W|AU|NR|I|P|S|U';
const COURSE_RE=new RegExp('^\\s+(AP-\\d|PLXX|TR\\S*|(?:Fa|Sp|Su|Wi)\\d\\d)\\s+([A-Z][A-Z0-9]{0,4}?)\\s*([D\\d]\\d{3}[A-Z]?)\\s+(\\d+\\.\\d+)\\s+(?:('+GRADES+')\\s+)?(?:(X#|>[LRXS])\\s*)?(.*)$');
const TOP_RE=/^(IP OK|IP NO|OK|NO|NA|OPT)\s+(.+)$/;
const SUB_RE=/^\s*(IP\+|IP-|\+R|-R|\+|-)\s+(\d+)\)\s*(.*)$/;
function termInfo(t){
  if(t.startsWith('AP')) return {label:'AP credit',order:0,kind:'ap'};
  if(t==='PLXX') return {label:'Placement',order:0,kind:'pl'};
  if(t.startsWith('TR')) return {label:'Transfer',order:0,kind:'tr'};
  const s=t.slice(0,2), yy=+t.slice(2); const y=(yy>70?1900:2000)+yy;
  const map={Fa:['Fall',y-1,3],Sp:['Spring',y,1],Su:['Summer',y,2],Wi:['Winter',y,0]};
  const [n,yr,o]=map[s]; return {label:`${n} ${yr}`,order:yr*10+o,kind:'term'};
}
function parseCourse(line){
  const m=line.match(COURSE_RE); if(!m) return null;
  const [,term,subj,num,cr,grade='',flag='',title]=m;
  const g=grade, ti=termInfo(term);
  const status=g==='IP'||g==='IPPF'?'ip':flag==='X#'||(flag&&flag.startsWith('>'))?'void':term==='PLXX'?'pl':'done';
  return {term,termLabel:ti.label,termOrder:ti.order,termKind:ti.kind,code:`${subj} ${num}`,credits:+cr,grade:g,flag,title:title.trim(),status};
}
function parseSelect(text){
  return text.split(/\s{2,}/).map(s=>s.trim()).filter(Boolean);
}
function statusOf(code){
  if(/^(OK|\+|\+R)$/.test(code)) return 'done';
  if(/^(IP OK|IP\+)$/.test(code)) return 'ontrack';
  if(/^(IP-|IP NO)$/.test(code)) return 'partial';
  if(/^(NA|OPT)$/.test(code)) return 'na';
  return 'needed';
}
function parseDars({header,lines}){
  const A={student:{},summary:{},groups:[],requirements:[],history:[],notes:[]};
  // header
  const h=header;
  const right=(s,re)=>{const m=s&&s.match(re);return m?m[1].trim():''};
  A.student.prepared=right(h[0],/PREPARED:\s*(\S+)/);
  A.student.school=(h[0]||'').split(/\s{3,}/).slice(-1)[0]||'';
  A.student.college=(h[0]||'').split(/\s{3,}/)[1]||'';
  A.student.program=(h[1]||'').split(/\s{3,}/)[1]||'';
  A.student.auditType=(h[1]||'').split(/\s{3,}/)[2]||'';
  A.student.degree=(h[2]||'').split(/\s{3,}/)[1]||'';
  A.student.plan=right(h[2],/PLAN:\s*(\S+)/);
  A.student.name=(h[3]||'').split(/\s{3,}/)[0].trim();
  A.student.catalog=right(h[3],/CATALOG:\s*(\S+)/);
  for(const l of lines){
    let m;
    if(m=l.match(/LEVEL:\s*(\S+)/)) A.student.level=m[1];
    if(m=l.match(/SUCCESS ADVISOR:\s*(.+)/)) A.student.advisor=m[1].trim();
    if(m=l.match(/FACULTY MENTOR:\s*(.+)/)) A.student.mentor=m[1].trim();
    if(m=l.match(/TRANSCRIPT:\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)/)) Object.assign(A.summary,{attempted:+m[1],earned:+m[2],gpa:+m[3],points:+m[4]});
    if(m=l.match(/IN-PROGRESS HOURS\*:\s*([\d.]+)\s*(.*)/)) {A.summary.inProgress=+m[1]; A.summary.currentTerm=(m[2].match(/\(([^)]+)\)/)||[])[1]||'';}
  }
  // split blocks
  const blocks=[]; let cur=[];
  for(const l of lines){ if(/^_{20,}/.test(l)){ if(cur.length) blocks.push(cur); cur=[]; } else cur.push(l); }
  if(cur.length) blocks.push(cur);
  let group='Overview', histMode=false;
  for(const b of blocks){
    const nonEmpty=b.filter(l=>l.trim());
    if(!nonEmpty.length) continue;
    // centered group heading block
    if(nonEmpty.length===1 && /^\s{5,}\S/.test(nonEmpty[0]) && !COURSE_RE.test(nonEmpty[0]) || (nonEmpty.length===1&&/Requirements$/.test(nonEmpty[0].trim()))){ group=nonEmpty[0].trim(); A.groups.push(group); continue; }
    if(nonEmpty.some(l=>/Course Record - Chronological/.test(l))){ histMode=true; }
    if(histMode){
      for(const l of b){const c=parseCourse(l); if(c) A.history.push(c);} histMode=false; continue;
    }
    if(nonEmpty.some(l=>/DARS Notation/.test(l))) continue;
    const ti=b.findIndex(l=>TOP_RE.test(l));
    const isElect=nonEmpty[0].match(/^\s+(Free Electives.*)/);
    if(ti<0 && !isElect && !/Placement/.test(nonEmpty[0])) continue;
    const req={group,notes:[],subs:[],courses:[],earned:null,gpa:null,needs:'',inProgressHours:null};
    let i;
    if(ti>=0){
      const m=b[ti].match(TOP_RE); req.code=m[1]; req.status=statusOf(m[1]); req.title=m[2].trim();
      req.notes=b.slice(0,ti).filter(l=>l.trim()).map(l=>l.trim());
      i=ti+1; const desc=[];
      while(i<b.length && /^\s{5,}\S/.test(b[i]) && !/^\s*(EARNED|-->|IN-PROG)/.test(b[i]) && !SUB_RE.test(b[i]) && !COURSE_RE.test(b[i])){desc.push(b[i].trim());i++;}
      const tm=req.title.match(/^(.*?)\s+-\s*(.*)$/);
      if(tm && !/GPA/.test(tm[1]) && (tm[2]===''||tm[2].length>20)){ req.title=tm[1]; desc.unshift(tm[2]); }
      if(desc.join('').trim()) req.description=desc.join(' ').replace(/\s+/g,' ').replace(/- (\w)/g,'$1').trim();
    } else if(isElect){ req.code='INFO'; req.status='info'; const em=isElect[1].trim().match(/^(.*?)\s+-\s+(.*)$/); req.title=em?em[1]:isElect[1].trim(); if(em) req.description=em[2]; i=1; }
    else { req.code='INFO'; req.status='info'; req.title='Placement'; i=1; }
    let sub=null, selectMode=false;
    for(;i<b.length;i++){
      const l=b[i]; let m;
      if(!l.trim()){ selectMode=false; continue; }
      if(m=l.match(SUB_RE)){ sub={code:m[1],status:statusOf(m[1]),num:+m[2],title:m[3].trim(),courses:[],options:[],needs:'',notes:[]}; req.subs.push(sub); selectMode=false; continue; }
      const c=parseCourse(l); if(c){ (sub?sub.courses:req.courses).push(c); selectMode=false; continue; }
      if(m=l.match(/SELECT FROM:\s*(.*)/)){ selectMode=true; if(sub) sub.options.push(...parseSelect(m[1])); continue; }
      if(selectMode && sub){ sub.options.push(...parseSelect(l.trim())); continue; }
      if(/^\s+PLXX/.test(l)) continue;
      if(m=l.match(/^\s*EARNED:\s*(?:([\d.]+)\s*HOURS)?(?:.*?([\d.]+)\s+GPA)?/)){ if(!sub){ if(m[1]) req.earned=+m[1]; if(m[2]) req.gpa=+m[2]; } continue; }
      if(m=l.match(/HOURS ATTEMPTED\s+([\d.]+)\s+POINTS\s+([\d.]+)\s+GPA/)){ if(!sub) req.gpa=+m[2]; continue; }
      if(m=l.match(/^\s*IN-PROGRESS:\s*([\d.]+)/)){ if(!sub) req.inProgressHours=+m[1]; continue; }
      if(m=l.match(/^-->\s*NEEDS:\s*(.*)/)){ const t=m[1].replace(/\s+[\d.]+\s+GPA$/,'').replace(/\s+/g,' ').trim(); if(!sub) req.needs=t; continue; }
      if(m=l.match(/^\s+NEEDS:\s*(.*)/)){ if(sub) sub.needs=m[1].replace(/\s+/g,' ').trim(); continue; }
      if(m=l.match(/^\s*([\d.]+) HRS COMPLETED\s+(.*)/)){ if(sub) sub.completed=m[1]+' hrs completed'; continue; }
      if(m=l.match(/^IN-PROG->\s*([\d.]+) HOURS/)){ if(sub) sub.inProg=+m[1]; continue; }
      if(/^IP\+\s+\(/.test(l)) continue;
      if(sub){ if(!sub.courses.length && !sub.needs && !sub.completed) sub.title+=' '+l.trim(); else sub.notes.push(l.trim()); }
      else if(/^\s{5,}/.test(l) && !/^\s{7}\S/.test(l)) req.notes.push(l.trim()); else req.notes.push(l.trim());
    }
    for(const s of req.subs){ s.title=s.title.replace(/\s+/g,' ').replace(/\s*- Complete/,' — Complete'); const t=s.title.match(/^(.*?)\s*—\s*(Complete .*)$/); if(t){s.title=t[1];s.rule=t[2];} }
    if(req.title==='Placement') {A.placement=req.courses; continue;}
    const T=req.title;
    req.category=/GPA|Residency|Graduation Requirement/.test(T)&&!/Major Residency/.test(T)?'Graduation basics':/General Education|Civic|BRICKS/.test(T)?'General education':/Elective/.test(T)?'Electives':'Major & college';
    A.requirements.push(req);
  }
  // notation legend lines
  return A;
}
if(typeof module!=='undefined') module.exports={parseDars,parseCourse};
