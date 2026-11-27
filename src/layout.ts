import { features, movies, userColor, type Movie } from './movies';

export const chapters = [
  ['preferences', 'Preferences', 'Taste, in numbers.'],
  ['vectors', 'Vectors', 'Give those numbers a direction.'],
  ['angles', 'Angles', 'Closer directions, closer tastes.'],
  ['dot-product', 'Dot product', 'Do the math behind the match.'],
  ['recommendations', 'Recommendations', 'Find your next movie.'],
  ['beyond', 'Beyond 3D', 'The same idea, on a bigger scale.'],
] as const;

export const tuple = (values: readonly number[], decimal = true) =>
  `<span class="tuple">(${values.map((value, i) => `<span style="--tone:${features[i].color}">${decimal ? value.toFixed(2).replace(/0$/, '') : value}</span>`).join('<span class="comma">, </span>')})</span>`;

export const sliders = (id: string) => features.map(({ name, color }, i) => `
  <label class="slider-row" style="--tone:${color}" for="${id}-${i}">
    <span><i></i>${name}</span><output for="${id}-${i}"></output>
    <input id="${id}-${i}" type="range" min="0" max="1" step="0.01" data-index="${i}">
  </label>`).join('');

const arrowIcon = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true"><path d="M8 2.5v10m-4-4 4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const logo = '<svg viewBox="0 0 28 28" width="26" height="26" fill="none" aria-hidden="true"><path d="M4 23 12 5l3 11 9-5-6 12H4Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="m4 23 11-7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

function heroGraphic() {
  const project = ([x, y, z]: number[]) => [268 + 219 * x - 178 * y, 296 + 35 * x + 54 * y - 224 * z];
  const path = (a: number[], b: number[], color = '#4c5563', opacity = 1, width = 1) =>
    `<path d="M${project(a)}L${project(b)}" stroke="${color}" stroke-opacity="${opacity}" stroke-width="${width}"/>`;
  const grid = Array.from({ length: 7 }, (_, i) => i / 6).map(t =>
    path([t,0,0],[t,1,0]) + path([0,t,0],[1,t,0]) +
    path([0,t,0],[0,t,1], '#4c5563', .6) + path([0,0,t],[0,1,t], '#4c5563', .6) +
    path([t,0,0],[t,0,1], '#4c5563', .6) + path([0,0,t],[1,0,t], '#4c5563', .6)
  ).join('');
  const ends = [[1.12,0,0],[0,1.14,0],[0,0,1.08]];
  const axes = ends.map((end, i) => `<path d="M${project([0,0,0])}L${project(end)}" stroke="${features[i].color}" stroke-width="1.4" marker-end="url(#hero-${i})"/>`).join('');
  const vectors = [[.8,.6,.6],[.3,.9,.2]];
  const vectorArt = vectors.map((v, i) => {
    const [x,y] = project(v);
    const color = i ? movies[1].color : userColor;
    return `<path d="M${project([0,0,0])}L${x},${y}" stroke="${color}" stroke-width="2.6" marker-end="url(#hero-${i+3})"/>
    <path d="M${x},${y}L${project([v[0],v[1],0])}" stroke="${color}" stroke-opacity=".42" stroke-dasharray="3 5"/>`;
  }).join('');
  return `<svg class="hero-plot" viewBox="0 0 570 429" role="img" aria-label="A perspective grid with Adventure, Comedy, and Drama axes and two vectors sharing an origin.">
    <defs>${[...features.map(f=>f.color), userColor, movies[1].color].map((color,i) => `<marker id="hero-${i}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="${i < 3 ? 6 : 5}" markerHeight="${i < 3 ? 6 : 5}" orient="auto-start-reverse"><path d="M0 0 10 5 0 10Z" fill="${color}"/></marker>`).join('')}</defs>
    <path d="M90 350 268 296 487 331 309 385Z" fill="#232830"/>
    <path d="M90 350 268 296 268 72 90 126Z" fill="#20242b"/>
    <path d="M268 296 487 331 487 107 268 72Z" fill="#20242b"/>
    ${grid}${axes}
    <path d="M268 296L${project([.8,.6,.6])}Q235 216 ${project([.3,.9,.2])}Z" fill="#b7c2d3" fill-opacity=".07"/>
    <path d="M244 295Q249 267 282 260" fill="none" stroke="#b7c2d3" stroke-width="1.3" stroke-dasharray="3 3"/>
    ${vectorArt}
    <circle cx="268" cy="296" r="3.7" fill="#f1f3f7"/>
    <text x="292" y="270" fill="#c1c9d6" class="hero-theta">θ</text>
    <text x="279" y="55" fill="${features[2].color}">Z · DRAMA</text>
    <text x="519" y="349" text-anchor="end" fill="${features[0].color}">X · ADVENTURE</text>
    <text x="62" y="374" fill="${features[1].color}">Y · COMEDY</text>
    <text x="346" y="209" fill="${userColor}">YOU</text>
    <text x="158" y="285" text-anchor="end" fill="${movies[1].color}">MOVIE B</text>
  </svg>`;
}

const movieArt: Record<string, string> = {
  a: '<circle cx="155" cy="28" r="19" fill="#a8b3c3" opacity=".34"/><path d="M0 95 63 54 87 65 132 20 209 95m-97-54 20-21 24 24-19-6-9 6-6-4-10 1M33 95l44-27 24 14 25-17 47 30" fill="none" stroke="#b0bacc" stroke-opacity=".8"/>',
  b: '<path d="M27 98V43h20v55m9 0V30h20v68m9 0V50h20v48m9 0V21h20v77m9 0V38h20v60m9 0V63h20v35M0 98h220" fill="none" stroke="#a8bad3" opacity=".58"/><path d="M121 28h6v8h-6zM64 43h5v7h-5zM150 46h6v8h-6z" fill="#c1c9d6"/>',
  c: '<g fill="none" stroke="#b0a9c2" opacity=".7"><path d="M11 79q39-30 84 0t84 0 60 0M-12 88q25-22 57-15t66 14 62-4 57-12M-9 99q55-18 99-5t74-4 61-6M83 14l-14 24m45-23-16 28m53-31-16 28m46-20-10 17m-118-14-12 20"/><ellipse cx="114" cy="64" rx="44" ry="8"/><ellipse cx="114" cy="64" rx="25" ry="4"/></g>',
  d: '<g stroke="#a9b9cb" fill="none"><circle cx="118" cy="58" r="29"/><ellipse cx="118" cy="58" rx="71" ry="13" transform="rotate(-21 118 58)"/><path d="m169 18 1 4 4 1-4 1-1 4-1-4-4-1 4-1zM37 47v8m-4-4h8m149 22v6m-3-3h6" opacity=".7"/></g>',
};

function movieCard(movie: Movie) {
  return `<article class="movie-card">
    <svg class="movie-art art-${movie.id}" viewBox="0 0 220 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${movieArt[movie.id]}</svg>
    <div class="movie-body">
      <h3>${movie.name}</h3><p>${movie.description}</p>
      ${features.map(({ name,color },i) => `<div class="movie-feature" style="--tone:${color}"><span>${name}</span><span>${movie.vector[i].toFixed(2).replace(/0$/, '')}</span><div class="track"><i style="width:${movie.vector[i]*100}%"></i></div></div>`).join('')}
      ${tuple(movie.vector)}
    </div>
  </article>`;
}

function chapter(index: number, content: string, description: string) {
  const [id, label, title] = chapters[index];
  return `<section class="lesson-section" id="${id}" aria-labelledby="${id}-title">
    <header class="chapter-head">
      <div class="chapter-label"><span>${String(index+1).padStart(2,'0')}</span>${label}</div>
      <h2 id="${id}-title">${title}</h2>
      <p>${description}</p>
    </header>${content}
  </section>`;
}

export function layout() {
  return `<header class="topbar">
    <div class="shell topbar-inner">
      <a href="#top" class="brand">${logo}<span>The Similarity Lab</span></a>
      <nav aria-label="Lesson chapters">${chapters.map(([id, label],i) => `<a href="#${id}"${i === 0 ? ' aria-current="location"' : ''}>${label}</a>`).join('')}</nav>
      <div class="progress-count" aria-label="Current chapter"><span>01</span> / 06</div>
    </div>
    <div class="progress-track" role="progressbar" aria-label="Lesson scroll progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
  </header>
  <main id="top">
    <div class="hero shell">
      <div class="hero-copy">
        <div class="eyebrow"><span></span> An interactive field guide to recommendations</div>
        <h1>What makes a<br>movie <em>your</em> movie?</h1>
        <p>A little geometry can turn your taste into your next favorite film. Explore the math behind recommendations, one vector at a time.</p>
        <a class="primary hero-action" href="#preferences">Start the lesson ${arrowIcon}</a>
      </div>
      <figure class="hero-figure"><div class="figure-heading"><span>Figure 1</span><span>Finding a match in space</span></div>${heroGraphic()}<figcaption><span>Two tastes, one shared space</span><span>A smaller angle means a closer match.</span></figcaption></figure>
    </div>
    <div class="shell lesson">
      ${chapter(0, `
        <div class="section-row intro-grid">
          <div>
            <h3 class="block-title">The movie library</h3>
            <div class="movie-grid">${movies.slice(0,3).map(movieCard).join('')}</div>
            <p class="caption">Read each set of scores in the same order: Adventure, Comedy, Drama.</p>
          </div>
          <div class="panel preference-panel">
            <h3>Your movie taste</h3><p class="muted">Move the sliders to describe what you enjoy.</p>
            <div class="sliders" id="prefs-intro">${sliders('intro')}</div>
            <div class="readout"><span>Your preferences</span><div data-preferences></div></div>
          </div>
        </div>
        <div class="exercise" id="highest"><h3>Which characteristic has your highest score?</h3><div class="choice-row">${features.map(({ name,color },i) => `<button type="button" data-choice="${i}" style="--tone:${color}">${name}</button>`).join('')}</div><p class="feedback" role="status"></p></div>
      `, 'A computer can describe both movies and personal preferences with the same three scores. Each goes from 0 (none) to 1 (the maximum).')}
      ${chapter(1, `
        <div class="section-row plot-grid">
          <div class="panel plot" id="coordinate-plot"></div>
          <div class="panel build-panel">
            <h3>Build a vector</h3><p class="muted">Match Movie B, <strong>Room for Trouble</strong>. As you move each slider, watch the arrow you build change direction.</p>
            <div class="readout compact"><span>Target</span>${tuple(movies[1].vector)}</div>
            <div class="sliders" id="build-sliders">${sliders('build')}</div>
            <div class="readout compact"><span>Your build</span><div id="build-coordinates"></div></div>
            <p class="feedback" id="build-feedback" role="status"></p>
          </div>
        </div>
        <p class="caption">The dashed guides show how far your point sits along each axis.</p>
      `, 'Give each score its own axis: Adventure on X, Comedy on Y, Drama on Z. A vector is an arrow from the origin (0, 0, 0) to the point described by those three scores.')}
      ${chapter(2, `
        <div class="section-row plot-grid">
          <div class="panel angle-panel">
            <div class="angle-figure" id="angle-figure"></div>
            <div class="angle-reference" aria-label="Reference angles">${[[0,'1.000'],[30,'0.866'],[60,'0.500'],[90,'0.000']].map(([n,value]) => `<button type="button" data-angle="${n}"><strong>${n}°</strong><span>${value}</span></button>`).join('')}</div>
          </div>
          <div class="panel build-panel">
            <h3>Try lining them up</h3><p class="muted">We’ve flattened the view to make the angle easier to see. Move the movie arrow until the similarity reaches its maximum.</p>
            <label class="slider-row angle-slider" for="angle"><span>Angle</span><output for="angle" id="angle-value" aria-hidden="true"></output><input id="angle" type="range" min="0" max="90" step="1" value="45"></label>
            <label class="slider-row angle-slider length-slider" for="length"><span>Movie arrow length</span><output for="length" id="length-value" aria-hidden="true"></output><input id="length" type="range" min="45" max="100" value="85"></label>
            <div class="readout compact"><span>Cosine similarity</span><strong id="cosine-value"></strong></div>
            <meter id="similarity-meter" min="0" max="1" value="0" aria-label="Cosine similarity"></meter>
            <p class="feedback" id="angle-feedback" role="status"></p>
          </div>
        </div>
        <div class="exercise" id="angle-question"><h3>Which angle makes for a better recommendation?</h3><div class="choice-row"><button data-choice="0">15°</button><button data-choice="1">75°</button></div><p class="feedback" role="status"></p></div>
      `, 'Arrows pointing in similar directions describe similar proportions of Adventure, Comedy, and Drama. Cosine similarity measures that alignment: 1 means the same direction, and 0 means a right angle. Changing lengths alone leaves the score the same.')}
      ${chapter(3, `
        <div class="section-row math-grid">
          <div class="panel walkthrough" id="walkthrough"></div>
          <div class="panel practice" id="practice"></div>
        </div>
      `, 'How does a computer find the angle without looking at a graph? Multiply matching coordinates and add them to get the dot product. Divide by both arrow lengths to get cosine similarity. Inverse cosine turns that score into an angle.')}
      ${chapter(4, `
        <div class="section-row ranking-grid">
          <div class="ranking-side">
            <div class="panel plot" id="ranking-plot"></div>
            <div class="panel ranking-inputs"><h3>Your movie taste</h3><div class="sliders" id="prefs-ranking">${sliders('ranking')}</div><div class="readout compact"><span>Your vector</span><div data-preferences></div></div></div>
          </div>
          <div class="panel rank-panel">
            <div id="prediction">
              <h3>Predict your top match</h3><p class="muted">Which movie points most like your preference vector?</p>
              <form id="prediction-form">
                <fieldset><legend class="sr-only">Choose a movie</legend>
                  ${movies.map(movie => `<label class="prediction-option"><input type="radio" name="movie" value="${movie.id}" required><span><strong>${movie.name}</strong>${tuple(movie.vector)}</span></label>`).join('')}
                </fieldset>
                <button class="primary" type="submit">Reveal my ranking</button>
              </form>
            </div>
            <div id="ranking-results" hidden>
              <h3>Your recommendations</h3>
              <p class="feedback" id="prediction-feedback" role="status"></p>
              <p class="muted">Select a movie to highlight its vector and angle.</p>
              <p id="ranking-status" class="feedback" role="status"></p>
              <ol id="rank-list"></ol>
            </div>
          </div>
        </div>
      `, 'A content-based recommender compares what you like with what each movie contains. It repeats the cosine calculation for every movie, then puts the highest similarities and smallest angles first.')}
      ${chapter(5, `
        <div class="panel dimension-panel">
          <div class="dimension-head"><div><h3>More features, same math</h3><p class="muted" id="dimension-note"></p></div><div class="choice-row" id="dimensions" aria-label="Number of features"><button data-dim="3">3</button><button data-dim="24">24</button><button data-dim="100">100</button></div></div>
          <div class="feature-vector" id="feature-vector" aria-label="Illustration of a feature vector"></div>
        </div>
        <ol class="pipeline" aria-label="Recommendation process"><li>User preferences</li><li>Numerical representation</li><li>Vector similarity</li><li>Ranking</li><li>Personalized recommendations</li></ol>
        <div class="panel final-quiz"><h3>Check your understanding</h3><div id="final-questions"></div><p class="feedback" id="completion" role="status"></p></div>
        <div class="final-results" id="final-results" hidden><h3>Your personal watchlist</h3><div id="watchlist"></div></div>
      `, 'Real systems can use hundreds or thousands of features. Some learn those numbers from patterns in viewing history, clicks, or ratings. Computers can still multiply, add, and compare the resulting vectors. Services like Netflix and Spotify can use a mix of techniques. Cosine similarity is one option.')}
    </div>
  </main>
  <footer><div class="shell"><a class="brand" href="#top">${logo}<span>The Similarity Lab</span></a><a href="#top">Back to top</a></div></footer>`;
}
