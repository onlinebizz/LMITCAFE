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

## Heritage designs in the menu sheet
- Open `/sheet` while signed in as owner. The old `/heritage` address forwards there. The heritage tools are three extra folds in Design: Heritage designs, Heritage look and Heritage pictures. The other sheet folds and the ready made templates are unchanged.
- Heritage designs: seven illustrated concepts. Pick one, or press Generate for variations within a concept or mixed across all of them. Nothing is chosen for you. "Add to Ready made" puts a heritage design in the Ready made list next to the existing templates; it can be removed again.
- Heritage touches: optional ornaments for every existing sheet template (edge ornament or painted band, page corners, a hand drawn frame, a faint drawing behind the menu). They use the template's own colours and sit in the margins and behind the menu, so names, prices and layout stay where the template puts them. A template's own frame or watermark takes precedence. Quick sets, Redraw by hand and Undo are available; it is off by default.
- Take from a heritage design: in Heritage touches, pick any concept or kept heritage design and it dresses whatever sheet template is showing, including your own saved ones in My designs. Each template is measured after it is laid out: a heritage drawing goes into empty space in the header, ornaments sit between English and Arabic titles, and dessert photos can get photo mounts. Art is only added where it fits, and colours switch between template and heritage depending on what reads on the background.
- Last products on the page: in Design, "Fit on fewer pages" lowers only the dessert photo frames, a millimetre at a time, until the last products join the page. Names, prices and text keep their size. Whole photo framing shows every picture uncropped, centred, with no tinted bars.
- Own dessert photos: click a dessert on the sheet, then Change photo (or Add photo). Original photo puts the menu photo back.
- Heritage look: colour, lettering, header and section drawings, frames, ornament, photo shape, layout and line character, with locks that Generate respects.
- Heritage pictures: upload any picture, place and drag it on a page, or use it as a header, background, section drawing or dessert photo. Pictures stay in this browser; Export includes them.
- Reference: the previous drinks and dessert menus, kept unchanged.
- Print gives the two A4 heritage pages. Names and prices come from the live menu and are never edited.
