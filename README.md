# Summit — A little higher.

A standalone pixel platformer with original procedural artwork and seven progressively harder trails. Open `index.html` in a modern browser. No installation, build, or server is required. The optional web fonts fall back to system fonts offline.

## Publish on GitHub Pages

This folder is ready to be the root of its own GitHub repository. No database,
API keys, package installation, or paid hosting is needed.

1. Create a public GitHub repository named `summit`, using `main` as its default branch.
2. Add the **contents** of this folder to the repository root, including
   `.github/workflows/pages.yml`, `.nojekyll`, and `.gitignore`. Put `index.html`
   directly in the repository root, rather than inside another `summit` folder.
   GitHub Desktop can publish this entire folder, including its hidden files.
3. In the repository, open **Settings → Pages** and choose **GitHub Actions**
   under **Build and deployment → Source**.
4. Open **Actions → Publish Summit → Run workflow**, select `main`, and run it.
   Later pushes to `main` publish automatically after the game tests pass.
5. When deployment completes, open the website link shown in **Settings → Pages**.
   For a repository named `summit`, the usual address is
   `https://YOUR-USERNAME.github.io/summit/`.

The deployment publishes `index.html`, `privacy.html`, `terms.html`, `style.css`,
`game.js`, `skyhook-replay.js`, and `.nojekyll`. The local server and tests are development
tools; GitHub Pages runs the game directly in each visitor's browser. Relative
asset links support both a repository address such as `/summit/` and a custom domain.

If you prefer uploading files through GitHub's website, you can instead upload
the seven website files above to `main`, then select **Deploy from a branch**,
**main**, and **/(root)** in Pages settings. This option does not need the workflow.

Progress lasts for the current game session; there are no accounts, cloud saves,
or online leaderboards.

## Play and develop locally

The website includes one labeled ad placeholder below the game, separated from
the game frame by 160 CSS pixels. It reserves 250 pixels of height on desktop
and 100 pixels on narrow screens. The page scrolls to reach it; fullscreen
continues to show only the game. No ad requests or advertising cookies are
introduced by the placeholder.

To enable ads after approval, replace the `.ad-placeholder` span in `index.html`
with your responsive ad-unit markup inside `#ad-slot` and publish your supplied `ads.txt` entry at
the website root. Configure privacy disclosures and consent before enabling
ad requests. If using the included GitHub Pages workflow, also add `ads.txt`
to its website copy step. The privacy and terms pages are already included. Cloudflare Pages
publishes from the configured output directory independently of that workflow.
Recheck ad spacing and size on desktop and touch devices with the real unit.

## Privacy policy and terms

The footer links to `privacy.html` and `terms.html`. Both contain no embedded scripts
and work at a repository subpath or on Cloudflare Pages. Cloudflare may inject
its Web Analytics beacon when serving the deployed pages. The terms preserve
the MIT permissions described by the project owner; this local folder does
not yet contain the repository's LICENSE file. Keep that existing file and
its copyright notices when publishing changes.

The notices identify aug gua (United States) as the operator and
acarthatsmiles@gmail.com as the public contact, as supplied by the project owner.
Before publication, confirm the hosting configuration, logging/retention, audience,
and any analytics or advertising installed outside these local files, and adapt
the disclosures as appropriate. The supplied repository is
https://github.com/aug-gua/Basic-website-testing.

The privacy policy discloses Cloudflare Web Analytics, enabled by the owner in
Cloudflare. Do not add a duplicate manual beacon when automatic injection is enabled.
The game page includes the AdSense loader for publisher ca-pub-1942477723147943.
Do not add a second copy. The policies disclose this loader, but no manual
display ad unit has been added. Auto ads are controlled separately in AdSense.
Before deploying the loader, configure Google's certified consent message and
applicable regional choices in Privacy & messaging, using the published privacy
policy URL. Review Auto ads settings if the intent is verification only.
The local files cannot confirm site approval or account-level consent settings.
Update disclosures for the actual advertising providers and configuration.
A privacy-page link is not a
consent tool. Keep the privacy page free of advertising and consent-message scripts.

For a local server, run `node serve.cjs` and open http://localhost:4173.

- Move: arrow keys or A / D
- Jump: Space (also Z / C); hold for a higher jump
- Dash: X or Shift, with a direction; one dash per airtime
- Wall slide: move into a wall; jump to push away
- Mint crystals restore the dash midair
- R: retry from the last flag; Esc: pause
- Five optional moonberries and three or four checkpoints per level, unlimited attempts
- From Frostline onward, gold pads bounce continuously. Every bounce launches you at full height. Steer toward the far edge before the next bounce.
- Select any level on the title screen, or continue with Next Level when you clear a trail.
- Touch controls appear on touch devices after starting

Sound is opt-in and synthesized in the browser. Fullscreen and field notes are in the game UI. All artwork is drawn directly on the canvas; there are no external image assets.

Run `node test.cjs` to check rendering, variable jump height, directional dashes, wall movement, checkpoints, collectibles, every platform transfer, the chimney, and completion using the actual game physics.

The 13 gaps use full-speed jumps with one dash. The test sweeps dash timing at 120 Hz for each height change. Spare horizontal travel drops by roughly 6 pixels per jump, from 80 to 8. Edge overlap and late jumps give extra forgiveness. Aim diagonally up and right late in the jump for maximum reach.

Levels 3 through 5 have two, three and seven extended gaps respectively. Dash diagonally up through a mint orb, then dash again before landing. The tests simulate each crossing and check that the extended gaps exceed single-dash reach.

On ice, hold right until the speed bar turns gold. Hold left to brake. Midnight Spires gives you a runway at every landing. The Impossible Summit has three sections of four jumps. Keep holding right through landings and dashes, and run onto the gold strip for an automatic launch.

Switchback Glacier has eight alternating wall pads. Run into the gold face at full speed, switch direction within 14 physics ticks (117 ms), and dash diagonally up through the mint orb. Dash again to land on the opposite ice shelf. Flags save every two rebounds.

Skyhook Pass combines ice, automatic springs, six suspended wall pads, mint orbs, spikes and a final wall-jump chimney. Reverse as you rebound, then aim horizontally, vertically or diagonally to meet each orb.

Press B during Skyhook Pass to watch the verified route at 80% speed. Press B again to resume immediately. The replay is recorded from the complete physics test.
