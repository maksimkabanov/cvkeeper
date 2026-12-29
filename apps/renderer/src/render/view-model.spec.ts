import { SAMPLE_RESUME } from './sample-resume';
import { RESUME_SECTIONS, resolveSettings } from './settings';
import {
  buildView,
  countryName,
  phoneUrl,
  safeUrl,
  type ResumeView,
  type TextItem,
} from './view-model';

const settings = resolveSettings({ showPhoto: true, tagStyle: 'pill' });
const withLevels = { ...settings, showSkillLevel: true };
const now = new Date(Date.UTC(2026, 11, 12));

const shown = (items?: TextItem[]) => items?.map((item) => item.text);
/** Items as they are without `editable`: no paths. */
const unmarked = (...texts: string[]) =>
  texts.map((text) => ({ text, path: '' }));

/** The sections shown by `section-extra` that have entries. */
const extrasOf = (view: ResumeView) =>
  view.sections.flatMap(({ extra }) => (extra?.items.length ? [extra] : []));

describe('buildView', () => {
  it('nests linked projects in their work entry and keeps the rest apart', () => {
    const view = buildView(SAMPLE_RESUME, settings, now);
    expect(view.work.map((w) => w.projects.map((p) => p.name))).toEqual([
      ['Report Viewer', 'Scheduling Dashboard'],
      ['Branch Appointments'],
      [],
      [],
      [],
    ]);
    expect(view.projects.map((p) => p.name)).toEqual([
      'Open-source error boundary kit',
      'Trail Notes',
    ]);
  });

  it('formats dates and the total experience', () => {
    const view = buildView(SAMPLE_RESUME, settings, now);
    expect(view.work[0]?.dates).toBe('Apr 2021 - Present');
    expect(view.work[3]?.dates).toBe('Sep 2013 - Dec 2014');
    // Jun 2012 to Dec 2026, no gaps: 14 years 7 months.
    expect(view.workDuration).toBe('14 years 7 months');
    expect(view.education[0]?.dates).toBe('2009 - 2013');
  });

  it('shows skills without keywords as one tag list', () => {
    const view = buildView(
      { skills: [{ name: 'React', level: 'Expert' }, { name: 'Go' }] },
      withLevels,
      now,
    );
    expect(shown(view.skillTags)).toEqual(['React (Expert)', 'Go']);
    expect(view.skillGroups).toEqual([]);
    // Levels are shown only when the setting asks for them.
    expect(
      shown(
        buildView(
          { skills: [{ name: 'React', level: 'Expert' }] },
          settings,
          now,
        ).skillTags,
      ),
    ).toEqual(['React']);

    const grouped = buildView(
      {
        skills: [
          { name: 'Frontend', level: 'Expert', keywords: ['React'] },
          { name: 'Go' },
        ],
      },
      withLevels,
      now,
    );
    expect(grouped.skillTags).toEqual([]);
    expect(grouped.skillGroups).toEqual([
      { path: '', name: 'Frontend (Expert)', keywords: unmarked('React') },
      { path: '', name: 'Go', keywords: [] },
    ]);
  });

  describe('with the levels of the person', () => {
    const levels = [
      { names: ['react', 'reactjs'], level: 5 },
      { names: ['css'], level: 2 },
    ];
    const data = {
      skills: [
        { name: 'Frontend', keywords: ['React.js', 'CSS', 'Vite'] },
        { name: 'Mobile', level: 'Expert', keywords: ['React'] },
      ],
      work: [{ name: 'Acme', keywords: ['React'] }],
    };
    const view = (changes: object) =>
      buildView(data, { ...settings, ...changes }, now, false, levels);

    it('writes them after the skills, in the language of the resume', () => {
      const { skillGroups, work } = view({
        showSkillLevel: true,
        skillLevelStyle: 'words',
        language: 'ru',
      });
      expect(
        skillGroups.map(({ name, keywords }) => [name, shown(keywords)]),
      ).toEqual([
        ['Frontend', ['React.js (Эксперт)', 'CSS (Базовый)', 'Vite']],
        ['Mobile (Expert)', ['React (Эксперт)']],
      ]);
      expect(shown(work[0]?.keywords)).toEqual(['React']);
    });

    it('draws them as dots, apart from the name of the skill', () => {
      const [frontend] = view({
        skillLevelStyle: 'dots',
      }).skillGroups;
      expect(shown(frontend?.keywords)).toEqual(['React.js', 'CSS', 'Vite']);
      expect(frontend?.keywords.map(({ level }) => level)).toEqual([
        { name: 'Expert', dots: '●●●●●' },
        { name: 'Elementary', dots: '●●○○○' },
        undefined,
      ]);
    });

    it('takes them before the level of a skill without keywords', () => {
      const { skillTags } = buildView(
        {
          skills: [
            { name: 'React', level: 'Good' },
            { name: 'Go', level: 'Good' },
          ],
        },
        { ...withLevels, skillLevelStyle: 'words' },
        now,
        false,
        levels,
      );
      expect(shown(skillTags)).toEqual(['React (Expert)', 'Go (Good)']);
    });

    it.each([
      ['words', { name: 'React (Expert)', keywords: [] }],
      [
        'dots',
        {
          name: 'React',
          level: { name: 'Expert', dots: '●●●●●' },
          keywords: [],
        },
      ],
    ] as const)(
      'shows as %s that of a skill which stands among groups',
      (skillLevelStyle, expected) => {
        const { skillGroups } = buildView(
          { skills: [{ name: 'Web', keywords: ['Vite'] }, { name: 'React' }] },
          { ...settings, skillLevelStyle },
          now,
          false,
          levels,
        );
        expect(skillGroups[1]).toEqual({ path: '', ...expected });
      },
    );

    it('has none of them when only the levels of the document are shown', () => {
      const { skillGroups } = view({ showSkillLevel: true });
      const page = JSON.stringify(skillGroups);
      expect(page).toContain('Mobile (Expert)');
      expect(page).not.toMatch(/"level"|React \(Expert\)|Elementary/);
    });
  });

  it('shows only the keywords of a single skill without a level', () => {
    const view = buildView(
      { skills: [{ name: 'Frontend', keywords: ['React', 'CSS'] }] },
      withLevels,
      now,
    );
    expect(shown(view.skillTags)).toEqual(['React', 'CSS']);
    expect(view.skillGroups).toEqual([]);

    const leveled = buildView(
      {
        skills: [
          { name: 'Frontend', level: 'Expert', keywords: ['React', 'CSS'] },
        ],
      },
      withLevels,
      now,
    );
    expect(leveled.skillTags).toEqual([]);
    expect(leveled.skillGroups).toEqual([
      {
        path: '',
        name: 'Frontend (Expert)',
        keywords: unmarked('React', 'CSS'),
      },
    ]);
    // With levels hidden, the level does not keep the skill a group.
    expect(
      buildView(
        {
          skills: [
            { name: 'Frontend', level: 'Expert', keywords: ['React', 'CSS'] },
          ],
        },
        settings,
        now,
      ).skillTags,
    ).toEqual(unmarked('React', 'CSS'));

    const nameOnly = buildView(
      { skills: [{ name: 'Go', level: 'Junior' }] },
      withLevels,
      now,
    );
    expect(shown(nameOnly.skillTags)).toEqual(['Go (Junior)']);
  });

  it('labels profiles with their link, else the network and username', () => {
    const view = buildView(
      {
        basics: {
          profiles: [
            { network: 'LinkedIn', url: 'https://www.linkedin.com/in/x/' },
            { network: 'Twitter', username: 'x' },
            {
              network: 'GitHub',
              username: 'x',
              url: 'https://github.com/x',
            },
            { username: 'x' },
            { network: 'Mastodon', url: 'https://example.social/@x' },
            { network: 'Empty' },
          ],
        },
      },
      settings,
      now,
    );
    expect(view.basics.profiles).toEqual([
      expect.objectContaining({ icon: 'linkedin', label: 'linkedin.com/in/x' }),
      expect.objectContaining({ icon: 'x', label: 'Twitter: x', url: null }),
      expect.objectContaining({ icon: 'github', label: 'github.com/x' }),
      expect.objectContaining({ icon: 'website', label: 'x' }),
      expect.objectContaining({ icon: 'website', label: 'example.social/@x' }),
    ]);
  });

  it('reads every field of the specification the templates show', () => {
    const view = buildView(
      {
        basics: {
          phone: '+34 600-000-000',
          location: {
            address: 'Carrer Gran 1',
            postalCode: '08001',
            city: 'Barcelona',
            countryCode: 'es',
          },
        },
        work: [
          {
            id: 'acme',
            name: 'Acme',
            url: 'https://www.acme.example/',
            location: 'Madrid',
            description: 'Logistics software',
          },
        ],
        projects: [
          { workId: 'acme', name: 'Nested', entity: 'Acme', roles: ['Lead'] },
          {
            name: 'Own',
            url: 'http://github.com/x/own',
            entity: 'Foundation',
            type: 'library',
            roles: ['Author', 'Maintainer'],
          },
        ],
        education: [
          {
            institution: 'UPC',
            url: 'https://upc.edu',
            courses: ['Compilers', ' '],
          },
        ],
        skills: [{ name: 'React', level: 'Expert' }, { name: 'Go' }],
        certificates: [
          { name: 'PSM I', url: 'https://www.scrum.org/certificates/1' },
        ],
        references: [
          { name: 'Jane Doe', reference: 'Great to work with.' },
          { reference: 'No name, left out.' },
        ],
      },
      withLevels,
      now,
    );
    expect(view.basics.phoneUrl).toBe('tel:+34600000000');
    // The street address and postal code stay private.
    expect(view.basics.location).toBe('Barcelona, Spain');
    expect(view.work[0]).toEqual(
      expect.objectContaining({
        location: 'Madrid',
        description: 'Logistics software',
        urlLabel: 'acme.example',
      }),
    );
    // The employer's name is not repeated as the entity of its project.
    expect(view.work[0]?.projects[0]).toEqual(
      expect.objectContaining({ entity: '', details: 'Lead' }),
    );
    expect(view.projects[0]?.urlLabel).toBe('github.com/x/own');
    expect(view.projects[0]?.details).toBe(
      'Author, Maintainer · Foundation · library',
    );
    expect(view.education[0]).toEqual(
      expect.objectContaining({
        url: 'https://upc.edu',
        urlLabel: 'upc.edu',
        courses: unmarked('Compilers'),
      }),
    );
    expect(shown(view.skillTags)).toEqual(['React (Expert)', 'Go']);
    expect(extrasOf(view)).toEqual([
      expect.objectContaining({
        key: 'certificates',
        items: [
          expect.objectContaining({
            url: 'https://www.scrum.org/certificates/1',
            urlLabel: 'scrum.org/certificates/1',
          }),
        ],
      }),
      expect.objectContaining({
        key: 'references',
        items: [
          expect.objectContaining({
            title: 'Jane Doe',
            summary: 'Great to work with.',
          }),
        ],
      }),
    ]);
  });

  it('names the country in the resume language', () => {
    expect(countryName('ES', 'ru')).toBe('Испания');
    expect(countryName('ES', 'es')).toBe('España');
    expect(countryName('Spain', 'en')).toBe('SPAIN');
    expect(phoneUrl('call me')).toBeNull();
  });

  it('drops links and photos with unsafe schemes', () => {
    expect(safeUrl('javascript:alert(1)')).toBeNull();
    expect(safeUrl('https://example.com')).toBe('https://example.com');
    expect(safeUrl('mailto:a@example.com')).toBe('mailto:a@example.com');

    const photo = (image: string, showPhoto = true) =>
      buildView({ basics: { image } }, { ...settings, showPhoto }, now).basics
        .image;
    expect(photo('data:image/png;base64,AAAA')).toBe(
      'data:image/png;base64,AAAA',
    );
    expect(photo('data:image/svg+xml;base64,AAAA')).toBeNull();
    expect(photo('http://example.com/a.png')).toBeNull();
    expect(photo('data:image/png;base64,AAAA', false)).toBeNull();
  });

  it('leaves out values of the wrong type instead of failing', () => {
    const view = buildView(
      {
        basics: { name: 42, profiles: 'none', location: [] },
        work: [null, 'x', { name: 'Kept', highlights: [1, ' ', 'Yes'] }],
        languages: [
          { language: 'English', fluency: 'Native' },
          { fluency: 'B2' },
        ],
      },
      settings,
      now,
    );
    expect(view.basics.name).toBe('');
    expect(view.basics.profiles).toEqual([]);
    expect(view.work).toHaveLength(1);
    expect(shown(view.work[0]?.highlights)).toEqual(['Yes']);
    expect(shown(view.languages)).toEqual(['English (Native)']);
    expect(buildView('nonsense', settings, now).work).toEqual([]);
  });

  it('lists only the extra sections that have entries', () => {
    const view = buildView(SAMPLE_RESUME, settings, now);
    expect(extrasOf(view).map((section) => section.key)).toEqual([
      'volunteer',
      'certificates',
      'awards',
      'publications',
      'interests',
      'references',
    ]);
    expect(
      extrasOf(buildView({ awards: [{ summary: 'No title' }] }, settings, now)),
    ).toEqual([]);
    expect(extrasOf(view)[1]?.items[0]).toEqual(
      expect.objectContaining({
        title: 'Professional Scrum Master I',
        subtitle: 'Scrum.org',
        dates: 'Jun 2019',
      }),
    );
  });
});

describe('buildView of unchecked data', () => {
  it('shows a project once when jobs share an id', () => {
    const view = buildView(
      {
        work: [
          { id: 'a', name: 'First' },
          { id: 'a', name: 'Second' },
        ],
        projects: [
          { workId: 'a', name: 'One' },
          { workId: 'a', name: 'Two' },
        ],
      },
      settings,
      now,
    );
    expect(
      view.work.map(({ projects }) => projects.map(({ name }) => name)),
    ).toEqual([['One', 'Two'], []]);
    expect(view.projects).toEqual([]);
  });
});

describe('buildView for editing', () => {
  it('counts the entries it leaves out in the paths', () => {
    const view = buildView(
      {
        basics: { profiles: [{ network: 'Empty' }, { username: 'x' }] },
        work: [
          null,
          {
            id: 'a',
            name: 'Acme',
            highlights: ['', 'Yes'],
            keywords: [1, 'Go'],
          },
        ],
        projects: [{ name: 'Own' }, { workId: 'a', name: 'Nested' }],
        skills: [{ level: 'No name' }, { name: 'React' }],
        education: ['x', { institution: 'UPC', courses: [' ', 'Compilers'] }],
        languages: [{ fluency: 'B2' }, { language: 'English' }],
        awards: [{ summary: 'No title' }, { title: 'Prize' }],
      },
      settings,
      now,
      true,
    );
    expect(view.basics.profiles[0]?.path).toBe('basics.profiles[1]');
    expect(view.work[0]?.path).toBe('work[1]');
    expect(view.work[0]?.highlights).toEqual([
      { text: 'Yes', path: 'work[1].highlights[1]' },
    ]);
    expect(view.work[0]?.keywords[0]?.path).toBe('work[1].keywords[1]');
    expect(view.work[0]?.projects[0]?.path).toBe('projects[1]');
    expect(view.projects[0]?.path).toBe('projects[0]');
    expect(view.skillTags[0]?.path).toBe('skills[1]');
    expect(view.education[0]?.courses[0]?.path).toBe('education[1].courses[1]');
    expect(view.languages[0]?.path).toBe('languages[1]');
    expect(extrasOf(view)[0]?.path).toBe('awards');
    expect(extrasOf(view)[0]?.items[0]?.path).toBe('awards[1]');
  });

  it('points the tags of an only skill to its keywords', () => {
    const view = buildView(
      { skills: [{ name: 'Frontend', keywords: ['React', 'CSS'] }] },
      settings,
      now,
      true,
    );
    expect(view.skillTags.map((tag) => tag.path)).toEqual([
      'skills[0].keywords[0]',
      'skills[0].keywords[1]',
    ]);
  });
});

describe('the length of jobs and projects', () => {
  const data = {
    work: [{ name: 'Acme', startDate: '2021-04', endDate: '2023-03' }],
    projects: [{ name: 'Kit', startDate: '2026-11' }],
    education: [
      { institution: 'UPC', startDate: '2009-09', endDate: '2013-06' },
    ],
    volunteer: [
      { organization: 'Club', startDate: '2019-09', endDate: '2020-06' },
    ],
  };

  it.each([
    [
      'follows the dates of jobs and projects only',
      { showDuration: true },
      [
        'Apr 2021 - Mar 2023 · 2\u00a0years',
        'Nov 2026 - Present · 2\u00a0months',
      ],
    ],
    [
      'is left out by default',
      {},
      ['Apr 2021 - Mar 2023', 'Nov 2026 - Present'],
    ],
  ])('%s', (_name, asked, workAndProject) => {
    const view = buildView(data, { ...settings, ...asked }, now);
    expect([
      view.work[0].dates,
      view.projects[0].dates,
      view.education[0].dates,
      extrasOf(view)[0].items[0].dates,
    ]).toEqual([
      ...workAndProject,
      'Sep 2009 - Jun 2013',
      'Sep 2019 - Jun 2020',
    ]);
  });
});

describe('resolveSettings', () => {
  it('takes requested values the template offers, else its defaults', () => {
    const offered = { tagStyle: 'pill', accentColor: '#0f766e' } as const;
    expect(resolveSettings(offered)).toEqual({
      tagStyle: 'pill',
      accentColor: '#0f766e',
      showPhoto: false,
      showSkillLevel: false,
      showDuration: false,
      sectionOrder: [...RESUME_SECTIONS],
      smartPageBreaks: true,
      font: 'arial',
      language: 'en',
    });
    expect(
      resolveSettings(offered, {
        tagStyle: 'plain',
        showPhoto: true,
        showSkillLevel: true,
        skillLevelStyle: 'dots',
        showDuration: true,
        smartPageBreaks: false,
        font: 'inter',
        sectionOrder: ['languages'],
        language: 'ru',
      }),
    ).toEqual({
      tagStyle: 'plain',
      accentColor: '#0f766e',
      // The template has no place for a photo.
      showPhoto: false,
      // Skill levels, durations, page breaks and the font apply to every template.
      showSkillLevel: true,
      skillLevelStyle: 'dots',
      showDuration: true,
      smartPageBreaks: false,
      font: 'inter',
      sectionOrder: ['languages', ...RESUME_SECTIONS.slice(0, -1)],
      language: 'ru',
    });
  });

  it('never lets an invalid colour through', () => {
    expect(
      resolveSettings({ accentColor: '#000000' }, { accentColor: 'red;}' })
        .accentColor,
    ).toBe('#1f2937');
  });
});
