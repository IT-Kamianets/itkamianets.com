import { Component, effect, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ThemeService } from '@wawjs/ngx-ui';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.component.html',
})
export class App {
  private readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  protected readonly isDark = () => this.theme.mode() !== 'light';

  constructor() {
    const meta = inject(Meta);
    effect(() => meta.updateTag({ name: 'theme-color', content: this.isDark() ? '#252525' : '#faf8f4' }));
  }

  protected skipLink(): string {
    return this.router.url.split('#', 1)[0] + '#main';
  }

  protected toggleTheme(): void {
    this.theme.setMode(this.isDark() ? 'light' : 'dark');
  }
}
