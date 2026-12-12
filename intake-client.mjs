import { levels, roles, workFormats } from './intake-options.mjs';

const directoryPath = '/api/students-directory';

async function api(path, data) {
  const response = await fetch(path, data ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  } : undefined);
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? 'Сервіс тимчасово недоступний. Спробуйте ще раз.');
  return result;
}

function message(status, text, error = false) {
  status.textContent = text;
  status.toggleAttribute('data-error', error);
}

function formData(form, kind, context) {
  const fields = new FormData(form);
  const data = Object.fromEntries(fields);
  data.requestId = context.id;
  if (kind === 'business-requests') {
    data.needs = fields.getAll('needs');
    data.upgrades = fields.has('upgrades');
    data.candidate = context.candidate;
  } else if (kind === 'student-profiles') {
    data.roles = fields.getAll('roles');
    data.formats = fields.getAll('formats');
    data.publish = fields.has('publish');
    data.removalKey = context.removalKey;
  }
  return data;
}

function validGroups(form, status) {
  for (const group of form.querySelectorAll('[data-required-group]')) {
    if (!group.querySelector(':checked')) {
      message(status, group.dataset.requiredGroup === 'roles' ? 'Оберіть щонайменше один IT-напрям.' : 'Оберіть щонайменше один формат роботи.', true);
      group.querySelector('input').focus();
      return false;
    }
  }
  return true;
}

function enableForm(form) {
  const kind = form.dataset.intake;
  const status = form.querySelector('[data-status]');
  const button = form.querySelector('button[type=submit]');
  const student = kind === 'student-profiles';
  const removal = kind === 'hide-profile';
  if (!globalThis.crypto?.randomUUID || location.protocol === 'file:') {
    message(status, 'Відкрийте сайт через локальний або робочий сервер, щоб надіслати форму.', true);
    form.inert = false;
    button.disabled = true;
    return;
  }
  const context = { id: crypto.randomUUID(), removalKey: student ? crypto.randomUUID() : null };
  if (kind === 'business-requests') {
    context.candidate = new URLSearchParams(location.search).get('student') ?? '';
    if (context.candidate) {
      const note = form.querySelector('[data-candidate]');
      note.hidden = false;
      note.textContent = 'Заявка пов’язана з обраним профілем студента.';
      api(directoryPath).then(({ profiles }) => {
        const match = profiles.find(({ id }) => id === context.candidate);
        if (match) note.textContent = 'Хочу познайомитися зі студентом: ' + match.name;
      }).catch(() => {});
    }
  }
  const [profileId, key] = location.hash.slice(1).split('.');
  if (removal && (!profileId || !key)) {
    message(status, 'Для цієї дії потрібне повне посилання, видане після публікації.', true);
    form.inert = false;
    button.disabled = true;
    return;
  }

  let submitting = false;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting || !validGroups(form, status)) return;
    submitting = true;
    button.disabled = true;
    message(status, 'Надсилаємо…');
    try {
      const result = await api('/api/' + kind, removal ? { id: profileId, key } : formData(form, kind, context));
      if (removal) {
        message(status, 'Профіль приховано з каталогу.');
        history.replaceState(null, '', location.pathname);
      } else if (student) {
        const notice = result.published ? 'Профіль опубліковано в каталозі.' : 'Профіль збережено для команди IT Kamianets.';
        message(status, result.preview ? 'Локальний перегляд. ' + notice : notice);
        if (result.published) {
          const detail = form.querySelector('[data-profile-result]');
          const link = document.createElement('a');
          link.href = '/hide-profile/#' + result.id + '.' + context.removalKey;
          link.textContent = 'Посилання для приховування профілю';
          detail.append(link, '. Збережіть його, щоб самостійно прибрати профіль з каталогу.');
          detail.hidden = false;
        }
      } else {
        message(status, result.preview ? 'Заявку збережено в локальному перегляді. Telegram вимкнено.' : 'Заявку надіслано. Команда зв’яжеться з вами за вказаним контактом.');
      }
      for (const field of form.querySelectorAll('input, select, textarea')) field.disabled = true;
    } catch (error) {
      message(status, error.message || 'Не вдалося надіслати дані.', true);
      submitting = false;
      button.disabled = false;
    }
  });
  form.inert = false;
}

const labels = (values, options) => values.map((value) => options[value]).filter(Boolean).join(', ');
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function card(profile) {
  const item = element('li', '', 'card');
  item.append(
    element('h2', profile.name),
    element('p', labels(profile.roles, roles), 'eyebrow'),
    element('p', [labels(profile.formats, workFormats), levels[profile.level], profile.hours && profile.hours + ' год/тиждень'].filter(Boolean).join(' · ')),
    element('p', profile.skills),
  );
  if (profile.bio) item.append(element('p', profile.bio));
  const actions = element('div', '', 'inline-links');
  if (profile.portfolio) {
    const url = new URL(profile.portfolio);
    if (['http:', 'https:'].includes(url.protocol)) {
      const portfolio = element('a', 'Портфоліо');
      portfolio.href = url.href;
      actions.append(portfolio);
    }
  }
  const request = element('a', 'Запросити до задачі');
  request.href = '/business-request/?student=' + encodeURIComponent(profile.id);
  actions.append(request);
  item.append(actions);
  return item;
}

async function enableDirectory(directory) {
  const status = directory.querySelector('[data-status]');
  const search = directory.querySelector('[data-search]');
  const role = directory.querySelector('[data-role]');
  const list = directory.querySelector('[data-profiles]');
  try {
    const { profiles } = await api(directoryPath);
    const filter = () => {
      const needle = search.value.trim().toLocaleLowerCase('uk');
      const matches = profiles.filter((person) => (!role.value || person.roles.includes(role.value)) &&
        [person.name, person.skills, labels(person.roles, roles)].join(' ').toLocaleLowerCase('uk').includes(needle));
      list.replaceChildren(...matches.map(card));
      message(status, !profiles.length ? 'Поки що немає опублікованих профілів.' : matches.length ? 'Профілів знайдено: ' + matches.length : 'Немає профілів за цими умовами.');
    };
    search.disabled = role.disabled = false;
    search.addEventListener('input', filter);
    role.addEventListener('change', filter);
    filter();
  } catch {
    message(status, 'Не вдалося завантажити каталог. Оновіть сторінку або спробуйте пізніше.', true);
  }
}

export function connectIntake(root) {
  const form = root.querySelector('[data-intake]');
  const directory = root.querySelector('[data-directory]');
  if (form) enableForm(form);
  if (directory) enableDirectory(directory);
}
