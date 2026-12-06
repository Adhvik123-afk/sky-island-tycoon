import * as THREE from "three";

// Sky Island Tycoon — complete browser game logic.
// Works with this repository's index.html and styles.css.
const $ = (selector) => document.querySelector(selector);
const SAVE_KEY = "sky-island-tycoon-save-v1";
const ISLANDS = [
  { name: "Starter Island", unlock: 0, grass: "#77ce60", sky: "#91dcff", npcs: ["Mira", "Pip"] },
  { name: "Crystal Island", unlock: 30, grass: "#66cbb2", sky: "#8cdfff", npcs: ["Zuri", "Bram"] },
  { name: "Cloud Kingdom", unlock: 80, grass: "#9bdcfa", sky: "#a7c7ff", npcs: ["Luna", "Finn"] }
];
const ITEMS = [
  { id: "sunhat", name: "Sunny Straw Hat", category: "Hats", icon: "👒", price: 12, color: "#f2c65d" },
  { id: "crown", name: "Cloud Crown", category: "Hats", icon: "👑", price: 45, color: "#ffd64f" },
  { id: "wizard", name: "Star Wizard Hat", category: "Hats", icon: "🧙", price: 65, color: "#8269db" },
  { id: "wings", name: "Skybird Wings", category: "Wings", icon: "🪽", price: 35, color: "#a8edff" },
  { id: "fairy", name: "Fairy Wings", category: "Wings", icon: "🧚", price: 70, color: "#e9a5ff" },
  { id: "pet-bunny", name: "Cloud Bunny", category: "Pets", icon: "🐰", price: 40, color: "#fff0ef" },
  { id: "pet-fox", name: "Star Fox", category: "Pets", icon: "🦊", price: 75, color: "#ff9a54" },
  { id: "outfit-blue", name: "Ocean Outfit", category: "Outfits", icon: "🧥", price: 20, color: "#5296e8" },
  { id: "outfit-pink", name: "Candy Outfit", category: "Outfits", icon: "👗", price: 30, color: "#ff82b4" },
  { id: "outfit-gold", name: "Royal Outfit", category: "Outfits", icon: "🥋", price: 80, color: "#edbd44" },
  { id: "shoes", name: "Cloud Sneakers", category: "Shoes", icon: "👟", price: 18, color: "#73d5ff" },
  { id: "trail", name: "Rainbow Trail", category: "Trails", icon: "🌈", price: 55, color: "#ff80bb" },
  { id: "sparkle", name: "Sparkle Trail", category: "Trails", icon: "✨", price: 38, color: "#b391ff" },
  { id: "glasses", name: "Star Glasses", category: "Accessories", icon: "🕶️", price: 25, color: "#4e6a99" },
  { id: "backpack", name: "Explorer Pack", category: "Accessories", icon: "🎒", price: 32, color: "#ff9d67" }
];
const QUESTS = [
  { id: "collect5", title: "Crystal Collector", description: "Collect 5 sky crystals.", target: 5, xp: 80, progress: s => s.collected },
  { id: "build1", title: "Little Builder", description: "Build your first island building.", target: 1, xp: 100, progress: s => s.buildings.length },
  { id: "visit3", title: "Sky Explorer", description: "Visit all three islands.", target: 3, xp: 120, progress: s => s.islandsVisited.length }
];

function freshSave() {
  return { coins: 15, level: 1, xp: 0, owned: ["sunhat"], equipped: {}, currentIsland: 0,
    islandsVisited: [0], collected: 0, collectedCrystalKeys: [], buildings: [], completedQuests: [] };
}
function readSave() {
  try {
    const stored = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!stored || typeof stored !== "object") return freshSave();
    const result = { ...freshSave(), ...stored };
    result.coins = Math.max(0, Number(result.coins) || 0);
    result.level = Math.max(1, Number(result.level) || 1);
    result.xp = Math.max(0, Number(result.xp) || 0);
    result.currentIsland = Math.max(0, Math.min(ISLANDS.length - 1, Number(result.currentIsland) || 0));
    for (const key of ["owned", "islandsVisited", "collectedCrystalKeys", "buildings", "completedQuests"])
      if (!Array.isArray(result[key])) result[key] = freshSave()[key];
    if (!result.equipped || typeof result.equipped !== "object") result.equipped = {};
    result.owned = [...new Set(["sunhat", ...result.owned])];
    result.islandsVisited = [...new Set([0, ...result.islandsVisited])];
    return result;
  } catch (error) {
    console.warn("Could not load saved game; starting a new game.", error);
    return freshSave();
  }
}
let save = readSave();
let toastTimer = 0;
function toast(message) {
  const node = $("#toast");
  if (!node) return;
  node.textContent = message;
  node.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove("visible"), 2200);
}
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }
  catch (error) { console.warn("Could not save progress.", error); toast("Progress could not be saved in this browser."); }
}
function startupError(error) {
  console.error("Sky Island Tycoon failed to start:", error);
  const screen = $("#loading-screen");
  if (screen) {
    screen.innerHTML = `<div class="loading-content"><h1>Game could not start</h1><p class="loading-tagline">Check your connection, then refresh. Details: ${String(error?.message || error).replace(/[<>]/g, "")}</p></div>`;
  }
}

try {
  startGame();
} catch (error) {
  startupError(error);
}

function startGame() {
  const canvas = $("#world");
  if (!canvas) throw new Error("Missing canvas #world. Check index.html.");
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(ISLANDS[save.currentIsland].sky);
  scene.fog = new THREE.Fog(ISLANDS[save.currentIsland].sky, 55, 125);
  const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, 0.1, 180);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  scene.add(new THREE.HemisphereLight("#e7f8ff", "#66865c", 2));
  const sun = new THREE.DirectionalLight("#fff2d6", 3);
  sun.position.set(-18, 30, 18); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -28; sun.shadow.camera.right = 28;
  sun.shadow.camera.top = 28; sun.shadow.camera.bottom = -28;
  scene.add(sun);

  const mat = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });
  const mats = {
    grass: ISLANDS.map(i => mat(i.grass)), rock: mat("#8c684f"), darkRock: mat("#6f5448"), trunk: mat("#8b583a"),
    leaves: ["#50b65e", "#79cf62", "#3ea875"].map(c => mat(c)), skin: mat("#ffd1a1"), pants: mat("#4b6db5"),
    shoe: mat("#fff0d6"), white: mat("#fff"),
    crystal: new THREE.MeshStandardMaterial({ color: "#65f4ff", emissive: "#168dbb", emissiveIntensity: 1.1, roughness: 0.25 }),
    water: new THREE.MeshStandardMaterial({ color: "#75eaff", transparent: true, opacity: 0.72, emissive: "#238eb6", side: THREE.DoubleSide })
  };
  const islands = [], npcs = [], clouds = [], buildingMeshes = [];
  let currentIsland = save.currentIsland, elapsed = 0, incomeTimer = 0, saveTimer = 0;
  let shopCategory = "Hats", teleporting = false;

  function makeTree() {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.2, .3, 1.35, 7), mats.trunk);
    trunk.position.y = .68; trunk.castShadow = true; tree.add(trunk);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(.9, 1), mats.leaves[Math.floor(Math.random() * mats.leaves.length)]);
    crown.position.y = 1.75; crown.scale.y = 1.15; crown.castShadow = true; tree.add(crown);
    const crown2 = new THREE.Mesh(new THREE.IcosahedronGeometry(.55, 1), mats.leaves[1]);
    crown2.position.set(.4, 2.1, 0); crown2.castShadow = true; tree.add(crown2);
    return tree;
  }
  function makeCloud(x, y, z, scale) {
    const group = new THREE.Group(); group.position.set(x, y, z); group.scale.setScalar(scale);
    const white = new THREE.MeshStandardMaterial({ color: "#fff", roughness: 1 });
    for (let i = 0; i < 5; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(i === 2 ? 2 : 1.55, 10, 8), white);
      puff.position.set((i - 2) * 1.35, (i % 2) * .35, Math.sin(i) * .2); puff.scale.y = .7; group.add(puff);
    }
    scene.add(group); clouds.push(group);
  }
  [[-36,9,-35,1.25],[39,4,-42,.9],[42,8,35,1.1],[-45,3,28,.8],[5,18,-55,1.5]].forEach(args => makeCloud(...args));

  function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function nameLabel(name) {
    const canvas = document.createElement("canvas"); canvas.width = 512; canvas.height = 128;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "rgba(255,255,255,.92)"; roundedRect(ctx, 20, 20, 472, 88, 36); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 8; ctx.stroke();
    ctx.fillStyle = "#344968"; ctx.font = "bold 46px system-ui"; ctx.textAlign = "center"; ctx.fillText(name, 256, 78);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthTest: false }));
    sprite.scale.set(2.5, .63, 1); sprite.position.y = 3.25; return sprite;
  }
  function makeNpc(name, variant, islandIndex) {
    const npc = new THREE.Group();
    npc.userData = { name, islandIndex, route: variant === 0 ? [[-5,-4],[2,-6],[5,1],[-4,3]] : [[6,-5],[8,2],[1,7],[-5,2]], routeIndex: 0, speed: .8 + variant * .12, phase: Math.random() * 5 };
    const index = (variant + islandIndex) % 4;
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(.37, .54, 4, 8), mat(["#8b76e8","#54b9a2","#ed8d65","#679be9"][index]));
    body.position.y = 1.02; body.castShadow = true; npc.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.4, 12, 10), mats.skin); head.position.y = 1.92; head.castShadow = true; npc.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(.42, 10, 8, 0, Math.PI * 2, 0, Math.PI * .48), mat(["#604334","#39364f","#d16b4b","#e2b64e"][index]));
    hair.position.y = 2.08; npc.add(hair);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(.45, .55, 7), mat(["#ffd052","#7ac9f4","#ef92bb","#77ce7b"][index])); hat.position.y = 2.5; npc.add(hat);
    for (const x of [-.13, .13]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(.04, 6, 6), mat("#34415c")); eye.position.set(x, 1.94, .36); npc.add(eye); }
    npc.add(nameLabel(name)); npcs.push(npc); return npc;
  }

  function makeIsland(data, index) {
    const root = new THREE.Group(); root.visible = index === currentIsland; scene.add(root);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(17, 16, 1.1, 12), mats.grass[index]);
    top.position.y = -.1; top.receiveShadow = true; root.add(top);
    const cliff = new THREE.Mesh(new THREE.CylinderGeometry(16, 11, 6, 12), mats.rock);
    cliff.position.y = -3.6; cliff.castShadow = true; cliff.receiveShadow = true; root.add(cliff);
    const point = new THREE.Mesh(new THREE.ConeGeometry(11, 7, 10), mats.darkRock); point.position.y = -9.5; point.castShadow = true; root.add(point);
    for (let i = 0; i < 13; i++) {
      const a = i / 13 * Math.PI * 2;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(.8 + Math.random(), 0), i % 2 ? mats.rock : mats.darkRock);
      rock.position.set(Math.cos(a) * (10 + Math.random() * 4), -6 - Math.random() * 2, Math.sin(a) * (10 + Math.random() * 4));
      rock.scale.y = 1.5; rock.castShadow = true; root.add(rock);
    }
    for (const [x,z] of [[-8,-15],[12,-9],[-15,6]]) {
      const fall = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 9), mats.water); fall.position.set(x, -5.7, z); fall.rotation.y = Math.atan2(x, z); root.add(fall);
    }
    [[-12,-8],[11,-10],[-13,5],[14,5],[-8,12],[8,13],[-2,-14],[4,14]].forEach(([x,z], i) => {
      const tree = makeTree(); tree.position.set(x, .45, z); tree.scale.setScalar(.78 + (i % 3) * .13); root.add(tree);
    });
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 12;
      const flower = new THREE.Mesh(new THREE.SphereGeometry(.12, 7, 6), mat(["#ff88b2","#ffe875","#c696ff","#fff"][i % 4]));
      flower.position.set(Math.cos(a) * r, .47, Math.sin(a) * r); root.add(flower);
    }
    const crystalSpots = [[-5,-1],[4,-5],[7,3],[-8,2],[1,11],[11,9],[-2,-11],[14,-2],[-12,-3],[3,1]];
    const crystals = crystalSpots.map(([x,z], i) => {
      const key = `${index}:${i}`, collected = save.collectedCrystalKeys.includes(key);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.43), mats.crystal); gem.position.set(x, 1.1, z); gem.castShadow = true; gem.visible = !collected; root.add(gem);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(.56, .025, 5, 16), new THREE.MeshBasicMaterial({ color: "#c1fbff" }));
      halo.position.copy(gem.position); halo.rotation.x = Math.PI / 2; halo.visible = !collected; root.add(halo);
      return { key, gem, halo, baseY: 1.1, phase: Math.random() * 6, active: !collected };
    });
    const islandNpcs = data.npcs.map((name, n) => {
      const npc = makeNpc(name, n, index); npc.position.set(n === 0 ? -5 : 6, .5, n === 0 ? -4 : -5); root.add(npc); return npc;
    });
    const buildingRoot = new THREE.Group(); root.add(buildingRoot);
    islands.push({ root, crystals, npcs: islandNpcs, buildingRoot });
  }
  ISLANDS.forEach(makeIsland);

  const player = new THREE.Group(); scene.add(player); player.position.set(0, .5, 6);
  const outfitMaterial = mat("#ff8b67");
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.43, .58, 4, 8), outfitMaterial); torso.position.y = 1.04; torso.castShadow = true; player.add(torso);
  const playerHead = new THREE.Mesh(new THREE.SphereGeometry(.45, 14, 12), mats.skin); playerHead.position.y = 2.02; playerHead.castShadow = true; player.add(playerHead);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(.47, 12, 8, 0, Math.PI * 2, 0, Math.PI * .48), mat("#604334")); hair.position.y = 2.19; player.add(hair);
  for (const x of [-.15, .15]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), mat("#34415c")); eye.position.set(x, 2.03, .41); player.add(eye); }
  const legs = [], arms = [], shoes = [];
  for (const x of [-.21, .21]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.15, .39, 3, 7), mats.pants); leg.position.set(x, .42, 0); leg.castShadow = true; player.add(leg); legs.push(leg);
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 7), mats.shoe); shoe.scale.set(1.15, .65, 1.4); shoe.position.set(x, .16, .1); player.add(shoe); shoes.push(shoe);
  }
  for (const x of [-.53, .53]) {
    const arm = new THREE.Group(); arm.position.set(x, 1.38, 0);
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(.12, .36, 3, 7), mats.skin); mesh.position.y = -.24; mesh.castShadow = true; arm.add(mesh); player.add(arm); arms.push(arm);
  }

  let cosmetics = { hat: null, wings: null, accessory: null, pet: null, trail: null };
  function refreshCosmetics() {
    Object.values(cosmetics).forEach(obj => obj?.parent?.remove(obj));
    cosmetics = { hat: null, wings: null, accessory: null, pet: null, trail: null };
    const item = id => ITEMS.find(i => i.id === id), equipped = save.equipped;
    const hatItem = item(equipped.Hats);
    if (hatItem) { const hat = new THREE.Mesh(new THREE.ConeGeometry(.43, .58, 8), mat(hatItem.color)); hat.position.y = 2.55; player.add(hat); cosmetics.hat = hat; }
    const wingItem = item(equipped.Wings);
    if (wingItem) {
      const wings = new THREE.Group();
      for (const side of [-1, 1]) { const wing = new THREE.Mesh(new THREE.SphereGeometry(.42, 10, 8), mat(wingItem.color)); wing.scale.set(.55, 1.05, .26); wing.position.set(side * .55, 1.55, -.2); wing.rotation.z = side * .45; wings.add(wing); }
      player.add(wings); cosmetics.wings = wings;
    }
    const accItem = item(equipped.Accessories);
    if (accItem) {
      const acc = new THREE.Group();
      if (accItem.id === "backpack") { const pack = new THREE.Mesh(new THREE.BoxGeometry(.55, .65, .28), mat(accItem.color)); pack.position.set(0, 1.15, -.43); acc.add(pack); }
      else {
        for (const x of [-.17, .17]) { const lens = new THREE.Mesh(new THREE.BoxGeometry(.23, .14, .07), mat(accItem.color)); lens.position.set(x, 2.03, .43); acc.add(lens); }
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(.12, .05, .06), mat(accItem.color)); bridge.position.set(0, 2.03, .44); acc.add(bridge);
      }
      player.add(acc); cosmetics.accessory = acc;
    }
    const shoeItem = item(equipped.Shoes); shoes.forEach(shoe => { shoe.material = shoeItem ? mat(shoeItem.color) : mats.shoe; });
    const outfit = item(equipped.Outfits); outfitMaterial.color.set(outfit ? outfit.color : "#ff8b67");
    const petItem = item(equipped.Pets);
    if (petItem) {
      const pet = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(.38, 10, 9), mat(petItem.color)); body.position.y = .42; pet.add(body);
      for (const x of [-.19, .19]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(.12, .36, 6), mat(petItem.color)); ear.position.set(x, .77, 0); pet.add(ear); }
      for (const x of [-.12, .12]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 6), mat("#35445c")); eye.position.set(x, .48, .33); pet.add(eye); }
      scene.add(pet); cosmetics.pet = pet;
    }
    const trailItem = item(equipped.Trails);
    if (trailItem) { const ring = new THREE.Mesh(new THREE.TorusGeometry(.5, .07, 6, 16), new THREE.MeshBasicMaterial({ color: trailItem.color, transparent: true, opacity: .75 })); ring.rotation.x = Math.PI / 2; ring.position.y = .18; player.add(ring); cosmetics.trail = ring; }
  }
  refreshCosmetics();

  function makeBuilding(type) {
    const group = new THREE.Group();
    if (type === "cottage") {
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.45, 1.6), mat("#fff0d1")); base.position.y = .74; base.castShadow = true; group.add(base);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.1, 4), mat("#f17c67")); roof.position.y = 2; roof.rotation.y = Math.PI / 4; group.add(roof);
      const door = new THREE.Mesh(new THREE.BoxGeometry(.4, .8, .08), mat("#80523c")); door.position.set(0, .4, .84); group.add(door);
    } else if (type === "mill") {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(.8, 1, 1.8, 8), mat("#f4cd70")); base.position.y = .9; base.castShadow = true; group.add(base);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 8), mat("#fff0bd")); roof.position.y = 2.25; group.add(roof);
      const blades = new THREE.Group(); blades.position.set(0, 1.55, .82); group.add(blades);
      for (let i = 0; i < 4; i++) { const blade = new THREE.Mesh(new THREE.BoxGeometry(.13, 1.05, .06), mats.white); blade.position.y = .54; blade.rotation.z = i * Math.PI / 2; blades.add(blade); }
      group.userData.blades = blades;
    } else {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(.65, 1, 2.1, 8), mat("#9b82e8")); base.position.y = 1.05; base.castShadow = true; group.add(base);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.35, 8), mat("#4e78c8")); cap.position.y = 2.75; group.add(cap);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(.32, 10, 8), mats.crystal); orb.position.y = 3.55; group.add(orb); group.userData.orb = orb;
    }
    return group;
  }
  function restoreBuildings() {
    for (const island of islands) island.buildingRoot.clear();
    buildingMeshes.length = 0;
    save.buildings.forEach(b => {
      if (!islands[b.island] || !["cottage", "mill", "tower"].includes(b.type)) return;
      const mesh = makeBuilding(b.type); mesh.position.set(b.x, .5, b.z); islands[b.island].buildingRoot.add(mesh); buildingMeshes.push(mesh);
    });
  }
  restoreBuildings();
  const incomeRate = () => save.buildings.reduce((sum, b) => sum + (b.type === "cottage" ? 1 : b.type === "mill" ? 3 : 7), 0);
  const xpNeeded = level => 100 + (level - 1) * 50;
  function updateHud() {
    if ($("#coins")) $("#coins").textContent = Math.floor(save.coins);
    if ($("#level")) $("#level").textContent = save.level;
    if ($("#level-label")) $("#level-label").textContent = save.level;
    if ($("#xp-label")) $("#xp-label").textContent = `${save.xp} / ${xpNeeded(save.level)} XP`;
    if ($("#xp-fill")) $("#xp-fill").style.width = `${Math.min(100, save.xp / xpNeeded(save.level) * 100)}%`;
    if ($("#island-name")) $("#island-name").textContent = ISLANDS[currentIsland].name;
  }
  function awardXP(amount) {
    save.xp += amount; let leveled = false;
    while (save.xp >= xpNeeded(save.level)) { save.xp -= xpNeeded(save.level); save.level++; save.coins += 100; leveled = true; }
    if (leveled) {
      const popup = $("#level-popup");
      if (popup) { $("#new-level").textContent = `LEVEL ${save.level}`; popup.hidden = false; popup.classList.remove("show"); void popup.offsetWidth; popup.classList.add("show"); setTimeout(() => { popup.hidden = true; }, 2300); }
      toast("Level up! You earned 100 coins!");
    }
    updateHud(); persist();
  }

  const modal = $("#modal"), modalContent = $("#modal-content");
  function openModal(html) { if (!modal || !modalContent) return; modalContent.innerHTML = html; modal.hidden = false; }
  function closeModal() { if (modal) modal.hidden = true; }
  $("#close-modal")?.addEventListener("click", closeModal);
  modal?.addEventListener("pointerdown", e => { if (e.target === modal) closeModal(); });
  addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

  function showShop() {
    const categories = ["Hats", "Wings", "Pets", "Outfits", "Shoes", "Trails", "Accessories"];
    function render() {
      const items = ITEMS.filter(item => item.category === shopCategory);
      modalContent.innerHTML = `<h2>✨ Cloud Closet</h2><p class="subtitle">Preview, purchase, and equip your style. Coins: 💰 ${Math.floor(save.coins)}</p>
        <div class="category-row">${categories.map(c => `<button class="${c === shopCategory ? "selected" : ""}" data-category="${c}">${c}</button>`).join("")}</div>
        <div class="item-grid">${items.map(item => {
          const owned = save.owned.includes(item.id), equipped = save.equipped[item.category] === item.id;
          return `<article class="item-card"><div class="item-preview">${item.icon}</div><h3>${item.name}</h3><p>${owned ? "Owned" : `💰 ${item.price} coins`}</p>${owned ? `<button class="item-action primary" data-equip="${item.id}">${equipped ? "Equipped" : "Equip"}</button>` : `<button class="item-action primary" data-buy="${item.id}" ${save.coins < item.price ? "disabled" : ""}>Buy</button>`}</article>`;
        }).join("")}</div>`;
      modalContent.querySelectorAll("[data-category]").forEach(button => button.onclick = () => { shopCategory = button.dataset.category; render(); });
      modalContent.querySelectorAll("[data-buy]").forEach(button => button.onclick = () => {
        const item = ITEMS.find(i => i.id === button.dataset.buy);
        if (!item || save.coins < item.price || save.owned.includes(item.id)) return;
        save.coins -= item.price; save.owned.push(item.id); persist(); updateHud(); awardXP(8); render(); toast(`${item.name} purchased!`);
      });
      modalContent.querySelectorAll("[data-equip]").forEach(button => button.onclick = () => {
        const item = ITEMS.find(i => i.id === button.dataset.equip); if (!item) return;
        save.equipped[item.category] = save.equipped[item.category] === item.id ? null : item.id;
        refreshCosmetics(); persist(); render(); toast("Style updated!");
      });
    }
    render(); modal.hidden = false;
  }
  function progressFor(quest) { return Math.min(quest.target, Number(quest.progress(save)) || 0); }
  function showQuests() {
    openModal(`<h2>📜 Island Quests</h2><p class="subtitle">Complete goals for XP and level-up rewards.</p><div class="quest-list">${QUESTS.map(q => {
      const done = save.completedQuests.includes(q.id), ready = progressFor(q) >= q.target && !done;
      return `<article class="quest-card"><div><h3>${done ? "✅" : ready ? "🎁" : "📜"} ${q.title}</h3><p>${done ? "Reward claimed" : `${q.description} ${progressFor(q)}/${q.target} · ${q.xp} XP`}</p></div><button class="quest-action" data-claim="${q.id}" ${ready ? "" : "disabled"}>${done ? "Done" : ready ? "Claim" : "In progress"}</button></article>`;
    }).join("")}</div>`);
    modalContent.querySelectorAll("[data-claim]").forEach(button => button.onclick = () => {
      const quest = QUESTS.find(q => q.id === button.dataset.claim);
      if (!quest || save.completedQuests.includes(quest.id) || progressFor(quest) < quest.target) return;
      save.completedQuests.push(quest.id); persist(); closeModal(); awardXP(quest.xp); toast(`Quest complete: +${quest.xp} XP`);
    });
  }
  function showIslands() {
    openModal(`<h2>🗺️ Skyway Portal</h2><p class="subtitle">Choose an island. Unlock destinations with coins.</p><div class="island-list">${ISLANDS.map((island, i) => {
      const unlocked = i === 0 || save.coins >= island.unlock || save.islandsVisited.includes(i), active = i === currentIsland;
      return `<article class="island-card"><div><h3>${["🌿", "💎", "☁️"][i]} ${island.name}</h3><p>${active ? "You are here" : unlocked ? "Ready to visit" : `Unlock for ${island.unlock} coins`}</p></div><button class="island-choice" data-island="${i}" ${!unlocked || active ? "disabled" : ""}>${active ? "Here" : unlocked ? "Travel" : "Locked"}</button></article>`;
    }).join("")}</div>`);
    modalContent.querySelectorAll("[data-island]").forEach(button => button.onclick = () => {
      const index = Number(button.dataset.island), island = ISLANDS[index];
      if (!island || (!save.islandsVisited.includes(index) && save.coins < island.unlock)) return;
      if (!save.islandsVisited.includes(index)) { save.coins -= island.unlock; save.islandsVisited.push(index); }
      save.currentIsland = index; persist(); awardXP(20); travelTo(index);
    });
  }
  function showBuild() {
    const choices = [["cottage","Cloud Cottage",15,"+1 coin/sec","🏡"],["mill","Sunflower Mill",35,"+3 coins/sec","🌼"],["tower","Star Tower",70,"+7 coins/sec","🔮"]];
    const plots = [[-5,5],[5,-1],[2,8],[-1,-7],[9,5],[-9,-2]], used = save.buildings.filter(b => b.island === currentIsland).length;
    openModal(`<h2>🛠️ Build your island</h2><p class="subtitle">Buildings earn coins automatically and award building XP.</p><div class="build-info"><p>Free plots: ${Math.max(0, plots.length - used)} · Income: ${incomeRate()} coins/sec</p>${choices.map(([type,name,cost,rate,icon]) => `<button class="build-action" data-build="${type}" ${save.coins < cost || used >= plots.length ? "disabled" : ""}>${icon} ${name} · ${cost} coins · ${rate}</button>`).join("")}</div>`);
    modalContent.querySelectorAll("[data-build]").forEach(button => button.onclick = () => {
      const type = button.dataset.build, cost = { cottage: 15, mill: 35, tower: 70 }[type];
      const count = save.buildings.filter(b => b.island === currentIsland).length;
      if (!cost || save.coins < cost || count >= plots.length) return;
      const [x,z] = plots[count]; save.coins -= cost; save.buildings.push({ type, island: currentIsland, x, z });
      const mesh = makeBuilding(type); mesh.position.set(x, .5, z); islands[currentIsland].buildingRoot.add(mesh); buildingMeshes.push(mesh);
      persist(); updateHud(); closeModal(); awardXP(35); toast("Building complete! +35 XP");
    });
  }
  function travelTo(index) {
    if (teleporting || !ISLANDS[index]) return;
    teleporting = true; closeModal();
    const overlay = document.createElement("div"); overlay.className = "teleport-overlay";
    overlay.innerHTML = `<div class="teleport-orb">✦</div><b>TRAVELLING TO ${ISLANDS[index].name.toUpperCase()}</b><div class="teleport-bar"><i></i></div>`;
    document.body.append(overlay); player.visible = false;
    setTimeout(() => {
      islands[currentIsland].root.visible = false; currentIsland = index; save.currentIsland = index;
      islands[index].root.visible = true; player.position.set(0, .5, 6); player.visible = true;
      scene.background.set(ISLANDS[index].sky); scene.fog.color.set(ISLANDS[index].sky);
      persist(); updateHud(); toast(`Welcome to ${ISLANDS[index].name}!`);
      setTimeout(() => overlay.classList.add("fade"), 350);
      setTimeout(() => { overlay.remove(); teleporting = false; }, 1100);
    }, 850);
  }
  function talk() {
    const npc = islands[currentIsland].npcs.find(n => Math.hypot(n.position.x - player.position.x, n.position.z - player.position.z) < 3.2);
    if (!npc) { toast("Move closer to an islander to chat."); return; }
    const dialogue = {
      Mira: ["Welcome to our sky home! Those crystals are yours to collect.", "A cottage makes a lovely first build."],
      Pip: ["The glowing crystals are worth coins and XP.", "Try the Cloud Closet if you want a new look."],
      Zuri: ["Crystal Island sparkles brighter when visitors arrive!", "Keep exploring—quests reward lots of XP."],
      Bram: ["A mill brings steady coin income.", "Your island is looking wonderful!"],
      Luna: ["The clouds carry your dreams up here.", "Build something magical!"],
      Finn: ["Welcome to the kingdom in the clouds!", "A Star Tower is my favorite building."]
    };
    const lines = dialogue[npc.userData.name] || ["It's a beautiful day above the clouds!"];
    openModal(`<h2>💬 ${npc.userData.name}</h2><p class="subtitle" style="font-size:15px;color:#405570">${lines[Math.floor(Math.random() * lines.length)]}</p><button class="item-action primary" id="chat-ok">Lovely!</button>`);
    $("#chat-ok").onclick = closeModal;
  }

  $("#interact-button")?.addEventListener("click", talk);
  $("#build-button")?.addEventListener("click", showBuild);
  $("#jump-hud-button")?.addEventListener("click", () => { jumpRequested = true; });
  document.querySelectorAll("[data-panel]").forEach(button => button.addEventListener("click", () => {
    if (button.dataset.panel === "shop") showShop();
    else if (button.dataset.panel === "quests") showQuests();
    else if (button.dataset.panel === "islands") showIslands();
  }));

  const keys = new Set(), joystickVector = new THREE.Vector2(), velocity = new THREE.Vector2();
  let cameraYaw = 0, cameraPitch = .37, cameraDistance = 11, dragging = false, lastPointer = { x: 0, y: 0 };
  let jumpRequested = false, grounded = true, jumpVelocity = 0, walkPhase = 0;
  addEventListener("keydown", event => {
    const controls = ["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space","ShiftLeft","ShiftRight","KeyE"];
    if (!controls.includes(event.code)) return;
    event.preventDefault(); keys.add(event.code);
    if (event.code === "Space" && !event.repeat) jumpRequested = true;
    if (event.code === "KeyE" && !event.repeat) talk();
  });
  addEventListener("keyup", event => keys.delete(event.code));
  addEventListener("blur", () => keys.clear());

  const joystick = $("#joystick"), knob = $("#joystick-knob");
  if (joystick && knob) {
    function setJoystick(event) {
      const rect = joystick.getBoundingClientRect(), max = rect.width * .34;
      let dx = event.clientX - rect.left - rect.width / 2, dy = event.clientY - rect.top - rect.height / 2;
      const length = Math.hypot(dx, dy), scale = length > max ? max / length : 1;
      dx *= scale; dy *= scale; joystickVector.set(dx / max, dy / max);
      if (Math.abs(joystickVector.x) < .12) joystickVector.x = 0;
      if (Math.abs(joystickVector.y) < .12) joystickVector.y = 0;
      knob.style.transform = `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;
    }
    joystick.addEventListener("pointerdown", event => { event.preventDefault(); joystick.setPointerCapture(event.pointerId); setJoystick(event); });
    joystick.addEventListener("pointermove", event => { if (joystick.hasPointerCapture(event.pointerId)) setJoystick(event); });
    const reset = () => { joystickVector.set(0, 0); knob.style.transform = "translate(-50%,-50%)"; };
    joystick.addEventListener("pointerup", reset); joystick.addEventListener("pointercancel", reset);
  }
  $("#jump-button")?.addEventListener("pointerdown", event => { event.preventDefault(); jumpRequested = true; });
  $("#jump-button")?.addEventListener("contextmenu", event => event.preventDefault());

  canvas.addEventListener("pointerdown", event => { dragging = true; lastPointer = { x: event.clientX, y: event.clientY }; canvas.setPointerCapture(event.pointerId); });
  canvas.addEventListener("pointermove", event => {
    if (!dragging) return;
    cameraYaw -= (event.clientX - lastPointer.x) * .006;
    cameraPitch = THREE.MathUtils.clamp(cameraPitch + (event.clientY - lastPointer.y) * .004, .12, .82);
    lastPointer = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener("pointerup", () => { dragging = false; });
  canvas.addEventListener("pointercancel", () => { dragging = false; });
  canvas.addEventListener("wheel", event => { cameraDistance = THREE.MathUtils.clamp(cameraDistance + event.deltaY * .008, 6, 17); }, { passive: true });

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), .05); elapsed += dt;
    incomeTimer += dt; saveTimer += dt;
    if (incomeTimer >= 1) {
      const ticks = Math.floor(incomeTimer); incomeTimer -= ticks;
      const rate = incomeRate(); if (rate > 0) { save.coins += rate * ticks; updateHud(); }
    }
    if (saveTimer >= 5) { saveTimer = 0; persist(); }

    const forwardInput = (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) - joystickVector.y;
    const sideInput = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) + joystickVector.x;
    const inputLength = Math.hypot(forwardInput, sideInput), scale = inputLength > 1 ? 1 / inputLength : 1;
    const forward = forwardInput * scale, side = sideInput * scale;
    const running = keys.has("ShiftLeft") || keys.has("ShiftRight"), speed = running ? 7.4 : 4.7;
    const targetX = (-Math.sin(cameraYaw) * forward + Math.cos(cameraYaw) * side) * speed;
    const targetZ = (-Math.cos(cameraYaw) * forward - Math.sin(cameraYaw) * side) * speed;
    const blend = 1 - Math.exp(-(grounded ? 15 : 5) * dt);
    velocity.x += (targetX - velocity.x) * blend; velocity.y += (targetZ - velocity.y) * blend;
    player.position.x += velocity.x * dt; player.position.z += velocity.y * dt;
    const movementSpeed = Math.hypot(velocity.x, velocity.y);
    if (movementSpeed > .15) player.rotation.y = Math.atan2(velocity.x, velocity.y);
    if (jumpRequested && grounded) { jumpVelocity = 8; grounded = false; }
    jumpRequested = false;
    if (!grounded) {
      jumpVelocity -= 21 * dt; player.position.y += jumpVelocity * dt;
      if (player.position.y <= .5) { player.position.y = .5; jumpVelocity = 0; grounded = true; }
    }
    const radius = Math.hypot(player.position.x, player.position.z);
    if (radius > 16) { player.position.x *= 16 / radius; player.position.z *= 16 / radius; }
    if (grounded && movementSpeed > .2) {
      walkPhase += dt * movementSpeed * 2; const swing = running ? .78 : .58;
      legs[0].rotation.x = Math.sin(walkPhase) * swing; legs[1].rotation.x = -Math.sin(walkPhase) * swing;
      arms[0].rotation.x = -Math.sin(walkPhase) * swing * .7; arms[1].rotation.x = Math.sin(walkPhase) * swing * .7;
      torso.position.y = 1.04 + Math.abs(Math.sin(walkPhase * 2)) * .045;
    } else {
      for (const limb of [...legs, ...arms]) limb.rotation.x += (0 - limb.rotation.x) * (1 - Math.exp(-9 * dt));
      torso.position.y += (1.04 - torso.position.y) * (1 - Math.exp(-9 * dt));
    }
    if (!grounded) { legs[0].rotation.x = .25; legs[1].rotation.x = -.25; arms.forEach(arm => { arm.rotation.x = -.3; }); }
    if (cosmetics.pet) {
      cosmetics.pet.position.set(player.position.x - 1.05, player.position.y + Math.sin(elapsed * 3) * .12, player.position.z + .4);
      cosmetics.pet.rotation.y = Math.sin(elapsed * 1.5) * .25;
    }
    if (cosmetics.wings) cosmetics.wings.rotation.z = Math.sin(elapsed * 5) * .07;
    if (cosmetics.trail) cosmetics.trail.rotation.z += dt * .8;

    for (const crystal of islands[currentIsland].crystals) {
      if (!crystal.active) continue;
      crystal.gem.position.y = crystal.baseY + Math.sin(elapsed * 2.5 + crystal.phase) * .18;
      crystal.gem.rotation.y += dt; crystal.halo.position.y = crystal.gem.position.y; crystal.halo.rotation.z += dt * .6;
      if (Math.hypot(player.position.x - crystal.gem.position.x, player.position.z - crystal.gem.position.z) < 1.15 && Math.abs(player.position.y - .5) < 2) {
        crystal.active = false; crystal.gem.visible = false; crystal.halo.visible = false;
        save.collected++; save.collectedCrystalKeys.push(crystal.key); save.coins++;
        persist(); updateHud(); awardXP(12); toast("+1 coin · +12 XP");
      }
    }
    for (const npc of npcs) {
      const d = npc.userData; if (d.islandIndex !== currentIsland) continue;
      const destination = d.route[d.routeIndex], dx = destination[0] - npc.position.x, dz = destination[1] - npc.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < .25) d.routeIndex = (d.routeIndex + 1) % d.route.length;
      else {
        const step = Math.min(distance, d.speed * dt); npc.position.x += dx / distance * step; npc.position.z += dz / distance * step;
        npc.rotation.y = Math.atan2(dx, dz); npc.position.y = .5 + Math.abs(Math.sin(elapsed * 5 + d.phase)) * .035;
      }
    }
    clouds.forEach((cloud, i) => { cloud.position.x += dt * (.18 + i * .025); if (cloud.position.x > 55) cloud.position.x = -55; });
    buildingMeshes.forEach(building => {
      if (building.userData.blades) building.userData.blades.rotation.z += dt * 1.1;
      if (building.userData.orb) building.userData.orb.position.y = 3.55 + Math.sin(elapsed * 2) * .12;
    });
    const target = new THREE.Vector3(player.position.x, player.position.y + 1.05, player.position.z);
    const horizontal = Math.cos(cameraPitch) * cameraDistance;
    const desired = new THREE.Vector3(target.x + Math.sin(cameraYaw) * horizontal, target.y + Math.sin(cameraPitch) * cameraDistance, target.z + Math.cos(cameraYaw) * horizontal);
    camera.position.lerp(desired, 1 - Math.exp(-dt * 7)); camera.lookAt(target);
    renderer.render(scene, camera);
  }
  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.7));
  });
  updateHud();
  animate();
  startLoadingScreen();

  function startLoadingScreen() {
    const screen = $("#loading-screen"), fill = $("#load-fill"), percent = $("#load-percent");
    if (!screen) return;
    let progress = 0;
    const timer = setInterval(() => {
      progress = Math.min(100, progress + Math.random() * 13 + 4);
      if (fill) fill.style.width = `${progress}%`;
      if (percent) percent.textContent = `${Math.floor(progress)}%`;
      if (progress >= 100) {
        clearInterval(timer);
        setTimeout(() => screen.classList.add("done"), 250);
        setTimeout(() => screen.remove(), 1200);
      }
    }, 120);
  }
}
