import type { CurrencyCode } from './currency';

export type RegionId = 'iran' | 'usa' | 'uk' | 'eu' | 'canada' | 'australia' | 'india' | 'turkey' | 'uae' | 'global';

export interface Region {
  id: RegionId;
  name: string;
  nameFa: string;
  flag: string;
  currency: CurrencyCode;
  /** Typical indie crew & rental cost relative to the US indie market (US = 1). Indicative only. */
  costIndex: number;
  /** Weekly days off, JS weekday numbers (0 = Sunday). */
  daysOff: number[];
  permits: string;
}

export const REGIONS: Record<RegionId, Region> = {
  iran: {
    id: 'iran', name: 'Iran', nameFa: 'ایران', flag: '🇮🇷', currency: 'IRT', costIndex: 0.07, daysOff: [5],
    permits:
      'Feature films need a production permit (parvaneh-ye sakht) and later a screening permit (parvaneh-ye namayesh) from the Ministry of Culture and Islamic Guidance (Ershad) Cinema Organization. Shorts and documentaries often go through the Iranian Young Cinema Society or Documentary & Experimental Film Center. Municipal permits are needed for street shooting in Tehran. Budget time for script approval.',
  },
  usa: { id: 'usa', name: 'United States', nameFa: 'آمریکا', flag: '🇺🇸', currency: 'USD', costIndex: 1, daysOff: [0, 6], permits: 'City film offices issue location permits (e.g. FilmLA in Los Angeles, NYC MOME in New York). Certificate of insurance usually required. SAG-AFTRA agreements if using union actors (Short Project / Micro-budget / Ultra Low Budget).' },
  uk: { id: 'uk', name: 'United Kingdom', nameFa: 'انگلستان', flag: '🇬🇧', currency: 'GBP', costIndex: 0.95, daysOff: [0, 6], permits: 'Local council film offices (e.g. Film London) issue permits. Public liability insurance is required. Equity agreements for union actors; BFI and BFI NETWORK offer development and short-film funding.' },
  eu: { id: 'eu', name: 'European Union', nameFa: 'اتحادیه اروپا', flag: '🇪🇺', currency: 'EUR', costIndex: 0.8, daysOff: [0, 6], permits: 'Permits are municipal; many countries offer tax rebates (e.g. 30%+). Creative Europe MEDIA and national film funds (CNC, FFA, Eurimages for co-productions).' },
  canada: { id: 'canada', name: 'Canada', nameFa: 'کانادا', flag: '🇨🇦', currency: 'CAD', costIndex: 0.9, daysOff: [0, 6], permits: 'Municipal film offices; strong provincial tax credits; Telefilm Canada and Canada Council for the Arts funding.' },
  australia: { id: 'australia', name: 'Australia', nameFa: 'استرالیا', flag: '🇦🇺', currency: 'AUD', costIndex: 0.95, daysOff: [0, 6], permits: 'State screen agencies (Screen NSW, VicScreen) handle permits and funding; Screen Australia for national funding and the Producer Offset.' },
  india: { id: 'india', name: 'India', nameFa: 'هند', flag: '🇮🇳', currency: 'INR', costIndex: 0.15, daysOff: [0], permits: 'State film facilitation offices and the Film Facilitation Office (FFO) for foreign productions; police and municipal permissions for public locations.' },
  turkey: { id: 'turkey', name: 'Türkiye', nameFa: 'ترکیه', flag: '🇹🇷', currency: 'TRY', costIndex: 0.25, daysOff: [0], permits: 'Municipal and provincial permits; Ministry of Culture and Tourism supports production and offers foreign production incentives.' },
  uae: { id: 'uae', name: 'United Arab Emirates', nameFa: 'امارات', flag: '🇦🇪', currency: 'AED', costIndex: 0.85, daysOff: [0, 6], permits: 'Dubai Film and TV Commission and Abu Dhabi Film Commission issue permits; Abu Dhabi offers a production rebate.' },
  global: { id: 'global', name: 'Other / Global average', nameFa: 'سایر کشورها', flag: '🌍', currency: 'USD', costIndex: 0.5, daysOff: [0], permits: 'Check your city film office or film commission; most public locations need permission and many require liability insurance.' },
};

export const REGION_LIST = Object.values(REGIONS);
