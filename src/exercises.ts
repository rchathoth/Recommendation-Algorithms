import katex from 'katex';
import { angleBetween, cosine, dot } from './math';
import { defaultPreferences, features, movies, userColor } from './movies';
import { tuple } from './layout';

const math = (tex: string) => katex.renderToString(tex, { throwOnError: false });
const tex = String.raw;

export function angleFigure(degrees: number, length = 185, movieColor = movies[0].color, labels = ['You', 'Movie A']) {
  const center = [72, 226];
  const endpoint = (distance: number, angle: number) =>
    [center[0] + distance * Math.cos(angle * Math.PI / 180), center[1] - distance * Math.sin(angle * Math.PI / 180)];
  const arc = (distance: number) => `M${endpoint(distance,0)} A${distance},${distance} 0 0,0 ${endpoint(distance,degrees)}`;
  const [x,y] = endpoint(length,degrees);
  const [lx,ly] = endpoint(length + 18, degrees);
  const [tx,ty] = endpoint(69,degrees/2);
  const angleLabel = degrees < 12 ? [tx + 5, ty + 24] : [tx, ty - 7];
  return `<svg viewBox="0 0 420 280" role="img" aria-label="${labels.join(' and ')} have an angle of ${Number(degrees.toFixed(1))} degrees.">
    <defs><pattern id="grid-${labels[0].replaceAll(' ', '-')}" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#3b4350"/></pattern></defs>
    <rect x="24" y="17" width="372" height="246" fill="url(#grid-${labels[0].replaceAll(' ', '-')})"/>
    <path d="M48 226H380M72 248V22" stroke="#798596" stroke-dasharray="3 5"/>
    <path d="M${center}L${endpoint(52,0)} ${arc(52).replace(/^M[^ ]+ /,'')}Z" fill="#c4cedd" fill-opacity=".15"/>
    <path d="${arc(52)}" fill="none" stroke="#c4cedd" stroke-width="1.5"/>
    <path d="M72 226H296l-12-6m12 6-12 6" stroke="${userColor}" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M${center}L${x},${y} M${endpoint(length-12,degrees)[0] + 5*Math.sin(degrees*Math.PI/180)},${endpoint(length-12,degrees)[1]+5*Math.cos(degrees*Math.PI/180)}L${x},${y}L${endpoint(length-12,degrees)[0]-5*Math.sin(degrees*Math.PI/180)},${endpoint(length-12,degrees)[1]-5*Math.cos(degrees*Math.PI/180)}" stroke="${movieColor}" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="72" cy="226" r="4" fill="${userColor}"/>
    <text x="307" y="231" fill="${userColor}">${labels[0]}</text>
    <text x="${lx}" y="${ly - 8}" fill="${movieColor}">${labels[1]}</text>
    <text x="${angleLabel[0]}" y="${angleLabel[1]}" fill="#c4cedd">${Number(degrees.toFixed(1))}°</text>
  </svg>`;
}

export function choices(root: HTMLElement, answer: (choice: number) => { correct: boolean; message: string }) {
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('button[data-choice]')];
  const status = root.querySelector<HTMLElement>('.feedback')!;
  let selected: number | undefined;
  function update() {
    if (selected === undefined) return;
    const result = answer(selected);
    status.textContent = result.message;
    status.dataset.state = result.correct ? 'correct' : 'retry';
    buttons.forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index === selected));
    });
  }
  buttons.forEach((button, index) => {
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      selected = index;
      update();
    });
  });
  return update;
}

export function setupAngles() {
  const figure = document.querySelector<HTMLElement>('#angle-figure')!;
  const angle = document.querySelector<HTMLInputElement>('#angle')!;
  const length = document.querySelector<HTMLInputElement>('#length')!;
  const value = document.querySelector<HTMLElement>('#angle-value')!;
  const lengthValue = document.querySelector<HTMLElement>('#length-value')!;
  const similarity = document.querySelector<HTMLElement>('#cosine-value')!;
  const meter = document.querySelector<HTMLMeterElement>('#similarity-meter')!;
  const feedback = document.querySelector<HTMLElement>('#angle-feedback')!;
  const presets = [...document.querySelectorAll<HTMLButtonElement>('[data-angle]')];
  function update(announce = false) {
    const degrees = angle.valueAsNumber;
    const score = degrees === 90 ? 0 : Math.cos(degrees * Math.PI / 180);
    figure.innerHTML = angleFigure(degrees, 1.9 * length.valueAsNumber, movies[0].color, ['You', 'Movie A']);
    value.textContent = `${degrees}°`;
    angle.style.setProperty('--fill', `${degrees / 90 * 100}%`);
    angle.setAttribute('aria-valuetext', `${degrees} degrees`);
    lengthValue.textContent = `${length.value}%`;
    length.style.setProperty('--fill', `${(length.valueAsNumber - 45) / 55 * 100}%`);
    length.setAttribute('aria-valuetext', `${length.value} percent`);
    similarity.textContent = score.toFixed(3);
    meter.value = score;
    meter.style.setProperty('--fill', `${100 * score}%`);
    presets.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.angle) === degrees)));
    if (announce || feedback.textContent) {
      feedback.textContent = degrees === 0 ? 'Exactly aligned. The similarity is 1, even if one arrow is shorter.' :
        degrees === 90 ? 'A right angle gives zero similarity.' : 'Try a smaller angle to bring the arrows closer together.';
      feedback.dataset.state = degrees === 0 ? 'correct' : '';
    }
  }
  update();
  angle.addEventListener('input', () => update(true));
  length.addEventListener('input', () => update());
  presets.forEach(button => button.addEventListener('click', () => {
    angle.value = button.dataset.angle!;
    update(true);
  }));
  choices(document.querySelector<HTMLElement>('#angle-question')!, choice => ({
    correct: choice === 0,
    message: choice === 0 ? 'Yes. At 15°, the arrows point in more nearly the same direction, so cosine similarity is higher.' : 'Try again. Look for the angle that brings the arrows closer together.',
  }));
}

export function setupWalkthrough(root: HTMLElement) {
  const [a,b] = [defaultPreferences,movies[0].vector];
  const score = cosine(a,b)!;
  const angle = angleBetween(a,b)!;
  const steps = [
    { title: 'Multiply matching coordinates', body: 'Pair Adventure with Adventure, Comedy with Comedy, and Drama with Drama.',
      formula: a.map((value,i) => `\\textcolor{${features[i].color}}{${value}\\times${b[i]}}=${(value*b[i]).toFixed(2)}`) },
    { title: 'Add the three products', body: 'Their sum is the dot product. Each matching pair contributes to the total.',
      formula: [tex`\mathbf a \cdot \mathbf b = 0.72 + 0.30 + 0.42 = 1.44`] },
    { title: 'Find both vector lengths', body: 'Use Pythagoras in 3D. Square each coordinate, add the squares, and take the square root.',
      formula: [tex`\lVert\mathbf a\rVert = \sqrt{0.8^2 + 0.6^2 + 0.6^2}`, tex`\lVert\mathbf b\rVert = \sqrt{0.9^2 + 0.5^2 + 0.7^2}`] },
    { title: 'Divide by the lengths', body: 'Dividing by both lengths removes the effect of arrow size so we can compare directions.',
      formula: [tex`\cos(\theta) = \dfrac{\mathbf a\cdot\mathbf b}{\lVert\mathbf a\rVert \times \lVert\mathbf b\rVert}`,
        tex`\dfrac{1.44}{\sqrt{1.36}\times\sqrt{1.55}} \approx ${score.toFixed(3)}`] },
    { title: 'Turn that score into an angle', body: 'Inverse cosine, also called arccos, gives the angle from the full-precision score.',
      formula: [tex`\theta = \arccos\!\left(\dfrac{1.44}{\sqrt{1.36}\times\sqrt{1.55}}\right) \approx ${angle.toFixed(1)}^\circ`] },
  ];
  root.innerHTML = `<h3>Follow the calculation</h3>
    <div class="worked-vectors"><div>User <span>(a)</span> ${tuple(a)}</div><div>Movie A <span>(b)</span> ${tuple(b)}</div></div>
    <ol class="step-tabs" aria-label="Worked example steps">${steps.map((step,i) => `<li><button aria-label="Step ${i+1}: ${step.title}">${i+1}</button></li>`).join('')}</ol>
    <div class="step-body"></div>
    <div class="step-actions"><button data-back>Previous</button><button class="primary" data-next>Next step</button></div>`;
  let current = 0;
  const output = root.querySelector<HTMLElement>('.step-body')!;
  const next = root.querySelector<HTMLButtonElement>('[data-next]')!;
  const back = root.querySelector<HTMLButtonElement>('[data-back]')!;
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('.step-tabs button')];
  function render(animate = false, moveFocus = false) {
    const step = steps[current];
    output.innerHTML = `<div class="step-content"><h4 tabindex="-1">${step.title}</h4><p class="muted">${step.body}</p>
      <div class="equations">${step.formula.map(formula => `<div>${math(formula)}</div>`).join('')}</div>
      ${current === 4 ? angleFigure(angle, 178, movies[0].color, ['Example user','Movie A']) : ''}</div>`;
    if (animate) output.firstElementChild!.classList.add('step-enter');
    if (animate && current === 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      output.querySelectorAll('.equations > div').forEach((row,i) => {
        const source = root.querySelectorAll<HTMLElement>('.worked-vectors .tuple')[0].querySelectorAll<HTMLElement>('[style]')[i];
        const from = source.getBoundingClientRect();
        const to = row.getBoundingClientRect();
        row.animate([{ transform: `translate(${from.left-to.left}px,${from.top-to.top}px) scale(.75)`, opacity: .1 },
          { transform: 'none', opacity: 1 }], { duration: 360, delay: i*75, fill: 'backwards' });
      });
    }
    back.disabled = current === 0;
    next.disabled = current === steps.length - 1;
    tabs.forEach((button,i) => {
      if (i === current) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    });
    if (moveFocus) output.querySelector('h4')!.focus({ preventScroll: true });
  }
  tabs.forEach((button,i) => button.addEventListener('click', () => { current = i; render(true); }));
  next.addEventListener('click', () => { current++; render(true, next === document.activeElement && current === steps.length - 1); });
  back.addEventListener('click', () => { current--; render(true, back === document.activeElement && current === 0); });
  render();
  const firstView = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    firstView.disconnect();
    if (current === 0) render(true);
  }, { threshold: .35 });
  firstView.observe(root);
}

export function setupPractice(root: HTMLElement) {
  const a = [1,2,2];
  const b = [2,1,2];
  const steps = [
    { question: 'What is 1 × 2?', hint: 'Use the first number from each vector.', answer: 2 },
    { question: 'What is 2 × 1?', hint: 'Use the second number from each vector.', answer: 2 },
    { question: 'What is 2 × 2?', hint: 'Use the third number from each vector.', answer: 4 },
    { question: 'What is the dot product?', hint: 'Add the three products: 2 + 2 + 4.', answer: dot(a,b) },
    { question: 'How long is vector A?', hint: 'Square each number and add: 1 + 4 + 4. Then take the square root.', answer: 3 },
    { question: 'How long is vector B?', hint: 'The same squares appear in a different order: 4 + 1 + 4.', answer: 3 },
    { question: 'What is the cosine similarity?', hint: 'Divide 8 by 3 × 3. Round to two or more decimal places.', answer: cosine(a,b)! },
  ];
  root.innerHTML = `<h3>Calculate one yourself</h3><div class="worked-vectors"><div>A ${tuple(a,false)}</div><div>B ${tuple(b,false)}</div></div><div class="practice-content"></div>`;
  const content = root.querySelector<HTMLElement>('.practice-content')!;
  let index = 0;
  function render(focus = false) {
    if (index === steps.length) {
      content.innerHTML = `<div class="practice-done"><h4 tabindex="-1">You found the match.</h4><p>Dot product 8, lengths 3 and 3. The similarity is ${cosine(a,b)!.toFixed(3)} and the angle is ${angleBetween(a,b)!.toFixed(1)}°.</p>
        ${angleFigure(angleBetween(a,b)!, 182, movies[0].color, ['Vector A','Vector B'])}<button data-retry>Try again</button></div>`;
      content.querySelector('[data-retry]')!.addEventListener('click', () => { index = 0; render(true); });
      if (focus) content.querySelector('h4')!.focus();
      return;
    }
    const step = steps[index];
    content.innerHTML = `<form><p class="micro">STEP ${index+1} OF ${steps.length}</p>
      <label for="practice-answer">${step.question}</label>
      <div class="answer-row"><input id="practice-answer" type="text" inputmode="decimal" autocomplete="off" required><button class="primary" type="submit">Check answer</button></div>
      <details><summary>Show a hint</summary><p>${step.hint}</p></details>
      <p class="feedback" role="status"></p><button data-continue type="button" hidden>${index+1 === steps.length ? 'See the vectors' : 'Continue'}</button></form>`;
    const input = content.querySelector<HTMLInputElement>('input')!;
    const status = content.querySelector<HTMLElement>('.feedback')!;
    const submit = content.querySelector<HTMLButtonElement>('[type="submit"]')!;
    const next = content.querySelector<HTMLButtonElement>('[data-continue]')!;
    content.querySelector('form')!.addEventListener('submit', event => {
      event.preventDefault();
      if (submit.disabled) return;
      const raw = input.value.trim().replace(',', '.');
      const value = /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) ? Number(raw) : NaN;
      const correct = Math.abs(value - step.answer) <= .005;
      status.textContent = correct ? 'Correct!' : 'Try again. The hint can help you choose the next operation.';
      status.dataset.state = correct ? 'correct' : 'retry';
      input.setAttribute('aria-invalid', String(!correct));
      if (correct) {
        input.readOnly = true;
        submit.disabled = true;
        next.hidden = false;
        next.focus();
      } else input.focus();
    });
    next.addEventListener('click', () => { index++; render(true); });
    if (focus) input.focus();
  }
  render();
}
