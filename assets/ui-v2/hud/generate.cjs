'use strict';
const fs=require('node:fs'), path=require('node:path'), z=require('node:zlib'), assert=require('node:assert/strict');
const out=__dirname, K='101323', gold='f3bd59', gold2='b87532', gold3='ffed9b', blue='204bad', blue2='3075e3', blue3='183883', red='e94348', red2='a61f38', silver='d9e1ef', silver2='8799ba', silver3='fbfcff';
function canvas(w=32,h=32){return {w,h,p:Array.from({length:h},()=>Array(w).fill(null))}}
function put(c,x,y,col){if(x>=0&&y>=0&&x<c.w&&y<c.h)c.p[y][x]=col}
function box(c,x,y,w,h,col){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)put(c,i,j,col)}
function polygon(c,points,col){
 for(let y=0;y<c.h;y++)for(let x=0;x<c.w;x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){
 let a=points[i],b=points[j];if((a[1]>y+.5)!=(b[1]>y+.5)&&x+.5<(b[0]-a[0])*(y+.5-a[1])/(b[1]-a[1])+a[0])inside=!inside
 }if(inside)put(c,x,y,col)}
}
function blit(dst,src,dx=0,dy=0,flip=false){for(let y=0;y<src.h;y++)for(let x=0;x<src.w;x++){const color=src.p[y][x];if(color)put(dst,dx+(flip?src.w-1-x:x),dy+y,color)}}
function outlined(c,col=K){
 let b=canvas(c.w,c.h);for(let y=0;y<c.h;y++)for(let x=0;x<c.w;x++)if(c.p[y][x])for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(Math.abs(dx)+Math.abs(dy)<=1)put(b,x+dx,y+dy,col)
 blit(b,c);return b
}
function line(c,x,y,X,Y,col,w=1){let dx=Math.abs(X-x),dy=-Math.abs(Y-y),sx=x<X?1:-1,sy=y<Y?1:-1,e=dx+dy;while(true){box(c,x-Math.floor(w/2),y-Math.floor(w/2),w,w,col);if(x===X&&y===Y)break;let t=2*e;if(t>=dy){e+=dy;x+=sx}if(t<=dx){e+=dx;y+=sy}}}
function sword(){let c=canvas();polygon(c,[[9,19],[23,5],[28,3],[29,8],[15,23]],silver2);
 polygon(c,[[9,19],[23,5],[28,3],[26,7],[12,21]],silver3);
 polygon(c,[[12,21],[26,7],[28,4],[29,8],[15,23]],silver);
 polygon(c,[[7,23],[10,21],[14,25],[7,30],[3,26]],red2);
 polygon(c,[[5,26],[9,22],[11,24],[7,28]],red);line(c,5,27,8,24,'f77670');
 polygon(c,[[5,17],[8,16],[17,25],[16,28],[12,26],[9,23]],gold2);
 polygon(c,[[5,17],[7,17],[16,26],[15,27],[6,19]],gold);
 box(c,5,17,2,2,gold3);box(c,15,25,2,2,gold3);
 polygon(c,[[2,26],[5,25],[8,28],[6,30],[3,30],[2,28]],gold2);box(c,3,26,3,2,gold);put(c,3,26,gold3);
 return outlined(c)
}
function shield(){let c=canvas();const outer=[[12,3],[20,3],[20,5],[24,5],[24,7],[28,7],[28,17],[26,23],[22,27],[17,30],[15,30],[10,27],[6,23],[4,17],[4,7],[8,7],[8,5],[12,5]];
 polygon(c,outer,gold2);polygon(c,[[12,3],[20,3],[20,5],[24,5],[24,7],[28,7],[28,12],[25,9],[21,8],[16,6],[11,8],[7,9],[7,17],[9,22],[12,26],[16,28],[16,30],[10,27],[6,23],[4,17],[4,7],[8,7],[8,5],[12,5]],gold);
 box(c,12,3,5,1,gold3);box(c,8,5,3,1,gold3);box(c,4,7,3,1,gold3);
 polygon(c,[[16,6],[21,8],[25,9],[25,17],[23,22],[20,25],[16,27],[12,25],[9,22],[7,17],[7,9],[11,8]],blue3);
 polygon(c,[[16,7],[11,9],[8,10],[8,17],[10,22],[12,24],[16,27]],blue2);
 polygon(c,[[16,7],[21,9],[24,10],[24,17],[22,22],[20,24],[16,27]],blue);
 polygon(c,[[8,10],[11,9],[16,7],[16,9],[11,11],[10,13],[10,17],[8,17]],'4b91fa');
 return outlined(c)
}
function heart(){let c=canvas();let p=[[4,6],[12,6],[16,10],[20,6],[27,6],[30,10],[30,18],[16,30],[2,18],[2,10]];
 polygon(c,p,red2);polygon(c,[[4,7],[11,7],[16,12],[21,7],[27,7],[29,11],[29,17],[16,25],[3,17],[3,11]],red);
 polygon(c,[[5,8],[10,8],[13,11],[9,14],[4,13],[4,10]],'ff8880');box(c,5,9,3,2,'ffd0b4');return outlined(c)
}
function axe(){let c=canvas();
 box(c,14,5,4,24,red2);box(c,14,5,2,24,red);box(c,14,5,4,3,gold);box(c,13,27,6,3,gold2);box(c,14,27,4,1,gold3);
 for(let mirror of [false,true]){let b=canvas();polygon(b,[[14,9],[7,5],[4,2],[2,7],[1,14],[4,20],[8,19],[14,15]],silver2);
 polygon(b,[[4,3],[2,8],[2,14],[5,19],[7,18],[4,13],[4,8],[7,6]],silver3);
 polygon(b,[[7,6],[14,10],[14,14],[8,18],[5,13],[6,9]],red2);polygon(b,[[8,7],[13,10],[13,12],[8,15],[6,12]],red);
 blit(c,b,0,0,mirror)}
 box(c,13,8,6,9,gold2);box(c,14,9,4,7,gold);box(c,14,9,2,2,gold3);box(c,14,17,4,1,gold3);return outlined(c)
}
function arrowDown(){let c=canvas(12,20);polygon(c,[[4,1],[8,1],[8,11],[11,11],[11,14],[6,19],[1,14],[1,11],[4,11]],'974ed3');box(c,4,1,2,10,'d79afb');polygon(c,[[2,12],[5,12],[6,15],[6,18],[2,14]],'c477f1');return outlined(c)}
function backArrow(){let c=canvas(20,22);polygon(c,[[1,6],[8,0],[8,4],[12,4],[16,6],[19,9],[19,15],[15,20],[12,21],[12,17],[15,14],[15,10],[12,8],[8,8],[8,12]],red2);
 polygon(c,[[1,6],[8,0],[8,4],[12,4],[16,6],[18,9],[15,10],[12,7],[8,7],[8,9]],'ff6464');return outlined(c)}
function slashLine(){let c=canvas();line(c,4,5,27,28,red,3);line(c,4,4,27,27,'ff7471');return outlined(c)}
function charge(){let c=canvas();
 // Five upward arrow marks as in the agreed reference.
 for(const [x,y,s] of [[3,8,3],[9,4,4],[16,1,5],[23,4,4],[29,8,3]]){polygon(c,[[x,y],[x-s,y+s],[x-1,y+s],[x-1,y+s+4],[x+1,y+s+4],[x+1,y+s],[x+s,y+s]],'ffd74b')}
 let f=canvas();polygon(f,[[9,18],[12,16],[13,12],[21,12],[24,15],[25,20],[22,24],[21,29],[11,29],[10,24],[7,21],[7,19]],'945132');
 polygon(f,[[13,13],[15,12],[18,12],[21,13],[24,15],[24,20],[22,23],[20,25],[12,25],[9,21],[9,19],[12,18]],gold2);
 box(f,12,14,3,7,'ffda80');box(f,16,13,3,8,'f5bd58');box(f,20,14,3,7,gold);box(f,9,19,5,4,'ffdc8b');box(f,12,25,9,3,gold);
 box(f,12,14,2,2,gold3);box(f,16,13,2,2,gold3);box(f,20,14,2,2,gold3);box(f,13,26,7,1,gold3);
 blit(c,outlined(f));return outlined(c)
}
const S=sword(),H=shield(),D=arrowDown(),R=backArrow(),C=slashLine();
const dual=canvas(40,32);blit(dual,S,8,0,true);blit(dual,S,0,0);
const weak=canvas(40,32);blit(weak,S,0,0);blit(weak,D,27,11);
const counter=canvas(40,32);blit(counter,H,0,0);blit(counter,R,19,0);
const cancel=canvas();blit(cancel,S);blit(cancel,C);
const mixed=canvas(64,32);blit(mixed,S);blit(mixed,H,32);
function hpFrame(){let c=canvas(48,16);polygon(c,[[4,1],[44,1],[47,4],[47,12],[44,15],[4,15],[1,12],[1,4]],'141626');
 polygon(c,[[4,2],[44,2],[46,4],[46,12],[44,14],[4,14],[2,12],[2,4]],'9ea2c2');
 polygon(c,[[5,3],[43,3],[45,5],[45,11],[43,13],[5,13],[3,11],[3,5]],'494e73');
 box(c,5,4,38,8,null);box(c,4,5,40,6,null);return c
}
const assets={'sword':S,'shield':H,'dual-attack':dual,'heavy-attack':axe(),'attack-defense':mixed,'charge':charge(),'heart':heart(),'weak':weak,'counter':counter,'cancel':cancel,'overlay-down':D,'overlay-counter':R,'overlay-cancel':C,'hp-frame':hpFrame()};
const u=n=>{let b=Buffer.alloc(4);b.writeUInt32BE(n);return b};
const chunk=(t,b)=>{let d=Buffer.concat([Buffer.from(t),b]);return Buffer.concat([u(b.length),d,u(z.crc32(d))])};
for(let [name,c] of Object.entries(assets)){
 assert(c.p.some(r=>r.includes(null)));assert(c.p.some(r=>r.some(Boolean)));
 let raw=Buffer.concat(c.p.map(r=>Buffer.from('00'+r.map(v=>v?v+'ff':'00000000').join(''),'hex')));
 let bytes=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([u(c.w),u(c.h),Buffer.from([8,6,0,0,0])])),chunk('IDAT',z.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
 fs.writeFileSync(path.join(out,name+'.png'),bytes);
 console.log(name,c.w,c.h)
}
