import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdir, stat } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { businessNeeds, budgets, levels, roles, workFormats } from './intake-options.mjs';

const preview = process.env.ITK_PREVIEW === '1';
const slug = process.env.ITK_CONTACT_SLUG?.trim() || 'itkamianets';
const endpoint = process.env.ITK_CONTACT_URL ?? 'https://it.webart.work/api/telegram/contact';
const root = fileURLToPath(new URL('./dist/app/browser/', import.meta.url));
const storage = process.env.ITK_DATA_FILE ?? fileURLToPath(new URL(preview ? './.data/preview.sqlite' : './.data/intake.sqlite', import.meta.url));
await mkdir(dirname(storage), { recursive: true, mode: 0o700 });
const db = new DatabaseSync(storage);
db.exec(`
  PRAGMA busy_timeout = 5000;
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS submissions (
    id TEXT PRIMARY KEY, kind TEXT NOT NULL, payload TEXT NOT NULL,
    removal_hash TEXT, published INTEGER NOT NULL DEFAULT 0,
    notified INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);
const find = db.prepare('SELECT * FROM submissions WHERE id = ?');
const insert = db.prepare('INSERT INTO submissions (id, kind, payload, removal_hash, published) VALUES (?, ?, ?, ?, ?)');
const delivered = db.prepare('UPDATE submissions SET notified = 1 WHERE id = ?');
const savedProfile = db.prepare("SELECT id, payload FROM submissions WHERE id = ? AND kind = 'student-profiles' AND published = 1 AND notified = 1");
const list = db.prepare("SELECT id, payload FROM submissions WHERE kind = 'student-profiles' AND published = 1 AND notified = 1 ORDER BY created DESC, id");
const hide = db.prepare("UPDATE submissions SET published = 0 WHERE id = ? AND kind = 'student-profiles' AND removal_hash = ?");
const inFlight = new Map();
const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const validId = (value) => typeof value === 'string' && idPattern.test(value);
const acceptedContact = /^(?:[^\s@]+@[^\s@]+\.[^\s@]+|@[a-z\d_]{5,32}|\+?[\d\s().-]{7,25})$/i;

class InputError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function field(data, key, max, label, required = false) {
  const value = typeof data[key] === 'string' ? data[key].trim() : '';
  if ((required && !value) || value.length > max) {
    throw new InputError(`Перевірте поле «${label}».`);
  }
  return value;
}

function webAddress(data, key, max, label) {
  const value = field(data, key, max, label);
  if (!value) return '';
  let parsed;
  try { parsed = new URL(value); } catch { throw new InputError(`Перевірте посилання «${label}».`); }
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) {
    throw new InputError(`У полі «${label}» потрібне посилання http або https.`);
  }
  return value;
}

function options(data, key, labels, required = false) {
  const values = Array.isArray(data[key]) ? [...new Set(data[key])] : [];
  if ((required && values.length === 0) || values.some((value) => typeof value !== 'string' || !Object.hasOwn(labels, value))) {
    throw new InputError('Перевірте обрані напрями, потреби або формати роботи.');
  }
  return Object.keys(labels).filter((value) => values.includes(value));
}

function choice(data, key, labels) {
  if (typeof data[key] !== 'string' || !Object.hasOwn(labels, data[key])) {
    throw new InputError('Оберіть один із запропонованих варіантів.');
  }
  return data[key];
}

function contact(data) {
  const value = field(data, 'contact', 120, 'Контакт', true);
  if (!acceptedContact.test(value) || (!/[@a-z]/i.test(value) && value.replace(/\D/g, '').length < 7)) {
    throw new InputError('Вкажіть телефон, email або Telegram у форматі @ім’я.');
  }
  return value;
}

function validate(data, kind) {
  if (!validId(data.requestId)) throw new InputError('Оновіть сторінку й повторіть спробу.');
  if (kind === 'contact-requests') {
    return {
      name: field(data, 'name', 80, 'Ім’я', true),
      contact: contact(data),
      description: field(data, 'description', 1100, 'Повідомлення', true),
    };
  }
  if (kind === 'business-requests') {
    const candidate = field(data, 'candidate', 36, 'Профіль студента');
    const match = candidate ? savedProfile.get(candidate) : null;
    if (candidate && !match) throw new InputError('Профіль уже недоступний. Поверніться до каталогу або відкрийте чисту заявку.');
    return {
      company: field(data, 'company', 100, 'Назва бізнесу', true),
      name: field(data, 'name', 80, 'Ім’я', true),
      contact: contact(data),
      needs: options(data, 'needs', businessNeeds),
      description: field(data, 'description', 1100, 'Задача', true),
      budget: choice(data, 'budget', budgets),
      upgrades: data.upgrades === true,
      website: webAddress(data, 'website', 200, 'Сайт бізнесу'),
      timeline: field(data, 'timeline', 100, 'Бажані строки'),
      candidate,
    };
  }
  if (!validId(data.removalKey)) throw new InputError('Оновіть сторінку й повторіть спробу.');
  const hours = data.hours === '' || data.hours === undefined ? null : Number(data.hours);
  if (hours !== null && (!Number.isInteger(hours) || hours < 1 || hours > 60)) throw new InputError('Вкажіть від 1 до 60 годин на тиждень.');
  const profile = {
    name: field(data, 'name', 70, 'Ім’я для профілю', true),
    roles: options(data, 'roles', roles, true),
    formats: options(data, 'formats', workFormats, true),
    skills: field(data, 'skills', 150, 'Навички', true),
    bio: field(data, 'bio', 500, 'Опис задачі'),
    level: choice(data, 'level', levels),
    portfolio: webAddress(data, 'portfolio', 220, 'Портфоліо'),
    hours,
  };
  const publish = data.publish === true;
  if (publish && /(?:@[^\s@]{4,}|(?:\+?\d[\s().-]*){8,})/u.test([profile.name, profile.skills, profile.bio].join(' '))) {
    throw new InputError('Перенесіть контактні дані в поле для команди, щоб вони не з’явилися в каталозі.');
  }
  return { profile, contact: contact(data), publish };
}

const labelList = (values, labels) => values.map((value) => labels[value]).join(', ');
const checksum = (value) => createHash('sha256').update(value).digest('hex');
const textMessage = (title, fields) => [title, '', ...fields.filter(([, value]) => value !== '' && value != null).map(([label, value]) => `${label}: ${value}`)].join('\n');

function notification(kind, id, values) {
  if (kind === 'contact-requests') {
    return textMessage('IT Kamianets • Повідомлення з сайту', [
      ['Номер', id], ['Ім’я', values.name], ['Контакт', values.contact], ['Повідомлення', values.description],
    ]);
  }
  if (kind === 'business-requests') {
    return textMessage('IT Kamianets • Заявка від бізнесу', [
      ['Номер', id], ['Бізнес', values.company], ['Ім’я', values.name],
      ['Контакт', values.contact], ['Потреби', labelList(values.needs, businessNeeds)],
      ['Задача', values.description], ['Бюджет', budgets[values.budget]],
      ['Пропозиція на покращення', values.upgrades ? 'Так' : 'Не запитано'],
      ['Сайт', values.website], ['Строки', values.timeline], ['Профіль студента', values.candidate],
    ]);
  }
  const { profile, contact: address, publish } = values;
  return textMessage('IT Kamianets • Студентський профіль', [
    ['Номер', id], ['Ім’я', profile.name], ['Контакт для команди', address],
    ['Напрями', labelList(profile.roles, roles)], ['Формати', labelList(profile.formats, workFormats)],
    ['Навички', profile.skills], ['Досвід', levels[profile.level]], ['Годин на тиждень', profile.hours],
    ['Опис', profile.bio], ['Портфоліо', profile.portfolio], ['Відкритий каталог', publish ? 'Так' : 'Ні'],
  ]);
}

async function send(kind, id, values) {
  if (preview) return;
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      redirect: 'error',
      body: JSON.stringify({ slug, message: notification(kind, id, values) }),
      signal: AbortSignal.timeout(12_000),
    });
    if (response.ok && await response.json() === true) return;
    console.error('Telegram contact API returned an unsuccessful response:', response.status);
  } catch (error) {
    console.error('Telegram contact API unavailable:', error.name);
  }
  throw new InputError('Дані збережено, але Telegram не підтвердив доставку. Повторіть надсилання з цієї сторінки.', 502);
}

async function submit(kind, data) {
  const values = validate(data, kind);
  const id = data.requestId;
  const payload = JSON.stringify(values);
  const key = kind === 'student-profiles' ? checksum(data.removalKey) : null;
  const existing = find.get(id);
  if (existing && (existing.kind !== kind || existing.payload !== payload || existing.removal_hash !== key)) {
    throw new InputError('Заявку змінено після спроби надсилання. Оновіть сторінку, щоб подати нову заявку.', 409);
  }
  if (!existing) insert.run(id, kind, payload, key, Number(values.publish === true));
  if (!existing?.notified) {
    if (!inFlight.has(id)) {
      inFlight.set(id, send(kind, id, values).then(() => delivered.run(id)).finally(() => inFlight.delete(id)));
    }
    await inFlight.get(id);
  }
  return { id, preview, published: kind === 'student-profiles' && Boolean(find.get(id).published) };
}

async function body(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) {
    throw new InputError('Очікуються дані форми.', 415);
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > 12_000) throw new InputError('Дані форми завеликі.', 413);
    chunks.push(chunk);
  }
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') throw new Error();
    return parsed;
  } catch { throw new InputError('Не вдалося прочитати дані форми.'); }
}

function json(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  response.end(JSON.stringify(value));
}

const media = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };

async function servePage(request, response, pathname) {
  if (!['GET', 'HEAD'].includes(request.method)) throw new InputError('Метод не підтримується.', 405);
  const local = resolve(root, '.' + decodeURIComponent(pathname));
  if (!local.startsWith(root.endsWith(sep) ? root : root + sep) && local !== resolve(root)) throw new InputError('Сторінку не знайдено.', 404);
  let target = local;
  try {
    if ((await stat(target)).isDirectory()) target = resolve(target, 'index.html');
    if (!(await stat(target)).isFile() || !media[extname(target)]) throw new Error();
  } catch {
    if (extname(local)) throw new InputError('Сторінку не знайдено.', 404);
    const fallback = resolve(root, '404/index.html');
    await stat(fallback);
    response.writeHead(404, { 'Content-Type': media['.html'], 'X-Content-Type-Options': 'nosniff' });
    if (request.method === 'HEAD') return response.end();
    return createReadStream(fallback).on('error', () => response.destroy()).pipe(response);
  }
  response.writeHead(200, { 'Content-Type': media[extname(target)], 'X-Content-Type-Options': 'nosniff' });
  if (request.method === 'HEAD') response.end();
  else createReadStream(target).on('error', () => response.destroy()).pipe(response);
}

const server = createServer(async (request, response) => {
  try {
    const { pathname, search } = new URL(request.url, 'http://localhost');
    if (['GET', 'HEAD'].includes(request.method) && pathname.endsWith('/index.html')) {
      response.writeHead(308, { Location: './' + search });
      return response.end();
    }
    if (!pathname.startsWith('/api/')) return await servePage(request, response, pathname);
    if (request.method === 'GET' && pathname === '/api/students-directory') {
      const profiles = list.all().map(({ id, payload }) => ({ id, ...JSON.parse(payload).profile }));
      return json(response, 200, { profiles, preview });
    }
    if (request.method === 'POST' && ['/api/contact-requests', '/api/business-requests', '/api/student-profiles', '/api/hide-profile'].includes(pathname)) {
      const data = await body(request);
      if (pathname === '/api/hide-profile') {
        if (!validId(data.id) || !validId(data.key) || !hide.run(data.id, checksum(data.key)).changes) {
          throw new InputError('Посилання для приховування профілю недійсне.', 404);
        }
        return json(response, 200, { preview });
      }
      return json(response, 201, await submit(pathname.slice(5), data));
    }
    throw new InputError('Сторінку не знайдено.', 404);
  } catch (error) {
    if (!(error instanceof InputError)) console.error(error.name);
    if (!response.headersSent) json(response, error.status ?? 500, { error: error instanceof InputError ? error.message : 'Сталася помилка. Спробуйте ще раз.' });
    else response.destroy();
  }
});
server.listen(Number(process.env.PORT ?? 4379), process.env.ITK_HOST ?? '127.0.0.1', () => {
  const address = server.address();
  console.log(`IT Kamianets at http://${address.address}:${address.port}/${preview ? ' (preview, Telegram off)' : ''}`);
});
