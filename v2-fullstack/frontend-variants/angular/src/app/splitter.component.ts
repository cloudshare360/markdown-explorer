import { Component, Input, Output, EventEmitter, HostListener } from '@angular/core';

@Component({
  selector: 'app-splitter',
  template: `
    <div [attr.id]="id" class="splitter"
      [class.dragging]="dragging"
      title="Drag to resize (double-click to reset)"
      (mousedown)="onMouseDown($event)"
      (dblclick)="onDoubleClick()"></div>
  `,
  styles: []
})
export class SplitterComponent {
  @Input() id: string = '';
  @Input() initialWidth: number = 280;
  @Output() drag = new EventEmitter<number>();

  dragging: boolean = false;
  startX: number = 0;
  startWidth: number = 0;

  onMouseDown(event: MouseEvent): void {
    this.dragging = true;
    this.startX = event.clientX;
    const parent = event.target as Element;
    const treeEl = parent.parentElement?.querySelector('#tree');
    this.startWidth = treeEl ? (treeEl as HTMLElement).offsetWidth : this.initialWidth;
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('mouseup', this.onMouseUp);
    (event.target as Element).classList.add('dragging');
  }

  onMouseMove = (event: MouseEvent): void => {
    if (!this.dragging) return;
    this.drag.emit(this.startWidth + (event.clientX - this.startX));
  };

  onMouseUp = (): void => {
    this.dragging = false;
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('mouseup', this.onMouseUp);
    document.querySelectorAll('.splitter').forEach(s => s.classList.remove('dragging'));
  };

  onDoubleClick(): void {
    this.drag.emit(280);
  }

  @HostListener('window:beforeunload', ['$event'])
  beforeUnloadHandler(): void {
    if (this.dragging) {
      this.onMouseUp();
    }
  }
}
