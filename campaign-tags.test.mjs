import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const js = readFileSync(new URL('campaign-tags.user.js', import.meta.url), 'utf8');
const pattern = js.match(/@include\s+\/(.*)\/$/m)[1];
const include = new RegExp(pattern);
const page = 'https://example.test/offer';
const base = '?utm_source=linkedin&utm_medium=paid&utm_campaign=launch';
function install() {
  let callback, address, reads = 0;
  const alerts = [];
  runInNewContext(js, {
    URL, URLSearchParams,
    GM_registerMenuCommand(label, fn) {
      assert.equal(label, 'Check campaign tags');
      assert.equal(callback, undefined);
      callback = fn;
    },
    window: {
      location: { get href() { reads++; return address; } },
      alert(text) { alerts.push(text); }
    }
  });
  assert.equal(reads, 0);
  assert.equal(alerts.length, 0);
  assert.equal(typeof callback, 'function');
  return tail => {
    address = page + tail;
    callback();
    assert.equal(alerts.length, reads);
    const report = alerts.at(-1);
    assert.doesNotMatch(report, /secret|example\.test|linkedin|launch|utm_other|test-value/);
    return report;
  };
}
test('limits manager activation to HTTPS addresses with a literal UTM key', () => {
  for (const tail of [base, '?x=1&UTM_Source=', '#utm_campaign=a', '#/route?utm_medium=email']) {
    assert.ok(include.test(page + tail));
  }
  for (const url of [page, page + '?source=mail', page + '/utm_source=a',
    'http://example.test/' + base, 'file:///demo' + base]) assert.ok(!include.test(url));
  assert.deepEqual(js.match(/@grant .+/g).map(x => x.split(/\s+/)[1]), ['GM_registerMenuCommand']);
  assert.match(js, /@noframes/);
});
test('checks only on demand and rereads the current address', () => {
  const check = install();
  assert.match(check(base), /No issues/);
  assert.match(check('?utm_source=a'), /utm_medium — missing from query/);
  assert.doesNotMatch(check(base), /missing/);
});
test('finds duplicate labels regardless of casing and blank values', () => {
  const check = install();
  assert.match(check(base + '&UTM_SOURCE=+'), /utm_source — repeated, empty, use lowercase/);
  assert.match(check(base + '&utm_term=%20'), /utm_term — empty/);
  assert.match(check(base + '&utm_content=a&utm_content=a'), /utm_content — repeated/);
});
test('reports misplaced tags after a fragment, including hash routes', () => {
  const check = install();
  assert.match(check('?utm_medium=paid#utm_campaign=a'), /utm_campaign — after #, missing from query/);
  assert.match(check(base + '#/page?utm_id=3'), /utm_id — after #/);
  assert.match(check(base + '#info&UTM_CONTENT=X'), /utm_content — after #/);
  assert.match(check(base + '#notes'), /No issues/);
});
test('does not echo arbitrary names, encoded query values, or click IDs', () => {
  const check = install();
  assert.match(check(base + '&secret=1&utm_other=test-value&gclid=secret&utm_term=secret%26utm_id%3Dx'), /No issues/);
  assert.match(check('?utm_source=secret&session=secret#secret'), /utm_campaign — missing/);
});
