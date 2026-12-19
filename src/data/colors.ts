/**
 * 色值考据数据 · 色名与色值
 *
 * 证据分层沿用《中外色彩命名体系与精神内核比较报告》第 9.2 节与交接文档的口径：
 *   A = 规范原文 / 仓内源码算法真值（W3C CSS、实验田 dynamicColor.ts）
 *   C = 公开复原色卡、媒体与文档整理（当代再编码，**不是古代色值实证**）
 *   D = 本仓/原报告的示意值，用于结构演示，不冒充标准色值
 *
 * 报告中明确：古色名对应「相对的色值区间」而非精确色值，同名异色普遍存在。
 * 因此这里每一条 C 层 HEX 都带出处，并在「同名异色」组里并排展示多个来源的落点。
 * 凡未找到可核查固定 HEX 的色名，一律不补造，见 UNRESOLVED 清单。
 */

export type Evidence = 'A' | 'C' | 'D';
export type Anchor = '物' | '时' | '境' | '材' | '工' | '礼' | '数';

export interface ColorRecord {
  name: string;
  hex: string;
  evidence: Evidence;
  source: string;
  note: string;
  anchors?: Anchor[];
  context?: string;
}

/** 五色示意色带：原报告 hero 内给定，明确标注「非标准色值」 */
export const WUXING: (ColorRecord & { direction: string; season: string; classic: string })[] = [
  { name: '青', hex: '#4A7C83', evidence: 'D', source: '原报告 · 五色示意色带', note: '示意落点，非标准色值；青兼指蓝、绿、黑', direction: '东', season: '春', classic: '《周礼·考工记》东方谓之青', anchors: ['礼'] },
  { name: '赤', hex: '#A83B32', evidence: 'D', source: '原报告 · 五色示意色带', note: '示意落点，非标准色值', direction: '南', season: '夏', classic: '南方谓之赤', anchors: ['礼'] },
  { name: '黄', hex: '#C9A227', evidence: 'D', source: '原报告 · 五色示意色带', note: '示意落点，非标准色值', direction: '中', season: '长夏', classic: '天谓之玄，地谓之黄', anchors: ['礼'] },
  { name: '白', hex: '#EEEAE0', evidence: 'D', source: '原报告 · 五色示意色带', note: '示意落点，非标准色值', direction: '西', season: '秋', classic: '西方谓之白', anchors: ['礼'] },
  { name: '黑', hex: '#25262A', evidence: 'D', source: '原报告 · 五色示意色带', note: '示意落点，非标准色值；玄/黑有别', direction: '北', season: '冬', classic: '北方谓之黑', anchors: ['礼'] },
];

/** 传统色复原 / 整理色值：逐条带出处，全部按 C 层处理 */
export const TRADITIONAL: ColorRecord[] = [
  { name: '天水碧', hex: '#5AA4AE', evidence: 'C', source: '静安文旅《色彩密码·处暑》／Chinese Color Atlas №101/555', note: 'HEX #5AA4AE，RGB 90,164,174，CMYK 65,20,30,0；浅青，蓝中带绿', anchors: ['境', '工'], context: '《宋史·南唐世家》「煜宫中盛雨水染浅碧为衣，号天水碧」；五代《五国故事》「夕露于中庭，为露所染，其色特好」' },
  { name: '月白', hex: '#D6ECF0', evidence: 'C', source: 'Chinese Color Atlas · 月白（乾隆色谱参照）', note: '略带淡蓝的白色；染方见《天工开物·彰施》「靛水微染，今法用苋蓝煎水」', anchors: ['物', '工'], context: '《说文解字·月部》「月，阙也，大阴之精」；月色由月光之色引申' },
  { name: '胭脂', hex: '#9D2933', evidence: 'C', source: '中国传统色彩大全（上海市委老干部局转载）／Chinese Color Atlas 首页', note: '两处公开来源同值；深红偏紫', anchors: ['物', '材'], context: '以红花（红蓝花）汁制妆色，名从染材与器物出' },
  { name: '暮山紫', hex: '#A4ABD6', evidence: 'C', source: '颜色代码表 ysdaima · 暮山紫（收录于中国传统色色卡）', note: 'RGB 164,171,214；HSL 232°,38%,74%；白字对比 2.24:1 未过 AA，黑字 9.37:1 通过', anchors: ['境'], context: '王勃《滕王阁序》「潦水尽而寒潭清，烟光凝而暮山紫」' },
  { name: '秋香色', hex: '#D9B611', evidence: 'C', source: '颜色代码表 ysdaima · 秋香色（收录于中国传统色色卡）', note: 'RGB 217,182,17；带橄榄调的黄；明清流行服饰色；白字对比 1.97:1', anchors: ['时', '物'], context: '像秋天的草木，名从时令与物象出' },
  { name: '藕荷色', hex: '#E4C6D0', evidence: 'C', source: '中国传统色彩大全（上海市委老干部局转载）', note: '浅粉紫；与「藕色 #EDD1D8」并列为两个色名', anchors: ['物'], context: '取莲藕与荷色，名从物出' },
  { name: '天青', hex: '#D6ECF0', evidence: 'C', source: '乐知美学《给古诗词里的颜色逐个标色号》对照参考', note: '公开整理参考值，非强制权威标准；与同源「月白 #E3F2F5」不同', anchors: ['境', '工'], context: '「雨过天青」要求的是特定光线下雨霁天空的通透感，色与光泽、胎骨一体' },
  { name: '窃蓝', hex: '#88ABDA', evidence: 'C', source: '乐知美学 · 二十四节气起色（整理自《中国传统色：故宫里的色彩美学》）', note: '立秋起色；《尔雅》「秋鳸窃蓝」，窃即浅', anchors: ['时'], context: '秋天第一片浅蓝天' },
  { name: '黄白游', hex: '#FFF799', evidence: 'C', source: '乐知美学 · 二十四节气起色', note: '立春起色，黄与白之间游移', anchors: ['时'] },
  { name: '凝脂', hex: '#F5F2E9', evidence: 'C', source: '乐知美学 · 二十四节气起色', note: '白露起色，「肤如凝脂」', anchors: ['物'] },
  { name: '银朱', hex: '#D12920', evidence: 'C', source: '乐知美学 · 二十四节气起色', note: '霜降起色，国画颜料正色', anchors: ['材'] },
  { name: '盈盈', hex: '#F9D3E3', evidence: 'C', source: '乐知美学 · 二十四节气起色', note: '雨水起色，「盈盈一水间」', anchors: ['境'] },
  { name: '赤缇', hex: '#BA5B49', evidence: 'C', source: '乐知美学 · 二十四节气起色', note: '惊蛰起色，缇为橘红色丝织物', anchors: ['材'] },
  { name: '皦玉', hex: '#EBEEE8', evidence: 'C', source: '乐知美学 · 二十四节气起色', note: '春分起色，皦为白玉之光', anchors: ['物'] },
  { name: '筠雾', hex: '#D5D1AE', evidence: 'C', source: '乐知美学 · 二十四节气起色', note: '芒种起色，筠是竹皮', anchors: ['物', '时'] },
  { name: '醽醁', hex: '#A6BAB1', evidence: 'C', source: '乐知美学 · 二十四节气起色', note: '寒露起色，醽醁是美酒，绿酒初温', anchors: ['物'] },
  { name: '卵色', hex: '#D5E3D4', evidence: 'C', source: '乐知美学 · 二十四节气起色', note: '秋分起色，淡青如卵白', anchors: ['物'] },
  { name: '半见', hex: '#FFFBC7', evidence: 'C', source: '乐知美学 · 二十四节气起色', note: '立冬起色，柳梢微黄，若隐若现', anchors: ['境'] },
  { name: '月白（另本）', hex: '#EEF7F2', evidence: 'C', source: '经典国色主题谱库 · 紫禁城六百年谱系', note: 'RGB 238,247,242；象征汉白玉雕栏台基，素白微青', anchors: ['物'] },
  { name: '霁青', hex: '#63BBD0', evidence: 'C', source: '经典国色主题谱库 · 紫禁城六百年谱系', note: '藻井与檐下青绿斗拱点染；霁蓝未查得可核查固定 HEX，此条仅作「霁」系近似', anchors: ['材'] },
];

/** 同名异色：同一色名在不同公开来源的落点，用 ΔE 显示细微（或不那么细微）差别 */
export const ALIAS_GROUPS: { name: string; items: ColorRecord[]; insight: string }[] = [
  {
    name: '天水碧',
    insight: '同一个《五国故事》典故，静安文旅/色图集取青绿透亮，公开整理参考取灰蓝；两者 ΔE 往往比「相邻色名」还大。',
    items: [
      { name: '静安文旅 / 色图集', hex: '#5AA4AE', evidence: 'C', source: '静安文旅《色彩密码·处暑》／Chinese Color Atlas №101/555', note: 'RGB 90,164,174' },
      { name: '公开整理参考', hex: '#A3B7C2', evidence: 'C', source: '乐知美学对照参考（公开传统色资料整理）', note: '与上一落点同名异值' },
    ],
  },
  {
    name: '月白',
    insight: '三个来源都是「极浅的蓝白」，但偏绿、偏蓝、偏冷灰各不同。肉眼容易说成「差不多」，ΔE 能把它说清。',
    items: [
      { name: '乾隆色谱参照', hex: '#D6ECF0', evidence: 'C', source: 'Chinese Color Atlas · 月白', note: '略带淡蓝的白' },
      { name: '公开整理参考', hex: '#E3F2F5', evidence: 'C', source: '乐知美学对照参考', note: '更亮、更偏蓝' },
      { name: '国色主题谱库', hex: '#EEF7F2', evidence: 'C', source: '经典国色主题谱库', note: '素白微青，偏绿' },
    ],
  },
  {
    name: '暮山紫',
    insight: '同为王勃「烟光凝而暮山紫」，一处偏蓝紫、一处偏灰紫；这正是报告说的「相对的色值区间」。',
    items: [
      { name: '颜色代码表', hex: '#A4ABD6', evidence: 'C', source: 'ysdaima.com/colors/a4abd6', note: 'HSL 232°,38%,74%' },
      { name: '公开整理参考', hex: '#8B9EBF', evidence: 'C', source: '乐知美学对照参考', note: '更灰、更暗' },
    ],
  },
  {
    name: '胭脂',
    insight: '传统色彩大全与色图集同值，公开整理参考偏亮偏橙——「名同」不保证「数同」。',
    items: [
      { name: '传统色彩大全 / 色图集', hex: '#9D2933', evidence: 'C', source: '上海市委老干部局转载／Chinese Color Atlas', note: '两处同值' },
      { name: '公开整理参考', hex: '#A83C3C', evidence: 'C', source: '乐知美学对照参考', note: '更亮' },
    ],
  },
  {
    name: '藕荷色（跨语际）',
    insight: '最容易被误当成同一色：中文「藕荷色」是浅粉紫，Adobe Color 把英文 mauve 也译作「藕荷色」，却是 #E0B0FF 的亮紫。翻译层也会制造同名异色。',
    items: [
      { name: '中国传统色彩大全', hex: '#E4C6D0', evidence: 'C', source: '上海市委老干部局转载', note: '浅粉紫' },
      { name: 'Adobe Color（mauve）', hex: '#E0B0FF', evidence: 'C', source: 'Adobe Color · 藕荷色的灵感（中文页对应 mauve）', note: 'RGB 224,176,255；HSL 276°,100%,85%' },
    ],
  },
];

/** 坐标性色名：W3C 规范给定真值，名字只是数值别名 */
export const CSS_KEYWORDS: ColorRecord[] = [
  { name: 'chartreuse', hex: '#7FFF00', evidence: 'A', source: 'W3C CSS Color Keywords', note: 'RGB 127,255,0', anchors: ['数'] },
  { name: 'khaki', hex: '#F0E68C', evidence: 'A', source: 'W3C CSS Color Keywords', note: '规范绑定 HEX', anchors: ['数'] },
  { name: 'navy', hex: '#000080', evidence: 'A', source: 'W3C CSS Color Keywords', note: '规范绑定 HEX', anchors: ['数'] },
  { name: 'indianred', hex: '#CD5C5C', evidence: 'A', source: 'W3C CSS Color Keywords', note: '规范绑定 HEX', anchors: ['数'] },
  { name: 'paleturquoise', hex: '#AFEEEE', evidence: 'A', source: 'W3C CSS Color Module Level 4（近似落点表引自庞果设计）', note: '色相 180.0° · 饱和度 64.9% · 明度 81.0% · 白底对比 1.29', anchors: ['数'] },
  { name: 'powderblue', hex: '#B0E0E6', evidence: 'A', source: 'W3C CSS Color Module Level 4（同上）', note: '186.7° · 51.9% · 79.6% · 白底对比 1.43', anchors: ['数'] },
  { name: 'lightblue', hex: '#ADD8E6', evidence: 'A', source: 'W3C CSS Color Module Level 4（同上）', note: '194.7° · 53.3% · 79.0% · 白底对比 1.53', anchors: ['数'] },
  { name: 'skyblue', hex: '#87CEEB', evidence: 'A', source: 'W3C CSS Color Module Level 4（同上）', note: '197.4° · 71.4% · 72.5% · 白底对比 1.74', anchors: ['数'] },
  { name: 'cyan', hex: '#00FFFF', evidence: 'A', source: 'W3C CSS Color Keywords', note: '青在白底对比约 1.25，不宜作白底文字', anchors: ['数'] },
];

/** 天青的近似落点：没有标准值，只有设计判断 */
export const TIANQING_NOTE = {
  title: '天青色没有标准值',
  text: '北京故宫博物院对汝窑釉色列出天青、天蓝、淡粉、粉青、月白等；同一件器物积釉处偏绿、薄釉处透映胎色偏粉。公开资料给出的是一组「近似落点」而非标准答案：色相 180°→197°，越往下越蓝。用哪一组 HEX 沟通，是设计上的判断。',
  source: '庞果设计《青色色码与配色》（引 W3C CSS Color Module Level 4、北京故宫博物院汝窑说明）',
};

/** 未找到可核查固定 HEX 的色名：如实列出，不补造 */
export const UNRESOLVED = [
  { name: '霁蓝', reason: '未找到可核查的固定 HEX；「霁青 #63BBD0」仅作霁系近似参照，不冒充霁蓝' },
  { name: '《考工记》五色正色', reason: '典籍给的是方位/天地配属，不是色度值；本站五色色带为示意值（D 层）' },
];

export const EVIDENCE_LABEL: Record<Evidence, string> = {
  A: 'A · 规范/算法真值',
  C: 'C · 公开复原/整理（当代再编码，非古代实证）',
  D: 'D · 示意值（结构演示，不冒充标准）',
};
