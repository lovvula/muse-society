# Бархатная полночь

Предмет `velvet-midnight-dress` доступен в «Мой дом → Гардероб → Платья». Коллекция — Velvet Midnight. Платье выдано игроку; покупка и сервер разработки для доступа не требуются. Оно использует существующие правила замены верха и низа, снятия, сохранения и восстановления образов.

## Ассеты

- `assets/source/wardrobe/velvet-midnight-dress-original.png` — неизменённое изображение пользователя, 1024 × 1536, с альфа-каналом.
- `assets/wardrobe/classic/dress/velvet-midnight-dress-front-v2.png` — подключённый изолированный слой платья, PNG RGBA 1024 × 1536. Размещается в исходной рамке X = 256, Y = 195, ширина 512, высота 768.
- `assets/wardrobe/thumbnails/velvet-midnight-dress-thumb-v2.png` — миниатюра новой версии, 256 × 256.
- `assets/source/wardrobe/classic-shoulder-reference.png` — участок мастер-фигуры X = 580, Y = 258, ширина 42, высота 106 для локальной ретуши бретели базового комплекта.
- `assets/wardrobe/classic/dress/velvet-midnight-dress-shoulder.png` — локальная ретушь правой бретели под платьем. Входит в предмет и снимается вместе с ним. Подготовлена для текущего исходного оттенка кожи `classic`; при добавлении других оттенков потребуется обновление этой детали.

Порядок слоёв: фигура, локальная ретушь плеча, платье, передний локон. Оригинальная мастер-фигура не менялась. Обувь и её поза выбираются отдельно.

## Подготовка графики

Бархат перерисован встроенным ImageGen по исходному платью. Альфа-канал органзы настроен по светотени складок, а контур лифа и юбки локально подогнан по мастер-фигуре. Масштаб, рамка размещения, бант, асимметричный подол и золотые украшения сохранены.

Финальный запрос к ImageGen для платья

> Precisely edit input 1, the existing Velvet Midnight dress sprite. Input 2 is the Muse Society character master, for scale, pose and shoulder/waist/hips alignment only. Output only the isolated garment, with exactly the same portrait canvas, pixel placement and garment geometry as input 1. Treat the entire silhouette, asymmetric neckline and miniskirt hem, shoulder bow and ribbon tip positions as locked. Preserve original drape directions and the placement and designs of the fine gold chains, stars and red pendants. Repaint the garment surfaces as premium semi-realistic, hand-painted 2D fashion-game art, in deep wine, burgundy and subdued ruby. Render velvet with broad, soft directional shadows, simplified flowing folds and smooth velvety highlights, no photographic grain, plastic shine or hard ink outlines. Repaint the long left shoulder ribbons and the right skirt drape as airy wine-dyed organza with clean fine edges, gradual flowing folds, natural tapers and transparent highlights. Use true spatially varying PNG alpha in the organza: single layer 20–40%, folds 40–65%, overlaps 65–85%, opaque velvet. Keep background fully transparent and all visible colors within dress boundaries. No avatar, hair, skin, external shadow, matte, text, or added ornament. The exact existing silhouette and placement take precedence over stylistic variation.

Финальный запрос к imagegen для локальной ретуши:

> Use case: precise-object-edit. Edit this narrow crop of a stylized adult fashion doll's shoulder. REMOVE ONLY the narrow white vertical camisole strap and replace that white strap with naturally matching peach skin, seamlessly interpolated from the skin immediately to either side. Preserve EVERYTHING else exactly: the light blonde hair across the very top, warm peach shoulder gradient, the shoulder silhouette on the right, and the small white camisole fabric visible at the bottom right. The white camisole strap runs near the left-middle of the image from just below the top hair diagonally toward lower left. Remove that entire white strap only. NO new dress, NO body composition, NO background change, NO rectangle of a different skin color, NO visible seams, NO extra objects or text. Keep the EXACT original crop/framing and narrow portrait aspect ratio 42:106 with no added margins. Output a high fidelity retouched shoulder crop, which will be placed exactly back over the source region of the existing doll in a game; pixel geometry of the surrounding features must match the input.
