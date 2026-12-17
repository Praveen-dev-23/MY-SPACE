# MY-SPACE
# Miniature portfolio

Use `npm ci` and `npm run dev` for a local preview. Edit `portfolio.js` to customize the bio, email, GitHub profile, notifications and projects. Use complete GitHub URLs. Empty links stay hidden.

Run `npm run build` and publish the contents of `dist` on any static host. No API, database or secrets are needed.

## Exploring the rooms

Drag left or right to orbit and up or down to tilt. Continue past either side and release to turn into the other room. The footer arrows and left and right arrow keys also rotate between rooms. Both interiors stay loaded during the 2.7-second turn.

Move near an interactive object to lift it. The footer describes what a click will do. Click or tap the object itself to open its content. With a keyboard, tab to the room, select an object with the up and down arrows and press Enter. Escape closes the current dialog. With Reduce Motion enabled, objects ease into a smaller lift and stay still until the pointer leaves.

Click the study desk lamp or the floor lamp in the lounge to switch between warm lighting and moonlight. The rooms remember their individual light settings until the page reloads.

On the upper shelf, each of the ten upright books lifts independently. From left to right, they open to Projects 1 through 10, with covers matching their spines. The horizontal stack and both lower rows still lift as groups and open the red cover at Project 1. Click or tap the cover, or press Enter or Space while it has focus, to open the book. Use **Previous** and **Next** below the open book to turn pages. Navigation wraps in both directions. Click outside the book or press Escape to dismiss it.

In the Lounge, drag either the patterned cream pillow or the gold pillow and release slowly to put it down. Flick to toss it. If it lands out of reach, focus the room, select the pillow with the up or down arrow and press Enter to return it to the sofa.

## Editing the book

Start in `book-art.js`. Changes appear in the local preview after saving and reopening the book.

- Set `coverTitle` for the grouped books. The individual covers use the matching project heading. Edit `paintCover` for the moon, stars, border and hills.
- Edit `bookStyle` for the paper, binding, ink, lettering and timing. The opening lasts `openMs` milliseconds and each page turn lasts `turnMs` milliseconds. Reduce Motion stops automatic floating. Clicking the cover, Previous or Next still animates the paper.
- Edit or reorder the ten examples in `projects`. Each entry makes one spread. Set `heading` to override the automatic project number. The left page uses `icon` from `illustrations`. The right page uses `title`, `description` and `tools`. Set `ink` to a six-digit hex color. Descriptions wrap and shrink to fit.
- Edit `paintPage` to change every spread, or add `drawLeft` or `drawRight` to an individual project to replace one side. Each function receives the canvas context, project and zero-based index. The drawing area is 960 × 1280 with the origin at the top left. An empty function leaves the page blank.

For example, add this method to one project to give it a custom right page.

```js
drawRight(ctx, project) {
  ctx.fillStyle = project.ink
  ctx.font = bookStyle.fonts.title
  ctx.textAlign = 'center'
  ctx.fillText(project.title, 480, 620, 760)
}
```

The blurred room backdrop, floating shadow and navigation styles live at the top of `study-popups.css`. The 3D shape and opening sequence live in `book.js`.

The **View projects** button on the home page still uses the independent project list in `portfolio.js`.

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
