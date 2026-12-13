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
      expect(html).toContain('url(/api/render/fonts/');
      // The paginator and its page styles are inlined.
      expect(html).toContain('class="pg-page pg-measure"');
      expect(html).toContain('cvkeeper:paginated');
    },
  );

  it.each(['classic', 'highlight', 'simple'])(
    'shows every section and field of the sample resume with "%s"',
    (templateId) => {
      const html = service.render({ templateId, data: SAMPLE_RESUME });
      for (const shown of [
        'href="tel:+34600000000"',
        'Barcelona, Catalonia, Spain',
        'Business intelligence software',
        'Madrid, Spain',
        'Author, Maintainer · Frontend Tools Collective · library',
        'Tech lead',
        'Frontend:',
        'Accessibility audits',
        'Lumen Health',
        'Pixel &amp; Pine Studio',
        'Trail Notes',
        'Marta Ruiz, CTO at Lumen Health',
        'href="https://www.upc.edu"',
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
      // Skill levels are not supported yet.
      expect(html).not.toContain('(Expert)');
      // The street address stays private.
      expect(html).not.toContain('Carrer de Mallorca');
      expect(html).not.toContain('08036');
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

  it('applies settings to the document', () => {
    const html = service.render({
      templateId: 'classic',
      settings: { splitText: true, tagStyle: 'plain', accentColor: '#123456' },
      data: SAMPLE_RESUME,
    });
    expect(html).toContain('data-split-text="true"');
    expect(html).toContain('--accent: #123456');
    expect(html).toContain('cv--tags-plain');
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
