export type Iso8601 = string; // e.g. "2024-05-12", "2024-05" or "2024"

export type ResumeSchema = {
  $schema?: string;
  basics?: Basics;
  work?: Work[];
  volunteer?: Volunteer[];
  education?: Education[];
  awards?: Award[];
  certificates?: Certificate[];
  publications?: Publication[];
  skills?: Skill[];
  languages?: Language[];
  interests?: Interest[];
  references?: Reference[];
  projects?: Project[];
  meta?: Meta;
};

export type Basics = {
  name?: string;
  label?: string;
  image?: string;
  email?: string;
  phone?: string;
  url?: string;
  summary?: string;
  location?: Location;
  profiles?: Profile[];
};

export type Location = {
  address?: string;
  postalCode?: string;
  city?: string;
  countryCode?: string; // ISO 3166-1 alpha-2, e.g. "ES" or "US"
  region?: string;
};

export type Profile = {
  network?: string;
  username?: string;
  url?: string;
};

export type Work = {
  name?: string;
  location?: string;
  description?: string;
  position?: string;
  url?: string;
  startDate?: Iso8601;
  endDate?: Iso8601;
  summary?: string;
  highlights?: string[];
};

export type Volunteer = {
  organization?: string;
  position?: string;
  url?: string;
  startDate?: Iso8601;
  endDate?: Iso8601;
  summary?: string;
  highlights?: string[];
};

export type Education = {
  institution?: string;
  url?: string;
  area?: string;
  studyType?: string;
  startDate?: Iso8601;
  endDate?: Iso8601;
  score?: string;
  courses?: string[];
};

export type Award = {
  title?: string;
  date?: Iso8601;
  awarder?: string;
  summary?: string;
};

export type Certificate = {
  name?: string;
  date?: Iso8601;
  url?: string;
  issuer?: string;
};

export type Publication = {
  name?: string;
  publisher?: string;
  releaseDate?: Iso8601;
  url?: string;
  summary?: string;
};

export type Skill = {
  name?: string;
  level?: string;
  keywords?: string[];
};

export type Language = {
  language?: string;
  fluency?: string;
};

export type Interest = {
  name?: string;
  keywords?: string[];
};

export type Reference = {
  name?: string;
  reference?: string;
};

export type Project = {
  name?: string;
  description?: string;
  highlights?: string[];
  keywords?: string[];
  startDate?: Iso8601;
  endDate?: Iso8601;
  url?: string;
  roles?: string[];
  entity?: string;
  type?: string;
};

export type Meta = {
  canonical?: string;
  version?: string;
  lastModified?: string; // ISO-8601
};
