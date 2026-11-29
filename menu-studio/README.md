# LMIT Menu Studio (source snapshot)

Print and phone menu designer for the cafe. Static files only: no build step, no
dependencies.

This folder is the original snapshot. The live copy is
`final1/lmit/public/sheet/`, served by the Worker at `/sheet`, which reads
`/api/menu` and is linked from the owner dashboard. Keep the two in step, or
treat the site copy as the one that matters.

## Sheet foot

Every sheet closes with the address on the left and the social handles on the
right. The phone number has been removed from the sheet at the owner's request.
The Instagram and TikTok marks are drawn for this project as monoline icons in
`js/app.js` (`ICON`), at the same hairline weight as the sheet rules, so they sit
on the ink colour of any ground instead of shipping a copied brand asset.

## Editing

The Content tab edits the foot of the page (Instagram handle, TikTok handle,
show or hide either mark), the tagline under the logo, and every menu item:
name in both languages, price, order, add and remove. Edits apply live to the
sheet for the current session, and a reset button returns to the supplied
catalog. The hosting sandbox blocks browser storage, so no draft is written.

The live copy adds Arabic size steps, name and Arabic font pairs (including the
self hosted Marcellus and Amiri), price style, hairlines, item numbering, a
category editor with rename, reorder, hide and add, item duplication, and a
price shift across the whole catalog.

Content rules are unchanged from the main site: the live catalog supplies every
category, the two Italianos lead the hot list at 15 and 17 SAR because the owner
specified them, empty categories are held back rather than printed blank, and no
product descriptions or prices are invented.

Open question still with the owner: whether the output is for print, a QR phone
page, or both.
