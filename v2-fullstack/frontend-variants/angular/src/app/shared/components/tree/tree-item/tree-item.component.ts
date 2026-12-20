import { Component, Input, Output, EventEmitter } from '@angular/core';
import { ApiService } from '../../../../core/services/api.service';

const FOLDER_CLOSED = '\uD83D\uDCC1';
const FOLDER_OPEN = '\uD83D\uDCC2';
const FILE_ICON = '\uD83D\uDCC4';

@Component({
  selector: 'app-tree-item',
  templateUrl: './tree-item.component.html',
  styleUrls: ['./tree-item.component.css']
})
export class TreeItemComponent {
  @Input() item: any;
  @Input() loaded: Record<string, any[]> = {};
  @Input() loadedDirs: Record<string, boolean> = {};
  @Input() current: string = '';
  @Output() fileOpen = new EventEmitter<string>();
  @Output() dirOpen = new EventEmitter<string>();
  @Output() navigate = new EventEmitter<string>();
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
    this.navigate.emit(this.item.path);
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
