export interface CityCoords {
  name: string;
  lat: number;
  lng: number;
  tzOffset: number; // hours from UTC
}

export const PAKISTAN_CITIES: CityCoords[] = [
  { name: 'Islamabad', lat: 33.6844, lng: 73.0479, tzOffset: 5 },
  { name: 'Lahore', lat: 31.5204, lng: 74.3587, tzOffset: 5 },
  { name: 'Karachi', lat: 24.8607, lng: 67.0011, tzOffset: 5 },
  { name: 'Peshawar', lat: 34.0151, lng: 71.5249, tzOffset: 5 },
  { name: 'Quetta', lat: 30.1798, lng: 66.975, tzOffset: 5 },
  { name: 'Multan', lat: 30.1575, lng: 71.5249, tzOffset: 5 },
];

export interface CalculationMethod {
  id: string;
  name: string;
  fajrAngle: number;
  ishaAngle: number;
}

export const PRAYER_METHODS: CalculationMethod[] = [
  { id: 'Karachi', name: 'Univ. of Islamic Sciences, Karachi (Hanafi/Pak)', fajrAngle: 18, ishaAngle: 18 },
  { id: 'MWL', name: 'Muslim World League', fajrAngle: 18, ishaAngle: 17 },
  { id: 'ISNA', name: 'Islamic Society of North America', fajrAngle: 15, ishaAngle: 15 },
  { id: 'UmmAlQura', name: 'Umm al-Qura University, Makkah', fajrAngle: 18.5, ishaAngle: 17 },
];

const deg2rad = (d: number) => (d * Math.PI) / 180;
const rad2deg = (r: number) => (r * 180) / Math.PI;

function formatHours(hours: number): string {
  const normalized = ((hours % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.round((normalized - h) * 60);
  const hh = m === 60 ? (h + 1) % 24 : h;
  const mm = m === 60 ? 0 : m;
  const period = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${period}`;
}

export interface DailyPrayerSchedule {
  city: string;
  method: string;
  hijriDate: string;
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  sehriEnds: string;
  iftarTime: string;
}

export function calculatePrayerTimes(date: Date, cityName: string, methodId: string): DailyPrayerSchedule {
  const city = PAKISTAN_CITIES.find((c) => c.name === cityName) ?? PAKISTAN_CITIES[0];
  const method = PRAYER_METHODS.find((m) => m.id === methodId) ?? PRAYER_METHODS[0];

  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86_400_000);
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);

  // Equation of time (minutes) and solar declination (radians)
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const solarNoon = 12 + city.tzOffset - city.lng / 15 - eqTime / 60;
  const latRad = deg2rad(city.lat);

  const hourAngle = (angleDeg: number) => {
    const cosH =
      (Math.sin(deg2rad(-angleDeg)) - Math.sin(latRad) * Math.sin(decl)) /
      (Math.cos(latRad) * Math.cos(decl));
    const clamped = Math.min(1, Math.max(-1, cosH));
    return rad2deg(Math.acos(clamped)) / 15;
  };

  // Asr shadow factor (1 = Shafi/Maliki/Hanbali, 2 = Hanafi; default 1.5 or 2 for Karachi)
  const shadowFactor = method.id === 'Karachi' ? 2 : 1;
  const asrAlt = Math.atan(1 / (shadowFactor + Math.tan(Math.abs(latRad - decl))));
  const cosAsr =
    (Math.sin(asrAlt) - Math.sin(latRad) * Math.sin(decl)) /
    (Math.cos(latRad) * Math.cos(decl));
  const asrH = rad2deg(Math.acos(Math.min(1, Math.max(-1, cosAsr)))) / 15;

  const fajrH = solarNoon - hourAngle(method.fajrAngle);
  const sunriseH = solarNoon - hourAngle(0.833);
  const dhuhrH = solarNoon + 2 / 60;
  const asrTimeH = solarNoon + asrH;
  const maghribH = solarNoon + hourAngle(0.833);
  const ishaH = solarNoon + hourAngle(method.ishaAngle);

  let hijriDate = '';
  try {
    hijriDate = new Intl.DateTimeFormat('en-TN-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    hijriDate = 'Islamic Calendar';
  }

  return {
    city: city.name,
    method: method.name,
    hijriDate,
    fajr: formatHours(fajrH),
    sunrise: formatHours(sunriseH),
    dhuhr: formatHours(dhuhrH),
    asr: formatHours(asrTimeH),
    maghrib: formatHours(maghribH),
    isha: formatHours(ishaH),
    sehriEnds: formatHours(fajrH - 5 / 60),
    iftarTime: formatHours(maghribH),
  };
}
