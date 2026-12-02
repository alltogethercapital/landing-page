# Auth email templates

Repo copy of the hosted Supabase Auth templates for project `zeiqbxmyomdvstueqahn`.

After changing `magic-link.html` or `public/email/*`, merge to main so the images are live on machinespirit.com, then paste the HTML into Authentication → Email Templates → Magic Link. Subject stays **Your Machine Spirit sign-in link**.

Regenerate the hosted images with:

```sh
pip install cairosvg pillow
python3 scripts/build-email-assets.py
```
