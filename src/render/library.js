// Library of glTF models made for the game (assets/models/*.glb).
// Each file is loaded once as a hidden template; `place()` makes an independent copy.
import { addCaster } from './geo.js';

export const MODEL_FILES = [
  'werkzeug_loeffel', 'werkzeug_kinderschaufel', 'werkzeug_gartenschaufel', 'werkzeug_schaufel', 'werkzeug_spaten', 'werkzeug_spitzhacke',
  'eimer_klein', 'eimer_gross',
  'bauteil_leiter', 'bauteil_stuetze', 'bauteil_baustrahler',
  'deko_palette', 'deko_holzkiste', 'deko_sack', 'deko_sackstapel', 'deko_fass', 'deko_werkbank', 'deko_bauzaun', 'deko_plattformwaage',
];

const TPL = {};
export const hasModel = (name) => !!TPL[name];

export async function loadModelLibrary(scene) {
  await Promise.all(MODEL_FILES.map(async (name) => {
    try {
      const res = await BABYLON.SceneLoader.ImportMeshAsync('', 'assets/models/', name + '.glb', scene);
      const root = res.meshes[0];
      for (const m of res.meshes) { m.isPickable = false; m.receiveShadows = true; }
      root.setEnabled(false);
      TPL[name] = root;
    } catch (e) { console.warn('model failed', name, e); }
  }));
}

// Copy of a model. Returns { root, nodes } where nodes maps glTF node names (Grip, Tip, Head, …) to the copies.
// opts: parent, cast (shadow caster, default true), material (override every material, e.g. build-mode ghost)
export function place(name, scene, opts = {}) {
  const tpl = TPL[name];
  if (!tpl) return null;
  const nodes = {};
  tpl.setEnabled(true);
  const root = tpl.instantiateHierarchy(opts.parent || null, { doNotInstantiate: true }, (src, clone) => {
    // glTF loader names primitives "Name_primitive0"; keep the plain node name for lookups
    clone.name = src.name;
    if (!nodes[src.name]) nodes[src.name] = clone;
  });
  tpl.setEnabled(false);
  root.setEnabled(true);
  const meshes = root.getChildMeshes(false);
  for (const m of meshes) {
    m.isPickable = false; m.receiveShadows = true;
    if (opts.material) m.material = opts.material;
    if (opts.cast !== false && !opts.material) addCaster(m);
  }
  return { root, nodes, meshes };
}

// Position of a node inside a placed copy (grip/anchor points), in the space of the copy's parent node.
export function localPoint(copy, nodeName) {
  const n = copy.nodes[nodeName]; if (!n) return null;
  const ref = copy.root.parent;
  if (!ref) { n.computeWorldMatrix(true); return n.getAbsolutePosition().clone(); }
  ref.computeWorldMatrix(true);
  const inv = ref.getWorldMatrix().clone().invert();
  n.computeWorldMatrix(true);
  return BABYLON.Vector3.TransformCoordinates(n.getAbsolutePosition(), inv);
}
