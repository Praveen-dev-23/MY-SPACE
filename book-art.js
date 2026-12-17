import '@fontsource/cormorant-garamond/latin-600-italic.css'
import '@fontsource/cormorant-garamond/latin-600.css'

// Edit the text, palette, fonts and motion here. Font sizes use canvas units.
export const coverTitle = 'Project 1'
export const bookStyle = {
  binding: '#833c28', clothLight: '#ac4732', clothDark: '#51160f',
  paper: '#fffaf0', edges: '#eed8b4', text: '#352d24', foil: '#ffd992',
  openMs: 2650, turnMs: 1450,
  fonts: {
    cover: 'italic 600 188px "Cormorant Garamond", Georgia, serif',
    heading: 'italic 600 164px "Cormorant Garamond", Georgia, serif',
    title: '600 130px "Cormorant Garamond", Georgia, serif',
    description: '66px Georgia, serif',
    tools: 'italic 600 68px "Cormorant Garamond", Georgia, serif'
  }
}

// Each entry fills one spread. The heading follows the order of the projects.
export const projects = [
  {
    title: 'Roomfolio', ink: '#823021', icon: 'room',
    description: 'Explore a 3D study, open a book or play a record in the lounge.',
    tools: 'Three.js · JavaScript'
  },
  {
    title: 'Branch', ink: '#704228', icon: 'branch',
    description: 'Switch Git worktrees with one command and keep unfinished edits in place.',
    tools: 'Rust · Git'
  },
  {
    title: 'Field Notes', ink: '#366560', icon: 'journal',
    description: 'Write offline on the trail. Find journal entries by date or location.',
    tools: 'Swift · SQLite'
  },
  {
    title: 'Night Radio', ink: '#39494c', icon: 'music',
    description: 'Share a playlist with friends and vote on which song plays next.',
    tools: 'React · Node.js'
  },
  {
    title: 'Wayfinder', ink: '#3a568a', icon: 'compass',
    description: 'Save a route, follow it offline and mark stops for the walk home.',
    tools: 'MapLibre · TypeScript'
  },
  {
    title: 'Sunroom', ink: '#983829', icon: 'sun',
    description: 'Track sunlight at each window to find the best spot for a new plant.',
    tools: 'Python · Svelte'
  },
  {
    title: 'Trail Log', ink: '#366560', icon: 'compass',
    description: 'Record a hike and compare your pace across climbs and descents.',
    tools: 'Swift · MapKit'
  },
  {
    title: 'Daybreak', ink: '#984529', icon: 'sun',
    description: 'Plan a photo walk around sunrise and save your favorite viewpoints.',
    tools: 'React · TypeScript'
  },
  {
    title: 'Margin', ink: '#704228', icon: 'journal',
    description: 'Collect quotes from your reading and find them again by theme.',
    tools: 'Python · SQLite'
  },
  {
    title: 'Soundboard', ink: '#835f28', icon: 'music',
    description: 'Layer rain, birdsong and piano into a soundscape for studying.',
    tools: 'Web Audio · Vue'
  }
]

export function heading(index) {
  return projects[index].heading ?? 'Project ' + (index + 1)
}

const illustrations = {
  room: 'M-70 -35 L0 -75 70 -35 70 42 0 82 -70 42 Z M-70 -35 L0 5 70 -35 M0 5 V82',
  branch: 'M-42 -39 V39 M-42 31 C-42 -13 43 17 43 -39 M-42 -39 a17 17 0 1 0 0 -34 a17 17 0 1 0 0 34 M43 -39 a17 17 0 1 0 0 -34 a17 17 0 1 0 0 34 M-42 39 a17 17 0 1 0 0 34 a17 17 0 1 0 0 -34',
  journal: 'M-58 56 V-60 Q-58 -74 -40 -74 H55 V41 H-40 Q-58 41 -58 56 Q-58 71 -40 71 H55 M46 41 V71 M-33 -74 V41 M-11 -36 H30 M-11 -11 H17',
  music: 'M-25 50 a25 19 0 1 1 -50 0 a25 19 0 1 1 50 0 V-48 L61 -72 V24 a25 19 0 1 1 -50 0 a25 19 0 1 1 50 0 M-25 -21 L61 -45',
  compass: 'M0 -78 V-65 M0 78 V65 M-78 0 H-65 M78 0 H65 M56 -56 L19 19 -56 56 -19 -19 Z M-19 -19 L19 19',
  sun: 'M-79 29 H79 M-42 29 A42 42 0 0 1 42 29 M-51 53 H51 M-23 76 H23 M0 -42 V-76 M-48 -25 L-68 -48 M48 -25 L68 -48'
}

// All ornaments are drawn at print resolution so they turn with the sheet.
function star(c, x, y, radius) {
  c.save()
  c.translate(x, y)
  c.scale(radius, radius)
  c.fill(new Path2D('M0 -1 Q.08 -.08 .72 0 Q.08 .08 0 1 Q-.08 .08 -.72 0 Q-.08 -.08 0 -1'))
  c.restore()
}

function rule(c, x, y, length) {
  c.save()
  c.translate(x, y)
  c.fillRect(-length, -2, length - 36, 4)
  c.fillRect(36, -2, length - 36, 4)
  star(c, 0, 0, 30)
  c.restore()
}

function emblem(c, project) {
  c.save()
  c.translate(480, 475)
  const sky = c.createLinearGradient(0, -210, 0, 210)
  sky.addColorStop(0, project.ink + '40')
  sky.addColorStop(.68, '#fff0cc')
  sky.addColorStop(1, '#fff6d9')
  c.fillStyle = sky
  c.beginPath()
  c.arc(0, 0, 202, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = project.ink + '88'
  c.lineWidth = 3
  c.beginPath()
  c.ellipse(0, 0, 284, 152, -.56, 0, Math.PI * 2)
  c.stroke()
  c.fillStyle = project.ink
  for (const [x, y, size] of [[-186,-137,36],[155,-173,21],[214,94,43],[-126,178,18],[-245,9,13],[262,-78,16]]) {
    star(c, x, y, size)
  }
  c.scale(1.15, 1.15)
  c.lineWidth = 8
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = project.ink
  c.stroke(new Path2D(illustrations[project.icon]))
  c.restore()
}

// Wrap paragraphs inside the print area and shrink longer descriptions to fit.
function paragraph(c, text, font, width, height) {
  c.font = font
  const size = parseFloat(c.font.match(/[\d.]+px/)[0])
  for (let scale = 1; scale > 0; scale *= .9) {
    const lines = []
    for (const paragraph of text.split('\n')) {
      let line = ''
      for (const word of paragraph.split(' ')) {
        const candidate = line ? line + ' ' + word : word
        if (line && c.measureText(candidate).width * scale > width) {
          lines.push(line)
          line = word
        } else line = candidate
      }
      lines.push(line)
    }
    const spacing = size * 1.32
    if (lines.length * spacing * scale > height) continue
    c.scale(scale, scale)
    lines.forEach((line, i) => c.fillText(line, 0, spacing * i, width / scale))
    break
  }
}

// Each page is 960 × 1280. Optionally supply a drawLeft or drawRight
// function on a project to replace that page's layout.
export function paintPage(c, index, left) {
  const project = projects[index]
  const custom = left ? project.drawLeft : project.drawRight
  if (custom) return custom(c, project, index)
  const { fonts, text } = bookStyle
  c.fillStyle = project.ink
  c.textAlign = 'center'
  if (left) {
    emblem(c, project)
    c.font = fonts.heading
    c.fillText(heading(index), 480, 882, 760)
    rule(c, 480, 982, 176)
    return
  }
  c.font = fonts.title
  c.fillText(project.title, 480, 328, 756)
  rule(c, 480, 414, 214)
  c.font = fonts.tools
  c.fillText(project.tools, 480, 1064, 742)
  c.translate(480, 552)
  c.fillStyle = text
  paragraph(c, project.description, fonts.description, 744, 424)
}

// The front cover is 1000 × 1320. The spine occupies the first 76 units.
export function paintCover(c, title, style) {
  const { clothLight, binding, clothDark, foil, fonts } = style
  const cloth = c.createLinearGradient(80, 0, 825, 1320)
  cloth.addColorStop(0, clothLight)
  cloth.addColorStop(.5, binding)
  cloth.addColorStop(1, clothDark)
  c.fillStyle = cloth
  c.fillRect(0, 0, 1000, 1320)
  const hinge = c.createLinearGradient(0, 0, 104, 0)
  for (const [x, color] of [[0,'#31090166'],[.22,'#fff0bc33'],[.62,'#30080018'],[.75,'#490d0477'],[.86,'#fff2c944'],[1,'#fff0']]) {
    hinge.addColorStop(x, color)
  }
  c.fillStyle = hinge
  c.fillRect(0, 0, 104, 1320)
  c.translate(538, 660)
  c.fillStyle = c.strokeStyle = foil
  c.lineWidth = 4
  c.beginPath()
  c.roundRect(-389, -586, 778, 1172, 84)
  c.stroke()
  c.lineWidth = 2
  c.beginPath()
  c.roundRect(-375, -572, 750, 1144, 72)
  c.stroke()
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    star(c, 320 * x, 517 * y, 29)
    star(c, 282 * x, 485 * y, 10)
  }
  c.shadowColor = '#33070288'
  c.shadowBlur = 6
  c.shadowOffsetY = 4
  c.textAlign = 'center'
  c.font = fonts.cover
  c.fillText(title, 0, 54, 670)
  rule(c, 0, 163, 236)
  c.translate(0, -271)
  c.fill(new Path2D('M32 -101 A106 106 0 1 0 105 12 A90 90 0 1 1 32 -101'))
  for (const [x, y, size] of [[63,-53,50],[-161,-77,34],[176,32,30],[-105,104,17],[132,-110,18],[2,-157,14],[233,-29,12],[-206,27,12]]) {
    star(c, x, y, size)
  }
  c.shadowColor = 'transparent'
  c.translate(0, 271)
  c.beginPath()
  c.roundRect(-374, -570, 748, 1140, 72)
  c.clip()
  for (const [fill, path] of [
    [foil + '88','M-380 390 Q-285 306 -142 371 T112 379 Q267 272 380 310'],
    [clothLight,'M-380 363 Q-305 329 -165 413 T98 411 Q195 368 380 442'],
    [binding,'M-380 485 Q-233 408 -68 465 T200 469 Q270 408 380 409'],
    [clothDark,'M-380 510 Q-291 462 -102 519 T220 513 Q329 482 380 490']
  ]) {
    c.fillStyle = fill
    const ridge = new Path2D(path)
    c.fill(new Path2D(path + ' L380 590 H-380 Z'))
    c.stroke(ridge)
  }
}
