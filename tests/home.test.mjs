import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { addItem, apartment, avatarDimensions, avatarFrame, avatarId, avatarScale, avatarTop, avatarWaistView, defaultAvatar,
  defaultRoom, editObject, insideRoom, inventoryCounts, legacyAvatarWaistY, patchObject, removeItem, returnAllFurnishings,
  roomPoint, shiftLayer } from '../src/home/model.ts'
import { categories, filterFurniture, findFurniture, furniture } from '../src/home/catalog.ts'
import { initialHistory, updateHistory } from '../src/home/history.ts'
import { readRoom, roomStorageKey, writeRoom } from '../src/home/progress.ts'
import { corners, flipAcrossSide, handlePoint, resizeFromCorner, rotate, scenePoint } from '../src/home/roomGeometry.ts'
import { defaultAppearance, readProgress, storageKey, writeProgress } from '../src/character/progress.ts'
import { CHARACTER_BASE_SCALE, characterGround } from '../src/character/model.ts'

function memoryStorage() {
  const entries = new Map()
  return { getItem: (key) => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value) }
}

test('furniture catalog uses unique IDs, working local art and valid placement settings', () => {
  assert.equal(new Set(furniture.map(({ id }) => id)).size, furniture.length)
  const categoryIds = new Set(categories.slice(1).map(([id]) => id))
  for (const item of furniture) {
    assert.ok(categoryIds.has(item.category))
    for (const file of [item.asset, item.thumbnail, item.unlitAsset].filter(Boolean)) {
      assert.ok(existsSync(new URL(`../assets/furniture/${file}`, import.meta.url)), file)
    }
    assert.ok(item.width > 0 && item.height > 0)
    assert.equal(item.quantity, 1, item.id)
    assert.ok(item.scale.min > 0 && item.scale.min <= item.scale.default && item.scale.default <= item.scale.max)
    assert.ok(insideRoom(item.spawn))
  }
  assert.equal(filterFurniture('textiles', '  КОВЕР ')[0].id, 'floral-rug')
  assert.equal(filterFurniture('furniture', 'ирис').length, 0)
  assert.ok(existsSync(new URL(apartment.background)))
})

test('Velvet Midnight keeps the garland setting after moving, flipping and saving', () => {
  const tree = addItem(defaultRoom, 'velvet-midnight-tree', 'tree')
  const unlit = editObject(tree, 'tree', { lightsOn: false })
  const moved = editObject(unlit, 'tree', { x: 1130, scale: 0.9, flipped: true })
  const storage = memoryStorage()
  writeRoom(storage, moved)
  assert.deepEqual(readRoom(storage), moved)
  assert.equal(readRoom(storage).objects[1].lightsOn, false)
  const relit = editObject(readRoom(storage), 'tree', { lightsOn: true })
  assert.equal(relit.objects[1].lightsOn, true)
  assert.equal(relit.objects[1].flipped, true)
  assert.equal(relit.objects[1].scale, 0.9)
})

test('a placed item cannot be added twice, but can be placed again after returning it', () => {
  const item = findFurniture('velvet-sofa')
  const room = addItem(defaultRoom, item.id, 'first')
  assert.deepEqual(room.objects[1], {
    kind: 'item', id: 'first', itemId: item.id, ...item.spawn,
    scale: item.scale.default, rotation: 0, flipped: false,
  })
  assert.equal(addItem(room, item.id, 'first'), room)
  assert.equal(addItem(room, 'shell-chair', 'first'), room)
  assert.equal(addItem(room, item.id, 'extra'), room)
  assert.equal(addItem(room, item.id, 'dragged', { x: 700, y: 450 }), room)
  assert.equal(inventoryCounts(room).get(item.id), 1)
  const restored = removeItem(room, 'first')
  assert.equal(inventoryCounts(restored).has(item.id), false)
  assert.notEqual(addItem(restored, item.id, 'extra'), restored)
  assert.equal(removeItem(restored, avatarId), restored)
})

test('returning all furnishings preserves the avatar, saves and can be undone in one step', () => {
  const storage = memoryStorage()
  const empty = editObject(defaultRoom, avatarId, { x: 1050, y: 623, scale: 0.87, visible: false })
  let room = empty
  for (const item of furniture) {
    if (item.category !== 'finishes') room = addItem(room, item.id, item.id)
  }
  room = editObject(room, 'shell-chair', { x: 752, rotation: 17, flipped: true })
  room = shiftLayer(room, avatarId, 'forward')
  const collect = { type: 'commit', update: returnAllFurnishings }
  const cleared = updateHistory(initialHistory(room), collect)
  assert.deepEqual(cleared.current, empty)
  assert.equal(inventoryCounts(cleared.current).size, 0)
  assert.equal(updateHistory(cleared, collect), cleared)
  writeRoom(storage, cleared.current)
  assert.deepEqual(readRoom(storage), empty)

  const undone = updateHistory(cleared, { type: 'undo' })
  assert.equal(undone.current, room)
  assert.equal(undone.past.length, 0)
  assert.equal(updateHistory(undone, { type: 'redo' }).current, cleared.current)
})

test('room coordinates survive responsive resizing and objects keep a recoverable center', () => {
  const small = roomPoint({ x: 220, y: 120 }, { left: 20, top: 20, width: 400, height: 200 })
  const large = roomPoint({ x: 510, y: 270 }, { left: 10, top: 20, width: 1000, height: 500 })
  assert.deepEqual(small, large)
  assert.equal(insideRoom(small), true)
  assert.equal(insideRoom({ x: -1, y: 20 }), false)
  const room = addItem(defaultRoom, 'rose-vase', 'vase', small)
  assert.deepEqual({ x: room.objects[1].x, y: room.objects[1].y }, small)
  const { objects } = editObject(room, 'vase', { x: -2500, y: 5000, scale: 18, rotation: -360, flipped: true })
  assert.deepEqual(objects[1], {
    ...room.objects[1], x: 12, y: apartment.height - 12, scale: 1.25, rotation: -180, flipped: true,
  })
  assert.equal(editObject(room, 'vase', { x: Infinity, y: NaN }), room)
})

test('avatar and furniture share the same layer order and avatar reset preserves visibility', () => {
  const first = addItem(defaultRoom, 'floral-rug', 'rug')
  let room = addItem(first, 'marble-table', 'table')
  const ids = (layout) => layout.objects.map(({ id }) => id)
  room = shiftLayer(room, avatarId, 'front')
  assert.deepEqual(ids(room), ['rug', 'table', avatarId])
  room = shiftLayer(room, avatarId, 'backward')
  assert.deepEqual(ids(room), ['rug', avatarId, 'table'])
  room = shiftLayer(room, 'rug', 'forward')
  assert.deepEqual(ids(room), [avatarId, 'rug', 'table'])
  assert.equal(shiftLayer(room, avatarId, 'back'), room)
  room = editObject(room, avatarId, { x: 1000, y: 690, scale: 1.23, visible: false })
  const reset = editObject(room, avatarId, { x: defaultAvatar.x, y: defaultAvatar.y, scale: defaultAvatar.scale })
  assert.deepEqual(reset.objects[0], { ...defaultAvatar, visible: false })
})

test('transient drag preview is independent and its committed movement is one history entry', () => {
  let history = initialHistory(defaultRoom)
  history = updateHistory(history, { type: 'commit', update: (room) => addItem(room, 'rose-vase', 'vase') })
  const inserted = history.current
  for (let index = 1; index < 60; index++) {
    patchObject(inserted.objects[1], { x: 600 + index, y: 555 })
  }
  assert.equal(history.past.length, 1)
  history = updateHistory(history, { type: 'commit', update: (room) => editObject(room, 'vase', { x: 660, y: 555 }) })
  const moved = history.current
  assert.equal(history.past.length, 2)
  history = updateHistory(history, { type: 'undo' })
  assert.equal(history.current, inserted)
  history = updateHistory(history, { type: 'redo' })
  assert.equal(history.current, moved)
  history = updateHistory(history, { type: 'undo' })
  history = updateHistory(history, { type: 'commit', update: (room) => removeItem(room, 'vase') })
  assert.equal(history.future.length, 0)
  assert.equal(history.current.objects.length, 1)
})

test('room autosave format round-trips separately from existing salon progress', () => {
  const storage = memoryStorage()
  const appearance = { ...defaultAppearance, freckles: 'defined', moles: 'one' }
  writeProgress(storage, appearance)
  const salonBytes = storage.getItem(storageKey)
  let room = addItem(defaultRoom, 'marble-table', 'table', { x: 819.1, y: 580.4 })
  room = editObject(room, 'table', { scale: 0.94, rotation: 35, flipped: true })
  room = editObject(room, avatarId, { x: 1190, scale: 0.68, visible: false })
  room = shiftLayer(room, avatarId, 'front')
  writeRoom(storage, room)
  const raw = JSON.parse(storage.getItem(roomStorageKey))
  assert.deepEqual(raw.layout.objects.map(({ layer }) => layer), [0, 1])
  assert.deepEqual(readRoom(storage), room)
  assert.equal(storage.getItem(storageKey), salonBytes)
  assert.deepEqual(readProgress(storage), appearance)

  const [item] = raw.layout.objects
  raw.layout.objects.push({ ...item, id: 'legacy-copy', x: 10000 })
  storage.setItem(roomStorageKey, JSON.stringify(raw))
  assert.deepEqual(readRoom(storage), room)

  raw.layout.objects = [
    item, { ...item, itemId: 'shell-chair' }, { ...item, id: 'retired', itemId: 'unlisted' },
    { ...item, id: 'chair', itemId: 'shell-chair', x: 10000 },
  ]
  storage.setItem(roomStorageKey, JSON.stringify(raw))
  const restored = readRoom(storage)
  assert.deepEqual(restored.objects.map(({ id }) => id), [avatarId, 'table', 'chair'])
  assert.equal(restored.objects[2].x, apartment.width - 12)
  storage.setItem(roomStorageKey, 'corrupted input')
  assert.deepEqual(readRoom(storage), defaultRoom)
  assert.deepEqual(readProgress(storage), appearance)
})

test('all four corners resize rotated furniture around the opposite visible corner', () => {
  const room = addItem(defaultRoom, 'rose-vase', 'vase')
  const item = patchObject(room.objects[1], { rotation: 37, flipped: true })
  const bounds = { left: -77, top: -99, right: 51, bottom: 97 }
  for (const [index, corner] of corners.entries()) {
    const anchor = handlePoint(bounds, corners[(index + 2) % 4])
    const moving = handlePoint(bounds, corner)
    const delta = rotate({ x: (moving.x - anchor.x) * 0.3, y: (moving.y - anchor.y) * 0.3 }, item.rotation)
    const resized = resizeFromCorner(item, bounds, corner, delta)
    assert.equal(resized.scale, 0.97, corner)
    const before = scenePoint(item, anchor)
    const after = scenePoint(resized, anchor)
    assert.ok(Math.hypot(before.x - after.x, before.y - after.y) < 0.08, corner)
    assert.equal(resized.flipped, true)
  }
  assert.equal(resizeFromCorner(item, bounds, 'se', { x: 4000, y: 4000 }).scale, 1.25)
  const edge = patchObject(item, { x: 12, rotation: 0 })
  assert.equal(resizeFromCorner(edge, bounds, 'nw', { x: -800, y: -800 }), edge)
  assert.equal(resizeFromCorner(item, bounds, 'se', { x: -4000, y: -4000 }).scale, 0.28)
})

test('both reflection handles retain the previous state within the crossing margin', () => {
  const room = addItem(defaultRoom, 'rose-vase', 'vase')
  const item = patchObject(room.objects[1], { rotation: 32, flipped: true })
  const bounds = { left: -77, top: -99, right: 51, bottom: 97 }
  const width = (bounds.right - bounds.left) * item.scale
  for (const [side, direction] of [['w', 1], ['e', -1]]) {
    const drag = (distance) => rotate({ x: distance * direction, y: 11 }, item.rotation)
    assert.equal(flipAcrossSide(item, bounds, side, drag(width + 2), 5, false), false)
    assert.equal(flipAcrossSide(item, bounds, side, drag(width + 6), 5, false), true)
    assert.equal(flipAcrossSide(item, bounds, side, drag(width - 2), 5, true), true)
    assert.equal(flipAcrossSide(item, bounds, side, drag(width - 6), 5, true), false)
  }
})

test('avatar corner resizing keeps the opposite corner fixed and respects avatar scale limits', () => {
  const { width, height } = avatarDimensions
  const bounds = { left: -width / 2, right: width / 2, top: avatarTop, bottom: avatarTop + height }
  const fixed = handlePoint(bounds, 'nw')
  const avatar = patchObject(defaultAvatar, { y: 300 })
  const start = scenePoint(avatar, fixed)
  for (const [factor, scale] of [[4, avatarScale.max], [-4, avatarScale.min]]) {
    const result = resizeFromCorner(avatar, bounds, 'se', { x: width * factor, y: height * factor })
    assert.equal(result.scale, scale)
    const end = scenePoint(result, fixed)
    assert.ok(Math.hypot(start.x - end.x, start.y - end.y) < 0.08)
  }
})

test('the visual scale keeps the room avatar grounded at saved positions and scales', () => {
  const originalWidth = 268
  const groundFraction = (characterGround.y - avatarFrame.y) / avatarFrame.height
  const originalHeight = originalWidth * avatarFrame.height / avatarFrame.width
  assert.equal(avatarDimensions.width / originalWidth, CHARACTER_BASE_SCALE)
  for (const avatar of [defaultAvatar, patchObject(defaultAvatar, { y: 712, scale: 1.37 })]) {
    const originalGroundY = avatar.y + (groundFraction - 0.5) * originalHeight * avatar.scale
    const groundY = scenePoint(avatar, { x: 0, y: avatarTop + groundFraction * avatarDimensions.height }).y
    assert.ok(Math.abs(groundY - originalGroundY) < 1e-8)
  }
})

test('the waist-up avatar framing crops at the room edge and survives saving and zooming out', () => {
  const room = editObject(defaultRoom, avatarId, avatarWaistView)
  const avatar = room.objects[0]
  assert.ok(avatar.y > apartment.height)
  assert.ok(Math.abs(avatar.y + avatarTop * avatar.scale - 36) < 0.1)
  const storage = memoryStorage()
  writeRoom(storage, room)
  assert.deepEqual(readRoom(storage), room)
  const zoomedOut = editObject(room, avatarId, { scale: 1 }).objects[0]
  assert.ok(zoomedOut.y < apartment.height)
  writeRoom(storage, { objects: [{ ...avatar, y: legacyAvatarWaistY }] })
  assert.deepEqual(readRoom(storage), room)
})
