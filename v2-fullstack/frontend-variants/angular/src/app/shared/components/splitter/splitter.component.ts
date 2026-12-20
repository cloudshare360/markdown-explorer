import { Component, Input, Output, EventEmitter, HostListener } from '@angular/core';

@Component({
  selector: 'app-splitter',
  templateUrl: './splitter.component.html',
  styleUrls: ['./splitter.component.css'],
  host: {
    '(mousedown)': 'onMouseDown($event)',
    '(dblclick)': 'onDoubleClick()'
  }
})
export class SplitterComponent {
  @Input() width: number = 280;
  @Output() drag = new EventEmitter<number>();

  dragging: boolean = false;
  startX: number = 0;
  startWidth: number = 0;

  onMouseDown(event: MouseEvent): void {
    this.dragging = true;
    this.startX = event.clientX;
    this.startWidth = this.width;
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('mouseup', this.onMouseUp);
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
    if (this.dragging) this.onMouseUp();
  }
}
