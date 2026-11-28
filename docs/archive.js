'use strict';

const storageKey = 'taverley-harbor-watch-demo-v1';
const combatants = [
  { name: 'Mira Vale', initiative: 18, maximum: 24, side: 'Harbor watch' },
  { name: 'Tidegate raider', initiative: 14, maximum: 18, side: 'Hostile' },
  { name: 'Rowan Flint', initiative: 11, maximum: 28, side: 'Harbor watch' }
];
const byId = (id) => document.getElementById(id);
const fresh = () => ({
  round: 1,
  turn: 0,
  target: 0,
  hp: combatants.map(({ maximum }) => maximum),
  notes: [],
  events: []
});

function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    const validIndex = (index) => Number.isInteger(index) && index >= 0 && index < combatants.length;
    if (saved && Number.isSafeInteger(saved.round) && saved.round >= 1 &&
        validIndex(saved.turn) && validIndex(saved.target) &&
        Array.isArray(saved.hp) && saved.hp.length === combatants.length &&
        saved.hp.every((hp, i) => Number.isInteger(hp) && hp >= 0 && hp <= combatants[i].maximum) &&
        [saved.notes, saved.events].every((list) => Array.isArray(list) && list.every((entry) => typeof entry === 'string'))) {
      return saved;
    }
  } catch {
    // A fresh demo remains usable if a stored record is unavailable.
  }
  return fresh();
}

let state = read();
function update(message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    byId('storage-warning').hidden = true;
  } catch {
    byId('storage-warning').hidden = false;
  }
  render();
  if (message) byId('status').textContent = message;
}

const buttons = combatants.map((member, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  const initiative = document.createElement('span');
  initiative.className = 'initiative';
  initiative.textContent = member.initiative;
  const name = document.createElement('span');
  name.textContent = member.name;
  const side = document.createElement('small');
  name.append(side);
  const health = document.createElement('span');
  button.append(initiative, name, health);
  button.addEventListener('click', () => {
    state.target = index;
    update('Selected ' + member.name + '.');
  });
  byId('roster').append(button);
  return { button, side, health };
});

function renderList(id, entries) {
  byId(id).replaceChildren(...entries.map((text) => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
}

function render() {
  byId('round').textContent = `Round ${state.round} · Turn ${state.turn + 1} of ${combatants.length}`;
  byId('active').textContent = 'Now acting · ' + combatants[state.turn].name;
  buttons.forEach(({ button, side, health }, index) => {
    const member = combatants[index];
    button.setAttribute('aria-pressed', String(index === state.target));
    side.textContent = member.side + (index === state.turn ? ' · Current turn' : '');
    health.textContent = `${state.hp[index]} / ${member.maximum} HP`;
  });
  const target = combatants[state.target];
  byId('target').textContent = `${target.name} · ${state.hp[state.target]} / ${target.maximum} HP`;
  renderList('events', state.events);
  renderList('entries', state.notes);
  byId('no-events').hidden = state.events.length > 0;
  byId('no-entries').hidden = state.notes.length > 0;
}

function record(message) {
  state.events = [message, ...state.events].slice(0, 12);
  update(message);
}

byId('advance').addEventListener('click', () => {
  const followTurn = state.target === state.turn;
  state.turn = (state.turn + 1) % combatants.length;
  if (state.turn === 0) state.round += 1;
  if (followTurn) state.target = state.turn;
  record(`Round ${state.round} · ${combatants[state.turn].name} takes the turn.`);
});

byId('adjust').addEventListener('submit', (event) => {
  event.preventDefault();
  const amount = byId('amount').valueAsNumber;
  if (!Number.isInteger(amount) || amount < 1 || amount > 999) return;
  const mode = event.submitter?.value;
  if (mode !== 'damage' && mode !== 'heal') return;
  const index = state.target;
  const member = combatants[index];
  const current = state.hp[index];
  const next = mode === 'damage' ? Math.max(0, current - amount) : Math.min(member.maximum, current + amount);
  if (next === current) {
    byId('status').textContent = member.name + ' is already at ' + (mode === 'damage' ? 'zero' : 'full') + ' hit points.';
    return;
  }
  state.hp[index] = next;
  record(`${member.name} ${mode === 'damage' ? 'lost' : 'recovered'} ${Math.abs(next - current)} HP · ${next} / ${member.maximum} HP.`);
});

byId('journal').addEventListener('submit', (event) => {
  event.preventDefault();
  const field = byId('entry');
  const note = field.value.trim();
  if (!note) {
    field.focus();
    return;
  }
  state.notes = [note, ...state.notes].slice(0, 50);
  field.value = '';
  update('Session note saved.');
  field.focus();
});

byId('reset').addEventListener('click', () => {
  if (!window.confirm('Reset this demo and clear its notes and encounter log from this browser?')) return;
  state = fresh();
  byId('entry').value = '';
  byId('amount').value = '1';
  update('Demo reset.');
});
render();
