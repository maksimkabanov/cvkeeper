import { SAMPLE_PHOTO } from './sample-photo';

/**
 * A made-up resume, in English, that fills every field of JSON Resume v1.0.0
 * and the cvkeeper additions (linked work projects, `work[].keywords`), with
 * the variety a real one has: work entries with two projects, one project or
 * none, with and without highlights and technologies, short and long texts,
 * skills grouped with keywords. Long enough to take more than one page.
 * Used by tests, for looking at templates while working on them, and as the
 * example the workplace shows templates with (`GET /api/render/sample`).
 */
export const SAMPLE_RESUME = {
  basics: {
    name: 'Alex Morgan',
    label: 'Senior Frontend Engineer',
    image: SAMPLE_PHOTO,
    email: 'alex.morgan@example.com',
    phone: '+34 600 000 000',
    url: 'https://alexmorgan.example.com',
    summary:
      'Frontend engineer with twelve years of building data-heavy web applications for retail, banking and analytics. Comfortable owning a feature from the first sketch to production monitoring, and at home on the backend side when an API needs to change with it. Known for calm debugging of hard rendering and performance problems, for clear writing in distributed teams, and for leaving codebases easier to work in than I found them.',
    location: {
      address: 'Carrer de Mallorca 100',
      postalCode: '08036',
      city: 'Barcelona',
      region: 'Catalonia',
      countryCode: 'ES',
    },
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
      location: 'Remote',
      description: 'Business intelligence software',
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
      location: 'Madrid, Spain',
      description: 'IT outsourcing',
      startDate: '2016-02',
      endDate: '2021-03',
      summary:
        'Outsourcing company; most of the time embedded in the teams of a large banking client.',
      keywords: ['Angular', 'RxJS', 'TypeScript', 'Node.js'],
    },
    {
      id: 'lumen',
      name: 'Lumen Health',
      position: 'Frontend Developer (contract)',
      url: 'https://lumenhealth.example.com',
      location: 'Barcelona, Spain',
      description: 'Telemedicine start-up, 40 people',
      startDate: '2015-01',
      endDate: '2016-01',
      summary:
        'Joined as the second frontend developer when the product was a prototype and stayed until the first public release. Owned the patient web app end to end: video consultations, appointment booking, prescriptions and the payment flow, together with a designer and two backend developers.',
      highlights: [
        'Built the video consultation screen on WebRTC with a fallback to phone calls on weak connections.',
        'Brought the patient app to WCAG 2.1 AA, which a hospital partner required before signing.',
        'Set up the first end-to-end tests and a release checklist that the team still used years later.',
      ],
      keywords: ['AngularJS', 'WebRTC', 'Sass', 'Protractor'],
    },
    {
      id: 'tidewater',
      name: 'Tidewater Retail',
      position: 'Full-Stack Developer',
      location: 'Barcelona, Spain',
      startDate: '2013-09',
      endDate: '2014-12',
      summary:
        'In-house development of order management and reporting tools for a retail chain of 300 stores.',
      highlights: [
        'Built the order management interface and the SQL behind its core business rules.',
        'Replaced manual weekly reports with generated PDF and Excel exports.',
      ],
      keywords: ['JavaScript', 'PHP', 'PostgreSQL', 'ExtJS'],
    },
    {
      name: 'Pixel & Pine Studio',
      position: 'Junior Web Developer',
      startDate: '2012-06',
      endDate: '2013-08',
      summary:
        'Small agency: websites and online shops for local businesses, built from designs to launch.',
    },
  ],
  projects: [
    {
      workId: 'northwind',
      entity: 'Northwind Analytics',
      name: 'Report Viewer',
      roles: ['Tech lead'],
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
      url: 'https://harbor.example.com/branch-appointments',
      description:
        'Web and mobile apps for booking and handling appointments in bank branches.',
      highlights: [
        'Split a monolithic frontend into modules loaded on demand.',
        'Moved the mobile app to a predictable state management model, ending a class of crashes.',
      ],
    },
    {
      name: 'Open-source error boundary kit',
      entity: 'Frontend Tools Collective',
      type: 'library',
      roles: ['Author', 'Maintainer'],
      description:
        'A small library that stops errors from being reported twice when micro-frontends each install their own handlers.',
      url: 'https://github.com/alexmorgan/boundary-kit',
      startDate: '2024-05',
      endDate: '2024-08',
      keywords: ['React', 'TypeScript', 'Vitest'],
    },
    {
      name: 'Trail Notes',
      type: 'application',
      description:
        'A hiking journal that works offline: routes, photos and notes sync once the phone is back online.',
      highlights: [
        'Offline-first storage with conflict resolution for edits made on two devices.',
        'About 2,000 monthly users, mostly from word of mouth in climbing clubs.',
      ],
      url: 'https://trailnotes.example.com',
      startDate: '2022-01',
      keywords: ['React Native', 'SQLite', 'Expo'],
    },
  ],
  skills: [
    {
      name: 'Frontend',
      level: 'Expert',
      keywords: [
        'React',
        'TypeScript',
        'Angular',
        'Redux Toolkit',
        'RxJS',
        'Micro-frontends',
      ],
    },
    {
      name: 'Backend',
      level: 'Intermediate',
      keywords: ['Node.js', 'NestJS', 'REST and OpenAPI', 'PostgreSQL'],
    },
    {
      name: 'Testing and quality',
      keywords: ['Jest', 'Cypress', 'Playwright', 'Accessibility audits'],
    },
    {
      name: 'Ways of working',
      keywords: [
        'Performance optimization',
        'Design reviews',
        'Mentoring',
        'Remote collaboration',
      ],
    },
  ],
  education: [
    {
      institution: 'Polytechnic University of Catalonia',
      area: 'Computer Science',
      studyType: 'Bachelor',
      url: 'https://www.upc.edu',
      startDate: '2009',
      endDate: '2013',
      score: 'GPA 8.7 / 10',
      courses: ['Compilers', 'Computer Graphics', 'Distributed Systems'],
    },
    {
      institution: 'Open University of Catalonia',
      area: 'Human-Computer Interaction',
      studyType: 'Postgraduate certificate',
      startDate: '2019-09',
      endDate: '2020-06',
    },
  ],
  volunteer: [
    {
      organization: 'Code Club Barcelona',
      position: 'Mentor',
      url: 'https://codeclub.example.org',
      startDate: '2018-09',
      endDate: '2020-06',
      summary: 'Weekly programming lessons for children aged 9 to 13.',
      highlights: ['Prepared a course on building games in the browser.'],
    },
  ],
  awards: [
    {
      title: 'Engineering Excellence Award',
      date: '2023-12',
      awarder: 'Northwind Analytics',
      summary: 'For the virtualized table engine of the report viewer.',
    },
    {
      title: 'Hackathon winner, accessibility track',
      date: '2017-05',
      awarder: 'Barcelona JS Conf',
    },
  ],
  publications: [
    {
      name: 'Rendering huge tables in the browser',
      publisher: 'Frontend Weekly',
      releaseDate: '2022-10',
      url: 'https://frontendweekly.example.com/huge-tables',
      summary: 'How virtualization and merged cells can live together.',
    },
  ],
  interests: [
    { name: 'Photography', keywords: ['Film', 'Street'] },
    { name: 'Climbing' },
  ],
  references: [
    {
      name: 'Jordan Lee, Engineering Manager at Northwind Analytics',
      reference:
        'Alex took the report viewer from our slowest screen to our fastest, and taught the team how along the way.',
    },
    {
      name: 'Marta Ruiz, CTO at Lumen Health',
      reference:
        'Calm under deadlines and careful with details that patients notice. I would hire Alex again without a second thought.',
    },
  ],
  certificates: [
    {
      name: 'Professional Scrum Master I',
      issuer: 'Scrum.org',
      date: '2019-06',
      url: 'https://www.scrum.org/certificates/example',
    },
  ],
  languages: [
    { language: 'English', fluency: 'Fluent' },
    { language: 'Spanish', fluency: 'Native' },
    { language: 'Catalan', fluency: 'Intermediate' },
  ],
  meta: { version: 'v1.0.0', lastModified: '2026-12-01T10:00:00' },
};
