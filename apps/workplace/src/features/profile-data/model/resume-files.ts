/**
 * What a chooser of files offers where resumes are read. The old format of Word (.doc) is among them, though the api
 * refuses it: it says how to save the file, while a chooser would only show it in grey.
 */
export const RESUME_FILES =
  "application/pdf,.pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx,application/msword,.doc";

/** Whether the api is to say if it can read the file. */
export const isResumeFile = ({ name, type }: Pick<File, "name" | "type">) =>
  RESUME_FILES.split(",").includes(type) || /\.(pdf|docx?)$/i.test(name);
