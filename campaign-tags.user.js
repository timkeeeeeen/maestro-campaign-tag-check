// ==UserScript==
// @name         Campaign Tag Check
// @namespace    https://github.com/timkeeeeeen/maestro-campaign-tag-check
// @version      1.0.0
// @description  Check a tagged landing URL from the userscript menu without copying or sending it.
// @author       Maestro
// @license      MIT
// @homepageURL  https://github.com/timkeeeeeen/maestro-campaign-tag-check#readme
// @supportURL   https://github.com/timkeeeeeen/maestro-campaign-tag-check/issues
// @include      /^https:\/\/[^\s]*[?&#][uU][tT][mM]_[^\s]*/
// @grant        GM_registerMenuCommand
// @run-at       document-end
// @noframes
// ==/UserScript==

(() => {
  'use strict';
  const required = ['utm_source', 'utm_medium', 'utm_campaign'];
  const fields = [...required, 'utm_content', 'utm_term', 'utm_id',
    'utm_source_platform', 'utm_creative_format', 'utm_marketing_tactic'];

  function report(address) {
    const { search, hash } = new URL(address);
    const query = new URLSearchParams(search);
    const fragment = hash.slice(1);
    const parts = [new URLSearchParams(fragment)];
    const question = fragment.indexOf('?');
    if (question >= 0) parts.push(new URLSearchParams(fragment.slice(question + 1)));
    const issues = [];
    const values = new Map();
    for (const [name, value] of query) {
      const field = name.toLowerCase();
      if (!fields.includes(field)) continue;
      if (!values.has(field)) values.set(field, []);
      values.get(field).push({ name, value });
    }
    const afterHash = new Set(parts.flatMap(p => Array.from(p.keys(), k => k.toLowerCase())));
    for (const field of fields) {
      const entries = values.get(field) || [];
      const flags = [];
      if (afterHash.has(field)) flags.push('after #');
      if (required.includes(field) && !entries.length) flags.push('missing from query');
      if (entries.length > 1) flags.push('repeated');
      if (entries.some(e => !e.value.trim())) flags.push('empty');
      if (entries.some(e => e.name !== field)) flags.push('use lowercase');
      if (flags.length) issues.push(field + ' — ' + flags.join(', '));
    }
    const summary = issues.length ? issues.join('\n') :
      'No issues found in the standard UTM fields.';
    return 'Campaign Tag Check\n\n' + summary +
      '\n\nCurrent address only. Check the intended values separately.';
  }

  GM_registerMenuCommand('Check campaign tags', () => {
    window.alert(report(window.location.href));
  });
})();
