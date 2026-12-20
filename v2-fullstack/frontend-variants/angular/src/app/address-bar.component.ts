import { Component, Input, Output, EventEmitter, ElementRef, AfterViewInit } from '@angular/core';

@Component({
  selector: 'app-address-bar',
  template: `
    <div style="display:flex;gap:5px;align-items:center">
      <textarea #pathInput id="path-input" rows="1" spellcheck="false"
        placeholder="Paste path…" title="Navigate to a path"
        [value]="pathValue"
        (input)="onInput($event)"
        (keydown)="onKeyDown($event)"></textarea>
      <button id="path-go" title="Go" (click)="onGo()">Go</button>
    </div>
  `,
  styles: []
})
export class AddressBarComponent implements AfterViewInit {
  @Input() current: string = '';
  @Input() rootPath: string = '';
  @Output() go = new EventEmitter<string>();

  pathValue: string = '';

  constructor(private elRef: ElementRef) {}

  ngAfterViewInit(): void {
    this.updatePathValue();
  }

  private updatePathValue(): void {
    const base = (this.rootPath || '').replace(/\/+$/, '');
    this.pathValue = this.current ? base + '/' + this.current : (base || '/');
  }

  onInput(event: Event): void {
    const target = event.target as HTMLTextAreaElement;
    target.style.height = 'auto';
    target.style.height = (target.scrollHeight + 2) + 'px';
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      const input = this.elRef.nativeElement.querySelector('#path-input') as HTMLTextAreaElement;
      this.go.emit(input.value.trim());
    }
  }

  onGo(): void {
    const input = this.elRef.nativeElement.querySelector('#path-input') as HTMLTextAreaElement;
    this.go.emit(input.value.trim());
  }
}
