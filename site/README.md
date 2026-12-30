# Landing page

A static page. The visitor lands in the example cemetery, then scrolls down into the ground beneath it.

```sh
SITE_URL=https://example.com/ node site/build.mjs   # writes site/dist, no dependencies
node site/tools/serve.mjs                           # look at it on this machine
node site/tools/check.mjs                           # behaviour checks, needs Playwright
```

For Cloudflare Pages: build command `node site/build.mjs`, output folder `site/dist`. Set `SITE_URL` to the public
address, because link previews ignore a relative image. `_headers` sets the content security policy.
The page loads nothing from other hosts.

## Where things come from

| Part | Source |
|---|---|
| Cemetery, inscriptions, cards, type, palette | `web/src/`, read at build time |
| Projects | `web/demo-data.json` |
| Page text, ground, layout | `site/src/` |
| Terminal output | `site/src/terminal-*.cast`, recorded from a real run at 84 and 44 columns |

`site/src/before.js` gives the report script a frame inside a page: the wheel and arrow keys scroll the page,
and drawing stops when the cemetery is out of sight. `build.mjs` changes a few lines of the report script and stops
with an error if one of them is no longer there.

## Terminal output, screenshots and recording

`demo-repos.mjs` builds 134 real Git repositories from the same simulation as the demo data. ripgit then scans them.

```sh
site/tools/demo.sh build/ripgit /tmp/ripdemo        # repositories, scan, terminal recording
node site/tools/media.mjs /tmp/ripdemo              # docs/images and the social preview, needs Playwright and ffmpeg
```

To refresh the terminal on the page, copy `/tmp/ripdemo/84.cast` and `44.cast` over `site/src/terminal-*.cast`.
The recording plays the scan with its measured times. The clock is stepped frame by frame, so nothing is sped up.

## Deploy

The page is live at https://rip.tal.bo, served as static files by a Cloudflare Worker (`site/wrangler.jsonc`).

```sh
SITE_URL=https://rip.tal.bo/ node site/build.mjs
npx wrangler deploy --config site/wrangler.jsonc    # needs CLOUDFLARE_API_TOKEN
```

`dejavu-mono-subset.woff2` is DejaVu Sans Mono, cut down to the characters the terminal uses ([licence](https://dejavu-fonts.github.io/License.html)).
