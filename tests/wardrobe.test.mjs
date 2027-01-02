import assert from 'node:assert/strict'
import { access } from 'node:fs/promises'
import test from 'node:test'
import { categories, categoryLabels, garmentCategory, filterGarments, jewelryCategories, garments, ownedItems, wardrobeInventory } from '../src/wardrobe/catalog.ts'
import { outfitFootPose, outfitLayers } from '../src/wardrobe/artwork.ts'
import { characterLayers } from '../src/character/catalog.ts'
import { canvas, orderLayers } from '../src/character/model.ts'
import {
  addLook, applyLook, clothingOutfit, changeOutfit, initialWardrobe, readWardrobe, storageKey, toggleItem, writeWardrobe,
} from '../src/wardrobe/model.ts'
import { defaultAppearance, readProgress, writeProgress } from '../src/character/progress.ts'
import { defaultRoom } from '../src/home/model.ts'
import { readRoom, writeRoom } from '../src/home/progress.ts'

test('owned samples retain their slots and all registered wardrobe files exist', async () => {
  assert.equal(new Set(garments.map(item => item.id)).size, garments.length)
  assert.deepEqual(new Set(ownedItems.filter(item => item.category !== 'jewelry').map(garmentCategory)), new Set(categories.filter(id => id !== 'accessories')))
  for (const item of garments) {
    assert.ok(item.layers.length)
    for (const file of [item.thumbnail, ...item.layers.map(layer => layer.file)]) {
      await access(new URL('../assets/wardrobe/' + file, import.meta.url))
    }
  }
  assert.equal(garments.find(item => item.id === 'bag-bordeaux').layers.length, 2)
})

test('dress and separates replace each other, keeping compatible items', () => {
  const outfit = ['midnight', 'pleats', 'pendant', 'boots', 'jacket']
  const dress = toggleItem(outfit, 'gala')
  assert.deepEqual(dress, ['pendant', 'boots', 'jacket', 'gala'])
  assert.deepEqual(toggleItem(dress, 'noir'), ['pendant', 'boots', 'jacket', 'noir'])
  assert.deepEqual(toggleItem(dress, 'tailored'), ['pendant', 'boots', 'jacket', 'tailored'])
  assert.deepEqual(toggleItem(dress, 'aqua'), ['pendant', 'boots', 'jacket', 'aqua'])
  assert.deepEqual(toggleItem(dress, 'gala'), ['pendant', 'boots', 'jacket'])
})

test('item restrictions work in both directions and unknown IDs cannot be worn', () => {
  assert.deepEqual(toggleItem(['rose'], 'jacket'), ['jacket'])
  assert.deepEqual(toggleItem(['jacket'], 'rose'), ['rose'])
  assert.deepEqual(toggleItem(['rose'], 'unknown'), ['rose'])
})

test('shoes survive in the current outfit and saved looks and can be removed independently', () => {
  const data = new Map()
  const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) }
  const outfit = toggleItem(['aqua'], 'boots')
  const look = { id: 'boots-look', name: 'Лагуна', outfit }
  writeWardrobe(storage, { current: outfit, previous: null, looks: [look] })
  const restored = readWardrobe(storage)
  assert.deepEqual(restored.current, ['aqua', 'boots'])
  assert.deepEqual(restored.looks, [look])
  const barefoot = toggleItem(restored.current, 'boots')
  assert.deepEqual(barefoot, ['aqua'])
  assert.equal(characterLayers(defaultAppearance, barefoot).some(layer => layer.slot === 'shoes'), false)
})

test('Golden Heels are granted to the designated player in every build and restore the heel pose from a saved look', async () => {
  const inventory = wardrobeInventory('i.m.ulyana')
  const item = inventory.get('golden-heels')
  assert.equal(item?.collection, 'Velvet Midnight')
  assert.equal(item?.limited, true)
  assert.equal(item?.sole, 'high-heel')
  assert.equal(item.price, undefined)
  assert.equal(wardrobeInventory('another-player').has(item.id), false)
  assert.deepEqual(toggleItem([], item.id), [])

  const denim = ['everyday-tee', 'classic-denim', 'daily-sneakers', 'bag-bordeaux']
  const dressed = toggleItem(denim, item.id, inventory)
  assert.deepEqual(dressed, ['everyday-tee', 'classic-denim', 'bag-bordeaux', item.id])
  const withDress = toggleItem(dressed, 'soft-dress', inventory)
  const look = { id: 'velvet', name: 'Velvet Midnight', outfit: withDress }
  const data = new Map()
  const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) }
  writeWardrobe(storage, { current: withDress, previous: dressed, looks: [look] })
  const restored = readWardrobe(storage, inventory)
  assert.deepEqual(restored, { current: ['bag-bordeaux', item.id, 'soft-dress'], previous: dressed, looks: [look] })
  assert.equal(outfitFootPose(restored.looks[0].outfit), 'heels')
  assert.equal(readWardrobe(storage).current.includes(item.id), false)

  const ordered = orderLayers(characterLayers(defaultAppearance, restored.current))
  const pose = ordered.find(layer => layer.slot === 'body')
  assert.equal(pose.id, 'body-master-heels')
  await access(new URL('../' + pose.art.file, import.meta.url))
  assert.deepEqual(ordered.map(({ slot }) => slot), ['behind-body', 'behind-body', 'body', 'shoes', 'dress', 'bag', 'hair-front'])
  const pair = ordered.filter(layer => layer.id.startsWith('wear-golden-heels-'))
  assert.deepEqual(pair.map(layer => layer.art.file), [
    'assets/wardrobe/classic/shoes/golden-heels-back.png',
    'assets/wardrobe/classic/shoes/golden-heels-front.png',
  ])
  assert.equal(pair[0].slot, 'behind-body')
  assert.equal(pair[1].slot, 'shoes')
  for (const { x, y, width, height, scale } of [...pair, pose]) {
    assert.deepEqual({ x, y, width, height }, canvas)
    assert.equal(scale, 1)
  }
  for (const id of [item.id, 'daily-sneakers', 'classic-heels', 'boots']) {
    const changed = toggleItem(restored.current, id, inventory)
    assert.equal(outfitFootPose(changed), 'flat')
    const changedLayers = characterLayers(defaultAppearance, changed)
    assert.equal(changedLayers.find(layer => layer.slot === 'body').id, 'body-master')
    assert.equal(changedLayers.some(layer => layer.id.startsWith('wear-golden-heels-')), false)
  }
})

test('reset and reapply preserve the previous outfit and the saved look', () => {
  const look = { id: 'my-look', name: 'Вечер', outfit: ['gala', 'pendant'] }
  const dressed = changeOutfit({ ...initialWardrobe, looks: [look] }, look.outfit)
  const reset = changeOutfit(dressed, [])
  assert.deepEqual(reset.previous, look.outfit)
  assert.deepEqual(changeOutfit(reset, reset.previous), dressed)
  assert.equal(changeOutfit(dressed, ['pendant', 'gala']), dressed)
})

test('wardrobe round-trip and look deletion are independent of room and salon saves', () => {
  const records = new Map()
  const storage = { getItem: key => records.get(key), setItem: (key, value) => records.set(key, value) }
  const appearance = { ...defaultAppearance, freckles: 'defined' }
  writeProgress(storage, appearance)
  writeRoom(storage, defaultRoom)
  const look = { id: 'a', name: 'Шёлк', outfit: ['rose', 'pleats'] }
  const state = { current: ['gala'], previous: [], looks: [look] }
  writeWardrobe(storage, state)
  assert.deepEqual(readWardrobe(storage), state)
  writeWardrobe(storage, { ...state, looks: [] })
  assert.deepEqual(readWardrobe(storage), { ...state, looks: [] })
  assert.deepEqual(readRoom(storage), defaultRoom)
  assert.deepEqual(readProgress(storage), appearance)
})

test('invalid, obsolete, duplicated and conflicting saved entries are handled safely', () => {
  const wardrobe = {
    current: ['rose', 'pleats', 'gala', 'gala', 'retired', null],
    looks: [null, { id: 'a', name: 'Вечер', outfit: ['removed', 'boots'] },
      { id: 'a', name: 'Повтор', outfit: [] }, { id: 'b', name: ' ', outfit: [] }],
  }
  assert.deepEqual(readWardrobe({ getItem: key => key === storageKey && JSON.stringify({ version: 1, wardrobe }) }), {
    current: ['gala'], previous: null, looks: [{ id: 'a', name: 'Вечер', outfit: ['boots'] }],
  })
  assert.deepEqual(readWardrobe({ getItem: () => 'bad data' }), initialWardrobe)
  assert.deepEqual(readWardrobe({ getItem() { throw new Error('blocked') } }), initialWardrobe)
})

test('salon owns accessories and a saved salon choice overrides the legacy outfit', () => {
  const outfit = ['gala', 'bow', 'pendant']
  const old = { current: outfit, previous: ['bow'], looks: [{ id: 'a', name: 'Вечер', outfit }] }
  const records = new Map([[storageKey, JSON.stringify({ version: 1, wardrobe: old })]])
  const storage = { getItem: key => records.get(key), setItem: (key, value) => records.set(key, value) }
  const migrated = readWardrobe(storage)
  assert.deepEqual(migrated.current, ['gala', 'pendant'])
  assert.deepEqual(migrated.previous, [])
  assert.deepEqual(migrated.looks[0].outfit, migrated.current)
  assert.deepEqual(outfitLayers(outfit).map(layer => layer.slot), ['dress', 'jewelry'])
  writeWardrobe(storage, migrated)
  const legacy = readWardrobe(storage).legacyAccessory
  const salon = readProgress(storage, legacy)
  assert.deepEqual(orderLayers(characterLayers(salon, migrated.current)).map(layer => layer.slot),
    ['body', 'dress', 'jewelry', 'hair-front', 'above-hair'])
  writeProgress(storage, defaultAppearance)
  assert.equal(readProgress(storage, legacy).accessories, 'none')
})


test('wardrobe filters separate skirts without changing persisted bottom slots', () => {
  assert.deepEqual(categories.map(id => categoryLabels[id]), ['Футболки и топы', 'Брюки и джинсы', 'Юбки', 'Платья', 'Верхняя одежда', 'Обувь', 'Сумки', 'Аксессуары'])
  const items = wardrobeInventory('i.m.ulyana')
  assert.equal(garmentCategory(items.get('classic-denim')), 'bottom')
  assert.equal(garmentCategory(items.get('pleats')), 'skirt')
  assert.equal(items.get('pleats').slot, 'bottom')
  assert.ok(!categories.includes('jewelry'))
  assert.equal(jewelryCategories.length, 5)
})

test('saving current clothes does not add a look; adding and applying looks preserves salon jewelry', () => {
  const inventory = wardrobeInventory('i.m.ulyana')
  const memory = new Map()
  const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) }
  const state = { ...initialWardrobe, current: ['everyday-tee', 'classic-denim', 'pendant'], looks: [{ id: 'legacy', name: 'Старый', outfit: ['gala', 'pendant'] }] }
  writeWardrobe(storage, state)
  let loaded = readWardrobe(storage, inventory)
  assert.deepEqual(loaded.current, state.current)
  assert.equal(loaded.looks.length, 1)
  const withLook = addLook(loaded, ' Новый ', 'new', inventory)
  assert.deepEqual(withLook.current, state.current)
  assert.equal(withLook.looks.length, 2)
  assert.deepEqual(withLook.looks[0], { id: 'new', name: 'Новый', outfit: ['everyday-tee', 'classic-denim'] })
  assert.equal(addLook(withLook, '  ', 'empty', inventory), withLook)
  writeWardrobe(storage, withLook)
  loaded = readWardrobe(storage, inventory)
  assert.deepEqual(applyLook(['gala', 'pendant'], loaded.looks[0].outfit, inventory), ['pendant', 'everyday-tee', 'classic-denim'])
  assert.deepEqual(applyLook([], loaded.looks[1].outfit, inventory), ['gala', 'pendant'])
  assert.deepEqual(clothingOutfit(loaded.current, inventory), ['everyday-tee', 'classic-denim'])
})

test('future jewelry subcategories and accessories can coexist without merging graphic layers', () => {
  const necklace = garments.find(item => item.id === 'pendant')
  const entries = [necklace, { ...necklace, id: 'earrings-test', jewelryKind: 'earrings' }, { ...necklace, id: 'earrings-new', jewelryKind: 'earrings' },
    { ...necklace, id: 'glasses-test', slot: 'accessories', category: 'accessories', accessoryKind: 'glasses' },
    { ...necklace, id: 'scarf-test', slot: 'accessories', category: 'accessories', accessoryKind: 'scarves' }]
  const inventory = new Map(entries.map(item => [item.id, item]))
  let outfit = []
  for (const id of ['pendant', 'earrings-test', 'glasses-test', 'scarf-test', 'earrings-new']) outfit = toggleItem(outfit, id, inventory)
  assert.deepEqual(outfit, ['pendant', 'glasses-test', 'scarf-test', 'earrings-new'])
  const memory = new Map()
  const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) }
  writeWardrobe(storage, { ...initialWardrobe, current: outfit })
  assert.deepEqual(readWardrobe(storage, inventory).current, outfit)
})


test('clothing search uses owned inventory, names and the same normalization as furniture', () => {
  const inventory = wardrobeInventory('i.m.ulyana')
  assert.deepEqual(filterGarments(inventory, 'top', '  ШЕЛК  ').map(item => item.id), ['rose'])
  assert.deepEqual(filterGarments(inventory, 'skirt', 'ПЛИССЕ').map(item => item.id), ['pleats'])
  assert.equal(filterGarments(inventory, 'bottom', 'ПЛИССЕ').length, 0)
  assert.equal(filterGarments(wardrobeInventory('another-player'), 'shoes', 'Golden').length, 0)
  assert.equal(filterGarments(inventory, 'shoes', 'Golden')[0].id, 'golden-heels')
  assert.equal(filterGarments(inventory, 'accessories', '').length, 0)
  assert.equal(filterGarments(inventory, 'top', 'несуществующая вещь').length, 0)
})
