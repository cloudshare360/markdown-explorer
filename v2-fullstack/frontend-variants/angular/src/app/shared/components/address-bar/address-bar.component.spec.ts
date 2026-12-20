import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Component, ElementRef } from '@angular/core';
import { AddressBarComponent } from './address-bar.component';

// Host component so @Input changes go through Angular's binding and ngOnChanges fires.
@Component({
  selector: 'app-host',
  template: `<app-address-bar [current]="current" [rootPath]="rootPath" (go)="onGo($event)"></app-address-bar>`
})
class HostComponent {
  current = '';
  rootPath = '';
  emitted: string[] = [];
  onGo(v: string): void { this.emitted.push(v); }
}

// Minimal import to satisfy the template compiler.


describe('AddressBarComponent', () => {
  let hostFixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let addr: AddressBarComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ declarations: [AddressBarComponent, HostComponent] }).compileComponents();
    hostFixture = TestBed.createComponent(HostComponent);
    host = hostFixture.componentInstance;
    addr = hostFixture.debugElement.query(By.directive(AddressBarComponent)).componentInstance;
    hostFixture.detectChanges();
  });

  it('shows the root when nothing is open', () => {
    host.rootPath = '/home/user/project';
    host.current = '';
    hostFixture.detectChanges();
    expect(addr.pathValue).toBe('/home/user/project');
  });

  it('appends the current file to the root', () => {
    host.rootPath = '/root';
    host.current = 'sub/notes.md';
    hostFixture.detectChanges();
    expect(addr.pathValue).toBe('/root/sub/notes.md');
  });

  it('trims trailing slashes from rootPath', () => {
    host.rootPath = '/root/';
    host.current = 'a.md';
    hostFixture.detectChanges();
    expect(addr.pathValue).toBe('/root/a.md');
  });

  it('emits the trimmed input value on Go', () => {
    host.rootPath = '/root';
    host.current = 'a.md';
    hostFixture.detectChanges();
    const input = hostFixture.nativeElement.querySelector('#path-input') as HTMLTextAreaElement;
    input.value = '  /root/b.md  ';
    addr.onGo();
    expect(host.emitted).toEqual(['/root/b.md']);
  });

  it('emits on Enter keydown', () => {
    host.rootPath = '/root';
    host.current = 'a.md';
    hostFixture.detectChanges();
    const input = hostFixture.nativeElement.querySelector('#path-input') as HTMLTextAreaElement;
    input.value = '/root/c.md';
    addr.onKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(host.emitted).toEqual(['/root/c.md']);
  });

  it('ignores non-Enter keys', () => {
    addr.onKeyDown(new KeyboardEvent('keydown', { key: 'a' }));
    expect(host.emitted).toEqual([]);
  });

  it('updates pathValue when current binding changes', () => {
    host.rootPath = '/root';
    host.current = 'a.md';
    hostFixture.detectChanges();
    host.current = 'b.md';
    hostFixture.detectChanges();
    expect(addr.pathValue).toBe('/root/b.md');
  });
});
