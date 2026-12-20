import { Component, Input, Output, EventEmitter } from '@angular/core';

const FOLDER_CLOSED = '\uD83D\uDCC1';
const FOLDER_OPEN = '\uD83D\uDCC2';
const FILE_ICON = '\uD83D\uDCC4';

@Component({
  selector: 'app-tree',
  templateUrl: './tree.component.html',
  styleUrls: ['./tree.component.css']
})
export class TreeComponent {
  @Input() path: string = '';
  @Input() loaded: Record<string, any[]> = {};
  @Input() loadedDirs: Record<string, boolean> = {};
  @Input() current: string = '';
  @Output() fileOpen = new EventEmitter<string>();
  @Output() dirOpen = new EventEmitter<string>();
  @Output() loadedChange = new EventEmitter<{ path: string; children: any[] }>();

  get rootName(): string { return this.path || '/'; }
  get rootExpanded(): boolean { return !!this.loadedDirs[this.path || '']; }
  get rootChildren(): any[] { return this.loaded[this.path || ''] || []; }

  folderIcon(expanded: boolean): string {
    return expanded ? FOLDER_OPEN : FOLDER_CLOSED;
  }

  onLoadedChange(data: { path: string; children: any[] }): void {
    this.loadedChange.emit(data);
  }
}
