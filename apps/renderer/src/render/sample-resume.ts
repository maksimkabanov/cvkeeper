/**
 * A made-up resume that uses every part templates show: linked work projects,
 * own projects, keywords, profiles. Long enough to take more than one page.
 * Used by tests and for looking at templates while working on them.
 */
export const SAMPLE_RESUME = {
  basics: {
    name: 'Alex Morgan',
    label: 'Senior Frontend Engineer',
    email: 'alex.morgan@example.com',
    phone: '+34 600 000 000',
    url: 'https://alexmorgan.example.com',
    summary:
      'Frontend engineer with twelve years of building data-heavy web applications for retail, banking and analytics. Comfortable owning a feature from the first sketch to production monitoring, and at home on the backend side when an API needs to change with it. Known for calm debugging of hard rendering and performance problems, for clear writing in distributed teams, and for leaving codebases easier to work in than I found them.',
    location: { city: 'Barcelona', countryCode: 'ES' },
    profiles: [
      {
        network: 'LinkedIn',
        username: 'alexmorgan',
        url: 'https://www.linkedin.com/in/alexmorgan',
      },
      {
        network: 'GitHub',
        username: 'alexmorgan',
        url: 'https://github.com/alexmorgan',
      },
    ],
  },
  work: [
    {
      id: 'northwind',
      name: 'Northwind Analytics',
      position: 'Senior Frontend Engineer',
      url: 'https://northwind.example.com',
      startDate: '2021-04',
      summary:
        'Product company building a self-service reporting suite used by large enterprises.',
      highlights: [
        'Led the move of the report viewer to a micro-frontend architecture, letting four teams release independently.',
        'Mentored five engineers and introduced design reviews for every cross-team change.',
      ],
      keywords: ['React', 'TypeScript', 'Redux Toolkit', 'Jest', 'Cypress'],
    },
    {
      id: 'harbor',
      name: 'Harbor Systems',
      position: 'Frontend Engineer',
      startDate: '2016-02',
      endDate: '2021-03',
      summary:
        'Outsourcing company; most of the time embedded in the teams of a large banking client.',
      keywords: ['Angular', 'RxJS', 'TypeScript', 'Node.js'],
    },
    {
      id: 'tidewater',
      name: 'Tidewater Retail',
      position: 'Full-Stack Developer',
      startDate: '2013-09',
      endDate: '2016-01',
      summary:
        'In-house development of order management and reporting tools for a retail chain of 300 stores.',
      highlights: [
        'Built the order management interface and the SQL behind its core business rules.',
        'Replaced manual weekly reports with generated PDF and Excel exports.',
      ],
      keywords: ['JavaScript', 'PHP', 'PostgreSQL', 'ExtJS'],
    },
  ],
  projects: [
    {
      workId: 'northwind',
      entity: 'Northwind Analytics',
      name: 'Report Viewer',
      description:
        'The component that renders every report of the suite, from small tables to dashboards with tens of thousands of cells.',
      highlights: [
        'Built a virtualized table engine that renders 10,000+ rows with merged cells in under a second.',
        'Rewrote border rendering so web reports match the desktop editor pixel for pixel.',
        'Isolated embedded widgets in iframes talking over postMessage with strict origin checks.',
        'Found and fixed memory leaks that slowed down sessions lasting a whole working day.',
      ],
    },
    {
      workId: 'northwind',
      entity: 'Northwind Analytics',
      name: 'Scheduling Dashboard',
      description:
        'Internal planning tool for assigning people to projects across offices.',
      highlights: [
        'Designed interactive timelines with drag-and-drop allocation and live capacity.',
        'Cut batch export of 60 profiles from minutes to seconds by reworking the rendering pipeline.',
      ],
    },
    {
      workId: 'harbor',
      entity: 'Harbor Systems',
      name: 'Branch Appointments',
      description:
        'Web and mobile apps for booking and handling appointments in bank branches.',
      highlights: [
        'Split a monolithic frontend into modules loaded on demand.',
        'Moved the mobile app to a predictable state management model, ending a class of crashes.',
      ],
    },
    {
      name: 'Open-source error boundary kit',
      description:
        'A small library that stops errors from being reported twice when micro-frontends each install their own handlers.',
      url: 'https://github.com/alexmorgan/boundary-kit',
      startDate: '2024-05',
      endDate: '2024-08',
      keywords: ['React', 'TypeScript', 'Vitest'],
    },
  ],
  skills: [
    { name: 'React' },
    { name: 'TypeScript' },
    { name: 'Angular' },
    { name: 'Micro-frontends' },
    { name: 'Performance optimization' },
    { name: 'Node.js' },
    { name: 'REST and OpenAPI' },
    { name: 'Testing (Jest, Cypress)' },
    { name: 'Remote collaboration' },
  ],
  education: [
    {
      institution: 'Polytechnic University of Catalonia',
      area: 'Computer Science',
      studyType: 'Bachelor',
      startDate: '2009',
      endDate: '2013',
    },
  ],
  certificates: [
    {
      name: 'Professional Scrum Master I',
      issuer: 'Scrum.org',
      date: '2019-06',
    },
  ],
  languages: [
    { language: 'English', fluency: 'Fluent' },
    { language: 'Spanish', fluency: 'Native' },
  ],
};
