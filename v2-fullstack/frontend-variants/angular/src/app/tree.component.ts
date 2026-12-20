import { Component, Input, Output, EventEmitter } from '@angular/core';
import { ApiService } from './api.service';

const FOLDER_CLOSED = '\uD83D\uDCC1';
const FOLDER_OPEN = '\uD83D\uDCC2';
const FILE_ICON = '\uD83D\uDCC4';

@Component({
  selector: 'app-tree',
  template: `
    <nav id="tree">
      <div class="root-label">
        <span class="icon">{{ folderIcon(rootExpanded) }}</span>
        <span>{{ rootName }}</span>
      </div>
      <app-tree-item *ngFor="let child of rootChildren"
        [item]="child"
        [loaded]="loaded"
        [loadedDirs]="loadedDirs"
        [current]="current"
        (fileOpen)="fileOpen.emit($event)"
        (dirOpen)="dirOpen.emit($event)"
        (loadedChange)="onLoadedChange($event)">
      </app-tree-item>
    </nav>
  `,
  styles: []
})
export class TreeComponent {
  @Input() path: string = '';
  @Input() loaded: Record<string, any[]> = {};
  @Input() loadedDirs: Record<string, boolean> = {};
  @Input() current: string = '';
  @Output() fileOpen = new EventEmitter<string>();
  @Output() dirOpen = new EventEmitter<string>();
  @Output() loadedChange = new EventEmitter<{ path: string; children: any[] }>();

  constructor(private api: ApiService) {}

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

@Component({
  selector: 'app-tree-item',
  template: `
    <ng-container *ngIf="item.type === 'dir'; else fileTpl">
      <details [attr.key]="item.path" [open]="expanded" (toggle)="onToggle($event)">
        <summary (click)="onSummaryClick($event)">
          <span class="icon">{{ icon }}</span>
          <span>{{ item.name }}</span>
        </summary>
        <div class="indent" *ngIf="expanded">
          <app-tree-item *ngFor="let child of children"
            [item]="child"
            [loaded]="loaded"
            [loadedDirs]="loadedDirs"
            [current]="current"
            (fileOpen)="fileOpen.emit($event)"
            (dirOpen)="dirOpen.emit($event)"
            (loadedChange)="loadedChange.emit($event)">
          </app-tree-item>
        </div>
      </details>
    </ng-container>
    <ng-template #fileTpl>
      <div class="file" [class.active]="current === item.path" title="{{ item.path }}"
        (click)="onFileClick()">
        <span class="icon">{{ icon }}</span>
        <span class="name">{{ item.name }}</span>
      </div>
    </ng-template>
  `,
  styles: []
})
export class TreeItemComponent {
  @Input() item: any;
  @Input() loaded: Record<string, any[]> = {};
  @Input() loadedDirs: Record<string, boolean> = {};
  @Input() current: string = '';
  @Output() fileOpen = new EventEmitter<string>();
  @Output() dirOpen = new EventEmitter<string>();
  @Output() loadedChange = new EventEmitter<{ path: string; children: any[] }>();

  expanded: boolean = false;
  children: any[] = [];
  loading: boolean = false;

  constructor(private api: ApiService) {}

  get icon(): string {
    if (this.item.type === 'dir') return this.expanded ? FOLDER_OPEN : FOLDER_CLOSED;
    return FILE_ICON;
  }

  onToggle(event: Event): void {
    this.expanded = (event.target as HTMLDetailsElement).open;
  }

  onSummaryClick(event: Event): void {
    event.stopPropagation();
    if (!this.expanded) {
      this.expand();
    } else {
      this.expanded = false;
    }
  }

  onFileClick(): void {
    this.fileOpen.emit(this.item.path);
  }

  expand(): void {
    if (this.loading || this.item.type !== 'dir') return;
    this.loading = true;
    const itemPath = this.item.path || '';
    if (!this.loaded[itemPath]) {
      this.api.fetchTree(itemPath).subscribe({
        next: (data: any) => {
          this.children = data.children || [];
          this.loaded[itemPath] = this.children;
          this.loading = false;
          this.expanded = true;
          this.loadedChange.emit({ path: itemPath, children: this.children });
        },
        error: () => { this.loading = false; }
      });
    } else {
      this.children = this.loaded[itemPath];
      this.expanded = true;
    }
  }
}
