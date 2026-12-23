# Riotline website

Plain HTML, CSS and JavaScript. No build step; GitHub Pages serves this folder as it is. Double-click `index.html` to look at it locally.

- `index.html`: all the text, links and hand-picked credits
- `style.css`: the wall on wide screens (1100px and up), stacked sections below that
- `script.js`: cutting between screens, and the production list
- `data/productions.js`: the production list, generated from the Google Sheet

## Updating the production list

Edit the Google Sheet, open the productions tab, copy the link from the address bar, then:

    node tools/update-productions.mjs "<sheet link>"

The full list, the counts and the newest show on the Recent shows tile follow it. The credits on the Recent shows screen are ordinary text in `index.html`. Shows that have not started yet are left out until you run it again after they begin.

## Publishing

This repository is served by GitHub Pages at https://riotline.dev. Pushing to `main` publishes it, usually within a couple of minutes.

- `CNAME` sets the domain. Leave it in place.
- `maimai/` holds older images that are not part of this site. Links to them still work, so leave the folder in place too.

## Credits

Avatar art by @auliarisq. The font is B612, from Google Fonts, under the SIL Open Font License.
