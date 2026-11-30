# LMIT Cafe

Arabic and English cafe website, digital menu and owner dashboard. The production
target is Cloudflare Workers Free with one SQLite-backed Durable Object.
The original Node application remains available in `final1/lmit`.

## Cloudflare deployment

Connect this repository in Workers Builds with the repository root as the root
directory. Use `npx wrangler deploy` as the deploy command. No separate build
command is necessary: `wrangler.toml` runs `npm run build` before deployment.
Use Node 22.13 or newer. The Worker name in Cloudflare must match
`name = "l"` in `wrangler.toml`. The current live address is
[l.lmitcafe.workers.dev](https://l.lmitcafe.workers.dev).

Wrangler is a development and deployment tool only. There are no third-party
application libraries, external CDNs or remotely loaded fonts in the site.

The build copies the original site assets and adapts the existing route modules.
It does not launch a Node server, start Python or open a local SQLite file.
Cloudflare serves static files and runs the database-backed pages and APIs.
See [Cloudflare's static assets documentation](https://developers.cloudflare.com/workers/static-assets/).

This project sets the Durable Object code update strategy to `immediate` so the
database-backed page renderer and static assets update together. The singleton
object name stays `lmit-primary`; never rename it to force a deployment.
See [Durable Objects code updates](https://developers.cloudflare.com/durable-objects/deployments/durable-objects-code-updates/).

## Menu sheet

- Under Design → Page and spacing, choose Original, Desserts only, or
  Beverages + desserts. The two photo arrangements support vertical and
  horizontal A4, keeping Original's paper and column settings intact.
  Edit names, prices and other item details as usual. Click a printed item
  to edit its English and Arabic descriptions. Click a dessert photo and
  choose **Change photo** to use your own image, or **Original photo** to
  restore the menu photo. Change the page titles and description visibility
  in Content → Words on the page. These edits affect the print draft only,
  not the dashboard catalog. Replacement photos stay in the current browser
  and are included when you export the design.
- Under Design → Heritage designs, choose a two-page illustrated design for
  drinks and desserts, or enable **Heritage touches on the sheet templates**
  to add artwork to an existing layout. Use **Take from a heritage design**
  to pick the artwork. The old `/heritage` address now opens `/sheet`.
- `/sheet` is the print and phone designer for the menu. It reads `/api/menu`,
  so a price changed in the dashboard shows up on the sheet. The Original
  template supports A4 and phone layouts. The two Italiano drinks are added in
  front of the hot list because the owner specified them and they are not
  catalog products.
- The page lives in `final1/lmit/public/sheet/` and is served by the Worker, so
  it uses the site's own headers and needs no separate host. Edits are kept in
  the browser's local storage only; a reset returns to the live catalog.
- Change the dashboard sign in name and password by setting the repository
  secrets `OWNER_LOGIN` and `OWNER_PASSWORD`, then running the Reset owner login
  workflow from the Actions tab. It opens the reset route with a random key for
  that run only and closes it again, and it signs out every open session.
- It is locked to the owner. Opening `/sheet` without a dashboard session goes
  to the sign in page (`/admin/?next=sheet`), which returns to the sheet after
  sign in. Reach it from the dashboard side bar (`Print the menu sheet`) or by
  opening `/sheet` directly while signed in. The page is sent with `no-store`
  and `noindex`.

### What the owner can change

Design tab: direction preset, paper, ground, type scale, Arabic size (four
steps, Arabic already runs a little larger than the Latin above it), name font
(Bodoni Moda, Marcellus, Jost), Arabic font (Plex Arabic, Naskh, Amiri), density,
language, price style (riyal mark, SAR, figure only), hairlines on or off, item
numbering, and the white card behind hot drinks.

Content tab: the address in both languages, its visibility, the menu word in both
languages, the tagline, Instagram and TikTok handles with their switches,
category names in both languages, category order, hiding a category without
losing its items, adding a category, every item name and price, item order,
duplicating and removing items, and a shift applied to every price at once.

### How the panel is organised

Settings fold into numbered sections. Each one shows what it is set to without
opening it, starts with a one line explanation, and groups its controls under
small headings; every control has a plain name and a short line saying what it
changes.

Design: 1 Start here (quick edits, ready made designs, my designs), 2 Page and
spacing, 3 Colours, 4 Fonts and text size, 5 Masthead, 6 Categories and items,
7 Prices and lines, 8 Languages. Content: 1 Menu, 2 Words on the page, 3 Foot
and contact.

Where to go: a Go to strip under the tabs stays in view while the panel scrolls
and jumps straight to any section. Sections that relate to each other link
across (the Masthead section links to the tagline words in Content), and the
click to edit bar on the sheet has More options, which opens the matching
section. Find a setting searches both tabs by name or by everyday words such as
frame, scan, bold or spacing, and switches tab when the answer is on the other
one. Open all and Close all sit beside it, and open sections are remembered in
this browser.

Finer options: space between categories, hairlines in the accent colour,
category title size, bold item names, bold prices, and the Menu and place lines
beside the logo on or off.

### Edit on the sheet

Click any item, category title, masthead or foot on the sheet itself and a small
editor opens beside it. Items: English and Arabic names, price steps of 1 and 5,
label, option style, move up or down, duplicate, add below, hide and delete.
Category titles: rename, sort by name or price, move earlier or later, add an
item, shift every price by 1 and hide. Masthead: tagline, centring, logo size
and border. Foot: note, a ready VAT line and the address and social switches.
Esc or a click outside closes it, and Undo reverses any of these.

Quick edits at the top of the Design tab do common jobs in one click: fit one
page, bigger or smaller text, swap languages, ink saver, surprise me, reset this
design, prices up or down 5 percent, round prices, sort by price, show hidden
items and clear labels.

### Ready made designs

Twenty six starting designs sit at the top of the Design tab: Classic (the
default, unchanged), Price Led, Night, Dot Leader, Window Pane, Forest Bands,
Brass Frame, Minimal White, Easy Read, Arabic First, Kraft, Counter Board, Brass
Night, Rosewater, Sage Garden, Harbour, Espresso, Plum Velvet, Teal Coast, Olive
Press, Concrete, Garamond, Salon, Modern Kufi, Bistro and Ledger. Each one is a set of the same controls listed below, so after choosing one every setting can
still be tuned. Compare shows up to three side by side.

Seven English faces (Bodoni, Marcellus, Jost, Cormorant Garamond, Playfair
Display, Fraunces, Josefin Sans) and eight Arabic faces (Plex, Naskh, Amiri,
Tajawal, El Messiri, Markazi Text, Reem Kufi, Cairo), each button showing a
sample in its own face. New font pair in Quick edits picks an English and
Arabic pairing that share a mood.

Ten grounds (cream, white, sand, blush, sage and stone paper; forest, navy,
charcoal and plum boards, which switch to the cream logo) and nine accent
colours (brass, forest, clay, ink, rose, navy, olive, teal, plum), each with a
lighter step on dark boards. New colours in Quick edits picks a pairing that
reads well. Further design controls: A5 table card paper, accent colour with an option to carry it onto titles and prices,
two or three columns on A4, categories in their own column or following on,
a centred masthead, logo size, category title style (capitals, ornament, band,
framed), a line or double page border, Arabic first, the second language on its
own line or beside the first, and dot leaders from name to price.

Structural options change the layout itself, not just colours: a banner
masthead (a solid band across the top of the page), numbered or soft panel
category titles, item names in capitals, prices in outline or solid pills and
thin lines between the columns. New layout in Quick edits picks a fresh
combination of these and keeps the colours and fonts. Eight presets are built
on them: Poster, Gallery, Bulletin, Atelier, Stamp, Index, Banner Night and
Café Board.

Paper texture (plain, linen, dots, grid), a faint logo mark behind the menu,
and a corner bracket page border sit with the other design controls. A QR code
in the foot opens the café on Google Maps by default; the link is editable and
the code is drawn on the page so it prints sharp. It takes its colours from the
menu (paper tile, ink modules, light on dark boards) and has its own options:
shape (squares, soft, dots), colour (ink, accent corners, all accent), size,
place in the foot (start, middle, end), the café mark in the centre and an
editable two language caption. Click the code on the sheet to change any of
these in one click. Timing and alignment modules stay square in every shape,
and each shape and colour combination is checked to scan.

### On a phone

Below 980px wide the studio shows one view at a time. A bar fixed to the bottom
of the screen switches between Edit (all the panel sections, as part of the
page so nothing is cut off) and Preview (the sheet). The Design and Content
tabs, the Go to strip (one row that scrolls sideways) and the sheet bar stay
pinned while you scroll. Tapping something on the sheet opens the edit bar
along the bottom of the screen and keeps that item in view; More options jumps
to Edit at the matching section. A dot on Preview shows the sheet changed
while you were editing. Printing is not affected.

### Design check

Above the page, a chip reads Ready to print or lists how many things to check.
It reads the rendered sheet after every change: an A4 menu over one page,
missing prices or names, prices that are not whole riyals, repeated names in a
category, text contrast below WCAG levels, printed text under about 6.5 pt, a
QR link that is not https or a dotted code printed small, hidden items and ink
heavy grounds. Each finding has a one click fix (Fit one page, Edit it, Round
prices, Bigger text, Use squares, Show hidden, Ink saver). The sheet is laid out
again when a web font finishes loading, so the page count is always measured
with the real typeface.

Today's pick puts a highlighted bilingual line under the masthead on the first
page, and Opening hours adds a line under the address in the foot. Typing in
either turns it on.

For a separate dessert photo page, choose **Design → Page and spacing →
Menu arrangement → Beverages + desserts**. Page one puts hot and cold drinks
together; page two offers a Gallery or Tasting list with Fit photo or Fill
frame. This is an optional A4 print set, not a change to the public menu. The
original layout remains the default and its paper and column settings are kept.
Each dessert uses the supplied menu photo where available; both cookie products
share the original cookie photo. The classic tiramisu keeps its catalog name
`Tiramisu`. Select **Dessert photo quality → 3840 px photos** for the larger
files. They are conventional upscales, not native 4K originals. See
`final1/lmit/tools/crop-dessert-photos.sh` for the crop recipe.

In **Content → Words on the page → Brew features**, turn on V60 Pour Over,
Espresso or both. Edit each title and note in Arabic and English, choose Fine
rules, Soft panels or Tasting strip, and show or hide the line illustrations.
The features are off by default. When enabled, they sit above the menu columns
on the first page, take their typography and colours from the active design
and stack on phone paper. The starting notes are editable; check the selection
counts before printing. These features do not edit the live menu catalog.

Further content controls: a bilingual note line above the foot (VAT or allergy
note), a New, Signature or Seasonal label on any item, hiding an item without
deleting it, and copying live dashboard prices onto saved edits.

Work is kept in this browser and survives a reload. Undo and Redo sit in the
top bar (Ctrl+Z and Ctrl+Shift+Z outside a text field). Save file writes the
design and content to a JSON file that Open file restores on any device. My
designs keeps named looks, which change the design only, never names or prices.

The added faces are self hosted, subset to the characters a menu needs, under
`public/sheet/assets/fonts/` with their SIL Open Font License files beside them.
Nothing is fetched from a font CDN, so the page still runs under
`style-src 'self'` and `font-src 'self'`.

## Counter screen, customer menu and owner account

- `/screen` is the Arabic counter display; `/en/screen` is its English version.
  It retains the brand header, category sidebar and medium-sized product grid.
  Customers scroll manually or choose a category. The only footer control is
  fullscreen; there is no opening status, website link or paging control.
  Tap a product to see its full, uncropped photo, both names, price and saved
  description. “Click here to go back” returns to the same scroll position;
  Escape also closes the detail view.
  Automatic scrolling is off by default. Only the owner can enable it under
  Cafe settings → Counter screen (`#/website/screen`); manual interaction pauses
  it and reduced-motion preferences are respected.
- `/menu` and `/en/menu` are scrollable phone menus with photos, names, prices,
  category shortcuts, search and product details. There is no cart, checkout,
  quantity selector or add-to-cart action.
- Prices use the official Saudi riyal outlines through a bundled local font.
  Products without an original photo use a branded placeholder, not a fabricated
  product photo. Upload actual product photos in the admin dashboard.
- `/admin` opens directly on the item list after sign-in. The three primary
  sections are Menu, Photos and Cafe settings. Category management, reordering,
  account options and optional product details are tucked away.
  Each product's thumbnail and names are one edit link. Its editor keeps the
  larger photo beside the name, price and availability fields. Add descriptions
  under “Extra details (optional)”; the counter detail view uses that saved text.

The production owner was provisioned on 2026-11-06 using the owner's secure
credential form. Sign in with the username and password selected there. No
password is committed to this repository. Account settings are under More.

### Provisioning a new, empty installation

In the Cloudflare dashboard, open this Worker, then **Settings**, **Variables and
Secrets**. Add both entries as secrets:

| Name | Value |
| --- | --- |
| `ADMIN_EMAIL` | The owner's email address |
| `ADMIN_PASSWORD` | A unique password between 10 and 200 characters |

Save the secrets and deploy the updated configuration. Open `/admin` and sign in
with those values. The first successful sign-in creates the owner account in the
Durable Object. There is no default account or unauthenticated setup page.
Do not put the password in GitHub, a `.env` file committed to Git, or a chat.

After the account exists, change its password from **Account** in the dashboard.
Changing the bootstrap secrets does not reset an existing account's password.
Sessions, hashed passwords, CSRF tokens and login rate limits persist in storage.

If sign-in reports that setup is required, the running deployment does not have
both secrets. A working public website does not mean an owner account exists.

Alternatively, `scripts/deploy-cloudflare-api.py` deploys a Wrangler dry-run
bundle through the official Cloudflare API. Run it through the secure credential
wrapper; `--setup-owner` additionally uses the site's saved Basic credential.
It creates a random one-time setup secret, provisions only an empty installation,
verifies sign-in, and deletes that setup secret. Passwords and session tokens
stay in process memory. Existing owner accounts are never reset.

### Automatic builds need a token refresh

As of 2026-11-06, the live app has been deployed through the API fallback.
The GitHub-triggered Workers Build still fails before deployment with:
“The build token selected for this build has been deleted or rolled.”
The currently valid API credential does not refresh the secret already saved
in Workers Builds. In this Worker's **Settings → Builds → API token**, replace
the saved build token and retry the build. Do not revoke the working API token
or change the Durable Object identity. Until this is repaired, a pushed commit
is saved in GitHub but is not automatically deployed.

## Storage and the free plan

One named Durable Object, `lmit-primary`, holds the menu, site settings, sessions,
audit log and uploaded image bytes. Deployments seed it only when it is empty.
Rebuilding or redeploying does not overwrite owner edits or uploaded photos.
Do not change the object's name, binding, class or migration history to fix a
deployment issue: doing so can select a different database.

SQLite-backed Durable Objects are available on Workers Free. Current included
limits are 100,000 requests per day, 13,000 GB-s of duration per day, 5 million
SQLite rows read per day, 100,000 rows written per day and 5 GB of SQLite storage.
Exceeding a free limit causes the affected operations to fail rather than billing
overages. These are platform limits, not a promise of unlimited hosting.
See [Cloudflare's Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/).
Static asset requests that do not invoke the Worker are free and unlimited under
[Workers static asset billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/).

R2, external servers, a paid database and Cloudflare Images are not required.
The photo uploader decodes JPG, PNG and WebP in the browser, limits dimensions to
2400 pixels on the longest side, and submits a normalized PNG. The server checks
chunks, CRCs, decompressed scanlines and size before storing it. Photos have a
10 MB limit; a large normalized photo may need to be cropped or resized further.
Public images and local fonts keep their existing URLs.

Online order submission remains disabled. The previous counter-list/cart feature
has been removed from the customer menu entirely.

## Local checks

With Node 22.13 or newer:

```sh
npm ci
npm run build
npx wrangler deploy --dry-run
npm test
```

For local browser development, create an untracked `.dev.vars` file with your
local test `ADMIN_EMAIL` and `ADMIN_PASSWORD`, then run `npm run dev`.
Wrangler's local database lives under `.wrangler/`, which is excluded from Git.
Local state and production state are separate.

The regression suite starts its own isolated local Worker, generates temporary
test credentials, exercises edits and security checks, and restarts the runtime
to verify persistence. It does not use or modify the production website.

## Maintaining the initial seed

The build uses committed, preprocessed photos and menu metadata under
`final1/lmit/cloudflare/seed/`. They contain only the original public cafe content.
The build never exports a developer's local database.

If the original menu seed or original photos change, regenerate the initial seed
with Node 22 and Python with Pillow:

```sh
node --no-warnings final1/lmit/scripts/refresh-cloudflare-seed.js
```

Commit the resulting seed files. This changes the initial content for a new
database only; use the dashboard to edit an existing production database.

## Backups and owner details

The dashboard's content backup exports products, categories, promotions and
settings. It does not include photo bytes, users or sessions and is not a complete
database recovery backup. Original seed photos remain committed in this repo.
Keep additional copies of uploaded owner photos outside the application.

The owner still needs to confirm exact hours, phone/address details and social
links, and supply V60 and Espresso options and original product photos.
No missing products, prices or branding have been invented.
