import { NotFoundException } from '@nestjs/common';
import { TemplateLibrary } from '../templates/template-library';
import { RenderService } from './render.service';
import { SAMPLE_PHOTO } from './sample-photo';
import { SAMPLE_RESUME } from './sample-resume';
import type { ResumeSection } from './settings';

const TEMPLATE_IDS = ['classic', 'highlight', 'simple', 'timeline', 'banner'];

describe('RenderService', () => {
  const library = new TemplateLibrary();
  const service = new RenderService(library);

  it('ships the built-in templates', () => {
    // Links and preferences hold these ids: one may be added, never renamed or removed.
    expect(library.list().map((t) => t.meta.id)).toEqual(TEMPLATE_IDS);
  });

  it.each(TEMPLATE_IDS)('renders the sample resume with "%s"', (templateId) => {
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
  });

  it.each(TEMPLATE_IDS)(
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

  describe.each(TEMPLATE_IDS)(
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

  describe.each(TEMPLATE_IDS)('marks for editing with "%s"', (templateId) => {
    const render = (data: object, editable?: boolean) =>
      service.render({
        templateId,
        settings: { showPhoto: true },
        data: data as Record<string, unknown>,
        editable,
      });
    const ATTRIBUTES = / data-edit="([^"]*)"(?: data-edit-fields="([^"]*)")?/g;
    const at = (path: string) =>
      path
        .split(/[.[\]]+/)
        .filter(Boolean)
        .reduce<unknown>(
          (value, key) => (value as Record<string, unknown>)[key],
          SAMPLE_RESUME,
        );
    const marks = (html: string) =>
      [...html.matchAll(ATTRIBUTES)].map(([, path = '', fields = '']) => ({
        path,
        fields: fields.split(' ').filter(Boolean),
      }));

    it('adds nothing but the marks, and only when asked', () => {
      const plain = render(SAMPLE_RESUME);
      expect(marks(plain)).toEqual([]);
      expect(render(SAMPLE_RESUME, true).replace(ATTRIBUTES, '')).toBe(plain);
    });

    it('marks everything the sample resume shows with data it has', () => {
      const found = marks(render(SAMPLE_RESUME, true));
      for (const { path, fields } of found) {
        const value = at(path);
        expect(value).toBeDefined();
        // An element shows at least one of the fields it names
        if (fields.length > 0) {
          expect(
            fields.some((key) => key in (value as Record<string, unknown>)),
          ).toBe(true);
        }
      }

      const marked = new Set(
        found.flatMap(({ path, fields }) =>
          fields.length > 0 ? fields.map((key) => `${path}.${key}`) : [path],
        ),
      );
      const { basics, meta: _meta, ...sections } = SAMPLE_RESUME;
      const expected = [
        'basics',
        ...['name', 'label', 'email', 'phone', 'url', 'summary'].map(
          (key) => `basics.${key}`,
        ),
        ...basics.profiles.map((_, index) => `basics.profiles[${index}]`),
        'basics.location.city',
        'work[0].name',
        'work[0].position',
        'work[0].location',
        'work[0].description',
        'work[0].startDate',
        'work[0].url',
        'work[0].summary',
        'work[0].highlights',
        'work[0].highlights[1]',
        'work[0].keywords',
        'work[0].keywords[4]',
        'projects[0].name',
        'projects[3].roles',
        'projects[3].type',
        'projects[4].description',
        'education[0].institution',
        'education[0].studyType',
        'education[0].startDate',
        'education[0].score',
        'education[0].courses[2]',
        'volunteer[0].organization',
        'volunteer[0].position',
        'volunteer[0].endDate',
        'certificates[0].date',
        'awards[0].awarder',
        'publications[0].releaseDate',
        'interests[0].keywords',
        'references[0].reference',
        // Every section and every entry of it
        ...Object.entries(sections).flatMap(([key, items]) => [
          key,
          ...items.map((_, index) => `${key}[${index}]`),
        ]),
      ];
      expect(expected.filter((path) => !marked.has(path))).toEqual([]);
    });

    it('puts no data into the marks', () => {
      const html = render(
        { work: [{ id: '" onclick="x', name: '" onclick="x' }] },
        true,
      );
      expect(html).not.toContain('" onclick');
      expect(marks(html).map(({ path }) => path)).toContain('work[0]');
    });
  });

  it.each(TEMPLATE_IDS.filter((id) => id !== 'simple'))(
    'shows the photo of the sample resume with "%s"',
    (templateId) => {
      const html = service.render({
        templateId,
        settings: { showPhoto: true },
        data: SAMPLE_RESUME,
      });
      // Handlebars escapes the base64 padding; the browser reads it back.
      const src = SAMPLE_PHOTO.replaceAll('=', '&#x3D;');
      expect(html).toContain(`class="cv-photo" src="${src}"`);
    },
  );

  it.each(TEMPLATE_IDS)(
    'starts a job without a name and a position with its place in "%s"',
    (templateId) => {
      const html = service.render({
        templateId,
        data: { work: [{ location: 'Madrid', startDate: '2020' }] },
      });
      expect(html).toContain('>Madrid<');
    },
  );

  it.each(TEMPLATE_IDS)(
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

  it.each(TEMPLATE_IDS)('sets "%s" in the requested font', (templateId) => {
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
      'font-family: var(--font-dots)',
    ]);
  });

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

  it.each(TEMPLATE_IDS)('orders the sections of "%s"', (templateId) => {
    const headings = (sectionOrder?: ResumeSection[]) =>
      [
        ...service
          .render({
            templateId,
            settings: { sectionOrder },
            data: SAMPLE_RESUME,
          })
          .matchAll(/<h2>([^<]+?) *</g),
      ].map(([, heading]) => heading);
    const usual = [
      'Summary',
      'Key skills',
      'Work experience',
      'Projects',
      'Education',
      'Volunteering',
      'Certificates',
      'Awards',
      'Publications',
      'Interests',
      'References',
      'Languages',
    ];
    expect(headings()).toEqual(usual);
    // Those not named follow in the usual order.
    const first = ['Languages', 'Awards', 'Work experience'];
    expect(headings(['languages', 'awards', 'work'])).toEqual([
      ...first,
      ...usual.filter((heading) => !first.includes(heading)),
    ]);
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

  describe('with the company that sends the resume', () => {
    const logo = 'data:image/png;base64,iVBORw0KGgoA';

    it.each(TEMPLATE_IDS)('shows it above the person with "%s"', (id) => {
      const html = service.render({
        templateId: id,
        data: { basics: { name: 'A. M.' } },
        brand: {
          name: 'Acme',
          logo,
          website: 'www.acme.example/team',
          email: 'sales@acme.example',
          phone: '+34 600',
        },
      });
      expect(html).toContain(`src="${logo}" alt="Acme"`);
      expect(html).toContain(
        '<a href="https://www.acme.example/team">acme.example/team</a>',
      );
      expect(html).toContain('href="mailto:sales@acme.example"');
      expect(html).toContain('href="tel:+34600"');
      expect(html.indexOf(logo)).toBeLessThan(html.indexOf('>A. M.</h1>'));
      // The tab and the metadata of the PDF
      expect(html).toContain('<title>A. M.</title>');
    });

    it('shows its name without a logo, and no unsafe link', () => {
      const html = service.render({
        templateId: 'classic',
        data: {},
        brand: { name: '<b>Acme</b>', website: 'javascript:alert(1)' },
      });
      expect(html).toContain('&lt;b&gt;Acme&lt;/b&gt;');
      expect(html).not.toContain('javascript:alert');
    });
  });

  it('rejects an unknown template', () => {
    expect(() => service.render({ templateId: 'nope', data: {} })).toThrow(
      NotFoundException,
    );
  });
});
