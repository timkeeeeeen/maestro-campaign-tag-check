import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const core = ['utm_source','utm_medium','utm_campaign'];
const known = [...core,'utm_id','utm_term','utm_content','utm_source_platform',
  'utm_creative_format','utm_marketing_tactic','li_fat_id','gclid','fbclid','msclkid'];

function parse(value) {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value) ||
      /[\s\\\u0000-\u001f]/.test(value)) throw new Error('invalid input');
  const url = new URL(value);
  if (url.username || url.password) throw new Error('credentials');
  decodeURIComponent(url.search);
  const params = new Map();
  for (const [raw,val] of url.searchParams) {
    const key = raw.toLowerCase();
    if (!known.includes(key)) continue;
    if (!params.has(key)) params.set(key,[]);
    params.get(key).push({raw,val});
  }
  return {url,params};
}

// Compare every observed address to the intended tagged destination.
// Only emit names from the fixed allowlist, never URL or query values.
export function audit(input) {
  if (!input || !Array.isArray(input.observed) || input.observed.length < 1 ||
      input.observed.length > 100) throw new Error('expected 1 to 100 addresses');
  const {url:base,params:expected} = parse(input.expected);
  if (core.some(k => !expected.has(k))) throw new Error('missing required parameter');
  for (const [k,vs] of expected) {
    if (vs.length !== 1 || !vs[0].val.trim() || vs[0].raw !== k)
      throw new Error('ambiguous baseline');
  }
  const findings = [];
  input.observed.forEach((address,i) => {
    const {url,params} = parse(address);
    const add = (code,field) => findings.push({step:i+1,code,...(field ? {field} : {})});
    if (base.protocol === 'https:' && url.protocol === 'http:') add('insecure-step');
    for (const key of known) {
      const vs = params.get(key) ?? [];
      const initial = expected.get(key)?.[0];
      if (!vs.length) {
        if (initial) {
          const hash = url.hash.slice(1).split('?').at(-1);
          add(new URLSearchParams(hash).has(key) ? 'fragment-only' : 'missing',key);
        }
        continue;
      }
      if (vs.some(v => v.raw !== key)) add('key-case',key);
      if (vs.length > 1) add('duplicate',key);
      if (vs.some(v => !v.val.trim())) add('empty',key);
      if (initial && vs.some(v=>v.val !== initial.val)) add('changed',key);
      if (!initial && key.startsWith('utm_')) add('added',key);
    }
  });
  return {steps:input.observed.length,findings};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 3) throw new Error('usage');
    const raw = readFileSync(process.argv[2]==='-' ? 0 : process.argv[2],'utf8');
    const result = audit(JSON.parse(raw.replace(/^\uFEFF/,'')));
    console.log(JSON.stringify(result,null,2));
    process.exitCode = result.findings.length ? 1 : 0;
  } catch {
    console.error('Check the JSON file and the intended campaign tags. See README.md.');
    process.exitCode = 2;
  }
}
