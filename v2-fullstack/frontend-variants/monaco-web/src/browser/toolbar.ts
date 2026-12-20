import { state } from '../common/state.js';
import { setStatus } from '../common/utils.js';

let currentCmd: string | null = null;

export function initToolbar(onInsert: (cmd: string, sel: string) => void): void {
  const btns = document.querySelectorAll('[data-cmd]');
  for (let i = 0; i < btns.length; i++) {
    const b = btns[i] as HTMLElement;
    b.addEventListener('click', function () {
      const cmd = this.getAttribute('data-cmd');
      if (!cmd) return;
      currentCmd = cmd;
      const sel = getSelectionText();
      onInsert(cmd, sel);
    });
  }
}

export function getSelectionText(): string {
  const sel = window.getSelection();
  return sel ? sel.toString() : '';
}

export function insertMarkdown(cmd: string, sel: string): string {
  switch (cmd) {
    case 'bold': return '**' + sel + '**';
    case 'italic': return '*' + sel + '*';
    case 'strike': return '~~' + sel + '~~';
    case 'code': return '`' + sel + '`';
    case 'h1': return '# ' + sel;
    case 'h2': return '## ' + sel;
    case 'h3': return '### ' + sel;
    case 'ul': return '- ' + sel;
    case 'ol': return '1. ' + sel;
    case 'quote': return '> ' + sel;
    case 'codeblock': return '\'\'\'\n' + sel + '\n\'\'\'';
    case 'link': return '[' + sel + '](url)';
    case 'image': return '![' + sel + '](url)';
    case 'table': return '| col1 | col2 |\n| --- | --- |\n| ' + sel + '|';
    case 'hr': return '---';
    case 'undo': return sel;
    default: return sel;
  }
}
