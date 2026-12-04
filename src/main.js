import Phaser from 'phaser';
import bedroom from './assets/bedroom.jpg?inline';
import livingRoom from './assets/living-room.jpg?inline';
import gamingStudy from './assets/gaming-study.jpg?inline';
import { B, newRound, tick, objective } from './rules.js';
import { drawAction } from './art.js';

const rooms = { bedroom, 'living-room':livingRoom, 'gaming-study':gamingStudy };
const ui = Object.fromEntries(['pause','sound','stage-name','health','bites','alert','time','overlay',
  'eyebrow','overlay-title','overlay-copy','play','hint','board','touch-pad','rotate-hint'].map(id => [id, document.getElementById(id)]));
const modeNames = {
  intro: '開始夜襲', paused: '繼續飛行', clear: '前往下一關',
  won: '從第一關再玩', caught: '重試本關', dawn: '重試本關', error: '載入失敗',
};
const directions = new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD']);

let mode = 'intro';
let levelIndex = 0;
let level = B.levels[levelIndex];
let round = newRound(level);
let sound = true;
let audio;
let bite = false;
let impact;
let wallTime = 0;
const keys = new Set();
const touchPointers = new Map();
const directionButtons = [...ui['touch-pad'].querySelectorAll('button')];
const touchLayout = window.matchMedia('(any-pointer:coarse), (max-width:760px), (orientation:landscape) and (max-height:500px) and (max-width:1100px)');
let tap;

function write(node, value) {
  if (node.textContent !== value) node.textContent = value;
}

function syncHud() {
  write(ui['stage-name'], String(levelIndex+1).padStart(2,'0') + ' / ' + String(B.levels.length).padStart(2,'0') + '　' + level.name);
  write(ui.health, Array.from({length:B.health}, (_,i) => i < round.health ? '♥' : '♡').join(' '));
  ui.health.setAttribute('aria-label', '生命 ' + round.health + ' / ' + B.health);
  write(ui.bites, level.targets.map((_,i) => i < round.bites ? '◆' : '◇').join(''));
  ui.bites.setAttribute('aria-label', '叮咬 ' + round.bites + ' / ' + level.targets.length);
  ui.alert.value = Math.round(round.alert);
  const left = Math.ceil(round.time);
  ui.time.style.color = left <= 10 ? '#ff929c' : '';
  write(ui.time, String(Math.floor(left/60)).padStart(2,'0') + ':' + String(left%60).padStart(2,'0'));
  if (mode === 'playing') write(ui.hint, objective(round,level,touchLayout.matches ? '點畫面叮咬' : '按空白鍵叮咬'));
}

function overlayText(next) {
  const stage = '第' + '一二三'[levelIndex] + '關 · ' + level.name;
  switch(next) {
    case 'intro': return [stage, '叮了就跑。', '飛過三個房間。沿金色標記叮咬，再從窗戶離開。'];
    case 'paused': return [stage, '休息一下。', '時間和巴掌都暫時停住了。'];
    case 'clear': {
      const following = B.levels[levelIndex+1];
      return ['逃出' + level.name, following.name, following.brief];
    }
    case 'won': return ['三關全部通過', '今晚有宵夜。', '你一路躲過巴掌，在天亮前飛出了電競書房。'];
    case 'caught': return [stage, '啪！被抓到了。', '看到紅色預警就飛開，也可以躲進綠色虛線區。'];
    case 'dawn': return [stage, '天亮了。', '沿金色標記叮咬，完成後直接飛回窗邊。'];
    case 'error': return [stage, '房間載入失敗', '請重新開啟這個網頁。'];
    default: return null;
  }
}

function setMode(next) {
  mode = next;
  keys.clear();
  touchPointers.clear();
  tap = undefined;
  bite = false;
  for (const button of directionButtons) {
    button.classList.remove('is-pressed');
    button.disabled = next !== 'playing';
  }
  ui['rotate-hint'].hidden = next !== 'intro';
  const screen = overlayText(next);
  ui.overlay.hidden = !screen;
  ui.pause.disabled = next !== 'playing' && next !== 'paused';
  write(ui.pause, next === 'paused' ? '繼續' : '暫停');
  if (screen) {
    [ui.eyebrow.textContent, ui['overlay-title'].textContent, ui['overlay-copy'].textContent] = screen;
    write(ui.play,modeNames[next]);
    if(next !== 'intro' && next !== 'error') ui.play.focus({preventScroll:true});
    if(['clear','won','caught','dawn'].includes(next)) write(ui.hint,screen[2]);
  }
}

function unlockAudio() {
  if (!sound || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
}

function playSound(kind) {
  if(!sound || audio?.state !== 'running') return;
  const tones = { bite:[820,460,.13,'triangle'], warn:[330,510,.18,'sine'],
    hit:[165,52,.23,'triangle'], miss:[230,76,.11,'sine'], won:[390,780,.35,'triangle'] };
  const [from,to,length,type] = tones[kind];
  const start = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from,start);
  osc.frequency.exponentialRampToValueAtTime(to,start+length);
  gain.gain.setValueAtTime(.075,start);
  gain.gain.exponentialRampToValueAtTime(.001,start+length);
  osc.connect(gain).connect(audio.destination);
  osc.start(start);
  osc.stop(start+length);
}

function togglePause() {
  if(mode === 'playing') setMode('paused');
  else if(mode === 'paused') {
    ui.pause.blur();
    ui.play.blur();
    setMode('playing');
    syncHud();
  }
}

ui.play.addEventListener('click', () => {
  unlockAudio();
  if(mode === 'paused') {
    togglePause();
    return;
  }
  if(mode === 'clear') levelIndex++;
  if(mode === 'won') levelIndex=0;
  level = B.levels[levelIndex];
  round = newRound(level);
  impact = null;
  ui.play.blur();
  setMode('playing');
  syncHud();
});
ui.pause.addEventListener('click', togglePause);
ui.sound.addEventListener('click', () => {
  sound = !sound;
  ui.sound.setAttribute('aria-pressed', String(sound));
  write(ui.sound, sound ? '音效開啟' : '音效關閉');
  unlockAudio();
  if(mode === 'playing') ui.sound.blur();
});
function releaseDirection(event) {
  const button = touchPointers.get(event.pointerId);
  if (!button) return;
  touchPointers.delete(event.pointerId);
  if (![...touchPointers.values()].includes(button)) button.classList.remove('is-pressed');
}

for (const button of directionButtons) {
  button.addEventListener('pointerdown', event => {
    if (mode !== 'playing' || event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    touchPointers.set(event.pointerId,button);
    button.classList.add('is-pressed');
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    button.addEventListener(type,releaseDirection);
  }
}

ui.board.addEventListener('pointerdown', event => {
  if (mode !== 'playing' || event.button !== 0 || tap) return;
  event.preventDefault();
  ui.board.setPointerCapture(event.pointerId);
  tap = { id:event.pointerId, x:event.clientX, y:event.clientY };
});
ui.board.addEventListener('pointerup', event => {
  if (tap?.id !== event.pointerId) return;
  if (mode === 'playing' && Math.hypot(event.clientX-tap.x,event.clientY-tap.y) <= 20) bite = true;
  tap = undefined;
});
for (const type of ['pointercancel','lostpointercapture']) {
  ui.board.addEventListener(type,event => {
    if (tap?.id === event.pointerId) tap = undefined;
  });
}

window.addEventListener('keydown', event => {
  if (event.code === 'Escape' && !event.repeat) togglePause();
  if (mode !== 'playing') return;
  if (directions.has(event.code)) {
    event.preventDefault();
    keys.add(event.code);
  }
  if (event.code === 'Space' && document.activeElement?.tagName !== 'BUTTON') {
    event.preventDefault();
    if (!event.repeat) bite = true;
  }
});
window.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => {
  if (mode === 'playing') setMode('paused');
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'playing') setMode('paused');
});

const held = (arrow, letter) => Number(
  keys.has(arrow) || keys.has(letter) || [...touchPointers.values()].some(button => button.dataset.key === arrow)
);

class House extends Phaser.Scene {
  preload() {
    for (const [key, url] of Object.entries(rooms)) this.load.image(key,url);
  }

  create() {
    if (Object.keys(rooms).some(key => !this.textures.exists(key))) {
      setMode('error');
      return;
    }
    this.roomArt = this.add.image(0,0,level.id).setOrigin(0).setDisplaySize(B.room.width,B.room.height);
    this.motionArt = this.add.graphics();
    this.renderRoom(0);
    ui.play.disabled = false;
    syncHud();
  }

  renderRoom(elapsed) {
    if (this.roomArt.texture.key !== level.id) {
      this.roomArt.setTexture(level.id).setDisplaySize(B.room.width,B.room.height);
    }
    drawAction(this.motionArt,level,round,elapsed,impact);
  }

  update(_, delta) {
    const dt = Math.min(delta/1000,.05);
    if (mode === 'intro') {
      wallTime += dt;
      this.renderRoom(wallTime);
      return;
    }
    if (mode !== 'playing') return;
    tick(round,level,{
      x: held('ArrowRight','KeyD')-held('ArrowLeft','KeyA'),
      y: held('ArrowDown','KeyS')-held('ArrowUp','KeyW'),
      bite,
    },dt);
    bite = false;
    if (round.effect) playSound(round.effect);
    if (round.effect === 'hit' || round.effect === 'miss') impact = {...round.impact,life:.34};
    if (impact) {
      impact.life -= dt;
      if (impact.life <= 0) impact = null;
    }
    this.renderRoom(level.duration-round.time);
    syncHud();
    if (round.status === 'won') {
      playSound('won');
      setMode(levelIndex < B.levels.length-1 ? 'clear' : 'won');
    } else if (round.status !== 'playing') {
      setMode(round.status);
    }
  }
}

new Phaser.Game({
  type:Phaser.CANVAS, parent:'board', width:B.room.width, height:B.room.height,
  scene:House, backgroundColor:'#101521', banner:false,
});
