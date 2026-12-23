import {audit} from './audit.js';
const $=id=>document.getElementById(id);
const sample={
  "expected": "https://example.com/demo?utm_source=linkedin&utm_medium=paid_social&utm_campaign=demo_q4_2026&utm_content=single_image_v1",
  "observed": [
    "https://example.com/demo?utm_source=linkedin&utm_medium=paid_social&utm_campaign=demo_q4_2026&utm_content=single_image_v1",
    "https://example.com/us/demo?utm_source=linkedin&utm_medium=paid_social&utm_campaign=demo_q4_2026",
    "https://example.com/us/book?utm_source=LinkedIn&utm_medium=paid_social&utm_campaign=demo_q4_2026"
  ]
};
const messages={missing:'Missing',changed:'Value changed','fragment-only':'Only after the hash','key-case':'Name changed case',duplicate:'Repeated',empty:'Empty',added:'Added','insecure-step':'HTTPS changed to HTTP'};
function add(parent,tag,text){
  const el=document.createElement(tag); el.textContent=text;parent.append(el);return el;
}
function reset(){
  $('error').textContent='';
  $('report').replaceChildren();
  add($('report'),'p','Run a check to see where the tags change. The report leaves out URLs and tag values.');
}
function run(){
  reset();
  const expected=$('expected').value.trim();
  const observed=$('observed').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const fail=(field,text)=>{$('error').textContent=text;$(field).focus()};
  try {audit({expected,observed:[expected]})} catch {
    return fail('expected','Enter a full HTTP or HTTPS URL with one value for each required tag. Use lowercase tag names and remove repeated or empty fields.');
  }
  if(!observed.length||observed.length>100)return fail('observed','Enter 1 to 100 observed URLs, one per line.');
  let result;
  try {result=audit({expected,observed})} catch {
    return fail('observed','Check each observed URL. Use a full HTTP or HTTPS address without spaces or embedded credentials.');
  }
  const report=$('report'); report.replaceChildren();
  const n=result.findings.length;
  add(report,'h3',n?'First change at step '+result.findings[0].step:'No changes found');
  add(report,'p',result.steps+' step'+(result.steps===1?'':'s')+' checked · '+n+' finding'+(n===1?'':'s'));
  const list=add(report,'ol','');
  let li,step=0;
  for(const f of result.findings){
    if(step!==f.step){step=f.step;li=add(list,'li','');add(li,'strong','Step '+step)}
    add(li,'p',messages[f.code]+(f.field?' · '+f.field:''));
  }
  report.scrollTop=0;
  if(matchMedia('(max-width:760px)').matches)$('title').scrollIntoView({block:'start'});
}
for(const id of ['expected','observed'])$(id).addEventListener('input',reset);
$('clear').onclick=()=>{$('expected').value=$('observed').value='';reset();$('expected').focus()};
$('sample').onclick=()=>{$('expected').value=sample.expected;$('observed').value=sample.observed.join('\n');run()};
$('run').onclick=run;reset();
