import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { AddressBarComponent } from './components/address-bar/address-bar.component';
import { ToolbarComponent } from './components/toolbar/toolbar.component';
import { TreeComponent, TreeItemComponent } from './components/tree';
import { EditorComponent } from './components/editor/editor.component';
import { PreviewComponent } from './components/preview/preview.component';
import { SplitterComponent } from './components/splitter/splitter.component';

@NgModule({
  imports: [CommonModule],
  declarations: [
    AddressBarComponent,
    ToolbarComponent,
    TreeComponent,
    TreeItemComponent,
    EditorComponent,
    PreviewComponent,
    SplitterComponent
  ],
  exports: [
    AddressBarComponent,
    ToolbarComponent,
    TreeComponent,
    TreeItemComponent,
    EditorComponent,
    PreviewComponent,
    SplitterComponent
  ]
})
export class SharedModule { }
