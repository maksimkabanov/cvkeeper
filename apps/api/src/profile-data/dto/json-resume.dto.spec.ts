import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { JSON_RESUME_LIMITS as L } from './json-resume.dto';
import {
  CreateProfileDataDto,
  PROFILE_DATA_TITLE_MAX_LENGTH,
  UpdateProfileDataDto,
} from './profile-data.dto';

/** Same options as the global pipe in `configure-app.ts`. */
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});

const validate = (body: unknown, metatype: new () => object) =>
  pipe.transform(body, { type: 'body', metatype });

const create = (content: unknown, title: unknown = 'CV') =>
  validate({ title, content }, CreateProfileDataDto);

/** Error messages of a rejected body. */
async function errorsOf(promise: Promise<unknown>): Promise<string[]> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(BadRequestException);
    const { message } = (error as BadRequestException).getResponse() as {
      message: string[];
    };
    return message;
  }
  throw new Error('Expected the body to be rejected');
}

/** A document with every field of the JSON Resume v1.0.0 specification. */
const fullResume = () => ({
  $schema:
    'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json',
  basics: {
    name: 'John Doe',
    label: 'Programmer',
    image: 'https://example.com/photo.jpg',
    email: 'john@gmail.com',
    phone: '(912) 555-4321',
    url: 'https://johndoe.com',
    summary: 'A summary of John Doe…',
    location: {
      address: '2712 Broadway St',
      postalCode: 'CA 94115',
      city: 'San Francisco',
      countryCode: 'US',
      region: 'California',
    },
    profiles: [
      {
        network: 'Twitter',
        username: 'john',
        url: 'https://twitter.com/john',
      },
    ],
  },
  work: [
    {
      name: 'Company',
      location: 'Remote',
      description: 'Social media company',
      position: 'President',
      url: 'https://company.com',
      startDate: '2013-01-01',
      endDate: '2014-01',
      summary: 'Description…',
      highlights: ['Started the company'],
    },
  ],
  volunteer: [
    {
      organization: 'Organization',
      position: 'Volunteer',
      url: 'https://organization.com/',
      startDate: '2012',
      endDate: '2013-01-01',
      summary: 'Description…',
      highlights: ["Awarded 'Volunteer of the Month'"],
    },
  ],
  education: [
    {
      institution: 'University',
      url: 'https://institution.com/',
      area: 'Software Development',
      studyType: 'Bachelor',
      startDate: '2011-01-01',
      endDate: '2013-01-01',
      score: '4.0',
      courses: ['DB1101 - Basic SQL'],
    },
  ],
  awards: [
    {
      title: 'Award',
      date: '2014-11-01',
      awarder: 'Company',
      summary: 'There is no spoon.',
    },
  ],
  certificates: [
    {
      name: 'Certificate',
      date: '2021-11-07',
      issuer: 'Company',
      url: 'https://certificate.com',
    },
  ],
  publications: [
    {
      name: 'Publication',
      publisher: 'Company',
      releaseDate: '2014-10-01',
      url: 'https://publication.com',
      summary: 'Description…',
    },
  ],
  skills: [
    { name: 'Web Development', level: 'Master', keywords: ['HTML', 'CSS'] },
  ],
  languages: [{ language: 'English', fluency: 'Native speaker' }],
  interests: [{ name: 'Wildlife', keywords: ['Ferrets', 'Unicorns'] }],
  references: [{ name: 'Jane Doe', reference: 'Reference…' }],
  projects: [
    {
      name: 'Project',
      description: 'Description…',
      highlights: ['Won award at AIHacks 2016'],
      keywords: ['HTML'],
      startDate: '2019-01-01',
      endDate: '2021-01-01',
      url: 'https://project.com/',
      roles: ['Team Lead'],
      entity: 'Entity',
      type: 'application',
    },
  ],
  meta: {
    canonical: 'https://example.com/resume.json',
    version: 'v1.0.0',
    lastModified: '2017-12-24T15:53:00',
  },
});

describe('JSON Resume validation of profile-data bodies', () => {
  describe('accepts', () => {
    it('a document with every field of the specification', async () => {
      const dto = (await create(fullResume())) as CreateProfileDataDto;

      expect(JSON.parse(JSON.stringify(dto.content))).toEqual(fullResume());
    });

    it('an empty document', async () => {
      await expect(create({})).resolves.toBeDefined();
    });

    it('values exactly at the limits', async () => {
      await expect(
        create(
          {
            basics: { name: 'n'.repeat(L.shortText) },
            work: Array.from({ length: L.sectionItems }, () => ({
              summary: 's'.repeat(L.longText),
              highlights: Array.from({ length: L.highlights }, () =>
                'h'.repeat(L.highlight),
              ),
            })),
          },
          't'.repeat(PROFILE_DATA_TITLE_MAX_LENGTH),
        ),
      ).resolves.toBeDefined();
    });
  });

  describe('rejects fields outside the specification', () => {
    it.each([
      ['at the top level', { foo: 1 }, 'property foo should not exist'],
      ['in basics', { basics: { age: 30 } }, 'property age should not exist'],
      [
        'in basics.location',
        { basics: { location: { street: 'x' } } },
        'property street should not exist',
      ],
      [
        'in an item of basics.profiles',
        { basics: { profiles: [{ followers: 5 }] } },
        'property followers should not exist',
      ],
      [
        'in an item of a section',
        { work: [{ name: 'Acme', salary: 1 }] },
        'property salary should not exist',
      ],
      [
        'in meta',
        { meta: { theme: 'even' } },
        'property theme should not exist',
      ],
    ])('%s', async (_where, content, message) => {
      const errors = await errorsOf(create(content));
      expect(errors.join('\n')).toContain(message);
    });

    it('next to title and content', async () => {
      const errors = await errorsOf(
        validate({ title: 'CV', content: {}, extra: 1 }, CreateProfileDataDto),
      );
      expect(errors).toContain('property extra should not exist');
    });
  });

  describe('rejects values that break the specification', () => {
    it.each([
      ['a string where an object is expected', { basics: 'John' }],
      ['an array where an object is expected', { basics: [] }],
      ['an object where an array is expected', { work: { name: 'Acme' } }],
      ['a primitive section item', { work: ['Acme'] }],
      ['a number where a string is expected', { basics: { name: 42 } }],
      ['null', { basics: { name: null } }],
      ['a non-string keyword', { skills: [{ keywords: [1] }] }],
      ['an invalid email', { basics: { email: 'not-an-email' } }],
      ['a URL without a scheme', { basics: { url: 'johndoe.com' } }],
      ['a non-http URL', { basics: { url: 'javascript:alert(1)' } }],
      [
        'a full timestamp as a date',
        { work: [{ startDate: '2024-05-12T10:00' }] },
      ],
      ['a free-form date', { work: [{ startDate: 'May 2024' }] }],
      [
        'a three-letter country code',
        { basics: { location: { countryCode: 'USA' } } },
      ],
      ['a non-ISO lastModified', { meta: { lastModified: 'yesterday' } }],
    ])('%s', async (_case, content) => {
      await errorsOf(create(content));
    });

    it('a body without content', async () => {
      await errorsOf(validate({ title: 'CV' }, CreateProfileDataDto));
    });
  });

  describe('rejects values over the limits', () => {
    const tooMany = <T>(limit: number, item: T) =>
      Array.from({ length: limit + 1 }, () => item);

    it.each([
      ['a long name', { basics: { name: 'n'.repeat(L.shortText + 1) } }],
      ['a long summary', { basics: { summary: 's'.repeat(L.longText + 1) } }],
      ['a long phone', { basics: { phone: '1'.repeat(L.phone + 1) } }],
      [
        'a long URL',
        { basics: { url: `https://example.com/${'a'.repeat(L.url)}` } },
      ],
      [
        'a long address',
        { basics: { location: { address: 'a'.repeat(L.address + 1) } } },
      ],
      ['too many work entries', { work: tooMany(L.sectionItems, {}) }],
      ['too many profiles', { basics: { profiles: tooMany(L.profiles, {}) } }],
      [
        'too many highlights',
        { work: [{ highlights: tooMany(L.highlights, 'h') }] },
      ],
      [
        'a long highlight',
        { work: [{ highlights: ['h'.repeat(L.highlight + 1)] }] },
      ],
      ['too many keywords', { skills: [{ keywords: tooMany(L.tags, 'k') }] }],
      ['a long keyword', { skills: [{ keywords: ['k'.repeat(L.tag + 1)] }] }],
    ])('%s', async (_case, content) => {
      await errorsOf(create(content));
    });

    it('a long title', async () => {
      await errorsOf(create({}, 't'.repeat(PROFILE_DATA_TITLE_MAX_LENGTH + 1)));
    });
  });

  describe('links between projects and work', () => {
    it('accepts work ids and projects that refer to them', async () => {
      const content = {
        work: [
          { id: 'w1', name: 'Acme' },
          { id: 'w_2-B', name: 'Globex' },
        ],
        projects: [
          { name: 'Shop', workId: 'w1', entity: 'Acme' },
          { name: 'Bank', workId: 'w_2-B' },
          { name: 'Blog' },
        ],
      };
      const dto = (await create(content)) as CreateProfileDataDto;

      expect(JSON.parse(JSON.stringify(dto.content))).toEqual(content);
    });

    it.each([
      ['an id with other characters', { work: [{ id: 'w 1' }] }],
      ['a numeric id', { work: [{ id: 1 }] }],
      ['an empty id', { work: [{ id: '' }] }],
      ['a long id', { work: [{ id: 'i'.repeat(L.linkId + 1) }] }],
      [
        'a workId with other characters',
        { work: [{ id: 'w1' }], projects: [{ workId: 'w1/' }] },
      ],
    ])('rejects %s', async (_case, content) => {
      await errorsOf(create(content));
    });

    it('rejects duplicate work ids', async () => {
      const errors = await errorsOf(
        create({ work: [{ id: 'w1' }, { id: 'w2' }, { id: 'w1' }] }),
      );
      expect(errors).toContain('content.work has duplicate ids: w1');
    });

    it('rejects a workId that names no work entry', async () => {
      const errors = await errorsOf(
        create({
          work: [{ id: 'w1' }],
          projects: [{ workId: 'w1' }, { workId: 'gone' }],
        }),
      );
      expect(errors).toContain(
        'content.projects refer to missing work ids: gone',
      );
    });

    it('rejects a workId when there is no work section', async () => {
      const errors = await errorsOf(create({ projects: [{ workId: 'w1' }] }));
      expect(errors).toContain(
        'content.projects refer to missing work ids: w1',
      );
    });

    it('keeps rejecting other fields in work and projects', async () => {
      const errors = await errorsOf(
        create({ work: [{ id: 'w1', employerId: 'x' }] }),
      );
      expect(errors.join('\n')).toContain(
        'property employerId should not exist',
      );
    });
  });

  describe('work keywords', () => {
    it('accepts the technologies of a work entry', async () => {
      const content = {
        work: [{ id: 'w1', name: 'Acme', keywords: ['React', 'TypeScript'] }],
      };
      const dto = (await create(content)) as CreateProfileDataDto;

      expect(JSON.parse(JSON.stringify(dto.content))).toEqual(content);
    });

    it('accepts keywords exactly at the limits', async () => {
      await expect(
        create({
          work: [
            {
              keywords: Array.from({ length: L.tags }, () => 'k'.repeat(L.tag)),
            },
          ],
        }),
      ).resolves.toBeDefined();
    });

    it.each([
      ['a non-string keyword', { work: [{ keywords: [1] }] }],
      ['null keywords', { work: [{ keywords: null }] }],
      ['a string instead of a list', { work: [{ keywords: 'React' }] }],
      [
        'too many keywords',
        { work: [{ keywords: Array.from({ length: L.tags + 1 }, () => 'k') }] },
      ],
      ['a long keyword', { work: [{ keywords: ['k'.repeat(L.tag + 1)] }] }],
    ])('rejects %s', async (_case, content) => {
      await errorsOf(create(content));
    });

    it('still rejects technologies, which is not a field', async () => {
      const errors = await errorsOf(
        create({ work: [{ technologies: ['React'] }] }),
      );
      expect(errors.join('\n')).toContain(
        'property technologies should not exist',
      );
    });
  });

  describe('basics.image', () => {
    /** A data URL of the given total length. */
    const dataUrl = (length: number, type = 'jpeg') => {
      const prefix = `data:image/${type};base64,`;
      return prefix + 'A'.repeat(length - prefix.length);
    };

    it.each([
      ['an https URL', 'https://example.com/photo.jpg'],
      ['a JPEG data URL', dataUrl(1000)],
      ['a PNG data URL', dataUrl(1000, 'png')],
      ['a data URL exactly at the limit', dataUrl(L.imageDataUrl)],
      ['a data URL with padding', 'data:image/png;base64,iVBORw0KGgo='],
    ])('accepts %s', async (_case, image) => {
      await expect(create({ basics: { image } })).resolves.toBeDefined();
    });

    it.each([
      ['a data URL over the limit', dataUrl(L.imageDataUrl + 1)],
      ['an SVG data URL', 'data:image/svg+xml;base64,PHN2Zz4='],
      ['a non-base64 data URL', 'data:image/png,raw'],
      ['broken base64', 'data:image/png;base64,abc$def'],
      ['a URL without a scheme', 'example.com/photo.jpg'],
      ['a non-http URL', 'javascript:alert(1)'],
      ['a long http URL', `https://example.com/${'a'.repeat(L.url)}`],
      ['an empty string', ''],
    ])('rejects %s', async (_case, image) => {
      await errorsOf(create({ basics: { image } }));
    });
  });

  describe('update body', () => {
    it('accepts a title alone', async () => {
      await expect(
        validate({ title: 'Renamed' }, UpdateProfileDataDto),
      ).resolves.toBeDefined();
    });

    it('validates content the same way as on create', async () => {
      await errorsOf(
        validate({ content: { basics: { age: 30 } } }, UpdateProfileDataDto),
      );
    });

    it('rejects an empty or null title', async () => {
      await errorsOf(validate({ title: '' }, UpdateProfileDataDto));
      await errorsOf(validate({ title: null }, UpdateProfileDataDto));
    });
  });
});
