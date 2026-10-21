# Vacaycious website

A responsive, buildless Vacaycious landing page based on the supplied **The Open Way** brand kit.

## Run locally

```sh
python3 -m http.server 8000 --directory dist
```

Open `http://localhost:8000`. No packages, environment variables, or accounts are required.

The trip brief saves a draft in the visitor's browser and can be copied or downloaded. It does not submit data to Vacaycious; a contact form can be connected when a destination for enquiries is chosen.

## Files

- `dist/index.html` — page structure and content
- `dist/styles.css` — responsive design
- `dist/script.js` — mobile navigation, guide tabs, and trip brief
- `dist/assets/` — optimized imagery, brand logo, and licensed fonts

Original brand source files remain in `brand-studio/`.
