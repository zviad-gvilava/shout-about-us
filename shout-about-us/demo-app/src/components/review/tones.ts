/** Soft status colors shared by badges, notices and icons. Each pairs a tinted background with readable text. */
export const TONES = {
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-destructive-soft text-destructive",
  info: "bg-info-soft text-info",
  neutral: "bg-muted text-muted-foreground",
} as const;

export type Tone = keyof typeof TONES;
