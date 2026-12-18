# MY-SPACE
# Miniature portfolio

Use `npm ci` and `npm run dev` for a local preview. Edit `portfolio.js` to customize the bio, email, GitHub profile, notifications and projects. Use complete GitHub URLs. Empty links stay hidden.

Run `npm run build` and publish the contents of `dist` on any static host. No API, database or secrets are needed.

## Exploring the rooms

Drag left or right to orbit and up or down to tilt. Continue past either side and release to turn into the other room. The footer arrows and left and right arrow keys also rotate between rooms. Each turn lasts about two seconds. The incoming furniture twists gently down into place, followed by smaller objects. Explicit room changes play this animation even with Reduce Motion enabled.

Move near an interactive object to lift it. The footer describes what a click will do. Click or tap the object itself to open its content. With a keyboard, tab to the room, select an object with the up and down arrows and press Enter. Escape closes the current dialog. With Reduce Motion enabled, objects ease into a smaller lift and stay still until the pointer leaves.

The study starts with its curtains open. Click the curtains or the glass to adjust the daylight and its reflection on the floor. The study desk lamp and lounge floor lamp each control only their own light. Click or tap the long brass light above the study curtains, the poster light or any of the three record lights to switch just that light on or off. The rooms remember their individual light settings until the page reloads.

All three rooms follow the device clock. The sky updates every 30 seconds and when the tab becomes visible. SunCalc computes sun and moon positions and lunar illumination locally. The miniature windows compress the arc to keep the sky visible. The light switches never change the time of day.

Leave `skyLocation` in `portfolio.js` set to `null` for the visitor’s location. The site uses browser coordinates only if location permission was already granted. Otherwise it estimates rise and set times using a representative city in the browser’s time zone (`zone-centers.json`, from public-domain IANA tzdb zone.tab). Fixed offsets use an equatorial estimate. Set `skyLocation` to `[latitude, longitude]` in decimal degrees to use the same location for everyone.

On the upper shelf, each of the five upright books lifts independently. From left to right, they open to Projects 1 through 5, with covers matching their spines. Both lower rows lift as groups and open the clay cover at Project 1. All ten projects are available inside each book. Click or tap the cover, or press Enter or Space while it has focus, to open the book. Use **Previous** and **Next** below the open book to turn pages. Navigation wraps in both directions. Click outside the book or press Escape to dismiss it.

In the Aquarium, click or tap the glass or suspended lights to watch six cherry barbs, eight neon tetras and three angelfish swim in groups. Five panda corydoras forage along the sand. At the upper left, suspended particles drift out of the flared glass lily pipe and toward the slotted filter intake.

Drag the tank to turn or tilt it like the Study clock. Release to glide back to the front over 1.5 seconds. With reduced motion enabled, the tank returns immediately. Hold an arrow key to turn or tilt the tank. Releasing it or moving the pointer away after hovering also starts the 1.5-second return. Tap near the fish in the close-up to make them scatter and regroup. Press Escape or use the close button to return to the room.

In the Lounge, drag either the patterned cream pillow or the gold pillow and release slowly to put it down. Flick to toss it. If it lands out of reach, focus the room, select the pillow with the up or down arrow and press Enter to return it to the sofa.

## Editing the book

Start in `book-art.js`. Changes appear in the local preview after saving and reopening the book.

- The solid covers have no printed text. Set `coverTitle` for the grouped books’ accessible label. Individual books use their project heading as the label.
- Edit `bookColors` for the five shelf colors and `bookStyle` for the paper, binding, ink, lettering and timing. The opening lasts `openMs` milliseconds and each page turn lasts `turnMs` milliseconds. Reduce Motion stops automatic floating. Clicking the cover, Previous or Next still animates the paper.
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

Run `node check-aquarium.mjs` to verify room navigation and the moving aquarium on desktop and mobile.

Run `node check-hover.mjs` to verify the rendered laptop position over time with Reduce Motion both on and off.

Run `node check-rooms.mjs` to verify the descending furniture, rotation, final positions and picking in both directions. This check enables Reduce Motion by default. Use `MOTION=no-preference node check-rooms.mjs` to test with it off, `MOBILE=1 node check-rooms.mjs` for touch gestures or `PREVIEWS=1 node check-rooms.mjs` to save intermediate frames in `/private/tmp`. Frame capture adds overhead.

Run `node inspect.mjs` to capture all three rooms at multiple angles, sample the transition, and measure the timing of rendered frames in Chrome. The screenshots go to `/private/tmp/` on macOS. Frame rates depend on the display, GPU and browser load.
