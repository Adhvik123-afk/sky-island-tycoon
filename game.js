import * as THREE from "three";

const $ = selector => document.querySelector(selector);
const SAVE_KEY = "sky-island-tycoon-save-v1";

const islandData = [
  {
    id: "starter",
    name: "Starter Island",
    unlock: 0,
    color: "#77ce60",
    sky: "#91dcff",
    npcs: ["Mira", "Pip"]
  },
  {
    id: "crystal",
    name: "Crystal Island",
    unlock: 30,
    color: "#66cbb2",
    sky: "#8cdfff",
    npcs: ["Zuri", "Bram"]
  },
  {
    id: "cloud",
    name: "Cloud Kingdom",
    unlock: 80,
    color: "#9bdcfa",
    sky: "#a7c7ff",
    npcs: ["Luna", "Finn"]
  }
];

const catalog = [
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

const quests = [
  { id: "collect5", title: "Crystal Collector", desc: "Collect 5 sky crystals.", target: 5, kind: "collected", xp: 80 },
  { id: "build1", title: "Little Builder", desc: "Build your first island building.", target: 1, kind: "buildingCount", xp: 100 },
  { id: "visit3", title: "Sky Explorer", desc: "Visit all three islands.", target: 3, kind: "islandsVisitedCount", xp: 120 }
];

function freshSave() {
  return {
    coins: 15,
    level: 1,
    xp: 0,
    owned: [],
    equipped: {},
    currentIsland: 0,
    islandsVisited: [0],
    collected: 0,
    collectedCrystalKeys: [],
    buildings: [],
    completedQuests: []
  };
}

function loadSave() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!data || typeof data !== "object") return freshSave();

    const result = { ...freshSave(), ...data };
    result.currentIsland = Math.max(0, Math.min(islandData.length - 1, Number(result.currentIsland) || 0));
    result.coins = Math.max(0, Number(result.coins) || 0);
    result.level = Math.max(1, Number(result.level) || 1);
    result.xp = Math.max(0, Number(result.xp) || 0);
    result.owned = Array.isArray(result.owned) ? result.owned : [];
    result.equipped = result.equipped && typeof result.equipped === "object" ? result.equipped : {};
    result.islandsVisited = Array.isArray(result.islandsVisited) ? result.islandsVisited : [0];
    result.collectedCrystalKeys = Array.isArray(result.collectedCrystalKeys) ? result.collectedCrystalKeys : [];
    result.buildings = Array.isArray(result.buildings) ? result.buildings : [];
    result.completedQuests = Array.isArray(result.completedQuests) ? result.completedQuests : [];
    result.collected = Math.max(0, Number(result.collected) || 0);
    return result;
  } catch {
    return freshSave();
  }
}

let save = loadSave();
save.owned = [...new Set(["sunhat", ...save.owned])];
save.islandsVisited = [...new Set([0, ...save.islandsVisited])];

function persist() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    notify("Could not save progress in this browser.");
  }
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(islandData[save.currentIsland].sky);
scene.fog = new THREE.Fog(islandData[save.currentIsland].sky, 55, 125);

const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, 0.1, 180);
const renderer = new THREE.WebGLRenderer({
  canvas: $("#world"),
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

scene.add(new THREE.HemisphereLight("#e7f8ff", "#66865c", 2));

const sun = new THREE.DirectionalLight("#fff2d6", 3);
sun.position.set(-18, 30, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -28;
sun.shadow.camera.right = 28;
sun.shadow.camera.top = 28;
sun.shadow.camera.bottom = -28;
scene.add(sun);

const material = (color, roughness = 0.85) =>
  new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });

const mats = {
  grass: islandData.map(data => material(data.color)),
  rock: material("#8c684f"),
  darkRock: material("#6f5448"),
  trunk: material("#8b583a"),
  leaves: ["#50b65e", "#79cf62", "#3ea875"].map(color => material(color)),
  skin: material("#ffd1a1"),
  pants: material("#4b6db5"),
  shoe: material("#fff0d6"),
  white: material("#fff"),
  crystal: new THREE.MeshStandardMaterial({
    color: "#65f4ff",
    emissive: "#168dbb",
    emissiveIntensity: 1.1,
    roughness: 0.25
  }),
  water: new THREE.MeshStandardMaterial({
    color: "#75eaff",
    transparent: true,
    opacity: 0.72,
    emissive: "#238eb6",
    side: THREE.DoubleSide
  })
};

const islands = [];
const crystalMeshes = [];
const npcActors = [];
const cloudActors = [];
const buildingMeshes = [];

let currentIsland = save.currentIsland;
let elapsed = 0;
let coinsSinceSave = 0;
let notifyTimer;
let category = "Hats";
let teleporting = false;

function makeTree() {
  const group = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.3, 1.35, 7),
    mats.trunk
  );
  trunk.position.y = 0.68;
  trunk.castShadow = true;
  group.add(trunk);

  const crown = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.9, 1),
    mats.leaves[Math.floor(Math.random() * mats.leaves.length)]
  );
  crown.position.y = 1.75;
  crown.scale.y = 1.15;
  crown.castShadow = true;
  group.add(crown);

  const crown2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), mats.leaves[1]);
  crown2.position.set(0.4, 2.1, 0);
  crown2.castShadow = true;
  group.add(crown2);

  return group;
}

function makeCloud(x, y, z, scale) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.scale.setScalar(scale);

  const cloudMaterial = new THREE.MeshStandardMaterial({ color: "#fff", roughness: 1 });

  for (let i = 0; i < 5; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(i === 2 ? 2 : 1.55, 10, 8),
      cloudMaterial
    );
    puff.position.set((i - 2) * 1.35, (i % 2) * 0.35, Math.sin(i) * 0.2);
    puff.scale.y = 0.7;
    group.add(puff);
  }

  scene.add(group);
  cloudActors.push(group);
}

[
  [-36, 9, -35, 1.25],
  [39, 4, -42, 0.9],
  [42, 8, 35, 1.1],
  [-45, 3, 28, 0.8],
  [5, 18, -55, 1.5]
].forEach(([x, y, z, scale]) => makeCloud(x, y, z, scale));

function makeLabel(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;

  const context = canvas.getContext("2d");
  context.fillStyle = "rgba(255,255,255,.92)";
  drawRoundRect(context, 20, 20, 472, 88, 36);
  context.fill();
  context.strokeStyle = "#fff";
  context.lineWidth = 8;
  context.stroke();

  context.fillStyle = "#344968";
  context.font = "bold 46px system-ui";
  context.textAlign = "center";
  context.fillText(text, 256, 78);

  const texture = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false
  }));

  sprite.scale.set(2.5, 0.63, 1);
  sprite.position.y = 3.25;
  return sprite;
}

function drawRoundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function makeNpc(name, variant, islandIndex) {
  const group = new THREE.Group();
  group.userData = {
    name,
    variant,
    islandIndex,
    path: variant === 0
      ? [[-5, -4], [2, -6], [5, 1], [-4, 3]]
      : [[6, -5], [8, 2], [1, 7], [-5, 2]],
    pathIndex: 0,
    speed: 0.8 + variant * 0.12,
    phase: Math.random() * 5
  };

  const outfitColors = ["#8b76e8", "#54b9a2", "#ed8d65", "#679be9"];
  const hatColors = ["#ffd052", "#7ac9f4", "#ef92bb", "#77ce7b"];
  const hairColors = ["#604334", "#39364f", "#d16b4b", "#e2b64e"];
  const colorIndex = (variant + islandIndex) % outfitColors.length;

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.37, 0.54, 4, 8),
    material(outfitColors[colorIndex])
  );
  body.position.y = 1.02;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), mats.skin);
  head.position.y = 1.92;
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.48),
    material(hairColors[colorIndex])
  );
  hair.position.y = 2.08;
  group.add(hair);

  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.55, 7), material(hatColors[colorIndex]));
  hat.position.y = 2.5;
  group.add(hat);

  for (const x of [-0.13, 0.13]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), material("#34415c"));
    eye.position.set(x, 1.94, 0.36);
    group.add(eye);
  }

  group.add(makeLabel(name));
  return group;
}

function makeIsland(data, index) {
  const root = new THREE.Group();
  root.visible = index === save.currentIsland;
  scene.add(root);

  const grass = new THREE.Mesh(
    new THREE.CylinderGeometry(17, 16, 1.1, 12),
    mats.grass[index]
  );
  grass.position.y = -0.1;
  grass.receiveShadow = true;
  root.add(grass);

  const cliff = new THREE.Mesh(
    new THREE.CylinderGeometry(16, 11, 6, 12),
    mats.rock
  );
  cliff.position.y = -3.6;
  cliff.castShadow = true;
  root.add(cliff);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(11, 7, 10), mats.darkRock);
  tip.position.y = -9.5;
  tip.castShadow = true;
  root.add(tip);

  for (let i = 0; i < 13; i++) {
    const angle = i / 13 * Math.PI * 2;
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.8 + Math.random(), 0),
      i % 2 ? mats.rock : mats.darkRock
    );
    stone.position.set(
      Math.cos(angle) * (10 + Math.random() * 4),
      -6 - Math.random() * 2,
      Math.sin(angle) * (10 + Math.random() * 4)
    );
    stone.scale.y = 1.5;
    stone.castShadow = true;
    root.add(stone);
  }

  for (const [x, z] of [[-8, -15], [12, -9], [-15, 6]]) {
    const waterfall = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 9), mats.water);
    waterfall.position.set(x, -5.7, z);
    waterfall.rotation.y = Math.atan2(x, z);
    root.add(waterfall);
  }

  const treeSpots = [
    [-12, -8], [11, -10], [-13, 5], [14, 5],
    [-8, 12], [8, 13], [-2, -14], [4, 14]
  ];

  treeSpots.forEach(([x, z], i) => {
    const tree = makeTree();
    tree.position.set(x, 0.45, z);
    tree.scale.setScalar(0.78 + (i % 3) * 0.13);
    root.add(tree);
  });

  for (let i = 0; i < 30; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 3 + Math.random() * 12;
    const flower = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 7, 6),
      material(["#ff88b2", "#ffe875", "#c696ff", "#fff"][i % 4])
    );
    flower.position.set(Math.cos(angle) * radius, 0.47, Math.sin(angle) * radius);
    root.add(flower);
  }

  const crystals = [];
  const crystalSpots = [
    [-5, -1], [4, -5], [7, 3], [-8, 2], [1, 11],
    [11, 9], [-2, -11], [14, -2], [-12, -3], [3, 1]
  ];

  crystalSpots.forEach(([x, z], i) => {
    const key = `${index}:${i}`;
    const alreadyCollected = save.collectedCrystalKeys.includes(key);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.43), mats.crystal);
    gem.position.set(x, 1.1, z);
    gem.castShadow = true;
    gem.visible = !alreadyCollected;
    root.add(gem);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.025, 5, 16),
      new THREE.MeshBasicMaterial({ color: "#c1fbff" })
    );
    halo.position.copy(gem.position);
    halo.rotation.x = Math.PI / 2;
    halo.visible = !alreadyCollected;
    root.add(halo);

    const record = {
      key,
      gem,
      halo,
      baseY: 1.1,
      phase: Math.random() * 6,
      active: !alreadyCollected,
      island: index
    };

    crystals.push(record);
    crystalMeshes.push(record);
  });

  const npcs = data.npcs.map((name, n) => {
    const npc = makeNpc(name, n, index);
    npc.position.set(n === 0 ? -5 : 6, 0.5, n === 0 ? -4 : -5);
    root.add(npc);
    npcActors.push(npc);
    return npc;
  });

  const buildingRoot = new THREE.Group();
  root.add(buildingRoot);

  islands.push({ root, crystals, npcs, buildingRoot, data });
}

islandData.forEach(makeIsland);

const player = new THREE.Group();
scene.add(player);
player.position.set(0, 0.5, 6);

const outfitMaterial = material("#ff8b67");
const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.43, 0.58, 4, 8), outfitMaterial);
body.position.y = 1.04;
body.castShadow = true;
player.add(body);

const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), mats.skin);
head.position.y = 2.02;
head.castShadow = true;
player.add(head);

const hair = new THREE.Mesh(
  new THREE.SphereGeometry(0.47, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.48),
  material("#604334")
);
hair.position.y = 2.19;
player.add(hair);

for (const x of [-0.15, 0.15]) {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), material("#34415c"));
  eye.position.set(x, 2.03, 0.41);
  player.add(eye);
}

const legs = [];
const arms = [];
const shoes = [];

for (const x of [-0.21, 0.21]) {
  const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.39, 3, 7), mats.pants);
  leg.position.set(x, 0.42, 0);
  leg.castShadow = true;
  player.add(leg);
  legs.push(leg);

  const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 7), mats.shoe);
  shoe.scale.set(1.15, 0.65, 1.4);
  shoe.position.set(x, 0.16, 0.1);
  player.add(shoe);
  shoes.push(shoe);
}

for (const x of [-0](#)*
