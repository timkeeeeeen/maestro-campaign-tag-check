# Maestro Campaign Tag Check

Find the first redirect that drops a campaign tag. Give the checker your intended landing page URL and the addresses you observed during a test click. It compares each step to the original, so you can see where a reporting problem began even if the last page restores the tag.

[Try Campaign Tag Check in your browser](https://timkeeeeeen.github.io/maestro-campaign-tag-check/). Paste test addresses one per line, or select **Try the example**. The checker runs in your tab and never requests the pasted URLs.

Run it locally with Node.js 22 or newer. No dependencies or network requests.

## Try the example

```sh
node check.mjs example.json
node --test
```

The example starts with a LinkedIn campaign. The second address loses `utm_content`. The third still has no creative label and changes `linkedin` to `LinkedIn`. In a case-sensitive report those two sources can appear separately. The example exits with status 1 because it contains those deliberate problems.

## Test your own campaign

1. Use a test ad with fictional campaign values. In your browser’s Network panel, preserve the log before you click.
2. Copy `example.json`. Set `expected` to the complete, tagged URL your campaign should send to the site. Put the actual landing page requests in `observed`, in order. Start with the first request that should contain your tags. Include any regional redirects. Skip scripts, images and platform click trackers.
3. Save the file locally. Run `node check.mjs my-test.json`, or pass the JSON on standard input with `node check.mjs -`.
4. Check the first step with a finding. If the initial request is wrong, check the campaign configuration. If a later step loses a tag, inspect the redirect rule that sent the visitor there. Repeat the test after the fix.

For an example of how to connect the result to campaign reporting, see [Maestro’s LinkedIn ads reporting guide](https://maestrogtm.com/linkedin-ads-reporting/). The section on destination tracking shows how to label a campaign and test the handoff.

## Reading the report

Every finding includes a step number starting at 1 and a reason. When a tag is involved, the report includes its name. It omits addresses, domains and tag values.

| Code | Check |
| --- | --- |
| missing | A tag from the intended URL disappeared. |
| fragment-only | A missing query tag appears after the hash. Check whether the server receives it. |
| changed | The decoded value differs, including any change in capitalization. |
| key-case | A tag name has uppercase letters. |
| duplicate | A tag appears more than once, even if the values agree. |
| empty | A value is blank or only whitespace. |
| added | A new recognized UTM field appeared. Check whether you intended it. |
| insecure-step | The expected URL uses HTTPS and this step uses HTTP. |

Exit status 0 means no findings, 1 means review the report and 2 means check your input. Use absolute HTTP or HTTPS URLs without embedded credentials. Percent-encode spaces and supply between 1 and 100 observed addresses. The expected URL needs a single nonblank value for each of `utm_source`, `utm_medium` and `utm_campaign`. All recognized keys there must be lowercase, unique and populated.

The checker also recognizes `utm_content`, `utm_term`, `utm_id`, `utm_source_platform`, `utm_creative_format`, `utm_marketing_tactic`, `li_fat_id`, `gclid`, `fbclid` and `msclkid`. Click identifiers often arrive during the click, so newly added click IDs are allowed. A click ID supplied in the expected address is compared like any other expected value.

The checker compares tags only. It does not follow redirects, validate the destination domain, check cookies or prove that analytics recorded a session. A site may intentionally strip tags after saving them. Confirm the event in your analytics tool before changing the redirect.

Keep your input files private. Use invented addresses in [GitHub Discussions](https://github.com/timkeeeeeen/maestro-campaign-tag-check/discussions). Please leave out real visitor IDs, tokens, and customer details.

## Browser build

Run `node build-browser.mjs` after changing the comparison logic in `check.mjs`. Run `node build-browser.mjs --check` to confirm the browser copy matches. Serve the `docs` directory over HTTP to test the interface.

MIT license.
