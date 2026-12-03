# Auth email templates

Repo copy of the hosted Supabase Auth templates for project `zeiqbxmyomdvstueqahn`.

After changing `magic-link.html` or `public/email/*`, merge to main so the images are live on machinespirit.com, then paste the HTML into Authentication → Email Templates → Magic Link. Subject stays **Your Machine Spirit sign-in link**.

Regenerate the hosted images with:

```sh
pip install cairosvg pillow
python3 scripts/build-email-assets.py
```

## Dark mode

The template ships `color-scheme: light dark`. Light clients get the light site design. Dark clients get a designed palette (page `#1b1f18`, text `#e3e5e0`, light button with dark text) via `prefers-color-scheme` and the Outlook `[data-ogsc]` / `[data-ogsb]` hooks.

Clients that force-darken and ignore those hooks (Superhuman, some Gmail paths) must still read correctly, so:

- Every table and cell carries `bgcolor` plus an inline `background-color`; nothing is transparent.
- The button is a solid `#1e251c` cell with `#e3e5e0` text set three ways (inline style, `<font color>`, `<a>` colour).
- The logo is the light lockup (`public/email/logo-light.png`) on its own fixed dark `#1e251c` cell, so it never depends on the page background.
