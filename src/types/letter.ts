export type CategoryId = 'mosque' | 'church' | 'lawyer' | 'localgovt';

export type FrameStyle =
  | 'none'
  | 'red-box'
  | 'crimson-inner-box'
  | 'gray-box-full'
  | 'gray-box-body'
  | 'teal-rounded-box'
  | 'left-blue-stripe'
  | 'left-tricolor-stripe';

export type DateMode = 'right' | 'left' | 'refbar';

export interface RefBarConfig {
  style: 'double-rule' | 'plain' | 'green-split' | 'fiwa-split' | 'address-date' | 'ojugbele-rule';
  ourRefDefault?: string;
  yourRefDefault?: string;
  leftNote?: string;
  rightAddress?: string;
  accentColor?: string;
}

export interface LetterTemplate {
  id: string;
  category: CategoryId;
  slug: string;
  org: string;
  subtitle: string;
  fontFamily: 'serif' | 'sans';
  dateMode: DateMode;
  refBar?: RefBarConfig;
  frameStyle?: FrameStyle;
  watermark?: 'scales';
  hasFooterImg?: boolean;
  closingInSig?: boolean;
  closingLine?: string;
  addressBlock: string;
  salutation: string;
  title: string;
  titleStyle?: 'underline' | 'bold' | 'underline-left';
  bodyTemplate: string[];
  usesCourse?: boolean;
  defaultCourse?: string;
  usesSession?: boolean;
}

export interface StudentFormData {
  fullName: string;
  gender: 'f' | 'm';
  day: number;
  month: string;
  year: number;
  institutionAddress: string;
  course: string;
  session: string;
  customOurRef: string;
}

export interface SignaturePlacement {
  visible: boolean;
  scale: number; // percentage width relative to signature zone (8..48)
  xPercent: number; // horizontal offset in signature block (-5..78)
  yPercent: number; // vertical offset in signature block (-35..75)
  rotation: number; // degrees (-180..180)
}

export interface SignatureConfig {
  dataUrl: string | null;
  enabled: boolean;
  perLetter: Record<string, SignaturePlacement>;
}
