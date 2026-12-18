# Seeing the product (25 November 2026)

This workspace has no browser by default and cannot download one the usual way: the Playwright
CDN, Google's and Microsoft's CDNs and the Debian mirrors are all unreachable. It still runs a
real Chromium, because `@sparticuz/chromium` on npm ships both a browser binary and the shared
libraries that browser needs, in `bin/al2023.tar.br`. Nothing had ever unpacked the libraries,
which is why earlier attempts failed on `libnspr4.so`.

    node scripts/browser.cjs            # unpacks into .cache/browser, prints the binary
    node scripts/shots.cjs              # all frames, desktop and phone, about 15 seconds
    node scripts/shots.cjs 02b 03       # just matching flows

`scripts/shots.cjs` starts the preview server itself, blocks the offline worker (it reloads the
page once and undoes clicks), and writes `screens/*.jpg` and `screens/report.txt`. The report
matters: it states which state each frame is in, how many controls are on it, and any script
error, so a wrong frame cannot pass as a right one.

To photograph new screens, add a flow to `FLOWS`: the id, the state it should end in, and the
presses that get it there. A press may be `{click, state}`, `{type: {sel, text}}` or `{run}`.

`.github/workflows/screens.yml` is the fallback for machines where this cannot be made to work.
It is manual only now, and returns its frames over git, because artifact blobs live on a host
this workspace cannot reach.

What this loop cannot show: motion between frames, hover, keyboard focus, or anything that only
exists while a finger is on the glass. Those are designed blind and described, not verified.
