# LMIT cafe website

Run: `ADMIN_EMAIL=you@x.sa ADMIN_PASSWORD='long-password' node --no-warnings server/index.js`
Site: `/` Arabic, `/en` English. Dashboard: `/admin`.

Docker: `docker build -t lmit . && docker run -p 3000:3000 -v lmit-data:/data -e SITE_URL=https://your-domain -e ADMIN_EMAIL=you@x.sa -e ADMIN_PASSWORD='long-password' lmit`

Environment: PORT, DATA_DIR, SITE_URL, COOKIE_SECURE (1 behind https).
Extra admin: `node scripts/create-admin.js`.
Backup: Dashboard, Account, Download backup. Also copy the DATA_DIR folder regularly.

## Owner guide
- Change a price: Products, tap the price, type the new number, save.
- Hide a sold out drink: Products, switch Available off.
- Add a drink: Products, Add, fill Arabic and English names, pick the category, set the price, add a photo.
- Hours, phone, map link, social links, hero text, promotions, announcement bar: Website.
- Photos: Photos, Upload. Images are resized automatically.

## Heritage menu studio
- Open `/heritage` while signed in as owner (Dashboard menu: Heritage menu studio).
- Concepts: seven illustrated directions. Start from one, or press Generate for six variations within a concept or mixed across all concepts. Nothing is chosen for you.
- Design: change colour, lettering, header drawings, section drawings, frames, title style, photo shape, corners, texture, layout and line character. "Take from" copies one part from another concept. "Keep when generating" protects a part from Generate.
- Uploads: add any picture. Place it on a page and drag it, use it as a header, page background, section drawing or dessert photo. Pictures stay in this browser; use Save file for a backup you can open on another device.
- Shortlist: save designs, compare up to three, and approve one. Approval always asks first and can be withdrawn.
- Previous menus: the old drinks and dessert menus, kept unchanged for reference.
- Print or PDF prints the two A4 pages. Names and prices come from the live menu; the studio never edits them.
