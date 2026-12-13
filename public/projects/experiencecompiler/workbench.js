const controls = document.querySelector('#workbench-controls');
const buttons = [...controls.querySelectorAll('button')];
const columns = document.querySelectorAll('#workbench-data [data-model]');

function showSetting(selected) {
  buttons.forEach(button => button.setAttribute('aria-pressed', button === selected));
  columns.forEach(cell => { cell.hidden = cell.dataset.model !== selected.dataset.setting; });
}

buttons.forEach(button => button.addEventListener('click', () => showSetting(button)));
showSetting(buttons[0]);
controls.hidden = false;
