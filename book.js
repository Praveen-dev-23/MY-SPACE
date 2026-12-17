import * as T from 'three'
import { bookStyle, coverTitle, projects, paintPage, heading } from './book-art.js'

const { PI, sin, cos } = Math
const columns = 96, rows = 32
const pageWidth = .916, pageHeight = 1.248
const halfBlock = .094, board = .042

function texture(width, height, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  paint(ctx)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

function grain(ctx, amount) {
  const { width, height } = ctx.canvas
  const pixels = ctx.getImageData(0, 0, width, height)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const noise = (Math.random() - .5) * amount
    for (let j = i; j < i + 3; j++) pixels.data[j] += noise
  }
  ctx.putImageData(pixels, 0, 0)
}

// Only the current spread and its destination need full-resolution textures.
// Reuse both pairs of canvases and the same grain across the whole book.
function createSpread(paper) {
  const pages = Array.from({ length: 2 }, () => texture(paper.width, paper.height, () => {}))
  let painted = -1
  return {
    pages,
    paint(index) {
      if (painted === index) return
      pages.forEach((map, side) => {
        const ctx = map.image.getContext('2d')
        ctx.save()
        ctx.drawImage(paper, 0, 0)
        // The left page is seen from the reverse of the moving leaf.
        if (side === 0) ctx.translate(paper.width, 0)
        ctx.scale(side === 0 ? -2 : 2, 2)
        paintPage(ctx, index, side === 0)
        ctx.restore()
        map.needsUpdate = true
      })
      painted = index
    }
  }
}

// Both page blocks and the flexible leaf use this same profile. The binding
// holds one edge down while the paper rises and relaxes toward the fore-edge.
function rise(u) {
  return .19 * (1 - Math.exp(-16 * u)) * (1 - u) ** 2 + .017 * u ** 5
}

function shade(geometry) {
  const pos = geometry.attributes.position
  const colors = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
  for (let i = 0; i < pos.count; i++) {
    const u = geometry.attributes.uv.getX(i)
    const occlusion = .25 * Math.exp(-u * 23) + .025 * u ** 14
    colors.setXYZ(i, 1 - occlusion, 1 - occlusion * 1.12, 1 - occlusion * .6)
  }
  geometry.setAttribute('color', colors)
}

// A single padded jacket runs from one fore-edge around the spine to the
// other. Its middle follows a circular arc as the two boards open.
function createJacket(root) {
  const geometry = new T.BoxGeometry(2, 1.32, board, 64, 12, 8)
  const pos = geometry.attributes.position
  const normal = geometry.attributes.normal
  const material = new T.MeshStandardMaterial({ color: bookStyle.binding, roughness: .66 })
  const jacket = new T.Mesh(geometry, material)
  jacket.castShadow = true
  jacket.frustumCulled = false
  root.add(jacket)

  // Concentrate vertices along the rolled edges, leaving the faces flat.
  const bevel = board / 2
  const vertices = []
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), v = pos.getY(i) / .66
    const end = Math.max(0, (Math.abs(u) - .8125) / .1875)
    const rim = Math.max(0, (Math.abs(v) - .5) * 2)
    const n = new T.Vector3(Math.sign(u) * end, Math.sign(v) * rim, pos.getZ(i) / bevel).normalize()
    const length = end ? 1 - bevel + Math.abs(n.x) * bevel : Math.max(0, Math.abs(u) - .75) * 16 * (1 - bevel)
    const height = rim ? Math.sign(v) * (.66 - bevel) + n.y * bevel : v * 2 * (.66 - bevel)
    vertices.push({ n, length, height, radius: halfBlock + bevel - n.z * bevel,
      fraction: T.MathUtils.clamp((.75 - u) / 1.5, 0, 1) })
  }
  function bend(progress) {
    const angle = PI * (1 - progress)
    vertices.forEach(({ n, length, height, radius, fraction }, i) => {
      const theta = angle * fraction
      const x = fraction === 1 ? -length : length
      const c = cos(theta), s = sin(theta)
      pos.setXYZ(i, x*c - radius*s, height, -x*s - radius*c)
      normal.setXYZ(i, n.x*c + n.z*s, n.y, n.z*c - n.x*s)
    })
    pos.needsUpdate = normal.needsUpdate = true
    geometry.computeBoundingSphere()
  }
  return { bend, material }
}

function createBinding(root) {
  const jacket = createJacket(root)
  const blank = texture(1920, 2560, ctx => {
    ctx.fillStyle = bookStyle.paper
    ctx.fillRect(0, 0, 1920, 2560)
    grain(ctx, 9)
  })
  const edge = new T.MeshLambertMaterial({ color: bookStyle.edges })
  const liner = new T.MeshLambertMaterial({ color: bookStyle.paper })
  // Fill the rounded back of the page block until the stacks fan apart.
  const closedHeight = 1.258
  const spinePaper = new T.Mesh(
    new T.CylinderGeometry(halfBlock, halfBlock, closedHeight, 32, 1, false, PI, PI), edge
  )
  root.add(spinePaper)
  function stack(left) {
    const group = new T.Group()
    if (left) group.scale.x = -1
    root.add(group)
    const surface = new T.MeshLambertMaterial({ map: blank, vertexColors: true })
    // The visible ledges grow narrower toward the top sheet. All layers
    // meet at the spine and flatten together when the covers close.
    const layers = 4
    const blocks = Array.from({ length: layers }, (_, i) => {
      const width = pageWidth + .016 * i
      const depth = halfBlock / layers
      const blockHeight = pageHeight + i * .006
      const shape = new T.BoxGeometry(width, blockHeight, depth, columns, 1, 1)
      shape.translate(width / 2, 0, -depth / 2)
      if (!i) shade(shape)
      const block = new T.Mesh(shape, [edge, edge, edge, edge, i ? liner : surface, edge])
      block.position.z = -depth * i
      block.receiveShadow = true
      group.add(block)
      const pos = shape.attributes.position
      const flat = pos.array.slice()
      // Rotate each layer at the binding so the tips fan apart as the
      // covers separate. The printed top leaf travels furthest.
      return (amount, fan) => {
        const spread = fan * ((layers - i) / layers) ** 2
        block.scale.x = T.MathUtils.lerp(.954 / width, 1, amount)
        block.scale.y = T.MathUtils.lerp(closedHeight / blockHeight, 1, amount)
        block.rotation.y = -spread
        for (let k = 0; k < pos.count; k++) {
          const z = flat[3 * k + 2]
          const height = 1 - (i - z / depth) / layers
          const u = pos.getX(k) / width
          // The exposed sheets bow and taper toward their free edges.
          const curl = spread * u * (1 - u)
          const thickness = 1 - .94 * Math.min(1, fan * 3) * u
          pos.setZ(k, z * thickness + amount * height * rise(u) + curl)
        }
        pos.needsUpdate = true
        shape.computeVertexNormals()
      }
    })
    return { group, surface, flex: (amount, fan) => blocks.forEach(bend => bend(amount, fan)) }
  }
  const left = stack(true), right = stack(false)
  const leaf = new T.PlaneGeometry(pageWidth, pageHeight, columns, rows)
  shade(leaf)
  const faces = [T.FrontSide, T.BackSide].map(side => {
    const material = new T.MeshLambertMaterial({ map: blank, vertexColors: true, side })
    const mesh = new T.Mesh(leaf, material)
    mesh.castShadow = true
    mesh.frustumCulled = false
    root.add(mesh)
    return mesh
  })

  function open(amount, coverProgress) {
    jacket.bend(coverProgress)
    const fill = 1 - T.MathUtils.smoothstep(coverProgress, 0, .5)
    spinePaper.visible = fill > 0
    spinePaper.scale.set(fill, 1, fill)
    spinePaper.rotation.y = -PI * coverProgress / 2
    left.group.rotation.y = PI * (1 - amount)
    // Keep the two text blocks flat until the boards have separated.
    const bend = T.MathUtils.smoothstep(amount, .18, 1)
    const fan = sin(PI * amount) ** 2
    left.flex(bend, .68 * fan)
    right.flex(bend, .35 * fan)
  }

  function turn(from, to, t) {
    left.surface.map = t === 1 ? to[0] : from[0]
    right.surface.map = t === 0 ? from[1] : to[1]
    const moving = t > 0 && t < 1
    faces[0].visible = faces[1].visible = moving
    if (!moving) return
    faces[0].material.map = from[1]
    faces[1].material.map = to[0]

    // Integrate the tangent along each row instead of interpolating positions.
    // Each segment keeps its length as the lower corner leads the turn, the
    // sheet bows under its own weight, then unrolls onto the opposite stack.
    const pos = leaf.attributes.position
    const lift = sin(PI * t)
    for (let j = 0; j <= rows; j++) {
      const v = j / rows
      let x = 0, z = .001
      for (let i = 0; i <= columns; i++) {
        const u = i / columns
        pos.setXYZ(j * (columns + 1) + i, x, (.5 - v) * pageHeight, z)
        const dx = pageWidth / columns
        const dz = rise(u + 1 / columns) - rise(u)
        const curl = 1.25 * (.52 - u) + .34 * sin(2 * PI * u) + .74 * (v - .5) * u
        const angle = PI * t + lift * curl + (1 - 2 * t) * Math.atan2(dz, dx)
        const length = Math.hypot(dx, dz)
        x += length * cos(angle)
        z += length * sin(angle)
      }
    }
    pos.needsUpdate = true
    leaf.computeVertexNormals()
  }
  const ready = Promise.allSettled(Object.values(bookStyle.fonts).map(font => document.fonts.load(font)))
  function selectCover(color) {
    jacket.material.color.set(color ?? bookStyle.binding)
  }
  return { open, turn, ready, selectCover, paper: blank.image }
}

// Reuse the GPU resources when another shelf is selected. Render on demand.
export function createBook() {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const canvas = renderer.domElement
  const controls = document.createElement('div')
  controls.className = 'book-controls'
  controls.hidden = true
  controls.innerHTML = `
    <button class="book-previous"><span aria-hidden="true">←</span> Previous</button>
    <button class="book-next">Next <span aria-hidden="true">→</span></button>`
  const [previous, next] = controls.children
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(20, 1, .1, 12)
  camera.position.z = 7
  const pivot = new T.Group(), binding = new T.Group()
  scene.add(pivot)
  pivot.add(binding)
  const key = new T.DirectionalLight(0xfff8ed, 1.38)
  key.position.set(-3, 4, 6)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 4, far: 11 })
  key.shadow.normalBias = .0015
  key.shadow.radius = 13
  scene.add(key, new T.HemisphereLight(0xfffcf6, 0xffe0b9, 2.0))

  let index = -1, frame, opening = 0, active = false
  function draw() {
    if (!active || !canvas.clientWidth) return
    const { clientWidth: width, clientHeight: height } = canvas
    const ratio = Math.min(Math.max(1.5, devicePixelRatio), 4096 / Math.max(width, height))
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      renderer.setSize(Math.round(width * ratio), Math.round(height * ratio), false)
    }
    camera.aspect = width / height
    const view = Math.max(1.86, (1.76 + .60 * opening + .36 * sin(PI * opening)) / camera.aspect)
    camera.fov = 2 * Math.atan(view / (2 * camera.position.z)) * 180 / PI
    // More headroom above the binding for the upright board and leaf.
    camera.setViewOffset(width, height, 0, -.085 * height, width, height)
    renderer.render(scene, camera)
  }
  const book = createBinding(binding)
  let current = createSpread(book.paper), spare = createSpread(book.paper)
  // Upload the first spread under the closed cover before the opening starts.
  let firstProject
  function prepare() {
    current.paint(firstProject)
  }
  let ready = false
  book.ready.then(() => {
    ready = true
    if (!active) return
    prepare()
    draw()
  })
  const watch = new ResizeObserver(draw)
  function pose(progress) {
    const stage = (start, end) => T.MathUtils.smoothstep(progress, start, end)
    const lift = stage(0, .38)
    const swing = stage(.09, .94)
    const settle = stage(.67, 1)
    opening = swing
    binding.position.x = -.432 * (1 - swing)
    pivot.position.y = .035 * (lift - settle)
    pivot.rotation.set(-.87 + .71 * lift - .34 * settle, -.18 * (1 - lift) - .04 * settle, -.46 * (1 - lift) + .045 * settle)
    pivot.scale.set(1 + .05 * swing, 1 - .07 * swing, 1)
    book.open(swing, swing + .03 * sin(PI * swing))
  }
  function hitsBook(event) {
    const rect = canvas.getBoundingClientRect()
    const ray = new T.Raycaster()
    ray.setFromCamera({
      x: 2 * (event.clientX - rect.left) / rect.width - 1,
      y: 1 - 2 * (event.clientY - rect.top) / rect.height
    }, camera)
    return ray.intersectObject(binding).some(hit => hit.object.visible)
  }

  function navigate(direction) {
    if (frame || !active) return
    if (!ready) {
      book.ready.then(() => navigate(direction))
      return
    }
    const openingCover = index === -1
    const target = openingCover ? firstProject : (index + direction + projects.length) % projects.length
    if (openingCover) {
      const offset = getComputedStyle(canvas).transform
      canvas.removeAttribute('role')
      canvas.removeAttribute('tabindex')
      canvas.style.cursor = ''
      if (!reduced.matches) canvas.animate([{ transform: offset }, { transform: 'none' }], 450)
      current.paint(target)
      book.turn(current.pages, current.pages, 0)
    } else {
      spare.paint(target)
    }
    const { openMs, turnMs } = bookStyle
    // These turns are explicitly triggered by the reader. Reduce Motion
    // still suppresses automatic floating and the extra settling transition.
    const duration = Math.max(1, openingCover ? openMs : turnMs)
    let elapsed = 0, last = performance.now()
    function animate(now) {
      // A slow texture upload or a background tab must not skip the reveal.
      elapsed += T.MathUtils.clamp(now - last, 0, 65)
      last = now
      const progress = Math.min(elapsed / duration, 1)
      const t = progress * progress * (3 - 2 * progress)
      if (openingCover) pose(progress)
      else if (direction > 0) book.turn(current.pages, spare.pages, t)
      else book.turn(spare.pages, current.pages, 1 - t)
      draw()
      if (progress < 1) {
        frame = requestAnimationFrame(animate)
        return
      }
      frame = null
      if (!openingCover) [current, spare] = [spare, current]
      index = target
      const { title, description, tools } = projects[index]
      canvas.setAttribute('role', 'img')
      canvas.setAttribute('aria-label', `${heading(index)} of ${projects.length}. ${title}. ${description} ${tools}`)
      if (openingCover) {
        controls.hidden = false
        next.focus({ preventScroll: true })
      }
    }
    animate(last)
  }
  canvas.onpointermove = event => {
    if (index === -1 && !frame) canvas.style.cursor = hitsBook(event) ? 'pointer' : ''
  }
  canvas.onclick = event => {
    if (event.detail && !hitsBook(event)) canvas.closest('dialog').close()
    else if (index === -1) navigate(1)
  }
  canvas.onkeydown = event => {
    if (index === -1 && ['Enter', ' '].includes(event.key)) {
      event.preventDefault()
      if (!event.repeat) navigate(1)
    }
  }
  previous.onclick = () => navigate(-1)
  next.onclick = () => navigate(1)
  return {
    canvas, controls,
    start(selection) {
      firstProject = selection.projectIndex ?? 0
      const { color } = selection
      book.selectCover(color)
      const title = color == null ? coverTitle : heading(firstProject)
      active = true
      index = -1
      controls.hidden = true
      canvas.tabIndex = 0
      canvas.setAttribute('role', 'button')
      canvas.setAttribute('aria-label', 'Open book, ' + title)
      canvas.focus({ preventScroll: true })
      pose(0)
      if (ready) prepare()
      book.turn(current.pages, current.pages, 0)
      watch.observe(canvas)
      draw()
    },
    stop() {
      active = false
      cancelAnimationFrame(frame)
      frame = null
      watch.disconnect()
      controls.hidden = true
      controls.remove()
      canvas.remove()
    }
  }
}
