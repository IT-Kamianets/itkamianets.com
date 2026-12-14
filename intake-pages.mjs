import {
  businessNeeds, budgets, jobGroups, levels, personTypes, requestKinds, serviceTypes, teamRoles, workFormats,
} from './intake-options.mjs';

function checks(name, options, type = 'checkbox') {
  return '<div class="check-grid">' + Object.entries(options).map(([value, title]) =>
    `<label class="check"><input type="${type}" name="${name}" value="${value}"><span>${title}</span></label>`,
  ).join('') + '</div>';
}

function choices(options) {
  return Object.entries(options).map(([value, title]) => `<option value="${value}">${title}</option>`).join('');
}

function jobTypeChoices() {
  return jobGroups.map((group) => `<optgroup label="${group.title}">${choices(group.types)}</optgroup>`).join('');
}

function jobTypeChecks() {
  return jobGroups.map((group) => `<details class="job-group"${group.id === 'development' ? ' open' : ''}>
    <summary>${group.title}</summary>${checks('jobTypes', group.types)}
  </details>`).join('');
}

function frame(title, lead, body) {
  return `<div class="wrap page-intro intake-intro"><h1>${title}</h1><p class="lead">${lead}</p></div>
    <div class="wrap intake-layout">${body}</div>`;
}

function submit(label) {
  return `<div class="form-actions"><button class="button" type="submit">${label}</button><p data-status class="form-status" role="status"></p></div>`;
}

function form(kind, body) {
  return `<form class="intake-form" data-intake="${kind}" method="post" inert>
    ${body}
  </form>`;
}

const contactHint = '<p class="hint">Контакт бачить лише команда IT Kamianets. Ми використаємо його, щоб відповісти.</p>';

export function contactForm() {
  return form('messages', `
    <div class="form-grid">
      <label>Ваше ім’я <span class="required">*</span><input name="name" autocomplete="name" maxlength="80" required></label>
      <label>Телефон, email або Telegram <span class="required">*</span><input name="contact" maxlength="120" required></label>
    </div>
    <label>Повідомлення <span class="required">*</span><textarea name="description" maxlength="1100" rows="5" required></textarea></label>
    ${contactHint}
    ${submit('Надіслати повідомлення')}
  `);
}

/** The team form on /students/. `?role=<id>` pre-checks a role; the idea field shows for an own project. */
export function teamForm() {
  return form('team', `
    <div class="form-grid">
      <label>Ваше ім’я <span class="required">*</span><input name="name" autocomplete="name" maxlength="80" required></label>
      <label>Досвід <span class="required">*</span><select name="level" required><option value="">Оберіть варіант</option>${choices(levels)}</select></label>
    </div>
    <p id="roles-hint" class="hint">Що хочете робити? Оберіть від однієї до трьох ролей. <span class="required">*</span></p>
    <div role="group" aria-labelledby="roles-hint" data-required-group="roles" data-max="3" data-group-error="Оберіть від однієї до трьох ролей.">${checks('roles', teamRoles)}</div>
    <label data-idea hidden>Ваша ідея <span class="required">*</span>
      <textarea name="idea" maxlength="800" rows="4" disabled placeholder="Що хочете зробити і якому бізнесу це допоможе"></textarea>
    </label>
    <div class="form-grid">
      <label>Годин на тиждень <span class="hint">необов’язково</span><input name="hours" type="number" min="1" max="60" step="1" inputmode="numeric"></label>
      <label>Навчальний заклад <span class="hint">необов’язково</span><input name="school" maxlength="120" placeholder="Наприклад, ПДАТУ, 3 курс"></label>
    </div>
    <label>Портфоліо, GitHub або Behance <span class="hint">необов’язково</span><input type="url" name="portfolio" maxlength="220" placeholder="https://"></label>
    <label>Телефон, email або Telegram <span class="required">*</span><input name="contact" maxlength="120" required></label>
    ${contactHint}
    ${submit('Надіслати заявку')}
  `);
}

function business() {
  const title = 'Заявка від бізнесу';
  const lead = 'Шукаєте працівника, програму чи послугу? Опишіть потребу, і команда IT Kamianets підбере людей або рішення в Кам’янці-Подільському.';
  const body = form('requests', `
    <p data-candidate class="form-note" hidden></p>
    <fieldset>
      <legend>Що вам потрібно?</legend>
      <div role="radiogroup" aria-label="Тип заявки" data-kind-switch>${checks('kind', requestKinds, 'radio')}</div>
    </fieldset>
    <fieldset data-kind="job">
      <legend>Вакансія</legend>
      <div class="form-grid">
        <label>Тип роботи <span class="required">*</span><select name="jobType" data-required><option value="">Оберіть варіант</option>${jobTypeChoices()}</select></label>
        <label>Назва посади <span class="required">*</span><input name="jobTitle" maxlength="100" data-required placeholder="Наприклад, офіціант у кав’ярню"></label>
      </div>
      <label>Обов’язки й умови <span class="required">*</span><textarea name="duties" maxlength="1100" rows="4" data-required placeholder="Що робитиме людина, графік, де працювати"></textarea></label>
      <p id="job-formats" class="hint">Формат роботи</p>
      <div role="group" aria-labelledby="job-formats">${checks('formats', workFormats)}</div>
      <div class="form-grid">
        <label>Оплата <span class="hint">необов’язково</span><input name="pay" maxlength="80" placeholder="Наприклад, 15 000–20 000 грн"></label>
        <label>Скільки людей потрібно <span class="hint">необов’язково</span><input name="headcount" type="number" min="1" max="50" step="1" inputmode="numeric"></label>
      </div>
      <label class="check"><input type="checkbox" name="noExperience"><span>Підходить людина без досвіду, готові навчити</span></label>
      <label class="check"><input type="checkbox" name="grantHelp"><span>Хочу дізнатися про компенсацію від держави за нового працівника</span></label>
    </fieldset>
    <fieldset data-kind="software">
      <legend>Програма або сайт</legend>
      <p id="needs-hint" class="hint">Оберіть будь-які варіанти. Свою задачу можна описати нижче.</p>
      <div role="group" aria-labelledby="needs-hint">${checks('needs', businessNeeds)}</div>
      <label>Що потрібно зробити? <span class="required">*</span>
        <textarea name="description" maxlength="1100" rows="5" data-required placeholder="Що зараз забирає час, кому потрібне рішення і як зрозуміємо, що воно працює?"></textarea>
      </label>
      <label>Сайт або сторінка бізнесу <span class="hint">необов’язково</span><input name="website" type="url" maxlength="200" placeholder="https://"></label>
    </fieldset>
    <fieldset data-kind="service">
      <legend>Послуга</legend>
      <label>Тип послуги <span class="required">*</span><select name="serviceType" data-required><option value="">Оберіть варіант</option>${choices(serviceTypes)}</select></label>
      <label>Опишіть задачу <span class="required">*</span><textarea name="serviceDescription" maxlength="1100" rows="4" data-required></textarea></label>
    </fieldset>
    <fieldset data-kind="software service">
      <legend>Строки й бюджет</legend>
      <p class="hint">Якщо задача підходить для практики, можемо обговорити безоплатний пілот або невелику оплату студенту. Після пілота запропонуємо окрему ціну на покращення та підтримку.</p>
      <div class="form-grid">
        <label>Бажані строки <span class="hint">необов’язково</span><input name="timeline" maxlength="100" placeholder="Наприклад, до травня"></label>
        <label>Бюджет <span class="required">*</span><select name="budget" data-required><option value="">Оберіть варіант</option>${choices(budgets)}</select></label>
      </div>
    </fieldset>
    <fieldset>
      <legend>Як із вами зв’язатися</legend>
      <div class="form-grid">
        <label>Назва бізнесу <span class="required">*</span><input name="company" autocomplete="organization" maxlength="100" required></label>
        <label>Ваше ім’я <span class="required">*</span><input name="name" autocomplete="name" maxlength="80" required></label>
      </div>
      <label>Телефон, email або Telegram <span class="required">*</span><input name="contact" maxlength="120" required></label>
      ${contactHint}
    </fieldset>
    ${submit('Надіслати заявку')}
  `);
  return { title, lead, main: frame(title, lead, body), intake: true };
}

function profile() {
  const title = 'Приєднайтеся до списку працівників';
  const lead = 'Студенти, випускники й усі, хто шукає роботу в Кам’янці-Подільському. Розкажіть, що вмієте, і місцевий бізнес зможе вас знайти.';
  const body = form('profiles', `
    <fieldset>
      <legend>Про вас</legend>
      <div class="form-grid">
        <label>Ім’я для профілю <span class="required">*</span>
          <input name="name" autocomplete="nickname" maxlength="70" required aria-describedby="public-name">
        </label>
        <label>Хто ви <span class="required">*</span><select name="personType" required><option value="">Оберіть варіант</option>${choices(personTypes)}</select></label>
      </div>
      <p class="hint" id="public-name">Можна вказати тільки ім’я або псевдонім.</p>
      <label>Навчальний заклад <span class="hint">необов’язково</span><input name="school" maxlength="120" placeholder="Наприклад, ПДАТУ, 3 курс"></label>
    </fieldset>
    <fieldset>
      <legend>Яку роботу шукаєте</legend>
      <p id="types-hint" class="hint">Оберіть від одного до п’яти типів роботи. <span class="required">*</span></p>
      <div role="group" aria-labelledby="types-hint" data-required-group="jobTypes" data-max="5">${jobTypeChecks()}</div>
      <p id="formats-hint" class="hint">Формат роботи <span class="required">*</span></p>
      <div role="group" aria-labelledby="formats-hint" data-required-group="formats">${checks('formats', workFormats)}</div>
    </fieldset>
    <fieldset>
      <legend>Навички й доступність</legend>
      <div class="form-grid">
        <label>Досвід <span class="required">*</span><select name="level" required><option value="">Оберіть варіант</option>${choices(levels)}</select></label>
        <label>Годин на тиждень <span class="hint">необов’язково</span><input name="hours" type="number" min="1" max="60" step="1" inputmode="numeric"></label>
      </div>
      <label>Очікувана оплата <span class="hint">необов’язково</span><input name="pay" maxlength="80" placeholder="Наприклад, від 12 000 грн"></label>
      <label>Ваші навички <span class="required">*</span><input name="skills" maxlength="150" required placeholder="Наприклад, HTML, Figma, робота з касою"></label>
      <label>Коротко про себе <span class="hint">необов’язково</span><textarea name="bio" maxlength="500" rows="3"></textarea></label>
      <label>Портфоліо або GitHub <span class="hint">необов’язково</span><input type="url" name="portfolio" maxlength="220" placeholder="https://"></label>
      <p class="hint">У полях профілю вказуйте тільки те, чим готові поділитися з бізнесами.</p>
    </fieldset>
    <fieldset>
      <legend>Контакт і видимість профілю</legend>
      <label>Телефон, email або Telegram для команди <span class="required">*</span><input name="contact" maxlength="120" required></label>
      <label class="check"><input type="checkbox" name="publish"><span>Показувати мій профіль у відкритому каталозі після перевірки</span></label>
      <p class="hint">У каталозі буде ім’я профілю, типи роботи, формат, досвід, доступність, навички, опис і портфоліо. Контакт отримує лише команда IT Kamianets, щоб познайомити вас із бізнесом.</p>
    </fieldset>
    ${submit('Зберегти профіль')}
    <p data-profile-result class="form-note" hidden></p>
  `);
  return { title, lead, main: frame(title, lead, body), intake: true };
}

function directory() {
  const title = 'Працівники';
  const lead = 'Студенти й люди, які шукають роботу в Кам’янці-Подільському. Кожен профіль спершу перевіряє команда. Щоб познайомитися, надішліть короткий опис задачі.';
  const body = `<div data-directory class="directory">
    <div class="form-grid directory-filter">
      <label>Пошук за навичкою чи іменем<input type="search" data-search disabled placeholder="Наприклад, Figma"></label>
      <label>Тип роботи<select data-role disabled><option value="">Усі типи</option>${jobTypeChoices()}</select></label>
    </div>
    <p data-status class="form-status" role="status">Завантажуємо профілі…</p>
    <ul class="grid talent-list" data-profiles></ul>
    <div class="actions"><a class="button" href="/business-request/">Знайти працівника</a><a class="secondary" href="/student-profile/">Приєднатися до списку</a></div>
  </div>`;
  return { title, lead, main: frame(title, lead, body), intake: true };
}

function jobFilterChoices() {
  return jobGroups.map((group) => `<option value="${group.id}">${group.title}</option>`).join('');
}

function jobsBoard() {
  const title = 'Вакансії в Кам’янці-Подільському';
  const lead = 'Робота від місцевого бізнесу: для студентів, випускників і всіх, хто шукає роботу в місті. Кожну вакансію спершу перевіряє команда IT Kamianets.';
  const body = `<div data-jobs class="directory">
    <div class="form-grid directory-filter">
      <label>Напрям<select data-group disabled><option value="">Усі напрями</option>${jobFilterChoices()}</select></label>
      <label>Формат роботи<select data-format disabled><option value="">Усі формати</option>${choices(workFormats)}</select></label>
    </div>
    <p data-status class="form-status" role="status">Завантажуємо вакансії…</p>
    <ul class="grid talent-list" data-list></ul>
    <div data-empty class="form-note empty-note" hidden>
      <p>Вакансій поки немає. Ми показуємо вакансію тут після перевірки.</p>
      <div class="inline-links"><a href="/profile/">Я бізнес: додати вакансію</a><a href="/student-profile/">Я шукаю роботу: заповнити анкету</a></div>
    </div>
    <div class="actions"><a class="button" href="/profile/">Додати вакансію</a><a class="secondary" href="/students/">Студентам і тим, хто шукає роботу</a></div>
  </div>`;
  return { title, lead, main: frame(title, lead, body), intake: true };
}

function hide() {
  const title = 'Приховати профіль';
  const lead = 'Відкрийте цю сторінку в тому браузері, де створювали профіль.';
  const body = form('hide-profile', `<p class="hint">Після підтвердження профіль зникне з відкритого каталогу. Якщо ви змінили браузер, напишіть команді через сторінку контактів.</p>${submit('Приховати профіль')}`);
  return { title, lead, main: frame(title, lead, body), intake: true, noindex: true };
}

export const intakePages = [
  ['business-request', business()],
  ['student-profile', profile()],
  ['businesses/employees', directory()],
  ['jobs', jobsBoard()],
  ['hide-profile', hide()],
];
