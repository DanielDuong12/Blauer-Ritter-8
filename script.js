// === CONFIG ===
const FRAME_W = 400; // width of one sprite frame in px
const KNIGHT_WALK_FRAMES = 8;
const KNIGHT_RUN_FRAMES = 7;
const KNIGHT_ATTACK_FRAMES = 4;

const SPEED_WALK = 240;
const SPEED_SPRINT = 480;
const ENEMY_SPEED = 260;
const ENEMY_FRAME_COUNT = 7;
const ENEMY_SPAWN_INTERVAL = 20000;
const ENEMY_MAX = 8;

const ATTACK_DURATION = 400;
const ATTACK_ACTIVE_START = 140;
const ATTACK_ACTIVE_END = 320;
const HITBOX_W = 120;
const HITBOX_H = 160;

// === STATE ===
let left = 100;
let bottom = 250;
let vx = 0, vy = 0;
let facing = 1;
let attacking = false;
let attackStartedAt = 0;

const keys = new Set();

let walkFrame = 0;
let runFrame = 0;
let attackFrame = 0;
let enemyAnimFrame = 0;

const Ritter1 = document.getElementById('Ritter1');
const Ritter2 = document.getElementById('Ritter2');

// Entferne eventuelle statische Gegnerbilder beim Start
window.addEventListener('load', () => {
  document.querySelectorAll('.enemyc').forEach(el => el.remove());
});

const enemies = [];

// === INPUT ===
function onKeyDown(e){
  keys.add(e.code);
  if (e.code === 'KeyD' && !attacking){
    startAttack();
  }
}
function onKeyUp(e){
  keys.delete(e.code);
}
document.addEventListener('keydown', onKeyDown);
document.addEventListener('keyup', onKeyUp);

// === ATTACK ===
function startAttack(){
  attacking = true;
  attackStartedAt = performance.now();
  attackFrame = 0;
  Ritter1.src = 'img/Knight_1/Attack 2.png';
}

function attackWindowActive(now){
  const elapsed = now - attackStartedAt;
  return elapsed >= ATTACK_ACTIVE_START && elapsed <= ATTACK_ACTIVE_END;
}

function endAttack(){
  attacking = false;
  Ritter1.src = 'img/Knight_1/Walk.png';
}

// === ENEMIES ===
function spawnEnemy(){
  if (enemies.length >= ENEMY_MAX) return;
  const img = document.createElement('img');
  img.className = 'enemyc';
  img.src = 'img/Skeleton_Warrior/Run+attack.png';
  img.style.position = 'absolute';
  img.style.pointerEvents = 'none';

  const minBottom = 120;
  const maxBottom = Math.max(minBottom + 50, Math.min(window.innerHeight - 250, 520));
  const bottomPos = Math.floor(minBottom + Math.random() * (maxBottom - minBottom));

  const enemy = {
    el: img,
    left: window.innerWidth + 80,
    bottom: bottomPos,
    width: FRAME_W,
    height: 200,
    speed: ENEMY_SPEED,
    frame: 0,
    alive: true,
  };

  img.style.left = enemy.left + 'px';
  img.style.bottom = enemy.bottom + 'px';
  img.style.objectPosition = '0px';
  document.body.appendChild(img);
  enemies.push(enemy);
}
let spawnTimer = 0;

// === UTILS ===
function clamp(v, min, max){ return v < min ? min : (v > max ? max : v); }
function rectsOverlap(a, b){
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
function getKnightRect(){
  return { x: left + 40, y: bottom, w: 80, h: 180 };
}
function getKnightHitbox(){
  const k = getKnightRect();
  const hx = facing === 1 ? k.x + k.w : k.x - HITBOX_W;
  const hy = k.y + (k.h - HITBOX_H) * 0.5;
  return { x: hx, y: hy, w: HITBOX_W, h: HITBOX_H };
}

// === MAIN LOOP ===
let last = performance.now();
function loop(now){
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  spawnTimer += dt * 1000;
  if (spawnTimer >= ENEMY_SPAWN_INTERVAL){
    spawnTimer = 0;
    spawnEnemy();
  }

  const up = keys.has('ArrowUp');
  const down = keys.has('ArrowDown');
  const leftKey = keys.has('ArrowLeft');
  const rightKey = keys.has('ArrowRight');
  const sprint = keys.has('ControlLeft') || keys.has('ControlRight');

  vx = (rightKey ? 1 : 0) - (leftKey ? 1 : 0);
  vy = (up ? 1 : 0) - (down ? 1 : 0);

  if (vx !== 0 && vy !== 0){
    const inv = 1 / Math.sqrt(2);
    vx *= inv; vy *= inv;
  }

  if (rightKey && !leftKey) facing = 1;
  else if (leftKey && !rightKey) facing = -1;

  const speed = sprint ? SPEED_SPRINT : SPEED_WALK;
  left += vx * speed * dt;
  bottom += vy * speed * dt;

  const margin = 10;
  const groundMin = 100;
  left = clamp(left, margin, window.innerWidth - FRAME_W - margin);
  bottom = clamp(bottom, groundMin, window.innerHeight - 200);

  Ritter1.style.visibility = sprint ? 'hidden' : 'visible';
  Ritter2.style.visibility = sprint ? 'visible' : 'hidden';

  Ritter1.style.left = left + 'px';
  Ritter1.style.bottom = bottom + 'px';
  Ritter2.style.left = left + 'px';
  Ritter2.style.bottom = bottom + 'px';

  const moving = vx !== 0 || vy !== 0;

  if (attacking){
    const elapsed = now - attackStartedAt;
    if (elapsed >= (attackFrame + 1) * (ATTACK_DURATION / KNIGHT_ATTACK_FRAMES)){
      attackFrame = Math.min(attackFrame + 1, KNIGHT_ATTACK_FRAMES - 1);
      Ritter1.style.objectPosition = `-${attackFrame * FRAME_W}px`;
    }
    if (attackWindowActive(now)){
      const hb = getKnightHitbox();
      for (let i = enemies.length - 1; i >= 0; i--){
        const e = enemies[i];
        if (!e.alive) continue;
        const er = { x: e.left + 40, y: e.bottom, w: 100, h: 170 };
        if (rectsOverlap(hb, er)){
          e.alive = false;
          e.el.remove();
          enemies.splice(i, 1);
        }
      }
    }
    if (elapsed >= ATTACK_DURATION){
      endAttack();
    }
  } else if (moving) {
    const advance = 12 * dt;
    if (sprint){
      runFrame = (runFrame + advance) % KNIGHT_RUN_FRAMES;
      Ritter2.style.objectPosition = `-${Math.floor(runFrame) * FRAME_W}px`;
    } else {
      walkFrame = (walkFrame + advance) % KNIGHT_WALK_FRAMES;
      Ritter1.style.objectPosition = `-${Math.floor(walkFrame) * FRAME_W}px`;
    }
  }

  const scaleX = facing === 1 ? '1' : '-1';
  Ritter1.style.transform = `scaleX(${scaleX})`;
  Ritter2.style.transform = `scaleX(${scaleX})`;
  Ritter1.style.transformOrigin = 'center';
  Ritter2.style.transformOrigin = 'center';

  enemyAnimFrame = (enemyAnimFrame + 12 * dt) % ENEMY_FRAME_COUNT;
  for (let i = enemies.length - 1; i >= 0; i--){
    const e = enemies[i];
    if (!e.alive){
      enemies.splice(i, 1);
      continue;
    }

    e.left -= e.speed * dt;
    e.el.style.left = e.left + 'px';
    e.el.style.bottom = e.bottom + 'px';
    e.el.style.objectPosition = `-${Math.floor(enemyAnimFrame) * FRAME_W}px`;

    const k = getKnightRect();
    const er = { x: e.left + 40, y: e.bottom, w: 100, h: 170 };
    if (rectsOverlap(k, er)){
      left = clamp(left - facing * 120 * dt, margin, window.innerWidth - FRAME_W - margin);
    }

    if (e.left < -FRAME_W - 20){
      e.el.remove();
      enemies.splice(i, 1);
    }
  }

  requestAnimationFrame(loop);
}

function initSprites(){
  for (const el of [Ritter1, Ritter2]){
    el.style.position = 'absolute';
    el.style.left = left + 'px';
    el.style.bottom = bottom + 'px';
    el.style.pointerEvents = 'none';
    el.draggable = false;
  }
  Ritter1.src = 'img/Knight_1/Walk.png';
  Ritter2.src = 'img/Knight_1/Run.png';

  // entferne ggf. vorhandene Enemy-Elemente direkt beim Start
  document.querySelectorAll('.enemyc').forEach(el => el.remove());
}

initSprites();
requestAnimationFrame(loop);
setTimeout(spawnEnemy, 600);
