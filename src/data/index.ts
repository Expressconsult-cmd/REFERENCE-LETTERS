import { CategoryId, LetterTemplate } from '../types/letter';
import { CHURCH_TEMPLATES } from './churchTemplates';
import { GOV_TEMPLATES } from './govTemplates';
import { LAWYER_TEMPLATES } from './lawyerTemplates';
import { MOSQUE_TEMPLATES } from './mosqueTemplates';

export const CATEGORY_META: Record<
  CategoryId,
  {
    label: string;
    shortLabel: string;
    assetFolder: 'mosque' | 'church' | 'lawyer' | 'gov';
    count: number;
  }
> = {
  mosque: {
    label: 'Mosque',
    shortLabel: 'Mosque',
    assetFolder: 'mosque',
    count: MOSQUE_TEMPLATES.length,
  },
  church: {
    label: 'Church',
    shortLabel: 'Church',
    assetFolder: 'church',
    count: CHURCH_TEMPLATES.length,
  },
  lawyer: {
    label: 'Lawyer',
    shortLabel: 'Lawyer',
    assetFolder: 'lawyer',
    count: LAWYER_TEMPLATES.length,
  },
  localgovt: {
    label: 'Local Govt',
    shortLabel: 'Local Govt',
    assetFolder: 'gov',
    count: GOV_TEMPLATES.length,
  },
};

export const TEMPLATES_BY_CATEGORY: Record<CategoryId, LetterTemplate[]> = {
  mosque: MOSQUE_TEMPLATES,
  church: CHURCH_TEMPLATES,
  lawyer: LAWYER_TEMPLATES,
  localgovt: GOV_TEMPLATES,
};

export const ALL_TEMPLATES: LetterTemplate[] = [
  ...MOSQUE_TEMPLATES,
  ...CHURCH_TEMPLATES,
  ...LAWYER_TEMPLATES,
  ...GOV_TEMPLATES,
];

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
