// Down to the Core – entry point (Babylon.js, browser). Wires world, player, UI and game state.
import { boxRow } from './game/aufgabenzeile.js';
import { wallAim, wallAct } from './game/wand.js';
import { WandViews } from './render/wand.js';
import { Karre, HOLD } from './player/karre.js';
import { tipSide } from './game/kippen.js';
import { HIT } from './game/hitbox.js';
import { headLeft } from './game/ausbau.js';
import { kranCap } from './game/kran.js';
import { RARITY } from './data/fundstuecke.js';
import { makeGenerator, LAYOUT, setPropertyLevel } from './world/generator.js';
import { VoxelGrid } from './world/voxel.js';
import { TerrainRenderer } from './world/terrain.js';
import { inShop, buildWorldBuildings } from './world/buildings.js';
import { buildNature, loadFern } from './world/nature.js';
import { openSky, underground, needsLamp } from './render/himmel.js';
import { initMaterials, M, canvasTexture, setSigns } from './render/materials.js';
import { setWearQuality } from './render/wear.js';
import { loadBarrowModels } from './render/models.js';
import { makeMotes } from './render/staub.js';
import { loadHands } from './render/hand.js';
import { loadModelLibrary } from './render/library.js';
import { Logistics, loadSum, LOGI, RAEUMER, BECHER_PICK, ports, capOf, SMELT, BARS } from './game/logistics.js';
import { POWER, sunAt, sunAngle, BATT, isBatt, chargeOf } from './game/power.js';
import { makeNightSky } from './render/nacht.js';
import { updateMachineSounds, liftLoudness } from './core/maschinenton.js';
import { VERSION, BUILD_TIME } from './version.js';
import { initGeo } from './render/geo.js';
import * as TX from './render/textures.js';
import { buildCharacter, animate, setTool, setBucket, updateBucket, startDig } from './player/character.js';
import { Controller, BARROW_LIFT } from './player/controller.js';
import { loadSkinned, SkinnedRig } from './player/skinned.js';
import { ShoulderCamera } from './player/camera.js';
import { ViewModel, toolKind } from './player/viewmodel.js';
import { DigShake } from './player/ruck.js';
import { Input } from './core/input.js';
import { initAudio, sfx, setVolume, setSfx, setMusic, setAmbience, setLiftHum, setGenHum, sfxOut, setRain, thunder } from './core/audio.js';
import { makeSradFx, nightOf } from './render/sradfx.js';
import { makeFraeseFx } from './render/fraesefx.js';
import { loadDriver } from './render/fahrer.js';
import { makeShadowFilter, takeTurns } from './render/schatten.js';
import { skipDarkLights, drawOrder, drawFrom } from './render/spar.js';
import { LOOK, lookAt, keepRidges, quietSet } from './render/licht.js';
import { weatherAt, CLEAR } from './game/wetter.js';
import { Wasser, soak } from './game/wasser.js';
import { PoolViews } from './render/pfuetzen.js';
import { makeWeather, makeMachineDust, nassHaze, greyLook, underRoof } from './render/wetter.js';
import { boardDeck, nearLadder } from './render/sraddeck.js';
import { findClimb, climbDown, CLIMB } from './game/ladderclimb.js';
import { barrowInCage, inCage, atLanding, sendCage, tickCages, cageY, shaftFloors } from './game/schacht.js';
import { moveSite } from './game/umzug.js';
import { Game, newState, normalizeState, prestigeState } from './game/game.js';
import { ShopDoor } from './game/ladentuer.js';
import { shopFloors, nearShopFloor } from './world/laden.js';
import { scaleFloors, nearScale, onScale } from './world/waage.js';
import { nightLine, boardData, boardKey, scaleOffer, matList } from './game/tafel.js';
import { findLoose, looseLoad, takeLoose } from './world/lose.js';
import { addSplit, addTime, dropTime, timesBoard, hms, diffText } from './game/zeit.js';
import { loadBest, saveBest } from './core/bestzeiten.js';
import { TIMES_POS } from './render/zeittafel.js';
import { carve, pitDepth, isSrad, liftSpot, liftEnds, liftPath, safeSpot } from './game/srad.js';
import { migrateLocal, listSlots, loadSlot, saveSlot, restoreCopy, keepSaves, deleteSlot, exportSlot, importFile, lastSlot, SLOTS } from './core/storage.js';
import { partImg } from './ui/tablet.js';
import { itemPrice, TOOLS, MATERIALS, PLACEABLES, CONTAINERS, regionAt, REGIONS, LOOSE, toolScoops } from './data/catalog.js';
import { Builder } from './game/building.js';
import { Rails, railLoad, capOfCart, trackFloors, pushGrip, pushStep } from './game/rails.js';
import { wayName } from './game/weichen.js';
import { BARROW } from './render/models.js';
const PLACEABLE_NAME = (id) => PLACEABLES.find((x) => x.id === id).name;
import { OreScan, SCAN } from './render/scan.js';
import { collectIssues, gridSummary, atRails } from './game/overview.js';
import { hintFor, beltShort, slowWay, powerWhy, soleWarn, sieveWaste } from './game/hinweise.js';
import { THROUGH, zoneAt, canMove } from './game/bauregeln.js';
import { ringScale } from './render/markierung.js';
import { DEMAND } from './game/power.js';
import { canRest, Rest } from './game/ruhe.js';
import { stonesAt, spread, near as near3 } from './game/steine.js';
import { StoneViews } from './render/steine.js';
import { FundViews } from './render/funde.js';
import { findsFor } from './game/funde.js';
import { FUNDE, FUND } from './data/funde.js';
import { makeStopWatch } from './game/meldung.js';
import { TIPS } from './data/tips.js';
import { ContainerViews, ToolViews, loadMat } from './game/containers.js';
import { splitPrompt, applyZoom } from './ui/anzeige.js';
import { SLOTS as PLACES, CHEST_REACH, PICK_REACH, slotView, wheelSlot } from './game/inventar.js';
import { coverCache, coverKey } from './world/bewuchs.js';
import { HeapViews } from './render/haufen.js';
import { palletNear, palletSpot, barsIn, PAL } from './game/palette.js';
import { Resolution, Meter, reportLines } from './render/aufloesung.js';
import { rayHeaps, heapDominant } from './game/haufen.js';
import { UI, eur, kg as fmtKg, wareInfo } from './ui/ui.js';
import { Phone } from './game/anruf.js';
import { CALLER } from './data/anrufe.js';
import { openCall, ringCard, callFrame } from './ui/anruf.js';
import { AnrufHand } from './player/anrufhand.js';
import { taskPic } from './ui/tablet.js';
import { setKeyResolver, t, tn, setLang } from './ui/i18n.js';

const V3 = (x, y, z) => new BABYLON.Vector3(x, y, z);
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

// ---------- settings & saves ----------
function loadSettings() {
  const d = { v: 3, sens: 1, invertY: false, dynRes: true, shadows: true, quality: 'hoch', volume: 0.6, showFps: true, tutorial: true, lang: 'de', tips: true, view: 'fp', fov: 60, padSens: 1, padDead: 0.18, sfx: true, music: true, shake: !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) };
  try {
    const o = JSON.parse(localStorage.getItem('dttc_settings') || '{}');
    if (!o.v) { delete o.quality; } // v0.1 defaulted to 'ultra' (too slow) -> new default 'hoch'
    Object.assign(d, o, { v: 3 });
  } catch (e) { /* ignore */ }
  d.save = () => { try { const { save, ...rest } = d; localStorage.setItem('dttc_settings', JSON.stringify(rest)); } catch (e) { /* ignore */ } };
  return d;
}
let slot = 1; // save slot of the running game
const K = (action) => input.key(action); // label of the key bound to an action
const QUALITY = {
  ultra: { scale: () => 1 / Math.min(devicePixelRatio || 1, 1.5), shadow: 4096, cascades: 4, ssao: true, pcf: 'HIGH', minScale: 0.67 },
  hoch: { scale: () => 1, shadow: 2048, cascades: 3, ssao: true, pcf: 'MEDIUM', minScale: 1 }, // 0.5.107: SSAO + 3 cascades on „Hoch“ (Julian: down to ~30 FPS is fine)
  mittel: { scale: () => 1.25, shadow: 2048, cascades: 2, ssao: false, pcf: 'MEDIUM', minScale: 1.25 },
  niedrig: { scale: () => 1.6, shadow: 1024, cascades: 2, ssao: false, pcf: 'LOW', minScale: 1.6, far: 45, lean: true },
};

const settings = loadSettings();
// controller (0.5.117): menus are driven by the D-pad/stick, toast when a pad is found
setTimeout(() => { input.settings = settings; input.uiNav = (a) => ui.padNav(a); input.onPad = (id, on) => ui.toast(on ? (settings.lang === 'en' ? 'Controller connected – press A' : 'Controller verbunden – A drücken') : (settings.lang === 'en' ? 'Controller disconnected' : 'Controller getrennt'), on ? 'good' : 'bad'); }, 0);
const DEV = /[?&]dev\b/.test(location.search);
let devStamina = false;
const best = loadBest(); // best times of all runs on this computer (0.5.283)
setLang(settings.lang);
const canvas = document.getElementById('c');
const ui = new UI(document.getElementById('ui'), settings); ui.dev = /[?&]dev\b/.test(location.search);
const input = new Input(canvas);
input.lang = settings.lang;
setKeyResolver((a) => input.key(a));
const loading = document.getElementById('loading');
{ const v = document.getElementById('version'); if (v) v.textContent = `v${VERSION} · ${BUILD_TIME}`; }
let quietLoad = false; // 0.5.116: the menu world loads in the background without the loading screen
const setLoading = (msg, p) => { if (quietLoad) return; loading.classList.remove('hidden'); loading.querySelector('.msg').textContent = msg; loading.querySelector('i').style.width = (p * 100) + '%'; };
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

if (!window.BABYLON) throw new Error('Babylon.js nicht geladen');
// no edge smoothing of the canvas itself: the picture is drawn into the effects' own buffer (smoothed there), the canvas only gets the finished picture (0.5.310)
const engine = new BABYLON.Engine(canvas, false, { stencil: true, powerPreference: 'high-performance', antialias: false }, true);
addEventListener('resize', () => { engine.resize(); applyZoom(settings.uiScale); }); applyZoom(settings.uiScale);
if (engine.webGLVersion < 2) window.__dttcError && window.__dttcError(t('noWebGL'));
loading.classList.add('hidden');

let G = null; // running game context
let menuMode = false, menuJob = null, menuAng = 0; // 0.5.116: the last save runs behind the main menu (camera circles the property)
async function buildMenuWorld(n) {
  if (settings.menuWorld === false || G || menuJob) return;
  const sv = await loadSlot(n).catch(() => null); if (!sv || G || menuJob) return;
  slot = n; quietLoad = true;
  menuJob = (async () => {
    try { const g = await buildGame(sv); g.menu = true; g.slot = n; G = g; menuMode = true; ui.showHUD(false); } catch (e) { console.warn('menu world failed', e); }
    finally { quietLoad = false; menuJob = null; }
  })();
}
async function waitMenuWorld() { if (menuJob) { quietLoad = false; setLoading(settings.lang === 'en' ? 'Loading world …' : 'Lade Welt …', 0.95); await menuJob; loading.classList.add('hidden'); } }
function dropMenuWorld() { if (G && G.menu) { G.dispose(); G = null; menuMode = false; } }

async function showStartMenu() {
  ui.showHUD(false);
  try { await migrateLocal(); } catch (e) { /* ignore */ }
  let slots = [];
  try { slots = await listSlots(); } catch (e) { console.warn('IndexedDB nicht verfügbar', e); slots = new Array(SLOTS).fill(null); }
  const load = async (n) => {
    await waitMenuWorld();
    if (G && G.menu && G.slot === n) { menuMode = false; G.menu = false; slot = n; loading.classList.add('hidden'); ui.showHUD(true); requestPlay(); return; }
    const s = await loadSlot(n); if (!s) return; if (s.fromCopy) setTimeout(() => ui.toast(t('copyUsed'), 'bad', 9000), 4000); startGame(s, n);
  };
  const lastOk0 = () => (slots[lastSlot() - 1] ? lastSlot() : slots.findIndex(Boolean) + 1);
  ui.showStart(slots, lastSlot(), {
    load,
    newGame: (n, name) => startGame(newState((Math.random() * 2 ** 31) >>> 0, name), n),
    del: async (n) => { await waitMenuWorld(); dropMenuWorld(); await deleteSlot(n); showStartMenu(); },
    exp: (n) => exportSlot(n),
    copy: async (n) => { await waitMenuWorld(); dropMenuWorld(); const ok = await restoreCopy(n).catch(() => false); if (ok) ui.toast(t('copyBack'), 'good'); showStartMenu(); },
    input,
    achOf: async (n) => { const sv = await loadSlot(n); return (sv && sv.meta && sv.meta.ach) || {}; },
    settingsChanged: (k) => { if (k === 'menuWorld') { if (settings.menuWorld === false) { if (!menuJob) dropMenuWorld(); } else if (lastOk0()) buildMenuWorld(lastOk0()); } if (k === 'volume') { try { setVolume(settings.volume); } catch (e) { /* audio not started yet */ } } if (k === 'sfx') setSfx(settings.sfx !== false); if (k === 'music') setMusic(settings.music !== false); if (k === 'shadows' && G && G.setShadows) G.setShadows(settings.shadows !== false); },
    quit: () => { try { window.close(); } catch (e) { /* ignore */ } ui.toast(settings.lang === 'en' ? 'You can close this tab now.' : 'Du kannst diesen Tab jetzt schließen.'); },
    imp: async (file, n) => { await waitMenuWorld(); dropMenuWorld(); try { await importFile(file, n); ui.toast(t('imported'), 'good'); } catch (e) { ui.toast(t('importFailed'), 'bad'); } showStartMenu(); },
  });
  if (lastOk0()) buildMenuWorld(lastOk0());
}
showStartMenu();

async function startGame(state, n = slot) {
  slot = n; keepSaves();
  await waitMenuWorld();
  if (G) { G.dispose(); G = null; menuMode = false; }
  setLoading(t('newGame') === 'Neues Spiel' ? 'Erzeuge Welt …' : 'Generating world …', 0.1);
  await nextFrame();
  G = await buildGame(state);
  loading.classList.add('hidden');
  ui.showHUD(true);
  requestPlay();
}

function requestPlay() {
  ui.showClickToPlay(() => { ui.close(); setSfx(settings.sfx !== false); setMusic(settings.music !== false); initAudio(); setVolume(settings.volume); input.lock(); });
}

async function buildGame(state) {
  normalizeState(state);
  const q = QUALITY[settings.quality] || QUALITY.hoch;
  engine.setHardwareScalingLevel(q.scale());
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.62, 0.74, 0.88, 1);
  scene.fogMode = BABYLON.Scene.FOGMODE_EXP2; scene.fogDensity = LOOK.fog; scene.fogColor = new BABYLON.Color3(0.68, 0.77, 0.86);
  scene.skipPointerMovePicking = true;
  { const st = BABYLON.ShaderStore || (BABYLON.Effect && { IncludesShadersStore: BABYLON.Effect.IncludesShadersStore }); skipDarkLights(st); keepRidges(st); nassHaze(st); } try { scene.setRenderingOrder(0, drawOrder); } catch (e) { /* only a saving */ }

  // lights & shadows
  const sun = new BABYLON.DirectionalLight('sun', V3(-0.5, -1, 0.3), scene);
  sun.position = V3(150, 250, -100); sun.intensity = 3; sun.shadowEnabled = settings.shadows !== false;
  const hemi = new BABYLON.HemisphericLight('hemi', V3(0, 1, 0), scene);
  hemi.intensity = 0.3; hemi.diffuse = new BABYLON.Color3(...LOOK.sky); hemi.groundColor = new BABYLON.Color3(0.25, 0.22, 0.18);
  let shadow = null;
  try {
    if (engine.webGLVersion >= 2) {
      shadow = new BABYLON.CascadedShadowGenerator(q.shadow, sun);
      shadow.numCascades = q.cascades; shadow.lambda = 0.85; shadow.shadowMaxZ = q.cascades >= 3 ? 130 : q.far || 95; shadow.stabilizeCascades = true;
      shadow.cascadeBlendPercentage = 0.08; shadow.usePercentageCloserFiltering = true; shadow.filteringQuality = BABYLON.ShadowGenerator['QUALITY_' + q.pcf];
      shadow.bias = 0.004; shadow.normalBias = 0.02; shadow.depthClamp = true;
    }
  } catch (e) { console.warn('CSM failed', e); shadow = null; }
  if (!shadow) {
    shadow = new BABYLON.ShadowGenerator(2048, sun);
    shadow.usePercentageCloserFiltering = true; shadow.bias = 0.002; sun.autoUpdateExtends = true;
  }

  setLoading('Materialien …', 0.2); await nextFrame();
  setWearQuality(settings.quality); initMaterials(scene); initGeo(scene, shadow);
  setLoading('Gelände …', 0.35); await nextFrame();
  setPropertyLevel(['grund3', 'grund2', 'grund1'].reduce((lv, g, i) => lv || ((state.gear || []).includes(g) ? 3 - i : 0), 0));
  const gen = makeGenerator(state.seed);
  const grid = new VoxelGrid(gen);
  // dug world: compact pages (new saves) plus any single strikes recorded since (old saves: all of them)
  if (state.vox) { grid.importPages(state.vox); delete state.vox; }
  for (const d of state.digs) { if (d.c) carve(grid, d); else if (d.sh) grid.shaft(...d.sh); else if (d.rm) grid.room(d.rm); else grid.dig(d[0], d[1], d[2], d[3], d[4]); }
  const RICH = settings.quality === 'hoch' || settings.quality === 'ultra'; // moisture, dust and lamp glow in the mine
  const terrain = new TerrainRenderer(scene, grid, gen, shadow, settings.quality === 'niedrig', RICH);
  terrain.buildAll();
  setLoading('Gebäude …', 0.55); await nextFrame();
  const lights = [];
  setLoading('Modelle …', 0.62); await nextFrame();
  try { await loadHands(scene); } catch (e) { console.warn('hands failed, using simple gloves', e); }
  try { await Promise.all([loadBarrowModels(scene), loadModelLibrary(scene)]); } catch (e) { console.warn('models failed, using simple ones', e); }
  const B = buildWorldBuildings(scene, gen, lights);
  const colliders = [...B.colliders];
  setLoading('Natur …', 0.7); await nextFrame();
  let fernSrc = null;
  try { fernSrc = await loadFern(scene); } catch (e) { console.warn('fern model failed: no ferns', e); }
  const meshesBeforeNature = new Set(scene.meshes);
  const nature = buildNature(scene, gen, colliders, B.natureBlocks, settings.quality, fernSrc, terrain.mat, grid, B.colliders);
  if (nature.setNoGrass) { nature.setNoGrass((x, z) => onScale(x, z) || inShop(x, z)); nature.setCover(coverCache(state)); nature.setWide(settings.meadow !== false); }
  // building lights don't reach grass/trees (saves per-pixel light work; those materials use max. 3 lights: sun, sky, head lamp)
  for (const l of lights) if (l.light && nature.lightLimited) l.light.excludedMeshes.push(...nature.lightLimited);

  // sky + environment
  let skyMat = null, skyBox = null, probe = null;
  if (BABYLON.SkyMaterial) {
    skyMat = new BABYLON.SkyMaterial('skyMat', scene);
    skyMat.backFaceCulling = false; skyMat.useSunPosition = true; skyMat.turbidity = 5; skyMat.rayleigh = 1.5;
    skyMat.mieCoefficient = 0.004; skyMat.mieDirectionalG = 0.82; skyMat.luminance = 1;
    const box = BABYLON.MeshBuilder.CreateBox('skyBox', { size: 5000 }, scene);
    skyBox = box; box.material = skyMat; box.infiniteDistance = true; box.applyFog = false; box.isPickable = false;
    probe = new BABYLON.ReflectionProbe('envProbe', 128, scene);
    probe.renderList.push(box); probe.refreshRate = BABYLON.RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
    scene.environmentTexture = probe.cubeTexture;
  }
  // Image-based lighting from a real sky photo (Poly Haven, CC0): reflections + ambient light.
  // The visible sky stays the dynamic SkyMaterial (day/night).
  try {
    const envTex = new BABYLON.EquiRectangularCubeTexture('assets/sky/kloofendal_48d_2k.jpg', scene, 256, false, true,
      () => { scene.environmentTexture = envTex; },
      () => console.warn('sky env failed, keeping procedural probe'));
  } catch (e) { console.warn('env texture failed', e); }

  // visible photo sky during the day (0.5.107, look step E): the upper half of the same CC0 sky photo
  // (kloofendal, Poly Haven) on a dome; turned so its sun stands where our sun is; fades out at dusk/night
  // into the dynamic SkyMaterial. The horizon band is blended into haze so no foreign landscape shows.
  let skyDome = null, skyDomeMat = null, skyDomeTex = null;
  try {
    const R = 2200, NA = 48, NE = 14, pos = [], uv = [], ind = [];
    for (let j = 0; j <= NE + 2; j++) {
      const e = j <= 1 ? (j - 1) * 0.12 : ((j - 1) / NE) * Math.PI / 2; // two rings go slightly below the horizon
      for (let i = 0; i <= NA; i++) {
        const a = i / NA * Math.PI * 2;
        pos.push(Math.sin(a) * Math.cos(e) * R, Math.sin(e) * R, Math.cos(a) * Math.cos(e) * R);
        uv.push(i / NA, Math.max(0.002, Math.min(0.998, e / (Math.PI / 2))));
      }
    }
    for (let j = 0; j < NE + 2; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; ind.push(a, a + 1, b, b, a + 1, b + 1); }
    skyDome = new BABYLON.Mesh('skyDome', scene);
    const vd = new BABYLON.VertexData(); vd.positions = pos; vd.indices = ind; vd.uvs = uv; vd.applyToMesh(skyDome);
    skyDomeMat = new BABYLON.StandardMaterial('skyDomeMat', scene);
    const tex = new BABYLON.Texture('assets/sky/sky_day.jpg', scene, false, true); skyDomeTex = tex;
    tex.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE; tex.wrapV = BABYLON.Texture.CLAMP_ADDRESSMODE;
    skyDomeMat.emissiveTexture = tex; skyDomeMat.diffuseColor = new BABYLON.Color3(0, 0, 0); skyDomeMat.specularColor = new BABYLON.Color3(0, 0, 0);
    skyDomeMat.disableLighting = true; skyDomeMat.backFaceCulling = false; skyDomeMat.fogEnabled = false; skyDomeMat.alpha = 1;
    skyDome.material = skyDomeMat; skyDome.infiniteDistance = true; skyDome.applyFog = false; skyDome.isPickable = false;
    skyDome.alphaIndex = -1; // behind the cloud plane and everything else that blends
  } catch (e) { console.warn('sky dome failed', e); skyDome = null; }
  const SKY_SUN_AZ = 0.5957 * Math.PI * 2; // where the sun sits in the photo (u = 0.596)
  const nightSky = makeNightSky(scene);
  const weather = makeWeather(scene, settings.quality), machineDust = makeMachineDust(scene, settings.quality); let wetNow = CLEAR; // 0.5.269

  // player
  setLoading('Spieler …', 0.82); await nextFrame();
  const camera = new ShoulderCamera(scene, grid, B.colliders);
  camera.mode = settings.view === 'tp' ? 'tp' : 'fp';
  camera.cam.fov = Math.max(45, Math.min(85, settings.fov || 60)) * Math.PI / 180;
  scene.activeCamera = camera.cam;
  // Default: the procedural worker. The skinned Quaternius character is kept for later work and can be
  // tested with ?newchar in the address.
  let rig;
  if (/[?&]newchar\b/.test(location.search)) {
    try {
      setLoading('Spielfigur …', 0.86); await nextFrame();
      rig = new SkinnedRig(scene, await loadSkinned(scene, shadow));
    } catch (e) { console.warn('skinned character failed, using procedural figure', e); rig = buildCharacter(scene); }
  } else rig = buildCharacter(scene);
  const ctrl = new Controller(grid, colliders);
  // first person: hands + tool in front of the camera; the figure itself is hidden (except arms on the wheelbarrow)
  const vm = new ViewModel(scene, camera.cam), callHand = new AnrufHand(scene, vm);
  const digShake = new DigShake();
  const WIND = 0.2; let windUp = 0, windGo = false, windStop = false, sparkT = 0; // pick: how far it is raised (0 … 1), and that a blow is on its way
  let vmGround = null, vmDig = -1, vmDigDur = 0.5, vmPhase = 0, rigHiddenFp = false;
  const ARM_MESH = /^(fore|palm)[LR]$/; // on the wheelbarrow you see your forearms and hands at the grips
  const isUnder = (m, root) => { for (let n = m; n; n = n.parent) if (n === root) return true; return false; };
  const applyView = (barrow) => {
    const fp = camera.mode === 'fp';
    if (!fp && !rigHiddenFp) return;
    const broot = rig.bucket && rig.bucket.root;
    for (const m of rig.root.getChildMeshes(false)) {
      if (broot && isUnder(m, broot)) continue; // bucket / barrow handle their own visibility
      m.isVisible = !fp || (barrow && (rig.barrowAnim || !vm.handR) && ARM_MESH.test(m.name));
    }
    if (broot && !barrow) broot.setEnabled(!fp);
    rigHiddenFp = fp;
  };
  // once: tell existing players about the new view and the key
  if (!settings.viewHint) { settings.viewHint = 1; settings.save(); setTimeout(() => ui.toast(t('viewHint').replace('{k}', K('view'))), 4000); }
  const setView = (mode) => {
    camera.mode = mode; settings.view = mode; settings.save();
    ui.toast(t(mode === 'fp' ? 'viewFp' : 'viewTp'));
  };
  // (the spot in front of the shop may lie in the field of a big excavator: then the nearest firm ground is used)
  const groundAt0 = (x, z) => { const r = grid.raycast(x, 4.9, z, 0, -1, 0, 400, 0.25); return r ? r.y : grid.heightAt(x, z); };
  let liftR = null, liftN = null, srRide = null, srDeck = null, climb = null, stuckT = 0, dayNow = 1;
  // firm ground to stand on at this spot (stepping off the excavator), or null
  const standAt = (x, y, z) => { const r = grid.raycast(x, y + 2.2, z, 0, -1, 0, 5, 0.1); return r && !ctrl.blockedBody(x, r.y + 0.05, z) && !grid.solid(x, r.y + 1.7, z) ? r.y + 0.05 : null; };
  const spawn = () => { srRide = null; srDeck = null; climb = null; const [sx, sz] = safeSpot(LAYOUT.spawn, (x, z) => grid.heightAt(x, z), groundAt0, state.placed, (x, y, z) => ctrl.blockedBody(x, y, z)); ctrl.setPos(sx, grid.heightAt(sx, sz) + 0.05, sz); camera.yaw = LAYOUT.spawnYaw || 0; camera.pitch = 0.15; };
  { const q = state.pos; if (q && q[1] > -3 && zoneAt(q[0], q[2], 0.4) && ctrl.blockedBody(q[0], q[1] + 0.05, q[2])) state.pos = null; } // (a building stands there now, 0.5.289)
  if (state.pos) { ctrl.setPos(state.pos[0], state.pos[1] + 0.05, state.pos[2]); camera.yaw = state.yaw || 0; } else spawn();
  if (grid.solid(ctrl.x, ctrl.y + 0.5, ctrl.z)) spawn();
  const headLamp = new BABYLON.SpotLight('headLamp', V3(0, 0, 0), V3(0, 0, 1), 0.9, 6, scene);
  headLamp.intensity = 0; headLamp.range = 28; headLamp.diffuse = new BABYLON.Color3(1, 0.93, 0.8);

  // post processing
  let pipeline = null, ssao = null;
  try {
    pipeline = new BABYLON.DefaultRenderingPipeline('dp', true, scene, [camera.cam]);
    pipeline.samples = settings.quality === 'ultra' ? 4 : 1; pipeline.fxaaEnabled = true;
    pipeline.bloomEnabled = !q.lean; pipeline.bloomThreshold = LOOK.bloomFrom; pipeline.bloomWeight = LOOK.bloom; pipeline.bloomKernel = 64; pipeline.bloomScale = q.ssao ? 0.5 : 0.25;
    pipeline.imageProcessingEnabled = true;
    const ip = pipeline.imageProcessing;
    ip.toneMappingEnabled = true; ip.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
    ip.exposure = LOOK.exposure; ip.contrast = LOOK.contrast; ip.vignetteEnabled = true; ip.vignetteWeight = LOOK.vignette;
    // film-like grade: rich colours, cool shadows, warm highlights (values: render/licht.js)
    const cc = new BABYLON.ColorCurves();
    cc.globalSaturation = LOOK.saturation;
    cc.shadowsHue = 215; cc.shadowsDensity = LOOK.shadowsDensity; cc.shadowsSaturation = 25;
    cc.highlightsHue = 38; cc.highlightsDensity = LOOK.highlightsDensity; cc.highlightsSaturation = 20;
    ip.colorCurvesEnabled = true; ip.colorCurves = cc;
    pipeline.sharpenEnabled = true; pipeline.sharpen.edgeAmount = 0.15;
  } catch (e) { console.warn('pipeline failed', e); }
  const setSSAO = (on) => {
    try {
      if (on && !ssao && BABYLON.SSAO2RenderingPipeline.IsSupported) {
        const ul = settings.quality === 'ultra';
        ssao = new BABYLON.SSAO2RenderingPipeline('ssao', scene, { ssaoRatio: ul ? 0.75 : 0.5, blurRatio: ul ? 1 : 0.5 }, [camera.cam]);
        ssao.radius = 1.2; ssao.totalStrength = 1.25; ssao.samples = ul ? 16 : 8; ssao.maxZ = ul ? 100 : 60; ssao.expensiveBlur = ul; ssao.base = 0.08;
      } else if (!on && ssao) { scene.postProcessRenderPipelineManager.detachCamerasFromRenderPipeline('ssao', [camera.cam]); ssao.dispose(); ssao = null; }
    } catch (e) { console.warn('ssao failed', e); }
  };
  setSSAO(q.ssao);

  // particles
  const dotTex = canvasTexture('dot', TX.paintDot(64), { hasAlpha: true });
  const mkPS = (name, cap, o) => {
    const ps = new BABYLON.ParticleSystem(name, cap, scene);
    ps.particleTexture = dotTex; ps.emitter = V3(0, -100, 0); ps.emitRate = 0;
    ps.minEmitBox = V3(-0.12, 0, -0.12); ps.maxEmitBox = V3(0.12, 0.1, 0.12);
    Object.assign(ps, o); ps.blendMode = BABYLON.ParticleSystem.BLENDMODE_STANDARD; ps.start();
    return ps;
  };
  const clods = mkPS('clods', 600, { minSize: 0.03, maxSize: 0.09, minLifeTime: 0.45, maxLifeTime: 1.0, gravity: V3(0, -9.8, 0), direction1: V3(-1, 2.2, -1), direction2: V3(1, 3.8, 1), minEmitPower: 0.5, maxEmitPower: 1.3 });
  const sparks = mkPS('sparks', 80, { minSize: 0.016, maxSize: 0.036, minLifeTime: 0.14, maxLifeTime: 0.45, gravity: V3(0, -7, 0), direction1: V3(-1.6, 0.8, -1.6), direction2: V3(1.6, 3, 1.6), minEmitPower: 0.8, maxEmitPower: 2.2, minEmitBox: V3(0, 0, 0), maxEmitBox: V3(0, 0, 0), color1: new BABYLON.Color4(4, 2.6, 1.1, 1), color2: new BABYLON.Color4(3, 1.3, 0.3, 1), colorDead: new BABYLON.Color4(0.7, 0.15, 0, 0) }); sparks.blendMode = BABYLON.ParticleSystem.BLENDMODE_ADD; // steel on rock (0.5.323)
  const dust = mkPS('dust', 200, { minSize: 0.25, maxSize: 0.7, minLifeTime: 0.8, maxLifeTime: 1.7, gravity: V3(0, 0.25, 0), direction1: V3(-0.4, 0.4, -0.4), direction2: V3(0.4, 1, 0.4), minEmitPower: 0.15, maxEmitPower: 0.45 });
  // 0.5.112: crumbs that fall off the tipped shovel into the barrow / bucket, and sand that trickles down the walls of the hole
  const spill = mkPS('spill', 120, { minSize: 0.025, maxSize: 0.06, minLifeTime: 0.3, maxLifeTime: 0.6, gravity: V3(0, -9.8, 0), direction1: V3(-0.25, -0.2, -0.25), direction2: V3(0.25, 0.1, 0.25), minEmitPower: 0.2, maxEmitPower: 0.6, minEmitBox: V3(-0.1, 0, -0.1), maxEmitBox: V3(0.1, 0, 0.1) });
  const trickle = mkPS('trickle', 100, { minSize: 0.02, maxSize: 0.05, minLifeTime: 0.5, maxLifeTime: 1.1, gravity: V3(0, -2.2, 0), direction1: V3(-0.15, -0.5, -0.15), direction2: V3(0.15, -0.1, 0.15), minEmitPower: 0.05, maxEmitPower: 0.2, minEmitBox: V3(-0.3, 0, -0.3), maxEmitBox: V3(0.3, 0.05, 0.3) });
  const motes = RICH ? makeMotes(scene, dotTex) : null; // dust that drifts in the lamp light
  let trickleT = 0, spillAt = null, spillT = -1, spillMat = 'erde';
  // heaps on the belts in the colour of what they carry (one shared material per raw material)
  const lumpMat = (m) => loadMat({ [m]: 1 });
  const matColor = (m, a = 1) => { const c = BABYLON.Color3.FromHexString(MATERIALS[m]?.color || '#6b4a2f'); return new BABYLON.Color4(c.r, c.g, c.b, a); };

  // dig target marker
  const marker = BABYLON.MeshBuilder.CreateTorus('marker', { diameter: 0.5, thickness: 0.025, tessellation: 32 }, scene);
  const markerMat = new BABYLON.StandardMaterial('markerMat', scene);
  markerMat.emissiveColor = new BABYLON.Color3(1, 0.65, 0.25); markerMat.disableLighting = true; markerMat.alpha = 0.75;
  marker.material = markerMat; marker.isPickable = false; marker.rotationQuaternion = new BABYLON.Quaternion();

  // game state & commands
  const dugAt = []; let dugT = 0; // where machines took ground away: the stands of the belts there grow (0.5.332)
  let strike = false; let carveT = -1e9, carveG = -1e9, digT = -1e9;
  const world = {
    removedFrac: (x, y, z, R, a, st) => grid.removedFraction(x, y, z, R, a, st),   // share of new rock in a bagger step
    dig: (x, y, z, R, a) => { const b = grid.dig(x, y, z, R, a); if (!b) return false; digT = performance.now(); strike = true; dugAt.push({ x, z, r: R }); terrain.markDirty(grid.chunksForBox(b)); if (nature && nature.grassDirty && y + R > grid.heightAt(x, z) - R - 0.5) nature.grassDirty(); return true; }, // (deep down no grass is touched)
    // bucket-wheel excavator: one finished piece of its slice. Its chunks are rebuilt a few per frame (see terrain.update in the loop)
    shaft: (...a) => { const b = grid.shaft(...a); if (!b) return false; dugAt.push({ x: a[0], z: a[1], r: a[2] }); digT = performance.now(); terrain.markDirty(grid.chunksForBox(b)); return true; },
    room: (o) => { const b = grid.room(o); if (!b) return false; dugAt.push({ x: o.x, z: o.z, r: o.hw + o.hl }); digT = performance.now(); terrain.markDirty(grid.chunksForBox(b)); return true; },
    carve: (d) => { const b = carve(grid, d); if (!b) return false; terrain.markDirty(grid.chunksForBox(b)); carveT = performance.now(); if (d.lay === 0 && nature && nature.grassDirty && carveT - carveG > 2500) { carveG = carveT; nature.grassDirty(); } return true; },
    // pieces of rock that hang in the air after digging (0.5.335): taken out of the ground, the game makes heaps of them. Nothing built may stand on them
    loosePieces: (x, y, z, R) => findLoose(grid, x, y, z, R).filter((P) => !builder.undermines(P.x, P.y, P.z, P.r + 0.6, 3)).map((P) => {
      const load = looseLoad(grid, P, world.materialAt), b = takeLoose(grid, P); terrain.markDirty(grid.chunksForBox(b)); digT = performance.now(); strike = true; dugAt.push({ x: P.x, z: P.z, r: P.r });
      const f = grid.raycast(P.x, P.top, P.z, 0, -1, 0, 80, 0.1); return { x: P.x, y: f && f.t > 0 ? f.y : P.low, z: P.z, load }; }),
    solidAt: (x, y, z) => grid.solid(x, y, z),
    floorY: (x, y, z) => { const r = grid.raycast(x, y + 0.5, z, 0, -1, 0, 80, 0.1); return r ? (r.t > 0 ? r.y : null) : y; },   // ground below a point (for heaps); null = the start lies inside rock
    groundAt: (x, z) => { const r = grid.raycast(x, 4.9, z, 0, -1, 0, 400, 0.25); return r ? r.y : grid.heightAt(x, z); },
    property: LAYOUT.property,
    materialAt: (x, y, z) => gen.materialAt(x, y, z, grid.heightAt(x, z)),
    insideProperty: (x, z) => gen.insideProperty(x, z),
    canBuild: (x, z) => Math.hypot(x, z) < 140, // building is allowed around the property too (digging only on it)
    depthAt: (x, y, z) => grid.heightAt(x, z) - y,
    undermines: (x, y, z, R, a, skip) => builder.undermines(x, y, z, R, a, skip),
    sellPit: { x: LAYOUT.sellPit.x, y: grid.heightAt(LAYOUT.sellPit.x, LAYOUT.sellPit.z), z: LAYOUT.sellPit.z },
    cartPit: { x: LAYOUT.cartPit.x, y: grid.heightAt(LAYOUT.cartPit.x, LAYOUT.cartPit.z), z: LAYOUT.cartPit.z },
  };
  const game = new Game(state, world);
  const siteMoved = moveSite(game); B.marks(world.groundAt);
  const stopWatch = makeStopWatch();
  const isDe = () => settings.lang !== 'en', pts = (n) => `${n} ${t(n === 1 ? 'point' : 'points')}`;
  // state of a digging machine in words: names a belt that is too slow and the reason for missing power
  const digs = (t) => ['srad_a', 'srad_b', 'bagger', 'tbm'].includes(t);
  const digState = (p, key) => { const st = p.state || 'run', de = isDe(); if (!p.on) return t(key + (st === 'done' || (st === 'head' && key === 'tbm_') || (st === 'hard' && key === 'sr_') ? st : 'off')); if (st === 'noPower' || st === 'lowPower') return powerWhy(game, p, DEMAND[p.t], de); const slow = slowWay(logi, p, de); return slow && (st === 'run' || st === 'full') ? `${st === 'run' ? t(key + 'run') + ' · ' : ''}⚠ ${slow}` : t(key + st); };
  const digWarn = (p) => (p.on && p.state && p.state !== 'run' ? '⚠ ' : '');
  // why does a full excavator not get rid of its load? follow the belts from its outlet
  const beltTrouble = (p) => {
    const nodes = logi.nodes();
    let q = p;
    for (let i = 0; i < 200; i++) {
      const tg = logi.targetOf(q, nodes);
      if (!tg || !tg.node) return i === 0 ? ' – ' + t('srNoBelt') : '';
      q = tg.node;
    }
    return '';
  };
  const stopText = ({ p, reason }) => {
    const find = (id) => PLACEABLES.find((q) => q.id === id), nameOf = (id) => (find(id) ? tn(find(id).name) : id), en = settings.lang === 'en';
    const why = /^srad/.test(p.t) ? t('sr_' + reason) : p.t === 'bagger' ? t('bg_' + reason) : t('issue_' + (reason === 'full' ? 'tbmFull' : reason === 'blocked' ? 'tbmBlocked' : reason));
    const slow = reason === 'full' ? slowWay(logi, p, !en) : ''; if (slow) return `⚠ ${nameOf(p.t)}: ${slow}`;
    let what = '';
    if (/^srad/.test(p.t) && /full/i.test(reason)) what = beltTrouble(p);
    if (reason === 'blocked' && p.blk && (/^srad/.test(p.t) || p.t === 'tbm')) { // say what it is, how far away and how deep
      const q = state.placed.find((x) => x.t === p.blk[0] && Math.abs(x.x - p.blk[1]) < 0.06 && Math.abs(x.z - p.blk[2]) < 0.06), nf = (v) => v.toLocaleString(en ? 'en-US' : 'de-DE', { maximumFractionDigits: 0 });
      what = ` (${nameOf(p.blk[0])}${q ? `, ${nf(Math.hypot(q.x - ctrl.x, q.z - ctrl.z))} m ${en ? 'away' : 'entfernt'}${q.y < -0.5 ? `, ${nf(-q.y)} m ${en ? 'deep' : 'tief'}` : ''}` : ''})`;
    }
    return `⚠ ${nameOf(p.t)} ${en ? 'stopped' : 'steht'}: ${why}${what}`;
  };
  const nightText = (N) => nightLine({ ...N, bonus: game.orderPay(N.bonus) }, isDe(), (m) => tn(MATERIALS[m].name)); let nightAcc = 0, nightT = 0, nightW = 0;   // extra money of the night order, shown a moment after the last sale
  // “500 kg (400 kg Erde, 100 kg Feldstein)” (0.5.335)
  const fundText = (L) => [...new Set(L)].map((k) => { const n = L.filter((q) => q === k).length; return (n > 1 ? n + '× ' : '') + tn(FUNDE[k].name); }).join(', ');
  const matText = (L) => matList(L).map(([m, kg]) => `${fmtKg(kg)} ${m ? tn(MATERIALS[m].name) : isDe() ? 'Übriges' : 'other'}`).join(', '), soldText = (L, kg) => (matList(L).length > 1 ? `${fmtKg(kg)} (${matText(L)})` : matText(L) || fmtKg(kg));
  game.on((ev) => {
    if (ev.type === 'fail' && ev.reason && t('fail_' + ev.reason)) { const it = ev.what && PLACEABLES.find((x) => x.id === ev.what); ui.toast(t('fail_' + ev.reason).replace('{what}', it ? tn(it.name) : ''), 'bad'); if (ev.reason !== 'cooldown') sfx.error(); }
    if (ev.type === 'sold') { ui.toast(`${t('sold')}: ${[ev.kg > 0 ? soldText(ev.mats, ev.kg) : '', ev.hands && ev.hands.length ? fundText(ev.hands) : ''].filter(Boolean).join(', ')} → +${eur(ev.total)}`, 'good', 4500); sfx.coins(); }
    if (ev.type === 'rockFall') { ui.toast(`${t('rockFall')}: ${matText(ev.load)}`, 'good', 4500); sfx.pour(ev.kg); }
    if (ev.type === 'bought' || ev.type === 'skill') sfx.buy();
    if (ev.type === 'wareSold') { ui.toast(`${t('sold')}: ${tn((ev.kind === 'tool' ? TOOLS : CONTAINERS).find((x) => x.id === ev.id).name)} · +${eur(ev.back)}`, 'good'); sfx.coins(); contViews.update(); }
    if (ev.type === 'itemSold') { ui.toast(`${t('sold')}: ${tn(PLACEABLE_NAME(ev.id))} · +${eur(ev.back)}`, 'good'); sfx.coins(); }
    if (ev.type === 'bought' && /^grund\d$/.test(ev.id)) {
      // new property size: rebuild the world (fence, trees, grass) with the saved state
      ui.toast(t('propertyGrow'), 'good');
      setTimeout(() => { ui.close(); const vox = grid.exportPages(); doSave(true).finally(() => { state.vox = vox; startGame(state, slot); }); }, 600);
    }
    if (ev.type === 'found' && !['erde', 'lehm', 'feldstein'].includes(ev.mat)) ui.toast(`${t('newMaterial')}: ${tn(MATERIALS[ev.mat].name)} · ${eur(game.sellPrice(ev.mat))}/kg`, 'good');
    if (ev.type === 'orders') ui.toast(t('newOrders'), 'good');
    if (ev.type === 'orderDone') { ui.toast(`${t('orderDone')}: ${tn(MATERIALS[ev.order.mat].name)} · +${eur(ev.order.reward)}`, 'good'); sfx.coins(); }
    if (ev.type === 'coupled') { ui.toast(t('coupled'), 'good'); sfx.couple(); }
    if (ev.type === 'closingSoon') { ui.toast(t('closingSoon'), '', 7000); }
    if (ev.type === 'bagger' && ev.done) ui.toast(t('bgDone'), 'good');
    if (ev.type === 'srad' && ev.done) ui.toast(t('srDone'), 'good');
    if (ev.type === 'srad' && ev.hard) ui.toast(t('srHard'), 'good');
    if (ev.type === 'tbm' && ev.core) ui.toast(t('tbmCore'), 'good');
    if (ev.type === 'tbm' && ev.head) ui.toast(t('tbmHead'), 'bad');
    if (ev.type === 'tbm' && ev.worn) ui.toast(settings.lang === 'en' ? 'Boring machine: head worn, it bores at half speed. Repair it with bars.' : 'Bohrmaschine: Bohrkopf abgenutzt, sie bohrt nur noch halb so schnell. Mit Barren reparieren.', 'bad');
    if (ev.type === 'split') { const df = addSplit(best, state, ev.d, ev.t); saveBest(best); if (ev.d >= 35 && !state.run.bad) { const en = settings.lang === 'en'; ui.toast(`⏱ ${ev.d.toLocaleString(en ? 'en-US' : 'de-DE')} m · ${hms(ev.t)}${df === null ? '' : ` · ${diffText(df)} ${en ? 'to your best time' : 'zur Bestzeit'}`}`, df !== null && df > 0 ? '' : 'good', 5000); } }
    if (ev.type === 'night') { ui.toast(`🌙 ${t('nightJob')}: ${nightText(ev.job)}`, 'good', 9000); sfx.coins(); wantTip('nachtauftrag'); }
    if (ev.type === 'nightPay') { nightAcc += ev.pay - (ev.finished ? ev.job.bonus : 0); nightT = 0; if (ev.finished) { ui.toast(`🌙 ${t('nightDone')} · +${eur(ev.job.bonus)}`, 'good', 7000); sfx.coins(); } }
    if (ev.type === 'nightEnd' && ev.job.done < ev.job.kg) ui.toast(`🌙 ${t('nightOver')}: ${fmtKg(ev.job.done)} / ${fmtKg(ev.job.kg)}`, '', 6000);
    if (ev.type === 'big') { const en = settings.lang === 'en', key = K('inventory'); ui.toast(ev.what === 'late' ? (en ? 'The time for your big order is up' : 'Die Zeit für deinen Großauftrag ist um') : en ? `New big orders: choose one in the overview (${key})` : `Neue Großaufträge: Such dir in der Betriebsübersicht (${key}) einen aus`, ev.what === 'late' ? 'bad' : 'good', 6000); }
    if (ev.type === 'bigDone') { ui.toast(`${settings.lang === 'en' ? 'Big order fulfilled' : 'Großauftrag erfüllt'} · +${eur(ev.job.bonus)}`, 'good', 6000); sfx.coins(); }
    if (ev.type === 'mechMiss') ui.toast(`${settings.lang === 'en' ? 'Mechanic: missing on pallets and in silos' : 'Mechaniker: Auf Paletten und in Silos fehlen'} ${Object.keys(ev.miss).map((m) => `${fmtKg(ev.miss[m])} ${tn(MATERIALS[m].name)}`).join(', ')}`, 'bad', 6000);
    if (ev.type === 'mechGone') ui.toast(settings.lang === 'en' ? 'Not enough money for the wage: the mechanic has left' : 'Kein Geld für den Lohn: Der Mechaniker ist gegangen', 'bad', 6000);
    if (ev.type === 'boreFixed') { const en = settings.lang === 'en'; ui.toast((ev.mech ? (en ? 'Mechanic: ' : 'Mechaniker: ') : '') + (ev.again ? (en ? `Repaired, but a crack is left: next repair at about ${Math.round(ev.at / 10) * 10} m` : `Repariert, aber ein Riss ist geblieben: nächste Reparatur bei etwa ${Math.round(ev.at / 10) * 10} m`) : ev.ni ? (en ? `Repaired with nickel steel: the head lasts ${ev.to > 1e6 ? 'to the core' : `to ${Math.round(ev.to).toLocaleString('en-US')} m`}` : `Mit Nickelstahl repariert: Der Bohrkopf hält ${ev.to > 1e6 ? 'bis zum Erdkern' : `bis ${Math.round(ev.to).toLocaleString('de-DE')} m`}`) : en ? 'Head repaired, it lasts to the next layer' : 'Bohrkopf repariert, er hält bis zur nächsten Schicht'), ev.again ? 'bad' : 'good'); sfx.click(); }
    if (ev.type === 'boreStage') { ui.toast(settings.lang === 'en' ? `Extension fitted: ${ev.S.en}` : `Ausbau fertig: ${ev.S.de}`, 'good'); sfx.sell ? sfx.sell() : sfx.click(); }
    if (ev.type === 'tbm' && ev.done) ui.toast(t('tbmDone'), 'good');
    if (ev.type === 'sole') ui.toast(`${t('soleDone')}: ${ev.d} m`, 'good');
    if (ev.type === 'fund') { const R = RARITY[ev.find.r], L = settings.lang === 'en' ? 'en' : 'de'; ui.toast(`${ev.find.ic} ${t('fundDone')}: ${ev.find.name[L]} (${R.name[L]}${ev.isNew ? ' · ' + t('fundNew') : ''}) · ${eur(ev.find.v)}${ev.by !== 'hand' ? ' · ' + (ev.by === 'bagger' ? t('bagger') : 'TBM') : ''}`, 'good'); sfx.fund(ev.find.r === 'rare' || ev.find.r === 'legend'); }
    if (ev.type === 'wert') { const R = RARITY[ev.w.r], L = settings.lang === 'en' ? 'en' : 'de'; ui.toast(`${ev.w.ic} ${ev.w.name[L]} (${R.name[L]}) · +${eur(ev.w.v)}${ev.by !== 'hand' ? ' · ' + (ev.by === 'bagger' ? t('bagger') : 'TBM') : ''}`, 'good'); sfx.coins(); }
    if (ev.type === 'fundSold') { ui.toast(`${t('fundSold')}: ${ev.n} → ${eur(ev.sum)}`, 'good'); sfx.coins(); }
    if (ev.type === 'ach') { ui.toast(`🏆 ${t('achDone')}: ${ev.ach.name[settings.lang === 'en' ? 'en' : 'de']}${ev.ach.money ? ' · +' + eur(ev.ach.money) : ''}${ev.ach.shards ? ' · +' + ev.ach.shards + ' ' + t('shards') : ''}`, 'good'); sfx.achievement(); }
    if ((ev.type === 'refueled' || (ev.type === 'placed' && ev.p && ['solar', 'windrad'].includes(ev.p.t))) && !state.placed.some((q) => q.t === 'band')) wantTip('erstesband');   // (the task itself now takes three minutes of running, 0.5.358)
    if (ev.type === 'goal' && ev.open) wantTip('wege');
    if (ev.type === 'goal') { ui.toast(`✓ ${tn(ev.goal.n)} · ${t('goalFetch')} (${input.key('inventory')})`, 'good', 4500); sfx.click(); }
    if (ev.type === 'claimed') { ui.toast(`${t('reward')}: ${[ev.money && '+' + eur(ev.money), ev.points && '+' + pts(ev.points)].filter(Boolean).join(' · ')}`, 'good'); sfx.coins(); }
    if (ev.type === 'mark' || ev.type === 'claimed' && ev.points) wantTip('skills');
    if (ev.type === 'mark') { ui.toast(`★ ${ev.kind === 'd' ? `${ev.at.toLocaleString(isDe() ? 'de-DE' : 'en-US')} m ${t('depth')}` : `${ev.at.toLocaleString(isDe() ? 'de-DE' : 'en-US')} t ${t('soldAll')}`} · +${pts(ev.p)}`, 'good', 6000); sfx.coins(); }
  });
  const builder = new Builder(scene, grid, game, colliders); builder.sunOn = () => sun.shadowEnabled !== false;
  builder.onTrackChange = () => nature.grassDirty && nature.grassDirty(); // no grass through new ballast, grass back after removing track
  const fraeseFx = makeFraeseFx({ builder, mkPS, matColor, quality: () => settings.quality });
  const sradFx = makeSradFx({ scene, builder, mkPS, matColor, audio: sfxOut, quality: () => settings.quality, driver: (seat, parent) => loadDriver(scene, seat, parent) });
  builder.checkSupport(game); // hoppers from older saves get their stand down to the ground
  const oreScan = new OreScan(scene);
  let coverT = 0, coverK = '';
  const contViews = new ContainerViews(scene, grid, game, colliders);
  const pools = new Wasser(grid), poolViews = new PoolViews(scene, pools, settings.quality); let soakT = 0, soaked = 0;   // rain water in the pit (0.5.330)
  const heapViews = new HeapViews(scene, game, colliders, settings.quality), stoneViews = new StoneViews(scene, game), fundViews = new FundViews(scene, game);
  const logi = new Logistics(game, () => builder.lifts().map((o) => o.lift));
  // railway: carts tip into hoppers, the Annahme at the buyer and lift platforms
  const rails = new Rails(game, () => {
    const T = [];
    for (const p of game.s.placed) {
      if (p.t === 'trichter' && !p.rl) { if (!p.load) p.load = {}; T.push({ x: p.x, y: p.y, z: p.z, r: 1.7, load: p.load, cap: LOGI.hopperCap }); }
    }
    for (const q of game.pits) T.push({ x: q.x, y: q.y, z: q.z, r: LAYOUT.sellPit.half + 2.4, load: q.load, cap: LOGI.pitCap, pit: true, fed: (kg) => { const q = game.s.stats; q.cartKg = (q.cartKg || 0) + kg; } });
    for (const o of builder.lifts()) {
      const L = o.lift; if (!L.p.load) L.p.load = {};
      if (L.target !== null) continue;
      T.push({ x: L.p.x, y: L.p.y + L.y, z: L.p.z, r: 2.9, load: L.p.load, cap: logi.liftCap(L), fed: () => { L.fedAt = L.y; L.lastFeed = 0; } });
    }
    return T;
  }, (near) => logi.feeders(near));
  builder.rails = rails; builder.logi = logi;
  const nameOf = (p) => { const it = PLACEABLES.find((x) => x.id === (p.big ? 'lore_gross' : p.el ? 'elektrokran' : p.steil ? 'steilband' : p.t)); return it ? tn(it.name) : ''; };
  const buildWhy = () => { const b = builder.blockBy, it = b && PLACEABLES.find((x) => x.id === (b.big ? 'lore_gross' : b.el ? 'elektrokran' : b.steil ? 'steilband' : b.t)); return (t('fail_' + (builder.reason === 'overlap' && b && builder.route && ['band', 'steilband'].includes(builder.selId) && THROUGH.has(b.t) ? 'beltThrough' : builder.reason)) || '').replace('{what}', it ? tn(it.name) : t('somethingThere')) + (builder.reason === 'beltSteep' && builder.steepNeed > 0.05 ? ' ' + t('steepNeed').replace('{m}', (Math.ceil(builder.steepNeed * 10) / 10).toLocaleString(isDe() ? 'de-DE' : 'en-US')) : builder.reason === 'tooSteep' && builder.steepNeed > 0.05 ? ' ' + t('railNeed').replace('{m}', Math.ceil(builder.steepNeed)) : ''); };
  let pushCart = null, pushGrab = null, cullT = 0;
  const notBarrow = (c) => !game.isBarrow(c), onlyBarrow = (c) => game.isBarrow(c);
  let eimerCmd = { o: null, dir: 0 }, eimerHoldE = 0, eimerHoldQ = 0, eimerSnd = 0, eimerSticky = null; // bucket hoist: what the player is cranking right now
  const meter = new Meter(), resol = new Resolution((QUALITY[settings.quality] || QUALITY.hoch).scale()); // 0.5.258: running measurement + dynamic resolution
  const applyScale = () => { if (engine.getHardwareScalingLevel() !== resol.scale) engine.setHardwareScalingLevel(resol.scale); };
  const natureMeshes = scene.meshes.filter((m) => !meshesBeforeNature.has(m));
  // ---- performance test (menu): switches parts off for a few seconds each and measures ----
  let perfRun = null, lastPerf = null;
  // the filter then simply draws no casters – NOT sun.shadowEnabled and not an empty caster list: both recompile every shader
  // setting „Schatten“: switched off at the light, so neither the shadow map is drawn nor any pixel looks it up (shaders are rebuilt once, a short pause)
  let mains = null; try { navigator.getBattery && navigator.getBattery().then((b) => { mains = b; }, () => {}); } catch (e) { /* not told */ } // 0.5.310: on battery the laptop is much slower – the fault report says so
  const setShadows = (on) => { if (sun.shadowEnabled !== on) sun.shadowEnabled = on; };
  const shadowFilter = makeShadowFilter(scene, shadow), shadowTurns = takeTurns(scene, shadow), shadowsOff = (v) => { shadowTurns.again(); shadowFilter.off(v); };
  let stonesOff = false; const perfPhases = [
    { id: 'normal', de: 'Normal', en: 'Normal', on() {}, off() {} },
    { id: 'shadows', de: 'ohne Schatten', en: 'no shadows', on() { shadowsOff(true); }, off() { shadowsOff(false); } },
    { id: 'stones', de: 'ohne Steine in der Erdwand', en: 'no stones in the soil', on() { stonesOff = true; }, off() { stonesOff = false; } },
    { id: 'meadow', de: 'ohne weite Wiese', en: 'no wide meadow', on() { nature.setWide && nature.setWide(false); }, off() { nature.setWide && nature.setWide(settings.meadow !== false); } },
    { id: 'nature', de: 'ohne Gras/Bäume', en: 'no grass/trees', on() { for (const m of natureMeshes) m.setEnabled(false); }, off() { for (const m of natureMeshes) m.setEnabled(true); } },
    { id: 'built', de: 'ohne deine Bauten', en: 'without your buildings', on() { for (const o of builder.objs) o.node.setEnabled(false); builder.track && builder.track.show(false); }, off() { for (const o of builder.objs) o.node.setEnabled(true); builder.cull(ctrl.x, ctrl.y, ctrl.z); } },
    { id: 'post', de: 'ohne Bildeffekte', en: 'no picture effects', on() { scene.postProcessesEnabled = false; }, off() { scene.postProcessesEnabled = true; } },
    { id: 'bare', de: 'nur Gelände', en: 'terrain only', on() { shadowsOff(true); for (const m of natureMeshes) m.setEnabled(false); for (const o of builder.objs) o.node.setEnabled(false); builder.track && builder.track.show(false); }, off() { shadowsOff(false); for (const m of natureMeshes) m.setEnabled(true); for (const o of builder.objs) o.node.setEnabled(true); builder.cull(ctrl.x, ctrl.y, ctrl.z); } },
  ];
  let perfInst = null, gpuInst = null, cpuMs = 0; const cpuPart = { belt: 0, draw: 0 }, lastPart = { belt: 0, draw: 0 }; // (how long the processor and the graphics chip need per frame – shows which of the two is the brake)
  // measured all the time since 0.5.258 (one timer query per frame): the resolution and the fault report need it
  try { gpuInst = new BABYLON.EngineInstrumentation(engine); gpuInst.captureGPUFrameTime = true; } catch (e) { gpuInst = null; }
  const gpuMs = () => { const v = gpuInst && gpuInst.gpuFrameTimeCounter ? gpuInst.gpuFrameTimeCounter.current * 1e-6 : 0; return v > 0 && v < 1000 ? v : 0; };
  const startPerfTest = () => {
    if (!perfInst) { try { perfInst = new BABYLON.SceneInstrumentation(scene); } catch (e) { perfInst = null; } }
    perfRun = { i: 0, phase: null, res: [] }; perfPhases[0].on();
    ui.toast(t('perfRunning'), 'good');
  };
  // measured in real time: frames drawn per second during each phase (the first 0.7 s are skipped)
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const perfTick = () => {
    if (!perfRun) return;
    const now = performance.now(), ph = perfRun.phase || (perfRun.phase = { t0: now, n: 0, dc: [], cpu: [], gpu: [] });
    const el = (now - ph.t0) / 1000, skip = perfPhases[perfRun.i].skip || 0.7; // 0.5.122: switching shadows recompiles shaders -> longer warm-up, else the result is too low
    if (el > skip) { if (!ph.m0) ph.m0 = now; ph.n++; if (perfInst && perfInst.drawCallsCounter) ph.dc.push(perfInst.drawCallsCounter.current); ph.cpu.push(cpuMs); const g = gpuMs(); if (g > 0) ph.gpu.push(g); }
    if (el >= skip + 2.5) {
      const P = perfPhases[perfRun.i], secs = (now - ph.m0) / 1000;
      perfRun.res.push({ id: P.id, name: P[settings.lang === 'en' ? 'en' : 'de'], fps: secs > 0 ? ph.n / secs : 0, dc: ph.dc.length ? ph.dc.reduce((a, b) => a + b, 0) / ph.dc.length : null, cpu: mean(ph.cpu), gpu: mean(ph.gpu) });
      P.off(); perfRun.i++; perfRun.phase = null;
      if (perfRun.i >= perfPhases.length) {
        lastPerf = perfRun.res; lastPerf.at = now; lastPerf.scale = engine.getHardwareScalingLevel(); perfRun = null;
        ui.toast(t('perfDone'), 'good');
        input.unlock();
        ui.openPerf(lastPerf, lastPerf[0].fps, relockAfterClose);
      } else perfPhases[perfRun.i].on();
    }
  };
  // ---- tips on first contact (seen ones are remembered for all saves) ----
  let seenTips = new Set(); try { seenTips = new Set(JSON.parse(localStorage.getItem('dttc_tips_seen') || '[]')); } catch (e) { /* none */ }
  const phone = new Phone(state);
  const tipQueue = []; let tipCheckT = 2, tipStartT = 0;
  const wantTip = (id) => { if (settings.tips && !seenTips.has(id) && !tipQueue.includes(id)) tipQueue.push(id); };
  const flushTips = () => {
    if (!tipQueue.length || ui.tipActive() || ui.isOpen() || phone.call || (settings.calls !== false && !state.calls.start)) return;   // (not while it rings)
    const id = tipQueue.shift(), tp = TIPS.find((x) => x.id === id); if (!tp) return;
    seenTips.add(id); try { localStorage.setItem('dttc_tips_seen', JSON.stringify([...seenTips])); } catch (e) { /* ignore */ }
    ui.tip(tn(tp.title), tn(tp.text));
  };
  // tipping out, seen (0.5.346)
  const karre = new Karre(scene, ctrl, camera, vm), pourDust = mkPS('schuettStaub', 160, { minSize: 0.12, maxSize: 0.42, minLifeTime: 0.5, maxLifeTime: 1.2, gravity: V3(0, 0.15, 0), direction1: V3(-0.5, 0.1, -0.5), direction2: V3(0.5, 0.7, 0.5), minEmitPower: 0.1, maxEmitPower: 0.4, minEmitBox: V3(-0.3, 0, -0.3), maxEmitBox: V3(0.3, 0.1, 0.3) }); let pourDustT = 0;
  const floorAt = (x, y, z) => { let q = y; while (q > y - 3 && !ctrl.solidAt(x, q, z)) q -= 0.03; return q; };
  const pourFx = (load, snd) => { const m = Object.keys(load).sort((a, b) => load[b] - load[a])[0]; return (first, p, rate) => { if (first) { if (snd) snd(); pourDust.color1 = matColor(m, 0.3); pourDust.color2 = matColor(m, 0.16); pourDust.colorDead = matColor(m, 0); } pourDust.emitter = V3(p.x, floorAt(p.x, p.y - 0.05, p.z) + 0.05, p.z); pourDust.emitRate = settings.quality === 'niedrig' ? 12 : 34 * rate; pourDustT = 0.15; }; };
  let tipSnd = null;
  rails.onTip = (v, before, T) => { const o = builder.objs.find((q) => q.p === v), K = o && o.node.metadata && o.node.metadata.kipp; if (!K || Math.hypot(T.x - v.x, T.z - v.z) > (T.r || 2.05) + 0.7 || Math.hypot(v.x - ctrl.x, v.z - ctrl.z) > 45 || Object.keys(before).some((m) => BARS.has(m))) return; K.start(before, capOfCart(v), { side: tipSide(v, T, ctrl.x, ctrl.z), stay: T.pit ? 1 : 0, floor: T.pit || T.r === 2.9 ? floorAt : () => T.y + HIT.trichter.h - 0.15, onFlow: pourFx(before, tipSnd) }); };
  // where the wheelbarrow empties: height and place of the target
  const pourTo = (p, pit) => pit ? { x: p.x, z: p.z, half: LAYOUT.sellPit.half, stay: 1, turn: 1 } : { x: p.x, z: p.z, y: p.y ?? ctrl.y, top: p.t === 'lore' ? (p.big ? 1.0 : 0.9) : p.t === 'band' ? 0.6 : HIT[p.t] ? HIT[p.t].h - 0.1 : 0.35, turn: p.t !== 'band' };
  const snapB = () => { const h = game.held(); return h && game.isBarrow(h) && !Object.keys(h.load).some((m) => BARS.has(m)) ? Karre.snap(h, game.capOf(h)) : null; };
  const pourB = (sn, p, pit, kg) => { const h = game.held(); if (!sn || !h || h.uid !== sn.uid) { sfx.pour(kg); return; } karre.pour(sn, h.load, pourTo(p, pit), pourFx(sn.load, () => sfx.pour(kg))); };
  const openHandbook = (back = null) => { input.unlock(); ui.openHandbook(TIPS, seenTips, () => { seenTips = new Set(); try { localStorage.removeItem('dttc_tips_seen'); } catch (e) { /* ignore */ } }, back || relockAfterClose); };
  const checkGround = () => { const L = dugAt.splice(0); builder.checkSupport(game, L); B.marks(world.groundAt, L); }; // what stands on the ground follows it
  let autoSoldAcc = 0, autoSoldT = 0, autoSoldMats = {};
  // tipped into the Annahme by hand: say at once what it brings; the collected message every 15 s then leaves it out
  const pitSold = (mats, kg, quiet) => { let worth = 0; for (const m in mats) { worth += mats[m] * game.sellPrice(m); autoSoldMats[m] = (autoSoldMats[m] || 0) - mats[m]; } autoSoldAcc -= worth; ui.toast(`${t('sold')}: ${soldText(mats, kg)} → +${eur(worth)}`, 'good', 4500); if (!quiet) sfx.pour(kg); sfx.coins(); };
  const num1 = (v) => v.toLocaleString(settings.lang === 'en' ? 'en-US' : 'de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const dockName = (id) => { if (id === 'abwurf') return t('pitName'); if (id === 'weiche') return t('switchName'); const it = PLACEABLES.find((x) => x.id === id); return it ? tn(it.name) : id; };
  // 0.5.86: transfer stations were removed and refunded – say so once
  if (state.beltNews) { delete state.beltNews; setTimeout(() => ui.toast(t('beltNews'), 'bad', 14000), 3500); } // 0.5.318
  if (state.beltRefund) { const R = state.beltRefund; delete state.beltRefund; setTimeout(() => ui.toast(t('beltRefund').replace('{m}', R.m).replace('{e}', eur(R.money)), 'good'), 3500); } // 0.5.231
  if (siteMoved) setTimeout(() => ui.toast(t('siteMoved') + (siteMoved.n ? ' ' + t('siteBack').replace('{n}', siteMoved.n) : ''), 'good', 12000), 2500); // 0.5.289
  if (state.stockOut) { const R = state.stockOut; delete state.stockOut; setTimeout(() => ui.toast(`${t('stockOut').replace('{eur}', eur(R.money))}${R.sacks ? ' ' + t('stockSacks').replace('{n}', R.sacks) : ''}`, 'good', 12000), 3000); } // 0.5.320
  if (state.stationRefund) { const R = state.stationRefund; delete state.stationRefund; setTimeout(() => ui.toast(t('stationRefund').replace('{n}', R.n).replace('{eur}', eur(R.money)), 'good'), 3000); }
  contViews.update();
  // people lift on the excavator's conveyor tower: up when you stand in the pit, otherwise down
  const rideSrad = (p) => { const E = liftEnds(p, world), a = [ctrl.x, ctrl.y, ctrl.z]; srRide = { t: 0, path: liftPath(a, ctrl.y < p.ry - 1.2 ? E.up : E.down, E.shaft) }; sfx.liftClunk(); };
  // silo: how much is inside, of what, and whether its gate is open
  const storeLine = (p, nm) => { const whole = (v) => `${Math.round(v).toLocaleString(settings.lang === 'en' ? 'en-US' : 'de-DE')} kg`, L = p.load || {}, kg = loadSum(L), cap = capOf(p), top = Object.keys(L).filter((m) => L[m] >= 0.5).sort((a, b) => L[b] - L[a]);
    return `${nm}: ${whole(kg)} / ${whole(cap)} (${Math.round(kg / cap * 100)} %)${top.length ? ' · ' + top.slice(0, 3).map((m) => `${tn(MATERIALS[m] ? MATERIALS[m].name : { de: m, en: m })}${top.length > 1 ? ' ' + whole(L[m]) : ''}`).join(', ') + (top.length > 3 ? ' …' : '') : ''} · ${p.shut ? t('gateShut') : t('gateOpenState')}`; };
  // position in front of the player on the ground (for putting containers down)
  let skyT = 0, skySeen = 1, skyNow = 1;
  let wasClimbing = false, darkNow = false, liftWasMoving = false, cableT = 0, machSndT = 0, lastHz = null, hzWarnT = 0, waterPlane = null;
  const frontSpot = (dist) => {
    const x = ctrl.x + Math.sin(camera.yaw) * dist, z = ctrl.z + Math.cos(camera.yaw) * dist;
    return { x, y: contViews.groundY(x, ctrl.y + 0.6, z), z, yaw: camera.yaw };
  };
  // ---- the five places (0.5.277, see game/inventar.js) ----
  const toolViews = new ToolViews(scene, contViews, game); contViews.shopY = B.shopY;
  const wandViews = new WandViews(scene, game, { x: LAYOUT.shop.x, y: B.shopY, z: LAYOUT.shop.z, rot: LAYOUT.shop.rot });
  const toolName = (id) => tn(TOOLS.find((x) => x.id === id).name);
  const slotFail = (r) => { if (r.reason !== 'slotEmpty') { ui.toast(t('fail_' + r.reason), 'bad'); sfx.error(); } };
  const useSlot = (i) => { if (rig.barrowAnim || karre.busy) return; const r = game.dispatch({ type: 'slot', i }); if (r.ok) sfx.click(); else slotFail(r); };
  const dropTool = (id) => { const r = game.dispatch({ type: 'dropTool', id, ...frontSpot(0.9) }); if (r.ok) { ui.toast(`${toolName(r.id)} ${t('toolDropped')}`); sfx.click(); } };
  const takeLying = (l) => { const r = game.dispatch({ type: 'takeTool', id: l.id, k: l.k }); if (r.ok) sfx.click(); else slotFail(r); };
  const openBag = () => {
    input.unlock();
    ui.openBag(game, {
      chest: () => (game.isOpen() || inShop(ctrl.x, ctrl.z)) && Math.hypot(ctrl.x - LAYOUT.shopDoor.x, ctrl.z - LAYOUT.shopDoor.z) < CHEST_REACH && Math.abs(ctrl.y - grid.heightAt(LAYOUT.shopDoor.x, LAYOUT.shopDoor.z)) < 4,
      do: (cmd) => { const r = game.dispatch(cmd); if (!r.ok) slotFail(r); else sfx.click(); ui.refresh(); },
      drop: (q) => { if (q.t) dropTool(q.t); else if (state.held === q.c || game.dispatch({ type: 'slot', i: state.slots.indexOf(q) }).ok) { game.dispatch({ type: 'dropCont', ...frontSpot(0.55) }); sfx.click(); } ui.refresh(); },
      dropFind: (i) => { const r = game.dispatch({ type: 'dropFind', i, ...frontSpot(0.55) }); if (r.ok) sfx.click(); else { ui.toast(t('fail_notHere'), 'bad'); sfx.error(); } ui.refresh(); },
    }, relockAfterClose);
  };
  const scaleNear = () => contViews.near(LAYOUT.buyerScale.x, LAYOUT.buyerScale.z, 7);
  let flashlight = false;
  game.on((ev) => {
    if (ev.type === 'flipped') builder.onFlipped(ev.list);
    if (ev.type === 'placed') { builder.onPlaced(ev.p); dugAt.push({ x: ev.p.x, z: ev.p.z, r: 3 }); sfx.click(); const w = digs(ev.p.t) ? beltShort(game, ev.p.t, isDe()) : ''; if (w) ui.toast(w, 'bad', 12000); }
    if (ev.type === 'trackCut') builder.onCut(ev.p, ev.index);
    if (ev.type === 'switch' && Math.hypot(ev.sw.x - ctrl.x, ev.sw.z - ctrl.z) < 25) sfx.couple();
    if (ev.type === 'ladderUp') { builder.onLadderUp(ev.index); sfx.click(); }
    if (ev.type === 'autoSold') { autoSoldAcc += ev.total; for (const m in ev.mats) { autoSoldMats[m] = (autoSoldMats[m] || 0) + ev.mats[m]; if (rest) rest.mats[m] = (rest.mats[m] || 0) + ev.mats[m]; } }
    if (ev.type === 'hopperFull') { ui.toast(ev.t === 'lager' ? t('siloFull') : ev.shut ? t('hopperFullShut') : t('hopperFull'), 'bad'); }
    if (ev.type === 'refueled') { ui.toast(`${t('refuel')}: +${fmtKg(ev.kg)} → ${fmtKg(ev.fuel)}`, 'good'); sfx.click(); }
    if (ev.type === 'beltSwap') { if (ev.add) builder.onPlaced(ev.p); else builder.onUnplaced(ev.index); }
    if (ev.type === 'builtIn') { builder.fitBelts(ev.rests); ui.toast(t('builtIn').replace('{what}', tn(PLACEABLES.find((x) => x.id === ev.p.t).name)).replace('{m}', num1(ev.cut)).replace('{e}', eur(ev.back)), 'good'); }
    if (ev.type === 'undone') { builder.fitBelts(ev.belts); const nm = tn(PLACEABLES.find((x) => x.id === ev.item).name); ui.toast(`${t('undone')}: ${nm}${ev.n > 1 ? ` (${ev.n})` : ''} · ${ev.money < 0 ? '−' : '+'}${eur(Math.abs(ev.money))}`, 'good'); sfx.click(); }
    if (ev.type === 'beltClosed') { builder.fitBelts([ev.p]); ui.toast(t('beltClosed').replace('{m}', num1(ev.len)).replace('{e}', eur(ev.cost)), 'good'); }
    if (ev.type === 'unplaced') { builder.onUnplaced(ev.index); dugAt.push({ x: ev.p.x, z: ev.p.z, r: 3 }); if (ev.falls && ev.falls.length) heapViews.fall(ev.p, ev.falls); const nm = tn(PLACEABLES.find((x) => x.id === ev.item).name); if (!ev.quiet) ui.toast(`${nm} ${t(ev.auto ? 'returned' : 'pickedUp')}: +${eur(ev.money)}`, ev.auto ? '' : 'good'); }
    if (ev.type === 'container') { const c = CONTAINERS.find((x) => x.id === ev.id); ui.toast(`${t('containerNow')}: ${tn(c.name)}`); }
  });
  const act = (cmd) => {
    if (cmd.type === 'buyContainer') {
      const D = LAYOUT.shopDoor, off = (s0) => (s0.conts.length % 4) * 0.9 - 1.3;
      cmd.deliver = { x: D.x - 2.7, y: null, z: D.z + off(state), yaw: -Math.PI / 2 };
      const before = state.held;
      const r = game.dispatch(cmd);
      if (r.ok && before) { const c = CONTAINERS.find((x) => x.id === (r.swapped || cmd.id)); ui.toast(`${tn(c.name)} ${t(r.belt ? 'onBelt' : r.shelf ? 'onShelf' : 'delivered')}`, 'good'); }
    } else if (cmd.type === 'buyTool') { const r = game.dispatch(cmd); if (r.ok && r.chest) ui.toast(`${toolName(cmd.id)}: ${t(r.twin ? 'chestTwin' : 'chestNew')}`, 'good'); }
    else if (cmd.type === 'buyCoal') { const D = LAYOUT.shopDoor, n = state.conts.filter((c) => c.where === 'world').length, r = game.dispatch({ ...cmd, deliver: { x: D.x - 3.6, y: null, z: D.z + 2.2 + (n % 4) * 0.7, yaw: 0 } }); if (r.ok) ui.toast(t(r.where === 'hand' ? 'sack_hand' : r.where === 'barrow' ? 'sack_barrow' : 'sack_world'), 'good', 6000); }
    else if (cmd.type === 'sell') game.dispatch({ ...cmd, near: scaleNear() });
    else game.dispatch(cmd);
    ui.refresh();
  };
  window.__dttc = { pools, game, shadowTurns, heapViews, ui, act, ctrl, camera, vm, terrain, setView: (m) => setView(m), openShop: () => ui.openShop(game, act, relockAfterClose), openMenu: () => openMenu(), state, rails, builder, grid, save: (q) => doSave(q), tablet: (p, q) => openTablet(p, q), map: () => openMap(), report: () => buildReport(), perfTest: () => startPerfTest(), perfResult: () => ({ lastPerf, perfRun }), input, handbook: () => openHandbook(), tips: () => ({ seen: [...seenTips], queue: tipQueue.slice() }) };

  // interaction & menus
  let wareLook = null;
  game.shopNear = (c) => Math.hypot(c.x - LAYOUT.shopDoor.x, c.z - LAYOUT.shopDoor.z) < 14;   // containers standing here can be sold back
  const relockAfterClose = () => {
    input.lock();
    setTimeout(() => { if (!input.locked && !ui.isOpen() && G) requestPlay(); }, 250);
  };
  const doSave = (quiet = false, fast = false) => {
    state.pos = (srDeck && srDeck.b.exit(standAt)) || (climb && climb.path.end) || [ctrl.x, ctrl.y, ctrl.z]; state.yaw = camera.yaw; // (saved on the excavator: you wake up beside it)
    const vox = grid.exportPages();
    state.digs = []; // they are part of the pages now
    return saveSlot(slot, state, vox, fast).then(() => { if (!quiet) ui.toast(t('saved'), 'good'); return true; })
      .catch((e) => { console.warn(e); ui.toast(t('saveFailed'), 'bad'); return false; });
  };
  // autosave: every 2 minutes and when the tab is hidden/closed
  const onHide = () => { if (document.visibilityState === 'hidden') doSave(true, true); };
  const onPageHide = () => doSave(true, true);
  document.addEventListener('visibilitychange', onHide);
  addEventListener('pagehide', onPageHide);
  // bug report (F9 / menu): everything needed to understand a problem, copy or save as file
  const buildReport = () => {
    const nf = (v, d = 0) => Number(v || 0).toFixed(d);
    const M = meter.sum(), clock = (ms) => new Date(performance.timeOrigin + ms).toLocaleTimeString('de-DE');
    let gpu = '-'; try { const gi = engine.getGlInfo(); gpu = `${gi.vendor} · ${gi.renderer} · WebGL ${engine.webGLVersion}`; } catch (e) { /* ignore */ }
    const cnt = {}; for (const p of state.placed) cnt[p.t] = (cnt[p.t] || 0) + 1;
    const grids = gridSummary(game).map((g, i) => `  Netz ${i + 1}: ${nf(g.used)} / ${nf(g.cap)} kW, ${g.gens} Gen. (${nf(g.fuel)} kg Kohle), ${g.wind} Windr., ${g.geo} Erdw., ${g.batts} Akku`).join('\n') || '  –';
    const iss = collectIssues(game, logi, rails).map((x) => `  ${x.p.t} bei ${nf(x.p.x, 1)}/${nf(x.p.y, 1)}/${nf(x.p.z, 1)}: ${x.kind}${x.p.blk && (x.kind === 'srBlocked' || x.kind === 'tbmBlocked') ? ` (im Weg: ${x.p.blk[0]} bei ${x.p.blk[1]}/${x.p.blk[2]})` : ''}`).join('\n') || '  –';
    const log = (window.__dttcLog || []).slice(-25).map((e) => `  [${e.t}] ${e.kind}: ${e.msg}`).join('\n') || '  keine';
    return [
      `Down to the Core – Fehlerbericht`,
      `Version ${VERSION} (${BUILD_TIME}) · ${new Date().toLocaleString('de-DE')}${DEV ? ' · DEV' : ''}`,
      `Browser: ${navigator.userAgent}`,
      `Babylon.js ${(window.BABYLON && BABYLON.Engine && BABYLON.Engine.Version) || "?"} · Grafik: ${gpu} · Stufe ${settings.quality}${settings.shadows === false ? ' ohne Schatten' : ''} · Skalierung ${engine.getHardwareScalingLevel().toFixed(2)} · ${innerWidth}×${innerHeight}${mains ? (mains.charging ? ' · am Netzteil' : ` · auf Akku (${Math.round(mains.level * 100)} %)`) : ''} · Blick ${Math.round(((camera.yaw * 180 / Math.PI) % 360 + 360) % 360)}° / ${Math.round(-camera.pitch * 180 / Math.PI)}°`,
      `FPS (letzte ${nf(M.secs)} s Spielzeit): Ø ${nf(M.fps)} · schlechteste 5 % ${nf(M.worst)} · dynamische Auflösung ${settings.dynRes ? 'an' : 'aus'} · Draw Calls ${scene.getEngine()._drawCalls ? scene.getEngine()._drawCalls.current : '-'} · aktive Meshes ${scene.getActiveMeshes().length}`,
      ``,
      `Spielstand: Platz ${slot} · „${state.name}“ · Tag ${state.day} ${String(Math.floor(state.minute / 60)).padStart(2, '0')}:${String(Math.floor(state.minute % 60)).padStart(2, '0')} · ${nf(state.money, 2)} € · Durchgang ${(state.meta && state.meta.runs) || 1}`,
      `Position: ${nf(ctrl.x, 2)} / ${nf(ctrl.y, 2)} / ${nf(ctrl.z, 2)} · Tiefe ${nf(grid.heightAt(ctrl.x, ctrl.z) - ctrl.y, 1)} m · max. ${nf(state.stats.maxDepth)} m · Gesundheit ${nf(state.health)} · Ausdauer ${nf(state.stamina)}`,
      `Bewegung: ${ctrl.freeDirs()} von 8 Richtungen frei · Wandkontakt ${ctrl.penetration(ctrl.x, ctrl.y, ctrl.z)} · ${ctrl.grounded ? 'steht' : 'in der Luft'}${ctrl.crouch ? ' · geduckt' : ''} · Hindernis ${ctrl.blockedColliders(ctrl.x, ctrl.y, ctrl.z) ? 'ja' : 'nein'} · Leiter in der Nähe: ${(() => { const L = state.placed.filter((p) => p.t === 'leiter').map((p) => [Math.hypot(p.x - ctrl.x, p.z - ctrl.z), p.y - ctrl.y]).sort((a, b) => a[0] - b[0])[0]; return L ? `${nf(L[0], 1)} m entfernt, Fuß ${nf(L[1], 1)} m höher` : 'keine'; })()} · Höhe bis oben ${nf(grid.heightAt(ctrl.x, ctrl.z) - ctrl.y, 1)} m`,
      `Werkzeug ${state.tool} · Behälter ${game.held() ? game.held().id : '-'} · Baumodus ${builder.active ? 'an' : 'aus'} · Weltseiten ${grid.pages.size}`,
      `Gebaut: ${Object.entries(cnt).map(([k, v]) => `${k} ${v}`).join(', ') || '-'}`,
      `Stromnetze:\n${grids}`,
      `Störungen:\n${iss}`,
      ...reportLines(meter, resol, performance.now(), clock),
      `Leistungstest${lastPerf ? ` (${clock(lastPerf.at)}, Skalierung ${lastPerf.scale.toFixed(2)})` : ''}: ${lastPerf ? lastPerf.map((r) => `${r.name} ${nf(r.fps)} FPS${r.dc !== null ? ` / ${nf(r.dc)} DC` : ''}${r.cpu ? ` / CPU ${nf(r.cpu, 1)} ms` : ''}${r.gpu ? ` / GPU ${nf(r.gpu, 1)} ms` : ''}`).join(' · ') : 'noch nicht gemacht (Menü → Leistungstest)'}`,
      `Fehler/Warnungen:\n${log}`,
    ].join('\n');
  };
  const openReport = () => { input.unlock(); ui.openReport(buildReport(), relockAfterClose); };
  // the tablet (Tab, 0.5.350) and the mine map (M)
  const busyHands = () => srDeck || game.held() || rig.digT >= 0 || wasClimbing || rig.barrowAnim;
  const tabletData = () => {
    const H = (p) => grid.heightAt(p.x, p.z) - p.y;
    return { issues: collectIssues(game, logi, rails).map((x) => ({ name: tn((PLACEABLES.find((q) => q.id === x.p.t) || { name: { de: x.p.t, en: x.p.t } }).name), depth: Math.max(0, H(x.p)), msg: t('issue_' + x.kind) })),
      grids: gridSummary(game).map((g) => ({ ...g, depth: Math.max(0, H(g)) })) };
  };
  // Hanne calls (0.5.364)
  const answerCall = (back = false) => { // back: you call her from the tablet, then she picks up at once
    const c = phone.call || phone.open; if (!c) return; phone.answer(); ringCard(ui, null); input.unlock(); sfx.click();
    openCall(ui, c, { back, hands: camera.mode === 'fp' && !back, key: input.bind.inventory, ring: () => sfx.ring(), click: () => sfx.click(), time: () => [state.minute / 60, state.minute % 60].map((v) => String(Math.floor(v)).padStart(2, '0')).join(':'), act: (cmd) => { const r = game.dispatch({ ...cmd, deliver: frontSpot(0.8) }); if (r && r.ok) sfx.buy(); return r; }, icon: (g) => taskPic({ eimer: 'upgrade1', schaufel: 'shovel1', rat: 'skill1' }[g]),
      heard: () => game.dispatch({ type: 'callHeard', id: c.id }), onClose: (taken, heard) => { // hung up in the middle: this call is over for good, a present not taken yet is gone (Julian)
        if (taken && !heard) { const lost = c.id === 'start' && !state.calls.gift; game.dispatch({ type: 'callHeard', id: c.id, cut: 1 }); ui.toast(t(lost ? 'callCutGift' : 'callCut'), '', 6000); }
        phone.end(taken); relockAfterClose(); } });
  };
  const openTablet = (page = 'home', part = null) => {
    input.unlock();
    ui.openTablet(game, { call: settings.calls !== false && phone.open ? () => answerCall(true) : null, data: tabletData, goals: goalRows, task: (g) => taskRow({ g }), act, key: input.key('inventory'), depth: () => grid.heightAt(ctrl.x, ctrl.z) - ctrl.y, map: () => openMap(() => openTablet()), book: () => openHandbook(() => openTablet()), onClose: relockAfterClose,
      pick: (id) => {
        if (!builder.active && busyHands()) { ui.toast(t('buildBusy'), 'bad'); sfx.error(); return; }   // building only with free hands
        ui.close(); builder.select(id); builder.moveOnly = false; if (!builder.active) builder.toggle(true); sfx.click();
        if (!state.stats.build) { state.stats.build = 1; game.goalCheck(); }
      } }, page, part);
  };
  let mapAxis = 'x';
  const openMap = (back = null) => {
    // dug rock from the stored pages: air where there was rock, projected on the chosen axis
    const dug = [], seen = new Set(), vs = grid.vs;
    for (const [key, pg] of grid.pages) {
      const pi = key % 64, pk = Math.floor(key / 64) % 64, pj = Math.floor(key / 4096);
      for (let idx = 0; idx < 4096; idx += 1) {
        if (pg[idx] > 0) continue;
        const li = idx & 15, lj = (idx >> 4) & 15, lk = idx >> 8, i = pi * 16 + li, j = pj * 16 + lj, k = pk * 16 + lk;
        if (grid.base(i, j, k) <= 0) continue; // was air anyway
        const x = grid.x0 + i * vs, y = grid.y0 + j * vs, z = grid.z0 + k * vs, a = mapAxis === 'x' ? x : z;
        const d = grid.heightAt(x, z) - y, cell = Math.round(a * 2) + ':' + Math.round(Math.log10(1 + Math.max(0, d) / 5) * 300);
        if (seen.has(cell)) continue; seen.add(cell); dug.push(a, d);
      }
    }
    const objs = [];
    for (const o of builder.objs) {
      const p = o.p; if (!p) continue;
      const a = mapAxis === 'x' ? p.x : p.z, d = grid.heightAt(p.x, p.z) - p.y;
      if (p.t === 'aufzug') objs.push({ t: 'aufzug', a, d, d2: d - (o.lift ? o.lift.bottom : 0) });
      else if (p.t === 'gleis' || p.t === 'gleis_kurve') objs.push({ t: 'gleis', a, d });
      else if (!['leiter', 'grubenlampe', 'baustrahler', 'verteiler', 'strommast'].includes(p.t)) objs.push({ t: p.t, a, d, c: ['generator', 'windrad', 'solar', 'akku', 'bleispeicher', 'geothermie'].includes(p.t) ? '#7be07b' : '#e0a21a' });
    }
    input.unlock();
    ui.openMap({ dug, objs, regions: REGIONS, axis: mapAxis, player: { a: mapAxis === 'x' ? ctrl.x : ctrl.z, d: grid.heightAt(ctrl.x, ctrl.z) - ctrl.y }, swap: () => { mapAxis = mapAxis === 'x' ? 'z' : 'x'; openMap(back); } }, back || relockAfterClose);
  };
  const openTimes = () => { input.unlock(); ui.openTimes(game.s, best, (id) => { dropTime(best, id); saveBest(best); }, relockAfterClose); };
  // restart with bonus: new world, Kernsplitter and perks carry over
  const openPrestige = () => {
    input.unlock();
    ui.openPrestige(game, (draft) => {
      const n = prestigeState(state, draft);
      saveSlot(slot, n, null).finally(() => startGame(n, slot));
    }, relockAfterClose);
  };
  ui.onPrestige = openPrestige;
  let achT = 0;
  const openMenu = () => {
    ui.openMenu({
      save: doSave, input, game,
      settingsChanged: (k) => {
        if (k === 'volume') setVolume(settings.volume);
        if (k === 'sfx') setSfx(settings.sfx !== false);
        if (k === 'music') setMusic(settings.music !== false);
        if (k === 'view') camera.mode = settings.view === 'tp' ? 'tp' : 'fp';
        if (k === 'fov') camera.cam.fov = settings.fov * Math.PI / 180;
        if (k === 'lang') input.lang = settings.lang;
        if (k === 'dynRes' && !settings.dynRes) { resol.reset((QUALITY[settings.quality] || QUALITY.hoch).scale()); applyScale(); } // switched off = full sharpness again
        if (k === 'meadow' && nature.setWide) nature.setWide(settings.meadow !== false);
        if (k === 'shadows') setShadows(settings.shadows !== false);
        if (k === 'quality') { const qq = QUALITY[settings.quality]; resol.reset(qq.scale()); applyScale(); setSSAO(qq.ssao); ui.toast(settings.lang === 'en' ? 'Shadow/vegetation detail applies after restart.' : 'Schatten-/Vegetationsdetails greifen nach Neustart.'); }
      },
      mainMenu: () => { ui.close(); doSave(true).finally(() => { G && G.dispose(); G = null; showStartMenu(); }); },
      onClose: () => { if (G) relockAfterClose(); },
    });
    // extra: rescue button
    const mb = document.querySelector('.panel.menu .menugrid'), tb = document.querySelector('.panel.menu .menugrid.tools');
    const en = settings.lang === 'en';
    const add = (host, txt, fn) => { if (!host) return; const x = document.createElement('button'); x.className = 'buy big ghost'; x.textContent = txt; x.onclick = fn; host.appendChild(x); };
    add(mb, en ? '🎒 Inventory' : '🎒 Inventar', () => { openBag(); });
    add(mb, en ? '🏠 Back to the shop' : '🏠 Zurück zum Laden', () => { spawn(); ui.close(); });
    add(mb, en ? '⏱ Best times' : '⏱ Bestzeiten', () => { openTimes(); });
    add(mb, en ? '🔄 Restart with bonus …' : '🔄 Neustart-Bonus …', () => openPrestige());
    add(tb, en ? 'Bug report (F9)' : 'Fehlerbericht (F9)', () => openReport());
    add(tb, en ? 'Performance test' : 'Leistungstest', () => { ui.close(); relockAfterClose(); startPerfTest(); });
  };
  input.onLockChange = (locked) => { if (!locked && G && !ui.isOpen()) openMenu(); };
  const escHandler = (e) => { if (e.code === 'Escape' && ui.isOpen() && ui.panel.kind !== 'start' && ui.panel.kind !== 'click' && performance.now() - (ui.openedAt || 0) > 400) ui.close(); };
  addEventListener('keydown', escHandler);

  // loop state
  let sunDirNow = V3(0, 1, 0);
  let perf = null, underNow = 0, deepNow = 0, lookNow = lookAt(1, 0, 0);
  if (DEV) { try { perf = new BABYLON.SceneInstrumentation(scene); perf.captureFrameTime = true; perf.captureRenderTime = true; perf.captureActiveMeshesEvaluationTime = true; } catch (e) { perf = null; } }
  let time = 0, hudT = 0, fpsT = 0, saveT = 0, stepAcc = 0, regenDelay = 0, lastDay = -1, scaleT = 0, scaleKey = '', boardSeen = '', timesSeen = '', pantAt = 0, aim = null;
  const ctx = {
    setShadows,
    dispose() {
      engine.stopRenderLoop(); try { gpuInst && gpuInst.dispose(); } catch (e) { /* ignore */ } removeEventListener('keydown', escHandler); document.removeEventListener('visibilitychange', onHide); removeEventListener('pagehide', onPageHide); input.onLockChange = null; input.unlock(); scene.dispose();
    },
  };

  setLoading('Shader …', 0.92); await nextFrame();
  const ready = await Promise.race([new Promise((res) => scene.executeWhenReady(() => res(true))), new Promise((res) => setTimeout(() => res(false), 12000))]);
  if (!ready) terrain.checkFallback();
  else setTimeout(() => terrain.checkFallback(), 10000);

  // ---- rest until 6 o'clock (0.5.286) ----
  let rest = null; const s0Full = () => { state.stamina = game.maxStamina(); state.health = 100; };
  const restStep = (h) => {
    game.tick(h); rest.note(stopWatch(state.placed, h)); game.powerTick(h); logi.tick(h);
    for (const o of builder.lifts()) { const g = logi.autoTarget(o.lift, h); if (g !== null) builder.callLift(o, g); }
    game.tbmTick(h); game.raeumerTick(h); game.baggerTick(h); game.sradTick(h); rails.tick(h); builder.tickEimer(h, null, 0, state.stamina); tickCages(state.shafts, h, state.conts); builder.tickLifts(h, ctrl);
    game.hazardTick(h, ctrl.x, ctrl.y, ctrl.z, 0); achT += h; if (achT >= 1) { achT = 0; game.achCheck(); }
  };
  // how far the current goal is: “320 von 500 kg” (0.5.315)
  // the open goals as rows for the box on the left and the tablet (all = also with the short name)
  const taskRow = ({ g, way, done }) => {
    const no = !done && g.needs && g.needs(state), num = (v) => v.toLocaleString(isDe() ? 'de-DE' : 'en-US'), pay = [g.reward && `${num(g.reward)} €`, g.p && pts(g.p)].filter(Boolean).join(' + ');
    return { id: g.id, name: tn(g.n), way: way ? tn(way.name) : '', pay, done, head: `${done ? '✓ ' : ''}${tn(g.n)} · ${pay}`, text: done ? '' : tn(g.text), note: no ? tn(no) : !done && g.hint && g.hint(state) ? tn(g.hint(state)) : '', prog: g.prog && !done ? goalProg(g.prog(state)) : null };
  };
  const goalRows = () => game.goals().map(taskRow);
  const boxRows = () => game.goals().map((q) => boxRow(taskRow(q), q.g.prog ? q.g.prog(state) : null, isDe()));   // the box on the left (0.5.360)
  const goalProg = ([have, need, unit]) => { const de = isDe(), v = Math.min(need, Math.max(0, have)), f = (x) => (unit === 'm' && need < 100 ? Math.floor(x * 10) / 10 : Math.floor(x)).toLocaleString(de ? 'de-DE' : 'en-US'); return { text: `${f(v)} ${de ? 'von' : 'of'} ${f(need)} ${unit}`, part: v / need }; };
  // the shop closes at midnight: say so an hour before (75 s) and when it is shut, and how to skip the night
  let noted = '';
  const shopNote = () => {
    const h = state.minute / 60, k = h >= 23 ? 'a' : h < 4 ? 'b' : '', key = k + (k === 'a' ? state.day : state.day - 1); if (!k || rest || key === noted || ui.isOpen()) return;
    noted = key; ui.toast(t(k === 'a' ? 'shopSoon' : 'shopShut'), '', 10000);
  };
  // sliding doors of the shop (0.5.342)
  const shopDoor = new ShopDoor(game.isOpen()), doorL = LAYOUT.shop, dc = Math.cos(doorL.rot), ds = Math.sin(doorL.rot), inDoor = (x, z) => { const dx = x - doorL.x, dz = z - doorL.z; return [dx * dc - dz * ds, dx * ds + dz * dc]; };
  let doorA = -1;
  const doorTick = (dt) => {
    if (!B.doors) return; const near = Math.hypot(ctrl.x - doorL.x, ctrl.z - doorL.z) < 20 && Math.abs(ctrl.y - B.shopY) < 3, b = near && ctrl.barrow, open = game.isOpen();
    const me = near ? [inDoor(ctrl.x, ctrl.z), ...(b ? [0.6, 1.2, 1.8].map((d) => inDoor(ctrl.x + b.fx * d, ctrl.z + b.fz * d)) : [])] : null;
    const things = open || shopDoor.a === 0 ? [] : state.conts.filter((c) => c.where === 'world' && Math.hypot(c.x - doorL.x, c.z - doorL.z) < 6).map((c) => inDoor(c.x, c.z));
    const ev = shopDoor.update(dt, open, me, things); B.doors.solid.off = !shopDoor.shut;
    if (shopDoor.a !== doorA) { doorA = shopDoor.a; for (const s of [-1, 1]) B.doors.set(s, shopDoor.at(s)); B.doors.note(!open && doorA < 0.5); }
    if (ev && near) sfx.liftClunk();
  };
  const atShutDoor = () => { if (!shopDoor.shut || builder.active) return false; const [x, z] = inDoor(ctrl.x, ctrl.z); return Math.abs(x) < 1.8 && z > 3.9 && z < 5.6 && Math.abs(ctrl.y - B.shopY) < 2; };
  const openRest = () => { if (!canRest(state.minute) || rest) return; rest = new Rest(state); input.unlock(); ui.openRest(rest, () => { rest = null; relockAfterClose(); }); };

  engine.runRenderLoop(() => {
    const cpu0 = performance.now(); lastPart.belt = cpuPart.belt; lastPart.draw = cpuPart.draw; // (of the frame before, like cpuMs)
    let dt = Math.min(0.05, engine.getDeltaTime() / 1000);
    if (!(dt > 0)) dt = 0.016;
    time += dt;
    const playing = input.locked && !ui.isOpen();
    if (rest) { // resting on the bench: the machines run on in small steps, many per picture
      if (!rest.done && rest.run(restStep, () => performance.now(), undefined, dt)) { s0Full(); doSave(true); }
      ui.restUpdate(rest, [...rest.stops.values()].map(stopText));
    }
    if (playing) { game.tick(dt); if (stopWatch(state.placed, dt).length) sfx.error(); }
    const s = state, tool = game.tool();

    // --- look & tool switching ---
    if (playing) {
      camera.rotate(input.dx, input.dy, 0.0022 * settings.sens, settings.invertY);
      if (playing && input.hitAction('move') && !builder.moving && builder.hoverIndex >= 0 && canMove(s.placed[builder.hoverIndex])) {
        // move a machine: works from normal play too (switches into build mode) – only with free hands
        const hi = builder.hoverIndex;
        if (!builder.active && busyHands()) ui.toast(t('buildBusy'), 'bad');
        else { const was = builder.active; if (!was) builder.toggle(true); if (builder.startMove(hi)) { builder.moveOnly = !was; sfx.click(); } } // (from normal play: back to it afterwards)
      }
      if (builder.active && game.held()) builder.toggle(false);
      if (builder.active) {
        if (input.wheel) { if (builder.route && (builder.selId === 'band' || builder.selId === 'steilband' || builder.selId === 'gleis')) builder.raise(-Math.sign(input.wheel)); else builder.cycle(input.wheel); }
        if (input.hitAction('rotate')) {
          if (!builder.canFlip()) builder.rotate();
          else { const idx = builder.runOf(builder.hoverIndex), end = s.placed[idx[0]], r = game.dispatch({ type: 'flipBelts', index: idx }); // (what was the start is the new end)
            if (r.ok) { sfx.click(); const on = logi.targetOf(end, logi.nodes()); ui.toast(`${t('beltFlipped')} · ${r.len.toLocaleString(settings.lang === 'en' ? 'en-US' : 'de-DE')} m${on ? '' : ' · ' + t('beltOpenEnd')}`, on ? 'good' : ''); } else { ui.toast(t('fail_' + r.reason) || '', 'bad'); sfx.error(); } }
        }
      } else {
        for (let i = 0; i < PLACES; i++) if (input.hit('Digit' + (i + 1))) useSlot(i);
        if (input.wheel) { const i = wheelSlot(s, Math.sign(input.wheel)); if (i >= 0) game.dispatch({ type: 'slot', i, keep: true }); }
      }
      // G = pick up / put down buckets, sacks and tools (same key both ways); wheelbarrow and mine cart have their own key (0.5.334)
      if (!srDeck && input.hitAction('container')) {
        if (game.holdingBarrow()) { ui.toast(t('barrowKey'), 'bad'); }
        else if (game.held()) {
          const l = toolViews.nearest(ctrl.x, ctrl.y, ctrl.z, PICK_REACH.tool); if (l) takeLying(l); else { game.dispatch({ type: 'dropCont', ...frontSpot(0.55) }); sfx.click(); }
        } else {
          const c = contViews.nearest(ctrl.x, ctrl.y, ctrl.z, PICK_REACH.cont, notBarrow), l = toolViews.nearest(ctrl.x, ctrl.y, ctrl.z, PICK_REACH.tool);
          if (l && (!c || l.d < Math.hypot(c.x - ctrl.x, c.z - ctrl.z))) takeLying(l);
          else if (!c) dropTool();   // nothing near: put down the tool in your hand
          else { game.dispatch({ type: 'takeCont', uid: c.uid, drop: frontSpot(0.6) }); sfx.click(); }
        }
      }
      if (input.hitAction('lamp')) {
        if (s.gear.includes('taschenlampe')) { flashlight = !flashlight; ui.toast(flashlight ? t('flashOn') : t('flashOff')); sfx.click(); }
        else ui.toast(t('noFlash'), 'bad');
      }
      if (input.hitAction('bag') && !builder.active) openBag();
      if (input.hitAction('handbook')) openHandbook();
      if (input.hitAction('view')) setView(camera.mode === 'fp' ? 'tp' : 'fp');
      if (input.hitAction('inventory') || input.hitAction('build')) { // Tab: the home screen; while building: back to the parts. (On the controller the build button goes straight to the app.)
        if (phone.call && !builder.active) answerCall();
        else if (builder.active) { if (builder.moving) builder.cancelRoute(); openTablet('bauen', builder.selId); } else openTablet(input.hitAction('build') ? 'bauen' : 'home');
      }
      if (input.hitAction('map') && !builder.active) openMap();
      if (input.hitAction('geologist') && (s.skills.geologe || 0) > 0) {
        if (oreScan.cool > 0) ui.toast(t('scanWait').replace('{s}', Math.ceil(oreScan.cool)));
        else {
          const n = oreScan.scan((x, y, z) => grid.solid(x, y, z), (x, y, z) => gen.materialAt(x, y, z, grid.heightAt(x, z)), ctrl.x, ctrl.y + 1, ctrl.z, SCAN.ranges[s.skills.geologe]);
          ui.toast(n ? t('scanFound').replace('{n}', n) : t('scanNone'), n ? 'good' : ''); sfx.click();
        }
      }
      if (input.hit('F3')) { settings.showFps = !settings.showFps; settings.save(); }
      if (input.hit('F9')) openReport();
      // ---- test mode (only with ?dev in the address) ----
      if (DEV) {
        if (input.hit('F8')) { s.money = Math.round((s.money + 1e6) * 100) / 100; s.sp += 20; s.run.bad = 'dev'; ui.toast('DEV: +1.000.000 €, +20 Skillpunkte', 'good'); }
        if (input.hit('F6')) { s.run.bad = 'dev'; game.tick(3600 * 1200 / 86400 * 1); ui.toast('DEV: +1 Stunde', 'good'); }
        if (input.hit('F7')) { s.run.bad = 'dev'; devStamina = !devStamina; ui.toast('DEV: Unendliche Ausdauer ' + (devStamina ? 'an' : 'aus'), 'good'); }
        if (devStamina) s.stamina = game.maxStamina();
      }
    }

    // --- movement ---
    const px0 = ctrl.x, pz0 = ctrl.z;
    const f = playing ? Math.max(-1, Math.min(1, (input.down('forward') ? 1 : 0) - (input.down('back') ? 1 : 0) + (input.padMode ? input.padMoveF || 0 : 0))) : 0;
    const r = playing ? Math.max(-1, Math.min(1, (input.down('right') ? 1 : 0) - (input.down('left') ? 1 : 0) + (input.padMode ? input.padMoveR || 0 : 0))) : 0;
    const sy = Math.sin(camera.yaw), cy = Math.cos(camera.yaw);
    let mx = sy * f + cy * r, mz = cy * f - sy * r; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
    if (rig.barrowAnim || karre.busy) { mx = 0; mz = 0; } // standing still while picking up / setting down the barrow
    const moving = ml > 0.01;
    // crouch (hold C): not with the wheelbarrow / on ladders; stand up only where there is head room
    if (playing && input.down('crouch') && !game.holdingBarrow() && !wasClimbing) ctrl.crouch = true;
    else if (ctrl.crouch && ctrl.canStand()) ctrl.crouch = false;
    camera.eyeTarget = ctrl.crouch ? 1.05 : camera.mode === 'fp' && game.holdingBarrow() ? HOLD.eye : camera.mode === 'fp' && pushCart ? HOLD.eyeCart : 1.62;
    const sprint = playing && moving && !ctrl.crouch && input.down('sprint') && s.stamina > 1 && f >= 0 && game.canRun();
    // walk 4.0 m/s (0.5.315, before 3.2), Shift = run 6.2; wheelbarrow slower, no running. The first pair is for the unused skinned figure
    let speed = (rig.skinned ? (sprint && !game.holdingBarrow() ? 4.0 : 2.0) : (sprint && !game.holdingBarrow() ? 6.2 : 4.0)) * game.speedMul() * (game.holdingBarrow() ? game.barrowSpeed() * (rig.skinned ? 0.94 : 1) : 1);
    if (s.stamina <= 0.5 && !sprint) speed *= 0.85;
    speed *= game.loadSlow() * (lastHz ? lastHz.slow : 1);
    if (ctrl.crouch) speed = Math.min(speed, 1.6 * game.speedMul());
    if (pushCart) speed = Math.min(speed * game.cartMul(), (rig.skinned ? 1.5 : 3.0) * game.speedMul() * game.cartMul());
    const barrowHeld = game.holdingBarrow();
    ctrl.maxStep = 0.5; // (0.5.248: the same with the wheelbarrow – it gets you out of trenches up to about 1.4 m)
    // the wheelbarrow you push has its own footprint in front of you
    const heldB = barrowHeld && !rig.barrowAnim ? game.held() : null, bsize = heldB ? BARROW[(CONTAINERS.find((c) => c.id === heldB.id) || {}).barrow] : null;
    ctrl.barrow = bsize ? { hw: bsize.hit[0], z0: bsize.hit[1], z1: bsize.hit[2], d: 0.98, fx: sy, fz: cy, lift: BARROW_LIFT } : null;
    // ladders: one press of E takes you all the way up or down (see game/ladderclimb.js)
    if (climb && !s.placed.includes(climb.ladder.p)) climb = null; // taken down under you: you drop
    if (climb) { mx = 0; mz = 0; climb.t += dt; }
    liftR = inCage(s.shafts, [ctrl.x, ctrl.y, ctrl.z]); if (liftR && liftR.go == null) liftR = null; // riding: stand still in the cage
    if (liftR) { mx = 0; mz = 0; }
    wasClimbing = !!climb;
    game.player.x = ctrl.x; game.player.y = ctrl.y; game.player.z = ctrl.z;
    if (playing || !ui.isOpen()) game.powerTick(dt);
    builder.syncPower(dt, game.power.wind); builder.syncSigns(dt, ctrl.x, ctrl.y, ctrl.z);
    cullT -= dt; if (cullT <= 0 && !perfRun) { cullT = 0.5; builder.cull(ctrl.x, ctrl.y, ctrl.z); }
    oreScan.tick(dt);
    if (playing || !ui.isOpen()) {
      logi.tick(dt);
      // automatic lift trips (only while nobody stands on the platform)
      const onP = builder.liftAt(ctrl.x, ctrl.y, ctrl.z);
      for (const o of builder.lifts()) { if (o === onP) continue; const tgt = logi.autoTarget(o.lift, dt); if (tgt !== null) builder.callLift(o, tgt); }
    }
    if (playing || !ui.isOpen()) { game.tbmTick(dt); game.raeumerTick(dt); game.baggerTick(dt); game.sradTick(dt); rails.tick(dt); achT += dt; if (achT >= 1) { achT = 0; game.achCheck(); } }
    dugT -= dt; if (dugT <= 0 && dugAt.length) { dugT = 0.5; checkGround(); }
    builder.syncRail(dt);
    builder.syncTbm(dt); builder.syncBagger(dt); builder.syncSrad(dt, camera.cam ? camera.cam.position : ctrl, lumpMat, ctrl);
    { const b0 = performance.now(); builder.animateBelts(dt, logi.flow, lumpMat); cpuPart.belt = performance.now() - b0; }
    builder.tickEimer(dt, eimerCmd.o, eimerCmd.dir, s.stamina);
    builder.tickFans(dt);
    if (playing || !ui.isOpen()) { for (const sh of tickCages(s.shafts, dt, s.conts)) if (Math.hypot(sh.x - ctrl.x, sh.z - ctrl.z) < 20) sfx.liftClunk(); }
    if (eimerCmd.dir > 0 && eimerCmd.o && !eimerCmd.o.eimer.p.el && eimerCmd.o.eimer.moving) { s.stamina = Math.max(0, s.stamina - 3 * dt); regenDelay = 0.6; }
    doorTick(dt);
    ctrl.floors = builder.tickLifts(dt, ctrl); ctrl.floors.push(...trackFloors(s.placed, ctrl.x, ctrl.y, ctrl.z), ...shaftFloors(s.shafts, ctrl.x, ctrl.y, ctrl.z)); builder.eye = ctrl; builder.syncShafts(ctrl.x, ctrl.y, ctrl.z); if (nearScale(ctrl.x, ctrl.z)) ctrl.floors.push(...scaleFloors(B.buyerY)); if (nearShopFloor(ctrl.x, ctrl.z)) ctrl.floors.push(...shopFloors(B.shopY)); contViews.floors = ctrl.floors; // (tracks are walkable like a path)
    if (builder.liftMoving !== liftWasMoving) { sfx.liftClunk(); liftWasMoving = builder.liftMoving; }
    { let lv = 0; if (builder.liftMoving) for (const o of builder.lifts()) { if (o.lift.target === null) continue; const lp = o.lift.p; lv = Math.max(lv, liftLoudness(Math.hypot(lp.x - ctrl.x, lp.y + o.lift.y - ctrl.y, lp.z - ctrl.z), builder.liftAt(ctrl.x, ctrl.y, ctrl.z) === o)); }
      setLiftHum(builder.liftMoving && lv > 0.01, builder.movingSpeed || 1, lv); }
    if (srDeck && !builder.objs.includes(srDeck.o)) srDeck = null; // it was taken down: you drop to the ground
    const wish = [mx, mz]; if (srRide) srRide.t += dt; if (srRide || srDeck) { mx = 0; mz = 0; }
    const ev = ctrl.update(dt, { mx, mz, jump: playing && !srDeck && !climb && !liftR && !barrowHeld && !ctrl.crouch && input.hitAction('jump') && s.stamina > 5, jumpSpeed: 6.2, }, speed);
    // trying to walk but nothing moves in any direction: set the player free after a moment
    if (moving && !climb && !srRide && !srDeck && !rig.barrowAnim && Math.hypot(ctrl.x - px0, ctrl.z - pz0) < 0.25 * speed * dt) { stuckT += dt; if (stuckT > 0.8) { stuckT = 0; if (ctrl.wedged() && ctrl.freeSelf()) ui.toast(t('freed'), 'good'); } } else stuckT = 0;
    if (srRide) { const q = srRide.path.at(srRide.t); ctrl.setPos(q[0], q[1], q[2]); ctrl.vx = ctrl.vz = ctrl.vy = 0; ctrl.grounded = true; delete ev.land; if (srRide.t >= srRide.path.T) srRide = null; }
    if (climb) { const q = climb.path.at(climb.t); ctrl.setPos(q[0], q[1], q[2]); ctrl.grounded = !climb.hang && climb.t >= climb.path.T; delete ev.land;
      if (climb.t < climb.path.T) { climb.snd = (climb.snd || 0) - dt; if (climb.snd <= 0) { climb.snd = 0.42; sfx.step('path'); } } else if (!climb.hang) climb = null; }
    if (liftR) { ctrl.setPos(ctrl.x, cageY(liftR) + 0.01, ctrl.z); ctrl.vx = ctrl.vz = ctrl.vy = 0; ctrl.grounded = true; delete ev.land; setLiftHum(true, 2, 1); }
    if (srDeck) { const q = srDeck.b.step(dt, wish[0], wish[1], speed, playing && !ctrl.crouch && s.stamina > 5 && input.hitAction('jump')); if (q.jumped) ev.jump = true; ctrl.setPos(q.x, q.y, q.z); ctrl.grounded = true; delete ev.land; camera.yaw += q.dyaw; // it carries you along and turns you with it
      if (moving && !srDeck.b.climbing) { ctrl.vx = wish[0] * q.v; ctrl.vz = wish[1] * q.v; } if (srDeck.b.climbing) { srDeck.snd = (srDeck.snd || 0) - dt; if (srDeck.snd <= 0) { srDeck.snd = 0.42; sfx.step('path'); } } if (q.off) srDeck = null; }
    if (ev.jump) s.stamina = Math.max(0, s.stamina - 5);
    if (sprint) { s.stamina = Math.max(0, s.stamina - 11 * dt); regenDelay = 0.6; }
    regenDelay -= dt;
    if (regenDelay <= 0) s.stamina = Math.min(game.maxStamina(), s.stamina + game.staminaRegen() * dt);
    if (ev.land) {
      rig.land = Math.min(1, ev.land / 12);
      if (ev.land > 5) sfx.land();
      if (ev.land > 11.5) { s.health -= (ev.land - 11.5) * 9 * game.toughMul(); ui.toast(settings.lang === 'en' ? 'Ouch!' : 'Autsch!', 'bad'); }
    }
    s.health = Math.min(100, s.health + 1.5 * dt);
    {
      const dNow = Math.max(0, grid.heightAt(ctrl.x, ctrl.z) - ctrl.y);
      lastHz = game.hazardTick(dt, ctrl.x, ctrl.y, ctrl.z, dNow);
      if (playing) s.health -= lastHz.dmg;
      hzWarnT -= dt;
      if (hzWarnT <= 0) {
        if (lastHz.inWater > 0.2 && !s.placed.some((p) => p.t === 'pumpe')) { ui.toast(t('waterWarn'), 'bad'); hzWarnT = 12; }
        else if (lastHz.air < 0.6 && lastHz.gasZone) { ui.toast(t('gasWarn'), 'bad'); hzWarnT = 10; }
        else if (lastHz.temp > lastHz.limit) { ui.toast(t('heatWarn'), 'bad'); hzWarnT = 10; }
      }
      // water surface: one plane over the whole diggable block at the current water level (rock hides it elsewhere)
      if (!waterPlane) {
        waterPlane = BABYLON.MeshBuilder.CreateGround('mineWater', { width: 50, height: 50 }, scene);
        const wm = new BABYLON.PBRMaterial('mineWaterMat', scene); wm.albedoColor = new BABYLON.Color3(0.08, 0.16, 0.18); wm.alpha = 0.72; wm.roughness = 0.08; wm.metallic = 0;
        waterPlane.material = wm; waterPlane.isPickable = false;
      }
      waterPlane.isVisible = (s.haz && s.haz.water > 0.05);
      if (waterPlane.isVisible) waterPlane.position.y = lastHz.waterY;
    }
    game.player = { x: ctrl.x, y: ctrl.y, z: ctrl.z, on: 1 };
    if (s.health <= 0 || ctrl.y < -3010) {
      const lost = game.held() || s.hands.length;
      game.dispatch({ type: 'die', x: ctrl.x, y: ctrl.y, z: ctrl.z });
      ui.toast(t(lost ? 'died' : 'diedEmpty'), 'bad'); spawn();
    }
    // footsteps
    const hs = Math.hypot(ctrl.vx, ctrl.vz);
    if (ctrl.grounded && hs > 0.5) { stepAcc += hs * dt; if (stepAcc > (sprint ? 1.0 : 0.72)) { stepAcc = 0; sfx.step(pools.depthAt(ctrl.x, ctrl.y, ctrl.z) > 0.03 ? 'wasser' : gen.pathWeight(ctrl.x, ctrl.z) > 0.5 ? 'path' : 'grass'); } }

    // --- character & camera ---
    rig.root.position.set(ctrl.x, ctrl.y, ctrl.z);
    let dy = camera.yaw - rig.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    if (!rig.barrowAnim) rig.root.rotation.y += dy * (camera.mode === 'fp' ? 1 : Math.min(1, dt * 22));
    // first person: slight head bob while walking
    camera.bob = camera.mode === 'fp' && ctrl.grounded ? -Math.abs(Math.cos(vmPhase)) * 0.035 * Math.min(1, hs / 4.2) : 0;
    if (nightAcc > 0) { nightT += dt; nightW += dt; if (nightT > 1.2 || nightW > 15) { ui.toast(`🌙 ${t('nightJob')}: +${eur(nightAcc)}`, 'good', 3500); nightAcc = nightT = nightW = 0; } }
    autoSoldT += dt; if (autoSoldT > 15) { autoSoldT = 0; if (autoSoldAcc > 0.05) { const L = matText(autoSoldMats); ui.toast(`${t('autoSold')}: ${L ? L + ' → ' : ''}+${eur(autoSoldAcc)}`, 'good', 4500); sfx.coins(); autoSoldAcc = 0; autoSoldMats = {}; } }
    cableT -= dt; if (cableT <= 0) {
      cableT = 1; builder.updateCables();
      if (!s.won && (s.stats.coreSold || 0) >= 100) { s.won = true; const tm = addTime(best, s, new Date().toISOString().slice(0, 10)); saveBest(best); doSave(true); input.unlock(); ui.victory(s, () => relockAfterClose(), tm); sfx.coins(); } terrain.setLamps(builder.lampPoints(nightOf(dayNow)), ctrl.x, ctrl.y, ctrl.z);
      let gd = 99; for (const p of s.placed) if (p.t === 'generator' && p.fuel > 0) gd = Math.min(gd, Math.hypot(p.x - ctrl.x, p.y - ctrl.y, p.z - ctrl.z));
      setGenHum(gd < 25 ? 1 - gd / 25 : 0);
    }
    machSndT -= dt; if (machSndT <= 0) { machSndT = 0.2; const act = new Set(); for (const o of builder.eimerzugs()) if (o.eimer.moving && o.eimer.p.el) act.add(o.eimer.p); updateMachineSounds(s.placed, ctrl.x, ctrl.y, ctrl.z, act); }
    if (rig.barrowDropReady && rig.bucket && rig.bucket.root) {
      // set the barrow down exactly where it is now
      const p = rig.bucket.root.getAbsolutePosition();
      game.dispatch({ type: 'dropCont', x: p.x, y: contViews.groundY(p.x, ctrl.y + 0.6, p.z), z: p.z, yaw: rig.root.rotation.y });
      rig.barrowDropReady = false; rig.barrowAnim = null;
    }
    camera.shake = digShake.update(dt, settings.shake !== false && playing); // (0.5.285)
    camera.update(dt, ctrl.x, ctrl.y, ctrl.z);

    // --- aiming & digging ---
    const cp = camera.cam.position, fw = camera.fwd;
    const hit = srDeck ? null : grid.raycast(cp.x, cp.y, cp.z, fw.x, fw.y, fw.z, camera.cur + (builder.active ? 12 : tool.reach + 1.5), 0.05);
    aim = null;
    // a heap on the ground in front of you (not while building): the shovel can take it up
    let hHit = null;
    if (!srDeck && !builder.active) { hHit = rayHeaps(game.s, cp.x, cp.y, cp.z, fw.x, fw.y, fw.z, tool.reach + 1.5); if (hHit && hit && hHit.t > hit.t + 0.05) hHit = null; }
    // tools that only loosen work right through a heap (0.5.275), as long as there is ground in reach behind it
    const heapBefore = !!hHit && !!hit && !toolScoops(tool) && Math.hypot(hit.x - ctrl.x, hit.y - (ctrl.y + 1.15), hit.z - ctrl.z) <= tool.reach;
    if (heapBefore) hHit = null;
    if (hHit) {
      const dist = Math.hypot(hHit.x - ctrl.x, hHit.y - (ctrl.y + 1.15), hHit.z - ctrl.z);
      const ahead = (hHit.x - ctrl.x) * sy + (hHit.z - ctrl.z) * cy > -0.2;
      aim = { x: hHit.x, y: hHit.y, z: hHit.z, dist, inReach: dist <= tool.reach && ahead, n: hHit.n, mat: heapDominant(hHit.heap.load), heap: hHit.heap };
    } else if (hit) {
      const chest = [ctrl.x, ctrl.y + 1.15, ctrl.z];
      const dist = Math.hypot(hit.x - chest[0], hit.y - chest[1], hit.z - chest[2]);
      const ahead = (hit.x - ctrl.x) * sy + (hit.z - ctrl.z) * cy > -0.2;
      const n = grid.normalAt(hit.x, hit.y, hit.z);
      const mat = gen.materialAt(hit.x - n[0] * 0.12, hit.y - n[1] * 0.12, hit.z - n[2] * 0.12, grid.heightAt(hit.x, hit.z));
      aim = { ...hit, dist, inReach: dist <= tool.reach && ahead, n, mat };
    }
    builder.pickRay = { o: cp, d: fw, len: camera.cur + 6 };
    builder.update(aim, camera.yaw, ctrl.x, ctrl.y, ctrl.z);
    builder.updateRing(aim); ui.crossBuild(builder.active ? (builder.cross || 'idle') : null);
    // outside build mode too: aim at something you built and pick it up with X
    if (!builder.active) { if (playing && !game.held() && !pushCart) builder.hoverOnly(aim, ctrl.x, ctrl.y, ctrl.z, input.hitAction('pickup') || input.hitAction('move') ? undefined : dt); else builder.clearHover(); }
    if (builder.active) {
      marker.isVisible = false; ui.target('', null);
      const it = builder.selected();
      const routeItem = !!it && (it.id === 'gleis' || it.id === 'band' || it.id === 'steilband');
      if (playing && input.mouseHit && builder.moving) {
        const r = builder.moveClick();
        if (r.ok) { sfx.click(); if (builder.moveOnly) builder.toggle(false); } else { ui.toast(t('fail_' + r.reason) || '', 'bad'); sfx.error(); }
      } else if (playing && input.mouseHit && builder.target) {
        if (routeItem) {
          const r = builder.valid ? builder.routeClick() : null;
          if (r === 'start') sfx.click();
          else if (r && r.many) { const res = game.dispatch({ type: 'placeMany', pieces: r.many, cuts: r.cuts }); if (!res.ok) { ui.toast(t('fail_' + res.reason) || '', 'bad'); sfx.error(); } else { builder.routeContinue(r); sfx.click(); if (res.bought) ui.toast(`${t('routeBuilt')} · ${t('routeBought')} ${eur(res.cost)}`, 'good'); if (r.dock) ui.toast(t('docked'), 'good'); if (r.cuts && r.cuts.length) wantTip('weiche'); } }
          else { ui.toast(buildWhy() || '', 'bad'); sfx.error(); }
        } else if (it.id === 'becherwerk') {
          const r = builder.valid ? builder.bechClick() : null;
          if (r === 'start') sfx.click();
          else if (r === 'place') { const res = game.dispatch({ type: 'place', ...builder.target }); if (res.ok) { builder.bechFoot = null; sfx.click(); } else { ui.toast(t('fail_' + res.reason) || '', 'bad'); sfx.error(); } }
          else { ui.toast(buildWhy() || '', 'bad'); sfx.error(); }
        } else if (builder.valid) game.dispatch(builder.target.extend !== undefined ? { type: 'ladderUp', index: builder.target.extend, k: builder.target.k } : { type: builder.target.belt !== undefined ? 'buildIn' : 'place', ...builder.target });
        else { ui.toast(buildWhy() || '', 'bad'); sfx.error(); }
      }
      if (playing && (builder.route || builder.bechFoot || builder.moving) && (input.rightHit || input.hitAction('action2'))) { const back = builder.moving && builder.moveOnly; builder.cancelRoute(); if (back) builder.toggle(false); sfx.click(); }
      else if (playing && (input.rightHit || input.hitAction('action2'))) { builder.toggle(false); sfx.click(); }   // nothing begun: right click ends building (0.5.350, was B)
      if (playing && input.hitAction('pickup') && builder.hoverIndex >= 0) {
        // Shift+X: the whole line (all connected track pieces / belts)
        const idx = input.down('sprint') ? builder.lineOf(builder.hoverIndex) : [builder.hoverIndex];
        let n = 0, sum = 0; for (const i of idx.sort((a, b) => b - a)) { const r = game.dispatch({ type: 'unplace', index: i, quiet: idx.length > 1 }); if (r.ok) { n++; sum += r.money; } }
        if (idx.length > 1) ui.toast(`${n} ${t('routeRemoved')}: +${eur(sum)}`, 'good');
      }
      if (playing && builder.active && input.hitAction('undo')) {
        if (builder.moving) builder.cancelRoute();
        else { builder.cancelRoute(); const r = game.dispatch({ type: 'undoBuild' }); builder.hoverIndex = -1; if (!r.ok) { ui.toast(t('fail_' + r.reason) || '', 'bad'); sfx.error(); } }
      }
      // slim bar (0.5.350): the piece in hand; all others are in the tablet
      const nf2 = (v) => v.toLocaleString(settings.lang === 'en' ? 'en-US' : 'de-DE', { maximumFractionDigits: 2 }), costOf = (q) => `${nf2(itemPrice(s, q))} €${q.unit === 'm' ? '/m' : ''}`; // (price instead of a stock, 0.5.320)
      const slots = it ? `<div class="bsel"><div class="ico">${partImg(it.id)}</div><div><div class="bnm">${tn(it.name)}</div><div class="bcnt"><b class="${game.lacks(it) ? 'no' : ''}">${costOf(it)}</b>${it.needs ? Object.keys(it.needs).map((m) => ` + ${it.needs[m]} kg ${tn(MATERIALS[m].name)}`).join('') : ''}</div></div></div>` : `<div class="bsel"><span class="why">${t('nothingToBuild')}</span></div>`;
      const why = builder.target && !builder.valid && builder.reason ? `<span class="why">${buildWhy()}</span>` : builder.target && builder.valid && builder.noDrop ? `<span class="why">${t(builder.noDrop).replace('{k}', input.key('rotate'))}</span>` : builder.target && builder.valid && digs(builder.selId) && beltShort(game, builder.selId, isDe()) ? `<span class="why">${beltShort(game, builder.selId, isDe())}</span>` : builder.target && builder.valid && builder.selId === 'aufzug' ? `<span class="help">${t('liftShaftInfo').replace('{m}', (builder.shaftFree || 0).toLocaleString(settings.lang === 'en' ? 'en-US' : 'de-DE', { maximumFractionDigits: 1, minimumFractionDigits: 1 }))}</span>` : '';
      const hp = builder.hoverIndex >= 0 ? s.placed[builder.hoverIndex] : null;
      const lineable = hp && (hp.t === 'band' || hp.t === 'gleis' || hp.t === 'gleis_kurve');
      const hov = hp ? `<span class="help">${builder.canFlip() ? `<b>${K('rotate')}</b> ${t('beltFlip')} · ` : ''}<b>${K('pickup')}</b> ${tn(PLACEABLES.find((x) => x.id === hp.t).name)} ${t('pickUpHint').replace(/^X: ?/, '')}${lineable ? ` · <b>${K('sprint')}+${K('pickup')}</b> ${t('removeLine')}` : ''}</span>` : '';
      const rt = routeItem ? `<span class="help">${builder.route ? `${t('routeTarget')} · ${(builder.routeLen || 0).toLocaleString(settings.lang === 'en' ? 'en-US' : 'de-DE', { maximumFractionDigits: 1 })} m${builder.selId === 'band' && builder.routeSlope >= 1 ? ` · ${t('slope')} ${Math.round(builder.routeSlope)}°` : ''}${builder.selId === 'gleis' && builder.railGrade > 0.004 ? ` · ${t('slope')} ${Math.round(builder.railGrade * 100)} %` : ''}${builder.selId === 'gleis' && builder.railHigh > 0.3 ? ` · ${t('railStand')} ${num1(builder.railHigh)} m` : ''}${builder.selId ? ` · <b>${t('wheel')}</b> ${t('routeHeight')} ${(builder.up || 0).toLocaleString(settings.lang === 'en' ? 'en-US' : 'de-DE', { minimumFractionDigits: 1 })} m` : ''}${builder.routeCost > 0 ? ' · ' + t('routeBuy') + ' ' + eur(builder.routeCost) : ''}${builder.routeDock ? ` · <b class="dock">⚓ ${t('dockOn')} ${dockName(builder.routeDock)}</b>` : ''}${builder.selId !== 'gleis' ? ` · ⚡ ${t('beltNeeds')}` : ''} · <b>${t('rightClick')}/${K('action2')}</b> ${t('routeEnd')}` : `${builder.routeDock ? `<b class="dock">⚓ ${t('dockFrom')} ${dockName(builder.routeDock)}</b> · ` : ''}${t('routeStartHint')}`}</span>` : '';
      const bt = it && it.id === 'becherwerk' ? `<span class="help">${builder.bechFoot ? `${t('bechTop')} · ${(builder.bechLen || 0).toLocaleString(settings.lang === 'en' ? 'en-US' : 'de-DE', { maximumFractionDigits: 1 })} m · <b>${t('rightClick')}/${K('action2')}</b> ${t('routeEnd')}` : t('bechFootHint')}</span>` : '';
      const ln = it && it.id === 'leiter' && builder.target && builder.note ? `<span class="help">${t(['ladderNeed', 'ladderMore', 'ladderLonger'][builder.note[2] || 0]).replace('{n}', builder.note[0]).replace('{m}', builder.note[0] * 3)}${builder.note[1] < builder.note[0] ? ' ' + t('ladderShort').replace('{n}', builder.note[0] - Math.max(0, builder.note[1])) : ''}</span>` : '';
      const dk = (it && it.id === 'trichter' || builder.moving) && builder.snapDock ? `<span class="help"><b class="dock">⚓ ${t('dockOn')} ${dockName(builder.snapDock)}</b></span>` : '';
      const bi = builder.into && builder.valid ? `<span class="help"><b class="dock">⚓ ${t('buildsIn')}</b> · ${t('beltGoes').replace('{m}', num1(builder.into.cut))}</span>` : '';
      const mv = builder.moving ? `<span class="help">${t(builder.moving.p.t === 'trichter' ? 'moveBar' : 'moveAny')}</span>` : (canMove(hp) ? `<span class="help"><b>${K('move')}</b> ${t('moveHint')}</span>` : '');
      ui.buildbar(slots, `<div class="binfo">${why}${bi}${rt}${bt}${ln}${dk}${mv}${hov}${(game.undos || []).length && !builder.moving ? `<span class="help"><b>${K('undo')}</b> ${t('undoHint')} (${game.undos.length})</span>` : ''}</div><div class="help">${builder.route && (builder.selId === 'band' || builder.selId === 'steilband' || builder.selId === 'gleis') ? t('buildHelp').replace(/ · (Mausrad blättern|wheel browse)/, '').replace(/ · (Rechtsklick Ende|right click exit)$/, '') : builder.canFlip() ? t('buildHelp').replace(/ · [^·]+ (drehen|rotate)(?= ·)/, '') : t('buildHelp')}</div>`);
    } else ui.buildbar(null);
    if (!builder.active && aim && aim.inReach) {
      const own = aim.heap ? true : gen.insideProperty(aim.x, aim.z);
      const M_ = MATERIALS[aim.mat];
      const firm = !aim.heap && game.tooFirm(tool, aim.mat, gen.height(aim.x, aim.z) - aim.y);
      const pickIn = toolKind(tool.id) === 'pick', wants = playing && !wareLook && (input.mouseDown || windGo) && game.digCooldown <= 0;
      let digging = wants; // (a machine in front of the ground: 10 times a second for the display, anew for every strike)
      const way = aim.heap ? null : builder.inTheWay({ o: cp, d: fw }, camera.cur, Math.hypot(aim.x - cp.x, aim.y - cp.y, aim.z - cp.z), digging ? 0 : dt);
      const ok = aim.heap ? toolScoops(tool) : own && !way && M_.hardness <= tool.hard && !firm;
      // a pick is raised before the first blow; while you keep the button down it is still up from the last one (0.5.323). A short click also swings right through
      if (!input.mouseDown) windStop = false;
      if (pickIn && ok && wants && windUp < 1 && !windStop) { digging = false; windGo = true; } else if (!ok || !pickIn) windGo = false;
      if (aim.heap) {
        const en = settings.lang === 'en', ld = aim.heap.load, nk = (v) => v.toLocaleString(en ? 'en-US' : 'de-DE', { maximumFractionDigits: v < 10 ? 1 : 0 });
        const parts = Object.keys(ld).sort((a, b) => ld[b] - ld[a]).slice(0, 3).map((m) => `${nk(ld[m])} kg ${tn(MATERIALS[m].name)}`);
        ui.target(`${en ? 'Heap' : 'Haufen'} · ${parts.join(' · ')}${Object.keys(ld).length > 3 ? ' …' : ''}${toolScoops(tool) ? '' : en ? ' – needs shovel or hands' : ' – mit Schaufel oder Händen aufnehmen'}`, ok);
      } else if (way) ui.target(t('fail_machineFront').replace('{what}', nameOf(way)), false);
      else ui.target(own ? `${tn(M_.name)} · ${t('hardness')} ${M_.hardness < 99 ? M_.hardness : '∞'}${M_.hardness > tool.hard ? ' – ' + t('fail_tooHard') : firm ? ' – ' + t('fail_firmSoil') : M_.hardness >= LOOSE.from ? (settings.lang === 'en' ? ' – loosens (pile beside or behind you)' : ' – löst (Schutt neben oder hinter dir)') : ''}${heapBefore ? (settings.lang === 'en' ? ' · heap: take a shovel' : ' · Haufen: Schaufel nehmen') : ''}` : input.mouseDown ? t('fail_outside') : '', ok || !input.mouseDown);
      marker.isVisible = own || input.mouseDown; // (0.5.273: off your property only when you really try to dig)
      // close up or seen at a flat angle the ring would fill the picture: smaller there
      { const D = Math.hypot(aim.x - cp.x, aim.y - cp.y, aim.z - cp.z), f = Math.abs(fw.x * aim.n[0] + fw.y * aim.n[1] + fw.z * aim.n[2]); marker.scaling.setAll(ringScale(D, f)); }
      marker.position.set(aim.x + aim.n[0] * 0.03, aim.y + aim.n[1] * 0.03, aim.z + aim.n[2] * 0.03);
      BABYLON.Quaternion.FromUnitVectorsToRef(BABYLON.Vector3.Up(), V3(aim.n[0], aim.n[1], aim.n[2]), marker.rotationQuaternion);
      markerMat.emissiveColor.set(ok ? 1 : 1, ok ? 0.65 : 0.25, ok ? 0.25 : 0.2);
      if (digging) {
        const res = way ? { ok: false, reason: 'machineFront' } : game.dispatch({ type: 'dig', heap: aim.heap ? aim.heap.id : undefined, x: aim.x + fw.x * 0.1, y: aim.y + fw.y * 0.1, z: aim.z + fw.z * 0.1, px: ctrl.x, py: ctrl.y, pz: ctrl.z });
        if (res.ok) {
          const beat = Math.max(game.digInterval(tool), game.digCooldown); startDig(rig, (res.tired ? beat : game.digInterval(tool)) * 0.95);
          windGo = windStop = false; if (pickIn) { windUp = 1; if (!aim.heap && MATERIALS[res.mat] && MATERIALS[res.mat].hardness >= 3) { sparks.emitter = V3(aim.x + aim.n[0] * 0.03, aim.y + aim.n[1] * 0.03, aim.z + aim.n[2] * 0.03); sparkT = 0.07; } }
          vmGround = aim.n; vmDig = 0; vmDigDur = Math.max(0.3, (res.tired ? beat : game.digInterval(tool)) * 0.95); if (res.tired && time > pantAt) { pantAt = time + 2.6; sfx.pant(); }
          digShake.strike(tool.sucks ? 'vacuum' : toolKind(tool.id), MATERIALS[res.mat] ? MATERIALS[res.mat].hardness / Math.max(1, tool.hard) : 0.3, vmDigDur);
          clods.emitter = V3(aim.x, aim.y + 0.05, aim.z); dust.emitter = clods.emitter;
          clods.color1 = matColor(res.mat); clods.color2 = matColor(res.mat, 0.9).scale(0.75); clods.color2.a = 1; clods.colorDead = matColor(res.mat, 0);
          dust.color1 = matColor(res.mat, 0.22); if (aim.heap) { const c = dust.color1; c.r = c.r * 0.08 + 0.4; c.g = c.g * 0.08 + 0.37; c.b = c.b * 0.08 + 0.33; c.a = 0.09; } dust.color2 = new BABYLON.Color4(0.6, 0.55, 0.48, 0.15); dust.colorDead = new BABYLON.Color4(0.6, 0.55, 0.5, 0);
          { const h = !!aim.heap; clods.maxSize = h ? 0.035 : 0.09; clods.minSize = h ? 0.012 : 0.03; clods.direction1.y = h ? 0.6 : 2.2; clods.direction2.y = h ? 1.7 : 3.8; clods.manualEmitCount = h ? 10 : 14 + Math.round(tool.kg * 4); }   // (a heap throws up real stones, 0.5.329) dust.manualEmitCount = aim.heap ? 1 : 4;
          // shovel: the blade carries a heap in the colour of the soil and tips it out over the container a moment later
          vm.setLoad(res.mat, res.kg / Math.max(0.01, tool.kg * 1.8));
          const into = res.into ? game.s.conts.find((c) => c.uid === res.into) : null;
          spillAt = into && into.where === 'world' ? V3(into.x, (into.y ?? aim.y) + 0.45, into.z) : V3(ctrl.x + fw.x * 1.1, ctrl.y + 0.55, ctrl.z + fw.z * 1.1);
          spillT = ['shovel', 'small', 'hands'].includes(toolKind(tool.id)) ? (toolKind(tool.id) === 'shovel' ? 0.72 : 0.66) * vmDigDur : -1; spillMat = res.mat;
          trickleT = 1.4; trickle.emitter = V3(aim.x, aim.y + 0.04, aim.z); trickle.color1 = matColor(res.mat, 0.8); trickle.color2 = matColor(res.mat, 0.6); trickle.colorDead = matColor(res.mat, 0);
          if (game.tool().power) sfx.drill(); else sfx.dig(res.mat); if (game.tool().stamina > 0) regenDelay = res.tired ? game.digCooldown + 0.3 : 0.8; // (electric tools do not tire you: you even recover while they work)
          if (tool.sucks) heapViews.suck(res.mat, aim, () => vm.tip() || [ctrl.x + Math.sin(camera.yaw) * 0.7, ctrl.y + 0.8, ctrl.z + Math.cos(camera.yaw) * 0.7], tool.id === 'sauger' ? 5 : 9, tool.id === 'sauger' ? 1 : 1.5);
          if (aim.heap) heapViews.bite(aim.heap.id, aim.x, aim.z, res.kg, tool.sucks ? 0 : vmDigDur * 0.3, aim.y, !tool.sucks);
          if (res.find) { sfx.click(); if (s.stats.lay <= 3) ui.toast(tn({ de: `Da liegt etwas: ${tn(FUNDE[res.find.k].name)}. Mit {k:interact} hebst du es auf.`, en: `Something is lying there: ${tn(FUNDE[res.find.k].name)}. {k:interact} picks it up.` }), 'good', 6000); }
          if (res.spoil) heapViews.toss(res.mat, aim, res.spoil, tool.power ? 3 : 5);
          checkGround();
        } else { windGo = false; windStop = true; if (res.reason !== 'cooldown') game.digCooldown = 0.6; } // (nothing to be had, e.g. the bucket is full: the pick goes down again)
      }
    } else {
      marker.isVisible = false; windGo = false;
      ui.target(playing && input.mouseDown && aim && !aim.inReach && aim.dist < 8 && !builder.active ? (isDe() ? 'Zu weit weg – geh näher heran' : 'Too far away – step closer') : '', null); // (0.5.288: said nothing at all before)
    }
    terrain.update(performance.now() - carveT < 4000 && performance.now() - digT > 600 ? 2 : 6); // (an excavator at work: fewer pieces per frame, so nothing stutters)
    if (terrain.shown) { terrain.shown = false; fundViews.moved(); if (strike) shadowTurns.again(1); strike = strike && terrain.dirty.size > 0; } // (0.5.324: otherwise the old ground darkens the fresh hole for one picture)

    // --- interaction ---
    let near = null;
    for (const it of B.interact) if (Math.hypot(ctrl.x - it.x, ctrl.z - it.z) < it.r) near = it;
    // 0.5.191: Ware im Minenbedarf anschauen -> Karte, E kauft
    // the goods in the shop cost many draw calls and cannot be made out from further away
    { const on = Math.hypot(ctrl.x - LAYOUT.shop.x, ctrl.z - LAYOUT.shop.z) < 17; if (on !== B.waresOn) { B.waresOn = on; for (const q of B.wareMeshes) if (!q.isDisposed || !q.isDisposed()) q.setEnabled(on); } }
    // the tool wall outside (0.5.347): what you look at there comes before the goods behind the wall
    let wand = null, wandDo = null;
    if (playing && !builder.active && !game.holdingBarrow() && !pushCart && !climb && Math.hypot(ctrl.x - LAYOUT.shop.x, ctrl.z - LAYOUT.shop.z) < 13 && !inShop(ctrl.x, ctrl.z)) {
      const cp = Math.cos(camera.pitch); wand = wallAim(s, [ctrl.x, ctrl.y + (ctrl.crouch ? 1.0 : 1.55), ctrl.z], [Math.sin(camera.yaw) * cp, -Math.sin(camera.pitch), Math.cos(camera.yaw) * cp], B.shopY);
      wandDo = wallAct(s, wand, (id) => s.slots.some((q) => q && q.t === id), !!game.held() && !game.isSack(game.held())); if (!wandDo) wand = null;
    }
    let look = null;
    if (playing && !wand && !builder.active && B.wares && Math.hypot(ctrl.x - LAYOUT.shop.x, ctrl.z - LAYOUT.shop.z) < 12) {
      const ex = ctrl.x, ey = ctrl.y + (ctrl.crouch ? 1.0 : 1.55), ez0 = ctrl.z, cp = Math.cos(camera.pitch);
      const fx = Math.sin(camera.yaw) * cp, fy = -Math.sin(camera.pitch), fz = Math.cos(camera.yaw) * cp;
      let best = 1e9;
      for (const w of B.wares) {
        const vx = w.x - ex, vy = w.y - ey, vz = w.z - ez0, d = Math.hypot(vx, vy, vz);
        if (d < 0.3 || d > 3.4) continue;
        const dot = (vx * fx + vy * fy + vz * fz) / d; if (dot <= 0.3) continue;
        const lat = d * Math.sqrt(Math.max(0, 1 - dot * dot));
        if (lat < w.r && lat < best) { best = lat; look = w; }
      }
    }
    wareLook = look;
    if (look) {
      const inf = wareInfo(game, look), en = settings.lang === 'en';
      let status, cls = '', can = false; const card = look.kind !== 'toolup' && look.kind !== 'coal'; // (tools and containers open their profile)
      if (inf.blocked) { status = inf.blocked; cls = 'bad'; }
      else if (inf.owned) { status = inf.ownedTxt || (en ? '✓ Owned' : '✓ Gekauft'); cls = 'own'; }
      else if (inf.need) { status = `${en ? 'Requires' : 'Benötigt'}: ${inf.need}`; cls = 'bad'; }
      else if (inf.shop && !game.isOpen()) { status = en ? 'Shop closed (open 6–24)' : 'Laden geschlossen (6–24 Uhr)'; cls = 'bad'; }
      else if (s.money < inf.price) { status = `${eur(inf.price)} · ${en ? 'not enough money' : 'zu wenig Geld'}`; cls = 'bad'; }
      else { status = `${eur(inf.price)}${card ? '' : ` · ${en ? 'E to buy' : 'E zum Kaufen'}`}`; can = true; }
      if (card) status += ` · ${en ? 'E: all values' : 'E: Steckbrief'}`;
      if (inf.have > 0) status += ` · ${en ? 'you own' : 'im Besitz'}: ${inf.have}`;
      if (inf.stock > 0) status += ` · ${en ? 'in storage' : 'im Lager'}: ${inf.stock}`;
      look.can = can; look.inf = inf; look.card = card;
      ui.wareCard({ name: inf.name, eff: inf.eff, status, cls });
    } else if (wand && (wandDo.uid !== undefined || wand.id)) { const c = wand.uid ? s.conts.find((q) => q.uid === wand.uid) : null, kg = c ? game.loadOf(c.load) : 0; ui.wareCard({ name: c ? tn(CONTAINERS.find((q) => q.id === c.id).name) : toolName(wand.id), eff: t('wallName') + (kg > 0.05 ? ` · ${fmtKg(kg)}` : ''), status: wandDo.no === 'twin' ? t('fail_twin').split('.')[0] : wandDo.no ? t('fail_swapHand').split('.')[0] : '', cls: wandDo.no ? 'bad' : '' }); }
    else ui.wareCard(null);
    const nearCont = contViews.nearest(ctrl.x, ctrl.y, ctrl.z, PICK_REACH.cont);
    const contName = (c) => tn(CONTAINERS.find((x) => x.id === c.id).name);
    const pr = [];
    // lift: standing on a platform takes over E (and Q)
    const onLift = !builder.active ? builder.liftAt(ctrl.x, ctrl.y, ctrl.z) : null;
    if (onLift) {
      const L = onLift.lift, atTop = L.y > -0.05, ll = loadSum(L.p.load || {}), depthTxt = `${Math.round(-L.y)} m${ll > 0 ? ' · ' + fmtKg(ll) : ''}`;
      if (L.target !== null) pr.push([K('interact'), `${t('liftStop')} · ${depthTxt}`]);
      else if (atTop) pr.push([K('interact'), t('liftDown')]);
      else { pr.push([K('interact'), `${t('liftUp')} · ${depthTxt}`]); if (L.y > L.bottom + 0.05) pr.push([K('action2'), t('liftDown')]); }
      if (L.tooDeep && L.y <= L.bottom + 0.05 && L.target === null) pr.push(['!', t('liftTooDeep')]);
    }
    // bucket hoist: next to its frame (top) or next to its bucket (down in the shaft)
    let ez = !onLift && !builder.active ? builder.eimerAt(ctrl.x, ctrl.y, ctrl.z) : null;
    if (!ez && eimerSticky && !builder.active && (input.down('interact') || input.down('action2')) && Math.hypot(ctrl.x - eimerSticky.p.x, ctrl.z - eimerSticky.p.z) < 6 && s.placed.includes(eimerSticky.p)) ez = { o: eimerSticky, atTop: (eimerSticky.p.by || 0) > -0.3, p: eimerSticky.p };
    eimerSticky = ez ? ez.o : null;
    eimerCmd = { o: null, dir: 0 };
    if (ez) {
      const ep = ez.p, el = loadSum(ep.load || {}), cap = kranCap(ep), room = cap - el, carE = game.carriedAll();
      const eDown = input.down('interact'), qDown = input.down('action2');
      eimerHoldE = eDown ? eimerHoldE + dt : 0; eimerHoldQ = qDown ? eimerHoldQ + dt : 0;
      pr.push(['ℹ', `${t('eimerState')}: ${fmtKg(el)} / ${cap} kg · ${Math.round(-(ep.by || 0))} m`]);
      if (carE > 0.001 && room > 0.01) pr.push([K('interact'), `${t('eimerFill')} (${fmtKg(Math.min(carE, room))})`]);
      else if (room <= 0.01) pr.push(['ℹ', t('eimerFull')]);
      const E = ez.o.eimer, el_ = !!ep.el;
      if (el_ && E.noPower) pr.push(['!', t('kranNoPower')]);
      if ((ep.by || 0) < -0.01) pr.push([K('interact'), t(el_ ? (E.auto > 0 ? 'kranStop' : 'kranUp') : 'eimerCrank')]);
      if (ez.atTop && el > 0.001) pr.push([K('action2'), t('eimerTip')]);
      else if ((ep.by || 0) > ez.o.eimer.bottom + 0.01) pr.push([K('action2'), t(el_ ? (E.auto < 0 ? 'kranStop' : 'kranDown') : 'eimerLower')]);
      if (ez.o.eimer.bottom > -0.5 && (ep.by || 0) > -0.05) pr.push(['!', t('kranBlocked')]);
      if (ez.o.eimer.tooDeep && (ep.by || 0) <= ez.o.eimer.bottom + 0.05) pr.push(['!', t('eimerTooDeep')]);
      if (playing) {
        if (input.hitAction('interact') && carE > 0.001 && room > 0.01) { const r = game.dispatch({ type: 'eimerFill', index: s.placed.indexOf(ep) }); if (r.ok) { ui.toast(`${t('dumped')}: ${fmtKg(r.kg)}`, 'good'); sfx.pour(r.kg); } }
        else if (ez.atTop && el > 0.001 && input.hitAction('action2')) {
          const r = game.dispatch({ type: 'eimerTip', index: s.placed.indexOf(ep) });
          if (r.ok) { ui.toast(`${t('eimerTipped')}: ${fmtKg(r.kg)}`, 'good'); sfx.pour(r.kg); } else { ui.toast(t('eimer' + (r.reason === 'noTarget' ? 'NoTarget' : 'Full')) || '', 'bad'); sfx.error(); }
        }
        let dir = 0;
        if (el_) {
          // one press starts or stops the motor (E fills first while you carry something, Q tips first at the top)
          if (input.hitAction('interact') && !(carE > 0.001 && room > 0.01)) E.auto = E.auto > 0 || (ep.by || 0) > -0.01 ? 0 : 1;
          else if (!(ez.atTop && el > 0.001) && input.hitAction('action2')) E.auto = E.auto < 0 ? 0 : -1;
          dir = E.auto;
        } else {
          if (eDown && eimerHoldE > 0.3 && (ep.by || 0) < -0.01) dir = 1;
          else if (qDown && (ep.by || 0) > ez.o.eimer.bottom + 0.01 && (!(ez.atTop && el > 0.001) || eimerHoldQ > 0.45)) dir = -1;
          if (dir > 0 && s.stamina <= 0.5 && el > 0) dir = 1;
        }
        eimerCmd = { o: ez.o, dir };
        eimerSnd -= dt; if (dir !== 0 && ez.o.eimer.moving && eimerSnd <= 0) { eimerSnd = dir > 0 ? 0.42 : 0.2; sfx.click(); }
      }
    }
    const lockE = onLift || ez || srDeck;
    const callLift = !lockE && !builder.active ? builder.liftNear(ctrl.x, ctrl.y, ctrl.z) : null;
    const genI = !lockE && !callLift && !builder.active ? builder.generatorNear(ctrl.x, ctrl.y, ctrl.z) : -1;
    const tbmI = !lockE && !callLift && genI < 0 && !builder.active && !liftN && !inCage(s.shafts, [ctrl.x, ctrl.y, ctrl.z]) ? builder.nearTbm(ctrl.x, ctrl.y, ctrl.z) : -1;
    if (tbmI >= 0) {
      const tp = s.placed[tbmI];
      pr.push([K('interact'), t('setUp'), `${tn(PLACEABLE_NAME('tbm'))}: ${Math.round((tp.oy ?? tp.y) - tp.y)} m · ${tp.srv ? `${isDe() ? 'Bohrkopf' : 'Head'} ${Math.round(headLeft(tp, (tp.oy ?? tp.y) - tp.y) * 100)} % · ` : ''}${digWarn(tp)}${digState(tp, 'tbm_')}`]);
    }
    // railway: push / tip / uncouple carts, switch the loco
    // at the shop/buyer counter E belongs to the counter (unless you are pushing a cart)
    const aimed = !lockE && !builder.active && builder.hoverIndex >= 0 ? s.placed[builder.hoverIndex] : null, siloAim = !pushCart && aimed && aimed.t === 'lager' && Math.hypot(aimed.x - ctrl.x, aimed.z - ctrl.z) < 5;
    // switch: E at its lever, or from behind the cart you push towards it (0.5.343)
    const swN = playing && !lockE && !builder.active && !climb ? (pushCart ? rails.switchAhead(pushCart, pushGrab ? pushGrab.dir : 1) : rails.switchNear(ctrl.x, ctrl.y, ctrl.z, barrowHeld ? 2.1 : 1.6)) : null;
    if (swN) {
      const wayText = (i) => ({ left: t('way_left'), right: t('way_right'), straight: t('way_straight') })[wayName(swN, i)];
      const nx = (swN.i + 1) % swN.alts.length; pr.push([K('interact'), `${t('switchTo')} ${wayText(nx)}`, `${t('switchName')}: ${wayText(swN.i)}`]);
      if (input.hitAction('interact')) { if (rails.throwSwitch(swN, nx) === 'busy') { ui.toast(t('switchBusy'), 'bad'); sfx.error(); } input.pressed.delete(input.bind.interact); input.padHit.delete('interact'); }
    }
    const railI = !(swN && !pushCart) && !siloAim && !lockE && !callLift && genI < 0 && tbmI < 0 && !builder.active && (pushCart || !near) ? (pushCart ? s.placed.indexOf(pushCart) : barrowHeld ? builder.nearPlaced(['lore'], ctrl.x + Math.sin(camera.yaw) * 1.1, ctrl.y, ctrl.z + Math.cos(camera.yaw) * 1.1, 2.0) : builder.nearPlaced(['lore', 'lok'], ctrl.x, ctrl.y, ctrl.z, 2.0)) : -1; // (the barrow keeps you further away: measured from its tub)
    const railV = railI >= 0 ? s.placed[railI] : null;
    let railAct = null, railTip = false, railDump = -1, grabAct = null;
    if (railV) {
      const train = rails.consist(railV), loco = train.find((w) => w.t === 'lok' && w.on);
      if (railV.t === 'lok') {
        pr.push([K('interact'), railV.on ? t('locoStop') : t('locoStart'), `${tn(PLACEABLE_NAME('lok'))}: ${t('loco_' + (railV.on ? (railV.hold ? 'hold' : railV.st || 'wait') : 'off'))}`]); railAct = 'loco';
        const cartsT = train.filter((w) => w.t === 'lore'), tl = cartsT.reduce((a, w) => a + railLoad(w.load), 0), n = train.length - 1;
        if (n) pr.push(['ℹ', `${n} × ${tn(PLACEABLE_NAME(cartsT.some((w) => w.big) && !cartsT.some((w) => !w.big) ? 'lore_gross' : 'lore'))} · ${fmtKg(tl)} / ${fmtKg(cartsT.reduce((a, w) => a + capOfCart(w), 0))}`]);
        if (railV.on && railV.short > 0 && n > 1) pr.push(['ℹ', t('locoShort').replace('{m}', railV.short)]);
      } else {
        const ld = railLoad(railV.load);
        // E = empty what you carry into it, R = push / let go, Q = tip out (0.5.334: one key, one meaning)
        if (pushCart) { pr.push([K('rotate'), t('cartRelease')]); grabAct = 'release'; }
        else {
          const carried = game.carriedAll();
          const heavyTrain = train.some((w) => w.big), fill = carried > 0.001 && ld < capOfCart(railV) - 0.01, push = !loco && rails.onTrack(railV) && !barrowHeld && !heavyTrain;
          if (fill) pr.push([K('interact'), `${t('dumpIntoCart')} (${fmtKg(carried)})`]);
          if (push) pr.push([K('rotate'), t('cartPush')]);
          else if (heavyTrain && !loco && !barrowHeld) pr.push(['ℹ', t('cartTooHeavy')]);
          if (fill) railDump = railI; if (push) grabAct = 'push';
        }
        if (ld > 0.01 && rails.dumpTarget(railV)) { pr.push([K('action2'), t('cartTip')]); railTip = true; }
        pr.push(['ℹ', `${tn(PLACEABLE_NAME(railV.big ? 'lore_gross' : 'lore'))}: ${fmtKg(ld)} / ${fmtKg(capOfCart(railV))}${ld >= capOfCart(railV) - 0.1 ? ' · ' + t('cartFull') : ''}`]);
      }
      if ((railV.cp || []).length && !loco) pr.push([K('sprint') + '+' + K('action2'), t('cartUncouple')]);
    }
    builder.pushing = pushCart ? new Set(rails.consist(pushCart)) : null;
    if (pushCart) {
      // the cart follows the player's movement along the track
      const f = [Math.sin(pushCart.yaw), Math.cos(pushCart.yaw)];
      const d = pushStep(pushCart, pushGrab, ctrl.x, ctrl.z); // only ever away from you: stepping back leaves it standing (0.5.334)
      if (Math.abs(d) > 1e-4) { const r = rails.moveConsist(pushCart, d), rest = d - Math.sign(d) * r.moved; if (Math.abs(rest) > 1e-3) { ctrl.x -= f[0] * rest; ctrl.z -= f[1] * rest; } } // (the cart stops at the buffer: so do you, not through it, 0.5.272)
      if (Math.hypot(ctrl.x - pushCart.x, ctrl.z - pushCart.z) > pushGrab.off || Math.abs(ctrl.y - pushCart.y) > 1.5 || !s.placed.includes(pushCart) || barrowHeld || builder.active) { pushCart = null; pushGrab = null; }
    }
    let dumpI = railDump, gateI = -1;
    const logiI = !lockE && !callLift && genI < 0 && tbmI < 0 && !railV && !builder.active ? siloAim ? builder.hoverIndex : builder.nearPlaced(['raeumer', 'trichter', 'lager', 'sieb', 'brecher', 'kiespresse', 'sortierer2', 'sortierer3', 'teiler', 'zusammen', 'becherwerk', 'bagger'], ctrl.x, ctrl.y, ctrl.z) : -1;
    // the lift in the boring machine's shaft: E in the cage chooses the stop, E at a gate calls it
    const liftC = playing && !climb && !srRide && !srDeck && !builder.active && !lockE && !pushCart ? inCage(s.shafts, [ctrl.x, ctrl.y, ctrl.z]) : null;
    liftN = liftC ? { sh: liftC } : playing && !climb && !srRide && !srDeck && !builder.active && !lockE && !pushCart ? atLanding(s.shafts, [ctrl.x, ctrl.y, ctrl.z]) : null;
    if (liftN) {
      const sh = liftN.sh, depth = Math.max(0, Math.round(sh.top - cageY(sh))), moving = sh.go != null;
      pr.push(moving ? ['ℹ', `${t('shaftRide')} · ${depth} m`] : [K('interact'), liftC ? `${t('shaftPick')} · ${depth} m` : `${t('liftCall')} (${depth} m)`]);
      if (!moving && input.hitAction('interact')) {
        if (liftC && ctrl.barrow && !barrowInCage(sh, [ctrl.x, ctrl.y, ctrl.z], ctrl.barrow)) ui.toast(t('cageBarrow'), 'bad');
        else if (liftC) { ui.openLift(sh, (y) => { if (sendCage(sh, y)) sfx.liftClunk(); }, relockAfterClose, (d) => soleWarn(game, sh, d, isDe())); input.unlock(); }
        else if (sendCage(sh, liftN.stop.y)) sfx.liftClunk();
        input.pressed.delete(input.bind.interact); input.padHit.delete('interact');
      }
    }
    // ladders (wooden, silo): E climbs; it takes over E from everything else
    const climbEnv = { ground: (x, y, z) => { const h = grid.raycast(x, y, z, 0, -1, 0, 8, 0.03); return h ? h.y : null; }, free: (x, y, z) => !ctrl.blockedBody(x, y, z), solid: (x, y, z) => grid.sample(x, y, z) > 0 };
    const ladN = playing && !climb && !srRide && !srDeck && !builder.active && !lockE && !pushCart ? findClimb(s.placed, [ctrl.x, ctrl.y, ctrl.z], climbEnv) : null;
    if (ladN || climb) {
      pr.length = 0;
      if (ladN) pr.push([K('interact'), t(ladN.up ? 'ladderUp' : 'ladderDown')]);
      else if (climb.hang && climb.t >= climb.path.T) { pr.push([K('interact'), t('ladderDown')]); if (!climb.ladder.silo) pr.push(['ℹ', t('ladderHang')]); }
      if (input.hitAction('interact')) {
        if (ladN) { if (game.holdingBarrow()) ui.toast(t('noClimbBarrow'), 'bad'); else { climb = ladN; sfx.liftClunk(); } }
        else if (climb.hang && climb.t >= climb.path.T) climb = climbDown(climb.ladder, [ctrl.x, ctrl.y, ctrl.z], climbEnv);
        input.pressed.delete(input.bind.interact); input.padHit.delete('interact'); // (one key press, one action)
      }
    }
    // the excavator's ladder: up, down; its menu from anywhere on board
    const ladO = playing && !srRide && !srDeck && !builder.active && !lockE ? builder.objs.find((o) => o.p && isSrad(o.p.t) && o.node.metadata && o.node.metadata.frames && Math.hypot(o.p.x - ctrl.x, o.p.z - ctrl.z) < 7 && nearLadder(o.p.t, o.node.metadata.frames().sup, ctrl.x, ctrl.y, ctrl.z)) : null;
    if (ladO) { pr.push([K('interact'), t('srClimb')]); if (input.hitAction('interact')) { if (game.held()) ui.toast(t('srHands'), 'bad'); else { srDeck = { o: ladO, b: boardDeck(ladO.p.t, ladO.node.metadata.frames, [ctrl.x, ctrl.y, ctrl.z]) }; sfx.liftClunk(); } } }
    else if (srDeck && playing && !srDeck.b.climbing) { const down = srDeck.b.atLadder(), dp = srDeck.o.p; pr.push([K('interact'), down ? t('srDownLad') : t('setUp'), down ? '' : `${tn(PLACEABLE_NAME(dp.t))}: ${digWarn(dp)}${digState(dp, 'sr_')}`]);
      if (input.hitAction('interact')) { if (!down) { ui.openSrad(game, dp, relockAfterClose); input.unlock(); } else if (srDeck.b.leave(standAt)) sfx.liftClunk(); else ui.toast(t('srNoExit'), 'bad'); } }
    if ((ladO || srDeck) && input.hitAction('interact')) { input.pressed.delete(input.bind.interact); input.padHit.delete('interact'); } // (one key press, one action)
    const liftI = playing && !srRide && !ladO && !builder.active && !lockE ? s.placed.findIndex((p) => isSrad(p.t) && liftSpot(p, ctrl.x, ctrl.y, ctrl.z)) : -1;
    const ridePrio = liftI >= 0 && (liftSpot(s.placed[liftI], ctrl.x, ctrl.y, ctrl.z, 2) || builder.nearSrad(ctrl.x, ctrl.y, ctrl.z) < 0);
    if (ridePrio) pr.push([K('interact'), t('srUp')]);
    const sradI = !ridePrio && !srRide && !ladO && logiI < 0 && !lockE && !callLift && genI < 0 && tbmI < 0 && !railV && !builder.active ? builder.nearSrad(ctrl.x, ctrl.y, ctrl.z) : -1;
    if (sradI >= 0) { const sp = s.placed[sradI]; pr.push([K('interact'), t('setUp'), `${tn(PLACEABLE_NAME(sp.t))}: ${pitDepth(sp).toLocaleString(settings.lang === 'en' ? 'en-US' : 'de-DE', { maximumFractionDigits: 1 })} / ${sp.goal} m · ${digWarn(sp)}${digState(sp, 'sr_')}`]); }
    if (logiI >= 0) {
      const lp = s.placed[logiI], amt = loadSum(lp.load || {});
      const nm = lp.shaft && lp.t === 'trichter' ? (lp.sole ? `${t('fillPoint')} (${lp.sole} m)` : t('headBunker')) : tn(PLACEABLES.find((x) => x.id === lp.t).name);
      if (lp.t === 'teiler') {
        const MODES = settings.lang === 'en' ? ['50/50', 'straight only', 'side only', 'by material', 'overflow'] : ['50/50', 'nur geradeaus', 'nur zur Seite', 'nach Material', 'Überlauf'];
        pr.push([K('interact'), t('setUp'), `${nm}: ${MODES[lp.mode || 0]}${lp.out || (lp.sides && lp.sides[1]) ? '' : ' · ⚠ ' + t('noOutput')}`]);
      } else if (lp.t === 'bagger') {
        pr.push([K('interact'), t('setUp'), `${nm}: ${(lp.u || 0).toFixed(0)} / ${lp.len} m · ${digWarn(lp)}${digState(lp, 'bg_')}`]);
      } else if (lp.t === 'sortierer2' || lp.t === 'sortierer3') {
        const n = ((lp.sel || {}).L || []).length + ((lp.sel || {}).R || []).length;
        pr.push([K('interact'), t('setUp'), `${nm}: ${n} ${settings.lang === 'en' ? 'ticked' : 'abgehakt'}${lp.st === 'noPower' ? ' · ⚡ ' + t('noPowerShort') : lp.st === 'lowPower' ? ' · ⚡ ' + t('lowPower') : ''}`]);
      } else if (lp.t === 'raeumer') {
        const nh = (s.heaps || []).filter((h) => Math.hypot(h.x - lp.x, h.z - lp.z) < RAEUMER.reach).length;
        pr.push(['ℹ', `${nm}: ${fmtKg(amt)} / ${RAEUMER.cap} kg · ${nh ? nh + ' ' + (settings.lang === 'en' ? 'heaps in reach' : 'Haufen in Reichweite') : (settings.lang === 'en' ? 'nothing to clear' : 'nichts zu räumen')}${lp.st === 'noPower' ? ' · ⚡ ' + t('noPowerShort') : lp.st === 'lowPower' ? ' · ⚡ ' + t('lowPower') : ''}${lp.out ? '' : ' · ⚠ ' + t('noOutput')}`]);
      } else if (lp.t === 'brecher' || lp.t === 'kiespresse') pr.push(['ℹ', `${nm}: ${fmtKg(amt)} / 150 kg${lp.st === 'noPower' ? ' · ⚡ ' + t('noPowerShort') : lp.st === 'lowPower' ? ' · ⚡ ' + t('lowPower') : ''}${lp.out ? '' : ' · ⚠ ' + t('noOutput')}`]);
      else {
        // carrying something? E empties it into the hopper
        const carried = game.carriedAll();
        if ((lp.t === 'trichter' || lp.t === 'becherwerk') && carried > 0.001) { pr.push([K('interact'), `${t('dumpInto')} (${fmtKg(carried)})`]); dumpI = logiI; }
        else if (lp.t === 'trichter' || lp.t === 'lager') { pr.push([K('interact'), lp.shut ? t('gateOpen') : t('gateClose')]); gateI = logiI; }
      }
      if (lp.t === 'becherwerk') pr.push(['ℹ', `${t('bechState')}: ${fmtKg(amt)} / ${LOGI.becherCap} kg · ${Math.round(lp.len || 0)} m${lp.st === 'noPower' ? ' · ⚡ ' + t('noPowerShort') : lp.st === 'lowPower' ? ' · ⚡ ' + t('lowPower') : ''}${lp.out ? '' : ' · ⚠ ' + t('bechOut')}${(() => { const nh = (s.heaps || []).filter((h) => Math.hypot(h.x - lp.x, h.z - lp.z) < BECHER_PICK.reach).length; return nh ? ' · ' + nh + ' ' + (settings.lang === 'en' ? 'heaps in reach' : 'Haufen in Reichweite') : ''; })()}`]);
      else if (lp.t === 'lager') { if (builder.hoverIndex !== logiI) pr.push(['ℹ', storeLine(lp, nm)]); }
      else if (lp.t !== 'sortierer2' && lp.t !== 'sortierer3' && lp.t !== 'teiler' && lp.t !== 'brecher' && lp.t !== 'kiespresse' && lp.t !== 'raeumer' && lp.t !== 'bagger') pr.push(['ℹ', lp.t === 'trichter' ? `${nm}: ${fmtKg(amt)} / ${LOGI.hopperCap} kg · ${lp.shut ? t('gateShut') : t('gateOpenState')}${amt >= LOGI.hopperCap - 2 ? ' · ⚠ ' + t('hopperFullShort') : ''}${lp.shut || lp.out ? '' : atRails(logi, s.placed, lp) ? ' · ' + t('cartWait') : ' · ⚠ ' + t('noOutput')}${!lp.sole ? '' : lp.st === 'noPower' || lp.st === 'lowPower' ? ' · ⚡ ' + powerWhy(game, lp, DEMAND.becherwerk, isDe()) : ' · ' + t('fillUp')}` : lp.t === 'sieb' ? `${nm}: ${sieveWaste(lp) ? '⚠ ' + t('sieveWaste') : `${t('sieved')} ${fmtKg(lp.sieved || 0)}`}${lp.out ? '' : ' · ⚠ ' + t('noOutput')}` : nm]);
    }
    // standing at the Annahme next to the buyer's scale: tip what you carry in, it is sold at once
    const pitN = game.pitNear(ctrl.x, ctrl.z);
    if (dumpI < 0 && logiI < 0 && pitN && !lockE && !railV && !builder.active && Math.hypot(ctrl.x - pitN.x, ctrl.z - pitN.z) < LAYOUT.sellPit.half + 1.2 && Math.abs(ctrl.y - pitN.y) < 2) {
      const carried = game.carriedAll();
      if (carried > 0.001) { pr.push([K('interact'), `${t('dumpInto')} (${fmtKg(carried)})`]); dumpI = -2; }
      pr.push(['ℹ', `${t(pitN.n ? 'pitName2' : 'pitName')}: ${t('pitSells')}`]);
    }
    // standing next to a belt with something to tip: shovel it straight onto the belt
    if (dumpI === -1 && logiI < 0 && !lockE && !callLift && !railV && !builder.active) {
      const carried = game.carriedAll();
      if (carried > 0.001) { const bi = builder.nearBelt(ctrl.x, ctrl.y, ctrl.z); if (bi >= 0) { pr.push([K('interact'), `${t('dumpOnBelt')} (${fmtKg(carried)})`]); dumpI = bi; } }
    }
    // a furnace next to you: E throws in the ore you carry, Q takes the finished bars (0.5.278)
    let barsI = -1;
    if (dumpI === -1 && logiI < 0 && !lockE && !callLift && !onLift && !ez && !railV && genI < 0 && tbmI < 0 && sradI < 0 && !near && !builder.active) {
      const i = builder.nearPlaced(['ofen1', 'ofen2', 'ofen3'], ctrl.x, ctrl.y, ctrl.z, 2.6);
      if (i >= 0) {
        const h = game.held(), src = h ? h.load : s.carry, L = s.placed[i].load || {}; let bars = 0; const ore = game.carriedAll((m) => !!SMELT[m]); for (const m in L) if (BARS.has(m)) bars += L[m];
        const free = game.roomIn(h);
        if (ore > 0.001) { pr.push([K('interact'), `${t('oreIn')} (${fmtKg(ore)})`]); dumpI = i; }
        if (bars > 0.001 && free > 0.001) { pr.push([K('action2'), `${t('barsOut')} (${fmtKg(Math.min(bars, free))})`]); barsI = i; } else if (bars > 0.001 && !h) pr.push(['ℹ', t('fail_needCont')]);
      }
    }
    // metal bars in order on a pallet: E stacks what you carry (on the one next to you, otherwise on a new one in front of you), Q takes some (0.5.292)
    let palAct = null, palTake = null;
    if (dumpI === -1 && barsI < 0 && logiI < 0 && !lockE && !callLift && !onLift && !ez && !railV && genI < 0 && tbmI < 0 && sradI < 0 && !near && !look && !wand && !builder.active && ctrl.grounded !== false) {
      const h = game.held(), src = h ? h.load : s.carry, bars = loadSum(barsIn(src)), fx = Math.sin(camera.yaw), fz = Math.cos(camera.yaw), barrow = game.holdingBarrow(), P = palletNear(s, ctrl.x + fx * (barrow ? 1.2 : 0.7), ctrl.y, ctrl.z + fz * (barrow ? 1.2 : 0.7), barrow ? 1.6 : 1.3);
      const free = game.roomIn(h);
      if (P) {
        const kg = loadSum(P.load); pr.push(['ℹ', `${t('pallet')}: ${Object.keys(P.load).map((m) => `${tn(MATERIALS[m].name)} ${fmtKg(P.load[m])}`).join(' · ')} (${fmtKg(kg)} / ${fmtKg(PAL.cap)})`]);
        if (bars > 0.02 && kg < PAL.cap - 0.01) { pr.push([K('interact'), `${t('palStack')} (${fmtKg(Math.min(bars, PAL.cap - kg))})`]); palAct = { id: P.id }; }
        if (free > 0.001) { pr.push([K('action2'), `${t('barsOut')} (${fmtKg(Math.min(kg, free))})`]); palTake = P; } else if (!h) pr.push(['ℹ', t('fail_needCont')]);
      } else if (bars > 0.02 && !nearCont) {
        const d = barrow ? 2.5 : 1.6, x = ctrl.x + fx * d, z = ctrl.z + fz * d, y = palletSpot(s, game.world, x, ctrl.y, z, (a, b, c) => ctrl.blockedBody(a, b + 0.1, c) || !!zoneAt(a, c, 0.7));
        if (y !== null) { pr.push([K('interact'), `${t('palNew')} (${fmtKg(Math.min(bars, PAL.cap))})`]); palAct = { x, y, z, yaw: camera.yaw }; }
      }
    }
    // a container standing next to you: E pours what you carry into it, Q takes out of it
    let pourC = null, takeC = null;
    // loose stones where you look (0.5.316)
    let stoneAct = null, findAct = null;
    if (playing && !builder.active && aim && !aim.heap && aim.dist < 3.2 && !near && !railV && !onLift && !ez) {
      const L = stonesAt(s, aim.x, aim.y, aim.z);
      if (L.length) { const got = spread(L, game.stoneStores(ctrl.x, ctrl.y, ctrl.z)).flatMap((q) => q.got), kg = got.reduce((a, q) => a + q.kg, 0), n1 = (v) => v.toLocaleString(isDe() ? 'de-DE' : 'en-US', { maximumFractionDigits: 2 });
        if (got.length) { stoneAct = { x: aim.x, y: aim.y, z: aim.z }; pr.push([K('interact'), `${t('stonesTake')} (${got.length > 1 ? got.length + (isDe() ? ' Stück, ' : ' pieces, ') : ''}${n1(kg)} kg)`]); } else pr.push(['ℹ', t(game.stoneStores(ctrl.x, ctrl.y, ctrl.z).length ? 'stonesFull' : 'stonesNeed')]); }
      // things you dug up lie there too: the same key takes them
      const F = near3(s.finds, aim.x, aim.y, aim.z, FUND.reach);
      if (F.length) { const { got } = findsFor(F, game.handSlots() - s.hands.length), de = isDe(), worth = got.reduce((a, q) => a + FUNDE[q.k].v, 0); if (got.length) { findAct = { x: aim.x, y: aim.y, z: aim.z }; pr.push([K('interact'), `${de ? 'Aufheben' : 'Pick up'}: ${fundText(got.map((q) => q.k))} (${eur(worth)})`]); } else pr.push(['ℹ', `${fundText(F.map((q) => q.k))}: ${t('fail_handsFull')}`]); }
    }
    if (nearCont && !wand && !stoneAct && !findAct && !palAct && !palTake && dumpI < 0 && barsI < 0 && logiI < 0 && !railV && !onLift && !ez && !callLift && genI < 0 && tbmI < 0 && sradI < 0 && !near && !builder.active) {
      const h = game.held(), mine = game.loadOf(h ? h.load : s.carry), inIt = game.loadOf(nearCont.load);
      const free = game.capOf(nearCont) - inIt, myFree = game.roomIn(h);
      if (mine > 0.001 && free > 0.001) { pourC = nearCont; pr.push([K('interact'), `${t('pourInto')}: ${contName(nearCont)} (${fmtKg(Math.min(mine, free))})`]); }
      if (inIt > 0.001 && myFree > 0.001) { takeC = nearCont; pr.push([K('action2'), `${t('pourFrom')}: ${contName(nearCont)} (${fmtKg(Math.min(inIt, myFree))})`]); }
    }
    if (genI >= 0) {
      const gp = s.placed[genI], src = game.held() ? game.held().load : s.carry, gr = game.powerGridAt(gp.x, gp.y, gp.z);
      const nm = tn(PLACEABLES.find((x) => x.id === gp.t).name);
      if (gp.t === 'generator') { if (50 - (gp.fuel || 0) >= 1) pr.push((src.kohle || 0) > 0 ? [K('interact'), t('refuel')] : ['ℹ', t('coalGet')]); pr.push(['⚡', `${nm}: ${tn(MATERIALS.kohle.name)} ${fmtKg(gp.fuel || 0)} / 50 kg`]); }
      else if (gp.t === 'windrad') pr.push(['⚡', `${nm}: ${Math.round(game.power.wind * 20)} kW · ${t('windNow')} ${Math.round(game.power.wind * 100)} %`]);
      else if (gp.t === 'solar') pr.push(['⚡', `${nm}: ${num1(POWER.solar * sunAt(s.minute))} kW · ${settings.lang === 'en' ? 'sun' : 'Sonne'} ${Math.round(sunAt(s.minute) * 100)} %`]);
      else if (isBatt(gp.t)) pr.push(['⚡', `${nm}: ${Math.round(chargeOf(gp) * 100)} % · ${num1((gp.e || 0) / 3600)} / ${num1(BATT[gp.t].cap / 3600)} kWh`]);
      else pr.push(['⚡', nm]);
      if (gr) pr.push(['ℹ', `${t('grid')}: ${Math.round(gr.last)} / ${Math.round(gr.cap)} kW${gr.batt !== null && gr.batt !== undefined ? ' · ' + t('battery') + ' ' + Math.round(gr.batt * 100) + ' %' : ''}`]);
    }
    if (callLift) pr.push([K('interact'), `${t('liftCall')} (${Math.round(-callLift.o.lift.y)} m)`]);
    const sortI = logiI >= 0 && (/^sortierer/.test(s.placed[logiI].t) || s.placed[logiI].t === 'teiler' || s.placed[logiI].t === 'bagger') ? logiI : -1;
    if (onLift || ez || callLift || genI >= 0 || tbmI >= 0 || railAct || sortI >= 0 || sradI >= 0 || ridePrio || dumpI !== -1 || barsI >= 0 || gateI >= 0 || pourC || takeC || palAct || palTake) { /* lift / generator / TBM / railway prompts only */ }
    else if (wand && !wandDo.no) { const A = wandDo, nm = (id) => toolName(id); pr.push([K('interact'), A.do === 'take' ? `${nm(A.id)} ${t('wallTake')}` : A.do === 'swap' ? `${nm(A.id)} ${t('wallSwap')} ${nm(A.old)}` : A.do === 'hang' ? `${nm(A.id)} ${t('wallHang')}` : A.do === 'takeBucket' ? `${contName(s.conts.find((q) => q.uid === A.uid))} ${game.held() && s.slots.every(Boolean) ? `${t('wallSwapB')} ${contName(game.held())}` : t('wallTake')}` : `${contName(game.held())} ${t('wallShelve')}`]); }
    else if (look && look.card) pr.push([K('interact'), `${look.inf.name}: ${settings.lang === 'en' ? 'all values and buying' : 'Steckbrief und Kauf'}`]);
    else if (look && look.can) pr.push([K('interact'), `${look.inf.name} ${settings.lang === 'en' ? 'buy' : 'kaufen'}`]);
    else if (near && near.id === 'buyer') { const o = scaleOffer(game, scaleNear()); pr.push(o.eur > 0 ? [K('interact'), `${t('sellAll')} (${o.kg > 0.001 ? fmtKg(o.kg) + (s.hands.length ? ' + ' : '') : ''}${s.hands.length ? `${s.hands.length} ${isDe() ? (s.hands.length > 1 ? 'Fundstücke' : 'Fundstück') : s.hands.length > 1 ? 'finds' : 'find'}` : ''} → ${eur(o.eur)})`] : ['ℹ', t('scaleEmpty')]); }
    else if (near) pr.push([near.id === 'bank' && !canRest(s.minute) ? 'ℹ' : K('interact'), near.id === 'shop' ? t('shopPc') : near.id === 'bank' ? (canRest(s.minute) ? (isDe() ? 'Bis 6 Uhr ausruhen' : 'Rest until 6 o’clock') : (isDe() ? 'Ausruhen geht von 22 bis 6 Uhr' : 'You can rest from 22 to 6 o’clock')) : near.id === 'zeiten' ? (isDe() ? 'Bestzeiten ansehen' : 'Look at the best times') : t('houseAction')]);
    const heldNow = game.held();
    if (!near && atShutDoor()) pr.push(['ℹ', t('closedNow')]);
    const nearTool = !game.holdingBarrow() && !builder.active ? toolViews.nearest(ctrl.x, ctrl.y, ctrl.z, PICK_REACH.tool) : null;
    const nearBucket = contViews.nearest(ctrl.x, ctrl.y, ctrl.z, PICK_REACH.cont, notBarrow), nearBarrow = heldNow && game.isBarrow(heldNow) || pushCart || builder.active || srDeck ? null : contViews.nearest(ctrl.x, ctrl.y, ctrl.z, PICK_REACH.cont, onlyBarrow);
    if (heldNow && !nearTool) pr.push([K(game.isBarrow(heldNow) ? 'rotate' : 'container'), `${contName(heldNow)} ${t('putDownShort')}`]);
    else if (nearTool && (!nearBucket || heldNow || nearTool.d < Math.hypot(nearBucket.x - ctrl.x, nearBucket.z - ctrl.z))) pr.push([K('container'), `${toolName(nearTool.id)} ${t('toolTake')}`]);
    else if (nearBucket) pr.push([K('container'), `${contName(nearBucket)} ${t('take').toLowerCase()}`, `${contName(nearBucket)}: ${num1(game.loadOf(nearBucket.load))} / ${game.capOf(nearBucket).toFixed(0)} kg`]);
    // R = wheelbarrow and mine cart: take hold / let go; with both in reach the nearer one counts
    if (nearBarrow && grabAct === 'push') { if (Math.hypot(nearBarrow.x - ctrl.x, nearBarrow.z - ctrl.z) < Math.hypot(railV.x - ctrl.x, railV.z - ctrl.z)) { grabAct = 'barrow'; const i = pr.findIndex((q) => q[1] === t('cartPush')); if (i >= 0) pr.splice(i, 1); } }
    else if (nearBarrow) grabAct = 'barrow';
    if (grabAct === 'barrow') pr.push([K('rotate'), `${contName(nearBarrow)} ${t('take').toLowerCase()}`, `${contName(nearBarrow)}: ${num1(game.loadOf(nearBarrow.load))} / ${game.capOf(nearBarrow).toFixed(0)} kg`]);
    if (playing && !builder.active && !srDeck && !climb && !rig.barrowAnim && !karre.busy && input.hitAction('rotate')) {
      if (game.holdingBarrow()) { // crouch and set it down first (the drop happens when the animation ends)
        if (rig.bucket && rig.bucket.barrow && !rig.skinned) rig.barrowAnim = { mode: 'down', t: 0 }; else game.dispatch({ type: 'dropCont', ...frontSpot(0.98) });
        sfx.click();
      } else if (grabAct === 'release') { pushCart = null; pushGrab = null; sfx.click(); }
      else if (grabAct === 'push') { pushCart = railV; pushGrab = pushGrip(railV, ctrl.x, ctrl.z, camera.yaw); sfx.click(); }
      else if (grabAct === 'barrow') { rig.pendingPick = { x: nearBarrow.x, z: nearBarrow.z, yaw: nearBarrow.yaw || 0 }; if (!game.dispatch({ type: 'takeCont', uid: nearBarrow.uid, drop: frontSpot(0.6) }).ok) rig.pendingPick = null; sfx.click(); }
    }
    if (!builder.active && !srDeck && builder.hoverIndex >= 0) {
      const hp = s.placed[builder.hoverIndex], nm = tn(PLACEABLES.find((x) => x.id === (hp.steil ? 'steilband' : hp.el ? 'elektrokran' : hp.t)).name) + (hp.heavy && hp.st && hp.st !== 'run' ? ' · ⚡ ' + t('noPowerShort') : '');
      const lineable = hp.t === 'band' || hp.t === 'gleis' || hp.t === 'gleis_kurve';
      if (canMove(hp)) pr.push([K('move'), t('moveHint')]);
      if (!hp.fixed) pr.push([K('pickup'), `${nm} ${t('pickUpHint').replace(/^X: ?/, '')}`]); if (!hp.fixed && lineable) pr.push([`${K('sprint')}+${K('pickup')}`, t('removeLine')]);
      if (playing && !hp.fixed && input.hitAction('pickup')) {
        const idx = lineable && input.down('sprint') ? builder.lineOf(builder.hoverIndex) : [builder.hoverIndex];
        let n = 0, sum = 0; for (const i of idx.sort((a, b) => b - a)) { const r = game.dispatch({ type: 'unplace', index: i, quiet: idx.length > 1 }); if (r.ok) { n++; sum += r.money; } else if (idx.length === 1) { ui.toast(t('fail_' + r.reason) || '', 'bad'); sfx.error(); } }
        if (idx.length > 1) ui.toast(`${n} ${t('routeRemoved')}: +${eur(sum)}`, 'good');
        builder.clearHover();
      }
    }
    if (darkNow && !flashlight && !builder.active) pr.push([K('lamp'), s.gear.includes('taschenlampe') ? t('lampHint') : t('lampBuy')]);
    let hintP = null;
    // aiming at a belt / merger / splitter / storage / furnace: throughput, fill level and what is wrong (0.5.110)
    if (!builder.active && !srDeck && builder.hoverIndex >= 0 && s.placed[builder.hoverIndex]) {
      const hp = s.placed[builder.hoverIndex];
      if (['band', 'zusammen', 'teiler', 'lager', 'ofen1', 'ofen2', 'ofen3'].includes(hp.t)) {
        const nmid = hp.steil ? 'steilband' : hp.el ? 'elektrokran' : hp.t, def = PLACEABLES.find((x) => x.id === nmid);
        const cap = capOf(hp), fill = cap > 0 ? Math.min(100, Math.round(loadSum(hp.load || {}) / cap * 100)) : 0, fl = logi.flow.get(hp) || 0;
        const en = settings.lang === 'en';
        const pw = hp.t === 'band' ? logi.motors.why(hp) : '', kw = hp.t === 'band' && !pw ? logi.motors.kwOf(hp) : 0; if (kw > 0) pr.push(['⚡', `${tn(def.name)}: ${num1(kw)} kW ${t('beltLineKw')}`]);
        const why = hp.t === 'lager' && hp.shut ? '' : pw ? ` · ⚡ ${t(logi.motors.part(hp) > 0 ? 'beltLowShort' : 'beltPowerShort')}` : hp.st === 'noPower' ? ` · ⚡ ${t('noPowerShort')}` : hp.st === 'lowPower' ? ` · ⚡ ${t('lowPower')}` : (ports(hp).out && !logi.targetOf(hp, logi.nodes()) && loadSum(hp.load || {}) > 0) ? (atRails(logi, s.placed, hp) ? (hp.t === 'lager' ? ` · ${t('cartWait')}` : '') : ` · ⚠ ${t('noOutput')}`) : fill >= 90 && logi.jammed(hp) ? ` · ⚠ ${en ? 'backed up' : 'staut sich'}` : '';
        if (hp.t === 'lager') pr.push(['⇄', `${storeLine(hp, tn(def.name))} · ${fl.toLocaleString(en ? 'en-US' : 'de-DE', { maximumFractionDigits: 1 })} kg/s${why}`]);
        else if (/^ofen/.test(hp.t)) { const hn = hintFor(game, logi, hp, isDe()); hintP = hp; pr.push([hn.bad ? '⚠' : 'ℹ', `${tn(def.name)}: ${hn.txt} · ${en ? 'filled' : 'gefüllt'} ${fill} %`]); }
        else if (why) pr.push(['⚠', `${def ? tn(def.name) : hp.t}: ${why.replace(/^ · [⚠⚡]? ?/, '')}`]);   // belts, junctions: only what is wrong (0.5.277)
      }
    }
    // pump, fan, furnace next to you: what it does or what is missing (0.5.252)
    if (!builder.active && !srDeck && !onLift && !railV) { const i = builder.nearPlaced(['pumpe', 'luefter', 'ofen1', 'ofen2', 'ofen3'], ctrl.x, ctrl.y, ctrl.z, 2.4), q = i >= 0 ? s.placed[i] : null, hn = q && q !== hintP ? hintFor(game, logi, q, isDe()) : null; if (hn) pr.push([hn.bad ? '⚠' : 'ℹ', `${tn(PLACEABLE_NAME(q.t))}: ${hn.txt}`]); }
    { const q = splitPrompt(pr); ui.prompt(q.keys); ui.infoCard(builder.active ? null : q.cards); }   // (build mode: the build bar needs the room)
    // which tips are due (checked twice a second)
    tipStartT += dt; tipCheckT -= dt;
    if (!menuMode) {
      const r = phone.tick(dt, playing && !builder.active && !perfRun, settings.calls !== false); if (r === 'ring') sfx.ring(); else if (r === 'missed') ui.toast(t('callMissed').replace('{n}', CALLER.name), '', 6000);
      if (r === 'ring') callHand.ready();
      ringCard(ui, playing && !builder.active && phone.call ? input.key('inventory') : null);
    }
    if (tipCheckT <= 0 && settings.tips) {
      tipCheckT = 0.5;
      if (tipStartT > 4) wantTip('handbuch');
      if (s.slots.filter(Boolean).length >= 2) wantTip('inventar');
      if (game.held()) wantTip('behaelter');
      if (near && near.id === 'buyer') wantTip('verkaufen');
      if (near && near.id === 'shop') wantTip('laden');
      { const q = game.pitNear(ctrl.x, ctrl.z); if (q && Math.hypot(ctrl.x - q.x, ctrl.z - q.z) < 5) wantTip('annahme'); }
      if (builder.active) { wantTip('baumodus'); const bi = builder.selected(); if (bi && (bi.id === 'gleis' || bi.id === 'band' || bi.id === 'steilband')) wantTip('strecke'); if (bi && bi.id === 'steilband') wantTip('steilband'); }
      for (const tp of TIPS) if (tp.near && !seenTips.has(tp.id) && builder.nearPlaced(tp.near, ctrl.x, ctrl.y, ctrl.z, 3.5) >= 0) wantTip(tp.id);
      if ((s.stats.maxDepth || 0) >= 250) wantTip('gefahren');
      if ((s.stats.maxDepth || 0) >= 1000) wantTip('neustart');
      if (s.orders && s.orders.length) wantTip('auftraege');
      if (s.big && (s.big.offers.length || s.big.job)) wantTip('grossauftrag');
      if (s.day >= 3) wantTip('uebersicht');
      if ((s.skills.geologe || 0) > 0) wantTip('geologe');
      flushTips();
    }
    const shiftQ = input.down('sprint');
    if (playing && railV && !lockE && input.hitAction('action2')) {
      if (shiftQ && (railV.cp || []).length) { rails.uncouple(railV); sfx.click(); }
      else if (!shiftQ && railTip) { tipSnd = () => sfx.pour(railV ? 200 : 100); const kgT = rails.dump(railV, 1e9), seen = (builder.objs.find((q) => q.p === railV)?.node.metadata || {}).kipp?.busy; tipSnd = null; if (kgT > 0) { if (rails.tipped.pit) pitSold(rails.tipped.mats, kgT, seen); else { ui.toast(`${t('cartTipped')}: ${soldText(rails.tipped.mats, kgT)}`, 'good', 4500); if (!seen) sfx.pour(kgT); } } }
    }
    const pourAct = playing && pourC && input.hitAction('interact') ? { uid: pourC.uid } : playing && takeC && input.hitAction('action2') ? { uid: takeC.uid, take: true } : null;
    if (playing && barsI >= 0 && input.hitAction('action2')) { const r = game.dispatch({ type: 'takeBars', index: barsI }); if (r.ok) { ui.toast(`${t('barsOut')}: ${fmtKg(r.kg)}`, 'good'); sfx.click(); } else sfx.error(); }
    if (playing && palTake && input.hitAction('action2')) { const r = game.dispatch({ type: 'unstackBars', id: palTake.id }); if (r.ok) { ui.toast(`${t('barsOut')}: ${fmtKg(r.kg)}`, 'good'); sfx.click(); } else sfx.error(); }
    const takeE = playing && (stoneAct || findAct) && input.hitAction('interact');
    if (takeE && findAct) { const r = game.dispatch({ type: 'pickFinds', ...findAct }); if (r.ok) { wantTip('funde'); if (r.coins.length) { ui.toast(`${fundText(r.coins)} · +${eur(r.money)}`, 'good'); sfx.coins(); } if (r.things.length) { ui.toast(`${t('inHands')}: ${fundText(r.things)} (${s.hands.length}/${game.handSlots()})`, 'good'); sfx.click(); } } else { ui.toast(t('fail_' + r.reason) || '', 'bad'); sfx.error(); } }
    if (takeE && stoneAct) { const r = game.dispatch({ type: 'pickStones', ...stoneAct, px: ctrl.x, py: ctrl.y, pz: ctrl.z }); if (r.ok) { sfx.dig('feldstein'); } else { ui.toast(t('fail_' + r.reason) || '', 'bad'); sfx.error(); } }
    else if (pourAct && !karre.busy) { const sn = pourAct.take ? null : snapB(), to = s.conts.find((c) => c.uid === pourAct.uid), r = game.dispatch({ type: 'pourCont', ...pourAct }); if (r.ok) { ui.toast(`${t('poured')}: ${fmtKg(r.kg)}`, 'good'); pourB(sn, to, false, r.kg); } else sfx.error(); }
    else if (playing && palAct && input.hitAction('interact')) { const r = game.dispatch({ type: 'stackBars', ...palAct }); if (r.ok) { ui.toast(`${t('palDone')}: ${fmtKg(r.kg)}`, 'good'); sfx.click(); } else { ui.toast(t('fail_' + r.reason) || '', 'bad'); sfx.error(); } }
    else if (playing && railAct && input.hitAction('interact')) {
      rails.toggleLoco(railV); sfx.liftClunk();
    } else if (playing && dumpI !== -1 && !karre.busy && input.hitAction('interact')) { const sn = snapB(), to = dumpI === -2 ? game.pitNear(ctrl.x, ctrl.z) : s.placed[dumpI], r = game.dispatch(dumpI === -2 ? { type: 'dumpInto', pit: true, n: game.pitNear(ctrl.x, ctrl.z).n } : { type: 'dumpInto', index: dumpI }); if (r.ok) { if (dumpI === -2) pitSold(r.mats, r.kg, true); else ui.toast(`${t('dumped')}: ${fmtKg(r.kg)}`, 'good'); pourB(sn, to, dumpI === -2, r.kg); } else { ui.toast(t('fail_' + r.reason) || '', 'bad'); sfx.error(); } }
    else if (playing && gateI >= 0 && input.hitAction('interact')) { const r = game.dispatch({ type: 'hopperGate', index: gateI }); if (r.ok) { ui.toast(r.shut ? t('gateClosed') : t('gateOpened'), 'good'); sfx.click(); } }
    else if (playing && sortI >= 0 && input.hitAction('interact')) { (s.placed[sortI].t === 'teiler' ? ui.openSplitter : s.placed[sortI].t === 'bagger' ? ui.openBagger : ui.openSorter).call(ui, game, s.placed[sortI], relockAfterClose); input.unlock(); }
    else if (playing && ridePrio && input.hitAction('interact')) rideSrad(s.placed[liftI]);
    else if (playing && sradI >= 0 && input.hitAction('interact')) { ui.openSrad(game, s.placed[sradI], relockAfterClose, { up: ctrl.y < s.placed[sradI].ry - 1.2, go: () => rideSrad(s.placed[sradI]) }); input.unlock(); }
    else if (playing && tbmI >= 0 && input.hitAction('interact')) { ui.openTbm(game, s.placed[tbmI], relockAfterClose, () => slowWay(logi, s.placed[tbmI], isDe())); input.unlock(); }
    else if (playing && genI >= 0 && s.placed[genI] && s.placed[genI].t === 'generator' && input.hitAction('interact')) game.dispatch({ type: 'refuel', index: genI });
    else if (playing && callLift && input.hitAction('interact')) { builder.callLift(callLift.o, callLift.rel); sfx.click(); }
    else if (playing && ez && (input.hitAction('interact') || input.hitAction('action2'))) { /* bucket hoist: handled above */ }
    else if (playing && onLift && (input.hitAction('interact') || input.hitAction('action2'))) {
      const L = onLift.lift, q = input.hitAction('action2');
      if (L.target !== null) builder.rideLift(onLift, 0);
      else if (q) builder.rideLift(onLift, -1);
      else builder.rideLift(onLift, L.y > -0.05 ? -1 : 1);
      sfx.click();
    } else if (playing && look && look.card && input.mouseHit) { ui.openWare(game, act, look, relockAfterClose); input.unlock(); sfx.click(); // (a click on a good does the same as E)
    } else if (playing && input.hitAction('interact')) {
      if (wand) {
        const A = wandDo, r = A.no ? { reason: A.no } : A.do === 'hang' ? game.dispatch({ type: 'storeTool', id: A.id, hook: A.hook }) : A.do === 'takeBucket' ? game.dispatch({ type: 'takeCont', wall: true, uid: A.uid, drop: frontSpot(0.6) }) : A.do === 'shelve' ? game.dispatch({ type: 'dropCont', shelf: A.shelf, ...frontSpot(0.5) }) : game.dispatch({ type: 'packTool', id: A.id, i: A.i, hook: A.hook });
        if (r.ok) sfx.click(); else slotFail(r);
      }
      else if (look && look.card) { ui.openWare(game, act, look, relockAfterClose); input.unlock(); sfx.click(); }
      else if (look && look.can) { const m0 = s.money; act({ ...look.inf.cmd }); if (s.money < m0) { sfx.click(); if (look.kind !== 'coal') ui.toast(`${look.inf.label || look.inf.name} ${settings.lang === 'en' ? 'bought' : 'gekauft'}`, 'good'); } }
      else if (near && near.id === 'shop') { ui.openShop(game, act, relockAfterClose); input.unlock(); }
      else if (near && near.id === 'buyer') act({ type: 'sell' }); // 0.5.236: at once, without a window
      else if (near && near.id === 'zeiten') openTimes();
      else if (near && near.id === 'bank') openRest();
    } else if (!playing && ui.isOpen() && (ui.panel.kind === 'shop' || ui.panel.kind === 'ware') && input.hitAction('interact')) ui.close();
    else if (!playing && ui.isOpen() && ((ui.panel.kind.startsWith('tablet') && !ui.panel.kind.startsWith('tablet call') && input.hitAction('inventory')) || (ui.panel.kind === 'bag' && input.hitAction('bag')) || (ui.panel.kind === 'minemap' && input.hitAction('map')) || (ui.panel.kind === 'handbook' && input.hitAction('handbook'))) && performance.now() - (ui.openedAt || 0) > 250) ui.close();

    // --- character animation & held items ---
    setTool(rig, scene, s.tool);
    const heldC = game.held();
    setBucket(rig, scene, heldC ? heldC.id : 'haende');
    // both hands on the wheelbarrow → tool is put away while pushing
    if (rig.tool && rig.tool.setEnabled) rig.tool.setEnabled(!game.holdingBarrow());
    if (heldC) { const q = karre.shown(heldC, game.loadOf(heldC.load) / game.capOf(heldC)); updateBucket(rig, q.f, loadMat(q.load), q.load); }
    { const bh = heldC && game.isBarrow(heldC) ? heldC : null; karre.before(dt, rig, bh, bh && rig.bucket ? rig.bucket.dims : null); if ((pourDustT -= dt) <= 0) pourDust.emitRate = 0; }
    contViews.update(dt, ctrl); toolViews.update(dt); wandViews.update(ctrl.x, ctrl.z);
    heapViews.update(dt, ctrl.x, ctrl.z); stoneViews.update(dt, ctrl.x, ctrl.z); fundViews.update(dt, ctrl.x, ctrl.z);
    // HUD shows where the next shovel load goes
    const tg = game.digTarget(ctrl.x, ctrl.y, ctrl.z);
    const tgLoad = tg.blocked ? heldC.load : tg.load, tgCap = tg.blocked ? game.capOf(heldC) : tg.ground ? 0 : tg.cap;
    const cont = { name: tg.blocked ? CONTAINERS.find((x) => x.id === heldC.id).name : tg.name };
    const carried = game.loadOf(tgLoad);
    animate(rig, { dt, speed: hs, sprint, grounded: ctrl.grounded, vy: ctrl.vy, pitch: camera.pitch, time, low: aim ? aim.y < ctrl.y + 0.9 : true, hands: s.tool === 'haende', climbing: !!climb, crouch: ctrl.crouch, push: !!pushCart });
    if (sparkT > 0 && (sparkT -= dt) <= 0) sparks.manualEmitCount = 26; // (when the point arrives)
    windUp = toolKind(s.tool) !== 'pick' ? 0 : windGo || (input.mouseDown && playing && windUp > 0.98 && !windStop) || vmDig >= 0 ? Math.min(1, windUp + (windGo ? dt / WIND : 0)) : Math.max(0, windUp - dt / 0.35); // (raised for the blow, slowly lowered afterwards)
    // first person view: hands/tool/bucket, hide the figure
    {
      const barrow = game.holdingBarrow();
      applyView(barrow);
      if (trickleT > 0) { trickleT -= dt; trickle.emitRate = 28 * Math.min(1, trickleT); } else trickle.emitRate = 0;
      const fp = camera.mode === 'fp';
      const inHand = fp && barrow && !rig.barrowAnim && !climb && !!vm.handR && rig.bucket && rig.bucket.pivot, step = ctrl.grounded ? Math.min(1, hs / 3) : 0, calm = settings.shake === false;
      const ring = callFrame(ui), calling = fp && (callHand.active || !!ring); vm.setEnabled(fp && (!barrow || !!inHand || calling));
      if (callHand.step(fp ? dt : 9, fp && !!ring, ring, canvas.clientWidth, canvas.clientHeight, camera.cam.fov)) vmDig = -1;
      else if (inHand) { vmPhase += dt * (hs > 0.15 ? 2.1 + hs * 1.35 : 0); vmDig = -1; karre.hold(rig, step, vmPhase, calm); }
      else if (fp && !barrow && pushCart && vm.handR && karre.holdCart(pushCart, (builder.objs.find((q) => q.p === pushCart) || {}).node || rig.root, pushGrab.dir, step, vmPhase, calm)) { vmPhase += dt * (hs > 0.15 ? 2.1 + hs * 1.35 : 0); vmDig = -1; }
      else if (fp && !barrow) {
        vmPhase += dt * (climb ? (climb.t < climb.path.T ? CLIMB.speed * 2.2 : 0) : hs > 0.15 ? 2.1 + hs * 1.35 : 0);
        if (vmDig >= 0) { vmDig += dt / vmDigDur; if (vmDig >= 1) vmDig = -1; }
        if (spillT >= 0) { spillT -= dt; if (spillT < 0 && spillAt) { spill.emitter = spillAt; spill.color1 = matColor(spillMat, 1); spill.color2 = matColor(spillMat, 0.9); spill.colorDead = matColor(spillMat, 0); spill.manualEmitCount = 12; spillAt = null; } }
        vm.setTool(s.tool);
        vm.setBucket(heldC ? heldC.id : 'haende', false);
        if (heldC) vm.updateBucket(game.loadOf(heldC.load) / game.capOf(heldC), loadMat(heldC.load), heldC.load);
        vm.update({ dt, dig: vmDig, raise: windUp, ground: vmGround, phase: vmPhase, walk: ctrl.grounded ? hs / 4.2 : 0, sprint, time, climbing: !!climb, crouch: ctrl.crouch, landing: rig.land || 0 });
      } else { vmPhase += dt * (hs > 0.15 ? 2.1 + hs * 1.35 : 0); vmDig = -1; }
    }

    karre.fall(dt, rig, floorAt);

    // --- environment, day/night ---
    const depth = Math.max(0, grid.heightAt(ctrl.x, ctrl.z) - ctrl.y);
    wetNow = settings.weather === false ? CLEAR : (DEV && window.__wetter) || weatherAt(state.seed, s.day, s.minute);
    const dayF = updateDayNight(s.minute, underNow);
    if ((coverT -= dt) <= 0) { coverT = 0.5; const k = coverKey(s); if (k !== coverK) { coverK = k; nature.grassDirty(); } }
    nature.update(time, cp, ctrl, terrain.worked);
    { const up = 1 - underNow, roof = underRoof(cp.x, cp.z) && cp.y < 3.4; weather.update(dt, wetNow, dayF, up, cp, fw, sunDirNow, thunder); // (sun: the light below)
      if ((soakT -= dt) <= 0) { soakT = 0.5; soaked = settings.weather === false ? 0 : DEV && window.__wetter ? window.__wetter.soak ?? window.__wetter.wet : soak(state.seed, s.day, s.minute); }
      pools.update(dt, soaked, wetNow.rain); poolViews.update(dt, cp.y > -90);
      setRain(playing || !ui.isOpen() ? wetNow.rain * (roof ? 0.6 : 1) * (0.06 + 0.94 * up) : 0, roof || up < 0.4);
      machineDust.update(dt, state.placed, cp, (p) => logi.clock - (logi.lastMove.get(p) ?? -9) < 1.2, wetNow.wet, 0.2 + 0.8 * dayF * up); }
    // a wide open pit still has the sky above it: only shafts and tunnels get really dark (looked up twice a second)
    if (depth < 0.8) skyT = 0; else if ((skyT -= dt) <= 0) { skyT = 0.5; skySeen = openSky(grid, ctrl.x, ctrl.y + 1.6, ctrl.z); }
    skyNow += ((depth < 0.8 ? 1 : skySeen) - skyNow) * Math.min(1, dt * 2);
    const under = underground(smooth(0.8, 3.5, depth), skyNow);
    underNow = under; deepNow = smooth(14, 40, depth); // (the look of the next picture)
    if (terrain.plugin) { terrain.plugin.air = RICH ? under : 0; terrain.plugin.stones = settings.stones !== false && !stonesOff; }
    if (motes) motes.update(under, cp, headLamp.intensity > 0 || (terrain.plugin && (terrain.plugin.lamps || []).some((l) => Math.hypot(l.x - cp.x, l.y - cp.y, l.z - cp.z) < 9)));
    // head lamp: bought in the shop, switched with F (no free automatic light any more)
    darkNow = needsLamp(under, dayF);
    if (flashlight && s.gear.includes('taschenlampe')) { headLamp.intensity = 45; headLamp.range = 38; headLamp.angle = 0.85; }
    else headLamp.intensity = 0;
    dayNow = dayF; builder.updateLights(ctrl.x, ctrl.z, nightOf(dayF));
    sradFx.update(dt, { x: cp.x, y: cp.y, z: cp.z, yaw: camera.yaw }, dayF, playing || !ui.isOpen(), under); fraeseFx.update(cp, dayF, playing || !ui.isOpen());
    // lamp sits just in front of the face, so it never lights the character's own head/neck from inside
    { const hl = Math.hypot(fw.x, fw.z) || 1; headLamp.position.set(ctrl.x + fw.x / hl * 0.35, ctrl.y + (ctrl.crouch ? 1.2 : 1.75), ctrl.z + fw.z / hl * 0.35); }
    headLamp.direction.set(fw.x, fw.y, fw.z);
    // 0.5.107: a bit less sky fill by day so sun shadows read stronger
    const lampFill = builder.lampFill(ctrl.x, ctrl.y, ctrl.z, nightOf(dayF)); // the lamps of an excavator nearby brighten everything around a little
    scene.environmentIntensity = Math.max((0.15 + dayF * 0.7) * (1 - under * 0.75) * lookNow.env, lampFill * 0.5);
    hemi.intensity = Math.max((0.08 + dayF * 0.18) * (1 - under * 0.7) * lookNow.hemi, lampFill * 0.2);
    setAmbience(dayF * (1 - 0.9 * wetNow.rain), under > 0.5);

    // --- periodic UI ---
    hudT -= dt;
    if (hudT <= 0) {
      hudT = 0.1;
      { const off = logi.motors.lines.filter((l) => l.why === 'noPower' && l.kw > 0).length; ui.stopLines([...stopWatch.active(state.placed).map(stopText), ...(off ? [`⚠ ${off > 1 ? off + ' × ' : ''}${t('beltStopped')}`] : [])]); }
      ui.updateHUD({ digKg: game.digKg(tool) * (tool.sucks ? LOOSE.scoopKg : 1), name: s.name, money: s.money, minute: s.minute, day: s.day, depth, region: tn(regionAt(depth).name) + (lastHz && lastHz.inWater > 0 ? ` · ${t('water')}` : '') + (lastHz && lastHz.gasZone ? ` · ${t('air')} ${Math.round(lastHz.air * 100)} %` : '') + (lastHz && lastHz.hotZone ? ` · ${Math.round(lastHz.temp)} °C` : ''), tool, container: cont, carried, capacity: tgCap, ground: !!tg.ground, hands: s.hands, handSlots: game.handSlots(), stamina: s.stamina, maxStamina: game.maxStamina(), health: s.health, slots: s.slots.map((_, i) => slotView(s, i)), maxDepth: s.stats.maxDepth || 0 });
      { if (state.skillNew) { delete state.skillNew; ui.toast(t('skillNew'), 'good', 12000); }
        const N = s.night && s.night.done < s.night.kg ? [{ night: true, head: `🌙 ${t('nightJob')} · ${t('until6')}`, text: nightText(s.night), prog: goalProg([s.night.done, s.night.kg, 'kg']) }] : [];
        const L = settings.tutorial ? boxRows() : []; if (L.length) L.push({ foot: true, text: `${t('taskHow')} (${input.key('inventory')})` }); ui.tutorial(!settings.tutorial ? (N.length ? N : null) : N.concat(state.goalClaim.length ? [{ gift: true, head: `✓ ${state.goalClaim.length} ${t(state.goalClaim.length > 1 ? 'giftsWait' : 'giftWaits')} (${input.key('inventory')})`, text: '' }] : [], L.length ? L : [{ head: '', text: t(game.openTasks().length ? 'pinHint' : 'goalsAllDone') }]));
        shopNote(); }
    }
    if (B.halle) B.halle.update(dt, game, ctrl.x, ctrl.z, settings.lang);
    scaleT -= dt;
    if (scaleT <= 0 && B.scaleScreen) {
      scaleT = 0.25;
      const o = near && near.id === 'buyer' ? scaleOffer(game, scaleNear()) : { kg: 0, eur: 0 }, key = o.kg.toFixed(2) + o.eur.toFixed(2);
      if (key !== scaleKey) { scaleKey = key; const kgT = o.kg.toLocaleString(settings.lang === 'en' ? 'en-US' : 'de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' kg', eurT = eur(o.eur), F = (s, m) => `bold ${Math.min(m, Math.floor(470 / (s.length * 0.61)))}px monospace`;
        B.scaleScreen.drawText(kgT, 24, 112, F(kgT, 92), '#7dff9a', '#061008', true, false); B.scaleScreen.drawText(eurT, 24, 218, F(eurT, 80), '#ffd27a', null, true, true); }
      if (B.times && Math.hypot(ctrl.x - TIMES_POS.x, ctrl.z - TIMES_POS.z) < 60) { const d = timesBoard(s, best), k = settings.lang + JSON.stringify(d); if (k !== timesSeen) { timesSeen = k; B.times.draw(d, settings.lang); } }
      // price and order board: painted anew only when something on it has changed and somebody is there to see it
      if (B.board && Math.hypot(ctrl.x - LAYOUT.buyerScale.x, ctrl.z - LAYOUT.buyerScale.z) < 60) { const d = boardData(game), k = boardKey(d, settings.lang); if (k !== boardSeen) { boardSeen = k; B.board.draw(d, settings.lang); } }
    }
    // dynamic resolution (render/aufloesung.js): menus, the main menu and the performance test do not count
    if (playing && !perfRun && !menuMode) {
      const m = meter.frame(engine.getDeltaTime(), cpuMs, gpuMs(), resol.scale, performance.now(), lastPart);
      if (m && settings.dynRes) { resol.step(m, (QUALITY[settings.quality] || QUALITY.hoch).scale(), performance.now()); applyScale(); }
    } else { meter.pause(); resol.rest(); }
    perfTick();
    if (fpsT <= 0) { fpsT = 0.5; ui.fps(`${DEV ? 'DEV · ' : ''}${Number.isFinite(engine.getFps()) ? engine.getFps().toFixed(0) : '–'} FPS · ${engine.getHardwareScalingLevel().toFixed(2)}x${terrain.fellBack ? ' · flat' : ''}${perf ? ` · Frame ${perf.frameTimeCounter.lastSecAverage.toFixed(1)} ms · Render ${perf.renderTimeCounter.lastSecAverage.toFixed(1)} ms · Meshes ${perf.activeMeshesEvaluationTimeCounter.lastSecAverage.toFixed(1)} ms · DC ${perf.drawCallsCounter ? perf.drawCallsCounter.current : "-"} · Obj ${scene.getActiveMeshes().length}` : ''}`, settings.showFps); }
    saveT += dt;
    if (saveT > 60 && playing) { saveT = 0; doSave(true); }

    input.endFrame();
    if (menuMode && ctx.menu) {
      // main-menu background: the camera circles the property slowly, hands hidden
      vm.setEnabled(false);
      menuAng += dt * 0.06;
      const cx = ctrl.x, cz = ctrl.z, gy = grid.heightAt(cx, cz), R = 34, c = camera.cam;
      c.position.set(cx + Math.sin(menuAng) * R, gy + 9, cz + Math.cos(menuAng) * R);
      c.rotation.set(Math.atan2(7, R), Math.atan2(cx - c.position.x, cz - c.position.z), 0);
    }
    const draw0 = performance.now(), cam0 = camera.cam.position; drawFrom(cam0.x, cam0.y, cam0.z); scene.render(); cpuMs = performance.now() - cpu0; cpuPart.draw = performance.now() - draw0;
  });

  function updateDayNight(minute, under = 0) {
    const ang = sunAngle(minute);
    const el = Math.sin(ang);
    const sunDir = V3(Math.cos(ang) * 0.8, el, 0.45).normalize();
    const day = smooth(-0.1, 0.25, el);
    const low = 1 - smooth(0.05, 0.45, el);
    if (el > -0.04) { sun.direction = sunDir.scale(-1); sun.diffuse.set(1, 0.93 - low * 0.33, 0.82 - low * 0.5); sun.intensity = 3.3 * smooth(-0.04, 0.2, el); }
    else { sun.direction = V3(-sunDir.x, sunDir.y, -sunDir.z).normalize(); sun.diffuse.set(0.55, 0.65, 0.95); sun.intensity = 0.22 * smooth(0.04, 0.3, -el); }
    sun.position = sun.direction.scale(-250);
    const lk = lookNow = lookAt(day, low, under, LOOK, deepNow, RICH), fc = lk.fog, gl = greyLook(wetNow, day, 1 - under); sunDirNow = sunDir; sun.intensity *= gl.sun; lk.env *= gl.env; lk.hemi *= gl.hemi; // clouds and rain take the sun away and turn the haze grey
    for (let i = 0; i < 3; i++) fc[i] += (gl.fog[i] - fc[i]) * gl.mix; scene.fogDensity = lk.fogDensity + Math.max(0, gl.density - lk.fogDensity) * gl.mix; sun.intensity *= lk.sun; sun.diffuse.g *= lk.sunG; sun.diffuse.b *= lk.sunB;
    if (pipeline && pipeline.imageProcessing) { const ip = pipeline.imageProcessing; if (Math.abs(ip.exposure - lk.exposure) > 0.002) quietSet(ip, 'exposure', lk.exposure); if (Math.abs(ip.contrast - lk.contrast) > 0.002) quietSet(ip, 'contrast', lk.contrast); if (ip.colorCurves && Math.abs(ip.colorCurves.globalSaturation - lk.saturation) > 0.2) ip.colorCurves.globalSaturation = lk.saturation; }
    scene.fogColor.set(fc[0], fc[1], fc[2]); scene.clearColor.set(fc[0], fc[1], fc[2], 1);
    if (skyMat) { skyMat.sunPosition = sunDir.scale(1000); skyMat.luminance = 0.12 + day * 0.9; }
    nature.cloudMat.emissiveColor.set(0.08 + day * 0.9 + low * 0.05 * day, 0.08 + day * (0.88 - low * 0.2), 0.1 + day * (0.88 - low * 0.35));
    // photo sky: full by day, warm and fading at dusk, gone at night (the flat cloud layer takes over then)
    const domeA = skyDome ? smooth(-0.05, 0.1, el) : 0, shut = wetNow.cover > 0.995 && under < 0.5; // (shut: the cloud cover hides everything behind it) // (0.5.263: until the sun is down, so the sunset sky glows with the hills)
    // the computed sky is an expensive shader: not drawn while the photo hides it completely (its probe is only needed when the photo light failed to load)
    const probeOn = probe && scene.environmentTexture === probe.cubeTexture;
    if (skyBox) skyBox.isVisible = (domeA < 0.999 && !shut) || !!probeOn;
    if (skyDome) {
      skyDome.setEnabled(domeA > 0.01 && !shut);
      skyDomeMat.alpha = domeA;
      skyDome.rotation.y = Math.atan2(sunDir.x, sunDir.z) - SKY_SUN_AZ;
      skyDomeTex.level = (0.55 + 0.45 * day) * (1 - low * 0.25) * lk.domeDim; skyDomeMat.emissiveColor.set(lk.dome[0], lk.dome[1], lk.dome[2]); // (the evening sky takes the colour of the sun)
    }
    nature.cloudMat.alpha = (0.35 + day * 0.65) * (1 - domeA * 0.92) * (1 - wetNow.cover);
    const night = 1 - day;
    nightSky.update(night * (1 - wetNow.cover), sunDir);
    for (const l of lights) {
      if (l.light) l.light.intensity = Math.max(l.power * night, l.day || 0);
      if (l.mesh) l.mesh.material.emissiveColor.set(night * 1.6 + (l.always ? 0.9 : 0), night * 1.45 + (l.always ? 0.85 : 0), night * 1.05 + (l.always ? 0.7 : 0));
    }
    setSigns(scene, LOOK.sign[0] + (LOOK.sign[1] - LOOK.sign[0]) * night);
    M().window.emissiveColor.set(night * 0.75, night * 0.55, night * 0.3);
    const bucket = Math.round(minute / 12);
    if (probeOn && bucket !== lastDay) { lastDay = bucket; probe.cubeTexture.resetRefreshCounter(); }
    return day;
  }

  return ctx;
}
