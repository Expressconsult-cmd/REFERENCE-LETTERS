import { StudentFormData } from '../types/letter';

export function formatOrdinalDay(day: number): string {
  const n = Math.max(1, Math.min(31, Math.floor(day) || 1));
  const suffixes = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${suffixes[(v - 20) % 10] || suffixes[v] || suffixes[0]}`;
}

export function formatLetterDate(day: number, month: string, year: number): string {
  return `${formatOrdinalDay(day)} ${month}, ${year}`;
}

export function buildTokenMap(form: StudentFormData, defaultCourse?: string): Record<string, string> {
  const isFemale = form.gender === 'f';
  const name = form.fullName.trim() || '[STUDENT NAME]';
  const course = form.course.trim() || defaultCourse || 'National Diploma';
  const session = form.session.trim() || '2024/2025';
  const dateStr = formatLetterDate(form.day, form.month, form.year);

  return {
    '{NAME}': name,
    '{MR_MISS}': isFemale ? 'MISS' : 'MR',
    '{Mr_Miss}': isFemale ? 'Miss' : 'Mr',
    '{she_he}': isFemale ? 'she' : 'he',
    '{She_He}': isFemale ? 'She' : 'He',
    '{he_she}': isFemale ? 'she' : 'he',
    '{He_She}': isFemale ? 'She' : 'He',
    '{his_her}': isFemale ? 'her' : 'his',
    '{His_Her}': isFemale ? 'Her' : 'His',
    '{her_his}': isFemale ? 'her' : 'his',
    '{him_her}': isFemale ? 'her' : 'him',
    '{Him_Her}': isFemale ? 'Her' : 'Him',
    '{son_daughter}': isFemale ? 'daughter' : 'son',
    '{Son_Daughter}': isFemale ? 'Daughter' : 'Son',
    '{COURSE}': course,
    '{SESSION}': session,
    '{DATE}': dateStr,
  };
}

export function interpolateTokens(text: string, tokens: Record<string, string>): string {
  let out = text;
  for (const [token, value] of Object.entries(tokens)) {
    out = out.split(token).join(value);
  }
  return out;
}
