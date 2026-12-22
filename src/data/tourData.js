/**
 * 華梵禮儀會館 10F 完整 360° 空間導覽圖譜
 *
 * 座標系約定 (World Coordinate System):
 * - 0°   (North / SVG 上方): 面向景觀窗側（茶水吧檯、1006、1005、1004、1003、1002）
 * - 90°  (East  / SVG 右側): 面向電梯梯廳、大理石沙發區（p01）
 * - 180° (South / SVG 下方): 面向 1009 / 1010 靈龕區
 * - 270° (West  / SVG 左側): 面向 1007 大禮廳（富貴廳）
 *
 * 每張全景圖皆有校準過的 northOffset：
 *   worldHeading = normalizeDeg(imageYaw + northOffset)
 * 走入相鄰點位時會自動保持使用者的世界朝向，達成如同 Google Maps 街景的自然步行體驗。
 */

export const ZONES = [
  { id: 'all', label: '全部空間' },
  { id: 'public', label: '公共接待區' },
  { id: 'hall', label: '獨立禮廳' },
  { id: 'niche', label: '共享靈龕區' },
];

export const TOUR_NODES = [
  {
    id: 'lobby',
    pano: 'p01',
    name: '10F 梯廳・沙發接待區',
    shortName: '梯廳沙發區',
    zone: 'public',
    description: '出梯即可見溫潤大理石主牆與獨立沙發休憩座，沉靜雅緻的飯店式迎賓氛圍。',
    northOffset: 5,
    initialYaw: -82,
    initialPitch: -2,
    mapPos: { x: 327, y: 144 },
    links: [
      { to: 'hall-east', yaw: -92, pitch: -14, label: '公共接待大廳' },
      { to: 'niche-1005', yaw: -62, pitch: -14, label: '1005 觀景靈龕區' },
      { to: 'niche-1010', yaw: -130, pitch: -14, label: '進入 1010 靈龕區' },
    ],
  },
  {
    id: 'hall-east',
    pano: 'p16',
    name: '公共接待大廳・東側',
    shortName: '接待大廳（東）',
    zone: 'public',
    description: '串聯梯廳、茶水吧檯與 1005／1010 區域的寬敞廊廳，動線開闊明亮。',
    northOffset: 0,
    initialYaw: -55,
    initialPitch: -3,
    mapPos: { x: 266, y: 144 },
    links: [
      { to: 'lobby', yaw: 96, pitch: -14, label: '梯廳沙發區' },
      { to: 'pantry', yaw: 34, pitch: -15, label: '茶水吧檯・1002/1003' },
      { to: 'niche-1005', yaw: 4, pitch: -15, label: '1005 觀景靈龕區' },
      { to: 'hall-center', yaw: -74, pitch: -14, label: '中央茶點接待區' },
      { to: 'niche-1010', yaw: -145, pitch: -15, label: '1010 靈龕區' },
    ],
  },
  {
    id: 'hall-center',
    pano: 'p02',
    name: '公共接待大廳・中央茶點區',
    shortName: '中央接待大廳',
    zone: 'public',
    description: '十樓核心交流空間，提供咖啡茶水與多組圓桌座席，方便家屬接待前來致意的親友。',
    northOffset: 0,
    initialYaw: 0,
    initialPitch: -3,
    mapPos: { x: 204, y: 144 },
    links: [
      { to: 'hall-east', yaw: 86, pitch: -14, label: '接待大廳（東側）' },
      { to: 'pantry', yaw: 58, pitch: -14, label: '前往茶水吧檯區' },
      { to: 'niche-1005', yaw: 32, pitch: -15, label: '1005 觀景靈龕區' },
      { to: 'niche-1006', yaw: -38, pitch: -15, label: '1006 觀景靈龕區' },
      { to: 'hall-west', yaw: -86, pitch: -14, label: '接待大廳（西側）' },
      { to: 'niche-1009', yaw: -135, pitch: -15, label: '進入 1009 靈龕區' },
      { to: 'niche-1010', yaw: -175, pitch: -15, label: '進入 1010 靈龕區' },
    ],
  },
  {
    id: 'hall-west',
    pano: 'p15',
    name: '公共接待大廳・西側',
    shortName: '接待大廳（西）',
    zone: 'public',
    description: '緊鄰 1006 區與 1007 大禮廳入口，設有休憩圓桌與迎賓視聽看板。',
    northOffset: 5,
    initialYaw: -85,
    initialPitch: -2,
    mapPos: { x: 142, y: 144 },
    links: [
      { to: 'hall-center', yaw: 76, pitch: -14, label: '中央接待大廳' },
      { to: 'niche-1006', yaw: -4, pitch: -15, label: '1006 觀景靈龕區' },
      { to: 'hall-1007-entry', yaw: -96, pitch: -14, label: '1007 大禮廳入口' },
      { to: 'niche-1009', yaw: 126, pitch: -15, label: '1009 靈龕區' },
    ],
  },
  {
    id: 'hall-1007-entry',
    pano: 'p13',
    name: '1007 大禮廳・迎賓玄關',
    shortName: '1007 迎賓玄關',
    zone: 'hall',
    description: '大禮廳專屬接待簽到台與寬闊拱形木框門扉，動線分明且莊重。',
    northOffset: 175,
    initialYaw: 78,
    initialPitch: -2,
    mapPos: { x: 96, y: 144 },
    links: [
      { to: 'room-1007', yaw: 78, pitch: -15, label: '進入 1007 大禮廳' },
      { to: 'hall-west', yaw: -82, pitch: -14, label: '返回公共接待大廳' },
    ],
  },
  {
    id: 'room-1007',
    pano: 'p11',
    name: '1007 獨立大禮廳',
    shortName: '1007 大禮廳',
    zone: 'hall',
    description: '寬敞獨立治喪與告別儀式空間，雙弧形間接光天花搭配大片景觀窗，可依需求切換採光與遮光儀式氛圍。',
    northOffset: 205,
    initialYaw: 0,
    initialPitch: -2,
    mapPos: { x: 46, y: 118 },
    variants: [
      { id: 'daylight', pano: 'p11', label: '自然採光' },
      { id: 'ceremony', pano: 'p12', label: '遮光儀式' },
    ],
    links: [
      { to: 'hall-1007-entry', yaw: -116, pitch: -14, label: '走出 1007 玄關' },
    ],
  },
  {
    id: 'pantry',
    pano: 'p21',
    name: '茶水吧檯・1002／1003／1004 廊廳',
    shortName: '茶水吧檯區',
    zone: 'public',
    description: '備有全自動咖啡機、淨飲水與茶具收納的明亮吧檯，連接 1002 獨立禮廳與 1003／1004 靈龕區。',
    northOffset: -15,
    initialYaw: 12,
    initialPitch: -2,
    mapPos: { x: 326, y: 94 },
    links: [
      { to: 'hall-east', yaw: -72, pitch: -14, label: '返回公共接待大廳' },
      { to: 'niche-1004', yaw: -26, pitch: -15, label: '進入 1004 靈龕區' },
      { to: 'niche-1003', yaw: 4, pitch: -15, label: '進入 1003 靈龕區' },
      { to: 'room-1002', yaw: 122, pitch: -15, label: '進入 1002 獨立禮廳' },
    ],
  },
  {
    id: 'room-1002',
    pano: 'p03',
    name: '1002 獨立禮廳',
    shortName: '1002 獨立禮廳',
    zone: 'hall',
    description: '靜謐雅緻的獨立治喪禮廳，兼具綠意端景與高樓市景採光，並可自由切換遮光簾與門扉狀態。',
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
      { to: 'pantry', yaw: -38, pitch: -14, label: '返回茶水吧檯' },
    ],
  },
  {
    id: 'niche-1003',
    pano: 'p20',
    name: '1003 共享靈龕區',
    shortName: '1003 靈龕區',
    zone: 'niche',
    description: '溫潤木質格柵屏風區隔的獨立靈龕隔間，配備柔和內嵌光與高樓窗景。',
    northOffset: 70,
    initialYaw: -70,
    initialPitch: -2,
    mapPos: { x: 332, y: 42 },
    links: [
      { to: 'pantry', yaw: 105, pitch: -15, label: '返回茶水吧檯' },
    ],
  },
  {
    id: 'niche-1004',
    pano: 'p19',
    name: '1004 共享靈龕區',
    shortName: '1004 靈龕區',
    zone: 'niche',
    description: '獨立隔間設計的弧形現代牌位與追思螢幕空間，結合自然採光窗台，氛圍溫暖莊重。',
    northOffset: -85,
    initialYaw: 78,
    initialPitch: -2,
    mapPos: { x: 288, y: 42 },
    links: [
      { to: 'pantry', yaw: -95, pitch: -15, label: '返回茶水吧檯' },
    ],
  },
  {
    id: 'niche-1005',
    pano: 'p18',
    name: '1005 共享靈龕・觀景休憩區',
    shortName: '1005 觀景靈龕',
    zone: 'niche',
    description: '擁有大片弧形高樓市景窗的明亮靈龕區，讓家屬能在寬敞開闊的視野中安心陪伴。',
    northOffset: -85,
    initialYaw: 75,
    initialPitch: -2,
    mapPos: { x: 236, y: 42 },
    links: [
      { to: 'hall-east', yaw: -96, pitch: -15, label: '返回接待大廳（東）' },
      { to: 'pantry', yaw: -118, pitch: -15, label: '前往茶水間' },
    ],
  },
  {
    id: 'niche-1006',
    pano: 'p09',
    name: '1006 共享靈龕・觀景休憩區',
    shortName: '1006 觀景靈龕',
    zone: 'niche',
    description: '明亮高樓窗景與現代溫潤木紋靈龕相映，空間沉靜開朗。',
    northOffset: -95,
    initialYaw: 95,
    initialPitch: -2,
    mapPos: { x: 172, y: 42 },
    links: [
      { to: 'hall-center', yaw: -74, pitch: -15, label: '返回中央接待大廳' },
      { to: 'hall-west', yaw: -112, pitch: -15, label: '返回接待大廳（西）' },
    ],
  },
  {
    id: 'niche-1009',
    pano: 'p07',
    name: '1009 共享靈龕區',
    shortName: '1009 靈龕區',
    zone: 'niche',
    description: '雙側對稱的木質石紋靈龕設計，搭配內嵌暖光與獨立動線，安靜不受干擾。',
    northOffset: -110,
    initialYaw: 0,
    initialPitch: -2,
    mapPos: { x: 184, y: 212 },
    links: [
      { to: 'hall-west', yaw: 76, pitch: -15, label: '前往接待大廳（西）' },
      { to: 'hall-center', yaw: 140, pitch: -15, label: '返回中央接待大廳' },
    ],
  },
  {
    id: 'niche-1010',
    pano: 'p06',
    name: '1010 共享靈龕區',
    shortName: '1010 靈龕區',
    zone: 'niche',
    description: '獨立弧形隔牆包覆的溫馨靈龕空間，配備數位追思螢幕與大理石供桌。',
    northOffset: -110,
    initialYaw: 18,
    initialPitch: -2,
    mapPos: { x: 266, y: 212 },
    links: [
      { to: 'hall-center', yaw: 76, pitch: -15, label: '返回中央接待大廳' },
      { to: 'hall-east', yaw: 146, pitch: -15, label: '前往接待大廳（東）' },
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
