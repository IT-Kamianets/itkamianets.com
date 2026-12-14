import { afterNextRender, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AccountService } from '../../feature/account/account.service';

@Component({
	selector: 'app-sign-in',
	templateUrl: './sign-in.component.html',
})
export class SignIn {
	private readonly account = inject(AccountService);
	private readonly router = inject(Router);
	protected readonly busy = signal(true);
	protected readonly error = signal('');

	constructor() {
		afterNextRender(async () => {
			if (await this.account.ready()) await this.router.navigateByUrl('/profile');
			else this.busy.set(false);
		});
	}

	protected async signIn(): Promise<void> {
		this.busy.set(true);
		this.error.set('');
		try {
			await this.account.signIn();
			await this.router.navigateByUrl('/profile');
		} catch (error) {
			this.error.set(error instanceof Error ? error.message : 'Не вдалося увійти.');
			this.busy.set(false);
		}
	}
}
