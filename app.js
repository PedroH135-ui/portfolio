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
const plane = get('.layer-plane');
const touchDiagram = matchMedia('(hover:none), (pointer:coarse)');
const pointerLight = get('.pointer-light');
const layers = all('.layer');
// The SVG paints back to front, but interactions follow Interface → API → Dados.
const plates = layers.map((_, i) => get('.piece' + i));
const copies = all('.layer-copy');
const signal = get('.signal');
// Sample each connector once. Only the light moves, without repainting SVG strokes.
function sampleWire(path) {
  const length = path.getTotalLength();
  return Array.from({length:33}, (_, i) => path.getPointAtLength(length * i / 32));
}
const downWire = sampleWire(get('#down'));
const upWire = sampleWire(get('#up'));
const signals = [downWire, downWire, upWire, upWire].map((points, leg) => {
  const shift = leg === 1 || leg === 2 ? 124 : 0;
  return points.map(({x, y}, i) => ({
    transform:`translate3d(${100*x/630}%,${100*(y+shift)/570}%,0)`,
    opacity:i === 0 || i === points.length - 1 ? 0 : 1
  }));
});
const flowDirection = get('.flow-direction');
const sequence = [0, 1, 2, 1]; // request on the right, response on the left
let step = 0;
let paused = false;
let inView = false;
let hovered = null;
let focused = null;
let packet;

function displayLayer(index) {
  for (let i = 0; i < layers.length; i++) {
    const active = index === i;
    layers[i].setAttribute('aria-pressed', String(active));
    copies[i].inert = !active;
    plates[i].classList.toggle('lit', active);
  }
}

function updateFlow() {
  const preview = hovered ?? focused;
  const manual = preview !== null || get('#layer-info').contains(document.activeElement);
  const running = inView && !document.hidden && !paused && !manual && !reduced.matches;
  stack.classList.toggle('resting', !running);
  stack.classList.toggle('exploring', preview !== null || paused);
  displayLayer(preview ?? sequence[step]);
  if (!running) {
    packet?.pause();
    return;
  }
  if (packet) {
    packet.play();
    return;
  }
  // The light also serves as the clock for each leg.
  stack.classList.toggle('returning', step >= 2);
  flowDirection.textContent = step >= 2 ? '↑ Resposta' : '↓ Requisição';
  packet = signal.animate(signals[step], {duration:4400, easing:'ease-in-out'});
  packet.onfinish = () => {
    packet = null;
    step = (step + 1) % sequence.length;
    updateFlow();
  };
}

function selectLayer(i, touch = false) {
  // A tap follows the chosen layer without stopping the automatic sequence.
  if (touch && !paused && sequence[step] === i && !stack.classList.contains('resting')) return;
  packet?.cancel();
  packet = null;
  paused = !touch && (!paused || sequence[step] !== i);
  if (sequence[step] !== i) step = sequence.indexOf(i);
  hovered = focused = null;
  updateFlow();
}

// On touch screens the SVG is visual only. Test the original vector outlines
// in local coordinates so the targets follow the plates even during scrolling.
function plateAt(x, y) {
  const point = new DOMPoint(x, y);
  const face = get('#face');
  const side = get('#side');
  return plates.findIndex(plate => {
    const matrix = plate.querySelector('.solid').getScreenCTM();
    if (!matrix) return false;
    const local = point.matrixTransform(matrix.inverse());
    if (face.isPointInFill(local) || side.isPointInFill(local)) return true;
    const dot = plate.querySelector(':scope > circle').getBoundingClientRect();
    return Math.hypot(x - dot.x - dot.width / 2, y - dot.y - dot.height / 2) <= 12;
  });
}

let tap;
plane.addEventListener('pointerdown', event => {
  tap = touchDiagram.matches && event.target === plane && event.isPrimary && event.button === 0
    ? {id:event.pointerId, x:event.clientX, y:event.clientY} : null;
});
plane.addEventListener('pointercancel', () => { tap = null; });
plane.addEventListener('pointerup', event => {
  const start = tap;
  tap = null;
  if (!start || event.pointerId !== start.id || event.target !== plane) return;
  if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) return;
  const i = plateAt(event.clientX, event.clientY);
  if (i !== -1) selectLayer(i, true);
});

layers.forEach((button, i) => {
  const piece = plates[i];
  const leader = piece.querySelector(':scope > path');
  leader.setAttribute('pathLength', '1');
  const edge = document.createElementNS('http://www.w3.org/2000/svg','path');
  edge.setAttribute('d', get('#rim').getAttribute('d'));
  edge.setAttribute('class', 'edge');
  piece.querySelector('.solid').append(edge);
  for (const target of [piece, button]) {
    target.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch' || paused || get('#layer-info').contains(document.activeElement)) return;
      hovered = i;
      updateFlow();
    });
    target.addEventListener('click', event => {
      const touch = event.pointerType === 'touch' || (touchDiagram.matches && event.detail > 0);
      selectLayer(i, touch);
    });
  }
  button.addEventListener('focus', () => {
    if (!button.matches(':focus-visible')) return;
    focused = i;
    hovered = null;
    updateFlow();
  });
  const link = copies[i].querySelector('a');
  link.addEventListener('click', () => { get(link.hash).open = true; });
});

stack.addEventListener('pointerleave', () => {
  if (hovered === null) return;
  hovered = null;
  updateFlow();
});
stack.addEventListener('focusout', event => {
  if (!get('#layer-info').contains(event.relatedTarget)) focused = null;
  queueMicrotask(updateFlow);
});
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  updateFlow();
}, {threshold:0}).observe(stack);
document.addEventListener('visibilitychange', updateFlow);
reduced.addEventListener('change', updateFlow);
updateFlow();

// Pointer tilt affects the drawing only. Scroll and touch stay native.
let tiltFrame;
function resetTilt() {
  cancelAnimationFrame(tiltFrame);
  plane.style.removeProperty('transform');
  pointerLight.style.opacity = '0';
}
plane.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || reduced.matches) return;
  cancelAnimationFrame(tiltFrame);
  tiltFrame = requestAnimationFrame(() => {
    const rect = plane.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    plane.style.transform = 'perspective(950px) rotateX(' + (-6*y) + 'deg) rotateY(' + (8*x) + 'deg)';
    pointerLight.style.transform = 'translate(' + (x * 150) + '%, ' + (y * 150) + '%)';
    pointerLight.style.opacity = '1';
  });
});
plane.addEventListener('pointerleave', resetTilt);
reduced.addEventListener('change', resetTilt);

// Each position is derived from the viewport, never from elapsed time or scroll direction.
const opening = get('.opening');
const header = get('header');
const timeline = get('.timeline');
const previousRole = get('.timeline article + article');
const cards = all('.canvas');
const trails = all('.project-trail');
const projectLinks = all('.project-nav a');
let currentProject = -1;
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
const circuit = get('.circuit');
const guides = get('.guides');
const scrollTimeline = CSS.supports('animation-timeline:scroll(root block)') &&
  CSS.supports('animation-range:0px 100px');

function positionPlates(progress, property) {
  const {unit, mobile} = layout.fold;
  const gap = (mobile ? 38 : 56) * progress;
  const lift = mobile ? -gap : -16 * progress;
  plates.forEach((plate, i) => {
    const dy = (lift + (1 - i) * gap) * unit;
    plate.style.setProperty(property, dy ? `translate3d(0,${dy}px,0)` : '');
    layers[i].style.setProperty(property, dy ? `translateY(calc(-50% + ${dy}px))` : '');
  });
  // The wires span 217 SVG units from the upper connector to the lower one.
  circuit.style.setProperty(property, progress ? `translateY(${lift * unit}px) scaleY(${1 - 2 * gap / 217})` : '');
}

function configureFold() {
  const {from, to, mobile} = layout.fold;
  const native = mobile && scrollTimeline && !reduced.matches;
  layout.fold.native = native;
  if (native) {
    positionPlates(0, 'transform');
    guides.style.opacity = '';
    stack.style.setProperty('--fold-start', from + 'px');
    stack.style.setProperty('--fold-end', to + 'px');
    positionPlates(1, '--fold-target');
  }
  stack.classList.toggle('native-fold', native);
}

// Desktop and browsers without native scroll timelines use the same geometry.
function foldStack(y, still) {
  const fold = layout.fold;
  if (fold.native) return;
  const progress = still ? 0 : smooth((y - fold.from) / (fold.to - fold.from));
  if (progress === fold.progress) return;
  fold.progress = progress;
  positionPlates(progress, 'transform');
  guides.style.opacity = progress && !fold.mobile ? 1 - progress * .7 : '';
}

function measurePage() {
  const y = scrollY;
  function bounds(el) {
    const {top, height} = el.getBoundingClientRect();
    return {top:top+y, height};
  }
  const rail = bounds(timeline).top + 14;
  const distance = Math.max(1, bounds(previousRole).top + 44 - rail);
  const drawing = stack.getBoundingClientRect();
  const unit = drawing.width / 630;
  const top = drawing.top + y;
  const from = Math.max(0, top - innerHeight * .72);
  const mobile = widthQuery.matches;
  const to = top - header.offsetHeight + (mobile ? 350 : 160) * unit;
  layout = {
    start:header.offsetHeight, rail, distance, height:document.documentElement.scrollHeight,
    fold:{from, to:Math.max(from + 310 * unit, to), unit, mobile},
    chapters:trails.map(el => bounds(el).top),
    panels:cards.map(bounds),
    sections:sections.map(bounds)
  };
  trails.forEach((el, i) => {
    const next = layout.chapters[i + 1];
    if (next) el.style.height = (next - layout.chapters[i]) + 'px';
  });
  configureFold();
  route.style.height = distance + 'px';
}
function trackReading() {
  frame = 0;
  if (!layout) measurePage();
  const {start, rail, distance, panels} = layout;
  const y = scrollY;
  const bottom = y + innerHeight;
  const space = Math.max(1, innerHeight - start);
  const still = reduced.matches;
  foldStack(y, still);
  const traveled = still ? 1 : clamp((y + start + space * .58 - rail) / distance);
  if (traveled !== layout.traveled) {
    route.style.setProperty('--traveled',traveled);
    tip.style.transform = 'translate(-50%, -50%) translateY(' + distance * traveled + 'px)';
    timeline.classList.toggle('reached', traveled >= .997);
    layout.traveled = traveled;
  }
  const line = y + start + space * .46;
  let selected = 0;
  layout.chapters.forEach((top,i) => {
    if (top <= line) selected = i;
    const next = layout.chapters[i + 1];
    if (!next) return;
    const fill = still ? 1 : clamp((line - top) / (next - top));
    if (fill !== panels[i].fill) {
      trails[i].style.setProperty('--fill', fill);
      panels[i].fill = fill;
    }
  });
  if (selected !== currentProject) {
    projectLinks[currentProject]?.removeAttribute('aria-current');
    trails[currentProject]?.classList.remove('active');
    trails[selected].classList.add('active');
    currentProject = selected;
    projectLinks[selected].setAttribute('aria-current','location');
  }
  // Move only the artwork. Interactive controls stay in the document flow.
  panels.forEach((rect, i) => {
    const travel = Math.min(space * .55, rect.height * .75);
    const reveal = still ? 1 : smooth((bottom - rect.top) / travel);
    if (rect.reveal === reveal) return;
    cards[i].style.setProperty('--reveal',reveal);
    rect.reveal = reveal;
  });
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
  play(get('.intro h1'), [{opacity:.62,transform:'translateY(14px)'},{opacity:1,transform:'none'}], 760);
  const tempo = widthQuery.matches ? 1.25 : 1;
  plates.forEach((piece, i) => {
    const offset = (1 - i) * 15;
    const draw = {delay:(330 + (2 - i) * 70) * tempo, fill:'backwards'};
    play(piece.querySelector('.solid'), [
      { translate: '0 ' + offset + '%', opacity: .68 },
      { translate: '0 0', opacity: 1 }
    ], 780 * tempo);
    play(piece.querySelector(':scope > path'), [
      { strokeDasharray: '1', strokeDashoffset: 1 },
      { strokeDasharray: '1', strokeDashoffset: 0 }
    ], 410 * tempo, draw);
    play(layers[i], [{opacity:.35}, {opacity:1}], 370 * tempo, draw);
  });
}
introduceStack();

// Local, reversible examples. Only the current tab holds the simulated state.
const finance = get('.finance');
const community = get('.community');
// Keep intermediate values out of the accessibility tree.
const amount = get('#balance span');
const reais = new Intl.NumberFormat('pt-BR');
let balanceFrame;
let shown = 2400;
function changeBalance(target) {
  cancelAnimationFrame(balanceFrame);
  get('.balance-reader').textContent = 'R$ ' + reais.format(target);
  const initial = shown;
  const start = performance.now();
  function draw(now) {
    const progress = reduced.matches ? 1 : smooth((now - start) / 450);
    shown = Math.round(initial + (target - initial) * progress);
    amount.textContent = 'R$ ' + reais.format(shown);
    if (progress < 1) balanceFrame = requestAnimationFrame(draw);
  }
  draw(start);
}
get('.finance .try').onclick = event => {
  const paid = finance.classList.toggle('done');
  changeBalance(paid ? 1750 : 2400);
  get('#bill-state').textContent = paid ? 'Pago' : 'Agendado';
  get('.finance output').textContent = paid
    ? 'Aluguel pago. A projeção continua em R$ 1.750.'
    : 'O aluguel já entra na projeção do mês.';
  event.currentTarget.textContent = paid ? 'Desfazer pagamento' : 'Confirmar pagamento';
};
get('.community .try').onclick = event => {
  const booked = community.classList.toggle('done');
  get('#count').textContent = booked ? '25 de 25 inscritos' : '24 de 25 inscritos';
  get('#availability').textContent = booked ? 'Lotado' : '1 vaga livre';
  get('.community output').textContent = booked
    ? 'Reserva confirmada. Inscrições encerradas.'
    : 'Você pode reservar a última vaga.';
  event.currentTarget.textContent = booked ? 'Cancelar reserva' : 'Reservar última vaga';
  confirmValue(get('#count'), booked ? 1 : -1);
};

const topics = all('.topics input');
const schedule = get('.study .try');
const session = get('.study output');
const agenda = get('.study-agenda');
const sessionTitle = get('.study h4');
function studyPlan(selection) {
  let offset = 0;
  const rows = selection.map(topic => {
    const row = document.createElement('li');
    const time = document.createElement('b');
    time.textContent = '16h' + String(offset).padStart(2,'0');
    row.append(time, topic.nextElementSibling.textContent);
    offset += Number(topic.value);
    return row;
  });
  agenda.replaceChildren(...rows);
  rows.forEach((row,i) => {
    play(row,[{opacity:.3,transform:'translateX(-10px)'},{opacity:1,transform:'none'}],340,{delay:70*i,fill:'backwards'});
  });
}
let saved = false;
function plan() {
  const selection = topics.filter(topic => topic.checked);
  const minutes = selection.reduce((total, topic) => total + Number(topic.value), 0);
  schedule.disabled = !minutes;
  schedule.textContent = saved ? 'Editar sessão' : 'Adicionar à agenda';
  agenda.hidden = !saved;
  sessionTitle.textContent = saved ? 'Sessão agendada' : 'Plano de estudos';
  if (saved) studyPlan(selection);
  const count = selection.length === 1 ? '1 tópico selecionado' : selection.length + ' tópicos selecionados';
  session.textContent = !minutes ? 'Escolha pelo menos um assunto.' :
    (saved ? 'Sessão de ' + minutes + ' min · até 16h' + String(minutes).padStart(2,'0')
      : count + ' · ' + minutes + ' min');
}
topics.forEach(topic => topic.onchange = plan);
schedule.onclick = () => {
  saved = get('.study').classList.toggle('done');
  plan();
  confirmValue(session, saved ? 1 : -1);
};
plan();

const jobSteps = [
  ['Vaga salva para avaliar depois.', 'Marcar como enviada'],
  ['Candidatura enviada com o currículo 02.', 'Agendar entrevista'],
  ['Entrevista marcada para quinta às 14h.', 'Recomeçar']
];
const stages = all('.job-track li');
let job = 0;
get('.jobs .try').onclick = event => {
  stages[job].removeAttribute('aria-current');
  job = (job + 1) % jobSteps.length;
  stages[job].setAttribute('aria-current','step');
  get('.interview-icon').hidden = job !== 2;
  get('.job-message').textContent = jobSteps[job][0];
  event.currentTarget.textContent = jobSteps[job][1];
  confirmValue(get('.jobs output'), job ? 1 : -1);
};

const copyMail = get('.copy-mail');
const email = get('.mail span');
const copyResult = get('.copy-result');
let copyTimer;
copyMail.hidden = false;
copyMail.addEventListener('click', async () => {
  clearTimeout(copyTimer);
  try {
    await navigator.clipboard.writeText(email.textContent);
    copyMail.classList.add('copied');
    copyResult.textContent = 'E-mail copiado!';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyMail.classList.remove('copied');
    copyResult.textContent = 'Copie o endereço selecionado.';
  }
  copyTimer = setTimeout(() => {
    copyMail.classList.remove('copied');
    copyResult.textContent = '';
  }, 2500);
});

const meter = get('.hours span');
const totalHours = all('.certs li b').reduce((sum, el) => sum + parseInt(el.textContent, 10), 0);
let scenes;
let rebuildFrame;

function createSectionEntrances() {
  sections.forEach(section => {
    const label = section.querySelector('.label');
    const title = section.querySelector('h2');
    gsap.timeline({defaults:{ease:'none'}, scrollTrigger:{
      trigger:section, start:'top bottom', end:'clamp(top 67%)', scrub:true
    }})
      .from(label,{x:-14,opacity:.4,duration:.55},0)
      .from(title,{y:22,opacity:.4,duration:.85},.15);
  });
  all('.timeline article').forEach(article => {
    gsap.from(article.querySelectorAll('h3, p'), {
      y:20,opacity:.52,stagger:.15,ease:'none',
      scrollTrigger:{trigger:article,start:'top 95%',end:'top 65%',scrub:true}
    });
  });
}

function createSkills(mobile) {
  const scrub = .2;
  // Each connector fills as the next step enters the reading area.
  all('.process li:not(:last-child)').forEach(item => {
    gsap.fromTo(item,{'--reach':0},{'--reach':1,ease:'none',
      scrollTrigger:{trigger:item,start:'top 68%',end:'bottom 68%',scrub:true}});
  });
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
}

// Assemble the three opening layers into a letter, then unfold the plane.
// The final illustration is the static default when motion is reduced.
function createFlight() {
  const length = get('#flight-path').getTotalLength();
  gsap.timeline({defaults:{ease:'power1.inOut'},scrollTrigger:{
    trigger:'.flight',start:'center 96%',end:'clamp(center 49%)',scrub:true
  }})
    .fromTo('.dispatch',{opacity:1},{opacity:0,duration:.14},.54)
    .from('.post-base',{y:117,duration:.26},0)
    .from('.post-top',{y:-117,duration:.26},0)
    .to('.post-top,.post-middle,.post-base',{opacity:0,duration:.12},.22)
    .from('.letter',{opacity:0,scaleY:.45,transformOrigin:'50% 50%',duration:.15},.19)
    .to('.letter',{scaleY:.35,rotation:-18,transformOrigin:'50% 50%',duration:.17},.51)
    .from('.paper-plane',{opacity:0,duration:.12},.56)
    .from('.paper-plane',{x:-104,y:57,scale:.57,rotation:10,transformOrigin:'50% 50%',duration:.44},.56)
    .from('.flight-origin',{opacity:0,duration:.12},.3)
    .fromTo('.trace',{strokeDasharray:length,strokeDashoffset:length},
      {strokeDashoffset:0,duration:.56,ease:'none'},.37);
}

function rebuild() {
  rebuildFrame = 0;
  scenes?.revert();
  scenes = null;
  meter.textContent = totalHours;
  get('.hour-track').style.removeProperty('--filled');
  const top = header.offsetHeight;
  const space = innerHeight - top;
  if (!reduced.matches && space > 390 && window.gsap && window.ScrollTrigger) {
    scenes = gsap.context(()=>{
      createSectionEntrances();
      createSkills(widthQuery.matches);
      createFlight();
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
  all('.tech details, .implementation').forEach(detail=>detail.addEventListener('toggle',()=>{
    addEventListener('scroll',refreshAfterReading,{passive:true});
    refreshAfterReading();
  }));
}
