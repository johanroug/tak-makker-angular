import { Component, ElementRef, OnDestroy, afterNextRender, input, output, signal, viewChild } from '@angular/core';

export interface ProjectImageSlide { id: string; url: string; }

@Component({
  selector: 'app-project-image-viewer',
  template: `
    <dialog #dialog aria-label="Projektbilleder" (cancel)="$event.preventDefault(); closed.emit()" (click)="backdropClick($event)" (keydown)="onKeydown($event)">
      <header>
        <span aria-live="polite">Billede {{ currentIndex() + 1 }} af {{ images().length }}</span>
        <button type="button" class="close" aria-label="Luk billeder" (click)="closed.emit()" autofocus>×</button>
      </header>
      <div #viewport class="viewport" (scroll)="onScroll()" (wheel)="onWheel($event)" tabindex="0" aria-label="Bladr mellem projektets billeder">
        @for (image of images(); track image.id; let index = $index) {
          <div class="slide" role="group" [attr.aria-label]="'Billede ' + (index + 1) + ' af ' + images().length">
            <img [src]="image.url" [alt]="'Projektbillede ' + (index + 1)" draggable="false" />
          </div>
        }
      </div>
      @if (images().length > 1) {
        <nav aria-label="Billednavigation">
          <button type="button" [disabled]="currentIndex() === 0" (click)="goTo(currentIndex() - 1)">‹ Forrige</button>
          <button type="button" [disabled]="currentIndex() === images().length - 1" (click)="goTo(currentIndex() + 1)">Næste ›</button>
        </nav>
      }
    </dialog>
  `,
  styleUrl: './project-image-viewer.component.scss',
})
export class ProjectImageViewerComponent implements OnDestroy {
  readonly images = input.required<ProjectImageSlide[]>();
  readonly initialIndex = input(0);
  readonly closed = output<void>();
  readonly currentIndex = signal(0);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly viewport = viewChild.required<ElementRef<HTMLDivElement>>('viewport');
  private lastWheel = -Infinity;

  constructor() {
    afterNextRender(() => {
      this.dialog().nativeElement.showModal();
      this.goTo(this.initialIndex());
    });
  }
  goTo(index: number): void {
    const target = Math.max(0, Math.min(index, this.images().length - 1));
    this.currentIndex.set(target);
    const viewport = this.viewport().nativeElement;
    viewport.focus({ preventScroll: true });
    viewport.scrollTo({ left: target * viewport.clientWidth, behavior: 'instant' });
  }
  onScroll(): void {
    const viewport = this.viewport().nativeElement;
    if (viewport.clientWidth) this.currentIndex.set(Math.max(0, Math.min(this.images().length - 1, Math.round(viewport.scrollLeft / viewport.clientWidth))));
  }
  onWheel(event: WheelEvent): void {
    if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    event.preventDefault();
    if (Math.abs(event.deltaY) < 10 || performance.now() - this.lastWheel < 350) return;
    this.lastWheel = performance.now();
    this.goTo(this.currentIndex() + Math.sign(event.deltaY));
  }
  onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    this.goTo(this.currentIndex() + (event.key === 'ArrowRight' ? 1 : -1));
  }
  backdropClick(event: MouseEvent): void {
    if (event.target !== this.dialog().nativeElement) return;
    const bounds = this.dialog().nativeElement.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) this.closed.emit();
  }
  ngOnDestroy(): void { this.dialog().nativeElement.close(); }
}
