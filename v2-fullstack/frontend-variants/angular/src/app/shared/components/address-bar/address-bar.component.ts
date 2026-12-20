import { Component, Input, Output, EventEmitter, ElementRef, AfterViewInit, OnChanges, SimpleChanges } from '@angular/core';

@Component({
  selector: 'app-address-bar',
  templateUrl: './address-bar.component.html',
  styleUrls: ['./address-bar.component.css']
})
export class AddressBarComponent implements AfterViewInit, OnChanges {
  @Input() current: string = '';
  @Input() rootPath: string = '';
  @Output() go = new EventEmitter<string>();

  pathValue: string = '/';

  constructor(private elRef: ElementRef) {}

  ngAfterViewInit(): void {
    this.updatePathValue();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['current'] || changes['rootPath']) {
      this.updatePathValue();
    }
  }

  private updatePathValue(): void {
    const base = (this.rootPath || '').replace(/\/+$/, '');
    this.pathValue = this.current ? base + '/' + this.current : (base || '/');
  }

  get resolvedPath(): string {
    return this.pathValue;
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
