import { businessNeeds, budgets, roles, workFormats, levels } from './intake-options.mjs';

function checks(name, options) {
  return '<div class="check-grid">' + Object.entries(options).map(([value, title]) =>
    `<label class="check"><input type="checkbox" name="${name}" value="${value}"><span>${title}</span></label>`,
  ).join('') + '</div>';
}

function choices(options) {
  return Object.entries(options).map(([value, title]) => `<option value="${value}">${title}</option>`).join('');
}

function frame(title, lead, body) {
  return `<div class="wrap page-intro intake-intro"><h1>${title}</h1><p class="lead">${lead}</p></div>
    <div class="wrap intake-layout">${body}</div>`;
}

function submit(label) {
  return `<div class="form-actions"><button class="button" type="submit">${label}</button><p data-status class="form-status" role="status"></p></div>`;
}

function form(kind, body) {
  return `<form class="intake-form" data-intake="${kind}" method="post" action="/api/${kind}" inert>
    ${body}
  </form>`;
}

export function contactForm() {
  return form('contact-requests', `
    <div class="form-grid">
      <label>Ваше ім’я <span class="required">*</span><input name="name" autocomplete="name" maxlength="80" required></label>
      <label>Телефон, email або Telegram <span class="required">*</span><input name="contact" maxlength="120" required></label>
    </div>
    <label>Повідомлення <span class="required">*</span><textarea name="description" maxlength="1100" rows="5" required></textarea></label>
    <p class="hint">Команда IT Kamianets використає контакт, щоб відповісти на ваше повідомлення.</p>
    ${submit('Надіслати повідомлення')}
  `);
}

function business() {
  const title = 'Запропонуйте задачу для бізнесу';
  const lead = 'Оберіть, що потрібно вашому бізнесу. Обговоримо, чи підходить задача для студентського пілота і скільки коштуватиме подальший розвиток.';
  const body = form('business-requests', `
    <p data-candidate class="form-note" hidden></p>
    <fieldset>
      <legend>Потреби бізнесу</legend>
      <p id="needs-hint" class="hint">Оберіть будь-які варіанти. Свою задачу можна описати нижче.</p>
      <div role="group" aria-labelledby="needs-hint">${checks('needs', businessNeeds)}</div>
      <label>Що потрібно зробити? <span class="required">*</span>
        <textarea name="description" required maxlength="1100" rows="5" placeholder="Що зараз забирає час, кому потрібне рішення і як зрозуміємо, що воно працює?"></textarea>
      </label>
      <div class="form-grid">
        <label>Сайт або сторінка бізнесу <span class="hint">необов’язково</span><input name="website" type="url" maxlength="200" placeholder="https://"></label>
        <label>Бажані строки <span class="hint">необов’язково</span><input name="timeline" maxlength="100" placeholder="Наприклад, потрібен пілот до травня"></label>
      </div>
    </fieldset>
    <fieldset>
      <legend>Формат і бюджет</legend>
      <p class="hint">Якщо задача підходить для практики, можемо обговорити безоплатний пілот або невелику оплату студенту. Після пілота запропонуємо окрему ціну на покращення, додаткові функції чи підтримку.</p>
      <label>Який формат розглядаєте? <span class="required">*</span>
        <select name="budget" required><option value="">Оберіть варіант</option>${choices(budgets)}</select>
      </label>
      <label class="check"><input type="checkbox" name="upgrades"><span>Після пілота хочу отримати пропозицію з покращеннями та ціною</span></label>
    </fieldset>
    <fieldset>
      <legend>Як із вами зв’язатися</legend>
      <div class="form-grid">
        <label>Назва бізнесу <span class="required">*</span><input name="company" autocomplete="organization" maxlength="100" required></label>
        <label>Ваше ім’я <span class="required">*</span><input name="name" autocomplete="name" maxlength="80" required></label>
      </div>
      <label>Телефон, email або Telegram <span class="required">*</span><input name="contact" maxlength="120" required></label>
      <p class="hint">Заявку отримає команда IT Kamianets. Контакт використовуємо, щоб відповісти щодо задачі.</p>
    </fieldset>
    ${submit('Надіслати заявку')}
  `);
  return { title, lead, main: frame(title, lead, body), intake: true };
}

function student() {
  const title = 'Створіть профіль студента';
  const lead = 'Розкажіть, яку роботу шукаєте й що вмієте. За вашим вибором бізнеси зможуть побачити профіль у каталозі.';
  const body = form('student-profiles', `
    <fieldset>
      <legend>Ваші інтереси</legend>
      <label>Ім’я для профілю <span class="required">*</span>
        <input name="name" autocomplete="nickname" maxlength="70" required aria-describedby="public-name">
      </label>
      <p class="hint" id="public-name">Можна використати тільки ім’я або псевдонім.</p>
      <p id="roles-hint" class="hint">Оберіть щонайменше один IT-напрям. <span class="required">*</span></p>
      <div role="group" aria-labelledby="roles-hint" data-required-group="roles">${checks('roles', roles)}</div>
      <p id="formats-hint" class="hint">Який формат роботи вас цікавить? <span class="required">*</span></p>
      <div role="group" aria-labelledby="formats-hint" data-required-group="formats">${checks('formats', workFormats)}</div>
    </fieldset>
    <fieldset>
      <legend>Навички й доступність</legend>
      <div class="form-grid">
        <label>Досвід <span class="required">*</span><select name="level" required><option value="">Оберіть варіант</option>${choices(levels)}</select></label>
        <label>Годин на тиждень <span class="hint">необов’язково</span><input name="hours" type="number" min="1" max="60" step="1"></label>
      </div>
      <label>Ваші навички <span class="required">*</span><input name="skills" maxlength="150" required placeholder="Наприклад, HTML, Figma, ручне тестування"></label>
      <label>Яку задачу хочете спробувати? <span class="hint">необов’язково</span><textarea name="bio" maxlength="500" rows="3"></textarea></label>
      <label>Портфоліо або GitHub <span class="hint">необов’язково</span><input type="url" name="portfolio" maxlength="220" placeholder="https://"></label>
      <p class="hint">У полях профілю вказуйте тільки те, чим готові поділитися з бізнесами.</p>
    </fieldset>
    <fieldset>
      <legend>Контакт і видимість профілю</legend>
      <label>Телефон, email або Telegram для команди <span class="required">*</span><input name="contact" maxlength="120" required></label>
      <label class="check"><input type="checkbox" name="publish"><span>Показувати мій профіль у відкритому каталозі</span></label>
      <p class="hint">У каталозі буде ім’я профілю, ваші напрями, формат роботи, досвід, доступність, навички, опис і портфоліо. Контакт із цього розділу отримує лише команда IT Kamianets для зв’язку та знайомства з бізнесом.</p>
    </fieldset>
    ${submit('Зберегти профіль')}
    <p data-profile-result class="form-note" hidden></p>
  `);
  return { title, lead, main: frame(title, lead, body), intake: true };
}

function directory() {
  const title = 'Працівники';
  const lead = 'Знайдіть студентів, відкритих до практики, проєктів або оплачуваної роботи. Щоб познайомитися, надішліть команді короткий опис задачі.';
  const body = `<div data-directory class="directory">
    <div class="form-grid directory-filter">
      <label>Пошук за навичкою чи іменем<input type="search" data-search disabled placeholder="Наприклад, Figma"></label>
      <label>Напрям роботи<select data-role disabled><option value="">Усі напрями</option>${choices(roles)}</select></label>
    </div>
    <p data-status class="form-status" role="status">Завантажуємо профілі…</p>
    <ul class="grid talent-list" data-profiles></ul>
    <div class="actions"><a class="button" href="/business-request/">Запропонувати задачу</a><a class="secondary" href="/student-profile/">Створити профіль студента</a></div>
  </div>`;
  return { title, lead, main: frame(title, lead, body), intake: true };
}

function hide() {
  const title = 'Приховати профіль';
  const lead = 'Скористайтеся посиланням, яке отримали після публікації профілю.';
  const body = form('hide-profile', `<p class="hint">Після підтвердження профіль зникне з відкритого каталогу.</p>${submit('Приховати профіль')}`);
  return { title, lead, main: frame(title, lead, body), intake: true, noindex: true };
}

export const intakePages = [
  ['business-request', business()],
  ['student-profile', student()],
  ['businesses/employees', directory()],
  ['hide-profile', hide()],
];
