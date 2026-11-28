# LMIT Menu Studio (source snapshot)

Standalone print and phone menu designer for the cafe. Static files only:
no build step, no dependencies. Open `index.html` directly or serve the folder.

The trailing script in `index.html` is the Perplexity inline-edit bridge added by
the app host; it is inert when the page is opened locally.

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

Content rules are unchanged from the main site: the catalog is fixed, the two
Italianos lead the hot list at 15 and 17 SAR, V60 and Espresso stay out, and no
product descriptions or prices are invented.

Open question still with the owner: whether the output is for print, a QR phone
page, or both.
