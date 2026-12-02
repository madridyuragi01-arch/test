export interface UzbekistanRegion {
  id: string;
  name: string;
  capital: string;
  mapX: number;
  mapY: number;
  lat: number;
  lng: number;
  path: string;
  labelOffsetX?: number;
  labelOffsetY?: number;
}

/**
 * Geographically proportioned vector map regions of Uzbekistan on a 900x560 canvas.
 * Covers all 14 administrative regions cleanly with clickable territories and coordinates.
 */
export const UZBEKISTAN_REGIONS: UzbekistanRegion[] = [
  {
    id: 'karakalpakstan',
    name: "Qoraqalpog'iston Respublikasi",
    capital: 'Nukus',
    mapX: 195,
    mapY: 165,
    lat: 42.4619,
    lng: 59.6166,
    path: 'M 42,88 L 152,66 L 238,76 L 308,128 L 326,184 L 274,238 L 226,246 L 166,228 L 118,248 L 68,218 L 44,162 Z',
  },
  {
    id: 'khorezm',
    name: 'Xorazm',
    capital: 'Urganch',
    mapX: 256,
    mapY: 274,
    lat: 41.55,
    lng: 60.6333,
    path: 'M 226,246 L 274,238 L 314,264 L 296,310 L 232,304 L 212,272 Z',
  },
  {
    id: 'navoiy',
    name: 'Navoiy',
    capital: 'Navoiy',
    mapX: 432,
    mapY: 238,
    lat: 40.0844,
    lng: 65.3792,
    path: 'M 308,128 L 418,122 L 516,162 L 538,244 L 510,334 L 442,350 L 382,306 L 326,246 L 326,184 Z',
  },
  {
    id: 'bukhara',
    name: 'Buxoro',
    capital: 'Buxoro',
    mapX: 374,
    mapY: 344,
    lat: 39.7747,
    lng: 64.4286,
    path: 'M 296,310 L 326,246 L 382,306 L 442,350 L 424,412 L 348,410 L 304,368 Z',
  },
  {
    id: 'samarkand',
    name: 'Samarqand',
    capital: 'Samarqand',
    mapX: 526,
    mapY: 356,
    lat: 39.6542,
    lng: 66.9597,
    path: 'M 442,350 L 510,334 L 568,324 L 584,376 L 542,404 L 468,396 Z',
  },
  {
    id: 'kashkadarya',
    name: 'Qashqadaryo',
    capital: 'Qarshi',
    mapX: 492,
    mapY: 432,
    lat: 38.8606,
    lng: 65.7891,
    path: 'M 424,412 L 468,396 L 542,404 L 564,458 L 488,484 L 422,462 Z',
  },
  {
    id: 'surkhandarya',
    name: 'Surxondaryo',
    capital: 'Termiz',
    mapX: 572,
    mapY: 484,
    lat: 37.2242,
    lng: 67.2783,
    path: 'M 542,404 L 584,376 L 614,424 L 606,522 L 542,532 L 522,488 L 564,458 Z',
  },
  {
    id: 'jizzakh',
    name: 'Jizzax',
    capital: 'Jizzax',
    mapX: 584,
    mapY: 306,
    lat: 40.1158,
    lng: 67.8422,
    path: 'M 516,162 L 552,238 L 624,258 L 626,336 L 568,324 L 510,334 L 538,244 Z',
  },
  {
    id: 'syrdarya',
    name: 'Sirdaryo',
    capital: 'Guliston',
    mapX: 642,
    mapY: 294,
    lat: 40.4897,
    lng: 68.7842,
    path: 'M 624,258 L 664,264 L 668,328 L 626,336 Z',
  },
  {
    id: 'tashkent_region',
    name: 'Toshkent viloyati',
    capital: 'Nurafshon',
    mapX: 716,
    mapY: 256,
    lat: 41.11,
    lng: 69.35,
    path: 'M 638,194 L 724,182 L 758,236 L 732,296 L 664,264 L 624,258 Z',
    labelOffsetY: 4,
  },
  {
    id: 'tashkent_city',
    name: 'Toshkent shahri',
    capital: 'Toshkent',
    mapX: 678,
    mapY: 222,
    lat: 41.2995,
    lng: 69.2401,
    path: 'M 664,210 L 692,210 L 692,236 L 664,236 Z',
    labelOffsetY: -44,
  },
  {
    id: 'namangan',
    name: 'Namangan',
    capital: 'Namangan',
    mapX: 774,
    mapY: 254,
    lat: 40.9983,
    lng: 71.6726,
    path: 'M 732,296 L 758,236 L 814,224 L 826,268 L 766,288 Z',
  },
  {
    id: 'fergana',
    name: "Farg'ona",
    capital: "Farg'ona",
    mapX: 778,
    mapY: 314,
    lat: 40.3842,
    lng: 71.7843,
    path: 'M 732,296 L 766,288 L 820,296 L 812,340 L 736,336 Z',
  },
  {
    id: 'andijan',
    name: 'Andijon',
    capital: 'Andijon',
    mapX: 842,
    mapY: 286,
    lat: 40.7821,
    lng: 72.3442,
    path: 'M 814,268 L 866,258 L 876,304 L 820,308 L 816,286 Z',
  },
];

export function getRegionById(regionId: string): UzbekistanRegion {
  return (
    UZBEKISTAN_REGIONS.find((r) => r.id === regionId) ??
    UZBEKISTAN_REGIONS.find((r) => r.id === 'tashkent_city')!
  );
}
