// A run of blows: everything you land before he gets his feet back under him, and every combo you carry straight into the next one.
// The first combo opens it. Each one after that ends harder. Stop pressing and he goes down for it; press on and he is still standing when the next one gets there.
export const RANKS = [[6, 'Brutal'], [10, 'Savage'], [15, 'Merciless'], [21, 'Unstoppable'], [28, 'God of the sand']];
export class Spree {
  constructor(m) { this.m = m; this.clear(); }
  clear() { this.hits = this.links = this.dmg = this.t = 0; this.names = []; this.foe = null; this.rank = -1; this.cash = 0; }
  get gap() { return 1.3 + (this.m.tp?.gap || 0); }
  // what one more blow is worth: long runs wear thin, the last blow of a linked combo makes up for it
  worth(end) { const n = this.links; return !n ? 1 : end ? 1 + Math.min(4, n) * (.22 + (this.m.tp?.cash || 0)) : Math.max(.45, .86 - .12 * n); }
  hit(foe, d) { if (this.foe && this.foe !== foe && this.foe.hp > 0 && !this.m.w.group) this.stop(); this.foe = foe; this.hits++; this.dmg += d; this.t = 0; let r = this.rank; while (RANKS[r + 1] && this.hits >= RANKS[r + 1][0]) r++; const up = r > this.rank; this.rank = r; this.m.w.ev('run', this.m, this, up); }
  // the last blow of a combo has landed, and then he goes down for it
  combo(c) { this.links++; this.names.push(c.n); if (this.links > 1) this.m.w.ev('chained', this.m, this, c); }
  floored(all) { if (this.links > (all ? 0 : 1)) { this.cash = 1; this.m.w.ev('cash', this.m, this); } }
  stop(hurt) { if (!this.hits) return; if (!hurt && this.hits >= 5) this.foe?.brain?.mine?.(); /* you have had your turn */ const best = this.m.stats; best.run = Math.max(best.run || 0, this.hits); best.links = Math.max(best.links || 0, this.links); this.m.w.ev('runend', this.m, { hits: this.hits, links: this.links, dmg: this.dmg, rank: this.rank, cash: this.cash, hurt }); this.clear(); }
  tick(dt) { if (this.hits && (this.t += dt) > this.gap) this.stop(); }
}
