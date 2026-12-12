import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

export interface PageSeo {
  title: string;
  description: string;
  path: string;
  image: string;
  imageAlt: string;
  noindex: boolean;
}

const origin = 'https://itkamianets.com';
const name = 'IT Kamianets';
const logo = origin + '/assets/community/logo.webp';
const organization = {
  '@type': 'Organization', '@id': origin + '/#organization', name, url: origin + '/', logo,
  areaServed: { '@type': 'City', name: 'Кам’янець-Подільський' },
  sameAs: ['https://github.com/IT-Kamianets'],
};

@Injectable()
export class SiteTitleStrategy extends TitleStrategy {
  private readonly document = inject(DOCUMENT);
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    let route = snapshot.root;
    while (route.firstChild) route = route.firstChild;
    const page: PageSeo = route.data['seo'] ?? {
      title: 'Сторінку не знайдено', description: 'Перевірте адресу або поверніться на головну сторінку.',
      path: '', image: '/assets/seo/home.jpg', imageAlt: 'Старе місто Кам’янця-Подільського', noindex: true,
    };
    const url = origin + page.path;
    const title = page.title + ' | ' + name;
    const image = origin + page.image;
    this.title.setTitle(title);

    for (const [key, content] of Object.entries({
      description: page.description,
      robots: page.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large',
      'twitter:card': 'summary_large_image',
      'twitter:title': title,
      'twitter:description': page.description,
      'twitter:image': image,
      'twitter:image:alt': page.imageAlt,
    })) this.meta.updateTag({ name: key, content });

    for (const [key, content] of Object.entries({
      'og:type': 'website', 'og:site_name': name, 'og:locale': 'uk_UA',
      'og:title': title, 'og:description': page.description, 'og:url': url,
      'og:image': image, 'og:image:alt': page.imageAlt, 'og:image:type': 'image/jpeg',
      'og:image:width': '1200', 'og:image:height': '630',
    })) this.meta.updateTag({ property: key, content });

    const head = this.document.head;
    let canonical = head.querySelector<HTMLLinkElement>('link[rel=canonical]');
    if (page.path) {
      if (!canonical) {
        canonical = this.document.createElement('link');
        canonical.rel = 'canonical';
        head.appendChild(canonical);
      }
      canonical.href = url;
    } else if (canonical) head.removeChild(canonical);

    let schema = head.querySelector<HTMLScriptElement>('#site-schema');
    if (!schema) {
      schema = this.document.createElement('script');
      schema.type = 'application/ld+json';
      schema.id = 'site-schema';
      head.appendChild(schema);
    }
    const website = { '@type': 'WebSite', '@id': origin + '/#website', name, url: origin + '/', inLanguage: 'uk', publisher: { '@id': organization['@id'] } };
    const pageData = {
      '@type': page.path === '/contact/' ? 'ContactPage' : page.path === '/team/' ? 'AboutPage' : 'WebPage',
      '@id': url + '#page', name: page.title, description: page.description, url, inLanguage: 'uk',
      isPartOf: { '@id': website['@id'] }, primaryImageOfPage: { '@type': 'ImageObject', url: image, width: 1200, height: 630 },
    };
    schema.textContent = JSON.stringify({
      '@context': 'https://schema.org', '@graph': page.noindex ? [organization, website] : [organization, website, pageData],
    }).replace(/</g, '\\u003c');
  }
}
