'use strict';
/* ЯДРО */
// ---------------------------------------------------------------------------
// Word Cube — ядро. Без DOM и three.js: тот же блок исполняют sim.mjs и test.mjs (core-load.mjs).
// ФИГУРЫ и ПРАВИЛА — общие с соседней игрой, их вписывает cube-levels/inject.mjs (править в cube-levels).
// УРОВНИ — линейка этой игры, СОДЕРЖИМОЕ — словарь и выбор категорий (pickContent).
// ---------------------------------------------------------------------------
/* ФИГУРЫ */
// Фигуры. Два формата:
//  массив слоёв — снизу вверх; в слое строки сзади вперёд (z), символы слева направо (x);
//  { front, depth } — силуэт анфас (строки сверху вниз), выдавленный на depth кубиков в глубину.
// '#' — кубик со словом/категорией, 'X' — деревянный ящик (деталь фигуры: глаз, окно, горшок), '.' — пусто.
// Пухлые фигуры линейки v3 (PRT-26): puffLayers(силуэт, d) — силуэт анфас выдавлен на d слоёв, передний и задний слои (при d ≥ 3)
// без края силуэта — фигура «надута», внутри — ядро, которого не видно, пока не снят слой. 'o' — ящик только в переднем слое
// (глаз, нос), 'X' — ящик во всех слоях, где он есть. Возвращает обычный формат слоёв (снизу вверх, строки сзади вперёд).
function puffLayers(rows, d){
  const H = rows.length, W = Math.max(...rows.map(r => r.length)), at = (x, y) => (rows[y] || '')[x] || '.';
  const inner = (x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => at(x + dx, y + dy) !== '.');
  const layers = [];
  for (let y = 0; y < H; y++){
    const r = H - 1 - y, layer = [];
    for (let z = 0; z < d; z++){
      const outer = d >= 3 && (z === 0 || z === d - 1);
      let row = '';
      for (let x = 0; x < W; x++){
        const c = at(x, r);
        if (c === '.' || (outer && !inner(x, r))) row += '.';
        else if (c === 'o') row += z === d - 1 ? 'X' : '#';
        else row += c;
      }
      layer.push(row);
    }
    layers.push(layer);
  }
  return layers;
}
const SHAPES = {
  duo:      [['##','##'], ['##','##']],
  slab:     [['###','###'], ['###','###']],
  stairs:   [['###','###','###'], ['###','###','...'], ['###','...','...']],
  cube3:    [['###','###','###'], ['###','###','###'], ['###','###','###']],
  bigcube:  [['####','####','####','####'], ['####','#XX#','#XX#','####'], ['####','####','####','####']],
  dog:      [['X..X.','X..X.'], ['#..#.','#..#.'], ['####.','####.'], ['#####','#####'], ['#..##','...##'], ['...X.','....X']],
  heart:     [['...#...','.......'], ['..###..','...#...'], ['.#####.','.X###X.'], ['#######','X#####X'], ['#######','X##X##X'], ['.##.##.','.X...X.']],
  house:     { depth: 1, front: ['...#..X.', '..###.X.', '.#####X.', '#######.', '.#X#X#..', '.#####..', '.##X##..'] },
  fish:      { depth: 1, front: ['..###....', '.#####..#', '#X#####.#', '#########', '.#####..#', '..###...#'] },
  anchor:   { depth: 1, front: ['..###..', '..#.#..', '..###..', '...#...', '.#####.', '...#...', '...#...', '#..#..#', '##.#.##', '.#####.'] },
  cat:      { depth: 1, front: ['#...#..', '##.##..', '#####..', '#X#X#..', '#####.#', '.###..#', '.####.#', '.######'] },
  rocket:   { depth: 2, front: ['..#..', '.###.', '.###.', '.#X#.', '.###.', '#####', '#.#.#', '..X..'] },
  mushroom:  { depth: 2, front: ['..####..', '.##X###.', '####X###', '...##...', '...##...', '...XX...'] },
  pine:     { depth: 2, front: ['...#...', '..###..', '...#...', '..###..', '.#####.', '#######', '...X...', '..XXX..'] },
  flower:    { depth: 1, front: ['.##.##.', '#######', '.##X##.', '#######', '.#####.', '...#...', '.#.#...', '.###.#.', '...###.', '...#...', '..XXX..', '..XXX..'] },
  castle:   { depth: 1, front: ['#.#...#.#', '###...###', '###.#.###', '#########', '#X##X##X#', '####X####'] },
  duck:     { depth: 1, front: ['....###..', '...##X#XX', '....###..', '#...##...', '##.#####.', '#########', '.#######.', '..#####..'] },
  mug:       [['.......','.###...'], ['#####..','#####XX'], ['#####..','#####.X'], ['#####..','#####XX'], ['#####..','#####..']],
  star:     { depth: 2, front: ['...#...', '..###..', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'] },
  snowman:   { depth: 1, front: ['..XXX..', '.XXXXX.', '..###..', '..#X#..', '..###..', '.#####.', '#######', '.#####.', '.#####.'] },
  // --- библиотека v3 (задача 6 плана 200 уровней). Силуэт крупно, ящики — детали (глаза, окна, ручки, колёса). ---
  // животные
  owl:       { depth: 1, front: ['#.....#', '##...##', '#######', '#X###X#', '###X###', '.#####.', '.#####.', '..X.X..'] },
  turtle:    { depth: 1, front: ['...###...', '....#....', '##.###.##', '.##X#X##.', '.#X###X#.', '.##X#X##.', '##.###.##', '....#....'] },
  whale:     { depth: 1, front: ['.#.#.....#.#', '.###.....###', '..#.......#.', '.########.#.', '###########.', '#X#######...', '.######.....'] },
  snail:     { depth: 1, front: ['.###.....#.#', '#XXX#....#.#', '#X#X#....###', '#X###...###.', '############'] },
  butterfly: { depth: 1, front: ['.##...##.', '####X####', '####X####', '.###X###.', '...#X#...', '.###X###.', '.##.X.##.'] },
  bunny:     { depth: 1, front: ['.#.#.', '.#.#.', '#####', '#X#X#', '##X##', '.###.'] },
  elephant:  { depth: 1, front: ['.####....', '##XX#####', '##XX#####', '#.#######', '#..######', '#..##.##.', '##.##.##.'] },
  giraffe:   { depth: 1, front: ['.#.#....', '####....', '..##....', '..X#....', '..##....', '..#X....', '..######', '..#X##X#', '..#....#', '..#....#'] },
  crab:      { depth: 1, front: ['#.#.....#.#', '###.X.X.###', '.#..#.#..#.', '.#########.', '###########', '#.#.....#.#'] },
  bird:      { depth: 1, front: ['.#X...#', '###..##', '.#####.', '..###..', '..#.#..'] },
  // еда
  apple:     { depth: 1, front: ['...X##.', '.##X##.', '#######', '#######', '#######', '.#####.', '..#.#..'] },
  carrot:    { depth: 1, front: ['.#...#.', '.##.##.', '..###..', '.#####.', '.#####.', '..###..', '..###..', '...#...', '...#...'] },
  icecream:  { depth: 1, front: ['..###..', '.#####.', '#######', '#######', '.#X#X#.', '..#X#..', '..X#X..', '...#...'] },
  cupcake:   { depth: 1, front: ['...#...', '..###..', '.#####.', '#######', '#X#X#X#', '.#X#X#.', '.#X#X#.'] },
  pizza:     { depth: 1, front: ['XXXXXXXXX', '#########', '.#X#####.', '.#####X#.', '..#####..', '..##X##..', '...###...', '...###...', '....#....'] },
  banana:    { depth: 1, front: ['.........X', '........##', '.......##.', 'X.....###.', '##..####..', '.######...', '..###.....'] },
  popsicle:  { depth: 1, front: ['.##..', '####.', '#####', '#####', '#####', '#####', '.###.', '..X..', '..X..'] },
  burger:    { depth: 1, front: ['..#####..', '.#######.', '#########', 'XXXXXXXXX', '#########', '.#######.'] },
  // предметы
  ship:      { depth: 1, front: ['....X....', '....X#...', '...#X##..', '..##X###.', '.###X####', '#########', '.#######.', '..#####..'] },
  car:       { depth: 1, front: ['..#####...', '.##X#X##..', '##########', '##########', '.XX....XX.'] },
  plane:     { depth: 1, front: ['....#....', '...###...', '...#X#...', '.#######.', '#########', '....#....', '....#....', '..#####..'] },
  guitar:    { depth: 1, front: ['...##..', '...X...', '...X...', '...X...', '..###..', '.#####.', '..#X#..', '.##X##.', '#######', '#######', '.#####.'] },
  bulb:      { depth: 1, front: ['.###.', '#####', '#####', '.###.', '.XXX.', '..X..'] },
  key:       { depth: 1, front: ['####.....', '#..######', '#..#..#.#', '####.....'] },
  crown:     { depth: 1, front: ['#..#..#', '##.#.##', '#######', '#X#X#X#', '#######'] },
  umbrella:  { depth: 1, front: ['...###...', '.#######.', '#########', '#.#.#.#.#', '....X....', '....X....', '..X.X....', '..XXX....'] },
  clock:     { depth: 1, front: ['##.....##', '##.###.##', '.#######.', '.###X###.', '.###XX##.', '.#######.', '..#####..', '..#...#..'] },
  // природа
  cactus:    { depth: 1, front: ['...##...', '...##..#', '#..##..#', '#..#####', '#####...', '...##...', '..XXXX..', '...XX...'] },
  tree:      { depth: 1, front: ['..###..', '.#####.', '#######', '#######', '.##X##.', '...X...', '..XXX..'] },
  leaf:      { depth: 1, front: ['.....##.', '...###X#', '..##X###', '.##X###.', '.#X###..', '.X##....', '.X......'] },
  sun:       { depth: 1, front: ['.#..#..#.', '.##.#.##.', '..#####..', '###X#X###', '..#XXX#..', '.##.#.##.', '.#..#..#.'] },
  moon:      { depth: 1, front: ['..###.', '.##...', '##....', '##....', '##....', '.##...', '..###.'] },
  drop:      { depth: 1, front: ['..#..', '..#..', '.###.', '#####', '#####', '.###.'] },
  lightning: { depth: 1, front: ['...##', '..##.', '.##..', '#####', '..##.', '.##..', '##...', '#....'] },
  // праздники
  gift:      { depth: 1, front: ['.XX.XX.', '###X###', '###X###', '###X###', '###X###', '###X###'] },
  pumpkin:   { depth: 1, front: ['...X...', '.##X##.', '#######', '#X###X#', '#######', '##XXX##', '.#####.'] },
  ornament:  { depth: 1, front: ['...X...', '..XXX..', '.#####.', '#######', '#.#.#.#', '#######', '.#####.', '..###..'] },
  candycane: { depth: 1, front: ['.####.', '##X###', '##..X#', 'X#..##', '....#X', '....##', '....X#', '....##'] },
  balloon:   { depth: 1, front: ['.###.', '#####', '#####', '#####', '.###.', '..#..', '..X..', '..XX.', '...X.'] },
  candy:     { depth: 1, front: ['#...###...#', '##.##X##.##', '#####X#####', '##.##X##.##', '#...###...#'] },
  bell:      { depth: 1, front: ['...X...', '...#...', '..###..', '.#####.', '.#####.', '.#####.', '#######', '...X...'] },
  // объёмные
  pyramid:   [['###','###','###'], ['...','.#.','...']],
  ziggurat:  [['#####','#####','#####','#####','##X##'], ['.....','.###.','.###.','.###.','.....'], ['.....','.....','..#..','.....','.....']],
  tower:     [['##','##'], ['##','##'], ['##','#X'], ['##','##'], ['##','X#'], ['#.','.#']],
  jack:      [['.....','.....','..#..','.....','.....'], ['.....','.....','..#..','.....','.....'], ['..#..','..#..','#####','..#..','..#..'], ['.....','.....','..#..','.....','.....'], ['.....','.....','..#..','.....','.....']],
  plus:      { depth: 2, front: ['..#..', '..#..', '#####', '..#..', '..#..'] },
  ring:      [['.###.','##.##','#...#','##.##','.###.'], ['.###.','##.##','#...#','##.##','.###.']],
  arch:      { depth: 2, front: ['.###.', '##.##', '#...#', '#...#'] },
  // --- пухлые фигуры линейки v3 (PRT-26): силуэт до 7 в ширину (кит — 9), толщина 3–4, 27–80 кубиков; сетка v2 их не берёт.
  //     В линейку Word v3 идут 27–68 кубиков: крупнее слабый проигрывает слишком часто даже на лёгких (замер 23.11) ---
  cactus3:      puffLayers(['..##..', '#.##..', '#.##.#', '######', '..####', '..##..', '.XXXX.'], 3),
  burger3:      puffLayers(['.####.', '######', 'XXXXXX', '######', 'XXXXXX', '######'], 3),
  star3:        puffLayers(['...#...', '..###..', '#######', '.#####.', '.#####.', '##...##'], 3),
  cathead3:     puffLayers(['#....#', '##..##', '######', '#o##o#', '##XX##', '.####.'], 3),
  bell3:        puffLayers(['..XX..', '..##..', '.####.', '.####.', '######', '######', '..XX..'], 3),
  pig3:         puffLayers(['#....#', '######', '#o##o#', '#oXXo#', '######', '.####.'], 3),
  acorn3:       puffLayers(['..X...', '.####.', '######', 'XXXXXX', '######', '.####.', '..##..'], 3),
  turtle3:      puffLayers(['..###..', '.#####.', '#######', '#######', '##...##'], 3),
  bunny3:       puffLayers(['.#..#.', '.#..#.', '.####.', '#o##o#', '##XX##', '######', '.####.'], 3),
  mushroom3:    puffLayers(['.####.', '######', '##oo##', '######', '..##..', '.####.'], 3),
  chick3:       puffLayers(['..##..', '.####.', '#o##o#', '##XX##', '######', '.####.'], 3),
  frog3:        puffLayers(['##..##', '#o##o#', '######', '######', '######', '#....#'], 3),
  robot3:       puffLayers(['..X...', '######', '#o##o#', '######', '#XXXX#', '######', '.#..#.'], 3),
  bear3:        puffLayers(['##..##', '######', '#o##o#', '##XX##', '######', '.####.'], 3),
  snowman3:     puffLayers(['.###.', '#o#o#', '.###.', '#####', '#####', '#####', '.###.'], 3),
  tree3:        puffLayers(['.####.', '######', '######', '######', '.####.', '..XX..', '..XX..'], 3),
  cloud3:       puffLayers(['..##....', '.####.#.', '########', '########', '.######.'], 3),
  house3:       puffLayers(['..##..', '.####.', '######', '#oo#X#', '#oo###', '##XX##', '##XX##'], 3),
  lantern3:     puffLayers(['..XX..', '.####.', '######', '######', '######', '.####.', '..XX..'], 3),
  owl3:         puffLayers(['#....#', '######', '#o##o#', '######', '##XX##', '######', '.####.'], 3),
  penguin3:     puffLayers(['..##..', '.####.', '.o##o.', '##XX##', '######', '######', '.####.', '.#..#.'], 3),
  strawberry3:  puffLayers(['.XXXX.', '######', '######', '######', '.####.', '.####.', '..##..'], 3),
  pumpkin3:     puffLayers(['...X...', '.##X##.', '#######', '#######', '#######', '.#####.'], 3),
  cupcake3:     puffLayers(['..##..', '.####.', '######', '######', 'X####X', '.####.', '.####.'], 3),
  apple3:       puffLayers(['...X..', '.##X#.', '######', '######', '######', '######', '.####.'], 3),
  pear3:        puffLayers(['..X...', '..##..', '.####.', '.####.', '######', '######', '######', '.####.'], 3),
  mug3:         puffLayers(['######.', '#####X#', '#####.#', '#####X#', '######.', '.####..'], 3),
  lemon3:       puffLayers(['.####.', '######', '######', '######', '######', '.####.'], 3),
  heart3:       puffLayers(['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...'], 3),
  ghost3:       puffLayers(['.####.', '######', '#o##o#', '######', '######', '######', '#.##.#'], 3),
  whale3:       puffLayers(['......#.#', '.########', '#######..', '#o#######', '#########', '.#######.'], 3),
  star4:        puffLayers(['...#...', '..###..', '#######', '.#####.', '.#####.', '##...##'], 4),
  bell4:        puffLayers(['..XX..', '..##..', '.####.', '.####.', '######', '######', '..XX..'], 4),
  donut4:       puffLayers(['.####.', '######', '##..##', '##..##', '######', '.####.'], 4),
  cathead4:     puffLayers(['#....#', '##..##', '######', '#o##o#', '##XX##', '.####.'], 4),
  acorn4:       puffLayers(['..X...', '.####.', '######', 'XXXXXX', '######', '.####.', '..##..'], 4),
  pig4:         puffLayers(['#....#', '######', '#o##o#', '#oXXo#', '######', '.####.'], 4),
  turtle4:      puffLayers(['..###..', '.#####.', '#######', '#######', '##...##'], 4),
  bunny4:       puffLayers(['.#..#.', '.#..#.', '.####.', '#o##o#', '##XX##', '######', '.####.'], 4),
  chick4:       puffLayers(['..##..', '.####.', '#o##o#', '##XX##', '######', '.####.'], 4),
  mushroom4:    puffLayers(['.####.', '######', '##oo##', '######', '..##..', '.####.'], 4),
  robot4:       puffLayers(['..X...', '######', '#o##o#', '######', '#XXXX#', '######', '.#..#.'], 4),
  frog4:        puffLayers(['##..##', '#o##o#', '######', '######', '######', '#....#'], 4),
  tree4:        puffLayers(['.####.', '######', '######', '######', '.####.', '..XX..', '..XX..'], 4),
  egg4:         puffLayers(['..##..', '.####.', '.####.', '######', '######', '.####.'], 4),
  jar4:         puffLayers(['.XXXX.', '.####.', '######', '######', '######', '.####.'], 4),
  owl4:         puffLayers(['#...#', '#####', 'o###o', '#####', '##X##', '#####', '.###.'], 4),
  apple4:       puffLayers(['..X..', '.#X#.', '#####', '#####', '#####', '#####', '.###.'], 4),
  penguin4:     puffLayers(['.##.', '####', 'o##o', '#XX#', '####', '####', '####', '.##.'], 4),
  koala4:       puffLayers(['##..##', '######', '#o##o#', '.#XX#.', '.####.', '.####.'], 4),
  crown3:       puffLayers(['#.##.#', '######', '#o##o#', '######', '######', '.####.'], 3),
  mitten3:      puffLayers(['.###...', '####.#.', '#######', '######.', '######.', '.####..', '.####..'], 3),
  sheep3:       puffLayers(['.####..', '######.', '#######', 'o######', '######.', '.#..#..'], 3),
  kettle3:      puffLayers(['..XX...', '.####..', '######.', '#######', '######.', '.####..'], 3),
  // продление линейки до 300 (PRT-26, 27.11): пухлые 58–67 кубиков под лёгкие, средние и сложные (сложные 51–300 — до 72)
  gift3:        puffLayers(['.XX.XX.', '..XXX..', '#######', '#######', '###X###', '###X###', '#######'], 3),
  rocket3:      puffLayers(['...#...', '..###..', '.#####.', '.##o##.', '.#####.', '.#####.', '#######', '##...##'], 3),
  fish3:        puffLayers(['..####.#', '.#######', '#o######', '.#######', '..####.#'], 3),
  cake3:        puffLayers(['..#.#..', '.#####.', '.#####.', '#######', '#######', '#######'], 3),
  duck3:        puffLayers(['.###...', '#o##...', '.##....', '.######', '#######', '#######', '.#####.'], 3),
  icecream3:    puffLayers(['.#####.', '#######', '#######', '.#####.', '..###..', '..###..', '...#...'], 3),
  tulip3:       puffLayers(['#.#.#.#', '#######', '#######', '#######', '.#####.', '...#...', '##.#.##', '.#####.'], 3),
  bus3:         puffLayers(['#######.', '#o#o#o##', '########', '########', '.#....#.'], 3),
  snail3:       puffLayers(['..###...', '.#####..', '##o####.', '#######.', '.#####.#', '########'], 3),
  bee4:         puffLayers(['.#..#.', '######', 'XXXXXX', '######', 'XXXXXX', '.####.'], 4),
};
// Ключи пухлых фигур v3 — сетка v2 (grid.mjs) их не берёт.
const DEEP_SHAPES = ['cactus3', 'burger3', 'star3', 'cathead3', 'bell3', 'pig3', 'acorn3', 'turtle3', 'bunny3', 'mushroom3', 'chick3', 'frog3', 'robot3', 'bear3', 'snowman3', 'tree3', 'cloud3', 'house3', 'lantern3', 'owl3', 'penguin3', 'strawberry3', 'pumpkin3', 'cupcake3', 'apple3', 'pear3', 'mug3', 'lemon3', 'heart3', 'ghost3', 'whale3', 'star4', 'bell4', 'donut4', 'cathead4', 'acorn4', 'pig4', 'turtle4', 'bunny4', 'chick4', 'mushroom4', 'robot4', 'frog4', 'tree4', 'egg4', 'jar4', 'owl4', 'apple4', 'penguin4', 'koala4', 'crown3', 'mitten3', 'sheep3', 'kettle3', 'bee4',
  'gift3', 'rocket3', 'fish3', 'cake3', 'duck3', 'icecream3', 'tulip3', 'bus3', 'snail3'];
// Имя фигуры для подзаголовка уровня.
const SHAPE_NAMES = { duo: 'Dice', slab: 'Brick', stairs: 'Stairs', cube3: 'Cube', bigcube: 'Big cube', dog: 'Puppy', heart: 'Heart',
  house: 'House', fish: 'Fish', anchor: 'Anchor', cat: 'Kitty', rocket: 'Rocket', mushroom: 'Mushroom', pine: 'Pine tree',
  flower: 'Flower', castle: 'Castle', duck: 'Duckling', mug: 'Mug', star: 'Star', snowman: 'Snowman',
  owl: 'Owl', turtle: 'Turtle', whale: 'Whale', snail: 'Snail', butterfly: 'Butterfly', bunny: 'Bunny', elephant: 'Elephant',
  giraffe: 'Giraffe', crab: 'Crab', bird: 'Birdie',
  apple: 'Apple', carrot: 'Carrot', icecream: 'Ice cream', cupcake: 'Cupcake', pizza: 'Pizza', banana: 'Banana', popsicle: 'Ice pop', burger: 'Burger',
  ship: 'Sailboat', car: 'Car', plane: 'Airplane', guitar: 'Guitar', bulb: 'Light bulb', key: 'Key', crown: 'Crown', umbrella: 'Umbrella', clock: 'Clock',
  cactus: 'Cactus', tree: 'Tree', leaf: 'Leaf', sun: 'Sun', moon: 'Moon', drop: 'Drop', lightning: 'Lightning',
  gift: 'Gift', pumpkin: 'Pumpkin', ornament: 'Bauble', candycane: 'Candy cane', balloon: 'Balloon', candy: 'Candy', bell: 'Bell',
  pyramid: 'Pyramid', ziggurat: 'Temple', tower: 'Tower', jack: '3D cross', plus: 'Plus', ring: 'Ring', arch: 'Arch',
  cactus3: 'Cactus pot', burger3: 'Cheeseburger', star3: 'Puffy star', cathead3: 'Kitten', bell3: 'Jingle bell', pig3: 'Piglet', acorn3: 'Acorn', turtle3: 'Tortoise', bunny3: 'Bunny face', mushroom3: 'Toadstool', chick3: 'Chick', frog3: 'Froggy', robot3: 'Robot', bear3: 'Teddy', snowman3: 'Snow buddy', tree3: 'Oak tree', cloud3: 'Cloud', house3: 'Cottage', lantern3: 'Lantern', owl3: 'Snowy owl', penguin3: 'Penguin', strawberry3: 'Strawberry', pumpkin3: 'Big pumpkin', cupcake3: 'Muffin', apple3: 'Red apple', pear3: 'Pear', mug3: 'Cocoa mug', lemon3: 'Lemon', heart3: 'Puffy heart', ghost3: 'Ghost', whale3: 'Blue whale', star4: 'Star cookie', bell4: 'Big bell', donut4: 'Donut', cathead4: 'Fat cat', acorn4: 'Big acorn', pig4: 'Pig', turtle4: 'Sea turtle', bunny4: 'Rabbit', chick4: 'Hen', mushroom4: 'Fly agaric', robot4: 'Big robot', frog4: 'Bullfrog', tree4: 'Big oak', egg4: 'Easter egg', jar4: 'Honey jar', owl4: 'Great owl', apple4: 'Green apple', penguin4: 'Emperor penguin', koala4: 'Koala', crown3: 'Crown', mitten3: 'Mitten', sheep3: 'Sheep', kettle3: 'Kettle', bee4: 'Bumblebee',
  gift3: 'Gift box', rocket3: 'Rocket', fish3: 'Goldfish', cake3: 'Birthday cake', duck3: 'Duckling', icecream3: 'Ice cream', tulip3: 'Tulip', bus3: 'School bus', snail3: 'Snail' };
/* КОНЕЦ ФИГУР */

/* ПРАВИЛА */
// Общие правила Word Cube и Picto Cube. Источник — cube-levels/rules.js; в игры вписывает inject.mjs
// между маркерами ПРАВИЛА — в index.html этот блок руками не править.
// Фигура из кубиков; на каждом кубике элемент (слово или картинка) или карточка категории.
// Тап по видимому кубику: категория → в свободный верхний слот (иначе в буфер),
// элемент → в свою открытую категорию (иначе в буфер). Буфер переполнен — проигрыш.
// Ящики не тапаются и ломаются, когда убран соседний кубик.
// Лёд: вмороженный кубик не тапается и тает, когда убран соседний кубик (spec.ice — сколько вморозить).
// Загадка: кубик-элемент под «?» тапается вслепую и открывается, когда убран соседний кубик (spec.mystery — сколько спрятать).
// Цепь: два соседних кубика-элемента скованы (tile.chain — id напарника, иначе −1); тап по одному забирает оба,
// второму не хватило места — проигрыш (spec.chains — сколько пар).
// Сундук (Word v3, версия 11): ящик фигуры с монетами (LEVEL_CHESTS — какой ящик уровня, crate.chest 1 — обычный, 2 — золотой).
// Как ящик, он «открывается», когда убран соседний кубик (crate 1 → 2), но не исчезает сам: его тапают (openChest) — монеты,
// клетка свободна. В лоток не идёт, слотов не трогает; для победы его нужно снять. Боты берут его сразу (takeChests, без случайности),
// поэтому замеры с сундуком те же, что с ящиком на его месте.
// Лаборатория геймплея (PRT-26, 29.11; только пробные уровни LAB_LEVELS, линейка и Picto их не имеют):
//   двусторонний кубик (spec.duo — сколько): на кубике два слова, грани делятся на две стороны по 3 (CFG.DUO_A / DUO_B). Второе слово —
//   отдельный элемент L.tiles (id ≥ числа клеток, tile.host — клетка; у клетки tile.twin — он). Ход — элемент: сторона доступна, если
//   открыта хотя бы одна её грань; взяли одно слово — кубик остаётся и целиком становится вторым (шаг flip), второе — кубик снят;
//   скрытая тема (spec.hiddenTheme — сколько категорий): L.hiddenCats — их имена игрок видит «???», пока не собрано CFG.THEME_REVEAL слов
//   (правил не меняет: бот знает категории);
//   босс из двух фигур (spec.boss = { shape }): клетки второй фигуры (tile.part 1) недоступны, пока не снята первая (s.stage 0 → 1,
//   шаг part); слоты категорий и лоток общие, категории продолжаются во второй фигуре.
// Игра даёт блоками ниже: LEVELS (УРОВНИ) и pickContent / CONTENT_CFG (СОДЕРЖИМОЕ). Правила читают их
// только внутри функций, поэтому блоки могут стоять ниже ПРАВИЛ.
const CFG = {
  CAT_SLOTS: 4,          // слотов категорий в верхнем ряду
  CAT_OPEN: 2,           // открыто сразу; остальные — за рекламу
  BUF_SLOTS: 4,          // слотов буфера сразу
  BUF_BONUS: 1,          // доп. слотов буфера за рекламу
  BUF_MAX: 6,            // гнёзд лотка в интерфейсе (с рекламным): лоток уровня ≤ 5 (tray_slots, облегчение), +1 за рекламу/ревайв
  // Облегчение по полосе и уровню (удалённый конфиг, версия 11): лоток и открытые слоты категорий у полосы spec.band — не меньше
  // глобальных (BUF_SLOTS / CAT_OPEN); spec.tray / spec.cat_open — то же для одного уровня (level_overrides). Только в сторону облегчения.
  TRAY_BY_BAND: {}, CAT_OPEN_BY_BAND: {},
  // Сундук (версия 11): монет за обычный и золотой, с какой позиции линейки (chest_coins / chest_gold_coins / chest_from_level)
  CHEST_COINS: 10, CHEST_GOLD_COINS: 25, CHEST_FROM: 8,
  MIN_ITEMS: 3,          // минимум элементов в категории уровня
  MAX_ITEMS: 8,          // максимум элементов в категории уровня
  GEN_TRIES: 60,         // попыток генерации уровня, пока жадный бот не пройдёт
  NOVICE_GATE: 0.15,     // порог доли побед новичка: ниже — только предупреждение в sim, генератор раскладку не отбрасывает
  MAGNET_PULL: 3,        // сколько слов притягивает магнит
  BOOSTERS_START: 3,     // бустеров каждого вида на старте
  BOOSTER_AD_GIVES: 2,   // сколько даёт просмотр рекламы за пустой бустер
  SOLVE_NODES: 40000,    // лимит узлов солвера
  NOVICE_ERR: 0.3,       // доля случайных тапов у бота-новичка
  CHOICE_MIN: 0.75,      // линейка v2 (27.10): с CHOICE_FROM-го уровня у жадного бота после первой закрытой категории не меньше
  CHOICE_FROM: 11,       //   этой доли ходов с выбором (choiceRate) — иначе остаток «склеивается» сам; tune отбрасывает такие сиды
  BAND_RUNS: 160,        // замер коридора: доля побед новичка на сидах 5000..5000+BAND_RUNS−1 (bandRate — одна на tune, sim и тесты)
  // Коридоры доли побед новичка — копия BANDS из cube-levels/grid.mjs (сверяет тест cube-levels), чтобы игра не зависела от сетки.
  BANDS: { onboard: [0.90, 1], warm: [0.75, 0.90], easy: [0.80, 1], mid: [0.55, 0.75], hard: [0.35, 0.55], rest: [0.80, 1] },
  ENDLESS_FROM: 12,      // после последнего уровня — по кругу с этого индекса (уровни 13–50) с новыми сидами; ключ loop_from_level (Андрей, 27.10)
  // Линейка v3 «глубокие уровни» (PRT-26, 23.11.2026): модель игрока — одна на tune, аудит и тесты (deepMeasure). Линейка v2 и Picto
  // её не используют: там коридор по новичку (NOVICE_ERR, bandRate).
  BOT_MID_ERR: 0.12,     // средний игрок: доля случайных тапов (живому проценту проигрышей соответствуют 12–18 %)
  BOT_WEAK_ERR: 0.22,    // слабый игрок
  TEMPO_S: 3.2,          // темп, с на ход: расчётная длительность = ходы идеального бота × темп (замер 27–46 кубиков — 3,0–3,5 с)
  TEMPO_EARLY_S: 2.2,    //   на уровнях 1..TEMPO_EARLY_TO (замер на уровнях до 20 кубиков — 2,1–2,2 с)
  TEMPO_EARLY_TO: 2,
  DEEP_RUNS: 200,        // прогонов слабого и среднего в замере (сиды DEEP_SEED + k)
  DEEP_SEED: 7000,
  EARLY_LOSS: 0.35,      // «ранний» проигрыш — раньше этой доли снятых кубиков
  // визуал
  CUBE: 1,               // шаг решётки, м
  GAP: 0.07,             // зазор между кубиками
  RADIUS: 0.1,           // скругление рёбер
  FACE: 0.84,            // сторона наклейки-грани
  FOV: 30,               // поле зрения камеры, град
  FIT: 0.92,             // доля кадра, которую занимает фигура при стартовом повороте
  YAW0: 0.62, PITCH0: 0.42, PITCH_MAX: 1.3,   // стартовый поворот и предел наклона, рад (предел действует только при PITCH_FREE = false)
  PITCH_FREE: true,      // наклон без предела: фигуру можно перевернуть через верх и низ, полный оборот в любую сторону (Андрей, 25.11.2026)
  YAW_FLAT: 0.26, PITCH_FLAT: 0.2,           // стартовый поворот плоских фигур (силуэт почти анфас)
  DROP_MS: 460,          // падение кубика при появлении фигуры
  DROP_H: 3.2,           // с какой высоты падает кубик, м
  PRESS_SCALE: 0.88,     // проседание кубика под пальцем
  FOCUS_MS: 480,         // доворот фигуры к подсказанному кубику
  FOCUS_RAY: 12,         // насколько далеко проверять, что грань ничем не загорожена
  IDLE_HINT_MS: 15000,   // простой без касаний — кубик сам подмигивает
  MAGNET_STAGGER_MS: 110,// магнит снимает кубики по очереди
  ZOOM_MIN: 0.75, ZOOM_MAX: 2.2,             // пределы зума щипком/колесом
  DRAG_RAD_PER_PX: 0.0105,                    // чувствительность вращения
  INERTIA_K: 5,          // затухание инерции вращения, 1/с
  FLY_MS: 380,           // полёт фишки в слот
  COMPLETE_MS: 380,      // закрытие категории
  POP_MS: 240,           // исчезновение кубика
  INTRO_MS: 700,         // появление фигуры
  HINT_MS: 2600,         // подсветка подсказки
  AD_MS: 1300,           // заглушка рекламы
  WIN_DELAY_MS: 1400,    // от закрытия последней категории (начала финала: фанфара, силуэт, блик) до окна победы
  THAW_MS: 320,          // таяние льда: вспышка-трещина, оболочка раздувается до 1,2 и пропадает (thawFx, F3.9)
  ICE_WOBBLE_MS: 360,    // покачивание вмороженного кубика при тапе
  REVEAL_MS: 340,        // открытие загадки: кубик поворачивается на 180° вокруг вертикали, на середине — настоящая грань (F3.9)
  CHAIN_DELAY_MS: 90,    // фишка второго кубика цепи летит следом с этой задержкой
  CHAIN_LIFT: 0.07,      // цепь над наружной гранью, м (от поверхности кубика по нормали наружу)
  CHAIN_STEP: 0.15,      // шаг звеньев цепи, м (цепь поперёк строки подписи — 0,8 шага, чтобы не залезть на слово)
  CHAIN_DROP: 0.26,      // цепь вдоль строки подписи опущена к нижнему краю грани, чтобы не закрывать слово, м
  CHAIN_OVAL: 1.3,       // звено вытянуто вдоль цепи (масштаб тора по оси цепи)
  // Лаборатория геймплея (PRT-26, 29.11): двусторонний кубик и скрытая тема
  // грани стороны A двустороннего кубика (индексы DIRS): верх, зад, право; B — низ, перед, лево (противоположные углы). Верх и перед —
  // разных сторон: с обычного ракурса (спереди-сверху) у верхнего ряда видны оба цвета, у переднего слоя — перед (B), вторая сторона
  // открывается поворотом. Проба 29.11 «верх, перед, лево / низ, зад, право» прятала B снизу и сзади — с ракурса был виден один цвет.
  DUO_A: [2, 5, 0],
  DUO_B: [3, 4, 1],
  DUO_SEEN: [2, 0, 4, 1],// грани, которые обычно видно (без низа и зада): duoBoth требует открытой хотя бы одной такой грани каждой стороны
  THEME_REVEAL: 2,       // скрытая тема: название категории открывается, когда в неё собрано столько слов (ключ hidden_reveal_after)
  // Скрытая тема в линейке (версия 12, PRT-26, Андрей 29.11): таблица LEVEL_HIDDEN, выключатель и первая позиция (ключи hidden_theme,
  // hidden_theme_from_level); false — игра ровно как версия 11
  HIDDEN_THEME: true,
  HIDDEN_FROM: 45,
};

function mulberry32(seed){
  let a = seed >>> 0;
  return function(){
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rnd){ for (let i = arr.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }

const DIRS = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const pkey = (x, y, z) => x + ',' + y + ',' + z;

function parseShape(name){
  const sh = SHAPES[name], tiles = [], crates = [];
  const put = (c, x, y, z) => { if (c === '#') tiles.push({ x, y, z }); else if (c === 'X') crates.push({ x, y, z }); };
  if (Array.isArray(sh)) sh.forEach((rows, y) => rows.forEach((row, z) => { for (let x = 0; x < row.length; x++) put(row[x], x, y, z); }));
  else { const H = sh.front.length; for (let z = 0; z < sh.depth; z++) sh.front.forEach((row, r) => { for (let x = 0; x < row.length; x++) put(row[x], x, H - 1 - r, z); }); }
  return { tiles, crates };
}

// Спецификация уровня по индексу; за концом линейки — бесконечный хвост: уровни с ENDLESS_FROM + 1 (13-го) до последнего по кругу с новыми сидами.
// В хвосте нет знакомств (intro снят — карточек «New» нет), коридор не проверяется: сид не подобран под него.
function tailBase(li){ const from = Math.min(CFG.ENDLESS_FROM, LEVELS.length - 1), span = LEVELS.length - from; return from + (li - LEVELS.length) % span; }
function levelSpec(li){
  if (li < LEVELS.length) return Object.assign({ seed: 1000 + LEVELS[li].n * 7 }, LEVELS[li]);
  return Object.assign({}, LEVELS[tailBase(li)], { n: li + 1, seed: 5000 + li * 13, intro: null, tries: 0 });
}

// Глубина «очистки»: за сколько волн снятия видимых кубиков позиция становится видимой (ящик с соседом-плиткой ломается).
function peelDepth(tiles, crates){
  const occ = new Map(); tiles.forEach((t, i) => occ.set(pkey(t.x, t.y, t.z), { t: 'tile', i })); crates.forEach((c, i) => occ.set(pkey(c.x, c.y, c.z), { t: 'crate', i }));
  const aliveT = tiles.map(() => true), aliveC = crates.map(() => true), depth = tiles.map(() => -1);
  const free = (x, y, z) => { const o = occ.get(pkey(x, y, z)); return !o || (o.t === 'tile' ? !aliveT[o.i] : !aliveC[o.i]); };
  for (let wave = 0; wave < 200; wave++){
    const now = [];
    tiles.forEach((t, i) => { if (aliveT[i] && DIRS.some(d => free(t.x + d[0], t.y + d[1], t.z + d[2]))) now.push(i); });
    if (!now.length) break;
    for (const i of now){ depth[i] = wave; aliveT[i] = false; }
    for (const i of now){ const t = tiles[i]; for (const d of DIRS){ const o = occ.get(pkey(t.x + d[0], t.y + d[1], t.z + d[2])); if (o && o.t === 'crate') aliveC[o.i] = false; } }
  }
  return depth;
}

// Ключи категорий, которые уровню li брать нельзя: категории трёх предыдущих уровней (правило «категория не ближе 3 уровней»;
// spec.aw — своё окно, Word v3 51–300). Замороженный запрет (spec.avoid в записи линейки; tune3 ставит его уровням сразу за
// переподобранными, Word v3 — 11–13 с 25.11): уровень берёт ровно этот список, а предыдущие в пределах 3 уровней сами обходят
// его категории (запрет вперёд) — поэтому правка начала линейки не сдвигает дальние уровни.
// Таблица категорий (LEVEL_CATS — блок УРОВНИ, пишет tune3; Word v3 с 27.11): категории каждого уровня линейки такими, какими их
// выбрал генератор, — запрет берётся из неё, и уровень строится одной генерацией, без цепочки 0..li−1 (на 300 уровнях цепочка —
// 300 генераций на старте). Уровень хвоста за концом линейки берёт ровно категории своего шаблона (новый сид — другая раскладка
// и другие слова из тех же категорий): хвост идёт по кругу, поэтому повторы — как в линейке, тоже без цепочки.
// Без таблицы (Picto) — как раньше: категории предыдущих уровней из кэша buildLevel, уровень li зависит от цепочки 0..li−1.
// Запрет вперёд: замороженный уровень j (spec.avoid) не дальше AVOID_FWD (spec.fw уровня) впереди закрывает свои категории, если уровень в его окне (версия 11: 57–68 заморожены при
// переподборе 45–56 — их отпечатки те же; запрет вперёд на всё окно 51–300 (до 12) съедал словарь: 102 категории, по 7–9 на уровень).
// Порядок уровней (LEVEL_ORDER, ключ level_order, версия 11): оболочка переставляет LEVELS по позициям (setLevelOrder), а содержимое
// уровня — запрет категорий, таблица LEVEL_CATS, сундук — остаётся за его номером в levels.json (spec.n): srcIdx и LEVEL_SRC.
const AVOID_BACK = 3, AVOID_FWD = 3;
let LEVEL_SRC = null;                                           // линейка в порядке levels.json, пока порядок переставлен (иначе null)
function levelsSrc(){ return LEVEL_SRC || LEVELS; }
function srcIdx(li){ return LEVEL_SRC && li < LEVELS.length && LEVELS[li].n ? LEVELS[li].n - 1 : li; }
function catsTable(){ return typeof LEVEL_CATS !== 'undefined' && LEVEL_CATS && LEVEL_CATS.length === LEVELS.length ? LEVEL_CATS : null; }
function avoidFor(li){
  if (li < LEVELS.length && LEVELS[li].avoid) return LEVELS[li].avoid.slice();
  const tab = catsTable(), out = [], SRC = levelsSrc();
  if (tab && li >= LEVELS.length){
    const own = tab[srcIdx(tailBase(li))], K = levelSpec(li).K;
    if (own.length === K && typeof CATEGORIES !== 'undefined') return CATEGORIES.map(c => c.name).filter(k => !own.includes(k));
    li = tailBase(li);                                          // K шаблона правили (level_overrides) — запрет по окну шаблона
  }
  if (tab) li = srcIdx(li);                                     // с таблицей — по номерам levels.json (порядок позиций не важен)
  const back = (li < SRC.length && SRC[li].aw) || AVOID_BACK;
  for (let k = 1; k <= back; k++) if (li - k >= 0) out.push(...(tab ? tab[li - k] : buildLevel(li - k).catKeys));
  const fw = (li < SRC.length && SRC[li].fw) || AVOID_FWD;      // spec.fw — своё окно вперёд (tune3, версия 11: переподобранные 45–56)
  for (let k = 1; k <= fw; k++){ const j = li + k; if (j < SRC.length && SRC[j].avoid && k <= (SRC[j].aw || AVOID_BACK)) out.push(...(tab ? tab[j] : frozenLevel(j).catKeys)); }
  return out;
}
// Порядок уровней: order — индексы записей levels.json (с 0) по позициям, полная перестановка (parseLevelOrder в ЛОГИКЕ UI) или null —
// как в levels.json. Знакомства с механиками (spec.intro) — по первой встрече в новом порядке (levelMechs). Кэш уровней сбрасывается.
function levelMechs(sp){ return { ice: sp.deep ? sp.frost > 0 && (sp.thaw || 0) < sp.K : sp.ice > 0, mystery: sp.mystery > 0, chain: sp.chains > 0 }; }
function setLevelOrder(order){
  const src = LEVEL_SRC || LEVELS.slice();
  const next = order ? order.map(i => src[i]) : src.slice();
  if (!LEVEL_SRC) src.forEach(sp => { sp.intro0 = sp.intro === undefined ? null : sp.intro; });   // знакомства levels.json — для отката
  LEVELS.length = 0; LEVELS.push(...next); LEVEL_SRC = order ? src : null;
  const met = {};
  for (const sp of LEVELS){
    if (!order){ sp.intro = sp.intro0; continue; }
    // первая ещё не встреченная механика уровня; две новые сразу — карточка у первой, вторая — на следующем уровне с ней
    const m = levelMechs(sp), k = ['ice', 'mystery', 'chain'].find(x => m[x] && !met[x]) || null;
    sp.intro = sp.intro0 && !(sp.intro0 in m) ? sp.intro0 : k;   // знакомство не с механикой (Picto: признаки) — как было
    if (k && sp.intro === k) met[k] = 1;
  }
  LEVEL_CACHE.clear();
}
// Уровень с замороженным запретом — без цепочки предыдущих (в кэш buildLevel: то же, что построил бы он).
function frozenLevel(j){ if (!LEVEL_CACHE.has(j)) LEVEL_CACHE.set(j, buildLevelFrom(levelSpec(j), j, LEVELS[j].avoid)); return LEVEL_CACHE.get(j); }

// Статическая часть уровня: позиции, кто на каком кубике, соседи, лёд (tile.ice), загадки (tile.mystery), цепи (tile.chain).
// Детерминирована по номеру (mulberry32 от сида).
// Содержимое выбирает игра: pickContent(spec, sizes, rnd, avoid) → null (не нашлось — следующая попытка) |
//   { keys, names, sizes, items } — ключи и подписи категорий, размеры (игра может переставить их под пулы)
//   и items[k] = [{ label, emoji }] — элементы категории k.
const LEVEL_CACHE = new Map();
function buildLevel(li){
  if (LEVEL_CACHE.has(li)) return LEVEL_CACHE.get(li);
  // avoidFor тянет предыдущие уровни; недостающие строим по порядку снизу вверх — без глубокой рекурсии на дальних уровнях.
  // С таблицей категорий (catsTable) — только сам уровень.
  let from = li; if (!catsTable()) while (from > 0 && !LEVEL_CACHE.has(from - 1)) from--;
  for (let j = from; j <= li; j++) LEVEL_CACHE.set(j, markHidden(markChests(buildLevelFrom(levelSpec(j), j, avoidFor(j)), j), j));
  return LEVEL_CACHE.get(li);
}
// Скрытая тема в линейке (версия 12, PRT-26, Андрей 29.11: «пока скрытую тему только делаем и возможность её отключить»): таблица
// LEVEL_HIDDEN (word-cube/levels.hidden.json, пишет cube-levels/hidden.mjs) — по номеру уровня в levels.json ключи категорий под «???»
// или 0. Раскладка, категории и отпечаток уровня не меняются: отметка — только L.hiddenCats (номера категорий уровня, кроме первой), как
// у spec.hiddenTheme лаборатории; боты её не видят. Выключатель CFG.HIDDEN_THEME, с позиции CFG.HIDDEN_FROM; хвост за концом линейки —
// ключи шаблона (те же категории, если K шаблона не правили); уровень-знакомство с механикой (spec.intro — и после level_order) — без темы.
// Без таблицы (Picto) — ничего. Кэш уровней сбрасывает оболочка, когда меняет ключи (readSdkConfig).
function hiddenKeys(li){
  if (!CFG.HIDDEN_THEME || li + 1 < CFG.HIDDEN_FROM || typeof LEVEL_HIDDEN === 'undefined' || !LEVEL_HIDDEN || LEVEL_HIDDEN.length !== LEVELS.length) return null;
  if (li < LEVELS.length && LEVELS[li].intro) return null;
  return LEVEL_HIDDEN[srcIdx(li < LEVELS.length ? li : tailBase(li))] || null;
}
function markHidden(L, li){
  const keys = hiddenKeys(li); if (!keys) return L;
  const ks = keys.map(k => L.catKeys.indexOf(k)).filter(k => k > 0).sort((a, b) => a - b);
  if (ks.length) L.hiddenCats = ks;
  return L;
}
// Сундук уровня li (позиция): запись таблицы LEVEL_CHESTS (Word, levels.chest.json — по номеру уровня в levels.json, пишет
// chests.mjs) — [x, y, z, золотой 0/1] ящика фигуры или 0. С позиции CFG.CHEST_FROM; хвост за концом линейки — сундук шаблона
// (ящики — часть фигуры, раскладка от сида не зависит). Без таблицы (Picto) и в уровне дня сундуков нет.
function chestSpot(li){
  if (typeof LEVEL_CHESTS === 'undefined' || !LEVEL_CHESTS || LEVEL_CHESTS.length !== LEVELS.length || li + 1 < CFG.CHEST_FROM) return null;
  return LEVEL_CHESTS[srcIdx(li < LEVELS.length ? li : tailBase(li))] || null;
}
function markChests(L, li){
  const sp = chestSpot(li); L.chestN = 0;
  if (!sp) return L;
  const c = L.crates.find(q => q.x === sp[0] && q.y === sp[1] && q.z === sp[2]);
  if (c && L.crateAdj.some(a => a.includes(c.id))){ c.chest = sp[3] ? 2 : 1; L.chestN = 1; }   // откроется, только если рядом есть кубик
  return L;
}
function chestCoins(c){ return c.chest === 2 ? CFG.CHEST_GOLD_COINS : CFG.CHEST_COINS; }
// Тот же генератор по готовой спецификации, без кэша (тесты, подбор сидов, показ фигуры). li — номер уровня (нет — spec.n − 1);
// avoid — ключи категорий, которые брать нельзя (нет — пусто). Уровень как в игре: buildLevelFrom(spec, li, avoidFor(li)).
function buildLevelFrom(spec, li, avoid){
  if (li === undefined) li = spec.n - 1;
  if (spec.deep) return spec.boss ? buildBossFrom(spec, li, avoid) : buildDeepFrom(spec, li, avoid);
  const shape = parseShape(spec.shape);
  const T = shape.tiles.length, K = spec.K, I = T - K;
  const base = Math.floor(I / K), rem = I % K;
  let L = null;
  for (let attempt = 0; attempt < CFG.GEN_TRIES && !L; attempt++){
    const rnd = mulberry32(spec.seed + attempt * 7919);
    const sizes0 = Array.from({ length: K }, (_, k) => base + (k < rem ? 1 : 0));
    const picked = pickContent(spec, sizes0, rnd, avoid || []);
    if (!picked) continue;
    const sizes = picked.sizes;
    const depth = peelDepth(shape.tiles, shape.crates);
    const maxD = Math.max(...depth);
    // карточки категорий: первая всегда снаружи, остальные с вероятностью bury — в самых глубоких местах
    const order = shuffle(shape.tiles.map((t, i) => i), rnd);
    const surface = order.filter(i => depth[i] === 0), deep = order.filter(i => depth[i] > 0).sort((a, b) => depth[b] - depth[a] || 0);
    const used = new Set(), cardPos = [];
    picked.keys.forEach((key, k) => {
      let pool = (k > 0 && rnd() < spec.bury && deep.length) ? deep.filter(i => !used.has(i)) : surface.filter(i => !used.has(i));
      if (!pool.length) pool = order.filter(i => !used.has(i));
      const pick = pool[Math.floor(rnd() * Math.min(pool.length, Math.max(1, Math.ceil(pool.length * (pool === deep ? 0.5 : 1)))))];
      used.add(pick); cardPos.push(pick);
    });
    const rest = order.filter(i => !used.has(i));
    const tiles = new Array(T);
    picked.keys.forEach((key, k) => { tiles[cardPos[k]] = { kind: 'cat', cat: k, label: picked.names[k], emoji: null, key }; });
    let r = 0;
    picked.items.forEach((list, k) => { for (const it of list) tiles[rest[r++]] = { kind: 'word', cat: k, label: it.label, emoji: it.emoji }; });
    shape.tiles.forEach((p, i) => Object.assign(tiles[i], { id: i, x: p.x, y: p.y, z: p.z, depth: depth[i], chain: -1 }));
    if (spec.ice > 0) freezeTiles(tiles, shape, spec.ice, rnd);   // rnd для льда — только после всей раскладки и только со льдом
    if (spec.mystery > 0) hideTiles(tiles, shape, spec.mystery, rnd);   // загадки — после льда и только при spec.mystery
    if (spec.chains > 0) chainTiles(tiles, shape, spec.chains, rnd);     // цепи — последними и только при spec.chains
    const cand = finishLevel(li, spec, tiles, shape.crates.map((p, i) => ({ id: i, x: p.x, y: p.y, z: p.z })), picked.keys, picked.names, sizes, maxD);
    if (greedyRunL(cand).win) L = cand;
  }
  if (!L) throw new Error('level ' + (li + 1) + ': generator found no solvable layout');
  return L;
}
// ——— Линейка v3: глубокая раскладка (spec.deep, PRT-26). Picto и линейка v2 сюда не попадают (нет поля deep). ———
// Категории лентами по «времени» τ = −высота·10 + глубина·dw + шум·mix: верхние ленты — первые категории, карточка — в начале
// своей ленты. Лёд-оттепель: снаружи кубики категорий ≥ thaw, у которых есть сосед-кубик, вморожены с вероятностью frost —
// лёд тает, когда снят сосед, поэтому нижние ленты открываются по мере разборки верхних (случайный тап не достаёт до поздних слов).
// swaps — перестановки содержимого клеток [a, b] (замок в конце уровня: его ищет tune.mjs, игра только воспроизводит).
// Загадки (mystery) и цепи (chains) — на поверхности середины τ (35–70%), не во льду. tries — попыток (tune ставит 1: раскладка
// ровно та, что подобрана; нет — CFG.GEN_TRIES, как в бесконечном хвосте).
function buildDeepFrom(spec, li, avoid){
  const shape = parseShape(spec.shape), T = shape.tiles.length, K = spec.K, D = spec.duo > 0 ? spec.duo : 0, I = T + D - K;   // D — двусторонних (лаборатория)
  const base = Math.floor(I / K), rem = I % K, tries = spec.tries || CFG.GEN_TRIES;
  const at = new Set(shape.tiles.map(p => pkey(p.x, p.y, p.z)));
  const hasNb = shape.tiles.map(p => DIRS.some(d => at.has(pkey(p.x + d[0], p.y + d[1], p.z + d[2]))));
  const depth = peelDepth(shape.tiles, shape.crates), maxD = Math.max(...depth);
  let L = null;
  for (let attempt = 0; attempt < tries && !L; attempt++){
    const rnd = mulberry32(spec.seed + attempt * 7919);
    const sizes0 = Array.from({ length: K }, (_, k) => base + (k < rem ? 1 : 0));
    const picked = pickContent(spec, sizes0, rnd, avoid || []);
    if (!picked) continue;
    const rs = mulberry32((spec.seed ^ 0x2545f491) + attempt * 7919);   // структура — свой поток: не зависит от выбора категорий (avoid)
    const tau = shape.tiles.map((p, i) => -p.y * 10 + depth[i] * (spec.dw || 0) + rs() * (spec.mix || 0));
    const order = shape.tiles.map((p, i) => i).sort((a, b) => tau[a] - tau[b] || a - b);
    const seq = [];
    picked.keys.forEach((key, k) => { seq.push({ kind: 'cat', cat: k, label: picked.names[k], emoji: null, key });
      for (const it of picked.items[k]) seq.push({ kind: 'word', cat: k, label: it.label, emoji: it.emoji }); });
    const duoB = D ? duoPull(seq, D, mulberry32((spec.seed ^ 0x0d0b1e) + attempt * 7919)) : null;   // вторые слова двусторонних — из очереди
    const tiles = new Array(T);
    order.forEach((c, r) => { tiles[c] = seq[r]; });
    const u = shape.tiles.map(() => rs());                     // случайность льда — по клетке, до перестановок
    for (const [a, b] of spec.swaps || []){ const x = tiles[a]; tiles[a] = tiles[b]; tiles[b] = x; }
    const rank = new Array(T); order.forEach((c, r) => { rank[c] = r; });
    shape.tiles.forEach((p, i) => { tiles[i] = Object.assign({}, tiles[i], { id: i, x: p.x, y: p.y, z: p.z, depth: depth[i], chain: -1 }); });
    if (duoB) duoPlace(tiles, duoB, spec, hasNb, rank, T, mulberry32((spec.seed ^ 0x0d0b2e) + attempt * 7919), new Set([...shape.tiles, ...shape.crates].map(q => pkey(q.x, q.y, q.z))));   // двусторонние — до загадок, цепей и льда
    // загадки и цепи — до льда (одна механика на кубик: лёд их обходит)
    // середина τ: кубик откроется, когда его категории уже на подходе (поздний — висел бы «стоком» для случайного тапа с начала)
    const late = (t) => t.kind !== 'cat' && t.depth === 0 && hasNb[t.id] && rank[t.id] >= T * 0.35 && rank[t.id] < T * 0.7 && !(t.twin >= 0);
    const r2 = mulberry32(spec.seed * 31 + attempt + 17);
    if (spec.mystery > 0){ const pool = tiles.filter(late); for (let k = 0; k < spec.mystery && pool.length; k++) pool.splice(Math.floor(r2() * pool.length), 1)[0].mystery = true; }
    if (spec.chains > 0) chainTiles(tiles, shape, spec.chains, r2, (t) => late(t) && !t.mystery);
    for (const t of tiles) if (t.depth === 0 && t.cat >= (spec.thaw || K) && hasNb[t.id] && u[t.id] < (spec.frost || 0) && !t.mystery && t.chain < 0 && !(t.twin >= 0)) t.ice = true;
    const cand = finishLevel(li, spec, tiles, shape.crates.map((p, i) => ({ id: i, x: p.x, y: p.y, z: p.z })), picked.keys, picked.names, picked.sizes, maxD);
    cand.order = order;                                        // порядок τ (tune3 ищет замок перестановками в поздней части)
    labMarks(cand, spec);
    if (greedyRunL(cand).win) L = cand;
  }
  if (!L) throw new Error('level ' + (li + 1) + ': generator found no solvable layout');
  return L;
}
// ——— Лаборатория геймплея (PRT-26, 29.11): двусторонний кубик, скрытая тема, босс. Только при spec.duo / hiddenTheme / boss. ———
// Вторые слова двусторонних: D слов (не карточек) из очереди уровня в случайных местах — их категории случайны (по размеру
// категорий); остальная очередь раскладывается по клеткам как обычно. → вынутые элементы (очередь укорочена на месте).
function duoPull(seq, D, rnd){
  const words = []; seq.forEach((e, k) => { if (e.kind === 'word') words.push(k); });
  const take = new Set(); while (take.size < Math.min(D, words.length)) take.add(words[Math.floor(rnd() * words.length)]);
  const out = seq.filter((e, k) => take.has(k));
  for (let k = seq.length - 1; k >= 0; k--) if (take.has(k)) seq.splice(k, 1);
  return shuffle(out, rnd);
}
// Посадить вторые слова на клетки: слово снаружи (глубина 0) с соседом, без механик, в окне τ [duoLo, duoHi) (по умолчанию 0,05–0,85);
// категория первого слова — другая и ближе duoNear (2) по порядку лент (оба слова нужны примерно в одно время — выбор, какое брать первым,
// что-то значит); не нашлось — любая другая, потом любая. spec.duoBoth — сперва клетки, у которых со старта открыта видимая грань (не низ
// и не зад, CFG.DUO_SEEN) каждой стороны: игрок видит оба цвета сразу. Второе слово — новый элемент в конце tiles (id ≥ T, host — клетка, у клетки twin). occ — занятые позиции.
function duoPlace(tiles, B, spec, hasNb, rank, T, rnd, occ){
  const lo = spec.duoLo === undefined ? 0.05 : spec.duoLo, hi = spec.duoHi === undefined ? 0.85 : spec.duoHi, near = spec.duoNear || 2;
  const open = (t, ds) => ds.some(d => !occ.has(pkey(t.x + DIRS[d][0], t.y + DIRS[d][1], t.z + DIRS[d][2])));
  const all = tiles.filter(t => t.kind === 'word' && t.depth === 0 && hasNb[t.id] && rank[t.id] >= T * lo && rank[t.id] < T * hi);
  const seen = (ds) => ds.filter(d => CFG.DUO_SEEN.includes(d));
  const both = spec.duoBoth ? all.filter(t => open(t, seen(CFG.DUO_A)) && open(t, seen(CFG.DUO_B))) : [];
  for (const b of B){
    let free = both.filter(t => !(t.twin >= 0));
    if (!free.length) free = all.filter(t => !(t.twin >= 0));
    let pool = free.filter(t => t.cat !== b.cat && Math.abs(t.cat - b.cat) <= near);
    if (!pool.length) pool = free.filter(t => t.cat !== b.cat);
    if (!pool.length) pool = free;
    if (!pool.length) break;
    const a = pool[Math.floor(rnd() * pool.length)], id = tiles.length;
    tiles.push(Object.assign({}, b, { id, x: a.x, y: a.y, z: a.z, depth: a.depth, chain: -1, host: a.id }));
    a.twin = id;
  }
}
// Отметки лаборатории на готовом уровне: число двусторонних (L.duoN) и скрытые темы (L.hiddenCats — номера категорий, кроме первой:
// старт уровня — с известной темы). Свой поток случайности — раскладка от отметок не зависит.
function labMarks(L, spec){
  const d = L.tiles.filter(t => t.host >= 0).length; if (d) L.duoN = d;
  if (spec.hiddenTheme > 0){
    const r = mulberry32(spec.seed ^ 0x7e3e), ks = shuffle(Array.from({ length: L.K - 1 }, (_, k) => k + 1), r);
    L.hiddenCats = ks.slice(0, Math.min(spec.hiddenTheme, L.K - 1)).sort((a, b) => a - b);
  }
}
// Вторая сторона двустороннего: элемент той же клетки, ещё на поле (−1 — нет).
function duoOther(s, i){ const t = s.L.tiles[i], o = t.twin >= 0 ? t.twin : t.host >= 0 ? t.host : -1; return o >= 0 && s.alive[o] ? o : -1; }
// Клетка занята: элемент клетки на поле или (у двустороннего) её второе слово.
function cellOn(s, i){ if (s.alive[i]) return true; const w = s.L.tiles[i].twin; return w >= 0 && !!s.alive[w]; }
// Босс (spec.boss = { shape, thaw?, frost? }): две глубокие фигуры подряд в одном уровне. Клетки второй — tile.part 1 (свои координаты, свои
// соседи и ящики); τ второй идёт после всей первой, поэтому ленты категорий продолжаются во второй фигуре. Лёд — по каждой фигуре от её
// первой категории (thaw / frost первой, boss.thaw / boss.frost второй).
function buildBossFrom(spec, li, avoid){
  const P = [spec.shape, spec.boss.shape].map(name => { const sh = parseShape(name), at = new Set(sh.tiles.map(q => pkey(q.x, q.y, q.z)));
    return { sh, depth: peelDepth(sh.tiles, sh.crates), nb: sh.tiles.map(q => DIRS.some(d => at.has(pkey(q.x + d[0], q.y + d[1], q.z + d[2])))) }; });
  const cells = [];
  P.forEach((Q, p) => Q.sh.tiles.forEach((q, i) => cells.push({ p, x: q.x, y: q.y, z: q.z, depth: Q.depth[i], nb: Q.nb[i] })));
  const T = cells.length, T1 = P[0].sh.tiles.length, K = spec.K, I = T - K, base = Math.floor(I / K), rem = I % K, tries = spec.tries || CFG.GEN_TRIES;
  const maxD = Math.max(...cells.map(c => c.depth));
  let L = null;
  for (let attempt = 0; attempt < tries && !L; attempt++){
    const rnd = mulberry32(spec.seed + attempt * 7919);
    const picked = pickContent(spec, Array.from({ length: K }, (_, k) => base + (k < rem ? 1 : 0)), rnd, avoid || []);
    if (!picked) continue;
    const rs = mulberry32((spec.seed ^ 0x2545f491) + attempt * 7919);
    const tau = cells.map(c => c.p * 1e6 - c.y * 10 + c.depth * (spec.dw || 0) + rs() * (spec.mix || 0));
    const order = cells.map((c, i) => i).sort((a, b) => tau[a] - tau[b] || a - b);
    const seq = [];
    picked.keys.forEach((key, k) => { seq.push({ kind: 'cat', cat: k, label: picked.names[k], emoji: null, key });
      for (const it of picked.items[k]) seq.push({ kind: 'word', cat: k, label: it.label, emoji: it.emoji }); });
    const tiles = new Array(T); order.forEach((c, r) => { tiles[c] = seq[r]; });
    // категории продолжаются во второй фигуре: граница фигур пришлась на границу категорий (вторая начинается с карточки) — последнее слово
    // первой и первое слово второй меняются местами: обе темы — в обеих фигурах (слово второй темы в первой ждёт в лотке или карточку)
    { const a = order[T1 - 1], b = order[T1 + 1]; if (tiles[order[T1]].kind === 'cat' && tiles[a].kind === 'word' && b !== undefined && tiles[b].kind === 'word'){ const x = tiles[a]; tiles[a] = tiles[b]; tiles[b] = x; } }
    const u = cells.map(() => rs());
    cells.forEach((c, i) => { tiles[i] = Object.assign({}, tiles[i], { id: i, x: c.x, y: c.y, z: c.z, depth: c.depth, chain: -1, part: c.p }); });
    const first = [tiles[order[0]].cat, tiles[order[T1]].cat], th = [spec.thaw || K, spec.boss.thaw || spec.thaw || K];
    const fr = [spec.frost || 0, spec.boss.frost === undefined ? spec.frost || 0 : spec.boss.frost];
    for (const t of tiles) if (t.depth === 0 && cells[t.id].nb && t.cat - first[t.part] >= th[t.part] && u[t.id] < fr[t.part]) t.ice = true;
    const crates = []; P.forEach((Q, p) => Q.sh.crates.forEach(q => crates.push({ id: crates.length, x: q.x, y: q.y, z: q.z, part: p })));
    const cand = finishLevel(li, spec, tiles, crates, picked.keys, picked.names, picked.sizes, maxD);
    cand.order = order; cand.boss = 2; cand.partT = [T1, T - T1];
    labMarks(cand, spec);
    if (greedyRunL(cand).win) L = cand;
  }
  if (!L) throw new Error('level ' + (li + 1) + ': generator found no solvable layout');
  return L;
}
// Босс: первая фигура снята целиком (ни одного элемента part 0 на поле) — открывается вторая (stage 1, шаг part после разбора лотка).
function bossStage(n, steps){
  if (!n.L.boss || n.stage > 0) return;
  for (let i = 0; i < n.alive.length; i++) if (n.alive[i] && !n.L.tiles[i].part) return;
  n.stage = 1; if (steps) steps.push({ k: 'part', stage: 1 });
}
// Лаборатория: пробные уровни вне линейки (LAB_LEVELS — блок УРОВНИ, word-cube/levels.lab.json, пишет cube-levels/lab/gameplay.mjs). Уровень k
// (с 0) — без запрета категорий, li = LAB_LI + k (бустеры открыты, обучения линейки нет), раскладка — ровно подобранная (tries 1).
const LAB_LI = 900;
function labLevels(){ return typeof LAB_LEVELS !== 'undefined' && Array.isArray(LAB_LEVELS) ? LAB_LEVELS : []; }
function buildLab(k){ return buildLevelFrom(Object.assign({ tries: 1 }, labLevels()[k]), LAB_LI + k, []); }
// Скрытая тема: показывать ли имя категории cat при слоте sl (null — карточка ещё не в слоте): не скрытая — да; скрытая — когда в неё
// собрано CFG.THEME_REVEAL слов (или категория закрыта — open[cat]). open — уже открытые (оболочка помнит их до конца уровня).
function themeShown(L, cat, sl, open){
  if (!L.hiddenCats || !L.hiddenCats.includes(cat) || (open && open[cat])) return true;
  return !!sl && sl.cat === cat && sl.total - sl.left >= CFG.THEME_REVEAL;
}
// Лёд: вморозить count кубиков снаружи фигуры (глубина 0), у которых есть сосед-кубик — его снятие и растопит лёд.
// Глубже нет смысла: внутренний кубик открывается только снятием соседа, а оно и так растопит лёд, — игрок его не увидит.
// Каждый раз с вероятностью 0,5 берётся карточка категории, иначе элемент; если нужной породы нет — другая.
function freezeTiles(tiles, shape, count, rnd){
  const at = new Set(shape.tiles.map(p => pkey(p.x, p.y, p.z)));
  const ok = tiles.filter(t => t.depth === 0 && DIRS.some(d => at.has(pkey(t.x + d[0], t.y + d[1], t.z + d[2]))));
  const cats = ok.filter(t => t.kind === 'cat'), words = ok.filter(t => t.kind !== 'cat');
  for (let k = 0; k < count; k++){
    const want = rnd() < 0.5 ? cats : words, pool = (want.some(t => !t.ice) ? want : want === cats ? words : cats).filter(t => !t.ice);
    if (!pool.length) break;
    pool[Math.floor(rnd() * pool.length)].ice = true;
  }
}
// Загадка: спрятать под «?» count кубиков-элементов (не карточек) снаружи фигуры (глубина 0) с соседом-кубиком — его
// снятие и откроет загадку. Внутренний «?» игрок бы не увидел (открылся бы раньше), вмороженный — не трогаем: одна механика на кубик.
function hideTiles(tiles, shape, count, rnd){
  const at = new Set(shape.tiles.map(p => pkey(p.x, p.y, p.z)));
  const pool = tiles.filter(t => t.kind !== 'cat' && !t.ice && t.depth === 0 && DIRS.some(d => at.has(pkey(t.x + d[0], t.y + d[1], t.z + d[2]))));
  for (let k = 0; k < count && pool.length; k++) pool.splice(Math.floor(rnd() * pool.length), 1)[0].mystery = true;
}
// Цепь: count пар соседних по грани кубиков-элементов, оба снаружи (глубина 0), без льда и без загадки (одна механика
// на кубик; напарник под «?» выдал бы закрытое содержимое). У пары должна быть общая открытая сторона поперёк оси пары —
// по ней на шве лежит цепь, и её видно. Кандидатов меньше — пар меньше.
function chainTiles(tiles, shape, count, rnd, extra){   // extra — доп. условие на кубик (v3: середина τ)
  const occ = new Set([...shape.tiles, ...shape.crates].map(p => pkey(p.x, p.y, p.z)));
  const at = new Map(tiles.map(t => [pkey(t.x, t.y, t.z), t]));
  const ok = (t) => t && t.kind !== 'cat' && !t.ice && !t.mystery && t.depth === 0 && t.chain < 0 && (!extra || extra(t));
  const pairs = [];
  for (const a of tiles){
    if (!ok(a)) continue;
    for (const ax of DIRS){
      if (ax[0] + ax[1] + ax[2] < 0) continue;                         // каждую пару — один раз
      const b = at.get(pkey(a.x + ax[0], a.y + ax[1], a.z + ax[2]));
      if (!ok(b)) continue;
      const side = DIRS.some(d => (d[0] * ax[0] + d[1] * ax[1] + d[2] * ax[2]) === 0
        && !occ.has(pkey(a.x + d[0], a.y + d[1], a.z + d[2])) && !occ.has(pkey(b.x + d[0], b.y + d[1], b.z + d[2])));
      if (side) pairs.push([a, b]);
    }
  }
  for (let k = 0; k < count; k++){
    const free = pairs.filter(([a, b]) => a.chain < 0 && b.chain < 0);
    if (!free.length) break;
    const [a, b] = free[Math.floor(rnd() * free.length)];
    a.chain = b.id; b.chain = a.id;
  }
}
function finishLevel(li, spec, tiles, crates, catKeys, catNames, sizes, maxD){
  // клетка — по позиции (у босса — ещё и по фигуре: part, свои координаты); второе слово двустороннего (host) клетку не занимает
  const occ = new Map(), at = (q, x, y, z) => (q.part ? q.part + '#' : '') + pkey(x, y, z);
  tiles.forEach(t => { if (!(t.host >= 0)) occ.set(at(t, t.x, t.y, t.z), { t: 'tile', i: t.id }); });
  crates.forEach(c => occ.set(at(c, c.x, c.y, c.z), { t: 'crate', i: c.id }));
  const nbr = tiles.map(t => DIRS.map(d => occ.get(at(t, t.x + d[0], t.y + d[1], t.z + d[2])) || null));
  const crateAdj = tiles.map((t, i) => nbr[i].filter(o => o && o.t === 'crate').map(o => o.i));
  // spec.access (проба v3): 'side' — берётся через верх или бок, не через низ; 'top' — только через верх
  const access = spec.access === 'side' ? [1, 1, 1, 0, 1, 1] : spec.access === 'top' ? [0, 0, 1, 0, 0, 0] : null;
  return { li, n: spec.n, spec, tiles, crates, nbr, crateAdj, access, K: catKeys.length,
    catNames: catNames.slice(), catKeys: catKeys.slice(), catTotal: sizes.slice(), maxDepth: maxD };
}

// Лоток и открытые слоты категорий уровня: глобальные (tray_slots / cat_slots_open), облегчение полосы (TRAY_BY_BAND / CAT_OPEN_BY_BAND)
// и уровня (spec.tray / spec.cat_open, level_overrides) — берётся наибольшее; лоток ≤ BUF_MAX − BUF_BONUS (гнездо рекламы остаётся).
function levelEase(spec){
  const b = spec && spec.band, n = (v) => (v | 0) || 0;
  return { tray: Math.min(CFG.BUF_MAX - CFG.BUF_BONUS, Math.max(CFG.BUF_SLOTS, n(CFG.TRAY_BY_BAND[b]), n(spec && spec.tray))),
    catOpen: Math.min(CFG.CAT_SLOTS, Math.max(CFG.CAT_OPEN, n(CFG.CAT_OPEN_BY_BAND[b]), n(spec && spec.cat_open))) };
}
// extra — мест лотка сверх уровня (оболочка: assist_after_fails), не больше BUF_MAX − BUF_BONUS вместе с лотком уровня.
function newState(L, extra){
  const ez = levelEase(L.spec), cap = Math.min(CFG.BUF_MAX - CFG.BUF_BONUS, ez.tray + (extra | 0));
  return { L, li: L.li, alive: new Uint8Array(L.tiles.length).fill(1), crate: new Uint8Array(L.crates.length).fill(1),
    slots: new Array(CFG.CAT_SLOTS).fill(null), slotOpen: Array.from({ length: CFG.CAT_SLOTS }, (_, i) => i < ez.catOpen),
    buffer: [], bufCap: cap, bufBase: cap, lost: false, lostTile: -1, moves: 0, frozen: Uint8Array.from(L.tiles, t => t.ice ? 1 : 0),
    hidden: Uint8Array.from(L.tiles, t => t.mystery ? 1 : 0), stage: 0 };   // stage — фигура босса (лаборатория), у прочих 0
}
// Предел лотка с рекламным местом (ревайв, реклама): лоток уровня + BUF_BONUS, не больше BUF_MAX.
function trayMax(s){ return Math.min(CFG.BUF_MAX, (s.bufBase || CFG.BUF_SLOTS) + CFG.BUF_BONUS); }
function createState(li){ return newState(buildLevel(li)); }
function cloneState(s){
  return { L: s.L, li: s.li, alive: s.alive.slice(), crate: s.crate.slice(), slots: s.slots.map(x => x && { cat: x.cat, left: x.left, total: x.total }),
    slotOpen: s.slotOpen.slice(), buffer: s.buffer.slice(), bufCap: s.bufCap, bufBase: s.bufBase, lost: s.lost, lostTile: s.lostTile, moves: s.moves, frozen: s.frozen.slice(), hidden: s.hidden.slice(), stage: s.stage };
}
function snap(s){ return { slots: s.slots.map(x => x && { cat: x.cat, left: x.left, total: x.total }), slotOpen: s.slotOpen.slice(), buffer: s.buffer.slice(), bufCap: s.bufCap }; }

function isExposed(s, i){
  if (s.frozen && s.frozen[i]) return false;     // вмороженный не тапается
  if (!s.alive[i]) return false;
  const nb = s.L.nbr[i], acc = s.L.access;       // access — грани, через которые кубик берётся (spec.access; нет — любая)
  if (s.L.duoN || s.L.boss) return labExposed(s, i, nb);
  for (let d = 0; d < 6; d++){ if (acc && !acc[d]) continue; const o = nb[d]; if (!o) return true; if (o.t === 'tile' ? !s.alive[o.i] : !s.crate[o.i]) return true; }
  return false;
}
// Лаборатория: вторая фигура босса закрыта, пока стоит первая; сторона двустороннего (пока стоят оба слова) — только через свои грани
// (DUO_A у клетки, DUO_B у второго слова); соседняя клетка занята, пока на ней хоть одно слово (cellOn).
function labExposed(s, i, nb){
  const t = s.L.tiles[i];
  if (s.L.boss && (t.part | 0) > s.stage) return false;
  const dirs = duoOther(s, i) >= 0 ? (t.host >= 0 ? CFG.DUO_B : CFG.DUO_A) : null;
  for (let k = 0; k < 6; k++){ const d = dirs ? dirs[k] : k; if (d === undefined) break;
    const o = nb[d]; if (!o) return true; if (o.t === 'tile' ? !cellOn(s, o.i) : !s.crate[o.i]) return true; }
  return false;
}
function legalMoves(s){ const out = []; if (s.lost) return out; for (let i = 0; i < s.alive.length; i++) if (isExposed(s, i)) out.push(i); return out; }
function activeSlot(s, cat){ for (let i = 0; i < s.slots.length; i++) if (s.slots[i] && s.slots[i].cat === cat) return i; return -1; }
function freeSlot(s){ for (let i = 0; i < s.slots.length; i++) if (s.slotOpen[i] && !s.slots[i]) return i; return -1; }

// Снять кубик с поля: ящики-соседи ломаются, лёд на кубиках-соседях тает, загадки на кубиках-соседях открываются.
// Магнит может снять и вмороженный — лёд уходит с ним; снятая вслепую загадка тоже перестаёт быть загадкой.
function removeTile(n, i, steps){
  n.alive[i] = 0; n.frozen[i] = 0; n.hidden[i] = 0;
  if (n.L.duoN){ const o = duoOther(n, i); if (o >= 0){ if (steps) steps.push({ k: 'flip', tile: i, keep: o }); return; } }   // двусторонний: кубик остаётся вторым словом
  for (const c of n.L.crateAdj[i]) if (n.crate[c] === 1){
    if (n.L.crates[c].chest){ n.crate[c] = 2; if (steps) steps.push({ k: 'chestOpen', crate: c }); }   // сундук открылся — ждёт тапа
    else { n.crate[c] = 0; if (steps) steps.push({ k: 'crate', crate: c }); } }
  for (const o of n.L.nbr[i]) if (o && o.t === 'tile' && n.frozen[o.i]){ n.frozen[o.i] = 0; if (steps) steps.push({ k: 'thaw', tile: o.i }); }
  for (const o of n.L.nbr[i]) if (o && o.t === 'tile' && n.hidden[o.i]){ n.hidden[o.i] = 0; if (steps) steps.push({ k: 'reveal', tile: o.i }); }
}
// Разбор буфера и закрытие категорий до устойчивого состояния. Порядок: закрытие → карточки в слоты → слова к категориям.
function resolve(n, steps){
  for (let guard = 0; guard < 200; guard++){
    let changed = false;
    for (let i = 0; i < n.slots.length; i++){
      const sl = n.slots[i];
      if (sl && sl.left <= 0){ n.slots[i] = null; changed = true; if (steps) steps.push({ k: 'complete', i, cat: sl.cat, snap: snap(n) }); }
    }
    if (changed) continue;
    for (let j = 0; j < n.buffer.length; j++){
      const t = n.L.tiles[n.buffer[j]];
      if (t.kind === 'cat'){ const f = freeSlot(n); if (f >= 0){ n.buffer.splice(j, 1); n.slots[f] = { cat: t.cat, left: n.L.catTotal[t.cat], total: n.L.catTotal[t.cat] }; changed = true;
        if (steps) steps.push({ k: 'bufToSlot', tile: t.id, from: j, i: f, snap: snap(n) }); break; } }
      else { const a = activeSlot(n, t.cat); if (a >= 0){ n.buffer.splice(j, 1); n.slots[a].left--; changed = true;
        if (steps) steps.push({ k: 'bufCollect', tile: t.id, from: j, i: a, snap: snap(n) }); break; } }
    }
    if (!changed) return;
  }
}
// Положить кубик i: карточка → в свободный слот, элемент → в свою открытую категорию, иначе в буфер; буфер полон — проигрыш
// (lost, lostTile = i, false). Снимает кубик с поля и пишет шаг назначения; без resolve и без moves++ — это делает applyMove.
function placeTile(n, i, steps){
  const t = n.L.tiles[i];
  let dest = null;
  if (t.kind === 'cat'){
    const f = freeSlot(n);
    if (f >= 0){ n.slots[f] = { cat: t.cat, left: n.L.catTotal[t.cat], total: n.L.catTotal[t.cat] }; dest = { k: 'place', tile: i, i: f }; }
  } else {
    const a = activeSlot(n, t.cat);
    if (a >= 0){ n.slots[a].left--; dest = { k: 'collect', tile: i, i: a }; }
  }
  if (!dest){
    if (n.buffer.length >= n.bufCap){ n.lost = true; n.lostTile = i; if (steps) steps.push({ k: 'lose', tile: i, snap: snap(n) }); return false; }
    n.buffer.push(i); dest = { k: 'buffer', tile: i, j: n.buffer.length - 1 };
  }
  removeTile(n, i, steps);
  if (steps){ dest.snap = snap(n); steps.push(dest); }
  return true;
}
// Ход: тап по кубику i. Возвращает новое состояние; при steps — журнал шагов с снимками для анимации.
// Кубик в цепи тянет напарника (шаг chain перед ходом напарника); напарнику не хватило места — проигрыш, lostTile = напарник.
function applyMove(s, i, steps){
  if (s.lost || !isExposed(s, i)) return s;
  const n = cloneState(s), j = n.L.tiles[i].chain;
  if (!placeTile(n, i, steps)) return n;                       // переполнение на первом — как раньше
  if (j >= 0 && n.alive[j]){
    if (steps) steps.push({ k: 'chain', a: i, b: j });
    if (!placeTile(n, j, steps)) return n;                     // второму не хватило места — проигрыш, lostTile = j
  }
  n.moves++;
  resolve(n, steps);
  bossStage(n, steps);
  return n;
}
function isWin(s){ if (s.buffer.length) return false; for (let i = 0; i < s.alive.length; i++) if (s.alive[i]) return false;
  if (s.L.chestN) for (let c = 0; c < s.crate.length; c++) if (s.crate[c] && s.L.crates[c].chest) return false;   // сундук не снят
  return true; }
// Сундук: тап по открытому (crate 2) — монеты (шаг chest), клетка свободна; лёд и загадки соседей, как у ящика, не трогает, ход не считается.
function chestOpen(s, c){ return !!s.L.crates[c] && !!s.L.crates[c].chest && s.crate[c] === 2; }
function openChest(s, c, steps){
  if (!chestOpen(s, c)) return s;
  const n = cloneState(s); n.crate[c] = 0;
  if (steps) steps.push({ k: 'chest', crate: c, gold: s.L.crates[c].chest === 2, coins: chestCoins(s.L.crates[c]) });
  return n;
}
// Боты берут открытый сундук сразу, без случайного тапа: состояние — то же, что с ящиком на его месте (ящик ломается тем же ходом).
function takeChests(s, steps){ if (!s.L.chestN) return s; for (let c = 0; c < s.crate.length; c++) if (s.crate[c] === 2) s = openChest(s, c, steps); return s; }
function isLose(s){ return s.lost; }

// Реклама-заглушка открывает слот категории / буфера; проигрыш снимается.
function unlockSlot(s, i, steps){ const n = cloneState(s); n.slotOpen[i] = true; n.lost = false; n.lostTile = -1; if (steps) steps.push({ k: 'unlock', snap: snap(n) }); resolve(n, steps); return n; }
function unlockBuffer(s, steps){ const n = cloneState(s); n.bufCap = Math.min(trayMax(s), n.bufCap + 1); n.lost = false; n.lostTile = -1; if (steps) steps.push({ k: 'unlock', snap: snap(n) }); resolve(n, steps); return n; }

// Магнит: открытая категория с наибольшим остатком на поле забирает до MAGNET_PULL своих слов откуда угодно.
function magnet(s, steps){
  if (s.lost) return s;
  let best = -1, bestCnt = 0;
  const here = (t) => !s.L.boss || (t.part | 0) <= s.stage;      // босс: только из стоящей фигуры
  s.slots.forEach((sl, i) => { if (!sl) return; let c = 0; s.L.tiles.forEach(t => { if (s.alive[t.id] && t.kind === 'word' && t.cat === sl.cat && here(t)) c++; }); if (c > bestCnt){ bestCnt = c; best = i; } });
  if (best < 0) return s;
  const n = cloneState(s), cat = n.slots[best].cat;
  const pool = n.L.tiles.filter(t => n.alive[t.id] && t.kind === 'word' && t.cat === cat && here(t))
    .sort((a, b) => (isExposed(n, b.id) - isExposed(n, a.id)) || (a.depth - b.depth));
  for (const t of pool.slice(0, CFG.MAGNET_PULL)){
    n.slots[best].left--; removeTile(n, t.id, steps);
    if (steps) steps.push({ k: 'collect', tile: t.id, i: best, magnet: true, snap: snap(n) });
  }
  n.moves++;
  resolve(n, steps);
  bossStage(n, steps);
  return n;
}

// Оценка хода для «внимательного игрока»: знает, какое слово к какой категории (ассоциации — сильная сторона человека).
// Под «?» он не видит — тап вслепую оценивается ниже любого понятного хода (но выше верного проигрыша).
// Цепь он видит: ход, где напарнику не хватит места, — верный проигрыш; иначе оценка — сумма оценок обоих кубиков
// (напарник оценивается в состоянии после первого) минус 100 за каждый из пары, что ляжет в лоток: иначе сумма делала
// «оба в лоток» (два места) дороже одиночного хода в лоток (одно место). Напарник никогда не «?» (chainTiles), содержимое не утекает.
function moveScore(s, i){
  if (s.hidden && s.hidden[i]) return 40 - (s.bufCap - s.buffer.length <= 1 ? 400 : 0);   // закрытое — риск: ниже любого понятного хода
  const j = s.L.tiles[i].chain;
  if (j >= 0 && s.alive[j]){
    if (applyMove(s, i).lost) return -1e6;
    const mid = cloneState(s);
    placeTile(mid, i);
    const toTray = (st, k) => st.L.tiles[k].kind === 'cat' ? freeSlot(st) < 0 : activeSlot(st, st.L.tiles[k].cat) < 0;
    return tileScore(s, i) + tileScore(mid, j) - 100 * (toTray(s, i) + toTray(mid, j));
  }
  return tileScore(s, i);
}
function tileScore(s, i){
  const t = s.L.tiles[i], room = s.bufCap - s.buffer.length;
  let reveal = 0;
  if (!(s.L.duoN && duoOther(s, i) >= 0))           // двусторонний, у которого остаётся второе слово, клетку не освобождает
    for (const o of s.L.nbr[i]) if (o && o.t === 'tile' && s.alive[o.i] && !isExposed(s, o.i) && s.L.tiles[o.i].kind === 'cat') reveal++;
  if (t.kind === 'word'){
    const a = activeSlot(s, t.cat);
    if (a >= 0) return 1000 - s.slots[a].left * 10 + reveal * 5;
    if (room <= 0) return -1e6;
    const cardInBuf = s.buffer.some(b => s.L.tiles[b].kind === 'cat' && s.L.tiles[b].cat === t.cat);
    return 100 + reveal * 60 - (room <= 1 ? 400 : 0) + (cardInBuf ? 20 : 0);
  }
  const f = freeSlot(s);
  const waiting = s.buffer.filter(b => s.L.tiles[b].cat === t.cat).length;
  if (f >= 0) return 800 + waiting * 40 + reveal * 5;
  if (room <= 0) return -1e6;
  return 60 + reveal * 60 - (room <= 1 ? 400 : 0);
}
function smartPick(s){
  let best = -1, bs = -Infinity;
  for (const m of legalMoves(s)){ const sc = moveScore(s, m); if (sc > bs){ bs = sc; best = m; } }
  return best;
}

// Солвер: поиск в глубину с порядком ходов по оценке и памятью состояний. Возвращает список тапов или null.
// Солвер знает, что под «?» (это проверка проходимости, а не игрок): закрытость влияет только на порядок перебора.
function solve(s0, limit){
  limit = limit || CFG.SOLVE_NODES;
  const seen = new Set(), path = []; let nodes = 0;
  const key = (s) => s.alive.join('') + '|' + s.crate.join('') + '|' + s.frozen.join('') + '|' + s.hidden.join('') + '|' + s.slots.map(x => x ? x.cat + ':' + x.left : '-').sort().join(',') + '|' + s.buffer.slice().sort().join(',');
  function dfs(s){
    if (isWin(s)) return true;
    if (++nodes > limit) return false;
    const k = key(s); if (seen.has(k)) return false; seen.add(k);
    const ms = legalMoves(s).map(m => [m, moveScore(s, m)]).sort((a, b) => b[1] - a[1]);
    for (const [m] of ms){ const n = applyMove(s, m); if (n.lost) continue; path.push(m); if (dfs(takeChests(n))) return true; path.pop(); }
    return false;
  }
  return dfs(s0) ? path.slice() : null;
}

// Боты (PROTO-BASE §6): случайный, жадный «внимательный игрок», новичок (жадный с долей случайных тапов).
function runBot(s, pick){
  let guard = 0;
  while (!isWin(s) && !s.lost && guard++ < 500){ const m = pick(s); if (m < 0) break; s = takeChests(applyMove(s, m)); }
  return { win: isWin(s), moves: s.moves, buffer: s.buffer.length };
}
function greedyRunL(L){ return runBot(newState(L), smartPick); }
function greedyRun(li){ return runBot(createState(li), smartPick); }
function randomRun(li, seed){ const rnd = mulberry32(seed); return runBot(createState(li), (s) => { const m = legalMoves(s); return m.length ? m[Math.floor(rnd() * m.length)] : -1; }); }
// Новичок по готовому уровню L (подбор сидов, замер коридора) и по номеру уровня.
function noviceRunL(L, seed, err){
  const rnd = mulberry32(seed), e = err === undefined ? CFG.NOVICE_ERR : err;
  return runBot(newState(L), (s) => { const m = legalMoves(s); if (!m.length) return -1; return rnd() < e ? m[Math.floor(rnd() * m.length)] : smartPick(s); });
}
function noviceRun(li, seed, err){ return noviceRunL(buildLevel(li), seed, err); }

// Коридор сложности: доля побед новичка на сидах 5000+k, k < BAND_RUNS. Одна функция на tune.mjs, sim.mjs audit и test.mjs —
// иначе уровень на границе коридора мерился бы по-разному. from — другой первый сид (контрольный замер в аудите: 9000).
// bandMiss — насколько доля вне коридора (0 — внутри).
function bandRate(L, from){ const s0 = from === undefined ? 5000 : from; let w = 0; for (let k = 0; k < CFG.BAND_RUNS; k++) w += noviceRunL(L, s0 + k).win ? 1 : 0; return w / CFG.BAND_RUNS; }
// Ходы с выбором (линейка v2, 27.10.2026): жадный бот проходит уровень; ход «с выбором», если среди видимых кубиков есть и тот,
// что ляжет прямо (карточка в свободный слот, слово в открытую категорию), и тот, что уйдёт в лоток, а лоток не полон.
// Без выбора — всё летит прямо (остаток «склеивается») или всё в лоток. → доля таких ходов после закрытия первой категории
// (до неё на любом уровне выбор есть почти всегда); уровень без закрытий — 0.
function choiceRate(L){
  const direct = (s, i) => { const t = s.L.tiles[i]; return t.kind === 'cat' ? freeSlot(s) >= 0 : activeSlot(s, t.cat) >= 0; };
  let s = newState(L), closed = false, tot = 0, ch = 0, guard = 0;
  while (!isWin(s) && !s.lost && guard++ < 500){
    const ms = legalMoves(s); if (!ms.length) break;
    if (closed){ const d = ms.filter(m => direct(s, m)).length; tot++; if (d > 0 && d < ms.length && s.buffer.length < s.bufCap) ch++; }
    const steps = []; s = takeChests(applyMove(s, smartPick(s), steps));
    if (steps.some(x => x.k === 'complete')) closed = true;
  }
  return tot ? ch / tot : 0;
}
// ——— Линейка v3: модель игрока и замеры (PRT-26) ———
// Ход прямо: карточка — в свободный слот, элемент — в свою открытую категорию; иначе ход уходит в лоток.
function directMove(s, i){ const t = s.L.tiles[i]; return t.kind === 'cat' ? freeSlot(s) >= 0 : activeSlot(s, t.cat) >= 0; }

// Отпечаток раскладки: подписи, род, позиции, механики и категории. Тест игры сверяет buildLevel с отпечатком, который
// записал tune.mjs при подборе сида (levels.fp.json), — уровень в игре ровно тот, что попал в коридор.
function levelPrint(L){
  const str = L.tiles.map(t => t.kind + ':' + t.label + ':' + (t.emoji || '') + '@' + t.x + ',' + t.y + ',' + t.z + (t.ice ? 'i' : '') + (t.mystery ? 'm' : '') + (t.chain >= 0 ? 'c' + t.chain : '')).join('|') + '#' + L.catKeys.join(',');
  let h = 0x811c9dc5; for (let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0') + ':' + L.tiles.length;
}
function bandMiss(rate, band){ const b = CFG.BANDS[band]; if (!b) return 0; return rate < b[0] - 1e-9 ? b[0] - rate : rate > b[1] + 1e-9 ? rate - b[1] : 0; }
/* КОНЕЦ ПРАВИЛ */
/* ЛОГИКА UI */
// ---------------------------------------------------------------------------
// Логика UI: чистые функции оболочки без DOM — склейка звуков, выбор и план хаптики, исход хода, тосты, шаги обучения.
// Общая для Word Cube и Picto Cube: источник — cube-levels/ui-logic.js, вписывает cube-levels/inject.mjs
// в ЯДРО игр (здесь руками не править). Тесты — cube-levels/test.mjs через core-load игр.
// ---------------------------------------------------------------------------
// Тост скрытой темы: «??? is a hidden theme — collect N words to reveal it» (N — CFG.THEME_REVEAL, ключ hidden_reveal_after).
function themeTip(n){ return '??? is a hidden theme \u2014 collect ' + n + (n === 1 ? ' word' : ' words') + ' to reveal it'; }
const UI_CFG = {
  // звук (F3.3)
  SFX_MASTER: 0.5,          // громкость общей шины: все тоны и шумы идут в неё, дальше компрессор
  SFX_COMP: {               // DynamicsCompressor на шине — наложение звуков не хрипит на динамике телефона
    threshold: -14,         //   дБ, с какого уровня давить
    knee: 6,                //   дБ, мягкость колена
    ratio: 6,               //   степень сжатия выше порога
    attack: 0.003,          //   с, как быстро схватывает пик
    release: 0.15,          //   с, как быстро отпускает
  },
  SFX_MERGE_MS: 40,         // одинаковые звуки ближе этого окна (от предыдущего такого же) склеиваются в дробь
  SFX_MERGE_STEP_MS: 45,    // k-й повтор в окне звучит позже на k × шаг
  SFX_MERGE_GAIN: 0.6,      // и тише в 0.6^k раз
  SFX_MERGE_MAX: 3,         // k не больше 3: пятый ящик подряд звучит как четвёртый, дробь не растягивается
  // хаптика (F3.2). vib — паттерн navigator.vibrate (Android, по событию, как было; тап поднят 6 → 12 мс);
  // ticks/gap — тики системного переключателя iOS 18+ (<input type=checkbox switch>), только в обработчике жеста
  HAPTIC: {
    tap:      { vib: 12 },
    buffer:   { vib: 8 },
    crate:    { vib: 15 },
    thaw:     { vib: 10 },
    reveal:   { vib: 8 },
    iceTap:   { vib: 8 },
    chain:    { vib: 10 },
    magnet:   { vib: 20 },
    collect:  { ticks: 1 },                                  // сбор в категорию: на Android без вибрации, как было
    danger:   { vib: [10, 40, 10], ticks: 1 },               // вход в тревогу (лоток почти полон)
    complete: { vib: [15, 30, 15], ticks: 2, gap: 70 },      // закрытие категории
    lose:     { vib: [40, 60, 40], ticks: 1 },
    win:      { vib: [20, 40, 20, 40, 60], ticks: 3, gap: 90 },
  },
  HAPTIC_IOS_MIN: 18,       // с какой iOS у переключателя есть тик (проверка по UA, если нет свойства switch)
  // тосты (U7, T3.6)
  TOAST_BASE_MS: 1200,      // длительность тоста: база
  TOAST_WORD_MS: 250,       //   + столько на каждое слово
  TOAST_MIN_MS: 2500,       //   не короче
  TOAST_MAX_MS: 5000,       //   и не длиннее
  TIP_MIN_SEEN_MS: 2000,    // разовая подсказка считается увиденной, только если провисела столько; сбитая раньше — покажется снова
  TOAST_GAP_PX: 10,         // отступ тоста от края поля (низ — над бустерами, верх — под лотком)
  // обучение и подсказки (T3.1, T3.3, T3.4)
  CAM_RETURN_MS: 500,       // конец обучения: фигура плавно возвращается в стартовый ракурс уровня
  TUTOR_PITCH_MAX: 0.6,     // рад, предел наклона доворота к цели в обучении (0.95 клал подписи боковых граней набок)
  IDLE_HINT_EARLY_MS: 7000, // на первых уровнях кубик подмигивает после 7 с простоя (дальше — CFG.IDLE_HINT_MS)
  IDLE_EARLY_LEVELS: 5,     //   сколько первых уровней
  // проигрыш с причиной (F3.1): пауза до окна — фишка виновника бьётся о полный лоток и отскакивает, кубик краснеет
  LOSE_BEAT_MS: 1000,       // вся пауза от проигрышного тапа до окна
  LOSE_FLY_MS: 300,         //   фишка виновника летит к лотку
  LOSE_BOUNCE_MS: 220,      //   отскок обратно к кубику (easeOutBack)
  LOSE_FLASH_MS: 150,       //   кубик вспыхивает красным дважды по столько (с таким же промежутком)
  LOSE_SHAKE_M: 0.12,       //   амплитуда тряски кубика, м (затухает к окну)
  LOSE_WOBBLE_M: 0.05,      // под окном проигрыша виновник едва покачивается (было всегда)
  // обучающий ревайв (решение 2): что дал ревайв, потом куда ходить
  REVIVE_SHOW_MS: 900,      // пауза после ревайва: новое гнездо лотка / слот выезжает с золотым свечением и подписью
  REVIVE_HINT_MS: 4000,     // потом подсветка цели (reviveHintTarget), без траты Hint
  // читаемость граней и подписей (U1 п.1–2, U2, U14, U15). Грань — текстура 256×256 на наклейке CFG.FACE
  LABEL_MAX_PX: 64,         // потолок кегля подписи на грани: короткие слова крупнее (было 46 у слов, 50 у категорий)
  LABEL_MAX_W: 224,         //   ширина строки, px текстуры (было 204)
  LABEL_MAX_H: 200,         //   высота блока строк (две строки по 64 — 134, остаётся место ленточке категории)
  LABEL_LH: 1.05,           //   межстрочный интервал, доля кегля
  LABEL_MIN_PX: 12,         //   мельче не ужимать (до переносов самые длинные выходили ~16)
  LABEL_SQUEEZE: 0.6,       //   версия 13.1 (было 0,66 в v13): слово 8–10 букв — одной строкой, сжатием по ширине до этой доли (fitLabel o.squeeze), а не переносом
  LABEL_SQUEEZE_FLOOR: 46,  //     если кегль на грани не меньше прежней базы (46 px у слов до UX-волн)
  EMOJI_PX: 176,            // картинка на грани (было 128): 69 % плашки; режим small растягивается в том же отношении
  PIC_INSET: 4,             // отступ плашки грани с картинкой, px текстуры (у слов — 8): картинке больше места
  CHAIN_EDGE_PIC: 0.3,      // цепь пары с картинкой — у края грани, м от центра (вдоль строки — к низу, поперёк — вбок)
  TICKET_PX: 17,            // подпись в билетике категории: база
  TICKET_MIN_PX: 11,        //   и минимум (две строки по переносам)
  TRAY_PX: 14,              // подпись в гнезде лотка: база
  TRAY_MIN_PX: 10,          //   и минимум
  LINE_LETTERS: 9,          // строка подписи с пробелом длиннее стольких букв — перенос внутри слова по таблице (splitLabel)
  PANEL_LH: 1.05,           // межстрочие подписи в билетике и лотке (доля кегля; оболочка ставит его и в CSS: --lbl-lh)
  PANEL_LABEL_H: 44,        //   высота блока строк, px: билетик 66 − деления, гнездо лотка 52 − рамки
  TICKET_PAD_PX: 12,        //   поля по ширине в билетике: с каждой стороны вырез 5 + поле подписи 1
  TRAY_PAD_PX: 2,           //   и в гнезде лотка: поле подписи 1 с каждой стороны
  TICKET_W0: 85,            //   ширина билетика, пока ряд ещё не разложен (первый рендер)
  TRAY_W0: 64,              //   и гнезда лотка
  // рука-указатель, видимая цель, заметные подсказки (T3.2, F3.4, F3.5, U13)
  HAND_W: 56,               // рука — DOM поверх canvas, ширина px
  HAND_ART_W: 64,           //   ширина рисунка руки (viewBox 64×76 в shell.html)
  HAND_ART_H: 76,           //   и высота
  HAND_TIP: [23, 2],        //   кончик пальца в единицах рисунка: в эту точку рука ставится над целью
  HAND_PUSH: [10, 14],      //   «нажатие»: рука подходит к цели и отходит на столько px (вправо-вниз)
  HAND_TAP_MS: 900,         // «нажатие» по кругу: подвод, нажим, отпускание с кольцом, отвод
  HAND_SWIPE_MS: 1400,      // «свайп» (учит вращению): протяжка по полю по кругу
  HAND_SWIPE_PX: 120,       //   длина протяжки
  HAND_SPIN_MS: 2800,       //   свайп при «Drag to spin» висит столько (или до первой протяжки игрока)
  HAND_SPIN_GAP_MS: 12000,  //   и повторяется не чаще (пока разовая подсказка «Drag to spin» не засчитана)
  HAND_SWIPE_Y: 0.62,       //   свайп — по полю на этой доле высоты
  HAND_TIP_DY: 0.25,        //   кончик пальца — ниже центра кубика на долю его экранного размера: середина подписи открыта;
                            //   цель руки «видна» (isTileVisible), только если луч и в центр, и в эту точку попадает в неё же
  HAND_TIP_ICON: [0.28, 0.08],   // у кубика-категории со значком признака (под ленточкой) кончик — вправо-вниз на эти доли
                            //   размера: значок не закрыт (точка проверяется так же)
  HAND_TAP_PH: { in: 0.3, press: 0.42, up: 0.56, out: 0.6, ring: 0.9 },   // доли круга «нажатия»: подвод до in, нажим до press,
                            //   отпускание до up, отвод с out до конца; кольцо от пальца — с press до ring
  HAND_TAP_SC: 0.86,        //   масштаб руки в нажатии
  HAND_SWIPE_PH: { fadeIn: 0.08, press: 0.12, move: 0.72, lift: 0.85, fadeOut: 0.88 },   // доли круга «свайпа»: проявление,
                            //   прижим, протяжка до move, отпускание до lift, угасание с fadeOut
  HAND_SWIPE_SC: 0.9,       //   масштаб прижатой руки
  HAND_SWIPE_OP: 0.35,      //   непрозрачность в начале и в конце круга
  HAND_RING: [0.4, 1.3],    // кольцо от кончика пальца: масштаб от и до (гаснет к концу)
  HAND_RING_PX: 38,         //   его диаметр, px (CSS --hand-ring)
  DIM: 0.35,                // на шагах с рукой остальные кубики темнее на 35 %
  DIM_MS: 250,              //   приглушение нарастает и спадает за столько
  GUIDE_LOST_MS: 1000,      // цель руки не видна столько (и игрок столько не трогает поле) — новая видимая цель или доворот
  GUIDE_CHECK_MS: 250,      //   видимость цели руки проверяется лучом не чаще (не каждый кадр)
  TUTOR_AGAIN_MS: 500,      // обучение: подсветка шага, сбитая Hint, возвращается не чаще (целей нет — не перебирать каждый кадр)
  FOCUS_FACING: 0.7,        // доворот, если лучшая открытая грань смотрит на камеру хуже (z нормали < 0.7) или кубик не виден
  FOCUS_TOP_YAW: 0.3,       // доворот к верхней/нижней грани: yaw — ближайший 2πk + 0.3, подписи стоят прямо (F3.4)
  FOCUS_YAW_TRY: [0.3, -0.3, 0, 0.6, -0.6],   // доворот к боковой грани: примеряемые сдвиги yaw от нормали грани, рад, по порядку
  FOCUS_PITCH_SIDE: [0.15, 0.55],   //   наклон — текущий в этих пределах
  FOCUS_PITCH_ALT: 0.35,    //   или этот
  FOCUS_PITCH_TOP: 0.95,    // доворот к верхней/нижней грани: наклон ±0.95 (в обучении — не больше TUTOR_PITCH_MAX)
  HINT_GOOD_SCORE: 500,     // годные ходы подсказки — с оценкой не ниже (открыть категорию, слово в открытую), если лучший такой
  HINT_PULSE: 0.12,         // Hint и шаги с рукой: пульс масштаба 1 → 1.12 (U13, F3.4)
  HINT_PULSE_MS: 500,       //   период пульса
  HINT_STICKER_GLOW: 0.35,  //   мятное свечение и на наклейке (emissiveIntensity; корпус — matHint)
  HINT_RING_MS: 600,        //   кольцо вокруг кубика на #fx2d: волна расходится каждые 600 мс
  HINT_RING_R: 0.75,        //   радиус кольца — доля экранного размера кубика
  HINT_RING_W: 3,           //   толщина кольца, px
  HINT_RING_GROW: 0.6,      //   волна расходится до (1 + 0.6) радиуса и гаснет
  WINK_MS: 700,             // подмигивание простоя (F3.5): два подскока 1 → 1.14 → 1 → 1.08 → 1 и волна кольца
  WINK_UP: [0.14, 0.08],    //   высота подскоков
  WINK_GAP_MS: 1200,        //   пауза до повтора
  WINK_TIMES: 2,            //   сколько раз
  WINK_NUDGE_RAD: 25 * Math.PI / 180,   // годных видимых нет — фигура доворачивается на 25° в сторону цели
  WINK_NUDGE_MS: 600,       //   за столько, подмигивание — после доворота
  // признаки в Picto (T3.5, решение 4): значок признака — цветная точка у цветов, пиктограмма у свойств (Cold, Sweet…)
  TRAIT_DOT_PX: 10,         // на билетике категории: точка слева от имени
  TRAIT_EMO_PX: 16,         //   или эмодзи
  TRAIT_GAP_PX: 3,          //   зазор до имени
  TRAIT_CUBE_PX: 64,        // на кубике-категории под подчёркиванием: эмодзи (px текстуры 256), точка — диаметром 0.8 от него
  WIN_SAMPLES: 3,           // экран победы: под каждой категорией — столько её картинок (Picto) / слов (Word)
  // механики на уровнях-знакомствах (spec.intro) — первый ход вместе (T3.10)
  MECH_PULSE_MS: 1200,      // после GOT IT и падения фигуры: пульс на кубиках механики, потом рука на соседе и тост
  MECH_PULSE2_MS: 1000,     // вторая и третья встреча механики: пульс на старте, без текста
  MECH_MEET_MAX: 3,         //   сколько встреч помнить (знакомство + две)
  REVEAL_TAG_IN_MS: 300,    // первое открытие «?»: «Revealed!» поднимается над кубиком за 300 мс
  REVEAL_TAG_MS: 1200,      //   и висит всего столько (300 мс не прочесть — подъём 300, дальше держится и тает)
  // бустеры по уровням (T3.9, решение 1): до уровня открытия — серая таблетка с замком «Lv N», на нём — пульс, рука и тост,
  // первое использование бесплатно (сейв boostersIntro)
  FREE_REVIVE: true,        // первый ревайв в жизни бесплатный (ключ free_revive удалённого конфига)
  // места показа rewarded — имена SayKit-плейсментов (версия 13.2, Андрей 29.11: «ревайв слот отправлять… ad_rewarded_revive_<слот>»):
  // вторым аргументом showRewarded(onReward, placement) и в adPlace; список для обёртки — release/bot-description.md, README сборки
  AD_PLACES: {
    revive_tray: 'ad_rewarded_revive_tray',             // окно проигрыша: ревайв «+1 TRAY SPACE» за рекламу
    revive_category: 'ad_rewarded_revive_category',     //   ревайв «OPEN A CATEGORY SLOT» за рекламу (главная кнопка или ссылка)
    hint: 'ad_rewarded_hint',                           // бустер Hint пуст, монет на пачку нет — реклама сразу (+BOOSTER_AD_GIVES)
    magnet: 'ad_rewarded_magnet',                       //   то же для Magnet
    shop_hint: 'ad_rewarded_shop_hint',                 // магазин: «▶ watch ad +N Hint»
    shop_magnet: 'ad_rewarded_shop_magnet',             //   «▶ watch ad +N Magnet»
    board_tray: 'ad_rewarded_board_tray',               // закрытое гнездо лотка «▶ AD» на поле
    board_category: 'ad_rewarded_board_category',       // закрытый слот категории «▶ AD» на поле
  },
  INTER_FROM: 15,           // межуровневая реклама — с победы на этом уровне (номер с 1; ключ inter_start_level, Андрей 29.10)
  INTER_ON_RETRY: true,     //   и на RESTART LEVEL после проигрыша с того же уровня (ключ inter_on_retry)
  HINT_FROM: 2,             // Hint открывается на уровне 3 (номер уровня с нуля)
  MAGNET_FROM: 4,           // Magnet — на уровне 5 (замок — по прогрессу: max(уровень, save.maxLevel))
  BOOST_HAND_LEVELS: 2,     //   рука и тост знакомства — на стольких уровнях (открытия и следующем; сейв boostersHand), дальше
                            //   до траты бесплатного заряда — только пульс и «FREE» на кнопке
  BOOST_TOAST_GAP_PX: 4,    //   рука над кнопкой — пальцем вниз, сверху; тост знакомства поднят над её верхом (с нажатием) на столько
  // лупа по удержанию (U1 п.3, урок lesson-tap-hold-gap): одна граница — отпустил до появления лупы = тап, сколько бы ни держал
  TAP_SLOP_PX: 10,          // палец сдвинулся дальше — это вращение (тапа не будет, лупа прячется)
  LOUPE_MS: 600,            // удержание на кубике столько — над пальцем плашка; отпускание после неё — не ход. 600, а не 450:
                            //   медленный тап на телефоне длится 300–550 мс и обязан быть ходом (урок tap-hold-gap)
  LOUPE_RING_MS: 180,       //   кольцо прогресса вокруг пальца — с этого момента (раньше быстрый тап мигал бы кольцом)
  LOUPE_RING_PX: 64,        //   диаметр кольца
  LOUPE_WORD_PX: 28,        //   кегль слова на плашке
  LOUPE_PIC_PX: 64,         //   картинка (Picto)
  LOUPE_NAME_PX: 16,        //   и её имя под ней
  LOUPE_LIFT_PX: 44,        //   низ плашки — выше точки касания на столько (палец не закрывает)
  LOUPE_EDGE_PX: 8,         //   плашка не ближе этого к краям кадра
  LOUPE_TAIL_PX: 14,        //   хвостик к пальцу — не ближе этого к краю плашки (не на скруглении)
  // камера (U3, U11, решение 5). Поворот фигуры — только вид: ядро, уровни и соседство те же
  UPRIGHT_ASPECT: 1.6,      // фигура шире этого (ширина / высота проекции в стартовом ракурсе) стартует стоя: поворот на 90°
  DEEP_VIEW_YAWS: [0.62, -0.62, 0.8, -0.8],   // глубокий уровень (v3): стартовый yaw — первый из этих (и тех же сзади), где видны все
  DEEP_SEEN_Z: 0.35,                //   открытые категории (deepStartView); «видна» — свободная грань смотрит на камеру хотя бы так (косинус)
                            //   вокруг оси решётки, ближайшей к оси взгляда (uprightTurn); подписи при этом читаются прямо
  CAM_FIT_MS: 450,          // после закрытия категории камера за столько подгоняется по рамке живых кубиков (только ближе)
  CAM_FIT_MAX: 1.6,         //   и не ближе стольких стартовых масштабов; центр вращения — середина рамки живых
  CAM_FIT_YAWS: 8,          //   рамка берётся по стольким поворотам yaw при текущем наклоне: покрутил — кубики не за краем
  CAM_HOME_MS: 400,         // двойной тап по сукну — стартовый ракурс (и масштаб подгонки) за столько
  DOUBLE_TAP_MS: 350,       //   два тапа по пустому полю (между отпусканиями) не дальше этого по времени
  DOUBLE_TAP_PX: 32,        //   и по месту
  STICK_FADE_MS: 120,       // подписи верхних/нижних граней поворачиваются к верху экрана шагом 90° (U11) — кроссфейд (запасной путь)
  STICK_ANIM: 'rotate',     // смена верха подписи (версия 13.2, Андрей 29.11: «не резко, а с анимацией»): 'rotate' — наклейка
                            //   поворачивается в плоскости грани кратчайшим путём (90° / 180°); 'fade' — прежний кроссфейд STICK_FADE_MS
  STICK_ROT_MS: 250,        //   поворот за столько, мягкое замедление (stickEase)
  STICK_ROT_OVER: 0.06,     //   «дотяг»: перелёт за конечный угол на такую долю поворота (90° → ~5°) и один возврат, без дребезга
  STICK_HYST: 0.12,         //   новая сторона должна быть лучше текущей на столько (скалярное произведение), иначе не дёргать
  CAM_PAD: 0.62,            // полкубика с запасом вокруг центра кубика при расчёте рамки проекции (fitCamera, fitNeed, projBox)
  CAM_FIT_EPS: 0.01,        // подгонка ближе текущего zoom меньше чем на столько — не трогать камеру (без микродвижений)
  SPIN_END_S: 1.5,          // инерция вращения гаснет через столько секунд (выбег уже < 0,1 %; подписи считаются по пределу)
  // тревога лотка в два шага (T3.8, F3.11): одно свободное гнездо — золотая обводка, мест нет — красная и «удар сердца»
  ALARM_LAST_MS: 1200,      // одно место: период золотого пульса обводки лотка, без звука (CSS --alarm-last)
  ALARM_FULL_MS: 600,       // мест нет: период красного пульса (CSS --alarm-full), при входе — «удар сердца»
  HEART_HZ: 70,             //   «удар сердца» — два низких тона этой частоты (треугольник: на динамике телефона слышны гармоники)
  HEART_GAP_MS: 170,        //   второй тон позже первого на столько
  ALARM_GUIDE_LEVELS: 10,   // на уровнях 1–10 при входе в тревогу — контур на категории, к которой подходит больше всего из лотка,
  ALARM_HINT_MS: 2400,      //   на столько, и тост «Tray almost full! Open FRUITS»
  ALARM_TOAST_MS: 6000,     //   тост тревоги держится до хода, но не дольше (версия 13: был обычный 2,5 с — его затирала подсказка очереди)
  TRAY_FLASH_MS: 350,       // мест нет: pointerdown по кубику, который уйдёт в лоток (тап проиграет), — лоток вспыхивает красным
  // звук мелодией (F3.7): сбор и закрытие в одной тональности, нарастание к концу уровня
  PENTA_STEPS: [0, 2, 4, 7, 9, 12, 14, 16, 19],   // мажорная пентатоника, полутоны от PITCH_C5: n-й сбор категории — n-я ступень
                            //   (с нуля; 9 ступеней — 8 слов категории идут вверх без обрыва: …C6 D6 E6 G6)
  PITCH_C5: 523.25,         //   Гц, до второй октавы (C5); категория из 5 слов кончается на C6 — «разрешение»
  COMPLETE_STEP: 2,         // аккорд закрытия (C-E-G-C от C5) выше на столько полутонов на каждую уже закрытую категорию уровня
  SFX_DETUNE: 0.03,         // тап и вжух: случайная расстройка ±3 % (генератор mulberry32, не Math.random)
  SFX_VOL_JIT: 0.15,        //   и громкость ±15 % — одинаковый тап не утомляет
  WHOOSH_GAIN: 0.6,         // вжух полёта тише на 40 %
  TOK_MS: 25,               // фишка в лотке — деревянный «ток»: два шумовых щелчка по 25 мс
  TOK_HZ: 900,              //   полоса шума
  TOK_GAP_MS: 55,           //   второй щелчок позже первого
  // магнит и бейджи бустеров (F3.12)
  MAGNET_SWING_MS: 300,     // иконка магнита качается
  MAGNET_LIFT_M: 0.25,      // притянутый кубик сперва приподнимается вверх по экрану (верх вида V.upAx) на 0,25 м
  MAGNET_LIFT_MS: 120,      //   и дрожит столько, потом лопается и летит
  MAGNET_SHAKE_M: 0.03,     //   амплитуда дрожи, м
  MAGNET_TRAIL_MS: 260,     //   золотой след дуги на #fx2d: каждая точка гаснет за столько
  MAGNET_TRAIL_LAG_MS: 60,  //   и загорается позже на столько — уже за фишкой, не поверх неё (#fx2d выше слоя фишек)
  BADGE_POP: 1.25,          // счётчик бустера при изменении — 1 → 1.25 → 1
  BADGE_POP_MS: 200,        //   за столько
  GIFT_FLY_MS: 600,         // «+2» за рекламу летит из центра экрана в бейдж
  // раскрытие группы (F4) и приземление фишки (F3.6)
  RIBBON_MS: 900,           // закрыта категория — золотая лента у верха поля держится столько (с въездом), потом улетает в монету
  RIBBON_IN_MS: 180,        //   въезд слева
  RIBBON_CHIP_MS: 60,       //   мини-фишки её слов/картинок появляются по одной через столько, каждая со ступенью звона
  RIBBON_READ_MS: 300,      //   после последней мини-фишки лента держится не меньше (длинная категория — дольше RIBBON_MS)
  RIBBON_FLY_MS: 320,       //   полёт ленты в монету уровня
  COIN_BOUNCE_MS: 380,      //   монета подпрыгивает, когда лента долетела
  DIVE_FROM: 0.75,          // фишка в билетик «ныряет» на последних 25 % полёта:
  DIVE_SCALE: 0.55,         //   масштаб 1 → 0.55 и прозрачность 1 → 0
  PIP_POP: 1.8,             // новое деление билетика выпрыгивает 1 → 1.8 → 1
  PIP_POP_MS: 220,          //   за столько, с золотым свечением
  // финал уровня (F3.8, U9, задача 17). Отсчёт — от закрытия последней категории; окно победы — через CFG.WIN_DELAY_MS
  WIN_FANFARE_MS: 1200,     // последняя категория: вместо ленты, похвалы и аккорда — фанфара «LEVEL CLEAR!» (fanfarePlan)
  WIN_LAST_FLY: 1.6,        //   последний полёт фишки медленнее во столько раз
  WIN_CAM_MS: 500,          //   камера — в стартовый ракурс и масштаб всей фигуры (сдвиг и подгонка сброшены)
  WIN_SIL_AT_MS: 120,       //   силуэт фигуры возвращается золотыми полупрозрачными кубиками с этого момента
  WIN_SIL_WAVE_MS: 500,     //   волной снизу вверх (как вход уровня) — вся волна столько
  WIN_SIL_DROP_MS: 260,     //   падение одного кубика волны
  WIN_SIL_DROP_M: 1.2,      //   с высоты, м (вверх по виду, V.upAx)
  WIN_SIL_ALPHA: 1,         //   непрозрачность кубика силуэта: версия 13 (аудит D3) — плотное золото (было 0,78 — «желе» с грязными перекрытиями)
  WIN_SIL_GLOW: 0.3,        //   собственное свечение кубика силуэта (плотному золоту с металлом хватает меньше, чем полупрозрачному 0,5)
  WIN_GLINT_MS: 400,        //   силуэт встал — по нему диагональный блик (по экрану: слева сверху вправо вниз) и «{SHAPE} ✓»
  WIN_GLINT_W: 0.22,        //   полуширина полосы блика (доля диагонали)
  WIN_GLINT_GAIN: 1.6,      //   свечение кубика в центре полосы
  WIN_BURST_N: 90,          //   тогда же — залп конфетти из центра поля (дождь сверху — с начала финала)
  WIN_CARD_POP: [0.8, 1.04],//   карточка победы: отскок 0.8 → 1.04 → 1 (easeOutBack)
  WIN_CARD_POP_MS: 320,     //   за столько
  WIN_CHIP_MS: 90,          //   чипы категорий появляются по одному через столько, каждый со звоном следующей ступени
  WIN_NEXT_MS: 500,         //   NEXT LEVEL — через столько, потом «дышит» 1.0 ↔ WIN_BREATHE
  WIN_BREATHE: 1.03,
  WIN_BREATHE_MS: 1400,     //   период «дыхания»
  WIN_SIL_PX: 64,           //   мини-силуэт фигуры в заголовке карточки — не больше стольких px по большей стороне
  WIN_CARD_CAM_CAP: 0.75,   //   карточка победы — у верха; камера кладёт силуэт под неё (сверху отдаётся не больше этой доли поля)
  ENTRY_STALE_MS: 250,      // PLAY / GOT IT при moves = 0: волна входа прошла раньше столько (за меню, за карточкой) — заново (F3.14)
  // механики читаются (F3.9, F3.10, задача 18): причина и следствие — в разных кадрах
  MECH_LAG_MS: 120,         // лёд тает и «?» открывается через столько после «лопания» соседа, который их освободил
  THAW_FLASH_MS: 80,        //   лёд: сперва белая вспышка-трещина оболочки (emissive) столько,
  THAW_FLASH_GLOW: 2,       //     яркость вспышки в пике (белое свечение оболочки)
  THAW_GROW: 1.2,           //   потом оболочка раздувается 1 → 1.2 и гаснет до CFG.THAW_MS
  THAW_SHARDS: 12,          //   голубых осколков (было 8)
  THAW_SHARD_SCALE: 1.4,    //   и они крупнее осколков ящика во столько раз
  THAW_SHARD_OUT: 0.6,      //   и вылетают с оболочки (м от центра кубика по направлению полёта) — из середины их закрыл бы сам кубик
  REVEAL_SPARKS: 16,        //   «?»: золотые искры на #fx2d в точке кубика в начале открытия (CFG.REVEAL_MS)
  BLIND_FLIP_AT: 0.35,      // тап вслепую: фишка вылетает с лицом «?» и на 35 % полёта переворачивается (scaleX 1 → 0 → 1)
  BLIND_FLIP_MS: 120,       //   за столько; в лоток — мягкое двухнотное «уп-с»
  // чистая серия (раздел 4 аудита, задача 18): только награда, без штрафа
  STREAK_FROM: 3,           // столько фишек подряд в открытую категорию (своим ходом; магнит серию не трогает) — огонёк «×N» на
                            //   билетике, звон сбора идёт вверх через границы категорий
  STREAK_COMBO: 5,          //   на каждой кратной стольким фишке — мини-похвала «Combo!»
  STREAK_LOOP_STEP: 3,      //   звон серии дошёл до верхней ступени (G6) — дальше с G5 (октавой ниже) и снова вверх, по кругу
  // мета (волна 4, задача 19): монеты за уровень, звезда «Perfect», магазин бустеров
  COINS_WIN: 10,            // монет за победу
  COINS_BAND: { mid: 3, hard: 5 },   //   надбавка по полосе сложности уровня (spec.band); остальные полосы — без неё
  COINS_PERFECT: 10,        //   Perfect (без бустеров, ревайва и рекламы на уровне) — ещё столько и звезда уровня
  COINS_REPLAY: 2,          //   повтор уже пройденного уровня (сетка, Unlock all) — только столько, без надбавок и бонуса Perfect
  SHOP_PRICE: { hint: 40, magnet: 60 },   // магазин: пачка бустера стоит столько монет
  SHOP_PACK: 3,             //   в пачке столько зарядов
  WIN_REWARD_MS: 150,       // лист победы: строка награды (+монеты, звезда) — через столько после последнего чипа категорий
  COIN_FLY_DELAY_MS: 250,   //   монеты взлетают из строки награды через столько после её появления
  COIN_FLY_N: 6,            //   столько монеток летит в счётчик шапки (счётчик досчитывает по прилёту каждой)
  COIN_FLY_MS: 560,         //   полёт одной монетки
  COIN_FLY_STAGGER_MS: 70,  //   следующая — позже на столько
  // альбом фигур (волна 4, задача 20): 65 наклеек-силуэтов (фигуры линейки); на победе мини-силуэт листа «вклеивается»
  ALBUM_SIL_PX: 48,         // наклейка в альбоме — не больше стольких px по большей стороне (над ней — полоска под «×N»)
  ALBUM_COLS: 4,            //   колонок в сетке альбома
  STICKER_MS: 420,          // лист победы: мини-силуэт прилетает наклейкой (крупнее и с поворотом → на место) за столько
  STICKER_TILT_DEG: -6,     //   и остаётся чуть повёрнутым, как наклейка
  // карта глав (волна 4, задача 21): экран «Levels» — главы по 20 уровней, вертикальная дорожка узлов
  MAP_CHAPTER: 10,          // уровней в главе (линейка v2 на 50 уровней — 5 глав)
  MAP_NODE_PX: 48,          //   узел дорожки — квадрат со скруглением, сторона (зона касания ≥ 44 px)
  MAP_STEP_PX: 58,          //   шаг дорожки по вертикали: ≥ узла + 8 px — соседи и их бейджи ✓/звезда (выступают на 5–7 px) не перекрываются
  MAP_PAD_PX: 34,           //   отступ первого узла от верха дорожки главы (центр узла)
  MAP_WAVE: [50, 70, 82, 70, 50, 30, 18, 30],   //   центр узла по горизонтали, % ширины дорожки: змейка с периодом 8
  MAP_FOCUS: 0.7,           //   прокрутка: текущий узел — на этой доле высоты окна карты (выше — пройденное, ворота, звёзды)
  // ежедневный пазл (волна 4, задача 22)
  META_TOAST_MS: 1600,      // тост поверх окна (закрытый узел карты, закрытый ежедневный пазл)
  DAILY_UNLOCK: 20,         // ежедневный пазл открывается, когда пройдено столько уровней линейки (save.maxLevel ≥ этого)
  DAILY_COINS: 20,          // награда за первую победу дня (повтор того же дня — без награды)
  DAILY_FROM: 20,           //   шаблон уровня дня — из линейки с этого номера (с нуля) до конца: уровни 21+ (линейка v2 — 21–50)
  DAILY_SEED0: 300000,      //   сид раскладки дня: DAILY_SEED0 + случайное < DAILY_SEED_SPAN (mulberry32 от даты)
  DAILY_SEED_SPAN: 900000,
  DAILY_TRIES: 8,           //   генератор не нашёл раскладку по сиду — следующий сид (+DAILY_SEED_STEP), не больше стольких раз
  DAILY_SEED_STEP: 104729,
  DAILY_SIL_PX: 76,         // экран дня: силуэт фигуры дня — не больше стольких px
  // Лаборатория геймплея (PRT-26, 29.11). Двусторонний кубик: сторона A — тёплая (персик), B — холодная (сирень); оба отличимы от золота
  // категорий и голубого льда; edge — кромка плашки, top / bot — градиент, mark — метка (A — треугольник, B — кружок и пунктир, duoMark).
  DUO_A: { edge: '#d2603a', top: '#ffdcc6', bot: '#ffac82', mark: '#c4472a' },
  DUO_B: { edge: '#6c6ad6', top: '#e8e7ff', bot: '#bdbaf8', mark: '#5652c8' },
  DUO_MARK_PX: 40,          //   размер метки стороны, px текстуры 256
  DUO_FLIP_MS: 380,
  DUO_FACE_S: 0.6,          //   у стороны двустороннего точка на экране — центр грани; размер для руки и кольца — эта доля кубика         //   переворот: кубик поворачивается на 180° вокруг вертикали, на середине все грани — второе слово
  DUO_INTRO: 'Each color is a different word \u2014 tap the side you need',   // тост знакомства (рука — на нужной стороне)
  // скрытая тема: тост на старте уровня со «???» (разово за сеанс), открытие имени — подскок билетика с искрами
  THEME_TIP: themeTip(CFG.THEME_REVEAL),   // тост скрытой темы (знакомство — с рукой на «???»); ключ hidden_reveal_after меняет число
  THEME_SPARKS: 26,
  // босс: заставка «Part 2» — первая фигура улетает (PART_OUT_MS), потом падает вторая; всего PART_MS до ввода
  PART_OUT_MS: 650, PART_MS: 1500,
  BOSS_TIP: 'Boss: two shapes in a row \u2014 the tray and categories carry over',
  // --- версия 13: улучшения по аудиту 29.11 (PRT-26, Андрей: «все 10 задач делаем») ---
  // свет (аудит A1): полусфера с тёмным низом в цвет сукна, направленный сильнее, заполняющий слабее — грани разведены по яркости
  // версия 13.1 (Андрей 29.11 с телефона: «кажется, что стало темнее»): светлее v12 — полусфера 2,1 со светлым низом, направленный 1,9,
  // заполняющий 0,45; верх светлее переда, бока — на 1–3 % темнее переда (замер qa/v131-bright.js). Было в v13: 1,7 / 0x7d9f93 / 2,25 / 0,34
  LIGHT13: { hemi: 2.1, ground: 0xc4d6cf, key: 1.9, fill: 0.45, bone: 0xfffaf0, gold: 0xf6b833 },
  ICE_RIM: 0.9,             // лёд (A3): плотность края блока по углу взгляда (грань анфас — почти прозрачна, скругления и бока — до 0,9)
  // версия 13.1 (Андрей 29.11: «не круто выглядят пустые стороны, пусть слова будут видны»): слово снова на всех гранях, как в v12.
  // true — одна подпись на кубик (v13, labelTick + пустые плашки); код v13 оставлен под флагом
  ONE_LABEL: false,
  LABEL_HYST: 0.16,         // одна подпись на кубик (B1, только при ONE_LABEL): подпись переходит на другую грань, только если та лучше на столько (косинус к камере)
  LABEL_FADE_MS: 160,       //   переход — кроссфейд
  LABEL_FADE_MAX: 12,       //   кроссфейдов за кадр не больше (остальные — сразу): поворот через границу 45° не плодит десятки призраков
  LABEL_STEP_RAD: 0.03,     //   выбор грани пересчитывается, когда фигура повернулась больше чем на столько (или был ход, вход, 250 мс)
  // вес хода (D1): соседи снятого кубика вздрагивают на JOLT_AMP и оседают за JOLT_MS, в точке кубика — DUST_N крошек пыли;
  // фишка — та же наклейка, что на грани (CHIP_STK — доля меньшей стороны гнезда), летит дугой вбок (FLY_BEND × высота пути, до 70 px)
  JOLT_AMP: 0.03, JOLT_MS: 110, DUST_N: 7, CHIP_STK: 1.0, FLY_BEND: 0.16,
  // «Combo!» и закрытие (C2, D2): «Combo!» — над местом сбора на поле COMBO_MS; закрытие категории — на билетике (CLOSE_ON_TICKET:
  // вспышка, похвала над ним PRAISE_TAG_MS, копия улетает в монету уровня за TICKET_FLY_MS после TICKET_FLY_AT); false — прежняя лента
  COMBO_MS: 600, CLOSE_ON_TICKET: true, PRAISE_TAG_MS: 850, TICKET_FLY_MS: 380, TICKET_FLY_AT: 110,
  // звук (G1): тихая фоновая петля синтезом (musicLoop) — темп MUSIC_BPM, громкость MUSIC_GAIN в общую шину, вход/выход за MUSIC_FADE_S;
  // снятие кубика — щелчок кости (шум полосой TAP_CLICK_HZ поверх короткого тона), отдельные переключатели музыки и звуков (save.musicOff / muted)
  MUSIC_BPM: 66, MUSIC_GAIN: 0.55, MUSIC_FADE_S: 0.6, TAP_CLICK_HZ: 2000,
  WIN_SIDE_N: 70,           // финал (D3): залп конфетти с каждого бока поля в начале финала (второй — WIN_BURST_N на два бока, когда силуэт встал)
};

// Звон сбора (F3.7): n-й сбор категории (1 — первое слово) — n-я ступень мажорной пентатоники от C5, Гц. n по модулю длины
// лестницы, каждый круг — октавой выше (9 → C6). 0 — тоника (C5); отрицательные — как 0.
function collectPitch(n){
  const S = UI_CFG.PENTA_STEPS, k = Math.max(0, Math.floor(n) || 0);
  return UI_CFG.PITCH_C5 * Math.pow(2, (S[k % S.length] + 12 * Math.floor(k / S.length)) / 12);
}
// Чистая серия (раздел 4 аудита, задача 18): фишка в открытую категорию ('collect') +1, ход в лоток ('buffer') — тихий сброс в 0;
// закрытие категории и прочие шаги (карточка в слот, разбор лотка, лёд, загадка…) серию не трогают.
function streakStep(n, kind){
  n = Math.max(0, n | 0);
  return kind === 'collect' ? n + 1 : kind === 'buffer' ? 0 : n;
}
// Ступень звона сбора (n — какое по счёту слово категории, prev — ступень прошлого звона, streak — серия после этого хода):
// вне серии — n-я ступень (collectPitch); в серии от STREAK_FROM — следующая за прошлой, не ниже своей, через границы
// категорий; после верхней ступени лестницы (PENTA_STEPS, G6) — STREAK_LOOP_STEP (G5, октавой ниже) и снова вверх по кругу.
function chimeStep(n, prev, streak){
  const U = UI_CFG, top = U.PENTA_STEPS.length - 1;
  if (!(streak >= U.STREAK_FROM)) return n;
  if ((prev | 0) >= top) return U.STREAK_LOOP_STEP;
  return Math.min(top, Math.max(n, (prev | 0) + 1));
}
// Таяние льда (F3.9, задача 18), ms — от начала таяния: вспышка-трещина 1 → 0 за THAW_FLASH_MS, потом оболочка 1 → THAW_GROW
// и непрозрачность 1 → 0 к CFG.THAW_MS; done — оболочку убрать. До начала (ms < 0) — оболочка как была.
function thawFx(ms){
  const U = UI_CFG, T = CFG.THAW_MS, F = U.THAW_FLASH_MS;
  if (ms < 0) return { flash: 0, scale: 1, alpha: 1, done: false };
  if (ms >= T) return { flash: 0, scale: U.THAW_GROW, alpha: 0, done: true };
  if (ms < F) return { flash: 1 - ms / F, scale: 1, alpha: 1, done: false };
  const q = (ms - F) / (T - F);
  return { flash: 0, scale: 1 + (U.THAW_GROW - 1) * q, alpha: 1 - q, done: false };
}
// Переворот фишки тапа вслепую (F3.10), ms — от начала переворота (BLIND_FLIP_AT полёта): первая половина BLIND_FLIP_MS —
// scaleX 1 → 0 с лицом «?», вторая — 0 → 1 уже с настоящим содержимым (real).
function blindFlip(ms){
  const h = UI_CFG.BLIND_FLIP_MS / 2;
  if (ms < 0) return { sx: 1, real: false };
  if (ms >= 2 * h) return { sx: 1, real: true };
  return ms < h ? { sx: 1 - ms / h, real: false } : { sx: (ms - h) / h, real: true };
}
// Аккорд закрытия категории (F3.7): C-E-G-C от C5, i-я закрытая категория уровня (с нуля) — выше на COMPLETE_STEP × i полутонов.
function completePitch(i){
  const up = Math.pow(2, UI_CFG.COMPLETE_STEP * Math.max(0, i || 0) / 12);
  return [0, 4, 7, 12].map(st => UI_CFG.PITCH_C5 * Math.pow(2, st / 12) * up);
}
// Разброс тапа и вжуха (F3.7): { rate, gain } — множители частоты (±SFX_DETUNE) и громкости (±SFX_VOL_JIT); r — генератор
// mulberry32 (оболочка сеет его от счётчика времени — без Math.random).
function sfxJitter(r){
  const U = UI_CFG;
  return { rate: +(1 + U.SFX_DETUNE * (2 * r() - 1)).toFixed(6), gain: +(1 + U.SFX_VOL_JIT * (2 * r() - 1)).toFixed(6) };
}
// Лестница похвал (F3.13): i-я закрытая категория уровня (с нуля) из K — «Nice!» на первой, «Brilliant!» на предпоследней
// (и на последней, пока её не заменила фанфара победы), «Great!» между.
function praiseWord(i, K){
  if (i >= K - 2 && (i > 0 || K < 2)) return 'Brilliant!';
  return i === 0 ? 'Nice!' : 'Great!';
}

// Раскрытие группы (F4): план ленты из n мини-фишек, мс от её начала — chipAt[k] (k-я появляется), flyAt (улетает в монету),
// endAt (долетела). Держится не меньше RIBBON_MS и не меньше RIBBON_READ_MS после последней фишки.
function ribbonPlan(n){
  const U = UI_CFG, chipAt = Array.from({ length: Math.max(0, n) }, (_, k) => U.RIBBON_IN_MS + k * U.RIBBON_CHIP_MS);
  const flyAt = Math.max(U.RIBBON_MS, n ? chipAt[n - 1] + U.RIBBON_READ_MS : 0);
  return { chipAt, flyAt, endAt: flyAt + U.RIBBON_FLY_MS };
}
// Мини-фишки ленты: слова категории cat уровня L — сначала в порядке сбора (order — номера плиток, чужие пропускаются),
// остальные по номеру плитки.
function ribbonItems(L, cat, order){
  const mine = L.tiles.filter(t => t.kind === 'word' && t.cat === cat).map(t => t.id), set = new Set(mine);
  const first = []; for (const id of order || []) if (set.has(id) && !first.includes(id)) first.push(id);
  return first.concat(mine.filter(id => !first.includes(id)));
}
// Фишка «ныряет» в билетик (F3.6): k — доля полёта 0…1 → { scale, alpha }: до DIVE_FROM целиком, дальше масштаб 1 → DIVE_SCALE
// и прозрачность 1 → 0.
function diveScale(k){
  const U = UI_CFG, q = Math.max(0, Math.min(1, (k - U.DIVE_FROM) / (1 - U.DIVE_FROM)));
  return { scale: 1 + (U.DIVE_SCALE - 1) * q, alpha: 1 - q };
}

// Финал уровня (F3.8, задача 17): план от закрытия последней категории, мс. Силуэт возвращается волной [silAt, silEnd]
// (spread — разброс старта кубиков по высоте: последний ложится к концу волны), потом блик и «{SHAPE} ✓» и залп конфетти,
// окно победы — cardAt (CFG.WIN_DELAY_MS).
function winPlan(){
  const U = UI_CFG, silAt = U.WIN_SIL_AT_MS, silEnd = silAt + U.WIN_SIL_WAVE_MS;
  return { silAt, silEnd, spread: U.WIN_SIL_WAVE_MS - U.WIN_SIL_DROP_MS, glintAt: silEnd, glintEnd: silEnd + U.WIN_GLINT_MS,
    shapeAt: silEnd, burstAt: silEnd, cardAt: CFG.WIN_DELAY_MS };
}
// Карточка победы: n чипов категорий — k-й появляется в chipAt[k] мс от открытия, NEXT LEVEL — в nextAt.
function winCardPlan(n){
  const U = UI_CFG;
  return { chipAt: Array.from({ length: Math.max(0, n) }, (_, k) => k * U.WIN_CHIP_MS), nextAt: U.WIN_NEXT_MS };
}
// Блик по силуэту: d — место кубика на экранной диагонали (0 — слева сверху, 1 — справа снизу), k — доля блика 0…1 →
// яркость 0…1. Полоса полушириной WIN_GLINT_W входит из-за края и уходит за край.
function glintAmt(d, k){
  const W = UI_CFG.WIN_GLINT_W, p = -W + k * (1 + 2 * W);
  return Math.max(0, 1 - Math.abs(d - p) / W);
}
// Фанфара «LEVEL CLEAR!» (F3.8): аккорд C-E-G от C5 сразу (лёгкое арпеджио), восходящий блеск C6-E6-G6-C7, низкое C3 —
// последним, до конца WIN_FANFARE_MS. → [{ f Гц, at с, dur с, type, peak }].
function fanfarePlan(){
  const C5 = UI_CFG.PITCH_C5, st = (n) => C5 * Math.pow(2, n / 12), end = UI_CFG.WIN_FANFARE_MS / 1000, out = [];
  [0, 4, 7].forEach((n, k) => out.push({ f: st(n), at: k * 0.03, dur: 0.85, type: 'triangle', peak: 0.13 }));
  [12, 16, 19, 24].forEach((n, k) => out.push({ f: st(n), at: 0.18 + k * 0.08, dur: 0.22, type: 'sine', peak: 0.06 }));
  out.push({ f: st(-24), at: 0.5, dur: end - 0.5, type: 'triangle', peak: 0.24 });
  return out;
}
// Силуэт фигуры анфас (U9): кубики (tiles) и ящики (crates) уровня в кадре «стоя» (M — поворот стоя V.preM, решение 5) спроецированы
// вдоль взгляда: по клетке экрана — ближний к камере ('#' кубик, 'X' ящик), '.' — пусто. → { w, h, rows } (строки сверху вниз).
function silhouetteGrid(tiles, crates, M){
  const P = [];
  for (const t of tiles || []) P.push(mulMV(M, [t.x, t.y, t.z]).concat(0));
  for (const c of crates || []) P.push(mulMV(M, [c.x, c.y, c.z]).concat(1));
  if (!P.length) return { w: 0, h: 0, rows: [] };
  const x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1]));
  const w = x1 - x0 + 1, h = y1 - y0 + 1, front = new Map();
  for (const p of P){ const key = (p[0] - x0) + ',' + (y1 - p[1]), f = front.get(key); if (!f || p[2] > f.z) front.set(key, { z: p[2], crate: p[3] }); }
  const rows = [];
  for (let r = 0; r < h; r++){ let s = ''; for (let c = 0; c < w; c++){ const f = front.get(c + ',' + r); s += !f ? '.' : f.crate ? 'X' : '#'; } rows.push(s); }
  return { w, h, rows };
}
// Мини-силуэт для карточки победы: SVG, клетка — квадрат 9×9 в шаге 10 (class t — кубик, x — ящик; цвета — CSS .wsil),
// большая сторона — px. Пустая сетка — ''.
function silhouetteSVG(g, px){
  if (!g || !g.w || !g.h) return '';
  const k = px / Math.max(g.w, g.h), W = +(g.w * k).toFixed(1), H = +(g.h * k).toFixed(1);
  let r = '';
  g.rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') r += '<rect x="' + (x * 10) + '" y="' + (y * 10) + '" width="9" height="9" rx="2" class="' + (row[x] === 'X' ? 'x' : 't') + '"/>'; });
  return '<svg class="wsil" viewBox="0 0 ' + g.w * 10 + ' ' + g.h * 10 + '" width="' + W + '" height="' + H + '" aria-hidden="true">' + r + '</svg>';
}

// Склейка одинаковых звуков: { delayMs, gain } для звука name в момент t (мс). last — изменяемая память {name: {t, k}}.
// Окно скользит от предыдущего такого же звука: три ящика в одну миллисекунду → 0 / 45 / 90 мс, громкость 1 / 0.6 / 0.36;
// k упирается в SFX_MERGE_MAX (дальше — 135 мс и 0.216).
// Фоновая петля (версия 13, аудит G1; PROTO-BASE §8 — без файлов): круг 8 тактов по 4 доли, гармония C – Am – F – G дважды
// (во втором круге последний такт — G с секстой, чтобы петля не звучала «квадратно»), маримба — ломаный аккорд восьмыми октавой
// выше (сильные доли громче), бас — основной тон на первой доле. → [{ beat, f, dur (доли), kind: 'mar' | 'bass', peak }], по beat.
function musicLoop(){
  const CH = [[261.63, 329.63, 392.0], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66]];
  const ARP = [0, 1, 2, 1, 0, 2, 1, 2], out = [];
  for (let bar = 0; bar < 8; bar++){
    const ch = bar === 7 ? [196.0, 246.94, 329.63] : CH[bar % 4];
    out.push({ beat: bar * 4, f: ch[0] / 2, dur: 3, kind: 'bass', peak: 0.075 });
    for (let k = 0; k < 8; k++){
      if (bar % 2 === 1 && k === 7) continue;          // вдох в конце каждого второго такта
      out.push({ beat: bar * 4 + k / 2, f: ch[ARP[k]] * 2, dur: 1.5, kind: 'mar', peak: k % 2 ? 0.032 : 0.05 });
    }
  }
  return out.sort((a, b) => a.beat - b.beat);
}
function soundGate(t, name, last){
  const p = last[name], k = p && t - p.t < UI_CFG.SFX_MERGE_MS ? Math.min(UI_CFG.SFX_MERGE_MAX, p.k + 1) : 0;
  last[name] = { t, k };
  return { delayMs: UI_CFG.SFX_MERGE_STEP_MS * k, gain: Math.pow(UI_CFG.SFX_MERGE_GAIN, k) };
}

// Чем отвечать рукой: env = { vibrate: есть navigator.vibrate, switchAttr: 'switch' in HTMLInputElement.prototype, ua }.
function hapticMode(env){
  env = env || {};
  if (env.vibrate) return 'vibrate';
  const m = /\b(?:iPhone|CPU) OS (\d+)_/.exec(env.ua || '');
  if (env.switchAttr || (m && +m[1] >= UI_CFG.HAPTIC_IOS_MIN)) return 'ios';
  return 'none';
}

// План отклика на событие kind в режиме mode. phase: 'event' — в момент эффекта (анимация, rAF), 'gesture' — внутри
// обработчика касания (iOS даёт тик только там). null — ничего не делать.
function hapticPlan(kind, mode, phase){
  const h = UI_CFG.HAPTIC[kind];
  if (!h) return null;
  if (mode === 'vibrate' && phase === 'event' && h.vib) return { vibrate: h.vib, ticks: 0, gapMs: 0 };
  if (mode === 'ios' && phase === 'gesture' && h.ticks) return { vibrate: null, ticks: h.ticks, gapMs: h.gap || 0 };
  return null;
}

// Лоток почти полон: свободно не больше одного гнезда, и в нём уже что-то лежит.
function trayDanger(s){ return s.bufCap - s.buffer.length <= 1 && s.buffer.length > 0; }

// Шаг тревоги лотка (T3.8, F3.11): 'last' — свободно одно гнездо, 'full' — мест нет; null — спокойно (и пустой лоток).
// Тревога любого шага ⇔ trayDanger.
function trayAlarm(s){
  if (!s.buffer.length) return null;
  const free = s.bufCap - s.buffer.length;
  return free <= 0 ? 'full' : free === 1 ? 'last' : null;
}
// Куда звать при тревоге: золотой кубик, который можно тапнуть прямо в свободный слот, — тот, к которому подходит больше
// всего элементов из лотка (при равенстве — по moveScore, потом по номеру). Нет свободного слота, таких кубиков или ни один
// не забирает ничего из лотка — −1 (без контура).
function alarmCat(s){
  if (s.lost || freeSlot(s) < 0) return -1;
  const tiles = s.L.tiles, cnt = (cat) => s.buffer.filter(id => tiles[id].kind === 'word' && tiles[id].cat === cat).length;
  const c = legalMoves(s).filter(i => tiles[i].kind === 'cat' && !s.hidden[i]).map(i => ({ i, n: cnt(tiles[i].cat), sc: moveScore(s, i) }))
    .filter(x => x.n > 0).sort((a, b) => b.n - a.n || b.sc - a.sc || a.i - b.i);
  return c.length ? c[0].i : -1;
}
// Тап по кубику id проиграет: он сам или его напарник по цепи не помещается в лоток. Закрытый «?» — false (содержимое не выдаём).
function trayLoseTap(s, id){
  if (s.lost || (s.hidden && s.hidden[id]) || !isExposed(s, id)) return false;
  return applyMove(s, id).lost;
}

// Главный исход хода prev → next (steps — журнал applyMove/magnet) для тика в жесте: эффекты придут позже анимацией,
// а тик iOS возможен только сейчас. Победа > проигрыш > закрытие категории > вход в тревогу > сбор; иначе null.
function moveHaptic(prev, next, steps){
  if (next === prev) return null;
  if (isWin(next)) return 'win';
  if (next.lost) return 'lose';
  if (steps.some(st => st.k === 'complete')) return 'complete';
  if (trayDanger(next) && !trayDanger(prev)) return 'danger';
  if (steps.some(st => st.k === 'collect' || st.k === 'bufCollect')) return 'collect';
  return null;
}

// Сколько держать тост: по числу слов (слово — кусок с буквой или цифрой; тире и значки не считаются).
function toastDuration(text){
  const words = String(text || '').split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
  return Math.max(UI_CFG.TOAST_MIN_MS, Math.min(UI_CFG.TOAST_MAX_MS, UI_CFG.TOAST_BASE_MS + UI_CFG.TOAST_WORD_MS * words));
}

// Очередь разовых подсказок (T3.6). seen — память «уже видел» (из сейва), mark(key) — как её записать (по умолчанию seen[key] = 1).
//   push(key, text) — встать в очередь (виденная, висящая или уже стоящая — не встаёт);
//   next(now) — новая подсказка для показа { key, text, until } или null (пока висит текущая — следующая ждёт; истёкшая
//               засчитывается и уступает место);
//   shown(key, now) — подсказку key сняли с экрана в момент now (сама истекла, сбил другой тост, ушли с экрана): провисела
//               ≥ TIP_MIN_SEEN_MS — засчитана (true), иначе возвращается в голову очереди (false);
//   clear() — забыть очередь (новый уровень: неувиденные всплывут снова, когда повод повторится).
function TipQueue(seen, mark){
  seen = seen || {};
  mark = mark || ((k) => { seen[k] = 1; });
  const done = new Set(), queue = [];
  let cur = null;
  const known = (k) => seen[k] || done.has(k) || (cur && cur.key === k) || queue.some(x => x.key === k);
  return {
    push(key, text){ if (!known(key)) queue.push({ key, text }); },
    next(now){
      if (cur && now < cur.until) return null;
      if (cur) this.shown(cur.key, now);
      const q = queue.shift(); if (!q) return null;
      cur = { key: q.key, text: q.text, t0: now, until: now + toastDuration(q.text) };
      return { key: cur.key, text: cur.text, until: cur.until };
    },
    shown(key, now){
      if (!cur || cur.key !== key) return false;
      const c = cur; cur = null;
      if (now - c.t0 >= UI_CFG.TIP_MIN_SEEN_MS){ done.add(key); mark(key); return true; }
      queue.unshift({ key: c.key, text: c.text });
      return false;
    },
    clear(){ queue.length = 0; },
  };
}

// Шаг обучения уровня 1 по состоянию: 'open1' — открыть первую категорию, 'fill' — собрать её, 'open2' — открыть
// следующую, null — обучение кончилось (открыты две категории) или проигрыш. «Открыта» — карточка ушла с поля не в лоток.
function tutorStage(s){
  if (s.lost) return null;
  const opened = s.L.tiles.filter(t => t.kind === 'cat' && !s.alive[t.id] && !s.buffer.includes(t.id)).length;
  const active = s.slots.filter(Boolean).length;
  if (opened === 0) return 'open1';
  if (opened === 1) return active ? 'fill' : 'open2';
  return null;
}
// Кандидаты шага обучения по порядку предпочтения: в 'open1'/'open2' — золотые кубики, в 'fill' — кубики открытой
// категории. prefer(i) (необязательно; оболочка даёт «сколько из 9 экранных точек кубика видно с камеры», true/false тоже
// годятся) — сначала самые видные, при равенстве — по moveScore (дальше — по номеру); без prefer — по moveScore.
function tutorCandidates(s, stage, prefer){
  const fits = stage === 'fill'
    ? (i) => { const t = s.L.tiles[i]; return t.kind === 'word' && s.slots.some(x => x && x.cat === t.cat); }
    : (i) => s.L.tiles[i].kind === 'cat';
  return legalMoves(s).filter(fits).map(m => ({ m, v: prefer ? +prefer(m) : 0, sc: moveScore(s, m) }))
    .sort((a, b) => b.v - a.v || b.sc - a.sc).map(x => x.m);
}
// Цель шага обучения — первый кандидат tutorCandidates; нет подходящих — smartPick.
function tutorTarget(s, stage, prefer){ const c = tutorCandidates(s, stage, prefer); return c.length ? c[0] : smartPick(s); }
// Цель руки/подсказки (T3.2): первый по порядку кандидат, который виден с камеры (isVisible — луч в центр кубика попадает
// в него же); проверка дорогая — после первого видимого дальше не смотрим. Нет видимых — −1 (оболочка доворачивает фигуру).
function pickVisibleTarget(cands, isVisible){ for (const i of cands) if (isVisible(i)) return i; return -1; }
// Годные ходы для подсказки и подмигивания, лучшие первыми: если лучший ход «хороший» (оценка ≥ HINT_GOOD_SCORE — открыть
// категорию или слово в открытую), годны все хорошие; иначе — только равные лучшему (ход в лоток советуем лишь лучший).
function hintCandidates(s){
  const all = legalMoves(s).map(m => ({ m, sc: moveScore(s, m) })).sort((a, b) => b.sc - a.sc);
  if (!all.length) return [];
  const floor = Math.min(all[0].sc, UI_CFG.HINT_GOOD_SCORE);
  return all.filter(x => x.sc >= floor).map(x => x.m);
}
// Ближайший к cur yaw вида 2πk + off: при взгляде на верхнюю/нижнюю грань подписи стоят прямо (F3.4).
function uprightYaw(cur, off){ const P = Math.PI * 2; return off + P * Math.round((cur - off) / P); }
// Пульс подсветки (Hint, шаги с рукой) через ms от начала: 1 → 1 + HINT_PULSE → 1 за HINT_PULSE_MS, по кругу.
function hintScale(ms){ return 1 + UI_CFG.HINT_PULSE * (0.5 - 0.5 * Math.cos(2 * Math.PI * ms / UI_CFG.HINT_PULSE_MS)); }
// Поза руки-указателя в фазе ph (0…1) круга (T3.2). 'tap' — подвод, нажим, отпускание с кольцом от пальца, отвод;
// 'swipe' — прижал, протянул по полю, отпустил (в начале и конце круга бледнее). → { along: −0.5…0.5 — доля протяжки
// (свайп), push: 0…1 — доля отвода HAND_PUSH (нажатие), sc: масштаб, op: непрозрачность, ring: −1 | 0…1 — кольцо }.
function handPose(mode, ph){
  const U = UI_CFG, ease = (q) => q * q * (3 - 2 * q), seg = (a, b) => Math.max(0, Math.min(1, (ph - a) / (b - a)));
  if (mode === 'swipe'){
    const P = U.HAND_SWIPE_PH, sc = U.HAND_SWIPE_SC, o = U.HAND_SWIPE_OP;
    return { along: ease(seg(P.press, P.move)) - 0.5, push: 0, ring: -1,
      sc: ph < P.press ? 1 - (1 - sc) * seg(0, P.press) : ph < P.move ? sc : sc + (1 - sc) * seg(P.move, P.lift),
      op: ph < P.fadeIn ? o + (1 - o) * seg(0, P.fadeIn) : ph > P.fadeOut ? 1 - (1 - o) * seg(P.fadeOut, 1) : 1 };
  }
  const P = U.HAND_TAP_PH, sc = U.HAND_TAP_SC;
  return { along: 0, op: 1,
    push: ph < P.in ? 1 - ease(seg(0, P.in)) : ph < P.out ? 0 : ease(seg(P.out, 1)),
    sc: ph < P.in ? 1 : ph < P.press ? 1 - (1 - sc) * seg(P.in, P.press) : ph < P.up ? sc + (1 - sc) * seg(P.press, P.up) : 1,
    ring: ph >= P.press && ph < P.ring ? seg(P.press, P.ring) : -1 };
}
// Подмигивание через ms от начала: два подскока за WINK_MS (1 → 1.14 → 1 → 1.08 → 1), вне окна — 1.
function winkScale(ms){
  const W = UI_CFG.WINK_MS, h = W / 2;
  if (!(ms > 0) || ms >= W) return 1;
  const second = ms >= h, k = (second ? ms - h : ms) / h;
  return 1 + UI_CFG.WINK_UP[second ? 1 : 0] * Math.sin(Math.PI * k);
}
// Разовая подсказка, когда кубик лёг в лоток (снимок sn — после хода): карточка — «слоты заняты»; слово — «нет открытой
// категории» (bufWord) или «не подходит к открытой» (bufMiss: с именем, если открыта одна). Ключи разные — обе причины
// объясняются по разу.
function trayTipFor(sn, L, id){
  const t = L.tiles[id];
  if (t.kind === 'cat') return { key: 'bufCat', text: 'Slots full \u2014 the category waits in the tray' };
  const open = sn.slots.filter(Boolean);
  if (!open.length) return { key: 'bufWord', text: 'No open category \u2014 it waits in the tray' };
  const what = open.length === 1 ? L.catNames[open[0].cat].toUpperCase() : 'the open categories';
  return { key: 'bufMiss', text: 'Doesn\u2019t fit ' + what + ' \u2014 it waits in the tray' };
}
// Через сколько мс простоя подходящий кубик сам подмигивает: на первых уровнях раньше.
function idleHintMs(li){ return li < UI_CFG.IDLE_EARLY_LEVELS ? UI_CFG.IDLE_HINT_EARLY_MS : CFG.IDLE_HINT_MS; }

// Что предложить на окне проигрыша: free — первый ревайв в жизни бесплатный (save.freeReviveUsed ещё нет); kind — главная
// кнопка: 'tray' (+1 место в лотке), если лоток не на пределе, иначе 'slot' (открыть слот категории), иначе null — ревайва
// нет; alt — вторая, мелкой ссылкой ('slot', если есть и главная — лоток). Рядом с «+1 место» слот предлагается, только если
// все открытые слоты заняты (при свободном открытом ещё один ничего не даёт). Лоток на пределе — слот главный и при
// свободном открытом: другого ревайва нет, а лишний слот всё равно полезен. Без состояния — как на свежем уровне.
function reviveOffer(save, s){
  const free = UI_CFG.FREE_REVIVE !== false && !(save && save.freeReviveUsed);   // FREE_REVIVE — ключ free_revive удалённого конфига
  const tray = !s || s.bufCap < trayMax(s), slot = !s || (s.slotOpen.indexOf(false) >= 0 && (freeSlot(s) < 0 || !tray));
  return { free, kind: tray ? 'tray' : slot ? 'slot' : null, alt: tray && slot ? 'slot' : null };
}
// Имя места rewarded (UI_CFG.AD_PLACES): where — 'revive' | 'boost' | 'shop' | 'board', k — 'tray' | 'slot' (категория) | бустер
// ('hint', 'magnet'). Неизвестное сочетание — null (оболочка тогда пишет frame.error и ставит 'ad_rewarded_unknown').
function rewardedPlace(where, k){
  const c = k === 'slot' || k === 'category' ? 'category' : k, P = UI_CFG.AD_PLACES;
  const key = where === 'boost' ? c : where === 'revive' || where === 'shop' || where === 'board' ? where + '_' + c : null;
  return key && Object.prototype.hasOwnProperty.call(P, key) ? P[key] : null;
}
// Межуровневая реклама (Андрей 29.10: первая — с 15-го, ключи как в Twist Away): kind 'next' — NEXT LEVEL после победы на уровне
// levelNo (номер с 1), 'retry' — RESTART LEVEL после проигрыша на нём. skip — демо, уровень дня и фигура из showShape: без рекламы.
function interDue(levelNo, kind, skip){
  if (skip || !(levelNo >= UI_CFG.INTER_FROM)) return false;
  return kind === 'next' || (kind === 'retry' && UI_CFG.INTER_ON_RETRY !== false);
}
// Куда ходить после ревайва: среди карточек, которые можно тапнуть (есть свободный слот), — та, чьих слов в лотке больше
// (при равенстве — по moveScore): открыть её — разгрузить лоток. Нет свободного слота или в лотке нет слов таких
// карточек — smartPick. −1 — ходов нет.
function reviveHintTarget(s){
  if (freeSlot(s) >= 0){
    let b = -1, bc = 0, bs = -Infinity;
    for (const m of legalMoves(s)){
      const t = s.L.tiles[m]; if (t.kind !== 'cat') continue;
      const c = s.buffer.filter(j => s.L.tiles[j].kind === 'word' && s.L.tiles[j].cat === t.cat).length;
      if (!c) continue;
      const sc = moveScore(s, m);
      if (c > bc || (c === bc && sc > bs)){ b = m; bc = c; bs = sc; }
    }
    if (b >= 0) return b;
  }
  return smartPick(s);
}
// Окно проигрыша: виновник (lostTile; hidden — это «?», имя не раскрываем) и сколько кубиков снято — как полоска в шапке;
// close — снято не меньше половины: только тогда «So close!», иначе нейтрально «4 of 18 cleared». left — сколько осталось:
// глубокий уровень (v3, deep) во второй половине пишет «So close! 12 of 64 left» — довод взять ревайв или слот (PRT-26).
function loseInfo(s){
  const total = s.L.tiles.length, cleared = total - Array.from(s.alive).reduce((a, b) => a + b, 0), t = s.lostTile >= 0 ? s.L.tiles[s.lostTile] : null;
  return { tile: s.lostTile, label: t ? t.label.toUpperCase() : null, hidden: !!(t && s.hidden && s.hidden[t.id]), cleared, total, close: cleared * 2 >= total,
    left: total - cleared, deep: !!(s.L.spec && s.L.spec.deep) };
}
// Тост после первого ревайва: куда теперь ходить (m — reviveHintTarget).
function reviveTipText(s, m){
  if (m < 0) return null;
  const t = s.L.tiles[m];
  return t.kind === 'cat' ? 'Now open ' + s.L.catNames[t.cat].toUpperCase() + ' to free the tray' : 'Now tap the glowing ' + GAME.noun;
}

// Подпись в 1–2 строки (U1, U15), заглавными: несколько слов — делятся по пробелу поровну (по числу букв); если при этом
// строка выходит длиннее UI_CFG.LINE_LETTERS букв (FIRE | EXTINGUISHER), пробуются и переносы внутри слов по таблице —
// берётся вариант с самой короткой длинной строкой по буквам, затем по знакам (FIRE EXTIN- | GUISHER); одно слово с дефисами — по дефису, дефис
// остаётся в конце первой строки; одно длинное слово — по таблице переносов table (ключ — слово заглавными, значение —
// с одним дефисом: 'CON-STRUCTION'); иначе одна строка. table по умолчанию — HYPHENS игры (блок СОДЕРЖИМОЕ). Выбирать ли
// две строки вместо одной — решает fitLabel по кеглю.
function splitLabel(text, table){
  if (table === undefined) table = typeof HYPHENS !== 'undefined' ? HYPHENS : {};
  const up = String(text).trim().toUpperCase();
  const letters = (x) => x.replace(/[^A-Z]/g, '').length;
  const halves = (parts, sep, tail) => {
    let best = null, bw = Infinity;
    for (let i = 1; i < parts.length; i++){
      const a = parts.slice(0, i).join(sep) + tail, b = parts.slice(i).join(sep), w = Math.max(a.length, b.length);
      if (w < bw){ bw = w; best = [a, b]; }
    }
    return best;
  };
  if (/\s/.test(up)){
    const words = up.split(/\s+/), best = halves(words, ' ', '');
    if (Math.max(...best.map(letters)) <= UI_CFG.LINE_LETTERS) return best;
    const cost = (p) => Math.max(...p.map(letters)) * 100 + Math.max(...p.map(x => x.length));   // буквы, потом знаки
    let pick = best, pc = cost(best);
    words.forEach((w, i) => {                                  // перенос внутри i-го слова по таблице
      const h = table && table[w], k = h ? h.indexOf('-') : -1; if (k <= 0) return;
      const c = [[...words.slice(0, i), h.slice(0, k + 1)].join(' '), [h.slice(k + 1), ...words.slice(i + 1)].join(' ')];
      if (cost(c) < pc){ pc = cost(c); pick = c; }
    });
    return pick;
  }
  if (up.includes('-')) return halves(up.split('-'), '-', '-');
  const h = table && table[up];
  if (h){ const k = h.indexOf('-'); if (k > 0) return [h.slice(0, k + 1), h.slice(k + 1)]; }
  return [up];
}
// Кегль и строки подписи: из одной строки и splitLabel берётся вариант с кеглем крупнее (при равенстве — одна строка;
// сравнение до упора в минимум — если оба мельче минимума, берётся тот, что вылезет меньше). measure(text, px) — ширина
// строки при кегле px; o = { max, maxW, maxH, lh, min }: потолок кегля, ширина строки, высота блока (строк × кегль × lh),
// минимум. → { lines, size }.
function fitLabel(text, measure, o, table){
  const one = [String(text).trim().toUpperCase()], two = splitLabel(text, table);
  let best = null;
  for (const lines of two.length > 1 ? [one, two] : [one]){
    const wide = Math.max(...lines.map(l => measure(l, o.max)));
    let raw = Math.min(o.max, o.max * o.maxW / Math.max(1, wide));
    if (o.maxH) raw = Math.min(raw, o.maxH / (lines.length * (o.lh || 1)));
    if (!best || Math.floor(raw) > Math.floor(best.raw) || (Math.floor(raw) === Math.floor(best.raw) && raw < (o.min || 1) && raw > best.raw)) best = { lines, raw };
  }
  const size = Math.max(o.min || 1, Math.floor(best.raw));
  // версия 13 (аудит B2, Андрей 29.11): слово из 8–10 букв, которое ушло бы в перенос («DES-SERTS», «VEHI-CLES»), — одной строкой
  // узким начертанием: сжатие по ширине sx до o.squeeze (UI_CFG.LABEL_SQUEEZE), если кегль при этом не меньше o.squeezeFloor и 0,7 кегля с переносом.
  // Перенос остаётся словам от 11 букв и тем, кому сжатия не хватило. Без o.squeeze — как было (ключа sx нет).
  if (o.squeeze && best.lines.length > 1 && one[0].length >= 8 && one[0].length <= 10 && !/[\s-]/.test(one[0])){
    const w = measure(one[0], o.max), hmax = Math.min(o.max, o.maxH ? o.maxH / (o.lh || 1) : o.max);
    // версия 13.1: сжимать ровно настолько, чтобы кегль был как можно крупнее (до кегля с переносом v12), но не уже o.squeeze;
    // в v13 мягкое сжатие 0,8 срабатывало первым и давало кегль на 15–25 % мельче переноса (подписи мельче v12)
    let sz = hmax, sx = Math.min(1, o.maxW / Math.max(1, w * sz / o.max));
    if (sx < o.squeeze){ sx = o.squeeze; sz = Math.min(hmax, o.max * o.maxW / (w * sx)); }
    sz = Math.floor(sz);
    if (sz >= (o.squeezeFloor || 1) && sz >= size * 0.7) return { lines: one, size: sz, sx: +sx.toFixed(3) };
  }
  return { lines: best.lines, size };
}

// Верхняя панель (U10): сколько категорий уровня закрыто — карточка ушла с поля не в лоток, и её слот уже освобождён
// (все слова собраны). В шапке — «Categories {closed}/{K}».
function catsClosed(s){
  let n = 0;
  for (const t of s.L.tiles){
    if (t.kind !== 'cat' || s.alive[t.id] || s.buffer.includes(t.id)) continue;
    if (!s.slots.some(x => x && x.cat === t.cat)) n++;
  }
  return n;
}
// Счётчик у лотка (U5): «Tray {занято}/{ёмкость}», красный — при тревоге (trayDanger). sn — состояние или снимок панели.
function trayCount(sn){ return { text: 'Tray ' + sn.buffer.length + '/' + sn.bufCap, danger: trayDanger(sn) }; }

// --- признаки и карточки «Новое» (UX-волны, задача 9) ---
// Флаг в сейве (save.seen) для каждой карточки «Новое»: механики (уровни spec.intro: v2 — 40/80/120, Word v3 — 7/12/21) и признаки Picto.
const INTRO_SEEN = { ice: 'introIce', mystery: 'introMystery', chain: 'introChain', traits: 'introProp' };
// Какую карточку «Новое» показать перед уровнем: механику уровня (spec.intro), иначе «Colors & traits», если в уровне есть
// категория-признак (isTrait(key); у Word его нет), — только не виденную (seen — save.seen). null — без карточки.
function introKey(spec, catKeys, seen, isTrait){
  seen = seen || {};
  const ks = [spec && spec.intro, isTrait && (catKeys || []).some(isTrait) ? 'traits' : null];
  for (const k of ks) if (k && INTRO_SEEN[k] && !seen[INTRO_SEEN[k]]) return k;
  return null;
}
// До n элементов категории cat уровня L по порядку кубиков (экран победы: «FARM 🐄🐓🌾»).
function catSamples(L, cat, n){ return L.tiles.filter(t => t.kind === 'word' && t.cat === cat).slice(0, n); }
// Где категория-признак key: 'open' — карточка на поле (открыть её), 'fill' — в слоте (класть картинки), null — нет в уровне,
// закрыта или ждёт в лотке.
function traitStage(s, key){
  const c = s.L.catKeys ? s.L.catKeys.indexOf(key) : -1; if (c < 0) return null;
  if (s.slots.some(x => x && x.cat === c)) return 'fill';
  const card = s.L.tiles.find(t => t.kind === 'cat' && t.cat === c);
  return card && s.alive[card.id] ? 'open' : null;
}
// Первый ход с признаком: элементы категории key, которые можно тапнуть, — самые «цветные» первыми (share(emoji) — доля цвета
// по рендеру, у свойств 0), затем по moveScore, затем по номеру.
function traitCandidates(s, key, share){
  const c = s.L.catKeys.indexOf(key), sh = (i) => share ? share(s.L.tiles[i].emoji) || 0 : 0;
  return legalMoves(s).filter(i => s.L.tiles[i].kind === 'word' && s.L.tiles[i].cat === c)
    .map(i => ({ i, a: sh(i), b: moveScore(s, i) })).sort((x, y) => y.a - x.a || y.b - x.b || x.i - y.i).map(x => x.i);
}

// --- механики: первый ход вместе (UX-волны, задача 10, T3.10) ---
// Кубики механики kind на поле: 'ice' — вмороженные, 'mystery' — ещё «?», 'chain' — пары цепи, у которых живы оба.
function mechTiles(s, kind){
  return s.L.tiles.filter(t => s.alive[t.id] && (kind === 'ice' ? s.frozen[t.id] : kind === 'mystery' ? s.hidden[t.id]
    : kind === 'chain' ? t.chain >= 0 && s.alive[t.chain] : false)).map(t => t.id);
}
// Первый ход с механикой: куда показать рукой — ходы рядом с ней (лёд и «?» открывает снятый сосед) или один из пары цепи;
// isVisible(i) (необязательно; оболочка — виден ли кубик с камеры) — сначала соседи ВИДИМЫХ кубиков механики (рука на
// соседе, а его лёд/«?» не виден — непонятно); внутри — по moveScore, при равенстве — по номеру.
function mechCandidates(s, kind, isVisible){
  const mt = mechTiles(s, kind), set = new Set(mt), vis = new Set(isVisible ? mt.filter(isVisible) : mt);
  const nb = (i, S) => s.L.nbr[i].some(o => o && o.t === 'tile' && S.has(o.i));
  const fit = kind === 'chain' ? (i) => set.has(i) : (i) => !set.has(i) && nb(i, set);
  const seen = kind === 'chain' ? (i) => vis.has(i) : (i) => nb(i, vis);
  // хороший ход (≥ HINT_GOOD_SCORE: открыть категорию, слово в открытую) — раньше видимости механики: рука знакомства не ведёт в лоток
  // (ревью 23, 80-й: видимый сосед «?» был словом без открытой категории, а золотой сосед — у невидимой «?»)
  const G0 = UI_CFG.HINT_GOOD_SCORE;
  return legalMoves(s).filter(fit).map(i => { const sc = moveScore(s, i); return { i, g: sc >= G0 ? 1 : 0, v: seen(i) ? 1 : 0, sc }; })
    .sort((a, b) => b.g - a.g || b.v - a.v || b.sc - a.sc || a.i - b.i).map(x => x.i);
}
// Кандидаты руки знакомства с механикой: есть хороший ход (≥ HINT_GOOD_SCORE) — только хорошие. guideTarget берёт первый ВИДИМЫЙ
// кандидат, и при закрытом с ракурса хорошем ходе рука вставала на видимый ход в лоток (Word v3, 7-й, 25.11: карточка «Fast food»
// за «Sports» — рука на «Soda»); теперь хороший не виден — доворот к нему, как у Hint. Хороших нет — все, как было.
function mechGuideCands(s, cands){ const G0 = UI_CFG.HINT_GOOD_SCORE, good = cands.filter(i => moveScore(s, i) >= G0); return good.length ? good : cands; }
// Встречи механик (сейв mechMet: { kind: [li, …] } — уровни первых MECH_MEET_MAX встреч). Уровень li с механиками kinds:
// новая встреча записывается; пульс без текста — на второй и третьей (первая — знакомство с карточкой и рукой).
// → { met — новый объект (вход не меняется), pulse — механики для пульса }.
function mechMeet(met, li, kinds){
  const out = {}, pulse = [];
  for (const k in met || {}) out[k] = met[k].slice();
  for (const k of kinds || []){
    const list = out[k] || (out[k] = []);
    if (!list.includes(li) && list.length < UI_CFG.MECH_MEET_MAX) list.push(li);
    const i = list.indexOf(li); if (i >= 1) pulse.push(k);
  }
  return { met: out, pulse };
}

// --- справка по освоенному (UX-волны, задача 14, T3.11) ---
// Строки «How to play» по порядку: базовые (категория, элементы, лоток); ящики — разовая подсказка видена или прогресс
// со 2-го уровня (там первые ящики); лёд, «?», цепь — карточка «Новое» видена (seen.intro*); признаки — у игры они есть
// (traits) и карточка видена; Hint и Magnet — открыты по прогрессу (boosterState не locked); вращение — последней.
// save может быть пустым (старый сейв). li — текущий уровень (с нуля).
function helpRows(save, li, traits){
  const seen = (save && save.seen) || {}, lv = Math.max(li || 0, (save && save.maxLevel) || 0), b = boosterState(save, li || 0);
  const out = ['cat', 'word', 'tray'];
  if (seen.crates || lv >= 1) out.push('crate');
  for (const k of ['ice', 'mystery', 'chain']) if (seen[INTRO_SEEN[k]]) out.push(k);
  if (traits && seen[INTRO_SEEN.traits]) out.push('traits');
  for (const k of ['hint', 'magnet']) if (b[k] !== 'locked') out.push(k);
  out.push('spin');
  return out;
}

// Партия идёт (ревью 23): экран игры, уровень есть, не проигран, не выигран, финал и ожидание карточки не начаты. Бустеры (Hint,
// Magnet) и камера игрока (двойной тап по сукну, щипок) — только тогда: поверх «LEVEL CLEAR!» тост, магазин или реклама (реклама
// отнимала бы Perfect) и сброс камеры финала (winCam) недопустимы. st: { level, screen, lost, ending, winFx, won }.
function playActive(st){ return !!st.level && st.screen === 'game' && !st.lost && !st.ending && !st.winFx && !st.won; }
// --- бустеры по уровням (UX-волны, задача 11, T3.9 + решение 1) ---
// Состояние кнопок бустеров на уровне li: 'locked' — прогресс (max(li, save.maxLevel): переигровка ранних уровней не
// запирает открытое) раньше HINT_FROM / MAGNET_FROM — серая таблетка с замком; 'intro' — открыт, а бесплатный первый заряд
// ещё не потрачен (save.boostersIntro[k] не стоит; пульс и «FREE», пока не потратят); 'ready' — обычный счётчик.
// save может быть пустым (старый сейв без полей).
function boosterState(save, li, noIntro){
  const used = (save && save.boostersIntro) || {}, F = { hint: UI_CFG.HINT_FROM, magnet: UI_CFG.MAGNET_FROM }, out = {};
  const lv = Math.max(li, (save && save.maxLevel) || 0);
  for (const k of ['hint', 'magnet']) out[k] = lv < F[k] ? 'locked' : used[k] || noIntro ? 'ready' : 'intro';   // noIntro — уровень дня: обучение только в линейке
  return out;
}
// Бустер не открывается на уровне-знакомстве с механикой (там своё обучение: карточка «New» и первый ход вместе — рука и пульс
// «FREE» на кнопке спорили бы с ним): номер from (с нуля) сдвигается на первый следующий уровень без intro. Word v3 — лёд на 7-м
// (с 25.11; 23–25.11 был на 3-м — Hint сдвигался на 4-й): Hint на 3-м, Magnet на 5-м, как в линейке v2 (Picto) — там знакомств нет.
function boostFromFree(from, levels){ let li = from; while (levels && levels[li] && levels[li].intro) li++; return li; }
// С каким бустером на уровне li знакомить рукой и тостом: 'intro' и показан меньше чем на BOOST_HAND_LEVELS уровнях
// (save.boostersHand[k] — на скольких уже показан); Hint раньше Magnet, но Hint, показанный дважды, Magnet не держит.
// null — руки нет (пульс и «FREE» на кнопке остаются, пока заряд не потрачен).
// Бюджет считается по разным уровням: Retry того же уровня его не тратит, а на уровне из списка рука показывается снова.
function boostHandKind(save, li){
  const st = boosterState(save, li), shown = (save && save.boostersHand) || {};
  for (const k of ['hint', 'magnet']){
    const lv = handLevels(shown[k]);
    if (st[k] === 'intro' && (lv.length < UI_CFG.BOOST_HAND_LEVELS || lv.includes(li))) return k;
  }
  return null;
}
// Уровни, на которых показана рука знакомства бустера: список li; старый сейв хранил число показов — столько неизвестных (−1).
function handLevels(v){ return Array.isArray(v) ? v : Array(Math.max(0, v | 0)).fill(-1); }
// Отметить уровень li как показанный для бустера k → новый объект boostersHand (уже отмеченный уровень не добавляется).
function boostHandMark(hand, k, li){
  const lv = handLevels((hand || {})[k]);
  return Object.assign({}, hand, { [k]: lv.includes(li) ? lv.slice() : [...lv, li] });
}
// Знакомство с Magnet (решение 1, шаг 3): 'use' — Magnet сейчас сработает (есть открытая категория с кубиками на поле),
// 'open' — открытых нет, но золотой кубик можно тапнуть в свободный слот (рука сначала на нём, «Open a category first»),
// 'wait' — ни того ни другого (проигрыш, слоты заняты) — ждать следующего хода.
function magnetIntroStep(s){
  if (s.lost) return 'wait';
  if (magnet(s) !== s) return 'use';
  return freeSlot(s) >= 0 && tutorCandidates(s, 'open1').length ? 'open' : 'wait';
}

// --- лупа по удержанию (UX-волны, задача 12, U1 п.3) ---
// Фаза удержания пальца на кубике через ms: ring — доля кольца прогресса (−1 — не показывать, до LOUPE_RING_MS),
// loupe — лупа уже открыта (с LOUPE_MS). Граница одна: отпустили при loupe false — обычный тап (мёртвой зоны нет).
function holdPhase(ms){
  const U = UI_CFG;
  return { ring: ms < U.LOUPE_RING_MS ? -1 : Math.min(1, (ms - U.LOUPE_RING_MS) / (U.LOUPE_MS - U.LOUPE_RING_MS)), loupe: ms >= U.LOUPE_MS };
}
// Что показать на плашке лупы для кубика tile: «?» (hidden — загадка ещё закрыта: только «?», содержимое не утекает),
// картинка с именем (Picto), категория или слово. Лёд виден насквозь — содержимое как обычно.
function loupeContent(tile, hidden){
  if (hidden) return { kind: 'mystery', text: '?' };
  if (tile.kind === 'cat') return { kind: 'cat', text: tile.label };
  if (tile.emoji) return { kind: 'pic', emoji: tile.emoji, name: tile.label };
  return { kind: 'word', text: tile.label };
}

// --- камера (UX-волны, задача 13: решение 5 — фигуры стоя, U3 — подгонка и щипок со сдвигом, U11 — подписи сверху прямо) ---
// Векторы — массивы [x, y, z]. «Вид» — поворот корня сцены: сначала yaw вокруг y, потом pitch вокруг x (как qX·qY в оболочке).
// Поворот стоя — целочисленная матрица M (строки): координаты вида D = M · модель; обратная — транспонированная.
function viewRot(v, yaw, pitch){
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const x = v[0] * cy + v[2] * sy, z = -v[0] * sy + v[2] * cy;
  return [x, v[1] * cp - z * sp, v[1] * sp + z * cp];
}
function viewRotInv(v, yaw, pitch){
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const y = v[1] * cp + v[2] * sp, z = -v[1] * sp + v[2] * cp;
  return [v[0] * cy - z * sy, y, v[0] * sy + z * cy];
}
// Поворот на turns × 90° (−1, 0, 1) вокруг оси axis (0 — x, 1 — y, 2 — z), против часовой, если смотреть с конца оси.
function quarterM(axis, turns){
  const M = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; if (!turns) return M;
  const a = (axis + 1) % 3, b = (axis + 2) % 3;          // плоскость поворота: a → b
  M[a][a] = 0; M[b][b] = 0; M[b][a] = turns; M[a][b] = -turns;
  return M;
}
function mulMV(M, v){ return [0, 1, 2].map(r => M[r][0] * v[0] + M[r][1] * v[1] + M[r][2] * v[2]); }
function transposeM(M){ return [0, 1, 2].map(r => [M[0][r], M[1][r], M[2][r]]); }
// Стартовый ракурс фигуры P (точки относительно центра решётки): плоская (глубина ≤ 1, ширина ≥ 4 — якорь, сердце) — почти
// анфас (CFG.YAW_FLAT / PITCH_FLAT), остальные — CFG.YAW0 / PITCH0.
function startView(P){
  const span = (a) => { let lo = Infinity, hi = -Infinity; for (const p of P){ lo = Math.min(lo, p[a]); hi = Math.max(hi, p[a]); } return hi - lo; };
  const flat = span(2) <= 1 && span(0) >= 4;
  return { yaw: flat ? CFG.YAW_FLAT : CFG.YAW0, pitch: flat ? CFG.PITCH_FLAT : CFG.PITCH0, flat };
}
// Стартовый ракурс глубокого уровня (v3, PRT-26): у пухлой фигуры иная открытая категория смотрит вбок или назад и на старте
// не видна. Кандидаты — yaw DEEP_VIEW_YAWS при PITCH0, потом те же сзади (π − yaw); берётся первый, где видно больше всего
// открытых категорий (cats — свободные грани каждой, координаты вида D): обычно это обычный ракурс YAW0. Масштаб не трогается:
// узкий yaw дал бы фигуре +8 % на 390×844, но при вращении она уходила бы за край кадра на 9–14 % (замер 23.11) — подгонка
// камеры считается по стартовому повороту. → { yaw, pitch, seen, seen0 }.
function deepStartView(cats){
  const U = UI_CFG, seen = (yaw) => cats.filter(fs => fs.some(d => viewRot(d, yaw, CFG.PITCH0)[2] > U.DEEP_SEEN_Z)).length;
  const s0 = seen(CFG.YAW0);
  let best = { yaw: CFG.YAW0, seen: s0 };
  for (const yaw of [...U.DEEP_VIEW_YAWS, ...U.DEEP_VIEW_YAWS.map(y => Math.PI - y)]){ const se = seen(yaw); if (se > best.seen) best = { yaw, seen: se }; }
  return { yaw: best.yaw, pitch: CFG.PITCH0, seen: best.seen, seen0: s0 };
}
// Полуразмеры рамки проекции (ортографической, без перспективы) точек P в ракурсе (yaw, pitch) с полкубика pad.
function projBox(P, yaw, pitch, pad){
  pad = pad === undefined ? UI_CFG.CAM_PAD : pad;
  let w = 0, h = 0;
  for (const p of P){ const v = viewRot(p, yaw, pitch); w = Math.max(w, Math.abs(v[0]) + pad); h = Math.max(h, Math.abs(v[1]) + pad); }
  return { w, h };
}
// Решение 5: фигура шире limit в стартовом ракурсе ставится стоя — поворот на 90° вокруг оси решётки, ближайшей к оси взгляда
// (для плоских — z: силуэт тот же, только вертикально). Из двух направлений — где уже (меньше ширина / высота); поворот, не
// сделавший фигуру уже, не берётся. → { M, axis (−1 — нет), turns (0 — нет), aspect0, aspect1 }.
function uprightTurn(P, limit){
  const v0 = startView(P), b0 = projBox(P, v0.yaw, v0.pitch), a0 = b0.w / b0.h;
  const none = { M: quarterM(0, 0), axis: -1, turns: 0, aspect0: a0, aspect1: a0 };
  if (a0 <= limit) return none;
  const dir = viewRotInv([0, 0, 1], v0.yaw, v0.pitch), axis = [0, 1, 2].reduce((b, a) => Math.abs(dir[a]) > Math.abs(dir[b]) ? a : b, 0);
  let best = none;
  for (const turns of [1, -1]){
    const M = quarterM(axis, turns), Q = P.map(p => mulMV(M, p)), v1 = startView(Q), b1 = projBox(Q, v1.yaw, v1.pitch), a1 = b1.w / b1.h;
    if (a1 < best.aspect1) best = { M, axis, turns, aspect0: a0, aspect1: a1 };
  }
  return best;
}
// U11: «верх» подписи грани с нормалью n (в координатах вида D). Боковые грани — +y вида (подпись стоит прямо, как и было).
// Верхняя / нижняя — ось в плоскости грани, ближе всех к экранному верху camUp (вектор (0, 1, 0) экрана в координатах D):
// экранная y-составляющая верха подписи и есть скалярное произведение с camUp. cur — текущая: остаётся, пока новая лучше
// меньше чем на hyst (UI_CFG.STICK_HYST, в косинусах угла к проекции camUp на грань: ~10° у границы 45°) — подписи не дёргаются.
function faceUp(n, camUp, cur, hyst){
  if (n[1] === 0) return [0, 1, 0];
  hyst = hyst === undefined ? UI_CFG.STICK_HYST : hyst;
  // экранный верх в плоскости грани (без составляющей по нормали), единичный — гистерезис в косинусах угла, при любом наклоне
  const k = camUp[1] * n[1], p = [camUp[0], camUp[1] - k * n[1], camUp[2]], r = Math.hypot(p[0], p[1], p[2]);
  if (r < 1e-6) return cur ? cur.slice() : [0, 0, -n[1]];             // смотрим ровно вдоль нормали — оставить как есть
  const dot = (u) => (u[0] * p[0] + u[1] * p[1] + u[2] * p[2]) / r;
  let best = null;
  for (const u of [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]]) if (!best || dot(u) > dot(best) + 1e-9) best = u;
  return cur && dot(cur) >= dot(best) - hyst ? cur.slice() : best.slice();
}
// Боковые грани при свободном наклоне (CFG.PITCH_FREE): фигура перевёрнута (экранный верх смотрит против +y вида) — подписи боков
// переворачиваются вместе с ней, чтобы читаться. → 1 (верх подписи по +y) или −1; cur — текущее, держится в полосе ±hyst у ребра.
function sideUp(camUp, cur, hyst){
  hyst = hyst === undefined ? UI_CFG.STICK_HYST : hyst;
  return cur === -1 ? (camUp[1] > hyst ? 1 : -1) : (camUp[1] < -hyst ? -1 : 1);
}
// --- поворот подписи в плоскости грани (версия 13.2) ---
// Знаковый угол (рад, (−π, π]) поворота вокруг нормали n от верха подписи a к верху b (единичные, в плоскости грани): кратчайший
// путь — ±π/2 или π. Знак — по правилу правой руки вокруг n (как поворот наклейки вокруг её локальной оси z).
function stickTurn(a, b, n){
  const c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const x = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], s = x[0] * n[0] + x[1] * n[1] + x[2] * n[2];
  return wrapAng(Math.atan2(s, c));
}
// Угол в (−π, π].
function wrapAng(a){ a = a % (2 * Math.PI); if (a > Math.PI) a -= 2 * Math.PI; if (a <= -Math.PI) a += 2 * Math.PI; return a; }
// Новая цель во время поворота: наклейка показана с отклонением cur от прежнего верха, новый верх дальше на turn (stickTurn).
// → отклонение от нового верха, с которого поворот продолжается (угол на экране тот же — без рывка), кратчайшим путём.
// Ровно π (переворот из покоя) — в сторону знака hint (по умолчанию +).
function stickRetarget(cur, turn, hint){
  const a = wrapAng(cur - turn);
  return Math.abs(Math.abs(a) - Math.PI) < 1e-9 ? (hint < 0 ? -Math.PI : Math.PI) : a;
}
// Насколько повернулся экранный верх в плоскости грани с нормалью n (координаты вида D) по пути вида cus (camUp подряд, шаг мелкий):
// сумма знаковых приращений угла проекции, рад (правая рука вокруг n). Для полуоборота подписи: подпись крутится туда же, куда ушёл
// экранный верх (на экране — короткий путь: фигура +100° и подпись 180° навстречу дают 80°, а не 280°).
function upTrack(n, cus){
  let sum = 0, pa = null;
  for (const c of cus){
    const k = c[0] * n[0] + c[1] * n[1] + c[2] * n[2], p = [c[0] - k * n[0], c[1] - k * n[1], c[2] - k * n[2]];
    if (Math.hypot(p[0], p[1], p[2]) < 1e-6) continue;
    if (pa){ const x = [pa[1] * p[2] - pa[2] * p[1], pa[2] * p[0] - pa[0] * p[2], pa[0] * p[1] - pa[1] * p[0]];
      sum += Math.atan2(x[0] * n[0] + x[1] * n[1] + x[2] * n[2], pa[0] * p[0] + pa[1] * p[1] + pa[2] * p[2]); }
    pa = p;
  }
  return sum;
}
// Сглаживание поворота k ∈ [0, 1] → доля пройденного угла: «easeOutBack» с одним перелётом на over (доля угла) и возвратом к 1.
// Параметр s подбирается под over: пик 1 + 4s³ / (27 (s + 1)²). over = 0 — кубическое замедление без перелёта.
const _easeS = new Map();
function stickEase(k, over){
  over = over === undefined ? UI_CFG.STICK_ROT_OVER : over;
  if (k <= 0) return 0;
  if (k >= 1) return 1;
  const u = k - 1;
  if (!(over > 0)) return 1 + u * u * u;
  let s = _easeS.get(over);
  if (s === undefined){ let lo = 0, hi = 10; for (let i = 0; i < 60; i++){ const m = (lo + hi) / 2; if (4 * m * m * m / (27 * (m + 1) * (m + 1)) < over) lo = m; else hi = m; } s = (lo + hi) / 2; _easeS.set(over, s); }
  return 1 + (s + 1) * u * u * u + s * u * u;
}
// Наклейка повёрнута на угол a в плоскости грани: углы скруглённой плашки выходят за ребро кубика (half — полуребро грани кубика).
// → масштаб ≤ 1, при котором повёрнутая плашка (сторона face, отступ inset и радиус скругления rr — доли стороны) не выходит за ребро.
function stickFit(a, face, half, inset, rr){
  const h = face * (0.5 - inset), r = face * rr, c = h - r, reach = c * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))) + r;
  return reach > half ? half / reach : 1;
}
// Базис наклейки грани с нормалью d (модель, DIRS) при повороте стоя M и выбранных верхах stick { top, bot, side } (координаты D):
// → { n, up } в координатах модели. Без поворота и с верхами по умолчанию (top −z, bot +z) — прежний FACE_ROT.
function faceBasis(d, M, stick){
  const nD = mulMV(M, d), upD = nD[1] === 0 ? [0, stick.side === -1 ? -1 : 1, 0] : nD[1] > 0 ? stick.top : stick.bot;
  return { n: d.slice(), up: mulMV(transposeM(M), upD) };
}
// Дистанция камеры, при которой точки P (координаты D относительно центра вращения) в ракурсе (yaw, pitch) влезают в кадр
// с долей fit: tv, th — тангенсы половин углов обзора по вертикали и горизонтали; перспектива учтена (ближние точки крупнее).
function fitNeed(P, yaw, pitch, tv, th, fit, pad){
  pad = pad === undefined ? UI_CFG.CAM_PAD : pad;
  let need = 1;
  for (const p of P){ const v = viewRot(p, yaw, pitch); need = Math.max(need, (Math.abs(v[0]) + pad) / (th * fit) + v[2] + pad, (Math.abs(v[1]) + pad) / (tv * fit) + v[2] + pad); }
  return need;
}
// U3 п.2: масштаб подгонки по живым кубикам — стартовая дистанция d0 / нужная need, не больше max; только ближе текущего
// zoom (игрок приблизил сам сильнее — не трогать). → новый zoom или null.
function camFitZoom(d0, need, zoom, max){
  const z = Math.min(max, d0 / need);
  return z > zoom + UI_CFG.CAM_FIT_EPS ? z : null;
}
// U3 п.3: сдвиг фигуры в плоскости экрана (мировые единицы на плоскости центра) не дальше panLimit: при zoom ≤ 1 — ноль.
function panLimit(zoom, R){ return R * Math.max(0, 1 - 1 / zoom); }
// Шаг щипка: середина пальцев была в w0 при zoom z0, стала w1 при z1 (w — точка на плоскости центра при zoom 1). Точка фигуры
// под серединой остаётся под ней: pan1 = pan0 + w1 / z1 − w0 / z0; упор — по радиусу lim.
function pinchPan(pan, w0, w1, z0, z1, lim){
  const p = [pan[0] + w1[0] / z1 - w0[0] / z0, pan[1] + w1[1] / z1 - w0[1] / z0], r = Math.hypot(p[0], p[1]);
  return r > lim ? (lim > 0 ? [p[0] * lim / r, p[1] * lim / r] : [0, 0]) : p;
}
// Второй тап по сукну засчитан двойным: не позже DOUBLE_TAP_MS и не дальше DOUBLE_TAP_PX от первого ({ t, x, y }).
function doubleTap(prev, cur){
  return !!prev && cur.t - prev.t <= UI_CFG.DOUBLE_TAP_MS && Math.hypot(cur.x - prev.x, cur.y - prev.y) <= UI_CFG.DOUBLE_TAP_PX;
}

// --- мета (волна 4, задача 19): монеты, звезда «Perfect», магазин бустеров ---
// Магазин после покупки или рекламы бустера k: открыт пустым бустером k посреди партии (shopFor = k, вход из игры) — сразу в игру;
// иначе — остаться в магазине (ревью 23: реклама вела обратно в магазин, а покупка — в игру).
function shopReturn(shopFor, k, metaBack, hasLevel){ return shopFor === k && metaBack === 'game' && hasLevel ? 'game' : 'shop'; }
// Награда за победу: { usedHint, usedMagnet, revived, adsWatched } — сколько раз за уровень (0 / не задано — не было), band —
// полоса сложности уровня (spec.band), first — первая победа уровня (не задано — первая). Perfect — уровень пройден без
// бустеров, ревайва и рекламы: +COINS_PERFECT и звезда. Повтор пройденного (first: false) — COINS_REPLAY монет, звезда Perfect
// всё равно ставится. → { coins, perfect }.
function levelReward(o){
  const U = UI_CFG; o = o || {};
  const perfect = !o.usedHint && !o.usedMagnet && !o.revived && !o.adsWatched;
  if (o.first === false) return { coins: U.COINS_REPLAY, perfect };
  return { coins: U.COINS_WIN + (U.COINS_BAND[o.band] || 0) + (perfect ? U.COINS_PERFECT : 0), perfect };
}
// Покупка пачки бустера k за монеты: хватает — новый сейв (монеты − SHOP_PRICE[k], заряды + SHOP_PACK), иначе отказ и тот же
// сейв (в минус не уйти). Входной сейв не меняется; старый сейв без монет — 0. → { ok, save }.
function shopBuy(save, k){
  const price = UI_CFG.SHOP_PRICE[k], coins = (save && save.coins) || 0;
  if (!price || coins < price) return { ok: false, save };
  return { ok: true, save: Object.assign({}, save, { coins: coins - price, [k]: ((save && save[k]) || 0) + UI_CFG.SHOP_PACK }) };
}
// Тап по пустому открытому бустеру: монет хватает на пачку — 'shop' (магазин), иначе 'ad' (реклама сразу, как было).
function emptyBoostAction(save, k){ return ((save && save.coins) || 0) >= UI_CFG.SHOP_PRICE[k] ? 'shop' : 'ad'; }
// Запись победы уровня li с наградой reward (levelReward) на фигуре shape: монеты копятся; звезда ставится и не снимается
// переигровкой без Perfect; альбом (задача 20) считает прохождения фигуры. Старый сейв без полей — с нуля; вход не мутирует.
// → { coins, stars, album, isNew (наклейка фигуры новая), count (сколько раз фигура пройдена, с этой победой) }.
function winRecord(save, li, reward, shape){
  const stars = Object.assign({}, save && save.stars), album = Object.assign({}, save && save.album), was = (shape && album[shape]) || 0;
  if (reward.perfect) stars[li] = 1;
  if (shape) album[shape] = was + 1;
  return { coins: ((save && save.coins) || 0) + reward.coins, stars, album, isNew: !!shape && !was, count: was + 1 };
}
// Лист победы: n чипов категорий (winCardPlan) → строка награды в rewardAt мс от открытия (после последнего чипа), монеты
// взлетают в coinAt.
function winRewardPlan(n){
  const U = UI_CFG, rewardAt = Math.max(0, n - 1) * U.WIN_CHIP_MS + U.WIN_REWARD_MS;
  return { rewardAt, coinAt: rewardAt + U.COIN_FLY_DELAY_MS };
}

// --- альбом фигур (волна 4, задача 20) ---
// Наклейки альбома: только фигуры, что встречаются в линейке levels (бесконечный хвост повторяет её же), в порядке первой
// встречи; фигуры вне линейки (сейчас Moon и 3D cross; Brick с 28.10 — уровень 1) не показываются — их не собрать. → ключи.
function albumOrder(levels, shapes){
  const out = [], seen = new Set();
  for (const l of levels || []) if (shapes[l.shape] && !seen.has(l.shape)){ seen.add(l.shape); out.push(l.shape); }
  return out;
}
// Силуэт фигуры key для альбома: тот же поворот стоя (uprightTurn по фигуре с центром в нуле), что у уровня на экране и у
// мини-силуэта карточки победы (silhouetteGrid). Нет такой фигуры — пустая сетка.
function shapeSilhouette(key){
  if (!SHAPES[key]) return { w: 0, h: 0, rows: [] };
  const p = parseShape(key), all = p.tiles.concat(p.crates);
  const c = [0, 1, 2].map(a => { const v = all.map(q => [q.x, q.y, q.z][a]); return (Math.min(...v) + Math.max(...v)) / 2; });
  const up = uprightTurn(all.map(q => [q.x - c[0], q.y - c[1], q.z - c[2]]), UI_CFG.UPRIGHT_ASPECT);
  return silhouetteGrid(p.tiles, p.crates, up.M);
}
// Контур несобранной наклейки: внешние рёбра клеток силуэта (кубики и ящики — одно целое), клетка — 10 единиц, как в
// silhouetteSVG. → d для <path> (отрезки «M x y h10» / «v10»), пустая сетка — ''.
function silhouetteOutline(g){
  if (!g || !g.w || !g.h) return '';
  const on = (x, y) => y >= 0 && y < g.h && x >= 0 && x < g.w && g.rows[y][x] !== '.';
  let d = '';
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (on(x, y)){
    const X = x * 10, Y = y * 10;
    if (!on(x, y - 1)) d += 'M' + X + ' ' + Y + 'h10';
    if (!on(x, y + 1)) d += 'M' + X + ' ' + (Y + 10) + 'h10';
    if (!on(x - 1, y)) d += 'M' + X + ' ' + Y + 'v10';
    if (!on(x + 1, y)) d += 'M' + (X + 10) + ' ' + Y + 'v10';
  }
  return d;
}
// Наклейка альбома: собрана (got) — цветной силуэт (silhouetteSVG), нет — контур (silhouetteOutline; цвет и толщина — CSS
// .wsil.off). Большая сторона — px.
function albumSVG(g, px, got){
  if (!g || !g.w || !g.h) return '';
  if (got) return silhouetteSVG(g, px);
  const k = px / Math.max(g.w, g.h), W = +(g.w * k).toFixed(1), H = +(g.h * k).toFixed(1);
  return '<svg class="wsil off" viewBox="-2 -2 ' + (g.w * 10 + 4) + ' ' + (g.h * 10 + 4) + '" width="' + W + '" height="' + H + '" aria-hidden="true"><path d="' + silhouetteOutline(g) + '"/></svg>';
}

// --- карта глав (волна 4, задача 21) ---
// Узлы карты: главы по MAP_CHAPTER уровней линейки levels; o = { maxLevel (открыт до него включительно), unlockAll, stars { li: 1 }, levels }.
// Узел: { li, n, done (пройден: li < maxLevel), cur (текущий — последний открытый; за концом линейки — последний узел карты),
// locked (закрыт и не Unlock all), star (Perfect), gate (механика, с которой знакомит уровень: 'ice' / 'mystery' / 'chain' | null),
// x (% ширины, MAP_WAVE), y (px от верха дорожки главы) }. Глава: { k, from, to, stars, open, nodes }.
// → { chapters, cur, endless (номер уровня хвоста за линейкой с нуля, если до него дошли; иначе −1), stars (всего Perfect) }.
function chapterMap(o){
  const U = UI_CFG, L = o.levels || [], total = L.length, per = U.MAP_CHAPTER, ml = Math.max(0, o.maxLevel | 0), st = o.stars || {};
  const cur = Math.min(ml, total - 1), chapters = [];
  for (let from = 0, k = 1; from < total; from += per, k++){
    const nodes = [];
    for (let li = from; li < Math.min(total, from + per); li++){
      const j = li - from, done = li < ml, isCur = li === cur;
      nodes.push({ li, n: li + 1, done, cur: isCur, locked: !done && !isCur && !o.unlockAll, star: !!st[li], gate: (L[li] && L[li].intro) || null,
        x: U.MAP_WAVE[j % U.MAP_WAVE.length], y: U.MAP_PAD_PX + j * U.MAP_STEP_PX });
    }
    chapters.push({ k, from, to: from + nodes.length - 1, stars: nodes.filter(n => n.star).length, open: !!o.unlockAll || from <= ml, nodes });
  }
  return { chapters, cur, endless: ml >= total ? ml : -1, stars: Object.keys(st).length };
}
// Прокрутка карты: узел на высоте y (px от верха содержимого) — на MAP_FOCUS высоты окна view, в пределах [0, full − view].
function mapScroll(y, view, full){ return Math.max(0, Math.min(full - view, Math.round(y - view * UI_CFG.MAP_FOCUS))); }
// Место тоста поверх окна (metaToast, задача 23): под карточкой, если там хватает h + 2·gap; иначе — внутри карточки над её нижней
// кнопкой (edge — верх кнопки, null — низ карточки): высокая карта глав, тост не ложится на заголовок главы. fr, card — { top,
// bottom } в px экрана; ответ — { top } или { bottom } в px от краёв кадра.
// above — над карточкой (лист победы снизу: «Daily puzzle unlocked!» не ложится на кнопку и чипы).
function metaToastSpot(fr, card, edge, h, gap, above){
  if (above) return { bottom: Math.round(fr.bottom - card.top + gap) };
  if (fr.bottom - card.bottom >= h + 2 * gap) return { top: Math.round(card.bottom + gap - fr.top) };
  return { bottom: Math.round(fr.bottom - (edge == null ? card.bottom : edge) + gap) };
}

// --- ежедневный пазл (волна 4, задача 22) ---
// Тост «Daily puzzle unlocked!» (ревью 23): победа подняла прогресс через DAILY_UNLOCK (before < U ≤ after) и игроку ещё не
// говорили (save.dailyNews). Старый сейв, уже прошедший 20-й, молчит — для него кнопка в меню открыта давно.
function dailyUnlockNews(save, before, after){ const U = UI_CFG.DAILY_UNLOCK; return before < U && after >= U && !(save && save.dailyNews); }
// Дата — строка 'YYYY-MM-DD' (локальный день игрока). Арифметика дней — без Date: номер дня по григорианскому календарю.
function dayNum(ds){
  let y = +ds.slice(0, 4), m = +ds.slice(5, 7), d = +ds.slice(8, 10);
  if (m <= 2) y--;
  const era = Math.floor(y / 400), yoe = y - era * 400, doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  return era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy - 719468;   // 1970-01-01 → 0
}
function dayOfYear(ds){ return dayNum(ds) - dayNum(ds.slice(0, 4) + '-01-01') + 1; }
// Ключ дня из Date (оболочка передаёт new Date() — только для этого): локальные год, месяц, число.
function dayKey(dt){ const p = (v) => (v < 10 ? '0' : '') + v; return dt.getFullYear() + '-' + p(dt.getMonth() + 1) + '-' + p(dt.getDate()); }
// Хеш строки (FNV-1a, 32 бита) — сид mulberry32 для даты.
function strHash(str){ let h = 0x811C9DC5; for (let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
const DAY_NAMES = ['Thursday', 'Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday'];   // 1970-01-01 — четверг
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// «Sunday, October 18» — подпись экрана дня.
function dateLabel(ds){ const n = dayNum(ds); return DAY_NAMES[((n % 7) + 7) % 7] + ', ' + MONTH_NAMES[+ds.slice(5, 7) - 1] + ' ' + +ds.slice(8, 10); }
// Ежедневный пазл открыт: пройдено DAILY_UNLOCK уровней линейки.
function dailyUnlocked(maxLevel){ return (maxLevel | 0) >= UI_CFG.DAILY_UNLOCK; }
// Механики, которые игрок уже встречал: уровень-знакомство (intro) линейки templates пройден (maxLevel > его номера с нуля).
const DAILY_MECH_KEY = { ice: 'ice', mystery: 'mystery', chain: 'chains' };   // механика → поле спецификации
function dailyMechs(maxLevel, templates){
  return Object.keys(DAILY_MECH_KEY).filter(k => { const i = templates.findIndex(l => l && l.intro === k); return i >= 0 && (maxLevel | 0) > i; });
}
// Спецификация уровня дня — детерминированно от даты (mulberry32(strHash(дата))): шаблон из уровней DAILY_FROM.. линейки
// templates, новый сид, без знакомства (intro), n = 1000 + день года (номер вне линейки; хвост его не трогает). maxLevel (задан) —
// ступень игрока: механики, которых он не встречал (dailyMechs), снимаются; шаблон и сид от ступени не зависят.
function dailySpec(ds, templates, maxLevel){
  const U = UI_CFG, rnd = mulberry32(strHash(ds)), pool = templates.slice(U.DAILY_FROM);
  const base = pool[Math.floor(rnd() * pool.length)], seed = U.DAILY_SEED0 + Math.floor(rnd() * U.DAILY_SEED_SPAN);
  const spec = Object.assign({}, base, { n: 1000 + dayOfYear(ds), seed, intro: null, daily: ds });
  if (maxLevel !== undefined){
    const met = dailyMechs(maxLevel, templates);
    for (const k in DAILY_MECH_KEY) if (!met.includes(k)) spec[DAILY_MECH_KEY[k]] = 0;
    if (base.deep && !met.includes('ice')) spec.frost = 0;   // глубокий уровень (v3): лёд задают thaw/frost, а не ice
  }
  return spec;
}
// Уровень дня: buildLevelFrom по dailySpec (без запрета категорий); генератор не нашёл раскладку — следующий сид. Ловится только
// это; прочие ошибки уходят наверх (оболочка пишет их в журнал).
function dailyLevel(ds, templates, maxLevel){
  const U = UI_CFG, spec = dailySpec(ds, templates, maxLevel);
  for (let k = 0; k < U.DAILY_TRIES; k++){
    try { return buildLevelFrom(Object.assign({}, spec, { seed: spec.seed + k * U.DAILY_SEED_STEP }), spec.n - 1, []); }
    catch (e) { if (!/no solvable layout/.test(e && e.message)) throw e; }
  }
  throw new Error('daily level ' + ds + ': generator found no solvable layout');
}
// Серия дней по сейву (save.daily = { last — день последней награды, streak, best, total }; старый сейв — {}): награда сегодня уже
// была (или часы ушли назад) — claimedToday; вчера — серия жива; раньше — сброшена (0). → { streak, claimedToday }.
function dailyStreak(save, ds){
  const d = (save && save.daily) || {};
  if (!d.last) return { streak: 0, claimedToday: false };
  const gap = dayNum(ds) - dayNum(d.last);
  if (gap <= 0) return { streak: d.streak || 0, claimedToday: true };
  return { streak: gap === 1 ? d.streak || 0 : 0, claimedToday: false };
}
// Победа в уровне дня: первая за день — DAILY_COINS монет и +1 к серии (новый сейв); повтор того же дня — без награды, тот же сейв.
// Прогресс линейки, звёзды и альбом не трогаются. → { save, coins (начислено), streak, first }.
function dailyClaim(save, ds){
  const st = dailyStreak(save, ds);
  if (st.claimedToday) return { save, coins: 0, streak: st.streak, first: false };
  const d = (save && save.daily) || {}, streak = st.streak + 1;
  const daily = { last: ds, streak, best: Math.max(d.best || 0, streak), total: (d.total || 0) + 1 };
  return { save: Object.assign({}, save, { coins: ((save && save.coins) || 0) + UI_CFG.DAILY_COINS, daily }), coins: UI_CFG.DAILY_COINS, streak, first: true };
}

// ——— Версия 11 (PRT-26, 29.11): порядок уровней, облегчение по полосе, помощь после проигрышей, сундук ———
// level_order: какой уровень (номер в levels.json, с 1) играть на позиции N. → { order: индексы с 0 по позициям (полная перестановка: что
// не перечислено — следом по возрастанию) | null — как в levels.json, err: null | причина }. Пусто ([], "", null) — null без ошибки.
// Ошибочный ключ (не массив, не целое, вне 1..N, повтор) отвергается целиком — оболочка пишет причину в журнал.
function parseLevelOrder(v, N){
  if (typeof v === 'string'){ if (!v.trim()) return { order: null, err: null }; try { v = JSON.parse(v); } catch (e) { return { order: null, err: 'not JSON' }; } }
  if (v === null || v === undefined || (Array.isArray(v) && !v.length)) return { order: null, err: null };
  if (!Array.isArray(v)) return { order: null, err: 'not an array' };
  const seen = new Set(), out = [];
  for (const x of v){
    const n = Number(x);
    if (!Number.isInteger(n) || n < 1 || n > N) return { order: null, err: 'bad level ' + JSON.stringify(x) + ' (1..' + N + ')' };
    if (seen.has(n)) return { order: null, err: 'repeated level ' + n };
    seen.add(n); out.push(n - 1);
  }
  for (let i = 0; i < N; i++) if (!seen.has(i + 1)) out.push(i);
  return { order: out.every((x, i) => x === i) ? null : out, err: null };
}
// tray_slots_by_band / cat_open_by_band: { easy, mid, hard } → только целые в [lo, hi]; прочие ключи и значения отбрасываются.
// Облегчение «не меньше глобального» обеспечивает levelEase (ПРАВИЛА): меньшее значение ничего не меняет.
function parseBandMap(v, lo, hi){
  if (typeof v === 'string'){ try { v = JSON.parse(v); } catch (e) { return {}; } }
  const out = {}; if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const k of ['easy', 'mid', 'hard']){ const n = Number(v[k]); if (Number.isInteger(n) && n >= lo && n <= hi) out[k] = n; }
  return out;
}
// Скрытая тема (версия 12, PRT-26): hidden_theme (true/false, строкой тоже; по умолчанию true), hidden_theme_from_level (позиция с 1, целое
// ≥ 1; 45), hidden_reveal_after (слов в слоте до имени, целое 1–8; 2). Неверное значение — по умолчанию; не задано (undefined) — тоже.
function parseHiddenCfg(on, from, reveal){
  const v = x => { if (typeof x === 'string'){ try { return JSON.parse(x); } catch (e) { return x; } } return x; };
  const int = (x, d, lo, hi) => { const n = Number(v(x)); return x !== undefined && x !== null && x !== '' && Number.isInteger(n) && n >= lo && n <= hi ? n : d; };
  const o = v(on);
  return { on: !(o === false || o === 0 || o === 'false' || o === 'off'), from: int(from, 45, 1, 100000), reveal: int(reveal, 2, 1, 8) };
}
// assist_after_fails: после N проигрышей подряд на одном уровне следующая попытка — с +1 местом лотка (0 — выключено).
function assistExtra(fails, N){ return N > 0 && (fails | 0) >= N ? 1 : 0; }
// Открытие сундука: монеток в полёте (по одной на COIN_PER_FLY монет, 3–8), частиц вспышки, длительность «подскока» крышки, мс.
function chestFx(coins, gold){ return { n: Math.max(3, Math.min(8, Math.round((coins | 0) / 3))), sparks: gold ? 26 : 16, pop: gold ? 420 : 320 }; }
/* КОНЕЦ ЛОГИКИ UI */

/* УРОВНИ */
// Заморожено tune.mjs — не править руками.
const LEVELS = [
{"n":1,"shape":"slab","K":3,"props":0,"bury":0.16,"ice":0,"mystery":0,"chains":0,"band":"onboard","intro":null,"seed":101132},
{"n":2,"shape":"cactus3","K":4,"band":"onboard","intro":null,"deep":1,"seed":302351,"mix":10,"dw":4,"thaw":0,"frost":0,"mystery":0,"chains":0},
{"n":3,"shape":"star3","K":7,"band":"easy","intro":null,"deep":1,"seed":303249,"mix":10,"dw":8,"thaw":0,"frost":0,"mystery":0,"chains":0},
{"n":4,"shape":"pig3","K":7,"band":"mid","intro":null,"deep":1,"seed":304887,"mix":100,"dw":8,"thaw":0,"frost":0,"mystery":0,"chains":0},
{"n":5,"shape":"cathead3","K":7,"band":"easy","intro":null,"deep":1,"seed":305637,"mix":40,"dw":0,"thaw":0,"frost":0,"mystery":0,"chains":0},
{"n":6,"shape":"robot3","K":7,"band":"mid","intro":null,"deep":1,"seed":308126,"mix":40,"dw":0,"thaw":0,"frost":0,"mystery":0,"chains":0},
{"n":7,"shape":"mushroom3","K":7,"band":"easy","intro":"ice","deep":1,"seed":309357,"mix":10,"dw":4,"thaw":3,"frost":0.25,"mystery":0,"chains":0},
{"n":8,"shape":"bee4","K":7,"band":"mid","intro":null,"deep":1,"seed":310810,"mix":6,"dw":0,"thaw":3,"frost":0.8,"mystery":0,"chains":0,"swaps":[[21,3],[5,4],[8,20],[26,25],[8,9],[22,19],[19,6],[2,0]]},
{"n":9,"shape":"bear3","K":9,"band":"hard","intro":null,"deep":1,"seed":309340,"mix":3,"dw":8,"thaw":5,"frost":1,"mystery":0,"chains":0,"swaps":[[31,17],[34,23],[5,18],[21,14],[15,21],[17,10],[31,0],[14,31],[8,3],[20,21],[18,16],[14,13],[10,15],[6,7],[15,19],[17,1],[25,5],[23,12],[11,15],[21,3],[2,10],[6,19],[13,14],[24,7],[24,14],[7,6],[21,7],[7,0],[23,3],[20,6],[12,31],[16,4],[23,33],[13,17],[25,12],[24,8],[19,21],[17,23],[6,33],[18,19],[17,21],[16,25],[13,33],[24,8],[25,6],[10,33],[19,31],[31,19],[7,16],[25,31],[0,14],[33,14],[10,9],[19,11],[15,13],[19,5],[14,21],[3,16],[5,12],[3,5],[23,24],[23,19],[33,13],[7,33],[19,15],[21,5],[23,12],[17,25],[20,23],[0,1],[23,6],[3,19],[21,11],[25,3],[5,10],[4,6],[17,4],[4,15],[34,14],[22,12],[16,15],[21,15],[25,34],[2,21],[11,34],[25,19],[22,25],[25,3],[17,24],[21,25],[21,18],[18,12],[7,33],[21,19],[8,22],[33,31],[4,25],[17,8],[16,4],[24,34],[31,5],[33,15],[4,7],[17,24],[24,22],[10,16],[17,33],[16,11],[25,11],[22,34],[34,7],[20,14],[20,23],[15,8],[25,10],[31,25],[7,14],[31,22],[14,0],[15,1],[12,1],[12,23],[19,25],[12,18],[3,25],[17,24],[21,1],[25,33],[23,34],[5,24],[19,17],[34,6],[9,22],[3,7],[22,16],[22,16],[23,22],[10,19],[3,6],[5,0],[6,20],[5,21],[7,2],[23,17],[24,15],[6,19],[34,13],[16,3],[17,11],[13,10],[6,20]]},
{"n":10,"shape":"tree3","K":8,"band":"easy","intro":null,"deep":1,"seed":312236,"mix":6,"dw":0,"thaw":3,"frost":1,"mystery":0,"chains":0},
{"n":11,"shape":"crown3","K":7,"band":"hard","intro":null,"deep":1,"seed":312579,"mix":6,"dw":0,"thaw":3,"frost":1,"mystery":0,"chains":0,"swaps":[[29,11],[22,12],[17,0],[25,30],[31,12],[5,31],[24,10],[19,2],[15,11],[9,3],[17,21],[30,20],[19,0],[9,15],[9,14],[17,11],[6,17],[24,0],[14,19],[4,13],[26,28],[2,24],[17,10],[4,25],[23,21],[2,3],[0,20],[9,23],[9,30],[27,7],[9,11],[12,10],[31,3],[0,31],[2,22],[22,9],[29,13],[24,29],[29,31],[31,24],[15,4],[11,9],[27,16],[24,28],[17,25],[25,24],[20,11],[22,29],[28,0],[1,16],[21,26],[8,2],[11,29],[20,25],[11,25],[23,10],[28,19],[25,4],[31,29],[23,28],[25,7],[2,6],[17,26],[28,17],[21,19],[9,29],[24,29],[7,8],[18,1],[4,6],[11,5],[28,17],[19,26],[7,10],[21,0],[15,1],[26,14],[30,1],[23,0],[10,3],[12,26],[25,14],[31,24],[2,23],[2,17]],"avoid":["Farm","Clothes","Shapes","Drinks","School","Landscapes","Flowers","Countries","Vehicles","Desserts","Birds","Money","Family","Sleep","Languages","Asian food","Sizes","Vegetables","Wild animals","Colors","Numbers","Trees","Cooking","Shoes"]},
{"n":12,"shape":"lantern3","K":9,"band":"easy","intro":"mystery","deep":1,"seed":312811,"mix":10,"dw":4,"thaw":2,"frost":0.9,"mystery":3,"chains":0,"avoid":["Camping","Ocean","Insects","Wedding","Movie genres","Body","Dog breeds","Farm","Clothes","Shapes","Drinks","School","Landscapes","Flowers","Countries","Vehicles","Desserts","Birds","Money","Family","Sleep","Languages","Asian food","Sizes"]},
{"n":13,"shape":"house3","K":8,"band":"mid","intro":null,"deep":1,"seed":319037,"mix":3,"dw":8,"thaw":3,"frost":0.8,"mystery":3,"chains":0,"swaps":[[18,10],[2,4],[16,4],[4,12],[32,1]],"avoid":["Shoes","Games","Time units","Fabrics","Jewelry","Dances","Capitals","Meat","Mail","Camping","Ocean","Insects","Wedding","Movie genres","Body","Dog breeds","Farm","Clothes","Shapes","Drinks","School","Landscapes","Flowers","Countries"]},
{"n":14,"shape":"owl3","K":9,"band":"hard","intro":null,"deep":1,"seed":316457,"mix":3,"dw":8,"thaw":5,"frost":1,"mystery":0,"chains":0,"swaps":[[15,4],[13,6],[18,32],[5,0],[11,33],[21,14],[15,17],[4,26],[1,18],[31,16],[32,15],[33,4],[11,25],[20,18],[7,24],[6,4],[15,32],[17,3],[4,11],[34,15],[20,21],[23,2],[15,24],[19,4],[22,13],[15,11],[23,26],[7,19],[19,16],[4,20],[10,15],[7,23],[16,31],[26,8],[10,26],[13,2],[7,30],[16,10],[15,25],[23,17],[17,22],[0,5],[21,5],[24,16],[9,12],[22,25],[11,31],[7,3],[34,5],[6,25],[12,38],[31,12],[17,24],[9,12],[17,31],[19,4],[22,12],[0,25],[10,17],[18,19],[5,12],[11,21],[30,14],[1,18],[14,3],[38,11],[11,12],[31,2],[1,18]]},
{"n":15,"shape":"penguin3","K":8,"band":"easy","intro":null,"deep":1,"seed":317910,"mix":10,"dw":8,"thaw":3,"frost":0.9,"mystery":0,"chains":0},
{"n":16,"shape":"pumpkin3","K":9,"band":"mid","intro":null,"deep":1,"seed":317217,"mix":10,"dw":8,"thaw":3,"frost":1,"mystery":2,"chains":0,"swaps":[[35,36],[10,3],[28,17],[18,45],[3,1],[19,15],[33,32],[29,6],[21,30],[8,33],[36,20],[36,2],[33,35],[5,23],[23,5],[9,10],[9,36],[30,29],[30,11],[21,45],[16,29],[19,11],[20,15],[16,22],[33,20],[28,8],[19,35],[16,22],[1,8],[21,33],[16,0],[30,35],[13,29],[45,16],[33,20],[23,33],[35,22]]},
{"n":17,"shape":"strawberry3","K":7,"band":"hard","intro":null,"deep":1,"seed":317856,"mix":6,"dw":4,"thaw":3,"frost":0.85,"mystery":0,"chains":0,"swaps":[[9,19],[2,24],[22,21],[12,28],[12,25],[3,19],[6,25],[7,14],[9,2],[16,1],[5,3],[13,21],[30,19],[1,16],[19,29],[30,3],[30,13],[16,14],[31,10],[10,16],[3,28],[4,21],[26,16],[0,13],[1,2],[27,19],[21,24],[22,23],[11,29],[24,2],[23,15],[15,13],[23,20],[21,16],[23,9],[40,13],[27,13],[25,15],[16,19],[29,6],[11,2],[25,16],[30,19],[31,0],[9,27],[30,11],[3,12],[19,12],[12,0],[15,14],[27,23],[4,10],[18,3],[7,17],[22,0],[13,7],[20,23],[27,40],[22,13],[2,28],[8,0],[27,24],[26,6],[31,13],[21,2],[15,14],[16,22],[12,8],[4,14],[17,16],[28,31],[1,30],[29,11],[14,13],[6,13],[14,11],[11,22],[14,31],[21,14],[1,0],[29,9],[18,24],[12,0],[29,9],[3,13],[19,28],[22,11],[10,23],[25,31],[12,40],[23,40],[27,22],[40,28],[26,27],[2,17],[3,19],[26,27],[16,24],[26,27],[0,11],[11,20],[0,22],[30,20],[7,40],[29,31],[23,22],[28,29],[2,19],[26,20],[11,17],[15,6],[30,19],[21,30],[8,0],[7,26],[0,23],[6,3],[29,5],[4,15],[11,9],[31,1],[40,21],[23,40],[7,19],[6,27]]},
{"n":18,"shape":"cupcake3","K":7,"band":"easy","intro":null,"deep":1,"seed":318421,"mix":3,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0},
{"n":19,"shape":"crown3","K":7,"band":"mid","intro":null,"deep":1,"seed":330271,"mix":6,"dw":8,"thaw":2,"frost":1,"mystery":3,"chains":0,"swaps":[[14,0],[3,10],[12,26],[39,1],[23,8],[2,28],[15,30],[12,10],[13,39],[24,25],[15,29],[15,11],[23,10],[15,31],[15,23],[8,20],[20,3],[1,23],[25,20],[7,16],[31,1],[17,2],[23,38],[18,1],[27,5],[13,29],[10,0],[9,12],[7,25],[10,4],[7,29],[24,27],[30,23],[23,9],[31,14],[28,26],[30,16],[17,2],[2,14],[31,1],[38,28],[38,7],[18,12],[30,38],[10,0],[24,23],[27,14],[13,28],[16,29],[3,11],[4,7],[28,39],[20,9],[4,30],[27,3],[31,27],[2,26],[11,1],[39,17],[17,10],[16,3],[18,30],[18,31],[3,18],[17,20],[4,6],[10,14],[27,17],[38,5],[27,14],[38,23],[17,15],[15,8],[28,20],[18,16],[8,0],[2,11],[13,23],[11,26],[13,11]]},
{"n":20,"shape":"apple3","K":9,"band":"hard","intro":null,"deep":1,"seed":326026,"mix":3,"dw":4,"thaw":3,"frost":1,"mystery":0,"chains":0,"swaps":[[6,24],[20,19],[6,19],[26,18],[20,15],[21,15],[38,15],[20,2],[3,12],[8,27],[15,24],[26,25],[28,29],[19,5],[17,10],[29,9],[17,14],[29,15],[23,17],[9,20],[4,10],[26,4],[8,28],[23,14],[10,30],[23,29],[21,14],[9,8],[28,24],[22,10]]},
{"n":21,"shape":"bell4","K":9,"band":"easy","intro":"chain","deep":1,"seed":328589,"mix":10,"dw":0,"thaw":3,"frost":1,"mystery":0,"chains":2},
{"n":22,"shape":"owl3","K":7,"band":"mid","intro":null,"deep":1,"seed":323863,"mix":10,"dw":8,"thaw":2,"frost":0.9,"mystery":2,"chains":1,"swaps":[[7,6],[24,7],[32,18],[39,35],[15,5],[1,13],[12,24],[25,39],[32,17],[22,8],[12,0]]},
{"n":23,"shape":"donut4","K":8,"band":"hard","intro":null,"deep":1,"seed":325686,"mix":3,"dw":4,"thaw":4,"frost":1,"mystery":0,"chains":2,"swaps":[[1,19],[3,5],[27,17],[20,4],[31,15],[0,21],[17,15],[31,6],[0,18],[4,24],[23,19],[12,0],[28,22],[20,0],[24,11],[28,18],[22,3],[7,14],[31,24],[20,9],[11,6],[28,1],[2,22],[3,21],[12,0],[31,32],[17,32],[26,30],[8,13],[26,31],[7,17],[29,2],[31,15],[5,19],[25,31],[38,25],[2,29],[0,9],[25,32],[8,20]]},
{"n":24,"shape":"penguin3","K":8,"band":"easy","intro":null,"deep":1,"seed":327731,"mix":3,"dw":8,"thaw":3,"frost":1,"mystery":0,"chains":0},
{"n":25,"shape":"pumpkin3","K":8,"band":"mid","intro":null,"deep":1,"seed":327334,"mix":16,"dw":0,"thaw":3,"frost":0.8,"mystery":3,"chains":0,"swaps":[[18,4],[15,36],[17,8],[11,30],[27,16],[13,23],[29,0],[36,18],[24,11],[13,23],[16,5],[3,13],[30,36],[27,23],[24,3],[6,1],[9,17],[29,36],[0,34],[16,12],[34,10],[34,29],[5,34],[6,12],[24,12],[24,18],[8,7],[30,37],[5,21],[30,8],[19,30],[16,20],[21,22],[6,22],[29,34],[28,23],[7,22],[30,8],[12,8],[9,18],[18,16],[13,2],[21,12],[18,36],[18,17],[18,36],[25,3],[22,6],[21,25],[0,24],[2,20],[14,7],[17,15]]},
{"n":26,"shape":"lemon3","K":9,"band":"hard","intro":null,"deep":1,"seed":327788,"mix":16,"dw":8,"thaw":4,"frost":1,"mystery":0,"chains":1,"swaps":[[18,16],[16,8],[31,20],[39,18],[6,5],[24,21],[51,26],[12,13],[17,8],[14,10],[10,23],[12,13],[30,19],[0,15],[20,21],[21,9],[25,9],[17,19],[8,24],[24,26],[11,17],[18,27],[11,12],[6,20],[2,26],[38,11],[17,12],[9,27],[8,21],[30,0],[40,1],[7,31],[27,38],[39,23],[30,16],[39,17],[4,40],[25,4],[6,16],[10,24],[1,23],[2,29],[14,16],[8,2],[27,17],[16,27],[10,26],[9,14],[26,15],[16,1],[9,22],[28,11],[51,30],[12,22],[38,19],[38,20],[7,22],[27,3],[29,39],[14,13],[40,20],[8,5],[3,27],[2,51],[2,25],[30,23],[20,6],[17,27],[28,0],[24,25],[3,31],[0,25],[21,40],[25,13],[24,20],[19,17],[2,4],[19,6],[6,21],[2,24],[25,3],[38,10],[1,20],[2,1],[4,21],[9,24],[0,21],[16,40],[24,21],[13,27],[11,25],[39,21],[2,22],[4,9],[40,9],[28,13],[28,22],[23,1],[16,31],[17,19],[11,30],[2,24],[18,23],[51,29],[18,15],[7,0],[1,11],[40,38],[28,15],[12,17],[16,1]]},
{"n":27,"shape":"cupcake3","K":7,"band":"easy","intro":null,"deep":1,"seed":330129,"mix":10,"dw":0,"thaw":2,"frost":0.9,"mystery":0,"chains":0},
{"n":28,"shape":"mug3","K":9,"band":"mid","intro":null,"deep":1,"seed":336281,"mix":3,"dw":4,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[6,15],[18,13],[20,18],[31,2],[29,38],[7,19],[28,22],[2,30],[7,10],[3,6],[12,11],[20,4],[4,24],[8,4],[30,2],[10,27],[10,37],[3,9],[11,1],[24,14],[31,24],[26,25],[19,16],[24,2],[21,10],[10,20],[33,22],[38,28],[19,9],[18,10],[8,31],[30,0]]},
{"n":29,"shape":"pear3","K":8,"band":"hard","intro":null,"deep":1,"seed":330482,"mix":16,"dw":4,"thaw":4,"frost":1,"mystery":0,"chains":2,"swaps":[[35,15],[22,35],[40,1],[18,25],[18,40],[15,17],[13,35],[38,30],[1,42],[22,6],[28,25],[25,1],[25,19],[42,40],[7,9],[13,3],[12,14],[14,6],[19,22],[10,0],[22,11],[9,35],[12,17],[25,40],[12,13],[7,16],[30,22]]},
{"n":30,"shape":"sheep3","K":9,"band":"easy","intro":null,"deep":1,"seed":333378,"mix":6,"dw":0,"thaw":3,"frost":1,"mystery":0,"chains":0},
{"n":31,"shape":"star4","K":8,"band":"mid","intro":null,"deep":1,"seed":332759,"mix":10,"dw":0,"thaw":3,"frost":1,"mystery":3,"chains":0,"swaps":[[3,9]]},
{"n":32,"shape":"bell4","K":9,"band":"hard","intro":null,"deep":1,"seed":343536,"mix":10,"dw":0,"thaw":3,"frost":0.85,"mystery":0,"chains":1,"swaps":[[8,26],[19,2],[17,8],[14,21],[27,10],[18,24],[19,3],[35,29],[15,8],[1,23],[31,34],[15,23],[3,29],[25,31],[2,28],[3,31],[16,4],[7,9],[30,4],[5,27],[2,33],[28,16],[7,33],[32,30],[13,27],[19,30],[32,1],[32,21],[7,0],[33,8],[27,7],[0,5],[29,20],[5,19],[23,2],[35,2],[4,14],[5,23],[26,31],[32,19],[27,9],[0,4],[25,28],[2,16],[31,15],[11,4],[18,8],[8,25],[10,26],[23,8],[32,6],[16,30],[10,20],[17,35],[19,23],[7,20],[11,12],[19,12],[6,9],[32,1],[4,6],[34,28],[25,19],[18,17],[28,5],[22,33],[12,20],[33,16],[7,25],[1,29]]},
{"n":33,"shape":"apple3","K":7,"band":"easy","intro":null,"deep":1,"seed":333408,"mix":3,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0},
{"n":34,"shape":"acorn4","K":8,"band":"mid","intro":null,"deep":1,"seed":334602,"mix":10,"dw":0,"thaw":3,"frost":0.9,"mystery":2,"chains":1,"swaps":[[34,2],[12,16],[14,9],[6,35],[4,18],[15,12]]},
{"n":35,"shape":"cathead4","K":9,"band":"hard","intro":null,"deep":1,"seed":338349,"mix":10,"dw":0,"thaw":5,"frost":1,"mystery":0,"chains":2,"swaps":[[12,34],[18,1],[8,30],[15,37],[21,25],[9,2],[1,13],[35,8],[22,17],[30,15],[25,9],[8,14],[23,36],[25,31],[24,23],[33,15],[28,35],[13,29],[23,22],[35,15],[13,17],[18,24],[25,30],[31,36]]},
{"n":36,"shape":"donut4","K":8,"band":"easy","intro":null,"deep":1,"seed":338248,"mix":10,"dw":0,"thaw":2,"frost":1,"mystery":0,"chains":0},
{"n":37,"shape":"lemon3","K":8,"band":"mid","intro":null,"deep":1,"seed":343919,"mix":3,"dw":4,"thaw":3,"frost":1,"mystery":3,"chains":0,"swaps":[[19,15],[38,3],[27,30],[23,10],[22,12],[17,12],[0,7],[3,38],[30,8],[7,15],[25,38],[31,19],[4,14],[21,37],[29,1],[4,38],[4,30],[29,15],[2,30]]},
{"n":38,"shape":"koala4","K":9,"band":"hard","intro":null,"deep":1,"seed":346445,"mix":3,"dw":8,"thaw":4,"frost":1,"mystery":0,"chains":1,"swaps":[[18,31],[12,11],[37,41],[41,6],[13,36],[40,8],[23,21],[13,10],[23,18],[36,9],[1,19],[3,4],[1,6],[1,19],[24,32],[3,1],[4,5],[22,12],[4,19],[13,19],[1,10],[17,1],[25,11],[38,13],[29,30],[17,38],[16,25],[29,23],[38,41],[24,25],[4,11],[41,40],[9,14],[37,22],[31,8],[27,21],[17,15]]},
{"n":39,"shape":"mug3","K":8,"band":"easy","intro":null,"deep":1,"seed":342644,"mix":6,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0},
{"n":40,"shape":"mitten3","K":8,"band":"mid","intro":null,"deep":1,"seed":340471,"mix":3,"dw":8,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[30,25],[1,14],[37,25],[8,31]]},
{"n":41,"shape":"pear3","K":8,"band":"hard","intro":null,"deep":1,"seed":351655,"mix":3,"dw":0,"thaw":4,"frost":0.85,"mystery":0,"chains":2,"swaps":[[22,20],[18,29],[11,9],[10,8],[37,16],[7,16],[14,28],[26,29],[8,25],[27,4],[32,37],[37,33],[22,11],[27,24],[31,3],[37,13],[8,0],[37,12],[15,14],[19,41],[14,11],[10,37],[17,25],[14,17],[9,1],[13,4],[12,22],[16,15],[25,15],[32,12],[7,32],[23,12],[12,37],[37,11],[5,28],[27,37],[12,2],[9,5],[8,32],[17,9],[26,4],[5,32],[20,7],[41,15],[22,8]]},
{"n":42,"shape":"acorn4","K":8,"band":"easy","intro":null,"deep":1,"seed":343229,"mix":3,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0},
{"n":43,"shape":"cathead4","K":8,"band":"mid","intro":null,"deep":1,"seed":352896,"mix":10,"dw":0,"thaw":2,"frost":1,"mystery":3,"chains":0,"swaps":[[27,20],[17,25],[4,6],[6,37],[15,12],[34,12],[36,33],[6,27],[12,36],[29,36],[6,1],[2,15],[12,22],[8,35]]},
{"n":44,"shape":"sheep3","K":9,"band":"hard","intro":null,"deep":1,"seed":353239,"mix":3,"dw":4,"thaw":5,"frost":1,"mystery":0,"chains":1,"swaps":[[23,11],[28,35],[7,38],[36,20],[37,26],[33,15],[1,16],[35,6],[0,25],[28,15],[24,7],[18,26],[38,6],[2,1],[12,7],[0,33],[14,0],[21,37],[6,18],[13,7],[43,24],[21,39],[22,11],[6,7],[16,24],[22,33],[22,39],[7,9],[6,9],[2,35],[11,36],[15,17],[16,39],[17,33],[13,38],[26,38],[33,11],[16,9],[21,17],[25,1],[18,2],[19,7],[3,38],[1,7],[5,17],[19,11],[10,26],[35,36],[1,3],[8,21],[23,9],[27,33],[5,0],[0,7],[11,28],[20,37],[36,26],[4,26],[1,35],[43,12],[36,6],[24,5],[24,19],[6,25],[7,13],[26,43],[3,12],[37,12],[3,36],[13,20],[14,5],[5,14],[5,19],[19,6],[5,35],[14,33],[1,27],[3,26],[7,14],[8,1],[3,24],[28,20],[5,7],[10,1]]},
{"n":45,"shape":"star4","K":8,"band":"easy","intro":null,"deep":1,"seed":347070,"mix":6,"dw":12,"thaw":2,"frost":1,"mystery":0,"chains":0,"fw":12},
{"n":46,"shape":"koala4","K":9,"band":"mid","intro":null,"deep":1,"seed":359660,"mix":3,"dw":4,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[3,32],[0,14],[30,23],[4,17]],"fw":12},
{"n":47,"shape":"strawberry3","K":7,"band":"hard","intro":null,"deep":1,"seed":360743,"mix":6,"dw":0,"thaw":3,"frost":0.85,"mystery":0,"chains":2,"swaps":[[2,12],[4,6],[29,2],[1,12],[9,13],[22,28],[27,16],[1,29],[10,31],[26,0],[27,44],[10,11],[31,24],[14,10],[18,20],[19,8],[27,44],[18,6],[22,9],[4,12],[15,24],[13,19],[29,18],[19,31],[25,23],[24,26],[17,27],[18,25],[27,31],[30,9],[28,16],[29,16],[7,25],[27,28],[25,16],[7,17],[5,4],[10,1],[28,9],[7,17],[23,17],[5,13],[6,2],[23,24],[23,10],[3,12],[44,23],[27,22],[20,2],[1,25],[22,1],[44,28],[18,12],[25,3],[28,1],[20,18],[11,8]],"fw":12},
{"n":48,"shape":"mitten3","K":8,"band":"easy","intro":null,"deep":1,"seed":350948,"mix":3,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0,"avoid":["Sauces","Dances","Zodiac","Emotions","Numbers","Construction","Trees","Languages","Gym","Sewing","Jobs","Greek gods","Fruits","Landscapes","Hats","Car parts","Family","Greek letters","Farm","Months","Circus","Road","Nuts","Body","Science"]},
{"n":49,"shape":"kettle3","K":7,"band":"mid","intro":null,"deep":1,"seed":365129,"mix":16,"dw":8,"thaw":2,"frost":1,"mystery":3,"chains":0,"swaps":[[28,13],[11,6],[11,4],[34,4],[28,12]],"fw":12},
{"n":50,"shape":"lantern3","K":9,"band":"hard","intro":null,"deep":1,"seed":352300,"mix":3,"dw":0,"thaw":4,"frost":1,"mystery":0,"chains":1,"swaps":[[34,11],[19,18],[2,23],[23,11],[8,23],[31,11],[18,0],[13,2],[34,16],[35,29],[16,11],[1,7],[27,10],[9,35],[12,27],[6,3],[35,19],[6,7],[12,31],[16,8],[2,4],[26,34],[9,7],[11,13],[19,4],[23,29],[11,26],[28,18],[21,17],[19,6],[28,10],[29,10],[35,17],[34,29],[35,4],[14,18],[19,13],[14,13],[10,29],[33,35],[0,12],[1,18],[16,2],[12,31],[10,15],[34,8],[35,3],[23,8],[9,28],[13,23],[28,26],[29,34],[18,33],[2,24],[17,10],[31,13],[28,35],[14,12],[14,24],[13,21],[23,35],[13,1],[12,1],[4,1]],"fw":12},
{"n":51,"shape":"bus3","K":8,"band":"easy","intro":null,"deep":1,"seed":354123,"mix":10,"dw":0,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":12,"avoid":["Insects","Theme park","Punctuation","Asian food","Clothes","Theater","Video games","Kitchen","Vehicles","Movie genres","Pirates","Wedding","Drinks","Garden","Sizes","Time units","Space","Measures","Spa","City","Dinosaurs","Wild animals","Patterns","Internet","Sauces","Dances","Zodiac","Emotions","Numbers","Construction","Trees","Languages","Gym","Sewing","Jobs","Greek gods","Fruits","Landscapes","Hats","Car parts","Family","Greek letters","Farm","Months","Circus","Road","Nuts","Body","Science","Punctuation","Gadgets","Supermarket","Shapes","Wild West","Pasta","Theme park","Time units","Insects","Numbers","Ocean","Construction","Sleep","Video games","Clothes","Mail","Herbs","Sewing","Cleaning","City","Colors","Cooking","Desserts","Space","Vegetables","Electricity","Makeup","Asian food","Rooms","Trees","Meat","Dog breeds","Money","Pirates","Languages","Road","Garden","Circus","Landscapes","Playground","Baby","Castle","Jobs","Fruits","Shoes","Internet","Herbs","Jewelry","Kitchen"]},
{"n":52,"shape":"cake3","K":9,"band":"mid","intro":null,"deep":1,"seed":368119,"mix":6,"dw":0,"thaw":2,"frost":1,"mystery":3,"chains":0,"swaps":[[16,18],[17,6],[38,26],[19,39],[34,5],[23,8],[15,40],[16,6],[29,23],[14,4],[2,6],[7,29],[14,5],[38,37],[4,3],[6,1],[38,36],[13,35],[12,14],[4,6],[9,14],[38,26],[16,6],[5,26],[24,33],[16,40],[7,26],[38,20],[38,22],[6,21],[18,40],[35,26],[20,17],[4,8]],"aw":9,"fw":9},
{"n":53,"shape":"gift3","K":9,"band":"hard","intro":null,"deep":1,"seed":358620,"mix":6,"dw":4,"thaw":4,"frost":1,"mystery":0,"chains":2,"swaps":[[18,23],[11,13],[16,3],[8,31],[13,7],[31,32],[31,14],[0,19],[9,16],[14,18],[20,3],[7,8]],"aw":7,"fw":7},
{"n":54,"shape":"icecream3","K":9,"band":"easy","intro":null,"deep":1,"seed":356780,"mix":10,"dw":8,"thaw":3,"frost":1,"mystery":2,"chains":0,"aw":12,"avoid":["Furniture","Books","Detective","Shoes","Superpowers","Hairstyles","Sports","Jewelry","Fishing","Tastes","Fast food","Rivers","Tools","Birds","Textures","Capitals","Weather","Animal sounds","Flowers","Halloween","Fabrics","Countries","Beach","Camping","Music","Insects","Theme park","Punctuation","Asian food","Clothes","Theater","Video games","Kitchen","Vehicles","Movie genres","Pirates","Wedding","Drinks","Garden","Sizes","Time units","Space","Measures","Spa","City","Dinosaurs","Wild animals","Patterns","Internet","Sauces","Dances","Zodiac","Emotions","Numbers","Construction","Trees","Languages","Gym","Sewing","Jobs","Greek gods","Fruits","Landscapes","Hats","Car parts","Family","Greek letters","Farm","Months","Circus","Road","Nuts","Body","Science","Punctuation","Gadgets","Supermarket","Shapes","Wild West","Pasta","Theme park","Time units","Insects","Numbers","Ocean","Construction","Sleep","Video games","Clothes","Mail","Herbs","Sewing","Cleaning","City","Colors","Cooking","Desserts","Space","Vegetables"]},
{"n":55,"shape":"rocket3","K":8,"band":"mid","intro":null,"deep":1,"seed":376030,"mix":6,"dw":8,"thaw":3,"frost":0.8,"mystery":2,"chains":1,"swaps":[[20,22]],"aw":7,"fw":7},
{"n":56,"shape":"snail3","K":9,"band":"hard","intro":null,"deep":1,"seed":358354,"mix":3,"dw":0,"thaw":5,"frost":1,"mystery":2,"chains":1,"swaps":[[27,1],[23,6],[13,5],[19,21],[18,22],[1,35],[23,4],[18,11],[20,34],[14,1],[32,4],[12,10],[1,0],[15,17],[15,29],[26,2],[35,14],[2,6],[11,10],[24,33],[26,1],[32,12],[32,3],[7,11],[30,6],[12,10],[28,1],[31,36],[9,23],[24,15],[5,33],[36,20],[18,30],[8,12],[6,21]],"aw":5,"fw":5},
{"n":57,"shape":"duck3","K":8,"band":"easy","intro":null,"deep":1,"seed":360362,"mix":6,"dw":12,"thaw":3,"frost":0.8,"mystery":0,"chains":1,"aw":11,"avoid":["Ocean","Breads","Metals","Sleep","Supermarket","Herbs","Mail","Pasta","Desserts","Cooking","Castle","Cleaning","Colors","Vegetables","Cheese","Rooms","Electricity","Makeup","Money","Meat","School","Playground","Baby","Games","Dog breeds","Furniture","Books","Detective","Shoes","Superpowers","Hairstyles","Sports","Jewelry","Fishing","Tastes","Fast food","Rivers","Tools","Birds","Textures","Capitals","Weather","Animal sounds","Flowers","Halloween","Fabrics","Countries","Beach","Camping","Music","Insects","Theme park","Punctuation","Asian food","Clothes","Theater","Video games","Kitchen","Vehicles","Movie genres","Pirates","Wedding","Drinks","Garden","Sizes","Time units","Space","Measures","Spa","City","Dinosaurs","Wild animals","Patterns","Internet","Sauces","Dances","Zodiac","Emotions","Numbers","Construction","Trees","Languages","Gym","Sewing","Jobs","Greek gods","Fruits","Landscapes","Hats","Car parts","Family"]},
{"n":58,"shape":"owl3","K":7,"band":"mid","intro":null,"deep":1,"seed":364368,"mix":3,"dw":4,"thaw":3,"frost":0.9,"mystery":0,"chains":2,"swaps":[[1,3],[0,10],[2,5],[33,31],[21,10],[33,19],[9,24],[33,5],[18,8],[15,35],[25,19],[19,30],[12,8],[35,0],[12,34],[32,19],[20,6],[9,36],[12,35],[8,14],[3,18],[5,33],[14,11],[31,3],[24,6],[9,21],[17,9],[19,5],[30,25],[18,10],[33,17],[21,0],[23,24],[0,8],[10,19],[1,15],[23,21],[36,12],[13,3],[17,32],[34,30],[11,9],[6,7],[4,23],[15,9],[23,13],[22,16],[10,9],[5,11],[17,15],[33,7],[18,34],[12,24],[13,6],[25,19],[15,30]],"aw":11,"avoid":["Road","Body","Science","Months","Greek letters","Nuts","Circus","Gadgets","Ocean","Breads","Metals","Sleep","Supermarket","Herbs","Mail","Pasta","Desserts","Cooking","Castle","Cleaning","Colors","Vegetables","Cheese","Rooms","Electricity","Makeup","Money","Meat","School","Playground","Baby","Games","Dog breeds","Furniture","Books","Detective","Shoes","Superpowers","Hairstyles","Sports","Jewelry","Fishing","Tastes","Fast food","Rivers","Tools","Birds","Textures","Capitals","Weather","Animal sounds","Flowers","Halloween","Fabrics","Countries","Beach","Camping","Music","Insects","Theme park","Punctuation","Asian food","Clothes","Theater","Video games","Kitchen","Vehicles","Movie genres","Pirates","Wedding","Drinks","Garden","Sizes","Time units","Space","Measures","Spa","City","Dinosaurs","Wild animals","Patterns","Internet","Sauces","Dances","Zodiac","Emotions","Numbers","Construction","Trees","Languages"]},
{"n":59,"shape":"bell4","K":8,"band":"hard","intro":null,"deep":1,"seed":360456,"mix":3,"dw":8,"thaw":2,"frost":1,"mystery":3,"chains":0,"swaps":[[34,33],[7,14],[7,22],[39,22],[14,9],[31,21],[17,34],[25,2],[2,30],[33,20],[29,10],[29,23],[26,21],[29,28],[12,13],[39,6]],"aw":11,"avoid":["Jobs","Gym","Sewing","Greek gods","Car parts","Family","Fruits","Road","Body","Science","Months","Greek letters","Nuts","Circus","Gadgets","Ocean","Breads","Metals","Sleep","Supermarket","Herbs","Mail","Pasta","Desserts","Cooking","Castle","Cleaning","Colors","Vegetables","Cheese","Rooms","Electricity","Makeup","Money","Meat","School","Playground","Baby","Games","Dog breeds","Furniture","Books","Detective","Shoes","Superpowers","Hairstyles","Sports","Jewelry","Fishing","Tastes","Fast food","Rivers","Tools","Birds","Textures","Capitals","Weather","Animal sounds","Flowers","Halloween","Fabrics","Countries","Beach","Camping","Music","Insects","Theme park","Punctuation","Asian food","Clothes","Theater","Video games","Kitchen","Vehicles","Movie genres","Pirates","Wedding","Drinks","Garden","Sizes","Time units","Space","Measures","Spa","City","Dinosaurs","Wild animals","Patterns","Internet"]},
{"n":60,"shape":"apple3","K":9,"band":"easy","intro":null,"deep":1,"seed":362242,"mix":6,"dw":8,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11,"avoid":["Emotions","Hats","Trees","Numbers","Farm","Languages","Zodiac","Dances","Jobs","Gym","Sewing","Greek gods","Car parts","Family","Fruits","Road","Body","Science","Months","Greek letters","Nuts","Circus","Gadgets","Ocean","Breads","Metals","Sleep","Supermarket","Herbs","Mail","Pasta","Desserts","Cooking","Castle","Cleaning","Colors","Vegetables","Cheese","Rooms","Electricity","Makeup","Money","Meat","School","Playground","Baby","Games","Dog breeds","Furniture","Books","Detective","Shoes","Superpowers","Hairstyles","Sports","Jewelry","Fishing","Tastes","Fast food","Rivers","Tools","Birds","Textures","Capitals","Weather","Animal sounds","Flowers","Halloween","Fabrics","Countries","Beach","Camping","Music","Insects","Theme park","Punctuation","Asian food","Clothes","Theater","Video games","Kitchen","Vehicles","Movie genres","Pirates","Wedding","Drinks","Garden","Sizes","Time units"]},
{"n":61,"shape":"acorn4","K":8,"band":"mid","intro":null,"deep":1,"seed":369282,"mix":3,"dw":8,"thaw":2,"frost":1,"mystery":2,"chains":0,"swaps":[[16,26],[31,25],[1,23],[0,21],[35,9],[41,25],[16,20],[18,25],[13,25],[26,15],[14,19],[20,18],[1,17],[14,31],[18,9],[32,0],[16,32],[35,19],[35,34],[33,26],[12,25],[5,27],[3,4],[28,22],[23,8],[20,21],[35,31],[28,41],[24,7],[0,2],[10,9],[19,18],[23,27],[8,13],[30,33],[16,14],[0,13],[1,20],[11,28],[0,23]],"aw":11,"avoid":["Wild animals","Construction","Internet","Wild West","Shapes","Measures","Spa","Sauces","Dinosaurs","Emotions","Hats","Trees","Numbers","Farm","Languages","Zodiac","Dances","Jobs","Gym","Sewing","Greek gods","Car parts","Family","Fruits","Road","Body","Science","Months","Greek letters","Nuts","Circus","Gadgets","Ocean","Breads","Metals","Sleep","Supermarket","Herbs","Mail","Pasta","Desserts","Cooking","Castle","Cleaning","Colors","Vegetables","Cheese","Rooms","Electricity","Makeup","Money","Meat","School","Playground","Baby","Games","Dog breeds","Furniture","Books","Detective","Shoes","Superpowers","Hairstyles","Sports","Jewelry","Fishing","Tastes","Fast food","Rivers","Tools","Birds","Textures","Capitals","Weather","Animal sounds","Flowers","Halloween","Fabrics","Countries","Beach","Camping","Music","Insects","Theme park","Punctuation","Asian food","Clothes","Theater","Video games","Kitchen"]},
{"n":62,"shape":"tulip3","K":9,"band":"hard","intro":null,"deep":1,"seed":363890,"mix":16,"dw":4,"thaw":5,"frost":1,"mystery":2,"chains":2,"swaps":[[42,15],[32,17],[3,7],[32,45],[8,42]],"aw":11,"avoid":["Patterns","Drinks","Space","Garden","Sizes","City","Wedding","Movie genres","Wild animals","Construction","Internet","Wild West","Shapes","Measures","Spa","Sauces","Dinosaurs","Emotions","Hats","Trees","Numbers","Farm","Languages","Zodiac","Dances","Jobs","Gym","Sewing","Greek gods","Car parts","Family","Fruits","Road","Body","Science","Months","Greek letters","Nuts","Circus","Gadgets","Ocean","Breads","Metals","Sleep","Supermarket","Herbs","Mail","Pasta","Desserts","Cooking","Castle","Cleaning","Colors","Vegetables","Cheese","Rooms","Electricity","Makeup","Money","Meat","School","Playground","Baby","Games","Dog breeds","Furniture","Books","Detective","Shoes","Superpowers","Hairstyles","Sports","Jewelry","Fishing","Tastes","Fast food","Rivers","Tools","Birds","Textures","Capitals","Weather","Animal sounds","Flowers","Halloween","Fabrics","Countries","Beach","Camping","Music"]},
{"n":63,"shape":"house3","K":9,"band":"easy","intro":null,"deep":1,"seed":365713,"mix":10,"dw":0,"thaw":2,"frost":1,"mystery":2,"chains":0,"aw":11,"avoid":["Punctuation","Landscapes","Kitchen","Pirates","Theater","Theme park","Video games","Clothes","Time units","Patterns","Drinks","Space","Garden","Sizes","City","Wedding","Movie genres","Wild animals","Construction","Internet","Wild West","Shapes","Measures","Spa","Sauces","Dinosaurs","Emotions","Hats","Trees","Numbers","Farm","Languages","Zodiac","Dances","Jobs","Gym","Sewing","Greek gods","Car parts","Family","Fruits","Road","Body","Science","Months","Greek letters","Nuts","Circus","Gadgets","Ocean","Breads","Metals","Sleep","Supermarket","Herbs","Mail","Pasta","Desserts","Cooking","Castle","Cleaning","Colors","Vegetables","Cheese","Rooms","Electricity","Makeup","Money","Meat","School","Playground","Baby","Games","Dog breeds","Furniture","Books","Detective","Shoes","Superpowers","Hairstyles","Sports","Jewelry","Fishing","Tastes","Fast food","Rivers","Tools","Birds","Textures","Capitals","Weather"]},
{"n":64,"shape":"cake3","K":9,"band":"mid","intro":null,"deep":1,"seed":372124,"mix":6,"dw":8,"thaw":2,"frost":0.8,"mystery":3,"chains":1,"swaps":[[32,24],[13,6],[27,18],[22,13],[19,22],[18,32],[4,17],[17,40],[33,17],[2,15],[34,8],[20,16],[32,40],[23,0],[2,8],[35,24],[4,35],[22,31],[11,7],[19,33],[3,2],[31,32],[19,16],[34,1],[7,12],[14,35],[36,5],[20,0],[23,8],[22,12],[22,21],[23,11],[36,24],[32,12],[24,20],[16,8],[15,7],[4,17],[6,8],[0,24],[9,21],[2,34],[19,14],[37,36],[9,32],[23,17],[21,1],[35,30],[1,3],[27,21],[11,17],[22,5],[13,20],[33,30],[20,35],[3,21],[0,35],[21,19],[3,4],[35,4],[2,0],[32,19],[33,10],[19,3],[35,19],[30,19],[33,19],[6,27],[11,23],[10,4],[2,27],[4,12],[21,11],[13,11],[10,37],[27,31],[32,1],[6,2],[14,8],[32,20],[11,0],[0,12],[11,16],[4,23],[1,31],[1,10],[30,23],[37,2],[0,30],[6,33],[30,12],[40,16],[33,10],[20,16],[31,19],[17,2],[19,6],[22,9],[18,1],[23,32],[12,24],[19,24],[27,6],[15,34],[21,30],[6,15],[4,10],[40,8],[0,5],[35,1],[30,17],[9,18],[35,30],[23,13],[4,37],[37,23],[30,8],[31,16],[4,16],[35,4],[34,11],[16,12],[17,21],[31,9],[33,22],[7,6],[5,35],[14,31],[6,9],[35,12],[23,30],[13,10],[22,18],[23,34],[13,23],[30,32],[30,15],[6,5],[27,14],[7,9],[9,13],[14,33],[24,33],[0,20],[14,23],[23,20],[12,6],[22,30],[11,21],[13,10],[23,24],[7,37],[5,22],[1,5],[33,31],[13,27],[4,20],[7,30],[3,30],[17,10],[30,27],[23,31],[5,16],[23,19],[11,33],[9,8],[4,36],[17,23],[10,17],[13,32],[5,21],[20,2],[24,33],[8,9],[7,16],[7,24],[6,33],[22,17],[20,16],[6,3],[22,23],[12,21],[1,27],[27,32],[8,10],[33,27],[12,15],[24,20],[3,40],[35,40],[21,6],[32,40],[14,23],[33,40],[18,30],[34,20],[7,19],[15,24],[8,17],[34,22]],"aw":11,"avoid":["Countries","Beach","Animal sounds","Camping","Flowers","Music","Vehicles","Halloween","Asian food","Punctuation","Landscapes","Kitchen","Pirates","Theater","Theme park","Video games","Clothes","Time units","Patterns","Drinks","Space","Garden","Sizes","City","Wedding","Movie genres","Wild animals","Construction","Internet","Wild West","Shapes","Measures","Spa","Sauces","Dinosaurs","Emotions","Hats","Trees","Numbers","Farm","Languages","Zodiac","Dances","Jobs","Gym","Sewing","Greek gods","Car parts","Family","Fruits","Road","Body","Science","Months","Greek letters","Nuts","Circus","Gadgets","Ocean","Breads","Metals","Sleep","Supermarket","Herbs","Mail","Pasta","Desserts","Cooking","Castle","Cleaning","Colors","Vegetables","Cheese","Rooms","Electricity","Makeup","Money","Meat","School","Playground","Baby","Games","Dog breeds","Furniture","Books","Detective","Shoes","Superpowers","Hairstyles","Sports","Jewelry"]},
{"n":65,"shape":"gift3","K":8,"band":"hard","intro":null,"deep":1,"seed":365881,"mix":10,"dw":4,"thaw":3,"frost":0.85,"mystery":0,"chains":1,"swaps":[[7,3],[16,19],[12,3],[4,34],[20,30],[3,5],[22,5],[12,7],[15,31],[19,24],[3,10],[18,27],[0,10],[15,28],[15,3],[5,9],[8,9],[2,34],[22,29],[16,20],[6,31],[8,32],[9,0],[7,12],[1,10],[44,2],[21,14],[13,24],[23,8],[44,1],[2,21],[19,15],[16,21],[16,1],[0,4],[23,27],[9,17],[32,44],[19,1],[7,28],[6,15],[9,2],[28,3],[16,45],[34,29],[19,7],[17,21],[15,17],[19,18],[2,25],[24,26],[26,27],[15,1],[25,30],[32,22],[9,30],[29,26],[12,45],[16,2],[19,10],[15,34],[45,12],[5,22],[4,25],[44,18],[26,2],[11,6],[23,4],[0,17],[28,9],[11,4],[30,0],[12,32],[12,24],[28,21],[27,0],[45,11],[21,6],[19,25],[21,45],[28,26],[25,44],[17,23],[28,16],[31,28],[19,34],[27,16],[3,45],[18,31],[31,18],[20,17],[5,11],[23,26],[11,30],[25,27],[21,31],[10,13],[4,23],[19,32],[25,20],[16,8],[25,44],[18,32],[34,18],[34,17],[12,22],[11,0],[32,23],[24,14],[2,19],[34,20],[19,11],[17,12],[22,29],[7,19],[24,32],[32,21],[24,21],[32,21],[23,20],[19,18],[28,3],[4,29],[10,45],[11,28],[14,24],[18,28],[17,0],[3,30],[21,0],[28,20],[17,44],[31,12],[9,7],[19,17],[11,31],[0,44],[10,45],[22,3],[3,23],[0,23],[19,8],[29,9],[19,0],[21,9],[32,10],[13,28],[21,28],[12,23],[45,19],[11,44],[8,44],[10,4],[30,4],[23,11],[3,25],[15,19],[34,0],[6,16],[9,0],[18,16],[0,13],[2,45],[3,10],[20,28],[10,45],[2,4],[30,34],[44,4],[11,13],[19,7],[45,24],[18,17],[10,27],[11,12],[25,30],[11,31],[7,30],[10,44],[16,18],[26,11],[14,10],[24,21],[20,7],[22,27],[2,0],[10,29],[1,6],[25,14],[7,21],[22,17],[6,45],[24,9],[44,24],[21,28]],"aw":11,"avoid":["Rivers","Capitals","Tools","Insects","Tastes","Fast food","Birds","Textures","Weather","Countries","Beach","Animal sounds","Camping","Flowers","Music","Vehicles","Halloween","Asian food","Punctuation","Landscapes","Kitchen","Pirates","Theater","Theme park","Video games","Clothes","Time units","Patterns","Drinks","Space","Garden","Sizes","City","Wedding","Movie genres","Wild animals","Construction","Internet","Wild West","Shapes","Measures","Spa","Sauces","Dinosaurs","Emotions","Hats","Trees","Numbers","Farm","Languages","Zodiac","Dances","Jobs","Gym","Sewing","Greek gods","Car parts","Family","Fruits","Road","Body","Science","Months","Greek letters","Nuts","Circus","Gadgets","Ocean","Breads","Metals","Sleep","Supermarket","Herbs","Mail","Pasta","Desserts","Cooking","Castle","Cleaning","Colors","Vegetables","Cheese","Rooms","Electricity","Makeup","Money","Meat","School","Playground","Baby","Games","Dog breeds"]},
{"n":66,"shape":"fish3","K":7,"band":"easy","intro":null,"deep":1,"seed":367889,"mix":3,"dw":0,"thaw":3,"frost":1,"mystery":0,"chains":0,"aw":11,"avoid":["Fishing","Books","Hairstyles","Furniture","Detective","Fabrics","Shoes","Superpowers","Rivers","Capitals","Tools","Insects","Tastes","Fast food","Birds","Textures","Weather","Countries","Beach","Animal sounds","Camping","Flowers","Music","Vehicles","Halloween","Asian food","Punctuation","Landscapes","Kitchen","Pirates","Theater","Theme park","Video games","Clothes","Time units","Patterns","Drinks","Space","Garden","Sizes","City","Wedding","Movie genres","Wild animals","Construction","Internet","Wild West","Shapes","Measures","Spa","Sauces","Dinosaurs","Emotions","Hats","Trees","Numbers","Farm","Languages","Zodiac","Dances","Jobs","Gym","Sewing","Greek gods","Car parts","Family","Fruits","Road","Body","Science","Months","Greek letters","Nuts","Circus","Gadgets","Ocean","Breads","Metals","Sleep","Supermarket","Herbs","Mail","Pasta","Desserts","Cooking","Castle","Cleaning","Colors","Vegetables","Cheese","Rooms"]},
{"n":67,"shape":"rocket3","K":8,"band":"mid","intro":null,"deep":1,"seed":367751,"mix":6,"dw":8,"thaw":3,"frost":1,"mystery":3,"chains":0,"swaps":[[10,24]],"aw":11,"avoid":["Games","Electricity","School","Makeup","Baby","Meat","Dog breeds","Fishing","Books","Hairstyles","Furniture","Detective","Fabrics","Shoes","Superpowers","Rivers","Capitals","Tools","Insects","Tastes","Fast food","Birds","Textures","Weather","Countries","Beach","Animal sounds","Camping","Flowers","Music","Vehicles","Halloween","Asian food","Punctuation","Landscapes","Kitchen","Pirates","Theater","Theme park","Video games","Clothes","Time units","Patterns","Drinks","Space","Garden","Sizes","City","Wedding","Movie genres","Wild animals","Construction","Internet","Wild West","Shapes","Measures","Spa","Sauces","Dinosaurs","Emotions","Hats","Trees","Numbers","Farm","Languages","Zodiac","Dances","Jobs","Gym","Sewing","Greek gods","Car parts","Family","Fruits","Road","Body","Science","Months","Greek letters","Nuts","Circus","Gadgets","Ocean","Breads","Metals","Sleep","Supermarket","Herbs","Mail","Pasta"]},
{"n":68,"shape":"cathead4","K":9,"band":"hard","intro":null,"deep":1,"seed":374273,"mix":6,"dw":0,"thaw":5,"frost":0.85,"mystery":3,"chains":1,"swaps":[[33,9],[19,34],[8,30],[30,12],[23,13],[21,37],[35,12],[12,35],[18,15],[28,7],[2,6],[29,16],[23,27],[21,9],[37,0],[8,18],[3,24],[3,33],[18,12],[14,3],[27,25],[6,4],[20,33],[13,17],[33,30],[24,37],[7,21],[35,22],[3,33],[13,7],[1,4],[7,16],[24,10],[2,1],[33,17],[10,0],[36,21],[25,21],[15,10],[3,24],[7,21],[3,16],[28,20],[27,34],[24,35],[29,8],[34,23],[24,2],[27,30],[10,36],[9,27],[20,4],[34,12],[14,13],[21,18],[21,16],[30,17],[7,0],[20,17],[16,37],[14,9],[9,8],[16,12],[36,37],[0,7],[0,34],[15,10],[9,7],[34,33],[7,14],[26,29],[19,9],[13,14],[27,19],[18,8],[33,13],[18,20],[19,23],[9,22],[28,35],[0,17],[14,34],[26,8],[7,8],[27,28],[2,27],[11,27],[22,11],[2,28],[34,30],[36,34],[27,6],[8,22],[26,20],[20,28],[32,21],[9,5],[37,35],[20,21],[37,8],[13,20],[23,28],[24,16],[23,30],[17,19],[28,26],[10,1],[37,20]],"aw":11},
{"n":69,"shape":"bus3","K":7,"band":"easy","intro":null,"deep":1,"seed":371767,"mix":3,"dw":8,"thaw":3,"frost":1,"mystery":2,"chains":0,"aw":11},
{"n":70,"shape":"icecream3","K":9,"band":"easy","intro":null,"deep":1,"seed":371666,"mix":10,"dw":4,"thaw":3,"frost":1,"mystery":0,"chains":1,"aw":11},
{"n":71,"shape":"snail3","K":9,"band":"hard","intro":null,"deep":1,"seed":382443,"mix":6,"dw":4,"thaw":3,"frost":1,"mystery":0,"chains":2,"swaps":[[10,19],[8,7],[19,13],[7,14],[18,22],[2,29],[6,21],[12,22],[21,19],[17,0],[12,7],[28,10],[6,21]],"aw":11},
{"n":72,"shape":"duck3","K":8,"band":"easy","intro":null,"deep":1,"seed":372796,"mix":3,"dw":8,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":73,"shape":"cupcake3","K":9,"band":"mid","intro":null,"deep":1,"seed":378245,"mix":6,"dw":8,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[3,10],[10,19],[27,19],[6,3],[29,18],[21,1],[24,31],[15,10],[26,1],[9,27],[37,12],[8,10],[19,29],[11,5],[5,22],[32,7]],"aw":11},
{"n":74,"shape":"donut4","K":8,"band":"hard","intro":null,"deep":1,"seed":378292,"mix":16,"dw":8,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[0,37],[31,16],[10,39],[2,20],[24,25],[6,2],[20,5],[22,15],[31,39],[11,12],[10,29],[15,7]],"aw":11},
{"n":75,"shape":"lemon3","K":8,"band":"easy","intro":null,"deep":1,"seed":378894,"mix":10,"dw":4,"thaw":2,"frost":0.9,"mystery":2,"chains":1,"aw":11},
{"n":76,"shape":"mug3","K":9,"band":"mid","intro":null,"deep":1,"seed":386711,"mix":3,"dw":4,"thaw":3,"frost":1,"mystery":0,"chains":2,"swaps":[[15,2],[14,9],[9,25],[15,22],[27,28],[23,6],[25,21],[23,4],[20,4],[30,15],[16,9],[8,26],[10,2],[22,21],[10,8],[14,16],[0,37]],"aw":11},
{"n":77,"shape":"tulip3","K":9,"band":"hard","intro":null,"deep":1,"seed":380838,"mix":6,"dw":0,"thaw":3,"frost":1,"mystery":3,"chains":0,"swaps":[[25,17],[12,26],[21,34],[11,8],[34,33],[9,26],[34,21],[22,0],[26,4],[1,6]],"aw":11},
{"n":78,"shape":"kettle3","K":7,"band":"easy","intro":null,"deep":1,"seed":379442,"mix":10,"dw":0,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":79,"shape":"penguin3","K":7,"band":"mid","intro":null,"deep":1,"seed":384891,"mix":6,"dw":8,"thaw":2,"frost":1,"mystery":2,"chains":0,"swaps":[[29,26],[3,8]],"aw":11},
{"n":80,"shape":"pumpkin3","K":8,"band":"easy","intro":null,"deep":1,"seed":382385,"mix":6,"dw":0,"thaw":2,"frost":1,"mystery":2,"chains":0,"aw":11},
{"n":81,"shape":"crown3","K":7,"band":"easy","intro":null,"deep":1,"seed":384356,"mix":6,"dw":8,"thaw":2,"frost":1,"mystery":0,"chains":1,"aw":11},
{"n":82,"shape":"koala4","K":9,"band":"mid","intro":null,"deep":1,"seed":383182,"mix":6,"dw":8,"thaw":3,"frost":1,"mystery":3,"chains":1,"swaps":[[6,7],[6,9]],"aw":11},
{"n":83,"shape":"pear3","K":9,"band":"hard","intro":null,"deep":1,"seed":385856,"mix":6,"dw":8,"thaw":4,"frost":0.85,"mystery":2,"chains":2,"swaps":[[0,1],[25,15],[20,27],[23,10],[7,16],[5,31],[30,7],[22,30],[8,10],[39,5],[8,25],[4,26],[8,20],[40,15],[13,15],[13,2]],"aw":11},
{"n":84,"shape":"strawberry3","K":9,"band":"easy","intro":null,"deep":1,"seed":387790,"mix":3,"dw":4,"thaw":2,"frost":0.9,"mystery":0,"chains":0,"aw":11},
{"n":85,"shape":"sheep3","K":8,"band":"mid","intro":null,"deep":1,"seed":393461,"mix":6,"dw":4,"thaw":3,"frost":0.9,"mystery":3,"chains":0,"swaps":[[22,20],[41,8],[14,2],[17,23],[14,7],[35,15],[0,36],[10,34],[12,19],[27,35],[37,9],[4,19],[15,27],[1,34],[26,25],[12,17],[36,33],[35,17],[28,10],[8,2],[23,14],[41,0],[1,16],[9,11],[22,23],[13,36],[24,13],[21,7],[25,13],[20,16],[14,35],[34,35],[19,15],[5,41],[35,7],[11,10],[38,21],[21,38],[38,2],[41,38],[21,8],[33,27],[20,4],[4,25],[4,27],[0,19],[4,27],[19,5]],"aw":11},
{"n":86,"shape":"mitten3","K":8,"band":"hard","intro":null,"deep":1,"seed":390141,"mix":3,"dw":4,"thaw":4,"frost":0.7,"mystery":0,"chains":1,"swaps":[[24,2],[38,3],[7,15],[32,13],[10,25],[30,12],[3,11],[12,25],[35,34],[37,21],[34,24],[20,22],[38,9],[0,6],[0,21],[2,33],[34,38],[22,5],[9,7],[18,8],[5,15],[10,1],[1,33],[35,38],[16,20],[23,1],[20,8],[9,18],[38,11],[2,8],[33,30],[17,31],[36,21],[5,14],[1,17],[12,21],[16,31],[8,16],[5,30],[37,18],[36,2],[14,16],[4,7],[11,28],[17,9],[9,17],[22,18],[35,12],[10,18],[12,18],[28,20],[18,4],[34,28],[34,22],[7,31],[6,9],[14,3],[33,37],[11,3],[28,14],[18,6],[17,15],[23,9],[7,36],[34,24],[22,20],[6,16],[37,30],[3,30],[13,9],[28,5],[16,1],[37,35],[3,21],[12,24],[23,39],[33,5],[10,2],[0,25],[1,2],[17,6],[13,38],[19,3],[38,23],[17,39],[32,16],[9,2],[21,7],[0,12],[1,4],[0,2],[13,21],[20,25],[28,6]],"aw":11},
{"n":87,"shape":"fish3","K":9,"band":"easy","intro":null,"deep":1,"seed":388042,"mix":10,"dw":4,"thaw":2,"frost":1,"mystery":2,"chains":1,"aw":11},
{"n":88,"shape":"star4","K":9,"band":"mid","intro":null,"deep":1,"seed":398893,"mix":10,"dw":4,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[21,28],[0,6],[47,24],[15,33],[9,21],[24,15],[33,22],[9,0],[12,3],[2,30],[31,3],[1,23],[14,47],[18,19],[7,23],[11,12],[31,30],[21,26]],"aw":11},
{"n":89,"shape":"acorn4","K":8,"band":"hard","intro":null,"deep":1,"seed":391466,"mix":16,"dw":0,"thaw":3,"frost":1,"mystery":3,"chains":1,"swaps":[[28,33],[27,17],[10,9],[12,7],[24,0],[24,12],[2,4],[3,8],[30,13],[10,23],[13,30],[25,31],[30,34],[31,34],[12,2],[0,15],[29,1],[23,9],[6,14],[33,34],[2,12],[17,11],[1,8],[31,16],[49,35],[5,9],[21,11],[28,12],[26,14],[10,2],[1,24],[8,23],[23,17],[49,16],[13,31],[34,16],[14,21],[27,23],[16,20],[4,22],[17,21],[11,9],[28,16],[33,25],[7,22],[7,16],[12,3],[17,12],[12,33],[2,33],[7,3],[24,15],[21,26],[27,33],[26,17],[13,26],[14,34]],"aw":11},
{"n":90,"shape":"apple3","K":8,"band":"easy","intro":null,"deep":1,"seed":392438,"mix":6,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":91,"shape":"cupcake3","K":7,"band":"mid","intro":null,"deep":1,"seed":396666,"mix":6,"dw":0,"thaw":3,"frost":0.8,"mystery":0,"chains":2,"swaps":[[9,18],[33,26],[29,35],[22,2],[36,31]],"aw":11},
{"n":92,"shape":"bell4","K":9,"band":"hard","intro":null,"deep":1,"seed":393827,"mix":16,"dw":0,"thaw":5,"frost":1,"mystery":0,"chains":2,"swaps":[[32,10],[29,2],[22,12],[47,5],[6,28],[26,23],[11,26],[17,28],[0,16],[2,29],[9,28],[8,35],[5,13],[14,22],[13,7],[6,24],[17,28],[8,34],[13,34],[9,4],[13,2],[32,8],[20,25],[34,33],[29,16],[29,11],[32,12],[0,3],[26,15],[2,21],[2,6],[19,23],[3,26],[4,11],[20,13],[18,5],[11,1],[35,18],[17,28],[0,21]],"aw":11},
{"n":93,"shape":"house3","K":8,"band":"easy","intro":null,"deep":1,"seed":396575,"mix":3,"dw":0,"thaw":2,"frost":1,"mystery":2,"chains":0,"aw":11},
{"n":94,"shape":"donut4","K":8,"band":"mid","intro":null,"deep":1,"seed":406353,"mix":3,"dw":8,"thaw":3,"frost":1,"mystery":2,"chains":0,"swaps":[[25,33],[22,16],[10,37],[5,14],[25,29],[2,13]],"aw":11},
{"n":95,"shape":"cathead4","K":8,"band":"hard","intro":null,"deep":1,"seed":403403,"mix":16,"dw":8,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[30,27],[9,5],[7,14],[32,12],[37,10],[50,30],[14,18],[18,7],[37,10],[5,15],[19,1],[30,41],[44,8],[33,16],[19,25]],"aw":11},
{"n":96,"shape":"owl3","K":9,"band":"easy","intro":null,"deep":1,"seed":397049,"mix":6,"dw":4,"thaw":3,"frost":1,"mystery":0,"chains":1,"aw":11},
{"n":97,"shape":"penguin3","K":8,"band":"mid","intro":null,"deep":1,"seed":400389,"mix":3,"dw":8,"thaw":3,"frost":1,"mystery":3,"chains":1,"swaps":[[1,27],[12,6],[10,27],[18,9],[20,29],[25,20],[5,33]],"aw":11},
{"n":98,"shape":"lemon3","K":9,"band":"hard","intro":null,"deep":1,"seed":403174,"mix":10,"dw":8,"thaw":3,"frost":1,"mystery":3,"chains":0,"swaps":[[20,28],[23,24],[29,25],[16,23],[5,6],[7,20],[26,25],[0,21],[4,27],[11,40],[25,9],[40,39],[23,17],[8,28],[15,19],[12,2],[11,22],[31,10],[27,14],[16,12],[30,31],[15,0],[8,22],[38,37],[24,17],[26,6],[30,27],[3,1],[15,39],[0,12],[29,11],[21,15],[15,0],[22,6],[0,29]],"aw":11},
{"n":99,"shape":"lantern3","K":9,"band":"easy","intro":null,"deep":1,"seed":401630,"mix":6,"dw":0,"thaw":2,"frost":0.9,"mystery":0,"chains":0,"aw":11},
{"n":100,"shape":"pumpkin3","K":9,"band":"easy","intro":null,"deep":1,"seed":403712,"mix":16,"dw":0,"thaw":3,"frost":1,"mystery":2,"chains":1,"aw":11},
{"n":101,"shape":"gift3","K":9,"band":"hard","intro":null,"deep":1,"seed":403537,"mix":10,"dw":4,"thaw":4,"frost":1,"mystery":2,"chains":2,"swaps":[[12,7],[22,2],[32,31],[12,26],[0,2],[32,34],[16,18],[3,10],[14,19],[23,25],[15,34]],"aw":11},
{"n":102,"shape":"duck3","K":9,"band":"easy","intro":null,"deep":1,"seed":406174,"mix":3,"dw":0,"thaw":3,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":103,"shape":"koala4","K":9,"band":"mid","intro":null,"deep":1,"seed":407442,"mix":6,"dw":0,"thaw":3,"frost":1,"mystery":3,"chains":0,"swaps":[[20,7]],"aw":10},
{"n":104,"shape":"snail3","K":8,"band":"hard","intro":null,"deep":1,"seed":409524,"mix":10,"dw":4,"thaw":3,"frost":1,"mystery":0,"chains":1,"swaps":[[16,28],[19,26],[7,16],[26,18],[8,22],[31,29],[22,7],[9,11],[26,19],[19,1],[31,33],[8,21],[31,8],[45,21],[11,34],[33,35],[35,19],[15,3],[45,30],[1,33],[27,7],[11,8],[5,35],[31,24],[45,24],[45,8],[7,10],[2,11]],"aw":10},
{"n":105,"shape":"cake3","K":9,"band":"easy","intro":null,"deep":1,"seed":406463,"mix":10,"dw":0,"thaw":3,"frost":1,"mystery":2,"chains":0,"aw":10},
{"n":106,"shape":"rocket3","K":9,"band":"mid","intro":null,"deep":1,"seed":413318,"mix":6,"dw":0,"thaw":3,"frost":1,"mystery":2,"chains":1,"aw":10},
{"n":107,"shape":"mug3","K":8,"band":"hard","intro":null,"deep":1,"seed":414808,"mix":10,"dw":4,"thaw":3,"frost":0.85,"mystery":3,"chains":1,"swaps":[[9,2],[0,30],[13,28],[11,21],[2,5],[4,7],[43,12],[22,23],[7,27],[21,13],[1,27],[43,23],[6,19],[3,28],[6,31],[20,36],[5,26],[18,3]],"aw":10},
{"n":108,"shape":"kettle3","K":9,"band":"easy","intro":null,"deep":1,"seed":409527,"mix":6,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":10},
{"n":109,"shape":"pear3","K":8,"band":"mid","intro":null,"deep":1,"seed":420637,"mix":3,"dw":0,"thaw":3,"frost":1,"mystery":0,"chains":2,"swaps":[[31,29],[21,23]],"aw":10},
{"n":110,"shape":"icecream3","K":9,"band":"easy","intro":null,"deep":1,"seed":413765,"mix":6,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":10},
{"n":111,"shape":"bus3","K":8,"band":"easy","intro":null,"deep":1,"seed":412998,"mix":10,"dw":0,"thaw":2,"frost":1,"mystery":2,"chains":1,"aw":10},
{"n":112,"shape":"cupcake3","K":7,"band":"mid","intro":null,"deep":1,"seed":421370,"mix":10,"dw":4,"thaw":2,"frost":1,"mystery":2,"chains":0,"swaps":[[22,20],[28,7],[20,5],[25,16],[8,1],[21,28],[14,33],[18,4],[11,20],[3,12]],"aw":10},
{"n":113,"shape":"tulip3","K":9,"band":"hard","intro":null,"deep":1,"seed":421713,"mix":6,"dw":4,"thaw":5,"frost":0.85,"mystery":0,"chains":2,"aw":10},
{"n":114,"shape":"strawberry3","K":7,"band":"easy","intro":null,"deep":1,"seed":416395,"mix":10,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":115,"shape":"sheep3","K":8,"band":"mid","intro":null,"deep":1,"seed":425729,"mix":3,"dw":4,"thaw":3,"frost":0.9,"mystery":3,"chains":1,"swaps":[[2,25],[28,19],[23,21],[9,3],[19,6],[14,10],[20,27],[3,22],[11,16],[4,19],[2,36],[14,22]],"aw":11},
{"n":116,"shape":"gift3","K":8,"band":"hard","intro":null,"deep":1,"seed":424370,"mix":16,"dw":4,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[15,2],[29,23],[5,32],[23,44],[10,13],[21,7],[26,9],[27,33],[27,33],[21,14],[4,11]],"aw":11},
{"n":117,"shape":"fish3","K":7,"band":"easy","intro":null,"deep":1,"seed":418497,"mix":6,"dw":4,"thaw":3,"frost":0.9,"mystery":2,"chains":0,"aw":11},
{"n":118,"shape":"owl3","K":7,"band":"mid","intro":null,"deep":1,"seed":426684,"mix":3,"dw":0,"thaw":3,"frost":1,"mystery":3,"chains":0,"swaps":[[24,37],[22,3],[18,30],[14,22],[39,19],[39,16],[24,20],[2,10],[33,16],[6,12],[10,12],[30,5],[4,31],[32,13],[0,17],[11,10],[6,33],[33,4],[35,31],[12,9],[14,20],[10,1],[4,23],[2,32],[18,10],[10,25],[22,19],[17,32],[32,24],[24,20],[6,39],[31,30],[7,13],[17,1],[13,7],[3,25],[35,31],[31,37],[21,7],[0,18],[31,16],[7,33],[33,19],[16,3],[24,37],[11,3],[7,30],[37,13],[19,7],[10,6],[10,23],[31,7],[31,7],[10,17],[20,9],[32,8],[12,19],[16,15],[4,3],[31,14],[16,24],[2,6],[33,31],[1,11],[39,23],[18,4],[10,24],[6,4],[6,3],[1,15],[19,17],[3,12],[31,30],[6,12],[3,25],[10,17],[30,1],[37,3]],"aw":11},
{"n":119,"shape":"mitten3","K":8,"band":"hard","intro":null,"deep":1,"seed":426990,"mix":6,"dw":0,"thaw":3,"frost":1,"mystery":3,"chains":0,"swaps":[[22,13],[8,16],[32,26],[5,26],[35,26],[37,29],[29,6],[32,35],[27,29],[2,33],[20,32],[8,5],[25,34],[14,12],[14,13],[34,22],[15,37],[39,11],[18,0],[19,25],[14,27],[29,14],[8,20],[8,6],[4,29],[11,36],[4,32],[6,5],[13,39],[3,35],[27,18],[25,23],[4,13],[27,20],[29,35],[23,0],[23,4],[9,37]],"aw":11},
{"n":120,"shape":"cake3","K":7,"band":"easy","intro":null,"deep":1,"seed":421746,"mix":16,"dw":0,"thaw":3,"frost":1,"mystery":0,"chains":1,"aw":11},
{"n":121,"shape":"acorn4","K":9,"band":"mid","intro":null,"deep":1,"seed":424346,"mix":16,"dw":0,"thaw":3,"frost":1,"mystery":2,"chains":1,"aw":12},
{"n":122,"shape":"snail3","K":9,"band":"hard","intro":null,"deep":1,"seed":432496,"mix":3,"dw":4,"thaw":3,"frost":1,"mystery":2,"chains":2,"swaps":[[8,4],[13,30],[2,8],[19,12],[2,30],[30,7],[10,21],[21,9],[16,35],[4,13],[21,16],[9,3]],"aw":11},
{"n":123,"shape":"house3","K":7,"band":"easy","intro":null,"deep":1,"seed":425957,"mix":3,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":12},
{"n":124,"shape":"star4","K":9,"band":"mid","intro":null,"deep":1,"seed":427262,"mix":3,"dw":4,"thaw":3,"frost":1,"mystery":0,"chains":2,"aw":12},
{"n":125,"shape":"rocket3","K":8,"band":"hard","intro":null,"deep":1,"seed":434154,"mix":6,"dw":4,"thaw":3,"frost":1,"mystery":0,"chains":1,"swaps":[[31,25],[3,7],[1,13],[5,1],[23,31],[26,14],[36,9],[10,9],[30,29],[5,7]],"aw":11},
{"n":126,"shape":"penguin3","K":7,"band":"easy","intro":null,"deep":1,"seed":430316,"mix":10,"dw":4,"thaw":3,"frost":1,"mystery":2,"chains":1,"aw":12},
{"n":127,"shape":"bell4","K":8,"band":"mid","intro":null,"deep":1,"seed":439687,"mix":6,"dw":0,"thaw":2,"frost":1,"mystery":2,"chains":0,"swaps":[[13,35],[19,5],[12,30],[16,19],[17,30],[35,2],[13,34],[30,8],[22,18],[13,7],[6,8],[18,9],[1,6]],"aw":11},
{"n":128,"shape":"tulip3","K":9,"band":"hard","intro":null,"deep":1,"seed":439549,"mix":10,"dw":4,"thaw":4,"frost":0.85,"mystery":3,"chains":1,"aw":11},
{"n":129,"shape":"crown3","K":7,"band":"easy","intro":null,"deep":1,"seed":430198,"mix":16,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":12},
{"n":130,"shape":"icecream3","K":9,"band":"easy","intro":null,"deep":1,"seed":431762,"mix":6,"dw":4,"thaw":3,"frost":1,"mystery":2,"chains":0,"aw":11},
{"n":131,"shape":"donut4","K":9,"band":"hard","intro":null,"deep":1,"seed":439653,"mix":6,"dw":4,"thaw":3,"frost":0.85,"mystery":0,"chains":2,"swaps":[[6,23],[36,0],[19,26],[31,37]],"aw":11},
{"n":132,"shape":"duck3","K":8,"band":"easy","intro":null,"deep":1,"seed":435704,"mix":10,"dw":0,"thaw":3,"frost":0.8,"mystery":0,"chains":1,"aw":11},
{"n":133,"shape":"apple3","K":7,"band":"mid","intro":null,"deep":1,"seed":441301,"mix":10,"dw":4,"thaw":3,"frost":0.9,"mystery":3,"chains":1,"swaps":[[1,19],[45,24],[40,1],[24,21],[21,29],[18,23],[15,5],[28,10],[19,27],[19,18],[24,26],[5,40],[22,13],[18,28],[14,8],[3,9],[10,0],[9,8],[29,13],[45,13],[0,17],[29,40],[45,31],[25,39],[2,14],[17,16],[25,1],[26,24],[31,3],[45,40],[3,2],[28,7],[15,6],[4,28],[29,40],[4,20],[10,11],[4,0],[45,25],[15,7],[5,9],[4,24],[17,22],[31,6],[13,6],[7,18],[40,16],[0,31],[25,19],[39,45],[13,18],[4,2],[45,21],[18,29],[40,16],[21,16],[21,39],[16,9],[31,29],[4,30],[15,14],[4,3],[18,45],[15,7],[45,6],[0,40],[14,45],[45,25],[30,4],[39,45],[45,19],[13,8],[8,31],[13,16],[12,22],[27,23],[27,15],[39,24],[2,5],[17,21],[21,12],[18,15],[6,27],[7,27],[28,1],[9,21],[30,18],[10,31],[7,22],[16,20],[18,4],[23,16],[6,1],[25,12],[8,13],[6,7],[4,10],[20,1],[1,10],[1,3],[12,24],[19,22],[18,28],[7,31],[6,16],[39,16],[7,14],[8,7],[30,11],[31,9],[8,45],[3,18],[24,28],[29,7],[20,29],[20,11],[24,18],[11,45],[13,45],[29,0],[22,20],[22,21],[9,7],[15,0],[2,11],[45,7],[5,21],[22,17],[22,45],[14,39],[15,21],[9,10],[21,7],[26,9],[6,25],[21,12],[31,39],[39,22],[18,7],[2,26],[25,1],[1,6],[25,8],[22,16],[7,6],[21,25],[0,9],[22,20],[45,24],[31,39],[2,11],[16,27],[5,0],[11,31],[8,7],[11,23],[45,10],[5,10],[14,9],[40,24],[24,5],[45,31],[8,12],[17,45],[31,6],[21,9],[40,1],[1,12],[26,27],[21,14],[13,5],[0,27],[27,40],[18,7],[16,26],[40,23],[3,7],[2,45],[16,4],[20,12],[5,45],[15,13],[12,16],[12,45],[20,8],[30,5],[26,19],[6,26],[17,1],[18,14],[11,17],[11,1],[17,15],[22,18],[15,25],[26,7],[19,20],[18,2],[5,13],[11,27],[12,13],[4,25],[29,17],[2,20],[17,28],[19,22],[31,17],[7,1],[29,7],[23,14],[14,2],[14,29],[8,11],[26,2],[9,13],[5,4],[10,8],[25,19],[24,4],[15,27],[30,29],[10,14],[39,7],[5,15],[5,8],[14,28],[2,0],[7,26],[9,30],[40,23],[45,22],[27,15],[15,40],[10,29],[10,3],[23,1],[9,15],[0,21],[40,45],[5,17],[39,20],[28,21],[11,40],[5,7],[13,8],[28,30],[29,7],[16,14],[9,17],[6,16],[2,11],[30,19],[9,30],[28,6],[30,1],[29,17],[7,19],[30,15],[39,5],[22,14],[11,40],[15,26],[2,29],[11,30],[13,8],[30,7],[13,10],[9,2],[29,20],[17,28],[4,7],[24,19],[4,27],[45,26],[26,19]],"aw":11},
{"n":134,"shape":"cathead4","K":8,"band":"hard","intro":null,"deep":1,"seed":444752,"mix":10,"dw":0,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[7,5],[12,6],[22,26],[19,9],[14,10],[8,3]],"aw":11},
{"n":135,"shape":"lemon3","K":8,"band":"easy","intro":null,"deep":1,"seed":437288,"mix":10,"dw":0,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":136,"shape":"mug3","K":8,"band":"mid","intro":null,"deep":1,"seed":444217,"mix":10,"dw":8,"thaw":3,"frost":1,"mystery":3,"chains":0,"swaps":[[4,6],[15,13],[9,8],[31,24],[0,23],[24,9],[28,16],[38,13],[18,16],[19,38],[19,21],[16,5],[24,25],[2,28],[21,1],[7,14],[19,7],[18,22]],"aw":11},
{"n":137,"shape":"mitten3","K":8,"band":"hard","intro":null,"deep":1,"seed":448038,"mix":16,"dw":4,"thaw":2,"frost":1,"mystery":3,"chains":0,"swaps":[[22,15],[15,9],[47,33],[17,0],[6,3],[22,10],[9,0]],"aw":11},
{"n":138,"shape":"kettle3","K":9,"band":"easy","intro":null,"deep":1,"seed":440722,"mix":3,"dw":0,"thaw":3,"frost":1,"mystery":2,"chains":0,"aw":11},
{"n":139,"shape":"pumpkin3","K":8,"band":"mid","intro":null,"deep":1,"seed":447614,"mix":6,"dw":4,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[30,28],[14,13],[24,9],[20,1],[28,31],[7,14],[17,10],[18,0],[10,2],[13,20],[2,12],[24,20],[4,6],[10,21],[5,33],[25,33],[10,31],[24,1],[21,32],[10,27],[1,14],[34,21],[5,18],[15,13],[10,18],[20,32],[2,31],[5,13],[18,34],[5,12],[17,16],[6,24],[30,12],[32,14],[15,31],[8,18],[11,30],[31,24],[10,19],[33,12],[5,27],[20,22],[24,25],[20,15],[31,24],[14,0],[22,8],[27,13],[27,25],[27,19],[27,31],[28,18],[13,6],[8,34],[5,33],[29,19],[32,22],[16,2],[28,10]],"aw":11},
{"n":140,"shape":"strawberry3","K":7,"band":"easy","intro":null,"deep":1,"seed":443776,"mix":3,"dw":4,"thaw":2,"frost":0.9,"mystery":0,"chains":0,"aw":11},
{"n":141,"shape":"lantern3","K":7,"band":"easy","intro":null,"deep":1,"seed":442861,"mix":3,"dw":4,"thaw":2,"frost":0.9,"mystery":2,"chains":0,"aw":11},
{"n":142,"shape":"koala4","K":9,"band":"mid","intro":null,"deep":1,"seed":444684,"mix":10,"dw":4,"thaw":3,"frost":0.9,"mystery":0,"chains":2,"aw":11},
{"n":143,"shape":"pear3","K":9,"band":"hard","intro":null,"deep":1,"seed":451576,"mix":3,"dw":8,"thaw":3,"frost":1,"mystery":2,"chains":2,"swaps":[[7,25],[30,19],[2,15],[12,11],[31,21],[9,16],[17,3],[39,37],[22,26],[18,8],[19,25],[40,8],[26,9],[19,22],[15,1],[28,18],[6,26],[37,27],[14,28],[31,22],[25,14],[8,27],[31,15],[2,15],[10,17],[39,8],[8,28],[13,14],[18,22],[18,24],[19,4],[23,8],[23,13],[26,29],[8,27],[23,18],[31,9]],"aw":11},
{"n":144,"shape":"fish3","K":9,"band":"easy","intro":null,"deep":1,"seed":447664,"mix":3,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":1,"aw":11},
{"n":145,"shape":"sheep3","K":9,"band":"mid","intro":null,"deep":1,"seed":453779,"mix":3,"dw":8,"thaw":3,"frost":1,"mystery":2,"chains":0,"swaps":[[14,10],[22,0],[36,20],[6,10],[39,14],[3,14],[4,37],[23,22],[28,7],[20,21],[45,2],[28,12],[18,3],[28,6],[27,28],[15,24],[22,26],[36,4],[38,1],[16,17],[7,23],[25,37],[45,16],[5,1],[38,39],[39,23],[45,27],[28,1],[38,13],[26,24],[25,18],[25,19],[22,9],[36,8],[21,45],[25,27],[8,23],[38,3],[1,18],[24,19],[27,18],[6,36],[19,2],[20,28],[39,9],[1,7]],"aw":11},
{"n":146,"shape":"acorn4","K":9,"band":"hard","intro":null,"deep":1,"seed":453937,"mix":16,"dw":0,"thaw":2,"frost":1,"mystery":0,"chains":1,"swaps":[[30,33],[23,35],[29,18],[6,18],[22,4],[0,6],[35,5],[1,31],[14,18],[1,31],[12,13],[33,30],[24,28]],"aw":11},
{"n":147,"shape":"bus3","K":8,"band":"easy","intro":null,"deep":1,"seed":451098,"mix":3,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":148,"shape":"star4","K":9,"band":"mid","intro":null,"deep":1,"seed":454549,"mix":10,"dw":8,"thaw":3,"frost":1,"mystery":3,"chains":1,"swaps":[[27,28],[25,40],[31,15],[14,28],[25,2],[2,28]],"aw":11},
{"n":149,"shape":"bell4","K":9,"band":"hard","intro":null,"deep":1,"seed":456335,"mix":3,"dw":4,"thaw":4,"frost":1,"mystery":3,"chains":1,"swaps":[[10,8],[14,10],[15,0],[35,21],[22,13],[22,1],[0,23],[3,16],[14,4],[5,22],[28,7],[30,0],[29,3],[31,28],[28,16],[12,10],[17,14],[34,21],[8,16],[31,26],[18,5],[7,9],[27,22],[31,5],[8,0],[1,34],[19,13],[33,31],[31,34],[10,24],[9,34],[21,10],[23,24],[30,10],[1,8]],"aw":10},
{"n":150,"shape":"apple3","K":7,"band":"easy","intro":null,"deep":1,"seed":452756,"mix":3,"dw":8,"thaw":2,"frost":1,"mystery":2,"chains":1,"aw":11},
{"n":151,"shape":"cupcake3","K":8,"band":"mid","intro":null,"deep":1,"seed":456762,"mix":10,"dw":8,"thaw":2,"frost":1,"mystery":3,"chains":0,"swaps":[[10,14],[36,23],[29,17],[11,2],[12,18],[17,18],[30,9],[20,11],[15,12],[6,30],[8,19],[11,29],[7,4],[7,9],[23,29],[2,1],[8,36],[12,16],[31,21],[36,3],[36,13],[19,43],[12,9],[23,0],[30,7],[9,29],[16,20],[7,13],[12,31],[20,31],[9,35],[43,29],[21,29],[5,14],[22,31],[3,26],[44,22],[21,35],[11,21],[43,35],[20,8],[32,31],[30,18],[1,5]],"aw":11},
{"n":152,"shape":"gift3","K":9,"band":"hard","intro":null,"deep":1,"seed":464468,"mix":6,"dw":4,"thaw":4,"frost":1,"mystery":0,"chains":2,"swaps":[[4,13],[15,24],[18,24],[14,7],[13,22],[16,30],[34,41],[18,25],[3,20],[4,41],[8,33],[17,7],[32,26],[8,6]],"aw":11},
{"n":153,"shape":"house3","K":8,"band":"easy","intro":null,"deep":1,"seed":454451,"mix":6,"dw":0,"thaw":3,"frost":1,"mystery":0,"chains":0,"aw":10},
{"n":154,"shape":"rocket3","K":9,"band":"mid","intro":null,"deep":1,"seed":465191,"mix":10,"dw":4,"thaw":2,"frost":1,"mystery":2,"chains":1,"swaps":[[2,24],[26,17],[36,22],[8,30],[26,23],[11,10],[13,2]],"aw":10},
{"n":155,"shape":"snail3","K":8,"band":"hard","intro":null,"deep":1,"seed":463684,"mix":10,"dw":4,"thaw":4,"frost":1,"mystery":2,"chains":1,"swaps":[[11,10],[21,30],[1,11],[31,28],[13,9],[31,34],[27,6],[32,9],[32,29],[9,22],[0,29],[25,13],[12,14],[17,35],[16,2]],"aw":10},
{"n":156,"shape":"owl3","K":7,"band":"easy","intro":null,"deep":1,"seed":457589,"mix":6,"dw":4,"thaw":2,"frost":1,"mystery":2,"chains":0,"aw":11},
{"n":157,"shape":"penguin3","K":8,"band":"mid","intro":null,"deep":1,"seed":463815,"mix":3,"dw":0,"thaw":3,"frost":1,"mystery":0,"chains":2,"swaps":[[13,18],[18,11],[28,32],[17,30],[7,17],[8,33]],"aw":11},
{"n":158,"shape":"donut4","K":9,"band":"hard","intro":null,"deep":1,"seed":462382,"mix":3,"dw":0,"thaw":2,"frost":1,"mystery":3,"chains":0,"swaps":[[12,21],[15,16],[39,17],[24,28],[5,8]],"aw":11},
{"n":159,"shape":"crown3","K":9,"band":"easy","intro":null,"deep":1,"seed":463576,"mix":10,"dw":0,"thaw":3,"frost":1,"mystery":0,"chains":1,"aw":11},
{"n":160,"shape":"icecream3","K":9,"band":"easy","intro":null,"deep":1,"seed":462439,"mix":3,"dw":8,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":161,"shape":"tulip3","K":9,"band":"hard","intro":null,"deep":1,"seed":471255,"mix":10,"dw":8,"thaw":4,"frost":0.85,"mystery":2,"chains":2,"swaps":[[33,41]],"aw":11},
{"n":162,"shape":"duck3","K":9,"band":"easy","intro":null,"deep":1,"seed":463495,"mix":3,"dw":4,"thaw":3,"frost":0.8,"mystery":2,"chains":1,"aw":11},
{"n":163,"shape":"cathead4","K":8,"band":"mid","intro":null,"deep":1,"seed":473236,"mix":10,"dw":4,"thaw":3,"frost":1,"mystery":2,"chains":0,"swaps":[[5,12],[35,15],[37,16],[32,20],[2,3]],"aw":11},
{"n":164,"shape":"gift3","K":9,"band":"hard","intro":null,"deep":1,"seed":469287,"mix":3,"dw":0,"thaw":4,"frost":1,"mystery":0,"chains":1,"swaps":[[7,24],[29,9],[31,26],[9,11],[23,4],[13,3],[0,5],[25,12],[33,11],[25,31],[0,4],[7,25],[26,25],[17,26],[22,31],[14,21],[23,19],[0,33],[8,3],[26,7],[21,12],[11,6],[32,25],[8,11],[33,19],[11,10]],"aw":11},
{"n":165,"shape":"cake3","K":8,"band":"easy","intro":null,"deep":1,"seed":469704,"mix":6,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":166,"shape":"lemon3","K":8,"band":"mid","intro":null,"deep":1,"seed":470713,"mix":3,"dw":8,"thaw":3,"frost":1,"mystery":3,"chains":1,"swaps":[[22,18],[30,0],[0,28]],"aw":11},
{"n":167,"shape":"koala4","K":8,"band":"hard","intro":null,"deep":1,"seed":469243,"mix":3,"dw":0,"thaw":3,"frost":1,"mystery":3,"chains":1,"swaps":[[20,17],[37,22],[24,15],[14,17],[15,13],[1,9],[18,37],[6,17],[38,28],[14,24],[7,5],[14,10]],"aw":11},
{"n":168,"shape":"kettle3","K":8,"band":"easy","intro":null,"deep":1,"seed":471917,"mix":6,"dw":0,"thaw":2,"frost":1,"mystery":2,"chains":0,"aw":10},
{"n":169,"shape":"mug3","K":9,"band":"mid","intro":null,"deep":1,"seed":472667,"mix":16,"dw":4,"thaw":3,"frost":1,"mystery":3,"chains":0,"swaps":[[36,27],[22,43],[36,23],[26,23]],"aw":10},
{"n":170,"shape":"pumpkin3","K":7,"band":"easy","intro":null,"deep":1,"seed":474231,"mix":6,"dw":0,"thaw":2,"frost":1,"mystery":0,"chains":1,"aw":10},
{"n":171,"shape":"lantern3","K":8,"band":"easy","intro":null,"deep":1,"seed":474093,"mix":3,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":172,"shape":"cupcake3","K":8,"band":"mid","intro":null,"deep":1,"seed":475546,"mix":16,"dw":0,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[3,13],[35,27],[33,35],[4,14],[11,32],[12,31],[32,0],[17,19],[13,32],[25,11],[15,32],[1,15],[24,25],[11,32],[12,20],[5,4],[15,19],[9,15],[2,8],[17,33],[24,11],[32,5],[6,1],[4,3],[1,10],[20,13],[7,20],[22,31],[25,10],[31,2],[19,1],[9,33],[0,20],[13,2],[0,35],[21,9],[10,17],[22,5],[33,9],[7,13],[7,17],[7,25],[8,21],[8,16],[2,11],[7,33],[6,0],[8,12],[3,0],[11,31],[19,5],[5,22],[21,23],[21,27],[32,25],[0,12]],"aw":11},
{"n":173,"shape":"mitten3","K":9,"band":"hard","intro":null,"deep":1,"seed":479145,"mix":6,"dw":4,"thaw":4,"frost":1,"mystery":0,"chains":2,"swaps":[[1,7],[9,18],[8,30],[16,21],[2,14],[8,25],[27,4],[26,32],[6,3],[32,19],[13,39],[14,22],[27,25],[23,11],[17,20],[2,23],[29,34],[36,18],[1,10],[25,39],[23,34],[4,26],[39,24],[9,8],[26,3],[26,21],[22,20],[29,12],[3,8],[13,8],[12,29],[36,30],[10,0],[32,13],[25,16],[16,29],[12,34],[32,29],[30,24],[14,23],[26,24],[17,12],[37,17],[7,36],[13,25],[37,22],[13,11],[7,27],[11,7],[13,15],[6,2],[5,8],[24,25],[22,5],[31,32],[13,19],[30,21],[21,33],[10,36],[20,23],[3,39],[10,11],[5,14],[32,8],[1,20],[20,24],[32,4],[25,16],[31,5],[3,12],[14,4],[18,12],[39,21],[7,10],[18,25],[7,3],[34,12],[12,30],[1,17],[2,36],[3,7],[32,30],[13,39],[7,11],[7,14],[10,39],[18,31],[9,7],[26,37],[10,32],[20,14],[12,2],[12,7],[26,1],[9,25],[9,6],[25,27],[10,27],[39,16],[13,16],[27,7],[12,23],[0,12],[1,34],[23,17],[1,4],[33,31],[0,13],[32,12],[25,0],[26,16],[32,33],[33,17],[1,29],[26,13],[3,13],[4,25],[33,15],[22,3],[14,20],[25,3],[16,30],[2,23],[25,3],[15,18],[37,36],[12,0],[26,31],[23,17],[4,25],[0,17],[34,5],[39,17],[16,10],[7,22],[30,0],[31,17],[23,9],[2,23],[12,23],[2,27],[26,22],[34,31],[22,13],[34,13],[19,25],[20,23],[34,22],[20,3],[2,12],[3,30],[39,5],[30,37],[9,22],[14,23],[16,19],[25,27],[33,29],[16,25],[20,14],[30,31]],"aw":11},
{"n":174,"shape":"icecream3","K":7,"band":"easy","intro":null,"deep":1,"seed":478082,"mix":3,"dw":4,"thaw":2,"frost":1,"mystery":2,"chains":1,"aw":11},
{"n":175,"shape":"pear3","K":9,"band":"mid","intro":null,"deep":1,"seed":478869,"mix":6,"dw":4,"thaw":3,"frost":1,"mystery":0,"chains":2,"swaps":[[16,12],[29,30]],"aw":11},
{"n":176,"shape":"sheep3","K":8,"band":"hard","intro":null,"deep":1,"seed":477732,"mix":16,"dw":8,"thaw":5,"frost":1,"mystery":2,"chains":1,"swaps":[[12,36],[21,25],[38,16],[21,38],[2,43],[11,2],[4,23],[4,16],[20,43],[36,12],[12,10],[27,20],[6,12],[4,21],[15,18],[2,19],[38,36],[53,6],[42,11],[5,11],[23,42],[3,53],[5,7],[40,35],[19,0],[25,39],[43,39],[19,11],[5,4],[15,25],[28,26],[4,20],[8,6],[22,2],[19,39],[19,11],[1,4],[0,16],[43,37],[19,8],[28,40],[3,1],[4,35],[38,5],[18,7],[12,1],[7,16],[8,18],[10,38],[1,27],[36,22],[26,21],[11,27],[7,5],[21,16],[36,28],[43,53],[36,6],[2,19],[42,38],[2,40],[12,8],[3,12],[2,6],[20,38],[7,15],[5,42],[12,21],[25,9],[26,6],[8,19],[6,42]],"aw":11},
{"n":177,"shape":"fish3","K":7,"band":"easy","intro":null,"deep":1,"seed":479740,"mix":10,"dw":8,"thaw":3,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":178,"shape":"strawberry3","K":8,"band":"mid","intro":null,"deep":1,"seed":488482,"mix":16,"dw":4,"thaw":3,"frost":1,"mystery":2,"chains":0,"swaps":[[8,3],[9,17],[18,7]],"aw":11},
{"n":179,"shape":"snail3","K":9,"band":"hard","intro":null,"deep":1,"seed":482276,"mix":10,"dw":0,"thaw":5,"frost":1,"mystery":3,"chains":0,"swaps":[[10,25],[0,36],[22,31],[18,3],[18,36],[23,21],[30,34],[21,9],[23,20],[24,36],[34,2],[14,16],[17,32],[32,12],[10,11],[23,34],[10,35],[2,8],[11,25],[17,18],[8,31],[11,22],[23,8],[4,9],[19,11],[17,21],[21,20],[3,11],[36,35],[18,4],[2,26],[20,11],[31,36],[27,32],[32,13],[33,25],[26,20],[36,27],[11,29],[32,8],[32,7],[25,21],[24,0],[2,23],[0,25],[3,7],[29,11],[33,17],[19,10],[4,28],[21,36],[4,14],[32,27],[11,15],[26,18],[3,4]],"aw":11},
{"n":180,"shape":"cake3","K":7,"band":"easy","intro":null,"deep":1,"seed":483803,"mix":6,"dw":0,"thaw":2,"frost":1,"mystery":2,"chains":0,"aw":11},
{"n":181,"shape":"acorn4","K":8,"band":"mid","intro":null,"deep":1,"seed":490991,"mix":6,"dw":0,"thaw":3,"frost":0.9,"mystery":3,"chains":1,"swaps":[[31,19],[29,21],[29,23],[11,19],[15,35],[3,8],[21,7],[23,15],[32,35],[15,33],[31,17],[35,23],[11,23],[19,4],[4,33],[31,16],[31,35],[8,22],[8,26],[35,33],[28,31],[25,7],[16,4],[54,22],[23,29],[25,5],[7,2],[1,25],[4,19],[21,1],[29,17],[13,6],[2,24],[26,3],[54,2],[7,21],[17,29],[27,33]],"aw":11},
{"n":182,"shape":"star4","K":8,"band":"hard","intro":null,"deep":1,"seed":488855,"mix":6,"dw":4,"thaw":5,"frost":1,"mystery":2,"chains":2,"swaps":[[15,18],[29,32],[2,9],[25,1],[7,22],[24,6],[29,30],[32,3],[27,30],[33,16],[13,8],[40,3],[1,17],[47,12],[27,23],[0,47]],"aw":11},
{"n":183,"shape":"bus3","K":8,"band":"easy","intro":null,"deep":1,"seed":484721,"mix":3,"dw":8,"thaw":3,"frost":1,"mystery":0,"chains":1,"aw":11},
{"n":184,"shape":"apple3","K":8,"band":"mid","intro":null,"deep":1,"seed":488764,"mix":10,"dw":8,"thaw":3,"frost":1,"mystery":3,"chains":0,"swaps":[[20,19],[28,37],[23,2],[29,7],[10,26],[19,15],[26,19],[2,27],[18,6],[25,21],[40,15],[21,4],[12,9],[10,26],[2,13],[0,3],[23,28],[24,3],[24,14],[9,17],[38,37],[6,27],[23,7],[37,29],[40,17],[1,28],[1,24],[28,12],[5,28],[28,24],[14,7],[16,20],[16,26],[17,22],[40,28],[13,38],[14,27],[14,9],[12,8],[27,37],[40,31],[22,27],[16,14],[38,20],[30,7],[30,3],[22,19],[27,19],[38,3],[20,22],[23,15],[30,31],[21,13],[2,29],[28,14],[26,17],[30,26],[6,23],[9,19],[30,7],[12,26],[27,16],[2,16],[24,20],[27,37],[8,17],[27,22],[26,20],[13,18],[15,38],[29,22],[8,27],[3,14],[38,8],[13,20],[19,8],[29,13],[12,14],[24,2],[10,9],[22,18],[24,7],[29,2],[23,5],[3,14],[22,24],[14,1],[20,29],[18,17],[15,12],[37,12],[14,28],[31,12],[13,27],[28,15],[13,0],[7,29],[7,24],[14,12],[37,29],[11,28],[9,7],[11,4],[17,23],[14,11],[5,0],[28,2],[0,28],[27,9]],"aw":11},
{"n":185,"shape":"tulip3","K":9,"band":"hard","intro":null,"deep":1,"seed":494472,"mix":6,"dw":8,"thaw":5,"frost":1,"mystery":0,"chains":1,"swaps":[[21,25],[1,23]],"aw":11},
{"n":186,"shape":"owl3","K":9,"band":"easy","intro":null,"deep":1,"seed":489487,"mix":10,"dw":0,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":187,"shape":"rocket3","K":9,"band":"mid","intro":null,"deep":1,"seed":489645,"mix":3,"dw":4,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[3,20],[15,23],[23,36],[1,27],[18,23]],"aw":11},
{"n":188,"shape":"mitten3","K":8,"band":"hard","intro":null,"deep":1,"seed":493170,"mix":6,"dw":0,"thaw":2,"frost":1,"mystery":3,"chains":1,"swaps":[[19,37],[28,19],[13,14],[20,4],[10,23],[18,0],[6,24],[37,27],[25,31],[39,31],[25,22],[32,35],[35,11],[32,29],[3,21]],"aw":11},
{"n":189,"shape":"crown3","K":9,"band":"easy","intro":null,"deep":1,"seed":491256,"mix":3,"dw":0,"thaw":2,"frost":1,"mystery":2,"chains":1,"aw":11},
{"n":190,"shape":"penguin3","K":7,"band":"easy","intro":null,"deep":1,"seed":493079,"mix":3,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":191,"shape":"bell4","K":9,"band":"hard","intro":null,"deep":1,"seed":503264,"mix":6,"dw":4,"thaw":5,"frost":1,"mystery":0,"chains":2,"swaps":[[24,15],[31,18],[13,14],[0,9],[26,18],[29,32],[24,7]],"aw":11},
{"n":192,"shape":"duck3","K":8,"band":"easy","intro":null,"deep":1,"seed":493728,"mix":3,"dw":8,"thaw":3,"frost":1,"mystery":2,"chains":0,"aw":11},
{"n":193,"shape":"donut4","K":8,"band":"mid","intro":null,"deep":1,"seed":499251,"mix":3,"dw":4,"thaw":3,"frost":1,"mystery":0,"chains":2,"aw":11},
{"n":194,"shape":"cathead4","K":9,"band":"hard","intro":null,"deep":1,"seed":502813,"mix":6,"dw":8,"thaw":3,"frost":0.85,"mystery":2,"chains":1,"swaps":[[13,31],[3,17],[16,6],[6,10],[8,27],[8,36],[6,3],[33,44],[25,21],[36,17],[37,12],[15,1],[24,8],[35,29],[12,14],[24,29],[34,25],[28,9],[3,10],[24,26],[2,18],[20,44],[10,33],[10,44],[36,11],[4,33],[9,20],[13,20],[34,25],[44,31],[24,10],[14,25],[2,5],[10,14],[29,41],[32,10],[41,32],[16,4],[12,27],[41,33],[11,17]],"aw":11},
{"n":195,"shape":"lemon3","K":9,"band":"easy","intro":null,"deep":1,"seed":498938,"mix":3,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":1,"aw":10},
{"n":196,"shape":"mug3","K":8,"band":"mid","intro":null,"deep":1,"seed":504572,"mix":6,"dw":0,"thaw":3,"frost":1,"mystery":2,"chains":0,"swaps":[[38,18],[24,2],[37,14],[14,20],[22,4],[7,42],[10,5],[8,2],[22,7],[37,29],[29,13],[3,19]],"aw":10},
{"n":197,"shape":"koala4","K":9,"band":"hard","intro":null,"deep":1,"seed":500475,"mix":6,"dw":8,"thaw":3,"frost":1,"mystery":3,"chains":0,"swaps":[[39,1],[14,19],[8,19],[38,1],[11,5],[14,20],[2,12],[31,23],[11,0],[40,25],[33,38],[19,7],[39,30],[4,20],[12,25],[35,5],[7,19],[19,33],[15,40],[31,19],[33,4],[18,36],[21,11],[3,23],[11,9],[21,31],[31,18],[33,8],[37,3],[5,0],[40,20],[4,18],[15,12],[13,18],[31,29],[15,6],[31,35],[19,25],[6,2],[30,33],[29,18],[12,38],[5,40],[6,14],[15,1]],"aw":11},
{"n":198,"shape":"house3","K":9,"band":"easy","intro":null,"deep":1,"seed":501558,"mix":10,"dw":0,"thaw":3,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":199,"shape":"pumpkin3","K":7,"band":"mid","intro":null,"deep":1,"seed":506156,"mix":16,"dw":8,"thaw":3,"frost":0.9,"mystery":3,"chains":1,"swaps":[[0,8],[45,11],[13,18],[29,25],[3,15],[0,7],[27,1],[29,38],[20,25],[32,6],[17,12],[34,5],[2,29],[7,19],[19,25],[6,2],[8,21],[2,4],[0,25],[32,9],[19,18],[7,3],[21,49],[6,49],[34,49],[3,5],[8,27],[9,25],[14,5],[7,32],[25,14],[18,13],[7,15],[27,9],[12,8],[1,9],[26,25],[31,4],[16,12],[8,16],[34,5],[5,19],[25,13],[20,34],[16,15],[7,0],[9,32],[28,7],[27,13],[17,7],[10,13],[18,26],[25,1],[26,6],[2,32],[9,12],[14,38],[27,1],[19,27],[4,25],[17,5],[0,7],[26,38],[8,2],[18,15],[12,16],[14,18],[2,13],[14,0],[32,29],[38,10],[15,7],[2,38],[15,26],[15,4],[7,8],[4,27],[21,9],[12,1],[19,9],[25,26],[32,7],[11,38],[6,14],[26,20],[15,7],[16,2],[17,32],[4,15],[15,21],[38,18],[4,18],[4,2],[28,10],[6,25],[12,14],[0,1],[12,28],[32,10],[19,14],[27,1],[29,16],[10,8],[3,16],[4,32],[14,20],[20,15],[15,34],[1,19],[18,45],[9,32],[34,9],[14,19],[2,6],[29,10],[10,29],[12,8],[5,6],[9,2],[5,19],[21,32],[11,29],[19,8],[28,34],[4,12],[5,0],[27,34],[8,27],[2,45],[13,0],[3,13],[8,34],[27,3],[9,12],[31,5],[14,45],[5,2],[25,5],[16,27],[4,11],[11,8],[29,11],[17,15],[4,3],[15,9],[1,27],[16,7],[45,27],[25,21],[19,7],[45,27],[38,29],[18,7],[18,12],[38,9],[19,2],[15,3],[18,25],[0,25],[2,11],[11,21]],"aw":11},
{"n":200,"shape":"fish3","K":7,"band":"easy","intro":null,"deep":1,"seed":503983,"mix":6,"dw":12,"thaw":3,"frost":0.9,"mystery":2,"chains":1,"aw":11},
{"n":201,"shape":"lantern3","K":9,"band":"easy","intro":null,"deep":1,"seed":505214,"mix":3,"dw":8,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":202,"shape":"gift3","K":8,"band":"mid","intro":null,"deep":1,"seed":503929,"mix":10,"dw":4,"thaw":2,"frost":1,"mystery":3,"chains":0,"aw":11},
{"n":203,"shape":"snail3","K":9,"band":"hard","intro":null,"deep":1,"seed":505641,"mix":10,"dw":8,"thaw":3,"frost":1,"mystery":2,"chains":2,"swaps":[[15,7],[2,44],[30,9],[29,2],[19,14],[17,6],[27,18],[9,7],[10,0],[18,5],[28,32],[17,10],[21,3],[31,24],[17,20],[34,20],[36,20],[32,9],[20,32],[44,30],[9,4],[13,18],[29,14],[34,29],[34,27],[29,7],[35,10],[1,16],[22,21],[22,13],[9,15],[36,12],[18,29],[31,33],[29,3],[11,20],[3,8],[6,19],[12,4],[44,0],[4,22],[2,7],[26,11],[30,17],[8,36],[5,44],[6,11]],"aw":11},
{"n":204,"shape":"icecream3","K":9,"band":"easy","intro":null,"deep":1,"seed":507834,"mix":10,"dw":4,"thaw":3,"frost":1,"mystery":2,"chains":0,"aw":11},
{"n":205,"shape":"cake3","K":7,"band":"mid","intro":null,"deep":1,"seed":509213,"mix":10,"dw":8,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[15,22],[3,6],[6,30],[20,4],[16,6],[19,8],[16,9],[10,6],[25,7],[4,7],[12,33],[18,30],[4,20],[35,22],[2,8],[14,4],[13,30],[16,24],[11,6],[22,32],[16,19],[24,5],[6,22],[10,33],[0,30],[31,30],[3,19],[36,34],[25,33],[5,22],[5,7],[16,4],[5,8],[16,22],[33,32],[21,5],[9,6],[16,31],[2,14],[0,4],[9,33],[9,6],[40,0],[20,2],[14,30],[12,9],[35,36],[17,11],[9,7],[24,16],[9,12],[19,23],[20,17],[40,10],[22,11],[34,27],[40,13],[30,9],[4,6],[21,9]],"aw":11},
{"n":206,"shape":"tulip3","K":8,"band":"hard","intro":null,"deep":1,"seed":513330,"mix":3,"dw":4,"thaw":4,"frost":0.85,"mystery":0,"chains":1,"swaps":[[26,16],[26,10],[14,7],[7,32],[0,11]],"aw":11},
{"n":207,"shape":"bus3","K":8,"band":"easy","intro":null,"deep":1,"seed":509011,"mix":6,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":1,"aw":11},
{"n":208,"shape":"pear3","K":8,"band":"mid","intro":null,"deep":1,"seed":519640,"mix":10,"dw":4,"thaw":3,"frost":1,"mystery":0,"chains":2,"swaps":[[26,23],[10,25],[27,38],[17,2],[18,15],[2,11],[25,18],[11,38],[39,4],[9,27],[31,8],[4,34],[19,6],[2,30],[24,23],[0,1],[10,9],[24,1],[25,6],[4,28],[14,7],[4,24],[6,21],[34,1],[27,12],[34,39],[5,14],[5,26],[23,24]],"aw":11},
{"n":209,"shape":"sheep3","K":9,"band":"hard","intro":null,"deep":1,"seed":517097,"mix":10,"dw":0,"thaw":3,"frost":0.85,"mystery":3,"chains":1,"swaps":[[22,8],[44,7],[1,20],[2,45],[25,18],[12,28],[30,45],[15,39],[25,44],[23,34],[26,22],[15,45],[10,2],[20,14],[25,16],[23,17],[44,14],[34,9],[12,9],[19,14],[14,7],[10,15],[20,10],[14,6],[7,11],[17,5],[25,2],[45,10],[34,0],[3,1],[0,4],[21,22],[39,9],[1,34],[7,2],[2,25],[20,37],[5,3],[25,11],[2,44],[10,8],[11,1],[44,19],[26,12],[13,11],[0,4],[22,39],[21,34],[11,2],[21,30],[4,19],[22,27],[20,19],[5,38],[7,23],[0,38],[44,13],[28,24],[10,39],[19,45],[30,44],[12,44],[26,10],[15,8],[25,30],[27,18],[9,17],[38,7],[22,6]],"aw":11},
{"n":210,"shape":"star4","K":8,"band":"easy","intro":null,"deep":1,"seed":512556,"mix":3,"dw":12,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":211,"shape":"cupcake3","K":8,"band":"mid","intro":null,"deep":1,"seed":524332,"mix":3,"dw":8,"thaw":2,"frost":1,"mystery":2,"chains":0,"swaps":[[14,23],[1,30],[19,18]],"aw":11},
{"n":212,"shape":"mitten3","K":8,"band":"hard","intro":null,"deep":1,"seed":518792,"mix":16,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":2,"swaps":[[8,28],[45,32],[2,3],[3,10],[14,22],[5,0],[6,7],[5,18],[46,25],[19,22],[13,33],[8,5],[9,4],[28,9],[34,15],[46,18],[46,20],[19,3]],"aw":10},
{"n":213,"shape":"kettle3","K":9,"band":"easy","intro":null,"deep":1,"seed":515028,"mix":6,"dw":0,"thaw":3,"frost":0.9,"mystery":2,"chains":0,"aw":11},
{"n":214,"shape":"rocket3","K":9,"band":"mid","intro":null,"deep":1,"seed":526915,"mix":10,"dw":0,"thaw":3,"frost":1,"mystery":3,"chains":1,"swaps":[[0,10],[26,21],[18,0]],"aw":11},
{"n":215,"shape":"gift3","K":9,"band":"hard","intro":null,"deep":1,"seed":520968,"mix":3,"dw":8,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[8,21],[8,21],[8,31],[16,27],[17,29],[30,9],[29,3],[17,6],[4,2],[6,15],[22,30],[0,5],[15,3],[12,5],[25,12],[1,19],[5,16],[13,25],[16,9],[32,17],[16,29],[16,7],[6,9],[13,12],[14,31],[17,43],[26,21],[15,4],[23,29],[12,14],[30,32],[3,32],[15,30],[31,7],[30,1],[6,9],[21,13],[30,33],[8,2],[0,15],[14,18],[15,33],[19,16],[31,8],[0,12],[19,13],[5,6],[29,8],[34,30],[10,33],[22,10],[30,22],[6,21],[34,9],[18,23],[29,3],[9,2],[21,5],[7,3],[23,10],[23,22],[13,7],[15,2],[28,10],[4,43],[1,13],[34,23],[21,26]],"aw":11},
{"n":216,"shape":"strawberry3","K":7,"band":"easy","intro":null,"deep":1,"seed":519202,"mix":3,"dw":0,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":217,"shape":"owl3","K":7,"band":"mid","intro":null,"deep":1,"seed":519175,"mix":6,"dw":8,"thaw":2,"frost":1,"mystery":3,"chains":0,"swaps":[[2,1],[9,33],[18,10],[15,34],[29,22],[3,18],[18,27],[17,8],[34,5],[10,16],[17,19],[29,9],[18,23],[29,30],[30,32],[23,1]],"aw":11},
{"n":218,"shape":"acorn4","K":9,"band":"hard","intro":null,"deep":1,"seed":528361,"mix":6,"dw":0,"thaw":4,"frost":1,"mystery":3,"chains":0,"swaps":[[0,7],[1,8],[5,23],[34,14],[13,21],[3,25],[21,25],[12,7],[21,6]],"aw":11},
{"n":219,"shape":"crown3","K":9,"band":"easy","intro":null,"deep":1,"seed":523931,"mix":3,"dw":4,"thaw":2,"frost":0.8,"mystery":2,"chains":0,"aw":11},
{"n":220,"shape":"icecream3","K":9,"band":"easy","intro":null,"deep":1,"seed":524200,"mix":3,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":1,"aw":10},
{"n":221,"shape":"snail3","K":8,"band":"hard","intro":null,"deep":1,"seed":528909,"mix":10,"dw":0,"thaw":4,"frost":0.85,"mystery":2,"chains":2,"swaps":[[13,17],[12,32],[18,26],[3,11]],"aw":11},
{"n":222,"shape":"duck3","K":8,"band":"easy","intro":null,"deep":1,"seed":526551,"mix":6,"dw":4,"thaw":3,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":223,"shape":"cathead4","K":9,"band":"mid","intro":null,"deep":1,"seed":527967,"mix":6,"dw":0,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[26,12],[17,26],[16,2]],"aw":11},
{"n":224,"shape":"bell4","K":9,"band":"hard","intro":null,"deep":1,"seed":528458,"mix":10,"dw":4,"thaw":4,"frost":1,"mystery":0,"chains":1,"swaps":[[5,21],[6,13],[14,17],[9,22],[21,44],[20,31],[29,19],[14,26],[8,0],[21,9],[13,0],[11,39],[13,11],[44,17],[1,24],[11,15],[33,29],[22,9],[15,17],[0,6],[1,6],[39,16],[0,27],[17,3],[22,29],[25,26],[9,1],[12,25],[33,1],[7,4],[22,8],[2,10],[2,5],[9,4],[7,21],[29,11],[26,0],[0,10],[10,19],[15,9],[35,17],[5,27],[21,30],[7,8],[12,25],[1,19],[14,33],[7,24],[39,33],[21,12],[30,35],[31,9],[8,13],[12,26],[6,12],[8,2],[7,5],[33,22],[16,0],[27,32],[6,27],[0,22],[31,19],[5,25],[9,39],[24,19],[22,10],[26,4],[21,14],[7,19],[20,3],[11,28],[3,30],[25,12],[44,20],[17,13],[6,4],[16,24],[33,0],[0,13],[14,5],[17,24],[30,21],[19,10],[22,3],[35,22],[23,27],[16,23],[20,15],[19,12],[8,35],[15,22],[25,15],[22,12],[21,32],[20,0],[25,35],[16,35],[28,20],[11,0],[28,23],[6,44]],"aw":11},
{"n":225,"shape":"apple3","K":8,"band":"easy","intro":null,"deep":1,"seed":530059,"mix":6,"dw":12,"thaw":2,"frost":1,"mystery":2,"chains":1,"aw":11},
{"n":226,"shape":"cake3","K":8,"band":"mid","intro":null,"deep":1,"seed":533880,"mix":16,"dw":4,"thaw":3,"frost":0.8,"mystery":0,"chains":2,"swaps":[[2,18],[17,19],[19,17],[5,3],[3,19],[47,8],[16,47],[19,1],[7,17],[25,47],[20,2],[4,33],[8,47],[29,33],[30,37],[19,4],[7,0],[1,14],[17,10],[18,35],[16,35]],"aw":11},
{"n":227,"shape":"tulip3","K":8,"band":"hard","intro":null,"deep":1,"seed":539440,"mix":10,"dw":0,"thaw":3,"frost":0.85,"mystery":3,"chains":1,"swaps":[[0,17]],"aw":11},
{"n":228,"shape":"house3","K":8,"band":"easy","intro":null,"deep":1,"seed":530163,"mix":6,"dw":8,"thaw":3,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":229,"shape":"donut4","K":8,"band":"mid","intro":null,"deep":1,"seed":537092,"mix":6,"dw":8,"thaw":2,"frost":1,"mystery":2,"chains":0,"aw":11},
{"n":230,"shape":"penguin3","K":7,"band":"easy","intro":null,"deep":1,"seed":532366,"mix":3,"dw":4,"thaw":3,"frost":1,"mystery":2,"chains":0,"aw":11},
{"n":231,"shape":"lantern3","K":7,"band":"easy","intro":null,"deep":1,"seed":535558,"mix":10,"dw":0,"thaw":2,"frost":1,"mystery":0,"chains":1,"aw":11},
{"n":232,"shape":"cupcake3","K":9,"band":"mid","intro":null,"deep":1,"seed":544448,"mix":10,"dw":8,"thaw":3,"frost":1,"mystery":3,"chains":1,"swaps":[[9,21],[34,15],[20,17],[1,19]],"aw":11},
{"n":233,"shape":"lemon3","K":8,"band":"hard","intro":null,"deep":1,"seed":535171,"mix":3,"dw":4,"thaw":3,"frost":1,"mystery":0,"chains":2,"swaps":[[28,12],[23,17],[25,15],[18,10],[23,2],[22,26],[31,38],[9,13],[6,12],[16,1],[0,11],[20,17],[23,20],[21,40],[25,30],[28,13],[22,3],[37,7]],"aw":11},
{"n":234,"shape":"pumpkin3","K":8,"band":"easy","intro":null,"deep":1,"seed":537216,"mix":6,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":235,"shape":"mug3","K":8,"band":"mid","intro":null,"deep":1,"seed":542406,"mix":3,"dw":0,"thaw":3,"frost":1,"mystery":3,"chains":0,"aw":11},
{"n":236,"shape":"koala4","K":9,"band":"hard","intro":null,"deep":1,"seed":543600,"mix":16,"dw":4,"thaw":3,"frost":0.85,"mystery":2,"chains":1,"swaps":[[14,39],[19,11],[8,15],[6,24],[22,39],[31,12],[28,23],[4,9],[15,20],[17,20],[13,39],[4,23],[6,38],[12,9],[10,20],[54,6],[12,4],[54,18],[8,18],[0,8],[6,28],[11,18],[8,26],[15,6],[0,39],[4,15],[30,39],[18,28],[37,14],[17,30],[16,10],[20,26],[29,16],[17,30],[15,14],[14,15],[38,37],[1,19],[15,10],[15,5],[24,26],[13,26],[3,19],[13,29],[12,6],[5,34],[37,41],[41,6],[14,6],[26,54],[41,28],[23,19],[6,21],[6,2],[15,20],[22,21],[12,19],[12,26],[39,31],[38,2],[18,26],[38,12],[22,34],[54,22],[1,23],[4,18],[36,24],[10,20],[19,30],[18,22],[12,1],[22,16],[36,0],[10,30],[23,41],[19,18],[5,39],[21,28]],"aw":11},
{"n":237,"shape":"fish3","K":8,"band":"easy","intro":null,"deep":1,"seed":541575,"mix":3,"dw":0,"thaw":2,"frost":1,"mystery":2,"chains":1,"aw":11},
{"n":238,"shape":"strawberry3","K":7,"band":"mid","intro":null,"deep":1,"seed":541844,"mix":10,"dw":0,"thaw":2,"frost":0.8,"mystery":2,"chains":1,"swaps":[[0,31],[17,1],[23,18],[15,16],[12,23],[0,21],[43,22],[16,1],[43,5],[5,6],[4,0],[23,1],[3,4],[20,25],[28,11],[5,43],[16,27],[10,20],[6,4],[0,14],[21,17],[10,1],[31,6],[6,8],[14,30],[5,19],[3,11],[28,13],[27,21],[4,26],[22,14],[24,15],[10,25],[21,30],[4,1],[2,28],[3,8],[43,8],[1,9],[7,21],[21,11],[23,2],[19,11],[24,1],[8,22],[1,26],[1,30],[21,43],[16,17],[10,23],[0,10],[29,22],[6,2],[1,0],[15,1],[23,17],[10,3],[6,23],[22,24],[12,0],[19,13],[1,4],[5,26],[5,25],[26,1],[15,29],[18,25],[10,16],[30,43],[27,21],[13,30],[2,18],[1,2],[22,11],[18,0],[15,13],[27,13],[16,27],[11,4],[11,10],[13,27],[12,26],[29,31],[43,28],[25,23],[17,20],[6,15],[6,20],[20,28],[30,20],[14,20],[9,4],[7,12],[31,16],[3,0],[27,21],[15,29],[7,22],[0,22],[9,31],[43,29],[27,6],[1,16],[25,11],[13,10],[19,14],[27,31],[5,25],[16,30],[13,20],[9,7],[20,25],[24,8],[30,18],[16,1],[17,25],[31,1],[27,30],[27,3],[22,29],[1,5],[7,21],[22,1],[26,4],[28,1],[10,21],[7,30],[20,31],[27,28],[24,8],[2,14],[8,31],[23,26],[26,8],[3,8],[9,19],[1,30],[11,26],[25,26],[18,24],[26,8],[8,2],[25,29],[17,11],[2,6],[14,1],[31,23],[23,31],[16,24],[3,21],[30,28],[16,2],[1,8],[20,4],[8,6],[0,43],[9,31],[3,17],[2,22],[4,15],[10,8],[14,28],[2,8],[23,24],[14,5],[13,29],[1,4],[5,9],[12,30],[21,6],[21,16],[43,27],[6,15],[0,19],[27,28],[19,20],[30,21],[21,4],[5,7],[16,8],[12,10],[14,9],[15,30],[16,26],[28,5],[27,18],[2,1],[17,18],[28,18],[29,17],[13,19],[25,13],[1,17],[1,30],[1,2],[7,6],[7,5],[16,2],[2,16],[27,29],[9,20],[20,0],[10,31],[25,7],[43,24],[29,7],[7,24],[14,1],[8,1],[7,18],[6,28],[22,25],[21,13],[27,25],[31,43],[7,17],[27,1],[7,21],[26,3],[15,1],[5,25],[22,17],[18,19],[18,30],[24,16],[10,4],[20,16],[27,22],[13,7],[19,20],[15,1],[4,11],[1,4],[26,30],[4,1],[17,27],[26,23],[27,16],[17,15],[17,22],[14,18],[20,7],[26,13],[26,11],[25,0],[24,9],[20,43],[30,4],[7,43],[1,8]],"aw":11},
{"n":239,"shape":"mitten3","K":8,"band":"hard","intro":null,"deep":1,"seed":546960,"mix":3,"dw":0,"thaw":3,"frost":1,"mystery":3,"chains":0,"swaps":[[10,18],[2,13],[5,37],[27,22],[37,17],[1,22],[1,5],[33,26],[27,1],[3,32],[21,24],[18,34],[3,20],[6,24],[26,7],[22,31],[21,14],[14,10],[32,14],[27,38],[13,30],[24,33]],"aw":11},
{"n":240,"shape":"pear3","K":8,"band":"easy","intro":null,"deep":1,"seed":544565,"mix":6,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":241,"shape":"acorn4","K":8,"band":"mid","intro":null,"deep":1,"seed":547498,"mix":6,"dw":4,"thaw":3,"frost":1,"mystery":0,"chains":2,"swaps":[[32,26],[17,10],[13,26],[33,35],[17,26],[10,11],[33,18],[32,8],[6,27],[28,20],[7,26],[9,16],[3,30],[4,2],[29,30],[2,29],[35,26],[29,31],[17,11],[12,0]],"aw":11},
{"n":242,"shape":"sheep3","K":9,"band":"hard","intro":null,"deep":1,"seed":549321,"mix":10,"dw":0,"thaw":4,"frost":0.85,"mystery":2,"chains":2,"swaps":[[8,0],[0,34],[19,13],[1,20],[28,23],[41,23],[14,21],[33,10],[17,40],[40,7],[8,23],[4,19],[5,15],[9,5],[17,33],[8,42],[4,12],[26,20],[4,14],[16,5],[34,41],[16,33],[23,16],[18,44],[17,19],[16,0],[26,10],[34,22],[13,11],[25,12],[1,41],[18,5],[21,23],[19,11],[24,34],[15,44],[15,44],[25,7],[9,33],[3,26],[42,14],[28,26],[14,6],[1,0],[22,5]],"aw":11},
{"n":243,"shape":"kettle3","K":8,"band":"easy","intro":null,"deep":1,"seed":547851,"mix":10,"dw":0,"thaw":2,"frost":1,"mystery":2,"chains":0,"aw":11},
{"n":244,"shape":"star4","K":9,"band":"mid","intro":null,"deep":1,"seed":548194,"mix":3,"dw":4,"thaw":3,"frost":1,"mystery":2,"chains":0,"swaps":[[0,15]],"aw":11},
{"n":245,"shape":"cathead4","K":9,"band":"hard","intro":null,"deep":1,"seed":558638,"mix":3,"dw":0,"thaw":2,"frost":1,"mystery":0,"chains":1,"swaps":[[37,25],[10,8],[0,30],[17,35],[24,30],[9,5],[34,11],[37,32],[7,30],[28,30],[15,29],[31,37],[1,12],[15,33],[0,27],[10,9],[34,31],[24,21],[33,22],[37,12],[1,33],[30,20],[21,36],[14,8],[12,33],[30,32],[34,11],[22,33],[36,17]],"aw":11},
{"n":246,"shape":"bus3","K":7,"band":"easy","intro":null,"deep":1,"seed":548769,"mix":3,"dw":0,"thaw":2,"frost":1,"mystery":0,"chains":1,"aw":11},
{"n":247,"shape":"rocket3","K":9,"band":"mid","intro":null,"deep":1,"seed":557104,"mix":3,"dw":4,"thaw":3,"frost":1,"mystery":3,"chains":1,"swaps":[[22,27],[3,8],[1,20],[4,12],[30,10]],"aw":11},
{"n":248,"shape":"bell4","K":9,"band":"hard","intro":null,"deep":1,"seed":558631,"mix":10,"dw":0,"thaw":2,"frost":0.7,"mystery":3,"chains":1,"swaps":[[5,23],[6,2],[12,0],[12,23],[30,35],[16,14],[21,35],[22,13],[5,15],[10,28],[33,21],[15,31],[26,24],[13,6],[10,5],[35,25],[18,29],[10,24],[28,32],[8,10],[13,27],[11,16],[21,7],[27,23],[18,21],[19,7],[10,1],[13,1],[28,0],[16,25],[6,7],[35,1],[13,16],[18,34],[21,0],[14,11],[0,19],[15,11],[13,12],[7,23],[33,18],[16,22],[32,31],[33,29],[20,14],[31,13],[19,28],[29,22],[0,25],[14,18],[8,34],[13,7],[31,11]],"aw":11},
{"n":249,"shape":"crown3","K":8,"band":"easy","intro":null,"deep":1,"seed":551796,"mix":3,"dw":0,"thaw":3,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":250,"shape":"owl3","K":8,"band":"easy","intro":null,"deep":1,"seed":553434,"mix":6,"dw":8,"thaw":2,"frost":1,"mystery":2,"chains":1,"aw":11},
{"n":251,"shape":"koala4","K":8,"band":"hard","intro":null,"deep":1,"seed":558032,"mix":3,"dw":4,"thaw":4,"frost":1,"mystery":0,"chains":2,"swaps":[[12,5],[39,32],[15,5],[5,13],[0,21],[17,2]],"aw":10},
{"n":252,"shape":"duck3","K":8,"band":"easy","intro":null,"deep":1,"seed":554416,"mix":3,"dw":0,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":253,"shape":"icecream3","K":7,"band":"mid","intro":null,"deep":1,"seed":565452,"mix":3,"dw":8,"thaw":2,"frost":1,"mystery":3,"chains":0,"swaps":[[12,4],[9,20],[24,36],[31,36],[20,19],[15,3],[21,3],[31,36],[11,20],[17,16],[34,30],[29,35],[24,36],[25,23],[18,19],[16,9],[12,1],[20,35],[31,23],[16,1],[5,18],[11,18],[8,19],[0,14],[7,5],[13,20],[20,6]],"aw":11},
{"n":254,"shape":"snail3","K":9,"band":"hard","intro":null,"deep":1,"seed":565277,"mix":3,"dw":0,"thaw":5,"frost":0.85,"mystery":2,"chains":1,"swaps":[[30,14],[9,15],[18,19],[24,27],[32,15],[13,32],[33,9],[21,5],[36,21],[36,33],[16,26],[2,14],[12,29],[15,27],[14,4],[31,17],[15,6],[6,15],[10,8],[27,7],[20,9],[31,21],[31,32],[26,21],[32,13],[12,11],[27,31],[29,4],[3,33],[6,16],[1,5],[25,19],[21,5],[13,7],[20,2],[23,7],[3,22],[20,21],[11,6],[0,10],[28,4],[10,28],[28,1],[19,15],[9,13],[4,34],[27,33],[5,20],[11,17],[6,0],[0,10],[35,15],[20,1],[8,36],[32,19],[3,25],[13,28],[32,4],[34,24],[2,13],[24,36],[19,22],[31,15],[33,16],[12,5]],"aw":11},
{"n":255,"shape":"apple3","K":8,"band":"easy","intro":null,"deep":1,"seed":557480,"mix":6,"dw":0,"thaw":2,"frost":1,"mystery":2,"chains":0,"aw":11},
{"n":256,"shape":"donut4","K":9,"band":"mid","intro":null,"deep":1,"seed":558489,"mix":3,"dw":4,"thaw":2,"frost":1,"mystery":2,"chains":1,"swaps":[[19,26],[12,10]],"aw":11},
{"n":257,"shape":"lemon3","K":8,"band":"hard","intro":null,"deep":1,"seed":559313,"mix":3,"dw":0,"thaw":2,"frost":1,"mystery":3,"chains":0,"swaps":[[31,21],[5,9],[28,7],[12,14],[16,34],[10,34],[10,11],[21,0],[34,19],[27,34],[12,11],[19,11],[29,38],[8,19],[9,12],[34,27],[29,13],[24,29],[20,16],[12,14],[19,10],[27,11],[17,13],[1,20],[6,10],[41,28],[17,29],[19,25],[44,1],[28,15],[14,38],[12,3],[41,4],[13,0],[7,14],[15,24],[19,17],[44,28],[5,15],[14,18],[18,21],[31,10],[2,41],[21,16],[34,1],[41,25],[23,6],[30,17],[21,24],[10,0],[20,18],[8,38],[44,25],[44,11],[41,38],[27,5],[7,11],[18,25],[19,1],[1,16],[24,44],[16,14],[9,13],[10,27],[16,9],[4,31],[5,1],[14,21],[8,18],[2,25],[41,20],[21,10],[18,5],[38,7],[13,16],[9,17],[10,17],[23,13],[9,8],[30,27],[18,23],[16,4],[11,10],[27,1],[7,13],[26,41]],"aw":11},
{"n":258,"shape":"house3","K":7,"band":"easy","intro":null,"deep":1,"seed":563060,"mix":10,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":259,"shape":"penguin3","K":7,"band":"mid","intro":null,"deep":1,"seed":562811,"mix":3,"dw":8,"thaw":3,"frost":1,"mystery":0,"chains":2,"swaps":[[37,27],[15,1],[16,17],[20,27],[5,25],[15,18],[12,18]],"aw":11},
{"n":260,"shape":"pumpkin3","K":7,"band":"easy","intro":null,"deep":1,"seed":563376,"mix":6,"dw":4,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":261,"shape":"lantern3","K":9,"band":"easy","intro":null,"deep":1,"seed":563571,"mix":10,"dw":4,"thaw":2,"frost":1,"mystery":2,"chains":1,"aw":11},
{"n":262,"shape":"gift3","K":9,"band":"mid","intro":null,"deep":1,"seed":569686,"mix":3,"dw":0,"thaw":3,"frost":1,"mystery":2,"chains":0,"swaps":[[32,5]],"aw":11},
{"n":263,"shape":"tulip3","K":9,"band":"hard","intro":null,"deep":1,"seed":567328,"mix":3,"dw":0,"thaw":5,"frost":1,"mystery":2,"chains":2,"swaps":[[33,22],[17,2]],"aw":11},
{"n":264,"shape":"fish3","K":7,"band":"easy","intro":null,"deep":1,"seed":569595,"mix":16,"dw":12,"thaw":3,"frost":0.9,"mystery":0,"chains":0,"aw":11},
{"n":265,"shape":"cake3","K":7,"band":"mid","intro":null,"deep":1,"seed":570641,"mix":3,"dw":8,"thaw":3,"frost":1,"mystery":3,"chains":1,"swaps":[[11,13],[5,24],[20,16],[33,12],[19,24],[0,17],[6,12],[13,9],[21,7],[31,13],[28,23],[4,5],[10,2],[33,0],[31,27],[28,8],[22,11],[32,15],[13,16],[10,1],[5,24],[5,12],[3,18],[34,23],[34,38],[11,5],[13,34],[23,12],[13,33],[14,20],[9,22],[32,31],[23,5],[32,12],[31,9],[24,17],[6,24],[5,3],[1,15],[4,15],[7,33],[23,1],[27,30],[6,11],[12,14],[17,28],[27,31],[22,16],[14,21],[37,19],[15,19],[31,16],[34,16],[22,10],[31,17],[20,17],[15,13],[11,14],[17,33],[2,5],[7,0],[10,36],[24,16],[15,30],[21,18],[23,24],[20,9],[21,18],[10,21],[10,6],[14,4],[8,11],[36,34],[11,7],[33,30],[6,12],[28,33],[2,4],[33,15],[4,32],[14,13],[0,7],[31,7],[13,30],[19,37],[3,14],[31,23],[14,9],[13,21],[36,11],[24,27],[30,38],[2,8],[5,22],[28,38],[27,6],[27,3],[9,24],[9,16],[8,6],[23,13],[30,36],[38,27],[20,0],[6,15],[22,21],[3,7],[37,24],[5,14],[20,17],[9,34],[16,14],[16,30],[10,7],[27,36],[11,34],[11,18],[22,7],[18,27],[37,7],[22,33],[30,3],[38,7],[8,9],[23,9],[30,31],[31,11],[8,9],[28,20],[37,8],[3,17],[37,23],[32,18],[23,28],[4,6],[34,14],[36,13],[31,33],[5,16],[34,23],[14,13],[19,10],[32,34],[30,24],[23,15],[38,15],[12,27],[19,13],[5,22],[19,20],[31,4],[6,4],[8,19],[11,28],[33,32],[6,36],[6,31],[31,34],[5,2],[13,14],[8,13],[28,9],[2,20],[33,8],[38,16],[8,14],[34,20],[10,19],[17,5],[27,12],[13,11],[4,34],[1,11],[22,27],[30,32],[16,30],[8,27],[15,18],[10,11],[14,23],[36,9],[32,16],[5,1],[9,13],[27,9],[22,21],[27,21],[14,6],[20,36],[8,38],[19,14],[13,31],[17,18],[28,24],[33,28],[22,27],[13,38],[34,33],[7,32],[36,3],[8,24],[6,3],[5,6],[18,27],[36,24],[31,11],[1,7],[36,19],[30,38],[4,2],[24,19],[22,10],[13,21],[1,32],[10,3],[27,33],[1,27],[10,11],[36,34],[9,13],[15,38],[27,24],[34,32],[24,28],[33,2],[31,37],[38,15],[24,20],[22,13],[37,19],[13,34],[7,16],[30,13],[10,9],[18,8],[28,32],[16,22]],"aw":11},
{"n":266,"shape":"mug3","K":8,"band":"hard","intro":null,"deep":1,"seed":571687,"mix":6,"dw":4,"thaw":3,"frost":1,"mystery":0,"chains":1,"swaps":[[4,5],[31,13],[1,15],[11,14],[19,20],[29,5],[12,5],[7,15],[27,36],[22,15],[37,9]],"aw":11},
{"n":267,"shape":"bus3","K":8,"band":"easy","intro":null,"deep":1,"seed":569662,"mix":3,"dw":4,"thaw":3,"frost":1,"mystery":2,"chains":0,"aw":11},
{"n":268,"shape":"pear3","K":8,"band":"mid","intro":null,"deep":1,"seed":574852,"mix":3,"dw":8,"thaw":3,"frost":1,"mystery":3,"chains":0,"swaps":[[0,27],[8,19],[25,22],[30,40],[21,4],[27,11],[24,26],[30,20],[26,10],[14,31],[23,5],[21,38],[22,12],[5,29],[31,23]],"aw":11},
{"n":269,"shape":"acorn4","K":8,"band":"hard","intro":null,"deep":1,"seed":580745,"mix":16,"dw":0,"thaw":3,"frost":1,"mystery":3,"chains":1,"swaps":[[6,16],[16,13],[17,4],[5,32],[34,30],[15,24],[33,18],[19,25],[4,25],[21,33],[13,11],[1,33],[8,24],[9,14],[23,8],[15,11],[18,29],[16,12],[30,16],[19,27],[14,8],[35,19],[33,2],[4,30],[23,4],[12,19],[0,17],[30,25],[31,24],[14,1],[53,10],[29,7],[16,4],[2,17],[7,30],[17,12],[0,10],[31,25],[10,32],[11,15],[27,28],[11,12],[4,25],[5,10],[0,28],[7,11],[19,17],[15,16],[1,14],[32,1],[5,29],[21,33]],"aw":12},
{"n":270,"shape":"sheep3","K":8,"band":"easy","intro":null,"deep":1,"seed":574021,"mix":3,"dw":8,"thaw":3,"frost":1,"mystery":0,"chains":1,"aw":12},
{"n":271,"shape":"cupcake3","K":7,"band":"mid","intro":null,"deep":1,"seed":583651,"mix":10,"dw":4,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[7,19]],"aw":12},
{"n":272,"shape":"mitten3","K":9,"band":"hard","intro":null,"deep":1,"seed":583069,"mix":3,"dw":0,"thaw":4,"frost":1,"mystery":0,"chains":2,"swaps":[[4,29],[36,39],[7,25],[19,30],[8,32],[16,31],[12,28],[8,30],[29,19],[18,8],[6,11],[20,17],[21,8],[24,15],[29,20],[16,32],[21,2],[25,21],[13,16],[9,28],[15,24],[13,15]],"aw":11},
{"n":273,"shape":"kettle3","K":9,"band":"easy","intro":null,"deep":1,"seed":577973,"mix":16,"dw":0,"thaw":2,"frost":0.9,"mystery":0,"chains":0,"aw":11},
{"n":274,"shape":"star4","K":8,"band":"mid","intro":null,"deep":1,"seed":581387,"mix":6,"dw":0,"thaw":2,"frost":0.9,"mystery":0,"chains":2,"aw":11},
{"n":275,"shape":"rocket3","K":8,"band":"hard","intro":null,"deep":1,"seed":583950,"mix":3,"dw":0,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[16,18],[13,23],[28,25],[20,22],[33,3],[29,2],[33,3],[18,6],[5,4],[27,31],[29,13],[28,16],[27,23]],"aw":11},
{"n":276,"shape":"strawberry3","K":7,"band":"easy","intro":null,"deep":1,"seed":578595,"mix":3,"dw":0,"thaw":2,"frost":1,"mystery":2,"chains":1,"aw":11},
{"n":277,"shape":"owl3","K":8,"band":"mid","intro":null,"deep":1,"seed":582379,"mix":16,"dw":8,"thaw":3,"frost":1,"mystery":2,"chains":0,"swaps":[[0,9],[15,33],[2,11],[16,8]],"aw":11},
{"n":278,"shape":"snail3","K":8,"band":"hard","intro":null,"deep":1,"seed":586200,"mix":10,"dw":4,"thaw":2,"frost":1,"mystery":3,"chains":0,"swaps":[[30,3],[0,25],[16,20],[3,34],[9,17],[35,2],[28,3],[31,20],[32,16],[12,21],[31,21],[8,10],[28,3],[23,2],[18,19],[36,35],[17,31],[9,25],[23,25],[2,21],[32,17],[13,22],[25,27],[30,26],[14,3],[8,26],[4,23],[22,14],[9,4],[1,16],[34,24],[24,18],[26,29],[28,33],[8,9],[20,11],[9,28],[23,32],[28,27],[29,15],[31,1],[27,15]],"aw":11},
{"n":279,"shape":"crown3","K":9,"band":"easy","intro":null,"deep":1,"seed":584767,"mix":6,"dw":4,"thaw":3,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":280,"shape":"icecream3","K":7,"band":"easy","intro":null,"deep":1,"seed":585369,"mix":3,"dw":4,"thaw":2,"frost":1,"mystery":2,"chains":0,"aw":11},
{"n":281,"shape":"gift3","K":9,"band":"hard","intro":null,"deep":1,"seed":584676,"mix":16,"dw":8,"thaw":3,"frost":0.7,"mystery":2,"chains":2,"swaps":[[6,3],[14,27],[2,15],[31,29],[23,28],[34,43],[7,12],[28,16],[41,8],[27,6],[30,7],[1,3],[43,38],[26,24],[0,10],[17,5],[43,11],[41,12],[18,2],[42,43],[8,6],[12,27],[29,3],[5,8],[9,24],[23,30],[15,29],[27,42],[8,13],[0,16],[19,4],[6,42],[11,16],[17,23],[16,20],[8,3],[1,2],[9,11],[5,15],[10,9],[0,38],[26,38],[15,3],[2,27],[3,19],[12,6],[1,14],[29,7],[5,28],[27,7],[1,31],[24,5],[41,18],[14,5],[2,23],[10,17],[2,24],[14,2],[17,42],[23,27],[31,8],[30,8],[41,30],[10,8],[18,32],[28,18],[28,9],[0,26],[19,17],[26,29],[10,9],[10,12],[38,34]],"aw":11},
{"n":282,"shape":"duck3","K":7,"band":"easy","intro":null,"deep":1,"seed":587572,"mix":6,"dw":8,"thaw":3,"frost":1,"mystery":0,"chains":1,"aw":11},
{"n":283,"shape":"cathead4","K":9,"band":"mid","intro":null,"deep":1,"seed":591393,"mix":3,"dw":8,"thaw":3,"frost":1,"mystery":3,"chains":1,"swaps":[[18,34],[18,13],[33,26],[29,28],[35,31],[1,12]],"aw":11},
{"n":284,"shape":"koala4","K":8,"band":"hard","intro":null,"deep":1,"seed":586815,"mix":6,"dw":0,"thaw":5,"frost":1,"mystery":0,"chains":1,"swaps":[[8,28],[6,14],[15,8],[1,30],[15,36],[36,13],[23,11],[28,41],[26,25],[25,8],[21,27],[21,33],[10,33],[2,14],[20,9],[9,38],[19,38],[25,16],[41,6],[36,17],[7,23],[30,16],[19,41],[3,23],[15,18],[2,0],[17,23],[26,36],[25,9],[6,41],[21,26],[28,25],[19,13],[13,29],[26,40],[15,40],[2,17],[13,40],[9,15],[14,38],[24,19],[28,33],[33,27],[21,1],[36,18],[20,19],[15,19],[9,27],[1,10],[38,5],[20,1],[38,1]],"aw":11},
{"n":285,"shape":"apple3","K":8,"band":"easy","intro":null,"deep":1,"seed":590562,"mix":10,"dw":0,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":286,"shape":"cake3","K":7,"band":"mid","intro":null,"deep":1,"seed":593310,"mix":10,"dw":0,"thaw":2,"frost":0.9,"mystery":3,"chains":0,"swaps":[[35,29],[23,4],[0,19],[7,18],[28,27],[38,32],[23,12],[35,34],[2,13],[0,15],[34,18],[31,16],[34,32],[26,12],[17,14],[34,35],[26,20],[13,10],[17,32],[21,34],[14,26],[20,21],[11,0],[26,20],[28,6],[15,38],[35,21],[31,10],[10,26],[15,39],[12,4],[19,0],[19,31],[5,17],[21,3],[14,0],[29,34],[7,31],[39,16],[26,37],[14,27],[20,1],[18,0],[2,23],[3,12],[5,27],[4,20],[31,16],[11,2],[8,19],[8,22],[12,19],[18,8],[20,6],[4,19],[15,3],[34,17],[27,20],[2,1],[5,0],[23,19],[17,0],[21,23],[31,23],[13,14],[37,18],[3,18],[11,4],[7,22]],"aw":11},
{"n":287,"shape":"tulip3","K":8,"band":"hard","intro":null,"deep":1,"seed":594578,"mix":3,"dw":8,"thaw":2,"frost":1,"mystery":3,"chains":1,"swaps":[[34,30],[19,33],[42,41],[9,27],[22,21],[0,25]],"aw":11},
{"n":288,"shape":"house3","K":7,"band":"easy","intro":null,"deep":1,"seed":592997,"mix":6,"dw":4,"thaw":2,"frost":0.9,"mystery":2,"chains":0,"aw":12},
{"n":289,"shape":"bell4","K":9,"band":"mid","intro":null,"deep":1,"seed":593081,"mix":6,"dw":0,"thaw":3,"frost":1,"mystery":2,"chains":1,"swaps":[[11,0],[21,23],[2,27],[21,4],[21,31],[7,23],[18,1],[5,24],[30,32],[3,11],[27,14],[25,28],[9,0],[3,0],[8,13]],"aw":11},
{"n":290,"shape":"penguin3","K":9,"band":"easy","intro":null,"deep":1,"seed":595163,"mix":6,"dw":0,"thaw":2,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":291,"shape":"lantern3","K":9,"band":"easy","intro":null,"deep":1,"seed":596505,"mix":3,"dw":8,"thaw":2,"frost":1,"mystery":2,"chains":0,"aw":11},
{"n":292,"shape":"cupcake3","K":9,"band":"mid","intro":null,"deep":1,"seed":598069,"mix":10,"dw":0,"thaw":3,"frost":1,"mystery":0,"chains":2,"swaps":[[31,29],[2,27],[17,9],[10,19],[2,8],[16,4],[31,6],[3,35],[20,17],[9,23],[17,22],[6,9],[33,34],[9,0],[33,11],[17,2],[20,21],[19,16],[5,18],[36,19],[16,35],[8,9],[8,19],[18,15],[2,14],[25,19],[26,21],[10,17],[23,7],[26,12],[7,26],[5,25],[5,1],[8,13],[17,29],[35,12],[36,19],[22,3],[3,36],[8,4],[13,36],[6,12],[3,15],[7,8],[31,4],[1,33],[12,23],[18,14],[36,3],[0,1],[15,22],[14,11],[7,14],[19,15],[23,15],[5,25],[15,13],[5,6],[5,22],[3,1],[27,30],[1,0],[9,27],[6,13],[31,4],[29,18],[31,19],[1,27],[3,29],[3,10],[22,25],[36,33],[30,33],[23,14],[5,1],[26,10],[29,36],[12,22],[27,36],[36,0],[3,5],[29,2],[10,33],[0,15],[25,2],[18,15],[6,8],[1,15],[12,16],[7,33],[1,21],[16,7],[3,19],[12,22],[30,36],[3,10],[14,10],[35,31],[30,11],[7,10],[0,25],[33,0],[7,26],[1,33],[9,1],[18,31],[33,12],[22,9],[4,29],[3,31],[18,29],[24,17],[20,34],[3,5],[15,16],[18,19],[29,30],[1,3],[14,31],[30,14],[19,29],[33,10],[11,7],[12,18],[34,20],[11,18],[19,7],[11,35],[6,4],[2,7],[9,31],[25,2],[14,7],[21,20],[33,2],[5,3],[35,33],[4,8],[27,12],[13,2],[25,2],[25,31],[7,36],[2,17],[10,4],[33,17],[4,18],[29,18],[12,27],[10,4],[35,16],[35,29],[11,13],[5,14],[36,14],[26,13],[16,1],[29,18],[10,30],[14,30],[3,31],[9,17],[1,15],[15,18],[4,34],[4,16],[23,36],[12,22]],"aw":10},
{"n":293,"shape":"donut4","K":8,"band":"hard","intro":null,"deep":1,"seed":598523,"mix":16,"dw":0,"thaw":3,"frost":1,"mystery":0,"chains":2,"swaps":[[2,5],[1,32],[8,29],[36,11],[4,23],[21,23],[17,32],[15,22],[2,23],[14,22],[20,22],[9,29],[17,4],[27,28],[3,30]],"aw":11},
{"n":294,"shape":"pumpkin3","K":8,"band":"easy","intro":null,"deep":1,"seed":599051,"mix":3,"dw":8,"thaw":2,"frost":1,"mystery":0,"chains":1,"aw":11},
{"n":295,"shape":"lemon3","K":9,"band":"mid","intro":null,"deep":1,"seed":607497,"mix":10,"dw":4,"thaw":2,"frost":1,"mystery":2,"chains":0,"swaps":[[45,37],[2,14],[28,25],[16,0],[12,18],[18,22]],"aw":11},
{"n":296,"shape":"mitten3","K":8,"band":"hard","intro":null,"deep":1,"seed":609468,"mix":3,"dw":4,"thaw":4,"frost":1,"mystery":2,"chains":1,"swaps":[[11,8],[8,19],[18,22],[0,7],[20,17],[28,25],[8,16],[8,28],[2,4],[18,25],[10,33],[8,11],[1,14],[22,20],[8,5],[21,34],[5,36],[33,14],[19,2],[33,5],[1,3],[34,23],[11,8],[4,21],[2,3]],"aw":11},
{"n":297,"shape":"fish3","K":8,"band":"easy","intro":null,"deep":1,"seed":602596,"mix":6,"dw":4,"thaw":3,"frost":1,"mystery":0,"chains":0,"aw":11},
{"n":298,"shape":"strawberry3","K":7,"band":"mid","intro":null,"deep":1,"seed":605640,"mix":6,"dw":0,"thaw":3,"frost":1,"mystery":3,"chains":1,"swaps":[[2,10],[28,14],[5,9],[8,10],[1,28],[20,29],[25,26],[21,30],[2,8],[26,13],[30,4],[16,23],[22,10],[21,17],[8,25],[19,9],[28,19],[3,9],[16,10],[39,16],[30,15],[28,24],[25,29],[21,39],[24,10],[3,8],[24,25],[27,29],[17,20],[10,19],[25,15],[31,19],[39,12],[14,13],[23,21],[24,23],[30,17],[27,22],[27,3],[2,6],[24,16],[9,30],[7,16],[39,16],[6,21],[20,13],[4,27],[39,23],[21,6],[23,5],[13,4],[21,6],[25,6],[3,2],[29,22],[24,39],[4,15],[28,14],[19,4],[13,20],[0,20],[8,4],[29,22],[21,17],[2,0],[2,31],[10,18],[25,0],[3,19],[28,9],[18,9],[2,31],[25,17],[28,39],[12,18],[19,2],[30,13],[27,14],[25,14],[23,13],[19,16],[13,39],[10,24],[29,16],[39,9],[2,22],[3,11],[3,16],[21,26],[16,15],[26,11],[23,10],[28,17],[17,22],[27,31],[20,26],[13,22],[8,20],[12,29],[30,4],[27,13],[19,18],[39,11],[12,22],[11,18],[19,8],[10,5],[24,4],[5,4],[22,17],[20,19],[12,3],[39,26],[9,23],[28,21],[30,10],[14,26],[20,9],[26,14],[27,13]],"aw":11},
{"n":299,"shape":"mug3","K":8,"band":"hard","intro":null,"deep":1,"seed":611792,"mix":10,"dw":4,"thaw":2,"frost":1,"mystery":3,"chains":0,"swaps":[[1,15],[1,28],[3,24],[19,2],[12,16],[25,1],[19,30],[9,26],[20,1],[10,28],[0,17],[16,11],[0,4],[3,13],[15,12],[16,13],[0,13],[8,3],[13,6],[13,17],[20,27],[18,20],[14,13],[18,8],[2,9],[17,31],[30,3],[0,21],[30,23],[21,2],[23,2],[7,18],[20,22],[30,2],[18,23],[29,8],[28,16],[20,1],[14,10],[6,4],[6,31],[7,31],[30,14],[23,30],[9,23],[11,25],[37,28],[3,24],[2,24],[21,8],[29,12],[6,31],[1,14],[22,9],[12,20],[10,21],[21,1],[3,37],[9,19],[18,40],[29,20],[14,27]],"aw":11},
{"n":300,"shape":"pear3","K":9,"band":"easy","intro":null,"deep":1,"seed":603810,"mix":16,"dw":0,"thaw":2,"frost":1,"mystery":2,"chains":1,"aw":11}
];
// Категории уровней линейки (cube-levels/tune3.mjs) — запрет повторов без цепочки, avoidFor.
const LEVEL_CATS = [
["Birds","Vehicles","Desserts"],
["Drinks","Shapes","School","Clothes"],
["Body","Sports","Farm","Weather","Colors","Kitchen","Fast food"],
["Vegetables","Numbers","Fruits","Wild animals","Nuts","Hats","Space"],
["Birds","Desserts","Vehicles","Cleaning","Games","Landscapes","Asian food"],
["Shapes","Drinks","School","Clothes","Ocean","Emotions","Months"],
["Kitchen","Colors","Farm","Body","Sports","Weather","Fast food"],
["Fruits","Numbers","Wild animals","Vegetables","Nuts","Breads","Makeup"],
["Vehicles","Desserts","Birds","Cooking","Beach","Wild West","Measures","Rooms","Sizes"],
["School","Clothes","Drinks","Shapes","Landscapes","Months","Halloween","Tools"],
["Camping","Ocean","Insects","Wedding","Movie genres","Body","Dog breeds"],
["Shoes","Games","Time units","Fabrics","Jewelry","Dances","Capitals","Meat","Mail"],
["Rooms","Cooking","Sports","Castle","Emotions","Trees","Hairstyles","Wild West"],
["Gym","Family","Vegetables","Jobs","Tastes","Asian food","Textures","Beach","Sleep"],
["Playground","School","Fruits","Supermarket","Wild animals","Patterns","Breads","Fishing"],
["Animal sounds","Fast food","Languages","Herbs","Landscapes","Kitchen","Nuts","Shoes","Hats"],
["Clothes","Meat","Furniture","Tools","Sizes","Body","Birds"],
["Gadgets","Flowers","Sewing","Rooms","Dog breeds","Months","Space"],
["Time units","Internet","Money","Makeup","Dances","Movie genres","Pirates"],
["Sleep","Hairstyles","Circus","Video games","Metals","Asian food","Beach","Sauces","Languages"],
["Family","Breads","Mail","Car parts","Animal sounds","Games","Furniture","Measures","Insects"],
["Nuts","Cooking","Dog breeds","Numbers","Gym","Sewing","Tastes"],
["Road","Internet","Weather","Sizes","Hats","Fruits","Music","Playground"],
["School","Money","Shapes","Asian food","Makeup","Textures","Ocean","Gadgets"],
["Mail","Farm","Sports","Furniture","Pirates","Tools","Supermarket","Metals"],
["Colors","Drinks","City","Body","Cooking","Landscapes","Emotions","Dog breeds","Breads"],
["Theme park","Birds","Castle","Hairstyles","Garden","Patterns","Internet"],
["Asian food","Shapes","Kitchen","Games","Insects","Movie genres","Sewing","Animal sounds","Sizes"],
["Trees","Shoes","Fast food","Months","Countries","Cleaning","Vegetables","Measures"],
["Weather","Mail","Cooking","Makeup","Metals","Emotions","Music","Gym","Books"],
["Herbs","Nuts","Baby","Space","Tools","Patterns","Textures","Money"],
["Capitals","Farm","Body","Sewing","Beach","Tastes","Jewelry","Video games","Car parts"],
["Fast food","Colors","Dances","Animal sounds","Measures","Camping","Furniture"],
["Clothes","Gym","Kitchen","Sleep","Sauces","Vegetables","Ocean","Movie genres"],
["Baby","Numbers","Jobs","Rooms","Languages","Landscapes","Fishing","Tools","Castle"],
["Emotions","Trees","Dog breeds","Family","Fabrics","Road","Metals","Playground"],
["Books","Supermarket","Wild West","Body","Meat","Drinks","Countries","Insects"],
["Tastes","Breads","Beach","Hats","Video games","Patterns","Animal sounds","Mail","Textures"],
["Castle","Jobs","Fruits","Shoes","Internet","Herbs","Jewelry","Kitchen"],
["Pirates","Languages","Road","Garden","Circus","Landscapes","Playground","Baby"],
["Electricity","Makeup","Asian food","Rooms","Trees","Meat","Dog breeds","Money"],
["Sewing","Cleaning","City","Colors","Cooking","Desserts","Space","Vegetables"],
["Numbers","Ocean","Construction","Sleep","Video games","Clothes","Mail","Herbs"],
["Punctuation","Gadgets","Supermarket","Shapes","Wild West","Pasta","Theme park","Time units","Insects"],
["Months","Wedding","Hats","Landscapes","Furniture","Pirates","Jobs","Movie genres"],
["Shoes","Trees","Birds","Zodiac","Sports","Sauces","Jewelry","Kitchen","Asian food"],
["Tools","Sleep","Mail","Numbers","Theater","Herbs","Video games"],
["Space","Measures","Spa","City","Dinosaurs","Wild animals","Patterns","Internet"],
["Landscapes","Insects","Tastes","Wedding","Books","Textures","Vehicles"],
["Pirates","Rivers","Furniture","Capitals","Hairstyles","Metals","Clothes","Cooking","Detective"],
["Animal sounds","Flowers","Halloween","Fabrics","Countries","Beach","Camping","Music"],
["Weather","Cleaning","Rooms","Colors","Superpowers","Cheese","Desserts","Vegetables","Fishing"],
["Supermarket","Breads","Pasta","Garden","Time units","Castle","Punctuation","Drinks","Sizes"],
["Electricity","Makeup","Money","Meat","School","Playground","Baby","Games","Dog breeds"],
["Ocean","Asian food","Tools","Sleep","Sports","Mail","Birds","Herbs"],
["Pirates","Cooking","Vehicles","Tastes","Jewelry","Hairstyles","Video games","Rivers","Books"],
["Road","Body","Science","Months","Greek letters","Nuts","Circus","Gadgets"],
["Jobs","Gym","Sewing","Greek gods","Car parts","Family","Fruits"],
["Emotions","Hats","Trees","Numbers","Farm","Languages","Zodiac","Dances"],
["Wild animals","Construction","Internet","Wild West","Shapes","Measures","Spa","Sauces","Dinosaurs"],
["Patterns","Drinks","Space","Garden","Sizes","City","Wedding","Movie genres"],
["Punctuation","Landscapes","Kitchen","Pirates","Theater","Theme park","Video games","Clothes","Time units"],
["Countries","Beach","Animal sounds","Camping","Flowers","Music","Vehicles","Halloween","Asian food"],
["Rivers","Capitals","Tools","Insects","Tastes","Fast food","Birds","Textures","Weather"],
["Fishing","Books","Hairstyles","Furniture","Detective","Fabrics","Shoes","Superpowers"],
["Games","Electricity","School","Makeup","Baby","Meat","Dog breeds"],
["Money","Castle","Desserts","Playground","Vegetables","Cleaning","Jewelry","Cooking"],
["Sports","Pasta","Breads","Mail","Sleep","Supermarket","Herbs","Metals","Ocean"],
["Colors","Rooms","Cheese","Gadgets","Circus","Science","Greek letters"],
["Sewing","Jobs","Road","Gym","Fruits","Months","Nuts","Greek gods","Family"],
["Hats","Emotions","Body","Dances","Numbers","Car parts","Languages","Farm","Zodiac"],
["Sauces","Measures","Shapes","Trees","Internet","Dinosaurs","Wild West","Construction"],
["Garden","Wedding","Space","Patterns","Movie genres","Sizes","Drinks","Spa","City"],
["Theme park","Time units","Video games","Wild animals","Punctuation","Clothes","Landscapes","Kitchen"],
["Beach","Music","Camping","Flowers","Vehicles","Halloween","Countries","Animal sounds"],
["Tools","Textures","Asian food","Insects","Theater","Weather","Tastes","Capitals","Pirates"],
["Rivers","Fishing","Fabrics","Shoes","Superpowers","Detective","Fast food","Hairstyles","Birds"],
["Makeup","Baby","School","Dog breeds","Meat","Electricity","Games"],
["Money","Jewelry","Cooking","Castle","Cleaning","Vegetables","Playground"],
["Mail","Breads","Furniture","Books","Metals","Herbs","Supermarket","Sports"],
["Science","Circus","Ocean","Rooms","Pasta","Desserts","Gadgets"],
["Nuts","Greek gods","Cheese","Fruits","Road","Sleep","Jobs","Months","Sewing"],
["Emotions","Body","Dances","Zodiac","Greek letters","Family","Hats","Colors","Car parts"],
["Shapes","Measures","Languages","Dinosaurs","Wild West","Trees","Construction","Sauces","Internet"],
["Garden","Drinks","Gym","Numbers","City","Movie genres","Sizes","Patterns"],
["Landscapes","Wild animals","Wedding","Video games","Punctuation","Theme park","Kitchen","Spa"],
["Flowers","Clothes","Farm","Music","Beach","Camping","Countries","Space","Halloween"],
["Tools","Insects","Weather","Asian food","Tastes","Vehicles","Theater","Pirates","Textures"],
["Fishing","Rivers","Fast food","Birds","Superpowers","Time units","Fabrics","Shoes"],
["Meat","Capitals","Animal sounds","School","Makeup","Games","Electricity","Baby"],
["Cooking","Detective","Jewelry","Vegetables","Hairstyles","Cleaning","Playground"],
["Breads","Dog breeds","Books","Metals","Castle","Furniture","Sports","Mail","Supermarket"],
["Science","Circus","Rooms","Gadgets","Desserts","Ocean","Pasta","Herbs"],
["Sleep","Fruits","Cheese","Months","Nuts","Greek gods","Money","Sewing"],
["Colors","Car parts","Zodiac","Jobs","Dances","Hats","Emotions","Greek letters"],
["Wild West","Internet","Body","Sauces","Shapes","Family","Measures","Languages","Construction"],
["Dinosaurs","Gym","Road","Drinks","Movie genres","Sizes","Numbers","Garden"],
["City","Landscapes","Wild animals","Kitchen","Punctuation","Video games","Wedding","Patterns","Theme park"],
["Beach","Camping","Halloween","Trees","Spa","Space","Clothes","Countries","Music"],
["Insects","Weather","Textures","Tools","Tastes","Farm","Theater","Asian food","Pirates"],
["Fabrics","Rivers","Time units","Vehicles","Superpowers","Birds","Shoes","Fast food","Flowers"],
["School","Makeup","Animal sounds","Baby","Electricity","Meat","Games","Fishing","Capitals"],
["Mail","Cleaning","Breads","Vegetables","Cooking","Playground","Dog breeds","Books","Jewelry"],
["Gadgets","Detective","Castle","Hairstyles","Science","Rooms","Herbs","Pasta"],
["Money","Sewing","Desserts","Sleep","Circus","Greek gods","Cheese","Sports","Furniture"],
["Ocean","Metals","Greek letters","Hats","Car parts","Dances","Months","Supermarket","Jobs"],
["Languages","Colors","Family","Measures","Construction","Internet","Zodiac","Wild West"],
["Fruits","Numbers","Movie genres","Gym","Garden","Sizes","Road","Nuts","Shapes"],
["Sauces","Dinosaurs","Wild animals","Drinks","Patterns","Video games","Theme park","Body"],
["Clothes","Kitchen","Beach","Punctuation","Trees","Countries","Camping","Spa","Space"],
["Weather","Wedding","Textures","City","Halloween","Tools","Theater","Asian food"],
["Tastes","Pirates","Vehicles","Rivers","Time units","Flowers","Shoes"],
["Insects","Electricity","Superpowers","Games","Fast food","Music","Farm","Baby","Capitals"],
["Landscapes","School","Fishing","Birds","Emotions","Meat","Fabrics"],
["Mail","Animal sounds","Makeup","Breads","Vegetables","Cleaning","Playground","Books"],
["Hairstyles","Dog breeds","Detective","Castle","Rooms","Science","Pasta","Gadgets"],
["Cheese","Desserts","Sleep","Furniture","Greek gods","Sewing","Money"],
["Herbs","Jobs","Supermarket","Jewelry","Dances","Car parts","Greek letters"],
["Family","Languages","Colors","Measures","Sports","Zodiac","Circus","Construction"],
["Metals","Cooking","Sizes","Hats","Nuts","Road","Shapes"],
["Ocean","Garden","Fruits","Internet","Gym","Numbers","Wild West","Months","Movie genres"],
["Clothes","Kitchen","Drinks","Camping","Dinosaurs","Countries","Beach","Spa","Punctuation"],
["Body","Wild animals","Space","Patterns","Video games","Theme park","Sauces"],
["Textures","City","Theater","Wedding","Tools","Weather","Halloween","Trees","Asian food"],
["Capitals","Farm","Pirates","Music","Time units","Games","Insects","Superpowers"],
["Shoes","Electricity","Flowers","Tastes","Fast food","Baby","Vehicles"],
["Animal sounds","Rivers","School","Mail","Playground","Makeup","Breads","Meat"],
["Detective","Landscapes","Castle","Cleaning","Birds","Emotions","Dog breeds","Gadgets","Fishing"],
["Hairstyles","Fabrics","Books","Rooms","Vegetables","Pasta","Science"],
["Supermarket","Sleep","Jobs","Cheese","Sewing","Dances","Herbs","Greek gods","Desserts"],
["Jewelry","Languages","Measures","Construction","Sports","Greek letters","Zodiac","Family","Furniture"],
["Cooking","Shapes","Money","Circus","Road","Sizes","Colors","Hats"],
["Car parts","Wild West","Garden","Movie genres","Numbers","Ocean","Gym"],
["Months","Metals","Internet","Nuts","Camping","Kitchen","Dinosaurs","Countries"],
["Punctuation","Patterns","Sauces","Wild animals","Theme park","Drinks","Spa","Space"],
["Theater","Fruits","Asian food","Tools","Body","Weather","Video games","Clothes"],
["Music","Superpowers","Trees","Beach","Capitals","Textures","Time units","Pirates"],
["Insects","Farm","Electricity","City","Flowers","Fast food","Games","Baby","Wedding"],
["School","Rivers","Tastes","Meat","Makeup","Breads","Playground","Shoes"],
["Halloween","Gadgets","Landscapes","Vehicles","Mail","Animal sounds","Detective"],
["Vegetables","Fabrics","Pasta","Hairstyles","Emotions","Birds","Rooms"],
["Dog breeds","Cleaning","Castle","Sewing","Fishing","Cheese","Greek gods","Science","Dances"],
["Jobs","Family","Sleep","Jewelry","Herbs","Supermarket","Furniture","Books","Sports"],
["Languages","Hats","Greek letters","Colors","Circus","Road","Zodiac","Desserts","Sizes"],
["Ocean","Movie genres","Shapes","Cooking","Construction","Numbers","Money","Garden","Gym"],
["Nuts","Months","Metals","Kitchen","Internet","Camping","Countries","Dinosaurs","Car parts"],
["Wild West","Punctuation","Patterns","Sauces","Spa","Space","Drinks","Wild animals"],
["Weather","Asian food","Clothes","Video games","Theater","Theme park","Fruits","Tools","Body"],
["Beach","Trees","Wedding","Electricity","Insects","City","Textures","Fast food","Baby"],
["Farm","Capitals","Measures","Music","Games","Pirates","Flowers"],
["Time units","Shoes","Superpowers","Tastes","Makeup","Rivers","Playground","Meat"],
["Vehicles","Mail","School","Landscapes","Animal sounds","Halloween","Breads","Gadgets","Detective"],
["Rooms","Fishing","Sewing","Cleaning","Science","Dog breeds","Greek gods","Dances"],
["Jobs","Furniture","Pasta","Herbs","Family","Supermarket","Emotions","Sports","Jewelry"],
["Hairstyles","Castle","Cheese","Vegetables","Birds","Colors","Sizes","Sleep"],
["Zodiac","Desserts","Fabrics","Greek letters","Circus","Books","Hats"],
["Garden","Numbers","Ocean","Construction","Cooking","Gym","Shapes","Languages"],
["Camping","Nuts","Metals","Dinosaurs","Internet","Months","Movie genres","Kitchen","Road"],
["Patterns","Punctuation","Spa","Wild West","Money","Space","Wild animals","Drinks","Sauces"],
["Clothes","Tools","Body","Fruits","Theater","Theme park","Countries","Video games","Weather"],
["City","Fast food","Beach","Insects","Textures","Baby","Wedding","Electricity","Trees"],
["Asian food","Farm","Flowers","Measures","Games","Music","Capitals","Car parts","Pirates"],
["Playground","Meat","Time units","Tastes","Rivers","Makeup","Shoes","Superpowers"],
["School","Detective","Landscapes","Gadgets","Halloween","Breads","Mail","Vehicles","Animal sounds"],
["Dog breeds","Sewing","Greek gods","Dances","Rooms","Science","Cleaning","Fishing"],
["Family","Sports","Jobs","Herbs","Pasta","Supermarket","Furniture","Emotions"],
["Sizes","Castle","Hairstyles","Colors","Sleep","Birds","Cheese","Vegetables"],
["Construction","Ocean","Languages","Cooking","Books","Greek letters","Circus","Fabrics"],
["Garden","Nuts","Zodiac","Shapes","Numbers","Road","Hats","Gym","Dinosaurs"],
["Desserts","Jewelry","Space","Money","Movie genres","Wild animals","Kitchen"],
["Internet","Spa","Wild West","Months","Drinks","Camping","Sauces","Patterns"],
["Weather","Clothes","Countries","Metals","Punctuation","Body","Video games","Tools"],
["Baby","Fruits","Wedding","City","Insects","Beach","Textures","Electricity","Theme park"],
["Measures","Flowers","Farm","Car parts","Music","Asian food","Games"],
["Playground","Shoes","Theater","Trees","Pirates","Fast food","Time units","Superpowers","Makeup"],
["Vehicles","Animal sounds","Gadgets","Mail","Detective","School","Halloween","Meat"],
["Greek gods","Dog breeds","Fishing","Tastes","Rivers","Science","Breads"],
["Cleaning","Dances","Emotions","Sports","Supermarket","Capitals","Jobs","Family"],
["Sewing","Colors","Birds","Sizes","Cheese","Rooms","Vegetables","Hairstyles","Landscapes"],
["Greek letters","Sleep","Languages","Pasta","Herbs","Castle","Construction"],
["Nuts","Numbers","Dinosaurs","Shapes","Furniture","Books","Road","Gym"],
["Hats","Fabrics","Ocean","Cooking","Space","Garden","Money","Desserts"],
["Patterns","Drinks","Movie genres","Kitchen","Zodiac","Wild West","Internet","Camping"],
["Body","Circus","Tools","Metals","Punctuation","Months","Sauces","Video games"],
["Insects","Fruits","Electricity","Baby","Countries","City","Wedding","Beach","Spa"],
["Games","Clothes","Flowers","Farm","Textures","Weather","Music","Asian food","Measures"],
["Theme park","Time units","Makeup","Fast food","Trees","Superpowers","Theater","Shoes","Wild animals"],
["Mail","Animal sounds","School","Gadgets","Jewelry","Playground","Car parts","Halloween"],
["Detective","Tastes","Breads","Greek gods","Meat","Vehicles","Pirates","Dog breeds","Rivers"],
["Jobs","Capitals","Family","Science","Dances","Sports","Emotions"],
["Rooms","Landscapes","Vegetables","Cleaning","Sizes","Colors","Cheese","Supermarket","Sewing"],
["Birds","Construction","Castle","Greek letters","Herbs","Languages","Sleep","Fishing"],
["Shapes","Hairstyles","Furniture","Numbers","Books","Pasta","Dinosaurs","Gym"],
["Nuts","Road","Garden","Hats","Fabrics","Space","Ocean","Cooking","Money"],
["Zodiac","Sauces","Metals","Body","Punctuation","Drinks","Movie genres","Patterns","Kitchen"],
["Beach","Video games","Countries","Electricity","Desserts","Spa","Circus","City"],
["Wild West","Months","Wedding","Camping","Tools","Baby","Fruits","Internet","Insects"],
["Farm","Clothes","Flowers","Games","Measures","Asian food","Weather","Textures","Music"],
["Wild animals","Makeup","Trees","Theater","Theme park","Fast food","Time units"],
["Playground","Animal sounds","Gadgets","Halloween","Shoes","Jewelry","School"],
["Breads","Superpowers","Mail","Detective","Tastes","Pirates","Greek gods","Rivers","Meat"],
["Dog breeds","Jobs","Capitals","Dances","Vehicles","Family","Emotions","Science"],
["Landscapes","Supermarket","Rooms","Cleaning","Cheese","Car parts","Vegetables","Sports","Colors"],
["Castle","Sewing","Herbs","Birds","Sleep","Greek letters","Languages","Sizes","Construction"],
["Dinosaurs","Gym","Fishing","Hairstyles","Pasta","Shapes","Furniture"],
["Fabrics","Cooking","Money","Numbers","Garden","Hats","Books","Space"],
["Body","Movie genres","Patterns","Ocean","Kitchen","Road","Zodiac","Drinks"],
["Spa","Punctuation","Circus","Desserts","City","Video games","Beach","Countries"],
["Metals","Electricity","Months","Internet","Sauces","Wedding","Insects","Nuts","Baby"],
["Asian food","Music","Wild West","Fruits","Tools","Weather","Textures","Games"],
["Farm","Time units","Makeup","Theater","Theme park","Fast food","Camping","Trees"],
["Flowers","Meat","Tastes","Mail","Breads","Clothes","Pirates","Greek gods"],
["School","Superpowers","Animal sounds","Jewelry","Rivers","Playground","Gadgets","Detective","Shoes"],
["Wild animals","Vehicles","Jobs","Family","Emotions","Capitals","Measures","Science","Dances"],
["Rooms","Colors","Supermarket","Sports","Landscapes","Cleaning","Cheese","Car parts","Dog breeds"],
["Herbs","Sewing","Sizes","Castle","Construction","Greek letters","Languages"],
["Gym","Fishing","Shapes","Pasta","Furniture","Hairstyles","Vegetables"],
["Fabrics","Dinosaurs","Cooking","Money","Hats","Numbers","Garden","Space","Books"],
["Movie genres","Patterns","Kitchen","Body","Road","Drinks","Ocean","Birds","Zodiac"],
["Beach","Months","Internet","Wedding","Spa","Halloween","Electricity","Baby","Countries"],
["City","Desserts","Video games","Punctuation","Insects","Sauces","Circus","Metals"],
["Weather","Games","Asian food","Tools","Wild West","Sleep","Music","Fruits"],
["Trees","Textures","Theme park","Makeup","Camping","Theater","Fast food","Time units","Farm"],
["Breads","Clothes","Mail","Flowers","Nuts","Pirates","Greek gods","Meat","Tastes"],
["Superpowers","Animal sounds","Gadgets","Detective","Rivers","School","Jewelry","Shoes"],
["Vehicles","Jobs","Playground","Emotions","Measures","Science","Capitals","Wild animals"],
["Rooms","Dog breeds","Cheese","Cleaning","Car parts","Landscapes","Family","Dances"],
["Castle","Construction","Languages","Herbs","Sizes","Sports","Supermarket","Sewing"],
["Shapes","Hairstyles","Furniture","Gym","Pasta","Vegetables","Fishing","Colors"],
["Greek letters","Garden","Numbers","Space","Dinosaurs","Hats","Money"],
["Road","Movie genres","Birds","Ocean","Drinks","Body","Fabrics"],
["Electricity","Baby","Cooking","Wedding","Patterns","Books","Countries","Beach","Months"],
["Kitchen","Circus","Zodiac","Punctuation","Spa","Metals","Video games","Desserts"],
["Weather","Tools","City","Insects","Asian food","Sleep","Music","Sauces"],
["Trees","Theater","Wild West","Textures","Theme park","Time units","Internet","Games"],
["Meat","Fruits","Nuts","Mail","Tastes","Clothes","Camping","Makeup","Halloween"],
["Greek gods","Pirates","Breads","Gadgets","Superpowers","School","Flowers","Shoes"],
["Rivers","Jobs","Playground","Jewelry","Fast food","Capitals","Measures"],
["Dances","Science","Landscapes","Family","Vehicles","Wild animals","Emotions","Cheese"],
["Car parts","Cleaning","Sports","Languages","Sizes","Rooms","Animal sounds","Detective"],
["Shapes","Colors","Dog breeds","Supermarket","Pasta","Construction","Hairstyles","Castle"],
["Money","Gym","Numbers","Farm","Sewing","Fishing","Herbs","Dinosaurs","Space"],
["Body","Vegetables","Road","Drinks","Fabrics","Ocean","Movie genres","Hats"],
["Books","Electricity","Cooking","Furniture","Countries","Garden","Months","Wedding","Birds"],
["Video games","Punctuation","Metals","Baby","Desserts","Greek letters","Beach","Spa","Circus"],
["Sleep","Zodiac","Insects","Tools","City","Music","Patterns"],
["Sauces","Trees","Textures","Kitchen","Weather","Wild West","Theater","Internet","Theme park"],
["Makeup","Time units","Clothes","Meat","Games","Nuts","Mail","Fruits","Asian food"],
["Shoes","Camping","Greek gods","Breads","Superpowers","Flowers","Gadgets","Tastes"],
["Pirates","Jobs","Jewelry","Fast food","Rivers","Playground","Capitals","Measures"],
["Vehicles","Emotions","Family","Landscapes","Sizes","Dances","Animal sounds","Languages"],
["Science","Cheese","Rooms","Sports","Wild animals","Car parts","Detective","Cleaning"],
["School","Supermarket","Colors","Castle","Shapes","Dog breeds","Pasta"],
["Dinosaurs","Construction","Sewing","Fishing","Money","Hairstyles","Halloween","Farm","Herbs"],
["Gym","Road","Space","Hats","Fabrics","Movie genres","Numbers","Ocean"],
["Drinks","Garden","Body","Birds","Cooking","Electricity","Months","Books","Countries"],
["Circus","Punctuation","Vegetables","Furniture","Wedding","Beach","Metals","Video games"],
["Patterns","City","Insects","Sleep","Zodiac","Greek letters","Desserts"],
["Weather","Theater","Wild West","Internet","Textures","Sauces","Baby"],
["Games","Clothes","Makeup","Mail","Music","Fruits","Meat"],
["Theme park","Greek gods","Tools","Time units","Superpowers","Kitchen","Shoes","Trees","Asian food"],
["Fast food","Playground","Spa","Measures","Nuts","Jewelry","Tastes","Pirates","Rivers"],
["Camping","Gadgets","Breads","Animal sounds","Languages","Sizes","Dances","Family","Vehicles"],
["Flowers","Jobs","Rooms","Emotions","Wild animals","Capitals","Car parts"],
["Cleaning","Sports","School","Cheese","Landscapes","Colors","Supermarket"],
["Money","Dog breeds","Shapes","Fishing","Castle","Detective","Hairstyles","Sewing"],
["Science","Numbers","Farm","Herbs","Ocean","Hats","Halloween","Pasta"],
["Dinosaurs","Garden","Books","Road","Space","Body","Construction","Months"],
["Drinks","Fabrics","Countries","Cooking","Electricity","Birds","Movie genres","Gym"],
["Vegetables","Beach","Furniture","Circus","Video games","Wedding","Metals","Punctuation"],
["Sleep","Insects","Desserts","Greek letters","City","Zodiac","Patterns"],
["Meat","Weather","Games","Internet","Sauces","Theater","Baby","Fruits","Makeup"],
["Theme park","Shoes","Mail","Kitchen","Superpowers","Trees","Textures","Time units","Tools"],
["Tastes","Wild West","Pirates","Measures","Rivers","Music","Greek gods","Playground"],
["Jewelry","Vehicles","Nuts","Family","Languages","Dances","Camping","Asian food"],
["Clothes","Emotions","Animal sounds","Rooms","Spa","Car parts","Fast food"],
["Sizes","Wild animals","Cleaning","School","Colors","Cheese","Sports","Landscapes"],
["Castle","Supermarket","Detective","Shapes","Fishing","Gadgets","Sewing","Dog breeds"],
["Capitals","Jobs","Science","Hairstyles","Herbs","Pasta","Hats","Numbers","Ocean"],
["Breads","Halloween","Construction","Months","Books","Dinosaurs","Space"],
["Birds","Fabrics","Body","Movie genres","Road","Money","Cooking","Drinks","Countries"],
["Circus","Garden","Video games","Furniture","Punctuation","Gym","Wedding"],
["Beach","Flowers","Farm","City","Sleep","Electricity","Zodiac","Desserts","Greek letters"],
["Makeup","Patterns","Metals","Baby","Theater","Fruits","Sauces","Internet"],
["Weather","Time units","Superpowers","Theme park","Textures","Vegetables","Kitchen","Games"],
["Tools","Playground","Shoes","Pirates","Trees","Mail","Rivers"],
["Music","Vehicles","Measures","Family","Insects","Camping","Asian food","Wild West"],
["Languages","Meat","Nuts","Dances","Tastes","Jewelry","Greek gods"],
["Cheese","Landscapes","Cleaning","Animal sounds","Rooms","Sports","Sizes","Colors","Car parts"],
["Fast food","Spa","Emotions","Castle","Dog breeds","Fishing","Gadgets","Sewing","Detective"],
["School","Herbs","Supermarket","Numbers","Hairstyles","Shapes","Clothes","Pasta","Capitals"],
["Science","Construction","Jobs","Movie genres","Drinks","Countries","Months","Breads","Road"],
["Books","Fabrics","Birds","Cooking","Hats","Ocean","Space","Body"],
["Video games","Circus","Gym","Furniture","Dinosaurs","Garden","Money","Wedding"],
["Zodiac","Sleep","Farm","Punctuation","Electricity","City","Beach","Desserts","Greek letters"],
["Patterns","Internet","Sauces","Theater","Metals","Wild animals","Baby","Makeup"],
["Fruits","Weather","Time units","Superpowers","Games","Kitchen","Flowers","Theme park"],
["Mail","Playground","Halloween","Trees","Shoes","Rivers","Textures"],
["Tools","Music","Pirates","Insects","Vehicles","Vegetables","Wild West","Measures"],
["Nuts","Family","Dances","Languages","Jewelry","Asian food","Greek gods","Meat","Camping"]
];
// Сундуки уровней линейки (cube-levels/chests.mjs) — ящик с монетами, chestSpot / markChests.
const LEVEL_CHESTS = [0,0,0,0,0,0,0,[3,1,1,0],[3,2,1,1],0,0,0,[3,1,1,0],[2,2,1,0],[3,4,1,0],0,[4,6,1,0],0,0,[3,5,1,0],0,[2,2,1,1],0,[3,4,1,0],0,0,[0,2,1,0],[5,2,1,0],0,0,0,[3,0,2,0],0,[3,3,1,0],[3,1,2,1],0,0,[3,2,2,0],[5,2,1,0],0,0,[4,3,2,1],0,0,0,[3,2,2,0],[4,6,1,0],0,0,[2,6,1,0],[5,3,2,0],0,[3,1,1,1],0,0,[2,3,2,0],0,[2,2,1,0],0,0,[4,3,2,0],0,[3,1,1,0],0,[3,1,1,0],0,0,[2,1,1,1],0,0,0,0,[5,2,1,0],0,0,0,0,0,[3,4,1,1],[3,4,2,0],0,[3,2,1,0],[2,7,1,0],0,0,0,[1,2,2,0],0,[3,3,2,1],0,0,[3,6,2,0],[3,1,1,1],0,[3,1,1,0],0,0,0,[3,0,1,0],[3,4,2,0],[3,1,1,1],0,0,0,0,0,[5,2,1,0],0,0,0,[5,3,2,0],[0,2,1,0],0,[3,6,1,0],0,[3,1,1,1],0,[3,2,1,0],0,0,[3,3,2,0],0,[2,1,1,1],0,0,[3,4,1,0],0,0,[1,3,2,0],0,0,0,[3,5,1,1],[2,1,2,0],0,[5,2,1,0],0,0,[3,4,1,0],[1,6,1,0],0,[3,2,2,0],0,[1,2,2,0],0,[3,3,1,1],0,0,[2,6,1,0],0,0,[3,1,1,1],[2,1,1,0],0,0,[3,2,1,0],0,0,[4,3,2,0],0,0,0,[2,1,2,0],[3,2,1,0],0,0,[3,2,2,1],0,0,[3,4,2,0],[2,0,1,1],0,0,0,0,0,[1,2,2,0],[1,6,1,0],0,0,[1,3,1,1],0,[1,3,2,0],0,0,[3,2,1,0],0,0,0,[3,4,1,0],[3,0,2,0],0,0,[3,1,1,0],0,[5,2,1,0],[3,2,2,1],0,0,0,[2,0,1,0],[3,1,1,1],[2,3,2,0],0,0,0,0,0,0,0,[5,2,1,0],0,0,0,[3,2,1,1],0,0,[4,3,1,0],[4,3,2,0],0,0,0,[2,1,1,0],[2,0,1,0],[3,5,1,0],0,0,[3,1,1,1],0,[3,4,1,0],[2,0,1,0],0,0,[3,4,1,1],0,[2,2,2,0],[1,2,2,0],0,0,0,[4,3,2,0],0,0,0,[3,1,1,0],0,0,[3,6,1,0],0,[3,2,1,1],[3,2,2,0],0,0,[2,3,2,0],[3,5,0,0],0,0,[2,1,1,0],0,[3,4,1,1],0,[3,1,1,0],0,[1,2,2,0],0,[5,2,1,0],0,0,[3,3,2,1],0,0,0,0,0,0,0,[3,2,1,1],0,0,0,[3,2,1,1],0,0,[3,2,2,0],[3,5,2,0],0,0,[4,3,1,0],0,0,[2,0,1,0],[5,2,1,0],0,[3,4,1,1],0,0,[1,2,2,0],[4,6,1,0],[5,2,1,0],0];
// Скрытая тема уровней линейки (cube-levels/hidden.mjs) — категории под «???», markHidden; ключ hidden_theme выключает.
const LEVEL_HIDDEN = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,["Furniture"],0,0,["City"],0,0,0,["Fishing"],0,0,["Mail"],0,0,0,["Trees"],0,0,["Clothes"],0,0,0,["School"],0,0,["Cheese"],0,0,0,["Space","City"],0,0,["Capitals"],0,0,0,["Books","Sports"],0,0,["Body"],0,0,0,["Countries","Halloween"],0,0,["Makeup"],0,0,0,["Months","Money"],0,0,["Drinks"],0,0,0,["Flowers"],0,0,["Rooms"],0,0,0,["Numbers","Gym"],0,0,["City"],0,0,0,["Cleaning","Books"],0,0,["Dances"],0,0,0,["Dinosaurs"],0,0,["Pirates"],0,0,0,["Rooms"],0,0,["Money"],0,0,0,["Tools","Clothes"],0,0,0,["Vehicles"],0,0,0,["Hats","Zodiac"],0,0,["Space"],0,0,0,["Meat"],0,0,["Jewelry"],0,0,0,["Internet"],0,0,["Insects"],0,0,0,["Dances","Fishing"],0,0,["Fabrics"],0,0,0,["Clothes","Body"],0,0,["Trees"],0,0,0,["Landscapes"],0,0,["Garden"],0,0,0,["Flowers","Measures"],0,0,["Vehicles"],0,0,0,["Hairstyles","Gym"],0,0,["Circus"],0,0,0,["Halloween"],0,0,["Sports"],0,0,0,["Kitchen","Drinks"],0,0,["Wild West"],0,0,0,["Vehicles","Dances"],0,0,["Hairstyles"],0,0,0,["Circus"],0,0,["Flowers"],0,0,0,["Herbs","Sports"],0,0,["Drinks"],0,0,0,["Wild West","Time units"],0,0,["Jobs"],0,0,0,["Numbers"],0,0,["Beach"],0,0,0,["Camping","Flowers"],0,0,["Car parts"],0,0,0,["Garden","Books"],0,0,["Baby"],0,0,0,["Dances"],0,0,["Fishing"],0,0,0,["Beach","Circus"],0,0,["Tools"],0,0,0,["Wild animals","Landscapes"],0,0,["Halloween"],0,0,0,["Baby"],0,0,["Wild West"],0,0,0,["Numbers","Capitals"],0,0,["Furniture"],0,0,0,["Shoes"],0,0];
/* КОНЕЦ УРОВНЕЙ */

/* СОДЕРЖИМОЕ */
// Тексты и имена этой игры для общей оболочки (cube-levels/shell.*): всё, чем оболочки двух игр различаются.
const GAME = {
  name: 'word-cube',                 // ключ сейва (NAME + '.v2') и журнал
  hook: 'WORD_CUBE',                 // дебаг-хук window[GAME.hook]
  api: 'WordCube',                   // window[GAME.api].pause() / resume() — пауза для обёртки Proto-vibe (есть и в сборке для стора)
  title: 'Word Cube',
  noun: 'word', nouns: 'words',      // как зовутся элементы в подсказках, справке и карточках
  logo: ['W', 'O', 'R', 'D'],        // первая строка логотипа в меню (вторая — CUBE, общая)
  tagline: 'Sort words by meaning — in 3D',
  pics: false,                       // элементы — слова: на экране победы под категорией — слова (у Picto — картинки)
  sample: ['APPLE', 'BANANA'],       // элементы на карточках «Новое» (лёд, цепь): плитки со словами, как на кубиках
};

const CONTENT_CFG = {
  PIC_RATE: 0.4,         // доля слов, показанных картинкой (если у слова есть эмодзи)
  // Трудные и нишевые категории: в уровни раньше LATE_FROM не ставятся (проверка по spec.n, как HARD_EARLY в Picto Cube).
  LATE: ['Rivers', 'Greek letters', 'Zodiac', 'Punctuation', 'Construction', 'Electricity', 'Dinosaurs', 'Pasta', 'Cheese',
    'Science', 'Detective', 'Theater', 'Spa', 'Greek gods', 'Superpowers'],
  LATE_FROM: 41,
  // Лёгкая лексика (T3.12): на уровнях 1–EARLY_TO (spec.n <= EARLY_TO) — только эти бытовые категории (конкретные
  // существительные, которые узнаёт и не носитель языка); узкие (Sewing, Fabrics, Hairstyles) и прилагательные
  // (Emotions, Textures) — с 11-го. 18 категорий хватает при K ≤ 3 онбординга, CONFLICTS и avoid трёх предыдущих уровней.
  EARLY: ['Fruits', 'Wild animals', 'Farm', 'Colors', 'Clothes', 'Vehicles', 'Kitchen', 'Body', 'Drinks', 'Desserts',
    'Weather', 'Sports', 'School', 'Birds', 'Vegetables', 'Fast food', 'Shapes', 'Numbers'],
  EARLY_TO: 10,
  EARLY_FROM: { Numbers: 4 },   // а эти лёгкие — не раньше уровня N: в Numbers есть Million, Thousand — длинно для первых уровней
  // Пары категорий, которые не ставятся в один уровень: слово одной честно подходит к другой (Hard hat — Hats, Ladder — Tools…).
  // Так слово подходит ровно к одной категории уровня; пересечения между категориями закрыты этими парами.
  CONFLICTS: [
    ['Construction','Tools'], ['Construction','Metals'], ['Garden','Flowers'], ['Garden','Trees'], ['Garden','Tools'],
    ['Garden','Rooms'], ['Wedding','Jewelry'], ['Wedding','Clothes'], ['Wedding','Emotions'], ['Jobs','Wild West'],
    ['Jobs','Circus'], ['Circus','Halloween'], ['Sleep','Camping'], ['Sleep','Rooms'], ['Sleep','Gadgets'],
    ['Theater','Circus'], ['Theater','Movie genres'], ['Theater','Music'], ['Movie genres','Halloween'],
    ['Movie genres','Books'], ['Fabrics','Textures'], ['Fabrics','Patterns'], ['Fabrics','Clothes'],
    ['Sewing','Clothes'], ['Sewing','Fabrics'], ['Patterns','Flowers'], ['Time units','Measures'],
    ['Video games','Games'], ['Playground','Theme park'], ['Gadgets','Electricity'], ['Gadgets','Internet'],
    ['Internet','Punctuation'], ['Mail','Greek letters'], ['Supermarket','Money'], ['Breads','Desserts'],
    ['Breads','Fast food'], ['Fast food','Meat'], ['Cooking','Meat'], ['Cooking','Kitchen'], ['Cooking','Jobs'],
    ['Nuts','Trees'], ['Furniture','School'], ['School','Books'], ['Science','School'], ['Landscapes','Beach'],
    ['Pirates','Ocean'], ['Greek gods','Space'], ['Zodiac','Space'], ['Dinosaurs','Birds'], ['Animal sounds','Birds'],
    ['Animal sounds','Farm'], ['Spa','Makeup'], ['Beach','Cleaning'], ['Wild West','Detective'], ['Herbs','Colors'],
    ['Metals','Colors'], ['Metals','Money'], ['Halloween','Insects'], ['Halloween','Vegetables'],
    ['Halloween','Wild animals'], ['School','Jobs'], ['Fast food','Desserts'], ['Fast food','Drinks'], ['Hats','Castle'],
    ['Camping','Desserts'], ['Trees','Body'], ['Hats','Construction'], ['Sewing','Tools'], ['Sewing','Measures'],
    ['Sleep','Shoes'], ['Sleep','Baby'], ['Baby','Furniture'], ['Baby','Family'], ['Fishing','Pirates'],
    ['Fishing','Ocean'], ['Fishing','Insects'], ['Gym','Playground'], ['Gym','Sports'], ['Theme park','Halloween'],
    ['Theme park','Desserts'], ['Theme park','Fabrics'], ['Circus','Wild animals'], ['Circus','Theme park'],
    ['Tastes','Desserts'], ['Tastes','Herbs'], ['Tastes','Sauces'], ['Mail','City'], ['Mail','Internet'],
    ['Greek letters','Rivers'], ['Greek letters','Greek gods'], ['Languages','Countries'], ['Herbs','Vegetables'],
    ['Herbs','Garden'], ['Herbs','Flowers'], ['Asian food','Pasta'], ['Asian food','Fast food'], ['Sauces','Fast food'],
    ['Sauces','Pasta'], ['Cleaning','Halloween'], ['Cleaning','Kitchen'], ['Wild West','Farm'],
    ['Wild West','Landscapes'], ['Wild West','Hats'], ['Wedding','Family'], ['City','Road'], ['Landscapes','Rivers'],
    ['Road','Vehicles'], ['Car parts','Vehicles'], ['Car parts','Road'], ['Furniture','Kitchen'], ['Furniture','Rooms'],
    ['Movie genres','Video games'], ['Dances','Music'], ['Animal sounds','Wild animals'], ['Dog breeds','Animal sounds'],
    ['Dog breeds','Wild animals'], ['Dog breeds','Farm'], ['Numbers','Measures'], ['Numbers','Time units'],
    ['Months','Time units'], ['Hairstyles','Makeup'], ['Video games','Internet'], ['Video games','Gadgets'],
    ['Detective','Jobs'], ['Supermarket','Fast food'], ['Meat','Farm'], ['Cheese','Pasta'], ['Nuts','Desserts'],
    ['Breads','Asian food'], ['Construction','City'], ['Electricity','Kitchen'], ['Science','Metals'],
    ['Superpowers','Space'], ['Superpowers','Halloween'], ['Makeup','Body'], ['Hairstyles','Body'], ['Spa','Sleep'],
    ['Money','Jobs'], ['Zodiac','Months'], ['Zodiac','Wild animals'], ['Pirates','Castle'], ['Pirates','Halloween'],
    ['Pirates','Camping'], ['Landscapes','Space'], ['Weather','Landscapes'], ['Garden','Farm'], ['Garden','Cleaning'],
    ['Fabrics','Farm'], ['Jewelry','Metals'], ['Jewelry','Makeup'],
    ['Fishing','Sports'], ['Fishing','Beach'], ['Sewing','Pirates'], ['Internet','Emotions'], ['Circus','Jewelry'],
    ['Circus','Camping'], ['Spa','Shoes'], ['Halloween','Cooking'], ['Sauces','Colors'], ['Sauces','Herbs'],
    ['Patterns','Clothes'], ['Patterns','Shapes'], ['Dinosaurs','Science'], ['Pirates','Gym'], ['Space','Jobs'],
    ['Hats','Jewelry'], ['Jewelry','Ocean'], ['Jewelry','Shapes'], ['Ocean','Colors'], ['Gym','Shoes'],
    ['Jobs','Farm'], ['Drinks','Baby'], ['Games','Sports'], ['City','Supermarket'], ['Playground','Beach'],
    ['Playground','Dances'], ['Spa','Cooking'], ['Wild West','Flowers'], ['Wild West','Metals'], ['Detective','Games'],
    ['Beach','Ocean'], ['Farm','Birds'], ['Farm','Vehicles'], ['Halloween','Desserts'], ['Halloween','Body'],
    ['Gadgets','Music'], ['Space','Shapes'], ['Beach','Tools'], ['Pirates','Construction'], ['Greek letters','Landscapes'],
    ['Castle','Games'], ['Sports','Insects'], ['Sports','City'], ['Fruits','Colors'], ['Gadgets','Wild animals'],
    ['Space','Vehicles'], ['Supermarket','Wedding'], ['Books','Internet'], ['Rooms','Kitchen'], ['School','Camping'],
    ['Clothes','Hats'], ['Clothes','Shoes'], ['Desserts','Wedding'], ['Beach','Shoes'], ['Fabrics','Sleep'],
    ['Metals','Cleaning'], ['Tastes','Emotions'], ['Birds','Halloween'], ['Shapes','Music'], ['Fruits','Trees'],
    ['Fruits','Drinks'], ['Fruits','Desserts'], ['Vegetables','Garden'], ['Vegetables','Farm'], ['Flowers','Colors'],
    ['Flowers','Trees'], ['Ocean','Wild animals'], ['Birds','Wild animals'], ['Insects','Wild animals'], ['Insects','Garden'],
    ['Space','Science'], ['Sports','Video games'], ['Vehicles','Theme park'], ['Vehicles','City'], ['Rooms','City'],
    ['Kitchen','Gadgets'], ['School','Punctuation'], ['School','Measures'], ['Colors','Jewelry'], ['Colors','Nuts'],
    ['Desserts','Drinks'], ['Beach','Weather'], ['Camping','Landscapes'], ['Camping','Electricity'], ['Tools','Cleaning'],
    ['Tools','Car parts'], ['Jobs','City'], ['Body','Spa'], ['Body','Gym'], ['Emotions','Sleep'],
    ['Emotions','Halloween'], ['Farm','Wild animals'], ['Drinks','Asian food'], ['Castle','Halloween'], ['Clothes','Jewelry'],
    ['Trees','Landscapes'], ['Countries','Capitals'], ['Capitals','Greek gods'], ['Breads','Kitchen'], ['Breads','Hairstyles'],
    ['Breads','Wedding'], ['Patterns','Emotions'], ['Pirates','Birds'], ['Pirates','Space'], ['Rooms','Construction'],
    ['Baby','Supermarket'], ['Weather','Space'], ['Music','Video games'],
    ['Patterns','Games'],
  ],
};

// Переносы длинных подписей (U1 п.1, U15): однословная подпись от 9 букв делится на две строки по ≤ 9 букв — на грани,
// в билетике и в лотке (splitLabel в ЛОГИКЕ UI). Ключ — слово заглавными, в значении один дефис. Подписи с пробелом или
// дефисом (Merry-go-round) делятся сами. Проверяет test.mjs: таблица покрывает весь словарь и без лишних ключей.
const HYPHENS = {
  VEGETABLES: 'VEGE-TABLES', LANDSCAPES: 'LAND-SCAPES', SUPERMARKET: 'SUPER-MARKET', PLAYGROUND: 'PLAY-GROUND',
  HAIRSTYLES: 'HAIR-STYLES', SUPERPOWERS: 'SUPER-POWERS', CONSTRUCTION: 'CON-STRUCTION', ELECTRICITY: 'ELEC-TRICITY',
  PUNCTUATION: 'PUNCTU-ATION', SANDCASTLE: 'SAND-CASTLE', MARSHMALLOW: 'MARSH-MALLOW', FLASHLIGHT: 'FLASH-LIGHT',
  SCREWDRIVER: 'SCREW-DRIVER', FIREFIGHTER: 'FIRE-FIGHTER', HEADPHONES: 'HEAD-PHONES', PORTUGUESE: 'PORTU-GUESE',
  MISSISSIPPI: 'MISSIS-SIPPI', TRICERATOPS: 'TRICERA-TOPS', STEGOSAURUS: 'STEGO-SAURUS', BRONTOSAURUS: 'BRONTO-SAURUS',
  PTERODACTYL: 'PTERO-DACTYL', VELOCIRAPTOR: 'VELOCI-RAPTOR', DIPLODOCUS: 'DIPLO-DOCUS', FETTUCCINE: 'FETTUC-CINE',
  TORTELLINI: 'TORTEL-LINI', MOZZARELLA: 'MOZZA-RELLA', MAYONNAISE: 'MAYON-NAISE', CAMOUFLAGE: 'CAMOU-FLAGE',
  GREENHOUSE: 'GREEN-HOUSE', MILLENNIUM: 'MILLEN-NIUM', CENTIMETER: 'CENTI-METER', BRIDESMAID: 'BRIDES-MAID',
  ENGAGEMENT: 'ENGAGE-MENT', RINGMASTER: 'RING-MASTER', INTERMISSION: 'INTER-MISSION', DOCUMENTARY: 'DOCU-MENTARY',
  BREAKDANCE: 'BREAK-DANCE', KETTLEBELL: 'KETTLE-BELL', WINDSHIELD: 'WIND-SHIELD', INTERSECTION: 'INTER-SECTION',
  SKYSCRAPER: 'SKY-SCRAPER', MICROSCOPE: 'MICRO-SCOPE', EXPERIMENT: 'EXPERI-MENT', HYPOTHESIS: 'HYPO-THESIS',
  LEADERBOARD: 'LEADER-BOARD', CHECKPOINT: 'CHECK-POINT', AROMATHERAPY: 'AROMA-THERAPY', SAGITTARIUS: 'SAGIT-TARIUS',
  INVISIBILITY: 'INVISI-BILITY', SHAPESHIFTING: 'SHAPE-SHIFTING', TUMBLEWEED: 'TUMBLE-WEED', FINGERPRINT: 'FINGER-PRINT',
  PINCUSHION: 'PIN-CUSHION', APOSTROPHE: 'APOS-TROPHE',
  // 9 букв: в лотке и билетике на 360 px одной строкой не влезают даже минимальным кеглем; на грани две строки крупнее
  HALLOWEEN: 'HALLO-WEEN', COUNTRIES: 'COUN-TRIES', LANGUAGES: 'LANGU-AGES', DINOSAURS: 'DINO-SAURS',
  FURNITURE: 'FURNI-TURE', DETECTIVE: 'DETEC-TIVE', ASTRONAUT: 'ASTRO-NAUT', SAXOPHONE: 'SAXO-PHONE',
  STREETCAR: 'STREET-CAR', JELLYFISH: 'JELLY-FISH', SUNFLOWER: 'SUN-FLOWER', BUTTERFLY: 'BUTTER-FLY',
  SUNSCREEN: 'SUN-SCREEN', DALMATIAN: 'DALMA-TIAN', CHIHUAHUA: 'CHIHUA-HUA', SPAGHETTI: 'SPA-GHETTI',
  CAMEMBERT: 'CAMEM-BERT', SOURDOUGH: 'SOUR-DOUGH', PISTACHIO: 'PISTA-CHIO', MACADAMIA: 'MACA-DAMIA',
  WATERFALL: 'WATER-FALL', CHECKERED: 'CHECK-ERED', SPRINKLER: 'SPRIN-KLER', COMFORTER: 'COM-FORTER',
  DETERGENT: 'DETER-GENT', SEPTEMBER: 'SEPTEM-BER', KILOMETER: 'KILO-METER', HONEYMOON: 'HONEY-MOON',
  TIGHTROPE: 'TIGHT-ROPE', SPOTLIGHT: 'SPOT-LIGHT', REHEARSAL: 'REHEAR-SAL', BACKSTAGE: 'BACK-STAGE',
  ADVENTURE: 'ADVEN-TURE', TREADMILL: 'TREAD-MILL', HEADLIGHT: 'HEAD-LIGHT', CROSSWALK: 'CROSS-WALK',
  ALLOWANCE: 'ALLOW-ANCE', HARDCOVER: 'HARD-COVER', PAPERBACK: 'PAPER-BACK', EYESHADOW: 'EYE-SHADOW',
  CAPRICORN: 'CAPRI-CORN', APHRODITE: 'APHRO-DITE', TELEPATHY: 'TELE-PATHY', SHIPWRECK: 'SHIP-WRECK',
  HANDCUFFS: 'HAND-CUFFS', BLUEPRINT: 'BLUE-PRINT', GENERATOR: 'GENER-ATOR', SEMICOLON: 'SEMI-COLON',
  // 8 букв: необязательно (в лотке на 360 px одной строкой вылезают на 1–7 px; на грани две строки крупнее в 1,4 раза)
  VEHICLES: 'VEHI-CLES', DESSERTS: 'DES-SERTS', EMOTIONS: 'EMO-TIONS', CAPITALS: 'CAPI-TALS', PATTERNS: 'PAT-TERNS',
  CLEANING: 'CLEAN-ING', MEASURES: 'MEA-SURES', INTERNET: 'INTER-NET', TEXTURES: 'TEX-TURES', BATHROOM: 'BATH-ROOM',
  BASEMENT: 'BASE-MENT', SEAHORSE: 'SEA-HORSE', HIBISCUS: 'HIBIS-CUS', SNEAKERS: 'SNEAK-ERS', SLIPPERS: 'SLIP-PERS',
  SOMBRERO: 'SOM-BRERO', BACKPACK: 'BACK-PACK', NOTEBOOK: 'NOTE-BOOK', HOMEWORK: 'HOME-WORK', TRIANGLE: 'TRI-ANGLE',
  FLAMINGO: 'FLA-MINGO', SEASHELL: 'SEA-SHELL', CAMPFIRE: 'CAMP-FIRE', BROCCOLI: 'BROC-COLI', CUCUMBER: 'CUCUM-BER',
  LEMONADE: 'LEMON-ADE', SMOOTHIE: 'SMOO-THIE', KEYBOARD: 'KEY-BOARD', NECKLACE: 'NECK-LACE', BRACELET: 'BRACE-LET',
  EARRINGS: 'EAR-RINGS', CAULDRON: 'CAUL-DRON', LABRADOR: 'LABRA-DOR', MACARONI: 'MACA-RONI', RIGATONI: 'RIGA-TONI',
  PARMESAN: 'PARME-SAN', BAGUETTE: 'BA-GUETTE', HAZELNUT: 'HAZEL-NUT', MEATBALL: 'MEAT-BALL', ROSEMARY: 'ROSE-MARY',
  CILANTRO: 'CILAN-TRO', DUMPLING: 'DUMP-LING', ALUMINUM: 'ALUMI-NUM', TITANIUM: 'TITA-NIUM', MOUNTAIN: 'MOUN-TAIN',
  CORDUROY: 'CORDU-ROY', WARDROBE: 'WARD-ROBE', ARMCHAIR: 'ARM-CHAIR', ENVELOPE: 'ENVE-LOPE', POSTCARD: 'POST-CARD',
  FEBRUARY: 'FEBRU-ARY', NOVEMBER: 'NOVEM-BER', DECEMBER: 'DECEM-BER', KILOGRAM: 'KILO-GRAM', THOUSAND: 'THOU-SAND',
  PACIFIER: 'PACI-FIER', STROLLER: 'STROL-LER', JUGGLING: 'JUG-GLING', AUDIENCE: 'AUDI-ENCE', THRILLER: 'THRIL-LER',
  FLAMENCO: 'FLA-MENCO', DUMBBELL: 'DUMB-BELL', SEATBELT: 'SEAT-BELT', OVERPASS: 'OVER-PASS', CHECKOUT: 'CHECK-OUT',
  BOOKMARK: 'BOOK-MARK', CAROUSEL: 'CAROU-SEL', FUNHOUSE: 'FUN-HOUSE', MOLECULE: 'MOLE-CULE', PASSWORD: 'PASS-WORD',
  DOWNLOAD: 'DOWN-LOAD', HOMEPAGE: 'HOME-PAGE', PONYTAIL: 'PONY-TAIL', PIGTAILS: 'PIG-TAILS', LIPSTICK: 'LIP-STICK',
  EYELINER: 'EYE-LINER', AQUARIUS: 'AQUA-RIUS', POSEIDON: 'POSEI-DON', TELEPORT: 'TELE-PORT', TREASURE: 'TREA-SURE',
  SPYGLASS: 'SPY-GLASS', EVIDENCE: 'EVI-DENCE', CONCRETE: 'CON-CRETE', ENORMOUS: 'ENOR-MOUS', GIGANTIC: 'GIGAN-TIC',
  ASTERISK: 'ASTER-ISK', BRACKETS: 'BRACK-ETS',
};

// Словарь категорий: по 8–10 слов (в уровень идёт до CFG.MAX_ITEMS случайных), эмодзи — если картинка однозначна (Unicode ≤ 13,
// без ZWJ-склеек и флагов). Слова уникальны на весь словарь и не совпадают с названием категории (проверяет test.mjs);
// слово честно подходит ровно к одной категории уровня; пересечения между категориями закрыты парами CONTENT_CFG.CONFLICTS.
const CATEGORIES = [
  { name: 'Fruits',     items: [['Apple','🍎'],['Banana','🍌'],['Cherry','🍒'],['Grapes','🍇'],['Lemon','🍋'],['Peach','🍑'],['Kiwi','🥝'],['Pear','🍐']] },
  { name: 'Wild animals', items: [['Lion','🦁'],['Tiger','🐯'],['Zebra','🦓'],['Giraffe','🦒'],['Wolf','🐺'],['Bear','🐻'],['Fox','🦊'],['Monkey','🐒']] },
  { name: 'Space',      items: [['Moon','🌙'],['Star','⭐'],['Planet','🪐'],['Comet','☄️'],['Rocket','🚀'],['Galaxy',null],['Astronaut',null],['Orbit',null]] },
  { name: 'Fast food',  items: [['Burger','🍔'],['Pizza','🍕'],['Fries','🍟'],['Hot dog','🌭'],['Taco','🌮'],['Nuggets',null],['Donut','🍩'],['Soda','🥤']] },
  { name: 'Rooms',      items: [['Bedroom',null],['Bathroom',null],['Garage',null],['Attic',null],['Hallway',null],['Basement',null],['Pantry',null],['Office',null]] },
  { name: 'Kitchen',    items: [['Stove',null],['Fridge',null],['Oven',null],['Toaster',null],['Kettle',null],['Spatula',null],['Blender',null],['Frying pan','🍳']] },
  { name: 'Weather',    items: [['Rain','🌧️'],['Snow','❄️'],['Fog',null],['Thunder',null],['Sunny','☀️'],['Wind','💨'],['Hail',null],['Rainbow','🌈']] },
  { name: 'Music',      items: [['Guitar','🎸'],['Piano','🎹'],['Drum','🥁'],['Violin','🎻'],['Trumpet','🎺'],['Flute',null],['Harp',null],['Saxophone','🎷']] },
  { name: 'Sports',     items: [['Soccer','⚽'],['Tennis','🎾'],['Golf','⛳'],['Boxing','🥊'],['Hockey','🏒'],['Rugby','🏉'],['Bowling','🎳'],['Skiing','⛷️']] },
  { name: 'Vehicles',   items: [['Car','🚗'],['Bus','🚌'],['Train','🚆'],['Bicycle','🚲'],['Streetcar',null],['Truck','🚚'],['Taxi','🚕'],['Scooter','🛴']] },
  { name: 'Ocean',      items: [['Shark','🦈'],['Whale','🐋'],['Octopus','🐙'],['Crab','🦀'],['Coral',null],['Dolphin','🐬'],['Jellyfish',null],['Seahorse',null]] },
  { name: 'Flowers',    items: [['Rose','🌹'],['Tulip','🌷'],['Daisy','🌼'],['Lily',null],['Lotus',null],['Sunflower','🌻'],['Orchid',null],['Hibiscus','🌺']] },
  { name: 'Shoes',      items: [['Boots','👢'],['Sneakers','👟'],['Sandals','👡'],['Heels','👠'],['Flip-flops','🩴'],['Loafers',null],['Clogs',null],['Slippers',null]] },
  { name: 'Hats',       items: [['Beanie',null],['Cap','🧢'],['Fedora',null],['Top hat','🎩'],['Crown','👑'],['Helmet','⛑️'],['Beret',null],['Sombrero',null]] },
  { name: 'School',     items: [['Pencil','✏️'],['Ruler','📏'],['Eraser',null],['Backpack','🎒'],['Notebook','📓'],['Chalk',null],['Homework',null],['Teacher',null]] },
  { name: 'Colors',     items: [['Red',null],['Blue',null],['Green',null],['Yellow',null],['Purple',null],['Pink',null],['Brown',null],['Gray',null]] },
  { name: 'Shapes',     items: [['Circle',null],['Square',null],['Triangle',null],['Oval',null],['Cube',null],['Sphere',null],['Cone',null],['Hexagon',null]] },
  { name: 'Insects',    items: [['Ant','🐜'],['Bee','🐝'],['Ladybug','🐞'],['Butterfly','🦋'],['Beetle','🪲'],['Cricket','🦗'],['Moth',null],['Wasp',null]] },
  { name: 'Birds',      items: [['Eagle','🦅'],['Owl','🦉'],['Parrot','🦜'],['Penguin','🐧'],['Flamingo','🦩'],['Swan','🦢'],['Robin',null],['Peacock','🦚']] },
  { name: 'Desserts',   items: [['Cake','🍰'],['Cookie','🍪'],['Pie','🥧'],['Pudding','🍮'],['Ice cream','🍦'],['Cupcake','🧁'],['Candy','🍬'],['Muffin',null]] },
  { name: 'Beach',      items: [['Sand',null],['Waves','🌊'],['Towel',null],['Sunscreen',null],['Seashell','🐚'],['Bucket','🪣'],['Beach umbrella','⛱️'],['Sandcastle',null]] },
  { name: 'Camping',    items: [['Tent','⛺'],['Campfire','🔥'],['Lantern',null],['Compass','🧭'],['Sleeping bag',null],['Marshmallow',null],['Map','🗺️'],['Flashlight','🔦']] },
  { name: 'Tools',      items: [['Hammer','🔨'],['Wrench','🔧'],['Saw','🪚'],['Screwdriver','🪛'],['Drill',null],['Pliers',null],['Axe','🪓'],['Shovel',null]] },
  { name: 'Jobs',       items: [['Doctor',null],['Chef',null],['Pilot',null],['Farmer',null],['Judge',null],['Firefighter',null],['Nurse',null],['Plumber',null]] },
  { name: 'Body',       items: [['Hand','✋'],['Nose','👃'],['Ear','👂'],['Elbow',null],['Knee',null],['Eye','👁️'],['Tooth','🦷'],['Brain','🧠']] },
  { name: 'Emotions',   items: [['Happy','😄'],['Angry','😠'],['Sad','😢'],['Scared','😱'],['In love','😍'],['Bored',null],['Proud',null],['Calm',null]] },
  { name: 'Farm',       items: [['Cow','🐄'],['Pig','🐖'],['Sheep','🐑'],['Goat','🐐'],['Horse','🐎'],['Chicken','🐔'],['Tractor','🚜'],['Barn',null]] },
  { name: 'Vegetables', items: [['Carrot','🥕'],['Potato','🥔'],['Onion','🧅'],['Garlic','🧄'],['Broccoli','🥦'],['Corn','🌽'],['Pepper','🫑'],['Cucumber','🥒']] },
  { name: 'Drinks',     items: [['Coffee','☕'],['Tea','🍵'],['Juice','🧃'],['Milk','🥛'],['Lemonade',null],['Cocoa',null],['Smoothie',null],['Water',null]] },
  { name: 'Gadgets',    items: [['Phone','📱'],['Laptop','💻'],['Mouse',null],['Keyboard','⌨️'],['Camera','📷'],['Printer','🖨️'],['Tablet',null],['Headphones','🎧']] },
  { name: 'Castle',     items: [['Knight',null],['Throne',null],['Moat',null],['Tower',null],['Dragon','🐉'],['King','🤴'],['Queen','👸'],['Sword','🗡️']] },
  { name: 'Games',      items: [['Chess','♟️'],['Sudoku',null],['Dice','🎲'],['Cards','🃏'],['Domino',null],['Puzzle','🧩'],['Bingo',null],['Darts','🎯']] },
  { name: 'Clothes',    items: [['Shirt','👕'],['Jeans','👖'],['Dress','👗'],['Scarf','🧣'],['Gloves','🧤'],['Socks','🧦'],['Coat','🧥'],['Skirt',null]] },
  { name: 'Jewelry',    items: [['Ring','💍'],['Necklace',null],['Bracelet',null],['Earrings',null],['Pearl',null],['Diamond','💎'],['Brooch',null],['Locket',null]] },
  { name: 'Trees',      items: [['Oak',null],['Pine','🌲'],['Palm','🌴'],['Maple','🍁'],['Birch',null],['Willow',null],['Cedar',null],['Bamboo','🎋']] },
  { name: 'Halloween',  items: [['Ghost','👻'],['Pumpkin','🎃'],['Witch','🧙'],['Bat','🦇'],['Skull','💀'],['Cauldron',null],['Zombie','🧟'],['Candle',null]] },
  // ── Task 8: словарь до 100+ категорий. Слова уникальны на весь словарь; слово подходит ровно одной категории уровня; пересечения тем между категориями закрыты парами CONFLICTS.
  { name: 'Countries',  items: [['France',null],['Japan',null],['Brazil',null],['Canada',null],['Egypt',null],['Mexico',null],['India',null],['Kenya',null],['Norway',null],['Italy',null]] },
  { name: 'Capitals',   items: [['Paris',null],['London',null],['Rome',null],['Madrid',null],['Berlin',null],['Tokyo',null],['Cairo',null],['Athens',null],['Lisbon',null],['Vienna',null]] },
  { name: 'Languages',  items: [['English',null],['Spanish',null],['German',null],['Arabic',null],['Hindi',null],['Portuguese',null],['Korean',null],['Russian',null],['Dutch',null]] },
  { name: 'Rivers',     items: [['Nile',null],['Thames',null],['Danube',null],['Mississippi',null],['Seine',null],['Rhine',null],['Rio Grande',null],['Ganges',null]] },
  { name: 'Dog breeds', items: [['Poodle','🐩'],['Beagle',null],['Bulldog',null],['Labrador',null],['Husky',null],['Pug',null],['Dalmatian',null],['Chihuahua',null],['Collie',null],['Terrier',null]] },
  { name: 'Dinosaurs',  items: [['T. rex','🦖'],['Triceratops',null],['Stegosaurus',null],['Brontosaurus','🦕'],['Pterodactyl',null],['Velociraptor',null],['Diplodocus',null],['Fossil',null]] },
  { name: 'Animal sounds', items: [['Meow',null],['Moo',null],['Oink',null],['Roar',null],['Hiss',null],['Quack',null],['Neigh',null],['Howl',null],['Chirp',null],['Woof',null]] },
  { name: 'Pasta',      items: [['Spaghetti','🍝'],['Penne',null],['Lasagna',null],['Ravioli',null],['Macaroni',null],['Fettuccine',null],['Tortellini',null],['Rigatoni',null]] },
  { name: 'Cheese',     items: [['Cheddar',null],['Brie',null],['Mozzarella',null],['Parmesan',null],['Feta',null],['Gouda',null],['Camembert',null],['Ricotta',null]] },
  { name: 'Breads',     items: [['Baguette','🥖'],['Bagel','🥯'],['Pretzel','🥨'],['Rye bread',null],['Pita',null],['Bun',null],['Loaf',null],['Sourdough',null],['Dinner roll',null]] },
  { name: 'Nuts',       items: [['Peanut','🥜'],['Almond',null],['Walnut',null],['Cashew',null],['Pistachio',null],['Hazelnut',null],['Pecan',null],['Pine nut',null],['Macadamia',null]] },
  { name: 'Sauces',     items: [['Ketchup',null],['Mayonnaise',null],['Pesto',null],['Gravy',null],['Hot sauce',null],['Mustard',null],['Tartar sauce',null],['BBQ sauce',null]] },
  { name: 'Meat',       items: [['Steak','🥩'],['Ham',null],['Sausage',null],['Bacon','🥓'],['Salami',null],['Meatball',null],['Beef',null],['Pork',null]] },
  { name: 'Herbs',      items: [['Basil',null],['Mint',null],['Parsley',null],['Dill',null],['Rosemary',null],['Thyme',null],['Oregano',null],['Sage',null],['Cilantro',null],['Chives',null]] },
  { name: 'Cooking',    items: [['Bake',null],['Boil',null],['Fry',null],['Grate',null],['Steam',null],['Chop',null],['Stir',null],['Simmer',null],['Slice',null]] },
  { name: 'Asian food', items: [['Sushi','🍣'],['Dumpling','🥟'],['Ramen','🍜'],['Spring roll',null],['Dim sum',null],['Pad thai',null],['Kimchi',null],['Tempura',null]] },
  { name: 'Metals',     items: [['Iron',null],['Steel',null],['Tin',null],['Zinc',null],['Aluminum',null],['Titanium',null],['Bronze',null],['Copper',null]] },
  { name: 'Landscapes', items: [['Mountain','⛰️'],['Valley',null],['Canyon',null],['Island','🏝️'],['Volcano','🌋'],['Cave',null],['Glacier',null],['Cliff',null],['Waterfall',null]] },
  { name: 'Fabrics',    items: [['Cotton',null],['Silk',null],['Wool','🧶'],['Leather',null],['Linen',null],['Velvet',null],['Satin',null],['Lace',null],['Corduroy',null],['Nylon',null]] },
  { name: 'Patterns',   items: [['Stripes',null],['Tie-dye',null],['Plaid',null],['Checkered',null],['Zigzag',null],['Hearts',null],['Camouflage',null],['Leopard print',null]] },
  { name: 'Garden',     items: [['Lawn',null],['Greenhouse',null],['Compost',null],['Hedge',null],['Sprinkler',null],['Hose',null],['Watering can',null],['Shed',null],['Patio',null]] },
  { name: 'Furniture',  items: [['Sofa','🛋️'],['Chair','🪑'],['Table',null],['Wardrobe',null],['Shelf',null],['Desk',null],['Stool',null],['Armchair',null],['Dresser',null]] },
  { name: 'Sleep',      items: [['Pillow',null],['Blanket',null],['Comforter',null],['Snore',null],['Dream',null],['Nap',null],['Yawn',null],['Bedtime',null]] },
  { name: 'Cleaning',   items: [['Broom','🧹'],['Mop',null],['Vacuum',null],['Duster',null],['Dustpan',null],['Detergent',null],['Bleach',null],['Rag',null]] },
  { name: 'Mail',       items: [['Envelope','✉️'],['Stamp',null],['Postcard',null],['Package','📦'],['Mailbox','📫'],['Zip code',null],['Post office',null],['Airmail',null]] },
  { name: 'Months',     items: [['January',null],['February',null],['April',null],['June',null],['July',null],['August',null],['September',null],['October',null],['November',null],['December',null]] },
  { name: 'Time units', items: [['Minute',null],['Hour',null],['Day',null],['Week',null],['Year',null],['Decade',null],['Century',null],['Millennium',null]] },
  { name: 'Measures',   items: [['Inch',null],['Mile',null],['Meter',null],['Centimeter',null],['Kilometer',null],['Gram',null],['Kilogram',null],['Ounce',null],['Ton',null],['Liter',null]] },
  { name: 'Numbers',    items: [['Seven',null],['Eleven',null],['Twenty',null],['Hundred',null],['Thousand',null],['Million',null],['Dozen',null],['Zero',null],['Ninety',null],['Fifty',null]] },
  { name: 'Wedding',    items: [['Bride','👰'],['Groom',null],['Veil',null],['Vows',null],['Honeymoon',null],['Best man',null],['Bridesmaid',null],['Engagement',null]] },
  { name: 'Family',     items: [['Mother',null],['Father',null],['Sister',null],['Brother',null],['Uncle',null],['Aunt',null],['Cousin',null],['Grandma','👵'],['Grandpa','👴'],['Nephew',null]] },
  { name: 'Baby',       items: [['Diaper',null],['Pacifier',null],['Stroller',null],['Bib',null],['Rattle',null],['Baby bottle','🍼'],['Crib',null],['Potty',null]] },
  { name: 'Circus',     items: [['Big top','🎪'],['Trapeze',null],['Tightrope',null],['Lion tamer',null],['Stilts',null],['Juggling','🤹'],['Ring of fire',null],['Ringmaster',null]] },
  { name: 'Theater',    items: [['Stage',null],['Script',null],['Audience',null],['Spotlight',null],['Rehearsal',null],['Encore',null],['Backstage',null],['Intermission',null]] },
  { name: 'Movie genres', items: [['Comedy',null],['Thriller',null],['Action',null],['Cartoon',null],['Documentary',null],['Sci-fi',null],['Fantasy',null],['Adventure',null]] },
  { name: 'Dances',     items: [['Waltz',null],['Tango',null],['Samba',null],['Flamenco',null],['Rumba',null],['Foxtrot',null],['Breakdance',null],['Cha-cha',null]] },
  { name: 'Gym',        items: [['Dumbbell',null],['Treadmill',null],['Barbell',null],['Kettlebell',null],['Yoga mat',null],['Push-up',null],['Squat',null],['Sit-up',null]] },
  { name: 'Car parts',  items: [['Engine',null],['Brake',null],['Bumper',null],['Headlight',null],['Windshield',null],['Seatbelt',null],['Tire',null],['Steering wheel',null],['Exhaust',null]] },
  { name: 'Road',       items: [['Traffic light','🚦'],['Crosswalk',null],['Highway',null],['Overpass',null],['Speed bump',null],['Intersection',null],['Detour',null],['Lane',null],['Traffic jam',null],['Speed limit',null]] },
  { name: 'Supermarket', items: [['Cart','🛒'],['Aisle',null],['Checkout',null],['Deli counter',null],['Barcode',null],['Basket',null],['Conveyor belt',null],['Shopping list',null],['Frozen food',null]] },
  { name: 'Money',      items: [['Coin','🪙'],['Dollar bill','💵'],['Wallet',null],['Credit card','💳'],['Piggy bank',null],['Savings',null],['Budget',null],['Loan',null],['Allowance',null]] },
  { name: 'Books',      items: [['Novel',null],['Chapter',null],['Page',null],['Cover',null],['Bookmark',null],['Poem',null],['Diary',null],['Hardcover',null],['Paperback',null]] },
  { name: 'City',       items: [['Stadium','🏟️'],['Zoo',null],['Mall',null],['Fire station',null],['Town hall',null],['Museum',null],['Factory',null],['Skyscraper',null]] },
  { name: 'Playground', items: [['Swing',null],['Slide',null],['Seesaw',null],['Sandbox',null],['Monkey bars',null],['Zip line',null],['Merry-go-round',null],['Jungle gym',null]] },
  { name: 'Theme park', items: [['Roller coaster','🎢'],['Ferris wheel','🎡'],['Carousel','🎠'],['Bumper cars',null],['Haunted house',null],['Cotton candy',null],['Funhouse',null],['Thrill ride',null]] },
  { name: 'Science',    items: [['Microscope','🔬'],['Test tube','🧪'],['Beaker',null],['Experiment',null],['Atom',null],['Molecule',null],['Hypothesis',null],['Petri dish',null]] },
  { name: 'Internet',   items: [['Website',null],['Password',null],['Browser',null],['Wi-Fi',null],['Download',null],['Upload',null],['Homepage',null],['Emoji',null],['Blog',null]] },
  { name: 'Video games', items: [['Respawn',null],['Game over',null],['Quest',null],['Leaderboard',null],['Checkpoint',null],['Extra life',null],['Boss fight',null],['High score',null]] },
  { name: 'Fishing',    items: [['Fishing rod','🎣'],['Bait',null],['Reel',null],['Lure',null],['Hook',null],['Fishing line',null],['Fishing net',null],['Pier',null]] },
  { name: 'Hairstyles', items: [['Ponytail',null],['Braid',null],['Mohawk',null],['Pigtails',null],['Mullet',null],['Buzz cut',null],['Bangs',null],['Perm',null]] },
  { name: 'Makeup',     items: [['Lipstick','💄'],['Mascara',null],['Eyeliner',null],['Blush',null],['Nail polish','💅'],['Eyeshadow',null],['Face powder',null],['Lip gloss',null],['Perfume',null]] },
  { name: 'Spa',        items: [['Massage',null],['Sauna',null],['Hot tub',null],['Steam room',null],['Mud mask',null],['Hot stones',null],['Aromatherapy',null],['Foot soak',null]] },
  { name: 'Zodiac',     items: [['Aries',null],['Taurus',null],['Leo',null],['Virgo',null],['Libra',null],['Scorpio',null],['Sagittarius',null],['Capricorn',null],['Aquarius',null],['Pisces',null]] },
  { name: 'Greek gods', items: [['Zeus',null],['Hera',null],['Athena',null],['Apollo',null],['Poseidon',null],['Hades',null],['Aphrodite',null],['Artemis',null]] },
  { name: 'Greek letters', items: [['Alpha',null],['Beta',null],['Gamma',null],['Omega',null],['Sigma',null],['Lambda',null],['Theta',null],['Zeta',null]] },
  { name: 'Superpowers', items: [['Flying',null],['Invisibility',null],['Super speed',null],['Telepathy',null],['Teleport',null],['Super strength',null],['Laser eyes',null],['Shapeshifting',null],['Mind control',null]] },
  { name: 'Pirates',    items: [['Treasure',null],['Eye patch',null],['Peg leg',null],['Cannon',null],['Treasure map',null],['Spyglass',null],['Ahoy',null],['Shipwreck',null]] },
  { name: 'Wild West',  items: [['Cowboy','🤠'],['Saloon',null],['Lasso',null],['Wanted poster',null],['Rodeo',null],['Tumbleweed',null],['Cactus','🌵'],['Gold rush',null],['Outlaw',null]] },
  { name: 'Detective',  items: [['Clue',null],['Suspect',null],['Fingerprint',null],['Alibi',null],['Witness',null],['Evidence',null],['Handcuffs',null],['Motive',null]] },
  { name: 'Construction', items: [['Brick','🧱'],['Cement',null],['Concrete',null],['Hard hat',null],['Blueprint',null],['Ladder',null],['Plaster',null],['Plywood',null]] },
  { name: 'Sizes',      items: [['Tiny',null],['Huge',null],['Small',null],['Large',null],['Enormous',null],['Little',null],['Massive',null],['Mini',null],['Medium',null],['Gigantic',null]] },
  { name: 'Tastes',     items: [['Sour',null],['Salty',null],['Bitter',null],['Savory',null],['Tangy',null],['Bland',null],['Sweet',null],['Spicy',null]] },
  { name: 'Textures',   items: [['Soft',null],['Rough',null],['Smooth',null],['Fluffy',null],['Sticky',null],['Slimy',null],['Bumpy',null],['Fuzzy',null],['Prickly',null]] },
  { name: 'Sewing',     items: [['Needle',null],['Pincushion',null],['Patch',null],['Tape measure',null],['Sewing kit',null],['Safety pin','🧷'],['Sewing machine',null],['Stitch',null]] },
  { name: 'Electricity', items: [['Plug','🔌'],['Extension cord',null],['Power outlet',null],['Cable',null],['Power line',null],['Light bulb','💡'],['Wire',null],['Generator',null]] },
  { name: 'Punctuation', items: [['Comma',null],['Semicolon',null],['Hyphen',null],['Apostrophe',null],['Question mark',null],['Asterisk',null],['Slash',null],['Brackets',null]] },
];

// Содержимое уровня для правил (см. buildLevel в ПРАВИЛАХ): K случайных категорий словаря, кроме avoid,
// до EARLY_TO — только из EARLY (из них EARLY_FROM — не раньше своего уровня), без LATE до LATE_FROM и без пар из CONFLICTS; слова — случайные sizes[k] из её списка.
const CLASH = new Set(CONTENT_CFG.CONFLICTS.flatMap(([a, b]) => [a + '|' + b, b + '|' + a]));
function pickContent(spec, sizes, rnd, avoid){
  const early = spec.n !== undefined && spec.n < CONTENT_CFG.LATE_FROM;
  const easy = spec.n !== undefined && spec.n <= CONTENT_CFG.EARLY_TO;     // первые уровни — только лёгкая лексика
  const notYet = (name) => spec.n !== undefined && spec.n < (CONTENT_CFG.EARLY_FROM[name] || 0);
  const pool = shuffle(CATEGORIES.map((c, i) => i).filter(i => !avoid.includes(CATEGORIES[i].name) && !notYet(CATEGORIES[i].name)
    && !(early && CONTENT_CFG.LATE.includes(CATEGORIES[i].name)) && !(easy && !CONTENT_CFG.EARLY.includes(CATEGORIES[i].name))), rnd);
  // по порядку перемешанного пула: категорию, конфликтующую с уже взятой, пропускаем
  const ids = [], take = (list) => { for (const i of list){
    if (ids.length >= sizes.length) break;
    if (!ids.some(j => CLASH.has(CATEGORIES[i].name + '|' + CATEGORIES[j].name))) ids.push(i);
  } };
  take(pool);
  // линейка v3 (K 6–9 с 3-го): лёгких категорий на первые уровни не хватает (18 штук, avoid трёх соседних) — тогда добор из
  // обычных (не LATE); перемешивание добора — только когда он нужен, поэтому уровни, где лёгких хватает, не меняются
  if (easy && ids.length < sizes.length) take(shuffle(CATEGORIES.map((c, i) => i).filter(i => !avoid.includes(CATEGORIES[i].name)
    && !CONTENT_CFG.EARLY.includes(CATEGORIES[i].name) && !CONTENT_CFG.LATE.includes(CATEGORIES[i].name)), rnd));
  if (ids.length < sizes.length) return null;
  const items = ids.map((i, k) => shuffle(CATEGORIES[i].items.slice(), rnd).slice(0, sizes[k])
    .map(w => ({ label: w[0], emoji: (w[1] && rnd() < CONTENT_CFG.PIC_RATE) ? w[1] : null })));
  return { keys: ids.map(i => CATEGORIES[i].name), names: ids.map(i => CATEGORIES[i].name), sizes, items };
}
/* КОНЕЦ СОДЕРЖИМОГО */
/* КОНЕЦ ЯДРА */
/* ОБОЛОЧКА-JS */
// ---------------------------------------------------------------------------
// Оболочка: экраны, ввод, 3D, анимации, звук, сейв, дебаг-хук. Время абсолютное (§4).
// Общая для Word Cube и Picto Cube: источник — cube-levels/shell.js, вписывает cube-levels/inject.mjs (здесь руками не править).
// Всё, чем игры различаются (имя, хук, логотип, слова в подсказках), — в объекте GAME из блока СОДЕРЖИМОЕ игры.
// ---------------------------------------------------------------------------
const NAME = GAME.name;
// Сборка для стора (cube-levels/build-store.mjs) ставит DEV = false и вырезает блоки между маркерами DEV и КОНЕЦ DEV:
// дебаг-хук, переходы по хешу и ?day= (в ветке line-v3 ещё ?line=). Читы (замечание бота Proto-vibe по версии 10: «меню выбора уровня открыто игроку»,
// «дебаг-консоль или счётчик на экране») из сборки НЕ вырезаны, а спрятаны за флагом хоста pfSdk.cheats: «Unlock all (test)» на
// карте уровней, служебные строки настроек Pictures / Haptics и клавиши. Флаг читается в момент показа (cheatsOn()), не при загрузке.
const DEV = false;
function cheatsOn(){
  try { if (window.pfSdk && pfSdk.cheats) return true; } catch (e) {}
  return DEV;
}
const devMapLink = () => cheatsOn() ? `<button class="link muted unl" data-act="unlock">Unlock all (test): ${G.save.unlockAll ? 'ON' : 'OFF'}</button>` : '';
const devSettingsInfo = () => cheatsOn() ? `
      <p style="margin:12px 0 0;font-size:12px">Pictures: ${{ big: 'native', small: 'scaled', text: 'not supported here — names shown' }[EMOJI.mode]}</p>
      <p style="margin:4px 0 0;font-size:12px">Haptics: ${{ vibrate: 'vibrate', ios: 'iOS tick', none: 'none' }[HAPTIC_MODE]}</p>` : '';
// «Unlock all» действует, только пока читы включены: сохранённый флаг без pfSdk.cheats карту не открывает.
const unlockOn = () => !!G.save.unlockAll && cheatsOn();
// Слабая видеокарта (замечание бота: «на слабых видеокартах игра не выключает тени и эффекты»): теней и постэффектов в игре нет,
// поэтому при pfSdk.gpu.safe выключаются сглаживание (initGL), плотность пикселей ставится 1, пропадают частицы (искры, конфетти,
// осколки) и свечения (emissive граней, мягкие контуры). Флаг читается в момент вызова; сглаживание — только при создании контекста.
function gpuSafe(){ try { return !!(window.pfSdk && pfSdk.gpu && pfSdk.gpu.safe); } catch (e) { return false; } }
const dprNow = () => gpuSafe() ? 1 : Math.min(window.devicePixelRatio || 1, 2);   // плотность пикселей: 1 на слабой видеокарте, иначе до 2
const T0 = performance.now();
function log(kind, name, info){
  console.log('[game] ' + JSON.stringify({ t: +((performance.now() - T0) / 1000).toFixed(3), kind, name, info: info === undefined ? '' : String(info) }));
}
// Удалённый конфиг Launcher (замечание бота Proto-vibe 19.10): в приложении значения читает pfSdk.config.get(ключ, текущее),
// вне приложения (pfSdk нет) остаются текущие. Списки и объекты приходят строкой JSON. Ключи в Launcher заводит бот.
const RC = { skip_levels: [], assist: 0, start_from_menu: false };   // start_from_menu (версия 13) — запуск с меню, как до неё (по умолчанию — сразу уровень)   // skip_levels — номера уровней levels.json (с 1), которые линейка пропускает; assist — assist_after_fails
function readSdkConfig(){
  const sdk = window.pfSdk; if (!sdk || !sdk.config || typeof sdk.config.get !== 'function') return;
  const val = v => { if (typeof v === 'string'){ try { return JSON.parse(v); } catch (e) { return v; } } return v; };
  const num = (v, d) => { const n = Number(val(v)); return isFinite(n) && n >= 0 ? n : d; };
  try {
    const skip = val(pfSdk.config.get("skip_levels", []));
    RC.skip_levels = Array.isArray(skip) ? skip.map(Number).filter(n => Number.isInteger(n) && n >= 1) : [];
    UI_CFG.COINS_WIN = num(pfSdk.config.get("coins_win", 10), UI_CFG.COINS_WIN);
    UI_CFG.COINS_PERFECT = num(pfSdk.config.get("coins_perfect", 10), UI_CFG.COINS_PERFECT);
    UI_CFG.DAILY_COINS = num(pfSdk.config.get("daily_coins", 20), UI_CFG.DAILY_COINS);
    UI_CFG.SHOP_PRICE.hint = num(pfSdk.config.get("hint_price", 40), UI_CFG.SHOP_PRICE.hint);
    UI_CFG.SHOP_PRICE.magnet = num(pfSdk.config.get("magnet_price", 60), UI_CFG.SHOP_PRICE.magnet);
    UI_CFG.SHOP_PACK = num(pfSdk.config.get("shop_pack", 3), UI_CFG.SHOP_PACK);
    CFG.BOOSTERS_START = num(pfSdk.config.get("boosters_start", 3), CFG.BOOSTERS_START);
    CFG.BOOSTER_AD_GIVES = num(pfSdk.config.get("boosters_per_ad", 2), CFG.BOOSTER_AD_GIVES);
    // дальше — по образцу Twist Away: сложность, ревайв, подсказки простоя, открытие фич, награды, правка уровней без сборки
    const int = (v, d, lo, hi) => { const n = Math.round(num(v, d)); return n >= lo && n <= hi ? n : d; };
    CFG.BUF_SLOTS = int(pfSdk.config.get("tray_slots", 4), CFG.BUF_SLOTS, 4, 5);              // лоток: только легче (интерфейс — до 6 гнёзд с рекламным)
    CFG.CAT_OPEN = int(pfSdk.config.get("cat_slots_open", 2), CFG.CAT_OPEN, 2, CFG.CAT_SLOTS); // открытых слотов категорий с начала уровня
    CFG.MAGNET_PULL = int(pfSdk.config.get("magnet_pull", 3), CFG.MAGNET_PULL, 1, 6);
    // версия 11 (PRT-26, 29.11): облегчение по полосе (только легче), помощь после проигрышей подряд, сундук, порядок уровней
    CFG.TRAY_BY_BAND = parseBandMap(pfSdk.config.get("tray_slots_by_band", {}), 4, 5);
    CFG.CAT_OPEN_BY_BAND = parseBandMap(pfSdk.config.get("cat_open_by_band", {}), 2, CFG.CAT_SLOTS);
    RC.assist = int(pfSdk.config.get("assist_after_fails", 0), 0, 0, 100);
    RC.start_from_menu = val(pfSdk.config.get("start_from_menu", false)) === true;   // версия 13: true — старт с меню (по умолчанию сразу уровень)
    CFG.CHEST_COINS = int(pfSdk.config.get("chest_coins", 10), CFG.CHEST_COINS, 0, 10000);
    CFG.CHEST_GOLD_COINS = int(pfSdk.config.get("chest_gold_coins", 25), CFG.CHEST_GOLD_COINS, 0, 10000);
    CFG.CHEST_FROM = int(pfSdk.config.get("chest_from_level", 8), CFG.CHEST_FROM, 1, 100000);
    // версия 12 (PRT-26, 29.11): скрытая тема в линейке — выключатель, первая позиция, слов до имени; кэш уровней собран со старыми
    const hid = parseHiddenCfg(pfSdk.config.get("hidden_theme", true), pfSdk.config.get("hidden_theme_from_level", 45), pfSdk.config.get("hidden_reveal_after", 2));
    CFG.HIDDEN_THEME = hid.on; CFG.HIDDEN_FROM = hid.from; CFG.THEME_REVEAL = hid.reveal; UI_CFG.THEME_TIP = themeTip(hid.reveal); LEVEL_CACHE.clear();
    applyLevelOrder(pfSdk.config.get("level_order", []));
    UI_CFG.FREE_REVIVE = val(pfSdk.config.get("free_revive", true)) !== false;
    UI_CFG.INTER_FROM = int(pfSdk.config.get("inter_start_level", 15), UI_CFG.INTER_FROM, 1, 100000);   // первая межуровневая — после победы на нём
    UI_CFG.INTER_ON_RETRY = val(pfSdk.config.get("inter_on_retry", true)) !== false;
    CFG.IDLE_HINT_MS = num(pfSdk.config.get("idle_hint_ms", 15000), CFG.IDLE_HINT_MS);
    UI_CFG.IDLE_HINT_EARLY_MS = num(pfSdk.config.get("idle_hint_early_ms", 7000), UI_CFG.IDLE_HINT_EARLY_MS);
    UI_CFG.IDLE_EARLY_LEVELS = int(pfSdk.config.get("idle_early_levels", 5), UI_CFG.IDLE_EARLY_LEVELS, 0, 1000);
    UI_CFG.HINT_FROM = int(pfSdk.config.get("hint_unlock_level", 3), UI_CFG.HINT_FROM + 1, 1, 1000) - 1;
    UI_CFG.MAGNET_FROM = int(pfSdk.config.get("magnet_unlock_level", 5), UI_CFG.MAGNET_FROM + 1, 1, 1000) - 1;
    UI_CFG.DAILY_UNLOCK = int(pfSdk.config.get("daily_unlock_level", 20), UI_CFG.DAILY_UNLOCK, 1, 1000);
    UI_CFG.COINS_REPLAY = num(pfSdk.config.get("coins_replay", 2), UI_CFG.COINS_REPLAY);
    const band = val(pfSdk.config.get("coins_band", { mid: 3, hard: 5 }));
    if (band && typeof band === 'object') for (const k of Object.keys(band)) UI_CFG.COINS_BAND[k] = num(band[k], UI_CFG.COINS_BAND[k] || 0);
    CFG.ENDLESS_FROM = int(pfSdk.config.get("loop_from_level", 13), CFG.ENDLESS_FROM + 1, 1, LEVELS.length) - 1;   // после последнего — по кругу с этого уровня
    applyLevelOverrides(val(pfSdk.config.get("level_overrides", {})));
    log('event', 'remote', 'skip=' + RC.skip_levels.join(',') + ' trayBand=' + JSON.stringify(CFG.TRAY_BY_BAND) + ' catBand=' + JSON.stringify(CFG.CAT_OPEN_BY_BAND) + ' assist=' + RC.assist
      + ' menu=' + (RC.start_from_menu ? 'on' : 'off') + ' chest=' + CFG.CHEST_COINS + '/' + CFG.CHEST_GOLD_COINS + '@' + CFG.CHEST_FROM + ' hidden=' + (CFG.HIDDEN_THEME ? 'on@' + CFG.HIDDEN_FROM + '/' + CFG.THEME_REVEAL : 'off') + ' order=' + (LEVEL_SRC ? 'on' : 'off') + ' coins=' + UI_CFG.COINS_WIN + ' price=' + UI_CFG.SHOP_PRICE.hint + '/' + UI_CFG.SHOP_PRICE.magnet + ' start=' + CFG.BOOSTERS_START + ' ad=' + CFG.BOOSTER_AD_GIVES + ' inter=' + UI_CFG.INTER_FROM + (UI_CFG.INTER_ON_RETRY ? '+retry' : ''));
  } catch (e) { log('event', 'remote', 'sdk-error'); }
}
// level_order (версия 11): [номера уровней levels.json по позициям] — parseLevelOrder (ЛОГИКА UI) и setLevelOrder (ПРАВИЛА). Нужна таблица
// категорий (Word v3): без неё (Picto) содержимое уровня зависит от цепочки предыдущих — порядок не применяется. Ошибка — ключ целиком в журнал.
function applyLevelOrder(v){
  const r = parseLevelOrder(v, LEVELS.length);
  if (r.err){ log('event', 'remote.order', 'rejected: ' + r.err); return; }
  if (!r.order) return;
  if (!catsTable()){ log('event', 'remote.order', 'rejected: no LEVEL_CATS'); return; }
  setLevelOrder(r.order);
  const moved = r.order.map((o, p) => o !== p ? (p + 1) + '=' + (o + 1) : null).filter(Boolean);
  log('event', 'remote.order', 'moved ' + moved.length + ': ' + moved.slice(0, 20).join(' ') + (moved.length > 20 ? ' …' : '') + ' intro=' + LEVELS.map((sp, p) => sp.intro ? (p + 1) + ':' + sp.intro : null).filter(Boolean).join(','));
}
// Позиция уровня с номером n из levels.json (с порядком level_order — где он стоит), −1 — нет.
function posOfLevel(n){ return LEVELS.findIndex((sp, p) => (sp.n || p + 1) === n); }
// level_overrides: { "12": { "K": 5, "ice": 0 } } — правка уровня (номер в levels.json) без сборки. Поля раскладки: K (2–9 категорий),
// bury (0–1), ice / mystery / chains (0–6), shape (ключ из SHAPES), seed — только у уровней линейки v2 (Picto): у глубоких уровней v3
// раскладка подобрана под коридор, новый сид или фигура дали бы уровень без подбора — такие поля отклоняются (в журнал). Облегчение
// одного уровня (версия 11), у любых: tray (лоток 4–5), cat_open (открытых слотов категорий 2–4). Не собралась раскладка — правка отменяется.
function applyLevelOverrides(o){
  if (!o || typeof o !== 'object') return;
  const LIM = { K: [2, 9], bury: [0, 1], ice: [0, 6], mystery: [0, 6], chains: [0, 6], seed: [0, 1e9] }, EASE = { tray: [4, 5], cat_open: [2, CFG.CAT_SLOTS] };
  for (const key of Object.keys(o)){
    const li = posOfLevel(parseInt(key, 10)), ov = o[key]; if (!(li >= 0 && li < LEVELS.length) || !ov || typeof ov !== 'object') continue;
    const was = Object.assign({}, LEVELS[li]), next = {}, deep = !!LEVELS[li].deep;
    const bad = deep ? Object.keys(LIM).concat('shape').filter(f => ov[f] !== undefined) : [];
    if (bad.length) log('event', 'remote.level', key + ' rejected deep: ' + bad.join(','));
    for (const f of Object.keys(EASE)) if (ov[f] !== undefined){ const n = Number(ov[f]); if (Number.isInteger(n) && n >= EASE[f][0] && n <= EASE[f][1]) next[f] = n; else log('event', 'remote.level', key + ' rejected ' + f + '=' + JSON.stringify(ov[f])); }
    if (!deep) for (const f of Object.keys(LIM)) if (ov[f] !== undefined){ const n = Number(ov[f]); if (isFinite(n) && n >= LIM[f][0] && n <= LIM[f][1]) next[f] = f === 'bury' ? n : Math.round(n); }
    if (!deep && typeof ov.shape === 'string' && SHAPES[ov.shape]) next.shape = ov.shape;
    if (!Object.keys(next).length) continue;
    Object.assign(LEVELS[li], next); LEVEL_CACHE.delete(li);
    try { buildLevel(li); log('event', 'remote.level', key + (li + 1 !== +key ? '@' + (li + 1) : '') + ' ' + JSON.stringify(next)); }
    catch (e){ LEVELS[li] = was; LEVEL_CACHE.delete(li); log('event', 'remote.level', key + ' rejected: ' + (e && e.message)); }
  }
}
readSdkConfig();
UI_CFG.HINT_FROM = boostFromFree(UI_CFG.HINT_FROM, LEVELS); UI_CFG.MAGNET_FROM = boostFromFree(UI_CFG.MAGNET_FROM, LEVELS);   // не на уровне-знакомстве с механикой
// Следующий играемый уровень (позиция с 0): пропускает уровни с номерами (levels.json) из RC.skip_levels — и при порядке level_order;
// за концом линейки — бесконечный хвост, его не пропускаем.
function nextPlayable(li){ while (li < LEVELS.length && RC.skip_levels.includes(LEVELS[li].n || li + 1)) li++; return li; }

const SAVE_KEY = NAME + '.v2';
function loadSave(){ try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; } }
function save(){ try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.save)); } catch (e) {} }

const G = {
  s: null, screen: 'menu', timeScale: 1, paused: false,
  // freeReviveUsed — первый ревайв в жизни уже был бесплатным (задача 5; старый сейв без поля — false);
  // mechMet — уровни первых встреч механик { ice: [li, …] } (задача 10, mechMeet; старый сейв — {});
  // boostersIntro — бесплатный первый заряд бустера потрачен { hint: 1, magnet: 1 } (задача 11, boosterState; старый сейв — {});
  // boostersHand — на каких уровнях показана рука знакомства { hint: [li, …], magnet: [li, …] } (boostHandKind, boostHandMark;
  // старый сейв — {} или число показов)
  // coins — монеты (задача 19); stars — звёзды «Perfect» { li: 1 }; album — альбом фигур { shape: сколько раз пройдена } (задача 20);
  // старый сейв без этих полей — 0 / {} (ключ сейва прежний);
  // daily — ежедневный пазл { last: день последней награды 'YYYY-MM-DD', streak, best, total } (задача 22; старый сейв — {})
  save: Object.assign({ level: 0, maxLevel: 0, muted: false, musicOff: false, unlockAll: false, hint: CFG.BOOSTERS_START, magnet: CFG.BOOSTERS_START, seen: {}, freeReviveUsed: false, mechMet: {}, boostersIntro: {}, boostersHand: {}, coins: 0, stars: {}, album: {}, daily: {} }, loadSave()),
  pipe: [],                 // очередь шагов анимации (полёты фишек, закрытия), рендер снимков строго по порядку
  shown: null,              // снимок, который сейчас нарисован в панелях
  ending: 0,                // когда показать окно победы
  loseShown: false,
  loseBeat: null,           // пауза проигрыша идёт/прошла: { t0, id, hit } — фишка виновника бьётся о лоток (F3.1)
  reviveShow: 0,            // до какого момента показываем, что дал ревайв (разовые подсказки ждут)
  gift: null,               // гнездо лотка / слот, открытые ревайвом: { kind, idx, t0, until } — золотое свечение
  tutor: 0,                 // обучение уровня 1 идёт (шаг — tutorStage(G.s) из ЛОГИКИ UI: open1 → fill → open2)
  tutorStage: null,         // текущий шаг обучения
  tutorCollected: false,    // в шаге fill уже был сбор — тост «… is open!» больше не нужен
  tutorWait: false,         // первая категория закрыта ходом, ждём конец закрытия и ленты раскрытия, потом шаг open2
  busyAd: false,
  ribbons: [],              // ленты «раскрытия группы» на экране (ribbon / tickRibbons); collected — порядок сбора слов уровня
  collected: [],
  alarmSeen: {},            // ступени тревоги лотка ('last' / 'full'), на которых в этом уровне уже был контур с тостом
  winFx: null,              // финал уровня идёт (winBegin, задача 17): { t0, P: winPlan(), shape, burst } — от закрытия последней категории
  winCard: null,            // карточка победы открыта: { t0, plan: winCardPlan(K), shown, next } — чипы и NEXT по времени (tickWinCard)
  lvUse: null,              // помощь на этом уровне (задача 19): { hint, magnet, revived, ads } — сколько раз; всё 0 — Perfect
  firstWin: false,          // эта победа — первая на уровне (startWin, по прогрессу до неё): полная награда, иначе COINS_REPLAY
  reward: null,             // награда победы (startWin): { coins, perfect, from (монет до неё), isNew, count } — лист победы, полёт монет
  coinTok: 0,               // номер полёта монет в шапку: новый уровень обрывает прилёты старого
  metaBack: null,           // откуда открыт магазин / альбом — туда возвращает CLOSE ('menu', 'settings', 'game' …)
  albumNew: null,           // новая наклейка последней победы — подсветить в альбоме (задача 20), снимается, когда альбом показан
  shopFor: null,            // магазин открыт пустым бустером: 'hint' / 'magnet' — его строка подсвечена, купил — сразу в игру
  daily: null,              // идёт уровень дня (задача 22): его дата 'YYYY-MM-DD' — прогресс линейки, звёзды и альбом он не трогает
  dayOverride: null,        // подмена «сегодня» для QA и тестов (хук day(), параметр ?day=YYYY-MM-DD)
  dailyL: {},               // собранный уровень дня { 'дата:механики': L } — повторный вход не пересобирает
  helpFrom: null,           // откуда открыта справка: из меню GOT IT возвращает в меню, а не в игру за ним
};
const $ = (id) => document.getElementById(id);
// Часы игры: всё время — от now(), и на паузе (свёрнуто, обёртка) они стоят — анимации и таймеры продолжатся с того же места.
const PAUSE = { why: new Set(), at: 0, total: 0 };
const now = () => (PAUSE.at || performance.now()) - PAUSE.total;
// prefers-reduced-motion: без полётов и тряски (цвет и вспышки остаются) — §9
const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

// --- звук: WebAudio-синтез, ленивый старт по первому жесту (§8) ---
// Контекст создаётся на pointerup/click (в WebKit касание-pointerdown не даёт права на звук), будится resume() после
// звонка/сворачивания (wake). Все тоны и шумы идут в общую шину: Gain(UI_CFG.SFX_MASTER) → компрессор → выход;
// одинаковые звуки подряд склеиваются в дробь (soundGate из ЛОГИКИ UI).
const Sfx = {
  ac: null, noise: null, bus: null, last: {}, off: 0, vol: 1, rate: 1, seq: 0,
  init(){
    if (this.ac) return;
    try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ac = null; return; }
    const len = this.ac.sampleRate * 0.5, b = this.ac.createBuffer(1, len, this.ac.sampleRate), d = b.getChannelData(0), r = mulberry32(42);
    for (let i = 0; i < len; i++) d[i] = r() * 2 - 1;
    this.noise = b;
    const c = this.ac.createDynamicsCompressor(), P = UI_CFG.SFX_COMP;
    for (const k of ['threshold', 'knee', 'ratio', 'attack', 'release']) c[k].value = P[k];
    this.bus = this.ac.createGain(); this.bus.gain.value = UI_CFG.SFX_MASTER;
    this.bus.connect(c).connect(this.ac.destination);
    // фоновая петля (версия 13): своя громкость (вход/выход плавно) → общая шина; ноты ставятся заранее (musicTick)
    this.mus = this.ac.createGain(); this.mus.gain.value = 0.0001; this.mus.connect(this.bus); this.loop = musicLoop(); this.mk = 0; this.mt0 = 0; this.mOn = false;
    log('event', 'audio.init', this.ac.state);
  },
  // Музыка (версия 13): каждый кадр — громкость к цели (выключена в настройках, пауза, окно настроек или рекламы — тишина) и ноты на
  // ~0,8 с вперёд по часам WebAudio. Пауза и уход в фон глушат всё через suspend (ноты не копятся: время контекста стоит).
  musicTick(){
    if (!this.ac || !this.mus || this.ac.state !== 'running') return;
    const want = !G.save.musicOff && !PAUSE.why.size && G.screen !== 'settings' && G.screen !== 'ad', T = this.ac.currentTime, U = UI_CFG;
    if (want !== this.mOn){ this.mOn = want; this.mOffT = T; this.mus.gain.cancelScheduledValues(T); this.mus.gain.setTargetAtTime(want ? U.MUSIC_GAIN : 0.0001, T, U.MUSIC_FADE_S / 3); log('event', 'music', want ? 'on' : 'off ' + G.screen); }
    if (!want){ if (this.mt0 && T - this.mOffT > U.MUSIC_FADE_S * 2) this.mt0 = 0; return; }   // стихла — следующий вход с начала круга
    const spb = 60 / U.MUSIC_BPM, len = 32 * spb, E = this.loop;
    if (!this.mt0){ this.mt0 = T + 0.1; this.mk = 0; }
    for (let n = 0; n < 64; n++){
      const e = E[this.mk], at = this.mt0 + e.beat * spb;
      if (at > T + 0.8) break;
      if (at >= T - 0.02) this.mnote(e, at, spb);
      if (++this.mk >= E.length){ this.mk = 0; this.mt0 += len; }
    }
  },
  mnote(e, t, spb){
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(), d = e.dur * spb;
    o.type = e.kind === 'bass' ? 'triangle' : 'sine'; o.frequency.setValueAtTime(e.f, t);
    this.env(g, t, e.kind === 'bass' ? 0.02 : 0.004, e.peak, d); o.connect(g).connect(this.mus); o.start(t); o.stop(t + d + 0.05);
    if (e.kind === 'mar'){ const o2 = ac.createOscillator(), g2 = ac.createGain(); o2.frequency.setValueAtTime(e.f * 4, t);   // «удар палочки» маримбы — 4-я гармоника, коротко
      this.env(g2, t, 0.002, e.peak * 0.3, 0.07); o2.connect(g2).connect(this.mus); o2.start(t); o2.stop(t + 0.1); }
  },
  // Разбудить контекст после прерывания (iOS: 'interrupted' / 'suspended'); без контекста — ничего.
  // Остановить звук на паузе (свёрнуто, обёртка): контекст suspend, ни один тон не доигрывает в фоне (замечание бота 24.10).
  suspend(why){
    if (!this.ac || this.ac.state !== 'running') return;
    log('event', 'audio.suspend', why);
    try { const p = this.ac.suspend(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  },
  wake(why){
    if (PAUSE.why.size || document.hidden) return;   // на паузе и в фоне не будить
    if (!this.ac || this.ac.state === 'running' || this.ac.state === 'closed') return;
    log('event', 'audio.resume', why + ' ' + this.ac.state);
    try { const p = this.ac.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  },
  env(g, t, a, peak, dec){ g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dec); },
  tone(freq, dur, type, peak, when, slideTo){
    if (G.save.muted || !this.ac) return;
    const t = this.ac.currentTime + this.off + (when || 0), o = this.ac.createOscillator(), g = this.ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq * this.rate, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo * this.rate, t + dur);
    this.env(g, t, 0.006, (peak || 0.2) * this.vol, dur); o.connect(g).connect(this.bus); o.start(t); o.stop(t + dur + 0.03);
  },
  hiss(dur, freq, peak, when, q){
    if (G.save.muted || !this.ac || !this.noise) return;
    const t = this.ac.currentTime + this.off + (when || 0), src = this.ac.createBufferSource(), f = this.ac.createBiquadFilter(), g = this.ac.createGain();
    src.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = freq * this.rate; f.Q.value = q || 1.2;
    this.env(g, t, 0.004, peak * this.vol, dur); src.connect(f).connect(g).connect(this.bus); src.start(t); src.stop(t + dur + 0.03);
  },
  // delayMs — сыграть позже на столько (лёд и загадка через MECH_LAG_MS после соседа): время звука в WebAudio, без таймеров
  play(name, arg, delayMs){
    if (PAUSE.why.size) return;                      // на паузе звуков нет (таймеры, сработавшие в фоне, молчат)
    log('sound', name, (arg === undefined ? '' : name === 'collect' ? arg + ' ' + Math.round(collectPitch(arg)) + 'Hz' : arg) + (delayMs ? ' +' + Math.round(delayMs) + 'ms' : ''));
    const gate = soundGate(now() + (delayMs || 0), name, this.last);   // повтор того же звука в окне — позже и тише
    this.off = (gate.delayMs + (delayMs || 0)) / 1000; this.vol = gate.gain;
    if (name === 'tap' || name === 'whoosh'){         // разброс (F3.7): генератор mulberry32 от времени и счётчика (не системный случайный)
      const j = sfxJitter(mulberry32((now() | 0) * 31 + (++this.seq))); this.rate = j.rate; this.vol *= j.gain;
    }
    try { this.voice(name, arg); } finally { this.off = 0; this.vol = 1; this.rate = 1; }
  },
  voice(name, arg){
    // снятие кубика — щелчок кости (версия 13, аудит G1; был «пик» синуса 980 → 620): шум 28 мс полосой 1,5–2,5 кГц поверх короткого
    // треугольного «тока» и мягкий низ корпуса
    if (name === 'tap'){ const U = UI_CFG; this.hiss(0.028, U.TAP_CLICK_HZ, 0.36, 0, 2.2); this.tone(1450, 0.035, 'triangle', 0.08, 0, 900); this.hiss(0.05, 650, 0.07, 0.004, 1.4); }
    if (name === 'place'){ this.tone(330, 0.16, 'triangle', 0.22, 0, 440); this.tone(660, 0.12, 'sine', 0.08, 0.03); }
    // звон сбора — ступень пентатоники (arg — какое по счёту слово категории собрано, collectPitch); аккорд закрытия — выше
    // с каждой закрытой категорией уровня (arg — её номер с нуля, completePitch); «ток» лотка — нейтральный, без нисходящего тона
    if (name === 'collect'){ const f = collectPitch(arg); this.tone(f, 0.22, 'sine', 0.18); this.tone(f * 2, 0.16, 'sine', 0.05, 0.01); }
    if (name === 'chime'){ const f = arg || UI_CFG.PITCH_C5; this.tone(f, 0.18, 'sine', 0.11); this.tone(f * 2, 0.1, 'sine', 0.03, 0.01); }   // мини-фишка ленты, «+2»
    if (name === 'buffer'){ const U = UI_CFG, d = U.TOK_MS / 1000; this.hiss(d, U.TOK_HZ, 0.42, 0, 5); this.hiss(d, U.TOK_HZ, 0.3, U.TOK_GAP_MS / 1000, 5); }
    if (name === 'complete'){ completePitch(arg).forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.16, i * 0.065)); this.hiss(0.25, 6000, 0.03, 0.2); }
    if (name === 'crate'){ this.hiss(0.18, 700, 0.35); this.tone(120, 0.14, 'sine', 0.25, 0, 70); }
    if (name === 'lose'){ [392, 330, 262].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.18, i * 0.16)); }
    // фанфара «LEVEL CLEAR!» (F3.8) вместо аккорда последней категории и прежнего арпеджио победы: C-E-G, блеск вверх, низкое C
    if (name === 'clear'){ fanfarePlan().forEach(n => this.tone(n.f, n.dur, n.type, n.peak, n.at)); this.hiss(0.5, 7000, 0.035, 0.2); }
    if (name === 'hint'){ this.tone(1200, 0.25, 'sine', 0.12, 0, 1800); }
    if (name === 'magnet'){ this.tone(200, 0.35, 'sawtooth', 0.07, 0, 900); }
    if (name === 'deny'){ this.tone(160, 0.12, 'square', 0.08); }
    if (name === 'bonk'){ this.tone(240, 0.16, 'triangle', 0.26, 0, 110); this.hiss(0.06, 900, 0.14); }   // фишка виновника бьётся о полный лоток
    if (name === 'button'){ this.tone(700, 0.05, 'sine', 0.12); }
    if (name === 'whoosh'){ this.hiss(0.16, 1800, 0.035 * UI_CFG.WHOOSH_GAIN); }
    // «удар сердца» (F3.11): мест в лотке нет — два низких тона UI_CFG.HEART_HZ (треугольник — гармоники слышны и на телефоне);
    // второй съезжает вниз — нисходящий тон остался только здесь, на входе в тревогу (F3.7)
    if (name === 'heart'){ const f = UI_CFG.HEART_HZ; this.tone(f, 0.16, 'triangle', 0.26); this.tone(f, 0.16, 'triangle', 0.19, UI_CFG.HEART_GAP_MS / 1000, f * 0.8); }
    if (name === 'thaw'){ this.hiss(0.2, 4200, 0.12); this.tone(1700, 0.12, 'sine', 0.06); }
    if (name === 'chain'){ this.tone(1200, 0.08, 'square', 0.05); this.tone(1200, 0.08, 'square', 0.05, 0.09); }
    if (name === 'reveal'){ this.tone(880, 0.18, 'sine', 0.16, 0, 1320); this.tone(1760, 0.1, 'sine', 0.04, 0.09); }
    // тап вслепую ушёл в лоток (F3.10) — мягкое двухнотное «уп-с», тихо (не штраф); «Combo!» серии — два светлых звона вверх
    if (name === 'oops'){ this.tone(660, 0.1, 'sine', 0.09); this.tone(523, 0.16, 'sine', 0.08, 0.1); }
    if (name === 'combo'){ this.tone(1047, 0.12, 'sine', 0.1); this.tone(1568, 0.2, 'sine', 0.1, 0.07); this.hiss(0.18, 7000, 0.025, 0.05); }
    // монетка (задача 19): прилёт в счётчик шапки и покупка — «дзинь» B5 → E6; arg — номер монетки, каждая чуть выше
    if (name === 'coin'){ const k = 1 + 0.04 * (arg || 0); this.tone(988 * k, 0.07, 'triangle', 0.1); this.tone(1319 * k, 0.2, 'triangle', 0.1, 0.06); }
    if (name === 'chest'){ const g = arg ? 1.12 : 1; [784, 988, 1175, 1568].forEach((f, k) => this.tone(f * g, 0.16, 'triangle', 0.1, k * 0.055)); this.hiss(0.12, 3200, 0.05, 0); }   // сундук (версия 11): арпеджио, золотой — выше
    if (name === 'iceTap'){ this.tone(2300, 0.06, 'sine', 0.07); this.tone(3400, 0.05, 'sine', 0.04, 0.025); }
    if (name === 'intro'){ for (let k = 0; k < 5; k++) this.tone(380 + k * 60, 0.05, 'triangle', 0.06, 0.12 + k * 0.07); }
    // лаборатория геймплея (PRT-26, 29.11): переворот двустороннего — «вжик» вверх двумя тонами; имя скрытой темы открылось — три светлых
    // ноты; вторая фигура босса — подъём на кварту с шорохом
    if (name === 'flip'){ this.tone(520, 0.09, 'triangle', 0.14, 0, 880); this.tone(880, 0.12, 'sine', 0.08, 0.08, 1180); }
    if (name === 'theme'){ [880, 1109, 1319].forEach((f, k) => this.tone(f, 0.16, 'sine', 0.11, k * 0.07)); this.hiss(0.2, 6500, 0.03, 0.12); }
    if (name === 'part'){ this.tone(392, 0.2, 'triangle', 0.16); this.tone(523, 0.28, 'triangle', 0.16, 0.16); this.hiss(0.4, 2400, 0.05, 0.05); }
  },
};
// --- хаптика (F3.2): Android — navigator.vibrate в момент эффекта, как было; iOS 18+ — системный тик скрытого
// переключателя <input type=checkbox switch> (#hap в разметке): label.click() внутри обработчика касания, на исход хода.
// Где ни того ни другого нет — молчим. Таблица откликов — UI_CFG.HAPTIC, выбор режима — hapticMode (ЛОГИКА UI).
const HAPTIC_MODE = hapticMode({ vibrate: typeof navigator.vibrate === 'function',
  switchAttr: typeof HTMLInputElement !== 'undefined' && 'switch' in HTMLInputElement.prototype, ua: navigator.userAgent });
function hapticRun(kind, phase){
  const p = hapticPlan(kind, HAPTIC_MODE, phase); if (!p) return;
  try {
    if (p.vibrate) navigator.vibrate(p.vibrate);
    else {
      const lb = $('hap'), tick = () => { try { lb.click(); } catch (e) {} };
      tick(); for (let i = 1; i < p.ticks; i++) setTimeout(tick, i * p.gapMs);   // первый — в жесте, следующие — вдогонку
    }
  } catch (e) {}
  log('fx.start', 'haptic', kind + ' ' + HAPTIC_MODE + (p.ticks ? ' ticks=' + p.ticks : ''));
}
function haptic(kind){ hapticRun(kind, 'event'); }                          // в момент эффекта (Android)
function hapticGesture(kind){ if (kind) hapticRun(kind, 'gesture'); }       // в обработчике касания (iOS)

// --- 3D: сцена, геометрия, наклейки ---
const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), qY = new THREE.Quaternion(), qX = new THREE.Quaternion();
const V = { ok: false, meshes: [], crateMeshes: [], debris: [], pick: [], chains: [], chainFx: [], yaw: CFG.YAW0, pitch: CFG.PITCH0, spin: null, dist: 10, zoom: 1, hint: null, dimId: -1, dimAnim: null, pulse: null,
  // камера (задача 13): pre — поворот стоя (решение 5, uprightTurn; preM — его целочисленная матрица), upAx / fwdAx — «верх» и «к
  // камере» вида в координатах модели; stick — верх подписей верхних/нижних граней в координатах вида (U11, faceUp);
  // pan — сдвиг щипком в плоскости экрана, piv — центр вращения (середина рамки живых после подгонки), zoomFit — масштаб
  // завершённой подгонки (U3) и pivFit — её центр, camTw — твин масштаба/сдвига/центра, stickFade — кроссфейд наклеек, stickRot — их поворот (13.2)
  pre: new THREE.Quaternion(), preM: quarterM(0, 0), upAx: new THREE.Vector3(0, 1, 0), fwdAx: new THREE.Vector3(0, 0, 1),
  stick: { top: [0, 0, -1], bot: [0, 0, 1], side: 1 }, pan: [0, 0], piv: new THREE.Vector3(), zoomFit: 1, pivFit: new THREE.Vector3(), camTw: null, stickFade: null, stickRot: null, stickAt: null,
  // финал (задача 17): ghosts — золотые кубики силуэта { g, mat, home, born, d }, glintT — начало блика, glintOn 0/1/2; entryT — когда
  // началась волна входа (entryBorn), entryEnd — когда лёг её последний кубик, entryOpen — повтор входа начат и не закрыт в журнале
  ghosts: [], glintT: 0, glintOn: 0, entryT: 0, entryEnd: 0, entryOpen: false };
// Поворот корня сцены для ракурса (yaw, pitch): вид (qX·qY) × поворот стоя V.pre. out — куда записать (по умолчанию общий).
const _rq = new THREE.Quaternion(), _pv = new THREE.Vector3();
function rootQ(yaw, pitch, out){ qY.setFromAxisAngle(AY, yaw); qX.setFromAxisAngle(AX, pitch); return (out || _rq).copy(qX).multiply(qY).multiply(V.pre); }
// Положение корня: центр вращения V.piv (модель) стоит в точке сдвига V.pan плоскости экрана.
function placeRoot(){ V.root.position.set(V.pan[0], V.pan[1], 0).sub(_pv.copy(V.piv).applyQuaternion(V.root.quaternion)); }

// Кубик со скруглёнными рёбрами: BoxGeometry с сегментами, вершины прижаты к скруглению радиуса r.
function roundedBox(size, r, seg){
  const g = new THREE.BoxGeometry(size, size, size, seg, seg, seg), p = g.attributes.position, nrm = g.attributes.normal;
  const h = size / 2 - r, v = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++){
    v.fromBufferAttribute(p, i);
    c.set(Math.max(-h, Math.min(h, v.x)), Math.max(-h, Math.min(h, v.y)), Math.max(-h, Math.min(h, v.z)));
    d.subVectors(v, c);
    if (d.lengthSq() > 1e-9){ d.normalize(); p.setXYZ(i, c.x + d.x * r, c.y + d.y * r, c.z + d.z * r); nrm.setXYZ(i, d.x, d.y, d.z); }
  }
  p.needsUpdate = true; nrm.needsUpdate = true;
  return g;
}

// drawLabel: наклейка грани 256×256 — светлая плашка со скруглением и текстом или эмодзи. Цвета: слово — белое, категория — бежевая.
// Подпись — в одну или две строки (fitLabel: по пробелу, дефису или таблице переносов HYPHENS), кегль до UI_CFG.LABEL_MAX_PX.
// Картинке — плашка шире (отступ UI_CFG.PIC_INSET). Итоговый кегль (или размер картинки) — в V.labelPx[id] для замеров.
// У категории-признака (Picto, решение 4) под ленточкой — значок: цветная точка или эмодзи (TRAIT_CUBE_PX); подпись выше.
// Двусторонний кубик (лаборатория, PRT-26 29.11): сторона A (у клетки tile.twin) — тёплая плашка, сторона B (tile.host — второе слово) —
// холодная (UI_CFG.DUO_A_* / DUO_B_*); признак не только цветом (§9): у A — треугольник в левом верхнем углу, у B — кружок в правом верхнем
// и пунктирная рамка (duoMark).
function drawLabel(c, tile){
  const S = 256, isCat = tile.kind === 'cat', U = UI_CFG, pic = !!(tile.emoji && EMOJI.mode !== 'text');
  const duo = tile.twin >= 0 ? 'A' : tile.host >= 0 ? 'B' : null, D = duo && U['DUO_' + duo];
  c.clearRect(0, 0, S, S);
  const inset = pic ? U.PIC_INSET : 8, rr = 34;
  c.fillStyle = D ? D.edge : isCat ? '#c08d2a' : '#dccfb6'; c.beginPath(); c.roundRect(inset, inset, S - inset * 2, S - inset * 2, rr); c.fill();
  const grad = c.createLinearGradient(0, inset, 0, S - inset);
  if (D){ grad.addColorStop(0, D.top); grad.addColorStop(1, D.bot); }
  else if (isCat){ grad.addColorStop(0, '#fde39a'); grad.addColorStop(1, '#f2c254'); } else { grad.addColorStop(0, '#fffdf8'); grad.addColorStop(1, '#f6efe0'); }
  c.fillStyle = grad; c.beginPath(); c.roundRect(inset + 5, inset + 5, S - (inset + 5) * 2, S - (inset + 5) * 2, rr - 5); c.fill();
  if (D) duoMark(c, duo, D, inset);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (pic){ drawEmoji(c, tile.emoji, S); if (V.labelPx) V.labelPx[tile.id] = EMOJI.big; return; }   // нет эмодзи в canvas — пишем имя картинки
  const fontOf = (sz) => '900 ' + sz + 'px Nunito, "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  const ic = isCat ? traitIcon(tile) : null, zone = ic ? U.TRAIT_CUBE_PX + 14 : 0;   // место под значок: сам значок и зазоры
  const fit = fitLabel(tile.label, (t, px) => { c.font = fontOf(px); return c.measureText(t).width; },
    { max: U.LABEL_MAX_PX, maxW: U.LABEL_MAX_W, maxH: U.LABEL_MAX_H - zone, lh: U.LABEL_LH, min: U.LABEL_MIN_PX, squeeze: U.LABEL_SQUEEZE, squeezeFloor: U.LABEL_SQUEEZE_FLOOR });
  const lines = fit.lines, size = fit.size;
  if (V.labelPx) V.labelPx[tile.id] = size;
  c.font = fontOf(size);
  c.fillStyle = tile.hiddenTheme ? '#5652c8' : isCat ? '#4a2a0e' : '#3a2a20';   // скрытая тема (лаборатория) — «???» сиреневым
  const lh = size * U.LABEL_LH, y0 = S / 2 - (lines.length - 1) * lh / 2 + (isCat ? -10 - zone / 2 : 3);
  if (fit.sx && fit.sx < 1){ c.save(); c.translate(S / 2, 0); c.scale(fit.sx, 1); lines.forEach((l, k) => c.fillText(l, 0, y0 + k * lh)); c.restore(); }   // узкое начертание (версия 13)
  else lines.forEach((l, k) => c.fillText(l, S / 2, y0 + k * lh));
  if (isCat){            // у категории — подчёркивание-ленточка: признак не только цветом (§9)
    const ry = Math.min(S - 30 - zone, y0 + (lines.length - 1) * lh + size * 0.62);
    c.fillStyle = '#d9473b'; c.beginPath(); c.roundRect(S / 2 - 46, ry, 92, 12, 6); c.fill();
    if (ic){
      const px = U.TRAIT_CUBE_PX, cy = Math.min(S - 16 - px / 2, ry + 12 + 7 + px / 2);
      if (typeof ic === 'string'){ if (EMOJI.mode !== 'text') emojiAt(c, ic, S / 2, cy, px); }
      else { c.beginPath(); c.arc(S / 2, cy, px * 0.4, 0, Math.PI * 2); c.fillStyle = ic.dot; c.fill(); c.lineWidth = 5; c.strokeStyle = 'rgba(74,42,14,.55)'; c.stroke(); }
    }
  }
}
// Метка стороны двустороннего на наклейке 256×256: A — треугольник в левом верхнем углу; B — кружок в правом верхнем и пунктирная рамка.
function duoMark(c, side, D, inset){
  const S = 256, a = inset + 12, m = UI_CFG.DUO_MARK_PX;
  c.fillStyle = D.mark; c.strokeStyle = D.mark;
  if (side === 'A'){ c.beginPath(); c.moveTo(a, a); c.lineTo(a + m, a); c.lineTo(a, a + m); c.closePath(); c.fill(); return; }
  c.beginPath(); c.arc(S - a - m * 0.42, a + m * 0.42, m * 0.42, 0, Math.PI * 2); c.fill();
  c.lineWidth = 5; c.setLineDash([14, 10]); c.beginPath(); c.roundRect(inset + 14, inset + 14, S - (inset + 14) * 2, S - (inset + 14) * 2, 22); c.stroke(); c.setLineDash([]);
}
// Значок признака у кубика-категории (Picto): { dot } | эмодзи | null (у Word признаков нет).
function traitIcon(tile){ return GAME.traits && tile && tile.kind === 'cat' ? GAME.traits.icon(tile.key) : null; }
// Эмодзи в canvas: часть встроенных браузеров (WebView в мессенджерах) рисует их пустыми. При старте пробуем крупно,
// потом мелко с растяжением; если пусто и так — на кубиках пишется имя картинки (режим 'text'). Результат — в настройках.
const EMOJI_SYS = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Android Emoji","EmojiSymbols",sans-serif';
let EMOJI_FONT = EMOJI_SYS;
// Свой шрифт эмодзи (28.10.2026): у Android-телефонов (Samsung, Xiaomi, старые версии), Windows и Linux системные эмодзи
// свои — у Noto вертолёт жёлтый и чайник красный, у Apple вертолёт красный и чайник белый, — и цветовые категории Picto
// «врали». Вне Apple игра рисует эмодзи (на кубиках и в HTML: "CubeEmoji" первым в --font) шрифтом vendor/noto-color-emoji.ttf
// — Noto Color Emoji из Android 15, OFL 1.1; метки цвета Picto замерены на обоих шрифтах (qa/colors.mjs игры с картинками).
// unicodeRange — только эмодзи: знаки интерфейса (– — → ↻ ▶ ✓) остаются текстовым шрифтом.
const EMOJI_OWN = { family: 'CubeEmoji', src: 'vendor/noto-color-emoji.ttf', on: false, face: null,
  range: 'U+00A9,U+00AE,U+200D,U+203C-2049,U+20E3,U+2122-2139,U+2194-2199,U+21A9-21AA,U+231A-23FF,U+24C2,U+25AA-25AB,'
    + 'U+25C0-2712,U+2714-27BF,U+2934-2935,U+2B00-2BFF,U+3030-3299,U+FE0F,U+1F000-1FAFF' };
const isApple = () => /iPhone|iPad|iPod|Macintosh|Mac OS X/.test(navigator.userAgent);
async function loadOwnEmoji(){
  if (isApple() || typeof FontFace === 'undefined') return false;
  try {
    const f = new FontFace(EMOJI_OWN.family, 'url(' + EMOJI_OWN.src + ')', { unicodeRange: EMOJI_OWN.range });
    await Promise.race([f.load(), new Promise((r, j) => setTimeout(() => j(new Error('timeout')), 4000))]);
    document.fonts.add(f); EMOJI_OWN.face = f; EMOJI_OWN.on = true; EMOJI_FONT = '"' + EMOJI_OWN.family + '",' + EMOJI_SYS;
  } catch (e) { EMOJI_OWN.on = false; }
  return EMOJI_OWN.on;
}
// Свой шрифт нарисовал пусто (браузер без COLRv1) — назад к системному.
function dropOwnEmoji(){
  if (EMOJI_OWN.face) try { document.fonts.delete(EMOJI_OWN.face); } catch (e) {}
  EMOJI_OWN.on = false; EMOJI_OWN.face = null; EMOJI_FONT = EMOJI_SYS;
}
const EMOJI = { mode: 'big', big: UI_CFG.EMOJI_PX, small: 48 };   // big — кегль на грани; small — запасной, растягивается до big
function emojiInk(size){
  try {
    const n = Math.ceil(size * 1.6), c = document.createElement('canvas'); c.width = c.height = n;
    const x = c.getContext('2d', { willReadFrequently: true }); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = size + 'px ' + EMOJI_FONT;   // программный холст: чтение пикселей без остановки на видеокарте
    x.fillText('🍎', n / 2, n / 2);
    const d = x.getImageData(0, 0, n, n).data; let ink = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 40) ink++;
    return ink / (n * n);
  } catch (e) { return 0; }
}
function probeEmoji(){
  if (EMOJI_OWN.on && emojiInk(EMOJI.big) <= 0.03) dropOwnEmoji();
  EMOJI.mode = emojiInk(EMOJI.big) > 0.03 ? 'big' : emojiInk(EMOJI.small) > 0.03 ? 'small' : 'text';
  log('event', 'emoji.probe', EMOJI.mode + ' ' + (EMOJI_OWN.on ? 'own' : 'system'));
}
// drawEmoji: картинка на грани 256×256 — крупно напрямую или мелко во вспомогательный canvas и растянуть.
function drawEmoji(c, emoji, S){ emojiAt(c, emoji, S / 2, S / 2, EMOJI.big); }
// Эмодзи размером px с центром (x, y): в режиме 'big' — напрямую, в 'small' — мелко во вспомогательный canvas и растянуть.
function emojiAt(c, emoji, x0, y0, px){
  const dy = Math.round(10 * px / 128);                 // эмодзи с baseline middle сидят высоко — опускаем пропорционально размеру
  if (EMOJI.mode === 'big'){ c.font = px + 'px ' + EMOJI_FONT; c.fillText(emoji, x0, y0 + dy); return; }
  const n = Math.ceil(EMOJI.small * 1.6), t = document.createElement('canvas'); t.width = t.height = n;
  const x = t.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = EMOJI.small + 'px ' + EMOJI_FONT;
  x.fillText(emoji, n / 2, n / 2);
  const k = px * 1.6; c.imageSmoothingEnabled = true; c.drawImage(t, x0 - k / 2, y0 - k / 2 + dy, k, k);
}
// drawCrate: деревянный ящик 256×256 — рамка, доски, болты по углам.
function drawCrate(c){
  const S = 256;
  c.fillStyle = '#7a4520'; c.fillRect(0, 0, S, S);
  for (let k = 0; k < 4; k++){
    const x = 26 + k * 51, g = c.createLinearGradient(x, 0, x + 51, 0);
    g.addColorStop(0, '#a8662f'); g.addColorStop(0.5, '#b8753a'); g.addColorStop(1, '#9a5a28');
    c.fillStyle = g; c.fillRect(x, 26, 49, S - 52);
    c.strokeStyle = 'rgba(70,35,12,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 18, 30); c.lineTo(x + 22, S - 30); c.stroke();
  }
  c.strokeStyle = '#5b3013'; c.lineWidth = 26; c.strokeRect(13, 13, S - 26, S - 26);
  c.strokeStyle = '#8c5427'; c.lineWidth = 4; c.strokeRect(24, 24, S - 48, S - 48);
  c.fillStyle = '#a7a39c';
  [[22, 22], [S - 22, 22], [22, S - 22], [S - 22, S - 22]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.fill(); });
  c.fillStyle = '#6e6a63';
  [[22, 22], [S - 22, 22], [22, S - 22], [S - 22, S - 22]].forEach(([x, y]) => { c.beginPath(); c.arc(x + 2, y + 2, 4, 0, Math.PI * 2); c.fill(); });
}
// drawChest (версия 11): сундук с монетами — грань 256×256: золотистое дерево, тёмные железные полосы, замок-монета посередине.
// gold — золотой сундук (ядро фигуры): ярче, с самоцветом.
function drawChest(c, gold){
  const S = 256, g = c.createLinearGradient(0, 0, 0, S);
  g.addColorStop(0, gold ? '#ffe27a' : '#d99a3c'); g.addColorStop(1, gold ? '#e0a51c' : '#a8662f');
  c.fillStyle = g; c.fillRect(0, 0, S, S);
  c.strokeStyle = gold ? '#9b5f00' : '#5b3013'; c.lineWidth = 22; c.strokeRect(11, 11, S - 22, S - 22);
  c.fillStyle = gold ? '#b87800' : '#4a2a12'; c.fillRect(0, 96, S, 26);                      // обод крышки
  c.fillStyle = gold ? '#fff1b0' : '#ffd23f'; c.beginPath(); c.arc(S / 2, 112, 30, 0, Math.PI * 2); c.fill();   // замок-монета
  c.fillStyle = gold ? '#c0392b' : '#a8662f'; c.beginPath(); c.arc(S / 2, 112, 13, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(30, 30, S - 60, 10);
}
function drawChestGold(c){ drawChest(c, true); }
// drawFrost: оболочка льда на золотой категории 256×256 — голубая дымка в середине, белый иней по краю с кристалликами.
function drawFrost(c){
  const S = 256, r = mulberry32(77);
  c.clearRect(0, 0, S, S);
  c.fillStyle = 'rgba(150,215,255,0.22)'; c.fillRect(0, 0, S, S);
  const E = 46;
  for (const [x0, y0, x1, y1] of [[0, 0, 0, E], [0, S, 0, S - E], [0, 0, E, 0], [S, 0, S - E, 0]]){
    const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, S, S);
  }
  c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineCap = 'round';
  for (let k = 0; k < 70; k++){                      // кристаллики инея: короткие штрихи у края
    const side = k % 4, a = r() * S, d = r() * E * 0.9, len = 6 + r() * 14, ang = r() * Math.PI;
    const x = side === 0 ? d : side === 1 ? S - d : a, y = side === 2 ? d : side === 3 ? S - d : a;
    c.lineWidth = 1.5 + r() * 2; c.beginPath(); c.moveTo(x - Math.cos(ang) * len / 2, y - Math.sin(ang) * len / 2); c.lineTo(x + Math.cos(ang) * len / 2, y + Math.sin(ang) * len / 2); c.stroke();
  }
}
// drawIce (версия 13): грань ледяного блока 256×256 — почти прозрачная середина, плотная голубая кромка, белый иней по краю,
// кристаллы-«снежинки» в углах (форма, а не только цвет). Альфа текстуры × оболочка; край по углу взгляда добавляет iceShader.
function drawIce(c){
  const S = 256, r = mulberry32(91);
  c.clearRect(0, 0, S, S);
  c.fillStyle = 'rgba(205,236,255,0.10)'; c.fillRect(0, 0, S, S);
  c.lineWidth = 16; c.strokeStyle = 'rgba(120,196,240,0.85)'; c.beginPath(); c.roundRect(8, 8, S - 16, S - 16, 30); c.stroke();
  c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.roundRect(18, 18, S - 36, S - 36, 22); c.stroke();
  const E = 40;
  for (const [x0, y0, x1, y1] of [[0, 0, 0, E], [0, S, 0, S - E], [0, 0, E, 0], [S, 0, S - E, 0]]){
    const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, S, S);
  }
  c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineCap = 'round';
  const flake = (x, y, R) => { c.lineWidth = 4; for (let k = 0; k < 3; k++){ const a = k * Math.PI / 3; c.beginPath(); c.moveTo(x - Math.cos(a) * R, y - Math.sin(a) * R); c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); c.stroke(); }
    c.lineWidth = 3; for (let k = 0; k < 6; k++){ const a = k * Math.PI / 3, bx = x + Math.cos(a) * R * 0.6, by = y + Math.sin(a) * R * 0.6;
      for (const s of [-1, 1]){ const b = a + s * 0.7; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(b) * R * 0.32, by + Math.sin(b) * R * 0.32); c.stroke(); } } };
  flake(44, 44, 22); flake(S - 44, S - 44, 22);
  for (let k = 0; k < 46; k++){                      // кристаллики инея: короткие штрихи у края
    const side = k % 4, a = r() * S, d = 6 + r() * E * 0.7, len = 5 + r() * 11, ang = r() * Math.PI;
    const x = side === 0 ? d : side === 1 ? S - d : a, y = side === 2 ? d : side === 3 ? S - d : a;
    c.lineWidth = 1.5 + r() * 1.5; c.beginPath(); c.moveTo(x - Math.cos(ang) * len / 2, y - Math.sin(ang) * len / 2); c.lineTo(x + Math.cos(ang) * len / 2, y + Math.sin(ang) * len / 2); c.stroke();
  }
}
// Край ледяного блока по углу взгляда (френель): грань анфас — прозрачность из текстуры, к скруглениям и боковым граням — плотнее
// до UI_CFG.ICE_RIM. Множитель opacity остаётся общим (таяние гасит оболочку им). Клон материала (таяние) теряет onBeforeCompile —
// thawIce зовёт iceShader снова.
function iceShader(M){
  const rim = UI_CFG.ICE_RIM.toFixed(2);
  M.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
    'float iceFr = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 1.5);\n diffuseColor.a = max(diffuseColor.a, opacity * ' + rim + ' * iceFr);\n outgoingLight += vec3(0.55, 0.8, 1.0) * 0.35 * iceFr;\n#include <opaque_fragment>'); };
  M.customProgramCacheKey = () => 'ice13';
  return M;
}
// drawPlate (версия 13): пустая плашка 256×256 — как у drawLabel, без слова; у категории — красная ленточка (признак не только цветом).
function drawPlate(c, isCat){
  const S = 256, inset = 8, rr = 34;
  c.clearRect(0, 0, S, S);
  c.fillStyle = isCat ? '#c08d2a' : '#dccfb6'; c.beginPath(); c.roundRect(inset, inset, S - inset * 2, S - inset * 2, rr); c.fill();
  const g = c.createLinearGradient(0, inset, 0, S - inset);
  if (isCat){ g.addColorStop(0, '#fde39a'); g.addColorStop(1, '#f2c254'); } else { g.addColorStop(0, '#fffdf8'); g.addColorStop(1, '#f6efe0'); }
  c.fillStyle = g; c.beginPath(); c.roundRect(inset + 5, inset + 5, S - (inset + 5) * 2, S - (inset + 5) * 2, rr - 5); c.fill();
  if (isCat){ c.fillStyle = 'rgba(217,71,59,.75)'; c.beginPath(); c.roundRect(S / 2 - 46, S / 2 - 6, 92, 12, 6); c.fill(); }
}
// drawMystery: грань загадки 256×256 — тёмно-нефритовая плашка, тонкая золотая рамка, золотой «?» (Fredoka 700, 150 px) с тенью.
function drawMystery(c){
  const S = 256, inset = 8, rr = 34;
  c.clearRect(0, 0, S, S);
  c.fillStyle = '#123b33'; c.beginPath(); c.roundRect(inset, inset, S - inset * 2, S - inset * 2, rr); c.fill();
  const g = c.createLinearGradient(0, inset, 0, S - inset); g.addColorStop(0, '#287060'); g.addColorStop(1, '#1f5e52');
  c.fillStyle = g; c.beginPath(); c.roundRect(inset + 5, inset + 5, S - (inset + 5) * 2, S - (inset + 5) * 2, rr - 5); c.fill();
  c.strokeStyle = 'rgba(246,203,95,.6)'; c.lineWidth = 5; c.beginPath(); c.roundRect(inset + 17, inset + 17, S - (inset + 17) * 2, S - (inset + 17) * 2, rr - 15); c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '700 150px Fredoka, "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  c.fillStyle = '#8a5d12'; c.fillText('?', S / 2, S / 2 + 16);              // тень
  const gg = c.createLinearGradient(0, 60, 0, 200); gg.addColorStop(0, '#fde39a'); gg.addColorStop(1, '#f2b93a');
  c.fillStyle = gg; c.fillText('?', S / 2, S / 2 + 8);
}
// Текстура грани. Пиксели читаются из canvas и уходят в WebGL массивом (DataTexture), а не самим canvas:
// встроенный браузер Telegram на iPhone теряет цветные эмодзи при загрузке canvas в текстуру, хотя в canvas они есть
// (в фишках-HTML видны, проба getImageData их видит). Строки переворачиваются вручную — у массива нет flipY.
function canvasTex(draw){
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d', { willReadFrequently: true });
  draw(c);
  let t;
  try {
    const src = c.getImageData(0, 0, S, S).data, px = new Uint8Array(S * S * 4), row = S * 4;
    for (let y = 0; y < S; y++) px.set(src.subarray(y * row, (y + 1) * row), (S - 1 - y) * row);
    t = new THREE.DataTexture(px, S, S, THREE.RGBAFormat);
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true;
  } catch (e) { t = new THREE.CanvasTexture(cv); }            // getImageData недоступен — по-старому
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = V.aniso || 1; t.needsUpdate = true;
  return t;
}

function initGL(){
  try {
    V.renderer = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: !gpuSafe(), alpha: true, powerPreference: gpuSafe() ? 'default' : 'high-performance' });   // слабая видеокарта (pfSdk.gpu.safe): без сглаживания
  } catch (e) { log('event', 'webgl.fail', e.message); toast('WebGL is not available', 1e9, { any: true }); return; }
  V.renderer.setClearColor(0x000000, 0);
  V.renderer.outputColorSpace = THREE.SRGBColorSpace;
  V.aniso = Math.min(8, V.renderer.capabilities.getMaxAnisotropy());
  V.scene = new THREE.Scene();
  V.cam = new THREE.PerspectiveCamera(CFG.FOV, 1, 0.1, 400);
  V.root = new THREE.Group(); V.scene.add(V.root);
  // свет (версия 13, аудит A1): грани разведены по яркости — перед и верх светлые, бока на 0,5–0,6; полусфера с тёмным низом
  // в цвет сукна (было 1,95 / 1,35 / 0,45 со светлым низом — передняя грань уходила в белый, объём не читался)
  const L13 = UI_CFG.LIGHT13;
  V.scene.add(new THREE.HemisphereLight(0xfff8ec, L13.ground, L13.hemi));
  const dl = new THREE.DirectionalLight(0xfff6e8, L13.key); dl.position.set(-2, 6, 8); V.scene.add(dl);
  const fill = new THREE.DirectionalLight(0xffffff, L13.fill); fill.position.set(6, 0, 4); V.scene.add(fill);
  const sz = CFG.CUBE - CFG.GAP;
  V.geoBody = roundedBox(sz, CFG.RADIUS, 4);
  V.geoFace = new THREE.PlaneGeometry(CFG.FACE, CFG.FACE);
  V.geoCrate = roundedBox(CFG.CUBE - 0.015, 0.035, 2);
  V.geoDebris = new THREE.BoxGeometry(0.2, 0.2, 0.08);
  V.matWord = new THREE.MeshStandardMaterial({ color: L13.bone, roughness: 0.5 });     // кость чуть теплее (была 0xf4ecdc, 0.58)
  V.matCat = new THREE.MeshStandardMaterial({ color: L13.gold, roughness: 0.5 });
  V.matHint = new THREE.MeshStandardMaterial({ color: 0xbfffe9, emissive: 0x22e0a8, emissiveIntensity: 0.55, roughness: 0.45 });
  V.matLose = new THREE.MeshStandardMaterial({ color: 0xffc9bd, emissive: 0xff2d18, emissiveIntensity: 0.7, roughness: 0.5 });   // виновник проигрыша вспыхивает
  V.matCrate = new THREE.MeshStandardMaterial({ map: canvasTex(drawCrate), roughness: 0.8 });
  V.matDebris = new THREE.MeshStandardMaterial({ color: 0x9a5a28, roughness: 0.9 });
  // сундук (версия 11): закрытый — как ящик, с лёгким тёплым свечением (виден в желобках ядра); открытый — пульсирует золотом (updateScene)
  V.matChest = new THREE.MeshStandardMaterial({ map: canvasTex(drawChest), roughness: 0.45, metalness: 0.15, emissive: 0x6b3a00, emissiveIntensity: 0.35 });
  V.matChestG = new THREE.MeshStandardMaterial({ map: canvasTex(drawChestGold), roughness: 0.35, metalness: 0.3, emissive: 0x8a5a00, emissiveIntensity: 0.5 });
  V.matChestLit = V.matChest.clone(); V.matChestLit.emissive.setHex(0xffb020);
  V.matChestGLit = V.matChestG.clone(); V.matChestGLit.emissive.setHex(0xffd23f);
  // лёд (версия 13, аудит A3): прозрачный блок, а не голубая заливка — середина грани почти чистая (слово под льдом читается),
  // плотный голубой край по углу взгляда (iceShader), иней и кристаллы по углам грани (drawIce), холодный отсвет; корпус
  // вмороженного слова — холодный (matWordIce). Состояние держат край, иней и форма, а не только цвет (§9).
  V.geoIce = roundedBox(CFG.CUBE - CFG.GAP + 0.07, CFG.RADIUS + 0.035, 3);
  V.matIce = iceShader(new THREE.MeshStandardMaterial({ map: canvasTex(drawIce), color: 0xe6f6ff, emissive: 0x3d9fe6, emissiveIntensity: 0.18,
    transparent: true, opacity: 1, roughness: 0.08, metalness: 0.1, depthWrite: false }));
  V.matWordIce = new THREE.MeshStandardMaterial({ color: 0xcfe5f2, roughness: 0.4 });
  V.matIceShard = new THREE.MeshStandardMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.85, roughness: 0.15, metalness: 0.1 });
  // лёд на золотой категории (T3.10): та же оболочка серила золото — корпус под льдом голубой (золотой остаётся наклейка),
  // у оболочки голубое свечение и иней по краю (drawFrost)
  V.matCatIce = new THREE.MeshStandardMaterial({ color: 0x8fcdf2, emissive: 0x2a7fc0, emissiveIntensity: 0.25, roughness: 0.3 });
  V.matIceGold = iceShader(new THREE.MeshStandardMaterial({ map: V.matIce.map, color: 0xe4f6ff, emissive: 0x58b8ff, emissiveIntensity: 0.3,
    transparent: true, opacity: 1, roughness: 0.08, metalness: 0.1, depthWrite: false }));
  V.matMystBody = new THREE.MeshStandardMaterial({ color: 0x1f5e52, roughness: 0.5 });   // корпус загадки — тёмный нефрит
  V.geoLink = new THREE.TorusGeometry(0.09, 0.025, 6, 12);                                // звено цепи
  V.matChain = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.6, roughness: 0.35 });
  // подмигивание простоя — мятная рамка на половине яркости (F3.5); приглушённые корпуса на шагах с рукой (T3.2): их цвет
  // ставит updateScene (база × (1 − UI_CFG.DIM × доля)), сами кубики переключаются на них, пока приглушение не спало
  V.matHintSoft = new THREE.MeshStandardMaterial({ color: 0xdffff3, emissive: 0x22e0a8, emissiveIntensity: 0.28, roughness: 0.45 });
  V.matWordDim = V.matWord.clone(); V.matCatDim = V.matCat.clone(); V.matMystBodyDim = V.matMystBody.clone();
  // силуэт фигуры в финале (задача 17): золотые полупрозрачные кубики (у каждого — свой клон: блик идёт по свечению), ящики — темнее
  // версия 13 (аудит D3): силуэт — плотное золото с бликом (металл, без прозрачности): было полупрозрачное «желе» с грязными перекрытиями
  V.matGhost = new THREE.MeshStandardMaterial({ color: 0xffc23a, emissive: 0x9a5a00, emissiveIntensity: UI_CFG.WIN_SIL_GLOW, roughness: 0.28, metalness: 0.35, transparent: UI_CFG.WIN_SIL_ALPHA < 1, opacity: UI_CFG.WIN_SIL_ALPHA });
  V.matGhostCrate = V.matGhost.clone(); V.matGhostCrate.color.setHex(0xc08d2a); V.matGhostCrate.emissive.setHex(0x8a4d10);
  // пустые плашки (версия 13, аудит B1): у кубика подпись только на лучше всех видимой грани, остальные — та же плашка без слова
  if (UI_CFG.ONE_LABEL){ V.plateW = canvasTex(c => drawPlate(c, false)); V.plateC = canvasTex(c => drawPlate(c, true)); }   // плашки — только для одной подписи на кубик (v13)
  V.ray = new THREE.Raycaster();
  V.ok = true;
  log('event', 'gl.init', 'three r' + THREE.REVISION);
}
// Ориентация наклейки грани k (DIRS): базис faceBasis — нормаль, «верх» подписи по повороту стоя и выбранным верхам V.stick.
// Без поворота и с верхами по умолчанию — прежний FACE_ROT (бока — подпись по +y, верх — по −z, низ — по +z).
const _foM = new THREE.Matrix4(), _foU = new THREE.Vector3(), _foN = new THREE.Vector3(), _foR = new THREE.Vector3();
function faceQuat(k, out){
  const b = faceBasis(DIRS[k], V.preM, V.stick);
  _foN.fromArray(b.n); _foU.fromArray(b.up); _foR.crossVectors(_foU, _foN);
  return out.setFromRotationMatrix(_foM.makeBasis(_foR, _foU, _foN));
}
function faceOrient(f, k){ faceQuat(k, f.quaternion); f.scale.setScalar(1); }   // масштаб — после поворота подписи (stickRotApply, версия 13.2)
// Грань k — верхняя (1) / нижняя (−1) в координатах вида или боковая (0).
const faceSideD = (k) => mulMV(V.preM, DIRS[k])[1];

// Пул наклеек (версия 12, оптимизация — PRT-26, Андрей 29.11: «проверь оптимизацию игры»). Наклейка — рисование 256×256 и getImageData,
// ~4 мс процессора слабого телефона (троттлинг ×4) на кубик: 64 кубика — одна задача ~250 мс в buildScene на NEXT и при загрузке игрока с
// сейвом на 150-м. Пул: наклейки уровня L по ключу «сторона + id + подпись + режим эмодзи» (как их нарисует drawLabel). Заготовка частями в
// простое (texPrep): пока на экране карточка победы — для следующего уровня, при загрузке — для уровня из сейва; после clearScene наклейки
// того же уровня возвращаются в пул (RESTART после проигрыша не рисует их заново). buildScene берёт из пула, недостающие рисует как раньше,
// остальное освобождает (texDrop) — в памяти не больше одного уровня наклеек сверх сцены. Картинка та же: тот же drawLabel → canvasTex.
const TEXP = { pools: new Map(), job: null };
const texSig = (d) => (d.label || '') + '|' + (d.hiddenTheme ? 1 : 0) + '|' + (d.emoji || '') + '|' + EMOJI.mode + (EMOJI_OWN.on ? '+' : '');
function texDraw(d){
  const keep = V.labelPx; V.labelPx = [];        // drawLabel пишет размер подписи (QA, ux6) — в запись пула, а не в сцену
  const tex = canvasTex(c => drawLabel(c, d)), px = V.labelPx[d.id];
  V.labelPx = keep; return { tex, px };
}
// Наклейка стороны A (B — второе слово двустороннего) кубика t уровня L: из пула или нарисовать. → { tex, key, px }
function texTake(L, t, B){
  const d = B ? L.tiles[t.twin] : dispTile(L, t), key = (B ? 'b' : 'a') + t.id + '|' + texSig(d), pool = TEXP.pools.get(L), e = pool && pool.get(key);
  if (e){ pool.delete(key); if (V.labelPx && e.px !== undefined) V.labelPx[d.id] = e.px; return { tex: e.tex, key, px: e.px }; }
  const r = canvasTex(c => drawLabel(c, d));
  return { tex: r, key, px: V.labelPx ? V.labelPx[d.id] : undefined };
}
function texPut(L, key, tex, px){
  if (!L || !key){ tex.dispose(); return; }
  let pool = TEXP.pools.get(L); if (!pool){ pool = new Map(); TEXP.pools.set(L, pool); }
  const old = pool.get(key); if (old && old.tex !== tex) old.tex.dispose();
  pool.set(key, { tex, px });
}
function texDrop(){ for (const pool of TEXP.pools.values()) for (const e of pool.values()) e.tex.dispose(); TEXP.pools.clear(); }
// Заготовить наклейки уровня L частями по budget мс (в простое: requestIdleCallback, без него — setTimeout); текстура сразу уходит в видеокарту
// (initTexture), чтобы первый кадр уровня её не грузил. Новая заготовка или buildScene прерывают прежнюю. → Promise (готово / прервано).
function texPrep(L, why, budget){
  if (!V.ok || !L || L === V.sceneL) return Promise.resolve(false);
  const list = []; L.tiles.forEach(t => { if (t.host >= 0 || (t.part | 0)) return; list.push([t, false]); if (t.twin >= 0) list.push([t, true]); });
  const job = TEXP.job = { L, i: 0, made: 0, t0: now() }; let pool = TEXP.pools.get(L); if (!pool){ pool = new Map(); TEXP.pools.set(L, pool); }
  return new Promise(res => {
    const step = (dl) => {
      if (TEXP.job !== job){ res(false); return; }
      // кусок — не дольше 12 мс (простой requestIdleCallback бывает до 50 мс: кусок с наклейкой сверх него стал бы длинной задачей)
      const t1 = now(), lim = dl && dl.timeRemaining ? Math.min(12, dl.timeRemaining() - 1) : (budget || 6), left = () => now() - t1 < lim;
      do {
        const [t, B] = list[job.i++], d = B ? L.tiles[t.twin] : dispTile(L, t, {}), key = (B ? 'b' : 'a') + t.id + '|' + texSig(d);
        if (!pool.has(key)){ const r = texDraw(d); try { V.renderer.initTexture(r.tex); } catch (e) {} pool.set(key, r); job.made++; }
      } while (job.i < list.length && left());
      if (job.i < list.length){ later(); return; }
      TEXP.job = null; log('event', 'tex.prep', why + ' level=' + (L.li + 1) + ' made=' + job.made + ' ms=' + Math.round(now() - job.t0)); res(true);
    };
    const later = () => budget ? setTimeout(step, 0) : window.requestIdleCallback ? requestIdleCallback(step, { timeout: 400 }) : setTimeout(step, 30);
    later();
  });
}
function clearScene(){
  stickFadeEnd(); stickRotEnd(false);
  for (const m of V.meshes) if (m) fadeDispose(m.mat);
  if (V.matMyst) fadeDispose(V.matMyst);
  for (const m of V.meshes) if (m){ labFadeEnd(m); V.root.remove(m.g); texPut(V.sceneL, m.texKey, m.tex, m.px); m.mat.dispose(); if (m.ice && m.ice.material !== V.matIce && m.ice.material !== V.matIceGold) m.ice.material.dispose();
    if (m.duo){ fadeDispose(m.duo.matB); texPut(V.sceneL, m.duo.texBKey, m.duo.texB, m.duo.pxB); m.duo.matB.dispose(); } }
  for (const c of V.crateMeshes) if (c) V.root.remove(c.g);
  for (const d of V.debris) V.root.remove(d.m);
  if (V.matMyst){ V.matMyst.map.dispose(); V.matMyst.dispose(); V.matMyst = null; }
  for (const c of V.chains || []) if (!c.broken) c.links.forEach(l => V.root.remove(l));
  for (const f of V.chainFx || []) log('fx.end', 'chain', 'a=' + f.a + ' b=' + f.b);   // уровень пересобран раньше конца разрыва
  for (const q of V.ghosts){ V.root.remove(q.g); q.mat.dispose(); }
  V.ghosts = []; V.glintOn = 0;
  if (V.entryOpen){ V.entryOpen = false; log('fx.end', 'entry', 'cut'); }   // уровень пересобран посреди волны входа
  V.chains = []; V.chainFx = [];
  V.meshes = []; V.crateMeshes = []; V.debris = []; V.pick = []; V.hint = null; V.labelPx = [];
}
// Лаборатория (PRT-26, 29.11): у босса на сцене — только стоящая фигура (V.part = s.stage; вторую собирает partSwap); второе слово
// двустороннего меша не имеет — у клетки грани стороны A с его наклейкой (mat), стороны B — со вторым словом (duo.matB).
function sceneTiles(L){ return L.tiles.filter(t => !(t.host >= 0) && (t.part | 0) === V.part); }
function sceneCrates(L){ return L.crates.filter(c => (c.part | 0) === V.part); }
function buildScene(L){
  if (!V.ok) return;
  clearScene();
  TEXP.job = null; V.sceneL = L;                 // заготовка наклеек прерывается: что готово — берётся из пула, остальное рисуется здесь
  V.part = L.boss && G.s && G.s.L === L ? G.s.stage : 0;
  const TL = sceneTiles(L), CL = sceneCrates(L);
  const xs = [], ys = [], zs = [];
  [...TL, ...CL].forEach(p => { xs.push(p.x); ys.push(p.y); zs.push(p.z); });
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  V.center = new THREE.Vector3(cx, cy, cz);
  // решение 5: широкая фигура — стоя (поворот вида, ядро не меняется); стартовый ракурс — по фигуре уже стоя
  const P0 = [...TL, ...CL].map(p => [p.x - cx, p.y - cy, p.z - cz]), up = uprightTurn(P0, UI_CFG.UPRIGHT_ASPECT);
  let sv = startView(P0.map(p => mulMV(up.M, p))); const MT = transposeM(up.M);
  if (L.spec && L.spec.deep && !sv.flat){   // глубокий уровень: стартовый ракурс, где видны все открытые категории
    const cats = TL.filter(t => t.kind === 'cat' && !t.ice && L.nbr[t.id].some(o => !o))
      .map(t => DIRS.filter((d, k) => !L.nbr[t.id][k]).map(d => mulMV(up.M, d)));
    const dv = deepStartView(cats);
    sv = Object.assign({}, sv, { yaw: dv.yaw, pitch: dv.pitch });
    if (dv.yaw !== CFG.YAW0) log('event', 'deepView', 'yaw=' + dv.yaw.toFixed(2) + ' cats=' + dv.seen + '/' + cats.length + ' (was ' + dv.seen0 + ')');
  }
  V.preM = up.M; V.pre.setFromRotationMatrix(new THREE.Matrix4().set(...up.M[0], 0, ...up.M[1], 0, ...up.M[2], 0, 0, 0, 0, 1));
  V.upAx.fromArray(mulMV(MT, [0, 1, 0])); V.fwdAx.fromArray(mulMV(MT, [0, 0, 1]));
  const cu0 = viewRotInv([0, 1, 0], sv.yaw, sv.pitch);
  V.stick = { top: faceUp([0, 1, 0], cu0), bot: faceUp([0, -1, 0], cu0), side: sideUp(cu0) }; V.stickAt = { yaw: sv.yaw, pitch: sv.pitch };
  V.pan = [0, 0]; V.piv.set(0, 0, 0); V.zoomFit = 1; V.pivFit.set(0, 0, 0); V.camTw = null; G.clothTap = null;
  V.deepLook = !!(L.spec && L.spec.deep);   // глубокий уровень (v3): грани у соседа не рисуются, ядро без наклеек (deepCull)
  if (up.turns) log('event', 'upright', 'axis=' + 'xyz'[up.axis] + ' turns=' + up.turns + ' aspect=' + up.aspect0.toFixed(2) + '→' + up.aspect1.toFixed(2));
  let R = 0;
  // грань «?» — одна на уровень, тем же путём, что обычные (canvasTex → DataTexture); рисуется после загрузки шрифтов
  if (TL.some(t => t.mystery)) V.matMyst = new THREE.MeshStandardMaterial({ map: canvasTex(drawMystery), roughness: 0.6, alphaTest: 0.5 });
  TL.forEach(t => {
    const g = new THREE.Group(), body = new THREE.Mesh(V.geoBody, t.kind === 'cat' ? V.matCat : V.matWord);
    const ta = texTake(L, t, false), tex = ta.tex, mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, alphaTest: 0.5 });
    body.userData.tile = t.id; g.add(body);
    const half = (CFG.CUBE - CFG.GAP) / 2 + 0.004;
    const myst = !!(t.mystery && V.matMyst), faces = [];
    let duo = null;
    if (t.twin >= 0){ const tb = texTake(L, t, true), texB = tb.tex; duo = { a: t.id, b: t.twin, matA: mat, texB, texBKey: tb.key, pxB: tb.px, matB: new THREE.MeshStandardMaterial({ map: texB, roughness: 0.6, alphaTest: 0.5 }) }; }
    DIRS.forEach((d, k) => { const f = new THREE.Mesh(V.geoFace, myst ? V.matMyst : duo && CFG.DUO_B.includes(k) ? duo.matB : mat); faceOrient(f, k);
      f.position.set(DIRS[k][0] * half, DIRS[k][1] * half, DIRS[k][2] * half); f.userData.tile = t.id; f.userData.dir = k; g.add(f); V.pick.push(f); faces.push(f); });
    V.pick.push(body);
    let ice = null;
    if (t.ice){ ice = new THREE.Mesh(V.geoIce, t.kind === 'cat' ? V.matIceGold : V.matIce); ice.userData.tile = t.id; ice.userData.ice = true; g.add(ice); V.pick.push(ice); }
    g.position.set(t.x - cx, t.y - cy, t.z - cz);
    R = Math.max(R, g.position.length());
    g.scale.setScalar(0.001);
    V.root.add(g);
    // plate — пустая плашка этого кубика (версия 13, одна подпись на кубик: labelTick): общий материал на все кубики того же вида
    // (plateMat: слово / категория × обычная / приглушённая / подсказка / красная) — меньше материалов на кадр; lab — грань с подписью
    const plate = UI_CFG.ONE_LABEL ? plateMat(t.kind === 'cat', '', false) : null;   // версия 13.1: без плашек — слово на всех гранях
    V.meshes[t.id] = { g, body, tex, texKey: ta.key, px: ta.px, mat, plate, plateCat: t.kind === 'cat', lab: -1, ice, faces, myst, duo, home: g.position.clone(), born: 0, gone: 0 };   // born — entryBorn; texKey — ключ пула наклеек
  });
  texDrop();                                     // наклейки, не взятые уровнем (прошлый уровень, другие подписи), — освободить
  CL.forEach(c => {
    const g = new THREE.Mesh(V.geoCrate, c.chest ? (c.chest === 2 ? V.matChestG : V.matChest) : V.matCrate);
    g.position.set(c.x - cx, c.y - cy, c.z - cz); g.userData.crate = c.id; g.scale.setScalar(0.001);
    R = Math.max(R, g.position.length());
    V.root.add(g); V.pick.push(g);
    V.crateMeshes[c.id] = { g, home: g.position.clone(), born: 0, gone: 0, chest: c.chest || 0, lit: 0 };
  });
  V.R = R + 0.75;
  V.yaw = V.yaw0 = sv.yaw; V.pitch = V.pitch0 = sv.pitch; V.spin = null; V.zoom = 1;   // плоская фигура (якорь, сердце) — почти анфас (startView)
  V.points = [...V.meshes.filter(Boolean).map(m => m.home), ...V.crateMeshes.filter(Boolean).map(c => c.home)];
  V.occ = new Map(); TL.forEach(t => V.occ.set(pkey(t.x, t.y, t.z), { t: 'tile', i: t.id })); CL.forEach(c => V.occ.set(pkey(c.x, c.y, c.z), { t: 'crate', i: c.id }));
  V.tween = null; V.press = null;
  TL.forEach(t => { if (t.chain > t.id) buildChain(t.id, t.chain); });
  entryBorn(now());                                // звук intro — на входе в игру (gameIn): за меню и карточкой его не слышно
  fitCamera();
  warmUp();
}
// Волна входа: кубики падают снизу вверх по виду (V.upAx — у фигуры «стоя» тоже снизу вверх), от t0; звенья цепей — когда
// легла пара. Время — абсолютное, с G.timeScale.
function entryBorn(t0){
  const all = [...V.meshes, ...V.crateMeshes].filter(Boolean); if (!all.length) return;
  const hs = all.map(m => m.home.dot(V.upAx)), lo = Math.min(...hs), span = (Math.max(...hs) - lo) || 1, ts = G.timeScale;
  const at = (m, extra) => t0 + (60 + (m.home.dot(V.upAx) - lo) / span * CFG.INTRO_MS * 0.6 + extra) / ts;
  V.meshes.forEach((m, id) => { if (m) m.born = at(m, (id % 5) * 22); });
  V.crateMeshes.forEach(c => { if (c) c.born = at(c, 0); });
  for (const c of V.chains) c.born = Math.max(V.meshes[c.a].born, V.meshes[c.b].born) + CFG.DROP_MS / ts;
  V.entryT = t0; V.entryEnd = Math.max(...all.map(m => m.born)) + CFG.DROP_MS / ts;   // последний кубик лёг
}
// Вход заново (F3.14): уровень собран за меню или за карточкой «Новое» и ещё не тронут — на входе в игру фигура падает снова.
function replayEntry(){
  if (!V.ok || !G.s) return;
  entryBorn(now()); Sfx.play('intro'); V.entryOpen = true; log('fx.start', 'entry', 'replay');   // fx.end — updateScene, когда лёг последний
}
// Цепь между кубиками a и b: на КАЖДОЙ общей открытой стороне пары (у обоих нет соседа по этой нормали на старте) —
// свой набор из 5 золотых звеньев вдоль шва, чуть над гранью (CFG.CHAIN_LIFT). Фигура крутится свободно: с какой стороны
// ни смотри на пару, цепь видна. Звенья чередуются: плашмя и ребром. Все наборы пары — одна цепь (c.links), рвутся разом.
function buildChain(a, b){
  const A = G.s.L.tiles[a], B = G.s.L.tiles[b], ax = [B.x - A.x, B.y - A.y, B.z - A.z], links = [];
  for (const d of DIRS){
    if (d[0] * ax[0] + d[1] * ax[1] + d[2] * ax[2] !== 0) continue;
    if (V.occ.has(pkey(A.x + d[0], A.y + d[1], A.z + d[2])) || V.occ.has(pkey(B.x + d[0], B.y + d[1], B.z + d[2]))) continue;
    chainSide(a, b, ax, d, links);
  }
  if (links.length) V.chains.push({ a, b, links, sides: links.length / 5, broken: false, born: 0 });   // born — entryBorn
}
// Один набор звеньев по стороне side; нормаль стороны — в userData.n (по ней звенья разлетаются при разрыве).
function chainSide(a, b, ax, side, links, reuse){
  const u = new THREE.Vector3(...ax), n = new THREE.Vector3(...side), w = new THREE.Vector3().crossVectors(u, n);
  const mid = V.meshes[a].home.clone().add(V.meshes[b].home).multiplyScalar(0.5).addScaledVector(n, (CFG.CUBE - CFG.GAP) / 2 + CFG.CHAIN_LIFT);
  // «верх» подписи на этой грани (faceBasis: поворот стоя и верхи V.stick). Цепь вдоль строки — к низу грани.
  const up = new THREE.Vector3().fromArray(faceBasis(side, V.preM, V.stick).up);
  const along = Math.abs(u.dot(up)) < 0.5, step = along ? CFG.CHAIN_STEP : CFG.CHAIN_STEP * 0.8;
  // у пары с картинкой (Picto; в Word — слово-картинка) цепь не ложится поверх картинки (U14): вдоль строки — к низу грани,
  // поперёк — вбок, к правому краю, на UI_CFG.CHAIN_EDGE_PIC от центра. У слов поперечная цепь идёт между буквами, как была.
  const T = G.s.L.tiles, pic = EMOJI.mode !== 'text' && !!(T[a].emoji || T[b].emoji);
  if (along) mid.addScaledVector(up, -(pic ? UI_CFG.CHAIN_EDGE_PIC : CFG.CHAIN_DROP));
  else if (pic) mid.addScaledVector(new THREE.Vector3().crossVectors(up, n), UI_CFG.CHAIN_EDGE_PIC);
  const mtx = new THREE.Matrix4();
  for (let k = 0; k < 5; k++){
    const l = reuse ? reuse[k] : new THREE.Mesh(V.geoLink, V.matChain), nr = k % 2 ? w : n;   // нормаль кольца: плашмя — наружу, ребром — поперёк
    mtx.makeBasis(u, new THREE.Vector3().crossVectors(nr, u), nr); l.quaternion.setFromRotationMatrix(mtx);
    l.position.copy(mid).addScaledVector(u, (k - 2) * step);
    l.userData.home = l.position.clone(); l.userData.n = n; l.userData.side = side;
    if (!reuse){ l.scale.set(CFG.CHAIN_OVAL, 1, 1); V.root.add(l); links.push(l); }
  }
}
// Подписи верхних/нижних граней повернулись (U11) — цепи на этих гранях снова у низа подписи (наборы по 5 звеньев).
function chainRelayout(){
  if (!G.s) return;
  for (const c of V.chains){
    if (c.broken) continue;
    const A = G.s.L.tiles[c.a], B = G.s.L.tiles[c.b], ax = [B.x - A.x, B.y - A.y, B.z - A.z];
    for (let i = 0; i < c.links.length; i += 5){ const side = c.links[i].userData.side; if (mulMV(V.preM, side)[1] !== 0) chainSide(c.a, c.b, ax, side, null, c.links.slice(i, i + 5)); }
  }
}
// Цепь рвётся: звенья всех наборов пары разлетаются наружу (каждое — по нормали своей стороны), как осколки ящика;
// звук и запись в журнал — один раз на пару.
function breakChain(a, b){
  const c = V.chains.find(x => (x.a === a && x.b === b) || (x.a === b && x.b === a)); if (!c || c.broken) return;
  c.broken = true;
  const r = mulberry32(a * 97 + b * 13), t = now();
  for (const l of c.links)
    V.debris.push({ m: l, t, p0: l.position.clone(), v: l.userData.n.clone().multiplyScalar(2.2).add(new THREE.Vector3((r() - 0.5) * 4, 1.5 + r() * 2.5, (r() - 0.5) * 4)), w: new THREE.Vector3(r() * 9, r() * 9, r() * 9) });
  V.chainFx.push({ a: c.a, b: c.b, end: t + 900 });
  Sfx.play('chain'); haptic('chain'); log('fx.start', 'chain', 'a=' + c.a + ' b=' + c.b + ' sides=' + c.sides);
}
// Кубик пары ушёл не ходом по цепи (магнит забрал одного) — цепь рвётся тем же эффектом, второй остаётся обычным кубиком.
function sweepChains(){ if (G.s) for (const c of V.chains || []) if (!c.broken && (!G.s.alive[c.a] || !G.s.alive[c.b])) breakChain(c.a, c.b); }
// Прогрев (F3.16, урок lesson-threejs-first-draw-warmup): compile собирает только шейдеры, а буферы геометрии и состояния
// конвейера готовятся при первой отрисовке — в кадре первого ящика, льда, цепи, финала. Поэтому при сборке уровня один кадр
// рисуется со всем, что появится позже (осколки, звено, оболочки льда, силуэт финала, подсветки), в масштабе 0.001 в центре
// фигуры; группа временная — ничьих позиций и масштабов не трогаем. Следующий кадр — уже без неё.
function warmGroup(){
  const pairs = [[V.geoDebris, V.matDebris], [V.geoDebris, V.matIceShard], [V.geoLink, V.matChain], [V.geoIce, V.matIce], [V.geoIce, V.matIceGold],
    [V.geoBody, V.matGhost], [V.geoBody, V.matGhostCrate], [V.geoBody, V.matLose], [V.geoBody, V.matHint], [V.geoBody, V.matHintSoft], [V.geoBody, V.matCatIce],
    [V.geoBody, V.matMystBody], [V.geoCrate, V.matCrate], [V.geoBody, V.matWordIce]];
  const g = new THREE.Group();
  for (const [geo, mat] of pairs){ const m = new THREE.Mesh(geo, mat); m.scale.setScalar(0.001); g.add(m); }
  return { g, n: pairs.length };
}
function warmUp(){
  if (!V.ok || V.warmLater) return;       // на старте прогрев откладывается до ready (warmUpLater)
  const t0 = now(), { g, n } = warmGroup();
  V.root.add(g);
  try { V.renderer.compile(V.scene, V.cam); V.renderer.render(V.scene, V.cam); } catch (e) {}
  V.root.remove(g);
  log('event', 'warmup', 'meshes=' + n + ' ms=' + Math.round(now() - t0));
}
// То же после ready: шейдеры собираются параллельно (compileAsync), отрисовка — отдельной задачей.
// Компилируется только группа прогрева (общие материалы эффектов) со светом сцены — compileAsync(g, cam, scene): если вся сцена, то
// смена уровня во время прогрева освобождает материалы кубиков, и опрос three.js падает на program.isReady() (необработанная ошибка
// страницы, прогрев не завершается; 27.11, кадры на SwiftShader без KHR_parallel_shader_compile). Кубики уровня собраны до ready.
async function warmUpLater(){
  if (!V.ok) { V.warmLater = false; return; }
  const t0 = now(), { g, n } = warmGroup();
  V.root.add(g);
  try { if (V.renderer.compileAsync) await V.renderer.compileAsync(g, V.cam, V.scene); else V.renderer.compile(g, V.cam, V.scene); } catch (e) {}
  await yieldTask();
  try { V.renderer.render(V.scene, V.cam); } catch (e) {}
  V.root.remove(g); V.warmLater = false;
  log('event', 'warmup', 'meshes=' + n + ' ms=' + Math.round(now() - t0) + ' late');
}
function fitCamera(){
  if (!V.ok) return;
  const r = $('game').getBoundingClientRect(); if (!r.width || !r.height) return;
  const DPR = dprNow();
  V.renderer.setPixelRatio(DPR); V.renderer.setSize(r.width, r.height, false); V.gw = r.width; V.gh = r.height; V.shadowKey = '';
  V.cam.aspect = r.width / r.height;
  const vf = CFG.FOV * Math.PI / 180, tv = Math.tan(vf / 2), th = tv * V.cam.aspect;
  // Дистанция по фактической проекции при стартовом повороте: каждый кубик (центр ± полкубика) попадает в кадр с запасом FIT.
  const q = rootQ(V.yaw0 || CFG.YAW0, V.pitch0 || CFG.PITCH0, new THREE.Quaternion());
  let need = 1, h = UI_CFG.CAM_PAD;
  for (const p of (V.points || [])){
    const v = p.clone().applyQuaternion(q);
    need = Math.max(need, (Math.abs(v.x) + h) / (th * CFG.FIT) + v.z + h, (Math.abs(v.y) + h) / (tv * CFG.FIT) + v.z + h);
  }
  V.dist = need;
  V.cam.position.set(0, 0, V.dist / V.zoom); V.cam.lookAt(0, 0, 0);
  V.cam.near = 0.1; V.cam.far = V.dist * 4; V.cam.updateProjectionMatrix();
}
const easeInOut = (k) => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
function applyRotation(){
  if (V.tween){           // доворот к подсказке — от абсолютного времени
    const k = Math.min(1, (now() - V.tween.t) / ((V.tween.ms || CFG.FOCUS_MS) / G.timeScale)), e = easeInOut(k);
    V.yaw = V.tween.y0 + (V.tween.y1 - V.tween.y0) * e; V.pitch = V.tween.p0 + (V.tween.p1 - V.tween.p0) * e;
    if (k >= 1){ const nm = V.tween.name; if (nm) log('fx.end', nm); V.tween = null; stickerUpdate(nm || 'tween'); }   // после доворота — подписи сверху прямо (U11)
  }
  if (V.spin){            // инерция после отпускания — замкнутая формула от абсолютного времени
    const dt = (now() - V.spin.t) / 1000, k = CFG.INERTIA_K, f = (1 - Math.exp(-k * dt)) / k;
    V.yaw = V.spin.yaw + V.spin.vy * f; V.pitch = clampPitch(V.spin.pitch + V.spin.vp * f);
    if (dt > UI_CFG.SPIN_END_S) V.spin = null;
  }
  rootQ(V.yaw, V.pitch, V.root.quaternion);
  camTick();
  placeRoot();
}
// Твин масштаба, сдвига и центра вращения (подгонка по живым, двойной тап) — от абсолютного времени.
function camTick(){
  const c = V.camTw; if (!c) return;
  const k = Math.min(1, (now() - c.t) / (c.ms / G.timeScale)), e = easeInOut(k), p1 = c.pan1 || [0, 0];   // pan1 — куда сдвиг (по умолчанию сброс)
  V.zoom = c.z0 + (c.z1 - c.z0) * e; V.pan = [c.pan0[0] + (p1[0] - c.pan0[0]) * e, c.pan0[1] + (p1[1] - c.pan0[1]) * e]; V.piv.lerpVectors(c.piv0, c.piv1, e);
  if (k >= 1){
    V.camTw = null;
    if (c.name === 'camFit'){ V.zoomFit = c.z1; V.pivFit.copy(c.piv1); }   // подгонка дошла — домой (camHome) к ней; щипок посреди отменяет
    log('fx.end', c.name, 'zoom=' + V.zoom.toFixed(2));
  }
}
// Наклон: при CFG.PITCH_FREE предела нет — угол приводится к (−π, π] (доворот к цели и возврат идут коротким путём); иначе ±PITCH_MAX.
const clampPitch = (p) => CFG.PITCH_FREE ? p - 2 * Math.PI * Math.ceil((p - Math.PI) / (2 * Math.PI)) : Math.max(-CFG.PITCH_MAX, Math.min(CFG.PITCH_MAX, p));
const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
// Кубик-виновник проигрыша в момент t: пока его фишка летит к лотку и обратно — спрятан; вернулась — дважды вспыхивает
// красным (LOSE_FLASH_MS, с таким же промежутком) и трясётся с затухающей амплитудой LOSE_SHAKE_M; под окном — покачивается.
function loseFx(t){
  const b = G.loseBeat, U = UI_CFG, wob = Math.sin(t / 30) * U.LOSE_WOBBLE_M;
  if (!b) return { dx: wob, red: false, hide: false };
  const back = U.LOSE_FLY_MS + U.LOSE_BOUNCE_MS, rest = U.LOSE_BEAT_MS - back, f = (t - b.t0) * G.timeScale - back, F = U.LOSE_FLASH_MS;
  if (f >= rest) return { dx: REDUCED ? 0 : wob, red: false, hide: false };
  return { dx: f < 0 || REDUCED ? 0 : Math.sin(t / 30) * U.LOSE_SHAKE_M * (1 - f / rest), red: f >= 0 && (f < F || (f >= 2 * F && f < 3 * F)), hide: f < 0 && !!b.chip };
}

// --- лаборатория геймплея (PRT-26, 29.11): двусторонний кубик. Меш — один на клетку (V.meshes[клетка]); второе слово (tile.host) — тот
// же меш. Пока на кубике оба слова, точка элемента на экране — центр его лучшей открытой грани своей стороны (рука, кольцо Hint, луч
// видимости попадают в нужную сторону); pickAt по грани (или точке корпуса) отдаёт элемент стороны. ---
function cellId(id){ const t = G.s && id >= 0 && G.s.L.tiles[id]; return t && t.host >= 0 ? t.host : id; }
function cellAlive(id){ return !!G.s && id >= 0 && cellOn(G.s, cellId(id)); }
// Грани стороны элемента id, пока второе слово на кубике (иначе null — кубик целиком одно слово).
function duoDirs(id){ if (!G.s || !G.s.L.duoN || duoOther(G.s, id) < 0) return null; return G.s.L.tiles[id].host >= 0 ? CFG.DUO_B : CFG.DUO_A; }
// Открытая грань стороны, больше всего смотрящая на камеру (−1 — открытых нет).
function duoFace(id){
  const dirs = duoDirs(id); if (!dirs) return -1;
  const nb = G.s.L.nbr[cellId(id)], open = dirs.filter(k => { const o = nb[k]; return !o || (o.t === 'tile' ? !cellOn(G.s, o.i) : !G.s.crate[o.i]); });
  let best = -1, bz = -Infinity; for (const k of open){ const z = viewZ(DIRS[k], V.yaw, V.pitch); if (z > bz){ bz = z; best = k; } }
  return best;
}
// Экранная позиция кубика в координатах #frame (у стороны двустороннего — центр её лучшей грани).
function tileScreen(id){
  const m = V.meshes[cellId(id)], fr = $('frame').getBoundingClientRect(), gr = $('game').getBoundingClientRect();
  if (!m || !V.ok) return { x: gr.left - fr.left + gr.width / 2, y: gr.top - fr.top + gr.height / 2, s: 60 };
  V.root.updateMatrixWorld(true);
  const p = new THREE.Vector3().setFromMatrixPosition(m.g.matrixWorld), q = p.clone(), k = m.duo ? duoFace(id) : -1;
  if (k >= 0){ const f = m.faces[k]; q.setFromMatrixPosition(f.matrixWorld); }
  q.project(V.cam);
  const d = V.cam.position.distanceTo(p), px = (gr.height / 2) / Math.tan(CFG.FOV * Math.PI / 360) / d;
  return { x: gr.left - fr.left + (q.x + 1) / 2 * gr.width, y: gr.top - fr.top + (1 - q.y) / 2 * gr.height, s: px * 0.9 * (k >= 0 ? UI_CFG.DUO_FACE_S : 1) };
}
// Кубик уходит с поля; у двустороннего, на котором осталось второе слово, — переворот (duoFlip) вместо исчезновения.
function popTile(id, delay){
  const m = V.meshes[cellId(id)]; if (!m || m.gone) return;
  if (m.duo && G.s && cellOn(G.s, cellId(id))){ duoFlip(m, cellId(id), delay); return; }
  m.gone = now() + (delay || 0);
  // вес хода (версия 13, аудит D1): соседи вздрагивают на JOLT_AMP и оседают за JOLT_MS, в точке кубика — короткая пыль
  const c = cellId(id), nb = G.s && G.s.L.nbr[c];
  if (nb) for (const o of nb){ if (o && o.t === 'tile' && V.meshes[o.i]) V.meshes[o.i].jolt = m.gone; else if (o && o.t === 'crate' && V.crateMeshes[o.i]) V.crateMeshes[o.i].jolt = m.gone; }
  if (G.screen === 'game'){ const p = tileScreen(c); dust(p.x, p.y + p.s * 0.15, p.s, m.gone); }
}
// Переворот двустороннего: через delay кубик за DUO_FLIP_MS поворачивается на 180° вокруг вертикали вида; грани, ушедшие от камеры,
// сразу получают наклейку оставшегося слова, на середине — все (tickFlip). Звук flip, журнал fx flip.
function duoFlip(m, id, delay){
  if (m.flip && !m.flipDone) return;
  const keep = G.s.alive[m.duo.a] ? m.duo.a : m.duo.b;
  m.duo.keep = keep; m.duo.keepMat = keep === m.duo.a ? m.duo.matA : m.duo.matB;
  m.flip = now() + (delay || 0); m.flipDone = false; m.flipOn = false;
  Sfx.play('flip', undefined, delay || 0);
}
function tickFlip(m, id, t){
  if (t < m.flip) return;
  if (!m.flipOn){ m.flipOn = true; log('fx.start', 'flip', 'tile=' + id + ' keep=' + m.duo.keep + ' ' + G.s.L.tiles[m.duo.keep].label); }
  const k = Math.min(1, (t - m.flip) / (UI_CFG.DUO_FLIP_MS / G.timeScale)), to = m.duo.keepMat;
  m.revA = Math.PI * easeInOut(k); m.g.quaternion.setFromAxisAngle(V.upAx, m.revA);
  _q.copy(V.root.quaternion).multiply(m.g.quaternion);
  for (const f of m.faces) if (f.material !== to){ const d = DIRS[f.userData.dir]; if (k >= 0.5 || _nrm.set(d[0], d[1], d[2]).applyQuaternion(_q).z < -0.15){ f.material = to; if (faceSideD(f.userData.dir) !== 0) f.rotateZ(Math.PI); } }
  if (k >= 1){ m.flipDone = true; m.revA = 0; m.g.quaternion.identity(); m.mat = to; for (const f of m.faces){ f.material = to; faceOrient(f, f.userData.dir); } log('fx.end', 'flip', 'tile=' + id); }
}
// Примерить ракурс: корень на (yaw, pitch), fn(), вернуть как было (лучи pickAt идут по матрицам корня).
function viewAt(yaw, pitch, fn){
  const q0 = V.root.quaternion.clone(), p0 = V.root.position.clone();
  rootQ(yaw, pitch, V.root.quaternion); placeRoot(); V.root.updateMatrixWorld(true);
  try { return fn(); } finally { V.root.quaternion.copy(q0); V.root.position.copy(p0); V.root.updateMatrixWorld(true); }
}
// z вектора v (нормали грани или точки фигуры) в системе камеры при ракурсе (yaw, pitch): 1 — смотрит прямо на камеру.
const _fq = new THREE.Quaternion(), _fv = new THREE.Vector3();
function viewZ(v, yaw, pitch){ return _fv.set(v[0], v[1], v[2]).applyQuaternion(rootQ(yaw, pitch, _fq)).z; }
// Доворот фигуры к кубику (F3.4, T3.2). Нужен, если лучшая открытая грань (луч по нормали не упирается в соседа) смотрит
// на камеру хуже UI_CFG.FOCUS_FACING или кубик не виден (isTileVisible: луч в центр проекции или в кончик пальца руки
// попадает в другой кубик или мимо).
// Ракурсы примеряются (viewAt): к боковой грани — yaw грани + сдвиги FOCUS_YAW_TRY, наклон текущий (в пределах
// FOCUS_PITCH_SIDE) или FOCUS_PITCH_ALT; к верхней/нижней — наклон ±FOCUS_PITCH_TOP (в обучении ±TUTOR_PITCH_MAX), yaw —
// ближайший 2πk ± FOCUS_TOP_YAW (подписи стоят прямо).
// Берётся первый, где грань смотрит на камеру и кубик виден; нет такого — где кубик виден лучше (больше из 9 точек).
// → true, если поворот начат.
function focusTile(id){
  if (!V.ok || !G.s || !V.meshes[cellId(id)]) return false;
  const U = UI_CFG, t = G.s.L.tiles[id], own = cellId(id), side = duoDirs(id);   // двусторонний — только грани своей стороны
  const blocked = (x, y, z) => { const o = V.occ.get(pkey(x, y, z)); return !!o && (o.t === 'tile' ? (o.i !== own && cellOn(G.s, o.i)) : G.s.crate[o.i]); };
  const faces = DIRS.filter((d, j) => { if (side && !side.includes(j)) return false; for (let k = 1; k <= CFG.FOCUS_RAY; k++) if (blocked(t.x + d[0] * k, t.y + d[1] * k, t.z + d[2] * k)) return false; return true; });
  if (!faces.length) return false;
  const zNow = Math.max(...faces.map(d => viewZ(d, V.yaw, V.pitch)));
  if (zNow >= U.FOCUS_FACING && isTileVisible(id)) return false;
  const near = (y) => { while (y - V.yaw > Math.PI) y -= Math.PI * 2; while (y - V.yaw < -Math.PI) y += Math.PI * 2; return y; };
  const tilt = (p) => G.tutor ? Math.max(-U.TUTOR_PITCH_MAX, Math.min(U.TUTOR_PITCH_MAX, p)) : p;   // в обучении — без вида сверху (T3.3)
  const views = [];
  faces.sort((a, b) => viewZ(b, V.yaw, V.pitch) - viewZ(a, V.yaw, V.pitch));
  for (const d of faces){
    const dD = mulMV(V.preM, d);                                    // грань в координатах вида (фигура может стоять — решение 5)
    if (dD[1] === 0){
      const y0 = Math.atan2(-dD[0], dD[2]), p0 = Math.max(U.FOCUS_PITCH_SIDE[0], Math.min(U.FOCUS_PITCH_SIDE[1], V.pitch));
      for (const dy of U.FOCUS_YAW_TRY) for (const p of [p0, U.FOCUS_PITCH_ALT]) views.push({ d, y: near(y0 + dy), p: tilt(p) });
    } else {
      const p = tilt(dD[1] > 0 ? U.FOCUS_PITCH_TOP : -U.FOCUS_PITCH_TOP);
      for (const off of [U.FOCUS_TOP_YAW, -U.FOCUS_TOP_YAW]) views.push({ d, y: uprightYaw(V.yaw, off), p });
    }
  }
  let pick = views.find(v => viewZ(v.d, v.y, v.p) >= U.FOCUS_FACING && viewAt(v.y, v.p, () => isTileVisible(id))), part = false;
  if (!pick){ let bn = -1; part = true; for (const v of views){ const n = viewAt(v.y, v.p, () => tileSeen(id)); if (n > bn){ bn = n; pick = v; } } }
  if (!pick) return false;
  V.spin = null; V.tween = { t: now(), y0: V.yaw, p0: V.pitch, y1: pick.y, p1: pick.p, name: 'focus' };
  log('fx.start', 'focus', 'tile=' + id + (part ? ' partial' : ''));
  return true;
}
// В какую сторону крутить yaw, чтобы кубик id шёл к камере: +1 / −1 (для свайпа руки и доворота подмигивания).
function turnDir(id){
  const m = V.meshes[cellId(id)], a = UI_CFG.WINK_NUDGE_RAD; if (!V.ok || !m) return 1;
  const h = [m.home.x, m.home.y, m.home.z];
  return viewZ(h, V.yaw + a, V.pitch) >= viewZ(h, V.yaw - a, V.pitch) ? 1 : -1;
}
// Подмигивание без видимых годных кубиков (F3.5): фигура за WINK_NUDGE_MS доворачивается на WINK_NUDGE_RAD к цели.
function nudgeToward(id){
  if (!V.ok || !V.meshes[cellId(id)]) return false;
  const U = UI_CFG, dir = turnDir(id);
  V.spin = null; V.tween = { t: now(), y0: V.yaw, p0: V.pitch, y1: V.yaw + dir * U.WINK_NUDGE_RAD, p1: V.pitch, ms: U.WINK_NUDGE_MS, name: 'nudge' };
  log('fx.start', 'nudge', 'tile=' + id + ' dir=' + dir);
  return true;
}
// Конец обучения: плавно (UI_CFG.CAM_RETURN_MS) вернуть стартовый ракурс уровня, а не оставлять ракурс последнего доворота.
function camReturn(){
  if (!V.ok) return;
  let y1 = V.yaw0;
  while (y1 - V.yaw > Math.PI) y1 -= Math.PI * 2;
  while (y1 - V.yaw < -Math.PI) y1 += Math.PI * 2;
  V.spin = null; V.tween = { t: now(), y0: V.yaw, p0: V.pitch, y1, p1: V.pitch0, ms: UI_CFG.CAM_RETURN_MS, name: 'camReturn' };
  log('fx.start', 'camReturn');
}
// Сколько из девяти экранных точек кубика (центр и ±0,3 размера) попадают лучом в него же, а не в соседа и не мимо поля:
// 0 — не виден, 1 — видна хоть кромка, 9 — смотрит на камеру целиком. Без 3D — 9. need — остановиться, набрав столько.
function tileSeen(id, need){
  if (!V.ok || !V.meshes[cellId(id)]) return 9;
  const p = tileScreen(id), d = p.s * 0.3, offs = [0, -d, d];
  let n = 0;
  for (const dx of offs) for (const dy of offs) if (rayHits(id, p.x + dx, p.y + dy) && ++n >= (need || 9)) return n;
  return n;
}
// Точка (x, y) в координатах #frame лежит на поле, и луч в неё попадает в кубик id (а не в соседа и не мимо).
function rayHits(id, x, y){
  const fr = $('frame').getBoundingClientRect(), r = $('cv').getBoundingClientRect(), cx = x + fr.left, cy = y + fr.top;
  if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return false;
  const hit = pickAt(cx, cy); return !!hit && hit.tile === id;
}
// Сдвиг кончика пальца от центра кубика (доли экранного размера): вниз на HAND_TIP_DY; у кубика-категории со значком
// признака (значок под ленточкой) — вправо-вниз на HAND_TIP_ICON, значок не закрыт.
function tipOffset(id){ const t = G.s && G.s.L.tiles[id]; return traitIcon(t) ? UI_CFG.HAND_TIP_ICON : [0, UI_CFG.HAND_TIP_DY]; }
// Куда рука ставит кончик пальца (координаты #frame): центр кубика + tipOffset × его экранный размер.
function handPoint(id){ const q = tileScreen(id), o = tipOffset(id); return { x: q.x + q.s * o[0], y: q.y + q.s * o[1], s: q.s }; }
// Кубик виден с камеры: не меньше need (по умолчанию 1) точек из девяти (tileSeen).
function tileVisible(id, need){ need = need || 1; return tileSeen(id, need) >= need; }
// Кубик виден под рукой (T3.2): лучи в центр его проекции и в кончик пальца руки (handPoint: центр + tipOffset) попадают
// в него же — тап по руке придётся в цель.
function isTileVisible(id){
  if (!V.ok || !V.meshes[cellId(id)]) return true;
  const q = tileScreen(id), o = tipOffset(id);
  return rayHits(id, q.x, q.y) && rayHits(id, q.x + q.s * o[0], q.y + q.s * o[1]);
}
// Вращение учим по ситуации (T3.4): пока разовая подсказка «Drag to spin» не засчитана — когда подсказка (обучение, Hint,
// подмигивание, ревайв) выбрала кубик, которого с камеры не видно, — тост и рука «свайп» по полю в сторону цели (T3.2).
// short — свайп один круг (после него покажется рука над целью, например после ревайва).
function spinCheck(id, short){
  if (G.save.seen.spin || id < 0 || tileVisible(id)) return;
  log('event', 'spin.needed', 'tile=' + id);
  onceToast('spin', 'Drag to spin \u2014 more cubes behind!');
  const U = UI_CFG; if (now() - (G.spinHandAt || -Infinity) < U.HAND_SPIN_GAP_MS / G.timeScale) return;
  G.spinHandAt = now();
  const gr = $('game').getBoundingClientRect(), fr = $('frame').getBoundingClientRect();
  // в обучении и на первом ходе фигура доворачивается сама, а рука нужна над целью — свайп один круг, иначе HAND_SPIN_MS
  const ms = G.tutor || G.guide || short ? U.HAND_SWIPE_MS : U.HAND_SPIN_MS;
  Pointer.show({ x: gr.left - fr.left + gr.width / 2, y: gr.top - fr.top + gr.height * U.HAND_SWIPE_Y }, 'swipe', { ms, dir: turnDir(id), why: 'spin' });
}
// --- подписи верхних и нижних граней к верху экрана (U11): на отпускании драга (по ракурсу, где остановится инерция), после
// доворота и при сборке уровня верх подписи выбирается заново (faceUp, шаг 90°, гистерезис STICK_HYST). Сменился — у живых
// кубиков наклейки этих граней поворачиваются. Версия 13.2 (STICK_ANIM 'rotate'): наклейка поворачивается в плоскости грани
// кратчайшим путём за STICK_ROT_MS с дотягом STICK_ROT_OVER — только кватернион и масштаб уже существующих мешей, один угол на
// направление грани для всех кубиков (stickRotStart / stickRotApply); новая смена во время поворота продолжает от текущего угла.
// Запасной путь ('fade', а также pfSdk.gpu.safe — как раньше): старая гаснет, новая проявляется за STICK_FADE_MS (копии материала
// наклейки с прозрачностью, своя пара на материал). reduced motion и не игровой экран — сразу. Кубик, открывающий загадку,
// доворачивается в конце.
const FADE = new WeakMap();
function fadeMats(src){
  let p = FADE.get(src);
  if (!p){ const mk = () => { const m = src.clone(); m.transparent = true; m.alphaTest = 0.01; m.depthWrite = false; return m; }; p = { in: mk(), out: mk() }; FADE.set(src, p); }
  for (const m of [p.in, p.out]){ m.color.copy(src.color); m.emissive.copy(src.emissive); m.emissiveIntensity = src.emissiveIntensity; }
  p.in.opacity = 0; p.out.opacity = 1;
  return p;
}
function fadeDispose(src){ const p = FADE.get(src); if (p){ p.in.dispose(); p.out.dispose(); FADE.delete(src); } }
const sameV = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
function stickerUpdate(why, yaw, pitch, instant){
  if (!V.ok || !G.s || !V.meshes.length) return false;
  const cu = viewRotInv([0, 1, 0], yaw === undefined ? V.yaw : yaw, pitch === undefined ? V.pitch : pitch);
  const top = faceUp([0, 1, 0], cu, V.stick.top), bot = faceUp([0, -1, 0], cu, V.stick.bot), side = sideUp(cu, V.stick.side), ch = [];
  if (!sameV(top, V.stick.top)) ch.push(1);
  if (!sameV(bot, V.stick.bot)) ch.push(-1);
  if (side !== (V.stick.side === -1 ? -1 : 1)) ch.push(0);   // фигуру перевернули — подписи боковых граней тоже (PITCH_FREE)
  if (!ch.length) return false;
  const mode = instant || REDUCED || G.screen !== 'game' ? 'now' : UI_CFG.STICK_ANIM === 'fade' || gpuSafe() ? 'fade' : 'rotate';
  stickFadeEnd();
  if (mode !== 'rotate') stickRotEnd(true);
  const prev = V.stick, from = V.stickAt || { yaw: V.yaw, pitch: V.pitch };
  V.stick = { top, bot, side };
  V.stickAt = { yaw: yaw === undefined ? V.yaw : yaw, pitch: pitch === undefined ? V.pitch : pitch };
  if (mode === 'rotate'){
    stickRotStart(why, prev, ch, from, V.stickAt);
    chainRelayout();
    log('event', 'stickers', why + ' top=' + top.join(',') + ' bot=' + bot.join(',') + ' side=' + side);
    return true;
  }
  const fade = mode === 'fade', faded = [];
  V.meshes.forEach((m) => {
    if (!m || !m.g.visible || m.gone || (m.reveal && !m.revealDone)) return;
    for (const f of m.faces){
      if (!ch.includes(faceSideD(f.userData.dir))) continue;
      if (fade && f.visible){   // грань у соседа (deepCull) не видна — без призрака кроссфейда
        const src = f.material, fm = fadeMats(src), gh = new THREE.Mesh(V.geoFace, fm.out);
        gh.position.copy(f.position); gh.quaternion.copy(f.quaternion); m.g.add(gh);
        f.material = fm.in; faded.push({ f, gh, src });
      }
      faceOrient(f, f.userData.dir);
    }
  });
  chainRelayout();
  if (faded.length){ V.stickFade = { t: now(), faded, mats: [...new Set(faded.map(x => x.src))] }; log('fx.start', 'stickers', why + ' faces=' + faded.length); }
  log('event', 'stickers', why + ' top=' + top.join(',') + ' bot=' + bot.join(',') + ' side=' + side);
  return true;
}
// Поворот подписей (версия 13.2). V.stickRot = { dirs: [6 × { t, p0 } | null], ms: Set кубиков }: у направления грани k наклейка
// показана с отклонением φ(t) = p0 · (1 − stickEase(доли времени)) от своего верха — кватернион faceQuat(k) · Rz(φ) и масштаб stickFit
// (скруглённые углы плашки не вылезают за ребро на 45°), общие для всех кубиков. Смена во время поворота: p0 = stickRetarget(φ сейчас,
// угол между прежним и новым верхом) — с того же угла на экране, кратчайшим путём.
const _srQ = [0, 1, 2, 3, 4, 5].map(() => new THREE.Quaternion()), _srZ = new THREE.Quaternion(), _srAx = new THREE.Vector3(0, 0, 1), _srS = [1, 1, 1, 1, 1, 1], _srOn = [];
const STICK_PLATE = { inset: 8 / 256, rr: 34 / 256 };   // плашка наклейки (drawLabel / drawPlate): отступ и радиус скругления — доли стороны
function stickRotPhi(d, t){ const x = (t - d.t) * G.timeScale / UI_CFG.STICK_ROT_MS; return x >= 1 ? 0 : d.p0 * (1 - stickEase(x)); }
function stickRotStart(why, prev, ch, from, to){
  const t = now();
  // путь вида от ракурса, где верх выбирался прошлый раз, к нынешнему — шагами ≤ 0,3 рад: куда ушёл экранный верх (upTrack)
  const steps = Math.min(64, 1 + Math.ceil(Math.max(Math.abs(to.yaw - from.yaw), Math.abs(to.pitch - from.pitch)) / 0.3)), cus = [];
  for (let i = 0; i <= steps; i++) cus.push(viewRotInv([0, 1, 0], from.yaw + (to.yaw - from.yaw) * i / steps, from.pitch + (to.pitch - from.pitch) * i / steps));
  let R = V.stickRot;
  if (R) log('fx.end', 'stickers', 'retarget');
  else R = V.stickRot = { dirs: [null, null, null, null, null, null], ms: new Set() };
  const turns = [];
  for (let k = 0; k < 6; k++){
    if (!ch.includes(faceSideD(k))) continue;
    const d = R.dirs[k], cur = d ? stickRotPhi(d, t) : 0;
    const turn = stickTurn(faceBasis(DIRS[k], V.preM, prev).up, faceBasis(DIRS[k], V.preM, V.stick).up, DIRS[k]);
    const psi = upTrack(mulMV(V.preM, DIRS[k]), cus);   // полоборота — в сторону ухода экранного верха (подпись идёт к −p0)
    R.dirs[k] = { t, p0: stickRetarget(cur, turn, Math.abs(psi) > 1e-3 ? -psi : (cur || 1)) };
    turns.push(k + ':' + Math.round(R.dirs[k].p0 * 180 / Math.PI));
  }
  let n = 0;
  V.meshes.forEach((m) => {
    if (!m || !m.g.visible || m.gone || (m.reveal && !m.revealDone)) return;
    R.ms.add(m);
    for (const f of m.faces) if (R.dirs[f.userData.dir] && f.visible) n++;
  });
  stickRotApply(t);
  log('fx.start', 'stickers', why + ' rot faces=' + n + ' deg=' + turns.join(','));
}
function stickRotApply(t){
  const R = V.stickRot; if (!R) return;
  const half = (CFG.CUBE - CFG.GAP) / 2;
  let live = false;
  _srOn.length = 0;
  for (let k = 0; k < 6; k++){
    const d = R.dirs[k]; if (!d) continue;
    const phi = stickRotPhi(d, t);
    if (phi === 0) R.dirs[k] = null; else live = true;
    faceQuat(k, _srQ[k]); if (phi) _srQ[k].multiply(_srZ.setFromAxisAngle(_srAx, phi));
    _srS[k] = stickFit(phi, CFG.FACE, half, STICK_PLATE.inset, STICK_PLATE.rr);
    _srOn.push(k);
  }
  if (_srOn.length) for (const m of R.ms){
    if (m.reveal && !m.revealDone) continue;   // загадка доворачивается в конце раскрытия (tickReveal → faceOrient)
    for (const f of m.faces){ const k = f.userData.dir; if (_srOn.includes(k)){ f.quaternion.copy(_srQ[k]); f.scale.setScalar(_srS[k]); } }
  }
  if (!live){ V.stickRot = null; log('fx.end', 'stickers'); }
}
// Прервать поворот: done — наклейки сразу в конечное положение (перед кроссфейдом или мгновенной сменой); иначе — сцена уходит.
function stickRotEnd(done){
  const R = V.stickRot; if (!R) return;
  V.stickRot = null;
  if (done) for (const m of R.ms) if (!(m.reveal && !m.revealDone)) for (const f of m.faces) if (R.dirs[f.userData.dir]) faceOrient(f, f.userData.dir);
  log('fx.end', 'stickers');
}
function stickFadeTick(t){
  const F = V.stickFade; if (!F) return;
  const k = Math.min(1, (t - F.t) * G.timeScale / UI_CFG.STICK_FADE_MS);
  for (const src of F.mats){ const p = FADE.get(src); if (p){ p.in.opacity = k; p.out.opacity = 1 - k; } }
  if (k >= 1) stickFadeEnd();
}
function stickFadeEnd(){
  const F = V.stickFade; if (!F) return;
  V.stickFade = null;
  for (const x of F.faded){ if (x.gh.parent) x.gh.parent.remove(x.gh); const p = FADE.get(x.src); if (p && x.f.material === p.in) x.f.material = x.src; }
  for (const m of V.meshes) if (m && m.lab >= 0 && !m.labF) for (let j = 0; j < 6; j++){ const f = m.faces[j]; if (f.material === m.mat || f.material === m.plate) f.material = j === m.lab ? m.mat : m.plate; }   // подпись могла перейти, пока шёл кроссфейд верха (версия 13)
  log('fx.end', 'stickers');
}

// --- подгонка камеры (U3 п.2): после закрытия категории за CAM_FIT_MS — по рамке живых кубиков (и ящиков): центр вращения —
// середина рамки, масштаб — чтобы живые влезли при любом yaw (CAM_FIT_YAWS поворотов при текущем наклоне), только ближе и
// не дальше CAM_FIT_MAX стартового; сдвиг щипком сбрасывается. Игрок приблизил сам сильнее — камера не трогается.
function camFit(){
  if (!V.ok || !G.s || G.s.lost || isWin(G.s)) return;
  const U = UI_CFG, live = [];
  V.meshes.forEach((m, id) => { if (m && cellOn(G.s, id)) live.push(m.home); });   // у двустороннего клетка жива, пока на ней хоть одно слово
  V.crateMeshes.forEach((c, id) => { if (c && G.s.crate[id]) live.push(c.home); });
  if (!live.length) return;
  const lo = new THREE.Vector3(Infinity, Infinity, Infinity), hi = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  for (const h of live){ lo.min(h); hi.max(h); }
  const piv = lo.add(hi).multiplyScalar(0.5), P = live.map(h => mulMV(V.preM, [h.x - piv.x, h.y - piv.y, h.z - piv.z]));
  const tv = Math.tan(CFG.FOV * Math.PI / 360), th = tv * V.cam.aspect;
  let need = 1;
  for (let k = 0; k < U.CAM_FIT_YAWS; k++) need = Math.max(need, fitNeed(P, V.yaw + k * 2 * Math.PI / U.CAM_FIT_YAWS, V.pitch, tv, th, CFG.FIT));
  const z = camFitZoom(V.dist, need, V.zoom, U.CAM_FIT_MAX);
  if (z === null){ log('event', 'camFit', 'skip zoom=' + V.zoom.toFixed(2) + ' fit=' + (V.dist / need).toFixed(2)); return; }
  V.camTw = { t: now(), ms: REDUCED ? 1 : U.CAM_FIT_MS, z0: V.zoom, z1: z, pan0: V.pan.slice(), piv0: V.piv.clone(), piv1: piv, name: 'camFit' };
  log('fx.start', 'camFit', 'zoom=' + V.zoom.toFixed(2) + '→' + z.toFixed(2) + ' live=' + live.length);
}
// Двойной тап по сукну (F3.15, U3): стартовый ракурс уровня за CAM_HOME_MS — yaw0/pitch0, масштаб и центр последней завершённой
// подгонки (zoomFit, pivFit), без сдвига.
function camHome(){
  if (!V.ok) return;
  let y1 = V.yaw0;
  while (y1 - V.yaw > Math.PI) y1 -= Math.PI * 2;
  while (y1 - V.yaw < -Math.PI) y1 += Math.PI * 2;
  const ms = REDUCED ? 1 : UI_CFG.CAM_HOME_MS;                   // reduced motion — сразу
  V.spin = null; V.tween = { t: now(), y0: V.yaw, p0: V.pitch, y1, p1: V.pitch0, ms, name: 'camHome' };
  V.camTw = { t: now(), ms, z0: V.zoom, z1: V.zoomFit, pan0: V.pan.slice(), piv0: V.piv.clone(), piv1: V.pivFit.clone(), name: 'camHomeZoom' };
  log('fx.start', 'camHome', 'zoom=' + V.zoom.toFixed(2) + '→' + V.zoomFit.toFixed(2));
}
// Точка экрана (client) на плоскости центра при zoom 1 — для щипка со сдвигом (pinchPan): ndc × тангенс половины угла × дистанция.
function screenW(x, y){
  const r = cv.getBoundingClientRect(), tv = Math.tan(CFG.FOV * Math.PI / 360);
  return [(((x - r.left) / r.width) * 2 - 1) * tv * V.cam.aspect * V.dist, -(((y - r.top) / r.height) * 2 - 1) * tv * V.dist];
}
// Отложенный эффект сцены: сработает, только если уровень за это время не пересобран (clearScene заводит новые массивы
// V.meshes и V.crateMeshes — по их тождеству и проверка). ms — настоящие мс таймера.
function sceneLater(ms, fn){
  const a = V.meshes, b = V.crateMeshes;
  setTimeout(() => { if (V.meshes === a && V.crateMeshes === b) fn(); }, ms);
}
function breakCrate(id){
  const c = V.crateMeshes[id]; if (!c || c.gone) return;
  c.gone = now();
  const r = mulberry32(id * 31 + 7), t = now();
  for (let k = 0; k < (gpuSafe() ? 0 : 7); k++){
    const m = new THREE.Mesh(V.geoDebris, V.matDebris);
    m.position.copy(c.home); m.rotation.set(r() * 3, r() * 3, r() * 3);
    V.root.add(m);
    V.debris.push({ m, t, p0: c.home.clone(), v: new THREE.Vector3((r() - 0.5) * 5, 2 + r() * 3.5, (r() - 0.5) * 5), w: new THREE.Vector3(r() * 9, r() * 9, r() * 9) });
  }
  Sfx.play('crate'); haptic('crate'); log('fx.start', 'crate', 'id=' + id);
}
// ——— Сундук (версия 11): открылся (снят сосед) — пульсирует золотом, первый раз — тост; тап — монеты в счётчик шапки ———
function crateScreen(id){
  const c = V.crateMeshes[id], fr = $('frame').getBoundingClientRect(), gr = $('game').getBoundingClientRect();
  if (!c || !V.ok) return { x: gr.left - fr.left + gr.width / 2, y: gr.top - fr.top + gr.height / 2 };
  V.root.updateMatrixWorld(true);
  const q = new THREE.Vector3().setFromMatrixPosition(c.g.matrixWorld).project(V.cam);
  return { x: gr.left - fr.left + (q.x + 1) / 2 * gr.width, y: gr.top - fr.top + (1 - q.y) / 2 * gr.height };
}
function chestUnlock(id){
  const c = V.crateMeshes[id]; if (!c || c.gone || c.lit) return;
  c.lit = now(); c.g.material = c.chest === 2 ? V.matChestGLit : V.matChestLit;
  log('fx.start', 'chestOpen', 'id=' + id + (c.chest === 2 ? ' gold' : ''));
  onceToast('chest', 'Tap the chest for coins!');                               // первая встреча — короткая подсказка, без карточки «New»
}
function chestTap(id){
  if (!G.s || G.screen !== 'game' || G.ending || G.s.lost || G.paused) return;
  const c = V.crateMeshes[id];
  if (!chestOpen(G.s, id)){ c.wig = now() + 300; Sfx.play('deny'); toast('Clear a cube next to the chest'); log('input', 'chest.tap', 'id=' + id + ' locked'); return; }
  const steps = []; G.s = openChest(G.s, id, steps); G.lastInput = now();
  log('input', 'chest.tap', 'id=' + id);
  hapticGesture('crate'); pushSteps(steps); hudProgress();
}
function chestPop(st){
  const c = V.crateMeshes[st.crate]; if (!c || c.gone) return;
  c.gone = now(); c.lit = 0;
  const p = crateScreen(st.crate), fx = chestFx(st.coins, st.gold), from = G.save.coins || 0;
  if (!G.demo){ G.save.coins = from + st.coins; save(); }
  if (!gpuSafe() && !REDUCED) burst(p.x, p.y, fx.sparks, st.gold ? ['#ffd23f', '#fff3c4', '#ff9f1c', '#ffffff'] : ['#ffd23f', '#ffb020', '#fff3c4']);
  Sfx.play('chest', st.gold ? 1 : 0); haptic('crate');
  log('event', 'chest', 'coins=' + st.coins + (st.gold ? ' gold' : '') + ' level=' + (G.s.li + 1) + ' total=' + (from + st.coins));
  if (G.demo) return;
  const dst = $('coins'), cn = dst.querySelector('.cn'), tok = G.coinTok;
  if (REDUCED || !cn){ hudCoins(from + st.coins); badgePop(dst); return; }
  const fr = $('frame').getBoundingClientRect(), b = cn.getBoundingClientRect(), x1 = b.left - fr.left + b.width / 2, y1 = b.top - fr.top + b.height / 2, U = UI_CFG;
  for (let k = 0; k < fx.n; k++){
    const el = document.createElement('i'), d = 120 + k * U.COIN_FLY_STAGGER_MS, dx = ((k * 7) % 5 - 2) * 9, dy = ((k * 3) % 4 - 1.5) * 8;
    el.className = 'cn coin-fly'; $('frame').appendChild(el);
    el.style.transform = 'translate(' + (p.x + dx) + 'px,' + (p.y + dy) + 'px) translate(-50%,-50%) scale(.6)';
    void el.offsetWidth;
    el.style.transition = 'transform ' + U.COIN_FLY_MS + 'ms cubic-bezier(.45,-0.25,.6,1) ' + d + 'ms';
    el.style.transform = 'translate(' + x1 + 'px,' + y1 + 'px) translate(-50%,-50%) scale(.8)';
    setTimeout(() => { el.remove(); if (tok !== G.coinTok) return; hudCoins(from + Math.round(st.coins * (k + 1) / fx.n)); badgePop(dst); Sfx.play('coin', k);
      if (k === fx.n - 1) log('fx.end', 'chestCoins', 'total=' + (from + st.coins)); }, d + U.COIN_FLY_MS);
  }
  log('fx.start', 'chestCoins', '+' + st.coins + ' n=' + fx.n);
}
// Остались только сундуки (все кубики сняты, лоток пуст) — открываются сами: иначе уровень «висит» на последнем сундуке.
function chestsOnlyLeft(s){ return s.L.chestN && !s.lost && !s.buffer.length && !s.alive.some(a => a) && chestIds(s).some(c => s.crate[c] === 2); }
function chestIds(s){ return s.L.crates.filter(c => c.chest).map(c => c.id); }
// Лёд тает (F3.9): с момента at (через MECH_LAG_MS после «лопания» соседа) — белая вспышка-трещина оболочки THAW_FLASH_MS,
// потом оболочка раздувается 1 → THAW_GROW и гаснет к CFG.THAW_MS (thawFx; свой клон материала). Голубые осколки (THAW_SHARDS,
// крупнее ×THAW_SHARD_SCALE) разлетаются как у ящика после вспышки. Время абсолютное: осколки ждут своего t, звук — в WebAudio
// с задержкой, fx.start в журнал — кадр, когда таяние началось (updateScene).
function thawIce(id, at){
  const m = V.meshes[id]; if (!m || !m.ice || m.thaw) return;
  const U = UI_CFG, t0 = Math.max(now(), at || 0), M = m.ice.material = iceShader(m.ice.material.clone());
  m.thaw = t0; m.ice.userData.op = M.opacity; m.ice.userData.em = M.emissive.getHex(); m.ice.userData.ei = M.emissiveIntensity;
  const r = mulberry32(id * 53 + 11), t = t0 + U.THAW_FLASH_MS / G.timeScale;
  for (let k = 0; k < (gpuSafe() ? 0 : U.THAW_SHARDS); k++){
    const d = new THREE.Mesh(V.geoDebris, V.matIceShard);
    const v = new THREE.Vector3((r() - 0.5) * 5, 2 + r() * 3.5, (r() - 0.5) * 5), p0 = m.home.clone().addScaledVector(v.clone().normalize(), U.THAW_SHARD_OUT);
    d.position.copy(p0); d.rotation.set(r() * 3, r() * 3, r() * 3); d.visible = false;   // с оболочки, не из середины: кубик остаётся и закрыл бы их
    V.root.add(d);
    V.debris.push({ m: d, t, sc: U.THAW_SHARD_SCALE, p0, v, w: new THREE.Vector3(r() * 9, r() * 9, r() * 9) });
  }
  const lag = t0 - now();
  Sfx.play('thaw', undefined, lag); if (lag > 0) sceneLater(lag, () => haptic('thaw')); else haptic('thaw');
}
// Загадка открывается: кубик за REVEAL_MS поворачивается на 180° вокруг вертикали. Грань, ушедшая от камеры, сразу
// получает настоящую наклейку, оставшиеся (верх/низ) — на середине поворота; корпус светлеет тоже на середине.
const _nrm = new THREE.Vector3(), _q = new THREE.Quaternion();
// at — когда начать (через MECH_LAG_MS после «лопания» соседа, F3.9): в этот момент золотые искры на #fx2d в точке кубика
// (REVEAL_SPARKS), звук — в WebAudio с задержкой; fx.start в журнал — кадр, когда поворот начался (tickReveal).
function revealTile(id, at){
  const m = V.meshes[id]; if (!m || !m.myst || m.reveal) return;
  const t0 = Math.max(now(), at || 0), lag = t0 - now(), p = tileScreen(id);
  m.reveal = t0; Sfx.play('reveal', undefined, lag);
  burst(p.x, p.y, UI_CFG.REVEAL_SPARKS, ['#ffd23f', '#fde39a', '#ffffff'], t0);
  const tag = !G.save.seen.revealTag && G.screen === 'game';                 // первое открытие «?» (T3.10)
  if (tag && !G.demo){ G.save.seen.revealTag = 1; save(); }
  const go = () => { haptic('reveal'); if (tag) floatTag(id, 'Revealed!'); };
  if (lag > 0) sceneLater(lag, go); else go();
}
// Надпись над кубиком (первое открытие «?»): поднимается за UI_CFG.REVEAL_TAG_IN_MS, держится, тает к REVEAL_TAG_MS.
function floatTag(id, text){ const p = tileScreen(id); floatAt(p.x, p.y - p.s * 0.35, text); }
// Надпись в точке (x, y) координат #frame; cls — вариант оформления (combo — «Combo!» серии).
function floatAt(x, y, text, cls, dur){
  const U = UI_CFG, el = document.createElement('div'), ms = (dur || U.REVEAL_TAG_MS) / G.timeScale, fade = Math.min(400, ms / 3);
  el.className = 'float-tag' + (cls ? ' ' + cls : ''); el.textContent = text; el.style.left = x + 'px'; el.style.top = y + 'px';
  $('chips').appendChild(el);
  requestAnimationFrame(() => { if (!REDUCED) el.style.transition = 'transform ' + (U.REVEAL_TAG_IN_MS / G.timeScale) + 'ms ease-out'; el.classList.add('up'); });
  setTimeout(() => { if (!REDUCED) el.style.transition = 'opacity ' + fade + 'ms'; el.style.opacity = '0'; }, ms - fade);
  setTimeout(() => el.remove(), ms);
  log('fx.start', 'floatTag', text);
}
function tickReveal(m, id, t){
  if (t < m.reveal) return;                         // ждёт «лопания» соседа (MECH_LAG_MS)
  if (!m.revealOn){ m.revealOn = true; log('fx.start', 'reveal', 'tile=' + id); }
  const k = Math.min(1, (t - m.reveal) / (CFG.REVEAL_MS / G.timeScale));
  m.revA = Math.PI * easeInOut(k); m.g.quaternion.setFromAxisAngle(V.upAx, m.revA);   // вокруг вертикали вида
  if (m.myst){
    _q.copy(V.root.quaternion).multiply(m.g.quaternion);
    for (const f of m.faces) if (f.material !== m.mat){ const d = DIRS[f.userData.dir]; if (k >= 0.5 || _nrm.set(d[0], d[1], d[2]).applyQuaternion(_q).z < -0.15) faceToLabel(m, f); }
    if (k >= 0.5){ m.myst = false; for (const f of m.faces) if (f.material !== m.mat) faceToLabel(m, f); }
  }
  // Конец: кубик в исходной ориентации (revA = 0) и верх/низ без доворота — та же картинка, что при π, но
  // подписи на всех гранях стоят как у соседей (иначе верхняя оставалась вверх ногами).
  if (k >= 1){ m.revealDone = true; m.revA = 0; m.g.quaternion.identity(); for (const f of m.faces) faceOrient(f, f.userData.dir); log('fx.end', 'reveal', 'tile=' + id); }
}
// Грань загадки получает настоящую наклейку. Верх и низ при этом доворачиваются на π вокруг своей нормали: к концу
// поворота кубика на π вокруг вертикали их подпись встанет как у соседей, и сброс ориентации в конце ничего не сдвинет.
function faceToLabel(m, f){ f.material = m.mat; if (faceSideD(f.userData.dir) !== 0) f.rotateZ(Math.PI); }
// Тап по вмороженному: кубик покачивается, звенит, один раз за игру — объяснение.
function iceTap(id){
  const m = V.meshes[id]; if (m) m.wig = now() + CFG.ICE_WOBBLE_MS / G.timeScale;
  Sfx.play('iceTap'); haptic('iceTap'); log('input', 'ice.tap', 'tile=' + id);
  onceToast('ice', 'Frozen! Clear a cube next to it');
}
const _wq = new THREE.Quaternion();
// Глубокие уровни (v3, spec.deep): грань, упёртая в соседа на месте (кубик лёг и не лопается, ящик цел), не рисуется — у пухлой
// фигуры на 60+ кубиков вдвое меньше вызовов отрисовки и нет подписей в зазорах; кубик ядра (все шесть соседей на месте) —
// кремовый корпус без наклеек: золото категорий и слова из глубины не просвечивают в зазоры. Сосед лопается или поднят магнитом —
// грань открывается сразу; сам кубик лопается, поднят магнитом или открывается (загадка вращается) — все грани как обычно.
function nbPresent(o, t){
  if (!o) return false;
  if (o.t === 'crate'){ const c = V.crateMeshes[o.i]; return !!(c && c.g.visible && !c.gone); }
  const n = V.meshes[o.i];
  return !!(n && n.g.visible && !(n.gone && t >= n.gone) && !n.lift && t - n.born >= CFG.DROP_MS / G.timeScale);
}
function deepCull(m, id, t){   // → true: кубик ядра (закрыт со всех сторон)
  let mask = 0;
  if (!(m.gone && t >= m.gone) && !m.lift && !(m.reveal && !m.revealDone)){ const nb = G.s.L.nbr[id]; for (let k = 0; k < 6; k++) if (nbPresent(nb[k], t)) mask |= 1 << k; }
  if (mask !== m.cull){ m.cull = mask; for (let k = 0; k < 6; k++) m.faces[k].visible = !(mask & (1 << k)); }
  return mask === 63;
}
// --- одна подпись на кубик (версия 13, аудит B1; Андрей 29.11: «все 10 задач делаем») ---
// Слово — на одной грани кубика: той, что смотрит на камеру лучше всех из открытых (сосед на месте — грань не в счёт). Остальные
// грани — пустая плашка (m.plate). При вращении подпись переходит, только если новая грань лучше текущей на UI_CFG.LABEL_HYST
// (косинус угла к камере) — без мерцания у границы, как у верха подписей (STICK_HYST); переход — кроссфейд LABEL_FADE_MS
// (призраки-копии наклейки с прозрачностью; reduced motion и слабая видеокарта — сразу). Кроме: загадка «?» (все грани — «?»
// до открытия), двусторонний кубик лаборатории (у сторон свои наклейки), открытие загадки (поворот кубика).
const _lc = new THREE.Vector3(), _lq = new THREE.Quaternion();
const LFADE = new WeakMap();
function labFadeMats(m){
  let p = LFADE.get(m.mat);
  if (!p){ const mk = () => { const x = m.mat.clone(); x.transparent = true; x.alphaTest = 0.01; x.depthWrite = false; return x; }; p = { in: mk(), out: mk() }; LFADE.set(m.mat, p); }
  for (const x of [p.in, p.out]){ x.color.copy(m.mat.color); x.emissive.copy(m.mat.emissive); x.emissiveIntensity = m.mat.emissiveIntensity; }
  return p;
}
function labFadeEnd(m){
  const F = m.labF; if (!F) return;
  m.labF = null; for (const gh of F.gh) if (gh.parent) gh.parent.remove(gh);
  if (m.lab >= 0 && m.faces[m.lab].material === m.plate) m.faces[m.lab].material = m.mat;
}
// Общие пустые плашки (версия 13): ключ — вид кубика, свечение (red / hint / soft / ''), приглушение; приглушённые красит updateScene.
function plateMat(cat, em, dim){
  const k = (cat ? 'C' : 'W') + em + (dim ? 'd' : ''), P = V.plates || (V.plates = {});
  if (!P[k]){ const x = P[k] = new THREE.MeshStandardMaterial({ map: cat ? V.plateC : V.plateW, roughness: 0.6, alphaTest: 0.5 });
    const E = { red: [0xff3020, 0.45], hint: [0x22e0a8, UI_CFG.HINT_STICKER_GLOW], soft: [0x22e0a8, UI_CFG.HINT_STICKER_GLOW / 2] }[em]; if (E){ x.emissive.setHex(E[0]); x.emissiveIntensity = E[1]; } }
  return P[k];
}
function plateUse(m, x){ if (m.plate === x) return; const o = m.plate; m.plate = x; for (const f of m.faces) if (f.material === o) f.material = x; }
function labelOK(m){ return !m.duo && !m.myst && !(m.reveal && !m.revealDone); }
function labelSet(m, k, fade, t){
  const old = m.lab; labFadeEnd(m); m.lab = k;
  for (let j = 0; j < 6; j++){ const f = m.faces[j]; if (f.material === m.mat || f.material === m.plate) f.material = j === k ? m.mat : m.plate; }
  if (!fade || old < 0 || REDUCED || gpuSafe()) return;
  const p = labFadeMats(m), mk = (f, mat) => { const gh = new THREE.Mesh(V.geoFace, mat); gh.position.copy(f.position); gh.quaternion.copy(f.quaternion); m.g.add(gh); return gh; };
  m.faces[k].material = m.plate; p.in.opacity = 0; p.out.opacity = 1;
  m.labF = { t, p, gh: [mk(m.faces[k], p.in), mk(m.faces[old], p.out)] };
}
function labelTick(t){
  if (!UI_CFG.ONE_LABEL || !G.s || !V.meshes.length) return;   // версия 13.1: по умолчанию слово на всех гранях (как v12)
  // камера в координатах корня (без матриц): грани кубика смотрят по осям DIRS, косинус к камере — компонента направления «кубик → камера»
  // пересчёт выбора — когда фигура повернулась больше чем на LABEL_STEP_RAD, был ход, идёт вход/кроссфейд или прошло 250 мс; иначе — только кроссфейды
  const q = V.root.quaternion, busy = V.labFading > 0 || t < (V.entryEnd || 0) + 60 || G.s.moves !== V.labMoves || t - (V.labT || 0) > 250;
  const full = busy || !V.labQ || V.labQ.angleTo(q) > UI_CFG.LABEL_STEP_RAD;
  if (full){ (V.labQ || (V.labQ = new THREE.Quaternion())).copy(q); V.labMoves = G.s.moves; V.labT = t; }
  _lc.copy(V.cam.position).sub(V.root.position).applyQuaternion(_lq.copy(q).invert());
  const H = UI_CFG.LABEL_HYST, nb = G.s.L.nbr, dv = [0, 0, 0, 0, 0, 0];
  let fades = 0, fading = 0;
  V.meshes.forEach((m, id) => {
    if (!m) return;
    if (m.labF) fading++;
    if (!full && !m.labF) return;
    if (m.labF){ const a = Math.min(1, (t - m.labF.t) * G.timeScale / UI_CFG.LABEL_FADE_MS); m.labF.p.in.opacity = a; m.labF.p.out.opacity = 1 - a; if (a >= 1) labFadeEnd(m); }
    if (!m.g.visible || m.gone || !labelOK(m)){ if (m.lab >= 0 && !labelOK(m)) m.lab = -1; return; }
    const x = _lc.x - m.home.x, y = _lc.y - m.home.y, z = _lc.z - m.home.z, r = 1 / (Math.hypot(x, y, z) || 1);
    dv[0] = x * r; dv[1] = -dv[0]; dv[2] = y * r; dv[3] = -dv[2]; dv[4] = z * r; dv[5] = -dv[4];   // порядок DIRS: +x −x +y −y +z −z
    let best = -1, bd = -9, cd = -9;
    for (let k = 0; k < 6; k++){
      const d = dv[k]; if (d <= bd && k !== m.lab) continue;          // соседа проверяем только у кандидатов
      if (nbPresent(nb[id][k], t)) continue;
      if (k === m.lab) cd = d; if (d > bd){ bd = d; best = k; }
    }
    if (best < 0) return;                            // закрыт со всех сторон (ядро) — подпись не нужна, остаётся прежняя
    if (!full) return;
    if (m.lab < 0) labelSet(m, best, false, t);
    else if (best !== m.lab && (cd < -1 || bd > cd + H)){ const f = G.screen === 'game' && cd > -1 && fades < UI_CFG.LABEL_FADE_MAX; if (f) fades++; labelSet(m, best, f, t); }   // сверх лимита за кадр — сразу
  });
  V.labFading = fading + fades;
}
// Тень-пятно под фигурой (версия 13, аудит A2): эллипс в экранных координатах (#shadow под холстом) под нижним краем проекции живых
// кубиков, ящиков и силуэта финала; следует за вращением, подгонкой камеры и финалом. Пол в 3D не годится — фигура крутится на 360°.
const _sp = new THREE.Vector3();
function shadowTick(t){
  const el = V.shadowEl || (V.shadowEl = $('shadow')); if (!el) return;
  // пересчёт — когда сдвинулась камера (поворот, масштаб, сдвиг), идёт вход, финал или ход, и не реже раза в 120 мс
  const q = V.root.quaternion, z = V.cam.position.z, p = V.root.position, sk = V.shK || (V.shK = { q: new THREE.Quaternion(0, 0, 0, 0), z: 0, x: 0, y: 0, t: 0, n: -1 });
  if (sk.q.angleTo(q) < 0.004 && sk.z === z && sk.x === p.x && sk.y === p.y && t - sk.t < 120 && t > (V.entryEnd || 0) + 60 && !V.ghosts.length && sk.n === (G.s ? G.s.moves : -1)) return;
  sk.q.copy(q); sk.z = z; sk.x = p.x; sk.y = p.y; sk.t = t; sk.n = G.s ? G.s.moves : -1;
  let x0 = Infinity, x1 = -Infinity, y1 = -Infinity, n = 0;
  V.root.updateMatrix(); const M = V.root.matrix, add = (h) => { _sp.copy(h).applyMatrix4(M).project(V.cam); if (_sp.x < x0) x0 = _sp.x; if (_sp.x > x1) x1 = _sp.x; if (_sp.y < -y1) y1 = -_sp.y; n++; };
  if (G.s && G.screen !== 'menu'){
    V.meshes.forEach(m => { if (m && m.g.visible && !(m.gone && t >= m.gone)) add(m.home); });
    V.crateMeshes.forEach(c => { if (c && c.g.visible && !c.gone) add(c.home); });
    for (const g of V.ghosts) if (t >= g.born) add(g.home);
  }
  const w = V.gw || 1, h = V.gh || 1;
  if (!n){ if (V.shadowKey !== 'off'){ V.shadowKey = 'off'; el.style.opacity = '0'; } return; }
  const cube = (h / 2) / Math.tan(CFG.FOV * Math.PI / 360) / (V.cam.position.z || 1) * CFG.CUBE;   // кубик в px (в плоскости центра)
  const sw = (x1 - x0) / 2 * w + cube * 1.3, sh = Math.max(20, Math.min(96, sw * 0.2)), cx = (x0 + x1) / 4 * w + w / 2, top = (y1 + 1) / 2 * h + cube * 0.55 - sh * 0.3;
  const key = (cx >> 1) + ',' + (top >> 1) + ',' + (sw >> 1) + ',' + (sh >> 1);   // шаг 2 px
  if (key === V.shadowKey) return;
  if (V.shadowKey === 'off' || !V.shadowKey) el.style.opacity = '1';
  V.shadowKey = key;   // только transform (элемент 100 × 100, масштаб — размер): без перекладки страницы на каждом кадре вращения
  el.style.transform = 'translate(' + Math.round(cx - sw / 2) + 'px,' + Math.round(top) + 'px) scale(' + (sw / 100).toFixed(3) + ',' + (sh / 100).toFixed(3) + ')';
}
function updateScene(){
  if (!V.ok) return;
  const t = now(), U = UI_CFG;
  applyRotation();
  stickFadeTick(t);
  stickRotApply(t);
  labelTick(t);
  // приглушение на шагах с рукой (T3.2): общие «тусклые» материалы корпусов и ящиков — база × (1 − DIM × доля)
  const dk = dimAmt(t), dv = 1 - U.DIM * dk;
  V.matWordDim.color.copy(V.matWord.color).multiplyScalar(dv); V.matCatDim.color.copy(V.matCat.color).multiplyScalar(dv);
  V.matMystBodyDim.color.copy(V.matMystBody.color).multiplyScalar(dv); V.matCrate.color.setScalar(dv);
  if (V.plates){ if (V.plates.Wd) V.plates.Wd.color.setScalar(dv); if (V.plates.Cd) V.plates.Cd.color.setScalar(dv); }   // общие приглушённые плашки
  V.meshes.forEach((m, id) => {
    if (m && m.reveal && !m.revealDone) tickReveal(m, id, t);
    if (m && m.flip && !m.flipDone) tickFlip(m, id, t);   // двусторонний (лаборатория): переворот ко второму слову
    if (!m || !m.g.visible) return;
    if (m.ice && m.thaw && t >= m.thaw){               // таяние (thawFx): вспышка-трещина, потом раздувается и гаснет
      if (!m.thawOn){ m.thawOn = true; log('fx.start', 'thaw', 'tile=' + id); }
      const f = thawFx((t - m.thaw) * G.timeScale), M = m.ice.material, d = m.ice.userData;
      if (f.done){ m.g.remove(m.ice); M.dispose(); V.pick = V.pick.filter(o => o !== m.ice); m.ice = null; log('fx.end', 'thaw', 'tile=' + id); }
      else {
        m.ice.scale.setScalar(f.scale); M.opacity = (d.op + (0.95 - d.op) * f.flash) * f.alpha;   // во вспышке оболочка почти непрозрачна
        if (f.flash > 0){ M.emissive.setHex(0xffffff); M.emissiveIntensity = U.THAW_FLASH_GLOW * f.flash; } else { M.emissive.setHex(d.em); M.emissiveIntensity = d.ei; }
      }
    }
    const w = m.wig && t < m.wig ? (m.wig - t) / (CFG.ICE_WOBBLE_MS / G.timeScale) : 0;   // покачивание вмороженного, затухает
    m.g.quaternion.setFromAxisAngle(V.upAx, m.revA || 0);                // открытие загадки — вокруг вертикали вида
    if (w) m.g.quaternion.multiply(_wq.setFromAxisAngle(V.fwdAx, 0.11 * Math.sin((1 - w) * Math.PI * 5) * w));   // покачивание — к камере
    if (m.gone && t >= m.gone){
      if (V.deepLook && m.cull){ const core = m.cull === 63, tl = G.s && G.s.L.tiles[id]; deepCull(m, id, t);   // лопается — все грани и свой корпус
        if (core) m.body.material = m.myst ? V.matMystBody : tl && tl.kind === 'cat' ? V.matCat : V.matWord; }
      const k = (t - m.gone) / (CFG.POP_MS / G.timeScale);
      if (k >= 1){ m.g.visible = false; return; }
      const s = k < 0.3 ? 1 + 0.18 * (k / 0.3) : 1.18 * (1 - (k - 0.3) / 0.7);
      m.g.scale.setScalar(Math.max(0.001, s));
      return;
    }
    const b = (t - m.born) / (CFG.DROP_MS / G.timeScale);      // появление: кубик падает сверху и чуть сплющивается при касании
    let s = b <= 0 ? 0.001 : b >= 1 ? 1 : 0.55 + 0.45 * Math.min(1, b * 1.6);
    const fall = b <= 0 || b >= 1 ? 0 : CFG.DROP_H * Math.pow(1 - b, 3);
    // подсветка (setHint): Hint, ревайв, шаги с рукой — мятный корпус, свечение наклейки и пульс (U13, F3.4); подмигивание —
    // два подскока с рамкой на половине яркости (F3.5)
    const H = V.hint, hk = H && cellId(H.id) === id && t < H.until ? (t - H.t) * G.timeScale : -1;   // у двустороннего — подсказка на любой его стороне
    let glow = '';
    if (hk >= 0){
      if (H.kind === 'wink'){ const w = winkScale(hk % (U.WINK_MS + U.WINK_GAP_MS)); if (w > 1){ s *= REDUCED ? 1 : w; glow = 'soft'; } }
      else { if (!REDUCED) s *= hintScale(hk); glow = H.kind === 'alarm' ? 'soft' : 'hint'; }   // тревога лотка — мягкий контур
    }
    const P = V.pulse, pk = P && t < P.until && P.ids.has(id) ? (t - P.t) * G.timeScale : -1;   // пульс механики (T3.10)
    if (pk >= 0 && !glow){ if (!REDUCED) s *= hintScale(pk); glow = 'soft'; }
    if (V.press && cellId(V.press.id) === id) s *= 1 - (1 - CFG.PRESS_SCALE) * Math.min(1, (t - V.press.t) / 70);
    if (m.jolt){ const jk = (t - m.jolt) * G.timeScale / U.JOLT_MS; if (jk >= 1) m.jolt = 0; else if (jk >= 0 && !REDUCED) s *= 1 - U.JOLT_AMP * Math.sin(Math.PI * jk); }   // сосед лопнул — вздрогнуть (версия 13)
    const dimmed = dk > 0 && id !== V.dimId, cat = G.s && G.s.L.tiles[id].kind === 'cat', core = V.deepLook && G.s && deepCull(m, id, t);
    m.body.material = glow === 'hint' ? V.matHint : glow === 'soft' ? V.matHintSoft
      : core ? (dimmed ? V.matWordDim : V.matWord)
      : m.myst ? (dimmed ? V.matMystBodyDim : V.matMystBody) : cat ? (m.ice && !(m.thaw && t >= m.thaw) ? V.matCatIce : dimmed ? V.matCatDim : V.matCat)
      : m.ice && !(m.thaw && t >= m.thaw) ? V.matWordIce : (dimmed ? V.matWordDim : V.matWord);   // вмороженное слово — холодный корпус (версия 13)
    m.g.position.copy(m.home).addScaledVector(V.upAx, fall);   // падение — сверху вниз по виду (у фигуры «стоя» тоже)
    if (m.lift && t >= m.lift.t0){                   // магнит (F3.12): приподнять вверх по экрану и дрожать, потом лопнуть (gone)
      const k = Math.min(1, (t - m.lift.t0) / m.lift.dur), S = U.MAGNET_SHAKE_M;
      m.g.position.addScaledVector(V.upAx, U.MAGNET_LIFT_M * (1 - Math.pow(1 - k, 2)));   // «к камере» на кадре не читалось
      m.g.position.addScaledVector(V.fwdAx, S * Math.sin(t / 11)); m.g.position.x += S * Math.cos(t / 13);
    }
    let red = false;
    if (G.s && G.s.lost && cellId(G.s.lostTile) === id){ const f = loseFx(t); m.g.position.x += f.dx; red = f.red; if (f.hide) s = 0.001; }
    if (red) m.body.material = V.matLose;
    const em = red ? 'red' : glow;                   // наклейка: краснеет вместе с корпусом, светится мятой у подсказки
    if (m.duo) duoGlow(m, em, hk >= 0 ? H.id : -1);   // двусторонний: свечение подсказки — только на её стороне
    else if (em !== (m.em || '')){ m.em = em; const E = { red: [0xff3020, 0.45], hint: [0x22e0a8, U.HINT_STICKER_GLOW], soft: [0x22e0a8, U.HINT_STICKER_GLOW / 2], '': [0x000000, 1] }[em]; m.mat.emissive.setHex(E[0]); m.mat.emissiveIntensity = E[1]; }
    if (!m.duo && UI_CFG.ONE_LABEL){ const pk = em + (dimmed && !glow && !em ? 'd' : ''); if (pk !== m.plKey){ m.plKey = pk; plateUse(m, plateMat(m.plateCat, em, pk.endsWith('d'))); } }
    const cv = dimmed && !glow ? dv : 1; if (cv !== m.dimV){ m.dimV = cv; m.mat.color.setScalar(cv); if (m.duo){ m.duo.matA.color.setScalar(cv); m.duo.matB.color.setScalar(cv); } }
    m.g.scale.setScalar(Math.max(0.001, s));
  });
  if (V.pulse && t >= V.pulse.until){ log('fx.end', 'mechPulse'); V.pulse = null; }
  for (const c of V.chains){
    if (c.broken) continue;
    const k = (t - c.born) / (160 / G.timeScale), sc = k <= 0 ? 0.001 : k >= 1 ? 1 : Math.max(0.001, easeOutBack(k));
    for (const l of c.links) l.scale.set(CFG.CHAIN_OVAL * sc, sc, sc);
  }
  V.chainFx = V.chainFx.filter(f => { if (t < f.end) return true; log('fx.end', 'chain', 'a=' + f.a + ' b=' + f.b); return false; });
  V.crateMeshes.forEach(c => {
    if (!c || !c.g.visible) return;
    if (c.fly){ const k = (t - c.fly) / (UI_CFG.PART_OUT_MS / G.timeScale); if (k >= 1){ c.g.visible = false; return; }   // босс: остаток первой фигуры улетает вверх
      c.g.position.copy(c.home).addScaledVector(V.upAx, 7 * k * k); c.g.scale.setScalar(Math.max(0.001, 1 - k * k)); return; }
    if (c.gone && c.chest){ const k = (t - c.gone) / (chestFx(0, c.chest === 2).pop / G.timeScale); if (k >= 1){ c.g.visible = false; return; }   // сундук: подскок и исчезновение
      c.g.position.copy(c.home).addScaledVector(V.upAx, 0.35 * Math.sin(Math.PI * Math.min(1, k * 1.4))); c.g.scale.setScalar(k < 0.45 ? 1 + 0.5 * k : 1.22 * (1 - (k - 0.45) / 0.55)); return; }
    if (c.gone){ const k = (t - c.gone) / 160; if (k >= 1){ c.g.visible = false; return; } c.g.scale.setScalar(1 - k); return; }
    if (c.lit){ const w = 0.5 + 0.5 * Math.sin((t - c.lit) / 170); c.g.material.emissiveIntensity = (c.chest === 2 ? 0.12 : 0.18) + 0.32 * w; }   // открытый сундук пульсирует (не заливая обод и замок)
    const b = (t - c.born) / (CFG.DROP_MS / G.timeScale);
    c.g.position.copy(c.home); if (b > 0 && b < 1) c.g.position.addScaledVector(V.upAx, CFG.DROP_H * Math.pow(1 - b, 3));
    let cj = 1; if (c.jolt){ const jk = (t - c.jolt) * G.timeScale / UI_CFG.JOLT_MS; if (jk >= 1) c.jolt = 0; else if (jk >= 0 && !REDUCED) cj = 1 - UI_CFG.JOLT_AMP * Math.sin(Math.PI * jk); }
    c.g.scale.setScalar((b <= 0 ? 0.001 : b >= 1 ? (c.wig && t < c.wig ? 1 + 0.05 * Math.sin(t / 25) : 1) : 0.55 + 0.45 * Math.min(1, b * 1.6)) * cj);
  });
  V.debris = V.debris.filter(d => {
    const k = (t - d.t) * G.timeScale / 1000; if (k > 0.9){ V.root.remove(d.m); return false; }   // с G.timeScale — замедление дебага
    if (k < 0){ d.m.visible = false; return true; }   // осколки льда ждут конца вспышки-трещины
    d.m.visible = true;
    d.m.position.set(d.p0.x + d.v.x * k, d.p0.y + d.v.y * k - 4.9 * k * k * 2, d.p0.z + d.v.z * k);
    d.m.rotation.set(d.w.x * k, d.w.y * k, d.w.z * k); d.m.scale.setScalar((d.sc || 1) * (1 - k));
    return true;
  });
  if (V.entryOpen && t >= V.entryEnd){ V.entryOpen = false; log('fx.end', 'entry', 'replay'); }
  V.cam.position.set(0, 0, V.dist / V.zoom);
  tickGhosts(t);
  shadowTick(t);
  if (gpuSafe()) glowOff();
  V.renderer.render(V.scene, V.cam);
}
// Свечение наклеек двустороннего: em — как у обычного кубика (red / hint / soft / ''); hid — элемент подсказки на этом кубике (−1 — нет):
// пока на кубике оба слова, светится только сторона hid, иначе — обе.
function duoGlow(m, em, hid){
  const side = hid >= 0 && duoDirs(hid) ? (G.s.L.tiles[hid].host >= 0 ? 'B' : 'A') : '', key = em + '/' + side;
  if (key === m.em) return; m.em = key;
  const U = UI_CFG, E = { red: [0xff3020, 0.45], hint: [0x22e0a8, U.HINT_STICKER_GLOW], soft: [0x22e0a8, U.HINT_STICKER_GLOW / 2], '': [0x000000, 1] };
  for (const [mt, sd] of [[m.duo.matA, 'A'], [m.duo.matB, 'B']]){ const e = E[!side || side === sd || em === 'red' ? em : '']; mt.emissive.setHex(e[0]); mt.emissiveIntensity = e[1]; }
}
// Слабая видеокарта: свечения граней (emissive подсказки, проигрыша, льда, силуэта финала) гасятся перед каждой отрисовкой; цвет подсветки остаётся.
function glowOff(){
  for (const m of V.meshes) if (m){ if (m.mat) m.mat.emissiveIntensity = 0; if (m.plate) m.plate.emissiveIntensity = 0; if (m.body && m.body.material) m.body.material.emissiveIntensity = 0; if (m.ice && m.ice.material) m.ice.material.emissiveIntensity = 0;
    if (m.duo){ m.duo.matA.emissiveIntensity = 0; m.duo.matB.emissiveIntensity = 0; m.em = null; } }
  for (const k of ['matHint', 'matHintSoft', 'matLose', 'matCatIce', 'matIce', 'matIceGold', 'matGhost', 'matGhostCrate']) if (V[k]) V[k].emissiveIntensity = 0;
}
// Силуэт финала (задача 17): кубик падает с WIN_SIL_DROP_M за WIN_SIL_DROP_MS (как вход, сверху вниз по виду), потом стоит;
// с V.glintT по силуэту за WIN_GLINT_MS идёт диагональная полоса блика (glintAmt) — свечение и непрозрачность кубика.
function tickGhosts(t){
  if (!V.ghosts.length) return;
  const U = UI_CFG, gk = (t - V.glintT) * G.timeScale / U.WIN_GLINT_MS;
  if (gk >= 0 && !V.glintOn){ V.glintOn = 1; glintDiag(); log('fx.start', 'glint', 'cubes=' + V.ghosts.length); }
  if (gk > 1 && V.glintOn === 1){ V.glintOn = 2; log('fx.end', 'glint'); }
  for (const q of V.ghosts){
    const b = REDUCED ? (t >= q.born ? 1 : 0) : (t - q.born) * G.timeScale / U.WIN_SIL_DROP_MS;
    q.g.position.copy(q.home); if (b > 0 && b < 1) q.g.position.addScaledVector(V.upAx, U.WIN_SIL_DROP_M * Math.pow(1 - b, 3));
    q.g.scale.setScalar(b <= 0 ? 0.001 : b >= 1 ? 1 : 0.55 + 0.45 * Math.min(1, b * 1.6));
    const a = gk >= 0 && gk <= 1 ? glintAmt(q.d, gk) : 0;
    q.mat.emissiveIntensity = U.WIN_SIL_GLOW + U.WIN_GLINT_GAIN * a; q.mat.opacity = U.WIN_SIL_ALPHA + (1 - U.WIN_SIL_ALPHA) * 0.7 * a;
  }
}
// Место каждого кубика силуэта на экранной диагонали (0 — слева сверху, 1 — справа снизу) в ракурсе, где начался блик.
function glintDiag(){
  const gr = $('game').getBoundingClientRect(), v = new THREE.Vector3();
  V.root.updateMatrixWorld(true); V.cam.updateMatrixWorld();
  const ds = V.ghosts.map(q => { v.setFromMatrixPosition(q.g.matrixWorld).project(V.cam); return v.x * gr.width - v.y * gr.height; });
  const lo = Math.min(...ds), span = (Math.max(...ds) - lo) || 1;
  V.ghosts.forEach((q, k) => { q.d = (ds[k] - lo) / span; });
}
function pickAt(clientX, clientY){
  if (!V.ok) return null;
  const r = $('cv').getBoundingClientRect();
  const nd = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  V.root.updateMatrixWorld(true);
  V.ray.setFromCamera(nd, V.cam);
  const hits = V.ray.intersectObjects(V.pick.filter(o => { const g = o.parent === V.root ? o : o.parent; return g.visible && o.visible && !(o.userData.tile !== undefined ? V.meshes[o.userData.tile].gone : V.crateMeshes[o.userData.crate].gone); }), false);
  if (!hits.length) return null;
  const o = hits[0].object;
  if (o.userData.tile === undefined) return { crate: o.userData.crate };
  let id = o.userData.tile;
  const m = V.meshes[id];
  if (m && m.duo && G.s){   // двусторонний: элемент стороны, в которую попал луч (грань — по её направлению, корпус — по ближайшей оси точки)
    const a = G.s.alive[m.duo.a], b = G.s.alive[m.duo.b];
    if (a && b){ let k = o.userData.dir;
      if (k === undefined){ const p = m.g.worldToLocal(hits[0].point.clone()), ax = [Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)], i = ax.indexOf(Math.max(...ax)); k = i * 2 + ([p.x, p.y, p.z][i] < 0 ? 1 : 0); }
      id = CFG.DUO_B.includes(k) ? m.duo.b : m.duo.a; }
    else id = b ? m.duo.b : m.duo.a;
  }
  return { tile: id, ice: !!(G.s && G.s.frozen[id]), mystery: !!(G.s && G.s.hidden[id]) };   // ice — кубик под оболочкой, тап по нему не ход; mystery — «?», тап вслепую
}

// --- панели: слоты категорий и буфер рисуются из снимка ядра ---
// Подпись в билетике и в лотке (U15): одна или две строки (fitLabel — по пробелу, дефису, таблице переносов HYPHENS), кегль
// не больше базы и не меньше UI_CFG.TICKET_MIN_PX / TRAY_MIN_PX. Гнёзда равной ширины (flex:1 1 0), поэтому ширина известна
// до перерисовки ряда.
const measureCtx = document.createElement('canvas').getContext('2d');
function fitFont(label, availW, availH, base, min){
  const fam = getComputedStyle(document.documentElement).getPropertyValue('--font-tile');
  return fitLabel(label, (t, px) => { measureCtx.font = '900 ' + px + 'px ' + fam; return measureCtx.measureText(t).width; },
    { max: base, maxW: availW, maxH: availH, lh: UI_CFG.PANEL_LH, min, squeeze: UI_CFG.LABEL_SQUEEZE, squeezeFloor: min + 1 });
}
// У категории-признака (Picto, решение 4) слева от имени — значок: точка UI_CFG.TRAIT_DOT_PX или эмодзи TRAIT_EMO_PX.
function itemHTML(tile, big){
  if (tile.emoji) return '<span class="emo">' + tile.emoji + '</span>';
  const U = UI_CFG, isCat = tile.kind === 'cat', el = big ? slotEl(0) : bufEl(0), r = el ? el.getBoundingClientRect() : null;
  const ic = traitIcon(tile), iw = ic ? (typeof ic === 'string' ? U.TRAIT_EMO_PX : U.TRAIT_DOT_PX) + U.TRAIT_GAP_PX : 0;
  const availW = (r && r.width ? r.width : (big ? U.TICKET_W0 : U.TRAY_W0)) - (big ? U.TICKET_PAD_PX : U.TRAY_PAD_PX) - iw;
  const fit = fitFont(tile.label, availW, U.PANEL_LABEL_H, big ? U.TICKET_PX : U.TRAY_PX, big ? U.TICKET_MIN_PX : U.TRAY_MIN_PX);
  const lbl = '<span class="lbl' + (isCat ? '' : ' w') + '" style="font-size:' + fit.size + 'px' + (fit.sx ? ';display:inline-block;transform:scaleX(' + fit.sx + ')' : '') + '">' + fit.lines.join('<br>') + '</span>';   // sx — узкое начертание (версия 13)
  return ic ? '<span class="tl">' + traitIconHTML(ic) + lbl + '</span>' : lbl;
}
// Значок признака в HTML (билетик, лоток, экран победы, карточка «Новое»): точка цвета или эмодзи.
function traitIconHTML(ic){ return typeof ic === 'string' ? '<i class="ti e">' + ic + '</i>' : '<i class="ti d" style="background:' + ic.dot + '"></i>'; }
// Бледный контур билетика с вырезами по бокам — в пустом слоте категории (U5): верхний ряд — для категорий, не для слов.
const GHOST_TICKET = '<svg class="ghost" viewBox="0 0 60 36" aria-hidden="true"><path d="M6 1H54A5 5 0 0 1 59 6V13A5 5 0 0 0 59 23V30A5 5 0 0 1 54 35H6A5 5 0 0 1 1 30V23A5 5 0 0 0 1 13V6A5 5 0 0 1 6 1Z"/></svg>';
const LOCK_SVG = '<svg viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>';
function catTile(L, cat){ return L.tiles.find(t => t.kind === 'cat' && t.cat === cat); }
// Скрытая тема (лаборатория, PRT-26 29.11): карточка скрытой категории показывает «???», пока имя не открылось (G.themeOpen — открытые за
// уровень, отмечает renderPanels по themeShown); dispNames — те же «???» в именах категорий для подсказок лотка.
function dispTile(L, t, open){
  if (open === undefined) open = G.themeOpen;    // заготовка наклеек следующего уровня (texPrep) — со своими «открытыми» ({})
  if (!t || t.kind !== 'cat' || !L.hiddenCats || !L.hiddenCats.includes(t.cat) || (open && open[t.cat])) return t;
  return Object.assign({}, t, { label: '???', hiddenTheme: true });
}
function dispNames(L){ return L.hiddenCats ? Object.assign({}, L, { catNames: L.catNames.map((n, k) => themeShown(L, k, null, G.themeOpen) ? n : '???') }) : L; }
// Босс (лаборатория): первая фигура снята — заставка «Part 2» на PART_MS (ввод закрыт, G.partFx): остаток первой (ящики) улетает вверх
// за PART_OUT_MS, потом сцена пересобирается по второй фигуре (buildScene → падает, как вход), заголовок — её имя.
function partSwap(e){
  const U = UI_CFG, L = G.s.L; e.t0 = now(); e.dur = U.PART_MS / G.timeScale; e.phase = 'fly';
  G.partFx = { t0: e.t0 }; guideClear('part'); Pointer.hide(null, 'part'); V.hint = null; alarmClear('part');
  const old = $('partbar'); if (old) old.remove();
  const b = document.createElement('div'); b.id = 'partbar'; b.className = 'partbar';
  b.innerHTML = '<b>Part 2</b><span>' + htmlEsc(SHAPE_NAMES[L.spec.boss.shape] || '') + '</span>'; $('frame').appendChild(b);
  V.crateMeshes.forEach(c => { if (c && c.g.visible && !c.gone) c.fly = now(); });
  Sfx.play('part'); haptic('complete'); log('fx.start', 'partSwap', 'stage=' + e.st.stage + ' shape=' + L.spec.boss.shape);
  sceneLater(U.PART_OUT_MS / G.timeScale, () => { if (G.s && G.s.L === L){ buildScene(L); hudTitle(); Sfx.play('intro'); log('event', 'part.in', 'tiles=' + sceneTiles(L).length); } });
}
function partEnd(e){ const b = $('partbar'); if (b) b.remove(); G.partFx = null; log('fx.end', 'partSwap'); }
const FLAME_SVG = '<svg viewBox="0 0 10 13" aria-hidden="true"><path d="M5 0C6 3 9 4.5 9 8a4 4 0 0 1-8 0c0-2 1-3 2-4 0 1.5.6 2.3 1.4 2.6C4 4.6 4.3 2.2 5 0z" fill="#fff3c4"/></svg>';
function renderPanels(sn){
  if (!G.s) return;
  G.shown = sn;
  const L = G.s.L, fresh = [];
  if (L.hiddenCats) sn.slots.forEach((sl, i) => {   // скрытая тема: в слоте собрано THEME_REVEAL слов — имя открывается (один раз за уровень)
    if (sl && sn.slotOpen[i] && L.hiddenCats.includes(sl.cat) && !G.themeOpen[sl.cat] && themeShown(L, sl.cat, sl, G.themeOpen)){ G.themeOpen[sl.cat] = 1; fresh.push(i); } });
  $('cats').innerHTML = sn.slots.map((sl, i) => {
    if (!sn.slotOpen[i]) return '<div class="slot locked" data-lock-slot="' + i + '">' + LOCK_SVG + '<span class="adtag">▶ AD</span></div>';
    if (!sl) return '<div class="slot empty" data-slot="' + i + '">' + GHOST_TICKET + '</div>';            // пустое — бледный контур билетика (U5)
    let pips = ''; for (let k = 0; k < sl.total; k++) pips += k < sl.total - sl.left ? '<i class="on"></i>' : '<i></i>';   // деление = слово
    const last = sl.left === 1 ? '<i class="glow"></i>' : '';                                             // осталось одно слово — мягкое золотое свечение (U10)
    const fire = i === G.streakSlot && G.streak >= UI_CFG.STREAK_FROM                                     // чистая серия: огонёк «×N» (задача 18)
      ? '<b class="streak' + (G.streak !== G.streakDrawn ? ' pop' : '') + '">' + FLAME_SVG + '\u00d7' + G.streak + '</b>' : '';
    const hid = !themeShown(L, sl.cat, sl, G.themeOpen), qn = hid ? '<b class="qn">' + (CFG.THEME_REVEAL - (sl.total - sl.left)) + '</b>' : '';   // «???» и сколько слов до имени
    return '<div class="slot card' + (last ? ' last' : '') + (hid ? ' hidden-theme' : '') + (fresh.includes(i) ? ' treveal' : '') + '" data-slot="' + i + '">' + last + fire + qn + itemHTML(dispTile(L, catTile(L, sl.cat)), true) + '<span class="pips">' + pips + '</span></div>';
  }).join('');
  for (const i of fresh){ const r = relRect(slotEl(i)), sl = sn.slots[i];
    burst(r.x, r.y, UI_CFG.THEME_SPARKS, ['#ffd23f', '#fde39a', '#ffffff', '#bdbaf8']); Sfx.play('theme'); haptic('complete');
    log('fx.start', 'themeReveal', 'cat=' + L.catNames[sl.cat] + ' slot=' + i); setTimeout(() => log('fx.end', 'themeReveal'), 700); }
  G.streakDrawn = G.streak;
  let h = '';
  for (let j = 0, J = G.s ? trayMax(G.s) : CFG.BUF_SLOTS + CFG.BUF_BONUS; j < J; j++){   // гнёзд — лоток уровня + рекламное (облегчение до 5 + 1)
    if (j >= sn.bufCap){ h += '<div class="slot locked" data-lock-buf="1">' + LOCK_SVG + '<span class="adtag">▶ AD</span></div>'; continue; }
    const id = sn.buffer[j];
    if (id === undefined){ h += '<div class="slot sock" data-buf="' + j + '"><i class="ghost-tile"></i></div>'; continue; }   // пустое — лунка (версия 13; контур плитки U5 скрыт)
    const t = dispTile(L, L.tiles[id]);
    h += '<div class="slot ' + (t.kind === 'cat' ? 'card' : 'word') + (t.label === '???' && t.kind === 'cat' ? ' hidden-theme' : '') + '" data-buf="' + j + '">' + itemHTML(t, false) + '</div>';
  }
  // счётчик «Tray 2/4» у лотка (U5): золотой на одном месте, красный — мест нет; последним ребёнком — bufEl(j) не сдвигается
  const tc = trayCount(sn), alarm = trayAlarm(sn), bp = $('bufp');
  bp.innerHTML = h + '<span class="tcount' + (alarm === 'full' ? ' warn' : alarm === 'last' ? ' last' : '') + '">' + tc.text + '</span>';
  giftMark();
  bp.classList.toggle('last', alarm === 'last'); bp.classList.toggle('danger', alarm === 'full');   // тревога в два шага (F3.11)
  $('game').classList.toggle('danger', alarm === 'full' && !G.s.lost);   // мест нет — красная виньетка по краям поля (версия 13, аудит C5)
  const RANK = { last: 1, full: 2 };
  if (alarm && (RANK[alarm] || 0) > (RANK[G.alarm] || 0)) trayAlarmEnter(alarm);   // вход в тревогу или её усиление
  if (!alarm) alarmClear('calm');
  G.alarm = alarm;
}
// Вход в тревогу лотка (T3.8, F3.11) или её усиление: одно место — тихо (обводка и хаптика), мест нет — «удар сердца».
// На уровнях 1–ALARM_GUIDE_LEVELS — контур на золотом кубике, к которому подходит больше всего из лотка (alarmCat), на
// ALARM_HINT_MS и тост с его именем; кубик не виден — фигура сперва доворачивается к нему. Контур с тостом — один раз на
// ступень (last / full) за уровень (G.alarmSeen); усиление last → full, пока висит контур, заменяет его и тост. Иначе (дальше,
// во время обучения, руки шага или знакомства с бустером, при чужой подсветке или если звать некуда) — разовый тост
// «Open a category first». Контур и тост снимает alarmClear: ход, конец тревоги, общая уборка подсказок.
function trayAlarmEnter(alarm){
  haptic('danger');
  if (alarm === 'full') Sfx.play('heart');
  log('event', 'tray.alarm', alarm);
  if (G.alarmSeen[alarm]) return;
  const s = G.s, U = UI_CFG, busy = V.hint && V.hint.kind !== 'alarm' && now() < V.hint.until;
  const id = s && !s.lost && s.li < U.ALARM_GUIDE_LEVELS && !G.tutor && !G.guide && !G.boostIntro && !busy ? alarmCat(s) : -1;
  if (id < 0){ onceToast('danger', 'Tray almost full! Open a category first'); return; }
  G.alarmSeen[alarm] = 1;
  // версия 13 (аудит E1, баг уровня 9): цель скрыта — фигура доворачивается к ней, как у Hint (focusTile; было — на 0,6 рад в её
  // сторону, и кольцо ложилось на чужой вмороженный кубик); кольцо рисуется, только когда цель видна (drawHintRing); тост тревоги
  // держится до хода (ALARM_TOAST_MS), разовые подсказки очереди и другие тосты его не сбивают (toast: приоритет тега alarm)
  const turn = focusTile(id);
  setHint(id, 'alarm', U.ALARM_HINT_MS + (turn ? CFG.FOCUS_MS : 0), turn ? CFG.FOCUS_MS : 0);
  if (turn) log('event', 'alarm.focus', 'tile=' + id);
  toast((alarm === 'full' ? 'Tray full! Open ' : 'Tray almost full! Open ') + dispTile(s.L, s.L.tiles[id]).label.toUpperCase(), U.ALARM_TOAST_MS, { top: true, tag: 'alarm' });
}
// Снять контур и тост тревоги (после хода, когда тревога кончилась, при уборке подсказок шага).
function alarmClear(why){
  if (V.hint && V.hint.kind === 'alarm'){ V.hint = null; log('fx.end', 'hint', 'alarm ' + why); }
  if (toastCur && toastCur.tag === 'alarm') toastHide('alarm ' + why);
}
// Мест нет (F3.11, сетка безопасности): палец лёг на кубик, тап по которому проиграет (trayLoseTap), — лоток вспыхивает
// красным до хода; отпустить мимо или повести (вращение) — отмена, порог драга уже есть. Только класс на #bufp: ввод не трогаем.
function trayFlash(){
  const el = $('bufp'); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  clearTimeout(G.flashT); G.flashT = setTimeout(() => el.classList.remove('flash'), UI_CFG.TRAY_FLASH_MS);
  log('fx.start', 'trayFlash');
}
// Разовые объяснения: один раз за всю игру (память — в сейве), через очередь TIPS (ЛОГИКА UI, TipQueue): пока висит
// любой тост, подсказка ждёт; засчитана — только если провисела UI_CFG.TIP_MIN_SEEN_MS, сбитая раньше покажется снова.
function onceToast(key, msg){ TIPS.push(key, msg); }
function slotEl(i){ return $('cats').children[i]; }
function bufEl(j){ return $('bufp').children[j]; }
function relRect(el){ const fr = $('frame').getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - fr.left + r.width / 2, y: r.top - fr.top + r.height / 2, w: r.width, h: r.height }; }

// --- очередь анимаций: фишки с поля летят сразу, остальные шаги — строго по порядку ---
// stagger — фишки с поля вылетают по очереди через столько мс; opt.lead — все позже на столько (магнит: кубик сперва
// приподнимается), opt.trail — за фишкой золотой след на #fx2d (магнит, F3.12), opt.blind — id кубика, тапнутого вслепую
// (его фишка вылетает с лицом «?» и переворачивается в полёте, F3.10), opt.noStreak — шаги не трогают чистую серию (магнит).
// Лёд и загадка соседей (F3.9) ждут «лопания» кубика, который их освободил: шаги thaw/reveal идут в журнале перед шагом
// этого кубика (removeTile) — копятся и стартуют через MECH_LAG_MS после его m.gone (цепь и магнит лопают позже).
function pushSteps(steps, stagger, opt){
  opt = opt || {};
  let k = 0, chainB = -1, last = null, pend = [];
  const lag = UI_CFG.MECH_LAG_MS / G.timeScale;
  const mech = (at) => { for (const st of pend) (st.k === 'thaw' ? thawIce : revealTile)(st.tile, at + lag); pend = []; };
  if (G.s && isWin(G.s)) for (const st of steps) if (st.k === 'collect' || st.k === 'bufCollect') last = st;   // финал: последний полёт — медленнее (F3.8)
  for (const st of steps){
    if (st.k === 'flip') continue;                  // двусторонний: переворот запускает popTile (кубик остаётся вторым словом)
    if (st.k === 'chain'){ breakChain(st.a, st.b); chainB = st.b; continue; }
    if (st.k === 'crate'){ breakCrate(st.crate); continue; }
    if (st.k === 'chestOpen'){ chestUnlock(st.crate); continue; }
    if (st.k === 'chest'){ chestPop(st); continue; }
    if (st.k === 'thaw' || st.k === 'reveal'){ pend.push(st); continue; }
    const e = { st, phase: 'new', delay: 0, slow: st === last ? UI_CFG.WIN_LAST_FLY : 0, noStreak: !!opt.noStreak };
    if ((st.k === 'place' || st.k === 'collect' || st.k === 'buffer') && V.meshes[cellId(st.tile)]){
      if (stagger) e.delay = (opt.lead || 0) + (k++) * stagger;
      e.trail = !!opt.trail; e.blind = opt.blind === st.tile;
      if (st.tile === chainB){ e.delay = CFG.CHAIN_DELAY_MS; popTile(st.tile, CFG.CHAIN_DELAY_MS / G.timeScale); }   // напарник по цепи — следом
      e.from = tileScreen(st.tile); startFly(e);
    }
    if (pend.length){ const m = V.meshes[cellId(st.tile)]; mech(m && m.gone ? m.gone : now()); }
    G.pipe.push(e);
  }
  mech(now());
  sweepChains();
}
function makeChip(tile, w, h, stk){
  tile = dispTile(G.s.L, tile);                   // скрытая тема — «???»
  const el = document.createElement('div');
  el.className = 'chip ' + (tile.kind === 'cat' ? 'cat' : 'word');
  el.style.width = w + 'px'; el.style.height = h + 'px';
  if (stk && stickerChip(el, stk, Math.min(w, h) * UI_CFG.CHIP_STK)){ $('chips').appendChild(el); return el; }
  el.innerHTML = itemHTML(tile, tile.kind === 'cat');
  $('chips').appendChild(el);
  return el;
}
// Фишка с поля — та же наклейка, что на грани кубика (версия 13, аудит D1; была кремовая плитка с картинкой вдвое мельче): пиксели
// текстуры наклейки (DataTexture — строки снизу вверх, переворот CSS) кладутся в canvas 256×256 фишки. Нет пикселей — false (как было).
function stickerChip(el, m, px){
  const img = m.tex && m.tex.image; if (!img) return false;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    if (img.data){ c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(img.data.buffer, img.data.byteOffset, img.data.length), 256, 256), 0, 0); c.className = 'flip'; }
    else c.getContext('2d').drawImage(img, 0, 0, 256, 256);
    c.style.width = c.style.height = Math.round(px) + 'px';
    el.className += ' stk'; el.appendChild(c); return true;
  } catch (e) { return false; }
}
function destOf(st){
  if (st.k === 'buffer') return relRect(bufEl(st.j));
  return relRect(slotEl(st.i));
}
function startFly(e){
  const st = e.st, tile = G.s.L.tiles[st.tile], to = destOf(st);
  e.to = to; e.t0 = now() + (e.delay || 0) / G.timeScale; e.dur = CFG.FLY_MS / G.timeScale * (G.pipe.length > 3 ? 0.6 : 1) * (e.slow || 1);
  if (!e.from) e.from = { x: to.x, y: to.y, s: to.w };
  const fromField = !e.blind && (st.k === 'place' || st.k === 'collect' || st.k === 'buffer') && V.meshes[cellId(st.tile)] && !V.meshes[cellId(st.tile)].duo;
  e.el = makeChip(tile, to.w, to.h, fromField ? V.meshes[cellId(st.tile)] : null);
  e.bend = fromField ? (e.from.x < to.x ? -1 : 1) * Math.min(70, Math.abs(to.y - e.from.y) * UI_CFG.FLY_BEND) : 0;   // дуга вбок (версия 13)
  e.el.style.visibility = 'hidden';
  if (e.blind){ e.real = { cls: e.el.className, html: e.el.innerHTML }; e.el.className = 'chip myst'; e.el.textContent = '?'; }   // вслепую — лицом «?» (F3.10)
  e.phase = 'fly';
  if (e.delay) setTimeout(() => Sfx.play('whoosh'), e.delay / G.timeScale); else Sfx.play('whoosh');
  log('fx.start', 'fly', st.k + ' tile=' + st.tile + (e.slow ? ' slow=' + e.slow : ''));
}
function startEntry(e){
  const st = e.st;
  if (st.k === 'part'){ partSwap(e); return; }      // босс (лаборатория): вторая фигура
  if (st.k === 'bufToSlot' || st.k === 'bufCollect'){
    const src = bufEl(st.from); e.from = relRect(src); e.from.s = e.from.w; src.classList.add('hidden');
    startFly(e); return;
  }
  if (st.k === 'lose'){ startLoseBeat(e); return; }
  if (st.k === 'complete'){
    const el = slotEl(st.i); el.classList.add('done'); if (UI_CFG.CLOSE_ON_TICKET && !(isWin(G.s) && !G.pipe.some(x => x !== e && x.st.k === 'complete'))) el.classList.add('fly'); e.t0 = now(); e.dur = CFG.COMPLETE_MS / G.timeScale; e.phase = 'fly';
    const r = relRect(el); burst(r.x, r.y, 30, ['#fde39a', '#f6cb5f', '#ffffff', '#ef6a55']);
    const i = G.doneN++;                            // какая по счёту категория уровня закрыта (с нуля): похвала и высота аккорда
    if (isWin(G.s) && !G.pipe.some(x => x !== e && x.st.k === 'complete')){   // последняя (F3.8): без ленты, похвалы и аккорда — финал
      hudProgress(); log('fx.start', 'complete', 'cat=' + G.s.L.catNames[st.cat] + ' n=' + i + ' last'); winBegin(); return;
    }
    if (UI_CFG.CLOSE_ON_TICKET) ticketClose(st.i, praiseWord(i, G.s.L.catNames.length)); else ribbon(st.cat, praiseWord(i, G.s.L.catNames.length), i);   // версия 13 — праздник на билетике; прежняя лента (F4) — ключом
    hudProgress();
    Sfx.play('complete', i); haptic('complete'); log('fx.start', 'complete', 'cat=' + G.s.L.catNames[st.cat] + ' n=' + i); return;
  }
  e.t0 = now(); e.dur = 0; e.phase = 'fly';
}
function finishEntry(e){
  const st = e.st;
  if (st.k === 'part'){ partEnd(e); return; }
  if (e.el) e.el.remove();
  const grew = streakNote(st, e.noStreak);          // чистая серия — до перерисовки: огонёк «×N» рисует renderPanels
  renderPanels(st.snap);
  if (st.k === 'place' || st.k === 'bufToSlot'){ slotEl(st.i).classList.add('bump'); Sfx.play('place'); }
  if (st.k === 'collect' || st.k === 'bufCollect'){
    const sl = st.snap.slots[st.i]; const el = slotEl(st.i); el.classList.add('bump'); G.collected.push(st.tile);
    if (sl) pipPop(st.i, sl);                       // новое деление выпрыгивает с золотым свечением (F3.6)
    const r = relRect(el); burst(r.x, r.y, 10, ['#fde39a', '#ffffff']);
    if (e.blind) burst(r.x, r.y, 14, ['#ffd23f', '#ffffff']);   // вслепую попал — ещё искра (F3.10)
    const n = sl ? sl.total - sl.left : G.s.L.tiles.filter(t => t.kind === 'word' && t.cat === G.s.L.tiles[st.tile].cat).length;   // n-е слово — n-я ступень
    G.chimeK = chimeStep(n, G.chimeK, G.streak); Sfx.play('collect', G.chimeK);   // в серии — дальше вверх через границы категорий
    if (grew && G.streak % UI_CFG.STREAK_COMBO === 0 && !isWin(G.s)){ G.comboAt = st.i; G.comboPt = e.from && e.from.s ? e.from : null; }   // версия 13: «Combo!» — над местом сбора   // «Combo!» — когда уйдёт лента закрытия (tickRibbons); на выигрышном ходе — фанфара, без него
  }
  if (st.k === 'buffer'){
    bufEl(st.j).classList.add('bump'); Sfx.play('buffer'); haptic('buffer');
    if (e.blind) Sfx.play('oops', undefined, UI_CFG.TOK_GAP_MS * 2);   // вслепую ушёл в лоток — мягкое «уп-с» после «тока»
    const tip = trayTipFor(st.snap, dispNames(G.s.L), st.tile); onceToast(tip.key, tip.text);   // нет открытой / не подходит / слоты заняты (скрытая тема — «???»)
  }
  if (st.k === 'place' || st.k === 'bufToSlot'){ const r = relRect(slotEl(st.i)); burst(r.x, r.y, 12, ['#fde39a', '#ffffff']); if (e.blind) burst(r.x, r.y, 14, ['#ffd23f', '#ffffff']); traitOpened(G.s.L.tiles[st.tile]); }
  if (st.k === 'complete'){ log('fx.end', 'complete'); camFit(); }   // закрытие прошло — подгонка по живым (U3); шаг open2 — tickTutor, когда лента улетела
  if (st.k === 'lose') log('fx.end', 'loseBeat', 'tile=' + st.tile);
  else if (e.el) log('fx.end', 'fly', st.k);
}
// Чистая серия (раздел 4 аудита, задача 18): streakStep по шагу очереди — ход в открытую категорию +1, в лоток — тихий сброс
// (без звука сверх «тока»), закрытие не сбрасывает. G.streakSlot — билетик последней категории: на нём с STREAK_FROM огонёк
// «×N» (renderPanels); его билетик закрылся — огонёк снят (новая карточка в том же слоте — не его). noStreak — шаг магнита: не ход
// игрока, серию не трогает. → выросла ли серия.
function streakNote(st, noStreak){
  if (st.k === 'complete' && st.i === G.streakSlot) G.streakSlot = -1;
  if (noStreak) return false;
  const was = G.streak; G.streak = streakStep(G.streak, st.k);
  if (st.k === 'collect') G.streakSlot = st.i;
  if (G.streak === was) return false;
  if (!G.streak){ G.streakSlot = -1; if (was >= UI_CFG.STREAK_FROM) log('event', 'streak.reset', 'was=' + was); return false; }
  if (G.streak >= UI_CFG.STREAK_FROM) log('event', 'streak', 'n=' + G.streak + ' slot=' + st.i);
  return G.streak > was;
}
// «Combo!» (каждые STREAK_COMBO фишек серии): мини-похвала под билетиком, искры и два светлых звона. Ждёт в G.comboAt, пока
// идёт закрытие категории и её лента (иначе надпись ложится на ленту), — запускает tickRibbons.
// Версия 13 (аудит C2): надпись — над местом сбора на поле (где был кубик), UI_CFG.COMBO_MS, а не под билетиком: имя открытой
// категории не закрывается. Места нет (фишка из лотка) — над билетиком снаружи рамки.
function comboTag(i){
  const p = G.comboPt, r = relRect(slotEl(i)); G.comboPt = null;
  const x = p ? p.x : r.x, y = p ? p.y - p.s * 0.2 : r.y - r.h / 2 - 22;
  floatAt(x, y, 'Combo!', 'combo', UI_CFG.COMBO_MS);
  burst(x, y, 16, ['#ffb347', '#ffd23f', '#ffffff']); Sfx.play('combo');
}
// Новое деление билетика (F3.6): 1 → PIP_POP → 1 за PIP_POP_MS с золотым свечением (CSS .pips i.new); деления
// перерисовываются в renderPanels — класс живёт до следующей перерисовки.
function pipPop(i, sl){
  const el = slotEl(i), p = el && el.querySelectorAll('.pips i')[sl.total - sl.left - 1];
  if (p) p.classList.add('new');
}
// Раскрытие группы (F4, вместо прежней похвалы): золотая лента у верха поля — похвала по лестнице (praiseWord) и имя категории,
// под ними мини-фишки её слов (Word) / картинок (Picto) в порядке сбора (ribbonItems), по одной через RIBBON_CHIP_MS, каждая со
// ступенью звона (collectPitch в тональности аккорда закрытия). Потом лента улетает в монету уровня, монета подпрыгивает.
// Время — по плану ribbonPlan от абсолютного t0; ленты подряд (магнит закрыл две категории) — в очередь: следующая въезжает,
// когда предыдущая улетает. prefers-reduced-motion — без въезда, полёта и подскока.
const htmlEsc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function ribbon(cat, word, i){
  const L = G.s.L, name = L.catNames[cat], ids = ribbonItems(L, cat, G.collected), plan = ribbonPlan(ids.length);
  const g = $('game').getBoundingClientRect(), fr = $('frame').getBoundingClientRect(), ic = traitIcon(catTile(L, cat));
  const el = document.createElement('div'); el.className = 'ribbon';
  el.style.top = fieldTop(g, fr) + 'px'; el.style.visibility = 'hidden';
  el.innerHTML = '<div class="rb-head"><b class="rb-praise">' + htmlEsc(word) + '</b><span class="rb-name">' + (ic ? traitIconHTML(ic) : '') + htmlEsc(name.toUpperCase()) + '</span></div>'
    + '<div class="rb-items">' + ids.map(id => { const t = L.tiles[id]; return GAME.pics && t.emoji ? '<i class="rb-chip pic">' + t.emoji + '</i>' : '<i class="rb-chip">' + htmlEsc(t.label) + '</i>'; }).join('') + '</div>';
  $('chips').appendChild(el);
  const t0 = Math.max(now(), G.ribbonNext || 0);
  G.ribbonNext = t0 + plan.flyAt / G.timeScale;
  G.ribbons.push({ el, t0, plan, up: completePitch(i)[0] / UI_CFG.PITCH_C5, shown: 0, to: null });
  log('fx.start', 'ribbon', word + ' ' + name + ' items=' + ids.length);
}
// Закрытие категории на самом билетике (версия 13, аудит D2; было — лента на всю ширину 8–9 раз за уровень): билетик вспыхивает
// (CSS .slot.done.fly), над ним — короткая похвала по лестнице (praiseWord), копия билетика улетает в монету уровня (TICKET_FLY_MS),
// монета подпрыгивает. reduced motion — без полёта.
function ticketClose(i, word){
  const el = slotEl(i), r = relRect(el), U = UI_CFG, coin = $('lvcoin');
  floatAt(r.x, r.y - 4, word, 'praise', U.PRAISE_TAG_MS);   // похвала — штампом на самом билетике (над ним — шапка)
  log('fx.start', 'ticketClose', word + ' slot=' + i);
  const bounce = () => { if (REDUCED) return; coin.classList.remove('bounce'); void coin.offsetWidth; coin.classList.add('bounce'); setTimeout(() => coin.classList.remove('bounce'), U.COIN_BOUNCE_MS); log('fx.end', 'ticketClose', 'lvcoin'); };
  if (REDUCED || gpuSafe() || !el.animate){ bounce(); return; }   // слабая видеокарта — без полёта копии (как без частиц)
  const fr = $('frame').getBoundingClientRect(), b = coin.getBoundingClientRect(), cp = el.cloneNode(true);
  cp.className = 'slot card tfly'; cp.style.cssText = 'position:absolute;left:' + (r.x - r.w / 2) + 'px;top:' + (r.y - r.h / 2) + 'px;width:' + r.w + 'px;height:' + r.h + 'px;margin:0';
  $('chips').appendChild(cp);
  const dx = b.left + b.width / 2 - fr.left - r.x, dy = b.top + b.height / 2 - fr.top - r.y, d = U.TICKET_FLY_MS / G.timeScale, wait = U.TICKET_FLY_AT / G.timeScale;
  const a = cp.animate([{ transform: 'none', opacity: 1, offset: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.25 },
    { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.22) rotate(-10deg)', opacity: 0.6, offset: 1 }], { duration: d + wait, easing: 'cubic-bezier(.45,0,.6,1)', fill: 'forwards' });
  a.onfinish = () => { cp.remove(); bounce(); };
}
// Верх поля под счётчиком лотка (координаты #frame): там лента раскрытия и плашка «LEVEL CLEAR!».
function fieldTop(g, fr){
  const tc = $('bufp').querySelector('.tcount'), under = tc ? tc.getBoundingClientRect().bottom + 4 : 0;
  return Math.max(g.top + UI_CFG.TOAST_GAP_PX, under) - fr.top;
}
function tickRibbons(){
  if (G.comboAt >= 0 && G.screen === 'game' && !G.ribbons.length && !G.winFx && !G.pipe.some(x => x.st.k === 'complete')){ comboTag(G.comboAt); G.comboAt = -1; }   // поверх окон (пауза, магазин) не всплывает — ждёт игрового экрана
  if (!G.ribbons.length) return;
  const t = now(), U = UI_CFG, coin = $('lvcoin');
  G.ribbons = G.ribbons.filter(r => {
    const ms = (t - r.t0) * G.timeScale, P = r.plan;
    if (ms < 0) return true;
    r.el.style.visibility = 'visible';
    const chips = r.el.querySelectorAll('.rb-chip');
    while (r.shown < P.chipAt.length && ms >= P.chipAt[r.shown]){   // мини-фишка — ступень пентатоники в тональности аккорда
      chips[r.shown].classList.add('on'); Sfx.play('chime', collectPitch(r.shown + 1) * r.up); r.shown++;
    }
    if (ms >= P.endAt || (REDUCED && ms >= P.flyAt)){
      r.el.remove();
      if (!REDUCED){ coin.classList.remove('bounce'); void coin.offsetWidth; coin.classList.add('bounce'); setTimeout(() => coin.classList.remove('bounce'), U.COIN_BOUNCE_MS); }
      log('fx.end', 'ribbon', 'lvcoin'); return false;
    }
    if (REDUCED){ r.el.style.transform = 'none'; return true; }
    if (ms < U.RIBBON_IN_MS){                         // въезд слева
      const q = 1 - Math.pow(1 - ms / U.RIBBON_IN_MS, 3);
      r.el.style.transform = 'translateX(' + ((q - 1) * (r.el.offsetWidth + 24)).toFixed(1) + 'px)';
    } else if (ms < P.flyAt) r.el.style.transform = 'none';
    else {                                            // полёт в монету: сжаться к её центру
      if (!r.to){ const a = r.el.getBoundingClientRect(), b = coin.getBoundingClientRect(); r.to = { x: b.left + b.width / 2 - (a.left + a.width / 2), y: b.top + b.height / 2 - (a.top + a.height / 2) }; }
      const q = Math.min(1, (ms - P.flyAt) / U.RIBBON_FLY_MS), e = q * q * (3 - 2 * q);
      r.el.style.transform = 'translate(' + (r.to.x * e).toFixed(1) + 'px,' + (r.to.y * e).toFixed(1) + 'px) scale(' + (1 - 0.88 * e).toFixed(3) + ')';
      r.el.style.opacity = (1 - 0.5 * e).toFixed(3);
    }
    return true;
  });
}
// Пауза проигрыша (F3.1): шаг 'lose' в очереди длится UI_CFG.LOSE_BEAT_MS — фишка виновника летит к лотку (LOSE_FLY_MS,
// с разгоном — удар), лоток трясётся и вспыхивает красным, фишка отскакивает к кубику (easeOutBack, LOSE_BOUNCE_MS), кубик
// вспыхивает и трясётся (loseFx); очередь опустела — окно. «?»-виновник летит фишкой «?» (имя не раскрываем).
function startLoseBeat(e){
  const id = e.st.tile, tile = G.s.L.tiles[id], tr = relRect($('bufp')), b0 = bufEl(0), sl = b0 ? relRect(b0) : { w: 60, h: 52 };
  e.t0 = now(); e.dur = UI_CFG.LOSE_BEAT_MS / G.timeScale; e.phase = 'beat';
  G.loseBeat = { t0: e.t0, id, hit: false, chip: false };
  if (!REDUCED && V.meshes[cellId(id)]){
    e.from = tileScreen(id); e.to = { x: tr.x, y: tr.y, w: sl.w, h: sl.h };
    e.el = makeChip(dispTile(G.s.L, tile), sl.w, sl.h); e.el.style.visibility = 'hidden';
    if (G.s.hidden[id]){ e.el.className = 'chip myst'; e.el.textContent = '?'; }
    G.loseBeat.chip = true;
  }
  log('fx.start', 'loseBeat', 'tile=' + id + (REDUCED ? ' reduced' : ''));
}
function tickLoseBeat(e, t){
  const U = UI_CFG, k = (t - e.t0) * G.timeScale;
  if (!G.loseBeat.hit && k >= (REDUCED ? 0 : U.LOSE_FLY_MS)){       // удар о полный лоток
    G.loseBeat.hit = true;
    const b = $('bufp'); b.classList.remove('bust'); void b.offsetWidth; b.classList.add('bust');
    setTimeout(() => b.classList.remove('bust'), 520);
    Sfx.play('bonk'); haptic('lose'); log('fx.start', 'trayBust');
  }
  if (!e.el) return;
  if (k >= U.LOSE_FLY_MS + U.LOSE_BOUNCE_MS){ e.el.remove(); e.el = null; log('fx.end', 'loseChip'); return; }
  const home = tileScreen(G.loseBeat.id), s0 = Math.min(1.4, (home.s || e.to.w) / e.to.w);
  let x, y, sc;
  if (k < U.LOSE_FLY_MS){
    const q = Math.pow(k / U.LOSE_FLY_MS, 2), lift = Math.min(90, Math.abs(e.to.y - home.y) * 0.2 + 30);
    x = home.x + (e.to.x - home.x) * q; y = home.y + (e.to.y - home.y) * q - Math.sin(Math.PI * q) * lift; sc = s0 + (1 - s0) * q;
  } else {
    const q = easeOutBack((k - U.LOSE_FLY_MS) / U.LOSE_BOUNCE_MS);
    x = e.to.x + (home.x - e.to.x) * q; y = e.to.y + (home.y - e.to.y) * q; sc = 1 + (s0 - 1) * Math.min(1, q);
  }
  e.el.style.visibility = 'visible';
  e.el.style.transform = 'translate(' + (x - e.to.w / 2) + 'px,' + (y - e.to.h / 2) + 'px) scale(' + sc.toFixed(3) + ')';
}
function tickPipe(){
  const t = now();
  for (const e of G.pipe){
    if (e.phase === 'beat'){ tickLoseBeat(e, t); continue; }
    if (e.phase !== 'fly' || !e.el) continue;
    if (t < e.t0){ e.el.style.visibility = 'hidden'; continue; }
    e.el.style.visibility = 'visible';
    const k = Math.min(1, (t - e.t0) / e.dur), q = 1 - Math.pow(1 - k, 3);
    const lift = Math.min(120, Math.abs(e.to.y - e.from.y) * 0.25 + 40);
    const x = e.from.x + (e.to.x - e.from.x) * q + Math.sin(Math.PI * q) * (e.bend || 0), y = e.from.y + (e.to.y - e.from.y) * q - Math.sin(Math.PI * q) * lift;
    const s0 = Math.min(e.bend !== undefined && e.el.classList.contains('stk') ? 2.2 : 1.4, (e.from.s || e.to.w) / e.to.w), dive = e.st.k === 'collect' || e.st.k === 'bufCollect';
    const d = dive ? diveScale(k) : null, sc = (s0 + (1 - s0) * q) * (d ? d.scale : 1);   // в билетик — «ныряет» (F3.6)
    let sx = 1;
    if (e.blind){                                     // вслепую: на BLIND_FLIP_AT полёта переворот scaleX 1 → 0 → 1, на середине — настоящее лицо
      const f = blindFlip((t - e.t0 - UI_CFG.BLIND_FLIP_AT * e.dur) * G.timeScale);
      if (f.real && e.real){ e.el.className = e.real.cls; e.el.innerHTML = e.real.html; e.real = null; log('fx.start', 'blindFlip', 'tile=' + e.st.tile); }
      if (!REDUCED) sx = Math.max(0.02, f.sx);
    }
    e.el.style.transform = 'translate(' + (x - e.to.w / 2) + 'px,' + (y - e.to.h / 2) + 'px) scale(' + (sc * sx).toFixed(3) + ',' + sc.toFixed(3) + ')';
    if (d) e.el.style.opacity = d.alpha.toFixed(3);
    if (e.trail && !REDUCED && !gpuSafe() && k < 0.85) FX.parts.push({ t: t + UI_CFG.MAGNET_TRAIL_LAG_MS, x, y, vx: 0, vy: 0, g: 0, life: UI_CFG.MAGNET_TRAIL_MS / 1000, c: (e.tr = !e.tr) ? '#ffd23f' : '#fff3c4', s: 6 });   // золотой след дуги — за фишкой
  }
  while (G.pipe.length){
    const e = G.pipe[0];
    if (e.phase === 'new') startEntry(e);
    if (t < e.t0 + e.dur) break;
    finishEntry(e); G.pipe.shift();
  }
  if (!G.pipe.length && G.s && G.screen === 'game'){
    if (G.s.lost && !G.loseShown){ G.loseShown = true; goto('lose'); Sfx.play('lose'); log('event', 'level.lose', 'moves=' + G.s.moves); noteFail(); }   // пауза проигрыша — шаг 'lose' очереди
    if (isWin(G.s) && !G.ending){ startWin(); }
    else if (chestsOnlyLeft(G.s) && !G.chestAuto){ G.chestAuto = 1; const s0 = G.s;
      sceneLater(380, () => { if (G.s !== s0) return; const st = []; G.s = takeChests(G.s, st); log('event', 'chest.auto', st.length); pushSteps(st); G.chestAuto = 0; }); }
  }
}

// --- 2D-эффекты поверх (искры, конфетти) — абсолютное время, закрытые формулы движения ---
const FX = { parts: [] };
function burst(x, y, n, colors, at){                // at — абсолютное время старта (по умолчанию сейчас)
  if (gpuSafe()) return;                            // слабая видеокарта — без частиц
  const t = at || now(), r = mulberry32((t | 0) + n);
  for (let k = 0; k < n; k++){ const a = r() * Math.PI * 2, sp = 90 + r() * 220;
    FX.parts.push({ t, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, g: 520, life: 0.55 + r() * 0.35, c: colors[k % colors.length], s: 3 + r() * 4, rot: r() * 6 }); }
}
const CONFETTI_COLS = ['#ffd23f', '#ff6b6b', '#4cc46a', '#3ea3ee', '#a04cf0', '#ff9f43', '#ffffff'];
// Пыль снятого кубика (версия 13, аудит D1): несколько костяных крошек из точки кубика в момент at, мелко и коротко.
function dust(x, y, size, at){
  if (gpuSafe() || REDUCED) return;
  const r = mulberry32(((at || now()) | 0) + 3), n = UI_CFG.DUST_N;
  for (let k = 0; k < n; k++){ const a = Math.PI * (1.1 + 0.8 * r()), sp = 50 + r() * 90;
    FX.parts.push({ t: at || now(), x: x + (r() - 0.5) * size * 0.5, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, g: 260, life: 0.28 + r() * 0.16, c: k % 2 ? '#fff7ea' : '#e6d6b8', s: 2 + r() * 3 }); }
}
// Финал (версия 13, аудит D3): залпы конфетти с двух боков поля снизу — вверх и к середине (было: дождь сверху на всю ширину).
function confetti(){
  if (gpuSafe()) return;
  const fr = $('frame').getBoundingClientRect(), gr = $('game').getBoundingClientRect(), y = gr.bottom - fr.top - gr.height * 0.12;
  confettiBurst(0, y, UI_CFG.WIN_SIDE_N, -1.05); confettiBurst(fr.width, y, UI_CFG.WIN_SIDE_N, -Math.PI + 1.05);
}
// Залп конфетти из точки веером: dir — угол середины веера (по умолчанию вверх; с боков — вверх и внутрь), потом падает.
function confettiBurst(x, y, n, dir){
  if (gpuSafe()) return;
  const t = now(), r = mulberry32((t | 0) + 7 + (x | 0)), cols = CONFETTI_COLS, side = dir !== undefined, a0 = side ? dir : -Math.PI / 2;
  for (let k = 0; k < n; k++){ const a = a0 + (r() - 0.5) * (side ? 0.75 : Math.PI * 1.5), sp = side ? 520 + r() * 520 : 260 + r() * 420;
    FX.parts.push({ t: t + (side ? r() * 160 : 0), x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 620, life: 1.8 + r() * 1.0, c: cols[k % cols.length], s: 6 + r() * 5, rot: r() * 6, flat: true }); }
}
function drawFX(){
  const cv = $('fx2d'), fr = $('frame').getBoundingClientRect(), DPR = dprNow();
  if (cv.width !== Math.round(fr.width * DPR) || cv.height !== Math.round(fr.height * DPR)){ cv.width = Math.round(fr.width * DPR); cv.height = Math.round(fr.height * DPR); }
  const c = cv.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, fr.width, fr.height);
  const t = now();
  const ts = G.timeScale / 1000;                     // возраст частицы — с G.timeScale (замедление дебага замедляет и искры)
  FX.parts = FX.parts.filter(p => (t - p.t) * ts < p.life);
  for (const p of FX.parts){
    const k = (t - p.t) * ts; if (k < 0) continue;
    const x = p.x + p.vx * k, y = p.y + p.vy * k + 0.5 * p.g * k * k, a = Math.max(0, 1 - k / p.life);
    c.globalAlpha = p.flat ? Math.min(1, a * 3) : a; c.fillStyle = p.c;
    if (p.flat){ c.save(); c.translate(x, y); c.rotate(p.rot + k * 5); c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2 * (1 + Math.sin(k * 9 + p.rot))); c.restore(); }
    else { c.beginPath(); c.arc(x, y, p.s * (0.4 + a * 0.6), 0, Math.PI * 2); c.fill(); }
  }
  c.globalAlpha = 1;
  drawHintRing(c, t);
}
// Кольцо вокруг подсвеченного кубика (U13): у Hint и ревайва — кольцо и волна каждые HINT_RING_MS, у подмигивания — одна
// волна на каждый подскок. Центр и размер — tileScreen каждый кадр; prefers-reduced-motion — без волны.
function drawHintRing(c, t){
  const H = V.hint, U = UI_CFG;
  if (!H || !H.ring || !G.s || G.screen !== 'game' || t < H.t || t >= H.until || !G.s.alive[H.id] || !V.meshes[cellId(H.id)]) return;
  if (H.kind === 'alarm'){                            // версия 13: кольцо тревоги — только на видимой цели и не во время доворота
    if (V.tween || V.spin) return;
    if (H.visT === undefined || t - H.visT > 250){ H.visT = t; H.vis = tileVisible(H.id, 2); if (!H.vis && !H.visLog){ H.visLog = 1; log('event', 'alarm.ring', 'hidden tile=' + H.id); } }
    if (!H.vis) return;
  }
  const p = tileScreen(H.id), r = p.s * U.HINT_RING_R, ms = (t - H.t) * G.timeScale, waves = [];
  const ring = (rad, a) => {
    c.globalAlpha = a; c.beginPath(); c.arc(p.x, p.y, rad, 0, Math.PI * 2);
    c.lineWidth = U.HINT_RING_W + 2; c.strokeStyle = 'rgba(6,58,47,.55)'; c.stroke();     // тёмная кайма — кольцо видно и на сукне
    c.lineWidth = U.HINT_RING_W; c.strokeStyle = '#c9ffeb'; c.stroke();
  };
  if (H.kind === 'wink'){ const ph = ms % (U.WINK_MS + U.WINK_GAP_MS); if (ph >= U.WINK_MS) return; if (REDUCED) ring(r, 0.9); else waves.push(ph / U.WINK_MS); }
  else { ring(r, 0.9); if (!REDUCED) waves.push((ms % U.HINT_RING_MS) / U.HINT_RING_MS); }
  for (const k of waves) ring(r * (1 + U.HINT_RING_GROW * k), 0.9 * (1 - k));
  c.globalAlpha = 1;
}

// Подсветка кубика id (V.hint): kind 'tutor' / 'first' — шаги с рукой (висит до хода), 'hint' — бустер, 'revive' — после
// ревайва, 'wink' — подмигивание простоя, 'alarm' — категория при тревоге лотка (мягкий контур); ring — кольцо на #fx2d
// (Hint, ревайв, подмигивание, тревога). delay — начать позже (подмигивание и тревога после доворота).
function setHint(id, kind, ms, delay){
  const t0 = now() + (delay || 0) / G.timeScale;
  V.hint = { id, kind, t: t0, until: t0 + ms / G.timeScale, ring: kind === 'hint' || kind === 'revive' || kind === 'wink' || kind === 'alarm' };
  log('fx.start', 'hint', kind + ' tile=' + id + (V.hint.ring ? ' ring' : '') + (delay ? ' delay=' + delay : ''));
}
// Приглушение остальных кубиков (T3.2): доля 0…1 нарастает/спадает за UI_CFG.DIM_MS от абсолютного времени.
function dimAmt(t){ const a = V.dimAnim; if (!a) return 0; const k = Math.min(1, (t - a.t0) * G.timeScale / UI_CFG.DIM_MS); return a.from + (a.to - a.from) * k; }
function setDim(id){
  const to = id >= 0 ? 1 : 0, cur = dimAmt(now());
  if (V.dimAnim ? V.dimAnim.to === to && V.dimId === id : !to) return;
  V.dimId = id; V.dimAnim = { from: cur, to, t0: now() };
  log(to ? 'fx.start' : 'fx.end', 'dim', to ? 'tile=' + id : '');
}

// --- рука-указатель (T3.2): DOM #hand поверх поля, касания проходят насквозь. Три места: base — постоянная (шаг обучения,
// первый ход: «нажатие» над кубиком), flash — «нажатие» со сроком (после ревайва), swipe — «свайп» со сроком («Drag to
// spin»); видна swipe, иначе flash, иначе base — свайп не перетирает руку ревайва и наоборот: кончится — покажется другая.
// Кончик пальца — handPoint (ниже центра на UI_CFG.HAND_TIP_DY), каждый кадр (рука едет вместе с доворотом); поза — handPose
// (ЛОГИКА UI) от абсолютного времени; prefers-reduced-motion — рука стоит нажатой. Прячется поверх окон, при
// проигрыше/победе, пока игрок крутит фигуру и пока фигура крутится по инерции (V.spin).
const Pointer = {
  base: null, flash: null, swipe: null, on: false,
  show(target, mode, opt){
    opt = opt || {};
    const id = typeof target === 'number' ? target : -1;
    const p = { id, x: id < 0 ? target.x : 0, y: id < 0 ? target.y : 0, mode: mode || 'tap', dir: opt.dir || 1, t0: now(),
      until: opt.ms ? now() + opt.ms / G.timeScale : Infinity, why: opt.why || '', flip: !!opt.flip };   // flip — палец вниз (рука сверху: кнопка у нижнего края)
    this[p.mode === 'swipe' ? 'swipe' : opt.ms ? 'flash' : 'base'] = p;
    log('fx.start', 'hand', p.mode + (id >= 0 ? ' tile=' + id : '') + (p.why ? ' ' + p.why : ''));
  },
  hide(which, why){
    for (const k of which ? [which] : ['base', 'flash', 'swipe']) if (this[k]){ this[k] = null; log('fx.end', 'hand', k + (why ? ' ' + why : '')); }
  },
  cur(){ return this.swipe || this.flash || this.base; },
  tick(){
    const el = $('hand'), t = now(), U = UI_CFG;
    for (const k of ['flash', 'swipe']) if (this[k] && t >= this[k].until) this.hide(k, 'timeout');
    for (const k of ['base', 'flash']){ const q = this[k]; if (q && q.id >= 0 && (!G.s || !G.s.alive[q.id])) this.hide(k, 'gone'); }
    const p = this.cur();
    const vis = !!p && !!G.s && G.screen === 'game' && !G.s.lost && !G.ending && !(down && down.moved) && !V.spin;
    if (vis !== this.on){ this.on = vis; el.classList.toggle('on', vis); }
    if (!vis) return;
    const k = U.HAND_W / U.HAND_ART_W, hx = U.HAND_TIP[0] * k, hy = U.HAND_TIP[1] * k, ring = el.firstChild;
    const T = p.mode === 'swipe' ? U.HAND_SWIPE_MS : U.HAND_TAP_MS, ph = REDUCED ? U.HAND_TAP_PH.press : ((t - p.t0) * G.timeScale % T) / T;
    const pose = handPose(p.mode, ph), rk = REDUCED ? -1 : pose.ring;
    let x, y;
    if (p.id >= 0){ const q = handPoint(p.id); x = q.x; y = q.y; } else { x = p.x; y = p.y; }
    if (p.mode === 'swipe') x += U.HAND_SWIPE_PX * p.dir * pose.along;                       // прижал — протянул по полю — отпустил
    else { x += U.HAND_PUSH[0] * pose.push; y += U.HAND_PUSH[1] * pose.push * (p.flip ? -1 : 1); }   // подвёл — нажал — отпустил — отвёл
    el.style.transform = 'translate(' + (x - hx).toFixed(1) + 'px,' + (y - hy).toFixed(1) + 'px) scale(' + pose.sc.toFixed(3) + ',' + (pose.sc * (p.flip ? -1 : 1)).toFixed(3) + ')';
    el.style.opacity = pose.op.toFixed(2);
    ring.style.visibility = rk < 0 ? 'hidden' : 'visible';
    if (rk >= 0){ ring.style.transform = 'scale(' + (U.HAND_RING[0] + (U.HAND_RING[1] - U.HAND_RING[0]) * rk).toFixed(3) + ')'; ring.style.opacity = (1 - rk).toFixed(2); }
  },
};

// --- Telegram iOS (U4, урок lesson-telegram-ios-swipe-close): свайп вправо закрывает страницу, пока у неё нет шага
// назад. На первом входе в партию кладём запись в историю (один раз за сессию); «назад» (popstate) кладёт её снова и
// ставит паузу — Settings. Во фрейме (артефакт) историю не трогаем. Переход по хешу (#settings и т. п.) — не «назад»:
// его узнаём по сменившемуся хешу и отдаём hashchange. window.history — на случай своей переменной history.
function histGuard(){
  if (G.histArmed || window.top !== window) return;
  try { window.history.pushState({ g: 1 }, ''); G.histArmed = true; G.histHash = location.hash; log('event', 'back.armed'); } catch (e) {}
}
window.addEventListener('popstate', (e) => {
  if (!G.histArmed || (e.state && e.state.g) || location.hash !== G.histHash) return;
  try { window.history.pushState({ g: 1 }, ''); } catch (err) {}
  log('event', 'back.blocked', G.screen);
  if (G.screen === 'game') goto('settings');
});

// Строки «How to play» (T3.11): ключ helpRows → <li> с мини-значком. Значки бустеров — те же SVG, что на кнопках.
const boostSVG = (k) => { const el = $('btn-' + k), svg = el && el.querySelector('svg'); return svg ? svg.outerHTML : ''; };
const HELP_ROWS = {
  cat: () => `<li><span class="mini gold">FRUITS</span><span>Tap a gold <b>category</b> cube to open it on top.</span></li>`,
  word: () => `<li><span class="mini" style="background:var(--tile);box-shadow:inset 0 0 0 2px var(--tile-edge);color:var(--tile-ink)${GAME.pics ? ';font-size:22px' : ''}">${GAME.sample[0]}</span><span>Tap ${GAME.nouns} that belong to an open category.</span></li>`,
  tray: () => `<li><span class="mini tray"><i></i><i class="t"></i><i></i></span><span>Other cubes wait in the tray. If the tray overflows, you lose.</span></li>`,
  crate: () => `<li><span class="mini" style="background:#a8662f;color:#fff">CRATE</span><span>A crate breaks when a cube next to it is cleared.</span></li>`,
  ice: () => `<li><span class="mini" style="background:var(--ice);box-shadow:inset 0 0 0 2px var(--ice-edge);color:var(--ice-ink)">ICE</span><span>A frozen cube melts when a cube next to it is cleared.</span></li>`,
  mystery: () => `<li><span class="mini" style="background:var(--myst);box-shadow:inset 0 0 0 2px var(--myst-gold-edge);color:var(--myst-gold);font:700 22px var(--font)">?</span><span>A ? cube hides its ${GAME.noun} until a cube next to it is cleared.</span></li>`,
  chain: () => `<li><span class="mini" style="background:var(--tile);box-shadow:inset 0 0 0 2px var(--tile-edge)">${CHAIN_SVG}</span><span>Chained cubes go together — keep room for both.</span></li>`,
  traits: () => { const T = GAME.traitsCard, ic = GAME.traits && GAME.traits.icon(T.key);
    return `<li><span class="mini gold">${ic ? traitIconHTML(ic) : ''}${T.name}</span><span>${T.help}</span></li>`; },
  hint: () => `<li><span class="mini bst">${boostSVG('hint')}</span><span>Hint shows a good move.</span></li>`,
  magnet: () => `<li><span class="mini bst">${boostSVG('magnet')}</span><span>Magnet pulls ${GAME.nouns} into an open category.</span></li>`,
  spin: () => `<li><span class="mini" style="background:var(--jade-btn);color:#fff;font-size:20px">↻</span><span>Drag to spin, pinch to zoom. Clear every cube!</span></li>`,
};

// --- экраны: DOM-оверлеи, любой открывается кодом или хешем (§6, §11) ---
const META_SCREENS = { shop: 1, album: 1, ad: 1 };      // из них CLOSE не возвращает (реклама из магазина возвращает в магазин)
const STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17.1l-6.1 3.5 1.5-6.8-5.2-4.6 6.9-.7z"/></svg>';
const BOOST_NAMES = { hint: 'Hint', magnet: 'Magnet' };
// --- лаборатория геймплея (PRT-26, 29.11): сборка лаборатории (build-lab.mjs игры) ставит window.WC_LAB — в меню вместо PLAY список пробных
// уровней LAB_LEVELS (все открыты, режим без сохранения: прогресс линейки не трогается); победа — «BACK TO LAB», проигрыш и QUIT — тоже
// в список. Обычные сборки (dev и стор) списка не показывают; в сторе LAB_LEVELS вырезаны вместе с блоками DEV. ---
function labOn(){ try { return !!window.WC_LAB && labLevels().length > 0; } catch (e) { return false; } }
function labTitle(k){ const sp = labLevels()[k]; return (sp && sp.title) || 'Lab ' + (k + 1); }
function labMenu(){
  const rows = labLevels().map((sp, k) => `<button class="labrow${G.labDone && G.labDone[k + 1] ? ' done' : ''}" data-act="lab" data-k="${k}"><b>Lab ${k + 1}</b><span>${htmlEsc(labTitle(k))}</span>${G.labDone && G.labDone[k + 1] ? '<i>\u2713</i>' : ''}</button>`).join('');
  return `<div class="card-o labmenu"><div class="logo">${GAME.logo.map(c => '<span>' + c + '</span>').join('')}</div>
      <p class="labsub">Gameplay lab \u00b7 test levels, not the main line</p><div class="lablist">${rows}</div>
      <button class="btn ghost" data-act="help">How to play</button></div>`;
}
function labPlay(k){
  if (!labLevels()[k]) return;
  const L = buildLab(k);
  log('event', 'lab.play', 'lab=' + (k + 1) + ' ' + labTitle(k));
  startLevel(LAB_LI + k, false, true, L);
}
function goto(screen, payload){
  const prev = G.screen;
  if ((screen === 'shop' || screen === 'album') && !META_SCREENS[prev]) G.metaBack = prev;   // CLOSE магазина и альбома — туда, откуда пришли
  if (screen === 'shop' && prev !== 'shop' && prev !== 'ad') G.shopFor = payload || null;
  if (screen === 'help' && prev !== 'help') G.helpFrom = prev;
  G.screen = screen; log('screen', screen + (screen === 'shop' && G.shopFor ? ' for=' + G.shopFor : ''));
  if (screen !== 'game') toastHide('screen');          // тост не висит поверх окон (проигрыш, пауза, реклама)
  const ov = $('overlay'), card = $('card');
  ov.classList.toggle('sheet', screen === 'lose' || screen === 'win');   // проигрыш и победа — нижний лист: поле видно выше, кнопка под пальцем
  ov.classList.toggle('win', screen === 'win');         // победа — светлое затемнение: силуэт фигуры виден под карточкой (U9)
  if (screen === 'game'){
    ov.classList.remove('show'); histGuard();
    if ($('toast').classList.contains('over')){ toastHide('screen'); $('toast').classList.remove('over'); }   // тост поверх окна не остаётся в игре (ревью 23)
    if (G.tutor && G.s && !G.tutorWait) tutorToast(); guideToast();   // тост обучения висит до действия — вернуть после паузы
    const q = G.deferGame || []; G.deferGame = []; q.forEach(d => { if (G.s && G.s.L === d.L) d.fn(); });   // шаги, отложенные, пока был открыт другой экран (whenGame)
    return;
  }   // тост обучения висит до действия — вернуть после паузы
  ov.classList.add('show');
  const lv = G.save.level + 1;
  if (screen === 'menu' && labOn()) card.innerHTML = labMenu();   // сборка лаборатории: вместо PLAY — список пробных уровней
  else if (screen === 'menu') card.innerHTML = `<div class="card-o"><div class="logo">${GAME.logo.map(c => '<span>' + c + '</span>').join('')}</div>
      <div class="logo"><span class="c">C</span><span class="c">U</span><span class="c">B</span><span class="c">E</span></div>
      <p style="margin-top:14px">${GAME.tagline}</p>
      <button class="btn" data-act="play">PLAY · LEVEL ${lv}</button>
      ${dailyButton()}
      <button class="btn ghost" data-act="help">How to play</button>
      <button class="btn ghost" data-act="album">Sticker album · ${albumCount()}</button></div>`;   // альбом фигур (задача 20)
  if (screen === 'help'){
    // справка по освоенному (T3.11): базовые строки, освоенные механики и признаки, открытые бустеры — helpRows (ЛОГИКА UI)
    const rows = helpRows(G.save, G.s ? G.s.li : G.save.level, !!(GAME.traitsCard && GAME.traitsCard.help));
    card.innerHTML = `<div class="card-o"><h2>How to play</h2><ul class="howto">${rows.map(k => HELP_ROWS[k]()).join('')}</ul>
      <button class="btn" data-act="${G.s && G.helpFrom !== 'menu' ? 'resume' : 'menu'}">GOT IT</button></div>`;
  }
  if (screen === 'win'){
    // заголовок — фигура (U9): «{Shape} complete!», рядом мини-силуэт (silhouetteSVG: анфас в кадре «стоя», как фигура стояла на
    // экране), номер уровня — подзаголовком. Под каждой категорией — UI_CFG.WIN_SAMPLES её элементов (T3.5): картинки (Picto) или
    // слова (Word). Карточка — отскоком (CSS winpop), чипы по одному со звоном, NEXT LEVEL позже и «дышит» (tickWinCard).
    const L = G.s && G.s.L, names = !L ? '' : L.catNames.map((n, k) => {
      const ic = traitIcon(catTile(L, k)), items = catSamples(L, k, UI_CFG.WIN_SAMPLES)
        .map(t => GAME.pics && t.emoji ? '<i class="e">' + t.emoji + '</i>' : '<i class="w">' + t.label.toUpperCase() + '</i>').join('');
      return '<div class="cd"><span>' + (ic ? traitIconHTML(ic) : '') + n.toUpperCase() + '</span><div class="cs' + (GAME.pics ? '' : ' w') + '">' + items + '</div></div>';
    }).join('');
    const nm = L && (L.boss ? 'Boss' : SHAPE_NAMES[L.spec.shape]), n = G.s ? G.s.li + 1 : lv;   // босс лаборатории — «Boss complete!»
    const title = G.daily ? 'Daily puzzle solved!' : nm ? htmlEsc(nm) + ' complete!' : 'Level ' + (G.built ? '' : n + ' ') + 'complete!';
    // наклейка (задача 20): с наградой мини-силуэт «вклеивается» в альбом — прилетает крупнее и с поворотом, ложится чуть
    // наискось (CSS .wsil.sticker); новая фигура — ярлык «New sticker!». Режим без сохранения — просто силуэт.
    const R0 = G.reward, sil0 = L ? silhouetteSVG(silhouetteGrid(sceneTiles(L), sceneCrates(L), V.preM), UI_CFG.WIN_SIL_PX) : '';   // у босса — вторая фигура
    const sil = !R0 || !sil0 || R0.daily ? sil0 : '<div class="wstk">' + sil0.replace('class="wsil"', 'class="wsil sticker"') + (R0.isNew ? '<span class="wnew">New sticker!</span>' : '') + '</div>';
    // награда (задача 19) — одной строкой после чипов: «+N» монет (взлетят в шапку) и звезда Perfect; без неё — пустая звезда
    // с подсказкой, как её получить. Режим без сохранения — без строки.
    // уровень дня (задача 22): первая победа дня — «+20» и серия с огоньком; повтор того же дня — без награды
    const R = G.reward, rew = !R ? '' : R.daily ? `<div class="wrew">${R.first ? `<span class="wc"><i class="cn"></i>+${R.coins}</span><span class="wfl">${FLAME_HOT}${R.streak}-day streak</span>`
      : '<span class="wdn">Already solved today \u00B7 no reward</span>'}</div>` : `<div class="wrew"><span class="wc"><i class="cn"></i>+${R.coins}</span>${R.perfect
      ? `<span class="wst on">${STAR_SVG}Perfect!</span>` : `<span class="wst">${STAR_SVG}Win with no help for a star</span>`}</div>`;
    const sub = G.daily ? dateLabel(G.daily) : G.lab ? 'Lab ' + G.lab + ' \u00b7 ' + htmlEsc(labTitle(G.lab - 1)) : nm && !G.built ? 'Level ' + n : '';
    card.innerHTML = `<div class="card-o win"><div class="whead">${sil}<div class="wtx"><h2>${title}</h2>${sub ? '<p class="wsub">' + sub + '</p>' : ''}</div></div>
      <p class="wcats">Categories found</p><div class="cats-done">${names}</div>${rew}
      ${G.daily ? '<button class="btn next" data-act="daily-done">DONE</button>' : G.lab ? '<button class="btn next" data-act="lab-list">BACK TO LAB</button>' : '<button class="btn next" data-act="next">NEXT LEVEL</button>'}</div>`;
    const K = L ? L.catNames.length : 0;
    G.winCard = { t0: now(), plan: winCardPlan(K), rp: winRewardPlan(K), shown: 0, next: false, rew: !R, coins: !R };
    if (!G.daily && !G.lab && !G.built){ try { const nl = G.free ? nextPlayable(G.s.li + 1) : G.save.level; texPrep(buildLevel(nl), 'next'); } catch (e) {} }   // наклейки следующего — пока карточка
    const cb = $('clearbar'); if (cb) cb.remove();   // плашка финала своё отыграла — заголовок теперь в карточке
    // карточка — нижним листом, как проигрыш: NEXT LEVEL под большим пальцем, шапка видна; камера финала поднимает силуэт в
    // поле между лотком и верхом карточки (размер без отскока — по #card)
    if (G.winFx){
      const g = $('game').getBoundingClientRect(), fr = $('frame').getBoundingClientRect(), gap = UI_CFG.TOAST_GAP_PX;
      winCam(fieldTop(g, fr) + fr.top - g.top, g.bottom - card.getBoundingClientRect().top + gap, UI_CFG.WIN_CARD_CAM_CAP);
    }
    log('event', 'win.card', (nm || '') + ' cats=' + (L ? L.catNames.length : 0) + (R ? ' coins=+' + R.coins + ' perfect=' + R.perfect : ''));
    if (R && sil0 && !R.daily) log('fx.start', 'sticker', L.spec.shape + (R.isNew ? ' new' : ' x' + R.count));
    // победа 20-го (ревью 23): Daily открылся — сказать один раз (save.dailyNews), тостом над листом победы
    if (G.dailyNews){ G.dailyNews = false; overToast('Daily puzzle unlocked! Find it in the menu', true); Sfx.play('coin'); log('event', 'daily.unlocked', 'level=' + (G.s.li + 1)); }
  }
  if (screen === 'lose') card.innerHTML = loseCard();
  if (screen === 'settings') card.innerHTML = `<div class="card-o"><h2>Settings</h2>
      <div class="tgl2"><button class="btn alt" data-act="music">MUSIC: ${G.save.musicOff ? 'OFF' : 'ON'}</button><button class="btn alt" data-act="mute">SOUNDS: ${G.save.muted ? 'OFF' : 'ON'}</button></div>
      <button class="btn alt" data-act="levels">LEVELS</button>
      <button class="btn ghost" data-act="restart">RESTART</button>
      <button class="btn ghost" data-act="help">HOW TO PLAY</button>
      <button class="btn ghost" data-act="quit">QUIT LEVEL</button>
      <button class="btn" data-act="resume">CLOSE</button>${devSettingsInfo()}</div>`;
  if (screen === 'levels'){
    // карта глав (задача 21): главы по 20 уровней (chapterMap), вертикальная дорожка-змейка узлов. Пройденный — золотой с ✓ и
    // звездой Perfect, текущий (последний открытый) — нефритовый с кольцом, закрытый — замок (Unlock all открывает).
    // Уровни-знакомства (spec.intro: v2 — 40/80/120, Word v3 — 7/12/21) — «ворота»: значок механики и подпись «New: Ice». За концом линейки (хвост) — 10 глав,
    // текущий на последнем узле, ниже — «Endless · Level N». Прокрутка — к текущему; «Unlock all (test)» — ссылкой внизу.
    const M = chapterMap({ maxLevel: G.save.maxLevel, unlockAll: unlockOn(), stars: G.save.stars, levels: LEVELS }), U = UI_CFG;
    const MECH_NAMES = { ice: 'Ice', mystery: 'Mystery', chain: 'Chain' };
    const chs = M.chapters.map(ch => {
      const H = ch.nodes[ch.nodes.length - 1].y + U.MAP_PAD_PX, pts = ch.nodes.map(n => n.x + ',' + n.y).join(' ');
      const dn = ch.nodes.filter(n => n.done || n.cur), gold = dn.length > 1 ? dn.map(n => n.x + ',' + n.y).join(' ') : '';
      const nodes = ch.nodes.map(n => {
        const cls = 'nd' + (n.done ? ' done' : '') + (n.cur ? ' cur' : '') + (n.locked ? ' locked' : '') + (n.gate ? ' gate' : '');
        const inner = n.locked ? LOCK_SVG + '<small>' + n.n + '</small>' : '<b>' + n.n + '</b>' + (n.done ? '<i class="ck">✓</i>' : '');
        const cap = n.gate ? `<span class="gcap ${n.x >= 50 ? 'l' : 'r'}" style="left:${n.x}%;top:${n.y}px"><i class="mk ${n.gate}"></i>New: ${MECH_NAMES[n.gate] || n.gate}</span>` : '';
        return `<button class="${cls}" data-act="${n.locked ? 'lv-locked' : 'lv'}" data-lv="${n.li}" style="left:${n.x}%;top:${n.y}px" aria-label="Level ${n.n}${n.locked ? ', locked' : ''}" ${n.locked ? 'aria-disabled="true"' : ''}>${inner}${n.gate ? `<i class="mk ${n.gate}"></i>` : ''}${n.star ? '<i class="st">' + STAR_SVG + '</i>' : ''}</button>${cap}`;
      }).join('');
      return `<section class="chap${ch.open ? '' : ' shut'}"><h3>${ch.open ? '' : LOCK_SVG}Chapter ${ch.k} · Levels ${ch.from + 1}–${ch.to + 1}<span class="cst">${STAR_SVG}${ch.stars}/${ch.nodes.length}</span></h3>
        <div class="cpath" style="height:${H}px"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline class="road" points="${pts}"/>${gold ? `<polyline class="road on" points="${gold}"/>` : ''}</svg>${nodes}</div></section>`;
    }).join('');
    const endless = M.endless >= 0 ? `<button class="btn alt endless" data-act="lv" data-lv="${M.endless}">Endless · Level ${M.endless + 1}</button>` : '';
    card.innerHTML = `<div class="card-o levels"><h2>Levels</h2><p class="lvstars">${STAR_SVG}<b>${M.stars}</b> Perfect</p><div class="lvmap">${chs}${endless}</div>
      <button class="btn" data-act="resume">CLOSE</button>${devMapLink()}</div>`;
    // прокрутка — по offsetTop (карточка ещё в анимации pop со scale, getBoundingClientRect врёт на 6 %); в хвосте — к «Endless»
    // (последний узел — прямо над ним)
    const map = card.querySelector('.lvmap'), cur = map.querySelector('.nd.cur'), end = map.querySelector('.endless');
    const y = end ? end.offsetTop + end.offsetHeight / 2 : cur ? cur.parentNode.offsetTop + parseFloat(cur.style.top) : 0;
    map.scrollTop = mapScroll(y, map.clientHeight, map.scrollHeight);
    log('event', 'map.open', 'cur=' + (M.cur + 1) + ' stars=' + M.stars + (M.endless >= 0 ? ' endless=' + (M.endless + 1) : '') + (unlockOn() ? ' unlockAll' : ''));
  }
  if (screen === 'newmech'){
    const mk = payload || (G.s && G.s.L.spec.intro) || 'ice', M = MECHS[mk] || MECHS.ice;
    card.innerHTML = `<div class="card-o"><span class="tag ${M.tag || ''}">NEW</span><h2>${M.title}</h2>${M.pic}<p>${M.text}</p>
      <button class="btn" data-act="mech-ok" data-mech="${mk}">GOT IT</button></div>`;
  }
  if (screen === 'album'){
    // альбом фигур (задача 20): наклейки фигур линейки (65) в порядке первой встречи (albumOrder); собранная — цветной силуэт (тот же поворот стоя, что
    // на экране и на листе победы), имя и «×N» прохождений; несобранная — контур и «?». Последняя новая — подсвечена.
    const A = G.save.album || {}, keys = albumOrder(LEVELS, SHAPES), got = keys.filter(k => A[k]).length;
    const cells = keys.map(k => { const n = A[k] || 0;
      return `<div class="acell${n ? ' got' : ''}${n && k === G.albumNew ? ' new' : ''}"><div class="apic">${albumSVG(shapeSilhouette(k), UI_CFG.ALBUM_SIL_PX, n > 0)}</div><span class="an">${n ? htmlEsc(SHAPE_NAMES[k] || k) : '?'}</span>${n ? '<b class="ac">\u00D7' + n + '</b>' : ''}</div>`; }).join('');
    card.innerHTML = `<div class="card-o album"><h2>Sticker album</h2><p class="asub"><b>${got}</b> / ${keys.length} shapes</p>
      <div class="alb" style="--acols:${UI_CFG.ALBUM_COLS}">${cells}</div><button class="btn" data-act="meta-close">CLOSE</button></div>`;
    const nw = card.querySelector('.acell.new'), al = card.querySelector('.alb');
    if (nw) al.scrollTop = nw.offsetTop - al.offsetTop - al.clientHeight / 2;
    log('event', 'album.open', got + '/' + keys.length + (G.albumNew ? ' new=' + G.albumNew : ''));
    G.albumNew = null;
  }
  if (screen === 'daily'){
    // ежедневный пазл (задача 22): дата, силуэт фигуры дня, серия с огоньком, награда; PLAY — уровень дня (dailyPlay). Решён
    // сегодня — «Solved today», PLAY AGAIN без награды; начатый и не законченный — CONTINUE.
    const ds = todayKey(), sp = dailySpec(ds, LEVELS, G.save.maxLevel), st = dailyStreak(G.save, ds), going = dailyGoing(ds), open = dailyUnlocked(G.save.maxLevel);
    const note = st.claimedToday ? 'Solved today \u2713 \u00B7 New puzzle tomorrow' : st.streak ? 'Win today to make it ' + (st.streak + 1) : 'Win to start a streak';
    card.innerHTML = `<div class="card-o daily"><span class="tag daily">DAILY</span><h2>Daily puzzle</h2><p class="dday">${dateLabel(ds)}</p>
      <div class="dpic">${albumSVG(shapeSilhouette(sp.shape), UI_CFG.DAILY_SIL_PX, true)}<b>${htmlEsc(SHAPE_NAMES[sp.shape] || sp.shape)}</b></div>
      <div class="dstreak${st.streak ? '' : ' off'}">${FLAME_HOT}<b>${st.streak}</b><span>day streak</span></div>
      <p class="dnote">${open ? note : 'Unlocks after level ' + UI_CFG.DAILY_UNLOCK}</p>${st.claimedToday || !open ? '' : `<p class="drew">Reward <span class="wc"><i class="cn"></i>+${UI_CFG.DAILY_COINS}</span></p>`}
      ${open ? `<button class="btn alt" data-act="daily-play">${going ? 'CONTINUE' : st.claimedToday ? 'PLAY AGAIN' : 'PLAY'}</button>` : ''}
      <button class="btn ghost" data-act="menu">CLOSE</button></div>`;
    log('event', 'daily.open', ds + ' shape=' + sp.shape + ' streak=' + st.streak + (st.claimedToday ? ' claimed' : '') + (going ? ' going' : '') + (open ? '' : ' locked'));
  }
  if (screen === 'shop'){
    // магазин бустеров (задача 19): пачка за монеты (SHOP_PRICE, SHOP_PACK) и, как раньше, «▶ watch ad +2»; закрытый бустер —
    // замок с уровнем открытия. Открыт пустым бустером — его строка подсвечена.
    const st = boostStates(), coins = G.save.coins || 0;
    const rows = ['hint', 'magnet'].map(k => {
      const lock = st[k] === 'locked', price = UI_CFG.SHOP_PRICE[k], lv = UI_CFG[BOOST_FROM[k]] + 1;
      return `<div class="shrow${k === G.shopFor ? ' want' : ''}" data-k="${k}"><span class="mini bst">${boostSVG(k)}</span>
        <div class="shtx"><b>${BOOST_NAMES[k]} ×${UI_CFG.SHOP_PACK}</b><small>${lock ? 'Unlocks at level ' + lv : 'You have <span class="shhave">' + G.save[k] + '</span>'}</small></div>
        ${lock ? `<span class="shlock">${LOCK_SVG}Lv ${lv}</span>` : `<button class="shbuy${coins >= price ? '' : ' poor'}" data-act="buy" data-k="${k}"><i class="cn"></i>${price}</button>`}</div>
        ${lock ? '' : `<button class="link" data-act="shop-ad" data-k="${k}">\u25B6 watch ad +${CFG.BOOSTER_AD_GIVES} ${BOOST_NAMES[k]}</button>`}`;
    }).join('');
    card.innerHTML = `<div class="card-o shop"><h2>Shop</h2><p class="shbal"><i class="cn"></i><b>${coins}</b></p>${rows}
      <button class="btn" data-act="meta-close">CLOSE</button></div>`;
    log('event', 'shop.open', 'coins=' + coins + ' hint=' + G.save.hint + ' magnet=' + G.save.magnet);
  }
  if (screen === 'ad') card.innerHTML = `<div class="adbox"><div class="big">▶</div>AD · prototype stub<br><span style="opacity:.6;font-weight:700">${payload || ''}</span></div>`;
}
$('card').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act; Sfx.init(); Sfx.play('button'); log('input', 'button', act);
  if (act === 'play'){ const own = G.s && !G.daily && G.s.li === G.save.level; if (own && !isWin(G.s) && !G.s.lost && !G.s.moves && !G.demo) enterGame(); else if (own && !isWin(G.s) && !G.s.lost) goto('game'); else startLevel(G.save.level); }   // за меню мог остаться уровень дня — не он
  else if (act === 'retry'){ const li = G.s ? G.s.li : G.save.level, demo = G.demo, built = G.built; interThen('retry', () => startLevel(li, false, demo, built)); }   // после проигрыша
  else if (act === 'restart'){ log('event', 'level.restart', 'level=' + (G.s ? G.s.li + 1 : 0) + ' moves=' + (G.s ? G.s.moves : 0)); startLevel(G.s ? G.s.li : G.save.level, false, G.demo, G.built); }   // с паузы, отдельно от рестарта после проигрыша
  else if (act === 'quit' && G.lab){ log('event', 'lab.quit', 'lab=' + G.lab + ' moves=' + (G.s ? G.s.moves : 0)); goto('menu'); }   // лаборатория: выход — в список
  else if (act === 'quit'){ quitMark('quit'); startLevel(G.save.level, true); goto('menu'); }   // выход из уровня: партия сброшена, PLAY начнёт уровень заново
  else if (act === 'lab') labPlay(+b.dataset.k);
  else if (act === 'lab-list'){ if (G.s && isWin(G.s)) (G.labDone = G.labDone || {})[G.lab] = 1; goto('menu'); }
  else if (act === 'mech-ok'){ const mk = MECHS[b.dataset.mech] ? b.dataset.mech : 'ice'; if (!G.demo){ G.save.seen[INTRO_SEEN[mk]] = 1; save(); } log('event', 'intro.seen', mk); G.introNow = mk; gameIn(); }
  else if (act === 'next'){ const li = G.free ? nextPlayable(G.s.li + 1) : G.save.level; interThen('next', () => startLevel(li)); }   // открытый через Unlock all — следующий по номеру
  else if (act === 'help') goto('help');
  else if (act === 'resume'){ if (G.s) goto('game'); else goto('menu'); }
  else if (act === 'menu') goto('menu');
  else if (act === 'mute'){ G.save.muted = !G.save.muted; save(); log('event', 'sounds', G.save.muted ? 'off' : 'on'); goto('settings'); }
  else if (act === 'music'){ G.save.musicOff = !G.save.musicOff; save(); log('event', 'music.toggle', G.save.musicOff ? 'off' : 'on'); goto('settings'); }   // версия 13: музыка отдельно от звуков
  else if (act === 'levels') goto('levels');
  else if (act === 'unlock' && cheatsOn()){ G.save.unlockAll = !G.save.unlockAll; save(); log('event', 'unlockAll', G.save.unlockAll ? 'on' : 'off'); goto('levels'); }   // ссылка внизу карты глав (задача 21)
  else if (act === 'lv'){ quitMark('levels'); startLevel(+b.dataset.lv); }   // уход на другой уровень с карты — тоже выход (бот 24.10)
  else if (act === 'rev-buf' || act === 'rev-slot') revive(act === 'rev-buf' ? 'tray' : 'slot', b.dataset.free === '1');
  else if (act === 'buy') shopBuyTap(b.dataset.k, b);
  else if (act === 'album') goto('album');
  else if (act === 'daily') goto('daily');
  else if (act === 'daily-play'){ quitMark('daily'); dailyPlay(); }
  else if (act === 'daily-done'){ startLevel(G.save.level, true); goto('menu'); }   // решённый уровень дня не остаётся за меню (справка, «resume» вернули бы в него)
  else if (act === 'daily-locked'){ metaToast('Daily puzzle unlocks after level ' + UI_CFG.DAILY_UNLOCK, b); log('event', 'daily.locked', 'maxLevel=' + G.save.maxLevel); }
  else if (act === 'lv-locked'){ metaToast('Finish level ' + (G.save.maxLevel + 1) + ' first', b); log('event', 'map.locked', 'level=' + (+b.dataset.lv + 1)); }
  else if (act === 'shop-ad'){ const k = b.dataset.k; rewarded(rewardedPlace('shop', k), () => { adGift(k); if (G.screen === 'shop'){ if (shopReturn(G.shopFor, k, G.metaBack, !!G.s) === 'game'){ goto('game'); badgePop($('cnt-' + k)); return; } goto('shop', G.shopFor); const c = $('card').querySelector('.shrow[data-k="' + k + '"] .shhave'); if (c) badgePop(c); } }); }
  else if (act === 'meta-close'){ const to = G.metaBack; G.shopFor = null; if (to && to !== 'game' && !META_SCREENS[to]) goto(to); else if (G.s) goto('game'); else goto('menu'); }
});
// Выход из начатого уровня (замечание бота 24.10): QUIT LEVEL, другой уровень с карты LEVELS, ежедневный пазл — одно событие
// level.quit с причиной. Уровень без ходов, пройденный, проигранный и демо — не начатый, не отмечается (QUIT LEVEL — всегда).
function quitMark(reason){
  const s = G.s; if (!s || G.demo) return;
  if (reason !== 'quit' && (!s.moves || s.lost || isWin(s) || G.ending)) return;
  log('event', 'level.quit', 'level=' + (G.daily ? 'daily' : s.li + 1) + ' moves=' + s.moves + ' reason=' + reason);
}
// Шапка (задачи 19–20): счётчик монет — магазин, монета уровня — альбом; только посреди партии (не в финале и не после проигрыша).
function headerOpen(screen){ if (G.screen === 'game' && G.s && !G.ending && !G.winFx && !G.s.lost){ Sfx.init(); Sfx.play('button'); log('input', 'button', screen); goto(screen); } }
$('coins').addEventListener('click', () => headerOpen('shop'));
$('lvcoin').addEventListener('click', () => headerOpen('album'));   // монета уровня — альбом фигур (задача 20)
$('lvcoin').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); headerOpen('album'); } });
// Собрано наклеек: «12/65» (меню) — из фигур линейки (albumOrder).
function albumCount(){ const A = G.save.album || {}, keys = albumOrder(LEVELS, SHAPES); return keys.filter(k => A[k]).length + '/' + keys.length; }
// --- ежедневный пазл (задача 22) ---
// «Сегодня» — локальный день игрока; текущая дата (Date) — только здесь и только для ключа дня (уровень дня строится от строки даты).
function todayKey(){ return G.dayOverride || dayKey(new Date()); }
const FLAME_HOT = '<svg class="fl" viewBox="0 0 10 13" aria-hidden="true"><path d="M5 0C6 3 9 4.5 9 8a4 4 0 0 1-8 0c0-2 1-3 2-4 0 1.5.6 2.3 1.4 2.6C4 4.6 4.3 2.2 5 0z"/></svg>';
// Тост поверх окна (меню, карта): короткий, с отказом; el — что встряхнуть. Место — у низа карточки (metaToastSpot): под ней,
// а на высокой карте глав — над CLOSE (у верха поля он ложился на заголовок главы).
function metaToast(msg, el){
  Sfx.play('deny'); if (el) shakeEl(el);
  overToast(msg, false, UI_CFG.META_TOAST_MS);
}
// Тост поверх окна (класс over); above — над карточкой (лист победы), иначе по metaToastSpot у её низа. ms — срок (по умолчанию по длине).
function overToast(msg, above, ms){
  toast(msg, ms, { any: true }); const t = $('toast'); t.classList.add('over');
  const card = document.querySelector('#overlay .card-o'); if (!card) return;
  const btns = card.querySelectorAll('.btn'), last = btns[btns.length - 1];
  // над листом победы — по #card: лист ещё выезжает (transform у .card-o), а рамка #card уже на месте
  const box = above ? $('card').getBoundingClientRect() : card.getBoundingClientRect();
  const spot = metaToastSpot($('frame').getBoundingClientRect(), box, last ? last.getBoundingClientRect().top : null,
    t.getBoundingClientRect().height, UI_CFG.TOAST_GAP_PX, !!above);
  if (spot.top !== undefined){ t.style.top = spot.top + 'px'; t.style.bottom = 'auto'; }
  else { t.style.top = 'auto'; t.style.bottom = spot.bottom + 'px'; }
}
// Уровень дня ds начат и не закончен — его можно продолжить.
function dailyGoing(ds){ return G.daily === ds && G.s && !isWin(G.s) && !G.s.lost && G.s.moves > 0; }
// Кнопка меню: «Daily puzzle», огонёк серии с числом (серия 0 — бледный), решён сегодня — ✓.
function dailyButton(){
  if (!dailyUnlocked(G.save.maxLevel)) return `<button class="btn alt daily locked" data-act="daily-locked">${LOCK_SVG}<span>Daily puzzle</span><small>after level ${UI_CFG.DAILY_UNLOCK}</small></button>`;   // до 20-го уровня — замок
  const st = dailyStreak(G.save, todayKey());
  return `<button class="btn alt daily" data-act="daily"><span>Daily puzzle</span>${st.claimedToday ? '<i class="dok">\u2713</i>' : ''}<span class="dfl${st.streak ? '' : ' off'}">${FLAME_HOT}${st.streak}</span></button>`;
}
// PLAY на экране дня: начатый уровень дня — продолжить; иначе собрать (dailyLevel по дате; кэш на день) и начать. Уровень дня —
// готовый уровень (built): без карточек «New», обучения и знакомства с бустерами; прогресс линейки не пишется (G.daily).
// Механики, которых игрок по линейке ещё не встречал, сняты (dailyLevel со ступенью G.save.maxLevel). До DAILY_UNLOCK — тост.
// force — хук daily() (QA): без проверки замка.
function dailyPlay(force){
  const ds = todayKey();
  if (!force && !dailyUnlocked(G.save.maxLevel)){ metaToast('Daily puzzle unlocks after level ' + UI_CFG.DAILY_UNLOCK); return; }
  if (dailyGoing(ds)){ goto('game'); return; }
  const key = ds + ':' + dailyMechs(G.save.maxLevel, LEVELS).join(',');
  let L = G.dailyL[key];
  if (!L){
    try { L = dailyLevel(ds, LEVELS, G.save.maxLevel); } catch (e) { log('event', 'daily.error', ds + ' ' + (e && e.message)); metaToast('Daily puzzle is not ready, try later'); return; }
    G.dailyL = { [key]: L };
  }
  log('event', 'daily.start', ds + ' shape=' + L.spec.shape + ' n=' + L.n + (dailyStreak(G.save, ds).claimedToday ? ' replay' : ' first'));
  startLevel(L.li, false, false, L);
}

// Окно проигрыша (U8, T3.7): нижний лист — мини-фишка виновника и «No room for MINUTE», «So close! 14 of 18 cleared» с
// полоской из шапки («So close!» — от половины снятых; глубокий уровень v3 — «So close! 12 of 64 left»: сколько осталось); одна главная кнопка — первый ревайв в жизни бесплатный (зелёная
// «помощь»), дальше — реклама; слот категории — мелкой ссылкой; рестарт — текстовой. На первом проигрыше — совет, как не
// попасть в лоток. #lose без проигрыша — только «RESTART LEVEL».
function loseCard(){
  const s = G.s;
  if (!s || !s.lost){ log('event', 'lose.offer', 'kind=none notLost'); return '<div class="card-o lose"><button class="btn" data-act="retry">RESTART LEVEL</button></div>'; }   // #lose без проигрыша — только рестарт
  const off = reviveOffer(G.save, s), info = loseInfo(s), tile = info.tile >= 0 ? dispTile(s.L, s.L.tiles[info.tile]) : null;
  if (tile) info.label = tile.label.toUpperCase();   // скрытая тема — «???»
  const b0 = bufEl(0), w = b0 ? Math.round(b0.getBoundingClientRect().width) : UI_CFG.TRAY_W0;
  const chip = !tile ? '' : info.hidden ? '<span class="lchip myst">?</span>'
    : '<span class="lchip ' + (tile.kind === 'cat' ? 'cat' : 'word') + '" style="width:' + w + 'px">' + itemHTML(tile, false) + '</span>';
  const title = !tile ? 'Out of space' : info.hidden ? 'No room for this cube' : 'No room for ' + info.label;
  const tip = !G.save.seen.loseTip;
  if (tip && !G.demo){ G.save.seen.loseTip = 1; save(); }
  const WHAT = { tray: '+1 TRAY SPACE', slot: 'OPEN A CATEGORY SLOT' }, ACT = { tray: 'rev-buf', slot: 'rev-slot' };
  const main = off.kind
    ? `<button class="btn ${off.free ? 'help' : 'ad'}" data-act="${ACT[off.kind]}" data-free="${off.free ? 1 : 0}">${off.free ? 'FREE REVIVE: ' : '▶ '}${WHAT[off.kind]}</button>`
    : '<button class="btn" data-act="retry">RESTART LEVEL</button>';
  if (off.kind) log('event', 'revive.offer', 'slot=' + (off.kind === 'tray' ? 'tray' : 'category') + ' free=' + off.free + ' placement=' + (off.free ? 'none' : rewardedPlace('revive', off.kind))
    + (off.alt ? ' alt=category altPlacement=' + rewardedPlace('revive', off.alt) : ''));   // что предложили (версия 13.2): ссылка-альтернатива — всегда за рекламу
  log('event', 'lose.offer', 'kind=' + off.kind + ' free=' + off.free + ' alt=' + off.alt + (tip ? ' tip' : '') + (tile ? ' tile=' + tile.id : ''));
  return `<div class="card-o lose"><div class="lhead">${chip}<h2>${title}</h2></div>
    <p class="lclose">${info.close ? 'So close! ' : ''}${info.close && info.deep ? `<b>${info.left} of ${info.total}</b> left` : `<b>${info.cleared} of ${info.total}</b> cleared`}</p><div class="lprog"><i style="width:${(100 * info.cleared / info.total).toFixed(1)}%"></i></div>
    ${tip ? `<p class="ltip">Tip: open a category before tapping its ${GAME.nouns}</p>` : ''}
    ${main}
    ${off.alt ? `<button class="link" data-act="${ACT[off.alt]}">or ▶ open a category slot</button>` : ''}
    ${off.kind ? '<button class="link muted" data-act="retry">Restart level</button>' : ''}
    ${G.lab ? '<button class="link muted" data-act="lab-list">Back to lab list</button>' : ''}</div>`;
}
// Ревайв (решение 2): бесплатный — сразу, иначе через рекламу. Потом обучающая пауза reviveShow.
function revive(kind, free){
  if (!G.s || !G.s.lost) return;
  const s0 = G.s;
  const go = () => {
    if (G.s !== s0 || !G.s.lost) return;                                   // за время рекламы уровень сменился
    const st = [], cap = G.s.bufCap, i = G.s.slotOpen.indexOf(false);
    G.s = kind === 'tray' ? unlockBuffer(G.s, st) : unlockSlot(G.s, i, st);
    G.loseShown = false; G.loseBeat = null; G.lastInput = now();      // пауза ревайва — не простой: подмигивание не перебивает руку
    if (free && !G.demo){ G.save.freeReviveUsed = true; save(); }
    G.lvUse.revived++;
    if (G.screen !== 'game') goto('game');
    log('event', 'revive', 'kind=' + kind + ' free=' + free);
    pushSteps(st);
    reviveShow(kind, kind === 'tray' ? cap : i);
  };
  if (free) go(); else rewarded(rewardedPlace('revive', kind), go);
}
// Обучающий ревайв: UI_CFG.REVIVE_SHOW_MS новое гнездо лотка (или слот категории) выезжает с золотым свечением и подписью
// «+1 space» / «+1 category slot»; потом подсветка цели reviveHintTarget с кольцом и рукой (без траты Hint) и, на первом
// ревайве в жизни, тост «Now open FRUITS to free the tray». Игрок успел сходить сам — подсветки нет.
function reviveShow(kind, idx){
  const t0 = now(), s0 = G.s, show = UI_CFG.REVIVE_SHOW_MS / G.timeScale;
  G.reviveShow = t0 + show; V.hint = null;
  G.gift = { kind, idx, t0, until: t0 + show + 600 / G.timeScale };
  const el = kind === 'tray' ? bufEl(idx) : slotEl(idx);
  if (el){
    const r = relRect(el), tag = document.createElement('div');
    tag.className = 'gift-tag'; tag.textContent = kind === 'tray' ? '+1 space' : '+1 category slot';
    tag.style.left = r.x + 'px'; tag.style.top = (r.y - r.h / 2) + 'px';
    $('chips').appendChild(tag); setTimeout(() => tag.remove(), G.gift.until - t0);
  }
  const gift = G.gift; setTimeout(() => { if (G.gift === gift) giftClear(); }, G.gift.until - t0 + 20);   // свечение снять и без перерисовки панелей
  giftMark();
  log('fx.start', 'reviveShow', kind + ' idx=' + idx);
  setTimeout(() => {
    G.reviveShow = 0; log('fx.end', 'reviveShow');
    if (G.s !== s0 || G.screen !== 'game' || G.s.lost || G.ending) return;
    const m = reviveHintTarget(G.s); if (m < 0) return;
    spinCheck(m, true); setHint(m, 'revive', UI_CFG.REVIVE_HINT_MS); focusTile(m); G.lastInput = now();
    Pointer.show(m, 'tap', { ms: UI_CFG.REVIVE_HINT_MS, why: 'revive' });       // рука «нажатие» над целью (T3.2); свайп — в своём месте, сначала он
    log('event', 'revive.hint', 'tile=' + m);
    if (!G.save.seen.reviveTip){
      toast(reviveTipText(G.s, m), undefined, { top: true });
      if (!G.demo){ G.save.seen.reviveTip = 1; save(); }
    }
  }, show);
}
// Золотое свечение на гнезде/слоте ревайва: панели перерисовываются снимками — класс ставится заново, задержка анимации
// отрицательная (сколько уже прошло), чтобы свечение не начиналось сначала.
function giftMark(){
  const g = G.gift; if (!g) return;
  if (now() > g.until){ giftClear(); return; }
  const el = g.kind === 'tray' ? bufEl(g.idx) : slotEl(g.idx); if (!el) return;
  el.classList.add('gift'); el.style.setProperty('--gd', -Math.round((now() - g.t0) * G.timeScale) + 'ms');
}

// Свечение ревайва кончилось: класс gift снимается (под prefers-reduced-motion он держал статичное свечение навсегда).
function giftClear(){
  G.gift = null;
  document.querySelectorAll('.slot.gift').forEach(el => { el.classList.remove('gift'); el.style.removeProperty('--gd'); });
}
// Реклама. Обёртка Proto-vibe заменяет тела showRewarded и showInterstitial настоящим SayKit; здесь — заглушка.
// showRewarded(onReward, placement): за награду, onReward — только если досмотрели; placement — имя места SayKit из UI_CFG.AD_PLACES
// (ad_rewarded_revive_tray, ad_rewarded_revive_category, ad_rewarded_hint, …; версия 13.2), то же имя — в глобальной adPlace (для обёрток,
// которые читают её). Все показы идут через rewarded(place, onReward): журнал ad.rewarded placement=…
// showInterstitial(onDone): межуровневая (вызывает interThen на NEXT LEVEL и RESTART LEVEL); onDone — когда закрылась.
let adPlace = '';
function showRewarded(onReward, placement){ adStub(placement || adPlace || 'rewarded', onReward); }
function rewarded(place, onReward){
  if (!place){ log('event', 'frame.error', 'ad.rewarded unknown placement'); place = 'ad_rewarded_unknown'; }
  adPlace = place; log('event', 'ad.rewarded', 'placement=' + place);
  showRewarded(onReward, place);
}
function showInterstitial(onDone){ adStub('interstitial', onDone); }
// Межуровневую вызывает игра (Андрей 29.10): NEXT LEVEL и RESTART LEVEL после проигрыша — с уровня UI_CFG.INTER_FROM (interDue),
// дальше go() по onDone. Демо, уровень дня и фигура из showShape — без рекламы.
function interThen(kind, go){
  const n = G.s ? G.s.li + 1 : 0;
  if (!interDue(n, kind, G.demo || !!G.built)) return go();
  log('event', 'ad.inter', kind + ' level=' + n); showInterstitial(go);
}
// Заглушка рекламы: экран «AD» на AD_MS, потом колбэк.
function adStub(what, then){
  if (G.busyAd) return; G.busyAd = true;
  const back = G.screen; goto('ad', what); log('event', 'ad.show', what);
  if (G.lvUse && (back === 'game' || back === 'lose')) G.lvUse.ads++;   // реклама посреди партии — помощь (без Perfect); из магазина — нет
  setTimeout(() => { G.busyAd = false; log('event', 'ad.reward', what); if (G.screen === 'ad') goto(back === 'lose' ? 'game' : back); then(); }, CFG.AD_MS);
}

// --- тосты (U7, T3.6): один на экране; срок по умолчанию — toastDuration(msg) (по числу слов), Infinity — до снятия кодом.
// opt.key — разовая подсказка из TIPS (снятие сообщается очереди), opt.top — у верха поля (слоты и лоток), иначе у низа;
// opt.tag — 'tutor' у тоста обучения (висит до действия, снимается в tapTile).
const TIPS = TipQueue(G.save.seen, (k) => { if (!G.demo){ G.save.seen[k] = 1; save(); } log('event', 'tip.seen', k); });
const TIP_TOP = { bufCat: 1, bufWord: 1, bufMiss: 1, danger: 1, blind: 1 };   // подсказки про слоты и лоток — у верха поля, ближе к панелям
let toastCur = null;                                     // { msg, until, key, tag }
function toast(msg, ms, opt){
  opt = opt || {};
  if (G.screen !== 'game' && !opt.any){ log('event', 'toast.skip', G.screen + ': ' + msg); return; }   // поверх окон тостов нет (opt.any — сбой WebGL до меню)
  if (toastCur && toastCur.tag === 'alarm' && opt.tag !== 'alarm' && !opt.any && !opt.over){ log('event', 'toast.skip', 'alarm: ' + msg); return; }   // тост тревоги лотка старше (версия 13)
  if (toastCur) toastHide('replaced');
  const el = $('toast'), fr = $('frame').getBoundingClientRect(), g = $('game').getBoundingClientRect(), gap = UI_CFG.TOAST_GAP_PX;
  el.textContent = msg;
  const top = toastSide(!!opt.top, el.getBoundingClientRect().height + gap + (opt.lift || 0));
  const tc = $('bufp').querySelector('.tcount'), under = tc ? tc.getBoundingClientRect().bottom + 4 : 0;   // верхний тост — ниже счётчика лотка
  if (top){ el.style.top = (Math.max(g.top + gap, under) - fr.top) + 'px'; el.style.bottom = 'auto'; }
  else { el.style.top = 'auto'; el.style.bottom = (fr.bottom - g.bottom + gap + (opt.lift || 0)) + 'px'; }   // lift — выше руки над бустером
  el.classList.remove('hide', 'over');
  toastCur = { msg, t0: now(), until: now() + (ms === undefined ? toastDuration(msg) : ms), key: opt.key || null, tag: opt.tag || null, tip: opt.tip || null };
  log('fx.start', 'toast', (opt.key ? opt.key + ': ' : '') + msg);
}
// Сторона тоста: желаемая, если там между краем поля и фигурой хватает места need; иначе другая, если там хватает;
// иначе та, где места больше (фигура на поле занимает почти всё — FIT). Фигура — экранные кубики с полуразмером.
function toastSide(top, need){
  if (!V.ok || !G.s) return top;
  const gr = $('game').getBoundingClientRect(), fr = $('frame').getBoundingClientRect();
  let y0 = Infinity, y1 = -Infinity;
  V.meshes.forEach((m, id) => { if (!m || !m.g.visible || m.gone || !cellOn(G.s, id)) return; const p = tileScreen(id); y0 = Math.min(y0, p.y - p.s * 0.6); y1 = Math.max(y1, p.y + p.s * 0.6); });
  if (y0 === Infinity) return top;
  const room = { top: y0 - (gr.top - fr.top), bottom: (gr.bottom - fr.top) - y1 };
  const want = top ? room.top : room.bottom, other = top ? room.bottom : room.top;
  if (want >= need) return top;
  if (other >= need) return !top;
  return want >= other ? top : !top;
}
function toastHide(why){
  if (!toastCur) return;
  const c = toastCur; toastCur = null; $('toast').classList.add('hide');
  if (c.key) TIPS.shown(c.key, now());
  // тост шага с разовым ключом (пояснение признака): засчитан, как и очередь TIPS, если провисел TIP_MIN_SEEN_MS
  if (c.tip && now() - c.t0 >= UI_CFG.TIP_MIN_SEEN_MS && !G.save.seen[c.tip]){ if (!G.demo){ G.save.seen[c.tip] = 1; save(); } log('event', 'tip.seen', c.tip); }
  log('fx.end', 'toast', why);
}
// Кадр: истёкший тост гаснет; экран игры свободен — следующая разовая подсказка из очереди.
function tickToasts(){
  if (toastCur && now() >= toastCur.until) toastHide('timeout');
  if (toastCur || G.screen !== 'game' || !G.s || G.s.lost || G.ending || G.winFx || G.tutorWait || now() < G.reviveShow) return;   // финал (G.winFx) — без подсказок
  if (G.tutor){ tutorToast(); if (toastCur) return; }   // тост шага обучения сбили (Magnet, отказ, другой тост) — вернуть
  if (G.guide && G.guide.msg){ guideToast(); if (toastCur) return; }
  const tip = TIPS.next(now());
  if (tip){ toast(tip.text, tip.until - now(), { key: tip.key, top: !!TIP_TOP[tip.key] || /^trait_/.test(tip.key) }); log('event', 'tip', tip.key); }
}

// Золотая цепь для карточки и справки: пять звеньев, плашмя (кольцо) и ребром (планка) по очереди.
const CHAIN_SVG = '<svg viewBox="0 0 92 30" width="46" height="15" aria-hidden="true">' + [0, 1, 2, 3, 4].map(k => k % 2
  ? '<rect x="' + (10 + k * 18 - 9) + '" y="12" width="18" height="6" rx="3" fill="#d9a441" stroke="#8f6118" stroke-width="1.5"/>'
  : '<ellipse cx="' + (10 + k * 18) + '" cy="15" rx="11" ry="8" fill="none" stroke="#8f6118" stroke-width="6.5"/><ellipse cx="' + (10 + k * 18) + '" cy="15" rx="11" ry="8" fill="none" stroke="#d9a441" stroke-width="4"/>').join('') + '</svg>';
// Новые механики: карточка «Новое» перед уровнем-знакомством (spec.intro: v2 — 40/80/120, Word v3 — 7/12/21: лёд, загадка, цепь), один раз:
// флаг в сейве — INTRO_SEEN (ЛОГИКА UI; ставит только GOT IT, в режиме без сохранения не пишется). В бесконечном хвосте
// intro снят. traits — «Colors & traits» перед первым уровнем с категорией-признаком (Picto, T3.5; introKey): текст,
// признак-образец и картинки — GAME.traitsCard игры (у Word карточки нет).
// Элемент на картинке карточки — GAME.sample (Picto — 🍎, Word — плитка APPLE), как на кубиках этой игры.
const sampleHTML = (k) => { const e = GAME.sample[k]; return GAME.pics ? e : '<b class="sw">' + e + '</b>'; };
const MECHS = {
  ice: { title: 'New: Ice', pic: '<div class="mech-pic"><span>' + sampleHTML(0) + '</span></div>',
    text: 'A frozen cube can\u2019t be tapped. Clear a cube next to it to melt the ice.' },
  mystery: { title: 'New: Mystery', tag: 'myst', pic: '<div class="mech-pic myst"><span>?</span></div>',
    text: 'A ? cube hides its ' + GAME.noun + ' until a neighbor is cleared. You can tap it blind \u2014 if you dare.' },
  chain: { title: 'New: Chain', tag: 'chain', pic: '<div class="mech-pic chain"><span>' + sampleHTML(0) + '</span><span>' + sampleHTML(1) + '</span>' + CHAIN_SVG.replace(' width="46" height="15"', '') + '</div>',
    text: 'Chained cubes go together. Make sure there\u2019s room for both!' },
};
if (GAME.traitsCard){
  const T = GAME.traitsCard, ic = GAME.traits.icon(T.key), dot = ic ? traitIconHTML(ic) : '';
  MECHS.traits = { title: T.title, tag: 'trait', text: T.text,
    pic: '<div class="mech-pic trait"><div class="tk"><b class="tl">' + dot + '<b class="lbl">' + T.name + '</b></b></div><div class="tp">' + T.items.map(e => '<span>' + e + '</span>').join('') + '</div></div>' };
}
function introFor(s){ return s && !G.built ? introKey(s.L.spec, s.L.catKeys, G.save.seen, GAME.traits && GAME.traits.is) : null; }
// Вход в игровой экран: сначала карточка «Новое», если у уровня есть не виденная механика.
function enterGame(){ const k = introFor(G.s); if (k) goto('newmech', k); else gameIn(); }
// Игровой экран открывается: уровень не тронут (moves = 0), а волна входа прошла давно (за меню на загрузке, за карточкой
// «Новое») — фигура падает заново со звуком intro (F3.14); волна идёт сейчас — только звук.
function gameIn(){
  if (G.s && !G.s.moves && !G.pipe.length){
    if (now() - V.entryT > UI_CFG.ENTRY_STALE_MS / G.timeScale) replayEntry(); else Sfx.play('intro');
  }
  G.deferGame = [];                                // levelIntro ниже заново ставит все шаги входа — отложенные прежним входом не нужны
  goto('game'); levelIntro();
}
// quiet — собрать уровень за меню, не открывая игровой экран; demo — режим без сохранения: прогресс и флаги seen в сейв не пишутся (showShape)
// built — готовый уровень вместо buildLevel(li) (дебаг: showShape); запоминается в G.built, чтобы Retry и «r» пересобрали его же.
// Проигрыш попытки (один раз за попытку: ревайв продолжает ту же) — счёт подряд на уровне для assist_after_fails.
function noteFail(){
  if (G.failNoted || G.demo || G.daily || G.built || !G.s) return;
  G.failNoted = true; const li = G.s.li, fr = G.save.failRun;
  G.save.failRun = { li, n: fr && fr.li === li ? fr.n + 1 : 1 }; save();
}
function startLevel(li, quiet, demo, built){
  G.built = built || null; G.daily = (built && built.spec.daily) || null;   // уровень дня (задача 22) — готовый уровень с датой
  G.lab = (built && built.spec.lab) || 0; G.themeOpen = {}; G.partFx = null; { const pb = $('partbar'); if (pb) pb.remove(); }   // лаборатория: номер пробного уровня, открытые скрытые темы, заставка босса
  G.s = built ? newState(built) : createState(li); G.demo = !!demo; G.chestAuto = 0; G.failNoted = false;
  // помощь после проигрышей подряд (assist_after_fails, версия 11): следующая попытка — с +1 местом лотка
  const fr = G.save.failRun, ax = !built && !demo ? assistExtra(fr && fr.li === li ? fr.n : 0, RC.assist) : 0;
  if (ax){ G.s = newState(G.s.L, ax); log('event', 'assist', 'level=' + (li + 1) + ' fails=' + fr.n + ' tray=' + G.s.bufCap); } G.pipe = []; $('chips').innerHTML = ''; G.ending = 0; G.loseShown = false; FX.parts = [];
  G.loseBeat = null; G.reviveShow = 0; G.gift = null; $('bufp').classList.remove('bust');
  G.winFx = null; G.winCard = null; $('fx2d').classList.remove('win');
  G.streak = 0; G.streakSlot = -1; G.streakDrawn = 0; G.chimeK = 0; G.comboAt = -1;   // чистая серия и ступень звона — с нуля на каждом уровне
  G.lvUse = { hint: 0, magnet: 0, revived: 0, ads: 0 }; G.reward = null; coinFlyStop();   // помощь уровня — для Perfect (задача 19)
  toastHide('level'); TIPS.clear();
  Pointer.hide(null, 'level'); G.boostReady = null; G.boostIntro = null; G.boostK = undefined; G.boostDone = false; G.guide = null; G.guideLost = 0; G.winkAfter = null; G.traitGuide = null; G.mechGuide = null; V.pulse = null; V.dimId = -1; V.dimAnim = null;
  // free — уровень дальше пройденного, открытый через Unlock all levels: прогресс (level, maxLevel) им не трогается,
  // maxLevel растёт только победой на своём уровне
  G.free = !G.demo && !built && li > G.save.maxLevel;
  if (!G.demo && !G.free && !G.daily){ G.save.level = li; save(); }
  buildScene(G.s.L);
  renderPanels(snap(G.s));
  if (G.daily) $('lvcoin').innerHTML = FLAME_HOT; else $('lvcoin').textContent = G.lab ? G.lab : built ? '—' : li + 1;   // фигура из showShape — без номера, уровень дня — огонёк, лаборатория — её номер
  hudTitle();
  hudProgress();
  G.alarm = null; G.alarmSeen = {}; G.doneN = 0; G.collected = []; G.ribbons = []; G.ribbonNext = 0; G.lastInput = now();
  G.tutor = li === 0 && !built ? 1 : 0; G.tutorStage = null; G.tutorCollected = false; G.tutorWait = false;
  hudBoosters();
  log('event', 'level.start', 'level=' + (li + 1) + ' tiles=' + G.s.L.tiles.length + ' cats=' + G.s.L.K + ' crates=' + G.s.L.crates.length + ' ice=' + G.s.L.tiles.filter(t => t.ice).length + ' mystery=' + G.s.L.tiles.filter(t => t.mystery).length + ' chains=' + G.s.L.tiles.filter(t => t.chain > t.id).length + (G.demo ? ' demo' : '') + (G.free ? ' free' : '') + (G.daily ? ' daily=' + G.daily : '')
    + (G.s.L.chestN ? ' chest=' + (G.s.L.crates.find(c => c.chest).chest === 2 ? 'gold' : '1') : '') + (LEVEL_SRC && !built ? ' src=' + G.s.L.spec.n : '')
    + ' tray=' + G.s.bufCap + ' catOpen=' + G.s.slotOpen.filter(Boolean).length
    + (G.s.L.hiddenCats ? ' hidden=' + G.s.L.hiddenCats.map(k => G.s.L.catNames[k]).join('|') : '')
    + (G.lab ? ' lab=' + G.lab + (G.s.L.duoN ? ' duo=' + G.s.L.duoN : '') + (G.s.L.boss ? ' boss=' + G.s.L.partT.join('+') : '') : ''));
  if (!quiet) enterGame();
}
// Подсказки обучения — только когда игровой экран виден (за меню они не показываются).
function levelIntro(){
  if (G.screen !== 'game' || !G.s) return;
  const s0 = G.s, li = s0.li;
  const later = (fn) => setTimeout(() => whenGame(s0, fn), CFG.INTRO_MS);   // уровень мог смениться; другой экран — шаг ждёт возврата в игру
  if (li === 0 && G.tutor) afterDrop(s0, tutorStep);                            // цель — когда фигура легла (вход мог начаться заново)
  if (li === 1 && !s0.moves && !G.built) later(firstMoveGuide);                // первый ход уровня 2 — с рукой (T3.2)
  later(() => afterDrop(s0, () => { G.boostReady = s0.L; }));                  // знакомство с бустером (T3.9) — когда фигура упала
  if (s0.L.crates.length) later(() => onceToast('crates', 'Crates break when a neighbor is cleared'));   // первый уровень с ящиками — 2-й (T3.4); разово, через очередь
  // лаборатория (PRT-26, 29.11): знакомство с двусторонним — рука на нужной стороне и тост; скрытая тема и босс — тост на старте
  if (s0.L.duoN && s0.L.spec.intro === 'duo') afterDrop(s0, duoIntro);
  else if (s0.L.duoN) later(() => onceToast('duo', UI_CFG.DUO_INTRO));
  // скрытая тема (версия 12 — линейка с 45-го): первая встреча в жизни — пульс на «???» и рука на карточке (themeIntro), дальше тост не повторяется
  if (s0.L.hiddenCats && !G.lab && !G.built && !(G.save.seen && G.save.seen.theme)) afterDrop(s0, themeIntro);
  else if (s0.L.hiddenCats) later(() => onceToast('theme', UI_CFG.THEME_TIP));
  if (s0.L.boss) later(() => onceToast('boss', UI_CFG.BOSS_TIP));
  if (G.introNow === 'traits') later(traitGuideStart);                        // после «Colors & traits» — первый ход вместе (T3.5)
  // механики (T3.10): знакомство (после GOT IT) — пульс, рука на соседе и тост; вторая и третья встреча — пульс без текста
  const kinds = MECH_KINDS.filter(k => mechTiles(s0, k).length), meet = mechMeet(G.save.mechMet, li, kinds);
  if (!G.demo && !G.built && kinds.length){ G.save.mechMet = meet.met; save(); }
  if (MECH_TIPS[G.introNow]){ const k = G.introNow; afterDrop(s0, () => mechIntro(k)); }
  else if (meet.pulse.length && !G.built) afterDrop(s0, () => { mechPulse([].concat(...meet.pulse.map(k => mechTiles(G.s, k))), UI_CFG.MECH_PULSE2_MS); log('event', 'mech.again', meet.pulse.join(',')); });
  G.introNow = null;
}
// --- механики 40/80/120 (T3.10): первый ход вместе. После GOT IT и падения фигуры — пульс MECH_PULSE_MS на кубиках механики,
// потом рука на ходе рядом с ней (mechCandidates: сосед льда / «?», один из пары цепи) и тост до хода; без приглушения —
// механика должна быть видна. Игрок сходил раньше — только тост.
const MECH_KINDS = ['ice', 'mystery', 'chain'];
const MECH_TIPS = { ice: 'Clear a neighbor to melt it', mystery: 'Clear a neighbor to reveal it', chain: 'Chained cubes go together' };
// fn — когда фигура уровня s0 упала (последний кубик + DROP_MS), если уровень тот же (экран не игра — при возврате в игру, whenGame).
function afterDrop(s0, fn){
  const end = Math.max(now(), ...V.meshes.filter(Boolean).map(m => m.born)) + CFG.DROP_MS / G.timeScale;
  setTimeout(() => whenGame(s0, fn), end - now());
}
// fn — для уровня s0, когда виден игровой экран: сразу, если он открыт; иначе — при возврате в игру (goto('game')), а не никогда
// (ревью 23: шаг обучения терялся, если на падении фигуры была открыта пауза). Уровень сменился — шаг не нужен.
function whenGame(s0, fn){
  if (!G.s || G.s.L !== s0.L) return;
  if (G.screen === 'game') fn(); else (G.deferGame = G.deferGame || []).push({ L: s0.L, fn });
}
function mechPulse(ids, ms){
  if (!ids.length) return;
  V.pulse = { ids: new Set(ids), t: now(), until: now() + ms / G.timeScale };
  log('fx.start', 'mechPulse', 'tiles=' + ids.join(',') + ' ms=' + ms);
}
function mechIntro(kind){
  const ids = mechTiles(G.s, kind); if (!ids.length) return;
  mechPulse(ids, UI_CFG.MECH_PULSE_MS);
  const mg = G.mechGuide = { kind, moves: G.s.moves };
  log('event', 'mech.intro', kind);
  setTimeout(() => { if (G.mechGuide === mg) mechStep(); }, UI_CFG.MECH_PULSE_MS / G.timeScale);
}
// Знакомство с двусторонним (лаборатория): пульс на двусторонних, потом рука на открытой грани стороны хорошего хода (слово сразу в
// открытую категорию или карточка в слот — лучший по smartPick среди сторон, видимых с камеры) и тост DUO_INTRO до хода; без приглушения.
function duoIntro(){
  if (!G.s || G.screen !== 'game' || G.s.lost || G.ending || G.s.moves) return;
  const L = G.s.L, hosts = L.tiles.filter(t => t.twin >= 0 && cellOn(G.s, t.id)).map(t => t.id);
  mechPulse(hosts, UI_CFG.MECH_PULSE_MS);
  setTimeout(() => {
    if (!G.s || G.s.L !== L || G.s.moves || G.screen !== 'game') return;
    const items = legalMoves(G.s).filter(i => duoDirs(i)).sort((a, b) => moveScore(G.s, b) - moveScore(G.s, a));
    const m = guideTarget(mechGuideCands(G.s, items));
    if (m < 0){ toast(UI_CFG.DUO_INTRO); log('event', 'duo.intro', 'none'); return; }
    G.mechGuide = { kind: 'duo', moves: G.s.moves };
    guideSet('mech', m, { msg: UI_CFG.DUO_INTRO, dim: false });
    log('event', 'duo.intro', 'tile=' + m + ' side=' + (L.tiles[m].host >= 0 ? 'B' : 'A') + ' ' + L.tiles[m].label);
  }, UI_CFG.MECH_PULSE_MS / G.timeScale);
}
// Знакомство со скрытой темой (версия 12): пульс на карточках «???», потом рука на карточке «???», которую можно взять (хороший ход, видимая
// с камеры — доворот), и тост THEME_TIP до хода; взять нечего или игрок уже сходил — только тост. Отметка seen.theme — в сейв (разово в жизни).
function themeIntro(){
  if (!G.s || G.screen !== 'game' || G.s.lost || G.ending) return;
  const s = G.s, L = s.L, cards = L.tiles.filter(t => t.kind === 'cat' && L.hiddenCats.includes(t.cat) && s.alive[t.id]).map(t => t.id);
  if (!G.demo){ G.save.seen = G.save.seen || {}; G.save.seen.theme = 1; save(); }
  if (s.moves){ toast(UI_CFG.THEME_TIP); log('event', 'theme.intro', 'moved'); return; }
  mechPulse(cards, UI_CFG.MECH_PULSE_MS);
  setTimeout(() => {
    if (!G.s || G.s.L !== L || G.screen !== 'game' || G.s.lost || G.ending) return;
    const legal = new Set(legalMoves(G.s)), ok = cards.filter(i => legal.has(i) && G.s.alive[i]);
    const m = !G.s.moves && ok.length ? guideTarget(mechGuideCands(G.s, ok)) : -1;
    if (m < 0){ toast(UI_CFG.THEME_TIP); log('event', 'theme.intro', 'none cards=' + cards.length); return; }
    G.mechGuide = { kind: 'theme', moves: G.s.moves };
    guideSet('mech', m, { msg: UI_CFG.THEME_TIP, dim: false });
    log('event', 'theme.intro', 'tile=' + m + ' cat=' + L.tiles[m].cat + ' ' + L.catNames[L.tiles[m].cat]);
  }, UI_CFG.MECH_PULSE_MS / G.timeScale);
}
function mechStep(){
  const mg = G.mechGuide; if (!mg || !G.s || G.screen !== 'game' || G.s.lost || G.ending) return;
  const msg = MECH_TIPS[mg.kind];
  if (G.s.moves > mg.moves){ G.mechGuide = null; toast(msg); return; }         // сходил сам — объяснение без руки
  V.spin = null;
  const m = guideTarget(mechGuideCands(G.s, mechCandidates(G.s, mg.kind, (i) => tileVisible(i))));   // хорошие ходы (скрытый — доворот), внутри — соседи видимых кубиков механики
  if (m < 0){ G.mechGuide = null; toast(msg); log('event', 'mech.step', mg.kind + ' none'); return; }
  guideSet('mech', m, { msg, dim: false });
  // кубики механики, к которым относится цель (лёд/«?» рядом, напарник по цепи): ни одного не видно — держать на них
  // пульс до хода, чтобы связь «сосед — механика» нашлась при повороте
  const mt = new Set(mechTiles(G.s, mg.kind)), t = G.s.L.tiles[m];
  const rel = mg.kind === 'chain' ? (mt.has(t.chain) ? [t.chain] : []) : G.s.L.nbr[m].filter(o => o && o.t === 'tile' && mt.has(o.i)).map(o => o.i);
  if (rel.length && !rel.some(i => tileVisible(i))){ V.pulse = { ids: new Set(rel), t: now(), until: Infinity }; log('fx.start', 'mechPulse', 'hold tiles=' + rel.join(',')); }
  log('event', 'mech.step', mg.kind + ' tile=' + m);
}
// --- ведение рукой (T3.2): на шагах обучения уровня 1 и на первом ходе уровня 2 — рука «нажатие» над целью, цель
// подсвечена, остальные кубики приглушены (UI_CFG.DIM). Цель — первый видимый кандидат (pickVisibleTarget: луч в центр
// проекции попадает в неё же); виден, но боком — доворот; видимых нет — первый кандидат с доворотом (focusTile). Цель ушла
// из виду (игрок отвернул фигуру) и поле не трогают GUIDE_LOST_MS — выбор заново (tickGuide). noTurn — без доворота.
function guideTarget(cands, noTurn){
  let m = pickVisibleTarget(cands, isTileVisible);
  if (m >= 0){ if (!noTurn) focusTile(m); return m; }
  m = cands.length ? cands[0] : -1;
  if (m >= 0 && !noTurn){ spinCheck(m); focusTile(m); }
  return m;
}
// opt.msg — тост шага (висит до хода, вернётся после паузы); opt.dim === false — без приглушения остальных.
function guideSet(kind, id, opt){
  opt = opt || {};
  const same = G.guide && G.guide.kind === kind && G.guide.id === id;
  G.guide = { kind, id, msg: opt.msg || null, tip: opt.tip || null }; G.guideLost = 0;
  setHint(id, kind, Infinity);
  if (!same || !Pointer.base) Pointer.show(id, 'tap', { why: kind });
  setDim(opt.dim === false ? -1 : id);
  guideToast();
}
const GUIDE_KINDS = { tutor: 1, first: 1, trait: 1, mech: 1, boost: 1 };      // подсветки шагов с рукой (висят до хода)
function guideClear(why){
  if (G.guide){ G.guide = null; log('event', 'guide.end', why || ''); }
  if (V.hint && GUIDE_KINDS[V.hint.kind]) V.hint = null;
  if (toastCur && toastCur.tag === 'guide') toastHide('guide');
  if (V.pulse && V.pulse.until === Infinity){ V.pulse = null; log('fx.end', 'mechPulse', 'hold'); }   // пульс механики до хода (mechStep)
  Pointer.hide('base', why); setDim(-1);
  alarmClear(why || 'guide');
}
// Тост шага с рукой (признак, механика): висит до хода; сбили (пауза, другой тост) — tickToasts и goto('game') вернут.
function guideToast(){
  const m = G.guide && G.guide.msg;
  if (m && G.screen === 'game' && !(toastCur && toastCur.msg === m)) toast(m, Infinity, { tag: 'guide', tip: G.guide.tip });
}
function tickGuide(){
  const gd = G.guide, t = now();
  if (!gd || !G.s || G.screen !== 'game' || G.s.lost || G.ending || G.tutorWait || down || V.spin || V.tween || G.pipe.length){ G.guideLost = 0; return; }
  if (!G.tutor && (!V.hint || t >= V.hint.until)) setHint(gd.id, gd.kind, Infinity);   // подсветку шага сбил Hint — вернуть
  if (t < (G.guideCheck || 0)) return;
  G.guideCheck = t + UI_CFG.GUIDE_CHECK_MS / G.timeScale;   // луч — не каждый кадр
  if (isTileVisible(gd.id)){ G.guideLost = 0; return; }
  if (!G.guideLost){ G.guideLost = t; return; }
  const wait = UI_CFG.GUIDE_LOST_MS / G.timeScale;
  if (t - G.guideLost < wait || t - G.lastInput < wait) return;
  G.guideLost = 0; log('event', 'guide.lost', gd.kind + ' tile=' + gd.id);
  if (gd.kind === 'tutor') tutorStep(); else if (gd.kind === 'first') firstMoveGuide(); else if (gd.kind === 'trait') traitStep(); else if (gd.kind === 'mech' && G.mechGuide && (G.mechGuide.kind === 'duo' || G.mechGuide.kind === 'theme')) focusTile(gd.id); else if (gd.kind === 'mech') mechStep(); else if (gd.kind === 'boost') boostGuideLost(); else focusTile(gd.id);
}
// Первый ход уровня 2: рука над видимым золотым кубиком (как шаг open1 обучения), остальное приглушено; снимается ходом.
function firstMoveGuide(){
  if (!G.s || G.s.li !== 1 || G.s.moves || G.screen !== 'game' || G.tutor || G.built) return;
  V.spin = null;
  const c = tutorCandidates(G.s, tutorStage(G.s) || 'open1', (i) => tileSeen(i)), m = guideTarget(c.length ? c : hintCandidates(G.s));
  if (m < 0) return;
  guideSet('first', m);
  log('event', 'first.guide', 'tile=' + m);
}
// Ход сделан (тап или Magnet): рука первого хода и рука после ревайва больше не нужны.
function guideAfterMove(){
  if (G.guide && G.guide.kind === 'mech') G.mechGuide = null;     // ход по руке механики — первый ход вместе сделан
  if (G.guide && (G.guide.kind === 'first' || G.guide.kind === 'mech' || G.guide.kind === 'boost')) guideClear('move');
  G.boostS = null; if (G.boostIntro) G.boostIntro.moved = true;  // знакомство с бустером: шаг заново, рука уходит (tickBoost)
  if (Pointer.flash) Pointer.hide('flash', 'move');
  alarmClear('move');
}

// --- знакомство с бустером (T3.9, решение 1): пока бесплатный заряд не потрачен (boosterState → 'intro'), на кнопке тихо
// пульс и «FREE». Рука и тост — только на BOOST_HAND_LEVELS уровнях (открытия и следующем; boostHandKind, счётчик в сейве
// boostersHand; бустер выбирается раз за уровень, Hint раньше Magnet): когда фигура упала и других шагов с рукой нет — рука
// «нажатие» над кнопкой и тост; первый ход уровня руку снимает. Magnet без открытой категории (magnetIntroStep → 'open') —
// сначала рука на золотом кубике («Open a category first», шаг 'boost' ведения рукой); ход, открывший категорию, переводит
// руку на кнопку, любой другой — снимает. Шагам признака и механики знакомство уступает руку и возвращается после них.
const BOOST_TIPS = { hint: () => 'Free Hint! Tap to see a good move', magnet: () => 'Magnet pulls ' + CFG.MAGNET_PULL + ' ' + GAME.nouns + ' into an open category' };
// Куда рука ставит кончик пальца над кнопкой бустера (координаты #frame): центр круглого значка.
function boostPoint(k){ const r = relRect($('btn-' + k).querySelector('.sq')); return { x: r.x, y: r.y }; }
function tickBoost(){
  if (!G.s || G.screen !== 'game' || G.demo || G.built || G.s.lost || G.ending || G.tutor || G.boostReady !== G.s.L || now() < G.reviveShow) return;
  if ((G.guide && G.guide.kind !== 'boost') || G.traitGuide || G.mechGuide) return;   // другой шаг с рукой — после него
  if (G.boostK === undefined) G.boostK = boostHandKind(G.save, G.s.li);   // с кем знакомить на этом уровне — раз за уровень
  const k = G.boostK; if (!k || G.boostDone) return;
  if (boostStates()[k] !== 'intro'){ boostEnd('used'); return; }
  let bi = G.boostIntro;
  if (!bi){
    if (G.s.moves > 0){ log('event', 'booster.skip', k + ' moved'); boostEnd('move'); return; }                       // ход уже сделан (фигура ещё падала) — руки на уровне нет
    bi = G.boostIntro = { k, phase: null, toasted: false, moved: false }; G.boostS = null;
    const hand = boostHandMark(G.save.boostersHand, k, G.s.li);             // уровень с рукой засчитан (по li: Retry не тратит)
    if (!G.demo){ G.save.boostersHand = hand; save(); }
    log('event', 'booster.hand', k + ' level#' + hand[k].length);
  }
  if (G.boostS !== G.s){                             // шаг — заново после каждого хода (и при первом входе)
    G.boostS = G.s;
    const ph = k === 'hint' ? 'button' : magnetIntroStep(G.s) === 'use' ? 'button' : magnetIntroStep(G.s);
    if (bi.moved && !(bi.phase === 'open' && ph === 'button')){ boostEnd('move'); return; }   // первый ход уровня — рука уходит
    bi.moved = false;
    if (ph !== bi.phase || ph === 'open'){
      if (ph !== 'button' && Pointer.base && Pointer.base.why === 'booster') Pointer.hide('base', 'booster.' + ph);
      bi.phase = ph;
      if (ph === 'open'){
        V.spin = null;
        const m = guideTarget(tutorCandidates(G.s, 'open1', (i) => tileSeen(i)));
        if (m >= 0) guideSet('boost', m, { msg: 'Open a category first' }); else bi.phase = 'wait';
        log('event', 'booster.intro', k + ' open tile=' + m);
      } else log('event', 'booster.intro', k + ' ' + ph);
    }
  }
  if (bi.phase !== 'button') return;
  const p = boostPoint(k);
  if (!Pointer.base || Pointer.base.why !== 'booster') Pointer.show(p, 'tap', { why: 'booster', flip: true });   // кнопка у нижнего края — рука сверху
  else { Pointer.base.x = p.x; Pointer.base.y = p.y; }        // кнопка сдвинулась (поворот экрана) — рука за ней
  if (!bi.toasted && !toastCur){ bi.toasted = true; toast(BOOST_TIPS[k](), undefined, { tag: 'boost', lift: boostToastLift(p) }); }
}
// Тост знакомства — над рукой: на сколько поднять его от обычного места у низа поля, чтобы верх руки (палец вниз, рисунок
// над кончиком плюс ход нажатия) не уходил под тост.
function boostToastLift(p){
  const U = UI_CFG, gr = $('game').getBoundingClientRect(), fr = $('frame').getBoundingClientRect();
  const top = p.y - (U.HAND_ART_H - U.HAND_TIP[1]) * U.HAND_W / U.HAND_ART_W - U.HAND_PUSH[1];
  return Math.max(0, (gr.bottom - fr.top - U.TOAST_GAP_PX) - top + U.BOOST_TOAST_GAP_PX);
}
function boostIntroStop(why){
  if (!G.boostIntro) return;
  G.boostIntro = null; G.boostS = null;
  if (Pointer.base && Pointer.base.why === 'booster') Pointer.hide('base', why);
  if (G.guide && G.guide.kind === 'boost') guideClear(why);
  log('event', 'booster.intro.end', why);
}
// Знакомство на этом уровне кончилось (заряд потрачен или сделан ход): рука и шаг уходят, пульс и «FREE» на кнопке — нет.
function boostEnd(why){
  G.boostDone = true; boostIntroStop(why);
  if (toastCur && toastCur.tag === 'boost') toastHide('booster.' + why);   // «Free Hint! Tap…» после хода или траты устарел
}
// Золотой кубик шага «Open a category first» ушёл из виду — выбрать заново (с доворотом).
function boostGuideLost(){ G.boostS = null; if (G.boostIntro) G.boostIntro.phase = null; }

// --- признаки (Picto, T3.5): после карточки «Colors & traits» — первый ход вместе. Шаг по состоянию (traitStage): категория-
// признак на поле — рука на ней («Open RED first»), в слоте — рука на самой образцовой её картинке (traitCandidates по
// GAME.traits.example: без слабых цветовых меток, по доле цвета) и тост-пояснение «RED: anything red goes here». Первый сбор в признак — конец. Карточка признака ждёт в
// лотке или её нельзя тапнуть — рука снята, после следующего хода шаг выбирается заново. На других уровнях — разовый тост
// с пояснением при первом открытии каждого признака (traitOpened).
function traitGuideStart(){
  const key = GAME.traits && (G.s.L.catKeys || []).find(k => GAME.traits.is(k)); if (!key) return;
  G.traitGuide = { key }; log('event', 'trait.guide', key);
  traitStep();
}
function traitStep(){
  const tg = G.traitGuide; if (!tg || !G.s || G.screen !== 'game' || G.s.lost || G.ending) return;
  const st = traitStage(G.s, tg.key), c = G.s.L.catKeys.indexOf(tg.key), N = G.s.L.catNames[c].toUpperCase();
  V.spin = null;
  let m = -1, msg = null;
  if (st === 'open'){ const card = catTile(G.s.L, c).id; if (freeSlot(G.s) >= 0 && legalMoves(G.s).includes(card)){ m = guideTarget([card]); msg = 'Open ' + N + ' first'; } }
  else if (st === 'fill'){ m = guideTarget(traitCandidates(G.s, tg.key, GAME.traits.example)); msg = GAME.traits.tip(tg.key); }
  if (m < 0){ if (G.guide && G.guide.kind === 'trait') guideClear('trait.wait'); log('event', 'trait.step', (st || 'none') + ' wait'); return; }
  guideSet('trait', m, { msg, tip: st === 'fill' ? 'trait_' + tg.key : null });   // пояснение провисело ≥ TIP_MIN_SEEN_MS — разовый тост признака не нужен
  log('event', 'trait.step', st + ' tile=' + m);
}
// Ход сделан: сбор в признак — первый ход вместе закончен; иначе — шаг заново (карточку открыли, ушла в лоток…).
function traitAfterMove(n, steps){
  const tg = G.traitGuide; if (!tg || n.lost) return;
  const c = n.L.catKeys.indexOf(tg.key);
  if (steps.some(x => (x.k === 'collect' || x.k === 'bufCollect') && n.L.tiles[x.tile].cat === c)){ G.traitGuide = null; guideClear('trait.done'); log('event', 'trait.done', tg.key); return; }
  traitStep();
}
// Категория легла в слот: признак открыт впервые — разовый тост с пояснением (у верха поля, через очередь TIPS).
function traitOpened(tile){
  if (!GAME.traits || !tile || tile.kind !== 'cat' || !GAME.traits.is(tile.key)) return;
  if (G.traitGuide && G.traitGuide.key === tile.key) return;    // на уровне знакомства пояснение даёт шаг с рукой
  onceToast('trait_' + tile.key, GAME.traits.tip(tile.key));
}

// Обучение уровня 1 (T3.1, T3.3, T3.2): шаг по состоянию (tutorStage), цель — видимая (guideTarget по tutorCandidates: самые
// видные с камеры, при равенстве — по оценке), над ней рука, остальное приглушено, тост шага висит до действия.
// open1 «Tap a gold CATEGORY cube first» → fill «FRUITS is open! Tap ${GAME.nouns} that fit FRUITS» (до первого сбора) →
// после похвалы open2 «Open the next category» → открыта вторая — конец, камера в стартовый ракурс. Перед выбором цели
// инерция гасится (урок tutorial-target-facing). noFocus — без доворота (вернуть подсветку после Hint).
function tutorStep(noFocus){
  if (!G.tutor || !G.s) return;
  const st = tutorStage(G.s);
  if (!st){ tutorEnd(); return; }
  G.tutorStage = st;
  V.spin = null;
  const c = tutorCandidates(G.s, st, (i) => tileSeen(i)), t = c.length ? -1 : tutorTarget(G.s, st);   // подходящих нет — запасной выбор tutorTarget
  const m = guideTarget(c.length ? c : t >= 0 ? [t] : [], noFocus);
  if (m >= 0) guideSet('tutor', m);
  tutorToast();
  log('event', 'tutor.step', st + ' tile=' + m + (noFocus ? ' again' : ''));
}
// Ход в обучении (тап или Magnet): тост шага снят действием, следующий шаг — сразу; закрыта первая категория — ждём
// ленту раскрытия (tutorWait), шаг open2 поставит tickTutor, когда она улетит.
function tutorAfterMove(n, steps){
  if (toastCur && toastCur.tag === 'tutor') toastHide('tutor');
  if (steps.some(x => x.k === 'collect' || x.k === 'bufCollect')) G.tutorCollected = true;
  G.tutorWait = tutorStage(n) === 'open2' && steps.some(x => x.k === 'complete');
  if (G.tutorWait) guideClear('wait'); else tutorStep();   // ждём похвалу — рука и приглушение уходят, шаг open2 вернёт
}
// Кадр обучения: подсветку шага сбила подсказка Hint (её срок вышел) — вернуть подсветку, без доворота камеры.
function tickTutor(){
  // закрыта первая категория: шаг open2 — когда её закрытие прошло очередь и лента раскрытия улетела в монету (не рядом с ней)
  if (G.tutor && G.tutorWait && G.s && G.screen === 'game' && !G.ribbons.length && !G.pipe.some(e => e.st.k === 'complete')){ G.tutorWait = false; tutorStep(); return; }
  if (!G.tutor || !G.s || G.screen !== 'game' || G.tutorWait || !G.tutorStage || G.pipe.length || G.s.lost || G.ending) return;
  if ((V.hint && now() < V.hint.until) || now() < (G.tutorAgain || 0)) return;
  G.tutorAgain = now() + UI_CFG.TUTOR_AGAIN_MS / G.timeScale;   // цели нет (ходов нет) — не перебирать каждый кадр
  tutorStep(true);
}
function tutorToast(){
  if (G.screen !== 'game') return;                 // поверх окон не показываем; goto('game') вернёт
  const st = G.tutorStage; let msg = null;
  if (st === 'open1') msg = 'Tap a gold CATEGORY cube first';
  else if (st === 'fill' && !G.tutorCollected){ const sl = G.s.slots.find(Boolean); if (sl){ const N = G.s.L.catNames[sl.cat].toUpperCase(); msg = N + ' is open! Tap ' + GAME.nouns + ' that fit ' + N; } }
  else if (st === 'open2') msg = 'Open the next category';
  if (msg && !(toastCur && toastCur.msg === msg)) toast(msg, Infinity, { tag: 'tutor' });
}
function tutorEnd(camera){
  G.tutor = 0; G.tutorStage = null; G.tutorWait = false; guideClear('tutorEnd'); V.hint = null;
  if (toastCur && toastCur.tag === 'tutor') toastHide('tutor');
  if (camera !== false) camReturn();
  log('event', 'tutor.end');
}
// Шапка: полоска — сколько кубиков снято из всех; подпись — сколько категорий закрыто (U10). Закрытие, чья анимация ещё
// ждёт в очереди, не считается: число растёт вместе с похвалой.
// Заголовок шапки — имя фигуры; у босса (лаборатория) — имя стоящей фигуры и «N/2».
function hudTitle(){
  if (!G.s) return;
  const sp = G.s.L.spec, part = G.s.L.boss && V.part ? 1 : 0, nm = SHAPE_NAMES[part ? sp.boss.shape : sp.shape] || 'Level ' + (G.s.li + 1);
  $('title').textContent = G.s.L.boss ? nm + ' \u00b7 ' + (part + 1) + '/2' : nm;   // «Part N/2» на 360 px не влезал — заставка и так «Part 2»
}
function hudProgress(){
  if (!G.s) return;
  const T = G.s.L.tiles.length, done = T - G.s.alive.reduce((a, b) => a + b, 0);   // у босса — по обеим фигурам, у двустороннего — по словам
  $('prog').firstChild.style.width = (100 * done / T).toFixed(1) + '%';
  const wait = G.pipe.filter(e => e.st.k === 'complete' && e.phase === 'new').length;
  $('subtitle').textContent = 'Categories ' + Math.max(0, catsClosed(G.s) - wait) + '/' + G.s.L.catNames.length;
}
// Кнопки бустеров (T3.9, решение 1): закрытый — серая таблетка с замком и «Lv 3» / «Lv 5»; на знакомстве — пульс и «FREE»
// (первое использование бесплатно); дальше — счётчик, пустой — фиолетовый «+» (реклама сразу, как было).
const BOOST_FROM = { hint: 'HINT_FROM', magnet: 'MAGNET_FROM' };
function boostStates(){ return boosterState(G.save, G.s ? G.s.li : G.save.level, !!G.daily); }   // уровень дня — без бесплатного первого заряда и руки
function hudBoosters(quiet){                        // quiet — без подскока бейджа (adGift подбросит его на прилёте «+2»)
  const st = boostStates();
  for (const k of ['hint', 'magnet']){
    const el = $('cnt-' + k), b = $('btn-' + k), n = G.save[k], s = st[k];
    b.classList.toggle('locked', s === 'locked'); b.classList.toggle('intro', s === 'intro');
    const empty = s === 'ready' && n <= 0, buy = empty && emptyBoostAction(G.save, k) === 'shop';   // пустой: хватает монет — золотой «+» (магазин)
    el.classList.toggle('lock', s === 'locked'); el.classList.toggle('free', s === 'intro'); el.classList.toggle('ad', empty && !buy); el.classList.toggle('shop', buy);
    const v = s === 'locked' ? 'Lv ' + (UI_CFG[BOOST_FROM[k]] + 1) : s === 'intro' ? 'FREE' : n > 0 ? String(n) : '+';
    if (el.dataset.v !== undefined && el.dataset.v !== v && !quiet) badgePop(el);   // счётчик изменился — бейдж подпрыгивает (F3.12)
    el.dataset.v = v;
    if (s === 'locked') el.innerHTML = LOCK_SVG + v; else el.textContent = v;
    b.setAttribute('aria-label', k + (s === 'locked' ? ', unlocks at level ' + (UI_CFG[BOOST_FROM[k]] + 1) : s === 'intro' ? ', free' : ''));
  }
}
// Бейдж бустера: 1 → BADGE_POP → 1 за BADGE_POP_MS (CSS .cnt.pop).
function badgePop(el){ el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), UI_CFG.BADGE_POP_MS); log('fx.start', 'badgePop', el.id + ' ' + el.textContent); }
// Отказ (бустер закрыт, магниту некуда тянуть) — кнопка трясётся (.shake).
function shakeEl(el){ el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 400); }
// Награда за рекламу бустера (F3.12): заряды в сейв и число в бейдже — сразу (без «+» на время полёта), «+2» летит из центра
// экрана в бейдж за GIFT_FLY_MS, на прилёте — звон и бейдж подпрыгивает.
function adGift(k){
  G.save[k] += CFG.BOOSTER_AD_GIVES; save();
  hudBoosters(true);
  const badge = $('cnt-' + k), fr = $('frame').getBoundingClientRect(), r = badge.getBoundingClientRect();
  if (REDUCED || G.screen !== 'game'){ badgePop(badge); Sfx.play('chime', collectPitch(5)); return; }   // из магазина — бейдж под окном, без полёта
  const el = document.createElement('div'); el.className = 'gift-fly'; el.textContent = '+' + CFG.BOOSTER_AD_GIVES;
  $('chips').appendChild(el);
  const x0 = fr.width / 2, y0 = fr.height * 0.45, x1 = r.left - fr.left + r.width / 2, y1 = r.top - fr.top + r.height / 2;
  el.style.transform = 'translate(' + x0 + 'px,' + y0 + 'px) translate(-50%,-50%) scale(1.4)';
  void el.offsetWidth;
  el.style.transition = 'transform ' + UI_CFG.GIFT_FLY_MS + 'ms cubic-bezier(.5,-0.3,.7,1), opacity ' + UI_CFG.GIFT_FLY_MS + 'ms ease-in';
  el.style.transform = 'translate(' + x1 + 'px,' + y1 + 'px) translate(-50%,-50%) scale(.6)'; el.style.opacity = '0.4';
  log('fx.start', 'adGift', k + ' +' + CFG.BOOSTER_AD_GIVES);
  setTimeout(() => { el.remove(); badgePop(badge); Sfx.play('chime', collectPitch(5)); log('fx.end', 'adGift', k); }, UI_CFG.GIFT_FLY_MS);
}
// --- монеты и магазин (волна 4, задача 19) ---
// Пустой открытый бустер: монет хватает на пачку — магазин с его строкой, иначе реклама сразу (как было).
function emptyBoost(k){
  const a = emptyBoostAction(G.save, k); log('event', 'booster.empty', k + ' → ' + a + ' coins=' + (G.save.coins || 0));
  if (a === 'shop') goto('shop', k); else rewarded(rewardedPlace('boost', k), () => adGift(k));
}
// Счётчик монет в шапке: показанное значение (во время полёта досчитывает по монетке), пустые бустеры — по монетам.
function hudCoins(v){ $('coins-n').textContent = v; G.coinShown = v; hudBoosters(true); }
// Полёт монет (задача 19): из строки награды листа победы в счётчик шапки (#coins) COIN_FLY_N монеток через COIN_FLY_STAGGER_MS,
// по прилёту каждой счётчик досчитывает свою долю, подпрыгивает, «дзинь» чуть выше предыдущего. Монетки — над окном (z-index 12).
// prefers-reduced-motion — без полёта: число сразу. Новый уровень обрывает полёт (coinFlyStop).
function coinFly(){
  const R = G.reward, src = $('card').querySelector('.wrew .wc'); if (!R || !R.coins) return;
  const U = UI_CFG, tok = ++G.coinTok, dst = $('coins'), to = R.from + R.coins;
  const arrive = (k) => { if (tok !== G.coinTok) return; hudCoins(k + 1 >= U.COIN_FLY_N ? to : R.from + Math.round(R.coins * (k + 1) / U.COIN_FLY_N)); badgePop(dst); Sfx.play('coin', k); };
  if (REDUCED || !src){ hudCoins(to); badgePop(dst); Sfx.play('coin'); log('fx.start', 'coinFly', '+' + R.coins + ' instant'); return; }
  const fr = $('frame').getBoundingClientRect(), a = src.getBoundingClientRect(), b = dst.querySelector('.cn').getBoundingClientRect();
  const x0 = a.left - fr.left + 14, y0 = a.top - fr.top + a.height / 2, x1 = b.left - fr.left + b.width / 2, y1 = b.top - fr.top + b.height / 2;
  for (let k = 0; k < U.COIN_FLY_N; k++){
    const el = document.createElement('i'), d = k * U.COIN_FLY_STAGGER_MS, dx = ((k * 7) % 5 - 2) * 6;   // разброс старта — по номеру, не случайный
    el.className = 'cn coin-fly'; $('frame').appendChild(el);
    el.style.transform = 'translate(' + (x0 + dx) + 'px,' + y0 + 'px) translate(-50%,-50%)';
    void el.offsetWidth;
    el.style.transition = 'transform ' + U.COIN_FLY_MS + 'ms cubic-bezier(.45,-0.25,.6,1) ' + d + 'ms';
    el.style.transform = 'translate(' + x1 + 'px,' + y1 + 'px) translate(-50%,-50%) scale(.8)';
    setTimeout(() => { el.remove(); arrive(k); if (k === U.COIN_FLY_N - 1) log('fx.end', 'coinFly', 'total=' + to); }, d + U.COIN_FLY_MS);
  }
  log('fx.start', 'coinFly', '+' + R.coins + ' ' + R.from + '→' + to + ' n=' + U.COIN_FLY_N);
}
function coinFlyStop(){ G.coinTok++; document.querySelectorAll('.coin-fly').forEach(e => e.remove()); hudCoins(G.save.coins || 0); }
// Покупка в магазине: монет хватает — пачка в сейв, счётчики, «дзинь»; открыт пустым бустером из игры — сразу назад в игру с
// подскоком бейджа. Не хватает — кнопка трясётся.
function shopBuyTap(k, btn){
  const r = shopBuy(G.save, k);
  if (!r.ok){ Sfx.play('deny'); shakeEl(btn); log('event', 'shop.poor', k + ' coins=' + (G.save.coins || 0) + ' price=' + UI_CFG.SHOP_PRICE[k]); return; }
  G.save.coins = r.save.coins; G.save[k] = r.save[k]; save();
  hudCoins(G.save.coins); hudBoosters(true); Sfx.play('coin', 3);
  log('event', 'shop.buy', k + ' +' + UI_CFG.SHOP_PACK + ' → ' + G.save[k] + ' coins=' + G.save.coins);
  if (shopReturn(G.shopFor, k, G.metaBack, !!G.s) === 'game'){ goto('game'); badgePop($('cnt-' + k)); return; }   // открыт пустым бустером — сразу в игру
  goto('shop', G.shopFor);
  const c = $('card').querySelector('.shrow[data-k="' + k + '"] .shhave'); if (c) badgePop(c);
}
// Тап по закрытому бустеру — тост, не реклама.
function boostLocked(k){
  const lv = UI_CFG[BOOST_FROM[k]] + 1;
  toast('Unlocks at level ' + lv); Sfx.play('deny'); shakeEl($('btn-' + k)); log('event', 'booster.locked', k + ' level=' + lv);
}
// Бесплатный первый заряд потрачен (в режиме без сохранения не пишется): знакомство кончилось — рука, пульс, тост уходят.
function boostIntroDone(k){
  if (!G.demo){ G.save.boostersIntro = Object.assign({}, G.save.boostersIntro, { [k]: 1 }); save(); }
  if (G.boostIntro && G.boostIntro.k === k) boostEnd('used');
  if (toastCur && toastCur.tag === 'boost') toastHide('boost');
  log('event', 'booster.free', k);
  hudBoosters();
}
function tapTile(id){
  if (!G.s || G.screen !== 'game' || G.ending || G.s.lost || G.paused || G.partFx) return;   // заставка «Part 2» босса — без ходов
  if (G.s.frozen[id] && G.s.alive[id]){ iceTap(id); return; }
  if (!isExposed(G.s, id)) return;
  const steps = [], blind = !!G.s.hidden[id];
  const n = applyMove(G.s, id, steps);
  log('input', 'tap', 'tile=' + id + ' ' + G.s.L.tiles[id].label + (blind ? ' blind' : ''));
  Sfx.play('tap'); haptic('tap'); hapticGesture(moveHaptic(G.s, n, steps));
  G.s = n;
  if (n.lost){ if (G.tutor) tutorEnd(false); G.traitGuide = null; guideClear('lose'); Pointer.hide(null, 'lose'); V.hint = null; if (!n.alive[id]) popTile(id); pushSteps(steps); hudProgress(); return; }   // цепь: первый ушёл в лоток, второму не хватило места
  popTile(id);
  if (V.hint && V.hint.id === id) V.hint = null;
  if (steps.some(x => x.k === 'chain')) onceToast('chainGo', 'Chained! Both fly together');                     // первый разрыв цепи (T3.10)
  if (blind && steps.some(x => x.k === 'buffer' && x.tile === id)) onceToast('blind', 'Blind tap \u2014 it went to the tray');   // тап вслепую ушёл в лоток
  guideAfterMove();
  pushSteps(steps, 0, { blind: blind ? id : -1 }); hudProgress();   // после очереди: закрытие категории в шапке — вместе с похвалой
  if (G.tutor) tutorAfterMove(n, steps);           // обучение: следующий шаг — сразу (до следующего тапа)
  traitAfterMove(n, steps);
}
// Партия идёт (playActive в ЛОГИКЕ UI): бустеры и камера игрока — не поверх финала, проигрыша и окон (ревью 23).
function playNow(){ return !G.partFx && playActive({ level: !!G.s, screen: G.screen, lost: !!(G.s && G.s.lost), ending: G.ending, winFx: !!G.winFx, won: !!G.s && isWin(G.s) }); }
function useHint(){
  if (!playNow()) return;
  const bs = boostStates().hint;
  if (bs === 'locked'){ boostLocked('hint'); return; }
  if (bs === 'ready' && G.save.hint <= 0){ emptyBoost('hint'); return; }
  const c = hintCandidates(G.s), v = pickVisibleTarget(c, isTileVisible), m = v >= 0 ? v : smartPick(G.s);   // годный и видимый
  if (m < 0) return;
  if (bs === 'intro') boostIntroDone('hint'); else { G.save.hint--; save(); hudBoosters(); G.lvUse.hint++; }   // первое — бесплатно и Perfect не лишает
  if (v < 0) spinCheck(m);
  setHint(m, 'hint', CFG.HINT_MS);                 // мятный корпус и наклейка, пульс, кольцо (U13)
  focusTile(m); G.lastInput = now();
  Sfx.play('hint'); log('event', 'booster', 'hint tile=' + m);
}
function useMagnet(){
  if (!playNow()) return;
  const bs = boostStates().magnet;
  if (bs === 'locked'){ boostLocked('magnet'); return; }
  if (bs === 'ready' && G.save.magnet <= 0){ emptyBoost('magnet'); return; }
  const steps = [], n = magnet(G.s, steps);
  if (n === G.s){ toast('Open a category first'); Sfx.play('deny'); shakeEl($('btn-magnet')); G.boostS = null; return; }
  hapticGesture(moveHaptic(G.s, n, steps));
  if (bs === 'intro') boostIntroDone('magnet'); else { G.save.magnet--; save(); hudBoosters(); G.lvUse.magnet++; }   // первое — бесплатно и Perfect не лишает
  G.s = n;
  // притяжение (F3.12): иконка качается; каждый кубик по очереди приподнимается вверх по экрану и дрожит MAGNET_LIFT_MS, потом лопается
  // и летит с золотым следом
  const U = UI_CFG, lead = REDUCED ? 0 : U.MAGNET_LIFT_MS, b = $('btn-magnet');
  b.classList.remove('swing'); void b.offsetWidth; b.classList.add('swing'); setTimeout(() => b.classList.remove('swing'), U.MAGNET_SWING_MS);
  let k = 0; steps.forEach(st => { if (st.k !== 'collect') return;
    const d = (k++) * CFG.MAGNET_STAGGER_MS / G.timeScale, m = V.meshes[cellId(st.tile)];
    if (m && lead && !cellOn(G.s, cellId(st.tile))) m.lift = { t0: now() + d, dur: lead / G.timeScale };   // двусторонний со вторым словом не поднимается — переворачивается
    popTile(st.tile, d + lead / G.timeScale); });
  pushSteps(steps, CFG.MAGNET_STAGGER_MS, { lead, trail: true, noStreak: true }); G.lastInput = now(); hudProgress();   // магнит — не ход игрока: серию не растит и не сбрасывает
  Sfx.play('magnet'); haptic('magnet'); log('event', 'booster', 'magnet' + (lead ? ' lift=' + lead : ''));
  guideAfterMove();
  if (G.tutor) tutorAfterMove(n, steps);           // Magnet в обучении собрал/закрыл категорию — шаг вперёд, как от тапа
  traitAfterMove(n, steps);
}
// Очередь опустела на выигранном уровне: окно победы — через CFG.WIN_DELAY_MS от начала финала (winBegin, закрытие последней
// категории), прогресс — в сейв сразу.
function startWin(){
  G.firstWin = !G.free && !G.daily && G.s.li >= G.save.maxLevel;   // до записи прогресса ниже
  if (!G.winFx) winBegin();                        // финал не начат закрытием категории — начать сейчас
  G.ending = Math.max(now(), G.winFx.t0 + CFG.WIN_DELAY_MS / G.timeScale);
  log('event', 'level.win', 'level=' + (G.s.li + 1) + ' moves=' + G.s.moves + ' card=' + Math.round((G.ending - now()) * G.timeScale) + 'ms');
  if (!G.demo && !G.free && !G.daily){
    const before = G.save.maxLevel;
    G.save.failRun = null;                                                     // победа — счёт проигрышей подряд (assist) с нуля
    G.save.level = nextPlayable(G.s.li + 1); G.save.maxLevel = Math.max(G.save.maxLevel, G.save.level);   // пропуск уровней из RC.skip_levels
    if (dailyUnlockNews(G.save, before, G.save.maxLevel)){ G.save.dailyNews = 1; G.dailyNews = true; }   // тост на листе победы (ревью 23)
    save();
  }
  // уровень дня (задача 22): первая победа дня — DAILY_COINS и +1 к серии (dailyClaim), повтор дня — без награды; звёзды и альбом
  // не трогаются. Дата — уровня (G.daily), не «сейчас»: начатый до полуночи засчитывается своему дню.
  if (G.daily && !G.demo && !G.reward){
    const from = G.save.coins || 0, c = dailyClaim(G.save, G.daily);
    if (c.first){ G.save.coins = c.save.coins; G.save.daily = c.save.daily; save(); }
    G.reward = { coins: c.coins, perfect: false, from, daily: true, first: c.first, streak: c.streak };
    log('event', 'daily.win', G.daily + ' coins=+' + c.coins + ' total=' + (G.save.coins || 0) + ' streak=' + c.streak + (c.first ? ' first' : ' replay'));
  }
  // награда (задача 19): монеты, звезда Perfect, альбом — в сейв сразу (NEXT посреди полёта монет их не теряет); на листе
  // победы — строка награды и полёт монет в шапку. Режим без сохранения (showShape / showLevel) — без награды.
  if (!G.demo && !G.reward){
    // первая победа уровня — по прогрессу до этой победы; повтор пройденного (сетка) и уровень через Unlock all — COINS_REPLAY
    const U = G.lvUse || {}, r = levelReward({ usedHint: U.hint, usedMagnet: U.magnet, revived: U.revived, adsWatched: U.ads, band: G.s.L.spec.band, first: G.firstWin });
    const from = G.save.coins || 0, w = winRecord(G.save, G.s.li, r, G.s.L.spec.shape);
    G.save.coins = w.coins; G.save.stars = w.stars; G.save.album = w.album; save();
    G.reward = { coins: r.coins, perfect: r.perfect, from, isNew: w.isNew, count: w.count };
    if (w.isNew) G.albumNew = G.s.L.spec.shape;     // в альбоме подсветить (задача 20)
    log('event', 'reward', 'coins=+' + r.coins + ' total=' + w.coins + ' perfect=' + r.perfect + (G.firstWin ? ' first' : ' replay') + ' band=' + G.s.L.spec.band + ' help=' + JSON.stringify(U) + ' sticker=' + G.s.L.spec.shape + (w.isNew ? ' new' : ' x' + w.count));
  }
}
// --- финал уровня (F3.8, U9, задача 17): закрыта последняя категория — вместо ленты и похвалы фанфара «LEVEL CLEAR!» и плашка
// у верха поля; камера — в стартовый ракурс всей фигуры; оставшиеся ящики лопаются; силуэт фигуры возвращается золотыми
// полупрозрачными кубиками волной (WIN_SIL_WAVE_MS), по нему — диагональный блик, на плашке — «{SHAPE} ✓», из центра поля —
// залп конфетти (дождь сверху — сразу). #fx2d на время победы над окном (конфетти видно и поверх карточки). Время — winPlan.
function winBegin(){
  if (G.winFx || !G.s) return;
  const t0 = now(), P = winPlan();
  G.winFx = { t0, P, shape: false, burst: false };
  Sfx.play('clear'); haptic('win');
  if (G.tutor) tutorEnd(false);
  guideClear('win'); toastHide('win'); Pointer.hide(null, 'win'); V.hint = null;
  ribbonsFlush(t0);
  $('fx2d').classList.add('win');
  winCam(clearBanner());
  V.crateMeshes.forEach((c, i) => { if (c && !c.gone) sceneLater(60 * i % 500, () => breakCrate(i)); });   // уровень пересобран раньше — не трогать чужие ящики
  silhouetteStart(t0 + P.silAt / G.timeScale);
  confetti();
  log('fx.start', 'levelClear', 'shape=' + G.s.L.spec.shape + ' card=' + P.cardAt + 'ms');
}
// Ленты раскрытия к финалу: не начавшиеся — долой, идущие — сразу улетают в монету (мини-фишки — все, без звона).
function ribbonsFlush(t){
  G.ribbons = G.ribbons.filter(r => {
    const ms = (t - r.t0) * G.timeScale;
    if (ms < 0){ r.el.remove(); log('fx.end', 'ribbon', 'skip'); return false; }
    if (ms < r.plan.flyAt){ r.el.querySelectorAll('.rb-chip').forEach(c => c.classList.add('on')); r.shown = r.plan.chipAt.length; r.t0 = t - r.plan.flyAt / G.timeScale; }
    return true;
  });
  G.ribbonNext = 0;
}
// Плашка финала у верха поля: «LEVEL CLEAR!», вторая строка «{SHAPE} ✓» — когда силуэт встал (tickWin). → низ плашки со второй
// строкой от верха поля, px (камера финала кладёт силуэт ниже).
function clearBanner(){
  const nm = SHAPE_NAMES[G.s.L.spec.shape], g = $('game').getBoundingClientRect(), fr = $('frame').getBoundingClientRect(), el = document.createElement('div');
  el.className = 'clearbar'; el.id = 'clearbar'; el.style.top = fieldTop(g, fr) + 'px';
  el.innerHTML = '<b class="cl-big">LEVEL CLEAR!</b>' + (nm ? '<span class="cl-shape">' + htmlEsc(nm.toUpperCase()) + ' \u2713</span>' : '');
  $('chips').appendChild(el);
  el.classList.add('shape'); const bottom = el.getBoundingClientRect().bottom; el.classList.remove('shape');
  return bottom - g.top + UI_CFG.TOAST_GAP_PX;
}
// Камера финала: стартовый ракурс уровня, вся фигура (без подгонки), уменьшена и сдвинута вниз так, чтобы силуэт целиком лёг
// под плашкой «LEVEL CLEAR!» (top — её низ со второй строкой, от верха поля): масштаб — доля поля под плашкой, сдвиг — на
// половину плашки (м на px в плоскости центра — по полю зрения и дистанции). bottom — сколько поля снизу закрыто (карточка
// победы нижним листом: силуэт поднимается над ней), cap — доля поля, которую сверху и снизу вместе можно отдать (плашка —
// 0.4; карточка — UI_CFG.WIN_CARD_CAM_CAP).
function winCam(top, bottom, cap){
  if (!V.ok) return;
  const gh = $('game').getBoundingClientRect().height || 1, lim = gh * (cap || 0.4);
  const b = Math.max(0, Math.min(lim, bottom || 0)), t = Math.max(0, Math.min(lim - b, top || 0)), z1 = (gh - t - b) / gh;
  const mpp = 2 * Math.tan(CFG.FOV * Math.PI / 360) * V.dist / gh;
  let y1 = V.yaw0;
  while (y1 - V.yaw > Math.PI) y1 -= Math.PI * 2;
  while (y1 - V.yaw < -Math.PI) y1 += Math.PI * 2;
  const ms = REDUCED ? 1 : UI_CFG.WIN_CAM_MS;
  V.spin = null; V.tween = { t: now(), y0: V.yaw, p0: V.pitch, y1, p1: V.pitch0, ms, name: 'winCam' };
  V.camTw = { t: now(), ms, z0: V.zoom, z1, pan0: V.pan.slice(), pan1: [0, -((t - b) / 2) * mpp / z1], piv0: V.piv.clone(), piv1: new THREE.Vector3(), name: 'winCamZoom' };
  log('fx.start', 'winCam', 'zoom=' + z1.toFixed(2) + ' below=' + Math.round(t) + 'px above=' + Math.round(b) + 'px');
}
// Силуэт: на месте каждого кубика и ящика — золотой полупрозрачный кубик; старт волны — tStart, разброс по высоте вида (spread).
function silhouetteStart(tStart){
  if (!V.ok) return;
  const P = winPlan(), items = [];
  V.meshes.forEach(m => { if (m) items.push({ home: m.home, crate: false }); });
  V.crateMeshes.forEach(c => { if (c) items.push({ home: c.home, crate: true }); });
  if (!items.length) return;
  const hs = items.map(q => q.home.dot(V.upAx)), lo = Math.min(...hs), span = (Math.max(...hs) - lo) || 1;
  items.forEach((q, k) => {
    const mat = (q.crate ? V.matGhostCrate : V.matGhost).clone(), g = new THREE.Mesh(V.geoBody, mat);
    g.position.copy(q.home); g.scale.setScalar(0.001); V.root.add(g);
    V.ghosts.push({ g, mat, home: q.home, born: tStart + (REDUCED ? 0 : (hs[k] - lo) / span * P.spread / G.timeScale), d: 0.5 });
  });
  V.glintT = G.winFx.t0 + P.glintAt / G.timeScale; V.glintOn = 0;
  log('fx.start', 'silhouette', 'cubes=' + items.length);
}
// Кадр финала: силуэт встал — «{SHAPE} ✓» на плашке и залп конфетти из центра поля.
function tickWin(){
  const W = G.winFx; if (!W || !G.s) return;
  const ms = (now() - W.t0) * G.timeScale, P = W.P;
  if (!W.shape && ms >= P.shapeAt){ W.shape = true; const b = $('clearbar'); if (b) b.classList.add('shape'); log('fx.start', 'shapeTag', SHAPE_NAMES[G.s.L.spec.shape] || ''); }
  if (!W.burst && ms >= P.burstAt){
    W.burst = true;
    const gr = $('game').getBoundingClientRect(), fr = $('frame').getBoundingClientRect();
    const y = gr.top - fr.top + gr.height * 0.62;   // второй залп — снова с боков, когда силуэт встал (версия 13)
    confettiBurst(0, y, UI_CFG.WIN_BURST_N >> 1, -0.95); confettiBurst(fr.width, y, UI_CFG.WIN_BURST_N >> 1, -Math.PI + 0.95); log('fx.start', 'confettiBurst', 'sides');
  }
}
// Карточка победы: чипы категорий по одному (winCardPlan), каждый — звон следующей ступени; потом NEXT LEVEL «дышит».
// prefers-reduced-motion — всё сразу.
function tickWinCard(){
  const c = G.winCard; if (!c || G.screen !== 'win') return;
  const ms = (now() - c.t0) * G.timeScale, P = c.plan, cds = $('card').querySelectorAll('.cats-done .cd');
  while (c.shown < cds.length && (REDUCED || ms >= P.chipAt[c.shown])){ cds[c.shown].classList.add('on'); Sfx.play('chime', collectPitch(c.shown + 1)); c.shown++; }
  if (!c.next && (REDUCED || ms >= P.nextAt)){ c.next = true; const b = $('card').querySelector('.btn.next'); if (b) b.classList.add('on'); log('fx.start', 'winNext'); }
  // награда (задача 19): строка после чипов, потом монеты летят в шапку
  if (!c.rew && (REDUCED || ms >= c.rp.rewardAt)){ c.rew = true; const r = $('card').querySelector('.wrew'); if (r) r.classList.add('on'); if (G.reward && G.reward.perfect) Sfx.play('chime', collectPitch(8)); log('fx.start', 'winReward', 'coins=+' + (G.reward && G.reward.coins) + ' perfect=' + (G.reward && G.reward.perfect)); }
  if (!c.coins && ms >= c.rp.coinAt){ c.coins = true; coinFly(); }
}

// --- лупа по удержанию (U1 п.3, урок lesson-tap-hold-gap): палец лежит на кубике — с LOUPE_RING_MS вокруг пальца кольцо
// прогресса (holdPhase), с LOUPE_MS над пальцем плашка (loupeContent: слово / картинка с именем / категория / «?» — содержимое
// загадки не утекает, лёд виден насквозь). Отпустил после плашки — не ход; раньше — обычный тап, сколько бы ни держал (граница
// одна: показана ли плашка). Палец поехал дальше TAP_SLOP_PX — вращение, всё прячется. Кубик, на который сейчас показывает
// рука (обучение, первый ход, признак, механика, ревайв), лупы не даёт: медленный тап по цели руки обязан быть ходом
// (урок lesson-touch-fuzz-tutorial). Время удержания — настоящее (не G.timeScale): это палец игрока.
function loupeAllowed(id){
  for (const p of [Pointer.base, Pointer.flash]) if (p && p.id === id) return false;
  return true;
}
const Loupe = {
  ringOn: false, on: false,
  // Кадр: фаза удержания пальца down (или его нет) → кольцо и плашка.
  tick(){
    const d = down, live = !!d && !d.moved && d.hold >= 0 && !pinch && !!G.s && G.screen === 'game' && !G.s.lost && !G.ending && !!G.s.alive[d.hold];
    if (!live){ this.ring(null); if (this.on) this.hide(d ? 'gone' : 'up'); return; }
    const ph = holdPhase(now() - d.t0);
    if (ph.loupe && !d.loupe) this.show(d);
    this.ring(d.loupe || ph.ring < 0 ? null : { d, k: ph.ring });
  },
  ring(r){
    const el = $('lring');
    if (!r){ if (this.ringOn){ this.ringOn = false; el.classList.remove('on'); } return; }
    const fr = $('frame').getBoundingClientRect(), R = UI_CFG.LOUPE_RING_PX;
    el.style.transform = 'translate(' + (r.d.x - fr.left - R / 2).toFixed(1) + 'px,' + (r.d.y - fr.top - R / 2).toFixed(1) + 'px)';
    const fg = el.querySelector('.fg'), C = 2 * Math.PI * fg.r.baseVal.value;   // длина окружности в единицах viewBox
    fg.style.strokeDasharray = C.toFixed(2); fg.style.strokeDashoffset = (C * (1 - r.k)).toFixed(2);
    if (!this.ringOn){ this.ringOn = true; el.classList.add('on'); }
  },
  show(d){
    const U = UI_CFG, id = d.hold, t = dispTile(G.s.L, G.s.L.tiles[id]), c = loupeContent(t, !!G.s.hidden[id]), el = $('loupe');   // скрытая тема — «???»; двусторонний — слово стороны под пальцем (pickAt)
    d.loupe = true; V.press = null;
    const ic = c.kind === 'cat' ? traitIcon(t) : null, esc = (x) => String(x).replace(/[&<>"]/g, (ch) => '&#' + ch.charCodeAt(0) + ';');
    el.innerHTML = c.kind === 'pic' ? '<span class="lp">' + c.emoji + '</span><span class="ln">' + esc(c.name) + '</span>'
      : '<b class="lw">' + (ic ? traitIconHTML(ic) : '') + esc(c.text) + '</b>';
    el.className = 'on ' + c.kind;
    const fr = $('frame').getBoundingClientRect(), x = d.x - fr.left, y = d.y - fr.top, w = el.offsetWidth, h = el.offsetHeight;
    const left = Math.max(U.LOUPE_EDGE_PX, Math.min(fr.width - w - U.LOUPE_EDGE_PX, x - w / 2));
    const top = Math.max(U.LOUPE_EDGE_PX, y - U.LOUPE_LIFT_PX - h);
    el.style.left = left.toFixed(1) + 'px'; el.style.top = top.toFixed(1) + 'px';
    el.style.setProperty('--ax', Math.max(U.LOUPE_TAIL_PX, Math.min(w - U.LOUPE_TAIL_PX, x - left)).toFixed(1) + 'px');   // хвостик — над пальцем, не за скруглением
    this.on = true;
    log('input', 'hold', 'tile=' + id + ' ms=' + Math.round(now() - d.t0));
    log('fx.start', 'loupe', c.kind + ' tile=' + id + (c.kind === 'mystery' ? '' : ' ' + (c.text || c.name)));
  },
  hide(why){
    if (!this.on) return;
    this.on = false; $('loupe').className = '';
    log('fx.end', 'loupe', why || '');
  },
};

// --- ввод: Pointer Events, порог тап/драг UI_CFG.TAP_SLOP_PX, pointercancel = pointerup (§3) ---
const cv = $('cv');
let down = null, pinch = null;
const touches = new Map();                         // активные пальцы — для щипка
cv.addEventListener('pointerdown', (e) => {
  G.lastInput = now();
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  if (touches.size === 2){                         // второй палец — щипок вместо тапа и вращения
    if (!playNow()){ down = null; V.press = null; return; }   // финал (winCam) и окна — без щипка (ревью 23)
    const [a, b] = [...touches.values()];
    pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: V.zoom, z: V.zoom, w: screenW((a.x + b.x) / 2, (a.y + b.y) / 2) }; down = null; V.press = null; V.camTw = null;
    Loupe.ring(null); Loupe.hide('pinch'); log('input', 'pinch');
    return;
  }
  if (touches.size > 2) return;
  down = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, lt: now(), moved: false, vy: 0, vp: 0, t0: now(), hold: -1, loupe: false,
    flip: Math.cos(V.pitch) < 0 ? -1 : 1 };   // фигура перевёрнута (PITCH_FREE) — горизонтальный жест крутит в обратную сторону, чтобы поверхность шла за пальцем; знак — на весь жест
  G.winkAfter = null;
  if (V.spin){ V.spin = null; stickerUpdate('catch'); }   // поймали инерцию — подписи по ракурсу, где фигура остановилась
  if (V.tween){ V.tween = null; stickerUpdate('cut'); }   // доворот прерван пальцем — подписи по ракурсу, где он остановился
  const hit = pickAt(e.clientX, e.clientY);
  V.press = hit && hit.tile !== undefined && G.s && isExposed(G.s, hit.tile) && G.screen === 'game' ? { id: hit.tile, t: now() } : null;
  if (V.press && trayLoseTap(G.s, V.press.id)) trayFlash();   // мест нет — предупредить до хода (F3.11)
  if (hit && hit.tile !== undefined && G.s && G.screen === 'game' && loupeAllowed(hit.tile)) down.hold = hit.tile;   // лупа по удержанию (U1 п.3)
});
cv.addEventListener('pointermove', (e) => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && touches.size >= 2){
    // U3 п.3: масштаб — по расстоянию пальцев, фигура идёт за их серединой (pinchPan); при zoom 1 сдвиг сброшен (panLimit)
    const [a, b] = [...touches.values()], z = Math.max(CFG.ZOOM_MIN, Math.min(CFG.ZOOM_MAX, pinch.z0 * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d0));
    const w = screenW((a.x + b.x) / 2, (a.y + b.y) / 2);
    V.pan = pinchPan(V.pan, pinch.w, w, pinch.z, z, panLimit(z, V.R)); V.zoom = z; pinch.w = w; pinch.z = z;
    return;
  }
  if (!down || e.pointerId !== down.id) return;
  if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > UI_CFG.TAP_SLOP_PX){
    down.moved = true; V.press = null; Loupe.ring(null); Loupe.hide('drag');   // палец поехал — вращение, лупа прячется
    if (Pointer.swipe) Pointer.hide('swipe', 'drag');      // игрок крутит сам — свайп руки понят
  }
  if (!down.moved) return;
  const dx = e.clientX - down.lx, dy = e.clientY - down.ly, t = now(), dt = Math.max(1, t - down.lt);
  V.yaw += down.flip * dx * CFG.DRAG_RAD_PER_PX; V.pitch = clampPitch(V.pitch + dy * CFG.DRAG_RAD_PER_PX);
  down.vy = down.vy * 0.5 + (down.flip * dx * CFG.DRAG_RAD_PER_PX / dt * 1000) * 0.5;
  down.vp = down.vp * 0.5 + (dy * CFG.DRAG_RAD_PER_PX / dt * 1000) * 0.5;
  down.lx = e.clientX; down.ly = e.clientY; down.lt = t;
});
function onUp(e){
  touches.delete(e.pointerId);
  if (pinch){
    if (touches.size < 2){
      pinch = null; log('input', 'pinch.end', 'zoom=' + V.zoom.toFixed(2) + ' pan=' + V.pan.map(x => x.toFixed(2)).join(','));
      // щипком вернулись к zoom ≤ 1 (сдвиг уже 0) — центр вращения плавно обратно в центр фигуры (после подгонки он у живых)
      if (V.zoom <= 1 && V.piv.lengthSq() > 1e-6 && playNow()){ V.camTw = { t: now(), ms: REDUCED ? 1 : UI_CFG.CAM_FIT_MS, z0: V.zoom, z1: V.zoom, pan0: V.pan.slice(), piv0: V.piv.clone(), piv1: new THREE.Vector3(), name: 'camCenter' }; log('fx.start', 'camCenter'); }
    }
    return;
  }
  if (!down || e.pointerId !== down.id) return;
  const d = down; down = null; V.press = null; Loupe.ring(null);
  if (d.loupe){ Loupe.hide(d.moved ? 'drag' : 'release'); if (!d.moved){ log('input', 'loupe.release', 'tile=' + d.hold + ' ms=' + Math.round(now() - d.t0)); return; } }   // после лупы — не ход
  if (!d.moved) log('input', 'up', 'ms=' + Math.round(now() - d.t0) + (d.hold >= 0 ? ' tile=' + d.hold : ''));   // длительность касания: тап или лупа (урок tap-hold-gap)
  if (d.moved){
    if (now() - d.lt < 80) V.spin = { t: now(), yaw: V.yaw, pitch: V.pitch, vy: d.vy, vp: d.vp };
    log('input', 'spin');
    const K = CFG.INERTIA_K, S = V.spin;                   // подписи сверху — по ракурсу, где инерция остановится (U11)
    stickerUpdate('drag', S ? S.yaw + S.vy / K : V.yaw, S ? clampPitch(S.pitch + S.vp / K) : V.pitch);
    return;
  }
  if (e.type === 'pointercancel') return;
  const hit = pickAt(e.clientX, e.clientY);
  if (!hit){                                              // тап по сукну: второй подряд — стартовый ракурс (F3.15)
    const c = { t: now(), x: e.clientX, y: e.clientY };
    if (playNow() && doubleTap(G.clothTap, c)){ G.clothTap = null; log('input', 'cloth.double'); camHome(); } else G.clothTap = c;
    return;
  }
  G.clothTap = null;
  if (hit.tile !== undefined){ if (hit.ice) iceTap(hit.tile); else tapTile(hit.tile); }
  else if (V.crateMeshes[hit.crate].chest) chestTap(hit.crate);
  else { const c = V.crateMeshes[hit.crate]; c.wig = now() + 300; Sfx.play('deny'); toast('Clear a cube next to the crate'); log('input', 'crate.tap', 'id=' + hit.crate); }
}
cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp);
cv.addEventListener('wheel', (e) => {                  // колесо — масштаб вокруг курсора, как щипок
  e.preventDefault(); V.camTw = null;
  const z = Math.max(CFG.ZOOM_MIN, Math.min(CFG.ZOOM_MAX, V.zoom * (e.deltaY < 0 ? 1.08 : 0.93))), w = screenW(e.clientX, e.clientY);
  V.pan = pinchPan(V.pan, w, w, V.zoom, z, panLimit(z, V.R)); V.zoom = z;
}, { passive: false });
$('cats').addEventListener('click', (e) => { const el = e.target.closest('[data-lock-slot]'); if (!el || !G.s || G.screen !== 'game') return; Sfx.init();
  const i = +el.dataset.lockSlot; rewarded(rewardedPlace('board', 'slot'), () => { const st = []; G.s = unlockSlot(G.s, i, st); G.loseShown = false; pushSteps(st); }); });
$('bufp').addEventListener('click', (e) => { const el = e.target.closest('[data-lock-buf]'); if (!el || !G.s || G.screen !== 'game') return; Sfx.init();
  rewarded(rewardedPlace('board', 'tray'), () => { const st = []; G.s = unlockBuffer(G.s, st); G.loseShown = false; pushSteps(st); }); });
$('btn-hint').onclick = () => { Sfx.init(); useHint(); };
$('btn-magnet').onclick = () => { Sfx.init(); useMagnet(); };
$('btn-gear').onclick = () => { Sfx.init(); Sfx.play('button'); goto('settings'); };
document.addEventListener('keydown', (e) => {          // дубли на клавиатуру для отладки (§3): читы, только при pfSdk.cheats (в DEV — всегда)
  if (!cheatsOn()) return;
  if (e.key === 'h') useHint(); if (e.key === 'g') useMagnet();
  if (e.key === 'b' && G.s){ const m = smartPick(G.s); if (m >= 0) tapTile(m); }
  if (e.key === 'r') startLevel(G.s ? G.s.li : 0, false, G.demo, G.built); if (e.key === 'm') goto('menu');
  if (e.key === 'ArrowLeft') V.yaw -= 0.3; if (e.key === 'ArrowRight') V.yaw += 0.3;
  if (e.key === 'ArrowUp') V.pitch = clampPitch(V.pitch - 0.3); if (e.key === 'ArrowDown') V.pitch = clampPitch(V.pitch + 0.3);
  if (/^Arrow/.test(e.key)) stickerUpdate('key');
});

// --- размер: resize + orientationchange + периодический пересчёт (§2) ---
let fitTimer = 0;
const refit = () => { clearTimeout(fitTimer); fitTimer = setTimeout(fitCamera, 140); };
window.addEventListener('resize', refit); window.addEventListener('orientationchange', refit);
let lastSize = '';
setInterval(() => { const r = $('game').getBoundingClientRect(), k = r.width + 'x' + r.height; if (k !== lastSize){ lastSize = k; fitCamera(); } }, 800);
// Пауза — одна на всё: цикл кадров, звук (suspend) и часы игры now(). Причин несколько (свёрнуто, обёртка/реклама): игра стоит,
// пока есть хоть одна. Снаружи — window[GAME.api].pause() / resume() (WordCube / PictoCube) для обёртки Proto-vibe.
function setPaused(reason, on){
  const was = PAUSE.why.size > 0; if (on) PAUSE.why.add(reason); else PAUSE.why.delete(reason);
  const is = PAUSE.why.size > 0; if (was === is) return;
  G.paused = is;
  if (is){ PAUSE.at = performance.now(); Sfx.suspend(reason); down = null; V.press = null; touches.clear(); pinch = null; log('event', 'pause', 'reason=' + reason); }
  else { PAUSE.total += performance.now() - PAUSE.at; PAUSE.at = 0; lastFrame = now(); Sfx.wake('resume'); log('event', 'resume', 'reason=' + reason); }
}
document.addEventListener('visibilitychange', () => setPaused('hidden', document.hidden));
window.addEventListener('pagehide', () => setPaused('hidden', true));
window.addEventListener('pageshow', () => setPaused('hidden', document.hidden));
window[GAME.api] = { pause: () => setPaused('api', true), resume: () => setPaused('api', false), paused: () => G.paused };
// Звук: право на него WebKit даёт на pointerup/click (не на pointerdown) — тут создаём контекст и будим его после
// звонка/сворачивания. Перехват на window (фаза захвата) — раньше обработчиков кнопок, карточки #card и поля.
function audioGesture(e){ Sfx.init(); Sfx.wake(e.type); }
window.addEventListener('pointerup', audioGesture, true); window.addEventListener('click', audioGesture, true);

// --- цикл: rAF + watchdog setInterval; безопасно, потому что время абсолютное (§4) ---
let lastFrame = 0;
function step(){
  lastFrame = now();
  Sfx.musicTick();
  tickPipe();
  tickRibbons();
  tickWin();
  tickWinCard();
  if (G.s && G.screen === 'game' && !G.pipe.length && !G.ending && !G.s.lost && !G.tutor && !G.guide && !(V.hint && now() < V.hint.until) && now() >= G.reviveShow && !G.winkAfter && now() - G.lastInput > idleHintMs(G.s.li)){
    // игрок завис — годный видимый кубик сам подмигивает (F3.5); видимых нет — фигура доворачивается к лучшему, а мигать
    // будет тот, кого видно после доворота (tickWinkAfter)
    const c = hintCandidates(G.s), m = pickVisibleTarget(c, isTileVisible);
    if (m >= 0){ wink(m); log('event', 'idle.hint', 'tile=' + m); }
    else if (c.length){ spinCheck(c[0]); if (nudgeToward(c[0])){ G.winkAfter = { id: c[0], at: now() + UI_CFG.WINK_NUDGE_MS / G.timeScale }; log('event', 'idle.hint', 'tile=' + c[0] + ' nudge'); } }
    G.lastInput = now();
  }
  tickWinkAfter();
  tickGuide();
  tickBoost();
  Loupe.tick();
  if (G.screen !== 'menu' || G.s) updateScene();
  drawFX();
  Pointer.tick();
  if (G.ending && now() >= G.ending){ G.ending = 0; goto('win'); }
  tickTutor();
  tickToasts();
}
// Подмигивание простоя (F3.5): два подскока с кольцом WINK_TIMES раз.
function wink(id){ const U = UI_CFG; setHint(id, 'wink', (U.WINK_MS + U.WINK_GAP_MS) * (U.WINK_TIMES - 1) + U.WINK_MS); }
// Доворот подмигивания кончился: цель видна — мигает она; нет — первый видимый годный; нет и таких — без кольца над
// скрытым кубиком (журнал idle.hint none). Игрок тронул поле или уровень сменился — отмена (G.winkAfter = null).
function tickWinkAfter(){
  const w = G.winkAfter; if (!w || now() < w.at || V.tween) return;
  G.winkAfter = null;
  if (!G.s || G.screen !== 'game' || G.s.lost || G.ending || G.guide || G.tutor) return;
  const m = G.s.alive[w.id] && isTileVisible(w.id) ? w.id : pickVisibleTarget(hintCandidates(G.s), isTileVisible);
  if (m >= 0) wink(m);
  log('event', 'idle.hint', m >= 0 ? 'after nudge tile=' + m : 'none visible after nudge tile=' + w.id);
}
// Кадр под try/catch (урок touch-fuzz): одно исключение не должно останавливать игру; ошибка — в журнал и в консоль.
function safeStep(){ try { step(); } catch (e) { log('event', 'frame.error', e && e.message); console.error(e); } }
function frame(){ if (!G.paused) safeStep(); requestAnimationFrame(frame); }
setInterval(() => { if (now() - lastFrame > 120 && !G.paused) safeStep(); }, 40);

// --- дебаг-хук (§6) ---

// --- старт (PRT-25, замечания бота: «грузить на старте только первый уровень», «долгие вычисления на старте») ---
// Этапы с отдачей управления между ними, чтобы заставка рисовалась и ни одна задача не держала поток долго; каждый этап двигает полосу
// заставки и зовёт pfSdk.loadingProgress(p) (bootStep → window.__boot из shell.html), в конце — pfSdk.ready():
//   код (скрипт исполнен) → GL → шрифты интерфейса → проба эмодзи → цепочка прошлых уровней (запрет повтора категорий) частями →
//   первый уровень → шейдеры параллельно (compileAsync) → первый кадр → ready.
// ПОСЛЕ ready, в простое: шрифт эмодзи Noto (вне Apple; 2,7 МБ отдельным файлом), прогрев шейдеров эффектов. Уровни 1–5 цветовых
// категорий не имеют, поэтому первый уровень рисуется системными эмодзи; шрифт приходит позже и действует со следующего уровня
// (а если игрок ещё в меню и ходов нет — уровень собирается заново сразу): внутри уровня наклейки не меняют лицо.
const bootStep = (p, what) => { try { if (window.__boot) window.__boot.step(p, what); } catch (e) {} };
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
const yieldTask = () => new Promise(r => setTimeout(r, 0));
const idleTask = () => new Promise(r => { if (window.requestIdleCallback) requestIdleCallback(() => r(), { timeout: 1500 }); else setTimeout(r, 300); });
// Цепочка предыдущих уровней: уровень li зависит от категорий трёх прошлых (avoidFor), поэтому игрок на уровне 25 собирает 0..24.
// Строим по одному и отдаём управление, как набрались ~10 мс; для нового игрока (уровень 1) цепочки нет.
// С таблицей категорий (Word v3 с 27.11, catsTable) цепочки нет совсем: уровень строится одной генерацией, на любом номере.
async function warmChain(li){
  if (catsTable()) return;
  let t = performance.now();
  for (let j = 0; j < li; j++){
    buildLevel(j);
    if (performance.now() - t > 10){ bootStep(0.62 + 0.12 * (j + 1) / li, 'chain'); await yieldTask(); t = performance.now(); }
  }
}
(async function boot(){
  bootStep(0.4, 'code');
  await nextFrame();                       // отдать кадр заставке
  if (gpuSafe()) document.documentElement.classList.add('gpu-safe');   // слабая видеокарта: CSS-свечения выключены
  V.warmLater = true;                      // прогрев шейдеров эффектов — после ready
  initGL(); bootStep(0.5, 'gl');
  await yieldTask();
  try { await Promise.race([Promise.all([document.fonts.load('900 40px Nunito'), document.fonts.load('700 150px Fredoka')]), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
  bootStep(0.58, 'fonts');
  probeEmoji();                            // системные эмодзи: хватает первому уровню; режим big/small/text уточнится после шрифта
  await yieldTask();
  hudBoosters(); hudCoins(G.save.coins || 0);
  const ds = document.documentElement.style, hk = UI_CFG.HAND_W / UI_CFG.HAND_ART_W;
  ds.setProperty('--lbl-lh', UI_CFG.PANEL_LH);   // межстрочие подписей панелей — одно число с fitFont
  ds.setProperty('--loupe-word', UI_CFG.LOUPE_WORD_PX + 'px'); ds.setProperty('--loupe-pic', UI_CFG.LOUPE_PIC_PX + 'px'); ds.setProperty('--loupe-name', UI_CFG.LOUPE_NAME_PX + 'px'); ds.setProperty('--lring', UI_CFG.LOUPE_RING_PX + 'px');
  ds.setProperty('--alarm-last', UI_CFG.ALARM_LAST_MS + 'ms'); ds.setProperty('--alarm-full', UI_CFG.ALARM_FULL_MS + 'ms'); ds.setProperty('--tray-flash', UI_CFG.TRAY_FLASH_MS + 'ms');
  ds.setProperty('--coin-bounce', UI_CFG.COIN_BOUNCE_MS + 'ms'); ds.setProperty('--pip-pop', UI_CFG.PIP_POP); ds.setProperty('--pip-pop-ms', UI_CFG.PIP_POP_MS + 'ms');
  ds.setProperty('--win-pop0', UI_CFG.WIN_CARD_POP[0]); ds.setProperty('--win-pop1', UI_CFG.WIN_CARD_POP[1]); ds.setProperty('--win-pop-ms', UI_CFG.WIN_CARD_POP_MS + 'ms');
  ds.setProperty('--stk-ms', UI_CFG.STICKER_MS + 'ms'); ds.setProperty('--stk-tilt', UI_CFG.STICKER_TILT_DEG + 'deg');
  ds.setProperty('--win-breathe', UI_CFG.WIN_BREATHE); ds.setProperty('--win-breathe-ms', UI_CFG.WIN_BREATHE_MS + 'ms');
  ds.setProperty('--magnet-swing', UI_CFG.MAGNET_SWING_MS + 'ms'); ds.setProperty('--badge-pop', UI_CFG.BADGE_POP); ds.setProperty('--badge-pop-ms', UI_CFG.BADGE_POP_MS + 'ms');
  ds.setProperty('--map-node', UI_CFG.MAP_NODE_PX + 'px'); ds.setProperty('--hand-w', UI_CFG.HAND_W + 'px'); ds.setProperty('--hand-ring', UI_CFG.HAND_RING_PX + 'px');
  ds.setProperty('--trait-dot', UI_CFG.TRAIT_DOT_PX + 'px'); ds.setProperty('--trait-emo', UI_CFG.TRAIT_EMO_PX + 'px'); ds.setProperty('--trait-gap', UI_CFG.TRAIT_GAP_PX + 'px'); ds.setProperty('--hand-hx', UI_CFG.HAND_TIP[0] * hk + 'px'); ds.setProperty('--hand-hy', UI_CFG.HAND_TIP[1] * hk + 'px');
  let h = '';
    // Старт (версия 13, Андрей 29.11: «только старт игры с уровня, чтобы не давать юзеру шанса выйти»): уровень из сейва (новый игрок —
  // уровень 1 с обучением) собирается за заставкой и открывается сразу, без меню — вход (enterGame: карточка «Новое», если у уровня
  // новая механика; волна падения фигуры, обучение) запускается перед ready, фигура падает, пока гаснет заставка. Меню, магазин,
  // альбом, карта и ежедневный пазл — как раньше: из настроек (QUIT LEVEL → меню, LEVELS) и шапки. Ключ start_from_menu = true —
  // прежний запуск с меню. DEV: #game / #menu / #<экран> в адресе — как раньше.
  const toMenu = h ? h !== 'game' : RC.start_from_menu || labOn();   // сборка лаборатории — со своего списка пробных уровней
  G.save.level = nextPlayable(G.save.level);
  bootStep(0.62, 'chain'); await warmChain(G.save.level);
  try { await texPrep(buildLevel(G.save.level), 'boot', 10); } catch (e) {}   // наклейки уровня из сейва — частями, а не одной задачей в startLevel
  startLevel(G.save.level, true);           // собрать, не открывая игровой экран
  if (toMenu) goto(h || 'menu');
  log('event', 'boot.start', toMenu ? 'menu' : 'level=' + (G.save.level + 1));
  bootStep(0.8, 'level');
  await yieldTask();
  try { if (V.ok && V.renderer.compileAsync) await V.renderer.compileAsync(V.scene, V.cam); } catch (e) {}   // шейдеры собираются параллельно, без остановки потока
  bootStep(0.92, 'shaders');
  if (!toMenu && G.s && G.screen === 'menu') enterGame();   // сразу уровень: вход — с первым кадром под гаснущей заставкой
  requestAnimationFrame(frame);
  await nextFrame(); await nextFrame();    // первый кадр нарисован
  log('event', 'boot', 'levels=' + LEVELS.length);
  if (window.__boot) window.__boot.ready(); // заставка уходит, pfSdk.ready()
  afterReady();
})();
// После ready: шрифт эмодзи, прогрев шейдеров эффектов. Всё в простое и по частям.
async function afterReady(){
  await idleTask();
  try { await loadOwnEmoji(); } catch (e) {}
  if (EMOJI_OWN.on){
    probeEmoji();
    // шрифт пришёл: ещё не начатый уровень (меню, ходов нет, не восстановлен) собираем заново сразу, остальные — со следующего
    if (G.s && !G.demo && !G.built && !G.s.moves && !G.restored && G.screen === 'menu') startLevel(G.save.level, true);
    log('event', 'emoji.late', EMOJI.mode + ' own');
  }
  await idleTask();
  try { await warmUpLater(); } catch (e) {}
}
/* КОНЕЦ ОБОЛОЧКИ-JS */
