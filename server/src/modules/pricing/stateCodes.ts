const INDIA_STATE_CODES: Record<string, string> = {
  'jammu and kashmir': '01', 'himachal pradesh': '02', punjab: '03', chandigarh: '04', uttarakhand: '05', haryana: '06', delhi: '07', rajasthan: '08',
  'uttar pradesh': '09', bihar: '10', sikkim: '11', 'arunachal pradesh': '12', nagaland: '13', manipur: '14', mizoram: '15', tripura: '16', meghalaya: '17', assam: '18',
  'west bengal': '19', jharkhand: '20', odisha: '21', chhattisgarh: '22', 'madhya pradesh': '23', gujarat: '24', 'dadra and nagar haveli and daman and diu': '26',
  maharashtra: '27', 'andhra pradesh': '37', karnataka: '29', goa: '30', lakshadweep: '31', kerala: '32', 'tamil nadu': '33', puducherry: '34',
  'andaman and nicobar islands': '35', telangana: '36', ladakh: '38',
};

const STATE_ALIASES: Record<string, string> = {
  gj: '24',
  gujrat: '24',
  mh: '27',
  dl: '07',
  'new delhi': '07',
  'nct of delhi': '07',
  ka: '29',
  tn: '33',
  rj: '08',
  up: '09',
  mp: '23',
  wb: '19',
  ap: '37',
  ts: '36',
  pb: '03',
  hr: '06',
  br: '10',
  kl: '32',
};

const VALID_STATE_CODES = new Set(Object.values(INDIA_STATE_CODES));

export const indiaStateCode = (state: string): string | undefined => {
  const cleaned = state
    .trim()
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return undefined;
  if (VALID_STATE_CODES.has(cleaned)) return cleaned;
  return INDIA_STATE_CODES[cleaned] ?? STATE_ALIASES[cleaned];
};
