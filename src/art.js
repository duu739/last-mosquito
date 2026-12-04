import { fanAngle } from './rules.js';

const gold = 0xffce7d;
const mint = 0x8df1ce;
const red = 0xff7778;

// Two-pixel steps keep the sprite and highlights sharp against the room illustrations.
function pixel(g, x, y, w, h, color, alpha=1) {
  g.fillStyle(color,alpha).fillRect(Math.round(x/2)*2,Math.round(y/2)*2,w,h);
}

function fanGraphic(g, fan, elapsed) {
  const angle = fanAngle(fan, elapsed);
  const position = (a,r) => ({x:fan.x+Math.cos(a)*r,y:fan.y+Math.sin(a)*r});
  const cone = Array.from({length:13}, (_,i)=>position(angle-fan.spread+i*fan.spread/6,fan.range));
  g.fillStyle(0x9abffe,.12).fillPoints([fan,...cone],true);
  for (let i=0;i<24;i++) {
    const a = angle + ((i%7)-3)*fan.spread/3.5;
    const r = 24+(i*61+elapsed*(fan.force+10))%(fan.range-34);
    for (let j=0;j<5;j++) {
      const point = position(a,r+j*4);
      pixel(g,point.x,point.y,4,2,0xb5e0ff,.14+j*.07);
    }
  }
  const {x,y}=fan;
  pixel(g,x-13,y+16,26,7,0x211a2b);
  pixel(g,x-3,y+7,6,13,0x656178);
  pixel(g,x-14,y-14,28,28,0x272a42);
  pixel(g,x-10,y-18,20,36,0x272a42);
  pixel(g,x-18,y-10,36,20,0x272a42);
  g.lineStyle(2,0xafbbca,1).strokeCircle(x,y,16);
  for(let i=0;i<3;i++) {
    const a=elapsed*14+i*Math.PI*2/3;
    g.fillStyle(0x8d9cb5,.9).fillPoints([
      position(a,2),position(a-.04,14),position(a+.47,13),position(a+.8,6),
    ],true);
  }
  pixel(g,x-3,y-3,6,6,0xe9e6ce);
}

function targetGraphic(g, point, radius, pulse) {
  const {x,y} = point;
  g.fillStyle(0xffbc60,.19).fillCircle(x,y,radius+5);
  for (const dx of [-1,1]) {
    for (const dy of [-1,1]) {
      const left = x+dx*(radius+pulse) - (dx>0 ? 8 : 0);
      const top = y+dy*(radius+pulse) - (dy>0 ? 8 : 0);
      pixel(g,left-2,top-2,12,5,0x332038,.9);
      pixel(g,left,top,8,2,gold);
      pixel(g,left+(dx>0?6:0),top+(dy>0?-6:0),2,8,gold);
    }
  }
  pixel(g,x-2,y-2,4,4,gold);
}

function mosquito(g, s, elapsed) {
  if (s.invulnerable && Math.floor(elapsed*14)%2) return;
  const x = Math.round(s.x/2)*2, y = Math.round(s.y/2)*2;
  const accent = s.hidden ? mint : gold;
  const tilt = Math.floor(elapsed*20)%2 ? 4 : 0;
  g.fillStyle(0x160f25,.6).fillCircle(x,y+3,13);
  pixel(g,x-12,y-8+tilt,8,6,0x5e4c71);
  pixel(g,x+4,y-8+tilt,8,6,0x5e4c71);
  pixel(g,x-12,y-9+tilt,8,4,0xd5e6f0);
  pixel(g,x+4,y-9+tilt,8,4,0xd5e6f0);
  pixel(g,x-8,y+1,4,6,0x200f26);
  pixel(g,x+4,y+1,4,6,0x200f26);
  pixel(g,x-5,y-5,10,15,0x1f162a);
  pixel(g,x-3,y-7,6,6,accent);
  pixel(g,x-1,y-11,2,4,accent);
  pixel(g,x-2,y+1,4,6,0x97604c);
  pixel(g,x-2,y+13,4,2,accent);
}

export function drawAction(g, level, s, elapsed, impact) {
  g.clear();
  for (const fan of level.fans) fanGraphic(g,fan,elapsed);
  for (const {x,y,w,h} of level.shelters) {
    const inside = s.x>=x && s.x<=x+w && s.y>=y && s.y<=y+h;
    pixel(g,x,y,w,h,mint,inside?.17:.08);
    for(let left=x+4;left<x+w-5;left+=12) pixel(g,left,y+h-4,7,2,mint,.82);
  }
  const current = level.targets[s.bites];
  const pulse = Math.floor((Math.sin(elapsed*5)+1)*2)*2;
  targetGraphic(g,current ?? level.exit,current ? 13 : 23,pulse);

  if (s.swat) {
    const warning = 1-Math.max(0,s.swat.remaining)/level.swatDelay;
    g.fillStyle(red,.16+warning*.24).fillCircle(s.swat.x,s.swat.y,level.swatRadius);
    g.lineStyle(3,red,1).strokeCircle(s.swat.x,s.swat.y,level.swatRadius);
    g.lineStyle(2,0xffcba2,.82).strokeCircle(s.swat.x,s.swat.y,Math.max(4,level.swatRadius*(1-warning)));
  }
  if (impact) {
    const fade = impact.life/.34;
    g.lineStyle(4,red,fade).strokeCircle(impact.x,impact.y,level.swatRadius*(1.34-fade*.45));
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,r=(1-fade)*level.swatRadius+12;
      pixel(g,impact.x+Math.cos(a)*r,impact.y+Math.sin(a)*r,4,4,gold,fade);
    }
  }
  mosquito(g,s,elapsed);
}
