function byId(id) { return document.getElementById(id); }

export const dom = {
  editor: byId('editor'),
  preview: byId('preview'),
  tree: byId('tree'),
  statusEl: byId('status'),
  btnUp: byId('btn-up'),
  pathInput: byId('path-input'),
  saveBtn: byId('save'),
  crumbNav: byId('crumb-nav'),
  rightPane: byId('right')
};

export const state = {
  current: null,
  dirty: false,
  chunkedFile: null,
  binaryFile: null,
  loadedDirs: {},
  curPath: '',
  rootPath: '',
  treeBase: '',
  renderTimer: null
};
