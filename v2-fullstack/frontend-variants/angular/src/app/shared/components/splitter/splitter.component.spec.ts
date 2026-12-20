import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { SplitterComponent } from './splitter.component';

describe('SplitterComponent', () => {
  let fixture: ComponentFixture<SplitterComponent>;
  let component: SplitterComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ declarations: [SplitterComponent] }).compileComponents();
    fixture = TestBed.createComponent(SplitterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders the splitter host', () => {
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.splitter')).toBeTruthy();
  });

  it('emits drag with the new width on mousemove', () => {
    component.width = 300;
    fixture.detectChanges();
    const emitted: number[] = [];
    component.drag.subscribe((w: number) => emitted.push(w));

    const start = new MouseEvent('mousedown', { clientX: 100, bubbles: true });
    fixture.nativeElement.dispatchEvent(start);

    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 250 }));
    expect(emitted).toEqual([450]);

    document.dispatchEvent(new MouseEvent('mouseup'));
    expect(component.dragging).toBe(false);
  });

  it('resets to 280 on double-click', () => {
    const emitted: number[] = [];
    component.drag.subscribe((w: number) => emitted.push(w));
    component.onDoubleClick();
    expect(emitted).toEqual([280]);
  });

  it('uses the width input as the drag base', () => {
    component.width = 400;
    fixture.detectChanges();
    const emitted: number[] = [];
    component.drag.subscribe((w: number) => emitted.push(w));
    fixture.nativeElement.dispatchEvent(new MouseEvent('mousedown', { clientX: 0, bubbles: true }));
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 50 }));
    document.dispatchEvent(new MouseEvent('mouseup'));
    expect(emitted).toEqual([450]);
  });

  it('does not emit drag when not dragging', () => {
    const emitted: number[] = [];
    component.drag.subscribe((w: number) => emitted.push(w));
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 999 }));
    expect(emitted).toEqual([]);
  });

  it('adds the dragging class while active and clears it on mouseup', () => {
    fixture.nativeElement.dispatchEvent(new MouseEvent('mousedown', { clientX: 0, bubbles: true }));
    fixture.detectChanges();
    const inner = fixture.nativeElement.querySelector('.splitter') as HTMLElement;
    expect(inner.classList.contains('dragging')).toBe(true);
    document.dispatchEvent(new MouseEvent('mouseup'));
    fixture.detectChanges();
    expect(inner.classList.contains('dragging')).toBe(false);
  });
});
