// Run from the repository root with Node and FFmpeg (libx264). No runtime dependencies.
import { spawn,execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { render } from './choreography.mjs';
import { N } from './stage.mjs';
import { audioInfo } from '../music.mjs';
const {seconds,src}=audioInfo('dance');
const fps=25;
const input=['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',N+'x'+N,'-r',String(fps),'-i','pipe:0'];
if(process.argv.length>2){
  for(const t of process.argv.slice(2)) {
    execFileSync('ffmpeg',[...input,'-frames:v','1','shots/'+t+'.png'],{input:render(+t)});
  }
} else {
  const ff=spawn('ffmpeg',[...input,'-i',src,'-vf','scale=960:960:flags=lanczos:out_color_matrix=bt709,format=yuv420p',
    '-c:v','libx264','-preset','slow','-crf','21','-maxrate','4500k','-bufsize','6000k','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
    '-c:a','aac','-ar','48000','-b:a','128k','-movflags','+faststart','assets/dance.mp4'],{stdio:['pipe','inherit','inherit']});
  const done=once(ff,'exit');
  for(let i=0;i<Math.round(fps*seconds);i++){
    const pixels=render(i/fps);
    if(!ff.stdin.write(pixels))await once(ff.stdin,'drain');
  }
  ff.stdin.end();
  if((await done)[0]!==0)throw new Error('Could not encode dance.mp4');
}

// Standalone, muted loop for sharing. The presentation never loads this larger file.
if(process.argv.length===2) {
  const palette='[0:v]fps=15,scale=432:432:flags=lanczos,split[a][b];'+
    '[a]palettegen=stats_mode=full:max_colors=200[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle';
  execFileSync('ffmpeg',['-loglevel','error','-y','-i','assets/dance.mp4','-filter_complex',palette,'-an','-loop','0','assets/dance.gif']);
}
