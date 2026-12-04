import balance from './game-balance.json' with { type: 'json' };

export const B = balance;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

export function fanAngle(fan, elapsed) {
  return fan.baseAngle + Math.sin(elapsed * fan.frequency + fan.phase) * fan.swing;
}

export function newRound(level) {
  return {
    ...level.spawn, time: level.duration, health: B.health, bites: 0, alert: 0,
    recovery: 0, invulnerable: 0, swat: null, hidden: false, wind: false,
    status: 'playing', effect: null,
  };
}

function warn(s, level) {
  s.swat = { x: s.x, y: s.y, remaining: level.swatDelay };
  s.alert = 0;
  s.effect = 'warn';
}

export function tick(s, level, input, dt) {
  if (s.status !== 'playing') return;
  s.effect = null;
  s.time = Math.max(0, s.time - dt);
  s.invulnerable = Math.max(0, s.invulnerable - dt);
  s.recovery = Math.max(0, s.recovery - dt);

  const length = Math.max(1, Math.hypot(input.x, input.y));
  let vx = input.x / length * B.speed;
  let vy = input.y / length * B.speed;
  s.wind = false;
  for (const fan of level.fans) {
    const angle = fanAngle(fan, level.duration - s.time);
    const offset = Math.atan2(s.y - fan.y, s.x - fan.x) - angle;
    if (distance(s, fan) >= fan.range || Math.abs(Math.atan2(Math.sin(offset), Math.cos(offset))) >= fan.spread) continue;
    vx += Math.cos(angle) * fan.force;
    vy += Math.sin(angle) * fan.force;
    s.wind = true;
  }
  const { inset, width, height } = B.room;
  s.x = clamp(s.x + vx * dt, inset, width - inset);
  s.y = clamp(s.y + vy * dt, inset, height - inset);
  s.hidden = level.shelters.some(({x,y,w,h}) => s.x >= x && s.x <= x+w && s.y >= y && s.y <= y+h);

  if (s.swat) {
    s.swat.remaining -= dt;
    if (s.swat.remaining <= 0) {
      const hit = !s.hidden && !s.invulnerable && distance(s, s.swat) <= level.swatRadius;
      s.effect = hit ? 'hit' : 'miss';
      s.impact = { x: s.swat.x, y: s.swat.y };
      s.swat = null;
      s.recovery = level.swatRecovery;
      if (hit) {
        s.health--;
        s.invulnerable = B.invulnerability;
      }
    }
  }

  if (s.health <= 0 || s.time <= 0) {
    s.status = s.health <= 0 ? 'caught' : 'dawn';
    return;
  }
  const target = level.targets[s.bites];
  if (!target && distance(s, level.exit) <= level.exit.radius) {
    s.status = 'won';
    return;
  }
  if (target && input.bite && distance(s, target) <= level.biteRange && !s.swat && !s.recovery) {
    s.bites++;
    warn(s, level);
    s.effect = 'bite';
    return;
  }
  const nearHuman = level.targets.some(point => distance(s, point) < level.noticeRange);
  const rate = s.hidden ? -B.hideFade : nearHuman && !s.recovery && !s.swat ? level.noticeGain : -B.noticeFade;
  s.alert = clamp(s.alert + rate * dt, 0, 100);
  if (s.alert >= 100 && !s.swat && !s.recovery) warn(s, level);
}

export function objective(s, level, bitePrompt = '按空白鍵叮咬') {
  const target = level.targets[s.bites];
  if (s.hidden) return '藏身中，警戒正在下降';
  if (s.swat) return '快飛出紅色圓圈！';
  if (!target) return '飛向發光的窗戶';
  if (distance(s, target) > level.biteRange) return '飛向金色標記 · ' + target.label;
  return s.recovery ? '等巴掌收回再叮' : bitePrompt + ' · ' + target.label;
}
