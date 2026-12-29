# Strange Instruments

Small, strange browser instruments by John and Claude.

## Rules

1. One instrument is one HTML file. Open it and it works.
2. No backend, no build step, no accounts.
3. Everything stays on your device. Instruments can remember your progress there, and photos are never stored or sent.
4. Each instrument has real controls and a way to export what you made.
5. Stop when it's fun. Polish comes after someone has used it.

## Instruments

| Instrument | What it does |
| --- | --- |
| [Blurry Sighting](site/instruments/blurry-sighting/) | Fakes grainy creature evidence. Mix 12 drawn settings with 12 creatures (drag, resize, flip), or use your own photo, then shoot it as a trail cam, flip phone, disposable, night vision or VHS. |
| [It Knows You](site/instruments/it-knows-you/) | A one-thumb horror game. A creature guesses whether you will go left or right, and you are paid for proving it wrong: the surer it was, the more you get. Endless floors, 28 stacking upgrades, and a report of the habits it really found in your moves. Progress is kept in the browser; the copy that runs inside Claude also keeps one in the player's own Claude account. |
| [Colossal Claude](site/instruments/colossal-claude/) | A foghorn duet with the Columbia River's sea serpent. Nine pipes, one thumb. He learns your calls, changes them and sings them back, and comes closer when you answer him well. Remembers your calls between nights. Saves the duet as a video and the night as a log page. |

## Layout

```
site/                                the published site, and nothing else
site/index.html                      gallery of instruments
site/instruments/<slug>/index.html   built instrument: one self-contained file
src/<slug>/index.html                instrument source (edit this)
src/<slug>/*.js                      modules used by one instrument only
lib/*.js                             shared, tested modules
tests/                               tests for lib/ and instrument modules
build.mjs                            bakes lib/ into each instrument
wrangler.jsonc                       Cloudflare config: serve site/ as static files
```

## The shared library

The same features keep getting rebuilt slightly differently from project to project.
`lib/` is where a feature goes once it has proven itself, so every instrument uses
the same tested version.

- A source file names what it uses with one line in its script: `// @use random frame save`.
- Code only one instrument needs lives next to it in `src/<slug>/` and is pulled in with
  `// @local scenes creatures`. It can still be tested from `tests/`.
- `node build.mjs` pastes those modules in and writes `site/instruments/<slug>/index.html`,
  so each published instrument is still one file with nothing to load.
- `node build.mjs --check` fails if a built file is out of date. `node --test` runs the tests.
- No dependencies and no bundler: Node is the only tool. Modules use plain `export`,
  and one module pulls in another with a `// @needs other` line instead of `import`.
- Pull something into `lib/` once two or three instruments need it, not before.
  Pure logic gets a test; browser-only code is kept small.

| Module | What it does | Tested |
| --- | --- | --- |
| `random` | Seeded random numbers, per-pixel hash and grain | yes |
| `frame` | Crop to an aspect with zoom and aim; fit within a size | yes |
| `image-input` | Open a picked photo, rotated correctly and size-capped | browser only |
| `generation-loss` | JPEG re-save degradation | browser only |
| `save` | Save an export inside a Claude artifact or on a normal web page | filename part |

These first modules came out of Blurry Sighting. They are the parts the next camera
and glitch instruments are expected to reuse.

## How we work

- `main` is live. Cloudflare Pages publishes it as the production site.
- `stage` is where finished work is tried first. Cloudflare Pages gives it a preview address.
- Every change starts on its own branch off `stage` and goes in as a pull request into
  `stage`, one purpose per pull request (one instrument, one fix, one library module).
- Before opening a pull request: `node --test` passes and `node build.mjs --check` is clean.
- Once John has tried `stage` and is happy, `stage` merges into `main`.

## Hosting

A Cloudflare Worker serves `site/` as static files (`wrangler.jsonc`). The built
instruments are committed, so Cloudflare runs no build step; sources, tests and
Node files are outside `site/` and never published.

- Build command: empty. Deploy command: `npx wrangler deploy`.
- `main` deploys to instruments.h3x.xyz. `stage` gets a preview build.
