import { ChangeDetectionStrategy, Component, effect, ElementRef, input, signal, viewChild } from '@angular/core';

@Component({
  selector: 'app-expandable-image',
  templateUrl: './expandable-image.html',
  styleUrl: './expandable-image.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class ExpandableImage {
  readonly src = input.required<string>();
  readonly alt = input.required<string>();

  protected readonly isOpen = signal(false);

  private readonly triggerButton = viewChild<ElementRef<HTMLButtonElement>>('triggerButton');
  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');

  constructor() {
    effect(() => {
      if (this.isOpen()) {
        this.closeButton()?.nativeElement.focus();
      }
    });
  }

  protected open(): void {
    this.isOpen.set(true);
  }

  protected close(): void {
    this.isOpen.set(false);
    this.triggerButton()?.nativeElement.focus();
  }

  protected onEscape(): void {
    if (this.isOpen()) {
      this.close();
    }
  }
}
