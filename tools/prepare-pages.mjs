import { mkdir, readFile, writeFile } from 'node:fs/promises';
import {
  board, businessPage, directions, featured, homePage, leadership, practiceTeams, projectsPage as projectsCopy, studentPage, team,
} from '../content.mjs';
import { merchandise, news } from '../archive.mjs';
import { contactForm, intakePages, teamForm } from '../intake-pages.mjs';
import { businessCategories, serviceTypes } from '../intake-options.mjs';

const file = (name) => new URL(name, import.meta.url);
const gitHub = 'https://github.com/IT-Kamianets';
const projects = JSON.parse(await readFile(file('../projects.json'), 'utf8'));
const businessProjects = 'businesses/projects';
const employees = 'businesses/employees';
const formatDate = new Intl.DateTimeFormat('uk-UA', { year: 'numeric', month: 'short', timeZone: 'UTC' });

const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

function link(href, label, className = '') {
  return `<a${className ? ' class="' + className + '"' : ''} href="${escape(href)}">${escape(label)}</a>`;
}

function internal(slug, anchor = '') {
  return `/${slug ? slug + '/' : ''}${anchor ? '#' + anchor : ''}`;
}

function intro(title, lead, eyebrow = '') {
  return `<div class="wrap page-intro">${eyebrow ? '<p class="eyebrow">' + escape(eyebrow) + '</p>' : ''}
    <h1>${escape(title)}</h1><p class="lead">${escape(lead)}</p>
  </div>`;
}

function section(title, content, id) {
  return `<section class="section" aria-labelledby="${id}"><div class="wrap"><h2 id="${id}">${escape(title)}</h2>${content}</div></section>`;
}

function topicCards(topics) {
  return `<ul class="grid">${topics.map(([title, copy]) =>
    `<li class="card topic"><h3>${escape(title)}</h3><p>${escape(copy)}</p></li>`,
  ).join('')}</ul>`;
}

function featureList() {
  return `<ul class="grid">${featured.map(([name, title, description, type]) => {
    const project = projects.find((entry) => entry.name === name);
    if (!project) throw new Error('Missing portfolio entry: ' + name);
    return `<li class="card case"><p class="eyebrow">${escape(type)}</p><h3>${escape(title)}</h3>
      <p>${escape(description)}</p>${link(project.site ?? project.repo, 'Відкрити проєкт', 'more')}</li>`;
  }).join('')}</ul>`;
}

const newsDate = new Intl.DateTimeFormat('uk-UA', { dateStyle: 'long', timeZone: 'UTC' });

function newsCards(entries) {
  return `<ul class="grid">${entries.map(([date, heading, copy, href, action]) =>
    `<li class="card archive-card"><article>
      <time datetime="${date}">${newsDate.format(new Date(date))}</time>
      <h3>${escape(heading)}</h3><p>${escape(copy)}</p>
      ${href ? link(href, action, 'more') : ''}
    </article></li>`,
  ).join('')}</ul>`;
}

function home() {
  const title = 'Розвиваємо IT у Кам’янці-Подільському';
  const lead = 'Допомагаємо студентам здобувати досвід, а місцевому бізнесу знаходити людей і розв’язувати цифрові задачі.';
  const copy = homePage;
  const paths = `<ul class="grid path-grid">${copy.paths.map(([name, text, links]) => `<li class="card path">
    <h3>${escape(name)}</h3><p>${escape(text)}</p>
    <ul class="path-links">${links.map(([label, href]) => `<li>${link(href, label)}</li>`).join('')}</ul>
  </li>`).join('')}</ul>`;
  const services = `<p class="long-copy">${escape(copy.services)}</p>
    <ul class="chips">${Object.values(serviceTypes).map((name) => `<li>${escape(name)}</li>`).join('')}</ul>` +
    actions(link('/business-request/?kind=software', 'Замовити програму', 'button'), link('/business-request/?kind=service', 'Замовити послугу', 'secondary'));
  const main = `
    <section class="wrap hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <h1 id="hero-title">${title}</h1><p class="lead">${lead}</p>
        <div class="actions">${link(internal('students'), 'Студентам', 'button')}${link(internal('businesses'), 'Бізнесу', 'secondary')}${link(internal('jobs'), 'Вакансії', 'secondary')}</div>
      </div>
      <figure class="hero-photo">
        <img src="/assets/community/old-town.webp" width="1500" height="1125" fetchpriority="high" alt="Брукована вулиця в Старому місті Кам’янця-Подільського">
        <figcaption>Старе місто, Кам’янець-Подільський. Фото ${link('https://commons.wikimedia.org/wiki/File:Kamianets-Podilskyi_Old_Town_street.JPG', 'DiscoverWithDima')}, ${link('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0')}.</figcaption>
      </figure>
    </section>
    ${section('Хто ми', `<p class="long-copy">${escape(copy.about)}</p><p class="section-link">${link(internal('team'), 'Познайомитися з командою')}</p>`, 'about')}
    ${section('З чого почати', paths, 'paths')}
    ${section('Що ми робимо для бізнесу', services, 'services')}
    ${section('Наші роботи', featureList() + '<p class="section-link">' + link(internal(businessProjects), 'Усі роботи команди') + '</p>', 'work')}
    ${section('Як це працює', stepList(copy.steps), 'how')}
    ${section('Новини', newsCards(news.slice(0, 3)) + '<p class="section-link">' + link(internal('news'), 'Усі новини') + ' · ' + link(internal('merch'), 'Мерч IT Kamianets') + '</p>', 'news')}
  `;
  return { title, lead, main };
}

function actions(...links) {
  return `<div class="actions">${links.join('')}</div>`;
}

/** Cards of what a visitor can do. `notes[index]` adds a small line of HTML under a card. */
function offerCards(offers, notes = {}) {
  return `<ul class="grid offer-grid">${offers.map(([title, copy, label, href], index) =>
    `<li class="card offer"><h3>${escape(title)}</h3><p>${escape(copy)}</p>
      ${link(href, label, 'more')}${notes[index] ? `<p class="offer-note">${notes[index]}</p>` : ''}</li>`,
  ).join('')}</ul>`;
}

function stepList(steps) {
  return `<ol class="steps">${steps.map((step) => `<li>${escape(step)}</li>`).join('')}</ol>`;
}

function studentsPage() {
  const copy = studentPage;
  const main = intro(copy.headline, copy.lead, copy.eyebrow).replace('</div>',
    actions(link(internal('profile'), 'Створити профіль', 'button'), link(internal('jobs'), 'Переглянути вакансії', 'secondary')) + '</div>') +
    section('Що можна зробити тут', offerCards(copy.offers, {
      0: escape(copy.profileNote) + ' ' + link(internal('student-profile'), 'Відкрити анкету'),
    }), 'offers') +
    section('Приєднатися до команди', `<p class="long-copy">${escape(copy.team)}</p>${teamForm()}`, 'join-team') +
    section('Як це працює', stepList(copy.steps), 'how') +
    section('Чому варто лишитися в Кам’янці', topicCards(copy.whyStay) +
      '<p class="section-link">' + link(internal('hackathons'), 'Хакатони й командна практика') + '</p>', 'why-stay');
  return { title: copy.headline, lead: copy.lead, main, intake: true };
}

function businessesPage() {
  const copy = businessPage;
  const item = directions.find(({ slug }) => slug === 'businesses');
  const main = intro(copy.headline, copy.lead, copy.eyebrow).replace('</div>',
    actions(link(internal('profile'), 'Створити вакансію', 'button'), link(internal(employees), 'Переглянути працівників', 'secondary')) + '</div>') +
    section('Що можна зробити тут', offerCards(copy.offers, {
      1: escape(copy.jobNote) + ' ' + link('/business-request/?kind=job', 'Надіслати заявку'),
      2: link(copy.serviceLink[1], copy.serviceLink[0]),
    }), 'offers') +
    section('Як це працює', stepList(copy.steps), 'how') +
    section('З чим можна працювати', topicCards(item.topics) +
      '<p class="section-link">' + link(internal(businessProjects), 'Наші готові роботи') + '</p>', 'topics') +
    businessCollaboration();
  return { title: copy.headline, lead: copy.lead, main };
}

function businessCollaboration() {
  const grants = directions.find(({ slug }) => slug === 'grants');
  return section(grants.label,
    '<p class="long-copy">Місцевий бізнес може запропонувати задачу, допомогти з пілотом і разом з IT Kamianets підготувати грантову заявку для проєкту, корисного місту.</p>' +
    topicCards(grants.topics) +
    `<ol class="steps">${grants.steps.map((step) => `<li>${escape(step)}</li>`).join('')}</ol>` +
    '<p class="section-link">' + link(internal('business-request'), 'Запропонувати спільний проєкт') + '</p>', 'grants');
}

function projectsPage() {
  const title = 'Проєкти IT Kamianets';
  const lead = 'Портфоліо команди зі студентами й партнерами. Тут зібрані сайти, вебзастосунки й цифрові рішення для місцевих організацій.';
  const all = `<ul class="grid archive">${projects.map(({ name, date, site, repo, contributors }) => `<li class="card project">
    <h3>${escape(name)}</h3>${date ? `<time datetime="${escape(date)}">${escape(formatDate.format(new Date(date)))}</time>` : ''}
    <div class="inline-links">${site ? link(site, 'Сайт') : ''}${repo ? link(repo, 'GitHub') : ''}</div>
    ${contributors.length ? `<details><summary>Учасники</summary><ul>${contributors.map((url) => '<li>' + link(url, url.split('/').pop()) + '</li>').join('')}</ul></details>` : ''}
  </li>`).join('')}</ul>`;
  return { title, lead, main: intro(title, lead, 'Для бізнесу') + section('Вибрані роботи', featureList(), 'examples') + section('Усі проєкти', all, 'archive') };
}

function personCard({ name, role = 'Член правління', portrait, profiles = [] }, size) {
  const initials = name.split(' ').map((word) => word[0]).join('');
  const media = portrait
    ? `<img class="team-portrait" src="/assets/community/${portrait}" width="${size}" height="${size}" alt="" decoding="async">`
    : `<span class="team-portrait team-initials" aria-hidden="true">${escape(initials)}</span>`;
  return `<li class="card team-person">${media}<div class="team-person-copy">
    <h3>${escape(name)}</h3><p>${escape(role)}</p>
    ${profiles.length ? `<div class="team-profiles">${profiles.map(([label, href]) => `<a class="team-profile" href="${escape(href)}" aria-label="${escape(name)} · ${escape(label)}">${escape(label)}</a>`).join('')}</div>` : ''}
  </div></li>`;
}

function teamPage() {
  const title = 'Команда IT Kamianets';
  const lead = 'Правління, розробники й дизайнери, які розвивають IT у Кам’янці-Подільському.';
  const rows = `<ul class="grid">${team.map(([name, role]) => `<li class="card person"><h3>${escape(name)}</h3><p>${escape(role)}</p></li>`).join('')}</ul>`;
  return { title, lead, main: intro(title, lead, 'Про організацію') +
    section('Керівництво', `<ul class="grid team-leadership">${leadership.map((person) => personCard(person, 96)).join('')}</ul>`, 'leadership') +
    section('Члени правління', `<ul class="grid team-board">${board.map((person) => personCard(person, 64)).join('')}</ul>`, 'board') +
    section('Учасники команди', rows, 'team') +
    section('Робота команди', `<p class="long-copy">Команда поєднує розробку сайтів, командну практику та співпрацю з місцевими партнерами.</p>
    <div class="actions">${link(internal(businessProjects), 'Переглянути проєкти', 'button')}${link(gitHub, 'IT Kamianets на GitHub', 'secondary')}</div>`, 'work') };
}

function contact() {
  const title = 'Зв’яжіться з IT Kamianets';
  const lead = 'Зв’яжіться з IT Kamianets щодо спільних проєктів, студентської практики, співпраці з бізнесом або мерчу.';
  const contactLabels = ['Студентам', 'Місцевому бізнесу', 'Спільні проєкти'];
  const prompts = [
    'Розкажіть, чого хочете навчитися, що вже вмієте й скільки часу маєте.',
    'Підготуйте назву бізнесу, короткий опис задачі та посилання на сайт, якщо він уже є.',
    'Опишіть ідею та партнерів. Якщо є конкурс, додайте посилання і дедлайн.',
  ];
  return { title, lead, intake: true, main: intro(title, lead) +
    `<div class="wrap contact-actions">${link(internal('business-request'), 'Подати заявку від бізнесу', 'button')}${link(internal('student-profile'), 'Створити профіль студента', 'button')}${link(gitHub, 'Організація на GitHub', 'secondary')}</div>` +
    section('Напишіть нам', contactForm(), 'message') +
    section('Що підготувати до розмови', `<ul class="grid">${directions.map((item, index) => `<li id="${item.slug}" class="card contact-card">
      <h3>${escape(contactLabels[index])}</h3><p>${escape(prompts[index])}</p>
    </li>`).join('')}</ul>`, 'prepare') };
}


function newsPage() {
  const title = 'Новини IT Kamianets';
  const lead = 'Архів подій, командних проєктів і матеріалів про веброзробку в Кам’янці-Подільському.';
  return { title, lead, main: intro(title, lead) + section('Архів публікацій', newsCards(news), 'archive') };
}

function merchPage() {
  const title = 'Мерч IT Kamianets';
  const lead = 'Чашки, одяг і наліпки з символікою IT Kamianets. За наявністю, цінами та умовами отримання звертайтеся до команди.';
  return { title, lead, main: intro(title, lead) +
    section('Каталог мерчу', topicCards(merchandise) +
      `<div class="actions">${link('/contact/#message', 'Запитати про мерч', 'button')}</div>`, 'catalog') };
}

function hackathonsPage() {
  const title = 'Хакатони й командна практика';
  const lead = 'Студенти працюють у командах над вебпроєктами, показують демо та отримують відгуки від наставників.';
  return { title, lead, main: intro(title, lead, 'Для студентів') + section('Web Art Work Практика 2026',
    '<p class="long-copy">З 2 лютого до 13 березня 2026 року три команди працювали з Tailwind, Bootstrap і Bulma. За спільним дедлайном вони підготували прототипи й робочі демо.</p>' +
    `<div class="actions">${link('/students/', 'Можливості для студентів', 'button')}${link('/businesses/projects/', 'Переглянути проєкти', 'secondary')}</div>`, 'practice') +
    section('Команди практики', `<ul class="grid">${practiceTeams.map((team) => `<li class="card hack-team">
      <p class="eyebrow">${escape(team.framework)}</p><h3>${escape(team.name)}</h3><p>${escape(team.about)}</p>
      <ul>${team.members.map(([name, login]) => `<li>${link('https://github.com/' + login, name)}</li>`).join('')}${team.qa ? `<li>${escape(team.qa)}, тестування</li>` : ''}</ul>
      <div class="inline-links">${link(team.site, 'Демо')}${link(team.repo, 'Код на GitHub')}</div>
    </li>`).join('')}</ul>` +
    `<p class="section-link">${link('/students/#join-team', 'Хочу в наступну практику')}</p>`, 'teams') };
}

// Projects grouped by the kind of business they help. Empty until the first project is listed, so search engines skip it.
function studentProjectsPage() {
  const { title, lead, empty, call } = projectsCopy;
  const cards = `<ul class="grid category-grid">${businessCategories.map(({ id, title: name, examples }) =>
    `<li id="${escape(id)}" class="card category"><h3>${escape(name)}</h3>${examples ? `<p class="category-examples">${escape(examples)}</p>` : ''}
      <p class="category-empty">${escape(empty)}</p></li>`,
  ).join('')}</ul>`;
  return { title, lead, noindex: true, main: intro(title, lead, 'Проєкти') +
    section('Категорії бізнесу', cards, 'categories') +
    section('Є ідея проєкту?', `<p class="long-copy">${escape(call)}</p>` +
      actions(link('/students/?role=own-project#join-team', 'Запропонувати проєкт', 'button')), 'propose') };
}

const pages = [
  ['', home(), 'home', 'Історична вулиця та перехожі в Кам’янці-Подільському'],
  ['students', studentsPage(), 'students', 'Студенти разом працюють за ноутбуком'],
  ['businesses', businessesPage(), 'businesses', 'Підприємець і розробник обговорюють цифровий проєкт'],
  [businessProjects, projectsPage(), 'projects', 'Ноутбук і телефон з ескізами вебпроєктів'],
  ['projects', studentProjectsPage(), 'projects', 'Ноутбук і телефон з ескізами вебпроєктів'],
  ['team', teamPage(), 'team', 'Ілюстрація командної зустрічі за круглим столом'],
  ['contact', contact(), 'contact', 'Блокнот і конверт на столі біля вікна'],
  ['news', newsPage(), 'news', 'Дошка оголошень спільноти та блокнот'],
  ['merch', merchPage(), 'merch', 'Футболка та сумка на нейтральному тлі'],
  ['hackathons', hackathonsPage(), 'hackathons', 'Студентська команда працює над прототипом'],
  ...intakePages.map(([slug, page]) => {
    const [image, alt] = {
      'business-request': ['business-request', 'Власник бізнесу записує ідею цифрового проєкту'],
      'student-profile': ['student-profile', 'Студент готує матеріали для портфоліо'],
      [employees]: ['directory', 'Картки портфоліо поруч із ноутбуком'],
      jobs: ['directory', 'Картки портфоліо поруч із ноутбуком'],
      'hide-profile': ['privacy', 'Закритий блокнот і символ приватності'],
    }[slug];
    return [slug, page, image, alt];
  }),
];

const generated = file('../src/app/pages/generated/');
await mkdir(generated, { recursive: true });
const routes = [];
const manifest = [];
for (const [slug, page, image, imageAlt] of pages) {
  const name = slug.replaceAll('/', '-') || 'home';
  const folder = new URL(name + '/', generated);
  const media = '/assets/seo/' + image + '.jpg';
  const seo = { title: page.title, description: page.lead, path: internal(slug), image: media, imageAlt, noindex: Boolean(page.noindex) };
  await mkdir(folder, { recursive: true });
  await writeFile(new URL('page.html', folder), page.intake ? `<div appIntake>${page.main}</div>` : page.main);
  await writeFile(new URL('page.ts', folder),
    "import { Component } from '@angular/core';\n" +
    (page.intake ? "import { IntakeDirective } from '../../../feature/intake/intake.directive';\n" : '') +
    `@Component({ selector: 'app-${name}', templateUrl: './page.html'${page.intake ? ', imports: [IntakeDirective]' : ''} })\nexport class Page {}\n`);
  routes.push(`  { path: ${JSON.stringify(slug)}, data: { seo: ${JSON.stringify(seo)} }, loadComponent: () => import('./${name}/page').then(m => m.Page) }`);
  manifest.push(seo);
}
await writeFile(new URL('page-routes.ts', generated), "import { Routes } from '@angular/router';\nexport const pageRoutes: Routes = [\n" + routes.join(',\n') + '\n];\n');
await writeFile(new URL('pages.json', generated), JSON.stringify(manifest, null, 2) + '\n');
console.log('Prepared ' + pages.length + ' Angular pages and ' + projects.length + ' portfolio records.');
