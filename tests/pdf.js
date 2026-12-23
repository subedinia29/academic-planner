// Writes small PDFs for the tests, laid out in two columns like a DARS.
const student = require('./student');

function pdf(objects, trailer = '') {
  let out = '%PDF-1.4\n';
  const at = objects.map((body, i) => { const start = out.length; out += `${i + 1} 0 obj\n${body}\nendobj\n`; return start; });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('')}`;
  return Buffer.from(`${out}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R ${trailer}>>\nstartxref\n${xref}\n%%EOF`, 'latin1');
}

function textPdf(rows, { catalog = '', trailer = '' } = {}) {
  const text = rows.map((s, i) => `1 0 0 1 20 ${980 - i * 9} Tm (${s.replace(/[\\()]/g, '\\$&')}) Tj`).join('\n');
  const content = `BT /F1 7 Tf\n${text}\nET`;
  return pdf([
    `<< /Type /Catalog /Pages 2 0 R ${catalog}>>`,
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 1100 1000] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ], trailer);
}

function darsPdf({ change = s => s, ...options } = {}) {
  const half = Math.ceil(student.lines.length / 2);
  const body = Array.from({ length: half }, (_, i) =>
    change(student.lines[i]).padEnd(110) + '|' + change(student.lines[half + i] || ''));
  return textPdf([...student.header.map(change), '-'.repeat(20) + ' COLUMN 1 ' + '-'.repeat(20), ...body], options);
}

const upload = (buffer, name = 'audit.pdf') => ({ name, mimeType: 'application/pdf', buffer });

module.exports = {
  upload,
  dars: darsPdf(),
  hostile: darsPdf({ change: s => s.replace('Computer Science Major', '<img src=x onerror=window.HACKED=1>').replace('STUDENT, SAMPLE', '<img src=x onerror=HACKED=1>') }),
  withScript: darsPdf({ catalog: '/OpenAction << /S /JavaScript /JS (window.HACKED=1) >> ' }),
  locked: darsPdf({ trailer: `/ID [<${'00'.repeat(16)}> <${'00'.repeat(16)}>] /Encrypt << /Filter /Standard /V 1 /R 2 /O <${'11'.repeat(32)}> /U <${'22'.repeat(32)}> /P -4 >> ` }),
  otherPdf: textPdf(['This is a grocery list.', 'Apples', 'Bread']),
  notPdf: Buffer.from('not a pdf at all'.repeat(50)),
  empty: Buffer.alloc(0),
};
