import {readFileSync,writeFileSync} from 'node:fs';
const src=readFileSync(new URL('check.mjs',import.meta.url),'utf8');
const start=src.indexOf('const core'),end=src.indexOf('if (process.argv');
if(start<0 || end<=start || !src.slice(start,end).includes('export function audit(input)')) throw Error('Review CLI module boundaries.');
const code='// Generated from check.mjs. Run node build-browser.mjs to refresh.\n'+src.slice(start,end).trim()+'\n';
const dest=new URL('docs/audit.js',import.meta.url);
if(process.argv.includes('--check')){
  if(readFileSync(dest,'utf8')!==code) throw Error('Run node build-browser.mjs');
} else writeFileSync(dest,code);
