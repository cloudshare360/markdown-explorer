import { BrowserModule } from '@angular/platform-browser';
import { NgModule } from '@angular/core';
import { HttpClientModule } from '@angular/common/http';

import { AppComponent } from './app.component';
import { ApiService } from './api.service';
import { StateService } from './state.service';
import { AddressBarComponent } from './address-bar.component';
import { ToolbarComponent } from './toolbar.component';
import { TreeComponent } from './tree.component';
import { TreeItemComponent } from './tree.component';
import { EditorComponent } from './editor.component';
import { PreviewComponent } from './preview.component';
import { SplitterComponent } from './splitter.component';

@NgModule({
  declarations: [
    AppComponent,
    AddressBarComponent,
    ToolbarComponent,
    TreeComponent,
    TreeItemComponent,
    EditorComponent,
    PreviewComponent,
    SplitterComponent
  ],
  imports: [
    BrowserModule,
    HttpClientModule
  ],
  providers: [ApiService, StateService],
  bootstrap: [AppComponent]
})
export class AppModule { }
