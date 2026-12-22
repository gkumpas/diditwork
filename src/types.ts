export type ISODate = string; // "2025-03-08"
export interface DayRow { date: ISODate; sales: number }
export interface DailyData {
  days: DayRow[]; // open days, sales > 0, ascending
  closed: ISODate[]; // in-range days with no rows or total == 0
  nonPositive: ISODate[]; // days whose net total < 0
  gaps: { start: ISODate; end: ISODate }[]; // runs of 14+ consecutive closed days
  first: ISODate;
  last: ISODate;
}
export interface DatedEvent { label: string; start: ISODate; end: ISODate }
export interface ChangeSpec {
  label: string;
  start: ISODate;
  end: ISODate | null; // null = still going
  weekdays: boolean[]; // length 7, index 0 = Sunday
  changesOpenDays: boolean;
  otherEvents: DatedEvent[];
}
export type Label = 'fairlySure' | 'moderately' | 'cantTell';
export type HolidayKey =
  | 'newYear' | 'mlk' | 'presidents' | 'memorial' | 'juneteenth' | 'july4'
  | 'labor' | 'columbus' | 'veterans' | 'thanksgiving' | 'christmas'
  | 'blackFriday' | 'christmasEve' | 'valentines' | 'mothersDay';
