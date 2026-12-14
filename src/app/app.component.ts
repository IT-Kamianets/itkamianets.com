import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.component.html',
})
export class App {
  private readonly router = inject(Router);

  protected skipLink(): string {
    return this.router.url.split('#', 1)[0] + '#main';
  }
}
