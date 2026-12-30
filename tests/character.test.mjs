import assert from 'node:assert/strict'
import test from 'node:test'
import { characterLayers } from '../src/character/catalog.ts'
import { bodyMaster, classicLegacyHair } from '../src/character/figures.ts'
import { canvas, orderLayers, rasterLayer } from '../src/character/model.ts'
import { defaultAppearance, readProgress, selectChoice, storageKey, writeProgress } from '../src/character/progress.ts'
import { bodyLandmarks } from '../src/character/registration.ts'
import { exportLayout } from '../src/lab/layout.ts'

test('default appearance paints the front lock over independently rendered wardrobe items', () => {
  assert.deepEqual(characterLayers(defaultAppearance), [bodyMaster, classicLegacyHair])
  assert.equal(classicLegacyHair.art, bodyMaster.art)
  assert.ok(classicLegacyHair.clip)
  assert.ok(bodyMaster.clip.endsWith(classicLegacyHair.clip))
  const dressed = orderLayers(characterLayers(defaultAppearance, ['pendant', 'boots', 'jacket', 'aqua', 'bag-bordeaux']))
  assert.deepEqual(dressed.map(({ slot }) => slot), [
    'behind-body', 'body', 'shoes', 'top', 'outerwear', 'jewelry', 'bag', 'hair-front',
  ])
  assert.equal(dressed.at(-1), classicLegacyHair)
})

test('split hair, body, makeup, underwear, clothing and accessories share a stack', () => {
  const stack = [
    'hair-back', 'behind-body', 'body', 'head', 'face', 'makeup', 'shoes', 'base-clothing',
    'bottom', 'top', 'dress', 'clothing', 'outerwear', 'jewelry', 'bag', 'accessories', 'hair-front', 'above-hair',
  ].map((slot) => rasterLayer(slot, slot, slot, '', slot + '.png', canvas))
  assert.deepEqual(orderLayers(stack.toReversed()), stack)
})

test('freckles and moles update independently and preserve the master', () => {
  const withFreckles = selectChoice(defaultAppearance, 'freckles', 'light')
  const customized = selectChoice(withFreckles, 'moles', 'one')
  const withoutFreckles = selectChoice(customized, 'freckles', 'none')
  assert.deepEqual(characterLayers(customized).map(({ id }) => id),
    ['body-master', 'freckles-light', 'moles-one', 'hair-original-front'])
  assert.deepEqual(characterLayers(withoutFreckles).map(({ id }) => id), ['body-master', 'moles-one', 'hair-original-front'])
  assert.equal(characterLayers(customized)[0], bodyMaster)
  assert.equal(selectChoice(customized, 'skin', 'pending-1'), customized)
})

test('storage restores available choices and tolerates malformed, stale, and blocked reads', () => {
  const storage = new Map()
  const memory = { setItem: (key, value) => storage.set(key, value), getItem: (key) => storage.get(key) }
  const appearance = selectChoice(defaultAppearance, 'moles', 'two')
  writeProgress(memory, appearance)
  assert.deepEqual(readProgress(memory), appearance)

  memory.setItem(storageKey, JSON.stringify({ version: 1, appearance: { figure: 'retired', moles: 'one', iris: 'pending-1' } }))
  assert.deepEqual(readProgress(memory), { ...defaultAppearance, moles: 'one' })
  memory.setItem(storageKey, '{"version":99}')
  assert.deepEqual(readProgress(memory), defaultAppearance)
  memory.setItem(storageKey, 'corrupted input')
  assert.deepEqual(readProgress(memory), defaultAppearance)
  assert.deepEqual(readProgress({ getItem() { throw new Error('blocked') } }), defaultAppearance)
})

test('render order respects slots, overrides, and visibility without changing input', () => {
  const accessory = rasterLayer('test-accessory', 'Accessory', 'accessories', '', 'accessory.png', canvas)
  const behind = { ...accessory, id: 'behind', order: 0 }
  const hidden = { ...accessory, id: 'hidden', visible: false }
  const transparent = { ...accessory, id: 'transparent', opacity: 0 }
  const stack = [accessory, bodyMaster, hidden, behind, transparent]
  assert.deepEqual(orderLayers(stack), [behind, bodyMaster, accessory])
  assert.deepEqual(stack.map(({ id }) => id), ['test-accessory', 'body-master', 'hidden', 'behind', 'transparent'])
})

test('registration export keeps coordinates and filenames without embedding image data', () => {
  const overlay = rasterLayer('test', 'Overlay', 'accessories', 'data:image/png;base64,abc', 'overlay.png',
    { x: -12, y: 180, width: 80, height: 90 })
  const layout = exportLayout('classic', bodyLandmarks, [{
    ...overlay, scale: 0.75, opacity: 0.5, visible: false, order: 143, tint: '#dcb7a3',
    mask: { src: 'data:image/png;base64,def', file: 'mask.png', x: 1, y: 2, width: 80, height: 90 },
  }])
  assert.deepEqual(layout.layers[0], {
    id: 'test', name: 'Overlay', slot: 'accessories', order: 143, x: -12, y: 180, width: 80, height: 90,
    scale: 0.75, opacity: 0.5, visible: false, source: { file: 'overlay.png' }, tint: '#dcb7a3',
    mask: { file: 'mask.png', x: 1, y: 2, width: 80, height: 90 },
  })
  assert.equal(layout.canvas.origin, 'top-left')
  assert.equal(layout.landmarks.length, 18)
  assert.equal(layout.portraitReference.landmarks.length, 12)
})
