// TEMPORARY: these OHIO Guarantee rates are typed in by hand, so they go out of date.
// UPDATE THIS FILE EVERY YEAR when OU posts the rates for a new incoming class (usually before fall), or replace it with
// something that reads them from OU. Until then the board uses the newest class below and marks those semesters as estimates.
//
// To add a class: open https://www.ohio.edu/bursar/ohio-guarantee, copy the Athens undergraduate table into a new line
// at the top of CLASS_RATES, then run python3 src/build.py. Last checked Dec 22, 2026.
//
// The number on the left is the fall a class started: 2025 means students admitted for 2025-26.
// res / non = Ohio resident / out-of-state total: [each hour from 1 to 10 (11 costs the same as 10), full time 12-20 hours, each hour past 20]
// fee = Career & Experiential Learning fee: [per hour, most per semester]
const CLASS_RATES={
  2026:{res:[698,7401,348], non:[1275,13288,663], fee:[9,108]},
  2025:{res:[678,7183,338], non:[1228,12790,638], fee:[9,108]},
  2024:{res:[658,6971,327], non:[1182,12311,613], fee:[9,108]},
  2023:{res:[639,6765,316], non:[1148,11949,595], fee:[9,108]},
  2022:{res:[621,6568,307], non:[1130,11752,586], fee:[9,108]},
  2021:{res:[598,6324,296], non:[1088,11309,564], fee:[8,96]},
  2020:{res:[589,6234,291], non:[1071,11131,554], fee:[6,72]},
  2019:{res:[589,6234,291], non:[1071,11131,554], fee:[6,72]},
  2018:{res:[570,6024,282], non:[1036,10756,536], fee:[6,72]},
  2017:{res:[563,5948,279], non:[1029,10680,533], fee:[0,0]},
  2016:{res:[556,5872,276], non:[1022,10604,530], fee:[0,0]},
  2015:{res:[547,5774,271], non:[989,10256,502], fee:[0,0]}
};
// Students who started before fall 2015 aren't in the Guarantee and pay the current year's rate. This is 2026-27, from
// https://www.ohio.edu/bursar/undergraduate-tuition
const NO_GUARANTEE={res:[527,5577,261], non:[1001,10392,512], fee:[0,0]};
