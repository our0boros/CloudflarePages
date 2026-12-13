const rollout = document.querySelector('#rollout-table');
const success = document.querySelector('#success-data');
const horizon = document.querySelector('#chart-horizon');
const environment = document.querySelector('#chart-environment');
const chart = document.querySelector('#rollout-chart');
const values = document.querySelector('#rollout-values');

// Read the published tables so the charts and their exact-value fallback cannot drift.
function cells(table, method, backbone) {
  return [...table.tBodies[0].rows].find(row => row.cells[0].textContent === method &&
    (!backbone || row.cells[1].textContent === backbone)).cells;
}

const steps = [...rollout.tHead.rows[0].cells].slice(1).map(cell => Number(cell.textContent.split('=')[1]));
steps.forEach((step, i) => horizon.add(new Option(`k = ${step}`, i)));
const series = [
  ['PatchWorld-BeliefExec', 'BeliefExec', '#214f79', '', '●'],
  ['PatchWorld-TextRes', 'TextRes', '#176b57', '6 3', '▲'],
  ['PoE-World', 'PoE-World', '#8c541f', '2 4', '◆'],
  ['Word2World · neural', 'Word2World', '#70428d', '8 3 2 3', '■'],
].map(([method, label, color, dash, marker]) => ({
  label, color, dash, marker, scores: [...cells(rollout, method)].slice(1).map(cell => Number(cell.textContent)),
}));

const x = step => 44 + (step - 1) / (steps.at(-1) - 1) * 336;
const y = score => Math.round((156 - (score - .4) / .5 * 137) * 10) / 10;
const focusLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
focusLine.setAttribute('class', 'pw-chart-cursor');
focusLine.setAttribute('y1', 19);
focusLine.setAttribute('y2', 156);
const ticks = [.4, .5, .6, .7, .8, .9];
chart.innerHTML = `<rect class="pw-chart-hit" x="38" y="14" width="348" height="164" fill="transparent"/>
  <g class="pw-chart-grid">${ticks.map(tick =>
  `<line x1="44" x2="380" y1="${y(tick)}" y2="${y(tick)}"/>`).join('')}</g>
  <g class="pw-chart-text">${ticks.map(tick => `<text x="36" y="${y(tick) + 4}" text-anchor="end">${tick.toFixed(1)}</text>`).join('')}
  ${steps.map(step => `<text x="${x(step)}" y="174" text-anchor="middle">${step}</text>`).join('')}
  <text x="44" y="12">Macro Token F1</text><text x="212" y="196" text-anchor="middle">Prediction horizon (steps)</text></g>
  <g id="rollout-series">${series.map(({color, dash, marker, scores}) => `
    <polyline fill="none" stroke="${color}" stroke-width="2" stroke-dasharray="${dash}" points="${scores.map((score, i) => `${x(steps[i])},${y(score)}`).join(' ')}"/>
    ${scores.map((score, i) => `<text class="pw-chart-dot" data-step="${i}" fill="${color}" x="${x(steps[i])}" y="${y(score)}">${marker}</text>`).join('')}`).join('')}</g>`;
chart.insertBefore(focusLine, chart.querySelector('#rollout-series'));

function showHorizon() {
  const index = Number(horizon.value);
  focusLine.setAttribute('x1', x(steps[index]));
  focusLine.setAttribute('x2', x(steps[index]));
  chart.querySelectorAll('[data-step]').forEach(dot => dot.classList.toggle('is-selected', Number(dot.dataset.step) === index));
  values.innerHTML = series.map(({ label, color, marker, scores }) =>
    `<li><span style="color:${color}" aria-hidden="true">${marker}</span> ${label} <strong>${scores[index].toFixed(3)}</strong></li>`).join('');
}
horizon.addEventListener('change', showHorizon);
chart.addEventListener('click', event => {
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(chart.getScreenCTM().inverse());
  if (point.x < 38 || point.x > 386 || point.y < 14 || point.y > 178) return;
  const index = steps.reduce((best, step, i) =>
    Math.abs(x(step) - point.x) < Math.abs(x(steps[best]) - point.x) ? i : best, 0);
  horizon.value = index;
  showHorizon();
});
showHorizon();

const environments = [...success.tHead.rows[0].cells].slice(2);
const macro = environments.length - 1;
environment.add(new Option('All environments (macro)', macro));
environments.slice(0, -1).forEach((cell, i) => environment.add(new Option(cell.textContent, i)));
const bars = document.querySelector('#success-bars');
const backbones = {
  deepseek: 'DeepSeek-V4-Flash',
  qwen: 'Qwen3-Coder-480B',
  mimo: 'MiMo-V2.6-Flash',
};
const compared = [
  ['ReAct', 'ReAct'],
  ['POMDP-Coder', 'POMDP-Coder'],
  ['PoE-World', 'PoE-World'],
  ['PatchWorld-BeliefExec · H=3', 'BeliefExec · H=3'],
  ['PatchWorld-BeliefExec · H=1', 'BeliefExec · H=1'],
  ['PatchWorld-Simple', 'Simple · H=3', backbones.deepseek],
].map(([method, label, backbone]) => ({ label, scores: scoresFor(method, backbone) }));
function scoresFor(method, backbone) {
  return [...cells(success, method, backbone)].slice(2).map(cell => Number(cell.textContent));
}
const simple = Object.fromEntries(Object.entries(backbones).map(([key, name]) => [key, scoresFor('PatchWorld-Simple', name)]));
let selectedBackbone = 'deepseek';
bars.innerHTML = compared.map(({ label }, i) => `<li${i >= 3 ? ' class="pw-bar-patch"' : ''}><span>${label}</span><span class="pw-bar-track" aria-hidden="true"><span></span></span><strong></strong></li>`).join('');
function showEnvironment() {
  const index = Number(environment.value);
  compared.forEach(({ scores }, i) => {
    const row = bars.children[i];
    const isSimple = i === compared.length - 1;
    row.hidden = selectedBackbone !== 'deepseek' && i !== 0 && !isSimple;
    const score = (isSimple ? simple[selectedBackbone] : scores)[index];
    row.querySelector('.pw-bar-track > span').style.transform = `scaleX(${score / 100})`;
    row.querySelector('strong').textContent = `${score.toFixed(index === macro ? 1 : 0)}%`;
  });
}
environment.addEventListener('change', showEnvironment);

const offlineTable = document.querySelector('#offline-data');
const backboneButtons = [...document.querySelectorAll('.pw-backbone-tabs button')];
function selectBackbone(key) {
  selectedBackbone = key;
  const extended = key === 'deepseek';
  backboneButtons.forEach(button => button.setAttribute('aria-pressed', button.dataset.backbone === key));
  for (const body of [...offlineTable.tBodies].slice(1)) body.hidden = body.id !== `offline-${key}`;
  // Only Table 8 (DeepSeek) reports the three extended metrics in this comparison.
  for (const row of [offlineTable.tHead.rows[0], offlineTable.tBodies[0].rows[0]]) {
    [...row.cells].slice(5).forEach(cell => { cell.hidden = !extended; });
  }
  document.querySelector('#offline-scope').textContent = `${backbones[key]} · ${extended ? 'Table 8, including extended metrics.' : 'Table 2, four core metrics.'}`;
  document.querySelector('#live-scope').textContent = extended
    ? 'DeepSeek-V4-Flash synthesis. ReAct is the fixed model-free reference.'
    : `${backbones[key]} synthesis. Table 3 reports only PatchWorld-Simple (H=3) for this backbone. The controller and ReAct reference are unchanged.`;
  showEnvironment();
}
backboneButtons.forEach(button => button.addEventListener('click', () => selectBackbone(button.dataset.backbone)));
selectBackbone(selectedBackbone);
document.querySelector('#offline-backbones').hidden = false;

const views = [document.querySelector('#rollout-view'), document.querySelector('#success-view')];
const toggles = [document.querySelector('#show-rollout'), document.querySelector('#show-success')];
toggles.forEach((toggle, i) => toggle.addEventListener('click', () => {
  views.forEach((view, j) => { view.hidden = i !== j; });
  toggles.forEach((button, j) => button.setAttribute('aria-pressed', i === j));
}));
document.querySelector('#result-explorer').hidden = false;

const progress = document.querySelector('.pw-progress');
function showProgress() {
  const range = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = `scaleX(${range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 0})`;
}
progress.hidden = false;
window.addEventListener('scroll', showProgress, { passive: true });
new ResizeObserver(showProgress).observe(document.body);
showProgress();
