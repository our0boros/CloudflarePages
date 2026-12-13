const mazeElement = document.querySelector('#maze');
const readout = document.querySelector('#readout');
const codeView = document.querySelector('#code-view');
const taskLabel = document.querySelector('#task-label');
const tracePosition = document.querySelector('#trace-position');
const stepCount = document.querySelector('#step-count');
const playButton = document.querySelector('#play');
const demoState = document.querySelector('#demo-state');
let trace;
let counterfactual;
let frame = 0;
let playback = null;

function renderMaze(step) {
  const grid = trace.grid;
  const belief = step?.belief ?? trace.steps[0].belief;
  const position = step?.pos ?? trace.start;
  const visited = new Set((belief.visited_cells ?? []).map(([row, col]) => `${row},${col}`));
  const wallMap = belief.wall_map ?? belief.known_wall_cells ?? {};
  mazeElement.style.gridTemplateColumns = `repeat(${grid[0].length}, minmax(0, 1fr))`;
  mazeElement.style.gridTemplateRows = `repeat(${grid.length}, minmax(0, 1fr))`;
  mazeElement.style.aspectRatio = `${grid[0].length} / ${grid.length}`;
  mazeElement.replaceChildren();
  grid.forEach((line, row) => line.forEach((tile, col) => {
    const cell = document.createElement('span');
    const key = `${row},${col}`;
    cell.className = 'cell';
    if (visited.has(key) && tile === 0) cell.classList.add('visited');
    if (row === trace.goal[0] && col === trace.goal[1]) {
      cell.classList.add('goal');
      cell.textContent = '◆';
    }
    if (row === position[0] && col === position[1]) {
      cell.classList.add('agent');
      cell.textContent = '●';
    }
    const local = wallMap[key];
    if (local && tile === 0) {
      local.forEach(direction => cell.classList.add(`wall-${direction}`));
      cell.title = `Observed walls: ${local.join(', ') || 'none'}`;
    }
    mazeElement.append(cell);
  }));
}

function showFrame(nextFrame) {
  frame = Math.max(0, Math.min(trace.steps.length - 1, nextFrame));
  const step = trace.steps[frame];
  renderMaze(step);
  demoState.textContent = 'RECORDED TRACE';
  taskLabel.textContent = `MAZE / TASK ${trace.task_idx} / ${frame ? `${frame} OF ${trace.transitions}` : 'INITIAL'}`;
  tracePosition.value = frame;
  stepCount.textContent = `${frame} / ${trace.transitions}`;
  const action = step.action ? `Action: ${step.action}. ` : '';
  const prediction = step.prediction ? `Model: ${step.prediction}` : 'Initial observation parsed into belief state.';
  const truth = step.truth ? ` Observed: ${step.truth}` : '';
  readout.textContent = `${action}${prediction}${truth}`;
}

function showProbe() {
  const data = counterfactual;
  frame = data.after_actions;
  const actions = data.candidates.map(item => `${item.action.replace('move ', '')}: ${item.noop ? 'blocked, stays' : `to (${item.pos.join(', ')})`}`).join(' · ');
  renderMaze({ pos: data.belief.pos, belief: data.belief });
  taskLabel.textContent = `MAZE / TASK ${data.task_idx} / COUNTERFACTUAL`;
  demoState.textContent = 'RECORDED DIAGNOSTIC';
  tracePosition.value = data.after_actions;
  stepCount.textContent = `Probe / ${data.after_actions}`;
  readout.textContent = `At (${data.belief.pos.join(', ')}), observed walls are ${data.belief.walls.join(' and ')}. ${actions}`;
}

function pause() {
  clearInterval(playback);
  playback = null;
  playButton.textContent = 'Play';
}

function togglePlayback() {
  if (playback !== null) return pause();
  if (frame === trace.steps.length - 1) showFrame(0);
  else if (demoState.textContent === 'RECORDED DIAGNOSTIC') showFrame(frame);
  playButton.textContent = 'Pause';
  playback = setInterval(() => {
    showFrame(frame + 1);
    if (frame === trace.steps.length - 1) pause();
  }, 750);
}

async function init() {
  try {
    [trace, counterfactual] = await Promise.all([
      fetch('maze-task163.json').then(response => response.json()),
      fetch('maze-task163-counterfactual.json').then(response => response.json()),
    ]);
    fetch('maze_world_model.py').then(response => response.text()).then(source => { codeView.textContent = source; }).catch(() => { codeView.textContent = 'Could not load the read-only model source.'; });
    showFrame(0);
    document.querySelectorAll('.demo-controls button').forEach(button => { button.disabled = false; });
    tracePosition.disabled = false;
  } catch {
    readout.textContent = 'Could not load the bundled Maze replay data.';
  }
}

playButton.addEventListener('click', togglePlayback);
document.querySelector('#back').addEventListener('click', () => { pause(); showFrame(frame - 1); });
document.querySelector('#step').addEventListener('click', () => { pause(); showFrame(frame + 1); });
document.querySelector('#probe').addEventListener('click', () => { pause(); showProbe(); });
document.querySelector('#reset').addEventListener('click', () => { pause(); showFrame(0); });
tracePosition.addEventListener('input', () => { pause(); showFrame(Number(tracePosition.value)); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
init();
