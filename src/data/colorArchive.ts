export type EvidenceTier = 'A' | 'C' | 'D';
export type LexicalAnchor = '物' | '时' | '境' | '材' | '工' | '礼' | '数';

export interface ColorRecord {
  name: string;
  hex: string;
  evidence: EvidenceTier;
  source: string;
  note: string;
  anchors: LexicalAnchor[];
  context?: string;
  direction?: '东' | '南' | '中' | '西' | '北';
  season?: string;
  classic?: string;
  elementLabel?: string;
}

export interface HomonymGroup {
  name: string;
  insight: string;
  items: [
    { name: string; hex: string; source: string; note: string },
    { name: string; hex: string; source: string; note: string },
  ];
}

export interface ChapterNavItem {
  id: string;
  num: string;
  label: string;
  extra?: boolean;
}

export const CHAPTER_NAV: ChapterNavItem[] = [
  { id: 'hero', num: '§', label: '引论与取色台' },
  { id: 's00', num: '00', label: '两份色卡的对峙' },
  { id: 's01', num: '01', label: '问题的重设' },
  { id: 's02', num: '02', label: '五色与五方' },
  { id: 's03', num: '03', label: '取象比类' },
  { id: 's04', num: '04', label: '色值考据台' },
  { id: 's05', num: '05', label: '整合篇 · AOSP 取色', extra: true },
  { id: 's06', num: '06', label: '结构对照与阶梯' },
  { id: 's07', num: '07', label: '关系还是属性' },
  { id: 's08', num: '08', label: '多元参照系' },
  { id: 's09', num: '09', label: '当代再编码' },
  { id: 's10', num: '10', label: '双层记录' },
  { id: 'sref', num: '附', label: '出处与移植口径' },
];

export const EVIDENCE_LEGEND: Record<EvidenceTier, string> = {
  A: 'A 层 · 规范或算法真值（W3C / AOSP MCU）',
  C: 'C 层 · 公开复原整理值（当代再编码，非古代实证）',
  D: 'D 层 · 结构示意值（仅作方位/关系演示）',
};

export const ANCHOR_META: Record<LexicalAnchor, { title: string; desc: string }> = {
  物: { title: '名从物出', desc: '借自然物与器物之象定名：月光、莲藕、白玉、凝脂。' },
  时: { title: '名随时转', desc: '以节气物候锚定微殊：立秋窃蓝、白露凝脂、霜降银朱。' },
  境: { title: '名随境生', desc: '捕捉光线与瞬间情境：雨霁天青、暮山烟紫、夕露浅碧。' },
  材: { title: '名依染材', desc: '直接指认矿物或植物染源：靛青、银朱、红花胭脂。' },
  工: { title: '名随工变', desc: '同料不同媒染、浸染次数与窑火，得色即异名。' },
  礼: { title: '名属礼制', desc: '先有五方、五行与正间服制秩序，而后颜色各归其位。' },
  数: { title: '名即坐标', desc: '脱离物象与语境，名字直接充当 RGB / HEX / HCT 的别名。' },
};

export const FIVE_ELEMENTS: ColorRecord[] = [
  {
    name: '青',
    elementLabel: '木 · 东方',
    hex: '#4A7C83',
    evidence: 'D',
    source: '五色结构示意色带',
    note: '古汉语「青」兼跨蓝、绿、玄黑三域，并非单一波长区间。',
    direction: '东',
    season: '春',
    classic: '《周礼·考工记》：「东方谓之青。」',
    anchors: ['礼'],
  },
  {
    name: '赤',
    elementLabel: '火 · 南方',
    hex: '#A83B32',
    evidence: 'D',
    source: '五色结构示意色带',
    note: '正色之赤与间色之红在先秦礼制中有严格尊卑之分。',
    direction: '南',
    season: '夏',
    classic: '《周礼·考工记》：「南方谓之赤。」',
    anchors: ['礼'],
  },
  {
    name: '黄',
    elementLabel: '土 · 中央',
    hex: '#C9A227',
    evidence: 'D',
    source: '五色结构示意色带',
    note: '居中位而统四方，与土地、中央王权德运相配。',
    direction: '中',
    season: '长夏',
    classic: '《周礼·考工记》：「天谓之玄，地谓之黄。」',
    anchors: ['礼'],
  },
  {
    name: '白',
    elementLabel: '金 · 西方',
    hex: '#EEEAE0',
    evidence: 'D',
    source: '五色结构示意色带',
    note: '配秋令与肃杀之气，亦作素帛本色基准。',
    direction: '西',
    season: '秋',
    classic: '《周礼·考工记》：「西方谓之白。」',
    anchors: ['礼'],
  },
  {
    name: '黑',
    elementLabel: '水 · 北方',
    hex: '#25262A',
    evidence: 'D',
    source: '五色结构示意色带',
    note: '典籍中「玄」与「黑」常并举而微别（黑而有赤者为玄）。',
    direction: '北',
    season: '冬',
    classic: '《周礼·考工记》：「北方谓之黑。」',
    anchors: ['礼'],
  },
];

export const TRADITIONAL_COLORS: ColorRecord[] = [
  {
    name: '天水碧',
    hex: '#5AA4AE',
    evidence: 'C',
    source: '静安文旅《色彩密码·处暑》 / Chinese Color Atlas №101',
    note: '浅青微绿，通透清冽；当代整理多取 RGB(90, 164, 174)。',
    anchors: ['境', '工'],
    context: '五代《五国故事》载南唐后宫染帛「夕露于中庭，为露所染，其色特好」，名出工艺与露境。',
  },
  {
    name: '月白',
    hex: '#D6ECF0',
    evidence: 'C',
    source: 'Chinese Color Atlas · 乾隆色谱参照',
    note: '极浅的冷调蓝白；《天工开物·彰施》记为「靛水微染」。',
    anchors: ['物', '工'],
    context: '并非纯白，而是白帛经微靛轻染后近似清夜月晖的淡青。',
  },
  {
    name: '胭脂',
    hex: '#9D2933',
    evidence: 'C',
    source: '中国传统色彩大全 / Chinese Color Atlas',
    note: '深红微紫；两处公开色库同录 #9D2933。',
    anchors: ['物', '材'],
    context: '采红蓝花汁点染而成，色名直接绑定植物染料与妆饰器物。',
  },
  {
    name: '暮山紫',
    hex: '#A4ABD6',
    evidence: 'C',
    source: '颜色代码表 ysdaima · 中国传统色卡',
    note: '偏灰蓝的晚霞紫调；白字对比仅 2.24:1，深字可达 9.37:1。',
    anchors: ['境'],
    context: '出自王勃《滕王阁序》「潦水尽而寒潭清，烟光凝而暮山紫」，锚定在黄昏山岚的光线瞬间。',
  },
  {
    name: '秋香色',
    hex: '#D9B611',
    evidence: 'C',
    source: '颜色代码表 ysdaima · 中国传统色卡',
    note: '带橄榄调的秋草黄，明清服饰常用色；浅黄高亮在界面上需留意对比度。',
    anchors: ['时', '物'],
    context: '借秋深草木将枯未枯的复合调子得名，兼具时令与物象双重线索。',
  },
  {
    name: '藕荷色',
    hex: '#E4C6D0',
    evidence: 'C',
    source: '中国传统色彩大全',
    note: '淡粉微紫；另有「藕色 #EDD1D8」与之并立。',
    anchors: ['物'],
    context: '由新藕与荷瓣交叠的浅红紫调引申，与英文 mauve 的翻译常发生错位。',
  },
  {
    name: '天青',
    hex: '#D6ECF0',
    evidence: 'C',
    source: '乐知美学古诗词色谱整理',
    note: '公开整理参考值；汝窑语境下与釉层厚薄、胎骨映色紧密相连。',
    anchors: ['境', '工'],
    context: '「雨过天青云破处」所指并非单一色片，而是半透釉层与湿润天光共同构成的质地感。',
  },
  {
    name: '窃蓝',
    hex: '#88ABDA',
    evidence: 'C',
    source: '二十四节气起色 · 立秋（整理自故宫传统色谱）',
    note: '《尔雅》云「秋鳸窃蓝」，「窃」即浅淡之意。',
    anchors: ['时'],
    context: '立秋初至、暑气微退时的第一抹浅蓝天色。',
  },
  {
    name: '银朱',
    hex: '#D12920',
    evidence: 'C',
    source: '二十四节气起色 · 霜降',
    note: '国画正红矿物颜料，饱和度极高。',
    anchors: ['材'],
    context: '以硫化汞炼制而成，色名兼带金石材质与炼制工序。',
  },
  {
    name: '赤缇',
    hex: '#BA5B49',
    evidence: 'C',
    source: '二十四节气起色 · 惊蛰',
    note: '「缇」在古籍中本指橘红微绛的丝织物。',
    anchors: ['材', '工'],
    context: '先有丝织染帛之物，而后提炼出这类带土调的暖红称谓。',
  },
  {
    name: '醽醁',
    hex: '#A6BAB1',
    evidence: 'C',
    source: '二十四节气起色 · 寒露',
    note: '醽醁为古时美酒名，泛微青玉色。',
    anchors: ['物', '境'],
    context: '以酒液清绿喻秋露微寒之色，是典型的诗意跨感官取象。',
  },
  {
    name: '筠雾',
    hex: '#D5D1AE',
    evidence: 'C',
    source: '二十四节气起色 · 芒种',
    note: '「筠」为竹青外皮，混入夏初湿雾的灰绿黄调。',
    anchors: ['物', '时'],
  },
  {
    name: '凝脂',
    hex: '#F5F2E9',
    evidence: 'C',
    source: '二十四节气起色 · 白露',
    note: '温润乳白，略带暖调；高明度色值在动态取色中极其考验主题反差算法。',
    anchors: ['物'],
  },
  {
    name: '半见',
    hex: '#FFFBC7',
    evidence: 'C',
    source: '二十四节气起色 · 立冬',
    note: '柳梢微黄、若隐若现的极浅暖黄。',
    anchors: ['境', '时'],
  },
  {
    name: '霁青',
    hex: '#63BBD0',
    evidence: 'C',
    source: '经典国色主题谱库 · 紫禁城谱系',
    note: '用于藻井与斗拱点染；「霁蓝」尚无公认固定 HEX，此条仅作霁系参照。',
    anchors: ['材', '工'],
  },
  {
    name: '月白（另本）',
    hex: '#EEF7F2',
    evidence: 'C',
    source: '经典国色主题谱库 · 紫禁城汉白玉参照',
    note: '素白微青，与乾隆色谱 #D6ECF0 已有可见色差。',
    anchors: ['物'],
  },
];

export const COORDINATE_COLORS: ColorRecord[] = [
  {
    name: 'chartreuse',
    hex: '#7FFF00',
    evidence: 'A',
    source: 'W3C CSS Color Keywords',
    note: '规范刚性绑定 RGB(127, 255, 0)；名字虽源自修道院酒名，在 CSS 中已纯化为坐标别名。',
    anchors: ['数'],
  },
  {
    name: 'khaki',
    hex: '#F0E68C',
    evidence: 'A',
    source: 'W3C CSS Color Keywords',
    note: '规范绑定 #F0E68C，全网渲染结果唯一确定。',
    anchors: ['数'],
  },
  {
    name: 'navy',
    hex: '#000080',
    evidence: 'A',
    source: 'W3C CSS Color Keywords',
    note: 'RGB(0, 0, 128)，脱离任何布料与日光条件。',
    anchors: ['数'],
  },
  {
    name: 'indianred',
    hex: '#CD5C5C',
    evidence: 'A',
    source: 'W3C CSS Color Keywords',
    note: '规范绑定 #CD5C5C；标准化的代价是抹平矿物颜料颗粒感。',
    anchors: ['数'],
  },
  {
    name: 'paleturquoise',
    hex: '#AFEEEE',
    evidence: 'A',
    source: 'W3C CSS Color Module Level 4',
    note: 'HSL 180.0° · 64.9% · 81.0% · 白底对比 1.29:1',
    anchors: ['数'],
  },
  {
    name: 'powderblue',
    hex: '#B0E0E6',
    evidence: 'A',
    source: 'W3C CSS Color Module Level 4',
    note: 'HSL 186.7° · 51.9% · 79.6% · 白底对比 1.43:1',
    anchors: ['数'],
  },
  {
    name: 'lightblue',
    hex: '#ADD8E6',
    evidence: 'A',
    source: 'W3C CSS Color Module Level 4',
    note: 'HSL 194.7° · 53.3% · 79.0% · 白底对比 1.53:1',
    anchors: ['数'],
  },
  {
    name: 'skyblue',
    hex: '#87CEEB',
    evidence: 'A',
    source: 'W3C CSS Color Module Level 4',
    note: 'HSL 197.4° · 71.4% · 72.5% · 白底对比 1.74:1',
    anchors: ['数'],
  },
];

export const HOMONYM_CASES: HomonymGroup[] = [
  {
    name: '天水碧',
    insight: '同源《五国故事》「夕露染衣」，两套当代复原相差 ΔE76 > 24：一者取露水清透的青绿，一者取近灰调的冷蓝。',
    items: [
      {
        name: '静安文旅 / Chinese Color Atlas',
        hex: '#5AA4AE',
        source: '№101/555 · RGB(90, 164, 174)',
        note: '青绿清亮，彩度较高',
      },
      {
        name: '公开传统色整理本',
        hex: '#A3B7C2',
        source: '公开对照参考值',
        note: '明度偏高、偏冷灰蓝',
      },
    ],
  },
  {
    name: '月白',
    insight: '同属「白底微青」，但偏绿、偏蓝与灰度落点各有偏移；肉眼笼统称「差不多」，CIE Lab 与 HCT 能把差异量化出来。',
    items: [
      {
        name: '乾隆色谱参照',
        hex: '#D6ECF0',
        source: 'Chinese Color Atlas',
        note: '淡青微蓝的白',
      },
      {
        name: '紫禁城汉白玉本',
        hex: '#EEF7F2',
        source: '经典国色主题谱库',
        note: '素白微青，色相更靠绿',
      },
    ],
  },
  {
    name: '暮山紫',
    insight: '同引王勃「烟光凝而暮山紫」，一处偏亮蓝紫，一处偏暗灰紫。所谓传统色「对应相对区间」，即此之谓。',
    items: [
      {
        name: 'ysdaima 色卡收录',
        hex: '#A4ABD6',
        source: 'HSL 232° / 38% / 74%',
        note: '明度偏高、微带粉蓝',
      },
      {
        name: '古诗词整理参考',
        hex: '#8B9EBF',
        source: '公开对照参考',
        note: '彩度更敛、明度略低',
      },
    ],
  },
  {
    name: '藕荷色（跨语际）',
    insight: '翻译层同样制造同名异色：中文传统色「藕荷」是浅粉紫，而部分软件把英文 mauve 译作「藕荷色」，实则指向高饱和亮紫 #E0B0FF。',
    items: [
      {
        name: '中国传统色彩大全',
        hex: '#E4C6D0',
        source: '传统色整理本',
        note: '低彩度浅粉紫',
      },
      {
        name: 'Adobe Color (mauve 译名)',
        hex: '#E0B0FF',
        source: 'HSL 276° / 100% / 85%',
        note: '高饱和霓虹紫调',
      },
    ],
  },
];

export const TIANQING_NOTE = {
  title: '「天青色」不存在唯一的标准值',
  text: '北京故宫博物院对汝窑釉色的描述同时包含天青、天蓝、淡粉、粉青与月白；同一件瓷器在积釉厚处泛青绿，薄釉透映胎骨处却微微泛粉。公开文献给设计者的是一组相近落点（色相从 180° 游移到 197°），最终选用哪一个 HEX 取决于屏幕语境与对比度判断。',
  source: '北京故宫博物院汝窑釉色说明 · W3C CSS Color Module Level 4 对照',
};

export const UNRESOLVED_COLORS = [
  {
    name: '霁蓝',
    reason: '缺少单一公认的权威固定 HEX；「霁青 #63BBD0」仅作同系近似参考，不强行冒充霁蓝。',
  },
  {
    name: '《考工记》五色正色',
    reason: '先秦典籍规定的是方位、节气与政教德运的对应关系，而非色度仪测值；本站五色色带明确标为 D 层结构示意。',
  },
];

export interface SampleArtworkPreset {
  id: string;
  name: string;
  subtitle: string;
  renderToCanvas: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
}

/**
 * Deterministic procedural artworks rendered onto local canvas so users can test
 * AOSP QuantizerWsmeans + Score extraction in one click without external image URLs.
 */
export const SAMPLE_ARTWORK_PRESETS: SampleArtworkPreset[] = [
  {
    id: 'ru_glaze',
    name: '雨过天青釉',
    subtitle: '天青 · 淡粉胎骨 · 苍苔釉影',
    renderToCanvas: (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#5AA4AE');
      grad.addColorStop(0.55, '#8ABEC4');
      grad.addColorStop(1, '#D6ECF0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(210, 174, 168, 0.45)';
      ctx.beginPath();
      ctx.arc(w * 0.72, h * 0.68, Math.min(w, h) * 0.32, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(42, 74, 78, 0.35)';
      ctx.beginPath();
      ctx.arc(w * 0.24, h * 0.3, Math.min(w, h) * 0.22, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: 'dunhuang',
    name: '青绿石窟壁画',
    subtitle: '石青 · 朱砂 · 泥金',
    renderToCanvas: (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#1B4965');
      grad.addColorStop(0.5, '#2A7F76');
      grad.addColorStop(1, '#C9A227');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#A83B32';
      ctx.beginPath();
      ctx.arc(w * 0.35, h * 0.48, Math.min(w, h) * 0.26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(238, 234, 224, 0.35)';
      ctx.fillRect(w * 0.55, h * 0.15, w * 0.3, h * 0.35);
    },
  },
  {
    id: 'dusk_mountain',
    name: '暮山烟紫图',
    subtitle: '烟紫 · 远黛 · 寒潭',
    renderToCanvas: (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#E4C6D0');
      grad.addColorStop(0.48, '#A4ABD6');
      grad.addColorStop(1, '#3B4266');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(217, 182, 17, 0.32)';
      ctx.beginPath();
      ctx.arc(w * 0.78, h * 0.25, Math.min(w, h) * 0.18, 0, Math.PI * 2);
      ctx.fill();
    },
  },
];
