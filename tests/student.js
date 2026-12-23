// A made-up computer science student, written out the way a DARS prints. No real audit is used anywhere in the tests.
const RULE = '_'.repeat(65);
const course = (term, code, credits, grade, title) => {
  const [subject, number] = code.split(' ');
  return `      ${term} ${subject.padEnd(4)}${number}      ${credits}.0 ${grade.padEnd(6)} ${title}`;
};

const HISTORY = [
  course('Fa26', 'CS 2400', 4, 'A', 'INTRO TO COMPUTER SCIENCE I'),
  course('Fa26', 'MATH 2301', 4, 'B', 'CALCULUS I'),
  course('Fa26', 'ENG 1510', 3, 'A', 'WRITING AND RHETORIC I'),
  course('Fa26', 'PSY 1010', 3, 'B', 'GENERAL PSYCHOLOGY'),
  course('Sp26', 'CS 2401', 4, 'A', 'INTRO TO COMPUTER SCIENCE II'),
  course('Sp26', 'CS 3000', 4, 'B', 'INTRO TO DISCRETE STRUCTURES'),
  course('Sp26', 'MATH 2302', 4, 'B', 'CALCULUS II'),
  course('Sp26', 'COMS 1030', 3, 'A', 'PUBLIC SPEAKING'),
  course('Fa27', 'CS 3610', 4, 'IP', 'DATA STRUCTURES'),
  course('Fa27', 'CS 2653', 3, 'IP', 'PROF. & ETHICAL COMPUTING'),
  course('Fa27', 'EE 1024', 4, 'IP', 'INTRO TO COMPUTER ENGINEERING'),
  course('Fa27', 'MATH 3200', 4, 'IP', 'APPLIED LINEAR ALGEBRA'),
];

const header = [
  'PREPARED: 12/01/26 - 09:00                 RUSS COLLEGE OF ENGINEERING AND TECHNOLOGY              OHIO UNIVERSITY',
  'DARS REPORT                                           Computer Science Major                       IN-PROGRESS (IP) AUDIT',
  'P000000000                                          Bachelor of Science Degree                     PLAN:    BS7241           PAGE 1',
  'STUDENT, SAMPLE                                                                                        CATALOG: 2025-2026',
];

const lines = [
  RULE,
  '  LEVEL: Sophomore',
  'SUCCESS ADVISOR: Made Up Advisor (advisor@example.edu)',
  ' FACULTY MENTOR: Made Up Mentor (mentor@example.edu)',
  'TRANSCRIPT: |  29.00 |  29.00 | 3.480 |  101.00 |',
  'IN-PROGRESS HOURS*:  15.0 Undergraduate (Fall Semester 2026-27)',
  RULE,
  'NO     General Graduation Requirement - Complete 120 semester',
  '       hours at the 1000-level or above.',
  '    EARNED: 29.00 HOURS',
  'IN-PROGRESS: 15.00 HOURS',
  '--> NEEDS:  76.00 HOURS                               2.000 GPA',
  RULE,
  'NO     General Education BRICKS - Pillars',
  '--> NEEDS:                            1 SUB-REQT',
  '',
  '  -  1) Humanities: Texts and Contexts (PHTC) - Complete 3 hours.',
  '         NEEDS:                 1 COURSE',
  '        SELECT FROM: ENG 2010  PHIL 1010  HIST 1210',
  RULE,
  'NO     Computer Science Major',
  '--> NEEDS:                            2 SUB-REQTS     2.000 GPA',
  '',
  'IP-  1) Complete 16 courses.',
  '         NEEDS:                 10 COURSES',
  '        SELECT FROM: CS 3200  CS 3560  CS 3620  CS 4000  CS 4040',
  '           CS 4100  CS 4420  CS 4560  CS 4561  EE 3613',
  '',
  '  -  2) Complete at least 9 hours.',
  '         NEEDS:   9.00 HOURS',
  '        SELECT FROM: CS 4060  CS 4150  CS 4350  CS 4620',
  RULE,
  'Undergraduate Course Record - Chronological',
  '',
  ...HISTORY,
  RULE,
];

module.exports = { header, lines };
