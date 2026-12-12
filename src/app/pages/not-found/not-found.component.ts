import { Component } from '@angular/core';

@Component({
  selector: 'app-not-found',
  template: `<div class="wrap page-intro">
    <h1>Сторінку не знайдено</h1>
    <p class="lead">Перевірте адресу або поверніться на головну сторінку.</p>
    <div class="actions"><a href="/" class="button">На головну</a></div>
  </div>`,
})
export class NotFound {}
