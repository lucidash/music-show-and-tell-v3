import { layer,cel,draw,clear,reset,canvas,smooth } from './stage.mjs';
import { audioInfo } from '../music.mjs';

const {markers:[first,faster],seconds}=audioInfo('dance');
const slowBeat=(faster-first)/4, fastBeat=slowBeat/2;
const {PI,cos,sin,abs}=Math;
const lead=layer([369,382,433,378,490,281,673,286,738,335,776,410,797,454,819,530,787,588,742,644,
  774,677,798,688,804,770,721,768,648,733,685,794,789,892,800,980,812,1018,868,1018,
  894,1030,900,1064,867,1091,793,1123,765,1121,757,1104,750,1072,712,1023,603,1015,589,928,
  533,887,458,936,404,978,357,988,334,1038,333,1084,315,1101,277,1103,253,1093,243,1073,247,1046,
  263,994,309,914,311,843,375,762,419,723,424,687,355,653,356,552,419,521,366,460],true);
const boy=layer([11,258,104,259,173,246,278,246,342,310,345,404,297,481,324,551,328,606,324,700,
  287,793,297,871,214,894,199,880,207,910,222,936,224,958,209,981,192,1009,167,1019,137,1019,121,1007,
  113,977,93,886,78,802,36,774,28,626,71,530,15,443],true);
const dancer=layer([784,579,816,548,831,482,797,419,850,340,928,350,960,318,1007,295,1113,292,1140,333,
  1150,314,1193,295,1248,294,1249,531,1193,571,1141,579,1138,642,1246,676,1248,812,1162,852,
  1102,858,1033,952,1022,978,1049,995,1054,1017,1044,1033,1013,1035,990,1028,958,999,947,986,
  947,961,975,865,910,892,835,909,814,726,783,637],true);
const turn=[0,1,2,3].map(cel);
const shadows=[
  [layer([57,986,118,943,279,951,263,1029,152,1036,92,1036]),169,1003],
  [layer([174,1072,354,1045,624,1041,757,1073,854,1080,940,1107,930,1146,728,1152,437,1147,189,1111]),569,1097],
  [layer([813,969,999,976,1166,985,1108,1048,832,1048]),996,1016]
];
const decorations=[
  [layer([528,31,700,30,693,200,537,231,489,219,494,156,543,131]),593,140],
  [layer([728,110,872,119,867,252,719,249]),792,180],
  [layer([308,166,402,164,400,260,368,305,314,301]),358,240],
  [layer([905,259,952,218,1009,186,1016,270,953,317,906,320]),960,255],
  [layer([206,67,307,66,305,170,208,171]),254,125,true],
  [layer([960,58,1082,54,1079,173,967,180]),1024,116,true],
  [layer([639,215,705,214,709,282,640,279]),670,247,true],
  [layer([320,478,383,482,388,543,323,545]),354,513,true],
  [layer([69,166,202,161,199,232,129,250,64,242]),132,210],
  [layer([1070,191,1171,202,1190,291,1090,291]),1117,265]
];

// Rotate one part of the mesh about a joint; weights roll off over the adjoining bone.
function pivot(p,cx,cy,angle,weight=1){
  if(!weight)return;
  const x=p[0]-cx,y=p[1]-cy,a=angle*weight;
  p[0]=cx+x*cos(a)-y*sin(a);p[1]=cy+y*cos(a)+x*sin(a);
}
function timeAt(t){
  const slow=(t-first)/slowBeat, fast=(t-faster)/fastBeat;
  const start=smooth(.03,.56,t),end=1-smooth(6.35,seconds-.055,t),amount=start*end;
  const quick=smooth(faster-.14,faster+.04,t);
  const sway=sin(PI*slow)*(1-quick)*amount;
  const step=sin(PI*(fast+.28))*quick*amount;
  // Eight accents, with a softer pickup and a single landing on the last one.
  const bounce=quick*amount*(.5+.5*cos(2*PI*(fast-.22)))*
    (.88+.12*cos(PI*(fast-.22)))*(1-smooth(7.61,7.84,fast));
  const dip=quick*amount*(.5+.5*cos(2*PI*(fast-.72)))**3;
  const rock=(1-quick)*amount*sin(2*PI*(slow-.12));
  return {slow,fast,amount,sway,step,bounce,dip,rock};
}

function center({amount,sway,step,bounce,dip,rock}){
  const tilt=sway*.108+step*.067;
  draw(lead,(x,y)=>{
    const p=[x,y];
    // Opposite arms lead the sway; the loose hair follows a moment later.
    pivot(p,633,595,-.18*sway-.29*bounce+.10*step,smooth(603,701,x)*smooth(563,638,y)*smooth(96,33,y-x));
    pivot(p,492,554,.12*sway+.18*bounce,smooth(553,447,x)*smooth(516,589,y)*smooth(713,656,y));
    pivot(p,571,514,.064*sway+.037*step+.022*rock,smooth(586,478,y));
    p[0]+=(10*rock-15*step)*smooth(112,209,abs(x-567))*smooth(365,519,y)*smooth(599,547,y);
    // Heel and knee follow the weight transfer. Both feet leave the ground on fast notes.
    const right=smooth(566,722,x)*smooth(761,943,y);
    const left=smooth(529,379,x)*smooth(760,911,y);
    pivot(p,682,912,-.19*step-.105*bounce,right);
    pivot(p,403,888,.18*step+.09*bounce,left);
    p[1]-=smooth(779,1085,y)*(30*step*(right-left)+12*sway*(right-left));
    p[0]+=(left-right)*(38*bounce+10*dip);
    pivot(p,573,765,tilt,smooth(895,628,y));
    p[0]+=(20*sway+17*step)*smooth(1060,705,y);
    p[1]+=smooth(1090,594,y)*(12*rock+26*dip-6*bounce)-106*bounce;
    return [574+(p[0]-574)*(1-.026*amount),p[1]];
  });
}

function boySteps({amount,sway,step,bounce,dip,rock}){
  draw(boy,(x,y)=>{
    const p=[x,y];
    const fist=smooth(152,67,x)*smooth(475,362,y);
    pivot(p,96,437,-.092*sway+.11*step+.054*rock,fist);
    p[1]-=fist*(31*bounce+10*rock);
    const knee=smooth(169,187,x)*smooth(582,706,y)*smooth(884,847,y-.48*(x-180));
    pivot(p,270,708,-.225*sway-.32*step+.05*rock,knee);
    p[1]-=knee*(27*bounce+12*sway);
    pivot(p,126,794,.127*step-.096*sway,smooth(789,917,y)*smooth(846,884,y-.48*(x-180)));
    pivot(p,184,474,.06*sway-.055*step,smooth(494,383,y));
    pivot(p,153,700,.091*sway+.067*step,smooth(913,634,y));
    p[0]+=smooth(997,637,y)*(13*sway+7*step+20*amount);
    p[1]+=smooth(1015,608,y)*(10*rock+21*dip)-123*bounce;
    return [174+(p[0]-174)*(1-.059*amount),p[1]];
  });
}

function twirl({fast,amount,sway,step,bounce,dip,rock}){
  // Two turns, separated by skips. The change of angle is drawn on twos;
  // the jump, skirt and hair keep moving through every frame.
  const cycle=fast<3.65 ? fast-.84 : fast-4.84;
  const arc=smooth(0,2.13,cycle);
  const poses=[null,0,1,2,1,0,-1,3,null];
  const n=Math.round(arc*8);
  const flip=n>=4&&n<=6;
  const lift=89*bounce+8*sin(arc*PI);
  const swing=.07*sway+.031*step+.026*sin(arc*2*PI);
  const shrink=1-.10*amount,shift=amount*(-18+6*step);
  if(poses[n]!==null){
    const src=poses[n]===-1?dancer:turn[poses[n]];
    const scale=src===dancer ? 1 : 1.072;
    draw(src,(x,y)=>{
      const dx=(src===dancer?x-1008:x)*scale*(flip?-1:1);
      const dy=(src===dancer?y-1027:y)*scale;
      const p=[dx,dy];
      p[0]+=smooth(-400,-275,dy)*smooth(-160,-279,dy)*dx*(.047*bounce-.03*dip);
      pivot(p,0,-328,.062*sin(PI*arc*4),smooth(-106,-420,dy));
      p[0]+=smooth(-71,-358,dy)*(16*sin(2*PI*arc)-8);
      return [1008+shift+p[0]*shrink,1027+p[1]-lift+12*dip*smooth(-18,-430,dy)];
    });
    return;
  }
  draw(dancer,(x,y)=>{
    const p=[x,y];
    pivot(p,985,550,.12*sway+.095*step+.16*bounce,smooth(983,846,x)*smooth(526,579,y)*smooth(670,647,y));
    pivot(p,1108,506,-.088*sway-.08*bounce,smooth(1117,1190,x)*smooth(530,393,y));
    pivot(p,1025,483,.05*sway+.045*step,smooth(542,418,y));
    const ends=smooth(117,193,abs(x-1033))*smooth(371,460,y)*smooth(583,523,y);
    p[1]-=ends*(16*rock+24*dip);
    const skirt=smooth(608,724,y)*smooth(870,787,y);
    p[0]+=(x-1036)*skirt*(.035*rock+.05*bounce);
    p[1]+=skirt*(14*sway+19*step)*(x-1018)/217;
    pivot(p,1016,805,.18*sway+.18*step,smooth(993,902,x)*smooth(775,846,y));
    pivot(p,1024,794,swing,smooth(930,588,y));
    p[0]+=smooth(1005,589,y)*(12*sway+7*step);
    p[1]+=smooth(1012,628,y)*(9*rock+16*dip)-lift;
    return [1008+(p[0]-1008)*shrink+shift,p[1]];
  });
}
export function render(t){
  if(t<=.04||t>=seconds-.07){reset();return canvas();}
  clear();
  const motion=timeAt(t);
  const {slow,fast,amount,bounce}=motion;
  decorations.forEach(([part,cx,cy,star],index)=>{
    const phase=PI*(fast<0?slow:4+fast)-.65*index;
    const pulse=amount*(.64*sin(phase)+.36*sin(phase*2));
    const scale=1+(star ? .29 : .075)*pulse+.09*bounce;
    const lift=(star?0:amount*(9+14*sin(phase)))+bounce*(cy<170?8:cy>260?80:63);
    draw(part,(x,y)=>{
      const p=[cx+(x-cx)*scale,cy+(y-cy)*scale];
      pivot(p,cx,cy,pulse*(star ? .34 : .18));
      return [p[0]+6*pulse,p[1]-lift];
    },1,38);
  });
  for(const [shade,cx,cy] of shadows){
    draw(shade,(x,y)=>[cx+(x-cx)*(1-.04*bounce),cy+(y-cy)*(1-.05*bounce)],1-.48*bounce,45);
  }
  boySteps(motion);
  twirl(motion);
  center(motion);
  return canvas();
}
