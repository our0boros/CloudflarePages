const plot = document.querySelector('#stream-plot');
const chart = document.querySelector('#stream-chart');
const buttons = [...plot.querySelectorAll('button')];
const table = document.querySelector('#stream-data');
const number = text => parseFloat(text.replaceAll(',', ''));

// Use the published table as the exact-value fallback and the source for both views.
const steps = [...table.tHead.rows[0].cells].slice(1).map(cell => number(cell.textContent));
const series = [...table.tBodies[0].rows].map(row => [...row.cells].slice(1).map(cell => ({
  memory: number(cell.firstChild.textContent),
  latency: number(cell.querySelector('span').textContent),
})));
const styles = [
  ['#214f79', '', '●'],
  ['#9c3e2e', '8 4', '■'],
  ['#50644e', '2 5', '▲'],
];
const metrics = {
  memory: { title: 'Peak GPU allocation (MB)', min: 80, ticks: [100, 1000, 10000] },
  latency: { title: 'Median batch latency (ms)', min: 8, ticks: [10, 100, 1000, 10000] },
};
const max = 30000;
const x = step => 101 + 470 * Math.log(step / steps[0]) / Math.log(steps.at(-1) / steps[0]);

function draw(metric) {
  const { title, min, ticks } = metrics[metric];
  const y = score => 210 - 159 * Math.log(score / min) / Math.log(max / min);
  buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.metric === metric));
  chart.setAttribute('aria-label', `${title} by trajectory length. Both axes are logarithmic. Exact values are in the next table.`);
  chart.innerHTML = `<g class="research-chart-grid">
    <path d="M101 51v159h470"/>
    ${ticks.map(tick => `<path d="M101 ${y(tick)}h470"/>`).join('')}
  </g>
  <g class="research-chart-labels">
    <text x="101" y="27">${title}</text>
    ${ticks.map(tick => `<text x="88" y="${y(tick) + 6}" text-anchor="end">${tick.toLocaleString('en-US')}</text>`).join('')}
    ${steps.map(step => `<text x="${x(step)}" y="236" text-anchor="middle">${step.toLocaleString('en-US')}</text>`).join('')}
    <text x="336" y="269" text-anchor="middle">Trajectory length (steps)</text>
  </g>
  ${series.map((row, i) => {
    const [color, dash, marker] = styles[i];
    const points = row.map((value, j) => [x(steps[j]), y(value[metric])]);
    return `<polyline fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="${dash}" points="${points.join(' ')}"/>
      ${points.map(([px, py]) => `<text class="research-chart-marker" x="${px}" y="${py}" fill="${color}">${marker}</text>`).join('')}`;
  }).join('')}`;
}

buttons.forEach(button => button.addEventListener('click', () => draw(button.dataset.metric)));
draw('memory');
plot.hidden = false;
