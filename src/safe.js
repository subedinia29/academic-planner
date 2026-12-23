// Checks for anything that comes from outside the page: saved plans, plan files, DARS files and OU's course site.
// Only known fields with the expected type and size get through, and everything else is dropped.
const COURSE_CODE=/^[A-Z][A-Z0-9]{0,4} [D\d]\d{3}[A-Z]?$/; // MATH D005 and the like are prep courses
const TERM_NAME=/^(Winter|Spring|Summer|Fall) (19|20)\d\d$/;
const safeText=(v,max=200)=>typeof v==='string'?v.slice(0,max):'';
const safeNum=(v,max)=>{v=Number(v);return v>0?Math.min(v,max):0};
const safeList=(v,max)=>Array.isArray(v)?v.slice(0,max).filter(x=>x&&typeof x==='object'):[];
const safeMap=v=>v&&typeof v==='object'&&!Array.isArray(v)?Object.entries(v).slice(0,2000):[];
const oneOf=(v,list,other)=>list.includes(v)?v:other;

// grades that finish a class without credit, so it still has to be taken
const NOT_PASSED=/^(F|FN|FS|W|WP|WF|WN|AU|NR|NC|I|U|PR)$/;

// Keeps only what the board uses. GPA, advisor and other personal details in a DARS are never saved.
function cleanAudit(a){
  a=a&&typeof a==='object'?a:{};
  const s=a.student||{}, sum=a.summary||{}, seen={};
  return {
    student:{name:safeText(s.name),program:safeText(s.program)},
    summary:{earned:safeNum(sum.earned,999),inProgress:safeNum(sum.inProgress,99)},
    history:safeList(a.history,400).filter(c=>COURSE_CODE.test(c.code)&&(c.termKind!=='term'||TERM_NAME.test(c.termLabel))).map(c=>({
      code:c.code,title:safeText(c.title),credits:safeNum(c.credits,30),termKind:oneOf(c.termKind,['term','ap','tr','pl'],'tr'),termLabel:safeText(c.termLabel,20),
      grade:/^[A-Z]{1,4}[+-]?$/.test(c.grade)?c.grade:'',status:oneOf(c.status,['done','ip','void','pl'],'void')})),
    requirements:safeList(a.requirements,150).map(r=>{
      let title=safeText(r.title)||'Requirement'; const n=seen['#'+title]=(seen['#'+title]||0)+1; if(n>1) title+=` (${n})`; // two with one name would share their spots
      return {title,status:safeText(r.status,10),description:safeText(r.description,1000),needs:safeText(r.needs),
        subs:safeList(r.subs,60).map(x=>({num:safeNum(x.num,999),title:safeText(x.title,400),status:safeText(x.status,10),needs:safeText(x.needs),
          options:(Array.isArray(x.options)?x.options:[]).slice(0,1500).map(o=>safeText(o,120)).filter(Boolean)}))};
    })
  };
}
function cleanState(s){
  if(!s||typeof s!=='object'||!TERM_NAME.test(s.current)||!Array.isArray(s.cols)) return null;
  const isCol=t=>t==='Before OU'||TERM_NAME.test(t);
  const cards={}, sections={}, scholarships={};
  for(const [code,c] of safeMap(s.cards)){
    if(!c||typeof c!=='object'||c.locked) continue; // finished classes always come from the DARS
    const spot=c.spot===true&&/^SPOT /.test(code)&&code.length<300;
    if(!spot&&!COURSE_CODE.test(code)) continue;
    const term=TERM_NAME.test(c.term)?c.term:null;
    if(spot&&!term) continue;
    cards[code]={code,title:safeText(c.title),credits:safeNum(c.credits,30)||(spot?3:0),term,kind:'planned',req:safeText(c.req),userAdded:!!c.userAdded,markedDone:!!c.markedDone};
    if(typeof c.slot==='string') cards[code].slot=safeText(c.slot,300);
    if(spot) cards[code].spot=true;
  }
  for(const [k,v] of safeMap(s.sections)){
    const at=k.lastIndexOf('@');
    if(COURSE_CODE.test(k.slice(0,at))&&TERM_NAME.test(k.slice(at+1))) sections[k]=Object.fromEntries(safeMap(v).filter(([a,b])=>a!=='__proto__'&&typeof b==='string').map(([a,b])=>[a.slice(0,40),b.slice(0,20)]));
  }
  for(const [k,v] of safeMap(s.scholarships)) if(TERM_NAME.test(k)) scholarships[k]=safeNum(v,1e6);
  const p=s.prefs||{};
  return {cols:[...new Set(s.cols.filter(isCol))].slice(0,80),current:s.current,cards,sections,scholarships,
    prefs:{residency:oneOf(p.residency,['res','non'],'res'),classYear:p.classYear>=2014&&p.classYear<2100?Math.floor(p.classYear):0,after:oneOf(p.after,[0,540,600,660,720],0),freeFri:!!p.freeFri,maxCr:Math.max(6,safeNum(p.maxCr,24)||18)}};
}
// one section row from OU's course site
function cleanSection(r){
  const time=t=>/^\d{1,2}:\d\d/.test(t)?t.slice(0,5):null;
  return [safeText(r.component,40),safeText(r.section,20),safeList(r.meetings,20).map(m=>[(Array.isArray(m.days)?m.days:[]).join('').slice(0,20),time(m.startTime),time(m.endTime),safeText(m.roomAndBuilding,80)]),
    safeText((r.primaryInstructor||{}).displayName,80)||'Staff',safeText(r.status,20),safeNum(r.enrolled,9999),safeNum(r.maxEnrolled,9999)];
}

// Opens a DARS PDF. Code hidden inside a PDF is never run, and oversized files are refused.
async function openDars(f){
  if(!window.pdfjsLib) throw new Error('reader');
  if(!f||!f.size) throw new Error('empty');
  if(f.size>20e6) throw new Error('big');
  const doc=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false,enableXfa:false}).promise;
  try{
    if(doc.numPages>80) throw new Error('big');
    const A=parseDars(await darsLines(doc));
    if(!A.requirements.length) throw new Error('not dars');
    return A;
  } finally { doc.destroy(); }
}
function darsProblem(e){
  const why=e&&(e.name==='PasswordException'?'password':e.message);
  return {password:'That PDF has a password. Save a copy without one, then try again.',big:'That PDF is too big to be a DARS audit.',empty:'That file is empty.',
    reader:'The PDF reader didn\'t load. Keep the vendor folder next to this page, then refresh.','not dars':'That PDF isn\'t a DARS audit. Run your audit in DARS and download it as a PDF.'}[why]
    ||'Couldn\'t read that PDF. Use the DARS audit downloaded as a PDF, not a scan or a screenshot.';
}
// Dropping a file outside the box would make the browser leave the page, so take it as an import instead.
function catchFiles(use){
  const hasFile=e=>[...(e.dataTransfer?.types||[])].includes('Files');
  window.addEventListener('dragover',e=>{ if(hasFile(e)) e.preventDefault(); });
  window.addEventListener('drop',e=>{ if(!hasFile(e)) return; e.preventDefault(); if(e.dataTransfer.files[0]) use(e.dataTransfer.files[0]); });
}
if(typeof module!=='undefined') module.exports={cleanAudit,cleanState,cleanSection,NOT_PASSED};
