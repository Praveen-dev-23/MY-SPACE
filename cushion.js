import * as T from 'three'
import { World, Body, Box, Vec3, Cylinder } from 'cannon-es'

export const cushionLabels = ['Cream cushion', 'Gold cushion']
export const isCushion = label => cushionLabels.includes(label)

export function createCushions(room) {
  const world = new World({ gravity: new Vec3(0, -12, 0), allowSleep: true })
  world.defaultContactMaterial.friction = .65
  world.defaultContactMaterial.restitution = .24
  const supports = []
  function solid(x, y, z, w, h, d, round = false, boundary = false) {
    const shape = round ? new Cylinder(w / 2, w / 2, h, 24) : new Box(new Vec3(w / 2, h / 2, d / 2))
    world.addBody(new Body({ shape, position: new Vec3(x, y, z) }))
    if (!boundary) supports.push({ x, z, w, d, round, top: y + h / 2 })
  }
  // Keep the cutaway sides playable without losing the cushion off the plinth.
  solid(0, -.19, 0, 7, .4, 7, false, true)
  for (const side of [-3.05, 3.33]) {
    solid(side, 3, 0, .42, 7, 7, false, true)
    solid(0, 3, side, 7, 7, .42, false, true)
  }
  // Lounge furniture, in the coordinates used by lounge.js.
  solid(.55, .5, -1.72, 3.53, .9, 1.68)
  solid(.55, 1.17, -2.26, 3.02, 1.43, .46)
  for (const x of [-1.09, 2.19]) solid(x, .89, -1.71, .42, 1.23, 1.77)
  solid(-2.21, .58, .22, 1.2, .94, 3.62)
  solid(-2.15, 1.22, .23, 1.13, .36, 1.59)
  solid(.53, .75, .66, 2.1, .14, 2.1, true)
  solid(.53, .36, .66, .68, .72, .68, true)
  solid(.43, 1.04, .8, .79, .44, .63)
  solid(1.21, .97, .63, .3, .3, .3, true)
  solid(2.62, 1.16, -1.98, .11, 2.32, .11)
  solid(2.62, 2.59, -1.98, .7, .45, .7, true)

  const half = new Vec3(.36, .37, .18)
  const pillows = new Map(cushionLabels.map(label => {
    const { pivot, parts, rest } = room.models.get(label)
    const initial = parts.children[0].quaternion.clone()
    const body = new Body({
      mass: .55, shape: new Box(half),
      linearDamping: .35, angularDamping: .65, sleepSpeedLimit: .14, sleepTimeLimit: .35
    })
    body.position.copy(rest)
    body.quaternion.copy(initial)
    world.addBody(body)
    body.sleep()
    return [label, { pivot, rest, body, initial, inverse: initial.clone().invert() }]
  }))
  let held = null, last = 0
  const samples = []
  const start = new T.Vector3()
  const goal = new T.Vector3()
  const view = new T.Vector3()
  const right = new T.Vector3()
  const up = new T.Vector3()
  const extent = new T.Vector3()
  const box = new T.Box3()
  const ray = new T.Ray()
  const contact = new T.Vector3()
  let downX, downY
  function sample(event) {
    samples.push({ x: event.clientX, y: event.clientY, time: event.timeStamp })
    while (samples.length > 1 && event.timeStamp - samples[0].time > 110) samples.shift()
  }
  function grab(label, event, camera) {
    held = pillows.get(label)
    const { pivot, body, initial } = held
    // The pointer controls this body while the other pillow continues to fall.
    world.removeBody(body)
    samples.length = 0
    sample(event)
    downX = event.clientX
    downY = event.clientY
    start.copy(pivot.position)
    goal.copy(start)
    right.setFromMatrixColumn(camera.matrixWorld, 0)
    up.setFromMatrixColumn(camera.matrixWorld, 1)
    view.setFromMatrixColumn(camera.matrixWorld, 2)
    // Clearance changes when the pillow is picked up after a tumble.
    const m = new T.Matrix4().makeRotationFromQuaternion(pivot.quaternion.clone().multiply(initial)).elements
    const radius = i => half.x * Math.abs(m[i]) + half.y * Math.abs(m[i+4]) + half.z * Math.abs(m[i+8])
    extent.set(radius(0), radius(1), radius(2))
    last = performance.now()
  }
  function carry(event, unit) {
    sample(event)
    // Translate the original grip in camera space. Moving along the viewing
    // ray changes depth without moving that grip on the orthographic screen.
    goal.copy(start)
      .addScaledVector(right, (event.clientX - downX) / unit)
      .addScaledVector(up, (downY - event.clientY) / unit)
    ray.origin.copy(goal).addScaledVector(view, 19)
    ray.direction.copy(view).negate()
    const floor = .04 + extent.y
    let distance = (ray.origin.y - floor) / view.y
    for (const item of supports) {
      box.min.set(item.x - item.w/2 - extent.x, -1, item.z - item.d/2 - extent.z)
      box.max.set(item.x + item.w/2 + extent.x, item.top + extent.y + .025, item.z + item.d/2 + extent.z)
      if (!ray.intersectBox(box, contact)) continue
      if (item.round) {
        // Clip the bounding box to the circular tabletop, avoiding its empty corners.
        const dx = ray.origin.x - item.x, dz = ray.origin.z - item.z
        const radius = item.w / 2 + Math.max(extent.x, extent.z)
        const a = view.x ** 2 + view.z ** 2
        const b = dx * view.x + dz * view.z
        const discriminant = b*b - a * (dx*dx + dz*dz - radius*radius)
        if (discriminant < 0) continue
        const root = Math.sqrt(discriminant)
        const top = (ray.origin.y - box.max.y) / view.y
        if (top > (b + root) / a) continue
        distance = Math.min(distance, Math.max(top, (b - root) / a))
      } else distance = Math.min(distance, ray.origin.distanceTo(contact))
    }
    for (const pillow of pillows.values()) {
      if (pillow === held) continue
      const { body } = pillow
      body.updateAABB()
      box.min.copy(body.aabb.lowerBound).sub(extent)
      box.max.copy(body.aabb.upperBound).add(extent)
      if (ray.intersectBox(box, contact)) distance = Math.min(distance, ray.origin.distanceTo(contact))
    }
    // Use the back walls as stops even when the pointer leaves the canvas.
    distance = Math.min(distance, (ray.origin.x + 2.84 - extent.x) / view.x,
      (ray.origin.z + 2.84 - extent.z) / view.z)
    ray.at(distance, goal)
    goal.x = T.MathUtils.clamp(goal.x, -2.84 + extent.x, 3.12 - extent.x)
    goal.z = T.MathUtils.clamp(goal.z, -2.84 + extent.z, 3.12 - extent.z)
    goal.y = T.MathUtils.clamp(goal.y, floor, 3.65)
  }
  function release(event, yaw, unit) {
    if (!held) return
    const { body, pivot } = held
    held = null
    world.addBody(body)
    if (!event && body.sleepState === Body.SLEEPING && samples.length === 1) return
    // Start the throw at the last rendered pose, even on a fast release.
    body.position.copy(pivot.position)
    body.aabbNeedsUpdate = true
    if (event) sample(event)
    const a = samples[0], b = samples.at(-1)
    const dt = Math.max(32, b.time - a.time) / 1000
    const across = (b.x - a.x) / (unit * dt)
    const depth = (b.y - a.y) / (unit * dt)
    const speed = event ? Math.hypot(across, depth) : 0
    const launch = Math.min(7, Math.max(0, speed - 1.5) * .72)
    const scale = launch / (speed || 1)
    body.velocity.set(
      (across * Math.cos(yaw) + depth * Math.sin(yaw)) * scale,
      launch * .63,
      (depth * Math.cos(yaw) - across * Math.sin(yaw)) * scale
    )
    body.angularVelocity.set(launch * .86, across * scale * .46, -depth * scale * .7)
    body.wakeUp()
    last = performance.now()
  }
  function step(now) {
    const dt = T.MathUtils.clamp((now - last) / 1000, 0, .1)
    last = now
    let moving = false
    if (held && held.pivot.position.distanceToSquared(goal) >= 1e-8) {
      held.pivot.position.lerp(goal, 1 - Math.exp(-55 * dt))
      moving = true
    }
    // Simulate both cushions together so a throw can nudge the other one.
    const awake = [...pillows.values()].some(p => p !== held && p.body.sleepState !== Body.SLEEPING)
    if (awake) {
      world.step(1 / 120, dt, 12)
      for (const pillow of pillows.values()) {
        if (pillow === held) continue
        const { pivot, body, inverse } = pillow
        pivot.position.copy(body.position)
        pivot.quaternion.copy(body.quaternion).multiply(inverse)
      }
    }
    if (moving || awake) room.sun.shadow.needsUpdate = true
    return moving || awake
  }
  function reset(label) {
    if (held) return
    const { pivot, rest, body, initial } = pillows.get(label)
    pivot.position.copy(rest)
    pivot.quaternion.identity()
    body.position.copy(rest)
    body.quaternion.copy(initial)
    body.aabbNeedsUpdate = true
    body.sleep()
    room.sun.shadow.needsUpdate = true
  }
  return { grab, carry, release, step, reset }
}
