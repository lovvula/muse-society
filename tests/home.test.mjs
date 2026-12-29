import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { addItem, apartment, avatarId, defaultAvatar, defaultRoom, editObject, insideRoom,
  inventoryCounts, patchObject, removeItem, roomPoint, shiftLayer } from '../src/home/model.ts'
import { categories, filterFurniture, findFurniture, furniture } from '../src/home/catalog.ts'
import { initialHistory, updateHistory } from '../src/home/history.ts'
import { readRoom, roomStorageKey, writeRoom } from '../src/home/progress.ts'
import { defaultAppearance, readProgress, storageKey, writeProgress } from '../src/character/progress.ts'

function memoryStorage() {
  const entries = new Map()
  return { getItem: (key) => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value) }
}

test('furniture catalog uses unique IDs, working local art and valid placement settings', () => {
  assert.equal(new Set(furniture.map(({ id }) => id)).size, furniture.length)
  const categoryIds = new Set(categories.slice(1).map(([id]) => id))
  for (const item of furniture) {
    assert.ok(categoryIds.has(item.category))
    for (const file of [item.asset, item.thumbnail]) {
      assert.ok(existsSync(new URL(`../assets/furniture/${file}`, import.meta.url)), file)
    }
    assert.ok(item.width > 0 && item.height > 0 && item.quantity >= 1 && Number.isInteger(item.quantity))
    assert.ok(item.scale.min > 0 && item.scale.min <= item.scale.default && item.scale.default <= item.scale.max)
    assert.ok(insideRoom(item.spawn))
  }
  assert.equal(filterFurniture('textiles', '  КОВЕР ')[0].id, 'floral-rug')
  assert.equal(filterFurniture('furniture', 'ирис').length, 0)
  assert.ok(existsSync(new URL(apartment.background)))
})

test('each furniture instance has its own ID and cannot exceed its inventory', () => {
  const item = findFurniture('velvet-sofa')
  const room = addItem(defaultRoom, item.id, 'first')
  assert.deepEqual(room.objects[1], {
    kind: 'item', id: 'first', itemId: item.id, ...item.spawn,
    scale: item.scale.default, rotation: 0, flipped: false,
  })
  assert.equal(addItem(room, item.id, 'first'), room)
  let filled = room
  for (let index = 1; index < item.quantity; index++) filled = addItem(filled, item.id, `id-${index}`)
  assert.equal(addItem(filled, item.id, 'extra'), filled)
  assert.equal(inventoryCounts(filled).get(item.id), item.quantity)
  const restored = removeItem(filled, 'first')
  assert.equal(inventoryCounts(restored).get(item.id), item.quantity - 1)
  assert.notEqual(addItem(restored, item.id, 'extra'), restored)
  assert.equal(removeItem(restored, avatarId), restored)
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
  raw.layout.objects = [item, item, { ...item, id: 'retired', itemId: 'unlisted' }, ...Array.from(
    { length: 10 }, (_, index) => ({ ...item, id: `legacy-${index}`, x: 10000 }),
  )]
  storage.setItem(roomStorageKey, JSON.stringify(raw))
  const restored = readRoom(storage)
  assert.equal(restored.objects[0].id, avatarId)
  assert.equal(inventoryCounts(restored).get('marble-table'), findFurniture('marble-table').quantity)
  assert.ok(restored.objects.slice(2).every(({ x }) => x === apartment.width - 12))
  storage.setItem(roomStorageKey, 'corrupted input')
  assert.deepEqual(readRoom(storage), defaultRoom)
  assert.deepEqual(readProgress(storage), appearance)
})
