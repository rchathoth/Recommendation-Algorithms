import '@fontsource/dm-serif-display/latin-400.css';
import '@fontsource/dm-serif-display/latin-400-italic.css';
import '@fontsource-variable/dm-sans';
import 'katex/dist/katex.min.css';
import './style.css';
import { rankMovies, type Vector } from './math';
import { buildColor, defaultPreferences, display, features, movies, userColor } from './movies';
import { chapters, layout, tuple } from './layout';
import { createPlot } from './plots';
import { choices, setupAngles, setupPractice, setupWalkthrough } from './exercises';

const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
element('app').innerHTML = layout();

function sliderGroup(id: string, changed: (vector: Vector) => void) {
  const root = element(id);
  const inputs = Array.from(root.querySelectorAll('input'));
  const outputs = Array.from(root.querySelectorAll('output'));
  inputs.forEach(input => input.addEventListener('input', () => {
    changed([inputs[0].valueAsNumber, inputs[1].valueAsNumber, inputs[2].valueAsNumber]);
  }));
  return (vector: Vector) => {
    inputs.forEach((input, i) => {
      input.value = String(vector[i]);
      input.style.setProperty('--fill', `${vector[i] * 100}%`);
      // Set the displayed value without making the output part of the slider's name.
      outputs[i].value = display(vector[i]);
      outputs[i].setAttribute('aria-hidden', 'true');
    });
  };
}

let preferences: Vector = defaultPreferences;
let build: Vector = [.55, .32, .45];
const coordinatesPlot = createPlot(element('coordinate-plot'), 'coordinate');
const rankingPlot = createPlot(element('ranking-plot'), 'ranking');
const userVector = () => ({ label: 'You', vector: preferences, color: userColor });
const updateHighest = choices(element('highest'), choice => {
  const best = Math.max(...preferences);
  const leaders = features.filter((_, i) => preferences[i] === best).map(feature => feature.name);
  const correct = preferences[choice] === best;
  const explanation = leaders.length === 3 ? `All three share the highest score of ${display(best)}.` :
    leaders.length === 2 ? `${leaders.join(' and ')} share the highest score of ${display(best)}.` :
      `${leaders[0]} has the highest score at ${display(best)}.`;
  return { correct, message: `${correct ? 'Correct!' : 'Look at the numbers again.'} ${explanation}` };
});
const setIntroSliders = sliderGroup('prefs-intro', updatePreferences);
const setRankSliders = sliderGroup('prefs-ranking', updatePreferences);
const setBuildSliders = sliderGroup('build-sliders', vector => {
  build = vector;
  updateCoordinatePlot();
});

function updateCoordinatePlot() {
  setBuildSliders(build);
  coordinatesPlot([userVector(), ...movies.slice(0,2).map((movie,i) => ({
    label: `Movie ${i === 0 ? 'A' : 'B'}`, legendLabel: movie.name, vector: movie.vector, color: movie.color,
  })), { label: 'Your build', vector: build, color: buildColor }], { guides: build });
  element('build-coordinates').innerHTML = tuple(build);
  const matches = build.every((value, i) => value === movies[1].vector[i]);
  const status = element('build-feedback');
  status.textContent = matches ? 'You matched Movie B. Both arrows end at the same point.' : '';
  status.dataset.state = matches ? 'correct' : '';
}
function updatePreferences(vector: Vector) {
  preferences = vector;
  setIntroSliders(vector);
  setRankSliders(vector);
  document.querySelectorAll('[data-preferences]').forEach(node => { node.innerHTML = tuple(vector); });
  updateHighest();
  updateCoordinatePlot();
  updateRankings();
  updateDimensions(dimension, false);
}

let revealed = false;
let selectedMovie: string | undefined;
const list = element('rank-list');
const rows = new Map(movies.map(movie => {
  const row = document.createElement('li');
  row.innerHTML = `<button type="button" class="rank-row" style="--movie:${movie.color}" aria-pressed="false">
    <span class="rank-position"></span><span class="rank-details"><strong>${movie.name}</strong>${tuple(movie.vector)}
    <span class="rank-metrics"><span class="rank-score"></span><span class="rank-angle"></span></span>
    <span class="rank-track" aria-hidden="true"><i></i></span></span></button>`;
  row.firstElementChild!.addEventListener('click', () => {
    selectedMovie = movie.id;
    updateRankings(false);
  });
  return [movie.id, row] as const;
}));

function updateRankings(reorder = true) {
  const ranking = rankMovies(preferences, movies);
  const leader = ranking[0];
  if (revealed && !selectedMovie && leader.rank !== null) selectedMovie = leader.movie.id;
  rankingPlot([userVector(), ...movies.map(movie => ({
    label: `Movie ${movie.id.toUpperCase()}`, legendLabel: `${movie.id.toUpperCase()} · ${movie.name}`,
    vector: movie.vector, color: movie.color,
    dim: revealed && !!selectedMovie && selectedMovie !== movie.id,
  }))], { arcs: revealed });

  if (revealed) {
    element('ranking-status').textContent = leader.rank === null ? 'Move at least one slider above zero. A zero-length arrow has no direction to compare.' : '';
    const previous = new Map([...list.children].map(row => [row, row.getBoundingClientRect().top]));
    const active = document.activeElement as HTMLElement | null;
    ranking.forEach((entry,i) => {
      const row = rows.get(entry.movie.id)!;
      const button = row.firstElementChild!;
      row.classList.toggle('top-match', entry.rank === 1);
      button.setAttribute('aria-pressed', String(entry.movie.id === selectedMovie));
      row.querySelector('.rank-position')!.textContent = entry.rank === null ? '—' : `#${entry.rank}`;
      row.querySelector('.rank-score')!.textContent = entry.similarity === null ? 'Cosine —' : `Cosine ${entry.similarity.toFixed(3)}`;
      row.querySelector('.rank-angle')!.textContent = entry.angle === null ? 'Angle —' : `Angle ${entry.angle.toFixed(1)}°`;
      row.querySelector('i')!.style.width = `${Math.max(0, entry.similarity ?? 0) * 100}%`;
      if (reorder && list.children[i] !== row) list.insertBefore(row, list.children[i] ?? null);
    });
    if (active && list.contains(active) && active !== document.activeElement) active.focus({ preventScroll: true });
    if (!motion.matches && reorder) {
      for (const [row, oldTop] of previous) {
        row.getAnimations().forEach(animation => animation.cancel());
        const offset = oldTop - row.getBoundingClientRect().top;
        if (Math.abs(offset) > .5) row.animate([{ transform: `translateY(${offset}px)` }, { transform: 'none' }],
          { duration: 260, easing: 'cubic-bezier(.2,.7,.3,1)' });
      }
    }
  }
  const watchlist = element('watchlist');
  watchlist.innerHTML = leader.rank === null ? '<p>Raise one of your preference sliders to generate a watchlist.</p>' :
    `<ol>${ranking.filter(entry => entry.rank !== null && entry.rank <= 3).map(entry => `<li><span>#${entry.rank}</span><strong>${entry.movie.name}</strong><small>${entry.similarity!.toFixed(3)} similarity</small></li>`).join('')}</ol>`;
}

element<HTMLFormElement>('prediction-form').addEventListener('submit', event => {
  event.preventDefault();
  const ranking = rankMovies(preferences, movies);
  const picked = ranking.find(entry => entry.movie.id === new FormData(event.currentTarget as HTMLFormElement).get('movie'));
  if (!picked) return;
  const top = ranking.filter(entry => entry.rank === 1);
  const feedback = element('prediction-feedback');
  if (!top.length) {
    feedback.textContent = 'There was no closest movie when you made your prediction because all three preferences were zero.';
  } else if (picked.rank === 1) {
    feedback.textContent = top.length > 1 ? 'Your pick tied for the smallest angle when you made your prediction.' :
      `You called it. ${picked.movie.name} had the smallest angle at ${picked.angle!.toFixed(1)}° when you made your prediction.`;
    feedback.dataset.state = 'correct';
  } else {
    feedback.textContent = `When you made your prediction, ${top.map(entry => entry.movie.name).join(' and ')} had the smallest angle (${top[0].angle!.toFixed(1)}°). Your pick, ${picked.movie.name}, was at ${picked.angle!.toFixed(1)}°.`;
  }
  revealed = true;
  element('prediction').hidden = true;
  element('ranking-results').hidden = false;
  updateRankings();
  const heading = element('ranking-results').querySelector('h3')!;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
});

const check = [
  { question: 'What does a vector represent in this recommendation system?', correct: 1,
    options: ['A movie’s position in the ranking', 'An ordered set of feature scores', 'A list of movie titles'],
    explanation: 'Each coordinate stores the score for one feature, in a fixed order.',
    retry: 'Think about what each coordinate stores before we rank anything.' },
  { question: 'Why does a smaller angle indicate more directional similarity?', correct: 0,
    options: ['The arrows point in more nearly the same direction', 'Both arrows get longer', 'All the coordinates become zero'],
    explanation: 'Similar directions mean similar proportions of features, even if the arrows have different lengths.',
    retry: 'Picture two arrows that share an origin. What changes when you rotate one toward the other?' },
  { question: 'Can cosine similarity work with 100 characteristics?', correct: 2,
    options: ['Only if you can draw all the axes', 'Only if the vectors are shortened to three numbers', 'Yes, compare all 100 matching coordinates'],
    explanation: 'The same dot product and length calculations work with 100 coordinates.',
    retry: 'A computer can multiply and add corresponding numbers even when there is no way to draw the space.' },
];

const finalQuestions = element('final-questions');
finalQuestions.innerHTML = check.map(({ question, options },i) => `<fieldset class="quiz-question">
  <legend><span>${i+1}.</span> ${question}</legend><div class="choice-row">${options.map((option,j) => `<button type="button" data-choice="${j}">${option}</button>`).join('')}</div><p class="feedback" role="status"></p></fieldset>`).join('');
const answered = new Set<number>();
finalQuestions.querySelectorAll<HTMLElement>('fieldset').forEach((fieldset, i) => {
  const question = check[i];
  choices(fieldset, choice => {
    const correct = question.correct === choice;
    if (correct) answered.add(i);
    else answered.delete(i);
    const completed = answered.size === check.length;
    const completion = element('completion');
    completion.textContent = completed ? 'Lesson complete! Your watchlist updates when you change your taste scores.' : '';
    completion.dataset.state = completed ? 'correct' : '';
    element('final-results').hidden = !completed;
    return { correct, message: correct ? question.explanation : `Try again. ${question.retry}` };
  });
});

let dimension = 3;
let manuallySelected = false;
const dimensionButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-dim]')];
function updateDimensions(count: number, animate = true) {
  dimension = count;
  const featureVector = element('feature-vector');
  featureVector.dataset.size = String(count);
  featureVector.innerHTML = Array.from({ length: count }, (_, i) => {
    const value = i < 3 ? preferences[i] : ((i * 59 + 23) % 101) / 100;
    const feature = features[i as 0 | 1 | 2];
    return `<div class="feature-cell" ${i > 2 ? 'aria-hidden="true"' : ''} style="--tone:${feature?.color ?? '#aab5c6'};--delay:${Math.min(i,32) * 11}ms;--level:${value}">
      ${feature ? `<span>${feature.name}</span>` : ''}<strong>${display(value)}</strong></div>`;
  }).join('');
  featureVector.classList.toggle('expanding', animate);
  element('dimension-note').textContent = count === 3 ? 'These are the three preferences you chose.' :
    `Here are ${count - 3} illustrative values alongside your three scores. Each extra feature adds one more coordinate.`;
  dimensionButtons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.dim) === count)));
}
dimensionButtons.forEach(button => button.addEventListener('click', () => {
  manuallySelected = true;
  updateDimensions(Number(button.dataset.dim));
}));
const expand = new IntersectionObserver(entries => {
  if (!entries.some(entry => entry.isIntersecting)) return;
  expand.disconnect();
  if (motion.matches) return;
  window.setTimeout(() => { if (!manuallySelected && !motion.matches) updateDimensions(24); }, 750);
  window.setTimeout(() => { if (!manuallySelected && !motion.matches) updateDimensions(100); }, 2000);
}, { threshold: .45 });
expand.observe(element('feature-vector'));

setupAngles();
setupWalkthrough(element('walkthrough'));
setupPractice(element('practice'));
updatePreferences(preferences);

const sections = chapters.map(([id]) => element(id));
const links = [...document.querySelectorAll<HTMLAnchorElement>('.topbar nav a')];
const progress = document.querySelector<HTMLElement>('.progress-track')!;
const count = document.querySelector<HTMLElement>('.progress-count span')!;
let currentChapter = -1;
function updateProgress() {
  const max = document.documentElement.scrollHeight - innerHeight;
  const percent = max > 0 ? Math.min(100, Math.max(0, scrollY / max * 100)) : 0;
  progress.style.setProperty('--progress', `${percent}%`);
  progress.setAttribute('aria-valuenow', String(Math.round(percent)));
  const index = Math.max(0, sections.findLastIndex(section => section.getBoundingClientRect().top <= Math.min(250, innerHeight * .32)));
  if (index === currentChapter) return;
  currentChapter = index;
  links.forEach((link,i) => {
    if (i === index) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
  count.textContent = String(index + 1).padStart(2, '0');
  const link = links[index];
  const nav = link.parentElement!;
  if (nav.scrollWidth > nav.clientWidth) nav.scrollLeft += link.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - link.offsetWidth) / 2;
}
let queued = false;
addEventListener('scroll', () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; updateProgress(); });
}, { passive: true });
addEventListener('resize', updateProgress);
new ResizeObserver(updateProgress).observe(element('app'));

const reveal = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    target.classList.add('chapter-enter');
    reveal.unobserve(target);
  }
}, { threshold: .3 });
sections.forEach(section => reveal.observe(section.querySelector('.chapter-head')!));
updateProgress();
