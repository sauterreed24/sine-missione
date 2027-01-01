// Writes every spoken line, by voice file, as JSON for speech.py: node speech.mjs > lines.json
import { registerHooks } from 'module';
const root = new URL('../../', import.meta.url);
registerHooks({ resolve(s, c, n) { return s === 'three' ? { url: new URL('vendor/three.module.js', root).href, shortCircuit: true } : n(s, c); } });
globalThis.document ||= { createElement: () => ({ getContext: () => null, style: {} }), baseURI: root.href, querySelector: () => null, addEventListener() { } }; globalThis.window ||= globalThis; globalThis.addEventListener ||= () => { }; globalThis.localStorage ||= { getItem: () => null, setItem() { } }; globalThis.innerWidth ||= 1280; globalThis.innerHeight ||= 720; globalThis.matchMedia ||= () => ({ matches: false, addEventListener() { } });
const { script } = await import(new URL('src/speech.js', root).href);
const { scenes } = await import(new URL('src/speech.js', root).href), { SCENES } = await import(new URL('src/story.js', root).href), { TOUR } = await import(new URL('src/data.js', root).href);
const all = script(), more = scenes(SCENES, ([c, k]) => TOUR.find(x => x.id === c).foes[k].name); for (const f in more) { const o = all[f] ||= { tm: more[f].tm, L: {}, K: {} }; o.K = { ...more[f].K, ...o.K }; Object.assign(o.L, more[f].L); }
process.stdout.write(JSON.stringify(all));
