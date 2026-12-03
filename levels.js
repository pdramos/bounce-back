// 30x17 tiles each.
//  #  rock        ~  mud (kills your bounce)
//  ^  spikes      v  ceiling spikes
//  B  plate       G  gate (opens when every plate has a body on it)
//  S  spawn       E  exit
//
// par = how many pops a clean run needs

const FULL = '##############################';
const OPEN = '#............................#';
const rep = (row, n) => Array(n).fill(row);

const LEVELS = [
  {
    name: { en: 'Boing', pt: 'Boing' },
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
      { c: 2, r: 3, en: '← → to steer. you never stop bouncing.', pt: '← → pra guiar. você nunca para de quicar.' },
      { c: 11, r: 6, en: 'hold ↑ for a bigger bounce', pt: 'segure ↑ pra quicar mais alto' },
      { c: 11, r: 7, en: '(and ↓ for a smaller one)', pt: '(e ↓ pra quicar mais baixo)' },
    ],
  },
  {
    name: { en: 'Pop!', pt: 'Pop!' },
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
      { c: 2, r: 3, en: 'too tall? press X to pop.', pt: 'alto demais? aperte X pra estourar.' },
      { c: 2, r: 4, en: 'whatever is left of you stays put.', pt: 'o que sobra de você fica lá.' },
      { c: 5, r: 7, en: 'pop right next to the wall, then bounce on yourself.', pt: 'estoure colado na parede e quique em você mesmo.' },
    ],
  },
  {
    name: { en: 'Stack', pt: 'Pilha' },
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
      { c: 2, r: 3, en: 'one of you is not enough.', pt: 'um de você não basta.' },
      { c: 2, r: 4, en: 'pop on top of an old you.', pt: 'estoure em cima de um você antigo.' },
    ],
  },
  {
    name: { en: 'Pave the Way', pt: 'Abrindo Caminho' },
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
      { c: 2, r: 3, en: 'spikes hurt. not for long, though.', pt: 'espinho dói. mas passa.' },
      { c: 2, r: 4, en: 'every fall paves the way.', pt: 'cada queda abre caminho.' },
    ],
  },
  {
    name: { en: 'Sinking Feeling', pt: 'Atolado' },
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
      { c: 2, r: 3, en: 'mud eats your bounce.', pt: 'a lama come o seu quique.' },
      { c: 2, r: 4, en: 'whatever sinks in it makes a fine springboard.', pt: 'o que afunda nela vira um bom trampolim.' },
      { c: 9, r: 6, en: 'stuck? R starts over.', pt: 'preso? R recomeça.' },
    ],
  },
  {
    name: { en: 'Hold the Door', pt: 'Segura a Porta' },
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
      { c: 2, r: 3, en: 'plates need weight.', pt: 'botão precisa de peso.' },
      { c: 2, r: 4, en: 'guess whose.', pt: 'adivinha de quem.' },
    ],
  },
  {
    name: { en: 'Watch Your Head', pt: 'Olha a Cabeça' },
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
      { c: 13.5, r: 2, en: 'easy on the ↑ under those spikes.', pt: 'pega leve no ↑ embaixo dos espinhos.' },
    ],
  },
  {
    name: { en: 'Two Plates', pt: 'Dois Botões' },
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
      { c: 2, r: 3, en: 'two plates, one door.', pt: 'dois botões, uma porta.' },
    ],
  },
  {
    name: { en: 'Up and Up', pt: 'Sobe, Sobe' },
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
      { c: 2, r: 3, en: 'old yous make good stairs.', pt: 'vocês antigos são ótimas escadas.' },
    ],
  },
  {
    name: { en: 'Bounce Back', pt: 'Volta por Cima' },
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
      { c: 2, r: 3, en: 'all of it at once. no rush.', pt: 'tudo junto agora. sem pressa.' },
    ],
  },
];
