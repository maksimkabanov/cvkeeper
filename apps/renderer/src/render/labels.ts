/** Languages a resume can be rendered in (headings, dates, durations). */
export const RESUME_LANGUAGES = ['en', 'es', 'fr', 'pt', 'ru'] as const;
export type ResumeLanguage = (typeof RESUME_LANGUAGES)[number];

export interface Labels {
  summary: string;
  skills: string;
  work: string;
  projects: string;
  education: string;
  languages: string;
  volunteer: string;
  certificates: string;
  awards: string;
  publications: string;
  interests: string;
  references: string;
  technologies: string;
  courses: string;
  present: string;
  months: readonly string[];
  years: Record<Intl.LDMLPluralRule, string>;
  monthsCount: Record<Intl.LDMLPluralRule, string>;
}

const englishCounts = (one: string, other: string) =>
  ({ zero: other, one, two: other, few: other, many: other, other }) as const;

export const LABELS: Record<ResumeLanguage, Labels> = {
  en: {
    summary: 'Summary',
    skills: 'Key skills',
    work: 'Work experience',
    projects: 'Projects',
    education: 'Education',
    languages: 'Languages',
    volunteer: 'Volunteering',
    certificates: 'Certificates',
    awards: 'Awards',
    publications: 'Publications',
    interests: 'Interests',
    references: 'References',
    technologies: 'Technologies',
    courses: 'Courses',
    present: 'Present',
    months: [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ],
    years: englishCounts('year', 'years'),
    monthsCount: englishCounts('month', 'months'),
  },
  es: {
    summary: 'Resumen',
    skills: 'Habilidades clave',
    work: 'Experiencia laboral',
    projects: 'Proyectos',
    education: 'Educación',
    languages: 'Idiomas',
    volunteer: 'Voluntariado',
    certificates: 'Certificados',
    awards: 'Premios',
    publications: 'Publicaciones',
    interests: 'Intereses',
    references: 'Referencias',
    technologies: 'Tecnologías',
    courses: 'Cursos',
    present: 'Actualidad',
    months: [
      'ene',
      'feb',
      'mar',
      'abr',
      'may',
      'jun',
      'jul',
      'ago',
      'sept',
      'oct',
      'nov',
      'dic',
    ],
    years: englishCounts('año', 'años'),
    monthsCount: englishCounts('mes', 'meses'),
  },
  fr: {
    summary: 'Profil',
    skills: 'Compétences clés',
    work: 'Expérience professionnelle',
    projects: 'Projets',
    education: 'Formation',
    languages: 'Langues',
    volunteer: 'Bénévolat',
    certificates: 'Certifications',
    awards: 'Distinctions',
    publications: 'Publications',
    interests: 'Centres d’intérêt',
    references: 'Références',
    technologies: 'Technologies',
    courses: 'Cours',
    present: 'aujourd’hui',
    months: [
      'janv.',
      'févr.',
      'mars',
      'avr.',
      'mai',
      'juin',
      'juil.',
      'août',
      'sept.',
      'oct.',
      'nov.',
      'déc.',
    ],
    years: englishCounts('an', 'ans'),
    monthsCount: englishCounts('mois', 'mois'),
  },
  pt: {
    summary: 'Resumo',
    skills: 'Competências',
    work: 'Experiência profissional',
    projects: 'Projetos',
    education: 'Formação',
    languages: 'Idiomas',
    volunteer: 'Voluntariado',
    certificates: 'Certificados',
    awards: 'Prêmios',
    publications: 'Publicações',
    interests: 'Interesses',
    references: 'Referências',
    technologies: 'Tecnologias',
    courses: 'Cursos',
    present: 'atual',
    months: [
      'jan',
      'fev',
      'mar',
      'abr',
      'mai',
      'jun',
      'jul',
      'ago',
      'set',
      'out',
      'nov',
      'dez',
    ],
    years: englishCounts('ano', 'anos'),
    monthsCount: englishCounts('mês', 'meses'),
  },
  ru: {
    summary: 'О себе',
    skills: 'Ключевые навыки',
    work: 'Опыт работы',
    projects: 'Проекты',
    education: 'Образование',
    languages: 'Языки',
    volunteer: 'Волонтёрство',
    certificates: 'Сертификаты',
    awards: 'Награды',
    publications: 'Публикации',
    interests: 'Интересы',
    references: 'Рекомендации',
    technologies: 'Технологии',
    courses: 'Курсы',
    present: 'н. в.',
    months: [
      'янв',
      'фев',
      'мар',
      'апр',
      'май',
      'июн',
      'июл',
      'авг',
      'сен',
      'окт',
      'ноя',
      'дек',
    ],
    years: {
      zero: 'лет',
      one: 'год',
      two: 'года',
      few: 'года',
      many: 'лет',
      other: 'года',
    },
    monthsCount: {
      zero: 'месяцев',
      one: 'месяц',
      two: 'месяца',
      few: 'месяца',
      many: 'месяцев',
      other: 'месяца',
    },
  },
};
