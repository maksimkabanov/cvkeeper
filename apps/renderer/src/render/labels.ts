/** Languages a resume can be rendered in (headings, dates, durations). */
export const RESUME_LANGUAGES = ['en', 'es', 'ru'] as const;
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
  technologies: string;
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
    technologies: 'Technologies',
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
    technologies: 'Tecnologías',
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
    technologies: 'Технологии',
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
