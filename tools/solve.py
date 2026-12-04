"""Level solver: plays every level with the real game code and searches for a way to the hoop.

Usage:  python tools/solve.py [first_level] [last_level]      (1-based, default: all)
Needs:  pip install playwright && playwright install chromium

It opens index.html?solver (which exposes a small test hook) and searches in two layers:
  outer: which bodies are lying where (one node per pad layout, grouped by number of pops)
  inner: everywhere the ball can get to in one life with that layout (move left/right/none
         x bounce high/low/normal, in 0.2 s chunks); every place it can pop or die from
         gives a new pad layout for the outer layer.
A solution is then replayed from a fresh level load to make sure it really clears it.
"""
import sys, time, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / "index.html").as_uri() + "?solver"

SOLVER = r"""
([idx, extra, innerCap, layerCap, stepN]) => {
  const bb = window.__bb;
  bb.load(idx);
  const i0 = bb.info();
  const par = i0.par, ex = (i0.exit.c + 0.5) * 32, ey = (i0.exit.r + 0.5) * 32;
  const maxPops = par + extra;
  const cfgKey = s => s.pads.map(p => p[0]).sort((a, b) => a - b).join(',') + '|' + (s.gateOpen ? 1 : 0);
  const bKey = b => [Math.round(b.x / 6), Math.round(b.y / 8), Math.round(b.vy / 110), Math.round(b.vx / 70)].join('|');
  const moves = [];
  for (const h of [-1, 0, 1]) for (const v of [-1, 0, 1]) moves.push([h, v]);

  // after a death: wait (no input) until the ball is back and nothing is falling
  const settle = () => {
    for (let k = 1; k <= 900; k++) {
      const st = bb.step(0, 0, 0, 1);
      if (st !== 'play') return [st, k];
      const f = bb.info();
      if (f.alive && f.nf === 0) return ['play', k];
    }
    return ['stuck', 900];
  };

  // explore one life from a fresh respawn
  const life = (start, path, canPop) => {
    const startKey = cfgKey(start);
    const seen = new Set([bKey(start.ball)]);
    const heap = [];
    const hpush = n => { heap.push(n); let i = heap.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (heap[j].f <= heap[i].f) break; [heap[j], heap[i]] = [heap[i], heap[j]]; i = j; } };
    const hpop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l].f < heap[m].f) m = l; if (r < heap.length && heap[r].f < heap[m].f) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    const fOf = (b, d) => Math.hypot(b.x - ex, (b.y - ey) * 1.3) / 230 + d * 0.04;
    hpush({ s: start, p: path, d: 0, f: fOf(start.ball, 0) });
    let expanded = 0;
    const popped = new Set(), kids = new Map();
    let best = 1e9;
    const addKid = (p) => {
      const c = bb.snap();
      const k = cfgKey(c);
      if (k !== startKey && !kids.has(k)) kids.set(k, { s: c, p, best: 1e9 });
    };
    while (heap.length && expanded < innerCap) {
      const { s, p, d } = hpop();
      expanded++;
      if (canPop && s.ball.age > 0.15) {
        const pk = Math.floor(s.ball.x / 32) + ',' + Math.floor(s.ball.y / 32);
        if (!popped.has(pk)) {
          popped.add(pk);
          bb.restore(s);
          bb.step(0, 0, 1, 0);
          const [st, k] = settle();
          const np = p.concat([[0, 0, 1, 0], [0, 0, 0, k]]);
          if (st === 'clear') return { win: np };
          if (st === 'play') addKid(np);
        }
      }
      for (const [h, v] of moves) {
        bb.restore(s);
        const st = bb.step(h, v, 0, stepN);
        const np = p.concat([[h, v, 0, stepN]]);
        if (st === 'clear') return { win: np };
        const f = bb.info();
        if (!f.alive) {
          if (canPop) {
            const [st2, k] = settle();
            const np2 = np.concat([[0, 0, 0, k]]);
            if (st2 === 'clear') return { win: np2 };
            if (st2 === 'play') addKid(np2);
          }
          continue;
        }
        const ns = bb.snap();
        const key = bKey(ns.ball);
        if (seen.has(key)) continue;
        seen.add(key);
        best = Math.min(best, Math.hypot(f.x - ex, (f.y - ey) * 1.3));
        hpush({ s: ns, p: np, d: d + 1, f: fOf(ns.ball, d + 1) });
      }
    }
    return { best, kids: [...kids.values()], n: expanded };
  };

  const t0 = Date.now();
  const done = new Set();
  let layer = [{ s: bb.snap(), p: [], best: 0 }];
  done.add(cfgKey(layer[0].s));
  let lives = 0;
  for (let pops = 0; pops <= maxPops && layer.length; pops++) {
    let next = [];
    for (const node of layer) {
      const r = life(node.s, node.p, pops < maxPops);
      lives++;
      if (r.win) return { ok: true, par, pops: r.win.filter(a => a[2]).length, path: r.win, lives, ms: Date.now() - t0 };
      for (const kid of r.kids) {
        const k = cfgKey(kid.s);
        if (done.has(k)) continue;
        done.add(k);
        kid.best = r.best;
        next.push(kid);
      }
    }
    // keep the most promising layouts (children of lives that got closest to the hoop)
    next.sort((a, b) => a.best - b.best);
    layer = next.slice(0, layerCap);
  }
  return { ok: false, par, lives, ms: Date.now() - t0 };
}
"""

REPLAY = r"""
([idx, path]) => {
  const bb = window.__bb;
  bb.load(idx);
  let st = 'play';
  for (const [h, v, pop, n] of path) { st = bb.step(h, v, pop, n); if (st !== 'play') break; }
  return { st, deaths: bb.info().deaths };
}
"""


def main():
    first = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(URL)
        pg.wait_for_function("window.__bb")
        n = pg.evaluate("(__bb.load(0), __bb.info().levels)")
        last = int(sys.argv[2]) if len(sys.argv) > 2 else n
        bad = 0
        for i in range(first - 1, last):
            name = pg.evaluate(f"LEVELS[{i}].name.en")
            r = pg.evaluate(SOLVER, [i, 2, 6000, 120, 24])
            if r["ok"]:
                rep = pg.evaluate(REPLAY, [i, r["path"]])
                ok = rep["st"] == "clear"
                secs = sum(a[3] for a in r["path"]) / 120
                tag = "SOLVED " if ok else "REPLAY FAILED"
                if not ok: bad += 1
                warn = "  <-- more pops than par" if r["pops"] > r["par"] else ""
                print(f"level {i + 1:2d} {name:22s} {tag} pops {r['pops']} (par {r['par']}), {secs:.1f}s of play, {r['lives']} lives searched, {r['ms'] / 1000:.0f}s{warn}", flush=True)
            else:
                bad += 1
                print(f"level {i + 1:2d} {name:22s} NOT FOUND (par {r['par']}, {r['lives']} lives searched, {r['ms'] / 1000:.0f}s)", flush=True)
        if errs: print("page errors:", errs)
        b.close()
        sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
