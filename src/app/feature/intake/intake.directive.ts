import { afterNextRender, Directive, ElementRef, inject } from '@angular/core';

@Directive({ selector: '[appIntake]' })
export class IntakeDirective {
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      const url = '/intake-client.mjs';
      void import(/* @vite-ignore */ url).then(
        ({ connectIntake }: { connectIntake: (root: HTMLElement) => void }) => connectIntake(host),
      ).catch(() => {
        const status = host.querySelector('[data-status]');
        if (status) {
          status.textContent = 'Не вдалося завантажити форму. Оновіть сторінку або спробуйте пізніше.';
          status.setAttribute('data-error', '');
          host.querySelector('form')?.removeAttribute('inert');
          host.querySelector('button[type=submit]')?.setAttribute('disabled', '');
        }
      });
    });
  }
}
