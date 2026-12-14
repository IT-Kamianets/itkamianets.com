import { afterNextRender, Directive, ElementRef, inject } from '@angular/core';

/** Connects the prerendered forms and lists of a page to Firebase once it runs in the browser. */
@Directive({ selector: '[appIntake]' })
export class IntakeDirective {
	constructor() {
		const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
		afterNextRender(() => {
			import('./intake.client').then(({ connectIntake }) => connectIntake(host)).catch((error: unknown) => {
				console.error(error);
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
