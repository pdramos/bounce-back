// 30x17 tiles each.
//  #  wall/floor  ~  spilled punch (kills your bounce)
//  ^  thumbtacks  v  ceiling thumbtacks
//  B  button      G  shutter (opens when every button has a body on it)
//  S  spawn       E  hoop (exit)
//
// theme = which spot in town the level is drawn as (see THEMES in game.js)
//
// par = how many pops a clean run needs

const FULL = '##############################';
const OPEN = '#............................#';
const rep = (row, n) => Array(n).fill(row);

const LEVELS = [
  {
    name: { en: 'Huss', pt: 'Huss' },
    theme: 'dusk',
    par: 0,
    map: [
      FULL,
      ...rep(OPEN, 10),
      '#.........................E..#',
      '#.S................###########',
      '#..........###.....###########',
      '#.....###..###.....###########',
      FULL,
      FULL,
    ],
    hints: [
      { c: 2, r: 3, en: '← → to dribble. real ones never stop bouncing.', pt: '← → pra driblar. quem treina nunca para de quicar.' },
      { c: 11, r: 6, en: 'hold ↑ for a big HUSS', pt: 'segure ↑ pra um HUSS grande' },
      { c: 11, r: 7, en: '(and ↓ for a tiny one)', pt: '(e ↓ pra um huss pequeno)' },
    ],
  },
  {
    name: { en: 'Huss Huss', pt: 'Huss Huss' },
    theme: 'street',
    par: 1,
    map: [
      FULL,
      ...rep(OPEN, 9),
      '#.............##.............#',
      '#.............##.............#',
      '#..S..........##.............#',
      '#.............##.............#',
      '#.............##.........E...#',
      FULL,
      FULL,
    ],
    hints: [
      { c: 2, r: 3, en: 'wall too tall? press X to pop. (almost.)', pt: 'parede alta demais? aperte X pra estourar. (almost.)' },
      { c: 2, r: 4, en: 'the flat old ball stays put.', pt: 'a bola murcha fica lá.' },
      { c: 5, r: 7, en: 'pop right by the wall, then huss off yourself.', pt: 'estoure colado na parede e dê um huss em você mesmo.' },
    ],
  },
  {
    name: { en: 'Huss Huss Huss', pt: 'Huss Huss Huss' },
    theme: 'court',
    par: 2,
    map: [
      FULL,
      ...rep(OPEN, 8),
      '#..............##............#',
      '#..............##............#',
      '#..............##............#',
      '#..S...........##............#',
      '#..............##............#',
      '#..............##........E...#',
      FULL,
      FULL,
    ],
    hints: [
      { c: 2, r: 3, en: 'everyone is at the party. you are at the court.', pt: 'todo mundo tá na festa. você tá na quadra.' },
      { c: 2, r: 4, en: 'one ball is not enough. pop on top of an old you.', pt: 'uma bola não basta. estoure em cima de uma antiga.' },
    ],
  },
  {
    name: { en: 'In This Town', pt: 'Nesta Cidade' },
    theme: 'main',
    par: 2,
    map: [
      FULL,
      ...rep(OPEN, 11),
      '#.S..........................#',
      OPEN,
      '#......^^^^^^^^^^^^.......E..#',
      FULL,
      FULL,
    ],
    hints: [
      { c: 2, r: 3, en: 'in this town they leave thumbtacks everywhere.', pt: 'nesta cidade deixam tachinha em todo lugar.' },
      { c: 2, r: 4, en: 'every flat ball paves the way.', pt: 'cada bola murcha abre caminho.' },
    ],
  },
  {
    name: { en: 'Everybody Goes Out', pt: 'Todo Mundo Sai' },
    theme: 'club',
    par: 1,
    map: [
      FULL,
      ...rep(OPEN, 8),
      '#.S..........................#',
      '#####.....................E..#',
      '#####..................#######',
      '#####..................#######',
      '#####..................#######',
      '#####~~~~~~~~~~~~~~~~~~#######',
      FULL,
      FULL,
    ],
    hints: [
      { c: 2, r: 3, en: 'spilled party punch eats your bounce.', pt: 'ponche de festa derramado come seu quique.' },
      { c: 2, r: 4, en: 'whatever sinks in makes a fine springboard.', pt: 'o que afunda vira um bom trampolim.' },
      { c: 9, r: 6, en: 'stuck? R starts over.', pt: 'preso? R recomeça.' },
    ],
  },
  {
    name: { en: 'Partying', pt: 'Pra Festa' },
    theme: 'door',
    par: 1,
    map: [
      FULL,
      ...rep('#..................#.........#', 9),
      '#..................G.........#',
      '#..................G.........#',
      '#..S...............G.........#',
      '#..................G.........#',
      '#..................G.....E...#',
      '#########B####################',
      FULL,
    ],
    hints: [
      { c: 2, r: 3, en: 'the party button needs weight.', pt: 'o botão da festa precisa de peso.' },
      { c: 2, r: 4, en: 'guess whose.', pt: 'adivinha de quem.' },
    ],
  },
  {
    name: { en: 'Except Me', pt: 'Menos Eu' },
    theme: 'disco',
    par: 3,
    map: [
      FULL,
      ...rep('#....########................#', 8),
      '#....########...##...........#',
      '#....########...##...........#',
      '#....vvvvvvvv...##...........#',
      '#.S.............##...........#',
      '#...............##...........#',
      '#............^^^##.......E...#',
      FULL,
      FULL,
    ],
    hints: [
      { c: 13.5, r: 2, en: 'party decorations full of pins. easy on the ↑.', pt: 'decoração cheia de tachinha. pega leve no ↑.' },
    ],
  },
  {
    name: { en: 'No Talents', pt: 'Sem Talento' },
    theme: 'gym',
    par: 3,
    map: [
      FULL,
      ...rep('#....................#.......#', 9),
      '#...........##B#.....G.......#',
      '#...........####.....G.......#',
      '#.S.........####.....G.......#',
      '#...........####.....G.......#',
      '#...........####.....G...E...#',
      '#####B########################',
      FULL,
    ],
    hints: [
      { c: 2, r: 3, en: 'they have no talents. you have two buttons.', pt: 'eles não têm talento. você tem dois botões.' },
    ],
  },
  {
    name: { en: 'While They Party', pt: 'Enquanto Festejam' },
    theme: 'roof',
    par: 3,
    map: [
      FULL,
      OPEN,
      OPEN,
      '#.........................E..#',
      ...rep('#.................############', 6),
      '#.........###~~~##############',
      '#.........####################',
      '#.S.......####################',
      '#.........####################',
      '#.........####################',
      FULL,
      FULL,
    ],
    hints: [
      { c: 2, r: 3, en: 'while they party, you climb. old balls make good stairs.', pt: 'enquanto eles festejam, você sobe. bolas velhas são escadas.' },
    ],
  },
  {
    name: { en: 'Bounce Back', pt: 'Volta por Cima' },
    theme: 'party',
    par: 3,
    map: [
      FULL,
      ...rep('#........................#...#', 9),
      '#........................G...#',
      '#.................##.....G...#',
      '#.S...............##.....G...#',
      '#.................##.....G...#',
      '#....^^^^^^^......##.....G.E.#',
      '############~~~~~~####B#######',
      FULL,
    ],
    hints: [
      { c: 2, r: 3, en: 'huss huss huss. all of it at once.', pt: 'huss huss huss. tudo junto agora.' },
    ],
  },
];
