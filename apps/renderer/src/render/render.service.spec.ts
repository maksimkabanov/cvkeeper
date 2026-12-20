import { NotFoundException } from '@nestjs/common';
import { TemplateLibrary } from '../templates/template-library';
import { RenderService } from './render.service';
import { SAMPLE_PHOTO } from './sample-photo';
import { SAMPLE_RESUME } from './sample-resume';

describe('RenderService', () => {
  const library = new TemplateLibrary();
  const service = new RenderService(library);

  it('ships the three built-in templates', () => {
    expect(library.list().map((t) => t.meta.id)).toEqual([
      'classic',
      'highlight',
      'simple',
    ]);
  });

  it.each(['classic', 'highlight', 'simple'])(
    'renders the sample resume with "%s"',
    (templateId) => {
      const html = service.render({ templateId, data: SAMPLE_RESUME });
      expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
      expect(html).toContain('Alex Morgan');
      expect(html).toContain('Report Viewer');
      expect(html).toContain('Content-Security-Policy');
      // A system font by default: the page looks the same saved to a file or opened
      // where the font route is out of reach.
      expect(html).toContain("--font: Arial, 'Liberation Sans'");
      expect(html).not.toContain('@font-face');
      expect(html).not.toContain('/api/render/fonts/');
      // The paginator and its page styles are inlined.
      expect(html).toContain('class="pg-page pg-measure"');
      expect(html).toContain('cvkeeper:paginated');
      // Phones must not enlarge the text of the fixed-size pages.
      expect(html).toContain('-webkit-text-size-adjust: 100%');
    },
  );

  it.each(['classic', 'highlight', 'simple'])(
    'shows every section and field of the sample resume with "%s"',
    (templateId) => {
      const html = service.render({
        templateId,
        settings: { showSkillLevel: true },
        data: SAMPLE_RESUME,
      });
      for (const shown of [
        'href="tel:+34600000000"',
        'Barcelona, Catalonia, Spain',
        'Business intelligence software',
        'Madrid, Spain',
        'Author, Maintainer · Frontend Tools Collective · library',
        'Tech lead',
        'Frontend (Expert):',
        'Backend (Intermediate):',
        'Accessibility audits',
        'Lumen Health',
        'Pixel &amp; Pine Studio',
        'Trail Notes',
        'Marta Ruiz, CTO at Lumen Health',
        'href="https://www.upc.edu"',
        // Links of entries are shown as text, not only behind their name.
        '>northwind.example.com</a>',
        '>github.com/alexmorgan/boundary-kit</a>',
        '>harbor.example.com/branch-appointments</a>',
        '>upc.edu</a>',
        '>codeclub.example.org</a>',
        '>scrum.org/certificates/example</a>',
        '>frontendweekly.example.com/huge-tables</a>',
        'Computer Graphics',
        'GPA 8.7 / 10',
        'Code Club Barcelona',
        'Engineering Excellence Award',
        'Rendering huge tables in the browser',
        'Photography',
        'Jordan Lee, Engineering Manager at Northwind Analytics',
        'Professional Scrum Master I',
        'alexmorgan',
      ]) {
        expect(html).toContain(shown);
      }
      // The street address stays private.
      expect(html).not.toContain('Carrer de Mallorca');
      expect(html).not.toContain('08036');
    },
  );

  describe.each(['classic', 'highlight', 'simple'])(
    'text that resume parsers read with "%s"',
    (templateId) => {
      it.each(['plain', 'pill'] as const)(
        'separates %s tags with commas in the text',
        (tagStyle) => {
          const html = service.render({
            templateId,
            settings: { tagStyle },
            data: SAMPLE_RESUME,
          });
          expect(html).toContain(
            'React</span><span class="cv-sep">,</span></li> <li class="cv-tag"><span class="cv-tag-text">TypeScript',
          );
          // The last tag of a list has no comma after it.
          expect(html).toContain(
            '<span class="cv-tag-text">Micro-frontends</span></li></ul>',
          );
        },
      );

      it('shows the commas between pills on the page', () => {
        const css = library.get(templateId)?.css ?? '';
        const rules = [...css.matchAll(/\.cv-sep\s*\{([^}]*)\}/g)]
          .map((match) => match[1])
          .join(';');
        expect(rules).toContain('color');
        // Each of these hides the comma on the page, and some drop it from
        // the text of the PDF too.
        expect(rules).not.toMatch(
          /transparent|width:\s*0|display:\s*none|opacity|font-size|overflow|transform/,
        );
      });

      it('names the network of every profile', () => {
        const html = service.render({ templateId, data: SAMPLE_RESUME });
        expect(html).toContain('linkedin.com/in/alexmorgan');
        expect(html).toContain('github.com/alexmorgan');
      });

      it('links every profile that has a URL', () => {
        const html = service.render({ templateId, data: SAMPLE_RESUME });
        expect(html).toMatch(
          /<a href="https:\/\/www\.linkedin\.com\/in\/alexmorgan"[^>]*>linkedin\.com\/in\/alexmorgan<\/a>/,
        );
      });
    },
  );

  it.each(['classic', 'highlight'])(
    'shows the photo of the sample resume with "%s"',
    (templateId) => {
      const html = service.render({ templateId, data: SAMPLE_RESUME });
      // Handlebars escapes the base64 padding; the browser reads it back.
      const src = SAMPLE_PHOTO.replaceAll('=', '&#x3D;');
      expect(html).toContain(`class="cv-photo" src="${src}"`);
    },
  );

  it.each(['classic', 'highlight', 'simple'])(
    'hides skill levels unless asked with "%s"',
    (templateId) => {
      const html = service.render({ templateId, data: SAMPLE_RESUME });
      expect(html).toContain('Frontend:');
      expect(html).not.toContain('(Expert)');
    },
  );

  it('applies settings to the document', () => {
    const html = service.render({
      templateId: 'classic',
      settings: { tagStyle: 'plain', accentColor: '#123456' },
      data: SAMPLE_RESUME,
    });
    expect(html).toContain('--accent: #123456');
    expect(html).toContain('cv--tags-plain');
  });

  it.each(['classic', 'highlight', 'simple'])(
    'sets "%s" in the requested font',
    (templateId) => {
      const html = service.render({
        templateId,
        settings: { font: 'roboto' },
        data: SAMPLE_RESUME,
      });
      expect(html).toContain('--font: Roboto,');
      expect(html).toContain('@font-face');
      // The template names no font of its own.
      const css = library.get(templateId)?.css ?? '';
      expect(css.match(/font-family:[^;]*/g)).toEqual([
        'font-family: var(--font)',
      ]);
    },
  );

  it('lays out with smart page breaks unless they are turned off', () => {
    const render = (smartPageBreaks?: boolean) =>
      service.render({
        templateId: 'simple',
        settings: { smartPageBreaks },
        data: SAMPLE_RESUME,
      });
    const smart = '<div class="pg-page pg-measure"><div class="pg-body">';
    const flow = '<div class="pg-page pg-measure" data-pg-flow>';
    expect(render()).toContain(smart);
    expect(render(true)).toContain(smart);
    expect(render(false)).toContain(flow);
    expect(render(false)).not.toContain(smart);
  });

  it('renders headings in the requested language', () => {
    const html = service.render({
      templateId: 'simple',
      settings: { language: 'ru' },
      data: SAMPLE_RESUME,
    });
    expect(html).toContain('lang="ru"');
    expect(html).toContain('Опыт работы');
    expect(html).toContain('апр 2021 - н. в.');
  });

  it('escapes markup in the data', () => {
    const html = service.render({
      templateId: 'classic',
      data: {
        basics: {
          name: '</style><script>alert(1)</script>',
          summary: '<img src=x onerror=alert(1)>',
        },
      },
    });
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src');
  });

  it('rejects an unknown template', () => {
    expect(() => service.render({ templateId: 'nope', data: {} })).toThrow(
      NotFoundException,
    );
  });
});
