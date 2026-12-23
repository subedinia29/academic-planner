// A made-up computer science student, so people without a DARS can see the board filled in.
// Semesters are counted from today, so the sample never goes out of date.
function sampleAudit(){
  const now=termToday(), current=now.startsWith('Summer')?now.replace('Summer','Spring'):now; // nothing is in progress over the summer
  const back=t=>{const {season,year}=parseTerm(t);return season==='Fall'?termKey('Spring',year):termKey('Fall',year-1)};
  const second=back(current), first=back(second);
  const took=(term,status,list)=>list.map(([code,title,credits,grade='IP'])=>({code,title,credits,grade,status,termKind:'term',termLabel:term}));
  const history=[
    ...took(first,'done',[['CS 2400','Introduction to Computer Science I',4,'A-'],['ENG 1510','Writing and Rhetoric I',3,'B+'],['HIST 1320','Introduction to World History Before 1750',3,'B'],['MATH 2301','Calculus I',4,'B'],['PSY 1010','General Psychology',3,'A-']]),
    ...took(second,'done',[['COMS 1030','Fundamentals of Public Speaking',3,'A'],['CS 2401','Introduction to Computer Science II',4,'B+'],['CS 3000','Introduction to Discrete Structures',4,'B'],['MATH 2302','Calculus II',4,'B-']]),
    ...took(current,'ip',[['CS 2653','Professional and Ethical Aspects of Computing',3],['CS 3610','Data Structures',4],['EE 1024','Introduction to Computer Engineering',4],['MATH 3200','Applied Linear Algebra',3]]),
  ];
  const hours=status=>history.filter(c=>c.status===status).reduce((a,c)=>a+c.credits,0);
  const need=(title,needs,options)=>({title,status:'needed',description:'',needs,subs:[{num:1,title,status:'needed',needs,options}]});
  const core=['CS 3200','CS 3560','CS 3620','CS 4000','CS 4040','CS 4100','CS 4420','CS 4560','CS 4561','EE 3613'];
  return cleanAudit({
    student:{name:'Student, Sample',program:'Computer Science'},
    summary:{earned:hours('done'),inProgress:hours('ip')},
    history,
    requirements:[
      {title:'Graduation Requirement',status:'partial',description:'Complete 120 semester hours',needs:'',subs:[]},
      need('Computer Science Major',core.length+' COURSES',core),
      need('Computer Science Major elective','9 HOURS',['CS 4150','CS 4160','CS 4170','CS 4350','CS 4440','CS 4750','CS 4770','CS 4880']),
      need('Humanities: Texts and Contexts (PHTC)','1 COURSE',['ENG 2010','ENG 2020','ENG 2510','ENG 2520','ENG 2530','ENG 2540']),
      need('Capstone (CAP)','1 COURSE',['CS 4560','CS 4561']),
      need('American Civic Literacy','1 COURSE',['HIST 1776Z','PHIL 2400Z']),
    ]});
}
