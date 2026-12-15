import { audioInfo } from '../scripts/music.mjs';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = n => String(n).padStart(2,'0');
const word = s => s.word || s.title;
const picture = (s, alt = '', cls = '') =>
  `<img class="${cls}" src="assets/${esc(s.key)}.jpg" alt="${esc(alt)}" width="1254" height="1254"${s.id === 1 ? ' fetchpriority="high"' : ''}>`;
function icon(name) {
  const paths = {
    arrow: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
    book: '<path d="M12 6C8 3 4 4 2 4.5v14c4-1 7-1 10 1.5 3-2.5 6-2.5 10-1.5v-14C20 4 16 3 12 6Zm0 0v14"/>',
    cards: '<rect x="6" y="5" width="15" height="16" rx="2.5"/><path d="M2.5 17V4Q2.5 1.5 5 1.5h11M10 10h7m-7 5h5"/>',
    expand: '<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/>',
    shrink: '<path d="M3 9h6V3m12 6h-6V3M9 21v-6H3m12 6v-6h6"/>',
    play: '<path fill="currentColor" stroke="none" d="M5 4q0-3 3-1l13 8q2 1 0 2L8 21q-3 2-3-1Z"/>',
    stop: '<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
    print: '<path d="M6 9V3h12v6m0 9h3V9H3v9h3m0-4h12v7H6Z"/>'
  };
  return `<svg class="ico ${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.9" aria-hidden="true">${paths[name]}</svg>`;
}
function head(title, css, d, lang='ko') {
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#fcf9f1">
<meta name="description" content="${esc(d.question)} 영어 유치원 Show &amp; Tell 발표, 영한 대본과 큐 카드">
<title>${esc(title)}</title>
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${css}.css">
</head>`;
}
function playButton(s) {
  if (!s.play) return '';
  const {src, markers, phraseSeconds} = audioInfo(s.key);
  const phraseAttr = phraseSeconds ? ` data-phrase-seconds="${phraseSeconds}"` : '';
  const n = Array.isArray(s.line) ? s.line.length : (s.key === 'sing' ? s.line.split(' ').length : 0);
  if (markers.length !== n) throw new Error('Check cue timing on slide ' + s.id);
  return `<div class="music">
    <button class="playback" type="button" data-markers="${markers.join(',')}"${phraseAttr} data-label="${esc(s.play)}">${icon('play')}${icon('stop')}<span>${esc(s.play)}</span></button>
    <audio preload="none" src="${src}"></audio>
    <span class="error" role="status"></span>
  </div>`;
}
function line(s,d) {
  if (s.key === 'cover') return esc(d.question);
  if (Array.isArray(s.line)) return s.line.map(x=>`<span data-note>${esc(x)}</span>`).join('<br>');
  if (s.key === 'sing') return s.line.split(' ').map(t=>`<span data-note>${esc(t)}</span>`).join(' ');
  return esc(s.line);
}
function slide(s,d) {
  const tag = s.id === 1 ? 'h1' : 'h2';
  const title = `<${tag} id="title-${s.id}">${esc(s.title)}</${tag}>`;
  const animation = s.key === 'dance'
    ? '<video hidden playsinline preload="none" aria-hidden="true" disablepictureinpicture poster="assets/dance.jpg" src="assets/dance.mp4" width="1254" height="1254"></video>'
    : '';
  const body = s.key === 'recap' ?
    `<div class="summary">${title}<div class="parade">${d.slides.slice(1,6).map(x=>
      `<figure class="${x.key}">${picture(x)}<figcaption>${esc(word(x))}</figcaption></figure>`).join('')}</div></div>` :
    `<div class="copy">${title}
      <p class="line">${line(s,d)}</p>
${playButton(s)}
    </div><div class="art">${picture(s,s.alt)}${animation}</div>`;
  return `<section class="slide ${s.key}${s.id === 1 || s.id === 8 ? ' sunshine' : ''}" id="slide-${s.id}" aria-labelledby="title-${s.id}" aria-roledescription="slide"${s.id === 1 ? '' : ' hidden'}>${body}</section>`;
}

export function presentation(d) {
  return `${head('Music: Alone or Together | Show & Tell', 'slides', d, 'en')}
<body>
  <div class="shell">
    <header class="header">
      <a class="brand" href="index.html" aria-label="Show and Tell, first slide"><img src="assets/favicon.svg" alt="" width="34" height="34">Show &amp; Tell</a>
      <nav class="tools" aria-label="발표 자료" lang="ko">
        <a href="script.html" target="_blank" rel="noopener">${icon('book')}발표 대본</a>
        <a href="cards.html" target="_blank" rel="noopener">${icon('cards')}큐 카드</a>
        <button type="button" id="fullscreen" aria-label="전체 화면" hidden>${icon('expand')}<span>전체 화면</span></button>
      </nav>
    </header>
    <main id="presentation" aria-label="Music">${d.slides.map(s=>slide(s,d)).join('\n')}</main>
    <footer class="controls">
      <div class="status" role="status" aria-live="polite" aria-atomic="true"><span id="indicator">01 / 08</span><span id="page-title">Music</span></div>
      <nav class="dots" aria-label="Go to slide">${d.slides.map(s=>`<button type="button" data-slide="${s.id}" aria-label="Slide ${s.id}: ${esc(s.title)}"${s.id === 1 ? ' aria-current="step"' : ''}><span></span></button>`).join('')}</nav>
      <div class="paging">
        <button type="button" id="previous" aria-label="Previous slide" disabled>${icon('arrow')}</button>
        <button type="button" id="next" aria-label="Next slide">${icon('arrow')}</button>
        <button type="button" id="exit" aria-label="전체 화면 종료" lang="ko">${icon('shrink')}</button>
      </div>
    </footer>
  </div>
  <script src="slides.js"></script>
</body>
</html>`;
}

function toolbar(active) {
  return `<nav class="toolbar" aria-label="발표 자료">
    <a href="index.html"><img src="assets/favicon.svg" alt="" width="24" height="24">슬라이드</a>
    ${active === 'cards' ? `<a href="script.html">${icon('book')}발표 대본</a>` : `<a href="cards.html">${icon('cards')}큐 카드</a>`}
    ${active === 'cards'
      ? `<button type="button" onclick="window.print()">${icon('print')}인쇄</button>`
      : `<a class="pdf-file" href="script-cards.pdf" target="_blank" rel="noopener">링 카드 PDF</a>`}
  </nav>`;
}

function thumbnail(s,d) {
  if(s.key==='recap') return `<div class="thumb group">${d.slides.slice(1,6).map(x=>picture(x)).join('')}</div>`;
  return picture(s,'','thumb');
}
function ringCover(d) {
  return `<aside class="ring-cover" lang="en">
    <span>Show &amp; Tell &nbsp; / &nbsp; V3</span>
    <h2>Music</h2>
    ${thumbnail(d.slides[0],d)}
    <p>${esc(d.question)}</p>
    <div>Name</div>
  </aside>`;
}
function folio(text,n,total=3) {
  return `<footer class="folio"><span lang="en">Music &nbsp; / &nbsp; Show &amp; Tell</span><span>${text} &nbsp; ${n} / ${total}</span></footer>`;
}
// Keep these phrases together on the printed cards without changing the spoken text.
function cardText(text) {
  return esc(text).replace(/(this girl|When the music is slow,|from side to side|a melody|a steady beat|on his drum|the children watch|When the music ends,|to say thank you|listen to music,|play instruments|or go to concerts)/g, '<span class="phrase">$1</span>');
}
function scriptSection(s,d) {
  return `<section class="script-section" id="script-${s.id}"${s.id%3 ? ' data-cut' : ''}>
    <div class="script-side"><a href="index.html#slide-${s.id}" target="_blank" rel="noopener" aria-label="${s.id}번 슬라이드 보기">${thumbnail(s,d)}</a></div>
    <div class="script-copy">
      <h2 lang="en"><span class="number" data-edition="Music  /  V3">${num(s.id)}</span>${esc(s.title)}</h2>
      <div class="speech" lang="en">${s.en.map(t=>`<p>${cardText(t)}</p>`).join('')}</div>
      <p class="meaning">${s.ko.map(esc).join(' ')}</p>
      <p class="action"><b>동작</b> ${esc(s.action)}</p>
    </div>
  </section>`;
}
function top(label, main, tip) {
  return `<header class="doc-title"><span lang="en">${label}</span><h1>${main}</h1><p>${tip}</p></header>`;
}
export function script(d) {
  const count=d.slides.flatMap(s=>s.en).join(' ').trim().split(/\s+/).length;
  return `${head('Music V3: 영·한 발표 대본', 'handouts',d)}
<body><main class="handouts">
  ${toolbar('script')}
  <input class="print-mode" type="radio" id="ring-print" name="format" autocomplete="off" checked>
  <input class="print-mode" type="radio" id="doc-print" name="format" autocomplete="off">
  <section class="print-options" aria-label="대본 인쇄 형식">
    <div class="formats">
      <label for="ring-print">링 카드 3쪽</label>
      <label for="doc-print">문서형 3쪽</label>
      <button type="button" onclick="window.print()">${icon('print')}인쇄</button>
    </div>
    <p class="ring-help">A4 가로 · 단면 · 실제 크기(100%)로 인쇄하세요. 슬라이드 한 장의 대본이 카드 한 장에 들어가요.<br>두 점선을 따라 자르면 99 × 210 mm 카드가 세 장씩 나와요. 마지막 칸의 표지를 맨 앞에 놓고 왼쪽 위 원을 뚫어 링에 끼우세요.</p>
    <p class="doc-help">A4 세로로 대본 2쪽과 예상 질문·어휘·연습 안내 1쪽을 인쇄해요.</p>
  </section>
  <div class="script-sheets">
    <article class="sheet script-page">
      ${top('Music &nbsp; / &nbsp; Show &amp; Tell','일상에서 만나는 음악', '영어 '+count+'단어, 동작 포함 약 2~3분. 남색 영어 문장만 말해요. 그림을 누르면 해당 슬라이드가 열려요.')}
      ${d.slides.slice(0,4).map(s=>scriptSection(s,d)).join('')}
      ${folio('영·한 발표 대본',1)}
    </article>
    <article class="sheet script-page">
      ${top('Music &nbsp; / &nbsp; Show &amp; Tell','함께 연주하고 감상해요','피아노와 북이 어울리는 소리를 들어요. 음악회에서는 연주가 끝날 때까지 기다렸다가 박수로 고마움을 전해요.')}
      ${d.slides.slice(4).map(s=>scriptSection(s,d)).join('')}
      ${folio('영·한 발표 대본',2)}
    </article>
    ${ringCover(d)}
  </div>
  <article class="sheet practice">
    ${top('Music &nbsp; / &nbsp; Practice','발표 전 함께 연습해요','그림 속 이야기를 떠올리며 대답해요. 마지막 질문은 아이가 실제로 좋아하는 방법으로 바꿔 보세요.')}
    <h2>예상 질문과 답</h2>
    ${d.questions.map(([q,a,k],i)=>`<div class="qa"><h3 lang="en"><span>${i+1}.</span> ${esc(q)}</h3><p lang="en">${esc(a)}</p><p class="meaning">${esc(k)}</p></div>`).join('')}
    <h2>그림으로 익히는 말</h2>
    <dl>${d.vocabulary.map(([en,ko])=>`<div><dt lang="en">${esc(en)}</dt><dd>${esc(ko)}</dd></div>`).join('')}</dl>
    <h2>음악을 들으며 연습해요</h2>
    <ol>
      <li><b>잠자리와 생일:</b> 오르골을 들을 때는 어떻게 느끼는지, 할머니는 왜 웃으시는지 물어봐요. 3장에서 노래를 부른다면 화면의 색이 바뀌는 대로 첫 소절만 따라 불러요.</li>
      <li><b>춤과 연주:</b> 4장에서 같은 가락이 빨라질 때 몸동작을 바꿔 봐요. 5장에서는 피아노, 북, 두 악기가 함께 나오는 순서로 들어요. 한 번은 멜로디를 흥얼거리고, 다시 들을 땐 박자를 짚어 봐요.</li>
      <li><b>발표할 때:</b> 2~6장은 약 1초 뒤에 음악이 나와요. 재생 버튼이나 P 키로 멈추거나 다시 들을 수 있어요. 소리가 안 나면 5장의 질문을 <span lang="en">“Now they’re making music together!”</span>로 바꾸고 6장에서 직접 박수를 이끌어요.</li>
    </ol>
    ${folio('연습 안내',3)}
  </article>
</main></body></html>`;
}

function card(s,d) {
  return `<article class="cue-card"${s.id%3 ? ' data-cut' : ''}>
    <div class="card-top" lang="en"><strong>${num(s.id)}</strong><span>Music &nbsp; / &nbsp; V3</span></div>
    ${thumbnail(s,d)}
    <h2 lang="en">${esc(s.title)}</h2>
    <div class="prompts" lang="en">${s.cue.map(t=>`<p>${cardText(t)}</p>`).join('')}</div>
    <p class="direction">${esc(s.move)}</p>
  </article>`;
}
export function cards(d) {
  return `${head('Music V3: 큐 카드와 한 장 요약표', 'handouts',d)}
<body><main class="handouts">
  ${toolbar('cards')}
  <header class="print-guide"><h1>발표 큐 카드</h1><p>1~3쪽은 A4 가로 · 단면 · 실제 크기(100%)로 인쇄하세요. 점선 두 곳을 잘라 왼쪽 위 원을 뚫으면 대본 카드와 같은 크기예요. 마지막 칸은 표지, 4쪽은 자르지 않고 쓰는 요약표예요.</p></header>
  <section class="sheet card-page">
    ${d.slides.map(s=>card(s,d)).join('')}
    ${ringCover(d)}
  </section>
  <article class="sheet quick">
    ${top('Music &nbsp; / &nbsp; Show &amp; Tell','한 장으로 보는 발표 순서','한 줄씩 따라가며 첫마디를 떠올려요. 동작까지 붙여서 처음부터 끝까지 해 봐요.')}
    <div class="essential" lang="en"><h2>${esc(d.question)}</h2><p>${esc(d.answer)}</p></div>
    <table><thead><tr><th>장면</th><th>첫마디</th><th>동작</th></tr></thead><tbody>${d.slides.map(s=>`<tr><th lang="en"><span class="number">${num(s.id)}</span>${esc(s.title)}</th><td lang="en">${esc(s.en[0])}</td><td>${esc(s.move)}</td></tr>`).join('')}</tbody></table>
    <section class="reminder"><h2>그림을 보며 이야기를 이어 가요</h2><p>음악이 빨라지면 춤이 어떻게 달라질까요? 피아노와 북은 각각 어떤 소리를 낼까요? 잠들기 전 혼자 듣는 음악과 공연장에서 다 같이 듣는 음악을 떠올리며 마무리해요.</p></section>
    ${folio('큐 카드',4,4)}
  </article>
</main></body></html>`;
}
