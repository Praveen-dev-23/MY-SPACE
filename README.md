# MY-SPACE
# Miniature portfolio

Use `npm ci` and `npm run dev` for a local preview. Edit `portfolio.js` to customize the bio, email, GitHub profile, notifications and projects. Use complete GitHub URLs. Empty links stay hidden.

Run `npm run build` and publish the contents of `dist` on any static host. No API, database or secrets are needed.

## Exploring the rooms

Drag left or right to orbit and up or down to tilt. Continue past either side and release to turn into the other room. The footer arrows and left and right arrow keys also rotate between rooms. Both interiors stay loaded during the 2.7-second turn.

Move near an interactive object to lift it. The footer describes what a click will do. Click or tap the object itself to open its content. With a keyboard, tab to the room, select an object with the up and down arrows and press Enter. Escape closes the current dialog. With Reduce Motion enabled, objects ease into a smaller lift and stay still until the pointer leaves.

Click the study desk lamp or the floor lamp in the lounge to switch between warm lighting and moonlight. The rooms remember their individual light settings until the page reloads.

The study clock and four groups of books lift independently. Each opens the Projects list.

## Posters

Click the framed print above the desk lamp. Use the gallery arrows, the left and right keys, or a sideways swipe to browse. The first entry also appears in the frame.

1. Put your poster files in `public/posters/`. Use PNG, JPEG, WebP or SVG.
2. Replace the sample `posters` array in `portfolio.js`. Keep the `posterUrl` helper below it. Match each filename exactly, including capitalization. The `alt` and `description` fields are optional.

```js
export const posters = [
  {
    title: 'Monsoon',
    file: 'monsoon.webp',
    alt: 'A yellow umbrella reflected on a rain-soaked street.',
    description: 'Festival poster, 2026'
  },
  { title: 'After Rain', file: 'after-rain.jpg' }
]
```

3. Preview the frame and gallery, then run `npm run build` for deployment. Vite publishes everything in `public/posters/`, including unlisted files.

## Music

Click the turntable on the left side of the lounge to open the mini player. Press Play to start. Closing the player keeps the music playing. Reopen it to pause, seek or switch tracks. The player loads two original example recordings by default.

1. Put your MP3s in `public/music/`.
2. Replace the sample `tracks` list at the bottom of `portfolio.js`. Use the exact filename, including capitalization, without the folder path.

```js
export const tracks = [
  { title: 'My Song', artist: 'My Name', file: 'my-song.mp3' }
]
```

3. Preview the site, then rebuild for deployment. Everything in `public/music/` is published with the site, including any unused files.

## Browser checks

With Google Chrome installed and the preview on port 5173, run `node check.mjs`. The checks use the sample posters and tracks. They cover desktop and mobile layouts, nearby pointer movement, independent shelf movement, poster navigation, lighting, floor stability, room changes and audio controls. To test another preview, set `TEST_URL` to its URL.

Run `node check-hover.mjs` to verify the rendered laptop position over time with Reduce Motion both on and off.

Run `node inspect.mjs` to capture both rooms at multiple angles, sample the transition, and measure the timing of rendered frames in Chrome. The screenshots go to `/private/tmp/` on macOS. Frame rates depend on the display, GPU and browser load.
