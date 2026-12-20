import { Component, Input, Output, EventEmitter, ElementRef, AfterViewInit, HostListener } from '@angular/core';

@Component({
  selector: 'app-editor',
  template: `
    <textarea #editorRef id="editor" rows="1" spellcheck="false"
      placeholder="Select a file from the left pane\u2026"
      [value]="value"
      [readonly]="readOnly"
      (input)="onInput($event)"
      (keydown)="onKeyDown($event)"></textarea>
  `,
  styles: []
})
export class EditorComponent implements AfterViewInit {
  @Input() value: string = '';
  @Input() readOnly: boolean = false;
  @Input() dirty: boolean = false;
  @Output() change = new EventEmitter<string>();
  @Output() save = new EventEmitter<void>();

  private renderTimer: any = null;

  constructor(private elRef: ElementRef) {}

  ngAfterViewInit(): void {
    const el = this.elRef.nativeElement.querySelector('#editor') as HTMLTextAreaElement;
    if (el) {
      el.style.height = 'auto';
      el.style.height = (el.scrollHeight + 2) + 'px';
    }
  }

  onInput(event: Event): void {
    const target = event.target as HTMLTextAreaElement;
    this.change.emit(target.value);
  }

  onKeyDown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      this.save.emit();
    }
  }

  @HostListener('window:beforeunload', ['$event'])
  beforeUnloadHandler(event: BeforeUnloadEvent): void {
    if (this.dirty) {
      event.preventDefault();
      event.returnValue = '';
    }
  }
}
