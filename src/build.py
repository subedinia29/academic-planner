# Rebuilds ../semester-board.html and ../dars-decoder.html from these sources.
import os
here=os.path.dirname(os.path.abspath(__file__)); out=os.path.dirname(here)
r=lambda f:open(os.path.join(here,f)).read()
def inline(s):
  return s.replace('/*LINES*/',r('lines.js')).replace('/*PARSE*/',r('parse.js')).replace('/*OFFER*/',r('offer.json')).replace('/*FINANCIAL_VISIBILITY*/',r('financial-visibility.js'))
head='<!doctype html>\n<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n'
for src,dst in [('planner.html','semester-board.html'),('app.html','dars-decoder.html')]:
  open(os.path.join(out,dst),'w').write(head+inline(r(src))+'\n</html>')
print('built')
