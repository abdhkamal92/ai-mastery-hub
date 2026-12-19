# App icon

- `icon-background.svg` + `icon-foreground.svg`: Android adaptive icon layers (108 × 108, keep the artwork inside the central 66-unit circle).
- `icon.svg`: full rounded-square icon. A copy lives at `public/favicon.svg` for the web app.
- `android-res/`: PNGs rendered from the SVGs for every density. The Android workflow copies this folder over Capacitor's default icon after `cap add android`.

To change the icon, edit the SVGs, re-render the PNGs at the sizes already in `android-res/` (48 dp legacy icons, 108 dp adaptive layers), and copy `icon.svg` to `public/favicon.svg`.
