const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const scoreEl = document.querySelector("#score");
const hpTextEl = document.querySelector("#hpText");
const hpBarEl = document.querySelector("#hpBar");
const levelEl = document.querySelector("#level");
const xpBarEl = document.querySelector("#xpBar");
const overlay = document.querySelector("#overlay");
const startButton = document.querySelector("#start");
const restartButton = document.querySelector("#restart");
const planeCards = Array.from(document.querySelectorAll(".plane-card"));
const modeCards = Array.from(document.querySelectorAll(".mode-card"));
const stageSelect = document.querySelector(".stage-select");
let stageCards = Array.from(document.querySelectorAll(".stage-card"));
const upgradePanel = document.querySelector("#upgradePanel");
const upgradeChoicesEl = document.querySelector("#upgradeChoices");
const missionPanel = document.querySelector("#missionPanel");
const missionTitleEl = document.querySelector("#missionTitle");
const missionTextEl = document.querySelector("#missionText");
const missionButton = document.querySelector("#missionButton");

const W = canvas.width;
const H = canvas.height;
const keys = new Set();
const ENEMY_MOVE_SPEED_SCALE = 0.72;
const ELITE_WEIGHT_SCALE = 0.42;
const ELITE_LIMIT_EARLY = 1;
const ELITE_LIMIT_LATE = 2;

const planeConfigs = {
  assault: { name: "突击型战机", role: "火力均衡，适合新手", skillName: "火力超载", skillText: "短时间提升射速", lives: 25, speed: 270, w: 34, h: 42, drawW: 82, drawH: 116, shotInterval: 0.15, bulletColor: "#47f0ff", strip: "assets/planes/assault-strip.png", mainWeapon: "cannon", subWeapon: "none", armor: "standard", core: "cooldown", skill: "rapidBoost" },
  laser: { name: "激光型战机", role: "直线贯穿伤害高，攻击范围窄", skillName: "贯穿光束", skillText: "发射持续激光贯穿全屏", lives: 20, speed: 260, w: 30, h: 42, drawW: 74, drawH: 118, shotInterval: 0.24, bulletColor: "#47f0ff", strip: "assets/planes/laser-strip.png", mainWeapon: "laser", subWeapon: "none", armor: "standard", core: "crit", skill: "laserBeam" },
  missile: { name: "导弹型战机", role: "自动追踪敌人，清杂能力强", skillName: "导弹雨", skillText: "召唤导弹雨轰炸全屏", lives: 20, speed: 238, w: 38, h: 44, drawW: 92, drawH: 122, shotInterval: 0.28, bulletColor: "#ffd35a", strip: "assets/planes/missile-strip.png", mainWeapon: "missile", subWeapon: "homing", armor: "standard", core: "energy", skill: "missileRain" },
  guardian: { name: "护卫型战机", role: "生存能力强，拥有护盾和僚机", skillName: "无界护盾", skillText: "生成短暂无敌护盾", lives: 30, speed: 215, w: 46, h: 48, drawW: 100, drawH: 118, shotInterval: 0.24, bulletColor: "#9dff6a", strip: "assets/planes/guardian-strip.png", mainWeapon: "cannon", subWeapon: "drones", armor: "shield", core: "leech", skill: "invincibleShield", startShield: 1 },
};

const planeImages = Object.fromEntries(
  Object.entries(planeConfigs).map(([id, config]) => {
    const image = new Image();
    image.src = config.strip;
    return [id, image];
  }),
);

const basePlaneLoadouts = Object.fromEntries(
  Object.entries(planeConfigs).map(([id, config]) => [
    id,
    {
      mainWeapon: config.mainWeapon,
      subWeapon: config.subWeapon,
      armor: config.armor,
      core: config.core,
    },
  ]),
);

const stars = Array.from({ length: 48 }, () => ({
  x: Math.random() * W,
  y: Math.random() * H,
  size: Math.random() < 0.82 ? 2 : 3,
  speed: 30 + Math.random() * 58,
  alpha: 0.32 + Math.random() * 0.36,
  color: Math.random() < 0.76 ? "#4f6fa7" : "#f8f3cf",
}));

const enemyConfigs = {
  scout: {
    score: 10,
    hp: 1,
    w: 32,
    h: 30,
    speed: 86,
    drift: 70,
    move: "sine",
    fireDelay: 0.85,
    fireRate: 1.55,
    color: "#ff5b65",
    trim: "#f8f3cf",
    bullet: "#ff8a4a",
    strip: "assets/enemies/scout-strip.png",
    drawW: 58,
    drawH: 62,
  },
  striker: {
    score: 20,
    hp: 2,
    w: 38,
    h: 34,
    speed: 72,
    drift: 48,
    move: "dive",
    fireDelay: 0.65,
    fireRate: 1.85,
    color: "#c64368",
    trim: "#ffd35a",
    bullet: "#ff5b65",
    strip: "assets/enemies/striker-strip.png",
    drawW: 72,
    drawH: 80,
  },
  gunship: {
    score: 35,
    hp: 4,
    w: 52,
    h: 42,
    speed: 52,
    drift: 34,
    move: "hover",
    fireDelay: 1.0,
    fireRate: 2.2,
    color: "#7f5b38",
    trim: "#ff8a4a",
    bullet: "#ffd35a",
    strip: "assets/enemies/gunship-strip.png",
    drawW: 94,
    drawH: 110,
  },
  swarmFighter: {
    score: 8,
    hp: 1,
    w: 28,
    h: 26,
    speed: 112,
    drift: 42,
    move: "swarm",
    fireDelay: 1.4,
    fireRate: 2.4,
    color: "#ffd35a",
    trim: "#ff8a4a",
    bullet: "#ffd35a",
    strip: "assets/enemies/swarm-fighter-strip.png",
    drawW: 54,
    drawH: 68,
  },
  rushDrone: {
    score: 18,
    hp: 2,
    w: 34,
    h: 40,
    speed: 58,
    drift: 28,
    move: "rush",
    fireDelay: 3,
    fireRate: 3,
    color: "#ff8a4a",
    trim: "#ffd35a",
    bullet: "#ff5b65",
    strip: "assets/enemies/rush-drone-strip.png",
    drawW: 60,
    drawH: 86,
  },
  fanGunboat: {
    score: 32,
    hp: 5,
    w: 58,
    h: 46,
    speed: 44,
    drift: 46,
    move: "hover",
    fireDelay: 0.9,
    fireRate: 1.8,
    color: "#c64368",
    trim: "#ff8a4a",
    bullet: "#ff5b65",
    strip: "assets/enemies/fan-gunboat-strip.png",
    drawW: 108,
    drawH: 122,
  },
  laserSniper: {
    score: 42,
    hp: 4,
    w: 34,
    h: 58,
    speed: 42,
    drift: 38,
    move: "hover",
    fireDelay: 1.2,
    fireRate: 2.8,
    color: "#ff5b65",
    trim: "#f8f3cf",
    bullet: "#ff5b65",
    strip: "assets/enemies/laser-sniper-strip.png",
    drawW: 78,
    drawH: 126,
  },
  repairDrone: {
    score: 24,
    hp: 3,
    w: 42,
    h: 34,
    speed: 48,
    drift: 58,
    move: "support",
    fireDelay: 2.3,
    fireRate: 2.8,
    color: "#9dff6a",
    trim: "#47f0ff",
    bullet: "#9dff6a",
    strip: "assets/enemies/repair-drone-strip.png",
    drawW: 88,
    drawH: 76,
    rank: "support",
  },
  splitterDrone: {
    score: 30,
    hp: 4,
    w: 46,
    h: 38,
    speed: 58,
    drift: 54,
    move: "hover",
    fireDelay: 1.05,
    fireRate: 2.0,
    color: "#9ca8bd",
    trim: "#47f0ff",
    bullet: "#47f0ff",
    strip: "assets/enemies/splitter-drone-strip.png",
    drawW: 88,
    drawH: 76,
    splitOnDeath: true,
  },
  missileGunboat: {
    score: 44,
    hp: 5,
    w: 58,
    h: 48,
    speed: 50,
    drift: 44,
    move: "hover",
    fireDelay: 1.0,
    fireRate: 2.15,
    color: "#9b7250",
    trim: "#ffd35a",
    bullet: "#ffd35a",
    strip: "assets/enemies/missile-gunboat-strip.png",
    drawW: 104,
    drawH: 130,
  },
  mineLayer: {
    score: 36,
    hp: 4,
    w: 48,
    h: 40,
    speed: 54,
    drift: 62,
    move: "support",
    fireDelay: 0.9,
    fireRate: 2.2,
    color: "#ffd35a",
    trim: "#ff8a4a",
    bullet: "#ff8a4a",
    strip: "assets/enemies/mine-layer-strip.png",
    drawW: 96,
    drawH: 108,
  },
  ringEmitter: {
    score: 40,
    hp: 5,
    w: 54,
    h: 54,
    speed: 44,
    drift: 58,
    move: "orbit",
    fireDelay: 0.8,
    fireRate: 2.0,
    color: "#b44cff",
    trim: "#47f0ff",
    bullet: "#d46bff",
    strip: "assets/enemies/ring-emitter-strip.png",
    drawW: 100,
    drawH: 94,
  },
  barrierTransport: {
    score: 54,
    hp: 8,
    w: 76,
    h: 54,
    speed: 38,
    drift: 34,
    move: "support",
    fireDelay: 1.4,
    fireRate: 2.55,
    color: "#a97952",
    trim: "#47f0ff",
    bullet: "#47f0ff",
    strip: "assets/enemies/barrier-transport-strip.png",
    drawW: 132,
    drawH: 136,
    rank: "support",
  },
  shieldGenerator: {
    score: 48,
    hp: 7,
    w: 58,
    h: 52,
    speed: 42,
    drift: 46,
    move: "support",
    fireDelay: 1.3,
    fireRate: 2.35,
    color: "#47f0ff",
    trim: "#f8f3cf",
    bullet: "#47f0ff",
    strip: "assets/enemies/shield-generator-strip.png",
    drawW: 110,
    drawH: 92,
    rank: "support",
  },
  commandAircraft: {
    score: 58,
    hp: 7,
    w: 64,
    h: 52,
    speed: 40,
    drift: 48,
    move: "support",
    fireDelay: 1.15,
    fireRate: 2.25,
    color: "#9ca8bd",
    trim: "#ff5b65",
    bullet: "#ff5b65",
    strip: "assets/enemies/command-aircraft-strip.png",
    drawW: 120,
    drawH: 108,
    rank: "support",
  },
  reflectorArmor: {
    score: 64,
    hp: 28,
    w: 70,
    h: 58,
    speed: 44,
    drift: 36,
    move: "hover",
    fireDelay: 1,
    fireRate: 2.15,
    color: "#9ca8bd",
    trim: "#47f0ff",
    bullet: "#ffd35a",
    strip: "assets/enemies/reflector-armor-strip.png",
    drawW: 126,
    drawH: 118,
    rank: "elite",
  },
  spiralCannon: {
    score: 46,
    hp: 6,
    w: 60,
    h: 56,
    speed: 42,
    drift: 56,
    move: "orbit",
    fireDelay: 0.85,
    fireRate: 1.75,
    color: "#4d276f",
    trim: "#d46bff",
    bullet: "#d46bff",
    strip: "assets/enemies/spiral-cannon-strip.png",
    drawW: 112,
    drawH: 104,
  },
  sideSweeper: {
    score: 38,
    hp: 4,
    w: 58,
    h: 34,
    speed: 42,
    drift: 0,
    move: "sweep",
    fireDelay: 0.7,
    fireRate: 1.55,
    color: "#31466f",
    trim: "#47f0ff",
    bullet: "#47f0ff",
    strip: "assets/enemies/side-sweeper-strip.png",
    drawW: 110,
    drawH: 70,
  },
  droneCarrier: {
    score: 68,
    hp: 10,
    w: 82,
    h: 64,
    speed: 34,
    drift: 42,
    move: "support",
    fireDelay: 1.1,
    fireRate: 2.6,
    color: "#4a3a2e",
    trim: "#ff8a4a",
    bullet: "#ff8a4a",
    strip: "assets/enemies/drone-carrier-strip.png",
    drawW: 150,
    drawH: 138,
    rank: "support",
  },
  stealthFighter: {
    score: 52,
    hp: 5,
    w: 58,
    h: 46,
    speed: 60,
    drift: 70,
    move: "wraith",
    fireDelay: 1,
    fireRate: 2,
    color: "#304264",
    trim: "#47f0ff",
    bullet: "#47f0ff",
    strip: "assets/enemies/stealth-fighter-strip.png",
    drawW: 108,
    drawH: 104,
  },
  bulletAbsorber: {
    score: 58,
    hp: 7,
    w: 60,
    h: 54,
    speed: 42,
    drift: 50,
    move: "orbit",
    fireDelay: 1.1,
    fireRate: 2.1,
    color: "#33184a",
    trim: "#d46bff",
    bullet: "#d46bff",
    strip: "assets/enemies/bullet-absorber-strip.png",
    drawW: 112,
    drawH: 98,
    rank: "support",
  },
  hologramProjector: {
    score: 64,
    hp: 7,
    w: 66,
    h: 52,
    speed: 48,
    drift: 62,
    move: "hover",
    fireDelay: 0.9,
    fireRate: 2,
    color: "#4d276f",
    trim: "#d46bff",
    bullet: "#d46bff",
    strip: "assets/enemies/hologram-projector-strip.png",
    drawW: 124,
    drawH: 120,
  },
  eliteWraith: {
    score: 55,
    hp: 34,
    w: 58,
    h: 46,
    speed: 78,
    drift: 120,
    move: "wraith",
    fireDelay: 0.55,
    fireRate: 1.18,
    color: "#b44cff",
    trim: "#f8f3cf",
    bullet: "#d46bff",
    strip: "assets/enemies/elite-wraith-strip.png",
    drawW: 108,
    drawH: 126,
    rank: "elite",
  },
  eliteOrbiter: {
    score: 70,
    hp: 44,
    w: 68,
    h: 52,
    speed: 48,
    drift: 78,
    move: "orbit",
    fireDelay: 0.9,
    fireRate: 1.75,
    color: "#47f0ff",
    trim: "#9dff6a",
    bullet: "#47f0ff",
    strip: "assets/enemies/elite-orbiter-strip.png",
    drawW: 116,
    drawH: 132,
    rank: "elite",
  },
  bossDreadnought: {
    score: 320,
    hp: 2600,
    w: 270,
    h: 210,
    speed: 34,
    drift: 44,
    move: "boss",
    fireDelay: 1.0,
    fireRate: 1.05,
    color: "#ff5b65",
    trim: "#ffd35a",
    bullet: "#ffd35a",
    strip: "assets/enemies/boss-dreadnought-strip.png",
    drawW: 420,
    drawH: 314,
    rank: "boss",
    minFightTime: 42,
  },
  bossOrbitalGuardian: {
    score: 420,
    hp: 2400,
    w: 292,
    h: 214,
    speed: 28,
    drift: 52,
    move: "boss",
    fireDelay: 1,
    fireRate: 1.08,
    color: "#47f0ff",
    trim: "#f8f3cf",
    bullet: "#47f0ff",
    strip: "assets/enemies/boss-orbital-guardian-strip.png",
    drawW: 430,
    drawH: 312,
    rank: "boss",
    minFightTime: 40,
  },
  bossMiningDrill: {
    score: 560,
    hp: 3800,
    w: 300,
    h: 240,
    speed: 30,
    drift: 50,
    move: "boss",
    fireDelay: 0.9,
    fireRate: 1.24,
    color: "#b86b2e",
    trim: "#ffd35a",
    bullet: "#ff8a4a",
    strip: "assets/enemies/boss-mining-drill-strip.png",
    drawW: 438,
    drawH: 360,
    rank: "boss",
    minFightTime: 48,
  },
  bossDefenseAi: {
    score: 680,
    hp: 5600,
    w: 296,
    h: 236,
    speed: 28,
    drift: 58,
    move: "boss",
    fireDelay: 0.85,
    fireRate: 1.22,
    color: "#7d5cff",
    trim: "#47f0ff",
    bullet: "#d46bff",
    strip: "assets/enemies/boss-defense-ai-strip.png",
    drawW: 446,
    drawH: 348,
    rank: "boss",
    minFightTime: 56,
  },
  alienBug: {
    score: 18,
    hp: 2,
    w: 34,
    h: 34,
    speed: 104,
    drift: 78,
    move: "alienBug",
    fireDelay: 1.35,
    fireRate: 2.25,
    color: "#7d3b96",
    trim: "#ff5b65",
    bullet: "#d46bff",
    strip: "assets/enemies/alien-bug-strip.png",
    drawW: 72,
    drawH: 98,
  },
  boneGunboat: {
    score: 48,
    hp: 6,
    w: 62,
    h: 50,
    speed: 48,
    drift: 62,
    move: "hover",
    fireDelay: 0.85,
    fireRate: 1.85,
    color: "#6d3b86",
    trim: "#f1d8a8",
    bullet: "#ff5b65",
    strip: "assets/enemies/bone-gunboat-strip.png",
    drawW: 118,
    drawH: 116,
  },
  hiveIncubator: {
    score: 62,
    hp: 9,
    w: 78,
    h: 58,
    speed: 34,
    drift: 38,
    move: "support",
    fireDelay: 1.2,
    fireRate: 2.75,
    color: "#7d3b96",
    trim: "#ff8a4a",
    bullet: "#d46bff",
    strip: "assets/enemies/hive-incubator-strip.png",
    drawW: 142,
    drawH: 124,
    rank: "support",
  },
  blackHoleDrone: {
    score: 52,
    hp: 6,
    w: 58,
    h: 54,
    speed: 42,
    drift: 48,
    move: "orbit",
    fireDelay: 1.4,
    fireRate: 2.45,
    color: "#3a204d",
    trim: "#d46bff",
    bullet: "#d46bff",
    strip: "assets/enemies/black-hole-drone-strip.png",
    drawW: 108,
    drawH: 100,
    rank: "support",
  },
  eliteAlienGuard: {
    score: 92,
    hp: 52,
    w: 84,
    h: 70,
    speed: 54,
    drift: 86,
    move: "wraith",
    fireDelay: 0.65,
    fireRate: 1.45,
    color: "#f1d8a8",
    trim: "#d46bff",
    bullet: "#ff5b65",
    strip: "assets/enemies/elite-alien-guard-strip.png",
    drawW: 150,
    drawH: 142,
    rank: "elite",
  },
  bossAlienWarlord: {
    score: 820,
    hp: 7800,
    w: 330,
    h: 258,
    speed: 26,
    drift: 60,
    move: "boss",
    fireDelay: 0.82,
    fireRate: 1.18,
    color: "#f1d8a8",
    trim: "#ff5b65",
    bullet: "#d46bff",
    strip: "assets/enemies/boss-alien-warlord-strip.png",
    drawW: 482,
    drawH: 402,
    rank: "boss",
    minFightTime: 64,
  },
  bulletConverter: {
    score: 70,
    hp: 8,
    w: 70,
    h: 62,
    speed: 42,
    drift: 54,
    move: "orbit",
    fireDelay: 0.95,
    fireRate: 1.9,
    color: "#1a1c2a",
    trim: "#ffd35a",
    bullet: "#d46bff",
    strip: "assets/enemies/bullet-converter-strip.png",
    drawW: 126,
    drawH: 120,
  },
  starcoreGuard: {
    score: 84,
    hp: 40,
    w: 72,
    h: 64,
    speed: 40,
    drift: 62,
    move: "orbit",
    fireDelay: 1.05,
    fireRate: 2.05,
    color: "#ffd35a",
    trim: "#f8f3cf",
    bullet: "#ffd35a",
    strip: "assets/enemies/starcore-guard-strip.png",
    drawW: 126,
    drawH: 112,
    rank: "elite",
  },
  throneGatekeeper: {
    score: 130,
    hp: 68,
    w: 92,
    h: 84,
    speed: 36,
    drift: 44,
    move: "support",
    fireDelay: 0.9,
    fireRate: 1.35,
    color: "#161826",
    trim: "#ffd35a",
    bullet: "#ff5b65",
    strip: "assets/enemies/throne-gatekeeper-strip.png",
    drawW: 168,
    drawH: 176,
    rank: "elite",
  },
  eliteHeavyBattleship: {
    score: 112,
    hp: 58,
    w: 92,
    h: 78,
    speed: 38,
    drift: 42,
    move: "hover",
    fireDelay: 0.78,
    fireRate: 1.3,
    color: "#111520",
    trim: "#ffd35a",
    bullet: "#ff5b65",
    strip: "assets/enemies/elite-heavy-battleship-strip.png",
    drawW: 168,
    drawH: 152,
    rank: "elite",
  },
  eliteTwinFighters: {
    score: 100,
    hp: 50,
    w: 92,
    h: 54,
    speed: 64,
    drift: 92,
    move: "wraith",
    fireDelay: 0.65,
    fireRate: 1.35,
    color: "#12395a",
    trim: "#ffd35a",
    bullet: "#ff8a4a",
    strip: "assets/enemies/elite-twin-fighters-strip.png",
    drawW: 156,
    drawH: 104,
    rank: "elite",
  },
  eliteFortressTurret: {
    score: 118,
    hp: 72,
    w: 104,
    h: 78,
    speed: 26,
    drift: 22,
    move: "support",
    fireDelay: 0.65,
    fireRate: 1.2,
    color: "#2d2524",
    trim: "#ff5b65",
    bullet: "#ff5b65",
    strip: "assets/enemies/elite-fortress-turret-strip.png",
    drawW: 170,
    drawH: 128,
    rank: "elite",
  },
  eliteReaper: {
    score: 108,
    hp: 48,
    w: 76,
    h: 58,
    speed: 84,
    drift: 128,
    move: "wraith",
    fireDelay: 0.55,
    fireRate: 1.25,
    color: "#261823",
    trim: "#ff5b65",
    bullet: "#ff5b65",
    strip: "assets/enemies/elite-reaper-strip.png",
    drawW: 142,
    drawH: 116,
    rank: "elite",
  },
  bossStarSovereign: {
    score: 1200,
    hp: 10800,
    w: 354,
    h: 286,
    speed: 24,
    drift: 64,
    move: "boss",
    fireDelay: 0.72,
    fireRate: 1.08,
    color: "#111520",
    trim: "#ffd35a",
    bullet: "#ffd35a",
    strip: "assets/enemies/boss-star-sovereign-strip.png",
    drawW: 518,
    drawH: 432,
    rank: "boss",
    minFightTime: 72,
  },
};

const enemyImages = Object.fromEntries(
  Object.entries(enemyConfigs).map(([id, config]) => {
    const image = new Image();
    image.src = config.strip;
    return [id, image];
  }),
);

const backgroundLayers = [
  { src: "assets/backgrounds/deep-space-far.png", speed: 18, alpha: 1, blend: "source-over" },
  { src: "assets/backgrounds/deep-space-mid.png", speed: 34, alpha: 0.5, blend: "screen" },
  { src: "assets/backgrounds/deep-space-near.png", speed: 64, alpha: 0.82, blend: "source-over" },
].map((layer) => {
  const image = new Image();
  image.src = layer.src;
  return { ...layer, image };
});

const pickupConfigs = {
  repair: { color: "#9dff6a", trim: "#f8f3cf", label: "+", heal: 0.18 },
  shield: { color: "#47f0ff", trim: "#f8f3cf", label: "S" },
  overdrive: { color: "#ffd35a", trim: "#ff8a4a", label: "P" },
  bomb: { color: "#ff5b65", trim: "#f8f3cf", label: "B" },
};

const campaignLevels = [
  { name: "第一关", subtitle: "外环巡逻", targetKills: 18, weights: { scout: 0.82, striker: 0.18, gunship: 0 }, spawnBase: 1.24, spawnMin: 0.58, speedBonus: 0 },
  { name: "第二关", subtitle: "星云伏击", targetKills: 28, weights: { scout: 0.52, striker: 0.28, gunship: 0.08, eliteWraith: 0.08, eliteOrbiter: 0.04 }, spawnBase: 1.06, spawnMin: 0.5, speedBonus: 10 },
  { name: "第三关", subtitle: "炮舰防线", targetKills: 30, weights: { scout: 0.4, striker: 0.28, gunship: 0.14, eliteWraith: 0.1, eliteOrbiter: 0.08 }, bossId: "bossDreadnought", spawnBase: 0.92, spawnMin: 0.44, speedBonus: 18 },
];

const storyCampaignLevels = [
  { name: "1-1 轨道巡逻线", subtitle: "基础移动与清扫", targetKills: 120, weights: { scout: 0.42, swarmFighter: 0.42, fanGunboat: 0.16 }, spawnBase: 1.42, spawnMin: 0.82, speedBonus: 0, minDuration: 190 },
  { name: "1-2 破碎防线", subtitle: "冲锋预警", targetKills: 126, weights: { swarmFighter: 0.48, rushDrone: 0.34, fanGunboat: 0.18 }, spawnBase: 1.38, spawnMin: 0.8, speedBonus: 5, minDuration: 195 },
  { name: "1-3 轨道炮阵", subtitle: "激光预警、辅助敌人", targetKills: 132, weights: { fanGunboat: 0.36, laserSniper: 0.28, repairDrone: 0.16, swarmFighter: 0.2 }, spawnBase: 1.34, spawnMin: 0.78, speedBonus: 9, minDuration: 200 },
  { name: "1-4 轨道守卫者", subtitle: "基础 Boss 综合考验", targetKills: 92, weights: { scout: 0.44, swarmFighter: 0.4, fanGunboat: 0.16 }, bossId: "bossOrbitalGuardian", spawnBase: 1.34, spawnMin: 0.78, speedBonus: 10, bossAtTime: 126, minDuration: 195 },
  { name: "2-1 漂浮岩区", subtitle: "陨石障碍与分裂无人机", targetKills: 130, weights: { splitterDrone: 0.34, missileGunboat: 0.18, swarmFighter: 0.28, scout: 0.2 }, spawnBase: 1.34, spawnMin: 0.78, speedBonus: 8, minDuration: 200 },
  { name: "2-2 采矿航道", subtitle: "地雷与横扫突击", targetKills: 134, weights: { mineLayer: 0.26, missileGunboat: 0.24, sideSweeper: 0.18, splitterDrone: 0.17, fanGunboat: 0.15 }, spawnBase: 1.32, spawnMin: 0.76, speedBonus: 9, minDuration: 205 },
  { name: "2-3 碎星矿场", subtitle: "螺旋弹幕与护盾运输", targetKills: 138, weights: { ringEmitter: 0.22, mineLayer: 0.18, barrierTransport: 0.16, missileGunboat: 0.18, sideSweeper: 0.12, spiralCannon: 0.14 }, spawnBase: 1.3, spawnMin: 0.74, speedBonus: 10, minDuration: 210 },
  { name: "2-4 碎星采矿机", subtitle: "工业钻头 Boss", targetKills: 100, weights: { mineLayer: 0.24, missileGunboat: 0.24, ringEmitter: 0.22, barrierTransport: 0.14, splitterDrone: 0.16 }, bossId: "bossMiningDrill", spawnBase: 1.3, spawnMin: 0.76, speedBonus: 10, bossAtTime: 132, minDuration: 205 },
  { name: "3-1 失控舱段", subtitle: "护盾发生器与激光门", targetKills: 138, weights: { shieldGenerator: 0.22, laserSniper: 0.24, fanGunboat: 0.22, swarmFighter: 0.32 }, spawnBase: 1.28, spawnMin: 0.72, speedBonus: 12, minDuration: 210 },
  { name: "3-2 防御协议", subtitle: "螺旋弹幕与隐形突袭", targetKills: 142, weights: { ringEmitter: 0.18, reflectorArmor: 0.18, laserSniper: 0.2, spiralCannon: 0.18, shieldGenerator: 0.14, stealthFighter: 0.12 }, spawnBase: 1.26, spawnMin: 0.7, speedBonus: 14, minDuration: 215 },
  { name: "3-3 核心机房", subtitle: "分身投影与数据光束", targetKills: 146, weights: { commandAircraft: 0.18, shieldGenerator: 0.14, reflectorArmor: 0.16, hologramProjector: 0.18, laserSniper: 0.2, stealthFighter: 0.14 }, spawnBase: 1.24, spawnMin: 0.68, speedBonus: 16, minDuration: 220 },
  { name: "3-4 中枢防御AI", subtitle: "机制型 Boss", targetKills: 106, weights: { commandAircraft: 0.2, shieldGenerator: 0.18, reflectorArmor: 0.2, ringEmitter: 0.22, laserSniper: 0.2 }, bossId: "bossDefenseAi", spawnBase: 1.24, spawnMin: 0.7, speedBonus: 16, bossAtTime: 140, minDuration: 215 },
  { name: "4-1 裂隙前线", subtitle: "异星飞虫与不规则弹幕", targetKills: 146, weights: { alienBug: 0.42, boneGunboat: 0.24, rushDrone: 0.16, blackHoleDrone: 0.08, swarmFighter: 0.1 }, spawnBase: 1.24, spawnMin: 0.68, speedBonus: 12, minDuration: 220 },
  { name: "4-2 生物机械巢", subtitle: "召唤母机、强化、黑洞", targetKills: 150, weights: { hiveIncubator: 0.18, droneCarrier: 0.18, blackHoleDrone: 0.18, alienBug: 0.28, repairDrone: 0.1, hologramProjector: 0.08 }, spawnBase: 1.22, spawnMin: 0.66, speedBonus: 14, minDuration: 225 },
  { name: "4-3 战争领主前哨", subtitle: "裂隙触手与收割精英", targetKills: 154, weights: { boneGunboat: 0.22, blackHoleDrone: 0.18, eliteAlienGuard: 0.14, eliteReaper: 0.12, alienBug: 0.2, missileGunboat: 0.14 }, spawnBase: 1.2, spawnMin: 0.64, speedBonus: 16, minDuration: 230 },
  { name: "4-4 异星战争领主", subtitle: "异星统帅压迫 Boss", targetKills: 112, weights: { eliteAlienGuard: 0.2, boneGunboat: 0.24, blackHoleDrone: 0.18, alienBug: 0.26, hiveIncubator: 0.12 }, bossId: "bossAlienWarlord", spawnBase: 1.2, spawnMin: 0.66, speedBonus: 16, bossAtTime: 146, minDuration: 225 },
  { name: "5-1 母舰外壳", subtitle: "舰炮支援与横扫战机", targetKills: 154, weights: { eliteHeavyBattleship: 0.22, shieldGenerator: 0.14, missileGunboat: 0.18, barrierTransport: 0.14, sideSweeper: 0.14, fanGunboat: 0.18 }, spawnBase: 1.18, spawnMin: 0.64, speedBonus: 14, minDuration: 230 },
  { name: "5-2 星核通道", subtitle: "吸弹、星环、弹幕转换", targetKills: 158, weights: { bulletConverter: 0.22, bulletAbsorber: 0.16, blackHoleDrone: 0.16, starcoreGuard: 0.2, ringEmitter: 0.14, eliteOrbiter: 0.12 }, spawnBase: 1.16, spawnMin: 0.62, speedBonus: 16, minDuration: 235 },
  { name: "5-3 王座前厅", subtitle: "双子、堡垒与分身投影", targetKills: 162, weights: { throneGatekeeper: 0.14, eliteTwinFighters: 0.14, eliteFortressTurret: 0.12, hologramProjector: 0.12, eliteHeavyBattleship: 0.14, bulletConverter: 0.16, starcoreGuard: 0.18 }, spawnBase: 1.14, spawnMin: 0.6, speedBonus: 18, minDuration: 240 },
  { name: "5-4 星穹主宰", subtitle: "精英舰队与双形态最终战", targetKills: 120, weights: { starcoreGuard: 0.18, bulletConverter: 0.16, eliteHeavyBattleship: 0.16, eliteTwinFighters: 0.12, eliteFortressTurret: 0.1, eliteReaper: 0.1, throneGatekeeper: 0.1, blackHoleDrone: 0.08 }, bossId: "bossStarSovereign", spawnBase: 1.14, spawnMin: 0.62, speedBonus: 18, bossAtTime: 154, minDuration: 240 },
];

const storyStageLabels = [
  ["1-1 轨道巡逻线", "基础移动与清扫"],
  ["1-2 破碎防线", "冲锋预警"],
  ["1-3 轨道炮阵", "激光预警、辅助敌人"],
  ["1-4 轨道守卫者", "基础 Boss 综合考验"],
  ["2-1 漂浮岩区", "陨石障碍与分裂无人机"],
  ["2-2 采矿航道", "地雷与横扫突击"],
  ["2-3 碎星矿场", "螺旋弹幕与护盾运输"],
  ["2-4 碎星采矿机", "工业钻头 Boss"],
  ["3-1 失控舱段", "护盾发生器与激光门"],
  ["3-2 防御协议", "螺旋弹幕与隐形突袭"],
  ["3-3 核心机房", "分身投影与数据光束"],
  ["3-4 中枢防御AI", "机制型 Boss"],
  ["4-1 裂隙前线", "异星飞虫与不规则弹幕"],
  ["4-2 生物机械巢", "召唤母机、强化、黑洞"],
  ["4-3 战争领主前哨", "裂隙触手与收割精英"],
  ["4-4 异星战争领主", "异星统帅压迫 Boss"],
  ["5-1 母舰外壳", "舰炮支援与横扫战机"],
  ["5-2 星核通道", "吸弹、星环、弹幕转换"],
  ["5-3 王座前厅", "双子、堡垒与分身投影"],
  ["5-4 星穹主宰", "精英舰队与双形态最终战"],
];

const upgradePool = [
  { id: "attackSpeed", category: "属性", title: "急速核心", text: "攻速提升 12%", apply: () => { state.stats.fireRate *= 1.12; } },
  { id: "damage", category: "属性", title: "强能弹头", text: "子弹伤害 +1", apply: () => { state.stats.damage += 1; } },
  { id: "maxHp", category: "属性", title: "装甲外壳", text: "最大血量 +10 并回复 10", apply: () => { state.maxHp += 10; state.hp = Math.min(state.maxHp, state.hp + 10); } },
  { id: "defense", category: "属性", title: "偏导护盾", text: "防御 +1", apply: () => { state.stats.defense += 1; } },
  { id: "speedBoost", category: "属性", title: "矢量引擎", text: "移动速度 +8%", apply: () => { state.player.speed *= 1.08; } },
  { id: "critRate", category: "属性", title: "瞄准矩阵", text: "暴击率 +6%", apply: () => { state.stats.critChance += 0.06; } },
  { id: "critDamage", category: "属性", title: "弱点解析", text: "暴击伤害 +25%", apply: () => { state.stats.critDamage += 0.25; } },
  { id: "energyRate", category: "属性", title: "能量回路", text: "主动技能充能 +15%", apply: () => { state.stats.energyRate *= 1.15; } },
  { id: "cooldownRate", category: "属性", title: "冷却阵列", text: "主动技能冷却更快", apply: () => { state.stats.cooldownRate *= 1.14; } },
  { id: "size", category: "属性", title: "紧凑机身", text: "受击体型缩小 10%", apply: () => { state.stats.sizeScale = Math.max(0.72, state.stats.sizeScale * 0.9); state.player.w = Math.max(18, Math.round(state.player.baseW * state.stats.sizeScale)); state.player.h = Math.max(22, Math.round(state.player.baseH * state.stats.sizeScale)); } },
  { id: "multishot", category: "属性", title: "侧翼炮管", text: "额外弹幕 +1 组", apply: () => { state.stats.extraShots += 1; } },
  { id: "heal", category: "属性", title: "战场维修", text: "回复 40% 最大血量", apply: () => { state.hp = Math.min(state.maxHp, state.hp + Math.ceil(state.maxHp * 0.4)); } },
];

const systemUpgradePool = [
  { id: "mainCannon", category: "主武器", title: "机炮", text: "射速快，伤害稳定", apply: () => { selectedPlane().mainWeapon = "cannon"; state.stats.fireRate *= 1.08; } },
  { id: "mainLaser", category: "主武器", title: "激光炮", text: "直线贯穿，范围较窄", apply: () => { selectedPlane().mainWeapon = "laser"; state.stats.damage += 1; } },
  { id: "mainSpread", category: "主武器", title: "散弹炮", text: "范围大，近距离强", apply: () => { selectedPlane().mainWeapon = "spread"; state.stats.extraShots += 1; } },
  { id: "mainRailgun", category: "主武器", title: "电磁炮", text: "蓄力高伤害，强穿透", apply: () => { selectedPlane().mainWeapon = "railgun"; state.stats.damage += 2; } },
  { id: "mainPlasma", category: "主武器", title: "等离子炮", text: "命中后爆炸溅射", apply: () => { selectedPlane().mainWeapon = "plasma"; state.stats.blastRadius = Math.max(state.stats.blastRadius, 54); } },
  { id: "subMissile", category: "副武器", title: "追踪导弹", text: "追加自动追踪弹", apply: () => { state.stats.homingCount += 1; } },
  { id: "subDrone", category: "副武器", title: "浮游炮", text: "僚机追加直线火力", apply: () => { state.stats.droneCount += 1; } },
  { id: "subOrbit", category: "副武器", title: "旋转能量球", text: "环绕弹协助清杂", apply: () => { state.stats.orbitCount += 1; } },
  { id: "subChain", category: "副武器", title: "闪电链", text: "命中后跳跃伤害附近敌人", apply: () => { state.stats.chain += 1; } },
  { id: "armorHp", category: "装甲", title: "生命装甲", text: "最大血量提升并恢复", apply: () => { state.maxHp += 12; state.hp = Math.min(state.maxHp, state.hp + 16); } },
  { id: "armorDefense", category: "装甲", title: "减伤装甲", text: "受到伤害减免", apply: () => { state.stats.defense += 2; } },
  { id: "armorRegen", category: "装甲", title: "关卡维修", text: "每关自动恢复生命", apply: () => { state.stats.levelRegen += 10; state.hp = Math.min(state.maxHp, state.hp + 10); } },
  { id: "armorLowHpShield", category: "装甲", title: "残血护盾", text: "低血量时触发护盾", apply: () => { state.stats.lowHpShieldReady = true; state.shield = Math.max(state.shield, 1); } },
  { id: "armorCollision", category: "装甲", title: "防撞装甲", text: "碰撞伤害降低", apply: () => { state.stats.collisionResist += 3; } },
  { id: "coreCrit", category: "核心", title: "暴击核心", text: "攻击概率造成高伤害", apply: () => { state.stats.critChance += 0.08; } },
  { id: "coreLeech", category: "核心", title: "吸血核心", text: "命中时少量恢复生命", apply: () => { state.stats.leech += 0.018; } },
  { id: "coreCooldown", category: "核心", title: "冷却核心", text: "主动技能冷却更快", apply: () => { state.stats.cooldownRate *= 1.16; } },
  { id: "coreEnergy", category: "核心", title: "能量回复核心", text: "主动技能充能速度提升", apply: () => { state.stats.energyRate *= 1.18; } },
  { id: "coreSplit", category: "核心", title: "分裂攻击核心", text: "命中后分裂小弹", apply: () => { state.stats.split += 1; } },
];

const attributeUpgrades = upgradePool;
const mainWeaponUpgrades = systemUpgradePool.filter((upgrade) => upgrade.id.startsWith("main"));
const subWeaponUpgrades = systemUpgradePool.filter((upgrade) => upgrade.id.startsWith("sub"));
const defenseCoreUpgrades = systemUpgradePool.filter((upgrade) => upgrade.id.startsWith("armor") || upgrade.id.startsWith("core"));
const allUpgradeOptions = [...attributeUpgrades, ...systemUpgradePool];

const upgradeLabels = {
  attackSpeed: ["属性", "急速核心", "攻速提升 12%"],
  damage: ["属性", "强能弹头", "子弹伤害 +1"],
  maxHp: ["属性", "装甲外壳", "最大血量 +10 并回复 10"],
  defense: ["属性", "偏导护盾", "防御 +1"],
  speedBoost: ["属性", "矢量引擎", "移动速度 +8%"],
  critRate: ["属性", "瞄准矩阵", "暴击率 +6%"],
  critDamage: ["属性", "弱点解析", "暴击伤害 +25%"],
  energyRate: ["属性", "能量回路", "主动技能充能 +15%"],
  cooldownRate: ["属性", "冷却阵列", "主动技能冷却更快"],
  size: ["属性", "紧凑机身", "受击体型缩小 10%"],
  multishot: ["属性", "侧翼炮管", "额外弹幕 +1 组"],
  heal: ["属性", "战场维修", "回复 40% 最大血量"],
  mainCannon: ["主武器", "机炮", "射速快，伤害稳定"],
  mainLaser: ["主武器", "激光炮", "直线贯穿，范围较窄"],
  mainSpread: ["主武器", "散弹炮", "范围大，近距离强"],
  mainRailgun: ["主武器", "电磁炮", "蓄力高伤害，强穿透"],
  mainPlasma: ["主武器", "等离子炮", "命中后爆炸溅射"],
  subMissile: ["副武器", "追踪导弹", "追加自动追踪弹"],
  subDrone: ["副武器", "浮游炮", "僚机追加直线火力"],
  subOrbit: ["副武器", "旋转能量球", "环绕弹协助清杂"],
  subChain: ["副武器", "闪电链", "命中后跳跃伤害附近敌人"],
  armorHp: ["装甲", "生命装甲", "最大血量提升并恢复"],
  armorDefense: ["装甲", "减伤装甲", "受到伤害减免"],
  armorRegen: ["装甲", "关卡维修", "每关自动恢复生命"],
  armorLowHpShield: ["装甲", "残血护盾", "低血量时触发护盾"],
  armorCollision: ["装甲", "防撞装甲", "碰撞伤害降低"],
  coreCrit: ["核心", "暴击核心", "攻击概率造成高伤害"],
  coreLeech: ["核心", "吸血核心", "命中时少量恢复生命"],
  coreCooldown: ["核心", "冷却核心", "主动技能冷却更快"],
  coreEnergy: ["核心", "能量回复核心", "主动技能充能速度提升"],
  coreSplit: ["核心", "分裂攻击核心", "命中后分裂小弹"],
};

const mainWeaponIds = {
  mainCannon: "cannon",
  mainLaser: "laser",
  mainSpread: "spread",
  mainRailgun: "railgun",
  mainPlasma: "plasma",
};

const state = {
  running: false,
  gameOver: false,
  choosingUpgrade: false,
  selectedMode: "endless",
  selectedCampaignLevel: 0,
  campaignLevel: 0,
  levelTime: 0,
  levelKills: 0,
  levelTarget: 0,
  bossSpawned: false,
  bossDefeated: false,
  campaignComplete: false,
  selectedPlaneId: "assault",
  score: 0,
  level: 1,
  xp: 0,
  xpToNext: 40,
  hp: planeConfigs.assault.lives * 10,
  maxHp: planeConfigs.assault.lives * 10,
  stats: {
    damage: 1,
    fireRate: 1,
    defense: 0,
    extraShots: 0,
    sizeScale: 1,
    critChance: 0,
    critDamage: 1.8,
    leech: 0,
    cooldownRate: 1,
    energyRate: 1,
    split: 0,
    homingCount: 0,
    droneCount: 0,
    orbitCount: 0,
    chain: 0,
    blastRadius: 0,
    collisionResist: 0,
    levelRegen: 0,
    lowHpShieldReady: true,
  },
  weaponLevels: { main: 1, sub: 0, armor: 0, core: 0, attr: 0 },
  shield: 0,
  overdrive: 0,
  skillCooldown: 0,
  skillTimer: 0,
  skillPulse: 0,
  activeLaser: 0,
  missileRain: 0,
  invincible: 0,
  combo: 0,
  comboTimer: 0,
  comboBest: 0,
  shake: 0,
  time: 0,
  lastShot: 0,
  enemyTimer: 0,
  hazardTimer: 0,
  flash: 0,
  damageNotice: "",
  damageNoticeTimer: 0,
  player: { x: W / 2, y: H - 92, w: 34, h: 42, baseW: 34, baseH: 42, speed: 255, invuln: 0 },
  bullets: [],
  enemyBullets: [],
  enemies: [],
  hazards: [],
  pickups: [],
  particles: [],
};

let lastFrame = 0;

function selectedPlane() {
  return planeConfigs[state.selectedPlaneId];
}

function currentCampaignLevel() {
  return storyCampaignLevels[state.campaignLevel];
}

function levelTimeReached(level = currentCampaignLevel()) {
  return !level.minDuration || state.levelTime >= level.minDuration;
}

function bossTimeReached(level = currentCampaignLevel()) {
  return !level.bossAtTime || state.levelTime >= level.bossAtTime;
}

function enemyMoveSpeed(value) {
  return value * ENEMY_MOVE_SPEED_SCALE;
}

function isEliteEnemy(id) {
  return enemyConfigs[id]?.rank === "elite";
}

function activeEliteCount() {
  return state.enemies.filter((enemy) => !enemy.dead && isEliteEnemy(enemy.id)).length;
}

function currentEliteLimit() {
  return state.campaignLevel >= 14 ? ELITE_LIMIT_LATE : ELITE_LIMIT_EARLY;
}

function setSelectedMode(mode) {
  if (!["endless", "campaign"].includes(mode)) return;
  state.selectedMode = mode;
  stageSelect.classList.toggle("hidden", mode !== "campaign");

  for (const card of modeCards) {
    const selected = card.dataset.mode === mode;
    card.classList.toggle("is-selected", selected);
    card.setAttribute("aria-pressed", String(selected));
  }

  updateHud();
}

function renderStageCards() {
  stageSelect.innerHTML = "";
  storyCampaignLevels.forEach((level, index) => {
    const button = document.createElement("button");
    button.className = `stage-card${index === state.selectedCampaignLevel ? " is-selected" : ""}`;
    button.type = "button";
    button.dataset.stage = String(index);
    button.setAttribute("aria-pressed", String(index === state.selectedCampaignLevel));
    const [stageName, stageSubtitle] = storyStageLabels[index] || [level.name, level.subtitle];
    const [chapter, ...titleParts] = stageName.split(" ");
    button.innerHTML = `<strong>${chapter}</strong><small>${titleParts.join(" ") || stageSubtitle}</small>`;
    button.addEventListener("click", () => setSelectedStage(index));
    stageSelect.append(button);
  });
  stageCards = Array.from(document.querySelectorAll(".stage-card"));
}

function setSelectedStage(index) {
  if (!storyCampaignLevels[index]) return;
  state.selectedCampaignLevel = index;

  for (const card of stageCards) {
    const selected = Number(card.dataset.stage) === index;
    card.classList.toggle("is-selected", selected);
    card.setAttribute("aria-pressed", String(selected));
  }

  if (!state.running) {
    state.campaignLevel = index;
    state.levelTarget = storyCampaignLevels[index].targetKills;
    updateHud();
  }
}

function setSelectedPlane(id) {
  if (!planeConfigs[id]) return;
  state.selectedPlaneId = id;

  for (const card of planeCards) {
    const selected = card.dataset.plane === id;
    card.classList.toggle("is-selected", selected);
    card.setAttribute("aria-pressed", String(selected));
  }

  if (!state.running) {
    const hp = selectedPlane().lives * 10;
    state.hp = hp;
    state.maxHp = hp;
    updateHud();
  }
}

function resetGame() {
  const plane = selectedPlane();
  Object.assign(plane, basePlaneLoadouts[state.selectedPlaneId]);
  state.running = true;
  state.gameOver = false;
  state.choosingUpgrade = false;
  state.campaignLevel = state.selectedMode === "campaign" ? state.selectedCampaignLevel : 0;
  state.levelTime = 0;
  state.levelKills = 0;
  state.levelTarget = state.selectedMode === "campaign" ? currentCampaignLevel().targetKills : 0;
  state.bossSpawned = false;
  state.bossDefeated = false;
  state.campaignComplete = false;
  state.score = 0;
  state.level = 1;
  state.xp = 0;
  state.xpToNext = 40;
  state.maxHp = plane.lives * 10;
  state.hp = state.maxHp;
  state.stats = {
    damage: 1,
    fireRate: 1,
    defense: 0,
    extraShots: 0,
    sizeScale: 1,
    critChance: plane.core === "crit" ? 0.12 : 0,
    critDamage: 1.8,
    leech: plane.core === "leech" ? 0.02 : 0,
    cooldownRate: plane.core === "cooldown" ? 1.18 : 1,
    energyRate: plane.core === "energy" ? 1.18 : 1,
    split: 0,
    homingCount: plane.subWeapon === "homing" ? 1 : 0,
    droneCount: plane.subWeapon === "drones" ? 1 : 0,
    orbitCount: 0,
    chain: 0,
    blastRadius: 0,
    collisionResist: plane.armor === "heavy" ? 4 : plane.armor === "shield" ? 1 : 0,
    levelRegen: 0,
    lowHpShieldReady: true,
  };
  state.weaponLevels = { main: 1, sub: 0, armor: 0, core: 0, attr: 0 };
  state.shield = plane.startShield || 0;
  state.overdrive = 0;
  state.skillCooldown = 0;
  state.skillTimer = 0;
  state.skillPulse = 0;
  state.activeLaser = 0;
  state.missileRain = 0;
  state.invincible = 0;
  state.combo = 0;
  state.comboTimer = 0;
  state.comboBest = 0;
  state.shake = 0;
  state.time = 0;
  state.lastShot = 0;
  state.enemyTimer = 0;
  state.hazardTimer = 0;
  state.flash = 0;
  state.damageNotice = "";
  state.damageNoticeTimer = 0;
  state.player.x = W / 2;
  state.player.y = H - 92;
  state.player.baseW = plane.w;
  state.player.baseH = plane.h;
  state.player.w = Math.round(plane.w * state.stats.sizeScale);
  state.player.h = Math.round(plane.h * state.stats.sizeScale);
  state.player.speed = plane.speed;
  state.player.invuln = 1.1;
  state.bullets.length = 0;
  state.enemyBullets.length = 0;
  state.enemies.length = 0;
  state.hazards.length = 0;
  state.pickups.length = 0;
  state.particles.length = 0;
  overlay.classList.add("hidden");
  upgradePanel.classList.add("hidden");
  missionPanel.classList.add("hidden");
  updateHud();
}

function updateHud() {
  scoreEl.textContent = String(state.score).padStart(6, "0");
  hpTextEl.textContent = `${Math.max(0, Math.ceil(state.hp))}/${state.maxHp}`;
  hpBarEl.style.transform = `scaleX(${Math.max(0, Math.min(1, state.hp / state.maxHp))})`;
  if (state.selectedMode === "campaign") {
    const chapterLabel = (storyStageLabels[state.campaignLevel]?.[0] || currentCampaignLevel().name).split(" ")[0];
    levelEl.textContent = chapterLabel;
  } else {
    levelEl.textContent = String(state.level);
  }
  xpBarEl.style.transform = `scaleX(${Math.max(0, Math.min(1, state.xp / state.xpToNext))})`;
}

function endGame() {
  state.running = false;
  state.gameOver = true;
  state.choosingUpgrade = false;
  state.campaignComplete = false;
  upgradePanel.classList.add("hidden");
  missionPanel.classList.add("hidden");
  overlay.classList.remove("hidden");
  overlay.querySelector("h1").textContent = "游戏结束";
  overlay.querySelector("p").textContent = "选择战机或按 R 重开";
  startButton.textContent = "重新开始";
}

function dealPlayerDamage(amount, color = "#ff5b65", source = "受伤") {
  if (state.invincible > 0) {
    state.flash = 0.05;
    explode(state.player.x, state.player.y, "#47f0ff");
    return;
  }

  if (state.shield > 0) {
    state.shield -= 1;
    state.flash = 0.08;
    state.shake = Math.max(state.shake, 0.12);
    explode(state.player.x, state.player.y, "#47f0ff");
    updateHud();
    return;
  }

  const damage = Math.max(1, amount - state.stats.defense - state.stats.collisionResist);
  state.damageNotice = source;
  state.damageNoticeTimer = 1.15;
  state.hp -= damage;
  state.flash = 0.16;
  state.shake = Math.max(state.shake, 0.22);
  state.combo = 0;
  state.comboTimer = 0;
  state.player.invuln = 1.15;
  explode(state.player.x, state.player.y, color);
  if (state.hp > 0 && state.hp / state.maxHp <= 0.28 && state.stats.lowHpShieldReady) {
    state.stats.lowHpShieldReady = false;
    state.shield = Math.max(state.shield, 2);
    state.invincible = Math.max(state.invincible, 1.8);
    explode(state.player.x, state.player.y, "#47f0ff");
  }
  updateHud();
  if (state.hp <= 0) endGame();
}

function addBullet(x, y, vx, vy, w, h, color, options = {}) {
  const crit = Math.random() < state.stats.critChance;
  state.bullets.push({
    x,
    y,
    vx,
    vy,
    w,
    h,
    color,
    kind: options.kind || "normal",
    damage: (options.damage || state.stats.damage) * (crit ? state.stats.critDamage : 1),
    pierce: options.pierce || 0,
    blastRadius: options.blastRadius || state.stats.blastRadius || 0,
    turn: options.turn || 0,
    targetId: options.targetId || null,
    crit,
    age: 0,
  });
}

function addEnemyBullet(x, y, vx, vy, w, h, color, options = {}) {
  state.enemyBullets.push({
    x,
    y,
    baseX: x,
    vx,
    vy,
    w,
    h,
    color,
    kind: options.kind || "straight",
    amp: options.amp || 0,
    freq: options.freq || 0,
    phase: options.phase || 0,
    age: 0,
    damage: options.damage || 8,
    warningTime: options.warningTime || 0,
    life: options.life || 0,
    turn: options.turn || 0,
    maxAge: options.maxAge || 0,
  });
}

function nearestEnemy(x, y, maxDistance = Infinity) {
  let best = null;
  let bestDistance = maxDistance;
  for (const enemy of state.enemies) {
    if (enemy.dead) continue;
    const distance = Math.hypot(enemy.x - x, enemy.y - y);
    if (distance < bestDistance) {
      best = enemy;
      bestDistance = distance;
    }
  }
  return best;
}

function fireSubWeapons() {
  const p = state.player;
  const subLevel = state.weaponLevels.sub || 0;
  const subDamage = 0.18 * subLevel;

  if (state.stats.homingCount > 0) {
    const count = Math.min(8, state.stats.homingCount + Math.floor(subLevel / 3));
    for (let i = 0; i < count; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const offset = side * (26 + row * 12);
      addBullet(p.x + offset, p.y - 8 + row * 6, side * (58 + row * 14), -285 - subLevel * 8, 9, 20, "#ffd35a", {
        kind: "subMissile",
        damage: Math.max(1, state.stats.damage * 0.82 + subDamage),
        turn: 470 + subLevel * 22,
        pierce: subLevel >= 6 ? 1 : 0,
      });
    }
  }

  if (state.stats.droneCount > 0) {
    const count = Math.min(6, state.stats.droneCount + Math.floor(subLevel / 4));
    for (let i = 0; i < count; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const offset = side * (42 + row * 15);
      const wave = Math.sin(state.time * 5 + i) * 8;
      addBullet(p.x + offset, p.y - 32 + row * 12 + wave, side * (18 + row * 8), -565 - subLevel * 10, 5, 22, "#9dff6a", {
        kind: "dronePulse",
        damage: Math.max(1, state.stats.damage * 0.66 + subDamage),
        pierce: subLevel >= 4 ? 1 : 0,
      });
    }
  }
  syncOrbitBlades();
}

function syncOrbitBlades() {
  const subLevel = state.weaponLevels.sub || 0;
  const targetCount = Math.min(7, state.stats.orbitCount + Math.floor(subLevel / 3));
  const active = state.bullets.filter((bullet) => bullet.kind === "orbitBlade" && bullet.orbiting && !bullet.dead);

  if (targetCount <= 0) {
    for (const bullet of active) bullet.dead = true;
    return;
  }

  while (active.length < targetCount) {
    const index = active.length;
    const angle = (Math.PI * 2 * index) / targetCount;
    const bullet = {
      x: state.player.x,
      y: state.player.y,
      vx: 0,
      vy: 0,
      w: 14,
      h: 14,
      color: "#d46bff",
      kind: "orbitBlade",
      damage: Math.max(1, state.stats.damage * 0.5 + subLevel * 0.14),
      pierce: 999,
      blastRadius: subLevel >= 5 ? 28 + subLevel * 2 : 0,
      turn: 0,
      targetId: null,
      crit: false,
      age: 0,
      orbiting: true,
      orbitIndex: index,
      orbitAngle: angle,
      hitCooldown: 0,
    };
    state.bullets.push(bullet);
    active.push(bullet);
  }

  for (let i = 0; i < active.length; i += 1) {
    const bullet = active[i];
    if (i >= targetCount) {
      bullet.dead = true;
      continue;
    }
    bullet.orbitIndex = i;
  }
}
function shoot() {
  const p = state.player;
  const plane = selectedPlane();
  const color = plane.bulletColor;
  const extras = state.stats.extraShots;
  const mainWeapon = plane.mainWeapon;
  const mastery = Math.max(0, (state.weaponLevels.main || 1) - 1);
  const masteryDamage = mastery * 0.18;

  if (mainWeapon === "laser") {
    addBullet(p.x, p.y - 120, 0, -900, 12 + Math.min(6, mastery * 2), 220, color, {
      kind: "laser",
      damage: state.stats.damage + 0.9 + masteryDamage,
      pierce: 4 + Math.min(3, mastery),
    });
    const sideCount = Math.min(2 + Math.floor(mastery / 2), extras);
    for (let i = 1; i <= sideCount; i += 1) {
      const offset = 18 + i * 10;
      addBullet(p.x - offset, p.y - 96, -10 * i, -860, 6, 172, color, { kind: "laser", damage: Math.max(1, state.stats.damage * 0.62), pierce: 1 + Math.floor(mastery / 2) });
      addBullet(p.x + offset, p.y - 96, 10 * i, -860, 6, 172, color, { kind: "laser", damage: Math.max(1, state.stats.damage * 0.62), pierce: 1 + Math.floor(mastery / 2) });
    }
    state.shake = Math.max(state.shake, 0.035);
    fireSubWeapons();
    return;
  }

  if (mainWeapon === "missile") {
    const missileCount = 2 + Math.min(4, extras + Math.floor(mastery / 2));
    for (let i = 0; i < missileCount; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const offset = side * (12 + row * 13);
      addBullet(p.x + offset, p.y - 22 + row * 4, side * (24 + row * 18), -340 - mastery * 12, 9, 20, color, {
        kind: "homing",
        damage: state.stats.damage + 0.85 + masteryDamage,
        turn: 480 + mastery * 24,
      });
    }
    fireSubWeapons();
    return;
  }

  if (mainWeapon === "spread") {
    const count = Math.min(9, 3 + extras * 2 + Math.floor(mastery / 2));
    const arc = 0.58 + Math.min(0.34, count * 0.035);
    const start = -Math.PI / 2 - arc / 2;
    const step = count > 1 ? arc / (count - 1) : 0;
    for (let i = 0; i < count; i += 1) {
      const angle = start + step * i;
      const speed = 520 - Math.abs(i - (count - 1) / 2) * 18;
      addBullet(p.x + Math.cos(angle) * 16, p.y - 26, Math.cos(angle) * speed, Math.sin(angle) * speed, 6, 18, color, {
        kind: "spreadShot",
        damage: state.stats.damage + 0.35 + masteryDamage,
      });
    }
    fireSubWeapons();
    return;
  }

  if (mainWeapon === "railgun") {
    addBullet(p.x, p.y - 44, 0, -1080, 12, 58, "#f8f3cf", {
      kind: "rail",
      damage: state.stats.damage + 4.2 + mastery * 0.35,
      pierce: 7 + Math.min(4, mastery),
    });
    if (extras > 0 || mastery > 1) {
      addBullet(p.x - 18, p.y - 28, -26, -920, 5, 34, "#47f0ff", { kind: "rail", damage: Math.max(1, state.stats.damage * 0.55), pierce: 2 });
      addBullet(p.x + 18, p.y - 28, 26, -920, 5, 34, "#47f0ff", { kind: "rail", damage: Math.max(1, state.stats.damage * 0.55), pierce: 2 });
    }
    state.shake = Math.max(state.shake, 0.08);
    fireSubWeapons();
    return;
  }

  if (mainWeapon === "plasma") {
    const radius = 60 + mastery * 5;
    addBullet(p.x, p.y - 34, 0, -365, 24, 24, "#d46bff", {
      kind: "plasma",
      damage: state.stats.damage + 1.15 + masteryDamage,
      blastRadius: radius,
      pierce: Math.floor(mastery / 3),
    });
    for (let i = 1; i <= Math.min(2, extras + Math.floor(mastery / 2)); i += 1) {
      const offset = 22 + i * 10;
      addBullet(p.x - offset, p.y - 24, -28 * i, -335, 18, 18, "#d46bff", { kind: "plasma", damage: Math.max(1, state.stats.damage * 0.74), blastRadius: radius * 0.75 });
      addBullet(p.x + offset, p.y - 24, 28 * i, -335, 18, 18, "#d46bff", { kind: "plasma", damage: Math.max(1, state.stats.damage * 0.74), blastRadius: radius * 0.75 });
    }
    fireSubWeapons();
    return;
  }

  addBullet(p.x - 9, p.y - 28, 0, -590, 6, 18, color, { kind: "cannon", damage: state.stats.damage + masteryDamage });
  addBullet(p.x + 9, p.y - 28, 0, -590, 6, 18, color, { kind: "cannon", damage: state.stats.damage + masteryDamage });
  for (let i = 1; i <= extras + Math.floor(mastery / 3); i += 1) {
    const offset = 12 + i * 9;
    addBullet(p.x - offset, p.y - 20, -42 * i, -510, 5, 15, color, { kind: "cannon", damage: Math.max(1, state.stats.damage * 0.78) });
    addBullet(p.x + offset, p.y - 20, 42 * i, -510, 5, 15, color, { kind: "cannon", damage: Math.max(1, state.stats.damage * 0.78) });
  }
  fireSubWeapons();
}
function gainXp(amount, allowUpgrade = true) {
  if (state.gameOver) return;
  state.xp += amount;

  while (state.xp >= state.xpToNext) {
    state.xp -= state.xpToNext;
    state.level += 1;
    state.xpToNext = Math.round(state.xpToNext * 1.28 + 18);
    if (allowUpgrade) openUpgradePanel();
    break;
  }

  updateHud();
}

function pickUpgradeOptions() {
  const weightedPool = [
    ...attributeUpgrades,
    ...attributeUpgrades,
    ...attributeUpgrades,
    ...attributeUpgrades,
    ...attributeUpgrades,
    ...mainWeaponUpgrades,
    ...subWeaponUpgrades,
    ...defenseCoreUpgrades,
    ...defenseCoreUpgrades,
  ];
  const options = [];
  const seen = new Set();

  while (options.length < 3 && seen.size < allUpgradeOptions.length) {
    const candidate = weightedPool[Math.floor(Math.random() * weightedPool.length)];
    if (seen.has(candidate.id)) continue;
    seen.add(candidate.id);
    options.push(candidate);
  }

  return options;
}


function upgradeKind(id) {
  if (id.startsWith("main")) return "main";
  if (id.startsWith("sub")) return "sub";
  if (id.startsWith("armor")) return "armor";
  if (id.startsWith("core")) return "core";
  return "attr";
}

function upgradeKindName(kind) {
  return { main: "主武器", sub: "副武器", armor: "装甲", core: "核心", attr: "属性" }[kind] || "升级";
}

function currentMainWeaponName() {
  const weapon = selectedPlane().mainWeapon;
  return { cannon: "机炮", laser: "激光", spread: "散弹", railgun: "电磁", plasma: "等离子", missile: "导弹" }[weapon] || "机炮";
}
function applyMainWeaponMastery(weaponId) {
  if (weaponId === "cannon") {
    state.stats.fireRate *= 1.14;
    state.stats.damage += 0.4;
  } else if (weaponId === "laser") {
    state.stats.damage += 0.8;
    state.stats.extraShots += state.stats.extraShots < 2 ? 1 : 0;
  } else if (weaponId === "spread") {
    state.stats.extraShots += 1;
    state.stats.fireRate *= 1.04;
  } else if (weaponId === "railgun") {
    state.stats.damage += 1.3;
    state.stats.critChance += 0.04;
  } else if (weaponId === "plasma") {
    state.stats.damage += 0.6;
    state.stats.blastRadius = Math.min(86, Math.max(58, state.stats.blastRadius + 8));
  }
}

function openUpgradePanel() {
  state.running = false;
  state.choosingUpgrade = true;
  upgradeChoicesEl.innerHTML = "";

  for (const upgrade of pickUpgradeOptions()) {
    const button = document.createElement("button");
    button.className = "upgrade-card";
    button.type = "button";
    const mainWeaponId = mainWeaponIds[upgrade.id];
    const currentMain = mainWeaponId && selectedPlane().mainWeapon === mainWeaponId;
    const kind = upgradeKind(upgrade.id);
    const label = upgradeLabels[upgrade.id] || [upgradeKindName(kind), upgrade.title, upgrade.text];
    const category = currentMain ? "主武器精通" : label[0];
    const level = state.weaponLevels[kind] || 0;
    const nextLevel = level + 1;
    const text = currentMain ? "强化当前武器，不切换类型" : label[2];
    button.innerHTML = `<em>${category} Lv.${level} → Lv.${nextLevel}</em><strong>${label[1]}</strong><small>${text}</small>`;
    button.addEventListener("click", () => chooseUpgrade(upgrade));
    upgradeChoicesEl.append(button);
  }

  upgradePanel.classList.remove("hidden");
}

function chooseUpgrade(upgrade) {
  const mainWeaponId = mainWeaponIds[upgrade.id];
  const kind = upgradeKind(upgrade.id);
  if (mainWeaponId && selectedPlane().mainWeapon === mainWeaponId) {
    applyMainWeaponMastery(mainWeaponId);
  } else {
    upgrade.apply();
  }
  state.weaponLevels[kind] = (state.weaponLevels[kind] || 0) + 1;
  state.choosingUpgrade = false;
  state.running = true;
  state.player.invuln = Math.max(state.player.invuln, 0.75);
  upgradePanel.classList.add("hidden");
  updateHud();
}

function useActiveSkill() {
  if (!state.running || state.choosingUpgrade || state.skillCooldown > 0) return;
  const plane = selectedPlane();
  const cooldown = {
    rapidBoost: 12,
    laserBeam: 17,
    missileRain: 20,
    invincibleShield: 19,
  }[plane.skill] || 14;

  state.skillCooldown = cooldown / state.stats.cooldownRate;
  state.skillPulse = 0.28;
  state.shake = Math.max(state.shake, 0.12);

  if (plane.skill === "rapidBoost") {
    state.overdrive = Math.max(state.overdrive, 7);
    state.skillTimer = 7;
    explode(state.player.x, state.player.y, "#ffd35a");
  } else if (plane.skill === "laserBeam") {
    state.activeLaser = 2.8;
    state.skillTimer = 2.8;
    state.enemyBullets.length = Math.floor(state.enemyBullets.length * 0.45);
  } else if (plane.skill === "missileRain") {
    state.missileRain = 3.1;
    state.skillTimer = 3.1;
  } else if (plane.skill === "invincibleShield") {
    state.invincible = 3.5;
    state.skillTimer = 3.5;
    state.shield = Math.max(state.shield, 2);
    explode(state.player.x, state.player.y, "#47f0ff");
  }
  updateHud();
}

function chooseEnemyId() {
  if (state.selectedMode !== "campaign") {
    const pressure = Math.min(1, state.score / 450);
    const roll = Math.random();
    if (roll > 0.91 - pressure * 0.22) return "gunship";
    if (roll > 0.72 - pressure * 0.18) return "striker";
    return "scout";
  }

  const weights = currentCampaignLevel().weights;
  const eliteCount = activeEliteCount();
  const eliteLimit = currentEliteLimit();
  const adjustedWeights = Object.fromEntries(
    Object.entries(weights).map(([id, weight]) => {
      if (!isEliteEnemy(id)) return [id, weight];
      if (eliteCount >= eliteLimit) return [id, 0];
      return [id, weight * ELITE_WEIGHT_SCALE];
    }),
  );
  const total = Object.values(adjustedWeights).reduce((sum, weight) => sum + weight, 0);
  let roll = Math.random() * total;
  for (const [id, weight] of Object.entries(adjustedWeights)) {
    roll -= weight;
    if (roll <= 0) return id;
  }
  return "scout";
}

function nextEnemyDelay() {
  if (state.selectedMode !== "campaign") {
    return Math.max(0.48, 1.18 - state.score * 0.0025);
  }

  const level = currentCampaignLevel();
  const progress = state.levelTarget ? state.levelKills / state.levelTarget : 0;
  return Math.max(level.spawnMin, level.spawnBase - progress * 0.22);
}

function openMissionPanel(title, text, buttonText) {
  state.running = false;
  state.choosingUpgrade = false;
  upgradePanel.classList.add("hidden");
  missionTitleEl.textContent = title;
  missionTextEl.textContent = text;
  missionButton.textContent = buttonText;
  missionPanel.classList.remove("hidden");
}

function completeCampaignLevel() {
  if (state.campaignLevel >= storyCampaignLevels.length - 1) {
    state.campaignComplete = true;
    openMissionPanel("闯关完成", "全部关卡已通关", "再玩一次");
    return;
  }

  const next = storyCampaignLevels[state.campaignLevel + 1];
  const [nextName, nextSubtitle] = storyStageLabels[state.campaignLevel + 1] || [next.name, next.subtitle];
  openMissionPanel("关卡完成", `${nextName}：${nextSubtitle}`, "下一关");
}

function continueCampaign() {
  if (state.campaignComplete) {
    resetGame();
    return;
  }

  state.campaignLevel += 1;
  state.levelTime = 0;
  state.levelKills = 0;
  state.levelTarget = currentCampaignLevel().targetKills;
  state.bossSpawned = false;
  state.bossDefeated = false;
  state.enemyTimer = 0.7;
  state.hazardTimer = 0;
  state.enemies.length = 0;
  state.enemyBullets.length = 0;
  state.hazards.length = 0;
  state.hp = Math.min(state.maxHp, state.hp + state.stats.levelRegen);
  state.stats.lowHpShieldReady = true;
  state.player.invuln = Math.max(state.player.invuln, 1.2);
  missionPanel.classList.add("hidden");
  state.running = true;
  updateHud();
}

function recordEnemyKill(enemyId, reward) {
  state.score += addCombo(reward);
  const config = enemyConfigs[enemyId];

  if (state.selectedMode !== "campaign") {
    gainXp(reward);
    return;
  }

  if (config.rank === "boss") {
    state.bossDefeated = true;
    gainXp(reward, false);
    if (levelTimeReached()) completeCampaignLevel();
    updateHud();
    return;
  }

  state.levelKills += 1;
  if (state.levelKills >= state.levelTarget) {
    if (currentCampaignLevel().bossId && bossTimeReached()) {
      gainXp(reward, false);
      spawnBoss();
    } else if (!currentCampaignLevel().bossId && levelTimeReached()) {
      gainXp(reward, false);
      completeCampaignLevel();
    } else {
      gainXp(reward);
    }
    updateHud();
    return;
  }

  gainXp(reward);
}

function killEnemy(enemy) {
  if (enemy.scored) return;
  enemy.dead = true;
  enemy.scored = true;
  maybeDropPickup(enemy);
  const reward = enemyConfigs[enemy.id].score;
  recordEnemyKill(enemy.id, reward);
  explode(enemy.x, enemy.y, enemyConfigs[enemy.id].trim);
  if (enemyConfigs[enemy.id].splitOnDeath) splitEnemy(enemy);
  state.shake = Math.max(state.shake, enemyConfigs[enemy.id].rank === "boss" ? 0.34 : 0.1);
}

function spawnFragmentEnemy(x, y, offsetX) {
  const config = enemyConfigs.swarmFighter;
  const enemy = {
    id: "swarmFighter",
    x: Math.max(32, Math.min(W - 32, x + offsetX)),
    y,
    spawnX: Math.max(32, Math.min(W - 32, x + offsetX)),
    w: config.w,
    h: config.h,
    hp: config.hp,
    maxHp: config.hp,
    phase: Math.random() * Math.PI * 2,
    drift: config.drift + Math.random() * 18,
    vy: enemyMoveSpeed(config.speed + 42),
    age: 0,
    fireCooldown: 1.2 + Math.random() * 0.5,
    fireRate: config.fireRate,
  };
  state.enemies.push(enemy);
}

function splitEnemy(enemy) {
  if (enemy.didSplit) return;
  enemy.didSplit = true;
  const count = 3;
  for (let i = 0; i < count; i += 1) {
    spawnFragmentEnemy(enemy.x, enemy.y, (i - 1) * 34);
  }
}

function spawnEnemy() {
  const id = chooseEnemyId();
  const config = enemyConfigs[id];
  const speedBonus = state.selectedMode === "campaign" ? currentCampaignLevel().speedBonus : 0;
  const enemy = {
    id,
    x: 34 + Math.random() * (W - 68),
    y: -72,
    spawnX: 0,
    w: config.w,
    h: config.h,
    hp: config.hp,
    maxHp: config.hp,
    phase: Math.random() * Math.PI * 2,
    drift: (Math.random() < 0.5 ? -1 : 1) * (config.drift + Math.random() * 22),
    vy: enemyMoveSpeed(config.speed + speedBonus + Math.min(30, state.score * 0.1) + Math.random() * 8),
    age: 0,
    fireCooldown: config.fireDelay + Math.random() * 0.55,
    fireRate: config.fireRate,
  };
  if (config.move === "sweep") {
    const fromLeft = Math.random() < 0.5;
    enemy.x = fromLeft ? -70 : W + 70;
    enemy.y = 96 + Math.random() * 270;
    enemy.spawnX = enemy.x;
    enemy.vx = (fromLeft ? 1 : -1) * enemyMoveSpeed(155 + Math.random() * 45);
    enemy.vy = enemyMoveSpeed(22 + Math.random() * 26);
    enemy.drift = fromLeft ? 1 : -1;
  }
  enemy.spawnX = enemy.x;
  state.enemies.push(enemy);
}

function spawnBoss() {
  const level = currentCampaignLevel();
  const id = level.bossId;
  if (!id || state.bossSpawned) return;

  const config = enemyConfigs[id];
  state.bossSpawned = true;
  state.bossDefeated = false;
  state.enemyTimer = 999;
  state.enemies.push({
    id,
    x: W / 2,
    y: -140,
    spawnX: W / 2,
    w: config.w,
    h: config.h,
    hp: config.hp,
    maxHp: config.hp,
    phase: Math.random() * Math.PI * 2,
    drift: config.drift,
    vy: enemyMoveSpeed(config.speed),
    age: 0,
    fireCooldown: config.fireDelay,
    fireRate: config.fireRate,
    firePattern: 0,
  });
  updateHud();
}

function spawnHazard(type, x = 32 + Math.random() * (W - 64), y = -40, options = {}) {
  const configs = {
    smallAsteroid: { w: 34, h: 34, hp: 3, vy: 84, damage: 10, color: "#8b7567", trim: "#d2b28a", score: 4 },
    largeAsteroid: { w: 72, h: 72, hp: 999, vy: 56, damage: 18, color: "#675347", trim: "#b98d62", indestructible: true },
    mine: { w: 34, h: 34, hp: 2, vy: 38, damage: 16, color: "#ff8a4a", trim: "#ffd35a", fuse: 2.6, score: 5 },
    energyWall: { w: W, h: 34, hp: 999, vy: 82, damage: 16, color: "#47f0ff", trim: "#d46bff", indestructible: true },
    riftTentacle: { w: 52, h: H, hp: 999, vy: 0, damage: 18, color: "#d46bff", trim: "#ff5b65", indestructible: true, fuse: 1.05 },
    mothershipCannon: { w: 86, h: 86, hp: 999, vy: 0, damage: 20, color: "#ff5b65", trim: "#ffd35a", indestructible: true, fuse: 1.35, score: 0 },
    starRing: { w: W, h: 46, hp: 999, vy: 88, damage: 18, color: "#ffd35a", trim: "#f8f3cf", indestructible: true },
  };
  const config = configs[type];
  if (!config) return;
  state.hazards.push({
    type,
    x,
    y,
    baseX: x,
    w: config.w,
    h: config.h,
    hp: config.hp,
    vy: options.vy ?? config.vy,
    vx: options.vx ?? 0,
    damage: options.damage ?? config.damage,
    color: config.color,
    trim: config.trim,
    indestructible: Boolean(config.indestructible),
    score: config.score || 0,
    age: 0,
    fuse: options.fuse ?? config.fuse ?? 0,
    phase: Math.random() * Math.PI * 2,
    gapX: options.gapX ?? 140 + Math.random() * (W - 280),
    gapW: options.gapW ?? 128,
    side: options.side || (Math.random() < 0.5 ? "left" : "right"),
    life: options.life ?? (type === "riftTentacle" ? 1.45 : type === "mothershipCannon" ? 1.85 : 0),
  });
}

function spawnChapterHazards(dt) {
  if (state.selectedMode !== "campaign") return;
  if (state.campaignLevel < 4 || state.campaignLevel > 7) return;
  if (state.enemies.some((enemy) => enemyConfigs[enemy.id].rank === "boss")) return;

  state.hazardTimer -= dt;
  if (state.hazardTimer > 0) return;

  const levelIndex = state.campaignLevel;
  const roll = Math.random();
  if (levelIndex === 4) {
    spawnHazard(roll < 0.72 ? "smallAsteroid" : "largeAsteroid");
    state.hazardTimer = 1.0 + Math.random() * 0.75;
  } else if (levelIndex === 5) {
    spawnHazard(roll < 0.5 ? "smallAsteroid" : "mine");
    state.hazardTimer = 0.9 + Math.random() * 0.7;
  } else {
    spawnHazard(roll < 0.45 ? "largeAsteroid" : roll < 0.74 ? "mine" : "smallAsteroid");
    state.hazardTimer = 0.78 + Math.random() * 0.62;
  }
}

function spawnStationHazards(dt) {
  if (state.selectedMode !== "campaign") return;
  if (state.campaignLevel < 8 || state.campaignLevel > 11) return;

  state.hazardTimer -= dt;
  if (state.hazardTimer > 0) return;

  const levelIndex = state.campaignLevel;
  if (levelIndex === 8) {
    fireLaserWarning({ x: W / 2, y: 120, h: 80 }, "#47f0ff");
    state.hazardTimer = 2.2 + Math.random() * 1.1;
  } else if (levelIndex === 9) {
    spawnHazard("energyWall", W / 2, -26, { gapW: 150, vy: 76 });
    state.hazardTimer = 2.0 + Math.random() * 0.9;
  } else {
    spawnHazard("energyWall", W / 2, -26, { gapW: 118, vy: 92 });
    if (Math.random() < 0.5) fireLaserWarning({ x: W / 2, y: 120, h: 80 }, "#d46bff");
    state.hazardTimer = 1.75 + Math.random() * 0.8;
  }
}

function spawnAlienHazards(dt) {
  if (state.selectedMode !== "campaign") return;
  if (state.campaignLevel < 12 || state.campaignLevel > 15) return;

  state.hazardTimer -= dt;
  if (state.hazardTimer > 0) return;

  const levelIndex = state.campaignLevel;
  if (levelIndex === 12) {
    state.hazardTimer = 2.4 + Math.random() * 1.2;
    return;
  }

  spawnHazard("riftTentacle", Math.random() < 0.5 ? 22 : W - 22, H / 2, {
    side: Math.random() < 0.5 ? "left" : "right",
    life: levelIndex >= 14 ? 1.6 : 1.25,
  });
  state.hazardTimer = levelIndex >= 14 ? 1.75 + Math.random() * 0.55 : 2.2 + Math.random() * 0.8;
}

function spawnFinalHazards(dt) {
  if (state.selectedMode !== "campaign") return;
  if (state.campaignLevel < 16 || state.campaignLevel > 19) return;

  state.hazardTimer -= dt;
  if (state.hazardTimer > 0) return;

  const levelIndex = state.campaignLevel;
  if (levelIndex === 16) {
    spawnHazard("mothershipCannon", 70 + Math.random() * (W - 140), 160 + Math.random() * (H - 330), { life: 1.6 });
    state.hazardTimer = 1.5 + Math.random() * 0.7;
  } else if (levelIndex === 17) {
    spawnHazard("starRing", W / 2, -28, { gapW: 132, vy: 84 });
    state.hazardTimer = 1.9 + Math.random() * 0.7;
  } else if (levelIndex === 18) {
    if (Math.random() < 0.55) spawnHazard("mothershipCannon", 70 + Math.random() * (W - 140), 150 + Math.random() * (H - 310), { life: 1.5 });
    else spawnHazard("starRing", W / 2, -28, { gapW: 120, vy: 92 });
    state.hazardTimer = 1.55 + Math.random() * 0.55;
  } else {
    spawnHazard("starRing", W / 2, -28, { gapW: 110, vy: 102 });
    state.hazardTimer = 1.65 + Math.random() * 0.55;
  }
}

function addPickup(type, x, y) {
  const config = pickupConfigs[type];
  if (!config) return;
  state.pickups.push({
    type,
    x,
    y,
    baseX: x,
    w: 26,
    h: 26,
    vy: 78,
    age: 0,
    color: config.color,
    trim: config.trim,
  });
}

function maybeDropPickup(enemy) {
  const rank = enemyConfigs[enemy.id].rank;
  const comboBonus = Math.min(0.14, state.combo * 0.006);
  const baseChance = rank === "boss" ? 1 : rank === "elite" ? 0.42 : enemy.id === "gunship" ? 0.24 : 0.12;
  if (Math.random() > baseChance + comboBonus) return;

  const roll = Math.random();
  if (rank === "boss") {
    addPickup("bomb", enemy.x - 32, enemy.y);
    addPickup("repair", enemy.x + 32, enemy.y);
  } else if (state.hp / state.maxHp < 0.42 && roll < 0.42) {
    addPickup("repair", enemy.x, enemy.y);
  } else if (roll < 0.34) {
    addPickup("overdrive", enemy.x, enemy.y);
  } else if (roll < 0.66) {
    addPickup("shield", enemy.x, enemy.y);
  } else {
    addPickup("bomb", enemy.x, enemy.y);
  }
}

function applyEnemyDamage(enemy, amount) {
  const config = enemyConfigs[enemy.id];
  enemy.hp -= amount;
  if (config.rank === "boss" && config.minFightTime && enemy.age < config.minFightTime) {
    const progress = enemy.age / config.minFightTime;
    const hpFloor = enemy.maxHp * Math.max(0.04, 1 - progress);
    enemy.hp = Math.max(enemy.hp, hpFloor);
  }
  return amount;
}

function collectPickup(pickup) {
  pickup.dead = true;
  if (pickup.type === "repair") {
    state.hp = Math.min(state.maxHp, state.hp + Math.ceil(state.maxHp * pickupConfigs.repair.heal));
  } else if (pickup.type === "shield") {
    state.shield = Math.min(3, state.shield + 1);
  } else if (pickup.type === "overdrive") {
    state.overdrive = Math.max(state.overdrive, 8);
  } else if (pickup.type === "bomb") {
    state.enemyBullets.length = 0;
    for (const enemy of state.enemies) {
      if (enemyConfigs[enemy.id].rank === "boss") {
        applyEnemyDamage(enemy, 12);
      } else {
        applyEnemyDamage(enemy, 4);
      }
      explode(enemy.x, enemy.y, "#ff5b65");
      if (enemy.hp <= 0) killEnemy(enemy);
    }
    state.shake = Math.max(state.shake, 0.28);
  }
  explode(pickup.x, pickup.y, pickup.color);
  updateHud();
}

function addCombo(reward) {
  state.combo += 1;
  state.comboBest = Math.max(state.comboBest, state.combo);
  state.comboTimer = 3.4;
  const multiplier = 1 + Math.min(2, Math.floor(state.combo / 8) * 0.25);
  return Math.round(reward * multiplier);
}

function fireAimed(enemy, speed, color, size = 7, damage = 8) {
  const aimX = state.player.x - enemy.x;
  const aimY = state.player.y - enemy.y;
  const len = Math.max(1, Math.hypot(aimX, aimY));
  addEnemyBullet(enemy.x, enemy.y + enemy.h / 2, (aimX / len) * speed, (aimY / len) * speed, size, size + 7, color, {
    kind: "aimed",
    damage,
  });
}

function fireSpread(enemy, count, arc, speed, color, damage = 8) {
  const start = Math.PI / 2 - arc / 2;
  const step = count > 1 ? arc / (count - 1) : 0;
  for (let i = 0; i < count; i += 1) {
    const angle = start + step * i;
    addEnemyBullet(enemy.x, enemy.y + enemy.h / 2, Math.cos(angle) * speed, Math.sin(angle) * speed, 7, 15, color, {
      kind: "spread",
      damage,
    });
  }
}

function fireRing(enemy, count, speed, color, damage = 8, angleOffset = 0) {
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + state.time * 0.38 + angleOffset;
    addEnemyBullet(enemy.x, enemy.y, Math.cos(angle) * speed, Math.sin(angle) * speed, 7, 13, color, {
      kind: "ring",
      damage,
    });
  }
}

function fireCross(enemy, color, damage = 8) {
  const speeds = [
    [-92, 176],
    [92, 176],
    [-136, 136],
    [136, 136],
  ];
  for (const [vx, vy] of speeds) {
    addEnemyBullet(enemy.x, enemy.y + enemy.h / 2, vx, vy, 7, 14, color, { kind: "straight", damage });
  }
}

function fireWavePair(enemy, color, damage = 8) {
  addEnemyBullet(enemy.x - 18, enemy.y + enemy.h / 2, 0, 190, 7, 14, color, {
    kind: "wave",
    amp: 38,
    freq: 5.2,
    phase: enemy.phase,
    damage,
  });
  addEnemyBullet(enemy.x + 18, enemy.y + enemy.h / 2, 0, 190, 7, 14, color, {
    kind: "wave",
    amp: 38,
    freq: 5.2,
    phase: enemy.phase + Math.PI,
    damage,
  });
}

function fireLaserWarning(enemy, color = "#ff5b65") {
  const x = state.player.x;
  addEnemyBullet(x, H / 2, 0, 0, 12, H, color, {
    kind: "laserWarning",
    warningTime: 0.72,
    life: 1.02,
    damage: 14,
  });
}

function enemyFire(enemy) {
  const config = enemyConfigs[enemy.id];
  enemy.firePattern = (enemy.firePattern || 0) + 1;

  if (enemy.id === "scout") {
    addEnemyBullet(enemy.x, enemy.y + enemy.h / 2, 0, 190, 5, 12, config.bullet);
    return;
  }

  if (enemy.id === "striker") {
    fireAimed(enemy, 150, config.bullet, 6);
    addEnemyBullet(enemy.x - 14, enemy.y + 8, -36, 178, 5, 11, config.bullet);
    addEnemyBullet(enemy.x + 14, enemy.y + 8, 36, 178, 5, 11, config.bullet);
    return;
  }

  if (enemy.id === "gunship") {
    fireSpread(enemy, 3, 0.72, 184, config.bullet, 9);
    return;
  }

  if (enemy.id === "swarmFighter") {
    if (Math.random() < 0.45) addEnemyBullet(enemy.x, enemy.y + enemy.h / 2, 0, 170, 4, 10, config.bullet, { damage: 6 });
    return;
  }

  if (enemy.id === "rushDrone") {
    fireAimed(enemy, 175, config.bullet, 5, 8);
    return;
  }

  if (enemy.id === "fanGunboat") {
    fireSpread(enemy, 7, 1.12, 178, config.bullet, 8);
    return;
  }

  if (enemy.id === "laserSniper") {
    fireLaserWarning(enemy, config.bullet);
    return;
  }

  if (enemy.id === "repairDrone") {
    addEnemyBullet(enemy.x, enemy.y + enemy.h / 2, 0, 145, 5, 11, config.bullet, { damage: 6 });
    return;
  }

  if (enemy.id === "splitterDrone") {
    if (enemy.firePattern % 2 === 0) {
      fireAimed(enemy, 170, config.bullet, 6, 8);
    } else {
      fireSpread(enemy, 3, 0.66, 150, config.bullet, 7);
    }
    return;
  }

  if (enemy.id === "missileGunboat") {
    fireAimed(enemy, 135, "#ffd35a", 8, 9);
    addEnemyBullet(enemy.x - 18, enemy.y + enemy.h / 2, -24, 120, 8, 16, "#ff8a4a", {
      kind: "enemyHoming",
      damage: 10,
      turn: 260,
      maxAge: 4.5,
    });
    addEnemyBullet(enemy.x + 18, enemy.y + enemy.h / 2, 24, 120, 8, 16, "#ff8a4a", {
      kind: "enemyHoming",
      damage: 10,
      turn: 260,
      maxAge: 4.5,
    });
    return;
  }

  if (enemy.id === "mineLayer") {
    spawnHazard("mine", enemy.x, enemy.y + enemy.h / 2, { vy: 42, fuse: 2.4 });
    addEnemyBullet(enemy.x, enemy.y + enemy.h / 2, 0, 150, 6, 12, config.bullet, { damage: 7 });
    return;
  }

  if (enemy.id === "ringEmitter") {
    if (enemy.firePattern % 2 === 0) {
      fireRing(enemy, 12, 116, config.bullet, 8);
    } else {
      fireSpread(enemy, 7, 1.32, 152, config.bullet, 8);
    }
    return;
  }

  if (enemy.id === "barrierTransport") {
    fireSpread(enemy, 3, 0.72, 150, config.bullet, 8);
    if (Math.random() < 0.35) fireAimed(enemy, 175, "#47f0ff", 6, 8);
    return;
  }

  if (enemy.id === "shieldGenerator") {
    fireRing(enemy, 8, 96, config.bullet, 7);
    return;
  }

  if (enemy.id === "commandAircraft") {
    if (enemy.firePattern % 2 === 0) {
      fireCross(enemy, config.bullet, 8);
    } else {
      fireSpread(enemy, 5, 0.95, 166, config.bullet, 8);
    }
    return;
  }

  if (enemy.id === "reflectorArmor") {
    enemy.exposed = 1.05;
    fireSpread(enemy, 5, 0.82, 176, config.bullet, 9);
    fireAimed(enemy, 188, "#47f0ff", 7, 9);
    return;
  }

  if (enemy.id === "spiralCannon") {
    const offset = (enemy.firePattern % 8) * 0.18;
    fireRing(enemy, 10, 104 + enemy.firePattern * 2, config.bullet, 8, offset);
    addEnemyBullet(enemy.x, enemy.y + 16, Math.sin(enemy.firePattern) * 74, 154, 5, 11, "#47f0ff", {
      kind: "wave",
      amp: 42,
      freq: 4.6,
      phase: enemy.phase + enemy.firePattern,
      damage: 8,
    });
    return;
  }

  if (enemy.id === "sideSweeper") {
    fireWavePair(enemy, config.bullet, 8);
    addEnemyBullet(enemy.x, enemy.y + 10, enemy.drift * 84, 176, 5, 12, config.bullet, { damage: 8 });
    return;
  }

  if (enemy.id === "droneCarrier") {
    fireSpread(enemy, 3, 0.78, 142, config.bullet, 8);
    if (Math.random() < 0.7) {
      spawnFragmentEnemy(enemy.x, enemy.y + 42, (Math.random() - 0.5) * 90);
      const spawned = state.enemies[state.enemies.length - 1];
      spawned.vy += enemyMoveSpeed(20);
    }
    return;
  }

  if (enemy.id === "stealthFighter") {
    enemy.reveal = 1.15;
    if (enemy.firePattern % 2 === 0) {
      fireAimed(enemy, 218, config.bullet, 6, 9);
      addEnemyBullet(enemy.x - 20, enemy.y + 10, -46, 204, 5, 12, config.bullet, { damage: 8 });
      addEnemyBullet(enemy.x + 20, enemy.y + 10, 46, 204, 5, 12, config.bullet, { damage: 8 });
    } else {
      fireSpread(enemy, 3, 0.52, 220, config.bullet, 8);
    }
    return;
  }

  if (enemy.id === "bulletAbsorber") {
    fireRing(enemy, 8, 92, config.bullet, 8);
    if (enemy.firePattern % 2 === 0) fireAimed(enemy, 156, "#ffd35a", 7, 8);
    return;
  }

  if (enemy.id === "hologramProjector") {
    enemy.illusionTimer = 1.4;
    fireSpread(enemy, 5, 1.08, 150, config.bullet, 7);
    addEnemyBullet(enemy.x - 30, enemy.y + 8, -72, 132, 4, 10, "#47f0ff", { damage: 7 });
    addEnemyBullet(enemy.x + 30, enemy.y + 8, 72, 132, 4, 10, "#47f0ff", { damage: 7 });
    return;
  }

  if (enemy.id === "alienBug") {
    addEnemyBullet(enemy.x, enemy.y + enemy.h / 2, Math.sin(enemy.age * 5) * 54, 168, 5, 11, config.bullet, {
      kind: "wave",
      amp: 24 + Math.random() * 20,
      freq: 4.4 + Math.random() * 1.4,
      phase: enemy.phase,
      damage: 7,
    });
    return;
  }

  if (enemy.id === "boneGunboat") {
    fireSpread(enemy, 7, 1.26, 174, config.bullet, 9);
    if (enemy.firePattern % 2 === 0) fireAimed(enemy, 188, "#d46bff", 7, 9);
    return;
  }

  if (enemy.id === "hiveIncubator") {
    fireSpread(enemy, 3, 0.72, 142, config.bullet, 8);
    if (Math.random() < 0.55) {
      spawnFragmentEnemy(enemy.x, enemy.y + 44, (Math.random() - 0.5) * 70);
      const spawned = state.enemies[state.enemies.length - 1];
      spawned.id = "alienBug";
      spawned.w = enemyConfigs.alienBug.w;
      spawned.h = enemyConfigs.alienBug.h;
      spawned.hp = enemyConfigs.alienBug.hp;
      spawned.maxHp = enemyConfigs.alienBug.hp;
      spawned.vy = enemyMoveSpeed(enemyConfigs.alienBug.speed + 24);
      spawned.drift = enemyConfigs.alienBug.drift;
      spawned.fireRate = enemyConfigs.alienBug.fireRate;
    }
    return;
  }

  if (enemy.id === "blackHoleDrone") {
    fireRing(enemy, 10, 92, config.bullet, 8);
    if (enemy.firePattern % 2 === 0) fireAimed(enemy, 128, "#ff5b65", 7, 8);
    return;
  }

  if (enemy.id === "eliteAlienGuard") {
    if (enemy.firePattern % 3 === 0) {
      fireRing(enemy, 18, 122, "#d46bff", 10);
      fireSpread(enemy, 9, 1.34, 182, "#ff5b65", 10);
    } else {
      fireSpread(enemy, 7, 0.92, 208, config.bullet, 10);
      fireAimed(enemy, 215, "#ff5b65", 8, 10);
    }
    if (Math.random() < 0.28) {
      spawnFragmentEnemy(enemy.x, enemy.y + 56, (Math.random() - 0.5) * 90);
      const spawned = state.enemies[state.enemies.length - 1];
      spawned.id = "alienBug";
      spawned.w = enemyConfigs.alienBug.w;
      spawned.h = enemyConfigs.alienBug.h;
      spawned.hp = enemyConfigs.alienBug.hp;
      spawned.maxHp = enemyConfigs.alienBug.hp;
      spawned.vy = enemyMoveSpeed(enemyConfigs.alienBug.speed + 36);
      spawned.drift = enemyConfigs.alienBug.drift;
      spawned.fireRate = enemyConfigs.alienBug.fireRate;
    }
    return;
  }

  if (enemy.id === "bulletConverter") {
    const palette = ["#ff5b65", "#47f0ff", "#ffd35a", "#d46bff"];
    const color = palette[enemy.firePattern % palette.length];
    if (enemy.firePattern % 4 === 0) {
      fireRing(enemy, 16, 112, color, 9);
    } else if (enemy.firePattern % 4 === 1) {
      fireWavePair(enemy, color, 9);
      fireSpread(enemy, 5, 0.9, 162, color, 9);
    } else if (enemy.firePattern % 4 === 2) {
      fireCross(enemy, color, 9);
      fireAimed(enemy, 190, "#f8f3cf", 7, 9);
    } else {
      fireSpread(enemy, 9, 1.42, 176, color, 9);
    }
    return;
  }

  if (enemy.id === "starcoreGuard") {
    fireRing(enemy, 14, 118, config.bullet, 10);
    if (enemy.firePattern % 2 === 0) spawnHazard("starRing", W / 2, -26, { gapW: 140, vy: 86 });
    return;
  }

  if (enemy.id === "throneGatekeeper") {
    fireSpread(enemy, 11, 1.3, 184, "#ff5b65", 11);
    fireAimed(enemy, 220, "#ffd35a", 9, 12);
    if (enemy.firePattern % 5 === 0) spawnHazard("mothershipCannon", state.player.x, state.player.y, { life: 1.85 });
    return;
  }

  if (enemy.id === "eliteHeavyBattleship") {
    fireSpread(enemy, 9, 1.12, 190, config.bullet, 10);
    addEnemyBullet(enemy.x - 46, enemy.y + 34, -38, 170, 8, 16, "#ffd35a", { kind: "enemyHoming", damage: 10, turn: 210, maxAge: 4.4 });
    addEnemyBullet(enemy.x + 46, enemy.y + 34, 38, 170, 8, 16, "#ffd35a", { kind: "enemyHoming", damage: 10, turn: 210, maxAge: 4.4 });
    return;
  }

  if (enemy.id === "eliteTwinFighters") {
    fireSpread(enemy, 6, 1.04, 198, config.bullet, 10);
    fireAimed(enemy, 225, "#47f0ff", 7, 10);
    addEnemyBullet(enemy.x - 42, enemy.y + 16, -72, 212, 7, 14, "#ffd35a", { damage: 10 });
    addEnemyBullet(enemy.x + 42, enemy.y + 16, 72, 212, 7, 14, "#ffd35a", { damage: 10 });
    return;
  }

  if (enemy.id === "eliteFortressTurret") {
    fireSpread(enemy, 11, 1.5, 172, config.bullet, 11);
    if (enemy.firePattern % 2 === 0) fireRing(enemy, 16, 110, "#ffd35a", 10);
    if (enemy.firePattern % 3 === 0) fireLaserWarning(enemy, config.bullet);
    return;
  }

  if (enemy.id === "eliteReaper") {
    enemy.reveal = 1.25;
    fireWavePair(enemy, config.bullet, 10);
    fireAimed(enemy, 245, "#ff5b65", 7, 11);
    if (enemy.firePattern % 2 === 0) {
      spawnHazard("riftTentacle", Math.random() < 0.5 ? 20 : W - 20, H / 2, { life: 1.15 });
    }
    return;
  }

  if (enemy.id === "eliteWraith") {
    if (enemy.firePattern % 2 === 0) {
      fireWavePair(enemy, config.bullet, 9);
      fireAimed(enemy, 205, config.bullet, 6, 9);
    } else {
      fireAimed(enemy, 230, config.bullet, 6, 9);
      addEnemyBullet(enemy.x - 22, enemy.y + 14, -52, 218, 6, 13, config.bullet, { damage: 9 });
      addEnemyBullet(enemy.x + 22, enemy.y + 14, 52, 218, 6, 13, config.bullet, { damage: 9 });
    }
    return;
  }

  if (enemy.id === "eliteOrbiter") {
    if (enemy.firePattern % 2 === 0) {
      fireRing(enemy, 12, 128, config.bullet, 9);
    } else {
      fireCross(enemy, config.bullet, 9);
      fireSpread(enemy, 5, 1.05, 165, config.bullet, 9);
    }
    return;
  }

  if (enemy.id === "bossDreadnought") {
    const ratio = enemy.hp / enemy.maxHp;
    if (ratio > 0.66) {
      fireSpread(enemy, 5, 1.02, 150, config.bullet, 9);
      if (enemy.firePattern % 2 === 0) fireAimed(enemy, 168, "#ff5b65", 7, 9);
    } else if (ratio > 0.33) {
      fireRing(enemy, 12, 100, config.bullet, 9);
      if (enemy.firePattern % 2 === 0) fireAimed(enemy, 186, "#ff8a4a", 7, 9);
      if (enemy.firePattern % 3 === 0) addEnemyBullet(enemy.x - 66, enemy.y + 44, -36, 172, 7, 14, "#ff5b65", { damage: 9 });
      if (enemy.firePattern % 3 === 0) addEnemyBullet(enemy.x + 66, enemy.y + 44, 36, 172, 7, 14, "#ff5b65", { damage: 9 });
    } else {
      fireRing(enemy, 14, 112, "#ff8a4a", 10);
      if (enemy.firePattern % 2 === 0) fireCross(enemy, "#ffd35a", 10);
      if (enemy.firePattern % 2 === 1) fireWavePair(enemy, "#ff5b65", 10);
      if (enemy.firePattern % 3 === 0) fireSpread(enemy, 5, 0.78, 190, "#ff5b65", 10);
    }
  }

  if (enemy.id === "bossOrbitalGuardian") {
    const ratio = enemy.hp / enemy.maxHp;
    if (ratio > 0.7) {
      fireSpread(enemy, 5, 0.9, 145, config.bullet, 8);
      addEnemyBullet(enemy.x - 72, enemy.y + 50, -22, 185, 8, 16, "#f8f3cf", { damage: 9 });
      addEnemyBullet(enemy.x + 72, enemy.y + 50, 22, 185, 8, 16, "#f8f3cf", { damage: 9 });
    } else if (ratio > 0.3) {
      fireSpread(enemy, 7, 1.12, 152, config.bullet, 8);
      if (enemy.firePattern % 3 === 0) fireLaserWarning(enemy, "#ff5b65");
      if (Math.random() < 0.18) {
        state.enemies.push({
          id: "swarmFighter",
          x: enemy.x + (Math.random() - 0.5) * 120,
          y: enemy.y + 70,
          spawnX: enemy.x,
          w: enemyConfigs.swarmFighter.w,
          h: enemyConfigs.swarmFighter.h,
          hp: enemyConfigs.swarmFighter.hp,
          maxHp: enemyConfigs.swarmFighter.hp,
          phase: Math.random() * Math.PI * 2,
          drift: enemyConfigs.swarmFighter.drift,
          vy: enemyMoveSpeed(enemyConfigs.swarmFighter.speed),
          age: 0,
          fireCooldown: 1.2,
          fireRate: 2.2,
        });
      }
    } else {
      fireRing(enemy, 12, 98, config.bullet, 9);
      if (enemy.firePattern % 3 === 0) fireLaserWarning(enemy, "#ff5b65");
      if (enemy.firePattern % 2 === 0) fireSpread(enemy, 7, 1.24, 164, "#f8f3cf", 9);
    }
  }

  if (enemy.id === "bossMiningDrill") {
    const ratio = enemy.hp / enemy.maxHp;
    if (ratio > 0.72) {
      fireSpread(enemy, 6, 0.96, 150, config.bullet, 9);
      spawnHazard(Math.random() < 0.65 ? "smallAsteroid" : "largeAsteroid", 40 + Math.random() * (W - 80), -36);
    } else if (ratio > 0.35) {
      if (enemy.firePattern % 3 === 0) fireLaserWarning(enemy, "#ff8a4a");
      fireSpread(enemy, 5, 0.82, 160, "#ffd35a", 9);
      if (enemy.firePattern % 2 === 0) spawnHazard("mine", enemy.x + (Math.random() - 0.5) * 180, enemy.y + 80, { vy: 42, fuse: 2.5 });
    } else {
      fireRing(enemy, 14, 108, "#ff8a4a", 10);
      if (enemy.firePattern % 2 === 0) fireCross(enemy, "#ffd35a", 10);
      if (enemy.firePattern % 2 === 0) fireSpread(enemy, 7, 1.18, 178, "#ff5b65", 10);
      if (enemy.firePattern % 4 === 0) fireLaserWarning(enemy, "#ff5b65");
      if (enemy.firePattern % 2 === 1) spawnHazard(Math.random() < 0.45 ? "mine" : "smallAsteroid", 42 + Math.random() * (W - 84), -34, { vy: 58, fuse: 2.6 });
    }
  }

  if (enemy.id === "bossDefenseAi") {
    const ratio = enemy.hp / enemy.maxHp;
    if (ratio > 0.7) {
      fireSpread(enemy, 6, 0.92, 150, config.bullet, 9);
      if (enemy.firePattern % 2 === 0) fireRing(enemy, 8, 92, "#47f0ff", 8);
    } else if (ratio > 0.3) {
      if (enemy.firePattern % 3 === 0) spawnHazard("energyWall", W / 2, -28, { gapW: 156, vy: 76 });
      addEnemyBullet(enemy.x - 58, enemy.y + 54, -42, 156, 7, 14, "#47f0ff", { kind: "enemyHoming", damage: 10, turn: 220, maxAge: 4.2 });
      addEnemyBullet(enemy.x + 58, enemy.y + 54, 42, 156, 7, 14, "#47f0ff", { kind: "enemyHoming", damage: 10, turn: 220, maxAge: 4.2 });
      fireSpread(enemy, 5, 1.08, 158, config.bullet, 9);
    } else {
      fireRing(enemy, 14, 108, "#d46bff", 10);
      if (enemy.firePattern % 2 === 0) fireWavePair(enemy, "#47f0ff", 10);
      if (enemy.firePattern % 2 === 1) fireSpread(enemy, 7, 1.22, 176, "#f8f3cf", 10);
      if (enemy.firePattern % 4 === 0) fireLaserWarning(enemy, "#d46bff");
      if (enemy.firePattern % 3 === 0) spawnHazard("energyWall", W / 2, -28, { gapW: 138, vy: 90 });
    }
  }

  if (enemy.id === "bossAlienWarlord") {
    const ratio = enemy.hp / enemy.maxHp;
    if (ratio > 0.7) {
      fireSpread(enemy, 7, 1.08, 152, "#ff5b65", 10);
      if (Math.random() < 0.26) {
        spawnFragmentEnemy(enemy.x, enemy.y + 72, (Math.random() - 0.5) * 150);
        const spawned = state.enemies[state.enemies.length - 1];
        spawned.id = "alienBug";
        spawned.w = enemyConfigs.alienBug.w;
        spawned.h = enemyConfigs.alienBug.h;
        spawned.hp = enemyConfigs.alienBug.hp;
        spawned.maxHp = enemyConfigs.alienBug.hp;
        spawned.vy = enemyMoveSpeed(enemyConfigs.alienBug.speed + 32);
        spawned.drift = enemyConfigs.alienBug.drift;
      }
    } else if (ratio > 0.25) {
      fireRing(enemy, 12, 102, "#d46bff", 10);
      addEnemyBullet(enemy.x - 72, enemy.y + 58, -44, 162, 8, 16, "#ff5b65", { kind: "enemyHoming", damage: 11, turn: 250, maxAge: 4.6 });
      addEnemyBullet(enemy.x + 72, enemy.y + 58, 44, 162, 8, 16, "#ff5b65", { kind: "enemyHoming", damage: 11, turn: 250, maxAge: 4.6 });
      if (enemy.firePattern % 3 === 0) spawnHazard("riftTentacle", Math.random() < 0.5 ? 22 : W - 22, H / 2, { life: 1.65 });
    } else {
      fireRing(enemy, 16, 112, "#ff5b65", 11);
      if (enemy.firePattern % 2 === 0) fireSpread(enemy, 8, 1.28, 184, "#d46bff", 11);
      if (enemy.firePattern % 2 === 1) fireWavePair(enemy, "#f8f3cf", 11);
      if (enemy.firePattern % 4 === 0) spawnHazard("riftTentacle", Math.random() < 0.5 ? 22 : W - 22, H / 2, { life: 1.75 });
      if (enemy.firePattern % 5 === 0) fireLaserWarning(enemy, "#ff5b65");
    }
  }

  if (enemy.id === "bossStarSovereign") {
    const ratio = enemy.hp / enemy.maxHp;
    if (ratio > 0.55) {
      fireSpread(enemy, 8, 1.18, 160, "#ffd35a", 11);
      if (enemy.firePattern % 2 === 0) fireRing(enemy, 12, 98, "#d46bff", 10);
      if (enemy.firePattern % 5 === 0) spawnHazard("mothershipCannon", state.player.x, state.player.y, { life: 1.85 });
    } else {
      fireRing(enemy, 18, 118, "#ffd35a", 12);
      if (enemy.firePattern % 2 === 0) fireWavePair(enemy, "#d46bff", 11);
      if (enemy.firePattern % 2 === 1) fireSpread(enemy, 9, 1.34, 188, "#ff5b65", 12);
      if (enemy.firePattern % 4 === 0) spawnHazard("starRing", W / 2, -30, { gapW: 136, vy: 94 });
      if (enemy.firePattern % 5 === 0) fireLaserWarning(enemy, "#ffd35a");
      if (enemy.firePattern % 3 === 0) addEnemyBullet(enemy.x, enemy.y + 72, 0, 132, 9, 18, "#47f0ff", { kind: "enemyHoming", damage: 11, turn: 220, maxAge: 4.4 });
    }
  }
}

function explode(x, y, color = "#ffd35a") {
  for (let i = 0; i < 18; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 45 + Math.random() * 150;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.32 + Math.random() * 0.36,
      maxLife: 0.68,
      color,
      size: 3 + Math.random() * 5,
    });
  }
}

function blastEffect(x, y, radius, color = "#d46bff") {
  explode(x, y, color);
  const chunks = Math.max(10, Math.floor(radius / 5));
  for (let i = 0; i < chunks; i += 1) {
    const angle = (Math.PI * 2 * i) / chunks;
    const distance = radius * (0.35 + Math.random() * 0.65);
    state.particles.push({
      x: x + Math.cos(angle) * distance * 0.25,
      y: y + Math.sin(angle) * distance * 0.25,
      vx: Math.cos(angle) * (90 + Math.random() * 160),
      vy: Math.sin(angle) * (90 + Math.random() * 160),
      life: 0.24 + Math.random() * 0.18,
      maxLife: 0.42,
      color,
      size: 4 + Math.random() * 8,
    });
  }
}
function circlePlayerOverlap(obj, radiusScale = 0.78) {
  const playerRadius = Math.min(state.player.w, state.player.h) * 0.38;
  const objectRadius = Math.min(obj.w, obj.h) * radiusScale * 0.5;
  return Math.hypot(state.player.x - obj.x, state.player.y - obj.y) <= playerRadius + objectRadius;
}

function hazardDamageSource(hazard) {
  if (hazard.type === "mothershipCannon") return "母舰炮";
  if (hazard.type === "riftTentacle") return "裂隙触手";
  if (hazard.type === "energyWall") return "能量墙";
  if (hazard.type === "starRing") return "星环障碍";
  if (hazard.type === "smallAsteroid") return "小陨石";
  if (hazard.type === "largeAsteroid") return "大陨石";
  if (hazard.type === "mine") return "地雷碰撞";
  return "障碍碰撞";
}

function hazardHitsPlayer(hazard) {
  if (state.player.invuln > 0 || hazard.dead) return false;

  if (hazard.type === "energyWall" || hazard.type === "starRing") {
    if (Math.abs(state.player.x - hazard.gapX) < hazard.gapW / 2 + state.player.w * 0.42) return false;
    return Math.abs(state.player.y - hazard.y) <= hazard.h / 2 + state.player.h * 0.34;
  }

  if (hazard.type === "riftTentacle") {
    if (hazard.age < hazard.fuse) return false;
    const sideX = hazard.side === "left" ? hazard.w / 2 : W - hazard.w / 2;
    return Math.abs(state.player.x - sideX) <= hazard.w * 0.38 + state.player.w * 0.35;
  }

  if (hazard.type === "mothershipCannon") {
    if (hazard.age < hazard.fuse) return false;
    return circlePlayerOverlap(hazard, 0.56);
  }

  if (hazard.type === "mine") return circlePlayerOverlap(hazard, 0.52);
  if (hazard.type === "smallAsteroid") return circlePlayerOverlap(hazard, 0.58);
  if (hazard.type === "largeAsteroid") return circlePlayerOverlap(hazard, 0.62);

  return rectsOverlap(state.player, hazard);
}
function rectsOverlap(a, b) {
  return (
    a.x - a.w / 2 < b.x + b.w / 2 &&
    a.x + a.w / 2 > b.x - b.w / 2 &&
    a.y - a.h / 2 < b.y + b.h / 2 &&
    a.y + a.h / 2 > b.y - b.h / 2
  );
}

function update(dt) {
  const plane = selectedPlane();
  state.time += dt;
  if (state.selectedMode === "campaign") state.levelTime += dt;
  state.flash = Math.max(0, state.flash - dt);
  state.damageNoticeTimer = Math.max(0, state.damageNoticeTimer - dt);
  state.shake = Math.max(0, state.shake - dt);
  state.overdrive = Math.max(0, state.overdrive - dt);
  state.skillCooldown = Math.max(0, state.skillCooldown - dt * state.stats.energyRate);
  state.skillTimer = Math.max(0, state.skillTimer - dt);
  state.skillPulse = Math.max(0, state.skillPulse - dt);
  state.activeLaser = Math.max(0, state.activeLaser - dt);
  state.missileRain = Math.max(0, state.missileRain - dt);
  state.invincible = Math.max(0, state.invincible - dt);
  state.comboTimer = Math.max(0, state.comboTimer - dt);
  if (state.comboTimer <= 0) state.combo = 0;
  state.player.invuln = Math.max(0, state.player.invuln - dt);

  let dx = 0;
  let dy = 0;
  if (keys.has("KeyA")) dx -= 1;
  if (keys.has("KeyD")) dx += 1;
  if (keys.has("KeyW")) dy -= 1;
  if (keys.has("KeyS")) dy += 1;

  if (dx || dy) {
    const len = Math.hypot(dx, dy);
    const focus = keys.has("ShiftLeft") || keys.has("ShiftRight");
    const speed = state.player.speed * (focus ? 0.55 : 1);
    state.player.x += (dx / len) * speed * dt;
    state.player.y += (dy / len) * speed * dt;
  }

  const xPad = Math.max(26, state.player.w / 2 + 6);
  const yTop = Math.max(42, state.player.h / 2 + 10);
  const yBottom = H - Math.max(44, state.player.h / 2 + 8);
  state.player.x = Math.max(xPad, Math.min(W - xPad, state.player.x));
  state.player.y = Math.max(yTop, Math.min(yBottom, state.player.y));

  const shotBoost = state.overdrive > 0 ? 1.45 : 1;
  if (state.time - state.lastShot > plane.shotInterval / (state.stats.fireRate * shotBoost)) {
    shoot();
    state.lastShot = state.time;
  }

  if (state.activeLaser > 0) {
    for (const enemy of state.enemies) {
      if (enemy.dead || enemy.y > state.player.y) continue;
      if (Math.abs(enemy.x - state.player.x) > enemy.w / 2 + 28) continue;
      applyEnemyDamage(enemy, (13 + state.stats.damage * 5) * dt);
      if (enemyConfigs[enemy.id].rank === "boss") updateHud();
      if (enemy.hp <= 0) killEnemy(enemy);
    }
  }

  if (state.missileRain > 0 && Math.random() < dt * 8) {
    const x = 38 + Math.random() * (W - 76);
    addBullet(x, -24, (Math.random() - 0.5) * 40, 340, 9, 20, "#ffd35a", {
      kind: "rain",
      damage: state.stats.damage + 2.4,
      blastRadius: 56,
      turn: 230,
    });
  }

  state.enemyTimer -= dt;
  const bossActive = state.enemies.some((enemy) => enemyConfigs[enemy.id].rank === "boss");
  if (
    state.selectedMode === "campaign" &&
    !currentCampaignLevel().bossId &&
    state.levelKills >= state.levelTarget &&
    levelTimeReached()
  ) {
    completeCampaignLevel();
    updateHud();
    return;
  }
  if (state.selectedMode === "campaign" && state.bossDefeated && levelTimeReached()) {
    completeCampaignLevel();
    updateHud();
    return;
  }
  if (
    state.selectedMode === "campaign" &&
    currentCampaignLevel().bossId &&
    state.levelKills >= state.levelTarget &&
    bossTimeReached() &&
    !state.bossSpawned
  ) {
    spawnBoss();
  } else if (!bossActive && state.enemyTimer <= 0) {
    spawnEnemy();
    state.enemyTimer = nextEnemyDelay();
  }
  spawnChapterHazards(dt);
  spawnStationHazards(dt);
  spawnAlienHazards(dt);
  spawnFinalHazards(dt);

  for (const star of stars) {
    star.y += star.speed * dt;
    if (star.y > H) {
      star.y = -4;
      star.x = Math.random() * W;
    }
  }

  syncOrbitBlades();

  for (const bullet of state.bullets) {
    bullet.age += dt;
    if (bullet.kind === "homing" || bullet.kind === "subMissile" || bullet.kind === "rain") {
      const target = nearestEnemy(bullet.x, bullet.y, 520);
      if (target) {
        const dx = target.x - bullet.x;
        const dy = target.y - bullet.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const speed = Math.max(260, Math.hypot(bullet.vx, bullet.vy));
        const desiredX = (dx / len) * speed;
        const desiredY = (dy / len) * speed;
        const turn = Math.min(1, (bullet.turn || 420) * dt / speed);
        bullet.vx += (desiredX - bullet.vx) * turn;
        bullet.vy += (desiredY - bullet.vy) * turn;
      }
    }
    if (bullet.orbiting) {
      const subLevel = state.weaponLevels.sub || 0;
      const count = Math.max(1, Math.min(7, state.stats.orbitCount + Math.floor(subLevel / 3)));
      const radiusX = 54 + Math.min(28, subLevel * 3);
      const radiusY = 38 + Math.min(20, subLevel * 2);
      const speed = 3.8 + subLevel * 0.12;
      bullet.orbitAngle = state.time * speed + (Math.PI * 2 * bullet.orbitIndex) / count;
      bullet.x = state.player.x + Math.cos(bullet.orbitAngle) * radiusX;
      bullet.y = state.player.y + Math.sin(bullet.orbitAngle) * radiusY;
      bullet.hitCooldown = Math.max(0, (bullet.hitCooldown || 0) - dt);
      bullet.damage = Math.max(1, state.stats.damage * 0.5 + subLevel * 0.14);
      bullet.blastRadius = subLevel >= 5 ? 28 + subLevel * 2 : 0;
    } else {
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
    }
  }
  state.bullets = state.bullets.filter((bullet) => bullet.orbiting || (bullet.y > -Math.max(48, (bullet.h || 24) + 18) && bullet.x > -48 && bullet.x < W + 48));

  for (const bullet of state.enemyBullets) {
    bullet.age += dt;
    if (bullet.kind === "laserWarning") {
      bullet.life -= dt;
    } else if (bullet.kind === "enemyHoming") {
      const aimX = state.player.x - bullet.x;
      const aimY = state.player.y - bullet.y;
      const len = Math.max(1, Math.hypot(aimX, aimY));
      const speed = Math.max(120, Math.hypot(bullet.vx, bullet.vy));
      const desiredX = (aimX / len) * speed;
      const desiredY = (aimY / len) * speed;
      const turn = Math.min(1, (bullet.turn || 220) * dt / speed);
      bullet.vx += (desiredX - bullet.vx) * turn;
      bullet.vy += (desiredY - bullet.vy) * turn;
      bullet.x += bullet.vx * dt;
    } else if (bullet.kind === "wave") {
      bullet.x = bullet.baseX + Math.sin(bullet.age * bullet.freq + bullet.phase) * bullet.amp;
    } else {
      bullet.x += bullet.vx * dt;
    }
    bullet.y += bullet.vy * dt;
  }
  state.enemyBullets = state.enemyBullets.filter(
    (bullet) =>
      (bullet.kind === "laserWarning" ? bullet.life > 0 : bullet.y > -28 && bullet.y < H + 34 && bullet.x > -34 && bullet.x < W + 34) &&
      (!bullet.maxAge || bullet.age <= bullet.maxAge),
  );

  for (const hazard of state.hazards) {
    hazard.age += dt;
    if (hazard.life) hazard.life -= dt;
    hazard.x += hazard.vx * dt + Math.sin(hazard.age * 1.8 + hazard.phase) * 8 * dt;
    hazard.y += hazard.vy * dt;
    if (hazard.type === "mine" && hazard.fuse && hazard.age >= hazard.fuse) {
      hazard.dead = true;
      explode(hazard.x, hazard.y, "#ff8a4a");
      state.shake = Math.max(state.shake, 0.16);
      if (Math.hypot(state.player.x - hazard.x, state.player.y - hazard.y) <= 78 && state.player.invuln <= 0) {
        dealPlayerDamage(hazard.damage, "#ff8a4a", "地雷爆炸");
      }
    }
  }

  state.player.x = Math.max(xPad, Math.min(W - xPad, state.player.x));
  state.player.y = Math.max(yTop, Math.min(yBottom, state.player.y));

  for (const bullet of state.bullets) {
    if (bullet.dead) continue;
    for (const hazard of state.hazards) {
      if (hazard.dead || hazard.indestructible || !rectsOverlap(bullet, hazard)) continue;
      bullet.dead = true;
      hazard.hp -= bullet.damage;
      if (bullet.blastRadius > 0) blastEffect(bullet.x, bullet.y, bullet.blastRadius, bullet.color);
      else explode(bullet.x, bullet.y, bullet.color);
      if (hazard.hp <= 0) {
        hazard.dead = true;
        state.score += hazard.score || 0;
        explode(hazard.x, hazard.y, hazard.trim);
        updateHud();
      }
      break;
    }
  }

  for (const hazard of state.hazards) {
    if (!hazardHitsPlayer(hazard)) continue;
    hazard.dead = true;
    explode(hazard.x, hazard.y, hazard.trim);
    dealPlayerDamage(hazard.damage, hazard.color, hazardDamageSource(hazard));
  }

  state.hazards = state.hazards.filter(
    (hazard) => !hazard.dead && (!hazard.life || hazard.life > 0) && hazard.y < H + 90 && hazard.x > -90 && hazard.x < W + 90,
  );

  for (const pickup of state.pickups) {
    pickup.age += dt;
    const dxToPlayer = state.player.x - pickup.x;
    const dyToPlayer = state.player.y - pickup.y;
    const dist = Math.hypot(dxToPlayer, dyToPlayer);
    if (dist < 132) {
      const pull = (132 - dist) * 4.8;
      pickup.x += (dxToPlayer / Math.max(1, dist)) * pull * dt;
      pickup.y += (dyToPlayer / Math.max(1, dist)) * pull * dt;
    } else {
      pickup.x = pickup.baseX + Math.sin(pickup.age * 3.2) * 12;
      pickup.y += pickup.vy * dt;
    }
    if (rectsOverlap(pickup, state.player)) collectPickup(pickup);
  }
  state.pickups = state.pickups.filter((pickup) => !pickup.dead && pickup.y < H + 40);

  for (const enemy of state.enemies) {
    const config = enemyConfigs[enemy.id];
    enemy.age += dt;
    enemy.exposed = Math.max(0, (enemy.exposed || 0) - dt);
    enemy.reveal = Math.max(0, (enemy.reveal || 0) - dt);
    enemy.illusionTimer = Math.max(0, (enemy.illusionTimer || 0) - dt);
    enemy.y += enemy.vy * dt;

    if (config.move === "hover") {
      enemy.x = enemy.spawnX + Math.sin(enemy.age * 1.7 + enemy.phase) * enemy.drift;
      if (enemy.y > 170) enemy.vy *= 0.985;
    } else if (config.move === "dive") {
      enemy.x += Math.sin(enemy.age * 4.2 + enemy.phase) * enemy.drift * dt;
      if (enemy.age > 2.2) enemy.vy += 18 * dt;
    } else if (config.move === "swarm") {
      enemy.x = enemy.spawnX + Math.sin(enemy.age * 4.8 + enemy.phase) * enemy.drift;
    } else if (config.move === "alienBug") {
      enemy.x =
        enemy.spawnX +
        Math.sin(enemy.age * 3.4 + enemy.phase) * enemy.drift +
        Math.sin(enemy.age * 6.1 + enemy.phase * 0.7) * 18;
      enemy.vy += Math.sin(enemy.age * 4.2 + enemy.phase) * 9 * dt;
    } else if (config.move === "rush") {
      if (!enemy.locked && enemy.age > 0.48) {
        enemy.locked = true;
        enemy.targetX = state.player.x;
        enemy.targetY = state.player.y;
        const aimX = enemy.targetX - enemy.x;
        const aimY = enemy.targetY - enemy.y;
        const len = Math.max(1, Math.hypot(aimX, aimY));
        enemy.vx = enemyMoveSpeed((aimX / len) * 245);
        enemy.vy = enemyMoveSpeed((aimY / len) * 245);
      }
      if (enemy.locked) enemy.x += enemy.vx * dt;
    } else if (config.move === "support") {
      enemy.x = enemy.spawnX + Math.sin(enemy.age * 1.8 + enemy.phase) * enemy.drift;
      if (enemy.y > 210) enemy.vy *= 0.988;
    } else if (config.move === "wraith") {
      enemy.x = enemy.spawnX + Math.sin(enemy.age * 3.5 + enemy.phase) * enemy.drift;
      enemy.vy += Math.sin(enemy.age * 2.6 + enemy.phase) * 6 * dt;
    } else if (config.move === "orbit") {
      enemy.x = enemy.spawnX + Math.sin(enemy.age * 1.25 + enemy.phase) * enemy.drift;
      if (enemy.y > 190) enemy.vy *= 0.992;
    } else if (config.move === "sweep") {
      enemy.x += enemy.vx * dt;
      enemy.y += Math.sin(enemy.age * 5.2 + enemy.phase) * 18 * dt;
    } else if (config.move === "boss") {
      const bossStopY = 220;
      if (enemy.y < bossStopY) {
        enemy.vy = enemyMoveSpeed(config.speed);
      } else {
        enemy.vy = 0;
        enemy.y = bossStopY + Math.sin(enemy.age * 0.9) * 10;
      }
      enemy.x = W / 2 + Math.sin(enemy.age * 0.72 + enemy.phase) * enemy.drift;
    } else {
      enemy.x += Math.sin(enemy.age * 3.2 + enemy.phase) * enemy.drift * dt;
    }

    if (config.move === "sweep") {
      if (enemy.x < -130 || enemy.x > W + 130 || enemy.y > H + 80) enemy.dead = true;
    } else {
      enemy.x = Math.max(enemy.w / 2 + 8, Math.min(W - enemy.w / 2 - 8, enemy.x));
    }
    if (enemy.dead) continue;
    if (enemy.id === "repairDrone") {
      for (const ally of state.enemies) {
        if (ally === enemy || ally.dead || ally.hp >= ally.maxHp) continue;
        if (Math.hypot(ally.x - enemy.x, ally.y - enemy.y) <= 150) {
          ally.hp = Math.min(ally.maxHp, ally.hp + 2.8 * dt);
          if (Math.floor(state.time * 10) % 5 === 0) explode(ally.x, ally.y, "#9dff6a");
        }
      }
    }
    if (enemy.id === "commandAircraft") {
      for (const ally of state.enemies) {
        if (ally === enemy || ally.dead || enemyConfigs[ally.id].rank === "boss") continue;
        if (Math.hypot(ally.x - enemy.x, ally.y - enemy.y) <= 165) {
          ally.fireCooldown -= dt * 0.38;
          if (ally.y < H * 0.72) ally.vy += 8 * dt;
        }
      }
    }
    if (enemy.id === "blackHoleDrone" || enemy.id === "starcoreGuard") {
      const pullX = enemy.x - state.player.x;
      const pullY = enemy.y - state.player.y;
      const distance = Math.hypot(pullX, pullY);
      const pullRange = enemy.id === "starcoreGuard" ? 190 : 230;
      const pullScale = enemy.id === "starcoreGuard" ? 0.36 : 0.58;
      if (distance > 1 && distance < pullRange && state.player.invuln <= 0) {
        const force = (pullRange - distance) * pullScale;
        state.player.x += (pullX / distance) * force * dt;
        state.player.y += (pullY / distance) * force * 0.45 * dt;
      }
    }
    if (enemy.id === "hiveIncubator" && enemy.age > 1 && Math.floor((enemy.age - dt) / 2.4) !== Math.floor(enemy.age / 2.4)) {
      for (let i = 0; i < 2; i += 1) {
        spawnFragmentEnemy(enemy.x, enemy.y + 30, (i === 0 ? -1 : 1) * (28 + Math.random() * 18));
        const spawned = state.enemies[state.enemies.length - 1];
        spawned.id = "alienBug";
        spawned.w = enemyConfigs.alienBug.w;
        spawned.h = enemyConfigs.alienBug.h;
        spawned.hp = enemyConfigs.alienBug.hp;
        spawned.maxHp = enemyConfigs.alienBug.hp;
        spawned.vy = enemyMoveSpeed(enemyConfigs.alienBug.speed + 32);
        spawned.drift = enemyConfigs.alienBug.drift;
        spawned.fireRate = enemyConfigs.alienBug.fireRate;
      }
    }
    enemy.fireCooldown -= dt;
    if (enemy.y > 12 && enemy.y < H * 0.72 && enemy.fireCooldown <= 0) {
      enemyFire(enemy);
      const bossRatio = config.rank === "boss" ? enemy.hp / enemy.maxHp : 1;
      const phaseBonus = config.rank === "boss" ? (bossRatio < 0.33 ? -0.18 : bossRatio < 0.66 ? -0.1 : 0) : 0;
      enemy.fireCooldown = Math.max(config.rank === "boss" ? 0.82 : 0.46, enemy.fireRate + phaseBonus + Math.random() * 0.55);
    }
  }

  for (const bullet of state.bullets) {
    if (bullet.dead) continue;
    for (const enemy of state.enemies) {
      if (enemy.dead || !rectsOverlap(bullet, enemy)) continue;
      if (bullet.orbiting && bullet.hitCooldown > 0) continue;
      if (bullet.orbiting) {
        bullet.hitCooldown = 0.28;
      } else if (bullet.pierce > 0) {
        bullet.pierce -= 1;
      } else {
        bullet.dead = true;
      }
      if (enemy.id === "bulletAbsorber" && !(enemy.exposed > 0)) {
        bullet.dead = true;
        enemy.absorb = (enemy.absorb || 0) + bullet.damage;
        explode(bullet.x, bullet.y, "#d46bff");
        if (enemy.absorb >= 10) {
          enemy.absorb = 0;
          enemy.exposed = 1.25;
          fireRing(enemy, 14, 126, "#d46bff", 9);
          state.shake = Math.max(state.shake, 0.08);
        }
        break;
      }
      const shieldedByTransport =
        enemy.id !== "barrierTransport" &&
        enemy.id !== "shieldGenerator" &&
        state.enemies.some(
          (ally) =>
            (ally.id === "barrierTransport" || ally.id === "shieldGenerator") &&
            !ally.dead &&
            Math.hypot(ally.x - enemy.x, ally.y - enemy.y) <= (ally.id === "shieldGenerator" ? 172 : 155),
        );
      const reflectedArmor = enemy.id === "reflectorArmor" && !(enemy.exposed > 0);
      const bulletDamage = bullet.damage * (shieldedByTransport ? 0.45 : 1) * (reflectedArmor ? 0.32 : 1);
      applyEnemyDamage(enemy, bulletDamage);
      if (bullet.blastRadius > 0) blastEffect(bullet.x, bullet.y, bullet.blastRadius, bullet.color);
      else explode(bullet.x, bullet.y, bullet.color);
      if (state.stats.leech > 0 && Math.random() < 0.22) {
        state.hp = Math.min(state.maxHp, state.hp + bulletDamage * state.stats.leech);
      }
      if (bullet.blastRadius > 0) {
        for (const splash of state.enemies) {
          if (splash === enemy || splash.dead) continue;
          const distance = Math.hypot(splash.x - bullet.x, splash.y - bullet.y);
          if (distance <= bullet.blastRadius) {
            applyEnemyDamage(splash, bulletDamage * 0.48);
            explode(splash.x, splash.y, bullet.color);
            if (splash.hp <= 0) killEnemy(splash);
          }
        }
      }
      if (state.stats.chain > 0) {
        let chained = 0;
        for (const target of state.enemies) {
          if (target === enemy || target.dead) continue;
          if (Math.hypot(target.x - enemy.x, target.y - enemy.y) > 145) continue;
          applyEnemyDamage(target, bulletDamage * 0.36);
          explode(target.x, target.y, "#47f0ff");
          chained += 1;
          if (target.hp <= 0) killEnemy(target);
          if (chained >= state.stats.chain) break;
        }
      }
      if (state.stats.split > 0 && bullet.kind !== "split") {
        for (let i = 0; i < state.stats.split; i += 1) {
          const side = i % 2 === 0 ? -1 : 1;
          addBullet(bullet.x, bullet.y, side * (120 + i * 28), -360, 4, 12, bullet.color, {
            kind: "split",
            damage: Math.max(1, bulletDamage * 0.38),
          });
        }
      }
      if (enemyConfigs[enemy.id].rank === "boss") updateHud();
      if (enemy.hp <= 0) {
        killEnemy(enemy);
        updateHud();
      }
      break;
    }
  }

  state.bullets = state.bullets.filter((bullet) => !bullet.dead);

  for (const bullet of state.enemyBullets) {
    if (bullet.kind === "laserWarning" && bullet.age < bullet.warningTime) continue;
    if (state.player.invuln > 0 || bullet.dead || !rectsOverlap(bullet, state.player)) continue;
    bullet.dead = true;
    dealPlayerDamage(bullet.damage, bullet.color, bullet.kind === "laserWarning" ? "激光束" : bullet.kind === "enemyHoming" ? "追踪弹" : "敌方子弹");
  }
  state.enemyBullets = state.enemyBullets.filter((bullet) => !bullet.dead);

  for (const enemy of state.enemies) {
    if (enemy.dead) continue;
    if (enemy.y > H + 48) {
      enemy.dead = true;
      continue;
    }

    if (state.player.invuln <= 0 && rectsOverlap(state.player, enemy)) {
      const rank = enemyConfigs[enemy.id].rank;
      if (rank !== "boss") enemy.dead = true;
      dealPlayerDamage(rank === "boss" ? 28 : rank === "elite" ? 18 : enemy.id === "gunship" ? 16 : enemy.id === "striker" ? 12 : 10, enemyConfigs[enemy.id].trim || "#ff5b65", rank === "boss" ? "Boss碰撞" : rank === "elite" ? "精英碰撞" : "敌机碰撞");
    }
  }

  state.enemies = state.enemies.filter((enemy) => !enemy.dead);

  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
    particle.vx *= 0.96;
    particle.vy *= 0.96;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
}

function drawPlayerBullet(bullet) {
  const pulse = 0.72 + Math.sin((state.time + bullet.age) * 18) * 0.12;

  if (bullet.kind === "laser") {
    ctx.save();
    ctx.globalAlpha = 0.38 * pulse;
    px(bullet.x - bullet.w * 1.6, bullet.y - bullet.h / 2, bullet.w * 3.2, bullet.h, bullet.color);
    ctx.globalAlpha = 0.82;
    px(bullet.x - bullet.w / 2, bullet.y - bullet.h / 2, bullet.w, bullet.h, bullet.color);
    ctx.globalAlpha = 0.95;
    px(bullet.x - 2, bullet.y - bullet.h / 2, 4, bullet.h, "#f8f3cf");
    ctx.restore();
    return;
  }

  if (bullet.kind === "rail") {
    ctx.save();
    ctx.globalAlpha = 0.42;
    px(bullet.x - bullet.w * 1.4, bullet.y - bullet.h / 2, bullet.w * 2.8, bullet.h, "#47f0ff");
    ctx.globalAlpha = 1;
    px(bullet.x - bullet.w / 2, bullet.y - bullet.h / 2, bullet.w, bullet.h, bullet.color);
    px(bullet.x - 2, bullet.y - bullet.h / 2 - 8, 4, bullet.h + 16, "#f8f3cf");
    px(bullet.x - bullet.w, bullet.y + bullet.h / 2 - 10, bullet.w * 2, 5, "#ffd35a");
    ctx.restore();
    return;
  }

  if (bullet.kind === "plasma") {
    const r = bullet.w / 2;
    ctx.save();
    ctx.globalAlpha = 0.28 * pulse;
    px(bullet.x - r * 1.8, bullet.y - r * 1.8, r * 3.6, r * 3.6, bullet.color);
    ctx.globalAlpha = 0.92;
    px(bullet.x - r, bullet.y - r, bullet.w, bullet.h, bullet.color);
    px(bullet.x - r * 0.55, bullet.y - r * 0.55, r * 1.1, r * 1.1, "#f8f3cf");
    px(bullet.x - 3, bullet.y - r - 8, 6, 8, "#47f0ff");
    ctx.restore();
    return;
  }

  if (bullet.kind === "homing" || bullet.kind === "subMissile") {
    ctx.save();
    px(bullet.x - bullet.w / 2, bullet.y - bullet.h / 2, bullet.w, bullet.h, bullet.color);
    px(bullet.x - 2, bullet.y - bullet.h / 2 + 3, 4, bullet.h - 6, "#f8f3cf");
    px(bullet.x - 3, bullet.y + bullet.h / 2, 6, 8 + Math.sin(state.time * 22 + bullet.age) * 2, "#ff8a4a");
    ctx.restore();
    return;
  }

  if (bullet.kind === "dronePulse") {
    ctx.save();
    ctx.globalAlpha = 0.36;
    px(bullet.x - bullet.w * 1.8, bullet.y - bullet.h / 2, bullet.w * 3.6, bullet.h, "#9dff6a");
    ctx.globalAlpha = 1;
    px(bullet.x - bullet.w / 2, bullet.y - bullet.h / 2, bullet.w, bullet.h, bullet.color);
    px(bullet.x - 1, bullet.y - bullet.h / 2 + 2, 2, bullet.h - 4, "#f8f3cf");
    ctx.restore();
    return;
  }

  if (bullet.kind === "orbitBlade") {
    const r = bullet.w / 2;
    ctx.save();
    ctx.globalAlpha = 0.42 * pulse;
    px(bullet.x - r * 1.7, bullet.y - r * 1.7, r * 3.4, r * 3.4, bullet.color);
    ctx.globalAlpha = 0.94;
    px(bullet.x - r, bullet.y - 2, bullet.w, 4, "#f8f3cf");
    px(bullet.x - 2, bullet.y - r, 4, bullet.h, bullet.color);
    px(bullet.x - r * 0.55, bullet.y - r * 0.55, r * 1.1, r * 1.1, "#47f0ff");
    ctx.restore();
    return;
  }
  if (bullet.kind === "spreadShot") {
    px(bullet.x - bullet.w / 2, bullet.y - bullet.h / 2, bullet.w, bullet.h, bullet.color);
    px(bullet.x - 1, bullet.y - bullet.h / 2 + 2, 2, bullet.h - 4, "#f8f3cf");
    return;
  }

  px(bullet.x - bullet.w / 2, bullet.y - bullet.h / 2, bullet.w, bullet.h, "#f8f3cf");
  px(bullet.x - Math.max(2, bullet.w * 0.35), bullet.y - bullet.h / 2 + 3, Math.max(4, bullet.w * 0.7), bullet.h - 6, bullet.color);
}
function px(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawFallbackBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, "#071126");
  gradient.addColorStop(0.5, "#101944");
  gradient.addColorStop(1, "#050715");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
}

function drawScrollingLayer(layer) {
  if (!layer.image.complete || layer.image.naturalWidth === 0) return false;

  const y = (state.time * layer.speed) % H;
  ctx.save();
  ctx.globalAlpha = layer.alpha;
  ctx.globalCompositeOperation = layer.blend;
  ctx.drawImage(layer.image, 0, y, W, H);
  ctx.drawImage(layer.image, 0, y - H, W, H);
  ctx.restore();
  return true;
}

function drawBackground() {
  const farReady = drawScrollingLayer(backgroundLayers[0]);
  if (!farReady) drawFallbackBackground();
  drawScrollingLayer(backgroundLayers[1]);
  drawScrollingLayer(backgroundLayers[2]);

  for (const star of stars) {
    ctx.globalAlpha = star.alpha;
    px(star.x, star.y, star.size, star.size, star.color);
  }
  ctx.globalAlpha = 1;
}

function drawFallbackPlayer() {
  const p = state.player;
  const plane = selectedPlane();
  const main = plane.mainWeapon === "missile" ? "#ffd35a" : plane.mainWeapon === "laser" ? "#47f0ff" : "#9dff6a";
  if (p.invuln > 0 && Math.floor(state.time * 14) % 2 === 0) ctx.globalAlpha = 0.55;
  px(p.x - 4, p.y - 30, 8, 10, "#f8f3cf");
  px(p.x - 10, p.y - 22, 20, 28, main);
  px(p.x - 5, p.y - 18, 10, 20, "#1b5d91");
  px(p.x - 26, p.y - 4, 18, 20, main);
  px(p.x + 8, p.y - 4, 18, 20, main);
  px(p.x - 18, p.y + 12, 10, 20, "#f8f3cf");
  px(p.x + 8, p.y + 12, 10, 20, "#f8f3cf");
  px(p.x - 12, p.y + 28, 8, 10, "#ff8a4a");
  px(p.x + 4, p.y + 28, 8, 10, "#ff8a4a");
  ctx.globalAlpha = 1;
}

function drawPlayer() {
  const p = state.player;
  const plane = selectedPlane();
  const image = planeImages[state.selectedPlaneId];

  if (!image.complete || image.naturalWidth === 0) {
    drawFallbackPlayer();
    return;
  }

  const frameCount = 4;
  const frame = Math.floor(state.time * 10) % frameCount;
  const frameW = image.naturalWidth / frameCount;
  const frameH = image.naturalHeight;
  const drawX = p.x - plane.drawW / 2;
  const drawY = p.y - plane.drawH / 2;

  if (p.invuln > 0 && Math.floor(state.time * 14) % 2 === 0) ctx.globalAlpha = 0.55;
  ctx.drawImage(image, frame * frameW, 0, frameW, frameH, drawX, drawY, plane.drawW, plane.drawH);
  ctx.globalAlpha = 1;

  if (state.shield > 0 || state.invincible > 0) {
    ctx.save();
    ctx.globalAlpha = 0.42 + Math.sin(state.time * 8) * 0.08;
    ctx.strokeStyle = state.invincible > 0 ? "#ffd35a" : "#47f0ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(34, plane.drawW * 0.42), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (keys.has("ShiftLeft") || keys.has("ShiftRight")) {
    px(p.x - 3, p.y - 3, 6, 6, "#f8f3cf");
    px(p.x - 1, p.y - 1, 2, 2, "#ff5b65");
  }
}

function drawFallbackEnemy(enemy) {
  const config = enemyConfigs[enemy.id];
  const hurt = enemy.hp < enemy.maxHp && Math.floor(state.time * 18) % 2 === 0;
  const main = hurt ? "#f8f3cf" : config.color;
  const trim = config.trim;

  if (enemy.id === "gunship") {
    px(enemy.x - 6, enemy.y - 28, 12, 16, trim);
    px(enemy.x - 23, enemy.y - 18, 46, 34, main);
    px(enemy.x - 40, enemy.y - 4, 20, 20, main);
    px(enemy.x + 20, enemy.y - 4, 20, 20, main);
    px(enemy.x - 17, enemy.y + 12, 10, 20, "#3b2c33");
    px(enemy.x + 7, enemy.y + 12, 10, 20, "#3b2c33");
    px(enemy.x - 26, enemy.y - 24, 8, 18, trim);
    px(enemy.x + 18, enemy.y - 24, 8, 18, trim);
    return;
  }

  if (enemy.id === "striker") {
    px(enemy.x - 5, enemy.y - 22, 10, 18, trim);
    px(enemy.x - 16, enemy.y - 10, 32, 28, main);
    px(enemy.x - 32, enemy.y - 2, 18, 14, main);
    px(enemy.x + 14, enemy.y - 2, 18, 14, main);
    px(enemy.x - 8, enemy.y + 14, 16, 13, "#36192b");
    px(enemy.x - 22, enemy.y - 14, 7, 12, "#ff8a4a");
    px(enemy.x + 15, enemy.y - 14, 7, 12, "#ff8a4a");
    return;
  }

  px(enemy.x - 4, enemy.y - 19, 8, 14, trim);
  px(enemy.x - 13, enemy.y - 8, 26, 24, main);
  px(enemy.x - 24, enemy.y - 1, 14, 13, main);
  px(enemy.x + 10, enemy.y - 1, 14, 13, main);
  px(enemy.x - 6, enemy.y + 13, 12, 11, "#36192b");
}

function drawEnemy(enemy) {
  const config = enemyConfigs[enemy.id];
  const image = enemyImages[enemy.id];

  if (!image || !image.complete || image.naturalWidth === 0) {
    drawFallbackEnemy(enemy);
    return;
  }

  const frameCount = 4;
  const frame = Math.floor((state.time * 8 + enemy.phase) % frameCount);
  const frameW = image.naturalWidth / frameCount;
  const frameH = image.naturalHeight;
  const hurt = enemy.hp < enemy.maxHp && Math.floor(state.time * 18) % 2 === 0;
  let alpha = hurt ? 0.62 : 1;
  if (enemy.id === "stealthFighter" && !(enemy.reveal > 0)) alpha = Math.min(alpha, 0.34 + Math.sin(state.time * 9) * 0.08);
  if (enemy.id === "eliteReaper" && !(enemy.reveal > 0)) alpha = Math.min(alpha, 0.72);
  if (enemy.id === "hologramProjector" && enemy.illusionTimer > 0) alpha = Math.min(alpha, 0.82);

  ctx.globalAlpha = alpha;
  ctx.drawImage(
    image,
    frame * frameW,
    0,
    frameW,
    frameH,
    enemy.x - config.drawW / 2,
    enemy.y - config.drawH / 2,
    config.drawW,
    config.drawH,
  );
  ctx.globalAlpha = 1;

  if (enemy.id === "hologramProjector" && enemy.illusionTimer > 0) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.drawImage(image, frame * frameW, 0, frameW, frameH, enemy.x - config.drawW / 2 - 24, enemy.y - config.drawH / 2 + 10, config.drawW, config.drawH);
    ctx.drawImage(image, frame * frameW, 0, frameW, frameH, enemy.x - config.drawW / 2 + 24, enemy.y - config.drawH / 2 + 10, config.drawW, config.drawH);
    ctx.restore();
  }

  if (config.rank) {
    const isBoss = config.rank === "boss";
    const barW = isBoss ? 260 : 54;
    const barH = isBoss ? 12 : 5;
    const y = enemy.y - config.drawH / 2 - (isBoss ? 22 : 10);
    const ratio = Math.max(0, enemy.hp / enemy.maxHp);
    px(enemy.x - barW / 2 - 3, y - 3, barW + 6, barH + 6, "rgba(5, 8, 22, 0.88)");
    px(enemy.x - barW / 2, y, barW, barH, "rgba(72, 18, 34, 0.92)");
    px(enemy.x - barW / 2, y, barW * ratio, barH, isBoss ? "#ff5b65" : "#ffd35a");
    if (isBoss) {
      px(enemy.x - barW / 2, y + 2, barW * ratio, 3, "rgba(248, 243, 207, 0.38)");
    }
  }

  if (enemy.id === "barrierTransport") {
    ctx.save();
    ctx.globalAlpha = 0.22 + Math.sin(state.time * 5) * 0.05;
    ctx.strokeStyle = "#47f0ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, 155, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (enemy.id === "shieldGenerator") {
    ctx.save();
    ctx.globalAlpha = 0.2 + Math.sin(state.time * 6) * 0.05;
    ctx.strokeStyle = "#47f0ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, 172, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (enemy.id === "commandAircraft") {
    ctx.save();
    ctx.globalAlpha = 0.18 + Math.sin(state.time * 7) * 0.04;
    ctx.strokeStyle = "#ff5b65";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, 165, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  if (enemy.id === "reflectorArmor") {
    ctx.save();
    ctx.globalAlpha = enemy.exposed > 0 ? 0.78 : 0.32;
    ctx.strokeStyle = enemy.exposed > 0 ? "#47f0ff" : "#f8f3cf";
    ctx.lineWidth = enemy.exposed > 0 ? 3 : 2;
    ctx.strokeRect(enemy.x - config.w / 2 - 6, enemy.y - config.h / 2 - 6, config.w + 12, config.h + 12);
    ctx.restore();
  }

  if (enemy.id === "blackHoleDrone" || enemy.id === "starcoreGuard") {
    ctx.save();
    ctx.globalAlpha = 0.18 + Math.sin(state.time * 6) * 0.04;
    ctx.strokeStyle = enemy.id === "starcoreGuard" ? "#ffd35a" : "#d46bff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.id === "starcoreGuard" ? 190 : 230, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (enemy.id === "bulletAbsorber") {
    ctx.save();
    ctx.globalAlpha = enemy.exposed > 0 ? 0.62 : 0.2 + Math.min(0.3, (enemy.absorb || 0) * 0.025);
    ctx.strokeStyle = enemy.exposed > 0 ? "#ffd35a" : "#d46bff";
    ctx.lineWidth = enemy.exposed > 0 ? 4 : 2;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, 46 + Math.sin(state.time * 8) * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawHazard(hazard) {
  if (hazard.type === "mothershipCannon") {
    const armed = hazard.age >= hazard.fuse;
    ctx.save();
    ctx.globalAlpha = armed ? 0.78 : 0.32 + Math.sin(state.time * 18) * 0.1;
    ctx.strokeStyle = armed ? "#ffd35a" : "#ff5b65";
    ctx.lineWidth = armed ? 5 : 3;
    ctx.beginPath();
    ctx.arc(hazard.x, hazard.y, armed ? 56 : 48, 0, Math.PI * 2);
    ctx.stroke();
    px(hazard.x - 5, hazard.y - 60, 10, 120, armed ? "#ffd35a" : "#ff5b65");
    px(hazard.x - 60, hazard.y - 5, 120, 10, armed ? "#ffd35a" : "#ff5b65");
    ctx.restore();
    return;
  }

  if (hazard.type === "starRing") {
    const leftW = Math.max(0, hazard.gapX - hazard.gapW / 2);
    const rightX = Math.min(W, hazard.gapX + hazard.gapW / 2);
    const rightW = Math.max(0, W - rightX);
    const pulse = 0.62 + Math.sin(state.time * 12 + hazard.phase) * 0.13;
    ctx.save();
    ctx.globalAlpha = pulse;
    px(0, hazard.y - hazard.h / 2, leftW, hazard.h, hazard.color);
    px(rightX, hazard.y - hazard.h / 2, rightW, hazard.h, hazard.color);
    ctx.globalAlpha = 0.86;
    for (let x = 0; x < W; x += 34) {
      if (x > hazard.gapX - hazard.gapW / 2 && x < hazard.gapX + hazard.gapW / 2) continue;
      px(x, hazard.y - 5, 18, 10, hazard.trim);
    }
    ctx.restore();
    return;
  }

  if (hazard.type === "riftTentacle") {
    const armed = hazard.age >= hazard.fuse;
    const sideX = hazard.side === "left" ? 0 : W - hazard.w;
    ctx.save();
    ctx.globalAlpha = armed ? 0.78 : 0.28 + Math.sin(state.time * 18) * 0.08;
    px(sideX, 0, hazard.w, H, armed ? hazard.color : "#ff5b65");
    ctx.globalAlpha = armed ? 0.92 : 0.46;
    const teeth = 18;
    for (let i = 0; i < teeth; i += 1) {
      const y = i * (H / teeth) + Math.sin(state.time * 9 + i) * 6;
      const clawW = armed ? 34 : 12;
      const x = hazard.side === "left" ? hazard.w - clawW : W - hazard.w;
      px(x, y, clawW, 8, hazard.trim);
    }
    ctx.restore();
    return;
  }

  if (hazard.type === "energyWall") {
    const leftW = Math.max(0, hazard.gapX - hazard.gapW / 2);
    const rightX = Math.min(W, hazard.gapX + hazard.gapW / 2);
    const rightW = Math.max(0, W - rightX);
    const pulse = 0.58 + Math.sin(state.time * 10 + hazard.phase) * 0.12;
    ctx.save();
    ctx.globalAlpha = pulse;
    px(0, hazard.y - hazard.h / 2, leftW, hazard.h, hazard.color);
    px(rightX, hazard.y - hazard.h / 2, rightW, hazard.h, hazard.color);
    ctx.globalAlpha = 0.9;
    px(0, hazard.y - 3, leftW, 6, "#f8f3cf");
    px(rightX, hazard.y - 3, rightW, 6, "#f8f3cf");
    ctx.restore();
    return;
  }

  if (hazard.type === "mine") {
    const armed = hazard.fuse && hazard.age > hazard.fuse * 0.62;
    const blink = armed && Math.floor(state.time * 10) % 2 === 0;
    const color = blink ? "#f8f3cf" : hazard.color;
    px(hazard.x - 14, hazard.y - 14, 28, 28, "rgba(5, 8, 22, 0.72)");
    px(hazard.x - 9, hazard.y - 9, 18, 18, color);
    px(hazard.x - 3, hazard.y - 17, 6, 34, hazard.trim);
    px(hazard.x - 17, hazard.y - 3, 34, 6, hazard.trim);
    return;
  }

  const r = hazard.w / 2;
  const chunks = hazard.type === "largeAsteroid" ? 9 : 6;
  for (let i = 0; i < chunks; i += 1) {
    const angle = (Math.PI * 2 * i) / chunks + hazard.phase;
    const size = hazard.type === "largeAsteroid" ? 18 + (i % 3) * 5 : 10 + (i % 2) * 4;
    const pxX = hazard.x + Math.cos(angle) * r * 0.38 - size / 2;
    const pxY = hazard.y + Math.sin(angle) * r * 0.38 - size / 2;
    px(pxX, pxY, size, size, i % 2 === 0 ? hazard.color : hazard.trim);
  }
  px(hazard.x - r * 0.42, hazard.y - r * 0.28, r * 0.84, r * 0.62, hazard.color);
}

function drawPickup(pickup) {
  const config = pickupConfigs[pickup.type];
  const pulse = Math.sin((state.time + pickup.age) * 8) * 2;
  px(pickup.x - 12 - pulse / 2, pickup.y - 12 - pulse / 2, 24 + pulse, 24 + pulse, "rgba(5, 8, 22, 0.72)");
  px(pickup.x - 9, pickup.y - 9, 18, 18, config.color);
  px(pickup.x - 5, pickup.y - 5, 10, 10, config.trim);
  ctx.fillStyle = "#050816";
  ctx.font = "700 14px 'Courier New', Consolas, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(config.label, pickup.x, pickup.y + 1);
}

function drawStatusBadges() {
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = "700 17px 'Microsoft YaHei', SimHei, 'Courier New', monospace";

  let y = 18;
  const plane = selectedPlane();
  const drawBadge = (label, value, color, width = 196) => {
    ctx.fillStyle = "rgba(5, 8, 22, 0.72)";
    ctx.fillRect(14, y, width, 30);
    ctx.fillStyle = color;
    ctx.fillText(label, 26, y + 15);
    ctx.fillStyle = "#f8f3cf";
    ctx.fillText(value, 92, y + 15);
    y += 36;
  };

  drawBadge("技能", `${plane.skillName} ${state.skillCooldown <= 0 ? "就绪" : Math.ceil(state.skillCooldown) + "s"}`, state.skillCooldown <= 0 ? "#9dff6a" : "#82a6ce", 230);
  drawBadge("主武器", `${currentMainWeaponName()} Lv.${state.weaponLevels.main || 1}`, "#47f0ff", 190);
  if ((state.weaponLevels.sub || 0) > 0) drawBadge("副武器", `Lv.${state.weaponLevels.sub}`, "#ffd35a", 142);

  if (state.combo >= 2) drawBadge("连击", `x${state.combo}`, "#ffd35a", 142);
  if (state.overdrive > 0) drawBadge("超载", `${Math.ceil(state.overdrive)}s`, "#47f0ff", 142);
  if (state.shield > 0) drawBadge("护盾", String(state.shield), "#9dff6a", 126);

  if (state.damageNoticeTimer > 0 && state.damageNotice) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd35a";
    ctx.font = "800 22px 'Microsoft YaHei', SimHei, sans-serif";
    ctx.fillText(`受到伤害：${state.damageNotice}`, W / 2, H - 86);
  }
  if (state.hp / state.maxHp <= 0.3 && Math.floor(state.time * 5) % 2 === 0) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#ff5b65";
    ctx.font = "800 26px 'Microsoft YaHei', SimHei, sans-serif";
    ctx.fillText("警告", W / 2, H - 54);
  }
  ctx.restore();
}

function draw() {
  ctx.save();
  if (state.shake > 0) {
    const mag = state.shake * 18;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  drawBackground();

  for (const hazard of state.hazards) drawHazard(hazard);

  if (state.activeLaser > 0) {
    ctx.save();
    ctx.globalAlpha = 0.55 + Math.sin(state.time * 24) * 0.15;
    px(state.player.x - 12, 0, 24, state.player.y, "#47f0ff");
    px(state.player.x - 4, 0, 8, state.player.y, "#f8f3cf");
    ctx.restore();
  }

  for (const bullet of state.bullets) {
    drawPlayerBullet(bullet);
  }

  for (const enemy of state.enemies) drawEnemy(enemy);
  for (const pickup of state.pickups) drawPickup(pickup);
  drawPlayer();

  for (const bullet of state.enemyBullets) {
    if (bullet.kind === "laserWarning") {
      const armed = bullet.age >= bullet.warningTime;
      ctx.save();
      ctx.globalAlpha = armed ? 0.72 : 0.28 + Math.sin(state.time * 22) * 0.08;
      px(bullet.x - (armed ? 8 : 2), 0, armed ? 16 : 4, H, armed ? bullet.color : "#ff5b65");
      if (armed) {
        ctx.globalAlpha = 0.9;
        px(bullet.x - 2, 0, 4, H, "#f8f3cf");
      }
      ctx.restore();
      continue;
    }
    px(bullet.x - bullet.w / 2, bullet.y - bullet.h / 2, bullet.w, bullet.h, bullet.color);
    px(bullet.x - 2, bullet.y - bullet.h / 2 + 2, 4, bullet.h - 4, "#f8f3cf");
  }

  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    px(particle.x, particle.y, particle.size, particle.size, particle.color);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  drawStatusBadges();

  if (state.flash > 0) {
    ctx.fillStyle = "rgba(255, 91, 101, 0.22)";
    ctx.fillRect(0, 0, W, H);
  }
}

function loop(now = 0) {
  const dt = Math.min(0.033, (now - lastFrame) / 1000 || 0);
  lastFrame = now;
  if (state.running) update(dt);
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (event) => {
  if (["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight"].includes(event.code)) {
    keys.add(event.code);
    event.preventDefault();
  }

  if (event.code === "KeyJ") {
    useActiveSkill();
    event.preventDefault();
  }

  if (event.code === "KeyR") resetGame();
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
});

for (const card of planeCards) {
  card.addEventListener("click", () => setSelectedPlane(card.dataset.plane));
}

for (const card of modeCards) {
  card.addEventListener("click", () => setSelectedMode(card.dataset.mode));
}

renderStageCards();

for (const card of stageCards) {
  card.addEventListener("click", () => setSelectedStage(Number(card.dataset.stage)));
}

startButton.addEventListener("click", resetGame);
restartButton.addEventListener("click", resetGame);
missionButton.addEventListener("click", continueCampaign);

setSelectedMode("endless");
setSelectedStage(0);
setSelectedPlane("assault");
draw();
updateHud();
requestAnimationFrame(loop);
