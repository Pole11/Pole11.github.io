# Riccardo Polelli – personal website

Two modes:
- **Fun mode** (default): walk inside a 3D brain built with [three.js](https://threejs.org) (MIT, vendored in `vendor/`).
- **Boring mode**: classic text site with tabs (About, Studies, Projects, Knowledge, Interests, Contact). Open it with the button or `index.html#boring`. Browsers without WebGL2 land here automatically.

## Edit your information
Everything lives in **`config.js`**: personal info, knowledge, projects, studies, running/woodworking/music, photos, graduation, CV, laptop sticker, chatbot Q&A, thoughts, family, band and all the people (name, description, website, skin colour, sex, height, eye colour, area).
Search for `TODO` and `GUESS` to find placeholder values.

- Photos: put images in `assets/photos/` and set `photos[].src`.
- Laptop: set `laptop.backImage` to a photo of the back of your laptop (otherwise a drawn version is used).
- CV: replace `assets/cv-placeholder.pdf` and update `cv.file`.
- Concert music: an original song is generated in the browser (no copyright). To use a CC0/royalty-free file instead, set `concert.audioSrc`.
- Colours: main colour `#00FF80`, light/dark mode in `css/style.css` (`:root` variables). Dark is the default from 19:00 to 07:00 local time; during the day the system setting is used. The toggle overrides it for the visit.

## Run locally
ES modules need a web server (double-clicking `index.html` won't work):

    cd public && python3 -m http.server 8000   # then open http://localhost:8000

No build step. Deploys as-is to GitHub Pages, Netlify, or any static host.

## Controls
- Desktop: WASD / arrows to move, drag to look, click objects or press E when close, Shift to run.
- Phone: joystick bottom left, drag to look, tap objects or the action button.
- "Go to…" menu jumps to each area.

## Mail app
There is no server, so the laptop's Mail app opens the visitor's email app with the message filled in (`mailto:`). A form service (e.g. Formspree) could be added later to send directly.

- Sticker font: Shrikhand (SIL OFL 1.1), in `assets/fonts/` with its license.
