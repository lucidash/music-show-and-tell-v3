import { readFile, writeFile, mkdir, cp, rm, access } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { presentation, script, cards } from '../src/pages.mjs';
import { writeAudio } from './music.mjs';

const path = x => new URL('../' + x, import.meta.url);
const read = x => readFile(path(x), 'utf8');
const data = JSON.parse(await read('src/content.json'));
const scenes = ['cover','listen','sing','dance','play','concert','recap','bye'];
if (data.slides.length !== scenes.length) throw new Error('This presentation needs 8 slides.');
for (const [i, s] of data.slides.entries()) {
  if (s.id !== i+1 || s.key !== scenes[i] || !s.en.length || s.en.length !== s.ko.length ||
      !s.action || !s.move || !s.cue.length || !s.alt) throw new Error('Invalid slide ' + (i+1));
  if (s.key !== 'recap') await access(path('assets/' + s.key + '.jpg'));
}
if (!data.slides[0].en.includes(data.question) || !data.slides[6].en.includes(data.answer)) {
  throw new Error('Opening question and answer must match the script.');
}
execFileSync(process.execPath,['--check',fileURLToPath(path('src/slides.js'))]);
await writeAudio(path('assets/'));
const pages = { 'index.html': presentation(data), 'script.html': script(data), 'cards.html': cards(data) };
for (const [name, html] of Object.entries(pages)) await writeFile(path(name), html);
const speech = data.slides.map(s=>s.en.join('\n')).join('\n\n')+'\n';
await writeFile(path('speech.txt'), speech);
await cp(path('src/slides.js'), path('slides.js'));
await writeFile(path('.nojekyll'), '');
const styles = {};
for (const file of ['slides.css','handouts.css']) {
  styles[file] = (await read('src/fonts.css')) + (await read('src/' + file));
  await writeFile(path(file),styles[file]);
}
for(const [name,html] of Object.entries({...pages,...styles})) {
  for (const [,link] of html.matchAll(/(?:src=|href=|url\()"([^"]+)"/g)) {
    if (/^(https?:)?\/\//.test(link)) throw new Error('External dependency: ' + link);
    const local = link.split('#')[0];
    if (local) await access(path(local)).catch(()=>{throw new Error(name + ' missing: ' + local);});
  }
}
for (const [file,pattern,n] of [
  ['index.html',/aria-roledescription="slide"/g,8], ['index.html',/<audio /g,5], ['index.html',/<video /g,1],
  ['script.html',/class="script-section"/g,8], ['cards.html',/class="cue-card"/g,8]
]) {
  if ((pages[file].match(pattern) || []).length !== n) throw new Error(file+' count mismatch for '+pattern);
}
await rm(path('dist/'),{recursive:true,force:true});
await mkdir(path('dist/'));
for (const name of [...Object.keys(pages),...Object.keys(styles),'slides.js','script-cards.pdf','speech.txt','.nojekyll','assets']) {
  await cp(path(name),path('dist/'+name),{recursive:true});
}
console.log('Verified: 8 scenes, 5 audio controls, 8 bilingual sections, 8 cue cards, ' +
  speech.trim().split(/\s+/).length + ' spoken words. Offline site in dist/.');
