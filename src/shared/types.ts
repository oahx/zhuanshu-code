export type TemplateId =
  | "christmaseve"
  | "snowglobe"
  | "icetree"
  | "countdown"
  | "cakeletter"
  | "heart3d"
  | "heartpopups"
  | "fireworks"
  | "popups"
  | "runaway"
  | "envelope"
  | "cake3d"
  | "milktea"
  | "textrain"
  | "typewriter"
  | "mysterybox"
  | "carousel";

export type TemplateCategory = "all" | "festival" | "love" | "birthday" | "prank";

export type BgmPreset = "christmas" | "starlight" | "musicbox" | "birthday" | "none";

export type FieldType =
  | "text"
  | "textarea"
  | "date"
  | "image"
  | "images"
  | "select";

export interface TemplateFieldSchema {
  key: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  helper?: string;
  maxLength?: number;
  rows?: number;
  options?: { value: string; label: string }[];
  required?: boolean;
}

export interface WorkConfig {
  recipient: string;
  sender: string;
  headline: string;
  subtitle?: string;
  startDate?: string;
  targetDate?: string;
  dateLabel?: string;
  keywords?: string;
  lines?: string;
  popupMessages?: string;
  acceptText?: string;
  rejectText?: string;
  rejectPleas?: string;
  successTitle?: string;
  successBody?: string;
  letterTitle?: string;
  letterBody?: string;
  scratchSecret?: string;
  scratchHint?: string;
  ageText?: string;
  wishText?: string;
  drinkName?: string;
  drinkVoucher?: string;
  lanternWishes?: string;
  rainWords?: string;
  boxPrize?: string;
  boxHint?: string;
  photoCaptions?: string;
  coverPrompt?: string;
  photoUrl?: string;
  galleryUrls?: string[];
  bgmPreset: BgmPreset;
  customAudioUrl?: string;
  themeVariant?: string;
  [key: string]: string | string[] | undefined;
}

export interface TemplateDefinition {
  id: TemplateId;
  name: string;
  shortName: string;
  category: Exclude<TemplateCategory, "all">;
  categoryLabel: string;
  tagline: string;
  description: string;
  isPremium: boolean;
  badge: string;
  previewGradient: string;
  fields: TemplateFieldSchema[];
  defaultConfig: WorkConfig;
}

export interface WorkRecord {
  id: string;
  templateId: TemplateId;
  title: string;
  config: WorkConfig;
  isPremium: boolean;
  hideWatermark: boolean;
  views: number;
  createdAt: number;
  expiresAt: number | null;
}

export interface LockedWorkResponse {
  locked: true;
  id: string;
  templateId: TemplateId;
  title: string;
  views: number;
}

export interface UnlockedWorkResponse {
  locked: false;
  work: WorkRecord;
}

export interface DanmakuItem {
  id: number;
  workId: string;
  nickname: string;
  content: string;
  color: string;
  createdAt: number;
}

export interface CreateWorkPayload {
  templateId: TemplateId;
  title: string;
  config: WorkConfig;
  password?: string;
  hideWatermark?: boolean;
  redeemCode?: string;
}

export interface RedeemVerifyResponse {
  valid: boolean;
  plan?: string;
  remaining?: number;
  message: string;
}
