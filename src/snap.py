# Saves a copy of OU's course schedules to offer.json, used when the live site can't be reached.
# Run: python3 src/snap.py src
import json,sys,urllib.request,time
from concurrent.futures import ThreadPoolExecutor
API='https://ais.kube.ohio.edu/api/course-offerings/search/query'
def body(term,subj=None,brick=None):
  return {"terms":[term],"campuses":["ATHN"],"program":"","subjects":[subj] if subj else [],"catalogNumber":"","name":"","topic":"","level":"UGRD","status":["OPEN","WAITLIST","FULL","MAJORS","PERMISSION"],"generalEducationTier1":[],"generalEducationTier2":[],"generalEducationTier3":[],"themes":[],"bricks":[brick] if brick else [],"isSync":True,"isAsync":True,"instructors":[],"description":"","offeredInPerson":True,"offeredOnline":True,"startTime":"","endTime":"","days":[],"eligibleGrades":"","building":[],"timeOfDay":[]}
def page(b,p):
  for a in range(3):
    try:
      req=urllib.request.Request(f'{API}?selectedTab=ATHN&page={p}&pageSize=50',data=json.dumps(b).encode(),headers={'Content-Type':'application/json'})
      return json.load(urllib.request.urlopen(req,timeout=25)).get('results',[])
    except Exception as e: print('retry',p,e,flush=True); time.sleep(1)
  return []
def q(job):
  t,code,subj,brick=job; b=body(f'{t}::{code}',subj,brick); out=[]
  for p in range(1,30):
    r=page(b,p); out+=r
    if len(r)<50: break
  print('done',t,subj or '@'+brick,len(out),flush=True); return job,out
jobs=[(t,c,s,None) for t,c in [('2261','FALL'),('2265','SPRING'),('2271','FALL'),('2275','SPRING')] for s in ['CS','EE','MATH']]+[('2275','SPRING',None,b) for b in ['BSL','BLD','PHTC','CAP']]
offer={};fetched=[]
with ThreadPoolExecutor(6) as ex:
  for (t,code,subj,brick),rows in ex.map(q,jobs):
    fetched.append(f'{t}:{subj}' if subj else f'{t}:@{brick}')
    for r in rows:
      c=f"{r['subject']} {r['catalogNumber']}"
      e=offer.setdefault(c,{'t':r['title'],'r':r.get('requisite') or '','cr':r.get('minCreditHours'),'s':{}})
      e['cr']=max(e['cr'] or 0,r.get('minCreditHours') or 0) # labs list 0 credits
      sec=[r['component'],r['section'],[[''.join(m['days'] or []),m['startTime'],m['endTime'],m['roomAndBuilding']] for m in r['meetings']],(r.get('primaryInstructor') or {}).get('displayName','Staff'),r['status'],r['enrolled'],r['maxEnrolled']]
      L=e['s'].setdefault(t,[])
      if not any(x[0]==sec[0] and x[1]==sec[1] for x in L): L.append(sec)
json.dump({'o':offer,'f':fetched},open(sys.argv[1]+'/offer.json','w'),separators=(',',':'))
print('WROTE',len(offer),flush=True)
