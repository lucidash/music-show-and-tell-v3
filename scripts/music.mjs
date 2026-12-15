/** Five short, locally synthesized musical examples. No samples or external players. */
import { writeFile } from 'node:fs/promises';
const rate = 24000;
const tau = 2 * Math.PI;
const pitch = note => 440 * 2 ** ((note-69)/12);
const birthdayPhrase = 4.1;
const examples = {
  listen:  { seconds: 6.2, markers: [] },
  sing:    { seconds: 2 * birthdayPhrase, phraseSeconds: birthdayPhrase, markers: [0.18, 0.82, 2.10, 2.74] },
  dance:   { seconds: 6.8, markers: [0.16, 3.36] },
  play:    { seconds: 7.3, markers: [0.16, 2.40, 4.64] },
  concert: { seconds: 6.1, markers: [] }
};

export function audioInfo(key) {
  if (!examples[key]) throw new Error('Unknown musical scene: ' + key);
  return { src: 'assets/' + key + '.wav', ...examples[key] };
}

function synth(key, {seconds,markers}) {
  const samples = new Float64Array(Math.ceil(seconds * rate));
  const mix = (at, duration, voice) => {
    const offset = Math.round(rate * at);
    const count = Math.min(Math.round(duration * rate), samples.length - offset);
    for (let i = 0; i < count; i++) {
      const fade = Math.min(1,(count-i) / (rate*0.06));
      samples[offset+i] += fade * voice(i / rate);
    }
  };
  function keys(at, midi, duration, volume, isBox=false) {
    const w = tau*pitch(midi);
    mix(at, duration, t => {
      const a = (1-Math.exp(-280*t)) * Math.exp(-(isBox ? 2.6 : 2.9)*t/duration);
      const sound = Math.sin(w*t)
        + (isBox ? .12 : .46)*Math.sin(2.001*w*t)*Math.exp(-1.7*t)
        + (isBox ? .06 : .22)*Math.sin(3.003*w*t)*Math.exp(-4*t)
        + (isBox ? .21 : .09)*Math.sin((isBox ? 4.14 : 4.012)*w*t)*Math.exp(-7*t)
        + .08*Math.sin(1.003*w*t);
      return a * volume * sound;
    });
  }
  let seed = 517;
  function drum(at, vol, hz) {
    mix(at, .45, t => {
      const phase = tau*hz*(t + .006*(1-Math.exp(-70*t)));
      const body = Math.sin(phase)+.39*Math.sin(phase*1.59)+.16*Math.sin(phase*2.12);
      const grain = (seed=(seed*16807)%2147483647)/1073741824-1;
      return vol*Math.min(1,t*1300)*(body*Math.exp(-9*t)+.32*grain*Math.exp(-90*t));
    });
  }
  function bow(at, note, duration, vol) {
    const w=tau*pitch(note);
    const partials = note<60 ? [1,.78,.38,.19,.23,.16,.12,.07,.035] : [1,.51,.29,.24,.13,.10,.08,.06,.04];
    mix(at, duration+.16, t => {
      const attack = Math.min(1,t/.105);
      const release = Math.min(1,(duration+.16-t)/.23);
      const phase = w * (t+.0001*attack*Math.sin(tau*5.4*t));
      let value=0;
      for (let h=0;h<partials.length;h++) value += partials[h]*Math.sin((h+1)*phase + h*.42);
      return .63*value*attack*release*vol*(.92+.08*Math.sin(tau*3.7*t));
    });
  }
  if(key==='listen') {
    // Slow, overlapping music-box notes, fading out at the pillow.
    [79,76,72,71,69,67,72].forEach((n,i)=>keys(.1+i*.74,n,1.65,.49,true));
    [48,53,48].forEach((n,i)=>keys(.1+i*2.22,n+12,1.6,.11,true));
  } else if(key==='sing') {
    // Opening phrase of Happy Birthday to You in F. Two syllables on each of the first two words.
    const [a,b,c,d]=markers;
    const onsets=[a,a+.48,b,b+.64,c,d];
    for (const start of [0, birthdayPhrase]) {
      [60,60,62,60,65,64].forEach((n,i)=>keys(start+onsets[i],n,(onsets[i+1] || 4.04)-onsets[i]+.035,.78));
    }
  } else if(key==='dance') {
    // The same four notes return at twice the speed.
    const [slow,quick]=markers;
    [64,67,69,67].forEach((n,i)=> {
      keys(slow+i*.80,n,.88,.78);
      keys(slow+i*.80,[48,55,53,55][i],.7,.28);
    });
    [64,67,69,67,65,64,62,60].forEach((n,i)=>{
      keys(quick+i*.4,n,i===7?.54:.35,.73);
      keys(quick+i*.4,[48,55,53,55,53,52,55,48][i],.28,.39);
      drum(quick+i*.4,.29,i%2?235:123);
    });
  } else if(key==='play') {
    // Four beats per example. Melody first, drum alone, then the two parts together.
    const [piano,beat,both]=markers;
    for (const start of [piano,both]) {
      [60,64,67,64,60].forEach((n,i)=>keys(start+[0,.56,.84,1.12,1.68][i],n,[.54,.29,.29,.54,.56][i],.73));
    }
    for (const start of [beat,both]) {
      for(let i=0;i<4;i++) drum(start+i*.56,i===0?.78:.65,i%2?164:146);
    }
  } else if(key==='concert') {
    // Bowed-string duet with a slow resolving phrase and a small hall tail.
    [67,71,74,76,74,72,71,67].forEach((n,i)=>bow(.12+i*.60,n,i===7?1.32:.58,.58));
    [43,47,48,50,43].forEach((n,i)=>bow(.12+1.2*i,n,i===4?.84:1.13,.45));
    for(const [delay,gain] of [[.043,.12],[.079,.085],[.123,.06]]) {
      const delta = Math.round(rate*delay);
      for(let i=delta;i<samples.length;i++) samples[i]+=gain*samples[i-delta];
    }
  }
  const peak = samples.reduce((p,x)=>Math.max(p,Math.abs(x)),0);
  if(!Number.isFinite(peak) || peak===0) throw new Error('Empty track: '+key);
  const wav = Buffer.alloc(44+2*samples.length);
  wav.write('RIFF',0); wav.writeUInt32LE(wav.length-8,4); wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16); wav.writeUInt16LE(1,20); wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(rate,24); wav.writeUInt32LE(rate*2,28); wav.writeUInt16LE(2,32);
  wav.writeUInt16LE(16,34); wav.write('data',36); wav.writeUInt32LE(wav.length-44,40);
  const level = key==='listen' ? 11700 : 20900;
  samples.forEach((x,i)=>wav.writeInt16LE(Math.round(x*level/peak),44+2*i));
  return wav;
}
export async function writeAudio(dir) {
  for(const [key, info] of Object.entries(examples)) {
    await writeFile(new URL(key+'.wav',dir),synth(key,info));
  }
}
