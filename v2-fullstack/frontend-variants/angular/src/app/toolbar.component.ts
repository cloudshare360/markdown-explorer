import { Component, Input, Output, EventEmitter } from '@angular/core';

const CMDS: { cmd: string; label: string }[] = [
  { cmd: 'undo', label: '\u21BA' },
  { cmd: 'bold', label: 'B' },
  { cmd: 'italic', label: 'I' },
  { cmd: 'strike', label: 'S' },
  { cmd: 'code', label: '<>' },
  { cmd: 'h1', label: 'H1' },
  { cmd: 'h2', label: 'H2' },
  { cmd: 'h3', label: 'H3' },
  { cmd: 'ul', label: '\u2022 List' },
  { cmd: 'ol', label: '1. List' },
  { cmd: 'quote', label: '\u300E' },
  { cmd: 'codeblock', label: 'Code block' },
  { cmd: 'link', label: '\u2709' },
  { cmd: 'image', label: '\u2709\uFE0F' },
  { cmd: 'table', label: 'Table' },
  { cmd: 'hr', label: '\u2500\u2500\u2500' }
];

function insert(cmd: string, sel: string): string {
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

@Component({
  selector: 'app-toolbar',
  template: `
    <div id="toolbar">
      <button *ngFor="let c of cmds" [attr.data-cmd]="c.cmd" [title]="c.cmd"
        (click)="onClick(c.cmd)" class="toolbar-btn">{{ c.label }}</button>
      <span class="sep"></span>
    </div>
  `,
  styles: []
})
export class ToolbarComponent {
  @Input() editorValue: string = '';
  @Input() dirty: boolean = false;
  @Output() change = new EventEmitter<string>();
  @Output() save = new EventEmitter<void>();

  cmds = CMDS;

  onClick(cmd: string): void {
    const sel = window.getSelection() ? window.getSelection()!.toString() : '';
    const snippet = insert(cmd, sel);
    const el = document.getElementById('editor') as HTMLTextAreaElement;
    if (el && typeof el.setRangeText === 'function') {
      const start = el.selectionStart, end = el.selectionEnd;
      el.setRangeText(snippet, start, end, 'end');
      el.focus();
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    this.change.emit(snippet);
  }
}
