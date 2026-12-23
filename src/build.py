# Builds the two pages in the folder above from the sources here.
import os,re,hashlib,base64,datetime
here=os.path.dirname(os.path.abspath(__file__)); out=os.path.dirname(here)
r=lambda f:open(os.path.join(here,f),encoding='utf-8').read()
FONTS='''<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Source+Serif+4:opsz,wght@8..60,600;8..60,700&family=JetBrains+Mono:wght@400;600&display=swap">
'''
UNOFFICIAL='Student project. Not an official Ohio University website.'
PAGES=[('planner.html','semester-board.html','Semester Board'),('app.html','dars-decoder.html','DARS Decoder')]
def header(current):
  links=''.join(f'<a href="{dst}"{" aria-current=page" if dst==current else ""}>{name}</a>' for _,dst,name in PAGES)
  return f'''<header>
  <div class="mast">
    <span class="mark" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 34 34" fill="none" stroke="#fff" stroke-width="2.5"><path d="M4 8h26v22H4zM4 15h26M11 3v8M23 3v8"/><path d="m12 22 4 4 7-7"/></svg></span>
    <div class="site"><span class="site-name">Academic Planner</span><span class="aux">{UNOFFICIAL}</span></div>
    <nav aria-label="Tools">{links}</nav>
  </div>
</header>'''
FOOTER=f'''<footer class="site-foot"><div><p><b>{UNOFFICIAL}</b> Your official DARS report and your advisor have the final word on your degree. Files you open here are read in your browser and are not uploaded.</p></div></footer>'''
for src,dst,_ in PAGES:
  page=r(src)
  for mark,text in [('<!--FONTS-->',FONTS),('/*THEME*/',r('theme.css')),('<!--HEADER-->',header(dst)),('<!--FOOTER-->',FOOTER),
                    ('/*LINES*/',r('lines.js')),('/*PARSE*/',r('parse.js')),('/*SAFE*/',r('safe.js')),('/*SAMPLE*/',r('sample.js')),('/*RATES*/',r('tuition-rates.js')),('/*OFFER*/',r('offer.json').replace('<','\\u003c'))]:
    page=page.replace(mark,text)
  # Only the scripts built into the page and the PDF reader in vendor/ may run, and the page may only talk to OU's course site.
  sums=' '.join("'sha256-%s'"%base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() for s in re.findall(r'<script>(.*?)</script>',page,re.S))
  policy=f"default-src 'none'; script-src 'self' {sums}; worker-src 'self'; connect-src 'self' https://ais.kube.ohio.edu; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; base-uri 'none'; form-action 'none'"
  head='<!doctype html>\n<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n'+f'<meta http-equiv="Content-Security-Policy" content="{policy}">\n<meta name="referrer" content="no-referrer">\n'
  open(os.path.join(out,dst),'w',encoding='utf-8').write(head+page+'\n</html>')
print('built')
newest=max(int(y) for y in re.findall(r'^  (\d{4}):',r('tuition-rates.js'),re.M)); today=datetime.date.today()
if newest<(today.year if today.month>=8 else today.year-1): print(f'REMINDER: src/tuition-rates.js stops at the class that started in {newest}. Add the newer class.')
