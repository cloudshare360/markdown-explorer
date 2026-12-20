const fs = require('fs');
const { STATE_FILE } = require('./constants');

function loadState() {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  } catch (e) {
    return { file: null, expanded: [] };
  }
}

function saveState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state));
}

module.exports = { loadState, saveState };
