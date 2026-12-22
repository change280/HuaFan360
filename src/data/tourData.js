/**
 * 華梵禮儀會館 10F 完整 360° 空間導覽圖譜
 *
 * 座標系約定 (World Coordinate System):
 * - 0°   (North / SVG 上方): 面向景觀窗側（1006、1005、1004、1003、1002）
 * - 90°  (East  / SVG 右側): 面向電梯側
 * - 180° (South / SVG 下方): 面向 1009 / 1010
 * - 270° (West  / SVG 左側): 面向 1007
 *
 * 每張全景圖皆有校準過的 northOffset：
 *   worldHeading = normalizeDeg(imageYaw + northOffset)
 */

export const TOUR_NODES = [
  {
    id: 'lobby',
    pano: 'p01',
    name: '',
    northOffset: 5,
    initialYaw: -82,
    initialPitch: -2,
    mapPos: { x: 327, y: 144 },
    links: [
      { to: 'hall-east', yaw: -92, pitch: -14, label: '' },
      { to: 'niche-1005', yaw: -62, pitch: -14, label: '1005' },
      { to: 'niche-1010', yaw: -130, pitch: -14, label: '1010' },
    ],
  },
  {
    id: 'hall-east',
    pano: 'p16',
    name: '',
    northOffset: 0,
    initialYaw: -55,
    initialPitch: -3,
    mapPos: { x: 266, y: 144 },
    links: [
      { to: 'lobby', yaw: 96, pitch: -14, label: '' },
      { to: 'pantry', yaw: 34, pitch: -15, label: '' },
      { to: 'niche-1005', yaw: 4, pitch: -15, label: '1005' },
      { to: 'hall-center', yaw: -74, pitch: -14, label: '' },
      { to: 'niche-1010', yaw: -145, pitch: -15, label: '1010' },
    ],
  },
  {
    id: 'hall-center',
    pano: 'p02',
    name: '',
    northOffset: 0,
    initialYaw: 0,
    initialPitch: -3,
    mapPos: { x: 204, y: 144 },
    links: [
      { to: 'hall-east', yaw: 86, pitch: -14, label: '' },
      { to: 'pantry', yaw: 58, pitch: -14, label: '' },
      { to: 'niche-1005', yaw: 32, pitch: -15, label: '1005' },
      { to: 'niche-1006', yaw: -38, pitch: -15, label: '1006' },
      { to: 'hall-west', yaw: -86, pitch: -14, label: '' },
      { to: 'niche-1009', yaw: -135, pitch: -15, label: '1009' },
      { to: 'niche-1010', yaw: -175, pitch: -15, label: '1010' },
    ],
  },
  {
    id: 'hall-west',
    pano: 'p15',
    name: '',
    northOffset: 5,
    initialYaw: -85,
    initialPitch: -2,
    mapPos: { x: 142, y: 144 },
    links: [
      { to: 'hall-center', yaw: 76, pitch: -14, label: '' },
      { to: 'niche-1006', yaw: -4, pitch: -15, label: '1006' },
      { to: 'hall-1007-entry', yaw: -96, pitch: -14, label: '' },
      { to: 'niche-1010', yaw: 126, pitch: -15, label: '1010' },
    ],
  },
  {
    id: 'hall-1007-entry',
    pano: 'p13',
    name: '',
    northOffset: 175,
    initialYaw: 78,
    initialPitch: -2,
    mapPos: { x: 96, y: 144 },
    links: [
      { to: 'room-1007', yaw: 78, pitch: -15, label: '1007' },
      { to: 'hall-west', yaw: -82, pitch: -14, label: '' },
      { to: 'niche-1009', yaw: -36, pitch: -15, label: '1009' },
    ],
  },
  {
    id: 'room-1007',
    pano: 'p11',
    name: '1007',
    northOffset: 205,
    initialYaw: 0,
    initialPitch: -2,
    mapPos: { x: 46, y: 118 },
    variants: [
      { id: 'daylight', pano: 'p11', label: '自然採光' },
      { id: 'ceremony', pano: 'p12', label: '遮光儀式' },
    ],
    links: [
      { to: 'hall-1007-entry', yaw: -116, pitch: -14, label: '' },
    ],
  },
  {
    id: 'pantry',
    pano: 'p21',
    name: '',
    northOffset: -15,
    initialYaw: 12,
    initialPitch: -2,
    mapPos: { x: 326, y: 94 },
    links: [
      { to: 'hall-east', yaw: -72, pitch: -14, label: '' },
      { to: 'niche-1004', yaw: -26, pitch: -15, label: '1004' },
      { to: 'niche-1003', yaw: 4, pitch: -15, label: '1003' },
      { to: 'room-1002', yaw: 122, pitch: -15, label: '1002' },
    ],
  },
  {
    id: 'room-1002',
    pano: 'p03',
    name: '1002',
    northOffset: -50,
    initialYaw: -88,
    initialPitch: -2,
    mapPos: { x: 382, y: 66 },
    variants: [
      { id: 'daylight', pano: 'p03', label: '採光開啟' },
      { id: 'ceremony', pano: 'p05', label: '遮光儀式' },
      { id: 'private', pano: 'p04', label: '門扉關閉' },
    ],
    links: [
      { to: 'pantry', yaw: -38, pitch: -14, label: '' },
    ],
  },
  {
    id: 'niche-1003',
    pano: 'p20',
    name: '1003',
    northOffset: 70,
    initialYaw: -70,
    initialPitch: -2,
    mapPos: { x: 332, y: 42 },
    links: [
      { to: 'pantry', yaw: 105, pitch: -15, label: '' },
    ],
  },
  {
    id: 'niche-1004',
    pano: 'p19',
    name: '1004',
    northOffset: -85,
    initialYaw: 78,
    initialPitch: -2,
    mapPos: { x: 288, y: 42 },
    links: [
      { to: 'pantry', yaw: -95, pitch: -15, label: '' },
    ],
  },
  {
    id: 'niche-1005',
    pano: 'p18',
    name: '1005',
    northOffset: -85,
    initialYaw: 75,
    initialPitch: -2,
    mapPos: { x: 236, y: 42 },
    links: [
      { to: 'hall-east', yaw: -96, pitch: -15, label: '' },
      { to: 'pantry', yaw: -118, pitch: -15, label: '' },
    ],
  },
  {
    id: 'niche-1006',
    pano: 'p09',
    name: '1006',
    northOffset: -95,
    initialYaw: 95,
    initialPitch: -2,
    mapPos: { x: 172, y: 42 },
    links: [
      { to: 'hall-center', yaw: -74, pitch: -15, label: '' },
      { to: 'hall-west', yaw: -112, pitch: -15, label: '' },
    ],
  },
  {
    id: 'niche-1009',
    pano: 'p07',
    name: '1009',
    northOffset: -110,
    initialYaw: 0,
    initialPitch: -2,
    mapPos: { x: 184, y: 212 },
    links: [
      { to: 'hall-west', yaw: 76, pitch: -15, label: '' },
      { to: 'hall-center', yaw: 140, pitch: -15, label: '' },
    ],
  },
  {
    id: 'niche-1010',
    pano: 'p06',
    name: '1010',
    northOffset: -110,
    initialYaw: 18,
    initialPitch: -2,
    mapPos: { x: 266, y: 212 },
    links: [
      { to: 'hall-center', yaw: 76, pitch: -15, label: '' },
      { to: 'hall-east', yaw: 146, pitch: -15, label: '' },
    ],
  },
];

export const NODE_MAP = Object.fromEntries(TOUR_NODES.map((n) => [n.id, n]));

export function getPanoUrls(panoKey) {
  return {
    low: `./panos/low/${panoKey}.webp`,
    high: `./panos/high/${panoKey}.webp`,
    thumb: `./panos/thumb/${panoKey}.webp`,
  };
}
