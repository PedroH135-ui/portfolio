const get = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const widthQuery = matchMedia('(max-width:840px)');
const menu = get('.menu');
const nav = get('nav');
const chapter = get('.chapter');
const bar = get('.bar');
const cursor = get('.cursor');
const home = get('#nav a[href="#topo"]');
const progress = get('.progress i');
const chapterNumber = get('.chapter-number');
const smallNav = matchMedia('(max-width:739px)');
const links = all('#nav a[href^="#"]:not([href="#topo"])');
const sections = links.map(link => get(link.hash));

function positionCursor(link = get('#nav [aria-current]')) {
  if (smallNav.matches || bar.classList.contains('compact')) return;
  cursor.style.width = link.offsetWidth + 'px';
  cursor.style.transform = 'translateX(' + link.offsetLeft + 'px)';
}
new ResizeObserver(() => positionCursor()).observe(nav);
[home,...links].forEach(link => {
  link.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') positionCursor(link); });
  link.addEventListener('focus', () => positionCursor(link));
});
nav.addEventListener('pointerleave', () => positionCursor());
nav.addEventListener('focusout', () => positionCursor());
smallNav.addEventListener('change', () => {
  closeMenu();
  positionCursor();
});
function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
}
menu.onclick = () => {
  const open = menu.getAttribute('aria-expanded') === 'false';
  menu.setAttribute('aria-expanded', String(open));
};
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) closeMenu();
});
document.addEventListener('focusin', e => {
  if (!nav.contains(e.target) && e.target !== menu) closeMenu();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});

// One-shot feedback is interrupted immediately by a new action or reduced motion.
const playing = new Map();
const ease = 'cubic-bezier(.2,.78,.22,1)';
function stopMotion(element) {
  playing.get(element)?.cancel();
  playing.delete(element);
}
function play(element, frames, duration, options = {}) {
  stopMotion(element);
  if (reduced.matches) return;
  const animation = element.animate(frames, { duration, easing: ease, ...options });
  playing.set(element, animation);
  animation.onfinish = () => {
    if (playing.get(element) === animation) playing.delete(element);
  };
}
function confirmValue(element, direction = 1) {
  play(element, [
    { transform: 'translateY(' + direction * 8 + 'px)', opacity: .54 },
    { transform: 'translateY(0)', opacity: 1 }
  ], 270);
}

// Old bookmarks now lead to the project list.
const legacyLink = location.hash === '#caso';
if (legacyLink) history.replaceState(history.state, '', '#projetos');

function openTechnology() {
  if (location.hash === '#caso') {
    history.replaceState(history.state, '', '#projetos');
    get('#projetos').scrollIntoView({behavior:'instant'});
    return;
  }
  const target = document.getElementById(location.hash.slice(1));
  if (target?.matches('.tech details')) target.open = true;
}
openTechnology();
addEventListener('hashchange', openTechnology);

const stack = get('.stack');
all('.stack a').forEach((link, i) => {
  const piece = get('.piece' + i);
  piece.onclick = () => link.click();
  link.addEventListener('click', () => { get(link.hash).open = true; });
  const leader = piece.querySelector(':scope > path');
  leader.setAttribute('pathLength', '1');
  const edge = document.createElementNS('http://www.w3.org/2000/svg','path');
  edge.setAttribute('d', get('#rim').getAttribute('d'));
  edge.setAttribute('pathLength', '1');
  edge.setAttribute('class', 'edge');
  piece.querySelector('.solid').append(edge);
  function light(on) {
    piece.classList.toggle('lit', on);
    link.classList.toggle('lit', on);
  }
  for (const target of [piece, link]) {
    target.onpointerenter = event => {
      if (event.pointerType !== 'touch') light(true);
    };
    target.onpointerleave = event => {
      if (event.pointerType !== 'touch') light(false);
    };
    // A scroll cancels the pointer. Only a completed tap should lift the layer.
    target.addEventListener('pointerup', event => {
      if (event.pointerType === 'touch') {
        light(true);
        setTimeout(() => light(false), 280);
      }
    });
  }
  link.onfocus = () => light(true);
  link.onblur = () => light(false);
});
// Each position is derived from the viewport, never from elapsed time or scroll direction.
const opening = get('.opening');
const header = get('header');
const timeline = get('.timeline');
const previousRole = get('.timeline article + article');
const cards = all('.canvas');
const sheets = cards.map(card => card.querySelector('.sheet'));
const gallery = get('.projects');
const descriptions = all('.project-info');
const projectLinks = all('.project-nav a');
let currentProject = -1;
const wave = get('.wave');
const pieces = all('.piece');
const layerLinks = all('.stack a');
const clamp = n => Math.min(1, Math.max(0, n));
function smooth(n) {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
}
// Only measure document geometry on layout changes, never in the scroll loop.
let frame = 0;
let layout;
let activeLink = -1;
let scrollPivot = 0;
function updateDock(y, index, fraction) {
  const floating = y > 18;
  const compact = bar.classList.contains('compact');
  const locked = menu.getAttribute('aria-expanded') === 'true' || nav.contains(document.activeElement);
  bar.classList.toggle('floating', floating);
  // A short reversal should not cause the navigation to flicker under the pointer.
  if (!locked) {
    const fold = !smallNav.matches && floating && y > 120 &&
      (compact ? y > scrollPivot - 30 : y > scrollPivot + 42);
    scrollPivot = fold ? Math.max(y,scrollPivot) : Math.min(y,scrollPivot);
    if (fold !== compact) {
      bar.classList.toggle('compact',fold);
      scrollPivot = y;
      if (!fold) positionCursor();
    }
  }
  progress.style.transform = 'scaleX(' + fraction + ')';
  if (activeLink !== index) {
    (links[activeLink] || home).removeAttribute('aria-current');
    const current = links[index] || home;
    current.setAttribute('aria-current', 'location');
    chapter.textContent = current.textContent;
    chapterNumber.textContent = String(index + 1).padStart(2,'0');
    if (bar.classList.contains('compact') || smallNav.matches)
      confirmValue(chapter,index > activeLink ? 1 : -1);
    activeLink = index;
    positionCursor();
  }
}
const route = get('.route');
const tip = get('.route i');
function measurePage() {
  const y = scrollY;
  function bounds(el) {
    const {top, height} = el.getBoundingClientRect();
    return {top:top+y, height};
  }
  const rail = bounds(timeline).top + 14;
  const distance = Math.max(1, bounds(previousRole).top + 44 - rail);
  layout = {
    start:header.offsetHeight, rail, distance, height:document.documentElement.scrollHeight,
    box:opening.classList.contains('scene-open') ? null : bounds(stack),
    chapters:descriptions.map(bounds),
    panels:gallery.classList.contains('tracking') ? null : cards.map(bounds),
    footer:bounds(wave), sections:sections.map(bounds)
  };
  route.style.height = distance + 'px';
}
function trackReading() {
  frame = 0;
  if (!layout) measurePage();
  const {start, box, rail, distance, panels, footer} = layout;
  const y = scrollY;
  const bottom = y + innerHeight;
  const space = Math.max(1, innerHeight - start);
  const still = reduced.matches;
  if (box) {
    const progress = still ? 0 : smooth((y + start - box.top) / Math.max(1, box.height * .64));
    stack.style.setProperty('--join', progress * 18 + '%');
  }
  const traveled = still ? 1 : clamp((y + start + space * .58 - rail) / distance);
  if (traveled !== layout.traveled) {
    route.style.setProperty('--traveled',traveled);
    tip.style.transform = 'translate(-50%, -50%) translateY(' + distance * traveled + 'px)';
    timeline.classList.toggle('reached', traveled >= .997);
    layout.traveled = traveled;
  }
  // The descriptions stay in normal reading order. Only the illustration follows the reader.
  const line = y + start + space * .46;
  let selected = 0;
  layout.chapters.forEach((row,i) => { if (row.top <= line) selected = i; });
  if (selected !== currentProject) {
    projectLinks[currentProject]?.removeAttribute('aria-current');
    cards[currentProject]?.classList.remove('current');
    currentProject = selected;
    projectLinks[selected].setAttribute('aria-current','location');
    cards[selected].classList.add('current');
  }
  panels?.forEach((rect, i) => {
    const travel = Math.min(space * .55, rect.height * (widthQuery.matches ? 1.75 : 1.1));
    const reveal = still ? 1 : smooth((bottom - rect.top) / travel);
    if (reveal !== rect.reveal) {
      const t = 1 - reveal;
      const tilt = cards[i].classList.contains('jobs') ? 9 : -9;
      sheets[i].style.transform = t === 0 ? '' :
        `translate3d(0,${48*t}%,0) rotate(${tilt*t}deg) scale(${1-.14*t})`;
      rect.reveal = reveal;
    }
  });
  const tide = still ? 1 : smooth((bottom - footer.top) / (footer.height + 35));
  if (layout.tide !== tide) {
    wave.style.setProperty('--tide', tide);
    layout.tide = tide;
  }
  const focus = y + start + Math.min(140,space * .2);
  const percent = clamp(y / Math.max(1,layout.height - innerHeight));
  const index = percent >= .998 ? links.length - 1 :
    layout.sections.findIndex(row => row.top <= focus && row.top + row.height > focus);
  updateDock(y,index,percent);
}
function queueReading() {
  if (!frame) frame = requestAnimationFrame(trackReading);
}
function invalidateLayout() {
  layout = null;
  queueReading();
}
addEventListener('scroll', queueReading, {passive:true});
// Mobile browser chrome can resize the viewport on every scroll frame.
// Element size changes are handled by the observer below.
addEventListener('resize', queueReading);
addEventListener('pageshow', invalidateLayout);
const sizeObserver = new ResizeObserver(invalidateLayout);
[opening, ...sections].forEach(el => sizeObserver.observe(el));
reduced.addEventListener('change', () => {
  if (reduced.matches) playing.forEach((_, element) => stopMotion(element));
  invalidateLayout();
});
trackReading();

// A single opening per tab. Don't replay it when returning to a deep link.
function introduceStack() {
  if (reduced.matches || location.hash || scrollY > 0) return;
  try {
    if (sessionStorage.getItem('oceano.intro')) return;
    sessionStorage.setItem('oceano.intro', '1');
  } catch { return; }
  const tempo = widthQuery.matches ? 1.25 : 1;
  pieces.forEach((piece, i) => {
    const offset = (i - 1) * 15;
    const draw = {delay:(330 + i * 70) * tempo, fill:'backwards'};
    play(piece.querySelector('.solid'), [
      { translate: '0 ' + offset + '%', opacity: .68 },
      { translate: '0 0', opacity: 1 }
    ], 780 * tempo);
    play(piece.querySelector(':scope > path'), [
      { strokeDasharray: '1', strokeDashoffset: 1 },
      { strokeDasharray: '1', strokeDashoffset: 0 }
    ], 410 * tempo, draw);
    play(layerLinks[2-i], [{opacity:.35}, {opacity:1}], 370 * tempo, draw);
  });
}
introduceStack();

// Standalone samples: no external services or personal data.
const dialog = get('dialog');
let origin;
let updatedPreview;
function positionDialog() {
  if (!origin || reduced.matches) return;
  const sheet = origin.closest('article').querySelector('.sheet');
  const rect = sheet.getBoundingClientRect();
  const target = rect.bottom > header.offsetHeight && rect.top < innerHeight
    ? rect : origin.getBoundingClientRect();
  const x = target.left + target.width / 2 - innerWidth / 2;
  const y = target.top + target.height / 2 - innerHeight / 2;
  const small = innerWidth <= 840;
  const bound = small ? innerHeight * .2 : innerHeight * .38;
  const angle = origin.dataset.project === 'study' ? -5 : 4;
  const scale = clamp(target.width / Math.min(innerWidth * .94, 535));
  dialog.style.setProperty('--origin',
    'translate(' + x + 'px,' + Math.min(bound, Math.max(-bound, y)) +
    'px) rotate(' + angle + 'deg) scale(' + Math.max(.5, Math.min(.82,scale)) + ')');
}
const topics = all('#study input');
const schedule = get('#study button');
let saved = false;
function plan() {
  const selection = topics.filter(topic => topic.checked);
  const minutes = selection.reduce((total, topic) => total + Number(topic.value), 0);
  if (saved) {
    get('#sessionPreview').textContent = 'Terça-feira · ' + minutes + ' min';
    const rows = selection.map(topic => {
      const row = document.createElement('span');
      row.textContent = '○  ' + topic.nextSibling.textContent.trim();
      return row;
    });
    all('.study .sheet > span').forEach(row => row.remove());
    get('.study .sheet').append(...rows);
  }
  schedule.disabled = selection.length === 0;
  schedule.textContent = saved ? 'Editar sessão' : 'Adicionar à agenda';
  topics.forEach(topic => topic.disabled = saved);
  get('#study output').textContent = minutes
    ? (saved ? 'Agendado para terça-feira às 16h · ' : 'Duração da sessão · ') + minutes + ' min'
    : 'Escolha pelo menos um assunto.';
}
topics.forEach(topic => topic.onchange = () => {
  plan();
  confirmValue(get('#study output'));
});
schedule.onclick = () => {
  saved = !saved;
  plan();
  if (saved) {
    updatedPreview = get('#sessionPreview');
    topics.filter(topic => topic.checked).forEach((topic, i) => {
      play(topic.closest('label'), [{transform:'translateX(0)'},{transform:'translateX(6px)'},{transform:'translateX(0)'}], 280, {delay:i*55});
    });
  }
  confirmValue(get('#study output'), saved ? 1 : -1);
};
const jobSteps = [
  ['Salva','A vaga está na sua lista para avaliação.','Marcar como enviada'],
  ['Enviada','Candidatura registrada. O próximo passo é acompanhar o retorno.','Agendar entrevista'],
  ['Entrevista','Conversa marcada para quinta-feira às 14h.','Recomeçar']
];
let job = 0;
function jobStatus() {
  const [title, note, action] = jobSteps[job];
  get('#jobs b').textContent = title;
  get('#jobPreview').textContent = title;
  get('#jobs output').textContent = note;
  get('#jobs button').textContent = action;
}
get('#jobs button').onclick = () => {
  job = (job + 1) % jobSteps.length;
  jobStatus();
  updatedPreview = get('#jobPreview');

  confirmValue(get('#jobs b'), job ? 1 : -1);
};
all('.launch').forEach(button => {
  button.onclick = () => {
    const study = button.dataset.project === 'study';
    get('#study').hidden = !study;
    get('#jobs').hidden = study;
    get('#dialogTitle').textContent = study ? 'Plano de estudos' : 'Minha candidatura';
    plan();
    jobStatus();
    origin = button;
    updatedPreview = null;
    positionDialog();
    dialog.showModal();
    dialog.scrollTop = 0;
  };
});
get('.close').onclick = () => dialog.close();
dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
dialog.addEventListener('close', () => {
  if (!updatedPreview || dialog.open) return;
  play(updatedPreview, [{ color:'#ffffff', textShadow:'0 0 12px #81baff' },{ textShadow:'none' }], 440, {delay:180});
});

// The desktop scene stays beside the text. On phones the artwork keeps moving
// with the document, including while the profile unfolds.
const meter = get('.hours span');
const totalHours = all('.certs li b').reduce((sum, el) => sum + parseInt(el.textContent, 10), 0);
let scenes;
let rebuildFrame;

function createOpening(mobile, top, space) {
  const hero = get('.hero');
  const intro = get('.intro');
  opening.classList.add('scene-open');
  opening.classList.toggle('mobile-open', mobile);
  const object = mobile ? stack : hero;
  if (object.offsetHeight > space + 8) {
    opening.classList.remove('scene-open','mobile-open');
    return;
  }
  const room = Math.max(0, space - object.offsetHeight);
  const run = Math.round(mobile ? space * .94 : Math.min(space * .94, hero.offsetHeight));
  let start = 0;
  if (mobile) {
    // Keep the profile below the header at the end. Only offset part of the
    // scroll, so the graphic never stops or travels against the gesture.
    const offset = stack.offsetTop;
    const clearance = Math.max(32, room * .1);
    start = Math.max(0, Math.round(offset - room * .4 - Math.min(run * .22, room * .4)));
    const drift = Math.max(0, Math.min(run * .76, run + start - offset + clearance));
    opening.style.setProperty('--drift', drift + 'px');
    opening.style.setProperty('--from', start + 'px');
    opening.style.setProperty('--to', start + run + 'px');
    if (CSS.supports('animation-timeline:scroll(root)') && CSS.supports('animation-range:0px 1px')) {
      opening.classList.add('native-scroll');
    } else {
      gsap.fromTo(stack, {y:0}, {y:drift, ease:'none',
        scrollTrigger:{trigger:opening, start, end:start+run, scrub:true}});
    }
  } else {
    opening.style.setProperty('--hero-top', top + room * .2 + 'px');
  }
  const tl = gsap.timeline({defaults:{ease:'none'}, scrollTrigger:{
    trigger: opening, start:mobile ? start : 'top '+top+'px',
    end: '+=' + run, scrub:mobile ? true : .22
  }});
  // GSAP's y transform resets CSS translate. Leave translate to hover and focus.
  const shift = stack.offsetHeight * .29;
  const slide = mobile ? 'none' : 'power1.inOut';
  for (const i of [0, 1]) {
    const y = shift / (i + 1);
    tl.fromTo(get('.piece' + i), {'--layer-shift':'0px'},
      {'--layer-shift':y+'px', duration:.47, ease:slide}, 0)
      .to(layerLinks[i], {yPercent:-50, y, duration:.47, ease:slide}, 0);
  }
  tl.to('.hint',{autoAlpha:0, y:-8, duration:.13},0)
    .to('.stack a,.piece > path,.piece > circle,.guides',{autoAlpha:0,duration:.19},.19)
    .to('.diagram',{scale:.82, yPercent:8, transformOrigin:'50% 62%',
      duration:mobile ? .73 : .43, ease:mobile ? 'sine.out' : 'power2.inOut'},.27)
    .fromTo('.connection',{scaleY:0,opacity:0},{scaleY:1,opacity:.9,duration:.18},.35)
    .fromTo('.built',{autoAlpha:0,rotationX:66,scale:.56,yPercent:55,transformPerspective:800},
      {autoAlpha:1,rotationX:0,scale:1,yPercent:0,duration:.35,ease:'power2.out'},.43)
    .from('.profile-title,.profile-row',{y:10,autoAlpha:0,stagger:mobile ? .045 : .065,duration:.185},mobile ? .56 : .62);
  if (!mobile) {
    pieces.forEach((piece,i) => {
      tl.fromTo(piece.querySelector('.edge'),{'--pass':0},{'--pass':1,duration:.24},(2-i)*.13);
    });
    // Keep this text locked to the page so fast scrolling never covers the next title.
    gsap.fromTo(intro,{y:0,autoAlpha:1},{y:-run*.46,autoAlpha:0,ease:'power1.in',
      scrollTrigger:{trigger:opening,start:'top '+top+'px',end:'+='+run*.46,scrub:true}});

  }
  tl.eventCallback('onUpdate', () => {
    const packed = tl.progress() > .36;
    if (packed !== stack.classList.contains('packed')) stack.classList.toggle('packed',packed);
  });
  // The mobile progress rail already tracks reading. Keep the text legible
  // without compositing two full paragraphs on every frame.
  if (!mobile) {
    gsap.fromTo('.timeline article',{opacity:.66},{opacity:1,stagger:.42,ease:'none',
      scrollTrigger:{trigger:timeline,start:'top 88%',end:'bottom 85%',scrub:.18}});
  }
}

function createSkills(mobile) {
  const scrub = .2;
  gsap.from('.skills span',{opacity:.34,y:12,stagger:.1,ease:'none',
    scrollTrigger:{trigger:'.skills',start:'top 94%',end:mobile ? 'bottom 55%' : 'bottom 69%',scrub}});
  const count = {value:0};
  const line = get('.hour-track');
  meter.textContent = '0';
  line.style.setProperty('--filled',0);
  const tl = gsap.timeline({defaults:{ease:'none'},scrollTrigger:{
    trigger:'.certs',start:'top 85%',end:mobile ? 'clamp(bottom 62%)' : 'clamp(bottom 82%)',scrub
  }});
  tl.from('.certs li',{x:14,opacity:.45,stagger:.22,duration:.34},0)
    .to(count,{value:totalHours,duration:1,onUpdate:()=>{
      const value = String(Math.round(count.value));
      if (meter.textContent !== value) meter.textContent = value;
      line.style.setProperty('--filled',count.value/totalHours);
    }},0);
  gsap.from('footer .bottom .logo',{opacity:.4,y:-10,scrollTrigger:{
    trigger:'.wave',start:'top bottom',end:'bottom bottom-=30',scrub:true
  }});
}

function rebuild() {
  rebuildFrame = 0;
  scenes?.revert();
  scenes = null;
  opening.classList.remove('scene-open','mobile-open','native-scroll');
  stack.style.removeProperty('--join');
  stack.classList.remove('packed');
  gallery.classList.remove('tracking');
  meter.textContent = totalHours;
  get('.hour-track').style.removeProperty('--filled');
  const top = header.offsetHeight;
  const space = innerHeight - top;
  if (!reduced.matches && space > 390 && window.gsap && window.ScrollTrigger) {
    scenes = gsap.context(()=>{
      createOpening(widthQuery.matches,top,space);
      if (!widthQuery.matches && space > 460) {
        gallery.classList.add('tracking');
        sheets.forEach(sheet => sheet.style.removeProperty('transform'));
      }
      createSkills(widthQuery.matches);
    });
    ScrollTrigger.refresh();
  }
  invalidateLayout();
}
function queueRebuild() {
  if (!rebuildFrame) rebuildFrame = requestAnimationFrame(rebuild);
}
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ignoreMobileResize:true});
  // The document can be shorter while the font loads and sticky tracks are being built.
  // Restore only the current tab's reload, after the final measurements are available.
  const resumeKey = 'oceano.scroll';
  const navigationType = performance.getEntriesByType('navigation')[0]?.type;
  addEventListener('pagehide', () => {
    try { sessionStorage.setItem(resumeKey, String(scrollY)); } catch {}
  });
  document.fonts.ready.then(()=> {
    rebuild();
    if (legacyLink) {
      get('#projetos').scrollIntoView({block:'start',behavior:'instant'});
    } else if (navigationType === 'reload') {
      try {
        const y = sessionStorage.getItem(resumeKey);
        if (y !== null) window.scrollTo({top:Number(y),behavior:'instant'});
      } catch {}
    } else if (location.hash && navigationType === 'navigate') {
      const target = document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView({block:'start',behavior:'instant'});
    }
    ScrollTrigger.update();
    document.documentElement.classList.add('ready');
  });
  let width = innerWidth, height = innerHeight;
  addEventListener('resize', () => {
    if (width === innerWidth && widthQuery.matches && Math.abs(height - innerHeight) < 145) return;
    width = innerWidth;
    height = innerHeight;
    queueRebuild();
  });
  reduced.addEventListener('change', queueRebuild);
  // Don't interrupt a native anchor scroll when its destination expands.
  let refreshTimer;
  function refreshAfterReading() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(()=>{
      removeEventListener('scroll',refreshAfterReading);
      ScrollTrigger.refresh();
    },340);
  }
  all('.tech details').forEach(detail=>detail.addEventListener('toggle',()=>{
    addEventListener('scroll',refreshAfterReading,{passive:true});
    refreshAfterReading();
  }));
}
