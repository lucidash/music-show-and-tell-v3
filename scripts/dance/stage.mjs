// Offline puppet renderer. Texture coordinates are pixels in the original illustrations.
// A small triangle mesh lets the dancers bend at the knees without seams at the joints.
import { execFileSync } from 'node:child_process';

export const N=1254;
export const clamp=x=>Math.max(0,Math.min(x,1));
export function smooth(a,b,x) {
  const z=clamp((x-a)/(b-a));
  return z*z*(3-2*z);
}
function decode(file,w,h) {
  const data=execFileSync('ffmpeg',['-loglevel','error','-i',file,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','pipe:1'],{maxBuffer:12*1024*1024});
  if (data.length!==w*h*4) throw new Error('Unexpected size: '+file);
  return data;
}

const photo=decode('assets/dance.jpg',N,N);
const turn=decode('scripts/dance/turn.png',2172,724);
const paper=Buffer.from(photo);
const frame=Buffer.alloc(photo.length);
export const clear=()=>paper.copy(frame);
export const canvas=()=>frame;
export const reset=()=>photo.copy(frame);

// Polygon layers are in source coordinates. Sample the unpainted paper at the top left
// for the parts of the backdrop that become visible behind each moving layer.
export function layer(points, feet=false) {
  const xs=points.filter((_,i)=>i%2===0), ys=points.filter((_,i)=>i%2===1);
  const x0=Math.min(...xs)-2,y0=Math.min(...ys)-2;
  const w=Math.max(...xs)-x0+3,h=Math.max(...ys)-y0+3;
  const pixels=Buffer.alloc(w*h*4);
  for(let y=0;y<h;y++){
    const py=y0+y, ends=[];
    for(let i=0,j=xs.length-1;i<xs.length;j=i++){
      if((ys[i]>py)!==(ys[j]>py)) ends.push(xs[i]+(py-ys[i])*(xs[j]-xs[i])/(ys[j]-ys[i]));
    }
    ends.sort((a,b)=>a-b);
    for(let k=0;k<ends.length;k+=2)for(let px=Math.ceil(ends[k]);px<ends[k+1];px++){
      const a=(py*N+px)*4,b=(y*w+px-x0)*4;
      const u=(Math.abs((py%294)-147)*N+Math.abs((px%388)-194))*4;
      let under=u;
      if(feet){
        if(py>=976 && px<228)under=(py*N+228+px%26)*4;
        if(py>=1053 && px>=237 && px<=340)under=(py*N+362+px%66)*4;
        if(py>=1086 && px>=743 && px<=902)under=((py-21)*N+588+px%86)*4;
        if(py>=981 && px>=932)under=((py-6)*N+1064+px%37)*4;
      }
      // Smooth the transition from white paper to opaque pencil strokes.
      const source=feet?photo:paper;
      const ink=Math.max(255-source[a],244-source[a+1],220-source[a+2]);
      const opacity=smooth(3,24,ink);
      pixels[b+3]=Math.round(255*opacity);
      for(let c=0;c<3;c++){
        pixels[b+c]=Math.round(source[a+c]*opacity);
        paper[a+c]=photo[under+c];
      }
    }
  }
  return {x0,y0,w,h,pixels};
}

// Locations of the four drawing cels in turn.png. Keep the pivot under the same shoe.
export function cel(idx){
  const bounds=[20,518,1050,1614,2160];
  const x=bounds[idx],w=bounds[idx+1]-x,h=724;
  const pixels=Buffer.alloc(w*h*4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=(j*2172+x+i)*4,b=(j*w+i)*4,alpha=turn[a+3];
    if(alpha<10)continue;
    pixels[b+3]=alpha;
    for(let c=0;c<3;c++)pixels[b+c]=Math.round(turn[a+c]*alpha/255);
  }
  return {x0:x-[269,792,1339,1899][idx],y0:-704,w,h,pixels};
}

function triangle(src,A,B,C,opacity) {
  const {w,pixels:p}=src;
  const ax=A[0],ay=A[1],bx=B[0]-ax,by=B[1]-ay,cx=C[0]-ax,cy=C[1]-ay;
  const det=bx*cy-by*cx;
  if(Math.abs(det)<.01)return;
  const x0=Math.max(0,Math.ceil(Math.min(ax,B[0],C[0])));
  const y0=Math.max(0,Math.ceil(Math.min(ay,B[1],C[1])));
  const x1=Math.min(N-1,Math.floor(Math.max(ax,B[0],C[0])));
  const y1=Math.min(N-1,Math.floor(Math.max(ay,B[1],C[1])));
  const bs=B[2]-A[2],bt=B[3]-A[3],cs=C[2]-A[2],ct=C[3]-A[3];
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const u=((x-ax)*cy-(y-ay)*cx)/det,v=((y-ay)*bx-(x-ax)*by)/det;
    if(u<0||v<0||u+v>1)continue;
    const s=A[2]+bs*u+cs*v,t=A[3]+bt*u+ct*v;
    const sx=s|0,sy=t|0;
    const a=(sy*w+sx)*4,b=a+w*4;
    if(!(p[a+3]|p[b+3]|p[a+7]|p[b+7]))continue;
    const fx=s-sx,fy=t-sy;
    const k0=(1-fx)*(1-fy)*opacity,k1=fx*(1-fy)*opacity,k2=(1-fx)*fy*opacity,k3=fx*fy*opacity;
    const keep=1-(p[a+3]*k0+p[a+7]*k1+p[b+3]*k2+p[b+7]*k3)/255;
    const dst=(y*N+x)*4;
    for(let c=0;c<3;c++)frame[dst+c]=Math.min(255,Math.round(frame[dst+c]*keep+p[a+c]*k0+p[a+4+c]*k1+p[b+c]*k2+p[b+4+c]*k3));
  }
}
export function draw(src,warp,opacity=1,step=12){
  let previous=[];
  const nx=Math.ceil((src.w-2)/step),ny=Math.ceil((src.h-2)/step);
  for(let j=0;j<=ny;j++){
    const row=[],t=Math.min(j*step,src.h-2);
    for(let i=0;i<=nx;i++){
      const s=Math.min(i*step,src.w-2);
      const [x,y]=warp(s+src.x0,t+src.y0);
      const point=[x+.00001,y+.00002,s,t];
      if(j&&i){
        triangle(src,previous[i-1],previous[i],point,opacity);
        triangle(src,previous[i-1],point,row[i-1],opacity);
      }
      row.push(point);
    }
    previous=row;
  }
}
