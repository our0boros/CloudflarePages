const mazeElement = document.querySelector('#maze');
const readout = document.querySelector('#readout');
const codeView = document.querySelector('#code-view');
const taskLabel = document.querySelector('#task-label');
let trace;
let counterfactual;
let frame = 0;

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
    if (tile === 1) cell.classList.add('wall');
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
    if (local && tile === 0) cell.title = `Observed walls: ${local.join(', ') || 'none'}`;
    mazeElement.append(cell);
  }));
}

function showFrame(nextFrame) {
  frame = Math.max(0, Math.min(trace.steps.length - 1, nextFrame));
  const step = trace.steps[frame];
  renderMaze(step);
  taskLabel.textContent = `MAZE / TASK ${trace.task_idx} / ${frame ? `${frame} OF ${trace.transitions}` : 'INITIAL'}`;
  const action = step.action ? `Action: ${step.action}. ` : '';
  const prediction = step.prediction ? `Model: ${step.prediction}` : 'Initial observation parsed into belief state.';
  const truth = step.truth ? ` Observed: ${step.truth}` : '';
  readout.textContent = `${action}${prediction}${truth}`;
}

function showProbe() {
  const data = counterfactual;
  const actions = data.candidates.map(item => `${item.action.replace('move ', '')}: ${item.noop ? 'blocked, stays' : `to (${item.pos.join(', ')})`}`).join(' · ');
  renderMaze({ pos: data.belief.pos, belief: data.belief });
  taskLabel.textContent = `MAZE / TASK ${data.task_idx} / COUNTERFACTUAL`;
  readout.textContent = `At (${data.belief.pos.join(', ')}), observed walls are ${data.belief.walls.join(' and ')}. ${actions}`;
}

async function init() {
  try {
    [trace, counterfactual] = await Promise.all([
      fetch('maze-task163.json').then(response => response.json()),
      fetch('maze-task163-counterfactual.json').then(response => response.json()),
    ]);
    fetch('maze_world_model.py').then(response => response.text()).then(source => { codeView.textContent = source; }).catch(() => { codeView.textContent = 'Could not load the read-only model source.'; });
    showFrame(0);
  } catch {
    readout.textContent = 'Could not load the bundled Maze replay data.';
  }
}

document.querySelector('#back').addEventListener('click', () => showFrame(frame - 1));
document.querySelector('#step').addEventListener('click', () => showFrame(frame + 1));
document.querySelector('#probe').addEventListener('click', showProbe);
document.querySelector('#reset').addEventListener('click', () => showFrame(0));
init();
