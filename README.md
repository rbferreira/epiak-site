# epiak-site

The landing page of [Epiak](https://github.com/rbferreira/epiak), served by GitHub Pages at
<https://epiak-project.rafalab.dev>. English at `/`, Brazilian Portuguese at `/pt/`, Spanish at `/es/`.

It follows Epiak's own look (`docs/design/DESIGN.md` in the Epiak repository): IBM Plex, the gray
canvas, the dark frame ending in its 45-degree cut, glass panels, colour only on what is wrong.
Light and dark follow the system and can be switched; nothing is tracked and nothing is loaded
from another site.

## Editing

The pages are built from `src/template.html` and the words in `src/i18n/<lang>.json`:

```sh
python3 build.py
```

Every `{{key}}` of the template needs a value in every language, and every value must be used;
the build stops otherwise. Commit the built `index.html`, `pt/index.html` and `es/index.html`.

## Pictures

Every screenshot in `assets/shots` is a screen of `epiak demo`, whose homelab is generated, taken
in light and dark, in English and in Brazilian Portuguese (the Spanish page shows the English
interface, which is the one it has). `src/share.html` draws the link previews
(`assets/share-<lang>.png`, 1200 x 630).

## Licences

The code is Apache-2.0, as Epiak. IBM Plex is under the SIL Open Font License (`assets/fonts/OFL.txt`).
