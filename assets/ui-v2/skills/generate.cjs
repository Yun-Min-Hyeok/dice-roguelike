'use strict';
const fs=require('node:fs'), path=require('node:path'), z=require('node:zlib'), assert=require('node:assert/strict');
const out=__dirname, hud=path.join(out,'../hud'), K='101323', gold='f3bd59', gold2='b87532', gold3='ffed9b', red='e94348', red2='a61f38', silver='d9e1ef', silver2='8799ba', silver3='fbfcff';
function canvas(w=32,h=32){return {w,h,p:Array.from({length:h},()=>Array(w).fill(null))}}
function put(c,x,y,col){if(x>=0&&y>=0&&x<c.w&&y<c.h)c.p[y][x]=col}
function box(c,x,y,w,h,col){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)put(c,i,j,col)}
function poly(c,points,col){for(let y=0;y<c.h;y++)for(let x=0;x<c.w;x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){let a=points[i],b=points[j];if((a[1]>y+.5)!=(b[1]>y+.5)&&x+.5<(b[0]-a[0])*(y+.5-a[1])/(b[1]-a[1])+a[0])inside=!inside}if(inside)put(c,x,y,col)}}
function blit(dst,src,dx=0,dy=0,flip=false){for(let y=0;y<src.h;y++)for(let x=0;x<src.w;x++)if(src.p[y][x])put(dst,dx+(flip?src.w-1-x:x),dy+y,src.p[y][x])}
function scaled(src,w,h){let c=canvas(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)c.p[y][x]=src.p[Math.floor(y*src.h/h)][Math.floor(x*src.w/w)];return c}
function outlined(c,col=K){let b=canvas(c.w,c.h);for(let y=0;y<c.h;y++)for(let x=0;x<c.w;x++)if(c.p[y][x])for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(Math.abs(dx)+Math.abs(dy)<=1)put(b,x+dx,y+dy,col);blit(b,c);return b}
function loadPng(name){let b=fs.readFileSync(path.join(hud,name+'.png')),w=b.readUInt32BE(16),h=b.readUInt32BE(20),parts=[];for(let o=8;o<b.length;){let n=b.readUInt32BE(o),t=b.toString('ascii',o+4,o+8);if(t==='IDAT')parts.push(b.subarray(o+8,o+8+n));o+=12+n}let raw=z.inflateSync(Buffer.concat(parts)),stride=1+4*w,c=canvas(w,h);for(let y=0;y<h;y++){assert.equal(raw[y*stride],0);for(let x=0;x<w;x++){let o=y*stride+1+x*4;if(raw[o+3])c.p[y][x]=raw.subarray(o,o+3).toString('hex')}}return c}
function fit(src){let c=canvas(),scale=Math.min(32/src.w,32/src.h),w=Math.round(src.w*scale),h=Math.round(src.h*scale);blit(c,scaled(src,w,h),Math.floor((32-w)/2),Math.floor((32-h)/2));return c}
const S=loadPng('sword'),H=loadPng('shield');
function hammer(){let c=canvas();poly(c,[[3,25],[16,12],[21,17],[8,30]],red2);poly(c,[[4,25],[17,12],[19,15],[6,28]],red);poly(c,[[3,25],[7,25],[10,28],[7,31],[3,31],[1,28]],gold2);box(c,3,26,3,2,gold);poly(c,[[10,9],[19,1],[30,11],[30,17],[22,25],[11,14]],silver2);poly(c,[[10,9],[19,1],[30,11],[22,19]],silver);poly(c,[[11,9],[19,2],[21,4],[13,11]],silver3);poly(c,[[12,13],[14,11],[25,21],[22,24]],'66718f');poly(c,[[14,5],[17,3],[28,13],[25,16]],gold2);poly(c,[[14,5],[16,4],[27,13],[25,14]],gold3);poly(c,[[11,10],[13,8],[24,19],[21,21]],gold);return outlined(c)}
function impact(){let c=canvas();poly(c,[[24,2],[25,9],[30,6],[28,12],[31,16],[27,18],[30,24],[24,21],[23,29],[20,23],[16,25],[18,17],[15,12],[20,13]],'ef792a');poly(c,[[24,7],[24,13],[28,12],[26,16],[28,20],[24,19],[23,24],[21,19],[18,20],[20,16]],'ffd059');poly(c,[[23,12],[25,15],[24,19],[21,18],[21,14]],'fff5ac');return outlined(c)}
function shieldBash(){let c=impact();blit(c,scaled(H,25,25),0,4);return c}
function ring(c,cx,cy,r,col,thick=2){for(let y=0;y<c.h;y++)for(let x=0;x<c.w;x++){let d=Math.hypot(x+.5-cx,y+.5-cy);if(d>=r-thick&&d<r)put(c,x,y,col)}}
function pierce(){let c=canvas();ring(c,16,15,13,red2,3);ring(c,16,15,12,red,2);ring(c,16,15,7,red,2);let a=canvas();poly(a,[[3,26],[22,7],[24,9],[5,29]],'a54739');poly(a,[[4,26],[22,8],[23,9],[5,28]],red);poly(a,[[20,6],[30,1],[25,13],[20,11]],silver2);poly(a,[[20,6],[30,1],[23,9],[20,9]],silver3);poly(a,[[23,9],[30,1],[25,13]],silver);poly(a,[[18,9],[21,12],[19,15],[16,12]],gold2);box(a,18,11,2,1,gold3);blit(c,outlined(a));return c}
function flurry(){let c=canvas();for(let i=0;i<3;i++){let a=canvas();poly(a,[[0,22],[2,15],[9,7],[19,3],[22,3],[15,7],[8,14],[3,20]],red2);poly(a,[[1,19],[3,13],[9,7],[19,3],[22,3],[15,7],[8,13],[3,18]],red);poly(a,[[4,13],[9,7],[19,3],[17,5],[10,9],[6,14]],'ffd0bd');blit(c,a,i*4,i*4)}return outlined(c)}
function will(){let c=canvas();blit(c,H);let h=canvas();poly(h,[[8,10],[13,10],[16,13],[19,10],[24,10],[26,13],[26,17],[16,26],[6,17],[6,13]],'278629');poly(h,[[8,11],[13,11],[16,14],[19,11],[24,11],[25,14],[25,16],[16,23],[7,16],[7,14]],'59c94b');poly(h,[[8,12],[12,12],[14,14],[11,16],[8,15]],'b7f48d');box(h,9,12,3,1,'e3ffb5');blit(c,outlined(h));return c}
function disarm(){let c=canvas();blit(c,S);
 // Remove a diagonal strip separating the blade into two recognizable fragments.
 for(let y=0;y<32;y++)for(let x=0;x<32;x++)if(x>=10&&x<=24&&y>=6&&y<=22&&Math.abs((x-y)-1)<2)put(c,x,y,null);
 // Red fracture flashes stay perpendicular to the blade, without a cancellation stroke.
 let d=canvas();poly(d,[[10,3],[13,3],[16,9],[14,10]],red);poly(d,[[5,9],[7,7],[12,12],[11,14]],red);poly(d,[[14,2],[17,2],[17,7],[15,7]],'ff7671');blit(c,outlined(d));return c}
function flow(){let c=canvas();poly(c,[[1,14],[3,8],[13,3],[24,3],[17,5],[9,8],[4,12]],'238c9c');poly(c,[[3,10],[9,5],[17,3],[24,3],[16,5],[9,8],[5,11]],'7ee5e4');poly(c,[[1,22],[4,16],[14,11],[26,10],[18,13],[10,16],[4,20]],'279fad');poly(c,[[4,17],[11,12],[19,10],[26,10],[17,13],[10,15]],'7ee5e4');blit(c,scaled(S,24,24),8,8);return c}
function crown(){let c=canvas();let sw=scaled(S,23,23);blit(c,sw,0,9);blit(c,sw,9,9,true);let a=canvas();poly(a,[[4,4],[9,8],[13,9],[16,1],[19,9],[23,8],[28,4],[26,16],[6,16]],gold2);poly(a,[[5,5],[10,10],[13,10],[16,2],[19,10],[23,9],[27,5],[25,14],[7,14]],gold);poly(a,[[5,5],[10,10],[13,10],[16,2],[16,7],[14,12],[8,12]],gold3);box(a,7,14,18,2,'bd7834');box(a,8,14,16,1,gold3);poly(a,[[16,6],[19,10],[16,13],[13,10]],red2);poly(a,[[16,7],[18,10],[16,12],[14,10]],red);put(a,15,9,'ff9a89');blit(c,outlined(a));return c}
const assets={slash:S,guard:H,bash:hammer(),shieldBash:shieldBash(),weaken:fit(loadPng('weak')),pierce:pierce(),flurry:flurry(),counter:fit(loadPng('counter')),will:will(),disarm:disarm(),flow:flow(),dominate:crown()};
const u=n=>{let b=Buffer.alloc(4);b.writeUInt32BE(n);return b};
const chunk=(t,b)=>{let d=Buffer.concat([Buffer.from(t),b]);return Buffer.concat([u(b.length),d,u(z.crc32(d))])};
for(let [name,c] of Object.entries(assets)){
 assert.equal(c.w,32);assert.equal(c.h,32);assert(c.p.some(r=>r.includes(null)));assert(c.p.some(r=>r.some(Boolean)));
 let raw=Buffer.concat(c.p.map(r=>Buffer.from('00'+r.map(v=>v?v+'ff':'00000000').join(''),'hex')));
 let bytes=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([u(c.w),u(c.h),Buffer.from([8,6,0,0,0])])),chunk('IDAT',z.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
 fs.writeFileSync(path.join(out,name+'.png'),bytes);
}
assert(fs.readFileSync(path.join(out,'slash.png')).equals(fs.readFileSync(path.join(hud,'sword.png'))));
assert(fs.readFileSync(path.join(out,'guard.png')).equals(fs.readFileSync(path.join(hud,'shield.png'))));
console.log('12 RGBA PNGs generated. Common sword and shield identical.');
