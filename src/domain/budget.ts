import { convert, roundNice, type CurrencyCode, type Rates, DEFAULT_RATES } from './currency';
import { REGIONS, type RegionId } from './regions';
import { uid } from './id';

export type BudgetSection = 'atl' | 'production' | 'post' | 'other';
export type Unit = 'day' | 'week' | 'flat' | 'item' | 'person-day';

export const SECTIONS: { id: BudgetSection; en: string; fa: string; color: string }[] = [
  { id: 'atl', en: 'Above the line', fa: 'بالای خط', color: '#f5b942' },
  { id: 'production', en: 'Production', fa: 'تولید', color: '#ef6461' },
  { id: 'post', en: 'Post-production', fa: 'پس‌تولید', color: '#5fa8d3' },
  { id: 'other', en: 'Marketing & other', fa: 'پخش و سایر', color: '#9b8afb' },
];

export interface BudgetLine {
  id: string;
  section: BudgetSection;
  category: string;
  description: string;
  qty: number;
  unit: Unit;
  rate: number;
  /** Money actually spent so far (same currency as the budget). */
  actual?: number;
}

export interface Budget {
  currency: CurrencyCode;
  contingencyPct: number;
  insurancePct: number;
  lines: BudgetLine[];
}

export interface BudgetSummary {
  subtotal: number;
  contingency: number;
  insurance: number;
  grandTotal: number;
  actualTotal: number;
  /** Positive = under budget, negative = over budget (compared against subtotal). */
  variance: number;
  bySection: Record<BudgetSection, number>;
  byCategory: { category: string; total: number; actual: number }[];
}

export const lineTotal = (l: Pick<BudgetLine, 'qty' | 'rate'>): number => Math.max(0, l.qty) * Math.max(0, l.rate);

export function summarize(b: Budget): BudgetSummary {
  const bySection: Record<BudgetSection, number> = { atl: 0, production: 0, post: 0, other: 0 };
  const cats = new Map<string, { total: number; actual: number }>();
  let subtotal = 0;
  let actualTotal = 0;
  for (const l of b.lines) {
    const t = lineTotal(l);
    subtotal += t;
    actualTotal += l.actual ?? 0;
    bySection[l.section] += t;
    const c = cats.get(l.category) ?? { total: 0, actual: 0 };
    c.total += t;
    c.actual += l.actual ?? 0;
    cats.set(l.category, c);
  }
  const contingency = (subtotal * b.contingencyPct) / 100;
  const insurance = (subtotal * b.insurancePct) / 100;
  return {
    subtotal,
    contingency,
    insurance,
    grandTotal: subtotal + contingency + insurance,
    actualTotal,
    variance: subtotal - actualTotal,
    bySection,
    byCategory: [...cats].map(([category, v]) => ({ category, ...v })).sort((a, b2) => b2.total - a.total),
  };
}

export function convertBudget(b: Budget, to: CurrencyCode, rates: Rates = DEFAULT_RATES): Budget {
  return {
    ...b,
    currency: to,
    lines: b.lines.map((l) => ({
      ...l,
      rate: roundNice(convert(l.rate, b.currency, to, rates)),
      actual: l.actual === undefined ? undefined : roundNice(convert(l.actual, b.currency, to, rates)),
    })),
  };
}

export type FilmFormat = 'short' | 'feature' | 'documentary' | 'music_video' | 'commercial' | 'series_episode';
export type CrewSize = 'micro' | 'small' | 'medium' | 'large';

/** Persian names for generated budget lines (category / description). */
export const BUDGET_FA: Record<string, string> = {
  'Story & rights': 'داستان و حقوق', 'Screenplay / story rights': 'فیلمنامه / حق داستان', Producers: 'تهیه‌کنندگی', Producer: 'تهیه‌کننده',
  Director: 'کارگردان', Cast: 'بازیگران', 'Lead cast': 'بازیگران اصلی', 'Supporting cast': 'بازیگران مکمل',
  'Production staff': 'عوامل تولید', '1st Assistant Director': 'دستیار اول کارگردان', 'Production assistants': 'دستیاران تولید', 'Script supervisor': 'منشی صحنه',
  Camera: 'دوربین', 'Director of Photography': 'مدیر فیلمبرداری', '1st AC / focus puller': 'دستیار اول فیلمبردار / فوکوس‌کش', 'Camera & lens package': 'پکیج دوربین و لنز',
  'Lighting & grip': 'نور و گریپ', Gaffer: 'سرپرست نور', 'Key grip': 'سرپرست گریپ', 'Lighting & grip package': 'پکیج نور و گریپ',
  Sound: 'صدا', 'Production sound mixer': 'صدابردار', 'Boom operator': 'بوم‌من', 'Sound package': 'پکیج صدا',
  'Art department': 'بخش هنری', 'Production designer': 'طراح صحنه', 'Sets, props & dressing': 'دکور، اشیا و صحنه‌آرایی',
  'Wardrobe & makeup': 'لباس و گریم', 'Costume designer': 'طراح لباس', 'Hair & makeup artist': 'گریمور', 'Costumes & makeup supplies': 'لوازم لباس و گریم',
  Locations: 'لوکیشن‌ها', 'Location fees & permits': 'اجاره لوکیشن و مجوزها', 'Location manager': 'مدیر لوکیشن',
  'Catering & transport': 'پذیرایی و ایاب‌وذهاب', 'Catering (meals per person)': 'پذیرایی (وعده برای هر نفر)', 'Vehicles & fuel': 'خودرو و سوخت',
  'Data & media': 'داده و رسانه', 'DIT / data wrangling & drives': 'مدیر داده و هاردها',
  Editorial: 'تدوین', Editor: 'تدوینگر', 'Assistant editor': 'دستیار تدوین', Color: 'رنگ', 'Colorist (grading)': 'کالریست (اصلاح رنگ)',
  'Sound post': 'صدای پس‌تولید', 'Sound design & mix': 'طراحی صدا و میکس', Music: 'موسیقی', 'Original score / music licensing': 'موسیقی متن / مجوز موسیقی',
  'VFX & titles': 'جلوه ویژه و عنوان‌بندی', 'VFX, cleanup & titles': 'جلوه ویژه، پاکسازی و عنوان‌بندی', Deliverables: 'تحویلی‌ها', 'Subtitles, DCP & masters': 'زیرنویس، DCP و مستر',
  'Festivals & marketing': 'جشنواره و بازاریابی', 'Festival submission fees': 'هزینه ثبت جشنواره', 'Poster, trailer & EPK': 'پوستر، تریلر و EPK',
  'Legal & admin': 'حقوقی و اداری', 'Legal, accounting & clearances': 'حقوقی، حسابداری و مجوزها', Misc: 'متفرقه', 'New item': 'ردیف جدید',
};

export interface EstimateInput {
  format: FilmFormat;
  shootDays: number;
  crewSize: CrewSize;
  regionId: RegionId;
  currency: CurrencyCode;
  castLeads?: number;
  castSupporting?: number;
  rates?: Rates;
  /** Language for generated line names. */
  lang?: 'en' | 'fa';
}

/** Post-production days by format (editing). */
const POST_DAYS: Record<FilmFormat, number> = { short: 10, feature: 70, documentary: 60, music_video: 5, commercial: 5, series_episode: 20 };
/** Script/rights flat fee, USD indie baseline. */
const WRITER_FEE: Record<FilmFormat, number> = { short: 1500, feature: 25000, documentary: 5000, music_video: 500, commercial: 2000, series_episode: 8000 };

interface Tpl { s: BudgetSection; c: string; d: string; unit: Unit; rate: number; qty: (i: Ctx) => number; min: CrewSize }
interface Ctx { days: number; post: number; leads: number; sup: number; heads: number; format: FilmFormat }
const ORDER: CrewSize[] = ['micro', 'small', 'medium', 'large'];

/** US indie-market baseline day rates (USD). Scaled by the region cost index. */
const TEMPLATE: Tpl[] = [
  { s: 'atl', c: 'Story & rights', d: 'Screenplay / story rights', unit: 'flat', rate: 0, qty: () => 1, min: 'micro' },
  { s: 'atl', c: 'Producers', d: 'Producer', unit: 'day', rate: 450, qty: (i) => i.days + 10, min: 'small' },
  { s: 'atl', c: 'Director', d: 'Director', unit: 'day', rate: 700, qty: (i) => i.days + 10, min: 'micro' },
  { s: 'atl', c: 'Cast', d: 'Lead cast', unit: 'person-day', rate: 450, qty: (i) => i.leads * i.days, min: 'micro' },
  { s: 'atl', c: 'Cast', d: 'Supporting cast', unit: 'person-day', rate: 250, qty: (i) => Math.ceil(i.sup * i.days * 0.5), min: 'micro' },
  { s: 'production', c: 'Production staff', d: '1st Assistant Director', unit: 'day', rate: 550, qty: (i) => i.days + 3, min: 'small' },
  { s: 'production', c: 'Production staff', d: 'Production assistants', unit: 'person-day', rate: 180, qty: (i) => i.days * 2, min: 'small' },
  { s: 'production', c: 'Production staff', d: 'Script supervisor', unit: 'day', rate: 400, qty: (i) => i.days, min: 'medium' },
  { s: 'production', c: 'Camera', d: 'Director of Photography', unit: 'day', rate: 750, qty: (i) => i.days + 3, min: 'micro' },
  { s: 'production', c: 'Camera', d: '1st AC / focus puller', unit: 'day', rate: 450, qty: (i) => i.days, min: 'small' },
  { s: 'production', c: 'Camera', d: 'Camera & lens package', unit: 'day', rate: 650, qty: (i) => i.days, min: 'micro' },
  { s: 'production', c: 'Lighting & grip', d: 'Gaffer', unit: 'day', rate: 500, qty: (i) => i.days, min: 'small' },
  { s: 'production', c: 'Lighting & grip', d: 'Key grip', unit: 'day', rate: 450, qty: (i) => i.days, min: 'medium' },
  { s: 'production', c: 'Lighting & grip', d: 'Lighting & grip package', unit: 'day', rate: 500, qty: (i) => i.days, min: 'micro' },
  { s: 'production', c: 'Sound', d: 'Production sound mixer', unit: 'day', rate: 550, qty: (i) => i.days, min: 'micro' },
  { s: 'production', c: 'Sound', d: 'Boom operator', unit: 'day', rate: 350, qty: (i) => i.days, min: 'medium' },
  { s: 'production', c: 'Sound', d: 'Sound package', unit: 'day', rate: 200, qty: (i) => i.days, min: 'micro' },
  { s: 'production', c: 'Art department', d: 'Production designer', unit: 'day', rate: 500, qty: (i) => i.days + 7, min: 'small' },
  { s: 'production', c: 'Art department', d: 'Sets, props & dressing', unit: 'flat', rate: 150, qty: (i) => i.days, min: 'micro' },
  { s: 'production', c: 'Wardrobe & makeup', d: 'Costume designer', unit: 'day', rate: 400, qty: (i) => i.days + 3, min: 'small' },
  { s: 'production', c: 'Wardrobe & makeup', d: 'Hair & makeup artist', unit: 'day', rate: 400, qty: (i) => i.days, min: 'small' },
  { s: 'production', c: 'Wardrobe & makeup', d: 'Costumes & makeup supplies', unit: 'flat', rate: 80, qty: (i) => i.days, min: 'micro' },
  { s: 'production', c: 'Locations', d: 'Location fees & permits', unit: 'day', rate: 400, qty: (i) => i.days, min: 'micro' },
  { s: 'production', c: 'Locations', d: 'Location manager', unit: 'day', rate: 400, qty: (i) => i.days + 5, min: 'medium' },
  { s: 'production', c: 'Catering & transport', d: 'Catering (meals per person)', unit: 'person-day', rate: 25, qty: (i) => i.heads * i.days, min: 'micro' },
  { s: 'production', c: 'Catering & transport', d: 'Vehicles & fuel', unit: 'day', rate: 250, qty: (i) => i.days, min: 'micro' },
  { s: 'production', c: 'Data & media', d: 'DIT / data wrangling & drives', unit: 'day', rate: 300, qty: (i) => i.days, min: 'small' },
  { s: 'post', c: 'Editorial', d: 'Editor', unit: 'day', rate: 450, qty: (i) => i.post, min: 'micro' },
  { s: 'post', c: 'Editorial', d: 'Assistant editor', unit: 'day', rate: 250, qty: (i) => Math.ceil(i.post * 0.6), min: 'large' },
  { s: 'post', c: 'Color', d: 'Colorist (grading)', unit: 'day', rate: 700, qty: (i) => Math.max(1, Math.ceil(i.post / 12)), min: 'micro' },
  { s: 'post', c: 'Sound post', d: 'Sound design & mix', unit: 'day', rate: 600, qty: (i) => Math.max(2, Math.ceil(i.post / 6)), min: 'micro' },
  { s: 'post', c: 'Music', d: 'Original score / music licensing', unit: 'flat', rate: 0, qty: () => 1, min: 'micro' },
  { s: 'post', c: 'VFX & titles', d: 'VFX, cleanup & titles', unit: 'flat', rate: 0, qty: () => 1, min: 'small' },
  { s: 'post', c: 'Deliverables', d: 'Subtitles, DCP & masters', unit: 'flat', rate: 0, qty: () => 1, min: 'micro' },
  { s: 'other', c: 'Festivals & marketing', d: 'Festival submission fees', unit: 'item', rate: 60, qty: (i) => (i.format === 'feature' ? 25 : 15), min: 'micro' },
  { s: 'other', c: 'Festivals & marketing', d: 'Poster, trailer & EPK', unit: 'flat', rate: 0, qty: () => 1, min: 'micro' },
  { s: 'other', c: 'Legal & admin', d: 'Legal, accounting & clearances', unit: 'flat', rate: 0, qty: () => 1, min: 'small' },
];

const FLAT_BY_FORMAT: Record<string, Record<FilmFormat, number>> = {
  'Original score / music licensing': { short: 800, feature: 15000, documentary: 6000, music_video: 0, commercial: 2000, series_episode: 4000 },
  'VFX, cleanup & titles': { short: 600, feature: 12000, documentary: 3000, music_video: 1500, commercial: 3000, series_episode: 4000 },
  'Subtitles, DCP & masters': { short: 400, feature: 3500, documentary: 2000, music_video: 150, commercial: 300, series_episode: 800 },
  'Poster, trailer & EPK': { short: 300, feature: 5000, documentary: 2000, music_video: 200, commercial: 0, series_episode: 1000 },
  'Legal, accounting & clearances': { short: 500, feature: 8000, documentary: 3000, music_video: 300, commercial: 1500, series_episode: 2500 },
};

const HEADS: Record<CrewSize, number> = { micro: 8, small: 15, medium: 28, large: 50 };

/**
 * Builds a starting budget from a handful of answers. Figures are indicative planning numbers
 * (US indie baseline × region cost index) — always replace them with real quotes.
 */
export function estimateBudget(input: EstimateInput): Budget {
  const rates = input.rates ?? DEFAULT_RATES;
  const region = REGIONS[input.regionId];
  const sizeIdx = ORDER.indexOf(input.crewSize);
  const days = Math.max(1, Math.round(input.shootDays));
  const ctx: Ctx = {
    days,
    post: POST_DAYS[input.format],
    leads: input.castLeads ?? (input.format === 'feature' ? 3 : 2),
    sup: input.castSupporting ?? (input.format === 'feature' ? 8 : 3),
    heads: HEADS[input.crewSize],
    format: input.format,
  };
  const scale = region.costIndex * (input.format === 'commercial' ? 1.4 : 1);
  const lines: BudgetLine[] = [];
  for (const t of TEMPLATE) {
    if (ORDER.indexOf(t.min) > sizeIdx) continue;
    if (input.format === 'music_video' && t.d === 'Supporting cast') continue;
    let usd = t.rate;
    if (t.d === 'Screenplay / story rights') usd = WRITER_FEE[input.format];
    else if (FLAT_BY_FORMAT[t.d]) usd = FLAT_BY_FORMAT[t.d][input.format];
    const qty = t.qty(ctx);
    if (qty <= 0 || usd <= 0) continue;
    // Flat lines scale with crew size so a micro short does not carry a large-crew price tag
    const sizeMul = t.unit === 'flat' && t.rate === 0 ? [0.5, 1, 1.6, 2.5][sizeIdx] : 1;
    lines.push({
      id: uid(),
      section: t.s,
      category: input.lang === 'fa' ? BUDGET_FA[t.c] ?? t.c : t.c,
      description: input.lang === 'fa' ? BUDGET_FA[t.d] ?? t.d : t.d,
      qty,
      unit: t.unit,
      rate: roundNice(convert(usd * scale * sizeMul, 'USD', input.currency, rates)),
    });
  }
  return { currency: input.currency, contingencyPct: 10, insurancePct: input.regionId === 'iran' ? 0 : 3, lines };
}

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function budgetToCSV(b: Budget): string {
  const s = summarize(b);
  const rows: (string | number)[][] = [['Section', 'Category', 'Description', 'Qty', 'Unit', `Rate (${b.currency})`, 'Total', 'Actual']];
  for (const l of b.lines) rows.push([l.section, l.category, l.description, l.qty, l.unit, l.rate, lineTotal(l), l.actual ?? 0]);
  rows.push([], ['', '', 'Subtotal', '', '', '', s.subtotal, s.actualTotal]);
  rows.push(['', '', `Contingency ${b.contingencyPct}%`, '', '', '', s.contingency, '']);
  rows.push(['', '', `Insurance ${b.insurancePct}%`, '', '', '', s.insurance, '']);
  rows.push(['', '', 'GRAND TOTAL', '', '', '', s.grandTotal, '']);
  return rows.map((r) => r.map(csvCell).join(',')).join('\n');
}
