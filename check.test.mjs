import {audit} from './check.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
const before='https://example.com/?utm_source=linkedin&utm_medium=paid_social&utm_campaign=demo+q4';
const run=(url,base=before)=>audit({expected:base,observed:[url]}).findings.map(x=>x.code);
const cli=input=>spawnSync(process.execPath,['check.mjs','-'],{input,encoding:'utf8'});
test('clean',()=>assert.deepEqual(run(before),[]));
test('equivalent decoding and order',()=>assert.deepEqual(run('https://example.org/?utm_campaign=demo%20q4&utm_medium=paid_social&utm_source=linkedin'),[]));
test('source capitalization',()=>assert.deepEqual(run(before.replace('linkedin','LinkedIn')),['changed']));
test('key capitalization',()=>assert.deepEqual(run(before.replace('utm_medium','UTM_MEDIUM')),['key-case']));
test('conflicting duplicates',()=>assert.deepEqual(run(before+'&utm_medium=cpc'),['duplicate','changed']));
test('same duplicate',()=>assert.deepEqual(run(before+'&utm_source=linkedin'),['duplicate']));
test('blank tag',()=>assert.deepEqual(run(before.replace('linkedin','%20')),['empty','changed']));
test('fragment only',()=>assert.deepEqual(run(before.replace('&utm_campaign','#utm_campaign')),['fragment-only']));
test('URL fragment route',()=>assert.deepEqual(run(before.replace('&utm_campaign','#/demo?utm_campaign')),['fragment-only']));
test('extra tracking field',()=>assert.deepEqual(run(before+'&utm_id=4&fbclid=value'),['added']));
test('known click id removed',()=>assert.deepEqual(run(before,before+'&gclid=abc'),['missing']));
test('downgrade',()=>assert.deepEqual(run(before.replace('https','http')),['insecure-step']));
test('invalid baseline',()=>{for(const u of [before+'&utm_medium=a',before.replace('linkedin',''),before.split('&')[0]])assert.throws(()=>run(before,u))});
test('invalid inputs',()=>{for(const u of ['mailto:tim','/link','https://name@example.com',before+'%ZZ',null])assert.throws(()=>run(u))});
test('empty or oversized chain',()=>{for(const observed of [[],new Array(101).fill(before)])assert.throws(()=>audit({expected:before,observed}))});
test('preserves evidence when later restored',()=>assert.deepEqual(audit({expected:before,observed:[before,before.replace('linkedin','other'),before]}).findings,[{step:2,code:'changed',field:'utm_source'}]));
test('CLI codes and privacy',()=>{
 for(const [input,code] of [[JSON.stringify({expected:before,observed:[before]}),0],[JSON.stringify({expected:before,observed:[before.replace('linkedin','private-abc')]}),1],['private-abc',2]]){
   const r=cli(input);assert.equal(r.status,code);assert.doesNotMatch(r.stdout+r.stderr,/private-abc|linkedin|example\.com/);
 }
});
test('worked example',()=>{const p=spawnSync(process.execPath,['check.mjs','example.json'],{encoding:'utf8'});assert.equal(p.status,1);assert.deepEqual(JSON.parse(p.stdout).findings.map(x=>[x.step,x.code]),[[2,'missing'],[3,'changed'],[3,'missing']])});
